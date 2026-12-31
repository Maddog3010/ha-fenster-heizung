"""next2 N4.11: Modul 20 Abrechnungen (Addon) in der Schablone."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ADDON = (pathlib.Path(__file__).resolve().parents[1] / "frontend-src" / "module" / "abrechnung.js").read_text(encoding="utf-8")

MOCK = """async (src) => {
  const S = Object.assign({}, window.__states);
  window.__states = S; el.hass = window.__mkHass(S);
  const ML = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
  const fc = (total, erg, ded) => ({ total, ergebnis: erg, erg_lo: erg - 40, erg_hi: erg + 40, deckung: ded, vergangen: 354, tage: 365, start: '2026-01-01', ende: '2027-01-01', zahl: 'jahr', monate: ML.map((l, i) => { const k = total / 12 * (i >= 9 ? 1.3 : 0.8), a = i < 11 ? 1 : 0.6; return { l, kosten: k, zahl: (total - erg) / 12, k, k_bis: k * a, u: i < 11 ? 0 : 6, cum_k: k * (i + 1) * 0.9, cum_z: (total - erg) / 12 * (i + 1), anteil: a }; }), abschlaege: [], gezahlt: total - erg, bisher: total * 0.97, ab_total: total - erg, avg_ct: 31.9, menge_bisher: 3400, unit: 'kWh', jahr_v: 3500, geschaetzt: false, empf: null, einmal: 0, abzug: 0, wetter: null, basis: 'Ablesungen', gruende: [] });
  const D = {
    now: '2026-12-19T09:41', today: '2026-12-19',
    contracts: [
      { id: 'c1', sparte: 'strom', anbieter: 'Stadtwerke', tarif: 'Strom Fix 24', aktiv: true, beginn: '2025-01-01', periods: [{ ab: '2025-01-01', ap: 31.9, gp: 12.5 }], meters: ['m1'], abschlag: { betrag: 95, tag: 1, rhythmus: 'monat' } },
      { id: 'c2', sparte: 'gas', anbieter: 'Stadtwerke', tarif: 'Erdgas Fix', aktiv: true, beginn: '2025-04-01', periods: [{ ab: '2025-04-01', ap: 9.9, gp: 14.9 }], meters: ['m2'], abschlag: { betrag: 140, tag: 1, rhythmus: 'monat' } }],
    meters: [{ id: 'm1', art: 'strom_bezug', name: 'Stromzähler', readings: [], rows: [{ t: '2026-12-01', v: 18240.5, per: 12.3 }, { t: '2026-11-01', v: 18008.1, per: 11.8 }], unit: 'kWh', dec: 1, digits: 6 }, { id: 'm2', art: 'gas', name: 'Gaszähler', readings: [], rows: [], unit: 'm³', dec: 2, digits: 5 }, { id: 'm3', art: 'wasser', name: 'Wasserzähler', readings: [], rows: [], unit: 'm³', dec: 3, digits: 5 }],
    cards: { strom: { id: 'c1', u: { ct: 31.9, unit: 'kWh', grund: 12.5 }, fc: fc(1180, 142, 112) }, gas: { id: 'c2', u: { ct: 9.9, unit: 'kWh' }, fc: fc(1420, -85, 94) }, wasser: null, einspeisung: null },
    sum: { ergebnis: 57, lo: -40, hi: 150, teile: ['strom', 'gas'], einspeisung: null },
    events: [{ t: 'Ablesung Strom', d: '2026-12-31' }, { t: 'Abschlag Gas', d: '2027-01-01' }],
    rechnungen: [], fahrzeuge: [], vorraete: [], home_ct: 31.9, notify_svc: [], todos: [],
    opts: { verbrauch: { strom: 3500, gas: 15000, wasser: 90, einspeisung: 0 }, mirror: true, notify: [], remind: { on: true, tage: 14 }, tol: 5, todo: '' }, managed: {}, haus: {}, tibber: false, m8: [], energy: null, max: false, m3gas: false, imp_n: 0, ebuch: false, muell: null };
  el._fmD = { d: [{ id: 'abrechnung', mid: 'abrechnung', status: 'on', err: '', hinweis: '', summary: {} }], ts: Date.now() + 1e10 };
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const mod = await import(url);
  const def = mod.default(el._fmApi());
  if (typeof def.mixin === 'function') { const P = Object.getPrototypeOf(el); Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== 'constructor').forEach((n) => { P[n] = def.mixin.prototype[n]; }); }
  el._fmDefs = { abrechnung: def };
  el._fmX = { abrechnung: { d: D, ts: Date.now() + 1e10, busy: false, tab: 'ov', cid: '', mid: '', csp: '', cmon: -1, asp: '', iid: '', fkp: 'jahr', trip: '', lk: {}, deep: true } };
  try { el._mdState().on.abrechnung = true; } catch (_) {}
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
    pg.evaluate(MOCK, ADDON)
    U.zeige(pg, "abrechnung")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ab')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ab').getAttribute('satz')").startswith("Abrechnungsjahr bis 19.12.2026: +57 €")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Ergebnis", "Verträge", "Zähler", "Nächster Termin"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_reiter_wechseln_und_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('.abtabs button[data-k=ab]').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el.shadowRoot.querySelector('.abtabs button.on').dataset.k") == "ab"
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.card.hero')")
    pg.evaluate("() => el._admin = () => true; el._render()")
    pg.wait_for_timeout(300)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ab').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true }))")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    ctx.close()


