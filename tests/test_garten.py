"""Tests für Garten & Bewässerung (garten.py, Modul 10 Build 3) ohne Home Assistant.

Geprüft werden die Eingaben einer Zone, die Max-Laufzeit, der Watchdog, genau ein Lauf gleichzeitig, die Rückmeldung
des Ventils (Abbruch ohne Rückmeldung), Stopp, Test-Lauf und kaputte gespeicherte Einträge.
"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("garten_t", ROOT / "garten.py")
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)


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
    def __init__(self, state):
        self.state = state


class _Services:
    def __init__(self, hass, responds=True):
        self.h, self.responds, self.calls = hass, responds, []

    async def async_call(self, dom, svc, data, blocking=False):
        self.calls.append((dom, svc, data["entity_id"]))
        if self.responds:
            self.h.st[data["entity_id"]] = "on" if svc in ("turn_on", "open_valve") else "off"


class _Hass:
    def __init__(self, responds=True):
        self.st = {"switch.a": "off", "switch.b": "off"}
        self.services = _Services(self, responds)
        self.events = []
        self.bus = types.SimpleNamespace(async_fire=lambda n, d: self.events.append((n, d)))
        self.states = types.SimpleNamespace(get=lambda e: _State(self.st[e]) if e in self.st else None)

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


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
            print("ok", n)
