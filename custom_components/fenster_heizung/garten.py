"""Modul 10: Garten & Bewässerung, Version 0.3 Build 3 (Zonen und Handbetrieb).

Der Nutzer legt Zonen an (Name, Art, Ventil, Max-Laufzeit) und startet einen Handlauf oder einen Test-Lauf.
Es gibt noch keinen Zeitplan und keine Automatik (kommt in Build 4 und 5): Es läuft nur, was der Nutzer von Hand startet.

Sicherheit, weil echte Ventile geschaltet werden:
- Max-Laufzeit je Zone: kein Lauf dauert länger, auch wenn eine längere Dauer verlangt wird.
- Genau ein Lauf gleichzeitig (schont Druck und Pumpe).
- Rückmeldung: Nach dem Öffnen muss das Ventil „an“ melden, sonst wird es wieder geschlossen und der Lauf abgebrochen.
- Watchdog (alle 30 Sekunden): Ein Ventil, das offen ist, ohne dass ein Lauf aktiv ist, wird geschlossen.
- Beim Start von Home Assistant und beim Entladen werden alle Zonen-Ventile geschlossen.

Oben stehen reine Rechenfunktionen ohne Home-Assistant-Importe (testbar), unten der Manager.
"""
from __future__ import annotations

import logging
import re
import time
from typing import Any

_LOGGER = logging.getLogger(__name__)

TICK_SECONDS = 30
LOG_MAX = 200
MAX_ZONES = 12
TEST_SECONDS = 10
FEEDBACK_WAIT_S = 6
EVENT = "fenster_heizung_garten"
# Art: (Anzeigename, Standard-Max-Laufzeit in Minuten)
KINDS: dict[str, tuple[str, int]] = {
    "lawn": ("Rasen (Regner)", 30),
    "bed": ("Beet (Tropfschlauch)", 45),
    "raised": ("Hochbeet", 20),
    "greenhouse": ("Gewächshaus", 20),
    "pot": ("Topfpflanzen", 20),
}
DOMAINS = ("switch", "valve", "input_boolean")
_ENT = re.compile(r"^(switch|valve|input_boolean)\.[a-z0-9_]{1,200}$")
_ZID = re.compile(r"^z[0-9a-z]{1,10}$")
ON_STATES = {"on", "open", "opening"}
BAD_STATES = {"unavailable", "unknown"}


class GartenFehler(ValueError):
    """Eingabe oder Zustand, den der Nutzer beheben kann (kein Programmfehler)."""


def empty_state() -> dict[str, Any]:
    return {"v": 1, "zones": [], "log": [], "pause_until": 0.0}


def _b36(n: int) -> str:
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    out = ""
    while n:
        n, r = divmod(n, 36)
        out = digits[r] + out
    return out or "0"


def new_id(used: set[str], now: float) -> str:
    base = _b36(int(now))[-6:]
    zid = "z" + base
    i = 0
    while zid in used:
        i += 1
        zid = "z" + base + _b36(i)
    return zid


def clean_name(raw: Any) -> str:
    name = " ".join(str(raw or "").split())[:40]
    if not name:
        raise GartenFehler("Bitte einen Namen eingeben")
    return name


def clean_zone(inp: dict[str, Any], used_ids: set[str], now: float, other_entities: set[str], zid: str | None = None) -> dict[str, Any]:
    """Prüft die Eingaben einer Zone und gibt die bereinigte Zone zurück."""
    kind = str(inp.get("kind") or "lawn")
    if kind not in KINDS:
        raise GartenFehler("Unbekannte Art der Zone")
    ent = str(inp.get("entity") or "").strip()
    if not _ENT.match(ent):
        raise GartenFehler("Bitte ein Ventil wählen (Schalter, Ventil oder Eingabe-Schalter)")
    if ent in other_entities:
        raise GartenFehler("Dieses Ventil gehört schon zu einer anderen Zone")
    try:
        max_min = int(inp.get("max_min", KINDS[kind][1]))
    except (TypeError, ValueError) as err:
        raise GartenFehler("Max. Laufzeit: bitte eine Zahl in Minuten") from err
    if not 1 <= max_min <= 120:
        raise GartenFehler("Max. Laufzeit: 1 bis 120 Minuten")
    try:
        area = float(inp.get("area") or 0)
    except (TypeError, ValueError) as err:
        raise GartenFehler("Fläche: bitte eine Zahl in m²") from err
    if not 0 <= area <= 5000:
        raise GartenFehler("Fläche: 0 bis 5000 m²")
    return {"id": zid or new_id(used_ids, now), "name": clean_name(inp.get("name")), "kind": kind, "entity": ent,
            "max_min": max_min, "area": round(area, 1)}


