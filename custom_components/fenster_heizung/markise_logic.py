"""Modul 6, Markise: reine Rechnung (ohne Home Assistant) – wann sie drin sein muss und wann Schatten lohnt.

Stellung: 0 = ganz drin, 100 = ganz draußen. Im Zweifel fährt sie ein: Einmal zu viel kostet Schatten, einmal zu wenig die Markise.
"""
from __future__ import annotations

import math
import re
from typing import Any

KLASSEN = {"0": 20, "1": 28, "2": 38, "3": 49, "?": 28}      # Windwiderstandsklasse nach DIN EN 13561, höchste Geschwindigkeit in km/h
STUFEN = ("knoepfe", "schuetzen", "beschatten")
MAX = 6                                                       # Überdachung mit Tuch oben und drei Seiten, dazu zwei weitere
TYPEN = ("", "auf", "unter", "senk")                          # Gelenkarm, auf oder unter der Überdachung, senkrecht
VORLAUF, OHNE_WINDMESSER, GEWITTER = 1800, 3600, 3600        # so früh vor Wind und Gewitter fährt sie ein, in Sekunden
BLIND_S = 1800                                                # so lange darf jeder Wetterwert fehlen
FROST = 3
RUHIG = 0.75                                                  # ausfahren nur mit Abstand zur Grenze
LOHNT, KLAR, TRUEB, NACH_WIND, AM_TAG = 2700, 600, 1800, 1800, 6
PROBELAUF, MIT_SONNE = 14, 3                                  # Tage, bis sie von selbst ausfahren darf, und wie viele davon Schatten gebraucht hätten
OHNE_BOE = 1.5                                                # meldet eine Quelle nur den mittleren Wind, wird die Böe so geschätzt
RICHTUNGEN = ("N", "NO", "O", "SO", "S", "SW", "W", "NW")
_COVER = re.compile(r"^cover\.[a-z0-9_]+$")
_BOE = re.compile(r"b(ö|oe)e|gust|spitze|max", re.I)


def _zahl(v: Any, lo: int, hi: int, d: int) -> int:
    try:
        x = float(v)
    except (TypeError, ValueError):
        return d
    return int(min(hi, max(lo, x))) if math.isfinite(x) else d


def sauber(x: Any) -> dict[str, Any] | None:
    """raus "" = Fahrprobe fehlt, sonst der Befehl, der sie ausfährt. um = die Prozente zählen andersherum. lauf = Beginn des Probelaufs."""
    if not isinstance(x, dict) or not isinstance(x.get("e"), str) or not _COVER.match(x["e"]):
        return None
    k = x.get("klasse") if x.get("klasse") in (*KLASSEN, "eigen") else "?"
    raus = x.get("raus") if x.get("raus") in ("open", "close") else ""
    return {"e": x["e"], "name": str(x.get("name") or "").strip()[:40], "typ": x.get("typ") if x.get("typ") in TYPEN else "", "raus": raus, "um": bool(x.get("um")), "klasse": k, "grenze": _zahl(x.get("grenze"), 15, 60, 28) if k == "eigen" else KLASSEN[k],
            "stufe": x.get("stufe") if x.get("stufe") in STUFEN and raus else "knoepfe", "regen": x.get("regen") is not False, "gewitter": x.get("gewitter") is not False, "abend": x.get("abend") is not False,
            "seite": x.get("seite") if x.get("seite") in RICHTUNGEN else "", "warm": _zahl(x.get("warm"), 5, 30, 18), "weit": _zahl(x.get("weit"), 30, 100, 100), "lauf": _zahl(x.get("lauf"), 0, 2**40, 0)}


def liste(L: Any) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for x in L if isinstance(L, list) else []:
        s = sauber(x)
        if s and s["e"] not in {y["e"] for y in out} and len(out) < MAX:
            out.append(s)
    return out


def nennt_boeen(name: str) -> bool:
    return bool(_BOE.search(name))


def uhr(t: float, tz: Any) -> str:
    from datetime import datetime  # noqa: PLC0415

    d = datetime.fromtimestamp(t, tz)
    return f"{d.hour}:{d.minute:02d}"


# ---------------------------------------------------------------- Muss sie drin sein?
# u: {"wind": {"wert", "eigen", "frisch"} oder None, "nass": bool, "temp", "stunden": [{"t", "boeen", "regen", "gewitter"}], "warnungen": [{"art", "ab"}], "vorhersage": bool, "sonnig", "hoch" (Sonnenhöhe)}
def kommt(m: dict[str, Any], u: dict[str, Any], jetzt: float) -> list[dict[str, Any]]:
    """Wind und Gewitter, die angesagt sind: ab wann, und wann sie dafür einfährt (los)."""
    out, vor = [], VORLAUF if u["wind"] and u["wind"]["eigen"] else OHNE_WINDMESSER
    S = [h for h in u["stunden"] if h["t"] + 3600 > jetzt]
    W = [h for h in S if (h["boeen"] or 0) >= m["grenze"]]
    if W:
        spitze = max(h["boeen"] for h in W if h["t"] - W[0]["t"] < 12 * 3600)
        out.append({"art": "wind", "ab": W[0]["t"], "los": W[0]["t"] - vor, "was": f"Böen bis {spitze:.0f} km/h"})
    for w in u["warnungen"]:
        if w["art"] == "storm":
            out.append({"art": "wind", "ab": w["ab"], "los": w["ab"] - vor, "was": "Sturm laut Warnung"})
    if m["gewitter"]:
        G = [h["t"] for h in S if h["gewitter"]] + [w["ab"] for w in u["warnungen"] if w["art"] in ("thunder", "hail")]
        if G:
            out.append({"art": "gewitter", "ab": min(G), "los": min(G) - GEWITTER, "was": "Gewitter"})
    return sorted(out, key=lambda x: x["los"])


