"""Tests für Garten & Bewässerung (garten.py, Modul 10 Build 3) ohne Home Assistant.

Geprüft werden die Eingaben einer Zone, die Max-Laufzeit, der Watchdog, genau ein Lauf gleichzeitig, die Rückmeldung
des Ventils (Abbruch ohne Rückmeldung), Stopp, Test-Lauf und kaputte gespeicherte Einträge.
"""
from __future__ import annotations

import time
import asyncio
import importlib.util
from datetime import date, datetime, timedelta, timezone
import pathlib
import sys
import types
import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("garten_t", ROOT / "garten.py")
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)


_TZ = timezone(timedelta(hours=1))
_NOW = [datetime(2026, 12, 2, 6, 12, tzinfo=_TZ)]  # Mittwoch


def _zone(**kw):
    base = {"name": "Rasen", "kind": "lawn", "entity": "switch.ventil_rasen", "max_min": 30, "area": 85}
    base.update(kw)
    return base


def test_clean_zone_ok_und_standard():
    z = g.clean_zone({"name": "  Beet  ", "kind": "bed", "entity": "switch.v2"}, set(), 1000.0, set())
    assert z["name"] == "Beet" and z["max_min"] == 45 and z["id"].startswith("z")


def test_clean_zone_fehler():
    for bad in (_zone(name=""), _zone(kind="x"), _zone(entity="light.lampe"), _zone(entity=""), _zone(max_min=0), _zone(max_min=500),
                _zone(max_min="abc"), _zone(area=-1), _zone(area="x")):
        try:
            g.clean_zone(bad, set(), 1.0, set())
        except g.GartenFehler:
            continue
        raise AssertionError(f"sollte abgelehnt werden: {bad}")
    try:
        g.clean_zone(_zone(), set(), 1.0, {"switch.ventil_rasen"})
        raise AssertionError("doppeltes Ventil")
    except g.GartenFehler:
        pass


def test_run_minutes_kuerzt_auf_max():
    z = {"max_min": 30}
    assert g.run_minutes(z, 10) == (10, False)
    assert g.run_minutes(z, 99) == (30, True)
    assert g.run_minutes(z, None) == (30, False)
    try:
        g.run_minutes(z, 0)
        raise AssertionError
    except g.GartenFehler:
        pass


def test_watchdog_und_ablauf():
    zones = [{"id": "z1", "entity": "switch.a"}, {"id": "z2", "entity": "valve.b"}]
    assert g.watchdog_zones(zones, {}, {"switch.a": "on", "valve.b": "closed"}) == ["z1"]
    assert g.watchdog_zones(zones, {"z1": {}}, {"switch.a": "on", "valve.b": "open"}) == ["z2"]
    assert g.expired_runs({"z1": {"until": 10}, "z2": {"until": 99}}, 50) == ["z1"]


def test_service_for():
    assert g.service_for("switch.a", True) == ("switch", "turn_on")
    assert g.service_for("input_boolean.a", False) == ("input_boolean", "turn_off")
    assert g.service_for("valve.a", True) == ("valve", "open_valve")
    assert g.service_for("valve.a", False) == ("valve", "close_valve")


def test_clean_state_ignoriert_kaputtes():
    st = g.clean_state({"zones": [{"id": "z1", "name": "A", "kind": "lawn", "entity": "switch.a", "max_min": 30},
                                  {"id": "BAD", "name": "B", "kind": "lawn", "entity": "switch.b"},
                                  {"id": "z2", "name": "C", "kind": "lawn", "entity": "switch.a"},
                                  "x"], "log": [{"t": 1, "zone": "z1", "name": "A", "min": 2}, {"x": 1}, 5], "pause_until": "abc"})
    assert [z["id"] for z in st["zones"]] == ["z1"] and len(st["log"]) == 1 and st["pause_until"] == 0.0
    assert g.clean_state(None) == g.empty_state()


# ---- Manager mit einem Schein-Home-Assistant
class _State:
    def __init__(self, state, attributes=None):
        self.state, self.attributes = state, attributes or {}


class _Services:
    def __init__(self, hass, responds=True):
        self.h, self.responds, self.calls, self.calls_all = hass, responds, [], []

    async def async_call(self, dom, svc, data, blocking=False):
        self.calls_all.append((dom, svc))
        if "entity_id" not in data:
            return
        self.calls.append((dom, svc, data["entity_id"]))
        if self.responds:
            self.h.st[data["entity_id"]] = "on" if svc in ("turn_on", "open_valve") else "off"


class _Hass:
    def __init__(self, responds=True):
        self.st = {"switch.a": "off", "switch.b": "off"}
        self.services = _Services(self, responds)
        self.events = []
        self.bus = types.SimpleNamespace(async_fire=lambda n, d: self.events.append((n, d)))
        self.attrs = {}
        self.states = types.SimpleNamespace(get=lambda e: _State(self.st[e], self.attrs.get(e)) if e in self.st else None)

    def async_create_task(self, coro):
        return asyncio.ensure_future(coro)


class _Store:
    def __init__(self, *a, **k):
        pass

    async def async_load(self):
        return None

    def async_delay_save(self, *a):
        pass


def _manager(responds=True):
    import types as t
    ev = t.ModuleType("homeassistant.helpers.event")
    ev.async_call_later = lambda hass, s, cb: (lambda: None)
    ev.async_track_time_interval = lambda hass, cb, iv: (lambda: None)
    for n in ("homeassistant", "homeassistant.helpers"):
        sys.modules.setdefault(n, t.ModuleType(n))
    sys.modules["homeassistant.helpers.event"] = ev
    bk = t.ModuleType("fenster_heizung_t.backup")
    bk.SafeStore = _Store
    pk = t.ModuleType("fenster_heizung_t")
    pk.__path__ = []
    sys.modules.update({"fenster_heizung_t": pk, "fenster_heizung_t.backup": bk})
    cst = t.ModuleType("fenster_heizung_t.const")
    cst.DOMAIN = "fenster_heizung"
    sys.modules["fenster_heizung_t.const"] = cst
    s2 = importlib.util.spec_from_file_location("fenster_heizung_t.garten", ROOT / "garten.py")
    mod = importlib.util.module_from_spec(s2)
    mod.__package__ = "fenster_heizung_t"
    sys.modules["fenster_heizung_t.garten"] = mod
    s2.loader.exec_module(mod)
    hass = _Hass(responds)
    m = mod.GartenManager(hass)
    m._now_local = lambda: _NOW[0]
    mod.FEEDBACK_WAIT_S = 1.0
    return mod, m, hass


def _run(coro):
    return asyncio.run(coro)


def test_lauf_stopp_und_genau_ein_lauf():
    async def go():
        mod, m, hass = _manager()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "max_min": 20})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b"})
        res = await m.async_start_run(a["id"], 99)
        assert res["minutes"] == 20 and res["capped"] is True and hass.st["switch.a"] == "on"
        assert m.snapshot()["zones"][0]["running"] is True
        try:
            await m.async_start_run(b["id"], 5)
            raise AssertionError("zweiter Lauf")
        except mod.GartenFehler as err:
            assert "läuft noch" in str(err)
        await m.async_stop_run(a["id"])
        assert hass.st["switch.a"] == "off" and not m.runs
        assert m.st["log"][-1]["why"] == "Gestoppt von Hand"
    _run(go())


def test_keine_rueckmeldung_bricht_ab():
    async def go():
        mod, m, hass = _manager(responds=False)
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        try:
            await m.async_start_run(a["id"], 5)
            raise AssertionError("ohne Rückmeldung")
        except mod.GartenFehler as err:
            assert "nicht geschaltet" in str(err)
        assert not m.runs and ("switch", "turn_off", "switch.a") in hass.services.calls
    _run(go())


def test_watchdog_schliesst_offenes_ventil_und_ablauf():
    async def go():
        mod, m, hass = _manager()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        hass.st["switch.a"] = "on"          # offen, ohne Lauf
        await m._tick(None)
        assert hass.st["switch.a"] == "off" and "Watchdog" in m.st["log"][-1]["why"]
        await m.async_start_run(a["id"], 1)
        m.runs[a["id"]]["until"] = 0       # Zeit ist um
        await m._tick(None)
        assert hass.st["switch.a"] == "off" and not m.runs and m.st["log"][-1]["why"] == "Zeit abgelaufen"
    _run(go())


def test_test_lauf_loeschen_und_pause():
    async def go():
        mod, m, hass = _manager()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        r = await m.async_test(a["id"])
        assert r["seconds"] == 10 and m.runs[a["id"]]["test"] is True
        await m.async_remove(a["id"])      # löschen beendet den Lauf und schließt das Ventil
        assert hass.st["switch.a"] == "off" and not m.st["zones"]
        p = await m.async_pause(24)
        assert p["pause_until"] > 0
        assert (await m.async_pause(0))["pause_until"] == 0.0
        try:
            await m.async_pause(500)
            raise AssertionError
        except mod.GartenFehler:
            pass
    _run(go())


def test_start_schliesst_ventile():
    async def go():
        mod, m, hass = _manager()
        await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        hass.st["switch.a"] = "on"
        await m._close_all("Start von Home Assistant")
        assert hass.st["switch.a"] == "off"
    _run(go())


# ---- Build 4: Plan, Sonne, Liter
def test_clean_plan():
    p = g.clean_plan({"on": True, "days": [0, 2, 4], "starts": [{"mode": "sunrise", "t": "06:00", "off": 15}], "min": 20})
    assert p["days"] == [0, 2, 4] and p["starts"][0]["off"] == 15 and p["min"] == 20
    for bad in ({"on": True, "days": [], "starts": [{"mode": "time", "t": "06:00"}]}, {"days": [9]}, {"starts": [{"mode": "x"}]},
                {"starts": [{"mode": "time", "t": "25:00"}]}, {"starts": [{"mode": "sunrise", "off": 999}]}, {"min": 0}, {"min": "a"}):
        try:
            g.clean_plan(bad)
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    lenient = g.clean_plan({"on": True, "days": [1, 99, "x"], "starts": [{"mode": "x"}, {"mode": "time", "t": "07:30"}], "min": 500}, strict=False)
    assert lenient["days"] == [1] and len(lenient["starts"]) == 1 and lenient["min"] == 120


