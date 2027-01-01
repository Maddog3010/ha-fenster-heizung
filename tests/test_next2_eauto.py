"""next2 N4.5a: Modul 8 Elektroauto & Wallbox (Register Laden) in der Schablone."""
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
  st('sensor.id4_soc', 54, { unit_of_measurement: '%' }); st('sensor.id4_range', 212, { unit_of_measurement: 'km' }); st('sensor.id4_odo', 18420, { unit_of_measurement: 'km' });
  window.__states = S; const h = window.__mkHass(S); el.hass = h;
  const cfg = Object.assign(el._wbDef(), { enabled: true, mode: 'pv', ip: '192.168.1.50', limit: 80, cap: 77, defVeh: 'v1', vehicles: [{ id: 'v1', name: 'ID.4', cap: 77, limit: 80, ent: { soc: 'sensor.id4_soc', odo: 'sensor.id4_odo', range: 'sensor.id4_range' }, ids: [], rfid: [], body: 'suv', color: 'blue', dep: { on: true, soc: 80, time: '07:00' } }] });
  const iso = (m) => new Date(Date.now() - m * 60000).toISOString(), td = new Date(); const ds = (d) => { const x = new Date(Date.now() - d * 86400000); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  el._wbD = { ts: Date.now() + 1e10, snap: { ok: true, cfg, veh: 'v1', info: { power: 5200, car: 2, phases: 1, session_wh: 6400 }, want: { surplus_w: 3900, reason: 'Sonne reicht für 1 Phase.', mode: 'pv' }, quick: null, guard: null,
    log: [{ t: iso(40), x: 'Ladung gestartet. Sonne reicht für 1 Phase (3,9 kW Überschuss).', k: 'info' }, { t: iso(95), x: 'Fahrzeug angesteckt. ID.4 erkannt, Modus „Sonne“.', k: 'card' }, { t: iso(300), x: 'Modus von Hand auf „Sonne“ gestellt.', k: 'cmd' }] } };
  el._wbStD = { ts: Date.now() + 1e10, data: { days: [{ d: ds(0), pv: 4.9, grid: 1.5, cost: 0.45 }, { d: ds(1), pv: 11, grid: 3, cost: 0.9 }, { d: ds(2), pv: 0, grid: 14, cost: 4.2 }, { d: ds(3), pv: 8, grid: 2, cost: 0.6 }], sessions: [{ start: iso(40), min: 40, running: true, kwh: 6.4, pv: 4.9, cost: 0.45 }] } };
  el._wbFcD = { ts: Date.now() + 1e10, data: { ok: true, hours: [], plan: { ok: true, wins: [] } } };
  el._wbTab = 'laden';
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
    U.zeige(pg, "ev")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ev')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').getAttribute('satz')").startswith("ID.4 lädt mit Sonne, 54 % → Ziel 80 %")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Ladestand", "Ladeleistung", "Heute geladen", "Reichweite"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.hero.mh')"), "kein zweiter Banner über der Seite"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.evband') && !!el.shadowRoot.querySelector('.evmc') && !!el.shadowRoot.querySelector('.evday') && !!el.shadowRoot.querySelector('.n2pem') && !!el.shadowRoot.querySelector('.n2pet')")
    assert not fehler, fehler
    ctx.close()


def test_register_bleiben_und_wechseln(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('sw-modulseite.n2ev .evtabs button').length") == 4
    pg.evaluate("() => el.shadowRoot.querySelector('.evtabs [data-k=plan]').click()")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ev[breitbild]')"), "Planung steht in der Schablone, volle Breite"
    assert pg.evaluate("() => el._wbStT()") == "plan"
    pg.evaluate("() => el.shadowRoot.querySelector('.evtabs [data-k=laden]').click()")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ev')")
    assert not fehler, fehler
    ctx.close()


def test_modus_wechsel_geht(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('sw-modulseite.n2ev [data-act=wbmode]').length") == 4
    assert not fehler, fehler
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2schmal')")
    assert pg.evaluate("() => el.shadowRoot.getElementById('main').scrollWidth") <= 392
    assert not fehler, fehler
    ctx.close()


def test_ohne_wallbox_bleibt_die_bisherige_seite(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK)
    pg.evaluate("() => { el._wbD.snap.cfg.ip = ''; el._wbD.snap.cfg.wbx = { kind: 'goe' }; }")
    U.zeige(pg, "ev")
    pg.wait_for_timeout(500)
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ev')")
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').hasAttribute('einstellungen')")
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true, detail: {} }))")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el._modal && el._modal.type") == "wbset"
    assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').classList.contains('n2blatt')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').textContent.includes('Wallbox und Verbindung')")
    pg.evaluate("() => el.shadowRoot.querySelector('#modal [data-act=wbsec]').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el._modal && el._modal.type") == "wbset", "Abschnitte öffnen, ohne das Blatt zu schließen"
    pg.evaluate("() => el.shadowRoot.querySelector('#modal .foot2 [data-act=close]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => !el._modal")
    assert not fehler, fehler
    ctx.close()


