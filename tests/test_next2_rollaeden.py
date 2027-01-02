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
    return {"cfg": cfg, "an": True, "auto": auto, "hitze": hitze, "laeden": A, "sonne": {"h": round(h, 1), "a": round(a, 1), "bogen": B, "seiten": {s: L.zeiten(B, s) for s in L.SEITEN}}, "mond": {"bahn": L.mondbahn(datetime(*tag, tzinfo=tz), 51.16, 10.45), "breite": 51.2}, "wetter": {"da": True, "sturm": False, "frost": False, "t": 4.5, **w}}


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


def markise(**k):
    m = {"e": "cover.markise", "name": "Markise", "raus": "open", "um": False, "klasse": "2", "grenze": 38, "stufe": "schuetzen", "regen": True, "gewitter": True, "abend": True, "seite": "S", "warm": 18, "weit": 100, "lauf": 0,
         "da": True, "pos": 100, "faehrt": "", "sicher": True, "halt": True, "stellung": True, "gruende": [], "naechste": None, "ruht": 0, "fehler": "", "warum": "", "heute": [], "sonne": True,
         "lauf_stand": {"an": False, "tage": 0, "von": 14, "sonne": 0, "braucht": 3, "fertig": False, "liste": []}}
    return {**m, **k}


def mit_markise(S=None, eigen="sensor.ws90_boeen", wind=12, **k):
    S = S or mit_hitze()
    m = markise(**k)
    S["markisen"] = [m]
    S["cfg"]["markisen"] = [{x: m[x] for x in ("e", "raus", "um", "klasse", "grenze", "stufe", "regen", "gewitter", "abend", "seite", "warm", "weit", "lauf")} | {"name": ""}]
    S["mwetter"] = {"eigen": eigen, "wind": {"wert": wind, "eigen": bool(eigen), "frisch": True} if wind is not None else None, "geschaetzt": False, "nass": False}
    return S


