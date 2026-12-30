"""Energiebuch: Hausfluss-Kacheln aus der echten Langzeitstatistik von Home Assistant (eigene Datei: der Recorder muss vor Home Assistant starten)."""
from __future__ import annotations

from datetime import timedelta
from types import SimpleNamespace

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402


@pytest.fixture(autouse=True)
def _eigene(recorder_mock, enable_custom_integrations):
    yield


async def test_kacheln_aus_dem_echten_recorder(recorder_mock, hass):
    """Leistung (kW) und Zähler (Wh) aus der echten Langzeitstatistik, umgerechnet in kWh."""
    from homeassistant.components.recorder.models import StatisticMeanType
    from homeassistant.components.recorder.statistics import async_import_statistics
    from pytest_homeassistant_custom_component.components.recorder.common import async_wait_recording_done

    from custom_components.fenster_heizung.energiebuch_module import kacheln_nachtragen
    await hass.config.async_set_time_zone("Europe/Berlin")
    a = dt_util.as_utc(dt_util.start_of_local_day(dt_util.now() - timedelta(days=3)))
    d = dt_util.as_local(a).strftime("%Y-%m-%d")
    meta = {"source": "recorder", "name": None}
    async_import_statistics(hass, {**meta, "statistic_id": "sensor.p", "unit_of_measurement": "kW", "unit_class": "power", "mean_type": StatisticMeanType.ARITHMETIC, "has_sum": False},
                            [{"start": a + timedelta(hours=i), "mean": 0.1, "min": 0.1, "max": 0.1} for i in range(4)])
    async_import_statistics(hass, {**meta, "statistic_id": "sensor.z", "unit_of_measurement": "Wh", "unit_class": "energy", "mean_type": StatisticMeanType.NONE, "has_sum": True},
                            [{"start": a + timedelta(hours=i - 1), "state": 500.0 * i, "sum": 500.0 * i} for i in range(5)])
    await async_wait_recording_done(hass)
    eb = SimpleNamespace(hours={d: {str(x): [0.0, 0.0, 1.0] + [0.0] * 8 for x in range(4)}}, khours={d: {str(x): [0.3, 0, 0.3, 1.0, 0, 1.0, 0] for x in range(4)}},
                         kdays={d: [1.2, 0, 1.2, 4.0, 0, 4.0, 0]}, kacheln={}, kacheln_offen={})
    q = [{"key": "sensor.p", "ents": ["sensor.p"], "art": "leistung"}, {"key": "sensor.z", "ents": ["sensor.z"], "art": "energie"}]
    assert await kacheln_nachtragen(hass, eb, [d], q) == 2
    assert eb.kacheln[d]["sensor.p"] == pytest.approx([0, 0, 0.4, 0.12]) and eb.kacheln[d]["sensor.z"] == pytest.approx([0, 0, 2.0, 0.6])
