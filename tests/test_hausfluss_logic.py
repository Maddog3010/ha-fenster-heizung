"""Modul 19 v1.2: Fluss-Rechner (Glättung, Hysterese, Herkunft, Bilanz-Prüfung) – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_hausfluss_logic.py"""
from __future__ import annotations

import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
_spec = importlib.util.spec_from_file_location("fh_hausfluss_logic", ROOT / "hausfluss_logic.py")
H = importlib.util.module_from_spec(_spec)
sys.modules["fh_hausfluss_logic"] = H
_spec.loader.exec_module(H)


def leser(werte: dict[str, float | None], units: dict[str, str] | None = None):
    return H.Leser(lambda e: werte.get(e), lambda e: (units or {}).get(e, ""))


def haus(**ov):
    """Solar, Netz (Beides), Akku (Beides), Auto (Verbraucher)."""
    n = {
        "pv": {"name": "Solar", "image": "hd:pvRoof", "flow": "supply", "power": "s.pv"},
        "grid": {"name": "Netz", "image": "hd:grid", "flow": "both", "power": "s.grid"},
        "bat": {"name": "Akku", "image": "hd:battery", "flow": "both", "power": "s.bat"},
        "car": {"name": "Auto", "image": "hd:car", "flow": "consume", "power": "s.car"},
    }
    for k, v in ov.items():
        n[k].update(v)
    return n


# ---------- Leistung einer Kachel ----------
def test_node_w_vorzeichen_je_flussart():
    L = leser({"a": 500.0, "b": -300.0})
    assert H.node_w({"flow": "supply", "power": "a"}, L) == -500.0
    assert H.node_w({"flow": "supply", "power": "b"}, L) == -300.0      # Solar liefert immer ins Haus
    assert H.node_w({"flow": "consume", "power": "b"}, L) == 300.0      # Verbraucher immer vom Haus weg
    assert H.node_w({"flow": "both", "power": "b"}, L) == -300.0
    assert H.node_w({"flow": "both", "power": "b", "invert": True}, L) == 300.0


def test_node_w_split_und_gruppe():
    L = leser({"zu": 200.0, "ab": 50.0, "x": 100.0, "y": -40.0})
    assert H.node_w({"flow": "split", "power_to_node": "zu", "power_to_house": "ab"}, L) == 150.0
    assert H.node_w({"flow": "consume", "group": ["x", "y"]}, L) == 140.0
    assert H.node_w({"flow": "supply", "group": ["x", "y"]}, L) == -140.0


def test_node_w_ohne_wert_ist_null_und_keine_daten():
    n = {"flow": "supply", "power": "weg"}
    L = leser({"weg": None})
    assert H.node_w(n, L) == 0.0
    assert H.no_data(n, L) is True
    assert H.no_data({"flow": "supply"}, L) is False          # gar kein Sensor gewählt ist etwas anderes als „keine Daten“


def test_unten_als_leistung_nur_mit_einheit_w():
    n = {"flow": "supply", "bottom": "s.x"}
    assert H.power_id(n, leser({"s.x": 5.0}, {"s.x": "kW"})) == "s.x"
    assert H.power_id(n, leser({"s.x": 5.0}, {"s.x": "%"})) == ""


# ---------- Haus und Herkunft ----------
def test_hausverbrauch_wie_im_dashboard():
    # Solar 3000, Netz speist 500 ein, Akku lädt 700 → Haus 1800
    ws = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 1000.0}
    c = H.calc(ws, haus())
    assert c["total"] == 1800.0 and c["rest"] == 800.0 and c["bidir"] and c["src"]


def test_herkunft_einspeisung_und_laden_kommen_zuerst_aus_solar():
    ws = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 1000.0}
    m = H.mix(ws, haus())
    assert round(m["pv"]) == 1800 and m["bat"] == 0 and m["net"] == 0 and round(m["tot"]) == 1800


def test_herkunft_netz_und_akku_ins_haus():
    ws = {"pv": -500.0, "grid": -1200.0, "bat": -300.0, "car": 0.0}
    m = H.mix(ws, haus())
    assert (m["pv"], m["bat"], m["net"]) == (500.0, 300.0, 1200.0)


