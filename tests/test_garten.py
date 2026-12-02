"""Tests für Garten & Bewässerung (garten.py, Modul 10 Build 3) ohne Home Assistant.

Geprüft werden die Eingaben einer Zone, die Max-Laufzeit, der Watchdog, genau ein Lauf gleichzeitig, die Rückmeldung
des Ventils (Abbruch ohne Rückmeldung), Stopp, Test-Lauf und kaputte gespeicherte Einträge.
"""
from __future__ import annotations

import asyncio
import importlib.util
from datetime import date, datetime, timedelta, timezone
import pathlib
import sys
import types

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
