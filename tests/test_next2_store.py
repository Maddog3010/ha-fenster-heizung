"""next2: Store – Katalog vollständig und stimmig, Suche, passende Dienste, Lücken, Detailseite."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

# Kennungen, die Home Assistant selbst mitbringt (geprüft am 30.12.2026). Alles andere muss als Community-Integration mit Adresse im Store stehen.
OFFIZIELL = {"dwd_weather_warnings", "nina", "meteoalarm", "open_meteo", "met", "openweathermap", "accuweather", "tomorrowio", "ecowitt", "netatmo", "weatherflow", "weatherflow_cloud",
             "zha", "mqtt", "homematicip_cloud", "shelly", "zwave_js", "matter", "deconz", "tuya", "tado", "fritzbox", "forecast_solar", "anthropic", "openai_conversation",
             "google_generative_ai_conversation", "ollama", "roborock"}
AN = """(m) => { const cw = el._hass.callWS.bind(el._hass); window.__mf = m || {}; const wrap = (x) => x.type === 'manifest/get' ? (window.__mf[x.integration] ? Promise.resolve({ domain: x.integration }) : Promise.reject({ code: 'not_found' })) : cw(x);
 const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s); h.callWS = wrap; return h }; el._hass.callWS = wrap; el._act('igopen', { dataset: {} }); }"""


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture
def pg(browser):
    ctx, pg, fehler = U.neue_seite(browser, "ipad")
    pg.evaluate("() => swMethodenSync()")
    pg.evaluate(AN, {"zendure_ha": 1})
    pg.wait_for_timeout(200)
    yield pg
    assert not [f for f in fehler if "ERR_" not in str(f)], fehler
    ctx.close()


def karten(pg):
    return pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#stogrid [data-act=stodet]')].map((x) => x.dataset.k)")


def such(pg, q, c="all"):
    pg.evaluate("([q, c]) => { el._sto = { q, c }; el.shadowRoot.getElementById('stogrid').innerHTML = el._stoGrid(); }", [q, c])
    return karten(pg)


def test_jeder_eintrag_ist_vollstaendig_und_stimmig(pg):
    cat = pg.evaluate("() => el._stoCat()")
    ids = [x["id"] for x in cat]
    assert len(ids) == len(set(ids)) >= 45
    for x in cat:
        assert x["n"] and x["desc"] and x["feats"] and x["steps"] and x["mods"] and x["conn"] and x["src"], x["id"]
        assert "undefined" not in str([x["mods"], x["steps"], x["feats"], x["note"], x["st"]]), x["id"]
        assert pg.evaluate("(i) => !!ICONS[i]", x["i"]), (x["id"], x["i"])
        if x.get("act"):
            assert x["act"].startswith("ig") and x["src"] != "Offiziell"
        elif x.get("hacs"):
            assert x["src"] == "Community" and x["hacs"].startswith("https://github.com/") and x["d"] not in OFFIZIELL, x["id"]
        else:
            assert x["src"] == "Offiziell" and x["d"] in OFFIZIELL, x["id"]


def test_zugang_stimmt(pg):
    z = pg.evaluate("() => Object.fromEntries(el._stoCat().map((x) => [x.id, x.tag]))")
    assert {z[k] for k in ("dwd_weather_warnings", "nina", "met", "open_meteo", "ecowitt", "goe", "zha", "forecast_solar", "ollama")} == {"Ohne Konto"}
    assert z["openweathermap"] == z["solcast_solar"] == "Schlüssel nötig" and z["xsense"] == "X-Sense-Konto nötig"


def test_umgezogene_und_falsche_adressen(pg):
    c = {x["id"]: x for x in pg.evaluate("() => el._stoCat()")}
    assert c["xsense"]["hacs"] == "https://github.com/Wheemer/ha-xsense" and "tempest" not in c and "fritzbox" not in c


def test_suche_findet_auch_marken_und_mehrere_worte(pg):
    assert such(pg, "easee") == ["wbha"] and "epex_spot" in such(pg, "awattar") and such(pg, "tempest") == ["weatherflow", "weatherflow_cloud"]
    assert such(pg, "hyper 2000") == ["zendure_ha"] and "ollama" in such(pg, "ki lokal")
    assert set(such(pg, "", "solar")) >= {"forecast_solar", "solcast_solar", "zendure_ha", "anthropic"}


def test_entdecken_zeigt_nur_was_zu_den_modulen_passt(pg):
    pg.evaluate("() => { el._mdList = () => [{ id: 'fh' }, { id: 'wx' }]; el._sto = { q: '', c: 'all' }; el._render(); }")
    k = karten(pg)
    assert "nina" in k and "goe" not in k and "roborock" not in k
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=stomehr]').click()")
    pg.wait_for_timeout(100)
    assert "goe" in karten(pg) and len(karten(pg)) >= 45


def test_luecken_statt_dauerpunkt(pg):
    r = pg.evaluate("""() => { const c = [{ id: 'open_meteo', sub: 'Wetter', on: false }]; el._mdList = () => [{ id: 'wx' }]; const S = el._hass.states; Object.keys(S).filter((k) => k.startsWith('weather.')).forEach((k) => delete S[k]);
      const a = el._stoLuecken(c).map((x) => x[1]); S['weather.x'] = { entity_id: 'weather.x', state: 'sunny', attributes: {} }; const b = el._stoLuecken([{ sub: 'Warnungen', on: true }]).length; el._mdList = () => [{ id: 'fh' }]; return [a, b, el._stoLuecken(c).length]; }""")
    assert r == [["open_meteo", "dwd_weather_warnings"], 0, 0]


def test_detail_community_fuehrt_erst_zur_anleitung(pg):
    def knoepfe(k):
        pg.evaluate("(k) => el._act('stodet', { dataset: { k } })", k)
        pg.wait_for_timeout(150)
        return pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.stoact a')].map((a) => a.textContent)")
    assert knoepfe("solcast_solar") == ["Anleitung"] and knoepfe("zendure_ha") == ["Einrichten", "Anleitung"] and knoepfe("met") == ["Einrichten"]


def test_schon_eingerichtet_aber_ohne_geraet(pg):
    pg.evaluate("() => { el._hass.config = { ...(el._hass.config || {}), components: ['ollama'] }; }")
    x = pg.evaluate("() => el._stoCat().find((y) => y.id === 'ollama')")
    assert x["da"] and not x["on"]
