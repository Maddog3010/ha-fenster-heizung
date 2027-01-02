"""„Jetzt heizen“, „Pause bis morgen früh“ und „Ziel wie der Heizplan“ (heater.py) ohne Home Assistant."""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
from datetime import datetime, timezone

_S = importlib.util.spec_from_file_location("frost_hilfe", pathlib.Path(__file__).with_name("test_frost.py"))
F = importlib.util.module_from_spec(_S)
_S.loader.exec_module(F)
SW = "switch.heizer_wz"


def welt(**cfg):
    hass, gen, mgr, (r,) = F.world(**{"htr_mode": "pv", "htr_watt": 1500, **cfg})
    return hass, gen, mgr, r


def start(r, arg="30"):
    return asyncio.run(r.heater.async_jetzt(arg))


def test_laeuft_ohne_sonne_und_endet_nach_der_zeit():
    hass, _, mgr, r = welt()
    F.run_min(mgr, 5, [r])
    assert not hass.on(SW)
    assert start(r) is None
    F.run_min(mgr, 1, [r])
    assert hass.on(SW) and r.heater.status == "jetzt" and r.heater.attrs()["jetzt"]["ziel"] is False
    assert not r.thermo_calls, "die Heizkörper bleiben an"
    F.run_min(mgr, 28, [r])
    assert hass.on(SW)
    F.run_min(mgr, 2, [r])
    assert not hass.on(SW) and r.heater.jetzt is None and r.heater.status == "wartet"
    assert r.heater.kwh > 0.6 and r.heater.pv_kwh == 0 and r.heater.frost_s == 0


def test_fenster_und_ziel_beenden():
    for was in ("window", "warm", "weg"):
        hass, _, mgr, r = welt()
        assert start(r) is None
        F.run_min(mgr, 2, [r])
        assert hass.on(SW)
        if was == "window":
            r.window = True
        elif was == "warm":
            r.temp = 22.0
        else:
            r.away_temp = 16.0
        F.run_min(mgr, 1, [r])
        assert not hass.on(SW) and r.heater.jetzt is None, was
        r.window, r.temp, r.away_temp = False, 20.0, None
        F.run_min(mgr, 5, [r])
        assert not hass.on(SW), "danach gilt wieder die Automatik"


def test_start_wird_begruendet_abgelehnt():
    for setze, text in (({"window": True}, "Fenster"), ({"temp": 22.5}, "warm genug"), ({"away_temp": 16.0}, "Abwesenheit")):
        _, _, _, r = welt()
        for k, v in setze.items():
            setattr(r, k, v)
        assert text in start(r) and r.heater.jetzt is None
    _, _, _, r = welt()
    assert start(r, "999") == "Laufzeit unbekannt"
    r.temp = None
    assert "Raumtemperatur" in start(r, "ziel")


def test_bis_ziel_hoechstens_zwei_stunden():
    hass, _, mgr, r = welt()
    assert start(r, "ziel") is None
    F.run_min(mgr, 119, [r])
    assert hass.on(SW)
    F.run_min(mgr, 2, [r])
    assert not hass.on(SW)


def test_von_hand_am_geraet_aus_bleibt_aus():
    hass, _, mgr, r = welt()
    start(r)
    F.run_min(mgr, 3, [r])
    hass.s[SW] = F.State("off")
    F.run_min(mgr, 3, [r])
    assert not hass.on(SW) and r.heater.jetzt is None


def test_neustart_setzt_restzeit_fort():
    hass, _, mgr, r = welt()
    start(r)
    F.run_min(mgr, 10, [r])
    asyncio.run(r.heater.async_frost_off())   # Home Assistant wird beendet: nie ohne Regelung weiterlaufen
    assert not hass.on(SW)
    data = r.heater.data()
    r.heater = F.H.HeaterRoom(r)
    r.heater.load(data)
    F.run_min(mgr, 1, [r])
    assert hass.on(SW)
    F.run_min(mgr, 20, [r])
    assert not hass.on(SW)


def test_frost_heizer_geben_netzleistung_ab():
    hass, _, mgr, rooms = F.world(2)
    F.run_min(mgr, 21, rooms)
    assert hass.on(SW) and not hass.on("switch.heizer_bad"), "2000 W reichen für einen"
    assert asyncio.run(rooms[1].heater.async_jetzt("30")) is None
    F.run_min(mgr, 12, rooms)
    assert hass.on("switch.heizer_bad") and not hass.on(SW)


def test_pause_bis_morgen():
    hass, _, mgr, r = welt()
    start(r)
    F.run_min(mgr, 1, [r])
    asyncio.run(r.heater.async_pause(True))
    F.run_min(mgr, 1, [r])
    assert not hass.on(SW) and r.heater.status == "aus"
    assert datetime.fromtimestamp(r.heater.pause_until, timezone.utc).strftime("%d %H:%M") == "11 06:00"
    daten = r.heater.data()
    r.heater = F.H.HeaterRoom(r)
    r.heater.load(daten)
    F.CLOCK.t = r.heater.pause_until - 60
    F.run_min(mgr, .5, [r])
    assert not r.heater.manual_on
    F.run_min(mgr, 1, [r])
    assert r.heater.manual_on and r.heater.pause_until is None
    asyncio.run(r.heater.async_pause(False))
    F.CLOCK.t += 3 * 86400
    F.run_min(mgr, 1, [r])
    assert not r.heater.manual_on, "ohne Ende bleibt die Pause"


def test_ziel_wie_der_heizplan():
    _, _, _, r = welt(htr_plan="on", htr_target=22.0)
    assert r.heater.cfg()["target"] == 22.0, "ohne Heizplan gilt der feste Wert"
    r.plan_target = lambda: 20.5
    assert r.heater.cfg()["target"] == 20.5 and r.heater.attrs()["ziel_plan"] is True
    r.away_temp = 16.0
    assert r.heater.cfg()["target"] == 16.0
    r.cfg["htr_plan"] = "off"
    assert r.heater.cfg()["target"] == 22.0
