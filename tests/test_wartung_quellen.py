"""Modul 15, Schritt W4: Termine aus Modul 11 (Melder), 20 (Abrechnungen) und 21 (Saugroboter), „Erledigt“ in beide Richtungen.

Ausführen: python3 -m pytest tests/test_wartung_quellen.py
"""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_abrechnung as A  # noqa: E402
import test_sicherheit as SI  # noqa: E402
import test_wartung_erinnern as X  # noqa: E402
import test_wartung_faellig as FF  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
W, Q, run, T = X.W, X.W.Q, X.run, X.T


def _register():
    spec = importlib.util.spec_from_file_location("fh_reg_w4", ROOT / "kern" / "faehigkeiten_logic.py")
    m = importlib.util.module_from_spec(spec)
    sys.modules["fh_reg_w4"] = m
    spec.loader.exec_module(m)
    return m.Register()


def _uhr(tag, zeit="08:20"):
    X._am(tag, zeit)
    SI.NOW[0] = T.NOW[0]


def _m(quellen, data=None, to=None):
    """Modul 15 mit echtem Register. quellen: {Anbieter: Funktion}"""
    h = T._Hass()
    r = _register()
    for k, fn in quellen.items():
        r.anbieten("wartung.quelle", k, fn)
    h.data["fenster_heizung"] = {"kern": types.SimpleNamespace(register=r, next_erlaubt=lambda: True)}
    m = W.WartungManager(h)
    m._store.data = data
    m._max = lambda: False
    run(m.async_start())
    if to:
        run(m.async_mel_set({"to": to}))
    return m


def _t(m, tid):
    return next((t for t in run(m.snapshot())["tasks"] if t["id"] == tid), None)


def teardown_function(_f):
    X.teardown_function(_f)
    SI.NOW[0] = datetime(2026, 11, 17, 19, 0, tzinfo=timezone.utc)


# ---------------------------------------------------------------- Modul 11
def _melder(bat=(90, 80), **meta):
    s, _h = SI.mgr()
    s.detectors = lambda: [{"id": f"binary_sensor.{n}", "name": n.title(), "bat": b, "off": False} for n, b in zip(("flur", "bad"), bat)]
    s.snapshot = lambda: _nix()
    s.cfg = S_cfg(s, meta)
    s.last_test = "2026-01-10T10:00:00+00:00"
    return s


async def _nix():
    return {}


def S_cfg(s, meta):
    return SI.S.clean_cfg({**s.cfg, "test": {"on": True, "months": 12}, "meta": {f"binary_sensor.{k}": v for k, v in meta.items()}})


def test_melder_pruefung_hakt_in_beide_richtungen():
    _uhr("2027-01-12")
    s = _melder()
    m = _m({"sf": lambda: Q.melder(s, SI.NOW[0])})
    t = _t(m, "sf:pruef")
    assert t["st"] == "due" and t["due"] == "2027-01-10" and t["days"] == -2 and t["q"] == {"m": "sf", "n": "Melder", "akt": "ok", "ziel": "", "still": True, "alt": ""}
    r = run(m.async_done("sf:pruef", cost="4,50", note="Leiter geliehen", who="Anna"))
    assert r["ok"] and s.last_test.startswith("2027-01-12")                      # steht jetzt in Modul 11
    t = _t(m, "sf:pruef")
    assert t["due"] == "2028-01-12" and t["hist"][-1]["cost"] == 4.5 and t["hist"][-1]["who"] == "Anna" and "prev" in t["hist"][-1]
    assert run(m.async_undo("sf:pruef"))["ok"] and s.last_test.startswith("2026-01-10") and _t(m, "sf:pruef")["st"] == "due"
    assert run(m.async_undo("sf:pruef"))["err"] == "nothing"
    run(s.async_mark_tested(""))                                                 # Testknopf in Modul 11: hier ohne Zutun erledigt
    assert _t(m, "sf:pruef")["due"] == "2028-01-12"


