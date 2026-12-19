"""next2 N0.3: Messung und Testumgebung sind vorhanden und lauffähig (ohne Browser nur der Aufbau)."""
from __future__ import annotations

import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))


def test_messwerte_ausgangslage_festgehalten():
    t = (ROOT / "docs" / "next2" / "MESSWERTE.md").read_text(encoding="utf-8")
    assert "Ausgangslage" in t and "Neuaufbauten" in t


def test_messen_formatiert_deutsch():
    import importlib.util
    spec = importlib.util.spec_from_file_location("sw_messen", ROOT / "tests" / "ui" / "messen.py")
    if importlib.util.find_spec("playwright") is None:
        return
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    assert m.de(1735.4) == "1.735" and m.mb(5_340_416) == "5,34 MB"


def test_groessen_der_testgeraete():
    import umgebung as U
    assert U.GROESSEN["iphone"]["narrow"] and not U.GROESSEN["imac"]["narrow"]
    assert (U.GROESSEN["fire"]["width"], U.GROESSEN["fire"]["height"]) == (1280, 800)
