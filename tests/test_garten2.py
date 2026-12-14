"""Tests für das neue Garten-Datenmodell (garten2: Katalog, Prüfung; Modul 10 Build 14) ohne Home Assistant."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "garten2"
_pkg = types.ModuleType("garten2_t")
_pkg.__path__ = [str(ROOT)]
sys.modules["garten2_t"] = _pkg
for _n in ("katalog", "model", "pflanzen", "pruefen", "demo", "uebernahme"):
    _s = importlib.util.spec_from_file_location(f"garten2_t.{_n}", ROOT / f"{_n}.py")
    _m = importlib.util.module_from_spec(_s)
    sys.modules[f"garten2_t.{_n}"] = _m
    _s.loader.exec_module(_m)
katalog = sys.modules["garten2_t.katalog"]
model = sys.modules["garten2_t.model"]
p = sys.modules["garten2_t.pruefen"]


def gut() -> dict:
    return {
        "version": 2, "garten": {"breite": 22, "tiefe": 15, "saison": "auto"},
        "zonen": [{"id": "z2", "name": "Gemüsefeld", "ventil": "switch.ventil_2"}],
        "elemente": [
            {"id": "e1", "typ": "gemuesefeld", "x": 1.5, "y": 8.4, "b": 9, "t": 5.5, "zone": "z2"},
            {"id": "e2", "typ": "getrieberegner", "x": 3.2, "y": 8.0, "zone": "z2"},
        ],
        "leitungen": [{"id": "l1", "art": "zone", "verlegung": "unter", "zone": "z2", "tiefe": 0.3, "material": "pe25",
                       "punkte": [[11.2, 8], [3.2, 8]], "von": "e1", "nach": "e2"}],
    }


# ---- Katalog
def test_katalog_hat_120_elemente_in_fuenf_gruppen():
    assert len(katalog.KATALOG) == 120
    assert katalog.gruppe_count() == {"gebaeude": 14, "pflanzen": 38, "technik": 34, "ausstattung": 24, "wege": 10}


def test_katalog_eintraege_vollstaendig_und_sinnvoll():
    for k, e in katalog.KATALOG.items():
        assert e["typ"] == k and e["name"]
        assert e["gruppe"] in katalog.GRUPPEN and e["art"] in katalog.ARTEN
        assert 0 < e["b"] <= 12 and 0 < e["t"] <= 12
        assert isinstance(e["basis"], bool) and isinstance(e["wasser"], bool)


def test_katalog_liste_ohne_sponsor_nur_basis():
    basis = katalog.katalog_liste(False)
    assert basis and all(e["basis"] for e in basis) and len(basis) < 120
    assert len(katalog.katalog_liste(True)) == 120


# ---- Modell
def test_raster_rundet_auf_zehn_zentimeter():
    assert model.raster(1.54) == 1.5 and model.raster(1.56) == 1.6 and model.raster(0.04) == 0.0


def test_leerer_garten_ist_gueltig():
    assert p.clean_garten(model.leerer_garten())["elemente"] == []


# ---- Streng
def test_gueltiger_garten_wird_uebernommen():
    g = p.clean_garten(gut())
    assert g["elemente"][1]["b"] == 0.3 and g["leitungen"][0]["punkte"][0] == [11.2, 8.0]


def test_eingabe_wird_aufs_raster_gerundet():
    d = gut(); d["elemente"][0]["x"] = 1.54
    assert p.clean_garten(d)["elemente"][0]["x"] == 1.5


@pytest.mark.parametrize("aendern", [
    lambda d: d.update(version=1),
    lambda d: d["garten"].update(breite=2),
    lambda d: d["garten"].update(breite=float("nan")),
    lambda d: d["garten"].update(saison="regen"),
    lambda d: d["elemente"][0].update(typ="ufo"),
    lambda d: d["elemente"][0].update(x=-1),
    lambda d: d["elemente"][0].update(x=20),               # ragt über den Rand
    lambda d: d["elemente"][0].update(x=True),
    lambda d: d["elemente"][0].update(drehung=10),
    lambda d: d["elemente"][0].update(zone="z9"),
    lambda d: d["elemente"][0].update(id="Große ID"),
    lambda d: d["elemente"][1].update(id="e1"),            # doppelte Kennung
    lambda d: d["zonen"][0].update(ventil="light.lampe"),
    lambda d: d["zonen"][0].update(name="  "),
    lambda d: d["leitungen"][0].update(art="gross"),
    lambda d: d["leitungen"][0].update(material="gold"),
    lambda d: d["leitungen"][0].update(punkte=[[1, 1]]),
    lambda d: d["leitungen"][0].update(punkte=[[1, 1], [50, 1]]),
    lambda d: d["leitungen"][0].update(tiefe=9),
    lambda d: d["leitungen"][0].update(von="e9"),
    lambda d: d["leitungen"][0].update(zone="z9"),
])
def test_streng_lehnt_falsche_eingaben_ab(aendern):
    d = gut(); aendern(d)
    with pytest.raises(p.GartenFehler):
        p.clean_garten(d)


def test_grenzen_der_anzahl():
    d = gut(); d["elemente"] = [{"id": f"a{i}", "typ": "tropfer", "x": 1, "y": 1} for i in range(model.MAX_ELEMENTE + 1)]
    with pytest.raises(p.GartenFehler):
        p.clean_garten(d)
    d = gut(); d["zonen"] = [{"id": f"z{i}", "name": "Z", "ventil": ""} for i in range(model.MAX_ZONEN + 1)]
    with pytest.raises(p.GartenFehler):
        p.clean_garten(d)


@pytest.mark.parametrize("roh", [None, 5, "x", [], {}])
def test_streng_lehnt_kein_objekt_ab(roh):
    with pytest.raises(p.GartenFehler):
        p.clean_garten(roh)


def test_oberirdische_leitung_hat_keine_tiefe():
    d = gut(); d["leitungen"][0].update(verlegung="ober", tiefe=0.5)
    assert p.clean_garten(d)["leitungen"][0]["tiefe"] == 0.0


def test_text_ohne_steuerzeichen_und_gekuerzt():
    d = gut(); d["elemente"][0]["name"] = "Beet\x00\x1f " + "x" * 100
    n = p.clean_garten(d)["elemente"][0]["name"]
    assert "\x00" not in n and len(n) == model.NAME_MAX


# ---- Nachsichtig (gespeicherte Daten)
@pytest.mark.parametrize("roh", [None, 5, "x", [], {}, {"version": 1}, {"version": 2}])
def test_nachsichtig_wirft_nie_und_liefert_leeren_garten(roh):
    g = p.clean_garten(roh, strict=False)
    assert g["version"] == 2 and g["elemente"] == [] and g["leitungen"] == []


def test_nachsichtig_behaelt_gutes_und_wirft_kaputtes_weg():
    d = gut()
    d["elemente"].append({"id": "kaputt", "typ": "ufo", "x": 1, "y": 1})
    d["elemente"].append("kein objekt")
    d["elemente"].append({"id": "e1", "typ": "tropfer", "x": 1, "y": 1})      # doppelte Kennung
    d["leitungen"].append({"id": "l2", "art": "zone", "punkte": [[1, 1]]})    # zu wenige Punkte
    g = p.clean_garten(d, strict=False)
    assert [e["id"] for e in g["elemente"]] == ["e1", "e2"]
    assert [x["id"] for x in g["leitungen"]] == ["l1"]


def test_nachsichtig_kappt_zu_viele_elemente():
    d = gut(); d["elemente"] = [{"id": f"a{i}", "typ": "tropfer", "x": 1, "y": 1} for i in range(model.MAX_ELEMENTE + 50)]
    assert len(p.clean_garten(d, strict=False)["elemente"]) == model.MAX_ELEMENTE


def test_nachsichtig_kaputte_groesse_faellt_auf_standard():
    d = gut(); d["garten"]["breite"] = "viel"
    g = p.clean_garten(d, strict=False)
    assert g["garten"]["breite"] == 22.0


# ---- Verbindung zu Modul 0 ist weg
def test_grundriss_hat_keine_gartenebene_mehr():
    base = pathlib.Path(__file__).resolve().parents[1]
    assert not (base / "frontend-src" / "parts" / "12n5-garten-grundriss.js").exists()
    optik = (base / "frontend-src" / "parts" / "12m3-grundriss-optik.js").read_text(encoding="utf-8")
    assert "_gaPlanSvg" not in optik


def test_beispielgarten_ist_gueltig():
    """Der Beispielgarten der leeren Karte besteht dieselbe strenge Prüfung wie jede Eingabe."""
    g = p.clean_garten(sys.modules["garten2_t.demo"].beispiel_garten(), strict=True)
    assert len(g["elemente"]) == 12 and len(g["leitungen"]) == 2 and len(g["zonen"]) == 3


def test_gezeichnete_leitung_aus_dem_baukasten_ist_gueltig():
    """Form der Leitungen, die der Baukasten speichert (oberirdisch, Tiefe 0, Anschluss am Ende)."""
    g = gut()
    g["leitungen"] = [{"id": "l_ab12", "art": "haupt", "verlegung": "ober", "material": "pe32", "tiefe": 0, "zone": "z2",
                       "punkte": [[5, 5], [5, 1], [1.5, 1]], "von": "", "nach": "e1"}]
    res = p.clean_garten(g, strict=True)
    assert res["leitungen"][0]["tiefe"] == 0.0 and res["leitungen"][0]["nach"] == "e1"


ue = sys.modules["garten2_t.uebernahme"]


def _alt(i, ent, name="Rasen"):
    return {"id": i, "name": name, "entity": ent}


def test_uebernahme_plan_nimmt_neue_zonen_und_nennt_gruende():
    g = model.leerer_garten()
    g["zonen"] = [{"id": "z_a", "name": "A", "ventil": "switch.a"}]
    res = ue.plan([_alt("k1", "switch.a"), _alt("k2", "switch.b", "Beet"), _alt("k3", "light.x", "Licht"), _alt("k4", "valve.c", "")], g)
    assert [z["ventil"] for z in res["neu"]] == ["switch.b"]
    assert res["neu"][0]["id"] == "z_k2" and res["neu"][0]["name"] == "Beet"
    gruende = {s["name"]: s["grund"] for s in res["uebersprungen"]}
    assert gruende["Rasen"] == "schon im neuen Garten" and "Schalter" in gruende["Licht"]
    assert len(res["uebersprungen"]) == 3


def test_uebernahme_ids_sind_gueltig_und_eindeutig():
    g = model.leerer_garten()
    alt = [_alt("Z-1 ÄÖ/x" * 5, f"switch.s{i}", f"N{i}") for i in range(3)]
    res = ue.plan(alt, g)
    ids = [z["id"] for z in res["neu"]]
    assert len(set(ids)) == 3 and all(p.ID_RE.match(i) for i in ids)
    g["zonen"] = res["neu"]
    assert p.clean_garten(g, strict=True)["zonen"] == res["neu"]


def test_uebernahme_beachtet_die_zonengrenze():
    g = model.leerer_garten()
    res = ue.plan([_alt(f"k{i}", f"switch.s{i}", f"Z{i}") for i in range(15)], g)
    assert len(res["neu"]) == model.MAX_ZONEN and len(res["uebersprungen"]) == 3


def test_steuerung_einschalten_braucht_bekanntes_ventil():
    g = model.leerer_garten()
    with pytest.raises(p.GartenFehler):
        ue.steuerung_pruefen(g, [_alt("k1", "switch.a")])
    g["zonen"] = [{"id": "z1", "name": "A", "ventil": "switch.a"}]
    ue.steuerung_pruefen(g, [_alt("k1", "switch.a")])
    with pytest.raises(p.GartenFehler):
        ue.steuerung_pruefen(g, [_alt("k1", "switch.andere")])


def test_steuerung_flag_wird_geprueft_und_gelesen():
    g = gut()
    assert p.clean_garten(g, strict=True)["garten"]["steuerung"] is False
    g["garten"]["steuerung"] = True
    assert p.clean_garten(g, strict=True)["garten"]["steuerung"] is True
    g["garten"]["steuerung"] = "ja"
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g, strict=True)
    g["garten"]["steuerung"] = "ja"
    assert p.clean_garten(g, strict=False)["garten"]["steuerung"] is False


pfl = sys.modules["garten2_t.pflanzen"]


def test_pflanzenkatalog_ist_vollstaendig_und_stimmig():
    assert len(pfl.PFLANZEN) == 55
    assert {p["art"] for p in pfl.PFLANZEN.values()} == set(pfl.ARTEN)
    for k, pl in pfl.PFLANZEN.items():
        assert pl["bild"] in pfl.BILDER and pl["zehrer"] in pfl.ZEHRER and pl["licht"] in pfl.LICHT and str(pl["wasser"]) in pfl.WASSER, k
        assert pl["sorten"] and pl["pflege"] and pl["erntehinweis"], k
        assert pl["aussaat"] or pl["pflanzung"], k
        assert pl["ernte"], k
        for span in (pl["aussaat"], pl["pflanzung"], pl["ernte"]):
            assert span is None or all(1 <= m <= 12 for m in span), k
    assert len(pfl.PFLANZEN["tomate"]["sorten"]) >= 4


def test_zeitraum_ueber_den_jahreswechsel():
    lauch = pfl.PFLANZEN["lauch"]["ernte"]          # 9 bis 2
    assert pfl.im_zeitraum(lauch, 11) and pfl.im_zeitraum(lauch, 1) and not pfl.im_zeitraum(lauch, 6)
    assert pfl.im_zeitraum(pfl.PFLANZEN["tomate"]["ernte"], 8) and not pfl.im_zeitraum(None, 8)


def _mit(pfl_liste, typ="hochbeet"):
    g = gut()
    g["elemente"] = [{"id": "e1", "typ": typ, "x": 1, "y": 1, "pflanzen": pfl_liste}]
    g["leitungen"] = []
    return g


def test_pflanzen_am_element_werden_gespeichert_und_geprueft():
    gut_eintrag = {"pflanze": "tomate", "sorte": "Eigene Sorte von Oma", "menge": 3, "gesaet": "2026-04-01", "notiz": "an der Südwand"}
    res = p.clean_garten(_mit([gut_eintrag]), strict=True)
    assert res["elemente"][0]["pflanzen"] == [gut_eintrag]
    assert p.clean_garten(_mit([]), strict=True)["elemente"][0]["pflanzen"] == []
    assert p.clean_garten(_mit([], "gewaechshaus"), strict=True)["elemente"][0]["pflanzen"] == []
    p.clean_garten(_mit([{"pflanze": "tomate"}], "gewaechshaus"), strict=True)


@pytest.mark.parametrize("eintrag", [
    {"pflanze": "unkraut"}, {"pflanze": 5}, {"pflanze": "tomate", "menge": 0}, {"pflanze": "tomate", "menge": 1000},
    {"pflanze": "tomate", "menge": 1.5}, {"pflanze": "tomate", "menge": True}, {"pflanze": "tomate", "gesaet": "morgen"},
    {"pflanze": "tomate", "gesaet": "2026-13-45"}, {"pflanze": "tomate", "sorte": 7}, "tomate",
])
def test_ungueltige_pflanzen_werden_streng_abgelehnt(eintrag):
    with pytest.raises(p.GartenFehler):
        p.clean_garten(_mit([eintrag]), strict=True)


def test_pflanzen_nur_wo_etwas_wachsen_kann_und_in_grenzen():
    with pytest.raises(p.GartenFehler):
        p.clean_garten(_mit([{"pflanze": "tomate"}], "wohnhaus"), strict=True)
    with pytest.raises(p.GartenFehler):
        p.clean_garten(_mit([{"pflanze": "tomate"}] * (model.MAX_PFLANZEN + 1)), strict=True)
    p.clean_garten(_mit([{"pflanze": "tomate"}] * model.MAX_PFLANZEN), strict=True)


def test_gespeicherte_pflanzen_lesen_nachsichtig():
    g = _mit([{"pflanze": "tomate", "menge": 2}, {"pflanze": "gibtsnicht"}, {"pflanze": "gurke", "menge": -4}, {"pflanze": "basilikum"}])
    res = p.clean_garten(g, strict=False)
    assert [x["pflanze"] for x in res["elemente"][0]["pflanzen"]] == ["tomate", "basilikum"]   # das Element bleibt, Kaputtes fällt weg
    assert p.clean_garten(_mit([{"pflanze": "tomate"}], "wohnhaus"), strict=False)["elemente"][0]["pflanzen"] == []


def test_beispielgarten_hat_pflanzen():
    g = p.clean_garten(sys.modules["garten2_t.demo"].beispiel_garten(), strict=True)
    alle = [x for e in g["elemente"] for x in e["pflanzen"]]
    assert len(alle) >= 10 and {x["pflanze"] for x in alle} >= {"tomate", "moehre", "apfelbaum"}
