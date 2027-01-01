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
    B.hass.data[D]["wasser"].modules["on"]["ev"] = True   # Modul 8 an, sonst ruht die Regelung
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
    E.hass.data[D]["wasser"].modules["on"]["ev"] = True   # Modul 8 an, sonst ruht die Regelung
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
    Q.hass.data[D]["wasser"].modules["on"]["ev"] = True   # Modul 8 an, sonst ruht die Regelung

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
    from custom_components.fenster_heizung.wallbox_calc import clean_vehicles, resolve_who
    auto.cfg.update(vs=4, defVeh="a", vehicles=clean_vehicles([{"id": "a", "name": "Auto", "mode": "pv", "limit": 80, "cap": 60, "dep": {"on": True, "soc": 80, "time": "14:00", "days": "all"}}]))
    auto.who = resolve_who(auto.cfg, None)
    auto.info = {"car": 3}
    await vor(Q, 1)
    a = Q.snapshot()["auto"]
    assert a["art"] == "plan" and a["abfahrt"] and a["ziel"] == 80 and a["fenster"]
    ohne = [k["tut"] for k in Q.plan["kurve"]]
    await Q.tun("einstellen", {"auto_netz": True})
    assert "auto" in ohne and [k["tut"] for k in Q.plan["kurve"]].count("netz") >= ohne.count("netz")
    auto.cfg["vehicles"][0]["mode"] = "off"
    auto.who = resolve_who(auto.cfg, None)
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


# ---------------------------------------------------------------- v0.9.1: Preise alle 15 Minuten
async def _maschine(b, watt, **mehr):
    ww = b.hass.data[D]["wasser"]
    b.S("sensor.wm", str(watt), {"unit_of_measurement": "W"})
    await ww.async_set_modules({**ww.modules, "gs": {"devices": [{"id": "wm", "name": "Waschmaschine", "ent": "sensor.wm", "thr": 5, "end": 1, "typ": "wasch", **mehr}]}})


def _last(b):
    return sum(k["last"] for k in b.plan["kurve"][:2])


async def test_geraetestart_rechnet_sofort_neu(Q):
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    await _maschine(Q, 0)
    await vor(Q, 2)
    ohne, ts = _last(Q), Q._plan_ts
    Q.S("sensor.wm", "2000", {"unit_of_measurement": "W"})
    await vor(Q, 1)
    assert Q._plan_ts > ts and [x["id"] for x in Q.geraete] == ["wm"], (Q.geraete, Q.hass.data[D]["geraete"]._run)
    assert _last(Q) - ohne > 1.0, (ohne, _last(Q))
    assert "Zeitleiste neu gerechnet" in titel(Q)
    Q.S("sensor.wm", "0", {"unit_of_measurement": "W"})
    await vor(Q, 3)
    assert Q.geraete == [] and abs(_last(Q) - ohne) < 0.2, (Q.geraete, ohne, _last(Q))


async def test_dauerverbraucher_und_kleine_geraete_zaehlen_nicht(Q):
    await _maschine(Q, 2000, perm=True)
    await vor(Q, 2)
    assert Q.geraete == []
    await _maschine(Q, 40)
    await vor(Q, 2)
    assert Q.geraete == []


