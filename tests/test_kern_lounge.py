"""Sponsor-Lounge 2.0 (L2): Extras-Register und Speicherweg „lg“ – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_kern_lounge.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
CC = ROOT / "custom_components" / "fenster_heizung"


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


LG = _load("fh_kern_lounge", CC / "kern" / "lounge_logic.py")
E = _load("fh_kern_einstellungen_lg", CC / "kern" / "einstellungen_logic.py")


def test_stufen():
    assert LG.stufe_reicht("max", True, "max") and LG.stufe_reicht("max", True, "sponsor")
    assert LG.stufe_reicht("sponsor", True, "sponsor") and not LG.stufe_reicht("sponsor", True, "max")
    assert not LG.stufe_reicht("", False, "sponsor") and not LG.stufe_reicht("max", False, "sponsor")  # abgelaufen = nichts frei


def test_register_eindeutig_und_vollstaendig():
    ids = [e["id"] for e in LG.EXTRAS]
    assert len(ids) == len(set(ids))
    for e in LG.EXTRAS:
        assert e["ab"] in ("sponsor", "max") and e["seite"] in ("extras", "look", "konto") and e["art"] in ("schalter", "wahl")
        assert (e["art"] == "wahl") == ("optionen" in e)


def test_extras_liste_mit_wert_und_freigabe():
    out = LG.extras("sponsor", True, {"coach": False, "grad": "meer"})
    d = {e["id"]: e for e in out}
    assert d["coach"]["frei"] and d["coach"]["wert"] is False
    assert d["grad"]["wert"] == "meer" and d["grad"]["optionen"]
    assert not d["brief"]["frei"]  # Max-Extra
    assert all("pref" not in e for e in out)
    assert all(e["frei"] for e in LG.extras("max", True, None))
    assert not any(e["frei"] for e in LG.extras("", False, None))


def test_pref_und_katalog():
    assert LG.pref_von("mx_wk") == "mx_wk" and LG.pref_von("gibtsnicht") is None
    assert E.bekannt("lg") and E.manager_key("lg") == "sponsor" and E.name("lg") == "Sponsor-Lounge"


def test_prefs_der_register_sind_im_sponsor_vorhanden():
    src = (CC / "sponsor.py").read_text(encoding="utf-8")
    for e in LG.EXTRAS:
        assert f'"{e["pref"]}"' in src


def test_glut_nur_fuer_max():
    grad = next(e for e in LG.EXTRAS if e["id"] == "grad")
    glut = next(o for o in grad["optionen"] if o[0] == "glut")
    polar = next(o for o in grad["optionen"] if o[0] == "polar")
    assert LG.option_frei("max", True, glut) and not LG.option_frei("sponsor", True, glut)
    assert LG.option_frei("sponsor", True, polar) and not LG.option_frei("", False, polar)
    src = (CC / "sponsor.py").read_text(encoding="utf-8")
    assert '"polar"' in src and '"glut"' in src


def test_erinnerung_14_und_3_tage():
    f = LG.erinnerung_faellig
    assert f(20, "2027-01-01", []) is None and f(None, "2027-01-01", []) is None and f(-1, "2027-01-01", []) is None
    assert f(14, "2027-01-01", []) == 14 and f(10, "2027-01-01", []) == 14
    assert f(10, "2027-01-01", ["2027-01-01|14"]) is None  # nur einmal je Ablaufdatum
    assert f(3, "2027-01-01", ["2027-01-01|14"]) == 3
    assert f(2, "2027-01-01", []) == 3  # wer erst spät dazukommt, bekommt nur die letzte
    assert f(3, "2027-01-01", ["2027-01-01|14", "2027-01-01|3"]) is None
    assert f(10, "2027-02-01", ["2027-01-01|14"]) == 14  # nach Verlängerung (neues Datum) wieder
    assert f(0, "2027-01-01", []) == 3


def test_erinnerung_text_und_dienst():
    t, m = LG.erinnerung_text(3, "max", 3, "2027-01-01")
    assert "Sponsor Max" in t and "3 Tagen" in m and "2027-01-01" in m
    assert "1 Tag" in LG.erinnerung_text(3, "sponsor", 1, "x")[1]
    assert LG.notify_dienst("notify.mobile_app_iphone") == "notify.mobile_app_iphone"
    assert LG.notify_dienst("light.turn_on") == "" and LG.notify_dienst("notify.x y") == "" and LG.notify_dienst(5) == ""
