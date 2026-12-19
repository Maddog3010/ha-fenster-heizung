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
    assert pg.evaluate("() => swNext2.stufe") == "N2.2"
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
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/einstellungen"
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
    ctx, pg, fehler = _seite(browser, "/einstellungen")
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
    for art, flag in (("labs", "_labOpen"), ("lounge", "_loOpen"), ("einstellungen", "_stOpen"), ("store", "_igOpen")):
        pg.evaluate("(p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed')); }", f"{PREFIX}/{art}")
        pg.wait_for_timeout(150)
        assert pg.evaluate(f"() => el.{flag}") is True, art
    assert not fehler, fehler
    ctx.close()


def test_router_pfade(browser):
    ctx, pg, fehler = _seite(browser)
    r = pg.evaluate("""() => { const f = swNext2.huelle.seiteAusPfad;
      return [f(''), f('/'), f('/m/en'), f('/m/EN'), f('/einstellungen'), f('/einstellungen/x'), f('/m/en?x=1'), f('/irgendwas'), f('/store')]; }""")
    assert r == [None, None, {"art": "modul", "id": "en"}, None, {"art": "einstellungen"}, None, {"art": "modul", "id": "en"}, None, {"art": "store"}]
    ctx.close()


# ---------------------------------------------------------------- N2.2 Seitenleiste am Desktop
LEISTE = "el.shadowRoot.querySelector('sw-seitenleiste')"


def _eintraege(pg):
    return pg.evaluate(f"""() => [...{LEISTE}.shadowRoot.querySelectorAll('.e')].map((e) => e.querySelector('.t').textContent + (e.classList.contains('on') ? '*' : '') + (e.querySelector('em') ? '•' : ''))""")


def test_leiste_ab_1000_px_und_banner_verschlankt(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "en")
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is True
    assert pg.evaluate(f"() => getComputedStyle({LEISTE}).display") != "none"
    e = _eintraege(pg)
    assert e[0] == "Heute" and "Energie*" in e and e[-5].startswith("Alle") and e[-4:] == ["Labs", "Store", "Einstell.", "Max"]
    fav = pg.evaluate("() => el._mrFavs(el._mdList().map((m) => m.id))")
    assert len([x for x in e if x.rstrip("*•") in pg.evaluate("(f) => f.map((k) => el._mdList().find((m) => m.id === k).short)", fav)]) == len(fav), "dieselben Favoriten wie im Banner"
    # Banner: Modulleiste und die Knöpfe der Leiste ausgeblendet, Tablet-Modus und Glocke bleiben
    sichtbar = pg.evaluate("""() => Object.fromEntries(['.mrf', '.bar .mrlab', '.bar .mrsto', '.bar .mrall', '.bar [data-act=mdst]', '.bar .spnb', '.bar [data-act=tmopen]', '.bar .mrbell']
      .map((q) => { const x = el.shadowRoot.querySelector('#main ' + q); return [q, !!x && getComputedStyle(x).display !== 'none']; }))""")
    assert sichtbar == {".mrf": False, ".bar .mrlab": False, ".bar .mrsto": False, ".bar .mrall": False, ".bar [data-act=mdst]": False, ".bar .spnb": False, ".bar [data-act=tmopen]": True, ".bar .mrbell": True}
    assert not fehler, fehler
    ctx.close()


def test_leiste_schmal_aus_und_banner_wie_bisher(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is False
    assert pg.evaluate(f"() => getComputedStyle({LEISTE}).display === 'none' || {LEISTE}.getBoundingClientRect().width === 0")
    ctx.close()
    ctx = browser.new_context(viewport={"width": 990, "height": 700})
    pg = ctx.new_page(); pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML)); pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(U.PANEL)); pg.evaluate(U.HASS_JS, [U.VERSION]); pg.wait_for_timeout(1200)
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is False
    pg.set_viewport_size({"width": 1200, "height": 700}); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is True, "Breite ändert sich → Leiste kommt"
    ctx.close()


def test_leiste_navigiert_wie_die_knoepfe(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "en")
    klick = lambda t: pg.evaluate(f"(t) => [...{LEISTE}.shadowRoot.querySelectorAll('.e')].find((e) => e.querySelector('.t').textContent === t).click()", t)  # noqa: E731
    klick("Heute"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._mdActive(), location.pathname]") == ["st", f"{PREFIX}/m/st"]
    assert _eintraege(pg)[0] == "Heute*"
    klick("Store"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._igOpen, location.pathname]") == [True, f"{PREFIX}/store"]
    assert "Store*" in _eintraege(pg)
    klick("Einstell."); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._stOpen, location.pathname]") == [True, f"{PREFIX}/einstellungen"]
    klick("Labs"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._labOpen") is True
    # Modul, das kein Favorit ist: erscheint unter dem Strich als aktiv
    pg.evaluate("() => { el._labOpen = false; el._mdActiveSet('wx'); el._render(); }"); pg.wait_for_timeout(200)
    assert "Wetter*" in _eintraege(pg)
    alle = [x for x in _eintraege(pg) if x.startswith("Alle")][0]
    klick(alle); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._mrAllOpen") is True and pg.evaluate("() => !!el.shadowRoot.querySelector('#main .mrcols')")
    klick(alle); pg.wait_for_timeout(200)
    klick("Store"); pg.wait_for_timeout(200)
    klick(alle); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._igOpen, !!el.shadowRoot.querySelector('#main .mrcols')]") == [False, True], "„Alle“ auch aus dem Store heraus"
    assert not fehler, fehler
    ctx.close()


def test_leiste_einklappen_bleibt_gespeichert(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate(f"() => {LEISTE}.getBoundingClientRect().width") == 88
    pg.evaluate(f"() => {LEISTE}.shadowRoot.querySelector('.zu').click()"); pg.wait_for_timeout(400)
    assert pg.evaluate(f"() => [{LEISTE}.getBoundingClientRect().width, localStorage.getItem('sw_n2_leiste_klein')]") == [64, "1"]
    assert pg.evaluate(f"() => getComputedStyle({LEISTE}.shadowRoot.querySelector('.e .t')).display") == "none"
    ctx.close()


def test_leiste_meldungspunkt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._hzHints = () => [{ mod: 'ev', c: 'wa', t: 'Auto lädt nicht' }]; el._render(); }"); pg.wait_for_timeout(200)
    assert "E-Auto•" in _eintraege(pg)
    ctx.close()
