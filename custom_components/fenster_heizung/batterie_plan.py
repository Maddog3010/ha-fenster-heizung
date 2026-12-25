"""Modul 13: Zeitleiste der Spar-Automatik für die nächsten Stunden (reine Logik, ohne Home Assistant).

Sonne lädt immer, wenn etwas übrig ist. Der Plan rechnet den Ladestand Stunde für Stunde voraus und probiert zwei Eingriffe, solange sie Geld sparen:
- „netz“:   in einer billigen Stunde aus dem Netz laden
- „halten“: in einer mittleren Stunde nicht entladen, damit für eine teurere etwas übrig bleibt (Überschuss lädt weiter, wenn der Speicher das kann)
Verluste und ein Mindestvorteil je kWh sind eingerechnet. Was am Ende übrig bleibt, zählt nur zum billigsten Preis: So lädt der Plan nie auf Verdacht.
"""
from __future__ import annotations

from datetime import date
from statistics import median
from typing import Any

HALTEN_CT = 2          # Halten kostet nichts, deshalb reicht ein kleiner Vorteil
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


def verbrauch(stunden: dict[str, Any], heute: str, tage: int = 21, ohne: set[tuple[str, int]] | None = None, frei: bool | None = None) -> dict[int, float]:
    """Üblicher Verbrauch je Uhrzeit in kWh (Median der letzten Wochen) aus dem Energiebuch: {Tag: {Stunde: [pv, bat, net, …]}}.
    ohne = Stunden, in denen das Auto geladen hat. frei: nur Wochenenden (True) oder nur Werktage (False)."""
    je: dict[int, list[float]] = {}
    for tag in sorted((d for d in stunden if d < heute), reverse=True)[:tage]:
        if frei is not None and (date.fromisoformat(tag).weekday() > 4) != frei:
            continue
        for h, v in stunden[tag].items():
            try:
                if ohne and (tag, int(h)) in ohne:
                    continue
                w = sum(float(x) for x in v[:3])
                if w > 0.01:
                    je.setdefault(int(h), []).append(w)
            except (TypeError, ValueError):
                continue
    return {h: median(L) for h, L in je.items() if len(L) >= MIN_TAGE}


def _lauf(H: list[dict[str, float]], o: dict[str, float], art: list[str]) -> dict[str, Any]:
    """Einen Plan durchrechnen: Kosten in ct, Ladestand am Ende jeder Stunde, geladene und zurückgehaltene kWh."""
    E, kosten = o["e0"], 0.0
    stand, geladen, frei, sonne, raus = [], [], [], [], []
    for h, a in zip(H, art, strict=True):
        bed, lad, so = h["last"] - h["pv"], 0.0, 0.0
        zeit = h["teil"] * (1 - h["av"])    # solange das Auto lädt, hält der Akku
        aus = max(0.0, min(bed * (1 - h["av"]), o["raus"] * zeit, E - o["emin"]))    # was der Akku liefern könnte
        if a == "netz":
            lad = max(0.0, min(o["lade"] * (h["teil"] if o["autonetz"] else zeit), (o["eziel"] - E) / o["wirk"]))
        if bed < 0 and lad == 0 and (a != "halten" or o["pvhalt"]):
            so = max(0.0, min(-bed - h["auto"], -bed * (1 - h["av"]), o["ladepv"] * zeit, (o["cap"] - E) / o["wirk"]))
            E += so * o["wirk"]
        if a == "":
            E -= aus
            kosten += (max(0.0, bed) - aus) * h["ct"]
        else:
            E += lad * o["wirk"]
            kosten += (max(0.0, bed) + lad) * h["ct"]
        stand.append(E)
        geladen.append(lad)
        frei.append(aus if a else 0.0)
        sonne.append(so)
        raus.append(0.0 if a else aus)
    return {"kosten": kosten - E * o["rest"], "stand": stand, "geladen": geladen, "frei": frei, "sonne": sonne, "raus": raus}


def _taten(H: list[dict[str, float]], r: dict[str, Any], art: list[str]) -> list[str]:
    """Was der Speicher in jeder Stunde tut: netz | auto (das Auto lädt, der Akku hält) | sonne | halten | entladen | ruht."""
    out = []
    for i, h in enumerate(H):
        g = 0.03 * h["teil"]
        out.append("netz" if r["geladen"][i] > g else "auto" if h["av"] >= 0.5 else "sonne" if r["sonne"][i] > g else "halten" if art[i] == "halten" and r["frei"][i] > g else "entladen" if r["raus"][i] > g else "ruht")
    return out


