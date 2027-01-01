"""next2 N4.14: Licht & Lampen (Addon) in der Schablone."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ADDON = (pathlib.Path(__file__).resolve().parents[1] / "frontend-src" / "module" / "licht.js").read_text(encoding="utf-8")

MOCK = """async (src) => {
  const S = Object.assign({}, window.__states);
  const L = (id, st, br) => { S[id] = { entity_id: id, state: st, attributes: { friendly_name: id.split('.')[1].replace(/_/g, ' '), supported_color_modes: ['brightness'], brightness: br }, last_changed: new Date(Date.now() - 3600e3).toISOString(), last_updated: new Date().toISOString() }; };
  L('light.wohnzimmer_decke', 'on', 180); L('light.wohnzimmer_steh', 'on', 90); L('light.kueche', 'off', 0); L('light.bad', 'on', 255); L('light.flur', 'off', 0);
  window.__states = S; el.hass = window.__mkHass(S);
  el._fmD = { d: [{ id: 'licht', mid: 'li', status: 'on', err: '', hinweis: '', summary: {} }] };
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  const mod = await import(url);
  const def = mod.default(el._fmApi());
  if (typeof def.mixin === 'function') { const P = Object.getPrototypeOf(el); Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== 'constructor').forEach((n) => { P[n] = def.mixin.prototype[n]; }); }
  el._fmDefs = { licht: def };
  el._liX = { d: { on: {}, today: { 'light.wohnzimmer_decke': 7200, 'light.bad': 1800 }, week: [], groups: {}, prefs: {}, areas: [], floors: {}, lamps: [], mode: '', ignored: [], errs: {} }, ts: Date.now() + 1e10, busy: false, err: '' };
  try { el._mdState().on.licht = true; el._mdState().on.li = true; } catch (_) {}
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


def _seite(browser, groesse="imac"):
    ctx, pg, fehler = U.neue_seite(browser, groesse)
    pg.evaluate(MOCK, ADDON)
    U.zeige(pg, "li")
    pg.wait_for_timeout(600)
    pg.evaluate("() => el._render()")
    pg.wait_for_timeout(500)
    return ctx, pg, fehler


def test_seite_in_der_schablone(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2li')")
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => x.titel)")[:3] == ["Lampen an", "Licht heute", "Am längsten an"]
    assert pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-umschalter[data-n2act=lixtab]').getAttribute('optionen')).map((x) => x.text)") == ["Räume", "Szenen", "Automatik"]
    assert not [f for f in fehler if "dwd.de" not in f]
    ctx.close()


def test_ansicht_umschalten_bleibt_in_der_huelle(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => el._lixAct('lixtab', { dataset: { k: 'auto' } })"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [!!el.shadowRoot.querySelector('sw-modulseite.n2li .li18'), el.shadowRoot.querySelectorAll('.lika').length]") == [True, 0]
    assert not fehler, fehler
    ctx.close()


# Räume ordnen und jeden Dienstaufruf mitschreiben
RAEUME = """() => { const S = window.__states, E = {}; for (const e in S) if (e.startsWith('light.')) E[e] = { entity_id: e, area_id: e.split('.')[1].split('_')[0] };
  S['light.wohnzimmer_steh'].attributes = { ...S['light.wohnzimmer_steh'].attributes, supported_color_modes: ['color_temp', 'rgb'], color_mode: 'color_temp', color_temp_kelvin: 2400, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 };
  const h = window.__mkHass(S); h.entities = E; h.areas = Object.fromEntries([['wohnzimmer', 'Wohnzimmer'], ['kueche', 'Küche'], ['bad', 'Bad'], ['flur', 'Flur']].map(([k, n]) => [k, { area_id: k, name: n }])); el.hass = h;
  window.__licht = []; el._liSwitch = (ids, on, x) => { window.__licht.push([ids, on, x || null]); return Promise.resolve(); }; el._liCall = (d, s, x) => { window.__licht.push([s, x]); return Promise.resolve(); }; el._render(); }"""