def clean_state(raw: Any) -> dict[str, Any]:
    st = empty_state()
    if not isinstance(raw, dict):
        return st
    seen_e: set[str] = set()
    for z in raw.get("zones") or []:
        try:
            if not isinstance(z, dict) or not _ZID.match(str(z.get("id", ""))):
                continue
            zone = clean_zone(z, set(), 0.0, seen_e, zid=str(z["id"]))
        except GartenFehler:
            continue
        seen_e.add(zone["entity"])
        st["zones"].append(zone)
        if len(st["zones"]) >= MAX_ZONES:
            break
    for e in (raw.get("log") or [])[-LOG_MAX:]:
        if isinstance(e, dict) and isinstance(e.get("t"), (int, float)):
            st["log"].append({"t": float(e["t"]), "zone": str(e.get("zone", ""))[:10], "name": str(e.get("name", ""))[:40],
                              "min": round(float(e.get("min", 0) or 0), 1), "why": str(e.get("why", ""))[:60]})
    try:
        st["pause_until"] = float(raw.get("pause_until") or 0.0)
    except (TypeError, ValueError):
        pass
    return st


def run_minutes(zone: dict[str, Any], wanted: Any) -> tuple[int, bool]:
    """Dauer eines Laufs in Minuten und ob sie auf die Max-Laufzeit gekürzt wurde."""
    try:
        m = int(wanted)
    except (TypeError, ValueError):
        m = int(zone["max_min"])
    if m < 1:
        raise GartenFehler("Dauer: mindestens 1 Minute")
    cap = int(zone["max_min"])
    return (cap, True) if m > cap else (m, False)


def is_on_state(state: str | None) -> bool:
    return state in ON_STATES


def watchdog_zones(zones: list[dict[str, Any]], runs: dict[str, Any], states: dict[str, str | None]) -> list[str]:
    """Zonen, deren Ventil offen ist, ohne dass ein Lauf aktiv ist (zu schließen)."""
    return [z["id"] for z in zones if z["id"] not in runs and is_on_state(states.get(z["entity"]))]


def expired_runs(runs: dict[str, Any], now: float) -> list[str]:
    return [zid for zid, r in runs.items() if now >= r["until"]]


def service_for(entity: str, on: bool) -> tuple[str, str]:
    dom = entity.split(".")[0]
    if dom == "valve":
        return "valve", "open_valve" if on else "close_valve"
    return dom, "turn_on" if on else "turn_off"


def public_zone(z: dict[str, Any]) -> dict[str, Any]:
    return {"id": z["id"], "name": z["name"], "kind": z["kind"], "entity": z["entity"], "max_min": z["max_min"], "area": z["area"]}


