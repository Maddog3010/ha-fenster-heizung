"""next2 E1: Seite Energiebuch – Kosten nach Modulen, Summe, Säulen, Zeitraum, leerer Zustand, Handy, Tablet und Wege dorthin."""
from __future__ import annotations

import json
import pathlib
import shutil
import subprocess
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

T = lambda i, n, b, k, e: {"id": i, "name": n, "bild": b, "kwh": k, "eur": e, "pv": round(k * .2, 2), "bat": round(k * .1, 2)}  # noqa: E731


def stand(**k):
    tage = [{"d": f"2026-12-{i:02d}", "ok": True, "w": [6.0, 0.8, 0.0, 0.1, 0.6, 0.2, 2.0] if i % 3 else [0.0, 0.8, 0.0, 0.1, 0.6, 0.0, 2.0]} for i in range(1, 20)]
    return {"ok": True, "erster": "2026-11-15", "start": "2026-12-01", "end": "2026-12-20", "mehr": 0, "ohne": 0, "tage": tage,
            "haus": {"bez": 227.10, "ver": 1.34, "voll": 273.1, "imp": 653.0, "exp": 17.9, "use": 751.0, "est": 0.0, "nb": 16.9, "offen": 0.0},
            "zeilen": [{"id": "ev", "kwh": 362.2, "eur": 120.70, "teile": [T("BYD", "BYD", "", 362.2, 120.70)], "vor": 28.5},
                       {"id": "gs", "kwh": 62.29, "eur": 23.04, "teile": [T("sp", "Spülmaschine", "spuel", 30.7, 11.36), T("tr", "Trockner", "trockner", 17.2, 6.36), T("wm", "Waschmaschine", "wasch", 14.3, 5.29), T("lf", "Luftentfeuchter", "entf", 0.09, 0.03)]},
                       {"id": "ww", "kwh": 1.12, "eur": 0.41, "teile": [T("sensor.z", "Zirkulationspumpe", "hd:pump", 1.12, 0.41)]},
                       {"id": "ef", "kwh": 28.3, "eur": 10.47, "teile": [T("sensor.k", "Kühlschränke", "hd:fridge", 28.3, 10.47)]},
                       {"id": "bt", "kwh": 16.9, "eur": 5.07, "teile": []}],
            "rest": {"kwh": 182.19, "eur": 67.41}, **k}


MOCK = """(d) => { const ws = el._hass.callWS, neu = async (m) => { if (m.type === 'fenster_heizung/energiebuch_get') { (window.__eb = window.__eb || []).push(m); if (window.__ebAntwort) return window.__ebAntwort; throw new Error('weg'); } return ws(m); };
  window.__ebAntwort = d; el._ebSt = null; const mk = window.__mkHass; window.__mkHass = (s) => ({ ...mk(s), callWS: neu }); el.hass = window.__mkHass(window.__states); }"""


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

    def neu(g="imac", d=None):
        ctx, pg, fehler = U.neue_seite(browser, g)
        pg.evaluate(MOCK, stand() if d is None else d)
        U.zeige(pg, "eb")
        offen.append((ctx, fehler))
        return pg
    yield neu
    for ctx, fehler in offen:
        ctx.close()
        assert not fehler, fehler


def _t(pg, s):
    return pg.evaluate("(s) => [...el.shadowRoot.querySelectorAll(s)].map((e) => e.textContent.replace(/\\s+/g, ' ').trim())", s)


def _klick(pg, s, i=0):
    pg.evaluate("([s, i]) => el.shadowRoot.querySelectorAll(s)[i].click()", [s, i])
    pg.wait_for_timeout(250)


@pytest.mark.parametrize("g", ["imac", "ipad", "iphone"])
def test_uebersicht(seite, g):
    pg = seite(g)
    t = " ".join(_t(pg, "#main .n2eb"))
    for x in ("Wofür du bezahlt hast", "Auto (BYD)", "120,70 €", "53 %", "Übriges Haus", "227,10 €", "Die Summe geht auf", "28,5 kWh gehören zu einer Ladung", "Kosten pro Tag"):
        assert x in t, x
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main .n2eb').satz") == "Dezember 2026: Das Auto hat 53 % der Stromkosten verursacht."
    w = pg.evaluate("() => el.shadowRoot.querySelector('#main .n2eb sw-bilanz').werte.map((x) => [x.titel, x.wert])")
    assert w == [["Stromkosten", "225,76"], ["Preis im Schnitt", "34,8"], ["Auto", "120,70"], ["Vorteil", "47,34"]]
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth"), "kein seitlicher Überlauf"
    assert ("Spülmaschine" in t) == (g != "iphone"), "am Handy sind die Geräte zugeklappt"
    _klick(pg, '#main [data-act="n2ebauf"][data-k="gs"]')
    assert ("Spülmaschine" in " ".join(_t(pg, "#main .ebz.u b"))) == (g == "iphone")


