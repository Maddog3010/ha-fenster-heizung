"""Manifest-Erweiterung „kern“ (Neuaufbau P1, Schritt 7), ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_kern_manifest.py"""
from __future__ import annotations

import ast
import importlib.util
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
CC = ROOT / "custom_components" / "fenster_heizung"


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


MF = _load("fh_kern_manifest_logic", CC / "kern" / "manifest_logic.py")
FL = _load("fh_kern_faehigkeiten_m", CC / "kern" / "faehigkeiten_logic.py")


def test_bereinige_keeps_valid():
    k = MF.bereinige({"bietet": ["muell.naechste_abholung"], "braucht": ["preis.aktuell?", "modul.aktiv"]}, "muell")
    assert k == {"bietet": ["muell.naechste_abholung"], "braucht": ["preis.aktuell?", "modul.aktiv"]}


def test_bietet_must_start_with_own_id():
    k = MF.bereinige({"bietet": ["preis.aktuell", "muell.ok", "muellx.nein", "modul.aktiv"]}, "muell")
    assert k["bietet"] == ["muell.ok"]


def test_garbage_is_dropped():
    assert MF.bereinige(None, "a") == {"bietet": [], "braucht": []}
    assert MF.bereinige("x", "a") == {"bietet": [], "braucht": []}
    k = MF.bereinige({"bietet": [1, None, "A.b", "a.", "a.b c", "a.b", "a.b"], "braucht": ["Gross.x", "x", "ok.x??", "ok.y?"]}, "a")
    assert k == {"bietet": ["a.b"], "braucht": ["ok.y?"]}


def test_limit():
    k = MF.bereinige({"bietet": [f"a.f{i}" for i in range(40)]}, "a")
    assert len(k["bietet"]) == MF.MAX


def test_optional_marker_only_for_braucht():
    assert MF.bereinige({"bietet": ["a.b?"]}, "a")["bietet"] == []


def test_fehlend():
    kern = {"braucht": ["a.x", "b.y?", "c.z"]}
    r = MF.fehlend(kern, lambda n: n == "a.x")
    assert r == {"fehlt": ["c.z"], "optional_fehlt": ["b.y"]}


def test_anmelden_and_abmelden_with_real_register():
    reg = FL.Register()
    fns = {"m.eins": lambda: 1, "m.nicht_versprochen": lambda: 9}
    fehlt = MF.anmelden(reg, "m", ["m.eins", "m.zwei"], fns)
    assert fehlt == ["m.zwei"]
    assert reg.frage("m.eins").wert == 1 and not reg.vorhanden("m.nicht_versprochen")
    assert MF.abmelden(reg, "m") == 1 and not reg.vorhanden("m.eins")


def test_every_addon_json_kern_section_is_clean():
    for f in (CC / "addons").glob("*/addon.json"):
        raw = json.loads(f.read_text(encoding="utf-8"))
        if "kern" in raw:
            assert MF.bereinige(raw["kern"], raw["id"]) == {"bietet": raw["kern"].get("bietet", []), "braucht": raw["kern"].get("braucht", [])}, f


def test_muell_pilot_promise_matches_code():
    raw = json.loads((CC / "addons" / "muell" / "addon.json").read_text(encoding="utf-8"))
    assert raw["kern"]["bietet"] == ["muell.naechste_abholung"]
    src = ast.parse((CC / "addons" / "muell" / "__init__.py").read_text(encoding="utf-8"))
    keys = set()
    for fn in ast.walk(src):
        if isinstance(fn, ast.FunctionDef) and fn.name == "faehigkeiten":
            for n in ast.walk(fn):
                if isinstance(n, ast.Dict):
                    keys |= {k.value for k in n.keys if isinstance(k, ast.Constant)}
    assert keys == set(raw["kern"]["bietet"])


def test_addon_vkey_treats_next_like_beta():
    src = (CC / "addon_manager.py").read_text(encoding="utf-8")
    a = src.index("def vkey"); b = src.index("def _kern_meta")
    ns: dict = {"re": re}
    exec("from typing import Any\n" + src[a:b], ns)
    k = ns["vkey"]
    assert k("2027.1.1n1") < k("2027.1.1") and k("2026.12.1b5") < k("2026.12.1") and k("2026.12.1n3") < k("2027.1.1")


def test_scan_vergleicht_version_und_build():
    """Gleiche Version, höherer Build der mitgelieferten Kopie: die externe (Katalog-)Kopie darf nicht gewinnen."""
    src = (CC / "addon_manager.py").read_text(encoding="utf-8")
    i = src.index("def scan(")
    body = src[i : src.index("class AddonManager")]
    assert 'int(m.get("build") or 0)' in body and 'int(found[k].get("build") or 0)' in body
