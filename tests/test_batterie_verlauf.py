"""Modul 13: Verlauf und Ersparnis (reine Logik)."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

_s = importlib.util.spec_from_file_location("fh_batterie_verlauf", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_verlauf.py")
V = importlib.util.module_from_spec(_s)
_s.loader.exec_module(V)


def stunde(v, tag, w, preis, verg=8.0, t0=1_000_000.0):
    v.zaehlen(t0, tag, w, preis, verg, 50)
    for i in range(1, 121):
        v.zaehlen(t0 + i * 30, tag, w, preis, verg, 50)
    return t0 + 3600


@pytest.mark.parametrize(("ein", "soll"), [
    ((800, 0, 1200, 0), (0, 800, 0)),          # lädt, Haus bezieht: aus dem Netz
    ((800, 0, 300, 0), (500, 300, 0)),         # nur der Bezug kann aus dem Netz kommen
    ((800, 0, -400, 0), (800, 0, 0)),          # es wird noch eingespeist: alles Sonne
    ((600, 0, 1000, 600), (600, 0, 0)),        # Module am Speicher laden ihn, das Haus bezieht daneben
    ((0, 500, 20, 0), (0, 0, 500)), ((0, 500, -200, 0), (0, 0, 300)), ((0, 500, None, 0), (0, 0, 500)), ((300, 500, 50, 0), (0, 0, 200)), ((0, 0, 100, 0), (0, 0, 0))])
def test_aufteilen(ein, soll):
    assert V.aufteilen(*ein) == soll


def test_ersparnis_mit_dem_preis_im_moment():
    v = V.Verlauf()
    t = stunde(v, "2026-12-24", (0, 1000, 0), 20.0)            # 1 kWh aus dem Netz zu 20 ct
    t = stunde(v, "2026-12-24", (1000, 0, 0), 30.0, t0=t)      # 1 kWh Sonne, 8 ct Vergütung entgangen
    stunde(v, "2026-12-24", (0, 0, 1600), 40.0, t0=t)          # 1,6 kWh geliefert zu 40 ct
    s = v.summe(list(v.tage.values()), 5.76)
    assert s["netz"] == pytest.approx(1, abs=.01) and s["sonne"] == pytest.approx(1, abs=.01) and s["raus"] == pytest.approx(1.6, abs=.02)
    assert s["eur"] == pytest.approx((1.6 * 40 - 20 - 8) / 100, abs=.01) and s["netz_ct"] == 20 and s["raus_ct"] == 40 and s["wirk"] is None


def test_luecken_zaehlen_nicht_und_neustart():
    v = V.Verlauf()
    v.zaehlen(1000, "2026-12-24", (0, 0, 1000), 30, 8, 50)
    v.zaehlen(1000 + 7200, "2026-12-24", (0, 0, 1000), 30, 8, None)
    assert v.tage == {}
    stunde(v, "2026-12-24", (0, 0, 1000), None)
    w = V.Verlauf()
    w.laden({**v.daten(), "tage": {**v.daten()["tage"], "kaputt": [1], "2026-12-01": ["x"] * 6}})
    assert list(w.tage) == ["2026-12-24"] and w.summe(list(w.tage.values()))["eur"] == 0 and w.soc
    w.laden(None)


def test_stand_fuer_die_seite():
    v = V.Verlauf()
    v.tage = {"2026-11-30": [1, 0, 1, 30, 0, 8], "2026-12-24": [30, 5, 28, 900, 100, 240]}
    s = v.stand("2026-12-25", ["2026-12-24", "2026-12-25"], ["2026-11", "2026-12"], 0, 5.76)
    assert [x["raus"] for x in s["tage"]] == [28, 0] and [x["raus"] for x in s["monate"]] == [1, 28] and s["summe"]["12"]["raus"] == 29 and s["summe"]["heute"]["raus"] == 0
    assert s["summe"]["30"]["wirk"] == 80 and s["summe"]["30"]["zyklen"] == 6.1 and s["seit"] == "2026-11-30"