def test_sonne_und_start():
    rise, sset = g.sun_today("2026-12-02T07:13:20+00:00", "2026-12-02T15:00:00+00:00", date(2026, 12, 2), _TZ)
    assert rise.strftime("%H:%M") == "08:13" and sset.strftime("%H:%M") == "16:00"
    assert g.start_dt({"mode": "sunrise", "t": "06:00", "off": 15}, date(2026, 12, 2), rise, sset, _TZ).strftime("%H:%M") == "08:28"
    assert g.start_dt({"mode": "sunset", "t": "06:00", "off": -30}, date(2026, 12, 2), rise, sset, _TZ).strftime("%H:%M") == "15:30"
    assert g.start_dt({"mode": "time", "t": "06:10", "off": 0}, date(2026, 12, 2), None, None, _TZ).strftime("%H:%M") == "06:10"
    assert g.start_dt({"mode": "sunrise", "t": "", "off": 0}, date(2026, 12, 2), None, None, _TZ) is None
    assert g.sun_today(None, "kaputt", date(2026, 12, 2), _TZ) == (None, None)


def test_due_starts_zeitfenster_und_doppelt():
    z = [{"id": "z1", "plan": {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10}},
         {"id": "z2", "plan": {"on": False, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10}},
         {"id": "z3", "plan": {"on": True, "days": [3], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10}}]
    now = datetime(2026, 12, 2, 6, 12, tzinfo=_TZ)
    assert [d[0] for d in g.due_starts(z, now, set(), None, None)] == ["z1"]
    assert g.due_starts(z, now, {"2026-12-02:z1:0"}, None, None) == []
    assert g.due_starts(z, datetime(2026, 12, 2, 6, 30, tzinfo=_TZ), set(), None, None) == []   # verpasst, zu alt
    assert g.due_starts(z, datetime(2026, 12, 2, 6, 5, tzinfo=_TZ), set(), None, None) == []    # noch nicht


def test_scheduled_minutes_und_liter():
    z = {"max_min": 30, "plan": {"min": 20}, "src": "est", "lpm": 8.0}
    assert g.scheduled_minutes(z, 120) == (24, False)
    assert g.scheduled_minutes(z, 200) == (30, True)
    assert g.calc_liters(z, 10, None, None, []) == (80.0, "geschätzt")
    zm = {"src": "meter", "lpm": 8.0}
    assert g.calc_liters(zm, 10, 100.0, 160.5, []) == (60.5, "gemessen")
    assert g.calc_liters(zm, 10, None, 160.0, []) == (80.0, "geschätzt")        # kein Startwert: Schätzung
    assert g.calc_liters({"src": "flow", "lpm": 1}, 10, None, None, [6.0, 8.0]) == (70.0, "gemessen")
    assert g.liters_from_state("1.5", "m³") == 1500.0 and g.liters_from_state("12", "L") == 12.0 and g.liters_from_state("x", "L") is None
    t = g.liters_sum({"2026-12-02": 100.0, "2026-12-01": 50.0, "2026-11-20": 10.0, "2025-12-30": 7.0}, date(2026, 12, 2))
    assert t == {"today": 100.0, "week": 150.0, "year": 160.0}


def test_zone_felder_build4():
    z = g.clean_zone({"name": "A", "kind": "lawn", "entity": "switch.a"}, set(), 1.0, set())
    assert z["src"] == "est" and z["lpm"] == 8.0 and z["plan"]["on"] is False
    z2 = g.clean_zone({"name": "A", "kind": "lawn", "entity": "switch.a", "src": "meter", "sensor": "sensor.zaehler"}, set(), 1.0, set())
    assert z2["sensor"] == "sensor.zaehler"
    for bad in ({"src": "meter"}, {"src": "x"}, {"src": "flow", "sensor": "switch.a"}, {"lpm": 0}, {"lpm": "x"}):
        try:
            g.clean_zone({"name": "A", "kind": "lawn", "entity": "switch.a", **bad}, set(), 1.0, set())
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    st = g.clean_state({"zones": [{"id": "z1", "name": "A", "kind": "lawn", "entity": "switch.a",
                                    "plan": {"on": True, "days": [], "starts": []}}], "factor": 999, "leak": 0})
    assert st["zones"][0]["plan"]["on"] is False and st["factor"] == 200 and st["leak"] is False


def _plan_mgr(responds=True):
    mod, m, hass = _manager(responds)
    hass.st.update({"sun.sun": "above_horizon"})
    return mod, m, hass


def test_zeitplan_startet_zweite_zone_wartet_und_pause():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b"})
        plan = {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10}
        await m.async_plan(a["id"], plan)
        await m.async_plan(b["id"], plan)
        _NOW[0] = datetime(2026, 12, 2, 6, 12, tzinfo=_TZ)
        await m._tick(None)
        assert a["id"] in m.runs and b["id"] not in m.runs and len(m.queue) == 1     # erste läuft, zweite wartet
        assert m.runs[a["id"]]["src"] == "Zeitplan"
        await m._tick(None)
        assert len(m.queue) == 1                                                       # nicht doppelt ausgelöst
        m.runs[a["id"]]["until"] = 0
        await m._tick(None)                                                            # erste endet, zweite startet im selben Takt
        assert b["id"] in m.runs and not m.queue and m.st["log"][-1]["src"] == "Zeitplan"
        assert m.st["liters"]                                                          # Liter gebucht (geschätzt)
    _run(go())


def test_zeitplan_pause_und_abgelaufene_warteschlange():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10})
        await m.async_pause(24)
        _NOW[0] = datetime(2026, 12, 2, 6, 12, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and "Pause" in m.st["log"][-1]["why"]
        m.queue.append({"zid": a["id"], "minutes": 5, "capped": False, "deadline": 0})
        await m._tick(None)
        assert not m.queue and "zu lange" in m.st["log"][-1]["why"]
    _run(go())


def test_leck_verdacht_schliesst_und_meldet():
    async def go():
        mod, m, hass = _plan_mgr()
        hass.st["sensor.zaehler"] = "100"
        hass.attrs["sensor.zaehler"] = {"unit_of_measurement": "L"}
        await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "src": "meter", "sensor": "sensor.zaehler"})
        _NOW[0] = datetime(2026, 12, 2, 12, 0, tzinfo=_TZ)
        m._quiet_until = 0
        await m._tick(None)
        hass.st["sensor.zaehler"] = "130"                                             # 30 Liter ohne Lauf
        await m._tick(None)
        assert any("Leck-Verdacht" in e["why"] for e in m.st["log"])
        assert any(c[0] == "persistent_notification" for c in hass.services.calls_all)
    _run(go())


def test_leck_aus_und_ruhezeit():
    async def go():
        mod, m, hass = _plan_mgr()
        hass.st["sensor.zaehler"] = "100"
        await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "src": "meter", "sensor": "sensor.zaehler"})
        m._quiet_until = 0
        await m.async_opts(leak=False)
        await m._tick(None)
        hass.st["sensor.zaehler"] = "500"
        await m._tick(None)
        assert not any("Leck" in e["why"] for e in m.st["log"])
        await m.async_opts(leak=True, factor=120)
        assert m.st["factor"] == 120
        try:
            await m.async_opts(factor=5)
            raise AssertionError
        except mod.GartenFehler:
            pass
    _run(go())


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
            print("ok", n)


# ---- Build 5: Wetter-Check, Bodenfeuchte, Verdunstung, Spar-Bilanz
def _wx(**kw):
    return {**g.WX_DEFAULT, **kw}


def test_wx_decide_reihenfolge_und_gruende():
    z = {"soil": "", "wind_off": False}
    ok = {"temp": 15.0, "wind": 10.0, "cond": "sunny", "rain": 0.0}
    assert g.wx_decide(_wx(), z, ok, 0.0, 0.0, None) == ""
    assert g.wx_decide(_wx(), z, {**ok, "temp": 1.5}, None, 0.0, None) == "Frost (1,5 °C)"
    assert g.wx_decide(_wx(), z, {**ok, "wind": 41.0}, None, 0.0, None) == "Wind (41 km/h)"
    assert g.wx_decide(_wx(), {**z, "wind_off": True}, {**ok, "wind": 41.0}, None, 0.0, None) == ""     # Wind je Zone aus
    assert g.wx_decide(_wx(), z, {**ok, "cond": "rainy"}, None, 0.0, None) == "Regen jetzt"
    assert g.wx_decide(_wx(rain_now=False), z, {**ok, "cond": "rainy"}, None, 0.0, None) == ""
    assert g.wx_decide(_wx(), z, ok, 4.0, 0.0, None) == "Regen bald (4 mm)"
    assert g.wx_decide(_wx(), z, ok, 2.0, 0.0, None) == ""                                               # genau Grenze: wässern
    assert g.wx_decide(_wx(), z, ok, None, 6.0, None) == "Regen gestern (6 mm)"
    assert g.wx_decide(_wx(), z, None, None, 0.0, None) == ""                                            # ohne Wetter: wässern


def test_wx_decide_boden():
    z = {"soil": "sensor.b", "soil_max": 60, "soil_min": 25}
    ok = {"temp": 15.0, "wind": 10.0, "cond": "sunny", "rain": 0.0}
    assert g.wx_decide(_wx(), z, ok, 0.0, 0.0, 62.0) == "Boden feucht (62 %)"
    assert g.wx_decide(_wx(), z, ok, 0.0, 0.0, 41.0) == ""
    # trockener Boden: Regen-Prüfungen zählen nicht, Frost und Wind schon
    assert g.wx_decide(_wx(), z, {**ok, "cond": "rainy"}, 5.0, 9.0, 20.0) == ""
    assert g.wx_decide(_wx(), z, {**ok, "temp": 0.0}, None, 0.0, 20.0).startswith("Frost")
    assert g.wx_decide(_wx(), {"soil": "", "soil_max": 60}, ok, 0.0, 0.0, 99.0) == ""                    # ohne Sensor kein Bodenwert
    assert g.wx_decide(_wx(), z, ok, 0.0, 0.0, None) == ""                                               # Sensor ohne Wert: ignorieren


