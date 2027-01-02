"""Testdaten für Modul 1 (2027.1.1n6): Raumeinstellungen, Wärme je Raum, Heizplan-Sätze und Raumbilder.

Geprüft wird mit der echten Logik: Die Sätze kommen aus kern/saetze_logic.py, gespeicherte Räume gehen durch options.clean_options. So fällt ein Feld auf, das die Oberfläche schickt und das Backend nicht kennt.
"""
from __future__ import annotations

import copy
import importlib
import json
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[2]
PKG = ROOT / "custom_components" / "fenster_heizung"


def _lade(name: str, pfad: pathlib.Path) -> None:
    pk = types.ModuleType(name)
    pk.__path__ = [str(pfad)]
    sys.modules[name] = pk


_lade("fhda", PKG)      # ohne __init__.py, das braucht Home Assistant
_lade("fhdakern", PKG / "kern")
OPT = importlib.import_module("fhda.options")
# praesenz.py braucht nur zum Laden Home Assistant; geprüft wird hier allein clean_presence. Andere Tests legen eigene Attrappen ab, die bleiben unberührt.
_ha = {n: sys.modules.pop(n) for n in list(sys.modules) if n == "homeassistant" or n.startswith("homeassistant.")}
for _n, _k in (("homeassistant", ""), ("homeassistant.core", "callback"), ("homeassistant.helpers", ""), ("homeassistant.helpers.event", "async_track_state_change_event"), ("homeassistant.util", "dt")):
    sys.modules[_n] = types.ModuleType(_n)
    if _k:
        setattr(sys.modules[_n], _k, lambda f=None, *_a, **_kw: f)
importlib.import_module("fhda.praesenz")
for _n in [n for n in sys.modules if n == "homeassistant" or n.startswith("homeassistant.")]:
    sys.modules.pop(_n)
sys.modules.update(_ha)
SATZ = importlib.import_module("fhdakern.saetze_logic")
FHSTAND = json.loads((ROOT / "tests" / "ui" / "saetze_stand.json").read_text(encoding="utf-8"))["fh"]
RAEUME = [("wz", "Wohnzimmer"), ("bad", "Bad"), ("sz", "Schlafzimmer"), ("ku", "Küche")]


def optionen() -> dict:
    """Bad weicht ab (absenken statt aus), Schlafzimmer pausiert später, Küche ohne eigenen Fühler."""
    out = {}
    for k, _n in RAEUME:
        out["e_" + k] = OPT.clean_options({
            "window_sensors": [f"binary_sensor.fenster_{k}"], "thermostats": [f"climate.{k}"], "open_delay": 300, "close_delay": 30, "action": "setback" if k == "bad" else "off", "setback_temp": 16,
            "notify_service": ["notify.mobile_app_alex"], "notify_after": 20, "fuel": "erdgas", "heat_load_w_m2": 60, "design_temp": -12, "room_area": {"wz": 32, "bad": 8, "sz": 16, "ku": 0}[k],
            **({"room_temp_sensor": f"sensor.temp_{k}"} if k != "ku" else {}), **({"open_delay": 900, "rt_dew": "off"} if k == "sz" else {})})
    return out


KEYS = ("open_delay", "close_delay", "action", "setback_temp", "outdoor_max_temp", "block_from", "block_to", "notify_service", "notify_after", "notify_title", "notify_message", "air_every", "air_hint",
        "fuel", "energy_per_unit", "cop", "heat_load_w_m2", "design_temp", "pr_mode", "pr_on_delay", "pr_off_delay", "pr_idle", "pr_idle_after", "pr_in_away", "pr_turn_on")


def haus_werte() -> dict:
    return {k: optionen()["e_wz"][k] for k in KEYS}


