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
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('sw-modulseite.n2ev .evtabs button').length") == 3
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


def test_verbundene_wallbox_hat_vorrang_vor_alten_sensoren(browser):
    ctx, pg, fehler = _seite(browser)
    r = pg.evaluate("""() => { const E = el._evState().ent; E.plug = 'binary_sensor.alt'; E.power = 'sensor.alt'; const S = window.__states;
      S['binary_sensor.alt'] = { entity_id: 'binary_sensor.alt', state: 'off', attributes: {} }; S['sensor.alt'] = { entity_id: 'sensor.alt', state: '0', attributes: { unit_of_measurement: 'W' } }; el.hass = window.__mkHass(S);
      const a = el._evData(); el._wbD.snap.ok = false; const b = el._evData(); return [a.plugged, a.charging, a.power, b.plugged, b.power]; }""")
    assert r == [True, True, 5200, False, 0]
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


# ---------------------------------------------------------------- Einstellungen: eine flache Liste
BLATT = "el.shadowRoot.querySelector('sw-blatt.n2eab')"
VOLL = """() => { const s = el._wbD.snap, v = s.cfg.vehicles[0];
  Object.assign(v, { mode: 'pv', plug: 'pv', brand: '', model: '', person: '', kmYear: 0, kmFrom: 1, ids: [1] }); Object.assign(v.dep, { days: 'all', cal: '', calKw: '', calLead: 30, calSoc: 90, calDur: 0 });
  s.cfg.guest = { mode: 'off', plug: 'off', limit: 80 }; s.cfg.guard = { on: false, maxA: 35, ph: ['', '', ''] }; s.cfg.batOn = true; s.cfg.batSoc = 30; s.cfg.carFirst = false; s.socs = { v1: 54 }; s.est = {}; s.info.cards = [{ i: 1, n: 'Anna' }, { i: 2, n: 'Ben' }]; s.sperre13 = null;
  window.__gesendet = []; const o = el._hass.callWS; el._hass.callWS = async (m) => { if (/wb_set$/.test(m.type)) { window.__gesendet.push(JSON.parse(JSON.stringify(m.cfg))); return { ...el._wbD.snap, cfg: { ...el._wbD.snap.cfg, ...m.cfg } }; } return o(m); }; }"""


def _blatt(browser, groesse="iphone"):
    ctx, pg, fehler = _seite(browser, groesse)
    pg.evaluate(VOLL)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true, detail: {} }))")
    pg.wait_for_timeout(400)
    return ctx, pg, fehler, pg.locator("sw-blatt.n2eab")


def _seite_auf(pg, k):
    pg.evaluate("(k) => { const b = document.createElement('button'); b.dataset.k = k; el._act('n2eas', b); }", k)
    pg.wait_for_timeout(150)


def test_einstellungen_sind_eine_flache_liste(browser):
    for g in ("iphone", "imac"):
        ctx, pg, fehler, b = _blatt(browser, g)
        assert pg.evaluate("() => !el._modal"), "kein Fenster im Fenster, auch keine Sätze davor"
        t = b.inner_text().replace("\u00a0", " ")
        for x in ("ID.4", "Startet mit Sonne, fertig bis 07:00 mit 80 %", "Gast", "Lädt nicht von selbst", "Laden", "Hausakku", "Strompreis", "Schutz", "Wallbox", "Meldungen", "Laderegelung"):
            assert x in t, (g, x)
        for k in ("v:v1", "aus", "gast", "laden", "akku", "preis", "schutz", "box", "meld", "neu"):
            _seite_auf(pg, k)
            r = pg.evaluate("() => { const b = %s, i = b.shadowRoot.querySelector('.i'); return [i.scrollWidth - i.clientWidth, /undefined|NaN|null/.test(b.textContent), b.querySelectorAll('.sheet').length]; }" % BLATT)
            assert r[0] <= 0 and not r[1] and r[2] == 0, (g, k, r)
        assert not fehler, fehler
        ctx.close()


def test_gespeichert_wird_nur_was_geaendert_wurde(browser):
    ctx, pg, fehler, b = _blatt(browser)
    _seite_auf(pg, "laden")
    b.locator("select[data-ea=startW]").select_option("2000")
    b.locator("[data-act=n2eaw]", has_text="Ruhig").click()
    _seite_auf(pg, "akku")
    b.locator("[data-act=n2eaw]", has_text="Akku bis 30").click()
    _seite_auf(pg, "")
    assert "Erst bis 30 %, dann das Auto" in b.inner_text().replace("\u00a0", " ")
    b.locator("[data-act=n2easave]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__gesendet") == [{"startW": 2000, "onMin": 5, "offMin": 10, "carFirst": True}]
    assert pg.evaluate("() => el._eaB === null")
    assert not fehler, fehler
    ctx.close()