def test_zeitraum_und_saeulen(seite):
    pg = seite()
    assert pg.evaluate("() => [window.__eb.at(-1).start, window.__eb.at(-1).end]") == ["2026-12-01", "2027-01-01"]
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.ebc button').length") == 31
    _klick(pg, ".ebc button", 0)
    assert _t(pg, ".ebd")[0].startswith("Di., 01.12.: 9,70 € · Auto 6,00 €")
    _klick(pg, '[data-act="n2eboff"][data-k="-1"]')
    assert pg.evaluate("() => window.__eb.at(-1).start") == "2026-11-01" and pg.evaluate("() => el._ebS().sel") == -1
    _klick(pg, '[data-act="n2ebrng"][data-k="year"]')
    assert pg.evaluate("() => [window.__eb.at(-1).start, el.shadowRoot.querySelectorAll('.ebc button').length]") == ["2026-01-01", 12]
    assert pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2eboff][data-k=\"1\"]').disabled")
    pg.evaluate("() => { window.__ebAntwort = { ...window.__ebAntwort, tage: window.__ebAntwort.tage.slice(0, 1), stunden: Array.from({ length: 24 }, (_, i) => (i < 10 ? 0.3 : null)) }; }")
    _klick(pg, '[data-act="n2ebrng"][data-k="day"]')
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.ebc button').length") == 24 and "Kosten pro Stunde" in " ".join(_t(pg, ".n2eb"))


def test_hinweise(seite):
    d = stand(mehr=4.2, ohne=2)
    d["haus"].update(offen=3.0, est=40.0)
    t = " ".join(_t(seite(d=d), ".ebok"))
    assert "4,20 € mehr" in t and "An 2 Tagen fehlt" in t and "Für 3,0 kWh ist kein Preis bekannt" in t and "40,0 kWh sind geschätzt" in t and "geht auf" not in t


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_leer_und_fehler(seite, g):
    leer = stand(zeilen=[], rest={"kwh": 0, "eur": 0}, tage=[])
    leer["haus"] = dict.fromkeys(leer["haus"], 0)
    pg = seite(g, leer)
    assert "zählt seit dem 15.11.2026" in " ".join(_t(pg, "#main .n2eb")) and pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=n2eboff]')")
    pg = seite(g, False)
    assert "gerade nicht verfügbar" in " ".join(_t(pg, "#main .n2eb"))


def test_einstellungen_und_wege(seite):
    pg = seite()
    pg.evaluate("() => el.shadowRoot.querySelector('.n2eb').shadowRoot.querySelector('.ek').click()")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => [el._stOpen, el._stA, el._stS]") == [True, "hs", "pr"], "Einstellungen: Preise & Tarif"
    pg.evaluate("() => { el._mdActiveSet('st'); el._n2EbAct('n2ebgo', 'week:-1'); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => [el._mdActive(), el._ebS().range, el._ebS().off]") == ["eb", "week", -1]
    assert pg.evaluate("() => el._mdList().some((m) => m.id === 'eb')")


def test_handy_mehr(seite):
    pg = seite("iphone")
    pg.evaluate("() => { el._modal = { type: 'n2mehr' }; el._renderModal(); }")
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=n2ebgo]')")
    assert pg.evaluate("() => el.shadowRoot.querySelector('.n2nav .on').dataset.k") == "mehr"


@pytest.mark.parametrize("quer", [True, False])
def test_tablet_ohne_scrollen(seite, quer):
    pg = seite("fire")
    pg.set_viewport_size({"width": 1280, "height": 800} if quer else {"width": 800, "height": 1280})
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'eb'; el._render(); }")
    pg.wait_for_timeout(500)
    assert "225,76 €" in " ".join(_t(pg, ".tm2eb"))
    assert pg.evaluate("() => { const c = el.shadowRoot.querySelector('.tm2eb>.card:last-child'); return c.scrollHeight <= c.clientHeight + 1; }")


def _ladungen(n=20):
    return [{"start": f"2026-12-{1 + i % 28:02d}T17:{i % 60:02d}:00+01:00", "kwh": 17.15, "pv": 0.47, "cost": 5.5, "veh": "BYD"} for i in range(n)]


def _pdf(pg, tmp_path):
    with pg.expect_download() as d:
        _klick(pg, '#modal [data-act="n2ebpdfok"]')
    f = tmp_path / d.value.suggested_filename
    d.value.save_as(f)
    return f


