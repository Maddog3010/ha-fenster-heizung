"""next2 N11b – neue Fähigkeiten der Module 3, 4 und 16: Rechnen ohne Home Assistant (rein, damit testbar).

Standby:    Wer nimmt im Leerlauf wie viel, was kostet es im Jahr, und wer ist auffällig gestiegen?
Grundlast:  Was das Haus nachts zwischen 1 und 5 Uhr dauernd nimmt, verglichen mit den Wochen davor.
Bereiche:   Stromkosten eines Monats nach Auto, Geräten, Elektroheizern und Rest.
Spanne:     Wie weit die Solar-Prognose bisher danebenlag, als Band um heute und morgen.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta
from statistics import median
from typing import Any

NACHT = (1, 2, 3, 4)
SB_ALT = 28
BAND_MIN, BAND_TAGE = 7, 30


# ---------------------------------------------------------------- Modul 4: Standby
def standby(geraete: list[dict[str, Any]], verlauf: dict[str, dict[str, float]], ct: float) -> dict[str, Any]:
    """[{"id","name","w","eur","mehr"}] absteigend. `mehr`: Watt über dem eigenen Mittel der Wochen davor."""
    out = []
    for g in geraete:
        w = g.get("w")
        if w is None or w < 0.5 or g.get("dauer"):
            continue
        alt = [v for _, v in sorted((verlauf.get(g["id"]) or {}).items())[:-1]][-SB_ALT:]
        m = median(alt) if len(alt) >= 7 else None
        mehr = round(w - m, 1) if m is not None and w > m * 1.5 and w - m >= 2 else 0
        out.append({"id": g["id"], "name": g["name"], "typ": g.get("typ", ""), "w": round(w, 1), "eur": round(w * 8.76 * ct / 100, 2), "mehr": mehr})
    out.sort(key=lambda x: -x["w"])
    return {"L": out, "w": round(sum(x["w"] for x in out), 1), "eur": round(sum(x["eur"] for x in out), 2)}


# ---------------------------------------------------------------- Modul 3: Grundlast
def grundlast(stunden: dict[str, dict[str, list[float]]], heute: date, ct: float) -> dict[str, Any]:
    """Je Nacht der kleinste Stundenwert zwischen 1 und 5 Uhr (Verbrauch des Hauses in W). Letzte 7 Nächte gegen die 28 davor."""
    N: dict[str, float] = {}
    for d, H in stunden.items():
        w = [(v[0] + v[1] + v[2]) * 1000 for h, v in H.items() if int(h) in NACHT]
        if len(w) >= 3 and min(w) > 1:
            N[d] = min(w)
    ab, alt = (heute - timedelta(days=6)).isoformat(), (heute - timedelta(days=34)).isoformat()
    neu, frueher = [w for d, w in N.items() if d >= ab], [w for d, w in N.items() if alt <= d < ab]
    j = median(neu) if len(neu) >= 3 else None
    v = median(frueher) if len(frueher) >= 7 else None
    hoch = j is not None and v is not None and j > v * 1.25 and j - v >= 30
    return {"w": round(j) if j is not None else None, "vor": round(v) if v is not None else None, "hoch": hoch, "eur": round(j * 8.76 * ct / 100) if j is not None else None,
            "mehr_eur": round((j - v) * 8.76 * ct / 100) if hoch else None, "tage": [{"d": d, "w": round(N[d])} for d in sorted(N)[-30:]], "naechte": len(neu)}


# ---------------------------------------------------------------- Modul 3: Kosten je Bereich, Vorjahr
def bereiche(kwh: float | None, eur: float | None, teile: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Teile {"id","name","kwh","eur" oder None}; ohne eigene Kosten zählt der Durchschnittspreis. Der Rest füllt bis zum Verbrauch des Hauses auf."""
    if not kwh or kwh <= 0:
        return []
    ct = max(eur or 0, 0) / kwh
    out, summe = [], 0.0
    for t in sorted(teile, key=lambda t: -t["kwh"]):
        k = min(max(t["kwh"], 0.0), kwh - summe)
        if k < 0.05:
            continue
        e = t.get("eur")
        out.append({"id": t["id"], "name": t["name"], "kwh": round(k, 1), "eur": round(e if e is not None and k == t["kwh"] else k * ct, 2), "genau": e is not None})
        summe += k
    if kwh - summe >= 0.05:
        out.append({"id": "rest", "name": "Übriges Haus", "kwh": round(kwh - summe, 1), "eur": round(max(0.0, (eur or 0) - sum(x["eur"] for x in out)), 2), "genau": False})
    for x in out:
        x["pct"] = round(x["kwh"] / kwh * 100)
    return out


