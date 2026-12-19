"""next2 N4.0: Modul-Schablone <sw-modulseite> mit Testmodul – drei Größen plus Tablet-Wand, Teile, Einstellungen-Blatt."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
from test_ui_next2 import _vergleich  # noqa: E402

T = "document.querySelector('sw-schablone-test')"
S = f"{T}.shadowRoot.querySelector('sw-modulseite')"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, w, h, wand=False, hell=False):
    ctx = browser.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", locale="de-DE")
    pg = ctx.new_page()
    fehler: list[str] = []
    pg.on("pageerror", lambda e: fehler.append(str(e)[:300]))
    pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML))
    pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(U.PANEL))
    stil = "height:100vh;box-sizing:border-box;" if wand else "min-height:100vh;"
    pad = "12px" if w < 600 else "24px"
    inhalt = f"<sw-wurzel {'hell' if hell else ''} style='{stil}padding:{pad}'><sw-schablone-test {'anordnung=wand' if wand else ''}></sw-schablone-test></sw-wurzel>"
    pg.evaluate("(h) => { document.body.style.margin = '0'; document.body.innerHTML = h; }", inhalt)
    pg.wait_for_timeout(600)
    return ctx, pg, fehler


@pytest.mark.parametrize("w,h,form,spalten", [(1440, 900, "breit", 4), (900, 1100, "mittel", 4), (390, 844, "schmal", 2)], ids=["desktop", "tablet", "handy"])
def test_schablone_drei_groessen(browser, tmp_path, w, h, form, spalten):
    ctx, pg, fehler = _seite(browser, w, h)
    try:
        assert pg.evaluate(f"() => {S}.form") == form
        assert pg.evaluate(f"() => {T}.shadowRoot.querySelector('sw-bilanz').spalten") == spalten
        # Seitenspalte rechts nur breit
        haupt, seite = pg.evaluate(f"() => ['.haupt', '.seite'].map((q) => {S}.shadowRoot.querySelector(q).getBoundingClientRect()).map((r) => [r.left, r.top])")
        if form == "breit":
            assert seite[0] > haupt[0] and abs(seite[1] - haupt[1]) < 2
        else:
            assert seite[1] > haupt[1]
        assert pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), "nichts ragt seitlich heraus"
        assert not fehler, fehler
        _vergleich(pg, tmp_path, f"n2-schablone-{form}")
    finally:
        ctx.close()


def test_tablet_wand_ohne_scrollen(browser, tmp_path):
    ctx, pg, fehler = _seite(browser, 1280, 800, wand=True)
    try:
        assert pg.evaluate(f"() => {S}.form") == "wand"
        lefts = pg.evaluate(f"() => ['.bil', '.haupt', '.seite'].map((q) => {S}.shadowRoot.querySelector(q).getBoundingClientRect().left)")
        assert lefts == sorted(lefts) and len(set(lefts)) == 3, "drei Spalten: Bilanz · Hauptbild · Seite"
        assert pg.evaluate("() => document.documentElement.scrollHeight <= innerHeight + 1"), "Wand passt ohne Scrollen"
        assert pg.evaluate(f"() => {T}.shadowRoot.querySelector('sw-bilanz').spalten") == 1
        assert not fehler, fehler
        _vergleich(pg, tmp_path, "n2-schablone-wand")
    finally:
        ctx.close()


def test_hell(browser, tmp_path):
    ctx, pg, fehler = _seite(browser, 1440, 900, hell=True)
    try:
        assert not fehler, fehler
        _vergleich(pg, tmp_path, "n2-schablone-hell")
    finally:
        ctx.close()


def test_einstellungen_oeffnet_blatt_am_ort(browser):
    ctx, pg, fehler = _seite(browser, 1440, 900)
    try:
        pg.evaluate("() => { window.__e = []; document.addEventListener('sw-einstellungen', (e) => window.__e.push(e.detail)); }")
        pg.evaluate(f"() => {S}.shadowRoot.querySelector('.ek').click()")
        pg.wait_for_timeout(300)
        assert pg.evaluate("() => window.__e") == [{"modul": "en"}]
        assert pg.evaluate(f"() => {T}.shadowRoot.querySelector('sw-blatt').offen")
        assert pg.evaluate(f"() => !!{S}.shadowRoot.querySelector('h1')"), "Seite bleibt dahinter stehen"
        # Änderung → Speichern-Leiste, Speichern schließt
        pg.evaluate(f"() => {T}.shadowRoot.querySelector('sw-blatt sw-schalter').shadowRoot.querySelector('[role=switch]').click()")
        pg.wait_for_timeout(150)
        assert pg.evaluate(f"() => {T}.shadowRoot.querySelector('sw-speichern-leiste').anzahl") == 1
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(300)
        assert not pg.evaluate(f"() => {T}.shadowRoot.querySelector('sw-blatt').offen")
        assert not fehler, fehler
    finally:
        ctx.close()


def test_kopf_zeitraum_und_blaettern(browser):
    ctx, pg, fehler = _seite(browser, 1440, 900)
    try:
        bl = f"{T}.shadowRoot.querySelector('sw-blaettern')"
        assert pg.evaluate(f"() => {bl}.text") == "Dezember 2026"
        assert pg.evaluate(f"() => {bl}.shadowRoot.querySelector('[aria-label=weiter]').disabled"), "Zukunft gesperrt"
        pg.evaluate(f"() => {bl}.shadowRoot.querySelector('[aria-label=zurück]').click()")
        pg.wait_for_timeout(150)
        assert pg.evaluate(f"() => {bl}.text") == "November 2026"
        assert pg.evaluate(f"() => getComputedStyle({S}).getPropertyValue('--mf').trim()") == "#facc15", "Modulfarbe Energie"
        assert not fehler, fehler
    finally:
        ctx.close()


def test_verbunden_mit_oeffnet_nur_aktive_module(browser):
    ctx, pg, fehler = _seite(browser, 1440, 900)
    try:
        v = f"{T}.shadowRoot.querySelector('sw-verbunden')"
        assert pg.evaluate(f"() => {v}.shadowRoot.querySelectorAll('button').length") == 4
        pg.evaluate(f"async () => {{ {v}.module = ['gs', 'ev']; await {v}.updateComplete; window.__nav = []; document.addEventListener('sw-navigiere', (e) => window.__nav.push(e.detail)); }}")
        pg.evaluate(f"() => {v}.shadowRoot.querySelector('[data-modul=ev]').click()")
        pg.evaluate(f"() => {v}.shadowRoot.querySelector('[data-modul=dt]').click()")
        assert pg.evaluate("() => window.__nav") == [{"act": "hzgo", "k": "ev"}]
        assert pg.evaluate(f"() => {v}.shadowRoot.querySelector('[data-modul=dt]').disabled")
        assert "liefert" in pg.evaluate(f"() => {v}.shadowRoot.querySelector('[data-modul=dt]').getAttribute('aria-label')")
        assert not fehler, fehler
    finally:
        ctx.close()


def test_bilanz_ordnet_sich_nach_breite(browser):
    ctx, pg, fehler = _seite(browser, 1440, 900)
    try:
        js = """async (w) => { const d = document.createElement('div'); d.style.width = w + 'px'; const b = document.createElement('sw-bilanz');
          b.werte = [{titel:'A', wert:'1'}, {titel:'B', wert:'2'}, {titel:'C', wert:'3'}, {titel:'D', wert:'4'}]; d.appendChild(b); document.body.appendChild(d);
          await new Promise((r) => setTimeout(r, 120)); const s = b.spalten; d.remove(); return s; }"""
        assert [pg.evaluate(js, w) for w in (700, 400, 250)] == [4, 2, 1]
        assert not fehler, fehler
    finally:
        ctx.close()
