"""Tests für Mosaik (mosaik_logic.py) ohne Home Assistant.

Ausführen: python3 -m pytest tests/test_mosaik.py
Geprüft werden: Form (Standardseite, Namen, Platz im Reiter, unbekannte Werte), Grenzen der Stufen beim Speichern
(Basis 6 Kacheln, Sponsor bis 40, nichts wird gekürzt, Sponsor-Bausteine und eigene Farben nur für Sponsoren)
und dass Doppelte und fremde Modul-Kennungen verworfen werden.
"""
from __future__ import annotations

import importlib.util
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("mosaik_logic", ROOT / "mosaik_logic.py")
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)  # type: ignore[union-attr]


def tile(i, m="fh", **kw):
    return {"id": f"mt_{i}", "m": m, "b": "wert", "sz": 1, "c": "", "st": "grad", **kw}


def page(*tiles, **kw):
    return {"secs": [{"id": "ms_a", "name": "Zuhause", "col": "orange", "tiles": list(tiles)}], **kw}


def test_leer_gibt_standardseite():
    m = ml.clean_mosaik(None)
    assert m["v"] == 1 and m["show"] is True and m["name"] == "Mosaik" and m["pos"] == {"k": "start", "after": ""}
    assert m["head"] and m["qa"] and m["look"] == "mod" and m["secs"] == []


def test_name_und_platz():
    m = ml.clean_mosaik({"name": "  Mein sehr langer Name für die Seite  ", "pos": {"k": "after", "after": "ww"}})
    assert m["name"] == "Mein sehr langer Nam" and m["pos"] == {"k": "after", "after": "ww"}
    assert ml.clean_mosaik({"pos": {"k": "after", "after": ""}})["pos"]["k"] == "start"   # „hinter Modul“ ohne Modul
    assert ml.clean_mosaik({"pos": {"k": "mitte"}})["pos"]["k"] == "start"
    assert ml.clean_mosaik({"pos": {"k": "front"}})["pos"]["k"] == "front"
    assert ml.clean_mosaik({"pos": {"k": "end", "after": "ww"}})["pos"]["after"] == ""


def test_kacheln_werden_geprueft():
    raw = page(tile("a1", sz=2, c="blau", st="frame"), tile("a1"), tile("b2", m="st"), tile("c3", m="mk"), tile("d4", m="x y"),
               tile("e5", b="unbekannt", sz=3, c="pink", st="wolke"), {"id": "falsch", "m": "fh"}, "kaputt")
    t = ml.clean_mosaik(raw)["secs"][0]["tiles"]
    assert [x["id"] for x in t] == ["mt_a1", "mt_e5"]
    assert t[0]["sz"] == 2 and t[0]["c"] == "blau" and t[0]["st"] == "frame"
    assert t[1] == {"id": "mt_e5", "m": "fh", "b": "wert", "sz": 1, "c": "", "st": "grad"}


def test_abschnitte_begrenzt():
    secs = [{"id": f"ms_{i}", "name": f"S{i}", "col": "gruen", "tiles": []} for i in range(12)]
    secs.append({"id": "ms_0", "name": "doppelt", "tiles": []})
    m = ml.clean_mosaik({"secs": secs})
    assert len(m["secs"]) == ml.MAX_SECS
    assert ml.clean_mosaik({"secs": [{"id": "ms_x", "name": "", "col": "grau", "tiles": []}]})["secs"][0] == {"id": "ms_x", "name": "Zuhause", "col": "orange", "tiles": []}


def test_harte_grenze_40():
    raw = {"secs": [{"id": "ms_a", "name": "A", "tiles": [tile(f"{i:03d}") for i in range(30)]}, {"id": "ms_b", "name": "B", "tiles": [tile(f"x{i:03d}") for i in range(30)]}]}
    assert ml.count_tiles(ml.clean_mosaik(raw)) == ml.MAX_TILES


def test_basis_hoechstens_6_neue_kacheln():
    new = ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(9)]))
    out = ml.enforce(new, None, False)
    assert ml.count_tiles(out) == 6
    assert ml.count_tiles(ml.enforce(ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(9)])), None, True)) == 9


def test_basis_behaelt_bestehende_ueber_6_und_fuegt_nichts_hinzu():
    old = ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(9)]))     # früher Sponsor, jetzt Basis
    same = ml.enforce(ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(9)])), old, False)
    assert ml.count_tiles(same) == 9                                        # nichts wird gekürzt
    more = ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(9)], tile("neu")))
    assert ml.count_tiles(ml.enforce(more, old, False)) == 9                # aber auch nichts Neues
    fewer = ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(3)]))
    assert ml.count_tiles(ml.enforce(fewer, old, False)) == 3
    again = ml.clean_mosaik(page(*[tile(f"{i:02d}") for i in range(3)], *[tile(f"n{i}") for i in range(9)]))
    assert ml.count_tiles(ml.enforce(again, fewer, False)) == 6              # ab 3 darf Basis bis 6 auffüllen


def test_basis_ohne_sponsor_bausteine_und_farben():
    new = ml.clean_mosaik(page(tile("a", b="verlauf", c="blau", st="frame"), tile("b", c="rosa")))
    out = ml.enforce(new, None, False)["secs"][0]["tiles"]
    assert out[0]["b"] == "wert" and out[0]["c"] == "" and out[0]["st"] == "grad" and out[1]["c"] == ""
    sp = ml.enforce(ml.clean_mosaik(page(tile("a", b="verlauf", c="blau", st="frame"))), None, True)["secs"][0]["tiles"][0]
    assert sp["b"] == "verlauf" and sp["c"] == "blau" and sp["st"] == "frame"


def test_basis_behaelt_frueheres_sponsor_aussehen():
    old = ml.clean_mosaik(page(tile("a", b="verlauf", c="blau", st="frame")))
    new = ml.clean_mosaik(page(tile("a", b="verlauf", c="blau", st="frame")))
    t = ml.enforce(new, old, False)["secs"][0]["tiles"][0]
    assert t["b"] == "verlauf" and t["c"] == "blau" and t["st"] == "frame"
    switch = ml.clean_mosaik(page(tile("a", b="verlauf", c="rosa", st="fill")))
    t = ml.enforce(switch, old, False)["secs"][0]["tiles"][0]
    assert t["c"] == "" and t["st"] == "grad" and t["b"] == "verlauf"


if __name__ == "__main__":
    import sys
    sys.exit(__import__("pytest").main([__file__, "-q"]))
