"""next2 N1.5: Abo je Modul – Bündeln und Fingerabdruck (reine Logik, ohne Home Assistant)."""
from __future__ import annotations

import importlib.util
import pathlib

_P = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "kern" / "abo_logic.py"
_spec = importlib.util.spec_from_file_location("abo_logic", _P)
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)


def test_fingerabdruck_unabhaengig_von_reihenfolge():
    assert A.fingerabdruck({"a": 1, "b": [1, 2]}) == A.fingerabdruck({"b": [1, 2], "a": 1})
    assert A.fingerabdruck({"a": 1}) != A.fingerabdruck({"a": 2})


def test_drossel_buendelt_meldungen():
    d = A.Drossel()
    assert d.melden() is True          # erster Hinweis startet den Zeitgeber
    assert d.melden() is False         # weitere in derselben Zeit: nichts Neues
    assert d.melden() is False
    d.faellig()
    assert d.melden() is True          # danach wieder


def test_unveraenderter_stand_wird_nicht_verschickt():
    d = A.Drossel()
    m1 = d.senden("muell", {"bins": [1]})
    assert m1 and m1["nr"] == 1 and m1["modul"] == "muell" and m1["daten"] == {"bins": [1]}
    assert d.senden("muell", {"bins": [1]}) is None
    m2 = d.senden("muell", {"bins": [2]})
    assert m2 and m2["nr"] == 2


def test_quellen_und_signal():
    assert "muell" in A.QUELLEN
    key, meth, sig = A.QUELLEN["muell"]
    assert (key, meth) == ("muell", "snapshot") and sig == "fenster_heizung_muell"
    assert A.signal("muell") == "fenster_heizung_abo_muell"


def test_api_meldet_nach_bedienung():
    api = (_P.parents[1] / "api.py").read_text(encoding="utf-8")
    assert '"fenster_heizung/abo"' in api and "ws_abo," in api
    assert api.count('_abo_melden(hass, "muell")') == 2   # nach mu_act und mu_set