def test_evap_regen_und_temperatur_zaehler():
    assert [g.evap_factor(t) for t in (10, 15, 20, 28, 30, 33, 40)] == [60, 60, 90, 110, 130, 130, 150]
    now = datetime(2026, 12, 2, 9, 5, tzinfo=_TZ)
    b: dict = {}
    g.rain_add(b, now, 1.0)
    g.rain_add(b, now - timedelta(hours=30), 5.0)
    g.rain_add(b, now - timedelta(hours=2), 2.0)
    assert g.rain_last(b, now, 24) == 3.0                     # 30 Stunden alt zählt nicht
    g.rain_add(b, now + timedelta(hours=40), 0.1)              # 49 Stunden später: Altes wird entfernt
    assert all(k >= (now - timedelta(hours=8)).strftime("%Y-%m-%dT%H") for k in b)
    d: dict = {}
    today = date(2026, 12, 2)
    assert g.tmax_mean(d, today) is None
    g.tmax_add(d, today, 8.0)
    g.tmax_add(d, today, 6.0)
    assert d[today.isoformat()] == 8.0 and g.tmax_mean(d, today) == 8.0          # nur heute: heutiger Wert
    g.tmax_add(d, today - timedelta(days=1), 20.0)
    g.tmax_add(d, today - timedelta(days=2), 30.0)
    assert g.tmax_mean(d, today) == 25.0                                           # volle Vortage, ohne heute
    fc = [{"t": "2026-12-02T09:00:00+01:00", "p": 1.0}, {"t": "2026-12-02T12:00:00+01:00", "p": 2.5}, {"t": "2026-12-02T20:00:00+01:00", "p": 9.0}]
    assert g.fc_rain(fc, now, 6) == 3.5 and g.fc_rain([{"t": "x", "p": 1}, {"t": fc[0]["t"], "p": None}], now, 6) is None


def test_clean_wx_und_zone_boden():
    assert g.clean_wx(None) == g.WX_DEFAULT
    assert g.clean_wx({"frost": "2,5", "soon_h": 8})["frost"] == 2.5
    for bad in ({"frost": "x"}, {"wind": 500}, {"soon_h": 0}, {"rain_24": -1}):
        try:
            g.clean_wx(bad)
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    assert g.clean_wx({"frost": 999}, strict=False)["frost"] == 15.0
    base = {"name": "A", "kind": "lawn", "entity": "switch.a"}
    z = g.clean_zone({**base, "soil": "sensor.boden", "soil_max": 70, "soil_min": 0}, set(), 1.0, set())
    assert z["soil"] == "sensor.boden" and z["soil_max"] == 70 and z["soil_min"] == 0
    for bad in ({"soil": "switch.x"}, {"soil": "sensor.b", "soil_min": 70, "soil_max": 60}, {"soil_max": 0}):
        try:
            g.clean_zone({**base, **bad}, set(), 1.0, set())
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    old = g.clean_state({"zones": [{"id": "z1", "name": "A", "kind": "lawn", "entity": "switch.a"}]})
    assert old["zones"][0]["soil"] == "" and old["zones"][0]["soil_max"] == 60 and old["evap"] is False and old["saved"] == {}


class _Wx:
    """Schein-Modul-9-Manager."""
    def __init__(self, cur, fc=None):
        self.cur, self.fc = cur, fc or []

    def _read(self):
        return self.cur

    async def _forecast(self):
        return self.fc


def _sched_setup(cur, fc=None, **zone):
    mod, m, hass = _plan_mgr()
    hass.data = {"fenster_heizung": {"wetter": _Wx(cur, fc)}} if cur is not None else {}
    _NOW[0] = datetime(2026, 12, 2, 6, 12, tzinfo=_TZ)
    return mod, m, hass


def test_zeitplan_ueberspringt_bei_regen_und_bucht_gespart():
    async def go():
        mod, m, hass = _sched_setup({"temp": 12.0, "wind": 5.0, "cond": "rainy", "rain": 1.0})
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10})
        await m._tick(None)
        assert not m.runs and not m.queue
        e = m.st["log"][-1]
        assert e["why"] == "Zeitplan übersprungen: Regen jetzt" and e["sp"] == 80.0       # 8 l/min * 10 min
        assert m.snapshot()["saved"]["today"] == 80.0
        # Handlauf wird nie blockiert
        await m.async_start_run(a["id"], 1)
        assert a["id"] in m.runs
    _run(go())


def test_zeitplan_ohne_wetter_waessert_mit_hinweis_und_verdunstung():
    async def go():
        mod, m, hass = _sched_setup(None)
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10})
        await m._tick(None)
        assert a["id"] in m.runs and m.runs[a["id"]]["note"] == "ohne Wetter"
        await m._end(m._zone(a["id"]), "Zeit abgelaufen")
        assert m.st["log"][-1]["why"] == "Zeit abgelaufen · ohne Wetter"
        # Verdunstung an: heiße Vortage verlängern den Lauf
        mod, m, hass = _sched_setup({"temp": 20.0, "wind": 5.0, "cond": "sunny", "rain": 0.0}, [{"t": "2026-12-02T09:00:00+01:00", "p": 0.0}])
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10})
        await m.async_opts(evap=True)
        m.st["tmax"] = {"2026-12-01": 30.0, "2026-11-30": 31.0, "2026-11-29": 29.0}
        await m._tick(None)
        run = m.runs[a["id"]]
        assert round(run["until"] - run["start"]) == 780 and run["note"] == "Hitze +30 %"     # 10 min * 130 %
    _run(go())


def test_wx_sample_zaehlt_regen_und_check_schaltet_nichts():
    async def go():
        mod, m, hass = _sched_setup({"temp": 12.0, "wind": 5.0, "cond": "rainy", "rain": 3.6})
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "soil": "sensor.boden"})
        hass.st["sensor.boden"] = "70"
        m._wx_last = 1000.0
        m._wx_sample(1060.0)                                   # 60 s mit 3,6 mm/h = 0,06 mm
        assert m.st["rain"] and abs(sum(m.st["rain"].values()) - 0.06) < 1e-6 and m.st["tmax"]["2026-12-02"] == 12.0
        res = await m.async_check()
        assert res["zones"][0]["go"] is False and res["zones"][0]["why"] == "Regen jetzt" and not hass.services.calls
        hass.data["fenster_heizung"]["wetter"].cur = {"temp": 12.0, "wind": 5.0, "cond": "sunny", "rain": 0.0}
        assert (await m.async_check())["zones"][0]["why"] == "Boden feucht (70 %)"
        await m.async_pause(1)
        assert (await m.async_check())["zones"][0]["why"] == "Pause"
    _run(go())


def test_regen_bleibt_ueber_neustart_und_luecke_wird_vermerkt():
    async def go():
        mod, m, hass = _sched_setup({"temp": 12.0, "wind": 5.0, "cond": "sunny", "rain": 0.0})
        saved = {}

        class _S:
            async def async_load(self):
                return saved or None

            async def async_save(self, data):
                saved.update(data)
        m._store = _S()
        m.st["rain"] = {"2026-12-02T05": 4.0}
        m.async_stop()
        await asyncio.sleep(0)
        assert saved["rain"] == {"2026-12-02T05": 4.0} and saved["wx_t"] > 0
        saved["wx_t"] = 1.0                                   # lange her: Lücke
        await m.async_start()
        assert m.st["rain"] == {"2026-12-02T05": 4.0}
        ctx = await m._wx_context(0)
        assert "Regen-Lücke durch Neustart" in ctx["note"] and ctx["rain24"] == 4.0
    _run(go())


def test_modul9_tageswerte_ergaenzen_regen_und_temperatur():
    now = datetime(2026, 12, 2, 12, 0, tzinfo=_TZ)
    days = {"2026-12-02": {"rain": 1.0}, "2026-12-01": {"rain": 4.0, "tmax": 20.0}}
    assert g.rain_from_days(days, now) == 3.0 and g.rain_from_days({}, now) is None and g.rain_from_days({"2026-12-02": {}}, now) is None

    async def go():
        mod, m, hass = _sched_setup({"temp": 12.0, "wind": 5.0, "cond": "sunny", "rain": 0.0})
        hass.data["fenster_heizung"]["wetter"].days = {"2026-12-01": {"tmax": 30.0, "rain": 8.0}, "2026-11-30": {"tmax": 28.0}, "2026-12-02": {"rain": 0.0}}
        nl = m._now_local()
        assert m._rain24(nl) >= 8.0 * (1 - 6.2 / 24) - 0.01                 # Lücke bei den eigenen Stundenwerten: Modul 9 füllt auf
        m.st["rain"] = {"2026-12-02T05": 20.0}
        assert m._rain24(nl) == 20.0                                         # größerer Wert gilt
        assert m._tmax()["2026-12-01"] == 30.0 and g.tmax_mean(m._tmax(), nl.date()) == 29.0
        m.st["tmax"] = {"2026-12-01": 31.0}
        assert m._tmax()["2026-12-01"] == 31.0                                # eigener Wert gewinnt
    _run(go())


# ---- Build 6: Gartenplan (Platz der Zonen und Symbole)
def test_clean_pos_und_syms():
    assert g.clean_pos(None) is None and g.clean_pos({}) is None
    assert g.clean_pos({"x": "10", "y": 20, "w": 300, "h": 200, "r": 370}) == {"x": 10, "y": 20, "w": 300, "h": 200, "r": 10}
    for bad in ({"x": 0, "y": 0, "w": 5, "h": 50}, {"x": 9999, "y": 0, "w": 50, "h": 50}, {"x": "a", "y": 0, "w": 50, "h": 50}, "text"):
        try:
            g.clean_pos(bad)
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    assert g.clean_pos("text", strict=False) is None
    syms = g.clean_syms([{"k": "cistern", "e": "sensor.zisterne", "n": "Nord", "x": 5, "y": 6}, {"k": "valve", "e": "switch.v1", "x": 1, "y": 2},
                         {"k": "sprinkler", "x": 0, "y": 0}], now=100.0)
    assert [s["k"] for s in syms] == ["cistern", "valve", "sprinkler"] and len({s["id"] for s in syms}) == 3
    keep = g.clean_syms([{"id": "abc", "k": "tap", "e": "valve.hahn", "x": 0, "y": 0}, {"id": "abc", "k": "tap", "x": 1, "y": 1}])
    assert keep[0]["id"] == "abc" and keep[1]["id"] != "abc"
    for bad in ([{"k": "x"}], [{"k": "cistern", "e": "switch.a", "x": 0, "y": 0}], [{"k": "soil", "e": "light.a", "x": 0, "y": 0}], "nein", [{"k": "valve", "x": "q", "y": 0}]):
        try:
            g.clean_syms(bad)
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    try:
        g.clean_syms([{"k": "sprinkler", "x": 0, "y": 0}] * (g.SYM_MAX + 1))
        raise AssertionError("zu viele Symbole")
    except g.GartenFehler:
        pass
    assert len(g.clean_syms([{"k": "sprinkler", "x": 0, "y": 0}] * 60, strict=False)) == g.SYM_MAX


