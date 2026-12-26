"""next2 · Einstellungen › Darstellung (2027.1.1n29): Farben & Bewegung, Weihnachten, Startseite „Heute“.

Jede Einstellung wird im echten Browser bedient; geprüft wird, was danach gespeichert ist und was sich auf „Heute“ und am Wandtablet ändert.
"""
from __future__ import annotations

import ast
import pathlib
import sys

import pytest
import yaml

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

COMP = ROOT / "custom_components" / "fenster_heizung"
TUEREN = yaml.safe_load((COMP / "advent" / "2026.yaml").read_text(encoding="utf-8"))["tuerchen"]
STAND = """([T, r]) => {
  localStorage.setItem('sw_n2_ruhe', r); window.__save = []; window.__ruf = [];
  el._cfgOk = true; el._saveLayout = () => { window.__save.push(JSON.parse(JSON.stringify(el._cfg.layout))); };
  el._saiD = { dev: true, cfg: { modus: 'auto', lichter: true, countdown: true } };
  el._advD = { sichtbar: true, haben_inhalt: true, offen: 18, heute: '2026-12-19', dev: true, sterne: [1, 2], tueren: T.map((t) => ({ ...t, st: t.tag < 19 ? 'offen' : t.tag === 19 ? 'heute' : 'gesperrt' })),
    cfg: { variante: 'A', stand: 'gemeinsam', schnee: 'aus', farbset: 'klassisch', kerzen: true, notify: { on: false, zeit: '07:00', dienst: '' } } };
  const tg = { cfg: { quick: [] }, confirm: ['away_on'], bins: {}, last: {}, actions: [{ k: 'away_on', g: 'pe', gn: 'Personen', n: 'Abwesend' }, { k: 'ww_boost', g: 'ww', gn: 'Warmwasser', n: 'Warmwasser aufheizen' }] };
  const o = window.__mkHass; window.__mkHass = (s) => { const h = o(s), c = h.callWS; h.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); window.__ruf.push(m);
    if (t === 'saison_get') return el._saiD; if (t === 'saison_set') return { ...el._saiD, cfg: m.cfg };
    if (t === 'advent_get') return el._advD; if (t === 'advent_set') return { ...el._advD, cfg: { ...el._advD.cfg, ...m.cfg } };
    if (t === 'tg_get') return tg; if (t === 'tg_quick_set') { tg.cfg.quick = m.quick; return { ...tg }; } return c(m); }; return h; };
  el.hass = window.__mkHass(window.__states); el._mdActiveSet('st'); el._render(); }"""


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
    offen = []

    def neu(g="imac", ruhe="lebendig"):
        ctx, pg, fehler = U.neue_seite(browser, g)
        offen.append((ctx, fehler))
        M.einrichten(pg)
        pg.evaluate("() => swMethoden()")
        pg.evaluate(STAND, [TUEREN, ruhe])
        pg.wait_for_timeout(300)
        return pg
    yield neu
    for ctx, fehler in offen:
        ctx.close()
        assert not fehler, fehler


def auf(pg, act, k=""):
    pg.evaluate("([a, k]) => el._act(a, { dataset: { k } })", [act, k])
    pg.wait_for_timeout(150)


def tipp(pg, sel):
    assert pg.evaluate("(s) => { const b = el.shadowRoot.querySelector(s); if (!b) return false; b.click(); return true; }", sel), sel
    pg.wait_for_timeout(150)


def da(pg, sel):
    return pg.evaluate("(s) => el.shadowRoot.querySelectorAll(s).length", sel)


def text(pg, sel):
    return pg.evaluate("(s) => { const e = el.shadowRoot.querySelector(s); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : ''; }", sel)


def start(pg):
    pg.evaluate("() => { el._modal = null; el._renderModal(); el._stOpen = false; el._mdActiveSet('st'); el._render(); }")
    pg.wait_for_timeout(150)


