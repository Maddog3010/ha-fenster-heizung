"""Energiebuch E1: Aufteilung nach Modulen, jede kWh nur einmal, Summe wie am Hausanschluss."""
from __future__ import annotations

import pathlib
import sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_kern_energie as TK  # noqa: E402

M = TK._lade("energiebuch_module.py", "energiebuch_module")
D1, D2, D3 = "2026-12-01", "2026-12-02", "2026-12-03"


def _v(imp, nb=0.0, exp=0.0, pv=0.0):
    return [pv, 0.0, imp - nb, exp, nb, pv + exp, imp, 0.0, exp, nb, 0.0]


def _k(imp, ct, use, exp=0.0):
    return [imp * ct / 100, exp * 0.08, use * ct / 100, imp, exp, use, 0.0]


AUTO = {D1: {"pv": 1.0, "grid": 10.0, "cost": 3.0, "veh": {"BYD": {"kwh": 11.0, "cost": 3.0}}}}
DEVS = [{"id": "wm", "name": "Waschmaschine", "typ": "wasch", "ent": "sensor.wm"}, {"id": "ev", "name": "Auto", "typ": "eauto", "ent": "sensor.car"}]
GS = {D1: {"wm": [0.5, 0.0, 1.0, 0.3, 0.1, 1.0], "ev": [0.0, 0.0, 10.0, 3.0, 0.0, 1.0]}, D3: {"wm": [0.0, 0.0, 2.0, 0.5, 0.0, 1.0]}}
Q = [{"key": "sensor.kuehl", "name": "Kühlschränke", "image": "hd:fridge", "ents": ["sensor.kuehl"], "art": "leistung"}]
KA = {D1: {"sensor.kuehl": [0.1, 0.1, 1.0, 0.3]}}


def _sicht(**k):
    a = dict(days={D1: _v(20, nb=4), D2: _v(5)}, kdays={D1: _k(20, 30, 16), D2: _k(5, 20, 5)}, voll_ab=D1, auto=AUTO, gs_days=GS, gs_devs=DEVS, kacheln=KA, quellen=Q)
    a.update(k)
    return M.sicht(D1, "2026-12-04", **a)


def test_summe_geht_auf_und_auto_zaehlt_einmal():
    r = _sicht(gs_days={D1: GS[D1]})
    z = {x["id"]: x for x in r["zeilen"]}
    assert z["ev"]["eur"] == 3.0 and z["gs"]["eur"] == 0.3 and [t["name"] for t in z["gs"]["teile"]] == ["Waschmaschine"], "das Auto in Modul 4 zählt nicht noch einmal"
    assert z["ef"]["teile"][0]["name"] == "Kühlschränke" and z["bt"]["eur"] == pytest.approx(1.2) and z["bt"]["kwh"] == 4
    assert r["haus"]["bez"] == pytest.approx(7.0)
    assert sum(x["eur"] for x in r["zeilen"]) + r["rest"]["eur"] == pytest.approx(r["haus"]["bez"])
    assert sum(x["kwh"] for x in r["zeilen"]) + r["rest"]["kwh"] == pytest.approx(r["haus"]["imp"])
    assert r["mehr"] == 0 and r["ohne"] == 0
    assert [sum(t["w"]) for t in r["tage"]] == pytest.approx([6.0, 1.0, 0.0])


def test_tag_ohne_hauswert_geht_trotzdem_auf():
    r = _sicht()
    assert r["ohne"] == 1 and r["haus"]["bez"] == pytest.approx(7.5)
    assert sum(x["eur"] for x in r["zeilen"]) + r["rest"]["eur"] == pytest.approx(7.5)
    assert _sicht(voll_ab=D2)["ohne"] == 2, "ein halb gezählter erster Tag gilt nicht als Hauswert"


def test_module_messen_mehr_als_der_anschluss():
    r = _sicht(kdays={D1: _k(20, 10, 16)}, gs_days={})
    assert r["rest"]["eur"] == 0 and r["mehr"] == pytest.approx(3.0 + 0.3 + 0.4 - 2.0)


def test_ohne_module():
    r = _sicht(auto=None, gs_days={}, gs_devs=[], quellen=[], kacheln={})
    assert [x["id"] for x in r["zeilen"]] == ["bt"] and r["rest"]["eur"] == pytest.approx(7.0 - 1.2)