@pytest.mark.parametrize("groesse", ["iphone", "ipad", "imac"])
def test_raeume_mit_bild_regler_und_blatt(browser, groesse):
    ctx, pg, fehler = _seite(browser, groesse)
    pg.evaluate(RAEUME); pg.wait_for_timeout(300)
    b = pg.evaluate("() => Object.fromEntries([...el.shadowRoot.querySelectorAll('.lika')].map((x) => [x.querySelector('.n b').textContent, [x.querySelector('.libi .a').style.backgroundImage, Number(x.querySelector('.libi .b').style.opacity)]]))")
    assert set(b) == {"Bad", "Flur", "Küche", "Wohnzimmer"} and "raum/kueche.webp" in b["Küche"][0]
    assert b["Küche"][1] == 0 < b["Wohnzimmer"][1] < b["Bad"][1] <= 1   # Bild so hell wie das Licht
    assert pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
    # Regler bei ausgeschaltetem Licht schaltet ein, sonst nur die Lampen, die an sind
    pg.evaluate("() => { el._lixChange({ dataset: { f: 'lixbr', k: 'kueche' }, value: '40' }); el.shadowRoot.querySelector('.libi[data-k=wohnzimmer]').click(); }"); pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__licht") == [[["light.kueche"], True, {"brightness_pct": 40}]]
    assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('#modal .sheet.lirb'); return [s.querySelectorAll('.lila').length, s.scrollWidth - s.clientWidth <= 1, !!s.querySelector('[data-f=lixrkel]')]; }") == [2, True, True]
    pg.evaluate("() => { window.__licht = []; el._lixChange({ dataset: { f: 'lixrkel', k: 'wohnzimmer' }, value: '3000' }); el._lixChange({ dataset: { f: 'lixlbr', k: 'light.wohnzimmer_steh' }, value: '70' }); el.shadowRoot.querySelector('#modal .lixc[title=Blau]').click(); }")
    assert pg.evaluate("() => window.__licht") == [["turn_on", {"entity_id": ["light.wohnzimmer_steh"], "color_temp_kelvin": 3000}], [["light.wohnzimmer_steh"], True, {"brightness_pct": 70}],
                                                   ["turn_on", {"entity_id": ["light.wohnzimmer_steh"], "rgb_color": [96, 165, 250]}]]   # nur Lampen, die es können
    assert not fehler, fehler
    ctx.close()


def test_einstellungen_an_einem_ort(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    pg.evaluate("() => el._lixAct('lixopen', { dataset: {} })")
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#modal .lize')].map((x) => x.querySelector('b').textContent)") == ["Lampen", "Räume", "Knöpfe auf der Seite", "Nachtzeit", "Vergessenes Licht", "Automatik pausieren"]
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#modal .lize em')].every((x) => x.getBoundingClientRect().right <= x.closest('.lili').getBoundingClientRect().right)")
    for k in ("lampen", "raeume", "knoepfe", "nacht", "lang"):
        pg.evaluate("(k) => el._lixAct('lixsets', { dataset: { k } })", k); pg.wait_for_timeout(80)
        assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('#modal .sheet'); return !!s.querySelector('.libz button') && s.scrollWidth - s.clientWidth <= 1; }"), k
    assert "wie bisher" not in pg.evaluate("() => el.shadowRoot.querySelector('#modal').textContent").lower()
    assert not fehler, fehler
    ctx.close()


def test_handy_ohne_ueberlauf(browser):
    ctx, pg, _ = _seite(browser, "iphone")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-modulseite.n2li') && document.documentElement.scrollWidth <= window.innerWidth + 1")
    ctx.close()


REGELN = """() => { const d = el._liX.d; d.nacht = ['22:00', '06:30']; d.ruhe = ['22:00', '06:30']; d.prefs = { ...d.prefs, nacht: { von: '', bis: '' }, an: [] };
  d.rules = [{ id: 'a', t: 'motion', on: true, n: '', room: 'flur', lamps: ['light.flur'], sensors: ['binary_sensor.flur'], cond: 'dark', lux: '', lux_max: 30, off_min: 5, bri: 0, night_bri: 10 }];
  d.rinfo = { a: { lamps: ['light.flur'], mine: [], hand: ['light.flur'], warn: '' } }; d.rlog = [];
  el._hass.services = { ...(el._hass.services || {}), notify: { mobile_app_iphone_test: {}, persistent_notification: {} } }; el._render(); }"""


