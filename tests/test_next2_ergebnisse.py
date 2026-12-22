"""next2 N11 – Meldestelle, Bericht und Ziele: Regeln ohne Home Assistant und Oberfläche. Das echte Home Assistant prüft tests/ha/test_ergebnisse_echt.py."""
from __future__ import annotations

import importlib.util
import json
import pathlib
import sys
from datetime import date, datetime, timedelta

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests" / "ui"))


def _lade(n):
    s = importlib.util.spec_from_file_location("fh_" + n, ROOT / "custom_components" / "fenster_heizung" / "kern" / f"{n}.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


M_, E = _lade("meldung_logic"), _lade("ergebnis_logic")
A, B = "notify.mobile_app_alex", "notify.mobile_app_kim"


# ---------------------------------------------------------------- Meldestelle
def test_ruhezeit_bestehende_werden_gefragt():
    assert M_.sauber(None)["ruhe"] == {"an": False, "von": "22:00", "bis": "06:30"} and not M_.sauber(None)["gefragt"]
    assert M_.sauber(None, neu=True)["ruhe"]["an"] and M_.sauber(None, neu=True)["gefragt"]
    c = M_.sauber({"ruhe": {"an": True, "von": "25:00"}, "gleich": 7, "wer": {"quatsch": {A: True}, "auto": {A: False, "böse": True}}})
    assert c["ruhe"]["von"] == "22:00" and c["gleich"] == 10 and c["wer"] == {"auto": {A: False}}


@pytest.mark.parametrize(("h", "m", "ja"), [(21, 59, False), (22, 0, True), (3, 0, True), (6, 29, True), (6, 30, False), (12, 0, False)])
def test_ruhig_ueber_mitternacht(h, m, ja):
    c = M_.sauber({"ruhe": {"an": True}})
    assert M_.ruhig(c, datetime(2027, 1, 5, h, m)) is ja


def test_empfaenger_ausnahmen_und_alarm_nie_leer():
    c = M_.sauber({"wer": {"auto": {A: False, B: True}, "alarm": {A: False}}})
    assert M_.empfaenger(c, "auto", [A]) == [B] and M_.empfaenger(c, "tarif", [A]) == [A]
    assert M_.empfaenger(c, "alarm", [A, B]) == [B] and M_.empfaenger(c, "alarm", [A]) == [A]   # der letzte Empfänger bleibt


def test_keine_meldung_doppelt():
    c, v = M_.sauber(None), []
    e = {"t": 1000, "art": "fenster", "titel": "Bad", "text": "Fenster offen", "an": [A], "st": "gesendet", "th": ["fenster:Bad"]}
    M_.notiere(v, dict(e))
    M_.notiere(v, {**e, "t": 1003, "an": [B]})
    assert len(v) == 1 and v[0]["an"] == [A, B]
    assert M_.doppelt(v, c, A, "Bad", "Fenster offen", [], 1500) and not M_.doppelt(v, c, A, "Bad", "Fenster offen", [], 1700)
    assert M_.doppelt(v, c, B, "Sturm: Fenster offen", "Bad", ["fenster:Bad"], 2700) and not M_.doppelt(v, c, B, "Sturm", "x", ["fenster:Bad", "fenster:Flur"], 2700)
    assert not M_.doppelt(v, M_.sauber({"gleich": 0}), A, "Bad", "Fenster offen", [], 1100)


def test_nach_der_ruhezeit_gebuendelt():
    w = [{"t": i, "svc": A, "data": {"title": f"T{i}", "message": f"M{i}\nzweite Zeile"}} for i in range(4)]
    w += [{"t": 9, "svc": A, "data": {"title": "Knopf", "message": "x", "data": {"actions": [{}]}}}, {"t": 10, "svc": A, "bis": 50, "data": {"title": "alt", "message": "x"}}]
    einzeln, rest = M_.buendeln(w, 100)
    assert [x["data"]["title"] for x in einzeln] == ["Knopf"] and len(rest) == 4
    t, m = M_.sammeltext(rest)
    assert t == "4 Meldungen aus der Ruhezeit" and "zweite" not in m and "alt" not in m
    assert M_.buendeln(w[:2], 100) == (w[:2], [])
    assert M_.name("notify.mobile_app_iphone_von_alex") == "iPhone von alex"


# ---------------------------------------------------------------- Bericht
def _tage(von: date, n: int, use=10.0, sonne=4.0, eur=2.0, note=1.8):
    return {(von + timedelta(days=i)).isoformat(): {"use": use, "sonne": sonne, "net": use - sonne, "gen": 6, "imp": use - sonne, "exp": 1, "eur": eur, "note": note} for i in range(n)}


def test_monat_und_vergleich():
    W = {**_tage(date(2025, 11, 1), 30, eur=4.0, sonne=3), **_tage(date(2026, 10, 1), 31, eur=3.0), **_tage(date(2026, 11, 1), 30)}
    b = E.bericht(W, "2026-11", date(2026, 12, 2), True)
    assert b["v"]["art"] == "jahr" and b["satz"] == "60 € weniger als im November 2025, weil mehr Strom von der Sonne kam." and b["s"]["sonne"] == 40 and b["s"]["kosten"] == 60
    o = E.bericht(W, "2026-11", date(2026, 12, 2), False)
    assert o["v"]["art"] == "monat" and "als im Oktober" in o["satz"] and len(o["jahr"]) == 12 and o["jahr"][-1]["ym"] == "2026-11"
    k = E.bericht(_tage(date(2026, 11, 20), 11), "2026-11", date(2026, 12, 2), True)
    assert k["v"] is None and k["luecke"] == 19 and "von der Sonne" in k["satz"]
    assert "noch keine" in E.bericht({}, "2026-11", date(2026, 12, 2), True)["satz"]


def test_laufender_monat_vergleicht_gleiche_tage():
    W = {**_tage(date(2026, 11, 1), 30, eur=4.0), **_tage(date(2026, 12, 1), 11, eur=2.0)}
    b = E.bericht(W, "2026-12", date(2026, 12, 12), False)
    assert b["laeuft"] and b["v"]["tage"] == 11 and b["satz"].startswith("Bisher 22 € weniger als in den gleichen Tagen im November")


def test_akku_zaehlt_nur_so_weit_als_sonne_wie_er_mit_sonne_geladen_wurde():
    t = E.tag_aus({"pv": 2, "bat": 4, "net": 4, "exp": 0, "chg": 5, "gen": 6, "imp": 5, "pvb": 2.5, "pvx": 0, "nb": 2.5})
    assert t["use"] == 10 and t["sonne"] == 4


# ---------------------------------------------------------------- Ziele
def test_ziele_sauber_und_vorschlag():
    assert E.ziel_sauber({"art": "sonne", "wert": 200, "ym": "2026-12"}) is None and E.ziel_sauber({"art": "x", "wert": 2, "ym": "2026-12"}) is None and E.ziel_sauber({"art": "note", "wert": "2", "ym": "2026-13"}) is None
    z = E.ziele_sauber([{"art": "sonne", "wert": 30, "ym": "2026-12"}, {"art": "sonne", "wert": 35, "ym": "2026-12"}])
    assert z == [{"art": "sonne", "ym": "2026-12", "wert": 35.0}]
    W = _tage(date(2026, 1, 1), 31, sonne=4.4)
    assert E.vorschlag(W, "sonne", "2027-01") == {"wert": 46, "basis": 44.0, "woher": "Januar 2026"} and E.vorschlag({}, "sonne", "2027-01") is None
    assert E.vorschlag(_tage(date(2026, 11, 1), 30), "kosten", "2027-01")["woher"] == "letzte Monate"


def test_ziel_stand_mit_hochrechnung():
    W = _tage(date(2026, 12, 1), 19)
    h = date(2026, 12, 19)
    k = E.stand(W, {"art": "kosten", "wert": 65, "ym": "2026-12"}, h)
    assert k["lage"] == "gut" and k["text"] == "noch 12 Tage, Hochrechnung 62 €"
    s = E.stand(W, {"art": "sonne", "wert": 45, "ym": "2026-12"}, h)
    assert s["ist"] == 40 and s["lage"] == "schlecht"
    assert E.stand(W, {"art": "note", "wert": 2, "ym": "2026-11"}, h)["lage"] == "leer" and E.stand(W, {"art": "note", "wert": 2, "ym": "2027-01"}, h)["text"] == "beginnt am 1. Januar"
    assert E.stand(_tage(date(2026, 11, 1), 30), {"art": "note", "wert": 2, "ym": "2026-11"}, h)["lage"] == "geschafft"


# ---------------------------------------------------------------- Oberfläche
HEUTE = date(2026, 12, 19)


def _haus() -> dict:
    """800 Tage mit Jahreszeiten: im Sommer viel Sonne, im Winter wenig, dieses Jahr etwas besser als das letzte."""
    out = {}
    for i in range(1, 760):
        d = HEUTE - timedelta(days=i)
        s = {12: .22, 1: .24, 2: .34, 3: .5, 4: .66, 5: .76, 6: .82, 7: .8, 8: .74, 9: .6, 10: .44, 11: .28}[d.month] + (.05 if d.year == 2026 else 0) + (d.day % 5 - 2) * .02
        use = 11.5 if d.month in (11, 12, 1, 2) else 9.0
        out[d.isoformat()] = {"use": use, "sonne": use * s, "net": use * (1 - s), "gen": use * s * 1.4, "imp": 0, "exp": 0, "eur": use * (1 - s) * .32 - use * s * .03, "note": 1.7 + (d.day % 4) * .1 if d >= date(2026, 11, 1) else None, "spar": .42 if d >= date(2026, 12, 6) else None}
    return out


def stand(ym="2026-12", sponsor=True, **k):
    W = _haus()
    z = [{"art": "sonne", "wert": 28, "ym": "2026-12"}, {"art": "kosten", "wert": 82, "ym": "2026-12"}, {"art": "note", "wert": 2, "ym": "2026-12"}]
    mit = sorted({d[:7] for d in W})
    return {"b": E.bericht(W, ym, HEUTE, sponsor), "monate": [{"ym": m, "name": E.mname(m, True)} for m in reversed(mit)], "heiz": {"eur": 61.4, "top": "Wohnen"}, "sponsor": sponsor, "ziele": [E.stand(W, x, HEUTE) for x in z] if sponsor else [],
            "tipps": [{"id": "dev:Spülmaschine", "art": "dev", "text": "Spülmaschine lief 4× abends oder nachts aus dem Netz. Mittags mit Sonne starten spart ca. 0,72 €.", "eur": .72, "modul": "gs", "s": "washer"}] if sponsor else [],
            "arten": {a: {x: v[x] for x in ("name", "einheit", "hoch", "von", "bis")} for a, v in E.ZIEL_ARTEN.items()}, "vorschlag": {a: {m: E.vorschlag(W, a, m) for m in ("2026-12", "2027-01")} for a in E.ZIEL_ARTEN},
            "jetzt": "2026-12", "naechster": "2027-01", "namen": {"2026-12": "Dezember", "2027-01": "Januar"}, **k}


def meldungen(**k):
    t = datetime.fromisoformat("2026-12-19T09:30:00+01:00").timestamp()
    v = [{"t": t, "art": "geraet", "titel": "Waschmaschine fertig", "text": "0,82 kWh, 71 % eigener Strom", "an": ["iPhone von Alex", "iPhone von Kim"], "st": "gesendet"},
         {"t": t - 9000, "art": "auto", "titel": "Ladeziel erreicht", "text": "ID.4 ist fertig geladen.", "an": ["iPhone von Alex"], "st": "nachgeholt"},
         {"t": t - 60000, "art": "wetter", "titel": "Amtliche Warnung: Windböen", "text": "Stufe 2 bis 22 Uhr. Quelle: Deutscher Wetterdienst.", "an": ["iPhone von Alex", "iPhone von Kim"], "st": "gesendet"}]
    return {"bereit": True, "ruhe": {"an": True, "von": "22:00", "bis": "06:30"}, "jetzt": False, "frage": False, "warten": 0, "verlauf": v, "arten": {a: [x[0], x[1]] for a, x in M_.ARTEN.items()}, **k}


TAFEL = {"cfg": M_.sauber({"ruhe": {"an": True}, "gefragt": True, "wer": {"tarif": {B: True}}}), "dienste": [{"id": A, "name": "iPhone von Alex", "da": True}, {"id": B, "name": "iPhone von Kim", "da": True}],
         "zeilen": [{"id": a, "name": x[0], "s": x[1], "sofort": x[2], "modul": [A] if a in ("alarm", "wetter", "auto", "geraet", "muell") else [], "an": []} for a, x in M_.ARTEN.items()]}
MOCK = """([B, M, T]) => { window.__be = []; el._be = null; el._meS = null; el._meD = M; const mk = window.__mkHass; window.__mkHass = (s) => { const h = mk(s), alt = h.callWS;
  h.callWS = async (m) => { const t = m.type.replace('fenster_heizung/', ''); if (!/^(ergebnisse|meldungen)_/.test(t)) return alt(m); window.__be.push(m);
    return t === 'meldungen_get' && m.tafel ? T : t.startsWith('meldungen') ? M : B; }; return h; }; el.hass = window.__mkHass(window.__states); el._meD = M; el._render(); }"""
ARG = [stand(), meldungen(), TAFEL]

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

    def neu(g="imac", wo="be", be=None, me=None):
        ctx, pg, fehler = U.neue_seite(browser, g)
        pg.route("**/fenster_heizung_static/img/**", lambda r: r.fulfill(path=str(f)) if (f := FE / r.request.url.split("fenster_heizung_static/")[1].split("?")[0]).exists() else r.fulfill(status=404, body=""))
        MH.einrichten(pg)
        pg.evaluate(MOCK, [be or stand(), me or meldungen(), TAFEL])
        pg.evaluate("(w) => { el._mdActiveSet(w); el._render(); }", wo)
        pg.wait_for_timeout(400)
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


def _wahl(pg, s, v):
    pg.evaluate("([s, v]) => { const e = el.shadowRoot.querySelector(s); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }", [s, v])
    pg.wait_for_timeout(200)


@pytest.mark.parametrize("g", ["imac", "iphone"])
def test_bericht(seite, g):
    pg = seite(g)
    t = " ".join(_t(pg, "#main sw-modulseite"))
    assert "weniger als in den gleichen Tagen im Dezember 2025" in t and "Heizkosten" in t and "Nicht mehr zeigen" in t
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main sw-diagramm').reihen[0].werte.length") == 12
    assert pg.evaluate("() => el.shadowRoot.querySelector('#main').scrollWidth <= innerWidth")
    _wahl(pg, '[data-be="ym"]', "2026-11")
    assert pg.evaluate("() => window.__be.at(-1).ym") == "2026-11"
    _klick(pg, '#main [data-act="n2betip"]')
    m = pg.evaluate("() => window.__be.at(-1)")
    assert m["act"] == "tipp_aus" and m["id_"] == "dev:Spülmaschine"


def test_ziele_anlegen_und_loeschen(seite):
    pg = seite()
    _klick(pg, '#main [data-act="n2betab"][data-k="z"]')
    z = _t(pg, "#main .bez")
    assert len(z) == 3 and "Hochrechnung" in z[0]
    _wahl(pg, '[data-be="art"]', "autarkie")
    _wahl(pg, '[data-be="wert"]', "50")
    _klick(pg, '#main [data-act="n2bezn"]')
    m = pg.evaluate("() => window.__be.filter((x) => x.type.endsWith('_act')).at(-1)")
    assert m["daten"] == {"art": "autarkie", "ym": "2026-12", "wert": 50}
    _klick(pg, '#main [data-act="n2bezw"]')
    assert pg.evaluate("() => window.__be.filter((x) => x.type.endsWith('_act')).at(-1).act") == "ziel_weg"


def test_ohne_sponsor_bericht_ja_ziele_nein(seite):
    pg = seite(be=stand(sponsor=False))
    assert "Vorjahr gibt es für Sponsoren" in " ".join(_t(pg, "#main .raside")) and not _t(pg, '#main [data-act="n2bepdf"]')
    _klick(pg, '#main [data-act="n2betab"][data-k="z"]')
    assert "Ziele gibt es für Sponsoren" in " ".join(_t(pg, "#main sw-modulseite"))


def test_mitteilungen_verlauf_und_einstellen(seite):
    pg = seite()
    _klick(pg, '#main [data-act="n2betab"][data-k="m"]')
    t = " ".join(_t(pg, "#main sw-modulseite"))
    assert "Heute" in t and "Gestern" in t and "nach der Ruhezeit gesendet" in t
    _klick(pg, '#main [data-act="n2mego"]')
    assert len(_t(pg, "#main .metafel tbody tr")) == len(M_.ARTEN)
    _klick(pg, f'#main [data-act="n2mew"][data-k="alarm|{A}"]')
    assert "mindestens ein Gerät" in " ".join(_t(pg, "#main [role=alert]"))
    _klick(pg, f'#main [data-act="n2mew"][data-k="muell|{B}"]')
    _wahl(pg, '[data-me="von"]', "21:30")
    _klick(pg, '#main [data-act="n2mesp"]')
    d = pg.evaluate("() => window.__be.filter((x) => x.type.endsWith('meldungen_act')).at(-1).daten")
    assert d["ruhe"]["von"] == "21:30" and d["wer"]["muell"] == {B: True} and d["wer"].get("alarm", {}).get(A) is True


def test_heute_fragt_einmal_und_zeigt_ziele(seite):
    pg = seite(wo="st", me=meldungen(frage=True))
    assert "Nachts Ruhe vor Meldungen?" in " ".join(_t(pg, '#main [data-n2k="wartet"]')) and len(_t(pg, '#main [data-n2k="ziele"] .bez')) == 3
    _klick(pg, '#main [data-act="n2meja"]')
    m = pg.evaluate("() => window.__be.filter((x) => x.type.endsWith('meldungen_act')).at(-1)")
    assert m["act"] == "ruhe" and m["an"] is True


def test_tipp_steht_auf_der_modulseite(seite):
    pg = seite(wo="gs")
    assert "Spülmaschine lief" in " ".join(_t(pg, "#main .betipp"))


def test_tablet(seite):
    pg = seite("fire")
    pg.evaluate("() => { el._tmOn = () => true; el._tmView = 'be'; el._render(); }")
    pg.wait_for_timeout(300)
    assert len(_t(pg, ".tm2be .k > div")) == 4
