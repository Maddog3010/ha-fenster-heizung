"""Octopus Energy: Verträge, Preislisten und Tarife nach Uhrzeit (reine Rechenlogik) und die Wahl des Anbieters."""
import importlib.util
import pathlib
import types
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

B = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _lade(n):
    s = importlib.util.spec_from_file_location("oc_" + n, B / f"{n}.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


O, A = _lade("octopus_logic"), _lade("stromanbieter")
TZ = ZoneInfo("Europe/Berlin")
NOW = datetime(2026, 12, 30, 14, 5, tzinfo=TZ)
simple = lambda ct: {"__typename": "SimpleProductUnitRateInformation", "latestGrossUnitRateCentsPerKwh": str(ct)}  # noqa: E731


def rate(n, ct, *regeln, stand=()):
    return {"timeslotName": n, "latestGrossUnitRateCentsPerKwh": str(ct), "timeslotActivationRules": [{"activeFromTime": a, "activeToTime": b} for a, b in regeln],
            "grossRateInformation": [{"date": a, "rateValidToDate": b, "grossRate": str(c)} for a, b, c in stand]}


def tou(*r):
    return {"__typename": "TimeOfUseProductUnitRateInformation", "rates": list(r)}


GO = tou(rate("STANDARD", 29.5, ("05:00:00", "00:00:00")), rate("GO", 16.2, ("00:00:00", "05:00:00")))


def vertrag(info=None, liste=(), malo="51234567890", **k):
    ag = {"isActive": True, "isRevoked": False, "isTerminated": False, "validFrom": "2026-06-01T00:00:00+02:00", "validTo": None,
          "product": {"code": "DEU-X", "fullName": "Octopus Go", "isTimeOfUse": True}, "unitRateInformation": info, "unitRateForecast": list(liste), **k}
    return {"data": {"account": {"allProperties": [{"electricityMalos": [{"maloNumber": malo, "agreements": [ag]}]}]}}}


def liste(n=192, von=datetime(2026, 12, 30, tzinfo=TZ), schritt=900, info=None):
    a = von.astimezone(timezone.utc)
    return [{"validFrom": (a + timedelta(seconds=schritt * i)).isoformat(), "validTo": (a + timedelta(seconds=schritt * (i + 1))).isoformat(),
             "unitRateInformation": info or tou(rate("", 20 + i % 96 / 10))} for i in range(n)]


def lese(r, now=NOW):
    return O.lese_vertraege(r, "A-1", now)


def test_konten():
    assert O.lese_konten({"data": {"viewer": {"accounts": [{"number": "A-1"}, {}, None]}}}) == ["A-1"]
    assert O.lese_konten(None) == [] and O.lese_konten({"data": None}) == []


def test_dynamisch_heute_und_morgen():
    v = lese(vertrag(tou(rate("", 22)), liste()))[0]
    p = O.viertel(v, NOW, TZ)
    assert v["art"] == "dyn" and len(p) == 192 and p[0]["start"].isoformat() == "2026-12-30T00:00:00+01:00"
    assert p[0]["ct"] == 20 and p[95]["ct"] == 29.5 and p[96]["ct"] == 20
    assert len(O.viertel(lese(vertrag(None, liste(96)))[0], NOW, TZ)) == 96  # morgen noch nicht da: Lücke statt Schätzung
    h = O.viertel(lese(vertrag(None, liste(48, schritt=3600, info=simple(21))))[0], NOW, TZ)
    assert len(h) == 192 and h[3]["ct"] == 21  # stündliche Liste


def test_preis_nach_uhrzeit():
    v = lese(vertrag(GO))[0]
    p = O.viertel(v, NOW, TZ)
    assert v["art"] == "fenster" and len(p) == 192
    assert [p[i]["ct"] for i in (0, 19, 20, 95, 96)] == [16.2, 16.2, 29.5, 29.5, 16.2]
    assert O.fenster_liste(v) == [{"name": "Günstig", "ct": 16.2, "zeit": ["00:00–05:00"]}, {"name": "Standard", "ct": 29.5, "zeit": ["05:00–24:00"]}]
    # eine Preisliste, deren Abschnitte mehrere Preise nennen, ist keine Preisliste
    assert lese(vertrag(GO, liste(20, info=GO)))[0]["art"] == "fenster"


def test_fenster_ueber_mitternacht_und_ganztags():
    v = lese(vertrag(tou(rate("STANDARD", 30, ("00:00:00", "00:00:00")), rate("LOW", 20, ("22:00:00", "06:00:00")))))[0]
    assert [O.fenster_ct(v["raten"], m) for m in (0, 359, 360, 1319, 1320)] == [20, 20, 30, 30, 20]


def test_umstellung_der_uhr():
    v = lese(vertrag(GO, validFrom="2026-01-01T00:00:00+01:00"))[0]
    for tag, n, guenstig in ((datetime(2026, 10, 25, 12, tzinfo=TZ), 100, 24), (datetime(2026, 3, 29, 12, tzinfo=TZ), 92, 16)):
        p = O.viertel(v, tag, TZ, 1)
        assert len(p) == n and sum(1 for x in p if x["ct"] == 16.2) == guenstig


def test_festpreis_und_unbrauchbares():
    v = lese(vertrag(simple(27.4)))[0]
    assert v["art"] == "fest" and O.viertel(v, NOW, TZ) == [] and lese(vertrag(None))[0]["art"] == "leer"
    assert lese(vertrag(GO, isActive=False)) == [] and lese(vertrag(GO, validTo="2026-12-01T00:00:00+01:00")) == []
    assert lese(vertrag(GO, validFrom="2027-02-01T00:00:00+01:00")) == [] and lese({"data": {"account": None}}) == []
    assert lese(vertrag(simple("nan"))) [0]["art"] == "leer"


def test_name_zeigt_nur_das_ende_der_zaehlernummer():
    v = lese(vertrag(GO))[0]
    assert v["name"] == "Octopus Go · Zähler …7890" and v["id"] == "A-1|51234567890"
    assert O.selbst_gesteuert({"tarif": "Intelligent Octopus Go"}) and not O.selbst_gesteuert(v)


def test_damalige_preise():
    g = rate("GO", 16.2, ("00:00:00", "05:00:00"), stand=[("2026-06-01", "2026-10-31", 14.0), ("2026-11-01", None, 16.2)])
    v = lese(vertrag(tou(rate("STANDARD", 29.5, ("05:00:00", "00:00:00")), g)))[0]
    h = lambda *a: int(datetime(*a, tzinfo=TZ).timestamp())  # noqa: E731
    r = O.stunden_damals(v, datetime(2026, 10, 31, tzinfo=TZ), datetime(2026, 11, 2, tzinfo=TZ), TZ)
    assert len(r) == 48 and r[h(2026, 10, 31, 3)] == 14.0 and r[h(2026, 11, 1, 3)] == 16.2 and r[h(2026, 11, 1, 5)] == 29.5
    assert min(O.stunden_damals(v, datetime(2026, 5, 31, tzinfo=TZ), datetime(2026, 6, 2, tzinfo=TZ), TZ)) == h(2026, 6, 1)  # nie vor Vertragsbeginn


def test_wahl_des_anbieters():
    an = lambda **k: types.SimpleNamespace(**{"connected": True, **k})  # noqa: E731
    H = lambda **k: types.SimpleNamespace(data={"fenster_heizung": k})  # noqa: E731
    t, o = an(), an(zeitvariabel=True)
    assert A.direkt(H()) is None and A.dienst(H(tibber=an(connected=False))) is None
    assert A.direkt(H(octopus=o)) == ("octopus", o) and A.direkt(H(octopus=an(zeitvariabel=False))) is None
    assert A.direkt(H(tibber=t, octopus=o))[0] == "tibber" and A.direkt(H(tibber=t, octopus=o), "octopus")[0] == "octopus"
    assert A.direkt(H(tibber=t, octopus=o, tarif=types.SimpleNamespace(cfg={"src": "octopus"})), "auto")[0] == "octopus"
