"""Modul 13 in der vollständigen Integration in einem echten Home Assistant, mit nachgebautem Zendure Manager (Version 1.4.6)."""
from __future__ import annotations

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.core import Context, ServiceCall  # noqa: E402
from homeassistant.helpers import device_registry as dr, entity_registry as er  # noqa: E402
from pytest_homeassistant_custom_component.common import MockConfigEntry  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401

OP, W, FG, ST, SOC = "select.zm_modus", "number.zm_watt", "select.hyper_sicherung", "sensor.hyper_status", "sensor.hyper_soc"
OPT = {"options": ["off", "manual", "smart", "smart_discharging", "smart_charging", "store_solar"]}


@pytest.fixture
async def B(haus):  # noqa: F811
    h = haus.h
    e = MockConfigEntry(domain="zendure_ha", data={"p1meter": "sensor.p1"})
    e.add_to_hass(h)
    dv, en = dr.async_get(h), er.async_get(h)
    m = dv.async_get_or_create(config_entry_id=e.entry_id, identifiers={("zendure_ha", "m")}, name="Zendure Manager")
    g = dv.async_get_or_create(config_entry_id=e.entry_id, identifiers={("zendure_ha", "h")}, name="Hyper 2000")
    for eid, key, d in ((OP, "operation", m), (W, "manual_power", m), ("sensor.zm_zustand", "operation_state", m), (FG, "fuse_group", g), (ST, "connection_status", g), (SOC, "electric_level", g)):
        dom, name = eid.split(".")
        en.async_get_or_create(dom, "zendure_ha", f"{d.name.lower().replace(' ', '_')}_{key}", suggested_object_id=name, device_id=d.id, config_entry=e, translation_key=key)
    S = h.states.async_set
    S(OP, "off", OPT), S(W, "0"), S("sensor.zm_zustand", "3"), S(FG, "group800"), S(ST, "10"), S(SOC, "50"), S("sensor.p1", "400", {"unit_of_measurement": "W"})
    sp = []

    async def wahl(c: ServiceCall):
        sp.append(c.data["option"])
        S(OP, c.data["option"], OPT, context=c.context)

    async def zahl(c: ServiceCall):
        sp.append(c.data["value"])
        S(W, str(c.data["value"]), context=c.context)

    h.services.async_register("select", "select_option", wahl)
    h.services.async_register("number", "set_value", zahl)
    ww = h.data[D]["wasser"]
    ww.modules["on"]["bt"] = True
    b = h.data[D]["batterie"]
    b.sp, b.haus, b.S = sp, haus, S
    b.puls = lambda: S("sensor.p1", h.states.get("sensor.p1").state, {"unit_of_measurement": "W"}, force_update=True)
    await b._takt()
    yield b


async def vor(b, minuten=1):
    for _ in range(minuten):
        b.puls()
        await b.haus.vor(minutes=1)


def titel(b):
    return [e["titel"] for e in b.haus.liste() if e["m"] == "bt"]


async def test_ohne_steuerung_kein_befehl(B):
    s = B.snapshot()
    assert s["bereit"] and s["geraete"][0]["name"] == "Hyper 2000" and s["soc"] == 50 and not s["an"], s
    await vor(B, 10)
    assert B.sp == []
    with pytest.raises(ValueError, match="Steuerung"):
        await B.tun("modus", {"modus": "haus"})


async def test_betriebsarten(B):
    await B.tun("steuern", {"an": True})
    assert B.sp == ["smart"]
    B.sp.clear()
    await B.tun("modus", {"modus": "pv"})
    await B.tun("modus", {"modus": "haus"})
    await B.tun("modus", {"modus": "halten"})
    assert B.sp == ["store_solar", "smart_discharging", "manual"] and B.snapshot()["ist"] == "halten"
    B.sp.clear()
    await vor(B, 20)
    assert B.sp == []                      # steht schon richtig: kein weiterer Befehl
    await B.tun("steuern", {"an": False})
    assert B.sp == ["smart"]


async def test_nicht_einschalten_ohne_sicherungsgruppe(B):
    B.S(FG, "unused")
    with pytest.raises(ValueError, match="Sicherungsgruppe"):
        await B.tun("steuern", {"an": True})
    assert not B.cfg["steuern"] and B.sp == []


