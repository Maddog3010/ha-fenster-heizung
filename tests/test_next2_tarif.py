"""next2 N4.8: Modul 14 Stromtarif in der Schablone."""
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
  window.__states = S; el.hass = window.__mkHass(S);
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime() / 1000, now = Date.now() / 1000;
  const curve = (h, tm) => { let v = 24 + 5 * Math.sin((h - 4) / 24 * 2 * Math.PI) - 7 * Math.exp(-Math.pow((h - 13) / 2.6, 2)) + 14 * Math.exp(-Math.pow((h - 18.5) / 1.8, 2)) + 8 * Math.exp(-Math.pow((h - 7.5) / 1.3, 2)); if (tm) v -= 4 + 9 * Math.exp(-Math.pow((h - 12.5) / 2.2, 2)) * (1 + 0.2); return Math.round(v * 10) / 10; };
  const series = []; for (let i = 0; i < 192; i++) { const s = t0 + i * 900, h = (i % 96) / 4; series.push({ s, d: 900, ct: curve(h, i >= 96) }); }
  const rng = (a, b) => series.filter((x) => x.s >= a && x.s < b), avg = (l) => l.reduce((p, x) => p + x.ct, 0) / l.length;
  const day = (k) => { const l = rng(t0 + k * 86400, t0 + (k + 1) * 86400); return { avg: avg(l), min: Math.min(...l.map((x) => x.ct)), max: Math.max(...l.map((x) => x.ct)), hours: 24, neg: l.filter((x) => x.ct < 0).length }; };
  const T = day(0), M = day(1);
  const win = (from, to, n) => { let b = null; for (let i = 0; i + n <= series.length; i++) { const w = series.slice(i, i + n); if (w[0].s < from || w[n - 1].s + 900 > to) continue; const a = avg(w); if (!b || a < b.avg) b = { s: w[0].s, e: w[n - 1].s + 900, avg: a }; } return b; };
  const best = win(now, t0 + 86400, 12), bestTm = win(t0 + 86400, t0 + 2 * 86400, 12);
  const cur = series.find((x) => x.s <= now && now < x.s + x.d) || series[40], nxt = series.find((x) => x.s >= now + 3600) || cur;
  let until = null; const lvOf = (c) => (c < 0 ? 'neg' : c <= T.avg - 3 ? 'cheap' : c >= T.avg + 4 ? 'dear' : 'normal'); const lv0 = lvOf(cur.ct);
  for (const x of series) { if (x.s > cur.s && lvOf(x.ct) !== lv0) { until = x.s; break; } }
  const slots = []; { const used = []; for (let k = 0; k < 4; k++) { let b = null; for (let i = 0; i + 4 <= series.length; i++) { const w = series.slice(i, i + 4); if (w[0].s < now || used.some((u) => w[0].s < u.e && w[3].s + 900 > u.s)) continue; const a = avg(w); if (!b || a < b.avg) b = { s: w[0].s, e: w[3].s + 900, avg: a }; } if (b) { used.push(b); slots.push(b); } } }
  const neg = series.find((x) => x.ct < 0 && x.s + 900 > now), dear = series.filter((x) => x.s > now).sort((a, b) => b.ct - a.ct)[0];
  const devs = [
    { id: 'g1', name: 'Waschmaschine', typ: 'wasch', on: true, dur: 7200, n: 9, by: 18, from: null, w: { s: best.s, e: best.s + 7200, avg: best.avg + 1.2, sun: 34, save: 0.18, now: false }, rem: null },
    { id: 'g2', name: 'Trockner', typ: 'trockner', on: true, dur: 5400, n: 6, by: null, from: null, curve: true, w: { s: now, e: now + 5400, avg: cur.ct, sun: 0, save: 0, now: true }, rem: null },
    { id: 'g3', name: 'Spülmaschine', typ: 'spuel', on: true, dur: 8100, n: 12, by: 7, from: 20, w: { s: bestTm.s + 3600, e: bestTm.s + 11700, avg: bestTm.avg + 0.8, sun: 12, save: 0.22, now: false }, rem: bestTm.s + 3000 },
    { id: 'g4', name: 'Kühlschrank', typ: 'kuehl', on: false, dur: 0, n: 0 }];
  const week = Array.from({ length: 7 }, (_, i) => { const dt = new Date(d0.getTime() + i * 86400e3); const a = 27 + 3 * Math.sin(i * 1.3); return { d: dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'), avg: a, min: a - 12, max: a + 14, tomorrow: i === 1, neg: i === 1 }; });
  const days = Array.from({ length: 28 }, (_, i) => ({ d: '2026-11-' + String(i + 1).padStart(2, '0'), kwh: 8 + (i % 5), ct: 24 + 6 * Math.sin(i / 3), lv: 'normal' }));
  const cfg = { alarm: { to: ['notify.mobile_app_iphone'], below: { on: true, ct: 15 }, above: { on: true, ct: 40 }, neg: { on: true }, tomorrow: { on: true } }, sun: true, devs: {} };
  const alarm = { below: win(now, t0 + 2 * 86400, 4), above: { s: t0 + 17.5 * 3600, e: t0 + 20 * 3600 }, neg: neg ? { s: neg.s, e: neg.s + 7200 } : null, tomorrow: true, targets: ['notify.mobile_app_iphone'] };
  const alog = [{ t: now - 14 * 3600, title: 'Strom günstig', msg: 'Unter 15 ct von 12:00 bis 14:15 Uhr.' }, { t: now - 30 * 3600, title: 'Preise für morgen da', msg: 'Ø 22,4 ct, günstigste Stunden 12–15 Uhr.' }];
  const d = { src: 'tibber', src_name: 'Tibber', boerse: false, series, found: [{ id: 'tibber', name: 'Tibber', res: '15 Minuten' }], cfg,
    now: { ct: cur.ct, lv: lvOf(cur.ct), until, next_h: nxt.ct }, today: T, tomorrow: M, best, best_tomorrow: bestTm, slots, neg: neg ? { s: neg.s, min: Math.min(...series.map((x) => x.ct)) } : null, dear: dear ? { s: dear.s, ct: dear.ct } : null,
    devs, alarm, alog, week, hist_days: 212, saved_m: { n: 20, save: 6.4, kwh: 238 } };
  el._tfD = { ts: Date.now() + 1e10, d };
  el._tfCk = { per: 'm', ref: '2026-11', ts: Date.now() + 1e10, d: { per: 'm', ref: '2026-11', title: 'November 2026', n: 28, eb: true, first: true, ready: true, paid: 71.4, fix: 78.2, save: 6.8, ct: 25.1, cmp_ct: 32.0, cmp_own: true, kwh: 284, base: 0, est: 0, days } };
  const SS = { ...window.__states }; if (el._mdState) { try { el._mdState().on.dt = true; el._mdState().on.gs = true; } catch (_) {} }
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
    U.zeige(pg, "dt")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2tf')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2tf').getAttribute('satz')").startswith("Strompreis jetzt")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Jetzt", "Nächste Stunde", "Bestes Fenster", "Morgen"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.tfbnr')"), "kein alter Banner"
    assert pg.evaluate("() => ['.tfband', '.tfdev', '.tfal', '.tfsl'].every((s) => !!el.shadowRoot.querySelector('sw-modulseite.n2tf ' + s))")
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2tf').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true }))")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !!el._modal && el._modal.type === 'tfset'")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    ctx.close()


def test_ohne_quelle_einfache_seite(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._tfD = { ts: Date.now() + 1e10, d: { error: true } }; el._render(); }")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2tf').getAttribute('satz')") == "Noch keine Strompreise."
    ctx.close()
