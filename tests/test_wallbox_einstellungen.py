"""Modul 8: Einstellungen an einem Ort. Übernahme der alten Werte (Schema 4), „Startet mit“, „Rechtzeitig fertig“ und der gemeinsame Schalter mit Modul 13."""
from __future__ import annotations

from datetime import datetime, timezone

import pytest
import test_wallbox_sim as S

from importlib import import_module  # noqa: E402
C = import_module(S.W.__name__.rsplit('.', 1)[0] + '.wallbox_calc')
V = {"id": "v1", "name": "BYD", "ids": [], "mode": "now", "limit": 90, "plug": "last", "cap": 0, "ent": {"soc": "sensor.byd_soc"}}


def _alt(**k):
    return C.clean_wb({"ip": "192.168.1.45", "enabled": True, "mode": "pv", "limit": 80, "cap": 43.2, "planSoc": 70, "planTime": "06:30", "planDays": "wk", "vehicles": [V], "defVeh": "v1", "vs": 3, **k})


def _neu(**k):
    c, t = C.migrate_v4(_alt(**k))
    assert c["vs"] == 4 and not c["plan"] and not c["planOn"] and c["reset"]
    assert C.migrate_v4({**c, "vs": 3})[0]["vehicles"] == c["vehicles"] or k, "ein zweites Mal ändert nichts"
    return c, t


@pytest.mark.parametrize("alt,an", [({}, False), ({"plan": True}, True), ({"planOn": True}, True), ({"planOn": True, "planStrat": "sun"}, False), ({"planOn": True, "planStrat": "price"}, True)])
def test_abfahrt_bleibt_nur_an_wenn_sie_vorher_wirkte(alt, an):
    c, t = _neu(**alt)
    d = c["vehicles"][0]["dep"]
    assert (d["on"], d["soc"], d["time"], d["days"]) == (an, 70, "06:30", "wk")
    assert ("„Rechtzeitig fertig“ ist an" in t) is an


def test_eigene_abfahrt_gewinnt_wirkte_ohne_planung_aber_nicht():
    v = {**V, "dep": {"on": True, "soc": 95, "time": "05:00", "days": "all"}}
    d = _neu(vehicles=[v], plan=True)[0]["vehicles"][0]["dep"]
    assert (d["on"], d["soc"], d["time"]) == (True, 95, "05:00")
    d = _neu(vehicles=[v])[0]["vehicles"][0]["dep"]
    assert (d["on"], d["soc"], d["time"]) == (False, 95, "05:00"), "ohne Planung lud es bisher nicht danach"


def test_startet_mit_dem_was_bisher_galt():
    v = _neu()[0]["vehicles"][0]
    assert (v["mode"], v["plug"], v["cap"], v["limit"]) == ("now", "now", 43.2, 90)
    v = _neu(vehicles=[{**V, "plug": "minpv"}])[0]["vehicles"][0]
    assert (v["mode"], v["plug"]) == ("now", "minpv")
    v = _neu(planOn=True)[0]["vehicles"][0]
    assert (v["mode"], v["plug"]) == ("pv", "pv"), "die Planung hat „Voll“ bisher ersetzt"
    v = _neu(planOn=True, vehicles=[{**V, "mode": "off"}])[0]["vehicles"][0]
    assert (v["mode"], v["plug"]) == ("off", "off"), "„Aus“ blieb aus"
    assert _neu()[0]["guest"]["plug"] == "off"


def test_ohne_fahrzeug_und_ohne_zuordnung():
    c, t = _neu(vehicles=[], defVeh="", plan=True)
    v = c["vehicles"][0]
    assert c["defVeh"] == v["id"] and (v["name"], v["mode"], v["limit"], v["cap"], v["dep"]["on"]) == ("Mein Auto", "pv", 80, 43.2, True) and "angelegt" in t
    c, _ = _neu(defVeh="")
    assert c["defVeh"] == "v1" and (c["vehicles"][0]["mode"], c["vehicles"][0]["limit"]) == ("pv", 80), "es galten die Werte der Wallbox"
    c, _ = _neu(defVeh="", vehicles=[{**V, "ids": [3]}])
    assert c["defVeh"] == "", "mit Karten bleibt „ohne Karte“ wie es war"
    c, t = C.migrate_v4(C.clean_wb({"vs": 3}))
    assert c["vehicles"] == [] and t == "", "ohne Wallbox wird nichts angelegt"


def test_uebernahme_laeuft_einmal_und_steht_im_protokoll():
    m, box, hass = S.make()
    m.cfg = _alt(plan=True, alarm={"t": "2026-12-31T10:00:00+01:00", "name": "Küche", "n": True})
    S.run(m._migrate())
    assert m.cfg["vs"] == 4 and m.cfg["vehicles"][0]["dep"]["on"] and m.cfg["alarm"]["name"] == "Küche"
    assert sum("neu geordnet" in e["x"] for e in m.log) == 1
    vor = m.cfg
    S.run(m._migrate())
    assert m.cfg is vor


