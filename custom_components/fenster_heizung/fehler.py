"""Fehler-Statistik Build 1: Programmfehler von Strom & Wärme lokal sammeln (Fehlerprotokoll in Einstellungen → System).

Quellen:
- Backend: Meldungen ab „Fehler“ aus dem Logger von Strom & Wärme und jede Ausnahme, deren Stapel durch Code von
  Strom & Wärme läuft (auch wenn Home Assistant sie protokolliert, z. B. „Error handling message“).
- Befehle und Oberfläche: meldet das Dashboard über fenster_heizung/err_report (Schema-Fehler wie „expected str at 'id'“,
  unbekannte Befehle, Anzeigefehler).
Nur Programmfehler – keine Geräte-Diagnose. Alles wird bereinigt (fehler_logic.sanitize) und bleibt in Build 1 lokal.

Build 15 (Statistik): Mit eigener Zustimmung (zusätzlich zu den Fehlerberichten) geht einmal am Tag das komplette Fehlerprotokoll der letzten
24 Stunden als eine Datei an den Server – mit Uhrzeit, Aufrufkette und den Warnungen davor, bereinigt wie alles andere. Der Server behält
je Kennung nur eine Datei (die neue ersetzt die alte) und löscht sie nach 30 Tagen; der Nutzer kann sie ansehen und auf dem Server löschen.

Build 6 (Statistik): Mit Zustimmung geht einmal am Tag ein Bericht raus – auch ohne Fehler („0 Fehler“), mit Version, Kanal,
Home-Assistant-Version und den Kurzzeichen der aktiven Module. Daraus entstehen Fehlerquote je Version und Fehler je Modul.
"""
from __future__ import annotations

import asyncio
import collections
import logging
import random
import threading
import time
import traceback
import uuid
from datetime import timedelta
from typing import Any

import aiohttp
from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import fehler_logic as L
from .const import DOMAIN

_PKG = "custom_components.fenster_heizung"
REPORT_LIMIT = 30          # Meldungen aus der Oberfläche je Stunde
_SELF = "fehler.py"
TIMEOUT = 10
CTX_SECONDS = 600           # Build 15: Warnungen bis 10 Minuten vor einem Fehler gelten als „davor“
DEFAULT_URL = "https://stats.stromwaerme.dev"   # Cloudflare-Worker (Build 3: POST /v1/errors, /v1/errors/forget)


def _our_frames(tb, n: int = 3) -> list[tuple[str, int, str]]:
    """Build 12: bis zu n Stellen aus Strom & Wärme, innerste zuerst (die Aufrufkette)."""
    out = []
    for fr in traceback.extract_tb(tb):
        p = fr.filename.replace("\\", "/")
        if "/fenster_heizung/" in p and not p.endswith("/" + _SELF):
            out.append((p, fr.lineno or 0, fr.name))
    return out[::-1][:n]


def _our_frame(tb) -> tuple[str, int, str] | None:
    """Innerste Stelle im Stapel, die zu Strom & Wärme gehört."""
    best = None
    for fr in traceback.extract_tb(tb):
        p = fr.filename.replace("\\", "/")
        if "/fenster_heizung/" in p and not p.endswith("/" + _SELF):
            best = (p, fr.lineno or 0, fr.name)
    return best


