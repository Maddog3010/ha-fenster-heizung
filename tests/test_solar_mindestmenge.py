"""Modul 16 · Startempfehlung: keine Geräte bei viel zu wenig Sonne (z. B. 0,2 kWh), sonst nach Verbrauch des Geräts gestaffelt."""
from __future__ import annotations

import json
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
PART = ROOT / "frontend-src" / "parts" / "12s-solar.js"
NODE = shutil.which("node")


@pytest.mark.skipif(NODE is None, reason="node fehlt")
def test_geraete_nur_mit_genug_sonne():
    out = subprocess.run([NODE, str(ROOT / "tests" / "spdevs_harness.js"), str(PART)], capture_output=True, text=True, timeout=30)
    assert out.returncode == 0, out.stderr
    r = json.loads(out.stdout)
    assert r["none"] == ["Spülmaschine", "Trockner", "Elroq", "Heizstab"]       # ohne Fenster (kein Wert) wird nichts gefiltert
    assert r["tiny"] == []                                                      # 0,2 kWh: keine Empfehlung
    assert r["small"] == ["Spülmaschine"]                                       # 0,6 kWh deckt mehr als die Hälfte der Spülmaschine (1 kWh), sonst nichts
    assert r["mid"] == ["Spülmaschine", "Trockner", "Heizstab"]                 # 1,2 kWh: Trockner (2 kWh, Hälfte = 1) und Heizstab (1,5) zählen, Auto (3) noch nicht
    assert r["big"] == ["Spülmaschine", "Trockner", "Elroq", "Heizstab"]
    assert r["heat"] == ["Spülmaschine", "Trockner"]                            # gelernt: Wärmepumpentrockner braucht nur 1,1 kWh
    assert r["eco"] == []                                                       # die 0,5-kWh-Grenze bleibt
    assert r["hot"] == []                                                       # gelernt: Spülmaschine braucht 1,6 kWh