def layout(pg):
    return pg.evaluate("() => el._cfg.layout")


def test_uebersicht_fuehrt_auf_drei_seiten(seite):
    pg = seite()
    pg.evaluate("() => { el._stOpen = true; el._stA = 'lk'; el._render(); }")
    for act, titel in (("look", "Farben & Bewegung"), ("saixdlg", "Weihnachten"), ("hzopen", "Startseite „Heute“")):
        assert titel in text(pg, f'#stbody [data-act="{act}"]')
        tipp(pg, f'#stbody [data-act="{act}"]')
        assert text(pg, ".st3t h2") == titel and da(pg, "#stpage .dsk") >= 1
        tipp(pg, '.stcrumb [data-act="close"]')
        assert text(pg, ".st3t h2") == "Darstellung"


def test_akzentfarbe_gilt_auch_fuer_tasten(seite):
    pg = seite()
    farbe = "() => ['--sw-akzent', '--sw-glas-haupt', '--teal'].map((k) => getComputedStyle(el).getPropertyValue(k).trim())"
    vorher = pg.evaluate(farbe)
    auf(pg, "look")
    tipp(pg, '#stpage [data-act="lacc"][data-k="#a78bfa"]')
    n = pg.evaluate(farbe)
    assert n[0] == n[2] == "#a78bfa" and n[1] != vorher[1] and layout(pg)["accent"] == "#a78bfa"
    tipp(pg, '#stpage [data-act="lacc"][data-k="#2dd4bf"]')
    assert pg.evaluate(farbe) == vorher, "Türkis: wieder die Standardwerte"
    # weiße Schrift auf der Haupttaste bleibt bei jeder Farbe lesbar
    k = pg.evaluate("""() => { const L = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255); };
      return [...ACCENTS, '#ffffff', '#ffff00', '#000000'].map((c) => 1.05 / (L(el._akzentFarben(c, false).h1) + .05)); }""")
    assert min(k) >= 4.5, k


def test_bewegung_eine_einstellung_fuer_alles(seite):
    pg = seite()
    auf(pg, "look")
    assert pg.evaluate("() => el.getAttribute('bewegung')") == "dezent"
    tipp(pg, '#stpage [data-act="rkanim"][data-k="aus"]')
    assert layout(pg)["rk"]["anim"] == "aus" and pg.evaluate("() => [el.getAttribute('bewegung'), el._sai().mv, el._hzAnim()]") == ["aus", False, "aus"]
    tipp(pg, '#stpage [data-act="rktanim"][data-k="voll"]')
    pg.evaluate("() => { el._tmOn = () => true; }")
    assert pg.evaluate("() => el._hzAnim()") == "voll", "Wand-Tablet hat seine eigene Stufe"


def test_schmuck_und_kalender_auf_heute(seite):
    pg = seite()
    assert da(pg, ".n2hero > .saiL i") == 26 and da(pg, ".n2hero > .saiS") == 0 and da(pg, '[data-n2k="advent"] .door2') >= 24
    assert "18 von 24" in text(pg, '[data-n2k="advent"] h2')
    auf(pg, "saixdlg")
    for v, sel in (("B", ".advBk"), ("C", ".advSg"), ("D", ".advDorf"), ("A", ".advG")):
        tipp(pg, f'#stpage [data-act="advxset"][data-k="variante"][data-v="{v}"]')
        erg = pg.evaluate("() => el._advCfg().variante")
        start(pg)
        assert erg == v and da(pg, f'[data-n2k="advent"] {sel}') >= 1, v
        auf(pg, "saixdlg")
    tipp(pg, '#stpage [data-act="advxset"][data-k="farbset"][data-v="gold"]')
    tipp(pg, '#stpage [data-act="advxset"][data-k="schnee"][data-v="stark"]')
    start(pg)
    assert da(pg, ".n2hero > .saiS i") == 60 and "#f4d58d" in pg.evaluate("() => el.shadowRoot.querySelector('.n2hero > .saiL i').getAttribute('style')")
    auf(pg, "saixdlg")
    tipp(pg, '#stpage [data-act="saixtog"][data-k="lichter"]')
    start(pg)
    assert da(pg, ".n2hero > .saiL") == 0
    auf(pg, "saixdlg")
    tipp(pg, '#stpage [data-act="saixmode"][data-k="aus"]')
    assert da(pg, '#stpage [data-act="saixtog"]') == 0
    start(pg)
    assert da(pg, ".saiC") == 0 and da(pg, '[data-n2k="advent"]') == 0 and da(pg, ".n2hero > .saiS") == 0