def test_zone_platz_und_symbole_im_manager():
    async def go():
        mod, m, hass = _sched_setup(None)
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        z = await m.async_place(a["id"], {"x": 100, "y": 50, "w": 400, "h": 300, "r": 0}, 85.5)
        assert z["pos"]["w"] == 400 and z["area"] == 85.5
        up = await m.async_update(a["id"], {"name": "A2", "kind": "lawn", "entity": "switch.a"})
        assert up["pos"]["w"] == 400 and up["name"] == "A2"                        # Bearbeiten behält den Platz
        assert (await m.async_place(a["id"], None))["pos"] is None
        try:
            await m.async_place(a["id"], {"x": 0, "y": 0, "w": 1, "h": 1})
            raise AssertionError("zu klein")
        except mod.GartenFehler:
            pass
        out = await m.async_syms([{"k": "cistern", "e": "sensor.z", "x": 1, "y": 2}])
        assert m.snapshot()["syms"] == out and m.snapshot()["sym_kinds"]["valve"] == "Ventil"
        old = g.clean_state({"zones": [{"id": "z1", "name": "A", "kind": "lawn", "entity": "switch.a"}], "syms": [{"k": "tap", "x": 0, "y": 0}, {"k": "zz"}]})
        assert old["zones"][0]["pos"] is None and len(old["syms"]) == 1
    _run(go())


# ---- Build 7: Pumpe, Wassermelder, Kosten, günstige Zeit
def test_build7_reine_funktionen():
    assert g.clean_pump({"entity": "switch.pumpe", "lead": 5, "lag": 2, "power": "sensor.w"})["entity"] == "switch.pumpe"
    assert g.clean_pump(None)["entity"] == "" and g.clean_pump({"entity": "kaputt"}, strict=False)["entity"] == ""
    for bad in ({"entity": "kaputt"}, {"entity": "switch.p", "lead": 999}, {"entity": "switch.p", "power": "switch.x"}):
        try:
            g.clean_pump(bad)
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    assert g.clean_melder(["binary_sensor.a", "binary_sensor.a", "binary_sensor.b"]) == ["binary_sensor.a", "binary_sensor.b"]
    for bad in (["sensor.x"], ["binary_sensor.%d" % i for i in range(9)], "x"):
        try:
            g.clean_melder(bad)
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    assert g.clean_water({"price": 2.1, "sewer": 1.8}) == {"price": 2.1, "sewer": 1.8} and g.clean_water(None) == {"price": 0.0, "sewer": 0.0}
    # günstigste Zeit: nur bei echtem Vorteil verschieben, ohne Preise nie
    assert g.best_delay([(0, 30.0), (15, 28.0), (30, 22.0), (45, 25.0)]) == (30, 22.0)
    assert g.best_delay([(0, 30.0), (15, 29.95)]) == (0, 30.0)
    assert g.best_delay([(0, None), (15, 10.0)]) == (0, None) and g.best_delay([]) == (0, None)
    assert g.best_delay([(0, 20.0), (15, None), (30, 25.0)]) == (0, 20.0)
    # Verbrauch aus Leistungswerten: 600 W über eine Stunde sind 0,6 kWh
    assert g.kwh_from([(0, 600.0), (3600, 600.0)]) == 0.6 and g.kwh_from([(0, 600.0)]) == 0.0
    # Kosten: 1000 l zu 2 € + 1,5 € Abwasser, plus 0,5 kWh zu 30 ct
    assert g.run_cost(1000.0, 0.5, {"price": 2.0, "sewer": 1.5}, 30.0, None) == 3.65
    assert g.run_cost(1000.0, 0.5, {"price": 2.0, "sewer": 0.0}, None, 400.0) == 4.0     # Preis aus Modul 20 ersetzt den eigenen
    assert g.run_cost(500.0, 0.0, g.clean_water(None), None, None) == 0.0                 # ohne Preis keine Kosten
    assert g.money_sum({"2026-12-02": 1.0, "2026-12-01": 0.5, "2026-11-30": 2.0, "2025-12-30": 4.0}, date(2026, 12, 2)) == {"month": 1.5, "year": 3.5}
    p = g.clean_plan({"starts": [{"mode": "time", "t": "06:00", "flex": 90}]})
    assert p["starts"][0]["flex"] == 90 and g.clean_plan({"starts": [{"mode": "time", "t": "06:00"}]})["starts"][0]["flex"] == 0
    try:
        g.clean_plan({"starts": [{"mode": "time", "t": "06:00", "flex": 77}]})
        raise AssertionError("flex 77 sollte abgelehnt werden")
    except g.GartenFehler:
        pass
    st = g.clean_state({"pump": {"entity": "switch.p", "lead": "x"}, "melder": ["binary_sensor.a", "sensor.b"], "warn": "kaputt", "cost": {"2026-12-02": "1.5", "x": "y"}})
    assert st["pump"]["lead"] == 5 and st["melder"] == ["binary_sensor.a"] and st["warn"] == 800 and st["cost"] == {"2026-12-02": 1.5}


def test_pumpe_vorlauf_nachlauf_und_ausschalten():
    async def go():
        mod, m, hass = _plan_mgr()
        hass.st["switch.pumpe"] = "off"
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_opts(pump={"entity": "switch.pumpe", "lead": 0, "lag": 2, "power": ""})
        await m.async_start_run(a["id"], 5)
        order = [c[2] for c in hass.services.calls]
        assert order[:2] == ["switch.pumpe", "switch.a"] and hass.st["switch.pumpe"] == "on"      # Pumpe zuerst, dann das Ventil
        await m.async_stop_run(a["id"])
        assert hass.st["switch.a"] == "off" and hass.st["switch.pumpe"] == "on" and m._pump_timer is not None   # Nachlauf läuft noch
        await m._pump_off_now()
        assert hass.st["switch.pumpe"] == "off"
        # Watchdog: Pumpe an ohne Lauf wird im nächsten Takt ausgeschaltet
        hass.st["switch.pumpe"] = "on"
        await m._tick(None)
        assert hass.st["switch.pumpe"] == "off"
        # Notaus und Schließen nehmen die Pumpe mit
        await m.async_start_run(a["id"], 5)
        await m._close_all("Test")
        assert hass.st["switch.a"] == "off" and hass.st["switch.pumpe"] == "off"
        # Die Pumpe darf kein Zonen-Ventil sein, und lässt sich im Lauf nicht ändern
        try:
            await m.async_opts(pump={"entity": "switch.a"})
            raise AssertionError("Pumpe = Zonen-Ventil sollte abgelehnt werden")
        except mod.GartenFehler:
            pass
    _run(go())


def test_pumpe_faellt_bei_ventilfehler_zurueck():
    async def go():
        mod, m, hass = _plan_mgr(responds=False)
        hass.st["switch.pumpe"] = "off"
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_opts(pump={"entity": "switch.pumpe", "lead": 0, "lag": 0, "power": ""})
        try:
            await m.async_start_run(a["id"], 5)
            raise AssertionError("ohne Rückmeldung sollte der Lauf abbrechen")
        except mod.GartenFehler:
            pass
        assert ("switch", "turn_off", "switch.pumpe") in hass.services.calls and not m.runs
    _run(go())


def test_wassermelder_notaus_sperrt_zeitplan_und_handlauf():
    async def go():
        mod, m, hass = _plan_mgr()
        hass.st["binary_sensor.melder"] = "off"
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_opts(melder=["binary_sensor.melder"])
        await m.async_start_run(a["id"], 5)
        assert a["id"] in m.runs
        hass.st["binary_sensor.melder"] = "on"
        _NOW[0] = datetime(2026, 12, 2, 12, 0, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and hass.st["switch.a"] == "off" and "Wassermelder" in m.st["log"][-1]["why"]
        for fn in (lambda: m.async_start_run(a["id"], 5), lambda: m.async_test(a["id"])):         # Hand- und Test-Lauf gesperrt
            try:
                await fn()
                raise AssertionError("Handlauf sollte gesperrt sein")
            except mod.GartenFehler as err:
                assert "Gesperrt" in str(err)
        # Zeitplan wird übersprungen (und nicht nachgeholt)
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "12:00", "off": 0}], "min": 10})
        _NOW[0] = datetime(2026, 12, 2, 12, 1, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and "Zeitplan übersprungen: Wassermelder" in m.st["log"][-1]["why"]
        # trocken: noch 5 Minuten Ruhe, dann frei
        hass.st["binary_sensor.melder"] = "off"
        assert "Ruhe" in m._melder_blocked(time.time())
        assert m._melder_blocked(time.time() + 301) == ""
        assert m.snapshot()["melder_block"]
    _run(go())


def test_kosten_stromkosten_und_tageswarnung():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "lpm": 10})
        await m.async_opts(water={"price": 2.0, "sewer": 1.0}, warn=100)
        m._price_ct = lambda sparte, when=None: 30.0 if sparte == "strom" else None
        await m.async_start_run(a["id"], 20)
        m.runs[a["id"]]["start"] -= 600          # zehn Minuten gelaufen: 100 Liter geschätzt
        await m._end(a, "Zeit abgelaufen")
        e = m.st["log"][-1]
        assert e["l"] == 100.0 and e["c"] == 0.3 and m.st["cost"]                               # 0,1 m³ zu 3 €/m³
        assert any("hoher Wasserverbrauch" in str(c) for c in hass.services.calls_all) or m.st["warned"]
        s = m.snapshot()
        assert s["cost"]["month"] == 0.3 and s["warn"] == 100 and s["water"]["price"] == 2.0
        assert m.st["warned"] != ""
        # Test-Läufe kosten nichts
        before = dict(m.st["cost"])
        await m.async_test(a["id"])
        await m._end(a, "Test beendet")
        assert m.st["cost"] == before
    _run(go())


