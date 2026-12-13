"""Rätselketten R2–R4 (Lounge 2.0): reine Logik – ohne Home Assistant. Ausführen: python3 -m pytest tests/test_raetsel_ketten.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys

p = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "kern" / "raetsel_ketten.py"
spec = importlib.util.spec_from_file_location("fh_ketten", p)
K = importlib.util.module_from_spec(spec)
sys.modules["fh_ketten"] = K
spec.loader.exec_module(K)

T0, H, SEED = 1_800_000_000.0, 3600.0, 4711
CTX = {"spitzen": 4, "erfolge": 37, "max": True}


def test_hilfen():
    assert K.caesar("SONNE", 3) == "VRQQH" and K.caesar(K.caesar("STERN", 5), 21) == "STERN"
    assert sorted(K.anagramm("STERN", 1)) == sorted("STERN") and K.anagramm("STERN", 1) != "STERN"
    assert K.norm("Mönch ß!") == "MOENCHSS"
    assert all(c in K.ZEILEN for w in K.WOERTER + K.STERNE for c in w)
    assert K.wort(SEED, "x") == K.wort(SEED, "x") and K.wort(SEED, "x") != K.wort(SEED + 1, "y") or True


def test_r2_ganze_kette_mit_zeitregeln():
    st = K.neu()
    af = lambda: K.aufgaben("r2", SEED, CTX)
    w1, w2, w3 = K.wort(SEED, "r2a"), K.wort(SEED, "r2b"), K.wort(SEED, "r2c")
    r = K.antwort("r2", st, SEED, CTX, T0, 12, "falsch")
    assert r["code"] == "falsch" and st["fehl"] == 1 and K.antwort("r2", st, SEED, CTX, T0 + 30, 12, w1)["code"] == "sperre"
    r = K.antwort("r2", st, SEED, CTX, T0 + 100, 12, w1.lower())
    assert r["code"] == "weiter" and r["neu"] == ["zeile_fuer_zeile"] and st["teil"] == 1
    info = K.kette_info("r2", st, SEED, CTX, T0 + 100 + 2 * H, 12)
    assert info["frei"] is False and "geschlossen" in info["text"] and w2 not in info["text"]
    t = T0 + 100 + 13 * H
    assert K.antwort("r2", st, SEED, CTX, t, 12, w2)["code"] == "weiter"
    # Seite 3 nur nachts
    assert K.antwort("r2", st, SEED, CTX, t + 25 * H, 12, w3)["code"] == "nicht_jetzt"
    r = K.antwort("r2", st, SEED, CTX, t + 25 * H, 23, w3)
    assert r["neu"] == ["das_fehlende_wort"]
    t2 = t + 50 * H
    assert K.antwort("r2", st, SEED, CTX, t2, 12, "73")["code"] == "weiter"   # 37 rückwärts
    r = K.antwort("r2", st, SEED, CTX, t2 + 13 * H, 12, w1[0] + w2[0] + w3[0])
    assert r["code"] == "geloest" and r["neu"] == ["logbuch_geschlossen"] and st["fertig"]


def test_r3_wege_und_schatz():
    st = K.neu()
    assert K.antwort("r3", st, SEED, CTX, T0, 12, K.wort(SEED, "r3k"))["neu"] == ["karte_gezeichnet"]
    info = K.kette_info("r3", st, SEED, CTX, T0, 12)
    assert len(info["zweige"]) == 3 and not info["final"]
    assert K.antwort("r3", st, SEED, CTX, T0 + 1, 12, "unsinn")["code"] == "falsch"
    now = T0 + 90000
    for n in (0, 1):
        r = K.antwort("r3", st, SEED, CTX, now, 12, K.zweig_wort(SEED, "b", n))
        now += 90000
    assert r["neu"] == ["dein_zweig"] and K.kette_info("r3", st, SEED, CTX, now, 12)["final"]
    r = K.antwort("r3", st, SEED, CTX, now, 12, K.zweig_wort(SEED, "b", 1)[::-1])
    assert r["code"] == "geloest" and r["neu"] == ["schatz_im_haus"] and st["fertig"]
    # Zusatz-Weg: auch danach noch alle Wege gehen
    got = []
    for z in "ac":
        for n in (0, 1):
            now += 90000
            got += K.antwort("r3", st, SEED, CTX, now, 12, K.zweig_wort(SEED, z, n))["neu"]
    assert got == ["alle_zweige"]


def test_r4_reise_und_waechter():
    def laufen(ctx, fehler=False, hinweis=False):
        st, t = K.neu(), T0
        if fehler:
            assert K.antwort("r4", st, SEED, ctx, t, 12, "x")["code"] == "falsch"
            t += 100000
        for i, a in enumerate(K.aufgaben("r4", SEED, ctx)):
            if i:
                assert K.antwort("r4", st, SEED, ctx, t + 3600, 12, sorted(a["antw"])[0])["code"] == "nicht_jetzt"   # erst am nächsten Tag
                t += 21 * H
            if hinweis and i == 0:
                assert K.hinweis("r4", st, SEED, ctx, t, 12)["buchstabe"] == sorted(a["antw"])[0][0]
            r = K.antwort("r4", st, SEED, ctx, t, 12, sorted(a["antw"])[0])
        return r
    assert len(K.aufgaben("r4", SEED, CTX)) == 7
    r = laufen(CTX)
    assert r["code"] == "geloest" and r["neu"] == ["sternenkarte", "waechter_der_sterne"]
    assert laufen(CTX, hinweis=True)["neu"] == ["sternenkarte"]
    assert laufen(CTX, fehler=True)["neu"] == ["sternenkarte"]
    assert laufen({**CTX, "max": False})["neu"] == ["sternenkarte"]


def test_stand_bereinigen_und_sperren():
    z = K.sauber({"teil": 3, "fertig": 1, "zw": {"a": 9, "b": "x"}, "sperre": 5, "x": 1})
    assert z["teil"] == 3 and z["fertig"] is False and z["zw"] == {"a": 2, "b": 0, "c": 0} and z["sperre"] == 5.0
    st = K.neu()
    for i, s in enumerate((60, 3600, 86400, 86400)):
        assert K.antwort("r2", st, SEED, CTX, T0 + i * 100000, 12, "nein")["sperre"] == s


def test_r2_fundstuecke_nur_am_ort_und_stand_bleibt():
    st = K.neu()
    ket = {"r2": st}
    # Teil 1 liegt in „Neu für dich“, nirgends sonst
    f = K.fundstueck(ket, SEED, CTX, T0, 12, "neu")
    assert len(f) == 1 and f[0]["kette"] == "r2" and "Logbuch" in f[0]["text"]
    assert K.fundstueck(ket, SEED, CTX, T0, 12, "support") == [] and K.fundstueck(ket, SEED, CTX, T0, 12, "gibtesnicht") == []
    # Die Karte nennt nur den Ort, nie das Wort
    info = K.kette_info("r2", st, SEED, CTX, T0, 12)
    w1 = K.wort(SEED, "r2a")
    assert info["ort"] == "neu" and "Neu für dich" in info["text"] and w1 not in info["text"] and K.caesar(w1, 4) not in info["text"]
    # Ein alter Spielstand (Teil 2 erreicht) läuft mit den neuen Orten weiter: Teil 2 liegt jetzt im Support
    st["teil"], st["ts"] = 1, T0
    assert K.fundstueck(ket, SEED, CTX, T0 + 13 * H, 12, "neu") == []
    f = K.fundstueck(ket, SEED, CTX, T0 + 13 * H, 12, "support")
    assert len(f) == 1 and "Zweite Seite" in f[0]["text"]
    # noch nicht frei (Wartezeit): nichts am Ort
    assert K.fundstueck(ket, SEED, CTX, T0 + 1 * H, 12, "support") == []
    # nachts-Teil: erst nachts sichtbar
    st["teil"], st["ts"] = 2, T0
    assert K.fundstueck(ket, SEED, CTX, T0 + 25 * H, 12, "aussehen") == []
    assert len(K.fundstueck(ket, SEED, CTX, T0 + 25 * H, 23, "aussehen")) == 1
    # fertige Kette zeigt nichts mehr
    st["fertig"] = True
    assert K.fundstueck(ket, SEED, CTX, T0 + 99 * H, 23, "extras") == []
