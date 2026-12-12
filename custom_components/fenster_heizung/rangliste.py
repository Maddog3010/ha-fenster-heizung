"""Rangliste der Erfolge (Zweig next): freiwillig, nur nach ausdrücklicher Zustimmung in der Lounge.

Was gesendet wird, steht in kern/rangliste_logic.py (Spitzname, erreichte Stufen, Startdatum, Sponsor-Stufe, Zufallscode nur für die
Rangliste). Austreten löscht den Eintrag auf dem Server und alles hier. Fehler werden still abgefangen: Die Erfolge laufen normal weiter.
"""
from __future__ import annotations

import asyncio
import json
import logging
import random
import time
from datetime import timedelta
from typing import Any

import aiohttp
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .kern import rangliste_logic as R

_LOGGER = logging.getLogger(__name__)

TIMEOUT = 10
MAX_BYTES = 60_000
AGENT = "Strom-und-Waerme"


class Rangliste:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, f"{DOMAIN}_rangliste")
        self.on = False
        self.rid = ""
        self.name = ""
        self.since = ""          # Tag der Zustimmung
        self.proof = False       # Zustimmung, den Sponsor-Nachweis (Schlüssel/GitHub-Token) mitzusenden
        self.view: dict[str, Any] | None = None
        self.last_ok = 0.0
        self.last_try = 0.0
        self.err = ""
        self._busy = False
        self._unsubs: list[CALLBACK_TYPE] = []

    # ------------------------------------------------------------ Start, Speichern
    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict) and d.get("on") is True and R.ID_RE.match(str(d.get("rid") or "")):
            self.on, self.rid = True, d["rid"]
            self.name = R.sauberer_name(d.get("name"))
            self.since = str(d.get("since") or "")[:10]
            self.proof = d.get("proof") is True
            self.view = R.clean_view(d.get("view"))
            self.last_ok = float(d.get("last_ok") or 0)
            self.last_try = float(d.get("last_try") or 0)
        self._unsubs.append(async_call_later(self.hass, random.randint(300, 1200), self._tick))
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, timedelta(minutes=30)))

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: ({"on": True, "rid": self.rid, "name": self.name, "since": self.since, "proof": self.proof, "view": self.view, "last_ok": self.last_ok, "last_try": self.last_try}
                                              if self.on else {"on": False}), 1)

    # ------------------------------------------------------------ Umgebung
    @property
    def url(self) -> str:
        sts = self.hass.data.get(DOMAIN, {}).get("stats")
        if sts is not None:
            return sts.url
        from .stats import STATS_URL
        return STATS_URL

    async def _version(self) -> str:
        from .api import _version
        return await _version(self.hass)

    def _tier(self) -> str:
        spn = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return spn.stats_tier() if spn is not None else "none"
        except Exception:  # noqa: BLE001 - die Sponsor-Prüfung darf die Rangliste nie stören
            return "none"

    def _nachweis(self) -> dict[str, str]:
        if not self.proof:
            return {}
        spn = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return spn.nachweis() if spn is not None else {}
        except Exception:  # noqa: BLE001
            return {}

    def _payload(self, rid: str, name: str, version: str) -> dict[str, Any] | None:
        erf = self.hass.data.get(DOMAIN, {}).get("erfolge")
        if erf is None or not erf.start:
            return None
        return R.build_payload(rid, name, version, erf.start, erf.stand, int(erf.bonus.get("punkte", 0)), int(erf.ch.get("punkte", 0)), self._tier())

    async def _post(self, path: str, body: dict[str, Any]) -> tuple[int, Any]:
        """(Status, JSON) – Status 0 = nicht erreichbar."""
        try:
            sess = async_get_clientsession(self.hass)
            kw = {"timeout": aiohttp.ClientTimeout(total=TIMEOUT), "headers": {"User-Agent": AGENT, "content-type": "application/json"},
                  "data": json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode()}
            async with sess.post(self.url + path, **kw) as r:
                raw = await r.content.read(MAX_BYTES + 1)
                data = None
                if len(raw) <= MAX_BYTES:
                    try:
                        data = json.loads(raw)
                    except ValueError:
                        data = None
                return r.status, data
        except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError):
            return 0, None

    # ------------------------------------------------------------ Für das Panel
    async def snapshot(self) -> dict[str, Any]:
        ver = await self._version()
        rid = self.rid or "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41"
        pay = self._payload(rid, self.name or "Sonnenfuchs", ver)
        if pay is not None:
            pay = {**pay, "rid": rid[:4] + "…" + rid[-4:]}      # Zufallscode nur gekürzt zeigen
        return {"ok": True, "on": self.on, "name": self.name, "since": self.since, "view": self.view, "last_ok": self.last_ok, "err": self.err,
                "tier": self._tier(), "proof": self.proof, "nachweis": R.maskiert(self._nachweis_alle()), "payload": pay, "name_ok": (self.view or {}).get("name_ok", True)}

    def _nachweis_alle(self) -> dict[str, str]:
        spn = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return spn.nachweis() if spn is not None else {}
        except Exception:  # noqa: BLE001
            return {}

    # ------------------------------------------------------------ Aktionen
    async def async_set_proof(self, ja: bool) -> dict[str, Any]:
        self.proof = bool(ja)
        self._save()
        if self.on:
            await self.async_send(force=True)
        return await self.snapshot()

    async def async_join(self, name: str) -> dict[str, Any]:
        self.proof = True        # „Mitmachen“ stimmt auch dem Nachweis zu (steht unter „Das wird gesendet“)
        if not self.on:
            self.on, self.rid, self.view, self.err = True, R.neue_kennung(), None, ""
            self.since = time.strftime("%Y-%m-%d")
            self.last_ok = self.last_try = 0.0
        self.name = R.sauberer_name(name)
        await self.async_send(force=True)
        return await self.snapshot()

    async def async_set_name(self, name: str) -> dict[str, Any]:
        if self.on:
            self.name = R.sauberer_name(name)
            await self.async_send(force=True)
        return await self.snapshot()

    async def async_leave(self) -> dict[str, Any]:
        """Austreten und löschen: erst auf dem Server, dann hier. Ist der Server nicht erreichbar, wird hier trotzdem gelöscht."""
        gone = True
        if self.on and self.rid:
            status, _ = await self._post("/v1/rang/forget", {"rid": self.rid})
            gone = status == 200
        self.on, self.rid, self.name, self.since, self.view, self.err, self.proof = False, "", "", "", None, "", False
        self.last_ok = self.last_try = 0.0
        self._save()
        snap = await self.snapshot()
        snap["server_gelöscht"] = gone
        return snap

    async def async_refresh(self) -> dict[str, Any]:
        if self.on and self.rid:
            status, data = await self._post("/v1/rang/top", {"rid": self.rid})
            v = R.clean_view(data) if status == 200 else None
            if v is not None:
                self.view, self.err = v, ""
            elif status == 404:       # Eintrag auf dem Server weg: neu melden
                await self.async_send(force=True)
            else:
                self.err = "offline" if status == 0 else f"http{status}"
            self._save()
        return await self.snapshot()

    async def async_send(self, force: bool = False) -> bool:
        if not self.on or self._busy or not self.rid:
            return False
        pay = self._payload(self.rid, self.name, await self._version())
        if pay is None:
            self.err = "keine Erfolge"
            return False
        self._busy = True
        try:
            self.last_try = time.time()
            status, data = await self._post("/v1/rang/submit", {**pay, **self._nachweis()})
            v = R.clean_view(data) if status == 200 else None
            if v is not None:
                self.view, self.last_ok, self.err = v, self.last_try, ""
                if v["name_ok"] and v["me"]["name"]:
                    self.name = v["me"]["name"]
                elif v["me"]["name"]:
                    self.name = v["me"]["name"]      # der Server hat einen anderen Namen vergeben (Filter, doppelt)
            else:
                self.err = "offline" if status == 0 else "zu schnell" if status == 429 else "aus" if status == 503 else f"http{status}"
            self._save()
            return v is not None
        finally:
            self._busy = False

    async def _tick(self, _now: Any = None) -> None:
        if self.on and R.ist_faellig(time.time(), self.last_ok, self.last_try):
            await self.async_send()