def _text(f):
    if not shutil.which("pdftotext"):
        pytest.skip("pdftotext fehlt")
    r = subprocess.run(["pdftotext", "-layout", str(f), "-"], capture_output=True, text=True, check=True)
    assert not r.stderr, r.stderr
    return r.stdout


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_pdf_monat(seite, g, tmp_path):
    pg = seite(g, stand(ladungen=_ladungen()))
    _klick(pg, '#main [data-act="n2ebpdf"]')
    pg.wait_for_timeout(400)
    assert pg.evaluate("() => window.__eb.at(-1)") | {"ladungen": True} == {"type": "fenster_heizung/energiebuch_get", "start": "2026-12-01", "end": "2027-01-01", "ladungen": True}
    v = _t(pg, "#modal .ebpv svg")[0]
    assert "Du hast 225,76 €" in v and "Übriges Haus" in v and pg.evaluate("() => el.shadowRoot.querySelector('#modal .sheet').scrollWidth <= innerWidth")
    f = _pdf(pg, tmp_path)
    assert f.name == "energiebuch-2026-12.pdf" and f.read_bytes()[:5] == b"%PDF-"
    t = _text(f)
    for x in ("Energiebuch", "Dezember 2026, bis 19.12.", "Kosten nach Modulen", "Spülmaschine", "Kühlschränke", "Ladungen des Autos", "20 Ladungen, 343,00 kWh, 110,00 €", "Seite 1 von 2", "Am teuersten war", "8 Elektroauto", "ohne eigene Messung", "01.12. 17:00"):
        assert x in t, x
    _klick(pg, '#modal [data-act="n2ebpdfsw"][data-k="auto"]')
    _klick(pg, '#modal [data-act="n2ebpdfsw"][data-k="geraete"]')
    t = _text(_pdf(pg, tmp_path))
    assert "Ladungen des Autos" not in t and "Verbrauch" not in t and "Seite 1 von 1" in t


def test_pdf_jahr_und_viele_ladungen(seite, tmp_path):
    pg = seite(d=stand(ladungen=_ladungen(130)))
    _klick(pg, '#main [data-act="n2ebpdf"]')
    pg.wait_for_timeout(300)
    t = _text(_pdf(pg, tmp_path))
    assert t.count("17,15") == 130, "alle Ladungen stehen drin, auch über mehrere Seiten"
    _klick(pg, '#modal [data-act="n2ebpdfart"][data-k="year"]')
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => [window.__eb.at(-1).start, window.__eb.at(-1).end]") == ["2026-01-01", "2027-01-01"]
    f = _pdf(pg, tmp_path)
    t = _text(f)
    assert f.name == "energiebuch-2026.pdf" and "Jahr 2026, bis 19.12." in t and "Kosten pro Monat" in t and "Ladungen des Autos" not in t
    assert pg.evaluate("() => el.shadowRoot.querySelector('#modal [data-act=n2ebpdfz][data-k=\"1\"]').disabled")


def test_pdf_leer_fehler_und_ohne_sponsor(seite):
    leer = stand(zeilen=[], rest={"kwh": 0, "eur": 0}, tage=[], haus=dict.fromkeys(stand()["haus"], 0))
    pg = seite(d=stand())
    pg.evaluate("(l) => { window.__ebAntwort = l; }", leer)
    _klick(pg, '#main [data-act="n2ebpdf"]')
    pg.wait_for_timeout(300)
    assert "keine Kosten" in _t(pg, "#modal .ebpv")[0] and pg.evaluate("() => el.shadowRoot.querySelector('#modal [data-act=n2ebpdfok]').disabled")
    pg = seite()
    pg.evaluate("() => { const o = el._spnS.bind(el); el._spnS = () => ({ ...o(), active: false }); el._render(); }")
    assert pg.evaluate("() => !el.shadowRoot.querySelector('#main [data-act=n2ebpdf]') && !!el.shadowRoot.querySelector('#main .n2eb [data-act=spnopen]')")


