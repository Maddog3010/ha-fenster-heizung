"""next2 N5.1: Einstellungen je Benutzer im Panel (Abgleich mit dem Backend, Karte unter Darstellung)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

# Backend-Attrappe: merkt sich die Aufrufe, antwortet je nach window.__remote
MOCK = """(remote) => {
  window.__calls = []; window.__remote = remote;
  const alt = el._hass.callWS.bind(el._hass);
  el._hass.callWS = (m) => {
    if (m.type === 'fenster_heizung/n2_user_get') { window.__calls.push(m); return Promise.resolve(window.__remote ? { v: window.__remote, t: 1766200000, neu: false } : { v: {}, t: 0, neu: true }); }
    if (m.type === 'fenster_heizung/n2_user_set') { window.__calls.push(m); const v = Object.assign({}, window.__remote || {}, m.set || {}); (m.remove || []).forEach((k) => delete v[k]); window.__remote = v; return Promise.resolve({ v, t: 1766200100, neu: false }); }
    return alt(m);
  };
  clearTimeout(el._usW); el._usN = 0; el._usB = false; el._usInfo = null; el._usBusy = false;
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


def _seite(browser, remote, lokal=None):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    for k, v in (lokal or {}).items():
        pg.evaluate("([k, v]) => localStorage.setItem(k, v)", [k, v])
    pg.evaluate(MOCK, remote)
    pg.evaluate("() => el._usStart()")
    pg.wait_for_timeout(700)
    return ctx, pg, fehler


def test_erststart_laedt_browser_werte_hoch(browser):
    ctx, pg, _ = _seite(browser, None, {"sw_n2_reiter": '["gr","ev"]', "fh_view": "compact", "fh_tm_id": "geraet-1"})
    pg.evaluate("() => el._usFlush()")
    pg.wait_for_timeout(300)
    sets = pg.evaluate("() => window.__calls.filter((c) => c.type.endsWith('n2_user_set')).map((c) => c.set)")
    gesamt = {k: v for s in sets for k, v in s.items()}
    assert gesamt.get("sw_n2_reiter") == '["gr","ev"]' and gesamt.get("fh_view") == "compact"
    assert "fh_tm_id" not in gesamt, "Geräte-Werte bleiben im Browser"
    assert pg.evaluate("() => el._usInfo.st") == "hochgeladen"
    ctx.close()


def test_zweites_geraet_bekommt_die_werte(browser):
    ctx, pg, _ = _seite(browser, {"sw_n2_reiter": '["wx"]', "fh_view": "detail"})
    assert pg.evaluate("() => localStorage.getItem('sw_n2_reiter')") == '["wx"]'
    assert pg.evaluate("() => localStorage.getItem('fh_view')") == "detail"
    assert pg.evaluate("() => el._usInfo.st") == "abgeglichen"
    ctx.close()


def test_aenderung_geht_gebuendelt_zurueck(browser):
    ctx, pg, _ = _seite(browser, {"fh_view": "detail"})
    pg.evaluate("() => el._usFlush()")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { window.__calls = []; swLS.setItem('fh_view', 'compact'); swLS.setItem('sw_n2_reiter', '[\"gr\"]'); swLS.setItem('fh_tm_id', 'x'); swLS.removeItem('fh_my'); }")
    pg.wait_for_timeout(2000)
    sets = pg.evaluate("() => window.__calls.filter((c) => c.type.endsWith('n2_user_set'))")
    assert len(sets) == 1
    assert sets[0]["set"] == {"fh_view": "compact", "sw_n2_reiter": '["gr"]'} and sets[0]["remove"] == ["fh_my"]
    ctx.close()


def test_karte_in_den_einstellungen(browser):
    ctx, pg, _ = _seite(browser, {"fh_view": "detail"})
    pg.evaluate("() => { el._stOpen = true; el._stA = 'lk'; el._render(); }")
    pg.wait_for_timeout(700)
    assert "Abgeglichen" in pg.evaluate("() => el.shadowRoot.getElementById('main').innerText")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=usnow]')"), "die Taste gibt es nur bei einem Fehler"
    ctx.close()


def test_abgleich_versucht_es_nach_einem_fehler_von_selbst(browser):
    """Bis n28 blieb „nicht erreichbar“ stehen, bis jemand auf „Jetzt abgleichen“ tippte."""
    ctx, pg, _ = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK, {"fh_view": "compact"})
    pg.evaluate("""() => { const o = el._hass.callWS; let n = 0; window.__n = () => n;
      el._hass.callWS = (m) => { if (m.type.endsWith('n2_user_get') && ++n === 1) return Promise.reject(new Error('weg')); return o(m); };
      el._stOpen = true; el._stA = 'lk'; el._usStart(); }""")
    pg.wait_for_timeout(700)
    assert pg.evaluate("() => el._usInfo.st") == "offline"
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=usnow]')")
    pg.wait_for_timeout(5500)
    assert pg.evaluate("() => [el._usInfo.st, window.__n(), localStorage.getItem('fh_view')]") == ["abgeglichen", 2, "compact"]
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=usnow]')")
    ctx.close()


def test_zeitraum_von_modul_3_und_4_kommt_mit(browser):
    ctx, pg, _ = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK, {"fh_energy": '{"range":"month","ring":"now","cmp":"off"}', "fh_gs_range": "week"})
    pg.evaluate("() => { el._enState(); el._gsRg = 'day'; el._usStart(); }")
    pg.wait_for_timeout(700)
    assert pg.evaluate("() => { const E = el._enState(); return [E.range, E.ring, E.cmp, el._gsRg || localStorage.getItem('fh_gs_range')]; }") == ["month", "now", "off", "week"]
    pg.evaluate("() => { window.__calls = []; el._act('enrange', { dataset: { k: 'year' } }); }")
    pg.wait_for_timeout(1800)
    assert any("year" in (c.get("set") or {}).get("fh_energy", "") for c in pg.evaluate("() => window.__calls"))
    ctx.close()
