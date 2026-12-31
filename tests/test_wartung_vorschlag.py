"""Modul 15, Schritt W5 und W6: Vorschläge, Kalender, Sensor, Dienst, „Gehört zu“, Erfolg und ein simuliertes Jahr.

Ausführen: python3 -m pytest tests/test_wartung_vorschlag.py
"""
from __future__ import annotations

import pathlib
import random
import sys
import types
from datetime import date, datetime, timedelta

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_sicherheit as SI  # noqa: E402
import test_wartung_erinnern as X  # noqa: E402
import test_wartung_quellen as QT  # noqa: E402

W, run, T = X.W, X.run, X.T
V, Q = W.V, W.Q
D = date.fromisoformat
teardown_function = QT.teardown_function


def _vor(tag, tasks=(), wetter=None, vor=None, **lage):
    v = vor if vor is not None else V.clean(None)
    if wetter:
        V.merken(v, wetter, D(tag))
    return [x["k"] for x in V.vorschlaege(list(tasks), v, D(tag), lage)], v


# ---------------------------------------------------------------- Rechnen
def test_wetter_aus_der_vorhersage():
    rows = [{"temp": 5 - i * 0.1} for i in range(72)]
    w = V.wetter(rows)
    assert round(w["min"], 1) == 0.3 and round(w["mittel"], 2) == 1.45      # Tiefstwert nur aus den nächsten 48 Stunden
    assert V.wetter(None) == {} and V.wetter([{"temp": None}] * 80) == {} and "mittel" not in V.wetter(rows[:24])


def test_frost_nur_im_herbst_und_bleibt_stehen():
    k, v = _vor("2027-10-20", wetter={"min": -1})
    assert k == ["frost"]
    V.merken(v, {"min": 6}, D("2027-10-25"))
    assert _vor("2027-10-25", vor=v)[0] == ["frost"]                         # die Vorhersage hat sich geändert, der Vorschlag bleibt
    V.merken(v, {"min": 6}, D("2027-11-10"))
    assert _vor("2027-11-10", vor=v)[0] == []
    assert _vor("2027-02-10", wetter={"min": -9})[0] == []                   # mitten im Winter hilft der Hinweis nicht mehr
    assert _vor("2027-10-20", [{"id": "a", "name": "Außenwasser abstellen"}], {"min": -1})[0] == []


def test_reifen_nur_mit_auto():
    w = {"min": 3, "mittel": 5}
    assert _vor("2027-11-02", wetter=w)[0] == [] and _vor("2027-11-02", wetter=w, auto=True)[0] == ["winterreifen"]
    assert _vor("2027-04-02", wetter={"min": 4, "mittel": 11}, auto=True)[0] == ["sommerreifen"]
    x = V.vorschlaege([], _vor("2027-11-02", wetter=w)[1], D("2027-11-02"), {"auto": True, "autos": [{"id": "a", "name": "ID.4", "km": 41200}]})
    assert x[0]["s"].endswith("Stand 41.200 km") and x[0]["task"]["mon"] == 11 and [y["k"] for y in x] == ["winterreifen", "insp:a"]


def test_dieses_jahr_nicht_und_nicht_mehr():
    k, v = _vor("2027-10-20", wetter={"min": -1})
    assert V.abhaken(v, "frost", "jahr", D("2027-10-20")) and _vor("2027-10-21", wetter={"min": -2}, vor=v)[0] == []
    assert V.clean(v) == v
    assert _vor("2028-10-21", wetter={"min": -2}, vor=v)[0] == ["frost"]      # nächster Winter: wieder da
    V.abhaken(v, "frost", "nie", D("2028-10-21"))
    assert _vor("2035-10-21", wetter={"min": -2}, vor=v)[0] == [] and not V.abhaken(v, "frost", "quatsch", D("2028-01-01"))


def test_anlass_sturm_und_legionellen():
    v = V.clean({"sturm": {"d": "2027-01-10", "art": "storm"}})
    lg = {"ok": False, "ts": 1799999999.5}
    assert _vor("2027-01-12", vor=v, legio=lg)[0] == ["sturm:2027-01-10", "leg:1799999999"]
    V.abhaken(v, "sturm:2027-01-10", "fertig", D("2027-01-12"))
    V.abhaken(v, "leg:1799999999", "fertig", D("2027-01-12"))
    assert _vor("2027-01-12", vor=v, legio=lg)[0] == []
    v["sturm"] = {"d": "2027-01-14", "art": "hail"}
    assert _vor("2027-01-14", vor=v, legio={"ok": False, "ts": 1800000999})[0] == ["sturm:2027-01-14", "leg:1800000999"]   # neuer Anlass, neuer Hinweis
    V.abhaken(v, "sturm:2027-01-14", "nie", D("2027-01-14"))
    v["sturm"] = {"d": "2027-03-01", "art": "storm"}
    assert _vor("2027-03-01", vor=v)[0] == []
    assert _vor("2027-01-12", legio={"ok": True, "ts": 5})[0] == [] and _vor("2027-01-12", legio=None)[0] == []


