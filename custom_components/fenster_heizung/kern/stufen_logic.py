"""Kanäle und Stufen (rein, ohne Home Assistant).

Kanal einer Version:  stable (2026.11.5.9) · beta (2026.12.1b36) · next (2027.1.1n1, Neuaufbau)
Zugang je Kanal:
  stable  für alle frei
  beta    Sponsor Max sofort, Sponsor 3 Tage nach Erscheinen, sonst gesperrt  (heute: 12o-beta-sperre.js, nur Oberfläche)
  next    nur Sponsor Max, nie für Sponsor oder ohne Sponsoring
Ergebnis von zugang(): "" = frei · "sp" = Sponsor, noch nicht frei (nur beta) · "none" = gesperrt
"""
from __future__ import annotations

import re
from typing import Any

SPONSOR_TAGE = 3
_BETA = re.compile(r"b\d+$")
_NEXT = re.compile(r"[nx]\d+$")  # x = next2 (Neuaufbau-Zweig, intern) zählt wie next


def kanal(version: Any) -> str:
    v = str(version or "").strip().lstrip("vV")
    if _NEXT.search(v):
        return "next"
    if _BETA.search(v):
        return "beta"
    return "stable"


def zugang(version: Any, tier: str, aktiv: bool = True, erschienen_ms: float | None = None, jetzt_ms: float | None = None,
           tage: int = SPONSOR_TAGE) -> str:
    """Wer darf diese installierte Version nutzen?

    tier: "" (ohne Sponsoring) · "sponsor" · "max" (Entwickler-Zugang zählt als max).
    aktiv: Sponsoring ist gültig. erschienen_ms / jetzt_ms: Erscheinungszeit und Internetzeit in ms (nur für beta).
    Fehlt bei beta die Erscheinungszeit, bleibt die Version für Sponsoren gesperrt ("sp").
    """
    k = kanal(version)
    if k == "stable":
        return ""
    if aktiv and tier == "max":
        return ""
    if k == "next":
        return "none"
    if not aktiv or tier not in ("sponsor", "max"):
        return "none"
    if erschienen_ms is None or jetzt_ms is None:
        return "sp"
    return "" if jetzt_ms >= erschienen_ms + tage * 86400000 else "sp"


def restzeit_ms(erschienen_ms: float | None, jetzt_ms: float | None, tage: int = SPONSOR_TAGE) -> int:
    """Verbleibende Zeit bis zur Freigabe für Sponsoren (0 = frei oder unbekannt)."""
    if erschienen_ms is None or jetzt_ms is None:
        return 0
    return max(0, int(erschienen_ms + tage * 86400000 - jetzt_ms))
