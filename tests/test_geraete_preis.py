"""Modul 4 · Preis für den Gerätestrom: Sensor aus den Haus-Werten, sonst dynamischer Preis aus Modul 14, sonst Festpreis – ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys

BASE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("fhgp.geraete_calc", BASE / "geraete_calc.py")
G = importlib.util.module_from_spec(spec)
sys.modules["fhgp.geraete_calc"] = G
spec.loader.exec_module(G)

FIX = 0.32


def test_ohne_dynamischen_tarif_bleibt_der_festpreis():
    assert G.pick_price(None, None, FIX) == FIX


def test_dynamischer_preis_vor_festpreis():
    assert G.pick_price(None, 0.18, FIX) == 0.18


def test_gewaehlter_sensor_in_den_haus_werten_gewinnt():
    assert G.pick_price(0.25, 0.18, FIX) == 0.25


def test_spuelmaschine_zwei_viertelstunden_mischpreis():
    """0,5 kWh bei 18 ct und 0,5 kWh bei 26 ct = 0,22 € statt 0,32 € mit Festpreis."""
    kosten = sum(G.money(0.5, "grid", G.pick_price(None, p, FIX), 0.08, 0.0)[0] for p in (0.18, 0.26))
    assert round(kosten, 2) == 0.22
    assert round(sum(G.money(0.5, "grid", G.pick_price(None, None, FIX), 0.08, 0.0)[0] for _ in range(2)), 2) == 0.32


def test_luecke_im_preis_faellt_auf_festpreis_zurueck():
    """Fehlt der Preis für eine Viertelstunde (None), gilt für sie der Festpreis."""
    p = [G.pick_price(None, x, FIX) for x in (0.18, None)]
    assert p == [0.18, FIX]


def test_restbedarf():
    # gelernt, mitten im Lauf: Rest bis zum üblichen Ende
    assert G.restbedarf(1.2, 5400, 0.4, 1800, 100) == (1.2 - 0.4, 3600)
    # kurz vor dem Ende nie weniger als eine Viertelstunde
    assert G.restbedarf(1.2, 5400, 0.4, 5300, 100)[1] == 900
    # länger als üblich: so weiter wie jetzt, eine Viertelstunde
    assert G.restbedarf(1.2, 5400, 1.4, 6000, 2000) == (0.5, 900)
    # nie gemessen: eine Stunde so weiter; Pause mit 0 W zählt nichts
    assert G.restbedarf(None, 0, 0.0, 60, 2000) == (2.0, 3600)
    assert G.restbedarf(None, 0, 0.3, 60, 0)[0] == 0
