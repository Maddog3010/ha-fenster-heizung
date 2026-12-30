"""Dauertest für alle Module: Seite und Fenster bleiben beim Scrollen stehen, Schalter zeigen ihren Zustand, kein Modul springt weg.

Entstanden aus Nutzermeldungen (24.12.2026): Immer wieder einzelne Stellen, immer dieselbe Ursache – bei neuen Werten aus Home Assistant
wurde neu aufgebaut und dabei etwas vergessen. Hier läuft jedes Modul im Musterhaus, neue Module sind über _mdList() von selbst dabei.
"""
from __future__ import annotations

import pathlib
import sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
pw = pytest.importorskip("playwright.sync_api")
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

MODULE = ["st", "pn", "be", "eb", "ra", "fh", "ww", "en", "gs", "lu", "rb", "wp", "ev", "wx", "ga", "sf", "pl", "bt", "dt", "wa", "sp", "ef", "mk"]

VOR = """() => {
  const mk = window.__mkHass; window.__ein = {}; window.__kaputt = false; window.__rufe = [];
  const dv = [...new Set(Object.values(window.__E).filter((e) => e.platform === 'fenster_heizung').map((e) => e.device_id))][0];
  window.__states['switch.fr'] = { entity_id: 'switch.fr', state: 'on', attributes: {} }; window.__E['switch.fr'] = { entity_id: 'switch.fr', platform: 'fenster_heizung', device_id: dv };
  window.__mkHass = (s) => {
    const h = mk({ ...s, ...Object.fromEntries(Object.entries(window.__ein).map(([k, v]) => [k, { ...s[k], state: v }])) }); h.entities = { ...h.entities, ...window.__E };
    h.callService = async (d, sv, x) => { window.__rufe.push([d, sv, x.entity_id]); if (window.__kaputt) throw new Error('nein'); setTimeout(() => { window.__ein[x.entity_id] = sv === 'turn_on' ? 'on' : 'off'; window.__tick(); }, 300); };
    return h; };
  let n = 0; window.__tick = () => { n++; const s = window.__states, z = {};
    for (const k of Object.keys(s)) { const v = parseFloat(s[k].state); if (k.startsWith('sensor.') && v && String(v) === String(s[k].state)) z[k] = { ...s[k], state: String(Math.round((v + ((n % 3) - 1) * 0.1) * 100) / 100) }; }
    el.hass = window.__mkHass({ ...s, ...z }); };
  window.__w = (t) => new Promise((r) => setTimeout(r, t)); window.__tick();
}"""


@pytest.fixture(scope="module")
def browser():
    with pw.sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        yield b
        b.close()


