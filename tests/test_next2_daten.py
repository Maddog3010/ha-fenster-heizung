"""next2 N1.5: Daten-Schicht im Browser – nur beobachtete Entitäten wecken, Abo je Modul, Zwischenspeicher."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
from test_ui_next2 import _vergleich  # noqa: E402

# Kleines Home Assistant zum Steuern: window.__abo.senden(daten) schickt eine Abo-Nachricht.
MOCK = """(fehlerCode) => {
  window.__abo = { n: 0, ab: 0, cb: null, nr: 0, ws: [],
    senden(d) { this.nr++; this.cb && this.cb({ modul: 'muell', nr: this.nr, daten: d }); } };
  const con = { subscribeMessage: async (cb, msg) => {
      window.__abo.ws.push(msg);
      if (fehlerCode) throw { code: fehlerCode, message: 'Unknown command.' };
      window.__abo.n++; window.__abo.cb = cb; return () => { window.__abo.ab++; window.__abo.cb = null; }; } };
  window.__st = { 'binary_sensor.strom_waerme_muell_rausstellen': { state: 'off', attributes: { arten: [] }, last_updated: 't0' } };
  window.__h = (s) => ({ states: s, connection: con,
    callWS: async (m) => { window.__abo.ws.push(m); return { on: true, bins: [{ k: 'bio', name: 'Biotonne', days: 3, state: 'wait' }] }; } });
  swNext2.daten.setHass(window.__h(window.__st));
}"""
BINS = {"on": True, "bins": [{"k": "rest", "name": "Restmüll", "days": 4, "state": "wait"},
                              {"k": "gelb", "name": "Gelbe Tonne", "days": 1, "state": "pre"}]}
SEITE = "<sw-wurzel style='display:block;padding:24px;max-width:560px'><sw-test-muell></sw-test-muell></sw-wurzel>"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, fehlerCode=None, ctx=None):
    ctx = ctx or browser.new_context(viewport={"width": 640, "height": 260}, reduced_motion="reduce")
    pg = ctx.new_page()
    fehler: list[str] = []
    pg.on("pageerror", lambda e: fehler.append(str(e)[:300]))
    pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML))
    pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(U.PANEL))
    pg.evaluate(MOCK, fehlerCode)
    pg.evaluate("(h) => { document.body.innerHTML = h; }", SEITE)
    pg.wait_for_timeout(200)
    return ctx, pg, fehler


def _texte(pg) -> list[str]:
    return pg.evaluate("""() => [...document.querySelector('sw-test-muell').shadowRoot.querySelectorAll('sw-kennzahl')]
      .map((k) => k.getAttribute('zustand') + '|' + (k.wert || '') + '|' + (k.unter || ''))""")


def test_abo_fremde_werte_wecken_nichts(browser, tmp_path):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => window.__abo.ws[0]") == {"type": "fenster_heizung/abo", "modul": "muell"}
    assert _texte(pg)[0].startswith("laedt|")
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    pg.wait_for_timeout(100)
    assert _texte(pg) == ["normal|Gelbe Tonne|morgen", "normal|Nein|heute nichts"]
    vorher = pg.evaluate("() => [document.querySelector('sw-test-muell').aufbauten, swNext2.daten.zaehler.geweckt]")
    # 50 fremde Werte – wie ein Sensor irgendwo im Haus. Jedes Mal ein neues states-Objekt, wie Home Assistant es liefert.
    pg.evaluate("""async () => { for (let i = 0; i < 50; i++) {
        const s = Object.assign({}, window.__st, { 'sensor.unbeteiligt': { state: String(i), last_updated: 'u' + i } });
        swNext2.daten.setHass(window.__h(s)); await new Promise((r) => setTimeout(r, 2)); } }""")
    pg.wait_for_timeout(100)
    nachher = pg.evaluate("() => [document.querySelector('sw-test-muell').aufbauten, swNext2.daten.zaehler.geweckt]")
    assert nachher == vorher, "fremde Werte dürfen nichts neu zeichnen"
    # Gleiche Entität, neues Objekt, aber unverändert (gleiches last_updated) → ebenfalls nichts
    pg.evaluate("() => swNext2.daten.setHass(window.__h(Object.assign({}, window.__st, { 'binary_sensor.strom_waerme_muell_rausstellen': { ...window.__st['binary_sensor.strom_waerme_muell_rausstellen'] } })))")
    pg.wait_for_timeout(50)
    assert pg.evaluate("() => document.querySelector('sw-test-muell').aufbauten") == vorher[0]
    # Eigene Entität ändert sich → genau ein Neuaufbau
    pg.evaluate("""() => { window.__st = Object.assign({}, window.__st, { 'binary_sensor.strom_waerme_muell_rausstellen':
        { state: 'on', attributes: { arten: ['Gelbe Tonne'] }, last_updated: 't1' } }); swNext2.daten.setHass(window.__h(window.__st)); }""")
    pg.wait_for_timeout(50)
    assert pg.evaluate("() => document.querySelector('sw-test-muell').aufbauten") == vorher[0] + 1
    assert _texte(pg)[1] == "normal|Ja|Gelbe Tonne"
    _vergleich(pg, tmp_path, "n2-daten-testmuell")
    assert not fehler, fehler
    ctx.close()


def test_abo_nachlauf_und_zwischenspeicher(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    # Seite kurz verlassen und wiederkommen: kein neues Abo, Wert sofort da
    pg.evaluate("() => { const w = document.querySelector('sw-wurzel'); const m = w.firstElementChild; m.remove(); window.__m = m; }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => document.querySelector('sw-wurzel').append(document.createElement('sw-test-muell'))")
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => [window.__abo.n, window.__abo.ab]") == [1, 0]
    assert _texte(pg)[0] == "normal|Gelbe Tonne|morgen"
    # Ganz weg: nach dem Nachlauf (5 s) wird das Abo beendet
    pg.evaluate("() => document.querySelector('sw-test-muell').remove()")
    pg.wait_for_timeout(5300)
    assert pg.evaluate("() => [window.__abo.ab, swNext2.daten.aktiveAbos().length]") == [1, 0]
    # Neu laden: Zwischenspeicher zeigt sofort den letzten Stand, als „wird aktualisiert“ markiert
    pg.reload()
    pg.add_script_tag(path=str(U.PANEL))
    pg.evaluate(MOCK, None)
    pg.evaluate("(h) => { document.body.innerHTML = h; }", SEITE)
    pg.wait_for_timeout(100)
    assert _texte(pg)[0] == "normal|Gelbe Tonne|morgen · wird aktualisiert"
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    pg.wait_for_timeout(50)
    assert _texte(pg)[0] == "normal|Gelbe Tonne|morgen"
    assert not fehler, fehler
    ctx.close()


@pytest.mark.parametrize("alt", ["ohne", "andere"])
def test_zwischenspeicher_einer_anderen_version_gilt_nicht(browser, alt):
    """Fehler 931a14e93aab: Nach dem Update zeichnete die neue Seite mit dem gemerkten Stand der alten Version."""
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    assert pg.evaluate("() => JSON.parse(sessionStorage.getItem('sw-n2-abo-muell')).v")
    pg.evaluate("([d, a]) => sessionStorage.setItem('sw-n2-abo-muell', JSON.stringify(a === 'ohne' ? d : { v: '2026.12.1', wert: d }))", [BINS, alt])
    pg.reload()
    pg.add_script_tag(path=str(U.PANEL))
    pg.evaluate(MOCK, None)
    pg.evaluate("(h) => { document.body.innerHTML = h; }", SEITE)
    pg.wait_for_timeout(100)
    assert _texte(pg)[0].startswith("laedt|")
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    pg.wait_for_timeout(50)
    assert _texte(pg)[0] == "normal|Gelbe Tonne|morgen"
    assert not fehler, fehler
    ctx.close()


def test_altes_backend_ohne_abo_fragt_einmal(browser):
    ctx, pg, fehler = _seite(browser, "unknown_command")
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => window.__abo.ws.map((m) => m.type)") == ["fenster_heizung/abo", "fenster_heizung/mu_get"]
    assert _texte(pg)[0] == "normal|Biotonne|in 3 Tagen"
    assert not fehler, fehler
    ctx.close()


def test_altes_panel_reicht_hass_weiter(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    n = pg.evaluate("() => swNext2.daten.zaehler.hass")
    pg.evaluate("() => { el.hass = window.__mkHass(Object.assign({}, window.__states)); }")
    assert pg.evaluate("() => swNext2.daten.zaehler.hass") == n + 1
    assert pg.evaluate("() => !!swNext2.daten.zustand(Object.keys(window.__states)[0])")
    ctx.close()


# ---------------------------------------------------------------- N1.6 Fehlergrenze und Messpunkte
GRENZE = """<sw-wurzel style='display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:24px;min-height:100vh;box-sizing:border-box'>
  <sw-fehlergrenze name="Müllabfuhr"><sw-test-muell></sw-test-muell></sw-fehlergrenze>
  <sw-fehlergrenze name="Testmodul"><sw-boese></sw-boese></sw-fehlergrenze></sw-wurzel>"""
BOESE = """() => {
  window.__boese = true;
  class Boese extends swNext2.SwModul {
    constructor() { super(); this.modul = 'tb'; }
    zeichne() { if (window.__boese) throw new TypeError('absichtlicher Fehler'); return document.createTextNode('wieder heil'); }
  }
  customElements.define('sw-boese', Boese);
  window.__gemeldet = [];
  const P = customElements.get('fenster-heizung-panel'); P._errInst = { _errSend: (p) => window.__gemeldet.push(p) };
}"""


def test_fehlergrenze_legt_nur_ein_modul_lahm(browser, tmp_path):
    ctx = browser.new_context(viewport={"width": 1000, "height": 420}, reduced_motion="reduce")
    ctx2, pg, fehler = _seite(browser, ctx=ctx)
    pg.evaluate(BOESE)
    pg.evaluate("(h) => { document.body.innerHTML = h; }", GRENZE)
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    pg.wait_for_timeout(200)
    # Das kaputte Modul zeigt die Fehlerfläche, das andere läuft weiter
    z = pg.evaluate("""() => [...document.querySelectorAll('sw-fehlergrenze')].map((g) => g.shadowRoot.querySelector('sw-bereich')?.getAttribute('titel') || 'ok')""")
    assert z == ["ok", "Testmodul hat gerade ein Problem"]
    assert _texte(pg)[0] == "normal|Gelbe Tonne|morgen"
    # Andere Werte kommen weiter an
    pg.evaluate("""() => { window.__st = Object.assign({}, window.__st, { 'binary_sensor.strom_waerme_muell_rausstellen':
        { state: 'on', attributes: { arten: ['Gelbe Tonne'] }, last_updated: 't1' } }); swNext2.daten.setHass(window.__h(window.__st)); }""")
    pg.wait_for_timeout(50)
    assert _texte(pg)[1] == "normal|Ja|Gelbe Tonne"
    # Ins Fehlerprotokoll, genau einmal, mit Modul
    g = pg.evaluate("() => window.__gemeldet")
    assert len(g) == 1 and g[0]["src"] == "oberflaeche" and g[0]["kind"] == "TypeError" and g[0]["where"] == "next2 · tb · sw-boese" and g[0]["msg"] == "absichtlicher Fehler"
    assert pg.evaluate("() => swNext2.messung.fehler") == 1
    _vergleich(pg, tmp_path, "n2-fehlergrenze")
    # Neu laden, nachdem der Fehler weg ist
    pg.evaluate("() => { window.__boese = false; }")
    pg.evaluate("() => document.querySelectorAll('sw-fehlergrenze')[1].shadowRoot.querySelector('sw-bereich').shadowRoot.querySelector('sw-knopf').click()")
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => document.querySelector('sw-boese').shadowRoot.textContent") == "wieder heil"
    assert pg.evaluate("() => !document.querySelectorAll('sw-fehlergrenze')[1].shadowRoot.querySelector('sw-bereich')")
    assert not [f for f in fehler if "absichtlicher" not in f], fehler
    ctx.close()


def test_ohne_fehlergrenze_meldet_das_modul_selbst(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(BOESE)
    pg.evaluate("() => { document.body.innerHTML = '<sw-boese></sw-boese>'; }")
    pg.wait_for_timeout(100)
    assert [x["where"] for x in pg.evaluate("() => window.__gemeldet")] == ["next2 · tb · sw-boese"]
    ctx.close()


def test_messpunkte_werden_gesendet(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("(d) => window.__abo.senden(d)", BINS)
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => swNext2.messung.n2") >= 1, "Neuaufbauten neuer Module werden gezählt"
    r = pg.evaluate("""async () => {
      const M = swNext2.messung; M.erstesBild = 512; M.alt = 30; M.n2 = 2; M.fehler = 1;
      const frueh = await swNext2.messSenden(M.seit + 30000);          // unter einer Minute: nichts
      const ok = await swNext2.messSenden(M.seit + 120000);           // nach zwei Minuten
      return { frueh, ok, msg: window.__abo.ws.at(-1), rest: [M.alt, M.n2, M.fehler] };
    }""")
    assert r["frueh"] is False and r["ok"] is True
    assert r["msg"] == {"type": "fenster_heizung/mess", "dev": "tablet", "laden": 512, "neu_alt": 15, "neu_n2": 1, "fehler": 1}
    assert r["rest"] == [0, 0, 0]
    ctx.close()


def test_altes_panel_zaehlt_neuaufbauten_und_erstes_bild(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac", init="window.__swKeinVorladen = true")   # ohne das Neuzeichnen nach dem Paket
    m = pg.evaluate("() => [swNext2.messung.erstesBild, swNext2.messung.alt]")
    assert m[0] > 0 and m[1] > 0
    pg.evaluate("() => el._render()")
    assert pg.evaluate("() => swNext2.messung.alt") == m[1] + 1
    ctx.close()