@pytest.mark.parametrize("groesse", ["iphone", "imac"])
def test_raumkarten_nicht_zerdrueckt(browser, groesse):
    """Raumkarte und Regelzeile hatten denselben Stilnamen, die Karten wurden zur schmalen Zeile."""
    ctx, pg, fehler = _seite(browser, groesse)
    k = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.lika')].map((x) => { const r = x.getBoundingClientRect(); return [getComputedStyle(x).display, x.getBoundingClientRect().height, Math.max(...[...x.children].filter((c) => !c.classList.contains('glow')).map((c) => c.getBoundingClientRect().right - r.right)), r.width]; })")   # der Lichtschein ragt mit Absicht hinaus
    assert k and all(d == "block" and p > 180 and u <= 1 and b > 200 for d, p, u, b in k), k
    pg.evaluate(REGELN); pg.evaluate("() => { el._liTab = 'auto'; el._render(); }"); pg.wait_for_timeout(300)
    z = pg.evaluate("() => { const x = el.shadowRoot.querySelector('.lirz'); return [getComputedStyle(x).display, x.textContent]; }")
    assert z[0] == "flex" and "Von Hand oder per Szene aus, bis der Raum leer ist" in z[1]
    assert not fehler, fehler
    ctx.close()


def test_nachtzeit_und_handy_einstellen(browser):
    ctx, pg, fehler = _seite(browser, "iphone")
    pg.evaluate(REGELN)
    pg.evaluate("() => { window.__rufe = []; el._modal = { type: 'lixredit', feld: 'night_bri', draft: JSON.parse(JSON.stringify(el._liX.d.rules[0])) }; el._renderModal(); }")
    assert "Nachts, 22:00–06:30 Uhr" in pg.evaluate("() => el.shadowRoot.querySelector('.sheet').textContent")
    pg.evaluate("() => { el._modal = { type: 'lixset', seite: 'nacht' }; el._renderModal(); }")
    t = lambda: pg.evaluate("() => el.shadowRoot.querySelector('.sheet').textContent")  # noqa: E731
    assert "22:00–06:30 Uhr" in t() and "Wie Ruhezeit" in t()
    klick = lambda a, k: pg.evaluate("([a, k]) => { const b = [...el.shadowRoot.querySelectorAll(`[data-act='${a}']`)].find((x) => x.dataset.k === k || x.dataset.k.includes(k)); b.click(); }", [a, k])  # noqa: E731
    pg.evaluate("() => el._lixAct('lixsets', { dataset: { k: 'lang' } })"); assert "persistent" not in t()
    klick("lixan", "iphone"); pg.wait_for_timeout(150)
    assert pg.evaluate("() => el._liPrefs().an") == ["notify.mobile_app_iphone_test"]
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.sheet .seg')].every((x) => x.scrollWidth - x.clientWidth <= 1)")   # „4 Std.“ war abgeschnitten
    pg.evaluate("() => el._lixAct('lixsets', { dataset: { k: 'nacht' } })")
    klick("lixnacht", "eigen"); pg.wait_for_timeout(150)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.sheet .tin').length") == 2
    pg.evaluate("() => el._lixChange({ dataset: { f: 'lixnz', k: 'von' }, value: '23:15' })")
    assert pg.evaluate("() => el._liPrefs().nacht") == {"von": "23:15", "bis": "06:30"}
    assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('.sheet'); return s.scrollWidth - s.clientWidth; }") <= 1
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.sheet .seg')].every((x) => x.scrollWidth - x.clientWidth <= 1)")   # „4 Std.“ war abgeschnitten
    assert not fehler, fehler
    ctx.close()


