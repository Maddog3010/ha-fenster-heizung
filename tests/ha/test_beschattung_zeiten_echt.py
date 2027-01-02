"""Modul 6, Teil 2: morgens und abends in einem echten Home Assistant – fahren, zeigen, Hand, offene Tür, Zurücknehmen, Neustart."""
from __future__ import annotations

import time
from datetime import datetime

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_beschattung_echt import D, K, R, T, Z, geprueft  # noqa: E402, F401
from test_protokoll_echt import TZ, haus  # noqa: E402, F401

FEST = {"stufe": "steuern", "auf": {"art": "zeit", "wk": "07:00", "we": "09:00"}, "ab": {"art": "zeit", "spaet": "18:00"}}


@pytest.fixture
async def B(R):  # noqa: F811
    h = R.haus.h
    await h.config.async_update(latitude=51.16, longitude=10.45)
    await geprueft(R)
    R.hand.clear()                       # die Fahrten beim Einrichten zählen hier nicht als Hand
    await R.tun("einstellen", {"zeiten": FEST})
    yield R


def liste(b):
    """Älteste zuerst."""
    return [e for e in b.haus.liste("rb")[::-1] if not e["a"].startswith("sturm")]


async def bis(b, h, m=0):
    await b.haus.um(h, m)
    await b.haus.vor(minutes=2)


async def test_abends_zu_morgens_auf(B):
    await bis(B, 17, 50)
    assert B.sp == []
    await B.haus.vor(minutes=9)
    assert sorted(x[0] for x in B.sp) == sorted([K, T, Z]) and {x[1] for x in B.sp} == {"close_cover"}
    e = liste(B)[-1]
    assert e["titel"] == "3 Rollläden geschlossen" and e["unter"] == "nach Uhrzeit" and "Rollladen Küche" in e["satz"] and e["rueck"]
    assert not B.hand                                                        # eigene Fahrten sind keine Hand
    B.sp.clear()
    await B.haus.vor(minutes=20)
    assert B.sp == [] and not B.hand
    await bis(B, 7, 1)
    assert {x[1] for x in B.sp} == {"open_cover"} and len(B.sp) == 3 and liste(B)[-1]["titel"] == "3 Rollläden geöffnet"


async def test_nach_licht(B):
    await B.tun("einstellen", {"zeiten": {**FEST, "auf": {"art": "hell"}, "ab": {"art": "dunkel", "spaet": "22:00"}}})
    s = B.snapshot()["auto"]
    t = datetime.fromtimestamp(s["noch"][0]["t"], TZ)
    assert (t.hour, len(s["noch"])) in ((16, 1), (17, 1)) and s["noch"][0]["grund"] == "dunkel" and s["morgen"][0]["ziel"] == 0
    await bis(B, t.hour, t.minute)
    await B.haus.vor(minutes=2)
    e = liste(B)[-1]
    assert e["unter"] == "Es ist dunkel" and e["gruende"][0]["ist"].startswith("Sonne −") and len(B.sp) == 3


async def test_zeigen_faehrt_nicht(B):
    await B.tun("einstellen", {"zeiten": {**FEST, "stufe": "zeigen"}})
    await bis(B, 18, 0)
    e = liste(B)[-1]
    assert B.sp == [] and e["titel"] == "Hätte 3 Rollläden geschlossen" and not e.get("rueck")
    n = len(liste(B))
    await B.haus.vor(minutes=10)
    assert len(liste(B)) == n and B.kern_plan() is None


async def test_ab_werk_aus_und_nichts_nachholen(B):
    await B.tun("einstellen", {"zeiten": {**FEST, "stufe": "aus"}})
    await bis(B, 18, 5)
    await B.tun("einstellen", {"zeiten": FEST})                              # erst jetzt eingeschaltet
    await B.haus.vor(minutes=5)
    assert B.sp == [] and liste(B) == []


async def test_modul_aus_und_wieder_an(B):
    on = B.haus.h.data[D]["wasser"].modules["on"]
    on["rb"] = False
    await bis(B, 18, 0)
    on["rb"] = True
    await B.haus.vor(minutes=5)
    assert B.sp == []


