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
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2wa').getAttribute('satz')").startswith("Heizungswartung")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)") == ["Jetzt dran", "In 30 Tagen", "Später", "Kosten 2026"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.wqz').length") == 2  # Späteres bleibt eingeklappt
    assert pg.evaluate("() => !el.shadowRoot.querySelector('.hero')")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_termine_jahr_heft(browser):
    ctx, pg, fehler = _seite(browser, "wa")
    klick = lambda q: (pg.evaluate("(q) => el.shadowRoot.querySelector(q).click()", q), pg.wait_for_timeout(250))  # noqa: E731
    n = lambda q: pg.evaluate("(q) => el.shadowRoot.querySelectorAll(q).length", q)  # noqa: E731
    klick("[data-act=waxtalle]")
    assert n(".wqz") == 4
    klick("[data-act=waxtans][data-k=j]")
    assert n(".wqj button") == 12 and n(".wqj .on") == 1
    klick("[data-act=waxtans][data-k=h]")
    assert "Wartungsheft 2026" in pg.evaluate("() => el.shadowRoot.querySelector('.wqs sw-karte').getAttribute('titel')")
    klick("[data-act=waxtans][data-k=t]")
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_termin_erledigt_mit_kosten(browser):
    """Ein Tipp auf die Zeile öffnet den Termin; Datum, Kosten und Notiz gehen mit „Erledigt“ mit."""
    ctx, pg, fehler = _seite(browser, "wa", "iphone")
    ruf = pg.evaluate("""() => { const L = []; el._wtCall = (m) => L.push(m); const act = (a, d) => el._wtAct(a, { dataset: d || {} });
      act('waxtdet', { id: 't1' }); const blatt = el._wtBlatt(); act('waxtfin', { id: 't1' }); el._wtIn({ dataset: { k: 'f.cost' }, value: '1.118,50 €' }); el._wtIn({ dataset: { k: 'f.note' }, value: 'Düse neu' }); act('waxtfinok', { id: 't1' }); return [blatt, L]; }""")
    assert "Heizungswartung" in ruf[0] and "Erledigt" in ruf[0] and "undefined" not in ruf[0]
    assert ruf[1] == [{"type": "fenster_heizung/wt_act", "act": "done", "tid": "t1", "cost": 1118.5, "note": "Düse neu", "d": "2026-12-20"}]
    ctx.close()


def test_handy_ohne_seitlichen_ueberlauf(browser):
    ctx, pg, fehler = _seite(browser, "wa", "iphone")
    assert pg.evaluate("() => { const e = el.shadowRoot.querySelector('sw-modulseite.n2wa'); return e.scrollWidth <= e.clientWidth + 2; }")
    ctx.close()
