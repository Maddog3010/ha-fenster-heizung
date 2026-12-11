"""Meine Bilder (Lounge 2.0, Stufe L3): PNG-Dateien im eigenen Ordner, Liste in index.json. Zugriff nur über angemeldete WebSocket-Befehle."""
from __future__ import annotations

import json
import logging
import os
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from . import bilder_logic as B

_LOGGER = logging.getLogger(__name__)


class BilderManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.dir = hass.config.path("strom_waerme", "bilder")

    def _index_path(self) -> str:
        return os.path.join(self.dir, "index.json")

    def _lesen(self) -> list[dict[str, Any]]:
        try:
            with open(self._index_path(), encoding="utf-8") as f:
                return B.clean_index(json.load(f))
        except (OSError, ValueError):
            return []

    def _schreiben(self, liste: list[dict[str, Any]]) -> None:
        os.makedirs(self.dir, exist_ok=True)
        tmp = self._index_path() + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(liste, f, ensure_ascii=False)
        os.replace(tmp, self._index_path())

    def _datei(self, bild_id: str) -> str | None:
        return os.path.join(self.dir, bild_id + ".png") if B.ID_RE.match(bild_id) else None

    def _liste(self) -> dict[str, Any]:
        return {"bilder": sorted(self._lesen(), key=lambda m: m["id"], reverse=True), "max": B.MAX_BILDER}

    def _speichern(self, raw: bytes, name: Any, art: Any, thumb: Any) -> dict[str, Any]:
        os.makedirs(self.dir, exist_ok=True)
        liste = self._lesen()
        jetzt = dt_util.now()
        bid = B.neue_id({m["id"] for m in liste}, jetzt)
        with open(self._datei(bid) or "", "wb") as f:
            f.write(raw)
        liste.append(B.meta(bid, name, art, jetzt, thumb, len(raw)))
        liste, weg = B.kuerzen(liste)
        for w in weg:
            try:
                os.remove(self._datei(w) or "")
            except OSError:
                pass
        self._schreiben(liste)
        return {**self._liste(), "id": bid}

    def _holen(self, bild_id: str) -> bytes | None:
        p = self._datei(bild_id)
        if not p or bild_id not in {m["id"] for m in self._lesen()}:
            return None
        try:
            with open(p, "rb") as f:
                return f.read()
        except OSError:
            return None

    def _loeschen(self, bild_id: str) -> dict[str, Any]:
        liste = [m for m in self._lesen() if m["id"] != bild_id]
        p = self._datei(bild_id)
        if p:
            try:
                os.remove(p)
            except OSError:
                pass
        self._schreiben(liste)
        return self._liste()

    async def async_liste(self) -> dict[str, Any]:
        return await self.hass.async_add_executor_job(self._liste)

    async def async_speichern(self, b64: Any, name: Any, art: Any, thumb: Any) -> dict[str, Any] | None:
        raw = B.decode_png(b64)
        if raw is None:
            return None
        return await self.hass.async_add_executor_job(self._speichern, raw, name, art, thumb)

    async def async_holen(self, bild_id: str) -> str | None:
        raw = await self.hass.async_add_executor_job(self._holen, bild_id)
        if raw is None:
            return None
        import base64  # noqa: PLC0415

        return "data:image/png;base64," + base64.b64encode(raw).decode("ascii")

    async def async_loeschen(self, bild_id: str) -> dict[str, Any]:
        return await self.hass.async_add_executor_job(self._loeschen, bild_id)