# ---------------------------------------------------------------- Modul 16: Unsicherheit
def _quantil(q: list[float], p: float) -> float:
    i = (len(q) - 1) * p
    a = int(i)
    return q[a] + (q[min(a + 1, len(q) - 1)] - q[a]) * (i - a)


def spanne(hist: dict[str, dict[str, Any]], heute: date, seit: str = "") -> dict[str, Any] | None:
    """Verhältnis Ertrag zu Prognose der letzten 30 Tage: Faktoren, zwischen denen 8 von 10 Tagen lagen. Zu wenige Tage = None."""
    q = []
    for d in sorted(hist, reverse=True):
        if d >= heute.isoformat() or (seit and d < seit):
            continue
        f, a = hist[d].get("f"), hist[d].get("a")
        if f is None or a is None or f < 0.5:
            continue
        q.append(min(3.0, max(0.0, float(a) / float(f))))
        if len(q) >= BAND_TAGE:
            break
    if len(q) < BAND_MIN:
        return None
    q.sort()
    return {"lo": round(_quantil(q, 0.1), 3), "hi": round(_quantil(q, 0.9), 3), "n": len(q)}


def monatsertrag(hist: dict[str, dict[str, Any]], heute: date) -> dict[str, Any] | None:
    """Ertrag des laufenden Monats und wohin er führt: volle Tage bisher, Rest mit dem Schnitt der letzten 14 Tage (Spanne aus deren Streuung)."""
    ym = heute.isoformat()[:7]
    voll = [float(v["a"]) for d, v in hist.items() if d[:7] == ym and d < heute.isoformat() and v.get("a") is not None]
    l14 = [float(v["a"]) for d, v in hist.items() if (heute - timedelta(days=14)).isoformat() <= d < heute.isoformat() and v.get("a") is not None]
    if len(l14) < 5:
        return None
    n = ((heute.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)).day
    rest, q = n - heute.day + 1, sorted(l14)
    ist = sum(voll) + float((hist.get(heute.isoformat()) or {}).get("a") or 0)
    basis = sum(voll)
    return {"ym": ym, "ist": round(ist, 1), "tage": len(voll), "von": round(max(ist, basis + rest * _quantil(q, 0.3))), "bis": round(max(ist, basis + rest * _quantil(q, 0.7))), "schnitt": round(sum(l14) / len(l14), 1)}


# ---------------------------------------------------------------- Modul 9: was die nächsten 24 Stunden bringen
def wetter_lage(fc: list[dict[str, Any]], jetzt: datetime) -> dict[str, Any] | None:
    """Kälteste und wärmste Stunde, stärkster Wind, erster Regen und Regenmenge der nächsten 24 Stunden."""
    ende = jetzt + timedelta(hours=24)
    H = [(datetime.fromisoformat(str(h["t"])).astimezone(jetzt.tzinfo), h) for h in fc]
    H = [(t, h) for t, h in H if t <= ende]
    if not H:
        return None
    aus: dict[str, Any] = {"min": None, "min_t": None, "max": None, "max_t": None, "wind": None, "wind_t": None, "regen": None, "summe": None}
    for k, feld, f in (("min", "temp", min), ("max", "temp", max), ("wind", "wind", max)):
        w = [(h[feld], t) for t, h in H if h.get(feld) is not None]
        if w:
            v, t = f(w, key=lambda x: x[0])
            aus[k], aus[k + "_t"] = round(v, 1), t.isoformat()
    p = [(h["p"], t) for t, h in H if h.get("p") is not None]
    if p:
        aus["summe"] = round(sum(x for x, _ in p), 1)
        aus["regen"] = next((t.isoformat() for x, t in p if x >= 0.2), None)
    return aus
