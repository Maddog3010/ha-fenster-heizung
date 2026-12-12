"""Rangliste der Erfolge (Zweig next): reine Logik – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_rangliste.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[1]
KERN = ROOT / "custom_components" / "fenster_heizung" / "kern"
pkg = types.ModuleType("fh_rg")
pkg.__path__ = [str(KERN)]
sys.modules["fh_rg"] = pkg


def _load(name):
    spec = importlib.util.spec_from_file_location(f"fh_rg.{name}", KERN / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[f"fh_rg.{name}"] = mod
    spec.loader.exec_module(mod)
    return mod


K = _load("erfolge_katalog")
G = _load("erfolge_geheim")
R = _load("rangliste_logic")
RID = "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41"


def _stand():
    staged = [e["id"] for e in K.ERFOLGE if e.get("stufen")][:3]
    single = [e["id"] for e in K.ERFOLGE if not e.get("stufen")][:2]
    st = {staged[0]: {"s": 2, "sp": 2}, staged[1]: {"s": 4, "sp": 4}, staged[2]: {"s": 3, "sp": 0}, single[0]: {"s": 1, "sp": 1}, single[1]: {"s": 1, "sp": 0}}
    for g in G.GEHEIM[:3]:
        st[g["id"]] = {"s": 1, "sp": 1}
    return st, staged, single


def test_kennung_und_name():
    assert R.ID_RE.match(R.neue_kennung()) and R.ID_RE.match(RID)
    assert R.neue_kennung() != R.neue_kennung()
    assert R.sauberer_name("  Sonnen   Fuchs ") == "Sonnen Fuchs"
    for bad in ("", "ab", "x" * 21, "_x_", "a\x00"*0 or "<>", None):
        assert R.sauberer_name(bad) == ""


def test_payload_zaehlt_nur_gutgeschriebenes_und_keine_Werte():
    st, staged, single = _stand()
    p = R.build_payload(RID, "Fuchs", "2.0.0", "2026-01-01", st, 100, 30, "sponsor")
    assert p["stufen"] == {staged[0]: 2, staged[1]: 4, single[0]: 1} or p["stufen"] == dict(sorted({staged[0]: 2, staged[1]: 4, single[0]: 1}.items()))
    assert staged[2] not in p["stufen"] and single[1] not in p["stufen"]      # wartet auf Verlängerung
    assert sum(p["geheim"].values()) == 3 and all(k in "bsgpx" for k in p["geheim"])
    assert set(p) == {"schema", "rid", "name", "version", "katalog", "start", "tier", "stufen", "geheim", "bonus", "challenge"}
    assert not any(isinstance(v, float) for v in p.values())


def test_grenzen_und_stufe():
    p = R.build_payload(RID, "x", "1", "2026-01-01", {}, 9999, 9999, "gold")
    assert p["bonus"] == 650 and p["challenge"] == R.CH_MAX and p["tier"] == "none"


def test_punkte_wie_in_der_lounge():
    st, staged, single = _stand()
    p = R.build_payload(RID, "Fuchs", "2.0.0", "2026-01-01", st, 100, 30, "max")
    erwartet = sum(K.STUFEN_PUNKTE[:2]) + sum(K.STUFEN_PUNKTE[:4]) + K.PUNKTE[next(e["tier"] for e in K.ERFOLGE if e["id"] == single[0])]
    erwartet += sum(K.PUNKTE[g["tier"]] for g in G.GEHEIM[:3]) + 130
    assert R.punkte_aus_payload(p) == erwartet


def test_antwort_pruefen():
    ok = {"ok": True, "v": 1, "teilnehmer": 7, "name_ok": True, "top": [{"platz": 1, "name": "A<b>", "rang": "Sonne", "punkte": 2000, "erfolge": 40, "seit": "2026-01", "me": True}],
          "me": {"name": "A", "platz": 1, "punkte": 2000, "rang": "Sonne", "erfolge": 40, "status": "ok", "wuerde_platz": None, "zum_naechsten": None}}
    v = R.clean_view(ok)
    assert v and v["top"][0]["name"] == "A b" and v["me"]["platz"] == 1 and v["teilnehmer"] == 7
    assert R.clean_view({"ok": False}) is None and R.clean_view("x") is None and R.clean_view({**ok, "v": 2}) is None
    bad = {**ok, "top": [{"platz": "1", "punkte": -5}] * 20}
    assert len(R.clean_view(bad)["top"]) == 10 and R.clean_view(bad)["top"][0]["punkte"] == 0


def test_faelligkeit():
    assert R.ist_faellig(100000, 0, 0)
    assert not R.ist_faellig(100000, 100000 - 3600, 0)
    assert not R.ist_faellig(100000, 0, 100000 - 60)
    assert R.ist_faellig(100000, 100000 - R.EVERY, 100000 - R.RETRY)


def _antwort(**extra):
    base = {"ok": True, "v": 1, "teilnehmer": 3, "name_ok": True,
            "top": [{"platz": 1, "name": "A", "rang": "Sonne", "punkte": 2000, "erfolge": 40, "seit": "2026-01", "me": False}],
            "me": {"name": "B", "platz": 2, "punkte": 1500, "rang": "Sonne", "erfolge": 30, "status": "ok", "wuerde_platz": None, "zum_naechsten": 501}}
    base.update(extra)
    return base


def test_antwort_monat_und_pfeil():
    v = R.clean_view(_antwort(me={**_antwort()["me"], "vor": 2},
                              monat={"seit": "2026-11-09", "tage": 28, "top": [{"platz": 1, "name": "C<x>", "rang": "Glut", "gewinn": 210, "neu": True, "me": False}], "me": {"platz": None, "gewinn": 0}}))
    assert v["me"]["vor"] == 2 and v["monat"]["da"] is True
    assert v["monat"]["top"][0] == {"platz": 1, "name": "C x", "rang": "Glut", "gewinn": 210, "neu": True, "me": False}
    assert v["monat"]["me"] == {"platz": None, "gewinn": 0}


def test_antwort_alter_worker_ohne_monat():
    """Worker vor Build 27: kein „monat“, kein „vor“ – die Karte zeigt nur die Gesamtwertung."""
    v = R.clean_view(_antwort())
    assert v["me"]["vor"] is None and v["monat"] == {"top": [], "me": {"platz": None, "gewinn": 0}, "da": False}
    assert R.clean_view(_antwort(monat="kaputt"))["monat"]["da"] is False


def test_antwort_unsinnige_werte():
    v = R.clean_view(_antwort(me={**_antwort()["me"], "vor": 10**9}, monat={"top": [{"platz": "1", "gewinn": -4}] * 30, "me": {"platz": True, "gewinn": "x"}}))
    assert v["me"]["vor"] is None and len(v["monat"]["top"]) == 10 and v["monat"]["top"][0]["gewinn"] == 0


def test_antwort_schluessel_zustand():
    base = {"ok": True, "v": 1, "teilnehmer": 0, "top": [], "me": {"name": "A", "platz": None, "punkte": 1, "rang": "Funke", "erfolge": 1, "status": "ohne_sponsor"}}
    v = R.clean_view({**base, "schluessel": {"state": "belegt", "bis": "2027-01-01", "warte_tage": 4}})
    assert v["schluessel"] == {"state": "belegt", "bis": "2027-01-01", "warte_tage": 4}
    assert R.clean_view(base)["schluessel"] == {"state": "", "bis": "", "warte_tage": 0}, "alter Worker: kein Zustand"
    v = R.clean_view({**base, "schluessel": {"state": "<b>x\n", "warte_tage": -3, "bis": 5}})
    assert "<" not in v["schluessel"]["state"] and v["schluessel"]["warte_tage"] == 0


def test_nachweis_wird_nur_gekuerzt_gezeigt():
    tok = "ghu_" + "a" * 36
    key = "FH1-" + "B" * 120 + "." + "C" * 86
    m = R.maskiert({"key": key, "gh": tok, "x": "geheim"})
    assert set(m) == {"key", "gh"} and tok not in m["gh"] and len(m["key"]) < 20 and "geheim" not in m.values()
    assert R.maskiert({"gh": "kurz"}) == {"gh": "…"}
