"""Modul 6: Einstellungen, Stellung, Sonnenbahn und Schutzregeln (reine Rechnung)."""
from __future__ import annotations

import importlib.util
import pathlib
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

P = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "beschattung_logic.py"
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