NAMEN = {"ev:BYD": ["BYD", ""], "gs:sp": ["Spülmaschine", "spuel"], "gs:tr": ["Trockner", "trockner"], "ef:sensor.k": ["Kühlschränke", "hd:fridge"]}
# Antwort des Befehls: je Abschnitt [Euro, Netz, Solar, Akku, Ersparnis]; f macht den Vergleichszeitraum teurer
AUSW = """(x) => { const ws = el._hass.callWS; window.__aw = []; window.__merk = x.merk || [];
  const teile = (a, b, je) => { const L = [], d = new Date(a + 'T12:00:00'), e = new Date(b + 'T12:00:00'), iso = (z) => `${z.getFullYear()}-${String(z.getMonth() + 1).padStart(2, '0')}-${String(z.getDate()).padStart(2, '0')}`; if (je === 'uhrzeit') return Array.from({ length: 24 }, (_, i) => String(i));
    while (d < e) { L.push(iso(d)); if (je === 'tag') d.setDate(d.getDate() + 1); else if (je === 'woche') d.setDate(d.getDate() + 7 - (d.getDay() + 6) % 7); else if (je === 'monat') d.setMonth(d.getMonth() + 1, 1); else d.setFullYear(d.getFullYear() + 1, 0, 1); } return L; };
  const neu = async (m) => {
    if (m.type === 'fenster_heizung/energiebuch_merken') { if (x.merkfehler) throw new Error('nein'); window.__merk = m.liste; return { merk: m.liste }; }
    if (m.type !== 'fenster_heizung/energiebuch_auswertung') return ws(m);
    window.__aw.push(m); if (x.weg) throw new Error('weg'); const f = m.start < (x.alt || '') ? 1.25 : 1, W = (k) => k.map((v) => v * f);
    return { ok: true, start: m.start, end: m.end, je: m.je, ab: { alle: x.ab, ev: x.ab, gs: x.ab, ef: x.ab, uhr: x.ab }, namen: x.namen, ohne: 0, mehr: 0, offen: 0, est: 0, use: 100, tage: 30, merk: window.__merk,
      b: teile(m.start, m.end, m.je).map((s, i) => ({ s, w: x.leer ? {} : m.je === 'uhrzeit' ? { alle: [i + 1, 10, 2, 1, 0.5] } : { ev: W([10, 30, 10, 0, 3]), 'ev:BYD': W([10, 30, 10, 0, 3]), gs: W([3, 10, 4, 1, 1.5]), 'gs:sp': W([2, 6, 3, 1, 1]), 'gs:tr': W([1, 4, 1, 0, 0.5]), ef: W([1, 3, 1, 1, 0.6]), 'ef:sensor.k': W([1, 3, 1, 1, 0.6]), bt: W([0.5, 2, 0, 0, -0.5]), rest: W([5.5, 15, 5, 3, 2.4]) } })) }; };
  const mk = window.__mkHass; window.__mkHass = (s) => ({ ...mk(s), callWS: neu }); el.hass = window.__mkHass(window.__states); }"""


def _ausw(seite, g="imac", **x):
    pg = seite(g)
    pg.evaluate(AUSW, {"ab": "2024-01-01", "namen": NAMEN, **x})
    _klick(pg, '#main [data-act="n2ebatab"][data-k="a"]')
    pg.wait_for_timeout(300)
    return pg


def _wahl(pg, f, v):
    pg.evaluate("([f, v]) => { const i = el.shadowRoot.querySelector(`#main [data-eba=\"${f}\"]`); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }", [f, v])
    pg.wait_for_timeout(300)


_satz = lambda pg: pg.evaluate("() => el.shadowRoot.querySelector('#main .n2eb').satz")  # noqa: E731


@pytest.mark.parametrize("g", ["imac", "ipad", "iphone"])
def test_auswertung_jahr_und_vergleich(seite, g):
    pg = _ausw(seite, g, alt="2026-01-01")
    assert pg.evaluate("() => { const m = window.__aw[0]; return [m.start, m.end, m.je]; }") == ["2026-01-01", "2026-12-20", "monat"]
    assert _satz(pg) == "Kosten: 240,00 €."
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.eba button').length") == 12
    kopf = _t(pg, "#main .ebt thead th")
    assert len(kopf) == (2 if g == "iphone" else 7) and "Akku laden" in " ".join(_t(pg, "#main .ebt"))
    _wahl(pg, "mit", "vorjahr")
    assert pg.evaluate("() => { const m = window.__aw.at(-1); return [m.start, m.end]; }") == ["2025-01-01", "2025-12-20"], "gleiche Tage im Vorjahr"
    assert _satz(pg) == "Kosten: 240,00 €, 60,00 € (20 %) weniger als im Vorjahr."
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.eba .c').length") == 12
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth"), "kein seitlicher Überlauf"
    assert pg.evaluate("() => { const w = el.shadowRoot.querySelector('.ebtw'); return w.scrollWidth <= w.clientWidth + 1; }"), "die Tabelle passt ganz hinein"


