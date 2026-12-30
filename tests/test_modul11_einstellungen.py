"""Modul 11: „Einstellungen“ (sfxopen) öffnet immer ein Fenster. Im Tablet-Modus wechselte nur ein Reiter, den es dort nicht gibt."""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

M5 = (Path(__file__).resolve().parents[1] / "frontend-src" / "parts" / "12k5-sicherheit-menue.js").read_text(encoding="utf-8")


@pytest.mark.skipif(not shutil.which("node"), reason="node fehlt")
@pytest.mark.parametrize("neu", [True, False])
def test_einstellungen_oeffnen_ein_fenster(neu):
    """Neue Seite: hier das Blatt. Tablet: False, dann öffnet _sfxAct das Fenster."""
    a = M5.index("  _sfxM(a, b) {")
    code = M5[a:M5.index('    if (a === "sfxsec")', a)] + "return false; }"
    js = "const swLS = { setItem() {} }; class P {" + code + "}" + f"""
const p = Object.assign(new P(), {{ _modal: null, _sfNew: () => true, _n2SfAn: () => {json.dumps(neu)}, _sfxLoad() {{}}, _render() {{}}, _renderModal() {{}} }});
const r = p._sfxM("sfxopen", {{ dataset: {{}} }});
console.log(JSON.stringify([r, p._modal && p._modal.type, p._sfT || null]));"""
    out = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    assert out == ([True, "sfset", None] if neu else [False, None, None])
