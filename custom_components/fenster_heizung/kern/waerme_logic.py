"""Modul 1 (2027.1.1n6): Wärme je Raum – reine Rechnung ohne Home Assistant. Anfang des „Wärme-Kerns“ aus dem Konzept.

Wärme = Heizleistung × Ventilöffnung × Zeit. Die Heizleistung kommt aus Fläche, Heizlast und Außentemperatur (sonst feste Leistung).
Ohne Ventilwert zählt „heizt / heizt nicht“. Es bleibt eine Schätzung, deshalb zeigt die Oberfläche sie immer mit „≈“.
"""
from __future__ import annotations

import math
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


# --------------------------------------------------------------------------- Ersparnis einer Fensterpause
SPEICHER = 0.015   # kWh je m² und °C: Luft, Möbel und die oberste Wandschicht, die nach dem Lüften wieder warm werden müssen


def pause_spart(kw: float, stunden: float, innen: float | None, soll: float) -> float:
    """Wärme, die in dieser Zeit sonst geflossen wäre. War der Raum ohnehin warm genug, hätte niemand geheizt."""
    return max(kw, 0.0) * max(stunden, 0.0) if innen is None or innen < soll + 0.3 else 0.0


def nachheizen(flaeche: float, vorher: float | None, nachher: float | None) -> float:
    """Wärme, die der Raum nach der Pause wieder aufholen muss."""
    if vorher is None or nachher is None:
        return 0.0
    return max(flaeche if flaeche > 0 else 15.0, 0.0) * SPEICHER * max(vorher - nachher, 0.0)


# --------------------------------------------------------------------------- Aufheizen und Auskühlen
def median(werte: Iterable[float]) -> float | None:
    v = sorted(werte)
    n = len(v)
    return None if not n else v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2


def minuten_je_grad(messungen: list[dict[str, Any]], aussen: float | None) -> float | None:
    """Gelernte Aufheizzeit, passend zur Außentemperatur. Unter fünf brauchbaren Messungen wie bisher der mittlere Wert, unter drei None."""
    reihe = [(x.get("out"), float(x["min_per_k"])) for x in messungen if isinstance(x.get("min_per_k"), (int, float)) and x["min_per_k"] > 0]
    if len(reihe) < 3:
        return None
    mitte = float(median(y for _, y in reihe) or 0.0)
    paare = [(float(a), y) for a, y in reihe if isinstance(a, (int, float)) and mitte / 3 <= y <= mitte * 3]
    if aussen is None or len(paare) < 5 or max(a for a, _ in paare) - min(a for a, _ in paare) < 5:
        return mitte
    ma, my = sum(a for a, _ in paare) / len(paare), sum(y for _, y in paare) / len(paare)
    steigung = sum((a - ma) * (y - my) for a, y in paare) / sum((a - ma) ** 2 for a, _ in paare)
    if steigung >= 0:   # bei Kälte schneller warm: Zufall, kein Zusammenhang
        return mitte
    return min(max(my + steigung * (aussen - ma), mitte / 2), mitte * 2)


def vorlauf(grad: float, min_je_k: float | None, hoechstens: float) -> int:
    """Minuten, die der Raum früher anfangen muss. 0 = kein Vorlauf."""
    if not min_je_k or min_je_k <= 0 or grad <= 0:
        return 0
    return int(min(hoechstens, round(grad * min_je_k)))


def auskuehlzeit(vorher: float, nachher: float, aussen: float, stunden: float) -> float | None:
    """Zeitkonstante in Stunden aus einer Phase ohne Heizung (T nähert sich der Außentemperatur). None = nicht verwertbar."""
    if stunden < 1 or vorher - nachher < 0.4 or nachher - aussen < 3:
        return None
    tau = stunden / math.log((vorher - aussen) / (nachher - aussen))
    return round(tau, 1) if 3 <= tau <= 1000 else None


def restwaerme(innen: float, aussen: float, tau: float, verlust: float = 0.5) -> int:
    """Minuten, die der Raum ohne Heizung höchstens `verlust` Grad kälter wird."""
    d = innen - aussen
    return 0 if d <= verlust else round(tau * math.log(d / (d - verlust)) * 60)


# --------------------------------------------------------------------------- Abgleich mit dem Gaszähler
def abgleich(faktor: float, geschaetzt: float, zaehler: float | None, warmwasser: float | None) -> float:
    """Neuer Faktor nach einem vollen Tag. Nur, wenn der Zähler und der Anteil fürs Warmwasser bekannt sind; langsam und in Grenzen."""
    if zaehler is None or warmwasser is None or geschaetzt < 2:
        return faktor
    f = (zaehler - warmwasser) / geschaetzt
    return faktor if f <= 0.2 or f >= 5 else round(min(max(faktor * 0.8 + f * 0.2, 0.5), 2.0), 3)


def warmwasser_je_tag(tage: list[list[float]]) -> float | None:
    """Gas fürs Warmwasser, gelernt an Tagen ohne Heizung: [[Zähler, geschätzte Heizwärme], …]."""
    ohne = [z for z, h in tage if h < 0.5]
    return median(ohne) if len(ohne) >= 3 else None
