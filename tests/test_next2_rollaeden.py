"""next2: Modul 6 Rollläden & Beschattung – Räume, Fassade in 3D, Einstellungen-Blatt mit Auswahl und Fahrprobe."""
from __future__ import annotations

import json
import pathlib
import sys
from datetime import datetime, timedelta, timezone

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402
from test_beschattung_logic import L  # noqa: E402

FE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "frontend"
TZ = timezone(timedelta(hours=1))


def laden(e, name, bild, seite, zu, **k):
    return {"e": f"cover.{e}", "name": name, "raum": name, "rid": e, "bild": bild, "richtung": seite, "seite": seite, "zu": zu, "da": True, "faehrt": None, "bewegt": False, "offen": False, "kontakt": True,
            "tuer": False, "probe": "ok", "sonne": False, "schatten": True, "prozent": True, "halt": True, "fehler": "", "plan": [], "danach": [], "ruht": 0, "verlauf": [], "sperr": None, "ohne": "", "weil": "von Hand", "hitze": False, "hitze_nein": "", **k}


ALLE = [laden("wohnen", "Wohnzimmer", "wohnen", "S", 70, sonne=True), laden("terrasse", "Terrassentür", "wohnen", "S", 0, sonne=True, tuer=True, offen=True), laden("kueche", "Küche", "kueche", "S", 70, sonne=True),
        laden("buero", "Büro", "buero", "S", 70, sonne=True), laden("schlafen", "Schlafzimmer", "schlafen", "W", 100, kontakt=False), laden("bad", "Bad", "bad", "W", 0), laden("kind", "Kinderzimmer", "kind", "W", 0), laden("gast", "Gästezimmer", "raum", "O", 0)]


def stand(laeden=None, tag=(2026, 12, 19), uhr=9.683, tz=TZ, **w):
    A = ALLE if laeden is None else laeden
    B = L.bogen(datetime(*tag, tzinfo=tz), 51.16, 10.45)
    h, a = L.sonne((datetime(*tag, tzinfo=tz) + timedelta(hours=uhr)).timestamp(), 51.16, 10.45)
    cfg = L.sauber({"laeden": [{"e": x["e"], "tuer": x["tuer"], "probe": x["probe"]} for x in A]})
    auto = {"noch": [], "morgen": [], "hell": L.daemmerung(B)[0], "dunkel": L.daemmerung(B)[1], "feiertag": ""}
    hitze = {"hoch": w.pop("hoch", 7.0), "sonnig": True, "quelle": "laut Wetter aus Modul 9", "wert": "sonnig", "lernt": None, "aktiv": 0, "umzug": None, "umgezogen": False, "sicherheit": True, "rauch": False}
    return {"cfg": cfg, "an": True, "auto": auto, "hitze": hitze, "laeden": A, "sonne": {"h": round(h, 1), "a": round(a, 1), "bogen": B, "seiten": {s: L.zeiten(B, s) for s in L.SEITEN}}, "wetter": {"da": True, "sturm": False, "frost": False, "t": 4.5, **w}}


def mit_plan(stufe="steuern", tag=(2026, 12, 19), uhr=9.683, tz=TZ, **w):
    """Derselbe Tag mit Automatik: gerechnet mit der echten Logik, dazu ein Verlauf, eine Hand und eine offene Tür."""
    S = json.loads(json.dumps(stand(tag=tag, uhr=uhr, tz=tz, **w)))
    E, B, t0 = [x["e"] for x in S["laeden"]], S["sonne"]["bogen"], datetime(*tag, tzinfo=tz)
    S["cfg"]["zeiten"] = Z = L.zeiten_sauber({"stufe": stufe, "aus": [{"e": "cover.kind", "auf": "zeit", "ab": "zeit"}, {"e": "cover.schlafen", "auf": "nie"}]}, set(E))
    jetzt, P, M = t0.timestamp() + uhr * 3600, L.tagesplan(Z, E, t0, B, False), L.tagesplan(Z, E, t0 + timedelta(days=1), L.bogen(t0 + timedelta(days=1), 51.16, 10.45), False)
    for x in S["laeden"]:
        e = x["e"]
        x["plan"], x["danach"] = [[*f[:3], stufe == "steuern"] for f in P[e] if f[0] > jetzt] if stufe != "aus" else [], M[e]
        auf = next((f[0] for f in P[e] if not f[1]), None)
        x["verlauf"] = [[int(t0.timestamp()), 100, "auto"], *([[auf, 0, "auto"]] if auf and auf < jetzt else [])]
        if x["zu"] and x["zu"] < 100:
            x["verlauf"].append([int(jetzt - 1500), x["zu"], "auto"])
        if e == "cover.schlafen":
            x["verlauf"], x["ruht"], x["plan"] = [[int(t0.timestamp()), 100, "hand"]], int(t0.timestamp() + 28 * 3600), []
        if e == "cover.terrasse":
            x["sperr"] = {"von": int(jetzt - 5400), "bis": int(jetzt - 1800), "text": "Tür ist offen", "wartet": False}
    N = {x["e"]: x["name"] for x in S["laeden"]}
    S["auto"] |= {"noch": L.gruppen([(x["name"], *f) for x in S["laeden"] for f in x["plan"]]), "morgen": L.gruppen([(N[e], *f) for e in E for f in M[e]])}
    return S


