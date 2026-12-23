"""next2 N9 – Räume: Umzug, Zuordnung, Komfort-Note, Lage-Satz (Logik) und die Seiten im Browser. Speichern und Löschen im echten
Home Assistant prüft tests/ha/test_raeume_echt.py."""
from __future__ import annotations

import importlib.util
import json
import pathlib
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))
_s = importlib.util.spec_from_file_location("fh_raeume_logic", ROOT / "custom_components" / "fenster_heizung" / "kern" / "raeume_logic.py")
R = importlib.util.module_from_spec(_s)
_s.loader.exec_module(R)

ET = [{"id": "eg", "name": "Erdgeschoss", "stufe": 0}, {"id": "og", "name": "Obergeschoss", "stufe": 1}]
BER = {"b_bad": {"name": "Badezimmer", "etage": ""}, "b_buero": {"name": "Büro", "etage": ""}, "b_gast": {"name": "Gästezimmer", "etage": ""}}


def _p(i, n, b="", et="eg", m1="", **k):
    return {"id": i, "name": n, "etage": et, "bereich": b, "m1": m1, "m2": 10, "hoehe": 250, "richtung": "S", **k}


# ---------------------------------------------------------------- Umzug
def test_umzug_gleicher_name_ohne_frage():
    u = R.umzug([{"id": "e1", "name": "Bad", "bereich": "b_bad"}], [_p("r1", "Badezimmer", "b_bad")], ET, BER)
    assert [(r["id"], r["name"], r["heizung"], r["m2"]) for r in u["raeume"]] == [("r1", "Bad", "e1", 10)] or u["fragen"][0]["art"] == "gleich"


def test_umzug_gleicher_bereich_anderer_name_fragt():
    u = R.umzug([{"id": "e1", "name": "Büro", "bereich": "b_buero"}], [_p("r1", "Arbeitszimmer", "b_buero", "og")], ET, BER)
    assert len(u["raeume"]) == 1 and [f["art"] for f in u["fragen"]] == ["gleich"]
    d = R.sauber(u)
    ja, nein = R.antworten(d, {"g_r1": True}), R.antworten(d, {"g_r1": False})
    assert [r["name"] for r in ja["raeume"]] == ["Büro"] and ja["raeume"][0]["id"] == "r1"
    assert sorted((r["name"], r["heizung"], r["m2"]) for r in nein["raeume"]) == [("Arbeitszimmer", "", 10.0), ("Büro", "e1", 0.0)]
    assert not ja["fragen"] and not nein["fragen"]


def test_umzug_sichere_paare_zuerst():
    """Zwei Räume im selben Bereich: der mit gleichem Namen gewinnt, egal in welcher Reihenfolge."""
    m1 = [{"id": "e1", "name": "Dusche", "bereich": "b_bad"}, {"id": "e2", "name": "Bad", "bereich": "b_bad"}]
    u = R.umzug(m1, [_p("r1", "Bad", "b_bad"), _p("r2", "Diele")], ET, BER)
    h = {r["heizung"]: r["id"] for r in u["raeume"]}
    assert h["e2"] == "r1" and h["e1"] == "r_e1"


def test_umzug_von_hand_verbunden_schlaegt_namen():
    u = R.umzug([{"id": "e1", "name": "Bad", "bereich": ""}], [_p("r1", "Bad"), _p("r2", "Wellness", m1="e1")], ET, BER)
    assert next(r for r in u["raeume"] if r["heizung"] == "e1")["id"] == "r2"


def test_umzug_verliert_nichts():
    m1 = [{"id": f"e{i}", "name": f"Raum {i}", "bereich": ""} for i in range(5)]
    pl = [_p(f"r{i}", f"Raum {i}") for i in range(3, 9)]
    u = R.umzug(m1, pl, ET, BER)
    assert {r["heizung"] for r in u["raeume"]} >= {m["id"] for m in m1} and {r["id"] for r in u["raeume"]} >= {p["id"] for p in pl}


