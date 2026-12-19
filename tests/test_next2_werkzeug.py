"""next2 N0.2: Werkzeug für die neue Oberfläche – Lit + TypeScript in frontend-next2, gebaut mit esbuild nach
frontend-src/parts/zz-next2.js und damit ans Ende von panel.js (außerhalb der Panel-Klasse)."""
from __future__ import annotations

import json
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
N2 = ROOT / "frontend-next2"
PART = ROOT / "frontend-src" / "parts" / "zz-next2.js"
PANEL = ROOT / "custom_components" / "fenster_heizung" / "frontend" / "panel.js"


def test_gerust_vorhanden():
    pkg = json.loads((N2 / "package.json").read_text(encoding="utf-8"))
    assert "lit" in pkg["dependencies"] and {"esbuild", "typescript"} <= set(pkg["devDependencies"])
    assert (N2 / "package-lock.json").exists(), "Lockfile gehört ins Repo (gleiche Versionen beim Bauen)"
    assert "node_modules/" in (N2 / ".gitignore").read_text(encoding="utf-8")
    ts = json.loads((N2 / "tsconfig.json").read_text(encoding="utf-8"))["compilerOptions"]
    assert ts["strict"] is True and ts["noEmit"] is True


def test_buendel_ist_letzter_teil_und_steht_am_ende():
    parts = sorted((ROOT / "frontend-src" / "parts").glob("*.js"))
    assert parts[-1].name == "zz-next2.js", "muss nach 14-registrierung.js kommen (außerhalb der Klasse)"
    code = PART.read_text(encoding="utf-8")
    assert code.startswith("/* next2 – neue Oberfläche") and "Nicht von Hand ändern" in code.splitlines()[0]
    assert PANEL.read_text(encoding="utf-8").endswith(code)
    assert "BSD-3-Clause" in code   # Lizenzhinweise von Lit bleiben drin


def test_elemente_nur_einmal_angemeldet():
    src = (N2 / "src" / "define.ts").read_text(encoding="utf-8")
    assert "if (!customElements.get(tag)) customElements.define(tag, el)" in src
    for f in (N2 / "src").rglob("*.ts"):
        if f.name != "define.ts":
            assert "customElements.define(" not in f.read_text(encoding="utf-8"), f"{f.name}: bitte define() nutzen"


def test_elementnamen_mit_vorsatz_sw():
    import re
    for f in (N2 / "src").rglob("*.ts"):
        for tag in re.findall(r'define\("([^"]+)"', f.read_text(encoding="utf-8")):
            assert tag.startswith("sw-"), tag


def test_build_py_kennt_next2():
    src = (ROOT / "frontend-src" / "build.py").read_text(encoding="utf-8")
    assert "def next2()" in src and "next2()" in src.split("def build()")[1]


@pytest.mark.skipif(not (N2 / "node_modules" / "esbuild").exists() or not shutil.which("node"), reason="Node-Pakete nicht installiert")
def test_buendel_passt_zum_quelltext():
    r = subprocess.run(["node", "build.mjs", "--check"], cwd=N2, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