async def test_netzladen_bis_zum_ziel(B):
    await B.tun("steuern", {"an": True})
    B.sp.clear()
    await B.tun("modus", {"modus": "netz"})
    assert B.sp == [-800, "manual"]        # erst die Leistung, dann der Modus
    await vor(B, 3)
    B.sp.clear()
    B.S(SOC, "80")
    await vor(B, 1)
    assert B.sp == [0, "off", "smart"] and B.netz is None and "Netzladen beendet" in titel(B)
    with pytest.raises(ValueError, match="schon 80"):
        await B.tun("modus", {"modus": "netz"})


async def test_netzladen_stoppt_wenn_etwas_fehlt(B):
    await B.tun("steuern", {"an": True})
    await B.tun("modus", {"modus": "netz"})
    B.sp.clear()
    B.S(ST, "0")
    await vor(B, 1)
    B.S(ST, "10")
    await vor(B, 1)
    assert B.netz                          # kurzer Aussetzer schadet nicht
    B.S(ST, "0")
    await vor(B, 4)
    assert B.netz is None and B.sp == [0, "off", "smart"] and "gestoppt" in B.fehler


async def test_zaehler_stumm_beendet_netzladen(B):
    await B.tun("steuern", {"an": True})
    await B.tun("modus", {"modus": "netz"})
    B.sp.clear()
    await B.haus.vor(minutes=7)
    assert B.netz is None and B.sp == [0, "off", "smart"]


async def test_falsch_herum_wird_erkannt(B):
    await B.tun("steuern", {"an": True})
    await B.tun("modus", {"modus": "netz"})
    B.S("sensor.zm_zustand", "2")          # entlädt statt zu laden
    await vor(B, 4)
    assert B.netz is None and "entladen" in B.fehler


async def test_von_hand_umgestellt_pausiert(B):
    await B.tun("steuern", {"an": True})
    B.sp.clear()
    B.S(OP, "smart_charging", OPT, context=Context(user_id="ich"))
    await B.hass.async_block_till_done()
    await vor(B, 5)
    assert B.pause and B.sp == [] and "Steuerung pausiert" in titel(B)
    await B.tun("weiter", {})
    assert B.pause is None and B.sp == ["smart"]


async def test_andere_automation_pausiert_nach_dem_dritten_mal(B):
    await B.tun("steuern", {"an": True})
    for i in range(3):
        assert not B.pause, i
        B.S(OP, "off", OPT)
        await B.hass.async_block_till_done()
        await vor(B, 2)
    assert B.pause and "Automation" in B.pause["text"]


async def test_akku_haelt_solange_das_auto_laedt(B):
    await B.tun("steuern", {"an": True})
    w = B.hass.data[D]["wallbox"]
    w.cfg["enabled"], w.info = True, {"car": 2}
    B.sp.clear()
    await B._takt()
    assert B.sp == ["manual"] and B.snapshot()["grund"] == "auto_laedt"
    e = next(x for x in B.haus.liste() if x["m"] == "bt" and x["a"] == "halten")
    await B.hass.data[D]["kern"].protokoll.zurueck(e["id"], "T")
    assert B.sp == ["manual", "smart"]     # zurückgenommen: arbeitet trotz Auto
    w.info = {"car": 4}
    await vor(B, 4)
    w.info = {"car": 2}
    await B._takt()
    assert B.sp[-1] == "manual"            # gilt nur für diese eine Ladung


async def test_neustart_und_beenden(B):
    await B.tun("steuern", {"an": True})
    await B.tun("modus", {"modus": "netz"})
    B.sp.clear()
    await B._ende(None)
    assert B.sp == ["off"]                 # Laden stoppt sofort, bevor Home Assistant weg ist
    await vor(B, 2)
    assert B.sp == ["off"]


async def test_entladen_der_integration_stellt_zurueck(B):
    await B.tun("steuern", {"an": True})
    await B.tun("modus", {"modus": "halten"})
    B.sp.clear()
    await B.async_stop()
    assert B.sp == ["smart"]


# ---------------------------------------------------------------- v0.6: eigener Speicher
MODUS, LADEN, SKRIPT = "select.akku_modus", "number.akku_leistung", "script.akku_laden"
EIGEN = {"name": "Mein Akku", "arten": {
    "auto": [{"e": MODUS, "v": "Auto"}], "halten": [{"e": LADEN, "v": 0}, {"e": MODUS, "v": "Manuell"}],
    "netz": [{"e": LADEN, "v": "-w"}, {"e": MODUS, "v": "Manuell"}], "haus": [{"e": SKRIPT, "v": "run"}]}}