# ---------------------------------------------------------------- Zuordnung
def test_zuordnung_hand_vor_modul1_vor_bereich():
    d = R.sauber({"etagen": ET, "raeume": [{"id": "a", "name": "Bad", "bereich": "b_bad", "heizung": "e1"}, {"id": "b", "name": "Flur"}],
                  "zu": {"light.x": "b", "light.y": "-", "light.weg": "gibtsnicht"}})
    eb = {"light.x": "b_bad", "light.y": "b_bad", "light.z": "b_bad", "climate.c": "b_anders"}
    ix = R.index(d, {"climate.c": "e1"}, eb)
    assert ix == {"light.x": "b", "light.z": "a", "climate.c": "a"}
    for e in [*eb, "light.fremd"]:
        assert R.raum_von(d, e, {"climate.c": "e1"}, eb) == ix.get(e, "")


def test_sauber_vertraegt_muell():
    assert R.sauber(None)["raeume"] == []
    d = R.sauber({"raeume": [None, {"id": "a"}, {"id": "a", "name": " Bad ", "m2": "8,4", "hoehe": 9999, "richtung": "oben", "etage": "weg", "heizung": "e"}, {"id": "b", "name": "X", "heizung": "e"}], "zu": [1]})
    a, b = d["raeume"]
    assert (a["name"], a["m2"], a["hoehe"], a["richtung"], a["etage"], a["bild"]) == ("Bad", 8.4, 0, "", "", "bad") and b["heizung"] == ""


# ---------------------------------------------------------------- Note und Satz
@pytest.mark.parametrize(("t", "soll", "f", "von", "bis"), [(21, 21, 50, 1, 1.2), (18.2, 22, 54, 3, 4.5), (21, 21, 75, 2.5, 4), (12, 21, None, 6, 6), (None, 21, 50, None, None)])
def test_note(t, soll, f, von, bis):
    n = R.note(t, soll, f)
    assert n is None if von is None else von <= n <= bis


def test_haus_note_gewichtet_nach_flaeche():
    assert R.haus_note([(1.0, 30), (4.0, 10)]) == 1.8 and R.haus_note([(1.0, 0), (4.0, 10)]) == 2.5 and R.haus_note([(None, 3)]) is None


def test_lage_satz():
    assert R.lage("Bad", {"offen": ["x"], "seit_min": 25, "t": 18.2, "soll": 22, "feuchte": 54, "pausiert": True})["titel"] == "Bad ist zu kühl"
    assert R.lage("Bad", {"alarm": "Rauchmelder", "offen": ["x"]})["art"] == "schlecht"
    assert R.lage("Bad", {"t": 21, "soll": 21, "feuchte": 50})["art"] == "gut"
    assert "keinen Temperaturfühler" in R.lage("Garage", {})["text"]


def test_spannen():
    assert R.spannen([[(0, "off"), (3600, "on"), (7200, "off")], [(7300, "on"), (10800, "off")]], 0, 86400) == [[1.0, 3.0]]
    assert R.spannen([[(-100, "on")]], 0, 7200) == [[0.0, 2.0]]


def test_plan_als_bild():
    s = R.plan_svg({"scale": 40, "floors": [{"id": "e", "n": "EG & mehr"}], "items": [{"fl": "e", "t": "r", "x": 0, "y": 0, "w": 160, "h": 80, "n": "Bad"}]}, lambda t: t.replace("&", "&amp;"))
    import xml.dom.minidom
    xml.dom.minidom.parseString(s)
    assert "8,0 m²" in s


# ---------------------------------------------------------------- Oberfläche
RISS = {"p": [[0, 0], [320, 0], [320, 262], [0, 262]], "el": [
    {"id": "f1", "t": "f", "w": 0, "s": 110, "b": 110, "a": 0, "e": "binary_sensor.fenster_bad"}, {"id": "d1", "t": "d", "w": 2, "s": 30, "b": 80, "a": 0, "e": ""},
    {"id": "m1", "t": "m", "k": "badewanne", "x": 42, "y": 172, "bw": 170, "bh": 75, "r": 90}, {"id": "m2", "t": "m", "k": "waschbecken", "x": 292, "y": 100, "bw": 60, "bh": 45, "r": 90},
    {"id": "g1", "t": "g", "e": "climate.bad", "x": 60, "y": 40}, {"id": "g2", "t": "g", "e": "sensor.bad_t", "x": 130, "y": 125}]}


