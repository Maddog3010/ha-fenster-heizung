"""next2 N5.1: Einstellungen je Benutzer (reine Logik des Backends)."""
from __future__ import annotations

import importlib.util
import pathlib

SPEC = importlib.util.spec_from_file_location("benutzer", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "benutzer.py")
B = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(B)


def test_nur_gueltige_werte():
    r = B.clean_values({"sw_n2_reiter": "[]", "böse": "x", "ok": 5, "a" * 60: "x", "gross": "x" * (B.MAX_VALUE + 1), 7: "y"})
    assert r == {"sw_n2_reiter": "[]"}
    assert B.clean_values(None) == {} and B.clean_values([1]) == {}


def test_setzen_und_entfernen():
    u = B.apply_change({}, {"fh_view": "compact", "sw_n2_heute": "{}"}, [], now=100)
    assert u == {"v": {"fh_view": "compact", "sw_n2_heute": "{}"}, "t": 100}
    u2 = B.apply_change(u, {"fh_view": "detail"}, ["sw_n2_heute", 5], now=200)
    assert u2 == {"v": {"fh_view": "detail"}, "t": 200}


def test_ohne_aenderung_bleibt_der_zeitstempel():
    u = B.apply_change({}, {"fh_view": "compact"}, [], now=100)
    assert B.apply_change(u, {"fh_view": "compact"}, ["gibt_es_nicht"], now=999)["t"] == 100


def test_obergrenze_der_schluessel():
    many = {f"k{i}": "x" for i in range(B.MAX_KEYS + 30)}
    assert len(B.apply_change({}, many, [])["v"]) == B.MAX_KEYS
    full = B.apply_change({}, many, [])
    assert "neu" not in B.apply_change(full, {"zusatz": "1"}, [])["v"]


def test_kaputter_speicher_wird_geheilt():
    assert B.clean_user("quatsch") == {"v": {}, "t": 0}
    assert B.clean_user({"v": {"fh_view": "x"}, "t": "bad"}) == {"v": {"fh_view": "x"}, "t": 0}
