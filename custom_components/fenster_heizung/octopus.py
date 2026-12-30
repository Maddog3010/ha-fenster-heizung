"""Octopus Energy (Deutschland): Strompreise direkt über die Kundenschnittstelle – nur Vertrag und Preise, keine Verbrauchsdaten.

Gleiche Schnittstelle wie tibber.py. Octopus meldet mit E-Mail und Passwort des Kundenkontos an und gibt dafür einen Schlüssel für etwa eine Stunde."""
from __future__ import annotations

import asyncio
import logging
import re
import time
from datetime import datetime
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import octopus_logic as O
from .const import DOMAIN
from .wallbox_plan import hourly_mean

_LOGGER = logging.getLogger(__name__)

URL = "https://api.oeg-kraken.energy/v1/graphql/"
TIMEOUT_S = 25
CACHE_S = 1800  # Vertrag und Preise ändern sich selten
WARTE_S = 600  # dynamischer Tarif: nachmittags, solange die Preise für morgen fehlen
FEHLER_S = 300
ABGELEHNT_S = 6 * 3600  # Anmeldung abgelehnt: nicht weiter anklopfen, sonst sperrt Octopus das Konto
RES = ("h", "q")

ANMELDEN = "mutation Anmelden($email: String!, $password: String!) { obtainKrakenToken(input: {email: $email, password: $password}) { token payload } }"
KONTEN = "query Konten { viewer { accounts { number } } }"
_RATEN = """__typename
 ... on SimpleProductUnitRateInformation { latestGrossUnitRateCentsPerKwh grossRateInformation { date grossRate rateValidToDate } }
 ... on TimeOfUseProductUnitRateInformation { rates { timeslotName latestGrossUnitRateCentsPerKwh grossRateInformation { date grossRate rateValidToDate }
  timeslotActivationRules { activeFromTime activeToTime } } }"""
_LISTE = """__typename
 ... on SimpleProductUnitRateInformation { latestGrossUnitRateCentsPerKwh }
 ... on TimeOfUseProductUnitRateInformation { rates { latestGrossUnitRateCentsPerKwh } }"""
VERTRAG = ("query Vertrag($konto: String!) { account(accountNumber: $konto) { allProperties { electricityMalos { maloNumber agreements {"
           " isActive isRevoked isTerminated validFrom validTo product { code description fullName isTimeOfUse }"
           " unitRateInformation { " + _RATEN + " } unitRateForecast { validFrom validTo unitRateInformation { " + _LISTE + " } } } } } } }")


class OctopusError(Exception):
    """Octopus nicht erreichbar oder eine unerwartete Antwort."""


class OctopusAbgelehnt(OctopusError):
    """E-Mail oder Passwort stimmen nicht."""


class OctopusAbgelaufen(OctopusError):
    """Der Schlüssel gilt nicht mehr."""


class OctopusManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, 1, f"{DOMAIN}_octopus", private=True, atomic_writes=True)
        self.email = ""
        self._pw = ""
        self.home = ""
        self.res = "h"
        self._jwt: tuple[str, float] = ("", 0.0)
        self._vertraege: list[dict[str, Any]] = []
        self._cache: dict[str, Any] | None = None
        self._next = 0.0  # frühester nächster Abruf
        self._abgelehnt = False
        self._err = ""
        self._busy = asyncio.Lock()

    async def async_start(self) -> None:
        d = await self._store.async_load()
        if isinstance(d, dict):
            self.email, self._pw = str(d.get("email") or "")[:200], str(d.get("pw") or "")[:200]
            self.home = str(d.get("home") or "")[:64]
            self.res = d.get("res") if d.get("res") in RES else "h"

    @property
    def connected(self) -> bool:
        return bool(self.email and self._pw)

    @property
    def zeitvariabel(self) -> bool:
        """Nur ein Tarif mit wechselnden Preisen dient den Modulen als Preisquelle. Bis zum ersten Abruf: ja."""
        v = self._wahl()
        return v is None or v["art"] in ("dyn", "fenster")

    def _wahl(self, vs: list[dict[str, Any]] | None = None, home: str | None = None) -> dict[str, Any] | None:
        vs = self._vertraege if vs is None else vs
        home = self.home if home is None else home
        return next((v for v in vs if v["id"] == home), vs[0] if vs else None)

    # ---- Schnittstelle
    async def _post(self, query: str, var: dict[str, Any], jwt: str = "") -> dict[str, Any]:
        s = async_get_clientsession(self.hass)
        try:
            async with asyncio.timeout(TIMEOUT_S):
                async with s.post(URL, json={"query": query, "variables": var}, headers={"Authorization": jwt} if jwt else {}) as r:
                    if r.status == 429:
                        raise OctopusError("Zu viele Anfragen, Octopus bittet um eine Pause")
                    if jwt and r.status in (401, 403):
                        raise OctopusAbgelaufen("Anmeldung abgelaufen")
                    if r.status not in (200, 400, 401, 403):
                        raise OctopusError(f"Octopus antwortet nicht richtig (HTTP {r.status})")
                    d = await r.json(content_type=None)
        except OctopusError:
            raise
        except (TimeoutError, OSError) as err:
            raise OctopusError("Keine Antwort von Octopus") from err
        except Exception as err:  # aiohttp- und JSON-Fehler
            raise OctopusError(f"Unerwartete Antwort von Octopus ({err.__class__.__name__})") from err
        if not isinstance(d, dict):
            raise OctopusError("Unerwartete Antwort von Octopus")
        f = d.get("errors")
        if f:
            e = f[0] if isinstance(f, list) and f and isinstance(f[0], dict) else {}
            code, text = str((e.get("extensions") or {}).get("errorCode") or ""), re.sub(r"\S+@\S+", "…", str(e.get("message") or ""))[:120]
            if code == "KT-CT-1199":
                raise OctopusError("Zu viele Anfragen, Octopus bittet um eine Pause")
            if jwt and code in ("KT-CT-1120", "KT-CT-1124", "KT-CT-1143"):
                raise OctopusAbgelaufen("Anmeldung abgelaufen")
            if not jwt and code in ("KT-CT-1134", "KT-CT-1135", "KT-CT-1138"):
                raise OctopusAbgelehnt("Octopus hat E-Mail oder Passwort nicht angenommen")
            if code == "KT-CT-11334":
                raise OctopusError("Octopus hat den Zugriff auf die Schnittstelle für dieses Konto nicht freigeschaltet")
            if not any((d.get("data") or {}).values()):
                raise OctopusError(f"Octopus meldet: {text or code or 'unbekannter Fehler'}")
        return d

    async def _anmelden(self, email: str, pw: str) -> tuple[str, float]:
        d = ((await self._post(ANMELDEN, {"email": email, "password": pw})).get("data") or {}).get("obtainKrakenToken") or {}
        jwt = str(d.get("token") or "")
        if not jwt:
            raise OctopusAbgelehnt("Octopus hat E-Mail oder Passwort nicht angenommen")
        try:
            bis = float((d.get("payload") or {}).get("exp"))
        except (AttributeError, TypeError, ValueError):
            bis = time.time() + 3000
        return jwt, bis - 120

    async def _lade(self, jwt: str) -> list[dict[str, Any]]:
        now, out = dt_util.utcnow(), []
        for k in O.lese_konten(await self._post(KONTEN, {}, jwt))[:5]:
            out += O.lese_vertraege(await self._post(VERTRAG, {"konto": k}, jwt), k, now)
        return out

    def _reihe(self, v: dict[str, Any], res: str) -> dict[str, Any]:
        fein = O.viertel(v, dt_util.now(), dt_util.DEFAULT_TIME_ZONE)
        return {"prices": fein if res == "q" else hourly_mean(fein), "fein": fein, "home_id": v["id"], "current_ct": v["raten"][0]["ct"] if v["art"] == "fest" else None}

    # ---- Bedienung
    async def async_test(self, email: str, pw: str) -> dict[str, Any]:
        """Verbindung prüfen; ohne Passwort mit den gespeicherten Daten."""
        email, pw = (email or "").strip()[:200], pw or ""
        if not pw and self.connected and email in ("", self.email):
            email, pw = self.email, self._pw
        if "@" not in email or not pw or len(pw) > 200:
            return {"ok": False, "error": "Bitte E-Mail und Passwort deines Octopus-Kontos eintragen"}
        try:
            vs = await self._lade((await self._anmelden(email, pw))[0])
        except OctopusError as err:
            return {"ok": False, "error": str(err)}
        if not vs:
            return {"ok": False, "error": "In diesem Konto wurde kein laufender Stromvertrag gefunden"}
        return {"ok": True, "homes": [self._kurz(v) for v in vs]}

    def _kurz(self, v: dict[str, Any]) -> dict[str, Any]:
        now = dt_util.now()
        r = self._reihe(v, "q")
        heute = [p["ct"] for p in r["prices"] if p["start"].astimezone(now.tzinfo).date() == now.date()]
        jetzt = self._ct(r, "q", now)
        return {"id": v["id"], "name": v["name"], "tarif": v["tarif"], "art": v["art"], "selbst": O.selbst_gesteuert(v), "fenster": O.fenster_liste(v),
                "price_now": None if jetzt is None else round(jetzt, 1), "min": round(min(heute), 1) if heute else None, "max": round(max(heute), 1) if heute else None,
                "tomorrow": any(p["start"].astimezone(now.tzinfo).date() > now.date() for p in r["prices"])}

    async def async_set(self, email: str | None, pw: str | None, home: str, res: str) -> None:
        """Speichern; eine leere E-Mail entfernt die Verbindung samt Zugangsdaten."""
        async with self._busy:
            if email is not None and not email.strip():
                self.email = self._pw = self.home = ""
                self.res = "h"
            else:
                if email is not None and pw:
                    self.email, self._pw = email.strip()[:200], pw[:200]
                self.home, self.res = str(home or "")[:64], res if res in RES else "h"
            self._jwt, self._vertraege, self._cache = ("", 0.0), [], None
            self._next, self._abgelehnt, self._err = 0.0, False, ""
            if self.connected:
                await self._store.async_save({"email": self.email, "pw": self._pw, "home": self.home, "res": self.res})
            else:
                await self._store.async_remove()

    async def async_prices(self, force: bool = False) -> dict[str, Any] | None:
        """Preise von heute und morgen. Nach einer abgelehnten Anmeldung wird erst nach Stunden oder neuem Speichern wieder gefragt."""
        if not self.connected:
            return None
        if time.time() >= self._next or (force and not self._abgelehnt):
            async with self._busy:
                if self.connected and (time.time() >= self._next or force):
                    await self._abruf()
        v = self._wahl()
        # Nach Mitternacht wandert „heute“ weiter, auch ohne neuen Abruf
        self._cache = self._reihe(v, self.res) if v is not None else None
        return self._cache

    async def _abruf(self) -> None:
        try:
            for n in (0, 1):
                if self._jwt[1] <= time.time():
                    self._jwt = await self._anmelden(self.email, self._pw)
                try:
                    vs = await self._lade(self._jwt[0])
                    break
                except OctopusAbgelaufen:
                    self._jwt = ("", 0.0)
                    if n:
                        raise
            if not vs:
                raise OctopusError("In diesem Konto wurde kein laufender Stromvertrag gefunden")
        except OctopusError as err:
            self._abgelehnt = isinstance(err, OctopusAbgelehnt)
            if str(err) != self._err:
                _LOGGER.warning("Octopus Energy: %s", err)
            self._err, self._next = str(err), time.time() + (ABGELEHNT_S if self._abgelehnt else FEHLER_S)
            return
        self._vertraege, self._err, self._abgelehnt = vs, "", False
        v, now = self._wahl(), dt_util.now()
        wartet = v["art"] == "dyn" and now.hour >= 12 and not any(p["start"].astimezone(now.tzinfo).date() > now.date() for p in O.viertel(v, now, dt_util.DEFAULT_TIME_ZONE))
        self._next = time.time() + (WARTE_S if wartet else CACHE_S)

    async def async_history(self, start: datetime, end: datetime) -> dict[int, float]:
        """Vergangene Stundenpreise (ct/kWh). Nach Uhrzeit aus dem Vertrag; dynamisch aus den Preisen, die Modul 14 gespeichert hat –
        eine Liste vergangener Börsenpreise gibt Octopus nicht heraus."""
        if not self._vertraege:
            await self.async_prices()
        v = self._wahl()
        if v is None:
            return {}
        if v["art"] != "dyn":
            return O.stunden_damals(v, start, end, dt_util.DEFAULT_TIME_ZONE)
        a, e, by = max(start.timestamp(), v["ab"]), end.timestamp(), {}
        for reihe in (getattr(self.hass.data.get(DOMAIN, {}).get("tarif"), "hist", None) or {}).values():
            for s, d, ct in ((x[0], x[1], x[2]) for x in reihe if len(x) >= 3):
                h = int(s) // 3600 * 3600
                if a <= h < e:
                    g = by.setdefault(h, [0.0, 0.0])
                    g[0], g[1] = g[0] + ct * d, g[1] + d
        return {h: g[0] / g[1] for h, g in by.items() if g[1] > 0}

    @staticmethod
    def _ct(c: dict[str, Any] | None, res: str, now: datetime) -> float | None:
        if not c:
            return None
        span = 900 if res == "q" else 3600
        return next((p["ct"] for p in c["prices"] if 0 <= (now - p["start"]).total_seconds() < span), c.get("current_ct"))

    def current_ct(self, now: datetime) -> float | None:
        return self._ct(self._cache, self.res, now)

    def view(self) -> dict[str, Any]:
        v = self._wahl()
        k = self._kurz(v) if v is not None else {}
        a, _, b = self.email.partition("@")
        return {"connected": self.connected, "user": f"{a[:2]}…@{b}" if self.connected else "", "home": k.get("tarif", ""), "home_id": k.get("id") or self.home, "res": self.res,
                "homes": [self._kurz(x) for x in self._vertraege], "art": k.get("art", ""), "selbst": k.get("selbst", False), "fenster": k.get("fenster", []),
                "price_now": k.get("price_now"), "error": self._err}
