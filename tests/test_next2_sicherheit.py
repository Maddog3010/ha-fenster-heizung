"""next2 N4.12: Modul 11 Sicherheit in der Schablone."""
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
  const m = (id, name, k, kind, floor, room, o) => Object.assign({ id, name, k, kind, floor, room, area: room, bat: 90, bat_days: 400, bat_thr_days: 300, test: false, test_due: false, off: false, alarm: false, paused: null, life_days: 2000, inst: '2021-03-01', life: 10, tested: '2026-11-10T10:00:00', src: 'zha' }, o || {});
  const det = [m('b1', 'Rauchmelder Flur', 'smoke', 'Rauchmelder', 'eg', 'Flur'), m('b2', 'Rauchmelder Küche', 'smoke', 'Rauchmelder', 'eg', 'Küche', { bat: 14, bat_days: 20 }), m('b3', 'Rauchmelder Schlafzimmer', 'smoke', 'Rauchmelder', 'og', 'Schlafzimmer'), m('b4', 'Wassermelder Keller', 'water', 'Wassermelder', 'ug', 'Keller', { test_due: true }), m('b5', 'CO-Melder Heizraum', 'co', 'CO-Melder', 'ug', 'Heizraum')];
  el._sfxD = { d: { cfg: {}, det, log: [{ t: '2026-12-18T07:10:00', c: 'warn', x: 'Batterie schwach: Rauchmelder Küche' }, { t: '2026-12-10T19:02:00', c: 'ok', x: 'Melder geprüft: Rauchmelder Flur' }], test: { last: '2026-11-10T10:00:00' } }, ts: Date.now() + 1e10 };
  try { const st = el._mdState(); st.on.sf = true; st.on.gr = true; st.on.fh = true; } catch (_) {}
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


def _seite(browser, modul, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK)
    U.zeige(pg, modul)
    pg.wait_for_timeout(500)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser, "sf")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2sf')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2sf').getAttribute('satz')").startswith("Alles ruhig, aber Hinweise")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Alarme", "Melder", "Batterien", "Prüfung"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.sftabs button').length") == 4
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.card.sfbn')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_reiter_und_einstellungen_im_blatt(browser):
    ctx, pg, fehler = _seite(browser, "sf")
    pg.evaluate("() => el.shadowRoot.querySelector('.sftabs button[data-k=me]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el.shadowRoot.querySelector('.sftabs button.on').dataset.k") == "me"
    pg.evaluate("() => { el._admin = () => true; el._render(); }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2sf').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true }))")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('#modal .sheet.n2blatt')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "sf", "iphone")
    assert pg.evaluate("() => { const e = el.shadowRoot.querySelector('sw-modulseite.n2sf'); return e.scrollWidth <= e.clientWidth + 2; }")
    ctx.close()
