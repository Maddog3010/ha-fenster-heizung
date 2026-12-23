"""Modul 1 (2027.1.1n6): Wärme je Raum – reine Rechnung ohne Home Assistant. Anfang des „Wärme-Kerns“ aus dem Konzept.

Wärme = Heizleistung × Ventilöffnung × Zeit. Die Heizleistung kommt aus Fläche, Heizlast und Außentemperatur (sonst feste Leistung).
Ohne Ventilwert zählt „heizt / heizt nicht“. Es bleibt eine Schätzung, deshalb zeigt die Oberfläche sie immer mit „≈“.
"""
from __future__ import annotations

from collections.abc import Iterable
from typing import Any

OHNE_AUSSEN = 0.5  # Anteil der Auslegungsleistung, wenn niemand die Außentemperatur kennt
TAGE = 400


def leistung(flaeche: float, watt_m2: float, fest_kw: float, innen: float, aussen: float | None, auslegung: float) -> float:
    """Heizleistung des Raums in kW bei dieser Außentemperatur."""
    if flaeche <= 0:
        return max(fest_kw, 0.0)
    if aussen is None:
        teil = OHNE_AUSSEN
    elif innen <= auslegung:
        teil = 1.0
    else:
        teil = min(max((innen - aussen) / (innen - auslegung), 0.0), 1.0)
    return flaeche * watt_m2 / 1000 * teil


def mittel(werte: Iterable[float]) -> float:
    w = list(werte)
    return sum(w) / len(w) if w else 0.0


class Tageswaerme:
    """Zählt die Wärme eines Raums: heute und gestern je Stunde, davor je Tag mit mittlerer Außentemperatur."""

    def __init__(self) -> None:
        self.tag = ""
        self.std = [0.0] * 24
        self.gestern = [0.0] * 24
        self.aussen = [0.0, 0]  # Summe, Anzahl
        self.tage: dict[str, list[float | None]] = {}  # Tag -> [kWh, mittlere Außentemperatur]

    # --- speichern
    def daten(self) -> dict[str, Any]:
        return {"tag": self.tag, "std": [round(x, 4) for x in self.std], "gestern": [round(x, 4) for x in self.gestern], "aussen": self.aussen, "tage": self.tage}

    def laden(self, d: Any) -> None:
        if not isinstance(d, dict):
            return

        def reihe(v: Any) -> list[float]:
            return [float(x) for x in v] if isinstance(v, list) and len(v) == 24 and all(isinstance(x, (int, float)) for x in v) else [0.0] * 24

        self.tag, self.std, self.gestern = str(d.get("tag") or ""), reihe(d.get("std")), reihe(d.get("gestern"))
        a = d.get("aussen")
        self.aussen = [float(a[0]), int(a[1])] if isinstance(a, list) and len(a) == 2 else [0.0, 0]
        self.tage = {k: v for k, v in (d.get("tage") or {}).items() if isinstance(v, list) and len(v) == 2 and isinstance(v[0], (int, float))}

    # --- zählen
    def wechsel(self, tag: str, vortag: str) -> None:
        """Neuer Tag? Dann den alten ablegen. `vortag` = Tag vor `tag` (liegt mehr dazwischen, ist „gestern“ leer)."""
        if self.tag == tag:
            return
        if self.tag:
            self.tage[self.tag] = [round(sum(self.std), 3), round(self.aussen[0] / self.aussen[1], 1) if self.aussen[1] else None]
            for k in sorted(self.tage)[:-TAGE]:
                del self.tage[k]
        self.gestern = self.std if self.tag == vortag else [0.0] * 24
        self.tag, self.std, self.aussen = tag, [0.0] * 24, [0.0, 0]

    def plus(self, stunde: int, kwh: float, aussen: float | None) -> None:
        self.std[stunde] += max(kwh, 0.0)
        if aussen is not None:
            self.aussen = [round(self.aussen[0] + aussen, 2), self.aussen[1] + 1]

    # --- lesen
    def heute(self) -> float:
        return sum(self.std)

    def gestern_bis(self, stunde: int, minute: int) -> float | None:
        """Wärme von gestern bis zur selben Uhrzeit; None, wenn gestern nichts gezählt wurde."""
        if not any(self.gestern):
            return None
        return sum(self.gestern[:stunde]) + self.gestern[stunde] * minute / 60

    def verlauf(self, tage: list[str]) -> list[list[Any]]:
        """[[Tag, kWh | None, Außentemperatur | None], …]; None = an dem Tag wurde noch nicht gezählt."""
        return [[t, *(self.tage.get(t) or [None, None])] for t in tage]
