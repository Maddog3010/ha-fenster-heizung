"""Modul 1 (2027.1.1n6): Rechentests für Wärme je Raum und Lebenszeichen der Fühler (reine Logik)."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

K = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "kern"


def _lade(name):
    s = importlib.util.spec_from_file_location(name, K / f"{name}.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


W, F = _lade("waerme_logic"), _lade("fuehler_logic")


@pytest.mark.parametrize(("aussen", "kw"), [(-12, 1.2), (-20, 1.2), (4, 0.6), (12, 0.3), (20, 0.0), (25, 0.0), (None, 0.6)])
def test_leistung_folgt_der_aussentemperatur(aussen, kw):
    assert W.leistung(20, 60, 1.0, 20, aussen, -12) == pytest.approx(kw)


def test_leistung_ohne_flaeche_ist_fest():
    assert W.leistung(0, 60, 1.4, 20, -5, -12) == 1.4


def test_tageswaerme_zaehlt_wechselt_und_vergleicht_mit_gestern():
    t = W.Tageswaerme()
    t.wechsel("2027-01-01", "2026-12-31")
    t.plus(6, 2.0, 4.0)
    t.plus(7, 1.0, 6.0)
    assert t.heute() == 3.0 and t.gestern_bis(7, 0) is None
    t.wechsel("2027-01-02", "2027-01-01")
    assert t.heute() == 0 and t.tage["2027-01-01"] == [3.0, 5.0]
    assert t.gestern_bis(7, 30) == pytest.approx(2.5)
    assert t.verlauf(["2026-12-31", "2027-01-01"]) == [["2026-12-31", None, None], ["2027-01-01", 3.0, 5.0]]
    n = W.Tageswaerme()
    n.laden(t.daten())
    assert n.daten() == t.daten()


def test_nach_einer_luecke_ist_gestern_leer():
    t = W.Tageswaerme()
    t.wechsel("2027-01-01", "2026-12-31")
    t.plus(6, 2.0, None)
    t.wechsel("2027-01-04", "2027-01-03")
    assert t.gestern_bis(23, 59) is None and t.tage["2027-01-01"] == [2.0, None]


def test_kaputter_speicher_schadet_nicht():
    t = W.Tageswaerme()
    for d in (None, [], {"std": [1, 2], "tage": {"x": 3}, "aussen": "a"}):
        t.laden(d)
    assert t.heute() == 0 and t.tage == {}


def test_fuehler_gilt_nach_drei_stunden_als_ausgefallen():
    assert not F.alt(3 * 3600, []) and F.alt(3 * 3600 + 1, []) and not F.alt(None, [])


def test_seltene_melder_bekommen_mehr_zeit_ein_ausfall_allein_nicht():
    p = F.merke([], 600)
    assert p == []
    p = F.merke(p, 5 * 3600)
    assert F.grenze(p) == 3 * 3600, "ein einzelner Ausfall verschiebt nichts"
    p = F.merke(p, 4 * 3600)
    assert F.grenze(p) == 8 * 3600
    assert F.grenze([90 * 3600, 80 * 3600]) == 12 * 3600, "höchstens zwölf Stunden"


@pytest.mark.parametrize(("z", "vor", "weg", "offen"), [("on", False, None, True), ("open", None, None, True), ("off", True, None, False), ("unavailable", True, 60, True),
                                                       ("unavailable", True, 1800, False), ("unavailable", False, 60, False), (None, True, 60, True), ("unknown", None, 5, False)])
def test_fensterkontakt(z, vor, weg, offen):
    assert F.kontakt_offen(z, vor, weg) is offen
