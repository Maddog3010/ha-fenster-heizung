"""next2 N1.5 – Abo je Modul: Grundlage für „Push statt Abfrage“ (ohne Home-Assistant-Abhängigkeit, damit testbar).

Ein Modul meldet „es hat sich etwas geändert“; die Oberfläche bekommt den neuen Stand von selbst. Damit eine Flut von
Meldungen (zum Beispiel zehn Sensoren in derselben Sekunde) nicht zehnmal dasselbe schickt, wird gebündelt (Drossel)
und ein unveränderter Stand gar nicht erst verschickt (Fingerabdruck).
"""
from __future__ import annotations

import hashlib
import json
from typing import Any

# Modul → (Schlüssel in hass.data[DOMAIN], Methode für den Stand, Signal des Moduls oder None)
QUELLEN: dict[str, tuple[str, str, str | None]] = {
    "muell": ("muell", "snapshot", "fenster_heizung_muell"),
    "protokoll": ("kern", "protokoll_stand", None),   # next2 N7: Entscheidungen von heute
    "profil": ("kern", "profil_stand", None),   # next2 N8: Haus-Profile
    "raeume": ("kern", "raeume_stand", None),   # next2 N9: die eine Raumliste mit Werten
    "meldungen": ("kern", "meldungen_stand", None),   # next2 N11: Verlauf der Mitteilungen, Ruhezeit
    "batterie": ("batterie", "snapshot", None),   # Modul 13: Speicher steuern
    "beschattung": ("beschattung", "snapshot", None),   # Modul 6: Rollläden
    "hausplan": ("kern", "hausplan_stand", None),   # next2 N10: der Plan für 24 Stunden
}
SIGNAL = "fenster_heizung_abo_{}"
WARTEN = 0.25   # Sekunden: Meldungen innerhalb dieser Zeit werden zu einer zusammengefasst


def signal(modul: str) -> str:
    return SIGNAL.format(modul)


def fingerabdruck(daten: Any) -> str:
    """Gleicher Inhalt → gleicher Abdruck, unabhängig von der Reihenfolge der Schlüssel."""
    roh = json.dumps(daten, sort_keys=True, ensure_ascii=False, default=str, separators=(",", ":"))
    return hashlib.blake2s(roh.encode(), digest_size=10).hexdigest()


class Drossel:
    """Merkt sich, ob gerade gewartet wird und was zuletzt verschickt wurde.

    `melden()` → True, wenn jetzt ein Zeitgeber gestartet werden soll (sonst läuft schon einer).
    `faellig()` → Zeitgeber abgelaufen. `senden(daten)` → Nachricht oder None, wenn unverändert.
    """

    def __init__(self) -> None:
        self.wartet = False
        self.letzter: str | None = None
        self.nr = 0

    def melden(self) -> bool:
        if self.wartet:
            return False
        self.wartet = True
        return True

    def faellig(self) -> None:
        self.wartet = False

    def senden(self, modul: str, daten: Any) -> dict[str, Any] | None:
        fa = fingerabdruck(daten)
        if fa == self.letzter:
            return None
        self.letzter = fa
        self.nr += 1
        return {"modul": modul, "nr": self.nr, "fa": fa, "daten": daten}
