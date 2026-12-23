"""next2 N11b – neue Fähigkeiten in der vollständigen Integration in einem echten Home Assistant."""
from __future__ import annotations

from datetime import timedelta

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, _wasser, haus  # noqa: E402, F401


@pytest.fixture
async def K(haus):  # noqa: F811
    h = haus.h
    haus.druck, haus.post = [], []

    async def press(c):
        haus.druck.append(c.data["entity_id"])

    async def handy(c):
        haus.post.append((c.data.get("title"), c.data.get("message")))
    h.services.async_register("button", "press", press)
    h.services.async_register("notify", "alex", handy)
    h.states.async_set("sensor.netz", "300", {"unit_of_measurement": "W"})
    h.states.async_set("sensor.wm", "1", {"unit_of_measurement": "W"})
    h.states.async_set("button.wm_start", "unknown")
    h.states.async_set("binary_sensor.wm_fern", "on")
    await h.data[D]["general"].async_set({"pv": {"sensor": "sensor.netz", "sign": "import"}})
    W = h.data[D]["wasser"]
    await W.async_set_modules({**W.modules, "gs": {"devices": [{"id": "wm", "name": "Waschmaschine", "ent": "sensor.wm", "thr": 5, "end": 3, "typ": "wasch"}], "notify": ["notify.alex"]}})
    h.data[D]["geraete"].typ["wm"] = 1000.0
    haus.k = h.data[D]["kern"].koennen
    assert haus.k.bereit
    return haus


async def _start(K, start="button.wm_start", bereit="binary_sensor.wm_fern"):
    hp = K.h.data[D]["kern"].hausplan
    await hp.einstellen({"geraete": {"wm": {"start": start, "bereit": bereit}}})


async def test_startet_erst_wenn_der_ueberschuss_haelt(K):
    await _start(K)
    K.k.sonne_setzen("wm", "16:00")
    await K.vor(minutes=6)
    assert not K.druck and "wm" in K.k.sonne                      # 300 W Bezug: warten
    K.h.states.async_set("sensor.netz", "-900", {"unit_of_measurement": "W"})
    await K.vor(minutes=1)
    assert not K.druck                                            # noch keine drei Minuten
    await K.vor(minutes=5)
    assert K.druck == ["button.wm_start"] and not K.k.sonne
    e = next(x for x in K.liste("gs"))
    assert e["titel"] == "Waschmaschine gestartet" and e["gruende"][0]["n"] == "Überschuss" and "900 W" in e["satz"]
    await K.vor(minutes=10)
    assert len(K.druck) == 1                                      # ein Wunsch, ein Start


async def test_spaetestens_zur_uhrzeit_auch_ohne_sonne(K):
    await _start(K)
    t = dt_util.now() + timedelta(minutes=10)
    K.k.sonne_setzen("wm", t.strftime("%H:%M"))
    await K.vor(minutes=8)
    assert not K.druck
    await K.vor(minutes=5)
    assert K.druck == ["button.wm_start"]


async def test_nicht_bereit_meldet_statt_zu_starten(K):
    await _start(K)
    K.h.states.async_set("binary_sensor.wm_fern", "off")
    K.h.states.async_set("sensor.netz", "-2000", {"unit_of_measurement": "W"})
    K.k.sonne_setzen("wm", "16:00")
    await K.vor(minutes=6)
    assert not K.druck and [p[0] for p in K.post] == ["Waschmaschine: nicht gestartet"]


async def test_ohne_fernstart_kommt_eine_erinnerung(K):
    K.h.states.async_set("sensor.netz", "-2000", {"unit_of_measurement": "W"})
    K.k.sonne_setzen("wm", "16:00")
    await K.vor(minutes=6)
    assert not K.druck and [p[0] for p in K.post] == ["Waschmaschine: jetzt starten"]


async def test_abbrechen_und_unbekanntes_geraet(K):
    await _start(K)
    K.k.sonne_setzen("wm", "16:00")
    K.k.sonne_setzen("wm", "")
    K.h.states.async_set("sensor.netz", "-2000", {"unit_of_measurement": "W"})
    await K.vor(minutes=6)
    assert not K.druck and not K.post
    with pytest.raises(ValueError):
        K.k.sonne_setzen("weg", "16:00")


async def test_staende_und_neustart(K):
    g = K.h.data[D]["geraete"]
    g.rlog = [{"d": "wm", "t": i, "kwh": .9, "dur": 6000, "c": .2} for i in range(3)]
    g.sb["wm"] = [20.0, 36000.0]
    s = K.k.stand("gs")
    p = s["geraete"][0]["programme"][0]
    K.k.benennen("wm", p["kwh"], p["dur"], "Eco")
    s = K.k.stand("gs")
    assert s["geraete"][0]["programme"][0]["name"] == "Eco" and s["standby"]["L"][0]["w"] == 2
    await K.k._abend(None)
    assert list(K.k.sb["wm"].values()) == [2.0]
    en, sp = K.k.stand("en"), K.k.stand("sp")
    assert en["grundlast"]["w"] is None and en["bereiche"] == [] and not en["sponsor"] and sp["spanne"] is None
    K.k.sonne_setzen("wm", "16:00")
    await K.k._store.async_save(K.k._daten())
    from custom_components.fenster_heizung.kern.koennen import KoennenDienst
    neu = KoennenDienst(K.h)
    await neu.async_start()
    assert neu.namen["wm"][0]["name"] == "Eco" and "wm" in neu.sonne
    neu.async_stop()


async def test_vorheizen_steht_mit_grund_im_protokoll(K):
    c = K.raum["bad"]
    c._learn = [{"min_per_k": 30, "out": 5, "t": "2027-01-10T06:00:00+01:00"}] * 4                  # 2 K je Stunde
    await K.um(22)
    assert K.soll() == 17
    K.h.states.async_set("climate.bad", "heat", {**K.h.states.get("climate.bad").attributes, "current_temperature": 18.0})
    K.f.move_to(dt_util.now().replace(hour=5, minute=10) + timedelta(days=1))
    await K.vor(minutes=2)
    assert K.soll() == 17                                         # ohne Schalter gilt der Plan
    K.h.data[D].setdefault("layout", {})["labs"] = {"on": ["vh"]}
    await K.vor(minutes=2)
    assert K.soll() == 21
    e = next(x for x in K.liste("fh") if x["a"] == "vorheizen")
    assert "heizt früher" in e["titel"] and [g["n"] for g in e["gruende"]] == ["Raum", "Gelernte Aufheizzeit", "Vorlauf"]


async def test_warmwasser_lernt_ohne_schalter_heizt_aber_nicht(K):
    ww, lab = await _wasser(K), K.h.data[D]["labs"]
    await K.vor(minutes=5)
    assert lab.days and next(iter(lab.days.values()))["n"] >= 4
    assert lab.dz_temp(ww.cfg, dt_util.now()) == 0.0
    s = await lab.snapshot()
    assert not s["dz"]["on"] and len(s["dz"]["mw"]["h"]) == 24 and s["dz"]["rest"] is None
