"""Modul 1 (2027.1.1n6) im echten Home Assistant: Regeln fürs Haus, Umzug ohne Änderung, Abschied der Pausen-Sensoren."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import haus  # noqa: E402, F401
from homeassistant.helpers import entity_registry as er  # noqa: E402
from custom_components.fenster_heizung import api  # noqa: E402
from custom_components.fenster_heizung.mx_extras import clean_cfg  # noqa: E402
from custom_components.fenster_heizung.raumregeln import REGELN, altdaten, benutzt, haeufigste, raum_werte  # noqa: E402

D = "fenster_heizung"


def _e(haus, r):  # noqa: F811
    return haus.h.config_entries.async_get_entry(haus.raum[r].entry.entry_id)


def _gilt(haus, r):  # noqa: F811
    e = _e(haus, r)
    return raum_werte({**e.data, **e.options})


async def test_umzug_aendert_in_keinem_raum_etwas(haus):  # noqa: F811
    for r in ("bad", "flur"):
        assert _e(haus, r).options == {}, "der Umzug schreibt nichts in die Räume"
    W = haus.h.data[D]["raumregeln"].werte
    assert set(W) == set(REGELN) and W["open_delay"] == 60 and W["close_delay"] == 30 and W["fuel"] == "erdgas"


async def test_haus_wert_zieht_nur_folgende_raeume_mit(haus):  # noqa: F811
    R = haus.h.data[D]["raumregeln"]
    haus.h.config_entries.async_update_entry(_e(haus, "flur"), options={"open_delay": 900})
    await haus.h.async_block_till_done()
    ctrl = _e(haus, "bad").runtime_data
    await R.async_setzen({"open_delay": 180, "action": "setback"})
    await haus.h.async_block_till_done()
    assert (_gilt(haus, "bad")["open_delay"], _gilt(haus, "flur")["open_delay"]) == (180, 900)
    assert _gilt(haus, "flur")["action"] == "setback", "die Abweichung gilt nur für das eine Feld"
    assert _e(haus, "bad").runtime_data is ctrl, "Regeln gelten ohne Neuladen des Raums"
    assert ctrl.cfg["open_delay"] == 180
    with pytest.raises(ValueError):
        await R.async_setzen({"open_delay": 10 ** 7})
    assert R.werte["open_delay"] == 180


async def test_neue_verzoegerung_gilt_sofort_bei_offenem_fenster(haus):  # noqa: F811
    h = haus.h
    h.states.async_set("binary_sensor.bad", "on", {"friendly_name": "Fenster Bad"})
    await haus.vor(seconds=30)
    await h.data[D]["raumregeln"].async_setzen({"open_delay": 600})
    await h.async_block_till_done()
    await haus.vor(minutes=3)
    assert not _e(haus, "bad").runtime_data.active
    await haus.vor(minutes=9)
    assert _e(haus, "bad").runtime_data.active


async def test_geraete_aendern_laedt_den_raum_neu(haus):  # noqa: F811
    ctrl = _e(haus, "bad").runtime_data
    haus.h.states.async_set("binary_sensor.zwei", "off")
    haus.h.config_entries.async_update_entry(_e(haus, "bad"), options={"window_sensors": ["binary_sensor.bad", "binary_sensor.zwei"]})
    await haus.h.async_block_till_done()
    assert _e(haus, "bad").runtime_data is not ctrl


async def test_raum_ohne_thermostat_laesst_sich_speichern(haus):  # noqa: F811
    """Ticket 517ae21932: Der Dialog von Home Assistant legt Räume ohne Thermostat an. Ihre Einstellungen müssen sich ändern lassen."""
    h = haus.h
    h.states.async_set("binary_sensor.eg", "off")
    fl = await h.config_entries.flow.async_init(D, context={"source": "user"})
    r = await h.config_entries.flow.async_configure(fl["flow_id"], {"name": "Flur EG", "window_sensors": ["binary_sensor.eg"], "thermostats": []})
    await h.async_block_till_done()
    rid = r["result"].entry_id

    class Verbindung:
        user = type("U", (), {"is_admin": True, "id": "u", "name": "Admin"})()

        def __init__(self):
            self.antwort = {}

        def send_result(self, _i, r=None):
            self.antwort = {"success": True, "result": r}

        def send_error(self, _i, _c, t):
            self.antwort = {"success": False, "error": t}

    async def ruf(n, **kw):
        t = kw.pop("t")
        fn, c = getattr(api, f"ws_{t}"), Verbindung()
        fn(h, c, fn._ws_schema({"id": n, "type": f"{D}/{t}", "entry_id": rid, **kw}))
        await h.async_block_till_done()
        return c.antwort

    o = (await ruf(1, t="get_options"))["result"]["options"]
    assert o["thermostats"] == []
    x = await ruf(2, t="set_options", options={**o, "notify_after": 5})
    assert x["success"], x
    await h.async_block_till_done()
    e = h.config_entries.async_get_entry(rid)
    assert e.options["notify_after"] == 5 and e.options["thermostats"] == [] and e.state.value == "loaded"
    assert not (await ruf(3, t="set_options", options={**o, "window_sensors": []}))["success"], "ein vorhandener Kontakt geht nicht still verloren"
    h.states.async_set("climate.eg", "heat", {"temperature": 20})
    assert (await ruf(4, t="set_options", options={**o, "thermostats": ["climate.eg"]}))["success"]
    await h.async_block_till_done()
    assert not (await ruf(5, t="set_options", options=o))["success"]
    assert (await ruf(6, t="set_options", options=o, zurueck=True))["success"], "Rückgängig stellt den Stand davor her"
    await h.async_block_till_done()
    h.states.async_set("binary_sensor.eg", "on")
    await haus.vor(minutes=3)
    assert h.config_entries.async_get_entry(rid).state.value == "loaded"


async def test_unbenutzte_pausen_sensoren_gehen_benutzte_bleiben(haus, tmp_path):  # noqa: F811
    h, reg, R = haus.h, er.async_get(haus.h), haus.h.data[D]["raumregeln"]
    rid = haus.raum["bad"].entry.entry_id
    ids = [reg.async_get_or_create("sensor", D, f"{rid}_{k}", config_entry=_e(haus, "bad"), suggested_object_id=f"bad_{k}").entity_id for k in ("minutes_today", "minutes_month", "minutes_year")]
    h.config.config_dir = str(tmp_path)
    (tmp_path / "automations.yaml").write_text(f"- trigger:\n    entity_id: {ids[1]}\n")
    (tmp_path / ".storage").mkdir()
    (tmp_path / ".storage" / "lovelace.haus").write_text('{"cards": [{"entity": "%s_alt"}]}' % ids[2])
    R.pausen = None
    await R._pausen_pruefen()
    assert reg.async_get(ids[0]) is None and reg.async_get(ids[1]) is not None and reg.async_get(ids[2]) is None
    assert R.pausen == {rid: ["minutes_month"]}


async def test_im_zweifel_bleibt_alles(haus, monkeypatch):  # noqa: F811
    h, reg, R = haus.h, er.async_get(haus.h), haus.h.data[D]["raumregeln"]
    x = reg.async_get_or_create("sensor", D, f"{haus.raum['bad'].entry.entry_id}_minutes_today", config_entry=_e(haus, "bad")).entity_id

    def kaputt(*_a):
        raise OSError("nicht lesbar")
    monkeypatch.setattr("custom_components.fenster_heizung.raumregeln.benutzt", kaputt)
    R.pausen = None
    await R._pausen_pruefen()
    assert reg.async_get(x) is not None and R.pausen is None
    assert R.pausen_sensoren("neuer_raum", True) == [], "neue Räume bekommen sie nicht mehr"


def test_haeufigster_wert_und_altfelder(tmp_path):
    R = [raum_werte({"open_delay": x, "block_from": b, "block_to": b and "06:00"}) for x, b in ((60, "22:00"), (300, None), (300, None))]
    H = haeufigste(R)
    assert H["open_delay"] == 300 and H["block_from"] is None
    assert altdaten({"a": 1}, {}) is None
    d, o = altdaten({"gas_kwh_per_m3": 9.8, "name": "Bad"}, {"notify_service": "notify.a, notify.b"})
    assert d == {"name": "Bad"} and o == {"notify_service": ["notify.a", "notify.b"], "energy_per_unit": 9.8}
    assert altdaten(d, o) is None
    assert benutzt(["sensor.x"], tmp_path) == set()


async def test_heizkosten_nehmen_den_gaszaehler_aus_haus(haus):  # noqa: F811
    """„haus“ = Zähler aus Haus › Gas, m³ zählen mit dem Brennwert von dort; Wh und kWh wie bisher."""
    h = haus.h
    x = h.data[D]["mxx"]
    await h.data[D]["haus"].async_set({"gas": {"ent": "sensor.gas", "brw": 11.0}})
    x.cfg = clean_cfg({"hk": {"meter": "haus"}})
    h.states.async_set("sensor.gas", "100", {"unit_of_measurement": "m³"})
    assert x.cfg["hk"]["meter"] == "haus" and x._zaehler_kwh() == 1100
    x.cfg = clean_cfg({"hk": {"meter": "sensor.waerme"}})
    assert x._zaehler_kwh() is None
    h.states.async_set("sensor.waerme", "2500", {"unit_of_measurement": "Wh"})
    assert x._zaehler_kwh() == 2.5
