"""Stromkosten im Energiebuch in der vollständigen Integration (echtes Home Assistant): Takt, Nachtrag aus Modul 14, Abfrage von Modul 19."""
from __future__ import annotations

from datetime import timedelta

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401


def _tag(tage=0):
    return (dt_util.now() - timedelta(days=tage)).strftime("%Y-%m-%d")


async def test_kosten_laufend_und_nachgetragen(haus):  # noqa: F811
    h = haus.h
    eb = h.data[D]["ebuch"]
    h.data[D]["haus"].data["price"] = {"price_mode": "entity", "price_sensor": "sensor.preis", "feed_mode": "fix", "feed": 8.0}
    h.states.async_set("sensor.preis", "0.25", {"unit_of_measurement": "EUR/kWh"})
    eb._powers = lambda: (0.0, 3600.0, 1800.0, 0.0, 0.0)   # 3,6 kW Bezug, davon 1,8 kW in den Akku
    eb._ts -= 20
    await eb._tick()
    k = eb.query(_tag(), _tag(-1), "day")["kosten"]
    assert k["imp"] == pytest.approx(0.02, rel=0.1) and k["bez"] == pytest.approx(k["imp"] * 0.25) and k["use"] == pytest.approx(k["imp"] / 2)
    # gestern und vorgestern ohne Kosten; Preise nur für gestern
    v = [0.0, 0.0, 2.0, 1.0, 0.0, 1.0, 2.0, 0.0, 1.0, 0.0, 0.0]
    for t in (1, 2):
        eb.hours[_tag(t)] = {"5": list(v)}
        eb.days[_tag(t)] = list(v)
    s = dt_util.start_of_local_day(dt_util.now() - timedelta(days=1)).timestamp()
    h.data[D]["tarif"].hist = {_tag(1): [[s + i * 3600, 3600, 50.0 if i == 5 else 10.0] for i in range(24)]}
    assert await eb.async_nachtrag() == 1
    k = eb.query(_tag(1), _tag(), "day")["kosten"]
    assert k["bez"] == pytest.approx(1.0) and k["ver"] == pytest.approx(0.08) and k["est"] == 0
    assert eb.query(_tag(2), _tag(1), "day")["kosten"]["use"] == 0, "ohne Preis offen, nie mit dem von heute"


async def test_kosten_ueberleben_den_neustart(haus):  # noqa: F811
    eb = haus.h.data[D]["ebuch"]
    from custom_components.fenster_heizung.energiebuch import EnergiebuchManager
    z = [1.0, 0.1, 2.0, 3.0, 1.0, 4.0, 0.0]
    neu = EnergiebuchManager(haus.h)

    async def laden():
        return {"first": 1.0, "hours": {}, "days": {}, "kdays": {_tag(1): z, _tag(2): [1, 2]}, "khours": {_tag(1): {"5": z}}}
    neu._store.async_load = laden
    neu._kern_anmelden = lambda: None
    await neu.async_start()
    assert neu.kdays == {_tag(1): z} and neu.khours[_tag(1)]["5"] == z
    for u in neu._unsubs:
        u()
    assert eb is not neu
