"""Raumsensor an das Thermostat senden. Ausführen: python3 -m pytest tests/test_raumsensor_senden.py"""
import ast
import pathlib
from types import SimpleNamespace as E

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _env():
    tree = ast.parse((ROOT / "raumregelung.py").read_text(encoding="utf-8"))
    want = ("EXT_STEP", "EXT_EVERY", "EXT_KEEP", "device_entity", "ext_due")
    pick = [n for n in tree.body if (isinstance(n, ast.FunctionDef) and n.name in want)
            or (isinstance(n, ast.Assign) and n.targets[0].id in want)]
    fut = ast.ImportFrom(module="__future__", names=[ast.alias(name="annotations")], level=0)
    env = {}
    exec(compile(ast.fix_missing_locations(ast.Module(body=[fut, *pick], type_ignores=[])), "r", "exec"), env)  # noqa: S102
    return env


def _e(domain, uid, off=None):
    return E(domain=domain, unique_id=uid, disabled_by=off, entity_id=f"{domain}.{uid}")


def test_finds_input_and_valve():
    env = _env()
    dev = [_e("number", "0x1_local_temperature_calibration_z2m"), _e("number", "0x1_external_temperature_z2m"),
           _e("number", "0x1_valve_position_z2m")]
    assert env["device_entity"](dev, ("number",), ("external_temperature",)) == "number.0x1_external_temperature_z2m"
    assert env["device_entity"](dev, ("number", "sensor"), ("valve_position",)) == "number.0x1_valve_position_z2m"
    assert env["device_entity"]([_e("number", "x_external_temperature", "user")], ("number",), ("external_temperature",)) is None


def test_send_rhythm():
    due = _env()["ext_due"]
    assert due(18.6, None, 0)
    assert not due(19.5, (18.6, 0), 100)
    assert due(18.8, (18.6, 0), 300) and not due(18.7, (18.6, 0), 600)
    assert due(18.6, (18.6, 0), 1800)
