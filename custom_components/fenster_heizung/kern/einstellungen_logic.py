"""Einstellungs-Katalog und gemeinsamer Speicherweg (Einstellungen 3.0, Stufe E3) – reine Logik, ohne Home Assistant.

Module, die hier stehen, lassen ihre Einstellungen über den Kern lesen und ändern:
  settings_get   {modul}                 -> aktuelle Einstellungen
  settings_patch {modul, patch, basis}   -> nur die geänderten Felder, dazu der Stand, von dem der Browser ausging

`basis` enthält für jedes geänderte Feld den Wert, den der Browser beim Bearbeiten gesehen hat. Hat sich genau dieses Feld
inzwischen woanders geändert (zweites Gerät, Automatik), wird nicht überschrieben, sondern ein Konflikt gemeldet.
Die Module selbst bleiben zuständig für das Prüfen und Bereinigen der Werte (ihr async_set).
"""
from __future__ import annotations

import json
from typing import Any

# Kurzzeichen -> (Manager-Schlüssel in hass.data, Name). Pilot: Modul 8 und Modul 17.
ANBIETER: dict[str, tuple[str, str]] = {
    "ev": ("wallbox", "Elektroauto & Wallbox"),
    "mu": ("muell", "Müllabfuhr"),
    # E4: weitere Module mit eigenem Manager, deren async_set fehlende Felder behält
    "wx": ("wetter", "Wetter & Warnungen"),
    "sf": ("sicherheit", "Rauch- & Sicherheitsmelder"),
    "dt": ("tarif", "Dynamischer Stromtarif"),
    "sp": ("solar", "Solar-Prognose"),
    "lg": ("sponsor", "Sponsor-Lounge"),  # Lounge 2.0 (L2): Extras und Aussehen
}

# Felder, die über diesen Weg nie geschrieben werden (gehören einem anderen Modul)
GESPERRT: dict[str, frozenset[str]] = {
    "sf": frozenset({"plan"}),  # den Grundriss-Plan schreibt nur der Baukasten in Modul 0
}

MAX_FELDER = 200
MAX_BYTES = 256_000


def bekannt(modul: str) -> bool:
    return modul in ANBIETER


def manager_key(modul: str) -> str:
    return ANBIETER[modul][0]


def name(modul: str) -> str:
    return ANBIETER[modul][1] if modul in ANBIETER else modul


def norm(v: Any) -> str:
    """Vergleichsform: gleiche Inhalte ergeben denselben Text, egal in welcher Reihenfolge die Schlüssel stehen."""
    try:
        return json.dumps(v, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    except (TypeError, ValueError):
        return repr(v)


def pruefe_patch(patch: Any) -> str | None:
    """Fehlertext oder None, wenn der Patch die Form hat, die der Kern annimmt."""
    if not isinstance(patch, dict):
        return "Änderungen fehlen"
    if not patch:
        return "Keine Änderungen"
    if len(patch) > MAX_FELDER:
        return "Zu viele Änderungen auf einmal"
    if any(not isinstance(k, str) or not k or len(k) > 60 for k in patch):
        return "Ungültiger Feldname"
    try:
        if len(json.dumps(patch, ensure_ascii=False)) > MAX_BYTES:
            return "Änderungen zu groß"
    except (TypeError, ValueError):
        return "Änderungen nicht lesbar"
    return None


def gesperrt(modul: str, patch: dict[str, Any]) -> list[str]:
    return sorted(k for k in patch if k in GESPERRT.get(modul, frozenset()))


def konflikte(aktuell: dict[str, Any], patch: dict[str, Any], basis: dict[str, Any] | None) -> list[str]:
    """Felder, die sich seit dem Öffnen woanders geändert haben – und nicht schon auf den gewünschten Wert."""
    if not basis:
        return []
    out = []
    for k in patch:
        if k not in basis or basis[k] is None:
            continue  # ohne Ausgangswert keine Prüfung (Feld war im Browser noch nicht bekannt)
        jetzt = norm(aktuell.get(k))
        if jetzt != norm(basis[k]) and jetzt != norm(patch[k]):
            out.append(k)
    return sorted(out)


def wirksam(aktuell: dict[str, Any], patch: dict[str, Any]) -> dict[str, Any]:
    """Nur die Felder, die wirklich anders sind als jetzt."""
    return {k: v for k, v in patch.items() if norm(aktuell.get(k)) != norm(v)}


def geaendert(alt: dict[str, Any], neu: dict[str, Any]) -> list[str]:
    """Felder, die nach dem Speichern anders sind (für Protokoll und Antwort)."""
    return sorted(k for k in set(alt) | set(neu) if norm(alt.get(k)) != norm(neu.get(k)))
