"""next2 N4.1: Modul 3 Energie in der Schablone (<sw-energie>) – Werte aus der bisherigen Quelle, Bedienung über enrange/enoff/mdst."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """(range) => {
  const E = el._enState(); E.range = range; E.off = 0; E.cmp = 'prev';
  el._enLoad = () => {}; el._enConfigured = () => true; el._enNote = () => '';
  el._enNow = () => ({ pv: 3200, house: 820, exp: 1400, imp: 0, bc: 980, dis: 0, pv2h: 820, b2h: 0, hasBat: true, soc: 76 });
  el._enSum = () => el._enState().range === 'day' ? { pv: 9.8, pvb: 0, exp: 3.1, imp: 2.4, house: 8.6 } : { pv: 412, pvb: 0, exp: 98, imp: 112, house: 386 };
  el._enPrevSum = () => el._enState().range === 'day' ? { pv: 7.1, exp: 2.0, imp: 3.9, house: 9.2 } : { pv: 349, exp: 80, imp: 130, house: 402 };
  el._enH = { key: range + ':0' };
  el._enBk = () => { const o = []; for (let i = 0; i < 31; i++) { const f = i < 19; o.push({ d: new Date(2026, 11, i + 1, 12), pv: f ? 12 : 0, exp: f ? 2 : 0, imp: f ? 3 : 0, bchg: f ? 2 : 0, bdis: f ? 1.5 : 0 }); } return o; };
  el._enSamples = () => { const o = []; for (let m = 0; m <= 580; m += 5) o.push({ t: m, pv: 1000, exp: 0, imp: 200, house: 700, sd: 400, bd: 100, bat: 300 }); return o; };
  el._htrRooms = () => [];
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


def _seite(browser, rng="month", groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK, rng)
    U.zeige(pg, "en")
    pg.wait_for_timeout(400)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


EN = "el.shadowRoot.querySelector('sw-energie')"
MS = f"{EN}.shadowRoot.querySelector('sw-modulseite')"


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    d = pg.evaluate(f"() => {EN}.daten")
    assert d["status"] == "ok" and d["zeitraum"] == "month" and d["periode"] == "Dezember 2026"
    assert [b["titel"] for b in d["bilanz"]] == ["Erzeugt", "Verbraucht", "Autarkie", "Vorteil"]
    assert d["bilanz"][0]["vergleich"].startswith("+18 %") and d["bilanz"][0]["gut"] is True
    assert d["bilanz"][2]["wert"] == "71"
    assert len(d["verlauf"]["beschriftungen"]) == 31 and d["verlauf"]["reihen"][0]["werte"][25] is None, "Zukunft leer"
    assert d["verlauf"]["reihen"][0]["werte"][0] == 8, "Sonne direkt = 12 − 2 eingespeist − 2 in den Akku"
    K = d["kosten"]
    assert abs(K["ohne"] - K["eigen"] - K["verguetung"] - K["netto"]) < 1e-9, "Kosten-Treppe geht auf"
    assert d["verbraucherTitel"] == "Wohin der Solarstrom geht" and len(d["verbraucher"]) == 3
    assert pg.evaluate(f"() => !!{MS} && {MS}.titel") == "Energie"
    assert pg.evaluate(f"() => {EN}.shadowRoot.querySelectorAll('sw-karte').length") >= 4
    assert not fehler, fehler
    ctx.close()


def test_verbunden_nur_mit_aktiven_werten(browser):
    ctx, pg, fehler = _seite(browser)
    V = pg.evaluate(f"() => {EN}.daten.verbunden")
    ids = [v["modul"] for v in V]
    assert "ef" in ids
    assert all("nicht eingerichtet" not in v["text"].lower() and "in entwicklung" not in v["text"].lower() for v in V), V
    assert not fehler, fehler
    ctx.close()


def test_zeitraum_und_blaettern_ueber_bekannte_aktionen(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(f"() => [...{EN}.shadowRoot.querySelector('sw-umschalter').shadowRoot.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Woche').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => el._enState().range") == "week"
    assert pg.evaluate(f"() => {EN}.daten.zeitraum") == "week"
    pg.evaluate(f"() => {EN}.shadowRoot.querySelector('sw-blaettern').shadowRoot.querySelector('[aria-label=zurück]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._enState().off") == -1
    assert pg.evaluate(f"() => !{EN}.daten.ende")
    pg.evaluate(f"() => {EN}.shadowRoot.querySelector('.heute').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._enState().off") == 0
    assert not fehler, fehler
    ctx.close()


def test_element_bleibt_beim_neuaufbau(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(f"() => {{ window.__e = {EN}; }}")
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(200)
    assert pg.evaluate(f"() => window.__e === {EN}"), "data-kk hält <sw-energie> – kein Flackern"
    ctx.close()


def test_heute_satz_und_stunden(browser):
    ctx, pg, fehler = _seite(browser, "day")
    d = pg.evaluate(f"() => {EN}.daten")
    assert d["satz"].startswith("Gerade 3,2 kW Sonne") and "ohne Netz" in d["satz"]
    assert len(d["verlauf"]["beschriftungen"]) == 24 and d["verlauf"]["titel"].startswith("Verbrauch je Stunde")
    assert d["tipp"].startswith("1,4 kW Solar"), "Überschuss-Tipp"
    assert not fehler, fehler
    ctx.close()


def test_handy_und_einrichten(browser):
    ctx, pg, fehler = _seite(browser, "day", "iphone")
    assert pg.evaluate(f"() => {MS}.form") == "schmal"
    pg.evaluate("() => { el._enConfigured = () => false; el._render(); }")
    pg.wait_for_timeout(400)
    assert pg.evaluate(f"() => {EN}.daten.status") == "einrichten"
    assert pg.evaluate(f"() => !!{EN}.shadowRoot.querySelector('sw-bereich[zustand=leer]')")
    assert not fehler, fehler
    ctx.close()


def test_tablet_wand(browser):
    ctx, pg, fehler = U.neue_seite(browser, "fire")
    pg.evaluate(MOCK, "day")
    pg.evaluate("() => { el._tmMode = () => 'on'; el._tmTouch = () => true; el._mdActiveSet('en'); el._render(); }")
    pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = [...el.shadowRoot.querySelectorAll('.tm2rail button')].find((x) => /Energie/.test(x.textContent)); b && b.click(); }")
    pg.wait_for_timeout(800)
    assert pg.evaluate(f"() => {EN}.anordnung") == "wand"
    assert pg.evaluate(f"() => {MS}.form") == "wand" and pg.evaluate(f"() => {MS}.ohneTitel")
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.tm2tabs')"), "alte Reiter entfallen"
    assert not fehler, fehler
    ctx.close()
