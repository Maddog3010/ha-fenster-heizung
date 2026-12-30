"""Die eigene Absenkung (Fensterpause, Elektroheizer) gilt nicht als Änderung von Hand."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import haus  # noqa: E402, F401
from test_modul1_echt import _optionen  # noqa: E402

FEN = {"friendly_name": "Fenster Bad"}


async def _raum(haus):  # noqa: F811
    haus.h.states.async_set("sensor.bad_temp", "20.0", {"unit_of_measurement": "°C"})
    c = await _optionen(haus, room_temp_sensor="sensor.bad_temp", rt_comp="on", action="setback", setback_temp=12)
    await haus.vor(minutes=2)
    d = c.rt.diag()
    assert d["ziel"] is not None and not d["geraete"][0]["manuell"], d
    return c


def _verstellen(haus, t):  # noqa: F811
    s = haus.h.states.get("climate.bad")
    haus.h.states.async_set("climate.bad", s.state, {**s.attributes, "temperature": t})


async def test_fensterpause(haus):  # noqa: F811
    c = await _raum(haus)
    haus.h.states.async_set("binary_sensor.bad", "on", FEN)
    await haus.vor(minutes=3)
    g = c.rt.diag()["geraete"][0]
    assert c.active and g["soll"] == 12 and c.rt.manual("climate.bad", haus.h.states.get("climate.bad"))
    assert g["pause"] == "fenster" and not g["manuell"]
    haus.h.states.async_set("binary_sensor.bad", "off", FEN)
    await haus.vor(minutes=3)
    g = c.rt.diag()["geraete"][0]
    assert not c.active and g["soll"] == 21 and g["pause"] == "" and not g["manuell"], "der Ausgleich läuft nach dem Fenster weiter"
    _verstellen(haus, 23.5)
    assert c.rt.diag()["geraete"][0]["manuell"], "echte Änderung von Hand wird weiter erkannt"


async def test_elektroheizer(haus):  # noqa: F811
    c = await _raum(haus)
    s = haus.h.states.get("climate.bad")
    haus.h.states.async_set("climate.bad", s.state, {**s.attributes, "hvac_modes": ["heat"]})
    await c.heater.thermo_off()
    await haus.h.async_block_till_done()
    g = c.rt.diag()["geraete"][0]
    assert g["soll"] == 5 and g["pause"] == "heizer" and not g["manuell"]


async def test_nichts_tun_ist_erkennbar(haus):  # noqa: F811
    assert haus.raum["bad"].rt.diag()["fenster_nichts"] is False
    c = await _optionen(haus, action="keep")
    assert c.rt.diag()["fenster_nichts"] is True
