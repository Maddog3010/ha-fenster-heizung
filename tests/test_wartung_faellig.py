"""Modul 15, Schritt W2: fester Monat, Zähler mit Schätzung, Anmeldung beim Fachbetrieb und Übernahme alter Termine.

Ausführen: python3 -m pytest tests/test_wartung_faellig.py
"""
from __future__ import annotations

import json
import pathlib
import sys
import types
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_wartung as T  # noqa: E402
import test_wartung_erinnern as X  # noqa: E402

W, F, run = T.W, T.W.F, T.run
D = date.fromisoformat


class _Kern:
    """Register mit festen Antworten, wie kern/faehigkeiten_logic.py sie liefert."""
    next_erlaubt = staticmethod(lambda: True)

    def __init__(self):
        self.w, self.register = {}, self

    def alle(self, _name):
        return []

    def anbieten(self, *a, **k):
        pass

    def frage(self, name, *args):
        v = self.w.get(name)
        v = v(*args) if callable(v) else v
        return types.SimpleNamespace(ok=v is not None, wert=v)


def _m(data=None, **antworten):
    h = T._Hass()
    k = _Kern()
    k.w.update({n.replace("__", "."): v for n, v in antworten.items()})
    h.data["fenster_heizung"] = {"kern": k}
    h.states = types.SimpleNamespace(get=lambda e: k.w.get(e))
    m = W.WartungManager(h)
    m._store.data = data
    run(m.async_start())
    return m, k.w


def _wasch(n, std=0.0):
    return [{"id": "wm", "name": "Waschmaschine", "laeufe": n, "stunden": std, "dauer": False}]


def _s(m, i=0):
    t = run(m.snapshot())["tasks"]
    return next(x for x in t if x["id"] == m.tasks[i]["id"])


def teardown_function(_f):
    X.teardown_function(_f)


# ---------------- fester Monat
def test_fester_monat_wandert_nicht():
    t = {"art": "monat", "mon": 10, "mtag": 15, "every": 1, "last": "2025-10-15"}
    for spaet in (20, 25, 18, 30, 22, 150):
        d = W.due_of(t)
        assert (d.month, d.day) == (10, 15)
        t["last"] = (d + timedelta(days=spaet)).isoformat()
    assert W.due_of(t) == date(2032, 10, 15)


def test_fester_monat_frueher_erledigt_und_nie_erledigt():
    t = {"art": "monat", "mon": 10, "mtag": 15, "every": 1}
    assert W.due_of({**t, "last": "2026-09-20"}) == date(2027, 10, 15)       # etwas früher zählt schon
    assert W.due_of({**t, "last": "2026-06-01"}) == date(2026, 10, 15)       # im Juni noch nicht
    assert W.due_of({**t, "created": "2026-11-21"}) == date(2027, 10, 15)
    assert W.due_of({**t, "created": "2026-02-01"}) == date(2026, 10, 15)
    assert W.due_of({**t, "every": 2, "last": "2026-10-20"}) == date(2028, 10, 15)
    assert W.due_of({"art": "monat", "mon": 2, "mtag": 31, "every": 1, "last": "2027-02-28"}) == date(2028, 2, 29)
    assert W.due_of(t) is None and W.status({**t, "lead": 7}, D("2026-12-01"))["st"] == "new"


def test_jahreswechsel():
    t = {"art": "monat", "mon": 1, "mtag": 5, "every": 1}
    assert W.due_of({**t, "last": "2026-12-20"}) == date(2028, 1, 5) and W.due_of({**t, "last": "2027-01-09"}) == date(2028, 1, 5)


