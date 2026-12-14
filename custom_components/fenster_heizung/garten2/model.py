"""Datenmodell Version 2 des Gartens (Modul 10): leerer Garten, Grenzen und Hilfen. Ohne Home-Assistant-Importe."""
from __future__ import annotations

from typing import Any

VERSION = 2
RASTER = 0.1                 # alle Maße und Positionen liegen auf 10 cm
GARTEN_MIN, GARTEN_MAX = 5.0, 100.0   # Breite und Tiefe des Grundstücks in Metern
MAX_ELEMENTE = 400
MAX_LEITUNGEN = 300
MAX_ZONEN = 12
MAX_PUNKTE = 50
MAX_PFLANZEN = 20            # Einträge je Element
MENGE_MAX = 999
NAME_MAX = 40
SAISONS = ("auto", "sommer", "fruehling", "herbst", "winter")
LEITUNG_ARTEN = ("haupt", "zone", "abzweig")
VERLEGUNG = ("ober", "unter")
MATERIAL = ("pe32", "pe25", "tropf16", "schlauch")
TIEFE_MAX = 1.5              # Meter unter der Erde
DREHUNG_SCHRITT = 15         # Grad


def leerer_garten(breite: float = 22.0, tiefe: float = 15.0) -> dict[str, Any]:
    return {"version": VERSION, "garten": {"breite": breite, "tiefe": tiefe, "saison": "auto", "steuerung": False}, "elemente": [], "leitungen": [], "zonen": []}


def raster(v: float) -> float:
    """Rundet auf das 10-cm-Raster."""
    return round(round(v / RASTER) * RASTER, 1)
