"""next2 N4.8: Modul 0 Haus & Grundriss in der Schablone."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """() => {
  const S = Object.assign({}, window.__states);
  window.__states = S; el.hass = window.__mkHass(S);
  const R = (id, fl, x, y, w, h, n) => ({ id, fl, t: 'r', x, y, w, h, n });
  const W = (id, fl, x, y, x2, y2) => ({ id, fl, t: 'w', x, y, x2, y2 });
  const items = [
    R('r1', 'eg', 0, 0, 260, 180, 'Wohnzimmer'), R('r2', 'eg', 260, 0, 160, 110, 'Küche'), R('r3', 'eg', 260, 110, 160, 70, 'Flur'), R('r4', 'eg', 420, 0, 100, 180, 'Bad'),
    R('r5', 'og', 0, 0, 200, 180, 'Schlafzimmer'), R('r6', 'og', 200, 0, 170, 180, 'Kinderzimmer'), R('r7', 'og', 370, 0, 150, 180, 'Büro'),
    ...['eg', 'og'].flatMap((f) => [W(f + 'w1', f, 0, 0, 520, 0), W(f + 'w2', f, 520, 0, 520, 180), W(f + 'w3', f, 520, 180, 0, 180), W(f + 'w4', f, 0, 180, 0, 0)]),
    { id: 'd1', fl: 'eg', t: 'd', x: 260, y: 140, r: 0 }, { id: 'd2', fl: 'eg', t: 'd', x: 420, y: 60, r: 90 }, { id: 'f1', fl: 'eg', t: 'f', x: 100, y: 0, r: 0 }, { id: 'f2', fl: 'og', t: 'f', x: 80, y: 0, r: 0 },
    { id: 'm1', fl: 'eg', t: 'm', x: 120, y: 90, e: 'binary_sensor.rauch_wz' }, { id: 'm2', fl: 'og', t: 'm', x: 90, y: 90, e: 'binary_sensor.rauch_sz' },
    { id: 'l1', fl: 'eg', t: 'l', x: 160, y: 60, e: 'light.decke', k: 'decke' }, { id: 'l2', fl: 'eg', t: 'l', x: 330, y: 50, e: 'light.kueche', k: 'decke' }];
  const plan = { floors: [{ id: 'eg', n: 'EG' }, { id: 'og', n: 'OG' }], bg: {}, items };
  const d = { plan, rooms: { r1: 'wohnzimmer', r2: 'kueche', r5: 'schlafzimmer' }, stats: { rooms: 7, layers: { sf: 2, licht: 2 } }, meta: { since: '2026-11-20T10:00:00', src: 'sf', copy_until: '2027-02-18T10:00:00', changed: '2026-12-10T18:20:00', by: 'gr' }, users: ['fh', 'sf', 'li'], lock: null, hist: [] };
  el._grS = { d, ts: Date.now() + 1e10, busy: false, err: false };
  try { const m = el._mdState(); m.on.gr = true; m.on.sf = true; m.on.li = true; m.on.fh = true; } catch (_) {}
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


def _seite(browser, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    U.zeige(pg, "gr")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2gr')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2gr').getAttribute('satz')").startswith("2 Etagen")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Etagen", "Räume", "Melder", "Lampen"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.grh, .grt')"), "kein alter Kopf und keine alten Reiter"
    assert pg.evaluate("() => ['.grv svg', '[data-act=grxedit]', '.grtab, .grrm, table'].every((s) => !!el.shadowRoot.querySelector('sw-modulseite.n2gr ' + s))")
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2gr').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true }))")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !!el._modal && el._modal.type === 'grxset'")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#modal .n2bltabs button')].map((b) => b.textContent)") == ["Einstellungen", "Sichern & Einlesen"]
    ctx.close()


def test_baukasten_bleibt_werkzeugseite(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._sfEd = { plan: JSON.parse(JSON.stringify(el._grPlan())), sel: '', tool: 'select', host: 'gr', from: 'gr' }; el._render(); }")
    pg.wait_for_timeout(500)
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2gr')"), "Baukasten ohne Schablone"
    assert not pg.evaluate("() => el.hasAttribute('n2mod')")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.sfpl.edit')")
    ctx.close()


def test_ohne_plan_einfache_seite(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._grS.d = { ...el._grS.d, plan: { floors: [{ id: 'eg', n: 'EG' }], bg: {}, items: [] }, stats: { rooms: 0 } }; el._render(); }")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2gr').getAttribute('satz')").startswith("Noch kein Grundriss")
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    """Modul-Schema R12 (N6.7a): jede Modulseite auch am iPhone – schmaler Kopf, nichts ragt seitlich heraus."""
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => el.shadowRoot.getElementById('main').scrollWidth") <= 392
    assert not fehler, fehler
    ctx.close()