def test_auswertung_groessen_und_geraet(seite):
    pg = _ausw(seite)
    for was, soll in (("kwh", "Verbrauch: 996 kWh."), ("netz", "Netzstrom: 720 kWh."), ("ct", "Preis im Schnitt: 33,3 ct."), ("sol", "Anteil Solar und Akku: 30 %."), ("spar", "Ersparnis: 84,00 €.")):
        _wahl(pg, "was", was)
        assert _satz(pg).replace(".", "") == soll.replace(".", ""), was
    _wahl(pg, "was", "eur")
    _wahl(pg, "von", "gs:sp")
    assert _satz(pg) == "Kosten Spülmaschine: 24,00 €."
    _wahl(pg, "mit", "gs:tr")
    assert _satz(pg) == "Kosten Spülmaschine: 24,00 €, 12,00 € (100 %) mehr als bei Trockner."
    _wahl(pg, "von", "alle")
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main [data-eba=mit]').value") == "", "alle Module lassen sich nicht mit einem Gerät vergleichen"
    _wahl(pg, "von", "bt")
    _wahl(pg, "was", "spar")
    assert _satz(pg).endswith("-6,00 €.") or _satz(pg).endswith("−6,00 €."), _satz(pg)
    assert pg.evaluate("() => !!el.shadowRoot.querySelector('.eba hr')"), "negative Werte stehen unter der Nulllinie"


def test_auswertung_zeitraum_und_uhrzeit(seite):
    pg = _ausw(seite)
    letzte = lambda: pg.evaluate("() => { const m = window.__aw.at(-1); return [m.start, m.end, m.je]; }")  # noqa: E731
    _wahl(pg, "wann", "m0")
    _wahl(pg, "mit", "davor")
    assert letzte() == ["2026-11-01", "2026-11-20", "monat"] or letzte() == ["2026-11-01", "2026-11-20", "tag"]
    _wahl(pg, "wann", "t7")
    assert ["2026-12-06", "2026-12-13", "tag"] == letzte() and "monat" not in pg.evaluate("() => [...el.shadowRoot.querySelector('#main [data-eba=je]').options].map((o) => o.value)")
    _wahl(pg, "wann", "frei")
    _wahl(pg, "mit", "")
    _wahl(pg, "a", "2026-03-10")
    _wahl(pg, "b", "2026-03-12")
    assert letzte() == ["2026-03-10", "2026-03-13", "tag"]
    _wahl(pg, "b", "2026-03-01")
    assert letzte() == ["2026-03-01", "2026-03-11", "tag"], "vertauschte Tage werden gedreht"
    _wahl(pg, "wann", "t30")
    _wahl(pg, "je", "uhrzeit")
    t = " ".join(_t(pg, "#main .n2eb"))
    assert "höchster Wert: 23–24 Uhr" in t and "Summe je Uhrzeit aus 30 Tagen" in t
    _wahl(pg, "von", "ev")
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main [data-eba=je]').value") == "tag", "je Uhrzeit gibt es nur für das ganze Haus"


def test_auswertung_vergleich_ohne_oder_mit_halben_werten(seite):
    pg = _ausw(seite, ab="2026-11-15")
    _wahl(pg, "mit", "vorjahr")
    t = " ".join(_t(pg, "#main .n2eb"))
    assert _satz(pg) == "Kosten: 240,00 €." and "noch keine Werte. Sie beginnen am 15.11.2026" in t and "Werte gibt es ab dem 15.11.2026" in t and not pg.evaluate("() => el.shadowRoot.querySelectorAll('.eba .c').length")
    _wahl(pg, "wann", "m0")
    _wahl(pg, "mit", "davor")
    assert "weniger" not in _satz(pg) and "mehr" not in _satz(pg) and "Der Vergleich ist unvollständig" in " ".join(_t(pg, "#main .n2eb"))


def test_auswertung_merken(seite):
    pg = _ausw(seite)
    _wahl(pg, "von", "gs:tr")
    _wahl(pg, "name", "  Trockner <b> ")
    _klick(pg, '#main [data-act="n2ebamerk"]')
    assert pg.evaluate("() => window.__merk") == [{"name": "Trockner <b>", "was": "eur", "von": "gs:tr", "wann": "j0", "je": "monat", "mit": ""}]
    assert _t(pg, "#main .ebach button.on") == ["Trockner <b>"]
    _klick(pg, '#main [data-act="n2ebavor"][data-k="v2"]')
    assert pg.evaluate("() => window.__aw.at(-1).je") == "uhrzeit"
    _klick(pg, '#main [data-act="n2ebavor"][data-k="m0"]')
    assert _satz(pg).startswith("Kosten Trockner")
    _klick(pg, '#main [data-act="n2ebaweg"]')
    assert pg.evaluate("() => window.__merk") == [] and "Trockner <b>" not in " ".join(_t(pg, "#main .ebach button"))