def regeln(alt: dict, teil: dict, opt: dict) -> list:
    """Wie raumregeln.Raumregeln.async_setzen: Räume mit dem alten Haus-Wert ziehen mit."""
    neu = {k: v for k, v in OPT.clean_options({"window_sensors": ["binary_sensor.x"], "thermostats": ["climate.x"], **alt, **teil}).items() if k in KEYS}
    return [neu, {r: {**o, **{k: neu[k] for k in KEYS if neu[k] != alt[k] and o[k] == alt[k]}} for r, o in opt.items()}]


def _satz_stand() -> dict:
    w = list(FHSTAND.values())
    e = copy.deepcopy(w[0]["plan"])
    aus = {**copy.deepcopy(e), "enabled": False, "entries": []}
    return {**{f"r:e_{k}": {"action": "off", "delay": 300.0, "name": n, "plan": copy.deepcopy(e if k in ("wz", "bad") else aus)} for k, n in RAEUME}, "weg": 16.0}


JS = """([opt, waerme, admin, haus]) => {
  const O = window.__opt = opt; window.__fhw = []; window.__fehlOpt = ''; const H = window.__haus = haus;
  const st = { ...window.__states }, f = (id, v, a) => { st[id] = { entity_id: id, state: String(v), attributes: a || {}, last_changed: '2026-12-19T08:40:00Z', last_updated: '2026-12-19T08:40:00Z' }; };
  [['wz', 21.4, 46], ['bad', 18.2, 64], ['sz', 17.9, 52]].forEach(([k, t, h]) => { f('sensor.temp_' + k, t, { device_class: 'temperature', unit_of_measurement: '°C', friendly_name: 'Fühler ' + k }); f('sensor.feuchte_' + k, h, { device_class: 'humidity', unit_of_measurement: '%', friendly_name: 'Feuchte ' + k }); });
  f('person.alex', 'home', { friendly_name: 'Alex' }); f('person.kim', 'not_home', { friendly_name: 'Kim' }); f('calendar.haus', 'off', { friendly_name: 'Ferienhaus' }); f('climate.neu', 'heat', { friendly_name: 'Thermostat neu', temperature: 20, current_temperature: 20 }); f('binary_sensor.praesenz_bad', 'off', { device_class: 'occupancy', friendly_name: 'Präsenz Bad' });
  ['wz', 'bad', 'sz'].forEach((k) => { const m = st['sensor.modus_' + k]; if (m) m.attributes = { ...m.attributes, luftfeuchte_sensor: 'sensor.feuchte_' + k, raumtemperatur_sensor: 'sensor.temp_' + k }; });
  window.__states = st; const mk0 = window.__mkHass, E = el._hass.entities, D = el._hass.devices, vor = el._hass.callWS;
  const ws = async (m) => { const t = m.type.replace('fenster_heizung/', ''), S = () => window.__fhw.push(JSON.parse(JSON.stringify(m)));
    if (t === 'get_options') { if (window.__fehlOpt === 'lesen') throw { message: 'Nicht erreichbar' }; return { options: JSON.parse(JSON.stringify(O[m.entry_id])) }; }
    if (t === 'set_options') { S(); if (window.__fehlOpt === m.entry_id) throw { message: 'Speichern abgelehnt' }; O[m.entry_id] = JSON.parse(await window.__clean(JSON.stringify([m.options, O[m.entry_id], !!m.zurueck]))); return { ok: true }; }
    if (t === 'raumregeln_get') return { werte: JSON.parse(JSON.stringify(H)) };
    if (t === 'raumregeln_set') { S(); const neu = JSON.parse(await window.__regeln(JSON.stringify([H, m.werte, O]))); Object.assign(H, neu[0]); Object.entries(neu[1]).forEach(([k, v]) => { O[k] = v; }); return { werte: H }; }
    if (t === 'set_general') { S(); return { general: m.general }; }
    if (t === 'set_presence') { S(); return { ...el._pres(), ...m.presence }; }
    if (t === 'saetze_get' && m.modul === 'fh') return JSON.parse(await window.__fhsatz(JSON.stringify(m.werte || {})));
    if (t === 'saetze_set') { S(); return { id: 7 }; }
    if (t === 'saetze_zurueck') { S(); return { text: 'ok' }; }
    if (t === 'waerme_get') return { raeume: waerme };
    return vor(m); };
  window.__mkHass = (s) => { const h = mk0(s); return { ...h, entities: { ...h.entities, ...E }, devices: { ...h.devices, ...D }, callWS: ws, services: { ...h.services, notify: { mobile_app_alex: {}, mobile_app_kim: {}, send_message: {} } }, user: { ...h.user, is_admin: admin } }; };
  el.hass = window.__mkHass(st); el._fhW = null; el._fhE = null; el._n2Sa = null; el._render();
}"""