# ---------------- Zähler
def test_laeufe_zaehlen_schaetzen_faellig_und_neu_beginnen():
    X._am("2026-11-01")
    m, w = _m(geraete__zaehler=_wasch(100))
    assert run(m.async_save_task({"name": "Entkalken", "art": "zaehler", "lead": 7, "zae": {"typ": "laeufe", "id": "wm", "ziel": 50}}))["ok"]
    s = _s(m)
    assert (s["st"], s["zahl"], s["days"], s["due"]) == ("ok", 0, None, "")
    X._am("2026-11-11")
    w["geraete.zaehler"] = _wasch(110)
    assert "gesch" not in _s(m)                                                 # erst ab 14 Tagen
    X._am("2026-12-01")
    w["geraete.zaehler"] = _wasch(130)                                           # 30 in 30 Tagen: noch 20
    s = _s(m)
    assert s["gesch"] and s["due"] == "2026-12-21" and s["st"] == "ok"
    X._am("2026-12-15")
    w["geraete.zaehler"] = _wasch(144)
    assert _s(m)["st"] == "soon"
    X._am("2026-12-22")
    w["geraete.zaehler"] = _wasch(151)
    s = _s(m)
    assert s["st"] == "due" and s["voll"] and s["zahl"] == 51
    run(m.async_done(m.tasks[0]["id"]))
    assert _s(m)["zahl"] == 0 and m.tasks[0]["zae"]["ab"] == "2026-12-22"
    run(m.async_undo(m.tasks[0]["id"]))
    assert _s(m)["zahl"] == 51 and m.tasks[0]["zae"]["ab"] == "2026-11-01"


def test_was_zuerst_eintritt():
    X._am("2026-12-01")
    m, w = _m(geraete__zaehler=_wasch(10))
    run(m.async_save_task({"name": "E", "every": 12, "unit": "m", "last": "2026-01-10", "lead": 7, "zae": {"typ": "laeufe", "id": "wm", "ziel": 50, "schon": 5}}))
    s = _s(m)
    assert s["due"] == "2027-01-10" and s["zahl"] == 5 and "gesch" not in s       # der Kalender ist schneller
    w["geraete.zaehler"] = _wasch(60)
    assert _s(m)["voll"]
    X._am("2027-02-01")
    assert _s(m)["st"] == "over" and "voll" not in _s(m)                         # überfällig nach Datum bleibt überfällig


def test_seit_der_letzten_erledigung_aus_modul_4():
    X._am("2026-12-01")
    gefragt = []
    m, _w = _m(geraete__zaehler=_wasch(200), geraete__laeufe_seit=lambda i, d: gefragt.append((i, d)) or 47)
    run(m.async_save_task({"name": "E", "art": "zaehler", "last": "2026-07-26", "zae": {"typ": "laeufe", "id": "wm", "ziel": 50}}))
    s = _s(m)
    assert gefragt == [("wm", "2026-07-26")] and s["zahl"] == 47 and s["gesch"] and s["due"] == "2026-12-10"


def test_quelle_faellt_aus_und_beginnt_neu():
    X._am("2026-12-01")
    m, w = _m(geraete__zaehler=_wasch(100))
    run(m.async_save_task({"name": "E", "art": "zaehler", "zae": {"typ": "laeufe", "id": "wm", "ziel": 50}}))
    w["geraete.zaehler"] = _wasch(130)
    assert _s(m)["zahl"] == 30
    w["geraete.zaehler"] = None
    assert _s(m)["zahl"] == 30                                                  # Modul 4 aus: letzter Stand
    neu, w2 = _m(data=json.loads(json.dumps(m._store.saved)))
    assert _s(neu)["zahl"] == 30
    w2["geraete.zaehler"] = _wasch(2)                                            # Zähler neu begonnen
    assert _s(neu)["zahl"] == 30                                                # gelesen wird alle fünf Minuten: höchstens die geht verloren
    w2["geraete.zaehler"] = _wasch(12)
    assert _s(neu)["zahl"] == 40


def test_stunden_vom_sensor_mit_einheit():
    def st(v, e):
        return types.SimpleNamespace(state=v, attributes={"unit_of_measurement": e})
    m, w = _m(**{"sensor.x": st("6000", "min")})
    run(m.async_save_task({"name": "Lüftung", "art": "zaehler", "zae": {"typ": "stunden", "id": "sensor.x", "ziel": 4000}}))
    w["sensor.x"] = st("12000", "min")
    assert _s(m)["zahl"] == 100
    w["sensor.x"] = st("unavailable", "min")
    assert _s(m)["zahl"] == 100


