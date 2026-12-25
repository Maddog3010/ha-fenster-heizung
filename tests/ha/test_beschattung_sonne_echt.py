"""Modul 6, Teil 3: Hitze, Sonnenwärme, Fluchtweg und Umzug aus Modul 9 in einem echten Home Assistant."""
from __future__ import annotations

import time
from datetime import datetime
from unittest.mock import patch

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_beschattung_echt import D, K, R, T, Z, geprueft  # noqa: E402, F401
from test_beschattung_zeiten_echt import FEST, bis, liste  # noqa: E402
from test_protokoll_echt import TZ, haus  # noqa: E402, F401

HEISS = {"stufe": "steuern", "ab": 25, "zu": 70, "raum": 22, "weg": 30}


@pytest.fixture
async def S(R):  # noqa: F811
    """14. Juli, 8 Uhr. Küche und Terrasse nach Süden, Bad (ohne Prozent) nach Westen."""
    h = R.haus.h
    await h.config.async_update(latitude=51.16, longitude=10.45)
    R.haus.f.move_to(datetime(2027, 7, 14, 8, 0, tzinfo=TZ))
    await R.tun("einstellen", {"laeden": [{"e": K, "seite": "S"}, {"e": T, "seite": "S", "tuer": True, "kontakt": "binary_sensor.terrasse"}, {"e": Z, "seite": "W"}]})
    await geprueft(R)
    R.hand.clear()
    R.lage = {"hoch": 31.0, "sonnig": True, "raum": 24.0}
    with patch.object(R, "_hoch", lambda: R.lage["hoch"]), patch.object(R, "_sonnig", lambda: (R.lage["sonnig"], "laut Test", "ja")), patch.object(R, "_raumtemp", lambda x: R.lage["raum"]):
        await R.tun("einstellen", {"hitze": HEISS})
        yield R


def stellung(b, e=K):
    return b.ist(b._x(e))


async def test_schatten_solange_die_sonne_scheint(S):
    await S.haus.vor(minutes=5)
    assert S.sp == []                                                        # um 8 Uhr noch keine Sonne im Süden
    await bis(S, 9, 40)
    assert {x[0] for x in S.sp} == {K, T} and all(x[1:] == ("set_cover_position", 30) for x in S.sp) and stellung(S) == 70
    e = liste(S)[-1]
    assert e["titel"] == "Süden zu 70 %" and e["unter"] == "Hitzeschutz, 2 Rollläden" and [g["n"] for g in e["gruende"]][:2] == ["Sonne am Fenster", "Tageshöchstwert"] and e["gruende"][1]["ist"] == "31 °C"
    x = S.snapshot()["laeden"][0]
    assert x["hitze"] and [(f[1], f[2]) for f in x["plan"]] == [(0, "sonneweg")]
    n = len(S.sp)
    await bis(S, 17, 30)
    assert stellung(S) == 0 and len(S.sp) == n + 2 and not S.hitze and "vorbeigezogen" in liste(S)[-1]["unter"] and not S.hand


async def test_kleine_wolken_zaehlen_nicht(S):
    await bis(S, 9, 40)
    S.lage["sonnig"] = False
    await S.haus.vor(minutes=20)
    S.lage["sonnig"] = True
    await S.haus.vor(minutes=5)
    assert stellung(S) == 70 and len(S.sp) == 2
    S.lage["sonnig"] = False
    await S.haus.vor(minutes=33)
    assert stellung(S) == 0 and "30 Minuten" in liste(S)[-1]["unter"]


@pytest.mark.parametrize("lage", [{"hoch": 23.0}, {"hoch": None}, {"raum": 20.0}, {"sonnig": False}])
async def test_kein_schatten_ohne_grund(S, lage):
    S.lage |= lage
    await bis(S, 9, 40)
    assert S.sp == [] and not S.hitze


async def test_ohne_raumfuehler_zaehlt_nur_das_wetter(S):
    S.lage["raum"] = None
    await bis(S, 9, 40)
    assert stellung(S) == 70 and any(g["ist"] == "kein Fühler" for g in liste(S)[-1]["gruende"])


async def test_offene_tuer_bleibt_fuer_diese_sonnenzeit_oben(S):
    S.S("binary_sensor.terrasse", "on", {"device_class": "door"})
    await bis(S, 9, 40)
    assert [x[0] for x in S.sp] == [K] and any(e["titel"] == "Rollladen Terrassentür bleibt oben" for e in liste(S))
    S.S("binary_sensor.terrasse", "off", {"device_class": "door"})
    await S.haus.vor(minutes=30)
    assert [x[0] for x in S.sp] == [K] and len([e for e in liste(S) if e["a"] == "bleibt"]) == 1


