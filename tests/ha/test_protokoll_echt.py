"""next2 N7 – „Warum?“ und „Rückgängig“ in der vollständigen Integration in einem echten Home Assistant."""
from __future__ import annotations

import re
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch
from zoneinfo import ZoneInfo

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.core import ServiceCall  # noqa: E402
from homeassistant.util import dt as dt_util  # noqa: E402
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed  # noqa: E402

D = "fenster_heizung"
TZ = ZoneInfo("Europe/Berlin")
ALLE = [{"days": [0, 1, 2, 3, 4, 5, 6], "time": "06:00", "temp": 21}, {"days": [0, 1, 2, 3, 4, 5, 6], "time": "22:00", "temp": 17}]


class Haus:
    def __init__(self, hass, freezer):
        self.h, self.f = hass, freezer

    async def vor(self, **k):
        """Zeit in Schritten von höchstens einer Minute weiterdrehen (jeder Takt läuft)."""
        rest = timedelta(**k).total_seconds()
        while rest > 0:
            s = min(rest, 30)
            self.f.tick(s)
            rest -= s
            if n := self.h.states.get("sensor.netz"):   # der Netz-Sensor meldet sich laufend
                self.h.states.async_set("sensor.netz", n.state, dict(n.attributes), force_update=True)
            async_fire_time_changed(self.h, dt_util.utcnow())
            await self.h.async_block_till_done()

    async def um(self, h, m=0):
        """Ohne Zwischentakte auf eine Uhrzeit springen (vorwärts)."""
        jetzt = dt_util.now()
        ziel = jetzt.replace(hour=h, minute=m, second=0, microsecond=0)
        if ziel <= jetzt:
            ziel += timedelta(days=1)
        self.f.move_to(ziel)
        async_fire_time_changed(self.h, dt_util.utcnow())
        await self.h.async_block_till_done()
        await self.vor(seconds=60)

    @property
    def p(self):
        return self.h.data[D]["kern"].protokoll

    def liste(self, m=""):
        return self.p.verlauf(m)["liste"]

    def e(self, a):
        return next(x for x in self.liste() if x["a"] == a)

    async def zurueck(self, a):
        r = await self.p.zurueck(self.e(a)["id"], "Alex")
        await self.h.async_block_till_done()
        return r["text"]

    async def auto(self, a):
        r = await self.p.automatik(self.e(a)["id"])
        await self.h.async_block_till_done()
        return r["text"]

    def soll(self, e="climate.bad"):
        return self.h.states.get(e).attributes["temperature"]


@pytest.fixture
async def haus(hass, freezer, aioclient_mock):
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to(datetime(2027, 1, 13, 9, 0, tzinfo=TZ))
    hass.config.components.update({"frontend", "http", "panel_custom", "websocket_api", "webhook"})

    aioclient_mock.get(re.compile(".*"), json={})
    aioclient_mock.post(re.compile(".*"), json={})
    hass.http = MagicMock(async_register_static_paths=AsyncMock())

    async def klima(c: ServiceCall):
        for e in [c.data["entity_id"]] if isinstance(c.data["entity_id"], str) else c.data["entity_id"]:
            s = hass.states.get(e)
            if c.service == "set_temperature":
                hass.states.async_set(e, s.state, {**s.attributes, "temperature": c.data["temperature"]})
            else:
                hass.states.async_set(e, c.data["hvac_mode"], dict(s.attributes))

    async def schalter(c: ServiceCall):
        hass.states.async_set(c.data["entity_id"], "on" if c.service == "turn_on" else "off")

    async def zahl(c: ServiceCall):
        s = hass.states.get(c.data["entity_id"])
        hass.states.async_set(c.data["entity_id"], str(c.data["value"]), dict(s.attributes))

    for s in ("set_temperature", "set_hvac_mode"):
        hass.services.async_register("climate", s, klima)
    hass.services.async_register("number", "set_value", zahl)
    for r in ("bad", "flur"):
        hass.states.async_set(f"climate.{r}", "heat", {"temperature": 21.0, "current_temperature": 20.0, "hvac_modes": ["heat", "off"], "min_temp": 5, "max_temp": 30})
        hass.states.async_set(f"binary_sensor.{r}", "off", {"friendly_name": f"Fenster {r}"})
    hass.states.async_set("person.alex", "home", {"friendly_name": "Alex"})
    H = Haus(hass, freezer)
    with patch("custom_components.fenster_heizung._async_register_panel"), patch("custom_components.fenster_heizung.frontend"):
        E = {}
        for r in ("bad", "flur"):
            en = MockConfigEntry(domain=D, title=r.capitalize(), entry_id=f"raum_{r}_0123456789012345", data={
                "thermostats": [f"climate.{r}"], "window_sensors": [f"binary_sensor.{r}"], "open_delay": 60, "close_delay": 30, "action": "off"})
            en.add_to_hass(hass)
            E[r] = en
        assert await hass.config_entries.async_setup(E["bad"].entry_id)
        await hass.async_block_till_done()
        assert all(en.state.value == "loaded" for en in E.values())
        for s in ("turn_on", "turn_off"):   # nach dem Start: die Schalter-Plattform bringt ihre eigenen Dienste mit
            hass.services.async_register("switch", s, schalter)
        H.raum = {k: en.runtime_data for k, en in E.items()}
        for c in H.raum.values():
            await c.async_set_plan(True, ALLE, "heat")
        yield H
        for en in E.values():
            if hass.config_entries.async_get_entry(en.entry_id) is not None:
                await hass.config_entries.async_unload(en.entry_id)
        await hass.async_block_till_done()