async def test_ausbleibender_plan_von_claude_meldet_sich_einmal(KI):
    import time as _t

    an = handy(KI)
    await KI.tun("einstellen", {"ki": {"weg": "abo", "an": "plant"}})
    await KI._takt()
    assert KI.ki.stand()["fehlt_seit"] is None and an == []   # noch nie geliefert: nur nicht eingerichtet
    KI.ki.annehmen({"bloecke": []}, "Claude hat geplant")
    assert KI.ki.geliefert > 0
    await KI._takt()
    assert an == []
    KI.ki.geliefert = _t.time() - 27 * 3600
    await KI._takt()
    await KI._takt()
    await KI.hass.async_block_till_done()
    assert an == ["Sparpilot: Kein Plan von Claude"], an
    assert KI.ki.stand()["fehlt_seit"] == KI.ki.geliefert and KI.ki.daten()["geliefert"] == KI.ki.geliefert
    KI.ki.annehmen({"bloecke": []}, "Claude hat geplant")
    await KI._takt()
    assert KI.ki.stand()["fehlt_seit"] is None
    KI.ki.laden({"plan": {"t": 100.0, "von": 0, "bis": 1, "d": 3600, "arten": [], "wer": "Claude"}})   # Stand von n33
    assert KI.ki.geliefert == 100.0 and KI.ki.besucht == 100.0
    KI.ki.besuch()
    da = KI.ki.besucht
    d = KI.ki.daten()
    KI.ki.besucht = 0.0
    KI.ki.laden(d)   # Neustart: der Haken bei Schritt 3 bleibt
    assert KI.ki.besucht == da > 100.0
    await KI.tun("einstellen", {"ki": {"weg": "api", "an": "plant"}})
    assert KI.ki.geliefert == 0 and not KI.ki.ausgeblieben()


async def test_ki_plan_von_vor_dem_start_wartet(KI):
    await KI.tun("einstellen", {"ki": {"an": "plant"}})
    await fertig(KI)
    KI.antwort = {"bloecke": [ab(0, 240, "warten")]}
    await KI.tun("fragen", {})
    await fertig(KI)
    slots = [int(k["s"]) for k in KI.plan["kurve"]]
    eigen = {s: "" for s in slots}
    arten = {s: "halten" for s in slots}
    assert KI._vorrang(arten, eigen, KI.ki.plan["t"]) == arten   # ohne Gerät gilt der Plan der KI
    t = KI.ki.plan["t"]
    KI.geraete = [{"id": "wm", "name": "W", "typ": "wasch", "start": t + 60, "kwh": 1.0, "ende": t + 3600, "gesamt": 1.0}]
    V = KI._vorrang(arten, eigen, t + 60)
    assert all(V[s] == ("" if s < t + 3600 else "halten") for s in slots)
    KI.geraete[0]["start"] = t - 60   # beim Planen lief es schon: die KI weiß davon
    assert KI._vorrang(arten, eigen, t + 60) == arten


async def test_plan_rechnet_mit_viertelstunden(Q):
    """9:00 bis 9:30 teuer, 9:30 bis 10:45 billig: Geladen wird genau dann, nicht nach dem Mittel der Stunde."""
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    d0 = dt_util.now().replace(minute=0, second=0, microsecond=0)
    k = Q.hass.data[D]["kern"]
    ct = lambda i: 12.0 + i % 4 if 2 <= i < 7 else 48.0 if 32 <= i < 44 else 40.0 + i % 4  # noqa: E731
    k.register.anbieten("tarif.verlauf_fein", "test", lambda std=48: [{"s": int((d0 + timedelta(minutes=15 * i)).timestamp()), "d": 900, "ct": ct(i)} for i in range(80)], rang=99)
    Q._plan_ts = 0.0
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    P = Q.plan
    netz = [b for b in P["bloecke"] if b["art"] == "netz"]
    assert P["d"] == 900 and len(P["kurve"]) > 70 and Q.netz is None
    assert [((b["s"] - d0.timestamp()) / 900, (b["e"] - d0.timestamp()) / 900) for b in netz] == [(2, 7)], netz
    await vor(Q, 32)
    assert Q.netz and Q.netz["plan"] and Q.netz["bis"] == d0.timestamp() + 7 * 900
    await Q.tun("auslassen", {"s": int(d0.timestamp()) + 1800, "e": int(d0.timestamp()) + 7 * 900})
    assert Q.netz is None and Q.snapshot()["weg"] == 75 and not any(b["art"] == "netz" and b["s"] < d0.timestamp() + 7 * 900 for b in Q.plan["bloecke"])


