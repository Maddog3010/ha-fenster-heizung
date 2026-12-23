"""next2 N11b – neue Fähigkeiten der stabilen Module: Regeln ohne Home Assistant und Oberfläche. Das echte Home Assistant prüft tests/ha/test_koennen_echt.py."""
from __future__ import annotations

import importlib.util
import json
import pathlib
import sys
from datetime import date, datetime, timedelta, timezone

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))


def _lade(n):
    s = importlib.util.spec_from_file_location("fh_" + n, ROOT / "custom_components" / "fenster_heizung" / "kern" / f"{n}.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


K, E = _lade("koennen_logic"), _lade("ergebnis_logic")
HEUTE = date(2026, 12, 19)
TZ = timezone(timedelta(hours=1))


def _kurve(form, dur, n=24):
    return [[int(i * dur / n), 0, 0, form(i / n)] for i in range(n)]


def _laeufe():
    eco, kurz = (lambda x: 2000 if x < .2 else 120), (lambda x: 2000 if x < .55 else 300)
    out = []
    for i in range(8):
        out.append({"t": i, "kwh": .82 + i % 3 * .03, "dur": 9000 + i % 2 * 240, "c": .16, "cv": _kurve(eco, 9000)})
    for i in range(4):
        out.append({"t": 20 + i, "kwh": 1.35 + i % 2 * .05, "dur": 4200, "c": .31, "cv": _kurve(kurz, 4200)})
    return [*out, {"t": 40, "kwh": .3, "dur": 1500, "c": .1}, {"t": 41, "kwh": .001, "dur": 100}]


# ---------------------------------------------------------------- Programme
def test_programme_gruppen_namen_und_reihenfolge():
    P = K.programme(_laeufe(), [])
    assert [(p["n"], p["name"]) for p in P] == [(8, ""), (4, "")]      # der einzelne Lauf ist noch kein Programm
    assert P[0]["kwh"] == pytest.approx(.85, abs=.03) and P[0]["eur"] == .16
    N = K.benennen([], P[0]["kwh"], P[0]["dur"], " <b>Eco 50</b> ")
    assert N[0]["name"] == "bEco 50/b"
    assert [p["name"] for p in K.programme(_laeufe(), N)] == ["bEco 50/b", ""]
    N = K.benennen(N, P[0]["kwh"], P[0]["dur"], "Eco 50")
    assert len(N) == 1 and N[0]["name"] == "Eco 50" and K.benennen(N, P[0]["kwh"], P[0]["dur"], "") == []


def test_laufendes_programm_erkennen():
    P = K.programme(_laeufe(), [])
    kurz = [p for p in _kurve(lambda x: 2000 if x < .55 else 300, 4200) if p[0] <= 2200]
    eco = [p for p in _kurve(lambda x: 2000 if x < .2 else 120, 9000) if p[0] <= 3000]
    assert K.erkennen(kurz, P, 2200)["i"] == 1 and K.erkennen(kurz, P, 2200)["rest"] == 2000
    assert K.erkennen(eco, P, 3000)["i"] == 0
    assert K.erkennen(kurz[:4], P, 300) is None                          # zu früh
    assert K.erkennen(_kurve(lambda x: 9000, 2200), P, 2200) is None     # passt zu keinem


# ---------------------------------------------------------------- Standby und Grundlast
def test_standby_rangliste_und_anstieg():
    alt = {f"2026-12-{i:02d}": 3.0 for i in range(1, 15)}
    r = K.standby([{"id": "a", "name": "TV", "w": 9.0}, {"id": "b", "name": "Wasch", "w": 1.2}, {"id": "c", "name": "Kühl", "w": 60, "dauer": True}, {"id": "d", "name": "neu", "w": None}], {"a": alt}, 30)
    assert [x["id"] for x in r["L"]] == ["a", "b"] and r["L"][0]["mehr"] == 6 and r["L"][1]["mehr"] == 0
    assert r["L"][0]["eur"] == pytest.approx(9 * 8.76 * .3, abs=.01) and r["w"] == 10.2


def _stunden(w):
    """w(tage zurück) → Watt nachts"""
    return {(HEUTE - timedelta(days=i)).isoformat(): {str(h): [0, 0, (w(i) if h in (2, 3) else 700) / 1000, 0, 0, 0, .3] for h in range(24)} for i in range(40)}


def test_grundlast_waechter():
    ruhig, hoch = K.grundlast(_stunden(lambda i: 210), HEUTE, 32), K.grundlast(_stunden(lambda i: 330 if i < 7 else 210), HEUTE, 32)
    assert ruhig["w"] == 210 and not ruhig["hoch"] and ruhig["mehr_eur"] is None and len(ruhig["tage"]) == 30
    assert hoch["hoch"] and hoch["vor"] == 210 and hoch["mehr_eur"] == round(120 * 8.76 * .32)
    assert K.grundlast({}, HEUTE, 32)["w"] is None
    assert not K.grundlast(_stunden(lambda i: 60 if i < 7 else 40), HEUTE, 32)["hoch"]   # 20 W mehr sind noch kein Grund


# ---------------------------------------------------------------- Bereiche, Spanne, Ertrag, Wetter
def test_bereiche_fuellen_bis_zum_verbrauch():
    B = K.bereiche(300, 90, [{"id": "ev", "name": "E-Auto", "kwh": 120, "eur": 20}, {"id": "gs", "name": "Geräte", "kwh": 60, "eur": None}])
    assert [(b["id"], b["kwh"], b["eur"]) for b in B] == [("ev", 120, 20), ("gs", 60, 18), ("rest", 120, 52)]
    assert sum(b["kwh"] for b in K.bereiche(50, 10, [{"id": "ev", "name": "x", "kwh": 80, "eur": 30}])) == 50   # nie mehr als das Haus
    assert K.bereiche(0, 0, []) == []


def _hist(n=30):
    return {(HEUTE - timedelta(days=i)).isoformat(): {"f": 5.0, "a": 5.0 * (.7 + (i % 7) * .1)} for i in range(1, n + 1)}


def test_spanne_um_die_prognose():
    s = K.spanne(_hist(), HEUTE)
    assert s["n"] == 30 and .7 <= s["lo"] < 1 < s["hi"] <= 1.3
    assert K.spanne(_hist(5), HEUTE) is None and K.spanne(_hist(), HEUTE, HEUTE.isoformat()) is None


def test_monatsertrag_hochrechnung():
    m = K.monatsertrag(_hist(), HEUTE)
    assert m["ym"] == "2026-12" and m["tage"] == 18 and m["ist"] < m["von"] <= m["bis"]
    assert K.monatsertrag(_hist(3), HEUTE) is None


def test_wetter_lage():
    j = datetime(2026, 12, 19, 14, tzinfo=TZ)
    fc = [{"t": (j + timedelta(hours=i)).isoformat(), "temp": 5 - i if i < 12 else i - 18, "wind": 20 + i, "p": 1.5 if i in (4, 5) else 0} for i in range(40)]
    x = K.wetter_lage(fc, j)
    assert x["min"] == -6 and x["wind"] == 44 and x["summe"] == 3 and x["regen"].startswith("2026-12-19T18")
    assert K.wetter_lage([], j) is None


def test_ziel_solarertrag():
    W = {(HEUTE - timedelta(days=i)).isoformat(): {"use": 10, "sonne": 5, "net": 5, "gen": 8.0, "eur": 1.0} for i in range(0, 60)}
    z = E.ziel_sauber({"art": "ertrag", "ym": "2026-12", "wert": 200})
    s = E.stand(W, z, HEUTE)
    assert s["ist"] == 152 and s["lage"] == "gut" and s["bis"] == 248 and E.vorschlag(W, "ertrag", "2026-12")["wert"] > 200


# ---------------------------------------------------------------- Oberfläche
def stand_gs(**k):
    P = K.programme(_laeufe(), [{"kwh": .85, "dur": 9100, "name": "Eco 50"}])
    p = [{a: b for a, b in x.items() if a != "L"} for x in P]
    G = [{"id": "w", "name": "Waschmaschine", "typ": "wasch", "dauer": False, "programme": p, "laeuft": {"i": 0, "name": "Eco 50", "rest": 2400, "kwh": .85}, "an": True, "sonne": None, "start": True, "bedarf": 900},
         {"id": "s", "name": "Spülmaschine", "typ": "spuel", "dauer": False, "programme": p[1:], "laeuft": None, "an": False, "sonne": None, "start": True, "bedarf": 1100},
         {"id": "t", "name": "Trockner", "typ": "trockner", "dauer": False, "programme": [], "laeuft": None, "an": False, "sonne": 1797778800, "start": False, "bedarf": 700}]
    sb = K.standby([{"id": "tv", "name": "Fernseher", "w": 9.4}, {"id": "w", "name": "Waschmaschine", "w": 1.4}, {"id": "s", "name": "Spülmaschine", "w": .9}], {"tv": {f"2026-12-{i:02d}": 3.0 for i in range(1, 15)}}, 32)
    return {"geraete": G, "standby": sb, "frei": 850, **k}


def stand_en(sponsor=True, hoch=True):
    N = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]
    vj = [{"ym": f"2026-{i + 1:02d}", "name": n, "use": 260 + abs(6 - i) * 22, "vor": 280 + abs(6 - i) * 25 if i > 2 else None, "eur": 60, "eur_vor": 70, "lauf": i == 11} for i, n in enumerate(N)]
    return {"grundlast": K.grundlast(_stunden(lambda i: 330 + i % 3 * 6 if hoch and i < 7 else 210 + i % 5 * 4), HEUTE, 32), "ym": "2026-12", "name": "Dezember 2026", "monate": [{"ym": "2026-12", "name": "Dezember 2026"}, {"ym": "2026-11", "name": "November 2026"}],
            "use": 214, "eur": 52.4, "bereiche": K.bereiche(214, 52.4, [{"id": "ev", "name": "E-Auto", "kwh": 78, "eur": 14.2}, {"id": "gs", "name": "Geräte", "kwh": 31, "eur": 7.1}, {"id": "fh", "name": "Elektroheizer", "kwh": 22, "eur": None}]), "vorjahr": vj if sponsor else [], "sponsor": sponsor}


