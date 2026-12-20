"""next2 N4.16: Store, Labs, Personen & Standort und Sponsor-Lounge in der Schablone."""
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
  S['person.anna'] = { entity_id: 'person.anna', state: 'home', attributes: { friendly_name: 'Anna', latitude: 52.5, longitude: 13.4, source: 'device_tracker.annas_iphone' }, last_changed: new Date().toISOString(), last_updated: new Date().toISOString() };
  S['person.ben'] = { entity_id: 'person.ben', state: 'not_home', attributes: { friendly_name: 'Ben', latitude: 52.6, longitude: 13.5 }, last_changed: new Date().toISOString(), last_updated: new Date().toISOString() };
  window.__states = S; el.hass = window.__mkHass(S);
}"""

SEITEN = [("_igOpen", "store", ["Dienste", "Verbunden", "Noch offen"]), ("_labOpen", "labs", ["Funktionen", "Eingeschaltet", "Nur Anzeige", "Schaltet Geräte"]),
          ("_ortOpen", "ort", ["Personen", "Zu Hause", "Unterwegs", "iCloud"]), ("_loOpen", "lounge", None)]


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _seite(browser, flag, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    pg.evaluate(f"() => {{ el._stOpen = false; el.{flag} = true; el._render(); }}")
    pg.wait_for_timeout(900)
    return ctx, pg, fehler


@pytest.mark.parametrize("flag,art,titel", SEITEN)
def test_seite_in_der_huelle(browser, flag, art, titel):
    ctx, pg, fehler = _seite(browser, flag)
    assert pg.evaluate(f"() => !!el.shadowRoot.querySelector('#main .wrap > sw-modulseite.n2so-{art}')")
    if titel:
        assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('#main sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == titel
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#main .bar')")
    assert pg.evaluate(f"() => el.shadowRoot.querySelectorAll('sw-modulseite').length") == 1
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


@pytest.mark.parametrize("flag,art,titel", SEITEN)
def test_handy_ohne_ueberlauf(browser, flag, art, titel):
    ctx, pg, _ = _seite(browser, flag, "iphone")
    assert pg.evaluate(f"() => !!el.shadowRoot.querySelector('sw-modulseite.n2so-{art}') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()


def test_zweimal_zeichnen_wickelt_nicht_doppelt(browser):
    ctx, pg, _ = _seite(browser, "_ortOpen")
    pg.evaluate("() => { el._render(); el._render(); }")
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('sw-modulseite').length") == 1
    ctx.close()
