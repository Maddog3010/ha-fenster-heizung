"""Pflanzplan und Wasserbedarf (Modul 10, Vorschlag 7 aus dem Konzept).

Rechnet aus den Pflanzen in Beeten und Gewächshäusern den Wasserbedarf pro Tag (Sommerwert) und daraus die Laufzeit
der Zone bei ihrem geplanten Durchfluss. Die Mengen sind Vorschläge: Fläche je Pflanze (Abstand²) mal Tagesbedarf
in Millimetern nach der Wasserstufe der Pflanze. Wetter und Bodenfeuchte korrigieren die Dauer wie bisher.
Reine Python-Logik ohne Home Assistant.
"""
from __future__ import annotations

import math
from typing import Any

from datetime import date

from .fruchtfolge import pruefen_beet
from .katalog import KATALOG
from .pflanzen import PFLANZEN, alle_pflanzen

MM_JE_STUFE = {1: 2.0, 2: 5.0, 3: 8.0}       # Millimeter pro Tag im Hochsommer (1 mm = 1 l je m²)


def bedarf_je_pflanze(key: str, katalog: dict[str, dict[str, Any]] | None = None) -> float:
    """Liter pro Tag für eine Pflanze."""
    p = (katalog or PFLANZEN).get(key)
    if p is None:
        return 0.0
    flaeche = min(2.0, (max(10, p["abstand"]) / 100.0) ** 2)      # Bäume: nur der Wurzelbereich am Tropfring zählt
    return round(flaeche * MM_JE_STUFE.get(int(p["wasser"]), 5.0), 2)


def bedarf_minuten(garten: dict[str, Any], soll_lpm: dict[str, float] | None = None) -> dict[str, int]:
    """Laufzeit in Minuten je Ventil (Entität), die der Pflanzenbedarf ergibt. Nur Zonen mit Ventil und bekanntem Durchfluss."""
    out: dict[str, int] = {}
    for z in plan(garten, soll_lpm)["zonen"]:
        if z["ventil"] and z["minuten"]:
            out[z["ventil"]] = int(z["minuten"])
    return out


def plan(garten: dict[str, Any], soll_lpm: dict[str, float] | None = None, jahr: int | None = None) -> dict[str, Any]:
    """Je Beet die Pflanzen mit Stückzahl, Liter je Pflanze und Summe; je Zone der Tagesbedarf und die Laufzeit."""
    soll_lpm = soll_lpm or {}
    jahr = jahr or date.today().year
    katalog = alle_pflanzen(garten)
    zonen = {z["id"]: z for z in garten.get("zonen") or []}
    beete, je_zone = [], {}
    for e in garten.get("elemente") or []:
        pf = e.get("pflanzen") or []
        if not pf:
            continue
        rows = []
        for item in pf:
            p = katalog.get(item.get("pflanze"))
            if p is None:
                continue
            je = bedarf_je_pflanze(p["key"], katalog)
            menge = int(item.get("menge", 1))
            rows.append({"pflanze": p["key"], "name": p["name"], "sorte": item.get("sorte", ""), "menge": menge, "je_tag": je,
                         "summe": round(je * menge, 1), "stufe": p["wasser"]})
        if not rows:
            continue
        summe = round(sum(r["summe"] for r in rows), 1)
        z = e.get("zone") or ""
        beete.append({"id": e["id"], "name": e.get("name") or KATALOG.get(e["typ"], {}).get("name", e["typ"]), "zone": z,
                      "zone_name": zonen.get(z, {}).get("name", ""), "zeilen": rows, "summe": summe,
                      "historie": e.get("historie") or [], "fruchtfolge": pruefen_beet(e.get("historie") or [], [r["pflanze"] for r in rows], katalog, jahr)})
        if z:
            je_zone[z] = je_zone.get(z, 0.0) + summe
    out_z = []
    for zid, liter in je_zone.items():
        lpm = float(soll_lpm.get(zid, 0.0))
        minuten = math.ceil(liter / lpm) if lpm > 0 else None
        out_z.append({"zone": zid, "name": zonen[zid]["name"], "ventil": zonen[zid].get("ventil") or "", "liter": round(liter, 1),
                      "lpm": round(lpm, 2), "minuten": minuten})
    return {"beete": beete, "zonen": out_z, "mm": MM_JE_STUFE, "jahr": jahr}
