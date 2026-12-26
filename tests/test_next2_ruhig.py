"""next2 N6.7: ruhiges Neuzeichnen – Fehler aus dem Test von 2027.1.1n1.

1. Die Seite sprang beim Neuzeichnen nach oben (iPad, fast alle Modulseiten): Die Lit-Bausteine sind direkt nach dem Neuaufbau
   leer, die Seite wurde kurz niedrig. Jetzt hält #main seine Höhe, bis alles gezeichnet ist.
2. Das Einstellungen-Blatt flackerte: Es wurde bei jedem neuen Sensorwert neu aufgebaut und blendete sich dabei jedes Mal
   neu ein. Jetzt bleibt gleicher Inhalt stehen, und ein offenes Blatt blendet sich nicht noch einmal ein.
"""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import musterhaus as M  # noqa: E402
import test_next2_eauto as E  # noqa: E402
import umgebung as U  # noqa: E402

# Seite auf 60 % scrollen, einmal wie nach einem Klick neu bauen (Inhalt wird ersetzt), einmal wie nach einem neuen Wert
SCROLL = """async () => {
  const sc = el._scrollEl(), max = sc.scrollHeight - innerHeight;
  if (max < 200) return null;
  const z = Math.round(max * 0.6); window.scrollTo(0, z); await new Promise((r) => setTimeout(r, 80));
  const vor = scrollY, alt = el.shadowRoot.getElementById('main').firstElementChild;
  el._n2HandT = performance.now(); el._renderJetzt(); el._n2HandT = -1e9;
  const neu = el.shadowRoot.getElementById('main').firstElementChild !== alt;
  await new Promise((r) => setTimeout(r, 400)); const nach = scrollY;
  el._renderJetzt(); await new Promise((r) => setTimeout(r, 300));
  return { vor, nach, danach: scrollY, neu, halt: el.shadowRoot.getElementById('main').style.minHeight };
}"""


@pytest.fixture(scope="module")
def browser_liste():
    with sync_playwright() as p:
        offen = []
        for name, typ in U.browser_typen(p):
            try:
                offen.append((name, typ.launch(args=["--no-sandbox"] if name == "chromium" else [])))
            except Exception as e:  # noqa: BLE001
                if name == "chromium":
                    pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield offen
        for _, b in offen:
            b.close()


def _chromium(browser_liste):
    return dict(browser_liste)["chromium"]


@pytest.mark.parametrize("groesse", ["ipad", "iphone"])
def test_seitenposition_bleibt_beim_neuzeichnen(browser_liste, groesse):
    for bname, browser in browser_liste:
        if bname != "chromium" and groesse != "ipad":
            continue
        ctx, pg, fehler = U.neue_seite(browser, groesse)
        M.einrichten(pg)
        geprueft = []
        for m in pg.evaluate("() => el._mdList().map((m) => m.id)"):
            U.zeige(pg, m)
            pg.wait_for_timeout(300)
            r = pg.evaluate(SCROLL)
            if r is None:
                continue
            assert r["neu"], f"{bname}/{groesse}/{m}: nach Klick wird neu aufgebaut"
            assert abs(r["nach"] - r["vor"]) <= 2, f"{bname}/{groesse}/{m}: {r}"
            assert abs(r["danach"] - r["vor"]) <= 2, f"{bname}/{groesse}/{m}: {r}"
            assert r["halt"] == "", f"{bname}/{groesse}/{m}: Höhe wird wieder freigegeben"
            geprueft.append(m)
        assert len(geprueft) >= 15, geprueft
        assert not fehler or all("ResizeObserver" in x for x in fehler), fehler
        ctx.close()


def test_eauto_wallbox_abfrage_und_neue_werte_halten_die_position(browser_liste):
    """Der Fall aus dem Video: E-Auto am iPad, nach unten gescrollt, Wallbox-Abfrage und neue Sensorwerte."""
    for bname, browser in browser_liste:
        ctx, pg, fehler = U.neue_seite(browser, "ipad")
        pg.evaluate(E.MOCK)
        U.zeige(pg, "ev")
        pg.wait_for_timeout(500)
        pg.evaluate("() => window.scrollTo(0, 700)")
        for i in range(3):
            pg.evaluate("""(i) => { const S = Object.assign({}, window.__states); S['sensor.id4_soc'] = Object.assign({}, S['sensor.id4_soc'], { state: String(55 + i), last_updated: new Date().toISOString() });
              window.__states = S; el.hass = window.__mkHass(S); }""", i)
            pg.wait_for_timeout(700)
        assert pg.evaluate("() => scrollY") == 700, bname
        ctx.close()


