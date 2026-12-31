"""Kalender: Wartungstermine aus Modul 15 (next2, Schritt W5)."""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import wartung_ent
from .const import DOMAIN

OWNER = "cal_owner"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    store = hass.data.setdefault(DOMAIN, {})
    if store.get(OWNER) in (None, entry.entry_id):
        store[OWNER] = entry.entry_id
        wartung_ent.register(hass, "calendar", async_add_entities, WartungKalender, entry.async_on_unload)


class WartungKalender(wartung_ent.Base, CalendarEntity):
    _attr_unique_id = f"{DOMAIN}_wartung_kalender"
    _attr_name = "Strom & Wärme Wartung"
    _attr_icon = "mdi:wrench-clock"

    def __init__(self) -> None:
        self.entity_id = "calendar.strom_waerme_wartung"

    @staticmethod
    def _ev(x: dict[str, Any]) -> CalendarEvent:
        d = date.fromisoformat(x["d"])
        return CalendarEvent(start=d, end=d + timedelta(days=1), summary=x["name"], description=x["text"] or None, location=x["ort"] or None, uid=f"{x['id']}-{x['d']}")

    @property
    def event(self) -> CalendarEvent | None:
        m = wartung_ent.manager(self.hass)
        L = m.kalender(None, None) if m is not None else []
        return self._ev(L[0]) if L else None

    async def async_get_events(self, hass: HomeAssistant, start_date: datetime, end_date: datetime) -> list[CalendarEvent]:
        m = wartung_ent.manager(hass)
        return [self._ev(x) for x in m.kalender(start_date.date(), end_date.date())] if m is not None else []
