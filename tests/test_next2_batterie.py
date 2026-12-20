"""next2 N4.11: Modul 13 Batteriespeicher in der Schablone."""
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
  el._soc = () => 64; el._pvNow = () => 2300; el._pv = () => ({ soc_min: 30, soc_sensor: 'sensor.akku' });
  try { const m = el._mdState(); m.on.bt = true; m.on.fh = true; m.on.en = true; } catch (_) {}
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
    U.zeige(pg, "bt")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2bt')")
    assert "64 %" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2bt').getAttribute('satz')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Ladestand", "PV-Überschuss", "Untergrenze", "Betriebsart"]
    assert pg.evaluate("() => el.hasAttribute('n2mod')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_entwuerfe_als_reiter_und_ohne_alten_kopf(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.gatabs button').length") == 7
    pg.evaluate("() => el.shadowRoot.querySelector('.gatabs button[data-k=b]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el.shadowRoot.querySelector('.gatabs button.on').dataset.k") == "b"
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    ctx.close()


def test_ohne_sensor_und_handy(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    pg.evaluate(MOCK.replace("el._soc = () => 64", "el._soc = () => null"))
    U.zeige(pg, "bt")
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(400)
    assert "Noch kein Ladestand-Sensor" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2bt').getAttribute('satz')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2bt').scrollWidth <= el.shadowRoot.querySelector('sw-modulseite.n2bt').clientWidth + 2")
    ctx.close()
