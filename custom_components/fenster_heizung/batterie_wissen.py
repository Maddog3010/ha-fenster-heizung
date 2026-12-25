"""Modul 13: Was der Sparpilot dazulernt – Wetter, Prognose und nutzbare Größe des Speichers (reine Logik, ohne Home Assistant).

Je Tag wird festgehalten, wie warm und wie trüb es war. Daraus entstehen zwei Werte:
- wie viel die Solaranlage bei klarem, wechselhaftem und trübem Himmel gegenüber der Prognose wirklich liefert
- wie viel mehr Strom das Haus je Grad Kälte braucht
Die Größe des Speichers wird beim Entladen gemessen: gelieferte Energie geteilt durch den Abfall des Ladestands.
"""
from __future__ import annotations

from statistics import median
from typing import Any

WOLKEN = {"sunny": 0.0, "clear-night": 0.0, "windy": 0.2, "partlycloudy": 0.45, "windy-variant": 0.6, "cloudy": 0.85}   # alles andere (Regen, Schnee, Nebel) zählt als trüb
HIMMEL = ("klar", "wechselhaft", "trüb")
PV_SICHER = 0.8          # ohne Erfahrung: die Prognose verspricht oft etwas zu viel
MIN_KLASSE, MIN_ALLE, MIN_TEMP = 4, 5, 14
HEIZGRENZE = 15.0
MAX_TAGE = 120
MESS_SOC, MESS_MIN, MESS_MAX = 30.0, 3, 20
STURM = ("sturm", "orkan", "gewitter", "wind", "unwetter")


def klasse(wolken: float) -> int:
    return 0 if wolken < 0.35 else 1 if wolken < 0.7 else 2


def vorhersage_tag(rows: list[dict[str, Any]] | None) -> dict[str, Any] | None:
    """Stunden eines Tages [{"h", "temp", "bedingung"}] → {"temp", "himmel"} (Tagesmittel, Himmel zwischen 9 und 16 Uhr)."""
    T = [float(x["temp"]) for x in rows or [] if x.get("temp") is not None]
    W = [WOLKEN.get(x["bedingung"], 1.0) for x in rows or [] if x.get("bedingung") and 9 <= x["h"] <= 16]
    if not T or len(T) < 6:
        return None
    return {"temp": round(sum(T) / len(T), 1), "himmel": klasse(sum(W) / len(W)) if W else None}


def pv_faktor(solar: dict[str, dict[str, Any]], tage: dict[str, dict[str, Any]], himmel: int | None) -> tuple[float, int]:
    """(Faktor auf die Prognose, Zahl der Tage dahinter). Erst Tage mit gleichem Himmel, sonst alle, sonst ein Sicherheitsabschlag."""
    def paar(d: str) -> tuple[float, float] | None:
        r = solar.get(d) or {}
        return (float(r["f"]), float(r["a"])) if r.get("f") and r.get("a") is not None and r["f"] > 0.3 else None

    D = sorted((d for d in solar if paar(d)), reverse=True)[:60]
    gleich = [paar(d) for d in D if himmel is not None and (tage.get(d) or {}).get("himmel") == himmel]
    for L, n in ((gleich, MIN_KLASSE), ([paar(d) for d in D[:21]], MIN_ALLE)):
        if len(L) >= n:
            return round(min(1.3, max(0.2, sum(x[1] for x in L if x) / sum(x[0] for x in L if x))), 2), len(L)
    return PV_SICHER, 0


def kaelte(tage: dict[str, dict[str, Any]], heute: str) -> tuple[float, float, int]:
    """(kWh mehr je Grad Kälte und Tag, Bezugstemperatur der letzten drei Wochen, Zahl der Tage). Gerade durch die Punkte, nur unter der Heizgrenze."""
    D = [(min(HEIZGRENZE, t["temp"]), t["kwh"]) for d, t in sorted(tage.items()) if d < heute and t.get("temp") is not None and t.get("kwh")]
    D = D[-60:]
    if len(D) < MIN_TEMP:
        return 0.0, 0.0, len(D)
    n, mx, my = len(D), sum(x for x, _ in D) / len(D), sum(y for _, y in D) / len(D)
    var = sum((x - mx) ** 2 for x, _ in D)
    if var / n < 1.0:      # immer gleich warm: daraus lässt sich nichts lernen
        return 0.0, 0.0, n
    k = -sum((x - mx) * (y - my) for x, y in D) / var
    ref = [x for x, _ in D[-21:]]
    return round(min(3.0, max(0.0, k)), 3), sum(ref) / len(ref), n


