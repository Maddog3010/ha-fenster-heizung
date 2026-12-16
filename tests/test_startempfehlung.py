"""Start-Empfehlungen (2026.12.2.2): nur mit genug Sonne, nie für Dauerverbraucher, ohne liegengebliebene Erinnerungen – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import json
import pathlib
import shutil
import subprocess
import sys
import time
import types
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
BASE = ROOT / "custom_components" / "fenster_heizung"
PARTS = ROOT / "frontend-src" / "parts"
NODE = shutil.which("node")
TZ = ZoneInfo("Europe/Berlin")
H = 3600


class _Store:
    def __init__(self, *a, **k):
        pass

    def async_delay_save(self, fn, delay=0):
        fn()


def _load(monkeypatch):
    def mod(name, **kw):
        m = types.ModuleType(name)
        m.__dict__.update(kw)
        monkeypatch.setitem(sys.modules, name, m)
        return m

    off: list = []
    dt = mod("homeassistant.util.dt", now=lambda: datetime.now(TZ), as_local=lambda t: t.astimezone(TZ),
             utc_from_timestamp=lambda ts: datetime.fromtimestamp(ts, tz=timezone.utc), DEFAULT_TIME_ZONE=TZ)
    mod("homeassistant")
    mod("homeassistant.helpers")
    mod("homeassistant.util", dt=dt)
    mod("homeassistant.core", CALLBACK_TYPE=object, HomeAssistant=object)
    mod("homeassistant.helpers.dispatcher", async_dispatcher_send=lambda *a, **k: None)
    mod("homeassistant.helpers.event", async_track_time_interval=lambda *a, **k: (lambda: None), async_track_state_change_event=lambda *a, **k: (lambda: None),
        async_track_point_in_utc_time=lambda h, fn, when: (lambda: off.append(when)))
    mod("fhst").__path__ = [str(BASE)]
    mod("fhst.backup", SafeStore=_Store)
    mod("fhst.const", DOMAIN="fenster_heizung")
    out = []
    for n in ("geraete_calc", "geraete", "tarif"):
        spec = importlib.util.spec_from_file_location(f"fhst.{n}", BASE / f"{n}.py")
        m = importlib.util.module_from_spec(spec)
        monkeypatch.setitem(sys.modules, f"fhst.{n}", m)
        spec.loader.exec_module(m)
        out.append(m)
    return (*out, off)


def _hass(devs):
    mods = {"on": {"gs": True, "dt": True}, "gs": {"devices": devs, "notify": ["notify.handy"]}}
    return types.SimpleNamespace(data={"fenster_heizung": {"wasser": types.SimpleNamespace(modules=mods)}}, states=types.SimpleNamespace(get=lambda e: None))


def _fc(wh, span=40):
    h0 = int(time.time() // H * H)
    return {h0 + i * H: (wh if 5 <= i < 8 else 0.0) for i in range(span)}


def _dev(did="g1", perm=False):
    return {"id": did, "name": did, "ent": "sensor.x", "thr": 5, "end": 5, "typ": "", "perm": perm}


def test_startzeit_braucht_die_haelfte_des_bedarfs(monkeypatch):
    G = _load(monkeypatch)[0]
    now = time.time()
    assert G.best_start(_fc(70), now, 2 * H, 800) is None                # 0,2 kWh über den Tag
    assert G.best_start(_fc(390), now, 2 * H, 800) is None               # knapp unter der Hälfte
    assert G.best_start(_fc(400), now, 2 * H, 800)["pct"] == 50
    assert G.best_start(_fc(200), now, 2 * H, 100) is None               # kleines Gerät, aber unter 0,5 kWh im Fenster
    assert G.best_start(_fc(2000), now, 2 * H, 800)["pct"] == 100


def test_hinweis_bei_zeitschaltuhr(monkeypatch):
    G = _load(monkeypatch)[0]
    t0 = 1_765_000_000
    licht = [{"t": t0 + i * 24 * H, "dur": 12 * H + i * 60} for i in range(4)]
    assert G.runs_daily(licht) is True
    assert G.runs_daily(licht[:3]) is False                              # noch zu wenig Tage
    assert G.runs_daily([{**r, "dur": 2 * H} for r in licht]) is False   # Spülmaschine jeden Abend
    assert G.runs_daily([{**r, "t": r["t"] + i * 6 * H} for i, r in enumerate(licht)]) is False
    assert G.runs_daily([*licht[:3], {**licht[3], "dur": 15 * H}]) is False


def test_modul4_empfehlung(monkeypatch):
    _g, M, _t, _off = _load(monkeypatch)
    m = M.GeraeteManager(_hass([_dev("wm"), _dev("aqua", True)]))
    m.typ = {"wm": 800, "aqua": 800}
    m._fc = _fc(70)
    d = {x["id"]: x for x in m.snapshot()["devices"]}
    assert d["wm"]["best"] is None and d["wm"]["advice"] == "Zu wenig Sonne in Sicht"
    assert d["aqua"]["advice"] == "" and d["aqua"]["best"] is None and d["aqua"]["perm_hint"] == ""
    assert m.set_remind("wm", True)["ok"] is False
    m._fc = _fc(70, 9)                                                   # Prognose reicht nur noch für heute: keine Aussage über morgen
    assert m.snapshot()["devices"][0]["advice"] == "Besser warten"
    m._fc = _fc(2000)
    d = {x["id"]: x for x in m.snapshot()["devices"]}
    assert d["wm"]["best"]["pct"] == 100 and d["aqua"]["best"] is None
    m._solar_now = 5000
    d = {x["id"]: x for x in m.snapshot()["devices"]}
    assert d["wm"]["advice"] == "Jetzt starten" and d["aqua"]["advice"] == ""


def test_erinnerung_faellt_mit_dem_schalter_weg(monkeypatch):
    _g, M, T, off = _load(monkeypatch)
    dev = _dev("aqua")
    h = _hass([dev, _dev("wm")])
    m = M.GeraeteManager(h)
    later = time.time() + 5 * H
    m._schedule("aqua", later)
    m._schedule("wm", later)
    m._drop_perm_reminders()
    assert set(m.remind) == {"aqua", "wm"}
    dev["perm"] = True
    m._drop_perm_reminders()
    assert set(m.remind) == {"wm"} and set(m._rem_unsub) == {"wm"} and len(off) == 1
    h.data["fenster_heizung"]["geraete"] = m
    t = T.TarifManager(h)
    t.src, t.series = "tibber", [{"s": int(time.time() // H * H) + i * H, "d": H, "ct": 30.0} for i in range(24)]
    t._schedule("aqua", later)
    t._schedule("wm", later)
    assert [x["id"] for x in t._dev_windows()] == ["wm"]
    assert set(t.rem) == {"wm"} and set(t._rem_unsub) == {"wm"} and len(off) == 2


JS = r"""
const fs = require("fs"), [a, b] = process.argv.slice(1).map((f) => fs.readFileSync(f, "utf8"));
globalThis.num = (v) => String(v).replace(".", ","); globalThis.esc = (v) => String(v); globalThis.GS_TYP = {}; globalThis.ic = () => "";
const S = eval(`(class { ${a} })`), s = new S(), dv = (...g) => g.map((x) => ({ g: x }));
const i = b.indexOf("  _lab_st() {"), L = eval(`(class extends S { ${b.slice(i, b.indexOf("  _labLoad(force)", i))} })`), l = new L();
const today = new Date().toISOString().slice(0, 10), dev = (id, perm, kwh) => ({ id, name: id, perm, last: { kwh } });
l._gsLoad = l._spLoad = () => {}; l._gsState = () => ({ devices: [1] }); l._price = () => 30; l._feed = () => 8; l._labTile = (t, v) => `[${t}:${v}]`; l._gsFix = (d) => !!d.perm;
l._gsD = { devices: [dev("Aquarium", true, 2), dev("Trockner", false, 2)], hist: { Aquarium: [{ d: today, g: 9, cost: 3 }], Trockner: [{ d: today, g: 4, cost: 1 }] } };
const tip = (kwh) => { l._sp = () => ({ found: true, best_day: "tomorrow", best: { from: 10, to: 13, kwh } }); return l._lab_st(); };
console.log(JSON.stringify({ one: s._spFor(dv("dishwasher")), three: s._spFor(dv("dishwasher", "dryer", "car")), none: s._spFor([]), low: tip(0.2), high: tip(1.5) }));
"""


@pytest.mark.skipif(NODE is None, reason="node fehlt")
def test_texte_modul16_und_spartipp():
    out = subprocess.run([NODE, "-e", JS, str(PARTS / "12s-solar.js"), str(PARTS / "12a-labs.js")], capture_output=True, text=True, timeout=30)
    assert out.returncode == 0, out.stderr
    r = json.loads(out.stdout)
    assert r["one"] == "gut für Spülen" and r["three"] == "gut für Spülen, Trocknen und Laden" and r["none"] == ""
    assert "Aquarium" not in r["low"] + r["high"]
    assert "reicht die Sonne für Trockner nicht" in r["low"] and "Starte" not in r["low"]
    assert "Starte Trockner morgen zwischen 10:00 bis 13:00 Uhr, statt abends." in r["high"]


def test_gelernter_bedarf(monkeypatch):
    G, M, _t, _off = _load(monkeypatch)
    r = [{"d": "wm", "kwh": k} for k in (9.0, 9.0, *[0.8] * 9, 2.4)]
    assert G.learned_need(r) == 0.8                                      # nur die letzten 10, Ausreißer zählt nicht
    assert G.learned_need(r[:2]) is None
    m = M.GeraeteManager(_hass([_dev("wm"), _dev("aqua", True), _dev("neu")]))
    m.rlog = [*r, *[{"d": "aqua", "kwh": 1.0}] * 5, {"d": "neu", "kwh": 1.0}]
    assert m.needs() == {"wm": 0.8}


def test_wochentipps_mit_untergrenze():
    import ast
    src = (BASE / "waechter.py").read_text(encoding="utf-8")
    ns = {"Any": object, "_n": lambda v: f"{v:.1f}".replace(".", ",")}
    keep = [n for n in ast.parse(src).body if getattr(n, "name", "") == "week_tips" or (isinstance(n, ast.Assign) and n.targets[0].id in ("WASH_KWH", "CAR_KWH"))]
    exec("from __future__ import annotations\n" + "\n".join(ast.get_source_segment(src, n) for n in keep), ns)  # noqa: S102
    tips = lambda kwh, need=None: ns["week_tips"]([{"dn": "Do", "kwh": kwh}, {"dn": "Fr", "kwh": 0.1}], False, True, need)  # noqa: E731
    assert tips(0.4) == ["In den nächsten Tagen kaum Sonne für große Verbraucher"]
    assert tips(1.5) == ["Bester Waschtag: Do (1,5 kWh Sonne)"]
    assert tips(1.5, 2.0) == ["In den nächsten Tagen kaum Sonne für große Verbraucher"]
    assert tips(0.8, 0.5) == ["In den nächsten Tagen kaum Sonne für große Verbraucher"]
    assert tips(8) == ["Bester Waschtag: Do (8,0 kWh Sonne)", "Auto am Do mit Sonne laden"]
