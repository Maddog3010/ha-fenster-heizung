"""Modul 16 · Eigene Solar-Prognose: Sonnenstand, Dachfläche, Anlage, Lernen – ohne Home Assistant."""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

BASE = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
spec = importlib.util.spec_from_file_location("fhse.solar_eigen", BASE / "solar_eigen.py")
S = importlib.util.module_from_spec(spec)
sys.modules["fhse.solar_eigen"] = S
spec.loader.exec_module(S)

BERLIN = (52.52, 13.405)
TZ = ZoneInfo("Europe/Berlin")
UTC = timezone.utc


def weather_day(day: date, lat: float, lon: float, cloud: float = 1.0) -> list[dict]:
    """Ein Tag Wetter aus dem Modell für wolkenlosen Himmel; cloud skaliert die Strahlung (1 = klar)."""
    rows = []
    t0 = datetime(day.year, day.month, day.day, tzinfo=UTC) - timedelta(hours=2)
    for i in range(28):
        t = t0 + timedelta(hours=i)
        el, _ = S.sun_position(t + timedelta(minutes=30), lat, lon)
        ghi = S.clear_sky_ghi(el) * cloud
        dhi = ghi * (0.15 if cloud >= 0.9 else 0.6)
        dni = max(0.0, (ghi - dhi) / max(0.1, __import__("math").sin(__import__("math").radians(el)))) if el > 3 else 0.0
        rows.append({"t": t, "ghi": ghi, "dni": min(dni, 1000.0), "dhi": dhi, "ta": 15.0})
    return rows


def own(*plants: dict) -> dict:
    return S.clean_own({"plants": list(plants), "learn": True})


SUED = {"n": "Süd", "kwp": 10.0, "tilt": 30, "az": 0, "loss": 14}


def day_kwh(res: dict, i: int, day: date) -> float:
    return sum(v for k, v in res["plants"][i]["wh"].items() if datetime.fromisoformat(k).date() == day) / 1000.0


# ---------------------------------------------------------------- Sonnenstand
def test_sonnenhoehe_zur_sonnenwende():
    lat, lon = BERLIN
    # Sonnenhöhe zur Mittagszeit: 90 − Breite ± 23,44°
    best = {d: max(S.sun_position(datetime(2026, *d, h, m, tzinfo=UTC), lat, lon)[0] for h in range(9, 15) for m in range(0, 60, 5))
            for d in ((6, 21), (12, 21))}
    assert abs(best[(6, 21)] - (90 - lat + 23.44)) < 0.6
    assert abs(best[(12, 21)] - (90 - lat - 23.44)) < 0.6


def test_himmelsrichtung_morgens_ost_mittags_sued_abends_west():
    lat, lon = BERLIN
    m = S.sun_position(datetime(2026, 9, 22, 6, 0, tzinfo=UTC), lat, lon)
    n = S.sun_position(datetime(2026, 9, 22, 11, 0, tzinfo=UTC), lat, lon)
    a = S.sun_position(datetime(2026, 9, 22, 16, 30, tzinfo=UTC), lat, lon)
    assert 60 < m[1] < 120 and m[0] > 0
    assert 165 < n[1] < 195
    assert 240 < a[1] < 300 and a[0] > 0


def test_nacht_keine_sonne():
    assert S.sun_position(datetime(2026, 12, 13, 0, 0, tzinfo=UTC), *BERLIN)[0] < 0


# ---------------------------------------------------------------- Dachfläche und Anlage
def test_winter_sued_steil_mehr_als_flach():
    day = date(2026, 12, 13)
    flach = S.forecast(weather_day(day, *BERLIN), own({**SUED, "tilt": 0}), *BERLIN, TZ)
    steil = S.forecast(weather_day(day, *BERLIN), own({**SUED, "tilt": 45}), *BERLIN, TZ)
    assert day_kwh(steil, 0, day) > 1.5 * day_kwh(flach, 0, day) > 0


