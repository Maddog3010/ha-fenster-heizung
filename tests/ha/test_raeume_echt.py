"""next2 N9 – die eine Raumliste in der vollständigen Integration in einem echten Home Assistant: Umzug, Anlegen, Ändern, Löschen, Zurückholen."""
from __future__ import annotations

import pathlib

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.helpers import area_registry as ar, entity_registry as er  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401

BAD, FLUR = "raum_bad_0123456789012345", "raum_flur_0123456789012345"
F = {"device_class": "window"}
PLAN = {"scale": 40, "north": 0, "floors": [{"id": "eg", "n": "EG"}, {"id": "ug", "n": "KG", "k": "keller"}], "bg": {}, "items": [
    {"id": "r1", "fl": "eg", "t": "r", "x": 0, "y": 0, "w": 160, "h": 80, "n": "Bad", "hh": 250},
    {"id": "r2", "fl": "eg", "t": "r", "x": 160, "y": 0, "w": 80, "h": 80, "n": "Diele"},
    {"id": "r3", "fl": "ug", "t": "r", "x": 0, "y": 0, "w": 200, "h": 120, "n": "Heizungskeller"},
    {"id": "f1", "fl": "eg", "t": "f", "x": 60, "y": 78, "w": 40, "h": 4, "b": 100, "hh": 120},
    {"id": "m1", "fl": "ug", "t": "m", "x": 20, "y": 20, "w": 10, "h": 10, "e": "binary_sensor.leck"},
    {"id": "h1", "fl": "ug", "t": "h", "hk": "haupthahn_w", "x": 30, "y": 30, "w": 10, "h": 10}]}


@pytest.fixture
def alt(hass, hass_storage):
    """Vorher: Bereiche in Home Assistant und ein gezeichneter Grundriss aus 2026.12."""
    A, E = ar.async_get(hass), er.async_get(hass)
    bad, flur = A.async_create("Badezimmer"), A.async_create("Flur")
    A.async_create("Gästezimmer")
    for e, a in (("climate.bad", bad), ("binary_sensor.bad", bad), ("climate.flur", flur), ("binary_sensor.flur", flur), ("light.spiegel", bad), ("sensor.bad_t", bad)):
        dom, n = e.split(".")
        E.async_get_or_create(dom, "test", n, suggested_object_id=n)
        E.async_update_entity(e, area_id=a.id)
    E.async_get_or_create("sensor", D, f"{D}_raum_r1_flaeche", suggested_object_id="strom_waerme_raum_bad_flaeche")
    hass_storage[f"{D}_grundriss"] = {"version": 1, "key": f"{D}_grundriss", "data": {"v": 2, "plan": PLAN, "rooms": {"r1": bad.id, "r2": flur.id}, "m1": {}, "meta": {"ent": "1"}}}
    return hass_storage


@pytest.fixture
async def R(alt, haus):  # noqa: F811
    h = haus.h
    for r in ("bad", "flur"):
        h.states.async_set(f"binary_sensor.{r}", "off", {**F, "friendly_name": f"Fenster {r}"})
    h.states.async_set("light.spiegel", "on", {"brightness": 128, "friendly_name": "Spiegel"})
    h.states.async_set("sensor.bad_t", "19.5", {"device_class": "temperature", "unit_of_measurement": "°C"})
    h.states.async_set("binary_sensor.leck", "off", {"device_class": "moisture", "friendly_name": "Wassermelder"})
    await h.async_block_till_done()
    d = h.data[D]["kern"].raeume
    d._frisch()
    d.h = h
    yield d


def nach(d, name):
    return next(r for r in d.liste() if r["name"] == name)


async def test_umzug_fuehrt_drei_listen_zusammen(R, alt):
    bad, flur, keller = nach(R, "Bad"), nach(R, "Flur"), nach(R, "Heizungskeller")
    assert len(R.liste()) == 3
    assert (bad["id"], bad["heizung"], bad["m2"], bad["hoehe"], bad["richtung"]) == ("r1", BAD, 8.0, 250, "S")
    assert (flur["id"], flur["heizung"]) == ("r2", FLUR) and keller["heizung"] == "" and keller["etage"] == "ug"
    assert {(f["art"], f["raum"]) for f in R.d["fragen"]} == {("gleich", "r2"), ("eigen", "r3")}
    assert R.von("binary_sensor.leck") == "r3" and R.von("light.spiegel") == "r1"
    assert R.d["notfall"]["absperren"] == "Wasser: Heizungskeller"
    p = pathlib.Path(R.h.config.path("strom_waerme_sicherung"))
    assert "Heizungskeller" in (p / f"{R.d['sicherung']}.svg").read_text() and (p / f"{R.d['sicherung']}.json").exists()
    assert alt[f"{D}_grundriss"]["data"]["plan"] == PLAN   # der alte Speicher bleibt für die Rückkehr


