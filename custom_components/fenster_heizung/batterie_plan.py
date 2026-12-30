"""Modul 13: Zeitleiste des Sparpiloten für die nächsten Stunden (reine Logik, ohne Home Assistant).

Gerechnet wird im Raster der Preise: Viertelstunden, wenn der Tarif sie liefert, sonst Stunden. Sonne lädt immer, wenn etwas übrig ist.
Der Plan rechnet den Ladestand Schritt für Schritt voraus und sucht die günstigste Folge aus zwei Eingriffen:
- „netz“:   bei billigem Strom aus dem Netz laden
- „halten“: bei mittlerem Preis nicht entladen, damit für eine teurere etwas übrig bleibt (Überschuss lädt weiter, wenn der Speicher das kann)
Verluste und ein Mindestvorteil je kWh sind eingerechnet. Was am Ende übrig bleibt, zählt nur zum billigsten Preis: So lädt der Plan nie auf Verdacht.
"""
from __future__ import annotations

from datetime import date
from statistics import median
from typing import Any

HALTEN_CT = 2          # Halten kostet nichts, deshalb reicht ein kleiner Vorteil
START_CT = 1           # jeder neue Eingriff muss mindestens so viel bringen, sonst springt der Plan zwischen Viertelstunden hin und her
FEHL_CT = 40           # Sparpilot 2: so schwer wiegt jede kWh, die zu Beginn einer teuren Zeit fehlt
SCHON_CT = 0.4         # so viel „kostet“ es je Stunde, ganz voll zu stehen (nur beim Suchen)
FEIN = 120             # Stufen des Ladestands beim Suchen
MAX_H = 36
LAST_KW = 0.4          # ohne gelernten Verbrauch
MIN_TAGE = 3
VERSCHLEISS_CT = 4     # Sparpilot 3: angenommene Alterung je kWh, die in den Akku geht
FAELLE = (0.6, 1.0, 1.3)   # Sparpilot 3: wenig, normal, viel Sonne (Faktor auf die Prognose)
PV_SICHER = 0.8        # die Prognose verspricht oft etwas zu viel (ohne gelernten Faktor)


