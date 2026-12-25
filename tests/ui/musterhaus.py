"""Musterhaus für Tests (next2 N6.4a): ein Haus mit Räumen, Solar, Akku, Wallbox, Geräten, Wetter, Warmwasser, Meldern …

Zusammengesetzt aus den Testdaten der einzelnen next2-Tests (je MOCK in tests/test_next2_<modul>.py), damit es mit ihnen
mitwächst. Die Räume (Modul 1) brauchen Entitäten und Geräte in hass – die übrigen Testdaten bauen hass neu auf. Deshalb
hält einrichten() entities und devices fest und gibt sie jedem neuen hass mit.
"""
from __future__ import annotations

import importlib
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

# (Testdatei, Argument für MOCK) – Reihenfolge: Räume zuerst, danach alles, was hass neu aufbaut
TEILE = [("test_next2_fenster", None), ("test_next2_energie", "day"), ("test_next2_batterie", None), ("test_next2_eauto", None),
         ("test_next2_geraete", "day"), ("test_next2_hausfluss", "now"), ("test_next2_warmwasser", None), ("test_next2_wetter", None),
         ("test_next2_sicherheit", None), ("test_next2_solar", None), ("test_next2_tarif", None), ("test_next2_wartung", None),
         ("test_next2_garten", None), ("test_next2_konzept", None), ("test_next2_rollaeden", "@ARG"), ("test_next2_musik", None), ("test_next2_raeume", "@ARG"), ("test_next2_hausplan", "@ARG"), ("test_next2_ergebnisse", "@ARG"),
         ("test_next2_koennen", "@ARG")]

FESTHALTEN = """() => { window.__E = el._hass.entities || {}; window.__D = el._hass.devices || {}; const mk = window.__mkHass0 || window.__mkHass;
  window.__mkHass0 = mk; window.__mkHass = (s) => { const h = mk(s); h.entities = Object.assign({}, window.__E, h.entities); h.devices = Object.assign({}, window.__D, h.devices); return h; };
  el.hass = window.__mkHass(window.__states); }"""


def einrichten(pg) -> list[str]:
    """Alle Testdaten nacheinander einspielen. Rückgabe: Teile, die sich nicht einspielen ließen (mit Grund)."""
    fehl = []
    for i, (name, arg) in enumerate(TEILE):
        try:
            mod = importlib.import_module(name)
            mock, arg = mod.MOCK, (mod.ARG if arg == "@ARG" else arg)
            pg.evaluate(mock, arg) if arg is not None else pg.evaluate(mock)
        except Exception as e:  # noqa: BLE001
            fehl.append(f"{name}: {str(e)[:120]}")
        if i == 0:
            pg.evaluate(FESTHALTEN)
    # Manche Testdaten ersetzen die Raumliste durch Attrappen (Heute, Konzept) – im Musterhaus gelten die echten Räume
    pg.evaluate("() => { delete el._collect; el._mdActiveSet('st'); el._render(); }")
    pg.wait_for_timeout(300)
    return fehl
