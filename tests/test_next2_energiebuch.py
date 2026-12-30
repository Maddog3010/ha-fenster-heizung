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
    tage = [{"d": f"2026-12-{i:02d}", "ok": True, "w": [6.0, 0.8, 0.7, 0.2, 2.0] if i % 3 else [0.0, 0.8, 0.7, 0.0, 2.0]} for i in range(1, 20)]
    return {"ok": True, "erster": "2026-11-15", "start": "2026-12-01", "end": "2026-12-20", "mehr": 0, "ohne": 0, "tage": tage,
            "haus": {"bez": 227.10, "ver": 1.34, "voll": 273.1, "imp": 653.0, "exp": 17.9, "use": 751.0, "est": 0.0, "nb": 16.9, "offen": 0.0},
            "zeilen": [{"id": "ev", "kwh": 362.2, "eur": 120.70, "teile": [T("BYD", "BYD", "", 362.2, 120.70)], "vor": 28.5},
                       {"id": "gs", "kwh": 62.29, "eur": 23.04, "teile": [T("sp", "Spülmaschine", "spuel", 30.7, 11.36), T("tr", "Trockner", "trockner", 17.2, 6.36), T("wm", "Waschmaschine", "wasch", 14.3, 5.29), T("lf", "Luftentfeuchter", "entf", 0.09, 0.03)]},
                       {"id": "ef", "kwh": 29.42, "eur": 10.88, "teile": [T("sensor.k", "Kühlschränke", "hd:fridge", 28.3, 10.47), T("sensor.z", "Zirkulationspumpe", "hd:pump", 1.12, 0.41)]},
                       {"id": "bt", "kwh": 16.9, "eur": 5.07, "teile": []}],
            "rest": {"kwh": 182.19, "eur": 67.41}, **k}


MOCK = """(d) => { const ws = el._hass.callWS, neu = async (m) => { if (m.type === 'fenster_heizung/energiebuch_get') { (window.__eb = window.__eb || []).push(m); if (window.__ebAntwort) return window.__ebAntwort; throw new Error('weg'); } return ws(m); };
  window.__ebAntwort = d; const mk = window.__mkHass; window.__mkHass = (s) => ({ ...mk(s), callWS: neu }); el.hass = window.__mkHass(window.__states); }"""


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


if __name__ == "__main__":
    print(json.dumps(stand(), ensure_ascii=False)[:200])
