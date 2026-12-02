"""Modul 10: Garten & Bewässerung, Version 0.4 Build 4 (Zeitplan, Wasserzähler, Verlauf).

Der Nutzer legt Zonen an (Name, Art, Ventil, Max-Laufzeit) und startet einen Handlauf oder einen Test-Lauf.
Build 4: Wochenplan je Zone (Tage, bis zu drei Startzeiten als Uhrzeit, nach Sonnenaufgang oder vor Sonnenuntergang, Dauer),
Jahreszeit-Faktor in Prozent, Warteschlange (eine zweite Zone wartet bis zu 30 Minuten), Liter je Lauf (Wasserzähler,
Durchfluss-Sensor oder Schätzwert l/min), Leck-Verdacht und Verlauf mit Grund. Es gibt noch keinen Regen-Check und keine
Bodenfeuchte (Build 5): Der Zeitplan wässert bis dahin auch bei Regen; „Pause 24 h“ hält ihn an.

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
from datetime import date, datetime, timedelta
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
GRACE_MIN = 10          # eine verpasste Startzeit (z. B. nach einem Neustart) wird nur so lange nachgeholt
QUEUE_MIN = 30          # so lange wartet eine zweite Zone, bis die erste fertig ist
MAX_STARTS = 3
MODES = ("time", "sunrise", "sunset")
SRCS = ("est", "meter", "flow")
LPM_DEFAULT = {"lawn": 8.0, "bed": 4.0, "raised": 3.0, "greenhouse": 3.0, "pot": 2.0}
LEAK_METER_L = 15.0     # Zähler steigt ohne Lauf um so viele Liter zwischen zwei Takten: Leck-Verdacht
LEAK_FLOW_LPM = 3.0     # Durchfluss ohne Lauf über diesem Wert in zwei Takten hintereinander: Leck-Verdacht
LEAK_QUIET_S = 120      # so lange nach Start oder Ende eines Laufs wird nicht auf Lecks geprüft (Zähler hinkt nach)
LEAK_REPEAT_S = 3600
LITERS_DAYS = 400
_SENS = re.compile(r"^sensor\.[a-z0-9_]{1,200}$")
_HM = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
_ENT = re.compile(r"^(switch|valve|input_boolean)\.[a-z0-9_]{1,200}$")
_ZID = re.compile(r"^z[0-9a-z]{1,10}$")
ON_STATES = {"on", "open", "opening"}
BAD_STATES = {"unavailable", "unknown"}


class GartenFehler(ValueError):
    """Eingabe oder Zustand, den der Nutzer beheben kann (kein Programmfehler)."""


def empty_state() -> dict[str, Any]:
    return {"v": 2, "zones": [], "log": [], "pause_until": 0.0, "factor": 100, "leak": True, "fired": [], "liters": {}}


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


def default_plan() -> dict[str, Any]:
    return {"on": False, "days": [], "starts": [], "min": 15}


def clean_plan(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Wochenplan einer Zone. strict: Fehler melden (Eingabe); sonst Kaputtes still weglassen (gespeicherte Daten)."""
    if not isinstance(raw, dict):
        return default_plan()
    out = default_plan()
    out["on"] = bool(raw.get("on"))
    days = set()
    for d in raw.get("days") or []:
        try:
            di = int(d)
        except (TypeError, ValueError):
            if strict:
                raise GartenFehler("Plan: ungültiger Wochentag") from None
            continue
        if 0 <= di <= 6:
            days.add(di)
        elif strict:
            raise GartenFehler("Plan: ungültiger Wochentag")
    out["days"] = sorted(days)
    for st_ in (raw.get("starts") or [])[:MAX_STARTS]:
        if not isinstance(st_, dict):
            continue
        mode = str(st_.get("mode") or "time")
        if mode not in MODES:
            if strict:
                raise GartenFehler("Plan: unbekannte Startart")
            continue
        t = str(st_.get("t") or "06:00")
        if not _HM.match(t):
            if strict:
                raise GartenFehler("Plan: Uhrzeit bitte als HH:MM")
            continue
        try:
            off = int(st_.get("off") or 0)
        except (TypeError, ValueError):
            if strict:
                raise GartenFehler("Plan: Versatz in Minuten") from None
            off = 0
        if not -180 <= off <= 180:
            if strict:
                raise GartenFehler("Plan: Versatz höchstens 180 Minuten")
            off = max(-180, min(180, off))
        out["starts"].append({"mode": mode, "t": t, "off": off})
    try:
        m = int(raw.get("min", 15))
    except (TypeError, ValueError):
        if strict:
            raise GartenFehler("Plan: Dauer in Minuten") from None
        m = 15
    if not 1 <= m <= 120:
        if strict:
            raise GartenFehler("Plan: Dauer 1 bis 120 Minuten")
        m = max(1, min(120, m))
    out["min"] = m
    if strict and out["on"] and (not out["days"] or not out["starts"]):
        raise GartenFehler("Plan: für den Zeitplan mindestens einen Tag und eine Startzeit wählen")
    return out


