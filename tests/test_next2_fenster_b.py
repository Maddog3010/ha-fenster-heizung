"""next2 N4.4b: Modul 1 – Heizer-Bericht und Luftentfeuchter als eigene Karten."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """() => {
  const S = Object.assign({}, window.__states), E = {}, D = {};
  const st = (id, s, a) => { S[id] = { entity_id: id, state: String(s), attributes: a || {}, last_changed: new Date(Date.now() - 25 * 60000).toISOString(), last_updated: new Date(Date.now() - 25 * 60000).toISOString() }; };
  const R = [["wz", "Wohnzimmer", "regelung_aktiv", "off", 21.4, 21, 42, 0.31], ["bad", "Bad", "heizung_pausiert", "on", 18.2, 22, 25, 0.12], ["sz", "Schlafzimmer", "regelung_aktiv", "off", 17.9, 17, 0, 0], ["ku", "Küche", "regelung_aktiv", "off", 20.6, 21, 12, 0.05]];
  R.forEach(([k, n, mode, win, cur, ziel, min, gas]) => {
    D['dev_' + k] = { id: 'dev_' + k, name: n, model: 'Raum' };
    const add = (id, s, a) => { st(id, s, a); E[id] = { entity_id: id, platform: 'fenster_heizung', device_id: 'dev_' + k }; };
    st('binary_sensor.fenster_' + k, win, { device_class: 'window', friendly_name: 'Fenster ' + n });
    st('climate.' + k, 'heat', { current_temperature: cur, temperature: ziel, hvac_action: cur < ziel - 0.3 ? 'heating' : 'idle', friendly_name: 'Thermostat ' + n });
    add('sensor.modus_' + k, mode, { thermostate: { ['climate.' + k]: ziel }, fenster: ['binary_sensor.fenster_' + k], grund: mode === 'heizung_pausiert' ? ['Fenster seit 25 Min. offen'] : [], entry_id: 'e_' + k });
    [['day', 1], ['month', 18], ['year', 140], ['total', 210]].forEach(([z, f]) => add(`sensor.pause_${k}_${z}`, min * f, { zeitraum: z, brennstoff: 'erdgas', gespart_menge: gas * f, gespartes_gas_kwh: gas * f * 10, menge_pro_kwh: 0.1, pausen_heute: 2, verlauf: {} }));
  });
  window.__states = S; const h = window.__mkHass(S); h.entities = E; h.devices = D; el.hass = h;
  el._out = () => ({ t: 6.5, rh: 80, w: 'cloudy' });
  const all = [0, 1, 2, 3, 4, 5, 6]; el._cfg.plans = el._cfg.plans || {};
  ['e_bad', 'e_wz'].forEach((id) => { el._cfg.plans[id] = { enabled: true, entries: [{ days: all, time: '05:30', temp: 21 }, { days: all, time: '08:30', temp: 18 }, { days: all, time: '17:00', temp: 22 }, { days: all, time: '22:00', temp: 17 }] }; });
  const o = el._hass.callWS.bind(el._hass), t = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime() / 1000; };
  el._hass.callWS = async (m) => m.type === 'history/history_during_period' ? { 'binary_sensor.fenster_bad': [{ s: 'off', lu: t(6, 0) }, { s: 'on', lu: t(9, 16) }], 'sensor.modus_bad': [{ s: 'regelung_aktiv', lu: t(6, 0) }, { s: 'heizung_pausiert', lu: t(9, 17) }] } : o(m);
  const iso = (d) => { const x = new Date(Date.now() - d * 86400000); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const vh = {}; [[1, 1.8, 1.2], [2, 2.6, 0.4], [3, 0.9, 0.9], [4, 3.1, 0], [5, 2.2, 1.6], [6, 1.4, 1.1]].forEach(([d, a, b]) => { vh[iso(d)] = [a, b]; });
  const bm = S['sensor.modus_bad']; bm.attributes = Object.assign({}, bm.attributes, { heizer: { status: 'pv', stufe: 1, stufen: [{ w: 500 }, { w: 1000 }], watt_now: 800, heute_kwh: 2.4, heute_pv_kwh: 1.9, prio: 1, modus: 'pv', verlauf: vh } });
  st('sensor.keller_t', 14.2, { unit_of_measurement: '°C', friendly_name: 'Keller T' }); st('sensor.keller_h', 71, { unit_of_measurement: '%', friendly_name: 'Keller H' });
  st('sensor.garage_t', 9.5, { unit_of_measurement: '°C' }); st('sensor.garage_h', 55, { unit_of_measurement: '%' });
  el._cfg.layout = el._cfg.layout || {}; el._cfg.layout.mess = [{ id: 'ms1', name: 'Keller', temp: 'sensor.keller_t', hum: 'sensor.keller_h' }, { id: 'ms2', name: 'Garage', temp: 'sensor.garage_t', hum: 'sensor.garage_h' }];
  el._lfD = { ts: Date.now() + 1e10, rooms: [{ id: 'e_bad', name: 'Bad' }, { id: 'e_wz', name: 'Wohnzimmer' }], cfg: { devs: [{ id: 'd1', name: 'Entfeuchter Bad', ent: 'humidifier.bad', kind: 'ctrl' }] }, devs: { d1: { loc: 'e_bad', live: { on: true, fill: 0.62, since: Date.now() - 40 * 60000, today_min: 95, why: ['Luftfeuchte 71 % im Bad – läuft bis 55 %.'], msgs: [] }, ask: {}, hist: [], stats: {} } } };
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
    U.zeige(pg, "fh")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def _karten(pg):
    return pg.evaluate("() => [...el.shadowRoot.querySelectorAll('sw-modulseite.n2fh sw-karte')].map((k) => k.getAttribute('titel'))")


def test_heizer_bericht_karte(browser):
    ctx, pg, fehler = _seite(browser)
    assert "Heizer-Bericht · 7 Tage" in _karten(pg)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2fhb').length") == 7
    assert pg.evaluate("() => el.shadowRoot.querySelector('.n2fhbz').textContent").startswith("14,4")
    assert pg.evaluate("() => el.shadowRoot.querySelector('.n2fhbd').getAttribute('aria-label')").startswith("Heizenergie der letzten 7 Tage")
    pg.evaluate("() => el.shadowRoot.querySelector('.n2fhz [data-act=hrep]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._modal && el._modal.type") == "hrep"
    assert not fehler, fehler
    ctx.close()


def test_alle_raeume_oeffnet_gesamtbericht(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=hrepall]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._modal && el._modal.type") == "hrepall"
    ctx.close()


def test_luftentfeuchter_karte(browser):
    ctx, pg, fehler = _seite(browser)
    assert "Luftentfeuchter · 1" in _karten(pg)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2fhe .lfbox').length") == 1
    assert not fehler, fehler
    ctx.close()


def test_ohne_heizer_und_geraete_keine_karten(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK)
    pg.evaluate("() => { el._lfD = { ts: Date.now() + 1e10, rooms: [], cfg: { devs: [] }, devs: {} }; for (const k of Object.keys(window.__states)) { const s = window.__states[k]; if (s.attributes && s.attributes.heizer) delete s.attributes.heizer; } el.hass = window.__mkHass(window.__states); }")
    U.zeige(pg, "fh")
    pg.wait_for_timeout(500)
    t = _karten(pg)
    assert not any(x.startswith(("Heizer-Bericht", "Luftentfeuchter")) for x in t), t
    ctx.close()