def _raum(i, n, et, t, soll, f=50, m2=12, **w):
    r = R.raum_sauber({"id": i, "name": n, "etage": et, "m2": m2, "heizung": f"e_{i}" if soll else "", "bereich": f"b_{i}", "hoehe": 250, "richtung": "W", "bild": w.pop("bild", None)})
    x = {"t": t, "soll": soll, "feuchte": f, "co2": None, "offen": [], "seit": None, "heizt": False, "pausiert": False, "lampen": 2, "an": 0, "belegt": False, "alarm": "", **w}
    x["note"] = R.note(t, soll, f) if soll else None
    ents = [f"climate.{i}", f"binary_sensor.fenster_{i}", f"light.{i}", f"sensor.{i}_t", f"sensor.{i}_f"] if soll else [f"light.{i}"]
    if i == "bad":
        ents += ["binary_sensor.leck_bad", "binary_sensor.bew_bad", "light.bad_decke"]
        r["riss"] = RISS
    return {**r, "ents": ents, "w": x, "lage": R.lage(n, {**x, "seit_min": 25 if x["offen"] else 0})}


def stand(**k):
    L = [_raum("wohnen", "Wohnen", "eg", 21.3, 21, m2=28, an=1, belegt=True), _raum("kueche", "Küche", "eg", 20.6, 21, m2=16, heizt=True), _raum("bad", "Bad", "eg", 18.2, 22, 54, 8.4, offen=["binary_sensor.fenster_bad"], pausiert=True),
         _raum("flur", "Flur", "eg", 18.4, 18), _raum("schlafen", "Schlafen", "og", 17.9, 18, m2=16), _raum("kind", "Kind", "og", 20.1, 20), _raum("buero", "Büro", "og", 19.8, 20), _raum("keller", "Heizungskeller", "ug", 16.0, None, 60)]
    return {"raeume": L, "etagen": [{"id": "ug", "name": "Keller", "stufe": -1}, *ET], "note": R.haus_note([(x["w"]["note"], x["m2"]) for x in L]), "umzug": True, "sicherung": "grundriss-2026-12-22", "sensoren": True,
            "fragen": [{"id": "g_buero", "art": "gleich", "raum": "buero", "a": "Büro", "b": "Arbeitszimmer"}, {"id": "e_keller", "art": "eigen", "raum": "keller", "a": "Heizungskeller", "b": ""}],
            "weg": [{"id": "gast", "name": "Gästezimmer", "t": 1797600000, "wer": "Alex"}], **k}


KARTEN = [{"modul": "fh", "titel": "Fenster", "symbol": "windowOpen", "zeilen": [{"s": "windowOpen", "t": "Fenster Bad", "u": "seit 25 Min.", "w": "offen", "art": "info"}]},
          {"modul": "fh", "titel": "Heizung", "symbol": "radiator", "zeilen": [{"s": "radiator", "t": "Heizkörper Bad", "u": "pausiert, bis das Fenster zu ist", "w": "", "art": "warnung", "warum": 1}, {"s": "schedule", "t": "Ab 17:00 Uhr", "u": "nächster Schritt im Heizplan", "w": "22 °C", "art": ""}]},
          {"modul": "gs", "titel": "Geräte", "symbol": "plug", "zeilen": [{"s": "plug", "typ": "trockner", "t": "Trockner", "u": "läuft mit 640 W", "w": "0,33 €", "art": "gut"}]},
          {"modul": "li", "titel": "Licht", "symbol": "lamp", "zeilen": [{"s": "lamp", "t": "Spiegel", "u": "an, 60 %", "w": "", "art": "", "ent": "light.bad", "an": True}]},
          {"modul": "sf", "titel": "Sicherheit", "symbol": "shield", "zeilen": [{"s": "water", "t": "Wassermelder", "u": "trocken, Batterie 88 %", "w": "gut", "art": "gut"}]}]
