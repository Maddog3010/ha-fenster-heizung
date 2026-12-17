"""Hausspeicher: eine gemeinsame Rechenstelle für einen oder mehrere Batteriespeicher.

Der erste Speicher steht wie bisher in den Haus-Werten (energy.ent.bat/bchg/bdis, bsign, bmode und `soc`),
weitere Speicher liegen als Liste in `energy.bats`. Wer nur einen Speicher hat, bekommt genau die Werte wie vorher.

Ohne Home-Assistant-Abhängigkeiten, damit alles direkt testbar ist.
"""
from __future__ import annotations

import re
from collections.abc import Callable
from typing import Any

MAX_EXTRA = 3  # gespeichert werden bis zu vier Speicher, die Oberfläche bietet zunächst zwei an
IDS = ("b2", "b3", "b4")
_SENSOR = re.compile(r"^sensor\.[a-z0-9_]{1,200}$")


def _ent(v: Any) -> str:
    v = str(v or "").strip().lower()
    return v if _SENSOR.match(v) else ""


def clean_name(v: Any) -> str:
    return re.sub(r"[<>\"'&]", "", str(v or "").strip())[:20]


def clean_cap(v: Any) -> float:
    """Kapazität in kWh, 0 = nicht eingetragen."""
    try:
        x = float(str(v).strip().replace(",", "."))
    except (TypeError, ValueError):
        return 0.0
    return round(x, 2) if 0 < x <= 1000 else 0.0


def clean_bats(raw: Any) -> list[dict[str, Any]]:
    """Weitere Speicher prüfen. Einträge ohne gültige oder mit doppelter Kennung fallen weg."""
    out: list[dict[str, Any]] = []
    for r in raw if isinstance(raw, list) else []:
        if not isinstance(r, dict) or r.get("id") not in IDS or any(x["id"] == r["id"] for x in out):
            continue
        out.append({
            "id": r["id"], "n": clean_name(r.get("n")),
            "mode": "two" if r.get("mode") == "two" else "one",
            "sign": "discharge" if r.get("sign") == "discharge" else "charge",
            "bat": _ent(r.get("bat")), "bchg": _ent(r.get("bchg")), "bdis": _ent(r.get("bdis")),
            "soc": _ent(r.get("soc")), "cap": clean_cap(r.get("cap")),
        })
    return out[:MAX_EXTRA]


def hat_leistung(b: dict[str, Any]) -> bool:
    return bool(b.get("bchg") or b.get("bdis")) if b.get("mode") == "two" else bool(b.get("bat"))


def liste(en: dict[str, Any] | None, soc: str = "") -> list[dict[str, Any]]:
    """Alle Speicher mit Leistungssensor in einheitlicher Form, der erste mit der Kennung „b1“."""
    en = en if isinstance(en, dict) else {}
    ent = en.get("ent") if isinstance(en.get("ent"), dict) else {}
    first = {
        "id": "b1", "n": clean_name(en.get("batn")), "mode": "two" if en.get("bmode") == "two" else "one",
        "sign": "discharge" if en.get("bsign") == "discharge" else "charge",
        "bat": ent.get("bat") or "", "bchg": ent.get("bchg") or "", "bdis": ent.get("bdis") or "", "soc": soc or "", "cap": clean_cap(en.get("bcap")),
    }
    return [b for b in (first, *clean_bats(en.get("bats"))) if hat_leistung(b)]


def leistung(b: dict[str, Any], w: Callable[[str], float | None]) -> tuple[float, float]:
    """(Laden W, Entladen W) eines Speichers. Fehlende Werte zählen als 0."""
    if b["mode"] == "two":
        return max(w(b["bchg"]) or 0.0, 0.0), max(w(b["bdis"]) or 0.0, 0.0)
    v = w(b["bat"]) or 0.0
    v = -v if b["sign"] == "discharge" else v
    return max(v, 0.0), max(-v, 0.0)


def gesamt(einzeln: list[tuple[float, float]]) -> tuple[float, float]:
    """Summe aller Speicher. Lädt einer den anderen, hebt sich dieser Teil auf: Er kommt im Haus nicht an."""
    if len(einzeln) == 1:
        return einzeln[0]
    netto = [c - d for c, d in einzeln]
    s = sum(netto)
    return max(s, 0.0), max(-s, 0.0)


def ladestand(werte: list[tuple[float | None, float]]) -> float | None:
    """Gemeinsamer Ladestand aus (Prozent, Kapazität). Mit allen Kapazitäten gewichtet, sonst einfacher Mittelwert.
    Fehlt ein Wert, gibt es kein Ergebnis – ein halber Ladestand wäre irreführend."""
    if not werte or any(p is None for p, _ in werte):
        return None
    if all(c > 0 for _, c in werte):
        return sum(p * c for p, c in werte) / sum(c for _, c in werte)
    return sum(p for p, _ in werte) / len(werte)


def soc_sensoren(en: dict[str, Any] | None, soc: str = "") -> list[tuple[str, float]]:
    """(Sensor, Kapazität) aller Speicher, für die ein Ladestand eingetragen ist. Ein einzelner Speicher wie bisher."""
    en = en if isinstance(en, dict) else {}
    out = [(soc, clean_cap(en.get("bcap")))] if soc else []
    return out + [(b["soc"], b["cap"]) for b in clean_bats(en.get("bats")) if b["soc"]]


def soc_jetzt(en: dict[str, Any] | None, soc: str, num: Callable[[str], float | None]) -> float | None:
    """Ladestand für Schwellen und Anzeige: ein Speicher = sein Wert, mehrere = gemeinsamer Ladestand."""
    return ladestand([(num(e), c) for e, c in soc_sensoren(en, soc)])
