"""next2 N4.15: Musik (Modul 23) als Seite der Schablone."""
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
  el._mkD = { lautsprecher: [{ id: 'media_player.wohnzimmer', name: 'Wohnzimmer', online: true }, { id: 'media_player.bad', name: 'Bad', online: false }, { id: 'media_player.kueche', name: 'Küche', online: true }], airplay: [{ airplay2: true }, { airplay2: false }], db: { ok: true, schema: 3 } };
  el._mkT = Date.now() + 1e10; el._mkBusy = false;
  try { el._mdState().on.mk = true; } catch (_) {}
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
    U.zeige(pg, "mk")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ad-mk')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Musik-Kern", "Lautsprecher", "AirPlay", "Stand"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2adk .wxr').length") == 3
    assert "2 von 3" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2ad-mk').getAttribute('satz')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2ad-mk') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()
