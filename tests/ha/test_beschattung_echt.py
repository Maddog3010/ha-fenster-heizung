"""Modul 6 in der vollständigen Integration in einem echten Home Assistant, mit nachgebauten Antrieben."""
from __future__ import annotations

import time
from unittest.mock import patch

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.core import ServiceCall  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401

K, T, Z = "cover.kueche", "cover.terrassentuer", "cover.bad_ohne_prozent"


@pytest.fixture
async def R(haus):  # noqa: F811
    h = haus.h
    S = h.states.async_set
    S(K, "open", {"current_position": 100, "supported_features": 15, "device_class": "shutter", "friendly_name": "Rollladen Küche"})
    S(T, "open", {"current_position": 100, "supported_features": 15, "device_class": "shutter", "friendly_name": "Rollladen Terrassentür"})
    S(Z, "open", {"supported_features": 11, "friendly_name": "Rollo Bad"})
    S("cover.garagentor", "closed", {"supported_features": 3, "friendly_name": "Garagentor"})
    S("binary_sensor.terrasse", "off", {"device_class": "door"})
    sp = []

    async def fahr(c: ServiceCall):
        for e in [c.data["entity_id"]] if isinstance(c.data["entity_id"], str) else c.data["entity_id"]:
            sp.append((e, c.service, c.data.get("position")))
            st = h.states.get(e)
            a = dict(st.attributes)
            if e in b.klemmt or c.service == "stop_cover":
                continue
            p = {"open_cover": 100, "close_cover": 0}.get(c.service, c.data.get("position"))
            if "current_position" in a:
                a["current_position"] = p
            S(e, "open" if p else "closed", a, context=c.context)

    for s in ("open_cover", "close_cover", "stop_cover", "set_cover_position"):
        h.services.async_register("cover", s, fahr)
    h.data[D]["wasser"].modules["on"]["rb"] = True
    b = h.data[D]["beschattung"]
    b.sp, b.haus, b.S, b.klemmt = sp, haus, S, set()
    b.wetterlage = [False, False, 15.0]
    with patch("custom_components.fenster_heizung.beschattung.PROBE_S", 0), patch("custom_components.fenster_heizung.beschattung.VERSATZ_S", 0), patch.object(b, "_wetter", lambda: tuple(b.wetterlage)):
        await b.tun("einstellen", {"laeden": [{"e": K}, {"e": T, "tuer": True, "kontakt": "binary_sensor.terrasse"}, {"e": Z}]})
        yield b


async def geprueft(b, *E):
    for e in E or (K, T, Z):
        r = await b.tun("probe", {"e": e})
        await b.tun("probe_antwort", {"e": e, "sah": "runter" if r["runter"] else "hoch"})
        await b.tun("fahren", {"e": e, "ziel": 0})
    await b.haus.h.async_block_till_done()
    await b.haus.vor(seconds=30)
    b.sp.clear()


async def test_auswahl_ohne_tore(R):
    G = R.gefunden()
    assert [x["e"] for x in G if not x["da"]] == [] and "cover.garagentor" not in [x["e"] for x in G]
    assert next(x for x in G if x["e"] == T)["tuer"]
    with pytest.raises(ValueError, match="Tore"):
        await R.tun("einstellen", {"laeden": [{"e": "cover.garagentor"}]})
    with pytest.raises(ValueError, match="nicht ausgewählt"):
        await R.tun("fahren", {"e": "cover.garagentor", "ziel": 0, "trotzdem": True})
    assert R.sp == []


async def test_ohne_fahrprobe_faehrt_nichts(R):
    with pytest.raises(ValueError, match="Fahrprobe"):
        await R.tun("fahren", {"e": K, "ziel": 100, "trotzdem": True})
    assert (await R.tun("alle", {"ziel": "zu"}))["ok"] == 0 and R.sp == []
    await R.tun("einstellen", {"laeden": [{"e": K, "probe": "ok"}]})      # die Probe lässt sich nicht einfach behaupten
    assert R.cfg["laeden"][0]["probe"] == ""


async def test_fahren_und_schatten(R):
    await geprueft(R)
    await R.tun("fahren", {"e": K, "ziel": "schatten"})
    await R.haus.h.async_block_till_done()
    assert R.sp == [(K, "set_cover_position", 30)]
    s = next(x for x in R.snapshot()["laeden"] if x["e"] == K)
    assert s["zu"] == 70 and s["faehrt"] == 70
    await R.haus.vor(seconds=30)
    assert next(x for x in R.snapshot()["laeden"] if x["e"] == K)["faehrt"] is None and not R.fehler