def test_ost_west_symmetrisch_und_unter_sued():
    day = date(2026, 9, 22)
    r = S.forecast(weather_day(day, *BERLIN), own({**SUED, "az": -90}, {**SUED, "az": 90}, SUED), *BERLIN, TZ)
    ost, west, sued = (day_kwh(r, i, day) for i in range(3))
    assert abs(ost - west) / sued < 0.05
    assert sued > ost
    # Ost-Anlage liefert vormittags mehr, West-Anlage nachmittags
    o, w = r["plants"][0]["wh"], r["plants"][1]["wh"]
    assert o[f"{day}T09:00:00+02:00"] > w[f"{day}T09:00:00+02:00"]
    assert w[f"{day}T17:00:00+02:00"] > o[f"{day}T17:00:00+02:00"]


def test_klarer_sommertag_ertrag_je_kwp_plausibel():
    day = date(2026, 6, 21)
    r = S.forecast(weather_day(day, *BERLIN), own(SUED), *BERLIN, TZ)
    assert 4.5 < day_kwh(r, 0, day) / 10.0 < 7.5      # kWh je kWp an einem klaren Sommertag in Mitteleuropa


def test_leistung_linear_und_wechselrichter_grenze():
    day = date(2026, 6, 21)
    a = S.forecast(weather_day(day, *BERLIN), own({**SUED, "kwp": 1.0}), *BERLIN, TZ)
    b = S.forecast(weather_day(day, *BERLIN), own({**SUED, "kwp": 2.0}), *BERLIN, TZ)
    assert abs(day_kwh(b, 0, day) / day_kwh(a, 0, day) - 2.0) < 0.01
    c = S.forecast(weather_day(day, *BERLIN), own({**SUED, "kwp": 2.0, "inv_w": 800}), *BERLIN, TZ)
    assert max(c["plants"][0]["wh"].values()) <= 800.0
    assert day_kwh(c, 0, day) < day_kwh(b, 0, day)


def test_bewoelkt_weniger_als_klar():
    day = date(2026, 6, 21)
    klar = S.forecast(weather_day(day, *BERLIN, 1.0), own(SUED), *BERLIN, TZ)
    trueb = S.forecast(weather_day(day, *BERLIN, 0.3), own(SUED), *BERLIN, TZ)
    assert 0 < day_kwh(trueb, 0, day) < 0.5 * day_kwh(klar, 0, day)


def test_schluessel_sind_stundenanfang_mit_zeitzone():
    day = date(2026, 3, 29)   # Zeitumstellung
    r = S.forecast(weather_day(day, *BERLIN), own(SUED), *BERLIN, TZ)
    keys = list(r["plants"][0]["wh"])
    assert all(datetime.fromisoformat(k).minute == 0 for k in keys)
    assert any(k.endswith("+01:00") for k in keys) and any(k.endswith("+02:00") for k in keys)


# ---------------------------------------------------------------- Wetter
def test_parse_weather_stundenende_wird_anfang_und_luecken_werden_uebersprungen():
    js = {"hourly": {"time": ["2026-12-13T09:00", "2026-12-13T10:00", "2026-12-13T11:00"],
                     "shortwave_radiation": [100, None, 200], "direct_normal_irradiance": [300, 0, None],
                     "diffuse_radiation": [40, 0, 80], "temperature_2m": [1.5, 2, None]}}
    rows = S.parse_weather(js)
    assert [r["t"].hour for r in rows] == [8, 10]
    assert rows[1]["dni"] == 0.0 and rows[1]["ta"] == 10.0
    assert S.parse_weather({}) == [] and S.parse_weather(None) == []


def test_fetch_weather_mit_gefaelschter_sitzung():
    class Resp:
        status = 200

        async def json(self):
            return {"hourly": {"time": ["2026-12-13T09:00"], "shortwave_radiation": [50], "direct_normal_irradiance": [0],
                               "diffuse_radiation": [50], "temperature_2m": [3]}}

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

    class Sess:
        def get(self, url, params=None, **kw):
            self.url, self.params = url, params
            return Resp()

    s = Sess()
    rows = asyncio.run(S.fetch_weather(s, 52.5, 13.4))
    assert rows[0]["ghi"] == 50 and s.url == S.API
    assert s.params["timezone"] == "GMT" and "direct_normal_irradiance" in s.params["hourly"]


def test_fetch_weather_fehler_werden_gemeldet():
    class Bad:
        status = 429

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

    class Sess:
        def get(self, *a, **k):
            return Bad()

    try:
        asyncio.run(S.fetch_weather(Sess(), 1, 1))
    except RuntimeError as err:
        assert "429" in str(err)
    else:
        raise AssertionError("Fehler erwartet")


