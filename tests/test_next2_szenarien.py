"""next2 N14 – Szenarien: Jede Seite in vier Lagen (Musterhaus, leeres Haus, alle Fühler ausgefallen, wirre Werte) auf iMac, iPad und iPhone, hell und dunkel im Wechsel.
Geprüft wird: kein Skriptfehler, nichts ragt seitlich heraus, nirgends steht „undefined“, „NaN“ oder „null“, und die Seite ist nicht leer."""
from __future__ import annotations

import pathlib
import re
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

FE = ROOT / "custom_components" / "fenster_heizung" / "frontend"
LAGEN = {
    "muster": "",
    "ausfall": "for (const k of Object.keys(s)) s[k] = { ...s[k], state: 'unavailable', attributes: { friendly_name: (s[k].attributes || {}).friendly_name } };",
    "wirr": "let i = 0; for (const k of Object.keys(s)) { i++; if (i % 3 === 0) s[k] = { ...s[k], state: ['unknown', '', '-1', '99999', 'abc'][i % 5] }; }",
}
TEXT = """() => { const o = []; const w = (r) => r.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) w(e.shadowRoot); if (!/^(style|script|svg)$/i.test(e.localName) && !e.closest('svg'))
  e.childNodes.forEach((n) => { if (n.nodeType === 3 && n.textContent.trim()) o.push(n.textContent.trim()); }); }); w(el.shadowRoot.querySelector('#main') || el.shadowRoot); return o.join(' | '); }"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.mark.parametrize("geraet", ["imac", "ipad", "iphone"])
@pytest.mark.parametrize("lage", ["leer", *LAGEN])
def test_jede_seite_in_jeder_lage(browser, geraet, lage):
    ctx, pg, fehler = U.neue_seite(browser, geraet)
    pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
    if lage != "leer":
        M.einrichten(pg)
        pg.evaluate("(c) => { const mk = window.__mkHass; window.__mkHass = (st) => { const s = { ...st }; new Function('s', c)(s); return mk(s); }; el.hass = window.__mkHass(window.__states); el._render(); }", LAGEN[lage])
    seiten = pg.evaluate("() => el._mdList().map((m) => m.id)")
    assert len(seiten) > (18 if lage != "leer" else 3)
    schlecht = []
    for i, s in enumerate(seiten):
        pg.evaluate("([s, h]) => { const o = window.__mkHass0h || (window.__mkHass0h = window.__mkHass); window.__mkHass = (x) => ({ ...o(x), themes: { darkMode: !h } }); el._glasHell = null; el.hass = window.__mkHass(window.__states); el._mdActiveSet(s); el._render(); }", [s, i % 2 == 0])
        pg.wait_for_timeout(120)
        t = pg.evaluate(TEXT)
        if m := re.search(r"[^|]{0,40}\b(undefined|NaN|null|\[object Object\])\b[^|]{0,30}", t):
            schlecht.append(f"{s}: {m.group(0)}")
        if len(t) < 12:
            schlecht.append(f"{s}: leer")
        breite = pg.evaluate("() => { const m = el.shadowRoot.querySelector('#main'); return [m.scrollWidth, m.clientWidth]; }")
        if breite[0] > breite[1] + 2:
            schlecht.append(f"{s}: {breite[0] - breite[1]} px zu breit")
        if fehler:
            schlecht.append(f"{s}: {fehler[:2]}")
            fehler.clear()
    ctx.close()
    assert not schlecht, "\n".join(schlecht)
