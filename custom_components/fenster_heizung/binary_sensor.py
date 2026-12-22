"""Binärsensoren: Modul 17 Müllabfuhr „Tonne rausstellen“ und „Tonne reinholen“ (entstehen erst mit dem Addon),
Weihnachts-Theme „Weihnachtszeit“ (01.–27.12.), Modul 8 „Auto angesteckt“."""
from __future__ import annotations

from datetime import timedelta

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import muell_ent
from . import saison_ent
from . import raum_sensoren
from . import mx_ent
from .const import DOMAIN

OWNER = "bs_owner"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    store = hass.data.setdefault(DOMAIN, {})
    if store.get(OWNER) in (None, entry.entry_id):
        store[OWNER] = entry.entry_id
        muell_ent.register(hass, "binary_sensor", async_add_entities, MuellBinary, entry.async_on_unload)
        async_add_entities([SaisonBinary(), EvPlugBinary()])
        raum_sensoren.register(hass, "binary_sensor", async_add_entities, RaumBinary, entry.async_on_unload)  # next2 N9: Fenster offen, belegt
        mx_ent.register(hass, "binary_sensor", async_add_entities, MxBinary, entry.async_on_unload)  # Sponsor-Max-Extras 2026.11.4.4b4


class MuellBinary(muell_ent._Base, BinarySensorEntity):
    def __init__(self, key: str) -> None:
        muell_ent._Base.__init__(self, "binary_sensor", key)

    @property
    def is_on(self) -> bool | None:
        r = self._row()
        return bool(r.get("value")) if r else None


class RaumBinary(raum_sensoren.Base, BinarySensorEntity):
    """Räume: Fenster offen und belegt je Raum."""

    @property
    def is_on(self) -> bool | None:
        r = self._row()
        return bool(r.get("value")) if r and r.get("value") is not None else None

    @property
    def device_class(self) -> str | None:
        return (self._row() or {}).get("dc")


class SaisonBinary(saison_ent.Base, BinarySensorEntity):
    """Weihnachts-Theme: an vom 01.12. bis 27.12. (echtes Datum, nie die Simulation)."""

    def __init__(self) -> None:
        saison_ent.Base.__init__(self, "binary_sensor", "weihnachtszeit", "Weihnachtszeit", "mdi:pine-tree")

    @property
    def is_on(self) -> bool | None:
        r = saison_ent.real(self.hass)
        return bool(r["in_saison"]) if r else None


class MxBinary(mx_ent.MxBase, BinarySensorEntity):
    """Sponsor-Max-Extras: Schimmelrisiko je Raum, Tablet wach."""

    def __init__(self, key: str, v: dict) -> None:
        mx_ent.MxBase.__init__(self, key, v)
        if v.get("dc"):
            self._attr_device_class = v["dc"]

    @property
    def is_on(self) -> bool | None:
        v = self._v()
        return bool(v.get("v")) if v else None


class EvPlugBinary(BinarySensorEntity):
    """Modul 8: Auto an der Wallbox angesteckt (go-e, KEBA direkt, Wallbox über Home Assistant). Gerät wie die Modul-8-Sensoren."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "ev_plug"
    _attr_device_class = BinarySensorDeviceClass.PLUG

    def __init__(self) -> None:
        self._attr_unique_id = f"{DOMAIN}_wallbox_plug"
        self._attr_device_info = {
            "identifiers": {(DOMAIN, "elektroauto_wallbox")},
            "name": "Strom & Wärme · Elektroauto & Wallbox",
            "manufacturer": "Strom & Wärme",
            "model": "Modul 8",
            "entry_type": "service",
        }

    def _v(self) -> dict:
        m = self.hass.data.get(DOMAIN, {}).get("wallbox") if self.hass else None
        try:
            return m.meter_values() if m is not None else {}
        except Exception:  # noqa: BLE001 - ein Fehler darf den Sensor nicht abstürzen lassen
            return {}

    @property
    def available(self) -> bool:
        v = self._v()
        return bool(v.get("m_ok")) and v.get("m_plug") is not None

    @property
    def is_on(self) -> bool | None:
        return self._v().get("m_plug")

    @property
    def extra_state_attributes(self) -> dict:
        return {"status": self._v().get("m_car")}

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(async_track_time_interval(self.hass, self._refresh, timedelta(seconds=10)))

    @callback
    def _refresh(self, *_a) -> None:
        self.async_write_ha_state()
