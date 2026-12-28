"""Größe des Akkus (Einstellungen › Module › Energie) kommt sofort im Hausplan an."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_hausplan_echt import P  # noqa: E402, F401
from test_protokoll_echt import D, haus  # noqa: E402, F401


def _fehlt(p):
    return any(f["t"] == "Größe des Akkus" for f in p.fehlt)


async def _speicher(P, **mehr):  # noqa: F811
    h = P.haus.h
    h.data[D]["kern"].ist_max = lambda: True   # Haus-Werte gibt es im Kern nur mit Sponsor Max
    h.states.async_set("sensor.laden", "0", {"unit_of_measurement": "W"})
    h.states.async_set("sensor.entladen", "0", {"unit_of_measurement": "W"})
    h.states.async_set("sensor.soc", "43", {"unit_of_measurement": "%"})
    W = h.data[D]["wasser"]
    en = W.modules["energy"]
    await h.data[D]["haus"].async_set({"soc": "sensor.soc"})
    await W.async_set_modules({**W.modules, "energy": {**en, "bmode": "two", "ent": {**en["ent"], "bchg": "sensor.laden", "bdis": "sensor.entladen"}, "batn": "Zendure", **mehr}})
    await h.async_block_till_done()


async def test_eingetragene_groesse_kommt_sofort_an(P):  # noqa: F811
    await _speicher(P, bcap=0)
    await P.rechnen()
    assert _fehlt(P)
    await _speicher(P, bcap=5.76)
    await P.haus.h.async_block_till_done()
    assert not _fehlt(P), (P.haus.h.data[D]['haus'].data['energy'], P._kern()._akku())
    assert P.ein["akku"] == {"soc": 43.0, "cap": 5.76}


async def test_ohne_eintrag_zaehlt_die_groesse_aus_modul_13(P, monkeypatch):  # noqa: F811
    b = P.haus.h.data[D]["batterie"]
    monkeypatch.setattr(b, "cap", lambda: 7.68)
    await _speicher(P, bcap=0)
    assert not _fehlt(P) and P.ein["akku"]["cap"] == 7.68
