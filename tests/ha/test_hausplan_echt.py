"""next2 N10 – der Hausplan in der vollständigen Integration in einem echten Home Assistant: Freigaben, Grenzen, Not-Aus, Abwesend, Neustart."""
from __future__ import annotations

from datetime import datetime, timedelta

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.util import dt as dt_util  # noqa: E402
from test_protokoll_echt import D, TZ, _auto, _laedt, _wasser, haus  # noqa: E402, F401

SONNE = [{"h": h, "kwh": 4 * w} for h, w in zip(range(8, 17), (.2, .6, 1.0, 1.4, 1.5, 1.4, .9, .5, .1), strict=True)]


def _preise(h: int) -> float:
    return 20.0 if 1 <= h < 5 else 38.0 if 17 <= h < 20 else 30.0


@pytest.fixture
async def P(haus):  # noqa: F811
    """9 Uhr an einem sonnigen Wintertag, Speicher halb warm (45 °C), Netz bezieht gerade."""
    h = haus.h
    await _wasser(haus, "45")
    ww = h.data[D]["wasser"]
    await ww.async_set_cfg({**ww.cfg, "pv": {**ww.cfg["pv"], "on": False}, "ent": {**ww.cfg["ent"], "src": ""}})
    h.states.async_set("sensor.netz", "500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=1)
    k = h.data[D]["kern"]
    k.register.anbieten("solar.stunden", "test", lambda tag=0: SONNE, rang=99)
    k.register.anbieten("tarif.verlauf", "test", lambda std=48: [{"s": int(t.timestamp()), "d": 3600, "ct": _preise(t.hour)} for t in (dt_util.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=i) for i in range(30))], rang=99)
    p = k.hausplan
    p.sponsor = lambda: True
    p.haus, p.ww_mgr, p.sp = haus, ww, []
    h.bus.async_listen("call_service", lambda e: p.sp.append((e.data["domain"], e.data["service"], (e.data.get("service_data") or {}).get("entity_id"))))
    await p.rechnen()
    yield p


def block(p, z):
    return next((b for b in p.plan["bloecke"] if b["zeile"] == z), None)


async def bis(haus, t):  # noqa: F811
    """Zu einem Zeitpunkt vorspulen, wenn er noch kommt."""
    if t > dt_util.now().timestamp():
        haus.f.move_to(datetime.fromtimestamp(t, TZ))
        await haus.vor(seconds=60)


def uhr(t):
    return datetime.fromtimestamp(t, TZ).strftime("%H:%M")


async def test_ohne_freigabe_geht_kein_befehl_heraus(P):
    """Einen ganzen Tag lang: Der Plan steht, schaltet aber nichts – auch das Modul bekommt keine Vorgabe."""
    b = block(P, "ww")
    assert b and b["quelle"] == "sonne" and P.stufe("ww") == "vorschlagen", P.plan
    P.sp.clear()
    for _ in range(26):
        await P.haus.vor(minutes=30)
        assert P.ww() is None and P.auto() is None and P.heiz_delta() == 0.0
    assert not [x for x in P.sp if x[0] in ("switch", "button", "notify")], P.sp
    assert not [e for e in P.haus.liste() if e["m"] == "pn"]