def test_nur_faellige_melder_werden_abgehakt():
    _uhr("2027-01-12")
    s = _melder()
    s.tested = {"binary_sensor.bad": "2026-10-01T09:00:00+00:00"}
    m = _m({"sf": lambda: Q.melder(s, SI.NOW[0])})
    assert _t(m, "sf:pruef")["sub"] == "Flur"
    run(m.async_done("sf:pruef"))
    assert s.tested["binary_sensor.bad"].startswith("2026-10-01") and s.tested["binary_sensor.flur"].startswith("2027-01-12")
    assert _t(m, "sf:pruef")["due"] == "2027-10-01"


def test_batterie_und_austausch():
    _uhr("2027-01-12")
    s = _melder(bat=(8, 80), flur={"inst": "2017-02", "life": 10}, bad={"inst": "2024-05", "life": 10})
    m = _m({"sf": lambda: Q.melder(s, SI.NOW[0])})
    b, a = _t(m, "sf:bat"), _t(m, "sf:life")
    assert b["st"] == "due" and b["sub"] == "Flur" and a["due"] == "2027-02-01" and a["sub"] == "Flur"
    run(m.async_done("sf:bat"))
    assert s.swaps["binary_sensor.flur"] and _t(m, "sf:bat")["days"] is None      # der Melder zeigt noch 8 %, gilt aber drei Tage als gewechselt
    assert _t(m, "sf:bat")["hist"][-1]["d"] == "2027-01-12"
    _uhr("2027-01-16")
    assert _t(m, "sf:bat")["st"] == "due"                                        # immer noch 8 %: wieder da
    run(m.async_done("sf:life"))
    assert s.cfg["meta"]["binary_sensor.flur"]["inst"] == "2027-01" and _t(m, "sf:life")["due"] == "2034-05-01"
    run(m.async_undo("sf:life"))
    assert s.cfg["meta"]["binary_sensor.flur"]["inst"] == "2017-02"


def test_modul_11_meldet_selbst():
    """Jede Sache meldet nur einer: Modul 15 zeigt die Prüfung, schickt aber nichts und nennt sie nicht im Briefing."""
    _uhr("2027-01-12")
    s = _melder()
    m = _m({"sf": lambda: Q.melder(s, SI.NOW[0])}, to=[X.H1])
    run(m.mel_takt())
    assert X._gesendet(m) == [] and m.termin_zeile() is None
    s.modules_off = True
    s.active = lambda: False
    assert _t(m, "sf:pruef") is None and run(m.snapshot())["quellen"] == []


# ---------------------------------------------------------------- Modul 20
def _abr(reads=(), **kw):
    L = A.L
    m = L.clean_meter({"id": "z1", "art": "gas", "name": "Gaszähler", "eich": 2027, "readings": [{"t": f"{d}T10:00", "v": 100 + i} for i, d in enumerate(reads)], **kw})
    c = L.clean_contract({"id": "c1", "sparte": "gas", "beginn": "2024-04-01", "abr": "04-01", "meters": ["z1"], "periods": [{"ab": "2024-04-01", "ap": 9, "gp": 10}]})
    return {"meters": [m], "contracts": [c]}


def test_stichtag_und_eichfrist():
    _z = lambda tag, *r, **k: {t["id"]: t for t in Q.zaehler(_abr(r, **k), date.fromisoformat(tag), A.L)["termine"]}  # noqa: E731
    t = _z("2027-03-20", "2026-03-31")
    assert t["eich:z1"]["due"] == "2027-12-31" and t["stich:z1"]["due"] == "2027-03-31" and t["stich:z1"]["akt"] == "oeffnen" and t["stich:z1"]["still"]
    assert _z("2027-04-05", "2026-03-31")["stich:z1"]["due"] == "2027-03-31"            # verpasst: bleibt drei Wochen überfällig
    assert _z("2027-04-05", "2027-04-02")["stich:z1"]["due"] == "2028-03-31"            # nachgeholt
    assert _z("2027-03-29", "2027-03-28")["stich:z1"]["due"] == "2028-03-31"            # schon vorher abgelesen
    assert _z("2027-04-25", "2026-03-31")["stich:z1"]["due"] == "2028-03-31"
    assert "stich:z1" not in _z("2027-03-20", "2026-03-31", sensor="sensor.gas")       # mit Sensor liest niemand ab