def test_quoten():
    ws = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 1000.0}
    q = H.quoten(ws, haus())
    assert q["autarkie"] == 100.0 and q["eigen"] == round(100 * 2500 / 3000, 1)
    ws = {"pv": -1000.0, "grid": -1000.0, "bat": 0.0, "car": 0.0}
    q = H.quoten(ws, haus())
    assert q["autarkie"] == 50.0 and q["eigen"] == 100.0


def test_quoten_ohne_fluss_sind_none():
    q = H.quoten({"pv": 0.0, "grid": 0.0, "bat": 0.0, "car": 0.0}, haus())
    assert q == {"autarkie": None, "eigen": None}


def test_fluesse_nur_aktive_und_richtung():
    ws = {"pv": -3000.0, "grid": 500.0, "bat": 2.0, "car": 1000.0}
    on = {"pv": True, "grid": True, "bat": False, "car": True}
    f = H.fluesse(ws, haus(), on)
    assert {"von": "pv", "nach": "haus", "w": 3000.0, "art": "pv"} in f
    assert {"von": "haus", "nach": "grid", "w": 500.0, "art": "net"} in f
    assert {"von": "haus", "nach": "car", "w": 1000.0, "art": "oth"} in f
    assert not any("bat" in (x["von"], x["nach"]) for x in f)


# ---------- Glättung und Hysterese (B3) ----------
def test_glaettung_zieht_sprung_nach_und_beginnt_ohne_einschwingen():
    g = H.Glaetter()
    assert g.schritt("a", 1000.0, 5)[0] == 1000.0               # erster Wert gilt sofort
    s, _ = g.schritt("a", 0.0, 5)
    assert 300 < s < 450                                         # nach 5 s erst ein Stück Weg (1000·e^-1 ≈ 368)
    for _ in range(4):
        s, _ = g.schritt("a", 0.0, 5)
    assert s < 10


def test_glaettung_lange_pause_nicht_nachziehen():
    g = H.Glaetter()
    g.schritt("a", 1000.0, 5)
    assert g.schritt("a", 0.0, 600)[0] == 0.0                    # Neustart oder Sensor lange weg


def test_hysterese_kein_flackern_um_die_schwelle():
    g = H.Glaetter(tau=0.0001)                                   # praktisch ungeglättet, nur die Hysterese zählt
    g.schritt("a", 0.0, 5)
    assert g.schritt("a", 29.0, 5)[1] is False                   # unter 30 W bleibt es aus
    assert g.schritt("a", 31.0, 5)[1] is True                    # ab 30 W an
    assert g.schritt("a", 20.0, 5)[1] is True                    # zwischen 15 und 30 W bleibt es an
    assert g.schritt("a", 14.0, 5)[1] is False                   # erst unter 15 W aus
    assert g.schritt("a", 20.0, 5)[1] is False                   # und bleibt aus, bis wieder 30 W erreicht sind


def test_negative_leistung_zaehlt_als_betrag():
    g = H.Glaetter(tau=0.0001)
    assert g.schritt("a", -500.0, 5)[1] is True


def test_vergiss_entfernt_gelöschte_kacheln():
    g = H.Glaetter()
    g.schritt("a", 1.0, 5)
    g.schritt("b", 1.0, 5)
    g.vergiss({"a"})
    assert "b" not in g.w and "b" not in g.on and "a" in g.w


# ---------- Bilanz-Prüfung (B2) ----------
def test_bilanz_stimmig_ohne_hinweis():
    ws = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 1000.0}
    assert H.abweichung(ws, haus(), None) == ("", 0.0)


def test_bilanz_verdrehtes_netz_vorzeichen_wird_vorgeschlagen():
    # Netz speist 500 W ein, ist aber falsch herum gemeldet (Bezug 500 statt Einspeisung); Solar 400, Auto 1500 → minus
    ws = {"pv": -400.0, "grid": 1500.0, "bat": 0.0, "car": 1500.0}   # Haus = 400 − 1500 = −1100
    n = haus()
    art, diff = H.abweichung(ws, n, None)
    assert art == "minus" and diff == 1100.0
    v = H.vorschlag(ws, n, None)
    assert v == {"pos": "grid", "invert": True}


def test_bilanz_kein_vorschlag_wenn_mehrere_passen_oder_keiner():
    ws = {"pv": -400.0, "grid": 3000.0, "bat": 3000.0, "car": 0.0}
    n = haus()
    assert H.abweichung(ws, n, None)[0] == "minus"
    assert H.vorschlag(ws, n, None) is None                       # beide umzukehren wäre geraten