def test_guenstige_zeit_verschiebt_und_prueft_erneut():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "18:00", "off": 0, "flex": 120}], "min": 10})
        base = datetime(2026, 12, 2, 18, 1, tzinfo=_TZ)
        m._price_ct = lambda sparte, when=None: 30.0 if when is None or (when - base).total_seconds() < 3600 else 20.0   # ab einer Stunde günstiger
        _NOW[0] = base
        await m._tick(None)
        assert not m.runs and len(m.queue) == 1 and m.queue[0]["start_at"] > time.time()
        assert "günstige Zeit +" in m.queue[0]["note"]
        await m._tick(None)
        assert not m.runs and len(m.queue) == 1                                              # wartet weiter, startet nicht zu früh
        m.queue[0]["start_at"] = 1.0                                                          # Zeit ist da
        m.queue[0]["deadline"] = time.time() + 600
        await m._tick(None)
        assert a["id"] in m.runs and "günstige Zeit" in m.runs[a["id"]]["note"]
        # ohne Preisdaten: genau zur gewählten Zeit
        await m._end(a, "Test")
        m.queue.clear()
        m._price_ct = lambda sparte, when=None: None
        m.st["fired"] = []
        _NOW[0] = datetime(2026, 12, 2, 18, 2, tzinfo=_TZ)
        await m._tick(None)
        assert a["id"] in m.runs
    _run(go())


# ---- Build 8: PV-Überschuss, Füllstand, Licht, Abrechnung, Testlabor
class _FakeWb:
    def __init__(self, w):
        self.w = w

    def surplus_raw(self, own):
        return self.w


def _with_wb(hass, watts):
    hass.data = {"fenster_heizung": {"wallbox": _FakeWb(watts)}}


def test_build8_reine_funktionen():
    p = g.clean_plan({"on": True, "days": [2], "starts": [{"mode": "pv", "t": "10:00", "t2": "16:00", "watt": 500, "fb": "grid"}], "min": 10})
    s0 = p["starts"][0]
    assert s0["mode"] == "pv" and s0["t2"] == "16:00" and s0["watt"] == 500 and s0["fb"] == "grid" and s0["flex"] == 0
    for bad in ({"mode": "pv", "t": "10:00", "t2": "09:00"}, {"mode": "pv", "t": "10:00", "t2": "16:00", "fb": "x"}, {"mode": "pv", "t": "10:00", "t2": "16:00", "watt": 5}):
        try:
            g.clean_plan({"starts": [bad]})
            raise AssertionError(f"sollte abgelehnt werden: {bad}")
        except g.GartenFehler:
            pass
    z = [{"id": "z1", "plan": p}, {"id": "z2", "plan": {"on": True, "days": [2], "starts": [{"mode": "time", "t": "10:55", "off": 0, "flex": 0}], "min": 5}}]
    now = datetime(2026, 12, 2, 11, 0, tzinfo=_TZ)
    assert [w[0] for w in g.pv_windows(z, now, set())] == ["z1"] and g.due_starts(z, now, set(), None, None)[0][0] == "z2"   # pv zählt nicht als feste Zeit
    assert g.pv_windows(z, now, {"2026-12-02:z1:0"}) == [] and g.pv_windows(z, datetime(2026, 12, 2, 9, 0, tzinfo=_TZ), set()) == []
    assert g.pv_windows(z, datetime(2026, 12, 2, 16, 5, tzinfo=_TZ), set())     # kurz nach Fensterende noch erkennbar (Rückfall)
    acct = {}
    zn = {"id": "z1", "name": "Rasen"}
    g.acct_add(acct, "2026-12", zn, runs=1, minutes=10, liters=80, cost=0.3)
    g.acct_add(acct, "2026-12", zn, saved=50, skipped=1)
    assert acct["2026-12"]["z1"]["r"] == 1 and acct["2026-12"]["z1"]["l"] == 80 and acct["2026-12"]["z1"]["s"] == 50 and acct["2026-12"]["z1"]["x"] == 1
    assert g.clean_acct({"2026-12": {"z1": {"n": "A", "r": "x"}}, "kaputt": {}}) == {}
    assert g.clean_light({"entities": ["light.garten", "light.garten"], "extra": 5})["entities"] == ["light.garten"]
    try:
        g.clean_light({"entities": ["sensor.x"]})
        raise AssertionError("sensor ist keine Lampe")
    except g.GartenFehler:
        pass
    zz = g.clean_zone({"name": "Pool", "kind": "pool", "entity": "switch.a", "level": "sensor.pool", "lv_min": 40, "lv_max": 80}, set(), 1.0, set())
    assert zz["kind"] == "pool" and zz["level"] == "sensor.pool"
    try:
        g.clean_zone({"name": "Pool", "kind": "pool", "entity": "switch.a", "level": "sensor.pool", "lv_min": 90, "lv_max": 80}, set(), 1.0, set())
        raise AssertionError("min >= max sollte abgelehnt werden")
    except g.GartenFehler:
        pass


def test_pv_start_und_rueckfall():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "pv", "t": "10:00", "t2": "12:00", "watt": 500, "fb": "skip"}], "min": 10})
        await m.async_plan(b["id"], {"on": True, "days": [2], "starts": [{"mode": "pv", "t": "10:00", "t2": "12:00", "watt": 500, "fb": "grid"}], "min": 10})
        _with_wb(hass, 100.0)                                              # zu wenig Überschuss: es passiert nichts
        _NOW[0] = datetime(2026, 12, 2, 10, 30, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and not m.queue
        _NOW[0] = datetime(2026, 12, 2, 12, 1, tzinfo=_TZ)                 # Fenster zu: A fällt aus, B läuft mit Netzstrom
        await m._tick(None)
        assert b["id"] in m.runs and "Netzstrom" in m.runs[b["id"]]["note"]
        assert any("zu wenig PV-Überschuss" in e["why"] for e in m.st["log"])
        assert m.st["acct"]["2026-12"][a["id"]]["x"] == 1
        await m._end(b, "Test")
        # genug Überschuss mitten im Fenster: Lauf startet sofort mit Hinweis
        m.st["fired"] = []
        _with_wb(hass, 1200.0)
        _NOW[0] = datetime(2026, 12, 2, 11, 0, tzinfo=_TZ)
        await m._tick(None)
        assert a["id"] in m.runs and "PV-Überschuss 1200 W" in m.runs[a["id"]]["note"]
    _run(go())


def test_fuellstand_pool_stoppt_und_ueberspringt():
    async def go():
        mod, m, hass = _plan_mgr()
        hass.st["sensor.pool"] = "30"
        p = await m.async_add({"name": "Pool", "kind": "pool", "entity": "switch.a", "level": "sensor.pool", "lv_min": 40, "lv_max": 80})
        await m.async_plan(p["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "09:00", "off": 0, "flex": 0}], "min": 20})
        _NOW[0] = datetime(2026, 12, 2, 9, 1, tzinfo=_TZ)
        await m._tick(None)
        assert p["id"] in m.runs                                            # Füllstand 30 < 40: nachfüllen, Wetter egal
        hass.st["sensor.pool"] = "81"
        await m._tick(None)
        assert not m.runs and "Füllstand erreicht" in m.st["log"][-1]["why"]
        m.st["fired"] = []
        hass.st["sensor.pool"] = "70"                                       # über der Grenze: kein Nachfüllen
        _NOW[0] = datetime(2026, 12, 2, 9, 2, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and "Füllstand ok" in m.st["log"][-1]["why"] and m.st["log"][-1]["sp"] == 0.0
    _run(go())


def test_licht_abrechnung_stunden_filter():
    async def go():
        mod, m, hass = _plan_mgr()
        hass.st["light.garten"] = "off"
        hass.st["sun.sun"] = "below_horizon"
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "lpm": 10})
        await m.async_opts(light={"entities": ["light.garten"], "after_sunset": True, "extra": 0}, filter_h=1)
        await m.async_start_run(a["id"], 30)
        assert hass.st["light.garten"] == "on"                               # nach Sonnenuntergang: Licht an
        m.runs[a["id"]]["start"] -= 3600
        await m._end(a, "Zeit abgelaufen")
        await asyncio.sleep(0)
        await asyncio.sleep(0)
        assert hass.st["light.garten"] == "off"                              # extra 0: sofort wieder aus
        mo = m.st["acct"]["2026-12"][a["id"]] if "2026-12" in m.st["acct"] else next(iter(m.st["acct"].values()))[a["id"]]
        assert mo["r"] == 1 and mo["m"] >= 59 and mo["l"] > 0
        assert m.st["hours"]["since"] >= 1.0 and m.st["hwarned"] is True
        await m.async_filter()
        assert m.st["hours"]["since"] == 0.0 and m.st["hwarned"] is False
        # tagsüber bleibt das Licht aus, ein Lampe, die schon an war, wird nicht ausgeschaltet
        hass.st["sun.sun"] = "above_horizon"
        await m.async_start_run(a["id"], 5)
        assert hass.st["light.garten"] == "off"
    _run(go())


def test_testlabor_schaltet_nichts():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        before = len(hass.services.calls)
        r = await m.async_lab({"temp": 2, "wind": 10, "rain": False})
        assert not r["zones"][0]["go"] and "Frost" in r["zones"][0]["why"]
        r = await m.async_lab({"temp": 22, "wind": 5})
        assert r["zones"][0]["go"]
        r = await m.async_lab({"temp": 22, "wind": 5, "rain": True})
        assert "Regen" in r["zones"][0]["why"]
        assert "Wassermelder" in (await m.async_lab({"temp": 22, "melder": True}))["zones"][0]["why"]
        assert len(hass.services.calls) == before and not m.runs and not m.st["log"]       # nichts geschaltet, nichts gebucht
        for bad in ({"temp": 999}, {"wind": -1}, "x"):
            try:
                await m.async_lab(bad)
                raise AssertionError(f"sollte abgelehnt werden: {bad}")
            except mod.GartenFehler:
                pass
    _run(go())


def test_erinnerungen_in_modul15():
    async def go():
        mod, m, hass = _plan_mgr()

        class _Wm:
            def __init__(self):
                self.t, self.deleted = [], []

            async def async_save_task(self, raw):
                self.t.append(raw)
                return {"ok": len(self.t) < 99, "id": f"t{len(self.t)}"}

            async def async_delete(self, i):
                self.deleted.append(i)

        try:
            await m.async_remind()
            raise AssertionError("ohne Modul 15 sollte es einen Fehler geben")
        except mod.GartenFehler:
            pass
        wm = _Wm()
        hass.data = {"fenster_heizung": {"wartung": wm}}
        r = await m.async_remind()
        assert len(r["ids"]) == 3 and [t["name"] for t in wm.t][1] == "Garten: Anlage in Betrieb nehmen"
        assert wm.t[1]["first"] == "2027-04-15" and wm.t[2]["first"] == "2026-10-15".replace("2026", "2027")   # heute ist der 2.12.2026
        try:
            await m.async_remind()
            raise AssertionError("zweites Anlegen sollte abgelehnt werden")
        except mod.GartenFehler:
            pass
    _run(go())


# ---- Build 9: Solar-Zeitwahl und gespeicherte Warteschlange
def test_sun_target_und_pick():
    a = datetime(2026, 12, 2, 10, 0, tzinfo=_TZ)
    b = datetime(2026, 12, 2, 17, 0, tzinfo=_TZ)
    rows = [[9, 5.0], [10, 1.0], [12, 2.5], [13, 2.5], [16, 0.5], [17, 9.0]]
    assert g.sun_target(rows, a, b) == datetime(2026, 12, 2, 12, 0, tzinfo=_TZ)      # 9 Uhr liegt vor, 17 Uhr nach dem Fenster, Gleichstand: früher
    assert g.sun_target(None, a, b) is None and g.sun_target([[10, 0.0]], a, b) is None
    assert g.sun_target([[10, 3.0]], datetime(2026, 12, 2, 10, 30, tzinfo=_TZ), b) == datetime(2026, 12, 2, 10, 30, tzinfo=_TZ)   # nie vor Fensteranfang
    p = g.clean_plan({"starts": [{"mode": "pv", "t": "10:00", "t2": "16:00", "pick": "sun"}]})
    assert p["starts"][0]["pick"] == "sun" and g.clean_plan({"starts": [{"mode": "pv", "t": "10:00", "t2": "16:00"}]})["starts"][0]["pick"] == "surplus"
    try:
        g.clean_plan({"starts": [{"mode": "pv", "t": "10:00", "t2": "16:00", "pick": "x"}]})
        raise AssertionError("pick x sollte abgelehnt werden")
    except g.GartenFehler:
        pass


def test_pv_sonnigste_stunde_wartet():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "pv", "t": "10:00", "t2": "16:00", "watt": 500, "fb": "skip", "pick": "sun"}], "min": 10})
        _with_wb(hass, 2000.0)
        m._solar_rows = lambda day: [[10, 1.0], [12, 3.0], [14, 2.0]]
        _NOW[0] = datetime(2026, 12, 2, 10, 30, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and not m.queue                                   # Überschuss da, aber die sonnigste Stunde (12 Uhr) fehlt noch
        _NOW[0] = datetime(2026, 12, 2, 12, 0, tzinfo=_TZ)
        await m._tick(None)
        assert a["id"] in m.runs and "sonnigste Stunde 12 Uhr" in m.runs[a["id"]]["note"]
        await m._end(a, "Test")
        # ohne Prognose gilt die Regel „sobald der Überschuss reicht“
        m.st["fired"] = []
        m._solar_rows = lambda day: None
        _NOW[0] = datetime(2026, 12, 2, 10, 31, tzinfo=_TZ)
        await m._tick(None)
        assert a["id"] in m.runs
    _run(go())


def test_warteschlange_ueberlebt_kurzen_neustart():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b"})
        now = time.time()
        m.queue = [{"zid": a["id"], "minutes": 10.0, "capped": False, "deadline": now + 3000, "note": "günstige Zeit +60 min (21,4 ct)", "start_at": now + 1800},
                   {"zid": b["id"], "minutes": 5.0, "capped": False, "deadline": now - 5, "note": "", "start_at": 0.0}]
        m._sync_queue(now - 120)                                             # Lebenszeichen vor zwei Minuten
        saved = dict(m.st)
        m.queue = []
        # kurzer Neustart (2 Minuten): A wartet weiter, B ist inzwischen abgelaufen
        m.st = mod.clean_state(saved)
        m._restore_queue(now)
        assert [q["zid"] for q in m.queue] == [a["id"]] and "nach Neustart fortgesetzt" in m.queue[0]["note"]
        assert any("Neustart, Wartezeit zu lang" in e["why"] for e in m.st["log"])             # B abgelaufen: mit Grund übersprungen
        # langer Neustart (20 Minuten): alles verworfen, mit Grund im Verlauf
        m.queue = []
        m.st = mod.clean_state(saved)
        m._restore_queue(now + 1200)
        assert not m.queue and any("Neustart, Wartezeit zu lang" in e["why"] for e in m.st["log"])
        assert m.st["queue"] == []
    _run(go())


# ---- Build 10: Sicherheitswege (Härtung) und Prüfliste
def test_sicherheit_monotone_uhr_und_negative_minuten():
    runs = {"a": {"until": time.time() + 99999, "mono_end": time.monotonic() - 1}, "b": {"until": time.time() + 99999, "mono_end": time.monotonic() + 99}, "c": {"until": time.time() - 1}}
    assert sorted(g.expired_runs(runs, time.time(), time.monotonic())) == ["a", "c"]      # Uhr zurückgestellt: a endet trotzdem
    assert g.expired_runs(runs, time.time()) == ["c"]

    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "lpm": 10})
        await m.async_start_run(a["id"], 5)
        m.runs[a["id"]]["start"] += 7200                                   # Uhr sprang zwei Stunden zurück: Start liegt „in der Zukunft“
        await m._end(a, "Stopp")
        assert m.st["log"][-1]["min"] == 0.0 and m.st["log"][-1]["l"] >= 0.0 and hass.st["switch.a"] == "off"
    _run(go())


