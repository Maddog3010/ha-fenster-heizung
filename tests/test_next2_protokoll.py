"""next2 N7 – Entscheidungs-Protokoll: Logik im Kern, Karte „Heute entschieden“, Blatt „Warum?“, Verlauf und „Rückgängig“.

Die Rückwege der Module (Fenster, Heizplan, Absenkung, Warmwasser, Heizstab, Wallbox) laufen in tests/ha im echten Home Assistant.
"""
from __future__ import annotations

import importlib.util
import json
import pathlib
import re
import sys
from datetime import datetime, timedelta, timezone

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
BE = ROOT / "custom_components" / "fenster_heizung"
_spec = importlib.util.spec_from_file_location("protokoll_logic", BE / "kern" / "protokoll_logic.py")
L = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(L)
T0 = datetime(2026, 12, 19, 9, 0, tzinfo=timezone.utc).timestamp()


# ---------------------------------------------------------------- Logik
def test_nur_die_juengste_entscheidung_einer_gruppe_geht_zurueck():
    p = L.Protokoll()
    a = p.neu(T0, "ww", "stab_an", "an", g="stab", rueck="aus bis 22 Uhr")
    assert p.sperre(a, T0 + 5) == ""
    andere = p.neu(T0 + 5, "ww", "plan", "Soll", g="soll", rueck="x")
    assert p.sperre(a, T0 + 6) == "" and p.sperre(andere, T0 + 6) == ""
    b = p.neu(T0 + 10, "ww", "stab_aus", "aus", g="stab", rueck="wieder an")
    assert "neuere" in p.sperre(a, T0 + 11) and p.sperre(b, T0 + 11) == ""


def test_abgelaufen_zurueckgenommen_und_ohne_rueckweg():
    p = L.Protokoll()
    a = p.neu(T0, "fh", "plan", "x", g="soll:1", rueck="y", bis=T0 + 60)
    assert p.sperre(a, T0 + 59) == "" and p.sperre(a, T0 + 60) == "Schon vorbei."
    b = p.neu(T0, "ww", "legionellen", "x", g="soll")
    assert "nicht zurücknehmen" in p.sperre(b, T0) and "geht" not in p.sicht(b, T0)
    c = p.neu(T0, "ev", "start", "x", g="laden", rueck="y")
    p.zurueckgenommen(c, T0 + 1, "Alex", "Laden pausiert", T0 + 100)
    assert p.sperre(c, T0 + 2) == "Schon zurückgenommen."
    assert p.haelt(c, T0 + 2) and not p.haelt(c, T0 + 100)
    assert p.wieder("ev", "laden") is c and not p.haelt(c, T0 + 2) and p.wieder("ev", "laden") is None


def test_von_hand_geaendert_steht_im_eintrag():
    p = L.Protokoll()
    a = p.neu(T0, "fh", "pause", "x", rueck="y")
    p.geaendert(a, "Schon geändert um 9:40 Uhr")
    s = p.sicht(a, T0)
    assert s["hin"] == "Schon geändert um 9:40 Uhr" and "geht" not in s


def test_kleine_schritte_werden_zusammengefasst():
    p = L.Protokoll()
    p.neu(T0, "fh", "wetter", "19", g="soll:1", zusammen=600)
    e = p.neu(T0 + 300, "fh", "wetter", "20", g="soll:1", zusammen=600)
    assert len(p.liste) == 1 and e["n"] == 2 and e["t"] == T0 and e["titel"] == "20"
    p.neu(T0 + 2000, "fh", "wetter", "21", g="soll:1", zusammen=600)
    assert len(p.liste) == 2
    p.neu(T0, "ev", "start", "lädt", "6 A", g="laden")
    assert p.nachtrag("ev", "laden", "start", "16 A") and not p.nachtrag("ev", "laden", "start", "16 A") and not p.nachtrag("ev", "laden", "stopp", "8 A")
    assert p.liste[-1]["unter"] == "16 A" and p.liste[-1]["n"] == 2


