"""Raumluft: Taupunkt, Feuchte, Schimmelrisiko, Lüften – eine Rechnung für Modul 1, Entfeuchter, Bericht und Zeugnis (2027.1.1n6).

Reine Rechnung ohne Home Assistant. Magnus-Formel mit 17,62 / 243,12 °C. Die Oberfläche rechnet mit denselben Zahlen (airCalc in
02-konstanten.js) nur noch dort, wo es kein Backend dafür gibt (Messräume); ein Test hält beide gleich.
"""
from __future__ import annotations

import math
from typing import Any

WAND = 0.7          # die kalte Ecke liegt bei 70 % zwischen außen und innen (fRsi 0,7)
WAND_OHNE = 4.0     # ohne Außentemperatur: Wand 4 °C kälter als der Raum
TROCKNER = 0.5      # g/m³, ab hier lohnt sich Lüften


def saettigung(t: float) -> float:
    return 6.112 * math.exp(17.62 * t / (243.12 + t))


def absolut(t: float, rh: float) -> float:
    """Wasser in der Luft in g/m³."""
    return 216.7 * (rh / 100 * saettigung(t)) / (273.15 + t)


def taupunkt(t: float, rh: float) -> float:
    g = math.log(min(max(rh, 1.0), 100.0) / 100) + 17.62 * t / (243.12 + t)
    return 243.12 * g / (17.62 - g)


def lueftdauer(aussen: float | None) -> int:
    """Minuten weit offen, bis die Luft getauscht ist: je kälter, desto kürzer."""
    if aussen is None:
        return 10
    return next((m for bis, m in ((5, 5), (10, 8), (15, 12), (20, 20)) if aussen < bis), 30)


def luft(t: float, rh: float, aussen: float | None, rh_aussen: float | None) -> dict[str, Any]:
    """Stufe 0 gering, 1 erhöht, 2 hoch (Feuchte an der kalten Wand ab 70 bzw. 80 %)."""
    wand = t - WAND_OHNE if aussen is None else aussen + WAND * (t - aussen)
    rw = min(100.0, rh * saettigung(t) / saettigung(wand))
    trockener = True if aussen is None else absolut(aussen, rh_aussen) < absolut(t, rh) - TROCKNER if rh_aussen is not None else aussen < t
    return {"taupunkt": round(taupunkt(t, rh), 1), "wand": round(wand, 1), "wandfeuchte": round(rw), "stufe": 2 if rw >= 80 else 1 if rw >= 70 else 0,
            "lueften_hilft": trockener, "minuten": lueftdauer(aussen)}
