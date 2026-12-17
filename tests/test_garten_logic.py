"""2026.12.3n13: Modul 10 Build 2 bis 6 – Prüfung der Gartendaten (Raster, Grenzen, Überschneidung, Vieleck-Grundstück, Winkel, Leitungen)."""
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
    assert n["v"] == 5 and n["plot"]["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]] and n["els"] == []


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
    assert g["v"] == 5 and g["plot"]["pts"] == [[3.0, 4.0], [23.0, 4.0], [23.0, 14.0], [3.0, 14.0]]
    assert g["els"][0]["a"] == 0.0 and g["els"][0]["x"] == 4.0   # Breite und Tiefe waren schon getauscht, der Winkel bleibt 0
    g = clean_garten({"v": 1, "rev": 2, "els": [el("a", x=1, y=1)]})
    assert g["plot"]["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]] and g["v"] == 5 and g["els"][0]["x"] == 1.0
    g = clean_garten({"plot": {"pts": FUENFECK}, "els": []})
    assert len(g["plot"]["pts"]) == 5 and g["plot"]["w"] == 18.0


def test_speichern_alter_client_mit_rechteck():
    els, plot = _pruefe([el("a", x=1, y=1)], {"x": 0, "y": 0, "w": 12, "d": 8.2})
    assert plot["pts"] == [[0.0, 0.0], [12.0, 0.0], [12.0, 8.2], [0.0, 8.2]] and len(els) == 1


# ===== Build 6: Leitungen
def pr(pipes, els=None):
    return _m.pruefe_leitungen(pipes, els if els is not None else ELS)


ELS = [
    {"id": "h", "t": "haus", "x": 0.0, "y": 0.0, "w": 3.0, "d": 3.0, "h": 2.6, "a": 0.0, "z": 0},
    {"id": "z", "t": "zisterne", "x": 6.0, "y": 0.0, "w": 1.4, "d": 1.4, "h": 2.4, "a": 0.0, "z": 0},
    {"id": "p", "t": "pumpe", "x": 6.0, "y": 4.0, "w": 0.7, "d": 0.5, "h": 0.5, "a": 0.0, "z": 0},
    {"id": "v", "t": "verteiler", "x": 9.0, "y": 4.0, "w": 1.5, "d": 0.55, "h": 0.42, "a": 0.0, "z": 0},
]


def lt(i="l1", **k):
    d = {"id": i, "art": "regen", "dn": 25, "lage": "unten", "pts": [[3, 2], [5, 2], [6, 0.7]], "a": {"el": "h", "p": "regenrohr"}, "b": {"el": "z", "p": "zulauf"}}
    d.update(k)
    return d


def test_anschluesse_passen_zu_den_typen():
    assert set(_m.ANSCHLUESSE) <= set(_m.TYPEN)
    assert set(_m.ANSCHLUESSE["verteiler"]) == {"ein", "aus1", "aus2", "aus3", "aus4"}
    assert all(set(a) <= set(_m.ARTEN) for t in _m.ANSCHLUESSE.values() for a in t.values())


def test_leitung_gueltig_und_offene_enden():
    r = pr([lt()])
    assert r[0]["a"] == {"el": "h", "p": "regenrohr"} and r[0]["b"] == {"el": "z", "p": "zulauf"} and r[0]["dn"] == 25
    r = pr([lt(b=None)])
    assert r[0]["b"] is None   # offenes Ende ist erlaubt
    assert pr(None) == [] and pr([]) == []


@pytest.mark.parametrize("pipe,code", [
    (lt(art="druck"), "anschluss"),                                   # Art passt nicht zum Anschluss
    (lt(b={"el": "z", "p": "gibtsnicht"}), "anschluss"),
    (lt(b={"el": "nix", "p": "zulauf"}), "anschluss"),
    (lt(art="ufo"), "ungueltig"),
    (lt(dn=40), "ungueltig"),
    (lt(lage="mitte"), "ungueltig"),
    (lt(pts=[[3, 2]]), "ungueltig"),
    (lt(pts=[[3, 2]] * 41), "ungueltig"),
    (lt(pts=[[3, 2], ["x", 1]]), "ungueltig"),
    (lt(pts=[[3, 2], [3.1, 2.1]]), "zu_kurz"),
    ("mist", "ungueltig"),
    (lt("bad id!"), "ungueltig"),
])
def test_leitung_fehler(pipe, code):
    with pytest.raises(GartenFehler) as e:
        pr([pipe])
    assert e.value.code == code


def test_anschluss_nur_einmal_und_ids_einmalig():
    with pytest.raises(GartenFehler) as e:
        pr([lt("a"), lt("b", a={"el": "p", "p": "saug"}, art="regen")])   # Zulauf der Zisterne doppelt
    assert e.value.code == "belegt"
    with pytest.raises(GartenFehler) as e:
        pr([lt("a"), lt("a", a=None, b=None)])
    assert e.value.code == "ungueltig"
    assert len(pr([lt("a"), lt("b", a={"el": "p", "p": "saug"}, b={"el": "z", "p": "entnahme"})])) == 2


def test_zu_viele_leitungen():
    with pytest.raises(GartenFehler) as e:
        pr([lt(f"l{i}", a=None, b=None) for i in range(201)])
    assert e.value.code == "zu_viele"


def test_laden_ist_tolerant_bei_leitungen():
    g = clean_garten({"els": ELS, "pipes": [lt("a"), lt("a"), "mist", lt("b", a={"el": "weg", "p": "x"}), lt("c", art="ufo")]})
    assert [p["id"] for p in g["pipes"]] == ["a", "b"] and g["pipes"][1]["a"] is None and g["pipes"][1]["b"] is None   # Zulauf schon belegt: wird offen
    g = clean_garten({"v": 3, "rev": 4, "els": ELS})
    assert g["v"] == 5 and g["pipes"] == []   # alte Gärten bekommen eine leere Liste
    assert clean_garten({"els": ELS, "pipes": "x"})["pipes"] == []


def test_elementdaten_unveraendert_durch_pipes():
    assert _pruefe(ELS, None)[1]["w"] == 12.0 and _m.laenge([[0, 0], [3, 4]]) == 5.0


# ===== Build 8: Planbild und Kreuzungen
IMG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ=="
PLAN = {"img": IMG, "x": 5, "y": 4, "w": 10, "r": 0.75, "rot": 0, "op": 0.55, "lock": False, "ue": False}


def _lt(i, art, pts, lage="unten", kr=None):
    d = {"id": i, "art": art, "dn": 25, "lage": lage, "pts": pts, "a": None, "b": None}
    if kr:
        d["kr"] = kr
    return d


def test_datenversion_fuenf():
    assert _m.VERSION == 5 and _m.clean_garten({"els": ELS})["plan"] is None


def test_plan_wird_gesaeubert():
    c = _m.clean_plan(PLAN)
    assert c["w"] == 10.0 and c["op"] == 0.55 and c["lock"] is False and c["img"] == IMG
    assert _m.clean_plan({**PLAN, "op": 9, "rot": 500})["op"] == 1.0
    assert _m.clean_plan({**PLAN, "rot": 500})["rot"] == 180.0


@pytest.mark.parametrize("bad", [None, "x", {}, {**PLAN, "img": "http://x/a.jpg"}, {**PLAN, "img": "data:image/gif;base64,AAAA"}, {**PLAN, "img": "data:image/jpeg;base64,"}, {**PLAN, "img": "data:image/jpeg;base64,<script>"}, {**PLAN, "w": "a"}, {**PLAN, "img": IMG + "A" * 400_000}])
def test_plan_ungueltig_wird_none(bad):
    assert _m.clean_plan(bad) is None


def test_plan_speichern_streng():
    assert _m.pruefe_plan(None) is None and _m.pruefe_plan(PLAN)["x"] == 5.0
    with pytest.raises(_m.GartenFehler) as e:
        _m.pruefe_plan({**PLAN, "img": "x"})
    assert e.value.code == "plan"


def test_plan_wird_geladen_und_zu_gross_verworfen():
    assert _m.clean_garten({"els": ELS, "plan": PLAN})["plan"]["w"] == 10.0
    assert _m.clean_garten({"els": ELS, "plan": {**PLAN, "img": IMG + "A" * 400_000}})["plan"] is None


def test_kreuz_feld():
    els = ELS
    assert _m.clean_garten({"els": els, "pipes": [_lt("a", "druck", [[0, 0], [3, 0]])]})["pipes"][0]["kr"] == "auto"
    assert _m.clean_garten({"els": els, "pipes": [_lt("a", "druck", [[0, 0], [3, 0]], kr="tief")]})["pipes"][0]["kr"] == "tief"
    assert _m.clean_garten({"els": els, "pipes": [_lt("a", "druck", [[0, 0], [3, 0]], kr="quatsch")]})["pipes"][0]["kr"] == "auto"
    with pytest.raises(_m.GartenFehler):
        _m.pruefe_leitungen([_lt("a", "druck", [[0, 0], [3, 0]], kr="quatsch")], _pruefe(els, None)[0])


def test_kreuzungen_finden():
    a = _m.clean_leitung(_lt("a", "druck", [[0, 2], [6, 2]]), {})
    b = _m.clean_leitung(_lt("b", "tropf", [[3, 0], [3, 5]]), {})
    k = _m.leitungs_kreuzungen([a, b])
    assert len(k) == 1 and k[0]["x"] == 3.0 and k[0]["y"] == 2.0
    assert k[0]["ueber"] == "b" and k[0]["mod"] == "tief"          # unterirdisch: querende Leitung geht tiefer


def test_kreuzung_oberirdisch_bruecke():
    a = _m.clean_leitung(_lt("a", "druck", [[0, 2], [6, 2]], "oben"), {})
    b = _m.clean_leitung(_lt("b", "tropf", [[3, 0], [3, 5]], "oben"), {})
    assert _m.leitungs_kreuzungen([a, b])[0]["mod"] == "bruecke"


def test_kreuzung_aus_bleibt_ungeloest():
    a = _m.clean_leitung(_lt("a", "druck", [[0, 2], [6, 2]], kr="aus"), {})
    b = _m.clean_leitung(_lt("b", "tropf", [[3, 0], [3, 5]], kr="aus"), {})
    assert _m.leitungs_kreuzungen([a, b])[0]["ueber"] is None
    a2 = _m.clean_leitung(_lt("a", "druck", [[0, 2], [6, 2]]), {})
    assert _m.leitungs_kreuzungen([a2, b])[0]["ueber"] == "a"       # die frühere übernimmt, wenn die spätere „aus“ ist


def test_keine_kreuzung_bei_verschiedener_lage_oder_endpunkt():
    a = _m.clean_leitung(_lt("a", "druck", [[0, 2], [6, 2]], "oben"), {})
    b = _m.clean_leitung(_lt("b", "tropf", [[3, 0], [3, 5]]), {})
    assert _m.leitungs_kreuzungen([a, b]) == []
    c = _m.clean_leitung(_lt("c", "druck", [[0, 2], [6, 2]]), {})
    d = _m.clean_leitung(_lt("d", "tropf", [[6, 2], [6, 5]]), {})
    assert _m.leitungs_kreuzungen([c, d]) == []
