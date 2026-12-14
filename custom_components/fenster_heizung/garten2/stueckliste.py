"""Stückliste, Kosten und Leitungspass des neuen Gartens (Modul 10, Vorschläge 1, 2 und 12 aus dem Konzept).

Rechnet aus Leitungen, Technik-Elementen und der Verlegung in Beeten und Gewächshäusern die Einkaufsliste mit
Mengen und Richtpreisen. Preise lassen sich je Garten überschreiben (``garten.preise``). Der Leitungspass listet jede
Leitung mit Lage, Länge, Tiefe und Material und warnt, wenn ein Element über einer Leitung im Boden steht.
Reine Python-Logik ohne Home Assistant.
"""
from __future__ import annotations

import math
from typing import Any

from . import innen as I
from .katalog import KATALOG

# Richtpreise in Euro (Baumarkt 2026, gerundet). Schlüssel -> (Name, Einheit, Preis)
PREISE: dict[str, tuple[str, str, float]] = {
    "rohr_pe32": ("PE-Rohr 32 mm", "m", 1.60),
    "rohr_pe25": ("PE-Rohr 25 mm", "m", 1.20),
    "rohr_tropf16": ("Tropfrohr 16 mm", "m", 0.60),
    "rohr_schlauch": ("Gartenschlauch", "m", 1.00),
    "verteilrohr": ("Verteilrohr 16 mm", "m", 0.50),
    "tropfschlauch": ("Tropfschlauch mit Tropfern", "m", 0.60),
    "bogen": ("Winkel 90°", "Stück", 1.50),
    "t_stueck": ("T-Stück", "Stück", 2.00),
    "endstopfen": ("Endstopfen", "Stück", 0.80),
    "anschluss": ("Übergang mit Kugelhahn", "Stück", 6.00),
    "nebelduese": ("Nebeldüse", "Stück", 3.00),
    "luefter": ("Lüfter für das Gewächshaus", "Stück", 45.00),
    "klimasensor": ("Temperatur- und Feuchtesensor", "Stück", 20.00),
    "bodensensor": ("Bodenfeuchte-Sensor", "Stück", 25.00),
}
# Richtpreise für Technik-Elemente aus dem Katalog
TECHNIK_PREIS: dict[str, float] = {
    "ventilbox": 35.0, "magnetventil": 25.0, "steuergeraet": 60.0, "gateway": 40.0, "regensensor": 30.0, "frostwaechter": 20.0,
    "durchflussmesser": 35.0, "druckminderer": 25.0, "wasserfilter": 20.0, "rueckschlagventil": 8.0, "kugelhahn": 7.0,
    "entleerventil": 6.0, "druckkessel": 80.0, "tauchpumpe": 120.0, "gartenpumpe": 150.0, "zisterne": 1500.0, "ibc_tank": 120.0,
    "regentonne": 60.0, "schlauchtrommel": 40.0, "mikrospruehkopf": 3.0, "rotor": 15.0, "impulsregner": 20.0, "tropfer": 0.5,
    "nebeldusche": 3.0, "verteiler": 15.0, "leckagesensor": 25.0, "bodensensor": 25.0, "wetterstation": 90.0, "wasseruhr": 30.0,
    "standrohr": 25.0, "brunnen": 800.0, "getrieberegner": 18.0, "schwenkregner": 20.0, "aussendusche": 70.0,
}
PREIS_MAX = 100000.0


def clean_preise(raw: Any, strict: bool = True) -> dict[str, float]:
    """Eigene Preise: Schlüssel aus PREISE oder ``technik_<typ>``, Euro von 0 bis 100 000."""
    from .pruefen import GartenFehler  # noqa: PLC0415 - kein Ringimport beim Laden
    if raw in (None, {}):
        return {}
    if not isinstance(raw, dict):
        if strict:
            raise GartenFehler("Preise: Objekt erwartet")
        return {}
    out: dict[str, float] = {}
    for k, v in list(raw.items())[:200]:
        ok_key = k in PREISE or (isinstance(k, str) and k.startswith("technik_") and k[8:] in TECHNIK_PREIS)
        ok_val = not isinstance(v, bool) and isinstance(v, (int, float)) and math.isfinite(v) and 0 <= v <= PREIS_MAX
        if ok_key and ok_val:
            out[k] = round(float(v), 2)
        elif strict:
            raise GartenFehler("Preise: unbekannter Eintrag oder ungültiger Betrag")
    return out


def _laenge(punkte: list[list[float]]) -> float:
    return sum(math.dist(a, b) for a, b in zip(punkte, punkte[1:]))


