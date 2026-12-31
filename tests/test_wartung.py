"""Tests für Modul 15 (wartung.py) ohne Home Assistant.

Ausführen: python3 -m pytest tests  oder  python3 tests/test_wartung.py
Geprüft werden Abstände (Monatsende, Schaltjahr), Ampel mit Vorwarnung und Kulanz, Prüfen der Eingaben,
Anlegen, Ändern, Löschen, Erledigt mit Rückgängig, Speichern und Laden (auch kaputte Einträge) und die Diagnose ohne Namen.
"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types
from datetime import date, datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NOW = [datetime(2026, 11, 21, 20, 0, tzinfo=timezone.utc)]
_ALT: dict = {}


def _stub(name: str, **attrs) -> types.ModuleType:
    _ALT.setdefault(name, sys.modules.get(name))
    m = types.ModuleType(name)
    for k, v in attrs.items():
        setattr(m, k, v)
    sys.modules[name] = m
    return m


class _Store:
    def __init__(self, hass, v, key, **kw):
        self.key, self.data, self.saved = key, None, None

    async def async_load(self):
        return self.data

    def async_delay_save(self, fn, delay=0):
        self.saved = fn()


def _load():
    if "fh_wartung" in sys.modules:
        return sys.modules["fh_wartung"]
    for n in ("homeassistant", "homeassistant.util"):
        _stub(n)
    _stub("homeassistant.core", HomeAssistant=object)
    _stub("homeassistant.util.dt", now=lambda: NOW[0])
    sys.modules["homeassistant.util"].dt = sys.modules["homeassistant.util.dt"]
    _stub("fhpkg").__path__ = [str(ROOT)]
    _stub("fhpkg.backup", SafeStore=_Store)
    _stub("fhpkg.const", DOMAIN="fenster_heizung", PANEL_URL="fenster-heizung")
    spec = importlib.util.spec_from_file_location("fhpkg.wartung", ROOT / "wartung.py")
    mod = importlib.util.module_from_spec(spec)
    try:
        spec.loader.exec_module(mod)
    finally:
        for n, old in _ALT.items():
            if old is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = old
    sys.modules["fh_wartung"] = mod
    return mod


W = _load()
run = asyncio.run


def _mgr(data=None):
    m = W.WartungManager(None)
    m._store.data = data
    run(m.async_start())
    return m


def test_interval_month_end_and_leap_year():
    assert W.add_interval(date(2026, 1, 31), 1, "m") == date(2026, 2, 28)
    assert W.add_interval(date(2028, 1, 31), 1, "m") == date(2028, 2, 29)
    assert W.add_interval(date(2024, 2, 29), 1, "y") == date(2025, 2, 28)
    assert W.add_interval(date(2026, 11, 21), 18, "m") == date(2028, 5, 21)
    assert W.add_interval(date(2026, 11, 21), 2, "w") == date(2026, 12, 5)
    assert W.add_interval(date(2026, 12, 30), 3, "d") == date(2027, 1, 2)


def test_status_traffic_light():
    today = date(2026, 11, 21)
    t = {"every": 1, "unit": "y", "lead": 7}
    assert W.status({**t, "last": "2025-12-01"}, today)["days"] == 10
    assert W.status({**t, "last": "2025-12-01", "lead": 14}, today)["st"] == "soon"
    assert W.status({**t, "last": "2025-12-01", "lead": 7}, today)["st"] == "ok"
    assert W.status({**t, "last": "2025-11-21"}, today)["st"] == "due"  # heute fällig
    assert W.status({**t, "last": "2025-11-19"}, today)["st"] == "due"  # 2 Tage drüber, noch Kulanz
    assert W.status({**t, "last": "2025-11-18"}, today)["st"] == "over"  # 3 Tage drüber
    assert W.status({**t}, today)["st"] == "new"
    assert W.status({**t, "first": "2026-11-25"}, today) == {"st": "soon", "due": "2026-11-25", "days": 4}
    assert W.status({**t, "last": "2020-01-01", "off": True}, today)["st"] == "off"


def test_clean_task_limits():
    assert W.clean_task({"name": "  "}) is None
    assert W.clean_task("x") is None
    t = W.clean_task({"name": "Schornsteinfeger " * 5, "unit": "y", "every": 99, "lead": -4, "icon": "evil", "last": "2026-02-31", "first": "2026-13-01", "hist": [{"d": "2026-01-01"}]})
    assert len(t["name"]) <= 40 and t["every"] == 30 and t["lead"] == 0 and t["icon"] == "tools"
    assert t["last"] == "" and t["first"] == "" and t["hist"] == []  # neue Termine bringen keinen Verlauf mit
    assert W.clean_task({"name": "X", "unit": "?"})["unit"] == "m"


def test_create_edit_delete_and_persist():
    m = _mgr()
    r = run(m.async_save_task({"name": "Heizungswartung", "area": "Heizung", "every": 1, "unit": "y", "last": "2025-11-10", "icon": "flame"}))
    assert r["ok"] and len(r["tasks"]) == 1
    tid = r["id"]
    assert r["tasks"][0]["st"] == "over" and r["tasks"][0]["due"] == "2026-11-10"
    assert m._store.saved["v"] == W.SCHEMA and m._store.saved["tasks"][0]["name"] == "Heizungswartung"
    r = run(m.async_save_task({"id": tid, "name": "Heizungswartung (Fachbetrieb)", "every": 2, "unit": "y", "last": "2025-11-10", "pro": True}))
    assert r["ok"] and r["tasks"][0]["st"] == "ok" and r["tasks"][0]["pro"] and r["tasks"][0]["created"] == "2026-11-21"
    assert not run(m.async_save_task({"id": "nichtda1", "name": "X"}))["ok"]
    assert run(m.async_save_task({"name": ""}))["err"] == "name"
    m2 = _mgr(m._store.saved)  # Neustart
    assert [t["id"] for t in m2.tasks] == [tid]
    assert run(m2.async_delete(tid))["ok"] and m2.tasks == []
    assert not run(m2.async_delete(tid))["ok"]


def test_done_undo_and_backdated_entry():
    m = _mgr()
    tid = run(m.async_save_task({"name": "Dunstabzug-Filter", "every": 3, "unit": "m", "last": "2026-08-01"}))["id"]
    r = run(m.async_done(tid, cost="12,50", note="Ersatzfilter"))
    t = r["tasks"][0]
    assert t["last"] == "2026-11-21" and t["due"] == "2027-02-21" and t["st"] == "ok"
    assert t["hist"][-1] == {"d": "2026-11-21", "prev": "2026-08-01", "cost": 12.5, "note": "Ersatzfilter"}
    assert r["sum"]["done_year"] == 1 and r["sum"]["cost_year"] == 12.5
    r = run(m.async_done(tid, day="2026-05-01"))  # älterer Eintrag nachgetragen: Termin bleibt
    assert r["tasks"][0]["last"] == "2026-11-21"
    assert run(m.async_undo(tid))["tasks"][0]["last"] == "2026-11-21"  # nimmt den Nachtrag zurück
    r = run(m.async_undo(tid))
    assert r["tasks"][0]["last"] == "2026-08-01" and r["tasks"][0]["hist"] == []
    assert not run(m.async_undo(tid))["ok"]
    assert run(m.async_done(tid, day="2026-12-24"))["err"] == "future"


def test_eintrag_kosten_nachtragen():
    m = _mgr()
    tid = run(m.async_save_task({"name": "Filter", "every": 6, "unit": "m", "last": "2026-01-01"}))["id"]
    run(m.async_done(tid))
    r = run(m.async_eintrag(tid, 0, "39,50", "G4"))
    h = m._get(tid)["hist"][0]
    assert r["ok"] and h["cost"] == 39.5 and h["note"] == "G4" and h["prev"] == "2026-01-01" and r["sum"]["cost_year"] == 39.5
    assert run(m.async_eintrag(tid, 0))["ok"] and "cost" not in m._get(tid)["hist"][0] and "note" not in m._get(tid)["hist"][0]
    for nr in (1, -1, None, "0"):
        assert run(m.async_eintrag(tid, nr, 5))["err"] == "unknown"
    assert run(m.async_eintrag("gibtsnicht", 0, 5))["err"] == "unknown"


def test_load_repairs_bad_entries_and_limit():
    data = {"v": 1, "tasks": [{"id": "abcd1234", "name": "A", "every": 1, "unit": "y"}, {"id": "abcd1234", "name": "B"}, {"name": ""}, "kaputt",
                              {"id": "x!", "name": "C", "hist": [{"d": "2026-01-01", "cost": "abc"}, {"d": "nie"}]}], "log": [{"t": "1", "x": "a"}, {"y": 1}]}
    m = _mgr(data)
    ids = [t["id"] for t in m.tasks]
    assert [t["name"] for t in m.tasks] == ["A", "B", "C"] and len(set(ids)) == 3 and ids[0] == "abcd1234"
    assert m.tasks[2]["hist"] == [{"d": "2026-01-01"}] and len(m.log) == 1
    m = _mgr({"tasks": [{"name": f"T{i}"} for i in range(W.MAX_TASKS)]})
    assert run(m.async_save_task({"name": "zu viel"}))["err"] == "full"


def test_snapshot_order_and_summary():
    m = _mgr()
    for name, last, every in (("später", "2026-11-01", 12), ("überfällig", "2025-01-01", 12), ("bald", "2026-08-25", 3)):
        run(m.async_save_task({"name": name, "every": every, "unit": "m", "last": last}))
    run(m.async_save_task({"name": "ohne Datum"}))
    s = run(m.snapshot())
    assert [t["name"] for t in s["tasks"]] == ["überfällig", "bald", "später", "ohne Datum"]
    assert s["sum"]["over"] == 1 and s["sum"]["soon"] == 1 and s["sum"]["ok"] == 1 and s["sum"]["new"] == 1
    assert s["sum"]["next"]["name"] == "überfällig"


def test_diag_without_names_or_notes():
    m = _mgr()
    run(m.async_save_task({"name": "Geheim", "note": "Code 1234", "every": 1, "unit": "y", "last": "2026-01-01"}))
    d = m.diag()
    txt = str(d)
    assert "Geheim" not in txt and "1234" not in txt and d["tasks"][0]["st"] == "ok"


if __name__ == "__main__":
    for k, f in list(globals().items()):
        if k.startswith("test_"):
            f()
            print("ok", k)


# ---------------- Garantien aus der Haus-Akte (Build 2b)
import json as _json

HEUTE = date(2026, 11, 21)


def _nutzlast(*eintraege, **kw):
    return {"app": "haus-akte", "version": 1, "erzeugt": "2026-11-21T05:00:00Z", "dinge_gesamt": 12,
            "garantien": [{"name": n, "raum": r, "ende": e, "monate": 24} for n, r, e in eintraege], **kw}


class _Bus:
    def __init__(self):
        self.events = []

    def async_fire(self, name, data):
        self.events.append((name, data))


class _Services:
    def __init__(self):
        self.calls = []

    async def async_call(self, dom, svc, data, blocking=False):
        self.calls.append((dom, svc, data))


class _Hass:
    def __init__(self):
        self.bus, self.services, self.data = _Bus(), _Services(), {}


def _gmgr(data=None):
    m = W.WartungManager(_Hass())
    m._store.data = data
    m._max = lambda: True
    m._gar_hook_on = lambda: None
    m._gar_hook_off = lambda: None
    run(m.async_start())
    return m


def test_gar_pruefen_filtert_und_kuerzt():
    p = W.gar_pruefen(_nutzlast(("  Waschmaschine ", "Keller", "2026-12-14"), ("Kaputt", "", "gestern"), ("A" * 200, "", "2026-01-01")))
    assert [g["name"][:3] for g in p["items"]] == ["AAA", "Was"] and len(p["items"][0]["name"]) == 80
    assert p["items"][1]["name"] == "Waschmaschine" and p["total"] == 12


def test_gar_pruefen_lehnt_fremdes_ab():
    for bad in (None, [], {"app": "x"}, {"app": "haus-akte"}, {"app": "haus-akte", "version": 2, "garantien": []},
                {"app": "haus-akte", "version": 1}, {"app": "haus-akte", "version": True, "garantien": []}):
        try:
            W.gar_pruefen(bad)
        except W.GarError as e:
            assert str(e)
        else:
            raise AssertionError(bad)


def test_gar_ampel():
    g = lambda e: {"name": "x", "room": "", "end": e}
    st = lambda e, lead=30: W.gar_status(g(e), HEUTE, lead)
    assert st("2026-11-20") == {"st": "over", "days": -1}
    assert st("2026-11-21")["st"] == "due" and st("2026-11-28")["st"] == "due"
    assert st("2026-11-29")["st"] == "soon" and st("2026-12-21")["st"] == "soon"
    assert st("2026-12-22")["st"] == "ok" and st("2026-12-22", 60)["st"] == "soon"


def test_gar_summary_naechste_ueberspringt_abgelaufene():
    p = W.gar_pruefen(_nutzlast(("Alt", "", "2026-10-01"), ("Neu", "Bad", "2026-12-01"), ("Fern", "", "2028-01-01")))
    s = W.gar_summary(p["items"], HEUTE)
    assert s["over"] == 1 and s["soon"] == 1 and s["ok"] == 1 and s["next"]["name"] == "Neu"


def test_gar_melden_nur_einmal_und_wieder_nach_aenderung():
    items = W.gar_pruefen(_nutzlast(("A", "", "2026-11-25"), ("B", "", "2026-12-10"), ("C", "", "2027-06-01")))["items"]
    new, done = W.gar_to_notify(items, HEUTE, 30, set())
    assert [g["name"] for g in new] == ["A", "B"]
    new2, done2 = W.gar_to_notify(items, HEUTE, 30, done)
    assert new2 == [] and done2 == done
    items2 = W.gar_pruefen(_nutzlast(("A", "", "2026-12-20")))["items"]  # Ende geändert: zählt als neue Garantie
    new3, _ = W.gar_to_notify(items2, HEUTE, 30, done)
    assert [g["name"] for g in new3] == ["A"]


def test_gar_text():
    one = W.gar_pruefen(_nutzlast(("Waschmaschine", "Keller", "2026-11-22")))["items"]
    t, x = W.gar_message(one, HEUTE)
    assert t == "Garantie endet bald" and "morgen" in x and "22.11.2026" in x and "(Keller)" in x
    many = W.gar_pruefen(_nutzlast(*[(f"D{i}", "", "2026-12-01") for i in range(8)]))["items"]
    t, x = W.gar_message(many, HEUTE)
    assert t == "8 Garantien enden bald" and x.endswith("und 2 weitere")


def test_gar_aus_standardmaessig_und_ohne_adresse():
    m = _gmgr()
    v = run(m.snapshot())["gar"]
    assert v["on"] is False and v["items"] == [] and m.gar_path() == ""
    assert "hook" not in _json.dumps(v)


def test_gar_einschalten_empfangen_ampel_und_erinnerung():
    m = _gmgr()
    r = run(m.async_gar_set(on=True, notify="notify.mobile_app_iphone"))
    assert r["ok"] and r["gar"]["on"] and m.gar_path().startswith("/api/webhook/haus_akte_")
    assert m.gar_path() not in _json.dumps(r)  # Adresse steht nie im Snapshot
    res = run(m.async_gar_receive(_nutzlast(("Waschmaschine", "Keller", "2026-11-25"), ("TV", "", "2028-01-01"))))
    assert res == {"ok": True, "garantien": 2, "geraete": 0}
    g = run(m.snapshot())["gar"]
    assert g["sum"]["due"] == 1 and g["sum"]["ok"] == 1 and g["items"][0]["days"] == 4
    assert len(m.hass.bus.events) == 1 and m.hass.bus.events[0][0] == "fenster_heizung_garantie_bald"
    assert m.hass.services.calls[0][:2] == ("notify", "mobile_app_iphone")
    run(m.async_gar_receive(_nutzlast(("Waschmaschine", "Keller", "2026-11-25"))))  # zweiter Versand: keine zweite Meldung
    assert len(m.hass.bus.events) == 1


def test_gar_speichern_laden_und_abschalten():
    m = _gmgr()
    run(m.async_gar_set(on=True, lead=60))
    run(m.async_gar_receive(_nutzlast(("A", "", "2027-01-05"))))
    saved = m._store.saved
    m2 = _gmgr(_json.loads(_json.dumps(saved)))
    assert m2.gar["hook"] == m.gar["hook"] and m2.gar["lead"] == 60 and len(m2.gar["items"]) == 1
    old = m2.gar["hook"]
    run(m2.async_gar_set(renew=True))
    assert m2.gar["hook"] and m2.gar["hook"] != old and len(m2.gar["items"]) == 1
    run(m2.async_gar_set(on=False))
    v = run(m2.snapshot())["gar"]
    assert v["on"] is False and v["items"] == [] and m2.gar_path() == ""


def test_gar_eingaben_geprueft():
    m = _gmgr()
    assert run(m.async_gar_set(lead=45))["err"] == "lead"
    assert run(m.async_gar_set(lead="abc"))["err"] == "lead"
    assert run(m.async_gar_set(notify="script.boese"))["err"] == "notify"
    assert run(m.async_gar_set(notify=""))["ok"]


def test_gar_kaputter_speicher_und_diagnose_ohne_namen():
    m = _gmgr({"v": 1, "tasks": [], "gar": {"hook": "../x", "items": [{"name": "A"}, 5, {"name": "B", "end": "2027-01-01"}], "lead": 99, "notify": "x"}})
    assert m.gar["hook"] == "" and len(m.gar["items"]) == 1 and m.gar["lead"] == 30 and m.gar["notify"] == ""
    d = m.diag()["garantien"]
    assert d == {"an": False, "anzahl": 1, "vorlauf": 30, "meldedienst": False}
    assert "B" not in _json.dumps(d)


def _mit_geraeten(*dev):
    d = _nutzlast(("TV", "", "2028-01-01"))
    d["geraete"] = list(dev)
    return d


def _melder(name="Rauchmelder Flur", kauf="2017-05-01", **kw):
    return {"name": name, "raum": "Flur", "zuordnung": "rauchmelder", "kategorie": "elektro", "marke": "Ei", "modell": "Ei650",
            "seriennummer": "ABC1", "kauf": kauf, "ende": "", "monate": 0, **kw}


def test_dev_pruefen_nur_bekannte_zuordnungen_und_kuerzt():
    p = W.gar_pruefen(_mit_geraeten(_melder(), {"name": "Toaster", "zuordnung": "toaster"}, 5, {"name": "X"}, _melder(name="B" * 200, kauf="kaputt")))
    assert [d["kind"] for d in p["devs"]] == ["rauchmelder", "rauchmelder"]
    assert p["devs"][0]["name"].startswith("B") and len(p["devs"][0]["name"]) <= 80 and p["devs"][0]["buy"] == ""
    assert p["devs"][1]["brand"] == "Ei" and p["devs"][1]["model"] == "Ei650"
    assert W.gar_pruefen(_nutzlast(("TV", "", "2028-01-01")))["devs"] == []  # ältere App ohne „geraete“
    viele = W.gar_pruefen(_mit_geraeten(*[_melder(name=f"M{i}") for i in range(150)]))["devs"]
    assert len(viele) == W.DEV_MAX


def test_dev_alter_und_melder_stufen():
    assert W.dev_age("2017-05-01", HEUTE) == {"y": 9, "m": 6}
    assert W.dev_age("", HEUTE) is None and W.dev_age("2030-01-01", HEUTE) is None
    assert W.dev_age("2016-11-21", HEUTE) == {"y": 10, "m": 0}
    assert W.melder_state("2020-01-01", HEUTE) == "ok"
    assert W.melder_state("2017-05-01", HEUTE) == "soon"
    assert W.melder_state("2016-05-01", HEUTE) == "over"
    assert W.melder_state("", HEUTE) == ""
    assert W.add_years(date(2016, 2, 29), 10) == date(2026, 2, 28)


def test_melder_melden_stufen_nur_einmal():
    devs = W.gar_pruefen(_mit_geraeten(_melder(), _melder(name="Neu", kauf="2024-01-01"), _melder(name="Ohne", kauf=""),
                                       _melder(name="Speicher", kauf="2010-01-01", zuordnung="speicher")))["devs"]
    new, done = W.melder_to_notify(devs, HEUTE, set())
    assert [(d["name"], st) for d, st in new] == [("Rauchmelder Flur", "9")]
    new2, done2 = W.melder_to_notify(devs, HEUTE, done)
    assert new2 == [] and done2 == done
    spaeter = date(2027, 4, 5)  # einen Monat vor dem 10. Jahr: zweite Stufe
    new3, _ = W.melder_to_notify(devs, spaeter, done)
    assert [(d["name"], st) for d, st in new3] == [("Rauchmelder Flur", "10")]
    ganz_alt = W.gar_pruefen(_mit_geraeten(_melder(kauf="2010-01-01")))["devs"]
    new4, _ = W.melder_to_notify(ganz_alt, HEUTE, set())
    assert [st for _, st in new4] == ["9", "10"]  # beide Stufen auf einmal, dann eine Nachricht


def test_melder_text():
    d = W.gar_pruefen(_mit_geraeten(_melder()))["devs"][0]
    t, x = W.melder_message([(d, "9")], HEUTE)
    assert t == "Rauchmelder wird alt" and "9 Jahre alt" in x and "(Flur)" in x and "Ei Ei650" in x and "einplanen" in x
    alt = {**d, "buy": "2015-01-01"}
    t, x = W.melder_message([(alt, "10")], HEUTE)
    assert "jetzt austauschen" in x
    t, x = W.melder_message([(d, "9")] * 7, HEUTE)
    assert t == "7 Rauchmelder werden alt" and x.endswith("und 2 weitere")


def test_geraete_ueber_den_webhook_sicht_und_meldung():
    m = _gmgr()
    run(m.async_gar_set(on=True, notify="notify.mobile_app_iphone"))
    res = run(m.async_gar_receive(_mit_geraeten(_melder(), {**_melder(name="Speicher Keller", kauf="2025-04-01", ende="2035-04-01", monate=120), "zuordnung": "speicher"})))
    assert res["geraete"] == 2
    g = run(m.snapshot())["gar"]
    melder = next(d for d in g["devs"] if d["kind"] == "rauchmelder")
    assert melder["life"] == "soon" and melder["age"] == {"y": 9, "m": 6}
    sp = next(d for d in g["devs"] if d["kind"] == "speicher")
    assert sp["life"] == "" and sp["gar"]["st"] == "ok"
    assert any(e[0] == "fenster_heizung_melder_alt" for e in m.hass.bus.events)
    n = len(m.hass.bus.events)
    run(m.async_gar_receive(_mit_geraeten(_melder())))  # gleicher Melder: keine zweite Meldung
    assert len(m.hass.bus.events) == n
    m2 = _gmgr(_json.loads(_json.dumps(m._store.saved)))
    assert len(m2.gar["devs"]) == 1 and m2.gar["mdone"]
    run(m2.async_gar_set(on=False))
    assert run(m2.snapshot())["gar"]["devs"] == [] and m2.gar["mdone"] == []


def test_haus_link():
    assert W.haus_link("ding", "Rauchmelder Flur") == "hausakte://ding?name=Rauchmelder%20Flur"
    assert W.haus_link("ding", "Heizung & Co/Keller") == "hausakte://ding?name=Heizung%20%26%20Co%2FKeller"
    assert W.haus_link("ding", "Ding") == "" and W.haus_link("ding", "  ") == ""   # Name von der App ausgeblendet: kein Link
    assert W.haus_link("beleg") == "hausakte://beleg/neu"
    assert W.haus_link("beleg", "Gastherme", "Wartung 2026") == "hausakte://beleg/neu?ding=Gastherme&titel=Wartung%202026"
    assert W.haus_link("beleg", "Ding", "X") == "hausakte://beleg/neu?titel=X"
    assert len(W.haus_link("beleg", titel="a" * 300)) < 200


def test_dev_zu_name():
    devs = W.gar_pruefen(_mit_geraeten(_melder(name="Gastherme", zuordnung="sonstiges"), _melder(name="Rauchmelder Flur"), _melder(name="Rauchmelder Keller")))["devs"]
    assert W.dev_zu_name("gastherme", devs) == "Gastherme"
    assert W.dev_zu_name("Gastherme warten", devs) == "Gastherme"   # Terminname enthält den Gerätenamen
    assert W.dev_zu_name("Rauchmelder prüfen", devs) == ""          # steht nicht eindeutig im Namen
    assert W.dev_zu_name("Rauchmelder", devs) == ""                 # zwei Treffer: unklar
    assert W.dev_zu_name("", devs) == ""


def test_meldungen_mit_link_und_beleg_frage():
    m = _gmgr()
    run(m.async_gar_set(on=True, notify="notify.mobile_app_iphone"))
    run(m.async_gar_receive(_mit_geraeten(_melder())))
    dom, svc, data = m.hass.services.calls[0]
    assert (dom, svc) == ("notify", "mobile_app_iphone")
    assert data["data"]["url"] == "hausakte://ding?name=Rauchmelder%20Flur"
    assert data["data"]["actions"][0] == {"action": "URI", "title": "Melder öffnen", "uri": data["data"]["url"]}
    m.hass.services.calls.clear()
    r = run(m.async_save_task({"name": "Rauchmelder Flur prüfen", "area": "Haus", "every": 1, "unit": "y", "last": "2025-11-10", "icon": "flame"}))
    run(m.async_done(r["id"]))
    dom, svc, data = m.hass.services.calls[-1]
    assert data["title"] == "Beleg gleich scannen?"
    assert data["data"]["url"].startswith("hausakte://beleg/neu?ding=Rauchmelder%20Flur&titel=")


def test_ohne_verbindung_keine_beleg_frage():
    m = _gmgr()
    r = run(m.async_save_task({"name": "Heizungswartung", "area": "Heizung", "every": 1, "unit": "y", "last": "2025-11-10", "icon": "flame"}))
    run(m.async_done(r["id"]))
    assert m.hass.services.calls == []


def test_alte_tasks_bleiben_unveraendert_im_snapshot():
    snap = run(_mgr().snapshot())
    assert snap["sum"]["total"] == 0 and "gar" in snap


def test_gar_nur_mit_sponsor_max():
    m = _gmgr()
    m._max = lambda: False
    r = run(m.async_gar_set(on=True))
    assert r["ok"] is False and r["err"] == "max" and m.gar_path() == ""
    assert run(m.async_gar_set(renew=True))["err"] == "max"
    m._max = lambda: True
    run(m.async_gar_set(on=True))
    run(m.async_gar_receive(_nutzlast(("A", "", "2026-11-25"))))
    m.hass.bus.events.clear()
    m._max = lambda: False  # Max endet: keine Erinnerung mehr
    m.gar["done"] = []
    assert run(m.gar_remind()) == 0 and m.hass.bus.events == []


def test_max_ohne_sponsor_verwaltung_ist_aus():
    m = W.WartungManager(_Hass())
    assert m._max() is False
    m.hass.data["fenster_heizung"] = {"sponsor": types.SimpleNamespace(is_max=lambda: True)}
    assert m._max() is True
    m.hass.data["fenster_heizung"] = {"sponsor": types.SimpleNamespace(is_max=lambda: 1 / 0)}
    assert m._max() is False


def test_briefing_zeile_fuer_garantien():
    m = _gmgr()
    assert m.briefing_line() is None  # Verbindung aus
    run(m.async_gar_set(on=True))
    assert m.briefing_line() is None  # noch keine Garantien
    run(m.async_gar_receive(_nutzlast(("Waschmaschine", "Keller", "2026-11-23"), ("TV", "", "2026-12-01"), ("Fern", "", "2028-01-01"))))
    assert m.briefing_line() == "🛡️ Garantie Waschmaschine endet in 2 Tagen (+1 weitere)"
    m._max = lambda: False
    assert m.briefing_line() is None


def test_schaden_link():
    assert W.schaden_link("sturm") == "hausakte://schadenfall/neu?ereignis=sturm"
    assert W.schaden_link("a&b") == "hausakte://schadenfall/neu?ereignis=a%26b"


def test_schaden_fragen_nur_mit_verbindung_und_einmal():
    m = _mgr()
    sent = []

    async def fake(title, text, url="", button=""):
        sent.append((title, url, button))
    m._notify = fake
    m._max = lambda: True
    assert run(m.schaden_fragen("storm", 1000.0)) is False  # keine Verbindung
    m.gar["hook"], m.gar["notify"] = "haus_akte_abcdef123456", "notify.mobile_app_x"
    assert run(m.schaden_fragen("frost", 1000.0)) is False  # Frost: kein Schaden gefragt
    assert run(m.schaden_fragen("storm", 1000.0)) is True
    assert sent[0][1] == "hausakte://schadenfall/neu?ereignis=sturm" and "Sturm" in sent[0][0]
    assert run(m.schaden_fragen("storm", 1000.0 + 3600)) is False  # binnen 6 Stunden nur einmal
    assert run(m.schaden_fragen("hail", 1000.0 + 3600)) is True
    assert run(m.schaden_fragen("storm", 1000.0 + 7 * 3600)) is True
    m._max = lambda: False
    assert run(m.schaden_fragen("rain", 99999.0)) is False  # ohne Max nichts
    assert len(sent) == 3


# ---------------------------------------------------------------- Fahrten eines Rollladens (Modul 6)
# ---------------- Haus-Akte: iOS- und Android-App nebeneinander (2027.1.1n37)
def _ios(*namen, **kw):
    """Genau die Felder, die HANutzlast.swift (iOS 0.31.0) schickt: alle immer da, leere Texte statt fehlender Angaben, keine Quelle."""
    return {"app": "haus-akte", "version": 1, "erzeugt": "2026-12-30T06:00:00Z", "dinge_gesamt": len(namen) + 1,
            "garantien": [{"ende": "2027-03-01", "monate": 24, "name": n, "raum": "Keller"} for n in namen],
            "geraete": [{"ende": "", "kategorie": "sicherheit", "kauf": "2017-01-10", "marke": "", "modell": "", "monate": 0, "name": "Melder", "raum": "Flur", "seriennummer": "", "zuordnung": "rauchmelder"}], **kw}


def _android(*namen, q="android-ab12cd", **kw):
    return {**_ios(*namen), "quelle": q, "geraet": "Pixel 8", **kw}


def test_ios_app_bleibt_unveraendert_verbunden():
    alt = {"v": 1, "tasks": [], "gar": {"hook": "haus_akte_0123456789", "at": "2026-12-20T08:00:00", "total": 5, "items": [{"name": "TV", "room": "", "end": "2027-05-01", "months": 24}], "lead": 60, "notify": "notify.mobile_app_iphone", "devs": []}}
    m = _gmgr(alt)  # Speicher vor 2027.1.1n37, ohne Quellen
    assert m.gar_path() == "/api/webhook/haus_akte_0123456789" and m.gar["lead"] == 60
    assert [a["id"] for a in run(m.snapshot())["gar"]["apps"]] == ["ios"]
    assert run(m.async_gar_receive(_ios("Waschmaschine"))) == {"ok": True, "garantien": 1, "geraete": 1}
    g = run(m.snapshot())["gar"]
    assert [x["name"] for x in g["items"]] == ["Waschmaschine"] and g["total"] == 2  # ersetzt den alten Stand der iOS-App


def test_ios_und_android_nebeneinander():
    m = _gmgr()
    run(m.async_gar_set(on=True))
    run(m.async_gar_receive(_ios("Waschmaschine", "Trockner")))
    r = run(m.async_gar_receive(_android("Waschmaschine", "Herd")))
    assert r == {"ok": True, "garantien": 2, "geraete": 1}
    g = run(m.snapshot())["gar"]
    assert sorted(x["name"] for x in g["items"]) == ["Herd", "Trockner", "Waschmaschine"] and len(g["devs"]) == 1  # Doppeltes zählt einmal
    run(m.async_gar_receive(_ios("Trockner")))
    assert sorted(x["name"] for x in run(m.snapshot())["gar"]["items"]) == ["Herd", "Trockner", "Waschmaschine"]
    assert {a["name"] for a in run(m.snapshot())["gar"]["apps"]} == {"iPhone und iPad", "Pixel 8"}
    m2 = _gmgr(_json.loads(_json.dumps(m._store.saved)))
    assert set(m2.gar["src"]) == {"ios", "android-ab12cd"}
    run(m2.async_gar_set(forget="android-ab12cd"))
    assert [x["name"] for x in run(m2.snapshot())["gar"]["items"]] == ["Trockner"]
    run(m2.async_gar_set(on=False))
    assert run(m2.snapshot())["gar"]["apps"] == []


def test_haus_akte_namenlos_quelle_und_grenze():
    m = _gmgr()
    run(m.async_gar_set(on=True))
    run(m.async_gar_receive(_ios("Ding", "Ding")))
    run(m.async_gar_receive(_android("Ding")))
    assert len(run(m.snapshot())["gar"]["items"]) == 3
    assert W.gar_quelle({"quelle": "../x"})[0] == "ios" and W.gar_quelle({"quelle": 5})[0] == "ios"
    for i in range(4):
        run(m.async_gar_receive(_android("A", q=f"android-000{i}")))
    try:
        run(m.async_gar_receive(_android("A", q="android-9999")))
    except W.GarError as e:
        assert "zu viele" in str(e)
    else:
        raise AssertionError