def test_kacheln_nur_was_sonst_keiner_zaehlt():
    at = {"sensor.p": {"unit_of_measurement": "W"}, "sensor.z": {"unit_of_measurement": "kWh", "state_class": "total_increasing"}, "sensor.t": {"unit_of_measurement": "°C"}, "sensor.g": {"unit_of_measurement": "W"}}
    n = lambda **k: {"on": True, "flow": "consume", "name": "X", "image": "", "power": "", **k}  # noqa: E731
    nodes = {
        "a": n(name="Kühlschränke", power="sensor.p"), "b": n(name="Pumpe", power="sensor.g", bottom="sensor.z", top="sensor.t"),
        "c": n(name="Waschmaschine", power="sensor.wm"), "d": n(name="Auto", power="sensor.x"), "e": n(name="Solar", flow="supply", power="sensor.p"),
        "f": n(name="Aus", on=False, power="sensor.p"), "g": n(name="Technik", group=["sensor.g1", "sensor.g2"]), "h": n(name="Doppelt", power="sensor.p"), "i": n(src="gs:wm", power="sensor.g"),
    }
    q = M.kachel_quellen(nodes, at.get, DEVS, [], True)
    assert [(x["name"], x["art"], x["ents"]) for x in q] == [("Kühlschränke", "leistung", ["sensor.p"]), ("Pumpe", "energie", ["sensor.z"]), ("Technik", "leistung", ["sensor.g1", "sensor.g2"])]
    assert "Auto" in [x["name"] for x in M.kachel_quellen({"d": n(name="Auto", power="sensor.p")}, at.get, [], [], False)], "ohne Modul 8 zählt die Kachel"


def test_kachel_mit_preis_und_herkunft_der_stunde():
    h = {"2": [0.0, 0.0, 2.0] + [0.0] * 8, "12": [3.0, 0.0, 1.0] + [0.0] * 8}
    kh = {"2": _k(2, 20, 2), "12": _k(1, 40, 4)}
    r = M.stunden_zu_tag({2: 0.1, 12: 0.1}, h, kh, _k(3, 30, 6))
    assert r == pytest.approx([0.075, 0.0, 0.125, 0.1 * 0.2 + 0.025 * 0.4])
    assert M.stunden_zu_tag({2: 0.1}, h, kh, None) is None


def test_ersparnis_und_eigener_strom():
    v = {D1: [6.0, 2.0, 16.0, 0.0, 4.0, 6.0, 20.0, 0.0, 0.0, 4.0, 0.0]}
    r = _sicht(days=v, kdays={D1: _k(20, 30, 24)}, gs_days={D1: GS[D1]})
    z = {x["id"]: x for x in r["zeilen"]}
    assert z["ev"]["teile"][0]["pv"] == 1.0 and z["ev"]["teile"][0]["spar"] == pytest.approx(0.3)
    assert r["rest"]["pv"] == pytest.approx(6 - 1 - 0.5 - 0.1) and r["rest"]["bat"] == pytest.approx(1.9)
    w = M.werte_von(r)
    assert sum(x[4] for i, x in w.items() if ":" not in i) == pytest.approx(r["haus"]["voll"] - r["haus"]["bez"]), "die Ersparnis der Module ergibt die des Hauses"
    assert w["bt"][4] == -w["bt"][0] and w["ev:BYD"] == w["ev"] and "gs:ev" not in w


def test_abschnitte():
    assert M.abschnitte("2026-12-30", "2027-01-05", "woche") == [("2026-12-30", "2027-01-04"), ("2027-01-04", "2027-01-05")]
    assert M.abschnitte("2026-11-15", "2027-01-02", "monat") == [("2026-11-15", "2026-12-01"), ("2026-12-01", "2027-01-01"), ("2027-01-01", "2027-01-02")]
    assert len(M.abschnitte("2026-12-01", "2027-01-01", "tag")) == 31 and M.abschnitte("2026-12-01", "2027-02-01", "jahr") == [("2026-12-01", "2027-01-01"), ("2027-01-01", "2027-02-01")]