def test_ruhig_schmuck_steht_still_und_status_stimmt(seite):
    pg = seite(ruhe="ruhig")
    pg.evaluate("() => { el._advD.cfg.schnee = 'leicht'; el._render(); }")
    assert da(pg, ".n2hero > .saiL") == 1 and da(pg, ".n2hero > .saiL.mv") == 0 and da(pg, ".n2hero > .saiS.still") == 1
    pg.evaluate("() => { el._stOpen = true; el._stA = 'lk'; el._render(); }")
    assert "Aktiv · 3. Advent" in text(pg, '#stbody [data-act="saixdlg"]'), "früher stand hier „Startet am 01.12.“"


def test_testen_nur_mit_entwickler_zugang(seite):
    pg = seite()
    auf(pg, "saixdlg")
    tipp(pg, '#stpage [data-act="saixdlg"][data-k="test"]')
    assert da(pg, '#stpage [data-act="saixsim"]') == 8 and da(pg, '#stpage [data-f="saisimat"]') == 1
    pg.evaluate("() => { el._saiD.dev = false; el._advD.dev = false; el._renderModal(); }")
    assert da(pg, '#stpage [data-act="saixsim"]') == 0
    auf(pg, "saixdlg")
    assert da(pg, '#stpage [data-k="test"]') == 0


def test_karten_ausblenden_und_anordnen(seite):
    pg = seite()
    auf(pg, "hzopen")
    assert da(pg, "#stpage .dskk > div") == 10
    tipp(pg, '#stpage [data-act="n2hk"][data-k="advent:aus"]')
    assert da(pg, "#stpage .dskk > .aus") == 1, "die Seite bleibt offen und zeigt den neuen Stand"
    start(pg)
    assert da(pg, '[data-n2k="advent"]') == 0
    auf(pg, "hzopen")
    tipp(pg, '#stpage [data-act="hzordnen"]')
    assert pg.evaluate("() => [el._stOpen, el._edit]") == [False, True] and da(pg, ".n2ed") >= 9
    # gespeicherte Anordnung von vor dem Update: der Kalender kommt oben in die rechte Spalte
    pg.evaluate("() => localStorage.setItem('sw_n2_heute', JSON.stringify({ l: ['plan', 'kennzahlen'], r: ['woche', 'hinweise'], aus: [] }))")
    assert pg.evaluate("() => el._n2HK().r[0]") == "advent"


def test_oeffnen_und_begruessung(seite):
    pg = seite()
    auf(pg, "hzopen")
    tipp(pg, '#stpage [data-act="hzopenm"][data-k="last"]')
    tipp(pg, '#stpage [data-act="hzsw"][data-k="greet"]')
    s = layout(pg)["start"]
    assert s["open"] == "last" and s["greet"] is False and "," not in pg.evaluate("() => el._hzGreet().split(' · ')[0]")
    tipp(pg, '#stpage [data-act="hzsw"][data-k="on"]')
    assert da(pg, "#stpage .dskk") == 0 and pg.evaluate("() => el._mdList().some((m) => m.start)") is False


