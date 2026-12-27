"""Hausfluss (Modul 19): Feld „ha“ (Haus-Akte-Gerät) der Kachel wird geprüft."""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
_SPUR = ("homeassistant", "homeassistant.core", "homeassistant.helpers", "homeassistant.helpers.dispatcher", "homeassistant.helpers.event", "fhhf", "fhhf.backup", "fhhf.const", "fhhf.verlauf")


def _lade():
    alt = {n: sys.modules.get(n) for n in _SPUR}
    try:
        for n in _SPUR:
            sys.modules[n] = types.ModuleType(n)
        sys.modules["homeassistant.core"].HomeAssistant = object
        sys.modules["homeassistant.helpers.dispatcher"].async_dispatcher_send = lambda *a, **k: None
        sys.modules["homeassistant.helpers.event"].async_track_time_interval = lambda *a, **k: (lambda: None)
        sys.modules["fhhf"].__path__ = [str(ROOT)]
        sys.modules["fhhf.backup"].SafeStore = object
        sys.modules["fhhf.verlauf"].merke = lambda *a, **k: None
        sys.modules["fhhf.const"].DOMAIN = "fenster_heizung"
        spec = importlib.util.spec_from_file_location("fhhf.hausfluss", ROOT / "hausfluss.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    finally:
        for n, v in alt.items():
            if v is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = v


H = _lade()


def test_ha_nur_bekannte_arten():
    for art in ("solar", "speicher", "waermepumpe", "wallbox", "sonstiges"):
        assert H.clean_node({"name": "X", "ha": art})["ha"] == art
    for schlecht in ("rauchmelder", "Solar", "", None, 5, "<script>"):
        assert H.clean_node({"name": "X", "ha": schlecht})["ha"] == ""
    assert H.clean_node({"name": "X"})["ha"] == ""


def test_ha_nicht_am_haus_in_der_mitte():
    assert "ha" not in H.clean_node({"name": "Haus", "ha": "solar"}, hub=True)


def test_xy_freie_lage_wird_bereinigt():
    assert H.clean_node({"name": "X", "xy": [0.25, 0.5]})["xy"] == [0.25, 0.5]
    assert H.clean_node({"name": "X", "xy": [-3, 9]})["xy"] == [0.0, 1.0]
    for schlecht in (None, "a", [1], [1, 2, 3], ["a", "b"], {}):
        assert H.clean_node({"name": "X", "xy": schlecht})["xy"] == []
    assert "xy" not in H.clean_node({"name": "Haus", "xy": [0.5, 0.5]}, hub=True)


def test_akku_modus_wird_bereinigt():
    n = H.clean_node({"name": "Akku", "mode": "select.hyper_modus", "mode_map": {"Eco": "halten", "Laden": "netz", "x": "quatsch", 5: "pv"}})
    assert n["mode"] == "select.hyper_modus" and n["mode_map"] == {"Eco": "halten", "Laden": "netz"}
    n = H.clean_node({"name": "Akku", "mode": "kein entity", "mode_map": {"Eco": "halten"}})
    assert n["mode"] == "" and n["mode_map"] == {}
    assert H.clean_node({"name": "Akku", "mode": "select.m", "mode_goal": "number.ziel_soc"})["mode_goal"] == "number.ziel_soc"
    assert H.clean_node({"name": "Akku", "mode": "select.m", "mode_goal": "kaputt"})["mode_goal"] == ""
    assert H.clean_node({"name": "Akku", "mode_goal": "number.ziel_soc"})["mode_goal"] == "number.ziel_soc"
    assert H.clean_node({"name": "Akku", "soc": "sensor.hyper_2000_electric_level"})["soc"] == "sensor.hyper_2000_electric_level"
    assert H.clean_node({"name": "Akku", "soc": "kaputt"})["soc"] == ""
    assert H.clean_node({"name": "Akku", "cap": "9,5"})["cap"] == 0.0
    assert H.clean_node({"name": "Akku", "cap": 9.46})["cap"] == 9.5
    assert H.clean_node({"name": "Akku", "cap": 9999})["cap"] == 500.0
    # Quelle: Vorgabe automatisch, mit Modus-Entität "entity"; Einzelwerte werden bereinigt
    assert H.clean_node({"name": "Akku"})["mode_src"] == "auto"
    assert H.clean_node({"name": "Akku", "mode": "select.m"})["mode_src"] == "entity"
    assert H.clean_node({"name": "Akku", "mode_src": "quatsch"})["mode_src"] == "auto"
    e = H.clean_node({"name": "Akku", "mode_src": "einzel", "mode_e": {"pv": "sensor.pv_in", "netz": "switch.ac", "haus": "select.nein", "x": "sensor.y"}, "mode_th": 99999})
    assert e["mode_e"] == {"pv": "sensor.pv_in", "netz": "switch.ac"} and e["mode_th"] == 5000
    assert H.clean_node({"name": "Akku", "mode_th": "x"})["mode_th"] == 15


def test_cfg_fx_und_cvd_werden_bereinigt():
    c = H.clean_cfg({})
    assert c["fx"] == "punkte" and c["cvd"] is False
    c = H.clean_cfg({"fx": "teilchen", "cvd": 1})
    assert c["fx"] == "teilchen" and c["cvd"] is True
    assert H.clean_cfg({"fx": "quatsch"})["fx"] == "punkte"
    assert H.clean_cfg({})["view"] == "brett" and H.clean_cfg({"view": "neu"})["view"] == "neu" and H.clean_cfg({"view": "x"})["view"] == "brett"
    assert H.clean_cfg({})["sankey"] is False and H.clean_cfg({"sankey": True})["sankey"] is True