def test_je_uhrzeit():
    b, n = M.je_uhrzeit([D1, D2, D3], {D1: {"3": _v(2, pv=1)}}, {D1: {"3": _k(2, 30, 3)}, D2: {"3": _k(1, 20, 1), "4": _k(1, 10, 1)}})
    assert n == 2 and b[3]["w"]["alle"] == pytest.approx([0.8, 3, 1, 0, 0.3]) and b[4]["w"]["alle"][0] == pytest.approx(0.1) and b[5]["w"]["alle"] == [0] * 5 and len(b) == 24


def test_modul1_zaehlt_nur_wenn_nicht_in_modul4():
    entf = [{"id": "d1", "name": "Keller", "ent": "switch.lf", "power": "sensor.lf_w", "tage": {}}]
    heiz = [{"id": "h1", "name": "Bad", "ent": "switch.hz", "power": "", "tage": {D1: [2.0, 0.5]}}]
    g = {"switch.hz": "dev1", "sensor.steck": "dev1"}.get
    q = M.modul1_quellen(entf, heiz, [], g)
    assert [(x["key"], x["art"], x["z"]) for x in q] == [("sensor.lf_w", "leistung", "fh"), ("heiz:h1", "tage", "fh")]
    assert not M.modul1_quellen(entf, heiz, [{"id": "a", "ent": "sensor.lf_w"}, {"id": "b", "ent": "sensor.steck"}], g), "gleicher Sensor und gleiches Gerät"
    assert [x["key"] for x in M.modul1_quellen(entf, heiz, [{"id": "a", "typ": "entf", "ent": "sensor.anders"}], g)] == ["heiz:h1"]
    at = lambda e: {"unit_of_measurement": "W"}  # noqa: E731
    n = lambda **k: {"on": True, "flow": "consume", "image": "", **k}  # noqa: E731
    nodes = {"a": n(name="Entfeuchter Keller", power="sensor.kachel"), "b": n(name="Zirkulationspumpe", power="sensor.zp"), "c": n(name="Server", power="sensor.s")}
    assert [(x["name"], x["z"]) for x in M.kachel_quellen(nodes, at, [], [], False, q, True)] == [("Keller", "fh"), ("Bad", "fh"), ("Zirkulationspumpe", "ww"), ("Server", "ef")]
    assert [(x["name"], x["z"]) for x in M.kachel_quellen(nodes, at, [], [], False)] == [("Entfeuchter Keller", "fh"), ("Zirkulationspumpe", "ef"), ("Server", "ef")]


def test_tageswert_mit_herkunft():
    v = [4.0, 2.0, 10.0, 0, 0, 0, 10.0, 0, 0, 0, 0]
    k = [3.0, 0.0, 4.8, 10.0, 0.0, 16.0, 0.0]
    assert M.tag_zu_werten(1.6, v, k) == pytest.approx([0.4, 0.2, 1.0, 0.3])
    assert M.tag_zu_werten([3.0, 0.6], v, k) == pytest.approx([0.6, 0.4, 2.0, 0.6]), "Solar kennt der Heizer selbst, der Rest wie im Haus"
    assert M.tag_zu_werten(1.0, None, k) is None


def test_neue_zeilen_gehen_in_der_summe_auf():
    q = [*Q, {"key": "heiz:h1", "name": "Heizer Bad", "image": "", "ents": [], "art": "tage", "tage": {}, "z": "fh"}, {"key": "sensor.zp", "name": "Zirkulationspumpe", "image": "", "ents": ["sensor.zp"], "art": "leistung", "z": "ww"}]
    r = _sicht(quellen=q, gs_days={D1: GS[D1]}, kacheln={D1: {**KA[D1], "heiz:h1": [0.0, 0.0, 1.0, 0.3], "sensor.zp": [0.0, 0.0, 0.5, 0.15]}})
    z = {x["id"]: x["eur"] for x in r["zeilen"]}
    assert list(z) == ["ev", "gs", "fh", "ww", "ef", "bt"] and z["fh"] == 0.3 and z["ww"] == 0.15
    assert sum(z.values()) + r["rest"]["eur"] == pytest.approx(7.0) and len(r["tage"][0]["w"]) == 7 and sum(r["tage"][0]["w"]) == pytest.approx(6.0)


def _voll(**k):
    v = {D1: [6.0, 2.0, 16.0, 0.0, 6.0, 8.0, 20.0, 2.0, 0.0, 4.0, 0.0], D2: _v(5)}
    return dict(days=v, kdays={D1: _k(20, 30, 24), D2: _k(5, 20, 5)}, voll_ab=D1, auto=AUTO, gs_days={D1: GS[D1]}, gs_devs=DEVS, kacheln=KA, quellen=Q, **k)


