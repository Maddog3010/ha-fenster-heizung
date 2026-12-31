"""Modul 15, Schritt W2: Wann ist ein Termin fällig? Reine Rechnung ohne Home Assistant.

Arten: „zeit“ (alle 6 Monate ab der letzten Erledigung), „monat“ (immer am 15. Oktober, wandert nicht) und „zaehler“ (nur nach Nutzung).
Bei „zeit“ und „monat“ kann ein Zähler dazukommen, dann gilt, was zuerst eintritt. Aus der Nutzung seit der letzten Erledigung entsteht ein geschätztes Datum.

Zähler am Termin: {"typ", "id", "ziel", "stand", "ab", "zu"}: `stand` = Zählerstand bei der letzten Erledigung, `ab` = seit wann gezählt wird, `zu` = zuletzt gelesen.
"""
from __future__ import annotations

import calendar
import math
import re
from datetime import date, timedelta
from typing import Any

ARTEN = ("zeit", "monat", "zaehler")
# Typ → (kleinster, größter Wert, Vorgabe, Einzahl, Mehrzahl, Muster der Kennung)
TYPEN: dict[str, tuple[int, int, int, str, str, str]] = {
    "laeufe": (1, 5000, 50, "Lauf", "Läufen", r"[A-Za-z0-9_\-]{1,40}"),
    "stunden": (1, 100_000, 1000, "Stunde", "Stunden", r"[A-Za-z0-9_\-]{1,40}|sensor\.[a-z0-9_]{1,80}"),
    "km": (100, 200_000, 15_000, "km", "km", r"[A-Za-z0-9_\-]{1,40}"),
    "fahrten": (10, 100_000, 5000, "Fahrt", "Fahrten", r"cover\.[a-z0-9_]{1,80}"),
}
MIN_TAGE = 14        # vorher ist eine Schätzung geraten
MAX_VORAUS = 3650
FRUEH_TAGE = 60      # so viele Tage vor dem festen Termin zählt eine Erledigung schon für ihn
APT_BALD = 7
PRO_LEAD = 42        # Fachbetrieb: früher erinnern, damit Zeit zum Anmelden bleibt


def _tag(v: Any) -> date | None:
    try:
        s = str(v or "")
        return date.fromisoformat(s) if re.fullmatch(r"(19|20)\d\d-\d\d-\d\d", s) else None
    except ValueError:
        return None


def _zahl(v: Any) -> float | None:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return round(x, 2) if math.isfinite(x) and abs(x) < 1e9 else None


def clean_zae(raw: Any, alt: Any = None) -> dict[str, Any] | None:
    """Zähler aus der Oberfläche. `stand`, `ab` und `zu` kommen nie von dort, sondern vom bisherigen Termin mit derselben Quelle."""
    if not isinstance(raw, dict) or raw.get("typ") not in TYPEN or not re.fullmatch(TYPEN[raw["typ"]][5], str(raw.get("id") or "")):
        return None
    lo, hi, vor = TYPEN[raw["typ"]][:3]
    z = _zahl(raw.get("ziel"))
    out: dict[str, Any] = {"typ": raw["typ"], "id": str(raw["id"]), "ziel": int(max(lo, min(hi, z))) if z is not None else vor, "stand": None, "ab": "", "zu": None}
    if isinstance(alt, dict) and (alt.get("typ"), alt.get("id")) == (out["typ"], out["id"]):
        out.update(stand=_zahl(alt.get("stand")), ab=str(alt.get("ab") or "") if _tag(alt.get("ab")) else "", zu=_zahl(alt.get("zu")))
    return out


def aus_schema1(raw: dict[str, Any]) -> dict[str, Any]:
    """Bis 2027.1.1n42 stand der Rollladen-Zähler flach am Termin („cov“, „ziel“, „stand“)."""
    if "zae" in raw or not raw.get("cov"):
        return raw
    st = _zahl(raw.get("stand"))
    z = {"typ": "fahrten", "id": raw["cov"], "ziel": raw.get("ziel"), "stand": st if st is not None and st >= 0 else None, "ab": str(raw.get("last") or raw.get("created") or "")[:10], "zu": None}
    return {**{k: v for k, v in raw.items() if k not in ("cov", "ziel", "stand")}, "zae": z}


def schluessel(t: dict[str, Any]) -> str:
    z = t.get("zae")
    return f"{z['typ']}:{z['id']}" if z else ""


def lesen(z: dict[str, Any], zahl: float | None) -> None:
    """Neuen Zählerstand übernehmen. Ist er auf weniger als die Hälfte gefallen, hat er neu begonnen: Was schon gezählt war, bleibt erhalten."""
    if zahl is None:
        return
    if z["stand"] is None:
        z["stand"] = zahl
    elif z["zu"] is not None and zahl < z["zu"] / 2:
        z["stand"] = round(zahl - max(0.0, z["zu"] - z["stand"]), 2)
    z["zu"] = zahl


def gezaehlt(t: dict[str, Any], zahl: float | None = None) -> float | None:
    """Nutzung seit der letzten Erledigung. Antwortet die Quelle gerade nicht, gilt der zuletzt gelesene Stand."""
    z = t.get("zae")
    if not z:
        return None
    z = dict(z)
    lesen(z, zahl)
    return None if z["zu"] is None or z["stand"] is None else max(0.0, round(z["zu"] - z["stand"], 2))


def prognose(t: dict[str, Any], n: float | None, today: date) -> date | None:
    z, ab = t.get("zae"), _tag((t.get("zae") or {}).get("ab"))
    if not z or not n or ab is None or (today - ab).days < MIN_TAGE:
        return None
    tage = max(1, math.ceil((z["ziel"] - n) / (n / (today - ab).days)))
    return today + timedelta(days=tage) if tage <= MAX_VORAUS else None


def im_jahr(jahr: int, monat: int, tag: int) -> date:
    return date(jahr, monat, min(tag, calendar.monthrange(jahr, monat)[1]))


def fester(t: dict[str, Any]) -> date | None:
    """Nächster fester Tag im Jahr. Wer zu spät dran ist, verschiebt ihn nicht; wer bis zu FRUEH_TAGE früher fertig ist, hat ihn erledigt."""
    mon, tag, every = int(t.get("mon") or 1), int(t.get("mtag") or 1), max(1, int(t.get("every") or 1))
    last = _tag(t.get("last"))
    if last is None:
        d = _tag(t.get("created")) or _tag(t.get("first"))
        if d is None:
            return None
        n = im_jahr(d.year, mon, tag)
        return n if n >= d else im_jahr(d.year + 1, mon, tag)
    bis = last + timedelta(days=FRUEH_TAGE)
    erfuellt = im_jahr(bis.year, mon, tag)
    if erfuellt > bis:
        erfuellt = im_jahr(bis.year - 1, mon, tag)
    return im_jahr(erfuellt.year + every, mon, tag)


def clean_apt(raw: Any) -> dict[str, str] | None:
    """Beim Fachbetrieb angemeldet: {"d": Tag oder leer, "z": Uhrzeit als Text}."""
    if not isinstance(raw, dict):
        return None
    d = _tag(raw.get("d"))
    return {"d": d.isoformat() if d else "", "z": re.sub(r"\s+", " ", str(raw.get("z") or "")).strip()[:30]}
