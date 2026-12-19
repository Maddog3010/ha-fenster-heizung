"""next2 N2.1: Hülle und Router – jede Seite hat eine Adresse, Zurück funktioniert, alle Module erreichbar wie vorher."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

PREFIX = "/strom-waerme"
# Home Assistant nachgebaut: Adresse → route am Panel (bei location-changed und popstate)
HA = """(prefix) => {
  window.__routen = [];
  const setze = () => { const p = location.pathname; if (!p.startsWith(prefix)) return; const r = { prefix, path: p.slice(prefix.length) }; window.__routen.push(r.path); el.route = r; };
  window.addEventListener('location-changed', setze);
  window.addEventListener('popstate', setze);
  window.__haSetze = setze;
}"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, pfad=""):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate("(p) => history.replaceState(null, '', p)", PREFIX + pfad)
    pg.evaluate(HA, PREFIX)
    pg.evaluate("() => window.__haSetze()")
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def test_huelle_umschliesst_inhalt(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-huelle > #main') && el.shadowRoot.querySelector('#main').children.length > 0")
    assert pg.evaluate("() => swNext2.stufe") == "N2.1"
    assert not fehler, fehler
    ctx.close()


def test_adresse_folgt_der_seite_und_zurueck(browser):
    ctx, pg, fehler = _seite(browser)
    start = pg.evaluate("() => el._mdActive()")
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/m/{start}", "erste Seite bekommt ihre Adresse (ersetzt, kein neuer Eintrag)"
    laenge = pg.evaluate("() => history.length")
    pg.evaluate("() => { window.__hu = el.shadowRoot.querySelector('sw-huelle'); }")
    ziel = pg.evaluate("(s) => el._mdList().map((m) => m.id).find((i) => i !== s)", start)
    pg.evaluate("(k) => { el._mdActiveSet(k); el._render(); }", ziel)
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/m/{ziel}"
    assert pg.evaluate("() => history.length") == laenge + 1
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-huelle') === window.__hu"), "Rahmen bleibt beim Seitenwechsel stehen"
    pg.evaluate("() => { el._stOpen = true; el._render(); }")
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/start"
    # Zurück im Browser: wieder das Modul, dann das erste
    pg.go_back(); pg.wait_for_timeout(300)
    assert pg.evaluate("() => [el._stOpen, el._mdActive(), location.pathname]") == [False, ziel, f"{PREFIX}/m/{ziel}"]
    pg.go_back(); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._mdActive()") == start
    pg.go_forward(); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._mdActive()") == ziel
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-huelle').hasAttribute('ohne-rahmen')") is False
    assert not fehler, fehler
    ctx.close()


def test_link_oeffnet_seite_direkt(browser):
    ctx, pg, fehler = _seite(browser, "/m/en")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._mdActive(), location.pathname]") == ["en", f"{PREFIX}/m/en"]
    ctx.close()
    ctx, pg, fehler = _seite(browser, "/start")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._stOpen") is True
    ctx.close()


def test_unbekannte_adresse_bleibt_harmlos(browser):
    ctx, pg, fehler = _seite(browser, "/m/gibtsnicht")
    pg.wait_for_timeout(200)
    aktiv = pg.evaluate("() => el._mdActive()")
    assert aktiv != "gibtsnicht" and pg.evaluate("() => location.pathname") == f"{PREFIX}/m/{aktiv}"
    assert not fehler, fehler
    ctx.close()


def test_alle_module_erreichbar_wie_vorher(browser):
    ctx, pg, fehler = _seite(browser)
    ids = pg.evaluate("() => el._mdList().map((m) => m.id)")
    assert len(ids) >= 10
    for k in ids:
        pg.evaluate("(p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed')); }", f"{PREFIX}/m/{k}")
        pg.wait_for_timeout(120)
        r = pg.evaluate("() => [el._mdActive(), el.shadowRoot.querySelector('#main').innerHTML.length]")
        assert r[0] == k and r[1] > 200, (k, r)
    for art, flag in (("labs", "_labOpen"), ("lounge", "_loOpen"), ("start", "_stOpen")):
        pg.evaluate("(p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed')); }", f"{PREFIX}/{art}")
        pg.wait_for_timeout(150)
        assert pg.evaluate(f"() => el.{flag}") is True, art
    assert not fehler, fehler
    ctx.close()


def test_router_pfade(browser):
    ctx, pg, fehler = _seite(browser)
    r = pg.evaluate("""() => { const f = swNext2.huelle.seiteAusPfad;
      return [f(''), f('/'), f('/m/en'), f('/m/EN'), f('/start'), f('/start/x'), f('/m/en?x=1'), f('/irgendwas')]; }""")
    assert r == [None, None, {"art": "modul", "id": "en"}, None, {"art": "start"}, None, {"art": "modul", "id": "en"}, None]
    ctx.close()
