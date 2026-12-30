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
from test_batterie_ki import K  # noqa: E402
from test_batterie_logic import ALLE, L, lage  # noqa: E402
from test_batterie_plan import P  # noqa: E402
from test_batterie_sparbuch import MT, S as SB  # noqa: E402

FE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "frontend"
GER = {"name": "Hyper 2000", "sicherung": "group800", "status": 10, "soc": 64, "min": 20, "rein": 0, "raus": 420, "sonne": 60, "laden": 0, "entladen": 360}


LAGE = {"tage": [{"temp": 4.0, "himmel": "wechselhaft", "pv_roh": 2.0, "pv": 1.6, "pv_tage": 9, "mehr": 0.0, "last": 8.7}, {"temp": 1.0, "himmel": "trüb", "pv_roh": 1.4, "pv": .9, "pv_tage": 12, "mehr": 1.1, "last": 9.8}],
        "temp_tage": 24, "temp_noetig": 14, "cap": 1.8, "cap_nenn": 1.92, "gemessen": 1.8, "messungen": 7, "min": 15, "nutzbar": 1.53, "reserve": 0, "sturm": False}


def ki(**k):
    return {"max": False, "quellen": [], "ent": "", "name": "", "laeuft": False, "fehler": "", "heute": 0, "plan": None, "vorschlag": None, "notizen": [], "gilt": False, "zugang": None, **k}


def stand(an=True, pruef=None, kicfg=None, **k):
    P = L.pruefen(lage(**(pruef or {})))
    return {"cfg": {**L.sauber({"steuern": an}), "ki": K.sauber(kicfg)}, "lage": LAGE, "ki": ki(), "plan_ohne": None, "an": an, "bereit": L.bereit(P), "pruefung": P, "moeglich": L.mit_plan(L.moeglich(ALLE)), "weg": 0, "netz": None, "pause": None, "fehler": "", "ist": "auto", "aus": False, "treiber": {"id": "zendure", "name": "Zendure", "steller": "Der Zendure Manager", "zendure": True},
            "soll": "auto", "grund": "wahl", "soc": 64, "plan": None, "plan_fehlt": [], "plan_aus": None, "geraete": [GER], "p1": {"ent": "sensor.netzleistung_zendure", "w": 35}, "wallbox": True, "auto": None, "an_wen": ["notify.mobile_app_iphone"], **k}


