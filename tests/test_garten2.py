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
for _n in ("katalog", "model", "pflanzen", "fruchtfolge", "pruefen", "demo", "uebernahme", "zugang", "quellen", "szene_lib", "szene", "innen", "gross", "stueckliste", "hydraulik", "pflanzplan"):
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


zg = sys.modules["garten2_t.zugang"]


def _g_mit(*typen):
    g = model.leerer_garten()
    g["elemente"] = [{"id": f"e{i}", "typ": t, "x": 1 + i, "y": 1, "pflanzen": []} for i, t in enumerate(typen)]
    return p.clean_garten(g, strict=True)


def test_zusatz_elemente_brauchen_sponsoring():
    zusatz = next(k for k, v in katalog.KATALOG.items() if not v["basis"])
    basis = next(k for k, v in katalog.KATALOG.items() if v["basis"])
    leer = model.leerer_garten()
    zg.sponsor_pruefen(leer, _g_mit(basis), False)                       # Grundangebot geht immer
    zg.sponsor_pruefen(leer, _g_mit(zusatz), True)                        # Sponsor darf alles
    with pytest.raises(p.GartenFehler, match="Sponsoren"):
        zg.sponsor_pruefen(leer, _g_mit(zusatz), False)


def test_bestehende_zusatz_elemente_bleiben_nach_ende_des_sponsorings():
    zusatz = next(k for k, v in katalog.KATALOG.items() if not v["basis"])
    alt = _g_mit(zusatz)
    neu = _g_mit(zusatz)
    neu["elemente"][0]["x"] = 5.0                                         # verschieben ist erlaubt
    zg.sponsor_pruefen(alt, neu, False)
    zg.sponsor_pruefen(alt, _g_mit(), False)                              # löschen ebenso
    zweites = _g_mit(zusatz, zusatz)
    with pytest.raises(p.GartenFehler):                                   # ein zweites dazu nicht
        zg.sponsor_pruefen(alt, zweites, False)


def test_typwechsel_eines_elements_zaehlt_als_neu():
    zusatz = next(k for k, v in katalog.KATALOG.items() if not v["basis"])
    basis = next(k for k, v in katalog.KATALOG.items() if v["basis"])
    with pytest.raises(p.GartenFehler):
        zg.sponsor_pruefen(_g_mit(basis), _g_mit(zusatz), False)


def test_beispielgarten_besteht_ohne_sponsoring():
    g = p.clean_garten(sys.modules["garten2_t.demo"].beispiel_garten(), strict=True)
    zg.sponsor_pruefen(model.leerer_garten(), g, False)


# ---------------------------------------------------------------- Katalog-Anbindung (Quellen)
import asyncio
import base64
import json as _json

qu = sys.modules["garten2_t.quellen"]
HDR = {"User-Agent": "test"}
PNG = b"\x89PNG" + b"0" * 50


def _antwort(obj, status=200, ctype="application/json"):
    return status, ctype, (obj if isinstance(obj, bytes) else _json.dumps(obj).encode())


def _fake(routen):
    """Fester Abruf: routen = Liste (Teilstring der Adresse + Parameter, Antwort)."""
    calls = []

    async def abruf(url, params, header):
        calls.append((url, params, header))
        for kennung, antwort in routen:
            if kennung in url or (params and kennung in params.values()):
                return antwort
        return 404, "text/plain", b""
    abruf.calls = calls
    return abruf


def _wd_routen(taxon="Solanum lycopersicum", bild="Tomato je.jpg", lizenz="CC BY-SA 3.0", extra=None):
    meta = {"Artist": {"value": '<a href="x">Jean <b>Tosti</b></a>'}, "LicenseShortName": {"value": lizenz}}
    meta.update(extra or {})
    return [
        ("wbsearchentities", _antwort({"search": [{"id": "Q1"}, {"id": "Q23501"}]})),
        ("wbgetentities", _antwort({"entities": {
            "Q1": {"claims": {"P225": [{"mainsnak": {"datavalue": {"value": "Andere art"}}}], "P18": [{"mainsnak": {"datavalue": {"value": "Falsch.jpg"}}}]}},
            "Q23501": {"claims": {"P225": [{"mainsnak": {"datavalue": {"value": taxon}}}], "P18": [{"rank": "normal", "mainsnak": {"datavalue": {"value": bild}}}]}}}})),
        ("commons.wikimedia.org/w/api.php", _antwort({"query": {"pages": {"1": {"imageinfo": [{
            "thumburl": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Tomato_je.jpg/220px-Tomato_je.jpg",
            "descriptionurl": "https://commons.wikimedia.org/wiki/File:Tomato_je.jpg", "extmetadata": meta}]}}}})),
        ("upload.wikimedia.org", (200, "image/png", PNG)),
    ]


def test_foto_von_wikidata_und_commons():
    res = asyncio.run(qu.foto_holen(_fake(_wd_routen()), "tomate", HDR))
    assert res["bild"] == "data:image/png;base64," + base64.b64encode(PNG).decode()
    assert res["autor"] == "Jean Tosti"            # HTML entfernt
    assert res["lizenz"] == "CC BY-SA 3.0" and res["seite"].startswith("https://commons.wikimedia.org/")