def mit_hitze(stufe="steuern", uhr=13.4, **w):
    """Ein heißer Julitag: Der Süden steht im Schatten, der Westen kommt noch. Der Plan stammt aus der echten Logik."""
    tz, tag = timezone(timedelta(hours=2)), (2027, 7, 14)
    S = mit_plan(tag=tag, uhr=uhr, tz=tz, **{"t": 31.0, "hoch": 34.0, **w})
    B, jetzt, H = S["sonne"]["bogen"], datetime(*tag, tzinfo=tz).timestamp() + uhr * 3600, L.hitze_sauber({"stufe": stufe})
    S["cfg"] |= {"hitze": H, "rauch": True, "waerme": L.waerme_sauber({"stufe": "zeigen"})}
    P = L.tagesplan(S["cfg"]["zeiten"], [x["e"] for x in S["laeden"]], datetime(*tag, tzinfo=tz), B, False)
    for x in S["laeden"]:
        V = L.hitze_plan(H, P[x["e"]], L.zeiten(B, x["richtung"]), True)
        x["hitze"] = x["richtung"] == "S" and not x["tuer"] and stufe == "steuern"
        x["plan"] = [] if x["ruht"] else [f for f in V if f[0] > jetzt and not (x["tuer"] and f[2] == "sonneweg")]
        x["zu"] = 70 if x["hitze"] else 100 if x["e"] == "cover.schlafen" else 0
        s = next((f[0] for f in V if f[2] == "hitze" and f[0] < jetzt), None)
        x["verlauf"] = x["verlauf"][:2] + ([[s, 70, "auto"]] if x["hitze"] else [])
        if x["tuer"]:
            x["sperr"] = {"von": s, "bis": jetzt, "text": "Tür ist offen", "wartet": True}
    S["hitze"]["aktiv"] = sum(x["hitze"] for x in S["laeden"])
    S["auto"]["noch"] = L.gruppen([(x["name"], *f) for x in S["laeden"] for f in x["plan"]])
    return S


GEFUNDEN = [{"e": x["e"], "name": x["name"], "raum": x["raum"], "seite": x["seite"], "tuer": x["tuer"], "da": False} for x in ALLE[:3]]
MOCK = """(A) => { const [S, G, F] = A; window.__rb = []; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { if (!m.type.startsWith('fenster_heizung/beschattung_')) return alt(m); if (m.gefunden) return { gefunden: G }; if (m.type.endsWith('_get')) return el._rbD;
    window.__rb.push([m.act, m.daten]); if (F && !m.daten.trotzdem) throw F; const st = JSON.parse(JSON.stringify(el._rbD));
    if (m.act === 'einstellen') { const alt2 = Object.fromEntries(st.cfg.laeden.map((x) => [x.e, x.probe])); st.cfg = { ...st.cfg, ...m.daten, laeden: (m.daten.laeden || st.cfg.laeden).map((x) => ({ ...x, probe: alt2[x.e] || '' })) }; }
    if (m.act === 'probe_antwort') st.cfg.laeden.find((x) => x.e === m.daten.e).probe = m.daten.sah === 'nichts' ? '' : 'ok';
    if (m.act === 'umzug') { const f = st.hitze.umzug && st.hitze.umzug.fehlt; if (!f) st.hitze.umzug = null; return { stand: st, ergebnis: f ? { fertig: false, probe: true } : { fertig: true } }; }
    return { stand: st, ergebnis: m.act === 'probe' ? { runter: true, haelt: true } : m.act === 'alle' ? { ok: 7, nicht: [{ name: 'Terrassentür', text: 'Die Tür ist offen.' }] } : null }; }; return h; };
  el.hass = window.__mkHass(window.__states); try { el._mdState().on.rb = true; } catch (_) {} el._rbD = S; el._mdActiveSet('rb'); el._render(); }"""

