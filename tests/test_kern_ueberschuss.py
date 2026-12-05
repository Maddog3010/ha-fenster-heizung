"""Überschuss-Koordinator, Probelauf (Neuaufbau P1, Schritt 6) – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_kern_ueberschuss.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("fh_kern_ueberschuss", ROOT / "custom_components" / "fenster_heizung" / "kern" / "ueberschuss_logic.py")
U = importlib.util.module_from_spec(spec)
sys.modules["fh_kern_ueberschuss"] = U
spec.loader.exec_module(U)


def v(i, modul, watt, laeuft=False, prio=5):
    return {"id": i, "modul": modul, "name": i, "watt": watt, "laeuft": laeuft, "prio": prio}


def test_no_sensor_no_plan():
    p = U.plan(None, [v("a", "ww", 2000)])
    assert p["frei"] is None and p["zeilen"] == [] and p["konflikte"] == []


def test_running_consumers_count_back_into_available():
    assert U.verfuegbar(500, [v("a", "ww", 2000, True), v("b", "heizer", 1000)]) == 2500
    assert U.verfuegbar(-300, [v("a", "ww", 100)]) == 0.0


def test_rank_by_module_then_room_prio():
    p = U.plan(3000, [v("e", "entfeuchter", 400), v("h2", "heizer", 1000, prio=7), v("h1", "heizer", 1000, prio=2), v("w", "ww", 2000)])
    assert [z["id"] for z in p["zeilen"]] == ["w", "h1", "h2", "e"]
    assert [z["soll"] for z in p["zeilen"]] == [True, True, False, False]   # 2000 + 1000 = 3000: nichts mehr frei für h2 und e


def test_greedy_skips_what_does_not_fit_but_continues():
    p = U.plan(2500, [v("w", "ww", 2000), v("h", "heizer", 1000), v("e", "entfeuchter", 400)])
    assert [(z["id"], z["soll"]) for z in p["zeilen"]] == [("w", True), ("h", False), ("e", True)]
    assert p["rest"] == 100


def test_conflicts():
    p = U.plan(0, [v("w", "ww", 2000, True), v("h", "heizer", 1000, True)])
    # frei = 3000, beide passen
    assert p["konflikte"] == []
    p = U.plan(-1500, [v("w", "ww", 2000, True), v("h", "heizer", 1000, True)])
    assert p["frei"] == 1500 and [k["art"] for k in p["konflikte"]] == ["zuviel"] and p["konflikte"][0]["id"] == "w"   # w (2000 W) hat Vorrang, passt aber nicht in 1500 W
    p = U.plan(2500, [v("w", "ww", 2000, False)])
    assert [k["art"] for k in p["konflikte"]] == ["frei"]


def test_zero_watt_never_planned():
    p = U.plan(1000, [v("a", "heizer", 0)])
    assert p["zeilen"][0]["soll"] is False and p["konflikte"] == []
