"""Max-Cockpit (n77): die Zusammenfassung ist eine reine Funktion in der Oberfläche. Der Test führt sie mit Node aus (ohne Home Assistant)."""
from __future__ import annotations

import json
import pathlib
import re
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = (ROOT / "frontend-src" / "parts" / "02-konstanten.js").read_text(encoding="utf-8")


def _run(args: list) -> str:
    m = re.search(r"const mxSummary = .*?;\n", SRC, re.S)
    assert m, "mxSummary fehlt"
    code = m.group(0) + f"console.log(JSON.stringify(mxSummary(...{json.dumps(args)})));"
    return json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)


@pytest.mark.skipif(shutil.which("node") is None, reason="Node fehlt")
def test_zusammenfassung():
    assert _run([2, True, "2026.12.2n77"]) == "2 Vorschläge warten · Wächter an · Beta 2026.12.2n77"
    assert _run([1, False, ""]) == "1 Vorschlag wartet · Wächter aus"
    assert _run([0, True, "x"]) == "Keine offenen Vorschläge · Wächter an · Beta x"
    assert _run([None, None, ""]) == ""   # noch nichts geladen: kein erfundener Satz


def test_oberflaeche_hat_alle_plaetze():
    panel = ((ROOT / "custom_components" / "fenster_heizung" / "frontend" / "panel.js").read_text(encoding="utf-8") + "".join(x.read_text(encoding="utf-8") for x in sorted((ROOT / "custom_components" / "fenster_heizung" / "frontend" / "lazy").glob("*.js"))))
    for s in ("_mxTileOn()", "_mxDockOn()", "_mxHeadOn()", "lgxmxopt", "Wo erscheint das Cockpit?"):
        assert s in panel, s
