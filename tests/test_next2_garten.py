"""next2 N4.14: Garten in der Schablone (Ansicht), Bearbeiten bleibt Werkzeugseite."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """() => {
  const S = Object.assign({}, window.__states);
  window.__states = S; el.hass = window.__mkHass(S);
  try { const m = el._mdState(); m.on.ga = true; } catch (_) {}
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
    pg.evaluate(MOCK)
    U.zeige(pg, "ga")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ga')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Bausteine", "Fläche", "Zonen", "Leitungen"]
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.n2gak .gagrid .gascn')")
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_bearbeiten_bleibt_werkzeugseite(browser):
    ctx, pg, _ = _seite(browser)
    pg.evaluate("() => el._act('gaxedit', { dataset: {} })")
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => !el.shadowRoot.querySelector('sw-modulseite.n2ga')")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.gagrid[data-edit]')")
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => { const r = el.shadowRoot.querySelector('sw-modulseite.n2ga'); return !!r && document.documentElement.scrollWidth <= window.innerWidth + 1; }")
    ctx.close()