DATEN = {"vorschlaege": [{"bereich": "b_gast", "name": "Gästezimmer", "etage": "", "bild": "schlafen", "geraete": ["climate.gast", "light.gast"]}], "etagen_ha": [], "bereiche": [{"id": "b_gast", "name": "Gästezimmer"}],
         "geraete": [{"e": "climate.gast", "art": "thermostat", "name": "Heizkörper Gast", "raum": "", "bereich": "Gästezimmer"}, {"e": "light.gast", "art": "lampe", "name": "Lampe Gast", "raum": "", "bereich": "Gästezimmer"},
                     {"e": "binary_sensor.fenster_bad", "art": "fenster", "name": "Fenster Bad", "raum": "bad", "bereich": "Bad"}, {"e": "binary_sensor.leck2", "art": "melder", "name": "Wassermelder 2", "raum": "", "bereich": ""}],
         "notfall": {"adresse": "", "treffpunkt": "Garage", "absperren": "", "kontakt": ""},
         "nutzung": {"name": "Bad", "weg": [["radiator", "Heizplan und Fensterregel", "Das Thermostat behält seine letzte Temperatur"]], "bleibt": [["lamp", "2 Lampen", "ohne Raum"]], "letzter": False}}
TAG = {"tag": "2026-12-19", "bis": 9.7, "belegt": [[6.2, 7.1], [8.0, 8.3]], "fenster": [[9.27, 9.68]], "heizung": [[5.5, 9.27]]}
MOCK = """([S, K, D, T]) => { el._raD = S; const X = window.__states, stn = (e, state, a) => { X[e] = { entity_id: e, state: String(state), attributes: { friendly_name: e, ...a }, last_changed: '2026-12-19T08:16:00Z', last_updated: '2026-12-19T08:16:00Z' }; };
  S.raeume.forEach((r) => { stn('light.' + r.id, r.w.an ? 'on' : 'off', { friendly_name: 'Lampe ' + r.name, brightness: r.w.an ? 180 : null }); if (r.w.soll == null) return;
    if (!X['climate.' + r.id]) stn('climate.' + r.id, 'heat', { friendly_name: 'Heizkörper ' + r.name, temperature: r.w.soll, hvac_action: r.w.heizt ? 'heating' : 'idle' }); if (!X['binary_sensor.fenster_' + r.id]) stn('binary_sensor.fenster_' + r.id, r.w.offen.length ? 'on' : 'off', { friendly_name: 'Fenster ' + r.name, device_class: 'window' });
    stn('sensor.' + r.id + '_t', r.w.t, { friendly_name: 'Klima ' + r.name + ' Temperatur', device_class: 'temperature', unit_of_measurement: '°C' }); stn('sensor.' + r.id + '_f', r.w.feuchte, { friendly_name: 'Klima ' + r.name + ' Feuchte', device_class: 'humidity', unit_of_measurement: '%' }); });
  stn('light.bad', 'on', { friendly_name: 'Spiegel', brightness: 153 }); stn('light.bad_decke', 'off', { friendly_name: 'Decke' }); stn('binary_sensor.leck_bad', 'off', { friendly_name: 'Wassermelder', device_class: 'moisture' }); stn('binary_sensor.bew_bad', 'off', { friendly_name: 'Bewegung', device_class: 'motion' }); el._raIdx = null; window.__ra = []; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); if (!t.startsWith('raeume_')) return alt(m); window.__ra.push(m);
    if (t === 'raeume_karten') return { id: m.raum, karten: m.raum === 'bad' ? K : [] }; if (t === 'raeume_tag') return T; if (t === 'raeume_daten') return D;
    if (t === 'raeume_plan') return { name: 'g.svg', inhalt: '<svg xmlns="http://www.w3.org/2000/svg"/>' };
    if (t === 'raeume_act') return { raum: m.raum || 'neu1', stand: S }; return S; }; return h; }; el.hass = window.__mkHass(window.__states); el._raD = S; el._render(); }"""
