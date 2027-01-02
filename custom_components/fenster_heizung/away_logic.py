"""Modul 8 · Laden unterwegs: eigene Einträge prüfen und bereinigen – ohne Home Assistant."""
from __future__ import annotations

import re
from typing import Any

MAX_ROWS = 300
_ID = re.compile(r"^[0-9a-z]{1,16}$")
_DATE = re.compile(r"^\d{4}-\d\d-\d\d$")


def _num(v: Any, lo: float, hi: float) -> float | None:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if lo <= x <= hi and x == x else None


def clean_text(t: Any) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f<>]", " ", str(t or ""))).strip()[:60]


def clean_away(data: Any) -> dict[str, Any]:
    """Gespeicherte oder gesendete Daten auf bekannte Felder und sinnvolle Grenzen bringen."""
    d = data if isinstance(data, dict) else {}
    home = _num(d.get("home"), 5, 99)
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    for r in (d.get("rows") or [])[-MAX_ROWS:]:
        if not isinstance(r, dict):
            continue
        rid, day = str(r.get("id") or ""), str(r.get("d") or "")
        kwh, eur, km = _num(r.get("kwh"), 0.001, 500), _num(r.get("eur"), 0, 1000), _num(r.get("km") or 0, 0, 5000)
        if not _ID.match(rid) or rid in seen or not _DATE.match(day) or kwh is None or eur is None or km is None:
            continue
        seen.add(rid)
        rows.append({"id": rid, "d": day, "o": clean_text(r.get("o")), "kwh": round(kwh, 2), "eur": round(eur, 2), "km": int(round(km)), **({"veh": v} if (v := clean_text(r.get("veh"))[:30]) else {})})
    return {"home": int(round(home)) if home is not None else 30, "rows": rows}
