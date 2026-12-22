"""Anwesenheit des Hauses als Auswahl-Entität: „Zu Hause“, „Abwesend“, „Urlaub“ – zum Umschalten aus eigenen Automationen."""
from __future__ import annotations

from datetime import date

from homeassistant.components.select import SelectEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .presence import SIGNAL_PRESENCE

OWNER = "pres_select_owner"
OPT = {"home": "Zu Hause", "away": "Abwesend", "vacation": "Urlaub"}
KEY = {v: k for k, v in OPT.items()}


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    store = hass.data.setdefault(DOMAIN, {})
    if store.get(OWNER) in (None, entry.entry_id):  # nur einmal, am ersten Raum
        store[OWNER] = entry.entry_id

        def _frei() -> None:
            """Gibt nichts zurück: Home Assistant startet sonst den Rückgabewert als Aufgabe, und der Raum bleibt halb entladen."""
            if store.get(OWNER) == entry.entry_id:
                store.pop(OWNER, None)

        entry.async_on_unload(_frei)
        async_add_entities([AnwesenheitSelect()])


class AnwesenheitSelect(SelectEntity):
    """Zeigt die wirksame Anwesenheit und schaltet sie um (wie die drei Knöpfe in Modul 1)."""

    _attr_should_poll = False
    _attr_icon = "mdi:home-account"
    _attr_options = list(OPT.values())
    _attr_name = "Strom & Wärme Anwesenheit"
    _attr_unique_id = f"{DOMAIN}_anwesenheit"

    def __init__(self) -> None:
        self.entity_id = "select.strom_waerme_anwesenheit"
        self._attr_device_info = {"identifiers": {(DOMAIN, "anwesenheit")}, "name": "Strom & Wärme · Anwesenheit & Urlaub",
                                  "manufacturer": "Strom & Wärme", "model": "Modul 1", "entry_type": "service"}

    def _m(self):
        return self.hass.data.get(DOMAIN, {}).get("presence") if self.hass else None

    @property
    def available(self) -> bool:
        return self._m() is not None

    @property
    def current_option(self) -> str | None:
        m = self._m()
        return OPT.get(m.data["mode"]) if m is not None else None

    @property
    def extra_state_attributes(self) -> dict:
        m = self._m()
        if m is None:
            return {}
        d = m.data
        return {"wirksam": OPT.get(m.effective()), "herkunft": d["origin"], "seit": d.get("since"), "von": d["from"], "bis": d["to"],
                "absenkung": d["temp"], "kalender": d["cal"] or None, "stichwort": d.get("cal_kw") or None}

    async def async_select_option(self, option: str) -> None:
        m = self._m()
        mode = KEY.get(option)
        if m is None or mode is None:
            raise ServiceValidationError(f"Unbekannte Auswahl: {option}")
        if mode == "vacation":
            d = m.data
            if not (d["from"] and d["to"] and date.fromisoformat(d["to"]) >= date.today()):
                raise ServiceValidationError("Für „Urlaub“ fehlen Von und Bis. Nutze den Dienst „fenster_heizung.anwesenheit_setzen“ mit von/bis oder plane den Urlaub im Dashboard.")
            await m.async_set({"mode": "vacation", "from": d["from"], "to": d["to"]}, origin="automation")
            return
        await m.async_set({"mode": mode}, origin="automation")

    async def async_added_to_hass(self) -> None:
        @callback
        def _upd(*_a) -> None:
            self.async_write_ha_state()
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_PRESENCE, _upd))