async def test_warmwasser_nach_plan(P):
    await P.einstellen({"stufen": {"ww": "steuern"}, "ww": {"von": 9, "bis": 16, "max": 55}})
    b, h = block(P, "ww"), P.haus.h
    assert "09:00" <= uhr(b["s"]) and uhr(b["e"]) <= "16:00" and b["kwh"] == pytest.approx(3.5, abs=0.1) and b["e"] - b["s"] == 6300
    ab = dt_util.now().timestamp()
    await bis(P.haus, b["s"])
    h.states.async_set("sensor.netz", "-3000", {"unit_of_measurement": "W"})
    await P.haus.vor(minutes=2)
    assert h.states.get("switch.stab").state == "on" and P.ww()["temp"] == 55
    e = P.haus.e("start")
    assert e["m"] == "pn" and e["titel"] == "Warmwasser heizt nach Plan" and e["geht"] and e["gruende"][0]["n"] == "Eigener Sonnenstrom", e
    assert not [x for x in P.haus.liste("ww") if x["a"].startswith("stab") and x["t"] >= ab]    # ein Vorgang, ein Eintrag
    h.states.async_set("sensor.oben", "55.5", {"unit_of_measurement": "°C"})
    await P.haus.vor(minutes=2)
    assert h.states.get("switch.stab").state == "off"                             # nie über die Höchsttemperatur
    h.states.async_set("sensor.oben", "50", {"unit_of_measurement": "°C"})
    await P.haus.vor(minutes=2)
    assert h.states.get("switch.stab").state == "on"
    h.states.async_set("sensor.netz", "2500", {"unit_of_measurement": "W"})       # Wolke: mit Sonne geplant heißt nicht mit Netzstrom heizen
    await P.haus.vor(minutes=6)
    assert h.states.get("switch.stab").state == "off"
    h.states.async_set("sensor.netz", "-3000", {"unit_of_measurement": "W"})
    await P.haus.vor(minutes=6)
    assert h.states.get("switch.stab").state == "on"
    await bis(P.haus, b["e"])
    await P.haus.vor(minutes=6)
    assert h.states.get("switch.stab").state == "off" and P.ww() is None
    assert not block(P, "ww") or uhr(block(P, "ww")["s"]) and block(P, "ww")["s"] > b["e"] + 6 * 3600   # heute nicht noch einmal


async def _im_block(P):
    await P.einstellen({"stufen": {"ww": "steuern"}})
    b = block(P, "ww")
    await bis(P.haus, b["s"])
    P.haus.h.states.async_set("sensor.netz", "-3000", {"unit_of_measurement": "W"})
    await P.haus.vor(minutes=2)
    assert P.haus.h.states.get("switch.stab").state == "on"
    return b


async def test_not_aus_mitten_im_block(P):
    await _im_block(P)
    await P.not_aus("Kind")
    await P.haus.vor(minutes=6)
    assert P.haus.h.states.get("switch.stab").state == "off" and P.ww() is None
    s = P.stand()
    assert s["stopp"]["wer"] == "Kind" and s["stopp"]["zu"][0] == {"zeile": "ww", "n": "Warmwasser", "t": "heizt wieder nach Zeitplan"} and s["wartet"] == []
    await P.haus.vor(minutes=40)
    assert P.haus.h.states.get("switch.stab").state == "off"
    await P.wieder_an("Alex")
    await P.haus.vor(minutes=6)
    assert P.stand()["stopp"] is None and P.stufe("ww") == "steuern"
    assert P.haus.h.states.get("climate.bad").state == "heat"     # Heizplan lief die ganze Zeit


async def test_abwesend_mitten_im_block(P):
    await _im_block(P)
    await P.haus.h.data[D]["presence"].async_set({"mode": "away"})
    P.haus.h.data[D]["wasser"].state["away"] = True
    await P.haus.vor(minutes=6)
    assert P.ww() is None and P.haus.h.states.get("switch.stab").state == "off"
    assert not block(P, "ww")                                      # neu gerechnet, sobald jemand geht


async def test_neustart_mitten_im_block(P):
    from custom_components.fenster_heizung.kern.hausplan import HausplanDienst
    b = await _im_block(P)
    await P._store.async_save(P._daten())
    n = HausplanDienst(P.haus.h)
    n.sponsor = lambda: True
    await n.async_start()
    P.async_stop()
    P.haus.h.data[D]["kern"].hausplan = n
    assert n.ww() == {"temp": 55.0, "stab": True, "sonne": True} and block(n, "ww")["e"] == b["e"]
    n0 = len([e for e in P.haus.liste() if e["m"] == "pn"])
    await P.haus.vor(minutes=3)
    assert P.haus.h.states.get("switch.stab").state == "on" and len([e for e in P.haus.liste() if e["m"] == "pn"]) == n0   # kein zweiter Eintrag
    n.async_stop()


async def test_zuruecknehmen_gilt_fuer_heute(P):
    await _im_block(P)
    assert await P.haus.zurueck("start") == "Der Plan lässt dieses Gerät heute in Ruhe"
    await P.haus.vor(minutes=30)
    assert P.haus.h.states.get("switch.stab").state == "off" and P.ww() is None and not [w for w in P.wartet() if w["zeile"] == "ww" and P._tag(w["s"]) == "2027-01-13"]


