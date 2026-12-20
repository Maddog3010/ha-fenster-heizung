"""next2 N4.12: Modul 15 Wartung in der Schablone."""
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
  const t = (id, name, area, every, unit, st, days, due, last, icon, o) => Object.assign({ id, name, area, every, unit, st, days, due, last, icon, hist: [], pro: false, on: true }, o || {});
  const tasks = [t('t1', 'Heizungswartung', 'Heizraum', 1, 'y', 'due', -3, '2026-12-17', '2025-12-17', 'boiler', { pro: true }), t('t2', 'Rauchmelder prüfen', 'Haus', 6, 'm', 'soon', 12, '2027-01-01', '2026-07-01', 'shield'), t('t3', 'Dachrinne reinigen', 'Garten', 1, 'y', 'ok', 190, '2027-06-28', '2026-06-28', 'home'), t('t4', 'Filter Lüftung', 'Keller', 3, 'm', 'ok', 60, '2027-02-18', '2026-11-18', 'fan')];
  el._wtD = { d: { today: '2026-12-20', sum: { over: 0, due: 1, soon: 1, ok: 2, cost_year: 215, next: tasks[0] }, tasks }, ts: Date.now() + 1e10 };
  try { const st = el._mdState(); st.on.wa = true; st.on.sf = true; } catch (_) {}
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
    ctx, pg, fehler = _seite(browser, "wa")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2wa')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2wa').getAttribute('satz')").startswith("1 Termin ist fällig")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Fällig", "Bald", "Im Plan", "Kosten 2026"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.wtr').length") == 4
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_entwuerfe_als_reiter(browser):
    ctx, pg, fehler = _seite(browser, "wa")
    n = pg.evaluate("() => el.shadowRoot.querySelectorAll('.gatabs button').length")
    assert n >= 3
    pg.evaluate("() => el.shadowRoot.querySelector('.gatabs button:not(.on)').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.gatabs button.on')")
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "wa", "iphone")
    assert pg.evaluate("() => { const e = el.shadowRoot.querySelector('sw-modulseite.n2wa'); return e.scrollWidth <= e.clientWidth + 2; }")
    ctx.close()