def test_ablesen_geht_nur_in_modul_20():
    _uhr("2027-03-31")
    m = _m({"abr": lambda: Q.zaehler(_abr(("2026-03-31",)), T.NOW[0].date(), A.L)})
    assert _t(m, "abrechnung:stich:z1")["st"] == "due"
    assert run(m.async_done("abrechnung:stich:z1"))["err"] == "unknown"


# ---------------------------------------------------------------- Modul 21
def _teil(h, x=None, tag="2027-01-12", leben=150):
    return Q.teil_lesen(x, None if h is None else {"left_h": h, "pct": None}, leben, tag)


def test_verschleissteil_hakt_sich_selbst_ab():
    x = _teil(12)
    assert x["hist"] == [] and _teil(11, x)["hist"] == []
    y = _teil(150, x, "2027-02-01")
    assert y["hist"] == ["2027-02-01"]
    assert _teil(None, x) == x and _teil(None) is None                                    # Sensor weg: letzter Stand bleibt
    h = date(2027, 1, 12)
    t = Q.teil_termin("vacuum.r", "Rocky", "filter", "Filter", x, 1.5, h, True)
    assert t["due"] == "2027-01-20" and t["gesch"] and t["pct"] == 8 and t["akt"] == "sicher"
    assert "due" not in Q.teil_termin("vacuum.r", "Rocky", "filter", "Filter", x, None, h, False)    # noch keine zwei Wochen Fahrten: nur der Stand
    assert Q.teil_termin("vacuum.r", "Rocky", "filter", "Filter", x, 1.5, h + timedelta(days=5), True)["alt"] == "2027-01-12"
    assert Q.stunden_je_tag([{"rob": "a", "t0": 1, "t1": 7200}], "a", 10 * 86400) is None
    assert round(Q.stunden_je_tag([{"rob": "a", "t0": 1, "t1": 7201}], "a", 20 * 86400 + 1), 3) == 0.1  # zwei Stunden in 20 Tagen


def _robo(stand, knopf=True):
    """Kleiner Ersatz für Modul 21: ein Filter mit Taste zum Zurücksetzen."""
    s = {"x": None, "ruf": 0}

    def quelle():
        heute = T.NOW[0].date()
        s["x"] = _teil(stand[0], s["x"], heute.isoformat())
        s["x"]["voll"] = s["x"].get("voll") or heute.isoformat() if s["x"]["r"] <= 0 else ""
        return {"modul": "saugroboter", "name": "Saugroboter", "termine": [Q.teil_termin("vacuum.r", "Rocky", "filter", "Filter", s["x"], 1.0, heute, knopf)], "fertig": fertig}

    async def fertig(i, sicher):
        assert i == "vacuum.r:filter"
        s["x"] = {**s["x"], "ab": T.NOW[0].date().isoformat()}
        if sicher and knopf:
            s["ruf"] += 1
            stand[0] = 150
        return None
    return quelle, s


def test_saugroboter_meldung_und_erledigt():
    stand = [0]
    q, s = _robo(stand)
    _uhr("2027-01-12")
    m = _m({"rob": q}, to=[X.H1])
    run(m.mel_takt())
    d = X._gesendet(m)[0]
    assert d["title"] == "Filter wechseln: heute fällig"
    X._knopf(m, "OK", d)
    assert s["ruf"] == 0 and _t(m, "saugroboter:vacuum.r:filter")["days"] is None          # aus der Meldung heraus wird am Gerät nichts verstellt
    assert m.fremd["saugroboter:vacuum.r:filter"]["hist"] == [{"d": "2027-01-12"}]
    X._knopf(m, "OK", d)
    assert len(m.fremd["saugroboter:vacuum.r:filter"]["hist"]) == 1
    run(m.async_done("saugroboter:vacuum.r:filter", cost=12, sicher=True))
    assert s["ruf"] == 1
    t = _t(m, "saugroboter:vacuum.r:filter")
    assert t["st"] == "ok" and t["pct"] == 100 and t["hist"][-1]["cost"] == 12


def test_spaeter_und_nachhaken_wie_bei_eigenen():
    stand = [0]
    q, _s = _robo(stand)
    _uhr("2027-01-12")
    m = _m({"rob": q}, to=[X.H1])
    assert X._laeuft(m, "2027-01-12", 15) == ["2027-01-12", "2027-01-19", "2027-01-26"]
    X._knopf(m, "SP", X._gesendet(m)[-1])
    assert X._laeuft(m, "2027-01-27", 5) == ["2027-01-29"]


