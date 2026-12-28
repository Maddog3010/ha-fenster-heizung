"""next2 · Einstellungen › Module (2027.1.1n31): Liste und die Seite hinter jeder Zeile im echten Browser.

Das Backend (Modul 8 und 15 ausschalten) prüft tests/ha/test_module_echt.py.
"""
from __future__ import annotations

import importlib
import mimetypes

import pytest

pytest.importorskip("playwright.sync_api")
import test_next2_system as S  # noqa: E402
import umgebung as U  # noqa: E402

browser = S.browser
ALLE = ["fh", "ww", "rb", "wx", "en", "bt", "ev", "sp", "dt", "ef", "gs", "sf", "ga", "wa", "lu", "wp", "pl"]
ADDONS = {"mu": "muell", "li": "licht", "abrechnung": "abrechnung", "saugroboter": "saugroboter"}


def _liste(pg):
    pg.evaluate("() => { el._modal = null; el._renderModal(); el._stOpen = true; el._stA = 'md'; el._stS = ''; el._stEmbWas = false; el._stDr = null; el._render(); }")
    pg.wait_for_timeout(250)


def _auf(pg, mid):
    if mid in ADDONS:
        M = importlib.import_module(f"test_next2_{ADDONS[mid]}")
        pg.evaluate(M.MOCK, M.ADDON)
    _liste(pg)
    pg.evaluate("(i) => el.shadowRoot.querySelector(`[data-mod='${i}'] button.mzb`).click()", mid)
    pg.wait_for_timeout(600)


def _breit(pg):
    """Elemente, die über den rechten Rand der Seite ragen (waagerechte Leisten ausgenommen)."""
    return pg.evaluate("""() => { const s = el.shadowRoot.getElementById('stpage') || el.shadowRoot.querySelector('.msl'), r = s.getBoundingClientRect(), roll = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1 && p.matches('.mst,.syt,.sfjw,.gschips')) return true; } return false; };
      return [...s.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height && b.right > r.right + 2 && !e.closest('svg') && !roll(e); }).slice(0, 4).map((e) => e.outerHTML.slice(0, 120)); }""")


@pytest.fixture()
def seite(browser):
    offen = []

    def auf(g="iphone"):
        ctx, pg, fehler = S.oeffne(browser, g)

        def statisch(r):
            f = U.PANEL.parent / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]
            r.fulfill(body=f.read_bytes(), content_type=mimetypes.guess_type(f.name)[0] or "text/javascript") if f.exists() else r.fulfill(status=404, body="")
        pg.route("http://sw.test/fenster_heizung_static/**", statisch)
        offen.append((ctx, fehler))
        _liste(pg)
        return pg
    yield auf
    for ctx, fehler in offen:
        ctx.close()
        assert not fehler, fehler[:3]


def test_liste_gruppen_und_filter(seite):
    pg = seite()
    r = pg.evaluate("() => ({ n: el.shadowRoot.querySelectorAll('.mzr').length, alle: MODS.length, gr: [...el.shadowRoot.querySelectorAll('.msl .dsgr')].map((e) => e.textContent) })")
    assert r["n"] == r["alle"] and set(r["gr"]) == {"Klima & Wasser", "Energie", "Haus & Garten", "In Vorbereitung"}
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=mdsf][data-k=aus]').click()")
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.mzr')].every((e) => e.classList.contains('aus'))")
    assert pg.evaluate("() => !el.shadowRoot.querySelector('[data-act^=mdext],[data-act=stmode]')")


@pytest.mark.parametrize("g", ["iphone", "ipad", "imac"])
def test_jede_zeile_oeffnet_ihre_seite_und_nichts_laeuft_ueber(seite, g):
    pg = seite(g)
    assert _breit(pg) == []
    schlecht = []
    for mid in ALLE + list(ADDONS):
        _auf(pg, mid)
        ok = pg.evaluate("(i) => { const p = el.shadowRoot.getElementById('stpage'); return [el._stOpen, !!p && p.innerText.trim().length > 40, i === 'fh' || !!(p && p.querySelector(`[data-act=mdtog][data-k='${i}']`)), [...p.querySelectorAll('.mzk')].every((x) => x.querySelector('.mzi') && x.querySelector('.mzi').childElementCount)]; }", mid)
        b = _breit(pg)
        if ok != [True] * 4 or b:
            schlecht.append((mid, ok, b))
    assert not schlecht, schlecht


def test_reiter(seite):
    pg = seite()
    _auf(pg, "ww")
    sicht = "() => [...el.shadowRoot.querySelectorAll('#stpage .mzk')].filter((e) => !e.hidden).map((e) => e.querySelector('.msh').textContent.trim())"
    assert pg.evaluate(sicht) == ["Speicher"]
    pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#stpage .mst button')].find((b) => b.textContent === 'Heizen').click()")
    assert pg.evaluate(sicht) == ["Wärmeerzeuger"]
    _auf(pg, "wx")
    for t, erw in (("Quellen", "Wetterstation"), ("Meldungen", "Fenster-Erinnerung"), ("Quellen", "Wetterstation"), ("Warnungen", "Warnstufen")):
        pg.evaluate("(t) => [...el.shadowRoot.querySelectorAll('#stpage .mst button')].find((b) => b.textContent === t).click()", t)
        pg.wait_for_timeout(150)
        assert erw in pg.evaluate(sicht)[0], t
        assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#stpage .mst .sel')].map((b) => b.textContent)") == [t]


