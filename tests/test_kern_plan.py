"""next2 N3.1: Kern-Fähigkeit „plan.heute“ – Ereignisse aus Solar, Tarif, Wetter, Geräten, Wallbox und Speicher, Lage-Satz."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types
from datetime import datetime, timedelta, timezone

CC = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
_spec = importlib.util.spec_from_file_location("fh_plan_logic", CC / "kern" / "plan_logic.py")
PL = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(PL)

TZ = timezone(timedelta(hours=1))
NOW = datetime(2026, 12, 19, 9, 41, tzinfo=TZ)
TS = lambda h, m=0, d=19: datetime(2026, 12, d, h, m, tzinfo=TZ).timestamp()  # noqa: E731
SOLAR = [{"h": h, "kwh": v} for h, v in [(8, 0.2), (9, 0.8), (10, 1.6), (11, 2.6), (12, 3.2), (13, 3.0), (14, 2.4), (15, 1.4), (16, 0.6)]]


def test_solar_bestes_fenster_und_fakten():
    ev, f = PL.aus_solar(SOLAR, NOW)
    assert f["solar_kwh"] == 15.8 and f["solar_rest"] < 15.8
    assert ev[0]["art"] == "sonne" and ev[0]["titel"] == "Sonne am stärksten 11–14 Uhr" and ev[0]["start"] == "2026-12-19T11:00+01:00" and ev[0]["ende"] == "2026-12-19T14:00+01:00"
    # Nachmittags: nur noch, was ab jetzt kommt
    ev2, _ = PL.aus_solar(SOLAR, NOW.replace(hour=14, minute=10))
    assert ev2[0]["start"].startswith("2026-12-19T14:00")
    assert PL.aus_solar(None, NOW) == ([], {}) and PL.aus_solar([{"h": 12}], NOW) == ([], {})


def test_tarif_wetter_geraete():
    ev, f = PL.aus_tarif({"s": TS(22), "ct": 18.44}, {"s": TS(21), "e": TS(0, d=20), "avg": 19.2}, TZ)
    assert [e["titel"] for e in ev] == ["22 Uhr am günstigsten", "Günstigstes Fenster 21–24 Uhr"] and ev[0]["text"] == "18,4 ct/kWh" and f["guenstig_ct"] == 18.4
    vor = [{"t": datetime(2026, 12, 19, h, tzinfo=TZ).isoformat(), "regen": r, "bedingung": "cloudy"} for h, r in [(9, 0), (12, 0.1), (17, 1.2), (18, 2.0)]]
    ev, f = PL.aus_wetter(vor, [{"art": "sturm", "name": "Sturmböen", "stufe": 2, "amtlich": True, "von": "2026-12-19T15:00+01:00", "bis": "2026-12-19T20:00+01:00"}], NOW)
    assert [e["titel"] for e in ev] == ["Sturmböen", "17 Uhr Regen"] and ev[0]["wichtig"] and f["warnung"] == "Sturmböen bis 20 Uhr"
    g = [{"id": "wm", "name": "Waschmaschine", "laeuft": True, "seit": TS(9, 3)}, {"id": "sp", "name": "Spülmaschine", "laeuft": False, "beste_start": TS(11), "beste_anteil": 92},
         {"id": "tr", "name": "Trockner", "laeuft": False, "beste_start": TS(7)}]
    ev, _ = PL.aus_geraete(g, NOW, TZ)
    assert [e["titel"] for e in ev] == ["Waschmaschine läuft", "Spülmaschine: am besten 11 Uhr"] and ev[1]["text"] == "92 % Sonne"


def test_wallbox_und_akku():
    plan = {"veh": "BYD", "soc": 42, "target": 80, "deadline": "2026-12-20T07:00+01:00",
            "fenster": [{"s": "2026-12-19T11:00+01:00", "e": "2026-12-19T14:00+01:00", "kwh": 11.2, "share": 92, "cost": 0.3}, {"s": "2026-12-20T02:00+01:00", "e": "2026-12-20T04:00+01:00", "kwh": 4, "share": 0, "cost": 0.9}]}
    ev, f = PL.aus_wallbox(plan)
    assert [e["titel"] for e in ev] == ["BYD: Abfahrt 7 Uhr", "BYD lädt 11–14 Uhr aus Sonne", "BYD lädt 2–4 Uhr günstig"] and f["auto_ziel"] == 80
    assert PL.aus_wallbox(None) == ([], {})
    ev, f = PL.aus_akku(76, 2400, 10, NOW)
    assert ev[0]["titel"] == "Akku voll ~10:30" and f["akku_soc"] == 76
    assert PL.aus_akku(100, 2400, 10, NOW)[0] == [] and PL.aus_akku(50, 50, 10, NOW)[0] == [] and PL.aus_akku(None, 0, None, NOW) == ([], {})


def test_sammeln_sortiert_filtert_und_lagesatz():
    teile = [PL.aus_solar(SOLAR, NOW), PL.aus_tarif({"s": TS(22), "ct": 18.4}, None, TZ),
             PL.aus_wetter([{"t": datetime(2026, 12, 19, 17, tzinfo=TZ).isoformat(), "regen": 1.0}], [], NOW),
             PL.aus_wallbox({"veh": "Auto", "target": 80, "deadline": "2026-12-20T07:00+01:00", "fenster": [{"s": "2026-12-19T11:00+01:00", "e": "2026-12-19T14:00+01:00", "kwh": 9, "share": 95, "cost": 0.1}]}),
             ([PL.ereignis("geraet", NOW - timedelta(hours=3), "Gestern früh")], {})]
    p = PL.sammeln(teile, NOW)
    titel = [e["titel"] for e in p["ereignisse"]]
    assert "Gestern früh" not in titel, "Vergangenes fällt weg"
    assert titel == ["Auto lädt 11–14 Uhr aus Sonne", "Sonne am stärksten 11–14 Uhr", "17 Uhr Regen", "22 Uhr am günstigsten", "Auto: Abfahrt 7 Uhr"]
    assert p["satz"] == "Die Sonne liefert heute etwa 16 kWh. Die beste Zeit für große Verbraucher ist 11–14 Uhr. Das Auto ist bis 07:00 auf 80 % geplant. Ab 17 Uhr regnet es."
    leer = PL.sammeln([], NOW)
    assert leer["ereignisse"] == [] and leer["satz"] == "Heute ist nichts Besonderes geplant."
    # Morgen: ganzer Tag
    m = PL.sammeln([PL.aus_solar(SOLAR, NOW, 1)], NOW, 1)
    assert m["von"] == "2026-12-20T00:00+01:00" and m["ereignisse"][0]["start"] == "2026-12-20T11:00+01:00"


def test_kern_dienst_fragt_faehigkeiten():
    import test_kern as K
    for n in ("homeassistant.util", "homeassistant.util.dt"):
        sys.modules.setdefault(n, types.ModuleType(n))
    sys.modules["homeassistant.util"].dt = sys.modules["homeassistant.util.dt"]
    alt = getattr(sys.modules["homeassistant.util.dt"], "now", None)
    sys.modules["homeassistant.util.dt"].now = lambda: NOW
    try:
        d = K._dienst({})
        r = d.register
        r.anbieten("solar.stunden", "solar", lambda tag=0: SOLAR)
        r.anbieten("tarif.tagestief", "tarif", lambda: {"s": TS(22), "ct": 18.4})
        r.anbieten("geraete.uebersicht", "geraete", lambda: (_ for _ in ()).throw(RuntimeError("kaputt")))   # ein kaputtes Modul stört nicht
        p = r.frage("plan.heute").wert
        assert [e["art"] for e in p["ereignisse"]] == ["sonne", "preis"]
        assert p["quellen"]["solar.stunden"] is True and p["quellen"]["geraete.uebersicht"] is False and p["quellen"]["wallbox.plan"] is False
        assert p["satz"].startswith("Die Sonne liefert heute etwa 16 kWh.")
    finally:
        if alt is not None:
            sys.modules["homeassistant.util.dt"].now = alt