@pytest.fixture
async def E(B):
    """Speicher ohne fertigen Treiber: Auswahl, Leistung in kW und ein Skript."""
    h, B.gesendet = B.hass, []
    h.states.async_set(MODUS, "Auto", {"options": ["Auto", "Manuell"]})
    h.states.async_set(LADEN, "0", {"unit_of_measurement": "kW"})
    h.states.async_set(SKRIPT, "off")

    async def setze(c: ServiceCall):
        e, v = c.data["entity_id"], c.data.get("option", c.data.get("value", "run"))
        B.gesendet.append((e, v))
        if c.domain != "script":
            h.states.async_set(e, str(v), dict(h.states.get(e).attributes), context=c.context)

    for d, s in (("select", "select_option"), ("number", "set_value"), ("script", "turn_on")):
        h.services.async_register(d, s, setze)
    B.haus_soc = lambda: B.soc
    B.haus_akku = lambda: B.akku
    B.soc, B.akku = 40, (0.0, 0.0)
    await B.tun("einstellen", {"treiber": "eigen", "eigen": EIGEN})
    yield B


async def test_eigener_speicher_alle_arten(E):
    s = E.snapshot()
    assert s["treiber"]["id"] == "eigen" and s["treiber"]["zendure"] and s["bereit"] and s["moeglich"] == ["auto", "plan", "haus", "halten", "netz"], s
    await E.tun("steuern", {"an": True})
    assert E.gesendet == []                                     # steht schon auf Automatik
    await E.tun("modus", {"modus": "netz"})
    assert E.gesendet == [(LADEN, -0.8), (MODUS, "Manuell")]    # kW richtig umgerechnet, Leistung zuerst
    E.akku = (790.0, 0.0)
    await vor(E, 10)
    assert len(E.gesendet) == 2 and E.snapshot()["ist"] == "netz"
    E.gesendet.clear()
    E.soc = 80
    await vor(E, 1)
    assert E.netz is None and E.gesendet == [(MODUS, "Auto")]
    with pytest.raises(ValueError, match="kann dein Speicher nicht"):
        await E.tun("modus", {"modus": "pv"})


async def test_eigener_speicher_skript_laeuft_einmal(E):
    await E.tun("steuern", {"an": True})
    await E.tun("modus", {"modus": "haus"})
    await vor(E, 10)
    assert E.gesendet == [(SKRIPT, "run")]
    await E.tun("steuern", {"an": False})
    assert E.zuletzt == "auto"


async def test_eigener_speicher_schutzregeln(E):
    await E.tun("steuern", {"an": True})
    await E.tun("modus", {"modus": "netz"})
    E.akku = (0.0, 700.0)                                       # entlädt statt zu laden
    await vor(E, 4)
    assert E.netz is None and "entladen" in E.fehler
    E.gesendet.clear()
    E.S(MODUS, "Manuell", {"options": ["Auto", "Manuell"]}, context=Context(user_id="ich"))
    await E.hass.async_block_till_done()
    await vor(E, 3)
    assert E.pause and "Mein Akku" in E.pause["text"] and E.gesendet == []


async def test_andere_zuordnung_schaltet_die_steuerung_aus(E):
    await E.tun("steuern", {"an": True})
    await E.tun("modus", {"modus": "halten"})
    E.gesendet.clear()
    await E.tun("einstellen", {"netz_ziel": 90})
    assert E.cfg["steuern"]                                     # kleine Änderung: läuft weiter
    await E.tun("einstellen", {"eigen": {**EIGEN, "arten": {"auto": EIGEN["arten"]["auto"]}}})
    assert E.gesendet == [(MODUS, "Auto")] and not E.cfg["steuern"]


async def test_ohne_automatik_geht_nichts(E):
    await E.tun("einstellen", {"eigen": {"name": "X", "arten": {"halten": EIGEN["arten"]["halten"]}}})
    with pytest.raises(ValueError, match="Automatik"):
        await E.tun("steuern", {"an": True})


async def test_ohne_halten_keine_sperre(E):
    await E.tun("einstellen", {"eigen": {"name": "X", "arten": {"auto": EIGEN["arten"]["auto"]}}})
    await E.tun("steuern", {"an": True})
    w = E.hass.data[D]["wallbox"]
    w.cfg["enabled"], w.info = True, {"car": 2}
    await E._takt()
    assert E.fehler == "" and E.snapshot()["grund"] == "wahl" and E.gesendet == []