async def test_ausgelassene_stunden_von_n17_bleiben(Q):
    t = int(__import__("time").time() // 3600) * 3600
    from custom_components.fenster_heizung.batterie import BatterieManager
    m = BatterieManager(Q.hass)

    async def alt():
        return {"cfg": Q.cfg, "weg": [t]}
    m._store.async_load = alt
    await m.async_start()
    assert m.weg == [t, t + 900, t + 1800, t + 2700]
    await m.async_stop()


async def test_tibber_holt_viertelstunden_auch_bei_stundenmitteln(hass):
    """Modul 8 und 14 rechnen weiter mit Stundenmitteln, die Viertelstunden liegen daneben bereit."""
    from custom_components.fenster_heizung.tibber import TibberError, TibberManager

    def antwort(viertel):
        return {"data": {"viewer": {"homes": [{"id": "a", "currentSubscription": {"priceInfo": {"today": [
            {"total": .30 + (q / 100 if viertel else .015), "startsAt": f"2026-12-25T{h:02d}:{q * 15:02d}:00+01:00", "level": "NORMAL"} for h in range(24) for q in range(4 if viertel else 1)]}}}]}}}
    t, gefragt = TibberManager(hass), []

    async def post(token, viertel, alt=False):
        gefragt.append(viertel)
        return antwort(viertel)
    t._post = post
    r = await t._fetch("x", "a", "h")
    assert len(r["prices"]) == 24 and r["prices"][0]["ct"] == pytest.approx(31.5) and len(r["fein"]) == 96 and r["fein"][1]["ct"] == pytest.approx(31) and gefragt == [True]
    r = await t._fetch("x", "a", "q")
    assert len(r["prices"]) == 96 == len(r["fein"])

    async def alt(token, viertel):
        if viertel:
            raise TibberError("HTTP 400")
        return antwort(False)
    t._post = alt
    r = await t._fetch("x", "a", "h")                          # ältere Schnittstelle: Stunden wie bisher
    assert len(r["prices"]) == 24 and r["fein"] == []


# ---------------------------------------------------------------- v1.0: Sparpilot mit Wetter, Reserve, Sparbuch und KI
def _max(b, an=True):
    b.hass.data[D]["kern"].ist_max = lambda: an


@pytest.fixture
async def KI(Q):
    """Eine KI in Home Assistant, die antwortet, was im Test steht."""
    import json

    from homeassistant.core import SupportsResponse
    Q.hass.states.async_set("ai_task.claude", "unknown", {"supported_features": 1, "friendly_name": "Claude Haiku"})
    Q.fragen, Q.antwort = [], {"bloecke": []}

    async def frage(c: ServiceCall):
        Q.fragen.append(c.data)
        a = Q.antwort(c.data) if callable(Q.antwort) else Q.antwort
        if isinstance(a, Exception):
            raise a
        return {"conversation_id": "x", "data": a if isinstance(a, str) else json.dumps(a)}
    Q.hass.services.async_register("ai_task", "generate_data", frage, supports_response=SupportsResponse.ONLY)
    _max(Q)
    await Q.tun("steuern", {"an": True})
    await Q.tun("modus", {"modus": "plan"})
    yield Q


async def fertig(b):
    import asyncio
    for _ in range(50):
        await b.hass.async_block_till_done(wait_background_tasks=True)
        if not b.ki.laeuft:
            break
        await asyncio.sleep(0)
    await b.hass.async_block_till_done()


def ab(minuten, dauer, art="netz"):
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    t = dt_util.now().replace(second=0, microsecond=0) + timedelta(minutes=minuten)
    return {"art": art, "von": t.strftime("%Y-%m-%d %H:%M"), "bis": (t + timedelta(minutes=dauer)).strftime("%Y-%m-%d %H:%M")}


async def test_ki_plant_und_ihr_plan_gilt(KI):
    assert KI.netz and KI.netz["plan"]                                                          # der eigene Plan lädt jetzt
    KI.antwort = {"satz": "Ich warte noch.", "bloecke": [ab(60, 60)], "gruende": [{"titel": "Eine Stunde später", "text": "Dann ist es genauso billig."}]}
    await KI.tun("einstellen", {"ki": {"an": "plant"}})
    await fertig(KI)
    s = KI.snapshot()
    assert len(KI.fragen) == 1 and KI.fragen[0]["entity_id"] == "ai_task.claude" and " | " in KI.fragen[0]["instructions"]
    assert s["plan"]["ki"] and s["ki"]["gilt"] and s["ki"]["plan"]["satz"] == "Ich warte noch." and s["ki"]["name"] == "Claude Haiku" and s["plan_ohne"]["phasen"], s["ki"]
    assert KI.netz is None and not s["plan_aus"] and "Die KI hat neu geplant" in titel(KI)
    await vor(KI, 62)
    assert KI.netz and KI.netz["plan"]
    import json
    json.dumps(KI.snapshot())
    json.dumps([KI._daten(), KI._vdaten()])


async def test_ki_schlaegt_nur_vor(KI):
    KI.antwort = {"satz": "Nichts tun.", "bloecke": []}
    await KI.tun("einstellen", {"ki": {"an": "vorschlag"}})
    await fertig(KI)
    s = KI.snapshot()
    assert s["ki"]["vorschlag"]["satz"] == "Nichts tun." and not s["ki"]["gilt"] and KI.netz
    await KI.tun("ki_ja", {})
    assert KI.snapshot()["ki"]["gilt"] and KI.netz is None
    with pytest.raises(ValueError, match="nicht mehr"):
        await KI.tun("ki_ja", {})


@pytest.mark.parametrize("a", ["Tut mir leid.", {"bloecke": [{"art": "sprengen", "von": "x", "bis": "y"}]}, ValueError("Guthaben leer")])
async def test_unbrauchbare_antwort_eigener_plan_gilt(KI, a):
    KI.antwort = a
    await KI.tun("einstellen", {"ki": {"an": "plant"}})
    await fertig(KI)
    s = KI.snapshot()
    assert s["ki"]["fehler"] and not s["ki"]["gilt"] and KI.netz and KI.netz["plan"]
    await vor(KI, 30)
    assert len(KI.fragen) == 1                                                                   # nicht gleich wieder fragen


async def test_ki_nur_mit_max(KI):
    _max(KI, False)
    await KI.tun("einstellen", {"ki": {"an": "plant"}})
    await vor(KI, 5)
    s = KI.snapshot()["ki"]
    assert KI.fragen == [] and not s["max"] and s["quellen"] == [] and s["zugang"] is None
    for act in ("ki_fragen", "ki_sagen", "ki_ja"):
        with pytest.raises(ValueError, match="Sponsor Max"):
            await KI.tun(act, {"text": "Gäste am Abend"})


async def test_ki_plan_verfaellt_ohne_max(KI):
    KI.antwort = {"bloecke": []}
    await KI.tun("einstellen", {"ki": {"an": "plant"}})
    await fertig(KI)
    assert KI.snapshot()["ki"]["gilt"]
    _max(KI, False)
    KI._plan_ts = 0.0
    await vor(KI, 1)
    assert not KI.snapshot()["plan"].get("ki")


async def test_ki_grenze_je_tag_und_hinweise(KI):
    KI.antwort = {"bloecke": [], "verstanden": [{"nr": 1, "text": "Samstag etwa 3 kWh mehr", "bis": "2099-01-01"}]}
    await KI.tun("einstellen", {"ki": {"an": "plant", "max": 2}})
    await fertig(KI)
    await KI.tun("ki_sagen", {"text": "Am Samstag kommen <b>acht</b> Gäste"})
    await fertig(KI)
    n = KI.snapshot()["ki"]["notizen"]
    assert len(KI.fragen) == 2 and "acht" in KI.fragen[1]["instructions"] and "<b>" not in KI.fragen[1]["instructions"] and n[0]["verstanden"] == "Samstag etwa 3 kWh mehr" and n[0]["bis"] < "2099"
    await KI.tun("ki_vergessen", {"id": n[0]["id"]})
    await fertig(KI)
    assert len(KI.fragen) == 2 and KI.snapshot()["ki"]["notizen"] == []                            # die Grenze gilt
    with pytest.raises(ValueError, match="kurzen Satz"):
        await KI.tun("ki_sagen", {"text": " "})


async def test_ki_erfaehrt_nur_was_erlaubt_ist(KI):
    from homeassistant.core import SupportsResponse
    KI.hass.states.async_set("calendar.privat", "off")

    async def termine(c: ServiceCall):
        return {"calendar.privat": {"events": [{"start": "2027-01-04T14:00:00+01:00", "end": "2027-01-04T18:00:00+01:00", "summary": "Zahnarzt Dr. Geheim", "location": "Musterstadt"}]}}
    KI.hass.services.async_register("calendar", "get_events", termine, supports_response=SupportsResponse.ONLY)
    KI.hass.data[D]["kern"].register.anbieten("anwesenheit.status", "test", lambda: {"modus": "home", "personen": 3, "zuhause": 2, "bis": ""}, rang=99)
    await KI.tun("einstellen", {"ki": {"an": "plant", "kalender": ["calendar.privat"]}})
    await fertig(KI)
    assert "Termin" not in KI.fragen[0]["instructions"] and "Personen" not in KI.fragen[0]["instructions"]
    await KI.tun("einstellen", {"ki": {"an": "plant", "kalender": ["calendar.privat"], "wissen": {"kalender": True, "zuhause": True}}})
    await fertig(KI)
    t = KI.fragen[1]["instructions"]
    assert "2027-01-04 14:00 bis 2027-01-04 18:00" in t and "2 von 3 Personen" in t and "Geheim" not in t and "Musterstadt" not in t


async def test_claude_abo_ueber_werkzeuge(KI):
    """Der Weg ohne API-Schlüssel: Claude liest und schreibt über die Schnittstelle von Home Assistant."""
    from homeassistant.helpers import llm
    from homeassistant.exceptions import HomeAssistantError
    ctx = lambda c=None: llm.LLMContext(platform="mcp_server", context=c, language="*", assistant=None, device_id=None)  # noqa: E731
    with pytest.raises(HomeAssistantError):
        await llm.async_get_api(KI.hass, "sparpilot", ctx())
    from homeassistant.setup import async_setup_component
    assert await async_setup_component(KI.hass, "homeassistant", {}) and await async_setup_component(KI.hass, "conversation", {})
    await KI.tun("einstellen", {"ki": {"an": "plant", "weg": "abo"}})
    api = await llm.async_get_api(KI.hass, "sparpilot", ctx())
    assert [t.name for t in api.tools] == ["sparpilot_daten", "sparpilot_plan"]

    async def ruf(x):
        r = await api.async_call_tool(x)
        return r.data if hasattr(llm, "ToolResult") else r
    d = await ruf(llm.ToolInput("sparpilot_daten", {}))
    assert "sparpilot_plan" in d["auftrag"] and KI.fragen == []
    r = await ruf(llm.ToolInput("sparpilot_plan", {"bloecke": [{"art": "quatsch", "von": "x", "bis": "y"}]}))
    assert not r["angenommen"] and r["fehler"] and KI.netz
    r = await ruf(llm.ToolInput("sparpilot_plan", {"bloecke": [], "satz": "Heute lieber nichts kaufen."}))
    await KI.hass.async_block_till_done()
    assert r["angenommen"] and r["gilt"] and KI.netz is None and KI.snapshot()["ki"]["plan"]["wer"] == "Claude"
    await KI.hass.auth.async_create_user("Erster")    # der erste ist immer Administrator
    u = await KI.hass.auth.async_create_user("Gast")
    api = await llm.async_get_api(KI.hass, "sparpilot", ctx(Context(user_id=u.id)))
    assert "Administrator" in (await ruf(llm.ToolInput("sparpilot_plan", {"bloecke": []})))["fehler"]
    z = KI.snapshot()["ki"]["zugang"]
    assert not z["server"] and not z["mehr"] and z["bereit"] and z["besucht"]
    await KI.tun("einstellen", {"ki": {"an": "aus", "weg": "abo"}})
    with pytest.raises(HomeAssistantError):
        await llm.async_get_api(KI.hass, "sparpilot", ctx())


async def test_neue_werkzeug_klassen(KI, monkeypatch):
    """Neuere Home-Assistant-Versionen wollen ToolResult und ToolAnnotations (Nachbau, die Testhilfe hinkt hinterher)."""
    import importlib
    from types import SimpleNamespace as NS
    from homeassistant.helpers import llm
    from custom_components.fenster_heizung import batterie_ki_werkzeug as W
    with monkeypatch.context() as m:
        m.setattr(llm, "ToolResult", lambda **k: NS(**k), raising=False)
        m.setattr(llm, "ToolAnnotations", lambda **k: NS(**k), raising=False)
        importlib.reload(W)
        assert W.DatenTool.annotations.read_only and not W.PlanTool.annotations.read_only and not W.PlanTool.annotations.destructive
        assert W.PlanTool.integration == D and W.DatenTool.title
        r = await W.DatenTool(KI.ki).async_call(KI.hass, llm.ToolInput("sparpilot_daten", {}), None)
        assert r.data["fehler"] and r.error is False
    importlib.reload(W)


async def test_echte_mcp_schnittstelle(KI):
    """Mit dem Server, den Home Assistant für Claude bereitstellt."""
    pytest.importorskip("mcp")
    from homeassistant.components.mcp_server.server import create_server
    from homeassistant.helpers import llm
    from homeassistant.setup import async_setup_component
    from mcp import types
    assert await async_setup_component(KI.hass, "homeassistant", {}) and await async_setup_component(KI.hass, "conversation", {})
    await KI.tun("einstellen", {"ki": {"an": "plant", "weg": "abo"}})
    srv = await create_server(KI.hass, ["sparpilot"], llm.LLMContext(platform="mcp_server", context=None, language="*", assistant="conversation", device_id=None))
    T = (await srv.request_handlers[types.ListToolsRequest](types.ListToolsRequest(method="tools/list"))).root.tools
    assert [t.name for t in T] == ["sparpilot_daten", "sparpilot_plan"] and T[1].inputSchema["properties"]["bloecke"]["type"] == "array"

    async def ruf(name, a):
        return (await srv.request_handlers[types.CallToolRequest](types.CallToolRequest(method="tools/call", params={"name": name, "arguments": a}))).root.content[0].text
    assert "Strompreis" in await ruf("sparpilot_daten", {})
    assert '"angenommen": true' in await ruf("sparpilot_plan", {"bloecke": [ab(60, 60)], "satz": "Später"})


async def test_reserve_und_sturm(B):
    k = B.hass.data[D]["kern"]
    warn = []
    k.register.anbieten("wetter.warnungen", "test", lambda: warn, rang=99)
    B.S(SOC, "30")
    await B.tun("steuern", {"an": True})
    await B.tun("einstellen", {"reserve": {"an": True, "pct": 20, "sturm": 60}})
    assert B.snapshot()["grund"] == "wahl"
    warn.append({"art": "wind", "name": "Sturmböen", "stufe": 2})
    await B._takt()
    assert B.snapshot()["grund"] == "reserve" and B.snapshot()["ist"] == "pv" and "Akku behält 60 % als Reserve" in titel(B)
    B.S(SOC, "61")
    await B._takt()
    assert B.snapshot()["grund"] == "reserve"                                                      # erst mit etwas Abstand wieder frei
    warn.clear()
    await B._takt()
    assert B.snapshot()["grund"] == "wahl" and B.snapshot()["ist"] == "auto"


async def test_speichergroesse_selbst_und_gemessen(Q):
    assert Q.snapshot()["lage"]["cap"] == 5.76
    Q.wissen.mess = [5.0, 5.1, 5.2]
    Q._plan_ts = 0.0
    await Q._takt()
    assert Q.snapshot()["lage"]["cap"] == 5.1 and Q.snapshot()["lage"]["gemessen"] == 5.1
    await Q.tun("einstellen", {"groesse": {"art": "selbst", "kwh": 4.2}})
    assert Q.cap() == 4.2 and Q.snapshot()["lage"]["cap"] == 4.2
    await Q.tun("einstellen", {"groesse": {"art": "auto"}, "wissen": {"messen": False}})
    assert Q.cap() == 5.76


async def test_verlust_gemessen_oder_eingestellt(Q):
    S = Q.snapshot()["lage"]
    assert S["wirk"] == 80 and S["verlust"]["wirk"] is None and S["verlust"]["noetig"] == 28.8
    Q.wissen.verluste.teile = [{"ein": 6.4, "an": 6.0, "ab": 5.7, "raus": 5.4, "voll": 6.0, "leer": 5.7, "soc": 0.0} for _ in range(5)]
    Q._plan_ts = 0.0
    await Q._takt()
    S = Q.snapshot()["lage"]
    assert S["wirk"] == S["verlust"]["wirk"] == 84 and (S["verlust"]["laden"], S["verlust"]["akku"], S["verlust"]["entladen"]) == (94, 95, 95)
    assert Q.plan_ein["wirk"] == .84                                                                # der Plan rechnet damit
    await Q.tun("einstellen", {"preis": {"vorteil": 5, "wirk": 70, "wirk_art": "selbst"}})
    assert Q.wirk() == 70 and Q.cfg["preis"]["wirk_art"] == "selbst"
    assert Q._vdaten()["wissen"]["verlust"]["teile"] == Q.wissen.verluste.teile                    # bleibt über einen Neustart


async def test_wetter_aendert_den_plan(Q):
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    d0 = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0)
    k = Q.hass.data[D]["kern"]
    k.register.anbieten("solar.stunden", "test", lambda tag=0: [{"h": h, "kwh": 1.0} for h in range(10, 15)], rang=100)
    k.register.anbieten("wetter.vorhersage", "test", lambda std=24: [{"t": (d0 + timedelta(hours=i)).isoformat(), "temp": -5.0, "bedingung": "snowy"} for i in range(48)], rang=99)
    T = [(d0 - timedelta(days=i)).date().isoformat() for i in range(1, 31)]
    Q.hass.data[D]["solar"].hist = {t: {"f": 5.0, "a": 1.0 if i % 2 else 5.0} for i, t in enumerate(T)}
    Q.wissen.tage = {t: {"himmel": 2 if i % 2 else 0, "temp": 5 + i % 8, "kwh": 12 - .5 * (i % 8)} for i, t in enumerate(T)}
    Q._plan_ts = 0.0
    await Q._takt()
    x = Q.snapshot()["lage"]["tage"][1]
    assert x["himmel"] == "trüb" and x["pv_roh"] == 5 and x["pv"] == 1 and x["pv_tage"] >= 14 and x["mehr"] == pytest.approx(6.7, abs=.4) and x["temp"] == -5
    a = sum(r["pv"] for r in Q.plan["kurve"])
    await Q.tun("einstellen", {"wissen": {"wetter": False, "prognose": False}})
    assert Q.snapshot()["lage"]["tage"][1]["mehr"] == 0 and sum(r["pv"] for r in Q.plan["kurve"]) > a * 2


