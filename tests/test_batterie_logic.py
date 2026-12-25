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


# ---------------------------------------------------------------- v0.6: eigener Speicher
def test_schritte_nur_was_passt():
    S = L.schritte_sauber([{"e": "light.flur", "v": "on"}, {"e": "switch.a", "v": "vielleicht"}, {"e": "number.p", "v": "nan"}, {"e": "select.m", "v": ""}, "x", None,
                           {"e": "script.los", "v": "egal"}, {"e": "number.p", "v": "-w"}, {"e": "switch.a", "v": "off"}, {"e": "select.m", "v": "Auto"}])
    assert S == [{"e": "script.los", "v": "run"}, {"e": "number.p", "v": "-w"}, {"e": "switch.a", "v": "off"}]   # höchstens drei
    e = L.eigen_sauber({"name": "<b>Akku</b>", "arten": {"auto": [{"e": "select.m", "v": "Auto"}], "quatsch": [{"e": "select.m", "v": "Auto"}], "netz": []}})
    assert e == {"name": "bAkku/b", "arten": {"auto": [{"e": "select.m", "v": "Auto"}]}}
    assert L.sauber({})["treiber"] == "zendure" and L.sauber({"treiber": "fremd"})["treiber"] == "zendure"
    assert L.sauber({"treiber": "eigen", "netz_w": 3000})["netz_w"] == 3000 and L.sauber({"netz_w": 3000})["netz_w"] == 1200


def test_ladeleistung_wird_eingesetzt():
    e = L.eigen_sauber({"arten": {"netz": [{"e": "number.w", "v": "w"}, {"e": "number.k", "v": "-w"}, {"e": "number.f", "v": 5}]}})
    assert L.eigen_soll(e, "netz", 800, {"number.w": "W", "number.k": "kW"}) == (("number.w", 800.0), ("number.k", -0.8), ("number.f", 5.0))
    assert L.eigen_soll(e, "auto", 800, {}) is None
    assert L.gleich("-0.8", -0.8) and L.gleich("802", 800.0) and not L.gleich("0", -800.0) and L.gleich("0.0", 0) and not L.gleich(None, 0) and not L.gleich("x", 1)


def test_eigene_pruefung():
    e = L.eigen_sauber({"arten": {"auto": [{"e": "select.m", "v": "Auto"}], "netz": [{"e": "select.m", "v": "Laden"}]}})
    st = {"select.m": {"da": True, "name": "Modus", "opts": ["Auto", "Laden"]}}
    assert L.bereit(L.eigen_pruefen(e, st, 50, True))
    assert not L.bereit(L.eigen_pruefen(e, {"select.m": {"da": True, "name": "Modus", "opts": ["Auto"]}}, 50, True))
    assert not L.bereit(L.eigen_pruefen(e, {}, 50, True)) and not L.bereit(L.eigen_pruefen(L.eigen_sauber({}), {}, 50, True))
    assert {x["id"] for x in L.eigen_pruefen(e, st, None, False) if x["art"] == "warnung"} == {"soc", "akku"}


def test_spar_automatik():
    assert L.sauber({"preis": {"stufe": "steuern"}})["modus"] == "plan"                       # bis n14 ein Zusatz zur Automatik
    assert L.sauber({"modus": "pv", "preis": {"stufe": "steuern"}})["modus"] == "pv" and L.sauber({"preis": {"stufe": "zeigen"}})["modus"] == "auto"
    assert L.mit_plan(["auto", "halten"]) == ["auto", "plan", "halten"] and L.mit_plan(["auto"]) == ["auto"] and L.mit_plan(["netz"]) == ["netz"]
    c = L.sauber({"steuern": True, "modus": "plan"})
    assert L.entscheiden(c, None, 0, 50, False) == ("auto", "wahl") and L.entscheiden(c, None, 0, 50, False, False, "pv") == ("pv", "preis")
    assert L.entscheiden(c, None, 0, 50, True, False, "pv") == ("halten", "auto_laedt")
    assert L.entscheiden({**c, "modus": "auto"}, None, 0, 50, False, False, "pv") == ("auto", "wahl")


def test_meldungen_und_ladepruefung():
    assert L.melden_sauber(None) == {"an": True, "fertig": False, "to": []} and L.melden_sauber({"an": False, "to": ["notify.a", "notify.a", "light.x", 5]}) == {"an": False, "fertig": False, "to": ["notify.a"]}
    assert L.laedt_zu_wenig(10, 800, 30, 80) and not L.laedt_zu_wenig(700, 800, 30, 80) and not L.laedt_zu_wenig(None, 800, 30, 80) and not L.laedt_zu_wenig(10, 800, 79, 80)
    c = L.sauber({"steuern": True, "auto_netz": True})
    assert L.entscheiden(c, {"plan": True}, 0, 50, True) == ("netz", "preis") and L.entscheiden(c, None, 0, 50, True) == ("halten", "auto_laedt")