GEFUNDEN = [{"e": x["e"], "name": x["name"], "raum": x["raum"], "seite": x["seite"], "tuer": x["tuer"], "da": False} for x in ALLE[:3]]
MOCK = """(A) => { const [S, G, F] = A; window.__rb = []; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { if (!m.type.startsWith('fenster_heizung/beschattung_')) return alt(m); if (m.gefunden) return { gefunden: G }; if (m.type.endsWith('_get')) return el._rbD;
    window.__rb.push([m.act, m.daten]); if (F && !m.daten.trotzdem) throw F; const st = JSON.parse(JSON.stringify(el._rbD));
    if (m.act === 'einstellen') { const alt2 = Object.fromEntries(st.cfg.laeden.map((x) => [x.e, x.probe])); st.cfg = { ...st.cfg, ...m.daten, laeden: (m.daten.laeden || st.cfg.laeden).map((x) => ({ ...x, probe: alt2[x.e] || '' })) }; }
    if (m.act === 'markise_probe_antwort') { st.cfg.markisen.find((x) => x.e === m.daten.e).raus = m.daten.sah === 'nichts' ? '' : 'open'; return { stand: st, ergebnis: m.daten.sah === 'nichts' ? { fertig: false, naechste: 'close' } : { fertig: true } }; }
    if (m.act === 'probe_antwort') st.cfg.laeden.find((x) => x.e === m.daten.e).probe = m.daten.sah === 'nichts' ? '' : 'ok';
    if (m.act === 'umzug') { const f = st.hitze.umzug && st.hitze.umzug.fehlt; if (!f) st.hitze.umzug = null; return { stand: st, ergebnis: f ? { fertig: false, probe: true } : { fertig: true } }; }
    return { stand: st, ergebnis: m.act === 'probe' ? { runter: true, haelt: true } : m.act === 'markise_probe' ? { haelt: true } : m.act === 'alle' ? { ok: 7, nicht: [{ name: 'Terrassentür', text: 'Die Tür ist offen.' }] } : null }; }; return h; };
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
    _klick(pg, '[data-act="n2rbal"]')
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
    assert "Noch kein Rollladen" in " ".join(_t(pg, "#main sw-modulseite .rbhh, #main sw-modulseite .kopf") + [pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')")])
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
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade canvas')", timeout=8000)
    pg.evaluate("() => { const r = el.shadowRoot.querySelector('[data-rbz]'); r.value = 720; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }")
    pg.wait_for_timeout(400)
    assert "12:00" in pg.evaluate("() => el.shadowRoot.querySelector('sw-fassade').getAttribute('aria-label')") and 14 < float(pg.evaluate("() => el.shadowRoot.querySelector('sw-fassade').dataset.hoehe")) < 17
    pg.evaluate("() => { window.__e = el.shadowRoot.querySelector('sw-fassade'); el._render(); }")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => window.__e === el.shadowRoot.querySelector('sw-fassade')")          # dasselbe Bild nach dem Neuzeichnen
    _klick(pg, '[data-act="n2rbs"][data-k="W"]')
    assert "Bad" in " ".join(_t(pg, ".rbf"))
    assert "3 Rollläden" in " ".join(_t(pg, ".n2rb .raside"))


def test_ohne_webgl_einfache_zeichnung(seite):
    pg = seite(stand(), init="HTMLCanvasElement.prototype.getContext = ((alt) => function (a, ...r) { return /webgl/.test(a) ? null : alt.call(this, a, ...r); })(HTMLCanvasElement.prototype.getContext);")
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] > svg')", timeout=8000)
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('sw-fassade')")


@pytest.mark.parametrize("tab", ["haus", "plan", "auto"])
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
    pg.evaluate("() => { el._rbAlS = true; el._rbTb = 'haus'; el._render(); }")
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
    assert a == "einstellen" and d["zeiten"]["stufe"] == "steuern" and len(d["zeiten"]["aus"]) == 2 and _t(pg, "#main .rbsf .on") == ["aus", "steuern", "aus", "aus"]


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
    _klick(pg, '[data-act="n2rbal"]')
    t = " ".join(_t(pg, "#main .rbf"))
    assert "Der Süden bleibt kühl" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')") and "Hitzeschutz bis 17:" in t and "Schatten ab 13:" in t and "Tür ist offen" in t
    assert "heute bis 34 °C" in pg.evaluate("() => el.shadowRoot.querySelector('sw-bilanz').getAttribute('werte')")
    _klick(pg, '[data-act="n2rbtab"][data-k="plan"]')
    n = " ".join(_t(pg, "#main .raside"))
    assert "zu 70 %" in n and "Hitzeschutz" in n and "Sonne ist weg" in n


def test_regeln_schalten(seite):
    pg = seite(mit_hitze())
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert _t(pg, "#main .rbsf .on") == ["steuern", "steuern", "zeigen", "aus"] and "mindestens 25 °C warm: zu 70 %" in " ".join(_t(pg, "#main .rbau"))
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
    assert "Rauchalarm" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')") and "Rauchalarm, ruht bis 4:00 Uhr" in " ".join(_t(pg, "#main .rbf small"))


# ---------------------------------------------------------------- Teil 4: Markise, Urlaub, Suche
def test_markise_karte_und_fahren(seite):
    pg = seite(mit_markise())
    t = _t(pg, ".mkk")[0]
    assert "draußen" in t and "Fährt ein ab 38 km/h, bei Regen und am Abend." in t and "Wind 12 von 38 km/h" in t and "geschützt" in t
    _klick(pg, '[data-act="n2rbmf"][data-k="cover.markise|0"]')
    assert _acts(pg) == [["markise_fahren", {"e": "cover.markise", "ziel": 0}]]
    pg = seite(mit_markise(faehrt="rein"))
    _klick(pg, ".mkk .rbk.halt")
    assert _acts(pg) == [["markise_stopp", {"e": "cover.markise"}]]


def test_markise_bei_wind(seite):
    boe = [{"art": "boe", "hart": True, "text": "Böe 44 km/h, Grenze 38"}]
    pg = seite(mit_markise(gruende=boe, pos=0, wind=44))
    assert "Böe 44 km/h, Grenze 38." in _t(pg, ".mkk")[0] and pg.evaluate("() => el.shadowRoot.querySelector('[data-k=\"cover.markise|100\"]').disabled")
    pg = seite(mit_markise(gruende=boe, stufe="knoepfe", wind=44))                       # draußen, und niemand schützt sie
    assert "Bitte einfahren" in _t(pg, ".mkk")[0] and "Markise braucht Hilfe" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')")


def test_markise_einwand_faehrt_mit_dem_richtigen_befehl(seite):
    pg = seite(mit_markise(pos=0), fehler={"code": "einwand", "message": "Es regnet."})
    _klick(pg, '[data-act="n2rbmf"][data-k="cover.markise|100"]')
    _klick(pg, '.mkk [data-act="n2rbt"]')
    assert _acts(pg)[-1] == ["markise_fahren", {"e": "cover.markise", "ziel": 100, "trotzdem": True}]


def test_markise_stufen_und_probelauf(seite):
    pg = seite(mit_markise())
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert pg.evaluate("() => el.shadowRoot.querySelector('[data-act=n2rbms][data-k$=beschatten]').disabled") and "Windwächter" in " ".join(_t(pg, "#main .n2peh"))
    _klick(pg, '[data-act="n2rbml"]')
    _klick(pg, '[data-act="n2rbms"][data-k$="knoepfe"]')
    A = _acts(pg)
    assert A[0] == ["markise_lauf", {"e": "cover.markise"}] and A[1][0] == "einstellen" and A[1][1]["markisen"][0]["stufe"] == "knoepfe"
    pg = seite(mit_markise(eigen=""))
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert "eigenen Windmesser" in _t(pg, ".mkl")[0] and not pg.evaluate("() => !!el.shadowRoot.querySelector('[data-act=n2rbml]')")
    pg = seite(mit_markise(lauf=1, lauf_stand={"an": True, "tage": 14, "von": 14, "sonne": 3, "braucht": 3, "fertig": True, "liste": [{"tag": "2027-07-13", "er": [[1815467400, 1815482400, "Böe 41 km/h, Grenze 38"]]}]}))
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert "fertig" in _t(pg, ".mkl")[0] and "Böe 41" in _t(pg, ".mkz")[0]
    _klick(pg, '[data-act="n2rbms"][data-k$="beschatten"]')
    assert _acts(pg)[-1][1]["markisen"][0]["stufe"] == "beschatten"


def test_markise_einrichten(seite):
    pg = seite(mit_markise(raus="", stufe="knoepfe"))
    _klick(pg, '.mkk [data-act="n2rbmp"]')
    _klick(pg, '[data-act="n2rbmpl"]')
    _klick(pg, '[data-act="n2rbmpa"][data-k="nichts"]')
    assert "andere Richtung" in _t(pg, ".n2rbb")[0]
    _klick(pg, '[data-act="n2rbmpl"]')
    assert _acts(pg)[-1] == ["markise_probe", {"e": "cover.markise", "was": "close"}]
    _klick(pg, '[data-act="n2rbmpa"][data-k="rein"]')
    assert "Windwiderstandsklasse" in _t(pg, ".n2rbb")[0]
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('[data-rbm=klasse]'); s.value = 'eigen'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('[data-rbm=grenze]'); s.value = '99'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, '[data-act="n2rbmks"][data-k="regen"]')
    _klick(pg, '[data-act="n2rbsave"]')
    m = _acts(pg)[-1][1]["markisen"][0]
    assert m["klasse"] == "eigen" and m["grenze"] == 60 and m["regen"] is False


def test_nur_eine_markise_ohne_rollladen(seite):
    S = mit_markise(stand([]))
    pg = seite(S)
    assert "Markise ist draußen" in pg.evaluate("() => el.shadowRoot.querySelector('sw-modulseite.n2rb').getAttribute('satz')") and _t(pg, ".mkk")
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert "Windwächter" in " ".join(_t(pg, "#main .n2peh"))


def test_urlaub_stufe_und_windgrenze(seite):
    S = mit_plan("aus")
    S["auto"]["urlaub"] = True
    pg = seite(S)
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    _klick(pg, '[data-act="n2rbstu"][data-k="urlaub|steuern"]')
    assert _acts(pg)[-1] == ["einstellen", {"urlaub": {"stufe": "steuern"}}]
    pg.evaluate("() => { el._n2RbAct('n2rbopen', ''); el._n2RbAct('n2rbein', 'cover.kueche'); }")
    pg.evaluate("() => { const s = el.shadowRoot.querySelector('[data-rbx=wind]'); s.value = '45'; s.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, '[data-act="n2rbsave"]')
    assert next(x for x in _acts(pg)[-1][1]["laeden"] if x["e"] == "cover.kueche")["wind"] == 45


@pytest.mark.parametrize("text,was", [("alle rollläden zu", "Alle Rollläden schließen"), ("Rollläden alle hoch", "Alle Rollläden öffnen"), ("Küche auf", "Küche öffnen"), ("Rollladen Bad zu", "Bad schließen"), ("Markise rein", "Markise einfahren"),
                                      ("Küche auf 21 Grad", None), ("Licht Küche zu", None), ("Auto auf 80 %", None), ("Zufahrt", None), ("Markise raus", None)])
def test_suche_befehle(seite, text, was):
    pg = seite(mit_markise())
    r = pg.evaluate("(t) => el._n2Befehle().filter((c) => c.modul === 'rb').map((c) => { const p = c.passt(t); return p ? c.titel(p) : null; }).filter(Boolean)", text)
    assert r == ([was] if was else []), r


def test_suche_faehrt(seite):
    pg = seite(mit_markise())
    r = pg.evaluate("async () => { const c = el._n2Befehle().find((x) => x.id === 'rb_alle'), p = c.passt('alle rollläden zu'); const v = await c.vorschau(p); return [v.hinweis, await c.aus(p)]; }")
    assert "Terrassentür" in r[0] and "Terrassentür" in r[1] and _acts(pg)[-1] == ["alle", {"ziel": "zu"}]


@pytest.mark.parametrize("g", ["fire", "ipad"])
def test_tablet_markise_nur_einfahren(seite, g):
    pg = seite(mit_markise(), g)
    pg.evaluate(TABLET, "now")
    pg.wait_for_timeout(500)
    assert "Einfahren" in _t(pg, ".mkr")[0] and "Ausfahren" not in " ".join(_t(pg, ".tm2rb"))
    assert pg.evaluate("() => { const r = el.shadowRoot.querySelector('.tm2rb .re'); return r.scrollHeight - r.clientHeight; }") <= 1
    _klick(pg, '.mkr [data-act="n2rbmf"]')
    assert _acts(pg)[-1] == ["markise_fahren", {"e": "cover.markise", "ziel": 0}]


def test_wartung_editor_und_zeile(seite):
    pg = seite(mit_markise())
    pg.evaluate("""() => { el._mdState().on.wa = true; el._wtD = { ts: Date.now() + 1e10, d: { today: '2027-07-14', sum: { due: 1, ok: 0, next: null }, zaehler: [{ typ: 'fahrten', id: 'cover.kueche', name: 'Küche', n: 5012 }],
      tasks: [{ id: 'abcd', name: 'Rollladen prüfen', every: 2, unit: 'y', st: 'due', days: 0, due: '2027-07-14', last: '2026-07-01', hist: [], art: 'zeit', zae: { typ: 'fahrten', id: 'cover.kueche', ziel: 5000, stand: 0, ab: '2026-07-01', zu: 5012 }, zahl: 5012, voll: true }] } };
      el._mdActiveSet('wa'); el._render(); }""")
    pg.wait_for_timeout(300)
    t = _t(pg, ".wqz")[0]
    assert "nach 5.012 Fahrten fällig" in t and "5.012 von 5.000 Fahrten" in t
    _klick(pg, '[data-act="waxtdet"]')
    pg.evaluate("() => { window.__wt = []; el._wtCall = (m) => window.__wt.push(m); }")
    pg.wait_for_timeout(200)
    _klick(pg, '[data-act="waxtedit"]')
    _klick(pg, '[data-act="waxtfeld"][data-k="ziel"]')
    pg.evaluate("() => { const i = el.shadowRoot.querySelector('[data-f=wtf][data-k=\\'z.ziel\\']'); i.value = '800'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }")
    _klick(pg, '[data-act="waxtsave"]')
    m = pg.evaluate("() => window.__wt[0].task")
    assert m["zae"] == {"typ": "fahrten", "id": "cover.kueche", "ziel": 800} and m["art"] == "zeit" and "voll" not in m   # der Stand kommt nie aus der Oberfläche


def test_abfahrt_zeigt_rolllaeden(seite):
    pg = seite(mit_markise())
    r = pg.evaluate("""() => { el._mdState().on.rb = true; const C = el._sfx(); el._sfxD = { d: { ...C, rb: [{ id: 'cover.markise', name: 'Markise', txt: 'draußen' }], cfg: { ...C.cfg, depart: { ...C.cfg.depart, rb: true, ents: ['cover.x'] } } }, ts: Date.now() + 1e10 };
      return [el._sfDepRows().map((x) => [x.name, x.open, x.txt]), el._sfDepRows(true).length]; }""")
    assert r[0][1] == ["Markise", True, "draußen"] and r[1] == 1


def test_sonne_im_raum_von_modul_1(seite):
    pg = seite(mit_hitze())
    f = """([zu, hitze]) => { el._raZu = () => ({ id: 'r1' }); el._rbD.laeden.forEach((x) => { x.rid = ''; }); Object.assign(el._rbD.laeden[0], { rid: 'r1', sonne: true, zu, hitze }); return el._fhrSonne({ id: 'x' }); }"""
    assert "wärmt mit" in pg.evaluate(f, [0, False]) and "hält gerade die Sonne ab" in pg.evaluate(f, [70, True])
    assert pg.evaluate("() => { el._rbD.laeden[0].sonne = false; return el._fhrSonne({ id: 'x' }); }") == ""


# ---------------------------------------------------------------- Das eigene Haus
def teil(i, art, w, et, x, e="", b=0):
    return {"id": i, "art": art, "w": w, "et": et, "x": x, "b": b, "e": e and f"cover.{e}"}


HAUS = {"dach": "sattel", "first": "OW", "etagen": 2, "breit": 12, "tief": 9, "schraeg": False, "wand": "weiss", "ziegel": "rot", "teile": [
    teil("k1", "schiebe", "S", 0, 33, "terrasse"), teil("k2", "breit", "S", 0, 72, "wohnen"), teil("k3", "fenster", "S", 1, 25, "kueche"), teil("k4", "fenster", "S", 1, 72, "buero"), teil("k0", "markise", "S", 0, 33, "markise", 4.5),
    teil("k5", "fenster", "W", 1, 30, "kind"), teil("k6", "klein", "W", 1, 72, "bad"), teil("k7", "fenster", "W", 2, 50, "schlafen"), teil("k9", "haustuer", "N", 0, 50), teil("ka", "fenster", "N", 0, 22)]}


def mit_haus(**k):
    S = mit_markise()
    S["cfg"]["haus"] = {**json.loads(json.dumps(HAUS)), **k}
    return S


def _haus(pg):
    return pg.evaluate("() => el._rbB.f.haus")


def _teil(pg, i):
    return next(t for t in _haus(pg)["teile"] if t["id"] == i)


def _wahl(pg, sel, wert):
    pg.evaluate("([s, v]) => { const x = el.shadowRoot.querySelector(s); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); }", [sel, wert])


def test_musterhaus_stimmt_mit_dem_backend_ueberein(seite):
    from test_beschattung_logic import FA
    pg = seite(mit_markise())
    H = pg.evaluate("() => el._rbHaus()")
    S = mit_markise()
    assert FA.sauber(H, S["cfg"]["laeden"], S["cfg"]["markisen"]) == H and {t["e"] for t in H["teile"]} >= {x["e"] for x in S["laeden"]} | {"cover.markise"}
    assert pg.evaluate("() => el._rbHaus().teile.every((t) => el._rbhFrei(el._rbHaus(), t, t.x) === t.x)")                    # nichts liegt übereinander
    assert "Musterhaus" in " ".join(_t(pg, ".rbhh .n2peh"))
    for w in "OSWN":                                                                                                          # dieselbe Zuordnung wie im Backend
        for sch in (False, True):
            assert pg.evaluate("([w, s]) => el._rbhRi(w, s)", [w, sch]) == FA.richtung(w, sch)
    for r in L.RICHTUNGEN:
        for sch in (False, True):
            assert pg.evaluate("([r, s]) => el._rbhVon(r, s)", [r, sch]) == FA.wand(r, sch), (r, sch)


def test_fenster_am_haus_antippen_und_fahren(seite):
    pg = seite(mit_haus())
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade canvas')", timeout=8000)
    assert "Tippe am Haus" in _t(pg, ".rbwl")[0] and "Musterhaus" not in " ".join(_t(pg, ".rbhh"))
    P = pg.evaluate("""async () => { const f = el.shadowRoot.querySelector('[data-rbsz] sw-fassade'), r = f.getBoundingClientRect(), T = {}; await new Promise((k) => setTimeout(k, 600));
      const alt = f.dispatchEvent.bind(f); f.dispatchEvent = (e) => { if (e.type === 'sw-teil') { T[e.detail.id] = T[e.detail.id] || [e.x0, e.y0]; return true; } return alt(e); };
      for (let y = 20; y < r.height; y += 8) for (let x = 20; x < r.width; x += 8) { const n = Object.keys(T).length, o = { bubbles: true, clientX: r.left + x, clientY: r.top + y, button: 0, pointerId: 1 }; alt(new PointerEvent('pointerdown', o)); alt(new PointerEvent('pointerup', o)); if (Object.keys(T).length > n) { const k = Object.keys(T).pop(); T[k] = [x, y]; } }
      delete f.dispatchEvent; return T; }""")
    assert {"k0", "k1", "k2", "k3", "k4"} <= set(P) and "k9" not in P                                                          # die Haustür auf der Rückseite trifft niemand
    pg.evaluate("([x, y]) => { const f = el.shadowRoot.querySelector('[data-rbsz] sw-fassade'), r = f.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + x, clientY: r.top + y, button: 0, pointerId: 1 }; f.dispatchEvent(new PointerEvent('pointerdown', o)); f.dispatchEvent(new PointerEvent('pointerup', o)); }", P["k3"])
    pg.wait_for_timeout(200)
    assert "Küche" in _t(pg, ".rbwl")[0]
    _klick(pg, '.rbwl [data-act="n2rbf"][data-k="cover.kueche|0"]')
    assert _acts(pg)[-1] == ["fahren", {"e": "cover.kueche", "ziel": 0}]
    pg.evaluate("() => el._rbhTipp({ s: 'S', id: 'k0' })")
    _klick(pg, '.rbwl [data-act="n2rbmf"][data-k="cover.markise|0"]')
    assert _acts(pg)[-1] == ["markise_fahren", {"e": "cover.markise", "ziel": 0}]
    pg.evaluate("() => el._rbhTipp({ s: 'N', id: 'ka' })")
    assert "Ohne Rollladen" in _t(pg, ".rbwl")[0]


def test_karten_der_wand_und_ohne_platz(seite):
    pg = seite(mit_haus())
    t = " ".join(_t(pg, ".n2rb .rbs"))
    assert "Süden" in t and "Noch ohne Platz am Haus" in t and len(_t(pg, ".rbf")) == 6                                        # vier Rollläden, Markise, dazu das Gästezimmer
    _klick(pg, '[data-act="n2rbs"][data-k="W"]')
    assert len(_t(pg, ".rbf")) == 4
    _klick(pg, '[data-act="n2rbal"]')
    assert len(_t(pg, ".rbf")) == 9


def test_haus_einrichten_form(seite):
    pg = seite(mit_markise())
    _klick(pg, '.rbhr [data-act="n2rbxo"]')
    for k in ("dach|walm", "etagen|2", "wand|klinker", "schraeg|true"):
        _klick(pg, f'[data-act="n2rbxf"][data-k="{k}"]')
    _wahl(pg, '[data-rbhf="breit"]', "14.5")
    assert "Südwest" in " ".join(_t(pg, ".rbhs button"))
    _klick(pg, '[data-act="n2rbxok"]')
    a, d = _acts(pg)[-1]
    h = d["haus"]
    assert a == "einstellen" and (h["dach"], h["etagen"], h["wand"], h["schraeg"], h["breit"]) == ("walm", 2, "klinker", True, 14.5)


def test_haus_fenster_setzen_und_aendern(seite):
    pg = seite(mit_haus())
    _klick(pg, '.rbhr [data-act="n2rbxo"]')
    _klick(pg, '[data-act="n2rbxw"][data-k="O"]')
    assert "+ Gästezimmer" in _t(pg, ".rbhn .pillbtn")[0]
    _klick(pg, '[data-act="n2rbxe"][data-k="cover.gast"]')
    g = next(t for t in _haus(pg)["teile"] if t["e"] == "cover.gast")
    assert g["w"] == "O" and g["et"] == 0 and g["art"] == "fenster" and "Noch ohne Platz" not in " ".join(_t(pg, ".n2rbb"))
    _wahl(pg, '[data-rbhs="et"]', "2")
    _klick(pg, '[data-act="n2rbxm"][data-k="re"]')
    assert _teil(pg, g["id"])["et"] == 2 and _teil(pg, g["id"])["x"] > g["x"]
    _wahl(pg, '[data-rbhs="art"]', "haustuer")                                                                                 # eine Haustür steht unten und hat keinen Rollladen
    assert _teil(pg, g["id"])["et"] == 0 and _teil(pg, g["id"])["e"] == ""
    _klick(pg, '[data-act="n2rbxd"]')
    assert len(_haus(pg)["teile"]) == len(HAUS["teile"])


def test_haus_fenster_ziehen_ohne_ueberlappen(seite):
    pg = seite(mit_haus())
    pg.evaluate("() => el._rbhAuf('k3')")
    pg.wait_for_timeout(500)
    b = pg.evaluate("() => { const r = el.shadowRoot.querySelector('g[data-t=k3] rect:nth-of-type(2)').getBoundingClientRect(), s = el.shadowRoot.querySelector('[data-rbhw]'); return [r.x + r.width / 2, r.y + r.height / 2, s.getBoundingClientRect().width / s.viewBox.baseVal.width]; }")
    pg.mouse.move(b[0], b[1])
    pg.mouse.down()
    pg.mouse.move(b[0] + 60, b[1], steps=4)
    pg.mouse.move(b[0] + 0.47 * 12 * 40 * b[2], b[1], steps=6)                                                                  # genau auf das Büro
    pg.mouse.up()
    t, o = _teil(pg, "k3"), _teil(pg, "k4")
    assert t["et"] == 1 and t["x"] > 45 and abs(t["x"] - o["x"]) / 100 * 12 >= 1.3 + 0.04 and pg.evaluate("() => el._rbB.ht") == "k3"
    pg.mouse.move(*pg.evaluate("() => { const r = el.shadowRoot.querySelector('g[data-t=k4] rect:nth-of-type(2)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"))
    pg.mouse.down()
    pg.mouse.up()
    assert pg.evaluate("() => el._rbB.ht") == "k4"                                                                             # nur getippt, nicht verschoben


GROSS = [teil("b1", "tuer", "S", 1, 30), {**teil("b2", "bodentief", "S", 1, 62, "kueche"), "fb": True}, {**teil("b3", "bodentief", "S", 1, 80), "fb": True, "gel": "glas"}, {**teil("b4", "balkon", "S", 1, 30, "", 3.4), "ti": 1.6},
         {**teil("b5", "fenster", "S", 0, 20.04, "", 0.9), "h": 1.1, "y": 1.05}, {**teil("b6", "bodentief", "S", 2, 30, "buero"), "gaube": True}, teil("b7", "bodentief", "W", 2, 50), {**teil("b8", "balkon", "W", 2, 50, "", 3), "ti": 1.2}, teil("b9", "klein", "S", 2, 70), teil("ba", "markise", "S", 1, 30, "markise", 3)]


def test_bodentief_balkon_und_eigene_masse(seite):
    from test_beschattung_logic import FA
    S = mit_haus(teile=GROSS)
    c = S["cfg"]
    assert FA.sauber(c["haus"], c["laeden"], c["markisen"]) == c["haus"]                                                       # das Backend lässt alles stehen
    pg = seite(S)
    assert pg.evaluate("() => el._rbHaus().teile.filter((t) => !el._rbhPasst(el._rbHaus(), t)).map((t) => t.id)") == []
    pg.evaluate("() => { el._rbhAuf('b2'); }")
    assert pg.evaluate("() => { const H = el._rbB.f.haus; return el._rbhRichten(H) === '' && H.teile.length; }") == len(GROSS)
    _wahl(pg, '[data-rbhs="davor"]', "glas")
    assert _teil(pg, "b2")["gel"] == "glas"
    _wahl(pg, '[data-rbhs="davor"]', "")
    assert "fb" not in _teil(pg, "b2") and "gel" not in _teil(pg, "b2")
    pg.evaluate("() => el._rbhAuf('b5')")
    for k, v in (("l", "123"), ("b", "87"), ("y", "93"), ("h", "141")):
        _wahl(pg, f'[data-rbhs="{k}"]', v)
    t = _teil(pg, "b5")
    assert (t["b"], t["y"], t["h"]) == (0.87, 0.93, 1.41) and abs(t["x"] / 100 * 12 - (1.23 + 0.435)) < 0.002
    _wahl(pg, '[data-rbhs="h"]', "500")                                                                                        # ragte über die Traufe
    assert _teil(pg, "b5")["h"] == 1.41 and "passt es nicht" in " ".join(_t(pg, ".n2rbb .n2peh.rot"))
    _klick(pg, '[data-act="n2rbxt"][data-k="0.01"]')
    for k in ("re", "re", "h"):
        _klick(pg, f'[data-act="n2rbxm"][data-k="{k}"]')
    n = _teil(pg, "b5")
    assert abs((n["x"] - t["x"]) / 100 * 12 - 0.02) < 0.002 and n["y"] == 0.94
    h = _haus(pg)
    assert FA.sauber(h, c["laeden"], c["markisen"])["teile"][4]["y"] == 0.94
    _klick(pg, '[data-act="n2rbxk"]')
    k = _haus(pg)["teile"][-1]
    assert (k["b"], k["h"], k["e"]) == (0.87, 1.41, "") and k["id"] != "b5"


@pytest.mark.parametrize("k", [{}, {"first": "NS"}, {"dach": "walm"}, {"dach": "pult"}, {"dach": "pult", "first": "NS"}, {"dach": "flach"}, {"etagen": 1}, {"etagen": 1, "dach": "flach"}])
def test_neue_teile_passen_ueberall_oder_sagen_warum(seite, k):
    from test_beschattung_logic import FA
    S = mit_haus(teile=[], **k)
    pg = seite(S)
    pg.evaluate("() => el._rbhAuf()")
    for w in "SW":
        _klick(pg, f'[data-act="n2rbxw"][data-k="{w}"]')
        for a in ("bodentief", "franz", "tuer", "balkon", "klein"):
            v = len(_haus(pg)["teile"])
            pg.evaluate("() => { el._rbB.ht = ''; }")
            _klick(pg, f'[data-act="n2rbxn"][data-k="{a}"]')
            assert len(_haus(pg)["teile"]) == v + 1 or _t(pg, ".n2rbb .n2peh.rot"), (w, a)
            if len(_haus(pg)["teile"]) > v:
                oben = pg.evaluate("() => { const H = el._rbB.f.haus, t = H.teile.find((x) => x.id === el._rbB.ht), q = el._rbhEt(H, t); return q; }")
                for e in range(oben[0], oben[1] + 1):
                    if oben[1] > oben[0]:
                        _wahl(pg, '[data-rbhs="et"]', str(e))
    H = _haus(pg)
    assert FA.sauber(H, S["cfg"]["laeden"], S["cfg"]["markisen"])["teile"] == H["teile"]
    assert pg.evaluate("() => el._rbB.f.haus.teile.every((t) => el._rbhPasst(el._rbB.f.haus, t))")


def test_ueberdachung_mit_markisen_einrichten(seite):
    from test_beschattung_logic import FA
    S = mit_haus(teile=[teil("k1", "schiebe", "S", 0, 40, "terrasse"), teil("k3", "fenster", "S", 1, 40, "kueche")])
    pg = seite(S)
    pg.evaluate("() => el._rbhAuf('k1')")
    _klick(pg, '[data-act="n2rbxn"][data-k="ueberdachung"]')
    d = _haus(pg)["teile"][-1]
    assert (d["art"], d["et"], d["ti"]) == ("ueberdachung", 0, 3) and abs(d["x"] - 40) < 1
    for k in ("auf|dach", "senk|vorn", "senk|links"):
        pg.evaluate("(i) => { el._rbB.ht = i; el._rbNeu(); }", d["id"])
        _klick(pg, f'[data-act="n2rbxa"][data-k="{d["id"]}|{k}"]')
    assert [(t.get("typ"), t.get("wo")) for t in _haus(pg)["teile"][-3:]] == [("auf", None), ("senk", "vorn"), ("senk", "links")]
    assert [b.split("+ ")[1] for b in _t(pg, '[data-act="n2rbxa"]')] == ["Senkrecht, rechts"]                                   # nur was noch frei ist
    _wahl(pg, '[data-rbhs="e"]', "cover.markise")
    _wahl(pg, '[data-rbhs="typ"]', f"senk|{d['id']}|rechts")
    H = _haus(pg)
    assert H["teile"][-1]["wo"] == "rechts" and H["teile"][-1]["e"] == "cover.markise"
    assert FA.sauber(H, S["cfg"]["laeden"], S["cfg"]["markisen"]) == H
    _wahl(pg, '[data-rbhs="typ"]', "")                                                                                         # wieder eine Gelenkarm-Markise
    assert not {"typ", "an", "wo"} & set(_haus(pg)["teile"][-1])
    _wahl(pg, '[data-rbhs="typ"]', f"unter|{d['id']}")
    assert _t(pg, ".n2rbb .n2peh.rot")                                                                                         # oben ist schon die Aufdach-Markise
    pg.evaluate("(i) => { el._rbB.ht = i; el._rbNeu(); }", d["id"])
    _wahl(pg, '[data-rbhs="w"]', "W")
    assert {t["w"] for t in _haus(pg)["teile"] if t.get("an")} == {"W"}                                                        # was daran hängt, zieht mit um
    _klick(pg, '[data-act="n2rbxd"]')
    assert not any(t.get("an") for t in _haus(pg)["teile"])
    pg.evaluate("() => { el._rbB.hw = 'S'; el._rbB.ht = 'k3'; el._rbNeu(); }")
    _klick(pg, '[data-act="n2rbxn"][data-k="senk"]')
    t = _haus(pg)["teile"][-1]
    assert (t["typ"], t["et"], t["b"], t["x"]) == ("senk", 1, 1.5, 40)                                                         # genau vor das gewählte Fenster
    H = _haus(pg)
    assert FA.sauber(H, S["cfg"]["laeden"], S["cfg"]["markisen"]) == H and pg.evaluate("() => el._rbB.f.haus.teile.every((t) => el._rbhPasst(el._rbB.f.haus, t))")


@pytest.mark.parametrize("typ,wort", [("auf", "draußen"), ("unter", "draußen"), ("senk", "unten")])
def test_markisen_bauart_auf_karte_und_am_haus(seite, typ, wort):
    S = mit_haus(teile=[{**teil("d", "ueberdachung", "S", 0, 50, "", 5), "ti": 3}, {**teil("m", "markise", "S", 0, 50, "markise", 3.5), "typ": typ, "an": "d", **({"wo": "links"} if typ == "senk" else {})}])
    S["markisen"][0]["typ"] = S["cfg"]["markisen"][0]["typ"] = typ
    pg = seite(S)
    assert wort in " ".join(_t(pg, ".mkk"))
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade canvas')", timeout=8000)
    pg.evaluate("() => el._mkOeffne('cover.markise')")
    t = " ".join(_t(pg, ".n2rbb"))
    assert "Haus einrichten" in t and ("Bestimmt der Platz" in t) and not pg.evaluate("() => !!el.shadowRoot.querySelector('[data-rbm=\"typ\"], [data-rbm=\"seite\"]')")
    assert "NaN" not in pg.evaluate("() => el.shadowRoot.querySelector('.mkk').innerHTML")


def test_ziehen_hoch_und_einrasten(seite):
    pg = seite(mit_haus())
    pg.evaluate("() => el._rbhAuf('k3')")
    pg.wait_for_timeout(400)
    z = "([dx, dy]) => { const H = el._rbB.f.haus, t = H.teile.find((x) => x.id === 'k3'), Z = el._rbhZug(H, t, dx, dy, 0.1), R = el._rbhR(H, Z.t); return [R.l, R.u, Z.t.et, Z.x.length, Z.y.length]; }"
    a = pg.evaluate(z, [0, 0.52])
    assert a[2] == 1 and abs(a[1] - (2.75 + 1.35)) < 0.03                                                                      # höher auf derselben Etage
    b = pg.evaluate(z, [0, 0.07])
    assert abs(b[1] - 3.6) < 0.001 and b[4] == 1                                                                               # rastet auf der Höhe des Nachbarn ein
    assert pg.evaluate(z, [0, -2.75])[2] == 0
    r = pg.evaluate("() => { const r = el.shadowRoot.querySelector('g[data-t=k3] rect:nth-of-type(2)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
    pg.mouse.move(*r)
    pg.mouse.down()
    pg.mouse.move(r[0] + 25, r[1] - 12, steps=5)
    assert pg.evaluate("() => el.shadowRoot.querySelectorAll('[data-rbhl] text').length") == 2                                 # Maße laufen beim Ziehen mit
    pg.mouse.up()
    assert _teil(pg, "k3")["y"] > 0.85 and _teil(pg, "k3")["x"] > 25


def test_haus_kleiner_nennt_was_wegfaellt(seite):
    pg = seite(mit_haus())
    pg.evaluate("() => { el._rbhAuf(); el._rbB.hw = 'form'; el._rbNeu(); }")
    _wahl(pg, '[data-rbhf="breit"]', "5")
    assert "anderen Etage" in " ".join(_t(pg, ".n2rbb .n2peh.rot")) and pg.evaluate("() => el._rbB.f.haus.teile.every((t) => el._rbhFrei(el._rbB.f.haus, t, t.x) != null)")


@pytest.mark.parametrize("k", [{"dach": "walm"}, {"dach": "pult"}, {"dach": "pult", "first": "NS"}, {"dach": "flach", "etagen": 3}, {"first": "NS", "schraeg": True}, {"etagen": 1, "teile": []}, {"breit": 25, "tief": 5}])
def test_jede_hausform_laesst_sich_zeichnen(seite, k):
    pg = seite(mit_haus(**k))
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade canvas')", timeout=8000)
    for w in "OSWN":
        pg.evaluate("(w) => { el._rbhAuf(); el._rbB.hw = w; el._rbNeu(); }", w)
        assert pg.evaluate("() => !/NaN|undefined/.test(el.shadowRoot.querySelector('.n2rbb').innerHTML)")


def test_haus_einrichten_nur_fuer_admins(seite):
    pg = seite(mit_haus())
    pg.evaluate("() => { el._admin = () => false; el._render(); el._n2RbAct('n2rbxo', ''); }")
    assert not pg.evaluate("() => !!el.shadowRoot.querySelector('.rbhr .pillbtn') || !!el._rbB")


def test_haus_kein_platz_faellt_weg(seite):
    pg = seite(mit_haus(etagen=1, dach="flach", teile=[teil(f"t{i}", "schiebe", "S", 0, 10 + i * 27) for i in range(3)]))
    pg.evaluate("() => { el._rbhAuf(); el._rbB.hw = 'form'; el._rbNeu(); }")
    _wahl(pg, '[data-rbhf="breit"]', "7")
    assert len(_haus(pg)["teile"]) == 2 and "weggefallen" in " ".join(_t(pg, ".n2rbb .n2peh.rot"))


# ---------------------------------------------------------------- Mond und Nacht
def abend(tag=(2026, 12, 25), uhr=18.87, **k):
    S = mit_markise(mit_plan(tag=tag, uhr=uhr), sonne=False)
    S["cfg"]["haus"] = json.loads(json.dumps(HAUS))
    return S


def _nacht(pg, S, stunde):
    """Regler auf eine Uhrzeit stellen, unabhängig von der Uhr des Testrechners."""
    pg.evaluate("(h) => { el._rbMin = Math.round(h * 60); el._render(); }", stunde)
    pg.wait_for_function("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade canvas')", timeout=8000)
    pg.wait_for_timeout(300)
    return pg.evaluate("() => ({ ...el.shadowRoot.querySelector('[data-rbsz] sw-fassade').dataset })")


def test_nachts_laeuft_der_mond(seite):
    pg = seite(abend())
    d = _nacht(pg, None, 18.87)
    h, a, alter = (float(x) for x in d["mond"].split("|"))
    assert 5 < h < 8 and 60 < a < 67 and 195 < alter < 210
    t = _t(pg, "[data-rbhm]")[0]
    assert "Abnehmender Mond" in t and "96 % beleuchtet" in t and "geht um 10:2" in t
    assert "mond" not in _nacht(pg, None, 12) and "Sonnenbahn" in _t(pg, "[data-rbhm]")[0]                      # am Tag wieder die Sonne


def test_regler_wechselt_beim_ziehen_zur_nacht(seite):
    pg = seite(abend())
    _nacht(pg, None, 12)
    pg.evaluate("() => { const r = el.shadowRoot.querySelector('[data-rbz]'); r.value = 22 * 60; r.dispatchEvent(new Event('input')); }")
    pg.wait_for_timeout(300)
    assert "Mond" in _t(pg, "[data-rbhm]")[0] and pg.evaluate("() => !!el.shadowRoot.querySelector('[data-rbsz] sw-fassade').dataset.mond")


@pytest.mark.parametrize("tag,uhr,name", [((2026, 12, 24), 20, "Vollmond"), ((2026, 12, 16), 20, "Zunehmender Halbmond"), ((2026, 12, 13), 18, "Zunehmende Sichel"), ((2026, 12, 20), 20, "Zunehmender Mond"),
                                          ((2026, 12, 31), 4, "Abnehmender Halbmond"), ((2027, 1, 4), 6.5, "Abnehmende Sichel"), ((2027, 1, 7), 20, "Neumond")])
def test_mondphasen(seite, tag, uhr, name):
    pg = seite(abend(tag, uhr))
    m = pg.evaluate("(h) => { el._rbMin = Math.round(h * 60); const m = el._rbhMond(); return [m.name, el._rbhMondBild(m), el._rbhMondZeit(m)]; }", uhr)
    assert m[0] == name and "NaN" not in m[1] and (name in ("Vollmond", "Neumond") or ("matrix" in m[1]) == name.startswith("Abnehmend")) and (m[2] == "nicht zu sehen") == (name == "Neumond")


def test_mond_noch_nicht_da_und_ohne_daten(seite):
    S = abend()
    pg = seite(S)
    d = _nacht(pg, None, 17.0)                                                                                   # Sonne weg, Mond kommt erst um 17:5x
    assert "geht um 17:5" in _t(pg, "[data-rbhm]")[0] and "mond" not in d
    del S["mond"]                                                                                                # Backend noch vor dem Neustart
    pg = seite(S)
    _nacht(pg, None, 20)
    assert "Sonnenbahn" in _t(pg, "[data-rbhm]")[0]


def test_nachts_zeigt_das_haus_die_mondseite(seite):
    pg = seite(abend())
    pg.evaluate("() => { el._rbSe = ''; el._rbMin = 22 * 60; }")
    az = pg.evaluate("() => { const t = el._rbZeit(); return el._rbD.mond.bahn.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a))[2]; }")
    s = pg.evaluate("() => el._rbS()")
    assert s in "OSWN" and (s == "NOSW"[round(az / 90) % 4] or not pg.evaluate("(w) => el._rbD.laeden.some((x) => el._rbhWo(x) === w)", "NOSW"[round(az / 90) % 4]))


def test_frost_und_naesse_einstellen(seite):
    S = mit_plan(frost=True, t=2.0, nass=int(datetime(2026, 12, 19, 5, 40, tzinfo=TZ).timestamp()), nassq="")
    pg = seite(S)
    _klick(pg, '[data-act="n2rbtab"][data-k="auto"]')
    assert "5:40 Uhr" in " ".join(_t(pg, ".rbau .raz")) and "17:40 Uhr" in " ".join(_t(pg, ".rbau .raz"))
    _klick(pg, '.rbau [data-act="n2rbfo"]')
    for k, v in (("unter", "1"), ("std", "6")):
        pg.evaluate("([k, v]) => { const x = el.shadowRoot.querySelector(`sw-blatt.n2rbb [data-rbfr=${k}]`); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); }", [k, v])
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbgs"][data-k="cover.kueche"]')
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbsave"]')
    d = _acts(pg)[-1][1]
    assert d["frost"] == {"an": True, "unter": 1, "std": 6} and [x["e"] for x in d["laeden"] if x["geschuetzt"]] == ["cover.kueche"]
    _klick(pg, '.rbau [data-act="n2rbfo"]')
    _klick(pg, 'sw-blatt.n2rbb [data-act="n2rbfr"]')
    assert not _t(pg, "sw-blatt.n2rbb [data-rbfr]") and "auch bei Eis" in " ".join(_t(pg, "sw-blatt.n2rbb .n2peh"))
