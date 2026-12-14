"""Speicher und Netzzugriff der Katalog-Anbindung (Fotos, Trefle). Das Token bleibt auf dem Server und geht nie an die Oberfläche."""
from __future__ import annotations

import asyncio
import logging
from typing import Any

import aiohttp
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store

from ..const import DOMAIN
from . import quellen
from .quellen import WISS, QuellenFehler

_LOGGER = logging.getLogger(__name__)
KEY = f"{DOMAIN}_garten2_quellen"
USER_AGENT = "StromUndWaerme-HomeAssistant/1.0 (https://github.com/Maddog3010/ha-fenster-heizung; Gartenkatalog)"


class Quellen:
    """Fotos (Wikidata/Commons) und Anbaudaten (Trefle) je Pflanze. Eigener Speicher, nicht in den Garten-Sicherungen."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, KEY)
        self._token = ""
        self._bilder: dict[str, dict[str, Any]] = {}
        self._trefle: dict[str, dict[str, Any]] = {}
        self._lock = asyncio.Lock()   # eine Anfrage nach der anderen, schont die Dienste

    async def async_start(self) -> None:
        try:
            raw = await self._store.async_load()
        except Exception:  # noqa: BLE001 - ein kaputter Speicher darf den Start nicht verhindern
            _LOGGER.warning("Garten-Quellen: Speicher nicht lesbar", exc_info=True)
            raw = None
        raw = raw if isinstance(raw, dict) else {}
        t = raw.get("token")
        self._token = t if isinstance(t, str) else ""
        self._bilder = {k: v for k, v in (raw.get("bilder") or {}).items() if k in WISS and isinstance(v, dict) and str(v.get("bild", "")).startswith("data:image/")}
        self._trefle = {k: v for k, v in (raw.get("trefle") or {}).items() if k in WISS and isinstance(v, dict)}

    async def _save(self) -> None:
        await self._store.async_save({"token": self._token, "bilder": self._bilder, "trefle": self._trefle})

    def snapshot(self) -> dict[str, Any]:
        """Für die Oberfläche: nie das Token selbst, nur ob und wie es endet."""
        return {"token": {"gesetzt": bool(self._token), "ende": self._token[-4:] if self._token else ""},
                "bilder": self._bilder, "trefle": self._trefle, "gesamt": len(WISS)}

    async def _abruf(self, url: str, params: dict[str, str] | None, header: dict[str, str] | None) -> tuple[int, str, bytes]:
        h = {"User-Agent": USER_AGENT}
        h.update(header or {})
        try:
            async with async_get_clientsession(self.hass).get(url, params=params, headers=h, timeout=aiohttp.ClientTimeout(total=20)) as r:
                body = await r.content.read(300_000)   # mehr braucht keine Antwort
                return r.status, r.headers.get("Content-Type", ""), body
        except (aiohttp.ClientError, asyncio.TimeoutError) as err:
            raise QuellenFehler("Keine Verbindung zum Dienst") from err

    async def async_foto(self, key: str) -> dict[str, Any]:
        async with self._lock:
            res = await quellen.foto_holen(self._abruf, key, {"User-Agent": USER_AGENT})
            self._bilder[key] = res
            await self._save()
            return res

    async def async_trefle(self, key: str) -> dict[str, Any]:
        if not self._token:
            raise QuellenFehler("Zuerst ein Trefle-Token eintragen")
        async with self._lock:
            res = await quellen.trefle_holen(self._abruf, key, self._token, {"User-Agent": USER_AGENT})
            self._trefle[key] = res
            await self._save()
            return res

    async def async_token(self, token: Any) -> None:
        """Token setzen (wird erst getestet) oder entfernen (leer). Die geladenen Trefle-Daten bleiben beim Entfernen erhalten."""
        if token in (None, ""):
            self._token = ""
        else:
            t = quellen.token_pruefen(token)
            async with self._lock:
                await quellen.token_testen(self._abruf, t, {"User-Agent": USER_AGENT})
            self._token = t
        await self._save()

    async def async_loeschen(self, art: str) -> None:
        if art == "fotos":
            self._bilder = {}
        elif art == "trefle":
            self._trefle = {}
        else:
            raise QuellenFehler("Unbekannte Art")
        await self._save()
