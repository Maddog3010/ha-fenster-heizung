"""next2 N4.15: Saugroboter (Addon-Vertrag der Schablone)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ADDON = (pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "addons" / "saugroboter" / "www" / "panel.js").read_text(encoding="utf-8")

MOCK = """async (src) => {
  const S = Object.assign({}, window.__states);
  const L = (id, st, br) => { S[id] = { entity_id: id, state: st, attributes: { friendly_name: id.split('.')[1].replace(/_/g, ' '), supported_color_modes: ['brightness'], brightness: br }, last_changed: new Date(Date.now() - 3600e3).toISOString(), last_updated: new Date().toISOString() }; };
  L('light.wohnzimmer_decke', 'on', 180); L('light.wohnzimmer_steh', 'on', 90); L('light.kueche', 'off', 0); L('light.bad', 'on', 255); L('light.flur', 'off', 0);
  window.__states = S; el.hass = window.__mkHass(S);
  el._ad = { d: { addons: [{ id: 'saugroboter', mid: 'sr', n: 21, name: 'Saugroboter', short: 'Saugroboter', icon: 'robot', tag: '', status: 'on', stage: 'dev', version: '0.1.2', build: 4, installed: true, desc: '', summary: {} }] } };
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const mod = await import(url);
  const def = mod.default(el._adApi());
  if (typeof def.mixin === 'function') { const P = Object.getPrototypeOf(el); Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== 'constructor').forEach((n) => { P[n] = def.mixin.prototype[n]; }); }
  el._adDefs = { saugroboter: def };
  el._adX = { saugroboter: { d: { now: Date.now() / 1000, robots: [
      { ent: 'vacuum.rocky', name: 'Rocky', state: 'cleaning', st_txt: 'Reinigt', battery: 62, prog: 40, room: 'kueche', min: 12, m2: 18, caps: { locate: true }, parts: [{ name: 'Hauptbürste', pct: 72 }], mapped: ['kueche', 'flur'], run: null },
      { ent: 'vacuum.robbi', name: 'Robbi', state: 'docked', st_txt: 'In der Station', battery: 100, caps: { locate: false }, parts: [], mapped: ['bad'], run: null }],
    areas: [{ id: 'kueche', name: 'Küche', st: 'ok', ratio: 0.3, live: true, robs: ['vacuum.rocky'] }, { id: 'flur', name: 'Flur', st: 'due', ratio: 1.2, live: false, robs: ['vacuum.rocky'] }, { id: 'bad', name: 'Bad', st: 'ok', ratio: 0.5, live: false, robs: ['vacuum.robbi'] }],
    stats: { n: 5, m2: 120 }, week: [], runs: [], all_vac: ['vacuum.rocky', 'vacuum.robbi'], all_areas: [{ id: 'kueche', name: 'Küche' }, { id: 'flur', name: 'Flur' }, { id: 'bad', name: 'Bad' }],
    cfg: { main: 'auto', robots: {}, areas: {}, notify: { to: [], stuck: true, done: false } } }, ts: Date.now() + 1e10, busy: false, tab: 'now', sel: [], stab: 'rob' } };
  try { el._mdState().on.saugroboter = true; el._mdState().on.sr = true; } catch (_) {}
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
    U.zeige(pg, "sr")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ad-saugroboter')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Sauber", "Roboter", "Fahrten", "Fläche"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2adk .srrob').length") == 2
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2adst .srseg button').length") == 3
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, _ = _seite(browser)
    pg.evaluate("() => el._act('adxa', { dataset: { ad: 'saugroboter', a: 'settings' } })")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ad-saugroboter') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()
