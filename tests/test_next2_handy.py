"""next2 N6.7c – Handy: Modul wechseln aus der schmalen Kopfzeile, „Fertig“ beim Anpassen, Suche unter der Statusleiste."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import expect, sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

OBEN, UNTEN = 59, 34   # iPhone mit Dynamic Island


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture()
def handy(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    M.einrichten(pg)
    try:
        ctx.new_cdp_session(pg).send("Emulation.setSafeAreaInsetsOverride", {"insets": {"top": OBEN, "bottom": UNTEN}})
    except Exception as e:  # noqa: BLE001
        pytest.skip(f"Ränder lassen sich nicht nachstellen: {e}")
    yield pg
    assert not fehler, fehler
    ctx.close()


def _anpassen(pg, modul):
    U.zeige(pg, modul)
    pg.evaluate("() => { el._edit = true; el._render(); }")
    pg.wait_for_timeout(300)


@pytest.mark.parametrize("modul", ["st", "fh", "ww", "en", "gs"])
def test_fertig_sichtbar_und_beendet_anpassen(handy, modul):
    _anpassen(handy, modul)
    k = handy.locator(".n2edf [data-act=done]")
    r = k.bounding_box()
    h = handy.viewport_size["height"]
    assert r and r["height"] >= 44 and r["y"] + r["height"] <= h - UNTEN, r
    k.click()   # Playwright klickt nur, wenn nichts darüber liegt
    assert handy.evaluate("() => el._edit") is False
    expect(handy.locator(".n2edf")).to_have_count(0)


def test_letzte_karte_nicht_unter_der_leiste(handy):
    _anpassen(handy, "st")
    handy.evaluate("() => { const s = el._scrollEl && el._scrollEl(); (s || document.scrollingElement).scrollTop = 1e6; window.scrollTo(0, 1e6); }")
    handy.wait_for_timeout(300)
    d = handy.evaluate("() => { const r = el.shadowRoot, k = [...r.querySelectorAll('#main [data-n2k]')].pop().getBoundingClientRect(); return [k.bottom, r.querySelector('.n2edf').getBoundingClientRect().top]; }")
    assert d[0] <= d[1], d


def test_suche_beginnt_unter_der_statusleiste(handy):
    U.zeige(handy, "st")
    handy.evaluate("() => el.shadowRoot.querySelector('sw-suche').auf()")
    assert handy.locator("sw-suche input").bounding_box()["y"] >= OBEN
    zu = handy.locator("sw-suche button.zu")
    assert zu.inner_text() == "Schließen" and zu.bounding_box()["y"] >= OBEN
    zu.click()
    assert handy.evaluate("() => el.shadowRoot.querySelector('sw-suche').offen") is False


def test_suche_am_desktop_unveraendert(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate("() => el.shadowRoot.querySelector('sw-suche').auf()")
    assert pg.locator("sw-suche button.zu").inner_text() == "Esc"
    assert pg.locator("sw-suche .f").bounding_box()["width"] >= 640
    assert not fehler, fehler
    ctx.close()


def test_suche_folgt_der_tastatur(handy):
    U.zeige(handy, "st")
    handy.evaluate("() => { Object.defineProperty(window.visualViewport, 'height', { value: 480, configurable: true }); el.shadowRoot.querySelector('sw-suche').auf(); }")
    assert handy.locator("sw-suche .f").bounding_box()["height"] == 480


@pytest.mark.parametrize("modul", ["ev", "en", "ww", "wx", "gs"])
def test_modul_wechseln(handy, modul):
    U.zeige(handy, modul)
    handy.evaluate("() => el._render()")
    handy.wait_for_timeout(200)
    k = handy.locator("#main .n2mwb")
    assert k.count() == 1 and k.is_visible()
    assert handy.evaluate("() => { const b = el.shadowRoot.querySelector('#main .bar'); return b.scrollWidth <= b.clientWidth; }")
    b = handy.locator("#main .bar .brand b").first.bounding_box()
    handy.mouse.click(b["x"] + 20, b["y"] + b["height"] / 2)   # auch der Titel selbst öffnet die Auswahl
    blatt = handy.locator(".sheet.n2mw")
    assert blatt.is_visible()
    alle = handy.evaluate("() => el._mdList().filter((m) => !m.start).map((m) => m.id)")
    da = handy.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2mwg:last-child .n2mwk')].map((x) => x.dataset.k)")
    assert da == alle
    ziel = "fh" if modul != "fh" else "ww"
    blatt.locator(f".n2mwg >> nth=-1 >> .n2mwk[data-k={ziel}]").click()
    assert handy.evaluate("() => el._mdActive()") == ziel
    expect(blatt).to_have_count(0)


def test_auswahl_fuehrt_zu_heute_und_suche(handy):
    U.zeige(handy, "ev")
    handy.evaluate("() => el._render()")
    handy.locator("#main .n2mwb").click()
    handy.locator(".n2mwk[data-k=st]").click()
    assert handy.evaluate("() => el._mdActive()") == "st"
    expect(handy.locator("#main .n2mwb")).to_have_count(0)   # Startseite hat ihr Karussell
    U.zeige(handy, "ev")
    handy.evaluate("() => el._render()")
    handy.locator("#main .n2mwb").click()
    handy.locator(".n2mws").click()
    assert handy.evaluate("() => el.shadowRoot.querySelector('sw-suche').offen") is True


def test_mehr_auch_nach_dem_scrollen_sichtbar(handy):
    U.zeige(handy, "ww")
    handy.evaluate("() => { el._render(); window.scrollTo(0, 500); }")
    handy.wait_for_timeout(300)
    handy.locator("[data-act=mdrmore]").click()
    m = handy.locator(".mrmore2")
    expect(m).to_be_visible()
    r, k = m.bounding_box(), handy.locator("#main .bar").bounding_box()
    assert r["y"] >= k["y"] + k["height"] and r["y"] + r["height"] <= handy.viewport_size["height"], (r, k)
