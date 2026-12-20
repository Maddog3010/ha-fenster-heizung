"""next2 N5.3: Einstellungen am Ort – jedes Modul der Schablone hat ein Blatt, das Menü öffnet dasselbe."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

OHNE_BLATT = ["lu", "rb", "wp", "pl", "bt", "wa"]


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, modul):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    U.zeige(pg, modul)
    pg.wait_for_timeout(500)
    return ctx, pg


@pytest.mark.parametrize("modul", OHNE_BLATT)
def test_modul_oeffnet_gemeinsames_blatt(browser, modul):
    ctx, pg = _seite(browser, modul)
    assert pg.evaluate("() => { const x = el.shadowRoot.querySelector('sw-modulseite'); return [x.hasAttribute('einstellungen'), x.dataset.n2act, x.dataset.k]; }") == [True, "msxopen", modul]
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite').dispatchEvent(new CustomEvent('sw-einstellungen', {bubbles:true, composed:true}))")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => [(el._modal||{}).type, (el._modal||{}).id, !!el.shadowRoot.querySelector('.sheet.n2blatt')]") == ["msset", modul, True]
    ctx.close()


def test_zentrales_menue_oeffnet_dasselbe_blatt(browser):
    ctx, pg = _seite(browser, "wp")
    pg.evaluate("() => { el._stOpen = true; el._stA = 'md'; el._render(); }")
    pg.wait_for_timeout(400)
    pg.evaluate("() => el._act('mdbeta', {dataset:{k:'wp'}})")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => [(el._modal||{}).type, (el._modal||{}).id, el._stOpen]") == ["msset", "wp", False]
    ctx.close()


def test_blatt_zeigt_haus_werte_mit_knopf(browser):
    ctx, pg = _seite(browser, "wp")
    pg.evaluate("() => el._act('msxopen', {dataset:{k:'wp'}})")
    pg.wait_for_timeout(300)
    zeilen = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.sheet .n2hw')].map((x) => x.querySelector('b').textContent)")
    assert zeilen == ["Außentemperatur", "Strompreis"]
    pg.evaluate("() => el.shadowRoot.querySelector('.sheet .n2hw [data-act=n2hw]').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => [el._stOpen, el._stA, el._stS, el._modal]") == [True, "hs", "wx", None]
    ctx.close()


def test_blatt_schliesst_und_schaltet(browser):
    ctx, pg = _seite(browser, "wp")
    pg.evaluate("() => el._act('msxopen', {dataset:{k:'wp'}})")
    pg.wait_for_timeout(300)
    pg.evaluate("() => el._act('msxdone', {dataset:{}})")
    assert pg.evaluate("() => el._modal") is None
    pg.evaluate("() => el._act('msxopen', {dataset:{k:'wp'}})")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.sheet [data-act=msxtog]')")
    ctx.close()


def test_module_mit_eigenem_blatt_bleiben(browser):
    ctx, pg = _seite(browser, "sf")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite').dataset.n2act") == "sfxopen"
    ctx.close()
