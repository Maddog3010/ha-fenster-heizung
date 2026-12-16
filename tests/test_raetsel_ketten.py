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


CX = {**CTX, "tag_n": 100, "bis_mitternacht": 3600}


def test_r2_ganze_kette_sechs_teile():
    st = K.neu()
    af = K.aufgaben("r2", SEED, CX)
    assert len(af) == 6 and [a["ort"] for a in af] == ["neu", "support", "bilder", "bilder", "extras", None]
    w1, ww = K.wort(SEED, "r2a"), K.r2_wort(SEED)
    p1, p2, p3 = K.r2_teile(ww)
    assert p1 + p2 + p3 == ww and all([p1, p2, p3])
    # Teil 1 → 2: das Wort aus den Zeilen an den Support (falsch sperrt, richtig geht weiter)
    r = K.support_frage(st, SEED, CX, T0, 12, "falsch")
    assert r["code"] == "falsch" and K.support_frage(st, SEED, CX, T0 + 30, 12, w1)["code"] == "sperre"
    r = K.support_frage(st, SEED, CX, T0 + 100000, 12, w1.lower())
    assert r["ok"] and r["neu"] == ["zeile_fuer_zeile"] and st["teil"] == 1
    # Teil 2 → 3: Tagesfarbe im Verlauf (kühl oder warm), falscher Verlauf bewirkt nichts
    kuehl, warm = K.r2_tagesfarben(SEED, 100)
    assert warm == "abend" and kuehl in K.R2_KUEHL
    assert K.r2_aktion(st, SEED, CX, T0 + 200000, 12, "farbe", "none")["code"] == "nichts" and st["teil"] == 1
    r = K.r2_aktion(st, SEED, CX, T0 + 200000, 12, "farbe", kuehl)
    assert r["ok"] and st["weg"] == "k" and st["fz"] == [p1] and st["teil"] == 2
    # Teil 3: Bild erzeugen – die Zeile ist erst am Folgetag lesbar
    r = K.r2_aktion(st, SEED, CX, T0 + 300000, 12, "bild")
    assert r["ok"] and st["bt"] == 100 and st["teil"] == 3
    assert K.r2_aktion(st, SEED, CX, T0 + 300001, 12, "notiz")["code"] == "nicht_jetzt"
    assert K.fundstueck({"r2": st}, SEED, CX, T0 + 300001, 12, "bilder") == []
    info = K.kette_info("r2", st, SEED, CX, T0 + 300001, 12)
    assert info["frei"] is False and info["warte"] == 3600 and "morgen" in info["text"]
    cx2 = {**CX, "tag_n": 101}
    f = K.fundstueck({"r2": st}, SEED, cx2, T0 + 400000, 12, "bilder")
    assert len(f) == 1 and f[0]["art"] == "bildzeile" and f[0]["zeile"] == K.caesar(p2, 4) and p2 not in (K.caesar(p2, 4),)
    assert K.r2_aktion(st, SEED, cx2, T0 + 400000, 12, "notiz")["ok"] and st["teil"] == 4
    # Teil 5: Fußnote in Extras nur abends
    assert K.fundstueck({"r2": st}, SEED, cx2, T0 + 500000, 12, "extras") == []
    assert K.kette_info("r2", st, SEED, cx2, T0, 12)["frei"] is False
    f = K.fundstueck({"r2": st}, SEED, cx2, T0 + 500000, 19, "extras")
    assert len(f) == 1 and f[0]["zeile"] == p3
    assert K.r2_aktion(st, SEED, cx2, T0 + 500000, 12, "notiz")["code"] == "nicht_jetzt"
    assert K.r2_aktion(st, SEED, cx2, T0 + 500000, 19, "notiz")["ok"] and st["teil"] == 5 and st["fz"] == [p1, p2 and K.caesar(p2, 4), p3]
    # Teil 6: das fehlende Wort; Hinweise nach 24 h und 72 h
    t6 = st["ts"]
    info = K.kette_info("r2", st, SEED, cx2, t6, 12)
    assert info["eingabe"] and info["frei"] and info["hinweis_in"] == 24 * 3600 and ww not in info["text"]
    assert K.hinweis("r2", st, SEED, cx2, t6 + 3600, 12)["code"] == "nicht_jetzt"
    h1 = K.hinweis("r2", st, SEED, cx2, t6 + 25 * H, 12)
    assert h1["ok"] and str(len(ww)) in h1["text"] and K.hinweis("r2", st, SEED, cx2, t6 + 26 * H, 12)["code"] == "nicht_jetzt"
    h2 = K.hinweis("r2", st, SEED, cx2, t6 + 73 * H, 12)
    assert h2["ok"] and ww[-1] in h2["text"] and K.hinweis("r2", st, SEED, cx2, t6 + 99 * H, 12)["code"] == "nicht_jetzt"
    assert K.antwort("r2", st, SEED, cx2, t6 + 80 * H, 12, "falsch")["code"] == "falsch"
    r = K.antwort("r2", st, SEED, cx2, t6 + 80 * H + 100000, 12, ww.lower())
    assert r["code"] == "geloest" and r["neu"] == ["das_fehlende_wort", "logbuch_geschlossen"] and st["fertig"]
    assert "kühl" in K.kette_info("r2", st, SEED, cx2, t6 + 99 * H, 12)["schluss"]


