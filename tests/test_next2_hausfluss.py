"""next2 N4.3: Modul 19 Hausfluss in der Schablone – Fluss-Bild als Hauptbild (breit), Zeitreise, Strom-Reiter."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """(tab) => {
  const S = Object.assign({}, window.__states), add = (id, v, u) => { S[id] = { entity_id: id, state: String(v), attributes: { unit_of_measurement: u, friendly_name: id }, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z' }; };
  add('sensor.pv', 3200, 'W'); add('sensor.netz', 1400, 'W'); add('sensor.akku', 980, 'W'); add('sensor.soc', 76, '%'); add('sensor.wp', 450, 'W'); add('sensor.wm', 1850, 'W'); add('sensor.ev', 0, 'W'); add('sensor.ww', 0, 'W');
  window.__states = S; el.hass = window.__mkHass(S);
  const B = (o) => Object.assign({ on: true, color: '', top: '', bottom: '', left: '', right: '', top_label: '', bottom_label: '', left_label: '', right_label: '', power_to_node: '', power_to_house: '', invert: false, run_w: 10, pct: '', status: '', src: '' }, o);
  el._efxSp = () => true; el._efxLoad = () => {}; el._efxLive = () => null; el._efT = tab;
  el._efxD = { cfg: { hero: { show: true }, banner: 'band', theme: 'nacht', shape: 'kachel', mobile: 'fluss', look: { view: 'neu' }, hub: { on: true, name: 'Haus', image: 'hd:house', color: '', ring: true, top: '', bottom: '', left: '', right: '', calc: 'total', chips: [] },
    nodes: { top_1: B({ name: 'Solar', image: 'hd:pvRoof', flow: 'supply', power: 'sensor.pv' }), top_2: B({ name: 'Netz', image: 'hd:grid', flow: 'both', power: 'sensor.netz' }),
      left_1: B({ name: 'Akku', image: 'hd:battery', flow: 'both', power: 'sensor.akku', pct: 'sensor.soc' }), left_2: B({ name: 'E-Auto', image: 'hd:car', flow: 'consume', power: 'sensor.ev' }),
      right_1: B({ name: 'Wärmepumpe', image: 'hd:heatpump', flow: 'consume', power: 'sensor.wp' }), right_2: B({ name: 'Waschmaschine', image: 'hd:washer', flow: 'consume', power: 'sensor.wm' }) } } };
  el._efxCfgC = null;
  const bars = []; for (let i = 0; i < 96; i++) { const h = i / 4, sun = Math.max(0, Math.sin((h - 7.5) / 9 * Math.PI)) * 1.05; const u = h <= 9.7 ? 0.12 + (h > 6.5 && h < 8 ? 0.35 : 0) : 0, pv = Math.min(u, h <= 9.7 ? sun : 0); bars.push({ gen: h <= 9.7 ? sun : 0, use: u, pv, bat: h < 7 ? u * .5 : 0, net: Math.max(0, u - pv - (h < 7 ? u * .5 : 0)), oth: 0 }); }
  el._efxConsList = () => [{ p: 'right_1', n: el._efxD.cfg.nodes.right_1, kwh: 3.2, pv: 2.1, bat: 0.4, net: 0.7, src: 'pow' }, { p: 'right_2', n: el._efxD.cfg.nodes.right_2, kwh: 1.1, pv: 0.9, bat: 0, net: 0.2, src: 'gs' }];
  el._efxStatLoad = () => ({ any: true, bars, tot: { gen: 9.8, bat: 1.9, imp: 2.4, use: 8.6, chg: 2.1, exp: 3.1, pv: 4.3, net: 2.4, oth: 0, pvBat: 1.6, pvExp: 3.1, netBat: 0.5 }, cons: { right_1: { kwh: 3.2 }, right_2: { kwh: 1.1 } }, events: [] });
}"""
MS = "el.shadowRoot.querySelector('sw-modulseite.n2ef')"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, tab="now", groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK, tab)
    U.zeige(pg, "ef")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(700)
    return ctx, pg, fehler


def test_jetzt_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate(f"() => !!{MS}")
    assert pg.evaluate(f"() => {MS}.satz").startswith("Gerade 3,2 kW Sonne – das Haus braucht 820 W, 1,4 kW gehen ins Netz")
    werte = pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ef sw-bilanz').werte.map((w) => [w.titel, w.wert, w.einheit])")
    assert werte == [["Sonne jetzt", "3,2", "kW"], ["Haus jetzt", "820", "W"], ["Netz", "1,4", "kW"], ["Akku", "980", "W"]], werte
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ef #efneu svg.eflines path')"), "Fluss-Bild mit Linien"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ef [slot=details] .nnz')"), "Zeitreise in den Details"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ef sw-tipp')")
    # breitbild: Seitenspalte unter dem Bild
    haupt, seite = pg.evaluate(f"() => ['.haupt', '.seite'].map((q) => {MS}.shadowRoot.querySelector(q).getBoundingClientRect().top)")
    assert seite > haupt and pg.evaluate(f"() => {MS}.form") == "breit"
    assert not fehler, fehler
    ctx.close()


def test_reiter_strom_ueber_umschalter(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => [...el.shadowRoot.querySelector('sw-modulseite.n2ef sw-umschalter').shadowRoot.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Strom').click()")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el._efTab()") == "strom"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ef .efsum')"), "Strom-Bereich in der Schablone"
    assert pg.evaluate("() => !el.shadowRoot.querySelector('sw-modulseite.n2ef [slot=details]')")
    assert not fehler, fehler
    ctx.close()


def test_einstellungen_ueber_data_n2act(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { window.__a = []; const o = el._act.bind(el); el._act = (a, b) => { window.__a.push(a); }; }")
    pg.evaluate(f"() => {MS}.shadowRoot.querySelector('.ek').click()")
    assert pg.evaluate("() => window.__a") == ["efxopen"], "H3.2: Hausfluss-Einstellungen im Blatt"
    assert not fehler, fehler
    ctx.close()


def test_handy(browser):
    ctx, pg, fehler = _seite(browser, "now", "iphone")
    assert pg.evaluate(f"() => {MS}.form") == "schmal"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ef .efx.nvm #efneu')"), "Handy-Fluss (ein Strang)"
    assert not fehler, fehler
    ctx.close()


def test_tablet_behaelt_eigene_wand(browser):
    ctx, pg, fehler = U.neue_seite(browser, "fire")
    pg.evaluate(MOCK, "now")
    pg.evaluate("() => { el._tmMode = () => 'on'; el._tmTouch = () => true; el._render(); }")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { const b = document.createElement('button'); b.dataset.k = 'ef'; el._act('tmgo', b); }")
    pg.wait_for_timeout(800)
    assert pg.evaluate("() => !el.shadowRoot.querySelector('sw-modulseite.n2ef')"), "Tablet: bisherige Hausfluss-Wand"
    assert not fehler, fehler
    ctx.close()


def test_knoepfe_im_neuen_stil_loesen_aktion_aus(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('sw-modulseite.n2ef sw-knopf[data-act]').length") == 2
    pg.evaluate("() => { window.__a = []; const o = el._act.bind(el); el._act = (a, b) => { window.__a.push(a); }; }")
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ef sw-knopf[data-act=efxarr]').shadowRoot.querySelector('button').click()")
    assert pg.evaluate("() => window.__a") == ["efxarr"]
    assert not fehler, fehler
    ctx.close()