def stand_sp():
    return {"spanne": K.spanne(_hist(), HEUTE), "monat": K.monatsertrag(_hist(), HEUTE)}


def labs(**k):
    h = lambda d: [d.get(i, 0) for i in range(24)]  # noqa: E731
    return {"dz": {"on": False, "seen": 16, "need": 14, "ready": True, "wd": ["06:30", "19:00"], "we": ["09:00"], "mw": {"n": 12, "h": h({6: 1.3, 7: .8, 12: .3, 18: .4, 19: 1.1, 21: .3})}, "me": {"n": 4, "h": h({8: .5, 9: 1.5, 10: .8, 20: .8})}, "rest": 1.4, **k},
            "ld": {"on": False, "shift": 0, "plan_day": 5, "eff_day": 5, "time": "12:00", "on_leg": True, "found": True, "today": 4.2, "tomorrow": 9.1}}


HAUS = {"min": -3.4, "min_t": "2026-12-20T06:00:00+01:00", "max": 4.8, "max_t": "2026-12-19T14:00:00+01:00", "wind": 54, "wind_t": "2026-12-19T20:00:00+01:00", "regen": "2026-12-19T15:00:00+01:00", "summe": 4.2}
MOCK = """([G, E, S, L, H]) => { window.__ko = []; el._ko = null; el._labD = null; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); if (t === 'labs_get') return L; if (t === 'get_learning') return el.__lern(m.entry_id); if (t === 'waerme_get') return { raeume: Object.fromEntries(el._collect().map((r, i) => [r.id, { heute: 2.4, gestern_bis: 2.1, tage: [], kern: { vorlauf: i === 0 ? { alt: 75, neu: 75 } : { alt: null, neu: null } } }])) }; if (!/^koennen_/.test(t)) return alt(m); window.__ko.push(m); return m.type.endsWith('_act') ? G : { gs: G, en: E, sp: S }[m.teil]; }; return h; };
  el.hass = window.__mkHass(window.__states); el.__lern = (id) => { const i = el._collect().findIndex((r) => r.id === id); return i === 0 ? { rate: 2.4, bands: [], days: 20, samples: 14 } : false; }; el._collect().forEach((r) => { el._learn[r.id] = el.__lern(r.id); });
  const ad = el._airData; el._airData = function (r) { const x = ad.call(this, r); return x && { ...x, t: this._rt(r).t }; };
  const w = el._wxs; el._wxs = function () { return { ...w.call(this), haus: H }; }; el._render(); }"""
