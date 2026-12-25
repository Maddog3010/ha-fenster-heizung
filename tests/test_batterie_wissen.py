"""Modul 13: Wetter, Prognose und Größe des Speichers lernen (reine Logik)."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

_s = importlib.util.spec_from_file_location("fh_batterie_wissen", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_wissen.py")
W = importlib.util.module_from_spec(_s)
_s.loader.exec_module(W)
TAG = [f"2026-12-{d:02d}" for d in range(1, 25)]


def test_prognose_je_himmel():
    solar = {d: {"f": 4.0, "a": 4.0 if i % 2 else 1.6} for i, d in enumerate(TAG)}
    tage = {d: {"himmel": 0 if i % 2 else 2} for i, d in enumerate(TAG)}
    assert W.pv_faktor(solar, tage, 0) == (1.0, 12) and W.pv_faktor(solar, tage, 2) == (0.4, 12)
    assert W.pv_faktor(solar, tage, 1)[0] == pytest.approx(.7, abs=.03)                       # diesen Himmel gab es noch nicht: alle Tage
    assert W.pv_faktor({}, {}, 2) == (W.PV_SICHER, 0) and W.pv_faktor({TAG[0]: {"f": 4, "a": None}}, {}, None)[1] == 0
    assert W.pv_faktor({d: {"f": 1.0, "a": 9.0} for d in TAG}, {}, None)[0] == 1.3              # nie mehr als etwas über der Prognose


def test_kaelte_lernen():
    tage = {d: {"temp": 10 - i % 10, "kwh": 8 + .4 * (i % 10)} for i, d in enumerate(TAG)}
    k, ref, n = W.kaelte(tage, "2026-12-25")
    assert k == pytest.approx(.4) and n == 24 and W.mehr_verbrauch((k, ref, n), ref - 5) == pytest.approx(2.0, abs=.02) and W.mehr_verbrauch((k, ref, n), ref + 2) < 0
    assert W.kaelte({d: tage[d] for d in TAG[:9]}, "2026-12-25")[0] == 0 and W.mehr_verbrauch((0, 0, 9), -10) == 0
    assert W.kaelte({d: {"temp": 5, "kwh": 9} for d in TAG}, "2026-12-25")[0] == 0              # immer gleich warm
    assert W.kaelte({d: {"temp": 25 + i % 5, "kwh": 9 + i % 5} for i, d in enumerate(TAG)}, "2026-12-25")[0] == 0   # Sommer sagt nichts über Kälte


def test_wetter_eines_tages():
    R = [{"h": h, "temp": h / 2, "bedingung": "sunny" if h < 9 else "cloudy"} for h in range(24)]
    assert W.vorhersage_tag(R) == {"temp": 5.8, "himmel": 2} and W.vorhersage_tag(R[:3]) is None and W.vorhersage_tag(None) is None
    w = W.Wissen()
    for t in ("2026-12-01", "2026-12-02"):
        for v in range(96):
            w.wetter(t, v // 4, 4.0, "sunny", lambda d: 9.123)
    assert w.tage == {"2026-12-01": {"temp": 4.0, "himmel": 0, "kwh": 9.12}}
    n = W.Wissen()
    n.laden(w.daten())
    assert n.tage == w.tage and n._t["n"] == 96
    n.laden({"tage": {"x": 1}, "mess": ["a", 2], "lauf": 5})
    W.Wissen().laden(None)


def entladen(w, von, bis, kwh, t=1000.0, nenn=2.0):
    n = 120
    for i in range(n + 1):
        w.messen(t + i * 30, von + (bis - von) * i / n, 0, kwh * 3_600_000 / (n * 30), nenn)
    w.messen(t + n * 30 + 30, bis, 500, 0, nenn)
    return t + 90000


def test_groesse_messen():
    w, t = W.Wissen(), 1000.0
    for _ in range(2):
        t = entladen(w, 90, 30, 1.05, t)
    assert w.groesse() is None                                                                  # erst ab drei Messungen
    t = entladen(w, 80, 40, .7, t)
    assert w.groesse() == pytest.approx(1.75, abs=.03)
    n = len(w.mess)
    t = entladen(w, 60, 45, .3, t)                                                              # zu kurz
    entladen(w, 90, 30, 6, t)                                                                   # unmöglich viel
    assert len(w.mess) == n


def test_sturm():
    assert W.sturm([{"art": "wind", "name": "Sturmböen", "stufe": 2}]) and not W.sturm([{"art": "wind", "stufe": 1}, {"art": "frost", "stufe": 3}]) and not W.sturm(None)


def _runden(v, n, cap=5.76, lad=.93, akku=.95, ent=.92, ger=True, luecke=False, von=20.0, bis=80.0, t=1e9, sonne=0.0):
    """n-mal von `von` auf `bis` Prozent laden und wieder entladen. Der Akku nimmt mehr auf, als er abgibt."""
    soc, dt = von, 60
    for _ in range(n):
        for richtung in (1, -1):
            while (soc < bis) if richtung > 0 else (soc > von):
                t += dt
                if richtung > 0:
                    pack = 800 * lad if ger else 800 * lad * akku
                    werte = (800 * lad if ger else 800, 0, 800 - sonne if ger else None, 0 if ger else None, sonne if ger else None)
                    soc += (pack * akku if ger else pack) * dt / 3_600_000 / cap * 100
                else:
                    werte = (0, 600 if ger else 600 * ent, 0 if ger else None, 600 * ent if ger else None, 0 if ger else None)
                    soc -= 600 * dt / 3_600_000 / cap * 100
                if luecke and int(t / dt) % 97 == 0:
                    t += 600
                v.zaehlen(t, soc, *werte, cap)
    return t


def test_verlust_messen():
    v = W.Verluste()
    assert v.stand(5.76) == {"wirk": None, "laden": None, "akku": None, "entladen": None, "kwh": 0, "noetig": 28.8}
    _runden(v, 6)
    s = v.stand(5.76)
    assert s["wirk"] is None and 18 < s["kwh"] < 24
    _runden(v, 4, t=2e9)
    s = v.stand(5.76)
    assert abs(s["wirk"] - .93 * .95 * .92 * 100) <= 1 and (s["laden"], s["akku"], s["entladen"]) == (93, 95, 92)
    u = W.Verluste()
    u.laden(v.daten())
    assert u.stand(5.76) == s
    u.laden({"teile": [{"ein": "x"}, 5], "jetzt": None})
    assert u.teile == []


def test_verlust_mit_luecken_sonne_und_anderem_ladestand():
    v = W.Verluste()
    _runden(v, 12, luecke=True, sonne=300)
    assert abs(v.stand(5.76)["wirk"] - 81) <= 1
    v = W.Verluste()       # am Ende steht der Akku voll statt leer
    t = _runden(v, 11)
    soc = 20.0
    while soc < 100:
        t += 60
        soc += 800 * .93 * .95 * 60 / 3_600_000 / 5.76 * 100
        v.zaehlen(t, soc, 800 * .93, 0, 800, 0, 0, 5.76)
    assert abs(v.stand(5.76)["wirk"] - 81) <= 1


def test_verlust_anderer_speicher_und_unsinn():
    v = W.Verluste()       # meldet nur Laden und Entladen
    _runden(v, 12, ger=False)
    s = v.stand(5.76)
    assert abs(s["wirk"] - .93 * .95 * .92 * 100) <= 2 and s["laden"] is None
    v = W.Verluste()       # gibt angeblich mehr ab, als er aufnimmt
    _runden(v, 14, akku=1.2)
    assert v.stand(5.76)["wirk"] is None and v.stand(5.76)["unklar"] is True
    v.zaehlen(1, None, 5, 5, 5, 5, 5, 5)
    v.zaehlen(2, 50, None, 5, 5, 5, 5, None)
