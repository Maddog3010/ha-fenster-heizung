"""next2 N13a – Optik „Glas“: Zimmer im Hintergrund, Karten, Symbole, 3D-Haus, Sponsor-Farbtöne, Durchsicht je Gerät, Kontrast."""
from __future__ import annotations

import pathlib
import re
import sys
import xml.dom.minidom

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
import kontrast as KO  # noqa: E402
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

FE = ROOT / "custom_components" / "fenster_heizung" / "frontend"
SEITEN = ["st", "fh", "ww", "en", "gs", "ev", "wx", "sf", "dt", "sp", "ef", "abrechnung", "ga", "wa", "li", "sr"]
EINST = ["", "hs", "pf", "md", "lk", "ex", "sy"]
# Schrift neben oder über farbigen Balken, die das Messwerkzeug dem falschen Untergrund zuordnet, und ausgeblendet Erledigtes
AUSNAHMEN = ("Ziel 80 %", "Windböen", "Einspeisung", "Netz 2,4", "Sonne 9,8", "Haus 4,3", "Wärmepumpe 3,2", "E-Auto", "ruht", "erledigt", "Zwei Fenster")


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def _bild(route):
    f = FE / route.request.url.split("fenster_heizung_static/")[1].split("?")[0]
    route.fulfill(path=str(f)) if f.exists() else route.fulfill(status=404, body="")


@pytest.fixture()
def seite(browser):
    offen = []

    def neu(g="imac", hell=False, init=""):
        ctx, pg, fehler = U.neue_seite(browser, g, init=init)
        pg.route("**/fenster_heizung_static/img/**", _bild)
        M.einrichten(pg)
        pg.evaluate("(h) => { const o = window.__mkHass; window.__mkHass = (s) => ({ ...o(s), themes: { darkMode: !h } }); el._glasHell = null; el.hass = window.__mkHass(window.__states); el._render(); }", hell)
        pg.wait_for_timeout(700)
        offen.append(ctx)
        return pg
    yield neu
    for ctx in offen:
        ctx.close()


def test_bilder_sind_klein_und_vollstaendig():
    b = {f.name: f.stat().st_size for f in (FE / "img" / "glas").glob("*.webp")}
    assert set(b) == {"tag.webp", "nacht.webp", "haus-tag.webp", "haus-nacht.webp", "haus-tag-ohne.webp", "haus-nacht-ohne.webp"}
    assert sum(b.values()) < 220_000


