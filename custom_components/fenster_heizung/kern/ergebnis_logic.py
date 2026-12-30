"""next2 N11 – Bericht und Ziele: Rechnen mit Tageswerten (rein, ohne Home Assistant, damit testbar).

Ein Tag: {"use" Verbrauch, "net" davon aus dem Netz, "sonne" davon aus Sonne (auch über den Akku), "gen" erzeugt, "eur" Stromkosten, "note" Komfort-Note, "spar" durch den Hausplan}.
Alles in kWh und Euro; fehlende Werte sind None. Verglichen wird nur, wenn beide Zeiträume genug Tage haben.
"""
from __future__ import annotations

import calendar
from datetime import date, timedelta
from typing import Any

MONATE = ("Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember")
ZIEL_ARTEN: dict[str, dict[str, Any]] = {
    "sonne": {"name": "Sonnenanteil", "einheit": "%", "hoch": True, "von": 5, "bis": 100},
    "autarkie": {"name": "Autarkie", "einheit": "%", "hoch": True, "von": 5, "bis": 100},
    "kosten": {"name": "Stromkosten", "einheit": "€", "hoch": False, "von": 1, "bis": 2000},
    "ertrag": {"name": "Solarertrag", "einheit": "kWh", "hoch": True, "von": 5, "bis": 9999},
    "note": {"name": "Komfort-Note", "einheit": "", "hoch": False, "von": 1, "bis": 5},
}
SUMMEN = {"kosten": "eur", "ertrag": "gen"}   # Ziele, die über den Monat anwachsen: Feld im Tag
GENUG = 0.8     # so viel Anteil der Tage muss gemessen sein
MAX_ZIELE = 6


def tage_im(ym: str) -> int:
    return calendar.monthrange(int(ym[:4]), int(ym[5:7]))[1]


def monat_vor(ym: str, n: int = 1) -> str:
    m = int(ym[:4]) * 12 + int(ym[5:7]) - 1 - n
    return f"{m // 12:04d}-{m % 12 + 1:02d}"


def mname(ym: str, jahr: bool = False) -> str:
    return MONATE[int(ym[5:7]) - 1] + (f" {ym[:4]}" if jahr else "")


def tag_aus(v: dict[str, float]) -> dict[str, float]:
    """Zeile des Energiebuchs → Anteile. Der Akku zählt so weit als Sonne, wie er mit Sonne geladen wurde."""
    chg = v.get("chg", 0) or 0
    anteil = min(1.0, v.get("pvb", 0) / chg) if chg > 0.05 else 1.0
    return {"use": v["pv"] + v["bat"] + v["net"], "net": v["net"], "sonne": v["pv"] + v["bat"] * anteil, "gen": v["gen"], "imp": v["imp"], "exp": v["exp"]}


def summe(tage: dict[str, dict[str, Any]], ym: str, bis_tag: int | None = None) -> dict[str, Any]:
    """Monat zusammenfassen. `bis_tag`: nur die ersten Tage (Vergleich mit einem laufenden Monat)."""
    L = {d: t for d, t in tage.items() if d[:7] == ym and (bis_tag is None or int(d[8:]) <= bis_tag)}
    e = [t for t in L.values() if t.get("use", 0) > 0]
    use = sum(t["use"] for t in e)
    noten = [t["note"] for t in L.values() if t.get("note") is not None]
    k = [t["eur"] for t in e if t.get("eur") is not None]
    return {"ym": ym, "tage": len(e), "von": min(L) if L else None, "use": round(use, 1), "gen": round(sum(t.get("gen", 0) for t in e), 1),
            "sonne": round(sum(t["sonne"] for t in e) / use * 100, 1) if use > 0 else None, "autarkie": round((1 - sum(t["net"] for t in e) / use) * 100, 1) if use > 0 else None,
            "kosten": round(sum(k), 2) if k else None, "ertrag": round(sum(t.get("gen", 0) for t in e), 1) if any(t.get("gen", 0) > 0 for t in e) else None, "note": round(sum(noten) / len(noten), 1) if noten else None, "notentage": len(noten),
            "spar": round(sum(t.get("spar") or 0 for t in L.values()), 2), "spartage": sum(1 for t in L.values() if t.get("spar") is not None)}


def _eur(v: float) -> str:
    return f"{abs(v):.0f} €" if abs(v) >= 10 else f"{abs(v):.2f} €".replace(".", ",")


def vergleich(tage: dict[str, dict[str, Any]], ym: str, vorjahr: bool, bis_tag: int | None = None) -> dict[str, Any] | None:
    """Vorjahr nur, wenn erlaubt und genug gemessen ist, sonst der Vormonat."""
    n = bis_tag or tage_im(ym)
    for art, v in ([("jahr", monat_vor(ym, 12))] if vorjahr else []) + [("monat", monat_vor(ym, 1))]:
        s = summe(tage, v, bis_tag)
        if s["tage"] >= min(n, tage_im(v)) * GENUG:
            return {**s, "art": art, "name": mname(v, jahr=art == "jahr")}
    return None