def test_foto_nur_bei_passender_art_und_freier_lizenz():
    with pytest.raises(qu.QuellenFehler, match="kein Bild"):
        asyncio.run(qu.foto_holen(_fake(_wd_routen(taxon="Falsche Art")), "tomate", HDR))
    for lizenz in ("CC BY-NC 2.0", "CC BY-ND 4.0", "All rights reserved", ""):
        with pytest.raises(qu.QuellenFehler, match="Lizenz"):
            asyncio.run(qu.foto_holen(_fake(_wd_routen(lizenz=lizenz)), "tomate", HDR))
    with pytest.raises(qu.QuellenFehler, match="Lizenz"):
        asyncio.run(qu.foto_holen(_fake(_wd_routen(extra={"NonFree": {"value": "true"}})), "tomate", HDR))
    for ok in ("Public domain", "CC0", "CC BY 2.0", "CC BY-SA 4.0"):
        assert qu.lizenz_frei(ok)


def test_foto_fehlerfaelle():
    with pytest.raises(qu.QuellenFehler, match="Unbekannt"):
        asyncio.run(qu.foto_holen(_fake([]), "gibtsnicht", HDR))
    with pytest.raises(qu.QuellenFehler, match="429|zu viele"):
        asyncio.run(qu.foto_holen(_fake([("wbsearchentities", (429, "", b""))]), "tomate", HDR))
    r = _wd_routen()
    r[3] = ("upload.wikimedia.org", (200, "text/html", b"<html>"))      # kein Bild
    with pytest.raises(qu.QuellenFehler, match="nicht ladbar"):
        asyncio.run(qu.foto_holen(_fake(r), "tomate", HDR))
    r[3] = ("upload.wikimedia.org", (200, "image/png", b"0" * (qu.BILD_MAX_BYTES + 1)))
    with pytest.raises(qu.QuellenFehler, match="zu groß"):
        asyncio.run(qu.foto_holen(_fake(r), "tomate", HDR))
    r = _wd_routen()
    r[2] = ("commons.wikimedia.org/w/api.php", _antwort({"query": {"pages": {"1": {"imageinfo": [{"thumburl": "https://evil.example/x.png", "extmetadata": {
        "LicenseShortName": {"value": "CC0"}}}]}}}}))
    with pytest.raises(qu.QuellenFehler, match="Bildadresse"):
        asyncio.run(qu.foto_holen(_fake(r), "tomate", HDR))


def test_alle_pflanzen_haben_wissenschaftlichen_namen():
    keys = {x["key"] for x in sys.modules["garten2_t.pflanzen"].pflanzen_liste()}
    assert keys == set(qu.WISS)
    assert set(qu.WIKIDATA_NAME) <= keys


TREFLE_ART = {"data": {"id": 7, "common_name": "Tomato", "growth": {
    "light": 9, "soil_nutriments": 8, "ph_minimum": 6.0, "ph_maximum": 6.8, "minimum_temperature": {"deg_c": 4},
    "days_to_harvest": 90, "row_spacing": {"cm": 60}, "sowing": "Sow <b>indoors</b> in March", "atmospheric_humidity": 99},
    "specifications": {"average_height": {"cm": 150}}}}


def _tr_routen():
    return [("species/search", _antwort({"data": [{"id": 3, "scientific_name": "Solanum lycopersicoides"},
                                                   {"id": 7, "scientific_name": "Solanum lycopersicum"}]})),
            ("species/7", _antwort(TREFLE_ART))]


def test_trefle_daten_und_token_im_header():
    f = _fake(_tr_routen())
    res = asyncio.run(qu.trefle_holen(f, "tomate", "geheimestoken123", HDR))
    assert res["licht"] == 9 and res["naehrstoffe"] == 8 and res["frost_min_c"] == 4 and res["tage_bis_ernte"] == 90
    assert res["aussaat"] == "Sow indoors in March" and res["hoehe_cm"] == 150 and res["wiss"] == "Solanum lycopersicum"
    assert "atmospheric_humidity" not in res and 99 not in res.values()      # unplausibler Wert (>10) verworfen
    for url, params, header in f.calls:
        assert "geheimestoken123" not in url and "geheimestoken123" not in str(params)
        assert header["Authorization"] == "Bearer geheimestoken123"


def test_trefle_fehler():
    with pytest.raises(qu.QuellenFehler, match="Token abgelehnt"):
        asyncio.run(qu.trefle_holen(_fake([("species/search", (401, "", b""))]), "tomate", "geheimestoken123", HDR))
    with pytest.raises(qu.QuellenFehler, match="nichts gefunden"):
        asyncio.run(qu.trefle_holen(_fake([("species/search", _antwort({"data": []}))]), "tomate", "geheimestoken123", HDR))
    # ältere Antwortform: Daten unter main_species
    art = {"data": {"main_species": TREFLE_ART["data"]}}
    r = _tr_routen(); r[1] = ("species/7", _antwort(art))
    assert asyncio.run(qu.trefle_holen(_fake(r), "tomate", "geheimestoken123", HDR))["licht"] == 9


