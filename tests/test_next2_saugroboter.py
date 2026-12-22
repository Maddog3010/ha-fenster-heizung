"""next2 N4.15: Saugroboter (Addon-Vertrag der Schablone)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ADDON = (pathlib.Path(__file__).resolve().parents[1] / "frontend-src" / "module" / "saugroboter.js").read_text(encoding="utf-8")

MOCK = """async (src) => {
  const S = Object.assign({}, window.__states);
  const L = (id, st, br) => { S[id] = { entity_id: id, state: st, attributes: { friendly_name: id.split('.')[1].replace(/_/g, ' '), supported_color_modes: ['brightness'], brightness: br }, last_changed: new Date(Date.now() - 3600e3).toISOString(), last_updated: new Date().toISOString() }; };
  L('light.wohnzimmer_decke', 'on', 180); L('light.wohnzimmer_steh', 'on', 90); L('light.kueche', 'off', 0); L('light.bad', 'on', 255); L('light.flur', 'off', 0);
  window.__states = S; el.hass = window.__mkHass(S);
  el._fmD = { d: [{ id: 'saugroboter', mid: 'saugroboter', status: 'on', err: '', hinweis: '', summary: {} }] };
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const mod = await import(url);
  const def = mod.default(el._fmApi());
  if (typeof def.mixin === 'function') { const P = Object.getPrototypeOf(el); Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== 'constructor').forEach((n) => { P[n] = def.mixin.prototype[n]; }); }
  el._fmDefs = { saugroboter: def };
  el._fmX = { saugroboter: { d: { now: Date.now() / 1000, robots: [
      { ent: 'vacuum.rocky', name: 'Rocky', state: 'cleaning', st_txt: 'Reinigt', battery: 62, prog: 40, room: 'kueche', min: 12, m2: 18, caps: { locate: true }, parts: [{ name: 'Hauptbürste', pct: 72 }], mapped: ['kueche', 'flur'], run: null },
      { ent: 'vacuum.robbi', name: 'Robbi', state: 'docked', st_txt: 'In der Station', battery: 100, caps: { locate: false }, parts: [], mapped: ['bad'], run: null }],
    areas: [{ id: 'kueche', name: 'Küche', st: 'ok', ratio: 0.3, live: true, robs: ['vacuum.rocky'] }, { id: 'flur', name: 'Flur', st: 'due', ratio: 1.2, live: false, robs: ['vacuum.rocky'] }, { id: 'bad', name: 'Bad', st: 'ok', ratio: 0.5, live: false, robs: ['vacuum.robbi'] }],
    stats: { n: 5, m2: 120 }, week: [], runs: [], all_vac: ['vacuum.rocky', 'vacuum.robbi'], all_areas: [{ id: 'kueche', name: 'Küche' }, { id: 'flur', name: 'Flur' }, { id: 'bad', name: 'Bad' }],
    cfg: { main: 'auto', robots: {}, areas: {}, notify: { to: [], stuck: true, done: false } } }, ts: Date.now() + 1e10, busy: false, tab: 'now', sel: [], stab: 'rob' } };
  try { el._mdState().on.saugroboter = true; } catch (_) {}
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
    U.zeige(pg, "saugroboter")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ad-saugroboter')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Sauber", "Roboter", "Fahrten", "Fläche"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2adk .srrob').length") == 2
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2adst .srseg button').length") == 3
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_einstellungen_im_blatt(browser):
    ctx, pg, _ = _seite(browser)
    pg.evaluate("() => el._act('fmxa', { dataset: { fm: 'saugroboter', a: 'settings' } })")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ad-saugroboter') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()


def test_schalter_fehler_und_neustart(browser):
    """N9c: feste Module lassen sich unter Einstellungen › Module schalten; nach einem Fehler gibt es „Erneut starten“."""
    ctx, pg, _ = _seite(browser)
    pg.evaluate("""() => { el._fmD.d[0].status = 'error'; el._fmD.d[0].err = 'Start fehlgeschlagen: Test'; el._render(); }""")
    assert "Start fehlgeschlagen" in pg.evaluate("() => el.shadowRoot.getElementById('main').textContent")
    assert pg.evaluate("""async () => { const w = []; const h = window.__mkHass(window.__states), alt = h.callWS; h.callWS = async (m) => { w.push(m); if (m.type === 'fenster_heizung/module_stand') return { module: [{ id: 'saugroboter', mid: 'saugroboter', status: 'on', summary: {} }] }; return alt(m); }; el._hass = h; el.hass = h;
      el.shadowRoot.querySelector('[data-act=fmxneu]').click(); await new Promise((r) => setTimeout(r, 900)); return w.some((m) => m.type === 'fenster_heizung/module_stand' && m.neu === true) && el._fmAn('saugroboter'); }""")
    pg.evaluate("() => { el._stOpen = true; el._stA = 'md'; el._render(); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.mdsr .sw')].map((b) => b.dataset.k).filter((k) => ['mu','li','abrechnung','saugroboter'].includes(k)).sort().join()") == "abrechnung,li,mu,saugroboter"
    t = pg.evaluate("() => el.shadowRoot.getElementById('main').textContent")
    assert "Addon" not in t
    ctx.close()


def test_kein_katalog_code_mehr():
    """Fertig, wenn kein Katalog-Code mehr da ist."""
    import re
    R = pathlib.Path(__file__).resolve().parents[1]
    P = [*(R / "frontend-src" / "parts").glob("*.js"), *(R / "frontend-src" / "module").glob("*.js"), *(R / "custom_components").rglob("*.py")]
    treffer = [f"{p.name}: {m.group(0)}" for p in P if p.name != "02b-releases.js" for m in re.finditer(r"addons_get|addons_act|addon_call|addon\.json|CATALOG_URL|AddonManager|_adState|strom-waerme-addons", p.read_text(encoding="utf-8"))]
    assert not treffer, treffer