ARG = [mit_hitze(), GEFUNDEN, None]   # für das Musterhaus


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture()
def seite(browser):
    offen = []

    def neu(S, g="imac", fehler=None, init=""):
        ctx, pg, F = U.neue_seite(browser, g, init=init)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        M.einrichten(pg)
        pg.evaluate(MOCK, [S, GEFUNDEN, fehler])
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
    return pg.evaluate("() => window.__rb")


def test_raeume_und_fahren(seite):
    pg = seite(stand())
    assert "4 von 8 unten" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')")
    B = pg.evaluate("() => JSON.parse(el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')).map((x) => [x.titel, x.wert, x.vergleich])")
    assert [x[0] for x in B] == ["Sonne", "Draußen", "Unten", "Fenster offen"] and B[2][1] == "4" and B[3][2] == "Terrassentür"
    assert len(_t(pg, ".rbf")) == 8 and [x.split("Sonne")[0] for x in _t(pg, ".n2rb .rbs")][0].startswith("Süden")
    _klick(pg, '[data-act="n2rbf"][data-k="cover.kueche|0"]')
    _klick(pg, '[data-act="n2rbf"][data-k="cover.bad|schatten"]')
    _klick(pg, '[data-act="n2rba"][data-k="zu"]')
    assert _acts(pg) == [["fahren", {"e": "cover.kueche", "ziel": 0}], ["fahren", {"e": "cover.bad", "ziel": "schatten"}], ["alle", {"ziel": "zu"}]]
    assert "Terrassentür" in " ".join(_t(pg, "#main .n2peh"))


def test_stopp_waehrend_der_fahrt(seite):
    A = [laden("kueche", "Küche", "kueche", "S", 40, faehrt=100, bewegt=True)]
    pg = seite(stand(A))
    assert "Ziel: zu" in _t(pg, ".rbf")[0] and _t(pg, ".rbk.halt") == ["Stopp"]
    _klick(pg, ".rbk.halt")
    assert _acts(pg) == [["stopp", {"e": "cover.kueche"}]]


def test_einwand_mit_trotzdem(seite):
    pg = seite(stand(), fehler={"code": "einwand", "message": "Die Tür ist offen. Du könntest dich aussperren."})
    _klick(pg, '[data-act="n2rbf"][data-k="cover.terrasse|100"]')
    assert "aussperren" in " ".join(_t(pg, ".rbf .n2peh"))
    _klick(pg, '[data-act="n2rbt"]')
    assert _acts(pg)[-1] == ["fahren", {"e": "cover.terrasse", "ziel": 100, "trotzdem": True}] and not _t(pg, ".rbf .n2peh")


def test_leer_auswaehlen_und_fahrprobe(seite):
    pg = seite(stand([]))
    assert "Noch kein Rollladen" in " ".join(_t(pg, ".rbh"))
    _klick(pg, '[data-act="n2rbwahl"]')
    assert len(_t(pg, "sw-blatt.n2rbb .n2sar")) == 3
    for x in GEFUNDEN[:2]:
        _klick(pg, f'sw-blatt.n2rbb [data-act="n2rbw"][data-k="{x["e"]}"]')
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbwei"]')
    for _ in range(2):
        _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbpl"]')
        _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbpa"][data-k="runter"]')
    assert [a[0] for a in _acts(pg)] == ["einstellen", "probe", "probe_antwort", "probe", "probe_antwort"]
    assert _acts(pg)[0][1]["laeden"][1]["tuer"] is True and _acts(pg)[3][1]["e"] == "cover.terrasse"
    assert not pg.evaluate("() => el.shadowRoot.querySelector('sw-blatt.n2rbb').offen")