def test_token_pruefung():
    assert qu.token_pruefen("  abcDEF123_-.  ") == "abcDEF123_-."
    for schlecht in ("", "kurz", "mit leerzeichen drin", "a" * 300, "ä" * 12, None, 1234567):
        with pytest.raises(qu.QuellenFehler):
            qu.token_pruefen(schlecht)


# ---- Szene (Build 25) ----
def _szene_modul():
    return sys.modules["garten2_t.szene"]


def test_szene_alle_typen_alle_jahreszeiten():
    katalog_liste = katalog.katalog_liste
    sz = _szene_modul()
    kat = {k["typ"]: k for k in katalog_liste(True)}
    assert len(kat) >= 100
    for sai in ("fruehling", "sommer", "herbst", "winter"):
        els = [{"id": f"e{i}", "typ": t, "x": 3 + (i % 8) * 2.2, "y": 3 + (i // 8) * 1.9, "b": max(0.5, k["b"]), "t": max(0.5, k["t"]), "drehung": (i % 4) * 90, "zone": None, "name": "", "pflanzen": []}
               for i, (t, k) in enumerate(kat.items())]
        g = {"garten": {"breite": 40.0, "tiefe": 30.0}, "elemente": els, "leitungen": [], "zonen": []}
        r = sz.render(g, kat, sai)
        assert r["svg"].startswith("<svg") and r["svg"].count('data-act="gaxkel"') == len(els)
        assert sz.MAP.keys() <= kat.keys() | set(sz.MAP)


def test_szene_unbekannte_typen_und_ringe():
    sz = _szene_modul()
    g = {"garten": {"breite": 12.0, "tiefe": 9.0},
         "elemente": [{"id": "a", "typ": "gibt_es_nicht", "x": 1, "y": 1, "b": 2, "t": 2, "drehung": 0, "zone": "z1", "name": "<b>x</b>", "pflanzen": []}],
         "leitungen": [{"id": "l1", "art": "haupt", "verlegung": "unter", "punkte": [[0, 0], [5, 5]], "zone": "z1"}],
         "zonen": [{"id": "z1", "name": "Z", "ventil": None}]}
    r = sz.render(g, {}, "sommer", sz.zonen_sauber({"z1": {"k": "run", "pct": 250, "lbl": "12:34:56"}}))
    assert "&lt;b&gt;x&lt;/b&gt;" in r["svg"] and "<b>x</b>" not in r["svg"]
    assert r["anker"]["z1"]["id"] == "a" and "stroke-dasharray" in r["svg"]
    assert sz.zonen_sauber({"z1": {"k": "boese", "pct": "x"}}) == {"z1": {"k": "frei", "pct": 100.0, "lbl": ""}}
    assert sz.zonen_sauber("kaputt") == {}


def test_szene_ist_deterministisch():
    beispiel_garten = sys.modules['garten2_t.demo'].beispiel_garten
    katalog_liste = katalog.katalog_liste
    clean_garten = p.clean_garten
    sz = _szene_modul()
    kat = {k["typ"]: k for k in katalog_liste(True)}
    g = clean_garten(beispiel_garten(), strict=False)
    assert sz.render(g, kat, "herbst")["svg"] == sz.render(g, kat, "herbst")["svg"]


def test_szene_vier_ansichten():
    sz = _szene_modul()
    g = {"garten": {"breite": 20.0, "tiefe": 10.0},
         "elemente": [{"id": "a", "typ": "hochbeet", "x": 2, "y": 1, "b": 4, "t": 2, "drehung": 0, "zone": None, "name": "", "pflanzen": []}],
         "leitungen": [{"id": "l", "art": "haupt", "verlegung": "unter", "punkte": [[0, 0], [20, 10]], "zone": None}], "zonen": []}
    g1 = sz.drehen(g, 1)
    assert g1["garten"] == {"breite": 10.0, "tiefe": 20.0} and g["garten"]["breite"] == 20.0
    e = g1["elemente"][0]
    assert (e["x"] + e["b"] / 2, e["y"] + e["t"] / 2) == (8.0, 4.0) and e["drehung"] == 90
    assert g1["leitungen"][0]["punkte"] == [[10.0, 0.0], [0.0, 20.0]]
    assert sz.drehen(g, 4) is g
    g4 = sz.drehen(sz.drehen(g, 2), 2)
    assert abs(g4["elemente"][0]["x"] - 2) < 1e-9 and g4["elemente"][0]["drehung"] == 0
    assert [sz.render(g, {}, "sommer", None, k)["ansicht"] for k in range(4)] == ["NO", "SO", "SW", "NW"]


# ---- Verlegen und Großansicht (Build 35) ----
def test_innen_standard_und_pruefung():
    inn = sys.modules["garten2_t.innen"]
    st = inn.standard("hochbeet", 2.4, 1.2)
    assert st["reihen"] == 3 and st["zuleitung"] == "links" and st["nebel"] == 0
    assert inn.clean_innen({"reihen": 5, "tropfer": 0.2, "nebel": 4, "luefter": True}, "hochbeet", 2.4, 1.2, strict=False)["nebel"] == 0
    with pytest.raises(inn.GartenFehler):
        inn.clean_innen({"reihen": 13}, "hochbeet", 2.4, 1.2)
    with pytest.raises(inn.GartenFehler):
        inn.clean_innen({"reihen": 5}, "gewaechshaus", 4, 3)          # im Gewächshaus höchstens 4 Reihen je Beet
    with pytest.raises(inn.GartenFehler):
        inn.clean_innen({"reihen": 2}, "rasen", 4, 3)
    with pytest.raises(inn.GartenFehler):
        inn.clean_innen({"zuleitung": "oben"}, "hochbeet", 2.4, 1.2)
    assert inn.clean_innen(None, "hochbeet", 2.4, 1.2) is None
    gh = inn.clean_innen({"beete": 2, "nebel": 6, "luefter": True}, "gewaechshaus", 4, 3)
    assert gh["beete"] == 2 and gh["nebel"] == 6 and gh["luefter"] is True


def test_innen_kennzahlen():
    inn = sys.modules["garten2_t.innen"]
    k = inn.kennzahlen("hochbeet", 2.4, 1.2, {"reihen": 3, "tropfer": 0.3, "lph": 2.0, "zuleitung": "links", "beete": 1, "nebel": 0})
    assert k["je_reihe"] == int(2.05 / 0.3) and k["tropfer"] == 3 * k["je_reihe"]
    assert abs(k["lpm"] - k["tropfer"] * 2 / 60) < 0.01 and k["reihen_m"] == round(3 * 2.05, 1)
    gh = inn.kennzahlen("gewaechshaus", 4, 3, {"reihen": 2, "tropfer": 0.3, "lph": 2.0, "zuleitung": "rechts", "beete": 2, "nebel": 6})
    assert gh["nebel"] == 6 and gh["lpm"] > gh["tropfer"] * 2 / 60
    assert {v["typ"] for v in inn.vorlagen_fuer("hochbeet")} <= set(inn.VERLEGBAR) and all(inn.VERLEGBAR[v["typ"]] == "haus" for v in inn.vorlagen_fuer("gewaechshaus"))
    for v in inn.VORLAGEN:
        assert inn.clean_innen(v["innen"], v["typ"], v["b"], v["t"]) is not None


def test_element_mit_innen_im_garten():
    g = gut()
    g["elemente"].append({"id": "hb", "typ": "hochbeet", "x": 1, "y": 1, "b": 2.4, "t": 1.2, "innen": {"reihen": 4, "sensor": True}})
    out = p.clean_garten(g)
    e = next(x for x in out["elemente"] if x["id"] == "hb")
    assert e["innen"]["reihen"] == 4 and e["innen"]["sensor"] is True
    assert "innen" not in next(x for x in out["elemente"] if x["id"] == "e1") or out["elemente"][0]["typ"] in sys.modules["garten2_t.innen"].VERLEGBAR
    g["elemente"][-1]["innen"] = {"reihen": 99}
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g)


def test_grossansicht_alle_verlegbaren():
    gr, inn = sys.modules["garten2_t.gross"], sys.modules["garten2_t.innen"]
    for typ in inn.VERLEGBAR:
        k = katalog.KATALOG[typ]
        for sai in ("sommer", "winter"):
            r = gr.render({"typ": typ, "b": k["b"], "t": k["t"]}, sai, "run")
            assert r["svg"].startswith("<svg") and r["legende"] and r["kennzahlen"]["tropfer"] > 0
    for v in inn.VORLAGEN:
        r = gr.render({"typ": v["typ"], "b": v["b"], "t": v["t"], "innen": inn.clean_innen(v["innen"], v["typ"], v["b"], v["t"])}, "sommer")
        assert len(r["legende"]) >= 3
    with pytest.raises(ValueError):
        gr.render({"typ": "rasen", "b": 3, "t": 3}, "sommer")


def test_szene_zeigt_reihen_aus_der_verlegung():
    sz, inn = _szene_modul(), sys.modules["garten2_t.innen"]
    base = {"id": "hb", "typ": "hochbeet", "x": 2, "y": 2, "b": 2.4, "t": 1.2, "drehung": 0, "zone": None, "name": "", "pflanzen": []}
    g = {"garten": {"breite": 10.0, "tiefe": 8.0}, "elemente": [base], "leitungen": [], "zonen": []}
    assert "gakreihen" not in sz.render(g, {}, "sommer")["svg"]
    g["elemente"][0] = {**base, "innen": inn.standard("hochbeet", 2.4, 1.2)}
    assert sz.render(g, {}, "sommer")["svg"].count("gakreihen") == 1


# ---- Stückliste, Preise und Leitungspass (Build 36) ----
def _sl():
    return sys.modules["garten2_t.stueckliste"]


def test_stueckliste_mengen_und_preise():
    sl, inn = _sl(), sys.modules["garten2_t.innen"]
    g = {"garten": {"breite": 20, "tiefe": 10, "preise": {"rohr_pe25": 2.0}},
         "elemente": [{"id": "hb", "typ": "hochbeet", "x": 1, "y": 1, "b": 2.4, "t": 1.2, "innen": inn.standard("hochbeet", 2.4, 1.2)},
                      {"id": "mv", "typ": "magnetventil", "x": 5, "y": 5, "b": 0.2, "t": 0.2}],
         "leitungen": [{"id": "l", "art": "abzweig", "material": "pe25", "verlegung": "unter", "tiefe": 0.3, "punkte": [[0, 0], [3, 0], [3, 4]]}], "zonen": []}
    r = sl.stueckliste(g)
    z = {x["key"]: x for x in r["zeilen"]}
    assert z["rohr_pe25"]["menge"] == 7.7 and z["rohr_pe25"]["preis"] == 2.0 and z["rohr_pe25"]["eigen"]
    assert z["bogen"]["menge"] == 1 and z["t_stueck"]["menge"] == 1 + 3 and z["endstopfen"]["menge"] == 3
    assert z["technik_magnetventil"]["summe"] == 25.0 and abs(r["summe"] - sum(x["summe"] for x in r["zeilen"])) < 0.01
    assert any(p["key"] == "rohr_pe25" and p["preis"] == 2.0 and p["richt"] == 1.2 for p in r["preisliste"])


def test_preise_pruefen():
    sl = _sl()
    assert sl.clean_preise({"rohr_pe25": 1.5, "technik_rotor": 12}) == {"rohr_pe25": 1.5, "technik_rotor": 12.0}
    with pytest.raises(p.GartenFehler):
        sl.clean_preise({"gibtsnicht": 1})
    with pytest.raises(p.GartenFehler):
        sl.clean_preise({"rohr_pe25": -1})
    assert sl.clean_preise({"rohr_pe25": "x", "bogen": 2}, strict=False) == {"bogen": 2.0}
    g = gut()
    g["garten"]["preise"] = {"bogen": 3}
    assert p.clean_garten(g)["garten"]["preise"] == {"bogen": 3.0}
    g["garten"]["preise"] = {"bogen": True}
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g)