async def test_sparbuch_ueber_die_schnittstelle(B):
    k = B.hass.data[D]["kern"]
    k._preis = lambda s="strom", when=None: {"ct": 40.0 if s == "strom" else 8.0}
    en = er.async_get(B.hass)
    g = next(d for d in dr.async_get(B.hass).devices.values() if d.name == "Hyper 2000")
    for eid, key in (("sensor.hyper_laden", "output_pack_power"), ("sensor.hyper_entladen", "pack_input_power")):
        en.async_get_or_create("sensor", "zendure_ha", f"hyper_2000_{key}", suggested_object_id=eid.split(".")[1], device_id=g.id, translation_key=key)
    B.S("sensor.hyper_laden", "0"), B.S("sensor.hyper_entladen", "600")
    await B.tun("steuern", {"an": True})
    await vor(B, 60)
    from custom_components.fenster_heizung import api

    async def hol(**m):
        class Con:
            def send_result(self, _i, r): self.r = {"success": True, "result": r}
            def send_error(self, *_a): self.r = {"success": False}
        import voluptuous as vol
        try:
            m = api.ws_batterie_get._ws_schema({"id": 1, "type": "fenster_heizung/batterie_get", **m})
        except vol.Invalid:
            return {"success": False}
        con = Con()
        api.ws_batterie_get(B.hass, con, m)
        await B.hass.async_block_till_done()
        return con.r
    t = (await hol(zeit="tag"))["result"]
    assert t["e"] == pytest.approx(24, abs=1.5) and t["a"] == t["e"] and t["std"]["A"] == pytest.approx(1, abs=.1) and "h" in t["t"]
    m = (await hol(zeit="monat", k="2027-01"))["result"]
    assert m["summe"]["e"] == pytest.approx(t["e"], abs=.2) and m["energie"]["raus"] == pytest.approx(.6, abs=.05)
    assert len((await hol(zeit="jahr"))["result"]["liste"]) == 1 and not (await hol(zeit="tag", k="<x>"))["success"]