def test_einstellungen(seite):
    pg = seite(stand())
    pg.evaluate("() => el._act('rbxopen', document.createElement('button'))")
    pg.wait_for_timeout(300)
    setz = lambda s, v: pg.evaluate("([s, v]) => { const x = el.shadowRoot.querySelector(s); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); }", [f"sw-blatt.n2rbb {s}", v])  # noqa: E731
    setz("[data-rbg=schatten]", "80")
    setz("[data-rbg=sturm]", "auf")
    setz("[data-rbw=S]", "20")
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbein"][data-k="cover.bad"]')
    setz("[data-rbx=seite]", "NW")
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbsave"]')
    d = _acts(pg)[-1][1]
    assert d["schatten"] == 80 and d["sturm"] == "auf" and d["weg"]["S"] == 20 and next(x for x in d["laeden"] if x["e"] == "cover.bad")["seite"] == "NW"


def test_fassade_in_3d_und_regler(seite):
    pg = seite(stand())
    _klick(pg, '[data-act="n2rbtab"][data-k="fassade"]')
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade canvas')", timeout=8000)
    pg.evaluate("() => { const r = el.shadowRoot.querySelector('[data-rbz]'); r.value = 720; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }")
    pg.wait_for_timeout(400)
    assert "12:00" in pg.evaluate("() => el.shadowRoot.querySelector('sw-fassade').getAttribute('aria-label')") and 14 < float(pg.evaluate("() => el.shadowRoot.querySelector('sw-fassade').dataset.hoehe")) < 17
    pg.evaluate("() => { window.__e = el.shadowRoot.querySelector('sw-fassade'); el._render(); }")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => window.__e === el.shadowRoot.querySelector('sw-fassade')")          # dasselbe Bild nach dem Neuzeichnen
    _klick(pg, '[data-act="n2rbs"][data-k="W"]')
    assert "Bad" in " ".join(_t(pg, ".rbcs"))
    assert "3 Rollläden" in " ".join(_t(pg, ".n2rb .raside"))


def test_ohne_webgl_einfache_zeichnung(seite):
    pg = seite(stand(), init="HTMLCanvasElement.prototype.getContext = ((alt) => function (a, ...r) { return /webgl/.test(a) ? null : alt.call(this, a, ...r); })(HTMLCanvasElement.prototype.getContext);")
    _klick(pg, '[data-act="n2rbtab"][data-k="fassade"]')
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] > svg')", timeout=8000)
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-fassade')")


@pytest.mark.parametrize("tab", ["raeume", "fassade", "plan", "auto"])
def test_iphone_ohne_seitlichen_ueberlauf(seite, tab):
    pg = seite(mit_hitze(), "iphone")
    _klick(pg, f'[data-act="n2rbtab"][data-k="{tab}"]')
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => { const e = el.shadowRoot.querySelector('sw-modulseite.n2rb'); return e.scrollWidth <= e.clientWidth + 2; }")
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('.rbf .rbk')].every((b) => b.offsetHeight >= 44)")


def test_ohne_daten_kein_fehler(seite):
    pg = seite(None)
    assert "geladen" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')")
    assert json.dumps(_acts(pg)) == "[]"


# ---------------------------------------------------------------- Teil 2: Tagesplan, Automatik, Sätze, Tablet
def test_tagesplan(seite):
    pg = seite(mit_plan())
    assert "schließt um 16:" in " ".join(_t(pg, "#main .rbf small")) and "ruht bis 4:00" in " ".join(_t(pg, "#main .rbf small"))
    _klick(pg, '[data-act="n2rbfrei"]')
    assert _acts(pg) == [["frei", {"e": "cover.schlafen"}]]
    _klick(pg, '[data-act="n2rbtab"][data-k="plan"]')
    Z = _t(pg, "#main .rbp button.rbpz")
    assert len(Z) == 8 and "Terrassentür" in Z[1] and "16:" in Z[0]
    n = lambda c: pg.evaluate("(c) => el.shadowRoot.querySelectorAll('#main .rbpz .t > span.' + c).length", c)  # noqa: E731
    assert n("p") >= 7 and n("h") == 1 and n("s") == 1 and n("z") >= 7
    assert pg.evaluate("() => [...el.shadowRoot.querySelectorAll('#main .rbpz .t > span')].every((s) => parseFloat(s.style.left) >= 0 && parseFloat(s.style.left) + parseFloat(s.style.width) <= 100.1)")
    assert "Heute noch" in " ".join(_t(pg, "#main .raside")) and "Rollläden schließen" in " ".join(_t(pg, "#main .raside"))