def start_dt(start: dict[str, Any], day: date, rise: datetime | None, sset: datetime | None, tz) -> datetime | None:
    """Startzeitpunkt einer Startzeit an einem Tag (None, wenn der Sonnenstand fehlt)."""
    if start["mode"] == "time":
        h, m = int(start["t"][:2]), int(start["t"][3:])
        return datetime(day.year, day.month, day.day, h, m, tzinfo=tz)
    base = rise if start["mode"] == "sunrise" else sset
    return None if base is None else base + timedelta(minutes=int(start["off"]))


def sun_today(next_rising: str | None, next_setting: str | None, day: date, tz) -> tuple[datetime | None, datetime | None]:
    """Sonnenauf- und -untergang für den Tag aus den nächsten Ereignissen von sun.sun (Uhrzeit des Ereignisses, genau auf etwa 2 Minuten)."""
    def one(iso):
        try:
            d = datetime.fromisoformat(str(iso)).astimezone(tz)
        except (TypeError, ValueError):
            return None
        return d.replace(year=day.year, month=day.month, day=day.day)
    return one(next_rising), one(next_setting)


def due_starts(zones: list[dict[str, Any]], now: datetime, fired: set[str], rise: datetime | None, sset: datetime | None) -> list[tuple[str, int, datetime]]:
    """Startzeiten, die jetzt dran sind (nicht älter als GRACE_MIN) und noch nicht ausgelöst wurden."""
    out = []
    for z in zones:
        pl = z.get("plan") or {}
        if not pl.get("on") or now.weekday() not in pl.get("days", []):
            continue
        for i, st_ in enumerate(pl.get("starts", [])):
            t = start_dt(st_, now.date(), rise, sset, now.tzinfo)
            key = f"{now.date().isoformat()}:{z['id']}:{i}"
            if t is not None and t <= now < t + timedelta(minutes=GRACE_MIN) and key not in fired:
                out.append((z["id"], i, t))
    return sorted(out, key=lambda x: x[2])


def scheduled_minutes(zone: dict[str, Any], factor: int) -> tuple[int, bool]:
    """Dauer eines Zeitplan-Laufs mit Jahreszeit-Faktor, gekürzt auf die Max-Laufzeit."""
    m = max(1, round(int(zone["plan"]["min"]) * int(factor) / 100))
    cap = int(zone["max_min"])
    return (cap, True) if m > cap else (m, False)


def liters_from_state(state: str | None, unit: str | None) -> float | None:
    """Wasserzählerstand oder Durchfluss als Zahl (Zähler in m³ werden in Liter umgerechnet)."""
    try:
        v = float(state)
    except (TypeError, ValueError):
        return None
    u = (unit or "").replace(" ", "").lower()
    return v * 1000.0 if u in ("m³", "m3") else v


