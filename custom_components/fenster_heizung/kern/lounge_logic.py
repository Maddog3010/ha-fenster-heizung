"""Extras-Register der Sponsor-Lounge (Lounge 2.0, Stufe L2) – rein, ohne Home Assistant.

Jedes Extra steht einmal hier: Name, Seite in der Lounge, ab welcher Stufe es frei ist und in welchem Feld der Einstellungen
(Sponsor-Prefs) sein Wert liegt. Die Lounge zeichnet ihre Extras-Seite aus dieser Liste; gespeichert wird über den
gemeinsamen Weg des Kerns (settings_patch, Modul „lg“). Neue Extras brauchen künftig nur noch einen Eintrag hier.

art: "schalter" (an/aus) · "wahl" (eine von mehreren Optionen)
ab:  "sponsor" (ab Sponsor, auch Max) · "max" (nur Sponsor Max)
"""
from __future__ import annotations

from typing import Any

STUFEN = {"": 0, "sponsor": 1, "max": 2}

EXTRAS: list[dict[str, Any]] = [
    {"id": "early", "name": "Vorabversionen zuerst", "hinweis": "Neue Labs siehst du 14 Tage vor allen", "pref": "early", "art": "schalter", "ab": "sponsor", "seite": "extras"},
    {"id": "coach", "name": "Energie-Coach", "hinweis": "Tipps der Woche", "pref": "coach", "art": "schalter", "ab": "sponsor", "seite": "extras"},
    {"id": "report", "name": "Monatsbericht", "hinweis": "Wärme gespart und Gerätestrom als Bild", "pref": "report", "art": "schalter", "ab": "sponsor", "seite": "extras"},
    {"id": "brief", "name": "Morgen-Briefing", "hinweis": "eine Meldung am Morgen", "pref": "brief", "art": "schalter", "ab": "max", "seite": "extras"},
    {"id": "poster", "name": "Jahres-Poster", "hinweis": "dein Jahr als Bild zum Teilen", "pref": "poster", "art": "schalter", "ab": "max", "seite": "extras"},
    {"id": "mx_wk", "name": "Wohnklima-Zeugnis", "hinweis": "Max-Extra", "pref": "mx_wk", "art": "schalter", "ab": "max", "seite": "extras"},
    {"id": "mx_hk", "name": "Heizkosten je Raum", "hinweis": "Max-Extra", "pref": "mx_hk", "art": "schalter", "ab": "max", "seite": "extras"},
    {"id": "mx_tb", "name": "Wand-Tablet-Extras", "hinweis": "Max-Extra", "pref": "mx_tb", "art": "schalter", "ab": "max", "seite": "extras"},
    {"id": "remind", "name": "Erinnerung vor Ablauf", "hinweis": "14 und 3 Tage vorher", "pref": "remind", "art": "schalter", "ab": "sponsor", "seite": "konto"},
    {"id": "geheim", "name": "Geheimes & Rätsel", "hinweis": "aus: nichts blinkt, nichts zählt, nichts wird gespeichert", "pref": "geheim", "art": "schalter", "ab": "sponsor", "seite": "konto"},
    {"id": "grad", "name": "Farbverlauf im Kopf", "hinweis": "", "pref": "grad", "art": "wahl", "ab": "sponsor", "seite": "look",
     "optionen": [["none", "Aus"], ["meer", "Meer"], ["abend", "Abend"], ["polar", "Polarlicht"], ["glut", "Glut", "max"]]},
    {"id": "clock", "name": "Uhr-Stil im Ruhemodus", "hinweis": "", "pref": "clock", "art": "wahl", "ab": "sponsor", "seite": "look",
     "optionen": [["standard", "Std."], ["duenn", "Dünn"], ["kraeftig", "Kräftig"], ["digital", "Digital"]]},
]


def stufe_reicht(tier: str, aktiv: bool, ab: str) -> bool:
    """Reicht die Stufe des Nutzers für ein Extra, das ab `ab` frei ist?"""
    return bool(aktiv) and STUFEN.get(tier, 0) >= STUFEN.get(ab, 2)


def option_frei(tier: str, aktiv: bool, option: list[Any]) -> bool:
    """Optionen können eine eigene Mindeststufe haben (dritter Eintrag, z. B. „Glut“ nur Max)."""
    return stufe_reicht(tier, aktiv, option[2] if len(option) > 2 else "sponsor")


def extras(tier: str, aktiv: bool, prefs: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Die Liste für die Oberfläche: jedes Extra mit Wert und Freigabe."""
    p = prefs or {}
    out = []
    for e in EXTRAS:
        d = {k: v for k, v in e.items() if k != "pref"}
        d["wert"] = p.get(e["pref"])
        d["frei"] = stufe_reicht(tier, aktiv, e["ab"])
        out.append(d)
    return out


SCHWELLEN = (14, 3)  # Tage vor Ablauf, an denen erinnert wird


def erinnerung_marke(bis: str, schwelle: int) -> str:
    return f"{bis}|{schwelle}"


def erinnerung_faellig(tage: int | None, bis: str, gemeldet: list[str] | set[str]) -> int | None:
    """Welche Erinnerung ist heute fällig (14 oder 3), oder None? Jede Schwelle pro Ablaufdatum nur einmal; wer erst bei 3 Tagen dazukommt, bekommt nur die 3."""
    if tage is None or tage < 0 or not bis:
        return None
    for s in sorted(SCHWELLEN):  # kleinste zuerst: bei 2 Tagen Rest zählt die „3“
        if tage <= s:
            return None if erinnerung_marke(bis, s) in gemeldet else s
    return None


def erinnerung_text(schwelle: int, tier: str, tage: int, bis: str) -> tuple[str, str]:
    """(Titel, Text) der Meldung."""
    stufe = "Sponsor Max" if tier == "max" else "Sponsor"
    tag = "1 Tag" if tage == 1 else f"{tage} Tagen"
    return (f"Strom & Wärme: {stufe} läuft bald ab",
            f"Dein {stufe}-Zugang endet in {tag} (am {bis}). Verlängern: Sponsor-Lounge › Konto. Danke, dass du Strom & Wärme trägst!")


def notify_dienst(wert: Any) -> str:
    """Gültiger notify-Dienst („notify.mobile_app_…“) oder leer = nur Meldung in Home Assistant."""
    import re  # noqa: PLC0415

    return wert if isinstance(wert, str) and re.fullmatch(r"notify\.[a-z0-9_]{1,60}", wert) else ""


def pref_von(extra_id: str) -> str | None:
    for e in EXTRAS:
        if e["id"] == extra_id:
            return e["pref"]
    return None
