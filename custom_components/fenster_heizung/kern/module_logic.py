"""Modul-Katalog und Ein/Aus-Abfrage (rein, ohne Home Assistant, damit sich alles testen lässt).

Bisher stand die Liste der Module an drei Stellen: stats_logic.MODULE_KEYS, fehler_logic.MOD_KEYS und die Oberfläche (MODS in 02-konstanten.js);
der Ein/Aus-Zustand liegt in wasser.py (modules["on"]). Dieser Katalog ist die gemeinsame Quelle für den neuen Kern.
"""
from __future__ import annotations

from typing import Any

FREI, SPONSOR, MAX = "frei", "sponsor", "max"

# Kurzzeichen -> (Nummer, Name, nötige Stufe). Kurzzeichen wie in der Oberfläche und in modules["on"].
KATALOG: dict[str, tuple[int, str, str]] = {
    "fh": (1, "Fenster & Heizung", FREI),
    "ww": (2, "Warmwasser & Zirkulation", FREI),
    "en": (3, "Energie-Übersicht", FREI),
    "gs": (4, "Gerätestrom", FREI),
    "lu": (5, "Lüftung & Raumluft", FREI),
    "rb": (6, "Rollläden & Beschattung", FREI),
    "wp": (7, "Wärmepumpe", FREI),
    "ev": (8, "Elektroauto & Wallbox", FREI),
    "wx": (9, "Wetter & Warnungen", FREI),
    "ga": (10, "Garten & Bewässerung", FREI),
    "sf": (11, "Rauch- & Sicherheitsmelder", FREI),
    "pl": (12, "Pool & Sauna", FREI),
    "bt": (13, "Batteriespeicher-Planung", FREI),
    "dt": (14, "Dynamischer Stromtarif", FREI),
    "wa": (15, "Wartung & Erinnerungen", FREI),
    "sp": (16, "Solar-Prognose", FREI),
    "mu": (17, "Müllabfuhr", FREI),
    "li": (18, "Licht & Lampen", FREI),
    "ef": (19, "Hausfluss", SPONSOR),
    "abrechnung": (20, "Abrechnungen", FREI),
    "saugroboter": (21, "Saugroboter", FREI),
}

RANG = {FREI: 0, SPONSOR: 1, MAX: 2}


def bekannt(key: Any) -> bool:
    return isinstance(key, str) and key in KATALOG


def nummer(key: str) -> int | None:
    return KATALOG[key][0] if bekannt(key) else None


def name(key: str) -> str:
    return KATALOG[key][1] if bekannt(key) else ""


def key_von_nummer(n: int) -> str | None:
    for k, (nr, _n, _s) in KATALOG.items():
        if nr == n:
            return k
    return None


def ist_aktiv(on: Any, key: str) -> bool:
    """Nur ein echtes True zählt (wie in der bisherigen Statistik); unbekannte Schlüssel sind nie aktiv."""
    return bool(bekannt(key) and isinstance(on, dict) and on.get(key) is True)


def aktive(on: Any) -> list[str]:
    """Kurzzeichen der eingeschalteten Module, sortiert nach Modulnummer."""
    return sorted((k for k in KATALOG if ist_aktiv(on, k)), key=lambda k: KATALOG[k][0])


def stufe_reicht(tier: str, noetig: str) -> bool:
    """Reicht die Stufe des Nutzers (frei, sponsor, max; leer = frei) für die nötige Stufe?"""
    return RANG.get(tier or FREI, 0) >= RANG.get(noetig or FREI, 0)


def darf_nutzen(key: str, tier: str) -> bool:
    return bekannt(key) and stufe_reicht(tier, KATALOG[key][2])