# ---------------------------------------------------------------- Modul 1
async def test_fenster_pause_zuruecknehmen(haus):
    h = haus.h
    h.states.async_set("binary_sensor.bad", "on", {"friendly_name": "Fenster Bad"})
    await haus.vor(seconds=90)
    assert h.states.get("climate.bad").state == "off"
    e = haus.e("pause")
    assert e["titel"] == "Bad: Heizung pausiert" and e["geht"] and e["gruende"][0]["n"] == "Fenster Bad", e
    assert await haus.zurueck("pause") == "Bad heizt weiter, bis das Fenster einmal zu war"
    assert h.states.get("climate.bad").state == "heat"
    await haus.vor(minutes=10)
    assert h.states.get("climate.bad").state == "heat"   # Fenster weiter offen: keine neue Pause
    assert haus.e("pause")["weg"]["wer"] == "Alex" and not haus.e("pause")["geht"]
    h.states.async_set("binary_sensor.bad", "off")
    await haus.vor(seconds=60)
    h.states.async_set("binary_sensor.bad", "on")
    await haus.vor(seconds=90)
    assert h.states.get("climate.bad").state == "off"    # danach zählt das Fenster wieder
    h.states.async_set("binary_sensor.bad", "off")
    await haus.vor(seconds=60)
    assert h.states.get("climate.bad").state == "heat" and haus.liste()[0]["a"] == "weiter" and "geht" not in haus.liste()[0]


async def test_pause_von_hand_geaendert(haus):
    from custom_components.fenster_heizung.kern.protokoll import NichtMoeglich
    haus.h.states.async_set("binary_sensor.bad", "on")
    await haus.vor(minutes=5)
    haus.h.states.async_set("climate.bad", "heat", {**haus.h.states.get("climate.bad").attributes, "temperature": 23.0})
    await haus.vor(minutes=1)
    with pytest.raises(NichtMoeglich, match=r"Schon geändert um 9:05 Uhr"):
        await haus.zurueck("pause")
    assert haus.soll() == 23.0 and haus.raum["bad"].active
    assert haus.e("pause")["hin"] == "Schon geändert um 9:05 Uhr" and "geht" not in haus.e("pause")


async def test_wieder_automatisch_nach_pause(haus):
    haus.h.states.async_set("binary_sensor.bad", "on")
    await haus.vor(seconds=90)
    await haus.zurueck("pause")
    assert haus.e("pause")["haelt"]
    await haus.auto("pause")
    await haus.vor(seconds=90)
    assert haus.h.states.get("climate.bad").state == "off"


