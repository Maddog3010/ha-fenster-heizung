"""Stromkosten im Haus-Energiebuch (Modul 19): jede Stunde mit dem Preis von damals, Nachtrag, Ladung über den Monatswechsel."""
from __future__ import annotations

import asyncio
import pathlib
import sys
import types
from datetime import datetime, timezone

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_kern_energie as TK  # noqa: E402
import test_wallbox as TW  # noqa: E402

K = TK._lade("energiekosten.py", "energiekosten")
E = TK._lade("energiebuch.py", "energiebuch")
P = TW.P


def _v(imp=0.0, exp=0.0, pv=0.0, bat=0.0, nb=0.0):
    return [pv, bat, imp - nb, exp, nb, pv + exp, imp, 0.0, exp, nb, 0.0]


def test_nachtrag_nimmt_den_preis_der_stunde():
    h = {"2026-12-03": {"2": _v(imp=10), "18": _v(imp=1, pv=1)}}
    d = {"2026-12-03": _v(imp=11, pv=1)}
    kh, kd = {}, {}
    pr = {2: 20.0, 18: 90.0}
    assert K.nachtragen(h, d, kh, kd, lambda _d, s: pr.get(s), lambda _d: 7.5) == 2
    s = K.summe(kd, "2026-12-01", "2027-01-01")
    assert s["bez"] == pytest.approx(2.0 + 0.9) and s["voll"] == pytest.approx(2.0 + 1.8) and s["est"] == 0
    assert K.nachtragen(h, d, kh, kd, lambda _d, s: 1.0, lambda _d: 7.5) == 0, "nichts doppelt"
    assert K.summe(kd, "2026-12-04", "2027-01-01")["bez"] == 0


def test_nachtrag_nur_der_fehlende_teil_und_nicht_die_laufende_stunde():
    h = {"2026-12-03": {"9": _v(imp=2), "10": _v(imp=1)}}
    d = {"2026-12-03": _v(imp=3)}
    kh = {"2026-12-03": {"9": K.werte(0.5, 0, 0.5, 40, 0)}}
    kd = {"2026-12-03": K.werte(0.5, 0, 0.5, 40, 0)}
    K.nachtragen(h, d, kh, kd, lambda _d, s: 20.0, lambda _d: 0.0, ("2026-12-03", 10))
    assert kd["2026-12-03"][0] == pytest.approx(0.2 + 0.3) and kd["2026-12-03"][3] == pytest.approx(2.0)


def test_ohne_preis_offen_und_luecke_geschaetzt():
    h = {"2026-12-03": {"2": _v(imp=1), "3": _v(imp=1)}, "2026-12-04": {"2": _v(imp=1)}}
    d = {"2026-12-03": _v(imp=2), "2026-12-04": _v(imp=1), "2026-10-01": _v(imp=5)}
    kh, kd = {}, {}
    pr = {("2026-12-03", 2): 30.0, ("2026-10-01", 0): 10.0, ("2026-10-01", 1): 20.0}
    K.nachtragen(h, d, kh, kd, lambda t, s: pr.get((t, s)), lambda _d: 0.0)
    assert "2026-12-04" not in kd, "Tag ohne Preis bleibt offen"
    assert kd["2026-12-03"][6] == pytest.approx(1.0) and kd["2026-12-03"][0] == pytest.approx(0.6)
    assert kd["2026-10-01"][0] == pytest.approx(0.75) and kd["2026-10-01"][6] == pytest.approx(5.0)


def test_akku_aus_dem_netz_und_negativer_preis():
    z = K.werte(3.0, 1.0, 1.0, -5.0, 8.0)
    assert z[0] == pytest.approx(-0.15) and z[1] == pytest.approx(0.08)
    kd = {}
    K.nachtragen({"2026-12-03": {"2": _v(imp=4, nb=3)}}, {"2026-12-03": _v(imp=4, nb=3)}, {}, kd, lambda _d, s: 20.0, lambda _d: 0.0)
    assert kd["2026-12-03"][0] == pytest.approx(0.8), "auch der Netzstrom in den Akku kostet"
    assert kd["2026-12-03"][5] == pytest.approx(1.0)


def _hass(**store):
    return types.SimpleNamespace(data={"fenster_heizung": store}, states=types.SimpleNamespace(get=lambda e: None))


