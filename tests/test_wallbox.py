"""Tests für Modul 8 (Wallbox) ohne Home Assistant.

Ausführen: python3 -m pytest tests  oder  python3 tests/test_wallbox.py
Geprüft werden die reinen Rechenfunktionen: Regelung, Phasen, Hausanschluss-Schutz, Ladeplan, Statistik,
Datenmodell je Fahrzeug mit Übernahme und der Adapter für Wallboxen über Home Assistant.
"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
from datetime import date, datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _mod(name: str):
    key = f"fh_{name}"
    if key in sys.modules:
        return sys.modules[key]
    spec = importlib.util.spec_from_file_location(key, ROOT / f"{name}.py")
    m = importlib.util.module_from_spec(spec)
    sys.modules[key] = m
    spec.loader.exec_module(m)
    return m


C = _mod("wallbox_calc")
P = _mod("wallbox_plan")
A = _mod("wallbox_adapter")
TZ = timezone(timedelta(hours=1))
NOW = datetime(2026, 11, 13, 12, 0, tzinfo=TZ)


def cfg(**kw):
    return C.clean_wb({"enabled": True, **kw})


def mem():
    return {"above_since": None, "below_since": None, "ph_change_ts": None, "ph_set": None, "chg_ts": None, "done_since": None}


# ---- Regelung
def test_off_mode_never_charges():
    w = C.decide(cfg(mode="off"), {"car": 2, "surplus_w": 9000}, mem(), 0, NOW)
    assert w["frc"] == 1 and w["state"] == "aus"


def test_pv_waits_for_on_delay_then_charges():
    c, m = cfg(mode="pv", onMin=1, ph="3"), mem()
    w = C.decide(c, {"car": 3, "surplus_w": 6000, "cur_ph": None}, m, 1000, NOW)
    assert w["frc"] == 1 and w["state"] == "wartet"
    w = C.decide(c, {"car": 3, "surplus_w": 6000, "cur_ph": None}, m, 1061, NOW)
    assert w["frc"] == 2 and w["amp"] == 8 and w["psm"] == 2


def test_pv_stops_after_off_delay():
    c, m = cfg(mode="pv", offMin=3, ph="1"), mem()
    w = C.decide(c, {"car": 2, "surplus_w": 300, "cur_ph": 1}, m, 1000, NOW)
    assert w["frc"] == 2 and w["amp"] == c["minA"]
    w = C.decide(c, {"car": 2, "surplus_w": 300, "cur_ph": 1}, m, 1181, NOW)
    assert w["frc"] == 1


def test_timer_for_start_and_stop_countdown():
    """v0.9 Build 4: Restzeit bis Start bzw. Stopp für den Überschuss-Balken."""
    c, m = cfg(mode="pv", onMin=1, offMin=3, ph="3"), mem()
    w = C.decide(c, {"car": 3, "surplus_w": 6000, "cur_ph": None}, m, 1000, NOW)
    w = C.decide(c, {"car": 3, "surplus_w": 6000, "cur_ph": None}, m, 1020, NOW)
    assert w["timer"] == {"k": "start", "left": 40, "tot": 60}
    m = mem()
    C.decide(c, {"car": 2, "surplus_w": 300, "cur_ph": 1}, m, 1000, NOW)
    w = C.decide(c, {"car": 2, "surplus_w": 300, "cur_ph": 1}, m, 1100, NOW)
    assert w["timer"]["k"] == "stop" and w["timer"]["left"] == 80
    w = C.decide(c, {"car": 2, "surplus_w": 6000, "cur_ph": 3}, m, 1110, NOW)
    assert "timer" not in w


def test_limit_reached_stops():
    w = C.decide(cfg(mode="now", limit=80), {"car": 2, "soc": 81}, mem(), 0, NOW)
    assert w["state"] == "limit" and w["frc"] == 1


def test_minpv_keeps_minimum_current():
    w = C.decide(cfg(mode="minpv"), {"car": 2, "surplus_w": 0}, mem(), 0, NOW)
    assert w["frc"] == 2 and w["amp"] == 6


def test_battery_first_blocks_surplus():
    w = C.decide(cfg(mode="pv", onMin=0), {"car": 3, "surplus_w": 8000, "bat_ok": False}, mem(), 0, NOW)
    assert w["frc"] == 1 and "Hausbatterie" in w["reason"]


def test_phases_auto_hysteresis():
    c = cfg(ph="auto", minA=6)
    need3 = 230 * 3 * 6
    assert C.phases_for(c, need3 * 1.05, None) == 1
    assert C.phases_for(c, need3 * 1.15, None) == 3
    assert C.phases_for(c, need3 * 0.97, 3) == 3
    assert C.phases_for(c, need3 * 0.9, 3) == 1


def test_commands_only_changes():
    assert C.commands({"frc": 2, "amp": 10, "psm": 2}, {"frc": 2, "amp": 10, "psm": 2}) == {}
    assert C.commands({"frc": 2, "amp": 12, "psm": 2}, {"frc": 2, "amp": 10, "psm": 1}) == {"amp": 12, "psm": 2}
    assert C.commands({"frc": 1, "amp": 6, "psm": 2}, {"frc": 2, "amp": 10, "psm": 2}) == {"frc": 1}


def test_guard_limit():
    r = C.guard_limit({"maxA": 35}, grid_import_w=230 * 3 * 30 + 230 * 3 * 10, wb_w=230 * 3 * 10, phases=3)
    assert r["house_a"] == 30.0 and r["wb_a"] == 10.0 and r["allowed_a"] == 5


def test_max_current_up_to_32a():
    c = C.clean_wb({"minA": 6, "maxA": 32})
    assert c["maxA"] == 32
    assert C.clean_wb({"maxA": 40})["maxA"] == 32


# ---- Ladeplan
def slots(n=36):
    out = []
    for i in range(n):
        t = NOW + timedelta(hours=i)
        h = t.hour
        pv = max(0.0, 5 - abs(h - 13)) if 8 <= h <= 17 else 0.0
        out.append({"t": t, "h": 1.0, "pv": pv, "price": 30.0 if 17 <= h <= 20 else 20.0 if 1 <= h <= 5 else 26.0, "level": None, "est": False})
    return out


def test_plan_sun_first_then_cheap():
    o = {"strat": "mix", "target": 80, "soc": 40, "cap": 50, "until": "07:00", "pmax": 11.0, "minkw": 1.4, "rank": "price"}
    R = P.plan_calc(slots(), NOW, o)
    assert abs(R["need"] - 20.0) < 1e-6
    assert abs(sum(R["sel"].values()) - 20.0) < 1e-6
    assert R["plan"]["cost"] <= R["imm"]["cost"]
    assert R["left"] == 0


def test_plan_mix_prefers_partly_sunny_hour_for_small_need():
    """Wenig Bedarf: eine Stunde mit etwas Sonne ist günstiger als die billigste Nachtstunde ohne Sonne."""
    sl = [{"t": NOW + timedelta(hours=i), "h": 1.0, "pv": 4.3 if i == 0 else 0.0, "price": 25.8 if i == 0 else 30.0 if i < 10 else 12.9, "level": None, "est": False} for i in range(20)]
    o = {"strat": "mix", "target": 80, "soc": 62, "cap": 43.2, "until": "07:00", "pmax": 11.0, "minkw": 1.4, "rank": "price"}
    R = P.plan_calc(sl, NOW, o)
    assert list(R["sel"]) == [0] and R["plan"]["cost"] <= R["imm"]["cost"] + 1e-9


def test_plan_only_sun_leaves_rest():
    o = {"strat": "sun", "target": 100, "soc": 0, "cap": 77, "until": "07:00", "pmax": 11.0, "minkw": 1.4, "rank": "price"}
    R = P.plan_calc(slots(), NOW, o)
    assert R["left"] > 0
    assert all(slots()[i]["pv"] >= 1.4 for i in R["sel"])


def test_plan_mode_goal_reached():
    o = {"strat": "mix", "target": 50, "soc": 60, "cap": 50, "until": "07:00", "pmax": 11.0, "minkw": 1.4, "rank": "price"}
    R = P.plan_calc(slots(), NOW, o)
    assert P.plan_mode(slots(), R, NOW, o)["state"] == "fertig"


def test_add_energy_splits_sun_and_grid():
    st = P.clean_stats(None)
    P.add_energy(st, NOW, 3600, 6000, 4000, 30.0, "Dolphin")
    d = st["days"][NOW.date().isoformat()]
    assert abs(d["pv"] - 4.0) < 1e-6 and abs(d["grid"] - 2.0) < 1e-6 and abs(d["cost"] - 0.6) < 1e-6


def test_estimate_soc_with_losses():
    st = P.clean_stats(None)
    P.est_set(st, "v1", 40, NOW)
    P.est_add(st, "v1", 10.0, 50.0)  # 10 kWh × 90 % / 50 kWh = 18 %
    assert abs(st["est"]["v1"]["soc"] - 58.0) < 1e-6
    P.est_add(st, "v1", 100.0, 50.0)
    assert st["est"]["v1"]["soc"] == 100.0
    assert P.clean_stats(st)["est"]["v1"]["soc"] == 100.0


def test_km_per_vehicle_without_jump():
    st = P.clean_stats({"odo": 18000})
    P.add_km(st, NOW, 18010, "v1", "Dolphin")       # Übernahme des alten Kilometerstands
    P.add_km(st, NOW, 52000, "v2", "Golf")          # anderes Auto: kein Sprung
    P.add_km(st, NOW, 52025, "v2", "Golf")
    d = st["days"][NOW.date().isoformat()]
    assert d["km"] == 35 and d["veh"]["Dolphin"]["km"] == 10 and d["veh"]["Golf"]["km"] == 25


def test_session_close_returns_session_with_card():
    st = P.clean_stats(None)
    P.session_tick(st, NOW, True, 7000)
    P.add_energy(st, NOW, 3600, 7000, 7000, 30.0, "Dolphin", "Karte Tobias")
    assert P.session_tick(st, NOW + timedelta(minutes=1), False, 0) is None
    assert P.session_tick(st, NOW + timedelta(minutes=5), False, 0) is None  # ohne Stecker-Info: 10 Minuten Pause gehören dazu
    done = P.session_tick(st, NOW + timedelta(minutes=11), False, 0)
    assert done["card"] == "Karte Tobias" and abs(done["kwh"] - 7.0) < 1e-6 and st["sessions"][0] is done


def test_session_keeps_odometer_of_first_and_last_reading():
    st = P.clean_stats(None)
    P.session_tick(st, NOW, True, 7000, None, 16100.0)
    P.add_energy(st, NOW, 3600, 7000, 7000, 30.0, "Dolphin", "")
    P.session_tick(st, NOW + timedelta(minutes=1), True, 7000, None, None)        # Sensor ohne Wert: letzter Stand bleibt
    P.session_tick(st, NOW + timedelta(minutes=5), False, 0, None, 16105.0)       # Auto wacht nach dem Laden auf
    done = P.session_tick(st, NOW + timedelta(minutes=11), False, 0, None, 16105.0)
    assert done["odo0"] == 16100.0 and done["odo"] == 16105.0
    st2 = P.clean_stats(st)  # überlebt Speichern und Laden
    assert st2["sessions"][0]["odo"] == 16105.0 and st2["sessions"][0]["odo0"] == 16100.0
    st3 = P.clean_stats(None)
    P.session_tick(st3, NOW, True, 7000)           # ohne Kilometer-Sensor wie bisher
    P.add_energy(st3, NOW, 3600, 7000, 7000, 30.0, "Dolphin", "")
    d3 = P.session_tick(st3, NOW + timedelta(minutes=11), False, 0)
    assert "odo" not in d3 and "odo0" not in d3


def test_discarded_odometer_jump_is_remembered_and_cleared_by_correction():
    st = P.clean_stats(None)
    P.add_km(st, NOW, 3229.0, "v1", "BYD")
    later = NOW + timedelta(days=1)
    P.add_km(st, later, 16229.0, "v1", "BYD")                      # +13000 km an einem Tag: nicht zählen
    assert sum(d["km"] for d in st["days"].values()) == 0
    j = P.stats_view(st).get("odojump")
    assert j and j["from"] == 3229.0 and j["to"] == 16229.0 and j["v"] == "BYD"
    assert P.clean_stats(st)["odojump"] == st["odojump"]            # überlebt Speichern und Laden
    P.add_km(st, later + timedelta(days=1), 16300.0, "v1", "BYD")  # danach wird normal weitergezählt
    assert abs(sum(d["km"] for d in st["days"].values()) - 71.0) < 1e-6
    rows = [(later.date() - timedelta(days=300), 88.0), (later.date(), 16229.0)]
    assert P.odo_history(st, "BYD", rows, later.date() + timedelta(days=1), only=True)["ok"] is True
    assert "odojump" not in st and "odojump" not in P.stats_view(st)


def test_home_battery_is_not_surplus_for_the_car():
    assert C.surplus_adj(5000, 0, 3000, True, False) == 2000       # Akku gibt 3 kW ab: nur 2 kW echter Überschuss
    assert C.surplus_adj(5000, 0, 3000, False, False) == 5000
    assert C.surplus_adj(1000, 2500, 0, True, True) == 3500        # Auto zuerst: was der Akku lädt, darf ins Auto
    assert C.surplus_adj(None, 0, 0, True, False) is None
    assert C.bat_split("one", "charge", -1200, None, None) == (0, 1200)
    assert C.bat_split("one", "discharge", -1200, None, None) == (1200, 0)
    assert C.bat_split("two", "charge", None, 800, 0) == (800, 0)


def test_dimming_14a():
    assert C.dim_amp(4.2, 3) == 6 and C.dim_amp(4.2, 1) == 18 and C.dim_amp(11, 3) == 15


# ---- Fahrzeuge (Schema 2)
LEGACY = {"brand": "BYD", "model": "Dolphin Surf", "body": "kompakt", "color": "white", "ent": {"soc": "sensor.dolphin_soc", "odo": "sensor.dolphin_km", "range": "", "plug": "binary_sensor.plug"}}


def test_migrate_creates_vehicle_with_same_mode():
    c, txt = C.migrate_v2(C.clean_wb({"mode": "minpv", "limit": 90, "pvSrc": "forecast"}), LEGACY)
    v = c["vehicles"][0]
    assert v["name"] == "BYD Dolphin Surf" and v["mode"] == "minpv" and v["limit"] == 90
    assert v["ent"]["soc"] == "sensor.dolphin_soc" and v["body"] == "kompakt" and v["color"] == "white"
    assert c["defVeh"] == v["id"] and c["vs"] == 2 and c["pvSrc"] == "auto" and "angelegt" in txt


def test_migrate_fills_first_vehicle_without_changing_card_logic():
    raw = C.clean_wb({"vehicles": [{"id": "a1", "name": "Golf", "ids": [3]}, {"id": "b2", "name": "Zoe", "ids": [4]}]})
    c, txt = C.migrate_v2(raw, LEGACY)
    assert c["vehicles"][0]["ent"]["soc"] == "sensor.dolphin_soc" and c["vehicles"][1]["ent"]["soc"] == ""
    assert c["defVeh"] == "" and "übernommen" in txt


def test_migrate_without_legacy_only_bumps_schema():
    c, txt = C.migrate_v2(C.clean_wb({}), {})
    assert c["vs"] == 2 and c["vehicles"] == [] and txt == ""


def test_resolve_who_default_vehicle_and_lock():
    c = C.clean_wb({"vehicles": [{"id": "v1", "name": "Dolphin", "ids": [1], "mode": "pv"}], "defVeh": "v1"})
    w = C.resolve_who(c, None)
    assert w["id"] == "v1" and w["card"] is None and w["auto"]
    assert C.resolve_who({**c, "lock": True}, None) is None
    assert C.resolve_who(c, 7)["kind"] == "guest"


def test_vehicle_fields_are_cleaned():
    v = C.clean_vehicles([{"id": "v1", "name": "<b>X</b>", "cap": "43,2", "body": "rakete", "ent": {"soc": "sensor.x", "odo": "kein sensor"}}])[0]
    assert v["name"] == "bX/b" and v["cap"] == 43.2 and v["body"] == "limousine" and v["ent"] == {"soc": "sensor.x", "odo": "", "range": ""}


# ---- Wallbox über Home Assistant
def test_wbx_ready():
    assert not C.wbx_ready(C.clean_wb({}))
    assert C.wbx_ready(C.clean_wb({"ip": "192.168.1.45"}))
    assert C.wbx_ready(C.clean_wb({"wbx": {"kind": "ha", "ent": {"switch": "switch.easee_laden"}}}))
    assert not C.wbx_ready(C.clean_wb({"wbx": {"kind": "ha", "ent": {"power": "sensor.p"}}}))


def test_status_texts():
    cases = {"disconnected": 1, "awaiting_start": 3, "charging": 2, "completed": 4, "ready_to_charge": 3, "Available": 1, "SuspendedEV": 3,
             "Finishing": 4, "Laden": 2, "Nicht angesteckt": 1, "Fully charged": 4, "error": 5, "Pending": None}
    for t, want in cases.items():
        assert A.car_from_text(t) == want, t


def test_derive_car_from_plug_and_power():
    assert A.derive_car(None, False, 0, True) == 1
    assert A.derive_car(None, True, 0, False) == 3
    assert A.derive_car(None, True, 7000, True) == 2
    assert A.derive_car("ready_to_charge", True, 5000, True) == 2


def test_phase_options():
    assert A.phase_option(["1-phasig", "3-phasig", "Automatisch"], 1) == "1-phasig"
    assert A.phase_option(["Single phase", "Three phase"], 3) == "Three phase"
    assert A.phase_option(["Auto"], 3) is None


def test_guess_roles_easee_like():
    ents = [
        {"eid": "switch.easee_is_enabled", "name": "Easee Laden aktiviert", "unit": "", "dc": "", "num": False},
        {"eid": "switch.easee_smart_charging", "name": "Easee Smart Charging", "unit": "", "dc": "", "num": False},
        {"eid": "number.easee_dynamic_charger_limit", "name": "Easee Dynamisches Ladelimit", "unit": "A", "dc": "current", "num": True},
        {"eid": "sensor.easee_power", "name": "Easee Leistung", "unit": "kW", "dc": "power", "num": True},
        {"eid": "sensor.easee_status", "name": "Easee Status", "unit": "", "dc": "enum", "num": False},
        {"eid": "sensor.easee_session_energy", "name": "Easee Energie Ladevorgang", "unit": "kWh", "dc": "energy", "num": True},
        {"eid": "sensor.easee_lifetime_energy", "name": "Easee Gesamtenergie", "unit": "kWh", "dc": "energy", "num": True},
    ]
    g = A.guess_roles(ents)
    assert g["switch"] == "switch.easee_is_enabled"
    assert g["current"] == "number.easee_dynamic_charger_limit"
    assert g["power"] == "sensor.easee_power"
    assert g["status"] == "sensor.easee_status"
    assert g["energy"] == "sensor.easee_session_energy" and g["total"] == "sensor.easee_lifetime_energy"


def test_ha_view_reads_states():
    wbx = C.clean_wbx({"kind": "ha", "plat": "easee", "ph": 3, "ent": {"switch": "switch.a", "current": "number.b"}})
    st = {"switch": ("on", {}), "current": ("10.0", {}), "power": ("6.9", {"unit_of_measurement": "kW"}), "status": ("charging", {}),
          "plug": None, "phase": None, "energy": ("4.2", {"unit_of_measurement": "kWh"}), "total": None}
    r = A.ha_view(st, wbx)
    assert r["info"]["car"] == 2 and r["info"]["power"] == 6900 and r["info"]["phases"] == 3 and r["info"]["session_wh"] == 4200
    assert r["cur"] == {"frc": 2, "amp": 10, "psm": 2} and r["info"]["ctrl"] and r["info"]["type"] == "Easee"


def test_manual_change_grace_for_ha():
    last = {"frc": 2, "amp": 10}
    assert not A.manual_change(last, {"frc": 1, "amp": 10}, "ha", set_ts=1000, now_ts=1030)
    assert A.manual_change(last, {"frc": 1, "amp": 10}, "ha", set_ts=1000, now_ts=1200)
    assert not A.manual_change(last, {"frc": 2, "amp": 10.4}, "ha", set_ts=0, now_ts=1200)
    assert A.manual_change(last, {"frc": 1, "amp": 10}, "goe", set_ts=1000, now_ts=1001)


class _St:
    def __init__(self, state, attrs=None):
        self.state, self.attributes = state, attrs or {}


class _Hass:
    def __init__(self, states):
        self.calls = []
        hs = self

        class S:
            def get(self, e):
                return states.get(e)

        class Svc:
            async def async_call(self, d, s, data, blocking=False):
                hs.calls.append((d, s, data))

        self.states, self.services = S(), Svc()


def test_ha_adapter_commands():
    hass = _Hass({"switch.w": _St("off"), "number.i": _St("6", {"min": 6, "max": 16}), "select.p": _St("1-phasig", {"options": ["1-phasig", "3-phasig"]})})
    ad = A.HaAdapter(hass, C.clean_wbx({"kind": "ha", "ent": {"switch": "switch.w", "current": "number.i", "phase": "select.p"}}))
    asyncio.run(ad.set({"frc": 2, "amp": 20, "psm": 2}, 16))
    assert ("select", "select_option", {"entity_id": "select.p", "option": "3-phasig"}) in hass.calls
    assert ("number", "set_value", {"entity_id": "number.i", "value": 16.0}) in hass.calls  # auf das Maximum der Entität begrenzt
    assert hass.calls[-1] == ("switch", "turn_on", {"entity_id": "switch.w"})
    hass.calls.clear()
    asyncio.run(ad.set({"frc": 1}, 16))
    assert hass.calls == [("switch", "turn_off", {"entity_id": "switch.w"})]


def test_ha_adapter_without_switch_cannot_stop():
    hass = _Hass({"number.i": _St("6")})
    ad = A.HaAdapter(hass, C.clean_wbx({"kind": "ha", "ent": {"current": "number.i"}}))
    try:
        asyncio.run(ad.set({"frc": 1}, 16))
        raise AssertionError("hätte einen Fehler melden müssen")
    except A.WallboxError:
        pass


def _night(st, start, kwh, before, ct, card="", veh="BYD", pv=0.0):
    """Ladung mit „before“ kWh vor und dem Rest nach Mitternacht buchen (Tageswerte wie add_energy, Ladung in der Liste)."""
    a = datetime.fromisoformat(start)
    for day, k in ((a.date(), before), (a.date() + timedelta(days=1), kwh - before)):
        if k > 0:
            d, g = P._day(st, day.isoformat()), k * (1 - pv)
            d["pv"] += k * pv
            d["grid"] += g
            d["cost"] += g * ct / 100
            d["full"] += k * ct / 100
            v = d["veh"].setdefault(veh, {"kwh": 0.0, "cost": 0.0})
            v["kwh"] += k
            v["cost"] += g * ct / 100
    st["sessions"].insert(0, {"start": start, "min": 500.0 if before < kwh else 60.0, "veh": veh, "kwh": kwh, "pv": round(kwh * pv, 3), "cost": round(kwh * (1 - pv) * ct / 100, 4)})


def _msum(rows, m, f):
    return sum(f(r) for r in rows if r["d"].startswith(m))


def test_stats_month_matches_list_over_midnight():
    """Meldung 16.12.2026: Kachel 79,59 €, Summe der Liste 68,89 € – die Nachtladung vom 30.11. zählte im Dezember."""
    st = P.clean_stats({})
    _night(st, "2026-11-30T20:40:00+01:00", 28.3, 0.0, 37.8)
    _night(st, "2026-12-01T17:16:00+01:00", 19.9, 0.2, 37.3)
    _night(st, "2026-12-05T13:18:00+01:00", 3.7, 3.7, 37.0, pv=0.99)
    _night(st, "2026-12-12T10:13:00+01:00", 11.4, 11.4, 38.7, pv=0.04)
    _night(st, "2026-12-12T21:54:00+01:00", 10.0, 1.6, 33.3)
    _night(st, "2026-12-13T21:41:00+01:00", 13.9, 0.1, 37.2)
    P._day(st, "2026-12-01")["km"] = 62.0
    v = P.stats_view(st)
    dec = [s for s in v["sessions"] if s["start"].startswith("2026-12")]
    assert round(_msum(v["days"], "2026-12", lambda r: r["cost"]) - sum(s["cost"] for s in dec), 2) == 10.7  # so war es vorher
    for m in ("2026-11", "2026-12"):
        ses = [s for s in v["sessions"] if s["start"].startswith(m)]
        assert abs(_msum(v["sdays"], m, lambda r: r["cost"]) - sum(s["cost"] for s in ses)) < 0.005
        assert abs(_msum(v["sdays"], m, lambda r: r["pv"] + r["grid"]) - sum(s["kwh"] for s in ses)) < 0.01
        assert abs(_msum(v["sdays"], m, lambda r: r["pv"]) - sum(s["pv"] for s in ses)) < 0.01
        assert abs(_msum(v["sdays"], m, lambda r: r["veh"].get("BYD", {}).get("kwh", 0)) - sum(s["kwh"] for s in ses)) < 0.01
    tot = lambda rows, f: sum(r[f] for r in rows)  # noqa: E731 – insgesamt geht nichts verloren
    for f in ("pv", "grid", "cost", "full", "km"):
        assert abs(tot(v["days"], f) - tot(v["sdays"], f)) < 0.02, f
    assert next(r for r in v["sdays"] if r["d"] == "2026-12-01")["km"] == 62.0


def test_stats_by_start_keeps_unlisted_energy_and_storage():
    """Energie ohne Ladung bleibt an ihrem Tag; die gespeicherten Tageswerte ändern sich durch die Ansicht nicht."""
    import copy
    st = P.clean_stats({})
    _night(st, "2026-12-01T21:00:00+01:00", 10.0, 3.0, 30.0)
    d = P._day(st, "2026-12-02")
    d["grid"] += 5.0
    d["cost"] += 2.0
    d["full"] += 2.0
    d["veh"]["BYD"]["kwh"] += 5.0
    d["veh"]["BYD"]["cost"] += 2.0
    old = copy.deepcopy(st)
    s = {r["d"]: r for r in P.stats_view(st)["sdays"]}
    assert st == old
    assert (s["2026-12-01"]["grid"], s["2026-12-01"]["cost"]) == (10.0, 3.0)
    assert (s["2026-12-02"]["grid"], s["2026-12-02"]["cost"], s["2026-12-02"]["veh"]["BYD"]["kwh"]) == (5.0, 2.0, 5.0)
    P.sessions_clear(st, "list")
    v = P.stats_view(st)
    assert [(r["pv"], r["grid"], r["cost"]) for r in v["sdays"]] == [(r["pv"], r["grid"], r["cost"]) for r in v["days"]]


def test_stats_by_start_running_and_edited():
    """Laufende Ladung zählt am Starttag („last“ statt Dauer), bearbeitete Kosten gelten wie in der Liste."""
    st = P.clean_stats({})
    _night(st, "2026-12-15T20:53:00+01:00", 12.3, 0.1, 31.2)
    st["sessions"].clear()
    st["open"] = {"start": "2026-12-15T20:53:00+01:00", "last": "2026-12-16T05:10:00+01:00", "kwh": 12.3, "pv": 0.0, "cost": 3.8376, "veh": "BYD"}
    v = P.stats_view(st)
    s = {r["d"]: r for r in v["sdays"]}
    assert abs(s["2026-12-15"]["grid"] - 12.3) < 0.01 and s["2026-12-16"]["grid"] == 0 and s["2026-12-16"]["cost"] == 0
    assert "last" not in v["sessions"][0]
    P.close_session(st)
    P.session_edit(st, "2026-12-15T20:53:00+01:00", {"cost": 1.0}, datetime.fromisoformat("2026-12-16T08:00:00+01:00"))
    assert abs(_msum(P.stats_view(st)["sdays"], "2026-12", lambda r: r["cost"]) - 1.0) < 0.005


if __name__ == "__main__":
    n = 0
    for k, f in list(globals().items()):
        if k.startswith("test_") and callable(f):
            f()
            n += 1
    print(f"{n} Tests bestanden")


def test_session_edit_moves_day_values_and_keeps_orig():
    empty_stats, session_edit, clean_stats = P.empty_stats, P.session_edit, P.clean_stats
    st = empty_stats()
    st["days"]["2026-11-02"] = {"pv": 6.0, "grid": 4.0, "cost": 1.2, "full": 3.0, "km": 0.0, "veh": {"Auto A": {"kwh": 10.0, "cost": 1.2}}}
    st["sessions"] = [{"start": "2026-11-02T11:10:00", "min": 60, "veh": "Auto A", "kwh": 10.0, "pv": 6.0, "cost": 1.2}]
    now = datetime(2026, 11, 13, 18, 0)
    s = session_edit(st, "2026-11-02T11:10:00", {"veh": "Auto B", "kwh": 5.0, "note": "Dienstfahrt", "biz": True}, now)
    assert s["veh"] == "Auto B" and s["kwh"] == 5.0 and s["orig"] == 10.0 and s["biz"] and s["note"] == "Dienstfahrt"
    d = st["days"]["2026-11-02"]
    assert "Auto A" not in d["veh"] and abs(d["veh"]["Auto B"]["kwh"] - 5.0) < 1e-6
    assert abs(d["pv"] - 3.0) < 1e-6 and abs(d["grid"] - 2.0) < 1e-6 and abs(d["cost"] - 0.6) < 1e-6
    # zurück auf die gemessene Menge: Kennzeichen „orig“ verschwindet
    s = session_edit(st, "2026-11-02T11:10:00", {"kwh": 10.0}, now)
    assert "orig" not in s and s["edit"]
    assert clean_stats(st)["sessions"][0]["note"] == "Dienstfahrt"
    assert session_edit(st, "2026-11-02T11:10:00", {"delete": True}, now) == {"deleted": "2026-11-02T11:10:00"}
    assert st["sessions"] == [] and st["days"]["2026-11-02"]["pv"] < 1e-6
    assert session_edit(st, "x", {"kwh": 1}, now) is None


def test_session_edit_logs_changes_and_ignores_rounding():
    st = P.empty_stats()
    st["days"]["2026-11-11"] = {"pv": 0.03, "grid": 0.164, "cost": 0.11, "full": 0.06, "km": 0.0, "veh": {"Unbekannt": {"kwh": 0.194, "cost": 0.11}}}
    st["sessions"] = [{"start": "2026-11-11T18:25:00", "min": 3, "veh": "Unbekannt", "kwh": 0.194, "pv": 0.03, "cost": 0.11}]
    s = P.session_edit(st, "2026-11-11T18:25:00", {"veh": "BYD", "kwh": 0.19, "card": "", "note": "", "biz": False}, NOW)
    assert "orig" not in s  # 0,194 → 0,19 ist nur Rundung
    assert s["chg"][-1]["x"] == ["Fahrzeug: Unbekannt → BYD"]
    assert "Unbekannt" not in st["days"]["2026-11-11"]["veh"] and st["days"]["2026-11-11"]["veh"]["BYD"]["kwh"] > 0.19
    s = P.session_edit(st, "2026-11-11T18:25:00", {"veh": "BYD", "note": "Gast", "biz": True}, NOW)
    assert s["chg"][-1]["x"] == ["Notiz: „Gast“", "als dienstlich markiert"] and len(s["chg"]) == 2
    n = len(s["chg"]); P.session_edit(st, "2026-11-11T18:25:00", {"veh": "BYD", "note": "Gast", "biz": True}, NOW)
    assert len(s["chg"]) == n  # nichts geändert, kein Eintrag
    # alte Daten mit falschem „orig“ werden beim Laden bereinigt
    raw = {"sessions": [{"start": "2026-11-11T18:25:00", "veh": "BYD", "kwh": 0.19, "orig": 0.194}]}
    assert "orig" not in P.clean_stats(raw)["sessions"][0]


def test_assign_unknown_and_running_session_retro():
    st = P.empty_stats()
    st["days"]["2026-11-09"] = {"pv": 0, "grid": 9.2, "cost": 3.89, "full": 3.89, "km": 0.0, "veh": {"Unbekannt": {"kwh": 9.2, "cost": 3.89}, "BYD": {"kwh": 1.0, "cost": 0.3}}}
    st["sessions"] = [{"start": "2026-11-09T21:30:00", "min": 7, "veh": "Unbekannt", "kwh": 0.6, "pv": 0, "cost": 0.29}]
    r = P.assign_unknown(st, "2026-11-01", "2026-11-30", "BYD", NOW)
    assert r["n"] == 1 and abs(r["kwh"] - 9.2) < 1e-6
    v = st["days"]["2026-11-09"]["veh"]
    assert "Unbekannt" not in v and abs(v["BYD"]["kwh"] - 10.2) < 1e-6 and st["sessions"][0]["veh"] == "BYD"
    # Fahrzeug wird erst während der Ladung erkannt → Anfang der Ladung wird nachträglich zugeordnet
    st = P.empty_stats(); t = NOW
    P.session_tick(st, t, True, 7000)
    P.add_energy(st, t, 600, 7000, 0, 30, "Unbekannt")
    P.add_energy(st, t + timedelta(minutes=10), 600, 7000, 0, 30, "BYD")
    v = st["days"][t.date().isoformat()]["veh"]
    assert "Unbekannt" not in v and abs(v["BYD"]["kwh"] - 2 * 7000 * 600 / 3.6e6) < 1e-6


def test_fertig_nach_eigenem_stopp_startet_wieder():
    """go-e meldet car=4 auch, wenn die Regelung selbst gestoppt hat. Das darf das Laden nicht für immer beenden."""
    c = cfg(mode="pv", limit=100, onMin=0)
    m = mem()
    t = 10_000.0
    # lädt mit Überschuss
    o = C.decide(c, {"car": C.CAR_CHARGING, "surplus_w": 4000, "soc": 40, "bat_ok": True, "cur_ph": 1}, m, t, NOW)
    assert o["frc"] == 2
    # Hausakku zuerst: Regelung stoppt
    o = C.decide(c, {"car": C.CAR_CHARGING, "surplus_w": 4000, "soc": 41, "bat_ok": False, "cur_ph": 1}, m, t + 10, NOW)
    for i in range(2, 80):
        o = C.decide(c, {"car": C.CAR_CHARGING if o["frc"] == 2 else C.CAR_DONE, "surplus_w": 4000, "soc": 42, "bat_ok": False, "cur_ph": 1}, m, t + 10 * i, NOW)
    assert o["frc"] == 1 and o["state"] != "fertig"
    # Akku ist voll genug, Überschuss da, Wallbox meldet weiter „fertig“ (weil wir gestoppt haben): es muss wieder starten
    o = C.decide(c, {"car": C.CAR_DONE, "surplus_w": 3390, "soc": 42, "bat_ok": True}, m, t + 2000, NOW)
    assert o["frc"] == 2 and o["state"] == "pv", o


def test_fertig_gilt_nur_am_ziel_oder_ohne_ladestand():
    c = cfg(mode="pv", limit=80, onMin=0)
    # Auto hört von selbst auf, Ladestand am Ziel -> fertig
    m = mem()
    C.decide(c, {"car": C.CAR_CHARGING, "surplus_w": 4000, "soc": 78, "bat_ok": True, "cur_ph": 1}, m, 1000.0, NOW)
    o = C.decide(c, {"car": C.CAR_DONE, "surplus_w": 4000, "soc": 78, "bat_ok": True}, m, 1500.0, NOW)
    assert o["state"] == "fertig" and o["frc"] == 1
    # ohne Ladestand-Sensor: dem Auto glauben, wenn es von selbst aufgehört hat
    m = mem()
    C.decide(c, {"car": C.CAR_CHARGING, "surplus_w": 4000, "soc": None, "bat_ok": True, "cur_ph": 1}, m, 1000.0, NOW)
    o = C.decide(c, {"car": C.CAR_DONE, "surplus_w": 4000, "soc": None, "bat_ok": True}, m, 1500.0, NOW)
    assert o["state"] == "fertig"
    # Auto hört bei 42 % von selbst auf, Ziel 80 %: Laden bleibt freigegeben, mit Hinweis
    m = mem()
    C.decide(c, {"car": C.CAR_CHARGING, "surplus_w": 4000, "soc": 42, "bat_ok": True, "cur_ph": 1}, m, 1000.0, NOW)
    o = C.decide(c, {"car": C.CAR_DONE, "surplus_w": 4000, "soc": 42, "bat_ok": True}, m, 1500.0, NOW)
    assert o["frc"] == 2 and "von selbst aufgehört" in o["reason"] and not o.get("pause")
    # nach einem Neustart von Home Assistant (kein Gedächtnis): nicht „fertig“, sondern laden
    o = C.decide(c, {"car": C.CAR_DONE, "surplus_w": 4000, "soc": None, "bat_ok": True}, mem(), 99.0, NOW)
    assert o["frc"] == 2


# ---- Abfahrt aus dem Kalender (v0.9 Build 4)
def test_vehicle_dep_calendar_fields_are_cleaned():
    c = C.clean_wb({"vehicles": [{"id": "v1", "name": "BYD", "dep": {"cal": "calendar.familie", "calKw": "Auto<b>", "calLead": 999, "calSoc": 5, "calDur": "1,5"}}]})
    d = c["vehicles"][0]["dep"]
    assert d["cal"] == "calendar.familie" and d["calKw"] == "Autob" and d["calLead"] == 240 and d["calSoc"] == 20 and d["calDur"] == 1.5
    d = C.clean_wb({"vehicles": [{"id": "v1", "name": "BYD", "dep": {"cal": "sensor.x"}}]})["vehicles"][0]["dep"]
    assert d["cal"] == "" and d["calLead"] == 30 and d["calSoc"] == 90 and d["calDur"] == 0


def test_cal_pick_next_matching_event():
    ev = [
        {"summary": "Zahnarzt", "start": NOW + timedelta(hours=3), "end": NOW + timedelta(hours=4)},
        {"summary": "Mit dem Auto nach Hamburg", "start": NOW + timedelta(hours=20), "end": NOW + timedelta(hours=30)},
        {"summary": "Auto Werkstatt", "start": NOW + timedelta(minutes=20), "end": NOW + timedelta(hours=1)},  # Abfahrt schon vorbei
        {"summary": "Auto Urlaub", "start": NOW + timedelta(hours=40), "end": NOW + timedelta(hours=50)},     # zu weit weg
    ]
    dep = {"calKw": "auto", "calLead": 30, "calSoc": 95, "calDur": 0}
    t = C.cal_pick(ev, dep, NOW)
    assert t["msg"] == "Mit dem Auto nach Hamburg" and t["at"] == NOW + timedelta(hours=19, minutes=30) and t["soc"] == 95
    t = C.cal_pick(ev, {**dep, "calKw": ""}, NOW)
    assert t["msg"] == "Zahnarzt"
    assert C.cal_pick(ev, {**dep, "calKw": "", "calDur": 2}, NOW)["msg"] == "Mit dem Auto nach Hamburg"
    assert C.cal_pick([], dep, NOW) is None


def test_deadline_and_plan_due_with_fixed_time():
    at = (NOW + timedelta(hours=30)).isoformat()
    assert P.deadline(NOW, at) == NOW + timedelta(hours=30)
    assert P.deadline(NOW, "07:00") == NOW.replace(hour=7, minute=0) + timedelta(days=1)
    c = cfg(plan=True, planSoc=80, cap=60, maxA=16, ph="3", planTime="13:00", planDays="we")
    due, need, start = C.plan_due({**c, "planAt": at}, 50, NOW)
    assert not due and need == 18.0 and start is not None and start < NOW + timedelta(hours=30)
    due, _n, start = C.plan_due({**c, "planAt": (NOW + timedelta(minutes=30)).isoformat()}, 50, NOW)
    assert due


# ---- Kilometer & Verbrauch (v0.9 Build 4)
def test_odo_manual_spreads_distance_over_days():
    st = P.empty_stats()
    d0 = NOW.date()
    r = P.odo_manual(st, "v1", "BYD", 24000, d0)
    assert r["ok"] and r["base"] and st["odoset"]["v1"]["km"] == 24000
    r = P.odo_manual(st, "v1", "BYD", 24300, d0 + timedelta(days=3))
    assert r["ok"] and r["km"] == 300 and r["days"] == 3
    for i in (1, 2, 3):
        d = st["days"][(d0 + timedelta(days=i)).isoformat()]
        assert abs(d["km"] - 100) < 1e-6 and abs(d["veh"]["BYD"]["km"] - 100) < 1e-6
    assert not P.odo_manual(st, "v1", "BYD", 24100, d0 + timedelta(days=4))["ok"]
    c = P.clean_stats(st)
    assert c["odoset"]["v1"] == {"km": 24300.0, "d": (d0 + timedelta(days=3)).isoformat()}


def test_temperature_per_day_in_view():
    st = P.empty_stats()
    P.add_temp(st, NOW, 4.0, 60)
    P.add_temp(st, NOW, 8.0, 60)
    P.add_temp(st, NOW, None, 60)
    v = P.stats_view(P.clean_stats(st))
    assert v["days"][0]["t"] == 6.0


def test_vehicle_km_year_fields():
    v = C.clean_wb({"vehicles": [{"id": "v1", "name": "A", "kmYear": 15000, "kmFrom": 13}]})["vehicles"][0]
    assert v["kmYear"] == 15000 and v["kmFrom"] == 12


def test_session_stays_one_while_plugged_in():
    """Phasenwechsel oder Wolken: Pausen bis zum Abstecken bleiben eine Ladung."""
    st = P.clean_stats(None)
    P.session_tick(st, NOW, True, 4000, True)
    P.add_energy(st, NOW, 1800, 4000, 4000, 30.0, "BYD", "")
    assert P.session_tick(st, NOW + timedelta(minutes=6), False, 0, True) is None   # Phasenwechsel, Auto pausiert
    P.session_tick(st, NOW + timedelta(minutes=7), True, 11000, True)
    assert P.session_tick(st, NOW + timedelta(hours=2), False, 0, True) is None      # Wolken, angesteckt
    P.session_tick(st, NOW + timedelta(hours=3), True, 4000, True)
    assert len(st["sessions"]) == 0 and st["open"]["start"] == NOW.isoformat(timespec="seconds")
    done = P.session_tick(st, NOW + timedelta(hours=4), False, 0, False)            # abgesteckt
    assert done is not None and len(st["sessions"]) == 1 and done["min"] == 180.0


def test_merge_split_session():
    st = P.clean_stats(None)
    st["sessions"] = [
        {"start": "2026-11-13T12:20:00", "min": 60.0, "veh": "BYD", "kwh": 8.0, "pv": 6.0, "cost": 0.6},
        {"start": "2026-11-13T11:00:00", "min": 75.0, "veh": "BYD", "kwh": 5.0, "pv": 5.0, "cost": 0.0, "card": "Tobias"},
        {"start": "2026-11-12T08:00:00", "min": 30.0, "veh": "Golf", "kwh": 3.0, "pv": 0.0, "cost": 0.9},
    ]
    s = st["sessions"][0]
    assert P.merge_prev(st, s) is st["sessions"][1]
    r = P.session_edit(st, s["start"], {"merge": True}, NOW)
    assert r["start"] == "2026-11-13T11:00:00" and r["kwh"] == 13.0 and r["pv"] == 11.0 and r["min"] == 140.0 and r["card"] == "Tobias"
    assert len(st["sessions"]) == 2 and "Zusammengeführt" in r["chg"][-1]["x"][0]
    assert P.merge_prev(st, st["sessions"][0]) is None  # anderes Fahrzeug davor


# ---- b43: Neustart während einer Ladung
def test_open_session_survives_restart():
    st = P.clean_stats(None)
    st["open"] = {"start": "2026-11-15T13:20:00", "last": "2026-11-15T13:40:00", "kwh": 6.3, "pv": 2.0, "cost": 1.2, "veh": "BYD", "card": "Tobias"}
    st2 = P.clean_stats(__import__("json").loads(__import__("json").dumps(st)))
    assert st2["open"]["kwh"] == 6.3 and st2["open"]["veh"] == "BYD" and st2["open"]["card"] == "Tobias"
    assert P.clean_stats({"open": {"start": "kaputt", "last": "x"}})["open"] is None
    assert P.clean_stats({"open": "nein"})["open"] is None


def test_edit_takes_uncovered_energy_first():
    """Tag zählt 6,9 kWh, die Ladung nur 0,6: Mehr eintragen ändert den Tag nicht, solange Energie in keiner Ladung steht."""
    st = P.clean_stats(None)
    st["days"]["2026-11-15"] = {"pv": 2.4, "grid": 4.5, "cost": 1.31, "full": 2.0, "km": 0.0, "veh": {"BYD": {"kwh": 6.9, "cost": 1.31}}}
    st["sessions"].append({"start": "2026-11-15T13:52:00", "min": 26.0, "veh": "BYD", "kwh": 0.6, "pv": 0.34, "cost": 0.08})
    unc = P.uncovered(st, "2026-11-15")
    assert abs(unc[0] - 6.3) < 1e-6
    now = datetime(2026, 11, 15, 18, 0, tzinfo=TZ)
    assert P.session_edit(st, "2026-11-15T13:52:00", {"kwh": 6.9}, now) is not None
    d = st["days"]["2026-11-15"]
    assert abs(d["pv"] + d["grid"] - 6.9) < 1e-6 and abs(d["veh"]["BYD"]["kwh"] - 6.9) < 1e-6   # Tag unverändert
    s = st["sessions"][0]
    assert abs(s["kwh"] - 6.9) < 1e-6 and abs(s["pv"] - 2.4) < 1e-3 and abs(s["cost"] - 1.31) < 1e-3
    assert P.uncovered(st, "2026-11-15")[0] < 0.01
    # darüber hinaus ändert sich der Tag wieder mit
    P.session_edit(st, "2026-11-15T13:52:00", {"kwh": 7.9}, now)
    assert abs(st["days"]["2026-11-15"]["pv"] + st["days"]["2026-11-15"]["grid"] - 7.9) < 1e-6


def test_edit_normal_when_everything_is_covered():
    st = P.clean_stats(None)
    st["days"]["2026-11-15"] = {"pv": 1.0, "grid": 1.0, "cost": 0.5, "full": 0.5, "km": 0.0, "veh": {"BYD": {"kwh": 2.0, "cost": 0.5}}}
    st["sessions"].append({"start": "2026-11-15T10:00:00", "min": 30.0, "veh": "BYD", "kwh": 2.0, "pv": 1.0, "cost": 0.5})
    P.session_edit(st, "2026-11-15T10:00:00", {"kwh": 3.0}, datetime(2026, 11, 15, 18, 0, tzinfo=TZ))
    d = st["days"]["2026-11-15"]
    assert abs(d["pv"] + d["grid"] - 3.0) < 1e-6



def test_session_sun_share_edit_adjusts_day_and_cost():
    st = P.clean_stats(None)
    st["days"]["2026-11-18"] = {"pv": 0.73, "grid": 35.77, "cost": 13.77, "full": 14.0, "km": 0.0, "veh": {"BYD": {"kwh": 36.5, "cost": 13.77}}}
    st["sessions"] = [{"start": "2026-11-18T21:15:00", "min": 400.0, "veh": "BYD", "kwh": 36.5, "pv": 0.73, "cost": 13.77}]
    r = P.session_edit(st, "2026-11-18T21:15:00", {"sun": 0}, NOW)
    d = st["days"]["2026-11-18"]
    assert r["pv"] == 0 and abs(d["pv"]) < 1e-9 and abs(d["grid"] - 36.5) < 1e-6
    assert abs(r["cost"] - 13.77 / 35.77 * 36.5) < 0.01 and "Sonnenanteil: 2 % → 0 %" in r["chg"][-1]["x"][0]


# ---- 2026.11.4.1: Sensor-Lücken und Kilometerstände nachtragen
def test_add_km_spreads_sensor_gap_over_days():
    st = P.empty_stats()
    t0 = datetime(2026, 10, 29, 18, 0)
    P.add_km(st, t0, 13218, "v1", "BYD")                       # erster Wert = Startwert
    P.add_km(st, t0 + timedelta(days=10), 14054, "v1", "BYD")  # 10 Tage kein Wert, dann 836 km mehr
    km = {k: round(d["km"], 1) for k, d in st["days"].items() if d["km"]}
    assert len(km) == 10 and abs(sum(km.values()) - 836) < 1e-6 and "2026-10-29" not in km
    assert abs(st["days"]["2026-11-08"]["veh"]["BYD"]["km"] - 83.6) < 1e-6
    assert P.clean_stats(st)["odod"]["v1"] == "2026-11-08"


def test_add_km_same_day_and_implausible_jump():
    st = P.empty_stats()
    P.add_km(st, NOW, 1000, "v1", "BYD")
    P.add_km(st, NOW, 1040, "v1", "BYD")
    assert st["days"][NOW.date().isoformat()]["km"] == 40
    P.add_km(st, NOW, 9000, "v1", "BYD")                         # Tachotausch/falscher Wert: nicht zählen, neu aufsetzen
    P.add_km(st, NOW, 9010, "v1", "BYD")
    assert st["days"][NOW.date().isoformat()]["km"] == 50


def test_odo_history_replaces_lumped_day():
    """Fall aus der Praxis: Sensor lieferte vom 29.10. bis 08.11. nichts, 836 km landeten am 08.11."""
    st = P.empty_stats()
    P.add_km(st, datetime(2026, 10, 28, 20), 13155, "v1", "BYD")
    P.add_km(st, datetime(2026, 10, 29, 20), 13218, "v1", "BYD")
    st["odod"].pop("v1")                                         # alter Stand ohne Datum: so entstand der Sprung
    P.add_km(st, datetime(2026, 11, 8, 23), 14054, "v1", "BYD")
    assert st["days"]["2026-11-08"]["km"] == 836
    P.add_energy(st, datetime(2026, 11, 8, 13), 3600, 2600, 1400, 30.0, "BYD", "")
    raw = "28.10. 13155 / 29.10. 13218 / 30.10. 13281 / 31.10. 13281 / 1.11. 13295 / 2.11. 13295 / 3.11. 13387 / 4.11. 13563 / 5.11. 13632 / 6.11. 13690 / 7.11. 13775 / 8.11. 14054"
    rows = []
    for x in raw.split("/"):
        d, k = x.split()
        dd, mm = d.strip(".").split(".")
        rows.append((date(2026, int(mm), int(dd)), float(k)))
    r = P.odo_history(st, "BYD", rows, date(2026, 11, 23), only=True)
    assert r["ok"] and r["km"] == 899 and r["old"] == 899 and r["days"] == 11
    want = {"2026-10-29": 63, "2026-10-30": 63, "2026-10-31": 0, "2026-11-01": 14, "2026-11-02": 0, "2026-11-03": 92,
            "2026-11-04": 176, "2026-11-05": 69, "2026-11-06": 58, "2026-11-07": 85, "2026-11-08": 279}
    for k, v in want.items():
        assert abs(st["days"][k]["km"] - v) < 1e-6, k
        assert abs(st["days"][k]["veh"].get("BYD", {}).get("km", 0) - v) < 1e-6, k
    assert st["days"]["2026-11-08"]["grid"] > 0                  # Ladungen bleiben unberührt
    v = P.odo_history(st, "BYD", rows, date(2026, 11, 23), only=True)   # zweimal anwenden ändert nichts
    assert v["km"] == 899 and v["old"] == 899 and st["days"]["2026-11-08"]["km"] == 279


def test_odo_history_rejects_bad_input():
    st = P.empty_stats()
    t = date(2026, 11, 1)
    assert not P.odo_history(st, "BYD", [(t, 100.0)], t)["ok"]
    assert not P.odo_history(st, "BYD", [(t - timedelta(days=1), 200.0), (t, 100.0)], t)["ok"]
    assert not P.odo_history(st, "BYD", [(t - timedelta(days=1), 100.0), (t, 5000.0)], t)["ok"]
    assert not P.odo_history(st, "BYD", [(t, 100.0), (t + timedelta(days=1), 200.0)], t)["ok"]


def test_odo_history_keeps_other_vehicle():
    st = P.empty_stats()
    P._book_km(st, "2026-11-02", 30, "Golf")
    P._book_km(st, "2026-11-02", 500, "BYD")
    r = P.odo_history(st, "BYD", [(date(2026, 11, 1), 1000.0), (date(2026, 11, 2), 1050.0)], date(2026, 11, 5))
    d = st["days"]["2026-11-02"]
    assert r["old"] == 500 and d["km"] == 80 and d["veh"]["Golf"]["km"] == 30 and d["veh"]["BYD"]["km"] == 50


def test_version_order_with_hotfix():
    """2026.11.4.1: Die vierte Stelle (Korrektur) zählt beim Update-Hinweis."""
    import re as _re
    src = (pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "general.py").read_text(encoding="utf-8")
    ns: dict = {"re": _re}
    code = src[src.index("_TAG_RE = "):src.index("def _is_beta")]
    exec("from __future__ import annotations\n" + code, ns)
    k = ns["_vkey"]
    vs = ["2026.11.5b1", "2026.11.4.1", "2026.11.4", "2026.11.4b59", "2026.11.4.1b1", "2026.11.3.1", "2026.1030.0b5"]
    assert sorted(vs, key=k) == ["2026.1030.0b5", "2026.11.3.1", "2026.11.4b59", "2026.11.4", "2026.11.4.1b1", "2026.11.4.1", "2026.11.5b1"]


def test_no_ws_command_uses_reserved_id():
    """Home Assistant belegt „id“ in jeder WebSocket-Nachricht mit der Nachrichtennummer (Zahl).
    Ein eigenes Feld „id“ im Schema führt zu „expected str at 'id'“ (z. B. Elektroheizer speichern, 2026.11.4)."""
    import re as _re
    base = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
    bad = []
    for f in base.rglob("*.py"):
        src = f.read_text(encoding="utf-8")
        for m in _re.finditer(r"websocket_command\(\s*\{(.*?)\}\s*\)\s*\n", src, _re.S):
            if _re.search(r"vol\.(Required|Optional)\(\s*[\"']id[\"']", m.group(1)):
                bad.append(f"{f.name}: {m.group(1)[:60]}")
    assert not bad, bad


def test_ladenachweis_art():
    """Ladenachweis: Art bleibt gespeichert; alte Einstellung mit eigenem Satz bleibt bei der Erstattung, sonst Stromkosten."""
    art = lambda pdf: C.clean_wb({"pdf": pdf})["pdf"]["art"]  # noqa: E731
    assert art({"ct": 0, "name": ""}) == art({"ct": 30, "name": ""}) == art(None) == art({"ct": 0, "art": "x"}) == "cost"
    assert art({"ct": 34.36, "name": ""}) == "erst" and art({"ct": 34.36, "art": "cost"}) == "cost" and art({"ct": 0, "art": "kwh"}) == "kwh"
