"""next2 · Modul 1: Geräte-Blatt für Luftentfeuchter und Elektroheizer (gleicher Aufbau, Bedienleiste, Themen)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
from test_next2_fenster_b import MOCK  # noqa: E402

GERAETE = """([lf, htr]) => {
  const iso = (d) => { const x = new Date(Date.now() - d * 86400000); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const S = { ...window.__states }, m = S['sensor.modus_bad'], v = {}; [[1, .8], [2, 1.9], [3, .6], [4, 0], [5, 2.1], [6, 1.4]].forEach(([d, x]) => { v[iso(d)] = [x, x * .96]; });
  S['binary_sensor.fenster_bad'] = { ...S['binary_sensor.fenster_bad'], state: 'off' }; S['climate.bad'] = { ...S['climate.bad'], attributes: { ...S['climate.bad'].attributes, current_temperature: 18.4, temperature: 20 } };
  S['climate.heizer'] = { entity_id: 'climate.heizer', state: 'off', attributes: { friendly_name: 'Heizgerät Heizung', preset_modes: ['h1', 'h2', 'h3'], hvac_modes: ['off', 'heat'] }, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z' };
  S['sensor.netz'] = { entity_id: 'sensor.netz', state: String(window.__netz || 0), attributes: { unit_of_measurement: 'W' }, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z' };
  S['switch.bad_heizer'] = { entity_id: 'switch.bad_heizer', state: htr && htr.status === 'aus' ? 'off' : 'on', attributes: { funktion: 'heizer', entry_id: 'e_bad', friendly_name: 'Elektroheizer aktiv' }, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z' };
  const h = { entity: 'climate.heizer', status: 'wartet', stufe: 0, stufen: [1000, 1300, 1500], presets: ['h1', 'h2', 'h3'], watt: 1500, watt_now: 0, ziel: 20, ziel_plan: false, jetzt: null, pause_bis: null, heute_kwh: 0, heute_pv_kwh: 0, heute_min: 0, prio: 5, auto: 'on', modus: 'pv', thermo_aus: true, thermo_aktiv: false, heute_kosten: 0, frost: null, verlauf: v, ...(htr || {}) };
  S['sensor.modus_bad'] = { ...m, state: 'regelung_aktiv', attributes: { ...m.attributes, fenster_offen: false, grund: [], heizer: h } };
  window.__states = S; const H = window.__mkHass(S), alt = el._hass; H.entities = { ...alt.entities, 'switch.bad_heizer': { entity_id: 'switch.bad_heizer', platform: 'fenster_heizung', device_id: 'dev_bad' } }; H.devices = alt.devices;
  const ws0 = alt.__ws0 || alt.callWS.bind(alt); H.__ws0 = ws0; window.__rufe = window.__rufe || [];
  const heizer = { id: 'h1', name: 'Heizgerät Heizung', room: 'e_bad', entity: 'climate.heizer', steps: [1000, 1300, 1500], watt: 1500, target: 20, plan: 'off', prio: 5, from: null, to: null, auto: 'on', thermo: 'off', mode: 'pv', live: h, manual_on: true };
  const dev = { id: 'd1', name: 'Luftentfeuchter', ent: 'switch.trocken', kind: 'entity', hi: 60, lo: 47, hi_away: 65, hi_night: 70, boost_hi: 52, pv_only: true, pv_safe: 70, pv_min: 300, pv_on: 2, pv_off: 5, pv_soc: 0, boost: 'off', lph: .4, cap_l: 3, watt: 240, power: '', tank: '', tgt: '', tgt_mode: 'min', night: true, n_from: '22:00', n_to: '07:00', n_mode: 'off', n_quiet: true, n_msg: true, minrun: 15, lock: 10, vent: false, run_w: 20, high_h: 4, filter_h: 0, ask: { on: true, time: '08:00', until: '12:00', miss: 'same', rooms: [], push: [], home_only: true }, msg: { full: true, high: true, noloc: true, filter: false, stall: true } };
  const hist = [0, 120, 165, 60, 0, 140, 95].map((x, i) => ({ d: iso(i), l: 'e_bad', name: 'Bad', h: 'ok', min: x })), st = { min: 580, kwh: 2.3, eur: .7, lit: 4.1, rooms: [['Bad', 7]] };
  const L = lf || {}, D = { rooms: [{ id: 'e_bad', name: 'Bad', hum: 43 }, { id: 'e_wz', name: 'Wohnzimmer', hum: 46 }, { id: 'e_sz', name: 'Schlafzimmer', hum: 52 }, { id: 'ms1', name: 'Keller', hum: 71, ms: true }], cfg: { devs: [dev] }, max: 4,
    devs: { d1: { loc: 'e_bad', off_day: '', hist, stats: { day: st, week: st, month: st, year: st }, ask: { phase: 'open', conf: false, how: '', yest: 'e_bad', yest_name: 'Bad', offer: [] }, ...L,
      live: { code: 'ok', why: ['Feuchte 43 % in Ordnung. Mit PV-Überschuss ein ab 52 %.'], hint: '', on: false, running: false, hum: 43, full: false, fill: null, msgs: [], today_min: 0, open: [], night: false, away: false, jetzt: null, power: 0, ...(L.live || {}) } } } };
  el._lfD = { ...D, ts: Date.now() + 1e10 }; el._ehD = { heaters: [heizer], trash: [] };
  H.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); if (/^(lf_|heizer_)/.test(t)) window.__rufe.push(m);
    if (window.__fehler && /cmd$/.test(t)) throw { code: 'invalid_input', message: window.__fehler };
    if (t.startsWith('lf_')) return D; if (t.startsWith('heizer_')) return { heaters: [heizer], trash: [] }; return ws0(m); };
  el._gen = { ...(el._gen || {}), pv: { sensor: 'sensor.netz', sign: 'export', reserve: 200, delay: 3, minrun: 10, price: 32, price_mode: 'fix', feed: 8, feed_mode: 'fix' } };
  el.hass = H; el._render();
}"""
LF, EH = "{ type: 'lfrk', id: 'e_bad', d: 'd1' }", "{ type: 'rkhtr', id: 'e_bad' }"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _blatt(browser, was, lf=None, htr=None, groesse="ipad", netz=0):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    pg.evaluate(f"() => {{ window.__netz = {netz}; }}")
    pg.evaluate(GERAETE, [lf, htr])
    U.zeige(pg, "fh")
    pg.wait_for_timeout(400)
    pg.evaluate(f"() => {{ el._modal = {was}; el._renderModal(); }}")
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def _text(pg, sel=".sheet.gb"):
    return pg.locator(sel).inner_text().replace("\u00a0", " ")


def _rufe(pg, art):
    return [x for x in pg.evaluate("() => window.__rufe") if x["type"].endswith(art)]


def _klick(pg, sel):
    pg.click(".sheet.gb " + sel)
    pg.wait_for_timeout(200)


def test_entfeuchter_stand_und_standort(browser):
    ctx, pg, fehler = _blatt(browser, LF)
    t = _text(pg)
    for x in ("43 %", "Luft ist trocken genug", "Mit Sonne läuft er ab 52 % an", "aus bei 47 %", "ab 70 % immer", "Steht er heute noch hier?", "7 Tage: 9:40 h · 2,3 kWh · 4,1 l Wasser", "nur mit Sonne", "22:00 bis 07:00 aus", "4 von 5 an"):
        assert x in t, x
    assert pg.locator(".sheet.gb .gbt button").count() == 6 and pg.locator(".gbw em i").count() == 7
    _klick(pg, "[data-act=lfxconf]")
    assert _rufe(pg, "lf_cmd")[-1]["cmd"] == "loc"
    _klick(pg, "[data-act=lfxloc]")
    assert "Wo steht er heute?" in _text(pg)
    _klick(pg, "[data-k=e_wz]")
    assert pg.locator("[data-act=gbxortok]").inner_text() == "Bestätigen: Wohnzimmer"
    _klick(pg, "[data-act=gbxortok]")
    assert _rufe(pg, "lf_cmd")[-1]["arg"] == "e_wz" and pg.evaluate("() => [el._modal.type, el._modal.id].join()") == "lfrk,e_wz"
    assert not fehler, fehler
    ctx.close()


def test_jetzt_trocknen_heute_aus_automatik(browser):
    ctx, pg, fehler = _blatt(browser, LF)
    _klick(pg, ".gbs [data-k=jetzt]")
    t = _text(pg)
    assert "1 Stunde" in t and "höchstens 0,24 kWh, 0,08 €" in t and "höchstens 4 Stunden" in t
    _klick(pg, "[data-k=ziel]")
    _klick(pg, "[data-act=gbxlos]")
    r = _rufe(pg, "lf_cmd")[-1]
    assert (r["cmd"], r["arg"], r["dev"]) == ("jetzt", "ziel", "d1") and pg.locator(".gbs").count() == 1
    _klick(pg, ".gbs [data-k=off]")
    assert _rufe(pg, "lf_cmd")[-1]["cmd"] == "off_today"
    pg.evaluate(GERAETE, [{"live": {"code": "day_off"}}, None])
    pg.evaluate("() => el._renderModal()")
    assert "Auch der Schimmelschutz ruht" in _text(pg) and pg.locator(".gbs .on").inner_text() == "Heute aus"
    _klick(pg, ".gbs [data-k=auto]")
    assert _rufe(pg, "lf_cmd")[-1]["cmd"] == "on_today"
    assert not fehler, fehler
    ctx.close()


def test_grund_steht_im_blatt_wenn_es_nicht_geht(browser):
    for was in (LF, EH):
        ctx, pg, _ = _blatt(browser, was)
        pg.evaluate("() => { window.__fehler = 'Elektroheizer: Ein Fenster ist offen'.slice(window.el._modal.type === 'lfrk' ? 15 : 0); }")
        _klick(pg, ".gbs [data-k=jetzt]")
        _klick(pg, "[data-act=gbxlos]")
        assert pg.locator(".sheet.gb .gbox").inner_text() == "Ein Fenster ist offen"
        assert pg.locator("[data-act=gbxlos]").is_enabled()
        ctx.close()


def test_tank_und_laufend(browser):
    ctx, pg, _ = _blatt(browser, LF, {"live": {"code": "full", "full": True, "hum": 58}})
    assert "Tank ist voll" in _text(pg, ".gbst") and pg.locator(".gbc").count() == 2
    _klick(pg, "[data-act=lfxtank]")
    assert _rufe(pg, "lf_cmd")[-1]["cmd"] == "tank_empty"
    ctx.close()
    ctx, pg, _ = _blatt(browser, LF, {"ask": {"phase": "done", "conf": True}, "live": {"code": "jetzt", "on": True, "running": True, "hum": 56, "since": 1797669060, "jetzt": {"bis": 1797673260, "ziel": False}}})
    t = _text(pg)
    assert "Trocknet bis" in t and "Von Hand gestartet" in t and "heute bestätigt" in t and pg.locator(".gbs .on").inner_text() == "Jetzt trocknen"
    ctx.close()


def test_thema_zielfeuchte_speichert(browser):
    ctx, pg, fehler = _blatt(browser, LF)
    for k, _i, name in pg.evaluate("() => el.constructor.GB_LF"):
        _klick(pg, f".gbt [data-k={k}]")
        assert name in pg.locator(".gbth").inner_text() and pg.locator(".lftabs").count() == 0
        _klick(pg, ".foot2 [data-act=gbxzur]")
    _klick(pg, ".gbt [data-k=ziel]")
    for _ in range(9):
        _klick(pg, "[data-act=lfxstep][data-k=boost_hi][data-v='1']")
    _klick(pg, "[data-act=lfxsave]")
    d = _rufe(pg, "lf_set")[-1]["cfg"]["devs"][0]
    assert d["boost_hi"] == 61 and d["hi"] == 61 and pg.evaluate("() => el._modal.type") == "lfrk"
    assert not fehler, fehler
    ctx.close()


def test_heizer_stand_und_bedienung(browser):
    ctx, pg, fehler = _blatt(browser, EH)
    t = _text(pg)
    for x in ("18,4°", "Noch 1,6° bis zum Ziel", "Startet ab 1,2 kW Überschuss, gerade 0 W. Bis dahin heizt der Heizkörper.", "Stufe 3 · 1,5 kW", "ab 1,7 kW Überschuss", "7 Tage: 6,8 kWh · 96 % Sonne", "3 Stufen, bis 1,5 kW", "den ganzen Tag"):
        assert x in t, x
    _klick(pg, ".gbs [data-k=jetzt]")
    assert "höchstens 0,75 kWh, 0,24 €" in _text(pg)
    _klick(pg, "[data-act=gbxlos]")
    r = _rufe(pg, "heizer_cmd")[-1]
    assert (r["hid"], r["cmd"], r["arg"]) == ("h1", "jetzt", "30")
    _klick(pg, ".gbs [data-k=pause]")
    assert _rufe(pg, "heizer_cmd")[-1]["cmd"] == "pause"
    pg.evaluate(GERAETE, [None, {"status": "aus"}])
    pg.evaluate("() => el._renderModal()")
    _klick(pg, "[data-k=morgen]")
    assert _rufe(pg, "heizer_cmd")[-1]["arg"] == "morgen"
    assert not fehler, fehler
    ctx.close()


def test_heizer_fuellt_die_stufen_mit_sonne(browser):
    ctx, pg, _ = _blatt(browser, EH, None, {"status": "pv", "stufe": 2, "watt_now": 1300, "thermo_aktiv": True}, netz=280)
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.gbsf u i')].map((x) => parseInt(x.style.width))") == [100, 100, 40]
    t = _text(pg)
    assert "Stufe 2 von 3" in t and "1,58 kW Überschuss. Der Heizkörper ist so lange aus." in t
    ctx.close()


def test_heizer_themen(browser):
    ctx, pg, fehler = _blatt(browser, EH)
    for k, _i, name in pg.evaluate("() => el.constructor.GB_EH"):
        if k == "raum":
            continue
        _klick(pg, f".gbt [data-k={k}]")
        assert name in pg.locator(".gbth").inner_text(), k
        _klick(pg, ".foot2 [data-act=gbxzur]")
    _klick(pg, ".gbt [data-k=ziel]")
    _klick(pg, "[data-act=gbxsw]")
    assert pg.locator("[data-act=gbxsw]").get_attribute("aria-checked") == "true"
    _klick(pg, "[data-act=ehxstep][data-v='0.5']")
    _klick(pg, "[data-act=ehxsave]")
    h = _rufe(pg, "heizer_update")[-1]["heater"]
    assert h["plan"] is True and h["target"] == 20.5 and h["steps"] == [1000, 1300, 1500] and pg.evaluate("() => el._modal.type") == "rkhtr"
    pg.click(".gbt [data-k=raum]")
    pg.wait_for_timeout(200)
    assert "In anderen Raum stellen" in pg.locator("#modal .sheet").inner_text()
    pg.click(".foot2 [data-act=ehxmvno]")
    pg.wait_for_timeout(200)
    _klick(pg, ".gbt [data-k=geraet]")
    pg.click("[data-act=ehxdel]")
    pg.wait_for_timeout(200)
    assert "entfernen?" in pg.locator("#modal .sheet").inner_text()
    assert not fehler, fehler
    ctx.close()


@pytest.mark.parametrize("was", [LF, EH])
def test_handy_ohne_ueberlauf(browser, was):
    ctx, pg, _ = _blatt(browser, was, groesse="iphone")
    b = pg.evaluate("() => { const s = el.shadowRoot.querySelector('.sheet.gb'), f = s.querySelector('.foot2 .btn2').getBoundingClientRect(); return [s.scrollWidth - s.clientWidth, f.bottom <= innerHeight, [...s.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().height < 40).length]; }")
    assert b[0] <= 0 and b[1] and b[2] == 0, b
    ctx.close()


def test_tablet_zeigt_dieselbe_bedienung(browser):
    ctx, pg, fehler = _blatt(browser, "null", groesse="fire")
    pg.evaluate("() => { el._tmModeSet('on'); el._render(); }")
    pg.wait_for_timeout(600)
    pg.evaluate("() => { el._modal = { type: 'tm2room', id: 'e_bad', tab: 'dev' }; el._renderModal(); }")
    pg.wait_for_timeout(400)
    assert pg.locator(".gbbx").count() == 2 and pg.locator(".gbbx .gbs").count() == 2
    pg.click(".gbbx [data-act=gbxeh][data-k=jetzt]")
    pg.wait_for_timeout(200)
    assert "Jetzt heizen" in _text(pg)
    _klick(pg, ".foot2 [data-act=gbxzur]")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._modal.type") == "tm2room"
    assert not fehler, fehler
    ctx.close()
