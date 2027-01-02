"""Modul 6: Einstellungen, Stellung, Sonnenbahn und Schutzregeln (reine Rechnung)."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

P = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "beschattung_logic.py"
_m = importlib.util.spec_from_file_location("markise_logic", P.with_name("markise_logic.py"))
MK = importlib.util.module_from_spec(_m)
_m.loader.exec_module(MK)
sys.modules["markise_logic"] = MK      # beschattung_logic holt sie sich ohne Paket von hier
_h = importlib.util.spec_from_file_location("fassade_logic", P.with_name("fassade_logic.py"))
FA = importlib.util.module_from_spec(_h)
_h.loader.exec_module(FA)
sys.modules["fassade_logic"] = FA
_s = importlib.util.spec_from_file_location("beschattung_logic", P)
L = importlib.util.module_from_spec(_s)
_s.loader.exec_module(L)
TZ = ZoneInfo("Europe/Berlin")
MITTE = (51.16, 10.45)


def ts(*a):
    return datetime(*a, tzinfo=TZ).timestamp()


def test_stellung_zaehlt_andersherum():
    assert L.zu("open", 100) == 0 and L.zu("open", 30) == 70 and L.zu("closed", 0) == 100
    assert L.zu("open", None) == 0 and L.zu("closed", None) == 100 and L.zu("unknown", None) is None
    assert L.position(70) == 30 and L.dienst(True) == "close_cover" and L.dienst(False) == "open_cover"
    for p in (0, 30, 70, 100):                                   # läuft andersherum: hin und zurück muss passen
        assert L.position(L.zu("open", p, True), True) == p and L.position(L.zu("open", p)) == p
    assert L.dienst(True, True) == "open_cover" and L.zu("closed", None, True) == 0


@pytest.mark.parametrize("zeit,hoehe,azimut", [((2027, 6, 21, 13, 20), 62.3, 180), ((2026, 12, 25, 12, 20), 15.4, 180), ((2027, 3, 20, 12, 26), 38.8, 180), ((2027, 7, 14, 9, 35), 37, 101)])
def test_sonnenstand(zeit, hoehe, azimut):
    h, a = L.sonne(ts(*zeit), *MITTE)
    assert abs(h - hoehe) < 0.8 and abs(a - azimut) < 2.5, (h, a)


def test_sonne_je_seite_im_juli():
    B = L.bogen(datetime(2027, 7, 14, tzinfo=TZ), *MITTE)
    uhr = lambda s: [(datetime.fromtimestamp(a, TZ).strftime("%H:%M"), datetime.fromtimestamp(b, TZ).strftime("%H:%M")) for a, b in L.zeiten(B, s)]  # noqa: E731
    (von, bis), = uhr("S")
    assert "09:20" <= von <= "09:50" and "17:00" <= bis <= "17:30"
    assert "12:50" <= uhr("O")[0][1] <= "13:20" and "13:30" <= uhr("W")[0][0] <= "14:00"
    assert len(uhr("N")) == 2                                    # im Sommer früh und spät auch im Norden
    assert L.zeiten(B, "S", 45)[0][0] > L.zeiten(B, "S")[0][0]   # ein Hindernis verkürzt
    assert not L.zeiten(L.bogen(datetime(2026, 12, 21, tzinfo=TZ), *MITTE), "N")


def test_zeitumstellung():
    assert len(L.bogen(datetime(2027, 3, 28, tzinfo=TZ), *MITTE)) == 23 * 6 + 1
    assert len(L.bogen(datetime(2027, 10, 31, tzinfo=TZ), *MITTE)) == 25 * 6 + 1


def test_tore_sind_nie_dabei():
    assert L.ist_tor("garage", "cover.x") and L.ist_tor(None, "cover.garagentor") and L.ist_tor(None, "cover.a", "Tor Einfahrt") and L.ist_tor("gate", "cover.rollladen")
    assert not L.ist_tor("shutter", "cover.garage_fenster") and not L.ist_tor(None, "cover.kueche", "Rollladen Küche") and not L.ist_tor(None, "cover.motor", "Motor Bad")
    assert L.ist_markise("awning", "x") and L.ist_markise(None, "cover.m", "Markise Terrasse") and L.ist_tuer("Terrassentür")


def test_einwand():
    f, t = {"tuer": False}, {"tuer": True}
    assert "aussperren" in L.einwand(t, 0, 100, True, False, False) and "Fenster" in L.einwand(f, 0, 70, True, False, False)
    assert L.einwand(t, 100, 0, True, False, False) == "" and L.einwand(t, 80, 20, True, False, False) == ""   # hoch geht immer
    assert "antwortet nicht" in L.einwand(t, 0, 100, None, False, False) and L.einwand(f, 0, 100, None, False, False) == ""
    assert "angefroren" in L.einwand(f, 100, 0, False, True, False) and "Sturm" in L.einwand(f, 0, 70, False, False, True) and L.einwand(f, 0, 100, False, False, True) == ""


def test_sturmziel():
    assert L.sturmziel("naeher", 70, False, False) == 100 and L.sturmziel("naeher", 30, False, False) == 0
    assert L.sturmziel("naeher", 70, True, False) == 0 and L.sturmziel("naeher", 70, False, True) == 0 and L.sturmziel("auf", 70, False, False) == 0
    assert L.sturmziel("aus", 70, False, False) is None and L.sturmziel("naeher", 100, False, False) is None and L.sturmziel("auf", 0, False, False) is None


def test_einstellungen_werden_geprueft():
    c = L.sauber({"laeden": [{"e": "cover.a", "seite": "XX", "kontakt": "light.x", "zeit": 999}, {"e": "cover.a"}, {"e": "light.b"}, 5], "schatten": 5, "sturm": "boese", "weg": {"S": 99}})
    assert [x["e"] for x in c["laeden"]] == ["cover.a"] and c["laeden"][0]["seite"] == "" and c["laeden"][0]["kontakt"] == "" and c["laeden"][0]["zeit"] == 180
    assert c["schatten"] == 30 and c["sturm"] == "aus" and c["weg"]["S"] == 60
    assert L.sauber(c) == c and L.sauber(None)["laeden"] == []


# ---------------------------------------------------------------- Morgens und abends
def _uhr(t):
    return datetime.fromtimestamp(t, TZ).strftime("%H:%M")


def _plan(tag, Z=None, E=("cover.a",), frei=False):
    t0 = datetime(*tag, tzinfo=TZ)
    P = L.tagesplan(L.zeiten_sauber(Z or {}, set(E)), list(E), t0, L.bogen(t0, *MITTE), frei)
    return {e: [(_uhr(t), z, g) for t, z, g in V] for e, V in P.items()}


def test_feiertage():
    from datetime import date
    assert L.ostern(2027) == date(2027, 3, 28) and L.ostern(2026) == date(2026, 4, 5) and L.ostern(2038) == date(2038, 4, 25)
    assert L.feiertag(date(2027, 3, 26)) == "Karfreitag" and L.feiertag(date(2027, 5, 6)) == "Christi Himmelfahrt" and L.feiertag(date(2027, 5, 17)) == "Pfingstmontag"
    assert not L.feiertag(date(2027, 5, 27)) and L.feiertag(date(2027, 5, 27), "NW") == "Fronleichnam" and not L.feiertag(date(2027, 5, 27), "BE")
    assert L.feiertag(date(2027, 11, 17), "SN") == "Buß- und Bettag" and L.feiertag(date(2026, 11, 18), "SN") and not L.feiertag(date(2027, 11, 24), "SN")
    assert L.feiertag(date(2027, 10, 26), "AT") == "Nationalfeiertag" and not L.feiertag(date(2027, 10, 3), "AT") and not L.feiertag(date(2027, 3, 26), "AT") and not L.feiertag(date(2027, 12, 25), "-")


def test_plan_sommer_und_winter():
    a, b = _plan((2027, 7, 14))["cover.a"]
    assert a == ("06:45", 0, "frueh") and b[1:] == (100, "dunkel") and "21:40" < b[0] < "21:55"
    w = _plan((2027, 1, 13))["cover.a"]
    assert w[0][2] == "hell" and "07:50" < w[0][0] < "08:10" and w[1][2] == "dunkel" and "16:50" < w[1][0] < "17:15"
    assert _plan((2027, 1, 16), frei=True)["cover.a"][0] == ("08:30", 0, "frueh")
    assert _plan((2027, 7, 14), {"ab": {"spaet": "21:00"}})["cover.a"][1] == ("21:00", 100, "spaet")
    assert _plan((2027, 7, 14), {"auf": {"art": "nie"}, "ab": {"art": "nie"}})["cover.a"] == []


def test_ausnahmen():
    Z = {"aus": [{"e": "cover.k", "auf": "zeit", "aufz": "07:30", "ab": "zeit", "abz": "19:30"}, {"e": "cover.s", "auf": "nie"}, {"e": "cover.fremd", "auf": "nie"}, {"e": "cover.k", "auf": "nie"}]}
    P = _plan((2027, 7, 14), Z, ("cover.a", "cover.k", "cover.s"))
    assert P["cover.k"] == [("07:30", 0, "zeit"), ("19:30", 100, "zeit")] and [x[1] for x in P["cover.s"]] == [100] and P["cover.a"][0][0] == "06:45"
    assert [x["e"] for x in L.zeiten_sauber(Z, {"cover.k", "cover.s"})["aus"]] == ["cover.k", "cover.s"]
    assert [x[1] for x in _plan((2027, 1, 13), {"auf": {"art": "zeit", "wk": "18:00"}})["cover.a"]] == [100]      # schon dunkel: bleibt zu


def test_zeitumstellung():
    for tag in ((2027, 3, 28), (2027, 10, 31)):
        P = _plan(tag, {"auf": {"art": "zeit", "wk": "07:00"}, "ab": {"art": "zeit", "spaet": "21:00"}})["cover.a"]
        assert [x[0] for x in P] == ["07:00", "21:00"]


def test_polartag_und_unsinn():
    t0 = datetime(2027, 6, 21, tzinfo=TZ)
    B = L.bogen(t0, 69.6, 18.9)
    assert L.daemmerung(B) == (None, None)
    P = L.tagesplan(L.zeiten_sauber({}, {"cover.a"}), ["cover.a"], t0, B, False)["cover.a"]
    assert [(x[1], x[2]) for x in P] == [(100, "spaet")]                      # ohne Dämmerung bleibt die späteste Uhrzeit
    Z = L.zeiten_sauber({"stufe": "x", "auf": {"wk": "25:00", "we": "9:05"}, "ab": 3, "aus": [1, {"e": 2}]}, set())
    assert Z["stufe"] == "aus" and Z["auf"]["wk"] == "06:45" and Z["auf"]["we"] == "09:05" and Z["aus"] == []


def test_ruhe_bis_zum_morgen_und_gruppen():
    assert L.naechster_morgen(datetime(2027, 1, 13, 22, 0, tzinfo=TZ)).day == 14 and L.naechster_morgen(datetime(2027, 1, 13, 2, 0, tzinfo=TZ)).day == 13
    G = L.gruppen([("A", 120, 100, "dunkel"), ("B", 130, 100, "dunkel"), ("C", 60, 0, "hell")])
    assert [(g["namen"], g["ziel"]) for g in G] == [(["C"], 0), (["A", "B"], 100)]


# ---------------------------------------------------------------- Hitze und Sonnenwärme
def _h(k):
    return int(ts(2027, 7, 14, int(k), round(k % 1 * 60)))


def test_sonne_kommt_durch():
    assert L.sonnig_sensor("40000", "lx") and not L.sonnig_sensor("9000", "lx") and L.sonnig_sensor("600", "W/m²") and L.sonnig_sensor("unavailable", "lx") is None and L.sonnig_sensor("5", "°C") is None
    tage = {f"2027-07-{d:02d}": [0] * 13 + [2000 + d * 50] + [0] * 10 for d in range(1, 9)}
    assert L.sonnig_pv(1500, tage, 13, "2027-07-14") == (True, 2400) and L.sonnig_pv(500, tage, 13, "2027-07-14")[0] is False
    assert L.sonnig_pv(500, tage, 5, "2027-07-14")[0] is None                       # um diese Zeit liefert sie nie etwas
    assert L.sonnig_pv(1500, dict(list(tage.items())[:4]), 13, "x")[0] is None      # noch zu wenig gelernt


def test_hitze_im_tagesplan():
    H = L.hitze_sauber({"stufe": "steuern"})
    F = [[_h(6.75), 0, "frueh"], [_h(21.85), 100, "dunkel"]]
    P = L.hitze_plan(H, F, [[_h(9.5), _h(17.33)]], True)
    assert [(x[1], x[2]) for x in P] == [(0, "frueh"), (70, "hitze"), (0, "sonneweg"), (100, "dunkel")]
    P = L.hitze_plan(H, F, [[_h(5.5), _h(11)], [_h(20), _h(22)]], True)             # Ostfenster: gleich in den Schatten, abends bleibt er bis zum Schließen unten
    assert [(x[0], x[1]) for x in P] == [(_h(6.75), 70), (_h(11), 0), (_h(20), 70), (_h(21.85), 100)]
    P = L.hitze_plan({**H, "stufe": "zeigen"}, F, [[_h(5.5), _h(11)]], True)
    assert [(x[1], x[3]) for x in P] == [(0, True), (70, False), (0, False), (100, True)]


def test_rueckblick():
    t0 = datetime(2027, 7, 14, tzinfo=TZ)
    B, X = L.bogen(t0, *MITTE), [{"name": "Küche", "richtung": "S", "raum": None}, {"name": "Büro", "richtung": "S", "raum": None}, {"name": "Bad", "richtung": "W", "raum": [20.0] * 16 + [23.0] * 8}]
    H, tag = L.hitze_sauber(None), [[_h(0), _h(23.9)]]
    G = L.rueckblick(H, X, B, {}, 31, tag, t0.timestamp())
    assert [(g["seite"], g["namen"]) for g in G] == [("S", ["Küche", "Büro"]), ("W", ["Bad"])] and _uhr(G[1]["von"]) == "16:00"      # Bad war erst um 16 Uhr warm genug
    assert L.rueckblick(H, X, B, {}, 24, tag, t0.timestamp()) == [] and L.rueckblick(H, X, B, {}, None, tag, t0.timestamp()) == []
    klein = L.rueckblick(H, X[:1], B, {}, 31, [[_h(9), _h(12)], [_h(12.3), _h(18)]], t0.timestamp())
    gross = L.rueckblick(H, X[:1], B, {}, 31, [[_h(9), _h(12)], [_h(14), _h(18)]], t0.timestamp())
    assert len(klein) == 1 and len(gross) == 2                                      # kleine Wolke zählt nicht, zwei Stunden schon


def test_neue_einstellungen_sauber():
    c = L.sauber({"laeden": [{"e": "cover.a"}, {"e": "cover.b", "hitze": False}], "hitze": {"stufe": "steuern", "ab": 99, "zu": "x"}, "waerme": 3, "quelle": "mond", "sensor": "light.x", "umzug_alt": {"liste": ["cover.a", 4]}})
    assert [x["hitze"] for x in c["laeden"]] == [True, False] and c["hitze"]["ab"] == 38 and c["hitze"]["zu"] == 70 and c["waerme"] == {"stufe": "aus", "unter": 12}
    assert c["quelle"] == "auto" and c["sensor"] == "" and c["rauch"] is False and c["umzug_alt"]["liste"] == ["cover.a"] and L.sauber(None)["hitze"]["stufe"] == "aus"


# ---------------------------------------------------------------- Urlaub, Wind, Markise
def test_urlaub_jeden_tag_anders_aber_fest():
    from datetime import date
    F = [[1000000, 0, "frueh"], [1050000, 100, "dunkel"]]
    T = [L.unregelmaessig(F, "cover.a", date(2027, 7, d)) for d in range(1, 29)]
    assert T[0] == L.unregelmaessig(F, "cover.a", date(2027, 7, 1)) and len({x[0][0] for x in T}) > 20 and T[0] != L.unregelmaessig(F, "cover.b", date(2027, 7, 1))
    assert all(0 <= x[0][0] - 1000000 <= 2400 and -1500 <= x[1][0] - 1050000 <= 2100 and x[0][2] == "urlaub" for x in T)


def test_windgrenze_vorschlag():
    assert L.windgrenze("blind", "x") == 45 and L.windgrenze(None, "cover.raffstore_sued", "") == 45 and L.windgrenze("shutter", "Rollladen") == 0 and L.windgrenze(None, "Rollladen Küche") == 0


def _u(**k):
    return {"wind": {"wert": 8, "eigen": True, "frisch": True}, "nass": False, "temp": 24.0, "stunden": [{"t": 3600 * i, "boeen": 10, "regen": 0, "gewitter": False} for i in range(24)], "warnungen": [],
            "vorhersage": True, "sonnig": True, "hoch": 40, **k}


def _h2(i, **k):
    S = _u()["stunden"]
    S[i] = {**S[i], **k}
    return S


def test_markise_muss_rein():
    m, j = MK.sauber({"e": "cover.m", "raus": "open"}), 36000
    g = lambda u, **k: [(x["art"], x["hart"]) for x in MK.gruende({**m, **k}, u, j, 0)]  # noqa: E731
    assert m["grenze"] == 28 and g(_u()) == []
    assert g(_u(wind={"wert": 28, "eigen": True, "frisch": True})) == [("boe", True)]
    assert g(_u(stunden=_h2(10, boeen=30)))[0] == ("wind", True) and g(_u(stunden=_h2(11, boeen=30))) == []       # mit Windmesser eine halbe Stunde vorher
    assert g(_u(stunden=_h2(11, boeen=30), wind=None))[0] == ("wind", True)                                       # ohne eine ganze
    assert g(_u(stunden=_h2(11, gewitter=True)))[0] == ("gewitter", True) and g(_u(stunden=_h2(11, gewitter=True)), gewitter=False) == []
    assert g(_u(warnungen=[{"art": "storm", "ab": j + 600}]))[0] == ("wind", True)
    assert g(_u(nass=True)) == [("regen", False)] and g(_u(nass=True), regen=False) == [] and g(_u(hoch=-2)) == [("abend", False)]
    assert [x["art"] for x in MK.gruende(m, _u(), j, j - 1900)] == ["blind"] and MK.gruende(m, _u(), j, j - 900) == []


@pytest.mark.parametrize("neu,wort", [({}, ""), ({"wind": None}, "Windmesser"), ({"wind": {"wert": 5, "eigen": False, "frisch": True}}, "Windmesser"), ({"wind": {"wert": 5, "eigen": True, "frisch": False}}, "gerührt"),
                                      ({"vorhersage": False}, "Vorhersage"), ({"sonnig": False}, "Wolken"), ({"sonnig": None}, "unbekannt"), ({"temp": 12.0}, "kühler"), ({"nass": True}, "regnet"),
                                      ({"wind": {"wert": 23, "eigen": True, "frisch": True}}, "nur bis 21"), ({"stunden": _h2(10, boeen=25)}, "Gleich kommen"), ({"stunden": _h2(10, regen=0.4)}, "Regen")])
def test_was_das_ausfahren_verhindert(neu, wort):
    m, u = MK.sauber({"e": "cover.m", "raus": "open", "seite": "S"}), _u(**neu)
    h = MK.hindernis(m, u, 36000, MK.gruende(m, u, 36000, 0), 50000, 0, 0, False)
    assert (h == "") if not wort else wort in h, h


def test_markise_weitere_bremsen():
    m, u = MK.sauber({"e": "cover.m", "raus": "open"}), _u()
    h = lambda *a: MK.hindernis(m, u, 36000, [], *a)  # noqa: E731
    assert "keine Sonne" in h(0, 0, 0, False) and "gleich weg" in h(37000, 0, 0, False) and "Nach dem Wind" in h(50000, 35000, 0, False) and "6-mal" in h(50000, 0, 6, False) and "Urlaub" in h(50000, 0, 0, True)


def test_markise_einstellungen():
    assert MK.sauber({"e": "light.x"}) is None and MK.sauber({"e": "cover.m", "stufe": "beschatten"})["stufe"] == "knoepfe"      # ohne Fahrprobe nur Knöpfe
    assert MK.sauber({"e": "cover.m", "klasse": "3", "grenze": 60})["grenze"] == 49 and MK.sauber({"e": "cover.m", "klasse": "eigen", "grenze": 99})["grenze"] == 60
    assert len(MK.liste([{"e": f"cover.m{i}"} for i in range(9)])) == 6 and MK.nennt_boeen("sensor.ws90_gust") and MK.nennt_boeen("Böen") and not MK.nennt_boeen("sensor.windgeschwindigkeit")
    assert not MK.lauf_stand(1, 14, 2)["fertig"] and MK.lauf_stand(1, 14, 3)["fertig"] and not MK.lauf_stand(0, 99, 99)["fertig"]


# ---------------------------------------------------------------- Das eigene Haus
def _haus(*T, **k):
    return {"dach": "sattel", "etagen": 2, "breit": 11, "tief": 9, "teile": list(T), **k}


def _teil(i, art="fenster", w="S", et=0, x=50, e="", **k):
    return {"id": i, "art": art, "w": w, "et": et, "x": x, "e": e, **k}


def test_haus_prueft_alles():
    LA, MA = [{"e": "cover.a"}, {"e": "cover.b"}], [{"e": "cover.m"}]
    s = lambda *T, **k: FA.sauber(_haus(*T, **k), LA, MA)["teile"]  # noqa: E731
    assert FA.sauber(None, LA, MA) is None and FA.sauber("x", LA, MA) is None
    h = FA.sauber({"dach": "x", "breit": 999, "tief": float("nan"), "etagen": True, "schraeg": "ja", "wand": ["x"], "teile": "x"}, LA, MA)
    assert (h["dach"], h["breit"], h["tief"], h["etagen"], h["schraeg"], h["wand"], h["teile"]) == ("sattel", 25, 9, 1, False, "weiss", [])
    T = s(_teil("a", e="cover.a"), _teil("a"), _teil("b", e="cover.a"), _teil("c", e="cover.m"), _teil("d", "markise", e="cover.m", b=99), _teil("e", w="X"), _teil("f", "turm"), _teil("G!"), _teil("h", e="cover.fremd"), "x")
    assert [(t["id"], t["e"]) for t in T] == [("a", "cover.a"), ("b", ""), ("c", ""), ("d", "cover.m"), ("h", "")] and T[3]["b"] == 7       # jeder Antrieb nur einmal, Markise nur an Markise
    assert [t["et"] for t in s(_teil("a", et=9), _teil("b", "breit", et=9), _teil("c", "haustuer", et=1), _teil("d", "markise", et=1))] == [2, 1, 0, 1]
    assert s(_teil("a", et=9), dach="flach")[0]["et"] == 1 and len(s(*[_teil(f"t{i}") for i in range(80)])) == 60


def test_haus_bodentief_balkon_gaube_und_masse():
    LA = [{"e": "cover.a"}]
    s = lambda *T, **k: FA.sauber(_haus(*T, **k), LA, [])["teile"]  # noqa: E731
    a, b, c = s(_teil("a", "bodentief", et=1, x=33.333, e="cover.a", b=1.234, h=99, y=-3, fb=True, gel="glas"), _teil("b", "balkon", et=0, e="cover.a", ti=9), _teil("c", h="x", y=float("nan"), fb=True, gaube=True))
    assert (a["x"], a["b"], a["h"], a["y"], a["fb"], a["gel"], a["e"]) == (33.33, 1.23, 6, 0, True, "glas", "cover.a")
    assert (b["et"], b["ti"], b["b"], b["e"]) == (1, 4, 3, "") and not {"h", "y", "fb", "gaube"} & set(c)
    assert [t["et"] for t in s(_teil("a", "bodentief", et=2), _teil("b", "bodentief", et=2, gaube=True), _teil("c", "bodentief", w="W", et=2), _teil("d", "balkon", w="W", et=2), _teil("e", "balkon", et=2))] == [1, 2, 2, 2, 1]
    assert s(_teil("a", "balkon"), etagen=1) == [] and len(s(_teil("a", "balkon", w="W"), etagen=1)) == 1 and s(_teil("a", "balkon", w="W"), etagen=1, dach="flach") == []


def test_ueberdachung_mit_markisen():
    MA = [{"e": f"cover.m{i}"} for i in range(6)]
    s = lambda *T, **k: FA.sauber(_haus(*T, **k), [], MA)["teile"]  # noqa: E731
    m = lambda i, typ, e="", **k: _teil(i, "markise", e=e, typ=typ, **k)  # noqa: E731
    T = s(m("a", "auf", "cover.m0", an="d", w="N"), _teil("d", "ueberdachung", et=1, ti=99, h=9, dicht=True), m("b", "unter", an="d"), m("c", "senk", "cover.m1", an="d", wo="links"), m("e", "senk", an="d", wo="links"), m("f", "senk", an="d", wo="x"),
          m("g", "auf"), m("h", "senk", b=0.1, h=2.5, y=0.2), m("i", "senk", an="weg"))
    assert [t["id"] for t in T] == ["a", "d", "c", "f", "g", "h"]                                 # je Platz ein Tuch, ohne Überdachung fällt es weg
    a, d, c, f, g, h = T
    assert (a["w"], a["typ"], a["an"], a["e"]) == ("S", "auf", "d", "cover.m0") and (d["et"], d["ti"], d["h"], d["dicht"]) == (0, 6, 3.5, True)
    assert (c["wo"], f["wo"]) == ("links", "vorn") and "typ" not in g and (h["b"], h["h"], h["y"]) == (0.5, 2.5, 0.2)


@pytest.mark.parametrize("w,links,rechts", [("S", "W", "O"), ("W", "N", "S"), ("N", "O", "W"), ("O", "S", "N")])
def test_senkrecht_an_der_seite_zeigt_zur_nachbarwand(w, links, rechts):
    for sch in (False, True):
        teile = [_teil("d", "ueberdachung", w=w), *[_teil(f"m{i}", "markise", w=w, e=f"cover.m{i}", typ="senk", an="d", wo=o) for i, o in enumerate(("links", "rechts", "vorn"))]]
        c = L.sauber({"markisen": [{"e": f"cover.m{i}"} for i in range(3)], "haus": _haus(*teile, schraeg=sch)})
        FA.haus_gilt(c)
        assert [m["seite"] for m in c["markisen"]] == [FA.richtung(x, sch) for x in (links, rechts, w)] and {m["typ"] for m in c["markisen"]} == {"senk"}
        c["markisen"][0] |= {"seite": "N", "typ": "auf"}                                           # in den Einstellungen verstellt: Der Platz am Haus gewinnt
        FA.seite_gilt(c)
        assert (c["markisen"][0]["seite"], c["markisen"][0]["typ"]) == (FA.richtung(links, sch), "senk") and all(t["w"] == w for t in c["haus"]["teile"])


def test_platz_bestimmt_die_richtung_und_umgekehrt():
    c = L.sauber({"laeden": [{"e": "cover.a", "seite": "N"}, {"e": "cover.b"}], "haus": _haus(_teil("a", "schiebe", w="S", e="cover.a"), schraeg=True)})
    FA.haus_gilt(c)
    assert c["laeden"][0]["seite"] == "SW" and c["laeden"][0]["tuer"] is True and c["laeden"][1]["seite"] == ""
    c["laeden"][0]["seite"] = "NO"
    FA.seite_gilt(c)
    assert c["haus"]["teile"][0]["w"] == "N"
    c["haus"] = None
    FA.haus_gilt(c)
    FA.seite_gilt(c)
    for sch in (False, True):
        assert all(FA.wand(FA.richtung(w, sch), sch) == w for w in FA.WAENDE)
    assert all(FA.wand(r, False) == L.hauptseite(r) for r in L.RICHTUNGEN)


# ---------------------------------------------------------------- Mond
@pytest.mark.parametrize("wann,breite,laenge,h,a,hell", [      # Vergleichswerte aus PyEphem 4
    ((2026, 12, 25, 18), 51.16, 10.45, 7.1, 63.8, 96), ((2027, 7, 14, 21), 51.16, 10.45, 10.9, 188.9, 87), ((2026, 12, 13, 17, 30), -33.9, 151.2, -38.9, 178.9, 18),
    ((2028, 3, 1, 3), 64.1, -21.9, -7.1, 335.0, 19), ((2030, 6, 15, 12), 0.0, 0.0, -67.3, 170.3, 100)])
def test_mond_an_verschiedenen_orten(wann, breite, laenge, h, a, hell):
    import math
    from datetime import datetime, timezone
    H, A, alter = L.mond(datetime(*wann, tzinfo=timezone.utc).timestamp(), breite, laenge)
    assert abs(H - h) < 0.5 and L.abstand(A, a) < 1 and abs((1 - math.cos(math.radians(alter))) * 50 - hell) < 1.5


def test_mondphase_waechst_und_bahn_ist_ganz():
    from datetime import datetime, timezone
    t = lambda *d: L.mond(datetime(*d, tzinfo=timezone.utc).timestamp(), 51, 10)[2]  # noqa: E731
    assert abs(t(2026, 12, 24, 1, 28) - 180) < 1 and min(t(2027, 1, 7, 20, 24), 360 - t(2027, 1, 7, 20, 24)) < 1 and 0 < t(2026, 12, 16) < 180 < t(2026, 12, 28)
    B = L.mondbahn(datetime(2026, 12, 25, tzinfo=timezone.utc), 51.16, 10.45)
    assert len(B) == 181 and B[-1][0] - B[0][0] == 60 * 3600 and all(-90 <= b[1] <= 90 and 0 <= b[2] <= 360 for b in B)


def test_frost_einstellung():
    assert L.sauber({})["frost"] == {"an": True, "unter": 4, "std": 12}
    assert L.frost_sauber({"an": False, "unter": -5, "std": 99}) == {"an": False, "unter": 0, "std": 12}
    assert L.frost_sauber({"unter": "x", "std": 1}) == {"an": True, "unter": 4, "std": 2}
    L2 = L.sauber({"laeden": [{"e": "cover.a", "geschuetzt": True}, {"e": "cover.b"}]})["laeden"]
    assert [x["geschuetzt"] for x in L2] == [True, False] and [L.friert(x, True) for x in L2] == [False, True] and not L.friert(L2[1], False)
    assert not L.einwand(L2[0], 0, 100, False, True, False) and "angefroren" in L.einwand(L2[1], 0, 100, False, True, False)


@pytest.mark.parametrize(("melder", "menge", "stunde", "soll"), [
    (None, None, {"regen": 0.1}, (True, "")), (None, None, {"regen": None}, (False, "")), (None, None, {}, (False, "")),
    (False, None, {"regen": 3.0, "bedingung": "rainy"}, (False, "melder")), (True, None, {}, (True, "melder")), (None, 0.0, {"regen": 3.0}, (False, "sensor")), (None, 0.4, {}, (True, "sensor")),
    (False, 0.4, {}, (True, "melder")), (False, None, {"bedingung": "snowy"}, (True, "melder"))])
def test_niederschlag_gemessen_vor_vorhersage(melder, menge, stunde, soll):
    assert L.niederschlag(melder, menge, stunde) == soll
