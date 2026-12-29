"""next2 N10 – Hausplan: Logik an vier Testtagen (sonnig, trüb, billig, teuer), Seite „Plan“, Karte auf „Heute“, Freigaben und Not-Aus.
Das echte Home Assistant prüft tests/ha/test_hausplan_echt.py."""
from __future__ import annotations

import importlib.util
import json
import pathlib
import sys
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
_s = importlib.util.spec_from_file_location("fh_hausplan_logic", ROOT / "custom_components" / "fenster_heizung" / "kern" / "hausplan_logic.py")
H = importlib.util.module_from_spec(_s)
_s.loader.exec_module(H)
TZ = ZoneInfo("Europe/Berlin")


def ts(h: int, m: int = 0, tag: int = 19) -> float:
    return datetime(2026, 12, tag, h, m, tzinfo=TZ).timestamp()


JETZT = ts(9, 41)
DYN = lambda h: 22.0 if 1 <= h < 5 else 38.0 if 17 <= h < 20 else 29.0  # noqa: E731
TAGE = {"sonnig": (3.0, DYN), "trueb": (0.3, DYN), "billig": (0.6, lambda h: 5.0 if 11 <= h < 14 else 30.0), "teuer": (1.2, lambda h: 60.0 if h >= 15 else 45.0)}


def eingabe(name: str = "sonnig", **k) -> dict:
    sonne, preis = TAGE[name]
    d0 = int(ts(0))
    pv = {d0 + h * 3600: sonne * w for h, w in zip(range(8, 17), [.3, .7, 1.2, 1.6, 1.7, 1.5, 1.0, .5, .1])}
    return {"jetzt": JETZT, "tz": TZ, "pv": pv, "preis": [{"s": d0 + i * 3600, "d": 3600, "ct": preis(i % 24)} for i in range(48)], "einspeise": 8.0, "grund_kw": 0.4,
            "akku": {"soc": 45, "cap": 10}, "auto": {"kwh": 9, "bis": ts(7, 0, 20), "kw": 3.7, "name": "ID.4", "ziel": 80, "ohne": [[JETZT, JETZT + 2.45 * 3600]]},
            "ww": {"kwh": 2.6, "kw": 2, "von": 9, "bis": 16, "ziel": 55, "ohne": [[ts(17), ts(18, 30)]]},
            "heizung": {"kwh": 2.2, "kw": 1.1, "k": 1, "von": 10, "bis": 16, "ohne": [[ts(17), ts(19)]]},
            "geraete": [{"id": "wm", "name": "Waschmaschine", "typ": "wasch", "kwh": .9, "min": 100, "ohne": [[ts(18), ts(19, 40)]]},
                        {"id": "sp", "name": "Spülmaschine", "typ": "spuel", "kwh": 1.1, "min": 105, "ohne": [[ts(20), ts(21, 45)]]}], **k}


# ---------------------------------------------------------------- Logik
@pytest.mark.parametrize("name", TAGE)
def test_testtage_halten_grenzen_und_kosten_nie_mehr(name):
    P = H.planen(eingabe(name))
    assert P["bilanz"]["mit"] <= P["bilanz"]["ohne"] + 0.01 and P["satz"]
    B = {b["zeile"]: b for b in P["bloecke"] if b["zeile"] != "akku"}
    assert B["auto"]["e"] <= ts(7, 0, 20) and sum(b["kwh"] for b in P["bloecke"] if b["zeile"] == "auto") == pytest.approx(9, abs=0.3)   # das Ziel des Autos gilt immer
    for b in P["bloecke"]:
        assert b["s"] < b["e"] and b["e"] >= JETZT and b["titel"] and b["text"]
        if b["zeile"] == "ww":
            assert ts(9) <= b["s"] and b["e"] <= ts(16)
        if b["zeile"].startswith("g:"):
            t = datetime.fromtimestamp(b["s"], TZ)
            assert H.TAG_VON <= t.hour < H.TAG_BIS                      # Geräte starten nie nachts


def test_sonnig_nutzt_die_sonne_mehr_als_ohne_plan():
    b = H.planen(eingabe("sonnig"))["bilanz"]
    assert b["sonne"] > b["sonne_ohne"] and b["mit"] < b["ohne"]