def test_auswertung_leer_fehler_ohne_sponsor(seite):
    assert "keine Werte" in _satz(_ausw(seite, leer=True))
    pg = _ausw(seite, weg=True)
    assert "nicht verfügbar" in _satz(pg) and pg.evaluate("() => !!el.shadowRoot.querySelector('#main [data-eba=was]')")
    pg = _ausw(seite, merkfehler=True)
    _wahl(pg, "name", "X")
    _klick(pg, '#main [data-act="n2ebamerk"]')
    assert "X" not in _t(pg, "#main .ebach button")
    pg = seite()
    pg.evaluate(AUSW, {"ab": "2024-01-01", "namen": NAMEN})
    pg.evaluate("() => { const o = el._spnS.bind(el); el._spnS = () => ({ ...o(), active: false }); }")
    _klick(pg, '#main [data-act="n2ebatab"][data-k="a"]')
    assert pg.evaluate("() => window.__aw.length === 0 && !!el.shadowRoot.querySelector('#main .n2eb [data-act=spnopen]')")


def test_auswertung_pdf(seite, tmp_path):
    pg = _ausw(seite, alt="2026-01-01")
    _wahl(pg, "mit", "vorjahr")
    _klick(pg, '#main [data-act="n2ebpdfa"]')
    pg.wait_for_timeout(300)
    f = _pdf(pg, tmp_path)
    t = _text(f)
    assert f.name.startswith("energiebuch-auswertung-2026-12-19")
    for x in ("Kosten: 240,00 €, 60,00 € (20 %) weniger als im Vorjahr.", "Kosten von allen Modulen, 1.1.2026 bis 19.12.2026, je Monat", "verglichen mit", "Dezember 2026", "Akku laden", "Kosten je Monat", "Übriges Haus", "Seite 1 von 1"):
        assert x in t, x
    _klick(pg, '#modal [data-act="close"]')
    _wahl(pg, "wann", "t30")
    _wahl(pg, "je", "tag")
    _wahl(pg, "von", "gs:sp")
    _klick(pg, '#main [data-act="n2ebpdfa"]')
    pg.wait_for_timeout(300)
    t = _text(_pdf(pg, tmp_path))
    assert "Spülmaschine" in t and "Seite 1 von 2" in t


WEITERE = [{"id": "gas", "name": "Gas", "modul": "abrechnung", "eur": 98.4, "est": True, "seit": "2026-12-12", "n": 0}, {"id": "weg", "name": "Unterwegs geladen", "modul": "abrechnung", "eur": 21.35, "est": False, "n": 1},
           {"id": "strom", "name": "Grundpreis Strom", "modul": "abrechnung", "eur": 16.9, "est": False, "n": 0}, {"id": "wartung", "name": "Wartung", "modul": "wa", "eur": 14.95, "est": False, "n": 1}]
BUCH = {"mehr": 0, "laeufe_ab": "2026-12-10", "b": [
    {"t": "2026-12-19T10:00:00+01:00", "m": "ev", "name": "Auto geladen (BYD)", "kwh": 3.0, "netz": 3.0, "eur": 0.9, "laeuft": True}, {"t": "2026-12-18T17:44:00+01:00", "m": "ev", "name": "Auto geladen (BYD)", "kwh": 27.84, "netz": 27.84, "eur": 8.74},
    {"t": "2026-12-17T12:10:00+01:00", "m": "gs", "name": "Waschmaschine", "bild": "wasch", "kwh": 1.02, "netz": 0.31, "eur": 0.06}, {"t": "2026-12-15", "m": "wa", "art": "wartung", "name": "=Filter; neu", "eur": 14.95, "text": "Lüftung"},
    {"t": "2026-12-07T18:00", "m": "abrechnung", "art": "weg", "name": "Unterwegs geladen: BYD", "eur": 21.35, "menge": 40, "einheit": "kWh"}],
    "fest": [{"m": "abrechnung", "art": "gas", "name": "Gas", "ab": "2026-12-01", "bis": "2026-12-19", "est": True, "menge": 812.4, "einheit": "kWh", "eur": 98.4}, {"m": "abrechnung", "art": "strom", "name": "Grundpreis Strom", "ab": "2026-12-01", "bis": "2026-12-19", "est": False, "eur": 16.9, "text": "Tibber"}]}
BUMOCK = """(b) => { const ws = el._hass.callWS; window.__bu = []; const neu = async (m) => { if (m.type !== 'fenster_heizung/energiebuch_buchungen') return ws(m); window.__bu.push(m); if (!b) throw new Error('weg'); return b; };
  const mk = window.__mkHass; window.__mkHass = (s) => ({ ...mk(s), callWS: neu }); el.hass = window.__mkHass(window.__states); }"""


