"""Meine Bilder (Lounge 2.0, L3): reine Logik – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_bilder.py"""
from __future__ import annotations

import base64
import importlib.util
import pathlib
import sys
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("fh_bilder_logic", ROOT / "custom_components" / "fenster_heizung" / "bilder_logic.py")
B = importlib.util.module_from_spec(spec)
sys.modules["fh_bilder_logic"] = B
spec.loader.exec_module(B)

PNG = B.PNG + b"\x00" * 40


def test_png_pruefung():
    b64 = base64.b64encode(PNG).decode()
    assert B.decode_png(b64) == PNG and B.decode_png("data:image/png;base64," + b64) == PNG
    assert B.decode_png(base64.b64encode(b"GIF89a" + b"\x00" * 60).decode()) is None  # kein PNG
    assert B.decode_png("###") is None and B.decode_png(5) is None
    assert B.decode_png(base64.b64encode(B.PNG).decode()) is None  # zu kurz
    assert B.decode_png(base64.b64encode(B.PNG + b"\x00" * (B.MAX_BYTES + 1)).decode()) is None


def test_namen_arten_thumb():
    assert B.clean_name('  <b>Mein "Jahr"</b> ') == "bMein Jahr/b" or B.clean_name("<x>") == "x"
    assert B.clean_name("") == "Bild" and len(B.clean_name("a" * 200)) == 60
    assert B.clean_art("poster") == "poster" and B.clean_art("xx") == "sonstiges"
    ok = "data:image/jpeg;base64,/9j/4AAQ"
    assert B.clean_thumb(ok) == ok and B.clean_thumb("javascript:alert(1)") == "" and B.clean_thumb("data:text/html;base64,AAAA") == ""
    assert B.clean_thumb("data:image/png;base64," + "A" * B.MAX_THUMB) == ""


def test_ids_und_kuerzen():
    t = datetime(2026, 12, 11, 9, 30, 5)
    assert B.neue_id(set(), t) == "b20261211-093005"
    assert B.neue_id({"b20261211-093005"}, t) == "b20261211-093005-1"
    assert all(B.ID_RE.match(x) for x in ("b20261211-093005", "b20261211-093005-3"))
    assert not B.ID_RE.match("../etc/passwd") and not B.ID_RE.match("b1")
    liste = [{"id": f"b2026121{i}-000000"} for i in range(5)]
    rest, weg = B.kuerzen(liste, 3)
    assert [m["id"] for m in rest] == ["b20261214-000000", "b20261213-000000", "b20261212-000000"] and sorted(weg) == ["b20261210-000000", "b20261211-000000"]


def test_index_bereinigen():
    raw = [{"id": "b20261211-093005", "name": "A", "art": "poster", "am": "2026-12-11", "thumb": "x", "bytes": 5}, {"id": "../x"}, 7, {"name": "ohne id"}]
    out = B.clean_index(raw)
    assert len(out) == 1 and out[0]["thumb"] == "" and out[0]["art"] == "poster"
    assert B.clean_index("kaputt") == []
