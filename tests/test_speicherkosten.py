"""Modul 4 · Speicherkosten „Automatisch“ (Build 1): Mischpreis aus Sonne und Netz, Verlust, Einstellungen – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys

BASE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("fhsk.geraete_calc", BASE / "geraete_calc.py")
G = importlib.util.module_from_spec(spec)
sys.modules["fhsk.geraete_calc"] = G
spec.loader.exec_module(G)

PRICE, FEED = 0.30, 0.08   # €/kWh


def _speicher(sonne_anteil: float, kwh: float = 1.0, eff: float = 90.0) -> dict:
    st = G.new_bat()
    G.bat_step(st, kwh, 0.0, sonne_anteil, PRICE, FEED, eff)
    return st


def _ersparnis(st: dict, kwh: float = 2.0) -> float:
    cost = G.bat_cost_now("auto", 0.0, st)
    return G.money(kwh, "battery", PRICE, FEED, cost)[1]


def test_beispiele_aus_der_vorschau():
    """Gerät nimmt 2 kWh aus dem Speicher: nur Sonne 0,42 €, 60/40 0,23 €, nur Netz −0,07 € (heute: 0,60 €)."""
    assert round(_ersparnis(_speicher(1.0)), 2) == 0.42
    assert round(_ersparnis(_speicher(0.6)), 2) == 0.23
    assert round(_ersparnis(_speicher(0.0)), 2) == -0.07
    assert round(G.money(2.0, "battery", PRICE, FEED, 0.0)[1], 2) == 0.60   # bisheriges Verhalten bei Speicherkosten 0


def test_mischpreis_und_sonnenanteil():
    st = _speicher(0.6)
    assert round(G.bat_price(st) * 100, 1) == 18.7
    assert round(G.bat_solar_pct(st)) == 60


def test_ladeherkunft_anteilig():
    assert G.charge_split(2000, 3000, 0) == 1.0            # kein Netzbezug: alles Sonne
    assert G.charge_split(2000, 0, 1500) == 0.0            # nachts nur Netz
    assert G.charge_split(2000, 1000, 1000) == 0.5         # beides gleich viel
    assert G.charge_split(0, 1000, 1000) == 1.0            # lädt nicht
    assert G.charge_split(2000, 0, 0) == 1.0               # nichts zu verteilen


def test_entladen_nimmt_anteiligen_wert_mit():
    st = G.new_bat()
    G.bat_step(st, 2.0, 0.0, 0.0, PRICE, FEED, 100.0)       # 2 kWh Netz, kein Verlust: 0,60 € Wert
    G.bat_step(st, 0.0, 0.5, 1.0, PRICE, FEED, 100.0)       # 0,5 kWh raus
    assert round(st["e"], 3) == 1.5 and round(st["v"], 3) == 0.45
    assert round(G.bat_price(st), 3) == 0.30                # Preis je kWh bleibt gleich
    G.bat_step(st, 0.0, 5.0, 1.0, PRICE, FEED, 100.0)       # mehr entladen als gemerkt: leer, nichts negativ
    assert st == {"e": 0.0, "v": 0.0, "es": 0.0}


def test_mischung_ueber_mehrere_ladungen():
    st = G.new_bat()
    G.bat_step(st, 1.0, 0.0, 1.0, PRICE, FEED, 100.0)       # 1 kWh Sonne = 0,08 €
    G.bat_step(st, 1.0, 0.0, 0.0, PRICE, FEED, 100.0)       # 1 kWh Netz = 0,30 €
    assert round(G.bat_price(st), 3) == 0.19


def test_gedaechtnis_begrenzt_preis_bleibt():
    st = G.new_bat()
    for _ in range(100):
        G.bat_step(st, 1.0, 0.0, 0.0, PRICE, FEED, 100.0)
    assert st["e"] <= G.BAT_CAP_KWH + 1e-9
    assert round(G.bat_price(st), 3) == 0.30


def test_wenig_im_speicher_gilt_fester_wert():
    st = G.new_bat()
    assert G.bat_price(st) is None and G.bat_cost_now("auto", 0.12, st) == 0.12
    G.bat_step(st, 0.1, 0.0, 1.0, PRICE, FEED, 100.0)       # unter 0,2 kWh: noch nicht belastbar
    assert G.bat_cost_now("auto", 0.12, st) == 0.12
    G.bat_step(st, 1.0, 0.0, 1.0, PRICE, FEED, 100.0)
    assert round(G.bat_cost_now("auto", 0.12, st), 3) == 0.08


def test_modi_fix_und_kostenlos_aendern_sich_nicht():
    st = _speicher(0.0)
    assert G.bat_cost_now("fix", 0.15, st) == 0.15
    assert G.bat_cost_now("free", 0.15, st) == 0.0


def test_einstellungen_bestehend_behaelt_festen_wert():
    alt = G.clean_gs({"devices": [], "bat_cost": 12.5})
    assert alt["bat_mode"] == "fix" and alt["bat_cost"] == 12.5
    alt0 = G.clean_gs({"devices": [], "bat_cost": 0})
    assert alt0["bat_mode"] == "fix"                         # auch der alte Standard 0 bleibt, nur mit Hinweis (Build 2)


def test_einstellungen_neu_und_wirkungsgrad():
    neu = G.clean_gs({"devices": []})
    assert neu["bat_mode"] == "auto" and neu["bat_eff"] == 90
    assert G.clean_gs({"bat_mode": "free"})["bat_mode"] == "free"
    assert G.clean_gs({"bat_mode": "quatsch", "bat_cost": 3})["bat_mode"] == "fix"
    assert G.clean_gs({"bat_eff": 20})["bat_eff"] == 50 and G.clean_gs({"bat_eff": 150})["bat_eff"] == 100
    assert G.clean_gs({"bat_eff": 85})["bat_eff"] == 85


# ------------------------------------------------------------------ Simulation des Taktes (ohne Home Assistant)
import asyncio
import types
from datetime import datetime


def _manager(mode: str):
    alt = {}

    def stub(name, **attrs):
        alt.setdefault(name, sys.modules.get(name))
        m = types.ModuleType(name)
        for k, v in attrs.items():
            setattr(m, k, v)
        sys.modules[name] = m
        return m

    class Store:
        def __init__(self, *a, **k):
            pass

        async def async_load(self):
            return None

        def async_delay_save(self, fn, delay=0):
            fn()

    now = datetime(2026, 12, 3, 2, 0, 0)
    for n in ("homeassistant", "homeassistant.helpers", "homeassistant.util"):
        stub(n)
    stub("homeassistant.core", CALLBACK_TYPE=object, HomeAssistant=object)
    stub("homeassistant.helpers.event", async_track_point_in_utc_time=lambda *a, **k: (lambda: None), async_track_time_interval=lambda *a, **k: (lambda: None))
    stub("homeassistant.util.dt", now=lambda: now, utcnow=lambda: now, as_local=lambda x: x, utc_from_timestamp=lambda t: now)
    sys.modules["homeassistant.util"].dt = sys.modules["homeassistant.util.dt"]
    pkg = stub("fhsk_pkg")
    pkg.__path__ = [str(BASE)]
    stub("fhsk_pkg.backup", SafeStore=Store)
    try:
        for name in ("const", "geraete_calc", "geraete"):
            sp = importlib.util.spec_from_file_location(f"fhsk_pkg.{name}", BASE / f"{name}.py")
            mod = importlib.util.module_from_spec(sp)
            sys.modules[f"fhsk_pkg.{name}"] = mod
            sp.loader.exec_module(mod)
        M = sys.modules["fhsk_pkg.geraete"]
    finally:
        for n, old in alt.items():
            if old is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = old
    vals = {"sensor.pv": 0.0, "sensor.grid": 0.0, "sensor.bat": 0.0, "sensor.wm": 0.0}
    cfg = G.clean_gs({"devices": [{"id": "wm1", "name": "Waschmaschine", "ent": "sensor.wm", "thr": 20, "end": 1}], "bat_mode": mode, "bat_cost": 0})
    modules = {"on": {"gs": True}, "gs": cfg, "energy": {"ent": {"pv": "sensor.pv", "grid": "sensor.grid", "bat": "sensor.bat"}, "bsign": "charge", "bmode": "one", "sign": "export"}}
    pvcfg = {"price_mode": "fix", "price": 30, "feed_mode": "fix", "feed": 8}
    hass = types.SimpleNamespace(
        data={"fenster_heizung": {"wasser": types.SimpleNamespace(modules=modules), "general": types.SimpleNamespace(data={"pv": pvcfg})}},
        states=types.SimpleNamespace(get=lambda e: types.SimpleNamespace(state=str(vals[e]), attributes={"unit_of_measurement": "W"}) if e in vals else None))
    clock = [1_800_000_000.0]
    M.time = types.SimpleNamespace(time=lambda: clock[0])
    m = M.GeraeteManager(hass)
    m._fc_ts = clock[0] + 10 ** 9      # keine Prognose laden
    m._tick_ts = clock[0]
    return m, vals, clock


def _laufen(m, clock, minuten: float, schritt: int = 20):
    for _ in range(int(minuten * 60 / schritt)):
        clock[0] += schritt
        asyncio.run(m._tick(None))


def test_takt_nachts_aus_dem_netz_geladen_ersparnis_nicht_mehr_voll():
    """Eine Stunde aus dem Netz laden, dann läuft die Waschmaschine aus dem Speicher: Ersparnis ≤ 0 statt volle 30 ct je kWh."""
    m, vals, clock = _manager("auto")
    vals.update({"sensor.pv": 0, "sensor.grid": -2500, "sensor.bat": 2000})   # Netzbezug (sign export: negativ), Speicher lädt 2 kW
    _laufen(m, clock, 60)
    assert round(m.bat["e"], 2) == 1.8 and round(m.bat["v"], 2) == 0.60
    vals.update({"sensor.grid": 0, "sensor.bat": -500, "sensor.wm": 500})     # Speicher gibt 500 W ab, Gerät nimmt 500 W
    _laufen(m, clock, 30)
    row = next(iter(m.days.values()))["wm1"]
    assert round(row[1], 2) == 0.25                                          # 0,25 kWh aus dem Speicher
    assert round(row[4], 3) == round(0.25 * (0.30 - 0.60 / 1.8), 3) == -0.008   # leicht negativ: Netzstrom war nicht gratis


def test_takt_tagsueber_mit_sonne_geladen_spart_mehr():
    m, vals, clock = _manager("auto")
    vals.update({"sensor.pv": 4000, "sensor.grid": 1500, "sensor.bat": 2000})  # 1,5 kW Einspeisung, Speicher lädt 2 kW aus Sonne
    _laufen(m, clock, 60)
    assert m.bat["es"] == m.bat["e"]                                          # reine Sonne
    vals.update({"sensor.pv": 0, "sensor.grid": 0, "sensor.bat": -500, "sensor.wm": 500})
    _laufen(m, clock, 30)
    row = next(iter(m.days.values()))["wm1"]
    assert round(row[4], 3) == round(0.25 * (0.30 - 0.08 / 0.9), 3) == 0.053


def test_takt_modus_fix_bleibt_wie_bisher():
    m, vals, clock = _manager("fix")                                          # bat_cost 0 = bisheriges Verhalten
    vals.update({"sensor.pv": 0, "sensor.grid": -2500, "sensor.bat": 2000})
    _laufen(m, clock, 60)
    vals.update({"sensor.grid": 0, "sensor.bat": -500, "sensor.wm": 500})
    _laufen(m, clock, 30)
    row = next(iter(m.days.values()))["wm1"]
    assert round(row[4], 3) == round(0.25 * 0.30, 3) == 0.075
    assert m.snapshot()["bat"]["mode"] == "fix"


# ------------------------------------------------------------------ Oberfläche (Build 2): Einstellung und Kachel, mit Node ohne Browser
import shutil
import subprocess

import pytest


@pytest.mark.skipif(shutil.which("node") is None, reason="node fehlt")
def test_oberflaeche_einstellung_und_kachel():
    js = r"""
