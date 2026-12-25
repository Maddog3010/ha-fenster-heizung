"""next2 N8 – Einstellen in Sätzen: Logik, Blatt, Fühler-Auswahl, „Immer so“, Haus-Profile und Regeln.

Der Browser bekommt seine Sätze von derselben Logik wie später im Betrieb (kern/saetze_logic.py) mit dem Stand aus tests/ui/saetze_stand.json
(aus dem echten Home Assistant). Speichern, Zurücknehmen und die Profile selbst prüft tests/ha/test_saetze_echt.py.
"""
from __future__ import annotations

import copy
import importlib
import json
import pathlib
import sys
import types

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
KERN = ROOT / "custom_components" / "fenster_heizung" / "kern"
_pk = types.ModuleType("fhsatz")
_pk.__path__ = [str(KERN)]
sys.modules["fhsatz"] = _pk
L = importlib.import_module("fhsatz.saetze_logic")
P = importlib.import_module("fhsatz.profil_logic")
STAND = json.loads((ROOT / "tests" / "ui" / "saetze_stand.json").read_text(encoding="utf-8"))
ALLE = list(L.SAETZE)


def lesen(m, stand=None):
    s = copy.deepcopy((stand or STAND)[m])
    return L.fh_lesen(s) if m == "fh" else L.ev_lesen(s) if m == "ev" else s


def texte(m, werte=None):
    return [L.lesbar(s) for s in L.sicht(m, lesen(m), werte or {})["saetze"]]


# ---------------------------------------------------------------- Logik
@pytest.mark.parametrize("m", ALLE)
def test_oeffnen_aendert_nichts(m):
    s = L.sicht(m, lesen(m), {})
    assert s["saetze"] and not s["geaendert"] and not s["fehler"] and not s["neu"]


def test_saetze_lesen_sich_wie_saetze():
    assert texte("ww")[:3] == ["Speicher Montag bis Freitag: 55 °C von 5:00 bis 7:30 und 55 °C von 16:30 bis 21:30", "Speicher am Wochenende: 55 °C von 7:00 bis 10:00 und 55 °C von 17:00 bis 21:30", "Sonst sind es 42 °C, auch wenn niemand da ist."]
    assert texte("fh")[0] == "Täglich: Ab 6:00 sind es 21 °C, ab 22:00 17 °C"
    assert texte("ev")[0] == "ID.4 lädt nur mit Sonne, ab 1400 W Überschuss."
    assert "Waschmaschine läuft ab 5 W und ist nach 3 Min. Ruhe fertig." in texte("gs")


def test_satz_waechst_mit_dem_schalter():
    assert texte("ev", {"priceOn": True})[-2].startswith("Bei billigem Strom lädt es auch aus dem Netz: ja, bis ")
    assert any("um 7:00 Uhr, jeden Tag" in t for t in texte("ev", {"abfahrt": "netz"}))


def _sperre(**k):
    return {**lesen("ev"), "priceOn": True, "priceMax": 29, "priceLock": True, "priceLockMax": 29, **k}


def test_preissperre_steht_im_satz():
    assert texte("ev")[-1] == "Bei teurem Strom ist das Netz gesperrt: nein."
    assert texte("ev", {"priceLock": True})[-1] == "Bei teurem Strom ist das Netz gesperrt: ja, über 50 ct."
    assert not L.sicht("ev", lesen("ev"), {"priceLock": True, "priceLockMax": 33})["fehler"]


def test_preissperre_unter_dem_billigpreis():
    """Ticket 705d264d72: „billig bis“ von 29 auf 33 ct gestellt, die Sperre blieb unbemerkt bei 29 ct."""
    assert L.sicht("ev", _sperre(), {})["hinweise"] == []
    h = L.sicht("ev", _sperre(), {"priceMax": 33})["hinweise"]
    assert len(h) == 1 and "Über 29 ct ist das Netz gesperrt" in h[0]["text"] and h[0]["tat"] == "Sperre auf 33 ct anheben"
    s = L.sicht("ev", _sperre(), {"priceMax": 33, **h[0]["werte"]})
    assert not s["hinweise"] and not s["fehler"]
    assert L.sicht("ev", _sperre(priceMax=33), {})["hinweise"]          # auch beim Öffnen, ohne Änderung
    assert L.anwenden(_sperre(), {"priceMax": 33})["priceLockMax"] == 29  # nie von selbst angehoben
    for aus in ({"priceLock": False}, {"priceOn": False}, {"vehicles.0.mode": "now"}, {"vehicles.0.mode": "off"}):
        assert not L.sicht("ev", _sperre(priceMax=33), aus)["hinweise"], aus