def test_trueb_laedt_das_auto_nachts_guenstig():
    P = H.planen(eingabe("trueb"))
    a = [b for b in P["bloecke"] if b["zeile"] == "auto"]
    assert all(b["quelle"] == "netz" and 1 <= datetime.fromtimestamp(b["s"], TZ).hour < 5 for b in a)


def test_billig_nutzt_die_billigen_stunden():
    P = H.planen(eingabe("billig"))
    a = [b for b in P["bloecke"] if b["zeile"] == "auto"]
    assert any(11 <= datetime.fromtimestamp(b["s"], TZ).hour < 14 for b in a) and min(b["ct"] for b in a) <= 8


def test_teuer_meidet_den_abend():
    P = H.planen(eingabe("teuer"))
    for b in P["bloecke"]:
        if b["zeile"].startswith("g:") or b["zeile"] == "ww":
            assert datetime.fromtimestamp(b["s"], TZ).hour < 15


def test_leere_eingaben_und_reihenfolge():
    P = H.planen({"jetzt": JETZT, "tz": TZ})
    assert P["bloecke"] == [] and P["satz"]
    assert H.reihenfolge(["geraete", "quatsch", "geraete"])[0] == "geraete" and set(H.reihenfolge(None)) == set(H.RANG)


# ---------------------------------------------------------------- Oberfläche
CFG = {"stufen": {"auto": "steuern", "ww": "steuern"}, "grund": "vorschlagen", "ww": {"art": "stab", "von": 9, "bis": 16, "max": 55, "kw": 0}, "heizung": {"art": "wp", "von": 10, "bis": 16, "k": 1},
       "geraete": {}, "rang": list(H.RANG), "push": {"an": False, "to": []}}
NAMEN = {"ww": "Warmwasser", "heizung": "Heizung", "akku": "Akku", "auto": "E-Auto", "g:wm": "Waschmaschine", "g:sp": "Spülmaschine"}


def stand(name: str = "sonnig", stopp: bool = False, **k) -> dict:
    P = json.loads(json.dumps(H.planen(eingabe(name))))
    st = lambda z: "zeigen" if z == "akku" else CFG["stufen"].get(z, "vorschlagen")  # noqa: E731
    B = [{**b, "grad": b.get("k"), "k": f"{b['zeile']}|2026-12-19", "stufe": st(b["zeile"]), "frei": st(b["zeile"]) == "steuern", "ja": False} for b in P["bloecke"]]
    w = {b["zeile"]: {**b, "laden": False, "fern": False} for b in reversed(B) if b["stufe"] == "vorschlagen"}
    return {"bereit": True, "t": ts(9, 30), "von": P["von"], "bis": P["bis"], "satz": P["satz"], "kurve": P["kurve"], "bilanz": P["bilanz"], "ohne": P["ohne"], "bloecke": [] if stopp else B,
            "zeilen": [{"id": z, "name": n, "stufe": st(z), "typ": {"g:wm": "wasch", "g:sp": "spuel"}.get(z, "")} for z, n in NAMEN.items() if any(b["zeile"] == z for b in B)],
            "wartet": [] if stopp else sorted(w.values(), key=lambda b: b["s"]), "fehlt": [{"s": "car", "t": "Ladestand vom E-Auto", "u": "Der Plan rechnet mit der letzten Ladung.", "m": "ev"}],
            "stopp": {"t": ts(9, 38), "wer": "Alex", "zu": [{"zeile": "ww", "n": "Warmwasser", "t": "zurück auf den Zeitplan"}]} if stopp else None, "sponsor": True, "erinnern": True, "cfg": CFG, **k}


FREI = {"cfg": CFG, "sponsor": True, "da": {"ww": True, "auto": True, "heizung": True, "akku": True}, "stufen": {"ww": "steuern", "auto": "steuern", "heizung": "vorschlagen", "g:wm": "vorschlagen", "g:sp": "vorschlagen"},
        "ww_art": "stab", "geraete": [{"id": "wm", "name": "Waschmaschine", "typ": "wasch"}, {"id": "sp", "name": "Spülmaschine", "typ": "spuel"}], "tasten": [{"e": "button.wm_start", "n": "Waschmaschine Start"}],
        "melder": [{"e": "binary_sensor.wm_remote", "n": "Waschmaschine Fernstart"}], "dienste": ["notify.mobile_app_iphone"], "rang_namen": H.RANG_NAME}
