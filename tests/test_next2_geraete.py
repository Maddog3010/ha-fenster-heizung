"""next2 N4.2: Modul 4 Gerätestrom in der Schablone (<sw-geraete>) – Geräte, Startfenster, Einstellungen mit Reitern, Tablet-Wand."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """(rg) => {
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
GS = "el.shadowRoot.querySelector('sw-geraete')"
MS = f"{GS}.shadowRoot.querySelector('sw-modulseite')"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, rg="day", groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK, rg)
    U.zeige(pg, "gs")
    pg.wait_for_timeout(400)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def _knopf(pg, act, k=""):
    pg.evaluate("([a, k]) => { const b = document.createElement('button'); b.dataset.k = k; el._act(a, b); }", [act, k])
    pg.wait_for_timeout(300)


def test_geraete_karten_und_bilanz(browser):
    ctx, pg, fehler = _seite(browser)
    d = pg.evaluate(f"() => {GS}.daten")
    assert d["status"] == "ok" and [b["titel"] for b in d["bilanz"]] == ["Gespart", "Kosten", "Energie", "Eigener Strom"]
    z = {g["id"]: g["zustand"] for g in d["geraete"]}
    assert z == {"w": "laeuft", "s": "bereit", "t": "fertig", "k": "dauer"}, z
    w = next(g for g in d["geraete"] if g["id"] == "w")
    assert w["rest"] and "fertig ~" in w["rest"]["text"] and 0 < w["rest"]["anteil"] < 1
    assert d["satz"].startswith("Waschmaschine läuft – noch ~") and ".." not in d["satz"]
    assert pg.evaluate(f"() => {GS}.shadowRoot.querySelectorAll('.g').length") == 4
    assert not fehler, fehler
    ctx.close()


def test_startfenster_und_erinnern(browser):
    ctx, pg, fehler = _seite(browser)
    F = pg.evaluate(f"() => {GS}.daten.geraete.filter((g) => g.fenster).map((g) => [g.id, g.fenster.erinnert])")
    assert F == [["s", False], ["t", True]], "kein Fenster für laufende und Dauerverbraucher"
    assert "Spülmaschine" in pg.evaluate(f"() => {GS}.daten.tipp")
    pg.evaluate("() => { window.__a = []; const o = el._act.bind(el); el._act = (a, b) => { window.__a.push([a, b.dataset.k]); if (a !== 'gsrem') return o(a, b); }; }")
    pg.evaluate(f"() => {GS}.shadowRoot.querySelector('.er').click()")
    pg.evaluate(f"() => {GS}.shadowRoot.querySelector('.g[data-id=w]').click()")
    assert pg.evaluate("() => window.__a.slice(0, 2)") == [["gsrem", "s"], ["gsdet", "w"]]
    assert not fehler, fehler
    ctx.close()


def test_monat_verlauf_und_zeitraum(browser):
    ctx, pg, fehler = _seite(browser, "month")
    d = pg.evaluate(f"() => {GS}.daten")
    assert d["periode"] == "Dezember 2026" and len(d["verlauf"]["beschriftungen"]) == 31
    assert d["verlauf"]["reihen"][0]["werte"][30] is None, "Zukunft leer"
    assert "Monatsziel 30 €" in d["bilanz"][0]["vergleich"]
    pg.evaluate(f"() => [...{GS}.shadowRoot.querySelector('sw-umschalter').shadowRoot.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Woche').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._gsRg") == "week" and pg.evaluate(f"() => {GS}.daten.zeitraum") == "week"
    assert not fehler, fehler
    ctx.close()


def test_einstellungen_mit_reitern(browser):
    ctx, pg, fehler = _seite(browser)
    _knopf(pg, "gsset")
    reiter = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.gsstabs button')].map((b) => b.textContent.trim())")
    assert reiter == ["Geräte", "Preise", "Akku-Kosten", "Darstellung", "Meldungen"]
    assert pg.evaluate("() => el.shadowRoot.querySelector('.gsstabs .sel').dataset.k") == "geraete"
    _knopf(pg, "gsstab", "akku")
    txt = pg.evaluate("() => el.shadowRoot.querySelector('.sheet').textContent")
    assert "Fester Wert" in txt and "Monatsziel" not in txt
    _knopf(pg, "gsstab", "darst")
    txt = pg.evaluate("() => el.shadowRoot.querySelector('.sheet').textContent")
    assert "Monatsziel" in txt and "Karten wie bisher" not in txt and "Geräte-Szene" not in txt
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.sheet .foot2')"), "Fuß mit „Fertig“ bleibt"
    assert not fehler, fehler
    ctx.close()


def test_leer_und_handy(browser):
    ctx, pg, fehler = _seite(browser, "day", "iphone")
    assert pg.evaluate(f"() => {MS}.form") == "schmal"
    pg.evaluate("() => { el._gsState().devices = []; el._render(); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate(f"() => {GS}.daten.status") == "leer"
    assert pg.evaluate(f"() => !!{GS}.shadowRoot.querySelector('sw-bereich[zustand=leer]')")
    assert not fehler, fehler
    ctx.close()


def test_tablet_wand(browser):
    ctx, pg, fehler = U.neue_seite(browser, "fire")
    pg.evaluate(MOCK, "day")
    pg.evaluate("() => { el._tmMode = () => 'on'; el._tmTouch = () => true; el._render(); }")
    pg.wait_for_timeout(600)
    _knopf(pg, "tmgo", "gs")
    pg.wait_for_timeout(500)
    assert pg.evaluate(f"() => {GS}.anordnung") == "wand" and pg.evaluate(f"() => {MS}.form") == "wand"
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.tm2tabs')")
    assert pg.evaluate("() => document.documentElement.scrollHeight <= innerHeight + 1")
    assert not fehler, fehler
    ctx.close()
