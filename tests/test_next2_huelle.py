"""next2 N2.1: Hülle und Router – jede Seite hat eine Adresse, Zurück funktioniert, alle Module erreichbar wie vorher."""
from __future__ import annotations

import json
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

PREFIX = "/strom-waerme"
# Home Assistant nachgebaut: Adresse → route am Panel (bei location-changed und popstate)
HA = """(prefix) => {
  window.__routen = [];
  const setze = () => { const p = location.pathname; if (!p.startsWith(prefix)) return; const r = { prefix, path: p.slice(prefix.length) }; window.__routen.push(r.path); el.route = r; };
  window.addEventListener('location-changed', setze);
  window.addEventListener('popstate', setze);
  window.__haSetze = setze;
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


def _seite(browser, pfad=""):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    pg.evaluate("(p) => history.replaceState(null, '', p)", PREFIX + pfad)
    pg.evaluate(HA, PREFIX)
    pg.evaluate("() => window.__haSetze()")
    pg.wait_for_timeout(300)
    return ctx, pg, fehler


def test_huelle_umschliesst_inhalt(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('sw-huelle > #main') && el.shadowRoot.querySelector('#main').children.length > 0")
    assert pg.evaluate("() => swNext2.stufe") == "N6.6"
    assert not fehler, fehler
    ctx.close()


def test_adresse_folgt_der_seite_und_zurueck(browser):
    ctx, pg, fehler = _seite(browser)
    start = pg.evaluate("() => el._mdActive()")
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/m/{start}", "erste Seite bekommt ihre Adresse (ersetzt, kein neuer Eintrag)"
    laenge = pg.evaluate("() => history.length")
    pg.evaluate("() => { window.__hu = el.shadowRoot.querySelector('sw-huelle'); }")
    ziel = pg.evaluate("(s) => el._mdList().map((m) => m.id).find((i) => i !== s)", start)
    pg.evaluate("(k) => { el._mdActiveSet(k); el._render(); }", ziel)
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/m/{ziel}"
    assert pg.evaluate("() => history.length") == laenge + 1
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-huelle') === window.__hu"), "Rahmen bleibt beim Seitenwechsel stehen"
    pg.evaluate("() => { el._stOpen = true; el._render(); }")
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => location.pathname") == f"{PREFIX}/einstellungen"
    # Zurück im Browser: wieder das Modul, dann das erste
    pg.go_back(); pg.wait_for_timeout(300)
    assert pg.evaluate("() => [el._stOpen, el._mdActive(), location.pathname]") == [False, ziel, f"{PREFIX}/m/{ziel}"]
    pg.go_back(); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._mdActive()") == start
    pg.go_forward(); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._mdActive()") == ziel
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-huelle').hasAttribute('ohne-rahmen')") is False
    assert not fehler, fehler
    ctx.close()


def test_link_oeffnet_seite_direkt(browser):
    ctx, pg, fehler = _seite(browser, "/m/en")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._mdActive(), location.pathname]") == ["en", f"{PREFIX}/m/en"]
    ctx.close()
    ctx, pg, fehler = _seite(browser, "/einstellungen")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._stOpen") is True
    ctx.close()


def test_unbekannte_adresse_bleibt_harmlos(browser):
    ctx, pg, fehler = _seite(browser, "/m/gibtsnicht")
    pg.wait_for_timeout(200)
    aktiv = pg.evaluate("() => el._mdActive()")
    assert aktiv != "gibtsnicht" and pg.evaluate("() => location.pathname") == f"{PREFIX}/m/{aktiv}"
    assert not fehler, fehler
    ctx.close()


def test_alle_module_erreichbar_wie_vorher(browser):
    ctx, pg, fehler = _seite(browser)
    ids = pg.evaluate("() => el._mdList().map((m) => m.id)")
    assert len(ids) >= 10
    for k in ids:
        pg.evaluate("(p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed')); }", f"{PREFIX}/m/{k}")
        pg.wait_for_timeout(120)
        r = pg.evaluate("() => [el._mdActive(), el.shadowRoot.querySelector('#main').innerHTML.length]")
        assert r[0] == k and r[1] > 200, (k, r)
    for art, flag in (("labs", "_labOpen"), ("lounge", "_loOpen"), ("einstellungen", "_stOpen"), ("store", "_igOpen")):
        pg.evaluate("(p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed')); }", f"{PREFIX}/{art}")
        pg.wait_for_timeout(150)
        assert pg.evaluate(f"() => el.{flag}") is True, art
    assert not fehler, fehler
    ctx.close()


def test_router_pfade(browser):
    ctx, pg, fehler = _seite(browser)
    r = pg.evaluate("""() => { const f = swNext2.huelle.seiteAusPfad;
      return [f(''), f('/'), f('/m/en'), f('/m/EN'), f('/einstellungen'), f('/einstellungen/x'), f('/m/en?x=1'), f('/irgendwas'), f('/store')]; }""")
    assert r == [None, None, {"art": "modul", "id": "en"}, None, {"art": "einstellungen"}, None, {"art": "modul", "id": "en"}, None, {"art": "store"}]
    ctx.close()


# ---------------------------------------------------------------- N2.2 Seitenleiste am Desktop
LEISTE = "el.shadowRoot.querySelector('sw-seitenleiste')"


def _eintraege(pg):
    # Der Store-Punkt kommt seit N6.2b mit dem Nachladepaket, also je nach Zeitpunkt mit oder ohne – hier nicht Gegenstand
    return [x.replace("Store*•", "Store*").replace("Store•", "Store") for x in _eintraege0(pg)]


def _eintraege0(pg):
    return pg.evaluate(f"""() => [...{LEISTE}.shadowRoot.querySelectorAll('.e')].map((e) => e.querySelector('.t').textContent + (e.classList.contains('on') ? '*' : '') + (e.querySelector('em') ? '•' : ''))""")


def test_leiste_ab_1000_px_und_banner_weg(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "en")
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is True
    assert pg.evaluate(f"() => getComputedStyle({LEISTE}).display") != "none"
    e = _eintraege(pg)
    assert e[0] == "Heute" and "Energie*" in e and e[-5].startswith("Alle") and e[-4:] == ["Labs", "Store", "Einstell.", "Max"]
    fav = pg.evaluate("() => el._mrFavs(el._mdList().map((m) => m.id))")
    assert len([x for x in e if x.rstrip("*•") in pg.evaluate("(f) => f.map((k) => el._mdList().find((m) => m.id === k).short)", fav)]) == len(fav), "dieselben Favoriten wie im Banner"
    # Banner: Modulleiste und die Knöpfe der Leiste ausgeblendet, Tablet-Modus und Glocke bleiben
    sichtbar = pg.evaluate("""() => Object.fromEntries(['.mrf', '.bar .mrlab', '.bar .mrsto', '.bar .mrall', '.bar [data-act=mdst]', '.bar .spnb', '.bar [data-act=tmopen]', '.bar .mrbell']
      .map((q) => { const x = el.shadowRoot.querySelector('#main ' + q); return [q, !!x && x.getClientRects().length > 0]; }))""")
    assert not any(sichtbar.values()), sichtbar   # ab N2.3 ersetzt der neue Kopf den ganzen Banner
    assert not fehler, fehler
    ctx.close()


def test_leiste_schmal_aus_und_banner_wie_bisher(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is False
    assert pg.evaluate(f"() => getComputedStyle({LEISTE}).display === 'none' || {LEISTE}.getBoundingClientRect().width === 0")
    ctx.close()
    ctx = browser.new_context(viewport={"width": 990, "height": 700})
    pg = ctx.new_page(); pg.route("http://sw.test/**", lambda r: r.fulfill(content_type="text/html", body=U.HTML)); pg.goto("http://sw.test/")
    pg.add_script_tag(path=str(U.PANEL)); pg.evaluate(U.HASS_JS, [U.VERSION]); pg.wait_for_timeout(1200)
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is False
    pg.set_viewport_size({"width": 1200, "height": 700}); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el.hasAttribute('n2leiste')") is True, "Breite ändert sich → Leiste kommt"
    ctx.close()


def test_leiste_navigiert_wie_die_knoepfe(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "en")
    klick = lambda t: pg.evaluate(f"(t) => [...{LEISTE}.shadowRoot.querySelectorAll('.e')].find((e) => e.querySelector('.t').textContent === t).click()", t)  # noqa: E731
    klick("Heute"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._mdActive(), location.pathname]") == ["st", f"{PREFIX}/m/st"]
    assert _eintraege(pg)[0] == "Heute*"
    klick("Store"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._igOpen, location.pathname]") == [True, f"{PREFIX}/store"]
    assert "Store*" in _eintraege(pg)
    klick("Einstell."); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._stOpen, location.pathname]") == [True, f"{PREFIX}/einstellungen"]
    klick("Labs"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._labOpen") is True
    # Modul, das kein Favorit ist: erscheint unter dem Strich als aktiv
    pg.evaluate("() => { el._labOpen = false; el._mdActiveSet('wx'); el._render(); }"); pg.wait_for_timeout(200)
    assert "Wetter*" in _eintraege(pg)
    alle = [x for x in _eintraege(pg) if x.startswith("Alle")][0]
    klick(alle); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._mrAllOpen") is True and pg.evaluate("() => !!el.shadowRoot.querySelector('#main .mrcols')")
    klick(alle); pg.wait_for_timeout(200)
    klick("Store"); pg.wait_for_timeout(200)
    klick(alle); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._igOpen, !!el.shadowRoot.querySelector('#main .mrcols')]") == [False, True], "„Alle“ auch aus dem Store heraus"
    assert not fehler, fehler
    ctx.close()


def test_leiste_einklappen_bleibt_gespeichert(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate(f"() => {LEISTE}.getBoundingClientRect().width") == 88
    pg.evaluate(f"() => {LEISTE}.shadowRoot.querySelector('.zu').click()"); pg.wait_for_timeout(400)
    assert pg.evaluate(f"() => [{LEISTE}.getBoundingClientRect().width, localStorage.getItem('sw_n2_leiste_klein')]") == [64, "1"]
    assert pg.evaluate(f"() => getComputedStyle({LEISTE}.shadowRoot.querySelector('.e .t')).display") == "none"
    ctx.close()


def test_leiste_meldungspunkt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._hzHints = () => [{ mod: 'ev', c: 'wa', t: 'Auto lädt nicht' }]; el._render(); }"); pg.wait_for_timeout(200)
    assert "E-Auto•" in _eintraege(pg)
    ctx.close()


# ---------------------------------------------------------------- N2.3 Kopf am Desktop
KOPF = "el.shadowRoot.querySelector('sw-kopf')"
WETTER_HINWEISE = """() => { const s = Object.assign({}, window.__states, { 'weather.home': { entity_id: 'weather.home', state: 'cloudy', attributes: { temperature: 7 }, last_updated: 'x' } });
  window.__states = s; el._wxCfg = () => ({ on: true, entity: 'weather.home' });
  el._hzHints = () => [{ mod: 'fh', c: 'wa', src: 'Bad', t: 'Fenster seit 25 min offen' }, { mod: 'sf', c: 'in', src: 'Rauchmelder', t: 'Flur prüfen' }];
  el.hass = window.__mkHass(s); }"""


def _kopf(pg, q):
    return pg.evaluate(f"(q) => {{ const k = {KOPF}.shadowRoot; return [...k.querySelectorAll(q)].map((x) => x.textContent.replace(/\\s+/g, ' ').trim()); }}", q)


def test_kopf_64px_mit_titel_wetter_glocke(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(WETTER_HINWEISE)
    U.zeige(pg, "en")
    assert pg.evaluate(f"() => {KOPF}.getBoundingClientRect().height") <= 64
    assert pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('#main .bar')).display") == "none"
    assert _kopf(pg, ".t b") == ["Energie"] and _kopf(pg, ".t small") == ["Modul 3 · Energie"]
    assert _kopf(pg, ".wx")[0].startswith("7° · ")
    n = int(_kopf(pg, ".ib em")[0])
    assert n >= 2   # 2 Hinweise + ggf. „Neu in dieser Version“
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.ib').click()"); pg.wait_for_timeout(150)
    assert len(_kopf(pg, ".zr")) == 2, "Reiter „Hinweise“ (nichts Wichtiges) mit beiden Hinweisen"
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.zr .tx').click()"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._mdActive()") == "fh" and _kopf(pg, ".pop") == [], "Meldung öffnet das Modul, Glocke schließt"
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.wx').click()"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._mdActive()") == "wx"
    assert not fehler, fehler
    ctx.close()


def test_kopf_profil_info_und_tablet(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "st")
    pg.evaluate(f"() => {LEISTE}.shadowRoot.querySelector('.logo').click()"); pg.wait_for_timeout(150)
    menue = _kopf(pg, ".mz")
    assert menue[:2] == ["Anpassen", "Tablet-Modus"] and "Support-Chat" in menue
    info = _kopf(pg, ".info")[0]
    ver = json.loads((pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "fenster_heizung" / "manifest.json").read_text(encoding="utf-8"))["version"]
    assert "Version" in info and ver in info
    pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
    assert _kopf(pg, ".pop") == []
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.av').click()"); pg.wait_for_timeout(100)
    pg.evaluate(f"() => [...{KOPF}.shadowRoot.querySelectorAll('.mz')].find((b) => b.textContent.includes('Anpassen')).click()"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._edit") is True
    assert "Fertig" in " ".join(_kopf(pg, ".akt")), "im Anpassen-Modus steht „Fertig“ im Kopf"
    assert not fehler, fehler
    ctx.close()


def test_kopf_seitenknoepfe_und_suche(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(f"() => [...{LEISTE}.shadowRoot.querySelectorAll('.e')].find((e) => e.textContent.includes('Store')).click()"); pg.wait_for_timeout(200)
    assert _kopf(pg, ".t b") == ["Store"] and {"Anzeige", "Fertig"} <= set(_kopf(pg, ".akt"))
    pg.evaluate(f"() => [...{KOPF}.shadowRoot.querySelectorAll('.akt')].find((b) => b.textContent.includes('Fertig')).click()"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._igOpen") is False
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(250)
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-suche').offen") is True   # ab N2.6 die echte Suche
    assert not fehler, fehler
    ctx.close()


def test_kopf_nur_am_desktop(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    assert pg.evaluate(f"() => {KOPF}.getBoundingClientRect().height") == 0
    assert pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('#main .bar')).display") != "none"
    ctx.close()


# ---------------------------------------------------------------- N2.4 Mitteilungszentrale
ZENTRALE = """() => {
  el._hzHints = () => [{ mod: 'sf', c: 'bad', src: 'Rauchmelder', t: 'Batterie leer' }, { mod: 'fh', c: 'wa', src: 'Bad', t: 'Fenster offen' }];
  el._feNew = '2026.12.3x99';
  el._umfD = { ok: true, on: true, popup: true, prompt: 'u1', surveys: [{ id: 'u1', title: 'Seitenleiste?', status: 'open', questions: [{ id: 'q', type: 'single', options: ['gut'] }], dot: true }], mine: 0 };
  localStorage.setItem('sw_n2_neu_gelesen', typeof REL !== 'undefined' && REL[0] ? REL[0].v : '');
  el._stsD = { ok: true, asked: false, on: false };
  localStorage.setItem('sw_n2_seit', String(Date.now() - 4 * 864e5));   /* erste Fragen kommen im Ruhigen Modus nach drei Tagen */
  el._render(); }"""


def _reiter(pg):
    return _kopf(pg, ".rt button")


def test_zentrale_reiter_und_zaehler(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(ZENTRALE); pg.wait_for_timeout(200)
    assert _kopf(pg, ".ib em") == ["5"]
    assert pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.ib').getAttribute('style')").startswith("--sw-warnung: var(--sw-schlecht)"), "Wichtiges färbt den Zähler rot"
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.ib').click()"); pg.wait_for_timeout(150)
    assert _reiter(pg) == ["Wichtig1", "Hinweise1", "Neuigkeiten3", "Verlauf"]
    assert _kopf(pg, ".rt button.on") == ["Wichtig1"] and _kopf(pg, ".zr .tx b") == ["Rauchmelder"]
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelectorAll('.rt button')[2].click()"); pg.wait_for_timeout(150)
    assert _kopf(pg, ".zr .tx b") == ["Update installiert", "Versions-Statistik", "Umfrage"]
    assert _kopf(pg, ".zr .kn") == ["Neu laden", "Ansehen", "Mitmachen"]
    # Statistik-Frage aus der Glocke öffnen
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelectorAll('.zr .kn')[1].click()"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => el._modal && [el._modal.type, el._modal.mode]") == ["sts", "ask"]
    assert not fehler, fehler
    ctx.close()


def test_zentrale_verlauf_erledigt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(ZENTRALE); pg.wait_for_timeout(200)
    pg.evaluate("() => { el._hzHints = () => []; el._render(); }"); pg.wait_for_timeout(200)
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.ib').click()"); pg.wait_for_timeout(150)
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelectorAll('.rt button')[3].click()"); pg.wait_for_timeout(150)
    erl = _kopf(pg, ".zr.erl .tx b")
    assert "Rauchmelder · erledigt" in erl and "Bad · erledigt" in erl
    assert "Update installiert" in _kopf(pg, ".zr:not(.erl) .tx b")
    ctx.close()


def test_keine_fenster_von_selbst(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._stsD = { ok: true, asked: false, on: false }; el._stsTry(0); el._feChk('2026.12.3x99'); el._umfD = { ok: true, on: true, popup: true, prompt: 'u1', surveys: [{ id: 'u1', title: 'x', status: 'open', questions: [], dot: true }] }; el._umfTry(5); }")
    pg.wait_for_timeout(3200)
    assert pg.evaluate("() => [el._modal, !!el.shadowRoot.getElementById('festale')]") == [None, False]
    assert "Update installiert" in " ".join(pg.evaluate("() => el._n2Zentrale().neu.map((x) => x.quelle)"))
    assert not fehler, fehler
    ctx.close()


def test_handy_glocke_mit_neuigkeiten(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    pg.evaluate(ZENTRALE); pg.evaluate("() => { el._mrBell = true; el._render(); }"); pg.wait_for_timeout(300)
    t = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .mrbp .mrms b')].map((b) => b.textContent)")
    assert t[0] == "RAUCHMELDER" and "UPDATE INSTALLIERT" in t and "UMFRAGE" in t
    pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .mrbp .mrms')].find((b) => b.dataset.act === 'n2sts').click()"); pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._modal && el._modal.type") == "sts"
    assert not fehler, fehler
    ctx.close()


# ---------------------------------------------------------------- N2.5 Ruhiger Modus
def _ruhe(pg, r):
    pg.evaluate("(r) => el._n2RuheSetze(r)", r); pg.wait_for_timeout(150)


def test_ruhe_standard_und_umschalter(browser):
    ctx, pg, fehler = _seite(browser)
    assert pg.evaluate("() => [el._n2Ruhe(), el.getAttribute('n2ruhe')]") == ["ruhig", "ruhig"]
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelector('.av').click()"); pg.wait_for_timeout(150)
    assert _kopf(pg, ".ru .w button") == ["Lebendig", "Ruhig", "Nur Wichtiges"] and _kopf(pg, ".ru .w button.on") == ["Ruhig"]
    pg.evaluate(f"() => {KOPF}.shadowRoot.querySelectorAll('.ru .w button')[2].click()"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [localStorage.getItem('sw_n2_ruhe'), el.getAttribute('n2ruhe')]") == ["wichtig", "wichtig"]
    assert pg.evaluate("() => getComputedStyle(el).getPropertyValue('--sw-zeit-normal').trim()") == "0ms", "Nur Wichtiges: keine Bewegung"
    assert not fehler, fehler
    ctx.close()


def test_ruhe_saison_nur_start(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._saiD = { cfg: { modus: 'an', lichter: true } }; }")
    erg = {}
    for r in ("lebendig", "ruhig", "wichtig"):
        _ruhe(pg, r)
        for m in ("st", "en"):
            U.zeige(pg, m); erg[(r, m)] = pg.evaluate("() => el._sai().vis")
    assert erg == {("lebendig", "st"): True, ("lebendig", "en"): True, ("ruhig", "st"): True, ("ruhig", "en"): False, ("wichtig", "st"): False, ("wichtig", "en"): False}
    ctx.close()


def test_ruhe_fenster_und_fragen(browser):
    ctx, pg, fehler = _seite(browser)
    # Ruhig, frisch: Statistik-Frage noch nicht (erst nach drei Tagen), kein Fenster
    pg.evaluate("() => { localStorage.removeItem('sw_n2_seit'); el._stsD = { ok: true, asked: false, on: false }; el._stsTry(0); }"); pg.wait_for_timeout(2800)
    assert pg.evaluate("() => [el._modal, el._n2Zentrale().neu.some((x) => x.key === 'sts')]") == [None, False]
    # Lebendig: wie bisher als Fenster
    _ruhe(pg, "lebendig")
    pg.evaluate("() => el._stsTry(0)"); pg.wait_for_timeout(2800)
    assert pg.evaluate("() => el._modal && el._modal.type") == "sts"
    ctx.close()


def test_ruhe_nur_wichtiges(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(ZENTRALE); _ruhe(pg, "wichtig"); U.zeige(pg, "en")
    z = pg.evaluate("() => { const z = el._n2Zentrale(); return [z.wichtig.length, z.hinweise.length, z.neu.length]; }")
    assert z == [1, 0, 0]
    pg.evaluate("() => { delete el._hzHints; el._hzHints0 = () => [{ mod: 'sf', c: 'bad', t: 'x' }, { mod: 'fh', c: 'wa', t: 'y' }]; }")
    assert pg.evaluate("() => el._hzHints().map((h) => h.c)") == ["bad"], "auch Startseite und Punkte in der Leiste: nur Wichtiges"
    assert _kopf(pg, ".ib em") == ["1"] and _kopf(pg, ".chip") == []
    _ruhe(pg, "ruhig")
    assert _kopf(pg, ".chip") == ["↻ Neue Version · beim nächsten Öffnen"]
    ctx.close()


def test_ruhe_sponsor_karte_nur_lebendig(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { el._spnS = () => ({ active: false, prefs: {}, tier: 'none' }); }")
    assert pg.evaluate("() => el._spnCard()") == ""
    _ruhe(pg, "lebendig")
    assert pg.evaluate("() => typeof el._spnCard()") == "string"
    ctx.close()


# ---------------------------------------------------------------- N2.6 Suche
SUCHE = "el.shadowRoot.querySelector('sw-suche')"
MESSWERK = """() => { el._mwD = { ready: true, mods: { 3: 'Energie-Übersicht', 13: 'Batteriespeicher-Planung' }, stats: { sensors: 1 },
  tasks: [{ id: 'haus.energy.ent.bat', n: 'Batterie-Leistung', g: 'energie', ents: ['sensor.zendure_leistung'], uses: [{ m: 3 }, { m: 13 }], st: 'ok', chk: [] }] }; el._mwTs = Date.now(); }"""


def _treffer(pg):
    return pg.evaluate(f"""() => {{ const r = {SUCHE}.shadowRoot; return [...r.querySelectorAll('h5, .t')].map((x) => x.tagName === 'H5' ? '# ' + x.textContent : x.querySelector('b').textContent + ' | ' + ((x.querySelector('small') || {{}}).textContent || '')); }}""")


def test_suche_tastatur_und_module(browser):
    ctx, pg, fehler = _seite(browser)
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(200)
    t = _treffer(pg)
    assert t[0] == "# Befehle – zum Beispiel" and "# Module" in t and t[t.index("# Module") + 1].startswith("Heute") and "# Seiten" in t
    pg.keyboard.type("waerme"); pg.wait_for_timeout(150)
    assert _treffer(pg)[1].startswith("Wärmepumpe"), "Umlaute: „waerme“ findet „Wärme…“"
    pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
    assert pg.evaluate(f"() => [el._mdActive(), {SUCHE}.offen, location.pathname]") == ["wp", False, f"{PREFIX}/m/wp"]
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(150); pg.keyboard.type("einstell"); pg.wait_for_timeout(150)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
    assert pg.evaluate(f"() => {SUCHE}.offen") is False
    assert not fehler, fehler
    ctx.close()


def test_suche_findet_jede_einstellungszeile(browser):
    ctx, pg, fehler = _seite(browser)
    fehlt = pg.evaluate("""async () => { const out = []; const W = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const a of ['ov', 'hs', 'md', 'gd', 'lk', 'sy', 'sp', 'ad', 'mw']) {
        el._stOpen = true; el._stA = a; el._stS = ''; el._render(); await W(120);
        [...el.shadowRoot.querySelectorAll('#main .sxrow')].forEach((r) => { const b = r.querySelector('b'); const t = b ? ((b.childNodes[0] && b.childNodes[0].textContent.trim()) || b.textContent.trim()) : '';
          if (t && !el._n2Suche(t).some((g) => g.treffer.some((x) => el._stNorm(x.text).includes(el._stNorm(t))))) out.push(a + ': ' + t); });
      } return out; }""")
    assert fehlt == [], fehlt
    ctx.close()


def test_suche_einstellung_springt_an_die_stelle(browser):
    ctx, pg, fehler = _seite(browser)
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(150); pg.keyboard.type("preise tarif"); pg.wait_for_timeout(150)
    t = _treffer(pg)
    i = [x for x in t if not x.startswith("#")].index(next(x for x in t if x.startswith("Preise & Tarif")))
    for _ in range(i): pg.keyboard.press("ArrowDown")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    assert pg.evaluate("() => [el._stOpen, el._stA, el._stS, location.pathname]") == [True, "hs", "pr", f"{PREFIX}/einstellungen"]
    ctx.close()


def test_suche_sensor_genutzt_in(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(MESSWERK)
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(150); pg.keyboard.type("zendure"); pg.wait_for_timeout(150)
    t = _treffer(pg)
    assert "# Sensoren" in t and any(x.startswith("Batterie-Leistung") and "genutzt in Energie-Übersicht, Batteriespeicher-Planung" in x for x in t), t
    ctx.close()


def test_suche_reiter_gelernt_und_geoeffnet(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "wp"); U.zeige(pg, "en")
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(150); pg.keyboard.type("effizienz"); pg.wait_for_timeout(150)
    assert _treffer(pg)[:2] == ["# Reiter", "Effizienz | Reiter in Wärmepumpe"]
    pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
    assert pg.evaluate("() => [el._mdActive(), (el.shadowRoot.querySelector('#main [role=tab][aria-selected=true]') || {}).textContent]") == ["wp", "Effizienz"]
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(150); pg.keyboard.type("batterie"); pg.wait_for_timeout(150)
    assert "# Reiter" not in _treffer(pg), "Reiter nur, wenn das Wort im Reiternamen steht"
    ctx.close()


def test_suche_am_handy_im_mehr_menue(browser):
    ctx, pg, fehler = U.neue_seite(browser, "iphone")
    pg.evaluate("() => { el._mrMore = true; el._render(); }"); pg.wait_for_timeout(200)
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.mrmore2 .mrmk span')].map((s) => s.textContent)")[0] == "Suchen"
    pg.evaluate("() => el.shadowRoot.querySelector('.mrmore2 [data-act=n2suche]').click()"); pg.wait_for_timeout(250)
    assert pg.evaluate(f"() => [{SUCHE}.offen, {SUCHE}.shadowRoot.querySelector('.f').getBoundingClientRect().width]") == [True, 390]
    ctx.close()


# ---------------------------------------------------------------- N2.7 Befehle
BEFEHL_MOCK = """() => {
  el._wbD = { snap: { cfg: { enabled: true, planSoc: 80 } }, ts: Date.now() + 1e9 };
  el._cfg.presence = { mode: 'home', temp: 16, people: [], preheat: true, persons: [] };
  el._presSend = (p) => { window.__pres.push(p.mode); el._cfg.presence.mode = p.mode; };
  window.__pres = []; window.__calls = [];
  const T = []; const t0 = new Date('2026-12-19T20:00:00+01:00').getTime(); for (let i = 0; i < 24; i++) T.push(new Date(t0 + i * 3600e3).toISOString());
  const orig = el._hass.callWS.bind(el._hass);
  el._hass.callWS = async (m) => { window.__calls.push(m);
    if (m.type === 'fenster_heizung/wb_once' && m.dry) return { at: '2026-12-20T07:00+01:00', soc: m.soc || 80, t: T, slot_min: 60, enabled: true,
      plan: { ok: true, soc: 42, need: 15.2, left: 0, wins: [{ s: 6, e: 9, kwh: 11.2, share: 0, cost: 2.46 }, { s: 10, e: 11, kwh: 4.0, share: 50, cost: 0.92 }] } };
    if (/wb_once|wb_quick|wb_get/.test(m.type)) return { cfg: { enabled: true } };
    if (m.type === 'fenster_heizung/wasser_cmd') return null;
    return orig(m); };
}"""
BF = "el.shadowRoot.querySelector('sw-befehl')"


def test_befehl_muster(browser):
    ctx, pg, fehler = _seite(browser)
    r = pg.evaluate("""() => { const B = swNext2.befehle;
      return [['7 Uhr', '7:30', '07.30 Uhr', '19 uhr 30', 'halb 8', 'viertel nach 6', 'viertel vor 7', 'um 6h', '25 Uhr', 'morgen'].map(B.uhrzeit),
              ['auf 90 %', '80%', '70 prozent', 'auf 85', 'auf 7 uhr', '5 %'].map(B.prozent),
              ['5 minuten', 'eine stunde', 'zwei'].map(B.zahl),
              [B.enthaelt('Auto bis 7 laden', ['auto'], ['lad']), B.enthaelt('Wärmepumpe', ['warme']), B.enthaelt('ich bin weg', ['bin weg']), B.enthaelt('auto', ['lad'])]]; }""")
    assert r[0] == ["07:00", "07:30", "07:30", "19:30", "07:30", "06:15", "06:45", "06:00", None, None]
    assert r[1] == [90, 80, 70, 85, None, None]
    assert r[2] == [5, 1, 2]
    assert r[3] == [True, True, True, False]
    ctx.close()


def _befehl(pg, text):
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(150); pg.keyboard.type(text); pg.wait_for_timeout(150)
    t = _treffer(pg)
    assert t[0] == "# Befehle", t
    pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
    return t[1]


def _ausfuehren(pg):
    pg.evaluate(f"() => {BF}.shadowRoot.querySelectorAll('sw-knopf')[1].click()"); pg.wait_for_timeout(400)


def _zeilen(pg):
    return pg.evaluate(f"() => [...{BF}.shadowRoot.querySelectorAll('.z span, .z b')].map((x) => x.textContent)")


def test_befehl_auto_bis_7_uhr(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(BEFEHL_MOCK)
    assert _befehl(pg, "auto bis 7 uhr laden auf 90 %").startswith("Auto bis 07:00 Uhr laden auf 90 % | Befehl · ")
    z = _zeilen(pg)
    assert z[:2] == ["Abfahrt", "So., 20.12. 07:00 Uhr"] and "Zeitraum" in z and z[z.index("Zeitraum") + 1] == "02:00–05:00, 06:00–07:00"
    assert z[z.index("Kosten") + 1] == "≈ 3,38 € · 13 % Sonne"
    _ausfuehren(pg)
    calls = [c for c in pg.evaluate("() => window.__calls") if c["type"] == "fenster_heizung/wb_once"]
    assert calls == [{"type": "fenster_heizung/wb_once", "at": "07:00", "dry": True, "soc": 90}, {"type": "fenster_heizung/wb_once", "at": "07:00", "soc": 90}]
    assert pg.evaluate(f"() => {BF}.offen") is False
    # Rückgängig in der Rückmeldung hebt die Abfahrt wieder auf
    pg.evaluate("() => el.shadowRoot.querySelector('sw-rueckmeldung').shadowRoot.querySelector('button').click()"); pg.wait_for_timeout(300)
    assert {"type": "fenster_heizung/wb_once", "off": True} in pg.evaluate("() => window.__calls")
    assert not fehler, fehler
    ctx.close()


def test_befehl_ich_bin_weg_und_zurueck(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(BEFEHL_MOCK)
    assert _befehl(pg, "ich bin weg").startswith("Ich bin weg")
    assert _zeilen(pg)[:2] == ["Räume", "auf 16,0 °C abgesenkt"]
    _ausfuehren(pg)
    assert pg.evaluate("() => window.__pres") == ["away"]
    pg.evaluate("() => el.shadowRoot.querySelector('sw-rueckmeldung').shadowRoot.querySelector('button').click()"); pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__pres") == ["away", "home"]
    assert not fehler, fehler
    ctx.close()


def test_befehl_warmwasser_jetzt(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate(BEFEHL_MOCK)
    assert _befehl(pg, "warmwasser jetzt").startswith("Warmwasser jetzt aufheizen")
    _ausfuehren(pg)
    assert {"type": "fenster_heizung/wasser_cmd", "cmd": "boost", "value": True} in pg.evaluate("() => window.__calls")
    assert not fehler, fehler
    ctx.close()


def test_befehle_nur_wenn_moeglich(browser):
    ctx, pg, fehler = _seite(browser)
    # ohne eingeschaltete Wallbox kein Auto-Befehl, ohne Admin gar keiner
    pg.evaluate("() => { el._wbD = { snap: { cfg: { enabled: false } }, ts: Date.now() + 1e9 }; }")
    assert "ev_bis" not in pg.evaluate("() => el._n2Befehle().map((c) => c.id)")
    pg.evaluate("() => { el._admin = () => false; }")
    assert pg.evaluate("() => el._n2Befehle().length") == 0
    ctx.close()
