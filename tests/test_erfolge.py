"""Erfolge 2.0 (Lounge 2.0, L4): reine Logik – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_erfolge.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parents[1]
KERN = ROOT / "custom_components" / "fenster_heizung" / "kern"

pkg = types.ModuleType("fh_erf")
pkg.__path__ = [str(KERN)]
sys.modules["fh_erf"] = pkg


def _load(name):
    spec = importlib.util.spec_from_file_location(f"fh_erf.{name}", KERN / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[f"fh_erf.{name}"] = mod
    spec.loader.exec_module(mod)
    return mod


K = _load("erfolge_katalog")
L = _load("erfolge_logic")
BY = {e["id"]: e for e in K.ERFOLGE}


def test_katalog_umfang_und_aufbau():
    assert len(K.ERFOLGE) == 129 and len(K.KATEGORIEN) == 9
    ids = [e["id"] for e in K.ERFOLGE]
    assert len(ids) == len(set(ids))
    assert sum(4 if e["stufen"] else 1 for e in K.ERFOLGE) >= 150
    for e in K.ERFOLGE:
        if e["metrik"]:
            assert len(e["schwellen"]) == (4 if e["stufen"] else 1) and e["schwellen"] == sorted(e["schwellen"])
        else:
            assert e["schwellen"] is None
    assert sum(1 for e in K.ERFOLGE if e["metrik"]) >= 20


def test_stufen_und_punkte():
    assert L.stufe_von(None, [1, 2]) == 0 and L.stufe_von(0, [1, 2]) == 0 and L.stufe_von(1, [1, 2]) == 1 and L.stufe_von(99, [1, 2, 3, 4]) == 4
    e4 = BY["sonnenernte"]
    assert [L.punkte_fuer(e4, s) for s in range(5)] == [0, 10, 35, 85, 185] and L.max_punkte(e4) == 185
    assert L.max_punkte(BY["max_mitglied"]) == 50 and L.max_punkte(BY["willkommen"]) == 10


def test_raenge():
    assert L.rang(0)["name"] == "Funke" and L.rang(249)["name"] == "Funke" and L.rang(250)["name"] == "Glut"
    r = L.rang(800)
    assert r["name"] == "Flamme" and r["next"] == "Sonne" and r["next_ab"] == 1500
    assert L.rang(9999)["name"] == "Supernova" and L.rang(9999)["next"] is None


def test_auswerten_nie_zurueck_und_pause():
    st, neu = L.auswerten({"pv_kwh": 1200}, {}, True, "2026-12-11")
    assert neu == ["sonnenernte"] and st["sonnenernte"] == {"s": 1, "sp": 1, "am": "2026-12-11"}
    st2, neu2 = L.auswerten({"pv_kwh": 800}, st, True, "2026-12-12")  # Messwert sinkt: Stufe bleibt
    assert neu2 == [] and st2["sonnenernte"]["s"] == 1
    st3, neu3 = L.auswerten({"pv_kwh": 6000}, st2, False, "2026-12-20")  # Pause: gemerkt, nicht gutgeschrieben
    assert neu3 == ["sonnenernte"] and st3["sonnenernte"]["s"] == 2 and st3["sonnenernte"]["sp"] == 1
    assert L.punkte(st3) == 10 and L.pausiert(st3) == 25
    st4 = L.gutschreiben(st3)
    assert L.punkte(st4) == 35 and L.pausiert(st4) == 0


def test_saison():
    assert L.ostern(2026) == date(2026, 4, 5) and L.ostern(2027) == date(2027, 3, 28)
    assert L.adventssonntage(2026) == [date(2026, 11, 29), date(2026, 12, 6), date(2026, 12, 13), date(2026, 12, 20)]
    m = L.saison_metriken(["2026-12-06", "2028-02-29", "2027-03-28", "2026-12-31"], "2026-11-02")
    assert m["s_nikolaus"] == 1 and m["s_schalttag"] == 1 and m["s_ostern"] == 1 and m["s_silvester"] == 1 and m["s_advent"] == 0
    assert L.saison_metriken(["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"])["s_advent"] == 1
    assert L.saison_metriken(["2027-11-02"], "2026-11-02")["s_jahrestag"] == 1 and L.saison_metriken(["2026-11-02"], "2026-11-02")["s_jahrestag"] == 0
    assert L.saison_metriken(["kaputt", ""])["s_nikolaus"] == 0


def test_tag_werte_und_bonus():
    w = L.tag_werte([5, 3, 0.5, 4, 0, 14, 0, 0, 0, 0, 0])  # pv 5 + bat 3 + netz 0.5; Einspeisung 4; Erzeugung 14
    assert w["pv_kwh"] == 14 and w["exp_kwh"] == 4 and w["selbst_kwh"] == 10 and w["autark90_tage"] == 1.0
    assert L.tag_werte([1, 0, 5, 0, 0, 1, 0, 0, 0, 0, 0])["autark90_tage"] == 0.0 and L.tag_werte([]) == {}
    tage = {f"d{i}": [0, 0, 0, 0, 0, 10000.0] + [0] * 5 for i in range(800)}
    b = L.veteranen_bonus(tage)
    assert b["punkte"] <= L.BONUS_MAX and b["teile"]["sonne"] == 150 and b["teile"]["messung"] == 50
    assert L.veteranen_bonus({})["punkte"] == 0
    assert L.rang(L.BONUS_MAX)["name"] == "Glut"  # nie mehr als Glut zum Start


def test_challenge_stabil():
    a = L.challenge_waehlen("2026-12", {})
    assert a == L.challenge_waehlen("2026-12", {}) and a in BY and BY[a]["metrik"] and BY[a]["stufen"]
    assert L.challenge_waehlen("2027-01", {}) in BY
    voll = {e["id"]: {"s": 4} for e in K.ERFOLGE}
    assert L.challenge_waehlen("2026-12", voll) is None


def test_export_import():
    stand = {"sonnenernte": {"s": 2, "sp": 2, "am": "2026-12-01"}, "gibtsnicht": {"s": 3}}
    d = L.exportieren("2026-11-02", stand, {"punkte": 120, "am": "2026-11-02"}, ["2026-12-06"])
    assert "gibtsnicht" not in d["stand"] and d["summe"] and "name" not in str(d).lower()
    neu, fehler = L.importieren(d, {"sonnenernte": {"s": 3, "sp": 3}, "treue": {"s": 1, "sp": 1}}, {"punkte": 40, "am": "2026-11-05"}, [], "2026-11-10")
    assert not fehler and neu["stand"]["sonnenernte"]["s"] == 3 and neu["stand"]["treue"]["s"] == 1  # höherer Stand gewinnt, nichts ersetzt
    assert neu["bonus"]["punkte"] == 40  # Bonus nie doppelt
    assert neu["start"] == "2026-11-02" and neu["besuche"] == ["2026-12-06"]
    neu2, _ = L.importieren(d, {}, {}, [], "2026-11-10")
    assert neu2["bonus"]["punkte"] == 120 and neu2["stand"]["sonnenernte"] == {"s": 2, "sp": 0, "am": "2026-12-01"}
    kaputt = dict(d, stand={"sonnenernte": {"s": 4, "am": "x"}})
    assert L.importieren(kaputt, {}, {}, [], "x")[0] is None
    assert L.importieren("nix", {}, {}, [], "x")[0] is None and L.importieren({"v": 9}, {}, {}, [], "x")[0] is None


def test_tag_flags_besondere_tage():
    # pv, bat, net, exp, chg, gen, imp, ...
    assert L.tag_flags([10, 2, 0, 3, 0, 0, 0, 0, 0, 0, 0])["hundert"] is True
    assert L.tag_flags([10, 2, 1.5, 3, 0, 0, 1.5, 0, 0, 0, 0])["hundert"] is False
    assert L.tag_flags([5, 0, 4.0, 4.05, 0, 0, 4.0, 0, 0, 0, 0])["nullsumme"] is True
    assert L.tag_flags([5, 0, 4.0, 6.0, 0, 0, 4.0, 0, 0, 0, 0])["nullsumme"] is False
    assert L.tag_flags([1]) == {}


def test_geheimkatalog():
    G = _load("erfolge_geheim")
    ids = [g["id"] for g in G.GEHEIM]
    assert len(ids) == 36 and len(set(ids)) == 36 and not set(ids) & {e["id"] for e in K.ERFOLGE}
    assert sum(1 for g in G.GEHEIM if g["messbar"]) == 26
    # Geheime zählen wie normale ohne Messgröße: Punkte nur für Gefundenes
    alle = K.ERFOLGE + [{"id": g["id"], "tier": g["tier"], "stufen": None, "metrik": None} for g in G.GEHEIM]
    stand = {"retro": {"s": 1, "sp": 1, "am": "2026-12-11"}}
    assert L.punkte(stand, 0, 0, alle) == L.PUNKTE[next(g["tier"] for g in G.GEHEIM if g["id"] == "retro")]


def _tag_zeile(gen, bat_laden=0.0, autark=True):
    # pv, bat, net, exp, chg, gen, imp
    return [gen * 0.5, 0.0, 0.0 if autark else gen, gen * 0.4, bat_laden, gen, 0.0 if autark else gen, 0, 0, 0, 0]


def test_verlauf_metriken():
    from datetime import date, timedelta
    tage = {}
    d0 = date(2026, 6, 1)
    for i in range(30):   # Juni: Ertrag steigt bis 21.6., danach sinkt er
        d = d0 + timedelta(days=i)
        gen = 20 + min(i, 20) - max(0, i - 20)
        tage[d.isoformat()] = _tag_zeile(gen, 2.0)
    r = L.verlauf_metriken(tage, "2026-06-01", "2026-07-15")
    assert r["rekord_tage"] == 20                      # jeder Tag mit mehr Ertrag als der bisher beste, der erste legt nur die Marke fest
    assert r["sonnenwochen"] == 4 and r["speicher_tage"] == 30
    assert r["s_sonnenwende"] == 1.0 and r["s_fruehling"] == 1.0
    assert r["eigen_monate"] == 1.0                    # Juni abgeschlossen, 60 % Eigenverbrauch
    assert L.verlauf_metriken(tage, "2026-06-01", "2026-06-20")["s_sonnenwende"] == 0.0   # vor dem Ende des Zeitfensters noch nicht


def test_wintersonne_und_neujahr():
    tage = {}
    for j, gen in ((2025, 1.0), (2026, 1.5)):
        for t in range(1, 32):
            tage[f"{j}-01-{t:02d}"] = _tag_zeile(gen)
    r = L.verlauf_metriken(tage, "2025-12-01", "2026-02-02")
    assert r["s_wintersonne"] == 1.0 and r["s_neujahr"] == 1.0
    assert L.verlauf_metriken(tage, "2026-01-15", "2026-02-02")["s_wintersonne"] == 0.0   # Start lag nach dem 1. Januar


def test_neue_messungen_im_katalog():
    n = sum(1 for e in K.ERFOLGE if e["metrik"])
    assert n == 35   # W6: „Wartungs-Held“
    for e in K.ERFOLGE:
        if e["metrik"]:
            assert len(e["schwellen"]) == (4 if e["stufen"] else 1)