# ---------------------------------------------------------------- v0.7: Plan nach Strompreis
def _ct(stunde: int) -> float:
    return 12.0 if stunde in (9, 10) else 48.0 if 17 <= stunde < 20 else 40.0


@pytest.fixture
async def Q(B):
    """9 Uhr: Strom ist bis 11 Uhr billig, am Abend teuer."""
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    k = B.hass.data[D]["kern"]
    k.register.anbieten("tarif.verlauf", "test", lambda std=48: [{"s": int(t.timestamp()), "d": 3600, "ct": _ct(t.hour)} for t in (dt_util.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=i) for i in range(20))], rang=99)
    k.register.anbieten("solar.stunden", "test", lambda tag=0: [], rang=99)
    B.haus_cap = lambda: 5.76
    B.S(SOC, "25")
    await B.tun("einstellen", {"preis": {"vorteil": 5}})
    yield B


async def test_plan_nur_zeigen_schaltet_nichts(Q):
    s = Q.snapshot()
    assert s["plan"] and any(b["art"] == "netz" for b in s["plan"]["bloecke"]) and s["plan"]["spart"] > 0, s["plan"]
    await Q.tun("steuern", {"an": True})
    Q.sp.clear()
    await vor(Q, 30)
    assert Q.sp == [] and Q.netz is None


async def test_plan_laedt_im_billigen_fenster(Q):
    await Q.tun("steuern", {"an": True})
    Q.sp.clear()
    await Q.tun("modus", {"modus": "plan"})
    assert Q.sp == [-800, "manual"] and Q.netz["plan"] and "Akku lädt günstigen Strom" in titel(Q) and Q.snapshot()["grund"] == "preis"
    await vor(Q, 110)
    assert Q.netz and Q.sp == [-800, "manual"]
    await vor(Q, 15)                                            # 11 Uhr vorbei
    assert Q.netz is None and "off" in Q.sp and Q.snapshot()["soll"] in ("auto", "pv")


async def test_plan_zuruecknehmen_gilt_bis_mitternacht(Q):
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    e = next(x for x in Q.haus.liste() if x["m"] == "bt" and x["a"] == "preis_laden")
    Q.sp.clear()
    k = Q.hass.data[D]["kern"].protokoll
    await k.zurueck(e["id"], "T")
    await vor(Q, 40)
    assert Q.netz is None and Q.sp == [0, "off", "smart"] and Q.snapshot()["plan_aus"]


async def test_plan_greift_nur_in_der_automatik(Q):
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "pv"})
    await vor(Q, 5)
    assert Q.netz is None and Q.sp[-1] == "store_solar"


async def test_plan_ohne_stundenpreise(B):
    k = B.hass.data[D]["kern"]
    k._preis = lambda s="strom", when=None: {"ct": 32.0, "dyn": True}                     # dynamischer Tarif, aber gerade keine Preise
    B.haus_cap = lambda: 5.76
    await B._takt()
    s = B.snapshot()
    assert s["plan"] is None and any("Strompreise" in x for x in s["plan_fehlt"])
    k._preis = lambda s="strom", when=None: {"ct": 32.0, "dyn": False}                    # Festpreis: Zeitleiste ohne Eingriffe
    await B._takt()
    p = B.snapshot()["plan"]
    assert p["fest"] and p["bloecke"] == [] and p["phasen"][0]["art"] == "entladen" and len(p["kurve"]) == 24


async def test_abschnitt_auslassen(Q):
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    assert Q.netz and Q.netz["plan"]
    x = next(p for p in Q.plan["phasen"] if p["art"] == "netz")
    await Q.tun("auslassen", {"s": x["s"], "e": x["e"]})
    s = Q.snapshot()
    assert Q.netz is None and s["weg"] and not any(b["art"] == "netz" and b["s"] < x["e"] for b in s["plan"]["bloecke"]) and s["grund"] != "netz"
    await vor(Q, 20)
    assert Q.netz is None
    await Q.tun("plan_frei", {})
    assert Q.netz and Q.netz["plan"] and Q.snapshot()["weg"] == 0
    with pytest.raises(ValueError, match="Abschnitt"):
        await Q.tun("auslassen", {"s": 5, "e": "x"})


async def test_wechsel_auf_automatik_beendet_den_plan(Q):
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    await Q.tun("modus", {"modus": "auto"})
    assert Q.netz is None and Q.sp[-1] == "smart"
    Q.sp.clear()
    await vor(Q, 10)
    assert Q.sp == []