def raster(reihe: list[dict[str, Any]] | None) -> int:
    """900, wenn sich die Preise innerhalb einer Stunde unterscheiden, sonst 3600."""
    S: dict[int, set[float]] = {}
    for x in reihe or []:
        if x["d"] < 3600:
            S.setdefault(int(x["s"] // 3600), set()).add(round(float(x["ct"]), 3))
    return 900 if any(len(v) > 1 for v in S.values()) else 3600


def preisreihe(reihe: list[dict[str, Any]] | None, jetzt: float, d: int = 3600) -> list[tuple[int, float]]:
    """Preisreihe → [(Beginn, ct)] im Raster d, lückenlos ab dem laufenden Schritt. Ein Festpreis ergibt nichts."""
    S: dict[int, list[tuple[float, float]]] = {}
    for x in reihe or []:
        if x["d"] > 7200:
            continue
        t, ende = float(x["s"]), float(x["s"]) + x["d"]
        while t < ende:
            h = int(t // d) * d
            e = min(ende, h + d)
            S.setdefault(h, []).append((e - t, float(x["ct"])))
            t = e
    out, h = [], int(jetzt // d) * d
    while h in S and len(out) < MAX_H * 3600 // d:
        out.append((h, sum(z * c for z, c in S[h]) / sum(z for z, _ in S[h])))
        h += d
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


def _schritt(h: dict[str, float], a: str, E: float, o: dict[str, float]) -> tuple[float, float, float, float, float]:
    """Ein Schritt: (Ladestand danach, Kosten in ct, aus dem Netz geladen, was der Akku liefern könnte, aus Sonne geladen)."""
    bed, lad, so = h["last"] - h["pv"], 0.0, 0.0
    zeit = h["teil"] * (1 - h["av"])    # solange das Auto lädt, hält der Akku
    aus = max(0.0, min(bed * (1 - h["av"]), o["raus"] * zeit, E - o["emin"]))
    if a == "netz":
        lad = max(0.0, min(o["lade"] * (h["teil"] if o["autonetz"] else zeit), ((o["cap"] if o["neg"] and h["ct"] < 0 else o["eziel"]) - E) / o["wirk"]))
    if bed < 0 and lad == 0 and a != "export" and (a != "halten" or o["pvhalt"]):
        so = max(0.0, min(-bed - h["auto"], -bed * (1 - h["av"]), o["ladepv"] * zeit, (o["cap"] - E) / o["wirk"]))
        E += so * o["wirk"]
    # Sparpilot 3 (sonst beides 0): was eingespeist wird, bringt Geld; was in den Akku geht, lässt ihn altern
    mehr = o.get("verschleiss", 0.0) * (lad + so) * o["wirk"] - o.get("verg", 0.0) * max(0.0, -bed - h["auto"] - so)
    if a == "":
        return E - aus, (max(0.0, bed) - aus) * h["ct"] + mehr, 0.0, aus, so
    return E + lad * o["wirk"], (max(0.0, bed) + lad) * h["ct"] + mehr, lad, aus, so


def _fehlt(h: dict[str, float], E: float, o: dict[str, Any]) -> float:
    """Aufschlag in ct, wenn zu Beginn einer teuren Zeit weniger im Akku ist als verlangt."""
    return sum(max(0.0, soll - E) * FEHL_CT for von, soll in o["auf"] if h["s"] < von <= h["e"])


def _lauf(H: list[dict[str, float]], o: dict[str, float], art: list[str]) -> dict[str, Any]:
    """Einen Plan durchrechnen: Kosten in ct, Ladestand am Ende jedes Schritts, geladene und zurückgehaltene kWh."""
    E, kosten = o["e0"], 0.0
    r: dict[str, Any] = {k: [] for k in ("stand", "geladen", "frei", "sonne", "raus")}
    for h, a in zip(H, art, strict=True):
        E, k, lad, aus, so = _schritt(h, a, E, o)
        kosten += k
        for n, v in (("stand", E), ("geladen", lad), ("frei", aus if a else 0.0), ("sonne", so), ("raus", 0.0 if a else aus)):
            r[n].append(v)
    return {"kosten": kosten - E * o["rest"], **r}


def _suchen(H: list[dict[str, float]], o: dict[str, float], frei: list[bool], vorteil: float) -> list[str]:
    """Die günstigste Folge. Von links nach rechts wird je Ladestand (in Stufen) nur der beste Weg behalten. Der Mindestvorteil je kWh zählt wie ein Aufpreis."""
    stufe, wert, halten = max(0.01, o["cap"] / FEIN), sum(h["ct"] for h in H) / len(H), min(HALTEN_CT, vorteil)
    W: dict[tuple[int, str], tuple[float, float, Any]] = {(0, ""): (0.0, o["e0"], None)}
    for h, darf in zip(H, frei, strict=True):
        N: dict[tuple[int, str], tuple[float, float, Any]] = {}
        for (_, vor), (k0, E0, weg) in W.items():
            for a in ("", "netz", "halten", *(("export",) if o.get("verg") and h["pv"] > h["last"] else ())) if darf else ("",):
                E, k, lad, aus, _so = _schritt(h, a, E0, o)
                if (a == "netz" and lad < 1e-6) or (a == "halten" and aus < 1e-6):
                    continue
                if a == "netz" and o["netz_ct"] is not None and h["ct"] > max(0.0, o["netz_ct"]):
                    continue
                k += _fehlt(h, E, o)
                if a:
                    k += (vorteil if h["ct"] >= 0 or not o["neg"] else 0.0) * lad * o["wirk"] if a == "netz" else halten * aus
                    k += START_CT if a != vor else 0.0
                if o["schonen"] and E > 0.9 * o["cap"]:
                    k += SCHON_CT * h["teil"] * (E / o["cap"] - 0.9) * 10
                art = vor if not a and aus < 1e-6 else a    # wo ohnehin nichts passiert, läuft der Eingriff gedanklich weiter
                key, k = (round(E / stufe), art), k + k0
                alt = N.get(key)
                if alt is None or k - E * wert < alt[0] - alt[1] * wert - 1e-9:
                    N[key] = (k, E, (a, weg))
        W = N
    _, _, weg = min(W.values(), key=lambda x: x[0] - x[1] * o["rest"])
    art: list[str] = []
    while weg:
        a, weg = weg
        art.append(a)
    return art[::-1]


def _taten(H: list[dict[str, float]], r: dict[str, Any], art: list[str]) -> list[str]:
    """Was der Speicher in jedem Schritt tut: netz | auto (das Auto lädt, der Akku hält) | sonne | halten | entladen | ruht."""
    out = []
    for i, h in enumerate(H):
        g = 0.03 * h["teil"]
        out.append("netz" if r["geladen"][i] > g else "auto" if h["av"] >= 0.5 else "sonne" if r["sonne"][i] > g else "halten" if art[i] == "halten" and r["frei"][i] > g else "entladen" if r["raus"][i] > g else "ruht")
    return out


def _phasen(H: list[dict[str, float]], T: list[str], r: dict[str, Any], cap: float) -> list[dict[str, Any]]:
    """Gleiche Schritte hintereinander zu einem Abschnitt der Zeitleiste zusammenfassen."""
    menge = {"netz": "geladen", "sonne": "sonne", "halten": "frei", "entladen": "raus"}
    out: list[dict[str, Any]] = []
    for i, (h, t) in enumerate(zip(H, T, strict=True)):
        if not out or out[-1]["art"] != t:
            out.append({"art": t, "s": h["s"], "kwh": 0.0, "_ct": []})
        p = out[-1]
        p["e"], p["soc"] = h["e"], round(r["stand"][i] / cap * 100)
        p["kwh"] += r[menge[t]][i] if t in menge else 0.0
        p["_ct"].append(h["ct"])
    for p in out:
        c = p.pop("_ct")
        p["ct"], p["kwh"] = round(sum(c) / len(c), 1), round(p["kwh"], 1)
        if p["art"] in ("netz", "halten") and (sp := [h for h in H if h["s"] >= p["e"]]):
            x = max(sp, key=lambda h: h["ct"])
            p["spaeter"] = {"s": x["s"], "ct": round(x["ct"], 1)}
    return out


def _vorbereiten(ein: dict[str, Any]) -> tuple[list[dict[str, float]], dict[str, Any], list[bool], int]:
    """ein: jetzt, preise [(Beginn, ct)], d (Raster in s, 3600 oder 900), pv {Stunde: kWh}, last {Uhrzeit: kWh je Stunde}, uhr (Zeitstempel → Uhrzeit), soc, cap, min, ziel (%), lade, raus (kW), wirk (0–1), vorteil (ct).
    Freiwillig: ladepv (kW), pvhalt (Überschuss lädt beim Halten weiter), weg (Viertelstunden, in denen der Plan nicht eingreifen soll),
    pvf (Faktor je Zeitstempel auf die Prognose), neg (bei negativen Preisen ganz voll laden), schonen (nicht lange ganz voll stehen),
    auto [{"s", "e", "kwh"}] = Ladezeiten des Autos, autohalt (der Akku hält so lange), autonetz (Netzladen läuft trotzdem),
    extra [{"s", "e", "kwh"}] = was laufende Geräte noch zusätzlich brauchen."""
    P, d = ein["preise"], int(ein.get("d") or 3600)
    H: list[dict[str, float]] = []
    for i, (s, ct) in enumerate(P):
        teil = max(0.02 * d, s + d - ein["jetzt"]) / 3600 if i == 0 else d / 3600    # in Stunden
        H.append({"s": s, "e": s + d, "ct": ct, "teil": teil, "pv": (ein.get("pv") or {}).get(int(s // 3600) * 3600, 0.0) * (ein["pvf"](s) if ein.get("pvf") else PV_SICHER) * teil, "last": (ein.get("last") or {}).get(ein["uhr"](s), LAST_KW) * teil})
    for h in H:
        x = [(min(f["e"], h["e"]) - max(f["s"], h["s"], ein["jetzt"]), f) for f in ein.get("auto") or []]
        kwh = sum(d / max(1, f["e"] - max(f["s"], ein["jetzt"])) * f["kwh"] for d, f in x if d > 0)
        halt = bool(ein.get("autohalt"))
        h["auto"], h["wb"] = (kwh if halt else 0.0), kwh
        h["av"] = min(1.0, sum(d for d, _ in x if d > 0) / 3600 / h["teil"]) if halt else 0.0
        if not halt:
            h["last"] += kwh    # ohne Sperre versorgt der Akku auch das Auto
    for x in ein.get("extra") or []:    # laufende Geräte: ihr Rest kommt auf den üblichen Verbrauch
        ganz = x["e"] - max(x["s"], ein["jetzt"])
        for h in H:
            if ganz > 0 and (teil := min(x["e"], h["e"]) - max(x["s"], h["s"], ein["jetzt"])) > 0:
                h["last"] += x["kwh"] * teil / ganz
    cap = float(ein["cap"])
    o = {"verg": float(ein.get("verg") or 0.0), "verschleiss": float(ein.get("verschleiss") or 0.0), "cap": cap, "e0": cap * ein["soc"] / 100, "emin": min(cap * ein["soc"] / 100, cap * ein["min"] / 100), "eziel": cap * ein["ziel"] / 100, "lade": ein["lade"], "raus": ein["raus"],
         "wirk": ein["wirk"], "ladepv": ein.get("ladepv") or ein["lade"], "pvhalt": bool(ein.get("pvhalt")), "autonetz": bool(ein.get("autonetz")), "rest": max(0.0, min(ct for _, ct in P)), "neg": bool(ein.get("neg")), "schonen": bool(ein.get("schonen")), "netz_ct": None, "auf": []}
    if g := ein.get("grenzen"):    # Sparpilot 2: die KI setzt nur Grenzen, gerechnet wird hier
        o["eziel"] = min(o["eziel"], cap * g["netz_max"] / 100)
        o["netz_ct"], o["auf"] = g["netz_ct"], [(a["von"], cap * max(a["pct"], 0) / 100) for a in g["aufheben"] if a["von"] > ein["jetzt"]]
    weg = {int(x) for x in ein.get("weg") or ()}
    frei = [not any(q in weg for q in range(int(h["s"]), int(h["e"]), 900)) for h in H]
    return H, o, frei, d


def planen(ein: dict[str, Any]) -> dict[str, Any]:
    """Die günstigste Folge suchen. Eingaben siehe _vorbereiten."""
    H, o, frei, d = _vorbereiten(ein)
    ohne = _lauf(H, o, [""] * len(H))
    art = _suchen(H, o, frei, ein["vorteil"])
    jetzt = _lauf(H, o, art)
    strafe = lambda r: sum(_fehlt(h, e, o) for h, e in zip(H, r["stand"], strict=True))  # noqa: E731
    if jetzt["kosten"] + strafe(jetzt) > ohne["kosten"] + strafe(ohne) - START_CT:    # lohnt sich unterm Strich nicht
        art, jetzt = [""] * len(H), ohne
    return _ergebnis(H, o, art, jetzt, ohne, d)


def sparpilot3(ein: dict[str, Any]) -> dict[int, str]:
    """Sparpilot 3 (bisher nur gedacht): je Sonnen-Fall die beste Folge suchen und die nehmen, die über alle Fälle am wenigsten kostet.
    ein wie bei planen, dazu verg (ct je eingespeister kWh) und verschleiss (ct je kWh in den Akku)."""
    H, o, frei, _d = _vorbereiten(ein)
    S = [[{**h, "pv": h["pv"] * f} for h in H] for f in FAELLE]

    def wert(art: list[str]) -> float:
        summe = 0.0
        for X in S:
            r = _lauf(X, o, art)
            summe += r["kosten"] + sum(_fehlt(h, e, o) for h, e in zip(X, r["stand"], strict=True))
        return summe / len(S) + (START_CT if any(art) else 0)

    art = min([[""] * len(H), *(_suchen(X, o, frei, ein["vorteil"]) for X in S)], key=wert)
    return {int(h["s"]): a for h, a in zip(H, art, strict=True)}


def bewerten(ein: dict[str, Any], arten: dict[int, str]) -> dict[str, Any]:
    """Einen fremden Plan (KI) durchrechnen: {Beginn: netz | halten | ""}. Grenzen des Speichers, das Auto und ausgelassene Zeiten gelten wie beim eigenen."""
    H, o, frei, d = _vorbereiten(ein)
    art = [arten.get(int(h["s"]), "") if f else "" for h, f in zip(H, frei, strict=True)]
    return _ergebnis(H, o, art, _lauf(H, o, art), _lauf(H, o, [""] * len(H)), d)


def _ergebnis(H: list[dict[str, float]], o: dict[str, Any], art: list[str], jetzt: dict[str, Any], ohne: dict[str, Any], d: int) -> dict[str, Any]:
    cap = o["cap"]
    B: list[dict[str, Any]] = []
    for i, a in enumerate(art):
        kwh = jetzt["geladen"][i] if a == "netz" else jetzt["frei"][i]
        if not a or kwh < 0.03 * d / 3600:
            continue
        h = H[i]
        if B and B[-1]["art"] == a and B[-1]["e"] == h["s"]:
            b = B[-1]
            b["ct"] = (b["ct"] * b["kwh"] + h["ct"] * kwh) / (b["kwh"] + kwh)
            b["e"], b["kwh"], b["soc"] = h["e"], b["kwh"] + kwh, jetzt["stand"][i] / cap * 100
        else:
            B.append({"art": a, "s": h["s"], "e": h["e"], "kwh": kwh, "ct": h["ct"], "soc": jetzt["stand"][i] / cap * 100})
    T = _taten(H, jetzt, art)
    teuer = max(H, key=lambda h: h["ct"])
    for b in B:
        sp = [h for h in H if h["s"] >= b["e"]]
        t = max(sp, key=lambda h: h["ct"]) if sp else teuer
        if o["neg"] and b["art"] == "netz" and any(h["ct"] < 0 for h in H if b["s"] <= h["s"] < b["e"]):
            b["voll"] = True
        b.update(kwh=round(b["kwh"], 2), ct=round(b["ct"], 1), soc=round(b["soc"]), spaeter={"s": t["s"], "ct": round(t["ct"], 1)})
    return {"d": d, "bloecke": B, "spart": round((ohne["kosten"] - jetzt["kosten"]) / 100, 2) + 0.0,
            "kurve": [{"s": h["s"], "ct": round(h["ct"], 1), "soc": round(e / cap * 100), "ohne": round(x / cap * 100), "art": a, "tut": t, "pv": round(h["pv"] / h["teil"], 2), "last": round(h["last"] / h["teil"], 2), "auto": round(h["wb"], 2)}
                      for h, e, x, a, t in zip(H, jetzt["stand"], ohne["stand"], art, T, strict=True)],
            "phasen": _phasen(H, T, jetzt, cap), "summe": {k: round(sum(jetzt[q]), 1) for k, q in (("sonne", "sonne"), ("netz", "geladen"), ("raus", "raus"))}}
