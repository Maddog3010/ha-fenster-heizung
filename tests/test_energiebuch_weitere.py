"""Energiebuch E4: weitere Kosten (Module 15, 17, 20) und Buchungen."""
from __future__ import annotations

import pathlib
import sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_abrechnung as TA  # noqa: E402
import test_kern_energie as TK  # noqa: E402

W = TK._lade("energiebuch_weitere.py", "energiebuch_weitere")
L = TA.L


def _abr(**k):
    return L.clean_data({
        "contracts": [
            {"id": "st1", "sparte": "strom", "anbieter": "Tibber", "beginn": "2026-01-01", "periods": [{"ab": "2026-01-01", "ap": 30, "gp": 36.5}]},
            {"id": "ga1", "sparte": "gas", "beginn": "2026-01-01", "ende": "2026-12-10", "meters": ["mg"], "brennwert": 10, "zustand": 1, "periods": [{"ab": "2026-01-01", "ap": 10, "gp": 0}], "einmal": [{"d": "2026-12-05", "betrag": 25, "text": "Zählerwechsel"}]},
            {"id": "ga2", "sparte": "gas", "beginn": "2026-12-11", "meters": ["mg"], "brennwert": 10, "zustand": 1, "periods": [{"ab": "2026-12-11", "ap": 20, "gp": 0}]}],
        "meters": [{"id": "mg", "art": "gas", "name": "Gas", "readings": [{"t": "2026-12-01T00:00", "v": 100, "src": "manuell"}, {"t": "2026-12-31T00:00", "v": 160, "src": "manuell"}]}],
        "fahrzeuge": [{"id": "byd", "name": "BYD", "antrieb": "elektro", "fix": {"vers": 365}, "eintraege": [
            {"id": "e1", "t": "2026-12-07T18:00", "art": "laden_weg", "menge": 40, "betrag": 21.35}, {"id": "e2", "t": "2026-12-08T18:00", "art": "laden_haus", "menge": 10, "betrag": 3},
            {"id": "e3", "t": "2026-12-09T10:00", "art": "fix", "fix": "reifen", "betrag": 80}, {"id": "e4", "t": "2026-12-09T11:00", "art": "km", "km": 100}]}],
        "vorraete": [{"id": "salz", "art": "salz", "buchungen": [{"id": "b1", "t": "2026-12-03T09:00", "art": "kauf", "menge": 2, "betrag": 14}, {"id": "b2", "t": "2026-12-04T09:00", "art": "entnahme", "menge": 1}]}],
        "opts": {"muell": {"grund": 73}}, **k})


MUELL = {"ev": [(f"2026-{m:02d}-15", "rest") for m in range(1, 13)] + [("2026-12-16", "bio"), ("2027-01-15", "rest")], "cost": {"on": True, "fee": 8.2, "incl": 10, "count": "cal"}, "hist": [], "skip": "", "since": ""}
WART = [{"name": "Filter getauscht", "hist": [{"d": "2026-12-23", "cost": 14.95, "note": "Lüftung"}, {"d": "2026-11-01", "cost": 5}, {"d": "2026-12-24"}]}]


def _s(**k):
    return W.sammeln({"heute": "2026-12-30", "seit": "2026-11-15", "abr": _abr(), "wartung": WART, "muell": MUELL, **k}, L)


def test_summen_im_dezember():
    x = {r["id"]: r for r in W.summen(_s(), "2026-12-01", "2026-12-31")}
    assert x["strom"]["eur"] == pytest.approx(36.5 * 12 * 30 / 365), "vom Strom nur der Grundpreis"
    assert x["gas"]["eur"] == pytest.approx(10 * 2 * 10 * 0.10 + 20 * 2 * 10 * 0.20), "zwei Verträge nacheinander, jeder mit seinem Preis"
    assert x["weg"]["eur"] == 21.35 and x["vorrat"]["eur"] == 14 and x["wartung"]["eur"] == 14.95 and x["gebuehr"]["eur"] == 25
    assert x["auto"]["eur"] == pytest.approx(80 + 30) and x["muell"]["eur"] == pytest.approx(8.2 + 73 * 30 / 365), "zwölfte Leerung, dazu die Grundgebühr"
    assert "tanken" not in x and [r["eur"] for r in W.summen(_s(), "2026-12-01", "2026-12-31")] == sorted((r["eur"] for r in x.values()), reverse=True)


def test_tage_ergeben_genau_den_monat():
    s = _s()
    tage = [f"2026-12-{i:02d}" for i in range(1, 32)]
    einzeln = sum(r["eur"] for a, b in zip(tage, tage[1:]) for r in W.summen(s, a, b))
    assert einzeln == pytest.approx(sum(r["eur"] for r in W.summen(s, tage[0], tage[-1])), abs=0.01)