async def test_von_hand_ruht_bis_morgen(B):
    await B.haus.vor(minutes=2)
    B.S(K, "open", {"current_position": 60, "supported_features": 15, "device_class": "shutter", "friendly_name": "Rollladen Küche"})   # Schalter an der Wand
    await B.haus.h.async_block_till_done()
    assert datetime.fromtimestamp(B.hand[K], TZ).hour == 4
    x = B.snapshot()["laeden"][0]
    assert x["ruht"] and x["plan"] == [] and x["verlauf"][-1][1:] == [40, "hand"]
    await bis(B, 18, 0)
    assert K not in [y[0] for y in B.sp] and len(B.sp) == 2
    B.sp.clear()
    await bis(B, 7, 0)
    assert K in [y[0] for y in B.sp]                                         # am Morgen läuft es wieder


async def test_hand_nur_bis_zur_naechsten_uhrzeit_und_freigeben(B):
    await B.tun("einstellen", {"pause": "naechste"})
    await B.tun("fahren", {"e": K, "ziel": 40})
    assert datetime.fromtimestamp(B.hand[K], TZ).hour == 18
    await B.tun("fahren", {"e": T, "ziel": 0})
    await B.tun("frei", {"e": T})
    assert T not in B.hand
    B.sp.clear()
    await bis(B, 18, 0)
    assert K in [y[0] for y in B.sp] and T in [y[0] for y in B.sp]


async def test_offene_tuer_bleibt_auch_spaeter_oben(B):
    B.S("binary_sensor.terrasse", "on", {"device_class": "door"})
    await bis(B, 18, 0)
    assert T not in [y[0] for y in B.sp] and len(B.sp) == 2
    e = next(e for e in liste(B) if e["a"] == "bleibt")
    assert e["titel"] == "Rollladen Terrassentür bleibt oben" and e["unter"] == "Tür ist offen"
    B.S("binary_sensor.terrasse", "off", {"device_class": "door"})           # jemand zieht sie hinter sich zu
    await B.haus.vor(minutes=10)
    assert T not in [y[0] for y in B.sp] and len([e for e in liste(B) if e["a"] == "bleibt"]) == 1
    assert next(x for x in B.snapshot()["laeden"] if x["e"] == T)["sperr"]["text"] == "Tür ist offen"


async def test_tuer_ohne_kontakt_schliesst_nie(B):
    await B.tun("einstellen", {"laeden": [{**x, "kontakt": "-"} if x["e"] == T else x for x in B.cfg["laeden"]]})
    x = next(x for x in B.snapshot()["laeden"] if x["e"] == T)
    assert x["ohne"] and x["plan"] == []
    await bis(B, 18, 0)
    assert T not in [y[0] for y in B.sp]


async def test_fenster_offen_wird_nachgeholt(B):
    B.S("binary_sensor.kueche", "on", {"device_class": "window"})
    await B.tun("einstellen", {"laeden": [{**x, "kontakt": "binary_sensor.kueche"} if x["e"] == K else x for x in B.cfg["laeden"]]})
    await bis(B, 18, 0)
    assert K not in [y[0] for y in B.sp]
    B.S("binary_sensor.kueche", "off", {"device_class": "window"})
    await B.haus.vor(minutes=2)
    assert K in [y[0] for y in B.sp] and K not in B.sperr


async def test_frost_haelt_auf(B):
    B.wetterlage[:] = [False, True, 1.0]
    await bis(B, 18, 0)
    assert B.sp == [] and liste(B)[-1]["titel"] == "3 Rollläden bleiben oben"
    await B.haus.vor(hours=2, minutes=5)
    B.wetterlage[1] = False
    await B.haus.vor(minutes=5)
    assert B.sp == []                                                        # zu spät, heute nicht mehr


async def test_zuruecknehmen_und_wieder_automatisch(B):
    k = B.haus.h.data[D]["kern"].protokoll
    await bis(B, 18, 0)
    e = liste(B)[-1]
    B.sp.clear()
    r = await k.zurueck(e["id"], "Test")
    await B.haus.h.async_block_till_done()
    assert r["text"] == "Wieder geöffnet" and {y[1] for y in B.sp} == {"open_cover"} and len(B.sp) == 3 and set(B.hand) == {K, T, Z}
    await k.automatik(e["id"])
    assert not B.hand


