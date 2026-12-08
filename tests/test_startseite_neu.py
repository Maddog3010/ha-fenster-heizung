import re
"""Startseite Neu (Next): Bausteine, Schalter und Einbindung stehen im Panel."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTS = ROOT / "frontend-src" / "parts"
PANEL = ROOT / "custom_components" / "fenster_heizung" / "frontend" / "panel.js"


def test_bausteine_und_einbindung():
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    for fn in ("_s2On()", "_s2Chip(", "_s2Kz(", "_s2Kopf(", "_s2Energie("):
        assert fn in neu
    start = (PARTS / "12c-start.js").read_text(encoding="utf-8")
    assert "this._s2On()" in start and "this._s2Kopf(hints)" in start and "this._s2Energie()" in start
    assert 'a === "hzv2"' in start and 'v2: l.v2 === "classic"' in start


def test_nur_in_next_und_ohne_bubbles():
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "vnext(this._ver)" in neu
    assert "!v2 && this._labOn" in (PARTS / "12c-start.js").read_text(encoding="utf-8")


def test_e_auto_zeile_nur_mit_modul_8():
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "this._mdState().on.ev ? this._evStartK() : null" in neu


def test_css_nutzt_theme_variablen_und_zwei_spalten():
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    assert "var(--card)" in css and "var(--line)" in css and "min-width:900px" in css and "min-height:44px" in css
    assert "CSS_S2" in (PARTS / "06-ereignisse-raumoptionen.js").read_text(encoding="utf-8")
    assert ".s2kopf" in PANEL.read_text(encoding="utf-8")


def test_anpassen_schlanker_in_neu():
    o = (PARTS / "12c2-start-optik.js").read_text(encoding="utf-8")
    assert o.index("hzv2") < o.index('"hzlook"')  # Schalter steht oben
    assert '!== "classic" && !this._s2On() ? `<div class="vrow"><span>Kopfbereich' in o


def test_tablet_nutzt_neuen_kopf():
    tab = (PARTS / "12d2-tablet-geruest.js").read_text(encoding="utf-8")
    assert "this._s2Kopf(vis, true)" in tab and '${this._s2On() ? "" : this._tm2Bubbles()}' in tab
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert '"tmgo" : "hzgo"' in neu  # im Tablet-Modus öffnen die Kennzahlen über die Tablet-Navigation


def test_modul_17_banner_mit_bausteinen():
    mu = (ROOT / "custom_components" / "fenster_heizung" / "addons" / "muell" / "www" / "panel.js").read_text(encoding="utf-8")
    assert "this._s2On && this._s2On()" in mu and "this._s2Chip(k," in mu
    assert 'class="card mubn ${tone}' in mu  # Szene bleibt für „Klassisch“


def test_modul_2_modulkopf_und_statische_kennzahl():
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "_s2Modkopf(" in neu and "mod == null" in neu  # Kennzahl ohne Ziel ist eine reine Anzeige
    ww = (PARTS / "13-modul2-warmwasser-modul3-energie.js").read_text(encoding="utf-8")
    assert "if (this._s2On())" in ww and "this._s2Modkopf(\"Warmwasser\"" in ww
    assert 'class="card hero mh a-ww wwh' in ww  # Karte mit Speicher-Grafik bleibt für „Klassisch“


def test_gemeinsames_modulbanner_im_neuen_stil():
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "_s2Hero(o, id)" in neu and "§(dev|soon|ok|warn|bad)" in neu
    ban = (PARTS / "12i-banner.js").read_text(encoding="utf-8")
    assert "if (this._s2On()) return this._s2Hero(" in ban
    assert ban.index("_s2Hero(") < ban.index('class="card hero mh a-${id}')  # klassisches Banner bleibt dahinter


def test_weihnachtsdesign_an_neuen_koepfen():
    sai = (PARTS / "12z3-saison.js").read_text(encoding="utf-8")
    assert 'querySelectorAll("#main .s2kopf, #main .card.s2mu")' in sai
    assert 'h.classList.contains("s2mod") || h.classList.contains("s2mu") ? "" : S' in sai  # Schnee nur auf der Startseite
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    assert ".s2kopf.saiB" in css and ".s2kopf .chip.saiC" in css


def test_weihnachten_auch_am_modul_17_banner():
    sai = (PARTS / "12z3-saison.js").read_text(encoding="utf-8")
    assert '#main .card.s2mu' in sai and ':scope > .s2mh' in sai
    assert ".s2mu.saiB" in (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")


def test_kopfleiste_next_plakette_nur_in_next():
    ver = (PARTS / "12o-versionen.js").read_text(encoding="utf-8")
    assert 'if (nx) return `<em class="ver vtag vbeta nxb"' in ver and "nur Sponsor Max" in ver
    assert '${b ? "Beta" : "Version"} ${esc(this._ver)}' in ver  # Beta und Stabil behalten den bisherigen Text
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    assert ".brand div span:has(.nxb)" in css and ".brand:has(.nxb) .blogo" in css


def test_modul_3_und_8_modulkopf():
    en = (PARTS / "13-modul2-warmwasser-modul3-energie.js").read_text(encoding="utf-8")
    assert 'this._s2Modkopf("Energie"' in en and '"antippen: umschalten"' in en and '"enring"' in en
    assert 'class="card hero mh hr a-en enh' in en  # klassischer Kopf bleibt für „Klassisch“
    ev = (PARTS / "10f-modul8-optik.js").read_text(encoding="utf-8")
    assert "if (this._s2On() && !tab)" in ev and "this._s2Modkopf(name" in ev  # Tablet behält die Carport-Szene
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "_s2Kz(lbl, val, unit, sub, mod, z, tab, act)" in neu


def test_look_der_neuen_koepfe():
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    assert "const S2LOOK" in css and "prefers-reduced-motion" in css and ".s2lv" in css
    for k in ("home", "ww", "en", "ev", "mu", "wp", "bt", "sp"):
        assert f"  {k}: [" in css
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "_s2Look(id)" in neu and "big, id)" in neu
    ban = (PARTS / "12i-banner.js").read_text(encoding="utf-8")
    assert "this._s2Hero({ ...o, lbl: o.lbl }, id)" in ban
    mu = (ROOT / "custom_components/fenster_heizung/addons/muell/www/panel.js").read_text(encoding="utf-8")
    assert '_s2Look("mu")' in mu


def test_banner_ohne_doppelten_titel_und_mit_richtiger_mehrzahl():
    neu = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    assert "const dup = o.small && o.big" in neu and "!dup && o.big" in neu
    ban = (PARTS / "12i-banner.js").read_text(encoding="utf-8")
    assert '${S.total === 1 ? "Termin" : "Termine"}' in ban


def test_weitere_koepfe_im_neuen_stil():
    for datei, kennung in [("12v-wetter-optik.js", '"wx")'), ("12t2-tarif.js", '"dt")'), ("12k2-sicherheit-optik.js", '"sf")'),
                           ("12s-solar.js", '"sp")'), ("11-modul4-geraetestrom.js", '"gs")'), ("05-modul1-fenster-heizung.js", '"fh")')]:
        t = (PARTS / datei).read_text(encoding="utf-8")
        assert "this._s2On()" in t and "_s2Modkopf(" in t and kennung in t, datei
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    for k in ("fh", "gs", "wx", "sf", "dt"):
        assert f"  {k}: [" in css


def test_addon_koepfe_im_neuen_stil():
    root = ROOT / "custom_components/fenster_heizung/addons"
    for add, kennung in [("abrechnung", '"ab")'), ("licht", '"li")'), ("saugroboter", '"sr")')]:
        t = (root / add / "www" / "panel.js").read_text(encoding="utf-8")
        assert "_s2Modkopf" in t and kennung in t, add
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    assert "  ab: [" in css and "  sr: [" in css


def test_modul_19_kopf_im_neuen_stil():
    f = (PARTS / "12h-fluss.js").read_text(encoding="utf-8")
    assert "this._s2On && this._s2On() ? this._efxS2Kopf(" in f
    o = (PARTS / "12h2-fluss-optik.js").read_text(encoding="utf-8")
    assert "_efxS2Kopf(o)" in o and "_s2Modkopf(o.lbl" in o and '"ef")' in o and "_efxBar(mix)" in o


def test_modul_0_kopf_im_neuen_stil():
    g = (PARTS / "12m3c-grundriss-szene.js").read_text(encoding="utf-8")
    assert "this._s2On && this._s2On()" in g and '_s2Modkopf("Haus & Grundriss"' in g and '"gr")' in g
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    assert "  gr: [" in css


def test_kopf_look_j_bildstreifen():
    kb = (PARTS / "03o-stile-kopfbilder.js").read_text(encoding="utf-8")
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    c6 = (PARTS / "12c6-start-neu.js").read_text(encoding="utf-8")
    # eine Szene je Modul-Look, dazu Startseite und Rückfall
    ids = re.findall(r"^  ([a-z]{2}): \[", css, re.M)
    assert len(ids) >= 22
    for i in ids:
        assert re.search(rf"^(?:\n)?{i}:\(a,b\)=>", kb, re.M), i
    assert "home:(a,b)=>" in kb and "def:(a,b)=>" in kb
    assert 'class="s2strip"' in c6 and "S2SZENE(" in c6 and "_s2Szene(id, ac)" in c6
    assert ".s2kopf.s2j.saiB" in css and ".s2strip .s2sc{animation:none}" in css
    mu = (ROOT / "custom_components/fenster_heizung/addons/muell/www/panel.js").read_text(encoding="utf-8")
    assert "_s2Szene" in mu and "s2strip" in mu


def test_kopf_regeln_fuer_advent_preis_und_labs():
    """Fehler aus dem Alltagstest von n26: doppelter Advent-Chip in Modul 1, verzerrter Preis-Chip in Modul 3, Labs-Karte über dem Kopf."""
    sai = (PARTS / "12z3-saison.js").read_text(encoding="utf-8")
    css = (PARTS / "03n-stile-start-neu.js").read_text(encoding="utf-8")
    shell = (PARTS / "13-modul2-warmwasser-modul3-energie.js").read_text(encoding="utf-8")
    assert 'if (!K || h.querySelector(".saiC")) return;' in sai  # Kranz-Chip nicht doppelt einsetzen
    assert ".s2pills span.m3pr .m3sc{padding:0;border:0" in css and ".s2pills span.m3pr{padding-bottom:" in css  # Preisskala wie im alten Kopf
    assert 'wr.querySelector(":scope > .hero.mh, :scope > .s2kopf")' in shell  # der Kopf steht vor Labs-Karten und Hinweisen
    panel = PANEL.read_text(encoding="utf-8")
    assert ':scope > .s2kopf")' in panel and "h.querySelector(\".saiC\")" in panel
