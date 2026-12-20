"""next2 N4.6: Modul 2 Warmwasser & Zirkulation in der Schablone."""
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
  const st = (id, s, a) => { S[id] = { entity_id: id, state: String(s), attributes: a || {}, last_changed: new Date(Date.now() - 25 * 60000).toISOString(), last_updated: new Date().toISOString() }; };
  st('sensor.ww_o', 54.5, { unit_of_measurement: '°C' }); st('sensor.ww_m', 46, { unit_of_measurement: '°C' }); st('sensor.ww_u', 32, { unit_of_measurement: '°C' }); st('sensor.ww_r', 41, { unit_of_measurement: '°C' });
  st('switch.zirk', 'on', {}); st('switch.erzeuger', 'off', {}); st('switch.stab', 'off', {});
  window.__states = S; el.hass = window.__mkHass(S);
  const W = el._mdState().ww; Object.assign(W.ent, { top: 'sensor.ww_o', mid: 'sensor.ww_m', bot: 'sensor.ww_u', ret: 'sensor.ww_r', pump: 'switch.zirk', src: 'switch.erzeuger', rod: 'switch.stab' });
  W.size = 300; W.target = 50; W.pv.on = true;
  const now = Date.now(), start = now - 864e5, ser = (f) => Array.from({ length: 49 }, (_, i) => ({ s: String(f(i).toFixed(1)), lu: (start + i * 30 * 60000) / 1000 }));
  const on = (a, b) => [{ s: 'off', lu: start / 1000 }, { s: 'on', lu: (start + a * 36e5) / 1000 }, { s: 'off', lu: (start + b * 36e5) / 1000 }];
  el._wwH = { ts: Date.now() + 1e10, start, end: now, res: { 'sensor.ww_o': ser((i) => 48 + 8 * Math.sin(i / 7)), 'sensor.ww_m': ser((i) => 42 + 5 * Math.sin(i / 7)), 'sensor.ww_u': ser((i) => 30 + 3 * Math.sin(i / 7)), 'sensor.ww_r': ser((i) => 40 + 3 * Math.sin(i / 5)), 'switch.erzeuger': on(5, 7), 'switch.zirk': on(6, 8) } };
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
    U.zeige(pg, "ww")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ww')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ww').getAttribute('satz')").startswith("Bereit – oben im Speicher 54,5 °C, Soll")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Oben im Speicher", "Duschen", "Zirkulation", "Legionellenschutz"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.hero.mh')"), "kein alter Banner"
    assert pg.evaluate("() => ['.wwc', '.wwtkc, .wwtank, svg', '[data-act=wwmode]', '[data-act=wwboost]'].every((s) => !!el.shadowRoot.querySelector('sw-modulseite.n2ww ' + s))")
    assert not fehler, fehler
    ctx.close()


def test_tasten_und_zirkulation_funktionieren(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ww [data-act=wwmode][data-k=off]').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el._mdState().ww.circ.mode") == "off"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ww')")
    assert not fehler, fehler
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ww').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true, detail: {} }))")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el._modal && el._modal.type") == "wwset"
    assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').classList.contains('n2blatt')")
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => el.shadowRoot.getElementById('main').scrollWidth") <= 392
    assert not fehler, fehler
    ctx.close()


def test_nicht_eingerichtet_bleibt_die_bisherige_seite(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    U.zeige(pg, "ww")
    pg.wait_for_timeout(500)
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ww')")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.wwe')")
    ctx.close()
