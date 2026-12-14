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

    def el(i: str, typ: str, x: float, y: float, b: float, t: float, zone: str = "", name: str = "") -> dict[str, Any]:
        return {"id": i, "typ": typ, "x": x, "y": y, "b": b, "t": t, "drehung": 0, "zone": zone, "name": name}

    g["elemente"] = [
        el("e_haus", "wohnhaus", 1.0, 1.0, 10.0, 8.0),
        el("e_garage", "garage", 12.0, 1.0, 6.0, 3.2),
        el("e_gwh", "gewaechshaus", 18.5, 1.0, 3.0, 4.0, "z_haus"),
        el("e_weg", "weg", 1.0, 9.2, 6.0, 1.0),
        el("e_hb1", "hochbeet", 1.0, 11.0, 2.4, 1.2, "z_gemuese"),
        el("e_hb2", "hochbeet", 4.0, 11.0, 2.4, 1.2, "z_gemuese"),
        el("e_feld", "gemuesefeld", 9.0, 8.5, 9.0, 5.5, "z_gemuese"),
        el("e_rasen", "rasen", 18.5, 6.0, 3.0, 8.0, "z_rasen"),
        el("e_apfel", "apfelbaum", 12.5, 4.8, 3.0, 3.0, "", "Apfel"),
        el("e_birne", "birnbaum", 15.5, 5.2, 3.0, 3.0, "", "Birne"),
        el("e_tonne", "regentonne", 11.2, 1.0, 0.8, 0.8),
        el("e_ventil", "magnetventil", 8.2, 8.2, 0.4, 0.4, "z_gemuese"),
    ]
    g["leitungen"] = [
        {"id": "l_haupt", "art": "haupt", "verlegung": "unter", "material": "pe32", "tiefe": 0.5, "zone": "", "punkte": [[11.6, 1.8], [11.6, 8.4], [8.4, 8.4]]},
        {"id": "l_gem", "art": "zone", "verlegung": "unter", "material": "pe25", "tiefe": 0.3, "zone": "z_gemuese", "punkte": [[8.4, 8.4], [8.4, 11.6], [6.4, 11.6]]},
    ]
    return g
