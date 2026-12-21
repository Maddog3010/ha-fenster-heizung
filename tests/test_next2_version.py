"""next2 (N0.1): Versionen mit „x“ (z. B. 2026.12.3x1) sind interne Stände des Neuaufbau-Zweigs und zählen überall wie next.
Ausführen: python3 -m pytest tests/test_next2_version.py"""
from __future__ import annotations

import importlib.util
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
CC = ROOT / "custom_components" / "fenster_heizung"


def _load(name: str, path: pathlib.Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


ST = _load("fh_stats_logic_x", CC / "stats_logic.py")
FL = _load("fh_fehler_logic_x", CC / "fehler_logic.py")
SL = _load("fh_stufen_logic_x", CC / "kern" / "stufen_logic.py")


def _general():
    src = (CC / "general.py").read_text(encoding="utf-8")
    ns: dict = {"re": re}
    exec("from typing import Any\n" + src[src.index("_TAG_RE = "):src.index("class GeneralManager")], ns)
    return ns


G = _general()


def test_manifest_traegt_x():
    """Interne Stände tragen x, veröffentlichte Vorabversionen n (ab N6.6, z. B. 2027.1.1n1) – beide zählen als next."""
    v = json.loads((CC / "manifest.json").read_text(encoding="utf-8"))["version"]
    assert re.fullmatch(r"\d{4}\.\d{1,2}\.\d{1,3}[xn]\d{1,3}", v), v
    assert SL.kanal(v) == "next"


def test_kanal_x_ist_next():
    assert SL.kanal("2026.12.3x1") == "next"
    assert SL.zugang("2026.12.3x1", "sponsor") == SL.zugang("2026.12.3n51", "sponsor")
    assert SL.zugang("2026.12.3x1", "max") == SL.zugang("2026.12.3n51", "max")


def test_update_pruefung_kennt_x():
    assert G["_TAG_RE"].match("2026.12.3x1") and G["_is_next"]("2026.12.3x7") and not G["_is_beta"]("2026.12.3x7")
    k = G["_vkey"]
    assert k("2026.12.3x1") < k("2026.12.3x2") < k("2026.12.3")   # wie next: vor der stabilen Version


def test_statistik_und_fehler_zaehlen_x_als_test():
    assert ST.channel_of("2026.12.3x1") == ST.channel_of("2026.12.3n51") == "beta"   # Testversion
    src = (CC / "fehler_logic.py").read_text(encoding="utf-8")
    assert 're.search(r"[bnx]\\d+$"' in src


def test_oberflaeche_vnext_kennt_x():
    js = (ROOT / "frontend-src" / "parts" / "02-konstanten.js").read_text(encoding="utf-8")
    m = re.search(r"const vnext = \(a\) => /(.+?)/i\.test", js)
    rx = re.compile(m.group(1).replace("\\\\", "\\"), re.I)
    assert rx.match("2026.12.3x1") and rx.match("2026.12.3n51") and not rx.match("2026.12.3b4") and not rx.match("2026.12.3")