class GartenManager:
    """Zonenliste, Handlauf, Test-Lauf und Sicherheit der Bewässerung."""

    def __init__(self, hass) -> None:
        from .backup import SafeStore  # noqa: PLC0415
        from .const import DOMAIN  # noqa: PLC0415

        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_garten")
        self.st = empty_state()
        self.runs: dict[str, dict[str, Any]] = {}
        self._unsub_tick = None
        self._timers: dict[str, Any] = {}

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        from homeassistant.helpers.event import async_track_time_interval  # noqa: PLC0415
        from datetime import timedelta  # noqa: PLC0415

        self.st = clean_state(await self._store.async_load())
        await self._close_all("Start von Home Assistant")
        self._unsub_tick = async_track_time_interval(self.hass, self._tick, timedelta(seconds=TICK_SECONDS))

    def async_stop(self) -> None:
        if self._unsub_tick is not None:
            self._unsub_tick()
            self._unsub_tick = None
        for unsub in list(self._timers.values()):
            unsub()
        self._timers.clear()
        if self.runs:
            self.hass.async_create_task(self._close_all("Entladen"))

    def _save(self) -> None:
        self._store.async_delay_save(lambda: self.st, 0)

    # ---- Hilfen
    def _zone(self, zid: str) -> dict[str, Any]:
        for z in self.st["zones"]:
            if z["id"] == zid:
                return z
        raise GartenFehler("Zone nicht gefunden")

    def _state(self, entity: str) -> str | None:
        s = self.hass.states.get(entity)
        return None if s is None else s.state

    def _log(self, zone: dict[str, Any], minutes: float, why: str) -> None:
        self.st["log"].append({"t": time.time(), "zone": zone["id"], "name": zone["name"], "min": round(minutes, 1), "why": why})
        del self.st["log"][:-LOG_MAX]
        self._save()

    def _fire(self, zone: dict[str, Any], event: str, why: str = "") -> None:
        self.hass.bus.async_fire(EVENT, {"zone": zone["id"], "name": zone["name"], "event": event, "why": why})

    async def _switch(self, zone: dict[str, Any], on: bool) -> None:
        dom, svc = service_for(zone["entity"], on)
        await self.hass.services.async_call(dom, svc, {"entity_id": zone["entity"]}, blocking=True)

    async def _close_all(self, why: str) -> None:
        """Alle Zonen-Ventile schließen, die offen sind oder gerade laufen (Neustart, Entladen)."""
        for z in list(self.st["zones"]):
            if z["id"] in self.runs or is_on_state(self._state(z["entity"])):
                await self._end(z, why)

    async def _end(self, zone: dict[str, Any], why: str) -> None:
        run = self.runs.pop(zone["id"], None)
        unsub = self._timers.pop(zone["id"], None)
        if unsub is not None:
            unsub()
        try:
            await self._switch(zone, False)
        except Exception:  # noqa: BLE001 - Schließen wird beim nächsten Takt (Watchdog) erneut versucht
            _LOGGER.warning("Garten: Ventil %s nicht geschlossen", zone["entity"], exc_info=True)
        if run is not None:
            self._log(zone, (time.time() - run["start"]) / 60, why)
            self._fire(zone, "stop", why)
        elif why:
            self._log(zone, 0.0, why)

    async def _tick(self, _now) -> None:
        now = time.time()
        for zid in expired_runs(self.runs, now):
            z = next((x for x in self.st["zones"] if x["id"] == zid), None)
            if z is not None:
                await self._end(z, "Zeit abgelaufen")
        states = {z["entity"]: self._state(z["entity"]) for z in self.st["zones"]}
        for zid in watchdog_zones(self.st["zones"], self.runs, states):
            z = next(x for x in self.st["zones"] if x["id"] == zid)
            _LOGGER.warning("Garten: Ventil %s war offen ohne Lauf, geschlossen", z["entity"])
            await self._end(z, "Watchdog: Ventil war offen")

    # ---- Anzeige
    def snapshot(self) -> dict[str, Any]:
        now = time.time()
        zones = []
        for z in self.st["zones"]:
            r = self.runs.get(z["id"])
            zones.append({**public_zone(z), "state": self._state(z["entity"]), "running": r is not None,
                          "left_s": max(0, int(r["until"] - now)) if r else 0, "total_s": int(r["until"] - r["start"]) if r else 0,
                          "test": bool(r and r.get("test"))})
        return {"zones": zones, "log": self.st["log"][-30:][::-1], "pause_until": self.st["pause_until"], "now": now,
                "kinds": {k: {"name": v[0], "max_min": v[1]} for k, v in KINDS.items()}, "max_zones": MAX_ZONES}

    # ---- Zonen verwalten
    def _others(self, skip: str | None = None) -> set[str]:
        return {z["entity"] for z in self.st["zones"] if z["id"] != skip}

    async def async_add(self, inp: dict[str, Any]) -> dict[str, Any]:
        if len(self.st["zones"]) >= MAX_ZONES:
            raise GartenFehler(f"Höchstens {MAX_ZONES} Zonen")
        z = clean_zone(inp, {x["id"] for x in self.st["zones"]}, time.time(), self._others())
        self.st["zones"].append(z)
        self._save()
        return public_zone(z)

    async def async_update(self, zid: str, inp: dict[str, Any]) -> dict[str, Any]:
        old = self._zone(zid)
        if zid in self.runs:
            raise GartenFehler("Die Zone läuft gerade. Bitte zuerst stoppen")
        z = clean_zone(inp, set(), 0.0, self._others(zid), zid=zid)
        old.update(z)
        self._save()
        return public_zone(old)

    async def async_remove(self, zid: str) -> dict[str, Any]:
        z = self._zone(zid)
        if zid in self.runs:
            await self._end(z, "Zone gelöscht")
        self.st["zones"] = [x for x in self.st["zones"] if x["id"] != zid]
        self._save()
        return {"id": zid}

    # ---- Handlauf, Stopp, Pause, Test
    async def _begin(self, zone: dict[str, Any], seconds: float, *, test: bool = False) -> float:
        """Ventil öffnen, auf die Rückmeldung warten. Gibt die Reaktionszeit zurück (Sekunden), sonst Fehler."""
        from homeassistant.helpers.event import async_call_later  # noqa: PLC0415
        import asyncio  # noqa: PLC0415

        if self.runs:
            other = next(iter(self.runs))
            name = next((x["name"] for x in self.st["zones"] if x["id"] == other), "eine andere Zone")
            raise GartenFehler(f"„{name}“ läuft noch. Es läuft immer nur eine Zone")
        st = self._state(zone["entity"])
        if st is None or st in BAD_STATES:
            raise GartenFehler("Das Ventil ist gerade nicht erreichbar")
        t0 = time.time()
        self.runs[zone["id"]] = {"start": t0, "until": t0 + seconds, "test": test}
        try:
            await self._switch(zone, True)
            waited = 0.0
            while not is_on_state(self._state(zone["entity"])) and waited < FEEDBACK_WAIT_S:
                await asyncio.sleep(0.5)
                waited += 0.5
            if not is_on_state(self._state(zone["entity"])):
                raise GartenFehler("Das Ventil hat nicht geschaltet (keine Rückmeldung). Der Lauf wurde abgebrochen")
        except Exception:
            self.runs.pop(zone["id"], None)
            try:
                await self._switch(zone, False)
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Garten: Ventil %s nicht geschlossen", zone["entity"], exc_info=True)
            self._log(zone, 0.0, "Abbruch: Ventil hat nicht geschaltet")
            raise
        react = time.time() - t0
        self.runs[zone["id"]]["start"] = time.time()
        self.runs[zone["id"]]["until"] = time.time() + seconds

        async def _late(_now) -> None:
            self._timers.pop(zone["id"], None)
            if zone["id"] in self.runs:
                await self._end(zone, "Test beendet" if test else "Zeit abgelaufen")

        self._timers[zone["id"]] = async_call_later(self.hass, seconds, _late)
        self._fire(zone, "test" if test else "start", "Handlauf" if not test else "Test-Lauf")
        return round(react, 1)

    async def async_start_run(self, zid: str, minutes: Any = None) -> dict[str, Any]:
        z = self._zone(zid)
        m, capped = run_minutes(z, minutes)
        await self._begin(z, m * 60)
        return {"id": zid, "minutes": m, "capped": capped}

    async def async_stop_run(self, zid: str) -> dict[str, Any]:
        z = self._zone(zid)
        if zid not in self.runs:
            raise GartenFehler("Die Zone läuft nicht")
        await self._end(z, "Gestoppt von Hand")
        return {"id": zid}

    async def async_test(self, zid: str) -> dict[str, Any]:
        z = self._zone(zid)
        react = await self._begin(z, TEST_SECONDS, test=True)
        return {"id": zid, "seconds": TEST_SECONDS, "reaction_s": react}

    async def async_pause(self, hours: Any) -> dict[str, Any]:
        try:
            h = float(hours)
        except (TypeError, ValueError) as err:
            raise GartenFehler("Pause: bitte Stunden angeben") from err
        if not 0 <= h <= 168:
            raise GartenFehler("Pause: 0 bis 168 Stunden")
        self.st["pause_until"] = time.time() + h * 3600 if h else 0.0
        self._save()
        return {"pause_until": self.st["pause_until"]}
