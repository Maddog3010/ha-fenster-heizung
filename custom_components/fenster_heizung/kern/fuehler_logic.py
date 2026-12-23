"""Modul 1 (2027.1.1n6): Lebenszeichen von Raumfühlern und Fensterkontakten – reine Rechnung ohne Home Assistant.

Raumfühler: Bleibt eine Batterie leer, steht der letzte Wert in Home Assistant oft einfach weiter da. Deshalb zählt, wann sich der
Fühler (oder ein anderer Messwert desselben Geräts) zuletzt gemeldet hat. Ab Werk gilt er nach drei Stunden als ausgefallen. Meldet
sich ein Gerät von Natur aus seltener, wächst die Grenze mit: doppelt so lang wie die zweitlängste der letzten Pausen, höchstens
zwölf Stunden. Die längste zählt nicht mit, damit ein einzelner Ausfall die Grenze nicht verschiebt.

Fensterkontakt: „nicht verfügbar“ heißt nicht „zu“. War das Fenster zuletzt offen, gilt es noch 30 Minuten als offen.
"""
from __future__ import annotations

GRENZE_MIN = 3 * 3600.0
GRENZE_MAX = 12 * 3600.0
PAUSE_AB = 3600.0  # kürzere Pausen sind normal und werden nicht gemerkt
PAUSEN = 8  # so viele lange Pausen werden gemerkt
KONTAKT_HALT = 30 * 60.0


def grenze(pausen: list[float]) -> float:
    """Ab wann (Sekunden) gilt ein Fühler als ausgefallen?"""
    lang = sorted(pausen, reverse=True)
    return min(GRENZE_MAX, max(GRENZE_MIN, 2 * lang[1] if len(lang) > 1 else 0.0))


def merke(pausen: list[float], pause: float) -> list[float]:
    """Eine beendete Funkstille merken (nur lange zählen)."""
    return [*pausen, round(pause)][-PAUSEN:] if pause >= PAUSE_AB else pausen


def alt(seit: float | None, pausen: list[float]) -> bool:
    """`seit` = Sekunden seit dem letzten Lebenszeichen; None = unbekannt, dann wird nichts behauptet."""
    return seit is not None and seit > grenze(pausen)


def kontakt_offen(zustand: str | None, letzter: bool | None, weg_seit: float | None) -> bool:
    """Gilt das Fenster als offen? `letzter` = letzter echter Stand, `weg_seit` = Sekunden ohne Verbindung."""
    if zustand in ("on", "open"):
        return True
    if zustand in (None, "unavailable", "unknown"):
        return bool(letzter) and (weg_seit is None or weg_seit < KONTAKT_HALT)
    return False
