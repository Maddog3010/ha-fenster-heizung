"""next2 N5.5: Einrichtung II – wachsendes Fluss-Bild, Vorzeichen live, Module mit „N Module warten“."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """(ent) => {
  const S = window.__states, add = (id, v, u, dc, n) => { S[id] = {entity_id: id, state: String(v), attributes: {unit_of_measurement: u, device_class: dc, friendly_name: n}}; };
  add('sensor.pv', 3000, 'W', 'power', 'PV Leistung');
  add('sensor.netz', -1000, 'W', 'power', 'Netz Zähler');
  add('sensor.akku', 500, 'W', 'power', 'Akku Leistung');
  el.hass = window.__mkHass(S);
  const E = el._enState(); E.ent = Object.assign({}, E.ent, ent);
  const st = el._mdState(); st.on.en = true; st.on.bt = true; st.on.sp = true; st.on.ef = true; st.on.gs = true; st.on.ev = true;
  el._modal = {type: 'enset'}; el._renderModal();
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


def _knoten(pg):
    return pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2flow .n2fn.on')].map((x) => x.querySelector('.n2fl1').textContent)")


def test_bild_waechst_mit_den_quellen(browser):
    ctx, pg = _seite(browser, {})
    assert _knoten(pg) == []
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.n2flow .n2fn.off').length") == 4
    pg.evaluate("() => { el._enState().ent.pv = 'sensor.pv'; el._n2EsTick(); }")
    assert _knoten(pg) == ["Solar", "Haus"]
    pg.evaluate("() => { el._enState().ent.grid = 'sensor.netz'; el._enState().ent.bat = 'sensor.akku'; el._n2EsTick(); }")
    assert _knoten(pg) == ["Solar", "Netz", "Akku", "Haus"]
    ctx.close()


def test_bild_zeigt_werte_und_haus(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv", "grid": "sensor.netz"})
    t = pg.evaluate("() => el.shadowRoot.querySelector('.n2flow').textContent")
    assert "Solar3 kW" in t and "Netz1 kW" in t and "Haus4 kW" in t   # Haus = 3000 + 1000 Bezug
    ctx.close()


def test_live_aktualisiert_ohne_neuzeichnen_der_felder(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv", "grid": "sensor.netz"})
    pg.evaluate("() => { window.__marke = el.shadowRoot.querySelector('.sheet .pkbtn'); window.__states['sensor.pv'].state = '5000'; el.hass = window.__mkHass(window.__states); }")
    pg.wait_for_timeout(3600)
    assert "Solar5 kW" in pg.evaluate("() => el.shadowRoot.querySelector('.n2flow').textContent")
    assert pg.evaluate("() => window.__marke === el.shadowRoot.querySelector('.sheet .pkbtn')")
    ctx.close()


def test_vorzeichen_pruefung_live_warnt(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv", "grid": "sensor.netz"})
    pg.evaluate("() => { window.__states['sensor.pv'].state = '0'; window.__states['sensor.netz'].state = '900'; el.hass = window.__mkHass(window.__states); el._n2EsTick(); }")
    t = pg.evaluate("() => (el.shadowRoot.querySelector('#n2eslive .enchk') || {}).innerText || ''")
    assert "Vorzeichen prüfen" in t
    ctx.close()


def test_module_warten_und_bereit(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv"})
    kopf = pg.evaluate("() => el.shadowRoot.querySelector('.n2esk').innerText")
    assert "warten auf Quellen" in kopf
    zeilen = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.n2esm')].map((x) => x.className.split(' ').pop() + '|' + x.querySelector('small').textContent)")
    assert any(z.startswith("wait|wartet auf: Netz") for z in zeilen) and any("wartet auf: Batterie" in z for z in zeilen)
    assert any(z.startswith("ok|läuft") for z in zeilen)
    ctx.close()


def test_alles_da_kein_wartendes_modul(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv", "grid": "sensor.netz", "bat": "sensor.akku"})
    assert pg.evaluate("() => el.shadowRoot.querySelector('.n2esk').className").endswith("ok")
    ctx.close()


def test_schalter_schaltet_modul(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv", "grid": "sensor.netz"})
    assert pg.evaluate("() => el._mdState().on.sp") is True
    pg.evaluate("() => el.shadowRoot.querySelector('#n2eslive [data-act=mdtog][data-k=sp]').click()")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => !!el._mdState().on.sp") is False
    ctx.close()


def test_zeitgeber_raeumt_auf(browser):
    ctx, pg = _seite(browser, {"pv": "sensor.pv"})
    assert pg.evaluate("() => !!el._n2EsT")
    pg.evaluate("() => { el._modal = null; el._renderModal(); }")
    pg.wait_for_timeout(3500)
    assert pg.evaluate("() => el._n2EsT") is None
    ctx.close()