def test_muell_zaehlt_wie_modul_17():
    c = MUELL["cost"]
    assert W.leerungen(MUELL["ev"], c, [], "", "", "2026-12-30") == ["2026-11-15", "2026-12-15"]
    assert W.leerungen(MUELL["ev"], c, [{"k": "rest", "act": "skip", "d": "2026-03-15"}], "", "", "2026-12-30") == ["2026-12-15"]
    assert W.leerungen(MUELL["ev"], {**c, "count": "out"}, [{"k": "rest", "act": "out", "d": "2026-12-15"}], "", "2026-11-01", "2026-12-30") == ["2026-12-15"], "nur Leerungen, bei denen die Tonne draußen war"
    assert not W.leerungen(MUELL["ev"], {**c, "on": False}, [], "", "", "2026-12-30") and not W.leerungen(MUELL["ev"], {**c, "incl": 0}, [], "", "", "2026-12-30")


def test_buchungen():
    lad = [{"start": "2026-12-05T13:18:00+01:00", "kwh": 5.0, "pv": 4.0, "cost": 0.3, "veh": "BYD"}, {"start": "2026-11-30T20:40:00+01:00", "kwh": 28, "cost": 9}, {"start": "2026-12-29T18:21:00+01:00", "kwh": 2, "cost": 0.4, "running": True}]
    from datetime import datetime, timezone
    t = datetime(2026, 12, 6, 12, tzinfo=timezone.utc).timestamp()
    lauf = [{"d": "sp", "n": "Spüler", "t": t, "kwh": 1.1, "g": 0.5, "c": 0.17}, {"d": "ev", "n": "Auto", "t": t, "kwh": 9, "g": 9, "c": 3}, {"d": "weg", "n": "Alter Trockner", "t": t, "kwh": 2, "g": 2, "c": 0.6}]
    r = W.buchungen(_s(), "2026-12-01", "2026-12-31", lad, lauf, {"sp": {"name": "Spülmaschine", "typ": "spuel"}, "ev": {"typ": "eauto"}})
    n = [x["name"] for x in r["b"]]
    assert n[0] == "Auto geladen" and r["b"][0]["laeuft"] and "Auto geladen (BYD)" in n and len([x for x in r["b"] if x["m"] == "ev"]) == 2
    assert "Spülmaschine" in n and "Alter Trockner" in n and "Auto" not in n, "das Auto in Modul 4 zählt in Modul 8"
    b = next(x for x in r["b"] if x["name"] == "Auto geladen (BYD)")
    assert (b["kwh"], b["netz"], b["eur"]) == (5.0, 1.0, 0.3)
    assert {"Filter getauscht", "Zusätzliche Leerung", "Unterwegs geladen: BYD", "Zählerwechsel", "BYD: Reifen"} <= set(n) and r["mehr"] == 0
    assert [x["t"][:16] for x in r["b"]] == sorted((x["t"][:16] for x in r["b"]), reverse=True)
    f = {x["name"]: x for x in r["fest"]}
    assert f["Grundpreis Strom"]["text"] == "Tibber" and "BYD: Steuer, Versicherung" in f and "Müll, Grundgebühr" in f


def test_leer_und_ohne_modul():
    s = W.sammeln({"heute": "2026-12-30"}, L)
    assert W.summen(s, "2026-12-01", "2026-12-31") == [] and s["ab"] == ""
    ohne = W.sammeln({"heute": "2026-12-30", "abr": _abr(meters=[])}, L)
    assert not [x for x in W.summen(ohne, "2026-12-01", "2026-12-31") if x["id"] == "gas"], "ohne Zählerstand gibt es keinen erfundenen Gasverbrauch"


def test_zaehlerstand_nur_geschaetzt_wenn_er_fehlt():
    m = lambda *t: [{"readings": [{"t": f"{x}T00:05", "v": i} for i, x in enumerate(t)]}]  # noqa: E731
    f = lambda ms, a="2026-12-01", b="2026-12-31": W.zaehler_stand(ms, a, b, "2026-12-30")  # noqa: E731
    assert f(m(*[f"2026-12-{i:02d}" for i in range(1, 31)])) == {}, "ein Sensor mit täglichem Stand ist gemessen"
    assert f(m("2026-11-01", "2026-12-12")) == {"seit": "2026-12-12", "verteilt": "1"}
    assert f(m("2026-11-15", "2026-12-15", "2026-12-30")) == {"verteilt": "1"}
    assert f(m("2026-12-01", "2026-12-30")) == {}, "Stände genau an den Grenzen reichen für den ganzen Monat"
    assert f([]) == {}