def test_leitungspass_warnt_ueber_leitungen():
    sl = _sl()
    g = {"garten": {"breite": 20, "tiefe": 10},
         "elemente": [{"id": "pool", "typ": "pool", "x": 4, "y": 1, "b": 3, "t": 2}, {"id": "haus", "typ": "wohnhaus", "x": 0, "y": 0, "b": 2, "t": 2},
                      {"id": "beet", "typ": "hochbeet", "x": 10, "y": 1, "b": 2, "t": 1}],
         "leitungen": [{"id": "a", "art": "haupt", "material": "pe32", "verlegung": "unter", "tiefe": 0.4, "punkte": [[1, 1], [15, 1.5]]},
                       {"id": "b", "art": "zone", "material": "pe25", "verlegung": "ober", "tiefe": 0, "punkte": [[4, 0.5], [8, 2]]}],
         "zonen": []}
    r = sl.leitungspass(g)
    assert [w["element"] for w in r["warnungen"]] == ["pool"]          # Haus ist der Anschluss, Beet stört nicht, oberirdisch zählt nicht
    assert r["leitungen"][0]["stoert"] == ["Pool"] and r["unter_m"] == r["leitungen"][0]["laenge"]
    assert "40 cm" in r["warnungen"][0]["text"]


# ---- Druckverlust und Fehlersuche (Build 37) ----
def test_druckverlust_physik():
    hy = sys.modules["garten2_t.hydraulik"]
    v1, v2 = hy.verlust_bar(50, 10, 0.0204), hy.verlust_bar(100, 10, 0.0204)
    assert 0.05 < v1 < 0.2 and abs(v2 - 2 * v1) < 1e-9                       # linear in der Länge
    assert hy.verlust_bar(50, 20, 0.0204) > 3 * v1                           # etwa quadratisch im Durchfluss
    assert hy.verlust_bar(50, 10, 0.026) < v1 and hy.verlust_bar(0, 10, 0.02) == 0
    prof = hy.reihe_profil(50, 166, 2.0, 3.2)
    assert prof[0] == 3.2 and all(a >= b for a, b in zip(prof, prof[1:])) and len(prof) == 26
    lang = hy.max_laenge(0.3, 2.0, 3.2, 1.0)
    assert 50 < lang <= 200 and hy.reihe_profil(lang, int(lang / 0.3), 2.0, 3.2, 2)[-1] >= 1.0
    assert hy.max_laenge(0.3, 2.0, 1.5, 1.0) < lang and hy.max_laenge(0.3, 2.0, 0.8, 1.0) == 0


