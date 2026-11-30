"""Modul 0 D7 Belegung (Vorbereitung): Rechenlogik und Zuordnung der Melder zu Plan-Räumen."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types

import test_grundriss_ent as GE

ROOT = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "fenster_heizung"


def _logic():
    spec = importlib.util.spec_from_file_location("belegung_logic", ROOT / "belegung_logic.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


BL = _logic()
H = 3600.0


def test_intervalle_aus_wechseln():
    ch = [(-100, "off"), (1 * H, "on"), (2 * H, "off"), (5 * H, "on")]
    assert BL.intervals(ch, 0, 6 * H) == [(1 * H, 2 * H), (5 * H, 6 * H)]
    # schon an, bevor der Zeitraum beginnt
    assert BL.intervals([(-50, "on"), (H, "off")], 0, 2 * H) == [(0, H)]


def test_vereinigung_mehrerer_melder():
    u = BL.union([[(0, 2 * H)], [(H, 3 * H)], [(5 * H, 6 * H)]])
    assert u == [(0, 3 * H), (5 * H, 6 * H)]


def test_profil_und_kennzahlen():
    day = 86400.0
    # zwei Tage, jeden Tag 8–9 Uhr belegt
    iv = [(8 * H, 9 * H), (day + 8 * H, day + 9 * H)]
    s = BL.summarize(iv, 0, 2 * day)
    assert s["profile"][8] == 60.0 and sum(s["profile"]) == 60.0
    assert s["peak"] == [8]
    assert s["hours_per_day"] == 1.0 and s["sessions_per_day"] == 1.0
    assert round(s["share"], 3) == round(1 / 24, 3)


def test_zeitzone_verschiebt_stunden():
    s = BL.summarize([(8 * H, 9 * H)], 0, 86400.0, tz_offset=3600.0)
    assert s["peak"] == [9]


def test_melder_je_raum_ueber_bereich():
    spec = importlib.util.spec_from_file_location("fhx.gr_belegung", ROOT / "gr_belegung.py")
    for name in ("homeassistant.util", "homeassistant.util.dt"):
        sys.modules.setdefault(name, types.ModuleType(name))
    sys.modules["homeassistant.util"].dt = sys.modules["homeassistant.util.dt"]
    sys.modules["fhx.gr_ent"] = GE.G
    sys.modules["fhx.belegung_logic"] = BL
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    plan = {"items": [{"id": "r1", "t": "r", "n": "Büro", "fl": "eg"}, {"id": "r2", "t": "r", "n": "Flur", "fl": "eg"}, {"id": "x", "t": "r", "n": "", "fl": "eg"}]}
    areas = {"buero": "Büro", "flur": "Flur"}
    ent_area = {"binary_sensor.pir_buero": "buero", "binary_sensor.fenster": "buero", "binary_sensor.strom_waerme_x": "buero"}
    dcs = {"binary_sensor.pir_buero": "motion", "binary_sensor.fenster": "window", "binary_sensor.strom_waerme_x": "motion"}
    out = m.occ_entities(plan, {}, areas, ent_area, dcs)
    assert out == {"r1": ["binary_sensor.pir_buero"], "r2": []}


def test_zeitreise_reihen():
    H = 3600.0
    ch = [(-3600.0, "off"), (2 * H, "on"), (4 * H, "off")]
    b = BL.sample_bool(ch, 0.0, H, 6)
    assert b == [0, 0, 1, 1, 0, 0]
    t = BL.sample_num([(-10.0, "20.0"), (3 * H, "21.5"), (4 * H, "unavailable")], 0.0, H, 5)
    assert t == [20.0, 20.0, 20.0, 21.5, None]
    assert BL.combine([[20.0, 22.0], [22.0, None]], "mean") == [21.0, 22.0]
    assert BL.combine([[1, 0], [1, 1]], "sum") == [2.0, 1.0]
    assert BL.combine([[0, 1], [0, 0]], "max") == [0.0, 1.0]
    assert BL.combine([]) == []
    # vor dem ersten bekannten Zustand: unbekannt
    assert BL.sample_bool([(2 * H, "on")], 0.0, H, 3) == [None, None, 1]


def test_addons_nur_mit_max():
    """api.py lässt sich ohne Home Assistant nicht laden: Quelltext prüfen – beide Abfragen fragen vorher nach Sponsor Max."""
    src = (ROOT / "api.py").read_text(encoding="utf-8")
    for name in ("ws_gr_belegung", "ws_gr_zeitreise"):
        body = src.split(f"async def {name}(", 1)[1].split("\n\n\n", 1)[0]
        assert "_gr_max(hass)" in body and '"no_max"' in body and body.index("_gr_max") < body.index("gr_belegung.collect")


def test_modul0_erweiterungen_sind_max_addons():
    """WLAN, Leitungen, Pakete und Fahrzeuge sind Addons (nur Sponsor Max); die Oberfläche fragt das Addon ab."""
    import json
    import pathlib
    import re
    root = pathlib.Path(__file__).resolve().parent.parent
    cc = root / "custom_components" / "fenster_heizung"
    mgr = (cc / "addon_manager.py").read_text(encoding="utf-8")
    ids = re.search(r"GR_EXT = \(([^)]*)\)", mgr).group(1)
    ids = [x.strip().strip('"') for x in ids.split(",") if x.strip()]
    assert sorted(ids) == ["gr_fahrzeuge", "gr_leitungen", "gr_pakete", "gr_wlan"]
    for i in ids:
        m = json.loads((cc / "addons" / i / "addon.json").read_text(encoding="utf-8"))
        assert m["id"] == i and m["max"] is True and m["ext"] == "gr" and m["sponsor"] is False
        assert "class Addon(SWAddon)" in (cc / "addons" / i / "__init__.py").read_text(encoding="utf-8")
    assert "is_max()" in mgr and "Mit Sponsor Max freischalten" in mgr
    parts = root / "frontend-src" / "parts"
    for f, i in (("12m9p-grundriss-wlan.js", "gr_wlan"), ("12m9q-grundriss-leitungen.js", "gr_leitungen"), ("12m9o-grundriss-pakete.js", "gr_pakete"), ("12m9d-grundriss-katalog.js", "gr_fahrzeuge")):
        assert f'_grAdd("{i}")' in (parts / f).read_text(encoding="utf-8")


def test_etage_blatt_in_seiten_und_grosse_wandansicht():
    import pathlib
    parts = pathlib.Path(__file__).resolve().parent.parent / "frontend-src" / "parts"
    dock = (parts / "12m9f-grundriss-dock.js").read_text(encoding="utf-8")
    assert '["haus", "Haus"]' in dock and '["leit", "Leitungen"]' in dock   # sonst schrumpft das Blatt auf 62 %
    ln = (parts / "12m9q-grundriss-leitungen.js").read_text(encoding="utf-8")
    assert "_grWvOverlay" in ln and 'class="grwvo"' in ln and "grxlnwvx" in ln


def test_e2c_rest_varianten_moebelliste_eigene():
    import pathlib
    parts = pathlib.Path(__file__).resolve().parent.parent / "frontend-src" / "parts"
    t = (parts / "12m9v-grundriss-einrichten.js").read_text(encoding="utf-8")
    for k in ("_grVarRow", "_grMoebel", "_grPakSugBox", "_grCiAdd", "grxvar", "grxmblcsv", "pack_import"):
        assert k in t
    assert '_grAdd("gr_pakete")' in t and "_grNeoRot0" in (parts / "12m9e-grundriss-baukasten-optik.js").read_text(encoding="utf-8")


def test_fluchtweg_ueber_etagen():
    import pathlib
    s = pathlib.Path(__file__).resolve().parents[1].joinpath("frontend-src/parts/12k3-sicherheit-alarm.js").read_text(encoding="utf-8")
    assert "_sfEscDown(" in s and "_sfEscDownTxt(" in s and "insgesamt ca." in s


def test_wandansicht_zeichnen_und_lounge_addons():
    import pathlib
    R = pathlib.Path(__file__).resolve().parents[1] / "frontend-src/parts"
    ln = (R / "12m9q-grundriss-leitungen.js").read_text(encoding="utf-8")
    assert "_grWvTap(" in ln and "grwvhit" in ln and "this._grWvP" in ln
    lg = (R / "12f-lounge.js").read_text(encoding="utf-8")
    assert '_stA = "ad"' in lg and "this._spnS().active ? \"\"" in lg


def test_leitungen_eigener_reiter():
    import pathlib
    s = pathlib.Path(__file__).resolve().parents[1].joinpath("frontend-src/parts/12m9f-grundriss-dock.js").read_text(encoding="utf-8")
    assert 'sffld[ "]' in s and '["leit", "Leitungen"]' in s   # Box „sffld grlnb“ landet im Reiter Leitungen, nicht in „Haus“
