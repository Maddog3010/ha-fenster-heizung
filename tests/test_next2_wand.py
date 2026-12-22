"""N13b: Tablet-Wand (Startseite des Tablet-Modus als Übersicht) und Ruhebild „Haus nach Wetter“."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import expect, sync_playwright  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "tests" / "ui"), str(ROOT / "tests"), str(ROOT / "custom_components" / "fenster_heizung")]
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _tablet(browser, groesse=(1280, 800)):
    ctx, pg, fehler = U.neue_seite(browser, "fire")
    pg.set_viewport_size({"width": groesse[0], "height": groesse[1]})
    M.einrichten(pg)
    pg.evaluate("() => { el._tmModeSet('on'); el._tmView = 'st'; el._render(); }")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    return ctx, pg, fehler


@pytest.mark.parametrize("groesse", [(1280, 800), (1024, 768), (1024, 600), (800, 1280)])
def test_wand_passt_ohne_scrollen(browser, groesse):
    ctx, pg, fehler = _tablet(browser, groesse)
    w = pg.locator(".tmwd")
    expect(w).to_be_visible()
    assert pg.locator(".tmwdr").count() in (3, 6)
    zu_weit = pg.evaluate("""() => { const o = [], B = innerWidth, H = innerHeight;
      el.shadowRoot.querySelectorAll('.tmwdk, .tmwdr, .tmwdh .li button').forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width) return; if (r.right > B + 1 || r.bottom > H + 1 || r.left < 0 || r.top < 0) o.push([e.className, Math.round(r.top), Math.round(r.bottom)]); });
      return o; }""")
    assert not zu_weit, zu_weit
    halb = pg.evaluate("""() => { const h = el.shadowRoot.querySelector('.tmwdh').getBoundingClientRect(); return [...el.shadowRoot.querySelectorAll('.tmwdh .li button')].filter((b) => b.getBoundingClientRect().bottom > h.bottom + 1).length; }""")
    assert halb == 0
    assert "null" not in w.inner_text() and "undefined" not in w.inner_text()
    ctx.close()
    assert not fehler, fehler


def test_raum_antippen_oeffnet_regler(browser):
    ctx, pg, fehler = _tablet(browser)
    pg.locator(".tmwdr[data-k=bad]").click()
    assert pg.evaluate("() => el._modal && el._modal.type") == "tm2room"
    ctx.close()
    assert not fehler, fehler


def test_heute_im_haus_und_alle_hinweise(browser):
    ctx, pg, fehler = _tablet(browser)
    pg.locator(".tmwdh .li button").first.click()
    k = pg.locator("sw-blatt.n2pnb [data-act=n2pnzu]")
    expect(k).to_be_visible()
    k.click()   # liegt über der Wand
    pg.locator("[data-act=tm2wdh]").click()
    expect(pg.locator(".tmwda .tm2h1").first).to_be_visible()
    assert pg.locator(".tmwda .tm2h1").count() == pg.evaluate("() => el._hzVis(el._hzHints()).length")
    ctx.close()
    assert not fehler, fehler


def test_umschalten_auf_modulkacheln(browser):
    ctx, pg, fehler = _tablet(browser)
    pg.evaluate("() => { const c = el._tmC.bind(el); el._tmC = () => ({ ...c(), start: 'tiles' }); el._render(); }")
    expect(pg.locator(".tmwd")).to_have_count(0)
    expect(pg.locator(".tm2grid")).to_have_count(1)
    ctx.close()
    assert not fehler, fehler


def test_ruhebild_haus_und_uhr(browser):
    ctx, pg, fehler = _tablet(browser)
    pg.evaluate("() => { el._tmSleep = true; el._render(); }")
    expect(pg.locator(".tmwdn [data-tmclk]")).to_be_visible()
    assert "img/glas/" in pg.evaluate("() => el.shadowRoot.querySelector('.tmwdn .bi').style.backgroundImage")
    pg.mouse.click(300, 300)
    assert pg.evaluate("() => el._tmSleep") is False
    pg.evaluate("() => { const c = el._tmC.bind(el); el._tmC = () => ({ ...c(), rest: 'clock' }); el._tmSleep = true; el._render(); }")
    expect(pg.locator(".tmwdn")).to_have_count(0)
    ctx.close()
    assert not fehler, fehler


def test_rahmen_der_normalen_ansicht_scheint_nicht_durch(browser):
    ctx, pg, fehler = _tablet(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-huelle').hasAttribute('ohne-rahmen')")
    ctx.close()
    assert not fehler, fehler
