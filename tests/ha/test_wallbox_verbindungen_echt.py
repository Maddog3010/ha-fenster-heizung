"""Modul 8 mit anderen Modulen im echten Home Assistant: Rauchmelder (Modul 11) stoppt das Laden, Vorsorge (Modul 9) meldet nur, was stimmt."""
import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import D, _auto, _laedt, haus  # noqa: E402, F401

RM = "binary_sensor.rauch_garage"


async def _rauch(haus, an):
    haus.h.states.async_set(RM, "on" if an else "off", {"device_class": "smoke", "friendly_name": "Rauchmelder Garage"})
    await haus.h.async_block_till_done()


async def test_rauchmelder_stoppt_das_laden_bis_entwarnung(haus):
    wb = await _auto(haus)
    _laedt(haus, True)
    haus.h.data[D]["wasser"].modules["on"]["sf"] = True
    await _rauch(haus, False)
    await haus.vor(minutes=3)
    assert haus.h.states.get("switch.wb").state == "on"
    await _rauch(haus, True)
    assert haus.h.states.get("switch.wb").state == "off", (wb.want, wb.cfg["alarm"])
    _laedt(haus, False)
    assert (await wb.async_quick("clear"))["cfg"]["alarm"], "solange der Melder auslöst, geht es nicht weiter"
    await _rauch(haus, False)
    await haus.vor(minutes=10)
    assert haus.h.states.get("switch.wb").state == "off"
    assert any(e["titel"] == "Laden gestoppt" for e in haus.liste("ev"))
    await wb.async_quick("clear")
    await haus.vor(minutes=4)
    assert haus.h.states.get("switch.wb").state == "on", wb.want


async def test_vorsorge_sagt_warum_das_auto_nicht_laedt(haus):
    wb = await _auto(haus)
    wx = haus.h.data[D]["wetter"]
    assert (await wx.async_vor("car"))["ok"]
    await wb.async_quick("")
    haus.h.data[D]["wasser"].modules["on"]["ev"] = False
    await haus.vor(seconds=30)
    assert not (await wx.async_vor("car"))["ok"] and wb._quick is None
    assert wx._vor_inputs()["car_no"] == "Modul 8 ist ausgeschaltet."
