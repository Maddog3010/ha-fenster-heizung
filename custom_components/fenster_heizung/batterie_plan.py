"""Modul 13: Plan für die nächsten Stunden (reine Logik, ohne Home Assistant).

Der Plan rechnet den Ladestand Stunde für Stunde voraus und probiert zwei Eingriffe, solange sie Geld sparen:
- „netz“:   in einer billigen Stunde aus dem Netz laden
- „halten“: in einer mittleren Stunde nicht entladen, damit für eine teurere etwas übrig bleibt
Verluste und ein Mindestvorteil je kWh sind eingerechnet. Was am Ende übrig bleibt, zählt nur zum billigsten Preis: So lädt der Plan nie auf Verdacht.
"""
from __future__ import annotations

from statistics import median
from typing import Any

STUFEN = ("aus", "zeigen", "steuern")
MAX_H = 36
LAST_KW = 0.4          # ohne gelernten Verbrauch
MIN_TAGE = 3
PV_SICHER = 0.8        # die Prognose verspricht oft etwas zu viel


def stundenpreise(reihe: list[dict[str, Any]], jetzt: float) -> list[tuple[int, float]]:
    """Preisreihe (Viertelstunden oder Stunden) → [(Beginn der Stunde, ct)], lückenlos ab der laufenden Stunde. Ein Festpreis ergibt nichts."""
    S: dict[int, list[tuple[float, float]]] = {}
    for x in reihe or []:
        if x["d"] > 7200:
            continue
        t, ende = float(x["s"]), float(x["s"]) + x["d"]
        while t < ende:
            h = int(t // 3600) * 3600
            e = min(ende, h + 3600)
            S.setdefault(h, []).append((e - t, float(x["ct"])))
            t = e
    out, h = [], int(jetzt // 3600) * 3600
    while h in S and len(out) < MAX_H:
        out.append((h, sum(d * c for d, c in S[h]) / sum(d for d, _ in S[h])))
        h += 3600
    return out


def verbrauch(stunden: dict[str, Any], heute: str, tage: int = 21) -> dict[int, float]:
    """Üblicher Verbrauch je Uhrzeit in kWh (Median der letzten Wochen) aus dem Energiebuch: {Tag: {Stunde: [pv, bat, net, …]}}."""
    je: dict[int, list[float]] = {}
    for tag in sorted((d for d in stunden if d < heute), reverse=True)[:tage]:
        for h, v in stunden[tag].items():
            try:
                w = sum(float(x) for x in v[:3])
                if w > 0.01:
                    je.setdefault(int(h), []).append(w)
            except (TypeError, ValueError):
                continue
    return {h: median(L) for h, L in je.items() if len(L) >= MIN_TAGE}


def _lauf(H: list[dict[str, float]], o: dict[str, float], art: list[str]) -> dict[str, Any]:
    """Einen Plan durchrechnen: Kosten in ct, Ladestand am Ende jeder Stunde, geladene und zurückgehaltene kWh."""
    E, kosten = o["e0"], 0.0
    stand, geladen, frei = [], [], []
    for h, a in zip(H, art, strict=True):
        bed, lad = h["last"] - h["pv"], 0.0
        aus = max(0.0, min(bed, o["raus"] * h["teil"], E - o["emin"]))    # was der Akku liefern könnte
        if a == "netz":
            lad = max(0.0, min(o["lade"] * h["teil"], (o["eziel"] - E) / o["wirk"]))
        if bed < 0 and a != "halten":
            E = min(o["cap"], E + min(-bed, o["lade"] * h["teil"]) * o["wirk"]) if lad == 0 else E
        if a == "":
            E -= aus
            kosten += (max(0.0, bed) - aus) * h["ct"]
        else:
            E += lad * o["wirk"]
            kosten += (max(0.0, bed) + lad) * h["ct"]
        stand.append(E)
        geladen.append(lad)
        frei.append(aus if a else 0.0)
    return {"kosten": kosten - E * o["rest"], "stand": stand, "geladen": geladen, "frei": frei}


def planen(ein: dict[str, Any]) -> dict[str, Any]:
    """ein: jetzt, preise [(Stunde, ct)], pv {Stunde: kWh}, last {Uhrzeit: kWh}, uhr (Zeitstempel → Uhrzeit), soc, cap, min, ziel (%), lade, raus (kW), wirk (0–1), vorteil (ct)."""
    P = ein["preise"]
    H = []
    for i, (s, ct) in enumerate(P):
        teil = max(0.02, (s + 3600 - ein["jetzt"]) / 3600) if i == 0 else 1.0
        H.append({"s": s, "ct": ct, "teil": teil, "pv": (ein.get("pv") or {}).get(s, 0.0) * PV_SICHER * teil, "last": (ein.get("last") or {}).get(ein["uhr"](s), LAST_KW) * teil})
    cap = float(ein["cap"])
    o = {"cap": cap, "e0": cap * ein["soc"] / 100, "emin": min(cap * ein["soc"] / 100, cap * ein["min"] / 100), "eziel": cap * ein["ziel"] / 100, "lade": ein["lade"], "raus": ein["raus"],
         "wirk": ein["wirk"], "rest": min(ct for _, ct in P)}
    art = [""] * len(H)
    ohne = jetzt = _lauf(H, o, art)
    for _ in range(2 * len(H)):
        best = None
        for i in range(len(H)):
            for a in ("netz", "halten"):
                if art[i] == a:
                    continue
                neu = [*art[:i], a, *art[i + 1:]]
                r = _lauf(H, o, neu)
                menge = r["geladen"][i] * o["wirk"] + r["frei"][i]
                plus = jetzt["kosten"] - r["kosten"]
                if menge > 0.05 and plus >= max(0.5, ein["vorteil"] * menge) and (best is None or plus / menge > best[0] + 0.01):
                    best = (plus / menge, neu, r)   # das Lohnendste je kWh zuerst
        if best is None:
            break
        _, art, jetzt = best
    B: list[dict[str, Any]] = []
    for i, a in enumerate(art):
        kwh = jetzt["geladen"][i] if a == "netz" else jetzt["frei"][i]
        if not a or kwh < 0.03:
            continue
        h = H[i]
        if B and B[-1]["art"] == a and B[-1]["e"] == h["s"]:
            b = B[-1]
            b["ct"] = (b["ct"] * b["kwh"] + h["ct"] * kwh) / (b["kwh"] + kwh)
            b["e"], b["kwh"], b["soc"] = h["s"] + 3600, b["kwh"] + kwh, jetzt["stand"][i] / cap * 100
        else:
            B.append({"art": a, "s": h["s"], "e": h["s"] + 3600, "kwh": kwh, "ct": h["ct"], "soc": jetzt["stand"][i] / cap * 100})
    teuer = max(H, key=lambda h: h["ct"])
    for b in B:
        sp = [h for h in H if h["s"] >= b["e"]]
        t = max(sp, key=lambda h: h["ct"]) if sp else teuer
        b.update(kwh=round(b["kwh"], 2), ct=round(b["ct"], 1), soc=round(b["soc"]), spaeter={"s": t["s"], "ct": round(t["ct"], 1)})
    return {"bloecke": B, "spart": round(max(0.0, ohne["kosten"] - jetzt["kosten"]) / 100, 2),
            "kurve": [{"s": h["s"], "ct": round(h["ct"], 1), "soc": round(e / cap * 100), "ohne": round(x / cap * 100), "art": a} for h, e, x, a in zip(H, jetzt["stand"], ohne["stand"], art, strict=True)]}