def test_plan_wenn_aus_oder_nur_zeigen(seite):
    pg = seite(mit_plan("aus"))
    _klick(pg, '[data-act="n2rbtab"][data-k="plan"]')
    assert "ausgeschaltet" in " ".join(_t(pg, "#main .n2peh"))
    _klick(pg, '#main .n2peh [data-act="n2rbtab"]')
    assert "Morgens und abends" in " ".join(_t(pg, "#main .rbau"))
    pg = seite(mit_plan("zeigen"))
    assert "würde um 16:" in " ".join(_t(pg, "#main .rbf small")) and "Gefahren wird nichts" in " ".join(_t(pg, "#main .raside"))


def test_automatik_stufen(seite):
    pg = seite(mit_plan("aus"))
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert "nicht vor 6:45, am Wochenende 8:30 Uhr" in " ".join(_t(pg, "#main .rbau")) and "2 Ausnahmen" in " ".join(_t(pg, "#main .rbau"))
    _klick(pg, '[data-act="n2rbstu"][data-k="zeiten|steuern"]')
    a, d = _acts(pg)[-1]
    assert a == "einstellen" and d["zeiten"]["stufe"] == "steuern" and len(d["zeiten"]["aus"]) == 2 and _t(pg, "#main .rbsf .on") == ["aus", "steuern", "aus"]


SATZ = "(b) => { const alt = el._hass.callWS; el._hass.callWS = async (m) => { if (m.type === 'fenster_heizung/saetze_get') { window.__rb.push(['satz', m.modul]); return b; } return alt(m); }; }"


def test_einstellen_in_saetzen(seite):
    from test_next2_saetze import L as SL
    S = mit_plan()
    b = SL.sicht("rb", {"zeiten": S["cfg"]["zeiten"], "laeden": [{"e": x["e"], "name": x["name"]} for x in S["laeden"]]}, {})
    b |= {"zuletzt": None, "folgen": {"morgen": S["auto"]["morgen"], "hell": S["auto"]["hell"], "dunkel": S["auto"]["dunkel"], "feiertag": "", "ohne": ["Terrassentür"]}}
    pg = seite(S)
    pg.evaluate(SATZ, b)
    pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').dispatchEvent(new CustomEvent('sw-einstellungen', { bubbles: true, composed: true }))")
    pg.wait_for_timeout(400)
    t = " ".join(_t(pg, "sw-blatt.n2sab"))
    assert "wenn es hell wird" in t and "Kinderzimmer" in t and "So sieht morgen aus" in t and "öffnen" in t and "Terrassentür" in t
    _klick(pg, 'sw-blatt.n2sab [data-act="n2saa"]')
    assert "Zeiten und Ausnahmen" in " ".join(_t(pg, "sw-blatt.n2rbb"))
    pg = seite(stand([]))                                                     # ohne Rollladen gleich zur Auswahl
    pg.evaluate("() => el._n2RbAct('n2rbz', '')")
    pg.wait_for_timeout(300)
    assert "Noch keiner ausgewählt" in " ".join(_t(pg, "sw-blatt.n2rbb"))


def test_pause_feiertage_hinweis(seite):
    pg = seite(mit_plan())
    pg.evaluate("() => el._act('rbxopen', document.createElement('button'))")
    pg.wait_for_timeout(300)
    for k, v in (("pause", "naechste"), ("land", "BY")):
        pg.evaluate("([k, v]) => { const x = el.shadowRoot.querySelector(`sw-blatt.n2rbb [data-rbg=${k}]`); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); }", [k, v])
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbhi"]')
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbsave"]')
    d = _acts(pg)[-1][1]
    assert d["pause"] == "naechste" and d["land"] == "BY" and d["hinweis"] is True and "zeiten" not in d


TABLET = "(t) => { el._tmOn = () => true; el._tmView = 'rb'; (el._tm2T = el._tm2T || {}).rb = t; el._tm2Tab = () => t; el._render(); }"