class _Handler(logging.Handler):
    def __init__(self, owner: "FehlerSammler") -> None:
        super().__init__(level=logging.WARNING)
        self.owner = owner

    def emit(self, record: logging.LogRecord) -> None:   # läuft auch in Hilfs-Threads
        try:
            if getattr(record, "_fh_err", False):
                return
            ours = record.name.startswith(_PKG)
            line = L.sanitize(record.getMessage()) if ours and record.levelno >= logging.WARNING else ""
            try:
                self._emit(record, ours)
            finally:
                if line:
                    self.owner.ctx_push(line)   # Build 15: erst danach, damit ein Fehler nicht sein eigener „Vorgänger“ ist
        except Exception:  # noqa: BLE001 - der Sammler darf nie selbst stören
            pass

    def _emit(self, record: logging.LogRecord, ours: bool) -> None:
        try:
            exc = record.exc_info[1] if record.exc_info and record.exc_info[1] is not None else None
            frs = _our_frames(record.exc_info[2]) if exc is not None else []
            fr = frs[0] if frs else None
            if exc is None and not (ours and record.levelno >= logging.ERROR):
                return                                   # Warnungen ohne Ausnahme sind keine Programmfehler
            if exc is not None and not ours and fr is None:
                return                                   # Ausnahme ohne Bezug zu Strom & Wärme
            if fr is None and ours:
                fr = (record.pathname, record.lineno, record.funcName)
            if fr and fr[0].replace("\\", "/").endswith("/" + _SELF):
                return
            where = L.where_of(fr[0], fr[1], fr[2]) if fr else ""
            kind = type(exc).__name__ if exc is not None else ("Fehler" if record.levelno >= logging.ERROR else "Warnung")
            msg = str(exc) if exc is not None else record.getMessage()
            chain = [L.where_of(f[0], f[1], f[2]) for f in frs] if frs else ([where] if where else [])
            self.owner.record_threadsafe("backend", kind, where, msg, chain=chain)
        except Exception:  # noqa: BLE001 - der Sammler darf nie selbst stören
            pass