def test_kilometer_mit_schon_gefahren():
    X._am("2026-12-01")
    m, w = _m(auto__km=[{"id": "id4", "name": "ID.4", "km": 52_000}])
    run(m.async_save_task({"name": "Inspektion", "every": 2, "unit": "y", "last": "2026-01-01", "zae": {"typ": "km", "id": "id4", "ziel": 30_000, "schon": 20_000}}))
    s = _s(m)
    assert s["zahl"] == 20_000 and s["gesch"] and s["due"] == "2027-05-17"        # 334 Tage für 20.000 km, noch 10.000
    assert any(z["typ"] == "km" and z["n"] == 52_000 for z in run(m.snapshot())["zaehler"])


def test_nachgetragen_aelter_laesst_den_zaehler_in_ruhe():
    X._am("2026-12-01")
    m, w = _m(geraete__zaehler=_wasch(100))
    run(m.async_save_task({"name": "E", "last": "2026-11-20", "every": 1, "unit": "y", "zae": {"typ": "laeufe", "id": "wm", "ziel": 50, "schon": 9}}))
    run(m.async_done(m.tasks[0]["id"], "2026-05-01"))
    assert _s(m)["zahl"] == 9 and m.tasks[0]["last"] == "2026-11-20"


def test_zaehlerstand_kommt_nie_aus_der_oberflaeche():
    c = F.clean_zae
    assert c({"typ": "fahrten", "id": "cover.a", "ziel": 1, "stand": 999, "zu": 5}) == {"typ": "fahrten", "id": "cover.a", "ziel": 10, "stand": None, "ab": "", "zu": None}
    alt = {"typ": "fahrten", "id": "cover.a", "ziel": 100, "stand": 40, "ab": "2026-01-01", "zu": 60}
    assert c({"typ": "fahrten", "id": "cover.a", "ziel": 200, "stand": 1}, alt)["stand"] == 40 and c({"typ": "fahrten", "id": "cover.b"}, alt)["stand"] is None
    for falsch in ({"typ": "fahrten", "id": "light.a"}, {"typ": "km", "id": "../x"}, {"typ": "x", "id": "a"}, "x", {"typ": "stunden", "id": "switch.a"}):
        assert c(falsch) is None
    assert W.clean_task({"name": "E", "art": "zaehler"})["art"] == "zeit"         # ohne Zähler zählt nichts
    assert W.clean_task({"name": "E", "art": "monat", "unit": "d", "every": 99, "mon": 13})["unit"] == "y"


def test_alte_termine_werden_uebernommen():
    alt = {"v": 1, "tasks": [
        {"id": "aaaa", "name": "Heizung", "every": 1, "unit": "y", "last": "2026-01-08", "lead": 14, "hist": [{"d": "2026-01-08", "cost": 118.0, "prev": ""}], "trig": "kal", "created": "2025-12-01"},
        {"id": "bbbb", "name": "Rollladen", "every": 2, "unit": "y", "last": "2026-06-01", "cov": "cover.a", "ziel": 5000, "stand": 20, "hist": [{"d": "2026-06-01", "pz": 5, "prev": ""}]},
        {"id": "cccc", "name": "Rollladen neu", "every": 2, "unit": "y", "cov": "cover.b", "ziel": 500, "stand": -1, "created": "2026-10-01"}]}
    X._am("2026-12-01")
    m, _w = _m(data=alt, beschattung__fahrten=[{"e": "cover.a", "name": "Süd", "n": 1860}, {"e": "cover.b", "name": "Nord", "n": 70}])
    a, b, c = (_s(m, i) for i in range(3))
    assert a["due"] == "2027-01-08" and a["art"] == "zeit" and a["hist"][0]["cost"] == 118.0 and "zae" not in a
    assert b["zahl"] == 1840 and b["zae"]["ab"] == "2026-06-01" and b["hist"][0]["pz"] == 5 and "cov" not in b
    assert c["zahl"] == 0
    run(m.async_undo("bbbb"))
    assert _s(m, 1)["zahl"] == 1855


# ---------------- Fachbetrieb
def _pro(m, **kw):
    run(m.async_save_task({"name": "Heizungswartung", "last": "2026-01-08", "every": 1, "unit": "y", "lead": 42, "pro": True, **kw}))
    return m.tasks[0]["id"]