ARG = [stand_gs(), stand_en(), stand_sp(), labs(), HAUS]

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

import musterhaus as MH  # noqa: E402
import umgebung as U  # noqa: E402

FE = ROOT / "custom_components" / "fenster_heizung" / "frontend"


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

    def neu(wo, g="imac", arg=None):
        ctx, pg, fehler = U.neue_seite(browser, g)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        MH.einrichten(pg)
        if arg is not None:
            pg.evaluate(MOCK, arg)
        pg.evaluate("(w) => { el._saveLayout = () => { window.__lay = JSON.parse(JSON.stringify(el._cfg.layout.labs || {})); }; el._mdActiveSet(w); el._render(); }", wo)
        pg.wait_for_timeout(500)
        offen.append((ctx, fehler))
        return pg
    yield neu
    for ctx, fehler in offen:
        ctx.close()
        assert not fehler, fehler


def _t(pg, s="#main"):
    return " ".join(pg.evaluate("(s) => [...el.shadowRoot.querySelectorAll(s)].map((e) => [...e.querySelectorAll('[titel]')].map((k) => k.getAttribute('titel')).join(' ') + ' ' + e.textContent.replace(/\\s+/g, ' ').trim())", s))


def _klick(pg, s, i=0):
    pg.evaluate("([s, i]) => el.shadowRoot.querySelectorAll(s)[i].click()", [s, i])
    pg.wait_for_timeout(250)


