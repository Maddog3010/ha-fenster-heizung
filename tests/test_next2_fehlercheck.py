"""next2 N17 – Fehler-Check: Katalog, Bewertung und Kurznamen ohne Home Assistant, dazu die Oberfläche im Browser.

tests/ui/fehlercheck.json ist im echten Home Assistant aufgezeichnet (Katalog und fertige Läufe). Die Prüfungen selbst: tests/ha/test_fehlercheck_echt.py.
"""
from __future__ import annotations

import importlib.util
import json
import pathlib
import re
import sys
import types

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
FH = ROOT / "custom_components" / "fenster_heizung"
DATEN = json.loads((ROOT / "tests" / "ui" / "fehlercheck.json").read_text(encoding="utf-8"))


def _lade():
    for n, p in (("fcp", FH), ("fcp.kern", FH / "kern")):
        m = types.ModuleType(n); m.__path__ = [str(p)]; sys.modules[n] = m
    out = []
    for n, p in (("fcp.fehler_logic", FH / "fehler_logic.py"), ("fcp.kern.fehlercheck_katalog", FH / "kern" / "fehlercheck_katalog.py"), ("fcp.kern.fehlercheck_logic", FH / "kern" / "fehlercheck_logic.py")):
        s = importlib.util.spec_from_file_location(n, p); m = importlib.util.module_from_spec(s); sys.modules[n] = m; s.loader.exec_module(m); out.append(m)
    return out[1], out[2]


K, L = _lade()


# ---------------------------------------------------------------- Katalog
def test_katalog_ist_vollstaendig_und_eindeutig():
    assert K.anzahl() == (38, 111)
    quelle = (FH / "fehlercheck.py").read_text(encoding="utf-8")
    ids = set()
    for m in ["", *K.MODULE]:
        for g, _t, _i, O in K.gruppen(m):
            for kid, text, b, worte in O:
                p = K.punkt(m, g, kid)
                assert p and p["text"] == text and b and worte
                assert all(x in K.BAUSTEINE for x in b) and len(set(b)) == len(b), (m, kid, b)
                assert all(x in "ATH" or f"def _b_{x}(" in quelle for x in b), (m, kid, b)
                if g == "mod" and "x" in b:
                    assert f"def _x_{m}(" in quelle, m
                assert p["id"] not in ids or not m, p["id"]
                ids.add(p["id"])
    assert set(K.DRINGEND) <= ids
    assert K.prueft("mv") == "Prüft Sensoren und letzte Änderungen"


def test_seite_bekommt_nur_eingeschaltete_module():
    k = K.fuer_seite(["fh", "ev", "wp"], {"fh": "Fenster & Heizung", "ev": "Elektroauto & Wallbox", "wp": "Wärmepumpe"})
    assert [m["id"] for m in k["module"]] == ["st", "ra", "fh", "ev", "wp"]
    assert k["module"][-1]["g"] == [] and k["module"][3]["g"][0]["o"][0]["p"].startswith("Prüft ")


# ---------------------------------------------------------------- Bewertung
def test_das_erste_glied_das_nicht_stimmt_ist_der_fund():
    f = L.fund
    r = L.bewerten([f("geraet", "bad", "G"), f("einstellung", "warn", "E"), f("rechnung", "bad", "R"), f("messwert", "ok", "M")], [])
    assert r["ergebnis"]["art"] == "programm" and r["ergebnis"]["fund"] == "R" and r["ergebnis"]["sicher"]
    r = L.bewerten([f("messwert", "ok", "M"), f("einstellung", "warn", "E", hilfe="H", go=["mdgo", "fh"])], [])
    assert r["ergebnis"]["titel"] == "Hinweis: Einstellung" and r["ergebnis"]["go"] == ["mdgo", "fh"] and not r["ergebnis"]["sicher"]
    r = L.bewerten([], ["x"])
    assert r["ergebnis"]["art"] == "nichts" and "nicht prüfen" in r["ergebnis"]["text"] and all(g["art"] == "na" for g in r["glieder"])


