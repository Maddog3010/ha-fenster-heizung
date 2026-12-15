"""2026.12.2n91: Modul 10 Build 1 – 3D-Szene mit Beispielgarten, schaltet nichts."""
from __future__ import annotations

import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]


@pytest.mark.skipif(shutil.which("node") is None, reason="Node fehlt")
def test_garten_szene_ebenen_und_wasserglas():
    r = subprocess.run(["node", str(pathlib.Path(__file__).with_name("garten_szene_ui.js")), str(ROOT / "frontend-src" / "parts")], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert "ok" in r.stdout