@pytest.mark.parametrize("g", ["fire", "ipad"])
@pytest.mark.parametrize(("t", "sel"), [("now", ".tm2rb .k .rbk"), ("haus", ".tm2rb .fu [data-rbz]"), ("plan", ".tm2rb .rbpz")])
def test_tablet_modus(seite, g, t, sel):
    pg = seite(mit_hitze(), g)
    pg.evaluate(TABLET, t)
    pg.wait_for_timeout(700)
    assert pg.evaluate("(s) => !!el.shadowRoot.querySelector(s)", sel)
    r = pg.evaluate("() => { const n = el.shadowRoot.querySelector('.tm2rb'); return [n.scrollHeight - n.clientHeight, n.scrollWidth - n.clientWidth]; }")
    assert r[0] <= 2 and r[1] <= 2, r
    assert pg.evaluate("""() => { const n = el.shadowRoot.querySelector('.tm2rb').getBoundingClientRect(); return [...el.shadowRoot.querySelectorAll('.tm2rb button, .tm2rb .rbpz')].filter((b) => b.offsetHeight).every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= n.bottom + 2 && r.right <= n.right + 2; }); }""")
    assert "Entwicklung" not in " ".join(_t(pg, ".tmbody"))
    if t != "plan":
        pg.wait_for_function("() => !!el.shadowRoot.querySelector('.tm2rb [data-rbsz] sw-fassade canvas')", timeout=8000)


def test_tablet_fahren_ohne_pin_einstellen_mit(seite):
    pg = seite(mit_plan(), "fire")
    pg.evaluate("() => { el._tm2Locked = () => true; }")
    pg.evaluate(TABLET, "now")
    pg.wait_for_timeout(500)
    _klick(pg, '.tm2rb [data-act="n2rbf"][data-k="cover.bad|100"]')
    _klick(pg, '.tm2rb [data-act="n2rba"][data-k="auf"]')
    assert [a[0] for a in _acts(pg)] == ["fahren", "alle"] and "Terrassentür" in " ".join(_t(pg, ".tm2rb .re"))
    pg.evaluate(TABLET, "plan")
    _klick(pg, '.tm2rb [data-g="n2rbstu"][data-k="zeiten|aus"]')
    assert len(_acts(pg)) == 2 and pg.evaluate("() => el._modal && el._modal.type") == "tmpin"
    assert pg.evaluate("() => typeof el._tmPinThen") == "function"
    pg.evaluate("() => { el._modal = null; el._tmPinThen(); }")               # richtige PIN
    pg.wait_for_timeout(300)
    assert _acts(pg)[-1][0] == "einstellen" and _acts(pg)[-1][1]["zeiten"]["stufe"] == "aus"


def test_tablet_viele_blaettern(seite):
    S = mit_plan()
    S["laeden"] += [{**x, "e": x["e"] + "2", "name": x["name"] + " 2"} for x in S["laeden"]]
    pg = seite(S, "fire")
    pg.evaluate(TABLET, "now")
    pg.wait_for_timeout(500)
    assert len(_t(pg, ".tm2rb .k > .card")) == 8 and pg.evaluate("() => el.shadowRoot.querySelectorAll('.tm2rb .tm2dots i').length") == 2


# ---------------------------------------------------------------- Teil 3: Hitze, Sonnenwärme, Fluchtweg, Umzug
def test_hitze_auf_der_seite(seite):
    pg = seite(mit_hitze())
    t = " ".join(_t(pg, "#main .rbf"))
    assert "Der Süden bleibt kühl" in _t(pg, ".rbh")[0] and "Hitzeschutz bis 17:" in t and "Schatten ab 13:" in t and "Tür ist offen" in t
    assert "heute bis 34 °C" in pg.evaluate("() => el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')")
    _klick(pg, '[data-act="n2rbtab"][data-k="plan"]')
    n = " ".join(_t(pg, "#main .raside"))
    assert "zu 70 %" in n and "Hitzeschutz" in n and "Sonne ist weg" in n


def test_regeln_schalten(seite):
    pg = seite(mit_hitze())
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert _t(pg, "#main .rbsf .on") == ["steuern", "steuern", "zeigen"] and "mindestens 25 °C warm: zu 70 %" in " ".join(_t(pg, "#main .rbau"))
    assert "Scheint die Sonne?" in " ".join(_t(pg, "#main .raside"))
    _klick(pg, '[data-act="n2rbstu"][data-k="hitze|aus"]')
    _klick(pg, '[data-act="n2rbra"]')
    A = _acts(pg)
    assert A[0][1]["hitze"]["stufe"] == "aus" and A[0][1]["hitze"]["ab"] == 25 and A[1] == ["einstellen", {"rauch": False}]