async def test_heizplan_zuruecknehmen_bis_zum_naechsten_schaltpunkt(haus):
    assert haus.soll() == 21
    await haus.um(22)
    assert haus.soll() == 17
    e = haus.e("plan")
    assert e["titel"].endswith("abgesenkt auf 17 °C") and e["unter"] == "Heizplan ab 22:00 Uhr", e
    r = await haus.p.zurueck(next(x["id"] for x in haus.liste("fh") if x["titel"].startswith("Bad")), "Alex")
    assert r["text"] == "Bad bleibt auf 21 °C bis 6:00 Uhr"
    await haus.vor(minutes=5)
    assert haus.soll() == 21 and haus.soll("climate.flur") == 17
    await haus.um(6)
    assert haus.soll() == 21
    await haus.um(22)
    assert haus.soll() == 17       # am nächsten Abend gilt der Plan wieder


async def test_heizplan_wieder_automatisch(haus):
    await haus.um(22)
    n = next(x["id"] for x in haus.liste("fh") if x["titel"].startswith("Bad"))
    await haus.p.zurueck(n, "Alex")
    assert haus.soll() == 21
    assert (await haus.p.automatik(n))["text"] == "Bad folgt wieder dem Heizplan"
    assert haus.soll() == 17


async def test_absenkung_zuruecknehmen(haus):
    pr = haus.h.data[D]["presence"]
    await haus.vor(minutes=1)
    await pr.async_set({"mode": "away"})
    await haus.vor(minutes=1)
    assert haus.soll() == 16 and haus.soll("climate.flur") == 16
    assert [x["a"] for x in haus.liste("fh")] == ["absenkung"]          # ein Eintrag für das ganze Haus
    await haus.zurueck("absenkung")
    await haus.vor(minutes=3)
    assert haus.soll() == 21 and haus.soll("climate.flur") == 21 and pr.effective() == "away"
    await pr.async_set({"temp": 15, "keep_mode": True})                 # reine Einstellung hebt es nicht auf
    assert haus.soll() == 21
    await pr.async_set({"mode": "home"})
    await haus.vor(minutes=1)
    await pr.async_set({"mode": "away"})
    await haus.vor(minutes=1)
    assert haus.soll() == 15


# ---------------------------------------------------------------- Modul 2
async def _wasser(haus, oben="50"):
    h = haus.h
    h.states.async_set("sensor.oben", oben, {"unit_of_measurement": "°C"})
    h.states.async_set("switch.stab", "off")
    h.states.async_set("climate.ww", "heat", {"temperature": 55.0, "min_temp": 20, "max_temp": 70, "hvac_modes": ["heat", "off"]})
    h.states.async_set("sensor.netz", "-3200", {"unit_of_measurement": "W"})
    await h.data[D]["general"].async_set({"pv": {"sensor": "sensor.netz", "sign": "import"}})
    ww = h.data[D]["wasser"]
    await ww.async_set_cfg({"ent": {"top": "sensor.oben", "src": "climate.ww", "rod": "switch.stab"}, "leg": {"on": False}, "pv": {"on": True, "min": 1800, "max": 60, "watt": 2000},
                            "heat": {"low": 42, "wd": [{"from": "05:00", "to": "12:00", "temp": 55}], "we": [{"from": "05:00", "to": "12:00", "temp": 55}]}})
    await haus.vor(minutes=2)
    return ww


async def test_heizstab_an_zuruecknehmen_bis_22_uhr(haus):
    await _wasser(haus)
    assert haus.h.states.get("switch.stab").state == "on", haus.h.data[D]["wasser"]._info
    e = haus.e("stab_an")
    assert e["frage"] == "Warum heizt der Heizstab?" and e["gruende"][0]["ist"] == "3,2 kW" and e["gruende"][0]["soll"] == "mindestens 1,8 kW", e
    assert await haus.zurueck("stab_an") == "Heizstab aus, bleibt aus bis 22:00"
    await haus.vor(minutes=20)
    assert haus.h.states.get("switch.stab").state == "off" and haus.liste("ww")[0]["a"] == "stab_an"   # kein zweiter Eintrag
    await haus.um(22, 1)
    await haus.vor(minutes=5)
    assert haus.h.states.get("switch.stab").state == "on"


