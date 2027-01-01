"""Modul 8 im echten Home Assistant: alte Einstellungen ziehen einmal um, der Schalter mit Modul 13 gilt in beide Richtungen."""
import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_batterie_echt import B, Q, auto  # noqa: E402, F401
from test_protokoll_echt import _auto, haus  # noqa: E402, F401


async def test_alte_einstellungen_ziehen_um_und_bleiben_gespeichert(haus):
    from custom_components.fenster_heizung.wallbox_calc import clean_wb
    wb = await _auto(haus)
    alt = {**wb.cfg, "vehicles": [{"id": "id4", "name": "ID.4", "ids": [], "mode": "now", "limit": 90, "ent": {"soc": "sensor.soc"}}], "defVeh": "id4", "vs": 3,
           "planOn": True, "planSoc": 85, "planTime": "06:15", "planDays": "wk", "batOn": False}
    await wb._store.async_save(clean_wb(alt))
    wb.cfg = clean_wb(await wb._store.async_load())
    await haus.vor(minutes=1)
    v = wb.cfg["vehicles"][0]
    assert wb.cfg["vs"] == 4 and (v["plug"], v["limit"], v["dep"]["on"], v["dep"]["soc"], v["dep"]["time"], v["dep"]["days"]) == ("pv", 90, True, 85, "06:15", "wk")
    assert clean_wb(await wb._store.async_load()) == wb.cfg
    s = wb.snapshot()
    assert s["planAn"] is True and "sperre13" in s


async def test_schalter_gilt_in_modul_8_und_13(Q, auto):
    await Q.tun("steuern", {"an": True})
    assert Q.cfg["auto_sperre"] and auto.cfg["batProtect"]
    await auto.async_set({"batProtect": False, "sperre13": True})
    assert Q.cfg["auto_sperre"] is False
    await Q.tun("einstellen", {"auto_sperre": True})
    assert auto.cfg["batProtect"] is True and auto.snapshot()["sperre13"] is True
