"""Seite bleibt beim Neuzeichnen stehen (Modul 8 sprang von unten nach oben): Quelltext-Prüfungen und Rechnung in Node."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

TEILE = Path(__file__).resolve().parents[1] / "frontend-src" / "parts"
M1 = (TEILE / "05-modul1-fenster-heizung.js").read_text(encoding="utf-8")


def test_mauerwerk_teilt_sich_keine_klasse():
    """„msn“ ist die kleine graue Notiz am Messraum. Trug das Karten-Raster dieselbe Klasse, wurde groß gemessen und klein gezeichnet."""
    kern = (TEILE / "04-kern.js").read_text(encoding="utf-8")
    assert '"msn"' not in kern and kern.count('"mauer"') == 3
    css = "\n".join(p.read_text(encoding="utf-8") for p in TEILE.glob("03*.js"))
    assert ".mublks.mauer{" in css and ".mublks.msn" not in css
    assert not re.search(r"(?<![\w.])\.mauer\b", css.replace(".mublks.mauer", ""))


def test_aufgeklapptes_wird_vor_dem_zurueckscrollen_geoeffnet():
    ende = M1.index("\n  _render0() {")
    r = M1[M1.rindex("\n  _render", 0, ende):ende]
    assert r.count("this._dkApply(") == 1 and r.index("this._dkApply(") < r.index("this._scMerk(")


@pytest.mark.skipif(not shutil.which("node"), reason="node fehlt")
def test_stelle_kommt_zurueck_wenn_die_seite_wieder_hoch_ist():
    code = M1[M1.index("  _scSoll(sc, id) {"):M1.index("  /* Die Modulleiste behält beim Neuzeichnen")]
    js = "class P {" + code + "}" + """
const p = new P(), sc = { scrollTop: 1000 }, max = (m, id = "ev") => { const y = p._scSoll(sc, id); sc.scrollTop = Math.min(y, m); p._scMerk(sc, id, y); return sc.scrollTop; };
const out = []; for (const m of [940, 1000, 900, 880, 1000]) out.push(max(m));
max(900); sc.scrollTop = 300; out.push(max(1000));                       // selbst gescrollt
sc.scrollTop = 1000; max(900); out.push(max(1000, "en"));                 // anderes Modul
console.log(JSON.stringify(out));"""
    out = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    assert out == [940, 1000, 900, 880, 1000, 300, 900]