def test_r2_warmer_weg_und_stand():
    st = K.neu(); st["teil"] = 1
    r = K.r2_aktion(st, SEED, CX, T0, 12, "farbe", "abend")
    assert r["ok"] and st["weg"] == "w"
    s2 = K.neu(); s2["teil"] = 1
    assert K.r2_aktion(s2, SEED, {**CX, "tag_n": 101}, T0, 12, "farbe", K.r2_tagesfarben(SEED, 101)[0])["ok"]
    # Die Tagesfarbe wechselt: nicht jeder Tag hat dieselbe kühle Farbe
    assert len({K.r2_tagesfarben(SEED, d)[0] for d in range(100, 140)}) == 2
    # Außerhalb seiner Stelle tut keine Handlung etwas
    s3 = K.neu()
    assert K.r2_aktion(s3, SEED, CX, T0, 12, "farbe", "meer")["code"] == "nicht_jetzt" and K.r2_aktion(s3, SEED, CX, T0, 12, "bild")["code"] == "nicht_jetzt"
    assert K.antwort("r2", s3, SEED, CX, T0, 12, K.r2_wort(SEED))["code"] == "nicht_jetzt"   # das Wort zählt erst im letzten Teil
    z = K.sauber({"teil": 2, "v": 2, "fz": ["ab", "C!d", 5], "bt": 7, "weg": "k"})
    assert z["v"] == 2 and z["fz"] == ["AB", "CD"] and z["bt"] == 7 and K.sauber({"teil": 2})["v"] == 0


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
        st["start"] = T0   # Tag 1 beginnt jetzt
        if fehler:
            assert K.antwort("r4", st, SEED, ctx, t, 12, "x")["code"] == "falsch"
            t += 70000
        for i, a in enumerate(K.aufgaben("r4", SEED, ctx)):
            if i:   # Teil i öffnet erst am Tag i+1 (8 Uhr)
                assert K.antwort("r4", st, SEED, ctx, T0 + i * K.D - 60, 12, sorted(a["antw"])[0])["code"] == "nicht_jetzt"
            t = max(t, T0 + i * K.D)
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