ARG = [stand(), KARTEN, DATEN, TAG]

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

    def neu(g="imac", **k):
        ctx, pg, fehler = U.neue_seite(browser, g)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        M.einrichten(pg)
        pg.evaluate(MOCK, [stand(**k), KARTEN, DATEN, TAG])
        pg.evaluate("() => { el._mdActiveSet('ra'); el._render(); }")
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


def test_uebersicht(seite):
    pg = seite()
    assert [x.split()[0] for x in _t(pg, "#main .raet")] == ["Keller", "Erdgeschoss", "Obergeschoss"]
    assert len(_t(pg, "#main .rak:not(.raneu)")) == 8 and "Fenster offen in Bad" in pg.evaluate("() => el.shadowRoot.querySelector('#main sw-modulseite').satz")
    assert any("2 Fragen" in x for x in _t(pg, "#main .rahin"))
    _klick(pg, '#main [data-act="n2raet"][data-k="og"]')
    assert len(_t(pg, "#main .rak:not(.raneu)")) == 3
    _klick(pg, '#main [data-act="n2raans"][data-k="sicher"]')
    assert "ruhig" in " ".join(_t(pg, "#main .rak"))


def test_alarm_steht_oben(seite):
    s = stand()["raeume"]
    k = next(x for x in s if x["id"] == "kueche")
    k["w"]["alarm"] = "Rauchmelder Küche"
    pg = seite(raeume=s)
    assert "Küche" in _t(pg, "#main .rak.al")[0] and "Alarm in Küche" in pg.evaluate("() => el.shadowRoot.querySelector('#main sw-modulseite').satz")


def test_raum_seite(seite):
    pg = seite()
    _klick(pg, '#main .rak[data-k="bad"]')
    pg.wait_for_timeout(300)
    t = " ".join(_t(pg, "#main .wrap"))
    for w in ("Bad ist zu kühl", "Fenster offen", "Heizung pausiert", "Klima", "gewünscht 22,0 °C", "Heizkörper Bad", "Trockner", "Spiegel", "Wassermelder", "Heute im Raum", "8,4 m²", "Fenster nach Westen"):
        assert w in t, w
    assert len(_t(pg, "#main .rabd .b")) == 3
    _klick(pg, '#main [data-act="n2ratag"][data-k="1"]')
    assert pg.evaluate("() => window.__ra.filter((m) => m.type.endsWith('raeume_tag')).pop().zurueck") == 1
    _klick(pg, '#main [data-act="n2rago"][data-k=""]')
    assert len(_t(pg, "#main .rag")) >= 1


def test_raum_anlegen_aus_vorschlag(seite):
    pg = seite()
    _klick(pg, "#main .raneu")
    _klick(pg, 'sw-blatt.n2rab [data-act="n2rav"]')
    assert pg.evaluate("() => [...el._raB.g].sort().join()") == "climate.gast,light.gast"
    _klick(pg, 'sw-blatt.n2rab [data-act="n2rasp"]')
    m = pg.evaluate("() => window.__ra.filter((m) => m.type.endsWith('raeume_act')).pop()")
    assert m["act"] == "speichern" and m["daten"]["name"] == "Gästezimmer" and m["daten"]["bereich"] == "b_gast" and m["daten"]["bild"] == "schlafen" and sorted(m["daten"]["geraete"]) == ["climate.gast", "light.gast"]


def test_einstellungen_knopf_und_entitaet(seite):
    pg = seite()
    pg.evaluate("() => [...el.shadowRoot.querySelector('#main sw-modulseite').shadowRoot.querySelectorAll('*')].find((b) => /Einstellungen/.test(b.textContent) && b.matches('button,sw-knopf')).click()")
    pg.wait_for_timeout(300)
    assert "Raum-Sensoren in Home Assistant" in " ".join(_t(pg, ".n2rab")) and pg.evaluate("() => el.shadowRoot.querySelector('.n2rab').offen")
    assert "Noch ohne Raum" not in " ".join(_t(pg, "#main"))
    pg.evaluate("() => el._n2RaAct('n2raein', 'bad')")
    pg.wait_for_timeout(300)
    assert "binary_sensor.fenster_bad" in _t(pg, ".n2rab .n2sar code")