def test_eigene_schnellaktionen_ersetzen_die_vorauswahl(seite):
    pg = seite()
    auf(pg, "hzopen")
    assert "Vorauswahl" in text(pg, "#stpage")
    pg.evaluate("() => { el._tgxD = null; el._tgxF = 0; }")   # Aktionen noch nicht geladen: Das Fenster füllt sich von selbst
    tipp(pg, '#stpage [data-act="hzqaset"]')
    tipp(pg, '#modal [data-act="hzqat"]')
    tipp(pg, '#modal [data-act="hzback"]')
    assert text(pg, ".st3t h2") == "Startseite „Heute“" and "1 von 8" in text(pg, "#stpage"), "zurück auf der Seite"
    start(pg)
    assert da(pg, '[data-n2k="schnell"] [data-act="hzqa"]') == 1 and da(pg, '[data-n2k="schnell"] [data-act="n2befehl"]') == 0
    tipp(pg, '[data-n2k="schnell"] [data-act="hzqa"]')
    assert da(pg, '#modal [data-act="hzqago"]') == 1, "Abwesend wird bestätigt"


def test_batterie_schwelle_und_ausnahmen(seite):
    pg = seite()
    pg.evaluate("""() => { const s = window.__states; for (const [e, v] of [['sensor.a_bat', 12], ['sensor.b_bat', 7]]) s[e] = { entity_id: e, state: String(v), attributes: { device_class: 'battery', friendly_name: e }, last_changed: '2026-12-19T08:00:00Z' };
      el.hass = window.__mkHass(s); el._n2F = null; }""")
    akkus = "() => el._hzHints0().filter((h) => h.bat && h.bat.endsWith('_bat')).map((h) => h.bat)"
    assert pg.evaluate("() => el._hzBatThr('sensor.a_bat')") == 15
    auf(pg, "hzopen")
    tipp(pg, '#stpage [data-act="hzbat"][data-k="10"]')
    assert layout(pg)["start"]["bat"] == 10 and pg.evaluate("() => [12, 7].map((v) => v <= el._hzBatThr('sensor.a_bat'))") == [False, True]
    auf(pg, "hzbatoff", "sensor.b_bat")
    assert "sensor.b_bat" not in pg.evaluate(akkus)
    tipp(pg, '#stpage [data-act="hzbaton"][data-k="sensor.b_bat"]')
    assert layout(pg)["start"]["batoff"] == []


def test_kacheln_waehlen_steht_im_tablet_modus(seite):
    pg = seite()
    pg.evaluate("() => { el._tmC = ((o) => function () { return { ...o.call(this), start: 'tiles' }; })(el._tmC); }")
    auf(pg, "tmopen")
    pg.wait_for_timeout(200)
    tipp(pg, '[data-act="hztiles"]')
    vorher = pg.evaluate("() => el._hzMods(false).length")
    tipp(pg, '#modal [data-act="hztt"]')
    assert pg.evaluate("() => el._hzMods(false).length") == vorher - 1
    tipp(pg, '#modal [data-act="hzback"]')
    assert pg.evaluate("() => el._modal && el._modal.type") in ("tmnorm", "tmset"), "zurück in den Tablet-Modus"


def test_wandtablet_mit_lichterkette(seite):
    pg = seite("fire")
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'st'; el._render(); }")
    pg.wait_for_timeout(200)
    assert da(pg, ".tmwdp > .saiL") == 1


def test_suche_fuehrt_auf_die_seiten(seite):
    pg = seite()
    for wort, titel in (("akzentfarbe", "Farben & Bewegung"), ("adventskalender", "Weihnachten"), ("schnellaktionen", "Startseite „Heute“")):
        pg.evaluate("(w) => { const e = el._stFind(w)[0]; el._stGo(e.id); }", wort)
        pg.wait_for_timeout(150)
        assert text(pg, ".st3t h2") == titel, wort
    for wort in ("banner wie bisher", "kachelgröße", "bubbles", "raum-symbole"):
        assert pg.evaluate("(w) => el._stFind(w).length", wort) == 0, wort


