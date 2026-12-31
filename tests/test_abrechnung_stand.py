"""Zählerstand im Dialog von Modul 20: Tausenderpunkt und Nachkommastellen unterscheiden (pnS)."""
from __future__ import annotations

import pathlib
import re
import shutil
import subprocess

import pytest

SRC = pathlib.Path(__file__).resolve().parents[1] / "frontend-src" / "module" / "abrechnung.js"


@pytest.mark.skipif(shutil.which("node") is None, reason="node fehlt")
def test_tausenderpunkt():
    src = SRC.read_text(encoding="utf-8")
    pn = re.search(r"^  const pn = .*$", src, re.M).group(0)
    pns = re.search(r"^  const pnS = .*\n.*$", src, re.M).group(0)
    png = re.search(r"^  const pnG = .*$", src, re.M).group(0)
    js = pn + png + pns + """
for (const [t, v] of [["3.500", 3500], ["45.230", 45230], ["3500", 3500], ["120,5", 120.5], ["", null]]) if (pnG(t) !== v) throw new Error("pnG " + t);
const s = { unit: "kWh", expect: 28712 }, w = { unit: "m³", expect: 527 }, n = { unit: "kWh" }, m = { unit: "m³" };
const soll = [[s, "28.700", 28700], [s, "28700", 28700], [s, "28.700,5", 28700.5], [s, "28700.5", 28700.5], [s, "", null], [w, "527.123", 527.123], [w, "527,123", 527.123],
  [{ ...w, expect: 1240 }, "1.250", 1250], [n, "28.700", 28700], [m, "527.123", 527.123], [n, "1.028.700", 1028700], [null, "abc", null]];
for (const [z, t, v] of soll) if (pnS(z, t) !== v) throw new Error(t + " -> " + pnS(z, t));
"""
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