def test_hydraulik_pruefen_und_rechnen():
    hy, inn = sys.modules["garten2_t.hydraulik"], sys.modules["garten2_t.innen"]
    assert hy.clean_hydraulik({"druck": 2.5, "min": 0.8}) == {"druck": 2.5, "min": 0.8}
    for bad in ({"druck": 20}, {"min": 3, "druck": 2}, {"druck": True}):
        with pytest.raises(p.GartenFehler):
            hy.clean_hydraulik(bad)
    g = gut()
    g["garten"]["hydraulik"] = {"druck": 1.2, "min": 1.0}
    g["elemente"].append({"id": "hb", "typ": "gemuesefeld", "x": 12, "y": 1, "b": 9, "t": 5.5, "zone": "z2", "innen": {"reihen": 12, "tropfer": 0.1, "lph": 8}})
    g["elemente"].append({"id": "rg", "typ": "rotor", "x": 1, "y": 1, "b": 0.3, "t": 0.3, "zone": "z2"})
    out = p.clean_garten(g)
    r = hy.rechnen(out)
    b = next(x for x in r["beete"] if x["id"] == "hb")
    assert r["druck"] == 1.2 and b["ok"] is False and ("kürzen" in b["text"] or "Schon am Anfang" in b["text"]) and b["max_m"] < b["reihe_m"]
    g["garten"]["hydraulik"] = {"druck": 1.8, "min": 1.0}
    g["elemente"][-2]["innen"] = {"reihen": 2, "tropfer": 0.1, "lph": 8}
    b2 = next(x for x in hy.rechnen(p.clean_garten(g))["beete"] if x["id"] == "hb")
    assert b2["start"] >= 1.0 and (b2["ok"] or "kürzen" in b2["text"])
    soll = next(x for x in r["soll"] if x["zone"] == "z2")
    weitere = sum(hy.REGNER_LPM.get(e["typ"], 0) for e in out["elemente"] if e.get("zone") == "z2")
    assert abs(soll["lpm"] - (b["lpm"] + weitere)) < 0.05 and weitere >= hy.REGNER_LPM["rotor"] and soll["ventil"] == "switch.ventil_2"


