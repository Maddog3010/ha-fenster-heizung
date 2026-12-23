"""Fenster zu, Thermostat bleibt auf 5 °C: Zurückstellen darf kein Thermostat verlieren (2026.12.1b4)."""
from __future__ import annotations

import ast
import asyncio
import pathlib
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NAMES = ("_restore_thermostats", "_restore", "_release", "_cancel_pending", "_after_restore", "_retry_pending", "_verify")


class _State:
    def __init__(self, state, temperature=21, **attrs):
        self.state, self.attributes = state, {"temperature": temperature, **attrs}


def _build():
    tree = ast.parse((ROOT / "__init__.py").read_text(encoding="utf-8"))
    cls = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "WindowController")
    body = [n for n in cls.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and n.name in NAMES]
    assert {n.name for n in body} == set(NAMES)
    mod = ast.Module(body=[ast.ImportFrom(module="__future__", names=[ast.alias(name="annotations")], level=0),
                           ast.ClassDef(name="C", bases=[], keywords=[], body=body, decorator_list=[], type_params=[])], type_ignores=[])
    timers, diag = [], []

    def later(_h, wait, cb):
        t = {"wait": wait, "cb": cb, "off": False}
        timers.append(t)
        return lambda: t.update(off=True)

    env: dict[str, Any] = {
        "Any": Any, "HEATING_MODES": ("heat", "auto"), "is_heating": lambda st: st.state in ("heat", "auto") or (st.state == "heat_cool" and isinstance(st.attributes.get("temperature"), (int, float))), "CONF_THERMOSTATS": "thermostats", "CONF_SETBACK_TEMP": "setback", "DEFAULT_SETBACK_TEMP": 12.0,
        "PENDING_SECONDS": 60, "PENDING_TRIES": 3, "VERIFY_SECONDS": 90, "async_call_later": later,
        "hs_logic": lambda _x: {"auto_resume": False}, "hs_lookup": lambda *_a: None,
        "diag_log": lambda _h, lvl, msg, **k: diag.append((lvl, msg)),
        "heizung_protokoll": type("P", (), {"heizt_wieder": staticmethod(lambda *_a: None)}),
    }
    exec(compile(ast.fix_missing_locations(mod), "init_teil", "exec"), env)  # noqa: S102
    return env["C"], timers, diag


def _room(saved, states):
    C, timers, diag = _build()
    c, calls = C(), []

    async def call(service, eid, **data):
        calls.append((service, eid, data))
        if service == "set_hvac_mode":
            states[eid].state = data["hvac_mode"]
        else:
            states[eid].attributes["temperature"] = data["temperature"]

    async def nop(*_a, **_k):
        return None

    c.hass = type("H", (), {"states": type("S", (), {"get": staticmethod(states.get)})()})()
    c.entry = type("E", (), {"title": "Bad"})()
    c.cfg = {"thermostats": list(states)}
    c._saved, c.active, c.enabled, c._paused_since, c._seconds = dict(saved), True, True, None, 0.0
    c._pending_timer = c._verify_timer = None
    c._pending_n, c._last_restored, c.open, c.off = 0, {}, False, False
    c._call, c._retry_clear, c._energy_step, c._save, c._signal, c._plan_apply_if_due = call, lambda: None, lambda: None, nop, lambda: None, nop
    c._pause_ende = lambda: None
    c._roll = lambda: __import__("datetime").datetime.now()
    c._cancel_timer = lambda: None
    c._any_open, c._heating_off = lambda: c.open, lambda: c.off
    return c, calls, timers, diag


def test_nicht_erreichbares_thermostat_bleibt_vorgemerkt_und_wird_spaeter_zurueckgestellt():
    states = {"climate.a": _State("unavailable", None), "climate.b": _State("off", None)}
    saved = {"climate.a": {"hvac_mode": "heat", "temperature": 21.0}, "climate.b": {"hvac_mode": "heat", "temperature": 19.0}}
    c, calls, timers, diag = _room(saved, states)
    asyncio.run(c._restore(None))
    assert [x[1] for x in calls] == ["climate.b", "climate.b"] and list(c._saved) == ["climate.a"] and not c.active
    assert any("nicht erreichbar" in m for _l, m in diag) and timers[-1]["wait"] == 60
    states["climate.a"].state, states["climate.a"].attributes["temperature"] = "heat", 5.0  # wieder erreichbar, steht noch auf 5 °C
    calls.clear()
    asyncio.run(timers[-1]["cb"](None))
    assert ("set_temperature", "climate.a", {"temperature": 21.0}) in calls and c._saved == {}


def test_fenster_wieder_offen_stellt_nicht_zurueck():
    states = {"climate.a": _State("unavailable", None)}
    c, calls, timers, _d = _room({"climate.a": {"hvac_mode": "heat", "temperature": 21.0}}, states)
    asyncio.run(c._restore(None))
    c.open = True
    states["climate.a"].state = "heat"
    asyncio.run(timers[-1]["cb"](None))
    assert calls == [] and "climate.a" in c._saved


def test_heizung_aus_stellt_thermostate_trotzdem_zurueck():
    states = {"climate.a": _State("heat", 5.0)}
    c, calls, _t, _d = _room({"climate.a": {"hvac_mode": "heat", "temperature": 21.0}}, states)
    asyncio.run(c._release())
    assert ("set_temperature", "climate.a", {"temperature": 21.0}) in calls and c._saved == {} and not c.active


def test_kontrolle_nach_dem_zurueckstellen_stellt_haengende_absenkung_neu():
    states = {"climate.a": _State("heat", 21.0)}
    c, calls, timers, _diag = _room({"climate.a": {"hvac_mode": "heat", "temperature": 21.0}}, states)
    asyncio.run(c._restore(None))
    assert timers[-1]["wait"] == 90
    states["climate.a"].attributes["temperature"] = 5.0  # Gerät hat den Befehl nicht übernommen
    calls.clear()
    asyncio.run(timers[-1]["cb"](None))
    assert calls == [("set_temperature", "climate.a", {"temperature": 21.0})]
    states["climate.a"].attributes["temperature"] = 17.5  # vom Nutzer verstellt: nicht anfassen
    calls.clear()
    asyncio.run(c._verify(None))
    assert calls == []
