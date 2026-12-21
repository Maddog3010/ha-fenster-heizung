"""next2 N4.8: Modul 16 Solar-Prognose in der Schablone."""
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
  const nowH = new Date().getHours();
  const bell = (h, pk, c) => Math.max(0, pk * Math.exp(-Math.pow((h + 0.5 - c) / 3.1, 2)));
  const hours = Array.from({ length: 11 }, (_, i) => [i + 8, Math.round(bell(i + 8, 2.6, 12.6) * 100) / 100]).filter((x) => x[1] > 0.02);
  const hoursTm = Array.from({ length: 10 }, (_, i) => [i + 8, Math.round(bell(i + 8, 3.2, 12.8) * 100) / 100]).filter((x) => x[1] > 0.02);
  const sum = (l) => l.reduce((a, x) => a + x[1], 0);
  const actH = hours.filter((x) => x[0] < nowH).map(([h, v]) => [h, Math.round(v * (h < 10 ? 0.86 : 1.08) * 100) / 100]);
  const got = actH.reduce((a, x) => a + x[1], 0) || 0.9;
  const dd = (k) => { const d = new Date(Date.now() - k * 86400e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const hist = [[6.4, 5.9], [4.1, 4.6], [2.2, 1.7], [7.0, 6.8], [5.5, 6.1], [3.3, 2.9], [6.1, 5.8]].map(([f, a], i) => ({ d: dd(7 - i), f, a }));
  const best = { from: 11, to: 14, kwh: 6.3 };
  const d = { found: true, src: 'Forecast.Solar', via: 'energy', fetched: Date.now() / 1000 - 900, days: 142, today: sum(hours), today_f: sum(hours) * 0.98, tomorrow: sum(hoursTm), got, now_h: nowH, has_act: true,
    hours, hours_tm: hoursTm, hours_f: hours.map(([h, v]) => [h, v * 0.98]), act_h: actH, hist, dev: -4.2, corr: null, corr_n: 5, best, best_day: 'today', sites: ['Süddach', 'Ostdach'],
    site_sums: [{ n: 'Süddach', t: 5.1, m: 6.2, svc: 'Forecast.Solar', h: hours.map(([h, v]) => [h, v * 0.7]) }, { n: 'Ostdach', t: 2.2, m: 2.6, svc: 'Forecast.Solar', h: hours.map(([h, v]) => [h, v * 0.3]) }],
    need: {}, cfg: { act: '', look: 'new' }, cands: [] };
  el._spD = { ts: Date.now() + 1e10, d };
  try { const m = el._mdState(); m.on.sp = true; m.on.gs = true; m.on.ev = true; m.on.ww = true; m.gs = { devices: [{ id: 'g1', name: 'Waschmaschine', typ: 'wasch' }, { id: 'g2', name: 'Spülmaschine', typ: 'spuel' }], notify: [] }; } catch (_) {}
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
    U.zeige(pg, "sp")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2sp')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2sp').getAttribute('satz')").startswith("Heute")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Heute erwartet", "Heute bisher", "Morgen", "Treffsicherheit"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.spban')"), "kein alter Banner"
    assert pg.evaluate("() => ['.spch', '.spseg'].every((s) => !!el.shadowRoot.querySelector('sw-modulseite.n2sp ' + s))")
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2sp').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true }))")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !!el._modal && el._modal.type === 'spset'")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    ctx.close()


def test_ohne_prognose_einfache_seite(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._spD = { ts: Date.now() + 1e10, d: { found: false, cfg: { look: 'new' } } }; el._render(); }")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2sp').getAttribute('satz')") == "Noch keine Prognose."
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    """Modul-Schema R12 (N6.7a): jede Modulseite auch am iPhone – schmaler Kopf, nichts ragt seitlich heraus."""
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => el.shadowRoot.getElementById('main').scrollWidth") <= 392
    assert not fehler, fehler
    ctx.close()