def test_einstellungen_haengen_nicht_wenn_tikko_nicht_antwortet(seite):
    pg = seite()
    pg.evaluate("() => { el._tk = undefined; let n = 0; const h = el._hass, c = h.callWS; h.callWS = (m) => { if (m.type.endsWith('tikko_get')) { n++; return Promise.reject(new Error('weg')); } return c(m); }; window.__tk = () => n; el._stOpen = true; el._stA = 'lk'; el._render(); }")
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => window.__tk()") <= 1


TM = """() => { window.__tm = []; const c = el._hass.callWS.bind(el._hass);
  el._hass.callWS = (m) => { if (m.type.endsWith('tm_set')) { window.__tm.push(m.cfg); return Promise.resolve({}); } return c(m); }; }"""


def tablet(pg):
    pg.evaluate("() => { el._stOpen = true; el._stA = 'lk'; el._render(); }")
    auf(pg, "tmopen")


def reiter(pg, k):
    tipp(pg, f'#stpage [data-act="tmxtab"][data-k="{k}"]')


def test_tablet_seite_hat_ihre_gestaltung_auch_ohne_tablet_modus(seite):
    """Bis n28 stand die Seite ohne Stile da, weil sie im Nachladepaket des Tablets lagen."""
    pg = seite()
    tablet(pg)
    assert pg.evaluate("() => swLazyDa('tablet')") is False
    for sel in (".tmbh", ".tmb1 > div", ".tmbt1", ".dsz"):
        assert pg.evaluate("(s) => getComputedStyle(el.shadowRoot.querySelector('#stpage ' + s)).display", sel) == "flex", sel
    assert text(pg, '#stpage [data-act="tmmode"].sel') == "Aus"


def test_tablet_jede_taste_speichert(seite):
    pg = seite()
    pg.evaluate(TM)
    tablet(pg)
    for tab, act, k, feld, wert in (
        ("dev", "tmih", "5", "idle_home", 5), ("dev", "tm2wds", "tiles", "start", "tiles"),
        ("show", "tmsz", "xl", "size", "xl"), ("show", "tmsl", "30", "sleep", 30), ("show", "tm2rest", "clock", "rest", "clock"),
        ("show", "tmww", "", "wake_warn", False), ("show", "tmrestwx", "", "rest_wx", False), ("disp", "tmoff", "10", "off_after", 10),
    ):
        reiter(pg, tab)
        tipp(pg, f'#stpage [data-act="{act}"]' + (f'[data-k="{k}"]' if k else ""))
        assert pg.evaluate("() => window.__tm.at(-1)")[feld] == wert, act
        if k:
            assert "sel" in pg.evaluate("(s) => { const e = el.shadowRoot.querySelector(s); return e.className.replace(/^on$/, 'sel'); }", f'#stpage [data-act="{act}"][data-k="{k}"]'), act
    reiter(pg, "show")
    tipp(pg, '#stpage [data-act="tmnight"]')
    tipp(pg, '#stpage [data-act="tmnbri"][data-k="20"]')
    n = pg.evaluate("() => window.__tm.at(-1).night")
    assert n["on"] is True and n["bri"] == 20