def kern(k: str) -> dict:
    """Vergleich alte und neue Zielberechnung, wie ihn waermekern.RaumWaerme.info liefert."""
    kette = {"plan": 18, "schritte": [{"k": "profil", "name": "Haus-Profil", "wert": -1}, {"k": "wetter", "name": "Wetter", "wert": 0.5}], "summe": -0.5, "gedeckelt": False, "delta": -0.5, "ziel": 17.5}
    return {"kette": kette if k == "e_wz" else {"plan": 18, "schritte": [], "summe": 0, "gedeckelt": False, "delta": 0, "ziel": 18}, "vergleich": {"alt": 17 if k == "e_wz" else 18, "neu": 17.5 if k == "e_wz" else 18, "aktiv": "alt"},
            "vorlauf": {"alt": 75, "neu": 110} if k == "e_bad" else {"alt": None, "neu": None}, "auskuehl": 42.0, "messungen": 9, "puenktlich": ["2026-12-19", 12] if k == "e_bad" else None, "ohne_wirkung": False}


def waerme() -> dict:
    temp = [6.1, 5.0, 3.8, 2.2, 0.5, -1.4, -2.8, -1.0, 1.6, 3.9, 4.4, 5.2, 6.0]
    f = {"e_wz": 0.55, "e_bad": 0.2, "e_sz": 0.18, "e_ku": 0.25}
    return {k: {"heute": round(3.1 * v, 2), "gestern_bis": round(3.6 * v, 2), "kern": kern(k), "tage": [[f"2026-12-{6 + i:02d}", None if i < 3 else round((20 - t) * v * 0.42, 2), t] for i, t in enumerate(temp)]} for k, v in f.items()}


def _gespeichert(neu: dict, alt: dict, zurueck: bool) -> dict:
    """Wie api.ws_set_options: Was im Raum schon leer war, darf leer bleiben."""
    return OPT.clean_options(neu, OPT.ohne_geraet(neu if zurueck else alt))


def einrichten(pg, admin: bool = True) -> None:
    """Nach dem MOCK aus test_next2_fenster.py bzw. musterhaus.einrichten() aufrufen."""
    stand = _satz_stand()
    if not getattr(pg, "_fh_da", False):
        pg.expose_function("__clean", lambda a: json.dumps(_gespeichert(*json.loads(a))))
        pg.expose_function("__fhsatz", lambda w: json.dumps(SATZ.sicht("fh", SATZ.fh_lesen(copy.deepcopy(stand)), json.loads(w))))
        pg.expose_function("__regeln", lambda a: json.dumps(regeln(*json.loads(a))))
        pg.route("http://sw.test/fenster_heizung_static/img/**", _bild)
        pg._fh_da = True
    pg.evaluate("() => { delete el._airData; }")   # Attrappe aus test_next2_konzept: hier zählt die echte Rechnung
    pg.evaluate(JS, [optionen(), waerme(), admin, haus_werte()])
    pg.wait_for_timeout(300)


def _bild(route) -> None:
    f = PKG / "frontend" / "img" / route.request.url.split("/img/", 1)[1].split("?")[0]
    route.fulfill(content_type="image/webp" if f.suffix == ".webp" else "image/png", body=f.read_bytes()) if f.exists() else route.fulfill(status=404, body="")