async def test_hand_und_zuruecknehmen(S):
    await bis(S, 9, 40)
    await S.tun("fahren", {"e": K, "ziel": 0})
    S.sp.clear()
    await S.haus.vor(minutes=20)
    assert S.sp == [] and K not in S.hitze and T in S.hitze
    k = S.haus.h.data[D]["kern"].protokoll
    from custom_components.fenster_heizung.kern.protokoll import NichtMoeglich
    with pytest.raises(NichtMoeglich, match="von Hand"):
        await k.zurueck(liste(S)[-1]["id"], "Test")


async def test_zuruecknehmen_oeffnet_und_ruht(S):
    await bis(S, 9, 40)
    r = await S.haus.h.data[D]["kern"].protokoll.zurueck(liste(S)[-1]["id"], "Test")
    await S.haus.vor(minutes=20)
    assert r["text"] == "Wieder geöffnet" and stellung(S) == 0 and not S.hitze and S.snapshot()["laeden"][0]["weil"] == "zurückgenommen"


async def test_zeigen(S):
    await S.tun("einstellen", {"hitze": {**HEISS, "stufe": "zeigen"}})
    await bis(S, 9, 40)
    assert S.sp == [] and liste(S)[-1]["titel"] == "Hätte Süden zu 70 % geschlossen" and not S.snapshot()["laeden"][0]["hitze"]
    n = len(liste(S))
    await S.haus.vor(minutes=30)
    assert len(liste(S)) == n
    await bis(S, 17, 30)
    assert S.sp == [] and liste(S)[-1]["titel"] == "Hätte Süden geöffnet" and S.kern_plan() is None


async def test_morgens_gleich_in_den_schatten_und_abends_zu(S):
    await S.tun("einstellen", {"zeiten": {**FEST, "auf": {"art": "zeit", "wk": "10:00"}, "ab": {"art": "zeit", "spaet": "15:00"}}})
    for e in (K, T, Z):
        await S.tun("fahren", {"e": e, "ziel": 100})
    await S.haus.vor(minutes=1)
    S.hand.clear()
    S.sp.clear()
    await bis(S, 9, 40)
    assert S.sp == []                                                        # noch zu
    await bis(S, 10, 0)
    assert sorted(S.sp) == [(Z, "open_cover", None), (K, "set_cover_position", 30), (T, "set_cover_position", 30)]
    S.sp.clear()
    await bis(S, 15, 0)
    assert {x[1] for x in S.sp} == {"close_cover"} and not S.hitze
    S.sp.clear()
    await bis(S, 18, 0)
    assert S.sp == []                                                        # die Sonne ist weg, aber es ist Abend: bleibt zu


async def test_ohne_prozent_braucht_die_fahrzeit(S):
    assert S._kann_hitze(S._x(Z)) == "Fahrzeit fehlt" and S._kann_hitze(S._x(K)) == ""
    await S.tun("einstellen", {"laeden": [{**x, "hitze": x["e"] != K} for x in S.cfg["laeden"]]})
    await bis(S, 9, 40)
    assert [x[0] for x in S.sp] == [T]


async def test_sturm_geht_vor(S):
    S.wetterlage[0] = True
    await bis(S, 9, 40)
    assert S.sp == []
    S.wetterlage[0] = False
    await S.haus.vor(minutes=2)
    assert stellung(S) == 70
    await S.tun("einstellen", {"sturm": "auf"})
    S.wetterlage[0] = True
    await S.haus.vor(minutes=2)
    assert stellung(S) == 0 and not S.hitze


async def test_neustart_mitten_im_schatten(S):
    from custom_components.fenster_heizung.beschattung import BeschattungManager
    await bis(S, 9, 40)
    neu = BeschattungManager(S.haus.h)
    import json
    neu._sonne_start(json.loads(json.dumps(S._daten())))
    assert neu.hitze[K]["vor"] == 0 and neu.hitze[K]["echt"]


