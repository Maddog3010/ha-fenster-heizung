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


@pytest.mark.parametrize("modul", ["st", "ra", "pn", "en", "be"])
def test_leiste_unten(handy, modul):
    """N13b: Heute, Räume, Module, Plan, Mehr – über dem Home-Strich, groß genug, die offene Seite ist markiert."""
    U.zeige(handy, modul)
    handy.evaluate("() => el._render()")
    k = handy.locator(".n2nav button")
    assert k.all_inner_texts() == ["Heute", "Räume", "Module", "Plan", "Mehr"]
    for i in range(5):
        r = k.nth(i).bounding_box()
        assert r["height"] >= 44 and r["width"] >= 44 and r["y"] + r["height"] <= handy.viewport_size["height"] - UNTEN * .5, r
    da = handy.locator(".n2nav [aria-current=page]").get_attribute("data-k")
    assert da == {"st": "st", "ra": "ra", "pn": "pn", "en": "mod", "be": "mehr"}[modul]
    assert handy.locator("[data-act=mdrmore]").count() == 0 or not handy.locator("[data-act=mdrmore]").is_visible()


def test_leiste_unten_fuehrt_ueberall_hin(handy):
    U.zeige(handy, "en")
    handy.evaluate("() => { el._render(); window.scrollTo(0, 900); }")
    for k in ("ra", "pn", "st"):
        handy.locator(f".n2nav [data-k={k}]").click()
        assert handy.evaluate("() => el._mdActive()") == k
    handy.locator(".n2nav [data-k=mod]").click()
    expect(handy.locator(".sheet.n2mw[aria-label='Modul wechseln']")).to_be_visible()
    handy.evaluate("() => { el._modal = null; el._renderModal(); }")
    handy.locator(".n2nav [data-k=mehr]").click()
    m = handy.locator(".sheet[aria-label=Mehr]")
    texte = m.locator(".n2mwk span").all_inner_texts()
    assert {"Bericht", "Ziele", "Mitteilungen", "Suchen", "Einstellungen", "Labs", "Store"} <= set(texte), texte
    m.locator("[data-act=n2bego][data-k=z]").click()
    assert handy.evaluate("() => [el._mdActive(), el._beS().tab]") == ["be", "z"]
    expect(m).to_have_count(0)


def test_mehr_oeffnet_einstellungen_und_schliesst_sich(handy):
    U.zeige(handy, "st")
    handy.evaluate("() => el._render()")
    handy.locator(".n2nav [data-k=mehr]").click()
    handy.evaluate("() => { el._t0 = 0; }")   # „Einstellungen“ nimmt kurz nach dem Start keine Klicks an, die Uhr steht im Test
    handy.locator(".sheet[aria-label=Mehr] [data-act=mdst]").click()
    assert handy.evaluate("() => el._stOpen") is True
    expect(handy.locator(".sheet[aria-label=Mehr]")).to_have_count(0)
    expect(handy.locator(".n2nav [aria-current=page]")).to_have_attribute("data-k", "mehr")


def test_leiste_weg_beim_anpassen_und_letzte_karte_frei(handy):
    _anpassen(handy, "st")
    expect(handy.locator(".n2nav")).to_have_count(0)
    handy.evaluate("() => { el._edit = false; el._render(); window.scrollTo(0, 1e6); }")
    handy.wait_for_timeout(300)
    unten = handy.evaluate("() => Math.max(...[...el.shadowRoot.querySelectorAll('#main .wrap .card')].map((c) => c.getBoundingClientRect().bottom))")
    assert unten <= handy.locator(".n2nav").bounding_box()["y"], unten


def test_favoriten_am_handy_aendern(handy):
    U.zeige(handy, "en")
    handy.evaluate("() => el._render()")
    handy.locator(".n2nav [data-k=mod]").click()
    handy.locator("[data-act=n2mwfav]").click()
    vor = handy.evaluate("() => el._mrFavs(el._mdList().map((m) => m.id))")
    handy.locator(f".n2mwg >> nth=-1 >> .n2mwk[data-k={vor[0]}]").click()
    assert vor[0] not in handy.evaluate("() => el._mrFavs(el._mdList().map((m) => m.id))")
    handy.locator(f".n2mwg >> nth=-1 >> .n2mwk[data-k={vor[0]}]").click()
    assert vor[0] in handy.evaluate("() => el._mrFavs(el._mdList().map((m) => m.id))")
    assert handy.evaluate("() => el._mdActive()") == "en"
