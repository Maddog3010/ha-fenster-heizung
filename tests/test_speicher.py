"""Mehrere Hausspeicher: gemeinsame Rechenstelle, Haus-Werte, Verknüpfung und Herkunft in Modul 19."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _lade(name):
    spec = importlib.util.spec_from_file_location(f"fh_{name}_sp", ROOT / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    import sys
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


S, L = _lade("speicher"), _lade("hausfluss_logic")
EN1 = {"ent": {"bat": "sensor.a"}, "bmode": "one", "bsign": "charge"}
B2 = {"id": "b2", "n": "AC", "mode": "two", "bchg": "sensor.c", "bdis": "sensor.d", "soc": "sensor.s", "cap": "5,0"}


@pytest.mark.parametrize(("w", "sign", "soll"), [(500, "charge", (500, 0)), (-500, "charge", (0, 500)), (500, "discharge", (0, 500)), (None, "charge", (0, 0))])
def test_ein_speicher_wie_bisher(w, sign, soll):
    b = S.liste({**EN1, "bsign": sign})
    assert [x["id"] for x in b] == ["b1"]
    assert S.gesamt([S.leistung(x, lambda _e: w) for x in b]) == soll


def test_ein_speicher_zwei_sensoren_wird_nicht_verrechnet():
    b = S.liste({"ent": {"bchg": "sensor.c", "bdis": "sensor.d"}, "bmode": "two"})
    assert S.gesamt([S.leistung(b[0], {"sensor.c": 100.0, "sensor.d": 40.0}.get)]) == (100, 40)


def test_zwei_speicher_summe_und_umladen():
    b = S.liste({**EN1, "bats": [B2]})
    assert [x["id"] for x in b] == ["b1", "b2"]
    f = lambda **w: S.gesamt([S.leistung(x, {f"sensor.{k}": v for k, v in w.items()}.get) for x in b])  # noqa: E731
    assert f(a=2300.0, c=1300.0, d=0.0) == (3600, 0)
    assert f(a=-600.0, c=0.0, d=400.0) == (0, 1000)
    assert f(a=-1500.0, c=1000.0, d=0.0) == (0, 500)


def test_pruefung():
    g = S.clean_bats([B2, B2, {"id": "x"}, None, {"id": "b3", "bat": "switch.x", "cap": -4, "n": "<b>"}])
    assert [x["id"] for x in g] == ["b2", "b3"]
    assert g[0]["cap"] == 5.0 and g[1]["bat"] == "" and g[1]["cap"] == 0 and g[1]["n"] == "b"
    assert S.clean_bats("x") == []


def test_ladestand():
    assert S.ladestand([(80, 10), (20, 5)]) == pytest.approx(60)
    assert S.ladestand([(80, 10), (20, 0)]) == pytest.approx(50)
    assert S.ladestand([(80, 10), (None, 5)]) is None
    assert S.ladestand([]) is None


def test_verknuepfung_bat2():
    en = {**EN1, "bats": S.clean_bats([B2])}
    n = L.resolve_link({"link": "bat2"}, en)
    assert (n["flow"], n["power_to_node"], n["power_to_house"]) == ("split", "sensor.c", "sensor.d")
    assert L.resolve_link({"link": "bat3", "power": "sensor.alt"}, en)["power"] == "sensor.alt"


def test_herkunft_beim_umladen():
    n = {"a": {"image": "hd:battery", "flow": "both"}, "b": {"image": "hd:battery", "flow": "both"}}
    m = L.mix({"a": -1500, "b": 1000}, n)
    assert (m["bat"], m["tot"]) == (500, 500)
    assert L.mix({"a": -600, "b": -400}, n)["bat"] == 1000
    assert L.mix({"a": -600}, {"a": n["a"]})["bat"] == 600


def test_altes_fenster_loescht_zweiten_speicher_nicht():
    """Haus-Werte aus einem Fenster ohne Speicher-Liste: Die gespeicherten Speicher bleiben."""
    src = (ROOT / "haus.py").read_text(encoding="utf-8")
    ns: dict = {"Any": object, "EN_KEYS": ("bat",), "_s": lambda v: v or "", "_name": S.clean_name, "clean_bats": S.clean_bats, "clean_cap": S.clean_cap}
    exec("from __future__ import annotations\n" + src[src.index("def adopt_energy"):src.index("def adopt_layout")], ns)  # noqa: S102
    h = {"energy": {"ent": {"bat": "sensor.a"}, "sign": "export", "bsign": "charge", "bmode": "one", "pvn": "", "pv2n": "", "batn": "DC", "bcap": 10.0, "bats": S.clean_bats([B2])}}
    assert ns["adopt_energy"](h, {"ent": {"bat": "sensor.a"}}) == []
    assert len(h["energy"]["bats"]) == 1
    assert ns["adopt_energy"](h, {"bats": []}) == ["bats"]


# ---------------------------------------------------------------- Module: echte Methoden mit nachgebautem Home Assistant
import ast  # noqa: E402
from types import SimpleNamespace as NS  # noqa: E402


def _methoden(datei, *namen, **extra):
    """Einzelne Methoden aus einer Datei holen, ohne Home Assistant zu laden."""
    tree = ast.parse((ROOT / datei).read_text(encoding="utf-8"))
    fs = [f for c in tree.body if isinstance(c, ast.ClassDef) for f in c.body if isinstance(f, ast.FunctionDef) and f.name in namen]
    assert {f.name for f in fs} == set(namen)
    ns = {"DOMAIN": "fh", "gesamt": S.gesamt, "leistung": S.leistung, "liste": S.liste, "soc_jetzt": S.soc_jetzt, "soc_sensoren": S.soc_sensoren, **extra}
    for f in fs:
        f.decorator_list = []
    exec("from __future__ import annotations\n" + "\n".join(ast.unparse(f) for f in fs), ns)  # noqa: S102
    return type("T", (), {n: ns[n] for n in namen})


def _watts(v, u):
    try:
        return float(v) * (1000 if u == "kW" else 1)
    except (TypeError, ValueError):
        return None


def _hass(haus, **w):
    st = {f"sensor.{k}": NS(state=str(v), attributes={"unit_of_measurement": "W"}) for k, v in w.items()}
    return NS(states=NS(get=st.get), data={"fh": {"haus": NS(data=haus, ready=True)}})


def _num(st):
    return _watts(st.state, "") if st is not None else None


ZWEI = {"energy": {**EN1, "bcap": 10, "sign": "export", "ent": {"bat": "sensor.a", "pv": "sensor.pv", "grid": "sensor.g"}, "bats": S.clean_bats([B2])}, "soc": "sensor.s1"}
EINS = {"energy": {**ZWEI["energy"], "bats": []}, "soc": "sensor.s1"}
WERTE = {"a": 2300, "c": 1300, "d": 0, "s1": 80, "s": 20, "pv": 5200, "g": 400}


def test_ladestand_jetzt():
    v = {"sensor.s1": 80.0, "sensor.s": 20.0}.get
    assert S.soc_jetzt(ZWEI["energy"], "sensor.s1", v) == pytest.approx(60)
    assert S.soc_jetzt(EINS["energy"], "sensor.s1", v) == 80
    assert S.soc_jetzt(None, "", v) is None
    assert S.soc_jetzt(ZWEI["energy"], "", v) == 20


def test_wallbox():
    T = _methoden("wallbox.py", "_bat", "_bat_ok", "_haus", watts=_watts)
    t = T()
    t._num = lambda e: _num(t.hass.states.get(e))
    t._pv_cfg = dict
    t.cfg = {"batOn": True, "batSoc": 70}
    t.hass = _hass(ZWEI, **WERTE)
    assert t._bat() == (3600, 0) and t._bat_ok() is False
    t.hass = _hass(EINS, **WERTE)
    assert t._bat() == (2300, 0) and t._bat_ok() is True


def test_entfeuchter():
    T = _methoden("entfeuchter.py", "_bat_charge_w", "_haus", _fnum=_num)
    t = T()
    t.hass = _hass(ZWEI, **WERTE)
    assert t._bat_charge_w({"pv_soc": 50}) == 3600 and t._bat_charge_w({"pv_soc": 70}) == 0 and t._bat_charge_w({}) == 0
    t.hass = _hass(EINS, **WERTE)
    assert t._bat_charge_w({"pv_soc": 70}) == 2300


def test_energiebuch_und_geraete():
    T = _methoden("energiebuch.py", "_powers", "_w", watts=_watts)
    t = T()
    t.hass = _hass(ZWEI, **WERTE)
    assert t._powers() == (5200, -400, 3600, 0, 0) and set(t._bat_now) == {"b1", "b2"}
    G = _methoden("geraete.py", "_sources", grid_import_w=lambda v, s: v if s == "import" else -v, solar_for_house=lambda pv, c, e: max(pv - c - e, 0))
    g = G()
    g.hass = t.hass
    g._w = lambda e: _num(g.hass.states.get(e)) if e else None
    g._modules = lambda: ZWEI
    assert g._sources() == (1200, 0, 0)
    g._modules = lambda: EINS
    assert g._sources() == (2500, 0, 0)


def test_heizstab():
    T = _methoden("wasser.py", "_surplus", grid_to_export=lambda v, s: v, soc_allows=lambda s, m, r: s is None or m <= 0 or s >= m)
    t = T()
    t.cfg = {"pv": {"watt": 0}}
    pv = {"sensor": "sensor.g", "soc_sensor": "sensor.s1", "soc_min": 70}
    for haus, soll in ((ZWEI, False), (EINS, True)):
        t.hass = _hass(haus, **WERTE)
        t.hass.data["fh"]["general"] = NS(data={"pv": pv})
        t._pv = t._pv_cfg = lambda: pv
        assert t._surplus(False) == (400, soll)
