"""Druckverlust-Rechner des neuen Gartens (Modul 10, Vorschlag 3 aus dem Konzept).

Rechnet mit Hazen-Williams (PE-Rohr, C = 140), wie viel Druck entlang einer Tropfreihe und einer Leitung verloren geht,
ob am letzten Tropfer noch der Mindestdruck ankommt und wie lang eine Reihe höchstens sein darf. Der Soll-Durchfluss
je Zone dient der Fehlersuche (Vorschlag 11) als Vergleichswert. Reine Python-Logik ohne Home Assistant.
Die Werte sind eine Abschätzung für die Planung, keine Messung.
"""
from __future__ import annotations

import math
from typing import Any

from . import innen as I
from .katalog import KATALOG

C_PE = 140.0
INNEN_D = {"pe32": 0.026, "pe25": 0.0204, "tropf16": 0.0136, "schlauch": 0.0127}
D_TROPF = 0.0136          # Tropfschlauch 16 mm
D_VERTEIL = 0.0136
DRUCK_STD, MIN_STD = 3.0, 1.0
# übliche Wassermenge von Regnern und Düsen in l/min
REGNER_LPM = {"rotor": 8.0, "getrieberegner": 12.0, "impulsregner": 14.0, "schwenkregner": 12.0, "mikrospruehkopf": 0.8, "nebeldusche": 0.07,
              "tropfer": 0.033, "aussendusche": 8.0}


def _de(v: float) -> str:
    return f"{v:.1f}".replace(".", ",")


def clean_hydraulik(raw: Any, strict: bool = True) -> dict[str, float]:
    """Vordruck am Ventil und gewünschter Mindestdruck in bar."""
    from .pruefen import GartenFehler  # noqa: PLC0415
    out = {"druck": DRUCK_STD, "min": MIN_STD}
    if raw in (None, {}):
        return out
    if not isinstance(raw, dict):
        if strict:
            raise GartenFehler("Hydraulik: Objekt erwartet")
        return out
    for k, lo, hi in (("druck", 0.5, 10.0), ("min", 0.3, 4.0)):
        v = raw.get(k, out[k])
        if not isinstance(v, bool) and isinstance(v, (int, float)) and math.isfinite(v) and lo <= v <= hi:
            out[k] = round(float(v), 2)
        elif strict:
            raise GartenFehler(f"Hydraulik: {k} von {lo:g} bis {hi:g} bar")
    if out["min"] >= out["druck"] and strict:
        raise GartenFehler("Hydraulik: Mindestdruck muss kleiner als der Vordruck sein")
    return out


def verlust_bar(laenge_m: float, q_lpm: float, d_m: float) -> float:
    """Reibungsverlust in bar für eine Strecke mit gleichbleibendem Durchfluss (Hazen-Williams)."""
    if laenge_m <= 0 or q_lpm <= 0:
        return 0.0
    q = q_lpm / 60000.0
    hf = 10.67 * laenge_m * q ** 1.852 / (C_PE ** 1.852 * d_m ** 4.87)
    return hf * 0.0981          # 1 m Wassersäule = 0,0981 bar


def reihe_profil(laenge: float, tropfer: int, lph: float, p0: float, punkte: int = 26) -> list[float]:
    """Druck entlang einer Tropfreihe vom Anfang bis zum Ende. Der Durchfluss nimmt mit jedem Tropfer ab."""
    if tropfer <= 0 or laenge <= 0:
        return [round(p0, 3)] * punkte
    seg = laenge / tropfer
    p, prof = p0, [p0]
    for i in range(tropfer):
        q = (tropfer - i) * lph / 60.0
        p -= verlust_bar(seg, q, D_TROPF)
        prof.append(p)
    out = [prof[min(len(prof) - 1, round(k * (len(prof) - 1) / (punkte - 1)))] for k in range(punkte)]
    return [round(x, 3) for x in out]


def max_laenge(abstand: float, lph: float, p0: float, pmin: float) -> float:
    """Längste Reihe in Metern, bei der am letzten Tropfer noch ``pmin`` ankommt (in 0,5-m-Schritten, höchstens 200 m)."""
    if p0 <= pmin:
        return 0.0
    lo, hi = 0.0, 200.0
    for _ in range(30):
        mid = (lo + hi) / 2
        n = max(1, int(mid / abstand))
        if reihe_profil(mid, n, lph, p0, 2)[-1] >= pmin:
            lo = mid
        else:
            hi = mid
    return math.floor(lo * 2) / 2