def test_messung_auf_der_seite():
    z = lambda p, b="A": [(x["art"], x["text"]) for x in L.panel_funde(L.bereinige_panel(p), b)]  # noqa: E731
    assert z({"sek": 15, "neu": 42, "werte": 6})[0][0] == "bad"
    assert z({"sek": 15, "neu": 12, "werte": 11, "spruenge": 1})[0][0] == "ok"
    assert z({"sek": 15, "neu": 3, "werte": 3, "spruenge": 9})[0][0] == "bad"
    assert z({"fe": "1", "be": "2"})[0][1].startswith("Im Browser läuft noch die alte")
    assert z({"tipp": {"was": "Laden", "knopf": True, "wirkung": False}}, "T")[0][0] == "bad"
    assert z({"tipp": {"was": "Laden", "knopf": True, "wirkung": True}}, "T")[0][0] == "ok"
    assert z({"tipp": {"was": "Laden", "knopf": True, "unklar": True}}, "T")[0][0] == "warn"
    assert z({"antwort": 5000}, "H")[0][0] == "bad"
    assert z({"sek": "x", "neu": True, "eng": "kaputt", "tipp": 3}) == [] and z(None) == []


# ---------------------------------------------------------------- Datenschutz
def test_kurznamen_und_geheimes():
    n = L.Namen()
    n.raum("r1", "Schlafzimmer"); n.geraet("climate.schlafen", "Heizkörper Fenster"); n.geraet("person.alex", "Alex")
    t = "Schlafzimmer: Heizkörper Fenster (climate.schlafen) von Alex, http://192.168.1.4/x?token=abc, sensor.unbekannt_keller"
    a = n.anonym(t)
    assert not re.search(r"Schlaf|Heizk|Alex|192|token=abc|keller", a) and "Raum A" in a and "Thermostat 1" in a and "sensor.*" in a
    e = n.anonym(t, echt=True)
    assert "Schlafzimmer" in e and "192" not in e and "token=abc" not in e
    assert n.lesbar(n.marken("Schlafzimmer ist kalt")) == "Schlafzimmer ist kalt"


def test_einstellungen_ohne_persoenliches():
    n = L.Namen()
    o = {"ip": "192.168.1.4", "mode": "pv", "name": "Papas Auto", "person": "person.alex", "ent": "sensor.netz", "startW": 1400, "notify": {"to": ["notify.x"]}, "cards": [{"id": "04AB"}],
         "vehicles": [{"id": "v1", "name": "BYD", "frei": "Garten hinten"}], "lat": 52.1, "climate.bad": True, "leer": "", "webhook": "geheim"}
    js = json.dumps(L.einstellungen(o, n), ensure_ascii=False)
    for x in ("192.168", "Papas", "person.alex", "BYD", "Garten", "04AB", "52.1", "climate.bad", "geheim", "sensor.netz"):
        assert x not in js, x
    assert '"mode": "pv"' in js and "1400" in js


def test_bericht_bleibt_unter_der_grenze():
    b = {"id": "x", "daten": {"werte": [{"e": "Sensor", "x": "y" * 400}] * 200, "protokoll": [], "aenderungen": [], "einstellungen": {"a": "z" * 30000}, "fehler": []}}
    k = L.kuerzen(b)
    assert len(json.dumps(k, ensure_ascii=False)) <= L.MAX_ZEICHEN and k["gekuerzt"]


def test_aufgezeichnete_berichte_nennen_niemanden():
    for i, x in DATEN["laeufe"].items():
        js = json.dumps(x["b"], ensure_ascii=False) + x["t"]
        assert not re.search(r"\bBad\b|\bFlur\b|Alex|Waschmaschine|Kinderzimmer|Keller|altes_handy|climate\.bad|⟦", js), i