def test_folge_kennt_die_preissperre():
    def t(w, **k):
        return L.sicht("ev", _sperre(**k), w)["folgen"]["text"]
    assert t({"vehicles.0.mode": "minpv"}) == "Ein Teil des Stroms kommt aus dem Netz, aber nur bis 29 ct. Darüber lädt nur die Sonne."
    assert t({"vehicles.0.mode": "minpv"}, priceLock=False) == "Ein Teil des Stroms kommt immer aus dem Netz."
    assert "gilt hier nicht" in t({"vehicles.0.mode": "now"})
    for a in ("netz", "plan"):
        assert "Über 29 ct bleibt das Netz gesperrt" in t({"abfahrt": a})
        assert "gesperrt" not in t({"abfahrt": a}, priceLockPlan=True)   # der Ladeplan darf die Sperre durchbrechen


def test_sicherheit_ist_nie_in_sätzen_oder_vorlagen():
    verboten = ("leg", "guard", "dim", "kinds", "acts", "excl", "wbx", "ip")
    for m in ALLE:
        c = lesen(m)
        pf = {t["p"] for s in L.SAETZE[m](c) for t in s["teile"] if isinstance(t, dict) and "p" in t} | {p for v in L.VORLAGEN.get(m, lambda _c: [])(c) for p in v["werte"]}
        assert not [p for p in pf if p.split(".")[0] in verboten], (m, pf)
    assert set(L.VORLAGEN) == {"fh", "ww", "ev", "wx", "rbh"}
    with pytest.raises(ValueError):
        L.anwenden(lesen("ww"), {"leg.neu": 1})


def test_kein_warmwasser_unter_50_grad_in_vorlagen():
    for v in L.ww_vorlagen(lesen("ww")):
        assert all(w["temp"] >= 50 for k in ("heat.wd", "heat.we") for w in v["werte"][k]) and v["werte"]["heat.low"] >= 42


def test_vorlage_ohne_pumpe_ohne_zirkulation():
    c = lesen("ww")
    c["ent"]["pump"] = ""
    assert all(not p.startswith("circ") for v in L.ww_vorlagen(c) for p in v["werte"])


def test_zeit_dazu_und_weg():
    tat = lambda w=None: {t["tat"]: t["werte"] for t in L.sicht("ww", lesen("ww"), w or {})["saetze"][0]["teile"] if isinstance(t, dict) and "tat" in t}  # noqa: E731
    mehr = L.sicht("ww", lesen("ww"), tat()["Zeit dazu"])
    assert not mehr["fehler"] and L.lesbar(mehr["saetze"][0]).count("von") == 3
    komfort = next(v for v in L.ww_vorlagen(lesen("ww")) if v["k"] == "komfort")["werte"]
    neu = L.sicht("ww", lesen("ww"), {**komfort, **tat(komfort)["Zeit dazu"]}) if "Zeit dazu" in tat(komfort) else None
    assert neu is None or not neu["fehler"]            # neue Zeit liegt nie in einer vorhandenen


def test_ueberschneidung_und_falsche_reihenfolge():
    assert L.sicht("ww", lesen("ww"), {"heat.wd.0.to": "17:00"})["fehler"] == ["Speicher Montag bis Freitag: Zwei Zeiten überschneiden sich."]
    assert "dieselbe Uhrzeit" in L.sicht("fh", lesen("fh"), {"plan.wk.0.time": "22:00"})["fehler"][0]
    assert L.sicht("ev", lesen("ev"), {"startW": 90000})["fehler"] == ["Erlaubt sind 500 W bis 8000 W."]


def test_heizplan_taeglich_und_wochenende_anders():
    s = L.sicht("fh", lesen("fh"), {"plan.wk.0.temp": 22.0})
    assert len(s["saetze"]) == 3                       # bleibt „Täglich“
    anders = next(t["werte"] for t in s["saetze"][0]["teile"] if isinstance(t, dict) and t.get("tat") == "Wochenende anders")
    s = L.sicht("fh", lesen("fh"), {"plan.wk.0.temp": 22.0, **anders})
    assert [x["kopf"] for x in s["saetze"][:2]] == ["Montag bis Freitag", "Am Wochenende"]


