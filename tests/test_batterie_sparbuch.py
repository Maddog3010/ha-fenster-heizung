"""Modul 13: Sparbuch (reine Logik)."""
from __future__ import annotations

import calendar
import importlib.util
import pathlib

import pytest

_s = importlib.util.spec_from_file_location("fh_batterie_sparbuch", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_sparbuch.py")
S = importlib.util.module_from_spec(_s)
_s.loader.exec_module(S)
MT = lambda m: calendar.monthrange(int(m[:4]), int(m[5:]))[1]  # noqa: E731


class Haus:
    """Ein einfacher Speicher von 2 kWh, der tut, was man ihm sagt."""

    def __init__(self, soc=20.0, tag="2026-12-24"):
        self.b, self.t, self.e, self.tag, self.v = S.Sparbuch(), 1000.0, 2 * soc / 100, tag, 0
        self.b._ts = self.t

    def lauf(self, minuten, ct, last=.6, pv=0.0, tat="", modus="plan", ohne_ki=None):
        for _ in range(minuten * 2):
            std, bed, w, r = 30 / 3600, last - pv, (0, 0, 0), 0.0
            if tat == "netz":
                lad = min(.8, max(0, 1.6 - self.e) / .8 / std)
                self.e += lad * std * .8
                w, r = (0, lad * 1000, 0), -lad
            elif bed < 0:
                so = min(-bed, 1.2, max(0, 2 - self.e) / .8 / std)
                self.e += so * std * .8
                w, r = (so * 1000, 0, 0), -so
            elif tat != "halten":
                r = min(bed, .8, max(0, self.e - .4) / std)
                self.e -= r * std
                w = (0, 0, r * 1000)
            self.t += 30
            self.b.zaehlen(self.t, self.tag, int(self.v) % 96, w, {"ct": ct, "verg": 8.0, "bezug": (bed - r) * 1000, "haus": r * 1000, "direkt": 0, "soc": self.e / 2 * 100, "cap": 2.0, "emin": .4, "eziel": 1.6, "raus": .8,
                           "lade": .8, "ladepv": 1.2, "wirk": .8, "gesperrt": False, "modus": modus, "eingriff": tat, "ohne_ki": ohne_ki})
            self.v += 1 / 30
        return self.b.tage[self.tag]


def test_ohne_eingriff_ist_alles_gleich():
    h = Haus(90)
    d = h.lauf(180, 40)
    assert d["e"] == pytest.approx(1.4 * 40, rel=.02) and d["a"] == d["e"] and h.b._ea is None
    d = h.lauf(60, 30, tat="halten", modus="halten")                                            # von Hand ist keine Optimierung
    assert d["a"] == d["e"]


def test_nachts_kaufen_abends_versorgen():
    h = Haus(20)
    h.lauf(120, 15, tat="netz")
    d = h.lauf(180, 45)
    assert d["a"] == pytest.approx(0, abs=.5) and d["e"] == pytest.approx(1.2 * 45 - 1.5 * 15, rel=.03)   # ohne Plan wäre der Akku leer geblieben
    assert d["wn"] == pytest.approx(d["e"], abs=2) and abs(d["ws"]) < 2 and h.b._ea is None                  # beide leer: wieder gemeinsam


def test_aufsparen_zaehlt_nur_den_unterschied():
    h = Haus(60)
    h.lauf(80, 28, tat="halten")
    d = h.lauf(80, 50)
    assert d["e"] == pytest.approx(.8 * 50, rel=.03) and d["a"] == pytest.approx(.8 * 28, rel=.03)


def test_sonne_wird_als_sonne_gezaehlt():
    h = Haus(20)
    h.lauf(60, 30, last=.2, pv=1.2)
    d = h.lauf(120, 40)
    assert d["ws"] == pytest.approx(.8 * 40 - 8, rel=.05) and abs(d["wn"]) < .1 and d["ws"] + d["wn"] == pytest.approx(d["e"], abs=2)


def test_ki_gegen_den_eigenen_plan():
    h = Haus(60)
    h.lauf(80, 28, tat="", modus="ki", ohne_ki="halten")                                        # die KI entlädt, der eigene Plan hätte gewartet
    d = h.lauf(80, 50, tat="", modus="ki", ohne_ki="")
    assert d["e"] == pytest.approx(.8 * 28, rel=.03) and d["k"] == pytest.approx(.8 * 50, rel=.03)
    assert h.b.auszug("tag", h.tag, {}, h.tag, MT)["ki"] < 0                                     # auch schlechter wird ehrlich gezeigt


def test_band_und_stunden():
    h = Haus(20)
    h.lauf(60, 15, tat="netz")
    h.lauf(60, 15, tat="halten")
    d = h.lauf(60, 40, last=.6, modus="auto")
    assert d["t"][:4] == "nnnn" and d["t"][4:8] == "wwww" and d["t"][8] == "h" and d["b"][:12] == "PPPPPPPPAAAA" and d["t"][12:] == " " * 84
    a = h.b.auszug("tag", h.tag, {}, h.tag, MT)
    assert a["std"] == {"P": 2.0, "A": 1.0} and a["ve"][11] == a["e"] and a["da"]


def test_monat_jahr_und_die_zeit_davor():
    h = Haus(20)
    h.lauf(120, 15, tat="netz")
    h.lauf(180, 45)
    geld = {"2026-11-30": 50.0, "2026-12-01": 30.0, "2026-12-24": 999.0}
    m = h.b.auszug("monat", "2026-12", geld, "2026-12-25", MT)
    assert len(m["liste"]) == 25 and m["liste"][0] == {"k": "2026-12-01", "e": 30.0, "a": 30.0} and m["summe"]["e"] == pytest.approx(30 + h.b.tage[h.tag]["e"], abs=.2) and m["summe"]["a"] < 31
    assert [x["k"] for x in m["band"]] == [h.tag] and m["seit"] == "2026-11-30" and m["opt_seit"] == h.tag
    j = h.b.auszug("jahr", "2026", geld, "2026-12-25", MT)
    assert len(j["liste"]) == 12 and j["liste"][10]["e"] == 50 and j["gesamt"]["e"] == pytest.approx(j["summe"]["e"])
    assert h.b.auszug("tag", "2026-01-01", {}, "2026-12-25", MT)["da"] is False


def test_speichern_und_aufraeumen():
    h = Haus(60)
    h.lauf(30, 28, tat="halten")
    n = S.Sparbuch()
    n.laden(h.b.daten())
    assert n.tage.keys() == h.b.tage.keys() and n._ea == pytest.approx(h.b._ea) and n.tage[h.tag]["t"][:2] == "ww"
    for x in (None, {"tage": {"2026-12-01": {"e": "x"}, "kaputt": 1}, "pool": "x"}):
        S.Sparbuch().laden(x)
    alt = {f"2026-{m:02d}-{d:02d}": {**h.b.tage[h.tag]} for m in range(1, 5) for d in range(1, 29)}
    h.b.tage = {**alt, **h.b.tage}
    h.lauf(1, 28)
    assert sum("t" in v for v in h.b.tage.values()) == S.KURVEN and len(h.b.tage) == 113


def test_sparpilot_1_laeuft_gedacht_mit_und_ueberschuss_je_anlage():
    import importlib.util, pathlib
    s = importlib.util.spec_from_file_location("fh_sb2", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_sparbuch.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    b = m.Sparbuch()
    x = {"ct": 30.0, "verg": 8.0, "bezug": 0.0, "haus": 500.0, "direkt": 0.0, "soc": 60, "cap": 5.0, "emin": 1.0, "eziel": 4.0, "raus": 0.8, "lade": 1.0, "ladepv": 1.2, "wirk": 0.8,
         "gesperrt": False, "modus": "ki", "eingriff": "", "ohne_ki": None, "eins": "halten", "quellen": (300.0, 700.0)}
    for i in range(121):
        b.zaehlen(1000 + i * 30, "2026-12-29", 40, (0.0, 0.0, 500.0), x)    # echt: Akku versorgt das Haus, Sparpilot 1 hätte gehalten
    for i in range(121, 241):
        b.zaehlen(1000 + i * 30, "2026-12-29", 41, (1000.0, 0.0, 0.0), {**x, "haus": -1000.0, "direkt": 0.0})
    A = b.auszug("tag", "2026-12-29", {}, "2026-12-29", lambda _: 31)
    assert A["e"] > A["p"] and A["v1"][40] is not None
    q = A["quellen"]
    assert abs(q[1]["kwh"] / (q[0]["kwh"] + q[1]["kwh"]) - 0.7) < 0.01, q
    n = m.Sparbuch()
    n.laden(b.daten())
    assert n.auszug("tag", "2026-12-29", {}, "2026-12-29", lambda _: 31) == A
    assert b.auszug("monat", "2026-12", {}, "2026-12-29", lambda _: 31)["quellen"] == q


def test_sparpilot_3_laeuft_gedacht_mit_und_speist_lieber_ein():
    import importlib.util, pathlib
    s = importlib.util.spec_from_file_location("fh_sb3", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_sparbuch.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    b = m.Sparbuch()
    x = {"ct": 30.0, "verg": 8.0, "bezug": 0.0, "haus": -1000.0, "direkt": 0.0, "soc": 40, "cap": 5.0, "emin": 1.0, "eziel": 4.0, "raus": 0.8, "lade": 1.0, "ladepv": 1.2, "wirk": 0.8,
         "gesperrt": False, "modus": "plan", "eingriff": "", "ohne_ki": None, "drei": "export"}
    for i in range(121):
        b.zaehlen(1000 + i * 30, "2026-12-30", 40, (1000.0, 0.0, 0.0), x)    # echt: Akku lädt, Sparpilot 3 hätte eingespeist
    A = b.auszug("tag", "2026-12-30", {}, "2026-12-30", lambda _: 31)
    assert A["r"] == 0 and A["e"] < 0 and A["v3"][40] == 0
    n = m.Sparbuch()
    n.laden(b.daten())
    assert n.auszug("tag", "2026-12-30", {}, "2026-12-30", lambda _: 31) == A


def test_sparpilot_2_laeuft_mit_und_der_verlauf_bleibt_beim_wechsel():
    import importlib.util, pathlib
    s = importlib.util.spec_from_file_location("fh_sb3", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "batterie_sparbuch.py")
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    b = m.Sparbuch()
    x = {"ct": 30.0, "verg": 8.0, "bezug": 0.0, "haus": 500.0, "direkt": 0.0, "soc": 60, "cap": 5.0, "emin": 1.0, "eziel": 4.0, "raus": 0.8, "lade": 1.0, "ladepv": 1.2, "wirk": 0.8,
         "gesperrt": False, "modus": "ki", "eingriff": "", "ohne_ki": None, "eins": None, "zwei": "halten", "pilot": 1}
    for i in range(121):
        b.zaehlen(1000 + i * 30, "2026-12-30", 40, (0.0, 0.0, 500.0), x)    # Sparpilot 1 versorgt das Haus, 2 hätte gehalten
    A = b.auszug("tag", "2026-12-30", {}, "2026-12-30", lambda _: 31)
    assert A["akt"] == 1 and A["e"] > A["z"] and A["v2"][40] is not None and "v1" not in A
    for i in range(121, 241):
        b.zaehlen(1000 + i * 30, "2026-12-30", 41, (0.0, 0.0, 500.0), {**x, "eins": "", "zwei": None, "pilot": 2})    # gewechselt
    A = b.auszug("tag", "2026-12-30", {}, "2026-12-30", lambda _: 31)
    assert A["akt"] == 2 and A["v2"][41] is not None and A["v1"][41] is not None
