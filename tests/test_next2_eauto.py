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
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').getAttribute('satz')").startswith("ID.4 lädt mit Sonne, 54 % → Ziel 80 %")
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.hero.mh')"), "kein zweiter Banner über der Seite"
    assert pg.locator(".m8 > .card h2, .m82 > .card h2").all_inner_texts() == pg.locator(".m8 h2").all_inner_texts()
    t = " ".join(pg.locator(".m8 h2").all_inner_texts())
    assert [x in t for x in ("ID.4", "Bis zur Abfahrt", "So lädt es", "Heute")] == [True] * 4, t
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.m8 details').length") == 0, "nichts zum Aufklappen"
    assert not fehler, fehler
    ctx.close()


def test_zwei_register(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.locator("sw-modulseite.n2ev .evtabs button").all_inner_texts() == ["Laden", "Auswertung"]
    pg.locator(".evtabs [data-k=stat]").click()
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('.m8 sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Geladen", "Sonne", "Kosten", "Gefahren"]
    pg.evaluate("() => { el._wbTab = 'plan'; el._render(); }")   # alter Merker aus der Zeit mit vier Registern
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._wbStT()") == "laden" and pg.locator(".m8j").count() == 1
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


# ---------------------------------------------------------------- Seite „Laden“ und „Auswertung“
def _plan(pg, **k):
    pg.evaluate("""(k) => { const n = new Date(); n.setMinutes(0, 0, 0); const H = Array.from({ length: 24 }, (_, i) => ({ t: new Date(+n + i * 36e5).toISOString(), price: 20 + i, pv: i < 4 ? 3 : 0 }));
      el._wbD.snap.planAn = true; el._wbFcD = { ts: Date.now() + 1e10, data: { ok: true, hours: H, slot_min: 60, plan: Object.assign({ ok: true, vid: 'v1', target: 80, soc: 54, need: 20, left: 0, day_ok: true, deadline: new Date(+n + 12 * 36e5).toISOString(), plan: { kwh: 20, pv: 8, cost: 2.5 }, imm: { kwh: 20, cost: 5 }, wins: [{ s: 0, e: 3, kwh: 8, share: 95, cost: 0 }, { s: 8, e: 10, kwh: 12, share: 0, cost: 2.5 }] }, k) } }; el._render(); }""", k)
    pg.wait_for_timeout(300)


def test_abfahrt_mit_plan_in_einem_satz(browser):
    for g in ("imac", "iphone", "ipad"):
        ctx, pg, fehler = _seite(browser, g)
        pg.evaluate(VOLL)
        _plan(pg)
        t = pg.locator(".m82 .card").first.inner_text()
        assert "kostet etwa 2,50 €" in t and "Sofort voll laden: 5,00 €" in t and "Fertig" in t, (g, t)
        assert pg.locator(".m8p rect.fs").count() == 1 and pg.locator(".m8p rect.fn").count() == 1
        zeit = pg.evaluate("() => el._evNow(el._evData()).doneT")
        assert zeit in t and f"fertig ca. {zeit} Uhr" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ev').getAttribute('satz')"), "nur eine Fertig-Zeit auf der Seite"
        assert pg.evaluate("() => document.scrollingElement.scrollWidth - innerWidth") <= 0, g
        klein = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.m8 button, .m8 select')].filter((b) => !b.matches('.sw')).map((b) => [b.textContent.trim().slice(0, 20), Math.round(b.getBoundingClientRect().height)]).filter((x) => x[1] < 36)")
        assert not klein, (g, klein)
        _plan(pg, need=0)
        assert "Ziel ist schon erreicht" in pg.locator(".m82 .card").first.inner_text()
        _plan(pg, ok=False, why="soc")
        assert "Ohne Ladestand gibt es keinen Plan" in pg.locator(".m82 .card").first.inner_text()
        pg.evaluate("() => { const s = el._wbD.snap; s.cfg.vehicles[0].mode = 'now'; s.who = { kind: 'vehicle', id: 'v1', name: 'ID.4', limit: 80, auto: true }; s.planAn = false; el._render(); }")
        pg.wait_for_timeout(200)
        assert "Bei „Voll“ lädt es sofort" in pg.locator(".m82 .card").first.inner_text()
        assert not fehler, fehler
        ctx.close()


def test_abfahrt_direkt_auf_der_seite_aendern(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(VOLL)
    _plan(pg)
    pg.locator(".m8 [data-tin=h]").fill("5")
    pg.locator(".m8 [data-tin=m]").click()
    pg.evaluate("() => el._render()")
    pg.locator(".m8 [data-tin=m]").fill("45")
    pg.locator(".m8 [data-tin=m]").blur()
    pg.wait_for_timeout(900)
    pg.locator(".m8 select").select_option("70")
    pg.wait_for_timeout(900)
    pg.locator(".m8 [data-act=wbab]").click()
    pg.wait_for_timeout(900)
    D = pg.evaluate("() => window.__gesendet.map((c) => c.vehicles[0].dep)")
    assert D[-1]["time"] == "05:45" and D[-1]["soc"] == 70 and D[-1]["on"] is False, D
    assert not [d for d in D if d["time"] == "05:00"], "Stunde allein wird nicht gespeichert"
    assert not fehler, fehler
    ctx.close()


def test_hinweise_nur_bei_bedarf(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._wbD.snap.cfg.guard = { on: false }; el._render(); }")
    pg.wait_for_timeout(300)
    assert pg.locator(".m8h").count() == 0
    pg.evaluate("() => { el._wbD.snap.cfg.enabled = false; el._wbD.snap.stale = true; el._render(); }")
    pg.wait_for_timeout(300)
    t = " ".join(pg.locator(".m8h").all_inner_texts())
    assert "Laderegelung ist aus" in t and "Netz-Sensor" in t
    assert pg.locator(".m8m button:disabled").count() == 4
    pg.locator(".m8h [data-act=wbsw]").click()
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._modal && el._modal.type") == "wbon", "Einschalten fragt nach"
    assert not fehler, fehler
    ctx.close()


def test_auswertung_zahlen_antippen(browser):
    for g in ("imac", "iphone"):
        ctx, pg, fehler = _seite(browser, g)
        pg.evaluate("() => { el._wbAwayD = { home: 30, loaded: true, rows: [] }; el._wbTab = 'stat'; el._render(); }")
        pg.wait_for_timeout(400)
        b = pg.locator("sw-blatt.n2evb")
        for n, titel in ((0, "Alle Ladungen"), (1, "Zahlen im Vergleich"), (3, "Gefahren")):
            pg.locator(".m8 sw-bilanz button").nth(n).click()
            pg.wait_for_timeout(250)
            assert b.evaluate("(x) => [x.offen, x.titel]") == [True, titel]
            assert b.evaluate("(x) => { const i = x.shadowRoot.querySelector('.i'); return [i.scrollWidth - i.clientWidth, /undefined|NaN/.test(x.textContent)]; }") == [0, False], (g, titel)
            pg.evaluate("() => el._evBZu()")
            pg.wait_for_timeout(250)
        pg.locator(".m8 [data-act=n2evb][data-k=mehr]").click()
        assert "Ladenachweis" in b.inner_text() and "Aus der go-e übernehmen" in b.inner_text()
        b.locator("[data-act=wbvpdf]").click()
        pg.wait_for_timeout(300)
        assert pg.evaluate("() => el._modal && el._modal.type") == "wbpdf" and b.evaluate("(x) => x.offen") is False, "das Fenster liegt nicht hinter dem Blatt"
        assert not fehler, fehler
        ctx.close()


def test_unterwegs_eintragen(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    pg.evaluate("""() => { el._wbAwayD = { home: 30, loaded: true, rows: [] }; window.__weg = []; const o = el._hass.callWS; el._hass.callWS = async (m) => { if (/away_set$/.test(m.type)) { window.__weg.push(m.data.rows); return { ok: true, home: 30, rows: m.data.rows }; } return o(m); };
      el._wbTab = 'stat'; el._render(); el._n2EvbAct('n2evb', 'unterwegs'); }""")
    pg.wait_for_timeout(300)
    b = pg.locator("sw-blatt.n2evb")
    b.locator("[data-act=wbawadd]").click()
    assert "geladenen kWh" in b.locator("#aw-err").inner_text()
    b.locator("#aw-k").fill("38,5")
    b.locator("#aw-e").fill("17,80")
    pg.evaluate("() => el._render()")   # neue Werte aus dem Haus löschen die Eingabe nicht
    pg.wait_for_timeout(200)
    b.locator("[data-act=wbawadd]").click()
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => window.__weg[0].map((r) => [r.kwh, r.eur])") == [[38.5, 17.8]]
    assert "38,5 kWh" in b.inner_text() and not fehler, fehler
    ctx.close()


def test_tablet_zeigt_dieselben_zahlen(browser):
    ctx, pg, fehler = _seite(browser, "ipad")
    pg.evaluate("""() => { const d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; el._wbAwayD = { home: 30, loaded: true, rows: [{ id: 'a', d: t, o: 'Autohof', kwh: 30, eur: 15, km: 0 }] };
      el._wbTab = 'stat'; el._render(); }""")
    pg.wait_for_timeout(300)
    a = pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('.m8 sw-bilanz').getAttribute('werte')).map((x) => x.wert)")
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'ev'; el._tm2Tab = () => 'stat'; el._render(); }")
    pg.wait_for_timeout(500)
    t = pg.evaluate("() => el.shadowRoot.querySelector('.tm2sums').textContent + el.shadowRoot.querySelector('.tm2stat').textContent")
    assert a[2] in t and f"{a[1]} % Sonne" in t and "Unterwegs" in t, (a, t)
    pg.evaluate("() => { el._tm2Unl = Date.now() + 1e9; el._act('tm2evfull', Object.assign(document.createElement('button'), {})); }")
    assert not fehler, fehler
    ctx.close()


def test_kosten_getrennt_und_eintraege_aus_modul_20(browser):
    for g in ("imac", "iphone"):
        ctx, pg, fehler = _seite(browser, g)
        pg.evaluate("""() => { const d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          el._wbStD.data = { days: [{ d: t, pv: 10, grid: 10, bat: 4, fe: 0.8, ba: 0.36, cost: 1.8, full: 6, km: 0, veh: {} }], sessions: [] };
          el._wbAwayD = { home: 30, loaded: true, rows: [{ id: 'a', d: t, o: 'Autohof', kwh: 20, eur: 10, km: 0 }], m20: [{ id: 'e1', d: t, o: 'Ionity', kwh: 10, eur: 6, km: 0, veh: 'ID.4' }], m20autos: ['ID.4'] };
          el._wbTab = 'stat'; el._render(); el._n2EvbAct('n2evb', 'zahlen'); }""")
        pg.wait_for_timeout(400)
        assert "20 % Akku, 30 % Netz" in pg.evaluate("() => el.shadowRoot.querySelector('.m8 sw-bilanz').getAttribute('werte')")
        b = pg.locator("sw-blatt.n2evb")
        t = " ".join(b.inner_text().split())
        for x in ("Netzstrom zu Hause 6,0 kWh 1,80 €", "Unterwegs 30,0 kWh 16,00 €", "Sonne nicht eingespeist 10,0 kWh 0,80 €", "0,36 €", "sind das 18,96 €"):
            assert x in t, (x, t)
        pg.evaluate("() => el._n2EvbAct('n2evb', 'unterwegs')")
        pg.wait_for_timeout(400)
        t = " ".join(b.inner_text().split())
        assert "eingetragen in Modul 20" in t and "Einmal eintragen genügt" in t and b.locator("[data-act=wbawdel]").count() == 1
        assert not fehler, fehler
        ctx.close()


def test_gelernter_verbrauch_und_grenze_der_goe(browser):
    ctx, pg, fehler, b = _blatt(browser)
    pg.evaluate("() => { const s = el._wbD.snap; s.verbrauch = { w: 420, von: 210, bis: 980 }; s.eta = { v: 0.87, gelernt: true }; s.einphasig = true; s.hausplan = true; }")
    b.locator("[data-act=n2eas][data-k=laden]").click()
    pg.wait_for_timeout(300)
    t = b.inner_text()
    assert "210 bis 980 W" in t and "lädt nur mit einer Phase" in t and "Hausplan" in t and b.locator("[data-ea=baseW]").count() == 0
    b.locator("[data-k=baseAuto]").click()
    pg.wait_for_timeout(300)
    assert b.locator("[data-ea=baseW]").count() == 1, "ohne Lernen gilt der feste Wert"
    pg.evaluate("() => { el._eaB.seite = 'schutz'; el._eaNeu(); }")
    pg.wait_for_timeout(300)
    b.locator("[data-k=selfLimit]").click()
    b.locator("[data-act=n2easave]").click()
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => { const c = window.__gesendet[0]; return [c.baseAuto, c.selfLimit, Object.keys(c).length]; }") == [False, True, 2]
    assert not fehler, fehler
    ctx.close()