def stueckliste(garten: dict[str, Any]) -> dict[str, Any]:
    """Einkaufsliste mit Mengen, Einzelpreis, Summe und Herkunft (Leitungen, Technik, Verlegung)."""
    eigene = (garten.get("garten") or {}).get("preise") or {}
    posten: dict[str, dict[str, Any]] = {}

    def add(key: str, menge: float, gruppe: str, name: str | None = None, einheit: str | None = None, preis: float | None = None) -> None:
        if menge <= 0:
            return
        if key not in posten:
            p = eigene.get(key, preis if preis is not None else PREISE[key][2])
            posten[key] = {"key": key, "name": name or PREISE[key][0], "einheit": einheit or PREISE[key][1], "menge": 0.0, "preis": p,
                           "gruppe": gruppe, "eigen": key in eigene}
        posten[key]["menge"] += menge

    for ln in garten.get("leitungen") or []:
        add(f"rohr_{ln.get('material', 'pe25')}", _laenge(ln["punkte"]), "Leitungen")
        add("bogen", max(0, len(ln["punkte"]) - 2), "Leitungen")
        if ln.get("art") == "abzweig":
            add("t_stueck", 1, "Leitungen")
    for e in garten.get("elemente") or []:
        if e["typ"] in TECHNIK_PREIS:
            k = KATALOG.get(e["typ"], {})
            add(f"technik_{e['typ']}", 1, "Technik", k.get("name", e["typ"]), "Stück", TECHNIK_PREIS[e["typ"]])
        inn = e.get("innen")
        if inn and I.verlegbar(e["typ"]):
            kz = I.kennzahlen(e["typ"], e["b"], e["t"], inn)
            n = int(inn["reihen"]) * (int(inn.get("beete", 1)) if I.VERLEGBAR[e["typ"]] == "haus" else 1)
            add("tropfschlauch", kz["reihen_m"], "Verlegung")
            add("verteilrohr", kz["rohr_m"], "Verlegung")
            add("t_stueck", n, "Verlegung")
            add("endstopfen", n, "Verlegung")
            add("anschluss", 1, "Verlegung")
            if inn.get("sensor"):
                add("bodensensor", 1, "Verlegung")
            if kz["nebel"]:
                add("nebelduese", kz["nebel"], "Verlegung")
            if inn.get("luefter"):
                add("luefter", 1, "Verlegung")
            if inn.get("klima"):
                add("klimasensor", 1, "Verlegung")
    zeilen = []
    for p in posten.values():
        m = round(p["menge"], 1) if p["einheit"] == "m" else int(round(p["menge"]))
        if p["einheit"] == "m":
            m = math.ceil(round(p["menge"] * 1.1 * 10, 6)) / 10      # 10 % Verschnitt, auf 10 cm aufgerundet
        zeilen.append({**p, "menge": m, "summe": round(m * p["preis"], 2)})
    reihenfolge = {"Leitungen": 0, "Verlegung": 1, "Technik": 2}
    zeilen.sort(key=lambda z: (reihenfolge.get(z["gruppe"], 9), z["name"]))
    return {"zeilen": zeilen, "summe": round(sum(z["summe"] for z in zeilen), 2), "verschnitt": 0.1,
            "preisliste": [{"key": k, "name": v[0], "einheit": v[1], "preis": eigene.get(k, v[2]), "richt": v[2]} for k, v in PREISE.items()]}


def _seg_schneidet_rechteck(a: list[float], b: list[float], x0: float, y0: float, x1: float, y1: float) -> bool:
    """Liang-Barsky: schneidet die Strecke a-b das Rechteck?"""
    dx, dy = b[0] - a[0], b[1] - a[1]
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, a[0] - x0), (dx, x1 - a[0]), (-dy, a[1] - y0), (dy, y1 - a[1])):
        if p == 0:
            if q < 0:
                return False
            continue
        r = q / p
        if p < 0:
            t0 = max(t0, r)
        else:
            t1 = min(t1, r)
        if t0 > t1:
            return False
    return True


# Elemente, unter denen eine Leitung im Boden stört (Gebäude, Fundamente, Pools, Teiche, Bäume mit Wurzeln)
STOERT = {"wohnhaus", "garage", "carport", "schuppen", "gartenhaus", "pavillon", "wintergarten", "gewaechshaus", "pool", "whirlpool", "teich",
          "obstbaum", "apfelbaum", "birnbaum", "kirschbaum", "pflaumenbaum", "laubbaum", "birke", "eiche", "weide", "nadelbaum", "palme",
          "terrasse", "steinmauer", "zisterne", "brunnen", "trampolin", "feuerstelle"}


def leitungspass(garten: dict[str, Any]) -> dict[str, Any]:
    """Jede Leitung mit Länge, Tiefe, Material, Lage und Warnungen, wenn ein Element über ihr im Boden steht."""
    els = garten.get("elemente") or []
    zonen = {z["id"]: z["name"] for z in garten.get("zonen") or []}
    out, warn = [], []
    for ln in garten.get("leitungen") or []:
        pts = ln["punkte"]
        stoer = []
        if ln.get("verlegung") == "unter":
            for e in els:
                if e["typ"] not in STOERT:
                    continue
                x0, y0, x1, y1 = e["x"] - 0.2, e["y"] - 0.2, e["x"] + e["b"] + 0.2, e["y"] + e["t"] + 0.2
                if e["id"] in (ln.get("von"), ln.get("nach")) or any(x0 <= q[0] <= x1 and y0 <= q[1] <= y1 for q in (pts[0], pts[-1])):
                    continue          # die Leitung beginnt oder endet hier (Hausanschluss, Zisterne)
                if any(_seg_schneidet_rechteck(a, b, x0, y0, x1, y1) for a, b in zip(pts, pts[1:])):
                    name = e.get("name") or KATALOG.get(e["typ"], {}).get("name", e["typ"])
                    stoer.append(name)
                    warn.append({"leitung": ln["id"], "element": e["id"], "text": f"{name} steht über einer Leitung in {round(ln.get('tiefe', 0) * 100)} cm Tiefe"})
        out.append({"id": ln["id"], "art": ln["art"], "material": ln.get("material", "pe25"), "verlegung": ln.get("verlegung", "unter"),
                    "tiefe": ln.get("tiefe", 0.0), "laenge": round(_laenge(pts), 1), "von": pts[0], "nach": pts[-1], "punkte": len(pts),
                    "zone": zonen.get(ln.get("zone") or "", ""), "stoert": stoer})
    return {"leitungen": out, "warnungen": warn, "unter_m": round(sum(x["laenge"] for x in out if x["verlegung"] == "unter"), 1)}
