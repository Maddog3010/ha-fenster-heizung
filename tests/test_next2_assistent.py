"""next2 N5.6: Einrichtungsassistent – Fluss-Bild, Vorzeichen live, Modul-Hinweis, Preise aus Haus."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """() => {
  const S = window.__states, add = (id, v, u, dc, n) => { S[id] = {entity_id: id, state: String(v), attributes: {unit_of_measurement: u, device_class: dc, friendly_name: n}}; };
  add('sensor.pv', 3000, 'W', 'power', 'PV Leistung');
  add('sensor.netz', 1000, 'W', 'power', 'Netz Zähler');
  add('sensor.soc', 60, '%', 'battery', 'Akku Ladestand');
  el.hass = window.__mkHass(S);
  const E = el._enState(); E.ent = Object.assign({}, E.ent, {pv: 'sensor.pv'});
  const st = el._mdState(); st.on.bt = true;
  el._wzOpen(); const d = el._modal.draft; d.pvon = true; el._modal.step = 5; el._renderModal();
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


def _seite(browser, ent):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK, ent)
    pg.wait_for_timeout(500)
    return ctx, pg


def _seite(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK)
    pg.wait_for_timeout(400)
    return ctx, pg


def _live(pg):
    return pg.evaluate("() => (el.shadowRoot.getElementById('n2wzlive') || {}).innerText || ''")


def test_bild_im_assistenten_waechst_mit_dem_entwurf(browser):
    ctx, pg = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('#n2wzlive .n2fn.on').length") == 2  # Solar, Haus
    pg.evaluate("() => { el._modal.draft.pv.sensor = 'sensor.netz'; el._renderModal(); }")
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#n2wzlive .n2fn.on .n2fl1')].map((x) => x.textContent)") == ["Solar", "Netz", "Haus"]
    ctx.close()


def test_vorzeichen_satz_live(browser):
    ctx, pg = _seite(browser)
    pg.evaluate("() => { const d = el._modal.draft; d.pv.sensor = 'sensor.netz'; d.pv.sign = 'export'; el._renderModal(); }")
    assert "Einspeisung" in _live(pg)
    pg.evaluate("() => { el._modal.draft.pv.sign = 'import'; el._renderModal(); }")
    assert "Netzbezug" in _live(pg)
    ctx.close()


def test_live_tick_aktualisiert_werte(browser):
    ctx, pg = _seite(browser)
    pg.evaluate("() => { el._modal.draft.pv.sensor = 'sensor.netz'; el._renderModal(); window.__states['sensor.netz'].state = '2500'; el.hass = window.__mkHass(window.__states); el._n2EsTick(); }")
    assert "2,5 kW" in _live(pg)
    ctx.close()


def test_modul_hinweis_im_assistenten(browser):
    ctx, pg = _seite(browser)
    assert "wartet auf Quellen" in _live(pg) or "warten auf Quellen" in _live(pg)  # Modul 13 braucht Batterie
    pg.evaluate("() => { const d = el._modal.draft; d.pv.soc_sensor = 'sensor.soc'; d.pv.sensor = 'sensor.netz'; el._renderModal(); }")
    assert "Alle eingeschalteten Module" in _live(pg)
    ctx.close()


def test_preise_als_haus_zeile_und_ausklappbar(browser):
    ctx, pg = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2hw').length") >= 2
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2hw button').length") == 0
    n0 = pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2wzpr ~ .seg').length")
    pg.evaluate("() => el._act('wzprix', {dataset: {}})")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2wzpr ~ .seg').length") > n0
    assert pg.evaluate("() => el._modal.draft.pvon") is True  # Entwurf bleibt
    ctx.close()


def test_sensor_vorschlag_im_assistenten(browser):
    ctx, pg = _seite(browser)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2sv').length") >= 1
    ctx.close()
