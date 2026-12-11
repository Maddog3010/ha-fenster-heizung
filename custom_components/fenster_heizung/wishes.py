"""Sponsor-Lounge 2.0 (L6): Mitreden – Wünsche abstimmen, Ideen einreichen, „Was kommt“ lesen.

Abruf: GET /v1/wishes?rid=… (höchstens alle 10 Minuten, nur wenn die Seite „Mitreden“ geöffnet wird).
Senden: POST /v1/wishes/vote und /v1/wishes/idea. „rid“ ist ein Zufallscode nur für Wünsche, nicht die Kennung der Statistik.
Die Stimme eines Max-Sponsors zählt doppelt (Angabe `max`). Neue Ideen erscheinen erst nach Freigabe im Dashboard.
Alle Fehler werden still abgefangen – die Integration läuft normal weiter.
"""
from __future__ import annotations

import asyncio
import json
import logging
import re
import time
import uuid
from typing import Any

import aiohttp
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .wishes_logic import _WID, TEXT_MAX, TEXT_MIN, clean_list, clean_text

_LOGGER = logging.getLogger(__name__)

TIMEOUT = 10
MAX_BYTES = 100_000
FETCH_GAP = 600          # Sekunden zwischen zwei Abrufen
AGENT = "Strom-und-Waerme"
_RID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")


class WishesManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, "fenster_heizung_wishes")
        self.rid = ""
        self.data: dict[str, Any] = {"wishes": [], "roadmap": [], "mine": [], "pending": 0}
        self.last_ok = 0.0
        self.last_try = 0.0
        self.err = ""
        self._busy = False

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.rid = d["rid"] if _RID.match(str(d.get("rid") or "")) else ""
            self.data = clean_list({"ok": True, **(d.get("data") or {})}) or self.data
            self.last_ok = float(d.get("last_ok") or 0)

    def async_stop(self) -> None:
        pass

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"rid": self.rid, "data": self.data, "last_ok": self.last_ok}, 5)

    def _rid(self) -> str:
        if not self.rid:
            self.rid = str(uuid.uuid4())
            self._save()
        return self.rid

    @property
    def url(self) -> str:
        sts = self.hass.data.get(DOMAIN, {}).get("stats")
        if sts is not None:
            return sts.url
        from .stats import STATS_URL
        return STATS_URL

    def _tier(self) -> tuple[bool, bool]:
        """(aktiv, max) aus dem Sponsor-Stand."""
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            s = sm.snapshot() if sm is not None else {}
        except Exception:  # noqa: BLE001
            s = {}
        return bool(s.get("active")), bool(s.get("active") and s.get("tier") == "max")

    async def _request(self, method: str, path: str, body: dict[str, Any] | None = None, params: dict[str, str] | None = None) -> tuple[int, Any]:
        try:
            sess = async_get_clientsession(self.hass)
            kw: dict[str, Any] = {"timeout": aiohttp.ClientTimeout(total=TIMEOUT), "headers": {"User-Agent": AGENT}}
            if body is not None:
                kw["data"] = json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode()
                kw["headers"]["content-type"] = "application/json"
            if params:
                kw["params"] = params
            async with sess.request(method, self.url + path, **kw) as r:
                raw = await r.content.read(MAX_BYTES + 1)
                if len(raw) > MAX_BYTES:
                    return r.status, None
                try:
                    return r.status, json.loads(raw.decode("utf-8"))
                except ValueError:
                    return r.status, None
        except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError):
            return 0, None

    async def async_fetch(self, force: bool = False) -> bool:
        if self._busy or (not force and time.time() - self.last_try < FETCH_GAP):
            return False
        self._busy = True
        try:
            self.last_try = time.time()
            status, data = await self._request("GET", "/v1/wishes", params={"rid": self._rid()})
            d = clean_list(data) if status == 200 else None
            if d is None:
                self.err = "offline" if status == 0 else "fehler"
                return False
            self.data, self.err, self.last_ok = d, "", time.time()
            self._save()
            return True
        finally:
            self._busy = False

    def snapshot(self) -> dict[str, Any]:
        aktiv, mx = self._tier()
        return {"aktiv": aktiv, "max": mx, "err": self.err, "stand": int(self.last_ok), **self.data}

    async def forget(self) -> dict[str, Any]:
        """Alle eigenen Stimmen auf dem Server löschen, Ideen vom Zufallscode trennen, neuen Code anlegen."""
        status, _ = await self._request("POST", "/v1/wishes/forget", {"schema": 1, "rid": self._rid()})
        if status != 200:
            return {"ok": False, "code": "offline"}
        self.rid = ""
        self.data = {**self.data, "mine": [], "pending": 0}
        self.last_try = 0.0
        self._save()
        return {"ok": True}

    async def vote(self, wid: str, on: bool) -> dict[str, Any]:
        aktiv, mx = self._tier()
        if not _WID.match(wid or ""):
            return {"ok": False, "code": "format"}
        if not aktiv:
            return {"ok": False, "code": "sponsor"}
        status, d = await self._request("POST", "/v1/wishes/vote", {"schema": 1, "rid": self._rid(), "id": wid, "on": bool(on), "max": mx})
        if status == 200:
            if on:
                erf = self.hass.data.get(DOMAIN, {}).get("erfolge")
                if erf is not None:
                    erf.zaehlen("stimme:" + wid[:10])   # Erfolg „Stimme zählt“
            await self.async_fetch(True)
            return {"ok": True}
        return {"ok": False, "code": (d or {}).get("error", "offline") if isinstance(d, dict) else "offline"}

    async def idea(self, text: str) -> dict[str, Any]:
        t = clean_text(text)
        if not (TEXT_MIN <= len(t) <= TEXT_MAX):
            return {"ok": False, "code": "text"}
        status, d = await self._request("POST", "/v1/wishes/idea", {"schema": 1, "rid": self._rid(), "text": t, "max": self._tier()[1]})
        if status == 200:
            await self.async_fetch(True)
            return {"ok": True}
        return {"ok": False, "code": (d or {}).get("error", "offline") if isinstance(d, dict) else "offline"}
