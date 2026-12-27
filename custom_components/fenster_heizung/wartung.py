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
from .const import DOMAIN
from .melden import empfaenger, senden

_LOGGER = logging.getLogger(__name__)

SCHEMA = 1  # Stand des Speichers (1 = Termine mit Kalender-Abstand, Build 2)
MAX_TASKS = 100
MAX_HIST = 50  # Einträge im Verlauf je Termin
MAX_LOG = 100
GRACE_DAYS = 3  # so lange nach dem Fälligkeitstag gilt ein Termin als „fällig“, danach „überfällig“
LEAD_DEF = 7
UNITS = {"d": (1, 3650, "Tag", "Tage"), "w": (1, 520, "Woche", "Wochen"), "m": (1, 120, "Monat", "Monate"), "y": (1, 30, "Jahr", "Jahre")}
ICONS = ("tools", "flame", "fan", "drop", "shield", "heatpump", "boiler", "home", "roof", "plant", "car", "robot", "energy", "sun", "wave", "lamp", "laundry", "pot")
TRIGGERS = ("kal",)  # ab Build 3: "std" (Betriebsstunden), "zae" (Zähler), "zus" (Zustand)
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
        if isinstance(h.get("pz"), int) and not isinstance(h["pz"], bool):  # Zähler vor dem Eintrag
            e["pz"] = h["pz"]
        if "prev" in h:  # Stand vor dem Eintrag – für „Rückgängig“
            e["prev"] = str(h["prev"])[:10] if parse_day(h.get("prev")) else ""
        out.append(e)
    return out[-MAX_HIST:]


_COVER = re.compile(r"^cover\.[a-z0-9_]{1,80}$")
FAHRTEN = (10, 100000, 5000)  # kleinster und größter Wert, Vorgabe


def clean_zaehler(raw: Any, old: dict[str, Any]) -> dict[str, Any]:
    """Fällig auch nach Fahrten eines Rollladens aus Modul 6. „stand“ ist der Zähler bei der letzten Erledigung und kommt nie aus der Oberfläche."""
    e = str(raw.get("cov") or "")
    if not _COVER.match(e):
        return {}
    gleich = old.get("cov") == e
    return {"cov": e, "ziel": _int(raw.get("ziel"), *FAHRTEN), "stand": _int(old.get("stand"), 0, 10**9, 0) if gleich else -1}      # -1: ab jetzt zählen