def _robo_echt(states, buttons=()):
    """Der echte Dienst von Modul 21 mit einem kleinen Home Assistant."""
    alt = {}

    def stub(name, **kw):
        alt[name] = sys.modules.get(name)
        x = types.ModuleType(name)
        x.__dict__.update(kw)
        sys.modules[name] = x
        return x
    try:
        for n in ("homeassistant",):
            stub(n)
        stub("homeassistant.core", Event=object, callback=lambda f: f)
        stub("homeassistant.util", dt=types.SimpleNamespace(now=lambda: T.NOW[0]))
        B = "custom_components.fenster_heizung"
        for n in ("custom_components", B, B + ".kern", B + ".module"):
            stub(n).__path__ = []
        sys.modules[B].wartung_quellen = Q

        class Basis:
            pass
        stub(B + ".modul_basis", ModulFehler=RuntimeError, FestesModul=Basis)
        stub(B + ".kern.raeume", raum_liste=lambda h, b: b)
        P = B + ".module.saugroboter"
        stub(P).__path__ = [str(ROOT / "module" / "saugroboter")]
        for n in ("logic", "manager"):
            sp = importlib.util.spec_from_file_location(f"{P}.{n}", ROOT / "module" / "saugroboter" / f"{n}.py")
            x = stub(f"{P}.{n}")
            x.__spec__, x.__file__, x.__package__ = sp, sp.origin, P
            sp.loader.exec_module(x)
        M = sys.modules[P + ".manager"]
    finally:
        for n, x in alt.items():
            sys.modules.pop(n, None)
            if x is not None:
                sys.modules[n] = x
    r = M.Modul()
    rufe = []

    async def ruf(dom, svc, data, blocking=False):
        rufe.append((dom, svc, data["entity_id"]))
    r.hass = types.SimpleNamespace(states=types.SimpleNamespace(get=lambda e: states.get(e), async_entity_ids=lambda d: ["vacuum.r"]), services=types.SimpleNamespace(async_call=ruf))
    ent = [types.SimpleNamespace(entity_id=e, translation_key=None, original_device_class=None, device_class=None) for e in (*[e for e in states if e != "vacuum.r"], *buttons)]
    r.core = types.SimpleNamespace(device_entities=lambda _e: ent)
    r.cfg, r.runs, r.teile, r._save = {"robots": {}}, [], {}, lambda *_a: None
    return r, rufe


def _st(v, einheit="h", **a):
    return types.SimpleNamespace(state=str(v), attributes={"unit_of_measurement": einheit, **a})


def test_modul_21_liest_und_setzt_zurueck():
    _uhr("2027-01-12")
    S = {"vacuum.r": _st("docked", friendly_name="Rocky"), "sensor.r_filter_time_left": _st(3), "sensor.r_main_brush_time_left": _st(0), "sensor.r_battery": _st(80, "%")}
    r, rufe = _robo_echt(S, ("button.r_reset_filter", "button.r_start"))
    m = _m({"rob": r.kern_wartung})
    f, b = _t(m, "saugroboter:vacuum.r:filter"), _t(m, "saugroboter:vacuum.r:main_brush")
    assert f["name"] == "Filter wechseln" and f["area"] == "Rocky" and f["pct"] == 2 and f["q"]["akt"] == "sicher" and f["st"] == "soon"
    assert b["st"] == "due" and b["q"]["akt"] == "ok" and "Roboter" in b["note"]
    run(m.async_done("saugroboter:vacuum.r:filter", sicher=True))
    assert rufe == [("button", "press", "button.r_reset_filter")] and run(m.async_undo("saugroboter:vacuum.r:filter"))["err"] == "nothing"
    S["sensor.r_filter_time_left"] = _st(150)
    t = _t(m, "saugroboter:vacuum.r:filter")
    assert t["pct"] == 100 and [h["d"] for h in t["hist"]] == ["2027-01-12"] and t["days"] is None
    run(m.async_done("saugroboter:vacuum.r:main_brush"))                                         # keine Taste: gilt als erledigt, bis der Rest springt
    assert _t(m, "saugroboter:vacuum.r:main_brush")["st"] == "ok" and len(rufe) == 1
    assert run(m.async_undo("saugroboter:vacuum.r:main_brush"))["ok"] and _t(m, "saugroboter:vacuum.r:main_brush")["st"] == "due"
    _uhr("2027-01-14")
    assert _t(m, "saugroboter:vacuum.r:main_brush")["days"] == -2                                 # überfällig zählt ab dem Tag, an dem er leer war
    S["sensor.r_main_brush_time_left"] = _st(300)                                                # in der App des Roboters zurückgesetzt
    assert _t(m, "saugroboter:vacuum.r:main_brush")["hist"][-1]["d"] == "2027-01-14"
    del S["sensor.r_filter_time_left"]
    assert _t(m, "saugroboter:vacuum.r:filter")["pct"] == 100