def test_geraete_und_doppelte():
    G = [{"id": "w", "name": "Waschmaschine", "typ": "wasch"}, {"id": "k", "name": "Kaffeemaschine", "typ": "kaffee"}, {"id": "t", "name": "Fernseher", "typ": "tv"}, {"id": "x", "name": "", "typ": "spuel"}]
    x = V.vorschlaege([], V.clean(None), D("2027-05-01"), {"geraete": G})
    assert [y["k"] for y in x] == ["geraet:w", "geraet:k"] and x[0]["task"]["zae"] == {"typ": "laeufe", "id": "w", "ziel": 50} and "zae" not in x[1]["task"]
    for y in x:
        t = W.clean_task(y["task"])
        assert t and t["name"] == y["task"]["name"] and t["note"]
    assert _vor("2027-05-01", [{"id": "a", "name": "Pflege", "zae": {"id": "w"}}, {"id": "b", "name": "Kaffeemaschine entkalken"}], geraete=G)[0] == []
    assert _vor("2027-05-01", [{"id": "a", "name": "Rauchmelder prüfen"}], quellen={"sf"})[0] == ["doppelt:a"]
    assert _vor("2027-05-01", [{"id": "a", "name": "Rauchmelder prüfen", "off": True}], quellen={"sf"})[0] == [] and _vor("2027-05-01", [{"id": "a", "name": "Rauchmelder prüfen"}])[0] == []
    assert _vor("2027-09-10", heizung=True)[0] == ["heizzeit"] and _vor("2027-08-10", heizung=True)[0] == []


# ---------------------------------------------------------------- Dienst
def _mitlage(tag, **antworten):
    X._am(tag)
    m = QT._m({})
    r = m.hass.data["fenster_heizung"]["kern"].register
    for k, v in antworten.items():
        r.anbieten(k.replace("__", "."), "t", lambda *_a, v=v: v)
    return m


def test_vorschlag_wird_termin():
    m = _mitlage("2027-10-20", wetter__vorhersage=[{"temp": -2.0}] * 72)
    run(m.mel_takt())
    x = run(m.snapshot())["vor"]
    assert [y["k"] for y in x] == ["frost"]
    r = run(m.async_save_task({**x[0]["task"], "vor": "frost"}))
    t = r["tasks"][0]
    assert r["vor"] == [] and t["due"] == "2027-10-20" and t["st"] == "due" and "vor" not in t
    run(m.async_done(t["id"]))
    assert run(m.snapshot())["tasks"][0]["due"] == "2028-10-20"
    assert run(m.async_vorschlag("frost", "nie"))["err"] == "unknown"


def test_sturm_ueber_das_ereignis():
    m = _mitlage("2027-01-10")
    run(m._sturm(types.SimpleNamespace(data={"typ": "start", "art": "storm"})))
    assert run(m.snapshot())["vor"] == []
    run(m._sturm(types.SimpleNamespace(data={"typ": "ende", "art": "storm"})))
    assert run(m.snapshot())["vor"][0]["k"] == "sturm:2027-01-10" and "link" not in run(m.snapshot())["vor"][0]
    m.gar["hook"], m._max = "x" * 12, lambda: True
    assert run(m.snapshot())["vor"][0]["link"] == "hausakte://schadenfall/neu?ereignis=sturm"
    assert run(m.async_vorschlag("sturm:2027-01-10", "fertig"))["vor"] == []