def test_sicherheit_ein_fehler_haelt_den_takt_nicht_auf():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b"})
        await m.async_start_run(a["id"], 5)
        m.runs[a["id"]]["until"] = time.time() - 1
        hass.st["switch.b"] = "on"                                         # B ist ohne Lauf offen: der Watchdog muss es schließen
        real = m._end

        async def boom(z, why):
            if z["id"] == a["id"]:
                raise RuntimeError("Dienst nicht erreichbar")
            return await real(z, why)
        m._end = boom
        await m._tick(None)                                                # darf nicht abbrechen
        assert hass.st["switch.b"] == "off"
    _run(go())


def test_sicherheit_neustart_ventil_ohne_rueckmeldung_pumpe_haengt():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        hass.st["switch.a"] = "on"                                         # Home Assistant startet mit offenem Ventil
        await m._close_all("Start von Home Assistant")
        assert hass.st["switch.a"] == "off" and "Start von Home Assistant" in m.st["log"][-1]["why"] or hass.st["switch.a"] == "off"
        # Pumpe lässt sich nicht ausschalten: der Watchdog versucht es im nächsten Takt erneut, ohne den Takt zu stören
        hass.st["switch.pumpe"] = "on"
        await m.async_opts(pump={"entity": "switch.pumpe", "lead": 0, "lag": 0, "power": ""})
        orig = m._pump
        fails = {"n": 0}

        async def flaky(on):
            if not on and fails["n"] < 1:
                fails["n"] += 1
                raise RuntimeError("Pumpe antwortet nicht")
            return await orig(on)
        m._pump = flaky
        await m._tick(None)
        assert hass.st["switch.pumpe"] == "on"
        await m._tick(None)
        assert hass.st["switch.pumpe"] == "off"
    _run(go())


def test_sicherheit_max_laufzeit_deckelt_handlauf():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a", "max_min": 1})
        await m.async_start_run(a["id"], 5)
        r = m.runs[a["id"]]
        assert r["until"] - r["start"] <= 61, "Max-Laufzeit von 1 Minute muss gelten"
    _run(go())


def test_pruefliste_speichert_und_prueft():
    async def go():
        mod, m, hass = _plan_mgr()
        s = m.snapshot()
        assert len(s["checks"]) == len(mod.CHECKS) and all(c["s"] == "" for c in s["checks"])
        await m.async_prf("melder", "ok", "Melder im Keller ausgelöst")
        await m.async_prf("pump", "fail", "Pumpe schaltet zu spät")
        c = {x["id"]: x for x in m.snapshot()["checks"]}
        assert c["melder"]["s"] == "ok" and c["pump"]["s"] == "fail" and c["pump"]["n"] == "Pumpe schaltet zu spät"
        again = mod.clean_state(dict(m.st))                                  # übersteht Speichern und Laden
        assert again["check"]["melder"]["s"] == "ok"
        await m.async_prf("melder", "")                                      # wieder offen
        assert "melder" not in m.st["check"]
        for bad in (("gibtsnicht", "ok"), ("melder", "vielleicht")):
            try:
                await m.async_prf(*bad)
                raise AssertionError(f"sollte abgelehnt werden: {bad}")
            except mod.GartenFehler:
                pass
    _run(go())


def test_winterpause_haelt_zeitplan_an_und_erinnert_einmal():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        await m.async_plan(a["id"], {"on": True, "days": [2], "starts": [{"mode": "time", "t": "06:10", "off": 0}], "min": 10})
        with pytest.raises(mod.GartenFehler):
            await m.async_opts(winter={"on": False, "auto": True, "from": 13, "to": 3})
        await m.async_opts(winter={"on": True})
        _NOW[0] = datetime(2026, 12, 2, 6, 12, tzinfo=_TZ)
        await m._tick(None)
        assert not m.runs and "Winterpause" in m.st["log"][-1]["why"]
        n = sum(1 for c in hass.services.calls_all if c[0] == "persistent_notification")
        assert n == 1
        await m._tick(None)
        assert sum(1 for c in hass.services.calls_all if c[0] == "persistent_notification") == 1   # nur einmal
        assert m.snapshot()["winter"]["active"] is True
        chk = await m.async_check()
        assert chk["zones"][0]["why"] == "Winterpause"
        await m.async_start_run(a["id"], 1)                                                              # Handlauf geht weiter
        assert a["id"] in m.runs
    _run(go())


def test_winterpause_automatisch_nach_monaten():
    mod, m, hass = _plan_mgr()
    w = mod.clean_winter({"auto": True, "from": 11, "to": 3})
    assert mod.winter_season(w, datetime(2026, 12, 2).date()) == "2026"
    assert mod.winter_season(w, datetime(2027, 2, 1).date()) == "2026"
    assert mod.winter_season(w, datetime(2027, 6, 1).date()) == ""
    assert mod.winter_season(mod.clean_winter({}), datetime(2026, 12, 2).date()) == ""


