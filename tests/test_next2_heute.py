"""next2 N3.2: Startseite „Heute“ am Desktop – Lage-Satz, Kennzahlen, Tagesplan, Räume, Hinweise, Schnellaktionen, Woche; Karten verschiebbar."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402
import test_next2_raeume as R  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]

PLAN = {"tag": 0, "satz": "Die Sonne liefert heute etwa 18 kWh. Die beste Zeit für große Verbraucher ist 11–14 Uhr.",
        "ereignisse": [
            {"id": "l", "modul": "ev", "art": "laden", "start": "2026-12-19T11:00+01:00", "ende": "2026-12-19T14:00+01:00",
             "titel": "BYD lädt 11–14 Uhr aus Sonne", "text": "11,2 kWh", "wichtig": False},
            {"id": "w", "modul": "wx", "art": "wetter", "start": "2026-12-19T17:00+01:00", "ende": None, "titel": "17 Uhr Regen", "text": "1,2 mm", "wichtig": False},
            {"id": "g", "modul": "gs", "art": "geraet", "start": "2026-12-19T09:03+01:00", "ende": None, "titel": "Waschmaschine läuft", "text": "seit 9:03 Uhr", "wichtig": False}]}
MORGEN = {"tag": 1, "satz": "", "ereignisse": [{"id": "a", "modul": "ev", "art": "abfahrt", "start": "2026-12-20T07:00+01:00", "ende": None,
                                                 "titel": "BYD: Abfahrt 7 Uhr", "text": "Ziel 80 %", "wichtig": False}]}
TAGE = {"tage": [{"d": f"2026-12-{13 + i}", "v": {"gen": g, "pv": g * 0.6, "bat": 2, "net": 5}} for i, g in enumerate([9, 14, 6, 12, 5, 8, 11])]}

MOCK = """([plan, morgen, tage]) => {
  window.__ws = [];
  el._enOn = () => true; el._enNow = () => ({ pv: 3200, house: 820, exp: 1400, imp: 0, bc: 980, dis: 0, pv2h: 820, b2h: 0 });
  el._collect = () => [{ id: 'r1', name: 'Wohnzimmer' }, { id: 'r2', name: 'Bad' }];
  el._rkState = (r) => ({ cur: 21.4, ziel: 21, lab: 'Ziel erreicht', col: '#2dd4bf', anyOpen: false });
  const o = el._hass.callWS.bind(el._hass);
  el._hass.callWS = async (m) => { window.__ws.push(m); return m.type === 'fenster_heizung/plan_heute' ? (m.tag ? morgen : plan) : m.type === 'fenster_heizung/eb_tage' ? tage : m.type === 'fenster_heizung/tg_get' ? { cfg: { quick: [] }, actions: [], confirm: [] } : o(m); };
  el._n2HD = {}; try { localStorage.removeItem('sw_n2_heute'); } catch (_) {}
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


def _start(browser, groesse="imac", extra=""):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(R.MOCK, R.ARG)   # Räume (N9)
    pg.evaluate(MOCK, [PLAN, MORGEN, TAGE])
    U.zeige(pg, "st", extra)
    pg.wait_for_timeout(400)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def _q(pg, sel):
    return pg.evaluate("(s) => el.shadowRoot.querySelectorAll(s).length", sel)


def test_startseite_desktop_aufbau(browser):
    ctx, pg, fehler = _start(browser)
    assert _q(pg, "#main .n2hero") == 1 and _q(pg, "#main .n2h") == 1
    assert "etwa 18 kWh" in pg.evaluate("() => el.shadowRoot.querySelector('.n2hero p').textContent")
    assert _q(pg, ".n2kz sw-kennzahl") >= 3, "Kennzahlen Solar, Haus, (Akku), Netz"
    assert _q(pg, "[data-n2k=plan] sw-tagesplan") == 1 and _q(pg, ".n2rm") >= 2
    assert _q(pg, ".n2qa button[data-act='n2suche']") == 1, "Schnellaktionen mit „Befehl eingeben“"
    assert _q(pg, ".n2wo > div") == 7, "Diese Woche: sieben Tage"
    assert pg.evaluate("() => el.hasAttribute('n2start')")
    typen = pg.evaluate("() => window.__ws.map((m) => m.type)")
    assert "fenster_heizung/plan_heute" in typen and "fenster_heizung/eb_tage" in typen
    assert not fehler, fehler
    ctx.close()


def test_laeuft_gerade_und_planzeile_oeffnet_modul(browser):
    ctx, pg, fehler = _start(browser)
    txt = pg.evaluate("() => el.shadowRoot.querySelector('[data-n2k=unten]').textContent")
    assert "Waschmaschine" in txt
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-tagesplan').module.includes('ev')"), "Modulliste an den Tagesplan übergeben"
    assert not fehler, fehler
    ctx.close()


def test_morgen_umschalten(browser):
    ctx, pg, fehler = _start(browser)
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2htag][data-k=\"1\"]').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => window.__ws.some((m) => m.type === 'fenster_heizung/plan_heute' && m.tag === 1)")
    assert "Morgen geplant" in pg.evaluate("() => el.shadowRoot.querySelector('[data-n2k=plan] h2').textContent")
    pg.wait_for_timeout(200)
    assert "Abfahrt" in pg.evaluate("() => el.shadowRoot.querySelector('sw-tagesplan').shadowRoot.textContent")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-tagesplan').shadowRoot.querySelector('.jz')"), "morgen keine Jetzt-Linie"
    assert not fehler, fehler
    ctx.close()