class FehlerSammler:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, f"{DOMAIN}_fehler")
        self._st: dict[str, Any] = L.empty()
        self._lock = threading.Lock()
        self._handler: _Handler | None = None
        self._version = ""
        self._rep: list[float] = []
        self._unsubs: list = []
        self._busy = False
        self._ctx: collections.deque = collections.deque(maxlen=L.LOG_CTX)   # Build 15: letzte Warnungen (Zeit, Text)

    async def async_start(self) -> None:
        try:
            self._st = L.clean(await self._store.async_load())
        except Exception:  # noqa: BLE001
            self._st = L.empty()
        try:
            from .api import _version
            self._version = await _version(self.hass)
        except Exception:  # noqa: BLE001
            self._version = ""
        L.prune(self._st, dt_util.now().date())
        L.log_prune(self._st, dt_util.now())
        self._handler = _Handler(self)
        logging.getLogger().addHandler(self._handler)
        self._unsubs.append(async_call_later(self.hass, random.randint(600, 3600), self._tick))
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, timedelta(minutes=60)))

    @callback
    def async_stop(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()
        if self._handler is not None:
            logging.getLogger().removeHandler(self._handler)
            self._handler = None
        self._store.async_delay_save(lambda: self._st, 0)

    # ---- Eintragen
    def record_threadsafe(self, src: str, kind: str, where: str, msg: str, cmd: str = "", dev: str = "", chain: list[str] | None = None) -> None:
        ctx = self.ctx_lines()
        with self._lock:
            e = L.add(self._st, src=src, kind=kind, where=where, msg=msg, today=dt_util.now().date(), version=self._version,
                      ha=HA_VERSION, cmd=cmd, dev=dev, chain=chain)
            c = self._st["cfg"]
            if e is not None and c["on"] and c["proto"]:   # Build 15: Journal nur mit Zustimmung zum Protokoll
                L.log_add(self._st, e, dt_util.now().strftime("%Y-%m-%dT%H:%M"), ctx)
        try:
            self.hass.loop.call_soon_threadsafe(self._save)
        except RuntimeError:
            pass

    def ctx_push(self, line: str) -> None:
        d = self.__dict__.get("_ctx")
        if d is None:
            d = self._ctx = collections.deque(maxlen=L.LOG_CTX)
        d.append((time.monotonic(), line))

    def ctx_lines(self) -> list[str]:
        """Die letzten Warnungen von Strom & Wärme (bereinigt, höchstens 10 Minuten alt) – kommen mit in die Protokoll-Zeile."""
        now = time.monotonic()
        return [t for ts, t in list(self.__dict__.get("_ctx") or ()) if now - ts <= CTX_SECONDS]

    @callback
    def _save(self) -> None:
        self._store.async_delay_save(lambda: self._st, 10)

    def stale(self, fe: str) -> bool:
        """Meldet eine Oberfläche, die nicht zur installierten Version passt? Ohne Angabe: Oberfläche älter als 2026.11.5b12 / 2026.11.4.12."""
        return bool(self._version) and fe != self._version

    def report(self, src: str, kind: str, where: str, msg: str, cmd: str = "", dev: str = "") -> bool:
        """Meldung aus der Oberfläche (Befehl oder Anzeige). Begrenzt, damit ein Fehler in einer Schleife nichts flutet."""
        now = time.monotonic()
        self._rep = [t for t in self._rep if now - t < 3600]
        if len(self._rep) >= REPORT_LIMIT or src not in ("befehl", "oberflaeche"):
            return False
        self._rep.append(now)
        self.record_threadsafe(src, kind, where, msg, cmd=cmd, dev=dev)
        return True

    # ---- Ansehen
    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            c = dict(self._st["cfg"])
            items = [dict(e, text=L.as_text(e), fix=L.fix_info(e, self._version) if c["on"] else None) for e in L.view(self._st)]
            rep = L.build_report(self._st, self._version, HA_VERSION, real=c["on"], mods=self._mods()) or {}
        sts = self.hass.data.get(DOMAIN, {}).get("stats")
        upd = [i for i in items if i["fix"] and i["fix"]["upd"]]
        return {"items": items, "version": self._version, "upd": {"n": len(upd), "to": max((i["fix"]["fx"] for i in upd), key=L.vkey, default="")}, "ha": HA_VERSION, "keep_days": L.KEEP_DAYS,
                "cfg": {"asked": c["asked"], "on": c["on"], "id": (c["id"][:4] + "…" + c["id"][-4:]) if c["id"] else "",
                        "last_ok": c["last_ok"], "last_try": c["last_try"], "err": c["err"], "skip": c["skip"],
                        "next": (max(c["last_ok"], c["last_try"]) + L.INTERVAL) if c["on"] else 0,
                        "stats_on": bool(sts is not None and getattr(sts, "on", False)), "channel": L.channel_of(self._version)},
                "proto": {"asked": c["proto_asked"], "on": c["proto"], "day": c["proto_day"], "err": c["proto_err"] if c["proto"] else "",
                          "n": sum(x["n"] for x in L.log_recent(self._st, dt_util.now())) if c["proto"] else 0},
                "report": rep, "now": time.time()}

    async def async_clear(self, fp: str = "") -> dict[str, Any]:
        with self._lock:
            if fp:
                self._st["items"].pop(fp, None)
            else:
                self._st["items"] = {}
        await self._store.async_save(self._st)
        return self.snapshot()

    # ---- Build 2: Fehlerberichte senden (eigene Zustimmung, eigene Kennung)
    @property
    def url(self) -> str:
        sts = self.hass.data.get(DOMAIN, {}).get("stats")
        return str(getattr(sts, "url", "") or DEFAULT_URL).rstrip("/")   # Entwickler-Testserver aus der Versions-Statistik gilt mit

    def _cfg_save(self) -> None:
        self._store.async_delay_save(lambda: self._st, 1)

    async def async_answer(self, on: bool) -> dict[str, Any]:
        """Zustimmung aus der Nachfrage oder dem Schalter. „Nein“ erzeugt nie eine Kennung; „Aus“ löscht auch auf dem Server."""
        c = self._st["cfg"]
        c["asked"] = True
        if on and not c["on"]:
            c.update(on=True, id=str(uuid.uuid4()), last_ok=0.0, last_try=0.0, err="")
            self._unsubs.append(async_call_later(self.hass, 60, self._tick))   # erster Bericht kurz danach (falls es Fehler gibt)
            self._cfg_save()
        elif not on and c["on"]:
            return await self.async_forget()
        else:
            self._cfg_save()
        return self.snapshot()

    async def async_skip(self, fp: str, skip: bool) -> dict[str, Any]:
        """„Weglassen“: dieser Fehler wird nie gesendet (bleibt im Protokoll)."""
        c = self._st["cfg"]
        s = [x for x in c["skip"] if x != fp]
        c["skip"] = (s + [fp])[-L.MAX_ENTRIES:] if skip else s
        self._cfg_save()
        return self.snapshot()

    def _mods(self) -> list[str]:
        """Aktive Module als Kurzzeichen (Build 6, für „Fehler je Modul“). Fehlt etwas, ist die Liste eben kürzer."""
        d = self.hass.data.get(DOMAIN, {})
        on: Any = {}
        try:
            on = d["wasser"].modules["on"]
        except (KeyError, AttributeError, TypeError):
            pass
        return L.active_mods(on, getattr(d.get("addons"), "inst", None))

    async def _post(self, path: str, body: dict[str, Any]) -> int:
        return (await self._post_json(path, body))[0]

    async def _post_json(self, path: str, body: dict[str, Any]) -> tuple[int, Any]:
        """Status und (falls vorhanden) JSON-Antwort. Eine kaputte Antwort zählt wie keine."""
        try:
            sess = async_get_clientsession(self.hass)
            async with sess.post(self.url + path, json=body, timeout=aiohttp.ClientTimeout(total=TIMEOUT)) as r:
                try:
                    data = await r.json(content_type=None) if 200 <= r.status < 300 else None
                except (ValueError, aiohttp.ClientError):
                    data = None
                return r.status, data
        except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError):
            return 0, None

    async def async_send(self, force: bool = False) -> dict[str, Any]:
        """Bericht senden – nur wenn eingeschaltet. Build 6: auch ohne neue Fehler (Tages-Meldung „0 Fehler“)."""
        c = self._st["cfg"]
        if not c["on"] or self._busy:
            return {"sent": False, "why": "aus" if not c["on"] else "läuft"}
        mods = self._mods()
        with self._lock:
            rep = L.build_report(self._st, self._version, HA_VERSION, mods=mods)
        if not rep:
            return {"sent": False, "why": "aus"}
        self._busy = True
        try:
            st, data = await self._post_json("/v1/errors", rep)
            now = time.time()
            if 200 <= st < 300:
                with self._lock:
                    L.mark_sent(self._st, rep, now)
                    # Build 7: Status der eigenen Fehler (offen, in Arbeit, behoben in X) – „ignoriert“ kommt nicht zurück
                    if isinstance(data, dict) and "status" in data:
                        L.apply_status(self._st, rep, data.get("status"), dt_util.now().date())
            else:
                c["last_try"] = now
                c["err"] = "offline" if st == 0 else "noch nicht" if st == 404 else "zu oft" if st == 429 else f"http{st}"
            self._cfg_save()
            return {"sent": 200 <= st < 300, "n": len(rep["errors"]), "why": c["err"]}
        finally:
            self._busy = False

    async def async_forget(self) -> dict[str, Any]:
        """Server bitten, alle Berichte dieser Kennung zu löschen; dann ausschalten und Kennung vergessen."""
        c = self._st["cfg"]
        ok = True
        if c["id"]:
            st = await self._post("/v1/errors/forget", {"schema": L.SCHEMA, "id": c["id"]})
            ok = 200 <= st < 300
        c.update(on=False, id="", last_ok=0.0, last_try=0.0, err="", asked=True, proto=False, proto_asked=False, proto_day="", proto_try=0.0, proto_err="")
        with self._lock:
            L.clear_status(self._st)   # ohne Zustimmung keine Rückmeldung
            self._st["log"] = []       # Build 15: der Server löscht mit den Berichten auch das Protokoll
        self._cfg_save()
        return {**self.snapshot(), "forgotten": ok}

    # ---- Build 15: komplettes Fehlerprotokoll (eigene Zustimmung, eine Datei je Nutzer, einmal am Tag)
    async def async_proto(self, on: bool) -> dict[str, Any]:
        """Protokoll ein- oder ausschalten. Es gibt es nur mit eingeschalteten Fehlerberichten; „Aus“ löscht auch die Datei auf dem Server."""
        c = self._st["cfg"]
        if not c["on"]:
            return self.snapshot()
        c["proto_asked"] = True
        if on and not c["proto"]:
            c.update(proto=True, proto_day="", proto_try=0.0, proto_err="", proto_h=random.randint(2, 4))
            self._cfg_save()
            return self.snapshot()
        if not on and c["proto"]:
            ok = await self._proto_server_delete()
            c.update(proto=False, proto_day="", proto_try=0.0, proto_err="")
            with self._lock:
                self._st["log"] = []
            self._cfg_save()
            return {**self.snapshot(), "deleted": ok}
        self._cfg_save()
        return self.snapshot()

    async def _proto_server_delete(self) -> bool:
        c = self._st["cfg"]
        if not c["id"]:
            return True
        st = await self._post("/v1/errors/log/forget", {"schema": L.LOG_SCHEMA, "id": c["id"]})
        return 200 <= st < 300

    async def async_proto_delete(self) -> dict[str, Any]:
        """Nur die Datei auf dem Server löschen; das Protokoll bleibt an, morgen kommt eine neue."""
        ok = await self._proto_server_delete()
        c = self._st["cfg"]
        c["proto_day"] = dt_util.now().date().isoformat()   # heute nicht gleich wieder hochladen
        self._cfg_save()
        return {**self.snapshot(), "deleted": ok}

    def proto_view(self) -> dict[str, Any]:
        """Genau die Datei, die als Nächstes gesendet würde (Kennung gekürzt)."""
        with self._lock:
            body = L.build_log(self._st, self._version, HA_VERSION, self._mods(), dt_util.now())
        if body:
            body = {**body, "id": body["id"][:4] + "…" + body["id"][-4:]}
        return {"file": body, "n": len(body["entries"]) if body else 0}

    async def async_send_log(self) -> dict[str, Any]:
        """Protokoll senden – höchstens einmal am Tag. Der Server behält nur die neueste Datei je Kennung; ein zweiter Versuch am selben Tag wird abgelehnt."""
        c = self._st["cfg"]
        if not (c["on"] and c["proto"]) or self._busy:
            return {"sent": False, "why": "aus" if not (c["on"] and c["proto"]) else "läuft"}
        now = dt_util.now()
        with self._lock:
            body = L.build_log(self._st, self._version, HA_VERSION, self._mods(), now)
        if not body:
            return {"sent": False, "why": "nichts"}
        self._busy = True
        try:
            st = await self._post("/v1/errors/log", body)
            if 200 <= st < 300 or st == 409:   # 409 = heute schon erhalten
                c.update(proto_day=now.date().isoformat(), proto_try=0.0, proto_err="")
            else:
                c["proto_try"] = time.time()
                c["proto_err"] = ("offline" if st == 0 else "noch kein Bericht" if st == 403 else "noch nicht" if st in (404, 503) else "zu oft" if st == 429 else f"http{st}")
            self._cfg_save()
            return {"sent": 200 <= st < 300 or st == 409, "n": len(body["entries"]), "why": c["proto_err"]}
        finally:
            self._busy = False

    async def _tick(self, _now: Any = None) -> None:
        if L.is_due(self._st, time.time()):
            await self.async_send()
        now = dt_util.now()
        with self._lock:
            L.log_prune(self._st, now)
        if L.log_due(self._st, now, time.time()):
            await self.async_send_log()