def _passt(pg):
    return pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth && [...el.shadowRoot.querySelectorAll('#main .raz>i,#main .betipp>i')].every((i) => i.innerHTML.trim())")


@pytest.mark.parametrize("g", ["imac", "iphone"])
@pytest.mark.parametrize(("wo", "texte"), [
    ("ww", ["Verbrauchsmuster", "Bis Mitternacht wird üblicherweise noch einmal", "Legionellenschutz am sonnigen Tag"]),
    ("wx", ["Was das Wetter für dein Haus heißt", "Bis 54 km/h Wind", "Frost bis −3 °C", "Vorheizen hilft"]),
    ("gs", ["Starte bei Sonne", "850 W Überschuss", "läuft: Eco 50, noch etwa 40 Min.", "Programm B", "Standby", "mehr als sonst"]),
    ("en", ["Grundlast", "Läuft etwas Neues durch?", "Kosten je Bereich", "Übriges Haus", "Vergleich mit dem Vorjahr", "weniger Strom als im Vorjahr"]),
    ("sp", ["Ertrag im Dezember", "voraussichtlich", "meistens dazwischen"]),
])
def test_karten_da_und_passen(seite, wo, texte, g):
    pg = seite(wo, g)
    t = _t(pg)
    for x in texte:
        assert x in t, x
    assert "undefined" not in t and "NaN" not in t
    assert _passt(pg)


def test_fuehler_ohne_wert_macht_keine_aussage(seite):
    pg = seite("fh")
    pg.evaluate("() => { el._airData = () => ({ rh: 60, t: NaN, open: 0, since: 0 }); el._render(); }")
    assert "Lüften lohnt" not in _t(pg) and "NaN" not in _t(pg)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_heizung_lueften_und_vorheizen(seite, g):
    """Seit 2027.1.1n6: Lüften steht unter „Jetzt wichtig“, Vorheizen in den Einstellungen beim Heizplan."""
    pg = seite("fh", g)
    assert "genug gelüftet, Fenster schließen" in _t(pg) or pg.locator("[data-act=fhmehr]").count()
    pg.evaluate("""() => { const S = window.__states, w = S['binary_sensor.fenster_bad']; S['binary_sensor.fenster_bad'] = { ...w, state: 'off' }; el.hass = window.__mkHass(S);
      const ad = el._airData; el._airData = function (r) { const a = ad.call(this, r); return a && { ...a, lvl: 0, open: 0 }; }; el._fhMehr = true; el._render(); }""")
    pg.wait_for_timeout(200)
    t = _t(pg)
    assert "Lüften lohnt in Bad" in t and "72 %" in t and "undefined" not in t and "NaN" not in t and _passt(pg)
    pg.evaluate("() => el._fhxAuf('plan')")
    pg.wait_for_timeout(300)
    t = _t(pg, "#modal")
    for x in ("Räume rechtzeitig vorheizen", "wäre ab 15:45", "lernt noch"):
        assert x in t, x


def test_im_hausplan_auf_den_modulseiten(seite):
    for wo in ("ww", "ev", "gs"):
        pg = seite(wo)
        assert "Im Hausplan:" in _t(pg, "#main .koplz"), wo
    _klick(pg, '#main .koplz [data-act="n2pnw"]')
    assert pg.evaluate("() => !!el._modal || !!el.shadowRoot.querySelector('sw-blatt')")


def test_schalter_bleiben_im_layout_und_labs_verlieren_die_festen(seite):
    pg = seite("fh")
    assert pg.evaluate("() => el._labCat().every((x) => !['lx', 'vh', 'wl', 'dz', 'ld'].includes(x.id))")
    pg.evaluate("() => el._fhxAuf('plan')")
    pg.wait_for_timeout(300)
    _klick(pg, '#modal [data-act="fhxl"][data-k="vh"]')
    assert not pg.evaluate("() => el._labOn('vh')"), "gilt erst mit Speichern"
    _klick(pg, '#modal [data-act="fhxok"]')
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__lay.on") == ["vh"]
    pg.evaluate("() => { el._modal = null; el._renderModal(); }")
    pg.evaluate("() => el._labSet({ on: ['vh', 'st'] })")
    pg.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'laboff'; el.shadowRoot.querySelector('#main').append(b); b.click(); }")
    assert pg.evaluate("() => window.__lay.on") == ["vh"]                 # „Alle Labs aus“ lässt feste Funktionen in Ruhe


