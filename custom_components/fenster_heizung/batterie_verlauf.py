"""Modul 13: Verlauf des Speichers – was er geladen und geliefert hat und was das in Geld wert war (reine Logik).

Gerechnet wird mit dem Preis im jeweiligen Moment:
- geliefert ins Haus: gespart, was der Strom aus dem Netz gekostet hätte
- geladen aus dem Netz: gekostet, was er gekostet hat
- geladen aus Sonne: entgangen ist die Einspeisevergütung
Ersparnis = gespart − Netzkosten − entgangene Vergütung. Anschaffung und Alterung sind nicht enthalten.
"""
from __future__ import annotations

from typing import Any

FELDER = ("sonne", "netz", "raus", "wert", "kosten", "entgangen")   # kWh, kWh, kWh, ct, ct, ct
MAX_TAGE = 800
MAX_DT_S = 120.0      # längere Lücken werden nicht hochgerechnet
SOC_S = 900
MAX_SOC = 200         # gut zwei Tage


def aufteilen(laden: float, entladen: float, bezug: float | None, direkt: float = 0.0) -> tuple[float, float, float]:
    """(aus Sonne, aus dem Netz, ins Haus) in W. `direkt` = Module am Speicher selbst. Was beim Entladen eingespeist wird, zählt nicht als geliefert."""
    laden, entladen, b = max(laden, 0.0), max(entladen, 0.0), bezug or 0.0
    netto = laden - entladen           # manche Speicher melden beides gleichzeitig
    if netto >= 0:
        aus_netz = min(max(0.0, netto - max(direkt, 0.0)), max(0.0, b))
        return netto - aus_netz, aus_netz, 0.0
    return 0.0, 0.0, max(0.0, -netto - max(0.0, -b))


class Verlauf:
    def __init__(self) -> None:
        self.tage: dict[str, list[float]] = {}
        self.soc: list[list[float]] = []
        self._ts = 0.0

    def laden(self, d: Any) -> None:
        if not isinstance(d, dict):
            return
        for k, v in (d.get("tage") or {}).items():
            try:
                w = [float(x) for x in v]
            except (TypeError, ValueError):
                continue
            if len(w) == len(FELDER) and len(k) == 10:
                self.tage[k] = w
        self.soc = [[float(x[0]), float(x[1])] for x in d.get("soc") or [] if isinstance(x, list) and len(x) == 2][-MAX_SOC:]

    def daten(self) -> dict[str, Any]:
        return {"tage": {k: [round(x, 4) for x in v] for k, v in self.tage.items()}, "soc": self.soc}

    def zaehlen(self, jetzt: float, tag: str, w: tuple[float, float, float] | None, preis: float | None, verguetung: float | None, soc: float | None) -> None:
        """Eine Messung. w = Leistungen aus `aufteilen`, None = gerade keine Werte."""
        dt, self._ts = jetzt - self._ts, jetzt
        if soc is not None and (not self.soc or jetzt - self.soc[-1][0] >= SOC_S):
            self.soc = [*self.soc, [round(jetzt), round(soc, 1)]][-MAX_SOC:]
        if w is None or not 0 < dt <= MAX_DT_S:
            return
        s, n, r = (x * dt / 3_600_000 for x in w)
        if s + n + r <= 0:
            return
        t = self.tage.setdefault(tag, [0.0] * len(FELDER))
        for i, x in enumerate((s, n, r, r * (preis or 0.0), n * (preis or 0.0), s * (verguetung or 0.0))):
            t[i] += x
        for k in sorted(self.tage)[:-MAX_TAGE]:
            del self.tage[k]

    @staticmethod
    def summe(Z: list[list[float]], cap: float | None = None) -> dict[str, Any]:
        t = [sum(z[i] for z in Z) for i in range(len(FELDER))]
        s = dict(zip(FELDER, t, strict=True))
        rein = s["sonne"] + s["netz"]
        return {"sonne": round(s["sonne"], 2), "netz": round(s["netz"], 2), "raus": round(s["raus"], 2), "eur": round((s["wert"] - s["kosten"] - s["entgangen"]) / 100, 2),
                "netz_ct": round(s["kosten"] / s["netz"], 1) if s["netz"] > 0.05 else None, "raus_ct": round(s["wert"] / s["raus"], 1) if s["raus"] > 0.05 else None,
                "zyklen": round(rein / cap, 1) if cap else None,
                # erst mit genug Durchsatz ehrlich, sonst verfälscht der Ladestand am Anfang und Ende
                "wirk": round(s["raus"] / rein * 100) if cap and rein > 5 * cap and s["raus"] <= rein else None}

    def stand(self, heute: str, tage: list[str], monate: list[str], jetzt: float, cap: float | None) -> dict[str, Any]:
        """tage = die letzten 30 Tage, monate = die letzten 12 (JJJJ-MM), beide aufsteigend."""
        leer = [0.0] * len(FELDER)

        def z(k: str, Z: list[list[float]]) -> dict[str, Any]:
            return {"k": k, **{f: round(sum(x[i] for x in Z), 2) for i, f in enumerate(FELDER[:3])}, "eur": self.summe(Z)["eur"]}

        T, M = [self.tage.get(d, leer) for d in tage], [[v for k, v in self.tage.items() if k[:7] == m] for m in monate]
        return {"seit": min(self.tage) if self.tage else "", "tage": [z(d, [v]) for d, v in zip(tage, T, strict=True)], "monate": [z(m, Z) for m, Z in zip(monate, M, strict=True)],
                "summe": {"heute": self.summe([self.tage.get(heute, leer)], cap), "7": self.summe(T[-7:], cap), "30": self.summe(T, cap), "12": self.summe([v for Z in M for v in Z], cap)},
                "soc": [x for x in self.soc if x[0] >= jetzt - 86400]}