# ---- Unterzonen (Build 38) ----
def test_unterzonen_im_garten():
    g = gut()
    g["zonen"] += [{"id": "z3", "name": "Beet links", "ventil": "switch.v3", "teil_von": "z2"}, {"id": "z4", "name": "Beet rechts", "ventil": "switch.v4", "teil_von": "z2"}]
    out = p.clean_garten(g)
    assert [z.get("teil_von", "") for z in out["zonen"]] == ["", "z2", "z2"]
    g["zonen"].append({"id": "z5", "name": "Enkel", "teil_von": "z3"})
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g)
    assert "teil_von" not in p.clean_garten(g, strict=False)["zonen"][-1]
    g["zonen"][-1] = {"id": "z5", "name": "Selbst", "teil_von": "z5"}
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g)
    g["zonen"][-1] = {"id": "z5", "name": "Fehlt", "teil_von": "zz"}
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g)


# ---- Pflanzplan (Build 39) ----
def test_pflanzplan_bedarf_und_laufzeit():
    pp = sys.modules["garten2_t.pflanzplan"]
    assert pp.bedarf_je_pflanze("tomate") == 2.0 and 0.2 < pp.bedarf_je_pflanze("salat") < 0.5 and pp.bedarf_je_pflanze("gibtsnicht") == 0
    assert pp.bedarf_je_pflanze("apfel") <= 2.0 * 8 if "apfel" in sys.modules["garten2_t.pflanzen"].PFLANZEN else True
    g = {"garten": {"breite": 20, "tiefe": 10}, "zonen": [{"id": "z1", "name": "Beet", "ventil": "switch.v1"}],
         "elemente": [{"id": "b", "typ": "hochbeet", "zone": "z1", "pflanzen": [{"pflanze": "tomate", "menge": 6}, {"pflanze": "salat", "menge": 9}]},
                      {"id": "c", "typ": "hochbeet", "zone": "", "pflanzen": [{"pflanze": "tomate", "menge": 1}]}], "leitungen": []}
    r = pp.plan(g, {"z1": 1.6})
    b = next(x for x in r["beete"] if x["id"] == "b")
    assert b["summe"] == round(12 + 9 * pp.bedarf_je_pflanze("salat"), 1)
    z = r["zonen"][0]
    assert z["zone"] == "z1" and z["minuten"] == -(-z["liter"] // 1.6) and len(r["zonen"]) == 1
    assert pp.plan(g, {})["zonen"][0]["minuten"] is None


def test_szene_fliessebene_je_leitung():
    sz = _szene_modul()
    g = {"garten": {"breite": 20.0, "tiefe": 10.0},
         "elemente": [{"id": "a", "typ": "hochbeet", "x": 2, "y": 1, "b": 4, "t": 2, "drehung": 0, "zone": "z1", "name": "", "pflanzen": []}],
         "leitungen": [{"id": "h", "art": "haupt", "verlegung": "unter", "punkte": [[0, 0], [10, 5]], "zone": ""},
                       {"id": "l", "art": "zone", "verlegung": "ober", "punkte": [[10, 5], [18, 8]], "zone": "z1"}],
         "zonen": [{"id": "z1", "name": "Z", "ventil": ""}]}
    kat = {"hochbeet": {"typ": "hochbeet", "name": "Hochbeet", "art": "flaeche"}}
    svg = sz.render(g, kat, "sommer")["svg"]
    # je Leitung eine unsichtbare Fließ-Ebene: „*“ für die Hauptleitung, die Zone für die Zonenleitung
    assert svg.count('class="gaflow"') == 2
    assert 'data-z="*" style="display:none"' in svg and 'data-z="z1" style="display:none"' in svg
    assert 'class="gafl"' in svg
    # im Winter gibt es keine Fließ-Ebene
    assert 'class="gaflow"' not in sz.render(g, kat, "winter")["svg"]


def test_eigene_pflanzen_und_mischkultur():
    pf = sys.modules["garten2_t.pflanzen"]
    pp = sys.modules["garten2_t.pflanzplan"]
    ok = {"key": "x_wasabi", "name": "Wasabi", "art": "gemuese", "zehrer": "mittel", "licht": "halb", "wasser": 3, "abstand": 30, "ernte": [9, 11], "pflege": "Schattig und feucht."}
    c = pf.clean_eigene([ok])
    assert c[0]["key"] == "x_wasabi" and c[0]["wasser"] == 3 and c[0]["ernte"] == [9, 11] and c[0]["eigen"] is True
    for bad in ([dict(ok, key="tomate")], [dict(ok, key="x_wasabi"), dict(ok, key="x_wasabi")], [dict(ok, name="")], [dict(ok, wasser=7)], [dict(ok, ernte=[0, 13])], "x"):
        with pytest.raises(ValueError):
            pf.clean_eigene(bad)
    assert pf.clean_eigene([dict(ok, wasser=7), ok], strict=False)[0]["wasser"] == 3     # beim Laden fällt Kaputtes still weg oder wird begrenzt
    # im Garten: eigene Pflanze darf auf ein Beet, nur wenn sie im Garten angelegt ist
    g = gut()
    g["elemente"].append({"id": "e3", "typ": "hochbeet", "x": 1.0, "y": 1.0, "b": 2.4, "t": 1.2, "pflanzen": [{"pflanze": "x_wasabi", "menge": 2}]})
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g)
    g["eigene"] = [ok]
    s = p.clean_garten(g)
    assert s["eigene"][0]["name"] == "Wasabi" and s["elemente"][-1]["pflanzen"][0]["pflanze"] == "x_wasabi"
    assert p.clean_garten(s)["eigene"] == s["eigene"]      # nochmal prüfen ändert nichts
    # nachsichtig: ein kaputtes Pflanzen-Objekt lässt das Beet bestehen
    lax = p.clean_garten(dict(g, eigene=[{"key": "falsch"}]), strict=False)
    assert "eigene" not in lax and lax["elemente"][-1]["pflanzen"] == []
    # Wasserplan kennt die eigene Pflanze (Stufe 3 bei 30 cm: 0,3 m² x 8 mm)
    pl = pp.plan(s)
    z = next(b for b in pl["beete"] if b["id"] == "e3")["zeilen"][0]
    assert z["name"] == "Wasabi" and z["stufe"] == 3 and z["summe"] == 1.4
    # Mischkultur: nur Katalogpflanzen, eigene sind neutral
    m = pf.mischkultur(["tomate", "basilikum", "kartoffel", "x_wasabi", "gibts_nicht"])
    assert [(x["a"], x["b"]) for x in m["gut"]] == [("tomate", "basilikum")]
    assert [(x["a"], x["b"]) for x in m["schlecht"]] == [("tomate", "kartoffel")]
    assert pf.mischkultur([]) == {"gut": [], "schlecht": []}
    # jedes Paar der Tabellen nennt nur Pflanzen des Katalogs, und kein Paar steht in beiden Listen
    for a, b, why in pf.MISCHKULTUR_GUT + pf.MISCHKULTUR_SCHLECHT:
        assert a in pf.PFLANZEN and b in pf.PFLANZEN and why
    gut_s = {frozenset((a, b)) for a, b, _ in pf.MISCHKULTUR_GUT}
    assert not any(frozenset((a, b)) in gut_s for a, b, _ in pf.MISCHKULTUR_SCHLECHT)