def test_auto_einstellen_ueberschreibt_den_modus_der_seite_nicht(browser):
    ctx, pg, fehler, b = _blatt(browser)
    _seite_auf(pg, "v:v1")
    b.locator("select[data-ea='v.plug']").select_option("minpv")
    b.locator("select[data-ea='v.limit']").select_option("70")
    assert b.locator("select[data-ea='v.dep.soc']").input_value() == "70", "die Abfahrt geht nie über das Ladelimit"
    b.locator("[data-tin=h]").fill("6")
    b.locator("[data-tin=m]").fill("15")
    b.locator("[data-tin=m]").blur()
    b.locator("[data-act=n2eak]", has_text="Ben").click()
    pg.evaluate("() => { el._wbD.snap.cfg.vehicles[0].mode = 'now'; }")   # inzwischen auf der Seite „Voll“ getippt
    b.locator("[data-act=n2easave]").click()
    pg.wait_for_timeout(300)
    v = pg.evaluate("() => window.__gesendet[0].vehicles[0]")
    assert (v["mode"], v["plug"], v["limit"], v["dep"]["soc"], v["dep"]["time"], v["ids"]) == ("now", "minpv", 70, 70, "06:15", [1, 2])
    assert not fehler, fehler
    ctx.close()


def test_sensor_suchen_und_auto_anlegen_und_entfernen(browser):
    ctx, pg, fehler, b = _blatt(browser)
    _seite_auf(pg, "neu")
    assert pg.evaluate("() => [el._eaB.f.vehicles.length, el._wb().vehicles.length]") == [2, 1], "erst „Speichern“ legt es an"
    b.locator("[data-act=n2eap][data-k='v.ent.soc|soc']").click()
    b.locator("[data-eaq]").fill("id4")
    b.locator("[data-act=n2eapw]", has_text="sensor.id4_soc").click()
    assert pg.evaluate("() => el._eaV().ent.soc") == "sensor.id4_soc"
    b.locator("[data-act=n2eaweg][data-k=frage]").click()
    b.locator("[data-act=n2eaweg][data-k=ja]").click()
    assert pg.evaluate("() => el._eaB.f.vehicles.map((v) => v.id)") == ["v1"]
    b.locator("[data-act=n2eazu]").click()
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => window.__gesendet") == []
    assert not fehler, fehler
    ctx.close()


def test_hausanschluss_je_phase_und_ohne_messwert(browser):
    ctx, pg, fehler, b = _blatt(browser)
    pg.evaluate("""() => { const S = window.__states; [1, 2, 3].forEach((n) => { S['sensor.zaehler_l' + n] = { entity_id: 'sensor.zaehler_l' + n, state: String(n * 3), attributes: { unit_of_measurement: 'A', friendly_name: 'Zähler L' + n } }; });
      el._wbD.snap.guard = { blind: true, limited: true, max_a: 35 }; }""")
    _seite_auf(pg, "schutz")
    b.locator("select[data-ea=anschluss]").select_option("35")
    t = b.inner_text()
    assert "Kein Messwert vom Hausanschluss" in t and "Strom auf L3" in t and "gleichmäßig auf drei Phasen" in t
    for n in (0, 1, 2):
        b.locator(f"[data-act=n2eap][data-k='ph.{n}|ph']").click()
        b.locator("[data-act=n2eapw]", has_text=f"sensor.zaehler_l{n + 1}").click()
    pg.evaluate("() => { el._wbD.snap.guard = { house_a: 9, wb_a: 6, total_a: 15, max_a: 35, ph3: true }; el._eaNeu(); }")
    t = b.inner_text()
    assert "am stärksten belastete Phase" in t and "Gerade 15,0 von 35 A auf der stärksten Phase" in t and "Zähler L2" in t
    b.locator("[data-act=n2easave]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__gesendet") == [{"guard": {"on": True, "maxA": 35, "ph": ["sensor.zaehler_l1", "sensor.zaehler_l2", "sensor.zaehler_l3"]}}]
    assert not fehler, fehler
    ctx.close()


def test_zwei_wege_ein_blatt(browser):
    """Aus Einstellungen › Module öffnet sich dasselbe Blatt, als Seite im Menü."""
    ctx, pg, fehler, b = _blatt(browser, "imac")
    b.locator("[data-act=n2eazu]").click()
    pg.evaluate("() => { el._act('mdst', document.createElement('button')); }")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { el._act('mdevset', document.createElement('button')); }")
    pg.wait_for_timeout(600)
    r = pg.evaluate("() => { const b = el.shadowRoot.querySelector('#stpage sw-blatt.n2eab'); return b && [b.seite, b.textContent.includes('Hausakku'), el.shadowRoot.querySelectorAll('sw-blatt.n2eab').length]; }")
    assert r == [True, True, 1], r
    assert not fehler, fehler
    ctx.close()


def test_tippen_und_gleich_speichern(browser):
    """Der Tipp auf „Speichern“ direkt nach der Eingabe darf nicht verloren gehen."""
    ctx, pg, fehler, b = _blatt(browser)
    _seite_auf(pg, "v:v1")
    _seite_auf(pg, "aus")
    b.locator("input[data-ea='v.name']").click()
    b.locator("input[data-ea='v.name']").fill("Flitzer")
    b.locator("[data-act=n2easave]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__gesendet.map((c) => c.vehicles[0].name)") == ["Flitzer"]
    assert not fehler, fehler
    ctx.close()