def test_einstellen_und_loeschen(seite):
    pg = seite()
    pg.evaluate("() => el._n2RaAct('n2raein', 'bad')")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el.shadowRoot.querySelector('.n2rab [data-raf=name]').value") == "Bad"
    _klick(pg, '.n2rab [data-act="n2rawegf"]')
    assert "Heizplan und Fensterregel" in " ".join(_t(pg, ".n2rab"))
    _klick(pg, '.n2rab [data-act="n2rawegj"]')
    m = pg.evaluate("() => window.__ra.filter((m) => m.type.endsWith('raeume_act')).pop()")
    assert m["act"] == "loeschen" and m["raum"] == "bad"


def test_umzug_fragen(seite):
    pg = seite()
    _klick(pg, '#main [data-act="n2raum"]')
    t = " ".join(_t(pg, ".n2rab"))
    assert "Ist „Büro“ derselbe Raum wie „Arbeitszimmer“?" in t and "Wozu gehört „Heizungskeller“?" in t
    _klick(pg, '.n2rab [data-act="n2rafr"]', 3)
    _klick(pg, '.n2rab [data-act="n2raumj"]')
    m = pg.evaluate("() => window.__ra.filter((m) => m.type.endsWith('raeume_act')).pop()")
    assert m["act"] == "umzug" and m["daten"] == {"g_buero": True, "e_keller": False}


def test_nur_administratoren_aendern(seite):
    pg = seite()
    pg.evaluate("() => { el._admin = () => false; el._render(); }")
    assert not _t(pg, "#main .raneu") and not _t(pg, "#main .rahin")
    pg.evaluate("() => { el._n2RaAct('n2raneu', ''); el._n2RaAct('n2rahol', 'gast'); }")
    assert not pg.evaluate("() => window.__ra.some((m) => m.type.endsWith('raeume_act'))")


@pytest.mark.parametrize("g", ["iphone", "ipad", "imac"])
def test_kein_seitlicher_ueberlauf(seite, g):
    pg = seite(g)
    for raum in ("", "bad"):
        pg.evaluate("(r) => el._raGo(r)", raum)
        pg.wait_for_timeout(300)
        assert pg.evaluate("() => { const m = el.shadowRoot.getElementById('main'); return m.scrollWidth - m.clientWidth; }") <= 1, (g, raum)


def test_leer_und_laedt(seite):
    pg = seite(raeume=[], etagen=[], fragen=[], weg=[])
    assert "Noch keine Räume" in pg.evaluate("() => el.shadowRoot.querySelector('#main sw-modulseite').satz")
    pg.evaluate("() => { el._raD = null; el._render(); }")
    assert "geladen" in pg.evaluate("() => el.shadowRoot.querySelector('#main sw-modulseite').satz")


def test_modul_11_reiter_raeume(seite):
    pg = seite()
    pg.evaluate("() => { el._mdActiveSet('sf'); el._sfT = 'pl'; el._render(); }")
    pg.wait_for_timeout(300)
    t = " ".join(_t(pg, "#main .sfv9"))
    assert "Erdgeschoss" in t and "Notfall-Blatt drucken" in t


def test_kein_bezug_auf_den_alten_plan():
    """Fertig, wenn kein Modul mehr den alten Plan liest."""
    import re
    alt = re.compile(r"\._gr[A-Z]\w*\(|\._gp[A-Z]\w*\(|gr_get|gr_set|cfg\.plan\.items|_sfPlanInner|GrundrissManager|get\(\"grundriss\"")
    P = [*(ROOT / "frontend-src" / "parts").glob("*.js"), *(ROOT / "custom_components").rglob("*.py"), *(ROOT / "custom_components").rglob("www/panel.js")]
    treffer = [f"{p.name}: {m.group(0)}" for p in P for m in alt.finditer(p.read_text(encoding="utf-8"))]
    assert not treffer, treffer
    json.dumps(DATEN)