def test_verlauf_dynamischer_vertrag_nimmt_nie_den_preis_von_heute(monkeypatch):
    """preis_mit bekommt den Preis von damals; ohne ihn gibt es keinen."""
    anb = types.SimpleNamespace(preis_mit=lambda sp, w, b: None if b is None else {"ct": b + 2.0})
    tm = types.SimpleNamespace(hist={"2026-12-03": [[0, 3600, 50.0]]})
    haus = types.SimpleNamespace(data={"price": {"price_mode": "entity", "price_sensor": ""}})
    monkeypatch.setitem(sys.modules, "fhke.tarif", types.SimpleNamespace(hour_prices=lambda r: {5: r[0][2]} if r else {}))
    monkeypatch.setattr(K.dt_util, "DEFAULT_TIME_ZONE", timezone.utc, raising=False)
    monkeypatch.setattr(K.dt_util, "now", lambda: datetime(2026, 12, 30, tzinfo=timezone.utc), raising=False)
    pr = asyncio.run(K.verlauf(_hass(preis_anbieter=anb, tarif=tm, haus=haus), ["2026-12-03"]))
    assert pr("2026-12-03", 5) == 52.0 and pr("2026-12-03", 6) is None


def test_ladung_vom_30_november_im_dezember():
    st = P.clean_stats({})
    TW._night(st, "2026-11-30T20:40:00+01:00", 28.3, 0.0, 37.8)
    TW._night(st, "2026-12-01T17:16:00+01:00", 19.9, 0.2, 37.3)
    assert P.mitgebracht(st, "2026-12-01") == pytest.approx(28.3, abs=0.01)
    assert P.mitgebracht(st, "2026-12-02") == pytest.approx(19.7, abs=0.01)
    assert P.mitgebracht(st, "2026-12-03") == 0 and P.mitgebracht(st, "2026-11-30") == 0 and P.mitgebracht(st, "2026-13-40") == 0
    dez = sum(v["pv"] + v["grid"] for d, v in st["days"].items() if d.startswith("2026-12"))
    nachweis = sum(s["kwh"] for s in st["sessions"] if s["start"].startswith("2026-12"))
    assert dez - nachweis == pytest.approx(P.mitgebracht(st, "2026-12-01"), abs=0.01)


def _manager(ct):
    m = E.EnergiebuchManager.__new__(E.EnergiebuchManager)
    m.hass = _hass()
    m.hours, m.days, m.khours, m.kdays, m.bdays, m._nt_leer = {}, {}, {}, {}, {}, set()
    m.kacheln = {}
    m._bat_now, m._ts, m._nt_ts, m._saved, m.first, m.ok = {}, 0.0, 9e12, 9e12, 1.0, True
    m._powers = lambda: (0.0, 3600.0, 0.0, 0.0, 0.0)
    m._save = lambda now=False: None
    m._ct = ct
    return m


def test_takt_bewertet_sofort_und_nachtrag_holt_den_rest(monkeypatch):
    """Preis fehlt erst (Takt bleibt offen), kommt dann; der Nachtrag ergänzt genau den offenen Teil."""
    m = _manager(None)
    uhr = {"t": 1000.0}
    monkeypatch.setattr(E, "time", types.SimpleNamespace(time=lambda: uhr["t"]))
    monkeypatch.setattr(E.K, "strom_ct", lambda _h, _w: m._ct)
    monkeypatch.setattr(E.K, "feed_ct", lambda _h, _w=None: 8.0)
    m._ts = 980.0
    asyncio.run(m._tick())
    assert m.days["2026-12-08"][6] == pytest.approx(0.02) and not m.kdays
    m._ct, uhr["t"] = 50.0, 1020.0
    asyncio.run(m._tick())
    assert m.kdays["2026-12-08"][0] == pytest.approx(0.01) and m.query("2026-12-08", "2026-12-09", "day")["kosten"]["imp"] == pytest.approx(0.02)

    async def verlauf(_h, _t):
        return lambda _d, _s: 10.0
    monkeypatch.setattr(E.K, "verlauf", verlauf)
    spaeter = datetime(2026, 12, 8, 13, 5, tzinfo=timezone.utc)
    monkeypatch.setattr(E, "dt_util", types.SimpleNamespace(now=lambda: spaeter))
    assert asyncio.run(m.async_nachtrag()) == 1
    assert m.kdays["2026-12-08"][0] == pytest.approx(0.01 + 0.002) and m.kdays["2026-12-08"][3] == pytest.approx(0.04)
    assert asyncio.run(m.async_nachtrag()) == 0
