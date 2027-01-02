"""Modul 1: „Jetzt heizen“, „Jetzt trocknen“, Pause bis morgen früh und Ziel wie der Heizplan im echten Home Assistant."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import ALLE, D, haus  # noqa: E402, F401
from homeassistant.util import dt as dt_util  # noqa: E402


async def _heizer(haus, **o):  # noqa: F811
    h = haus.h
    h.states.async_set("switch.heizer", "off", {"friendly_name": "Heizer Bad"})
    en = h.config_entries.async_get_entry("raum_bad_0123456789012345")
    h.config_entries.async_update_entry(en, options={**en.options, "htr_on": "on", "htr_entity": "switch.heizer", "htr_watt": 1000, "htr_target": 23, **o})
    await h.async_block_till_done()
    m = h.data[D]["heizer"]
    return m, m.snapshot()["heaters"][0]["id"], en


async def _trocken(haus, feuchte="50", **o):  # noqa: F811
    h = haus.h
    h.states.async_set("switch.trocken", "off", {"friendly_name": "Entfeuchter"})
    h.states.async_set("sensor.feuchte", feuchte, {"unit_of_measurement": "%"})
    en = h.config_entries.async_get_entry("raum_flur_0123456789012345")
    h.config_entries.async_update_entry(en, options={**en.options, "humidity_sensor": "sensor.feuchte"})
    await h.async_block_till_done()
    m = h.data[D]["entfeuchter"]
    await m.async_set({"devs": [{"id": "d1", "name": "Entfeuchter", "kind": "plug", "ent": "switch.trocken", "hi": 60, "lo": 47, "boost_hi": 52, "pv_only": True, "minrun": 0, "lock": 0, **o}]})
    m._ds("d1")["loc"] = en.entry_id
    await haus.vor(minutes=1)
    return m


def an(haus, e):  # noqa: F811
    return haus.h.states.get(e).state == "on"


async def test_jetzt_heizen(haus):  # noqa: F811
    m, hid, _ = await _heizer(haus)
    await haus.vor(minutes=3)
    assert not an(haus, "switch.heizer")
    await m.async_cmd(hid, "jetzt", "30")
    await haus.vor(minutes=2)
    assert an(haus, "switch.heizer")
    e = haus.e("heizer")
    assert e["unter"].startswith("Von Hand gestartet")
    assert m.snapshot()["heaters"][0]["live"]["status"] == "jetzt"
    await haus.vor(minutes=30)
    assert not an(haus, "switch.heizer")


async def test_jetzt_heizen_endet_am_offenen_fenster(haus):  # noqa: F811
    m, hid, _ = await _heizer(haus)
    await m.async_cmd(hid, "jetzt", "60")
    await haus.vor(minutes=2)
    assert an(haus, "switch.heizer")
    haus.h.states.async_set("binary_sensor.bad", "on", {"friendly_name": "Fenster Bad"})
    await haus.vor(minutes=2)
    assert not an(haus, "switch.heizer")
    with pytest.raises(ValueError, match="Fenster"):
        await m.async_cmd(hid, "jetzt", "60")


async def test_pause_bis_morgen_frueh(haus):  # noqa: F811
    m, hid, _ = await _heizer(haus)
    await m.async_cmd(hid, "pause", "morgen")
    live = m.snapshot()["heaters"][0]
    assert live["manual_on"] is False and dt_util.as_local(dt_util.utc_from_timestamp(live["live"]["pause_bis"])).strftime("%H:%M") == "06:00"
    await haus.um(5, 50)
    assert m.snapshot()["heaters"][0]["manual_on"] is False
    await haus.vor(minutes=12)
    assert m.snapshot()["heaters"][0]["manual_on"] is True


async def test_ziel_wie_der_heizplan(haus):  # noqa: F811
    m, hid, en = await _heizer(haus)
    await m.async_update(hid, {"plan": True, "target": 22})
    await haus.h.async_block_till_done()
    c = haus.h.config_entries.async_get_entry(en.entry_id).runtime_data
    await c.async_set_plan(True, ALLE)
    live = m.snapshot()["heaters"][0]
    assert live["plan"] == "on" and live["live"]["ziel"] == 21 and live["live"]["ziel_plan"] is True
    await c.async_set_plan(False, ALLE)
    assert m.snapshot()["heaters"][0]["live"]["ziel"] == 22


async def test_jetzt_trocknen_auf_zeit(haus):  # noqa: F811
    m = await _trocken(haus)
    assert not an(haus, "switch.trocken")
    await m.async_cmd("jetzt", "60", "d1")
    await haus.vor(minutes=2)
    assert an(haus, "switch.trocken") and m.live["d1"]["code"] == "jetzt" and m.live["d1"]["jetzt"]["ziel"] is False
    assert "Von Hand gestartet" in haus.e("trocken")["satz"]
    await haus.vor(minutes=61)
    assert not an(haus, "switch.trocken") and m.live["d1"]["jetzt"] is None


async def test_jetzt_trocknen_bis_ziel_nacht_und_fenster(haus):  # noqa: F811
    h = haus.h
    m = await _trocken(haus, night=True, n_from="00:00", n_to="23:59", n_mode="off")
    await m.async_cmd("jetzt", "ziel", "d1")
    await haus.vor(minutes=2)
    assert an(haus, "switch.trocken"), "gilt auch nachts"
    h.states.async_set("sensor.feuchte", "47", {"unit_of_measurement": "%"})
    await haus.vor(minutes=2)
    assert not an(haus, "switch.trocken")
    with pytest.raises(ValueError, match="47 %"):
        await m.async_cmd("jetzt", "ziel", "d1")
    await m.async_cmd("jetzt", "60", "d1")
    await haus.vor(minutes=2)
    assert an(haus, "switch.trocken")
    h.states.async_set("binary_sensor.flur", "on", {"friendly_name": "Fenster Flur"})
    await haus.vor(minutes=2)
    assert not an(haus, "switch.trocken") and m.live["d1"]["jetzt"] is None


async def test_heute_aus_beendet_und_neustart_behaelt(haus):  # noqa: F811
    m = await _trocken(haus)
    await m.async_cmd("jetzt", "120", "d1")
    await haus.vor(minutes=2)
    from custom_components.fenster_heizung.entfeuchter import load_state
    assert load_state(m._ds("d1"))["jetzt"] == m._ds("d1")["jetzt"]
    await m.async_cmd("off_today", "", "d1")
    await haus.vor(minutes=2)
    assert not an(haus, "switch.trocken") and m._ds("d1")["jetzt"] is None
    await m.async_cmd("jetzt", "60", "d1")
    await haus.vor(minutes=2)
    assert an(haus, "switch.trocken"), "„Jetzt trocknen“ hebt „Heute aus“ auf"
