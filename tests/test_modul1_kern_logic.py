"""Modul 1 (2027.1.1n6): Rechentests für Ziel-Kette, Wetter, Vorheizen, Ersparnis, Auskühlen, Gaszähler und Raumluft."""
from __future__ import annotations

import importlib.util
import json
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
K = ROOT / "custom_components" / "fenster_heizung" / "kern"


def _lade(name):
    s = importlib.util.spec_from_file_location(name, K / f"{name}.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


W, Z, L = _lade("waerme_logic"), _lade("ziel_logic"), _lade("luft_logic")
WX = {"on": True, "mild": 12.0, "down": 1.0, "frost": 0.0, "up": 1.0}


# ---------------------------------------------------------------- Ziel-Kette
def test_automatik_verschiebt_hoechstens_zwei_grad():
    k = Z.kette(21, -1, -1, -1, 5, 30)
    assert k["ziel"] == 19 and k["delta"] == -2 and k["gedeckelt"]
    assert Z.text(k, "6:00") == "Heizplan 21 °C ab 6:00, Haus-Profil −1 °C, Wetter −1 °C, Hausplan −1 °C, zusammen höchstens ±2 °C: Ziel 19 °C"


def test_kette_nennt_nur_was_wirkt():
    k = Z.kette(21, 0, 0.5, 0, 5, 30)
    assert [s["k"] for s in k["schritte"]] == ["wetter"] and k["ziel"] == 21.5 and not k["gedeckelt"]
    assert Z.kette(21, 0, 0, 0, 5, 30)["schritte"] == []


def test_kette_bleibt_im_erlaubten_bereich():
    assert Z.kette(5.5, -1, 0, 0, 5, 30)["ziel"] == 5


def test_wetter_gleitet_statt_zu_springen():
    werte, v = [], 0.0
    for t in range(-4, 17):
        v = Z.wetter_gleitend(WX, float(t), False, v)
        werte.append(v)
    assert werte[0] == 1 and werte[-1] == -1
    assert all(abs(a - b) <= 0.5 for a, b in zip(werte, werte[1:])) and werte == sorted(werte, reverse=True)


def test_wetter_pendelt_nicht():
    v = Z.wetter_gleitend(WX, 4.4, False, 0.0)
    folge = [v := Z.wetter_gleitend(WX, t, False, v) for t in (4.6, 4.4, 4.6, 4.4, 4.6)]
    assert len(set(folge)) == 1


def test_wetter_aus_oder_unbekannt():
    assert Z.wetter_gleitend({**WX, "on": False}, -10, False, 1.0) == 0 and Z.wetter_gleitend(WX, None, False, 1.0) == 0
    assert Z.wetter_gleitend(WX, 8, True, 0.0) == -1, "Sonne zählt wie fünf Grad mehr"
    assert Z.wetter_gleitend({**WX, "mild": -5.0}, -10, False, 0.0) == 1, "vertauschte Grenzen stürzen nicht ab"


# ---------------------------------------------------------------- Vorheizen
def _mess(*paare):
    return [{"min_per_k": m, "out": a} for a, m in paare]


@pytest.mark.parametrize(("grad", "je_std", "minuten"), [(3, 2, 90), (4, 1.5, 160), (5, 2, 150), (6, 1, 180), (0, 2, 0)])
def test_vorlauf_mit_vollem_temperatursprung(grad, je_std, minuten):
    """Beispiel 2 aus dem Konzept: bisher waren es in allen Fällen höchstens 90 Minuten."""
    assert W.vorlauf(grad, 60 / je_std, 180) == minuten


def test_aufheizzeit_haengt_von_der_kaelte_ab():
    m = _mess((-8, 48), (-5, 45), (0, 38), (4, 34), (9, 28), (12, 25))
    assert W.minuten_je_grad(m, -8) > 45 and W.minuten_je_grad(m, 12) < 27
    assert W.minuten_je_grad(m, None) == 36
    assert W.minuten_je_grad(m, -40) <= 72, "nie mehr als das Doppelte des mittleren Werts"


def test_wenige_messungen_nehmen_den_mittleren_wert():
    assert W.minuten_je_grad(_mess((0, 30), (5, 40)), 0) is None
    assert W.minuten_je_grad(_mess((0, 30), (5, 40), (9, 50)), -10) == 40
    assert W.minuten_je_grad(_mess((5, 30), (5.5, 40), (6, 50), (5, 41), (6, 39)), -10) == 40, "alle beim selben Wetter gemessen"
    assert W.minuten_je_grad(_mess((-5, 20), (0, 25), (5, 30), (8, 35), (10, 40)), -10) == 30, "verkehrter Zusammenhang wird nicht geglaubt"


# ---------------------------------------------------------------- Ersparnis
def test_ersparnis_nur_wenn_der_raum_waerme_brauchte():
    assert W.pause_spart(0.6, 0.5, 19, 21) == pytest.approx(0.3) and W.pause_spart(0.6, 0.5, 22, 21) == 0
    assert W.pause_spart(0.6, 0.5, None, 21) == pytest.approx(0.3)


def test_nachheizen_wird_abgezogen():
    assert W.nachheizen(20, 21, 19) == pytest.approx(0.6) and W.nachheizen(20, 19, 20) == 0 and W.nachheizen(20, None, 19) == 0


# ---------------------------------------------------------------- Auskühlen
def test_auskuehlzeit_und_restwaerme():
    tau = W.auskuehlzeit(21, 20, 1, 3)
    assert 55 < tau < 62
    assert 80 < W.restwaerme(21, 1, tau) < 100
    assert W.auskuehlzeit(21, 20.8, 1, 3) is None and W.auskuehlzeit(21, 20, 1, 0.5) is None and W.auskuehlzeit(21, 20, 19, 3) is None
    assert W.restwaerme(20, 19.8, tau) == 0


# ---------------------------------------------------------------- Gaszähler
def test_abgleich_mit_dem_gaszaehler_ist_vorsichtig():
    assert W.abgleich(1.0, 40, 60, 10) == pytest.approx(1.05)
    assert W.abgleich(1.0, 40, 60, None) == 1.0, "ohne bekannten Warmwasser-Anteil kein Abgleich"
    assert W.abgleich(1.0, 1, 60, 10) == 1.0 and W.abgleich(1.0, 40, 8, 10) == 1.0
    f = 1.0
    for _ in range(60):
        f = W.abgleich(f, 20, 80, 0)
    assert f == 2.0


def test_warmwasser_aus_tagen_ohne_heizung():
    assert W.warmwasser_je_tag([[8, 0], [9, 0.2]]) is None
    assert W.warmwasser_je_tag([[8, 0], [9, 0.2], [60, 45], [10, 0]]) == 9


# ---------------------------------------------------------------- Raumluft
@pytest.mark.skipif(not shutil.which("node"), reason="node fehlt")
def test_raumluft_wie_in_der_oberflaeche():
    src = (ROOT / "frontend-src" / "parts" / "02-konstanten.js").read_text(encoding="utf-8")
    teil = src[src.index("const esat ="):src.index("const cdown =")]
    F = [[t, rh, a, ra] for t in (17, 20, 23) for rh in (35, 55, 70) for a, ra in ((None, None), (-8, 85), (4, 90), (12, None), (24, 60))]
    js = subprocess.run(["node", "-e", f"{teil}\nconsole.log(JSON.stringify({json.dumps(F)}.map(([t, r, a, b]) => {{ const c = airCalc(t, r, a, b); return [c.lvl, c.dry, ventMin(a), Math.round(c.rs)]; }})))"], capture_output=True, text=True, check=True).stdout
    for f, j in zip(F, json.loads(js)):
        p = L.luft(*f)
        assert [p["stufe"], p["lueften_hilft"], p["minuten"]] == j[:3] and abs(p["wandfeuchte"] - j[3]) <= 1, f


def test_taupunkt():
    assert L.taupunkt(20, 50) == pytest.approx(9.3, abs=0.1) and L.absolut(20, 50) == pytest.approx(8.6, abs=0.1)
