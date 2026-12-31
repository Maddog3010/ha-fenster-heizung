"""Modul 15, Schritt W1: Wann wird an einen Termin erinnert, und was steht in der Meldung? Reine Rechnung ohne Home Assistant.

Je Termin höchstens drei Arten von Meldungen: „vor“ einmal in der Vorwarnzeit, „tag“ einmal ab dem Fälligkeitstag, danach „nach“ alle NACH_TAGE Tage.
Der Merker `rem` steht am Termin: {"z": Runde, "s": letzte Art, "d": Tag der Meldung, "bis": auf später gestellt}. Eine neue Runde beginnt mit jeder Erledigung.
"""
from __future__ import annotations

import re
from datetime import date, timedelta
from typing import Any

NACH_TAGE = 7
SPAETER_TAGE = 3
ZEITEN = ("07:15", "08:15", "09:15", "12:15", "17:15", "19:15")
ZEIT_DEF = "08:15"
MAX_ZIELE = 12
MAX_PAKETE = 12
_SVC = re.compile(r"^notify\.[a-z0-9_]{1,80}$")
_TAG = re.compile(r"^\d{4}-\d\d-\d\d$")


def _tag(v: Any) -> str:
    s = str(v or "")
    try:
        return date.fromisoformat(s).isoformat() if _TAG.match(s) else ""
    except ValueError:
        return ""


def clean_mel(raw: Any) -> dict[str, Any]:
    """Einstellungen und Merker. `gefragt`: Die einmalige Frage „Wer soll erinnert werden?“ ist beantwortet."""
    r = raw if isinstance(raw, dict) else {}
    to = [s for s in dict.fromkeys(r.get("to") if isinstance(r.get("to"), list) else []) if isinstance(s, str) and _SVC.match(s)][:MAX_ZIELE]
    pak = {}
    for k, p in list((r.get("pak") if isinstance(r.get("pak"), dict) else {}).items())[-MAX_PAKETE:]:
        if re.fullmatch(r"[a-f0-9]{8}", str(k)) and isinstance(p, dict):
            pak[k] = {str(i): str(z) for i, z in list(p.items())[:100]}
    return {"an": r.get("an") is not False, "to": to, "nach": r.get("nach") is not False, "zeit": r.get("zeit") if r.get("zeit") in ZEITEN else ZEIT_DEF,
            "gefragt": bool(r.get("gefragt")), "tag": _tag(r.get("tag")), "pak": pak}


def clean_rem(raw: Any) -> dict[str, str]:
    if not isinstance(raw, dict):
        return {}
    out = {"z": str(raw.get("z") or "")[:120]}
    if raw.get("s") in ("vor", "tag") and _tag(raw.get("d")):
        out.update(s=raw["s"], d=_tag(raw["d"]))
    if _tag(raw.get("bis")):
        out["bis"] = _tag(raw["bis"])
    return out if len(out) > 1 else {}


def runde(t: dict[str, Any]) -> str:
    """Kennung der laufenden Runde. Sie ändert sich mit jeder Erledigung und wenn der Termin selbst anders eingestellt wird."""
    return "|".join(str(t.get(k) or "") for k in ("last", "first", "every", "unit", "art", "mon", "mtag")) + "|" + "|".join((t.get("apt") or {"d": "-"}).values()) + f"|{len(t.get('hist') or [])}"


def merker(t: dict[str, Any]) -> dict[str, str]:
    r = t.get("rem") or {}
    return r if r.get("z") == runde(t) else {}


def art(t: dict[str, Any], s: dict[str, Any], today: date, nach: bool = True) -> str:
    """'' = heute nichts melden, sonst „vor“, „tag“ oder „nach“."""
    if s["st"] not in ("soon", "due", "over"):
        return ""
    r = merker(t)
    if s.get("apt") and s["days"] >= 0:      # vereinbarter Termin: einmal am Vortag, sonst am selben Morgen
        return "vor" if s["days"] <= 1 and not r.get("s") else ""
    if s["st"] == "soon" and t.get("apt"):   # angemeldet, das Datum steht noch nicht fest
        return ""
    if r.get("bis"):
        return "" if today < date.fromisoformat(r["bis"]) else ("vor" if s["st"] == "soon" else "nach")
    if s["st"] == "soon":
        return "" if r.get("s") else "vor"
    if r.get("s") != "tag":
        return "tag"
    return "nach" if nach and (today - date.fromisoformat(r["d"])).days >= NACH_TAGE else ""


def gemeldet(t: dict[str, Any], st: str, today: date) -> None:
    t["rem"] = {"z": runde(t), "s": "vor" if st == "soon" else "tag", "d": today.isoformat()}


def verschieben(t: dict[str, Any], today: date, tage: int = SPAETER_TAGE) -> None:
    t["rem"] = {**merker(t), "z": runde(t), "bis": (today + timedelta(days=tage)).isoformat()}