def test_30_tage_und_hoechstens_2000():
    p = L.Protokoll()
    p.neu(T0 - 31 * 86400, "ww", "a", "alt")
    p.neu(T0 - 29 * 86400, "ww", "b", "noch da")
    p.kuerzen(T0)
    assert [e["titel"] for e in p.liste] == ["noch da"]
    for i in range(L.MAX + 50):
        p.neu(T0 + i, "ww", f"x{i}", str(i))
    assert len(p.liste) == L.MAX and p.liste[-1]["id"] == p.nr


def test_laden_uebersteht_kaputte_daten_und_behaelt_fruehe_eintraege():
    p = L.Protokoll()
    p.neu(T0, "fh", "pause", "früh")
    p.laden({"nr": 7, "liste": [{"id": 3, "t": T0 - 100, "m": "ww", "titel": "ok", "a": "a", "g": "a"}, {"id": "x"}, None, 5]}, T0)
    assert [(e["id"], e["titel"]) for e in p.liste] == [(3, "ok"), (8, "früh")]
    p = L.Protokoll()
    p.laden("Unsinn", T0)
    assert p.liste == [] and p.neu(T0, "ww", "a", "x")["id"] == 1


def test_altes_wallbox_protokoll_uebernehmen():
    p = L.Protokoll()
    p.neu(T0, "ww", "a", "neu")
    n = p.uebernehmen([{"t": T0 - 50, "m": "ev", "a": "start", "g": "laden", "titel": "Laden gestartet"}, {"t": T0 - 40 * 86400, "m": "ev", "a": "stopp", "g": "laden", "titel": "zu alt"}], T0)
    assert n == 1 and [(e["id"], e["titel"]) for e in p.liste] == [(1, "Laden gestartet"), (2, "neu")]
    s = p.sicht(p.liste[0], T0)
    assert "geht" not in s and "gilt" not in s


def test_verlauf_seiten_und_heute():
    p = L.Protokoll()
    for i in range(5):
        p.neu(T0 - 86400 * (4 - i), "ww" if i % 2 else "fh", f"a{i}", str(i))
    v = p.verlauf(T0, anzahl=2)
    assert [e["titel"] for e in v["liste"]] == ["4", "3"] and v["mehr"]
    v = p.verlauf(T0, vor=v["liste"][-1]["id"], anzahl=10)
    assert [e["titel"] for e in v["liste"]] == ["2", "1", "0"] and not v["mehr"]
    assert [e["titel"] for e in p.verlauf(T0, "ww")["liste"]] == ["3", "1"]
    assert [e["titel"] for e in p.heute(T0, timezone.utc)] == ["4"]


def test_schreibweise():
    assert (L.leistung(850), L.leistung(2600), L.leistung(2000), L.grad(21), L.grad(18.5), L.zahl(-0.04)) == ("850 W", "2,6 kW", "2 kW", "21 °C", "18,5 °C", "0")


def test_rechte_und_schnittstelle():
    api = (BE / "api.py").read_text(encoding="utf-8")
    i = api.index("async def ws_protokoll_zurueck")
    assert "require_admin" in api[api.rindex("\n\n\n", 0, i):i]
    i = api.index("def ws_protokoll_get")
    assert "require_admin" not in api[api.rindex("\n\n\n", 0, i):i]
    assert "ws_protokoll_get, ws_protokoll_zurueck" in api


