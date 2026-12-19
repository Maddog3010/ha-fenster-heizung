"""next2 N0.3: Bild-Tests – die Oberfläche im Browser fotografieren und mit Referenzbildern vergleichen.

Referenzen liegen in tests/ui/ref/<browser>-<name>.png. Neu erzeugen (nach gewollten Änderungen):
    SW_REF_NEU=1 python3 -m pytest tests/test_ui_bilder.py
Ohne Playwright oder ohne Browser werden die Tests übersprungen.
"""
from __future__ import annotations

import os
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from PIL import Image, ImageChops  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

REF = pathlib.Path(__file__).resolve().parent / "ui" / "ref"
NEU = os.environ.get("SW_REF_NEU") == "1"
SCHWELLE = 0.005   # höchstens 0,5 % der Bildpunkte dürfen sich deutlich unterscheiden

SEITEN = [
    ("start-imac", "imac", "st", ""),
    ("energie-imac", "imac", "en", ""),
    ("start-ipad", "ipad", "st", ""),
    ("hausfluss-iphone", "iphone", "ef", "localStorage.setItem('fh_mr_tab','all')"),
]


@pytest.fixture(scope="module")
def browser_liste():
    with sync_playwright() as p:
        typen = U.browser_typen(p)
        offen = []
        for name, typ in typen:
            try:
                offen.append((name, typ.launch(args=["--no-sandbox"] if name == "chromium" else [])))
            except Exception as e:  # noqa: BLE001
                if name == "chromium":
                    pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield offen
        for _, b in offen:
            b.close()


def _abweichung(a: Image.Image, b: Image.Image) -> float:
    if a.size != b.size:
        return 1.0
    d = ImageChops.difference(a.convert("RGB"), b.convert("RGB")).convert("L").point(lambda v: 255 if v > 24 else 0)
    return d.histogram()[255] / (a.size[0] * a.size[1])


@pytest.mark.parametrize("name,groesse,modul,extra", SEITEN, ids=[s[0] for s in SEITEN])
def test_seite_sieht_aus_wie_referenz(browser_liste, tmp_path, name, groesse, modul, extra):
    for bname, browser in browser_liste:
        ctx, pg, fehler = U.neue_seite(browser, groesse)
        try:
            U.zeige(pg, modul, extra)
            bild = tmp_path / f"{bname}-{name}.png"
            pg.screenshot(path=str(bild), animations="disabled", caret="hide")
        finally:
            ctx.close()
        assert not fehler, f"{bname}/{name}: Fehler im Browser: {fehler[:2]}"
        ref = REF / f"{bname}-{name}.png"
        if NEU or not ref.exists():
            REF.mkdir(parents=True, exist_ok=True)
            ref.write_bytes(bild.read_bytes())
            continue
        ab = _abweichung(Image.open(bild), Image.open(ref))
        if ab > SCHWELLE:
            ziel = REF.parent / "abweichung"
            ziel.mkdir(exist_ok=True)
            (ziel / bild.name).write_bytes(bild.read_bytes())
        assert ab <= SCHWELLE, f"{bname}/{name}: {ab:.2%} der Bildpunkte weichen ab (Bild in tests/ui/abweichung/)"