const fs = require("fs");
const src = fs.readFileSync(process.argv[1], "utf8");
const a = src.indexOf("  _gsBatSet(G)"), b = src.indexOf("  /* ---- Modul 4 v1.2: Gerätekarten 2.0");
if (a < 0 || b < a) throw new Error("Bereich nicht gefunden");
const ic = (n) => `[${n}]`, num = (v, d) => Number(v).toFixed(d).replace(".", ","), GS_COL = ["#fbbf24", "#a78bfa", "#f87171"];
const O = new (new Function("ic", "num", "GS_COL", `return class { ${src.slice(a, b)} };`)(ic, num, GS_COL))();
O._enState = () => ({ ent: { bat: "sensor.b" } });
const out = {
  setAuto: O._gsBatSet({ bat_mode: "auto", bat_eff: 85, bat_cost: 5 }),
  setFix: O._gsBatSet({ bat_mode: "fix", bat_cost: 12.5 }),
  auto: O._gsBatCard({ bat: { mode: "auto", ct: 18.7, sun: 60, eff: 90, kwh: 4, fix: 0 } }, {}, true),
  lernt: O._gsBatCard({ bat: { mode: "auto", ct: null, sun: null, eff: 90, kwh: 0, fix: 5 } }, {}, true),
  fixNull: O._gsBatCard({ bat: { mode: "fix", ct: null, fix: 0, eff: 90, kwh: 0 } }, {}, true),
  fixNutzer: O._gsBatCard({ bat: { mode: "fix", ct: null, fix: 12.5, eff: 90, kwh: 0 } }, {}, false),
};
O._enState = () => ({ ent: {} });
out.keinAkku = O._gsBatCard({ bat: { mode: "auto" } }, {}, true);
console.log(JSON.stringify(out));
"""
    r = subprocess.run(["node", "-e", js, str(BASE.parents[1] / "frontend-src" / "parts" / "11-modul4-geraetestrom.js")], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    import json
    o = json.loads(r.stdout)
    assert 'data-act="gsbatm" data-k="auto"' in o["setAuto"] and 'data-f="gsbeff" value="85"' in o["setAuto"] and 'data-f="gsbat"' not in o["setAuto"]
    assert 'data-f="gsbat" value="12.5"' in o["setFix"] and "Tipp" in o["setFix"] and "gsbeff" not in o["setFix"]
    assert "18,7" in o["auto"] and "60 % Sonne" in o["auto"] and "40 % Netz" in o["auto"] and "Verlust 10 %" in o["auto"]
    assert "Bis dahin gilt 5,0 ct/kWh" in o["lernt"]
    assert "kostenlos" in o["fixNull"] and "gsbatauto" in o["fixNull"]
    assert "gsbatauto" not in o["fixNutzer"] and "12,5" in o["fixNutzer"]
    assert o["keinAkku"] == ""


# ------------------------------------------------------------------ Build 3: Tageswerte, Monatsbericht, Kachel
def test_tageswerte_speicher():
    row = [0.0, 0.0, 0.0, 0.0]
    G.bat_day_add(row, 2.0, 0.0, 0.5, PRICE, FEED)           # 2 kWh geladen, halb Sonne, halb Netz
    G.bat_day_add(row, 0.0, 0.5, 1.0, PRICE, FEED)           # 0,5 kWh entladen
    assert [round(v, 3) for v in row] == [2.0, 1.0, 0.38, 0.5]
    bd = {"2026-12-01": row, "2026-12-02": [1.0, 1.0, 0.08, 0.2], "2026-11-30": [5.0, 0.0, 1.5, 4.0]}
    mon = G.bat_period(bd, "2026-12")
    assert mon["chg"] == 3.0 and mon["dis"] == 0.7 and mon["sun"] == 67 and mon["cc"] == 15.3
    assert G.bat_period(bd, "2026-12-02") == {"chg": 1.0, "dis": 0.2, "sun": 100, "cc": 8.0}
    assert G.bat_period(bd, "2027-01") == {"chg": 0.0, "dis": 0.0, "sun": None, "cc": None}


def test_tageswerte_bereinigen():
    ok = G.clean_bd({"2026-12-01": [2, 3, 0.4, 1], "kaputt": [1, 1, 1, 1], "2026-12-02": [1, 2], "2026-12-03": ["x", 0, 0, 0], "2026-12-04": [-1, 0, 0, 0]})
    assert ok == {"2026-12-01": [2.0, 2.0, 0.4, 1.0], "2026-12-04": [0.0, 0.0, 0.0, 0.0]}   # Sonne nie mehr als geladen, negativ wird 0
    assert G.clean_bd(None) == {} and G.clean_bd([1]) == {}


def test_takt_speichert_tageswerte_und_zeigt_sie():
    m, vals, clock = _manager("auto")
    vals.update({"sensor.pv": 0, "sensor.grid": -2500, "sensor.bat": 2000})
    _laufen(m, clock, 60)
    row = next(iter(m.bd.values()))
    assert round(row[0], 2) == 2.0 and row[1] == 0.0 and round(row[2], 2) == 0.60   # 2 kWh aus dem Netz zu 30 ct
    b = m.snapshot()["bat"]
    assert b["today"]["chg"] == 2.0 and b["today"]["sun"] == 0 and b["today"]["cc"] == 30.0
    assert b["month"]["chg"] == 2.0
