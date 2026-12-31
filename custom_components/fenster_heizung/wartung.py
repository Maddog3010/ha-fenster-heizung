"""Modul 15: Wartung & Erinnerungen – eigene Termine mit Abstand, Erledigt-Knopf und Ampel.

Stand v0.2 Build 2 (Konzept „Modul 15 · Wartung & Erinnerungen“, Stand 21.11.2026):
Datenmodell und eigener Speicher, Termine anlegen, bearbeiten, löschen und als erledigt eintragen.
Der nächste Termin rechnet sich aus dem Abstand (Tage, Wochen, Monate oder Jahre) ab der letzten Erledigung.
Betriebsstunden, Zähler, Erinnerungen aufs Handy und Daten aus anderen Modulen folgen ab Build 3.
Dazu kommen (Build 2b) die Garantien der iOS-App „Haus-Akte“: Die App schickt sie per Webhook, hier gibt es Ampel und Erinnerung.
"""
from __future__ import annotations

import calendar
import logging
import re
import secrets
from urllib.parse import quote
from datetime import date, timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .backup import SafeStore
from . import wartung_erinnern as E
from . import wartung_faellig as F
from . import wartung_quellen as Q
from . import wartung_vorschlag as V
from .const import DOMAIN, PANEL_URL
from .melden import empfaenger, senden

_LOGGER = logging.getLogger(__name__)
ACT, MEL_TAG = "SWWA_", "sw_wartung"   # Knöpfe und Kennung der Handy-Meldung

SCHEMA = 2  # Stand des Speichers (1 = nur Kalender-Abstand, 2 = fester Monat, Zähler, Anmeldung beim Fachbetrieb)
MAX_TASKS = 100
MAX_HIST = 50  # Einträge im Verlauf je Termin
MAX_LOG = 100
GRACE_DAYS = 3  # so lange nach dem Fälligkeitstag gilt ein Termin als „fällig“, danach „überfällig“
LEAD_DEF = 7
UNITS = {"d": (1, 3650, "Tag", "Tage"), "w": (1, 520, "Woche", "Wochen"), "m": (1, 120, "Monat", "Monate"), "y": (1, 30, "Jahr", "Jahre")}
ICONS = ("tools", "flame", "fan", "drop", "shield", "heatpump", "boiler", "home", "roof", "plant", "car", "robot", "energy", "sun", "wave", "lamp", "laundry", "pot")
STATES = ("ok", "soon", "due", "over", "new")
_ID = re.compile(r"^[a-z0-9]{4,16}$")
_DAY = re.compile(r"^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")


def _txt(v: Any, n: int) -> str:
    return re.sub(r"\s+", " ", str(v or "")).strip()[:n]


def _int(v: Any, lo: int, hi: int, d: int) -> int:
    try:
        x = int(float(v))
    except (TypeError, ValueError):
        return d
    return max(lo, min(hi, x))


def parse_day(v: Any) -> date | None:
    s = str(v or "")[:10]
    if not _DAY.match(s):
        return None
    try:
        return date.fromisoformat(s)
    except ValueError:
        return None


def _money(v: Any) -> float | None:
    if v in (None, ""):
        return None
    try:
        x = round(float(str(v).replace(",", ".")), 2)
    except (TypeError, ValueError):
        return None
    return x if 0 <= x <= 100_000 else None


def add_interval(d: date, every: int, unit: str) -> date:
    """Datum plus Abstand. Monate und Jahre bleiben am selben Tag, am Monatsende auf den letzten Tag gekürzt (31.01. + 1 Monat = 28./29.02.)."""
    if unit == "d":
        return d + timedelta(days=every)
    if unit == "w":
        return d + timedelta(weeks=every)
    months = every * (12 if unit == "y" else 1)
    m0 = d.month - 1 + months
    y, m = d.year + m0 // 12, m0 % 12 + 1
    return date(y, m, min(d.day, calendar.monthrange(y, m)[1]))


def new_id(taken: set[str]) -> str:
    while True:
        i = secrets.token_hex(4)
        if i not in taken:
            return i


def clean_hist(raw: Any) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for h in raw if isinstance(raw, list) else []:
        if not isinstance(h, dict) or not parse_day(h.get("d")):
            continue
        e: dict[str, Any] = {"d": str(h["d"])[:10]}
        c = _money(h.get("cost"))
        if c is not None:
            e["cost"] = c
        n = _txt(h.get("note"), 200)
        if n:
            e["note"] = n
        if isinstance(h.get("pz"), (int, float)) and not isinstance(h["pz"], bool):  # Zähler vor dem Eintrag
            e["pz"] = h["pz"]
            if parse_day(h.get("pa")):
                e["pa"] = h["pa"]
        if a := F.clean_apt(h.get("apt")):
            e["apt"] = a
        if "prev" in h:  # Stand vor dem Eintrag – für „Rückgängig“
            e["prev"] = str(h["prev"])[:10] if parse_day(h.get("prev")) else ""
        if h.get("pkt"):   # pünktlich erledigt
            e["pkt"] = 1
        if _txt(h.get("who"), 30):   # wer es erledigt hat
            e["who"] = _txt(h["who"], 30)
        out.append(e)
    return out[-MAX_HIST:]