def _buch(seite, g="imac", b=BUCH):
    pg = seite(g, stand(weitere=WEITERE))
    pg.evaluate(BUMOCK, b)
    _klick(pg, '#main [data-act="n2ebatab"][data-k="b"]')
    pg.wait_for_timeout(300)
    return pg


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_weitere_kosten(seite, g):
    pg = seite(g, stand(weitere=WEITERE))
    t = " ".join(_t(pg, "#main .n2eb"))
    for x in ("Weitere Kosten", "Grundpreis Strom", "98,40 €", "geschätzt seit dem letzten Zählerstand am 12.12.2026", "151,60 €", "Alles zusammen", "377,36 €", "Warmwasser", "Zirkulationspumpe"):
        assert x in t, x
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth")


def test_nur_weitere_kosten(seite):
    pg = seite(d=stand(weitere=WEITERE, zeilen=[], rest={"kwh": 0, "eur": 0}, tage=[], haus=dict.fromkeys(stand()["haus"], 0)))
    assert "nur weitere Kosten" in _satz(pg) and "151,60 €" in " ".join(_t(pg, "#main .n2eb"))


@pytest.mark.parametrize("g", ["imac", "ipad", "iphone"])
def test_buchungen(seite, g):
    pg = _buch(seite, g)
    assert pg.evaluate("() => [window.__bu.at(-1).start, window.__bu.at(-1).end]") == ["2026-12-01", "2027-01-01"]
    assert _satz(pg) == "Dezember 2026: 5 Buchungen."
    t = " ".join(_t(pg, "#main .n2eb"))
    for x in ("18.12. 17:44", "8,74 €", "Waschmaschine", "läuft noch", "Laufende Kosten", "Tibber", "zwischen zwei Zählerständen", "46,00 €", "erst ab dem 10.12.2026"):
        assert x in t, x
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth")
    assert pg.evaluate("() => getComputedStyle(el.shadowRoot.querySelector('.ebz.bu .m')).display !== 'none'") == (g != "iphone")
    _klick(pg, '#main [data-act="n2ebbf"][data-k="ev"]')
    assert len(_t(pg, "#main .ebz.bu:not(.kopf):not(.s)")) == 2 and "Laufende Kosten" not in " ".join(_t(pg, "#main .n2eb"))
    _klick(pg, '#main [data-act="n2ebbf"][data-k="1"]')
    assert len(_t(pg, "#main .ebz.bu:not(.kopf):not(.s)")) == 1, "nur ab 1 €"
    _klick(pg, '#main [data-act="n2eboff"][data-k="-1"]')
    assert pg.evaluate("() => window.__bu.at(-1).start") == "2026-11-01"


def test_buchungen_csv(seite, tmp_path):
    pg = _buch(seite)
    with pg.expect_download() as d:
        _klick(pg, '#main [data-act="n2ebbcsv"]')
    f = tmp_path / d.value.suggested_filename
    d.value.save_as(f)
    roh = f.read_bytes()
    z = roh.decode("utf-8-sig").split("\r\n")
    assert f.name == "energiebuch-buchungen-2026-12.csv" and roh[:3] == b"\xef\xbb\xbf" and len(z) == 9
    assert z[2] == "18.12.2026;17:44;;Auto geladen (BYD);Modul 8;27,84;kWh;27,84;31,4;8,74;"
    assert z[4] == "15.12.2026;;;\"'=Filter; neu\";Modul 15;;;;;14,95;Lüftung", "keine Formel, Semikolon geschützt"
    assert z[6].startswith("01.12.2026;;19.12.2026;Gas;Modul 20;812,40;kWh;;;98,40;anteilig, geschätzt")


def test_buchungen_leer_und_fehler(seite):
    assert "keine Buchungen" in _satz(_buch(seite, b={"b": [], "fest": [], "mehr": 0, "laeufe_ab": ""}))
    assert "nicht verfügbar" in _satz(_buch(seite, b=None))


def test_pdf_mit_weiteren_kosten_und_buchungen(seite, tmp_path):
    pg = _buch(seite)
    _klick(pg, '#main [data-act="n2ebatab"][data-k=""]')
    _klick(pg, '#main [data-act="n2ebpdf"]')
    pg.wait_for_timeout(300)
    t = _text(_pdf(pg, tmp_path))
    assert "Alles zusammen, mit Strom" in t and "377,36 €" in t and "Gas (teils geschätzt)" in t and "Buchungen" not in t
    _klick(pg, '#modal [data-act="n2ebpdfsw"][data-k="buch"]')
    pg.wait_for_timeout(300)
    t = _text(_pdf(pg, tmp_path))
    assert "Buchungen" in t and "Waschmaschine" in t and "18.12. 17:44" in t


