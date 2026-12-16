"""2026.12.3n2: Modul 10 Build 2 – Prüfung der Gartendaten (Raster, Grenzen, Überschneidung)."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

_spec = importlib.util.spec_from_file_location("garten_logic", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "garten_logic.py")
_m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_m)
GartenFehler, clean_el, clean_garten, clean_plot, pruefe_plot, _pruefe = _m.GartenFehler, _m.clean_el, _m.clean_garten, _m.clean_plot, _m.pruefe_plot, _m.pruefe_speichern


def pruefe_speichern(els, plot=None):
    return _pruefe(els, plot)[0]


def el(i, t="hochbeet", x=1.0, y=1.0, **k):
    return {"id": i, "t": t, "x": x, "y": y, **k}


def test_raster_und_grenzen():
    c = clean_el(el("a", x=0.04, y=99, w=99, d=0.01))
    assert c["x"] == 0.0 and c["w"] == 6.0 and c["d"] == 0.5
    assert c["y"] == round(8.2 - 0.5, 1)
    assert clean_el(el("b", x=1.234))["x"] == 1.2


def test_ungueltiges_faellt_raus():
    assert clean_el(el("a", t="ufo")) is None
    assert clean_el(el("bad id!")) is None
    assert clean_el("x") is None
    assert clean_el(el("a", x="abc"))["x"] == 0.0
    assert clean_el(el("a", z=9))["z"] == 0 and clean_el(el("a", z=True))["z"] == 0
    assert clean_el(el("a", rot=45))["rot"] == 0 and clean_el(el("a", rot=90))["rot"] == 90


def test_laden_ist_tolerant():
    g = clean_garten({"rev": 3, "els": [el("a"), el("a"), "mist", el("b", t="x")]})
    assert [e["id"] for e in g["els"]] == ["a"] and g["rev"] == 3
    assert clean_garten(None) == {"v": 2, "rev": 0, "plot": {"x": 0.0, "y": 0.0, "w": 12.0, "d": 8.2}, "els": []}


def test_speichern_streng():
    assert len(pruefe_speichern([el("a"), el("b", x=6.0)])) == 2
    for bad, code in (([el("a"), el("a", x=6)], "doppelt"), ([el("a"), el("b", x=2.0)], "ueberlappt"), ([el("a"), "x"], "ungueltig"), ("x", "ungueltig")):
        with pytest.raises(GartenFehler) as e:
            pruefe_speichern(bad)
        assert e.value.code == code
    with pytest.raises(GartenFehler) as e:
        pruefe_speichern([el(f"e{i}", t="regner") for i in range(121)])
    assert e.value.code == "zu_viele"


def test_kleine_dinge_duerfen_auf_beeten_liegen():
    assert len(pruefe_speichern([el("a"), el("r", t="regner", x=1.5, y=1.5), el("t", t="tropfbeet", x=1.0, y=1.0)])) == 3


def test_grundstueck_groesse_und_lage():
    assert clean_plot(None) == {"x": 0.0, "y": 0.0, "w": 12.0, "d": 8.2}
    assert clean_plot({"x": 999, "y": -999, "w": 1, "d": 99}) == {"x": 200.0, "y": -200.0, "w": 5.0, "d": 40.0}
    assert pruefe_plot({"x": 3, "y": -2, "w": 20, "d": 12}) == {"x": 3.0, "y": -2.0, "w": 20.0, "d": 12.0}
    for bad, code in (({"x": 0, "y": 0, "w": 4, "d": 10}, "groesse"), ({"x": 0, "y": 0, "w": 61, "d": 10}, "groesse"), ({"x": 300, "y": 0, "w": 10, "d": 10}, "lage"), ({"x": 0}, "ungueltig"), ("x", "ungueltig"), ({"x": 0, "y": 0, "w": float("nan"), "d": 9}, "ungueltig")):
        with pytest.raises(GartenFehler) as e:
            pruefe_plot(bad)
        assert e.value.code == code


def test_bausteine_folgen_dem_grundstueck():
    plot = {"x": 10, "y": 5, "w": 20, "d": 12}
    c = clean_el(el("a", x=11, y=6), clean_plot(plot))
    assert (c["x"], c["y"]) == (11.0, 6.0)
    assert clean_el(el("a", x=0, y=0), clean_plot(plot))["x"] == 10.0   # beim Laden zurechtgerückt
    assert len(pruefe_speichern([el("a", x=11, y=6)], plot)) == 1
    with pytest.raises(GartenFehler) as e:   # beim Speichern abgelehnt
        pruefe_speichern([el("a", x=1, y=1)], plot)
    assert e.value.code == "ausserhalb"
    with pytest.raises(GartenFehler) as e:
        pruefe_speichern([el("a", x=29, y=6)], plot)   # Beet 3,4 m breit ragt über den Rand
    assert e.value.code == "ausserhalb"


def test_alte_daten_bekommen_das_alte_grundstueck():
    g = clean_garten({"v": 1, "rev": 2, "els": [el("a", x=1, y=1)]})
    assert g["plot"] == {"x": 0.0, "y": 0.0, "w": 12.0, "d": 8.2} and g["v"] == 2 and g["els"][0]["x"] == 1.0
