"""Modul 18: Regeln, Neustart, Alarm, Nachtzeit und Meldung im echten Home Assistant."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.core import ServiceCall  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401


@pytest.fixture
async def licht(haus):  # noqa: F811
    h, S = haus.h, haus.h.data[D]
    rufe: list[tuple[str, dict]] = []

    async def an(c: ServiceCall) -> None:
        for e in [c.data["entity_id"]] if isinstance(c.data["entity_id"], str) else c.data["entity_id"]:
            a = dict(h.states.get(e).attributes)
            if "brightness_pct" in c.data or "brightness" in c.data:
                a["brightness"] = c.data.get("brightness", round(c.data.get("brightness_pct", 0) * 2.55))
            h.states.async_set(e, "on", a)
        rufe.append(("an", dict(c.data)))

    async def aus(c: ServiceCall) -> None:
        for e in [c.data["entity_id"]] if isinstance(c.data["entity_id"], str) else c.data["entity_id"]:
            h.states.async_set(e, "off", dict(h.states.get(e).attributes))
        rufe.append(("aus", dict(c.data)))

    async def meld(c: ServiceCall) -> None:
        rufe.append(("meldung", dict(c.data)))
    h.services.async_register("light", "turn_on", an)
    h.services.async_register("light", "turn_off", aus)
    h.services.async_register("notify", "mobile_app_test", meld)
    h.states.async_set("light.flur_t", "off", {"friendly_name": "Flur", "color_mode": "brightness"})
    h.states.async_set("light.wohnen_t", "on", {"friendly_name": "Wohnen", "color_mode": "brightness", "brightness": 100})
    h.states.async_set("binary_sensor.flur_bewegung", "off", {"device_class": "motion"})
    h.states.async_set("sun.sun", "below_horizon", {})
    W = S["wasser"]
    await W.async_set_modules({**W.modules, "on": {**W.modules["on"], "li": True}})
    await h.async_block_till_done()
    haus.rufe, haus.M = rufe, S["module_fest"]
    haus.li = lambda: S["module_fest"].live["licht"][1]
    return haus


async def test_hand_und_neustart(licht):
    h, r = licht.h, licht.rufe
    await licht.M.async_call("licht", "set", {"rules": [{"id": "m", "t": "motion", "sensors": ["binary_sensor.flur_bewegung"], "lamps": ["light.flur_t"], "off_min": 5}]}, True)
    h.states.async_set("binary_sensor.flur_bewegung", "on", {"device_class": "motion"})
    await h.async_block_till_done()
    assert r[-1][0] == "an" and h.states.get("light.flur_t").state == "on"
    await h.services.async_call("light", "turn_off", {"entity_id": "light.flur_t"}, blocking=True)   # von Hand
    n = len(r)
    await licht.vor(minutes=3)
    assert len(r) == n and h.states.get("light.flur_t").state == "off"
    h.states.async_set("binary_sensor.flur_bewegung", "off", {"device_class": "motion"})
    await licht.vor(minutes=6)
    h.states.async_set("binary_sensor.flur_bewegung", "on", {"device_class": "motion"})
    await h.async_block_till_done()
    assert h.states.get("light.flur_t").state == "on"
    # Modul neu starten, während die Regel das Licht an hat
    W = h.data[D]["wasser"]
    alt = licht.li()
    await W.async_set_modules({**W.modules, "on": {**W.modules["on"], "li": False}})
    await W.async_set_modules({**W.modules, "on": {**W.modules["on"], "li": True}})
    await h.async_block_till_done()
    assert licht.li() is not alt and licht.li()._rs["m"]["mine"] == {"light.flur_t"}
    h.states.async_set("binary_sensor.flur_bewegung", "off", {"device_class": "motion"})
    await licht.vor(minutes=6)
    assert h.states.get("light.flur_t").state == "off"


async def test_alarm_nachtzeit_und_meldung(licht):
    h, r = licht.h, licht.rufe
    st = await licht.M.async_call("licht", "set", {"rules": [{"id": "a", "t": "alarm"}], "prefs": {"an": ["notify.mobile_app_test"]}}, True)
    assert st["nacht"] == st["ruhe"] and st["ruhe"] == [h.data[D]["kern"].meldungen.cfg["ruhe"][k] for k in ("von", "bis")]
    h.bus.async_fire(f"{D}_sicherheit", {"art": "alarm", "name": "Probe"})
    await h.async_block_till_done()
    assert h.states.get("light.wohnen_t").attributes["brightness"] == 255 and h.states.get("light.flur_t").state == "on"
    h.bus.async_fire(f"{D}_sicherheit", {"art": "ende"})
    await h.async_block_till_done()
    assert h.states.get("light.wohnen_t").attributes["brightness"] == 100 and h.states.get("light.flur_t").state == "off"
    await licht.vor(hours=2, minutes=3)
    m = [x[1] for x in r if x[0] == "meldung" and "Licht brennt noch" in x[1]["title"]]
    assert len(m) == 1 and h.data[D]["kern"].meldungen.heute("licht") == ["notify.mobile_app_test"]
    h.bus.async_fire("mobile_app_notification_action", {"action": m[0]["data"]["actions"][0]["action"]})
    await h.async_block_till_done()
    assert h.states.get("light.wohnen_t").state == "off"


async def test_szenen_starten_zurueck_und_tags(licht):
    h, r = licht.h, licht.rufe
    h.states.async_set("light.flur_t", "off", {"friendly_name": "Flur", "supported_color_modes": ["brightness"]})
    h.states.async_set("light.wohnen_t", "on", {"friendly_name": "Wohnen", "color_mode": "brightness", "supported_color_modes": ["brightness"], "brightness": 100})
    h.states.async_set("light.weg_t", "unavailable", {"friendly_name": "Keller"})
    S = [{"id": "night", "n": "Nacht", "s": [{"e": "light.flur_t", "an": True, "br": 10, "kel": 2200}, {"e": "light.wohnen_t", "an": False}, {"e": "light.weg_t", "an": False}]}]
    with pytest.raises(Exception, match="Administratoren"):
        await licht.M.async_call("licht", "set", {"szenen": S}, False)
    await licht.M.async_call("licht", "set", {"szenen": S}, True)
    st = await licht.M.async_call("licht", "act", {"a": "szene", "id": "night"}, False)   # starten darf jeder
    await h.async_block_till_done()
    assert "Keller nicht erreichbar" in st["msg"] and st["szlast"]["back"] and h.states.get("light.wohnen_t").state == "off"
    assert ("an", {"entity_id": ["light.flur_t"], "brightness_pct": 10}) in r   # kein Weißton, die Lampe kann keinen
    st = await licht.M.async_call("licht", "act", {"a": "szene_back"}, False)
    await h.async_block_till_done()
    assert h.states.get("light.flur_t").state == "off" and h.states.get("light.wohnen_t").attributes["brightness"] == 100 and not st["szlast"]["back"]
    # Der alte Tag „Gute Nacht“ und der neue mit Auswahl starten dieselbe Szene
    T = next(x for x in h.data[D].values() if type(x).__name__ == "TagManager")
    for act in ({"k": "li_night", "arg": None}, {"k": "li_scene", "arg": "night"}):
        h.states.async_set("light.wohnen_t", "on", dict(h.states.get("light.wohnen_t").attributes))
        T.async_quick_set([{"act": act}])
        x = await T.async_quick(0)
        await h.async_block_till_done()
        assert x["quick_res"]["ok"] and h.states.get("light.wohnen_t").state == "off", x["quick_res"]
    assert x["liszenen"] == [{"id": "night", "n": "Nacht", "i": "palette", "room": ""}]
    T.async_quick_set([{"act": {"k": "li_scene", "arg": "fort"}}])
    assert not (await T.async_quick(0))["quick_res"]["ok"]


async def test_alle_weg_steht_im_protokoll_und_laesst_sich_zuruecknehmen(licht):
    h, K = licht.h, licht.h.data[D]["kern"].protokoll
    for p in h.states.async_all("person"):
        h.states.async_set(p.entity_id, "not_home")
    h.states.async_set("person.anna", "home")
    await licht.M.async_call("licht", "set", {"rules": [{"id": "w", "t": "away", "delay_min": 0}]}, True)
    h.states.async_set("person.anna", "not_home")
    await h.async_block_till_done()
    assert h.states.get("light.wohnen_t").state == "off"
    e = next(x for x in reversed(K.p.liste) if x["m"] == "li")
    assert e["titel"] == "Licht ausgeschaltet" and "Wohnen" in e["satz"]
    await K.zurueck(e["id"], "Anna")
    await h.async_block_till_done()
    assert h.states.get("light.wohnen_t").attributes["brightness"] == 100 and h.states.get("light.wohnen_t").state == "on"
    p = await licht.M.async_call("licht", "act", {"a": "probe", "rule": {"id": "x", "t": "motion", "sensors": ["binary_sensor.flur_bewegung"]}}, True)
    assert p == {"probe": None}   # ohne Verlauf keine Vorschau, aber auch kein Fehler
