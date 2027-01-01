"""next2 N11 – Meldestelle: Regeln für alle Mitteilungen aufs Handy (rein, ohne Home Assistant, damit testbar).

Jedes Modul entscheidet weiter selbst, ob und wem es etwas meldet. Vor dem Senden gilt für alle dasselbe:
  Empfänger   `wer` = Ausnahmen je Art und Handy (an oder aus). Ohne Ausnahme gelten die Empfänger aus dem Modul.
  Ruhezeit    Was warten kann, kommt danach gesammelt. Alarm, Frostgefahr und amtliche Warnungen kommen immer sofort.
  Gleiches    Dieselbe Meldung geht an dasselbe Handy in der eingestellten Zeit nur einmal.
  Fenster     Dasselbe offene Fenster melden Modul 1 und Modul 9 zusammen nur einmal in 30 Minuten.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Any

# Art → (Name, Symbol, kommt immer sofort)
ARTEN: dict[str, tuple[str, str, bool]] = {
    "alarm": ("Alarm: Rauch, CO, Gas, Wasser, Einbruch", "shield", True),
    "wetter": ("Wetter und Warnungen", "weather", False),
    "fenster": ("Fenster offen", "windowOpen", False),
    "rollladen": ("Rollläden", "shutter", False),
    "klima": ("Elektroheizer und Entfeuchter", "radiator", False),
    "plan": ("Vorschläge des Hausplans", "schedule", False),
    "auto": ("E-Auto und Wallbox", "car", False),
    "akku": ("Batteriespeicher", "battery", False),
    "tarif": ("Strompreise", "price", False),
    "geraet": ("Gerät ist fertig", "washer", False),
    "muell": ("Müllabfuhr", "bin", False),
    "licht": ("Licht brennt noch", "lamp", False),
    "wartung": ("Wartung, Zähler und Melder prüfen", "wrench", False),
    "tipps": ("Briefing, Wächter und Tipps", "coach", False),
    "monat": ("Monatsbericht", "report", False),
    "ebuch": ("Energiebuch am Monatsanfang", "ebuch", False),
}
GLEICH = (0, 10, 60, 1440)
THEMA_S = 1800
TAGE, MAX = 14, 300
WARTE_MAX = 60
_SVC = re.compile(r"^[a-z0-9_]+\.[a-z0-9_]+$")
_ZEIT = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def sauber(raw: Any, neu: bool = False) -> dict[str, Any]:
    """`neu`: frisch eingerichtet – dann ist die Ruhezeit an. Bestehende werden einmal gefragt (Entscheidung 35)."""
    r = raw if isinstance(raw, dict) else {}
    q = r.get("ruhe") if isinstance(r.get("ruhe"), dict) else {}
    wer = r.get("wer") if isinstance(r.get("wer"), dict) else {}
    zeit = lambda k, d: q[k] if isinstance(q.get(k), str) and _ZEIT.match(q[k]) else d  # noqa: E731
    return {
        "ruhe": {"an": bool(q.get("an", neu)), "von": zeit("von", "22:00"), "bis": zeit("bis", "06:30")},
        "gefragt": bool(r.get("gefragt", neu)),
        "gleich": r.get("gleich") if r.get("gleich") in GLEICH else 10,
        "wer": {a: w for a in ARTEN if (w := {s: bool(v) for s, v in (wer.get(a) or {}).items() if isinstance(s, str) and _SVC.match(s)} if isinstance(wer.get(a), dict) else {})},
    }


def ruhig(cfg: dict[str, Any], jetzt: datetime) -> bool:
    q = cfg["ruhe"]
    if not q["an"] or q["von"] == q["bis"]:
        return False
    t = jetzt.strftime("%H:%M")
    return q["von"] <= t < q["bis"] if q["von"] < q["bis"] else t >= q["von"] or t < q["bis"]


def ruhe_ende(cfg: dict[str, Any], jetzt: datetime) -> datetime:
    h, m = (int(x) for x in cfg["ruhe"]["bis"].split(":"))
    e = jetzt.replace(hour=h, minute=m, second=0, microsecond=0)
    return e if e > jetzt else e + timedelta(days=1)


def empfaenger(cfg: dict[str, Any], art: str, ziele: list[str]) -> list[str]:
    """Empfänger aus dem Modul, dazu die Ausnahmen. Einen Alarm bekommt immer mindestens einer."""
    w = cfg["wer"].get(art) or {}
    out = [s for s in dict.fromkeys(ziele) if w.get(s, True)] + [s for s, an in w.items() if an and s not in ziele]
    return out or (list(dict.fromkeys(ziele)) if ARTEN.get(art, ("", "", False))[2] else out)


def doppelt(verlauf: list[dict[str, Any]], cfg: dict[str, Any], svc: str, titel: str, text: str, themen: list[str], jetzt: float) -> bool:
    offen = set(themen)
    for e in reversed(verlauf):
        alter = jetzt - e["t"]
        if alter > max(cfg["gleich"] * 60, THEMA_S):
            break
        if svc not in e["an"]:
            continue
        if cfg["gleich"] and alter <= cfg["gleich"] * 60 and e["titel"] == titel and e["text"] == text:
            return True
        if themen and alter <= THEMA_S:
            offen -= set(e.get("th") or [])
            if not offen:
                return True
    return False


def notiere(verlauf: list[dict[str, Any]], e: dict[str, Any]) -> None:
    """Eine Meldung an mehrere Handys ist ein Eintrag."""
    for a in reversed(verlauf[-12:]):
        if e["t"] - a["t"] <= 20 and (a["titel"], a["text"], a["art"], a["st"]) == (e["titel"], e["text"], e["art"], e["st"]):
            a["an"] = list(dict.fromkeys([*a["an"], *e["an"]]))
            return
    verlauf.append(e)
    del verlauf[:-MAX]


def buendeln(warte: list[dict[str, Any]], jetzt: float) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Nach der Ruhezeit für ein Handy: (einzeln senden, zu einer Meldung zusammenfassen). Abgelaufenes fällt weg, was Knöpfe hat, bleibt einzeln."""
    gut = [w for w in warte if not w.get("bis") or w["bis"] > jetzt]
    letzte: dict[str, dict[str, Any]] = {}
    for w in gut:   # gleiche Kennung: nur die letzte zählt, wie auf dem Handy
        d = w["data"].get("data") or {}
        letzte[str(d.get("tag") or "") or f"{w['data'].get('title')}|{w['data'].get('message')}"] = w
    gut = sorted(letzte.values(), key=lambda w: w["t"])
    if len(gut) <= 2:
        return gut, []
    einzeln = [w for w in gut if (w["data"].get("data") or {}).get("actions")]
    rest = [w for w in gut if w not in einzeln]
    return (gut, []) if len(rest) < 2 else (einzeln, rest)


def sammeltext(rest: list[dict[str, Any]]) -> tuple[str, str]:
    z = [f"• {w['data'].get('title') or 'Strom & Wärme'}: {str(w['data'].get('message') or '').splitlines()[0][:110]}" for w in rest[:8]]
    if len(rest) > 8:
        z.append(f"und {len(rest) - 8} weitere")
    return f"{len(rest)} Meldungen aus der Ruhezeit", "\n".join(z)


def name(svc: str) -> str:
    n = svc.split(".", 1)[-1].removeprefix("mobile_app_").replace("_", " ").strip()
    n = n[:1].upper() + n[1:]
    return re.sub(r"\b(iphone|ipad|ipados)\b", lambda m: {"iphone": "iPhone", "ipad": "iPad", "ipados": "iPadOS"}[m.group(1).lower()], n, flags=re.I)