def rechnen(garten: dict[str, Any]) -> dict[str, Any]:
    """Druck für jede Verlegung und jede Leitung, Soll-Durchfluss je Zone."""
    h = clean_hydraulik((garten.get("garten") or {}).get("hydraulik"), strict=False)
    p0, pmin = h["druck"], h["min"]
    zonen = {z["id"]: z for z in garten.get("zonen") or []}
    soll: dict[str, float] = {zid: 0.0 for zid in zonen}
    beete = []
    for e in garten.get("elemente") or []:
        z = e.get("zone") or ""
        if e["typ"] in REGNER_LPM and z in soll:
            soll[z] += REGNER_LPM[e["typ"]]
        inn = e.get("innen")
        if not inn or not I.verlegbar(e["typ"]):
            continue
        k = I.kennzahlen(e["typ"], e["b"], e["t"], inn)
        n_reihen = int(inn["reihen"]) * (int(inn.get("beete", 1)) if I.VERLEGBAR[e["typ"]] == "haus" else 1)
        if z in soll:
            soll[z] += k["lpm"]
        # Verlust im Verteilrohr bis zur letzten Reihe, danach entlang der Reihe
        # das Verteilrohr gibt sein Wasser nach und nach an die Reihen ab: Faktor 0,38 (Christiansen); ab 8 l/min 20 mm statt 16 mm
        d_v = D_VERTEIL if k["lpm"] <= 8 else 0.0204
        p_start = max(0.0, p0 - 0.38 * verlust_bar(k["rohr_m"], k["lpm"], d_v))
        prof = [max(0.0, x) for x in reihe_profil(k["reihe_m"], k["je_reihe"], inn["lph"], p_start)]
        ende = prof[-1]
        ml = max_laenge(inn["tropfer"], inn["lph"], p_start, pmin)
        ok = ende >= pmin
        if ok:
            text = f"Am Ende der Reihe kommen {_de(ende)} bar an."
        elif p_start < pmin:
            text = (f"Schon am Anfang der Reihen nur {_de(p_start)} bar. Vordruck erhöhen, ein größeres Verteilrohr nehmen "
                    "oder das Beet auf zwei Zonen teilen.")
        else:
            text = (f"Am Ende der Reihe nur noch {_de(ende)} bar. Die letzten Tropfer geben weniger Wasser. "
                    f"Reihe auf {_de(ml)} m kürzen oder von beiden Seiten speisen.")
        beete.append({"id": e["id"], "name": e.get("name") or KATALOG.get(e["typ"], {}).get("name", e["typ"]), "zone": zonen.get(z, {}).get("name", ""),
                      "reihen": n_reihen, "reihe_m": k["reihe_m"], "tropfer": k["je_reihe"], "lpm": k["lpm"], "start": round(p_start, 2),
                      "ende": round(ende, 2), "profil": prof, "max_m": ml, "ok": ok, "text": text})
    leitungen = []
    for ln in garten.get("leitungen") or []:
        pts = ln["punkte"]
        laenge = sum(math.dist(a, b) for a, b in zip(pts, pts[1:])) + 0.3 * max(0, len(pts) - 2)   # Winkel wie 0,3 m Rohr
        z = ln.get("zone") or ""
        q = soll.get(z, 0.0) if z else sum(soll.values())
        d = INNEN_D.get(ln.get("material", "pe25"), 0.0204)
        dv = verlust_bar(laenge, q, d)
        v = q / 60000.0 / (math.pi * d * d / 4) if q else 0.0
        warn = ""
        if p0 - dv < pmin:
            warn = "Zu viel Druckverlust: größeres Rohr wählen oder die Zone teilen."
        elif v > 2.0:
            warn = f"Wasser fließt mit {_de(v)} m/s, über 2 m/s wird es laut und verschleißt. Größeres Rohr wählen."
        leitungen.append({"id": ln["id"], "art": ln["art"], "zone": zonen.get(z, {}).get("name", "") if z else "alle", "material": ln.get("material", "pe25"),
                          "laenge": round(laenge, 1), "lpm": round(q, 2), "verlust": round(dv, 3), "ende": round(p0 - dv, 2), "v": round(v, 2), "warn": warn})
    return {"druck": p0, "min": pmin, "beete": beete, "leitungen": leitungen,
            "soll": [{"zone": zid, "name": zonen[zid]["name"], "ventil": zonen[zid].get("ventil") or "", "lpm": round(q, 2)} for zid, q in soll.items()]}
