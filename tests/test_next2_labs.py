"""Labs-Seite: Experimente, Module und Dienste in Erprobung, frühere Labs. Listen müssen zu Modulen und Store passen."""
import pathlib
import sys

import pytest

pytest.importorskip("playwright")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture(params=["ipad", "iphone"])
def pg(browser, request):
    ctx, pg, fehler = U.neue_seite(browser, request.param)
    pg.evaluate("() => { swMethodenSync(); el._act('labopen', { dataset: {} }); }")
    pg.wait_for_timeout(300)
    yield pg
    assert not [f for f in fehler if "ERR_" not in str(f)], fehler
    ctx.close()


def klick(pg, akt, k):
    pg.evaluate("([a, k]) => el.shadowRoot.querySelector(`[data-act=${a}][data-k=\"${k}\"]`).click()", [akt, k])
    pg.wait_for_timeout(250)


def text(pg):
    return pg.evaluate("() => el.shadowRoot.getElementById('main').innerText")


def test_jede_karte_hat_ein_bild_und_nichts_laeuft_ueber(pg):
    r = pg.evaluate("""() => { const m = el.shadowRoot.getElementById('main'), k = [...m.querySelectorAll('.stoc')];
      return { n: k.length, ohne: k.filter((x) => !x.querySelector('.stomb svg')).length, breit: document.documentElement.scrollWidth <= innerWidth, verschachtelt: m.querySelectorAll('button button').length }; }""")
    assert r["n"] > 20 and r["ohne"] == 0 and r["breit"] and r["verschachtelt"] == 0
    t = text(pg)
    assert "undefined" not in t and "NaN" not in t
    # Jede Kennung hat eine eigene Szene, sonst fiele sie auf das Bild der Tags zurück
    assert pg.evaluate("""() => { const L = ['ae', 'st', 'ga', 'kn', 'ki', ...[...MODS, MOD_MK].filter((m) => modSt(m) !== 'stabil').map((m) => 'm_' + m.id), ...LAB_FERTIG.map((f) => 'f_' + f[0])], tg = el._labTitel({ k: 'f_tg' });
      return L.filter((k) => k !== 'f_tg' && el._labTitel({ k }) === tg); }""") == []


def test_listen_passen_zu_modulen_und_store(pg):
    r = pg.evaluate("""() => ({ m: el._labModule().map((m) => m.id), soll: [...MODS, ...(el._mdState().on.mk ? [MOD_MK] : [])].filter((m) => modSt(m) !== 'stabil').map((m) => m.id), d: el._labDienste().map((x) => x.id), ds: el._stoCat().filter((x) => /Beta/.test(x.src)).map((x) => x.id),
      cat: el._labCat().map((x) => x.id), fertig: LAB_FERTIG.map((f) => f[0]), ziele: LAB_FERTIG.map((f) => f[3]).filter((z) => z !== 'tags' && !MODS.some((m) => m.id === z)), gone: LAB_GONE })""")
    assert r["m"] == r["soll"] and r["d"] == r["ds"] and r["d"]
    assert "ef" not in r["cat"] and not set(r["cat"]) & set(r["fertig"])
    assert r["ziele"] == [] and set(r["gone"]) <= set(r["fertig"])


def test_schalter_filter_und_infoseiten(pg):
    pg.evaluate("() => { el._saveLayout = () => {}; }")
    klick(pg, "labtog", "ae")
    assert pg.evaluate("() => el._labOn('ae')")
    klick(pg, "labc", "on")
    assert "Autarkie-Prognose" in text(pg) and "Spartipp der Woche" not in text(pg)
    klick(pg, "labc", "fe")
    assert "Smart Vorheizen" in text(pg) and "Autarkie-Prognose" not in text(pg)
    klick(pg, "labc", "all")
    for akt, k, wort in (("labdet", "st", "Was du bekommst"), ("labmod", "rb", "Was das heißt"), ("labmod", "lu", "Es schaltet nichts")):
        klick(pg, akt, k)
        t = pg.evaluate("() => el.shadowRoot.querySelector('.sheet').innerText")
        assert wort in t and "undefined" not in t
        pg.evaluate("() => { el._modal = null; el._renderModal(); }")


@pytest.mark.parametrize("k", ["fh", "wx", "kn", "tags"])
def test_wege_fuehren_aus_den_labs_heraus(pg, k):
    klick(pg, "labziel", k)
    assert not pg.evaluate("() => el._labOpen"), k
    t = text(pg) + pg.evaluate("() => (el.shadowRoot.querySelector('.sheet') || {}).innerText || ''")
    assert {"kn": "Berechnung", "tags": "Tag", "fh": "Heizung", "wx": "Wetter"}[k] in t, t[:600]


def test_modul_umschalten_bleibt_auf_der_labs_seite(pg):
    pg.evaluate("() => { el._saveLayout = () => {}; }")
    vor = pg.evaluate("() => el._stIsOn(MODS.find((m) => m.id === 'li'))")
    klick(pg, "mdtog", "li")
    assert pg.evaluate("() => el._labOpen") and pg.evaluate("() => el._stIsOn(MODS.find((m) => m.id === 'li'))") != vor


def test_neuzeichnen_haelt_das_regal_fest(pg):
    pg.evaluate("() => { const r = el.shadowRoot.querySelector('[data-reihe=lab_mo]'); r.scrollLeft = 200; }")
    vor = pg.evaluate("() => { const r = el.shadowRoot.querySelector('[data-reihe=lab_mo]'); r.dataset.probe = '1'; return r.scrollLeft; }")
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el.shadowRoot.querySelector('[data-reihe=lab_mo]').scrollLeft") == vor