def test_anmelden_erinnert_und_wartet_auf_den_termin():
    m = X._m(nach=False)
    tid = _pro(m)
    assert X._laeuft(m, "2026-11-20", 20) == ["2026-11-27"]
    d = X._gesendet(m)[0]
    assert d["title"] == "Heizungswartung anmelden" and d["message"].startswith("Fällig am 08.01.2027, noch nicht angemeldet")
    assert [a["title"] for a in d["data"]["actions"]] == ["Angemeldet", "In 3 Tagen", "Öffnen"]
    X._knopf(m, "AN", d)
    assert m.tasks[0]["apt"] == {"d": "", "z": ""}
    assert X._laeuft(m, "2026-12-10", 10) == []
    assert run(m.async_anmelden(tid, "2027-01-20", "9 bis 11 Uhr"))["ok"]
    assert X._laeuft(m, "2026-12-20", 45) == ["2027-01-19", "2027-01-21"]          # Vortag, dann „erledigt?“
    vor, nach = X._gesendet(m)[1:]
    assert vor["title"] == "Heizungswartung: Termin morgen" and vor["message"] == "9 bis 11 Uhr" and [a["title"] for a in vor["data"]["actions"]] == ["Öffnen"]
    assert nach["title"] == "Heizungswartung: Termin war gestern" and nach["data"]["actions"][0]["title"] == "Erledigt"
    X._knopf(m, "OK", nach)
    assert "apt" not in m.tasks[0] and m.tasks[0]["last"] == "2027-02-02"
    run(m.async_undo(tid))
    assert m.tasks[0]["apt"]["d"] == "2027-01-20"


def test_anmelden_grenzen():
    X._am("2026-12-01")
    m, _w = _m()
    tid = _pro(m)
    assert run(m.async_anmelden(tid, "2026-11-01"))["err"] == "past" and run(m.async_anmelden("nix"))["err"] == "unknown"
    run(m.async_anmelden(tid, "kein Tag"))
    assert m.tasks[0]["apt"]["d"] == ""
    run(m.async_anmelden(tid, weg=True))
    assert "apt" not in m.tasks[0]
    run(m.async_anmelden(tid, "2026-12-05"))
    s = _s(m)
    assert s["st"] == "soon" and s["apt"] and s["days"] == 4
    run(m.async_save_task({**m.tasks[0], "pro": False}))
    assert "apt" not in m.tasks[0] and run(m.async_anmelden(tid, "2026-12-05"))["err"] == "unknown"


def test_kern_und_zusammenfassung_ohne_datum():
    m, _w = _m(geraete__zaehler=_wasch(1))
    run(m.async_save_task({"name": "E", "art": "zaehler", "zae": {"typ": "laeufe", "id": "wm"}}))
    assert m.kern_termine() is None and m.kern_zusammenfassung()["next"] is None and m.kern_zusammenfassung()["ok"] == 1
    assert m.diag()["tasks"][0]["zaehler"] == "laeufe"


def test_viele_jahre_ohne_absturz():
    """Zwanzig Jahre im Zeitraffer: Jeder Termin wird fällig, erledigt und bleibt im Raster."""
    X._am("2026-12-01")
    m, w = _m(geraete__zaehler=_wasch(0))
    run(m.async_save_task({"name": "Rinne", "art": "monat", "mon": 11, "mtag": 1, "every": 1, "last": "2026-11-05"}))
    run(m.async_save_task({"name": "Entkalken", "every": 12, "unit": "m", "last": "2026-12-01", "zae": {"typ": "laeufe", "id": "wm", "ziel": 50}}))
    d, n, wann = D("2026-12-01"), 0, {"Rinne": [], "Entkalken": []}
    while d < D("2046-12-01"):
        d += timedelta(days=3)
        n += 1
        X.T.NOW[0] = datetime(d.year, d.month, d.day, 8, 20, tzinfo=timezone.utc)
        w["geraete.zaehler"] = _wasch(n)
        for t in run(m.snapshot())["tasks"]:
            if t["st"] in ("due", "over"):
                wann[t["name"]].append(d)
                run(m.async_done(t["id"]))
    assert len(wann["Rinne"]) == 20 and all(x.month == 11 and x.day <= 4 for x in wann["Rinne"])
    assert {(b - a).days for a, b in zip(wann["Entkalken"], wann["Entkalken"][1:])} == {150}
