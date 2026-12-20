"""next2 N4.14: Müllabfuhr (Addon) in der Schablone."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ADDON = (pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "addons" / "muell" / "www" / "panel.js").read_text(encoding="utf-8")

MOCK = """async (src) => {
  const S = Object.assign({}, window.__states);

  window.__states = S; el.hass = window.__mkHass(S);
  el._ad = { d: { addons: [{ id: 'muell', mid: 'mu', n: 17, name: 'Müllabfuhr', short: 'Müllabfuhr', icon: 'trash', tag: '', status: 'on', stage: 'stabil', version: '1', build: 1, installed: true, desc: '', summary: {} }] } };
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const mod = await import(url);
  const def = mod.default(el._adApi());
  if (typeof def.mixin === 'function') { const P = Object.getPrototypeOf(el); Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== 'constructor').forEach((n) => { P[n] = def.mixin.prototype[n]; }); }
  el._adDefs = { muell: def };
  el._muD = { d: { on: true, cal: true, today: '2026-12-19', ev: [], bins: [
    { k: 'rest', name: 'Restmüll', color: '#6b7280', img: '', state: 'today', next: '2026-12-19', days: 0 },
    { k: 'bio', name: 'Biotonne', color: '#16a34a', img: '', state: 'soon', next: '2026-12-20', days: 1 },
    { k: 'gelb', name: 'Gelber Sack', color: '#eab308', img: '', state: 'ok', next: '2026-12-29', days: 10 },
    { k: 'papier', name: 'Papier', color: '#2563eb', img: '', state: 'done', next: '2027-01-05', days: 17 }],
    cfg: { time: '19:00', push: { on: true, to: [] }, kinds: [] }, notes: [], month: { y: 2026, m: 12, today: 19, d: {} } }, ts: Date.now() + 1e10 };
  try { el._mdState().on.muell = true; el._mdState().on.mu = true; } catch (_) {}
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
    pg.evaluate(MOCK, ADDON)
    U.zeige(pg, "mu")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2mu')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Nächste Abholung", "Tonnen", "Draußen", "Erinnerung"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2muk .mut2').length") == 4
    assert "Heute wird abgeholt" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2mu').getAttribute('satz')") or "Restmüll" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2mu').getAttribute('satz')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_laden_zeigt_satz(browser):
    ctx, pg, _ = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK, ADDON)
    pg.evaluate("() => { el._muD = { d: {}, ts: Date.now() + 1e10 }; }")
    U.zeige(pg, "mu")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2mu').getAttribute('satz')") == "Die Abholtermine werden geladen."
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2mu') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()