async def test_andersherum(R):
    r = await R.tun("probe", {"e": K})
    await R.tun("probe_antwort", {"e": K, "sah": "hoch" if r["runter"] else "runter"})
    await R.haus.h.async_block_till_done()
    R.sp.clear()
    await R.tun("fahren", {"e": K, "ziel": 100})
    await R.tun("fahren", {"e": K, "ziel": 70})
    await R.haus.h.async_block_till_done()
    assert R.sp == [(K, "open_cover", None), (K, "set_cover_position", 70)] and R.snapshot()["laeden"][0]["zu"] == 70


async def test_offene_tuer(R):
    from custom_components.fenster_heizung.beschattung import Einwand
    await geprueft(R)
    R.S("binary_sensor.terrasse", "on", {"device_class": "door"})
    with pytest.raises(Einwand, match="aussperren"):
        await R.tun("fahren", {"e": T, "ziel": 100})
    r = await R.tun("alle", {"ziel": "zu"})
    await R.haus.h.async_block_till_done()
    assert r["ok"] == 2 and r["nicht"][0]["name"] == "Rollladen Terrassentür" and T not in [x[0] for x in R.sp]
    R.S("binary_sensor.terrasse", "unavailable")
    with pytest.raises(Einwand, match="antwortet nicht"):
        await R.tun("fahren", {"e": T, "ziel": 100})
    await R.tun("fahren", {"e": T, "ziel": 100, "trotzdem": True})
    await R.haus.h.async_block_till_done()
    assert R.sp[-1] == (T, "close_cover", None)
    with pytest.raises(ValueError, match="Schließ zuerst"):
        R.S("binary_sensor.terrasse", "on")
        await R.tun("probe", {"e": T})


async def test_kommt_nicht_an(R):
    await geprueft(R)
    R.klemmt.add(K)
    gemeldet = []

    async def nachricht(t, x):
        gemeldet.append(t)
    with patch.object(R, "_nachricht", nachricht):
        await R.tun("fahren", {"e": K, "ziel": 100})
        await R.haus.vor(minutes=3)
        assert len(R.sp) == 2 and not gemeldet
        await R.haus.vor(minutes=3)
    assert len(R.sp) == 2 and gemeldet == ["Rollladen Küche ist nicht angekommen"] and R.fehler[K]
    R.klemmt.clear()
    await R.tun("fahren", {"e": K, "ziel": 100})
    assert not R.fehler


async def test_sturm(R):
    await geprueft(R)
    for e, z in ((K, 70), (T, 30)):
        await R.tun("fahren", {"e": e, "ziel": z})
    await R.haus.vor(seconds=30)
    R.sp.clear()
    R.wetterlage[0] = True
    await R.haus.vor(minutes=2)
    assert R.sp == []                                                       # ab Werk aus
    await R.tun("einstellen", {"sturm": "naeher"})
    await R.haus.vor(minutes=3)
    assert sorted(R.sp) == [(K, "close_cover", None), (T, "open_cover", None)]
    assert {e["titel"] for e in R.haus.liste("rb")} == {"Rollladen Küche wegen Sturm geschlossen", "Rollladen Terrassentür wegen Sturm geöffnet"}
    R.sp.clear()
    await R.tun("fahren", {"e": K, "ziel": 60, "trotzdem": True})           # danach gilt die Hand
    await R.haus.vor(minutes=3)
    assert len(R.sp) == 1


async def test_frost_sperrt_die_automatik(R):
    from custom_components.fenster_heizung.beschattung import Einwand
    await geprueft(R)
    await R.tun("fahren", {"e": K, "ziel": 70})
    await R.haus.vor(seconds=30)
    await R.tun("einstellen", {"sturm": "auf"})
    R.sp.clear()
    R.wetterlage[:] = [True, True, 1.0]
    await R.haus.vor(minutes=3)
    assert R.sp == []
    with pytest.raises(Einwand, match="angefroren"):
        await R.tun("fahren", {"e": K, "ziel": 0})
    with pytest.raises(ValueError, match="kalt und nass"):
        await R.tun("probe", {"e": K})