_EIN = {"laeufe": "Läufen", "stunden": "Stunden", "km": "km", "fahrten": "Fahrten"}


def _n(x: float) -> str:
    return f"{int(x):,}".replace(",", ".")


def wann(s: dict[str, Any], t: dict[str, Any] | None = None) -> str:
    n = s["days"]
    if s.get("apt"):
        return "Termin heute" if n == 0 else "Termin morgen" if n == 1 else f"Termin in {n} Tagen" if n > 1 else "Termin war gestern" if n == -1 else f"Termin war vor {-n} Tagen"
    if s.get("voll"):
        return f"nach {_n(s['zahl'])} {_EIN.get(((t or {}).get('zae') or {}).get('typ'), 'Fahrten')} fällig"
    if n > 0:
        return ("voraussichtlich " if s.get("gesch") else "") + ("morgen fällig" if n == 1 else f"in {n} Tagen fällig")
    return "heute fällig" if n == 0 else "seit gestern fällig" if n == -1 else f"seit {-n} Tagen fällig"


def _anmelden(t: dict[str, Any], s: dict[str, Any]) -> bool:
    return bool(t.get("pro")) and not t.get("apt") and s["st"] == "soon"


def knoepfe(faellig: list[tuple[dict[str, Any], dict[str, Any]]], bald: list[tuple[dict[str, Any], dict[str, Any]]]) -> list[tuple[str, str]]:
    """Knöpfe zur Meldung: „OK“ erledigt, „SP“ später, „AN“ beim Fachbetrieb angemeldet."""
    alle = faellig or bald
    if not faellig and len(bald) == 1:
        t, s = bald[0]
        if s.get("apt"):
            return []
        if _anmelden(t, s):
            return [("AN", "Angemeldet"), ("SP", f"In {SPAETER_TAGE} Tagen")]
    ok = "Fällige erledigt" if faellig and bald else "Erledigt" if len(alle) == 1 else "Alles erledigt" if faellig else ""
    return [*([("OK", ok)] if ok else []), ("SP", f"In {SPAETER_TAGE} Tagen")]


def text(faellig: list[tuple[dict[str, Any], dict[str, Any]]], bald: list[tuple[dict[str, Any], dict[str, Any]]]) -> tuple[str, str]:
    """Titel und Text für eine Meldung. Beide Listen enthalten (Termin, Ampel)."""
    alle = faellig or bald
    if len(faellig) + len(bald) == 1:
        t, s = alle[0]
        if s.get("apt") and s["days"] >= 0:
            return f"{t['name']}: {wann(s)}", " · ".join(x for x in ((t["apt"].get("z") or ""), t.get("area"), t.get("note")) if x) or "Der Fachbetrieb kommt"
        last = date.fromisoformat(t["last"]).strftime("zuletzt %d.%m.%Y") if t.get("last") else ""
        an = _anmelden(t, s)
        rest = " · ".join(x for x in (t.get("area"), "Fachbetrieb" if t.get("pro") and not an else "", last) if x)
        titel = f"{t['name']} anmelden" if an else f"{t['name']}: {wann(s, t)}"
        return titel, "\n".join(x for x in (f"Fällig am {date.fromisoformat(s['due']).strftime('%d.%m.%Y')}, noch nicht angemeldet" if an else "", rest, t.get("note")) if x) or "Wartung im Haus"
    if len(faellig) == 1:
        titel = f"{faellig[0][0]['name']}: {wann(faellig[0][1], faellig[0][0])}"
    else:
        titel = f"{len(faellig)} Wartungen sind fällig" if faellig else f"{len(bald)} Wartungen stehen bald an"
    name = lambda t, s: t["name"] + (" anmelden" if _anmelden(t, s) else "")  # noqa: E731
    z = [f"• {t['name']}: {wann(s, t)}" for t, s in (faellig if len(faellig) > 1 else [])]
    if bald and faellig:
        z.append("Bald: " + ", ".join(f"{name(t, s)} {wann(s, t).removesuffix(' fällig')}" for t, s in bald[:4]) + (f" und {len(bald) - 4} weitere" if len(bald) > 4 else ""))
    elif bald:
        z = [f"• {name(t, s)}: {wann(s, t)}" for t, s in bald]
    if len(z) > 8:
        z = [*z[:7], f"und {len(z) - 7} weitere"]
    return titel, "\n".join(z)


def zeile(faellig: list[tuple[dict[str, Any], dict[str, Any]]]) -> str | None:
    """Eine Zeile für das Morgen-Briefing, nur was fällig ist."""
    if not faellig:
        return None
    if len(faellig) == 1:
        return f"🔧 {faellig[0][0]['name']}: {wann(faellig[0][1], faellig[0][0])}"
    return f"🔧 {len(faellig)} Wartungen fällig: " + ", ".join(t["name"] for t, _ in faellig[:3]) + (f" (+{len(faellig) - 3} weitere)" if len(faellig) > 3 else "")
