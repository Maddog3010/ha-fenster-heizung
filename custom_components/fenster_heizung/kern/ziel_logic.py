"""Modul 1 (2027.1.1n6): die Ziel-Kette – aus Heizplan, Haus-Profil, Wetter und Hausplan wird eine Temperatur. Reine Rechnung.

Heizplan → Haus-Profil → Wetter → Hausplan → Deckel → Ziel. Alles, was von selbst verschiebt, darf zusammen höchstens zwei Grad.
Präsenz und Handverstellung kommen danach und zählen nicht zum Deckel; Fenster, „Heizung aus“, Abwesenheit und Sommermodus gehen vor.
"""
from __future__ import annotations

from typing import Any

DECKEL = 2.0
NAMEN = {"profil": "Haus-Profil", "wetter": "Wetter", "hausplan": "Hausplan"}


def halbe(v: float) -> float:
    """Auf halbe Grad runden (feiner stellen die meisten Thermostate nicht)."""
    r = round(v * 2) / 2
    return r + 0.0   # aus -0,0 wird 0,0


def wetter_gleitend(cfg: dict[str, Any], temp: float | None, sonne: bool, vorher: float) -> float:
    """Anpassung ans Wetter ohne Sprung: von „wärmer“ bei Frost gleichmäßig zu „kühler“ bei milder Luft.

    Sonne zählt wie fünf Grad mehr. Damit das Ziel nicht pendelt, wechselt der Wert erst, wenn er sich deutlich (0,35 °C) entfernt hat.
    """
    if not cfg.get("on") or temp is None:
        return 0.0
    kalt, mild = float(cfg["frost"]), float(cfg["mild"])
    hoch, runter = float(cfg["up"]), -float(cfg["down"])
    t = temp + (5.0 if sonne else 0.0)
    if mild <= kalt:                      # Grenzen vertauscht: nur die beiden Enden
        roh = hoch if t <= kalt else runter
    else:
        roh = hoch + (runter - hoch) * min(max((t - kalt) / (mild - kalt), 0.0), 1.0)
    return vorher if abs(roh - vorher) < 0.35 and runter <= vorher <= hoch else halbe(roh)


def kette(plan: float, profil: float, wetter: float, hausplan: float, lo: float, hi: float) -> dict[str, Any]:
    """Ziel mit allen Schritten; `delta` ist die Summe nach dem Deckel."""
    summe = profil + wetter + hausplan
    delta = min(max(summe, -DECKEL), DECKEL)
    ziel = min(max(plan + delta, lo), hi)
    schritte = [{"k": k, "name": NAMEN[k], "wert": round(v, 1)} for k, v in (("profil", profil), ("wetter", wetter), ("hausplan", hausplan)) if v]
    return {"plan": plan, "schritte": schritte, "summe": round(summe, 1), "gedeckelt": abs(summe) > DECKEL + 1e-6, "delta": round(ziel - plan, 2) + 0.0, "ziel": round(ziel, 2)}


def text(k: dict[str, Any], ab: str = "") -> str:
    """Ein Satz für „Warum?“: „Heizplan 21 °C, Haus-Profil −1 °C, höchstens ±2 °C: Ziel 20 °C“."""
    def g(v: float, vz: bool = False) -> str:
        s = f"{abs(v):.1f}".rstrip("0").rstrip(".").replace(".", ",")
        return f"{'−' if v < 0 else '+' if vz else ''}{s} °C"
    teile = [f"Heizplan {g(k['plan'])}{f' ab {ab}' if ab else ''}", *(f"{s['name']} {g(s['wert'], True)}" for s in k["schritte"])]
    if k["gedeckelt"]:
        teile.append("zusammen höchstens ±2 °C")
    return ", ".join(teile) + f": Ziel {g(k['ziel'])}"