async def test_ohne_prozent_nach_zeit(R):
    await geprueft(R)
    with pytest.raises(ValueError, match="Fahrzeit"):
        await R.tun("fahren", {"e": Z, "ziel": "schatten"})
    await R.tun("einstellen", {"laeden": [{**x, "zeit": 20 if x["e"] == Z else 0} for x in R.cfg["laeden"]]})
    warte = []

    async def schlaf(s):
        warte.append(s)
    with patch("custom_components.fenster_heizung.beschattung.asyncio.sleep", schlaf):
        await R.tun("fahren", {"e": Z, "ziel": "schatten"})
        await R._zeit[Z]
    await R.haus.h.async_block_till_done()
    assert [x[1] for x in R.sp] == ["open_cover", "close_cover", "stop_cover"] and warte == [22, 14]
    assert R.ist(R._x(Z)) == 70 and Z not in R.fahrt
    await R.haus.vor(seconds=60)
    R.S(Z, "open", {"supported_features": 11, "friendly_name": "Rollo Bad"})   # von Hand: Schätzung verfällt
    await R.haus.h.async_block_till_done()
    assert R.ist(R._x(Z)) == 0


async def test_modul_aus_und_stand(R):
    await geprueft(R)
    s = R.snapshot()
    assert s["an"] and len(s["laeden"]) == 3 and len(s["sonne"]["bogen"]) == 145 and s["wetter"]["t"] == 15.0
    assert len(R.kern_status()) == 3
    R.haus.h.data[D]["wasser"].modules["on"]["rb"] = False
    with pytest.raises(ValueError, match="Modul 6"):
        await R.tun("fahren", {"e": K, "ziel": 0})
    assert R.kern_status() is None and R.raum_karte({"id": "x"}, []) is None


async def test_naesse_wird_gemerkt(haus):  # noqa: F811
    b, w = haus.h.data[D]["beschattung"], haus.h.data[D]["wetter"]
    haus.h.states.async_set("binary_sensor.regen", "on")
    w.cfg["wet"], w._now = "binary_sensor.regen", {"temp": 2.0}
    with patch.object(w, "active", lambda: True):
        assert b._wetter() == (False, True, 2.0)
        haus.h.states.async_set("binary_sensor.regen", "off")
        assert b._wetter()[1]
        b.nass = time.time() - 13 * 3600
        assert not b._wetter()[1]


async def test_geschuetzt_faehrt_trotz_frost(R):
    from custom_components.fenster_heizung.beschattung import Einwand
    await geprueft(R)
    await R.tun("einstellen", {"sturm": "naeher", "laeden": [{**x, "geschuetzt": x["e"] == K} for x in R.cfg["laeden"]]})
    for e in (K, T):
        R.S(e, "open", {"current_position": 30, "supported_features": 15, "device_class": "shutter", "friendly_name": e})
    R.wetterlage[:] = [True, True, 1.0]
    await R.haus.vor(minutes=3)
    assert [x[0] for x in R.sp] == [K]
    await R.tun("fahren", {"e": K, "ziel": 0})
    with pytest.raises(Einwand, match="angefroren"):
        await R.tun("fahren", {"e": T, "ziel": 0})
    R.wetterlage[1] = False                                                  # taut es noch im Sturm, wird nachgeholt
    R.sp.clear()
    await R.haus.vor(minutes=2)
    assert T in [x[0] for x in R.sp]


async def test_frost_grenzen_und_regenmelder(haus):  # noqa: F811
    b, w = haus.h.data[D]["beschattung"], haus.h.data[D]["wetter"]
    b.nass, w._now = time.time() - 5 * 3600, {"temp": 2.0}
    nass = [{"regen": 2.0, "bedingung": "rainy"}]
    with patch.object(w, "active", lambda: True), patch.object(w, "kern_vorhersage", lambda n=1: []):
        for f, soll in (({}, True), ({"std": 4}, False), ({"unter": 2}, False), ({"unter": 3}, True), ({"an": False}, False)):
            b.cfg["frost"] = {"an": True, "unter": 4, "std": 12, **f}
            assert b._wetter()[1] is soll, f
    b.cfg["frost"], b.nass = {"an": True, "unter": 4, "std": 12}, 0.0
    with patch.object(w, "active", lambda: True), patch.object(w, "kern_vorhersage", lambda n=1: nass):
        w.cfg["wet"] = "sensor.regen"
        haus.h.states.async_set("sensor.regen", "trocken")
        assert not b._wetter()[1] and b.nass_von == "melder"
        haus.h.states.async_set("sensor.regen", "unavailable")               # Melder weg: Die Vorhersage übernimmt
        assert b._wetter()[1] and b.nass_von == ""
        s = b.snapshot()["wetter"]
        assert s["nass"] > 0 and s["nassq"] == ""
