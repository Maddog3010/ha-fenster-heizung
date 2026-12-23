"""next2 N17 – Fehler-Check in der vollständigen Integration in einem echten Home Assistant."""
from __future__ import annotations

import json
from datetime import timedelta

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.core import Context  # noqa: E402
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401

ALLE_AN = ("ww", "en", "gs", "ev", "wx", "ga", "sf", "dt", "wa", "sp", "mu", "li", "ef", "abrechnung", "saugroboter")


@pytest.fixture
async def F(haus):  # noqa: F811
    h = haus.h
    h.config.components.add("recorder")
    h.states.async_set("sensor.netz", "300", {"unit_of_measurement": "W", "state_class": "measurement", "friendly_name": "Zähler Keller"})
    h.states.async_set("sensor.wm", "1", {"unit_of_measurement": "W", "friendly_name": "Steckdose Waschküche"})
    h.states.async_set("light.flur", "unavailable", {"friendly_name": "Lampe Flur"})
    h.states.async_set("vacuum.robi", "docked", {"friendly_name": "Robi"})
    h.states.async_set("calendar.abfall", "off", {"friendly_name": "Abfall"})
    h.states.async_set("binary_sensor.rauch", "unavailable", {"device_class": "smoke", "friendly_name": "Rauchmelder Kinderzimmer"})
    await h.data[D]["general"].async_set({"pv": {"sensor": "sensor.netz", "sign": "import"}})
    W = h.data[D]["wasser"]
    await W.async_set_modules({**W.modules, "on": {**(W.modules.get("on") or {}), **{k: True for k in ALLE_AN}},
                               "gs": {"devices": [{"id": "wm", "name": "Waschmaschine", "ent": "sensor.wm", "thr": 5, "end": 3, "typ": "wasch"}], "notify": ["notify.altes_handy"]}})
    await h.async_block_till_done()
    haus.fc = h.data[D]["fehlercheck"]
    haus.fc.start -= 7200
    return haus


def _g(r, k):
    return next(g for g in r["glieder"] if g["k"] == k)


def _t(r):
    return " | ".join(f["text"] for g in r["glieder"] for f in g["funde"])


async def test_jede_auswahl_laeuft_durch(F):
    from custom_components.fenster_heizung.kern import fehlercheck_katalog as K
    n = 0
    for m in ["", *K.MODULE]:
        for g, _t1, _i, L in K.gruppen(m):
            for kid, text, _b, _w in L:
                r = await F.fc.pruefen(m, g, kid)
                assert r["problem"]["text"] == text
                assert not [x for x in r["offen"] if "abgebrochen" in x], (m, g, kid, r["offen"])
                n += 1
    for m in ("fh", "gs"):
        for ort in F.fc.orte(m):
            for kid, *_ in K.MODULE[m]:
                r = await F.fc.pruefen(m, "mod", kid, ort["id"])
                assert not [x for x in r["offen"] if "abgebrochen" in x], (m, kid, r["offen"])
    for m in ["", *K.MODULE, *K.ENTWURF]:
        r = await F.fc.pruefen(m, "", "unklar")
        assert not [x for x in r["offen"] if "abgebrochen" in x], (m, r["offen"])
    assert n > 143


async def test_thermostat_folgt_nicht(F):
    dg = F.h.data[D]["diag"]
    raum = F.fc.orte("fh")[0]
    assert raum["n"] == "Bad"
    dg.expect("climate.bad", temperature=25)
    dg._timers.pop("climate.bad")()
    dg._verify("climate.bad")
    r = await F.fc.pruefen("fh", "mod", "ventil_zu", raum["id"])
    assert r["ergebnis"]["art"] == "geraet" and "gesendet 25,0 °C, gemeldet 21,0 °C" in r["ergebnis"]["fund"], r["ergebnis"]
    assert r["problem"]["ort"] == "Bad"
    b = F.fc.bericht(r["id"])
    js = json.dumps(b, ensure_ascii=False)
    assert "Bad" not in js.replace("Badezimmer", "") and "climate.bad" not in js and "Raum A" in js and "Thermostat 1" in js
    assert "Bad" in json.dumps(F.fc.bericht(r["id"], echt=True), ensure_ascii=False)


async def test_grenze_am_thermostat(F):
    s = F.h.states.get("climate.bad")
    F.h.states.async_set("climate.bad", "heat", {**s.attributes, "max_temp": 19})
    r = await F.fc.pruefen("fh", "mod", "nicht_warm", F.fc.orte("fh")[0]["id"])
    if (F.h.config_entries.async_get_entry(F.fc.orte("fh")[0]["id"]).runtime_data.rt.diag()["ziel"] or 0) > 19:
        assert r["ergebnis"]["art"] == "einstellung" and "erlaubt nur" in _t(r)


