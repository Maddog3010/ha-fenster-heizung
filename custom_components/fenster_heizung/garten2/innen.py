"""Innenleben verlegbarer Elemente (Modul 10, Großansicht und Reiter „Verlegen“).

Ein Hochbeet, Beet oder Gewächshaus kann ein Feld ``innen`` haben: Reihen mit Tropfschlauch, Tropfer-Raster,
Zuleitung, Bodensensor und beim Gewächshaus Sprühnebel, Lüfter und Klimasensor. Hier stehen Prüfung, Standardwerte,
Kennzahlen (Rohr in Metern, Tropfer, Durchfluss) und die Vorlagen. Reine Python-Logik ohne Home Assistant.
"""
from __future__ import annotations

import math
from typing import Any


# Typ -> Art der Verlegung
class GartenFehler(ValueError):
    """Wird von pruefen.py durch die eigene Fehlerklasse ersetzt (siehe dort), damit es keinen Ringimport gibt."""


VERLEGBAR: dict[str, str] = {
    "hochbeet": "beet", "gemuesefeld": "beet", "erdbeerbeet": "beet", "kartoffelbeet": "beet", "kraeuterbeet": "beet",
    "moorbeet": "beet", "staudenbeet": "beet", "blumenbeet": "beet", "fruehbeet": "beet",
    "gewaechshaus": "haus", "wintergarten": "haus",
}
SEITEN = ("links", "rechts")
REIHEN_MAX = 12
NEBEL_MAX = 20
NEBEL_LPM = 0.07          # eine Nebeldüse braucht rund 4 l/h
TROPFER_MAX_JE_REIHE = 400


def verlegbar(typ: str) -> bool:
    return typ in VERLEGBAR


def _laenge_quer(b: float, t: float) -> tuple[float, float]:
    """Reihen laufen entlang der langen Seite. Liefert (Länge der Reihen, Breite quer dazu)."""
    return (max(b, t), min(b, t))


def standard(typ: str, b: float, t: float) -> dict[str, Any]:
    """Sinnvolle Verlegung für ein neues Element: etwa alle 40 cm eine Reihe, Tropfer alle 30 cm mit 2 l/h."""
    _, q = _laenge_quer(b, t)
    if VERLEGBAR.get(typ) == "haus":
        beete = 2 if q >= 2.2 else 1
        return {"reihen": 2, "tropfer": 0.3, "lph": 2.0, "zuleitung": "rechts", "sensor": True, "beete": beete,
                "nebel": max(2, min(NEBEL_MAX, int(max(b, t)))), "luefter": True, "klima": True}
    return {"reihen": max(1, min(REIHEN_MAX, round(q / 0.4))), "tropfer": 0.3, "lph": 2.0, "zuleitung": "links", "sensor": False,
            "beete": 1, "nebel": 0, "luefter": False, "klima": False}


def _zahl(v: Any, name: str, lo: float, hi: float, ganz: bool = False) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        raise GartenFehler(f"{name}: Zahl erwartet")
    if ganz and int(v) != v:
        raise GartenFehler(f"{name}: ganze Zahl erwartet")
    if not lo <= v <= hi:
        raise GartenFehler(f"{name}: erlaubt sind {lo:g} bis {hi:g}")
    return int(v) if ganz else round(float(v), 2)


def clean_innen(raw: Any, typ: str, b: float, t: float, strict: bool = True) -> dict[str, Any] | None:
    """Prüft das Innenleben. None, wenn das Element keins hat oder nicht verlegbar ist."""
    if raw in (None, {}):
        return None
    if not verlegbar(typ):
        if strict:
            raise GartenFehler("Hier lässt sich nichts verlegen")
        return None
    if not isinstance(raw, dict):
        if strict:
            raise GartenFehler("Verlegung: Objekt erwartet")
        return None
    out = standard(typ, b, t)
    haus = VERLEGBAR[typ] == "haus"
    felder = [("reihen", "Reihen", 1, 4 if haus else REIHEN_MAX, True), ("tropfer", "Tropferabstand", 0.1, 1.0, False),
              ("lph", "Tropfer-Leistung", 0.5, 8.0, False), ("beete", "Beete", 1, 2 if haus else 1, True),
              ("nebel", "Nebeldüsen", 0, NEBEL_MAX if haus else 0, True)]
    for key, name, lo, hi, ganz in felder:
        if key not in raw:
            continue
        try:
            out[key] = _zahl(raw[key], name, lo, hi, ganz)
        except GartenFehler:
            if strict:
                raise
    z = raw.get("zuleitung", out["zuleitung"])
    if z in SEITEN:
        out["zuleitung"] = z
    elif strict:
        raise GartenFehler("Zuleitung: links oder rechts")
    for key in ("sensor", "luefter", "klima"):
        if key in raw:
            if isinstance(raw[key], bool):
                out[key] = raw[key] if (haus or key == "sensor") else False
            elif strict:
                raise GartenFehler("Verlegung: Ja oder Nein erwartet")
    return out