async def test_fragen_beantworten(R):
    await R.umzug_antwort({"g_r2": False, "e_r3": False})
    assert sorted(r["name"] for r in R.liste()) == ["Bad", "Diele", "Flur"] and not R.d["fragen"]
    assert nach(R, "Flur")["heizung"] == FLUR and nach(R, "Diele")["heizung"] == ""


async def test_raum_sensoren_behalten_kennung_und_namen(R):
    await R.h.async_block_till_done()
    from custom_components.fenster_heizung import raum_sensoren
    raum_sensoren.poke(R.h)
    from datetime import timedelta
    from homeassistant.util import dt as dt_util
    from pytest_homeassistant_custom_component.common import async_fire_time_changed
    async_fire_time_changed(R.h, dt_util.utcnow() + timedelta(seconds=5))
    await R.h.async_block_till_done()
    assert R.h.states.get("sensor.strom_waerme_raum_bad_flaeche").state == "8.0"
    assert R.h.states.get("sensor.strom_waerme_raum_bad_temperatur").state == "19.5"


async def test_stand_und_karten(R):
    s = await R.stand()
    b = next(r for r in s["raeume"] if r["id"] == "r1")
    assert b["w"]["t"] == 19.5 and b["w"]["soll"] == 21.0 and b["w"]["an"] == 1 and b["w"]["note"] and s["note"]
    assert next(r for r in s["raeume"] if r["id"] == "r3")["w"]["note"] is None   # ohne Heizung keine Note
    R.h.states.async_set("binary_sensor.bad", "on", {**F, "friendly_name": "Fenster bad"})
    await R.h.async_block_till_done()
    s = await R.stand()
    b = next(r for r in s["raeume"] if r["id"] == "r1")
    assert b["w"]["offen"] == ["binary_sensor.bad"] and b["lage"]["titel"] == "Bad ist zu kühl"
    k = {x["titel"]: x for x in (await R.karten("r1"))["karten"]}
    assert k["Fenster"]["zeilen"][0]["w"] == "offen" and k["Licht"]["zeilen"][0]["ent"] == "light.spiegel" and "Heizung" in k


async def test_anlegen_mit_heizung_erzeugt_genau_einen_eintrag(R):
    h = R.h
    d = await R.anlegen_daten()
    assert [v["name"] for v in d["vorschlaege"]] == ["Gästezimmer"]
    h.states.async_set("climate.gast", "heat", {"temperature": 18, "current_temperature": 17})
    await h.async_block_till_done()
    vor, n = len(h.config_entries.async_entries(D)), len(R.liste())
    rid = await R.speichern({"name": "Gästezimmer", "bereich": d["vorschlaege"][0]["bereich"], "etage_neu": "Obergeschoss", "m2": 14, "richtung": "W", "geraete": ["climate.gast"]}, "Alex")
    await h.async_block_till_done()
    r = R.raum(rid)
    e = h.config_entries.async_get_entry(r["heizung"])
    assert len(h.config_entries.async_entries(D)) == vor + 1 and len(R.liste()) == n + 1
    assert e.title == "Gästezimmer" and {**e.data, **e.options}["thermostats"] == ["climate.gast"] and e.state.value == "loaded"
    assert next(x for x in R.d["etagen"] if x["id"] == r["etage"])["name"] == "Obergeschoss"


async def test_anlegen_ohne_heizung_kommt_nicht_in_modul_1(R):
    vor = len(R.h.config_entries.async_entries(D))
    rid = await R.speichern({"name": "Garage", "geraete": []})
    assert R.raum(rid)["heizung"] == "" and len(R.h.config_entries.async_entries(D)) == vor
    from custom_components.fenster_heizung.kern.raeume import RaumFehler
    with pytest.raises(RaumFehler):
        await R.speichern({"name": "garage"})


async def test_umbenennen_und_geraete_aendern(R):
    h = R.h
    h.states.async_set("binary_sensor.bad2", "off", {**F, "friendly_name": "Dachfenster"})
    await R.speichern({"id": "r1", "name": "Bad oben", "geraete": ["climate.bad", "binary_sensor.bad", "binary_sensor.bad2"]})
    await h.async_block_till_done()
    e = h.config_entries.async_get_entry(BAD)
    c = {**e.data, **e.options}
    assert e.title == "Bad oben" and c["window_sensors"] == ["binary_sensor.bad", "binary_sensor.bad2"] and c["thermostats"] == ["climate.bad"]
    assert R.von("light.spiegel") == "" and R.d["zu"]["light.spiegel"] == "-"
    assert er.async_get(h).async_get("light.spiegel").area_id   # in Home Assistant unverändert
    h.config_entries.async_update_entry(e, title="Bad")   # umbenannt in Home Assistant
    await h.async_block_till_done()
    assert R.raum("r1")["name"] == "Bad"


