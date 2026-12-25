"""Modul 13: Betriebsarten, Entscheidung und Prüfung (reine Logik). Das echte Home Assistant prüft tests/ha/test_batterie_echt.py."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

_s = importlib.util.spec_from_file_location("fh_batterie_logic", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_logic.py")
L = importlib.util.module_from_spec(_s)
_s.loader.exec_module(L)
ALLE = ["off", "manual", "smart", "smart_discharging", "smart_charging", "store_solar"]


def test_ab_werk_wird_nichts_gesteuert():
    for roh in (None, {}, {"steuern": 1}, {"steuern": "ja"}, []):
        assert L.sauber(roh)["steuern"] is False
    c = L.sauber({"modus": "netz", "netz_w": 9999, "netz_ziel": "x"})
    assert c["modus"] == "auto" and c["netz_w"] == 1200 and c["netz_ziel"] == 80   # Netzladen ist nie eine Dauereinstellung


@pytest.mark.parametrize(("m", "soll"), [("auto", ("smart", None)), ("pv", ("store_solar", None)), ("haus", ("smart_discharging", None)), ("halten", ("manual", 0)), ("netz", ("manual", -800))])
def test_uebersetzung(m, soll):
    assert L.befehl(m, ALLE, 800) == soll
    assert L.erkennen(soll[0], soll[1]) == m


def test_aeltere_integration():
    alt = ["off", "manual", "smart", "smart_discharging", "smart_charging"]
    assert L.befehl("pv", alt) == ("smart_charging", None)
    assert L.moeglich(["off", "smart"]) == ["auto"] and L.befehl("netz", ["smart"], 800) is None
    assert L.erkennen("manual", 300) == "" and L.erkennen("off", 0) == ""


def test_akku_nicht_ins_auto():
    c = L.sauber({})
    assert L.entscheiden(c, None, 0, 50, True) == ("halten", "auto_laedt")
    assert L.entscheiden(c, None, 0, 50, False) == ("auto", "wahl")
    assert L.entscheiden(c, None, 0, 50, True, sperre_aus=True) == ("auto", "wahl")
    assert L.entscheiden({**c, "modus": "pv"}, None, 0, 50, True) == ("pv", "wahl")       # PV laden entlädt nie
    assert L.entscheiden({**c, "auto_sperre": False}, None, 0, 50, True) == ("auto", "wahl")


def test_netzladen_endet_immer():
    n = {"start": 0, "bis": 1000, "ziel": 80, "w": 800}
    assert L.netz_ende(None, 0, 50) == "" and L.netz_ende(n, 10, 79.9) == ""
    assert "80 %" in L.netz_ende(n, 10, 80) and "Stunden" in L.netz_ende(n, 1000, 50) and "Ladestand" in L.netz_ende(n, 10, None) and "Zähler" in L.netz_ende(n, 10, 50, 400)


def lage(**k):
    return {"manager": True, "op": "smart", "p1": {"ent": "sensor.netz", "da": True, "w": 300, "name": "Netz", "alt": 5}, "soc": 60,
            "geraete": [{"name": "Hyper 2000", "sicherung": "group800", "status": 10}], **k}


@pytest.mark.parametrize(("k", "wort"), [
    ({"manager": False}, "Nicht gefunden"), ({"op": None}, "nicht"), ({"p1": {"ent": "sensor.power_actual", "da": False, "w": None}}, "sensor.power_actual"),
    ({"verdreht": True}, "Vorzeichen"), ({"geraete": [{"name": "Hyper 2000", "sicherung": "unused", "status": 3}]}, "Nicht verwendet"),
    ({"geraete": [{"name": "Hyper 2000", "sicherung": "group800", "status": 2}]}, "HEMS"), ({"geraete": [{"name": "Hyper 2000", "sicherung": "group800", "status": 0}]}, "Nicht verbunden")])
def test_pruefung_findet_fehler(k, wort):
    P = L.pruefen(lage(**k))
    assert not L.bereit(P) and any(wort in x["u"] for x in P if x["art"] == "fehler")


def test_pruefung_gut():
    P = L.pruefen(lage())
    assert L.bereit(P) and all(x["art"] == "gut" for x in P) and any("Bezug 300 W" in x["u"] for x in P)
    assert L.vorzeichen_falsch(500, -480) and not L.vorzeichen_falsch(500, 480) and not L.vorzeichen_falsch(50, -500)
