"""next2: Modul 13 Batteriespeicher in der Schablone. v0.5: Betriebsarten, Steuerung, Einrichtung, Einstellungen-Blatt."""
from __future__ import annotations

import json
import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402
from test_batterie_logic import ALLE, L, lage  # noqa: E402

FE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "frontend"
GER = {"name": "Hyper 2000", "sicherung": "group800", "status": 10, "soc": 64, "min": 20, "rein": 0, "raus": 420, "sonne": 60, "laden": 0, "entladen": 360}


def stand(an=True, pruef=None, **k):
    P = L.pruefen(lage(**(pruef or {})))
    return {"cfg": L.sauber({"steuern": an}), "an": an, "bereit": L.bereit(P), "pruefung": P, "moeglich": L.moeglich(ALLE), "netz": None, "pause": None, "fehler": "", "ist": "auto", "op": "smart",
            "soll": "auto", "grund": "wahl", "soc": 64, "geraete": [GER], "p1": {"ent": "sensor.netzleistung_zendure", "w": 35}, "wallbox": True, **k}


MOCK = """(A) => { const [S, FEHLER] = A || [VORGABE, ""]; window.__bt = []; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { if (!m.type.startsWith('fenster_heizung/batterie_')) return alt(m); window.__bt.push(m); if (FEHLER && m.type.endsWith('_act')) throw { message: FEHLER }; return el._btD; }; return h; };
  el.hass = window.__mkHass(window.__states); try { el._mdState().on.bt = true; } catch (_) {} el._btD = S; el._mdActiveSet('bt'); el._render(); }""".replace("VORGABE", json.dumps(stand()))   # ohne Angaben: test_next2_bestaendig.py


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

    def neu(S, g="imac", fehler=""):
        ctx, pg, F = U.neue_seite(browser, g)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        M.einrichten(pg)
        pg.evaluate(MOCK, [S, fehler])
        pg.wait_for_timeout(400)
        offen.append((ctx, F))
        return pg
    yield neu
    for ctx, F in offen:
        ctx.close()
        assert not [f for f in F if "dwd.de" not in f], F


def _t(pg, s):
    return pg.evaluate("(s) => [...el.shadowRoot.querySelectorAll(s)].map((e) => e.textContent.replace(/\\s+/g, ' ').trim())", s)


def _klick(pg, s):
    pg.evaluate("(s) => el.shadowRoot.querySelector(s).click()", s)
    pg.wait_for_timeout(250)


def _acts(pg):
    return pg.evaluate("() => window.__bt.filter((m) => m.type.endsWith('_act')).map((m) => [m.act, m.daten])")


def test_seite_und_betriebsart_waehlen(seite):
    pg = seite(stand())
    assert "64 %" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2bt').getAttribute('satz')")
    B = pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => [x.titel, x.wert, x.vergleich])")
    assert B == [["Ladestand", "64", "Untergrenze 20 %"], ["Akku", "360", "entlädt"], ["Netz", "35", "Bezug"], ["Betriebsart", "Automatik", "von Modul 13"]]
    assert len(_t(pg, "#main .btm")) == 5 and "Automatik" in _t(pg, "#main .btm.on")[0]
    assert not _acts(pg)
    _klick(pg, '#main .btm[data-k="haus"]')
    _klick(pg, '#main [data-act="n2btst"]')
    assert _acts(pg) == [["modus", {"modus": "haus"}], ["steuern", {"an": False}]]


def test_steuerung_aus_sperrt_die_betriebsarten(seite):
    pg = seite(stand(an=False))
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .btm')].every((b) => b.disabled)")
    assert "Steuerung ist aus" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2bt').getAttribute('satz')")


def test_einrichtung_nennt_was_fehlt(seite):
    pg = seite(stand(an=False, pruef={"p1": {"ent": "sensor.power_actual", "da": False, "w": None}, "geraete": [{**GER, "sicherung": "unused", "status": 3}]}), fehler="Sicherungsgruppe fehlt")
    x = " ".join(_t(pg, "#main section.bteinr .n2per"))
    assert "sensor.power_actual" in x and "Sicherungsgruppe" in x
    _klick(pg, '#main [data-act="n2btst"]')
    assert any("Sicherungsgruppe fehlt" in t for t in _t(pg, "#main .n2peh.rot"))


def test_pause_netzladen_und_auto(seite):
    pg = seite(stand(pause={"t": 1797670000, "text": "Der Zendure Manager wurde von Hand umgestellt."}))
    _klick(pg, '#main [data-act="n2btweiter"]')
    assert _acts(pg) == [["weiter", {}]]
    pg = seite(stand(netz={"start": 1797670000, "bis": 1797698800, "ziel": 80, "w": 800}, soll="netz", grund="netz"))
    assert "Netzladen" in _t(pg, "#main .btm.on")[0]
    _klick(pg, '#main [data-act="n2btstopp"]')
    assert _acts(pg) == [["netz_stopp", {}]]
    pg = seite(stand(soll="halten", grund="auto_laedt"))
    assert any("Auto lädt" in t for t in _t(pg, "#main .n2peh"))


def test_einstellungen_blatt(seite):
    pg = seite(stand())
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite').dispatchEvent(new CustomEvent('sw-einstellungen', {bubbles:true, composed:true}))")
    pg.wait_for_timeout(300)
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsp"]')
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('sw-blatt.n2btb [data-btf=netz_ziel]'); s.value = '90'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    assert _acts(pg) == [["einstellen", {"auto_sperre": False, "netz_w": 800, "netz_ziel": 90}]]
    assert not pg.evaluate("() => el.shadowRoot.querySelector('sw-blatt.n2btb').offen")


def test_entwuerfe_als_reiter(seite):
    pg = seite(stand())
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.gatabs button')].map((b) => b.dataset.k)") == ["b", "d", "e", "fp"]
    _klick(pg, ".gatabs button[data-k=e]")
    assert pg.evaluate("() => el.shadowRoot.querySelector('.gatabs button.on').dataset.k") == "e"


def test_iphone_und_ohne_zendure(seite):
    pg = seite(stand(), "iphone")
    ok = "() => { const n = el.shadowRoot.querySelector('sw-modulseite.n2bt'); return n.scrollWidth <= n.clientWidth + 2; }"
    assert pg.evaluate(ok)
    pg = seite(stand(an=False, pruef={"manager": False}, geraete=[], soc=None, op=None, ist="", moeglich=[], p1={"ent": "", "w": None}), "iphone")
    assert any("HACS" in t for t in _t(pg, "#main .bteinr")) and pg.evaluate(ok)