def test_ohne_adminrechte_keine_knoepfe(seite):
    pg = seite("gs")
    pg.evaluate("() => { el._admin = () => false; el._render(); }")
    assert not _t(pg, '#main [data-act="n2koso"]') and not _t(pg, '#main [data-act="n2konm"]')


def test_starte_bei_sonne_und_programm_benennen(seite):
    pg = seite("gs")
    pg.evaluate("() => { const i = el.shadowRoot.querySelector('[data-kob]'); i.value = '17:30'; i.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, '#main .pri[data-act="n2koso"]')
    m = pg.evaluate("() => window.__ko.at(-1)")
    assert (m["act"], m["geraet"], m["bis"]) == ("sonne", "s", "17:30")
    _klick(pg, '#main [data-act="n2koso"][data-k="t|"]')
    assert pg.evaluate("() => window.__ko.at(-1).bis") == ""
    _klick(pg, '#main [data-act="n2konm"]', 1)
    pg.evaluate("() => { el.shadowRoot.querySelector('[data-kon]').value = 'Kurz 30'; }")
    _klick(pg, '#main [data-act="n2kons"]')
    m = pg.evaluate("() => window.__ko.at(-1)")
    assert m["act"] == "name" and m["name"] == "Kurz 30" and m["kwh"] > 1


def test_monat_waehlen_und_ohne_sponsor(seite):
    pg = seite("en")
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('[data-kom]'); s.value = '2026-11'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => window.__ko.at(-1).ym") == "2026-11"
    pg = seite("en", arg=[stand_gs(), stand_en(False, False), stand_sp(), labs(), HAUS])
    t = _t(pg)
    assert "gibt es für Sponsoren" in t and "Nachts braucht das Haus dauernd" in t


def test_wochenplan_ziehen_und_tasten(seite):
    pg = seite("fh")
    pg.evaluate("""() => { el._openPlan(el._collect()[0].id); el._modal.draft.entries = [{ id: 'a', days: [0, 1, 2], time: '06:00', temp: 21 }, { id: 'b', days: [0, 1, 2], time: '22:00', temp: 17 }]; el._renderModal(); }""")
    pg.wait_for_timeout(200)
    r = pg.evaluate("() => { const g = el.shadowRoot.querySelector('.pgr[data-i=\"0\"]'), a = g.getBoundingClientRect(), b = g.parentElement.getBoundingClientRect(); return [a.x + a.width / 2, a.y + a.height / 2, b.width]; }")
    pg.mouse.move(r[0], r[1])
    pg.mouse.down()
    pg.mouse.move(r[0] + r[2] / 24 * 1.5, r[1], steps=5)
    assert pg.evaluate("() => el.shadowRoot.querySelector('.pgr.zg').dataset.t") == "07:30"
    pg.mouse.up()
    assert pg.evaluate("() => el._modal.draft.entries[0].time") == "07:30"
    pg.evaluate("() => el.shadowRoot.querySelector('.pgr[data-i=\"1\"]').focus()")
    pg.keyboard.press("ArrowLeft")
    pg.keyboard.press("PageUp")
    assert pg.evaluate("() => el._modal.draft.entries[1].time") == "22:45"
    pg.evaluate("() => { el._modal.draft.entries[0].time = '22:30'; el._renderModal(); el.shadowRoot.querySelector('.pgr[data-i=\"0\"]').focus(); }")
    pg.keyboard.press("ArrowRight")
    assert pg.evaluate("() => el._modal.draft.entries[0].time") == "22:30"   # zwei Punkte nie auf derselben Zeit


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_plan_im_flussbild(seite, g):
    pg = seite("ef", g)
    pg.evaluate("() => { el._efT = 'plan'; el._render(); }")
    pg.wait_for_timeout(300)
    a = _t(pg, "#main .koeft")
    assert "Heute" in a and "So plant das Haus" in pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main sw-karte')].map((k) => k.titel || k.getAttribute('titel')).join(' ')")
    pg.evaluate("() => { const r = el.shadowRoot.querySelector('[data-koefr]'); r.value = 60; r.dispatchEvent(new Event('input', { bubbles: true })); }")
    assert _t(pg, "#main .koeft") != a and pg.evaluate("() => el.shadowRoot.querySelectorAll('#main .koplan .efneu').length") == 1
    assert json.dumps(pg.evaluate("() => el._koEfLage(el._koEfI.items).mix")).count("NaN") == 0 and _passt(pg)