def test_abendlicht_und_immer_an_sind_kein_hinweis(browser):
    ctx, pg, _ = _seite(browser)
    pg.evaluate("""() => { const alt = Date.now() / 1000 - 5 * 3600, d = el._liX.d; d.on = { 'light.wohnzimmer_decke': alt, 'light.wohnzimmer_steh': alt, 'light.bad': alt };
      d.rules = [{ id: 's', t: 'sun', on: true, lamps: ['light.bad'] }]; d.rinfo = { s: { mine: ['light.bad'] } }; d.lamps = [{ e: 'light.wohnzimmer_steh', alloff: false }]; }""")
    assert pg.evaluate("() => el._liLong().flatMap((x) => x.l.map((y) => y.id))") == ["light.wohnzimmer_decke"]
    ctx.close()


SZENEN = """() => { const d = el._liX.d; window.__api = []; d.szlast = { id: 'cozy', t: Date.now() / 1000, back: true };
  d.szenen = [{ id: 'night', n: 'Gute Nacht', i: 'moon', room: '', ha: 'scene.nacht', s: [], fade: 0, kn: true },
    { id: 'cozy', n: 'Gemütlich', i: 'fireplace', room: 'wohnzimmer', ha: '', s: [{ e: 'light.wohnzimmer_decke', an: true, br: 71 }, { e: 'light.wohnzimmer_steh', an: true, br: 35, kel: 2400 }], fade: 2, kn: true }];
  el._liSaveSz = (z, t) => { window.__api.push(z); d.szenen = z; el._render(); return Promise.resolve(); }; el._liSzStart = (id) => { window.__api.push(id); return Promise.resolve(); }; el._render(); }"""


@pytest.mark.parametrize("groesse", ["iphone", "ipad", "imac"])
def test_szenen_zeigen_starten_anlegen(browser, groesse):
    ctx, pg, fehler = _seite(browser, groesse)
    pg.evaluate(RAEUME); pg.evaluate(SZENEN)
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.likn button')].map((b) => b.textContent.replace('↩', ''))") == ["Zurück", "Gute Nacht", "Gemütlich", "Alles aus"]
    assert pg.evaluate("() => el.shadowRoot.querySelector('.ligr.szene b').textContent") == "Gemütlich"   # steht beim Raum als Grund
    pg.evaluate("() => el._lixAct('lixtab', { dataset: { k: 'szenen' } })"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el.shadowRoot.querySelectorAll('.ligd.sz .lika').length, el.shadowRoot.querySelector('.lisa .n b').textContent, document.documentElement.scrollWidth <= innerWidth + 1]") == [2, "Gemütlich", True]
    pg.evaluate("() => el.shadowRoot.querySelector('.ligd.sz .libi').click()")
    assert pg.evaluate("() => window.__api") == ["night"]
    # So wie jetzt speichern, dann auf einen Raum begrenzen
    pg.evaluate("() => el._lixAct('lixsneu', { dataset: { k: 'jetzt' } })")
    assert pg.evaluate("() => el._modal.draft.s.length") == 5
    pg.evaluate("() => { el._lixChange({ dataset: { f: 'lixszr' }, value: 'wohnzimmer' }); el._lixChange({ dataset: { f: 'lixszn' }, value: 'Filmabend' }); el._lixAct('lixsza', { dataset: { k: 'light.wohnzimmer_decke' } }); }")
    assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('#modal .sheet'); return [s.scrollWidth - s.clientWidth <= 1, [...s.querySelectorAll('.lisy button')].every((b) => b.querySelector('svg,img'))]; }") == [True, True]
    pg.evaluate("() => { window.__api = []; el._lixAct('lixszs', { dataset: {} }); }")
    z = pg.evaluate("() => window.__api[0].at(-1)")
    assert (z["n"], z["room"], z["fade"]) == ("Filmabend", "wohnzimmer", 2) and z["s"] == [{"e": "light.wohnzimmer_decke", "an": False, "br": 71}, {"e": "light.wohnzimmer_steh", "an": True, "br": 35, "kel": 2400}]
    assert not fehler, fehler
    ctx.close()