async def test_heizstab_aus_zuruecknehmen_eine_stunde(haus):
    await _wasser(haus)
    haus.h.states.async_set("sensor.netz", "1500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=8)
    assert haus.h.states.get("switch.stab").state == "off" and haus.e("stab_aus")["unter"] == "Zu wenig Überschuss"
    await haus.zurueck("stab_aus")
    assert haus.h.states.get("switch.stab").state == "on"
    await haus.vor(minutes=30)
    assert haus.h.states.get("switch.stab").state == "on"
    await haus.vor(minutes=40)
    assert haus.h.states.get("switch.stab").state == "off"


async def test_verbruehschutz_bleibt_ueber_dem_zuruecknehmen(haus):
    await _wasser(haus)
    haus.h.states.async_set("sensor.netz", "1500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=8)
    await haus.zurueck("stab_aus")
    haus.h.states.async_set("sensor.oben", "66", {"unit_of_measurement": "°C"})
    await haus.vor(minutes=1)
    assert haus.h.states.get("switch.stab").state == "off"
    e = haus.liste("ww")[0]
    assert e["a"] == "schutz" and "geht" not in e
    haus.h.states.async_set("sensor.oben", "50", {"unit_of_measurement": "°C"})
    await haus.vor(minutes=5)
    assert haus.h.states.get("switch.stab").state == "off"


async def test_heizstab_von_hand_geaendert(haus):
    from custom_components.fenster_heizung.kern.protokoll import NichtMoeglich
    await _wasser(haus)
    haus.h.states.async_set("switch.stab", "off")
    with pytest.raises(NichtMoeglich, match="Schon geändert um 9:0"):
        await haus.zurueck("stab_an")


async def test_warmwasser_soll_zuruecknehmen(haus):
    await _wasser(haus)
    await haus.um(12)
    e = haus.e("plan")
    assert e["titel"] == "Warmwasser abgesenkt auf 42 °C" and e["geht"], e
    assert haus.h.data[D]["wasser"]._info["want"] == 42
    assert await haus.zurueck("plan") == "Warmwasser bleibt auf 55 °C bis 5:00 Uhr"
    await haus.vor(minutes=2)
    assert haus.h.data[D]["wasser"]._info["want"] == 55
    await haus.um(5, 1)       # am nächsten Tag gilt der Plan wieder
    assert haus.h.data[D]["wasser"].state["halten"] is None
    await haus.um(12, 1)
    assert haus.h.data[D]["wasser"]._info["want"] == 42


async def test_aufheizen_von_hand_ohne_rueckgaengig(haus):
    ww = await _wasser(haus)
    await ww.async_command("boost", True)
    e = haus.e("boost")
    assert e["unter"] == "Von Hand gestartet" and "geht" not in e


# ---------------------------------------------------------------- Modul 8
async def _auto(haus, netz="-6000"):
    h = haus.h
    h.states.async_set("switch.wb", "off")
    h.states.async_set("number.wb", "6", {"min": 6, "max": 16})
    h.states.async_set("sensor.wb_w", "0", {"unit_of_measurement": "W"})
    h.states.async_set("sensor.wb_st", "connected")
    h.states.async_set("sensor.netz", netz, {"unit_of_measurement": "W"})
    await h.data[D]["general"].async_set({"pv": {"sensor": "sensor.netz", "sign": "import"}})
    h.data[D]["wasser"].modules["on"]["ev"] = True   # Modul 8 an, sonst ruht die Regelung
    wb = h.data[D]["wallbox"]
    await wb.async_set({"enabled": True, "mode": "pv", "onMin": 1, "offMin": 1, "wbx": {"kind": "ha", "ph": 1, "ent": {"switch": "switch.wb", "current": "number.wb", "power": "sensor.wb_w", "status": "sensor.wb_st"}}})
    await haus.vor(minutes=3)
    return wb


def _laedt(haus, an):
    haus.h.states.async_set("sensor.wb_st", "charging" if an else "connected")
    haus.h.states.async_set("sensor.wb_w", "3680" if an else "0", {"unit_of_measurement": "W"})


async def test_laden_gestartet_zuruecknehmen_bis_abgesteckt(haus):
    wb = await _auto(haus)
    assert haus.h.states.get("switch.wb").state == "on", (wb.want, wb.info)
    e = haus.e("start")
    assert "lädt mit Sonne" in e["titel"] and e["geht"] and e["gruende"][1]["n"] == "Überschuss", e
    _laedt(haus, True)
    await haus.vor(minutes=1)
    assert "pausiert" in await haus.zurueck("start")
    await haus.vor(minutes=2)
    _laedt(haus, False)
    await haus.vor(minutes=15)
    assert haus.h.states.get("switch.wb").state == "off" and wb.want["state"] == "zurueck" and haus.liste("ev")[0]["a"] == "start"
    haus.h.states.async_set("sensor.wb_st", "disconnected")
    await haus.vor(minutes=1)
    assert wb._eingriff == "" and not haus.e("start")["haelt"]
    haus.h.states.async_set("sensor.wb_st", "connected")
    await haus.vor(minutes=3)
    assert haus.h.states.get("switch.wb").state == "on" and haus.liste("ev")[0]["geht"]


async def test_laden_wieder_automatisch(haus):
    wb = await _auto(haus)
    await haus.zurueck("start")
    await haus.vor(minutes=1)
    assert haus.h.states.get("switch.wb").state == "off"
    await haus.auto("start")
    await haus.vor(minutes=4)
    assert haus.h.states.get("switch.wb").state == "on" and wb._eingriff == "", (wb.want.get("state"), wb.want.get("reason"), wb._eingriff, wb._mem, wb._hold_until)


async def test_laden_pausiert_zuruecknehmen_kleinster_strom(haus):
    wb = await _auto(haus)
    _laedt(haus, True)
    await haus.vor(minutes=1)
    haus.h.states.async_set("sensor.netz", "4500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=4)
    assert haus.h.states.get("switch.wb").state == "off", wb.want
    assert haus.e("stopp")["unter"] == "Zu wenig Überschuss"
    _laedt(haus, False)
    await haus.zurueck("stopp")
    await haus.vor(minutes=2)
    assert haus.h.states.get("switch.wb").state == "on" and float(haus.h.states.get("number.wb").state) == 6
    assert wb.want["state"] == "zurueck"
    haus.h.states.async_set("sensor.wb_st", "disconnected")
    await haus.vor(minutes=1)
    assert wb._eingriff == ""


async def test_schnellstart_beendet_das_zuruecknehmen(haus):
    wb = await _auto(haus)
    await haus.zurueck("start")
    await wb.async_quick("h1")
    await haus.vor(minutes=1)
    assert wb._eingriff == "" and haus.h.states.get("switch.wb").state == "on" and not haus.e("start").get("haelt")


# ---------------------------------------------------------------- Speicher, Rechte, Abo
async def test_neustart_behaelt_protokoll_und_rueckweg(haus, hass_storage):
    haus.h.states.async_set("binary_sensor.bad", "on")
    await haus.vor(seconds=90)
    await haus.zurueck("pause")
    await haus.p.async_stop()
    d = hass_storage[f"{D}_protokoll"]["data"]
    assert d["liste"][-1]["weg"]["wer"] == "Alex" and haus.raum["bad"]._data()["weiter"] is True


async def test_schnittstelle_nur_admin_darf_zurueck(haus):
    from custom_components.fenster_heizung import api
    assert api.ws_protokoll_get._ws_command == f"{D}/protokoll_get" and api.ws_protokoll_zurueck._ws_command == f"{D}/protokoll_zurueck"

    class Con:
        def __init__(self, admin):
            self.user, self.out, self.err = type("U", (), {"is_admin": admin, "name": "Kim"})(), [], []

        def send_result(self, _i, r=None):
            self.out.append(r)

        def send_error(self, _i, c, t):
            self.err.append((c, t))

        def async_handle_exception(self, _m, e):
            raise e

    haus.h.states.async_set("binary_sensor.bad", "on")
    await haus.vor(seconds=90)
    nr = haus.e("pause")["id"]
    gast = Con(False)
    api.ws_protokoll_get(haus.h, gast, {"id": 1, "type": "x", "modul": ""})
    assert gast.out[0]["liste"][0]["id"] == nr
    from homeassistant.exceptions import Unauthorized
    with pytest.raises(Unauthorized):
        api.ws_protokoll_zurueck(haus.h, gast, {"id": 2, "type": "x", "nr": nr, "auto": False})
    chef = Con(True)
    api.ws_protokoll_zurueck(haus.h, chef, {"id": 3, "type": "x", "nr": nr, "auto": False})
    await haus.h.async_block_till_done()
    assert chef.out and chef.out[0]["eintrag"]["weg"]["wer"] == "Kim", chef.err
    api.ws_protokoll_zurueck(haus.h, chef, {"id": 4, "type": "x", "nr": nr, "auto": False})
    await haus.h.async_block_till_done()
    assert chef.err == [("nicht_moeglich", "Schon zurückgenommen.")]


async def test_heizstab_reagiert_nicht_kein_doppelter_eintrag(haus):
    haus.h.services.async_register("switch", "turn_on", lambda c: None)
    await _wasser(haus)
    await haus.vor(minutes=15)
    assert [x["a"] for x in haus.liste("ww")] == ["stab_an"]


# ---------------------------------------------------------------- Modul 1: Elektroheizer und Luftentfeuchter (N10)
async def test_elektroheizer_warum_und_rueckgaengig(haus):
    h = haus.h
    h.states.async_set("switch.heizer", "off", {"friendly_name": "Heizer Bad"})
    h.states.async_set("sensor.netz", "0", {"unit_of_measurement": "W"})
    await h.data[D]["general"].async_set({**h.data[D]["general"].data, "pv": {"sensor": "sensor.netz", "sign": "export", "reserve": 100, "delay": 1, "minrun": 1}})
    en = h.config_entries.async_get_entry("raum_bad_0123456789012345")
    h.config_entries.async_update_entry(en, options={**en.options, "htr_on": "on", "htr_entity": "switch.heizer", "htr_watt": 1000, "htr_target": 23})
    await h.async_block_till_done()
    h.states.async_set("sensor.netz", "2500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=6)
    assert h.states.get("switch.heizer").state == "on"
    e = haus.e("heizer")
    assert e["titel"] == "Bad: Elektroheizer an" and "1,0 kW" in e["unter"] and e["geht"] and e["gruende"]
    assert await haus.zurueck("heizer") == "Bad: Der Elektroheizer bleibt aus"
    await haus.vor(minutes=6)
    assert h.states.get("switch.heizer").state == "off" and haus.e("heizer")["weg"]["wer"] == "Alex"
    assert "darf wieder" in await haus.auto("heizer")
    await haus.vor(minutes=6)
    assert h.states.get("switch.heizer").state == "on"
    h.states.async_set("sensor.netz", "-1500", {"unit_of_measurement": "W"})
    await haus.vor(minutes=6)
    assert h.states.get("switch.heizer").state == "off" and haus.e("heizer_aus")["unter"] == "Kein Überschuss mehr"


async def test_entfeuchter_warum_und_heute_aus(haus):
    h = haus.h
    h.states.async_set("switch.trocken", "off", {"friendly_name": "Entfeuchter"})
    h.states.async_set("sensor.feuchte", "70", {"unit_of_measurement": "%"})
    en = h.config_entries.async_get_entry("raum_flur_0123456789012345")
    h.config_entries.async_update_entry(en, options={**en.options, "humidity_sensor": "sensor.feuchte"})
    await h.async_block_till_done()
    m = h.data[D]["entfeuchter"]
    await m.async_set({"devs": [{"id": "d1", "name": "Entfeuchter", "kind": "plug", "ent": "switch.trocken", "hi": 60, "lo": 50, "minrun": 0, "lock": 0}]})
    m._ds("d1")["loc"] = en.entry_id   # die Kennungen der Testräume haben ein anderes Format
    await haus.vor(minutes=3)
    assert h.states.get("switch.trocken").state == "on", m.live
    e = haus.e("trocken")
    assert e["titel"] == "Entfeuchter an (Flur)" and e["gruende"][0]["ist"] == "70 %" and e["geht"]
    assert await haus.zurueck("trocken") == "Entfeuchter bleibt heute aus"
    await haus.vor(minutes=3)
    assert h.states.get("switch.trocken").state == "off" and "trocken_aus" not in [x["a"] for x in haus.liste()]
    await haus.auto("trocken")
    await haus.vor(minutes=3)
    assert h.states.get("switch.trocken").state == "on", m.live
    h.states.async_set("sensor.feuchte", "48", {"unit_of_measurement": "%"})
    await haus.vor(minutes=3)
    assert h.states.get("switch.trocken").state == "off" and haus.e("trocken_aus")["gruende"][0]["soll"] == "unter 50 %"
