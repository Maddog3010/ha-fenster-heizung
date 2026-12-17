"""2026.12.3n12: Modul 10 Build 2 bis 5 – Prüfung der Gartendaten (Raster, Grenzen, Überschneidung, Vieleck-Grundstück, Winkel)."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

_spec = importlib.util.spec_from_file_location("garten_logic", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "garten_logic.py")
_m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_m)
GartenFehler, clean_el, clean_garten, clean_plot, pruefe_plot, _pruefe = _m.GartenFehler, _m.clean_el, _m.clean_garten, _m.clean_plot, _m.pruefe_plot, _m.pruefe_speichern

RECHTECK = [[0, 0], [12, 0], [12, 8.2], [0, 8.2]]
FUENFECK = [[3, 4], [17, 2], [21, 9], [14, 15], [5, 12]]


def pruefe_speichern(els, plot=None):
    return _pruefe(els, plot)[0]


def el(i, t="hochbeet", x=1.0, y=1.0, **k):
    return {"id": i, "t": t, "x": x, "y": y, **k}


def test_raster_und_grenzen():
    c = clean_el(el("a", x=0.004, y=99, w=99, d=0.01))
    assert c["x"] == 0.0 and c["w"] == 6.0 and c["d"] == 0.5
    assert c["y"] == round(8.2 - 0.25, 2)   # die Mitte bleibt im Rahmen des Grundstücks
    assert clean_el(el("b", x=1.234))["x"] == 1.23   # 1 cm genau


def test_ungueltiges_faellt_raus():
    assert clean_el(el("a", t="ufo")) is None
    assert clean_el(el("bad id!")) is None
    assert clean_el("x") is None
    assert clean_el(el("a", x="abc"))["x"] == 0.0
    assert clean_el(el("a", z=9))["z"] == 0 and clean_el(el("a", z=True))["z"] == 0


def test_winkel():
    assert clean_el(el("a"))["a"] == 0.0
    assert clean_el(el("a", a=45))["a"] == 45.0
    assert clean_el(el("a", a=-90))["a"] == 270.0
    assert clean_el(el("a", a=725.04))["a"] == 5.0
    assert clean_el(el("a", a="x"))["a"] == 0.0 and clean_el(el("a", a=True))["a"] == 0.0
    assert clean_el(el("a", a=float("nan")))["a"] == 0.0
    assert "rot" not in clean_el(el("a", rot=90))


def test_laden_ist_tolerant():
    g = clean_garten({"rev": 3, "els": [el("a"), el("a"), "mist", el("b", t="x")]})
    assert [e["id"] for e in g["els"]] == ["a"] and g["rev"] == 3
    n = clean_garten(None)
    assert n["v"] == 3 and n["plot"]["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]] and n["els"] == []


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


def test_altes_rechteck_wird_zu_vier_ecken():
    assert clean_plot(None)["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]]
    p = clean_plot({"x": 999, "y": -999, "w": 1, "d": 99})
    assert (p["x"], p["y"], p["w"], p["d"]) == (200.0, -200.0, 5.0, 40.0) and len(p["pts"]) == 4
    p = pruefe_plot({"x": 3, "y": -2, "w": 20, "d": 12})
    assert p["pts"] == [[3.0, -2.0], [23.0, -2.0], [23.0, 10.0], [3.0, 10.0]] and (p["x"], p["y"], p["w"], p["d"]) == (3.0, -2.0, 20.0, 12.0)
    for bad, code in (({"x": 0, "y": 0, "w": 4, "d": 10}, "groesse"), ({"x": 0, "y": 0, "w": 61, "d": 10}, "groesse"), ({"x": 300, "y": 0, "w": 10, "d": 10}, "lage"), ({"x": 0}, "ungueltig"), ("x", "ungueltig"), ({"x": 0, "y": 0, "w": float("nan"), "d": 9}, "ungueltig")):
        with pytest.raises(GartenFehler) as e:
            pruefe_plot(bad)
        assert e.value.code == code


def test_vieleck_grundstueck():
    p = pruefe_plot({"pts": FUENFECK})
    assert p["pts"] == [[3.0, 4.0], [17.0, 2.0], [21.0, 9.0], [14.0, 15.0], [5.0, 12.0]] and (p["x"], p["y"], p["w"], p["d"]) == (3.0, 2.0, 18.0, 13.0)
    assert abs(_m.flaeche(p["pts"]) - 157.5) < 1e-9 and abs(_m.umfang(p["pts"]) - 49.157) < 0.001
    l_form = [[0, 0], [14, 0], [14, 6], [8, 6], [8, 12], [0, 12]]
    assert len(pruefe_plot({"pts": l_form})["pts"]) == 6
    assert pruefe_plot({"pts": [[0.001, 0.0], [12.004, 0.0], [12.0, 8.2], [0.0, 8.2]]})["pts"][1] == [12.0, 0.0]   # 1 cm genau


@pytest.mark.parametrize("pts,code", [
    ([[0, 0], [10, 10], [10, 0], [0, 10]], "form"),                      # Kanten kreuzen sich
    ([[0, 0], [10, 0], [10, 0.2], [0, 10]], "form"),                     # Kante zu kurz
    ([[0, 0], [10, 0]], "form"), ([[0, 0]] * 25, "form"),                # zu wenige und zu viele Ecken
    ([[0, 0], [3, 0], [3, 3]], "groesse"),                               # zu klein
    ([[0, 0], [61, 0], [61, 10], [0, 10]], "groesse"),
    ([[0, 0], [10, 0], [10, 10], [5, 0], [0, 10]], "form"),              # Spitze berührt eine andere Kante
    ([[0, 0], [10, 0], [10, 10], [10, 0], [0, 10]], "form"),             # Kante faltet auf sich zurück
    ([[300, 0], [310, 0], [310, 10], [300, 10]], "lage"),
    ([[0, 0], [10, 0], ["x", 10], [0, 10]], "ungueltig"), ("pts", "ungueltig"),
])
def test_form_fehler(pts, code):
    with pytest.raises(GartenFehler) as e:
        pruefe_plot({"pts": pts})
    assert e.value.code == code


def test_kreuzungen_und_innen():
    assert _m.kreuzungen([[0, 0], [10, 0], [10, 8], [0, 8]]) == []
    assert _m.kreuzungen([[0, 0], [10, 8], [10, 0], [0, 8]])
    assert _m.im_vieleck([5, 5], [[0, 0], [10, 0], [10, 10], [0, 10]]) and _m.im_vieleck([10, 5], [[0, 0], [10, 0], [10, 10], [0, 10]])
    assert not _m.im_vieleck([11, 5], [[0, 0], [10, 0], [10, 10], [0, 10]])
    l_form = [[0, 0], [14, 0], [14, 6], [8, 6], [8, 12], [0, 12]]
    assert not _m.im_vieleck([11, 9], l_form) and _m.im_vieleck([4, 9], l_form)


def test_bausteine_folgen_dem_grundstueck():
    plot = {"x": 10, "y": 5, "w": 20, "d": 12}
    c = clean_el(el("a", x=11, y=6), clean_plot(plot))
    assert (c["x"], c["y"]) == (11.0, 6.0)
    assert clean_el(el("a", x=0, y=0), clean_plot(plot))["x"] == 10 - c["w"] / 2   # beim Laden zurechtgerückt (Mitte im Rahmen)
    assert len(pruefe_speichern([el("a", x=11, y=6)], plot)) == 1
    with pytest.raises(GartenFehler) as e:   # beim Speichern abgelehnt
        pruefe_speichern([el("a", x=1, y=1)], plot)
    assert e.value.code == "ausserhalb"
    with pytest.raises(GartenFehler) as e:
        pruefe_speichern([el("a", x=29, y=6)], plot)   # Beet 3,4 m breit ragt über den Rand
    assert e.value.code == "ausserhalb"


def test_bausteine_im_vieleck_und_gedreht():
    p = {"pts": FUENFECK}
    assert len(pruefe_speichern([el("h", t="haus", x=6, y=5, a=12)], p)) == 1
    with pytest.raises(GartenFehler) as e:   # Mitte im Rahmen, aber in der abgeschnittenen Ecke
        pruefe_speichern([el("h", t="haus", x=3, y=12, w=3, d=2.7)], p)
    assert e.value.code == "ausserhalb"
    quad = {"x": 0, "y": 0, "w": 12, "d": 8.2}
    with pytest.raises(GartenFehler) as e:   # um 45° gedreht ragen die Ecken über den Rand
        pruefe_speichern([el("b", x=0, y=0, a=45)], quad)
    assert e.value.code == "ausserhalb"
    assert len(pruefe_speichern([el("b", x=4, y=3, a=45)], quad)) == 1
    # 90° gedreht: Fußabdruck ist 1,2 × 3,4 um die Mitte
    f = _m.fuss({"x": 0, "y": 0, "w": 3.4, "d": 1.2, "a": 90})
    xs, ys = [p[0] for p in f], [p[1] for p in f]
    assert abs(min(xs) - 1.1) < 1e-9 and abs(max(xs) - 2.3) < 1e-9 and abs(min(ys) + 1.1) < 1e-9 and abs(max(ys) - 2.3) < 1e-9


def test_ueberlappung_mit_winkel():
    a = clean_el(el("a", t="hochbeet", x=0, y=0, w=3, d=1), None)
    b = clean_el(el("b", t="hochbeet", x=1.5, y=-1, w=3, d=1, a=90), None)
    assert _m.ueberlappt(a, b)
    c = clean_el(el("c", t="hochbeet", x=3.4, y=-1, w=3, d=1, a=90), None)
    assert not _m.ueberlappt(a, c)
    t = clean_el(el("t", t="hochbeet", x=3.0, y=0, w=3, d=1), None)
    assert not _m.ueberlappt(a, t)   # nur berühren ist erlaubt
    g = {"x": 0, "y": 0, "w": 20, "d": 12}
    assert len(pruefe_speichern([el("a", x=1, y=1, w=3, d=1), el("c", x=5.4, y=1, w=3, d=1, a=90)], g)) == 2
    with pytest.raises(GartenFehler) as e:
        pruefe_speichern([el("a", x=1, y=1, w=3, d=1), el("b", x=2.5, y=1.5, w=3, d=1, a=90)], g)
    assert e.value.code == "ueberlappt"


def test_alte_daten_werden_umgewandelt():
    g = clean_garten({"v": 2, "rev": 2, "plot": {"x": 3, "y": 4, "w": 20, "d": 10}, "els": [el("a", x=4, y=5, rot=90)]})
    assert g["v"] == 3 and g["plot"]["pts"] == [[3.0, 4.0], [23.0, 4.0], [23.0, 14.0], [3.0, 14.0]]
    assert g["els"][0]["a"] == 0.0 and g["els"][0]["x"] == 4.0   # Breite und Tiefe waren schon getauscht, der Winkel bleibt 0
    g = clean_garten({"v": 1, "rev": 2, "els": [el("a", x=1, y=1)]})
    assert g["plot"]["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]] and g["v"] == 3 and g["els"][0]["x"] == 1.0
    g = clean_garten({"plot": {"pts": FUENFECK}, "els": []})
    assert len(g["plot"]["pts"]) == 5 and g["plot"]["w"] == 18.0


def test_speichern_alter_client_mit_rechteck():
    els, plot = _pruefe([el("a", x=1, y=1)], {"x": 0, "y": 0, "w": 12, "d": 8.2})
    assert plot["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]] and len(els) == 1