async def test_sparpilot_2_grenzen_gelten_und_modul_13_rechnet(KI):
    await KI.tun("einstellen", {"ki": {"an": "plant", "pilot": 2}})
    await fertig(KI)
    assert KI.cfg["ki"]["pilot"] == 2 and KI.ki.fehler == "Es fehlen die Grenzen (Feld grenzen)"    # ohne Grenzen wird nichts übernommen
    assert "grenzen" in KI.fragen[0]["instructions"] and "aufheben" in KI.fragen[0]["instructions"]
    KI.ki.annehmen({"bloecke": [], "grenzen": {"netz_max": 80, "netz_ct": -50}}, "Claude hat geplant")
    KI.ki_fertig()
    await fertig(KI)
    s = KI.snapshot()
    assert s["ki"]["grenzen"]["netz_ct"] == -50 and s["plan"]["ki"] and s["ki"]["pilot"] == 2 and s["ki"]["soll"]
    assert not [b for b in s["plan"]["bloecke"] if b["art"] == "netz"]      # über der Preisgrenze: kein Netzladen
    assert KI.netz is None
    import json
    json.dumps(s)
    json.dumps([KI._daten(), KI._vdaten()])
    KI.ki.plan["soc"] = {k: 5 for k in KI.ki.plan["soc"]}    # die KI hatte viel weniger erwartet
    KI._plan_ts = 0.0
    await KI._takt()
    assert KI.wende and KI.wende["soll"] == 5
    await KI.hass.async_block_till_done()
    assert KI.drei in ("", "netz", "halten", "export")    # Sparpilot 3 rechnet nur mit
    await KI.tun("einstellen", {"ki": {"an": "plant", "pilot": 1}})
    await KI._takt()
    assert KI.grenzen is None and KI.wende is None
    KI.ki.annehmen({"bloecke": [], "grenzen": {"netz_max": 80}}, "Claude hat geplant")    # auch mit Sparpilot 1 kommen Grenzen mit
    KI.ki_fertig()
    await fertig(KI)
    assert KI.grenzen is None and KI.zwei in ("", "netz", "halten") and KI.eins is None    # jetzt läuft Sparpilot 2 gedacht mit
    KI.ki.annehmen({"bloecke": [], "grenzen": {"netz_max": "kaputt"}}, "Claude hat geplant")    # unlesbare Grenzen kippen den Plan von Sparpilot 1 nicht
    assert KI.ki.plan["grenzen"] is None