def test_verlauf_laesst_jedes_modul_zu_das_schreibt_oder_einen_filter_hat():
    """Fehler 210c21730b0c: „Verlauf“ in Modul 13 schickte „bt“, die Schnittstelle kannte nur fh, ww, ev und hp."""
    api = (BE / "api.py").read_text(encoding="utf-8")
    erlaubt = set(re.findall(r'"(\w*)"', re.search(r'protokoll_get", vol\.Optional\("modul", default=""\): vol\.In\(\[(.*?)\]\)', api).group(1)))
    js = "\n".join(f.read_text(encoding="utf-8") for f in sorted((ROOT / "frontend-src" / "parts").glob("1*.js")))
    filter_ = set(re.findall(r"(\w+): \[", re.search(r"static N2PE = \{(.*?)\};", js).group(1)))
    karten = set(re.findall(r'_n2PeModul\("(\w+)"\)', js))
    schreibt = {m for f in BE.rglob("*.py") for m in re.findall(r'\bprotokoll\((?:self\.)?hass, "(\w+)"', f.read_text(encoding="utf-8"))}
    assert {"bt", "gs", "rb"} <= filter_ and "bt" in schreibt
    assert not (filter_ | karten | schreibt) - erlaubt, sorted((filter_ | karten | schreibt) - erlaubt)


def test_schaltende_module_schreiben_ins_protokoll():
    """Regel R13 im Modul-Schema."""
    for datei, handlungen in {"heizung_protokoll.py": ["pause", "weiter", "plan", "absenkung", "zurueck"], "wasser_protokoll.py": ["plan", "legionellen", "stab_an", "stab_aus", "schutz"],
                              "wallbox_protokoll.py": ["start", "stopp", "ziel"]}.items():
        t = (BE / datei).read_text(encoding="utf-8")
        for h in handlungen:
            assert f'"{h}"' in t, (datei, h)


# ---------------------------------------------------------------- Oberfläche
pytest.importorskip("playwright.sync_api")
from playwright.sync_api import expect, sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

JETZT = datetime.fromisoformat(U.ZEIT)


def _t(h, m, tage=0):
    return (JETZT.replace(hour=h, minute=m) - timedelta(days=tage)).timestamp()


def daten():
    g = L.grund
    return [
        {"id": 9, "t": _t(9, 21), "m": "fh", "a": "pause", "titel": "Bad: Heizung pausiert", "unter": "Fenster seit 9:16 offen", "frage": "Bad: Warum pausiert die Heizung?", "gilt": True, "geht": True,
         "satz": "Seit 9:16 Uhr ist ein Fenster offen. Damit die Wärme nicht nach draußen geht, wartet die Heizung.", "gruende": [g("Fenster Bad", "länger als 5 Min. offen", "seit 9:16"), g("Außentemperatur", "unter 15 °C", "4 °C")],
         "rueck": "Der Raum heizt weiter, obwohl das Fenster offen ist. Das gilt, bis das Fenster einmal zu war."},
        {"id": 8, "t": _t(9, 12), "m": "ev", "a": "start", "titel": "ID.4 lädt mit Sonne", "unter": "3,9 kW Überschuss, 16 A auf 1 Phase", "frage": "Warum lädt ID.4?", "gilt": True, "geht": True, "satz": "Die Sonne liefert mehr, als das Haus braucht.",
         "gruende": [g("Auto", "angesteckt", "ja"), g("Überschuss", "mindestens 1,4 kW", "3,9 kW")], "rueck": "Das Laden pausiert."},
        {"id": 7, "t": _t(9, 2), "m": "ww", "a": "stab_an", "titel": "Heizstab eingeschaltet", "unter": "2,6 kW Überschuss, Akku bei 74 %", "frage": "Warum heizt der Heizstab?", "gilt": True, "geht": True,
         "satz": "Die Sonne liefert mehr, als das Haus braucht. Statt ins Netz geht der Strom in den Speicher.",
         "gruende": [g("Überschuss", "mindestens 2 kW", "2,6 kW"), g("Akku", "mindestens 50 %", "74 %"), g("Speicher oben", "Sonne darf bis 60 °C", "54,5 °C"), g("Jemand ist zu Hause", "nicht abwesend", "ja")],
         "rueck": "Der Heizstab geht aus und bleibt bis 22 Uhr aus, auch wenn die Sonne scheint."},
        *[{"id": 6 - i, "t": _t(6, 0), "m": "fh", "a": "plan", "titel": f"{r}: heizt auf 21 °C", "unter": "Heizplan ab 6:00 Uhr", "frage": f"{r}: Warum 21 °C?", "satz": "So steht es im Heizplan.", "gruende": [g("Heizplan", "ab 6:00 Uhr", "21 °C")], "gilt": True, "geht": True, "rueck": "Zurück."}
          for i, r in enumerate(["Wohnzimmer", "Küche", "Flur"])],
        {"id": 3, "t": _t(5, 30), "m": "ww", "a": "legionellen", "titel": "Legionellenschutz läuft", "unter": "Einmal auf 60 °C", "frage": "Warum läuft der Legionellenschutz?", "satz": "Einmal in der Woche.", "gruende": []},
    ]


