"""Aktion „Heizung unverändert lassen“. Ausführen: python3 -m pytest tests/test_fenster_unveraendert.py"""
import ast
import asyncio
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def test_keep_touches_nothing():
    tree = ast.parse((ROOT / "__init__.py").read_text(encoding="utf-8"))
    cls = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "WindowController")
    fn = [n for n in cls.body if isinstance(n, ast.AsyncFunctionDef) and n.name == "_suppress"]
    fut = ast.ImportFrom(module="__future__", names=[ast.alias(name="annotations")], level=0)
    env = {"CONF_ACTION": "action", "ACTION_OFF": "off", "ACTION_KEEP": "keep"}
    exec(compile(ast.fix_missing_locations(ast.Module(body=[fut, *fn], type_ignores=[])), "x", "exec"), env)  # noqa: S102
    c, signals = type("C", (), {})(), []
    c.cfg, c.enabled, c.active, c._weiter = {"action": "keep"}, True, False, False
    c._any_open, c._heating_off, c._signal = lambda: True, lambda: False, lambda: signals.append(1)
    asyncio.run(env["_suppress"](c, None))  # jeder weitere Zugriff (Thermostate, Heizer) würde hier scheitern
    assert signals == [1] and not c.active