def test_kalender_und_sensor():
    X._am("2027-01-12")
    m = QT._m({})
    for t in ({"name": "Filter", "last": "2026-07-12", "every": 6, "unit": "m", "area": "Keller"}, {"name": "Rinne", "art": "monat", "mon": 11, "mtag": 15, "every": 1, "unit": "y", "last": "2026-11-20"}, {"name": "Alt", "last": "2025-01-01", "every": 1, "unit": "y"}, {"name": "Pause", "last": "2025-01-01", "every": 1, "unit": "y", "off": True}):
        run(m.async_save_task(t))
    s = m.ha_stand()
    assert s == {"faellig": 2, "ueberfaellig": 1, "termine": ["Alt", "Filter"], "naechster": "Rinne", "naechster_am": "2027-11-15"}
    k = m.kalender(D("2027-01-01"), D("2028-12-31"))
    assert [(x["name"], x["d"]) for x in k] == [("Alt", "2027-01-12"), ("Filter", "2027-01-12"), ("Filter", "2027-07-12"), ("Rinne", "2027-11-15"), ("Alt", "2028-01-12"), ("Filter", "2028-01-12"), ("Filter", "2028-07-12"), ("Rinne", "2028-11-15")]
    assert k[0]["text"] == "überfällig" and k[1]["ort"] == "Keller" and [x["name"] for x in m.kalender(None, None)] == ["Alt", "Filter", "Rinne"]
    assert m.finde("filter") and m.finde(m.tasks[0]["id"]) == m.tasks[0]["id"] and m.finde("gibt es nicht") == ""
    run(m.async_save_task({"name": "Filter", "last": "2027-01-01"}))
    assert m.finde("Filter") == ""                                            # zwei gleiche Namen: lieber nichts abhaken


def test_puenktlich_zaehlt_fuer_den_erfolg():
    X._am("2027-01-12")
    m = QT._m({})
    a = run(m.async_save_task({"name": "Filter", "last": "2026-07-12", "every": 6, "unit": "m"}))["id"]
    b = run(m.async_save_task({"name": "Alt", "last": "2025-01-01", "every": 1, "unit": "y"}))["id"]
    run(m.async_done(a))
    run(m.async_done(a))                                                      # noch einmal tippen zählt nicht
    run(m.async_done(b))                                                      # überfällig zählt nicht
    assert m.puenkt == 1 and m._store.saved["puenkt"] == 1
    run(m.async_undo(a))
    run(m.async_undo(a))
    assert m.puenkt == 0
    n = QT._m({}, data={**m._store.saved, "puenkt": 7})
    assert n.puenkt == 7


def test_gehoert_zu_und_deep_link():
    X._am("2027-01-12")
    m = QT._m({})
    m.gar.update(hook="x" * 12, notify="notify.mobile_app_pixel_8", devs=[])
    m._max = lambda: True
    a = run(m.async_save_task({"name": "Entkalken", "last": "2026-07-12", "every": 6, "unit": "m", "dev": "Miele WWD 120"}))
    assert a["tasks"][0]["dev"] == "Miele WWD 120"
    run(m.async_done(a["id"]))
    d = m.hass.services.calls[-1][2]["data"]
    assert d["url"].startswith("hausakte://beleg/neu?ding=Miele%20WWD%20120") and d["clickAction"] == "deep-link://" + d["url"] and d["actions"][0]["uri"] == d["url"]
    m.hass.config_entries = types.SimpleNamespace(async_entries=lambda _d: [types.SimpleNamespace(data={"device_name": "Pixel 8", "os_name": "Android"}), types.SimpleNamespace(data={"device_name": "iPhone", "os_name": "iOS"})])
    assert m._android("notify.mobile_app_pixel_8") and not m._android("notify.mobile_app_iphone") and not m._android("notify.mobile_app_x")
    run(m._notify("a", "b", "hausakte://x"))
    assert m.hass.services.calls[-1][2]["data"]["actions"][0]["uri"] == "deep-link://hausakte://x"