def test_karten_verschieben_ausblenden_zuruecksetzen(browser):
    ctx, pg, fehler = _start(browser, extra="el._edit = true")
    assert _q(pg, ".n2ed") == 11   # N7: dazu „Heute entschieden“, N10: „Wartet auf dein Ja“, N11: „Ziele“, n28: „Adventskalender“
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2hk][data-k=\"plan:auf\"]').click()")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => JSON.parse(localStorage.getItem('sw_n2_heute')).l[0]") == "plan"
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2hk][data-k=\"woche:seite\"]').click()")
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2hk][data-k=\"schnell:aus\"]').click()")
    pg.wait_for_timeout(200)
    k = pg.evaluate("() => JSON.parse(localStorage.getItem('sw_n2_heute'))")
    assert "woche" in k["l"] and "schnell" in k["aus"]
    pg.evaluate("() => { el._edit = false; el._render(); }")
    pg.wait_for_timeout(200)
    assert _q(pg, "[data-n2k=schnell]") == 0, "ausgeblendet ohne Anpassen-Modus"
    assert _q(pg, ".n2h .l [data-n2k=woche]") == 1
    pg.evaluate("() => { el._edit = true; el._render(); }")
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2hreset]').click()")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => localStorage.getItem('sw_n2_heute')") is None
    assert not fehler, fehler
    ctx.close()


def test_handy_einspaltig_mit_tagesplan_liste(browser):
    ctx, pg, fehler = _start(browser, "iphone")
    assert _q(pg, ".n2hero") == 1 and _q(pg, ".n2h.n2s") == 1, "Handy: neue Startseite, eine Spalte"
    assert not pg.evaluate("() => el.hasAttribute('n2start')")
    reihe = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2s > [data-n2k]')].map((x) => x.dataset.n2k)")
    assert reihe[0] == "hinweise", reihe
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-tagesplan').darstellung") == "liste"
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-tagesplan').shadowRoot.querySelectorAll('.z').length") == 3
    assert not fehler, fehler
    ctx.close()


def test_tagesplan_zeitachse_am_desktop(browser):
    ctx, pg, fehler = _start(browser)
    pg.wait_for_timeout(300)
    tp = "el.shadowRoot.querySelector('sw-tagesplan')"
    assert pg.evaluate(f"() => {tp}.darstellung") == "achse"
    zeilen = pg.evaluate(f"() => [...{tp}.shadowRoot.querySelectorAll('.zk')].map((z) => z.textContent.trim())")
    assert zeilen == ["Auto", "Geräte", "Wetter"], zeilen
    assert pg.evaluate(f"() => !!{tp}.shadowRoot.querySelector('.jz')"), "Jetzt-Linie am heutigen Tag"
    assert pg.evaluate(f"() => {tp}.shadowRoot.querySelector('[data-id=g]').textContent").count("seit 9:03") == 1
    assert not pg.evaluate(f"() => {tp}.shadowRoot.querySelector('[data-id=g]').classList.contains('alt')"), "läuft noch – nicht blass"
    # Antippen öffnet das Modul
    pg.evaluate("() => { window.__auf = []; const o = el._act.bind(el); el._act = (a, b) => { window.__auf.push([a, b.dataset.k]); return o(a, b); }; }")
    pg.evaluate(f"() => {tp}.shadowRoot.querySelector('[data-id=l]').click()")
    assert pg.evaluate("() => window.__auf") == [["hzgo", "ev"]]
    assert not fehler, fehler
    ctx.close()
    ctx, pg, fehler = _start(browser)
    ziel = pg.evaluate("() => el._mdList().map((m) => m.id).find((i) => i !== 'st')")
    pg.evaluate("(k) => { el._mdActiveSet(k); el._render(); }", ziel)
    pg.wait_for_timeout(200)
    assert not pg.evaluate("() => el.hasAttribute('n2start')"), "breite Seite nur auf der Startseite"
    assert not fehler, fehler
    ctx.close()


def test_eb_tage_befehl_registriert():
    src = (ROOT / "custom_components" / "fenster_heizung" / "api.py").read_text(encoding="utf-8")
    assert '"fenster_heizung/eb_tage"' in src and " ws_eb_tage," in src, "Befehl eb_tage definiert und angemeldet"