def kennzahlen(typ: str, b: float, t: float, innen: dict[str, Any]) -> dict[str, Any]:
    """Rohr in Metern, Zahl der Tropfer und Durchfluss in l/min für die Verlegung."""
    lang, quer = _laenge_quer(b, t)
    haus = VERLEGBAR.get(typ) == "haus"
    reihen, beete = int(innen["reihen"]), int(innen.get("beete", 1)) if haus else 1
    reihe = max(0.3, lang - (1.3 if haus else 0.35))
    je = min(TROPFER_MAX_JE_REIHE, int(reihe / innen["tropfer"]))
    tropf_m = reihen * beete * reihe
    verteiler = quer * (0.8 if haus else 0.85)
    zuleitung = 1.0 if not haus else 0.6 + lang * 0.15
    nebel = int(innen.get("nebel", 0)) if haus else 0
    nebel_m = lang - 0.6 if nebel else 0.0
    tropfer = je * reihen * beete
    lpm = tropfer * innen["lph"] / 60 + nebel * NEBEL_LPM
    return {"reihen_m": round(tropf_m, 1), "rohr_m": round(verteiler + zuleitung + nebel_m, 1), "gesamt_m": round(tropf_m + verteiler + zuleitung + nebel_m, 1),
            "tropfer": tropfer, "je_reihe": je, "nebel": nebel, "lpm": round(lpm, 2), "reihe_m": round(reihe, 2),
            "abstand": round(quer / (reihen + (0 if haus else 0)) if reihen else quer, 2)}


# Fertige Verlegungen zum Einfügen (Vorschlag 12)
VORLAGEN: list[dict[str, Any]] = [
    {"key": "hb_120_240", "name": "Hochbeet 120 × 240, drei Reihen", "typ": "hochbeet", "b": 2.4, "t": 1.2,
     "innen": {"reihen": 3, "tropfer": 0.3, "lph": 2.0, "zuleitung": "links", "sensor": True}},
    {"key": "hb_80_200", "name": "Hochbeet 80 × 200, zwei Reihen", "typ": "hochbeet", "b": 2.0, "t": 0.8,
     "innen": {"reihen": 2, "tropfer": 0.3, "lph": 2.0, "zuleitung": "links", "sensor": False}},
    {"key": "gem_4", "name": "Gemüsebeet, vier Reihen", "typ": "gemuesefeld", "b": 4.0, "t": 1.6,
     "innen": {"reihen": 4, "tropfer": 0.3, "lph": 2.0, "zuleitung": "links", "sensor": True}},
    {"key": "erdbeer", "name": "Erdbeerbeet, zwei Reihen eng", "typ": "erdbeerbeet", "b": 3.0, "t": 1.0,
     "innen": {"reihen": 2, "tropfer": 0.25, "lph": 1.6, "zuleitung": "links", "sensor": False}},
    {"key": "gh_3_4", "name": "Gewächshaus 3 × 4 mit Nebel", "typ": "gewaechshaus", "b": 4.0, "t": 3.0,
     "innen": {"beete": 2, "reihen": 2, "tropfer": 0.3, "lph": 2.0, "zuleitung": "rechts", "sensor": True, "nebel": 6, "luefter": True, "klima": True}},
    {"key": "gh_2_3", "name": "Gewächshaus 2 × 3, ein Beet", "typ": "gewaechshaus", "b": 3.0, "t": 2.0,
     "innen": {"beete": 1, "reihen": 2, "tropfer": 0.3, "lph": 2.0, "zuleitung": "rechts", "sensor": True, "nebel": 3, "luefter": True, "klima": True}},
]


def vorlagen_fuer(typ: str) -> list[dict[str, Any]]:
    """Vorlagen derselben Art (Beet zu Beet, Gewächshaus zu Gewächshaus)."""
    art = VERLEGBAR.get(typ)
    return [v for v in VORLAGEN if VERLEGBAR.get(v["typ"]) == art]