@pytest.mark.parametrize("fehlt", [0, 1])
def test_umzug_aus_modul_9(seite, fehlt):
    S = mit_hitze("aus")
    S["hitze"]["umzug"] = {"n": 2, "auto": True, "fehlt": fehlt, "nein": False, "namen": ["Küche", "Bad"]}
    if fehlt:
        S["cfg"]["laeden"][5]["probe"] = S["laeden"][5]["probe"] = ""
    pg = seite(S)
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert "Modul 9 fährt bei Hitze 2 Rollläden von selbst: Küche, Bad" in " ".join(_t(pg, "#main .card"))
    _klick(pg, '#main [data-act="n2rbum"][data-k="ja"]')
    pg.wait_for_timeout(300)
    assert _acts(pg)[0] == ["umzug", {"antwort": "ja"}]
    assert ("Fahrprobe" in (pg.evaluate("() => { const b = el.shadowRoot.querySelector('sw-blatt.n2rbb'); return b && b.offen ? b.titel : ''; }") or "")) is bool(fehlt)
    assert ("Umzug" in " ".join(_t(pg, "#main .card"))) is bool(fehlt)


def test_hitze_in_saetzen_mit_rueckblick(seite):
    from test_next2_saetze import L as SL
    S = mit_hitze()
    b = SL.sicht("rbh", {"hitze": S["cfg"]["hitze"], "waerme": S["cfg"]["waerme"]}, {})
    B = S["sonne"]["bogen"]
    r = L.rueckblick(S["cfg"]["hitze"], [{"name": x["name"], "richtung": x["richtung"], "raum": None} for x in S["laeden"]], B, {}, 31, [[B[0][0], B[-1][0]]], B[0][0])
    b |= {"zuletzt": None, "folgen": {"rueck": {"da": True, "hoch": 31.0, "zu": 70, "gestern": r, "sommer": r}}}
    pg = seite(S)
    pg.evaluate(SATZ, b)
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    _klick(pg, '#main [data-act="n2rbh"]')
    pg.wait_for_timeout(300)
    t = " ".join(_t(pg, "sw-blatt.n2sab"))
    assert ["satz", "rbh"] in _acts(pg) and "Ausgewogen" in t and "So wäre gestern gelaufen" in t and "31 °C" in t and "ohne Wolken" not in t
    b["folgen"]["rueck"] |= {"gestern": [], "hoch": 4.0}
    pg.evaluate("(b) => { el._n2Sa.b = b; el._n2SaNeu(); }", b)
    t = " ".join(_t(pg, "sw-blatt.n2sab"))
    assert "Keine Fahrt" in t and "höchstens 4 °C" in t and "ohne Wolken" in t


def test_ausnahme_quelle_und_sensor(seite):
    pg = seite(mit_hitze())
    pg.evaluate("() => { window.__states['sensor.helligkeit'] = { entity_id: 'sensor.helligkeit', state: '40000', attributes: { unit_of_measurement: 'lx', friendly_name: 'Helligkeit' } }; el.hass = window.__mkHass(window.__states); el._act('rbxopen', document.createElement('button')); }")
    pg.wait_for_timeout(300)
    for k, v in (("quelle", "sensor"), ("sensor", "sensor.helligkeit")):
        pg.evaluate("([k, v]) => { const x = el.shadowRoot.querySelector(`sw-blatt.n2rbb [data-rbg=${k}]`); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); }", [k, v])
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbein"][data-k="cover.bad"]')
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbhz"]')
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbsave"]')
    d = _acts(pg)[-1][1]
    assert d["quelle"] == "sensor" and d["sensor"] == "sensor.helligkeit" and next(x for x in d["laeden"] if x["e"] == "cover.bad")["hitze"] is False


def test_rauchalarm_und_ruhe_mit_grund(seite):
    S = mit_hitze()
    S["hitze"]["rauch"] = True
    for x in S["laeden"]:
        x |= {"zu": 0, "ruht": S["sonne"]["bogen"][-1][0] + 4 * 3600, "weil": "Rauchalarm", "plan": [], "hitze": False}
    pg = seite(S)
    assert "Rauchalarm" in _t(pg, ".rbh")[0] and "Rauchalarm, ruht bis 4:00 Uhr" in " ".join(_t(pg, "#main .rbf small"))
