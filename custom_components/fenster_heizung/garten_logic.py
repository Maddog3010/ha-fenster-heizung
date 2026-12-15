"""Modul 10 (Garten & Bewässerung) · Build 2: Bauen in 3D. Prüfen und Aufräumen der Gartendaten (reine Rechenlogik, schaltet nichts)."""
from __future__ import annotations

import re
from typing import Any

BREITE = 12.0   # Länge des Grundstücks in Metern (x)
TIEFE = 8.2     # Tiefe des Grundstücks in Metern (y)
MAX_EL = 120
RASTER = 0.1

# Typ: (Breite, Tiefe, Höhe) als Voreinstellung, Minimum und Maximum je Maß, blockierend (darf sich nicht mit anderen überschneiden)
TYPEN: dict[str, dict[str, Any]] = {
    "haus": {"std": (3.0, 2.7, 2.6), "mn": (1.0, 1.0, 1.0), "mx": (8.0, 8.0, 8.0), "block": True},
    "hochbeet": {"std": (3.4, 1.2, 0.7), "mn": (0.5, 0.5, 0.2), "mx": (6.0, 3.0, 1.2), "block": True},
    "gewaechshaus": {"std": (3.0, 2.9, 2.4), "mn": (1.5, 1.5, 1.5), "mx": (6.0, 6.0, 3.5), "block": True},
    "zisterne": {"std": (1.4, 1.4, 2.4), "mn": (0.6, 0.6, 0.8), "mx": (3.0, 3.0, 4.0), "block": True},
    "obstbaum": {"std": (1.6, 1.6, 2.6), "mn": (0.6, 0.6, 1.0), "mx": (4.0, 4.0, 6.0), "block": True},
    "regner": {"std": (0.3, 0.3, 0.2), "mn": (0.2, 0.2, 0.1), "mx": (0.6, 0.6, 0.6), "block": False},
    "tropfbeet": {"std": (3.0, 1.0, 0.1), "mn": (0.5, 0.3, 0.05), "mx": (8.0, 4.0, 0.3), "block": False},
    "pumpe": {"std": (0.7, 0.5, 0.5), "mn": (0.3, 0.3, 0.2), "mx": (1.5, 1.5, 1.2), "block": True},
    "ventil": {"std": (0.3, 0.3, 0.3), "mn": (0.2, 0.2, 0.2), "mx": (0.6, 0.6, 0.6), "block": False},
    "verteiler": {"std": (1.5, 0.55, 0.42), "mn": (0.5, 0.3, 0.2), "mx": (3.0, 1.0, 1.0), "block": True},
    "sensor": {"std": (0.2, 0.2, 0.6), "mn": (0.1, 0.1, 0.2), "mx": (0.5, 0.5, 1.5), "block": False},
}
ZONEN = (0, 1, 2, 3, 4)   # 0 = keine Zone
_ID = re.compile(r"^[A-Za-z0-9_-]{1,16}$")


class GartenFehler(ValueError):
    def __init__(self, code: str, text: str) -> None:
        super().__init__(text)
        self.code = code
        self.text = text


def _r(v: Any, lo: float, hi: float, std: float) -> float:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return std
    if f != f:   # NaN
        return std
    return round(round(min(hi, max(lo, f)) / RASTER) * RASTER, 1)


def clean_el(raw: Any) -> dict[str, Any] | None:
    """Ein Element prüfen: unbekannte Typen fliegen raus, Maße werden ins Raster und in die Grenzen gesetzt."""
    if not isinstance(raw, dict):
        return None
    t = raw.get("t")
    spec = TYPEN.get(t) if isinstance(t, str) else None
    eid = raw.get("id")
    if spec is None or not isinstance(eid, str) or not _ID.match(eid):
        return None
    w = _r(raw.get("w"), spec["mn"][0], spec["mx"][0], spec["std"][0])
    d = _r(raw.get("d"), spec["mn"][1], spec["mx"][1], spec["std"][1])
    h = _r(raw.get("h"), spec["mn"][2], spec["mx"][2], spec["std"][2])
    x = _r(raw.get("x"), 0.0, max(0.0, BREITE - w), 0.0)
    y = _r(raw.get("y"), 0.0, max(0.0, TIEFE - d), 0.0)
    z = raw.get("z")
    z = z if isinstance(z, int) and not isinstance(z, bool) and z in ZONEN else 0
    rot = 90 if raw.get("rot") == 90 else 0
    return {"id": eid, "t": t, "x": x, "y": y, "w": w, "d": d, "h": h, "rot": rot, "z": z}


def ueberlappt(a: dict[str, Any], b: dict[str, Any]) -> bool:
    return a["x"] < b["x"] + b["w"] - 1e-6 and b["x"] < a["x"] + a["w"] - 1e-6 and a["y"] < b["y"] + b["d"] - 1e-6 and b["y"] < a["y"] + a["d"] - 1e-6


def clean_garten(raw: Any) -> dict[str, Any]:
    """Gespeicherte oder gesendete Gartendaten säubern (ohne Überschneidungsprüfung, für das Laden)."""
    els: list[dict[str, Any]] = []
    seen: set[str] = set()
    for e in (raw.get("els") if isinstance(raw, dict) else None) or []:
        c = clean_el(e)
        if c and c["id"] not in seen and len(els) < MAX_EL:
            seen.add(c["id"])
            els.append(c)
    rev = raw.get("rev") if isinstance(raw, dict) else 0
    return {"v": 1, "rev": rev if isinstance(rev, int) and not isinstance(rev, bool) and rev >= 0 else 0, "els": els}


def pruefe_speichern(raw_els: Any) -> list[dict[str, Any]]:
    """Beim Speichern streng: zu viele Elemente, ungültige Einträge und Überschneidungen werden abgelehnt."""
    if not isinstance(raw_els, list):
        raise GartenFehler("ungueltig", "Die Gartendaten sind keine Liste")
    if len(raw_els) > MAX_EL:
        raise GartenFehler("zu_viele", f"Es sind höchstens {MAX_EL} Bausteine möglich")
    els: list[dict[str, Any]] = []
    for e in raw_els:
        c = clean_el(e)
        if c is None:
            raise GartenFehler("ungueltig", "Ein Baustein ist ungültig")
        if any(c["id"] == o["id"] for o in els):
            raise GartenFehler("doppelt", "Ein Baustein kommt doppelt vor")
        els.append(c)
    blk = [e for e in els if TYPEN[e["t"]]["block"]]
    for i, a in enumerate(blk):
        for b in blk[i + 1:]:
            if ueberlappt(a, b):
                raise GartenFehler("ueberlappt", "Zwei Bausteine überschneiden sich")
    return els
