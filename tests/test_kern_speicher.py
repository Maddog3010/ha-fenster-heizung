"""Speicher-Katalog (Neuaufbau P1, Schritt 5): jeder Speicher ist erfasst, geheime nie als SafeStore.
Ausführen: python3 -m pytest tests/test_kern_speicher.py"""
from __future__ import annotations

import importlib.util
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


S = _load("fh_kern_speicher_logic", CC / "kern" / "speicher_logic.py")
_RE = re.compile(r'\b(SafeStore|Store)\(\s*[\w.]+\s*,\s*[\w.]+\s*,\s*(f?)"([^"]+)"')


def _gefunden():
    out = []
    for p in CC.rglob("*.py"):
        if p.name == "garten_abbau.py":
            continue  # räumt nur alte Speicher von Modul 10 auf, kein eigener Speicher
        txt = p.read_text(encoding="utf-8")
        for m in _RE.finditer(txt):
            klasse, f, name = m.groups()
            if re.match(r"[^\n]{0,8}\)\.async_load\(\)", txt[m.end():]):
                continue  # liest beim Umzug nur einen fremden Speicher
            if klasse == "Store" and p.name in ("backup.py", "module_fest.py"):
                continue  # interner _bak-Speicher; module_fest räumt den Speicher des früheren Addon-Katalogs auf
            key = S.schluessel(name.replace("{DOMAIN}", "fenster_heizung")) if "{" not in name.replace("{DOMAIN}", "") else S.RAUM
            out.append((klasse, key, p.name))
    return out


def test_scan_finds_stores():
    assert len(_gefunden()) >= 45


def test_every_store_is_in_catalog():
    fehlt = sorted({(k, d) for _, k, d in _gefunden() if not S.bekannt(k)})
    assert not fehlt, f"Speicher fehlt in kern/speicher_logic.py: {fehlt}"


def test_kind_matches_class():
    for klasse, key, datei in _gefunden():
        if S.art(key) == S.SICHER:
            assert klasse == "SafeStore", (key, datei)
        else:
            assert klasse == "Store", (key, datei)


def test_secrets_never_safestore():
    assert S.geheim("sponsor") and S.geheim("extbak")
    assert all(k not in {key for kl, key, _ in _gefunden() if kl == "SafeStore"} for k in ("sponsor", "extbak"))


def test_catalog_has_no_unused_entries():
    benutzt = {k for _, k, _ in _gefunden()}
    assert set(S.KATALOG) - benutzt == set()


def test_schluessel():
    assert S.schluessel("fenster_heizung_wasser") == "wasser"
    assert S.schluessel("fenster_heizung_01HZX9ABCDEFGHJKMNPQRSTV") == S.RAUM


def test_migriere():
    sch = {1: lambda d: {**d, "neu": 1}, 2: lambda d: {**d, "neu": d["neu"] + 1}}
    d, ok = S.migriere({"a": 1}, 3, sch)
    assert ok and d == {"a": 1, "neu": 2, "v": 3}
    d, ok = S.migriere({"a": 1, "v": 2, "neu": 5}, 3, sch)   # Start bei Stand 2: nur der zweite Schritt läuft
    assert ok and d["neu"] == 6 and d["v"] == 3


def test_migriere_never_destroys():
    sch = {1: lambda d: {**d, "x": 1}}
    alt = {"a": 1, "v": 5}
    assert S.migriere(alt, 3, sch) == (alt, False)              # neuer als Ziel (Rückwechsel)
    assert S.migriere({"a": 1}, 3, sch) == ({"a": 1}, False)     # Schritt 2 fehlt
    assert S.migriere({"a": 1}, 2, {1: lambda d: 1 / 0}) == ({"a": 1}, False)  # Fehler im Schritt
    assert S.migriere(None, 2, sch) == (None, False)
    assert S.migriere({"v": "x"}, 2, sch) == ({"v": "x"}, False)