async def test_meldedienst_fehlt(F):
    r = await F.fc.pruefen("gs", "mod", "erinnerung", "wm")
    assert r["ergebnis"]["art"] == "einstellung" and "gibt es nicht mehr" in r["ergebnis"]["fund"]
    assert r["problem"]["ort"] == "Waschmaschine"
    assert "Waschmaschine" not in json.dumps(F.fc.bericht(r["id"]), ensure_ascii=False)


async def test_eingriff_von_aussen(F):
    s = F.h.states.get("climate.bad")
    F.h.states.async_set("climate.bad", "heat", {**s.attributes, "temperature": 12}, context=Context(user_id="abc"))
    r = await F.fc.pruefen("fh", "mod", "heizplan", F.fc.orte("fh")[0]["id"])
    assert "durch eine Person" in _t(r)


async def test_melder_und_lampe(F):
    r = await F.fc.pruefen("sf", "mod", "weg")
    assert r["ergebnis"]["art"] == "geraet" and "Rauchmelder Kinderzimmer" in _t(r)
    assert "Kinderzimmer" not in json.dumps(F.fc.bericht(r["id"]), ensure_ascii=False)
    r = await F.fc.pruefen("li", "mod", "reagiert_nicht")
    assert "Lampe Flur ist nicht erreichbar" in _t(r)


async def test_liest_nur(F):
    from pytest_homeassistant_custom_component.common import async_capture_events
    ruf = async_capture_events(F.h, "call_service")
    W = F.h.data[D]["wasser"]
    vor = json.dumps(W.modules, sort_keys=True, default=str)
    await F.fc.pruefen("", "", "unklar")
    await F.fc.uebersicht()
    assert not ruf and json.dumps(W.modules, sort_keys=True, default=str) == vor


async def test_senden_und_anhaengen(F, monkeypatch):
    sup = F.h.data[D]["support"]
    sup.privacy = 2
    post = []

    async def call(pfad, body):
        post.append((pfad, body))
        return {"ok": True, "id": "a1b2c3d4e5", "ts": 1, "n": 2}
    monkeypatch.setattr(sup, "_call", call)
    r = await F.fc.pruefen("gs", "mod", "erinnerung", "wm")
    out = await F.fc.senden(r["id"], zusatz="Seit gestern")
    assert out["ok"] and post[0][0].endswith("/new")
    b = post[0][1]
    assert b["cat"] == "fehler" and b["diag"]["fehlercheck"]["id"] == r["id"] and b["text"].endswith("Seit gestern") and len(b["text"]) <= 2000
    assert "Waschmaschine" not in json.dumps(b, ensure_ascii=False)
    assert F.fc.katalog()["offen"]["gs.erinnerung"]["id"] == "a1b2c3d4e5"
    out = await F.fc.senden(r["id"], tid="a1b2c3d4e5")
    assert out["ok"] and post[1][0].endswith("/reply") and post[1][1]["diag"]["fehlercheck"]["id"] == r["id"]


async def test_diagnose_download(F):
    from custom_components.fenster_heizung.diagnostics import async_get_config_entry_diagnostics
    d = await async_get_config_entry_diagnostics(F.h, F.h.config_entries.async_entries(D)[0])
    js = json.dumps(d["fehlercheck"], ensure_ascii=False)
    assert d["fehlercheck"]["glieder"] and len(js) <= 40_000 and "Bad" not in js and "Alex" not in js


async def test_rueckblick_nennt_was_fehlt(F):
    r = await F.fc.pruefen("fh", "mod", "nicht_warm", F.fc.orte("fh")[0]["id"], "tag", (dt_util.utcnow() - timedelta(days=2)).timestamp())
    assert any("von damals" in x for x in r["offen"]) and r["problem"]["wann"].startswith("am ")


async def test_nicht_eingerichtet_ist_ein_fund(F):
    for a, text in ((("ww", "mod", "nicht_warm"), "Erzeuger ist nicht eingerichtet"), (("ev", "mod", "laedt_nicht"), "keine Wallbox"), (("mu", "mod", "fehlt"), "kein Kalender")):
        r = await F.fc.pruefen(*a)
        assert r["ergebnis"]["art"] == "einstellung" and text in r["ergebnis"]["fund"], r["ergebnis"]


async def test_personen_ohne_module(F):
    r = await F.fc.pruefen("", "spo", "person")
    assert "Alex: zu Hause" in _t(r) and "Wallbox" not in _t(r) and "Rauchmelder" not in _t(r)
    assert "Alex" not in json.dumps(F.fc.bericht(r["id"]), ensure_ascii=False)
