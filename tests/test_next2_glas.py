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
SEITEN = ["st", "fh", "ww", "en", "gs", "ev", "wx", "sf", "dt", "sp", "ef", "abrechnung", "ga", "wa", "li", "saugroboter"]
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
    b = {f.name: f.stat().st_size for f in (FE / "img" / "glas").glob("*.webp") if not f.name.startswith("w-")}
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


# ---------------------------------------------------------------- Haus nach Wetter und Logo (N13a+)
ARTEN = ["wolken", "regen", "gewitter", "schnee", "wind", "nebel"]
WETTER = """([zustand, attr, temp]) => { for (const k of Object.keys(window.__states)) if (k.startsWith('weather.')) window.__states[k] = { ...window.__states[k], state: zustand, attributes: { ...window.__states[k].attributes, wind_gust_speed: 0, ...attr } };
  const wo = el.constructor.prototype._wxs; el._wxs = function () { const r = wo.call(this); return { ...r, state: { ...(r.state || {}), warn: window.__warn || {}, officials: window.__amt || [] } }; }; const o = el.constructor.prototype._out; el._out = function () { const r = o.call(this); return { ...r, t: temp }; };
  el.hass = window.__mkHass(window.__states); return el._glasWetter(); }"""


def test_jedes_wetter_hat_alle_vier_bilder():
    d = FE / "img" / "glas"
    for a in ARTEN:
        for z in ("tag", "nacht"):
            for o in ("", "-ohne"):
                f = d / f"w-{a}-{z}{o}.webp"
                assert f.exists() and f.stat().st_size < 60_000, f.name


@pytest.mark.parametrize("zustand,attr,temp,art", [
    ("sunny", {}, 12, "klar"), ("partlycloudy", {}, 12, "klar"), ("cloudy", {}, 12, "wolken"), ("fog", {}, 5, "nebel"), ("pouring", {}, 9, "regen"), ("hail", {}, 9, "regen"),
    ("lightning-rainy", {}, 15, "gewitter"), ("snowy-rainy", {}, 1, "schnee"), ("windy", {}, 12, "wind"), ("gibt-es-nicht", {}, 12, "wolken"),
    ("cloudy", {"wind_gust_speed": 62}, 12, "wind"), ("cloudy", {"wind_gust_speed": 15, "wind_speed_unit": "m/s"}, 12, "wind"), ("rainy", {"wind_gust_speed": 62}, 12, "regen")])
def test_wetterart(seite, zustand, attr, temp, art):
    pg = seite(hell=True)
    assert pg.evaluate(WETTER, [zustand, attr, temp]) == art


def test_warnung_geht_vor_und_schnee_bleibt_liegen(seite):
    pg = seite()
    pg.evaluate("() => { window.__warn = { thunder: { a: true } }; }")
    assert pg.evaluate(WETTER, ["rainy", {}, 12]) == "gewitter"
    pg.evaluate("() => { window.__warn = {}; window.__amt = [{ titel: 'ORKANBÖEN', stufe: 3 }, { titel: 'GEWITTER', stufe: 1, kommt: true }]; }")
    assert pg.evaluate("() => el._glasWetter()") == "regen"      # Sturm überdeckt Regen nicht, angekündigtes Gewitter zählt noch nicht
    assert pg.evaluate(WETTER, ["cloudy", {}, 12]) == "wind"
    pg.evaluate("() => { window.__amt = []; localStorage.removeItem('sw_schnee'); }")
    assert pg.evaluate(WETTER, ["cloudy", {}, 0]) == "wolken"
    assert pg.evaluate(WETTER, ["snowy", {}, 0]) == "schnee"
    assert pg.evaluate("() => { for (const k of Object.keys(window.__states)) if (k.startsWith('weather.')) window.__states[k].state = 'cloudy'; el.hass = window.__mkHass(window.__states); return el._glasWetter(); }") == "liegt"
    assert "w-schnee-nacht" in pg.evaluate("() => el._glasHaus()") and pg.evaluate("() => el._glasFall()") == ""
    pg.evaluate("() => localStorage.setItem('sw_schnee', String(Date.now() - 7 * 36e5))")
    assert pg.evaluate("() => el._glasWetter()") == "wolken"


@pytest.mark.parametrize("zustand,kl", [("rainy", "regen"), ("lightning", "schwer"), ("snowy", "schnee"), ("windy", "blatt")])
def test_bewegung_nur_wenn_lebendig(seite, zustand, kl):
    pg = seite(hell=True)
    pg.emulate_media(reduced_motion="no-preference")
    pg.evaluate(WETTER, [zustand, {}, 0])
    pg.evaluate("() => el._render()")
    f = "(k) => getComputedStyle(el.shadowRoot.querySelector('.n2hero .gwx.' + k)).animationName"
    pg.evaluate("() => el._n2RuheSetze('lebendig')")
    assert pg.evaluate(f, kl).startswith("gw")
    pg.evaluate("() => el._n2RuheSetze('ruhig')")
    assert pg.evaluate(f, kl) == "none"
    if kl == "schwer":
        assert float(pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('.n2hero .gwblitz')).opacity")) > .9
    pg.evaluate("() => { el._n2RuheSetze('lebendig'); el._glasSetze('dicht'); }")
    assert pg.evaluate(f, kl) == "none"


def test_vor_der_tuer_auf_der_wetterseite(seite):
    pg = seite(hell=True)
    pg.evaluate(WETTER, ["rainy", {}, 7.5])
    U.zeige(pg, "wx")
    k = pg.locator("sw-karte[titel='Vor der Tür']")
    assert "7,5 °C" in k.inner_text() and "Regen" in k.inner_text() and "w-regen-tag" in k.locator(".gwbild").get_attribute("style")


def test_wetter_in_der_darstellung_aus(seite):
    pg = seite(hell=True)
    pg.evaluate(WETTER, ["rainy", {}, 7])
    assert pg.evaluate("() => { el._hsCfg = () => ({ on: true, wx: false }); return el._glasWetter(); }") == "klar"


def test_neues_logo_ueberall():
    from PIL import Image
    B = ROOT / "custom_components" / "fenster_heizung" / "brand"
    for f in [FE / "icon.png", *(B / n for n in ("icon.png", "icon@2x.png", "dark_icon.png", "dark_icon@2x.png", "logo.png", "logo@2x.png", "dark_logo.png", "dark_logo@2x.png"))]:
        im = Image.open(f).convert("RGBA")
        r, g, b, a = im.getpixel((int(im.height * .8), int(im.height * .2)))
        assert g > 120 and b > 110 and r < 90 and a == 255, f"{f.name}: noch die alte dunkle Kachel"


def test_symbole_unter_verbunden_mit_gibt_es():
    """Ein falscher Name zeichnet einen leeren Kasten (N13b: „energy“ und „drop“ gab es nicht)."""
    P = ROOT / "frontend-src" / "parts"
    da = set(re.findall(r"\b(\w+): \{ n: \"", (P / "05d-grafik.js").read_text(encoding="utf-8")))
    assert len(da) >= 80
    for f in sorted(P.glob("12c*.js")):
        for liste in re.findall(r"_n2Verbunden\((\[\[.*?\]\])\)", f.read_text(encoding="utf-8")):
            for _m, s in re.findall(r'\["(\w+)", "(\w+)"', liste):
                assert s in da, (f.name, s)