async def test_loeschen_und_zurueckholen(R):
    h = R.h
    n = R.nutzung("r1")
    assert not n["letzter"] and n["weg"]
    await R.loeschen("r1", "Alex")
    await h.async_block_till_done()
    e = h.config_entries.async_get_entry(BAD)
    assert e.disabled_by is not None and R.raum("r1") is None and len(R.liste()) == 2
    assert h.data[D]["bs_owner"] == FLUR   # gemeinsame Sensoren laufen beim anderen Raum weiter
    from custom_components.fenster_heizung.kern.raeume import RaumFehler
    with pytest.raises(RaumFehler, match="letzte Raum"):
        await R.loeschen("r2")
    await R.zurueckholen("r1")
    await h.async_block_till_done()
    assert e.disabled_by is None and e.state.value == "loaded" and R.raum("r1")["heizung"] == BAD and len(R.liste()) == 3


async def test_loeschen_waehrend_der_pause_laesst_die_heizung_nicht_aus(R):
    h = R.h
    c = h.config_entries.async_get_entry(BAD).runtime_data
    h.states.async_set("binary_sensor.bad", "on", F)
    await h.async_block_till_done()
    await c._pause() if hasattr(c, "_pause") else None
    if not c.active:   # Verzögerung abwarten
        from datetime import timedelta
        from homeassistant.util import dt as dt_util
        from pytest_homeassistant_custom_component.common import async_fire_time_changed
        async_fire_time_changed(h, dt_util.utcnow() + timedelta(seconds=70))
        await h.async_block_till_done()
    assert c.active and h.states.get("climate.bad").state == "off"
    await R.loeschen("r1")
    await h.async_block_till_done()
    assert h.states.get("climate.bad").state == "heat"


async def test_papierkorb_nach_30_tagen(R):
    h = R.h
    await R.loeschen("r1")
    await h.async_block_till_done()
    R.d["weg"][0]["t"] -= 29 * 86400
    await R._taeglich()
    assert h.config_entries.async_get_entry(BAD) is not None
    R.d["weg"][0]["t"] -= 2 * 86400
    await R._taeglich()
    await h.async_block_till_done()
    assert h.config_entries.async_get_entry(BAD) is None and not R.d["weg"] and len(R.liste()) == 2


async def test_ohne_alten_plan(haus):  # noqa: F811
    d = haus.h.data[D]["kern"].raeume
    assert sorted(r["name"] for r in d.liste()) == ["Bad", "Flur"] and not d.d["fragen"] and not d.d["sicherung"]


async def test_grundriss_kommt_aus_dem_alten_plan_und_laesst_sich_aendern(R):
    bad, keller = nach(R, "Bad"), nach(R, "Heizungskeller")
    assert R.d["rissda"] and bad["riss"]["p"] == [[0, 0], [400, 0], [400, 200], [0, 200]]
    assert [(e["t"], e["w"], e["b"]) for e in bad["riss"]["el"]] == [("f", 2, 100)]
    assert [e["e"] for e in keller["riss"]["el"] if e["t"] == "g"] == ["binary_sensor.leck"]
    await R.riss(bad["id"], {"p": [[0, 0], [500, 0], [500, 200], [0, 200]], "el": bad["riss"]["el"]})
    assert nach(R, "Bad")["m2"] == 10.0 and next(r for r in (await R.stand())["raeume"] if r["name"] == "Bad")["riss"]["p"][1] == [500, 0]
    e = R.hass.config_entries.async_get_entry(BAD)
    assert {**e.data, **e.options}["room_area"] == 10.0          # Modul 1 rechnet mit der gezeichneten Fläche
    await R.speichern({"id": bad["id"], "name": "Bad", "m2": 99, "richtung": "N"})
    assert nach(R, "Bad")["m2"] == 10.0 and nach(R, "Bad")["riss"]["p"][1] == [500, 0]
    with pytest.raises(ValueError):
        await R.riss(bad["id"], {"p": [[0, 0], [300, 300], [300, 0], [0, 300]]})
    await R.riss(bad["id"], None)
    assert nach(R, "Bad")["riss"] is None and nach(R, "Bad")["m2"] == 10.0


async def test_grundriss_auch_nach_schon_erfolgtem_umzug(R):
    """Wer 2027.1.1n4 schon installiert hat, bekommt die Umrisse beim nächsten Start. Eigenes bleibt."""
    for r in R.d["raeume"]:
        r["riss"] = None
    eigen = {"p": [[0, 0], [300, 0], [300, 300], [0, 300]], "el": []}
    nach(R, "Heizungskeller")["riss"] = eigen
    R.d["rissda"] = False
    await R._store.async_save(R.d)
    from custom_components.fenster_heizung.kern.raeume import RaumDienst
    neu = RaumDienst(R.hass)
    await neu.async_start()
    assert nach(neu, "Bad")["riss"]["p"][1] == [400, 0] and nach(neu, "Heizungskeller")["riss"] == eigen and neu.d["rissda"]
    neu.async_stop()
