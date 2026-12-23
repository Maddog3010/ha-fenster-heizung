"""Modul 1 (2027.1.1n6) im echten Home Assistant: stumme Raumfühler, Fensterkontakte ohne Verbindung, Wärme je Raum."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import haus  # noqa: E402, F401
from homeassistant.helpers import device_registry as dr, entity_registry as er  # noqa: E402
from homeassistant.util import dt as dt_util  # noqa: E402

FEN = {"friendly_name": "Fenster Bad"}


async def _optionen(haus, **o):  # noqa: F811
    en = haus.h.config_entries.async_get_entry(haus.raum["bad"].entry.entry_id)
    haus.h.config_entries.async_update_entry(en, options={**en.options, **o})
    await haus.h.async_block_till_done()
    haus.raum["bad"] = en.runtime_data
    return en.runtime_data


async def _fuehler(haus, **o):  # noqa: F811
    h = haus.h
    en = h.config_entries.async_get_entry(haus.raum["flur"].entry.entry_id)
    dev = dr.async_get(h).async_get_or_create(config_entry_id=en.entry_id, identifiers={("test", "fuehler")})
    e = er.async_get(h).async_get_or_create("sensor", "test", "bad_temp", device_id=dev.id, suggested_object_id="bad_temp")
    h.states.async_set(e.entity_id, "22.5", {"unit_of_measurement": "°C"})
    return await _optionen(haus, room_temp_sensor=e.entity_id, **o), e.entity_id


async def test_stummer_fuehler_laesst_den_raum_nicht_kalt(haus):  # noqa: F811
    c, eid = await _fuehler(haus, rt_off="on")
    await haus.vor(minutes=3)
    assert haus.h.states.get("climate.bad").state == "off", "Raum ist warm: aus bei Ziel"
    await haus.vor(hours=3, minutes=5)
    assert c.sensor_alt() and c.sensor_temp() is None
    assert haus.h.states.get("climate.bad").state == "heat", "der alte Wert zählt nicht mehr, das Thermostat regelt wieder selbst"
    assert any("Batterie prüfen" in r["t"] for r in c.reasons())
    haus.h.states.async_set(eid, "22.5", {"unit_of_measurement": "°C"})   # gleicher Wert, aber ein Lebenszeichen
    await haus.vor(minutes=2)
    assert not c.sensor_alt() and c.sensor_temp() == 22.5


async def test_gleicher_wert_mit_lebenszeichen_bleibt_gueltig(haus):  # noqa: F811
    c, eid = await _fuehler(haus)
    for _ in range(5):
        await haus.vor(hours=1)
        haus.h.states.async_set(eid, "22.5", {"unit_of_measurement": "°C"})
    assert not c.sensor_alt() and c.sensor_temp() == 22.5


async def test_helfer_ohne_geraet_wird_nicht_bewertet(haus):  # noqa: F811
    haus.h.states.async_set("sensor.mittelwert", "21.0", {"unit_of_measurement": "°C"})
    c = await _optionen(haus, room_temp_sensor="sensor.mittelwert")
    await haus.vor(hours=5)
    assert not c.sensor_alt() and c.sensor_temp() == 21.0


async def test_kontakt_ohne_verbindung_heizt_nicht_gegen_das_offene_fenster(haus):  # noqa: F811
    h, c = haus.h, haus.raum["bad"]
    h.states.async_set("binary_sensor.bad", "on", FEN)
    await haus.vor(minutes=2)
    assert c.active and h.states.get("climate.bad").state == "off"
    h.states.async_set("binary_sensor.bad", "unavailable", FEN)
    await haus.vor(minutes=20)
    assert c.active and h.states.get("climate.bad").state == "off", "das Fenster war zuletzt offen"
    assert any("ohne Verbindung" in r["t"] for r in c.reasons())
    await haus.vor(minutes=13)
    assert not c.active and h.states.get("climate.bad").state == "heat", "nach 30 Minuten wird wieder geheizt"


async def test_kontakt_kommt_geschlossen_zurueck(haus):  # noqa: F811
    h, c = haus.h, haus.raum["bad"]
    h.states.async_set("binary_sensor.bad", "on", FEN)
    await haus.vor(minutes=2)
    h.states.async_set("binary_sensor.bad", "unavailable", FEN)
    await haus.vor(minutes=5)
    h.states.async_set("binary_sensor.bad", "off", FEN)
    await haus.vor(minutes=2)
    assert not c.active and h.states.get("climate.bad").state == "heat"


async def test_waerme_zaehlt_nur_wenn_geheizt_wird(haus):  # noqa: F811
    h = haus.h
    c = await _optionen(haus, room_area=20.0, heat_load_w_m2=60.0)
    h.states.async_set("sensor.draussen", "4", {"unit_of_measurement": "°C", "device_class": "temperature"})
    c = await _optionen(haus, outdoor_sensor="sensor.draussen")
    vor = c.waerme_info()["heute"]
    await haus.vor(hours=1)
    # 20 m² · 60 W/m², 20 °C innen, 4 °C außen: 0,6 kW; das Thermostat heizt (20 °C unter Soll 21 °C)
    assert c.waerme_info()["heute"] - vor == pytest.approx(0.6, abs=0.03)
    st = h.states.get("climate.bad")
    h.states.async_set("climate.bad", "heat", {**st.attributes, "current_temperature": 21.5})
    stand = c.waerme_info()["heute"]
    await haus.vor(minutes=30)
    assert c.waerme_info()["heute"] == pytest.approx(stand, abs=0.02), "warm genug: keine Wärme"
    await haus.um(9)
    d = c.waerme_info()
    assert d["tage"][-1][0] == (dt_util.now().date().replace(day=13)).isoformat() and d["tage"][-1][1] >= 0.5 and d["tage"][-1][2] == 4.0


# ---------------------------------------------------------------- Wärme-Kern
def _gen(haus, **kw):  # noqa: F811
    g = haus.h.data["fenster_heizung"]["general"]
    return g, {**g.data, **kw}


async def _draussen(haus, t):  # noqa: F811
    haus.h.states.async_set("weather.haus", "cloudy", {"temperature": t, "humidity": 80})


async def test_neue_rechnung_steuert_erst_nach_dem_einschalten(haus):  # noqa: F811
    c = haus.raum["bad"]
    await _draussen(haus, 6)     # zwischen Frost (0) und mild (15): alt 0, neu etwas wärmer
    g, neu = _gen(haus, wxadj={"on": True, "mild": 15, "down": 1, "frost": 0, "up": 2})
    await g.async_set(neu)
    await haus.h.async_block_till_done()
    soll = haus.h.states.get("climate.bad").attributes["temperature"]
    v = c.wk.info()["vergleich"]
    assert v["aktiv"] == "alt" and v["neu"] == v["alt"] + 1 and soll == v["alt"]
    await g.async_set({**neu, "kern": {"neu": True}})
    await haus.h.async_block_till_done()
    assert haus.h.states.get("climate.bad").attributes["temperature"] == v["neu"] and c.wk.vergleich["aktiv"] == "neu"
    assert any("Wetter +1 °C: Ziel" in r["t"] for r in c.reasons())
    await g.async_set(neu)
    await haus.h.async_block_till_done()
    assert haus.h.states.get("climate.bad").attributes["temperature"] == soll, "zurück zur bisherigen Rechnung"


async def test_vorlauf_alt_und_neu_nebeneinander(haus):  # noqa: F811
    c = haus.raum["bad"]
    c._learn = [{"t": dt_util.now().isoformat(), "min_per_k": 40, "out": 5}] * 4
    await c.async_set_plan(True, [{"days": list(range(7)), "time": "05:00", "temp": 24}, {"days": list(range(7)), "time": "22:00", "temp": 16}])
    if c.plan_next()[0][1] < 24:
        await haus.vor(hours=14)
    i = c.wk.info()["vorlauf"]
    if c.plan_next()[0][1] == 24:
        assert i["alt"] == 90 and i["neu"] == min(180, round((24 - c.room_temperature()) * 40))


async def test_ersparnis_ohne_nachheizen_und_sensor_waerme(haus):  # noqa: F811
    h = haus.h
    c = await _optionen(haus, room_area=20.0, heat_load_w_m2=60.0)
    await _draussen(haus, -12)
    h.states.async_set("binary_sensor.bad", "on", FEN)
    await haus.vor(minutes=2)
    for _ in range(30):
        await haus.vor(minutes=1)
    vor = c.kwh("day")
    assert vor > 0.4, "bei −12 °C zählt die volle Heizleistung, nicht mehr pauschal die halbe"
    st = h.states.get("climate.bad")
    h.states.async_set("climate.bad", st.state, {**st.attributes, "current_temperature": st.attributes["current_temperature"] - 1})
    h.states.async_set("binary_sensor.bad", "off", FEN)
    await haus.vor(minutes=2)
    assert not c.active and c.kwh("day") < vor - 0.2, "ein Grad wieder aufholen kostet 20 m² · 0,015 kWh"
    w = [s for s in h.states.async_all("sensor") if s.entity_id in ("sensor.bad_heat_today", "sensor.bad_warme_heute")]
    assert w and w[0].attributes["unit_of_measurement"] == "kWh"


async def test_ein_takt_und_keine_unnoetigen_schreibvorgaenge(haus):  # noqa: F811
    from homeassistant.const import EVENT_STATE_REPORTED
    from homeassistant.core import callback
    n = []
    haus.h.bus.async_listen(EVENT_STATE_REPORTED, callback(lambda e: n.append(e.data["entity_id"])), event_filter=callback(lambda _d: True))
    takt = haus.h.data["fenster_heizung"]["takt"]
    assert set(takt.raeume) == {c.entry.entry_id for c in haus.raum.values()}
    await haus.vor(minutes=3)
    n.clear()
    await haus.vor(minutes=1)
    assert not [e for e in n if e.startswith("sensor.") and "pausiert" in e]


async def test_heizt_ohne_wirkung_wird_gemeldet(haus):  # noqa: F811
    c = haus.raum["bad"]
    for _ in range(13):
        await haus.vor(minutes=5)
    st = haus.h.states.get("climate.bad")
    kalt = st.attributes["current_temperature"] < st.attributes["temperature"] - 0.5
    assert c.wk.ohne_wirkung is (kalt and c.ventil_auf() >= 0.3)
