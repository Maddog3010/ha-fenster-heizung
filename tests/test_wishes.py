"""Wünsche (Lounge 2.0, L6): Prüfung der Server-Antwort. Ausführen: python3 -m pytest tests/test_wishes.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys

p = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "wishes_logic.py"
spec = importlib.util.spec_from_file_location("fh_wishes_logic", p)
W = importlib.util.module_from_spec(spec)
sys.modules["fh_wishes_logic"] = W
spec.loader.exec_module(W)


def test_text_wird_entschaerft():
    assert W.clean_text("  Mehr <b>Diagramme</b>\n bitte ") == "Mehr b Diagramme /b bitte"
    assert W.clean_text(None) == ""


def test_antwort_wird_bereinigt():
    d = {"ok": True, "pending": 99, "mine": ["0123456789", "bad", 5],
         "wishes": [{"id": "0123456789", "text": "Ein <i>Wunsch</i>", "status": "offen", "votes": 7},
                    {"id": "0123456789", "text": "x", "status": "neu", "votes": 1},   # Status unbekannt
                    {"id": "zz", "text": "x", "status": "offen", "votes": 1}, "kaputt"],
         "roadmap": [{"id": "a", "name": "Etwas", "stufe": "beta"}, {"id": "b", "name": "x", "stufe": "geheim"}]}
    r = W.clean_list(d)
    assert [w["text"] for w in r["wishes"]] == ["Ein i Wunsch /i"] and r["wishes"][0]["votes"] == 7
    assert [x["id"] for x in r["roadmap"]] == ["a"] and r["mine"] == ["0123456789"] and r["pending"] == 9


def test_fehlerhafte_antwort():
    assert W.clean_list(None) is None and W.clean_list({"ok": False}) is None and W.clean_list([1]) is None
