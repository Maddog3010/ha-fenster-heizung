"""Thermostate im Modus „heat_cool“ mit einer Solltemperatur (Tuya). Ausführen: python3 -m pytest tests/test_heat_cool.py"""
import ast
import asyncio
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _funcs(file, names, env, cls=None):
    tree = ast.parse((ROOT / file).read_text(encoding="utf-8"))
    body = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == cls).body if cls else tree.body
    pick = [n for n in body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and n.name in names]
    assert len(pick) == len(names)
    fut = ast.ImportFrom(module="__future__", names=[ast.alias(name="annotations")], level=0)
    exec(compile(ast.fix_missing_locations(ast.Module(body=[fut, *pick], type_ignores=[])), file, "exec"), env)  # noqa: S102
    return env


E = _funcs("const.py", ("is_heating", "heat_cool_single"), {"HEATING_MODES": ("heat", "auto")})


class S:
    def __init__(self, state, **a):
        self.state, self.attributes = state, a


TUYA = {"hvac_modes": ["off", "heat_cool"], "temperature": 20, "supported_features": 401, "min_temp": 5, "max_temp": 90}


def test_is_heating():
    assert E["is_heating"](S("heat_cool", **TUYA))
    assert not E["is_heating"](S("heat_cool", target_temp_low=19, target_temp_high=24, temperature=None))
    assert not E["is_heating"](S("off", **TUYA)) and not E["is_heating"](S("cool", temperature=20))
    assert E["heat_cool_single"](TUYA) and not E["heat_cool_single"]({**TUYA, "supported_features": 2})


def test_plan_turns_tuya_on_and_sets_temperature():
    for start, expected in (("heat_cool", ["set_temperature"]), ("off", ["set_hvac_mode", "set_temperature"])):
        env = _funcs("__init__.py", ("_plan_apply",), {**E, "CONF_THERMOSTATS": "t"}, "WindowController")
        st, calls = S(start, **TUYA), []

        async def call(service, eid, **d):
            calls.append((service, d))

        c = type("C", (), {})()
        c._plan, c.cfg, c._call = {"mode": "heat"}, {"t": ["climate.flur"]}, call
        c.hass = type("H", (), {"states": {"climate.flur": st}})()
        c.rt = type("R", (), {"offset": lambda *_: 0, "noted": lambda *_: None})()
        asyncio.run(env["_plan_apply"](c, 17.0))
        assert [x[0] for x in calls] == expected and calls[-1][1] == {"temperature": 17.0}
        if start == "off":
            assert calls[0][1] == {"hvac_mode": "heat_cool"}