MOCK = """([S, F, X]) => { window.__pn = []; el._pnD = S; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); if (!t.startsWith('hausplan_')) return alt(m); window.__pn.push(m);
    if (t === 'hausplan_get') return m.freigaben ? F : S; return m.act === 'notaus' ? X : S; }; return h; }; el.hass = window.__mkHass(window.__states); el._pnD = S; el._render(); }"""
ARG = [stand(), FREI, stand(stopp=True)]

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

import musterhaus as M  # noqa: E402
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

    def neu(g="imac", wo="pn", frei=None, **k):
        ctx, pg, fehler = U.neue_seite(browser, g)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        M.einrichten(pg)
        pg.evaluate(MOCK, [stand(**k), {**FREI, **(frei or {})}, stand(stopp=True)])
        pg.evaluate("(w) => { el._mdActiveSet(w); el._render(); }", wo)
        pg.wait_for_timeout(300)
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


def _acts(pg):
    return pg.evaluate("() => window.__pn.filter((m) => m.type.endsWith('hausplan_act'))")


def test_seite_zeigt_plan_kosten_und_vorschlaege(seite):
    pg = seite()
    assert [x for x in _t(pg, "#main .pnn b")] == ["Sonne", "Warmwasser", "Heizung", "Akku", "E-Auto", "Waschmaschine", "Spülmaschine", "Strompreis"]
    assert "steuert" in _t(pg, "#main .pnn small")[1] and len(_t(pg, "#main .pns.pr i")) == 24
    assert any("Wartet auf dein Ja" in x for x in _t(pg, "#main .raside")) and any("Fehlt gerade" in x for x in _t(pg, "#main .raside"))
    n = len(_t(pg, "#main button.pnb"))
    _klick(pg, '#main [data-act="n2pnohne"][data-k="1"]')
    assert n and not _t(pg, "#main button.pnb") and _t(pg, "#main div.pnb")
    assert not _acts(pg)                                                # Ansehen schaltet nichts


def test_ja_nein_und_warum(seite):
    pg = seite()
    _klick(pg, '#main .raside [data-act="n2pnja"]')
    _klick(pg, '#main .raside [data-act="n2pnnein"]', 1)
    assert [m["act"] for m in _acts(pg)] == ["ja", "nein"] and all(m["k"] for m in _acts(pg))
    _klick(pg, "#main button.pnb")
    assert "So kam es dazu" in " ".join(_t(pg, "sw-blatt.n2pnb"))


def test_not_aus_mit_rueckfrage_und_wieder_an(seite):
    pg = seite()
    _klick(pg, '#main [data-act="n2pnaus"]')
    assert not _acts(pg)
    _klick(pg, 'sw-blatt.n2pnb [data-act="n2pnausj"]')
    t = " ".join(_t(pg, "#main sw-modulseite"))
    assert "Not-Aus ist an" in t and "Zurückgenommen" in t and "Legionellenschutz" in t
    _klick(pg, '#main [data-act="n2pnan"]')
    assert [m["act"] for m in _acts(pg)] == ["notaus", "an"] and _t(pg, "#main button.pnb")


def test_freigaben(seite):
    pg = seite()
    pg.evaluate("() => el._act('n2pnxopen', document.createElement('button'))")
    pg.wait_for_timeout(300)
    assert len(_t(pg, "sw-blatt.n2pnb .pnfr")) == 6
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-blatt.n2pnb [data-k=\"g:wm|steuern\"]')")   # ohne Fernstart kein „steuern“
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('[data-pnf=\"geraete|wm|start\"]'); s.value = 'button.wm_start'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, 'sw-blatt.n2pnb [data-k="g:wm|steuern"]')
    _klick(pg, 'sw-blatt.n2pnb [data-act="n2pnra"][data-k="0|1"]')
    _klick(pg, 'sw-blatt.n2pnb [data-act="n2pnsp"]')
    d = _acts(pg)[-1]["daten"]
    assert d["stufen"]["g:wm"] == "steuern" and d["geraete"]["wm"]["start"] == "button.wm_start" and d["rang"][0] == "akku"


def test_steuern_braucht_sponsor(seite):
    pg = seite(frei={"sponsor": False})
    pg.evaluate("() => el._act('n2pnxopen', document.createElement('button'))")
    pg.wait_for_timeout(300)
    _klick(pg, 'sw-blatt.n2pnb [data-k="heizung|steuern"]')
    assert any("Sponsor" in x for x in _t(pg, "sw-blatt.n2pnb [role=alert]"))