async def test_plan_haelt_fuer_den_abend(Q):
    Q.S(SOC, "45")
    k = Q.hass.data[D]["kern"]
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    k.register.anbieten("tarif.verlauf", "test", lambda std=48: [{"s": int(t.timestamp()), "d": 3600, "ct": 60.0 if i >= 4 else 28.0} for i, t in ((i, dt_util.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=i)) for i in range(12))], rang=100)
    await Q.tun("steuern", {"an": True})
    await Q.tun("einstellen", {"preis": {"vorteil": 30}})
    await Q.tun("modus", {"modus": "plan"})
    assert Q.plan["bloecke"][0]["art"] == "halten" and Q.snapshot()["ist"] == "pv" and "Akku spart sich für teure Stunden auf" in titel(Q)


async def test_verlauf_zaehlt_auch_ohne_steuerung(B):
    k = B.hass.data[D]["kern"]
    k._preis = lambda s="strom", when=None: {"ct": 40.0 if s == "strom" else 8.0}
    B.haus_akku = lambda: (0.0, 0.0)
    en = er.async_get(B.hass)
    g = next(d for d in dr.async_get(B.hass).devices.values() if d.name == "Hyper 2000")
    for eid, key in (("sensor.hyper_laden", "output_pack_power"), ("sensor.hyper_entladen", "pack_input_power")):
        en.async_get_or_create("sensor", "zendure_ha", f"hyper_2000_{key}", suggested_object_id=eid.split(".")[1], device_id=g.id, translation_key=key)
    B.S("sensor.hyper_laden", "0"), B.S("sensor.hyper_entladen", "600")
    await vor(B, 60)
    s = B.verlauf_stand()
    assert s["summe"]["heute"]["raus"] == pytest.approx(0.6, abs=0.03) and s["summe"]["heute"]["eur"] == pytest.approx(0.24, abs=0.02) and not B.cfg["steuern"]
    assert len(s["tage"]) == 30 and len(s["monate"]) == 12 and s["monate"][-1]["k"] == "2027-01" and s["monate"][0]["k"] == "2026-02" and s["soc"]


async def test_abo_liefert_jeden_stand(B):
    """Der echte Weg zur Oberfläche: jede Quelle abonnieren. In n13 kam für den Speicher nie etwas an."""
    import json

    from custom_components.fenster_heizung import api
    from custom_components.fenster_heizung.kern.abo_logic import QUELLEN

    class Con:
        def __init__(self):
            self.subscriptions, self.out, self.err = {}, [], []

        def send_result(self, *_a):
            pass

        def send_error(self, *a):
            self.err.append(a)

        def send_message(self, m):
            self.out.append(m["event"])

    h, con = B.haus.h, Con()
    for i, m in enumerate(QUELLEN):
        api.ws_abo(h, con, {"id": i, "type": "x", "modul": m})
    await h.async_block_till_done()
    da = {m for m, (k, *_r) in QUELLEN.items() if h.data[D].get(k) is not None}   # der Müll-Manager startet erst mit seinem Modul
    assert not con.err and "batterie" in da and {x["modul"] for x in con.out} == da
    d = next(x for x in con.out if x["modul"] == "batterie")["daten"]
    assert json.dumps(d) and d["geraete"][0]["name"] == "Hyper 2000" and d["bereit"]
    con.out.clear()
    await B.tun("steuern", {"an": True})
    await B.haus.vor(seconds=2)
    assert [x["daten"]["an"] for x in con.out if x["modul"] == "batterie"][-1] is True   # Änderungen kommen von selbst
    for f in con.subscriptions.values():
        f()


# ---------------------------------------------------------------- v0.9: Meldungen, Prüfung beim Netzladen, Auto aus Modul 8
def handy(b, name="alex"):
    post = []

    async def push(c: ServiceCall):
        post.append(c.data["title"])
    b.hass.services.async_register("notify", name, push)
    b.cfg["melden"]["to"] = [f"notify.{name}"]
    return post


async def test_netzladen_ohne_strom_wird_gestoppt_und_gemeldet(E):
    post = handy(E)
    await E.tun("steuern", {"an": True})
    await E.tun("modus", {"modus": "netz"})
    await vor(E, 4)
    assert E.netz and len(E.gesendet) == 2                       # noch Geduld
    await vor(E, 3)
    assert E.netz and len(E.gesendet) > 2 and post == []         # ein zweiter Versuch
    await vor(E, 8)
    assert E.netz is None and "kam fast nichts" in E.fehler and post == ["Netzladen abgebrochen"]


