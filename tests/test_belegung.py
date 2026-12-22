"""Belegung eines Raums (Räume): Rechenlogik."""
from __future__ import annotations

import importlib.util
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "fenster_heizung"


def _logic():
    spec = importlib.util.spec_from_file_location("belegung_logic", ROOT / "belegung_logic.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


BL = _logic()
H = 3600.0


def test_intervalle_aus_wechseln():
    ch = [(-100, "off"), (1 * H, "on"), (2 * H, "off"), (5 * H, "on")]
    assert BL.intervals(ch, 0, 6 * H) == [(1 * H, 2 * H), (5 * H, 6 * H)]
    # schon an, bevor der Zeitraum beginnt
    assert BL.intervals([(-50, "on"), (H, "off")], 0, 2 * H) == [(0, H)]


def test_vereinigung_mehrerer_melder():
    u = BL.union([[(0, 2 * H)], [(H, 3 * H)], [(5 * H, 6 * H)]])
    assert u == [(0, 3 * H), (5 * H, 6 * H)]


def test_profil_und_kennzahlen():
    day = 86400.0
    # zwei Tage, jeden Tag 8–9 Uhr belegt
    iv = [(8 * H, 9 * H), (day + 8 * H, day + 9 * H)]
    s = BL.summarize(iv, 0, 2 * day)
    assert s["profile"][8] == 60.0 and sum(s["profile"]) == 60.0
    assert s["peak"] == [8]
    assert s["hours_per_day"] == 1.0 and s["sessions_per_day"] == 1.0
    assert round(s["share"], 3) == round(1 / 24, 3)


def test_zeitzone_verschiebt_stunden():
    s = BL.summarize([(8 * H, 9 * H)], 0, 86400.0, tz_offset=3600.0)
    assert s["peak"] == [9]


def test_zeitreise_reihen():
    H = 3600.0
    ch = [(-3600.0, "off"), (2 * H, "on"), (4 * H, "off")]
    b = BL.sample_bool(ch, 0.0, H, 6)
    assert b == [0, 0, 1, 1, 0, 0]
    t = BL.sample_num([(-10.0, "20.0"), (3 * H, "21.5"), (4 * H, "unavailable")], 0.0, H, 5)
    assert t == [20.0, 20.0, 20.0, 21.5, None]
    assert BL.combine([[20.0, 22.0], [22.0, None]], "mean") == [21.0, 22.0]
    assert BL.combine([[1, 0], [1, 1]], "sum") == [2.0, 1.0]
    assert BL.combine([[0, 1], [0, 0]], "max") == [0.0, 1.0]
    assert BL.combine([]) == []
    # vor dem ersten bekannten Zustand: unbekannt
    assert BL.sample_bool([(2 * H, "on")], 0.0, H, 3) == [None, None, 1]


def test_fluchtweg_ueber_etagen():
    import pathlib
    s = pathlib.Path(__file__).resolve().parents[1].joinpath("frontend-src/parts/12k3-sicherheit-alarm.js").read_text(encoding="utf-8")
    assert "_sfEscDown(" in s and "_sfEscDownTxt(" in s and "insgesamt ca." in s