def test_auswertung_weitere_kosten(seite):
    pg = _ausw(seite, namen={**NAMEN, "wk:gas": ["Gas", ""]})
    pg.evaluate("() => { const o = el._hass.callWS, mk = window.__mkHass; window.__mkHass = (s) => ({ ...mk(s), callWS: async (m) => { const r = await o(m); if (m.type.endsWith('auswertung')) { r.ab.wk = '2024-01-01'; r.b.forEach((b) => { b.w.wk = [30, 0, 0, 0, 0]; b.w['wk:gas'] = [20, 0, 0, 0, 0]; }); } return r; } }); el._ebaC = {}; el.hass = window.__mkHass(window.__states); el._render(); }")
    pg.wait_for_timeout(400)
    assert _satz(pg) == "Kosten: 240,00 €.", "weitere Kosten zählen nicht zum Strom"
    _wahl(pg, "was", "kwh")
    assert "wk" not in pg.evaluate("() => [...el.shadowRoot.querySelector('#main [data-eba=von]').options].map((o) => o.value)")
    _wahl(pg, "was", "eur")
    _wahl(pg, "von", "wk:gas")
    assert _satz(pg) == "Kosten Gas: 240,00 €." and pg.evaluate("() => el.shadowRoot.querySelector('#main [data-eba=was]').options.length") == 1
    _wahl(pg, "mit", "wk")
    assert "weniger als bei den weiteren Kosten" in _satz(pg)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_kachel_auf_heute(seite, g):
    pg = seite(g, stand(weitere=WEITERE))
    U.zeige(pg, "st")
    pg.wait_for_timeout(400)
    t = " ".join(_t(pg, '#main [data-n2k="kosten"]'))
    assert "225,76 €für Strom, bis heute" in t and "Weitere Kosten151,60 €" in t and "vor allem Gas 98,40 €, Unterwegs geladen 21,35 €" in t and "Alles zusammen377,36 €" in t and "Auto (BYD)" in t
    _klick(pg, '#main [data-n2k="kosten"] [data-act="n2ebgo"]')
    assert pg.evaluate("() => el._mdActive()") == "eb"


def test_entgangene_verguetung(seite):
    H = {**stand()["haus"], "entg": 12.3}
    pg = seite(d=stand(entg=True, haus=H))
    t = " ".join(_t(pg, "#main .n2eb"))
    assert "Entgangene Vergütung12,30 €" in t and "Akku geladen" in t and "35,04" in str(pg.evaluate("() => el.shadowRoot.querySelector('#main .n2eb sw-bilanz').werte.map((x) => x.wert)"))
    pg.evaluate("() => { const ws = el._hass.callWS, mk = window.__mkHass; window.__set = []; window.__mkHass = (s) => ({ ...mk(s), callWS: async (m) => (m.type === 'fenster_heizung/energiebuch_set' ? (window.__set.push(m.entg), { entg: m.entg }) : ws(m)) }); el.hass = window.__mkHass(window.__states); }")
    n = pg.evaluate("() => window.__eb.length")
    _klick(pg, '#main [data-act="n2ebentg"]')
    assert pg.evaluate("() => window.__set") == [False] and pg.evaluate("() => window.__eb.length") > n, "danach wird neu gerechnet"


def test_aufgehobener_monat_ohne_tage(seite):
    pg = seite(d=stand(tage=[{"d": "2026-12-01", "ok": True, "mon": True, "w": [120, 23, 0, 0.4, 10, 5, 67]}]))
    assert "Kosten pro Tag" not in " ".join(_t(pg, "#main .n2eb"))
    _klick(pg, '#main [data-act="n2ebrng"][data-k="year"]')
    assert "Kosten pro Monat" in " ".join(_t(pg, "#main .n2eb"))


def test_auswertung_ganze_zeit(seite):
    pg = _ausw(seite)
    _wahl(pg, "wann", "alle")
    assert pg.evaluate("() => { const m = window.__aw.at(-1); return [m.start, m.end, m.je]; }") == ["2020-01-01", "2026-12-20", "monat"]
    _wahl(pg, "je", "jahr")
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('.eba button').length") == 7


def test_bild_auch_ohne_geraetetyp(seite):
    d = stand()
    next(z for z in d["zeilen"] if z["id"] == "gs")["teile"] = [T("a", "Trockner", "", 17.6, 6.52), T("b", "Trockner", "trockner", 17.6, 6.52), T("c", "Unbekanntes Ding", "", 1, 0.4)]
    pg = seite(d=d)
    b = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .ebz.u')].slice(0, 3).map((e) => e.querySelector('i').innerHTML.replace(/id=\"[^\"]*\"|url\\([^)]*\\)/g, ''))")
    assert b[0] == b[1] != b[2], "wie in Modul 4 zählt ohne gewählten Typ der Name"


if __name__ == "__main__":
    print(json.dumps(stand(), ensure_ascii=False)[:200])