async def test_stoerungen_melden_sich_einmal(B):
    post = handy(B)
    await B.tun("steuern", {"an": True})
    B.S(ST, "0")                                                 # Gerät nicht verbunden
    await vor(B, 8)
    assert post == []
    await vor(B, 30)
    assert post == ["Batteriespeicher wird nicht gesteuert"]
    B.S(ST, "10")
    await vor(B, 2)
    B.S(OP, "off", OPT, context=Context(user_id="ich"))
    await B.hass.async_block_till_done()
    assert post[1:] == ["Speicher-Steuerung pausiert"]
    B.cfg["melden"]["an"] = False
    await B.tun("weiter", {})
    B.S(OP, "off", OPT, context=Context(user_id="ich"))
    await B.hass.async_block_till_done()
    assert B.pause and len(post) == 2


@pytest.fixture
def auto(Q):
    """Echtes Modul 8 mit angestecktem Auto, ohne Verbindung zur Wallbox."""
    from custom_components.fenster_heizung.wallbox_plan import build_slots
    from homeassistant.util import dt as dt_util
    w = Q.hass.data[D]["wallbox"]

    async def ruhig():
        return None

    async def fc(force=False):
        w._slots = build_slots(dt_util.now(), {}, [], 60, flat_ct=30.0)
        w._slot_res = "h"
        return {}
    w._run, w.forecast, w.soc = ruhig, fc, 50.0
    w._soc = lambda: w.soc
    w.cfg.update(enabled=True, ip="192.168.1.9", mode="now", limit=80, cap=60, maxA=16, ph="3", vehicles=[], planOn=False)
    w.ok, w.info = True, {"car": 1}
    return w


async def test_auto_angesteckt_rechnet_sofort_neu(Q, auto):
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    assert Q.snapshot()["auto"] is None and Q.netz and all(k["auto"] == 0 for k in Q.plan["kurve"])
    auto.info = {"car": 3}
    await vor(Q, 1)
    a, p = Q.snapshot()["auto"], Q.plan
    assert a["art"] == "now" and 17 <= sum(f["kwh"] for f in a["fenster"]) <= 18.5, a      # 30 % von 60 kWh
    assert p["phasen"][0]["art"] == "auto" and p["kurve"][0]["auto"] > 8 and "Zeitleiste neu gerechnet" in titel(Q)
    auto.info = {"car": 1}
    await vor(Q, 1)
    assert Q.snapshot()["auto"] is None and all(k["auto"] == 0 for k in Q.plan["kurve"])


async def test_auto_mit_ladeplan_und_netzladen_zugleich(Q, auto):
    auto.cfg.update(planOn=True, planTime="14:00", planSoc=80, planDays="all", planStrat="price")
    auto.info = {"car": 3}
    await vor(Q, 1)
    a = Q.snapshot()["auto"]
    assert a["art"] == "plan" and a["abfahrt"] and a["ziel"] == 80 and a["fenster"]
    ohne = [k["tut"] for k in Q.plan["kurve"]]
    await Q.tun("einstellen", {"auto_netz": True})
    assert "auto" in ohne and [k["tut"] for k in Q.plan["kurve"]].count("netz") >= ohne.count("netz")
    auto.cfg["mode"] = "off"
    await vor(Q, 1)
    assert Q.snapshot()["auto"]["art"] == "off" and not Q.snapshot()["auto"]["fenster"]


async def test_gelernter_verbrauch_ohne_auto(Q, auto):
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    n, eb = dt_util.now(), Q.hass.data[D]["ebuch"]
    eb.hours.clear()
    auto._st["sessions"] = []
    for i in range(1, 21):
        t = (n - timedelta(days=i)).replace(hour=18, minute=0, second=0, microsecond=0)
        laedt = i % 2 == 0
        eb.hours[t.date().isoformat()] = {str(h): [0.0, 0.0, 9.0 if laedt and h == 18 else 0.5] + [0.0] * 8 for h in range(24)}
        if laedt:
            auto._st["sessions"].append({"start": t.isoformat(), "min": 50, "kwh": 8.5})
    Q._plan_ts = 0.0
    await Q._takt()
    assert next(k["last"] for k in Q.plan["kurve"] if dt_util.as_local(dt_util.utc_from_timestamp(k["s"])).hour == 18) == 0.5