def calc_liters(zone: dict[str, Any], minutes: float, m0: float | None, m1: float | None, flows: list[float]) -> tuple[float, str]:
    """Liter eines Laufs und die Art („gemessen“ oder „geschätzt“)."""
    src = zone.get("src", "est")
    if src == "meter" and m0 is not None and m1 is not None and m1 >= m0:
        return round(m1 - m0, 1), "gemessen"
    if src == "flow" and flows:
        return round(sum(flows) / len(flows) * minutes, 1), "gemessen"
    return round(float(zone.get("lpm", 0)) * minutes, 1), "geschätzt"


def liters_sum(liters: dict[str, float], today: date) -> dict[str, float]:
    """Liter heute, in den letzten 7 Tagen und im laufenden Jahr."""
    t = today.isoformat()
    week = {(today - timedelta(days=i)).isoformat() for i in range(7)}
    return {"today": round(liters.get(t, 0.0), 1), "week": round(sum(v for k, v in liters.items() if k in week), 1),
            "year": round(sum(v for k, v in liters.items() if k.startswith(f"{today.year}-")), 1)}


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
    src = str(inp.get("src") or "est")
    if src not in SRCS:
        raise GartenFehler("Unbekannte Quelle für die Wassermenge")
    sensor = str(inp.get("sensor") or "").strip()
    if src != "est" and not _SENS.match(sensor):
        raise GartenFehler("Bitte den Sensor für die Wassermenge wählen")
    if src == "est":
        sensor = ""
    try:
        lpm = LPM_DEFAULT[kind] if inp.get("lpm") in (None, "") else float(inp["lpm"])
    except (TypeError, ValueError) as err:
        raise GartenFehler("Wassermenge: bitte Liter pro Minute als Zahl") from err
    if not 0.1 <= lpm <= 200:
        raise GartenFehler("Wassermenge: 0,1 bis 200 Liter pro Minute")
    plan = clean_plan(inp["plan"]) if "plan" in inp else default_plan()
    return {"id": zid or new_id(used_ids, now), "name": clean_name(inp.get("name")), "kind": kind, "entity": ent,
            "max_min": max_min, "area": round(area, 1), "src": src, "sensor": sensor, "lpm": round(lpm, 1), "plan": plan}


def clean_state(raw: Any) -> dict[str, Any]:
    st = empty_state()
    if not isinstance(raw, dict):
        return st
    seen_e: set[str] = set()
    for z in raw.get("zones") or []:
        try:
            if not isinstance(z, dict) or not _ZID.match(str(z.get("id", ""))):
                continue
            zone = clean_zone({**z, "plan": _load_plan(z.get("plan"))}, set(), 0.0, seen_e, zid=str(z["id"]))
        except GartenFehler:
            continue
        seen_e.add(zone["entity"])
        st["zones"].append(zone)
        if len(st["zones"]) >= MAX_ZONES:
            break
    for e in (raw.get("log") or [])[-LOG_MAX:]:
        if isinstance(e, dict) and isinstance(e.get("t"), (int, float)):
            st["log"].append({"t": float(e["t"]), "zone": str(e.get("zone", ""))[:10], "name": str(e.get("name", ""))[:40],
                              "min": round(float(e.get("min", 0) or 0), 1), "why": str(e.get("why", ""))[:80],
                              "l": round(float(e.get("l", 0) or 0), 1), "src": str(e.get("src", ""))[:12]})
    try:
        st["pause_until"] = float(raw.get("pause_until") or 0.0)
        st["factor"] = max(30, min(200, int(raw.get("factor", 100))))
    except (TypeError, ValueError):
        pass
    st["leak"] = bool(raw.get("leak", True))
    st["fired"] = [str(k) for k in (raw.get("fired") or [])][-200:]
    if isinstance(raw.get("liters"), dict):
        for k, v in list(raw["liters"].items())[-LITERS_DAYS:]:
            try:
                st["liters"][str(k)[:10]] = round(float(v), 1)
            except (TypeError, ValueError):
                continue
    return st