def satz(s: dict[str, Any], v: dict[str, Any] | None, name: str, laeuft: bool) -> str:
    if not s["tage"]:
        return "Für diesen Monat gibt es noch keine Stromwerte."
    zeit = " bisher" if laeuft else ""
    if v and s["kosten"] is not None and v["kosten"] is not None and abs(s["kosten"] - v["kosten"]) >= 1:
        d = s["kosten"] - v["kosten"]
        mehr = "mehr" if d > 0 else "weniger"
        warum = ""
        if s["sonne"] is not None and v["sonne"] is not None and abs(s["sonne"] - v["sonne"]) >= 3:
            hoeher = s["sonne"] > v["sonne"]
            if hoeher != (d > 0):
                warum = ", weil mehr Strom von der Sonne kam" if hoeher else ", weil weniger Strom von der Sonne kam"
        elif abs(s["use"] - v["use"]) >= 0.08 * max(v["use"], 1):
            mehr_v = s["use"] > v["use"]
            if mehr_v == (d > 0):
                warum = ", weil ihr mehr Strom gebraucht habt" if mehr_v else ", weil ihr weniger Strom gebraucht habt"
        if laeuft:
            return f"Bisher {_eur(d)} {mehr} als in den gleichen Tagen im {v['name']}{warum}."
        return f"{_eur(d)} {mehr} als im {v['name']}{warum}."
    if s["sonne"]:
        return f"{s['sonne']:.0f} % eures Stroms kamen{zeit} im {name} von der Sonne."
    return f"Ihr habt{zeit} im {name} {s['use']:.0f} kWh Strom gebraucht."


def bericht(tage: dict[str, dict[str, Any]], ym: str, heute: date, vorjahr: bool) -> dict[str, Any]:
    laeuft = ym == heute.isoformat()[:7]
    bis = max(1, heute.day - 1) if laeuft else None
    s = summe(tage, ym, None)
    v = vergleich(tage, ym, vorjahr, bis)
    jahr = [{"ym": m, "name": MONATE[int(m[5:7]) - 1][:3], "wert": (x := summe(tage, m))["sonne"], "kosten": x["kosten"], "tage": x["tage"]} for m in (monat_vor(ym, i) for i in range(11, -1, -1))]
    n = (heute.day if laeuft else tage_im(ym))
    return {"ym": ym, "name": mname(ym, True), "laeuft": laeuft, "satz": satz(s, v, mname(ym), laeuft), "s": s, "v": v, "jahr": jahr, "luecke": max(0, n - s["tage"]) if s["tage"] else 0}


def ebuch_text(r: dict[str, Any], ym: str) -> str:
    """Meldung am Monatsanfang aus der Übersicht des Energiebuchs. Leer, wenn es nichts zu melden gibt."""
    h, w = r["haus"], sum(x["eur"] for x in r.get("weitere") or [])
    if h["imp"] < 0.05 and w < 0.005:
        return ""
    e = lambda v: f"{v:.2f} €".replace(".", ",")  # noqa: E731
    t = f"{e(h['bez'] - h['ver'])} für Strom" + (f", mit weiteren Kosten {e(h['bez'] - h['ver'] + w)}" if w >= 0.005 else "") + "."
    z = max((x for x in r["zeilen"]), key=lambda x: x["eur"], default=None)
    n = {"ev": "das Auto", "gs": "die Geräte", "fh": "Heizung und Luft", "ww": "das Warmwasser", "ef": "die weiteren Geräte", "bt": "das Laden des Akkus"}
    return t + (f" Am meisten davon: {n[z['id']]} mit {e(z['eur'])}." if z and z["eur"] >= 1 and z["id"] in n else "")


# ---------------------------------------------------------------- Ziele
def ziel_sauber(raw: Any) -> dict[str, Any] | None:
    r = raw if isinstance(raw, dict) else {}
    a, ym = ZIEL_ARTEN.get(r.get("art") if isinstance(r.get("art"), str) else ""), r.get("ym")
    try:
        ok = isinstance(ym, str) and len(ym) == 7 and date.fromisoformat(ym + "-01")
        w = round(float(r.get("wert")), 1)
    except (TypeError, ValueError):
        return None
    return {"art": r["art"], "ym": ym, "wert": w} if a and ok and a["von"] <= w <= a["bis"] else None


def ziele_sauber(raw: Any) -> list[dict[str, Any]]:
    out: dict[tuple[str, str], dict[str, Any]] = {}
    for z in raw if isinstance(raw, list) else []:
        if (s := ziel_sauber(z)) is not None:
            out[(s["ym"], s["art"])] = s   # je Monat und Art eines
    return sorted(out.values(), key=lambda z: (z["ym"], list(ZIEL_ARTEN).index(z["art"])))


