"""next2: Bausteine der neuen Oberfläche im Browser (ab N1.1 Design-Tokens).

Testseiten bestehen aus <sw-wurzel> (setzt die Tokens) und dem jeweiligen Baustein. Referenzbilder in tests/ui/ref/,
neu erzeugen mit SW_REF_NEU=1 (wie tests/test_ui_bilder.py)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
from test_ui_bilder import REF, NEU, SCHWELLE, _abweichung  # noqa: E402
from PIL import Image  # noqa: E402


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _testseite(browser, inhalt: str, w=1280, h=800, motion="no-preference"):
    ctx = browser.new_context(viewport={"width": w, "height": h}, reduced_motion=motion)
    pg = ctx.new_page()
    fehler: list[str] = []
    pg.on("pageerror", lambda e: fehler.append(str(e)[:300]))
    pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML))
    pg.route("http://sw.test/fenster_heizung_static/lazy/*", U._lazy_datei)   # Nachladepaket (N6.2b: Symbole außerhalb des Starts)
    pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(U.PANEL))
    pg.evaluate("(h) => { document.body.innerHTML = h; }", inhalt)
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def _vergleich(pg, tmp_path, name):
    bild = tmp_path / f"{name}.png"
    pg.screenshot(path=str(bild), animations="disabled", caret="hide", full_page=True)
    ref = REF / f"chromium-{name}.png"
    if NEU or not ref.exists():
        ref.write_bytes(bild.read_bytes())
        return
    ab = _abweichung(Image.open(bild), Image.open(ref))
    if ab > SCHWELLE:
        (REF.parent / "abweichung").mkdir(exist_ok=True)
        (REF.parent / "abweichung" / bild.name).write_bytes(bild.read_bytes())
    assert ab <= SCHWELLE, f"{name}: {ab:.2%} weichen ab"


@pytest.mark.parametrize("hell", [False, True], ids=["dunkel", "hell"])
def test_token_tafel(browser, tmp_path, hell):
    ctx, pg, fehler = _testseite(browser, f"<sw-wurzel style='min-height:100vh'{' hell' if hell else ''}><sw-token-tafel></sw-token-tafel></sw-wurzel>")
    try:
        assert not fehler, fehler
        _vergleich(pg, tmp_path, f"n2-tokens-{'hell' if hell else 'dunkel'}")
    finally:
        ctx.close()


def test_tokens_vollstaendig_und_ueberschreibbar(browser):
    ctx, pg, fehler = _testseite(browser, "<sw-wurzel id='w'></sw-wurzel>")
    try:
        r = pg.evaluate("""() => {
          const w = document.getElementById('w'), cs = () => getComputedStyle(w);
          const namen = window.swNext2.tokenNamen;
          const leer = namen.filter((n) => !cs().getPropertyValue(n).trim());
          const dunkel = cs().getPropertyValue('--sw-akzent').trim();
          w.hell = true; return new Promise((ok) => setTimeout(() => {
            const hell = cs().getPropertyValue('--sw-akzent').trim();
            document.documentElement.style.setProperty('--sw-thema-akzent', '#ff8800');
            ok({ n: namen.length, leer, dunkel, hell, thema: cs().getPropertyValue('--sw-akzent').trim() });
          }, 50)); }""")
        assert r["n"] >= 50 and not r["leer"], r["leer"]
        assert r["dunkel"] == "#2dd4bf" and r["hell"] == "#0b5e57" and r["thema"] == "#ff8800"
    finally:
        ctx.close()


def test_bewegung_reduziert_ist_still(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel id='w'></sw-wurzel>", motion="reduce")
    try:
        assert pg.evaluate("() => getComputedStyle(document.getElementById('w')).getPropertyValue('--sw-zeit-normal').trim()") == "0ms"
    finally:
        ctx.close()


def test_panel_traegt_tokens_und_hell(browser):
    """Das bestehende Panel bekommt die Tokens auf seinen Host; helles HA-Thema setzt das Attribut hell."""
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    try:
        r = pg.evaluate("""() => { const a = getComputedStyle(el).getPropertyValue('--sw-akzent').trim();
          const h = window.__mkHass(window.__states); h.themes = { darkMode: false }; el.hass = h;
          return [a, el.hasAttribute('hell'), getComputedStyle(el).getPropertyValue('--sw-akzent').trim()]; }""")
        assert r == ["#2dd4bf", True, "#0b5e57"], r
        assert not fehler, fehler
    finally:
        ctx.close()


# ---------------------------------------------------------------- N1.2 Bausteine I

@pytest.mark.parametrize("hell", [False, True], ids=["dunkel", "hell"])
def test_bausteine_tafel(browser, tmp_path, hell):
    ctx, pg, fehler = _testseite(browser, f"<sw-wurzel style='min-height:100vh'{' hell' if hell else ''}><sw-bausteine-tafel></sw-bausteine-tafel></sw-wurzel>", motion="reduce")
    try:
        pg.wait_for_timeout(300)
        assert not fehler, fehler
        assert pg.evaluate("() => document.querySelector('sw-bausteine-tafel').shadowRoot.querySelectorAll('sw-symbol').length") >= 12
        leer = pg.evaluate("() => [...document.querySelector('sw-bausteine-tafel').shadowRoot.querySelectorAll('sw-symbol')].filter((s) => !s.shadowRoot.querySelector('svg')).map((s) => s.name)")
        assert not leer, f"Symbole ohne Bild: {leer}"
        _vergleich(pg, tmp_path, f"n2-bausteine1-{'hell' if hell else 'dunkel'}")
    finally:
        ctx.close()


def test_schalter_maus_und_tastatur(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-schalter id='s' beschriftung='Kosten zeigen'></sw-schalter><sw-schalter id='g' gesperrt></sw-schalter></sw-wurzel>")
    try:
        r = pg.evaluate("""async () => { const s = document.getElementById('s'), log = []; s.addEventListener('sw-wechsel', (e) => log.push(e.detail.an));
          const b = s.shadowRoot.querySelector('button'); b.click(); await s.updateComplete;
          const a1 = [s.an, b.getAttribute('aria-checked'), b.getAttribute('role'), b.getAttribute('aria-label')];
          const g = document.getElementById('g'); g.shadowRoot.querySelector('button').click(); await g.updateComplete;
          return { a1, log, g: g.an }; }""")
        assert r["a1"] == [True, "true", "switch", "Kosten zeigen"] and r["log"] == [True] and r["g"] is False
        pg.evaluate("() => document.getElementById('s').shadowRoot.querySelector('button').focus()")
        pg.keyboard.press("Space")
        assert pg.evaluate("() => document.getElementById('s').an") is False
    finally:
        ctx.close()


def test_umschalter_pfeiltasten(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-umschalter id='u'></sw-umschalter></sw-wurzel>")
    try:
        pg.evaluate("""async () => { const u = document.getElementById('u'); u.optionen = [{wert:'tag',text:'Tag'},{wert:'woche',text:'Woche'},{wert:'monat',text:'Monat'}];
          u.wert = 'tag'; window.__log = []; u.addEventListener('sw-wechsel', (e) => window.__log.push(e.detail.wert)); await u.updateComplete;
          u.shadowRoot.querySelector('[aria-checked="true"]').focus(); }""")
        pg.keyboard.press("ArrowRight")
        pg.keyboard.press("ArrowRight")
        pg.keyboard.press("ArrowRight")   # am Ende wieder vorn
        pg.keyboard.press("ArrowLeft")
        assert pg.evaluate("() => window.__log") == ["woche", "monat", "tag", "monat"]
        assert pg.evaluate("() => document.getElementById('u').shadowRoot.querySelectorAll('[role=radio]').length") == 3
    finally:
        ctx.close()


def test_knopf_gesperrt_und_kennzahl_aktion(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-knopf id='k' gesperrt>X</sw-knopf><sw-kennzahl id='z' titel='Akku' zustand='fehler' hinweis='weg' aktion='Prüfen'></sw-kennzahl></sw-wurzel>")
    try:
        r = pg.evaluate("""async () => { let n = 0, a = null; const k = document.getElementById('k'); k.addEventListener('click', () => n++);
          k.shadowRoot.querySelector('button').click();
          const z = document.getElementById('z'); z.addEventListener('sw-aktion', (e) => { a = e.detail; }); await z.updateComplete;
          const kn = z.shadowRoot.querySelector('sw-knopf'); await kn.updateComplete; kn.shadowRoot.querySelector('button').click();
          return { n, a }; }""")
        assert r["n"] == 0 and r["a"] == {"titel": "Akku", "zustand": "fehler"}
    finally:
        ctx.close()


# ---------------------------------------------------------------- N1.3 Bausteine II

@pytest.mark.parametrize("hell", [False, True], ids=["dunkel", "hell"])
def test_bausteine2_tafel(browser, tmp_path, hell):
    ctx, pg, fehler = _testseite(browser, f"<sw-wurzel style='min-height:100vh'{' hell' if hell else ''}><sw-bausteine-tafel2></sw-bausteine-tafel2></sw-wurzel>", motion="reduce")
    try:
        pg.wait_for_timeout(400)
        assert not fehler, fehler
        _vergleich(pg, tmp_path, f"n2-bausteine2-{'hell' if hell else 'dunkel'}")
    finally:
        ctx.close()


def test_diagramm_antippen_und_tastatur(browser):
    ctx, pg, fehler = _testseite(browser, "<sw-wurzel style='display:block;width:600px'><sw-diagramm id='d' einheit='kWh'></sw-diagramm></sw-wurzel>")
    try:
        pg.evaluate("""async () => { const d = document.getElementById('d'); d.beschriftungen = ['Mo','Di','Mi','Do'];
          d.reihen = [{name:'Sonne',art:'sonne',werte:[1,2.5,null,4]},{name:'Netz',art:'schlecht',werte:[2,1,3,0]}]; d.gestapelt = true;
          window.__a = []; d.addEventListener('sw-auswahl', (e) => window.__a.push(e.detail.index)); await d.updateComplete; }""")
        # Spalte „Di“ antippen
        pg.evaluate("() => document.getElementById('d').shadowRoot.querySelectorAll('rect.f')[1].dispatchEvent(new MouseEvent('click', {bubbles:true}))")
        tip = pg.evaluate("async () => { const d = document.getElementById('d'); await d.updateComplete; return d.shadowRoot.querySelector('.tip').textContent.replace(/\\s+/g,' ').trim(); }")
        assert tip.startswith("Di") and "Sonne: 2,5 kWh" in tip and "Netz: 1 kWh" in tip, tip
        pg.evaluate("() => document.getElementById('d').shadowRoot.querySelector('.d').focus()")
        pg.keyboard.press("ArrowRight")
        tip = pg.evaluate("async () => { const d = document.getElementById('d'); await d.updateComplete; return d.shadowRoot.querySelector('.tip').textContent.replace(/\\s+/g,' '); }")
        assert "Mi" in tip and "Sonne: –" in tip, tip
        pg.keyboard.press("Escape")
        assert pg.evaluate("async () => { const d = document.getElementById('d'); await d.updateComplete; return !d.shadowRoot.querySelector('.tip'); }")
        assert pg.evaluate("() => window.__a") == [1, 2, -1]
        # gestapelt: Achse richtet sich nach der höchsten Summe (Do: 4 + 0, Mi: 3) → 5
        assert pg.evaluate("() => [...document.getElementById('d').shadowRoot.querySelectorAll('.y')].map((e) => e.textContent)") == ["0", "2,5", "5"]
        assert not fehler, fehler
    finally:
        ctx.close()


def test_ring_zeile_bereich(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-ring id='r' wert='150' beschriftung='Autarkie'></sw-ring><sw-zeile id='z' titel='Waschmaschine' oeffnen></sw-zeile>"
                                     "<sw-zeile id='n' titel='Nur Text'></sw-zeile><sw-bereich id='b' zustand='fehler' aktion='Nochmal'></sw-bereich></sw-wurzel>")
    try:
        r = pg.evaluate("""async () => { const r = document.getElementById('r'); await r.updateComplete;
          const c = r.shadowRoot.querySelectorAll('circle')[1], l = parseFloat(c.getAttribute('stroke-dasharray').split(' ')[0]), u = parseFloat(c.getAttribute('stroke-dasharray').split(' ')[1]);
          const log = []; document.addEventListener('sw-oeffnen', (e) => log.push('o:' + e.detail.titel)); document.addEventListener('sw-aktion', (e) => log.push('a:' + e.detail.zustand));
          const z = document.getElementById('z'); await z.updateComplete; const zz = z.shadowRoot.querySelector('.z'); zz.focus();
          zz.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
          const n = document.getElementById('n'); await n.updateComplete; n.shadowRoot.querySelector('.z').click();
          const b = document.getElementById('b'); await b.updateComplete; const k = b.shadowRoot.querySelector('sw-knopf'); await k.updateComplete; k.shadowRoot.querySelector('button').click();
          return { voll: Math.abs(l - u) < 0.01, label: r.shadowRoot.querySelector('svg').getAttribute('aria-label'), rolle: b.shadowRoot.querySelector('.b').getAttribute('role'), log }; }""")
        assert r == {"voll": True, "label": "Autarkie", "rolle": "alert", "log": ["o:Waschmaschine", "a:fehler"]}, r
    finally:
        ctx.close()



# ---------------------------------------------------------------- N1.4 Blatt, Rückmeldung, Speichern-Leiste

BLATT = """<sw-wurzel style='min-height:100vh;box-sizing:border-box;display:block;padding:24px'{hell}>
  <sw-knopf id='auf'>Einstellungen öffnen</sw-knopf>
  <sw-blatt id='b' titel='Energie einstellen' {offen}>
    <sw-symbol slot='symbol' name='tune' groesse='28'></sw-symbol>
    <sw-liste><sw-zeile titel='Ziel Autarkie' unter='Zeigt ✓ im Kopf, wenn erreicht' wert='70 %'></sw-zeile>
      <sw-zeile titel='Kosten zeigen' unter='mit Preis aus „Stromtarif“'><sw-schalter id='s' slot='ende' an beschriftung='Kosten zeigen'></sw-schalter></sw-zeile>
      <sw-zeile titel='Zeitraum beim Öffnen' unter='Tag · Woche · Monat · Jahr' wert='Monat'></sw-zeile>
      <sw-zeile symbol='house' titel='Energiequellen' unter='gemeinsam für alle Module · Haus' oeffnen></sw-zeile></sw-liste>
    <sw-speichern-leiste id='l' slot='fuss' anzahl='2'></sw-speichern-leiste>
  </sw-blatt></sw-wurzel>"""


@pytest.mark.parametrize("groesse,hell", [("imac", False), ("iphone", True)], ids=["desktop-dunkel", "handy-hell"])
def test_blatt_bild(browser, tmp_path, groesse, hell):
    g = U.GROESSEN[groesse]
    ctx, pg, fehler = _testseite(browser, BLATT.format(hell=" hell" if hell else "", offen="offen"), w=g["width"], h=g["height"], motion="reduce")
    try:
        pg.wait_for_timeout(400)
        assert not fehler, fehler
        _vergleich(pg, tmp_path, f"n2-blatt-{groesse}-{'hell' if hell else 'dunkel'}")
    finally:
        ctx.close()


def test_blatt_fokus_escape_und_zurueck(browser):
    ctx, pg, _ = _testseite(browser, BLATT.format(hell="", offen=""), motion="reduce")
    try:
        pg.evaluate("""() => { const b = document.getElementById('b'); window.__z = 0; b.addEventListener('sw-schliessen', () => window.__z++);
          const k = document.getElementById('auf'); k.shadowRoot.querySelector('button').focus(); b.offen = true; }""")
        pg.wait_for_timeout(200)
        drin = """() => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
          const b = document.getElementById('b'); let n = a; while (n) { if (n === b) return a.tagName.toLowerCase(); n = n.parentNode || n.host; } return 'DRAUSSEN:' + (a && a.tagName); }"""
        gesehen = set()
        for _ in range(12):
            w = pg.evaluate(drin)
            assert not w.startswith("DRAUSSEN"), w
            gesehen.add(w)
            pg.keyboard.press("Tab")
        assert {"button", "div"} <= gesehen, gesehen      # Knöpfe und die antippbare Zeile werden erreicht
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(100)
        assert pg.evaluate("() => [document.getElementById('b').offen, window.__z, document.activeElement.id]") == [False, 1, "auf"]
    finally:
        ctx.close()


def test_blatt_handy_wischen_und_daneben(browser):
    g = U.GROESSEN["iphone"]
    ctx, pg, _ = _testseite(browser, BLATT.format(hell="", offen="offen"), w=g["width"], h=g["height"], motion="reduce")
    try:
        pg.wait_for_timeout(200)
        assert pg.evaluate("() => !!document.getElementById('b').shadowRoot.querySelector('.b.unten .griff')")
        box = pg.evaluate("() => { const r = document.getElementById('b').shadowRoot.querySelector('.griff').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
        pg.mouse.move(*box); pg.mouse.down(); pg.mouse.move(box[0], box[1] + 40, steps=4); pg.mouse.up()
        assert pg.evaluate("() => document.getElementById('b').offen") is True      # zu wenig gewischt
        pg.mouse.move(*box); pg.mouse.down(); pg.mouse.move(box[0], box[1] + 140, steps=6); pg.mouse.up()
        assert pg.evaluate("() => document.getElementById('b').offen") is False
        pg.evaluate("() => { document.getElementById('b').offen = true; }"); pg.wait_for_timeout(150)
        pg.mouse.click(20, 20)                                                     # daneben tippen
        assert pg.evaluate("() => document.getElementById('b').offen") is False
    finally:
        ctx.close()


def test_speichern_leiste_und_rueckmeldung(browser):
    ctx, pg, _ = _testseite(browser, "<sw-wurzel><sw-speichern-leiste id='l'></sw-speichern-leiste></sw-wurzel>", motion="reduce")
    try:
        r = pg.evaluate("""async () => { const l = document.getElementById('l'); await l.updateComplete;
          const unsichtbar = getComputedStyle(l).display === 'none'; l.anzahl = 1; await l.updateComplete;
          const text = l.shadowRoot.querySelector('span').textContent.replace(/\\s+/g, ' '); const log = [];
          l.addEventListener('sw-speichern', () => log.push('s')); l.addEventListener('sw-verwerfen', () => log.push('v'));
          for (const k of l.shadowRoot.querySelectorAll('sw-knopf')) { await k.updateComplete; k.shadowRoot.querySelector('button').click(); }
          let zurueck = 0; const r = window.swNext2.rueckmeldung('Gespeichert', { dauer: 300, rueckgaengig: () => zurueck++ });
          await r.updateComplete; const an = r.shadowRoot.querySelector('.r').classList.contains('an');
          r.shadowRoot.querySelector('button').click(); await r.updateComplete;
          const r2 = window.swNext2.rueckmeldung('Nochmal', { dauer: 300 }); await r2.updateComplete;
          const gleich = r === r2, ohneKnopf = !r2.shadowRoot.querySelector('button');
          await new Promise((ok) => setTimeout(ok, 450)); await r2.updateComplete;
          return { unsichtbar, text, log, an, zurueck, gleich, ohneKnopf, weg: !r2.shadowRoot.querySelector('.r').classList.contains('an') }; }""")
        assert r == {"unsichtbar": True, "text": "1 Änderung nicht gespeichert", "log": ["v", "s"], "an": True, "zurueck": 1, "gleich": True, "ohneKnopf": True, "weg": True}, r
    finally:
        ctx.close()