async def test_ja_gilt_einmal(P):
    v = P.wartet()[0]
    assert v["zeile"] == "ww"
    await P.antwort(v["k"], True, "Alex")
    b = block(P, "ww")
    assert (b["s"], b["e"]) == (v["s"], v["e"]) and P.stufe("ww") == "vorschlagen"
    await bis(P.haus, b["s"])
    P.haus.h.states.async_set("sensor.netz", "-3000", {"unit_of_measurement": "W"})
    await P.haus.vor(minutes=2)
    assert P.haus.h.states.get("switch.stab").state == "on"
    with pytest.raises(ValueError):
        await P.antwort("ww|2027-01-20", True)


async def test_vorheizen_hebt_um_ein_grad_und_fenster_geht_vor(P):
    from pytest_homeassistant_custom_component.common import async_fire_time_changed  # noqa: F401
    h = P.haus.h
    for c in P.haus.raum.values():
        c.room_power_kw = lambda innen=None: 2.0
    await P.einstellen({"stufen": {"heizung": "steuern"}, "heizung": {"art": "wp", "von": 10, "bis": 16, "k": 1}})
    b = block(P, "heizung")
    assert b, (P.ein, P.fehlt)
    await bis(P.haus, b["s"])
    await P.haus.vor(minutes=2)
    assert P.haus.soll() == 22 and P.haus.soll("climate.flur") == 22
    h.states.async_set("binary_sensor.bad", "on")
    await P.haus.vor(minutes=2)
    assert h.states.get("climate.bad").state == "off"             # Fenster offen geht vor
    h.states.async_set("binary_sensor.bad", "off")
    await P.haus.vor(minutes=1)
    await bis(P.haus, b["e"])
    await P.haus.vor(minutes=2)
    assert P.haus.soll("climate.flur") == 21


async def test_auto_nach_plan_und_ziel_zur_abfahrt(P):
    wb = await _auto(P.haus, "500")
    P.haus.h.states.async_set("sensor.soc", "60", {"unit_of_measurement": "%"})
    await wb.async_set({"vehicles": [{"id": "id4", "name": "ID.4", "ids": [], "mode": "pv", "limit": 80, "cap": 50, "ent": {"soc": "sensor.soc"}, "dep": {"on": True, "soc": 80, "time": "07:00"}}], "defVeh": "id4", "cap": 50})
    wb._price_list = _liste
    await P.haus.vor(minutes=3)
    await wb.forecast(force=True)
    await P.einstellen({"stufen": {"auto": "steuern"}})
    B = [b for b in P.plan["bloecke"] if b["zeile"] == "auto"]
    assert B and P.auto(), {k: v for k, v in wb.plan_view().items() if k in ('ok', 'why', 'need', 'deadline', 'soc', 'target')} | {'bl': P.plan['bloecke'], 'an': P.haus.h.data[D]['kern'].modul_aktiv('ev'), 'car': wb.info.get('car')}
    assert sum(b["kwh"] for b in B) == pytest.approx(10 / 0.9, abs=0.2) and all(b["e"] <= P.ein["auto"]["bis"] for b in B)
    erster = B[0]
    P.haus.h.states.async_set("sensor.netz", "500", {"unit_of_measurement": "W"})
    if erster["s"] > dt_util.now().timestamp() + 120:
        await P.haus.vor(minutes=2)
        assert P.haus.h.states.get("switch.wb").state == "off" and wb.want["state"] == "plan_wartet", wb.want
    await bis(P.haus, erster["s"])
    P.haus.h.states.async_set("sensor.netz", "-4500", {"unit_of_measurement": "W"})
    await P.haus.vor(minutes=3)
    assert P.haus.h.states.get("switch.wb").state == "on", wb.want
    _laedt(P.haus, True)
    await P.not_aus("Alex")
    assert P.auto() is None                                        # danach gilt wieder der Ladeplan von Modul 8
    await P.haus.vor(minutes=2)
    assert wb.cfg["vehicles"][0]["dep"]["on"] and wb.cfg["vehicles"][0]["dep"]["soc"] == 80            # am Modul wurde nichts verstellt


async def _liste(now):
    a = now.replace(minute=0, second=0, microsecond=0)
    return [{"start": a + timedelta(hours=i), "ct": _preise((a + timedelta(hours=i)).hour), "level": None} for i in range(36)], "Test", "h"


