"""next2: Bausteine der neuen Oberfläche im Browser (ab N1.1 Design-Tokens).

Testseiten bestehen aus <sw-wurzel> (setzt die Tokens) und dem jeweiligen Baustein. Referenzbilder in tests/ui/ref/,
neu erzeugen mit SW_REF_NEU=1 (wie tests/test_ui_bilder.py)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
from test_ui_bilder import REF, NEU, SCHWELLE, _abweichung  # noqa: E402
from PIL import Image  # noqa: E402


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _testseite(browser, inhalt: str, w=1280, h=800, motion="no-preference"):
    ctx = browser.new_context(viewport={"width": w, "height": h}, reduced_motion=motion)
    pg = ctx.new_page()
    fehler: list[str] = []
    pg.on("pageerror", lambda e: fehler.append(str(e)[:300]))
    pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML))
    pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(U.PANEL))
    pg.evaluate("(h) => { document.body.innerHTML = h; }", inhalt)
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def _vergleich(pg, tmp_path, name):
    bild = tmp_path / f"{name}.png"
    pg.screenshot(path=str(bild), animations="disabled", caret="hide", full_page=True)
    ref = REF / f"chromium-{name}.png"
    if NEU or not ref.exists():
        ref.write_bytes(bild.read_bytes())
        return
    ab = _abweichung(Image.open(bild), Image.open(ref))
    if ab > SCHWELLE:
        (REF.parent / "abweichung").mkdir(exist_ok=True)
        (REF.parent / "abweichung" / bild.name).write_bytes(bild.read_bytes())
    assert ab <= SCHWELLE, f"{name}: {ab:.2%} weichen ab"


@pytest.mark.parametrize("hell", [False, True], ids=["dunkel", "hell"])
def test_token_tafel(browser, tmp_path, hell):
    ctx, pg, fehler = _testseite(browser, f"<sw-wurzel style='min-height:100vh'{' hell' if hell else ''}><sw-token-tafel></sw-token-tafel></sw-wurzel>")
    try:
        assert not fehler, fehler
        _vergleich(pg, tmp_path, f"n2-tokens-{'hell' if hell else 'dunkel'}")
    finally:
        ctx.close()


def test_tokens_vollstaendig_und_ueberschreibbar(browser):
    ctx, pg, fehler = _testseite(browser, "<sw-wurzel id='w'></sw-wurzel>")
    try:
        r = pg.evaluate("""() => {
          const w = document.getElementById('w'), cs = () => getComputedStyle(w);
          const namen = window.swNext2.tokenNamen;
          const leer = namen.filter((n) => !cs().getPropertyValue(n).trim());
          const dunkel = cs().getPropertyValue('--sw-akzent').trim();
          w.hell = true; return new Promise((ok) => setTimeout(() => {
            const hell = cs().getPropertyValue('--sw-akzent').trim();
            document.documentElement.style.setProperty('--sw-thema-akzent', '#ff8800');
            ok({ n: namen.length, leer, dunkel, hell, thema: cs().getPropertyValue('--sw-akzent').trim() });
          }, 50)); }""")
        assert r["n"] >= 50 and not r["leer"], r["leer"]
        assert r["dunkel"] == "#2dd4bf" and r["hell"] == "#0d9488" and r["thema"] == "#ff8800"
    finally:
        ctx.close()


def test_bewegung_reduziert_ist_still(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel id='w'></sw-wurzel>", motion="reduce")
    try:
        assert pg.evaluate("() => getComputedStyle(document.getElementById('w')).getPropertyValue('--sw-zeit-normal').trim()") == "0ms"
    finally:
        ctx.close()


def test_panel_traegt_tokens_und_hell(browser):
    """Das bestehende Panel bekommt die Tokens auf seinen Host; helles HA-Thema setzt das Attribut hell."""
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    try:
        r = pg.evaluate("""() => { const a = getComputedStyle(el).getPropertyValue('--sw-akzent').trim();
          const h = window.__mkHass(window.__states); h.themes = { darkMode: false }; el.hass = h;
          return [a, el.hasAttribute('hell'), getComputedStyle(el).getPropertyValue('--sw-akzent').trim()]; }""")
        assert r == ["#2dd4bf", True, "#0d9488"], r
        assert not fehler, fehler
    finally:
        ctx.close()
