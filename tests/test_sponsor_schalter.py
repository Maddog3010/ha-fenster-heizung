"""Einstellungen › Module: Sponsor-Modul (Hausfluss) ohne aktiven Schlüssel – Schalter ausgegraut mit Hinweis „Nur für Sponsoren“."""
from __future__ import annotations

import json
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
PART = ROOT / "frontend-src" / "parts" / "12x3-module-seite.js"
NODE = shutil.which("node")


@pytest.mark.skipif(NODE is None, reason="node fehlt")
def test_schalter_ohne_sponsor_schluessel_ist_ausgegraut():
    out = subprocess.run([NODE, str(ROOT / "tests" / "sponsor_row_harness.js"), str(PART)], capture_output=True, text=True, timeout=30)
    assert out.returncode == 0, out.stderr
    r = json.loads(out.stdout)
    def cls(h):
        return h.split('<button class="sw')[1].split('"')[0].split()

    assert "dis" in cls(r["locked"]) and "Nur für Sponsoren" in r["locked"]
    assert "dis" not in cls(r["free"]) and "Nur für Sponsoren" not in r["free"]
    assert cls(r["lockedOn"]) == ["on", "dis"]  # auch ein gesetzter Schalter bleibt als ausgegraut erkennbar