def gruende(m: dict[str, Any], u: dict[str, Any], jetzt: float, blind_seit: float, tz: Any = None) -> list[dict[str, Any]]:
    """Was gerade dafür spricht, dass sie drin ist, das Dringendste zuerst. hart = dagegen fährt niemand aus."""
    out = []
    w = u["wind"]
    if w and w["wert"] >= m["grenze"]:
        out.append({"art": "boe", "hart": True, "text": f"Böe {w['wert']} km/h, Grenze {m['grenze']}"})
    for x in kommt(m, u, jetzt):
        if x["los"] <= jetzt and x["art"] not in {y["art"] for y in out}:
            out.append({"art": x["art"], "hart": True, "text": f"{x['was']} ab {uhr(x['ab'], tz)} Uhr" if x["ab"] > jetzt else x["was"]})
    if m["regen"] and u["nass"]:
        out.append({"art": "regen", "hart": False, "text": "Es regnet"})
    if blind_seit and jetzt - blind_seit >= BLIND_S:
        out.append({"art": "blind", "hart": False, "text": "Seit einer halben Stunde fehlen alle Wetterwerte"})
    if m["abend"] and u["hoch"] < -0.8:
        out.append({"art": "abend", "hart": False, "text": "Die Sonne ist untergegangen"})
    return out


# ---------------------------------------------------------------- Lohnt Schatten?
def hindernis(m: dict[str, Any], u: dict[str, Any], jetzt: float, G: list[dict[str, Any]], sonne_bis: float, nach_wind: float, fahrten: int, urlaub: bool, tz: Any = None) -> str:
    """Warum sie gerade nicht von selbst ausfährt. Leer = es passt alles."""
    w = u["wind"]
    if not w or not w["eigen"]:
        return "Der eigene Windmesser liefert keinen Wert"
    if not w["frisch"]:
        return "Der Windmesser hat sich seit Stunden nicht gerührt"
    if not u["vorhersage"]:
        return "Die Vorhersage fehlt gerade"
    if urlaub:
        return "Es ist Urlaub, niemand sitzt draußen"
    if not sonne_bis:
        return "Auf der Terrasse ist gerade keine Sonne"
    if sonne_bis - jetzt < LOHNT:
        return "Die Sonne ist gleich weg von der Terrasse"
    if u["sonnig"] is not True:
        return "Zu viele Wolken" if u["sonnig"] is False else "Es ist unbekannt, ob die Sonne scheint"
    if u["temp"] is None or u["temp"] < m["warm"]:
        return f"Es ist kühler als {m['warm']} °C" if u["temp"] is not None else "Die Temperatur fehlt gerade"
    if G:
        return G[0]["text"]
    ruhig = m["grenze"] * RUHIG
    if w["wert"] > ruhig:
        return f"Böe {w['wert']} km/h, von selbst fährt sie nur bis {ruhig:.0f} km/h aus"
    bald = [h for h in u["stunden"] if h["t"] < jetzt + 3600 and h["t"] + 3600 > jetzt]
    if (b := max((h["boeen"] or 0 for h in bald), default=0)) > ruhig:
        return f"Gleich kommen Böen bis {b:.0f} km/h"
    if any((h["regen"] or 0) >= 0.1 for h in bald):
        return "Regen ist in Sicht"
    if (x := next(iter(kommt(m, u, jetzt)), None)) and x["los"] < jetzt + LOHNT:
        return f"{x['was']} ab {uhr(x['ab'], tz)} Uhr"
    if nach_wind and jetzt - nach_wind < NACH_WIND:
        return f"Nach dem Wind wartet sie noch bis {uhr(nach_wind + NACH_WIND, tz)} Uhr"
    if fahrten >= AM_TAG:
        return f"Sie ist heute schon {AM_TAG}-mal gefahren"
    return ""


def lauf_stand(seit: float, tage_seit: int, tage_mit_sonne: int) -> dict[str, Any]:
    """Wie weit der Probelauf ist."""
    return {"an": bool(seit), "tage": min(tage_seit, PROBELAUF) if seit else 0, "von": PROBELAUF, "sonne": min(tage_mit_sonne, MIT_SONNE), "braucht": MIT_SONNE,
            "fertig": bool(seit) and tage_seit >= PROBELAUF and tage_mit_sonne >= MIT_SONNE}