async def test_geraet_startet_nur_bereit_und_nur_einmal(P):
    h = P.haus.h
    g, W = h.data[D]["geraete"], h.data[D]["wasser"]
    await W.async_set_modules({**W.modules, "gs": {"devices": [{"id": "wm", "name": "Waschmaschine", "ent": "sensor.wm", "thr": 5, "end": 3, "typ": "wasch"}]}})
    t = dt_util.now().timestamp()
    g.rlog = [{"d": "wm", "n": "Waschmaschine", "t": int(t - i * 2 * 86400 + 9 * 3600), "kwh": 0.9, "g": .4, "c": .2, "s": .5, "b": 0, "sv": .1, "dur": 6000} for i in range(8, 0, -1)]
    g.durs["wm"], g.typ["wm"] = [6000] * 6, 540.0
    druck = []

    async def press(c):
        druck.append(c.data["entity_id"])
    h.services.async_register("button", "press", press)
    h.states.async_set("button.wm_start", "unavailable")
    h.states.async_set("binary_sensor.wm_fern", "off")
    await P.rechnen()
    assert block(P, "g:wm") and [w for w in P.wartet() if w["zeile"] == "g:wm"], P.ein
    with pytest.raises(ValueError, match="Ohne Fernstart"):
        await P.einstellen({"stufen": {"g:wm": "steuern"}})
    await P.einstellen({"stufen": {"g:wm": "steuern"}, "geraete": {"wm": {"start": "button.wm_start", "bereit": "binary_sensor.wm_fern"}}})
    b = block(P, "g:wm")
    await bis(P.haus, b["s"])
    await P.haus.vor(minutes=2)
    assert not druck                                               # nicht beladen, nicht bereit: nichts passiert
    b = block(P, "g:wm")
    h.states.async_set("button.wm_start", "unknown")
    h.states.async_set("binary_sensor.wm_fern", "on")
    await bis(P.haus, b["s"])
    await P.haus.vor(minutes=5)
    assert druck == ["button.wm_start"]


async def test_vorschlaege_aufs_handy_hoechstens_drei(P):
    from homeassistant.core import Context
    h, m = P.haus.h, []

    async def handy(c):
        m.append(dict(c.data))
    h.services.async_register("notify", "alex", handy)
    await P._vorschlagen()
    assert not m                                                   # ohne Wunsch keine Meldung
    await P.einstellen({"push": {"an": True, "to": ["notify.alex"]}})
    await P._vorschlagen()
    await P._vorschlagen()
    await h.async_block_till_done()
    assert len(m) == 1 and m[0]["title"].startswith("Warmwasser heizt um") and [a["title"] for a in m[0]["data"]["actions"]] == ["Ja", "Heute nicht"]
    a = m[0]["data"]["actions"][0]["action"]
    await h.auth.async_create_user("Besitzer")                      # der erste Benutzer ist immer Administrator
    h.bus.async_fire("mobile_app_notification_action", {"action": a}, context=Context(user_id=(await h.auth.async_create_user("Gast")).id))
    await h.async_block_till_done()
    assert not P.ja                                                # nur Administratoren
    adm = await h.auth.async_create_user("Alex", group_ids=["system-admin"])
    h.bus.async_fire("mobile_app_notification_action", {"action": a}, context=Context(user_id=adm.id))
    await h.async_block_till_done()
    assert list(P.ja.values()) == ["Alex"]


async def test_umzug_vom_autopiloten_und_rechte(P, hass_ws_client=None):
    from custom_components.fenster_heizung.kern.hausplan import aus_autopilot
    aus = aus_autopilot({"cfg": {"stage": "off", "notify": ["notify.alex"]}})
    assert aus["grund"] == "zeigen" and not aus["push"]["an"]
    an = aus_autopilot({"cfg": {"stage": "confirm", "notify": ["notify.alex"], "parts": {"car": False}}})
    assert an["grund"] == "vorschlagen" and an["stufen"] == {"auto": "zeigen"} and an["push"] == {"an": True, "to": ["notify.alex"]}
    assert "steuern" not in {**aus["stufen"], **an["stufen"]}.values()
    P.sponsor = lambda: False
    with pytest.raises(ValueError, match="Sponsor"):
        await P.einstellen({"stufen": {"ww": "steuern"}})
    P.cfg["stufen"]["ww"] = "steuern"
    assert P.stufe("ww") == "vorschlagen"                          # abgelaufener Schlüssel: der Plan steuert nicht weiter
