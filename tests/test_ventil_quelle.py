"""Eigene Quelle der Ventilöffnung je Thermostat (general.valve.vlvsrc) – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types

BASE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _load():
    src = (BASE / "general.py").read_text(encoding="utf-8")
    start = src.index("_DEVICE = ")
    ns: dict = {}
    exec("import re\nfrom typing import Any\n" + src[start:src.index("\n", start)], ns)
    s2 = src.index("_VLVSRC = ")
    e2 = src.index("def clean_general")
    exec(src[s2:e2], ns)
    return ns["_vlvsrc"]


def test_vlvsrc_keeps_valid_and_drops_rest():
    f = _load()
    raw = {"climate.wz": "number.wz_valve_position", "climate.bad": "none", "climate.sz": "sensor.sz_pi_heating_demand",
           "climate.x": "switch.foo", "switch.y": "sensor.a", "climate.k": 5, 3: "sensor.b"}
    assert f(raw) == {"climate.wz": "number.wz_valve_position", "climate.bad": "none", "climate.sz": "sensor.sz_pi_heating_demand"}
    assert f(None) == {} and f([]) == {}