def test_laedt_noch_einfache_seite(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK, ADDON)
    pg.evaluate("() => { el._fmX.abrechnung.d = null; el._fmX.abrechnung.busy = true; }")
    U.zeige(pg, "abrechnung")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ab').getAttribute('satz')") == "Die Abrechnungen werden geladen."
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ab') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()


def test_einstellungen_nach_themen(browser):
    """v1.8: Übersicht mit Stand je Zeile, ein Thema je Seite; gespeichert wird alles zusammen, auch „3.500“ als 3500."""
    ctx, pg, fehler = _seite(browser, "iphone")
    pg.evaluate("""async (src) => { window.__ruf = []; const a = { ...el._fmApi(), call: (id, cmd, x) => { window.__ruf.push([cmd, x]); return Promise.resolve(el._fmX.abrechnung.d); } };
      const mod = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); el._fmDefs = { abrechnung: mod.default(a) }; el._admin = () => true; Object.assign(el._fmX.abrechnung.d, { notify_svc: ['mobile_app_test_s_iphone', 'send_message'] });
      el._hass.devices.x = { name: 'Test’s iPhone' }; el._fmDefs.abrechnung.act(el, 'settings', { dataset: {} }); }""", ADDON)
    q = lambda s: pg.evaluate("(s) => [...el.shadowRoot.querySelectorAll('#modal ' + s)].map((x) => x.textContent.trim().replace(/\\s+/g, ' '))", s)  # noqa: E731
    k = lambda s: (pg.evaluate("(s) => el.shadowRoot.querySelector('#modal ' + s).click()", s), pg.wait_for_timeout(150))  # noqa: E731
    pg.wait_for_timeout(400)
    assert q(".abse .be b") == ["Preise und Anbindung", "Meldungen", "Hochrechnung und Prüfung"] and not q("a")
    k("[data-a=spg][data-k=melden]")
    assert q(".gsch") == ["Test’s iPhone"]
    k("[data-a=snot]")
    k(".bez")
    assert "an Test’s iPhone" in q(".abse .be small")[1]
    k("[data-a=ssave]")
    o = [x for c, x in pg.evaluate("() => __ruf") if c == "opts"][0]["opts"]
    assert o["verbrauch"] == {"strom": 3500, "gas": 15000, "wasser": 90, "einspeisung": 0} and o["notify"] == ["notify.mobile_app_test_s_iphone"] and o["remind"] == {"on": True, "tage": 14}
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.abfoot') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()
