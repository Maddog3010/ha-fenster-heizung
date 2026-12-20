"""next2 N4.13: Lüftung, Rollläden, Wärmepumpe und Pool & Sauna in der Schablone."""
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
  S['sun.sun'] = { entity_id: 'sun.sun', state: 'above_horizon', attributes: { elevation: 14.2, azimuth: 201 }, last_changed: new Date().toISOString(), last_updated: new Date().toISOString(), context: {} };
  window.__states = S; el.hass = window.__mkHass(S);
  el._collect = () => [{ name: 'Wohnzimmer' }, { name: 'Bad' }, { name: 'Schlafzimmer' }];
  el._airData = (r) => r.name === 'Bad' ? { rh: 72, td: 14.1, lvl: 2 } : r.name === 'Wohnzimmer' ? { rh: 48, td: 9.2, lvl: 0 } : null;
  el._out = () => ({ t: 4.5, rh: 82 }); el._pvNow = () => 2300; el._price = () => 28.4;
  try { const m = el._mdState(); ['lu', 'rb', 'wp', 'pl', 'fh', 'sp', 'dt'].forEach((k) => { m.on[k] = true; }); } catch (_) {}
}"""

MODULE = [("lu", "n2lu", ["Räume", "Mit Sensor", "Feuchteste", "Schimmelrisiko"]), ("rb", "n2rb", ["Sonnenhöhe", "Richtung", "Draußen", "Luftfeuchte"]),
          ("wp", "n2wp", ["Außentemperatur", "Luftfeuchte", "Abtauen", "Laufzeit"]), ("pl", "n2pl", ["PV-Überschuss", "Strompreis", "Außentemperatur", "Pumpe"])]


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, modul, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    U.zeige(pg, modul)
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


@pytest.mark.parametrize("modul,cls,titel", MODULE)
def test_seite_in_der_schablone(browser, modul, cls, titel):
    ctx, pg, fehler = _seite(browser, modul)
    assert pg.evaluate(f"() => !!el.shadowRoot.querySelector('sw-modulseite.{cls}')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == titel
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.gatabs button').length") >= 5
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_saetze_und_reiter(browser):
    ctx, pg, fehler = _seite(browser, "lu")
    assert "feucht" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2lu').getAttribute('satz')")
    pg.evaluate("() => el.shadowRoot.querySelector('.gatabs button:not(.on)').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.gatabs button.on')")
    ctx.close()
    ctx, pg, fehler = _seite(browser, "wp")
    assert "Abtauen wird wahrscheinlicher" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2wp').getAttribute('satz')")
    ctx.close()
    ctx, pg, fehler = _seite(browser, "rb")
    assert "201" not in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')") and "im Süd" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')")
    ctx.close()


@pytest.mark.parametrize("modul,cls,titel", MODULE)
def test_handy_ohne_seitlichen_ueberlauf(browser, modul, cls, titel):
    ctx, pg, fehler = _seite(browser, modul, "iphone")
    assert pg.evaluate(f"() => {{ const e = el.shadowRoot.querySelector('sw-modulseite.{cls}'); return e.scrollWidth <= e.clientWidth + 2; }}")
    ctx.close()
