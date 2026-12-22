"""Akku-Hinweise auf der Startseite: Speicher ausnehmen und einzelne Akkus abschalten (layout.start.batoff)."""
from __future__ import annotations

import ast
import json
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
PART = ROOT / "frontend-src" / "parts" / "12c-start.js"
API = ROOT / "custom_components" / "fenster_heizung" / "api.py"
NODE = shutil.which("node")

HARNESS = r"""
const fs = require("fs");
const src = fs.readFileSync(process.argv[1], "utf8"), arg = JSON.parse(process.argv[2]);
const a = src.indexOf("  _hzBatSkip() {"), b = src.indexOf("  _hzHints() {");
const c = src.indexOf("    let nb = 0;"), d = src.indexOf("try { const sp = this._spnS()", c);
const C = eval(`(class { ${src.slice(a, b)} _akku(H, st, out) { ${src.slice(c, d)} return out; } })`);
globalThis.num = (v) => String(v); globalThis.esc = (v) => v;
const states = {};
for (const [e, v] of Object.entries(arg.states)) states[e] = { state: v, attributes: { device_class: "battery", friendly_name: e }, last_changed: new Date().toISOString() };
const o = new C();
o._hass = { states, entities: arg.entities || {} };
o._haus = { soc: arg.haus || "" };
o._pv = () => ({ soc_sensor: arg.pv || "" });
o._mdState = () => ({ on: { ev: false } });
o._evState = () => ({ ent: { soc: arg.car || "" } });
o._wb = () => ({ vehicles: (arg.vehicles || []).map((soc) => ({ ent: { soc } })) });
o._hzCfg = () => ({ batoff: arg.off || [], batthr: arg.thr || {} });
o._hzNew = () => true;
o._n2Finde = (n, f) => Object.keys(states).filter((id) => f(id, states[id]));   // N6.4b: Suche ohne Merken
o._hzLaterMap = () => Object.fromEntries((arg.later || []).map((e) => [`bat:${e}`, Date.now() + 60000]));
console.log(JSON.stringify(o._akku(o._hass, states, []).map((h) => h.bat)));
"""


def _hints(**arg):
    if not NODE:
        pytest.skip("node fehlt")
    r = subprocess.run([NODE, "-e", HARNESS, str(PART), json.dumps(arg)], capture_output=True, text=True, timeout=30, check=True)
    return json.loads(r.stdout)


SIM = {f"sensor.sim_{k}": "10" for k in "abc"}


def test_battery_sim_wird_nicht_gemeldet_und_verdraengt_nichts():
    ent = {e: {"platform": "battery_sim"} for e in SIM}
    assert _hints(states={**SIM, "sensor.melder": "3"}, entities=ent) == ["sensor.melder"]


def test_eingetragene_ladestaende_werden_nicht_gemeldet():
    st = {"sensor.speicher": "5", "sensor.haus": "5", "sensor.auto": "5", "sensor.auto2": "5", "binary_sensor.melder": "on"}
    got = _hints(states=st, pv="sensor.speicher", haus="sensor.haus", car="sensor.auto", vehicles=["sensor.auto2", ""])
    assert got == ["binary_sensor.melder"]


def test_nie_melden_und_grenze_von_15_prozent():
    st = {"sensor.a": "10", "sensor.b": "15", "sensor.c": "16"}
    assert _hints(states=st) == ["sensor.a", "sensor.b"]
    assert _hints(states=st, off=["sensor.a"]) == ["sensor.b"]


def test_hoechstens_drei_und_spaeter_zaehlt_nicht_mit():
    st = {f"sensor.m{i}": "5" for i in range(6)}
    assert _hints(states=st) == ["sensor.m0", "sensor.m1", "sensor.m2"]
    assert _hints(states=st, later=["sensor.m0", "sensor.m1"]) == [f"sensor.m{i}" for i in range(5)]


