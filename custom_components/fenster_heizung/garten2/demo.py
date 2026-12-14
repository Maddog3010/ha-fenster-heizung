"""Beispielgarten für die leere Karte (Modul 10, Datenmodell 2). Reine Daten, wird wie jede Eingabe geprüft."""
from __future__ import annotations

from typing import Any

from .model import leerer_garten


def beispiel_garten() -> dict[str, Any]:
    g = leerer_garten(22.0, 15.0)
    g["zonen"] = [
        {"id": "z_gemuese", "name": "Gemüse", "ventil": ""},
        {"id": "z_rasen", "name": "Rasen", "ventil": ""},
        {"id": "z_haus", "name": "Gewächshaus", "ventil": ""},
    ]

    def el(i: str, typ: str, x: float, y: float, b: float, t: float, zone: str = "", name: str = "", pflanzen: list | None = None) -> dict[str, Any]:
        return {"id": i, "typ": typ, "x": x, "y": y, "b": b, "t": t, "drehung": 0, "zone": zone, "name": name, "pflanzen": pflanzen or []}

    def pf(key: str, sorte: str, menge: int, gesaet: str = "") -> dict[str, Any]:
        return {"pflanze": key, "sorte": sorte, "menge": menge, "gesaet": gesaet, "notiz": ""}

    g["elemente"] = [
        el("e_haus", "wohnhaus", 1.0, 1.0, 10.0, 8.0),
        el("e_garage", "garage", 12.0, 1.0, 6.0, 3.2),
        el("e_gwh", "gewaechshaus", 18.5, 1.0, 3.0, 4.0, "z_haus", "", [pf("tomate", "Ochsenherz", 4, "2026-03-20"), pf("gurke", "Marketmore", 2, "2026-04-25"), pf("basilikum", "Genoveser", 6)]),
        el("e_weg", "weg", 1.0, 9.2, 6.0, 1.0),
        el("e_hb1", "hochbeet", 1.0, 11.0, 2.4, 1.2, "z_gemuese", "", [pf("moehre", "Nantaise", 40, "2026-04-05"), pf("radieschen", "Cherry Belle", 30)]),
        el("e_hb2", "hochbeet", 4.0, 11.0, 2.4, 1.2, "z_gemuese", "", [pf("salat", "Lollo Rosso", 12), pf("erdbeere", "Senga Sengana", 8)]),
        el("e_feld", "gemuesefeld", 9.0, 8.5, 9.0, 5.5, "z_gemuese", "", [pf("kartoffel", "Linda", 30, "2026-04-18"), pf("zucchini", "Diamant", 3), pf("buschbohne", "Saxa", 40)]),
        el("e_rasen", "rasen", 18.5, 6.0, 3.0, 8.0, "z_rasen"),
        el("e_apfel", "apfelbaum", 12.5, 4.8, 3.0, 3.0, "", "Apfel", [pf("apfelbaum", "Boskoop", 1)]),
        el("e_birne", "birnbaum", 15.5, 5.2, 3.0, 3.0, "", "Birne", [pf("birnbaum", "Gute Luise", 1)]),
        el("e_tonne", "regentonne", 11.2, 1.0, 0.8, 0.8),
        el("e_ventil", "magnetventil", 8.2, 8.2, 0.4, 0.4, "z_gemuese"),
    ]
    g["leitungen"] = [
        {"id": "l_haupt", "art": "haupt", "verlegung": "unter", "material": "pe32", "tiefe": 0.5, "zone": "", "punkte": [[11.6, 1.8], [11.6, 8.4], [8.4, 8.4]]},
        {"id": "l_gem", "art": "zone", "verlegung": "unter", "material": "pe25", "tiefe": 0.3, "zone": "z_gemuese", "punkte": [[8.4, 8.4], [8.4, 11.6], [6.4, 11.6]]},
    ]
    return g
