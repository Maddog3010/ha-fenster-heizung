"""Rätselkette R1 (Lounge 2.0, L5): reine Logik – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_raetsel.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("fh_raetsel", ROOT / "custom_components" / "fenster_heizung" / "kern" / "raetsel_logic.py")
R = importlib.util.module_from_spec(spec)
sys.modules["fh_raetsel"] = R
spec.loader.exec_module(R)

H = 3600.0
T0 = 1_800_000_000.0


def test_nacht_und_mond():
    assert R.ist_nacht(22) and R.ist_nacht(0) and R.ist_nacht(4) and not R.ist_nacht(5) and not R.ist_nacht(21)
    assert R.tiefe_nacht(0) and R.tiefe_nacht(4) and not R.tiefe_nacht(22) and not R.tiefe_nacht(5)
    p = R.mondphase(date(2026, 12, 9))  # Neumond 9.12.2026
    assert p < 0.06 or p > 0.94
    assert abs(R.mondphase(date(2026, 12, 24)) - 0.5) < 0.06  # Vollmond 24.12.2026
    q = R.mondphase(date(2025, 12, 20))  # Neumond 20.12.2025
    assert q < 0.04 or q > 0.96
    assert R.mond_zunehmend(0.25) and not R.mond_zunehmend(0.75) and not R.mond_zunehmend(0.01)


def test_ziffern_stabil_und_je_haus_anders():
    a, b = R.ziffern(1, "a"), R.ziffern(1, "b")
    assert a == R.ziffern(1, "a") and len(a) == 3 and a.isdigit() and a != R.ziffern(2, "a") or a != b
    assert 1 <= R.spitzen(5) <= 9 and R.spitzen(5) == R.spitzen(5)
    assert len(R.ziffern(7, "x", 6)) == 6


def test_sperren():
    assert [R.sperre_nach(n) for n in (1, 2, 3, 9)] == [60, 3600, 86400, 86400]


def test_ganze_kette():
    z = R.neu()
    A, B, K = R.ziffern(1, "a"), R.ziffern(1, "b"), R.spitzen(1)
    assert R.mond(z, T0, 12) == {"ok": False, "code": "nicht_jetzt"} and z["teil"] == 0  # tagsüber nichts
    r = R.mond(z, T0, 23)
    assert r["ok"] and r["neu"] == ["der_erste_hinweis"] and z["teil"] == 1
    assert R.tick(z, T0 + 2 * H, 1, True) == []  # noch keine Nacht vorbei
    assert R.tick(z, T0 + 7 * H, 6, False) == ["a"] and z["a_am"]  # Spur A am Morgen
    assert R.tick(z, T0 + 20 * H, 23, False) == []  # B nur bei zunehmendem Mond
    assert R.tick(z, T0 + 44 * H, 23, True) == ["b"]
    assert R.siegel(z, T0 + 8 * H, "2026-12-12", "000" if A != "000" else "111", A)["code"] == "falsch"
    assert R.siegel(z, T0 + 8 * H + 30, "2026-12-12", A, A)["code"] == "sperre"  # nach Fehlversuch 1 Minute Pause
    assert R.siegel(z, T0 + 9 * H, "2026-12-12", A, A)["code"] == "versiegelt" and z["teil"] == 3
    assert not R.siegel_offen(z, "2026-12-12") and R.siegel_offen(z, "2026-12-13")
    assert R.schluessel(z, T0 + 30 * H, "2026-12-12", str(K), K)["code"] == "nicht_jetzt"  # erst am Tag danach
    pub = R.oeffentlich(z, T0 + 30 * H, "2026-12-13", 3, K)
    assert pub["spitzen"] == K and pub["offen"] and "a" not in pub
    assert R.oeffentlich(z, T0 + 30 * H, "2026-12-13", 12, K)["spitzen"] is None  # Zahl nur zwischen 0 und 5 Uhr
    assert R.schluessel(z, T0 + 31 * H, "2026-12-13", "0" if K != 0 else "1", K)["code"] == "falsch"
    z["sperre"] = 0
    assert R.schluessel(z, T0 + 31 * H, "2026-12-13", str(K), K)["code"] == "offen" and z["teil"] == 4
    assert R.code(z, T0 + 32 * H, A + "000", A, B)["code"] == "falsch" or A + "000" == A + B
    z["sperre"] = 0
    r = R.code(z, T0 + 33 * H, A + B, A, B)
    assert r["code"] == "geloest" and r["ohne_hinweis"] and r["neu"] == ["nachtwache", "zwei_wege"] and z["fertig"]


def test_hinweis_nach_24h_nimmt_zwei_wege():
    z = R.neu()
    A, B = "123", "456"
    z.update(teil=4, schluessel=True, key_ts=T0)
    assert R.hinweis(z, T0 + 3 * H, B)["code"] == "spaeter"
    h = R.hinweis(z, T0 + 25 * H, B)
    assert h["code"] == "hinweis" and h["b"] == B
    r = R.code(z, T0 + 26 * H, A + B, A, B)
    assert r["code"] == "geloest" and not r["ohne_hinweis"] and r["neu"] == ["nachtwache"]


def test_stand_bereinigen():
    z = R.sauber({"teil": 99, "t1": "x", "schluessel": 1, "fehl": -4, "unbekannt": 5, "siegel_tag": "2026-12-12"})
    assert z["teil"] == 5 and z["t1"] == 0.0 and z["schluessel"] is False and z["fehl"] == 0 and z["siegel_tag"] == "2026-12-12" and "unbekannt" not in z
    assert R.sauber("kaputt") == R.neu() and R.oeffentlich(R.neu(), T0, "2026-12-12", 3, 5) is None


def test_karte_schritte_zeiten_ohne_ziffern():
    """n69: Die Karte bekommt Stand und Zeiten, aber nie Ziffern oder Lösungen."""
    z = R.neu()
    assert R.oeffentlich(z, T0, "2026-12-12", 23, 4) is None  # vor dem Mond keine Karte
    R.mond(z, T0, 23)
    pub = R.oeffentlich(z, T0 + 2 * H, "2026-12-12", 1, 4, 3)
    assert pub["teile"] == 1 and pub["von"] == 6
    assert pub["schritte"] == {"1": "done", "2a": "wait", "2b": "wait", "3": "lock", "4": "lock", "5": "lock", "6": "lock"}
    assert pub["zeiten"]["a_in"] == 4 * 3600 and pub["zeiten"]["b_tage"] == 3 and pub["zeiten"]["sperre"] == 0
    assert not ({"a", "b", "ziffern", "loesung", "code_ist"} & set(pub)) and not ({"a", "b"} & set(pub["zeiten"]))
    R.tick(z, T0 + 7 * H, 6, False)
    pub = R.oeffentlich(z, T0 + 7 * H, "2026-12-12", 6, 4, 3)
    assert pub["teile"] == 2 and pub["schritte"]["2a"] == "done" and pub["schritte"]["3"] == "now" and pub["zeiten"]["a_in"] is None
    A, B, K = R.ziffern(1, "a"), R.ziffern(1, "b"), R.spitzen(1)
    R.tick(z, T0 + 44 * H, 23, True)
    assert R.oeffentlich(z, T0 + 44 * H, "2026-12-13", 23, K, 0)["zeiten"]["b_tage"] is None  # Spur B ist geschrieben
    R.siegel(z, T0 + 9 * H, "2026-12-12", A, A)
    pub = R.oeffentlich(z, T0 + 10 * H, "2026-12-12", 12, K, 0)
    assert pub["schritte"]["3"] == "done" and pub["schritte"]["4"] == "wait" and pub["teile"] == 3
    pub = R.oeffentlich(z, T0 + 30 * H, "2026-12-13", 3, K, 0)
    assert pub["schritte"]["4"] == "now"
    R.schluessel(z, T0 + 31 * H, "2026-12-13", str(K), K)
    assert R.oeffentlich(z, T0 + 31 * H, "2026-12-13", 3, K)["schritte"]["5"] == "now"
    R.code(z, T0 + 32 * H, A + B, A, B)
    pub = R.oeffentlich(z, T0 + 32 * H, "2026-12-13", 3, K)
    assert pub["teile"] == 6 and all(v == "done" for v in pub["schritte"].values())


def test_tage_bis_zunehmend():
    assert R.tage_bis_zunehmend(date(2026, 12, 12)) == 0  # zunehmend nach Neumond 9.12.
    tag = date(2026, 12, 25)  # nach Vollmond 24.12. nimmt der Mond ab
    n = R.tage_bis_zunehmend(tag)
    assert 1 <= n <= 20 and R.mond_zunehmend(R.mondphase(date.fromordinal(tag.toordinal() + n)))


def test_mond_info_fuer_wetter():
    """n70: Wetter › Mond zeigt Spur B nur nachts bei zunehmendem Mond, 6 Stunden nach dem Mond-Antippen."""
    z = R.neu()
    assert R.mond_info(z, T0, 23, 0.25, 1) is None  # Nachtwache nicht gestartet: nichts zu sehen
    R.mond(z, T0, 23)
    B = R.ziffern(1, "b")
    i = R.mond_info(z, T0 + 2 * H, 1, 0.25, 1, 3)
    assert i["lesbar"] is False and i["b"] is None and i["b_tage"] == 3  # zu früh
    i = R.mond_info(z, T0 + 8 * H, 12, 0.25, 1)
    assert i["lesbar"] is False and i["b"] is None  # tagsüber
    i = R.mond_info(z, T0 + 20 * H, 23, 0.75, 1)
    assert i["lesbar"] is False and i["b"] is None and not i["zunehmend"]  # Mond nimmt ab
    i = R.mond_info(z, T0 + 20 * H, 23, 0.25, 1)
    assert i["lesbar"] is True and i["b"] == B and i["zunehmend"] and i["name"] == "Erstes Viertel"
    assert set(i) == {"name", "phase", "zunehmend", "vollmond_in", "lesbar", "b", "b_tage", "fertig"}  # Spur A und Lösung kommen nie mit
    assert R.mond_name(0.0) == "Neumond" and R.mond_name(0.5) == "Vollmond" and R.mond_name(0.6) == "Abnehmender Mond" and R.mond_name(0.99) == "Neumond"
    assert R.tage_bis_vollmond(0.5) == 0 and 14 <= R.tage_bis_vollmond(0.0) <= 15
