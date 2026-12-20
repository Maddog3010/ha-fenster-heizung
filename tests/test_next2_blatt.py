"""next2 H3.2: gemeinsames Einstellungen-Blatt – Desktop von rechts, Handy von unten, Reiter oben, „Fertig“ unten."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

EN = """(range) => {
  const E = el._enState(); E.range = range; E.off = 0; E.cmp = 'prev';
  el._enLoad = () => {}; el._enConfigured = () => true; el._enNote = () => '';
  el._enNow = () => ({ pv: 3200, house: 820, exp: 1400, imp: 0, bc: 980, dis: 0, pv2h: 820, b2h: 0, hasBat: true, soc: 76 });
  el._enSum = () => el._enState().range === 'day' ? { pv: 9.8, pvb: 0, exp: 3.1, imp: 2.4, house: 8.6 } : { pv: 412, pvb: 0, exp: 98, imp: 112, house: 386 };
  el._enPrevSum = () => el._enState().range === 'day' ? { pv: 7.1, exp: 2.0, imp: 3.9, house: 9.2 } : { pv: 349, exp: 80, imp: 130, house: 402 };
  el._enH = { key: range + ':0' };
  el._enBk = () => { const o = []; for (let i = 0; i < 31; i++) { const k = (i * 37) % 11, f = i < 19; o.push({ d: new Date(2026, 11, i + 1, 12), pv: f ? 8 + k * 1.6 : 0, exp: f ? 1 + (i % 4) * 0.8 : 0, imp: f ? 2 + ((i * 7) % 5) * 0.9 : 0, bchg: f ? 2 : 0, bdis: f ? 1.5 + ((i * 5) % 4) * .6 : 0 }); } return o; };
  el._enSamples = () => { const o = []; for (let m = 0; m <= 581; m += 5) { const h = m / 60, sun = Math.max(0, Math.sin((h - 7.5) / 9 * Math.PI)) * 4200; const house = 450 + (h > 6.5 && h < 8 ? 1400 : 0) + (h > 9 ? 300 : 0); const sd = Math.min(house, sun), bd = h < 7.5 ? Math.min(house, 400) : 0; o.push({ t: m, pv: sun, exp: Math.max(0, sun - house - 900), imp: Math.max(0, house - sd - bd), house, sd, bd }); } return o; };
  el._htrRooms = () => [{ htr: { heute_kwh: 2.1, heute_pv_kwh: 1.2 } }];
}"""
GS = """(rg) => {
  const G = el._gsState(); G.goal = 30; G.notify = [];
  G.devices = [{ id: 'w', name: 'Waschmaschine', typ: 'wasch', ent: 'sensor.w', thr: 5, end: 3 }, { id: 's', name: 'Spülmaschine', typ: 'spuel', ent: 'sensor.s', thr: 5, end: 3 },
    { id: 't', name: 'Trockner', typ: 'trockner', ent: 'sensor.t', thr: 5, end: 3 }, { id: 'k', name: 'Kühlschrank', typ: 'kuehl', ent: 'sensor.k', thr: 5, end: 3 }];
  el._gsRg = rg; el._gsOff = 0; el._gsLoad = () => {}; el._gsReady = () => true;
  const now = Date.now() / 1000, day = (o) => { const d = new Date(); d.setDate(d.getDate() - o); return d.toISOString().slice(0, 10); };
  const hist = {}; ['w', 's', 't', 'k'].forEach((id, j) => { hist[id] = []; for (let o = 0; o < 19; o++) { const f = [0.9, 1.1, 1.6, 0.35][j], k = ((o * 7 + j) % 5) / 5; hist[id].push({ d: day(o), s: f * (0.3 + k * 0.5), b: f * 0.15, g: f * (0.5 - k * 0.3), cost: f * 0.12, saved: f * 0.18 + k * 0.1, n: id === 'k' ? 0 : (o + j) % 2 }); } });
  el._gsD = { ts: Date.now(), hist, fc: [], bat: { mode: 'auto', ct: 14.2, sun: 68, eff: 90, kwh: 40 },
    devices: [
      { id: 'w', name: 'Waschmaschine', running: true, w: [1400, 200, 250], since: now - 42 * 60, med: 6600, runs: 12, last: { ts: (now - 86400) * 1000, kwh: 0.9, cost: 0.12, share: 74 }, cover: 76 },
      { id: 's', name: 'Spülmaschine', running: false, w: [0, 0, 0], best: { ts: now + 2 * 3600, day: 'today', pct: 92 }, med: 8400, runs: 9, advice: 'Teilweise Solar', cover: 41, last: { ts: (now - 3 * 86400) * 1000, kwh: 1.1, cost: 0.2, share: 61 } },
      { id: 't', name: 'Trockner', running: false, w: [0, 0, 0], best: { ts: now + 4 * 3600, day: 'today', pct: 81 }, remind: now + 4 * 3600, med: 5400, runs: 7, last: { ts: (now - 2 * 3600) * 1000, kwh: 1.6, cost: 0.31, share: 55 }, cover: 41 },
      { id: 'k', name: 'Kühlschrank', running: false, w: [0, 0, 0], last: null, cover: 41 }] };
  el._gsD.devices[2].last.ts = Date.now() - 2 * 3600e3;
}"""
EF = """(tab) => {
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
KNOPF = """() => { const sr = el.shadowRoot; const lit = sr.querySelector('sw-energie, sw-geraete'); const ms = lit ? lit.shadowRoot.querySelector('sw-modulseite') : sr.querySelector('sw-modulseite.n2ef'); ms.shadowRoot.querySelector('.ek').click(); }"""
SH = "el.shadowRoot.querySelector('#modal .sheet')"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _offen(browser, modul, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(EF, "now"); pg.evaluate(EN, "day"); pg.evaluate(GS, "day")
    U.zeige(pg, modul)
    pg.wait_for_timeout(400)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(400)
    pg.evaluate(KNOPF)
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


@pytest.mark.parametrize("modul,reiter", [("en", ["Strom", "Zähler", "Gas", "Anzeige"]), ("gs", ["Geräte", "Preise", "Akku-Kosten", "Darstellung", "Meldungen"]), ("ef", ["Kacheln", "Aussehen"])])
def test_blatt_von_rechts_mit_reitern(browser, modul, reiter):
    ctx, pg, fehler = _offen(browser, modul)
    assert pg.evaluate(f"() => {SH}.classList.contains('n2blatt')")
    assert [t.strip() for t in pg.evaluate(f"() => [...{SH}.querySelectorAll(':scope > .sh .seg button')].map((b) => b.textContent)")] == reiter
    r = pg.evaluate("() => { const r = " + SH + ".getBoundingClientRect(); return [r.right, r.top, r.bottom, r.width]; }")
    assert abs(r[0] - 1280) < 2 and r[1] <= 1 and r[2] >= 799 and r[3] <= 601, r
    assert pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('#modal .ov')).backdropFilter") in ("none", "")
    fuss = pg.evaluate(f"() => {SH}.querySelector(':scope > .foot2').getBoundingClientRect().bottom")
    assert fuss >= 795, "„Fertig“ steht unten"
    assert not fehler, fehler
    ctx.close()


def test_hausfluss_reiter_wechseln_ohne_neu_zeichnen(browser):
    ctx, pg, fehler = _offen(browser, "ef")
    sicht = lambda: pg.evaluate(f"() => [...{SH}.querySelectorAll(':scope > .lsec')].filter((x) => !x.hidden).map((x) => x.textContent.trim())")
    assert sicht()[0] == "Prüfung" and "Aussehen" not in sicht()
    pg.evaluate(f"() => [...{SH}.querySelectorAll('.n2bltabs button')][1].click()")
    assert sicht() == ["Bilder", "Aussehen", "Linien", "Kopfbereich"]
    pg.evaluate("() => el._renderModal()")
    pg.wait_for_timeout(200)
    assert sicht()[0] == "Bilder", "gewählter Reiter bleibt nach dem Neuzeichnen"
    assert not fehler, fehler
    ctx.close()


def test_handy_von_unten(browser):
    ctx, pg, fehler = _offen(browser, "gs", "iphone")
    r = pg.evaluate("() => { const r = " + SH + ".getBoundingClientRect(); return [r.left, r.right, r.bottom, r.height]; }")
    assert r[0] <= 1 and r[1] >= 389 and r[2] >= 843 and r[3] <= 844 * 0.93, r
    assert not fehler, fehler
    ctx.close()


def test_altes_fenster_ausserhalb_der_schablone(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate("() => { el._modal = { type: 'labset' }; el._renderModal(); }")
    pg.wait_for_timeout(300)
    assert not pg.evaluate(f"() => {SH}.classList.contains('n2blatt')"), "Module der Wellen B–D tragen sich erst beim Umbau ein"
    ctx.close()