def test_gleicher_inhalt_bleibt_stehen(browser_liste):
    ctx, pg, fehler = U.neue_seite(_chromium(browser_liste), "imac")
    M.einrichten(pg)
    for m in ("fh", "ev", "wx", "gr", "st"):
        U.zeige(pg, m)
        pg.wait_for_timeout(200)
        pg.evaluate("() => el._renderJetzt()")   # nachgeladene Daten (Verlauf …) einmal einziehen lassen
        pg.wait_for_timeout(200)
        r = pg.evaluate("""() => { const main = el.shadowRoot.getElementById('main'), a = main.firstElementChild, n0 = swNext2.messung.gleich || 0;
          el._renderJetzt(); const gleich = main.firstElementChild === a;
          el._n2HandT = performance.now(); el._renderJetzt(); el._n2HandT = -1e9;
          return { gleich, gezaehlt: (swNext2.messung.gleich || 0) - n0, nachKlick: main.firstElementChild !== a }; }""")
        assert r == {"gleich": True, "gezaehlt": 1, "nachKlick": True}, (m, r)
    ctx.close()


def test_nach_klick_wird_wieder_neu_gebaut(browser_liste):
    """„Abbrechen“ und „Verwerfen“ zeichnen neu, um Eingaben zurückzusetzen – das darf das Stehenlassen nicht verhindern."""
    ctx, pg, fehler = U.neue_seite(_chromium(browser_liste), "imac")
    M.einrichten(pg)
    U.zeige(pg, "wx")
    pg.wait_for_timeout(200)
    r = pg.evaluate("""() => { const main = el.shadowRoot.getElementById('main'), mark = () => main.querySelector('sw-modulseite');
      mark().dataset.eingabe = 'getippt';                                  /* steht für eine Eingabe, die noch nicht gespeichert ist */
      el._renderJetzt(); const ohneKlick = mark().dataset.eingabe || '';
      el.shadowRoot.getElementById('main').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true })); el._renderJetzt();
      return { ohneKlick, nachKlick: mark().dataset.eingabe || '' }; }""")
    assert r == {"ohneKlick": "getippt", "nachKlick": ""}, r
    ctx.close()


def test_blatt_flackert_nicht(browser_liste):
    for bname, browser in browser_liste:
        ctx, pg, fehler = U.neue_seite(browser, "ipad")
        pg.evaluate(E.MOCK)
        U.zeige(pg, "ev")
        pg.wait_for_timeout(400)
        pg.evaluate("""() => { const n = el.shadowRoot.querySelector('sw-modulseite.n2ev'); n.dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true })); }""")
        pg.wait_for_timeout(400)
        assert pg.evaluate("() => el._modal && el._modal.type") == "wbset"
        pg.evaluate("() => { window.__blatt = el.shadowRoot.querySelector('#modal .sheet'); }")
        for i in range(4):   # neue Sensorwerte im Haus – das Blatt hört auf jede Änderung
            pg.evaluate("""(i) => { const S = Object.assign({}, window.__states); for (const k of Object.keys(S)) if (k.startsWith('sensor.') && !isNaN(+S[k].state)) S[k] = Object.assign({}, S[k], { state: String(+S[k].state + 1), last_updated: new Date().toISOString() });
              window.__states = S; el.hass = window.__mkHass(S); }""", i)
            pg.wait_for_timeout(300)
        assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet') === window.__blatt"), f"{bname}: Blatt bleibt stehen"
        # Muss es doch neu gebaut werden, blendet es sich nicht noch einmal ein, und die Reiter gibt es nur einmal
        r = pg.evaluate("""() => { el._n2HandT = performance.now(); el._renderModal(); el._n2HandT = -1e9; const sh = el.shadowRoot.querySelector('#modal .sheet');
          return { neu: sh !== window.__blatt, anim: sh.style.animationName, n2: sh.classList.contains('n2blatt'), reiter: sh.querySelectorAll('.n2bltabs').length }; }""")
        assert r["neu"] and r["n2"] and r["anim"] == "none" and r["reiter"] <= 1, (bname, r)
        # Schließen und neu öffnen: dann blendet es sich wieder ein
        pg.evaluate("() => { el._modal = null; el._renderModal(); }")
        pg.evaluate("""() => { const n = el.shadowRoot.querySelector('sw-modulseite.n2ev'); n.dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true })); }""")
        pg.wait_for_timeout(200)
        assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').style.animationName") == "", bname
        ctx.close()


# Nutzer scrollt stetig nach unten, währenddessen kommen laufend neue Werte: Die Stelle darf nie zurückspringen
FAHRT = """async () => {
  const sc = el._scrollEl(), max = () => sc.scrollHeight - sc.clientHeight; if (max() < 600) return null;
  window.scrollTo(0, 40); await new Promise((r) => setTimeout(r, 250));
  let letzter = sc.scrollTop, zurueck = 0, bauten = 0, tR = performance.now(); const t0 = tR;
  while (performance.now() - t0 < 1200 && letzter < max() - 60) {
    await new Promise((r) => requestAnimationFrame(r));
    if (sc.scrollTop < letzter - 2) zurueck++;
    sc.scrollTop += 6; letzter = sc.scrollTop;
    if (performance.now() - tR > 200) { tR = performance.now(); bauten++; el._n2HandT = tR; el._renderJetzt(); }
  }
  await new Promise((r) => setTimeout(r, 300));
  return { bauten, zurueck, ende: Math.round(letzter), steht: Math.round(sc.scrollTop) };
}"""