# ---------------------------------------------------------------- Sonnenwärme
async def test_waerme_haelt_die_sonnenseite_offen(S):
    S.lage |= {"hoch": 6.0}
    await S.tun("einstellen", {"hitze": {**HEISS, "stufe": "aus"}, "waerme": {"stufe": "steuern", "unter": 12}, "zeiten": {**FEST, "ab": {"art": "zeit", "spaet": "13:00"}}})
    await bis(S, 13, 5)
    assert [x[0] for x in S.sp] == [Z]                                       # das Westfenster hat noch keine Sonne und schließt
    assert any(e["unter"] == "Die Sonne wärmt noch" for e in liste(S))
    await bis(S, 17, 30)                                                     # viereinhalb Stunden später
    assert {x[0] for x in S.sp} == {K, T, Z}


async def test_waerme_oeffnet_bei_sonne(S):
    S.lage |= {"hoch": 6.0}
    for e in (K, T):
        await S.tun("fahren", {"e": e, "ziel": 100})
    await S.haus.vor(minutes=1)
    S.hand.clear()
    S.sp.clear()
    await S.tun("einstellen", {"hitze": {**HEISS, "stufe": "aus"}, "waerme": {"stufe": "steuern", "unter": 12}, "zeiten": {**FEST, "stufe": "aus", "auf": {"art": "hell", "wk": "11:00"}}})
    await bis(S, 10, 0)
    assert S.sp == []                                                        # nie vor der Uhrzeit fürs Öffnen
    await bis(S, 11, 0)
    assert {x[0] for x in S.sp} == {K, T} and liste(S)[-1]["unter"] == "Sonne wärmt mit"


# ---------------------------------------------------------------- Fluchtweg
async def test_fluchtweg(S):
    from custom_components.fenster_heizung.beschattung import Einwand
    alarm = {"art": "alarm", "art_melder": "smoke", "name": "Flur"}
    for e in (K, T, Z):
        await S.tun("fahren", {"e": e, "ziel": 100})
    await S.haus.vor(minutes=1)
    S.sp.clear()
    S.haus.h.bus.async_fire(f"{D}_sicherheit", alarm)
    await S.haus.h.async_block_till_done()
    assert S.sp == []                                                        # ab Werk aus
    await S.tun("einstellen", {"rauch": True})
    S.haus.h.bus.async_fire(f"{D}_sicherheit", {**alarm, "art_melder": "water"})
    await S.haus.h.async_block_till_done()
    assert S.sp == []
    S.wetterlage[:] = [True, True, 1.0]                                      # auch bei Frost und Sturm
    with patch.object(S, "_rauch_an", lambda: True):
        S.haus.h.bus.async_fire(f"{D}_sicherheit", alarm)
        await S.haus.h.async_block_till_done()
        assert {x[1] for x in S.sp} == {"open_cover"} and len(S.sp) == 3
        e = liste(S)[-1]
        assert e["titel"] == "Rauchalarm: 3 Rollläden geöffnet" and "Flur" in e["satz"] and not e.get("rueck")
        with pytest.raises(Einwand, match="Rauchalarm"):
            await S.tun("fahren", {"e": K, "ziel": 100})
        S.wetterlage[:] = [False, False, 20.0]
        S.sp.clear()
        await bis(S, 9, 40)
    assert S.sp == [] and S.snapshot()["laeden"][0]["weil"] == "Rauchalarm"  # danach kein Schatten mehr


# ---------------------------------------------------------------- Modul 9
async def test_umzug_aus_modul_9(S):
    w = S.haus.h.data[D]["wetter"]
    await w.async_set({"vor": {**w.cfg["vor"], "heat_covers": [K, "cover.garten"], "heat_auto": True}})
    S.S("cover.garten", "open", {"current_position": 100, "supported_features": 15, "device_class": "shutter", "friendly_name": "Gartenzimmer"})
    await S.tun("einstellen", {"hitze": {**HEISS, "stufe": "aus"}})
    u = S.snapshot()["hitze"]["umzug"]
    assert u["n"] == 2 and u["fehlt"] == 1 and u["auto"] and u["namen"][1] == "Gartenzimmer"
    assert (await S.tun("umzug", {"antwort": "ja"})) == {"fertig": False, "probe": True}
    assert w.cfg["vor"]["heat_covers"] == [K, "cover.garten"] and S.cfg["hitze"]["stufe"] == "aus"     # bis zur Fahrprobe bleibt alles, wie es ist
    await geprueft(S, "cover.garten")
    assert (await S.tun("umzug", {"antwort": "ja"}))["fertig"]
    assert w.cfg["vor"]["heat_covers"] == [] and not w.cfg["vor"]["heat_auto"] and S.cfg["hitze"]["stufe"] == "steuern" and S.snapshot()["hitze"]["umzug"] is None
    assert (await S.tun("umzug", {"antwort": "zurueck"}))["fertig"]
    assert w.cfg["vor"]["heat_covers"] == [K, "cover.garten"] and w.cfg["vor"]["heat_auto"] and S.cfg["hitze"]["stufe"] == "aus"


