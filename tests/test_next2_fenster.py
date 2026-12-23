"""next2 N4.4a: Modul 1 Fenster & Heizung in der Schablone – Räume, Warum-Zeitleiste, Heizplan heute, Pausenzeit."""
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
}"""
MS = "el.shadowRoot.querySelector('sw-modulseite.n2fh')"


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
    pg.wait_for_timeout(600)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate(f"() => {MS}.satz").startswith("Bad: Fenster offen – die Heizung pausiert dort. Heute 0,48")
    w = pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2fh sw-bilanz').werte.map((x) => [x.titel, x.wert])")
    assert w == [["Heute gespart", "0,48"], ["Pausiert heute", "79"], ["Fenster offen", "1"], ["Wärme heute", "4,8"]], w
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('sw-modulseite.n2fh .n2fhr [data-act=rkmenu]').length") >= 4, "Raumkarten mit ihrem Menü (Warum?, Bericht …)"
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-kopf').daten.titel") == "Fenster & Heizung"
    assert not fehler, fehler
    ctx.close()


def test_warum_zeitleiste_und_raumwahl(browser):
    ctx, pg, fehler = _seite(browser)
    k = "() => el.shadowRoot.querySelector('sw-modulseite.n2fh sw-karte[titel^=Zeitleiste]').titel"
    assert pg.evaluate(k) == "Zeitleiste · Bad", "zuerst der Raum mit offenem Fenster"
    pg.wait_for_timeout(300); pg.evaluate("() => el._render()"); pg.wait_for_timeout(300)
    txt = pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2fh .wtl').textContent")
    assert "Fenster Bad geöffnet" in txt and "Heizplan" in txt and "geplant" in txt
    pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2fhc')].find((b) => b.textContent === 'Küche').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate(k) == "Zeitleiste · Küche"
    assert not fehler, fehler
    ctx.close()


def test_heizplan_heute_als_band(browser):
    ctx, pg, fehler = _seite(browser)
    lab = pg.evaluate("() => el.shadowRoot.querySelector('.n2fhp').getAttribute('aria-label')")
    assert lab == "Heizplan heute: 00:00 17,0 Grad, 05:30 21,0 Grad, 08:30 18,0 Grad, 17:00 22,0 Grad, 22:00 17,0 Grad", lab
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.n2fhp em')"), "Jetzt-Strich"
    pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2fhc')].find((b) => b.textContent === 'Küche').click()")
    pg.wait_for_timeout(300)
    assert "kein Heizplan" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2fh sw-karte[titel^=\\'Heizplan heute\\']').textContent".replace("\\'", '"'))
    assert not fehler, fehler
    ctx.close()


def test_anpassen_modus_bleibt_bisherig(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._edit = true; el._render(); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate(f"() => !{MS}")
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('[data-sort=block]').length") >= 4
    assert not fehler, fehler
    ctx.close()


def test_handy_schmale_kopfzeile(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')") and pg.evaluate(f"() => {MS}.form") == "schmal"
    assert not fehler, fehler
    ctx.close()
