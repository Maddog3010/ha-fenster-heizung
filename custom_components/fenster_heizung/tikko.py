"""Tikko im Tablet-Modus: Verbindung zum Familien-Ticketsystem.

Der Zugangsschlüssel bleibt im Home Assistant (eigener Speicher, nie in der Sicherung, nie im Browser).
Das Tablet fragt über diese Datei; Tikko prüft PIN, Rechte und Abmeldezeit selbst.
"""
from __future__ import annotations

import asyncio
import logging
from typing import Any

import aiohttp
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .tikko_logic import TikkoFehler, clean_cfg, clean_do, connected, default_cfg, error_text, public, version_ok

_LOGGER = logging.getLogger(__name__)
TIMEOUT_S = 8


class TikkoManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, 1, f"{DOMAIN}_tikko")   # bewusst kein SafeStore: enthält den Schlüssel
        self.cfg = default_cfg()

    async def async_start(self) -> None:
        try:
            self.cfg = clean_cfg(await self._store.async_load(), None)
        except TikkoFehler:
            self.cfg = default_cfg()

    def public(self) -> dict[str, Any]:
        return public(self.cfg)

    def _save(self) -> None:
        self._store.async_delay_save(lambda: self.cfg, 1)

    def set(self, raw: dict[str, Any]) -> dict[str, Any]:
        if isinstance(raw, dict) and raw.get("trennen") is True:
            self.cfg = {**default_cfg(), "an": self.cfg.get("an", True), "zaehler": self.cfg.get("zaehler", True),
                        "kind_s": self.cfg.get("kind_s", 45), "eltern_s": self.cfg.get("eltern_s", 60)}
        else:
            self.cfg = clean_cfg(raw, self.cfg)
        self._save()
        return self.public()

    async def _post(self, cfg: dict[str, Any], body: dict[str, Any]) -> dict[str, Any]:
        if not connected(cfg):
            return {"ok": False, "msg": "Tikko ist noch nicht eingerichtet.", "code": 0}
        try:
            async with async_get_clientsession(self.hass).post(
                f"{cfg['url']}/api/ha-tablet", json=body, headers={"Authorization": f"Bearer {cfg['key']}"},
                timeout=aiohttp.ClientTimeout(total=TIMEOUT_S), allow_redirects=False,
            ) as r:
                try:
                    data = await r.json(content_type=None)
                except (aiohttp.ContentTypeError, ValueError):
                    data = None
                if r.status == 200 and isinstance(data, dict) and data.get("ok"):
                    return data
                if r.status == 404:
                    return {"ok": False, "msg": "Diese Tikko-Version kennt das Wandtablet noch nicht. Bitte Tikko aktualisieren (ab Version 3.1).", "code": 404}
                return {"ok": False, "msg": error_text(r.status, data), "code": r.status}
        except (aiohttp.ClientError, asyncio.TimeoutError, OSError):
            return {"ok": False, "msg": "Tikko antwortet nicht.", "code": 0}

    async def test(self, raw: Any = None) -> dict[str, Any]:
        """Prüft Adresse und Schlüssel, auch bevor sie gespeichert werden."""
        try:
            cfg = clean_cfg(raw, self.cfg) if isinstance(raw, dict) and raw else self.cfg
        except TikkoFehler as e:
            return {"ok": False, "msg": str(e)}
        r = await self._post(cfg, {"tun": "stand"})
        if not r.get("ok"):
            return {"ok": False, "msg": r.get("msg", "Tikko antwortet nicht.")}
        if not version_ok(r.get("version")):
            return {"ok": False, "msg": "Diese Tikko-Version kennt das Wandtablet noch nicht. Bitte Tikko aktualisieren (ab Version 3.1)."}
        return {"ok": True, "version": r.get("version"), "personen": len(r.get("personen") or [])}

    async def do(self, tun: Any, d: Any) -> dict[str, Any]:
        if not (connected(self.cfg) and self.cfg.get("an")):
            return {"ok": False, "msg": "Tikko ist nicht eingeschaltet.", "code": 0}
        try:
            body = clean_do(tun, d, self.cfg)
        except TikkoFehler as e:
            return {"ok": False, "msg": str(e), "code": 400}
        return await self._post(self.cfg, body)