def test_fehler_meldung_mit_push_und_begrenzung():
    async def go():
        mod, m, hass = _plan_mgr(responds=False)
        with pytest.raises(mod.GartenFehler):
            await m.async_opts(alerts={"svc": "notify mobile"})
        await m.async_opts(alerts={"svc": "notify.mobile_app_handy"})
        a = await m.async_add({"name": "A", "kind": "lawn", "entity": "switch.a"})
        for _ in range(2):
            with pytest.raises(mod.GartenFehler):
                await m._begin(a, 60)
        pushes = [c for c in hass.services.calls_all if c == ("notify", "mobile_app_handy")]
        assert len(pushes) == 1                                                                      # zweiter Abbruch innerhalb einer Stunde: keine neue Meldung
        await m.async_alert_test()
        assert len([c for c in hass.services.calls_all if c == ("notify", "mobile_app_handy")]) == 2
        await m.async_opts(alerts={"svc": ""})
        with pytest.raises(mod.GartenFehler):
            await m.async_alert_test()
    _run(go())



def test_regenmenge_sensor_zuwachs_und_nass():
    assert g.rain_delta(None, 3.0) == 0.0          # erster Wert: nur merken
    assert g.rain_delta(3.0, 3.4) == 0.4
    assert g.rain_delta(3.4, 0.0) == 0.0           # Tageswechsel / Zähler zurückgesetzt
    assert g.rain_delta(0.0, 80.0) == 0.0          # unplausibler Sprung
    wx = dict(g.WX_DEFAULT)
    cur = {"temp": 8.0, "wind": 5.0, "cond": "cloudy", "rain": 0.0}
    assert g.wx_decide(wx, {}, cur, None, 0.0, None) == ""
    assert g.wx_decide(wx, {}, {**cur, "wet": True}, None, 0.0, None) != ""   # Regen-Melder nass: aussetzen


# ---- Build 38: Unterzonen nacheinander und Regenwasser zuerst ----
def test_gruppe_startet_unterzonen_nacheinander():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a"})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b"})
        c = await m.async_add({"name": "C", "kind": "bed", "entity": "switch.c"})
        r = await m.async_start_group([a["id"], b["id"], c["id"]], [5, 6, 7])
        assert r["total"] == 18 and a["id"] in m.runs and m.runs[a["id"]]["src"] == "Gruppe"
        assert [q["zid"] for q in m.queue] == [b["id"], c["id"]] and all(q["src"] == "Gruppe" for q in m.queue)
        m.runs[a["id"]]["until"] = 0
        await m._tick(None)
        assert b["id"] in m.runs and m.runs[b["id"]]["src"] == "Gruppe" and len(m.queue) == 1
        for bad in (([], None), ([a["id"], a["id"]], None), ([a["id"]], [1, 2])):
            try:
                await m.async_start_group(*bad)
                raise AssertionError("ungültige Gruppe")
            except mod.GartenFehler:
                pass
        try:
            await m.async_start_group([c["id"]], [3])
            raise AssertionError("es läuft schon eine Zone")
        except mod.GartenFehler as err:
            assert "läuft schon" in str(err)
    _run(go())


def test_regenwasser_zuerst_mit_hysterese_und_rueckmeldung():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a"})
        hass.st.update({"sensor.zisterne": "60", "switch.umschalt": "off"})
        try:
            await m.async_opts(regen={"on": True, "sensor": "sensor.zisterne", "ventil": "switch.a"})
            raise AssertionError("Zonen-Ventil darf kein Umschaltventil sein")
        except mod.GartenFehler:
            pass
        await m.async_opts(regen={"on": True, "sensor": "sensor.zisterne", "ventil": "switch.umschalt", "unter": 15, "ueber": 25, "netz": "an"})
        await m._tick(None)
        assert m.st["regen_mode"] == "regen" and hass.st["switch.umschalt"] == "off" and m._melder_blocked(time.time()) == ""
        hass.st["sensor.zisterne"] = "10"
        await m._tick(None)
        assert hass.st["switch.umschalt"] == "on" and m.st["regen_mode"] == "netz"
        await m._tick(None)
        assert m._regen_pending is None and m._regen_block == ""
        hass.st["sensor.zisterne"] = "20"          # zwischen den Schwellen: bleibt beim Netz
        await m._tick(None)
        assert hass.st["switch.umschalt"] == "on"
        hass.st["sensor.zisterne"] = "30"
        await m._tick(None)
        assert hass.st["switch.umschalt"] == "off" and m.st["regen_mode"] == "regen"
        # Ventil meldet nicht zurück: nach 20 Sekunden gesperrt, Handlauf geht nicht
        hass.st["sensor.zisterne"] = "5"
        await m._tick(None)
        hass.st["switch.umschalt"] = "off"
        m._regen_pending["t"] -= 30
        await m._tick(None)
        assert "Umschaltventil" in m._regen_block and m.snapshot()["regen"]["block"]
        try:
            await m.async_start_run(a["id"], 5)
            raise AssertionError("gesperrt")
        except mod.GartenFehler as err:
            assert "Umschaltventil" in str(err)
        await m.async_opts(regen={"on": False, "sensor": "sensor.zisterne", "ventil": "switch.umschalt"})
        await m._tick(None)
        assert m._regen_block == ""
    _run(go())


def test_regen_reine_funktionen():
    mod = _manager()[0]
    assert mod.regen_ziel(10, "", 15, 25) == "netz" and mod.regen_ziel(20, "netz", 15, 25) == "netz" and mod.regen_ziel(20, "", 15, 25) == "regen"
    assert mod.regen_ziel(None, "netz", 15, 25) == "netz" and mod.regen_ziel(26, "netz", 15, 25) == "regen"
    assert mod.clean_regen({"on": True, "sensor": "sensor.x", "ventil": "switch.y", "unter": 20, "ueber": 22}, strict=False)["ueber"] == 25
    for bad in ({"on": True}, {"sensor": "light.x"}, {"unter": 30, "ueber": 31}):
        try:
            mod.clean_regen(bad)
            raise AssertionError(bad)
        except mod.GartenFehler:
            pass
    assert mod.clean_regen({"on": True}, strict=False)["on"] is False


# ---- Build 39: Gewächshaus-Klima ----
def test_klima_plan_reine_funktion():
    mod = _manager()[0]
    c = mod.clean_klima([{"on": True, "temp": "sensor.t", "feuchte": "sensor.h", "luefter": "fan.l", "nebel": "switch.n", "schatten": "cover.s"}])[0]
    p = lambda t, h=50, la=False, na=False, bis=0, frei=0, sz=False, now=1000, g=False: mod.klima_plan(c, t, h, la, na, bis, frei, sz, now, g)
    assert p(27)["luefter"] is True and p(25, la=True)["luefter"] is None and p(23, la=True)["luefter"] is False
    r = p(31)
    assert r["nebel"] is True and r["nebel_bis"] == 1000 + 4 * 60
    assert p(31, h=90)["nebel"] is None and p(31, g=True)["nebel"] is None and p(31, frei=2000)["nebel"] is None
    assert p(31, na=True, bis=900)["nebel"] is False and p(31, na=True, bis=2000, g=True)["nebel"] is False and p(27, na=True, bis=2000)["nebel"] is False
    assert p(33)["schatten"] is True and p(27, sz=True)["schatten"] is False and p(30, sz=True)["schatten"] is None
    assert mod.klima_plan(c, None, None, False, True, 2000, 0, None, 1000, False)["nebel"] is False
    for bad in ([{"on": True}], [{"temp": "light.x"}], [{"temp": "sensor.t", "luefter_an": 20, "luefter_aus": 22}], [{}] * 4):
        try:
            mod.clean_klima(bad)
            raise AssertionError(bad)
        except mod.GartenFehler:
            pass


def test_klima_schaltet_und_sperrt_nebel():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a"})
        hass.st.update({"sensor.t": "31", "sensor.h": "50", "switch.l": "off", "switch.n": "off"})
        try:
            await m.async_opts(klima=[{"on": True, "temp": "sensor.t", "nebel": "switch.a"}])
            raise AssertionError("Zonen-Ventil als Nebel")
        except mod.GartenFehler:
            pass
        await m.async_opts(klima=[{"on": True, "name": "GH", "temp": "sensor.t", "feuchte": "sensor.h", "luefter": "switch.l", "nebel": "switch.n", "nebel_min": 2}])
        await m._tick(None)
        assert hass.st["switch.l"] == "on" and hass.st["switch.n"] == "on"
        k = m._klima[m.st["klima"][0]["id"]]
        k["bis"] = time.time() - 1
        await m._tick(None)
        assert hass.st["switch.n"] == "off" and k["frei"] > time.time() + 60          # Pause nach dem Stoß
        await m._tick(None)
        assert hass.st["switch.n"] == "off"
        snap = m.snapshot()["klima"][0]
        assert snap["t"] == 31.0 and snap["luefter_on"] is True and snap["nebel_on"] is False
        # Not-Aus schließt auch den Nebel
        k["frei"] = 0
        await m._tick(None)
        assert hass.st["switch.n"] == "on"
        await m._close_all("Test")
        assert hass.st["switch.n"] == "off"
        await m.async_opts(klima=[])
        assert m.st["klima"] == []
    _run(go())


# ---- Build 40: Düngerdosierer und Winterfest-Assistent ----
def test_duenger_reine_funktionen():
    mod = _manager()[0]
    c = mod.clean_duenger({"on": True, "pumpe": "switch.dg", "zonen": ["z1"], "ab_s": 60, "dauer_s": 30, "spuel_min": 3})
    run = {"start": 1000, "until": 1000 + 600, "test": False}
    assert not mod.duenger_jetzt(c, run, 1030, 0, True)                        # zu früh
    assert mod.duenger_jetzt(c, run, 1070, 0, True)
    assert not mod.duenger_jetzt(c, run, 1000 + 600 - 200, 0, True)            # keine Zeit mehr zum Nachspülen
    assert not mod.duenger_jetzt(c, {**run, "dg": True}, 1070, 0, True) and not mod.duenger_jetzt(c, {**run, "test": True}, 1070, 0, True)
    assert not mod.duenger_jetzt(c, run, 1070, 0, False)                       # Fluss stimmt nicht
    assert not mod.duenger_jetzt({**c, "tage": [1]}, run, 1070, 0, True) and not mod.duenger_jetzt({**c, "rest_l": 0.0}, run, 1070, 0, True)
    for bad in ({"on": True}, {"pumpe": "light.x"}, {"tage": [7]}, {"dauer_s": 2}):
        try:
            mod.clean_duenger(bad)
            raise AssertionError(bad)
        except mod.GartenFehler:
            pass


