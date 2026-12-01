"""Eingabe im Abrechnungs-Dialog (Modul 20): put() darf bei fehlenden Hilfsfeldern nicht abstürzen (Fehler 2bc327e21b6d)."""
from __future__ import annotations

import pathlib
import re
import shutil
import subprocess

import pytest

PANEL = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "addons" / "abrechnung" / "www" / "panel.js"


def _put_source() -> str:
    src = PANEL.read_text(encoding="utf-8")
    m = re.search(r"^  const put = \(m, k, v\) => \{.*\};$", src, re.M)
    assert m, "put() nicht gefunden"
    return m.group(0)


@pytest.mark.skipif(shutil.which("node") is None, reason="node fehlt")
def test_put_ohne_hilfsfelder_wirft_nicht():
    js = f"""
const PK = ["x"];
{_put_source()}
const cases = [["aby_2025", {{}}], ["abm_2025_3", {{}}], ["anw_0_name", {{ anlagen: {{ kwp: "" }} }}], ["anw_2_kwp", {{}}]];
for (const [k, f] of cases) put({{ k: "c", f }}, k, "1");
const g = {{ _aby: {{}}, _abm: {{}} }};
put({{ k: "c", f: g }}, "aby_2025", "5"); put({{ k: "c", f: g }}, "abm_2025_3", "7");
if (g._aby["2025"] !== "5" || g._abm["2025"]["3"] !== "7") throw new Error("Werte nicht gespeichert");
const h = {{ anlagen: {{ weitere: [{{}}] }} }};
put({{ k: "c", f: h }}, "anw_0_name", "BKW");
if (h.anlagen.weitere[0].name !== "BKW") throw new Error("weitere nicht gespeichert");
console.log("ok");
"""
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    assert r.returncode == 0 and "ok" in r.stdout, r.stderr


@pytest.mark.skipif(shutil.which("node") is None, reason="node fehlt")
def test_put_ohne_dialog_oder_schluessel_wirft_nicht():
    """Fehler 5bd51e6dded3: put(…) mit fehlendem Dialog, fehlendem Formular oder fehlendem data-k (undefined) darf nichts werfen."""
    js = f"""
const PK = ["mode"];
{_put_source()}
put(undefined, "mode", "1"); put(null, "mode", "1"); put({{ k: "c" }}, "mode", "1");
put({{ k: "c", f: {{}} }}, undefined, "1"); put({{ k: "car", f: {{}} }}, undefined, "1"); put({{ k: "c", f: {{}} }}, 5, "1");
const f = {{}}; put({{ k: "c", f }}, "mode", "dyn");
if (!f.p || f.p.mode !== "dyn") throw new Error("Wert nicht gespeichert");
console.log("ok");
"""
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    assert r.returncode == 0 and "ok" in r.stdout, r.stderr
