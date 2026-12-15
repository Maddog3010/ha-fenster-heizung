"""Modul 10: Garten & Bewässerung, Version 0.10 Build 12 (Winterpause, Fehler-Meldungen, Plan-Fix).

Der Nutzer legt Zonen an (Name, Art, Ventil, Max-Laufzeit) und startet einen Handlauf oder einen Test-Lauf.
Build 4: Wochenplan je Zone (Tage, bis zu drei Startzeiten als Uhrzeit, nach Sonnenaufgang oder vor Sonnenuntergang, Dauer),
Jahreszeit-Faktor in Prozent, Warteschlange (eine zweite Zone wartet bis zu 30 Minuten), Liter je Lauf (Wasserzähler,
Durchfluss-Sensor oder Schätzwert l/min), Leck-Verdacht und Verlauf mit Grund.
Build 5: Vor jedem Zeitplan-Start prüft Modul 10 Frost, Wind, Regen (jetzt, bald, letzte 24 Stunden; Daten aus Modul 9) und
den Bodenfeuchte-Sensor der Zone. Ein Lauf kann übersprungen werden; die gesparten Liter werden geschätzt. Optional ersetzt
ein Verdunstungsfaktor nach der Höchsttemperatur den festen Jahreszeit-Faktor. Handläufe und Test-Läufe werden nie blockiert.
Fehlen Wetterdaten, wird trotzdem gewässert und der Verlauf vermerkt „ohne Wetter“.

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
import math
import re
import time
from datetime import date, datetime, timedelta, timezone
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
    "pool": ("Pool / Zisterne nachfüllen", 120),
}
DOMAINS = ("switch", "valve", "input_boolean")
GRACE_MIN = 10          # eine verpasste Startzeit (z. B. nach einem Neustart) wird nur so lange nachgeholt
QUEUE_MIN = 30          # so lange wartet eine zweite Zone, bis die erste fertig ist
MAX_STARTS = 3
MODES = ("time", "sunrise", "sunset", "pv")
PV_WATT_DEFAULT = 400
PV_FB = ("skip", "grid")      # Zeitfenster ohne genug Überschuss: ausfallen lassen oder mit Netzstrom laufen
FILTER_H_DEFAULT = 50
LIGHT_DEFAULT = {"entities": [], "after_sunset": True, "extra": 10}
ACCT_MONTHS = 36
PV_PICK = ("surplus", "sun")  # Start sobald der Überschuss reicht, oder erst zur sonnigsten Stunde laut Solar-Prognose
# Prüfliste für den Test an echter Hardware: (Schlüssel, Titel, Das soll passieren)
CHECKS = (
    ("test", "Test-Lauf je Zone", "Das Ventil öffnet beim Test und schließt nach 10 Sekunden von selbst."),
    ("stop", "Stopp-Knopf", "Während eines Handlaufs auf Stopp tippen: das Ventil schließt sofort."),
    ("maxrun", "Max-Laufzeit", "Eine Zone mit 1 Minute Max-Laufzeit von Hand für 5 Minuten starten: der Lauf endet nach 1 Minute."),
    ("restart", "Neustart während des Laufs", "Home Assistant neu starten, solange ein Ventil offen ist: das Ventil ist danach zu, der Verlauf nennt den Start."),
    ("melder", "Wassermelder", "Melder auslösen: alle Ventile und die Pumpe sind zu, es kommt eine Meldung, Handläufe sind gesperrt. Nach „trocken“ plus 5 Minuten geht es wieder."),
    ("pump", "Pumpe oder Hauptventil", "Die Pumpe geht vor dem ersten Ventil an und nach dem letzten Lauf aus."),
    ("liters", "Liter und Zähler", "Die Liter im Verlauf passen zum Wasserzähler (etwa 20 Prozent Abweichung sind in Ordnung)."),
    ("leak", "Leck-Schutz", "Zähler läuft ohne Lauf (z. B. Hahn öffnen): nach kurzer Zeit kommt die Leck-Meldung."),
    ("wx", "Wetter-Check", "Im Testlabor Frost, Regen und Sturm durchspielen: die Zonen fallen aus Gründen aus, die zum Wetter passen."),
    ("plan", "Zeitplan", "Eine Zone auf in 5 Minuten stellen: sie startet pünktlich und endet nach der eingestellten Dauer."),
    ("pv", "Start bei PV-Überschuss", "Nur mit PV: Ein Lauf startet im Fenster, sobald der Überschuss reicht. Der Verlauf nennt die Watt."),
    ("level", "Pool oder Zisterne nachfüllen", "Nur mit Füllstand-Sensor: Der Lauf startet unter der Grenze und stoppt beim Ziel."),
    ("cost", "Kosten und Abrechnung", "Die Kosten im Verlauf und in der Abrechnung passen zu deinen Preisen."),
    ("winter", "Winterpause", "Mit eingeschalteter Winterpause startet der Zeitplan nicht, ein Handlauf geht, und die Erinnerung zum Entleeren kommt einmal."),
    ("alert", "Test-Meldung", "„Test-Meldung senden“ in der Karte Anlage erscheint in Home Assistant und, mit Dienst, auf dem Handy."),
    ("phone", "Gartenplan am Handy", "Zone verschieben, Größe ändern, drehen und zoomen: alles klappt mit dem Finger."),
)
CHECK_IDS = tuple(c[0] for c in CHECKS)
CHECK_STATES = ("", "ok", "fail")
RESTORE_S = 600               # so kurz darf ein Neustart höchstens dauern, damit wartende Läufe weiterlaufen
_LIGHT = re.compile(r"^(light|switch|input_boolean)\.[a-z0-9_]{1,200}$")
SRCS = ("est", "meter", "flow")
LPM_DEFAULT = {"lawn": 8.0, "bed": 4.0, "raised": 3.0, "greenhouse": 3.0, "pot": 2.0, "pool": 20.0}
LEAK_METER_L = 15.0     # Zähler steigt ohne Lauf um so viele Liter zwischen zwei Takten: Leck-Verdacht
LEAK_FLOW_LPM = 3.0     # Durchfluss ohne Lauf über diesem Wert in zwei Takten hintereinander: Leck-Verdacht
LEAK_QUIET_S = 120      # so lange nach Start oder Ende eines Laufs wird nicht auf Lecks geprüft (Zähler hinkt nach)
LEAK_REPEAT_S = 3600
ALERT_REPEAT_S = 3600
LITERS_DAYS = 400
RAIN_HOURS_KEEP = 48    # so lange werden die selbst gezählten Regenmengen (je Stunde) aufbewahrt
TMAX_DAYS = 10
WX_SAVE_S = 120         # Regen- und Temperaturzähler höchstens so oft speichern (und beim Beenden)
WX_GAP_S = 600          # war Home Assistant länger aus, gilt der Regen dieser Zeit als nicht gezählt
WX_DEFAULT = {"frost": 3.0, "wind": 30.0, "rain_now": True, "rain_soon": 2.0, "soon_h": 6, "rain_24": 5.0}
WET_CONDS = ("rainy", "pouring", "lightning-rainy", "hail", "snowy-rainy")
SOIL_MAX_DEFAULT = 60
SOIL_MIN_DEFAULT = 25
# Verdunstung: (Höchsttemperatur bis einschließlich, Faktor in Prozent); darüber 150
EVAP_STEPS = ((15.0, 60), (22.0, 90), (28.0, 110), (33.0, 130))
EVAP_TOP = 150
SYM_K = {"valve": "Ventil", "cistern": "Zisterne", "tap": "Wasserhahn", "sprinkler": "Regner", "soil": "Bodenfeuchte-Sensor"}
SYM_MAX = 40
FLEX_OPTS = (0, 30, 60, 90, 120, 150, 180)   # Spielraum einer Startzeit (Minuten später) für die günstige Strom-Zeit
FLEX_STEP = 15
PUMP_DEFAULT = {"entity": "", "lead": 5, "lag": 2, "power": ""}
WATER_DEFAULT = {"price": 0.0, "sewer": 0.0}
WARN_DEFAULT = 800      # Liter am Tag, darüber kommt eine Meldung (0 = aus)
MELDER_MAX = 8
MELDER_QUIET_S = 300    # so lange bleibt der Zeitplan nach „trocken“ noch gesperrt
MELDER_REPEAT_S = 3600
_BSENS = re.compile(r"^binary_sensor\.[a-z0-9_]{1,200}$")
COST_DAYS = 400
_SYM_ENT = {"valve": re.compile(r"^(switch|valve|input_boolean)\.[a-z0-9_]{1,200}$"), "tap": re.compile(r"^(switch|valve|input_boolean)\.[a-z0-9_]{1,200}$"),
            "cistern": re.compile(r"^(sensor|input_number)\.[a-z0-9_]{1,200}$"), "soil": re.compile(r"^sensor\.[a-z0-9_]{1,200}$")}
_SYMID = re.compile(r"^[a-z0-9_]{1,24}$")
_SENS = re.compile(r"^sensor\.[a-z0-9_]{1,200}$")
_HM = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
_ENT = re.compile(r"^(switch|valve|input_boolean)\.[a-z0-9_]{1,200}$")
_ZID = re.compile(r"^z[0-9a-z]{1,10}$")
ON_STATES = {"on", "open", "opening"}
BAD_STATES = {"unavailable", "unknown"}


class GartenFehler(ValueError):
    """Eingabe oder Zustand, den der Nutzer beheben kann (kein Programmfehler)."""


WINTER_DEFAULT = {"on": False, "auto": False, "from": 11, "to": 3, "noted": ""}
_NOTIFY_SVC = re.compile(r"^notify\.[a-z0-9_]+$")


def clean_winter(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Winterpause: von Hand an oder automatisch von Monat bis Monat (z. B. 11 bis 3)."""
    out = dict(WINTER_DEFAULT)
    if not isinstance(raw, dict):
        return out
    out["on"] = bool(raw.get("on"))
    out["auto"] = bool(raw.get("auto"))
    for k in ("from", "to"):
        try:
            v = int(raw.get(k, out[k]))
        except (TypeError, ValueError):
            if strict:
                raise GartenFehler("Winterpause: Monat als Zahl 1 bis 12") from None
            continue
        if not 1 <= v <= 12:
            if strict:
                raise GartenFehler("Winterpause: Monat als Zahl 1 bis 12")
            continue
        out[k] = v
    out["noted"] = str(raw.get("noted") or "")[:12]
    return out


def winter_season(w: dict[str, Any], today: date) -> str:
    """Kennung der Winterzeit (Jahr, in dem sie begann); leer, wenn gerade keine Winterpause gilt."""
    if w.get("on"):
        return "manuell"
    if not w.get("auto"):
        return ""
    a, b, m = w["from"], w["to"], today.month
    inside = (a <= m <= b) if a <= b else (m >= a or m <= b)
    if not inside:
        return ""
    return str(today.year if m >= a else today.year - 1)


def empty_state() -> dict[str, Any]:
    return {"v": 3, "zones": [], "log": [], "pause_until": 0.0, "factor": 100, "leak": True, "fired": [], "liters": {},
            "wx": dict(WX_DEFAULT), "evap": False, "rain": {}, "tmax": {}, "saved": {}, "wx_t": 0.0, "syms": [],
            "pump": dict(PUMP_DEFAULT), "melder": [], "water": dict(WATER_DEFAULT), "warn": WARN_DEFAULT, "warned": "", "cost": {},
            "light": {"entities": [], "after_sunset": True, "extra": LIGHT_DEFAULT["extra"]}, "filter_h": FILTER_H_DEFAULT, "hours": {"total": 0.0, "since": 0.0},
            "hwarned": False, "acct": {}, "remind": [], "queue": [], "alive": 0.0, "check": {},
            "winter": dict(WINTER_DEFAULT), "alerts": {"svc": ""}, "regen": dict(REGEN_DEFAULT), "regen_mode": "", "klima": [],
            "duenger": dict(DUENGER_DEFAULT), "winterfest": {"jahr": 0, "done": {}, "na": []}, "parallel": dict(PARALLEL_DEFAULT), "bedarf": dict(BEDARF_DEFAULT)}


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
        try:
            flex = int(st_.get("flex") or 0)
        except (TypeError, ValueError):
            flex = -1
        if flex not in FLEX_OPTS:
            if strict:
                raise GartenFehler("Plan: Spielraum 0 bis 180 Minuten (in 30er-Schritten)")
            flex = 0
        ent = {"mode": mode, "t": t, "off": off, "flex": flex}
        if mode == "pv":
            t2 = str(st_.get("t2") or "17:00")
            if not _HM.match(t2) or t2 <= t:
                if strict:
                    raise GartenFehler("Plan: Das Zeitfenster bei PV-Überschuss braucht ein Ende nach dem Anfang (HH:MM)")
                continue
            fb = str(st_.get("fb") or "skip")
            if fb not in PV_FB:
                if strict:
                    raise GartenFehler("Plan: unbekannte Regel für zu wenig Überschuss")
                fb = "skip"
            pick = str(st_.get("pick") or "surplus")
            if pick not in PV_PICK:
                if strict:
                    raise GartenFehler("Plan: unbekannte Zeitwahl bei PV-Überschuss")
                pick = "surplus"
            ent.update({"pick": pick, "t2": t2, "watt": int(_fnum(st_.get("watt") or PV_WATT_DEFAULT, 50, 10000, "Überschuss (Watt)", strict, PV_WATT_DEFAULT)), "fb": fb, "flex": 0})
        out["starts"].append(ent)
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
    if start["mode"] in ("time", "pv"):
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
            if st_.get("mode") == "pv":
                continue
            t = start_dt(st_, now.date(), rise, sset, now.tzinfo)
            key = f"{now.date().isoformat()}:{z['id']}:{i}"
            if t is not None and t <= now < t + timedelta(minutes=GRACE_MIN) and key not in fired:
                out.append((z["id"], i, t))
    return sorted(out, key=lambda x: x[2])


def sun_target(rows: list[list[Any]] | None, a: datetime, b: datetime) -> datetime | None:
    """Sonnigste volle Stunde im Fenster [a, b) laut Prognose (Stunde, kWh). Gleichstand: die frühere. None ohne brauchbare Prognose."""
    if not rows:
        return None
    best_h, best_v = None, 0.0
    last = (b - timedelta(minutes=1)).hour
    for h, v in sorted(rows):
        if a.hour <= h <= last and v > best_v + 1e-9:
            best_h, best_v = h, v
    if best_h is None:
        return None
    return max(a, datetime(a.year, a.month, a.day, best_h, 0, tzinfo=a.tzinfo))


def pv_windows(zones: list[dict[str, Any]], now: datetime, fired: set[str]) -> list[tuple[str, int, datetime, datetime, int, str, str]]:
    """Startfenster bei PV-Überschuss, die jetzt offen sind (oder gerade zu Ende gingen) und noch nicht ausgelöst wurden."""
    out = []
    for z in zones:
        pl = z.get("plan") or {}
        if not pl.get("on") or now.weekday() not in pl.get("days", []):
            continue
        for i, st_ in enumerate(pl.get("starts", [])):
            if st_.get("mode") != "pv":
                continue
            a = start_dt(st_, now.date(), None, None, now.tzinfo)
            b = datetime(now.year, now.month, now.day, int(st_["t2"][:2]), int(st_["t2"][3:]), tzinfo=now.tzinfo)
            key = f"{now.date().isoformat()}:{z['id']}:{i}"
            if a is not None and a <= now < b + timedelta(minutes=GRACE_MIN) and key not in fired:
                out.append((z["id"], i, a, b, int(st_.get("watt", PV_WATT_DEFAULT)), str(st_.get("fb", "skip")), str(st_.get("pick", "surplus"))))
    return sorted(out, key=lambda x: x[2])