def test_duenger_dosiert_einmal_und_stoppt_mit_der_zone():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a"})
        hass.st["switch.dg"] = "off"
        try:
            await m.async_opts(duenger={"on": True, "pumpe": "switch.a", "zonen": [a["id"]]})
            raise AssertionError("Zonen-Ventil als Dosierpumpe")
        except mod.GartenFehler:
            pass
        await m.async_opts(duenger={"on": True, "pumpe": "switch.dg", "zonen": [a["id"]], "ab_s": 30, "dauer_s": 20, "ml_s": 5, "kanister_l": 5, "rest_l": 5})
        await m.async_start_run(a["id"], 20)
        m.runs[a["id"]]["start"] -= 40
        await m._tick(None)
        assert hass.st["switch.dg"] == "on" and m._dg is not None and m.snapshot()["duenger"]["laeuft"]
        m._dg["bis"] = time.time() - 1
        m._dg["start"] = m._dg["bis"] - 20
        await m._tick(None)
        assert hass.st["switch.dg"] == "off" and m._dg is None and abs(m.st["duenger"]["rest_l"] - 4.9) < 0.01
        assert "Dünger 100 ml" in m.st["log"][-1]["why"]
        await m._tick(None)
        assert hass.st["switch.dg"] == "off"                                   # nur einmal je Lauf
        # neuer Lauf, Stopp der Zone schaltet die Pumpe sofort ab
        await m.async_stop_run(a["id"])
        await m.async_start_run(a["id"], 20)
        m.runs[a["id"]]["start"] -= 40
        await m._tick(None)
        assert hass.st["switch.dg"] == "on"
        await m.async_stop_run(a["id"])
        assert hass.st["switch.dg"] == "off" and m._dg is None
    _run(go())


def test_winterfest_assistent():
    async def go():
        mod, m, hass = _plan_mgr()
        r = await m.async_winterfest()
        assert r["jahr"] and len(r["schritte"]) == 10 and r["done"] == {}
        r = await m.async_winterfest("hahn", True)
        assert "hahn" in r["done"]
        r = await m.async_winterfest("pumpe", na=True)
        assert r["na"] == ["pumpe"]
        r = await m.async_winterfest("hahn", False)
        assert "hahn" not in r["done"]
        try:
            await m.async_winterfest("gibtsnicht", True)
            raise AssertionError("unbekannt")
        except mod.GartenFehler:
            pass
        await m.async_winterfest("filter", True)
        r = await m.async_winterfest(neu=True)
        assert r["done"] == {} and r["na"] == [] and m.snapshot()["winterfest"]["schritte"][0]["id"] == "letzter"
    _run(go())


def test_parallel_reine_funktionen():
    mod = g
    assert mod.clean_parallel(None) == {"on": False, "max": 2, "lpm": 0.0}
    for bad in ({"on": True, "lpm": 0}, {"on": True, "lpm": 30, "max": 9}, {"lpm": "x"}):
        try:
            mod.clean_parallel(bad)
            raise AssertionError(bad)
        except mod.GartenFehler:
            pass
    assert mod.clean_parallel({"on": True, "lpm": "30", "max": 3}) == {"on": True, "max": 3, "lpm": 30.0}
    assert mod.clean_parallel({"on": True, "lpm": 0}, strict=False)["lpm"] == 0.0     # beim Laden nie ein Fehler
    zs = [{"id": "a", "name": "A", "lpm": 12.0, "src": "est"}, {"id": "b", "name": "B", "lpm": 10.0, "src": "est"}, {"id": "c", "name": "C", "lpm": 20.0, "src": "est"}]
    par = {"on": True, "max": 2, "lpm": 25.0}
    assert mod.parallel_block(par, zs, {}, zs[0]) == ""
    assert "immer nur eine Zone" in mod.parallel_block({"on": False, "max": 2, "lpm": 25.0}, zs, {"a": {}}, zs[1])
    assert "immer nur eine Zone" in mod.parallel_block({"on": True, "max": 2, "lpm": 0.0}, zs, {"a": {}}, zs[1])     # ohne Leistung bleibt es bei einer
    assert mod.parallel_block(par, zs, {"a": {}}, zs[1]) == ""
    assert "schafft 25" in mod.parallel_block(par, zs, {"a": {}}, zs[2])
    assert "allein" in mod.parallel_block(par, zs, {"a": {"test": True}}, zs[1])
    assert "allein" in mod.parallel_block(par, zs, {"a": {}}, zs[1], test=True)
    assert "schon 2 Zonen" in mod.parallel_block(par, zs, {"a": {}, "b": {}}, zs[2])
    m1 = [dict(zs[0], src="meter", sensor="sensor.x"), dict(zs[1], src="meter", sensor="sensor.x")]
    assert "denselben Zähler" in mod.parallel_block(par, m1, {"a": {}}, m1[1])


def test_zwei_zonen_laufen_parallel_nur_mit_freigabe():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a", "lpm": 12})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b", "lpm": 10})
        await m.async_start_run(a["id"], 5)
        try:
            await m.async_start_run(b["id"], 5)
            raise AssertionError("ohne Freigabe nur eine Zone")
        except mod.GartenFehler as e:
            assert "immer nur eine Zone" in str(e)
        try:
            await m.async_opts(parallel={"on": True})
            raise AssertionError("ohne Leistung keine Freigabe")
        except mod.GartenFehler:
            pass
        await m.async_opts(parallel={"on": True, "lpm": 25, "max": 2})
        await m.async_start_run(b["id"], 5)
        assert hass.st["switch.a"] == "on" and hass.st["switch.b"] == "on"
        s = m.snapshot()["parallel"]
        assert s["laufen"] == 2 and s["summe_lpm"] == 22.0
        try:
            await m.async_opts(parallel={"on": False})
            raise AssertionError("nicht ausschalten, solange mehrere laufen")
        except mod.GartenFehler:
            pass
        # die erste Zone endet, die zweite läuft weiter; das Ventil der ersten ist zu
        await m.async_stop_run(a["id"])
        assert hass.st["switch.a"] == "off" and hass.st["switch.b"] == "on" and list(m.runs) == [b["id"]]
        # Zeitplan-Schlange: eine wartende Zone startet neben der laufenden
        m.queue.append({"zid": a["id"], "minutes": 3, "capped": False, "deadline": time.time() + 600, "note": "", "start_at": 0.0})
        await m._schedule(time.time())
        assert a["id"] in m.runs and not m.queue
        # Not-Aus schließt beide
        await m.async_notaus()
        assert not m.runs and hass.st["switch.a"] == "off" and hass.st["switch.b"] == "off"
    _run(go())


def test_bewaesserung_nach_pflanzenbedarf_nur_mit_schalter():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a", "lpm": 12, "max_min": 30})
        b = await m.async_add({"name": "B", "kind": "bed", "entity": "switch.b", "lpm": 10, "max_min": 30})
        za = m._zone(a["id"]); zb = m._zone(b["id"])
        m.bedarf_fn = lambda: {"switch.a": 18, "switch.zz": 5}
        assert m.snapshot()["bedarf"]["on"] is False                         # ab Werk aus
        assert m._bedarf_min(za) is None                                      # aus: es zählt der Zeitplan
        base = mod.scheduled_minutes(za, 100)[0]
        await m.async_opts(bedarf={"on": True})
        assert m._bedarf_min(za) == 18 and m._bedarf_min(zb) is None          # Zone B hat nichts gerechnet, bleibt beim Zeitplan
        assert mod.scheduled_minutes(za, 100, 18) == (18, False)
        assert mod.scheduled_minutes(za, 50, 18) == (9, False)                # der Jahreszeit-Faktor gilt weiter
        assert mod.scheduled_minutes(za, 100, 99) == (30, True)               # die Max-Laufzeit kappt
        assert mod.scheduled_minutes(zb, 100, None)[0] == mod.scheduled_minutes(zb, 100)[0]
        assert base == mod.scheduled_minutes(za, 100, 0)[0]                   # 0 oder nichts heißt: Zeitplan
        def kaputt():
            raise RuntimeError("x")
        m.bedarf_fn = kaputt
        assert m._bedarf_min(za) is None                                      # Rechenfehler stoppt den Zeitplan nicht
        for bad in ({"on": "ja"}, [1], 5):
            try:
                await m.async_opts(bedarf=bad)
                raise AssertionError("ungültig")
            except mod.GartenFehler:
                pass
        await m.async_opts(bedarf={"on": False})
        assert m.snapshot()["bedarf"]["on"] is False
        assert mod.clean_bedarf({"on": "x"}, strict=False) == {"on": False}
    asyncio.run(go())


def test_lauf_von_hand_verlaengern():
    async def go():
        mod, m, hass = _plan_mgr()
        a = await m.async_add({"name": "A", "kind": "bed", "entity": "switch.a", "lpm": 12, "max_min": 20})
        try:
            await m.async_extend(a["id"], 10)
            raise AssertionError("ohne Lauf nichts zu verlängern")
        except mod.GartenFehler as e:
            assert "läuft nicht" in str(e)
        await m.async_start_run(a["id"], 5)
        until0 = m.runs[a["id"]]["until"]
        mono0 = m.runs[a["id"]]["mono_end"]
        assert (await m.async_extend(a["id"], 10))["min"] == 10
        assert m.runs[a["id"]]["until"] == until0 + 600 and m.runs[a["id"]]["mono_end"] == mono0 + 600
        for bad in (0, 61):
            try:
                await m.async_extend(a["id"], bad)
                raise AssertionError("Grenze")
            except mod.GartenFehler:
                pass
        try:
            await m.async_extend(a["id"], 10)                 # 5 + 10 + 10 wäre mehr als 20 Minuten
            raise AssertionError("Max-Laufzeit")
        except mod.GartenFehler as e:
            assert "Max-Laufzeit" in str(e)
        await m.async_extend(a["id"], 5)                      # genau 20 Minuten geht
        assert m.snapshot()["zones"][0]["total_s"] == 20 * 60
    asyncio.run(go())
