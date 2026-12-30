"""Speicher-Katalog und Migration (Neuaufbau P1, Schritt 5) – reine Logik, ohne Home Assistant.

Jeder Speicher der Integration steht hier mit seiner Art:
- SICHER:  SafeStore (Sicherungskopien, im externen Backup enthalten)
- EINFACH: normaler Store (Protokolle, Telemetrie-Zustand, selbst schon eine Sicherung)
- GEHEIM:  normaler Store mit Absicht – enthält Schlüssel oder Passwörter und darf nie in Sicherungen oder das externe Backup

`tests/test_kern_speicher.py` liest den Quelltext und schlägt an, wenn ein neuer Speicher fehlt oder ein geheimer
Speicher als SafeStore angelegt wird.
"""
from __future__ import annotations

from typing import Any, Callable

SICHER = "sicher"
EINFACH = "einfach"
GEHEIM = "geheim"

RAUM = "<raum>"  # ein Speicher je Raum (Schlüssel = Eintrags-ID)

KATALOG: dict[str, tuple[str, str]] = {
    **{k: (SICHER, "") for k in (
        "raeume", "briefing", "presence", "wetter", "waechter", "tablets", "messwerk",
        "saison", "heizer", RAUM, "coach", "general", "entfeuchter", "diag", "hausfluss", "energiebuch", "mx_extras", "geraete",
        "wallbox", "wallbox_stats", "batterie", "beschattung", "labs", "tarif", "sicherheit", "haus", "tibber",
        "layout", "tags", "autopilot", "wasser", "muell", "advent", "wartung", "solar", "erfolge", "away", "garten3", "n2_user", "waermekern", "raumregeln",
    )},
    "fehler": (EINFACH, "Fehlerprotokoll und Zustimmung, Protokoll statt Einstellungen"),
    "stats": (EINFACH, "Zustand der anonymen Versions-Statistik"),
    "rangliste": (EINFACH, "Rangliste der Erfolge: Zustimmung, Spitzname, eigener Zufallscode, letzte Anzeige"),
    "wishes": (EINFACH, "Wünsche: eigener Zufallscode und Zwischenspeicher, vom Server nachladbar"),
    "surveys": (EINFACH, "Umfragen und Antworten, vom Server nachladbar"),
    "support": (EINFACH, "Support-Zustand"),
    "fernschalter": (EINFACH, "Fernschalter: zuletzt bekannter Stand der abgeschalteten Funktionen, vom Server nachladbar"),
    "verlauf": (EINFACH, "Entscheidungs-Protokoll, ändert sich ständig"),
    "saetze": (SICHER, "Verlauf der Änderungen in Sätzen und „Immer so“ (N8); die Einstellungen selbst liegen bei den Modulen"),
    "meldestelle": (SICHER, "Meldestelle: Ruhezeit, wer was bekommt, Verlauf der Mitteilungen (N11)"),
    "koennen": (SICHER, "Standby je Tag und „Starte bei Sonne“ (N11b)"),
    "ergebnisse": (EINFACH, "Ziele und Tageswerte für den Bericht: Komfort-Note, Hausplan (N11)"),
    "hausplan": (SICHER, "Hausplan: Freigaben, Zusagen, begonnene Blöcke (N10)"),
    "profil": (SICHER, "Haus-Profil: gewähltes Profil, Ende, Automatik (N8)"),
    "protokoll": (EINFACH, "Entscheidungen der Module mit Grund (30 Tage, höchstens 2.000)"),
    "batterie_verlauf": (EINFACH, "Verlauf des Speichers: Tageswerte und Ladestand, wächst ständig (Modul 13)"),
    "wallbox_log": (EINFACH, "Protokoll der Wallbox-Entscheidungen"),
    "wasser_cfgbak": (EINFACH, "ist selbst die Sicherung von Modul 2"),
    "mess_ignore": (EINFACH, "Messräume, für die „Nicht mehr fragen“ gewählt wurde – steuert nur den Hinweis (2026.12.2.7)"),
    "sponsor": (GEHEIM, "privater Schlüssel und Sponsor-Schlüssel"),
    "extbak": (GEHEIM, "Passwort des externen Backups"),
    "octopus": (GEHEIM, "E-Mail und Passwort des Octopus-Kontos (Strompreise)"),
    "tikko": (GEHEIM, "Adresse und Schlüssel der Tikko-Verbindung"),
}

# Hilfsspeicher innerhalb von SafeStore (key + "_bak") sind kein eigener Eintrag.


def bekannt(key: str) -> bool:
    return key in KATALOG


def art(key: str) -> str:
    return KATALOG[key][0]


def geheim(key: str) -> bool:
    return key in KATALOG and KATALOG[key][0] == GEHEIM


def schluessel(full: str, domain: str = "fenster_heizung") -> str:
    """„fenster_heizung_wasser“ → „wasser“; Raum-Speicher (lange ID) → „<raum>“."""
    k = full[len(domain) + 1:] if full.startswith(domain + "_") else full
    return RAUM if len(k) > 20 else k


def migriere(daten: Any, ziel: int, schritte: dict[int, Callable[[dict[str, Any]], dict[str, Any]]], feld: str = "v") -> tuple[Any, bool]:
    """Hebt gespeicherte Daten Schritt für Schritt auf die Zielversion.

    `schritte[n]` wandelt Stand n in Stand n+1. Fehlt das Feld, gilt Stand 1 (alle bisherigen Speicher).
    Ist der Stand neuer als das Ziel (Rückwechsel auf eine ältere Version) oder fehlt ein Schritt, bleiben die Daten unverändert –
    zurückgeben (daten, False), damit nichts überschrieben oder zerstört wird. Sonst (neue Daten, True).
    """
    if not isinstance(daten, dict):
        return daten, False
    try:
        v = int(daten.get(feld) or 1)
    except (TypeError, ValueError):
        return daten, False
    if v >= ziel:
        return daten, False
    d = dict(daten)
    while v < ziel:
        fn = schritte.get(v)
        if fn is None:
            return daten, False
        try:
            d = dict(fn(dict(d)))
        except Exception:  # noqa: BLE001 - lieber unverändert lassen als Daten zerstören
            return daten, False
        v += 1
        d[feld] = v
    return d, True