def test_wallbox_fragt_vor_dem_ausschalten(seite):
    pg = seite()
    pg.evaluate("() => { const w = el._wb ? el._wb() : null; el._wbD = { snap: { ...((el._wbD || {}).snap || {}), cfg: { ...((((el._wbD || {}).snap) || {}).cfg || {}), enabled: true } } }; }")
    _liste(pg)
    tog = "() => el.shadowRoot.querySelector('[data-act=mdtog][data-k=ev]').click()"
    an = "() => el._stIsOn(MODS.find((m) => m.id === 'ev'))"
    pg.evaluate(tog)
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._modal && el._modal.type") == "evaus" and pg.evaluate(an) is True
    pg.evaluate("() => el.shadowRoot.querySelector('[data-act=mzxevaus]').click()")
    pg.wait_for_timeout(300)
    assert pg.evaluate(an) is False and pg.evaluate("() => !!el.shadowRoot.querySelector('#toast [data-act=mdtog][data-k=ev]')")
    pg.evaluate("() => el.shadowRoot.querySelector('#toast [data-act=mdtog]').click()")
    pg.wait_for_timeout(200)
    assert pg.evaluate(an) is True


def test_version_seite_und_zurueck(seite):
    pg = seite()
    _auf(pg, "gs")
    pg.evaluate("() => el.shadowRoot.querySelector('#stpage [data-act=mzxver]').click()")
    pg.wait_for_timeout(200)
    assert "Modul 4" in pg.evaluate("() => el.shadowRoot.getElementById('modal').innerText")
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.syn li').length") > 0


@pytest.mark.parametrize("mid,titel", [("rb", "rbset"), ("bt", "btset")])
def test_rolllaeden_und_batterie_stehen_in_der_seite(seite, mid, titel):
    pg = seite()
    _auf(pg, mid)
    r = pg.evaluate("() => { const o = el.shadowRoot.querySelector('#stpage .msort'), b = o && o.firstElementChild; return [!!b, b && b.seite, b && b.titel, el.shadowRoot.querySelectorAll('#stpage [data-act=mdtog]').length]; }")
    assert r == [True, True, "", 1]


def test_modulblatt_aus_dem_modul_bleibt_ein_blatt(seite):
    pg = seite()
    pg.evaluate("() => { el._stOpen = false; el._render(); el._modal = { type: 'gsset' }; el._renderModal(); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('.sheet'); return !!s && !s.classList.contains('ms') && !el.shadowRoot.getElementById('stpage'); }")


def _speicher(pg):
    pg.evaluate("() => { const E = el._enState(); E.bmode = 'two'; E.ent = { ...E.ent, pv: 'sensor.pv', grid: 'sensor.netz', bchg: 'sensor.a', bdis: 'sensor.b' }; E.batn = 'Zendure'; E.bcap = 5.76; }")


@pytest.mark.parametrize("g", ["iphone", "ipad"])
def test_name_und_groesse_des_akkus_sind_zwei_beschriftete_felder(seite, g):
    pg = seite(g)
    _speicher(pg)
    _auf(pg, "en")
    r = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#stpage .enn label')].map((l) => [l.firstElementChild.textContent, l.querySelector('input').value, l.querySelector('input').getBoundingClientRect().height >= 44])")
    assert r == [["Name", "Zendure", True], ["Nutzbare Kapazität", "5,76", True]]
    assert _breit(pg) == []


def test_fehlende_akkugroesse_fuehrt_vom_plan_zum_feld(seite):
    pg = seite("ipad")
    _speicher(pg)
    pg.evaluate("() => { el._stOpen = false; el._render(); const b = document.createElement('button'); b.dataset.act = 'n2pnhs'; b.id = 'probe'; el.shadowRoot.getElementById('main').append(b); b.click(); }")
    pg.wait_for_timeout(900)
    assert pg.evaluate("() => [el._modal && el._modal.type, el.shadowRoot.activeElement && el.shadowRoot.activeElement.dataset.f]") == ["enset", "enbatc"]
    pg.evaluate("() => { el._modal = null; el._renderModal(); el._stOpen = true; el._stA = 'hs'; el._stS = 'en'; el._render(); }")
    pg.wait_for_timeout(300)
    assert "5,76 kWh" in pg.evaluate("() => el.shadowRoot.querySelector('#main').innerText.replace(/\\u00a0/g, ' ')")


def test_einzelnes_geraet_ist_kein_hausverbrauch(seite):
    pg = seite()
    r = pg.evaluate("""() => { const h = el._hass; el._hass = { ...h, states: { ...h.states, 'sensor.shelly_pool': { entity_id: 'sensor.shelly_pool', state: '5', attributes: { friendly_name: 'shellyplugmg3 Poolpumpe Verbrauch Tag', unit_of_measurement: 'W', device_class: 'power' } }, 'sensor.hv': { entity_id: 'sensor.hv', state: '400', attributes: { friendly_name: 'Hausverbrauch Fronius Zendure', unit_of_measurement: 'W', device_class: 'power' } } } };
      const v = el._n2SvListe('enent|data-k="house"', ['sensor.shelly_pool', 'sensor.hv'], ''); return [v.sc[0].e, v.stufe]; }""")
    assert r == ["sensor.hv", "sicher"]
