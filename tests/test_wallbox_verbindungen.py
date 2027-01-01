"""Modul 8 und die anderen Module: Ladestopp bei Rauchalarm (Modul 11), Unwetter-Vorsorge (Modul 9), Stand für Briefing und Co."""
from __future__ import annotations

import types
from datetime import datetime

import test_wallbox_schutz as Q
import test_wallbox_sim as S


def _ev(**d):
    return types.SimpleNamespace(data=d)


def _alarm(m, art="smoke", name="Rauchmelder Garage"):
    S.run(m._on_sicherheit(_ev(art="alarm", art_melder=art, melder="binary_sensor.rauch", name=name)))


def _meldungen(hass, text):
    return [c for c in hass.services.calls if c[0] == "notify" and text in c[2]["title"]]


def test_rauch_stoppt_sofort_und_bleibt_bis_entwarnung():
    m, box, hass = Q._laedt()
    _alarm(m)
    assert box.frc == 1 and m.want["state"] == "rauch", "ohne auf den nächsten Takt zu warten"
    S.tick(m, 60)
    assert box.frc == 1 and len(_meldungen(hass, "Rauchalarm")) == 1
    S.run(m.async_quick("h1"))
    assert box.frc == 1 and m._quick is None, "auch „1 Stunde voll“ hebt den Stopp nicht auf"
    S.run(m.async_quick("clear"))
    S.tick(m, 2)
    assert m.cfg["alarm"] is None and box.frc == 2 and box.car == 2


def test_rauch_geht_vor_von_hand_und_gegen_erneutes_einschalten():
    m, box, hass = Q._laedt()
    Q._von_hand(m, box)
    _alarm(m, "heat")
    assert box.frc == 1
    box.frc = 2
    S.tick(m, 3)
    assert box.frc == 1


def test_wasser_und_co_stoppen_nicht_und_schalter_aus():
    m, box, hass = Q._laedt()
    _alarm(m, "water")
    _alarm(m, "co")
    assert box.frc == 2 and not m.cfg["alarm"]
    m.cfg["smoke"] = False
    _alarm(m)
    assert box.frc == 2


def test_entwarnung_geht_erst_wenn_kein_melder_mehr_ausloest():
    m, box, hass = Q._laedt()
    st = {"binary_sensor.rauch": {"a": True, "why": ""}}
    hass.data["fenster_heizung"]["sicherheit"] = types.SimpleNamespace(active=lambda: True, st=st, _kind=lambda e: "smoke")
    _alarm(m)
    S.run(m.async_quick("clear"))
    assert m.cfg["alarm"] and box.frc == 1
    st["binary_sensor.rauch"]["a"] = False
    S.run(m.async_quick("clear"))
    assert not m.cfg["alarm"]


def test_fehlalarm_in_modul_11_gibt_wieder_frei():
    m, box, hass = Q._laedt()
    _alarm(m)
    S.run(m._on_sicherheit(_ev(art="verstanden", melder="binary_sensor.rauch", fehlalarm=None)))
    assert m.cfg["alarm"], "nur „Verstanden“ reicht nicht"
    S.run(m._on_sicherheit(_ev(art="verstanden", melder="binary_sensor.rauch", fehlalarm="Toast")))
    assert not m.cfg["alarm"]


def test_stopp_uebersteht_speichern_und_neustart_und_meldet_beim_anstecken():
    m, box, hass = S.make(vehicles=[dict(v) for v in Q.NOW])
    S.tick(m)
    _alarm(m)
    assert not _meldungen(hass, "Rauchalarm"), "ohne Auto keine zweite Meldung"
    S.run(m.async_set({**m.cfg, "alarm": None, "maxA": 10}))
    assert m.cfg["alarm"] and m.cfg["maxA"] == 10, "ein Browser mit altem Stand hebt den Stopp nicht auf"
    m.cfg = S.W.clean_wb(m._store.saved)
    box.plug()
    S.tick(m, 5)
    assert box.frc == 1 and len(_meldungen(hass, "Rauchalarm")) == 1
    S.run(m.async_set({"smoke": False}))
    assert not m.cfg["alarm"]


def test_warum_nicht():
    m, box, hass = Q._laedt()
    assert m.warum_nicht() == ""
    m.regelt = lambda: False
    assert m.warum_nicht() == "Modul 8 ist ausgeschaltet."
    m.cfg["enabled"] = False
    assert m.warum_nicht() == "Die Laderegelung ist aus."


def test_stand_ist_der_des_fahrzeugs():
    v = {**Q.NOW[0], "mode": "pv", "limit": 100, "dep": {"on": True, "soc": 100, "time": "05:00", "days": "all"}}
    m, box, hass = S.make(vehicles=[v], mode="off", planSoc=60, planTime="09:00")

    async def nichts():
        return None
    m.forecast = nichts   # Solar- und Preisprognose brauchen Home Assistant
    Q._haus(hass)
    S.tick(m)
    box.plug()
    S.tick(m, 2)
    k = m.kern_status()
    assert k["modus"] == "pv" and k["ziel"] == 100
    assert datetime.fromisoformat(k["abfahrt"]).hour == 5 and k["bedarf_kwh"] > 20
    assert m.snapshot()["plan"]["need_kwh"] == k["bedarf_kwh"]
    S.run(m.async_quick("h1"))
    assert m.kern_status()["modus"] == "now"
    _alarm(m)
    k = m.kern_status()
    assert k["modus"] == "off" and not k["ladung_faellig"] and m.kern_plan() is None
