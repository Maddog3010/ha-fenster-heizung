"""Fernschalter: Der Entwickler kann eine Funktion ohne neues Release abschalten (Statistik-Worker, Reiter „Flags“).

Abruf (höchstens alle 6 Stunden): GET /v1/flags – ohne Kennung, Version oder Module, alle bekommen dieselbe Antwort:
{"ok": true, "v": 1, "flags": {"name": {"msg": "Hinweis", "until": "2026.12.2b28"}}}. Es stehen nur abgeschaltete Funktionen
darin. „until“ (leer = alle) begrenzt den Schalter auf Versionen bis zu dieser. Ist der Server nicht erreichbar, bleibt der
zuletzt bekannte Stand gültig. Bekannte Namen: siehe KNOWN. Fehler werden still abgefangen.
"""
from __future__ import annotations

import asyncio
import json
import logging
import random
import re
import time
from datetime import timedelta
from typing import Any

import aiohttp
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

TIMEOUT = 10
EVERY = 6 * 3600          # Sekunden zwischen zwei Abrufen
CHECK_MIN = 30            # so oft wird geprüft, ob ein Abruf fällig ist
MAX_BYTES = 20_000
AGENT = "Strom-und-Waerme"
NAME_RE = re.compile(r"^[a-z][a-z0-9_]{1,39}$")
VER_RE = re.compile(r"^\d{4}\.\d{1,2}\.\d{1,3}(?:b\d{1,3})?$")
# Diese Funktionen kann der Entwickler heute abschalten (weitere kommen mit eigenem Aufruf von flag_off hinzu).
KNOWN = ("umfragen", "statistik")


def _vkey(tag: str) -> tuple[int, ...]:
    """Jahr.Monat.Release[bN]: Testversionen liegen vor der stabilen Version (2026.12.2b9 < 2026.12.2)."""
    m = re.match(r"^(\d+)\.(\d+)\.(\d+)(?:b(\d+))?$", tag or "")
    if not m:
        return (0, 0, 0, 0)
    return (int(m[1]), int(m[2]), int(m[3]), int(m[4]) if m[4] is not None else 10**6)


def clean(data: Any) -> dict[str, dict[str, str]] | None:
    """Antwort prüfen; None = unbrauchbar (dann bleibt der alte Stand). Unbekannte Namen werden mitgeführt, aber nur Text-Felder."""
    if not isinstance(data, dict) or data.get("ok") is not True or data.get("v") != 1 or not isinstance(data.get("flags"), dict):
        return None
    out: dict[str, dict[str, str]] = {}
    for k, x in list(data["flags"].items())[:30]:
        if not isinstance(k, str) or not NAME_RE.match(k) or not isinstance(x, dict):
            continue
        until = x.get("until") if isinstance(x.get("until"), str) else ""
        msg = x.get("msg") if isinstance(x.get("msg"), str) else ""
        out[k] = {"msg": re.sub(r"[\x00-\x1f\x7f<>]", " ", msg)[:120], "until": until if VER_RE.match(until) else ""}
    return out


def applies(flag: dict[str, str] | None, version: str) -> bool:
    """Gilt der Schalter für diese Version? Ohne „until“ für alle."""
    if flag is None:
        return False
    return not flag.get("until") or _vkey(version) <= _vkey(flag["until"])


class Fernschalter:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, "fenster_heizung_fernschalter")
        self.flags: dict[str, dict[str, str]] = {}
        self.version = ""
        self.last_ok = 0.0
        self.last_try = 0.0
        self._fetching = False
        self._unsubs: list[CALLBACK_TYPE] = []

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.flags = clean({"ok": True, "v": 1, "flags": d.get("flags") or {}}) or {}
            self.last_ok = float(d.get("last_ok") or 0)
            self.last_try = float(d.get("last_try") or 0)
        self.version = await self._version()
        self._unsubs.append(async_call_later(self.hass, random.randint(120, 900), self._tick))
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, timedelta(minutes=CHECK_MIN)))

    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"flags": self.flags, "last_ok": self.last_ok, "last_try": self.last_try}, 1)

    async def _version(self) -> str:
        from .api import _version
        return await _version(self.hass)

    @property
    def url(self) -> str:
        sts = self.hass.data.get(DOMAIN, {}).get("stats")
        if sts is not None:
            return sts.url
        from .stats import STATS_URL
        return STATS_URL

    def is_off(self, name: str) -> bool:
        return applies(self.flags.get(name), self.version)

    def message(self, name: str) -> str:
        return self.flags[name]["msg"] if self.is_off(name) else ""

    async def async_fetch(self) -> bool:
        if self._fetching:
            return False
        self._fetching = True
        try:
            self.last_try = time.time()
            try:
                sess = async_get_clientsession(self.hass)
                async with sess.get(self.url + "/v1/flags", timeout=aiohttp.ClientTimeout(total=TIMEOUT), headers={"User-Agent": AGENT}) as r:
                    raw = await r.content.read(MAX_BYTES + 1)
                    status = r.status
                new = clean(json.loads(raw)) if status == 200 and len(raw) <= MAX_BYTES else None
            except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError):
                new = None
            if new is None:   # nicht erreichbar oder unbrauchbar: letzter Stand bleibt
                self._save()
                return False
            self.flags, self.last_ok = new, self.last_try
            self.version = await self._version()
            self._save()
            return True
        finally:
            self._fetching = False

    async def _tick(self, _now: Any = None) -> None:
        if time.time() - self.last_ok >= EVERY and time.time() - self.last_try >= 1800:
            await self.async_fetch()


def flag_off(hass: HomeAssistant, name: str) -> bool:
    """True, wenn der Entwickler diese Funktion abgeschaltet hat (und sie für diese Version gilt)."""
    fs = hass.data.get(DOMAIN, {}).get("fernschalter")
    return bool(fs is not None and fs.is_off(name))
