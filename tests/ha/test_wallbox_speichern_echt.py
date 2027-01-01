"""Modul 8 im echten Home Assistant: Die Ladestatistik steht im laufenden Betrieb auf der Platte, der Festpreis der Haus-Werte zählt."""
import json
import types
from datetime import timedelta

from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.fenster_heizung import wallbox as W
from custom_components.fenster_heizung.const import DOMAIN


async def test_statistik_steht_beim_laden_auf_der_platte_und_kostet_etwas(hass, hass_storage, freezer):
    hass.data.setdefault(DOMAIN, {})["haus"] = types.SimpleNamespace(
        ready=True, data={"energy": {"ent": {"grid": "sensor.netz"}, "sign": "import"}, "price": {"price": 32.0, "price_mode": "fix"}, "soc": ""})
    hass.states.async_set("sensor.netz", "11500", {"unit_of_measurement": "W"})
    m = W.WallboxManager(hass)
    m.info, m.ok = {"power": 11000.0, "car": 2, "cards": []}, True
    key = f"{DOMAIN}_wallbox_stats"
    for _ in range(30):   # fünf Minuten, alle 10 Sekunden ein Takt wie im Betrieb
        m._count(2)
        freezer.tick(timedelta(seconds=10))
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done()
    assert key in hass_storage, "ohne Beenden von Home Assistant gespeichert"
    d = next(iter(json.loads(json.dumps(hass_storage[key]["data"]))["days"].values()))
    assert d["grid"] > 0.6 and abs(d["cost"] - d["grid"] * 0.32) < 0.01