def test_tablet_modul_in_leiste_mehr_oder_aus(seite):
    pg = seite()
    pg.evaluate(TM)
    pg.evaluate("() => { const o = el._tmItems; el._tmItems = function () { return o.call(this).filter((x) => x.id !== 'lg' && x.id !== 'mx'); }; }")
    tablet(pg)
    reiter(pg, "mods")

    def ort(mod, wo):
        tipp(pg, f'#stpage [data-act="tmort"][data-k="{mod}"][data-v="{wo}"]')
        return pg.evaluate("(m) => [el._tm2Rail(el._tmItems()).map((x) => x.id), el._tmC().dock_hide, el.shadowRoot.querySelector(`#stpage [data-act=tmort][data-k=${m}].sel`).dataset.v]", mod)

    assert ort("wx", "leiste")[0] == ["fh", "ww", "en", "gs"], "voll: erst Platz machen"
    assert ort("gs", "mehr") == [["fh", "ww", "en"], [], "mehr"]
    assert ort("wx", "leiste") == [["fh", "ww", "en", "wx"], [], "leiste"]
    assert ort("wx", "aus") == [["fh", "ww", "en"], ["wx"], "aus"]
    assert ort("wx", "leiste") == [["fh", "ww", "en", "wx"], [], "leiste"], "aus der Versenkung direkt in die Leiste"
    tipp(pg, '#stpage [data-act="tmrailreset"]')
    assert pg.evaluate("() => el._tm2Rail(el._tmItems()).map((x) => x.id)") == ["fh", "ww", "en", "gs"]


def test_tablet_mit_pin_nur_ansehen(seite):
    pg = seite()
    pg.evaluate("() => { el._tmLocked = () => true; }")
    tablet(pg)
    for tab in ("dev", "show", "mods", "disp"):
        reiter(pg, tab)
        frei = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.tmbk :is(button,input,select):not([disabled])')].map((e) => e.dataset.act || e.dataset.f)")
        assert set(frei) <= {"tmcopy"}, (tab, frei)
    assert da(pg, '#stpage [data-act="tmunl"]') == 1


def test_start_link_ohne_unterseite(seite):
    pg = seite()
    pg.evaluate("() => history.replaceState(null, '', '/fenster-heizung/einstellungen')")
    assert pg.evaluate("() => el._tmUrlStr()").endswith("/fenster-heizung?tablet=1")


def test_raumkarten_und_durchsicht_direkt_umschalten(seite):
    pg = seite()
    pg.evaluate("() => { el._stOpen = true; el._stA = 'lk'; el._render(); }")
    tipp(pg, '.dsp [data-act="view"][data-k="compact"]')
    tipp(pg, '.dsp [data-act="n2glas"][data-k="dicht"]')
    assert pg.evaluate("() => [el._view(), el._glasDicht()]") == ["compact", True]
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.dsgr')].map((e) => e.textContent)") == ["Für alle", "Nur für dich · auf allen deinen Geräten", "Nur dieses Gerät"]


def _clean_layout():
    ns: dict = {"re": __import__("re"), "Any": object}
    for f in (COMP / "const.py", COMP / "api.py"):
        for n in ast.parse(f.read_text(encoding="utf-8")).body:
            if isinstance(n, ast.Assign) or (isinstance(n, ast.FunctionDef) and n.name in ("clean_layout", "clean_mess", "_clean_look")):
                try:
                    exec(compile(ast.Module(body=[n], type_ignores=[]), str(f), "exec", flags=__import__("__future__").annotations.compiler_flag), ns)  # noqa: S102
                except Exception:  # noqa: BLE001
                    pass
    return ns["clean_layout"]


def test_server_behaelt_kacheln_schnellaktionen_und_schwelle():
    """Bis n25 gingen „Kacheln wählen“ und „Schnellaktionen zeigen“ beim Speichern verloren."""
    cl = _clean_layout()
    s = {"on": True, "greet": False, "open": "last", "bat": 10, "qa": True, "tiles": {"order": ["en", "en", 7], "hidden": ["fh"]}}
    assert cl({"start": s})["start"] == {"on": True, "greet": False, "open": "last", "bat": 10, "qa": True, "tiles": {"order": ["en"], "hidden": ["fh"]}}
    alt = {"ksize": "l", "look": "classic", "order": ["wetter"], "hidden": ["energie"], "bub": {"ids": ["solar"]}, "ctl": True, "alarm": "alarm_control_panel.x", "bat": 12}
    assert "start" not in cl({"start": alt}), "Entferntes wird beim nächsten Speichern aufgeräumt"
