"""next2 N4.14: Licht & Lampen (Addon) in der Schablone."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ADDON = (pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "addons" / "licht" / "www" / "panel.js").read_text(encoding="utf-8")

MOCK = """async (src) => {
  const S = Object.assign({}, window.__states);
  const L = (id, st, br) => { S[id] = { entity_id: id, state: st, attributes: { friendly_name: id.split('.')[1].replace(/_/g, ' '), supported_color_modes: ['brightness'], brightness: br }, last_changed: new Date(Date.now() - 3600e3).toISOString(), last_updated: new Date().toISOString() }; };
  L('light.wohnzimmer_decke', 'on', 180); L('light.wohnzimmer_steh', 'on', 90); L('light.kueche', 'off', 0); L('light.bad', 'on', 255); L('light.flur', 'off', 0);
  window.__states = S; el.hass = window.__mkHass(S);
  el._ad = { d: { addons: [{ id: 'licht', mid: 'li', n: 18, name: 'Licht & Lampen', short: 'Licht & Lampen', icon: 'lamp', tag: '', status: 'on', stage: 'stabil', version: '1', build: 1, installed: true, desc: '', summary: {} }] } };
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const mod = await import(url);
  const def = mod.default(el._adApi());
  if (typeof def.mixin === 'function') { const P = Object.getPrototypeOf(el); Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== 'constructor').forEach((n) => { P[n] = def.mixin.prototype[n]; }); }
  el._adDefs = { licht: def };
  el._liX = { d: { on: {}, today: { 'light.wohnzimmer_decke': 7200, 'light.bad': 1800 }, week: [], groups: {}, prefs: { view: 'rooms', optik: 'neu' }, areas: [], floors: {}, lamps: [], mode: '', ignored: [], errs: {} }, ts: Date.now() + 1e10, busy: false, err: '' };
  try { el._mdState().on.licht = true; el._mdState().on.li = true; } catch (_) {}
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
    U.zeige(pg, "li")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2li')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Lampen an", "Räume", "Heute", "Hinweise"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2lis .l3pill').length") == 3
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_ansicht_umschalten_bleibt_in_der_huelle(browser):
    ctx, pg, _ = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelector('.n2lis .l3pill.sel').dataset.k") == "rooms"
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2li') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()
