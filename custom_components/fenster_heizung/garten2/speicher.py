"""Speicher des neuen Gartens: eigener Speicher mit Sicherung (SafeStore), Prüfung vor jedem Schreiben."""
from __future__ import annotations

import copy
import logging
from typing import Any

from homeassistant.core import HomeAssistant

from ..backup import SafeStore
from ..const import DOMAIN
from . import uebernahme, zugang
from .model import leerer_garten
from .pruefen import GartenFehler, clean_garten

_LOGGER = logging.getLogger(__name__)
KEY = f"{DOMAIN}_garten2"


class Garten2:
    """Hält den Garten im Speicher. Schreiben geht nur über ``async_set`` und nur mit gültigen Daten."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, KEY)
        self.data: dict[str, Any] = leerer_garten()

    async def async_start(self) -> None:
        try:
            raw = await self._store.async_load()
        except Exception:  # noqa: BLE001 - ein kaputter Speicher darf den Start nicht verhindern
            _LOGGER.exception("Garten (neu): Speicher konnte nicht gelesen werden")
            raw = None
        self.data = clean_garten(raw, strict=False)

    async def async_set(self, raw: Any, sponsor: bool = True) -> dict[str, Any]:
        new = clean_garten(raw, strict=True)   # wirft GartenFehler, dann bleibt alles wie es war
        zugang.sponsor_pruefen(self.data, new, sponsor)   # neue Zusatz-Elemente nur mit Sponsoring
        new["garten"]["steuerung"] = self.data["garten"].get("steuerung", False)   # der Schalter ändert sich nur über async_steuerung
        self.data = new
        await self._store.async_save(copy.deepcopy(new))
        return self.snapshot()

    async def async_uebernehmen(self, alte_zonen: list[dict[str, Any]]) -> dict[str, Any]:
        """Hängt die Zonen der bisherigen Steuerung an. Die bisherigen Zonen bleiben unverändert."""
        res = uebernahme.plan(alte_zonen, self.data)
        if res["neu"]:
            raw = copy.deepcopy(self.data)
            raw["zonen"] = raw["zonen"] + res["neu"]
            await self.async_set(raw)
        return {**res, "garten": self.snapshot()}

    async def async_steuerung(self, an: bool, alte_zonen: list[dict[str, Any]]) -> dict[str, Any]:
        if an:
            uebernahme.steuerung_pruefen(self.data, alte_zonen)
        new = copy.deepcopy(self.data)
        new["garten"]["steuerung"] = bool(an)
        self.data = clean_garten(new, strict=True)
        await self._store.async_save(copy.deepcopy(self.data))
        return self.snapshot()

    def snapshot(self) -> dict[str, Any]:
        return copy.deepcopy(self.data)


__all__ = ["Garten2", "GartenFehler", "KEY"]
