"""Zugang zu den Zusatz-Elementen (Sponsoren) im neuen Garten (Modul 10, Datenmodell 2). Reine Logik ohne Home-Assistant-Importe.

Das Grundangebot (``basis``) steht allen offen. Zusatz-Elemente darf nur anlegen, wer Sponsor ist. Was schon im Garten steht,
bleibt erhalten und bearbeitbar, auch wenn das Sponsoring endet. Nur NEUE Zusatz-Elemente werden ohne Sponsoring abgelehnt.
"""
from __future__ import annotations

from typing import Any

from .katalog import KATALOG
from .pruefen import GartenFehler


def neue_zusatz_elemente(alt: dict[str, Any], neu: dict[str, Any]) -> list[str]:
    """Namen der Zusatz-Elemente, die im neuen Garten dazugekommen sind (Kennung oder Typ neu)."""
    vorher = {e["id"]: e["typ"] for e in alt.get("elemente", [])}
    typen = {e["typ"] for e in neu.get("elemente", []) if not KATALOG[e["typ"]]["basis"] and vorher.get(e["id"]) != e["typ"]}
    return sorted(KATALOG[t]["name"] for t in typen)


def sponsor_pruefen(alt: dict[str, Any], neu: dict[str, Any], sponsor: bool) -> None:
    if sponsor:
        return
    namen = neue_zusatz_elemente(alt, neu)
    if namen:
        raise GartenFehler("Zusatz-Elemente sind für Sponsoren: " + ", ".join(namen))
