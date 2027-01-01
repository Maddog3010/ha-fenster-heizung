"""Modul 18: „So wäre gestern gelaufen“ gegen den echten Recorder."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")


@pytest.fixture(autouse=True)
def _eigene(recorder_mock, enable_custom_integrations):
    yield


async def test_regel_gegen_den_echten_verlauf(recorder_mock, hass):
    """Der Aufruf des Verlaufs passt zu dieser Version von Home Assistant."""
    from types import SimpleNamespace
    from datetime import timedelta
    from unittest.mock import patch
    from homeassistant.util import dt as dt_util
    from homeassistant.components.recorder.history import state_changes_during_period
    from pytest_homeassistant_custom_component.components.recorder.common import async_wait_recording_done
    from custom_components.fenster_heizung.module.licht.manager import Modul
    hass.states.async_set("binary_sensor.m", "on")
    await hass.async_block_till_done()
    hass.states.async_set("binary_sensor.m", "off")
    await async_wait_recording_done(hass)
    morgen = dt_util.now() + timedelta(days=1)
    with patch("custom_components.fenster_heizung.module.licht.manager.dt_util.now", return_value=morgen):
        x = await Modul._probe(SimpleNamespace(hass=hass, _sonne=lambda d: (None, None)), {"id": "x", "t": "motion", "cond": "always", "off_min": 5, "sensors": ["binary_sensor.m"]})
    assert x["probe"] and x["probe"]["n"] == 1 and state_changes_during_period