def test_folgen_sind_gerechnet_nicht_erfunden():
    f = L.sicht("fh", lesen("fh"), {"plan.wk.0.temp": 20.0})["folgen"]
    assert f["text"] == "Im Schnitt 0,7 °C kühler, das sind grob 4 % weniger Heizenergie."
    assert L.sicht("ww", lesen("ww"), {})["folgen"]["text"] == ""
    f = L.sicht("ww", lesen("ww"), next(v for v in L.ww_vorlagen(lesen("ww")) if v["k"] == "komfort")["werte"])["folgen"]
    assert "mehr Wärmeverlust am Tag (geschätzt" in f["text"] and "€" not in f["text"]


def test_zwei_fahrzeuge():
    st = copy.deepcopy(STAND)
    v = st["ev"]["vehicles"][0]
    st["ev"]["vehicles"].append({**copy.deepcopy(v), "id": "zoe", "name": "Zoe", "mode": "now"})
    a = lesen("ev", st)
    s = L.sicht("ev", a, {"fzg": "zoe"})
    assert L.lesbar(s["saetze"][1]).startswith("Zoe lädt sofort und voll") and not s["geaendert"]
    n, f = L.bauen("ev", a, {"fzg": "zoe", "vehicles.1.limit": 90})
    aus = L.ev_schreiben(n, st["ev"])
    assert not f and [x["limit"] for x in aus["vehicles"]] == [80, 90] and "fzg" not in aus and "abfahrt" not in aus


def test_profil_ueberdeckt_ohne_zu_aendern():
    from datetime import date
    c = lesen("ww")
    vor = copy.deepcopy(c)
    for p in ("sparen", "gaeste", "urlaub"):
        g = P.ww(c, p, date(2026, 12, 28), date(2027, 1, 3))
        assert c == vor and g != c and g["leg"] == c["leg"]
    assert P.ww(c, "urlaub", date(2027, 1, 3), date(2027, 1, 3))["heat"] == c["heat"]
    e = {"mode": "off", "plan": True, "planOn": True, "priceOn": True}
    assert P.ev(e, "sparen", False)["mode"] == "off"   # „Aus“ bleibt aus


# ---------------------------------------------------------------- Oberfläche
pytest.importorskip("playwright.sync_api")
from playwright.sync_api import expect, sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import musterhaus as M  # noqa: E402
import umgebung as U  # noqa: E402