# ---------------------------------------------------------------- Ein ganzes Jahr
def _jahr(seed, tage=400):
    """Haushalt mit eigenen Terminen, Meldern, Saugroboter und Waschmaschine. Mal wird sofort erledigt, mal verschoben, mal liegen gelassen, dazwischen Neustarts."""
    wuerfel, start = random.Random(seed), datetime(2027, 1, 1)
    QT._uhr("2027-01-01")
    s = QT._melder(bat=(60, 90), flur={"inst": "2017-09", "life": 10})
    laeufe, rest = [100], [150.0]
    x = {"t": None}

    def robo():
        h = T.NOW[0].date()
        x["t"] = QT._teil(max(0.0, rest[0]), x["t"], h.isoformat())
        if x["t"]["r"] <= 0:
            x["t"].setdefault("voll", h.isoformat())
        else:
            x["t"].pop("voll", None)
        return {"modul": "saugroboter", "name": "Saugroboter", "termine": [Q.teil_termin("vacuum.r", "Rocky", "filter", "Filter", x["t"], 1.0, h, True)], "fertig": fertig}

    async def fertig(_i, sicher):
        x["t"] = {**x["t"], "ab": T.NOW[0].date().isoformat()}
        rest[0] = 150.0
    quellen = {"sf": lambda: Q.melder(s, SI.NOW[0]), "rob": robo}

    def neu(data):
        m = QT._m(quellen, data=data)
        r = m.hass.data["fenster_heizung"]["kern"].register
        r.anbieten("geraete.zaehler", "g", lambda: [{"id": "wm", "name": "Waschmaschine", "laeufe": laeufe[0], "stunden": 0.0, "dauer": False}])
        r.anbieten("wetter.vorhersage", "w", lambda *_a: [{"temp": -3.0 if T.NOW[0].month in (11, 12, 1, 2) else 12.0}] * 72)
        return m
    m = neu(None)
    for t in ({"name": "Heizung", "last": "2026-03-01", "every": 1, "unit": "y", "pro": True, "lead": 42}, {"name": "Lüftungsfilter", "last": "2026-10-10", "every": 3, "unit": "m"}, {"name": "Rinne", "art": "monat", "mon": 11, "mtag": 15, "every": 1, "unit": "y"},
              {"name": "Entkalken", "art": "zaehler", "last": "2026-12-20", "zae": {"typ": "laeufe", "id": "wm", "ziel": 50}}, {"name": "Salz", "last": "2026-12-25", "every": 2, "unit": "w"}):
        assert run(m.async_save_task(t))["ok"]
    run(m.async_mel_set({"to": [X.H1]}))
    offen_seit, meldungen, erledigt = {}, [], 0
    for i in range(tage):
        tag = (start + timedelta(days=i)).date().isoformat()
        QT._uhr(tag)
        laeufe[0] += wuerfel.random() < 0.45
        rest[0] -= 1.0
        if wuerfel.random() < 0.03:                                           # Neustart von Home Assistant
            stand = m._store.saved
            alt = run(m.snapshot())["tasks"]
            m = neu(stand)
            gleich = run(m.snapshot())["tasks"]
            assert [(t["id"], t["st"], t["due"], len(t["hist"])) for t in gleich] == [(t["id"], t["st"], t["due"], len(t["hist"])) for t in alt]
        vorher = len(X._gesendet(m))
        run(m.mel_takt())
        run(m.mel_takt())
        neu_ = X._gesendet(m)[vorher:]
        assert len(neu_) <= 1                                                 # höchstens eine Meldung am Tag
        S = {t["id"]: t for t in run(m.snapshot())["tasks"]}
        for tid, t in S.items():
            if t["st"] in ("due", "over") and not (t.get("q") or {}).get("still"):
                offen_seit.setdefault(tid, tag)
        if neu_:
            meldungen.append(tag)
            d = neu_[0]
            assert "None" not in d["title"] + d["message"] and "Melder" not in d["title"] + d["message"]
            z = wuerfel.random()
            K = {a["action"].split("_")[1] for a in d["data"]["actions"] if a["action"].startswith("SWWA_")}
            if z < 0.6 and "OK" in K:
                X._knopf(m, "OK", d)
            elif z < 0.8 and "SP" in K:
                X._knopf(m, "SP", d)
            elif "AN" in K:
                X._knopf(m, "AN", d)
        for tid, seit in list(offen_seit.items()):
            t = QT._t(m, tid)
            if t is None or t["st"] not in ("due", "over"):
                del offen_seit[tid]
                erledigt += 1
            elif (D(tag) - D(seit)).days >= 40:                               # irgendwann macht es doch jemand, am Bildschirm
                run(m.async_done(tid, cost=10))
                del offen_seit[tid]
                erledigt += 1
        if i % 97 == 50:                                                      # Modul 11: jemand drückt den Testknopf
            run(s.async_mark_tested(""))
        for t in m.tasks:
            assert t["last"] <= tag and len(t["hist"]) <= W.MAX_HIST and [h["d"] for h in t["hist"]] == sorted(h["d"] for h in t["hist"])
        k = m.kalender(D(tag), D(tag) + timedelta(days=365))
        assert all(tag <= e["d"] for e in k)
    return m, meldungen, erledigt


def test_ein_jahr_im_haus():
    for seed in range(6):
        m, meldungen, erledigt = _jahr(seed)
        H = {t["name"]: len(t["hist"]) for t in m.tasks}
        assert H["Rinne"] == 1 and H["Heizung"] in (1, 2) and 3 <= H["Lüftungsfilter"] <= 5 and 2 <= H["Entkalken"] <= 4 and H["Salz"] >= 9, (seed, H)
        assert erledigt >= 10 and 25 <= len(meldungen) <= 200, (seed, erledigt, len(meldungen))
        assert m.puenkt > 5 and len(m.fremd["saugroboter:vacuum.r:filter"]["hist"]) >= 2
        n = X.W.WartungManager(T._Hass())
        n._store.data = m._store.saved
        run(n.async_start())
        assert n._store.data["tasks"] == n.tasks                               # Speicher und Einlesen passen genau zusammen
