"""Modul 13: Auftrag an die KI und Prüfung ihrer Antwort (reine Logik)."""
from __future__ import annotations

import importlib.util
import pathlib
from datetime import UTC, datetime

import pytest
from test_batterie_plan import P, T0, ein

_s = importlib.util.spec_from_file_location("fh_batterie_ki_logic", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_ki_logic.py")
K = importlib.util.module_from_spec(_s)
_s.loader.exec_module(K)
SL = [T0 + i * 900 for i in range(40)]
u = lambda i: datetime.fromtimestamp(T0 + i * 900, UTC).strftime("%Y-%m-%d %H:%M")  # noqa: E731
b = lambda art, a, e: {"art": art, "von": u(a), "bis": u(e)}  # noqa: E731


def test_gute_antwort():
    r = K.pruefen('Gern!\n```json\n{"satz": "Lädt <b>nachts</b>", "bloecke": [{"art": "Warten", "von": "%s", "bis": "%s"}, {"art": "netz", "von": "%s", "bis": "%s"}], "gruende": [{"titel": "x", "text": "y"}, 5], "verstanden": [{"nr": 1, "text": "Gäste", "bis": "2026-12-26"}]}\n```' % (u(0), u(4), u(4), u(8)), SL, 900, UTC)
    assert [r["arten"][s] for s in SL[:9]] == ["halten"] * 4 + ["netz"] * 4 + [""] and r["satz"] == "Lädt b nachts /b" and r["gruende"] == [{"t": "x", "u": "y"}] and r["verstanden"][1] == {"text": "Gäste", "bis": "2026-12-26"}
    assert set(K.pruefen({"bloecke": []}, SL, 900, UTC)["arten"].values()) == {""}
    assert K.pruefen({"bloecke": [b("netz", 0, 2), b("netz", 1, 3)]}, SL, 900, UTC)["arten"][SL[2]] == "netz"      # gleiches darf überlappen


@pytest.mark.parametrize("a", [None, "kein json", "{kaputt", '{"plan": 1}', {"bloecke": "x"}, {"bloecke": [{"art": "explodieren", "von": u(0), "bis": u(1)}]}, {"bloecke": [{"art": "netz", "von": "gestern", "bis": u(1)}]},
                               {"bloecke": [b("netz", 3, 3)]}, {"bloecke": [b("netz", 0, 4), b("warten", 2, 6)]}, {"bloecke": [b("netz", 900, 910)]}, {"bloecke": [b("netz", 0, 1)] * 61}, {"bloecke": [5]}, "[1]"])
def test_schlechte_antwort(a):
    with pytest.raises(ValueError, match="KI"):
        K.pruefen(a, SL, 900, UTC)


def test_grenzen_gelten_auch_fuer_die_ki():
    """Alles auf Laden: höchstens bis zum Ziel. Alles auf Entladen: nie unter die Untergrenze."""
    E = ein([30] * 24, soc=50, weg=[T0 + 3600 + i * 900 for i in range(4)])
    p = P.bewerten(E, {T0 + i * 3600: "netz" for i in range(24)})
    assert max(k["soc"] for k in p["kurve"]) <= 80 and p["kurve"][1]["art"] == "" and p["spart"] < 0                # eine schlechte Idee zeigt auch einen Nachteil
    assert min(k["soc"] for k in P.bewerten(E, {})["kurve"]) >= 20
    A = {**E, "autohalt": True, "auto": [{"s": T0, "e": T0 + 7200, "kwh": 10}], "weg": []}
    assert P.bewerten(A, {})["kurve"][0]["soc"] == 50                                                             # nichts fließt ins Auto


def test_eigener_plan_bleibt_bei_bewerten_gleich():
    E = ein([30, 12, 12, 30, 30, 30, 45, 45, 30], soc=20)
    p = P.planen(E)
    assert P.bewerten(E, {int(k["s"]): k["art"] for k in p["kurve"]}) == p


def test_negative_preise_und_schonen():
    E = ein([30, -5, -6, -5, 30, 45, 45], soc=20, cap=2.0, neg=True)
    p = P.planen(E)
    assert max(k["soc"] for k in p["kurve"]) > 90 and any(x.get("voll") for x in p["bloecke"]) and max(k["soc"] for k in P.planen({**E, "neg": False})["kurve"]) <= 80
    S = ein([12] * 8 + [45] * 3, soc=20, cap=2.0, ziel=100, schonen=True)
    a, c = P.planen(S), P.planen({**S, "schonen": False})
    voll = lambda p: sum(k["soc"] > 95 for k in p["kurve"][:8])  # noqa: E731
    assert voll(a) <= voll(c) and voll(a) <= 2 and a["spart"] == pytest.approx(c["spart"], abs=.03)


def test_auftrag():
    E = {**ein([30, 12, 12, 30, 45], soc=20), "d": 3600}
    t = K.auftrag({"jetzt": datetime.fromtimestamp(T0, UTC), "tz": UTC, "plan": P.planen(E), "ein": E, "cap": 5.76, "min": 20, "ziel": 80, "soc": 20, "tag": [("Heute", "Freitag, Feiertag (1. Weihnachtstag)")], "wetter": "trüb", "haus": ["Geplant: Warmwasser"],
                   "notizen": ["Am Samstag kommen acht Gäste"], "rueck": ["2026-12-24: gespart 0.74 €"]})
    assert t.count(" | ") >= 30 and "Weihnachtstag" in t and "acht Gäste" in t and "nur mit JSON" in t and "0.74" in t and len(t) < 4000


def test_sauber():
    k = K.sauber(None)
    assert k["an"] == "aus" and k["max"] == 6 and not k["wissen"]["zuhause"] and not k["wissen"]["kalender"]
    k = K.sauber({"an": "plant", "weg": "abo", "ent": "light.x", "max": 99, "kalender": ["calendar.a", "light.b", 5], "land": "XX", "wissen": {"zuhause": True, "geraete": "x"}})
    assert k == {"an": "plant", "weg": "abo", "ent": "", "max": 12, "pilot": 1, "kalender": ["calendar.a"], "land": "", "wissen": {"zuhause": True, "kalender": False, "waerme": True, "geraete": True, "hausplan": True}}