# ---------------------------------------------------------------- Einstellungen
def test_clean_own_begrenzt_und_bereinigt():
    o = S.clean_own({"lat": 200, "lon": "x", "albedo": 5, "learn": False, "plants": [
        {"n": "<b>Dach</b>", "kwp": -3, "tilt": 120, "az": 400, "loss": 99, "inv_w": -5}, "kaputt", {}] + [{}] * 20})
    assert o["lat"] is None and o["lon"] is None        # nur beide oder keiner
    assert o["albedo"] == 0.9 and o["learn"] is False
    p = o["plants"][0]
    f = p["faces"][0]
    assert "<" not in p["n"] and f["kwp"] == 0.05 and f["tilt"] == 90 and f["az"] == 180 and p["loss"] == 60 and p["inv_w"] == 0
    assert len(o["plants"]) <= S.MAX_PLANTS
    assert S.clean_own("x") == S.default_own() and S.clean_own({"lat": 52.5, "lon": 13.4})["lat"] == 52.5


# ---------------------------------------------------------------- Lernen
def _wahr(el: float, az: float) -> float:
    """Erfundene echte Verschattung: Baum im Osten, niedrige Sonne."""
    return 0.3 if (az < 120 and el < 20) else 1.0


def _lerne(tage: int = 40, bias: float = 0.85):
    pairs: dict = {}
    o = own(SUED)
    d = date(2026, 4, 1)
    for i in range(tage):
        day = d + timedelta(days=i * 4)
        cloud = 1.0 if i % 3 else 0.5
        r = S.forecast(weather_day(day, *BERLIN, cloud), o, *BERLIN, TZ)
        raw = r["raw"][day.isoformat()]
        act = {int(h): v[0] * _wahr(v[1], v[2]) * bias / 1000.0 for h, v in raw.items()}
        S.learn_day(pairs, day.isoformat(), raw, act)
    return pairs, o


def test_verschattung_wird_gelernt_und_gesamtfaktor_herausgerechnet():
    pairs, o = _lerne()
    tab = S.shade_table(pairs)
    assert tab
    schatten = [v["f"] for k, v in tab.items() if int(k.split(":")[0]) * S.AZ_STEP + 7 < 110 and int(k.split(":")[1]) <= 3]
    frei = [v["f"] for k, v in tab.items() if int(k.split(":")[0]) * S.AZ_STEP > 150 and int(k.split(":")[1]) >= 4]
    assert schatten and frei
    assert max(schatten) < 0.7, schatten
    assert min(frei) > 0.9 and max(frei) < 1.15, frei    # 0,85 Gesamtfehler steckt NICHT in den Faktoren


def test_verschattung_senkt_die_prognose_nur_am_morgen():
    pairs, o = _lerne()
    tab = S.shade_table(pairs)
    day = date(2026, 5, 10)
    ohne = S.forecast(weather_day(day, *BERLIN), o, *BERLIN, TZ)
    mit = S.forecast(weather_day(day, *BERLIN), o, *BERLIN, TZ, tab)
    k = lambda r, h: r["plants"][0]["wh"][f"{day}T{h:02d}:00:00+02:00"]
    assert k(mit, 7) < 0.7 * k(ohne, 7)
    assert abs(k(mit, 13) - k(ohne, 13)) / k(ohne, 13) < 0.1
    assert mit["raw"] == ohne["raw"]                       # gelernt wird immer aus den Rohwerten, nie aus bereits korrigierten
    aus = S.forecast(weather_day(day, *BERLIN), {**o, "learn": False}, *BERLIN, TZ, tab)
    assert aus["plants"] == ohne["plants"]


def test_zu_wenig_daten_keine_karte():
    pairs: dict = {}
    r = S.forecast(weather_day(date(2026, 5, 1), *BERLIN), own(SUED), *BERLIN, TZ)
    raw = r["raw"]["2026-05-01"]
    S.learn_day(pairs, "2026-05-01", raw, {int(h): v[0] / 2000 for h, v in raw.items()})
    assert S.shade_table(pairs) == {}
    assert S.learn_day({}, "2026-05-01", None, {1: 1.0}) == 0


