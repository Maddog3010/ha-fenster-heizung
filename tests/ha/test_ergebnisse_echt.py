"""next2 N11 – Meldestelle, Bericht und Ziele in der vollständigen Integration in einem echten Home Assistant."""
from __future__ import annotations

from datetime import timedelta

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401

A, B = "notify.mobile_app_alex", "notify.mobile_app_kim"


@pytest.fixture
async def M(haus):  # noqa: F811
    haus.post = []

    def dienst(n):
        async def f(c):
            haus.post.append((n, c.data.get("title"), c.data.get("message")))
        return f
    for n in ("mobile_app_alex", "mobile_app_kim"):
        haus.h.services.async_register("notify", n, dienst(n))
    haus.m = haus.h.data[D]["kern"].meldungen
    return haus


async def _fertig(M):
    await M.h.async_block_till_done()


async def test_bestehende_installation_wird_einmal_gefragt(M):
    m = M.m
    assert m.bereit
    m.cfg = {**m.cfg, "gefragt": False, "ruhe": {**m.cfg["ruhe"], "an": False}}
    assert m.stand()["frage"]
    await m.ruhe(True)
    assert not m.stand()["frage"] and m.cfg["ruhe"]["an"]


async def test_auto_meldung_wer_bekommt_was(M):
    w = M.h.data[D]["wallbox"]
    w.cfg["notify"] = {**w.cfg["notify"], "start": True, "to": [A]}
    assert M.m.heute("auto") == [A]
    await M.m.einstellen({"ruhe": {"an": False}, "wer": {"auto": {A: True, B: True}}})
    assert M.m.cfg["wer"] == {"auto": {B: True}}          # A bekommt sie schon aus Modul 8
    await w._notify("start", "Ladung gestartet", "ID.4 lädt")
    await _fertig(M)
    assert [x[0] for x in M.post] == ["mobile_app_alex", "mobile_app_kim"]
    await w._notify("start", "Ladung gestartet", "ID.4 lädt")
    await _fertig(M)
    assert len(M.post) == 2                                # dasselbe nicht doppelt
    v = M.m.stand()["verlauf"][0]
    assert v["art"] == "auto" and v["an"] == ["Alex", "Kim"]


async def test_ruhezeit_haelt_zurueck_und_alarm_kommt_sofort(M):
    w, s = M.h.data[D]["wallbox"], M.h.data[D]["sicherheit"]
    w.cfg["notify"] = {**w.cfg["notify"], "start": True, "goal": True, "long": True, "to": [A]}
    s.cfg["notify"] = {**s.cfg["notify"], "alarm": True, "to": [A]}
    await M.um(22, 30)
    await M.m.einstellen({"ruhe": {"an": True, "von": "22:00", "bis": "06:30"}})
    for k in ("start", "goal", "long"):
        await w._notify(k, f"Titel {k}", "Text")
    await s._notify("alarm", "ALARM: Rauch", "Küche hat ausgelöst.")
    await _fertig(M)
    assert [x[1] for x in M.post] == ["ALARM: Rauch"] and M.m.stand()["warten"] == 3
    M.f.move_to(dt_util.now().replace(hour=6, minute=30, second=30) + timedelta(days=1))
    await M.m._takt()
    await _fertig(M)
    assert len(M.post) == 2 and M.post[1][1] == "3 Meldungen aus der Ruhezeit" and "Titel goal" in M.post[1][2] and M.m.stand()["warten"] == 0


async def test_letzter_alarm_empfaenger_laesst_sich_nicht_abschalten(M):
    s = M.h.data[D]["sicherheit"]
    s.cfg["notify"] = {**s.cfg["notify"], "alarm": True, "to": [A]}
    await M.m.einstellen({"wer": {"alarm": {A: False}}})
    await s._notify("alarm", "ALARM: CO", "Flur")
    await _fertig(M)
    assert M.post == [("mobile_app_alex", "ALARM: CO", "Flur")]


async def test_fenster_nur_eine_meldung_aus_zwei_modulen(M):
    en = M.h.config_entries.async_get_entry("raum_bad_0123456789012345")
    M.h.config_entries.async_update_entry(en, options={**en.options, "notify_after": 2, "notify_service": [A]})
    await _fertig(M)
    wx = M.h.data[D]["wetter"]
    wx.cfg["notify"] = {**wx.cfg["notify"], "to": [A]}
    M.h.states.async_set("binary_sensor.bad", "on", {"friendly_name": "Fenster Bad"})
    await wx._notify("", "Es regnet: Fenster offen", "Fenster Bad", "wet_win", 1, False, ["fenster:Fenster Bad"])
    await M.vor(minutes=4)
    assert [x[1] for x in M.post] == ["Es regnet: Fenster offen"]


async def test_bericht_ziele_und_monatsmeldung(M):
    k = M.h.data[D]["kern"].ergebnisse
    eb = M.h.data[D]["ebuch"]
    heute = dt_util.now().date()                          # 13.01.2027
    for i in range(1, 60):
        eb.days[(heute - timedelta(days=i)).isoformat()] = [3.0, 1.0, 6.0, 1.0, 1.0, 5.0, 6.0, 1.0, 1.0, 0.0, 0.0]
    M.h.data[D]["haus"].data["price"] = {**(M.h.data[D]["haus"].data.get("price") or {}), "price": 30, "feed": 8}
    s = k.stand("2026-12")
    assert s["b"]["name"] == "Dezember 2026" and s["b"]["s"]["tage"] == 31 and s["b"]["s"]["sonne"] == 40, s["b"]
    assert s["b"]["s"]["kosten"] == pytest.approx(31 * (6 * 0.30 - 0.08), abs=0.1)
    if not k.sponsor():
        with pytest.raises(ValueError):
            await k.ziel({"art": "sonne", "wert": 35, "ym": "2027-01"})
    k.sponsor = lambda: True
    await k.ziel({"art": "sonne", "wert": 35, "ym": "2027-01"})
    z = k.stand()["ziele"]
    assert z[0]["lage"] == "gut" and z[0]["ist"] == 40 and k.stand()["vorschlag"]["sonne"]["2027-01"]["wert"] == 42
    M.f.move_to(dt_util.now().replace(month=2, day=1, hour=8, minute=0, second=30))
    await k._monat(dt_util.now())
    await _fertig(M)
    assert M.post == []                                    # niemand hat ihn bestellt
    k.gemeldet = ""
    await M.m.einstellen({"wer": {"monat": {B: True}}})
    await k._monat(dt_util.now())
    await k._monat(dt_util.now())
    await _fertig(M)
    assert [x[:2] for x in M.post] == [("mobile_app_kim", "Dein Bericht für Januar")]


async def test_note_und_kosten_je_stunde(M):
    k, eb = M.h.data[D]["kern"].ergebnisse, M.h.data[D]["ebuch"]
    M.h.data[D]["haus"].data["price"] = {**(M.h.data[D]["haus"].data.get("price") or {}), "price": 30, "feed": 8}
    d = dt_util.now().strftime("%Y-%m-%d")
    eb.hours[d] = {"8": [0, 0, 2.0, 0, 0, 0, 2.0, 0, 0, 0, 0]}
    await k._stunde(dt_util.now())                         # 9 Uhr: zählt die Stunde ab 8
    assert k.tage[d]["eur"] == pytest.approx(0.6)
    k.gespart(0.4)
    assert k.werte()[d]["spar"] == 0.4
