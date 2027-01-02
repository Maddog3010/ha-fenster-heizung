"""Modul 8, Schritt 4: Akku-Strom und entgangene Einspeisung, Ladeverlust, Zähler, ruhige Regelung, zusammenhängender Plan, Reihenfolge der Sonne."""
from __future__ import annotations

import importlib.util
import math
import sys
import types
from datetime import datetime, timedelta, timezone

import pytest
import test_wallbox_sim as S

P = sys.modules["fh8sim.wallbox_plan"]
C = sys.modules["fh8sim.wallbox_calc"]
NOW = datetime(2027, 5, 3, 18, 0, tzinfo=timezone.utc)


def _sonne():
    sys.modules.setdefault("fh8sim.kern", types.ModuleType("fh8sim.kern")).__path__ = []
    spec = importlib.util.spec_from_file_location("fh8sim.kern.sonne", S.ROOT / "kern" / "sonne.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.time = types.SimpleNamespace(time=lambda: S.CLOCK[0].timestamp())
    return mod


# ---------------------------------------------------------------- Rechnung
def _stat():
    st = P.empty_stats()
    P.session_tick(st, NOW, True, 4000)
    P.add_energy(st, NOW, 3600, 4000, 1000, 30.0, "BYD", akku_w=1800, feed_ct=8.0)
    return st


def test_akku_und_entgangene_einspeisung_getrennt():
    st = _stat()
    d = st["days"]["2027-05-03"]
    assert d["pv"] == pytest.approx(1.0) and d["grid"] == pytest.approx(3.0) and d["bat"] == pytest.approx(1.8)
    assert d["cost"] == pytest.approx(1.2 * 0.30), "bezahlt wird nur der Netzstrom"
    assert d["fe"] == pytest.approx(0.08) and d["ba"] == pytest.approx(1.8 * 0.08 / 0.9)
    s = P.close_session(st)
    assert (s["bat"], s["fe"]) == (1.8, 0.08) and s["cost"] == pytest.approx(0.36)
    v = P.stats_view(st)
    assert v["days"][0]["bat"] == 1.8 and v["sdays"][0]["bat"] == 1.8 and v["sdays"][0]["fe"] == 0.08
    neu = P.clean_stats(st)
    assert neu["days"]["2027-05-03"]["bat"] == d["bat"] and neu["sessions"][0]["ba"] == s["ba"]


def test_ohne_akku_bleiben_alte_werte_wie_sie_sind():
    st = P.empty_stats()
    P.session_tick(st, NOW, True, 4000)
    P.add_energy(st, NOW, 3600, 4000, 1000, 30.0, "BYD")
    assert not {"bat", "fe", "ba"} & set(st["days"]["2027-05-03"]) and not {"bat", "fe", "ba"} & set(P.close_session(st))


@pytest.mark.parametrize("aenderung", [{"delete": True}, {"kwh": 6}, {"kwh": 2}, {"sun": 100}, {"sun": 0}, {"ct": 40}, {"sun": 50, "ct": 20}])
def test_bearbeiten_haelt_tag_und_ladung_gleich(aenderung):
    st = _stat()
    s = P.close_session(st)
    P.session_edit(st, s["start"], aenderung, NOW)
    d = st["days"]["2027-05-03"]
    if aenderung.get("delete"):
        assert d["pv"] + d["grid"] == pytest.approx(0) and not d.get("bat") and not d.get("fe") and not d.get("ba")
        return
    for k in ("bat", "fe", "ba", "cost", "pv"):
        assert d.get(k, 0) == pytest.approx(s.get(k, 0), abs=1e-3), k
    assert s["pv"] + s.get("bat", 0) <= s["kwh"] + 1e-6
    if "ct" in aenderung:
        assert s["cost"] == pytest.approx((s["kwh"] - s["pv"] - s.get("bat", 0)) * aenderung["ct"] / 100, abs=1e-3)


def test_modul_20_bewertet_akku_wie_sonne():
    import test_abrechnung as A
    e = A.L.m8_entries([{"start": "2027-05-03T18:00:00+00:00", "veh": "BYD", "kwh": 10, "pv": 4, "bat": 2, "cost": 1.2}], "BYD", 8.0)[0]
    assert e["betrag"] == round(1.2 + 6 * 0.08, 2)


def test_ladung_ueber_mitternacht_nimmt_akku_mit():
    st = P.empty_stats()
    t = datetime(2027, 5, 3, 23, 0, tzinfo=timezone.utc)
    P.session_tick(st, t, True, 4000)
    for i in range(2):
        P.add_energy(st, t + timedelta(minutes=90 * i), 3600, 4000, 0, 30.0, "BYD", akku_w=1000, feed_ct=8.0)
    P.close_session(st)
    v = {r["d"]: r for r in P.stats_view(st)["sdays"]}
    assert v["2027-05-03"]["bat"] == pytest.approx(2.0) and not v["2027-05-04"].get("bat")


def test_regler_teilt_sonne_akku_netz():
    m, _box, _h = S.make()
    m._grid_import, m._bat, m._pv_w = lambda: 500.0, lambda: (0.0, 1500.0), lambda: 2000.0
    s = m.sun_for_stats(4000)
    assert s == 2000 and m._akku_fuer_stats(4000, s) == 1500, "4 kW: 2 Sonne, 1,5 Akku, 0,5 Netz"


# ---------------------------------------------------------------- Ladeverlust
def _ladung(st, a, b, eff, cap=40.0):
    P.session_tick(st, NOW, True, 4000)
    kwh = 0.0
    while (soc := a + kwh * eff / cap * 100) < b:
        P.eta_note(st, "v1", float(math.floor(soc)), cap)   # Autos melden nur ganze Prozent
        P.add_energy(st, NOW, 90, 4000, 0, 30.0, "BYD")
        kwh += 0.1
    P.eta_note(st, "v1", float(b), cap)
    w = st["open"]["eta"]
    P.close_session(st)
    return P.eta_learn(st, w)


def test_ladeverlust_wird_gelernt():
    st = P.empty_stats()
    assert P.eta(st, "v1") == (0.9, False)
    assert _ladung(st, 30, 80, 0.86) == pytest.approx(0.86, abs=0.015)
    assert P.eta(st, "v1")[1] is False, "eine Ladung reicht nicht"
    _ladung(st, 20, 70, 0.86)
    w, gelernt = P.eta(st, "v1")
    assert gelernt and w == pytest.approx(0.86, abs=0.015)
    assert _ladung(st, 50, 58, 0.5) is None, "kurze Ladungen sagen nichts"
    assert P.clean_stats(st)["eta"]["v1"] == st["eta"]["v1"]


def test_plan_rechnet_mit_verlust():
    slots = P.build_slots(NOW, {}, [{"start": NOW + timedelta(hours=i), "ct": 30.0} for i in range(20)])
    o = {"strat": "mix", "target": 80, "soc": 50, "cap": 40, "until": "07:00", "pmax": 11, "minkw": 1.4}
    assert P.plan_calc(slots, NOW, {**o, "eta": 0.86})["need"] == pytest.approx(12 / 0.86)
    assert C.plan_due({**C.default_cfg(), "plan": True, "planSoc": 80, "cap": 40, "planTime": "07:00", "eta": 0.86} if hasattr(C, "default_cfg") else {**C.clean_wb({}), "plan": True, "planSoc": 80, "cap": 40, "eta": 0.86}, 50, NOW)[1] == pytest.approx(12 / 0.86)


# ---------------------------------------------------------------- Zusammenhängender Plan
def _laeufe(sel):
    return sum(1 for i in sel if i - 1 not in sel)


def test_plan_ist_nicht_zerstueckelt():
    preise = [{"start": NOW + timedelta(minutes=15 * i), "ct": 28 + 1.5 * math.sin(i * 2.1) + 3 * math.cos(i / 9)} for i in range(56)]
    slots = P.build_slots(NOW, {}, preise, 15)
    o = {"strat": "mix", "target": 80, "soc": 40, "cap": 50, "until": "07:00", "pmax": 11, "minkw": 1.4}
    R = P.plan_calc(slots, NOW, o)
    roh = {}
    offen = R["need"]
    for i in sorted((i for i, s in enumerate(slots) if s["t"] + timedelta(minutes=15) <= R["deadline"]), key=lambda i: slots[i]["price"]):
        if offen <= 0.01:
            break
        roh[i] = min(2.75, offen)
        offen -= roh[i]
    assert _laeufe(roh) >= 4 and _laeufe(R["sel"]) <= 2, (_laeufe(roh), _laeufe(R["sel"]))
    assert sum(R["sel"].values()) == pytest.approx(R["need"], abs=0.02)
    assert P._cost(slots, R["sel"])["cost"] - P._cost(slots, roh)["cost"] <= 0.05 * (_laeufe(roh) - 1)


def test_grosser_preisunterschied_bleibt_getrennt():
    ct = [10, 10] + [60] * 20 + [10, 10] + [60] * 32
    slots = P.build_slots(NOW, {}, [{"start": NOW + timedelta(minutes=15 * i), "ct": c} for i, c in enumerate(ct)], 15)
    R = P.plan_calc(slots, NOW, {"strat": "mix", "target": 51, "soc": 40, "cap": 100, "until": "07:00", "pmax": 11, "minkw": 1.4})
    assert sorted(R["sel"]) == [0, 1, 22, 23]


# ---------------------------------------------------------------- Ruhige Regelung
def _netz(m, box, haus, sonne, traege=0):
    """Zähler mit Verzögerung: sonne(t) minus Haus minus Wallbox."""
    alt = []

    def imp():
        ph = 1 if box.psm == 1 else 3
        alt.append(haus + (box.amp * 230 * ph if box.car == 2 else 0) - sonne())
        return alt[max(0, len(alt) - 1 - traege)]
    m._grid_import, m._bat, m._pv_w = imp, lambda: (0.0, 0.0), lambda: sonne()


def _start():
    m, box, _ = S.make(onMin=1, offMin=3, startW=1400)
    S.tick(m)
    box.plug(card=4)
    return m, box


def test_wolken_loesen_wenige_befehle_aus():
    m, box = _start()
    t0 = S.CLOCK[0]

    def sonne():
        t = (S.CLOCK[0] - t0).total_seconds()
        return 3600 + 700 * math.sin(t / 47) + 400 * math.sin(t / 11)
    _netz(m, box, 400, sonne)
    bezug, netz = [], m._grid_import
    for _ in range(6 * 360):
        S.tick(m)
        bezug.append(max(0.0, netz()) / 360)
    assert box.car == 2 and len(box.sets) < 600, len(box.sets)   # vorher 1.360
    assert sum(bezug) < 200, "ruhiger, aber kaum Netzstrom (Wh in sechs Stunden)"


def test_traeger_netz_sensor_springt_nicht_auf_drei_phasen():
    m, box = _start()
    _netz(m, box, 400, lambda: 3400, traege=2)
    S.tick(m, 12)
    S.tick(m, 60)
    assert box.car == 2 and not any(s.get("psm") == 2 for s in box.sets), box.sets


def test_viel_sonne_geht_weiter_auf_drei_phasen():
    m, box = _start()
    sonne = [3000]
    _netz(m, box, 400, lambda: sonne[0])
    S.tick(m, 30)
    assert box.psm == 1
    sonne[0] = 9000
    S.tick(m, 60)
    assert box.psm == 2 and box.amp >= 11


def test_einphasiges_auto_wird_erkannt():
    m, box = _start()
    lesen = box.read

    async def einphasig():
        r = await lesen()
        if box.car == 2 and box.psm == 2:
            r["info"].update(phases=1, power=box.amp * 230.0)
        return r
    box.read = einphasig
    m._grid_import, m._bat, m._pv_w = lambda: (0 if box.car != 2 else box.amp * 230.0) - 9000, lambda: (0.0, 0.0), lambda: 9500.0
    S.tick(m, 90)
    assert m._st["ph1"] == ["v1"] and box.psm == 1 and box.amp == 16
    assert any("nur mit einer Phase" in e["x"] for e in m.log)


# ---------------------------------------------------------------- Zähler der Wallbox
def test_funkstille_wird_aus_dem_zaehler_nachgetragen():
    m, box, _ = S.make(vehicles=[{"id": "v1", "name": "BYD", "ids": [4], "mode": "now", "limit": 100, "plug": "now"}])
    zaehler, weg = [100000.0], [False]
    lesen = box.read

    async def read():
        if weg[0]:
            raise S.W.WallboxError("weg")
        r = await lesen()
        r["info"]["total_wh"] = zaehler[0]
        return r
    box.read = read

    def lauf(n):
        for _ in range(n):
            if box.car == 2:
                zaehler[0] += box.amp * 690 / 360
            S.tick(m)
    lauf(2)
    box.plug(card=4)
    lauf(60)
    vor = zaehler[0]
    weg[0] = True
    lauf(180)
    weg[0] = False
    lauf(60)
    box.unplug()
    lauf(2)
    s = m._st["sessions"][0]
    assert zaehler[0] - vor > 5000 and s["kwh"] == pytest.approx((zaehler[0] - 100000) / 1000, rel=0.02)
    assert any("laut Zähler" in e["x"] for e in m.log)


# ---------------------------------------------------------------- Grenze in der go-e
def test_grenze_in_der_goe_nur_auf_wunsch():
    for an in (False, True):
        m, box, hass = S.make(vehicles=[{"id": "v1", "name": "BYD", "ids": [4], "mode": "now", "limit": 80, "plug": "now", "cap": 40, "ent": {"soc": "sensor.byd_soc"}}], selfLimit=an)
        box.dwo = None
        lesen = box.read

        async def read(box=box, lesen=lesen):
            r = await lesen()
            r["info"].update(dwo=box.dwo, session_wh=0)
            return r
        box.read = read
        S.tick(m)
        box.plug(card=4)
        S.tick(m, 5)
        assert box.dwo == (None if not an else 14000), "30 % von 40 kWh, 90 % kommen an, 5 % Reserve"
        box.unplug()
        S.tick(m, 2)
        assert box.dwo is None


# ---------------------------------------------------------------- Wer bekommt die Sonne?
@pytest.mark.parametrize(("rang", "auto", "stab"), [(["auto", "ww"], True, False), (["ww", "auto"], False, True), (None, False, True)])
def test_reihenfolge_aus_dem_hausplan(rang, auto, stab):
    """2,4 kW Überschuss, der Heizstab (2 kW) läuft schon, das Auto kommt dazu. Ohne Hausplan behält der Erste die Sonne."""
    Z = _sonne()
    alt, S.W.sonne = S.W.sonne, Z
    try:
        m, box = _start()
        if rang:
            m.hass.data.setdefault(S.W.DOMAIN, {})["kern"] = types.SimpleNamespace(hausplan=types.SimpleNamespace(stopp=None, cfg={"rang": rang}), next_erlaubt=lambda: True)
        an, seit = True, S.CLOCK[0].timestamp()
        netz = lambda: (2000 if an else 0) + (box.amp * 230 * (1 if box.psm == 1 else 3) if box.car == 2 else 0) - 2400  # noqa: E731
        m._grid_import, m._bat, m._pv_w = netz, lambda: (0.0, 0.0), lambda: 2800.0
        zeit = [0, 0]
        for n in range(360):
            jetzt = S.CLOCK[0].timestamp()
            frei = -netz() + (2000 if an else 0) + Z.dazu(m.hass, "ww")
            neu = (frei - 2000 > -100 or jetzt - seit < 300) if an else frei >= 2000 and jetzt - seit >= 180   # Regel aus wasser.rod_wanted
            if neu != an:
                an, seit = neu, jetzt
            Z.melden(m.hass, "ww", 2000 if an else 0)
            S.tick(m)
            Z.melden(m.hass, "auto", m._sonne_last())
            if n >= 120:
                zeit[0], zeit[1] = zeit[0] + (box.car == 2), zeit[1] + an
        assert [z > 230 for z in zeit] == [auto, stab] and [z < 10 for z in zeit] == [not auto, not stab], zeit
    finally:
        S.W.sonne = alt


def test_nur_sonnenstrom_macht_platz():
    Z = _sonne()
    assert Z.rechnen(["auto", "ww", "heizer", "entf"], "auto", {"ww": (2000, 10), "entf:a": (300, 10), "heizer": (900, -900)}, 20) == 2300, "alte Meldung zählt nicht"
    assert Z.rechnen(["ww", "auto"], "auto", {"ww": (2000, 10)}, 20) == 0
    m, box, _ = S.make()
    m.ok, m.info, m.want = True, {"car": 2, "power": 11000}, {"state": "voll"}
    assert m._sonne_last() == 0
    m.want = {"state": "pv"}
    assert m._sonne_last() == 11000


# ---------------------------------------------------------------- Gemeinsamer Preis und gelernter Verbrauch
def test_preis_kommt_aus_modul_14():
    m, _box, hass = S.make()
    tm = types.SimpleNamespace(src="tibber", src_name="Tibber", series=[1], at=lambda _w=None: 41.5,
                               kern_verlauf_fein=lambda _h: [{"s": int(NOW.timestamp()) + 900 * i, "d": 900, "ct": 30 + i} for i in range(4)])
    hass.data.setdefault(S.W.DOMAIN, {})["tarif"] = tm
    assert m._price_now(NOW) == 41.5
    tm.src = "fix"
    assert m._m14() is None, "ein Festpreis ändert die Preisgrenzen nicht"


def test_gelernter_verbrauch_statt_400_watt():
    V = sys.modules["fh8sim.haus_verbrauch"]
    spec = importlib.util.spec_from_file_location("fh8sim.batterie_plan", S.ROOT / "batterie_plan.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["fh8sim.batterie_plan"] = mod
    spec.loader.exec_module(mod)
    std = {(NOW.date() - timedelta(days=i)).isoformat(): {str(h): [0.0, 0.0, 1.5 if h == 19 else 0.3] for h in range(24)} for i in range(1, 22)}
    hass = types.SimpleNamespace(data={S.W.DOMAIN: {"ebuch": types.SimpleNamespace(hours=std)}})
    f = V.ueblich(hass, NOW)
    assert f(NOW.replace(hour=19)) == 1.5 and f(NOW.replace(hour=3)) == 0.3
    assert P.pv_from_wh({NOW.replace(hour=19).isoformat(): 2000, NOW.replace(hour=12).isoformat(): 2000}, f, timezone.utc) == {NOW.replace(hour=19): 0.5, NOW.replace(hour=12): 1.7}
    assert V.ueblich(types.SimpleNamespace(data={}), NOW) is None
