"""Modul 13: Plan für die nächsten Stunden (reine Logik)."""
from __future__ import annotations

import importlib.util
import pathlib
import random

import pytest

_s = importlib.util.spec_from_file_location("fh_batterie_plan", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_plan.py")
P = importlib.util.module_from_spec(_s)
_s.loader.exec_module(P)
T0 = 1797663600 // 3600 * 3600


def ein(preise, soc=30, pv=None, **k):
    return {"jetzt": T0, "preise": [(T0 + i * 3600, float(c)) for i, c in enumerate(preise)], "pv": {T0 + i * 3600: v for i, v in enumerate(pv or [])}, "last": {}, "uhr": lambda t: 0,
            "soc": soc, "cap": 5.76, "min": 20, "ziel": 80, "lade": 0.8, "raus": 0.8, "wirk": 0.8, "vorteil": 5, **k}


def arten(p):
    return [(b["art"], (b["s"] - T0) // 3600, (b["e"] - T0) // 3600) for b in p["bloecke"]]


def test_flacher_preis_macht_nichts():
    p = P.planen(ein([30] * 24))
    assert p["bloecke"] == [] and p["spart"] == 0


def test_billige_nacht_teurer_abend():
    p = P.planen(ein([30, 12, 12, 30, 30, 30, 45, 45, 30], soc=20))
    netz = [b for b in p["bloecke"] if b["art"] == "netz"]
    assert netz and all(T0 + 3600 <= b["s"] and b["e"] <= T0 + 3 * 3600 for b in netz) and p["spart"] > 0
    assert netz[0]["spaeter"]["ct"] == 45


def test_halten_fuer_die_teure_stunde():
    p = P.planen(ein([25, 25, 25, 48, 48], soc=35, vorteil=20))
    assert p["bloecke"] and p["bloecke"][0]["art"] == "halten" and p["bloecke"][0]["e"] <= T0 + 3 * 3600


def test_kleiner_unterschied_lohnt_nicht():
    assert P.planen(ein([28, 30, 31, 33, 33], soc=20))["bloecke"] == []              # Verluste und Mindestvorteil fressen es auf


def test_viel_sonne_kein_netzladen():
    p = P.planen(ein([10, 10, 30, 30, 30, 30, 45, 45], soc=20, pv=[0, 0, 3, 3, 3, 0, 0, 0]))
    assert not [b for b in p["bloecke"] if b["art"] == "netz"]


def test_nie_teurer_und_immer_in_den_grenzen():
    z = random.Random(13)
    for _ in range(60):
        soc = z.randint(5, 100)
        p = P.planen(ein([z.uniform(-5, 60) for _ in range(z.randint(1, 36))], soc=soc, pv=[z.uniform(0, 2) for _ in range(12)]))
        assert p["spart"] >= 0
        for k in p["kurve"]:
            assert min(soc, 20) - 1 <= k["soc"] <= 100
        for b in p["bloecke"]:
            assert b["s"] < b["e"] and b["kwh"] > 0
            if b["art"] == "netz":
                assert b["soc"] <= 81 and b["kwh"] <= 0.81 * (b["e"] - b["s"]) / 3600


def test_preise_und_verbrauch_einlesen():
    R = [{"s": T0 + i * 900, "d": 900, "ct": [10, 20, 30, 40][i % 4]} for i in range(8)]
    assert P.preisreihe(R, T0 + 600) == [(T0, 25.0), (T0 + 3600, 25.0)]
    assert P.preisreihe([{"s": T0, "d": 86400, "ct": 30}], T0) == [] and P.preisreihe(None, T0) == []
    assert len(P.preisreihe([{"s": T0, "d": 3600, "ct": 1}, {"s": T0 + 7200, "d": 3600, "ct": 1}], T0)) == 1   # Lücke: nur bis dahin planen
    S = {f"2026-12-{d:02d}": {"18": [0.1, 0.2, 0.3, 9]} for d in range(1, 6)} | {"2026-12-06": {"19": [1, 1, 1], "20": None}, "2026-12-09": {"18": [9, 9, 9]}}
    assert P.verbrauch(S, "2026-12-09") == {18: pytest.approx(0.6)}


def test_zeitleiste_ist_lueckenlos_und_nennt_jede_taetigkeit():
    p = P.planen(ein([30, 12, 12, 30, 30, 30, 45, 45, 45, 45], soc=25, pv=[0, 0, 0, 0, 1.5, 0, 0, 0, 0, 0], ladepv=1.2, pvhalt=True))
    F = p["phasen"]
    assert F[0]["s"] == T0 and F[-1]["e"] == T0 + 10 * 3600 and all(a["e"] == b["s"] and a["art"] != b["art"] for a, b in zip(F, F[1:], strict=False))
    assert {"netz", "sonne", "entladen"} <= {x["art"] for x in F} <= {"netz", "sonne", "halten", "entladen", "ruht"}
    assert [k["tut"] for k in p["kurve"]] == [x["art"] for x in F for _ in range((x["e"] - x["s"]) // 3600)]
    assert p["summe"]["netz"] > 0 and p["summe"]["sonne"] > 0 and p["summe"]["raus"] > 0


def test_halten_laesst_die_sonne_weiter_laden():
    k = dict(soc=40, pv=[0, 1.2, 1.2, 0, 0, 0], ladepv=1.2)
    a, b = (P.planen(ein([28, 28, 28, 28, 50, 50], pvhalt=h, **k)) for h in (True, False))
    assert a["kurve"][-1]["soc"] >= b["kurve"][-1]["soc"] and a["spart"] >= b["spart"]


def test_ausgelassene_stunden_bleiben_frei():
    E = ein([30, 12, 12, 30, 30, 30, 45, 45, 30], soc=20)
    assert any(b["art"] == "netz" for b in P.planen(E)["bloecke"])
    weg = [T0 + 3600, T0 + 7200]
    p = P.planen({**E, "weg": weg})
    assert not [b for b in p["bloecke"] if b["s"] in weg] and all(not k["art"] for k in p["kurve"] if k["s"] in weg)


def test_auto_laedt_akku_wartet():
    E = ein([12, 12, 30, 30, 45, 45], soc=20, autohalt=True, auto=[{"s": T0, "e": T0 + 7200, "kwh": 22}])
    p = P.planen(E)
    assert [k["tut"] for k in p["kurve"][:2]] == ["auto", "auto"] and p["kurve"][0]["auto"] == 11
    assert P.planen({**E, "autonetz": True})["phasen"][0]["art"] == "netz"                       # beides zugleich erlaubt
    q = P.planen(ein([30] * 6, soc=60, auto=[{"s": T0, "e": T0 + 3600, "kwh": 5}]))              # ohne Sperre versorgt der Akku auch das Auto
    assert q["kurve"][0]["tut"] == "entladen" and q["kurve"][0]["last"] > 5


def test_auto_nimmt_die_sonne_zuerst():
    k = dict(soc=30, pv=[3, 3, 3, 0, 0, 0], ladepv=1.2, autohalt=True)
    a, b = P.planen(ein([30] * 6, **k)), P.planen(ein([30] * 6, auto=[{"s": T0, "e": T0 + 7200, "kwh": 4}], **k))
    assert b["summe"]["sonne"] < a["summe"]["sonne"] and [x["tut"] for x in b["kurve"][:3]] == ["auto", "auto", "sonne"]


def test_verbrauch_ohne_auto_und_nach_wochentag():
    S = {f"2026-12-{d:02d}": {"18": [0, 0, 9.0 if d % 2 else 0.5]} for d in range(1, 21)}
    assert P.verbrauch(S, "2026-12-21", ohne={(f"2026-12-{d:02d}", 18) for d in range(1, 21, 2)}) == {18: 0.5}
    W = {f"2026-12-{d:02d}": {"9": [0, 0, 2.0 if d in (5, 6, 12, 13, 19, 20) else 1.0]} for d in range(1, 21)}
    assert P.verbrauch(W, "2026-12-21", frei=True) == {9: 2.0} and P.verbrauch(W, "2026-12-21", frei=False) == {9: 1.0}


def test_viertelstunden():
    R = [{"s": T0 + i * 900, "d": 900, "ct": [10, 20, 30, 40][i % 4]} for i in range(8)]
    assert P.raster(R) == 900 and P.raster([{**x, "ct": 5} for x in R]) == 3600 and P.raster([{"s": T0, "d": 3600, "ct": 1}]) == 3600 and P.raster(None) == 3600
    assert P.preisreihe(R, T0 + 1000, 900)[:2] == [(T0 + 900, 20.0), (T0 + 1800, 30.0)]
    E = ein([1], soc=20, last={T0 + i * 900: .8 for i in range(48)}, uhr=lambda t: t)
    E |= {"d": 900, "preise": [(T0 + i * 900, 12.0 if 5 <= i < 11 else 45.0 if i >= 30 else 36.0) for i in range(48)]}
    p = P.planen(E)
    assert arten(p) and p["bloecke"][0]["s"] == T0 + 5 * 900 and p["bloecke"][0]["e"] == T0 + 11 * 900
    assert p["bloecke"][0]["kwh"] == pytest.approx(.8 * 1.5, abs=.01) and p["kurve"][0]["last"] == .8              # Leistung bleibt Leistung


def test_viertelstunden_springen_nicht():
    """Sägezahn innerhalb der Stunde: wenige lange Abschnitte statt ständigem Hin und Her, und schnell gerechnet."""
    import time
    z = random.Random(3)
    E = ein([1], soc=45, cap=5.76, pvhalt=True, pv=[1.0 if 3 <= i < 7 else 0 for i in range(36)])
    E |= {"d": 900, "preise": [(T0 + i * 900, 30 + (8 if i // 4 % 12 > 7 else 0) + (1.4, .3, -.5, -1.2)[i % 4] + z.uniform(-.3, .3)) for i in range(144)]}
    t = time.perf_counter()
    p = P.planen(E)
    assert time.perf_counter() - t < 1.5 and p["spart"] > 0 and len(p["phasen"]) <= 16, len(p["phasen"])
    assert all(b["e"] - b["s"] >= 1800 for b in p["bloecke"])


def test_laufendes_geraet_kommt_auf_den_verbrauch():
    ohne = P.planen(ein([30] * 6, soc=80))
    mit = P.planen(ein([30] * 6, soc=80, extra=[{"s": T0, "e": T0 + 2 * 3600, "kwh": 2.0}]))
    a, b = ([k["last"] for k in p["kurve"]] for p in (ohne, mit))
    assert [round(y - x, 2) for x, y in zip(a, b)] == [1.0, 1.0, 0, 0, 0, 0]
    assert mit["kurve"][2]["soc"] < ohne["kurve"][2]["soc"]


def test_grenzen_fuer_sparpilot_2():
    p = [20] * 8 + [40] * 4 + [30] * 4
    von = T0 + 8 * 3600
    g = {"netz_max": 60, "netz_ct": 25.0, "aufheben": [{"von": von, "bis": von + 4 * 3600, "pct": 50}]}
    e = ein(p, soc=20)
    r = P.planen({**e, "grenzen": g})
    soc = {int(k["s"]): k["soc"] for k in r["kurve"]}
    assert soc[von - 3600] >= 48 and max(soc.values()) <= 61, soc    # zu Beginn der teuren Zeit ist genug da, nie über der Grenze
    teuer = P.planen({**e, "grenzen": {**g, "netz_ct": 10.0}})
    assert not [b for b in teuer["bloecke"] if b["art"] == "netz"]    # über der Preisgrenze wird nicht geladen
    voll = P.planen({**ein(p, soc=100), "grenzen": g})
    assert not [b for b in voll["bloecke"] if b["art"] == "netz"]     # schon voll: kein Netzladen mehr


def test_sparpilot_3_verguetung_und_verschleiss():
    h = 3600
    ein = {"jetzt": 1000 * h, "preise": [((1000 + i) * h, 30.0) for i in range(6)], "d": h, "pv": {(1000 + i) * h: 2.0 for i in range(3)}, "last": {}, "uhr": lambda t: t,
           "soc": 20, "cap": 5.0, "min": 10, "ziel": 90, "lade": 1.0, "raus": 0.8, "wirk": 0.8, "vorteil": 2, "pvf": lambda s: 1.0}
    assert "export" not in P.sparpilot3(ein).values() and "export" not in [x["art"] for x in P.planen(ein)["kurve"]]
    assert "export" in P.sparpilot3({**ein, "verg": 29.0, "verschleiss": P.VERSCHLEISS_CT}).values()   # einspeisen bringt mehr als speichern
    billig = {**ein, "pv": {}, "preise": [((1000 + i) * h, 20.0 if i < 2 else 30.0) for i in range(6)]}
    assert "netz" in P.sparpilot3(billig).values() and "netz" not in P.sparpilot3({**billig, "verschleiss": 10}).values()