# ---------------------------------------------------------------- Oberfläche
sync = pytest.importorskip("playwright.sync_api")
sys.path.insert(0, str(ROOT / "tests" / "ui"))
import umgebung as U  # noqa: E402

MOCK = """(D) => { const alt = window.__mkHass; window.__fc = [];
  const ws = (o) => async (m) => { const t = m.type.replace('fenster_heizung/', '');
    if (t === 'support') { window.__sup = { ready: true, privacy: !!(window.__priv = window.__priv || m.act === 'privacy'), tickets: [], unread: 0, solved: 0, access: { active: true, tier: 'max' }, notify: true, ok: true }; return window.__sup; }
    if (t !== 'fehlercheck') return o(m);
    window.__fc.push(m);
    if (m.act === 'katalog') return { ...D.katalog, offen: window.__offen || {} };
    const L = Object.values(D.laeufe);
    if (m.act === 'pruefen') { const id = m.kennung === 'unklar' ? (m.modul || 'alle') + '.unklar' : [m.modul || 'alle', m.gruppe === 'mod' ? '' : m.gruppe, m.kennung].filter(Boolean).join('.'); return (D.laeufe[id] || L[0]).r; }
    if (m.act === 'bericht') { const x = L.find((l) => l.r.id === m.nr); return { bericht: x.b, text: m.echt ? x.te : x.t }; }
    return { ok: true, id: 'a1b2c3d4e5' }; };
  window.__mkHass = (s) => { const h = alt(s); return { ...h, callWS: ws(h.callWS) }; };
  el.hass = window.__mkHass(window.__states); }"""


@pytest.fixture(scope="module")
def browser():
    with sync.sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        yield b
        b.close()


def _seite(browser, g="imac"):
    ctx, pg, fehler = U.neue_seite(browser, g)
    pg.evaluate("() => swMethodenSync()")
    pg.evaluate(MOCK, DATEN)
    return ctx, pg, fehler


def _tipp(pg, text):
    pg.locator(".fcsh button", has_text=text).first.click()
    pg.wait_for_timeout(60)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_weg_bis_zum_ticket(browser, g):
    ctx, pg, fehler = _seite(browser, g)
    U.zeige(pg, "fh")
    pg.locator(".fcfuss button").click()
    pg.wait_for_selector(".fcsh .fcq")
    assert "Worum geht es" in pg.locator(".fcq").inner_text()          # Modul steht schon fest
    for t in ("Regeln, Werte, Kosten", "Ventil bleibt zu", "Bad"):
        _tipp(pg, t)
    assert pg.locator(".fcsh .btn2.pri").is_disabled()
    _tipp(pg, "Gerade jetzt"); _tipp(pg, "Weiter"); _tipp(pg, "Nichts davon"); _tipp(pg, "Jetzt prüfen")
    pg.wait_for_selector(".fcerg")
    assert "hat den Befehl nicht übernommen" in pg.locator(".fcerg").inner_text()
    ruf = pg.evaluate("() => window.__fc.find((x) => x.act === 'pruefen')")
    assert ruf["modul"] == "fh" and ruf["kennung"] == "ventil_zu" and ruf["ort"] and ruf["davor"] == "nichts" and ruf["panel"]["fe"]
    assert pg.evaluate("() => { const s = el.shadowRoot.querySelector('.fcsh'); return s.scrollWidth - s.clientWidth; }") <= 1
    # nichts in der Prüfkette ragt über den Rand (der Kasten schneidet ab, darum zählt die Breite der Zeilen)
    assert pg.evaluate("() => { const k = el.shadowRoot.querySelector('.fck'), r = k.getBoundingClientRect().right; return [...k.querySelectorAll('summary,li')].every((x) => x.getBoundingClientRect().right <= r + 1); }")
    assert pg.evaluate("() => { const k = el.shadowRoot.querySelector('.fck'); return k.scrollHeight - k.clientHeight; }") <= 1    # auch unten nichts abgeschnitten
    _tipp(pg, "Als Ticket melden")
    pg.wait_for_selector(".fcsh >> text=Verstanden"); _tipp(pg, "Verstanden")
    pg.wait_for_selector(".fcpre")
    assert "Raum A" in pg.locator(".fcpre").inner_text()
    pg.locator(".fcsh [data-act=fcxecht]").click(); pg.wait_for_timeout(100)
    assert "Bad" in pg.locator(".fcpre").inner_text()
    pg.locator("#fczus").fill("Seit gestern")
    _tipp(pg, "Als Ticket senden"); pg.wait_for_selector("text=Dein Ticket ist angelegt")
    s = pg.evaluate("() => window.__fc.find((x) => x.act === 'senden')")
    assert s["zusatz"] == "Seit gestern" and s["echt"] is True and s["tid"] == ""
    assert not fehler
    ctx.close()