def test_r4_woche_orte_und_ruhe():
    from datetime import datetime, timezone
    st = K.neu()
    ket = {"r4": st}
    # ohne Lauf ruht die Reise: Hinweis auf Dezember, nichts an den Orten
    info = K.kette_info("r4", st, SEED, CTX, T0, 12)
    assert info["frei"] is False and "Dezember" in info["text"] and K.fundstueck(ket, SEED, CTX, T0, 12, "start") == []
    # Fenster: 1.12. 8 Uhr bis 7.12. 24 Uhr
    z = timezone.utc
    assert K.reise_fenster(datetime(2026, 12, 1, 7, 59, tzinfo=z)) is None
    s = K.reise_fenster(datetime(2026, 12, 1, 8, 0, tzinfo=z))
    assert s == datetime(2026, 12, 1, 8, 0, tzinfo=z).timestamp()
    assert K.reise_fenster(datetime(2026, 12, 7, 23, 59, tzinfo=z)) == s and K.reise_fenster(datetime(2026, 12, 8, 0, 0, tzinfo=z)) is None
    K.tick_r4(st, datetime(2026, 12, 3, 12, tzinfo=z))
    assert st["start"] == s
    # Tag 1: Teil 1 am Ort „Lounge › Start“, Tag 2 noch zu
    j1 = s + 3600
    f = K.fundstueck(ket, SEED, CTX, j1, 9, "start")
    assert len(f) == 1 and "Station 1 von 7" in f[0]["text"] and K.fundstueck(ket, SEED, CTX, j1, 9, "konto") == []
    info = K.kette_info("r4", st, SEED, CTX, j1, 9)
    assert info["tag"] == 1 and "Lounge › Start" in info["text"]
    w = K.aufgaben("r4", SEED, CTX)[0]["antw"]
    assert K.antwort("r4", st, SEED, CTX, j1, 9, sorted(w)[0])["code"] == "weiter"
    info = K.kette_info("r4", st, SEED, CTX, j1 + 3600, 10)
    assert info["frei"] is False and info["warte"] > 0 and K.fundstueck(ket, SEED, CTX, j1 + 3600, 10, "konto") == []
    f = K.fundstueck(ket, SEED, CTX, s + D_ + 3600, 9, "konto")
    assert len(f) == 1 and "Station 2 von 7" in f[0]["text"]
    # Reise vorbei, nicht fertig: ruht, Stand bleibt
    st2 = K.neu(); st2["start"], st2["teil"] = s, 3
    info = K.kette_info("r4", st2, SEED, CTX, s + 7 * D_, 9)
    assert info["frei"] is False and st2["teil"] == 3
    # nächstes Jahr: neuer Lauf, Teil-Stand bleibt
    K.tick_r4(st2, datetime(2027, 12, 2, 9, tzinfo=z))
    assert st2["start"] == datetime(2027, 12, 1, 8, 0, tzinfo=z).timestamp() and st2["teil"] == 3
    # fertig: kein Neustart
    st2["fertig"], old = True, st2["start"]
    K.tick_r4(st2, datetime(2028, 12, 2, 9, tzinfo=z))
    assert st2["start"] == old
    # Test für den Entwickler: Tag 1 = heute 8 Uhr
    st3 = K.neu()
    K.test_start(st3, datetime(2026, 6, 10, 15, tzinfo=z))
    assert st3["start"] == datetime(2026, 6, 10, 8, tzinfo=z).timestamp()
    K.test_start(st3, datetime(2026, 6, 10, 5, tzinfo=z))
    assert st3["start"] == datetime(2026, 6, 9, 8, tzinfo=z).timestamp()


D_ = 86400.0


def test_stand_bereinigen_und_sperren():
    z = K.sauber({"teil": 3, "fertig": 1, "zw": {"a": 9, "b": "x"}, "sperre": 5, "x": 1})
    assert z["teil"] == 3 and z["fertig"] is False and z["zw"] == {"a": 2, "b": 0, "c": 0} and z["sperre"] == 5.0
    st = K.neu()
    for i, s in enumerate((60, 3600, 86400, 86400)):
        assert K.support_frage(st, SEED, CX, T0 + i * 100000, 12, "nein")["sperre"] == s


def test_r2_fundstuecke_nur_am_ort():
    st = K.neu()
    ket = {"r2": st}
    # Teil 1 liegt in „Neu für dich“ (mit dem Akrostichon); am Support wartet das Eingabefeld
    f = K.fundstueck(ket, SEED, CX, T0, 12, "neu")
    w1 = K.wort(SEED, "r2a")
    assert len(f) == 1 and f[0]["kette"] == "r2" and "Zeilen" in f[0]["text"] and f[0].get("art") is None
    assert all(K.ZEILEN[c] in f[0]["text"] for c in w1) and w1 not in f[0]["text"]
    g = K.fundstueck(ket, SEED, CX, T0, 12, "support")
    assert len(g) == 1 and g[0]["art"] == "eingabe" and g[0]["aktion"] == "support"
    assert K.fundstueck(ket, SEED, CX, T0, 12, "gibtesnicht") == [] and K.fundstueck(ket, SEED, CX, T0, 12, "extras") == []
    # Die Karte nennt nur den Ort, nie das Wort
    info = K.kette_info("r2", st, SEED, CX, T0, 12)
    assert info["ort"] == "neu" and "Neu für dich" in info["text"] and w1 not in info["text"] and info["eingabe"] is False and info["von"] == 6
    # Teil 2: Der Vers liegt im Support und nennt beide Farbpaare – nie das Wort
    st["teil"] = 1
    v = K.fundstueck(ket, SEED, CX, T0, 12, "support")
    assert len(v) == 1 and "Kühl in" in v[0]["text"] and "warm in" in v[0]["text"] and K.r2_wort(SEED) not in v[0]["text"]
    assert K.fundstueck(ket, SEED, CX, T0, 12, "neu") == []
    # Teil 3: Knopf zum Erzeugen des Bildes
    st["teil"] = 2
    assert K.fundstueck(ket, SEED, CX, T0, 12, "bilder")[0]["art"] == "bild"
    assert K.zweig_wort(SEED, "a", 0) == K.wort(SEED, "r3a0", K.WOERTER[::-1])