# ---------------------------------------------------------------- Gemeinsames
def test_je_modul_abschaltbar_und_neustart():
    _uhr("2027-01-12")
    s = _melder()
    q = {"sf": lambda: Q.melder(s, SI.NOW[0])}
    m = _m(q)
    run(m.async_done("sf:pruef", cost=9))
    r = run(m.async_quelle("sf", False))
    assert r["tasks"] == [] and r["quellen"] == [{"m": "sf", "n": "Melder", "an": False, "zahl": 1}]
    assert r["heft"][0]["name"] == "Melder prüfen" and r["heft"][0]["hist"][0]["cost"] == 9     # Kosten bleiben im Heft
    n = _m(q, data=m._store.saved)
    assert n.q_aus == ["sf"] and n.fremd["sf:pruef"]["hist"][0]["cost"] == 9
    run(n.async_quelle("sf", True))
    assert _t(n, "sf:pruef")["hist"][-1]["cost"] == 9
    assert [t["name"] for t in n.kosten_termine() if t["hist"]] == ["Melder prüfen"]             # für das Energiebuch


def test_eintrag_und_ereignis():
    _uhr("2027-01-12")
    s = _melder()
    m = _m({"sf": lambda: Q.melder(s, SI.NOW[0])})
    s.thist = {"binary_sensor.flur": ["2026-01-10T10:00:00+00:00"]}
    r = run(m.async_eintrag("sf:pruef", 0, "3", "alle laut"))
    t = next(t for t in r["tasks"] if t["id"] == "sf:pruef")
    assert t["hist"] == [{"d": "2026-01-10", "note": "alle laut", "cost": 3.0}] and run(m.async_eintrag("sf:pruef", 5, 1))["err"] == "unknown"
    run(m.async_done("sf:pruef", who="Ben"))
    assert any(e[0] == "fenster_heizung_wartung_erledigt" and e[1]["modul"] == "sf" and e[1]["wer"] == "Ben" for e in m.hass.bus.events)


def test_kaputte_quelle_stoert_nicht():
    _uhr("2027-01-12")

    def boese():
        raise RuntimeError("kaputt")

    async def nein(_i, _s):
        raise RuntimeError("Gerät antwortet nicht")
    m = _m({"a": boese, "b": lambda: {"modul": "saugroboter", "name": "S", "termine": [{"id": "x", "name": "Filter", "due": "2027-01-12"}, {"id": ""}, {"name": "ohne"}], "fertig": nein}, "c": lambda: "Unsinn", "d": lambda: None})
    assert [t["id"] for t in run(m.snapshot())["tasks"]] == ["saugroboter:x"]
    assert run(m.async_done("saugroboter:x"))["err"] == "quelle" and m.fremd == {}
    assert run(m.async_done("weg:nix"))["err"] == "unknown" and run(m.async_spaeter("weg:nix"))["err"] == "unknown"


def test_kern_und_raum_kennen_fremde_termine():
    _uhr("2027-01-12")
    s = _melder()
    m = _m({"sf": lambda: Q.melder(s, SI.NOW[0])})
    run(m.async_save_task({"name": "Heizung", "last": "2026-06-01", "every": 1, "unit": "y"}))
    assert [t["id"] for t in m.kern_termine()][0] == "sf:pruef" and m.kern_zusammenfassung()["due"] == 1 and run(m.snapshot())["eigene"] == 1
    assert FF.F.schluessel({"zae": None}) == ""
