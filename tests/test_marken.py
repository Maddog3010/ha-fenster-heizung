"""Modul 8 · Marke des Fahrzeugs: Liste mit Škoda & Co., bei „Andere“ eine eigene Marke als Freitext – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys

BASE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("fhmk.geraete_calc", BASE / "geraete_calc.py")
G = importlib.util.module_from_spec(spec)
sys.modules["fhmk.geraete_calc"] = G
spec.loader.exec_module(G)


def test_marken_liste_enthaelt_skoda_und_die_bisherigen():
    for b in ("Škoda", "Tesla", "Hyundai", "Kia", "Renault", "Cupra", "Mercedes-Benz", "Audi", "VW", "BYD", "BMW", "Andere"):
        assert b in G.EV_BRANDS
    assert G.EV_BRANDS[-1] == "Andere"  # „Andere“ bleibt am Ende


def test_marke_bleibt_erhalten_auch_mit_sonderzeichen():
    assert G.clean_ev({"brand": "Škoda", "model": "Elroq"})["brand"] == "Škoda"
    assert G.clean_ev({"brand": "VW"})["brand"] == "VW"


def test_eigene_marke_wird_bereinigt_und_gekuerzt():
    b = G.clean_ev({"brand": "  Lucid <b>Motors</b> & Co. Sehr Lang Gemacht "})["brand"]
    assert len(b) <= 20 and not any(ch in b for ch in "<>&\"'")


def test_leere_oder_fremde_werte_geben_leere_marke():
    assert G.clean_ev({})["brand"] == ""
    assert G.clean_ev({"brand": None})["brand"] == ""