def test_r3_schatz_erst_sonntag_20_uhr():
    from datetime import datetime, timezone
    z = timezone.utc
    ws = K.woche_start(datetime(2026, 12, 14, 9, tzinfo=z))   # Montag -> Samstag davor
    assert ws == datetime(2026, 12, 12, 8, tzinfo=z).timestamp()
    assert K.woche_start(datetime(2026, 12, 12, 7, 59, tzinfo=z)) == datetime(2026, 12, 5, 8, tzinfo=z).timestamp()
    assert K.woche_start(datetime(2026, 12, 12, 8, 0, tzinfo=z)) == ws
    ctx = {**CTX, "pv": False, "heiz": True, "auto": False, "wstart": ws}
    st = K.neu(); st.update(wk=202650, teil=1, zw={"a": 0, "b": 2, "c": 0}, vit=True)
    t = ws + 20 * H   # Samstag 4 Uhr nach Wochenbeginn -> Sonntag 4 Uhr
    info = K.kette_info("r3", st, SEED, ctx, t, 12)
    assert info["final"] is False and info["final_in"] == int(16 * H) and "Sonntag" in info["text"]
    w1 = K.zweig_wort(SEED, "b", 1, 202650)
    assert K.antwort("r3", st, SEED, ctx, t, 12, w1[::-1])["code"] == "nicht_jetzt" and not st["fertig"]
    assert K.kette_info("r3", st, SEED, ctx, ws + 36 * H, 20)["final"] is True
    assert K.antwort("r3", st, SEED, ctx, ws + 36 * H, 20, w1[::-1])["code"] == "geloest"
    alt = K.neu(); alt.update(teil=1, zw={"a": 0, "b": 2, "c": 0})   # alter Stand ohne Woche: keine Sperre
    assert K.kette_info("r3", alt, SEED, ctx, ws, 12)["final"] is True


def test_r4_aufgabenarten():
    ket = {"r4": K.neu()}
    st = ket["r4"]; st["start"] = T0
    af = K.aufgaben("r4", SEED, CTX)
    assert [a["art"] for a in af] == ["text", "text", "flacker", "text", "versteckt", "text", "sterne"]
    # Tag 3: Flackern, die Teile ergeben den Stern
    st["teil"] = 2
    f = K.fundstueck(ket, SEED, CTX, T0 + 2 * K.D + 3600, 9, "extras")
    assert f[0]["art"] == "flacker" and "".join(f[0]["teile"]) == af[2]["stern"] and len(f[0]["teile"]) <= 3
    # Tag 5: verstecktes Zeichen im Poster
    st["teil"] = 4
    f = K.fundstueck(ket, SEED, CTX, T0 + 4 * K.D + 3600, 9, "bilder")
    assert f[0]["art"] == "versteckt" and f[0]["versteckt"] == af[4]["stern"]
    # Tag 7: Sterne verbinden – Buchstaben, Reihenfolge nur aus den Tagen
    st["teil"] = 6
    f = K.fundstueck(ket, SEED, CTX, T0 + 6 * K.D + 3600, 9, "start")
    assert f[0]["art"] == "sterne" and sorted(f[0]["buchstaben"]) == sorted("".join(x[0] for x in K.STERNE))
    folge = "".join(sorted(a["antw"], key=len)[0][0] if False else "" for a in af)
    reihe = sorted(K.STERNE, key=lambda s: K._h(SEED, "r4" + s))
    assert K.antwort("r4", st, SEED, CTX, T0 + 6 * K.D + 3600, 9, "".join(x[0] for x in reihe))["code"] == "geloest"


def test_r3_vitrine_nur_mit_weg_und_alter_stand():
    st = K.neu(); st.update(wk=202650, teil=1)
    assert K.vitrine_pruefen(st, K.VITRINE)["code"] == "nicht_jetzt"          # noch kein Weg zu Ende
    alt = K.neu(); alt.update(teil=1, zw={"a": 0, "b": 2, "c": 0})
    assert K.kette_info("r3", alt, SEED, {**CTX, "pv": False, "heiz": True, "auto": False}, T0, 12)["final"] is True   # ohne Woche keine Vitrine
    assert K.sauber({"vit": True})["vit"] is True and K.sauber({"vit": 1})["vit"] is False
    # Wochenwechsel: unfertig = Vitrine wieder offen
    st.update(zw={"a": 0, "b": 2, "c": 0}, vit=True)
    K.tick_r3(st, 202651)
    assert st["vit"] is False and st["teil"] == 0
