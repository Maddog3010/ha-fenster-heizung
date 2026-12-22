"""Kern (Neuaufbau P1): Modul-Katalog und Stufen/Kanäle – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_kern.py"""
from __future__ import annotations

import importlib.util
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
CC = ROOT / "custom_components" / "fenster_heizung"


def _load(name: str, path: pathlib.Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


M = _load("fh_kern_module_logic", CC / "kern" / "module_logic.py")
S = _load("fh_kern_stufen_logic", CC / "kern" / "stufen_logic.py")
ST = _load("fh_stats_logic_k", CC / "stats_logic.py")

DAY = 86400000
T0 = 1_800_000_000_000


# ---------- Katalog ----------
def test_katalog_numbers_unique_and_sorted_lookup():
    nums = [v[0] for v in M.KATALOG.values()]
    assert len(nums) == len(set(nums))
    assert M.key_von_nummer(8) == "ev" and M.nummer("ev") == 8 and M.name("ev") == "Elektroauto & Wallbox"
    assert M.key_von_nummer(99) is None and M.nummer("zz") is None and M.name("zz") == ""


def test_katalog_covers_statistik_keys():
    """Jedes Kurzzeichen der Versions-Statistik steht im Katalog (sonst ginge beim Umzug ein Modul verloren)."""
    assert set(ST.MODULE_KEYS) <= set(M.KATALOG)


def test_katalog_covers_error_report_keys():
    src = (CC / "fehler_logic.py").read_text(encoding="utf-8")
    keys = re.search(r"MOD_KEYS = \(([^)]*)\)", src).group(1)
    assert set(re.findall(r'"(\w+)"', keys)) - {"ab"} <= set(M.KATALOG)   # ab = abrechnung (kurz im Bericht, siehe active_mods)


def test_katalog_matches_frontend_modules():
    """Kurzzeichen und Nummern wie in der Oberfläche (MODS in 02-konstanten.js)."""
    js = (ROOT / "frontend-src" / "parts" / "02-konstanten.js").read_text(encoding="utf-8")
    mods = next(line for line in js.splitlines() if line.startswith("const MODS ="))
    pairs = re.findall(r'\{ id: "(\w+)", n: (\d+),', mods)
    assert len(pairs) >= 15
    for key, n in pairs:
        if key == "fh":
            assert M.nummer("fh") == 1
            continue
        assert M.nummer(key) == int(n), key


def test_katalog_covers_modules_stored_in_wasser():
    """Alle Schalter in modules["on"] (wasser.py) kennt der Katalog."""
    src = (CC / "wasser.py").read_text(encoding="utf-8")
    beta = re.search(r"BETA_KEYS = \(([^)]*)\)", src).group(1)
    keys = set(re.findall(r'"(\w+)"', beta)) | {"ww", "en", "gs", "lu", "rb", "wp", "ev"}
    assert keys <= set(M.KATALOG)


# ---------- Ein/Aus ----------
def test_ist_aktiv_only_real_true():
    on = {"ww": True, "en": 1, "gs": "ja", "ev": False}
    assert M.ist_aktiv(on, "ww") is True
    assert M.ist_aktiv(on, "en") is False and M.ist_aktiv(on, "gs") is False and M.ist_aktiv(on, "ev") is False
    assert M.ist_aktiv(on, "unbekannt") is False and M.ist_aktiv(None, "ww") is False and M.ist_aktiv([], "ww") is False


def test_aktive_sorted_by_number_and_ignores_extensions():
    on = {"sp": True, "ww": True, "ev": True, "x1abc": True, "gr": True}   # Modul 0 gibt es nicht mehr
    assert M.aktive(on) == ["ww", "ev", "sp"]
    assert M.aktive(None) == [] and M.aktive("x") == []


def test_aktive_consistent_with_statistik():
    """Die Statistik meldet nur Schlüssel aus MODULE_KEYS – die Schnittmenge muss mit active_modules übereinstimmen."""
    on = {k: (i % 2 == 0) for i, k in enumerate(M.KATALOG)}
    old = set(ST.active_modules(on))
    new = set(M.aktive(on)) & set(ST.MODULE_KEYS)
    assert old == new


# ---------- Stufen ----------
def test_stufe_reicht():
    assert M.stufe_reicht("", "frei") and M.stufe_reicht("sponsor", "frei") and M.stufe_reicht("max", "sponsor")
    assert not M.stufe_reicht("", "sponsor") and not M.stufe_reicht("sponsor", "max")
    assert M.stufe_reicht(None, "frei") and M.stufe_reicht("irgendwas", "frei")


def test_darf_nutzen_hausfluss_nur_sponsor():
    assert M.KATALOG["ef"][2] == "sponsor"
    assert not M.darf_nutzen("ef", "") and M.darf_nutzen("ef", "sponsor") and M.darf_nutzen("ef", "max")
    assert M.darf_nutzen("ww", "") and not M.darf_nutzen("zz", "max")


# ---------- Kanäle ----------
def test_kanal():
    assert S.kanal("2026.11.5.9") == "stable" and S.kanal("2026.11.3") == "stable"
    assert S.kanal("2026.12.1b36") == "beta" and S.kanal("v2026.12.1b1") == "beta"
    assert S.kanal("2027.1.1n1") == "next" and S.kanal("2027.1.1n12") == "next"
    assert S.kanal("") == "stable" and S.kanal(None) == "stable"


def test_kanal_beta_wie_statistik():
    for v in ("2026.11.4b25", "2026.11.4", "2026.11.3.1"):
        assert (S.kanal(v) == "beta") == (ST.channel_of(v) == "beta")


# ---------- Zugang ----------
def test_stable_always_free():
    for tier, act in (("", False), ("sponsor", True), ("max", True)):
        assert S.zugang("2026.11.5.9", tier, act) == ""


def test_beta_like_frontend():
    v = "2026.12.1b36"
    assert S.zugang(v, "max", True) == ""
    assert S.zugang(v, "", False) == "none"
    assert S.zugang(v, "sponsor", False) == "none"  # abgelaufen
    assert S.zugang(v, "sponsor", True, T0, T0 + 1 * DAY) == "sp"
    assert S.zugang(v, "sponsor", True, T0, T0 + 3 * DAY - 1) == "sp"
    assert S.zugang(v, "sponsor", True, T0, T0 + 3 * DAY) == ""
    assert S.zugang(v, "sponsor", True, None, T0) == "sp"  # Erscheinungszeit fehlt: bleibt gesperrt
    assert S.zugang(v, "sponsor", True, T0, None) == "sp"  # Internetzeit fehlt: bleibt gesperrt


def test_next_only_max():
    v = "2027.1.1n1"
    assert S.zugang(v, "max", True) == ""
    assert S.zugang(v, "sponsor", True, T0, T0 + 30 * DAY) == "none"  # auch nach Wochen nie für Sponsor
    assert S.zugang(v, "", False) == "none"
    assert S.zugang(v, "max", False) == "none"  # Max abgelaufen


def test_restzeit():
    assert S.restzeit_ms(T0, T0) == 3 * DAY
    assert S.restzeit_ms(T0, T0 + 5 * DAY) == 0
    assert S.restzeit_ms(None, T0) == 0 and S.restzeit_ms(T0, None) == 0


# ---------- Kern-Dienst mit Attrappen (ohne Home Assistant) ----------
import types


def _load_dienst():
    try:  # nur ohne installiertes Home Assistant eine Attrappe einsetzen, ein echtes bleibt unangetastet
        import homeassistant.core  # noqa: F401
    except ImportError:
        for n in ("homeassistant", "homeassistant.core"):
            sys.modules.setdefault(n, types.ModuleType(n))
        sys.modules["homeassistant.core"].HomeAssistant = object
    pkg = types.ModuleType("fhk")
    pkg.__path__ = [str(CC)]
    sub = types.ModuleType("fhk.kern")
    sub.__path__ = [str(CC / "kern")]
    sys.modules["fhk"], sys.modules["fhk.kern"] = pkg, sub
    for rel in ("const", "kern.module_logic", "kern.stufen_logic", "kern.ueberschuss_logic", "kern.dienst"):
        _load("fhk." + rel, CC / (rel.replace(".", "/") + ".py"))
        if "." in rel:
            setattr(sys.modules["fhk.kern"], rel.split(".")[1], sys.modules["fhk." + rel])
    return sys.modules["fhk.kern.dienst"], sys.modules["fhk.const"].DOMAIN


class _Hass:
    def __init__(self, data):
        self.data = {"DOM": data}


class _Wasser:
    def __init__(self, on):
        self.modules = {"on": on}


class _Sponsor:
    def __init__(self, snap=None, boom=False):
        self.snap, self.boom = snap, boom

    def snapshot(self):
        if self.boom:
            raise RuntimeError("kaputt")
        return self.snap


def _dienst(data):
    mod, dom = _load_dienst()
    h = _Hass({})
    h.data = {dom: data}
    return mod.KernDienst(h)


def test_dienst_module_from_wasser():
    d = _dienst({"wasser": _Wasser({"sp": True, "ww": True, "ev": False})})
    assert d.modul_aktiv("sp") and d.modul_aktiv("ww") and not d.modul_aktiv("ev") and not d.modul_aktiv("zz")
    assert d.aktive_module() == ["ww", "sp"]


def test_dienst_without_wasser_or_broken():
    assert _dienst({}).aktive_module() == [] and not _dienst({}).modul_aktiv("ww")
    class Kaputt:  # kein .modules
        pass
    assert _dienst({"wasser": Kaputt()}).aktive_module() == []
    assert _dienst({"wasser": _Wasser(None)}).aktive_module() == []


def test_dienst_stufe_and_zugang():
    d = _dienst({"sponsor": _Sponsor({"active": True, "tier": "max"})})
    assert d.stufe() == ("max", True) and d.ist_max() and d.zugang("2027.1.1n1") == ""
    d = _dienst({"sponsor": _Sponsor({"active": True, "tier": "sponsor"})})
    assert d.stufe() == ("sponsor", True) and not d.ist_max()
    assert d.zugang("2027.1.1n1") == "none" and d.zugang("2026.12.1b3", T0, T0 + DAY) == "sp"
    assert d.modul_erlaubt("ef") and d.modul_erlaubt("ww")
    d = _dienst({"sponsor": _Sponsor({"active": False, "tier": "max"})})  # abgelaufen: Stufe zählt nicht
    assert d.stufe() == ("", False) and not d.modul_erlaubt("ef") and d.zugang("2027.1.1n1") == "none"


def test_dienst_sponsor_missing_or_failing_is_free_tier():
    assert _dienst({}).stufe() == ("", False)
    d = _dienst({"sponsor": _Sponsor(boom=True)})
    assert d.stufe() == ("", False) and d.modul_erlaubt("ww") and not d.modul_erlaubt("ef")


# ---------- Fähigkeiten-Register ----------
F = _load("fh_kern_faehigkeiten", CC / "kern" / "faehigkeiten_logic.py")


def test_register_names():
    assert F.gueltig("preis.aktuell") and F.gueltig("modul.aktiv") and F.gueltig("raum.flaeche_m2")
    assert not F.gueltig("preis") and not F.gueltig("Preis.aktuell") and not F.gueltig("") and not F.gueltig(None)
    assert F.ohne_fragezeichen("anwesenheit.personen?") == ("anwesenheit.personen", True)
    assert F.ohne_fragezeichen("preis.aktuell") == ("preis.aktuell", False)


def test_register_rank_and_first_value_wins():
    r = F.Register()
    assert r.anbieten("preis.aktuell", "tibber", lambda: 21.0, rang=5)
    assert r.anbieten("preis.aktuell", "haus", lambda: 30.0, rang=1)
    a = r.frage("preis.aktuell")
    assert a.ok and a.wert == 21.0 and a.anbieter == "tibber"
    assert r.anbieter("preis.aktuell") == ["tibber", "haus"]


def test_register_falls_through_none_and_errors():
    r = F.Register()
    def boom():
        raise RuntimeError("x")
    r.anbieten("preis.aktuell", "a", boom, rang=9)
    r.anbieten("preis.aktuell", "b", lambda: None, rang=5)
    r.anbieten("preis.aktuell", "c", lambda: 28.4, rang=1)
    a = r.frage("preis.aktuell")
    assert a.ok and a.wert == 28.4 and a.anbieter == "c"
    r.zurueckziehen("c")
    a = r.frage("preis.aktuell")
    assert not a.ok and a.fehler  # a: Fehler, b: None


def test_register_no_provider_and_invalid():
    r = F.Register()
    assert not r.frage("preis.aktuell").ok and r.frage("preis.aktuell").fehler == "kein Anbieter"
    assert not r.anbieten("falsch", "x", lambda: 1) and not r.anbieten("a.b", "", lambda: 1) and not r.anbieten("a.b", "x", 5)


def test_register_args_passed_and_replace():
    r = F.Register()
    r.anbieten("preis.aktuell", "p", lambda sparte="strom": f"alt-{sparte}")
    r.anbieten("preis.aktuell", "p", lambda sparte="strom": f"neu-{sparte}")  # ersetzt
    assert r.anbieter("preis.aktuell") == ["p"] and r.frage("preis.aktuell", sparte="gas").wert == "neu-gas"


def test_register_condition():
    r = F.Register()
    erlaubt = {"v": False}
    r.anbieten("koordinator.verteilung", "kern", lambda: {"ok": 1}, bedingung=lambda: erlaubt["v"])
    assert not r.vorhanden("koordinator.verteilung") and not r.frage("koordinator.verteilung").ok
    erlaubt["v"] = True
    assert r.frage("koordinator.verteilung").wert == {"ok": 1}
    r.anbieten("x.y", "z", lambda: 1, bedingung=lambda: 1 / 0)  # kaputte Bedingung = nicht erlaubt
    assert not r.vorhanden("x.y")


def test_register_pruefe_braucht():
    r = F.Register()
    r.anbieten("preis.aktuell", "preisdienst", lambda: 1)
    p = r.pruefe(["preis.aktuell", "pv.ueberschuss", "anwesenheit.personen?"])
    assert p == {"ok": False, "fehlt": ["pv.ueberschuss"], "optional_fehlt": ["anwesenheit.personen"]}
    assert r.pruefe(["preis.aktuell"])["ok"] and r.pruefe([])["ok"]


def test_register_zurueckziehen_and_liste():
    r = F.Register()
    r.anbieten("a.b", "m1", lambda: 1)
    r.anbieten("a.c", "m1", lambda: 1)
    r.anbieten("a.c", "m2", lambda: 1, rang=3)
    assert r.liste() == {"a.b": ["m1"], "a.c": ["m2", "m1"]}
    assert r.zurueckziehen("m1") == 2 and r.liste() == {"a.c": ["m2"]}
    assert r.zurueckziehen("unbekannt") == 0


# ---------- Dienst: Register, Version, next ----------
def test_dienst_builtin_capabilities():
    d = _dienst({"wasser": _Wasser({"ww": True}), "sponsor": _Sponsor({"active": True, "tier": "sponsor"})})
    assert d.register.frage("modul.aktiv", "ww").wert is True and d.register.frage("modul.aktiv", "ev").wert is False
    assert d.register.frage("stufe.aktuell").wert == "sponsor"
    assert d.register.vorhanden("preis.aktuell")
    assert _dienst({}).register.frage("stufe.aktuell").wert == "frei"


def test_dienst_next_erlaubt():
    mod, _ = _load_dienst()
    d = _dienst({"sponsor": _Sponsor({"active": True, "tier": "sponsor"})})
    d.version = "2026.12.1b36"
    assert d.next_erlaubt()  # kein next-Kanal: nichts zu sperren
    d.version = "2027.1.1n1"
    assert not d.next_erlaubt()  # Sponsor reicht nicht
    d = _dienst({"sponsor": _Sponsor({"active": True, "tier": "max"})})
    d.version = "2027.1.1n1"
    assert d.next_erlaubt()
    d.register.anbieten("koordinator.verteilung", "kern", lambda: {"x": 1}, bedingung=d.next_erlaubt)
    assert d.register.vorhanden("koordinator.verteilung")
    d.version = "2027.1.1n1"
    d2 = _dienst({"sponsor": _Sponsor({"active": False, "tier": "max"})})  # Max abgelaufen
    d2.version = "2027.1.1n1"
    d2.register.anbieten("koordinator.verteilung", "kern", lambda: {"x": 1}, bedingung=d2.next_erlaubt)
    assert not d2.register.vorhanden("koordinator.verteilung")


def test_manifest_version(tmp_path):
    mod, _ = _load_dienst()
    p = tmp_path / "manifest.json"
    p.write_text('{"version": "2026.12.1b36"}', encoding="utf-8")
    assert mod.manifest_version(p) == "2026.12.1b36"
    assert mod.manifest_version(tmp_path / "fehlt.json") == ""
    p.write_text("kaputt", encoding="utf-8")
    assert mod.manifest_version(p) == ""
    assert mod.manifest_version() != ""  # echte manifest.json


# ---------- Überschuss-Probelauf: Anschluss mit Attrappen ----------
class _St:
    def __init__(self, state, unit=None):
        self.state, self.attributes = state, ({"unit_of_measurement": unit} if unit else {})


class _States:
    def __init__(self, m):
        self.m = m

    def get(self, eid):
        return self.m.get(eid)


class _Gen:
    def __init__(self, pv):
        self.data = {"pv": pv}


class _WW:
    def __init__(self, rod_on, watt=2000, rod="switch.stab", pv_on=True):
        self.cfg = {"ent": {"rod": rod}, "pv": {"on": pv_on, "watt": watt}}
        self._on = rod_on

    def _is_on(self, eid):
        return self._on


def _ueb_dienst(states, data):
    mod, dom = _load_dienst()
    h = _Hass({})
    h.data = {dom: data}
    h.states = _States(states)
    return mod.KernDienst(h)


def test_ueberschuss_rod_and_export():
    d = _ueb_dienst({"sensor.netz": _St("1.5", "kW")}, {"general": _Gen({"sensor": "sensor.netz", "sign": "export"}), "wasser": _WW(False)})
    p = d.ueberschuss()
    assert p["frei"] == 1500 and p["zeilen"][0]["soll"] is False and p["konflikte"] == []   # 2000 W passen nicht in 1500 W
    d = _ueb_dienst({"sensor.netz": _St("2500")}, {"general": _Gen({"sensor": "sensor.netz", "sign": "export"}), "wasser": _WW(False)})
    p = d.ueberschuss()
    assert p["zeilen"][0]["soll"] is True and [k["art"] for k in p["konflikte"]] == ["frei"]
    assert p["angeschlossen"] == ["heizer", "ww"] and p["offen"] == ["entfeuchter", "wallbox"]


def test_ueberschuss_without_sensor_or_modules():
    d = _ueb_dienst({}, {})
    assert d.ueberschuss()["frei"] is None
    d = _ueb_dienst({"sensor.netz": _St("unavailable")}, {"general": _Gen({"sensor": "sensor.netz"}), "wasser": _WW(True)})
    assert d.ueberschuss()["frei"] is None
    d = _ueb_dienst({"sensor.netz": _St("100")}, {"general": _Gen({"sensor": "sensor.netz", "sign": "export"}), "wasser": _WW(True, pv_on=False)})
    assert d.ueberschuss()["zeilen"] == []   # Heizstab ohne PV-Regel zählt nicht


def test_ueberschuss_tick_always_reports_status():
    import asyncio

    msgs = []
    fake = types.ModuleType("fhk.diag")
    fake.diag_log = lambda hass, level, msg, entity=None, room=None: msgs.append((room, msg))
    sys.modules["fhk.diag"] = fake
    try:
        d = _ueb_dienst({}, {})                        # kein Sensor
        asyncio.run(d._ueb_tick()); asyncio.run(d._ueb_tick())
        assert len(msgs) == 1 and "Netz-Sensor" in msgs[0][1] and msgs[0][0] == "Kern"
        msgs.clear()
        d = _ueb_dienst({"sensor.netz": _St("500")}, {"general": _Gen({"sensor": "sensor.netz", "sign": "export"})})   # Sensor, aber kein Verbraucher
        asyncio.run(d._ueb_tick())
        assert len(msgs) == 1 and "kein Elektroheizer" in msgs[0][1]
        msgs.clear()
        gen = _Gen({"sensor": "sensor.netz", "sign": "export"})
        d = _ueb_dienst({"sensor.netz": _St("3000")}, {"general": gen, "wasser": _WW(True)})   # läuft und passt: stimmt überein
        asyncio.run(d._ueb_tick()); asyncio.run(d._ueb_tick())
        assert len(msgs) == 1 and "stimmt mit dem Betrieb überein" in msgs[0][1]
        msgs.clear()
        d = _ueb_dienst({"sensor.netz": _St("2500")}, {"general": gen, "wasser": _WW(False)})   # reicht, läuft aber nicht
        asyncio.run(d._ueb_tick())
        assert len(msgs) == 1 and "läuft nicht" in msgs[0][1]
    finally:
        sys.modules.pop("fhk.diag", None)