def test_neue_werte_werfen_beim_scrollen_nicht_zurueck(browser_liste):
    ctx, pg, _ = U.neue_seite(_chromium(browser_liste), "iphone")
    M.einrichten(pg)
    for m in ("st", "bt", "rb", "ev", "en"):
        U.zeige(pg, m)
        pg.wait_for_timeout(300)
        r = pg.evaluate(FAHRT)
        if r is None:
            continue
        assert r["bauten"] >= 2 and r["zurueck"] == 0, f"{m}: {r}"
        assert abs(r["steht"] - r["ende"]) <= 2, f"{m}: {r}"
    ctx.close()


def test_spaet_wachsender_kopf_schiebt_die_seite_nicht(browser_liste):
    """Rest-Fehler aus n17: Wuchs oben ein Baustein erst nach dem Freigeben der Höhe, hielt der Browser sich an ihm fest und schob die Seite um 85 bis 100 Pixel."""
    ctx, pg, fehler = U.neue_seite(_chromium(browser_liste), "iphone")
    M.einrichten(pg)
    U.zeige(pg, "ev")
    pg.wait_for_timeout(400)
    r = pg.evaluate("""async () => {
      const main = el.shadowRoot.getElementById('main'), bild = () => new Promise((r) => requestAnimationFrame(r)), O = [];
      window.scrollTo(0, 900); await new Promise((r) => setTimeout(r, 100));
      for (let i = 0; i < 5; i++) {
        el._n2HandT = performance.now(); el._renderJetzt(); el._n2HandT = -1e9;
        const oben = document.createElement('div'), unten = document.createElement('div'); unten.style.height = '85px'; main.prepend(oben); main.append(unten);
        while (main.style.minHeight) await bild();                                  /* Höhe ist gerade freigegeben */
        await bild(); oben.style.height = '85px'; unten.style.height = '0'; await new Promise((r) => setTimeout(r, 200)); for (let i = 0; i < 20 && main.style.overflowAnchor; i++) await new Promise((r) => setTimeout(r, 50)); O.push([scrollY, main.style.overflowAnchor]);
      } return O; }""")
    assert r == [[900, ""]] * 5, r
    ctx.close()


def test_wirklich_kuerzere_seite_gibt_die_hoehe_wieder_frei(browser_liste):
    ctx, pg, fehler = U.neue_seite(_chromium(browser_liste), "ipad")
    M.einrichten(pg)
    U.zeige(pg, "ww")
    r = pg.evaluate("""async () => { const main = el.shadowRoot.getElementById('main'); window.scrollTo(0, 1e6); await new Promise((r) => setTimeout(r, 200));
      const alt = main.offsetHeight, f = el._render0; el._render0 = function () { f.call(this); main.innerHTML = '<div style="height:900px"></div>'; };
      el._n2HandT = -1e9; el._renderJetzt(); await new Promise((r) => setTimeout(r, 2200)); return [alt, main.offsetHeight, main.style.minHeight]; }""")
    assert r[0] > 1500 and r[1] < 1100 and r[2] == "", r
    ctx.close()


def test_hoehe_bleibt_bei_vielen_neuen_werten_nicht_haengen(browser_liste):
    """Modul gewechselt oder Inhalt kürzer, und alle 150 ms kommt ein neuer Wert: Nach der Frist ist die alte Höhe weg."""
    ctx, pg, fehler = U.neue_seite(_chromium(browser_liste), "ipad")
    M.einrichten(pg)
    U.zeige(pg, "ww")
    r = pg.evaluate("""async () => { const main = el.shadowRoot.getElementById('main'), W = (n) => new Promise((r) => setTimeout(r, n)); window.scrollTo(0, 1e6); await W(200);
      const alt = main.offsetHeight, f = el._render0, dann = async () => { let frei = 0; for (let i = 0; i < 16; i++) { el._n2HandT = -1e9; el._renderJetzt(); await W(150); if (!main.style.minHeight) frei++; } return frei; };
      el._render0 = function () { f.call(this); main.innerHTML = `<div style="height:900px">${Math.random()}</div>`; }; const a = await dann(), h = main.offsetHeight; el._render0 = f;
      el._mdActiveSet('ww'); el._render(); await W(400); window.scrollTo(0, 1e6); await W(200); el._mdActiveSet('mk'); const b = await dann(); return [alt, h, a, b, main.offsetHeight]; }""")
    assert r[1] < 1100 and r[2] > 0 and r[3] > 10 and r[4] < r[0] - 500, r
    ctx.close()