def test_ohne_administrator_nur_ansehen_und_not_aus(seite):
    pg = seite()
    pg.evaluate("() => { el._admin = () => false; el._render(); }")
    pg.wait_for_timeout(200)
    assert not _t(pg, '#main [data-act="n2pnja"]') and not _t(pg, '#main [data-act="n2pnxopen"]') and _t(pg, '#main [data-act="n2pnaus"]')


def test_handy_liste(seite):
    pg = seite("iphone")
    L = _t(pg, "#main .pnli button")
    assert L and not _t(pg, "#main .pnbild") and L == sorted(L, key=lambda x: L.index(x))
    assert pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth && el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth")


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_heute_zeigt_den_hausplan(seite, g):
    pg = seite(g, "st")
    k = " ".join(_t(pg, '#main [data-n2k="plan"]'))
    assert "Hausplan" in k and "Zum Plan" in k and _t(pg, '#main [data-n2k="wartet"] .pnw')
    _klick(pg, '#main [data-act="n2pngo"]')
    assert pg.evaluate("() => el._mdActive()") == "pn"


@pytest.mark.parametrize("zeiten", [((18, 22), (23, 24)), ((2, 3), (3.5, 4.5)), ((19, 20), (22.5, 23.5))])
def test_texte_an_den_balken_ueberdecken_sich_nicht(seite, zeiten):
    S = stand()
    b = S["bloecke"][0]
    S["bloecke"] = [{**b, "id": f"a{i}", "zeile": "akku", "quelle": q, "kwh": 2.8, "s": int(S["von"] + a * 3600), "e": int(S["von"] + e * 3600)} for i, ((a, e), q) in enumerate(zip(zeiten, ("sonne", "akku")))]
    S["zeilen"] = [{"id": "akku", "name": "Akku", "stufe": "zeigen", "typ": ""}]
    pg = seite()
    pg.evaluate("(S) => { el._pnD = S; el._render(); }", S)
    pg.wait_for_timeout(300)
    r = pg.evaluate("""() => [...el.shadowRoot.querySelectorAll('#main .pnbild .pnb')].flatMap((p) => { const s = p.querySelector('span'), n = p.parentElement.getBoundingClientRect();
      return [...s.children].filter((c) => c.offsetParent).slice(0, 1).map(() => { const q = document.createRange(); q.selectNodeContents(s); const x = q.getBoundingClientRect(), c = s.getBoundingClientRect(); return [Math.max(x.left, c.left), Math.min(x.right, c.right), c.left >= n.left - 1 && c.right <= n.right + 1]; }); })""")
    r.sort()
    assert all(x[2] for x in r) and all(a[1] <= c[0] + 1 for a, c in zip(r, r[1:])), r
    pg.screenshot(path=f"/tmp/m/hp_{int(zeiten[0][0])}.png")


@pytest.mark.parametrize("name", ["trueb", "teuer"])
def test_andere_tage_werden_gezeichnet(seite, name):
    pg = seite(name=name)
    assert _t(pg, "#main .pnb")


@pytest.mark.parametrize(("v", "sel"), [("pn", ".tm2pn .pnbild"), ("ra", ".tm2rag .rak")])
def test_tablet_modus_zeigt_plan_und_raeume(seite, v, sel):
    pg = seite("fire")
    pg.evaluate("(v) => { el._tmOn = () => true; el._tmView = v; el._render(); }", v)
    pg.wait_for_timeout(400)
    assert _t(pg, sel) and "noch nicht" not in " ".join(_t(pg, ".tmbody"))


@pytest.mark.parametrize("v", ["pn", "ra"])
def test_handy_kopf_ist_schmal(seite, v):
    pg = seite("iphone", v)
    pg.wait_for_timeout(500)
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main .bar').getBoundingClientRect().height") < 80


@pytest.mark.parametrize("v", ["pn", "ra"])
def test_seiten_ohne_modulnummer(seite, v):
    pg = seite("imac", v)
    pg.wait_for_timeout(300)
    assert "Modul 0" not in pg.evaluate("""() => { const o = []; const w = (r) => r.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) w(e.shadowRoot);
      if (e.localName !== 'style') e.childNodes.forEach((n) => { if (n.nodeType === 3) o.push(n.textContent); }); }); w(el.shadowRoot); return o.join(' '); }""")