MOCK = """(A) => { const [S, FEHLER] = A || [VORGABE, ""]; window.__bt = []; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { if (!m.type.startsWith('fenster_heizung/batterie_')) return alt(m); window.__bt.push(m); if (m.zeit) return (window.__sb || {})[m.zeit] || null; if (FEHLER && m.type.endsWith('_act')) throw { message: FEHLER }; return el._btD; }; return h; };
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

    def neu(S, g="imac", fehler="", tab="jetzt"):
        ctx, pg, F = U.neue_seite(browser, g)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        M.einrichten(pg)
        pg.evaluate("(t) => { el._btTab = t; }", tab)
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


def _blatt(pg, seite=""):
    """Einstellungen öffnen und ein Thema antippen."""
    pg.evaluate("() => el._act('btxopen', document.createElement('button'))")
    pg.wait_for_timeout(300)
    if seite:
        _klick(pg, f'sw-blatt.n2btb [data-act="n2btse"][data-k="{seite}"]')


def _acts(pg):
    return pg.evaluate("() => window.__bt.filter((m) => m.type.endsWith('_act')).map((m) => [m.act, m.daten])")


def test_seite_und_betriebsart_waehlen(seite):
    pg = seite(stand())
    assert "64 %" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2bt').getAttribute('satz')")
    B = pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => [x.titel, x.wert, x.vergleich])")
    assert B == [["Ladestand", "64", "Untergrenze 20 %"], ["Akku", "360", "entlädt"], ["Netz", "35", "Bezug"], ["Betriebsart", "Automatik", "von Modul 13"]]
    assert len(_t(pg, "#main .btm")) == 6 and "Automatik" in _t(pg, "#main .btm.on")[0]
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
    assert [x.split("›")[0] for x in _t(pg, "sw-blatt.n2btb button.be b")] == ["Netzladen und Sparen", "Akku", "Auto", "Womit gerechnet wird", "Meldungen", "Verbindung"]
    assert "Ab 5 ct Vorteil, 800 W bis 80 %" in _t(pg, "sw-blatt.n2btb button.be")[0]
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k="auto"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsp"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k=""]')
    assert "Akku darf auch das Auto versorgen" in " ".join(_t(pg, "sw-blatt.n2btb button.be"))                    # noch nicht gespeichert, steht aber schon da
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k="netz"]')
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('sw-blatt.n2btb [data-btf=netz_ziel]'); s.value = '90'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btwi"][data-k="schonen"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    assert _acts(pg) == [["einstellen", {"auto_sperre": False, "auto_netz": False, "melden": {"an": True, "fertig": False, "to": []}, "netz_w": 800, "netz_ziel": 90, "treiber": "zendure", "eigen": {"name": "", "arten": {}}, "preis": {"vorteil": 5, "wirk": 80, "wirk_art": "auto", "raus_w": 3000},
                                         "wissen": {"wetter": True, "messen": True, "prognose": True, "schonen": False, "negativ": True}, "reserve": {"an": False, "pct": 15, "sturm": 40}, "groesse": {"art": "auto", "kwh": 0}, "kauf": 0}]]
    assert not pg.evaluate("() => el.shadowRoot.querySelector('sw-blatt.n2btb').offen")


def _waehle(pg, q, v):
    pg.evaluate("([q, v]) => { const s = el.shadowRoot.querySelector('sw-blatt.n2btb ' + q); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }", [q, v])
    pg.wait_for_timeout(150)


VERLUST = {"wirk": None, "laden": None, "akku": None, "entladen": None, "kwh": 12.0, "noetig": 28.8}


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_wann_lohnt_sich_netzladen(seite, g):
    S = plan("plan")
    S["lage"] = {**LAGE, "wirk": 80, "verlust": VERLUST}
    pg = seite(S, g)
    _blatt(pg, "netz")
    x = " ".join(_t(pg, "sw-blatt.n2btb .beg"))
    assert "Wird gemessen, bisher 12 von etwa 29 kWh. Bis dahin gelten 20 %" in x and "Automatisch" in x
    assert [t.split(" ct")[0][-2:] for t in _t(pg, "sw-blatt.n2btb .ber b")] == ["16", "20", "25"] and "+ Verlust 4 ct" in x and "Vom Preis her lohnt es sich. Danach kostet Strom bis zu 41 ct" in x
    _waehle(pg, "[data-btp=vorteil]", "15")
    assert "35 ct" in _t(pg, "sw-blatt.n2btb .ber .z")[0]
    _waehle(pg, "[data-btw]", "70")
    assert "38 ct" in _t(pg, "sw-blatt.n2btb .ber .z")[0] and "kommen 7 wieder heraus" in " ".join(_t(pg, "sw-blatt.n2btb .be"))
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('sw-blatt.n2btb .beg')].every((n) => n.scrollWidth <= n.clientWidth + 2)")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    assert _acts(pg)[0][1]["preis"] == {"vorteil": 15, "wirk": 70, "wirk_art": "selbst", "raus_w": 3000}


def test_verlust_gemessen(seite):
    S = plan("plan")
    S["lage"] = {**LAGE, "wirk": 82, "verlust": {**VERLUST, "wirk": 82, "laden": 94, "akku": 95, "entladen": 92, "kwh": 61}}
    pg = seite(S)
    _blatt(pg, "netz")
    x = " ".join(_t(pg, "sw-blatt.n2btb .beg"))
    assert "Von 10 geladenen kWh kommen 8,2 wieder heraus" in x and "Gemessen, 18 %" in x and "Beim Laden 6 %, im Akku 5 %, beim Entladen 8 %." in x
    S["lage"]["verlust"] = {**VERLUST, "unklar": True}
    pg = seite(S)
    _blatt(pg, "netz")
    assert "passen nicht zusammen, deshalb gelten 20 %" in " ".join(_t(pg, "sw-blatt.n2btb .be"))


@pytest.mark.parametrize("g", ["imac", "ipad", "iphone"])
def test_reiter_und_laenge(seite, g):
    """Jeder Reiter zeigt nur sein Thema und bleibt deutlich kürzer als früher alles zusammen."""
    pg = seite(ki_plan(), g)
    pg.evaluate(SETZE_V, buch())
    pg.wait_for_timeout(400)
    assert _t(pg, "#main .rbt button") == ["Jetzt", "Plan", "Sparbuch", "KI"]
    for k, da, weg in (("jetzt", ".btnx .btjn", ".btzt"), ("plan", ".btzt", ".btm"), ("spar", ".sbb", ".btm"), ("ki", ".btki", ".sbb"), ("jetzt", ".btm", ".btki")):
        _klick(pg, f'#main .rbt [data-k="{k}"]')
        assert _t(pg, f"#main {da}") and not _t(pg, f"#main {weg}"), k
        h = pg.evaluate("() => { const n = el.shadowRoot.querySelector('.n2bt'); return [n.getBoundingClientRect().height, n.scrollWidth - n.clientWidth]; }")
        assert h[0] < (2350 if g == "iphone" else 1700) and h[1] <= 2, (k, h)
    x = _t(pg, "#main .btheu")[0]
    assert "31 ct" in x and "+11 ct" in x and "14,82 €" in x
    assert "Claude Haiku hat geplant" in _t(pg, "#main .btnx .pnh")[0]
    assert not _acts(pg)


def test_vorschlag_und_stoerung_auf_jedem_reiter(seite):
    S = ki_plan()
    S["ki"] = {**S["ki"], "vorschlag": S["ki"]["plan"], "plan": None, "gilt": False}
    pg = seite(S)
    assert "Die KI hat einen Vorschlag" in " ".join(_t(pg, "#main .btnx .n2peh")) and pg.evaluate("() => !!el.shadowRoot.querySelector('#main .rbt .btneu')")
    _klick(pg, '#main .btnx .n2peh [data-k="ki"]')
    assert _t(pg, "#main .btkv")
    S = plan("plan", pause={"t": 1797670000, "text": "Von Hand umgestellt."})
    for t in ("jetzt", "plan", "spar"):
        pg = seite(S, tab=t)
        assert any("Pausiert seit" in x for x in _t(pg, "#main .n2peh")), t


def test_ki_aus_der_uebersicht(seite):
    """Änderungen aus verschiedenen Themen werden zusammen gespeichert."""
    S = plan("plan", ki=ki(max=True), kicfg={"an": "vorschlag"})
    pg = seite(S)
    _blatt(pg, "akku")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btre"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k=""]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k="ki"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_wi"][data-k="zuhause"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_save"]')
    d = _acts(pg)[-1][1]
    assert d["reserve"]["an"] is True and d["ki"]["wissen"]["zuhause"] is True and d["ki"]["an"] == "vorschlag"


def test_iphone_und_ohne_zendure(seite):
    pg = seite(stand(), "iphone")
    ok = "() => { const n = el.shadowRoot.querySelector('sw-modulseite.n2bt'); return n.scrollWidth <= n.clientWidth + 2; }"
    assert pg.evaluate(ok)
    pg = seite(stand(an=False, pruef={"manager": False}, geraete=[], soc=None, ist="", moeglich=[], p1={"ent": "", "w": None}), "iphone")
    assert any("HACS" in t for t in _t(pg, "#main .bteinr")) and pg.evaluate(ok)


AKKU = """() => { const S = window.__states; const st = (e, s, a) => { S[e] = { entity_id: e, state: s, attributes: a, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z' }; };
  st('select.akku_modus', 'Eigenverbrauch', { friendly_name: 'Akku Betriebsmodus', options: ['Eigenverbrauch', 'Laden', 'Stopp'] }); st('number.akku_leistung', '0', { friendly_name: 'Akku Ladeleistung', unit_of_measurement: 'W' });
  st('script.akku_halten', 'off', { friendly_name: 'Akku halten' }); st('light.flur', 'on', { friendly_name: 'Akku-Licht' }); el.hass = window.__mkHass(S); }"""


def _zuordnen(pg, art, eid):
    _klick(pg, f'sw-blatt.n2btb [data-act="n2btwn"][data-k="{art}"]')
    _klick(pg, f'sw-blatt.n2btb [data-act="n2btwe"][data-k="{eid}"]')


def _oeffnen(pg):
    pg.evaluate(AKKU)
    pg.evaluate("() => el._act('btxopen', document.createElement('button'))")
    pg.wait_for_timeout(300)
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k="verbindung"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2bttr"][data-k="eigen"]')


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_anderer_speicher_zuordnen(seite, g):
    pg = seite(stand(), g)
    _oeffnen(pg)
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btwn"][data-k="auto"]')
    x = " ".join(_t(pg, "sw-blatt.n2btb .btql .raz"))
    assert "select.akku_modus" in x and "light.flur" not in x                 # nur was sich stellen lässt
    pg.evaluate("() => { const i = el.shadowRoot.querySelector('sw-blatt.n2btb [data-btq]'); i.value = 'ladeleist'; i.dispatchEvent(new Event('input', { bubbles: true })); }")
    assert len(_t(pg, "sw-blatt.n2btb .btql .raz")) == 1
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btwz"]')
    _zuordnen(pg, "auto", "select.akku_modus")
    _zuordnen(pg, "halten", "script.akku_halten")
    _zuordnen(pg, "netz", "number.akku_leistung")
    _zuordnen(pg, "netz", "select.akku_modus")
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('sw-blatt.n2btb [data-bts=\"netz|1\"]'); s.value = 'Laden'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    assert any("geht die Steuerung aus" in t for t in _t(pg, "sw-blatt.n2btb .n2peh"))
    assert pg.evaluate("() => { const b = el.shadowRoot.querySelector('sw-blatt.n2btb .pnfr'); return b.scrollWidth <= b.clientWidth + 2; }")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    a, d = _acts(pg)[0]
    assert a == "einstellen" and d["treiber"] == "eigen" and d["eigen"]["arten"] == {
        "auto": [{"e": "select.akku_modus", "v": "Eigenverbrauch"}], "halten": [{"e": "script.akku_halten", "v": "run"}],
        "netz": [{"e": "number.akku_leistung", "v": "w"}, {"e": "select.akku_modus", "v": "Laden"}]}
    assert L.eigen_sauber(d["eigen"])["arten"] == d["eigen"]["arten"]           # das Backend nimmt es genau so an


def test_seite_mit_anderem_speicher(seite):
    pg = seite(stand(treiber={"id": "eigen", "name": "LUNA", "steller": "Der Speicher „LUNA“", "zendure": False}, moeglich=["auto", "halten", "netz"],
                     geraete=[{"name": "LUNA", "soc": 64, "min": None, "rein": None, "raus": None, "sonne": None, "laden": 900, "entladen": 0}]))
    assert len(_t(pg, "#main .btz .raz")) == 1 and "900 W" in _t(pg, "#main .btz .raz")[0]
    assert "noch nicht zugeordnet" in _t(pg, '#main .btm[data-k="pv"]')[0]
    assert "Zendure" not in " ".join(_t(pg, "#main section.card"))


def plan(modus="auto", ein=None, **k):
    t0 = 1797667200 // 3600 * 3600                                                # Sa 19.12.2026, 9 Uhr (feste Zeit der Testseite)
    ct = [31, 29, 27, 25, 24, 26, 30, 36, 42, 44, 40, 34, 30, 27, 25, 19, 17, 16, 17, 19, 27, 38, 41, 36, 31, 28, 26, 25, 27, 32]
    last = [.25, .22, .2, .2, .2, .25, .4, .55, .5, .4, .4, .45, .6, .5, .4, .4, .5, .7, .9, .95, .8, .6, .45, .3]
    p = P.planen({"jetzt": t0 + 600, "preise": [(t0 + i * 3600, float(c)) for i, c in enumerate(ct)], "pv": {t0 + i * 3600: v for i, v in enumerate([.3, .9, 1.4, 1.5, 1.1, .5, .1])}, "last": dict(enumerate(last)), "uhr": lambda t: (9 + (t - t0) // 3600) % 24,
                  "soc": 40, "cap": 5.76, "min": 20, "ziel": 80, "lade": 1.2, "raus": .8, "wirk": .8, "vorteil": 5, "ladepv": 1.2, "pvhalt": True, **(ein or {})})
    s = stand(plan={"t": t0, "fest": False, "sonne": True, "gelernt": True, **p}, **{"soc": 40, **k})
    s["cfg"]["modus"] = modus
    return s


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_zeitleiste_als_vorschau(seite, g):
    S = plan()
    assert {"sonne", "netz", "halten", "entladen"} <= {x["art"] for x in S["plan"]["phasen"]}
    pg = seite(S, g, tab="plan")
    Z = [x["art"] if x["art"] in ("sonne", "netz", "entladen") else "wartet" for x in S["plan"]["phasen"]]
    n, k = sum(a != b for a, b in zip([None, *Z], Z)), len(S["plan"]["kurve"])                      # gleiche Zustände hintereinander sind ein Abschnitt
    assert len(_t(pg, "#main .btzr.band > span")) == n and len(_t(pg, "#main .btzr.ct > button")) == k
    assert [x.lstrip("€") for x in _t(pg, "#main .btzk b")] == ["Was tut der Akku?", "Was kostet Strom?", "Wie voll ist der Akku?"] and "versorgt er das Haus morgen ab" in _t(pg, "#main .btkern")[0]
    _klick(pg, "#main .btzr.ct > button:nth-of-type(10)")
    assert "18 bis 19 Uhr" in _t(pg, "#main .btzi")[0] and "44,0 ct" in _t(pg, "#main .btzi")[0]
    assert "Vorschau" in _t(pg, "#main .btpl .pnh")[0] and "Vorteil gegen Automatik" in _t(pg, "#main .btpl")[0] and not _t(pg, '#main [data-act="n2btweg"]')
    assert pg.evaluate("() => { const n = el.shadowRoot.querySelector('.btpl'); return n.scrollWidth <= n.clientWidth + 2; }")
    _klick(pg, "#main .btein")
    assert _acts(pg) == [["modus", {"modus": "plan"}]]


def test_spar_automatik_an(seite):
    S = plan("plan")
    pg = seite(S)
    assert "Sparpilot" in _t(pg, "#main .btm.on")[0] and "Der Sparpilot steuert" in _t(pg, "#main .btpl .pnh")[0] and not _t(pg, "#main .btein")
    B = pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte'))[3]")
    assert B["wert"] == "Sparen"
    x = next(x for x in S["plan"]["phasen"] if x["art"] in ("netz", "halten"))
    _klick(pg, '#main [data-act="n2btweg"]')
    assert _acts(pg) == [["auslassen", {"s": x["s"], "e": x["e"]}]]


def test_plan_hinweise(seite):
    pg = seite(plan("plan", an=False), tab="plan")
    assert any("Steuerung eingeschaltet" in t for t in _t(pg, "#main .btpl .n2peh"))
    pg = seite(plan("plan", plan_aus=1797720000), tab="plan")
    assert any("Mitternacht" in t for t in _t(pg, "#main .btpl .n2peh"))
    _klick(pg, '#main .btpl [data-act="n2btfrei"]')
    assert _acts(pg) == [["plan_frei", {}]]
    pg = seite(plan("plan", weg=120), tab="plan")
    assert any("2 Stunden werden ausgelassen" in t for t in _t(pg, "#main .btpl .n2peh"))
    pg = seite(stand(plan_fehlt=["Strompreise je Stunde. Einrichten in Modul 14 mit einem dynamischen Tarif."]), tab="plan")
    assert any("Modul 14" in t for t in _t(pg, "#main .btpl .n2per"))
    S = plan()
    S["plan"]["fest"] = True
    pg = seite(S, tab="plan")
    assert not _t(pg, "#main .btzr.ct") and "den ganzen Tag gleich" in _t(pg, "#main .btpl")[0]


def buch(voll=True):
    """Ein Monat im Sparbuch, wie ihn das Backend liefert. Heute ist der 19.12.2026 (feste Zeit der Testseite)."""
    b = SB.Sparbuch()
    ak, opt = [42, 60, 35, 71, 58, 29, 66, 80, 40, 51, 38, 69, 74, 33, 45, 62, 29, 72, 20], [31, 12, 44, 8, 25, 52, 18, 5, 38, 29, 41, 15, 9, 47, 33, 22, 55, 13, 11]
    t = "w" * 4 + "n" * 16 + "w" * 4 + "h" * 16 + "s" * 16 + "w" * 12 + "h" * 24 + "w" * 4
    ve = [None] * 96
    for q in range(96):
        ve[q] = round(-24 * min(1, max(0, q - 4) / 16) + 46 * min(1, max(0, q - 24) / 16) + 52 * min(1, max(0, q - 68) / 24), 1)
    va = [round(45 * min(1, max(0, q - 68) / 24), 1) for q in range(96)]
    for i in range(19 if voll else 1):
        d, a, o = (i + 1, ak[i], opt[i]) if voll else (19, 2, -1)
        heute = d == 19
        b.tage[f"2026-12-{d:02d}"] = {"e": float(a + o), "a": float(a), "netz": 412.0, "ws": a * 1.0, "wn": o * 1.0, "m": {"P": 60000.0, "A": 21600.0, "L": 4800.0} if not heute else {"P": 34800.0}, "t": t if not heute else t[:38].ljust(96),
                                      "b": ("P" * 68 + "L" * 6 + "P" * 22) if not heute else ("P" * 38).ljust(96), "ve": ve if not heute else ve[:38] + [None] * 58, "va": va if not heute else va[:38] + [None] * 58}
    geld = {f"2026-{m:02d}-15": v for m, v in enumerate((210, 540, 1180, 1620, 1890, 1960, 1990, 2000, 1900, 1850, 1910), 1)} if voll else {}
    E = {"sonne": 18.6, "netz": 6.8, "raus": 17.5}
    x = lambda z, k: {**b.auszug(z, k, geld, "2026-12-19", MT), "heute": "2026-12-19", "energie": E, "kauf": 1050 if voll else 0, "alles": sum(geld.values()) + sum(v["e"] for v in b.tage.values())}  # noqa: E731
    return {"tag": x("tag", "2026-12-18" if voll else "2026-12-19"), "monat": x("monat", "2026-12"), "jahr": x("jahr", "2026")}


SETZE_V = "(d) => { window.__sb = d; el._btS = null; el._render(); }"


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_sparbuch(seite, g):
    pg = seite(stand(), g, tab="spar")
    pg.evaluate(SETZE_V, buch())
    pg.wait_for_timeout(300)
    passt = "() => { const n = el.shadowRoot.querySelector('.btsb'); return n.scrollWidth <= n.clientWidth + 2; }"
    x = _t(pg, "#main .btsb")[0]
    assert "Im Dezember hast du bisher" in x and "davon kommen von der Optimierung" in x and "Sparpilot" in x and "Was hat der Akku getan?" in x and pg.evaluate(passt)
    assert len(_t(pg, "#main .sbb .pl > button")) == 31 and len(_t(pg, "#main .sbr .sbz")) == 7
    _klick(pg, '#main [data-act="n2bts_t"][data-k="2026-12-18"]')
    assert "Freitag, 18. Dezember: 85 ct gespart, davon 13 ct" in _t(pg, "#main .btsb .btzi")[0]
    _klick(pg, '#main [data-act="n2bts_auf"]')
    x = _t(pg, "#main .btsb")[0]
    assert "Am Freitag, 18. Dezember hast du 85 ct gespart." in x and "Billig gekauft, teuer vermieden" in x and "ohne Akku 4,97" in x and "ganzes Haus mit Akku-Laden" in x and len(_t(pg, "#main .sbl path")) == 2 and pg.evaluate(passt)
    _klick(pg, '#main [data-act="n2bts_z"][data-k="jahr"]')
    x = _t(pg, "#main .btsb")[0]
    assert len(_t(pg, "#main .sbb .pl > button")) == 12 and "Akku bezahlt" in x and "von 1.050 €" in x and pg.evaluate(passt)
    assert pg.evaluate("() => window.__bt.filter((m) => m.zeit).map((m) => m.zeit + m.k)") == ["monat2026-12", "tag2026-12-18", "jahr2026"] and not _acts(pg)
    _klick(pg, '#main [data-act="n2bts_z"][data-k="tag"]')
    _klick(pg, '#main [data-act="n2bts_w"][data-k="-1"]')
    assert pg.evaluate("() => window.__bt.filter((m) => m.zeit).pop().k") == "2026-12-17"


def test_sparbuch_am_ersten_tag_und_leer(seite):
    pg = seite(stand(), tab="spar")
    pg.evaluate(SETZE_V, buch(False))
    pg.wait_for_timeout(300)
    x = _t(pg, "#main .btsb")[0]
    assert "hast du bisher 1 ct gespart. Ohne Optimierung wären es 2 ct gewesen." in x                # auch ein Nachteil steht da
    assert sum(pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.sbb button')].map((b) => +b.disabled)")) == 30
    pg.evaluate(SETZE_V, {"monat": {**buch()["monat"], "seit": ""}})
    pg.wait_for_timeout(300)
    assert "Noch keine Werte" in _t(pg, "#main .btsb")[0]


def test_womit_er_rechnet(seite):
    S = plan("plan")
    pg = seite(S, "iphone", tab="plan")
    x = _t(pg, "#main .btwi")[0]
    assert "Trüb, 1 °C" in x and "0,9 kWh" in x and "aus 12 Tagen gelernt" in x and "1,1 kWh mehr" in x and "1,53 kWh" in x and "gemessen" in x and not _t(pg, "#main .btwi .sw")
    _klick(pg, '#main [data-act="n2btze"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btwi"][data-k="wetter"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    A = _acts(pg)
    assert A[0][1]["wissen"]["wetter"] is False and A[0][1]["wissen"]["messen"] is True
    S["lage"] = {**LAGE, "tage": [{**LAGE["tage"][0]}, {"temp": None, "himmel": "", "pv_roh": 0, "pv": 0, "pv_tage": 0, "mehr": 0, "last": None}], "gemessen": None, "messungen": 1, "temp_tage": 3, "sturm": True, "reserve": 40}
    pg = seite(S, tab="plan")
    x = _t(pg, "#main .btwi")[0]
    assert "Sturmwarnung" in x and "3 von 14 Tagen" in x and "1 von 3 Messungen" in x and "heute" in x


def test_ki_ohne_max(seite):
    pg = seite(plan("plan"), tab="ki")
    assert "Mit Sponsor Max" in _t(pg, "#main .btki")[0] and not _t(pg, "#main .btki button")


def ki_plan(**k):
    S = viertel()
    A = {int(x["s"]): "halten" if 80 <= i < 88 else x["art"] for i, x in enumerate(S["plan"]["kurve"])}
    t0 = S["plan"]["t"]
    P2 = P.bewerten(viertel_ein(), A)
    p = {"t": t0 + 300, "satz": "Morgen ist Feiertag, der Akku versorgt euch später am Vormittag.", "gruende": [{"t": "Ab 7 Uhr statt ab 5 Uhr ins Haus", "u": "Am Feiertag steht ihr vermutlich später auf."}], "anlass": "neue Strompreise", "wer": "Claude Haiku", "spart": P2["spart"], "ohne": S["plan"]["spart"]}
    K0 = ki(**{"max": True, "quellen": [{"id": "ai_task.claude", "name": "Claude Haiku", "da": True}], "name": "Claude Haiku", "heute": 2, "plan": p, "gilt": True, **k})
    return {**S, "cfg": {**S["cfg"], "ki": K.sauber({"an": "plant"})}, "plan_ohne": {"phasen": S["plan"]["phasen"], "spart": S["plan"]["spart"]}, "plan": {**S["plan"], **P2, "ki": True}, "ki": K0}


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_ki_plant(seite, g):
    S = ki_plan(notizen=[{"id": "1.5", "t": 0, "text": "Am Samstag kommen <acht> Gäste", "verstanden": "3 kWh mehr", "bis": "2026-12-20"}])
    pg = seite(S, g, tab="ki")
    x = _t(pg, "#main .btki")[0]
    assert "Morgen ist Feiertag" in x and "Warum plant sie anders?" in x and "Heute 2 von 6 Anfragen" in x and "Verstanden: 3 kWh mehr" in x and "<acht>" in x and len(_t(pg, "#main .btki .sbz")) == 2
    pg.evaluate("() => { el.shadowRoot.querySelector('[data-btsag]').value = 'Heute wird gebacken'; }")
    _klick(pg, '#main [data-act="n2btk_sagen"]')
    _klick(pg, '#main [data-act="n2btk_weg"]')
    _klick(pg, '#main [data-act="n2btk_fragen"]')
    assert _acts(pg) == [["ki_sagen", {"text": "Heute wird gebacken"}], ["ki_vergessen", {"id": "1.5"}], ["ki_fragen", {}]]
    assert pg.evaluate("() => { const n = el.shadowRoot.querySelector('.btki'); return n.scrollWidth <= n.clientWidth + 2; }")


def test_ki_vorschlag_und_fehler(seite):
    S = ki_plan()
    S["ki"] = {**S["ki"], "vorschlag": S["ki"]["plan"], "plan": None, "gilt": False, "fehler": "Guthaben leer"}
    pg = seite(S, tab="ki")
    assert "Gerade gilt der Plan ohne KI. Guthaben leer" in " ".join(_t(pg, "#main .btki .n2peh"))
    _klick(pg, '#main [data-act="n2btk_ja"]')
    _klick(pg, '#main [data-act="n2btk_nein"]')
    assert [a for a, _ in _acts(pg)] == ["ki_ja", "ki_nein"]


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_ki_einrichten(seite, g):
    S = plan("plan", ki=ki(max=True))
    pg = seite(S, g, tab="ki")
    _klick(pg, '#main [data-act="n2btk_blatt"]')
    x = " ".join(_t(pg, "sw-blatt.n2btb .btsn"))
    assert "Anthropic" in x and "Free und Pro enthalten diesen Zugang nicht" in x and pg.evaluate("() => [...el.shadowRoot.querySelectorAll('sw-blatt.n2btb a')].every((a) => a.rel.includes('noopener') && /^(https:|\\/config)/.test(a.getAttribute('href')))")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_tab"][data-k="gpt"]')
    assert "OpenAI" in " ".join(_t(pg, "sw-blatt.n2btb .btsn"))
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_tab"][data-k="abo"]')
    x = " ".join(_t(pg, "sw-blatt.n2btb .btsn"))
    assert "Model Context Protocol" in x or "Einschalten" in x
    assert "sparpilot_plan" in x
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_wi"][data-k="zuhause"]')
    assert pg.evaluate("() => { const b = el.shadowRoot.querySelector('sw-blatt.n2btb'); return [...b.querySelectorAll('.btsn')].every((n) => n.scrollWidth <= n.clientWidth + 2); }")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_save"]')
    k = _acts(pg)[-1][1]["ki"]
    assert k["weg"] == "abo" and k["wissen"]["zuhause"] is True and k["wissen"]["kalender"] is False


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_claude_zugang_einschalten(seite, g):
    """Die Adresse gibt es erst, wenn der Zugang wirklich angeboten wird. Sonst scheitert Claude nach der Anmeldung."""
    Z = {"url": "https://ha.test.ts.net", "adresse": "https://ha.test.ts.net/api/mcp/sparpilot", "server": True, "frei": True, "mehr": False, "bereit": False, "besucht": None}
    text = lambda pg: " ".join(_t(pg, "sw-blatt.n2btb .btsn") + _t(pg, "sw-blatt.n2btb .n2peh"))  # noqa: E731
    auf = lambda S: (lambda pg: (_klick(pg, '#main [data-act="n2btk_blatt"]'), pg)[1])(seite(S, g, tab="ki"))  # noqa: E731
    S = plan("plan", ki=ki(max=True, zugang=Z))
    pg = auf(S)
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_tab"][data-k="abo"]')
    assert "/api/mcp/sparpilot" not in text(pg) and "erscheint, sobald" in text(pg)
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btk_frei"]')
    k = _acts(pg)[-1][1]["ki"]
    assert k["weg"] == "abo" and k["an"] == "vorschlag" and pg.evaluate("() => !!el.shadowRoot.querySelector('sw-blatt.n2btb')")
    S = plan("plan", ki=ki(max=True, zugang={**Z, "bereit": True}))
    S["cfg"]["ki"] = {**S["cfg"]["ki"], "an": "vorschlag", "weg": "abo"}
    pg = auf(S)
    assert "/api/mcp/sparpilot" in text(pg) and "Administrator" in text(pg) and "Server antwortet nicht" in text(pg)
    S["ki"]["zugang"]["besucht"] = 1798269484
    pg = auf(S)
    assert "Verbunden. Claude war zuletzt" in text(pg) and "Server antwortet nicht" not in text(pg)


def test_groesse_reserve_und_kaufpreis_einstellen(seite):
    pg = seite(stand())
    _blatt(pg, "akku")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btgr"][data-k="selbst"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btre"]')
    pg.evaluate("() => { for (const [q, v] of [['[data-btg]', '1,92'], ['[data-btkauf]', '1.050'], ['[data-btr=pct]', '20']]) { const s = el.shadowRoot.querySelector('sw-blatt.n2btb ' + q); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); } }")
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    d = _acts(pg)[0][1]
    assert d["groesse"] == {"art": "selbst", "kwh": 1.92} and d["kauf"] == 1050 and d["reserve"] == {"an": True, "pct": 20, "sturm": 40}


@pytest.mark.parametrize("g", ["fire", "ipad"])
@pytest.mark.parametrize(("t", "sel"), [("now", ".tm2bt .btm"), ("plan", ".tm2bt .btzr.soc svg"), ("hist", ".tm2bt .sbb button")])
def test_tablet_modus(seite, g, t, sel):
    pg = seite(plan(), g)
    pg.evaluate(SETZE_V, buch())
    pg.evaluate("(t) => { el._tmOn = () => true; el._tmView = 'bt'; el._tm2Tab = () => t; el._render(); }", t)
    pg.wait_for_timeout(400)
    assert pg.evaluate("(s) => !!el.shadowRoot.querySelector(s)", sel)
    r = pg.evaluate("() => { const n = el.shadowRoot.querySelector('.tm2bt'); return [n.scrollHeight - n.clientHeight, n.scrollWidth - n.clientWidth]; }")
    assert r[0] <= 2 and r[1] <= 2, r                                             # ohne Scrollen auf eine Seite
    assert "Entwicklung" not in " ".join(_t(pg, ".tmbody"))


def test_tablet_optik_und_bedienung(seite):
    """Gleiche Bausteine wie die anderen Tablet-Module: Kopfband mit Werten, Szene, Summenkacheln, Kacheln der Betriebsart."""
    pg = seite(stand(), "fire")
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'bt'; el._tm2Tab = () => 'now'; el._render(); }")
    pg.wait_for_timeout(400)
    assert _t(pg, ".tm2h .tm2hc i") == ["Akku64 %", "Entlädt360 W", "Netz35 W"]
    assert len(_t(pg, ".tm2bt .tm2sum")) == 4 and "64 %" in _t(pg, ".tm2bt .tm2evbadge")[0]
    assert "360 W" in _t(pg, ".tm2bt [data-tm2ch=btsc] svg")[0]
    assert len(_t(pg, ".tm2bt .btm svg")) == 12 and "Automatik" in _t(pg, ".tm2bt .btm.sel")[0]
    _klick(pg, '.tm2bt .btm[data-k="haus"]')
    assert _acts(pg) == [["modus", {"modus": "haus"}]]
    _klick(pg, '.tm2bt [data-g="btxopen"]')
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => { const b = el.shadowRoot.querySelector('sw-blatt.n2btb'); return b && b.offen; }")


# Der Stand kommt wie in echt über das Abo, nicht vorgegeben
ABO = """([S, ART]) => { window.__bt = []; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { if (m.type !== 'fenster_heizung/batterie_get') return alt(m); window.__bt.push(m); if (ART === 'tot') throw { message: 'Unbekannt' }; return m.zeit ? null : S; };
  h.connection = { ...(h.connection || {}), addEventListener() {}, subscribeMessage: async (cb, m) => { if (m.modul === 'batterie' && ART === 'abo') setTimeout(() => cb({ modul: 'batterie', nr: 1, daten: S }), 50); return () => {}; } }; return h; };
  sessionStorage.removeItem('sw-n2-abo-batterie'); el._btD = null; el._btAb = null; el.hass = window.__mkHass(window.__states); el._mdState().on.bt = true; el._mdActiveSet('bt'); el._render(); }"""


@pytest.mark.parametrize(("art", "warte"), [("abo", 700), ("frage", 5600), ("tot", 5600)])
def test_stand_kommt_an(seite, art, warte):
    pg = seite(stand())
    pg.evaluate(ABO, [stand(), art])
    pg.wait_for_timeout(warte)
    if art == "tot":
        assert "antwortet nicht" in " ".join(_t(pg, "#main .card.empty"))
    else:
        assert len(_t(pg, "#main .btm")) == 6


@pytest.mark.parametrize("weg", ["speicher", "abo"])
def test_plan_einer_aelteren_version_stuerzt_nicht_ab(seite, weg):
    """Fehler 931a14e93aab: Bis 2027.1.1n14 hatte der Plan keine „phasen“. Er kommt aus dem Zwischenspeicher des Browsers
    oder von Home Assistant, solange es nach dem Update noch nicht neu gestartet ist."""
    alt = stand(plan={"t": 1797670000, "bloecke": [], "spart": 0.4, "kurve": [{"s": 1797670800, "ct": 28.0, "soc": 60, "ohne": 60, "art": ""}]})
    alt["cfg"] = {**alt["cfg"], "modus": "plan"}
    pg = seite(stand())
    F: list[str] = []
    pg.on("pageerror", lambda e: F.append(str(e)))
    pg.evaluate("() => { window.__err = []; el._errSend = (p) => window.__err.push(p.where + ': ' + p.msg); }")
    mock = ABO if weg == "abo" else ABO.replace("sessionStorage.removeItem('sw-n2-abo-batterie');", "sessionStorage.setItem('sw-n2-abo-batterie', JSON.stringify(S)); { const D = swNext2.daten; D.abos.delete('batterie'); }")
    assert mock != ABO or weg == "abo"
    pg.evaluate(mock, [alt, weg])
    pg.wait_for_timeout(700)
    pg.evaluate("() => el._btKurz()")
    assert not F and pg.evaluate("() => window.__err") == []
    if weg == "abo":
        assert len(_t(pg, "#main .btm")) == 6


@pytest.mark.parametrize(("E", "w", "soll"), [
    ({"bmode": "two", "ent": {"bat": "", "bchg": "sensor.rein", "bdis": "sensor.raus"}}, [30, 0], "lädt 30 W"),
    ({"bmode": "two", "ent": {"bat": "", "bchg": "sensor.rein", "bdis": "sensor.raus"}}, [0, 360], "entlädt 360 W"),
    ({"bmode": "one", "bsign": "discharge", "ent": {"bat": "sensor.rein"}}, [500, 0], "entlädt 500 W"),
    ({"bmode": "two", "ent": {"bat": "", "bchg": "sensor.rein", "bdis": "sensor.raus"}}, ["unavailable", "unavailable"], "liefert gerade nichts"),
    ({"bmode": "one", "ent": {"bat": ""}}, [0, 0], "nicht gewählt")])
def test_blatt_nennt_den_speicher_aus_dem_haus(seite, E, w, soll):
    pg = seite(stand())
    pg.evaluate("""([E, W]) => { const alt = el._enState.bind(el); el._enState = () => { const s = alt(); return { ...s, bats: [], ...E, ent: { ...s.ent, bchg: '', bdis: '', ...E.ent } }; };
      ['rein', 'raus'].forEach((n, i) => { el._hass.states['sensor.' + n] = { entity_id: 'sensor.' + n, state: String(W[i]), attributes: { unit_of_measurement: 'W' } }; });
      }""", [E, w])
    _blatt(pg, "verbindung")
    z = [x for x in _t(pg, "sw-blatt.n2btb .n2hw") if x.startswith("Batterie")]
    assert len(z) == 1 and soll in z[0], z


def auto_plan(modus="plan", **k):
    t0 = 1797667200 // 3600 * 3600
    F = [{"s": t0 + 17 * 3600, "e": t0 + 20 * 3600, "kwh": 27.0}]
    return plan(modus, ein={"auto": F, "autohalt": True}, auto={"steckt": True, "laedt": False, "name": "ID.4", "art": "plan", "fenster": F, "abfahrt": t0 + 22 * 3600, "ziel": 80, "geschaetzt": False}, **k)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_auto_in_der_zeitleiste(seite, g):
    S = auto_plan()
    assert any(x["art"] == "auto" for x in S["plan"]["phasen"])
    pg = seite(S, g, tab="plan")
    x = _t(pg, "#main .btau")[0]
    assert "ID.4 ist angesteckt" in x and "27 kWh nach Ladeplan" in x and "Abfahrt" in x and "plant darum herum" in x
    assert len(_t(pg, "#main .btzr.auto > span")) == 1 and "Auto lädt" in _t(pg, "#main .btzr.auto")[0]
    assert pg.evaluate("() => { const n = el.shadowRoot.querySelector('.btpl'); return n.scrollWidth <= n.clientWidth + 2; }")


@pytest.mark.parametrize("g", ["imac", "iphone"])
@pytest.mark.parametrize(("start", "n"), [((17, 19.25), 1), ((3, 19), 2)])
def test_auto_schilder_ueberdecken_sich_nicht(seite, g, start, n):
    S = auto_plan()
    t0 = 1797667200 // 3600 * 3600
    S["auto"]["fenster"] = [{"s": int(t0 + a * 3600), "e": int(t0 + a * 3600 + d), "kwh": 9.0} for a, d in zip(start, (6300, 2700))]
    pg = seite(S, g, tab="plan")
    r = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .btzr.auto em')].map((e) => { const b = e.parentElement.getBoundingClientRect(); return [b.left, b.right]; })")
    assert len(r) == n and all(a[1] <= b[0] for a, b in zip(r, r[1:])), r
    pg.screenshot(path=f"/tmp/m/auto_{g}_{n}.png")


def test_auto_ohne_ladung(seite):
    A = {"steckt": True, "laedt": False, "name": "ID.4", "art": "off", "fenster": [], "abfahrt": None, "ziel": None, "geschaetzt": False}
    for art, t in (("off", "steht auf Aus"), ("fertig", "fertig geladen"), ("pv", "nicht genug Sonne")):
        pg = seite(plan("plan", auto={**A, "art": art}), tab="plan")
        assert t in _t(pg, "#main .btau")[0] and not _t(pg, "#main .btzr.auto")


def test_meldungen_einstellen(seite):
    pg = seite(stand())
    pg.evaluate("() => { el._hass.services = { ...(el._hass.services || {}), notify: { mobile_app_iphone: {}, mobile_app_ipad: {} } }; }")
    _blatt(pg, "melden")
    assert any("wie im Hausplan" in x for x in _t(pg, "sw-blatt.n2btb .bet"))
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btml"][data-k="fertig"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btmt"][data-k="notify.mobile_app_ipad"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k=""]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btse"][data-k="auto"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btan"]')
    _klick(pg, 'sw-blatt.n2btb [data-act="n2btsave"]')
    d = _acts(pg)[0][1]
    assert d["melden"] == {"an": True, "fertig": True, "to": ["notify.mobile_app_ipad"]} and d["auto_netz"] is True


def test_startseite_nennt_den_naechsten_schritt(seite):
    pg = seite(plan("plan"))
    k = pg.evaluate("() => el._btKurz()")
    assert k.startswith("Wartet bis") and "dann Sonne laden" in k
    pg = seite(stand())
    assert pg.evaluate("() => el._btKurz()") == ""


def test_zeitleiste_ohne_etwas_zu_tun(seite):
    """Gleiche Preise, leerer Akku, keine Sonne: ein Satz erklärt es, statt graue Flächen zu zeigen."""
    t0 = 1797667200 // 3600 * 3600
    q = P.planen({"jetzt": t0 + 600, "preise": [(t0 + i * 3600, 34 + i % 3 * .5) for i in range(15)], "pv": {}, "last": {}, "uhr": lambda t: 0, "soc": 15, "cap": 5.76, "min": 15, "ziel": 80, "lade": 1.2, "raus": .8, "wirk": .8, "vorteil": 5})
    pg = seite(stand(soc=15, plan={"t": t0, "fest": False, "sonne": True, "gelernt": True, **q}), tab="plan")
    x = _t(pg, "#main .btkern")[0]
    assert "nichts zu tun" in x and "Akku ist leer" in x and "34 bis 35 ct" in x and "Preise für morgen" in x
    assert [x.lstrip("€") for x in _t(pg, "#main .btzk b")] == ["Was kostet Strom?"]


@pytest.mark.parametrize(("w", "h"), [(800, 1280), (1024, 600), (1024, 768), (1920, 1080)])
def test_tablet_zeitleiste_passt_ohne_abschneiden(seite, w, h):
    pg = seite(auto_plan(), "fire")
    pg.set_viewport_size({"width": w, "height": h})
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'bt'; el._tm2Tab = () => 'plan'; el._render(); }")
    pg.wait_for_timeout(400)
    r = pg.evaluate("() => ['.tm2bt', '.tm2bt .btpl', '.tm2bt .btzt'].map((q) => { const n = el.shadowRoot.querySelector(q); return n.scrollHeight - n.clientHeight; })")
    assert max(r) <= 2, r
    assert pg.evaluate("() => el.shadowRoot.querySelector('.tm2bt .btzr.soc').clientHeight") >= 24


def viertel_ein():
    """Die gleichen Eingaben, mit denen viertel() rechnet."""
    merk = {}
    alt, P.planen = P.planen, lambda e: merk.update(e) or alt(e)
    try:
        viertel()
    finally:
        P.planen = alt
    return merk


def viertel(modus="plan", leer=False, **k):
    """Preise wie bei Tibber: alle 15 Minuten ein anderer."""
    t0 = 1797667200 // 3600 * 3600
    ct = [31, 29, 27, 25, 24, 26, 30, 36, 42, 44, 40, 34, 30, 27, 25, 19, 17, 16, 17, 19, 27, 38, 41, 36, 31, 28, 26, 25, 27, 32]
    if leer:
        ct = [35, 34.8, 34.6, 34.3, 34.4, 33, 30, 29, 28, 27, 27, 26, 27, 27, 29, 29, 28, 27, 26, 26, 28, 28, 29, 28, 28, 27, 24, 22, 20, 18]
    fein = [c + (n - c) * q / 4 + (1.4, .3, -.5, -1.2)[q] for c, n in zip(ct, [*ct[1:], ct[-1]], strict=True) for q in range(4)]
    ein = {"preise": [(t0 + i * 900, round(c, 2)) for i, c in enumerate(fein)], "d": 900, "last": {}, "uhr": lambda t: 0}
    if leer:
        ein |= {"soc": 15, "min": 15, "pv": {}, "lade": .8}
    return plan(modus, ein={**ein, **k.pop("ein", {})}, **({"soc": 15} if leer else {}) | k)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_viertelstunden(seite, g):
    S = viertel()
    K = S["plan"]["kurve"]
    assert len(K) == 120 and S["plan"]["d"] == 900 and any(x["s"] % 3600 for x in S["plan"]["phasen"])
    pg = seite(S, g, tab="plan")
    assert len(_t(pg, "#main .btzr.ct > button")) == 120 and "alle 15 Minuten" in " ".join(_t(pg, "#main .btzk.pk"))
    hoch = max(K, key=lambda x: x["ct"])
    assert any(t.startswith(f"{hoch['ct']:.0f} ct") for t in _t(pg, "#main .btzr.ct button b")) and len(_t(pg, "#main .btzr.ct button b")) == 2
    _klick(pg, "#main .btzr.ct > button:nth-of-type(6)")
    assert "10:15 bis 10:30 Uhr" in _t(pg, "#main .btzi")[0]
    _klick(pg, "#main .btzi .btx:last-child")
    assert "10:30 bis 10:45 Uhr" in _t(pg, "#main .btzi")[0]
    assert pg.evaluate("() => { const n = el.shadowRoot.querySelector('.btpl'); return n.scrollWidth <= n.clientWidth + 2; }")


@pytest.mark.parametrize("wh", [(1280, 800), (800, 1280), (1024, 600), (1920, 1080)])
def test_tablet_sparbuch_passt(seite, wh):
    pg = seite(stand(), "fire")
    pg.set_viewport_size({"width": wh[0], "height": wh[1]})
    pg.evaluate(SETZE_V, buch())
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'bt'; el._tm2Tab = () => 'hist'; el._render(); }")
    pg.wait_for_timeout(600)
    for z, sel, mind in (("monat", ".tm2bt .sbb .a", 25), ("jahr", ".tm2bt .sbb .a", 25), ("tag", ".tm2bt .sbl svg", 60)):
        _klick(pg, f'[data-act="n2bts_z"][data-k="{z}"]')
        pg.wait_for_timeout(300)
        h = pg.evaluate("(s) => Math.max(...[...el.shadowRoot.querySelectorAll(s)].map((n) => n.getBoundingClientRect().height))", sel)
        r = pg.evaluate("() => ['.tm2bt', '.tm2bt .btsb'].map((q) => { const n = el.shadowRoot.querySelector(q); return Math.max(n.scrollHeight - n.clientHeight, n.scrollWidth - n.clientWidth); })")
        assert h >= mind and max(r) <= 2, (z, h, r)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_sparpilot_2_karte_und_sparbuch(seite, g):
    S = ki_plan()
    t0 = S["plan"]["t"]
    s0, d = int(S["plan"]["kurve"][0]["s"]), S["plan"]["d"]
    S["cfg"]["ki"] = K.sauber({"an": "plant", "pilot": 2})
    S["ki"] = {**S["ki"], "pilot": 2, "grenzen": {"netz_max": 40, "netz_ct": 24.0, "aufheben": [{"von": t0 + 8 * 3600, "bis": t0 + 12 * 3600, "pct": 60}]}, "wende": {"t": t0, "soc": 100, "soll": 71},
               "soll": {str(int(k["s"])): max(0, k["soc"] - 20) for k in S["plan"]["kurve"]}, "echt": {str(s0 - i * d): 40 + i for i in range(8)}}
    pg = seite(S, g, tab="ki")
    x = _t(pg, "#main .btki")[0]
    assert "Sparpilot 2" in x and "Akku voller als erwartet" in x and "100 % statt 71 %" in x and "Grenzen der KI" in x and "60 %" in x and "24 ct" in x and len(_t(pg, "#main .btsoc path")) == 3
    pg.locator(".btki").first.screenshot(path=f"/tmp/m/sp2_karte_{g}.png")
    _klick(pg, '#main [data-act="n2btk_pilot"][data-k="1"]')
    assert _acts(pg)[-1][1]["ki"]["pilot"] == 1
    B = buch()
    T = B["tag"]
    T.update(v1=[None if v is None else round(v * .8, 1) for v in T["ve"]], p=round(T["e"] * .8, 1), akt=2, v2=list(T["ve"]), z=T["e"], v3=[None if v is None else round(v * 1.1, 1) for v in T["ve"]], r=round(T["e"] * 1.1, 1), quellen=[{"kwh": .9, "ct": 12.0}, {"kwh": 2.1, "ct": 27.0}])
    B["monat"]["quellen"] = T["quellen"]
    T["namen"] = B["monat"]["namen"] = ["Balkonkraftwerk", "PV-Anlage"]
    pg = seite(stand(), g, tab="spar")
    pg.evaluate(SETZE_V, B)
    pg.wait_for_timeout(300)
    assert "Aus dem Überschuss in den Akku" in _t(pg, "#main .btsb")[0]
    _klick(pg, '#main [data-act="n2bts_z"][data-k="tag"]')
    x = _t(pg, "#main .btsb")[0]
    assert "Sparpilot 1" in x and "Balkonkraftwerk" in x and "PV-Anlage" in x and "Womit wurde gespart?" in x and len(_t(pg, "#main .sbl path")) == 4 and "Sparpilot 2 (aktiv)" in x and "Sparpilot 3 (Test)" in x
    assert pg.evaluate("() => { const n = el.shadowRoot.querySelector('.btsb'); return n.scrollWidth <= n.clientWidth + 2; }")
    pg.locator(".btsb").first.screenshot(path=f"/tmp/m/sp2_buch_{g}.png")
    T.update(akt=1, v2=[None if v is None else round(v * 1.2, 1) for v in T["ve"]], z=round(T["e"] * 1.2, 1))    # Sparpilot 1 schaltet: 2 läuft gedacht mit
    pg.evaluate(SETZE_V, B)
    pg.wait_for_timeout(300)
    _klick(pg, '#main [data-act="n2bts_z"][data-k="tag"]')
    x = _t(pg, "#main .btsb")[0]
    assert "Sparpilot 1 (aktiv)" in x and "Sparpilot 2 " in x and "Sparpilot 2 (aktiv)" not in x and len(_t(pg, "#main .sbl path")) == 4 and len(_t(pg, "#main .sbl path.o.eins")) == 1
    pg.locator(".btsb").first.screenshot(path=f"/tmp/m/sp1_buch_{g}.png")
