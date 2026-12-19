"""next2 N1.6: Messpunkte für die Versions-Statistik (Prüfung im Backend, optional in der Meldung)."""
from __future__ import annotations

import importlib.util
import pathlib

CC = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
_spec = importlib.util.spec_from_file_location("fh_stats_logic_mess", CC / "stats_logic.py")
L = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(L)

ID = "6f1c2a3b-4d5e-4f60-8a1b-2c3d4e5f6a7b"
GUT = {"laden": 480.4, "neu_alt": 12.25, "neu_n2": 0.4, "fehler": 1}


def test_clean_mess_nur_feste_zahlen():
    assert L.clean_mess("pc", GUT) == {"dev": "pc", "laden": 480, "neu_alt": 12.2, "neu_n2": 0.4, "fehler": 1}
    assert L.clean_mess("tv", GUT) is None
    assert L.clean_mess("pc", {**GUT, "laden": -1}) is None
    assert L.clean_mess("pc", {**GUT, "laden": "5"}) is None
    assert L.clean_mess("pc", {**GUT, "fehler": True}) is None
    assert L.clean_mess("pc", {**GUT, "neu_alt": float("nan")}) is None
    assert L.clean_mess("pc", {**GUT, "laden": 999999})["laden"] == 60000   # gedeckelt
    assert "name" not in L.clean_mess("pc", {**GUT, "name": "Max"})


def test_meldung_ohne_und_mit_messpunkten():
    ohne = L.build_payload(ID, "2026.12.4", ["en"], "2026.12.1", "none")
    assert "mess" not in ohne and ohne["schema"] == 4
    assert "mess" not in L.build_payload(ID, "2026.12.4", ["en"], "2026.12.1", "none", [])
    mit = L.build_payload(ID, "2026.12.4", ["en"], "2026.12.1", "none", [{"dev": "handy", **GUT}, {"dev": "pc", **GUT}, {"dev": "x", **GUT}])
    assert [m["dev"] for m in mit["mess"]] == ["pc", "handy"]
    assert mit["schema"] == 4


def test_api_und_statistik_verdrahtet():
    api = (CC / "api.py").read_text(encoding="utf-8")
    assert '"fenster_heizung/mess"' in api and "ws_mess," in api
    st = (CC / "stats.py").read_text(encoding="utf-8")
    assert st.count("list(self.mess.values())") == 3 and "self.mess.clear()" in st
    assert "if not self.on:" in st.split("def messung", 1)[1].split("def ", 1)[0], "ohne Zustimmung wird nichts gemerkt"