@pytest.fixture(scope="module")
def haus(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    assert M.einrichten(pg) == []
    pg.evaluate(VOR)
    yield pg
    assert fehler == []
    ctx.close()


def test_liste_ist_vollstaendig(haus):
    assert sorted(haus.evaluate("() => el._mdList().map((m) => m.id)")) == sorted(MODULE)   # neues Modul: oben eintragen


@pytest.mark.parametrize("modul", MODULE)
def test_seite_bleibt_stehen_und_springt_nicht_weg(haus, modul):
    r = haus.evaluate("""async (m) => { const w = window.__w, s = document.scrollingElement, aus = [];
      el._stOpen = false; el._modal = null; el._renderModal(); el._mdActiveSet(m); el._render(); await w(500);
      s.scrollTop = 1e6; await w(60); const a = s.scrollTop;
      for (let i = 0; i < 5; i++) { window.__tick(); await w(70); aus.push(Math.abs(s.scrollTop - a) > 12 ? Math.round(s.scrollTop - a) : 0); }
      return [aus, el._mdActive()]; }""", modul)
    assert r == [[0] * 5, modul]


RAUM = "async () => { el._modal = null; el._mdActiveSet('fh'); el._render(); await window.__w(300); el._fhrAuf(el._collect().find((r) => r.sw).id); await window.__w(150); "
SW = "const q = () => el.shadowRoot.querySelector('#modal [data-act=\"sw\"]'), an = () => [q().classList.contains('on'), q().getAttribute('aria-checked')]; "


def test_schalter_im_raumfenster_reagiert_sofort(haus):
    r = haus.evaluate(RAUM + SW + "const o = [an()]; q().click(); o.push(an()); window.__tick(); await window.__w(60); o.push(an()); await window.__w(500); o.push(an()); return [o, window.__rufe.at(-1), el._swSoll]; }")
    assert r == [[[True, "true"], [False, "false"], [False, "false"], [False, "false"]], ["switch", "turn_off", "switch.fr"], {}]


def test_schalter_springt_bei_fehler_zurueck(haus):
    r = haus.evaluate(RAUM + SW + "window.__kaputt = true; const v = an()[0]; q().click(); const s = an()[0]; await window.__w(200); window.__kaputt = false; return [s !== v, an()[0] === v, el.shadowRoot.getElementById('toast').textContent]; }")
    assert r == [True, True, "Schalten hat nicht geklappt"]


def test_fenster_folgt_schalten_von_aussen(haus):
    r = haus.evaluate(RAUM + SW + "const v = an()[0]; window.__ein['switch.fr'] = v ? 'off' : 'on'; window.__tick(); await window.__w(900); window.__tick(); await window.__w(900); return an()[0] !== v; }")
    assert r is True


def test_fenster_behaelt_scrollstelle_und_eingaben(haus):
    haus.set_viewport_size({"width": 390, "height": 480})
    r = haus.evaluate(RAUM + """const w = window.__w, sh = () => el.shadowRoot.querySelector('#modal .sheet'), box = el.shadowRoot.getElementById('modal');
      const kippe = async () => { window.__ein['switch.fr'] = (el._hass.states['switch.fr'].state === 'on') ? 'off' : 'on'; el._mlZ = -1e4; window.__tick(); await w(120); };
      const rollt = [sh(), ...sh().querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)); rollt.scrollTop = 60; await w(60); const kl = el._scKl(rollt), y = rollt.scrollTop, alt = sh(); await kippe();
      const nach = [sh(), ...sh().querySelectorAll('*')].find((e) => el._scKl(e) === kl && e.scrollTop > 0), o = [sh() !== alt, nach ? nach.scrollTop - y : 'oben'];
      const i = document.createElement('input'); i.type = 'text'; box.firstElementChild.append(i); i.value = 'getippt'; await kippe(); o.push(i.isConnected && i.value); i.remove(); return o; }""")
    haus.set_viewport_size({"width": 390, "height": 844})
    assert r == [True, 0, "getippt"]


def test_tablet_schalter_ohne_echten_knopf(haus):
    haus.evaluate("() => { window.__rufe.length = 0; const an = el._hass.states['switch.fr'].state === 'on'; window.__soll = an ? 'turn_off' : 'turn_on'; el._act('sw', { dataset: { sw: 'switch.fr' } }); }")
    assert haus.evaluate("() => window.__rufe[0][1] === window.__soll")


def test_verlassene_seite_und_alte_adresse_werfen_nicht_ins_andere_modul(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    r = pg.evaluate("""async () => { const w = (t) => new Promise((r) => setTimeout(r, t)), P = '/strom-waerme'; let sicht = el; const o = [];
      const rt = () => ({ prefix: P, path: location.pathname.startsWith(P) ? location.pathname.slice(P.length) : '' });
      window.addEventListener('location-changed', () => { sicht.route = rt(); });
      history.replaceState(null, '', P + '/m/ef'); const A = el; A.hass = window.__mkHass(window.__states); A.route = rt(); A._mdActiveSet('ef'); A._render(); await w(300); o.push(location.pathname);
      A.remove(); history.replaceState(null, '', P); const B = document.createElement('fenster-heizung-panel'); sicht = B; B.hass = window.__mkHass(window.__states); B.route = rt(); document.body.append(B);
      for (let i = 0; i < 60 && !B._geladen; i++) await w(100); B._mdActiveSet('en'); B._render(); await w(300); o.push(location.pathname);
      A._render(); await w(100); o.push(B._mdActive() + location.pathname);                      // die alte Seite zeichnet nicht mehr
      B.route = { prefix: P, path: '/m/ef' }; await w(100); o.push(B._mdActive() + location.pathname);   // verspätete alte Adresse
      history.pushState(null, '', P + '/m/gs'); B.route = rt(); await w(100); o.push(B._mdActive());      // echter Link gilt weiter
      B.remove(); document.body.append(A); sicht = A; await w(200); o.push(A._weg); return o; }""")
    assert r == ["/strom-waerme/m/ef", "/strom-waerme/m/en", "en/strom-waerme/m/en", "en/strom-waerme/m/en", "gs", False] and fehler == []
    ctx.close()


def test_seitenleiste_wird_nach_dem_app_wechsel_neu_eingesetzt(browser):
    """iPad, 30.12.2026: Nach jedem App-Wechsel leer. Kein eigener Scrollbereich, solange alles passt, und mehrmals neue Elemente nach der Rückkehr."""
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    assert M.einrichten(pg) == []
    pg.set_viewport_size({"width": 1180, "height": 820})
    r = pg.evaluate("""async () => { const w = (t) => new Promise((r) => setTimeout(r, t)), L = el.shadowRoot.querySelector('sw-seitenleiste'), nav = () => L.shadowRoot.querySelector('nav'), o = [];
      el._mdActiveSet('gs'); el._render(); await w(1600); o.push(getComputedStyle(nav()).overflowY, nav().scrollHeight <= nav().clientHeight + 1);
      const alt = new Set([nav()]); document.dispatchEvent(new Event('visibilitychange')); await w(120); alt.add(nav()); await w(450); alt.add(nav()); await w(1000); alt.add(nav());
      o.push(alt.size, nav().querySelectorAll('.e').length > 5); let k = 0; L.addEventListener('sw-navigiere', () => { k++; }); nav().querySelector('.e').click(); o.push(k); return o; }""")
    assert r == ["visible", True, 4, True, 1] and fehler == []
    pg.set_viewport_size({"width": 1180, "height": 560})
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => { const n = el.shadowRoot.querySelector('sw-seitenleiste').shadowRoot.querySelector('nav'); return getComputedStyle(n).overflowY; }") == "auto", "auf sehr niedrigen Fenstern bleibt alles erreichbar"
    ctx.close()


def test_seitenleiste_nie_leer(browser):
    """iPad, 25.12.2026: Leiste ohne Symbole, bis man die Seite verließ."""
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    assert M.einrichten(pg) == []
    pg.set_viewport_size({"width": 1194, "height": 600})
    r = pg.evaluate("""async () => { const w = (t) => new Promise((r) => setTimeout(r, t)), L = () => el.shadowRoot.querySelector('sw-seitenleiste'), n = () => L().shadowRoot.querySelectorAll('nav .e').length > 5, o = [];
      el._mdActiveSet('fh'); el._render(); await w(400); o.push(n());
      const nav = () => L().shadowRoot.querySelector('nav'); nav().scrollTop = 40; document.dispatchEvent(new Event('visibilitychange')); await w(100); o.push(nav().scrollTop, getComputedStyle(nav()).display);
      el.remove(); await w(50); document.body.append(el); await w(300); o.push(n());
      L().replaceWith(Object.assign(document.createElement('sw-seitenleiste'), { slot: 'leiste' })); el._render(); await w(200); o.push(n());
      L().style.setProperty('--sw-glas-filter', 'blur(12px)');   /* wie mit Hintergrundbild: Weichzeichner nur auf der eigenen Ebene */
      o.push(getComputedStyle(L()).backdropFilter, getComputedStyle(L().shadowRoot.querySelector('.glas')).backdropFilter !== 'none'); return o; }""")
    assert r == [True, 40, "flex", True, True, "none", True] and fehler == []
    ctx.close()
