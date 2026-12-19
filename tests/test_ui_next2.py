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


# ---------------------------------------------------------------- N1.2 Bausteine I

@pytest.mark.parametrize("hell", [False, True], ids=["dunkel", "hell"])
def test_bausteine_tafel(browser, tmp_path, hell):
    ctx, pg, fehler = _testseite(browser, f"<sw-wurzel style='min-height:100vh'{' hell' if hell else ''}><sw-bausteine-tafel></sw-bausteine-tafel></sw-wurzel>", motion="reduce")
    try:
        pg.wait_for_timeout(300)
        assert not fehler, fehler
        assert pg.evaluate("() => document.querySelector('sw-bausteine-tafel').shadowRoot.querySelectorAll('sw-symbol').length") >= 12
        leer = pg.evaluate("() => [...document.querySelector('sw-bausteine-tafel').shadowRoot.querySelectorAll('sw-symbol')].filter((s) => !s.shadowRoot.querySelector('svg')).map((s) => s.name)")
        assert not leer, f"Symbole ohne Bild: {leer}"
        _vergleich(pg, tmp_path, f"n2-bausteine1-{'hell' if hell else 'dunkel'}")
    finally:
        ctx.close()


def test_schalter_maus_und_tastatur(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-schalter id='s' beschriftung='Kosten zeigen'></sw-schalter><sw-schalter id='g' gesperrt></sw-schalter></sw-wurzel>")
    try:
        r = pg.evaluate("""async () => { const s = document.getElementById('s'), log = []; s.addEventListener('sw-wechsel', (e) => log.push(e.detail.an));
          const b = s.shadowRoot.querySelector('button'); b.click(); await s.updateComplete;
          const a1 = [s.an, b.getAttribute('aria-checked'), b.getAttribute('role'), b.getAttribute('aria-label')];
          const g = document.getElementById('g'); g.shadowRoot.querySelector('button').click(); await g.updateComplete;
          return { a1, log, g: g.an }; }""")
        assert r["a1"] == [True, "true", "switch", "Kosten zeigen"] and r["log"] == [True] and r["g"] is False
        pg.evaluate("() => document.getElementById('s').shadowRoot.querySelector('button').focus()")
        pg.keyboard.press("Space")
        assert pg.evaluate("() => document.getElementById('s').an") is False
    finally:
        ctx.close()


def test_umschalter_pfeiltasten(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-umschalter id='u'></sw-umschalter></sw-wurzel>")
    try:
        pg.evaluate("""async () => { const u = document.getElementById('u'); u.optionen = [{wert:'tag',text:'Tag'},{wert:'woche',text:'Woche'},{wert:'monat',text:'Monat'}];
          u.wert = 'tag'; window.__log = []; u.addEventListener('sw-wechsel', (e) => window.__log.push(e.detail.wert)); await u.updateComplete;
          u.shadowRoot.querySelector('[aria-checked="true"]').focus(); }""")
        pg.keyboard.press("ArrowRight")
        pg.keyboard.press("ArrowRight")
        pg.keyboard.press("ArrowRight")   # am Ende wieder vorn
        pg.keyboard.press("ArrowLeft")
        assert pg.evaluate("() => window.__log") == ["woche", "monat", "tag", "monat"]
        assert pg.evaluate("() => document.getElementById('u').shadowRoot.querySelectorAll('[role=radio]').length") == 3
    finally:
        ctx.close()


def test_knopf_gesperrt_und_kennzahl_aktion(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-knopf id='k' gesperrt>X</sw-knopf><sw-kennzahl id='z' titel='Akku' zustand='fehler' hinweis='weg' aktion='Prüfen'></sw-kennzahl></sw-wurzel>")
    try:
        r = pg.evaluate("""async () => { let n = 0, a = null; const k = document.getElementById('k'); k.addEventListener('click', () => n++);
          k.shadowRoot.querySelector('button').click();
          const z = document.getElementById('z'); z.addEventListener('sw-aktion', (e) => { a = e.detail; }); await z.updateComplete;
          const kn = z.shadowRoot.querySelector('sw-knopf'); await kn.updateComplete; kn.shadowRoot.querySelector('button').click();
          return { n, a }; }""")
        assert r["n"] == 0 and r["a"] == {"titel": "Akku", "zustand": "fehler"}
    finally:
        ctx.close()
