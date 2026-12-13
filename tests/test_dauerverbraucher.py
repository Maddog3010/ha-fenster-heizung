"""Modul 4 · Dauerverbraucher (Aquarium, Pflanzenlicht): Schalter „läuft dauerhaft“ und Hinweis bei 20 Stunden am Stück – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys

BASE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("fhdv.geraete_calc", BASE / "geraete_calc.py")
G = importlib.util.module_from_spec(spec)
sys.modules["fhdv.geraete_calc"] = G
spec.loader.exec_module(G)

H = 3600


def test_perm_bleibt_beim_speichern_erhalten_und_ist_standardmaessig_aus():
    c = G.clean_gs({"devices": [{"id": "d1", "name": "Aquarium", "perm": True}, {"id": "d2", "name": "Spülmaschine"}, {"id": "d3", "perm": "ja"}]})
    assert [d["perm"] for d in c["devices"]] == [True, False, True]


def test_hinweis_nur_bei_sehr_langem_lauf():
    assert G.looks_permanent(2 * H, None) is False           # Spülmaschine: ca. 2 Stunden
    assert G.looks_permanent(10 * H, 5 * H) is False
    assert G.looks_permanent(19.9 * H, None) is False
    assert G.looks_permanent(20 * H, None) is True           # typischer Lauf über 20 Stunden
    assert G.looks_permanent(0, 21 * H) is True              # aktueller Lauf seit über 20 Stunden
    assert G.looks_permanent(0, 3 * H) is False
