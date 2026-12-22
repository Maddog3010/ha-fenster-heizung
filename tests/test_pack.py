"""next2 N14 – die Oberfläche gepackt ausliefern: passende .gz neben der Datei, nie eine veraltete."""
from __future__ import annotations

import gzip
import importlib.util
import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
_s = importlib.util.spec_from_file_location("fh_pack", ROOT / "custom_components" / "fenster_heizung" / "pack.py")
P = importlib.util.module_from_spec(_s)
_s.loader.exec_module(P)


def _ordner(tmp_path):
    (tmp_path / "lazy").mkdir()
    (tmp_path / "panel.js").write_bytes(b"a" * 50_000)
    (tmp_path / "lazy" / "methoden.11111111.js").write_bytes(b"b" * 60_000)
    (tmp_path / "lazy" / "klein.22222222.js").write_bytes(b"c" * 100)
    return tmp_path


def test_packt_grosse_und_erneuert_nur_geaendertes(tmp_path):
    o = _ordner(tmp_path)
    assert P.packen(str(o)) >= 2 and P.packen(str(o)) == 0
    assert gzip.decompress((o / "panel.js.gz").read_bytes()) == b"a" * 50_000 and not (o / "lazy" / "klein.22222222.js.gz").exists()
    (o / "panel.js").write_bytes(b"neu" * 20_000)
    os.utime(o / "panel.js", (2_000_000_000, 2_000_000_000))
    assert P.packen(str(o)) >= 1 and gzip.decompress((o / "panel.js.gz").read_bytes()) == b"neu" * 20_000


def test_alte_pakete_verschwinden(tmp_path):
    o = _ordner(tmp_path)
    P.packen(str(o))
    (o / "lazy" / "methoden.11111111.js").unlink()
    P.packen(str(o))
    assert not list((o / "lazy").glob("methoden.*"))


def test_ohne_schreibrecht_kein_fehler(tmp_path, monkeypatch):
    o = _ordner(tmp_path)

    def nein(*a):
        raise PermissionError("nur lesen")
    monkeypatch.setattr(P, "_schreibe", nein)
    assert P.packen(str(o)) == 0