def test_fruchtfolge_und_erntetagebuch():
    ff = sys.modules["garten2_t.fruchtfolge"]
    pf = sys.modules["garten2_t.pflanzen"]
    pp = sys.modules["garten2_t.pflanzplan"]
    alle = pf.PFLANZEN
    hist = [{"jahr": 2025, "pflanzen": ["kartoffel", "buschbohne"]}, {"jahr": 2024, "pflanzen": ["weisskohl"]}]
    # Tomate nach Kartoffel: gleiche Familie, Pause fehlt; Starkzehrer nach Starkzehrer
    h = ff.pruefen_beet(hist, ["tomate"], alle, 2026)
    assert [x["art"] for x in h] == ["bad", "ok"] and "Kartoffel" in h[0]["text"] and "Nachtschatten" in h[0]["text"]   # Vorjahr hatte auch Bohnen
    wn = ff.pruefen_beet([{"jahr": 2025, "pflanzen": ["kuerbis"]}], ["tomate"], alle, 2026)
    assert [x["art"] for x in wn] == ["wn"] and "Starkzehrer" in wn[0]["text"]
    # Kohl: letzter Kohl 2024, Pause 4 Jahre, also noch zu früh
    assert any("Kreuzblütler" in x["text"] for x in ff.pruefen_beet(hist, ["brokkoli"], alle, 2026))
    assert ff.pruefen_beet(hist, ["brokkoli"], alle, 2029) == []              # fünf Jahre später passt es
    # Nach Hülsenfrüchten ein Starkzehrer: Lob; ohne Vorjahr kein Hinweis; Zukunft zählt nicht
    ok = ff.pruefen_beet([{"jahr": 2025, "pflanzen": ["erbse"]}], ["zucchini"], alle, 2026)
    assert [x["art"] for x in ok] == ["ok"]
    assert ff.pruefen_beet([], ["tomate"], alle, 2026) == []
    assert ff.pruefen_beet([{"jahr": 2027, "pflanzen": ["kartoffel"]}], ["tomate"], alle, 2026) == []
    assert ff.pruefen_beet(hist, ["thymian", "x_wasabi"], alle, 2026) == []   # mehrjährig und eigene Pflanzen sind neutral
    # Prüfung der Daten
    bek = set(alle)
    assert ff.clean_historie([{"jahr": 2024, "pflanzen": ["tomate", "tomate"]}, {"jahr": 2025, "pflanzen": []}], bek) == [{"jahr": 2025, "pflanzen": []}, {"jahr": 2024, "pflanzen": ["tomate"]}]
    for bad in ([{"jahr": 1999, "pflanzen": []}], [{"jahr": 2024, "pflanzen": ["gibtsnicht"]}], [{"jahr": 2024, "pflanzen": []}, {"jahr": 2024, "pflanzen": []}], "x", [{"jahr": True, "pflanzen": []}]):
        with pytest.raises(ValueError):
            ff.clean_historie(bad, bek)
    assert ff.clean_historie([{"jahr": 1999, "pflanzen": []}, {"jahr": 2024, "pflanzen": ["tomate"]}], bek, strict=False) == [{"jahr": 2024, "pflanzen": ["tomate"]}]
    e = {"id": "r1", "datum": "2026-07-14", "pflanze": "tomate", "element": "e1", "menge": 1.256, "einheit": "kg", "notiz": " Die ersten \x07 "}
    c = ff.clean_ernte([e], bek, {"e1"})
    assert c[0]["menge"] == 1.26 and c[0]["notiz"] == "Die ersten" and c[0]["element"] == "e1"
    assert ff.clean_ernte([dict(e, element="weg")], bek, {"e1"})[0]["element"] == ""
    for bad in (dict(e, datum="2026-02-30"), dict(e, datum="14.7.2026"), dict(e, menge=0), dict(e, menge=True), dict(e, einheit="l"), dict(e, pflanze="x_unbekannt"), dict(e, id="A B")):
        with pytest.raises(ValueError):
            ff.clean_ernte([bad], bek, {"e1"})
    assert ff.clean_ernte([dict(e, menge=0), dict(e, id="r2")], bek, {"e1"}, strict=False)[0]["id"] == "r2"
    # im ganzen Garten: Beet mit Historie, Ernte-Liste
    g = gut()
    g["elemente"][0]["pflanzen"] = [{"pflanze": "tomate", "menge": 4}]
    g["elemente"][0]["historie"] = hist
    g["ernte"] = [e]
    s = p.clean_garten(g)
    assert s["elemente"][0]["historie"][0]["jahr"] == 2025 and s["ernte"][0]["id"] == "r1"
    plan = pp.plan(s, {}, 2026)
    assert plan["jahr"] == 2026 and plan["beete"][0]["fruchtfolge"][0]["art"] == "bad"
    g2 = gut(); g2["ernte"] = [dict(e, pflanze="nix")]
    with pytest.raises(p.GartenFehler):
        p.clean_garten(g2)
    g3 = gut(); g3["elemente"][1]["historie"] = hist                 # Regner ist kein Beet
    assert "historie" not in p.clean_garten(g3)["elemente"][1]
    assert "ernte" not in p.clean_garten(dict(g2), strict=False)          # kaputter Eintrag fällt beim Laden still weg


def test_bedarf_minuten_je_ventil():
    pp = sys.modules["garten2_t.pflanzplan"]
    g = gut()
    g["elemente"][0]["pflanzen"] = [{"pflanze": "tomate", "menge": 10}]
    m = pp.bedarf_minuten(g, {"z2": 10.0})
    assert m == {"switch.ventil_2": 2}                        # 10 Tomaten je 2 l = 20 l je Tag, bei 10 l/min aufgerundet 2 Minuten
    assert pp.bedarf_minuten(g, {}) == {}                      # ohne Durchfluss keine Dauer
    assert pp.bedarf_minuten(gut(), {"z2": 10.0}) == {}        # ohne Pflanzen auch nicht