async def test_zuruecknehmen_nach_der_hand(B):
    from custom_components.fenster_heizung.kern.protokoll import NichtMoeglich
    k = B.haus.h.data[D]["kern"].protokoll
    await bis(B, 18, 0)
    e = liste(B)[-1]
    await B.haus.vor(minutes=1)
    await B.tun("fahren", {"e": K, "ziel": 0})
    B.sp.clear()
    with pytest.raises(NichtMoeglich, match="von Hand"):
        await k.zurueck(e["id"], "Test")
    assert B.sp == []


async def test_gegenrichtung_bricht_die_fahrt_ab(B):
    B.klemmt.add(K)
    await B.tun("fahren", {"e": K, "ziel": 100})
    await B.haus.vor(seconds=10)
    B.hand.clear()
    B.S(K, "opening", {"current_position": 95, "supported_features": 15, "device_class": "shutter", "friendly_name": "Rollladen Küche"})
    await B.haus.h.async_block_till_done()
    assert K not in B.fahrt and K in B.hand
    B.sp.clear()
    await B.haus.vor(minutes=4)
    assert B.sp == []                                                        # kein zweiter Versuch gegen die Hand


async def test_neustart(B):
    """Gespeichert und neu geladen: Eine Fahrt von vor 30 Minuten wird nachgeholt, eine von vor drei Stunden nicht. Die Hand gilt weiter."""
    from custom_components.fenster_heizung.beschattung import BeschattungManager
    await B.tun("fahren", {"e": T, "ziel": 0})
    cfg = B.cfg
    await B.tun("einstellen", {"zeiten": {**FEST, "stufe": "aus"}})           # der alte Verwalter soll nicht mitfahren
    d = {k: (dict(v) if isinstance(v, dict) else v) for k, v in B._daten().items()}
    for m, n in ((30, 2), (180, 0)):
        await B.haus.um(18, 0)
        neu = BeschattungManager(B.haus.h)
        neu.cfg = cfg
        neu._zeiten_start({**d, "erledigt": {k: time.time() - 3600 for k in (K, T, Z)}, "hand": {T: time.time() + 9 * 3600}})
        gef = []

        async def starte(x, ziel, versuch=1, art="hand", gef=gef):
            gef.append((x["e"], ziel, art))
        neu._starte = starte
        await B.haus.um(18 + m // 60, m % 60)
        await neu._zeiten_takt(False)
        assert len(gef) == n and T not in [g[0] for g in gef]
        await B.haus.um(12, 0)


async def test_hoechstens_sechs_am_tag(B):
    B._tageswechsel()
    B.zahl["n"][K] = 6
    await bis(B, 18, 0)
    assert K not in [y[0] for y in B.sp] and any("6-mal" in e["unter"] for e in liste(B))


async def test_heute_und_saetze(B):
    kern = B.haus.h.data[D]["kern"]
    P = kern.plan_heute(0)
    ev = [e for e in P["ereignisse"] if e["art"] == "rollladen"]
    assert [e["titel"] for e in ev] == ["3 Rollläden schließen"] and P["quellen"]["beschattung.plan"]
    s = await kern.saetze.blatt("rb", {"zeiten.ab.spaet": "20:15"})
    assert s["geaendert"] and [(g["ziel"], datetime.fromtimestamp(g["t"], TZ).strftime("%H:%M")) for g in s["folgen"]["morgen"]] == [(0, "07:00"), (100, "20:15")]
    r = await kern.saetze.setzen("rb", {"zeiten.ab.spaet": "20:15"}, {"zeiten.ab.spaet": "18:00"}, "Test")
    assert r["id"] and B.cfg["zeiten"]["ab"]["spaet"] == "20:15" and B.cfg["laeden"][0]["probe"] == "ok"
    await kern.saetze.zurueck(r["id"])
    assert B.cfg["zeiten"]["ab"]["spaet"] == "18:00"


async def test_raumkarte_nennt_die_naechste_fahrt(B):
    assert B._naechste(B._x(K), B._plan(0)) == "schließt um 18:00 Uhr"


async def test_geschuetzt_schliesst_trotz_frost(B):
    await B.tun("einstellen", {"laeden": [{**x, "geschuetzt": x["e"] == K} for x in B.cfg["laeden"]]})
    B.wetterlage[:] = [False, True, 1.0]
    await bis(B, 18, 0)
    assert {y[0] for y in B.sp} == {K} and set(B.sperr) == {T, Z}