def test_bilanz_hausverbrauch_sensor_abweichung():
    ws = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 0.0}   # Rechnung 1800 W
    assert H.abweichung(ws, haus(), 1850.0)[0] == ""                # innerhalb der Toleranz
    art, diff = H.abweichung(ws, haus(), 600.0)
    assert art == "sensor" and diff == 1200.0


def test_bilanz_verbraucher_mehr_als_haus():
    ws = {"pv": -500.0, "grid": 0.0, "bat": 0.0, "car": 2500.0}
    assert H.abweichung(ws, haus(), None)[0] == "verbraucher"


def test_bilanz_hinweis_erst_nach_zwei_minuten_und_geht_wieder():
    b = H.Bilanz()
    schlecht = {"pv": -400.0, "grid": 1500.0, "bat": 0.0, "car": 1500.0}
    gut = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 1000.0}
    n = haus()
    assert b.schritt(0, schlecht, n, None)["ok"] is True          # gerade erst bemerkt
    assert b.schritt(60, schlecht, n, None)["ok"] is True
    r = b.schritt(121, schlecht, n, None)
    assert r["ok"] is False and r["hinweis"]["fix"] == {"pos": "grid", "invert": True}
    assert b.schritt(130, gut, n, None)["ok"] is False             # nach kurzer Ruhe noch sichtbar (kein Flackern)
    assert b.schritt(200, gut, n, None)["ok"] is True


def test_bilanz_kurzer_ausreisser_loest_nichts_aus():
    b = H.Bilanz()
    n = haus()
    schlecht = {"pv": -400.0, "grid": 1500.0, "bat": 0.0, "car": 1500.0}
    gut = {"pv": -3000.0, "grid": 500.0, "bat": 700.0, "car": 1000.0}
    b.schritt(0, schlecht, n, None)
    b.schritt(20, gut, n, None)                                    # Abweichung weg → Zähler beginnt neu
    b.schritt(100, schlecht, n, None)
    assert b.schritt(150, schlecht, n, None)["ok"] is True


# ---------- Rechner insgesamt ----------
def test_rechner_takt_liefert_alles():
    n = haus()
    L = leser({"s.pv": 3000.0, "s.grid": -500.0, "s.bat": 700.0, "s.car": 1000.0})
    # Netz: positiv = zur Kachel; −500 → 500 W Bezug (invert False: Sensorwert −500 ist „ins Haus“)
    r = H.Rechner().takt(1000.0, n, {"calc": "total"}, L)
    assert r["ok"] and r["bilanz"]["ok"]
    assert r["hub"]["total"] == 3000 + 500 - 700
    assert r["n"]["pv"]["on"] and r["n"]["car"]["on"] and r["n"]["grid"]["w"] == -500.0
    assert r["quote"]["autarkie"] is not None and 0 <= r["quote"]["autarkie"] <= 100
    assert any(f["von"] == "pv" and f["nach"] == "haus" for f in r["fluesse"])


