"""Überschuss-Koordinator, Probelauf (Neuaufbau P1, Schritt 6) – reine Rechnung, ohne Home Assistant.

Heute rechnet jeder Verbraucher (Elektroheizer, Warmwasser-Heizstab, Luftentfeuchter, Wallbox) für sich mit dem Netz-Sensor.
Keiner weiß vom anderen. Der Koordinator rechnet nur nach, wie der Überschuss nach einer gemeinsamen Rangfolge verteilt würde,
und vergleicht das mit dem, was gerade läuft. Er schaltet nichts.

Verbraucher: {"id", "modul", "name", "watt", "laeuft", "prio"} – prio kleiner = wichtiger, watt = Leistung bei Betrieb.
"""
from __future__ import annotations

from typing import Any

# Vorschlag für die Rangfolge zwischen den Modulen (kleiner = zuerst). Elektroheizer haben zusätzlich ihre eigene Raum-Priorität.
MODUL_PRIO = {"ww": 20, "heizer": 30, "wallbox": 40, "entfeuchter": 50}


def verfuegbar(export_w: float | None, verbraucher: list[dict[str, Any]]) -> float | None:
    """Überschuss, der allen zusammen zur Verfügung steht: Einspeisung plus das, was die laufenden Verbraucher gerade selbst ziehen."""
    if export_w is None:
        return None
    return max(0.0, float(export_w) + sum(float(v["watt"]) for v in verbraucher if v.get("laeuft")))


def rang(v: dict[str, Any]) -> tuple[int, int, str]:
    return (MODUL_PRIO.get(v.get("modul", ""), 99), int(v.get("prio") or 5), str(v.get("id")))


def plan(export_w: float | None, verbraucher: list[dict[str, Any]]) -> dict[str, Any]:
    """Gedachte Verteilung. Jeder Verbraucher bekommt in Rangfolge seine volle Leistung, wenn sie noch in den Rest passt."""
    frei = verfuegbar(export_w, verbraucher)
    if frei is None:
        return {"frei": None, "rest": None, "zeilen": [], "konflikte": []}
    rest = frei
    zeilen = []
    for v in sorted(verbraucher, key=rang):
        w = float(v["watt"])
        bekommt = w > 0 and w <= rest
        if bekommt:
            rest -= w
        zeilen.append({"id": v["id"], "modul": v.get("modul", ""), "name": v.get("name", ""), "watt": w,
                       "laeuft": bool(v.get("laeuft")), "soll": bekommt})
    return {"frei": round(frei), "rest": round(rest), "zeilen": zeilen, "konflikte": konflikte(zeilen)}


def konflikte(zeilen: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Wo der Probelauf etwas anderes sagt als die Wirklichkeit."""
    out = []
    for z in zeilen:
        if z["laeuft"] and not z["soll"]:
            out.append({"id": z["id"], "art": "zuviel", "text": f"{z['name']} läuft ({z['watt']:.0f} W), bekäme aber keinen Überschuss mehr"})
        elif not z["laeuft"] and z["soll"]:
            out.append({"id": z["id"], "art": "frei", "text": f"{z['name']} läuft nicht, der Überschuss würde reichen ({z['watt']:.0f} W)"})
    return out