def test_alle_symbole_in_allen_zustaenden(seite):
    pg = seite()
    r = pg.evaluate("""() => { swMethodenSync(); el._gx('house'); const o = {}; for (const k of Object.keys(el._gxLib().L)) o[k] = [el._gx(k, 32), el._gx(k, 32, { on: false }), el._gx(k, 32, { alarm: true }), el._gx(k, 16, { on: true, lvl: 30, t: '20°' })]; return o; }""")
    assert len(r) >= 107
    for k, L in r.items():
        for s in L:
            xml.dom.minidom.parseString(s.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
            assert "@" not in s and "undefined" not in s, k
            ids = set(re.findall(r'id="([^"]+)"', s))
            assert set(re.findall(r"url\(#([^)]+)\)", s)) <= ids, k
        assert L[0] != L[1] or k.startswith(("house", "flat", "bungalow")), k
    assert "feGaussianBlur" in r["car"][0] and "feGaussianBlur" not in r["car"][3]      # winzig: ohne Weichzeichner


def test_akku_zahl_nur_wenn_bekannt(seite):
    pg = seite()
    z = lambda o: re.findall(r">(\d+)</text>", pg.evaluate("(o) => el._gx('battery', 40, o)", o))  # noqa: E731
    assert z({"lvl": 45, "z": True}) == ["45"] and z({"lvl": 85, "on": True}) == [] and z({"lvl": None, "z": True}) == []


@pytest.mark.parametrize("hell", [True, False])
def test_zimmer_und_haus_folgen_dem_thema(seite, hell):
    pg = seite(hell=hell)
    i = pg.evaluate("() => el.shadowRoot.querySelector('.glasgrund i').style.backgroundImage")
    assert ("tag.webp" if hell else "nacht.webp") in i and pg.evaluate("() => el.getAttribute('glas')") == "klar"
    assert ("haus-tag" if hell else "haus-nacht") in pg.evaluate("() => el.shadowRoot.querySelector('.n2hero .sz').style.backgroundImage")
    # Wechsel des Themas im Betrieb
    pg.evaluate("(h) => { const o = window.__mkHass(window.__states); el.hass = { ...o, themes: { darkMode: h } }; }", hell)
    pg.wait_for_timeout(500)
    assert ("nacht.webp" if hell else "tag.webp") in pg.evaluate("() => el.shadowRoot.querySelector('.glasgrund i').style.backgroundImage")


def test_haus_ohne_solaranlage(seite):
    pg = seite()
    assert pg.evaluate("() => { el._enState = () => ({ ent: { pv: 'sensor.pv' } }); return el._glasHaus(); }").count("-ohne") == 0
    assert "-ohne" in pg.evaluate("() => { el._enState = () => ({ ent: { pv: '' } }); el._enNow = () => ({ pv: 0 }); return el._glasHaus(); }")
    assert "-ohne" not in pg.evaluate("() => { el._enNow = () => ({ pv: 3200 }); return el._glasHaus(); }")      # Werte da, Quelle über das Energie-Dashboard


def test_durchsicht_automatisch_klar_dicht(seite):
    pg = seite(init="Object.defineProperty(navigator, 'deviceMemory', { value: 2 })")
    f = "() => { const s = getComputedStyle(el.shadowRoot.querySelector('.card')); return [el.getAttribute('glas'), s.backdropFilter]; }"
    assert pg.evaluate(f) == ["dicht", "none"]
    pg.evaluate("() => el._glasSetze('klar')")
    pg.wait_for_timeout(300)
    assert pg.evaluate(f)[1].startswith("blur") and pg.evaluate("() => el.getAttribute('glas')") == "klar"
    pg.evaluate("() => { el._stOpen = true; el._stA = 'lk'; el._render(); }")
    b = pg.locator("[data-act=n2glas]")
    assert b.all_inner_texts() == ["Automatisch", "Klar", "Dicht"] and b.nth(1).get_attribute("aria-pressed") == "true"
    b.nth(2).click()
    assert pg.evaluate("() => el.getAttribute('glas')") == "dicht"
    assert "feGaussianBlur" not in pg.evaluate("() => el._gx('car', 40)")


def test_ruckelndes_geraet_stellt_sich_um(seite):
    pg = seite()
    assert pg.evaluate("() => el.getAttribute('glas')") == "klar"
    pg.evaluate("""() => { let t = 0; window.requestAnimationFrame = (f) => { t += 80; setTimeout(() => f(t), 0); return 1; }; window.dispatchEvent(new Event('scroll')); }""")
    pg.wait_for_timeout(900)
    assert pg.evaluate("() => el.getAttribute('glas')") == "dicht"


@pytest.mark.parametrize("ton", ["meer", "abend", "polar", "glut"])
def test_sponsor_farbton_toent_das_zimmer(seite, ton):
    pg = seite(hell=True)
    f = "() => getComputedStyle(el.shadowRoot.querySelector('.glasgrund'), '::after').backgroundColor"
    vorher = pg.evaluate(f)
    pg.evaluate("(t) => el.classList.add('spg-' + t)", ton)
    assert pg.evaluate(f) != vorher


@pytest.mark.parametrize("hell", [True, False])
def test_schrift_ist_ueberall_lesbar(seite, hell):
    pg = seite(hell=hell)
    schlecht = []

    def miss(wo):
        pg.wait_for_timeout(250)
        schlecht.extend(f"{wo}: {r['k']} {r['t']} {r['x']}" for r in KO.messen(pg, hell, 4.0) if not r["t"].startswith(AUSNAHMEN) and "lgpk" not in r["x"])
    for m in SEITEN:
        U.zeige(pg, m)
        miss(m)
    for a in EINST:
        pg.evaluate("(k) => { el._stOpen = true; el._stA = k; el._render(); }", a)
        miss("st=" + a)
    for a in ("igopen", "labopen", "spnopen"):
        pg.evaluate("(k) => { el._stOpen = false; el._act(k, document.createElement('button')); }", a)
        miss(a)
    assert not schlecht, "\n".join(schlecht)


@pytest.mark.parametrize("g", ["ipad", "iphone"])
def test_kein_ueberlauf(seite, g):
    pg = seite(g)
    for m in SEITEN:
        U.zeige(pg, m)
        assert pg.evaluate("() => document.scrollingElement.scrollWidth - innerWidth") <= 0, m


def test_karten_mit_festen_teilen_ohne_weichzeichner(seite):
    """backdrop-filter würde position:fixed an die Karte binden (Garten bearbeiten am Handy)."""
    pg = seite()
    r = pg.evaluate("""() => { const c = document.createElement('div'); c.className = 'card'; c.innerHTML = '<div class="gaside" data-edit="1"></div>'; el.shadowRoot.append(c); const f = getComputedStyle(c).backdropFilter; c.remove(); return f; }""")
    assert r == "none"


def test_verlaufskurve_in_den_kennzahlen_hat_farbe(seite):
    """2027.1.1n3: ohne --zc war die Fläche unter der Kurve schwarz."""
    pg = seite()
    f = pg.evaluate("""() => { const k = el.shadowRoot.querySelector('.n2kz sw-kennzahl[art=sonne]'); k.insertAdjacentHTML('beforeend', '<span slot="verlauf">' + el._hzSpark([1, 3, 2, 5], 120, 30) + '</span>');
      const s = k.querySelector('.hzksp'); return [getComputedStyle(s.querySelector('.a')).fill, getComputedStyle(s.querySelector('.l')).stroke]; }""")
    assert f[0] not in ("rgb(0, 0, 0)", "none") and f[1] not in ("rgb(0, 0, 0)", "none")