def vorschlag(tage: dict[str, dict[str, Any]], art: str, ym: str) -> dict[str, Any] | None:
    """Aus den eigenen Werten: der gleiche Monat im Vorjahr, sonst der Schnitt der letzten drei Monate, jeweils etwas besser."""
    vj = summe(tage, monat_vor(ym, 12))
    if vj[art] is not None and (vj["tage"] if art != "note" else vj["notentage"]) >= tage_im(ym) * GENUG:
        basis, woher = vj[art], mname(monat_vor(ym, 12), True)
    else:
        w = []
        for i in range(1, 4):
            s = summe(tage, monat_vor(ym, i))
            t = s["tage"] if art != "note" else s["notentage"]
            if s[art] is not None and t >= 10:
                w.append(s[art] / t * tage_im(ym) if art in SUMMEN else s[art])
        if not w:
            return None
        basis, woher = sum(w) / len(w), "letzte Monate"
    a = ZIEL_ARTEN[art]
    ziel = {"kosten": round(basis * 0.95), "note": round(max(1, basis - 0.1), 1), "ertrag": round(basis * 1.03)}.get(art, round(min(98, basis + 2)))
    return {"wert": max(a["von"], ziel), "basis": round(basis, 1), "woher": woher}


def stand(tage: dict[str, dict[str, Any]], z: dict[str, Any], heute: date) -> dict[str, Any]:
    """Wo steht das Ziel, und wohin führt der Monat? Die Spanne kommt aus dem Monat bisher und den letzten sieben Tagen."""
    art, a = z["art"], ZIEL_ARTEN[z["art"]]
    hm = heute.isoformat()[:7]
    s = summe(tage, z["ym"])
    ist, n = s[art], tage_im(z["ym"])
    aus: dict[str, Any] = {**z, "name": a["name"], "einheit": a["einheit"], "hoch": a["hoch"], "ist": ist, "rest": None, "von": None, "bis": None}
    if z["ym"] > hm:
        return {**aus, "ist": None, "lage": "kommt", "text": f"beginnt am 1. {mname(z['ym'])}"}
    gut = lambda w: w is not None and (w >= z["wert"] if a["hoch"] else w <= z["wert"])  # noqa: E731
    if z["ym"] < hm:
        return {**aus, "lage": "geschafft" if gut(ist) else "verfehlt" if ist is not None else "leer", "text": "geschafft" if gut(ist) else "nicht geschafft" if ist is not None else "keine Werte"}
    rest = n - heute.day
    aus["rest"] = rest
    if ist is None:
        return {**aus, "lage": "leer", "text": "Es gibt noch keine Werte für diesen Monat."}
    seit = (heute - timedelta(days=7)).isoformat()
    L = [t for d, t in tage.items() if seit <= d < heute.isoformat()]
    werte = [ist] if art not in SUMMEN else []
    if (feld := SUMMEN.get(art)):
        voll = {d: t for d, t in tage.items() if d[:7] == z["ym"] and d < heute.isoformat() and t.get(feld) is not None}
        if voll:
            bisher = sum(t[feld] for t in voll.values())
            werte.append(bisher / len(voll) * n)
            k7 = [t[feld] for t in L if t.get(feld) is not None]
            if k7:
                werte.append(bisher + sum(k7) / len(k7) * (n - len(voll)))
    else:
        if art == "note":
            w7 = [t["note"] for t in L if t.get("note") is not None]
            neu = sum(w7) / len(w7) if w7 else None
        else:
            u = sum(t.get("use", 0) for t in L)
            neu = None if u <= 0 else (sum(t["sonne"] for t in L if t.get("use")) if art == "sonne" else u - sum(t["net"] for t in L if t.get("use"))) / u * 100
        if neu is not None:
            werte.append((ist * heute.day + neu * rest) / n)
    lo, hi = min(werte or [ist]), max(werte or [ist])
    d = 1 if art == "note" else 0
    f = lambda w: f"{w:.{d}f}".replace(".", ",")  # noqa: E731
    e = f" {a['einheit']}" if a["einheit"] else ""
    lage = "gut" if gut(lo) and gut(hi) else "knapp" if gut(lo) or gut(hi) else "schlecht"
    hr = f"Hochrechnung {f(lo)} bis {f(hi)}{e}" if f(lo) != f(hi) else f"Hochrechnung {f(lo)}{e}"
    return {**aus, "von": round(lo, 1), "bis": round(hi, 1), "lage": lage, "text": f"{'letzter Tag' if rest == 0 else 'noch 1 Tag' if rest == 1 else f'noch {rest} Tage'}, {hr}"}