def test_freeze_haelt_vergangene_stunden_fest():
    store: dict = {}
    alt = {"2026-05-10": {"9": [100, 30, 120], "10": [200, 40, 140]}}
    neu = {"2026-05-10": {"9": [999, 30, 120], "10": [250, 40, 140], "11": [300, 50, 160]}, "2026-05-11": {"9": [1, 1, 1]}}
    S.freeze(store, alt, datetime(2026, 5, 10, 8, 30, tzinfo=TZ))
    S.freeze(store, neu, datetime(2026, 5, 10, 10, 20, tzinfo=TZ))
    h = store["2026-05-10"]
    assert h["9"][0] == 100            # Stunde 9 ist vorbei: bleibt beim Stand von vorher
    assert h["10"][0] == 250 and h["11"][0] == 300
    assert "2026-05-11" not in store    # morgen wird nicht gespeichert


# ---------------------------------------------------------------- Eine Anlage mit mehreren Flächen
def test_alte_form_wird_zur_einen_flaeche():
    p = S.clean_own({"plants": [{"n": "A", "kwp": 4, "tilt": 20, "az": 45}]})["plants"][0]
    assert p["faces"] == [{"kwp": 4.0, "tilt": 20, "az": 45}] and "kwp" not in p


def test_flaechen_werden_begrenzt_und_bereinigt():
    o = S.clean_own({"plants": [{"faces": [{"kwp": 2, "tilt": 30, "az": 0}] * 10 + ["x"]}, {"faces": []}]})
    assert len(o["plants"][0]["faces"]) == S.MAX_FACES
    assert o["plants"][1]["faces"] == [{"kwp": 1.0, "tilt": 30, "az": 0}]


def test_sued_plus_west_ist_summe_zweier_einzelanlagen():
    day = date(2026, 9, 22)
    zwei = own({**SUED, "kwp": 6.0}, {**SUED, "kwp": 4.0, "az": 90})
    eine = S.clean_own({"plants": [{"n": "Haus", "loss": 14, "faces": [{"kwp": 6, "tilt": 30, "az": 0}, {"kwp": 4, "tilt": 30, "az": 90}]}]})
    a = S.forecast(weather_day(day, *BERLIN), zwei, *BERLIN, TZ)
    b = S.forecast(weather_day(day, *BERLIN), eine, *BERLIN, TZ)
    assert abs(day_kwh(b, 0, day) - day_kwh(a, 0, day) - day_kwh(a, 1, day)) < 0.05
    assert b["raw"] == {k: v for k, v in a["raw"].items()} or abs(sum(v[0] for v in b["raw"][day.isoformat()].values()) - sum(v[0] for v in a["raw"][day.isoformat()].values())) < 1


def test_wechselrichter_grenze_gilt_fuer_die_summe_der_flaechen():
    day = date(2026, 6, 21)
    flaechen = [{"kwp": 1.0, "tilt": 30, "az": 0}, {"kwp": 1.0, "tilt": 30, "az": 90}]
    eine = S.clean_own({"plants": [{"n": "H", "inv_w": 800, "faces": flaechen}]})
    zwei = S.clean_own({"plants": [{"n": "S", "inv_w": 800, "faces": flaechen[:1]}, {"n": "W", "inv_w": 800, "faces": flaechen[1:]}]})
    a = S.forecast(weather_day(day, *BERLIN), eine, *BERLIN, TZ)
    b = S.forecast(weather_day(day, *BERLIN), zwei, *BERLIN, TZ)
    assert max(a["plants"][0]["wh"].values()) <= 800.0
    assert day_kwh(a, 0, day) <= day_kwh(b, 0, day) + day_kwh(b, 1, day)


def test_westflaeche_verschiebt_den_ertrag_in_den_nachmittag():
    day = date(2026, 9, 22)
    o = S.clean_own({"plants": [{"n": "H", "faces": [{"kwp": 5, "tilt": 30, "az": 0}, {"kwp": 5, "tilt": 30, "az": 90}]},
                                {"n": "S", "faces": [{"kwp": 10, "tilt": 30, "az": 0}]}]})
    r = S.forecast(weather_day(day, *BERLIN), o, *BERLIN, TZ)
    k = lambda i, h: r["plants"][i]["wh"][f"{day}T{h:02d}:00:00+02:00"]
    assert k(0, 17) > k(1, 17) and k(0, 10) < k(1, 10)