def test_suche_offenes_ticket_und_warnung(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { window.__offen = { 'sf.weg': { id: 'ffffffffff', n: 'Melder weg' } }; window.__priv = true; }")
    pg.evaluate("() => el._fcOpen()"); pg.wait_for_selector("#fcq")
    pg.locator("#fcq").type("melder offline")
    assert pg.evaluate("() => el.shadowRoot.activeElement && el.shadowRoot.activeElement.id") == "fcq"
    _tipp(pg, "Melder nicht erreichbar")
    assert "warnt im Moment vielleicht nicht" in pg.locator(".fcwarn").inner_text()
    _tipp(pg, "Immer wieder mal"); _tipp(pg, "Weiter"); _tipp(pg, "Jetzt prüfen"); pg.wait_for_selector(".fcerg")
    _tipp(pg, "Als Ticket melden"); pg.wait_for_selector(".fcpre")
    _tipp(pg, "An dieses Ticket hängen"); pg.wait_for_selector("text=hängt an deinem Ticket")
    assert pg.evaluate("() => window.__fc.find((x) => x.act === 'senden').tid") == "ffffffffff" and not fehler
    ctx.close()


def test_messung_zaehlt_neuzeichnen_und_tipp(browser):
    ctx, pg, fehler = _seite(browser)
    U.zeige(pg, "fh")
    r = pg.evaluate("""async () => { const erg = []; el._fcLauf = (R) => { erg.push(R); };
      el._modal = { type: 'fcx', s: 'messen', w: {} }; const M = el._modal;
      el._fcM = { modal: M, b: 'T' }; el._modal = null; el._fcMessen(); await new Promise((r) => setTimeout(r, 120));
      const b = document.createElement('button'); b.textContent = 'Ohne Wirkung'; el.shadowRoot.querySelector('#main').append(b); b.click();
      await new Promise((r) => setTimeout(r, 1700)); return erg[0]; }""")
    assert r["tipp"]["was"] == "Ohne Wirkung" and r["tipp"]["knopf"] and not r["tipp"]["wirkung"], r
    assert pg.locator(".fcleiste").count() == 0 and not fehler
    ctx.close()


def test_einstieg_in_system_und_ticket(browser):
    ctx, pg, fehler = _seite(browser)
    pg.evaluate("() => { window.__priv = true; el._stOpen = true; el._stA = 'sy'; el._render(); }"); pg.wait_for_timeout(300)
    assert "Fehler-Check" in pg.evaluate("() => { const b = document.createElement('div'); b.innerHTML = el._fcRow((i, t, s, a) => `<button data-act='${a}'>${t}</button>`); return b.textContent; }")
    pg.evaluate("() => { el._stOpen = false; el._supOpen(); }"); pg.wait_for_timeout(200)
    pg.evaluate("() => { Object.assign(el._modal, { view: 'new', cat: 'fehler', f: {} }); el._renderModal(); }")
    pg.locator(".fctk button").click(); pg.wait_for_selector("#fcq")
    assert not fehler
    ctx.close()