def _load_plan(raw: Any) -> dict[str, Any]:
    """Gespeicherten Plan lesen: Kaputtes weglassen, ein unvollständiger Plan wird ausgeschaltet."""
    p = clean_plan(raw, strict=False)
    if p["on"] and not (p["days"] and p["starts"]):
        p["on"] = False
    return p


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
    return {"id": z["id"], "name": z["name"], "kind": z["kind"], "entity": z["entity"], "max_min": z["max_min"], "area": z["area"],
            "src": z.get("src", "est"), "sensor": z.get("sensor", ""), "lpm": z.get("lpm", 0), "plan": z.get("plan") or default_plan()}


class GartenManager:
    """Zonenliste, Handlauf, Test-Lauf, Zeitplan, Liter und Sicherheit der Bewässerung."""

    def __init__(self, hass) -> None:
        from .backup import SafeStore  # noqa: PLC0415
        from .const import DOMAIN  # noqa: PLC0415

        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_garten")
        self.st = empty_state()
        self.runs: dict[str, dict[str, Any]] = {}
        self.queue: list[dict[str, Any]] = []
        self._unsub_tick = None
        self._timers: dict[str, Any] = {}
        self._meter_prev: dict[str, float] = {}
        self._flow_hits: dict[str, int] = {}
        self._quiet_until = 0.0
        self._leak_last = 0.0

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        from homeassistant.helpers.event import async_track_time_interval  # noqa: PLC0415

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
        self.queue.clear()
        if self.runs:
            self.hass.async_create_task(self._close_all("Entladen"))

    def _save(self) -> None:
        self._store.async_delay_save(lambda: self.st, 0)

    def _now_local(self) -> datetime:
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        return dt_util.now()

    # ---- Hilfen
    def _zone(self, zid: str) -> dict[str, Any]:
        for z in self.st["zones"]:
            if z["id"] == zid:
                return z
        raise GartenFehler("Zone nicht gefunden")

    def _state(self, entity: str) -> str | None:
        s = self.hass.states.get(entity)
        return None if s is None else s.state

    def _reading(self, entity: str) -> float | None:
        s = self.hass.states.get(entity)
        if s is None:
            return None
        return liters_from_state(s.state, s.attributes.get("unit_of_measurement") if getattr(s, "attributes", None) else None)

    def _log(self, zone: dict[str, Any], minutes: float, why: str, liters: float = 0.0, src: str = "") -> None:
        self.st["log"].append({"t": time.time(), "zone": zone["id"], "name": zone["name"], "min": round(minutes, 1), "why": why,
                               "l": round(liters, 1), "src": src})
        del self.st["log"][:-LOG_MAX]
        self._save()

    def _fire(self, zone: dict[str, Any], event: str, why: str = "") -> None:
        self.hass.bus.async_fire(EVENT, {"zone": zone["id"], "name": zone["name"], "event": event, "why": why})

    async def _switch(self, zone: dict[str, Any], on: bool) -> None:
        dom, svc = service_for(zone["entity"], on)
        await self.hass.services.async_call(dom, svc, {"entity_id": zone["entity"]}, blocking=True)

    async def _close_all(self, why: str) -> None:
        """Alle Zonen-Ventile schließen, die offen sind oder gerade laufen (Neustart, Entladen, Leck)."""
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
        self._quiet_until = time.time() + LEAK_QUIET_S
        if run is not None:
            minutes = (time.time() - run["start"]) / 60
            m1 = self._reading(zone["sensor"]) if zone.get("src") == "meter" and zone.get("sensor") else None
            lit, _how = calc_liters(zone, minutes, run.get("m0"), m1, run.get("flows", []))
            if not run.get("test"):
                day = self._now_local().date().isoformat()
                self.st["liters"][day] = round(self.st["liters"].get(day, 0.0) + lit, 1)
                for k in sorted(self.st["liters"])[:-LITERS_DAYS]:
                    del self.st["liters"][k]
            self._log(zone, minutes, why, lit if not run.get("test") else 0.0, run.get("src", ""))
            self._fire(zone, "stop", why)
        elif why:
            self._log(zone, 0.0, why)

    # ---- Takt: Ablauf, Watchdog, Zeitplan, Warteschlange, Leck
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
        for zid, r in self.runs.items():
            z = next((x for x in self.st["zones"] if x["id"] == zid), None)
            if z is not None and z.get("src") == "flow" and z.get("sensor"):
                v = self._reading(z["sensor"])
                if v is not None:
                    r.setdefault("flows", []).append(v)
        try:
            await self._schedule(now)
            await self._leak_check(now)
        except Exception:  # noqa: BLE001 - Zeitplan und Leck-Prüfung dürfen den Takt (Watchdog) nie anhalten
            _LOGGER.warning("Garten: Zeitplan oder Leck-Prüfung fehlgeschlagen", exc_info=True)

    def _sun(self, now_local: datetime) -> tuple[datetime | None, datetime | None]:
        s = self.hass.states.get("sun.sun")
        a = getattr(s, "attributes", None) or {}
        return sun_today(a.get("next_rising"), a.get("next_setting"), now_local.date(), now_local.tzinfo)

    async def _schedule(self, now: float) -> None:
        nl = self._now_local()
        rise, sset = self._sun(nl)
        fired = set(self.st["fired"])
        for zid, idx, t in due_starts(self.st["zones"], nl, fired, rise, sset):
            fired.add(f"{nl.date().isoformat()}:{zid}:{idx}")
            z = self._zone(zid)
            if self.st["pause_until"] > now:
                self._log(z, 0.0, "Zeitplan übersprungen: Pause", src="Zeitplan")
                continue
            m, capped = scheduled_minutes(z, self.st["factor"])
            self.queue.append({"zid": zid, "minutes": m, "capped": capped, "deadline": now + QUEUE_MIN * 60})
        keep = [k for k in fired if k[:10] >= (nl.date() - timedelta(days=2)).isoformat()]
        if keep != self.st["fired"]:
            self.st["fired"] = keep[-200:]
            self._save()
        while self.queue and not self.runs:
            q = self.queue.pop(0)
            z = next((x for x in self.st["zones"] if x["id"] == q["zid"]), None)
            if z is None:
                continue
            if now > q["deadline"]:
                self._log(z, 0.0, "Zeitplan übersprungen: andere Zone lief zu lange", src="Zeitplan")
                continue
            try:
                await self._begin(z, q["minutes"] * 60, src="Zeitplan")
            except GartenFehler as err:
                self._log(z, 0.0, f"Zeitplan übersprungen: {err}"[:80], src="Zeitplan")
        for q in list(self.queue):
            if now > q["deadline"]:
                self.queue.remove(q)
                z = next((x for x in self.st["zones"] if x["id"] == q["zid"]), None)
                if z is not None:
                    self._log(z, 0.0, "Zeitplan übersprungen: andere Zone lief zu lange", src="Zeitplan")

    async def _leak_check(self, now: float) -> None:
        if not self.st["leak"] or self.runs or now < self._quiet_until:
            self._meter_prev.clear()
            self._flow_hits.clear()
            return
        hit = ""
        for z in self.st["zones"]:
            sens = z.get("sensor")
            if not sens or z.get("src") == "est":
                continue
            v = self._reading(sens)
            if v is None:
                continue
            if z["src"] == "meter":
                prev = self._meter_prev.get(sens)
                self._meter_prev[sens] = v
                if prev is not None and v - prev >= LEAK_METER_L:
                    hit = f"Zähler {sens} stieg um {round(v - prev, 1)} Liter ohne Lauf"
            else:
                self._flow_hits[sens] = self._flow_hits.get(sens, 0) + 1 if v >= LEAK_FLOW_LPM else 0
                if self._flow_hits[sens] >= 2:
                    hit = f"Durchfluss {sens} zeigt {round(v, 1)} l/min ohne Lauf"
        if hit and now - self._leak_last >= LEAK_REPEAT_S:
            self._leak_last = now
            _LOGGER.warning("Garten: Leck-Verdacht: %s", hit)
            await self._close_all("Leck-Verdacht: Ventile geschlossen")
            self.st["log"].append({"t": now, "zone": "", "name": "Garten", "min": 0.0, "why": ("Leck-Verdacht: " + hit)[:80], "l": 0.0, "src": ""})
            self._save()
            try:
                await self.hass.services.async_call("persistent_notification", "create", {
                    "title": "Garten: Leck-Verdacht", "message": f"{hit}. Alle Garten-Ventile wurden geschlossen. Bitte prüfen.", "notification_id": "fenster_heizung_garten_leck"})
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Garten: Meldung nicht gesendet", exc_info=True)

    # ---- Anzeige
    def snapshot(self) -> dict[str, Any]:
        now = time.time()
        nl = self._now_local()
        rise, sset = self._sun(nl)
        zones = []
        for z in self.st["zones"]:
            r = self.runs.get(z["id"])
            zones.append({**public_zone(z), "state": self._state(z["entity"]), "running": r is not None,
                          "left_s": max(0, int(r["until"] - now)) if r else 0, "total_s": int(r["until"] - r["start"]) if r else 0,
                          "test": bool(r and r.get("test")), "queued": any(q["zid"] == z["id"] for q in self.queue)})
        return {"zones": zones, "log": self.st["log"][-30:][::-1], "pause_until": self.st["pause_until"], "now": now,
                "kinds": {k: {"name": v[0], "max_min": v[1], "lpm": LPM_DEFAULT[k]} for k, v in KINDS.items()}, "max_zones": MAX_ZONES,
                "factor": self.st["factor"], "leak": self.st["leak"], "liters": liters_sum(self.st["liters"], nl.date()),
                "sun": {"rise": rise.strftime("%H:%M") if rise else None, "set": sset.strftime("%H:%M") if sset else None}}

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
        z = clean_zone({**inp, "plan": old.get("plan") or default_plan()}, set(), 0.0, self._others(zid), zid=zid)
        old.update(z)
        self._save()
        return public_zone(old)

    async def async_plan(self, zid: str, plan: Any) -> dict[str, Any]:
        z = self._zone(zid)
        z["plan"] = clean_plan(plan)
        self.queue = [q for q in self.queue if q["zid"] != zid]
        self._save()
        return public_zone(z)

    async def async_opts(self, factor: Any = None, leak: Any = None) -> dict[str, Any]:
        if factor is not None:
            try:
                f = int(factor)
            except (TypeError, ValueError) as err:
                raise GartenFehler("Jahreszeit-Faktor: bitte eine Zahl in Prozent") from err
            if not 30 <= f <= 200:
                raise GartenFehler("Jahreszeit-Faktor: 30 bis 200 Prozent")
            self.st["factor"] = f
        if leak is not None:
            self.st["leak"] = bool(leak)
        self._save()
        return {"factor": self.st["factor"], "leak": self.st["leak"]}

    async def async_remove(self, zid: str) -> dict[str, Any]:
        z = self._zone(zid)
        if zid in self.runs:
            await self._end(z, "Zone gelöscht")
        self.st["zones"] = [x for x in self.st["zones"] if x["id"] != zid]
        self.queue = [q for q in self.queue if q["zid"] != zid]
        self._save()
        return {"id": zid}

    # ---- Handlauf, Stopp, Pause, Test
    async def _begin(self, zone: dict[str, Any], seconds: float, *, test: bool = False, src: str = "Hand") -> float:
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
        m0 = self._reading(zone["sensor"]) if zone.get("src") == "meter" and zone.get("sensor") else None
        self.runs[zone["id"]] = {"start": t0, "until": t0 + seconds, "test": test, "src": "Test" if test else src, "m0": m0, "flows": []}
        self._quiet_until = t0 + LEAK_QUIET_S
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
        self._fire(zone, "test" if test else "start", "Test-Lauf" if test else src)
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