async def test_modul_9_faehrt_ueber_modul_6(S):
    w = S.haus.h.data[D]["wetter"]
    x = {"id": "a", "ent": T, "do": "close", "guard": "", "undo": True}
    assert await w._do(x, "Hagel, Stufe 2")
    await S.haus.vor(seconds=30)
    assert S.sp == [(T, "close_cover", None)] and liste(S)[-1]["titel"] == "Rollladen Terrassentür geschlossen" and S.hand[T]
    S.S("binary_sensor.terrasse", "on", {"device_class": "door", "friendly_name": "Terrassentür"})
    assert w._guard_open(x) and w._rb_offen(x) == "Terrassentür" and not await S.auftrag(T, True, "Hagel")
    assert await w._call(T, "open", "vorbei") and T not in S.hand
    assert not w._guard_open({**x, "ent": "cover.garagentor"})


# ---------------------------------------------------------------- Rückblick, Sätze, Quellen
async def test_rueckblick_und_saetze(S):
    kern = S.haus.h.data[D]["kern"]
    g = datetime(2027, 7, 13, tzinfo=TZ).timestamp()
    S.tag["2027-07-13"] = {"hoch": 31.0, "sonnig": [[int(g + 6 * 3600), int(g + 21 * 3600)]], "raum": {}}
    b = await kern.saetze.blatt("rbh", {"hitze.ab": 28})
    r = b["folgen"]["rueck"]
    assert b["geaendert"] and next(v for v in b["vorlagen"] if v["an"])["k"] == "sanft" and r["da"] and [(x["seite"], len(x["namen"])) for x in r["gestern"]] == [("S", 2), ("W", 1)]
    assert (await kern.saetze.blatt("rbh", {"hitze.ab": 34}))["folgen"]["rueck"]["gestern"] == [] and r["sommer"]
    n = await kern.saetze.setzen("rbh", {"hitze.ab": 28, "waerme.stufe": "zeigen"}, {}, "Test")
    assert n["id"] and S.cfg["hitze"]["ab"] == 28 and S.cfg["waerme"]["stufe"] == "zeigen" and S.cfg["hitze"]["stufe"] == "steuern"


async def test_hoechstwert_bleibt_am_abend(haus):  # noqa: F811
    b, w = haus.h.data[D]["beschattung"], haus.h.data[D]["wetter"]
    with patch.object(w, "active", lambda: True):
        w._now, w._fc = {"temp": 31.0}, []
        b._tag_merken(31.0, True)
        w._now = {"temp": 22.0}
        assert b._hoch() == 31.0
        w._fc = [{"t": datetime(2027, 1, 13, 14, 0, tzinfo=TZ).isoformat(), "temp": 33.0, "cond": "cloudy"}, {"t": datetime(2027, 1, 14, 14, 0, tzinfo=TZ).isoformat(), "temp": 40.0, "cond": "sunny"}]
        assert b._hoch() == 33.0 and b._sonnig()[0] is False


async def test_pv_lernt_und_urteilt(haus):  # noqa: F811
    b, h = haus.h.data[D]["beschattung"], haus.h.data[D]["haus"]
    h.data["energy"]["ent"]["pv"] = "sensor.dach"
    haus.h.states.async_set("sensor.dach", "3.0", {"unit_of_measurement": "kW"})
    for _ in range(25):
        haus.f.tick(60)
        b._pv_merken()
    t = datetime.fromtimestamp(time.time(), TZ)
    assert b.pvtage[t.date().isoformat()][t.hour] == 3000 and b._sonnig()[1] != "x"
    b.pvtage |= {f"2027-01-0{d}": [3000.0] * 24 for d in range(1, 8)}
    assert b._sonnig()[0] is True and "3 kW" in b._sonnig()[1]
    haus.h.states.async_set("sensor.dach", "300", {"unit_of_measurement": "W"})
    for _ in range(12):
        haus.f.tick(60)
        b._pv_merken()
    assert b._sonnig()[0] is False