def test_server_behaelt_abgeschaltete_akkus():
    ns: dict = {"re": __import__("re"), "Any": object}
    nodes = [n for f in (API.with_name("const.py"), API) for n in ast.parse(f.read_text(encoding="utf-8")).body]  # erst die Konstanten
    for node in nodes:
        wanted = isinstance(node, ast.Assign) or (isinstance(node, ast.FunctionDef) and node.name in ("clean_layout", "clean_mess", "_clean_look"))
        if not wanted:
            continue
        mod = ast.Module(body=[node], type_ignores=[])
        code = compile(mod, str(API), "exec", flags=annotations.compiler_flag)
        try:
            exec(code, ns)  # noqa: S102 - nur Konstanten und reine Prüffunktionen aus dem eigenen Code
        except Exception:  # noqa: BLE001
            pass  # Konstanten, die Home Assistant brauchen
    off = ["sensor.a", "sensor.a", "binary_sensor.b", "light.c", "sensor.Ä", 7, {"x": 1}]
    assert ns["clean_layout"]({"start": {"batoff": off}})["start"]["batoff"] == ["sensor.a", "binary_sensor.b"]
    assert ns["clean_layout"]({"start": {"batoff": []}})["start"]["batoff"] == []
    assert ns["clean_layout"]({"start": {"v2": "classic"}})["start"]["v2"] == "classic"  # Schalter Startseite Neu / Klassisch
    assert ns["clean_layout"]({"start": {"v2": "neu"}})["start"]["v2"] == "neu"
    assert "start" not in ns["clean_layout"]({"start": {"v2": "x"}})
    assert "lgnew" not in ns["clean_layout"]({"lgnew": False})  # Lounge 2.0: Schalter „wie bisher“ gibt es nicht mehr
    st = ns["clean_layout"]({"start": {"look": "classic", "amp": False, "ksize": "l"}})["start"]
    assert st == {"look": "classic", "amp": False, "ksize": "l"}  # blieben vorher nach dem Neuladen nicht erhalten
    assert ns["clean_layout"]({"stmode": "einfach"})["stmode"] == "einfach"  # Einstellungen 3.0: Einfach / Experte
    assert ns["clean_layout"]({"stmode": "experte"})["stmode"] == "experte"
    assert "stmode" not in ns["clean_layout"]({"stmode": "profi"})


def test_eigene_schwelle_je_akku():
    """NiMH-Akkus (1,2 V) zeigen auch voll nur etwa 20 %: mit eigener Schwelle (z. B. 5 %) melden sie nicht ständig."""
    st = {"sensor.boden": "12", "sensor.melder": "12", "sensor.leer": "3"}
    assert _hints(states=st) == ["sensor.boden", "sensor.melder", "sensor.leer"]                       # Standard: 15 %
    assert _hints(states=st, thr={"sensor.boden": 5}) == ["sensor.melder", "sensor.leer"]               # Boden-Sensor erst ab 5 %
    assert _hints(states=st, thr={"sensor.boden": 5, "sensor.leer": 2}) == ["sensor.melder"]
    assert _hints(states=st, thr={"sensor.melder": 20}) == ["sensor.boden", "sensor.melder", "sensor.leer"]  # höhere Schwelle ist ebenfalls möglich


def test_server_behaelt_schwellen_je_akku():
    ns: dict = {"re": __import__("re"), "Any": object}
    nodes = [n for f in (API.with_name("const.py"), API) for n in ast.parse(f.read_text(encoding="utf-8")).body]
    for node in nodes:
        wanted = isinstance(node, ast.Assign) or (isinstance(node, ast.FunctionDef) and node.name in ("clean_layout", "clean_mess", "_clean_look"))
        if not wanted:
            continue
        code = compile(ast.Module(body=[node], type_ignores=[]), str(API), "exec", flags=annotations.compiler_flag)
        try:
            exec(code, ns)  # noqa: S102 - nur Konstanten und reine Prüffunktionen aus dem eigenen Code
        except Exception:  # noqa: BLE001
            pass
    thr = {"sensor.a": 5, "sensor.b": 99, "sensor.c": 0, "light.d": 10, "sensor.e": "7", "sensor.f": True, "sensor.g": 12.6, 7: 5}
    assert ns["clean_layout"]({"start": {"batthr": thr}})["start"]["batthr"] == {"sensor.a": 5, "sensor.g": 12}


# ---- N7: ein Gerät mit „schwach“ und Prozent meldet sich nur einmal
def _ent(*e, dev="d1"):
    return {x: {"device_id": dev} for x in e}


def test_ein_geraet_ein_hinweis_prozent_gewinnt():
    st = {"binary_sensor.ipad": "on", "sensor.ipad": "8"}
    assert _hints(states=st, entities=_ent(*st)) == ["sensor.ipad"]
    assert _hints(states=dict(reversed(st.items())), entities=_ent(*st)) == ["sensor.ipad"]


def test_schwach_ohne_niedrigen_prozentwert_bleibt():
    st = {"binary_sensor.ipad": "on", "sensor.ipad": "60"}
    assert _hints(states=st, entities=_ent(*st)) == ["binary_sensor.ipad"]


def test_zwei_geraete_bleiben_zwei_hinweise():
    st = {"binary_sensor.a": "on", "sensor.b": "8"}
    assert _hints(states=st, entities={**_ent("binary_sensor.a", dev="a"), **_ent("sensor.b", dev="b")}) == ["binary_sensor.a", "sensor.b"]


def test_nie_melden_gilt_fuer_das_ganze_geraet():
    st = {"binary_sensor.ipad": "on", "sensor.ipad": "8"}
    assert _hints(states=st, entities=_ent(*st), off=["binary_sensor.ipad"]) == []