def mehr_verbrauch(lern: tuple[float, float, int], temp: float | None) -> float:
    """kWh, die ein Tag mit dieser Temperatur gegenüber den letzten Wochen mehr (oder weniger) braucht."""
    return 0.0 if temp is None or not lern[0] else round(lern[0] * (lern[1] - min(HEIZGRENZE, temp)), 2)


def sturm(warnungen: list[dict[str, Any]] | None) -> bool:
    return any(int(w.get("stufe") or 0) >= 2 and any(k in f"{w.get('art')} {w.get('name')}".lower() for k in STURM) for w in warnungen or [])


class Wissen:
    """Tageswerte und Messungen des Speichers."""

    def __init__(self) -> None:
        self.tage: dict[str, dict[str, Any]] = {}     # {"temp", "himmel", "kwh"}
        self.mess: list[float] = []                   # gemessene Größe in kWh
        self._t: dict[str, Any] = {}                  # laufender Tag
        self._lauf: tuple[float, float] | None = None  # (Ladestand am Anfang, gelieferte kWh)
        self._soc = 0.0
        self._ts = 0.0

    def laden(self, d: Any) -> None:
        d = d if isinstance(d, dict) else {}
        for k, v in (d.get("tage") or {}).items():
            if isinstance(v, dict) and len(str(k)) == 10:
                self.tage[k] = {x: v[x] for x in ("temp", "himmel", "kwh") if isinstance(v.get(x), (int, float))}
        self.mess = [float(x) for x in d.get("mess") or [] if isinstance(x, (int, float)) and x > 0][-MESS_MAX:]
        self._t = d["lauf"] if isinstance(d.get("lauf"), dict) and {"tag", "t", "n", "w", "m"} <= set(d["lauf"]) else {}

    def daten(self) -> dict[str, Any]:
        return {"tage": self.tage, "mess": [round(x, 3) for x in self.mess], "lauf": self._t}

    def wetter(self, tag: str, stunde: int, temp: float | None, bedingung: str | None, verbrauch: Any) -> None:
        """Etwa einmal je Viertelstunde. verbrauch(Tag) → kWh ohne Auto, erst wenn der Tag vorbei ist."""
        t = self._t
        if t and t["tag"] != tag:
            if t["n"] >= 40:
                self.tage[t["tag"]] = {"temp": round(t["t"] / t["n"], 1), **({"himmel": klasse(t["w"] / t["m"])} if t["m"] >= 12 else {})}
                if kwh := verbrauch(t["tag"]):
                    self.tage[t["tag"]]["kwh"] = round(kwh, 2)
                for k in sorted(self.tage)[:-MAX_TAGE]:
                    del self.tage[k]
            t = {}
        if not t:
            t = self._t = {"tag": tag, "t": 0.0, "n": 0, "w": 0.0, "m": 0}
        if temp is not None:
            t["t"], t["n"] = t["t"] + temp, t["n"] + 1
        if bedingung and 9 <= stunde <= 16:
            t["w"], t["m"] = t["w"] + WOLKEN.get(bedingung, 1.0), t["m"] + 1

    def messen(self, jetzt: float, soc: float | None, laden: float | None, entladen: float | None, nenn: float | None) -> None:
        dt, self._ts = jetzt - self._ts, jetzt
        if soc is None or entladen is None or (laden or 0) > 20 or not 0 < dt <= 120:
            self._ende(nenn)
            return
        if self._lauf is None:
            if entladen > 20:
                self._lauf = (soc, 0.0)
        else:
            self._lauf = (self._lauf[0], self._lauf[1] + entladen * dt / 3_600_000)
            if soc > self._soc + 1:
                self._ende(nenn)
        self._soc = soc

    def _ende(self, nenn: float | None) -> None:
        L, self._lauf = self._lauf, None
        if L is None or L[0] - self._soc < MESS_SOC:
            return
        kwh = L[1] / (L[0] - self._soc) * 100
        if kwh > 0.2 and (not nenn or 0.5 * nenn <= kwh <= 1.25 * nenn):
            self.mess = [*self.mess, kwh][-MESS_MAX:]

    def groesse(self) -> float | None:
        return round(median(self.mess), 2) if len(self.mess) >= MESS_MIN else None
