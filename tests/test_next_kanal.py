"""Kanal next (Neuaufbau): Versionen mit „n“ werden erkannt, ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_next_kanal.py"""
from __future__ import annotations

import importlib.util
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


ST = _load("fh_stats_logic_n", CC / "stats_logic.py")
FL = _load("fh_fehler_logic_n", CC / "fehler_logic.py")


def _general_tags():
    """Die reinen Versions-Funktionen aus general.py (die Datei braucht Home Assistant, daher nur dieser Abschnitt)."""
    src = (CC / "general.py").read_text(encoding="utf-8")
    a, b = src.index("_TAG_RE = "), src.index("class GeneralManager")
    ns: dict = {"re": re}
    exec("from typing import Any\n" + src[a:b], ns)
    return ns


G = _general_tags()


def test_tag_regex_accepts_n():
    assert G["_TAG_RE"].match("2027.1.1n1") and G["_TAG_RE"].match("2026.12.1.1n3")
    assert G["_TAG_RE"].match("2027.1.1x1")  # seit next2: x = interner Neuaufbau-Zweig, zählt wie next
    assert not G["_TAG_RE"].match("2027.1.1y1")


def test_is_next_and_beta_are_separate():
    assert G["_is_next"]("2027.1.1n1") and not G["_is_beta"]("2027.1.1n1")
    assert G["_is_beta"]("2026.12.1b36") and not G["_is_next"]("2026.12.1b36")
    assert not G["_is_next"]("2026.12.1")


def test_normal_users_never_get_next_offered():
    ok = G["_tag_ok"]
    assert not ok("2027.1.1n1")                 # stabil
    assert not ok("2027.1.1n1", beta=True)      # Beta-Nutzer bekommen kein next
    assert ok("2027.1.1n1", nxt=True)           # next-Nutzer schon
    assert not ok("2026.12.1b36", nxt=True)     # und keine Betas
    assert ok("2026.12.1")


def test_next_sorts_before_its_stable_release():
    k = G["_vkey"]
    assert k("2027.1.1n1") < k("2027.1.1n2") < k("2027.1.1")


def test_channel_counts_next_as_test_version():
    for f in (ST.channel_of, FL.channel_of):
        assert f("2027.1.1n1") == "beta"
        assert f("2026.12.1b3") == "beta"
        assert f("2026.12.1") == "stable"


def test_stats_sends_for_next():
    # next meldet sich wie eine Beta; vorher entstand bei „n“ keine Meldung und die Statistik blieb still stehen
    gid = "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41"
    for v in ("2027.1.1n5", "2026.12.3n52", "2026.12.2.1n3"):
        p = ST.build_payload(gid, v, ["ww", "en"], "2026.12.1", "max")
        assert p and p["version"] == v and p["channel"] == "beta" and p["modules"] == ["ww", "en"] and p["tier"] == "max"
    assert ST.build_payload(gid, "2027.1.1x1") is None   # interner Zweig: der Server nimmt x nicht an
    assert ST.build_payload(gid, "2027.1.1n") is None