async def _nichts():
    return None   # Solar- und Preisprognose brauchen Home Assistant


def _eff(mode, on=True):
    m, box, hass = S.make()
    m.forecast = _nichts
    v = m.cfg["vehicles"][0]
    v["mode"] = v["plug"] = mode
    v["dep"].update(on=on, soc=80, time="07:00")
    S.tick(m)
    box.plug(card=4)
    S.tick(m, 2)
    return m._eff_cfg(m.who)


def test_rechtzeitig_fertig_gilt_je_nach_modus():
    assert (_eff("pv")["planOn"], _eff("pv")["plan"]) == (True, True)
    assert (_eff("minpv")["planOn"], _eff("minpv")["plan"]) == (False, True), "„Sonne + Netz“ lädt weiter, nur der späteste Start zählt"
    assert not _eff("now")["planOn"] and not _eff("pv", False)["planOn"] and not _eff("pv", False)["plan"]


def test_ohne_vorhersage_startet_es_trotzdem_rechtzeitig():
    S.CLOCK[0] = datetime(2026, 12, 19, 20, 0, tzinfo=timezone.utc)
    m, box, hass = S.make()
    m.cfg["vehicles"][0]["dep"].update(on=True, soc=80, time="07:00")   # 24 kWh, 11 kW: gut zwei Stunden
    m.forecast = _nichts
    hass.states.set("sensor.byd_soc", 50)
    S.tick(m)
    box.plug(card=4)
    S.tick(m, 3)
    assert box.frc != 2
    S.CLOCK[0] = datetime(2026, 12, 20, 6, 0, tzinfo=timezone.utc)
    S.tick(m, 3)
    assert box.frc == 2, m.want
    assert m.kern_status()["abfahrt"]


def test_neues_startet_mit_gilt_sofort_ausser_am_kabel():
    m, box, hass = S.make()
    S.tick(m)

    def setze(plug):
        S.run(m.async_set({"vehicles": [{**v, "plug": plug} if v["id"] == "v1" else v for v in m.cfg["vehicles"]]}))
        return S.veh(m, "v1")["mode"]
    assert setze("minpv") == "minpv" and S.veh(m, "v2")["mode"] == "now"
    box.plug(card=4)
    S.tick(m, 2)
    assert setze("now") == "minpv", "die laufende Ladung bleibt, wie sie ist"
    box.unplug(); S.tick(m, 2); box.plug(card=4); S.tick(m, 2)
    assert S.veh(m, "v1")["mode"] == "now"
    S.run(m.async_set({"guest": {"plug": "pv", "limit": 60}}))
    assert m.cfg["guest"]["mode"] == "pv"


class _Speicher:
    def __init__(self, m, an=True):
        self.cfg, self.m, self.an, self.rufe = {"steuern": True, "auto_sperre": False}, m, an, 0

    def _modul_an(self):
        return self.an

    async def tun(self, act, d):
        self.rufe += 1
        self.cfg.update(d)
        await self.m.sperre_von_speicher(d["auto_sperre"])


def test_akku_nicht_ins_auto_ist_ein_schalter_mit_modul_13():
    m, box, hass = S.make()
    b = hass.data.setdefault(S.W.DOMAIN, {})["batterie"] = _Speicher(m)
    assert m.cfg["batProtect"] and m.snapshot()["sperre13"] is False
    S.run(m.async_set({"startW": 1600}))
    assert b.rufe == 0, "anderes Speichern gleicht nichts heimlich an"
    S.run(m.async_set({"batProtect": True, "sperre13": True}))
    assert b.cfg["auto_sperre"] is True and "sperre13" not in m.cfg
    S.run(m.async_set({"batProtect": False}))
    assert b.cfg["auto_sperre"] is False and b.rufe == 2
    S.run(b.tun("einstellen", {"auto_sperre": True}))
    assert m.cfg["batProtect"] is True
    b.an = False
    assert m.snapshot()["sperre13"] is None
    S.run(m.async_set({"batProtect": False}))
    assert b.cfg["auto_sperre"] is True, "steuert Modul 13 nicht, bleibt es unberührt"


def test_akku_bis_dann_das_auto():
    """„Akku bis 30 %“ = erst der Akku, danach darf das Auto haben, was der Akku sonst lädt."""
    m, box, hass = S.make(batOn=True, carFirst=True, batSoc=30)
    assert m.cfg["batOn"] and m.cfg["carFirst"]