def test_verbundene_wallbox_hat_vorrang_vor_alten_sensoren(browser):
    ctx, pg, fehler = _seite(browser)
    r = pg.evaluate("""() => { const E = el._evState().ent; E.plug = 'binary_sensor.alt'; E.power = 'sensor.alt'; const S = window.__states;
      S['binary_sensor.alt'] = { entity_id: 'binary_sensor.alt', state: 'off', attributes: {} }; S['sensor.alt'] = { entity_id: 'sensor.alt', state: '0', attributes: { unit_of_measurement: 'W' } }; el.hass = window.__mkHass(S);
      const a = el._evData(); el._wbD.snap.ok = false; const b = el._evData(); return [a.plugged, a.charging, a.power, b.plugged, b.power]; }""")
    assert r == [True, True, 5200, False, 0]
    ctx.close()


def test_hausanschluss_je_phase_waehlen_und_ohne_messwert(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    pg.evaluate("""() => { const S = window.__states; [1, 2, 3].forEach((n) => { S['sensor.zaehler_l' + n] = { entity_id: 'sensor.zaehler_l' + n, state: String(n * 3), attributes: { unit_of_measurement: 'A', friendly_name: 'Zähler L' + n } }; }); el.hass = window.__mkHass(S);
      el._wbD.snap.cfg.guard = { on: true, maxA: 35 }; el._wbD.snap.guard = { blind: true, limited: true, max_a: 35 }; el._wbSecS().grd = true; el._modal = { type: 'wbset' }; el._renderModal(); }""")
    pg.wait_for_timeout(500)
    t = pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').textContent")
    assert "Kein Messwert vom Hausanschluss" in t and "Phase L3" in t and "gleichmäßig auf drei Phasen" in t
    pg.evaluate("() => { for (const n of [0, 1, 2]) el._wbChange({ dataset: { f: 'wbgph', k: String(n) }, value: 'sensor.zaehler_l' + (n + 1) }); el._wbD.snap.guard = { house_a: 9, wb_a: 6, total_a: 15, max_a: 35, allowed_a: 26, ph3: true }; el._renderModal(); }")
    assert pg.evaluate("() => el._wb().guard.ph") == ["sensor.zaehler_l1", "sensor.zaehler_l2", "sensor.zaehler_l3"]
    t = pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').textContent")
    assert "am stärksten belastete Phase" in t and "auf der stärksten Phase" in t and "Zähler L2" in t
    assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('#modal .sheet'); return s.scrollWidth - s.clientWidth; }") <= 1
    assert not fehler, fehler
    ctx.close()


def test_rauchalarm_steht_oben_mit_entwarnung(browser):
    for g in ("imac", "iphone"):
        ctx, pg, fehler = _seite(browser, g)
        pg.evaluate("""() => { const s = el._wbD.snap; s.cfg.alarm = { t: new Date().toISOString(), name: 'Rauchmelder Garage', n: true }; s.info.car = 3; s.info.power = 0; s.want = { frc: 1, state: 'rauch', reason: 'Rauchalarm' };
          window.__q = []; const o = el._hass.callWS; el._hass.callWS = async (m) => { if (m.type.endsWith('wb_quick')) { window.__q.push(m.kind); return { ...s, cfg: { ...s.cfg, alarm: null } }; } return o(m); }; el._render(); }""")
        pg.wait_for_timeout(400)
        assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').getAttribute('satz')") == "Laden gestoppt: Ein Rauchmelder hat ausgelöst."
        t = pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev [role=alert]').textContent")
        assert "Rauchmelder Garage hat ausgelöst" in t and "112" in t
        pg.evaluate("() => el.shadowRoot.querySelector('[data-act=wbxq][data-k=clear]').click()")
        pg.wait_for_timeout(400)
        assert pg.evaluate("() => window.__q") == ["clear"] and not pg.evaluate("() => !!el.shadowRoot.querySelector('[data-k=clear]')")
        assert not fehler, fehler
        ctx.close()