def clean_task(raw: Any, old: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Prüft einen Termin aus der Oberfläche. Ohne Namen kein Termin. Verlauf und Anlagedatum bleiben vom alten Stand."""
    if not isinstance(raw, dict):
        return None
    name = _txt(raw.get("name"), 40)
    if not name:
        return None
    unit = raw.get("unit") if raw.get("unit") in UNITS else "m"
    lo, hi = UNITS[unit][:2]
    old = old or {}
    t = {
        "id": str(old.get("id") or raw.get("id") or ""),
        "name": name,
        "area": _txt(raw.get("area"), 30),
        "icon": raw.get("icon") if raw.get("icon") in ICONS else "tools",
        "trig": "kal",
        "every": _int(raw.get("every"), lo, hi, 12 if unit == "m" else 1),
        "unit": unit,
        "last": str(raw.get("last"))[:10] if parse_day(raw.get("last")) else "",
        "first": str(raw.get("first"))[:10] if parse_day(raw.get("first")) else "",
        "lead": _int(raw.get("lead"), 0, 90, LEAD_DEF),
        "note": _txt(raw.get("note"), 200),
        "pro": bool(raw.get("pro")),  # Fachbetrieb statt selbst
        "off": bool(raw.get("off")),  # pausiert: keine Ampel, zählt nicht mit
        "hist": clean_hist(old.get("hist")) if old else [],
        "created": str(old.get("created") or raw.get("created") or "")[:10],
        **clean_zaehler(raw, old),
    }
    return t


def gefahren(t: dict[str, Any], zahl: int | None) -> int | None:
    """Fahrten seit der letzten Erledigung. None: kein Rollladen gewählt oder Modul 6 kennt ihn nicht. Wurde der Zähler neu begonnen, zählt er von vorn."""
    if not t.get("cov") or zahl is None:
        return None
    return zahl - t["stand"] if zahl >= t["stand"] >= 0 else zahl if t["stand"] >= 0 else 0


def due_of(t: dict[str, Any]) -> date | None:
    """Nächster Termin: letzte Erledigung + Abstand, sonst das erste Datum. Ohne beides: noch offen („new“)."""
    last = parse_day(t.get("last"))
    if last:
        return add_interval(last, int(t.get("every") or 1), str(t.get("unit") or "m"))
    return parse_day(t.get("first"))


def status(t: dict[str, Any], today: date, zahl: int | None = None) -> dict[str, Any]:
    """Ampel eines Termins: ok (grün), soon (in der Vorwarnzeit), due (ab Fälligkeit, GRACE_DAYS lang), over (danach)."""
    due = due_of(t)
    if t.get("off"):
        return {"st": "off", "due": due.isoformat() if due else "", "days": None}
    n = gefahren(t, zahl)
    if n is not None and n >= t["ziel"] and (due is None or due >= today):   # was zuerst kommt: Datum oder Fahrten
        return {"st": "due", "due": today.isoformat(), "days": 0, "fahrten": n, "voll": True}
    if due is None:
        return {"st": "new", "due": "", "days": None, **({} if n is None else {"fahrten": n})}
    days = (due - today).days
    lead = int(t.get("lead") if t.get("lead") is not None else LEAD_DEF)
    st = "ok" if days > lead else "soon" if days > 0 else "due" if days > -GRACE_DAYS else "over"
    return {"st": st, "due": due.isoformat(), "days": days, **({} if n is None else {"fahrten": n})}


def summary(tasks: list[dict[str, Any]], today: date, zahlen: dict[str, int] | None = None) -> dict[str, Any]:
    n = {k: 0 for k in (*STATES, "off")}
    nxt: dict[str, Any] | None = None
    year, cost = str(today.year), 0.0
    done_year = 0
    for t in tasks:
        s = status(t, today, (zahlen or {}).get(t.get("cov") or ""))
        n[s["st"]] += 1
        if s["st"] not in ("off", "new") and (nxt is None or s["days"] < nxt["days"]):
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
        self.gar: dict[str, Any] = {"hook": "", "items": [], "total": 0, "at": "", "lead": GAR_LEAD_DEF, "notify": "", "done": [], "devs": [], "mdone": []}
        self._unsub: list[Any] = []
        self._schaden_ts: dict[str, float] = {}

    # ---- Start/Stop
    async def async_start(self) -> None:
        self._kern_anmelden()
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
        g = d.get("gar")
        if isinstance(g, dict):
            hook = str(g.get("hook") or "")
            items = [x for x in g.get("items") or [] if isinstance(x, dict) and parse_day(x.get("end")) and x.get("name")][:GAR_MAX]
            lead = g.get("lead")
            self.gar = {"hook": hook if re.match(r"^[A-Za-z0-9_\-]{8,80}$", hook) else "", "items": items, "total": _int(g.get("total"), 0, 1000000, len(items)),
                        "at": _txt(g.get("at"), 40), "lead": lead if lead in GAR_LEADS else GAR_LEAD_DEF, "notify": _txt(g.get("notify"), 80) if re.match(r"^notify\.[a-z0-9_]+$", str(g.get("notify") or "")) else "",
                        "done": [str(k)[:120] for k in g.get("done") or [] if isinstance(k, str)][:GAR_MAX],
                        "devs": dev_laden(g.get("devs")), "mdone": [str(k)[:140] for k in g.get("mdone") or [] if isinstance(k, str)][:DEV_MAX * 2]}
        if self.hass is not None and self.gar["hook"]:
            self._gar_hook_on()
        if int(d.get("v") or 0) > SCHEMA:
            _LOGGER.warning("Modul 15: Speicher stammt aus einer neueren Version (Schema %s), gelesen wird nur, was Build 2 kennt", d.get("v"))

    def async_stop(self) -> None:
        for u in self._unsub:
            u()
        self._unsub.clear()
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

    def kern_termine(self, nur_faellig: bool = False) -> list[dict[str, Any]] | None:
        """Wartungstermine (ohne ausgeschaltete): [{"id", "name", "ampel", "faellig", "tage"}] nach Fälligkeit; nur_faellig zeigt nur soon, due und over; None, wenn es keine gibt."""
        today, Z = self._today(), self._zahlen()
        out = []
        for t in self.tasks:
            s = status(t, today, Z.get(t.get("cov") or ""))
            if s["st"] in ("off", "new") or (nur_faellig and s["st"] == "ok"):
                continue
            out.append({"id": t["id"], "name": t["name"], "ampel": s["st"], "faellig": s["due"], "tage": s["days"]})
        out.sort(key=lambda x: x["tage"])
        return out or None

    def raum_karte(self, raum: dict[str, Any], _ents: list[str]) -> dict[str, Any] | None:
        """Karte „Wartung“ auf der Raum-Seite: Termine, deren Raum so heißt."""
        z, Z = [], self._zahlen()
        for t in self.tasks:
            s = status(t, self._today(), Z.get(t.get("cov") or ""))
            if s["st"] in ("off", "new") or t["area"].strip().lower() != raum["name"].lower():
                continue
            n = s["days"]
            z.append({"s": "wrench", "t": t["name"], "u": "überfällig" if n < 0 else "heute fällig" if n == 0 else f"in {n} {'Tag' if n == 1 else 'Tagen'}", "w": "", "art": {"over": "schlecht", "due": "warnung", "soon": "warnung"}.get(s["st"], "")})
        return {"modul": "wa", "titel": "Wartung", "symbol": "wrench", "zeilen": z} if z else None

    def kern_zusammenfassung(self) -> dict[str, Any] | None:
        """Zählung der Ampel (ok, soon, due, over, off, new), Anzahl, nächster Termin und Erledigungen im Jahr; None ohne Termine."""
        if not self.tasks:
            return None
        return summary(self.tasks, self._today(), self._zahlen())

    def _zaehler(self) -> list[dict[str, Any]]:
        """Rollläden mit gezählten Fahrten aus Modul 6, leer ohne Modul 6."""
        kern = self.hass.data.get(DOMAIN, {}).get("kern") if self.hass is not None else None
        a = kern.register.frage("beschattung.fahrten") if kern is not None else None
        return a.wert if a is not None and a.ok and a.wert else []

    def _zahlen(self) -> dict[str, int]:
        return {x["e"]: x["n"] for x in self._zaehler()} if any(t.get("cov") for t in self.tasks) else {}

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"v": SCHEMA, "tasks": self.tasks, "log": self.log, "gar": self.gar}, 2)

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
        today, Z = self._today(), self._zahlen()
        tasks = [{**t, **status(t, today, Z.get(t.get("cov") or ""))} for t in self.tasks]
        order = {"over": 0, "due": 1, "soon": 2, "ok": 3, "new": 4, "off": 5}
        tasks.sort(key=lambda t: (order.get(t["st"], 9), t["days"] if t["days"] is not None else 99999, t["name"].lower()))
        return {"v": SCHEMA, "today": today.isoformat(), "grace": GRACE_DAYS, "tasks": tasks, "sum": summary(self.tasks, today, Z), "zaehler": self._zaehler(), "log": self.log[:20], "max": MAX_TASKS, "gar": self.gar_view(today)}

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
        if t.get("cov") and t["stand"] < 0:
            t["stand"] = next((x["n"] for x in self._zaehler() if x["e"] == t["cov"]), 0)
        if old is None:
            t["id"] = new_id({x["id"] for x in self.tasks})
            t["created"] = self._today().isoformat()
            self.tasks.append(t)
            self._add(f"Neu: {t['name']}")
        else:
            self.tasks[self.tasks.index(old)] = t
            self._add(f"Geändert: {t['name']}")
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

    async def async_done(self, tid: str, day: str = "", cost: Any = None, note: str = "") -> dict[str, Any]:
        """Erledigt eintragen: setzt die letzte Erledigung, der nächste Termin rechnet sich aus dem Abstand. Ohne Datum gilt heute."""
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
        if t.get("cov") and (z := self._zahlen().get(t["cov"])) is not None:
            e["pz"], t["stand"] = t["stand"], z
        t["hist"] = [*t.get("hist", []), e][-MAX_HIST:]
        if not t.get("last") or d.isoformat() >= t["last"]:  # ein nachgetragener älterer Eintrag verschiebt den Termin nicht zurück
            t["last"] = d.isoformat()
        self._add(f"Erledigt: {t['name']}")
        self._save()
        await self._beleg_fragen(t["name"])
        return {"ok": True, **(await self.snapshot())}

    async def _beleg_fragen(self, name: str) -> None:
        """Nach „Erledigt“ fragt eine Meldung, ob der Beleg gleich gescannt werden soll (nur mit Haus-Akte-Verbindung, Meldedienst und Max)."""
        g = self.gar
        if not (g["hook"] and g["notify"] and self._max()):
            return
        link = haus_link("beleg", dev_zu_name(name, g["devs"]), name)
        await self._notify("Beleg gleich scannen?", f"„{name}“ ist erledigt. Den Beleg legst du in der Haus-Akte ab.", link, "Beleg scannen")

    async def async_undo(self, tid: str) -> dict[str, Any]:
        """Letztes „Erledigt“ zurücknehmen (zum Beispiel nach einem versehentlichen Tipp)."""
        t = self._get(tid)
        if t is None or not t.get("hist") or "prev" not in t["hist"][-1]:
            return {"ok": False, "err": "nothing", **(await self.snapshot())}
        e = t["hist"].pop()
        if t.get("last") == e["d"]:
            t["last"] = e.get("prev") or ""
        if t.get("cov") and "pz" in e:
            t["stand"] = e["pz"]
        self._add(f"Rückgängig: {t['name']}")
        self._save()
        return {"ok": True, **(await self.snapshot())}

    # ---- Garantien aus der Haus-Akte
    def _max(self) -> bool:
        """Garantien aus der Haus-Akte sind ein Lab nur für Sponsor Max (wie das Briefing)."""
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
                "lead": g["lead"], "leads": list(GAR_LEADS), "notify": g["notify"]}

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
        self.gar["items"], self.gar["total"], self.gar["at"] = p["items"], p["total"], dt_util.now().isoformat()
        self.gar["devs"] = p["devs"]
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
        data: dict[str, Any] = {"title": title, "message": text}
        if url:
            data["data"] = {"url": url, "actions": [{"action": "URI", "title": button or "In der Haus-Akte öffnen", "uri": url}]}
        for svc in empfaenger(self.hass, "wartung", [g["notify"]] if g["notify"] else []):
            try:
                await senden(self.hass, svc, data, "wartung")
            except Exception as err:  # noqa: BLE001 - ein fehlender Dienst darf nichts blockieren
                _LOGGER.warning("Modul 15: Meldung über %s nicht möglich: %s", svc, err)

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

    async def async_gar_set(self, on: bool | None = None, lead: Any = None, notify: Any = None, renew: bool = False) -> dict[str, Any]:
        """Verbindung ein- oder ausschalten, Vorlauf und Meldedienst setzen, neue Adresse erzeugen (nur Administratoren)."""
        g = self.gar
        if (on or renew) and not self._max():
            return {"ok": False, "err": "max", **(await self.snapshot())}
        if on is False or renew:
            if g["hook"]:
                self._gar_hook_off()
            g["hook"] = ""
        if on is False:
            g["items"], g["total"], g["at"], g["done"], g["devs"], g["mdone"] = [], 0, "", [], [], []
            self._add("Haus-Akte: Verbindung aus, Garantien gelöscht")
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
        return {"schema": SCHEMA, "tasks": [{k: t[k] for k in ("id", "trig", "every", "unit", "last", "first", "lead", "off")} | status(t, today, Z.get(t.get("cov") or "")) | {"hist": len(t["hist"])} for t in self.tasks],
                "sum": sm, "garantien": {"an": bool(self.gar["hook"]), "anzahl": len(self.gar["items"]), "vorlauf": self.gar["lead"], "meldedienst": bool(self.gar["notify"])}}