ALT = [{"id": 2, "t": _t(22, 0, 1), "m": "ww", "a": "plan", "titel": "Warmwasser abgesenkt auf 42 °C", "unter": "Zeitplan ab 22:00 Uhr", "gruende": [], "rueck": "x", "geht": False, "zu": "Schon vorbei."},
       {"id": 1, "t": _t(17, 48, 1), "m": "ev", "a": "ziel", "titel": "Laden beendet", "unter": "Ziel 80 % erreicht", "gruende": []}]

SETZEN = """([heute, alt, admin]) => {
  window.__pr = []; window.__heute = heute;
  const h = el._hass, vor = h.callWS;
  const ws = async (m) => {
    if (m.type === 'fenster_heizung/protokoll_get') { const a = [...window.__heute, ...alt].filter((e) => !m.modul || e.m === m.modul); return { liste: a, mehr: false }; }
    if (m.type === 'fenster_heizung/protokoll_zurueck') { window.__pr.push(m);
      const e = window.__heute.find((x) => x.id === m.nr); if (e.hand) throw { code: 'nicht_moeglich', message: 'Schon geändert um 9:40 Uhr' };
      const n = m.auto ? { ...e, haelt: false } : { ...e, geht: false, haelt: true, weg: { t: 1766133780, wer: 'Alex', text: 'Heizstab aus, bleibt aus bis 22:00' } };
      window.__heute = window.__heute.map((x) => (x.id === m.nr ? n : x));
      return { text: m.auto ? 'Der Heizstab folgt wieder der Sonne' : 'Heizstab aus, bleibt aus bis 22:00', eintrag: n }; }
    return vor(m); };
  el._hass = { ...h, callWS: ws, user: { ...h.user, is_admin: admin } };
  el._n2PeAbo(); const D = swNext2.daten; D.setze('protokoll', D.abos.get('protokoll'), { heute }, 1); el._render();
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


@pytest.fixture()
def seite(browser):
    offen = []

    def neu(g="imac", modul="st", admin=True, heute=None):
        ctx, pg, fehler = U.neue_seite(browser, g)
        M.einrichten(pg)
        U.zeige(pg, modul)
        pg.evaluate(SETZEN, [json.loads(json.dumps(daten() if heute is None else heute)), ALT, admin])
        pg.wait_for_timeout(200)
        offen.append((ctx, fehler))
        return pg
    yield neu
    for ctx, fehler in offen:
        assert not fehler, fehler
        ctx.close()


def test_karte_heute_entschieden(seite):
    pg = seite()
    k = pg.locator("[data-n2k=entschieden]")
    z = k.locator(".n2pez")
    assert z.count() == 4
    assert z.nth(3).locator("b").inner_text() == "3 Räume wärmer gestellt"   # drei Räume um 6:00 = eine Zeile
    r = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .n2h .l > [data-n2k]')].map((x) => x.dataset.n2k)")
    assert r.index("entschieden") == r.index("plan") + 1


def test_ohne_eintraege_keine_karte(seite):
    pg = seite(heute=[])
    assert pg.locator("[data-n2k=entschieden]").count() == 0
    pg.evaluate("() => { el._edit = true; el._render(); }")
    assert pg.locator("[data-n2k=entschieden]").count() == 1   # beim Anpassen sichtbar, damit sie sich verschieben lässt


def test_eigene_anordnung_bekommt_die_karte_hinter_dem_plan(seite):
    pg = seite()
    r = pg.evaluate("""() => { localStorage.setItem('sw_n2_heute', JSON.stringify({ l: ['plan', 'kennzahlen', 'unten'], r: ['hinweise', 'schnell', 'woche'], aus: [] })); return el._n2HK().l; }""")
    assert r == ["plan", "entschieden", "kennzahlen", "unten"]


def test_warum_und_rueckgaengig(seite):
    pg = seite()
    pg.locator(".n2pez", has_text="Heizstab eingeschaltet").click()
    b = pg.locator("sw-blatt.n2peb")
    expect(b).to_have_attribute("offen", "")
    assert b.evaluate("(x) => x.titel") == "Warum heizt der Heizstab?"
    assert b.locator(".n2per i.ja").count() == 4 and "bis 22 Uhr aus" in b.locator(".n2peh").inner_text()
    b.locator("[data-act=n2peo]").click()
    assert b.locator(".n2pea button").inner_text() == "Jetzt voll aufheizen"
    b.locator("[data-act=n2per]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__pr") == [{"type": "fenster_heizung/protokoll_zurueck", "nr": 7, "auto": False}]
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-blatt.n2peb').offen") is False
    z = pg.locator(".n2pez.weg")
    assert z.count() == 1 and "zurückgenommen von Alex" in z.inner_text()
    assert "Heizstab aus, bleibt aus bis 22:00" in pg.evaluate("() => el.shadowRoot.querySelector('sw-rueckmeldung').shadowRoot.textContent")
    z.click()
    assert b.locator("[data-act=n2per]").count() == 0
    b.locator("[data-act=n2peu]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__pr[1].auto") is True


def test_schon_geaendert_wird_im_blatt_gesagt(seite):
    d = daten()
    d[2]["hand"] = True
    pg = seite(heute=d)
    pg.locator(".n2pez", has_text="Heizstab eingeschaltet").click()
    b = pg.locator("sw-blatt.n2peb")
    b.locator("[data-act=n2per]").click()
    expect(b.locator(".n2peh.rot")).to_contain_text("Schon geändert um 9:40 Uhr")
    assert pg.locator(".n2pez.weg").count() == 0 and b.locator("[data-act=n2per]").is_enabled()


def test_ohne_adminrechte_nur_lesen(seite):
    pg = seite(admin=False)
    pg.locator(".n2pez", has_text="Heizstab eingeschaltet").click()
    b = pg.locator("sw-blatt.n2peb")
    assert b.locator(".n2per").count() >= 4 and b.locator("button.n2pek").count() == 0
    assert "nur Administratoren" in b.locator(".n2peh").inner_text()


def test_legionellenschutz_nur_warum(seite):
    pg = seite(modul="ww")
    pg.locator(".n2pez", has_text="Legionellenschutz").click()
    b = pg.locator("sw-blatt.n2peb")
    assert b.locator("[data-act=n2per]").count() == 0 and "Sicherheit" in b.locator(".n2peh").inner_text()


def test_verlauf_mit_filter_und_zurueck(seite):
    pg = seite()
    pg.locator("[data-n2k=entschieden] [data-act=n2pev]", has_text="Alle").click()
    b = pg.locator("sw-blatt.n2peb")
    expect(b.locator(".n2pez")).to_have_count(9)
    assert b.locator("h4").all_inner_texts() == ["HEUTE", "GESTERN"]
    b.locator(".n2pec button", has_text="E-Auto").click()
    expect(b.locator(".n2pez")).to_have_count(2)
    b.locator(".n2pez", has_text="Laden beendet").click()
    assert b.evaluate("(x) => x.titel") == "Laden beendet"
    b.locator(".n2pez0").click()
    expect(b.locator(".n2pez")).to_have_count(2)


@pytest.mark.parametrize("modul,anzahl", [("fh", 2), ("ww", 2), ("ev", 1)])
def test_karte_in_den_modulen(seite, modul, anzahl):
    pg = seite(modul=modul)
    if modul == "fh":   # seit 2027.1.1n6 ein Reiter der Auswertung
        pg.locator("[data-act=fhtabw][data-k=v]").click()
        pg.wait_for_timeout(200)
    k = pg.locator("sw-karte.fhau" if modul == "fh" else ".n2pem")
    assert k.locator(".n2pez").count() == anzahl
    k.locator("[data-act=n2pev]").first.click()
    expect(pg.locator("sw-blatt.n2peb .n2pec .on")).to_have_text({"fh": "Heizung", "ww": "Warmwasser", "ev": "E-Auto"}[modul])


@pytest.mark.parametrize("g", ["ipad", "iphone"])
@pytest.mark.parametrize("modul", ["st", "fh", "ww", "ev"])
def test_kein_seitlicher_ueberlauf(seite, g, modul):
    pg = seite(g, modul)
    assert pg.evaluate("() => document.scrollingElement.scrollWidth <= innerWidth")
    pg.evaluate("() => el._n2PeAct('n2pew', '7')")
    pg.wait_for_timeout(300)
    if g == "iphone":
        r = pg.locator("sw-blatt.n2peb [data-act=n2per]").bounding_box()
        assert r["height"] >= 44 and r["y"] + r["height"] <= pg.viewport_size["height"], r


def test_am_handy_vor_dem_plan(seite):
    pg = seite("iphone")
    r = pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .n2h > [data-n2k]')].map((x) => x.dataset.n2k)")
    assert r.index("entschieden") == r.index("plan") - 1


def test_eauto_reiter_am_handy(seite):
    """Fehler aus 2027.1.1n3: „Fahrzeuge“ war abgeschnitten, der Einstellungen-Knopf stand allein in einer Zeile."""
    pg = seite("iphone", "ev")
    r = pg.evaluate("""() => { const q = el.shadowRoot.querySelector('sw-modulseite'), B = [...el.shadowRoot.querySelectorAll('.evtabs button')].map((x) => x.getBoundingClientRect()),
      ek = q.shadowRoot.querySelector('.ek').getBoundingClientRect(), t = q.shadowRoot.querySelector('h1').getBoundingClientRect(), x = el.shadowRoot.querySelector('.evtabs');
      return { rechts: Math.max(...B.map((b) => b.right)), breit: B.map((b) => Math.round(b.width)), y: new Set(B.map((b) => b.top)).size, hoch: B[0].height, ek: [ek.top, ek.right], titel: [t.top, t.right], sw: x.scrollWidth - x.clientWidth, n: B.length }; }""")
    assert r["n"] == 2 and r["y"] == 1 and len(set(r["breit"])) == 1 and 370 <= r["rechts"] <= 390 and r["sw"] <= 0 and r["hoch"] >= 44, r
    assert r["ek"][0] <= r["titel"][0] + 10 and r["ek"][1] <= 390, r


def test_wallbox_protokoll_bleibt_erreichbar(seite):
    pg = seite(modul="ev")
    pg.evaluate("() => { el._wbD.snap.log = [{ t: new Date().toISOString(), x: 'Laden an, 10 A.', k: 'cmd' }, { t: new Date().toISOString(), x: 'Wallbox nicht erreichbar.', k: 'err' }]; el._eaAuf('log'); }")
    b = pg.locator("sw-blatt.n2eab")
    expect(b.locator(".m8li > div")).to_have_count(2)
    b.locator("[data-act=n2eal][data-k=err]").click()
    expect(b.locator(".m8li > div")).to_have_count(1)
