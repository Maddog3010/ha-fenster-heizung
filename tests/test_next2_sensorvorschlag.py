"""next2 N5.4: Einrichtung I – Sensor-Vorschläge je Rolle mit Sicherheit."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = """() => {
  const S = window.__states, add = (id, v, u, dc, n) => { S[id] = {entity_id: id, state: String(v), attributes: Object.assign({unit_of_measurement: u, friendly_name: n}, dc ? {device_class: dc} : {})}; };
  add('sensor.fronius_pv_leistung', 3180, 'W', 'power', 'Fronius PV Leistung');
  add('sensor.fronius_energie_heute', 14.2, 'kWh', 'energy', 'Fronius Ertrag heute');
  add('sensor.shelly_em_netz_leistung', -420, 'W', 'power', 'Netzbezug Zähler');
  add('sensor.waschmaschine_leistung', 12, 'W', 'power', 'Waschmaschine Leistung');
  add('sensor.leistung_a', 1650, 'W', 'power', 'Leistung Dach Süd');
  add('sensor.leistung_b', 1530, 'W', 'power', 'Leistung Dach West');
  add('sensor.zendure_akku_leistung', -300, 'W', 'power', 'Zendure Akku Leistung');
  add('sensor.zendure_akku_ladestand', 64, '%', 'battery', 'Zendure Akku Ladestand');
  add('sensor.rauchmelder_flur_batterie', 90, '%', 'battery', 'Rauchmelder Flur Batterie');
  add('sensor.t_wohnzimmer', 21, '°C', 'temperature', 'Wohnzimmer Temperatur');
  add('sensor.t_terrasse', 4, '°C', 'temperature', 'Terrasse Temperatur');
  add('sensor.t_sensor_17', 3, '°C', 'temperature', 'Sensor 17');
  add('sensor.wind_garten', 12, 'km/h', 'wind_speed', 'Wind Garten');
  add('sensor.wind_richtung', 180, '°', '', 'Wind Richtung');
  add('sensor.mystery_a', 100, 'W', 'power', 'Messwert A');
  add('sensor.mystery_b', 200, 'W', 'power', 'Messwert B');
  window.__hass2 = window.__mkHass(S);
  window.__hass2.entities = { 'sensor.t_sensor_17': { platform: 'ecowitt' } };
  el.hass = window.__hass2;
}"""

KEYS = {
    "pv": ["sensor.fronius_pv_leistung", "sensor.leistung_a", "sensor.leistung_b", "sensor.mystery_a"],
}


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture()
def seite(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate(MOCK)
    yield pg
    ctx.close()


def _liste(pg, pid, opts):
    return pg.evaluate("([pid, opts]) => { const v = el._n2SvListe(pid, opts, ''); return v && { rolle: v.rolle, stufe: v.stufe, top: v.sc.slice(0, 3).map((x) => [x.e, x.s, x.fit]) }; }", [pid, opts])


def test_rolle_aus_kennung(seite):
    r = lambda pid: seite.evaluate("(p) => el._n2SvRolle(p)", pid)  # noqa: E731
    assert r('enent|data-k="pv"') == "pv" and r('enent|data-k="pv2"') == "pv2" and r('enent|data-k="bchg"') == "bat"
    assert r('enbat|data-b="b1" data-k="soc"') == "soc" and r('wzv|data-k="outdoor"') == "outdoor"
    assert r("wxsselwind|") == "wind" and r('gsent|data-k="ent"') == ""


def test_netz_ist_sicher(seite):
    v = _liste(seite, 'enent|data-k="grid"', ["sensor.shelly_em_netz_leistung", "sensor.waschmaschine_leistung", "sensor.mystery_a", "sensor.fronius_pv_leistung"])
    assert v["stufe"] == "sicher" and v["top"][0][0] == "sensor.shelly_em_netz_leistung"


def test_zwei_kandidaten_bei_zwei_gleichen(seite):
    v = _liste(seite, 'enent|data-k="pv"', ["sensor.fronius_pv_leistung", "sensor.leistung_a", "sensor.leistung_b", "sensor.mystery_a"])
    assert v["stufe"] == "zwei"
    assert {v["top"][0][0], v["top"][1][0]} == {"sensor.fronius_pv_leistung", "sensor.leistung_a"} or v["top"][1][0] in ("sensor.leistung_a", "sensor.leistung_b")


def test_bitte_pruefen_nur_ueber_integration(seite):
    v = _liste(seite, 'wzv|data-k="outdoor"', ["sensor.t_wohnzimmer", "sensor.t_sensor_17"])
    assert v["stufe"] == "pruefen" and v["top"][0][0] == "sensor.t_sensor_17"


def test_aussentemperatur_findet_terrasse_nicht_wohnzimmer(seite):
    v = _liste(seite, 'wzv|data-k="outdoor"', ["sensor.t_wohnzimmer", "sensor.t_terrasse"])
    assert v["top"][0][0] == "sensor.t_terrasse" and v["stufe"] == "sicher"
    assert dict((x[0], x[1]) for x in v["top"])["sensor.t_wohnzimmer"] < 60


def test_batterie_ladestand_nicht_rauchmelder(seite):
    v = _liste(seite, 'enbat|data-b="b1" data-k="soc"', ["sensor.zendure_akku_ladestand", "sensor.rauchmelder_flur_batterie"])
    assert v["top"][0][0] == "sensor.zendure_akku_ladestand" and v["stufe"] == "sicher"


def test_wind_nicht_richtung(seite):
    v = _liste(seite, "wxsselwind|", ["sensor.wind_garten", "sensor.wind_richtung"])
    assert v["top"][0][0] == "sensor.wind_garten"


def test_ohne_namenstreffer_kein_vorschlag(seite):
    assert seite.evaluate("() => el._n2SvZeile('enent|data-k=\"grid\"', ['sensor.mystery_a', 'sensor.mystery_b'], '')") == ""


def test_zeile_erscheint_und_uebernimmt(seite):
    seite.evaluate("() => { el._modal = {type:'enset'}; el._renderModal(); }")
    seite.wait_for_timeout(500)
    zeilen = seite.evaluate("() => [...el.shadowRoot.querySelectorAll('.sheet .n2sv')].map((x) => x.className)")
    assert any("sicher" in z for z in zeilen) and any("zwei" in z for z in zeilen)
    seite.evaluate("() => el.shadowRoot.querySelector('.sheet .n2sv.sicher [data-act=pkpick]').click()")
    seite.wait_for_timeout(500)
    assert seite.evaluate("() => el._enState().ent.grid") == "sensor.shelly_em_netz_leistung"


def test_finder_zeigt_stufe(seite):
    seite.evaluate("() => { el._modal = {type:'enset'}; el._renderModal(); }")
    seite.wait_for_timeout(400)
    seite.evaluate("() => { el._pkS = null; el._pkId = 'enent|data-k=\"grid\"'; el._renderModal(); }")
    seite.wait_for_timeout(400)
    t = seite.evaluate("() => (el.shadowRoot.querySelector('.n2svk') || {}).innerText || ''")
    assert t.startswith("Sicher")