def test_rechner_keine_daten_kachel_ist_nie_aktiv():
    n = haus()
    L = leser({"s.pv": 3000.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": None})
    r = H.Rechner().takt(1.0, n, {}, L)
    assert r["n"]["car"]["nd"] is True and r["n"]["car"]["on"] is False


def test_rechner_leere_konfiguration():
    r = H.Rechner().takt(1.0, {}, {}, leser({}))
    assert r["ok"] is False and r["fluesse"] == [] and r["hub"]["w"] == 0.0


def test_rechner_rest_statt_gesamt():
    n = haus()
    L = leser({"s.pv": 3000.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": 1000.0})
    assert H.Rechner().takt(1.0, n, {"calc": "rest"}, L)["hub"]["w"] == 2000.0


def test_rechner_haus_sensor_prueft_gegen_rechnung():
    n = haus()
    L = leser({"s.pv": 3000.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": 0.0, "s.house": 100.0}, {"s.house": "W"})
    rc = H.Rechner()
    r = rc.takt(0.0, n, {"bottom": "s.house"}, L)
    assert r["bilanz"]["ok"] is True                               # noch nicht lange genug
    r = rc.takt(130.0, n, {"bottom": "s.house"}, L)
    assert r["bilanz"]["ok"] is False and r["bilanz"]["hinweis"]["art"] == "sensor"


def test_gleich_ignoriert_zeit_und_kleine_schwankungen():
    n = haus()
    L1 = leser({"s.pv": 3000.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": 0.0})
    L2 = leser({"s.pv": 3001.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": 0.0})
    a = H.Rechner().takt(1.0, n, {}, L1)
    b = H.Rechner().takt(9.0, n, {}, L2)
    assert H.gleich(a, b)
    c = H.Rechner().takt(9.0, n, {}, leser({"s.pv": 1000.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": 0.0}))
    assert not H.gleich(a, c)
    assert not H.gleich(None, a)


# ---------- Verknüpfung mit den Haus-Werten (B5) ----------
EN = {"ent": {"pv": "h.pv", "pv2": "h.pv2", "grid": "h.grid", "bat": "h.bat", "bchg": "h.bchg", "bdis": "h.bdis"}, "sign": "export", "bmode": "one", "bsign": "charge"}


def test_link_loest_sensor_aus_haus_werten_auf():
    n = H.resolve_link({"name": "Solar", "flow": "consume", "power": "alt.pv", "link": "pv"}, EN)
    assert n["power"] == "h.pv" and n["flow"] == "supply"
    assert H.resolve_link({"link": "pv2", "power": "x"}, EN)["power"] == "h.pv2"


def test_link_netz_vorzeichen_folgt_den_haus_werten():
    assert H.resolve_link({"link": "grid"}, EN)["invert"] is False
    assert H.resolve_link({"link": "grid"}, {**EN, "sign": "import"})["invert"] is True


def test_link_akku_ein_sensor_und_zwei_sensoren():
    n = H.resolve_link({"link": "bat"}, EN)
    assert n["flow"] == "both" and n["power"] == "h.bat" and n["invert"] is False
    assert H.resolve_link({"link": "bat"}, {**EN, "bsign": "discharge"})["invert"] is True
    z = H.resolve_link({"link": "bat"}, {**EN, "bmode": "two"})
    assert z["flow"] == "split" and z["power_to_node"] == "h.bchg" and z["power_to_house"] == "h.bdis"


def test_link_ohne_haus_wert_bleiben_die_eigenen_sensoren():
    n = {"link": "pv", "power": "eigen.pv", "flow": "supply"}
    assert H.resolve_link(n, {"ent": {}}) == n
    assert H.resolve_link(n, {}) == n


def test_ohne_link_bleibt_alles_wie_es_ist():
    n = {"power": "x", "flow": "consume"}
    assert H.resolve_link(n, EN) is n
    assert H.resolve_link({"link": "böse", "power": "x"}, EN)["power"] == "x"


def test_haus_sensor_nur_mit_leistungseinheit():
    n = haus()
    L = leser({"s.pv": 3000.0, "s.grid": 0.0, "s.bat": 0.0, "s.car": 0.0, "s.house": 100.0}, {"s.house": "%"})
    rc = H.Rechner()
    rc.takt(0.0, n, {"bottom": "s.house"}, L)
    assert rc.takt(300.0, n, {"bottom": "s.house"}, L)["bilanz"]["ok"] is True   # ein %-Wert ist kein Hausverbrauch



def test_preis_stufe_drittel_und_fester_tarif():
    tag = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32]
    assert H.preis_stufe(11, tag) == "guenstig"
    assert H.preis_stufe(21, tag) == "mittel"
    assert H.preis_stufe(31, tag) == "teuer"
    assert H.preis_stufe(30, [30.0] * 24) is None  # fester Tarif
    assert H.preis_stufe(None, tag) is None and H.preis_stufe(20, [20, 21]) is None


def test_auto_ansicht_ladeart():
    assert H.auto_ansicht("pv", 2) == {"art": "sonne", "laedt": True, "fertig": False}
    assert H.auto_ansicht("minpv", 3)["art"] == "sonne_netz" and H.auto_ansicht("now", 4)["fertig"] is True
    assert H.auto_ansicht("off", 2)["art"] == "aus" and H.auto_ansicht(None, 2)["art"] == "aus"
    assert H.auto_ansicht("pv", 1) is None and H.auto_ansicht("pv", None) is None