def test_vorlagen_passen_zu_den_lampen(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(RAEUME); pg.evaluate("() => { window.__states['light.bad'].attributes.supported_color_modes = ['onoff']; }")
    v = lambda k, r="": pg.evaluate("([k, r]) => el._liVorlage(k, r)", [k, r])  # noqa: E731
    assert {x["e"]: x for x in v("tv")["s"]}["light.wohnzimmer_steh"] == {"e": "light.wohnzimmer_steh", "an": True, "br": 15, "rgb": [70, 110, 255]}
    assert {x["e"]: x for x in v("cozy")["s"]}["light.bad"] == {"e": "light.bad", "an": False}   # kann nicht dimmen
    n = v("night"); assert n["id"] == "night" and not any(x["an"] for x in n["s"])   # alte Tags starten sie
    pg.evaluate(SZENEN); assert v("night")["id"] != "night" and v("cozy", "kueche")["kn"] is False
    assert not fehler, fehler
    ctx.close()


@pytest.mark.parametrize("groesse", ["iphone", "ipad", "imac"])
def test_regel_als_satz_bearbeiten(browser, groesse):
    ctx, pg, fehler = _seite(browser, groesse)
    pg.evaluate(RAEUME); pg.evaluate(REGELN)
    pg.evaluate("""() => { const d = el._liX.d; d.rinfo.a = { lamps: ['light.flur'], mine: ['light.flur'], hand: [], warn: '' };
      d.rules.push({ id: 's', t: 'sun', on: true, n: '', room: 'kueche', lamps: [], offset: -30, off: 'sunrise', zeit: 'weihnachten' }, { id: 'w', t: 'tone', on: true, n: '', room: '', lamps: [], tag: 4000, abend: 2700 });
      d.rlog = [{ t: new Date().toISOString(), id: 'a', rt: 'motion', n: '', txt: 'Bewegung → an: Flur' }, { t: new Date().toISOString(), id: 'a', rt: 'motion', n: '', txt: 'älter' }];
      window.__states['binary_sensor.keller'] = { entity_id: 'binary_sensor.keller', state: 'off', attributes: { device_class: 'door', friendly_name: 'Kellertür' } };
      el._liSaveRules = (x) => { window.__regeln = x; }; el._lixAct('lixtab', { dataset: { k: 'auto' } }); }"""); pg.wait_for_timeout(200)
    S = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.lirz p')].map((x) => x.textContent.replace(/\\u00a0/g, ' '))")
    assert S[1] == "30 Min. vor Sonnenuntergang geht Licht an: Küche, 1 Lampe. Aus geht es bei Sonnenaufgang. Das gilt in der Weihnachtszeit."
    assert S[2] == "Der Weißton folgt der Tageszeit: alle Lampen. Tagsüber 4.000 K, abends 2.700 K, nachts noch wärmer." and "nur im Dunkeln" in S[0]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('[data-act=lixraus]').length") == 1   # nur an der jüngsten Zeile
    assert pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
    # Neue Regel „Tür auf“: erst fehlt etwas, dann Schritt für Schritt
    kl = lambda q: (pg.evaluate("(q) => el.shadowRoot.querySelector('#modal ' + q).click()", q), pg.wait_for_timeout(60))  # noqa: E731
    pg.evaluate("() => el._lixAct('lixrnew', { dataset: {} })"); kl("[data-act=lixrtype][data-k=door]")
    assert pg.evaluate("() => el.shadowRoot.querySelector('#modal .n2sau.auf').dataset.k") == "sensors"
    kl("[data-act=lixrsave]"); assert pg.evaluate("() => !window.__regeln")
    kl("[data-act=lixrsens]"); pg.evaluate("() => el._lixChange({ dataset: { f: 'lixrroom' }, value: 'kueche' })")
    for f, i in (("cond", 0), ("off_min", 1), ("night_bri", 3)):
        kl(f".n2sau[data-k={f}]"); pg.evaluate("(i) => el.shadowRoot.querySelectorAll('#modal [data-act=lixrset]')[i].click()", i); pg.wait_for_timeout(60)
        assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('#modal .sheet'); return s.scrollWidth - s.clientWidth <= 1; }")
    kl("[data-act=lixrsave]")
    x = pg.evaluate("() => window.__regeln.at(-1)")
    assert (x["t"], x["sensors"], x["room"], x["cond"], x["off_min"], x["night_bri"]) == ("door", ["binary_sensor.keller"], "kueche", "dark", 1, 10)
    assert not fehler, fehler
    ctx.close()