def scheduled_minutes(zone: dict[str, Any], factor: int, bedarf_min: int | None = None) -> tuple[int, bool]:
    """Dauer eines Zeitplan-Laufs mit Jahreszeit-Faktor, gekürzt auf die Max-Laufzeit. Mit `bedarf_min` (Pflanzenbedarf) statt der Dauer im Zeitplan."""
    basis = int(bedarf_min) if bedarf_min and int(bedarf_min) > 0 else int(zone["plan"]["min"])
    m = max(1, round(basis * int(factor) / 100))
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


def _fnum(v: Any, lo: float, hi: float, label: str, strict: bool, default: float) -> float:
    try:
        x = float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        if strict:
            raise GartenFehler(f"{label}: bitte eine Zahl") from None
        return default
    if not lo <= x <= hi:
        if strict:
            raise GartenFehler(f"{label}: {lo:g} bis {hi:g}")
        return max(lo, min(hi, x))
    return x


def clean_wx(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Grenzwerte des Wetter-Checks. strict: Fehler melden (Eingabe); sonst Kaputtes durch Standardwerte ersetzen."""
    out = dict(WX_DEFAULT)
    if not isinstance(raw, dict):
        return out
    d = WX_DEFAULT
    out["frost"] = round(_fnum(raw.get("frost", d["frost"]), -10, 15, "Frost-Grenze (°C)", strict, d["frost"]), 1)
    out["wind"] = round(_fnum(raw.get("wind", d["wind"]), 5, 100, "Wind-Grenze (km/h)", strict, d["wind"]), 1)
    out["rain_soon"] = round(_fnum(raw.get("rain_soon", d["rain_soon"]), 0, 50, "Regen bald (mm)", strict, d["rain_soon"]), 1)
    out["rain_24"] = round(_fnum(raw.get("rain_24", d["rain_24"]), 0, 100, "Regen letzte 24 h (mm)", strict, d["rain_24"]), 1)
    out["soon_h"] = int(_fnum(raw.get("soon_h", d["soon_h"]), 1, 24, "Stunden voraus", strict, d["soon_h"]))
    out["rain_now"] = bool(raw.get("rain_now", d["rain_now"]))
    return out


def evap_factor(tmax: float) -> int:
    """Faktor auf die Dauer nach der Höchsttemperatur (3-Tage-Mittel), in Prozent."""
    for lim, f in EVAP_STEPS:
        if tmax <= lim:
            return f
    return EVAP_TOP


def rain_add(buckets: dict[str, float], now: datetime, mm: float) -> None:
    """Regenmenge zur laufenden Stunde zählen und Alte entfernen."""
    key = now.strftime("%Y-%m-%dT%H")
    buckets[key] = round(buckets.get(key, 0.0) + mm, 3)
    cut = (now - timedelta(hours=RAIN_HOURS_KEEP)).strftime("%Y-%m-%dT%H")
    for k in [k for k in buckets if k < cut]:
        del buckets[k]


def rain_delta(last: float | None, cur: float) -> float:
    """Zuwachs eines Regenmengen-Sensors. Erster Wert und Rücksprung (Tageswechsel, Zähler zurückgesetzt) zählen nicht,
    unplausible Sprünge über 50 mm in 30 Sekunden auch nicht."""
    if last is None or cur < last:
        return 0.0
    d = cur - last
    return round(d, 2) if 0 < d <= 50 else 0.0


def rain_last(buckets: dict[str, float], now: datetime, hours: int = 24) -> float:
    """Regenmenge der letzten Stunden (aus den selbst gezählten Stunden-Werten)."""
    cut = (now - timedelta(hours=hours)).strftime("%Y-%m-%dT%H")
    return round(sum(v for k, v in buckets.items() if k > cut), 2)


def tmax_add(days: dict[str, float], today: date, temp: float) -> None:
    k = today.isoformat()
    if k not in days or temp > days[k]:
        days[k] = round(float(temp), 1)
    for old in sorted(days)[:-TMAX_DAYS]:
        del days[old]


def tmax_mean(days: dict[str, float], today: date, n: int = 3) -> float | None:
    """Mittel der Höchsttemperatur der letzten n vollen Tage; gibt es keine, gilt der heutige Wert bis jetzt."""
    vals = [days[(today - timedelta(days=i)).isoformat()] for i in range(1, n + 1) if (today - timedelta(days=i)).isoformat() in days]
    if not vals and today.isoformat() in days:
        vals = [days[today.isoformat()]]
    return round(sum(vals) / len(vals), 1) if vals else None


def rain_from_days(days: dict[str, Any], now: datetime) -> float | None:
    """Regen der letzten 24 Stunden, geschätzt aus den Tageswerten von Modul 9 (Regen heute plus der noch zählende Teil von gestern).

    None, wenn Modul 9 weder für heute noch für gestern einen Wert hat (kein Regen-Sensor eingestellt)."""
    def val(d: date) -> float | None:
        x = (days.get(d.isoformat()) or {}).get("rain")
        return float(x) if isinstance(x, (int, float)) else None
    today, yest = val(now.date()), val(now.date() - timedelta(days=1))
    if today is None and yest is None:
        return None
    part = 1.0 - (now.hour + now.minute / 60.0) / 24.0
    return round((today or 0.0) + (yest or 0.0) * part, 2)


def fc_rain(fc: list[dict[str, Any]], now: datetime, hours: int) -> float | None:
    """Vorhergesagte Regenmenge (mm) in den nächsten Stunden; None, wenn die Vorhersage keine Werte hat."""
    total, seen = 0.0, False
    for h in fc:
        try:
            t = datetime.fromisoformat(str(h.get("t")))
        except (TypeError, ValueError):
            continue
        p = h.get("p")
        if t < now + timedelta(hours=hours) and isinstance(p, (int, float)):
            total += float(p)
            seen = True
    return round(total, 1) if seen else None


def _n(x: float, d: int = 0) -> str:
    return f"{x:.{d}f}".replace(".", ",")


def wx_decide(wx: dict[str, Any], zone: dict[str, Any], cur: dict[str, Any] | None, soon_mm: float | None, rain24: float, soil: float | None) -> str:
    """Grund, warum ein Zeitplan-Lauf ausfällt; leer heißt: wässern. Die erste zutreffende Bedingung entscheidet."""
    cur = cur or {}
    t = cur.get("temp")
    if isinstance(t, (int, float)) and t < wx["frost"]:
        return f"Frost ({_n(t, 1)} °C)"
    w = cur.get("wind")
    if isinstance(w, (int, float)) and not zone.get("wind_off") and w > wx["wind"]:
        return f"Wind ({_n(w)} km/h)"
    has_soil = bool(zone.get("soil")) and soil is not None
    if not (has_soil and soil < zone.get("soil_min", SOIL_MIN_DEFAULT)):   # trockener Boden: Regen zählt nicht
        rate = cur.get("rain")
        if wx["rain_now"] and (cur.get("cond") in WET_CONDS or cur.get("wet") is True or (isinstance(rate, (int, float)) and rate >= 0.1)):
            return "Regen jetzt"
        if soon_mm is not None and soon_mm > wx["rain_soon"]:
            return f"Regen bald ({_n(soon_mm)} mm)"
        if rain24 > wx["rain_24"]:
            return f"Regen gestern ({_n(rain24)} mm)"
    if has_soil and soil >= zone.get("soil_max", SOIL_MAX_DEFAULT):
        return f"Boden feucht ({_n(soil)} %)"
    return ""


def clean_pos(raw: Any, strict: bool = True) -> dict[str, int] | None:
    """Platz einer Zone auf dem Grundstück (Einheiten des Plans aus Modul 0): Mitte-links-oben x/y, Breite w, Tiefe h, Drehung r in Grad."""
    if raw in (None, "", {}):
        return None
    if not isinstance(raw, dict):
        if strict:
            raise GartenFehler("Platz: ungültig")
        return None
    try:
        return {"x": int(_fnum(raw.get("x"), -3000, 3000, "Platz x", True, 0)), "y": int(_fnum(raw.get("y"), -3000, 3000, "Platz y", True, 0)),
                "w": int(_fnum(raw.get("w"), 10, 3000, "Breite", True, 100)), "h": int(_fnum(raw.get("h"), 10, 3000, "Tiefe", True, 100)),
                "r": int(_fnum(raw.get("r", 0) or 0, -360, 720, "Drehung", True, 0)) % 360}
    except GartenFehler:
        if strict:
            raise
        return None


def clean_syms(raw: Any, used_ids: set[str] | None = None, now: float = 0.0, strict: bool = True) -> list[dict[str, Any]]:
    """Symbole auf dem Gartenplan: Ventil, Zisterne, Wasserhahn, Regner, Bodenfeuchte-Sensor mit Entität, Name und Platz."""
    out: list[dict[str, Any]] = []
    ids: set[str] = set(used_ids or ())
    if not isinstance(raw, list):
        if strict and raw is not None:
            raise GartenFehler("Symbole: ungültig")
        return out
    for i, it in enumerate(raw):
        if not isinstance(it, dict):
            continue
        k = it.get("k")
        if k not in SYM_K:
            if strict:
                raise GartenFehler("Symbol: unbekannte Art")
            continue
        if len(out) >= SYM_MAX:
            if strict:
                raise GartenFehler(f"Höchstens {SYM_MAX} Symbole")
            break
        e = str(it.get("e") or "").strip()
        if e and (k not in _SYM_ENT or not _SYM_ENT[k].match(e)):
            if strict:
                raise GartenFehler(f"{SYM_K[k]}: ungültige Entität")
            e = ""
        sid = str(it.get("id") or "")
        if not _SYMID.match(sid) or sid in ids:
            n = int(now) + i
            sid = f"s{n:x}"[:24]
            while sid in ids:
                n += 1
                sid = f"s{n:x}"[:24]
        ids.add(sid)
        try:
            x = int(_fnum(it.get("x"), -3000, 3000, "Platz x", True, 0))
            y = int(_fnum(it.get("y"), -3000, 3000, "Platz y", True, 0))
        except GartenFehler:
            if strict:
                raise
            continue
        out.append({"id": sid, "k": k, "e": e, "n": str(it.get("n") or "").strip()[:30], "x": x, "y": y})
    return out


def clean_pump(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Pumpe oder Hauptventil: ein Schalter für alle Zonen, Vorlauf und Nachlauf in Sekunden, optional ein Leistungs-Sensor (Watt)."""
    out = dict(PUMP_DEFAULT)
    if not isinstance(raw, dict):
        return out
    ent = str(raw.get("entity") or "").strip()
    if ent and not _ENT.match(ent):
        if strict:
            raise GartenFehler("Pumpe: bitte einen Schalter, ein Ventil oder einen Eingabe-Schalter wählen")
        ent = ""
    pw = str(raw.get("power") or "").strip()
    if pw and not _SENS.match(pw):
        if strict:
            raise GartenFehler("Pumpe: der Leistungs-Sensor muss ein Sensor sein")
        pw = ""
    out["entity"], out["power"] = ent, pw
    out["lead"] = int(_fnum(raw.get("lead", PUMP_DEFAULT["lead"]), 0, 60, "Vorlauf (Sekunden)", strict, PUMP_DEFAULT["lead"]))
    out["lag"] = int(_fnum(raw.get("lag", PUMP_DEFAULT["lag"]), 0, 60, "Nachlauf (Sekunden)", strict, PUMP_DEFAULT["lag"]))
    return out


def clean_melder(raw: Any, strict: bool = True) -> list[str]:
    """Wassermelder (binary_sensor), bei deren Alarm alles schließt."""
    if not isinstance(raw, list):
        if strict and raw is not None:
            raise GartenFehler("Wassermelder: ungültig")
        return []
    out: list[str] = []
    for e in raw:
        e = str(e or "").strip()
        if not _BSENS.match(e):
            if strict:
                raise GartenFehler("Wassermelder: bitte Binär-Sensoren wählen")
            continue
        if e not in out:
            out.append(e)
    if len(out) > MELDER_MAX:
        if strict:
            raise GartenFehler(f"Höchstens {MELDER_MAX} Wassermelder")
        out = out[:MELDER_MAX]
    return out


def clean_water(raw: Any, strict: bool = True) -> dict[str, float]:
    """Eigener Wasserpreis in Euro je m³ (0 = keine Kosten), Abwassergebühr nur auf Wunsch."""
    out = dict(WATER_DEFAULT)
    if isinstance(raw, dict):
        out["price"] = round(_fnum(raw.get("price", 0) or 0, 0, 50, "Wasserpreis (€ je m³)", strict, 0.0), 3)
        out["sewer"] = round(_fnum(raw.get("sewer", 0) or 0, 0, 50, "Abwasser (€ je m³)", strict, 0.0), 3)
    return out


def best_delay(cands: list[tuple[int, float | None]]) -> tuple[int, float | None]:
    """Günstigste Zeit im Fenster: cands = (Minuten später, ct/kWh oder None). Verschoben wird nur bei echtem Vorteil (mindestens 0,1 ct)."""
    if not cands or cands[0][1] is None:
        return 0, None
    best_o, best_c = cands[0]
    for o, c in cands[1:]:
        if c is not None and c < best_c - 1e-9:
            best_o, best_c = o, c
    if cands[0][1] - best_c < 0.1:
        return 0, cands[0][1]
    return best_o, best_c


def kwh_from(samples: list[tuple[float, float]]) -> float:
    """Verbrauch aus Leistungswerten (Zeitpunkt in Sekunden, Watt): Trapezregel."""
    pts = sorted(samples)
    if len(pts) < 2:
        return 0.0
    tot = sum((b[0] - a[0]) * (a[1] + b[1]) / 2.0 for a, b in zip(pts, pts[1:]))
    return round(max(0.0, tot) / 3600.0 / 1000.0, 4)


def run_cost(liters: float, kwh: float, water: dict[str, float], strom_ct: float | None, wasser_ct: float | None) -> float:
    """Kosten eines Laufs in Euro: Wasser (Preis aus Modul 20 oder eigener Wert, plus Abwasser) und Pumpenstrom."""
    per_m3 = (wasser_ct / 100.0 if wasser_ct is not None else water.get("price", 0.0)) + water.get("sewer", 0.0)
    eur = liters / 1000.0 * per_m3
    if strom_ct is not None:
        eur += kwh * strom_ct / 100.0
    return round(eur, 3)


def money_sum(days: dict[str, float], today: date) -> dict[str, float]:
    """Kosten dieses Monats und dieses Jahres aus den Tageswerten."""
    ms, ys = today.strftime("%Y-%m"), today.strftime("%Y")
    return {"month": round(sum(v for k, v in days.items() if k.startswith(ms)), 2), "year": round(sum(v for k, v in days.items() if k.startswith(ys)), 2)}


REGEN_DEFAULT = {"on": False, "sensor": "", "ventil": "", "unter": 15, "ueber": 25, "netz": "an"}
_LEVEL = re.compile(r"^(sensor|input_number)\.[a-z0-9_]{1,200}$")


def clean_regen(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Regenwasser zuerst: Füllstand der Zisterne, Umschaltventil, Schwellen in Prozent und welcher Zustand Trinkwasser bedeutet."""
    out = dict(REGEN_DEFAULT)
    if not isinstance(raw, dict):
        if strict and raw is not None:
            raise GartenFehler("Regenwasser: Angaben fehlen")
        return out
    sensor = str(raw.get("sensor") or "").strip()
    ventil = str(raw.get("ventil") or "").strip()
    if sensor and not _LEVEL.match(sensor):
        if strict:
            raise GartenFehler("Regenwasser: bitte einen Füllstand-Sensor wählen")
        sensor = ""
    if ventil and not _ENT.match(ventil):
        if strict:
            raise GartenFehler("Regenwasser: bitte ein Ventil oder einen Schalter wählen")
        ventil = ""
    out["sensor"], out["ventil"] = sensor, ventil
    out["unter"] = int(_fnum(raw.get("unter", 15), 5, 60, "Umschalten unter (Prozent)", strict, 15))
    out["ueber"] = int(_fnum(raw.get("ueber", 25), 10, 95, "Zurück über (Prozent)", strict, 25))
    if out["ueber"] < out["unter"] + 5:
        if strict:
            raise GartenFehler("Regenwasser: „Zurück über“ muss mindestens 5 Prozent über „Umschalten unter“ liegen")
        out["ueber"] = min(95, out["unter"] + 5)
    out["netz"] = "aus" if raw.get("netz") == "aus" else "an"
    out["on"] = bool(raw.get("on")) and bool(sensor and ventil)
    if strict and raw.get("on") and not (sensor and ventil):
        raise GartenFehler("Regenwasser: Füllstand-Sensor und Umschaltventil wählen, dann einschalten")
    return out


KLIMA_MAX = 3
_TEMP = re.compile(r"^(sensor|input_number)\.[a-z0-9_]{1,200}$")
_FAN = re.compile(r"^(switch|fan|input_boolean)\.[a-z0-9_]{1,200}$")
_COVER = re.compile(r"^cover\.[a-z0-9_]{1,200}$")
KLIMA_DEFAULT = {"on": False, "name": "Gewächshaus", "temp": "", "feuchte": "", "luefter": "", "nebel": "", "schatten": "",
                 "luefter_an": 26.0, "luefter_aus": 24.0, "nebel_ab": 30.0, "nebel_min": 4, "nebel_pause": 30, "feuchte_max": 85,
                 "schatten_zu": 32.0, "schatten_auf": 28.0}


def clean_klima(raw: Any, strict: bool = True) -> list[dict[str, Any]]:
    """Gewächshaus-Klima: bis zu drei Gewächshäuser mit Temperatur, Feuchte, Lüfter, Nebelventil und Beschattung."""
    if raw is None:
        return []
    if not isinstance(raw, list):
        if strict:
            raise GartenFehler("Klima: Liste erwartet")
        return []
    if len(raw) > KLIMA_MAX and strict:
        raise GartenFehler(f"Klima: höchstens {KLIMA_MAX} Gewächshäuser")
    out = []
    for i, r in enumerate(raw[:KLIMA_MAX]):
        if not isinstance(r, dict):
            if strict:
                raise GartenFehler("Klima: Objekt erwartet")
            continue
        c = dict(KLIMA_DEFAULT)
        c["id"] = str(r.get("id") or f"k{i + 1}")[:12]
        c["name"] = str(r.get("name") or "Gewächshaus").strip()[:40] or "Gewächshaus"
        for key, rx, name in (("temp", _TEMP, "Temperatur-Sensor"), ("feuchte", _TEMP, "Feuchte-Sensor"), ("luefter", _FAN, "Lüfter"),
                              ("nebel", _ENT, "Nebelventil"), ("schatten", _COVER, "Beschattung")):
            v = str(r.get(key) or "").strip()
            if v and not rx.match(v):
                if strict:
                    raise GartenFehler(f"Klima: {name} passt nicht")
                v = ""
            c[key] = v
        c["luefter_an"] = _fnum(r.get("luefter_an", 26), 10, 45, "Lüfter an ab (°C)", strict, 26.0)
        c["luefter_aus"] = _fnum(r.get("luefter_aus", 24), 5, 44, "Lüfter aus unter (°C)", strict, 24.0)
        c["nebel_ab"] = _fnum(r.get("nebel_ab", 30), 15, 45, "Nebel ab (°C)", strict, 30.0)
        c["nebel_min"] = int(_fnum(r.get("nebel_min", 4), 1, 15, "Nebel je Stoß (Minuten)", strict, 4))
        c["nebel_pause"] = int(_fnum(r.get("nebel_pause", 30), 10, 240, "Nebel Pause (Minuten)", strict, 30))
        c["feuchte_max"] = int(_fnum(r.get("feuchte_max", 85), 40, 100, "Kein Nebel über Feuchte (%)", strict, 85))
        c["schatten_zu"] = _fnum(r.get("schatten_zu", 32), 15, 50, "Schatten zu ab (°C)", strict, 32.0)
        c["schatten_auf"] = _fnum(r.get("schatten_auf", 28), 10, 49, "Schatten auf unter (°C)", strict, 28.0)
        for hi, lo, txt in (("luefter_an", "luefter_aus", "Lüfter"), ("schatten_zu", "schatten_auf", "Beschattung")):
            if c[lo] >= c[hi]:
                if strict:
                    raise GartenFehler(f"Klima: beim {txt} muss der Aus-Wert unter dem An-Wert liegen")
                c[lo] = c[hi] - 1
        c["on"] = bool(r.get("on")) and bool(c["temp"])
        if strict and r.get("on") and not c["temp"]:
            raise GartenFehler("Klima: ohne Temperatur-Sensor lässt es sich nicht einschalten")
        out.append(c)
    return out


def klima_plan(c: dict[str, Any], t: float | None, h: float | None, luefter_an: bool, nebel_an: bool, nebel_bis: float,
               nebel_frei_ab: float, schatten_zu: bool | None, now: float, gesperrt: bool) -> dict[str, Any]:
    """Was das Gewächshaus jetzt tun soll. Reine Funktion; None heißt: nicht ändern."""
    out: dict[str, Any] = {"luefter": None, "nebel": None, "schatten": None, "nebel_bis": nebel_bis}
    if t is None:
        if nebel_an:
            out["nebel"] = False       # ohne Messwert nie nebeln
        return out
    if c["luefter"]:
        if t >= c["luefter_an"] and not luefter_an:
            out["luefter"] = True
        elif t <= c["luefter_aus"] and luefter_an:
            out["luefter"] = False
    if c["nebel"]:
        zu_feucht = h is not None and h >= c["feuchte_max"]
        if nebel_an and (now >= nebel_bis or gesperrt or t < c["nebel_ab"] - 2 or zu_feucht):
            out["nebel"] = False
        elif not nebel_an and not gesperrt and t >= c["nebel_ab"] and not zu_feucht and now >= nebel_frei_ab:
            out["nebel"] = True
            out["nebel_bis"] = now + c["nebel_min"] * 60
    if c["schatten"] and schatten_zu is not None:
        if t >= c["schatten_zu"] and not schatten_zu:
            out["schatten"] = True
        elif t <= c["schatten_auf"] and schatten_zu:
            out["schatten"] = False
    return out


BEDARF_DEFAULT = {"on": False}


def clean_bedarf(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Bewässerung nach Pflanzenbedarf: nur ein Schalter, ab Werk aus."""
    if raw is None or raw == {}:
        return dict(BEDARF_DEFAULT)
    if not isinstance(raw, dict) or not isinstance(raw.get("on", False), bool):
        if strict:
            raise GartenFehler("Pflanzenbedarf: ein/aus erwartet")
        return dict(BEDARF_DEFAULT)
    return {"on": bool(raw.get("on", False))}


PARALLEL_DEFAULT = {"on": False, "max": 2, "lpm": 0.0}


def clean_parallel(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Parallel laufende Zonen: aus, solange nicht eingeschaltet. Nötig ist die Leistung von Pumpe oder Anschluss in Litern je Minute."""
    out = dict(PARALLEL_DEFAULT)
    if not isinstance(raw, dict):
        return out
    out["on"] = bool(raw.get("on"))
    try:
        mx = int(raw.get("max", 2))
    except (TypeError, ValueError):
        if strict:
            raise GartenFehler("Parallel: bitte die höchste Zahl der Zonen als Zahl angeben") from None
        mx = 2
    if strict and not 2 <= mx <= 4:
        raise GartenFehler("Parallel: 2 bis 4 Zonen gleichzeitig")
    out["max"] = max(2, min(4, mx))
    try:
        lpm = float(raw.get("lpm") or 0)
    except (TypeError, ValueError):
        if strict:
            raise GartenFehler("Parallel: bitte die Leistung in Litern je Minute als Zahl angeben") from None
        lpm = 0.0
    if strict and not 0 <= lpm <= 2000:
        raise GartenFehler("Parallel: Leistung 0 bis 2000 Liter je Minute")
    out["lpm"] = round(max(0.0, min(2000.0, lpm)), 1)
    if strict and out["on"] and out["lpm"] <= 0:
        raise GartenFehler("Parallel: ohne die Leistung der Pumpe in Litern je Minute bleibt es aus")
    return out


def parallel_block(par: dict[str, Any], zones: list[dict[str, Any]], runs: dict[str, dict[str, Any]], zone: dict[str, Any], test: bool = False) -> str:
    """Leer, wenn die Zone jetzt starten darf. Sonst der Grund. Ohne Freigabe läuft wie bisher immer nur eine Zone."""
    if not runs:
        return ""
    names = {z["id"]: z["name"] for z in zones}
    first = next(iter(runs))
    if not par.get("on") or par.get("lpm", 0) <= 0:
        return f"„{names.get(first, 'eine andere Zone')}“ läuft noch. Es läuft immer nur eine Zone"
    if test or any(r.get("test") for r in runs.values()):
        return "Ein Test läuft immer allein"
    if len(runs) >= int(par.get("max", 2)):
        return f"Es laufen schon {len(runs)} Zonen, mehr sind nicht eingestellt"
    byid = {z["id"]: z for z in zones}
    sens = {byid[i].get("sensor") for i in runs if i in byid and byid[i].get("src") in ("meter", "flow") and byid[i].get("sensor")}
    if zone.get("src") in ("meter", "flow") and zone.get("sensor") in sens:
        return "Zwei Zonen teilen sich denselben Zähler oder Durchfluss-Sensor. Dann ist keine getrennte Messung möglich"
    need = sum(float(byid[i].get("lpm", 0)) for i in runs if i in byid) + float(zone.get("lpm", 0))
    if need > float(par["lpm"]) + 1e-9:
        return f"Die Pumpe schafft {_n(par['lpm'], 1)} Liter je Minute, die Zonen brauchen zusammen {_n(need, 1)}"
    return ""


DUENGER_DEFAULT = {"on": False, "pumpe": "", "zonen": [], "tage": [0, 1, 2, 3, 4, 5, 6], "ab_s": 60, "dauer_s": 30, "ml_s": 2.0,
                   "spuel_min": 3, "kanister_l": 10.0, "rest_l": 10.0, "sensor": ""}


def clean_duenger(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Düngerdosierer: Dosierpumpe, Zonen, Wochentage, Start nach dem Zonenstart, Dauer, Leistung, Nachspülen und Kanister."""
    out = dict(DUENGER_DEFAULT)
    out["zonen"], out["tage"] = [], list(DUENGER_DEFAULT["tage"])
    if not isinstance(raw, dict):
        if strict and raw is not None:
            raise GartenFehler("Dünger: Angaben fehlen")
        return out
    pumpe = str(raw.get("pumpe") or "").strip()
    if pumpe and not _ENT.match(pumpe):
        if strict:
            raise GartenFehler("Dünger: bitte eine Dosierpumpe (Schalter oder Ventil) wählen")
        pumpe = ""
    sensor = str(raw.get("sensor") or "").strip()
    if sensor and not _LEVEL.match(sensor):
        if strict:
            raise GartenFehler("Dünger: bitte einen Füllstand-Sensor wählen")
        sensor = ""
    out["pumpe"], out["sensor"] = pumpe, sensor
    zonen = raw.get("zonen") or []
    if not isinstance(zonen, list) or not all(isinstance(z, str) and len(z) <= 24 for z in zonen):
        if strict:
            raise GartenFehler("Dünger: Zonen als Liste")
        zonen = []
    out["zonen"] = list(dict.fromkeys(zonen))[:MAX_ZONES]
    tage = raw.get("tage", out["tage"])
    if not isinstance(tage, list) or not all(isinstance(d, int) and not isinstance(d, bool) and 0 <= d <= 6 for d in tage):
        if strict:
            raise GartenFehler("Dünger: Wochentage 0 bis 6")
        tage = out["tage"]
    out["tage"] = sorted(set(tage))
    out["ab_s"] = int(_fnum(raw.get("ab_s", 60), 30, 1800, "Dünger: Start nach (Sekunden)", strict, 60))
    out["dauer_s"] = int(_fnum(raw.get("dauer_s", 30), 5, 600, "Dünger: Dauer (Sekunden)", strict, 30))
    out["ml_s"] = round(_fnum(raw.get("ml_s", 2.0), 0.1, 100, "Dünger: Leistung (ml je Sekunde)", strict, 2.0), 2)
    out["spuel_min"] = int(_fnum(raw.get("spuel_min", 3), 1, 30, "Dünger: Nachspülen (Minuten)", strict, 3))
    out["kanister_l"] = round(_fnum(raw.get("kanister_l", 10), 0.5, 1000, "Dünger: Kanister (Liter)", strict, 10.0), 2)
    out["rest_l"] = round(min(out["kanister_l"], _fnum(raw.get("rest_l", out["kanister_l"]), 0, 1000, "Dünger: Rest (Liter)", strict, out["kanister_l"])), 3)
    out["on"] = bool(raw.get("on")) and bool(pumpe) and bool(out["zonen"])
    if strict and raw.get("on") and not out["on"]:
        raise GartenFehler("Dünger: Dosierpumpe und mindestens eine Zone wählen, dann einschalten")
    return out


def duenger_jetzt(cfg: dict[str, Any], run: dict[str, Any], now: float, wochentag: int, fluss_ok: bool) -> bool:
    """Darf in diesem Lauf jetzt dosiert werden? Nur einmal je Lauf, mit Zeit zum Nachspülen danach."""
    if not cfg["on"] or run.get("test") or run.get("dg") or wochentag not in cfg["tage"] or not fluss_ok:
        return False
    if cfg["rest_l"] <= cfg["dauer_s"] * cfg["ml_s"] / 1000.0:
        return False
    return now - run["start"] >= cfg["ab_s"] and run["until"] - now >= cfg["dauer_s"] + cfg["spuel_min"] * 60


WINTERFEST_SCHRITTE = [
    ("letzter", "Alle Zonen zuletzt laufen lassen und das Wasser abstellen"), ("hahn", "Kugelhahn am Hausanschluss schließen"),
    ("pumpe", "Pumpe und Druckkessel entleeren"), ("entleeren", "Entleerventile öffnen, von der letzten Zone bis zur ersten"),
    ("filter", "Filter ausbauen und reinigen"), ("tropf", "Tropfschläuche ausblasen oder abnehmen"),
    ("regner", "Regner einfahren, Schläuche abbauen"), ("zisterne", "Zisterne auf Frostschutz prüfen"),
    ("sensoren", "Batterien der Sensoren prüfen"), ("pause", "Winterpause in Modul 10 einschalten"),
]


def regen_ziel(level: float | None, mode: str, unter: float, ueber: float) -> str:
    """Welche Quelle gewählt werden soll: "netz" unter der Schwelle, "regen" darüber, dazwischen bleibt es (Hysterese)."""
    if level is None:
        return mode or "regen"
    if level < unter:
        return "netz"
    if level > ueber:
        return "regen"
    return mode or "regen"


def clean_light(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Gartenlicht beim Abendlauf: Lampen oder Schalter, nur nach Sonnenuntergang, Nachlauf in Minuten."""
    out = {"entities": [], "after_sunset": True, "extra": LIGHT_DEFAULT["extra"]}
    if not isinstance(raw, dict):
        return out
    ents = []
    for e in raw.get("entities") or []:
        e = str(e or "").strip()
        if not _LIGHT.match(e):
            if strict:
                raise GartenFehler("Gartenlicht: bitte Lampen oder Schalter wählen")
            continue
        if e not in ents:
            ents.append(e)
    if len(ents) > 6:
        if strict:
            raise GartenFehler("Gartenlicht: höchstens 6 Lampen")
        ents = ents[:6]
    out["entities"] = ents
    out["after_sunset"] = bool(raw.get("after_sunset", True))
    out["extra"] = int(_fnum(raw.get("extra", LIGHT_DEFAULT["extra"]), 0, 120, "Licht-Nachlauf (Minuten)", strict, LIGHT_DEFAULT["extra"]))
    return out


def acct_add(acct: dict[str, Any], month: str, zone: dict[str, Any], *, runs: int = 0, minutes: float = 0.0, liters: float = 0.0,
             cost: float = 0.0, kwh: float = 0.0, saved: float = 0.0, skipped: int = 0) -> None:
    """Abrechnung: Monatswerte je Zone buchen (nur echte Läufe, keine Tests)."""
    m = acct.setdefault(month, {})
    z = m.setdefault(zone["id"], {"n": zone["name"], "r": 0, "m": 0.0, "l": 0.0, "c": 0.0, "k": 0.0, "s": 0.0, "x": 0})
    z["n"] = zone["name"]
    z["r"] += runs
    z["m"] = round(z["m"] + minutes, 1)
    z["l"] = round(z["l"] + liters, 1)
    z["c"] = round(z["c"] + cost, 3)
    z["k"] = round(z["k"] + kwh, 3)
    z["s"] = round(z["s"] + saved, 1)
    z["x"] += skipped
    for k in sorted(acct)[:-ACCT_MONTHS]:
        del acct[k]


def clean_acct(raw: Any) -> dict[str, Any]:
    out: dict[str, Any] = {}
    if not isinstance(raw, dict):
        return out
    for mk, zs in raw.items():
        if not re.match(r"^\d{4}-\d{2}$", str(mk)) or not isinstance(zs, dict):
            continue
        for zid, v in zs.items():
            if not isinstance(v, dict):
                continue
            try:
                out.setdefault(str(mk), {})[str(zid)[:10]] = {"n": str(v.get("n", ""))[:40], "r": int(v.get("r", 0)), "m": round(float(v.get("m", 0)), 1),
                                                               "l": round(float(v.get("l", 0)), 1), "c": round(float(v.get("c", 0)), 3),
                                                               "k": round(float(v.get("k", 0)), 3), "s": round(float(v.get("s", 0)), 1), "x": int(v.get("x", 0))}
            except (TypeError, ValueError):
                continue
    for k in sorted(out)[:-ACCT_MONTHS]:
        del out[k]
    return out


def lab_cur(sc: dict[str, Any]) -> dict[str, Any]:
    """Testlabor: aus einem Szenario (Temperatur, Wind, Regen) ein erfundenes „Wetter jetzt“ machen."""
    rain = bool(sc.get("rain"))
    return {"temp": _fnum(sc.get("temp", 18), -40, 60, "Temperatur", True, 18.0), "wind": _fnum(sc.get("wind", 5), 0, 250, "Wind", True, 5.0),
            "cond": "rainy" if rain else "sunny", "rain": 1.0 if rain else 0.0}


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
    soil = str(inp.get("soil") or "").strip()
    if soil and not _SENS.match(soil):
        raise GartenFehler("Bodenfeuchte: bitte einen Sensor wählen")
    sm = inp.get("soil_max")
    sn = inp.get("soil_min")
    soil_max = int(_fnum(SOIL_MAX_DEFAULT if sm in (None, "") else sm, 1, 100, "Nicht wässern ab (%)", True, SOIL_MAX_DEFAULT))
    soil_min = int(_fnum(SOIL_MIN_DEFAULT if sn in (None, "") else sn, 0, 99, "Sofort wässern unter (%)", True, SOIL_MIN_DEFAULT))
    if soil and soil_min >= soil_max:
        raise GartenFehler("Bodenfeuchte: „Sofort wässern unter“ muss kleiner sein als „Nicht wässern ab“")
    level = str(inp.get("level") or "").strip()
    if level and not _SENS.match(level):
        raise GartenFehler("Füllstand: bitte einen Sensor wählen")
    lmin = _fnum(inp.get("lv_min", 40) if inp.get("lv_min") not in (None, "") else 40, 0, 100000, "Nachfüllen unter", True, 40.0)
    lmax = _fnum(inp.get("lv_max", 80) if inp.get("lv_max") not in (None, "") else 80, 0, 100000, "Stopp bei", True, 80.0)
    if level and lmin >= lmax:
        raise GartenFehler("Füllstand: „Nachfüllen unter“ muss kleiner sein als „Stopp bei“")
    plan = clean_plan(inp["plan"]) if "plan" in inp else default_plan()
    return {"id": zid or new_id(used_ids, now), "name": clean_name(inp.get("name")), "kind": kind, "entity": ent,
            "max_min": max_min, "area": round(area, 1), "src": src, "sensor": sensor, "lpm": round(lpm, 1), "plan": plan,
            "soil": soil, "soil_max": soil_max, "soil_min": soil_min, "wind_off": bool(inp.get("wind_off")), "pos": clean_pos(inp.get("pos")),
            "level": level, "lv_min": lmin, "lv_max": lmax}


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
                              "l": round(float(e.get("l", 0) or 0), 1), "src": str(e.get("src", ""))[:12],
                              "sp": round(float(e.get("sp", 0) or 0), 1),
                              "c": round(float(e.get("c", 0) or 0), 3), "kwh": round(float(e.get("kwh", 0) or 0), 3)})
    try:
        st["pause_until"] = float(raw.get("pause_until") or 0.0)
        st["factor"] = max(30, min(200, int(raw.get("factor", 100))))
    except (TypeError, ValueError):
        pass
    st["leak"] = bool(raw.get("leak", True))
    st["evap"] = bool(raw.get("evap", False))
    st["syms"] = clean_syms(raw.get("syms"), strict=False)
    st["pump"] = clean_pump(raw.get("pump"), strict=False)
    st["melder"] = clean_melder(raw.get("melder"), strict=False)
    st["water"] = clean_water(raw.get("water"), strict=False)
    try:
        st["warn"] = max(0, min(100000, int(raw.get("warn", WARN_DEFAULT))))
    except (TypeError, ValueError):
        st["warn"] = WARN_DEFAULT
    st["warned"] = str(raw.get("warned") or "")[:10]
    st["light"] = clean_light(raw.get("light"), strict=False)
    st["regen"] = clean_regen(raw.get("regen"), strict=False)
    st["regen_mode"] = raw.get("regen_mode") if raw.get("regen_mode") in ("netz", "regen") else ""
    st["klima"] = clean_klima(raw.get("klima"), strict=False)
    st["duenger"] = clean_duenger(raw.get("duenger"), strict=False)
    st["parallel"] = clean_parallel(raw.get("parallel"), strict=False)
    st["bedarf"] = clean_bedarf(raw.get("bedarf"), strict=False)
    wf = raw.get("winterfest") if isinstance(raw.get("winterfest"), dict) else {}
    ids = {k for k, _ in WINTERFEST_SCHRITTE}
    st["winterfest"] = {"jahr": int(wf.get("jahr") or 0) if isinstance(wf.get("jahr"), int) else 0,
                        "done": {k: float(v) for k, v in (wf.get("done") or {}).items() if k in ids and isinstance(v, (int, float))} if isinstance(wf.get("done"), dict) else {},
                        "na": [k for k in (wf.get("na") or []) if k in ids] if isinstance(wf.get("na"), list) else []}
    st["winter"] = clean_winter(raw.get("winter"), strict=False)
    al = raw.get("alerts")
    svc = str(al.get("svc") or "").strip() if isinstance(al, dict) else ""
    st["alerts"] = {"svc": svc if _NOTIFY_SVC.match(svc) else ""}
    try:
        st["filter_h"] = max(0, min(10000, int(raw.get("filter_h", FILTER_H_DEFAULT))))
    except (TypeError, ValueError):
        st["filter_h"] = FILTER_H_DEFAULT
    hh = raw.get("hours") if isinstance(raw.get("hours"), dict) else {}
    try:
        st["hours"] = {"total": max(0.0, float(hh.get("total", 0))), "since": max(0.0, float(hh.get("since", 0)))}
    except (TypeError, ValueError):
        st["hours"] = {"total": 0.0, "since": 0.0}
    st["hwarned"] = bool(raw.get("hwarned"))
    st["acct"] = clean_acct(raw.get("acct"))
    try:
        st["alive"] = max(0.0, float(raw.get("alive", 0) or 0))
    except (TypeError, ValueError):
        st["alive"] = 0.0
    for q in (raw.get("queue") or [])[:MAX_ZONES * 4]:
        try:
            st["queue"].append({"zid": str(q["zid"])[:10], "minutes": float(q["minutes"]), "capped": bool(q.get("capped")), "deadline": float(q["deadline"]),
                                "note": str(q.get("note") or "")[:120], "start_at": float(q.get("start_at") or 0)})
        except (KeyError, TypeError, ValueError):
            continue
    if isinstance(raw.get("check"), dict):
        for k, v in raw["check"].items():
            if k in CHECK_IDS and isinstance(v, dict) and v.get("s") in ("ok", "fail"):
                st["check"][k] = {"s": v["s"], "n": str(v.get("n") or "")[:200], "t": float(v.get("t") or 0)}
    st["remind"] = [str(x)[:16] for x in (raw.get("remind") or []) if isinstance(x, str)][:3]
    if isinstance(raw.get("cost"), dict):
        for k, v in sorted(raw["cost"].items())[-COST_DAYS:]:
            try:
                st["cost"][str(k)[:10]] = round(float(v), 3)
            except (TypeError, ValueError):
                continue
    try:
        st["wx_t"] = float(raw.get("wx_t") or 0.0)
    except (TypeError, ValueError):
        pass
    st["wx"] = clean_wx(raw.get("wx"), strict=False)
    for key, keep in (("liters", LITERS_DAYS), ("saved", LITERS_DAYS), ("rain", RAIN_HOURS_KEEP + 1), ("tmax", TMAX_DAYS)):
        if isinstance(raw.get(key), dict):
            for k, v in sorted(raw[key].items())[-keep:]:
                try:
                    st[key][str(k)[:13]] = round(float(v), 3 if key == "rain" else 1)
                except (TypeError, ValueError):
                    continue
    st["fired"] = [str(k) for k in (raw.get("fired") or [])][-200:]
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


def expired_runs(runs: dict[str, Any], now: float, mono: float | None = None) -> list[str]:
    """Abgelaufene Läufe. Zusätzlich zur Wanduhr zählt die monotone Uhr: springt die Uhrzeit zurück, endet der Lauf trotzdem pünktlich."""
    return [zid for zid, r in runs.items() if now >= r["until"] or (mono is not None and r.get("mono_end") is not None and mono >= r["mono_end"])]


def service_for(entity: str, on: bool) -> tuple[str, str]:
    dom = entity.split(".")[0]
    if dom == "valve":
        return "valve", "open_valve" if on else "close_valve"
    return dom, "turn_on" if on else "turn_off"


def public_zone(z: dict[str, Any]) -> dict[str, Any]:
    return {"id": z["id"], "name": z["name"], "kind": z["kind"], "entity": z["entity"], "max_min": z["max_min"], "area": z["area"],
            "src": z.get("src", "est"), "sensor": z.get("sensor", ""), "lpm": z.get("lpm", 0), "plan": z.get("plan") or default_plan(),
            "pos": z.get("pos"), "soil": z.get("soil", ""), "soil_max": z.get("soil_max", SOIL_MAX_DEFAULT), "soil_min": z.get("soil_min", SOIL_MIN_DEFAULT), "wind_off": bool(z.get("wind_off")),
            "level": z.get("level", ""), "lv_min": z.get("lv_min", 40), "lv_max": z.get("lv_max", 80)}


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
        self._regen_block = ""          # Umschaltventil Zisterne/Trinkwasser hat nicht zurückgemeldet
        self._regen_pending: dict[str, Any] | None = None
        self._klima: dict[str, dict[str, float]] = {}      # je Gewächshaus: Nebel bis, Nebel wieder frei ab
        self._dg: dict[str, Any] | None = None              # laufende Dosierung: Zone, bis, Start
        self._dg_timer = None
        self._leak_last = 0.0
        self._alert_last: dict[str, float] = {}
        self._wx_last = 0.0
        self._rs_last: float | None = None  # letzter Stand des Regenmengen-Sensors (Modul 9)
        self._wx_saved = 0.0
        self._wx_gap_until = 0.0
        self._pump_timer = None
        self._melder_wet: list[str] = []
        self._melder_free = 0.0
        self._melder_last = 0.0
        self._lit: set[str] = set()
        self._light_timer = None

    # ---- Start, Stopp, Speichern
    async def async_start(self) -> None:
        from homeassistant.helpers.event import async_track_time_interval  # noqa: PLC0415

        self.st = clean_state(await self._store.async_load())
        gap = time.time() - self.st["wx_t"] if self.st["wx_t"] else 0.0
        self._wx_gap_until = time.time() + 86400 if gap > WX_GAP_S else 0.0   # 24 Stunden lang auf die Lücke hinweisen
        await self._close_all("Start von Home Assistant")          # schließt auch die Nebel im Gewächshaus
        self._restore_queue(time.time())
        self._unsub_tick = async_track_time_interval(self.hass, self._tick, timedelta(seconds=TICK_SECONDS))
        self._kern_anmelden()

    def async_stop(self) -> None:
        try:
            from .const import DOMAIN  # noqa: PLC0415

            kern = self.hass.data.get(DOMAIN, {}).get("kern")
            if kern is not None:
                kern.register.zurueckziehen("garten")
        except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
            _LOGGER.debug("Garten: Kern-Abmeldung fehlgeschlagen", exc_info=True)
        if self._unsub_tick is not None:
            self._unsub_tick()
            self._unsub_tick = None
        for unsub in list(self._timers.values()):
            unsub()
        self._timers.clear()
        self.st["queue"] = [dict(q) for q in self.queue]
        self.st["alive"] = time.time()
        self.queue.clear()
        self.st["wx_t"] = time.time()
        self.hass.async_create_task(self._store.async_save(self.st))   # Regen- und Temperaturzähler nicht verlieren
        if self._pump_timer is not None:
            self._pump_timer()
            self._pump_timer = None
        if self._light_timer is not None:
            self._light_timer()
            self._light_timer = None
        if self._lit:
            self.hass.async_create_task(self._light_off())
        if self.runs or self._pump_is_on():
            self.hass.async_create_task(self._close_all("Entladen"))

    # ---- Kern (nur in der next-Version vorhanden): Garten bietet seine Daten an (nur lesend)
    def _kern_anmelden(self) -> None:
        """Neuaufbau P3e: Zonen und Stand der Bewässerung für andere Module anbieten. Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        try:
            from .const import DOMAIN  # noqa: PLC0415

            kern = self.hass.data.get(DOMAIN, {}).get("kern")
            if kern is None:
                return
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("garten.zonen", "garten", self.kern_zonen, bedingung=bed)
            r.anbieten("garten.status", "garten", self.kern_status, bedingung=bed)
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Garten: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    def kern_zonen(self) -> list[dict[str, Any]] | None:
        """Bewässerungszonen: [{"id", "name", "art", "laeuft", "rest_s", "eingereiht"}]; None, wenn es keine gibt."""
        now = time.time()
        out = []
        for z in self.st["zones"]:
            r = self.runs.get(z["id"])
            out.append({"id": z["id"], "name": z["name"], "art": z["kind"], "laeuft": r is not None,
                        "rest_s": max(0, int(r["until"] - now)) if r else 0, "eingereiht": any(q["zid"] == z["id"] for q in self.queue)})
        return out or None

    def kern_status(self) -> dict[str, Any] | None:
        """Stand der Bewässerung: {"pause_bis", "winter", "liter": {"today", "week", "year"}, "regen24"}; None, solange es keine Zonen gibt."""
        if not self.st["zones"]:
            return None
        nl = self._now_local()
        return {"pause_bis": self.st["pause_until"] if self.st["pause_until"] > time.time() else None, "winter": bool(self._winter_now()),
                "liter": liters_sum(self.st["liters"], nl.date()), "regen24": self._rain24(nl)}

    def _restore_queue(self, now: float) -> None:
        """Wartende Läufe nach einem Neustart: bei kurzer Pause weiterlaufen lassen, sonst mit Grund überspringen."""
        old, self.st["queue"] = self.st["queue"], []
        if not old:
            return
        age = now - self.st["alive"] if self.st["alive"] else RESTORE_S + 1
        for q in old:
            z = next((x for x in self.st["zones"] if x["id"] == q["zid"]), None)
            if z is None:
                continue
            if age <= RESTORE_S and now <= q["deadline"]:
                q["note"] = (q["note"] + " · " if q["note"] else "") + "nach Neustart fortgesetzt"
                self.queue.append(q)
            else:
                self._log(z, 0.0, "Zeitplan übersprungen: Neustart, Wartezeit zu lang", src="Zeitplan")
        self._save()

    def _sync_queue(self, now: float) -> None:
        """Warteschlange mit Lebenszeichen sichern, solange etwas wartet (für den Neustart)."""
        if self.queue or self.st["queue"]:
            self.st["queue"] = [dict(q) for q in self.queue]
            self.st["alive"] = now
            self._save()

    def _solar_rows(self, day: date) -> list[list[Any]] | None:
        """Stundenwerte der Solar-Prognose (Modul 16) für einen Tag: [[Stunde, kWh]]. None: keine Prognose."""
        from .const import DOMAIN  # noqa: PLC0415

        sm = (getattr(self.hass, "data", None) or {}).get(DOMAIN, {}).get("solar")
        try:
            if sm is None or not sm.active() or not sm._wh:  # noqa: SLF001
                return None
            from .solar import hourly  # noqa: PLC0415

            return hourly(sm._wh, self._now_local().tzinfo, day) or None  # noqa: SLF001
        except Exception:  # noqa: BLE001
            return None

    def _save(self) -> None:
        self._store.async_delay_save(lambda: self.st, 0)

    def _now_local(self) -> datetime:
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        return dt_util.now()

    # ---- Hilfen
    def _bedarf_min(self, zone: dict[str, Any]) -> int | None:
        """Minuten aus dem Pflanzenbedarf des neuen Gartens, wenn der Schalter an ist und für das Ventil etwas gerechnet wurde."""
        if not self.st["bedarf"]["on"]:
            return None
        fn = getattr(self, "bedarf_fn", None)
        if fn is None:
            return None
        try:
            return (fn() or {}).get(zone["entity"])
        except Exception:                                 # noqa: BLE001 – ein Rechenfehler darf den Zeitplan nie stoppen
            _LOGGER.exception("Pflanzenbedarf konnte nicht gerechnet werden")
            return None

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

    def _log(self, zone: dict[str, Any], minutes: float, why: str, liters: float = 0.0, src: str = "", saved: float = 0.0,
             cost: float = 0.0, kwh: float = 0.0) -> None:
        self.st["log"].append({"t": time.time(), "zone": zone["id"], "name": zone["name"], "min": round(minutes, 1), "why": why[:80],
                               "l": round(liters, 1), "src": src, "sp": round(saved, 1), "c": round(cost, 3), "kwh": round(kwh, 3)})
        del self.st["log"][:-LOG_MAX]
        self._save()

    def _fire(self, zone: dict[str, Any], event: str, why: str = "") -> None:
        self.hass.bus.async_fire(EVENT, {"zone": zone["id"], "name": zone["name"], "event": event, "why": why})

    async def _switch(self, zone: dict[str, Any], on: bool) -> None:
        dom, svc = service_for(zone["entity"], on)
        await self.hass.services.async_call(dom, svc, {"entity_id": zone["entity"]}, blocking=True)

    def _pump_is_on(self) -> bool:
        ent = self.st["pump"]["entity"]
        return bool(ent) and is_on_state(self._state(ent))

    async def _pump(self, on: bool) -> None:
        ent = self.st["pump"]["entity"]
        if not ent:
            return
        dom, svc = service_for(ent, on)
        await self.hass.services.async_call(dom, svc, {"entity_id": ent}, blocking=True)

    def _pump_cancel_lag(self) -> None:
        if self._pump_timer is not None:
            self._pump_timer()
            self._pump_timer = None

    async def _pump_off_now(self) -> None:
        self._pump_cancel_lag()
        if self.st["pump"]["entity"]:
            try:
                await self._pump(False)
            except Exception:  # noqa: BLE001 - der Watchdog versucht es im nächsten Takt erneut
                _LOGGER.warning("Garten: Pumpe nicht ausgeschaltet", exc_info=True)

    def _pump_after_run(self) -> None:
        """Nach dem letzten Lauf: Pumpe nach dem Nachlauf ausschalten, sofern bis dahin keine Zone mehr läuft."""
        from homeassistant.helpers.event import async_call_later  # noqa: PLC0415

        if not self.st["pump"]["entity"] or self.runs:
            return
        self._pump_cancel_lag()
        lag = self.st["pump"]["lag"]

        async def _off(_now) -> None:
            self._pump_timer = None
            if not self.runs:
                await self._pump_off_now()

        if lag <= 0:
            self.hass.async_create_task(self._pump_off_now())
        else:
            self._pump_timer = async_call_later(self.hass, lag, _off)

    async def _close_all(self, why: str) -> None:
        """Alle Zonen-Ventile schließen, die offen sind oder gerade laufen (Neustart, Entladen, Leck, Wassermelder), danach die Pumpe."""
        for z in list(self.st["zones"]):
            if z["id"] in self.runs or is_on_state(self._state(z["entity"])):
                await self._end(z, why)
        if self._dg is not None or (self.st.get("duenger", {}).get("pumpe") and is_on_state(self._state(self.st["duenger"]["pumpe"]))):
            try:
                await self._duenger_aus(why)
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Garten: Dosierpumpe ließ sich nicht ausschalten", exc_info=True)
        for c in self.st.get("klima") or []:          # auch die Nebel im Gewächshaus
            if c["nebel"] and is_on_state(self._state(c["nebel"])):
                try:
                    await self._schalte(c["nebel"], False)
                except Exception:  # noqa: BLE001
                    _LOGGER.warning("Garten: Nebel %s ließ sich nicht schließen", c["nebel"], exc_info=True)
                self._klima.get(c["id"], {})["bis"] = 0.0
        await self._pump_off_now()

    # ---- Wassermelder (Not-Aus)
    def _melder_scan(self, now: float) -> list[str]:
        wet = [e for e in self.st["melder"] if (self._state(e) or "").lower() == "on"]
        if wet:
            self._melder_free = now + MELDER_QUIET_S
        self._melder_wet = wet
        return wet

    def _melder_blocked(self, now: float) -> str:
        wet = self._melder_scan(now)
        if wet:
            return "Wassermelder meldet Wasser"
        if now < self._melder_free:
            return "Wassermelder war eben noch nass (5 Minuten Ruhe)"
        return self._regen_block

    async def _melder_check(self, now: float) -> None:
        was = bool(self._melder_wet)
        wet = self._melder_scan(now)
        if not wet:
            return
        if not was:
            self.queue.clear()
            await self._close_all("Wassermelder: Ventile und Pumpe geschlossen")
        if now - self._melder_last >= MELDER_REPEAT_S:
            self._melder_last = now
            names = ", ".join(wet)
            _LOGGER.warning("Garten: Wassermelder meldet Wasser: %s", names)
            self.st["log"].append({"t": now, "zone": "", "name": "Garten", "min": 0.0, "why": ("Wassermelder: " + names)[:80], "l": 0.0, "src": "", "sp": 0.0, "c": 0.0, "kwh": 0.0})
            self._save()
            await self._notify("fenster_heizung_garten_melder", "Garten: Wassermelder",
                               f"{names} meldet Wasser. Alle Garten-Ventile und die Pumpe wurden geschlossen. Zeitplan und Handläufe bleiben gesperrt, bis der Melder trocken ist.", push=True)

    async def _notify(self, nid: str, title: str, message: str, push: bool = False) -> None:
        try:
            await self.hass.services.async_call("persistent_notification", "create", {"title": title, "message": message, "notification_id": nid})
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Garten: Meldung nicht gesendet", exc_info=True)
        svc = self.st["alerts"]["svc"]
        if push and svc:
            try:
                dom, name = svc.split(".", 1)
                await self.hass.services.async_call(dom, name, {"title": title, "message": message})
            except Exception:  # noqa: BLE001 - Push ist Beigabe, ein Fehler darf nichts aufhalten
                _LOGGER.warning("Garten: Push über %s nicht gesendet", svc, exc_info=True)

    def _num(self, entity: str) -> float | None:
        s = self.hass.states.get(entity) if entity else None
        try:
            v = float(s.state) if s is not None else None
        except (TypeError, ValueError):
            return None
        return v if v is not None and math.isfinite(v) else None

    async def _schalte(self, entity: str, on: bool) -> None:
        if entity.startswith("cover."):
            await self.hass.services.async_call("cover", "close_cover" if on else "open_cover", {"entity_id": entity}, blocking=True)
            return
        dom, svc = service_for(entity, on)
        await self.hass.services.async_call(dom, svc, {"entity_id": entity}, blocking=True)

    async def _duenger_aus(self, why: str = "") -> None:
        """Dosierpumpe aus, verbrauchte Menge abziehen."""
        D, dg = self.st["duenger"], self._dg
        self._dg = None
        if self._dg_timer is not None:
            try:
                self._dg_timer()
            except Exception:  # noqa: BLE001
                pass
            self._dg_timer = None
        if D["pumpe"] and is_on_state(self._state(D["pumpe"])):
            await self._schalte(D["pumpe"], False)
        if dg is not None:
            sek = max(0.0, min(time.time(), dg["bis"]) - dg["start"])
            ml = sek * D["ml_s"]
            if not D["sensor"]:
                D["rest_l"] = round(max(0.0, D["rest_l"] - ml / 1000.0), 3)
            z = next((x for x in self.st["zones"] if x["id"] == dg["zid"]), None)
            if z is not None:
                self._log(z, 0.0, f"Dünger {round(ml)} ml" + (f" · {why}" if why else ""), src="Dünger")
            self._save()
            if D["rest_l"] < D["kanister_l"] * 0.15:
                await self._notify("fenster_heizung_garten_duenger", "Garten: Dünger fast leer",
                                   f"Im Kanister sind noch etwa {_n(D['rest_l'], 1)} Liter. Bitte nachfüllen und den Füllstand eintragen.", push=True)

    async def _duenger_tick(self, now: float) -> None:
        """Düngerdosierer: einmal je Lauf dosieren, nur solange die Zone läuft und der Fluss stimmt, danach nachspülen."""
        from homeassistant.helpers.event import async_call_later  # noqa: PLC0415
        D = self.st["duenger"]
        if D["sensor"]:
            v = self._num(D["sensor"])
            if v is not None:
                D["rest_l"] = round(max(0.0, min(D["kanister_l"], v)), 3)
        if self._dg is not None:
            run = self.runs.get(self._dg["zid"])
            gesperrt = bool(self._melder_wet) or now < self._melder_free or bool(self._regen_block)
            if run is None or now >= self._dg["bis"] or not D["on"] or gesperrt or run["until"] - now < D["spuel_min"] * 60 or len(self.runs) > 1:
                await self._duenger_aus("" if run is not None and now >= self._dg["bis"] else "abgebrochen")
            return
        if not D["on"]:
            if D["pumpe"] and is_on_state(self._state(D["pumpe"])):
                await self._schalte(D["pumpe"], False)        # eine Dosierpumpe darf nie ohne Dosierung laufen
            return
        wt = self._now_local().weekday()
        for zid, run in self.runs.items():
            if zid not in D["zonen"] or len(self.runs) > 1:     # in eine Leitung, an der noch eine Zone hängt, wird nie dosiert
                continue
            z = next((x for x in self.st["zones"] if x["id"] == zid), None)
            fluss_ok = True
            if z is not None and z.get("src") == "flow" and z.get("sensor"):
                f = self._reading(z["sensor"])
                fluss_ok = f is not None and f >= 0.2
            if duenger_jetzt(D, run, now, wt, fluss_ok):
                run["dg"] = True
                await self._schalte(D["pumpe"], True)
                self._dg = {"zid": zid, "start": now, "bis": now + D["dauer_s"]}

                async def _ende(_t: Any) -> None:
                    if self._dg is not None and self._dg["zid"] == zid:
                        await self._duenger_aus()
                self._dg_timer = async_call_later(self.hass, D["dauer_s"], _ende)
                break

    async def _klima_tick(self, now: float) -> None:
        """Gewächshaus-Klima: Lüfter, Nebelstöße und Beschattung nach Temperatur und Feuchte. Nebel nie bei Sperre oder Winterpause."""
        # ohne Nebenwirkung lesen: _melder_blocked() würde die Melder-Erkennung im selben Takt vorwegnehmen
        gesperrt = bool(self._melder_wet) or now < self._melder_free or bool(self._regen_block) or bool(self._winter_now()) or self.st["pause_until"] > now
        for c in self.st["klima"]:
            k = self._klima.setdefault(c["id"], {"bis": 0.0, "frei": 0.0})
            neb_an = bool(c["nebel"]) and is_on_state(self._state(c["nebel"]))
            if not c["on"]:
                if neb_an and k["bis"]:
                    await self._schalte(c["nebel"], False)
                k["bis"] = 0.0
                continue
            sch = self._state(c["schatten"]) if c["schatten"] else None
            plan = klima_plan(c, self._num(c["temp"]), self._num(c["feuchte"]), is_on_state(self._state(c["luefter"])) if c["luefter"] else False,
                              neb_an, k["bis"] or now, k["frei"], None if sch in (None, "unavailable", "unknown") else sch in ("closed", "closing"), now, gesperrt)
            if plan["luefter"] is not None:
                await self._schalte(c["luefter"], plan["luefter"])
            if plan["nebel"] is True:
                await self._schalte(c["nebel"], True)
                k["bis"] = plan["nebel_bis"]
            elif plan["nebel"] is False:
                await self._schalte(c["nebel"], False)
                k["bis"], k["frei"] = 0.0, now + c["nebel_pause"] * 60
            if plan["schatten"] is not None:
                await self._schalte(c["schatten"], plan["schatten"])

    async def _regen_tick(self, now: float) -> None:
        """Regenwasser zuerst: bei niedrigem Füllstand aufs Netz umschalten, darüber zurück. Prüft die Rückmeldung des Ventils."""
        R = self.st["regen"]
        if not R["on"]:
            self._regen_block, self._regen_pending = "", None
            return
        pend = self._regen_pending
        if pend is not None:
            ok = is_on_state(self._state(R["ventil"])) == pend["on"]
            if ok:
                self._regen_pending, self._regen_block = None, ""
            elif now - pend["t"] >= 20:
                self._regen_block = "Umschaltventil Zisterne/Trinkwasser meldet nicht zurück"
                if self.runs:
                    for zid in list(self.runs):
                        z = next((x for x in self.st["zones"] if x["id"] == zid), None)
                        if z is not None:
                            await self._end(z, "Umschaltventil meldet nicht zurück")
                await self._alert("regen", "Garten: Umschaltung Zisterne gescheitert",
                                  f"Das Umschaltventil {R['ventil']} hat nicht umgeschaltet. Die Bewässerung ist gesperrt, bis es zurückmeldet.")
                return
            else:
                return
        level = self._reading(R["sensor"])
        ziel = regen_ziel(level, self.st["regen_mode"], R["unter"], R["ueber"])
        want_on = (ziel == "netz") == (R["netz"] == "an")
        cur = self._state(R["ventil"])
        if cur is None or cur in BAD_STATES:
            self._regen_block = "Umschaltventil Zisterne/Trinkwasser ist nicht erreichbar"
            return
        if is_on_state(cur) != want_on:
            dom, svc = service_for(R["ventil"], want_on)
            await self.hass.services.async_call(dom, svc, {"entity_id": R["ventil"]}, blocking=True)
            self._regen_pending = {"on": want_on, "t": now}
        else:
            self._regen_block = ""
        if ziel != self.st["regen_mode"]:
            alt, self.st["regen_mode"] = self.st["regen_mode"], ziel
            self._save()
            if alt:
                txt = (f"Die Zisterne ist fast leer ({_n(level, 0)} %). Die Bewässerung nimmt jetzt Trinkwasser." if ziel == "netz"
                       else f"Die Zisterne ist wieder gefüllt ({_n(level, 0)} %). Die Bewässerung nimmt wieder Regenwasser.")
                await self._notify("fenster_heizung_garten_regen", "Garten: Wasserquelle gewechselt", txt, push=True)

    async def _alert(self, key: str, title: str, message: str) -> None:
        """Fehlermeldung (persistente Meldung plus Push), je Art höchstens einmal pro Stunde."""
        now = time.time()
        if now - self._alert_last.get(key, 0.0) < ALERT_REPEAT_S:
            return
        self._alert_last[key] = now
        await self._notify("fenster_heizung_garten_" + key, title, message, push=True)

    async def async_alert_test(self) -> dict[str, Any]:
        if not self.st["alerts"]["svc"]:
            raise GartenFehler("Bitte zuerst einen Meldungs-Dienst eintragen, z. B. notify.mobile_app_dein_handy")
        await self._notify("fenster_heizung_garten_test", "Garten: Test-Meldung", "So sieht eine Fehlermeldung aus der Bewässerung aus.", push=True)
        return {}

    # ---- Gartenlicht beim Abendlauf
    def _light_want(self) -> bool:
        lt = self.st["light"]
        return bool(lt["entities"]) and (not lt["after_sunset"] or self._state("sun.sun") == "below_horizon")

    async def _light_call(self, ent: str, on: bool) -> None:
        try:
            await self.hass.services.async_call(ent.split(".")[0], "turn_on" if on else "turn_off", {"entity_id": ent}, blocking=True)
        except Exception:  # noqa: BLE001 - Licht ist nur Beigabe, ein Fehler darf den Lauf nie stören
            _LOGGER.warning("Garten: Licht %s nicht geschaltet", ent, exc_info=True)

    async def _light_on(self) -> None:
        if self._light_timer is not None:
            self._light_timer()
            self._light_timer = None
        if not self._light_want():
            return
        for e in self.st["light"]["entities"]:
            if e not in self._lit and not is_on_state(self._state(e)):
                await self._light_call(e, True)
                self._lit.add(e)

    async def _light_off(self) -> None:
        for e in list(self._lit):
            await self._light_call(e, False)
        self._lit.clear()

    def _light_after_run(self) -> None:
        """Nach dem letzten Lauf das Licht nach dem Nachlauf wieder ausschalten (nur, was Modul 10 selbst eingeschaltet hat)."""
        from homeassistant.helpers.event import async_call_later  # noqa: PLC0415

        if self.runs or not self._lit:
            return
        if self._light_timer is not None:
            self._light_timer()
            self._light_timer = None
        extra = self.st["light"]["extra"]

        async def _off(_now) -> None:
            self._light_timer = None
            if not self.runs:
                await self._light_off()

        if extra <= 0:
            self.hass.async_create_task(self._light_off())
        else:
            self._light_timer = async_call_later(self.hass, extra * 60, _off)

    def _pv_surplus(self) -> float | None:
        """PV-Überschuss in Watt aus dem Netz-Sensor des Hauses (wie bei der Wallbox). None: keine Daten."""
        from .const import DOMAIN  # noqa: PLC0415

        wb = (getattr(self.hass, "data", None) or {}).get(DOMAIN, {}).get("wallbox")
        if wb is None:
            return None
        pw = self.st["pump"]["power"]
        own = (self._reading(pw) or 0.0) if pw and self.runs else 0.0
        try:
            return wb.surplus_raw(own)
        except Exception:  # noqa: BLE001
            return None

    def _level_why(self, z: dict[str, Any]) -> str:
        if not z.get("level"):
            return ""
        v = self._reading(z["level"])
        if v is not None and v >= z.get("lv_min", 40):
            return f"Füllstand ok ({_n(v, 1)})"
        return ""

    def _price_ct(self, sparte: str, when: datetime | None = None) -> float | None:
        try:
            from . import preisdienst  # noqa: PLC0415

            r = preisdienst.preis(self.hass, sparte, when)
        except Exception:  # noqa: BLE001 - kein Preisdienst: keine Kosten, kein Verschieben
            return None
        return float(r["ct"]) if r and r.get("ct") is not None else None

    def _flex_delay(self, flex: int) -> tuple[int, float | None]:
        """Wie viele Minuten später ist der Strom am günstigsten? Ohne Preisdaten: 0."""
        if flex <= 0:
            return 0, None
        nl = self._now_local()
        cands = [(o, self._price_ct("strom", nl + timedelta(minutes=o))) for o in range(0, flex + 1, FLEX_STEP)]
        if cands[0][1] is None:
            return 0, None
        return best_delay(cands)

    async def _end(self, zone: dict[str, Any], why: str) -> None:
        if self._dg is not None and self._dg["zid"] == zone["id"]:
            try:
                await self._duenger_aus("Zone beendet")          # nie in eine geschlossene Leitung dosieren
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Garten: Dosierpumpe ließ sich nicht ausschalten", exc_info=True)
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
            minutes = max(0.0, (time.time() - run["start"]) / 60)   # springt die Uhr zurück, nie negative Minuten oder Liter
            m1 = self._reading(zone["sensor"]) if zone.get("src") == "meter" and zone.get("sensor") else None
            lit, _how = calc_liters(zone, minutes, run.get("m0"), m1, run.get("flows", []))
            cost, kwh = 0.0, 0.0
            day = self._now_local().date().isoformat()
            if not run.get("test"):
                self.st["liters"][day] = round(self.st["liters"].get(day, 0.0) + lit, 1)
                for k in sorted(self.st["liters"])[:-LITERS_DAYS]:
                    del self.st["liters"][k]
                pw = list(run.get("pw", []))
                pwv = self._reading(self.st["pump"]["power"]) if self.st["pump"]["power"] else None
                if pwv is not None:
                    pw.append((time.time(), pwv))
                kwh = kwh_from(pw)
                cost = run_cost(lit, kwh, self.st["water"], self._price_ct("strom") if kwh else None, self._price_ct("wasser"))
                if cost:
                    self.st["cost"][day] = round(self.st["cost"].get(day, 0.0) + cost, 3)
                    for k in sorted(self.st["cost"])[:-COST_DAYS]:
                        del self.st["cost"][k]
            if run.get("note"):
                why = f"{why} · {run['note']}"
            self._log(zone, minutes, why, lit if not run.get("test") else 0.0, run.get("src", ""), cost=cost, kwh=kwh)
            self._fire(zone, "stop", why)
            self._pump_after_run()
            self._light_after_run()
            if not run.get("test"):
                acct_add(self.st["acct"], day[:7], zone, runs=1, minutes=minutes, liters=lit, cost=cost, kwh=kwh)
                h = self.st["hours"]
                h["total"] = round(h["total"] + minutes / 60.0, 3)
                h["since"] = round(h["since"] + minutes / 60.0, 3)
                await self._day_warn(day)
                await self._hours_warn()
        elif why:
            self._log(zone, 0.0, why)

    def _winter_now(self) -> str:
        return winter_season(self.st["winter"], self._now_local().date())

    async def _winter_check(self) -> None:
        """Beginnt die Winterpause, einmal pro Winter an das Entleeren erinnern und wartende Läufe verwerfen."""
        season = self._winter_now()
        if not season:
            return
        if self.queue:
            self.queue.clear()
        w = self.st["winter"]
        if w["noted"] != season:
            w["noted"] = season
            self._save()
            await self._notify("fenster_heizung_garten_winter", "Garten: Winterpause",
                               "Der Zeitplan der Bewässerung ruht. Bitte vor dem Frost die Leitungen entleeren, das Wasser am Haupthahn absperren und Zisterne oder Pumpe frostfrei machen. Handläufe gehen weiter.")

    async def _hours_warn(self) -> None:
        """Einmal melden, wenn die Pumpe seit der letzten Filter-Reinigung die eingestellten Betriebsstunden erreicht hat."""
        lim, h = self.st["filter_h"], self.st["hours"]
        if lim and h["since"] >= lim and not self.st["hwarned"]:
            self.st["hwarned"] = True
            self._save()
            await self._notify("fenster_heizung_garten_filter", "Garten: Pumpenfilter reinigen",
                               f"Die Bewässerung lief seit der letzten Reinigung {round(h['since'])} Stunden (Grenze {lim}). Bitte den Filter prüfen und in Modul 10 „Filter gereinigt“ drücken.")

    async def _day_warn(self, day: str) -> None:
        """Einmal am Tag melden, wenn mehr als die erlaubten Liter verbraucht wurden."""
        warn = self.st["warn"]
        total = self.st["liters"].get(day, 0.0)
        if warn and total >= warn and self.st["warned"] != day:
            self.st["warned"] = day
            self._save()
            await self._notify("fenster_heizung_garten_tag", "Garten: hoher Wasserverbrauch",
                               f"Heute wurden schon {round(total)} Liter bewässert (Warnschwelle {warn} Liter).")

    # ---- Takt: Ablauf, Watchdog, Zeitplan, Warteschlange, Leck
    async def _tick(self, _now) -> None:
        now = time.time()
        # Jeder Schritt der Absicherung ist einzeln geschützt: ein Fehler bei einer Zone darf die anderen nie aufhalten
        for zid in expired_runs(self.runs, now, time.monotonic()):
            z = next((x for x in self.st["zones"] if x["id"] == zid), None)
            if z is not None:
                try:
                    await self._end(z, "Zeit abgelaufen")
                except Exception:  # noqa: BLE001
                    _LOGGER.warning("Garten: Ende von %s fehlgeschlagen", zid, exc_info=True)
        for zid in list(self.runs):
            z = next((x for x in self.st["zones"] if x["id"] == zid), None)
            if z is not None and z.get("level") and not self.runs[zid].get("test"):
                v = self._reading(z["level"])
                if v is not None and v >= z.get("lv_max", 80):
                    try:
                        await self._end(z, f"Füllstand erreicht ({_n(v, 1)})")
                    except Exception:  # noqa: BLE001
                        _LOGGER.warning("Garten: Ende von %s fehlgeschlagen", zid, exc_info=True)
        try:
            await self._duenger_tick(now)
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Garten: Düngerdosierer fehlgeschlagen", exc_info=True)
        try:
            await self._klima_tick(now)
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Garten: Gewächshaus-Klima fehlgeschlagen", exc_info=True)
        try:
            await self._regen_tick(now)
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Garten: Umschaltung Regenwasser fehlgeschlagen", exc_info=True)
        states = {z["entity"]: self._state(z["entity"]) for z in self.st["zones"]}
        for zid in watchdog_zones(self.st["zones"], self.runs, states):
            z = next(x for x in self.st["zones"] if x["id"] == zid)
            _LOGGER.warning("Garten: Ventil %s war offen ohne Lauf, geschlossen", z["entity"])
            try:
                await self._end(z, "Watchdog: Ventil war offen")
                await self._alert("watchdog", "Garten: Ventil war offen", f"Das Ventil der Zone „{z['name']}“ stand offen, ohne dass ein Lauf gestartet war. Es wurde geschlossen.")
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Garten: Watchdog bei %s fehlgeschlagen", zid, exc_info=True)
        if not self.runs and self._pump_timer is None and self._pump_is_on():
            _LOGGER.warning("Garten: Pumpe war an ohne Lauf, ausgeschaltet")
            try:
                await self._pump_off_now()
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Garten: Pumpe nicht ausgeschaltet", exc_info=True)
        pwe = self.st["pump"]["power"]
        pwv = self._reading(pwe) if pwe and self.runs else None
        for zid, r in self.runs.items():
            if pwv is not None:
                r.setdefault("pw", []).append((now, pwv))
            z = next((x for x in self.st["zones"] if x["id"] == zid), None)
            if z is not None and z.get("src") == "flow" and z.get("sensor"):
                v = self._reading(z["sensor"])
                if v is not None:
                    r.setdefault("flows", []).append(v)
        self._sync_queue(now)
        try:
            await self._winter_check()
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Garten: Winterpause-Prüfung fehlgeschlagen", exc_info=True)
        try:
            await self._melder_check(now)
        except Exception:  # noqa: BLE001
            _LOGGER.warning("Garten: Wassermelder-Prüfung fehlgeschlagen", exc_info=True)
        try:
            self._wx_sample(now)
            await self._schedule(now)
            await self._leak_check(now)
        except Exception:  # noqa: BLE001 - Zeitplan und Leck-Prüfung dürfen den Takt (Watchdog) nie anhalten
            _LOGGER.warning("Garten: Zeitplan oder Leck-Prüfung fehlgeschlagen", exc_info=True)

    def _sun(self, now_local: datetime) -> tuple[datetime | None, datetime | None]:
        s = self.hass.states.get("sun.sun")
        a = getattr(s, "attributes", None) or {}
        return sun_today(a.get("next_rising"), a.get("next_setting"), now_local.date(), now_local.tzinfo)

    def _wetter(self):
        from .const import DOMAIN  # noqa: PLC0415

        return (getattr(self.hass, "data", None) or {}).get(DOMAIN, {}).get("wetter")

    def _wx_sample(self, now: float) -> None:
        """Alle 30 Sekunden: Regenmenge und Höchsttemperatur aus Modul 9 mitzählen (für „Regen gestern“ und Verdunstung)."""
        last = self._wx_last or now
        self._wx_last = now
        self.st["wx_t"] = now
        mgr = self._wetter()
        if mgr is None:
            return
        try:
            cur = mgr._read()  # noqa: SLF001 - Modul 9 liefert die aktuellen Werte (Temperatur, Wind, Zustand, Regen)
        except Exception:  # noqa: BLE001
            return
        nl = self._now_local()
        if isinstance(cur.get("temp"), (int, float)):
            tmax_add(self.st["tmax"], nl.date(), cur["temp"])
        rs = cur.get("rainsum")
        if isinstance(rs, (int, float)):  # gemessene Regenmenge: Zuwachs seit der letzten Messung zählt (Zähler oder Tagessumme)
            d = rain_delta(self._rs_last, float(rs))
            self._rs_last = float(rs)
            if d:
                rain_add(self.st["rain"], nl, d)
        else:
            self._rs_last = None
            rate = cur.get("rain")
            if isinstance(rate, (int, float)) and rate > 0:
                rain_add(self.st["rain"], nl, float(rate) * min(max(now - last, 0.0), 120.0) / 3600.0)
        if now - self._wx_saved >= WX_SAVE_S:
            self._wx_saved = now
            self._save()

    async def _wx_context(self, now: float) -> dict[str, Any]:
        """Wetterlage für den Zeitplan: aktuelle Werte, Regen bald, Regen letzte 24 h, Faktor und Hinweis für den Verlauf."""
        nl = self._now_local()
        mgr = self._wetter()
        cur, fc = None, []
        if mgr is not None:
            try:
                cur = mgr._read()  # noqa: SLF001
                fc = await mgr._forecast()  # noqa: SLF001
            except Exception:  # noqa: BLE001 - kein Wetter heißt: trotzdem wässern
                _LOGGER.debug("Garten: Wetterdaten nicht lesbar", exc_info=True)
        if cur is not None and cur.get("temp") is None and cur.get("cond") is None:
            cur = None
        soon = fc_rain(fc, datetime.now(timezone.utc), int(self.st["wx"]["soon_h"])) if fc else None
        factor, notes = int(self.st["factor"]), []
        if self.st["evap"]:
            tm = tmax_mean(self._tmax(), nl.date())
            if tm is not None:
                factor = evap_factor(tm)
                if factor != 100:
                    notes.append(f"{'Hitze' if factor > 100 else 'kühl'} {'+' if factor > 100 else '−'}{abs(factor - 100)} %")
        if self._wx_gap_until > time.time():
            notes.append("Regen-Lücke durch Neustart")
        if cur is None:
            notes.append("ohne Wetter")
        elif soon is None:
            notes.append("ohne Vorhersage")
        return {"cur": cur, "soon": soon, "rain24": self._rain24(nl), "factor": factor, "note": " · ".join(notes)}

    def _m9_days(self) -> dict[str, Any]:
        mgr = self._wetter()
        d = getattr(mgr, "days", None) if mgr is not None else None
        return d if isinstance(d, dict) else {}

    def _rain24(self, nl: datetime) -> float:
        """Regen der letzten 24 Stunden: eigene Stundenwerte, bei Lücken (Neustart) der Wert aus den Tageswerten von Modul 9, der größere gilt."""
        own = rain_last(self.st["rain"], nl, 24)
        m9 = rain_from_days(self._m9_days(), nl)
        return round(max(own, m9), 2) if m9 is not None else own

    def _tmax(self) -> dict[str, float]:
        """Höchsttemperatur je Tag: Tageswerte aus Modul 9 (bis zu 30 Tage), ergänzt um die eigenen."""
        out = {k: float(v["tmax"]) for k, v in self._m9_days().items() if isinstance(v, dict) and isinstance(v.get("tmax"), (int, float))}
        out.update(self.st["tmax"])
        return out

    def _decide(self, z: dict[str, Any], ctx: dict[str, Any]) -> str:
        lv = self._level_why(z)
        if lv or z.get("kind") == "pool":    # beim Nachfüllen zählt der Füllstand, nicht das Wetter
            return lv
        soil = self._reading(z["soil"]) if z.get("soil") else None
        return wx_decide(self.st["wx"], z, ctx["cur"], ctx["soon"], ctx["rain24"], soil)

    def _par_frei(self, zid: str) -> bool:
        """Darf die Zone neben den laufenden Zonen starten?"""
        z = next((x for x in self.st["zones"] if x["id"] == zid), None)
        return z is not None and not parallel_block(self.st["parallel"], self.st["zones"], self.runs, z)

    async def _schedule(self, now: float) -> None:
        nl = self._now_local()
        rise, sset = self._sun(nl)
        fired = set(self.st["fired"])
        ctx: dict[str, Any] | None = None
        blocked = self._melder_blocked(now)
        if blocked and self.queue:
            self.queue.clear()
        cands: list[tuple[str, int, str]] = [(zid, idx, "") for zid, idx, _t in due_starts(self.st["zones"], nl, fired, rise, sset)]
        for zid, idx, a, b, watt, fb, pick in pv_windows(self.st["zones"], nl, fired):
            sur = self._pv_surplus()
            sunny = ""
            if pick == "sun" and nl < b:
                tgt = sun_target(self._solar_rows(nl.date()), a, b)
                if tgt is not None:
                    if nl < tgt:
                        continue          # sonnigste Stunde laut Prognose ist noch nicht da
                    sunny = f" · sonnigste Stunde {tgt.hour} Uhr"
            if sur is not None and sur >= watt:
                cands.append((zid, idx, f"PV-Überschuss {round(sur)} W{sunny}"))
            elif nl >= b:
                if fb == "grid":
                    cands.append((zid, idx, "ohne PV-Überschuss mit Netzstrom"))
                else:
                    fired.add(f"{nl.date().isoformat()}:{zid}:{idx}")
                    z = self._zone(zid)
                    self._log(z, 0.0, "Zeitplan übersprungen: zu wenig PV-Überschuss" if sur is not None else "Zeitplan übersprungen: keine PV-Daten", src="Zeitplan")
                    acct_add(self.st["acct"], nl.date().isoformat()[:7], z, skipped=1)
        for zid, idx, pvnote in cands:
            fired.add(f"{nl.date().isoformat()}:{zid}:{idx}")
            z = self._zone(zid)
            if blocked:
                self._log(z, 0.0, f"Zeitplan übersprungen: {blocked}", src="Zeitplan")
                continue
            if self.st["pause_until"] > now:
                self._log(z, 0.0, "Zeitplan übersprungen: Pause", src="Zeitplan")
                continue
            if self._winter_now():
                self._log(z, 0.0, "Zeitplan übersprungen: Winterpause", src="Zeitplan")
                continue
            if ctx is None:
                ctx = await self._wx_context(now)
            m, capped = scheduled_minutes(z, ctx["factor"], self._bedarf_min(z))
            why = self._decide(z, ctx)
            if why:
                saved = 0.0 if why.startswith("Füllstand") else round(float(z.get("lpm", 0)) * m, 1)
                day = nl.date().isoformat()
                self.st["saved"][day] = round(self.st["saved"].get(day, 0.0) + saved, 1)
                self._log(z, 0.0, f"Zeitplan übersprungen: {why}", src="Zeitplan", saved=saved)
                acct_add(self.st["acct"], day[:7], z, saved=saved, skipped=1)
                continue
            try:
                flex = int(z["plan"]["starts"][idx].get("flex", 0))
            except (KeyError, IndexError, TypeError, ValueError):
                flex = 0
            off, ct = self._flex_delay(flex)
            note = ctx["note"]
            if pvnote:
                note = (note + " · " if note else "") + pvnote
            if off:
                note = (note + " · " if note else "") + f"günstige Zeit +{off} min ({_n(ct, 1)} ct)"
            start_at = now + off * 60
            self.queue.append({"zid": zid, "minutes": m, "capped": capped, "deadline": start_at + QUEUE_MIN * 60, "note": note, "start_at": start_at if off else 0.0})
        keep = [k for k in fired if k[:10] >= (nl.date() - timedelta(days=2)).isoformat()]
        if keep != self.st["fired"]:
            self.st["fired"] = keep[-200:]
            self._save()
        while True:
            q = next((x for x in self.queue if x.get("start_at", 0.0) <= now and (not self.runs or self._par_frei(x["zid"]))), None)
            if q is None:
                break
            self.queue.remove(q)
            z = next((x for x in self.st["zones"] if x["id"] == q["zid"]), None)
            if z is None:
                continue
            if now > q["deadline"]:
                self._log(z, 0.0, "Zeitplan übersprungen: andere Zone lief zu lange", src="Zeitplan")
                continue
            if q.get("start_at"):   # verzögerter Start: Wetter und Boden jetzt noch einmal prüfen
                if ctx is None:
                    ctx = await self._wx_context(now)
                why = self._decide(z, ctx)
                if why:
                    saved = 0.0 if why.startswith("Füllstand") else round(float(z.get("lpm", 0)) * q["minutes"], 1)
                    day = nl.date().isoformat()
                    self.st["saved"][day] = round(self.st["saved"].get(day, 0.0) + saved, 1)
                    self._log(z, 0.0, f"Zeitplan übersprungen: {why}", src="Zeitplan", saved=saved)
                    acct_add(self.st["acct"], day[:7], z, saved=saved, skipped=1)
                    continue
            try:
                await self._begin(z, q["minutes"] * 60, src=q.get("src", "Zeitplan"), note=q.get("note", ""))
            except GartenFehler as err:
                self._log(z, 0.0, f"{q.get('src', 'Zeitplan')} übersprungen: {err}"[:80], src=q.get("src", "Zeitplan"))
        for q in list(self.queue):
            if now > q["deadline"]:
                self.queue.remove(q)
                z = next((x for x in self.st["zones"] if x["id"] == q["zid"]), None)
                if z is not None:
                    self._log(z, 0.0, "Zeitplan übersprungen: andere Zone lief zu lange", src="Zeitplan")

    async def async_check(self) -> dict[str, Any]:
        """Was würde der Zeitplan jetzt tun? Für die Taste „Jetzt prüfen“; schaltet nichts."""
        ctx = await self._wx_context(time.time())
        paused = self.st["pause_until"] > time.time()
        out = []
        for z in self.st["zones"]:
            m, _c = scheduled_minutes(z, ctx["factor"], self._bedarf_min(z))
            why = "Pause" if paused else ("Winterpause" if self._winter_now() else self._decide(z, ctx))
            out.append({"id": z["id"], "name": z["name"], "go": not why, "why": why, "min": m})
        cur = ctx["cur"] or {}
        return {"zones": out, "factor": ctx["factor"], "note": ctx["note"], "temp": cur.get("temp"), "wind": cur.get("wind"),
                "cond": cur.get("cond"), "soon": ctx["soon"], "rain24": ctx["rain24"]}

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
            self.st["log"].append({"t": now, "zone": "", "name": "Garten", "min": 0.0, "why": ("Leck-Verdacht: " + hit)[:80], "l": 0.0, "src": "", "sp": 0.0})
            self._save()
            await self._notify("fenster_heizung_garten_leck", "Garten: Leck-Verdacht", f"{hit}. Alle Garten-Ventile wurden geschlossen. Bitte prüfen.", push=True)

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
                "saved": liters_sum(self.st["saved"], nl.date()), "syms": self.st["syms"], "sym_kinds": SYM_K, "wx": self.st["wx"], "evap": self.st["evap"],
                "tmax3": tmax_mean(self._tmax(), nl.date()), "rain24": self._rain24(nl),
                "pump": self.st["pump"], "pump_on": self._pump_is_on(), "melder": self.st["melder"], "melder_wet": list(self._melder_wet),
                "melder_block": self._melder_blocked(now), "regen": {**self.st["regen"], "mode": self.st["regen_mode"], "block": self._regen_block,
                "level": self._reading(self.st["regen"]["sensor"]) if self.st["regen"]["sensor"] else None},
                "duenger": {**self.st["duenger"], "laeuft": self._dg is not None},
                "bedarf": {**self.st["bedarf"], "min": {z["id"]: self._bedarf_min({**z, "entity": z["entity"]}) for z in self.st["zones"]} if self.st["bedarf"]["on"] else {}},
                "parallel": {**self.st["parallel"], "laufen": len(self.runs), "summe_lpm": round(sum(float(z.get("lpm", 0)) for z in self.st["zones"] if z["id"] in self.runs), 1)},
                "winterfest": {**self.st["winterfest"], "schritte": [{"id": k, "t": t} for k, t in WINTERFEST_SCHRITTE]},
                "klima": [{**c, "t": self._num(c["temp"]), "h": self._num(c["feuchte"]), "luefter_on": is_on_state(self._state(c["luefter"])) if c["luefter"] else None,
                           "nebel_on": is_on_state(self._state(c["nebel"])) if c["nebel"] else None, "schatten_state": self._state(c["schatten"]) if c["schatten"] else None,
                           "nebel_frei": self._klima.get(c["id"], {}).get("frei", 0.0)} for c in self.st["klima"]], "water": self.st["water"], "warn": self.st["warn"],
                "cost": money_sum(self.st["cost"], nl.date()), "flex_opts": list(FLEX_OPTS),
                "water_src": self._price_ct("wasser"), "light": self.st["light"], "filter_h": self.st["filter_h"],
                "hours": {"total": round(self.st["hours"]["total"], 1), "since": round(self.st["hours"]["since"], 1)},
                "checks": [{"id": c[0], "t": c[1], "e": c[2], **self.st["check"].get(c[0], {"s": "", "n": ""})} for c in CHECKS],
                "winter": {**self.st["winter"], "active": bool(self._winter_now())}, "alerts": self.st["alerts"],
                "acct": self.st["acct"], "remind_done": bool(self.st["remind"]), "surplus": self._pv_surplus(), "year": nl.year,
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
        z = clean_zone({**inp, "plan": old.get("plan") or default_plan(), "pos": old.get("pos")}, set(), 0.0, self._others(zid), zid=zid)
        old.update(z)
        self._save()
        return public_zone(old)

    async def async_place(self, zid: str, pos: Any, area: Any = None) -> dict[str, Any]:
        """Zone auf dem Gartenplan platzieren (pos) oder den Platz entfernen (pos leer). area: Fläche in m² aus dem Maßstab des Plans."""
        z = self._zone(zid)
        z["pos"] = clean_pos(pos)
        if area is not None and z["pos"] is not None:
            z["area"] = round(_fnum(area, 0, 5000, "Fläche (m²)", True, 0.0), 1)
        self._save()
        return public_zone(z)

    async def async_syms(self, syms: Any) -> list[dict[str, Any]]:
        """Alle Symbole des Gartenplans ersetzen (der Plan schickt immer die ganze Liste)."""
        self.st["syms"] = clean_syms(syms, now=time.time())
        self._save()
        return self.st["syms"]

    async def async_plan(self, zid: str, plan: Any) -> dict[str, Any]:
        z = self._zone(zid)
        z["plan"] = clean_plan(plan)
        self.queue = [q for q in self.queue if q["zid"] != zid]
        self._save()
        return public_zone(z)

    async def async_opts(self, factor: Any = None, leak: Any = None, evap: Any = None, wx: Any = None, pump: Any = None,
                         melder: Any = None, water: Any = None, warn: Any = None, light: Any = None,
                         filter_h: Any = None, winter: Any = None, alerts: Any = None, regen: Any = None, klima: Any = None,
                         duenger: Any = None, parallel: Any = None, bedarf: Any = None) -> dict[str, Any]:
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
        if evap is not None:
            self.st["evap"] = bool(evap)
        if wx is not None:
            self.st["wx"] = clean_wx(wx)
        if pump is not None:
            new = clean_pump(pump)
            used = {z["entity"] for z in self.st["zones"]}
            if new["entity"] and new["entity"] in used:
                raise GartenFehler("Die Pumpe darf nicht zugleich ein Zonen-Ventil sein")
            if self.runs:
                raise GartenFehler("Die Pumpe lässt sich nicht ändern, solange eine Zone läuft")
            old = self.st["pump"]["entity"]
            self.st["pump"] = new
            if old and old != new["entity"] and is_on_state(self._state(old)):
                dom, svc = service_for(old, False)
                await self.hass.services.async_call(dom, svc, {"entity_id": old}, blocking=True)
        if melder is not None:
            self.st["melder"] = clean_melder(melder)
        if water is not None:
            self.st["water"] = clean_water(water)
        if warn is not None:
            try:
                w = int(warn)
            except (TypeError, ValueError) as err:
                raise GartenFehler("Warnung: bitte Liter als Zahl (0 = aus)") from err
            if not 0 <= w <= 100000:
                raise GartenFehler("Warnung: 0 bis 100000 Liter")
            self.st["warn"] = w
        if light is not None:
            self.st["light"] = clean_light(light)
        if regen is not None:
            new = clean_regen(regen)
            used = {z["entity"] for z in self.st["zones"]} | {self.st["pump"]["entity"]}
            if new["ventil"] and new["ventil"] in used:
                raise GartenFehler("Das Umschaltventil darf kein Zonen-Ventil und nicht die Pumpe sein")
            self.st["regen"] = new
            self._regen_pending, self._regen_block = None, ""
        if klima is not None:
            new_k = clean_klima(klima)
            used = {z["entity"] for z in self.st["zones"]} | {self.st["pump"]["entity"], self.st["regen"]["ventil"]}
            for c in new_k:
                if c["nebel"] and c["nebel"] in used:
                    raise GartenFehler("Das Nebelventil darf kein Zonen-Ventil, nicht die Pumpe und nicht das Umschaltventil sein")
            for c in self.st["klima"]:          # entfernte oder ausgeschaltete Nebel schließen
                still = next((x for x in new_k if x["id"] == c["id"] and x["on"] and x["nebel"] == c["nebel"]), None)
                if c["nebel"] and still is None and is_on_state(self._state(c["nebel"])):
                    await self._schalte(c["nebel"], False)
            self.st["klima"] = new_k
        if duenger is not None:
            new_d = clean_duenger(duenger)
            used = {z["entity"] for z in self.st["zones"]} | {self.st["pump"]["entity"], self.st["regen"]["ventil"]} | {c["nebel"] for c in self.st["klima"]}
            if new_d["pumpe"] and new_d["pumpe"] in used:
                raise GartenFehler("Die Dosierpumpe darf kein Zonen-Ventil, nicht die Pumpe, nicht das Umschaltventil und kein Nebelventil sein")
            known = {z["id"] for z in self.st["zones"]}
            if any(z not in known for z in new_d["zonen"]):
                raise GartenFehler("Dünger: unbekannte Zone")
            if self._dg is not None:
                await self._duenger_aus("Einstellungen geändert")
            self.st["duenger"] = new_d
        if bedarf is not None:
            self.st["bedarf"] = clean_bedarf(bedarf)
        if parallel is not None:
            new_p = clean_parallel(parallel)
            if len(self.runs) > 1 and not new_p["on"]:
                raise GartenFehler("Parallel lässt sich nicht ausschalten, solange mehrere Zonen laufen")
            self.st["parallel"] = new_p
        if filter_h is not None:
            try:
                fh = int(filter_h)
            except (TypeError, ValueError) as err:
                raise GartenFehler("Filter: bitte Betriebsstunden als Zahl (0 = aus)") from err
            if not 0 <= fh <= 10000:
                raise GartenFehler("Filter: 0 bis 10000 Stunden")
            self.st["filter_h"] = fh
        if winter is not None:
            w = clean_winter(winter)
            if w["on"] and not self.st["winter"]["on"]:
                w["noted"] = ""          # frisch eingeschaltet: Hinweis noch einmal senden
            else:
                w["noted"] = self.st["winter"]["noted"]
            self.st["winter"] = w
        if alerts is not None:
            svc = str((alerts or {}).get("svc") or "").strip() if isinstance(alerts, dict) else ""
            if svc and not _NOTIFY_SVC.match(svc):
                raise GartenFehler("Meldungs-Dienst: bitte so, z. B. notify.mobile_app_dein_handy")
            self.st["alerts"] = {"svc": svc}
        self._save()
        return {"factor": self.st["factor"], "leak": self.st["leak"], "evap": self.st["evap"], "wx": self.st["wx"], "pump": self.st["pump"],
                "melder": self.st["melder"], "water": self.st["water"], "warn": self.st["warn"]}

    async def async_remove(self, zid: str) -> dict[str, Any]:
        z = self._zone(zid)
        if zid in self.runs:
            await self._end(z, "Zone gelöscht")
        self.st["zones"] = [x for x in self.st["zones"] if x["id"] != zid]
        self.queue = [q for q in self.queue if q["zid"] != zid]
        self._save()
        return {"id": zid}

    # ---- Handlauf, Stopp, Pause, Test
    async def _begin(self, zone: dict[str, Any], seconds: float, *, test: bool = False, src: str = "Hand", note: str = "") -> float:
        """Ventil öffnen, auf die Rückmeldung warten. Gibt die Reaktionszeit zurück (Sekunden), sonst Fehler."""
        from homeassistant.helpers.event import async_call_later  # noqa: PLC0415
        import asyncio  # noqa: PLC0415

        block = self._melder_blocked(time.time())
        if block:
            raise GartenFehler(f"Gesperrt: {block}. Erst wenn der Melder trocken ist und 5 Minuten Ruhe sind, geht es wieder")
        why = parallel_block(self.st["parallel"], self.st["zones"], self.runs, zone, test)
        if why:
            raise GartenFehler(why)
        st = self._state(zone["entity"])
        if st is None or st in BAD_STATES:
            raise GartenFehler("Das Ventil ist gerade nicht erreichbar")
        t0 = time.time()
        m0 = self._reading(zone["sensor"]) if zone.get("src") == "meter" and zone.get("sensor") else None
        self.runs[zone["id"]] = {"start": t0, "until": t0 + seconds, "test": test, "src": "Test" if test else src, "m0": m0, "flows": [], "note": note, "mono_end": time.monotonic() + seconds}
        self._quiet_until = t0 + LEAK_QUIET_S
        try:
            self._pump_cancel_lag()
            if self.st["pump"]["entity"] and not self._pump_is_on():
                await self._pump(True)
                if self.st["pump"]["lead"] > 0:
                    await asyncio.sleep(self.st["pump"]["lead"])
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
            await self._pump_off_now()
            self._log(zone, 0.0, "Abbruch: Ventil hat nicht geschaltet")
            await self._alert("ventil", "Garten: Ventil hat nicht geschaltet", f"Der Lauf der Zone „{zone['name']}“ wurde abgebrochen: das Ventil hat nicht geschaltet. Ventil und Pumpe sind geschlossen. Bitte Ventil und Batterie prüfen.")
            raise
        react = time.time() - t0
        if not test:
            await self._light_on()
        self.runs[zone["id"]]["start"] = time.time()
        self.runs[zone["id"]]["until"] = time.time() + seconds
        self.runs[zone["id"]]["mono_end"] = time.monotonic() + seconds

        async def _late(_now) -> None:
            self._timers.pop(zone["id"], None)
            if zone["id"] in self.runs:
                await self._end(zone, "Test beendet" if test else "Zeit abgelaufen")

        self._timers[zone["id"]] = async_call_later(self.hass, seconds, _late)
        self._fire(zone, "test" if test else "start", "Test-Lauf" if test else src)
        return round(react, 1)

    async def async_winterfest(self, schritt: Any = None, erledigt: Any = None, na: Any = None, neu: bool = False) -> dict[str, Any]:
        """Winterfest-Assistent: Schritt abhaken, als „trifft nicht zu“ markieren oder neu beginnen."""
        W, ids = self.st["winterfest"], {k for k, _ in WINTERFEST_SCHRITTE}
        jahr = self._now_local().year
        if neu or W["jahr"] != jahr:
            W.update({"jahr": jahr, "done": {}, "na": []})
        if schritt is not None:
            if schritt not in ids:
                raise GartenFehler("Winterfest: unbekannter Schritt")
            if erledigt is not None:
                if erledigt:
                    W["done"][schritt] = time.time()
                else:
                    W["done"].pop(schritt, None)
            if na is not None:
                W["na"] = [k for k in W["na"] if k != schritt] + ([schritt] if na else [])
        self._save()
        return {**W, "schritte": [{"id": k, "t": t} for k, t in WINTERFEST_SCHRITTE]}

    async def async_start_group(self, zids: Any, minutes: Any = None) -> dict[str, Any]:
        """Unterzonen nacheinander von Hand: die erste startet sofort, die übrigen warten in der Reihe (wie beim Zeitplan)."""
        if not isinstance(zids, list) or not 1 <= len(zids) <= MAX_ZONES or len(set(zids)) != len(zids):
            raise GartenFehler("Gruppe: Liste von Zonen erwartet")
        mins = minutes if isinstance(minutes, list) else [minutes] * len(zids)
        if len(mins) != len(zids):
            raise GartenFehler("Gruppe: je Zone eine Dauer")
        zones = [self._zone(z) for z in zids]
        plan = [(z, *run_minutes(z, m if m is not None else (z.get("plan") or {}).get("min", z["max_min"]))) for z, m in zip(zones, mins)]
        block = self._melder_blocked(time.time())
        if block:
            raise GartenFehler(f"Gesperrt: {block}")
        now = time.time()
        total = sum(m for _, m, _ in plan)
        if self.runs:
            raise GartenFehler("Es läuft schon eine Zone. Erst stoppen, dann die Gruppe starten")
        first, rest = plan[0], plan[1:]
        await self._begin(first[0], first[1] * 60, src="Gruppe")
        self.queue = [q for q in self.queue if q["zid"] not in zids]
        for z, m, capped in rest:
            self.queue.append({"zid": z["id"], "minutes": m, "capped": capped, "deadline": now + (total + QUEUE_MIN) * 60, "note": "Gruppe", "start_at": 0.0, "src": "Gruppe"})
        return {"zones": [z["id"] for z, _, _ in plan], "minutes": [m for _, m, _ in plan], "total": total}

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

    async def async_extend(self, zid: str, minutes: int = 10) -> dict[str, Any]:
        """Einen laufenden Lauf von Hand verlängern („10 min mehr“ auf der Karte). Die Max-Laufzeit der Zone gilt weiter."""
        z = self._zone(zid)
        r = self.runs.get(zid)
        if r is None:
            raise GartenFehler("Die Zone läuft nicht")
        if r.get("test"):
            raise GartenFehler("Ein Test lässt sich nicht verlängern")
        m = int(minutes)
        if not 1 <= m <= 60:
            raise GartenFehler("Verlängern geht um 1 bis 60 Minuten")
        if (r["until"] - r["start"]) + m * 60 > int(z["max_min"]) * 60 + 1:
            raise GartenFehler(f"Mehr als die Max-Laufzeit von {z['max_min']} Minuten geht nicht")
        r["until"] += m * 60
        if r.get("mono_end") is not None:
            r["mono_end"] += m * 60
        return {"id": zid, "min": m}

    async def async_notaus(self) -> dict[str, Any]:
        """Not-Aus von der Karte: alle offenen Ventile zu, Warteschlange leer, Pumpe aus."""
        self.queue.clear()
        await self._close_all("Not-Aus von Hand")
        return {"closed": True}

    async def async_test(self, zid: str) -> dict[str, Any]:
        z = self._zone(zid)
        react = await self._begin(z, TEST_SECONDS, test=True)
        return {"id": zid, "seconds": TEST_SECONDS, "reaction_s": react}

    async def async_prf(self, cid: Any, state: Any, note: Any = "") -> dict[str, Any]:
        """Prüfliste: Ergebnis eines Schritts merken (ok, Fehler oder wieder offen) mit kurzer Notiz."""
        cid, state = str(cid or ""), str(state or "")
        if cid not in CHECK_IDS:
            raise GartenFehler("Prüfliste: unbekannter Schritt")
        if state not in CHECK_STATES:
            raise GartenFehler("Prüfliste: Ergebnis ist ok, Fehler oder offen")
        if state:
            self.st["check"][cid] = {"s": state, "n": str(note or "")[:200], "t": time.time()}
        else:
            self.st["check"].pop(cid, None)
        self._save()
        return {"id": cid, "s": state}

    async def async_filter(self) -> dict[str, Any]:
        """„Filter gereinigt“: Betriebsstunden seit der Reinigung zurück auf 0."""
        self.st["hours"]["since"] = 0.0
        self.st["hwarned"] = False
        self._save()
        return {"since": 0.0}

    async def async_remind(self) -> dict[str, Any]:
        """Drei Erinnerungen in Modul 15 anlegen (zusammen): Pumpenfilter, Anlage in Betrieb nehmen, Leitungen entleeren."""
        from .const import DOMAIN  # noqa: PLC0415

        wm = (getattr(self.hass, "data", None) or {}).get(DOMAIN, {}).get("wartung")
        if wm is None:
            raise GartenFehler("Modul 15 (Wartung) ist nicht verfügbar")
        if self.st["remind"]:
            raise GartenFehler("Die Erinnerungen sind schon angelegt. Ändern oder löschen kannst du sie in Modul 15")
        today = self._now_local().date()

        def nxt(mo: int, d: int) -> str:
            y = today.year if (mo, d) > (today.month, today.day) else today.year + 1
            return date(y, mo, d).isoformat()

        tasks = [
            {"name": "Garten: Pumpenfilter reinigen", "area": "Garten", "icon": "drop", "unit": "m", "every": 6, "last": today.isoformat(), "note": "Modul 10 meldet sich auch nach den eingestellten Betriebsstunden."},
            {"name": "Garten: Anlage in Betrieb nehmen", "area": "Garten", "icon": "plant", "unit": "y", "every": 1, "first": nxt(4, 15), "note": "Ventile, Pumpe und Leitungen prüfen, Test-Lauf je Zone."},
            {"name": "Garten: Leitungen entleeren", "area": "Garten", "icon": "drop", "unit": "y", "every": 1, "first": nxt(10, 15), "note": "Vor dem ersten Frost: Wasser aus Leitungen, Pumpe und Ventilen lassen."},
        ]
        ids: list[str] = []
        for raw in tasks:
            r = await wm.async_save_task(raw)
            if not r.get("ok"):
                for i in ids:
                    await wm.async_delete(i)
                raise GartenFehler("Modul 15 hat die Erinnerungen nicht angenommen")
            ids.append(str(r["id"]))
        self.st["remind"] = ids
        self._save()
        return {"ids": ids}

    async def async_lab(self, scn: Any) -> dict[str, Any]:
        """Testlabor: Was würde der Zeitplan bei diesem Wetter tun? Schaltet nichts und ändert nichts."""
        if not isinstance(scn, dict):
            raise GartenFehler("Testlabor: Szenario fehlt")
        try:
            cur = lab_cur(scn)
            rain24 = _fnum(scn.get("rain24", 0) or 0, 0, 500, "Regen letzte 24 Stunden", True, 0.0)
            soon = _fnum(scn.get("soon", 0) or 0, 0, 500, "Regen in den nächsten Stunden", True, 0.0)
            soil = None if scn.get("soil") in (None, "") else _fnum(scn["soil"], 0, 100, "Bodenfeuchte", True, 50.0)
        except GartenFehler:
            raise
        wet = bool(scn.get("melder"))
        out = []
        for z in self.st["zones"]:
            m, _c = scheduled_minutes(z, self.st["factor"], self._bedarf_min(z))
            if wet:
                why = "Wassermelder meldet Wasser"
            elif scn.get("pause"):
                why = "Pause"
            else:
                why = self._level_why(z)
                if not why and z.get("kind") != "pool":
                    why = wx_decide(self.st["wx"], z, cur, soon, rain24, soil if z.get("soil") else None)
            out.append({"id": z["id"], "name": z["name"], "go": not why, "why": why, "min": m})
        return {"zones": out, "cur": cur}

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
