"""next2 N4.7: Modul 9 Wetter & Warnungen in der Schablone."""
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
  const st = (id, s, a) => { S[id] = { entity_id: id, state: String(s), attributes: a || {}, last_changed: new Date().toISOString(), last_updated: new Date().toISOString() }; };
  st('weather.home', 'windy', { wind_speed: 38, wind_gust_speed: 52, temperature: 7.4 });
  st('sensor.aussen', 7.4, { unit_of_measurement: '°C', device_class: 'temperature' });
  window.__states = S; el.hass = window.__mkHass(S);
  const now = Date.now(), H = (i) => new Date(now + i * 3600e3).toISOString();
  const cfg = { warn: { storm: { on: true, kmh: 60, kmh3: 90 } } };
  const fc = Array.from({ length: 12 }, (_, i) => ({ t: H(i), wind: 30 + 6 * Math.sin(i / 2) + (i > 6 ? 18 : 0), temp: 7 - i * 0.3, cond: i > 7 ? 'rainy' : 'cloudy', w: i > 8 ? ['storm'] : [] }));
  const tl = { t: Array.from({ length: 48 }, (_, i) => H(i)), own: { storm: Array.from({ length: 48 }, (_, i) => (i > 8 && i < 15 ? 2 : 0)), rain: Array.from({ length: 48 }, (_, i) => (i > 20 && i < 26 ? 1 : 0)) }, off: [{ von: H(10), bis: H(20), stufe: 2, titel: 'Windböen', quelle: 'Deutscher Wetterdienst', vorab: false }] };
  const log = [{ t: H(-2), k: 'warn', x: 'Sturm Stufe 2 begann' }, { t: H(-1.5), k: 'act', x: 'Markise eingefahren' }, { t: H(-30), k: 'warn', x: 'Sturm Stufe 1 beendet' }];
  const vor = [{ id: 'v1', icon: 'battery', title: 'Akku vor dem Sturm laden', text: 'Bei Netzausfall bleibt das Haus versorgt.', btn: 'Jetzt laden' }, { id: 'v2', icon: 'window', title: 'Fenster schließen', text: 'Zwei Fenster sind offen.', btn: '', done: new Date(now - 600000).toISOString() }];
  const state = { warn: { storm: { a: false, ahead: H(9), ahead_lv: 2, lv: 1 } }, official: { level: 0 }, officials: [{ titel: 'Windböen', stufe: 2, quelle: 'Deutscher Wetterdienst', von: H(10), bis: H(20), gebiet: 'Kreis Beispielstadt', text: 'Es treten Sturmböen mit Geschwindigkeiten um 70 km/h auf.', vorab: false, kommt: true }], acts: {}, any: false };
  el._wxsD = { ts: Date.now() + 1e10, d: { cfg, state, fc, tl, log, vor, open: ['Küche'], cands: [] } };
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
    U.zeige(pg, "wx")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2wx')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2wx').getAttribute('satz')").startswith("Sturm wird erwartet")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Warnstufe", "Amtlich", "Draußen", "Vorwarnung"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.wxbn')"), "kein alter Banner"
    assert pg.evaluate("() => ['.wxtlw', '.wxvor', '.wxlog'].every((s) => !!el.shadowRoot.querySelector('sw-modulseite.n2wx ' + s))")
    assert not [f for f in fehler if "dwd" not in str(f).lower()], fehler
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2wx').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true, detail: {} }))")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el._modal && el._modal.type") == "wxset"
    assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').classList.contains('n2blatt')")
    ctx.close()


def test_anpassen_modus_behaelt_die_alte_seite(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._edit = true; el._render(); }")
    pg.wait_for_timeout(400)
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2wx')")
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => el.shadowRoot.getElementById('main').scrollWidth") <= 392
    ctx.close()