def clean_task(raw: Any, old: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Prüft einen Termin aus der Oberfläche. Ohne Namen kein Termin. Verlauf und Anlagedatum bleiben vom alten Stand."""
    if not isinstance(raw, dict):
        return None
    name = _txt(raw.get("name"), 40)
    if not name:
        return None
    unit = raw.get("unit") if raw.get("unit") in UNITS else "m"
    lo, hi = UNITS[unit][:2]
    raw, old = F.aus_schema1(raw), F.aus_schema1(old or {})
    zae = F.clean_zae(raw.get("zae"), old.get("zae"))
    art = raw.get("art") if raw.get("art") in F.ARTEN else "zeit"
    if art == "zaehler" and zae is None:
        art = "zeit"
    if art == "monat":
        unit, lo, hi = "y", 1, 10
    t = {
        "id": str(old.get("id") or raw.get("id") or ""),
        "name": name,
        "area": _txt(raw.get("area"), 30),
        "icon": raw.get("icon") if raw.get("icon") in ICONS else "tools",
        "art": art,
        "every": _int(raw.get("every"), lo, hi, 12 if unit == "m" else 1),
        "unit": unit,
        "last": str(raw.get("last"))[:10] if parse_day(raw.get("last")) else "",
        "first": str(raw.get("first"))[:10] if parse_day(raw.get("first")) else "",
        "lead": _int(raw.get("lead"), 0, 90, LEAD_DEF),
        **({"mon": _int(raw.get("mon"), 1, 12, 1), "mtag": _int(raw.get("mtag"), 1, 31, 1)} if art == "monat" else {}),
        "note": _txt(raw.get("note"), 200),
        "dev": _txt(raw.get("dev"), 80),   # „Gehört zu“: Name eines Dings in der Haus-Akte
        "pro": bool(raw.get("pro")),  # Fachbetrieb statt selbst
        "off": bool(raw.get("off")),  # pausiert: keine Ampel, zählt nicht mit
        "hist": clean_hist(old.get("hist")) if old else [],
        "created": str(old.get("created") or raw.get("created") or "")[:10],
        **({"zae": zae} if zae else {}),
    }
    if t["pro"] and (apt := F.clean_apt(old.get("apt"))):   # die Anmeldung läuft über async_anmelden, nicht über den Editor
        t["apt"] = apt
    if rem := E.clean_rem(old.get("rem")):
        t["rem"] = rem
    return t


def due_of(t: dict[str, Any]) -> date | None:
    """Nächster Termin nach dem Kalender. Ohne letzte Erledigung das erste Datum, ohne beides noch offen („new“)."""
    if t.get("art") == "zaehler":
        return None
    if t.get("art") == "monat":
        return F.fester(t)
    last = parse_day(t.get("last"))
    if last:
        return add_interval(last, int(t.get("every") or 1), str(t.get("unit") or "m"))
    return parse_day(t.get("first"))


def _ampel(days: int, lead: int) -> str:
    return "ok" if days > lead else "soon" if days > 0 else "due" if days > -GRACE_DAYS else "over"


def status(t: dict[str, Any], today: date, zahl: float | None = None) -> dict[str, Any]:
    """Ampel eines Termins: ok (grün), soon (in der Vorwarnzeit), due (ab Fälligkeit, GRACE_DAYS lang), over (danach).

    Dazu bei einem Zähler `zahl` (seit der letzten Erledigung), `voll` (Ziel erreicht) und `gesch` (Datum aus der Nutzung geschätzt),
    beim Fachbetrieb `apt` (das Datum ist der vereinbarte Termin)."""
    due, n = due_of(t), F.gezaehlt(t, zahl)
    x: dict[str, Any] = {} if n is None else {"zahl": n}
    if t.get("off"):
        return {"st": "off", "due": due.isoformat() if due else "", "days": None}
    apt = parse_day((t.get("apt") or {}).get("d"))
    if apt is not None:
        days = (apt - today).days
        return {"st": "ok" if days > F.APT_BALD else "soon" if days >= 0 else _ampel(days, 0), "due": apt.isoformat(), "days": days, "apt": True, **x}
    if n is not None and n >= t["zae"]["ziel"] and (due is None or due >= today):   # was zuerst kommt: Datum oder Zähler
        return {"st": "due", "due": today.isoformat(), "days": 0, "voll": True, **x}
    est = F.prognose(t, n, today)
    if est is not None and (due is None or est < due):
        due, x["gesch"] = est, True
    if due is None:
        return {"st": "ok" if t.get("art") == "zaehler" else "new", "due": "", "days": None, **x}
    days = (due - today).days
    return {"st": _ampel(days, int(t.get("lead") if t.get("lead") is not None else LEAD_DEF)), "due": due.isoformat(), "days": days, **x}


def summary(tasks: list[Any], today: date, zahlen: dict[str, float] | None = None) -> dict[str, Any]:
    """Zählung der Ampel. `tasks`: Termine oder schon berechnete Paare (Termin, Ampel)."""
    n = {k: 0 for k in (*STATES, "off")}
    nxt: dict[str, Any] | None = None
    year, cost = str(today.year), 0.0
    done_year = 0
    for x in tasks:
        t, s = x if isinstance(x, tuple) else (x, status(x, today, (zahlen or {}).get(F.schluessel(x))))
        n[s["st"]] += 1
        if s["days"] is not None and (nxt is None or s["days"] < nxt["days"]):
            nxt = {"id": t["id"], "name": t["name"], **s}
        for h in t.get("hist") or []:
            if str(h.get("d", "")).startswith(year):
                done_year += 1
                cost += float(h.get("cost") or 0)
    return {**n, "total": len(tasks), "next": nxt, "done_year": done_year, "cost_year": round(cost, 2)}


# ---- Garantien aus der iOS-App „Haus-Akte“ (nur lesen; Ampel und Erinnerung wie bei den eigenen Terminen)
GAR_MAX = 300
GAR_LEADS = (7, 14, 30, 60, 90)
GAR_LEAD_DEF = 30
GAR_DUE_DAYS = 7  # ab so vielen Tagen vor dem Ende gilt eine Garantie als „fällig“ (rot)
GAR_STATES = ("ok", "soon", "due", "over")


# Geräte aus der Haus-Akte (ab App 0.16, Feld „Gehört zu“). Die Kennungen sind mit der App abgestimmt und nie umzubenennen.
DEV_KINDS = ("rauchmelder", "solar", "speicher", "waermepumpe", "wallbox", "sonstiges")
DEV_MAX = 100
MELDER_LIFE = 10          # Jahre, Herstellerangabe für Rauchmelder
MELDER_WARN_YEARS = 9     # erste Erinnerung
DEV_KIND_DE = {"rauchmelder": "Rauchmelder", "solar": "Solar", "speicher": "Speicher", "waermepumpe": "Wärmepumpe", "wallbox": "Wallbox", "sonstiges": "Sonstiges"}


class GarError(ValueError):
    """Die Nachricht ist nicht von der Haus-Akte oder kaputt. Der Text darf der App angezeigt werden."""


def gar_pruefen(daten: Any) -> dict[str, Any]:
    """Prüft die Nutzlast der App (Version 1) und gibt eine bereinigte Fassung zurück. Einträge ohne Enddatum fallen weg."""
    if not isinstance(daten, dict) or daten.get("app") != "haus-akte":
        raise GarError("Das ist keine Nachricht der Haus-Akte.")
    ver = daten.get("version")
    if not isinstance(ver, int) or isinstance(ver, bool):
        raise GarError("Die Version fehlt.")
    if ver > 1:
        raise GarError("Die App ist neuer als Strom & Wärme. Bitte die Integration aktualisieren.")
    roh = daten.get("garantien")
    if not isinstance(roh, list):
        raise GarError("Die Liste der Garantien fehlt.")
    items: list[dict[str, Any]] = []
    for e in roh[:GAR_MAX]:
        if not isinstance(e, dict):
            continue
        end = parse_day(e.get("ende"))
        if end is None:
            continue
        mon = e.get("monate")
        items.append({"name": _txt(e.get("name"), 80) or "Ding", "room": _txt(e.get("raum"), 80), "end": end.isoformat(),
                      "months": mon if isinstance(mon, int) and not isinstance(mon, bool) and 0 < mon < 600 else 0})
    items.sort(key=lambda g: (g["end"], g["name"].lower()))
    n = daten.get("dinge_gesamt")
    return {"items": items, "total": n if isinstance(n, int) and not isinstance(n, bool) and n >= 0 else len(items), "devs": dev_pruefen(daten.get("geraete"))}


def dev_pruefen(roh: Any) -> list[dict[str, Any]]:
    """Geräte der Haus-Akte (optional, nur ab App 0.16). Unbekannte Zuordnungen fallen weg, fehlerhafte Einträge ebenso."""
    out: list[dict[str, Any]] = []
    if not isinstance(roh, list):
        return out
    for e in roh[:DEV_MAX]:
        if not isinstance(e, dict) or e.get("zuordnung") not in DEV_KINDS:
            continue
        end, buy = parse_day(e.get("ende")), parse_day(e.get("kauf"))
        mon = e.get("monate")
        out.append({"name": _txt(e.get("name"), 80) or "Ding", "room": _txt(e.get("raum"), 80), "kind": e["zuordnung"], "cat": _txt(e.get("kategorie"), 30),
                    "brand": _txt(e.get("marke"), 60), "model": _txt(e.get("modell"), 60), "serial": _txt(e.get("seriennummer"), 60),
                    "buy": buy.isoformat() if buy else "", "end": end.isoformat() if end else "",
                    "months": mon if isinstance(mon, int) and not isinstance(mon, bool) and 0 < mon < 600 else 0})
    out.sort(key=lambda d: (d["kind"], d["name"].lower()))
    return out


def dev_laden(roh: Any) -> list[dict[str, Any]]:
    """Gespeicherte Geräte wieder einlesen (gleiche Felder wie nach `dev_pruefen`, aber aus dem eigenen Speicher)."""
    if not isinstance(roh, list):
        return []
    app = [{"name": e.get("name"), "raum": e.get("room"), "zuordnung": e.get("kind"), "kategorie": e.get("cat"), "marke": e.get("brand"),
            "modell": e.get("model"), "seriennummer": e.get("serial"), "kauf": e.get("buy"), "ende": e.get("end"), "monate": e.get("months")}
           for e in roh if isinstance(e, dict)]
    return dev_pruefen(app)


GAR_QUELLEN_MAX = 6


def gar_quelle(daten: Any) -> tuple[str, str]:
    """Welche App meldet? Die Android-App nennt `quelle` und `geraet`. Die iOS-App nennt nichts, sie ist „ios“ (iPhone und iPad zusammen, das Sendegerät wählt sie selbst)."""
    q = daten.get("quelle") if isinstance(daten, dict) else None
    if isinstance(q, str) and re.fullmatch(r"android-[a-z0-9]{4,16}", q):
        return q, _txt(daten.get("geraet"), 40) or "Android-Gerät"
    return "ios", "iPhone und iPad"


def gar_vereinen(src: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Meldungen aller Apps zusammenführen. Dasselbe Ding aus zwei Apps zählt einmal; namenlose („Ding“) bleiben getrennt."""
    items: list[dict[str, Any]] = []
    devs: list[dict[str, Any]] = []
    doppelt = 0
    for q in sorted(src, key=lambda k: src[k]["at"], reverse=True):  # die jüngste Meldung gewinnt
        for ziel, neu, key in ((items, src[q]["items"], lambda x: (x["name"].lower(), x["end"])), (devs, src[q]["devs"], lambda x: (x["kind"], x["name"].lower(), x["buy"]))):
            da = {key(x) for x in ziel if x["name"] != "Ding"}
            frisch = [x for x in neu if key(x) not in da]
            doppelt += (len(neu) - len(frisch)) if ziel is items else 0
            ziel.extend(frisch)
    items.sort(key=lambda g: (g["end"], g["name"].lower()))
    devs.sort(key=lambda d: (d["kind"], d["name"].lower()))
    return {"items": items, "devs": devs, "total": max(len(items), sum(s["total"] for s in src.values()) - doppelt), "at": max((s["at"] for s in src.values()), default="")}


LINK_SCHEMA = "hausakte"  # Links, die die Haus-Akte öffnet (App ab 0.17)


def haus_link(ziel: str, ding: str = "", titel: str = "") -> str:
    """Link für die App: ding (Name) oder beleg (Beleg-Scan, Ding und Titel freiwillig). Leer, wenn der Name nichts sagt."""
    def q(t: str) -> str:
        return quote(t.strip()[:120], safe="")
    if ziel == "ding":
        return f"{LINK_SCHEMA}://ding?name={q(ding)}" if ding.strip() and ding.strip() != "Ding" else ""
    teile = [f"ding={q(ding)}" if ding.strip() and ding.strip() != "Ding" else "", f"titel={q(titel)}" if titel.strip() else ""]
    teile = [t for t in teile if t]
    return f"{LINK_SCHEMA}://beleg/neu" + ("?" + "&".join(teile) if teile else "")


SCHADEN_ARTEN = {"storm": ("sturm", "Sturm"), "hail": ("hagel", "Hagel"), "rain": ("starkregen", "Starkregen"), "thunder": ("sonstiges", "Gewitter")}
SCHADEN_GAP_S = 6 * 3600  # je Warnart höchstens alle 6 Stunden


def schaden_link(ereignis: str) -> str:
    """Link, der in der Haus-Akte einen neuen Schadenfall öffnet (App ab 0.18)."""
    return f"{LINK_SCHEMA}://schadenfall/neu?ereignis={quote(ereignis.strip()[:30], safe='')}"


def dev_zu_name(name: str, devs: list[dict[str, Any]]) -> str:
    """Welches Gerät der Haus-Akte passt zu diesem Namen (zum Beispiel ein Wartungstermin)? Nur bei genau einem Treffer, sonst leer."""
    n = name.strip().lower()
    if not n:
        return ""
    treffer = [d["name"] for d in devs if d["name"].lower() == n] or [d["name"] for d in devs if d["name"].lower() in n or n in d["name"].lower()]
    return treffer[0] if len(treffer) == 1 else ""


def add_years(d: date, n: int) -> date:
    try:
        return d.replace(year=d.year + n)
    except ValueError:  # 29. Februar
        return d.replace(year=d.year + n, day=28)


def dev_age(buy: str, today: date) -> dict[str, int] | None:
    """Alter seit dem Kauf in ganzen Jahren und Monaten. None ohne Kaufdatum oder bei einem Datum in der Zukunft."""
    d = parse_day(buy)
    if d is None or d > today:
        return None
    months = (today.year - d.year) * 12 + today.month - d.month - (1 if today.day < d.day else 0)
    return {"y": months // 12, "m": months % 12}


def melder_state(buy: str, today: date) -> str:
    """Rauchmelder: ok (unter 9 Jahren), soon (ab 9 Jahren), over (ab 10 Jahren). Ohne Kaufdatum leer."""
    a = dev_age(buy, today)
    if a is None:
        return ""
    return "over" if a["y"] >= MELDER_LIFE else "soon" if a["y"] >= MELDER_WARN_YEARS else "ok"


def melder_to_notify(devs: list[dict[str, Any]], today: date, done: set[str]) -> tuple[list[tuple[dict[str, Any], str]], set[str]]:
    """Welche Rauchmelder sollen jetzt gemeldet werden? Stufe 9 ab dem 9. Jahr, Stufe 10 einen Monat vor dem 10. Jahr. Jede Stufe nur einmal."""
    new: list[tuple[dict[str, Any], str]] = []
    keep: set[str] = set(done)
    for d in devs:
        if d["kind"] != "rauchmelder" or not d["buy"]:
            continue
        buy = date.fromisoformat(d["buy"])
        stufen = (("9", add_years(buy, MELDER_WARN_YEARS)), ("10", add_years(buy, MELDER_LIFE) - timedelta(days=30)))
        for st, ab in stufen:
            k = f"{d['name']}|{d['buy']}|{st}"
            if today >= ab and k not in keep:
                new.append((d, st))
                keep.add(k)
    return new, keep


def melder_message(items: list[tuple[dict[str, Any], str]], today: date) -> tuple[str, str]:
    def zeile(d: dict[str, Any], st: str) -> str:
        a = dev_age(d["buy"], today) or {"y": 0, "m": 0}
        ort = f" ({d['room']})" if d["room"] else ""
        typ = " ".join(x for x in (d["brand"], d["model"]) if x)
        rest = f" Typ: {typ}." if typ else ""
        if a["y"] >= MELDER_LIFE:
            return f"{d['name']}{ort} ist {a['y']} Jahre alt. Rauchmelder halten rund {MELDER_LIFE} Jahre, jetzt austauschen.{rest}"
        return f"{d['name']}{ort} ist {a['y']} Jahre alt. Rauchmelder halten rund {MELDER_LIFE} Jahre, den Austausch einplanen.{rest}"
    if len(items) == 1:
        return "Rauchmelder wird alt", zeile(*items[0])
    zeilen = [zeile(d, st) for d, st in items[:5]]
    if len(items) > 5:
        zeilen.append(f"und {len(items) - 5} weitere")
    return f"{len(items)} Rauchmelder werden alt", "\n".join(zeilen)


def gar_status(g: dict[str, Any], today: date, lead: int = GAR_LEAD_DEF) -> dict[str, Any]:
    """Ampel einer Garantie: ok, soon (im Vorlauf), due (letzte Woche), over (abgelaufen)."""
    days = (date.fromisoformat(g["end"]) - today).days
    st = "over" if days < 0 else "due" if days <= GAR_DUE_DAYS else "soon" if days <= lead else "ok"
    return {"st": st, "days": days}


def gar_key(g: dict[str, Any]) -> str:
    return f"{g['name']}|{g['end']}"


def gar_summary(items: list[dict[str, Any]], today: date, lead: int = GAR_LEAD_DEF) -> dict[str, Any]:
    n = {k: 0 for k in GAR_STATES}
    nxt = None
    for g in items:
        s = gar_status(g, today, lead)
        n[s["st"]] += 1
        if s["days"] >= 0 and nxt is None:  # Liste ist nach Ende sortiert
            nxt = {"name": g["name"], "room": g["room"], "end": g["end"], **s}
    return {**n, "total": len(items), "next": nxt}


def gar_to_notify(items: list[dict[str, Any]], today: date, lead: int, done: set[str]) -> tuple[list[dict[str, Any]], set[str]]:
    """Welche Garantien sollen jetzt gemeldet werden? Jede nur einmal. Wer aus dem Vorlauf fällt, darf später wieder melden."""
    window = {gar_key(g): g for g in items if 0 <= (date.fromisoformat(g["end"]) - today).days <= lead}
    new = sorted((g for k, g in window.items() if k not in done), key=lambda g: g["end"])
    return new, {k for k in done if k in window} | {gar_key(g) for g in new}


def gar_message(items: list[dict[str, Any]], today: date) -> tuple[str, str]:
    def wann(g: dict[str, Any]) -> str:
        t = (date.fromisoformat(g["end"]) - today).days
        return "heute" if t == 0 else "morgen" if t == 1 else f"in {t} Tagen"

    def de(g: dict[str, Any]) -> str:
        d = date.fromisoformat(g["end"])
        return f"{d.day:02d}.{d.month:02d}.{d.year}"

    if len(items) == 1:
        g = items[0]
        ort = f" ({g['room']})" if g["room"] else ""
        return "Garantie endet bald", f"{g['name']}{ort}: Die Garantie endet {wann(g)}, am {de(g)}. Jetzt Mängel prüfen."
    zeilen = [f"{g['name']}: {de(g)} ({wann(g)})" for g in items[:6]]
    if len(items) > 6:
        zeilen.append(f"und {len(items) - 6} weitere")
    return f"{len(items)} Garantien enden bald", "\n".join(zeilen)



class WartungManager:
    SCHEMA = SCHEMA  # für die Diagnose

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_wartung")
        self.tasks: list[dict[str, Any]] = []
        self.log: list[dict[str, str]] = []
        # Garantien aus der Haus-Akte (leer und aus, bis ein Administrator die Verbindung einschaltet)
        self.gar: dict[str, Any] = {"hook": "", "items": [], "total": 0, "at": "", "lead": GAR_LEAD_DEF, "notify": "", "done": [], "devs": [], "mdone": [], "src": {}}
        self.fremd: dict[str, dict[str, Any]] = {}   # W4: was Modul 15 zu Terminen anderer Module behält
        self.vor: dict[str, Any] = V.clean(None)   # W5: Vorschläge, Wetterlage und was ausgeblendet ist
        self.puenkt = 0   # pünktlich erledigte Termine, für die Erfolge
        self.q_aus: list[str] = []   # Module, deren Termine hier nicht erscheinen sollen
        self.mel: dict[str, Any] = E.clean_mel(None)   # Erinnerungen an die eigenen Termine (W1)
        self._unsub: list[Any] = []
        self._unsub_mel: list[Any] = []
        self._schaden_ts: dict[str, float] = {}

    # ---- Start/Stop
    async def async_start(self) -> None:
        self._kern_anmelden()
        self._mel_start()
        d = await self._store.async_load()
        if not isinstance(d, dict):
            return
        seen: set[str] = set()
        for raw in d.get("tasks") if isinstance(d.get("tasks"), list) else []:
            t = clean_task(raw, raw if isinstance(raw, dict) else None)
            if not t or len(self.tasks) >= MAX_TASKS:
                continue
            if not _ID.match(t["id"]) or t["id"] in seen:
                t["id"] = new_id(seen)
            seen.add(t["id"])
            self.tasks.append(t)
        self.log = [x for x in (d.get("log") or []) if isinstance(x, dict) and "t" in x and "x" in x][:MAX_LOG]
        self.mel = E.clean_mel(d.get("mel"))
        self.fremd = Q.clean_fremd(d.get("fremd"), clean_hist, E.clean_rem)
        self.vor = V.clean(d.get("vor"))
        self.puenkt = _int(d.get("puenkt"), 0, 100000, 0)
        self.q_aus = [x for x in d.get("q_aus") or [] if x in Q.MODULE]
        g = d.get("gar")
        if isinstance(g, dict):
            hook = str(g.get("hook") or "")
            items = [x for x in g.get("items") or [] if isinstance(x, dict) and parse_day(x.get("end")) and x.get("name")][:GAR_MAX]
            lead = g.get("lead")
            self.gar = {"hook": hook if re.match(r"^[A-Za-z0-9_\-]{8,80}$", hook) else "", "items": items, "total": _int(g.get("total"), 0, 1000000, len(items)),
                        "at": _txt(g.get("at"), 40), "lead": lead if lead in GAR_LEADS else GAR_LEAD_DEF, "notify": _txt(g.get("notify"), 80) if re.match(r"^notify\.[a-z0-9_]+$", str(g.get("notify") or "")) else "",
                        "done": [str(k)[:120] for k in g.get("done") or [] if isinstance(k, str)][:GAR_MAX],
                        "devs": dev_laden(g.get("devs")), "mdone": [str(k)[:140] for k in g.get("mdone") or [] if isinstance(k, str)][:DEV_MAX * 2]}
            self.gar["src"] = self._gar_src_laden(g.get("src"))
        if self.hass is not None and self.gar["hook"]:
            self._gar_hook_on()
        if int(d.get("v") or 0) > SCHEMA:
            _LOGGER.warning("Modul 15: Speicher stammt aus einer neueren Version (Schema %s), gelesen wird nur, was Build 2 kennt", d.get("v"))

    def async_stop(self) -> None:
        for u in self._unsub:
            u()
        self._unsub.clear()
        for u in self._unsub_mel:
            u()
        self._unsub_mel.clear()
        if self.hass is not None and self.gar.get("hook"):
            self._gar_hook_off()
        try:
            kern = self.hass.data.get(DOMAIN, {}).get("kern")
            if kern is not None:
                kern.register.zurueckziehen("wartung")
        except Exception:  # noqa: BLE001 - Aufräumen darf nie stören
            _LOGGER.debug("Wartung: Kern-Abmeldung fehlgeschlagen", exc_info=True)

    # ---- Kern (nur in der next-Version vorhanden): Wartung bietet seine Daten an (nur lesend)
    def _kern_anmelden(self) -> None:
        """Neuaufbau P3e: Die Wartungstermine für andere Module anbieten. Nur mit Sponsor Max in next; ohne Kern (beta) geschieht nichts."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern") if self.hass is not None else None
        if kern is None:
            return
        try:
            r, bed = kern.register, kern.next_erlaubt
            r.anbieten("wartung.termine", "wartung", self.kern_termine, bedingung=bed)
            r.anbieten("wartung.zusammenfassung", "wartung", self.kern_zusammenfassung, bedingung=bed)
            r.anbieten("raum.karte", "wartung", self.raum_karte, rang=10)   # next2 N9, Regel R14
        except Exception:  # noqa: BLE001 - der Kern darf das Modul nie stören
            _LOGGER.debug("Wartung: Kern-Anmeldung fehlgeschlagen", exc_info=True)

    # ---- Schritt W4: Termine anderer Module
    def _quellen(self) -> list[dict[str, Any]]:
        """Alle Module, die Termine liefern, in fester Reihenfolge."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern") if self.hass is not None else None
        L = kern.register.alle("wartung.quelle") if kern is not None else []
        L = [x for x in L if isinstance(x, dict) and x.get("modul") in Q.MODULE and isinstance(x.get("termine"), list)]
        return sorted(L, key=lambda x: list(Q.MODULE).index(x["modul"]))

    def _fremde(self, quellen: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
        out = []
        for q in self._quellen() if quellen is None else quellen:
            if q["modul"] in self.q_aus:
                continue
            for x in q["termine"][: Q.MAX_FREMD]:
                if t := Q.termin(q["modul"], str(q.get("name") or Q.MODULE[q["modul"]]), x, self.fremd.get(f"{q['modul']}:{x.get('id')}") or {}, ICONS):
                    out.append(t)
        return out

    def _alle(self, Z: dict[str, float] | None = None, quellen: list[dict[str, Any]] | None = None) -> list[tuple[dict[str, Any], dict[str, Any]]]:
        """Eigene und fremde Termine mit ihrer Ampel."""
        today, Z = self._today(), self._zahlen() if Z is None else Z
        L = [(t, status(t, today, Z.get(F.schluessel(t)))) for t in self.tasks]
        for t in self._fremde(quellen):
            due, gesch = parse_day(t.pop("_due")), t.pop("_gesch")
            if due is None:
                s: dict[str, Any] = {"st": "ok", "due": "", "days": None}
            else:
                n = (due - today).days
                s = {"st": _ampel(n, t["lead"]), "due": due.isoformat(), "days": n, **({"gesch": True} if gesch else {})}
            L.append((t, s))
        return L

    def kosten_termine(self) -> list[dict[str, Any]]:
        """Für das Energiebuch: eigene Termine und die Kosten, die hier zu Terminen anderer Module stehen."""
        return [*self.tasks, *({"name": v["name"] or "Wartung", "hist": v["hist"]} for v in self.fremd.values() if v["hist"])]

    def _merk(self, t: dict[str, Any]) -> dict[str, Any]:
        """Der Merker zu einem fremden Termin (wird bei Bedarf angelegt)."""
        e = self.fremd.setdefault(t["id"], {"name": t["name"], "hist": []})
        e["name"] = t["name"]
        return e

    async def _fremd_done(self, tid: str, cost: Any, note: str, who: str, sicher: bool) -> dict[str, Any]:
        t = next(({**t, "_st": s["st"]} for t, s in self._alle() if t["id"] == tid), None)
        q = next((q for q in self._quellen() if q["modul"] == tid.split(":")[0]), None)
        if t is None or q is None or t["q"]["akt"] == "oeffnen" or not callable(q.get("fertig")):
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        try:
            z = await Q.rufe(q["fertig"], tid.split(":", 1)[1], sicher)
        except Exception:  # noqa: BLE001 - die Quelle hat nicht angenommen: hier dann auch nichts abhaken
            _LOGGER.warning("Modul 15: „%s“ konnte in %s nicht abgehakt werden", t["name"], q["name"], exc_info=True)
            return {"ok": False, "err": "quelle", **(await self.snapshot())}
        if t["_st"] in ("soon", "due"):
            self.puenkt += 1
        e, heute, c = self._merk(t), self._today().isoformat(), _money(cost)
        h = {"d": heute, **({"cost": c} if c is not None else {}), **({"note": _txt(note, 200)} if _txt(note, 200) else {}), **({"who": _txt(who, 30)} if _txt(who, 30) else {})}
        e["hist"] = [*(x for x in e["hist"] if x["d"] != heute), h][-MAX_HIST:]
        e.pop("rem", None)
        e.pop("rueck", None)
        if z is not None:
            e["rueck"] = {"d": heute, "z": z, "p": int(t["_st"] in ("soon", "due"))}
        self._fertig(t, h)
        return {"ok": True, **(await self.snapshot())}

    async def _fremd_undo(self, tid: str) -> dict[str, Any]:
        e = self.fremd.get(tid) or {}
        q = next((q for q in self._quellen() if q["modul"] == tid.split(":")[0]), None)
        r = e.get("rueck")
        if not r or r["d"] != self._today().isoformat() or q is None or not callable(q.get("zurueck")):
            return {"ok": False, "err": "nothing", **(await self.snapshot())}
        await Q.rufe(q["zurueck"], tid.split(":", 1)[1], r["z"])
        self.puenkt = max(0, self.puenkt - int(r.get("p") or 0))
        e.pop("rueck")
        e["hist"] = [h for h in e["hist"] if h["d"] != r["d"]]
        self._add(f"Rückgängig: {e['name']}")
        self._save()
        return {"ok": True, **(await self.snapshot())}

    def _fertig(self, t: dict[str, Any], e: dict[str, Any]) -> None:
        """Nach jedem „Erledigt“: Protokoll, Speicher und Ereignis für eigene Automationen."""
        self._add(f"Erledigt: {t['name']}" + (f" ({e['who']})" if e.get("who") else ""))
        self._save()
        if self.hass is not None and getattr(self.hass, "bus", None) is not None:
            self.hass.bus.async_fire(f"{DOMAIN}_wartung_erledigt", {"id": t["id"], "name": t["name"], "datum": e["d"], "wer": e.get("who", ""), "modul": (t.get("q") or {}).get("m", "wa")})

    # ---- Schritt W5: Vorschläge, Kalender, Sensor
    def _ha_neu(self) -> None:
        if self.hass is None:
            return
        try:
            from homeassistant.helpers.dispatcher import async_dispatcher_send  # noqa: PLC0415

            async_dispatcher_send(self.hass, f"{DOMAIN}_wartung")
        except Exception:  # noqa: BLE001 - ohne Home Assistant (Tests)
            _LOGGER.debug("Modul 15: Sensor und Kalender nicht aktualisiert", exc_info=True)

    def _wetter_lesen(self) -> None:
        if V.merken(self.vor, V.wetter(self._frage("wetter.vorhersage", 72)), self._today()):
            self._save(60)

    def _modul(self, mid: str) -> bool:
        wm = (getattr(self.hass, "data", None) or {}).get(DOMAIN, {}).get("wasser")
        return bool(((getattr(wm, "modules", None) or {}).get("on") or {}).get(mid))

    def vorschlaege(self, quellen: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
        if self.hass is None:
            return []
        akte = bool(self.gar["hook"]) and self._max()
        st = self.vor["sturm"]
        dauer = {g["id"]: g.get("dauer") for g in self._frage("geraete.zaehler") or []}
        lage = {"autos": self._frage("auto.km") or [], "auto": self._modul("ev"), "geraete": [{**g, "dauer": dauer.get(g["id"])} for g in self._frage("geraete.uebersicht") or []], "legio": (self._frage("warmwasser.status") or {}).get("legionellen_zuletzt"),
                "heizung": self._modul("fh"), "quellen": {q["modul"] for q in (self._quellen() if quellen is None else quellen) if q["modul"] not in self.q_aus and q["termine"]},
                "schaden": schaden_link(SCHADEN_ARTEN[st["art"]][0]) if akte and st.get("art") in SCHADEN_ARTEN else ""}
        return V.vorschlaege(self.tasks, self.vor, self._today(), lage)

    async def async_vorschlag(self, k: str, was: str) -> dict[str, Any]:
        x = next((x for x in self.vorschlaege() if x["k"] == k), None)
        if x is None or not V.abhaken(self.vor, k, was, self._today()):
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        self._add(f"{'Erledigt' if was == 'fertig' else 'Vorschlag ausgeblendet'}: {x['t']}")
        self._save()
        return {"ok": True, **(await self.snapshot())}

    def finde(self, text: str) -> str:
        """Termin nach Kennung oder genauem Namen; leer, wenn es keinen oder mehrere gibt."""
        L = [t for t, _s in self._alle()]
        if any(t["id"] == text for t in L):
            return text
        T = [t["id"] for t in L if t["name"].casefold() == text.strip().casefold()]
        return T[0] if len(T) == 1 else ""

    def ha_stand(self) -> dict[str, Any]:
        """Für den Sensor: Zahl und Namen der fälligen Wartungen, dazu der nächste Termin."""
        L = self._alle()
        F_ = sorted(((t, s) for t, s in L if s["st"] in ("due", "over")), key=lambda x: x[1]["days"])
        nx = min(((t, s) for t, s in L if s["days"] is not None and s["days"] > 0), key=lambda x: x[1]["days"], default=None)
        return {"faellig": len(F_), "ueberfaellig": sum(1 for _t, s in F_ if s["st"] == "over"), "termine": [t["name"] for t, _s in F_][:20], "naechster": nx[0]["name"] if nx else None, "naechster_am": nx[1]["due"] if nx else None}

    def kalender(self, von: date | None, bis: date | None) -> list[dict[str, Any]]:
        """Termine als ganze Tage. Überfälliges steht auf heute. Ohne Zeitraum nur der nächste Eintrag je Termin; feste Abstände wiederholen sich."""
        heute, out = self._today(), []
        for t, s in self._alle():
            if s["days"] is None:
                continue
            d, fest = max(date.fromisoformat(s["due"]), heute), t.get("art") in ("zeit", "monat") and not s.get("gesch")
            text = "\n".join(x for x in ("überfällig" if s["days"] < 0 else "Datum geschätzt" if s.get("gesch") else "", (t.get("apt") or {}).get("z", ""), t.get("sub", ""), t.get("note", "")) if x)
            for n in range(60):
                if bis is not None and d >= bis:
                    break
                if von is None or d >= von:
                    out.append({"id": t["id"], "name": t["name"], "d": d.isoformat(), "text": text if not n else t.get("note", ""), "ort": t.get("area", "")})
                if bis is None or not fest:
                    break
                d = add_interval(d if n or s["days"] >= 0 else heute, int(t["every"]), str(t["unit"]))
        return sorted(out, key=lambda x: (x["d"], x["name"]))

    async def async_quelle(self, modul: str, an: bool) -> dict[str, Any]:
        """Termine eines Moduls hier zeigen oder nicht (nur Administratoren)."""
        if modul in Q.MODULE:
            self.q_aus = [x for x in self.q_aus if x != modul] + ([] if an else [modul])
            self._save()
        return {"ok": True, **(await self.snapshot())}

    def kern_termine(self, nur_faellig: bool = False) -> list[dict[str, Any]] | None:
        """Wartungstermine (ohne ausgeschaltete): [{"id", "name", "ampel", "faellig", "tage"}] nach Fälligkeit; nur_faellig zeigt nur soon, due und over; None, wenn es keine gibt."""
        out = []
        for t, s in self._alle():
            if s["days"] is None or (nur_faellig and s["st"] == "ok"):
                continue
            out.append({"id": t["id"], "name": t["name"], "ampel": s["st"], "faellig": s["due"], "tage": s["days"]})
        out.sort(key=lambda x: x["tage"])
        return out or None

    def raum_karte(self, raum: dict[str, Any], _ents: list[str]) -> dict[str, Any] | None:
        """Karte „Wartung“ auf der Raum-Seite: Termine, deren Raum so heißt."""
        z = []
        for t, s in self._alle():
            if s["days"] is None or t["area"].strip().lower() != raum["name"].lower():
                continue
            n = s["days"]
            z.append({"s": "wrench", "t": t["name"], "u": "überfällig" if n < 0 else "heute fällig" if n == 0 else f"in {n} {'Tag' if n == 1 else 'Tagen'}", "w": "", "art": {"over": "schlecht", "due": "warnung", "soon": "warnung"}.get(s["st"], "")})
        return {"modul": "wa", "titel": "Wartung", "symbol": "wrench", "zeilen": z} if z else None

    def kern_zusammenfassung(self) -> dict[str, Any] | None:
        """Zählung der Ampel (ok, soon, due, over, off, new), Anzahl, nächster Termin und Erledigungen im Jahr; None ohne Termine."""
        L = self._alle()
        return summary(L, self._today()) if L else None

    def _frage(self, name: str, *args: Any) -> Any:
        kern = self.hass.data.get(DOMAIN, {}).get("kern") if self.hass is not None else None
        a = kern.register.frage(name, *args) if kern is not None else None
        return a.wert if a is not None and a.ok and a.wert else None

    def _zaehler(self) -> list[dict[str, Any]]:
        """Alles, was sich zählen lässt: Geräte aus Modul 4, Autos aus Modul 8, Rollläden aus Modul 6."""
        out: list[dict[str, Any]] = []
        for g in self._frage("geraete.zaehler") or []:
            if not g.get("dauer"):     # ein Kühlschrank hat keine Läufe
                out.append({"typ": "laeufe", "id": g["id"], "name": g["name"], "n": g["laeufe"]})
            out.append({"typ": "stunden", "id": g["id"], "name": g["name"], "n": g["stunden"]})
        out += [{"typ": "km", "id": a["id"], "name": a["name"], "n": a["km"]} for a in self._frage("auto.km") or []]
        return out + [{"typ": "fahrten", "id": x["e"], "name": x["name"], "n": x["n"]} for x in self._frage("beschattung.fahrten") or []]

    def _zahlen(self) -> dict[str, float]:
        if not any(t.get("zae") for t in self.tasks):
            return {}
        out = {f"{x['typ']}:{x['id']}": x["n"] for x in self._zaehler()}
        for t in self.tasks:
            z = t.get("zae") or {}
            if str(z.get("id") or "").startswith("sensor.") and self.hass is not None:
                s = self.hass.states.get(z["id"])
                v = F._zahl(getattr(s, "state", None))  # noqa: SLF001
                if v is not None:
                    e = str((getattr(s, "attributes", None) or {}).get("unit_of_measurement") or "h")
                    out[f"stunden:{z['id']}"] = round(v / {"min": 60, "s": 3600}.get(e, 1) * (24 if e == "d" else 1), 2)
        return out

    def _lesen(self) -> dict[str, float]:
        """Zählerstände lesen und am Termin merken, damit ein Ausfall oder Neubeginn der Quelle nichts verliert."""
        Z = self._zahlen()
        neu = False
        for t in self.tasks:
            if (z := t.get("zae")) and (v := Z.get(F.schluessel(t))) is not None and v != z["zu"]:
                F.lesen(z, v)
                neu = True
        if neu:
            self._save(600)
        return Z

    def _neu_zaehlen(self, t: dict[str, Any], schon: float | None, ab: date) -> None:
        """Zählung ab jetzt beginnen, auf Wunsch mit einem schon gezählten Anteil."""
        z = t["zae"]
        v = self._zahlen().get(F.schluessel(t))
        z.update(zu=v, stand=None if v is None else round(v - (schon or 0), 2), ab=ab.isoformat())

    def _save(self, warten: float = 2) -> None:
        self._store.async_delay_save(lambda: {"v": SCHEMA, "tasks": self.tasks, "log": self.log, "gar": self.gar, "mel": self.mel, "fremd": self.fremd, "q_aus": self.q_aus, "vor": self.vor, "puenkt": self.puenkt}, warten)
        self._ha_neu()

    def _add(self, text: str) -> None:
        self.log.insert(0, {"t": dt_util.now().isoformat(), "x": text})
        del self.log[MAX_LOG:]

    def _get(self, tid: str) -> dict[str, Any] | None:
        return next((t for t in self.tasks if t["id"] == tid), None)

    @staticmethod
    def _today() -> date:
        return dt_util.now().date()

    # ---- Lesen
    async def snapshot(self) -> dict[str, Any]:
        today, Z = self._today(), self._lesen()
        quellen = self._quellen()
        L = self._alle(Z, quellen)
        tasks = [{**{k: v for k, v in t.items() if k not in ("apt", "rem")}, "ang": t.get("apt"), **s} for t, s in L]
        da = {t["id"] for t in tasks}
        heft = [{"id": k, "name": v["name"], "hist": v["hist"], "q": {"m": k.split(":")[0]}} for k, v in self.fremd.items() if v["hist"] and k not in da]   # Modul aus oder Teil weg: im Heft bleibt es
        order = {"over": 0, "due": 1, "soon": 2, "ok": 3, "new": 4, "off": 5}
        tasks.sort(key=lambda t: (order.get(t["st"], 9), t["days"] if t["days"] is not None else 99999, t["name"].lower()))
        return {"v": SCHEMA, "today": today.isoformat(), "grace": GRACE_DAYS, "tasks": tasks, "heft": heft, "vor": self.vorschlaege(quellen), "quellen": [{"m": q["modul"], "n": Q.MODULE[q["modul"]], "an": q["modul"] not in self.q_aus, "zahl": len(q["termine"])} for q in quellen], "sum": summary(L, today), "zaehler": self._zaehler(), "log": self.log[:20], "max": MAX_TASKS, "eigene": len(self.tasks), "mel": {**{k: self.mel[k] for k in ("an", "to", "nach", "zeit", "gefragt")}, "zeiten": list(E.ZEITEN)}, "gar": self.gar_view(today)}

    # ---- Ändern
    async def async_save_task(self, raw: Any) -> dict[str, Any]:
        tid = str((raw or {}).get("id") or "") if isinstance(raw, dict) else ""
        old = self._get(tid) if tid else None
        if tid and old is None:
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        if old is None and len(self.tasks) >= MAX_TASKS:
            return {"ok": False, "err": "full", **(await self.snapshot())}
        t = clean_task(raw, old)
        if t is None:
            return {"ok": False, "err": "name", **(await self.snapshot())}
        if old is None:
            t["id"] = new_id({x["id"] for x in self.tasks})
            t["created"] = self._today().isoformat()
            self.tasks.append(t)
            self._add(f"Neu: {t['name']}")
            if isinstance(raw.get("vor"), str):   # aus einem Vorschlag entstanden: der ist damit beantwortet
                V.abhaken(self.vor, raw["vor"][:80], "nie", self._today())
        else:
            self.tasks[self.tasks.index(old)] = t
            self._add(f"Geändert: {t['name']}")
        if z := t.get("zae"):
            last, schon = parse_day(t["last"]), F._zahl((raw.get("zae") or {}).get("schon"))  # noqa: SLF001
            if schon is None and z["stand"] is None and z["zu"] is None and last and z["typ"] == "laeufe":
                schon = self._frage("geraete.laeufe_seit", z["id"], last.isoformat())   # Modul 4 weiß, was seitdem gelaufen ist
            if schon is not None:
                self._neu_zaehlen(t, max(0.0, schon), last or self._today())
            elif z["stand"] is None:
                self._neu_zaehlen(t, None, self._today())
        self._save()
        return {"ok": True, "id": t["id"], **(await self.snapshot())}

    async def async_delete(self, tid: str) -> dict[str, Any]:
        t = self._get(tid)
        if t is None:
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        self.tasks.remove(t)
        self._add(f"Gelöscht: {t['name']}")
        self._save()
        return {"ok": True, **(await self.snapshot())}

    async def async_done(self, tid: str, day: str = "", cost: Any = None, note: str = "", who: str = "", beleg: bool = True, sicher: bool = False) -> dict[str, Any]:
        """Erledigt eintragen: setzt die letzte Erledigung, der nächste Termin rechnet sich aus dem Abstand. Ohne Datum gilt heute."""
        if ":" in tid:
            return await self._fremd_done(tid, cost, note, who, sicher)
        t = self._get(tid)
        if t is None:
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        today = self._today()
        d = parse_day(day) or today
        if d > today:
            return {"ok": False, "err": "future", **(await self.snapshot())}
        e: dict[str, Any] = {"d": d.isoformat(), "prev": t.get("last") or ""}
        c = _money(cost)
        if c is not None:
            e["cost"] = c
        if _txt(note, 200):
            e["note"] = _txt(note, 200)
        if _txt(who, 30):
            e["who"] = _txt(who, 30)
        if d == today and status(t, today, self._zahlen().get(F.schluessel(t)))["st"] in ("soon", "due"):
            self.puenkt += 1   # für den Erfolg „Wartungs-Held“
            e["pkt"] = 1
        neu = not t.get("last") or d.isoformat() >= t["last"]  # ein nachgetragener älterer Eintrag verschiebt den Termin nicht zurück
        if neu and (z := t.get("zae")):
            if z["stand"] is not None:
                e["pz"], e["pa"] = z["stand"], z["ab"]
            schon = self._frage("geraete.laeufe_seit", z["id"], d.isoformat()) if z["typ"] == "laeufe" and d < today else None
            self._neu_zaehlen(t, schon, d if schon is not None else today)
        if neu and t.get("apt"):
            e["apt"] = t.pop("apt")
        t["hist"] = [*t.get("hist", []), e][-MAX_HIST:]
        if neu:
            t["last"] = d.isoformat()
        self._fertig(t, e)
        if beleg:
            await self._beleg_fragen(t["name"], t.get("dev") or "")
        return {"ok": True, **(await self.snapshot())}

    async def _beleg_fragen(self, name: str, dev: str = "") -> None:
        """Nach „Erledigt“ fragt eine Meldung, ob der Beleg gleich gescannt werden soll (nur mit Haus-Akte-Verbindung, Meldedienst und Max)."""
        g = self.gar
        if not (g["hook"] and g["notify"] and self._max()):
            return
        link = haus_link("beleg", dev or dev_zu_name(name, g["devs"]), name)
        await self._notify("Beleg gleich scannen?", f"„{name}“ ist erledigt. Den Beleg legst du in der Haus-Akte ab.", link, "Beleg scannen")

    async def async_undo(self, tid: str) -> dict[str, Any]:
        """Letztes „Erledigt“ zurücknehmen (zum Beispiel nach einem versehentlichen Tipp)."""
        if ":" in tid:
            return await self._fremd_undo(tid)
        t = self._get(tid)
        if t is None or not t.get("hist") or "prev" not in t["hist"][-1]:
            return {"ok": False, "err": "nothing", **(await self.snapshot())}
        e = t["hist"].pop()
        self.puenkt = max(0, self.puenkt - (1 if e.get("pkt") else 0))
        if t.get("last") == e["d"]:
            t["last"] = e.get("prev") or ""
        if t.get("zae") and "pz" in e:
            t["zae"].update(stand=e["pz"], ab=e.get("pa") or t["zae"]["ab"])
        if "apt" in e:
            t["apt"] = e["apt"]
        self._add(f"Rückgängig: {t['name']}")
        self._save()
        return {"ok": True, **(await self.snapshot())}

    # ---- Erinnern (W1): einmal am Tag eine gesammelte Meldung, Knöpfe in der Meldung
    def _mel_start(self) -> None:
        if self.hass is None:
            return
        try:
            from homeassistant.core import callback
            from homeassistant.helpers.event import async_track_time_interval

            @callback
            def takt(_now: Any = None) -> None:
                self.hass.async_create_task(self.mel_takt())

            self._unsub_mel.append(async_track_time_interval(self.hass, takt, timedelta(minutes=5)))
            self._unsub_mel.append(self.hass.bus.async_listen(f"{DOMAIN}_wetter_warnung", self._sturm))
            self._unsub_mel.append(self.hass.bus.async_listen("mobile_app_notification_action", self._mel_knopf))
        except Exception:  # noqa: BLE001 - ohne Home Assistant (Tests)
            _LOGGER.debug("Modul 15: Erinnerungen ohne Zeitgeber", exc_info=True)

    async def _sturm(self, event: Any) -> None:
        """Modul 9 meldet das Ende einer Warnung: Vorschlag, sich Dach und Rinne anzusehen."""
        d = getattr(event, "data", None) or {}
        if d.get("typ") == "ende" and d.get("art") in ("storm", "hail"):
            self.vor["sturm"] = {"d": self._today().isoformat(), "art": d["art"]}
            self._save()

    async def mel_takt(self) -> int:
        """Alle fünf Minuten: Ist die eingestellte Uhrzeit vorbei und heute noch nicht gemeldet? So geht nach einem Neustart keine Meldung verloren."""
        self._lesen()
        self._wetter_lesen()
        self._ha_neu()
        now = dt_util.now()
        if self.mel["tag"] == now.date().isoformat() or now.strftime("%H:%M") < self.mel["zeit"] or now.hour >= 22:
            return 0
        return await self.mel_melden()

    def _faellige(self) -> list[tuple[dict[str, Any], dict[str, Any]]]:
        """Termine mit Ampel „fällig“ oder „überfällig“, das Dringendste zuerst."""
        out = [(t, s) for t, s in self._alle() if s["st"] in ("due", "over")]
        return sorted(out, key=lambda x: x[1]["days"])

    def _urlaub(self) -> bool:
        p = self.hass.data.get(DOMAIN, {}).get("presence")
        try:
            return p is not None and p.effective() == "vacation"
        except Exception:  # noqa: BLE001 - ohne Anwesenheit gilt „zu Hause“
            return False

    async def mel_melden(self) -> int:
        """Alles, was heute zu melden ist, in einer Meldung. Gibt die Zahl der Termine zurück."""
        m, today, Z = self.mel, self._today(), self._lesen()
        ziele = empfaenger(self.hass, "wartung", m["to"]) if m["an"] and m["to"] else []
        if not ziele or not self._an() or self._urlaub():
            return 0     # im Urlaub bleibt der Tag offen: nach der Rückkehr kommt alles auf einmal
        m["tag"] = today.isoformat()
        D, B = [], []
        for t, s in self._alle(Z):
            if not (t.get("q") or {}).get("still") and E.art(t, s, today, m["nach"]):
                (B if s["st"] == "soon" else D).append((t, s))
        self._save()
        if not (D or B):
            return 0
        D.sort(key=lambda x: x[1]["days"])
        B.sort(key=lambda x: x[1]["days"])
        titel, text = E.text(D, B)
        k = secrets.token_hex(4)
        m["pak"] = dict([*m["pak"].items(), (k, {t["id"]: E.runde(t) for t, _ in (D or B)})][-E.MAX_PAKETE:])
        url = f"/{PANEL_URL}?modul=wa"
        acts = [{"action": f"{ACT}{a}_{k}", "title": x} for a, x in E.knoepfe(D, B)] + [{"action": "URI", "title": "Öffnen", "uri": url}]
        daten = {"title": titel, "message": text, "data": {"tag": MEL_TAG, "url": url, "clickAction": url, "actions": acts}}
        ok = 0
        for svc in ziele:
            try:
                ok += bool(await senden(self.hass, svc, daten, "wartung"))
            except Exception as err:  # noqa: BLE001 - ein fehlender Dienst darf nichts blockieren
                _LOGGER.warning("Modul 15: Meldung über %s nicht möglich: %s", svc, err)
        if not ok:
            return 0     # keiner erreicht: Die Termine gelten nicht als gemeldet und kommen morgen wieder
        for t, s in [*D, *B]:
            E.gemeldet(t, s["st"], today)
            if t.get("q"):
                self._merk(t)["rem"] = t["rem"]
        self._add(f"Erinnert: {titel}")
        self._save()
        self.hass.bus.async_fire(f"{DOMAIN}_wartung_faellig", {"title": titel, "message": text, "faellig": [t["name"] for t, _ in D], "bald": [t["name"] for t, _ in B]})
        return len(D) + len(B)

    async def _wer(self, user_id: Any) -> str:
        try:
            u = await self.hass.auth.async_get_user(user_id) if user_id else None
            return str(getattr(u, "name", "") or "")
        except Exception:  # noqa: BLE001 - der Name ist nur eine Beigabe
            return ""

    async def _mel_knopf(self, event: Any) -> None:
        """Knopf in der Meldung: „Erledigt“ oder „In 3 Tagen“. Was schon erledigt ist, zählt kein zweites Mal."""
        a = str((getattr(event, "data", None) or {}).get("action") or "")
        g = re.fullmatch(ACT + r"(OK|SP|AN)_([a-f0-9]{8})", a)
        pak = self.mel["pak"].get(g[2]) if g else None
        if pak is None:
            return
        offen = [t for t, _s in self._alle() if pak.get(t["id"]) == E.runde(t)]
        if not offen:
            return
        if g[1] == "OK":
            wer = await self._wer(getattr(getattr(event, "context", None), "user_id", None))
            for t in offen:
                await self.async_done(t["id"], who=wer, beleg=len(offen) == 1, sicher=False)
        elif g[1] == "AN":
            for t in offen:
                await self.async_anmelden(t["id"])
        else:
            for t in offen:
                E.verschieben(t, self._today())
                if t.get("q"):
                    self._merk(t)["rem"] = t["rem"]
            self._add(f"Später erinnern: {', '.join(t['name'] for t in offen)[:120]}")
            self._save()
        for svc in empfaenger(self.hass, "wartung", self.mel["to"]):     # auf den anderen Handys verschwindet die Meldung auch
            if svc.startswith("notify.mobile_app_"):
                try:
                    await self.hass.services.async_call(*svc.split(".", 1), {"message": "clear_notification", "data": {"tag": MEL_TAG}}, blocking=False)
                except Exception:  # noqa: BLE001
                    _LOGGER.debug("Modul 15: Meldung nicht entfernt", exc_info=True)

    async def async_anmelden(self, tid: str, day: str = "", zeit: str = "", weg: bool = False) -> dict[str, Any]:
        """Fachbetrieb: Der Termin ist vereinbart, mit oder ohne Datum. `weg` nimmt die Anmeldung zurück."""
        t = self._get(tid)
        if t is None or not t.get("pro"):
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        a = F.clean_apt({"d": day, "z": zeit}) or {"d": "", "z": ""}
        if a["d"] and a["d"] < self._today().isoformat():
            return {"ok": False, "err": "past", **(await self.snapshot())}
        if weg:
            t.pop("apt", None)
        else:
            t["apt"] = a
        self._add(f"{'Abgemeldet' if weg else 'Angemeldet'}: {t['name']}" + (f" am {date.fromisoformat(a['d']).strftime('%d.%m.%Y')}" if a["d"] and not weg else ""))
        self._save()
        return {"ok": True, **(await self.snapshot())}

    async def async_eintrag(self, tid: str, nr: Any, cost: Any = None, note: str = "") -> dict[str, Any]:
        """Kosten und Notiz eines Eintrags im Verlauf nachtragen oder ändern."""
        if ":" in tid:
            f = next((f for f in self._fremde() if f["id"] == tid), None) or ({"id": tid, **self.fremd[tid]} if tid in self.fremd else None)
            if f is None or not isinstance(nr, int) or not 0 <= nr < len(f["hist"]):
                return {"ok": False, "err": "unknown", **(await self.snapshot())}
            e, d = self._merk(f), f["hist"][nr]["d"]
            alt = next((h for h in e["hist"] if h["d"] == d), None)
            neu = {"d": d, **({"who": alt["who"]} if alt and alt.get("who") else {}), **({"cost": c} if (c := _money(cost)) is not None else {}), **({"note": n} if (n := _txt(note, 200)) else {})}
            e["hist"] = sorted([*(h for h in e["hist"] if h["d"] != d), neu], key=lambda h: h["d"])[-MAX_HIST:]
            self._save()
            return {"ok": True, **(await self.snapshot())}
        t = self._get(tid)
        if t is None or not isinstance(nr, int) or not 0 <= nr < len(t.get("hist") or []):
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        e, c, n = t["hist"][nr], _money(cost), _txt(note, 200)
        for k, v in (("cost", c), ("note", n or None)):
            if v is None:
                e.pop(k, None)
            else:
                e[k] = v
        self._save()
        return {"ok": True, **(await self.snapshot())}

    async def async_spaeter(self, tid: str) -> dict[str, Any]:
        t = self._get(tid) or next((f for f in self._fremde() if f["id"] == tid), None)
        if t is None:
            return {"ok": False, "err": "unknown", **(await self.snapshot())}
        E.verschieben(t, self._today())
        if t.get("q"):
            self._merk(t)["rem"] = t["rem"]
        self._save()
        return {"ok": True, **(await self.snapshot())}

    async def async_mel_set(self, raw: dict[str, Any]) -> dict[str, Any]:
        """Wer erinnert wird, wann und ob nachgehakt wird (nur Administratoren)."""
        self.mel = E.clean_mel({**self.mel, **{k: v for k, v in raw.items() if k in ("an", "to", "nach", "zeit")}, "gefragt": True})
        self._save()
        return {"ok": True, **(await self.snapshot())}

    def termin_zeile(self) -> str | None:
        return E.zeile([x for x in self._faellige() if not (x[0].get("q") or {}).get("still")]) if self._an() else None

    # ---- Garantien aus der Haus-Akte
    def _gar_src_laden(self, roh: Any) -> dict[str, dict[str, Any]]:
        """Meldungen je App. Ältere Speicher kennen nur eine Liste: Die kam von der iOS-App."""
        src: dict[str, dict[str, Any]] = {}
        for q, e in list((roh if isinstance(roh, dict) else {}).items())[:GAR_QUELLEN_MAX]:
            if isinstance(e, dict) and (q == "ios" or re.fullmatch(r"android-[a-z0-9]{4,16}", str(q))):
                items = [x for x in e.get("items") or [] if isinstance(x, dict) and parse_day(x.get("end")) and x.get("name")][:GAR_MAX]
                src[q] = {"name": _txt(e.get("name"), 40) or q, "items": items, "devs": dev_laden(e.get("devs")), "total": _int(e.get("total"), 0, 1000000, len(items)), "at": _txt(e.get("at"), 40)}
        if not src and self.gar["at"]:
            src["ios"] = {"name": "iPhone und iPad", "items": self.gar["items"], "devs": self.gar["devs"], "total": self.gar["total"], "at": self.gar["at"]}
        return src

    def _max(self) -> bool:
        """Die Verbindung zur Haus-Akte gehört zu Sponsor Max (wie das Briefing)."""
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor") if self.hass is not None else None
        try:
            return bool(sm and sm.is_max())
        except Exception:  # noqa: BLE001 - ohne Prüfung kein Zugriff
            return False

    def gar_view(self, today: date | None = None) -> dict[str, Any]:
        """Für die Oberfläche (lesen dürfen alle). Die Webhook-Adresse steht nicht darin, die bekommen nur Administratoren."""
        today = today or self._today()
        g = self.gar
        items = [{**x, **gar_status(x, today, g["lead"])} for x in g["items"]]
        devs = [self._dev_view(x, today) for x in g["devs"]]
        return {"on": bool(g["hook"]), "items": items, "devs": devs, "sum": gar_summary(g["items"], today, g["lead"]), "total": g["total"], "at": g["at"],
                "lead": g["lead"], "leads": list(GAR_LEADS), "notify": g["notify"],
                "apps": [{"id": k, "name": s["name"], "items": len(s["items"]), "devs": len(s["devs"]), "at": s["at"]} for k, s in sorted(g["src"].items(), key=lambda x: x[1]["at"], reverse=True)]}

    @staticmethod
    def _dev_view(x: dict[str, Any], today: date) -> dict[str, Any]:
        """Gerät mit Alter, Melder-Stufe und Garantie-Ampel für die Oberfläche."""
        out = {**x, "age": dev_age(x["buy"], today), "life": melder_state(x["buy"], today) if x["kind"] == "rauchmelder" else ""}
        if x["end"]:
            out["gar"] = gar_status({"end": x["end"]}, today)
        return out

    def _gar_hook_on(self) -> None:
        from homeassistant.components import webhook  # erst hier, damit Tests ohne Home Assistant laufen
        try:
            webhook.async_register(self.hass, DOMAIN, "Haus-Akte (Garantien)", self.gar["hook"], self._gar_handle, allowed_methods=["POST"])
        except ValueError:
            _LOGGER.debug("Modul 15: Haus-Akte-Webhook war schon angemeldet")
        self._gar_timer()

    def _gar_hook_off(self) -> None:
        try:
            from homeassistant.components import webhook
            webhook.async_unregister(self.hass, self.gar["hook"])
        except Exception:  # noqa: BLE001 - beim Abschalten darf nichts scheitern
            pass

    def _gar_timer(self) -> None:
        if self._unsub:
            return
        from homeassistant.helpers.event import async_track_time_change
        self._unsub.append(async_track_time_change(self.hass, self._gar_tick, hour=8, minute=15, second=0))
        try:
            from .wetter import EVENT_WX
            self._unsub.append(self.hass.bus.async_listen(EVENT_WX, self._on_wetter))
        except Exception:  # noqa: BLE001 - ohne Ereignisbus (Tests)
            pass

    async def _on_wetter(self, event: Any) -> None:
        d = getattr(event, "data", None) or {}
        if d.get("typ") == "ende":
            await self.schaden_fragen(str(d.get("art") or ""))

    async def schaden_fragen(self, art: str, now_ts: float | None = None) -> bool:
        """Modul 9: Nach Ende einer Sturm-, Hagel-, Starkregen- oder Gewitterwarnung fragen, ob Schäden dokumentiert werden sollen (nur mit Verbindung, Meldedienst und Max)."""
        import time
        g = self.gar
        if art not in SCHADEN_ARTEN or not (g["hook"] and g["notify"] and self._max() and self._an()):
            return False
        t = time.time() if now_ts is None else now_ts
        if t - self._schaden_ts.get(art, -1e12) < SCHADEN_GAP_S:
            return False
        self._schaden_ts[art] = t
        ereignis, name = SCHADEN_ARTEN[art]
        self._add(f"Haus-Akte: Schäden nach {name} dokumentieren?")
        await self._notify(f"{name} vorbei: Schäden dokumentieren?", "Halte Schäden gleich mit Fotos in der Haus-Akte fest, bevor etwas aufgeräumt wird. Das hilft bei der Versicherung.", schaden_link(ereignis), "Schaden festhalten")
        return True

    async def _gar_tick(self, _now: Any = None) -> None:
        await self.gar_remind()

    async def _gar_handle(self, hass: HomeAssistant, webhook_id: str, request: Any) -> Any:
        from aiohttp import web
        try:
            if (request.content_length or 0) > 512 * 1024:
                raise GarError("Die Nachricht ist zu groß.")
            try:
                data = await request.json()
            except ValueError:
                raise GarError("Die Nachricht ist kein JSON.") from None
            if not self._max():
                return web.json_response({"ok": False, "fehler": "Garantien aus der Haus-Akte gibt es nur mit Sponsor Max."}, status=403)
            res = await self.async_gar_receive(data)
        except GarError as err:
            return web.json_response({"ok": False, "fehler": str(err)}, status=400)
        return web.json_response(res)

    async def async_gar_receive(self, data: Any) -> dict[str, Any]:
        """Nutzlast der App annehmen, prüfen, speichern und fällige Erinnerungen auslösen."""
        p = gar_pruefen(data)
        q, name = gar_quelle(data)
        src = self.gar["src"]
        if q not in src and len(src) >= GAR_QUELLEN_MAX:
            raise GarError("Es sind schon zu viele Apps verbunden. Entferne eine unter Einstellungen › Verbinden › Haus-Akte.")
        src[q] = {"name": name, "items": p["items"], "devs": p["devs"], "total": p["total"], "at": dt_util.now().isoformat()}
        self.gar.update(gar_vereinen(src))
        self._save()
        await self.gar_remind()
        return {"ok": True, "garantien": len(p["items"]), "geraete": len(p["devs"])}

    def _an(self) -> bool:
        """Modul 15 eingeschaltet? Ausgeschaltet meldet es nichts."""
        wm = (getattr(self.hass, "data", None) or {}).get(DOMAIN, {}).get("wasser")
        on = (getattr(wm, "modules", None) or {}).get("on") if wm is not None else None
        return not isinstance(on, dict) or on.get("wa") is True

    async def gar_remind(self) -> int:
        """Erinnerung für Garantien im Vorlauf, jede nur einmal. Gibt die Zahl der gemeldeten zurück."""
        g, today = self.gar, self._today()
        if not self._max() or not self._an():
            return 0
        n_melder = await self._melder_remind()
        new, done = gar_to_notify(g["items"], today, g["lead"], set(g["done"]))
        if sorted(done) != sorted(g["done"]):
            g["done"] = sorted(done)
            self._save()
        if not new:
            return n_melder
        title, text = gar_message(new, today)
        self.hass.bus.async_fire(f"{DOMAIN}_garantie_bald", {"title": title, "message": text, "anzahl": len(new)})
        self._add(f"Garantie: {title}")
        await self._notify(title, text, haus_link("ding", new[0]["name"]) if len(new) == 1 else "", "Ding öffnen")
        return len(new) + n_melder

    async def _notify(self, title: str, text: str, url: str = "", button: str = "") -> None:
        """Meldung über den gewählten Dienst. Mit Link öffnet ein Tipp die Haus-Akte (iOS-App von Home Assistant: `url` und Knopf)."""
        g = self.gar
        for svc in empfaenger(self.hass, "wartung", [g["notify"]] if g["notify"] else []):
            data: dict[str, Any] = {"title": title, "message": text}
            if url:   # Android öffnet andere Apps nur über „deep-link://“, das iPhone direkt
                ziel = f"deep-link://{url}" if self._android(svc) else url
                data["data"] = {"url": url, "clickAction": f"deep-link://{url}", "actions": [{"action": "URI", "title": button or "In der Haus-Akte öffnen", "uri": ziel}]}
            try:
                await senden(self.hass, svc, data, "wartung")
            except Exception as err:  # noqa: BLE001 - ein fehlender Dienst darf nichts blockieren
                _LOGGER.warning("Modul 15: Meldung über %s nicht möglich: %s", svc, err)

    def _android(self, svc: str) -> bool:
        """Gehört der Meldedienst zu einem Android-Gerät? Im Zweifel nein."""
        try:
            for e in self.hass.config_entries.async_entries("mobile_app"):
                name = re.sub(r"[^a-z0-9]+", "_", str(e.data.get("device_name") or "").lower()).strip("_")
                if svc == f"notify.mobile_app_{name}":
                    return str(e.data.get("os_name") or "").lower() == "android"
        except Exception:  # noqa: BLE001 - ohne die App von Home Assistant
            pass
        return False

    async def _melder_remind(self) -> int:
        """Rauchmelder ab dem 9. Jahr melden (Modul 11, Alter aus der Haus-Akte), jede Stufe nur einmal."""
        g, today = self.gar, self._today()
        new, done = melder_to_notify(g["devs"], today, set(g["mdone"]))
        if sorted(done) != sorted(g["mdone"]):
            live = {f"{d['name']}|{d['buy']}|{st}" for d in g["devs"] for st in ("9", "10")}
            g["mdone"] = sorted(k for k in done if k in live)[: DEV_MAX * 2]  # Erledigtes zu entfernten Geräten vergessen
            self._save()
        if not new:
            return 0
        title, text = melder_message(new, today)
        self.hass.bus.async_fire(f"{DOMAIN}_melder_alt", {"title": title, "message": text, "anzahl": len(new)})
        self._add(f"Haus-Akte: {title}")
        await self._notify(title, text, haus_link("ding", new[0][0]["name"]) if len(new) == 1 else "", "Melder öffnen")
        return len(new)

    async def async_gar_set(self, on: bool | None = None, lead: Any = None, notify: Any = None, renew: bool = False, forget: str = "") -> dict[str, Any]:
        """Verbindung ein- oder ausschalten, Vorlauf und Meldedienst setzen, neue Adresse erzeugen (nur Administratoren)."""
        g = self.gar
        if (on or renew) and not self._max():
            return {"ok": False, "err": "max", **(await self.snapshot())}
        if on is False or renew:
            if g["hook"]:
                self._gar_hook_off()
            g["hook"] = ""
        if on is False:
            g["items"], g["total"], g["at"], g["done"], g["devs"], g["mdone"], g["src"] = [], 0, "", [], [], [], {}
            self._add("Haus-Akte: Verbindung aus, Garantien gelöscht")
        if forget and (weg := g["src"].pop(forget, None)) is not None:
            g.update(gar_vereinen(g["src"]))
            self._add(f"Haus-Akte: {weg['name']} entfernt")
        if (on or renew) and not g["hook"]:
            g["hook"] = "haus_akte_" + secrets.token_hex(16)
            self._gar_hook_on()
            self._add("Haus-Akte: Verbindung ein" if on else "Haus-Akte: neue Adresse")
        if lead is not None:
            try:
                lv = int(lead)
            except (TypeError, ValueError):
                return {"ok": False, "err": "lead", **(await self.snapshot())}
            if lv not in GAR_LEADS:
                return {"ok": False, "err": "lead", **(await self.snapshot())}
            g["lead"], g["done"] = lv, []  # neuer Vorlauf: nichts gilt als schon gemeldet
        if notify is not None:
            n = str(notify).strip()
            if n and not re.match(r"^notify\.[a-z0-9_]+$", n):
                return {"ok": False, "err": "notify", **(await self.snapshot())}
            g["notify"] = n
        self._save()
        return {"ok": True, **(await self.snapshot())}

    def briefing_line(self) -> str | None:
        """Eine Zeile für das Morgen-Briefing: Garantien, die im Vorlauf enden (nichts, wenn keine oder die Verbindung aus ist)."""
        if not self.gar["hook"] or not self._max():
            return None
        today = self._today()
        soon = [g for g in self.gar["items"] if 0 <= (date.fromisoformat(g["end"]) - today).days <= self.gar["lead"]]
        if not soon:
            return None
        g = soon[0]
        t = (date.fromisoformat(g["end"]) - today).days
        wann = "heute" if t == 0 else "morgen" if t == 1 else f"in {t} Tagen"
        return f"🛡️ Garantie {g['name']} endet {wann}" + (f" (+{len(soon) - 1} weitere)" if len(soon) > 1 else "")

    def gar_path(self) -> str:
        """Pfad der Webhook-Adresse (nur Administratoren). Leer, solange die Verbindung aus ist."""
        return f"/api/webhook/{self.gar['hook']}" if self.gar["hook"] else ""

    def diag(self) -> dict[str, Any]:
        today = self._today()
        Z = self._zahlen()
        sm = summary(self.tasks, today, Z)
        if sm.get("next"):
            sm["next"] = {k: v for k, v in sm["next"].items() if k != "name"}
        return {"schema": SCHEMA, "tasks": [{k: t[k] for k in ("id", "art", "every", "unit", "last", "first", "lead", "off")} | {"zaehler": (t.get("zae") or {}).get("typ", ""), "angemeldet": bool(t.get("apt"))} | status(t, today, Z.get(F.schluessel(t))) | {"hist": len(t["hist"])} for t in self.tasks],
                "sum": sm, "garantien": {"an": bool(self.gar["hook"]), "anzahl": len(self.gar["items"]), "vorlauf": self.gar["lead"], "meldedienst": bool(self.gar["notify"])}}
