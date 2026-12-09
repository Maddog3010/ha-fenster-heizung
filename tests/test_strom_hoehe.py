"""2026.12.2b3: Modul 19 Strom-Reiter wackelt beim Nachladen nicht mehr (Höhe wird gehalten)."""
from __future__ import annotations

import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]


@pytest.mark.skipif(shutil.which("node") is None, reason="Node fehlt")
def test_strom_reiter_haelt_hoehe():
    part = ROOT / "frontend-src" / "parts" / "12h3-fluss-strom.js"
    r = subprocess.run(["node", str(pathlib.Path(__file__).with_name("strom_hoehe_ui.js")), str(part)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert "ui ok" in r.stdout
