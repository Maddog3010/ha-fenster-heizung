"""Modul 15, Schritt W5: Wartung in Home Assistant – Sensor „fällige Wartungen“, Kalender und Dienst „wartung_erledigt“.

Sensor und Kalender entstehen, sobald Modul 15 eingeschaltet ist. Ereignisse für eigene Automationen: `fenster_heizung_wartung_faellig` (die
tägliche Erinnerung) und `fenster_heizung_wartung_erledigt` (jedes Abhaken, auch von Terminen anderer Module).
"""
from __future__ import annotations

from typing import Any, Callable

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import DOMAIN

SIGNAL_WA = f"{DOMAIN}_wartung"
DEVICE = {"identifiers": {(DOMAIN, "wartung")}, "name": "Strom & Wärme · Wartung", "manufacturer": "Strom & Wärme", "model": "Modul 15", "entry_type": "service"}
DIENST = "wartung_erledigt"


def manager(hass: HomeAssistant) -> Any:
    m = hass.data.get(DOMAIN, {}).get("wartung") if hass else None
    return m if m is not None and m._an() else None  # noqa: SLF001


def register(hass: HomeAssistant, kind: str, add: Callable[[list], None], make: Callable[[], Any], on_unload: Callable[[Callable], None]) -> None:
    da: list[bool] = []

    @callback
    def _sync(*_a: Any) -> None:
        if not da and manager(hass) is not None:
            da.append(True)
            add([make()])

    on_unload(async_dispatcher_connect(hass, SIGNAL_WA, _sync))
    _sync()


class Base:
    """Gemeinsames von Sensor und Kalender."""

    _attr_has_entity_name = False
    _attr_should_poll = False
    _attr_device_info = DEVICE

    @property
    def available(self) -> bool:
        return manager(self.hass) is not None

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_WA, self._neu))

    @callback
    def _neu(self, *_a: Any) -> None:
        self.async_write_ha_state()


def async_register_services(hass: HomeAssistant) -> None:
    import voluptuous as vol  # noqa: PLC0415 - erst hier, damit die Tests ohne Home Assistant laufen

    async def erledigt(call: Any) -> None:
        from homeassistant.exceptions import ServiceValidationError  # noqa: PLC0415

        m = manager(hass)
        if m is None:
            raise ServiceValidationError("Modul 15 Wartung ist ausgeschaltet.")
        tid = m.finde(str(call.data["termin"]))
        if not tid:
            raise ServiceValidationError(f"Den Termin „{call.data['termin']}“ gibt es nicht oder mehrfach.")
        r = await m.async_done(tid, cost=call.data.get("kosten"), note=str(call.data.get("notiz") or ""), who=await m._wer(getattr(call.context, "user_id", None)) or "Automation")  # noqa: SLF001
        if not r["ok"]:
            raise ServiceValidationError(f"„{call.data['termin']}“ ließ sich hier nicht abhaken.")

    if not hass.services.has_service(DOMAIN, DIENST):
        hass.services.async_register(DOMAIN, DIENST, erledigt, schema=vol.Schema({vol.Required("termin"): str, vol.Optional("kosten"): vol.Coerce(float), vol.Optional("notiz"): str}))