SETZEN = """([admin]) => {
  window.__set = []; window.__prof = [];
  const h = el._hass, vor = h.callWS, P = window.__profil = { aktiv: '', bis: null, gast: '', wie: '', auto: { weg: false, kal: '' }, sponsor: true, urlaub: null, raeume: [{ id: 'a', name: 'Bad' }, { id: 'b', name: 'Flur' }], zeilen: null };
  const ws = async (m) => { const t = m.type.replace('fenster_heizung/', '');
    if (t === 'saetze_get') { const r = JSON.parse(await window.__satz(m.modul, JSON.stringify(m.werte || {}))); r.zuletzt = { id: 4, t: 1766120000, wer: 'Alex', text: 'Sonst sind es 42 °C, auch wenn niemand da ist.' }; return r; }
    if (t === 'saetze_set') { window.__set.push(m); if (window.__konflikt) throw { code: 'konflikt', message: 'Inzwischen hat jemand anderes diese Einstellung geändert. Bitte neu öffnen.' }; return { id: 5 }; }
    if (t === 'saetze_zurueck') { window.__set.push(m); window.__weg = true; return { text: 'Der alte Stand gilt wieder' }; }
    if (t === 'regeln_get') return { regeln: window.__weg ? [] : [{ id: 7, t: 1766120000, wer: 'Alex', modul: 'fh', text: 'Bad: Bei offenem Fenster heizt es weiter. Es kommt nur ein Hinweis.', bisher: 'Bad: Bei offenem Fenster pausiert die Heizung nach 5 Min.' }] };
    if (t === 'profil_set') { window.__prof.push(m.daten); const d = m.daten; if (d.profil === 'urlaub' && d.bis < d.von) throw { message: 'Das Ende muss nach dem Beginn liegen und darf nicht vorbei sein.' }; if ('profil' in d) { P.aktiv = d.profil; P.bis = d.tage ? Date.now() / 1000 + d.tage * 86400 : null; } if (d.auto) P.auto = { ...P.auto, ...d.auto }; return { ...P }; }
    if (t === 'protokoll_immer') return { bisher: 'Der Heizstab nutzt Sonnenstrom', neu: 'Der Heizstab nutzt keinen Sonnenstrom mehr', modul: 'ww' };
    if (m.type === 'history/history_during_period') { const o = {}; m.entity_ids.forEach((e) => { o[e] = Array.from({ length: 48 }, (_, i) => ({ lu: 1766100000 + i * 1800, s: String(/vorlauf/.test(e) ? (i % 2 ? 60 : 30) : 50 + Math.sin(i / 8) * 4) })); }); return o; }
    return vor(m); };
  const st = { ...h.states }, f = (id, v, u, n) => { st[id] = { entity_id: id, state: String(v), attributes: { unit_of_measurement: u, friendly_name: n }, last_changed: '2026-12-19T08:40:00Z', last_updated: '2026-12-19T08:40:00Z' }; };
  f('sensor.oben', 54.5, '°C', 'Speicher oben'); f('sensor.mitte', 46, '°C', 'Speicher Mitte'); f('sensor.vorlauf', 38, '°C', 'Vorlauf Heizung'); f('sensor.kueche', 21, '°C', 'Küche Temperatur');
  st['calendar.fam'] = { entity_id: 'calendar.fam', state: 'off', attributes: { friendly_name: 'Familie' } };
  el._hass = { ...h, callWS: ws, states: st, user: { ...h.user, is_admin: admin } };
  return window.__zeilen().then((z) => { P.zeilen = JSON.parse(z); el._n2PfAbo(); const D = swNext2.daten; window.__profilNeu = () => D.setze('profil', D.abos.get('profil'), { ...P }, 1); window.__profilNeu(); el._render(); });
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

    def neu(g="imac", modul="ww", admin=True):
        ctx, pg, fehler = U.neue_seite(browser, g)
        M.einrichten(pg)
        if modul == "mu":
            import test_next2_muell as MU
            pg.evaluate(MU.MOCK, MU.ADDON)
        pg.expose_function("__satz", lambda m, w: json.dumps(L.sicht(m, lesen(m), json.loads(w))))
        pg.expose_function("__zeilen", lambda: json.dumps({p: P.zeilen(p, 16) for p in P.PROFILE}))
        U.zeige(pg, modul)
        pg.evaluate(SETZEN, [admin])
        pg.wait_for_timeout(200)
        offen.append((ctx, fehler))
        return pg
    yield neu
    for ctx, fehler in offen:
        assert not fehler, fehler
        ctx.close()


def auf(pg):
    pg.evaluate("() => { const r = el.shadowRoot, i = r.querySelector('sw-energie, sw-geraete'); ((i && i.shadowRoot) || r).querySelector('sw-modulseite').shadowRoot.querySelector('.ek').click(); }")
    b = pg.locator("sw-blatt.n2sab")
    expect(b).to_have_attribute("offen", "")
    return b


def test_blatt_warmwasser(seite):
    pg = seite()
    b = auf(pg)
    assert b.evaluate("(x) => x.titel") == "Warmwasser einstellen"
    assert b.locator(".n2sav button").all_inner_texts()[1].startswith("Ausgewogen")
    assert b.locator("[data-act=n2sas]").is_disabled() and "Zuletzt geändert".upper() in b.locator("h4").last.inner_text().upper()
    b.locator(".n2sau", has_text="42 °C").click()
    b.locator(".n2sae.z button[aria-label=mehr]").click()
    expect(b.locator(".n2sau.neu")).to_have_text("43 °C")
    b.locator(".n2sae.z button[aria-label=mehr]").click()      # bleibt offen zum Weitertippen
    expect(b.locator(".n2sau.neu")).to_have_text("44 °C")
    b.locator("[data-act=n2sas]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__set") == [{"type": "fenster_heizung/saetze_set", "modul": "ww", "werte": {"heat.low": 44}, "basis": {"heat.low": 42}}]
    assert pg.evaluate("() => el.shadowRoot.querySelector('sw-blatt.n2sab').offen") is False
    pg.evaluate("() => el.shadowRoot.querySelector('sw-rueckmeldung').shadowRoot.querySelector('button').click()")
    pg.wait_for_timeout(200)
    assert pg.evaluate("() => window.__set[1]") == {"type": "fenster_heizung/saetze_zurueck", "nr": 5}


def test_vorlage_verwerfen_und_zeitfeld(seite):
    pg = seite()
    b = auf(pg)
    b.locator(".n2sav button", has_text="Sparen").click()
    expect(b.locator(".n2sav .on")).to_contain_text("Sparen")
    expect(b.locator(".n2sak .a")).to_have_count(2)            # Kurve und Legende „bisher“
    b.locator("[data-act=n2sav0]").click()
    expect(b.locator(".n2sau.neu")).to_have_count(0)
    b.locator(".n2sau", has_text="21:30").first.click()
    b.locator("input[type=time]").fill("22:00")
    b.locator("input[type=time]").dispatch_event("change")
    expect(b.locator(".n2sau.neu")).to_have_text("22:00")
    b.locator("input[type=time]").fill("04:00")
    b.locator("input[type=time]").dispatch_event("change")
    expect(b.locator(".n2peh.rot")).to_contain_text("Das Ende muss nach dem Beginn liegen")
    assert b.locator("[data-act=n2sas]").is_disabled()


def test_preissperre_anheben_im_blatt(seite, monkeypatch):
    monkeypatch.setitem(STAND, "ev", {**STAND["ev"], "priceOn": True, "priceMax": 29, "priceLock": True, "priceLockMax": 29})
    pg = seite("iphone", "ev")
    b = auf(pg)
    expect(b.locator(".n2peh.warn")).to_have_count(0)
    b.locator(".n2sau", has_text="29 ct").first.click()
    b.locator("input[type=number]").fill("33")
    b.locator("input[type=number]").dispatch_event("change")
    k = b.locator(".n2peh.warn button")
    expect(k).to_have_text("Sperre auf 33 ct anheben")
    assert k.bounding_box()["height"] >= 44
    k.click()
    expect(b.locator(".n2peh.warn")).to_have_count(0)
    b.locator("[data-act=n2sas]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__set[0].werte") == {"priceMax": 33, "priceLockMax": 33}


def test_konflikt_bleibt_im_blatt(seite):
    pg = seite()
    b = auf(pg)
    pg.evaluate("() => { window.__konflikt = true; }")
    b.locator(".n2sav button", has_text="Komfort").click()
    b.locator("[data-act=n2sas]:not([disabled])").click()
    expect(b.locator(".n2peh.rot")).to_contain_text("jemand anderes")


def test_heizung_mit_raeumen(seite):
    """Modul 1 zeigt die Sätze seit 2027.1.1n6 in seinem Einstellungen-Blatt unter „Heizplan“."""
    pg = seite(modul="fh")
    pg.evaluate("() => el._fhxAuf('plan')")
    pg.wait_for_timeout(400)
    b = pg.locator("#modal")
    b.locator(".n2sav button", has_text="Sparen").click()
    expect(b.locator(".fhxc1", has_text="Flur")).to_contain_text("2 °C kühler")
    b.locator(".fhxc1", has_text="Flur").click()
    expect(b.locator(".fhxc1", has_text="Flur")).to_have_attribute("aria-checked", "false")
    expect(b.locator(".fhxf")).to_contain_text("noch nicht gespeichert")
    assert "auch wenn niemand da ist" not in b.inner_text(), "Abwesend-Temperatur steht unter „Anwesenheit“"


def test_fuehler_waehlen(seite):
    pg = seite()
    b = auf(pg)
    b.locator(".n2sau").last.click()
    k = b.locator(".n2sakf")
    expect(k).to_have_count(3)
    assert "Speicher oben" in k.nth(0).inner_text() and "on" in k.nth(0).get_attribute("class")
    expect(k.nth(0)).to_contain_text("Verlauf wie ein Speicher")
    b.locator("[data-act=n2safa]").click()
    b.locator("[data-saq]").fill("vorlauf")
    expect(b.locator(".n2sar")).to_have_count(1)
    b.locator("[data-saq]").fill("mitte")
    b.locator(".n2sar").click()
    expect(b.locator(".n2sau.neu")).to_have_text("Speicher Mitte")


def test_alle_felder_oeffnet_das_bisherige_blatt(seite):
    pg = seite()
    auf(pg).locator("[data-act=n2saa]").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => el._modal && el._modal.type") == "wwset"


@pytest.mark.parametrize("g", ["imac", "iphone"])
@pytest.mark.parametrize("modul", ["ww", "ev", "wx", "en", "gs", "sf", "dt", "sp", "mu", "ef"])
def test_jedes_modul_auf_jedem_geraet(seite, g, modul):
    pg = seite(g, modul)
    b = auf(pg)
    assert b.locator(".n2sat p").count() == len(L.SAETZE[modul](lesen(modul)))
    r = b.evaluate("(x) => { const i = x.shadowRoot.querySelector('.i'); return [i.scrollWidth - i.clientWidth, document.scrollingElement.scrollWidth - innerWidth]; }")
    assert r[0] <= 0 and r[1] <= 0, r
    f = b.locator("[data-act=n2sas]").bounding_box()
    assert f["height"] >= 44 and f["y"] + f["height"] <= pg.viewport_size["height"]


def test_immer_so(seite):
    import test_next2_protokoll as N7
    pg = seite(modul="st")
    e = {**N7.daten()[2], "geht": False, "haelt": True, "weg": {"t": N7._t(9, 43), "wer": "Alex", "text": "Heizstab aus"}}
    pg.evaluate("(e) => { el._n2PeAbo(); const D = swNext2.daten; D.setze('protokoll', D.abos.get('protokoll'), { heute: [e] }, 1); el._n2PeAct('n2pew', String(e.id)); }", e)
    b = pg.locator("sw-blatt.n2peb:not(.n2sab)")
    b.locator("[data-act=n2peia]").click()
    assert b.evaluate("(x) => x.titel") == "Immer so?" and "keinen Sonnenstrom mehr" in b.inner_text() and "Der Heizstab nutzt Sonnenstrom" in b.inner_text()
    b.locator("[data-act=n2peis]").click()
    pg.wait_for_timeout(300)
    assert "Gemerkt" in pg.evaluate("() => el.shadowRoot.querySelector('sw-rueckmeldung').shadowRoot.textContent")


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_haus_profile(seite, g):
    pg = seite(g, "st")
    pg.evaluate("() => el._act('n2pfgo', document.createElement('button'))")
    k = pg.locator(".n2pfk button")
    expect(k).to_have_count(4)
    k.nth(1).click()
    assert "jeder Raum 1 °C kühler" in pg.locator(".n2pfq").first.inner_text().replace("\u00a0", " ")
    pg.locator("[data-act=n2pft][data-k='3']").click()
    pg.locator("[data-act=n2pfs]", has_text="einschalten").click()
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => window.__prof") == [{"profil": "sparen", "tage": 3}]
    expect(k.nth(1)).to_contain_text("aktiv")
    assert pg.evaluate("() => document.scrollingElement.scrollWidth <= innerWidth")
    pg.evaluate("() => { window.__profilNeu(); el._stOpen = false; el._render(); }")
    assert "Profil „Sparen“ bis" in pg.locator(".n2pfc").inner_text()


def test_profil_urlaub_falsches_ende(seite):
    pg = seite(modul="st")
    pg.evaluate("() => el._act('n2pfgo', document.createElement('button'))")
    pg.locator(".n2pfk button", has_text="Urlaub").click()
    pg.locator("[data-n2pf=von]").fill("2027-01-05")
    pg.locator("[data-n2pf=bis]").fill("2027-01-02")
    pg.locator("[data-act=n2pfs]").click()
    expect(pg.locator(".n2peh.rot")).to_contain_text("Das Ende muss nach dem Beginn liegen")
    assert pg.locator("[data-n2pf=von]").input_value() == "2027-01-05"


def test_regeln(seite):
    pg = seite(modul="st")
    pg.evaluate("() => { el._stOpen = true; el._stA = 'rg'; el._render(); }")
    z = pg.locator("[data-act=n2pfr]")
    expect(z).to_have_count(1)
    z.click()
    expect(pg.locator(".n2leer")).to_contain_text("Noch keine Regeln")