def test_entgangene_verguetung():
    ohne, mit = M.sicht(D1, D3, **_voll()), M.sicht(D1, D3, **_voll(feed=lambda d: 0.10))
    assert ohne["haus"]["entg"] == 0 and mit["haus"]["entg"] == pytest.approx((6 + 2) * 0.10), "Solar direkt ins Haus und in den Akku"
    s = lambda r: sum(z["eur"] for z in r["zeilen"]) + r["rest"]["eur"]  # noqa: E731
    assert s(ohne) == pytest.approx(ohne["haus"]["bez"]) and s(mit) == pytest.approx(mit["haus"]["bez"] + mit["haus"]["entg"])
    assert sum(sum(t["w"]) for t in mit["tage"]) == pytest.approx(s(mit))
    ev = next(z for z in mit["zeilen"] if z["id"] == "ev")
    assert ev["eur"] == pytest.approx(3.0 + 0.1) and ev["teile"][0]["spar"] == pytest.approx(0.3 - 0.1)
    assert mit["haus"]["bez"] == ohne["haus"]["bez"] and mit["rest"]["kwh"] == ohne["rest"]["kwh"]


@pytest.mark.parametrize("feed", [None, lambda d: 0.10])
def test_aufgehobener_monat_zeigt_dasselbe(feed):
    k = _voll()
    m = M.monat_sichern("2026-12", k, lambda d: 0.10, [])
    frisch = M.sicht("2026-12-01", "2027-01-01", **k, feed=feed)
    leer = {**k, "days": {}, "kdays": {}, "auto": {}, "gs_days": {}, "kacheln": {}, "gs_devs": [], "quellen": []}
    r = M.sicht_mit("2026-11-01", "2027-02-01", {"2026-12": m}, "2027-01-15", **leer, feed=feed)
    assert r["haus"] == pytest.approx(frisch["haus"]) and r["rest"] == pytest.approx(frisch["rest"], abs=1e-3)
    assert {z["id"]: (z["eur"], [t["name"] for t in z["teile"]]) for z in r["zeilen"] if z["kwh"]} == {z["id"]: (z["eur"], [t["name"] for t in z["teile"]]) for z in frisch["zeilen"]}
    t = [x for x in r["tage"] if x.get("mon")]
    assert len(t) == 1 and t[0]["d"] == "2026-12-01" and sum(t[0]["w"]) == pytest.approx(sum(sum(x["w"]) for x in frisch["tage"]), abs=1e-3)
    assert "mon" not in str(M.sicht_mit("2026-12-01", "2027-01-01", {"2026-12": m}, "2026-11-01", **k)["tage"]), "solange es Tageswerte gibt, zählen die"


def test_leerer_monat_wird_nicht_aufgehoben():
    assert M.monat_sichern("2026-10", _voll(), None, []) is None


def test_weitere_kosten_alter_monate():
    alt = {"2026-12": {"wk": [{"id": "muell", "name": "Müll", "eur": 14.2}, {"id": "gas", "name": "Gas", "eur": 90.0}]}}
    jetzt = lambda a, b: [{"id": "muell", "name": "Müll", "eur": 6.0}]  # noqa: E731
    r = {x["id"]: x["eur"] for x in M.weitere_mit(jetzt, alt, "2027-06-01", "2026-12-01", "2027-01-01")}
    assert r == {"gas": 90.0, "muell": pytest.approx(14.2)}
    assert M.weitere_mit(jetzt, alt, "2026-01-01", "2026-12-01", "2027-01-01") == jetzt("", "")


def test_akku_strom_des_autos_ist_kein_netzstrom():
    auto = {D1: {"pv": 1.0, "grid": 10.0, "bat": 4.0, "cost": 1.8, "veh": {"BYD": {"kwh": 11.0, "cost": 1.8}}}}
    t = next(z for z in _sicht(auto=auto, gs_days={})["zeilen"] if z["id"] == "ev")["teile"][0]
    assert (t["kwh"], t["pv"], t["bat"], t["eur"]) == (6.0, 1.0, 4.0, 1.8)