def _phasen(H: list[dict[str, float]], T: list[str], r: dict[str, Any], cap: float) -> list[dict[str, Any]]:
    """Gleiche Stunden hintereinander zu einem Abschnitt der Zeitleiste zusammenfassen."""
    menge = {"netz": "geladen", "sonne": "sonne", "halten": "frei", "entladen": "raus"}
    out: list[dict[str, Any]] = []
    for i, (h, t) in enumerate(zip(H, T, strict=True)):
        if not out or out[-1]["art"] != t:
            out.append({"art": t, "s": h["s"], "kwh": 0.0, "_ct": []})
        p = out[-1]
        p["e"], p["soc"] = h["s"] + 3600, round(r["stand"][i] / cap * 100)
        p["kwh"] += r[menge[t]][i] if t in menge else 0.0
        p["_ct"].append(h["ct"])
    for p in out:
        c = p.pop("_ct")
        p["ct"], p["kwh"] = round(sum(c) / len(c), 1), round(p["kwh"], 1)
        if p["art"] in ("netz", "halten") and (sp := [h for h in H if h["s"] >= p["e"]]):
            x = max(sp, key=lambda h: h["ct"])
            p["spaeter"] = {"s": x["s"], "ct": round(x["ct"], 1)}
    return out


def planen(ein: dict[str, Any]) -> dict[str, Any]:
    """ein: jetzt, preise [(Stunde, ct)], pv {Stunde: kWh}, last {Uhrzeit: kWh}, uhr (Zeitstempel → Uhrzeit), soc, cap, min, ziel (%), lade, raus (kW), wirk (0–1), vorteil (ct).
    Freiwillig: ladepv (kW), pvhalt (Überschuss lädt beim Halten weiter), weg (Stunden, in denen der Plan nicht eingreifen soll),
    auto [{"s", "e", "kwh"}] = Ladezeiten des Autos, autohalt (der Akku hält so lange), autonetz (Netzladen läuft trotzdem)."""
    P = ein["preise"]
    H = []
    for i, (s, ct) in enumerate(P):
        teil = max(0.02, (s + 3600 - ein["jetzt"]) / 3600) if i == 0 else 1.0
        H.append({"s": s, "ct": ct, "teil": teil, "pv": (ein.get("pv") or {}).get(s, 0.0) * PV_SICHER * teil, "last": (ein.get("last") or {}).get(ein["uhr"](s), LAST_KW) * teil})
    for h in H:
        x = [(min(f["e"], h["s"] + 3600) - max(f["s"], h["s"], ein["jetzt"]), f) for f in ein.get("auto") or []]
        kwh = sum(d / max(1, f["e"] - max(f["s"], ein["jetzt"])) * f["kwh"] for d, f in x if d > 0)
        halt = bool(ein.get("autohalt"))
        h["auto"], h["wb"] = (kwh if halt else 0.0), kwh
        h["av"] = min(1.0, sum(d for d, _ in x if d > 0) / 3600 / h["teil"]) if halt else 0.0
        if not halt:
            h["last"] += kwh    # ohne Sperre versorgt der Akku auch das Auto
    cap = float(ein["cap"])
    o = {"cap": cap, "e0": cap * ein["soc"] / 100, "emin": min(cap * ein["soc"] / 100, cap * ein["min"] / 100), "eziel": cap * ein["ziel"] / 100, "lade": ein["lade"], "raus": ein["raus"],
         "wirk": ein["wirk"], "ladepv": ein.get("ladepv") or ein["lade"], "pvhalt": bool(ein.get("pvhalt")), "autonetz": bool(ein.get("autonetz")), "rest": min(ct for _, ct in P)}
    weg, art = set(ein.get("weg") or ()), [""] * len(H)
    ohne = jetzt = _lauf(H, o, art)
    for _ in range(2 * len(H)):
        best = None
        for i in range(len(H)):
            for a in ("netz", "halten"):
                if art[i] == a or H[i]["s"] in weg:
                    continue
                neu = [*art[:i], a, *art[i + 1:]]
                r = _lauf(H, o, neu)
                menge = r["geladen"][i] * o["wirk"] + r["frei"][i]
                plus = jetzt["kosten"] - r["kosten"]
                if menge > 0.05 and plus >= max(1.0, (ein["vorteil"] if a == "netz" else min(HALTEN_CT, ein["vorteil"])) * menge) and (best is None or plus / menge > best[0] + 0.01):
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
    T = _taten(H, jetzt, art)
    teuer = max(H, key=lambda h: h["ct"])
    for b in B:
        sp = [h for h in H if h["s"] >= b["e"]]
        t = max(sp, key=lambda h: h["ct"]) if sp else teuer
        b.update(kwh=round(b["kwh"], 2), ct=round(b["ct"], 1), soc=round(b["soc"]), spaeter={"s": t["s"], "ct": round(t["ct"], 1)})
    return {"bloecke": B, "spart": round(max(0.0, ohne["kosten"] - jetzt["kosten"]) / 100, 2),
            "kurve": [{"s": h["s"], "ct": round(h["ct"], 1), "soc": round(e / cap * 100), "ohne": round(x / cap * 100), "art": a, "tut": t, "pv": round(h["pv"] / h["teil"], 2), "last": round(h["last"] / h["teil"], 2), "auto": round(h["wb"], 2)}
                      for h, e, x, a, t in zip(H, jetzt["stand"], ohne["stand"], art, T, strict=True)],
            "phasen": _phasen(H, T, jetzt, cap), "summe": {k: round(sum(jetzt[q]), 1) for k, q in (("sonne", "sonne"), ("netz", "geladen"), ("raus", "raus"))}}
