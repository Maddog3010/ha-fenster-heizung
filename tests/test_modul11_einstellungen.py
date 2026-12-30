"""Ticket 34a2c5b56f: „Rauch- & Sicherheitsmelder“ unter Einstellungen › Module öffnete sich nicht (der Reiter wechselte unsichtbar dahinter)."""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

M5 = (Path(__file__).resolve().parents[1] / "frontend-src" / "parts" / "12k5-sicherheit-menue.js").read_text(encoding="utf-8")


@pytest.mark.skipif(not shutil.which("node"), reason="node fehlt")
@pytest.mark.parametrize("tablet,an,geoeffnet", [(False, True, True), (True, True, False), (False, False, False)])
def test_zeile_verlaesst_die_einstellungen(tablet, an, geoeffnet):
    """Normal: Modul 11 mit Reiter „Einstellungen“. Tablet oder Modul aus: False, dann öffnet _sfxAct das Fenster."""
    a = M5.index("  _sfxM(a, b) {")
    code = M5[a:M5.index('    if (a === "sfxsecgo")', a)] + "return false; }"
    js = "const localStorage = { setItem() {} }; class P {" + code + "}" + f"""
const p = Object.assign(new P(), {{ _stOpen: true, _modal: null, _sfNew: () => true, _tmOn: () => {json.dumps(tablet)}, _mdList: () => {json.dumps([{"id": "sf"}] if an else [])},
  _mdActiveSet(k) {{ this.akt = k; }}, _sfxLoad() {{}}, _render() {{}}, _renderModal() {{}}, _sfGo() {{}} }});
const r = p._sfxM("sfxopen", {{ dataset: {{}} }});
console.log(JSON.stringify([r, p._stOpen, p.akt || null, p._sfT || null]));"""
    out = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    assert out == ([True, False, "sf", "se"] if geoeffnet else [False, True, None, None])
