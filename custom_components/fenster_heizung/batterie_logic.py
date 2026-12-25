"""Modul 13 Batteriespeicher: reine Logik (ohne Home Assistant, damit testbar).

Fünf Betriebsarten gelten für jeden Speicher. Der Treiber (heute: Zendure Manager) übersetzt sie in Befehle. Die schnelle Regelung
auf den Zähler macht immer der Speicher selbst, Modul 13 wählt nur die Betriebsart.
"""
from __future__ import annotations

from typing import Any

MODI = ("auto", "pv", "haus", "halten", "netz")
NAMEN = {"auto": "Automatik", "pv": "PV laden", "haus": "Haus aus Batterie", "halten": "Halten", "netz": "Netzladen"}
GRUND = ("auto", "pv", "haus", "halten")   # dauerhaft wählbar; Netzladen läuft nur bis zum Ziel
NETZ_MAX_H = 8                             # spätestens dann ist Schluss, auch wenn der Ladestand nicht ankommt
VERBUNDEN = (10, 11, 12)
P1_ALT_S = 300


def _i(v: Any, lo: int, hi: int, d: int) -> int:
    try:
        return int(min(hi, max(lo, float(v))))
    except (TypeError, ValueError, OverflowError):
        return d


def sauber(raw: Any) -> dict[str, Any]:
    """Einstellungen prüfen. Ohne ausdrückliches Einschalten steuert das Modul nichts."""
    r = raw if isinstance(raw, dict) else {}
    return {
        "steuern": r.get("steuern") is True,
        "modus": r.get("modus") if r.get("modus") in GRUND else "auto",
        "auto_sperre": r.get("auto_sperre") is not False,
        "netz_w": _i(r.get("netz_w"), 100, 1200, 800),
        "netz_ziel": _i(r.get("netz_ziel"), 20, 100, 80),
    }


def befehl(modus: str, optionen: list[str], watt: int = 0) -> tuple[str, int | None] | None:
    """Betriebsart → (Option des Zendure Managers, manuelle Leistung in W oder None). None = kann diese Version nicht.
    Vorzeichen der manuellen Leistung im Manager: plus = entladen, minus = laden."""
    wahl = {"auto": ("smart",), "pv": ("store_solar", "smart_charging"), "haus": ("smart_discharging",), "halten": ("manual",), "netz": ("manual",)}.get(modus, ())
    op = next((o for o in wahl if o in optionen), None)
    if op is None:
        return None
    return op, (-abs(int(watt)) if modus == "netz" else 0) if op == "manual" else None


def moeglich(optionen: list[str]) -> list[str]:
    return [m for m in MODI if befehl(m, optionen, 100) is not None]


def erkennen(option: str | None, watt: float | None) -> str:
    """Was der Manager gerade tut, als Betriebsart (leer = aus oder eine Leistung, die wir nicht kennen)."""
    if option == "manual":
        return "halten" if not watt else "netz" if watt < 0 else ""
    return {"smart": "auto", "store_solar": "pv", "smart_charging": "pv", "smart_discharging": "haus"}.get(option or "", "")


def passt(ist_option: str | None, ist_watt: float | None, soll: tuple[str, int | None]) -> bool:
    return ist_option == soll[0] and (soll[1] is None or (ist_watt is not None and abs(ist_watt - soll[1]) < 1))


def entscheiden(cfg: dict[str, Any], netz: dict[str, Any] | None, jetzt: float, soc: float | None, auto_laedt: bool, sperre_aus: bool = False) -> tuple[str, str]:
    """(Betriebsart, Grund). Grund: wahl | auto_laedt | netz. Ein laufendes Netzladen pausiert, solange das Auto lädt."""
    ziel = "netz" if netz else cfg["modus"]
    if auto_laedt and cfg["auto_sperre"] and not sperre_aus and ziel in ("auto", "haus", "netz"):
        return "halten", "auto_laedt"
    return ziel, "netz" if netz else "wahl"


def netz_ende(netz: dict[str, Any] | None, jetzt: float, soc: float | None, p1_alt: float | None = 0) -> str:
    """Warum das Netzladen jetzt endet (leer = läuft weiter)."""
    if not netz:
        return ""
    if soc is None:
        return "Der Ladestand fehlt"
    if soc >= netz["ziel"]:
        return f"{netz['ziel']} % sind erreicht"
    if jetzt >= netz["bis"]:
        return f"Nach {NETZ_MAX_H} Stunden ist Schluss"
    if (p1_alt or 0) > P1_ALT_S:   # der Manager schaltet nur, wenn der Zähler sich meldet
        return "Der Zähler meldet sich nicht mehr"
    return ""


def vorzeichen_falsch(p1_w: float | None, bezug_w: float | None) -> bool:
    """Zählt der P1-Sensor andersherum als die Netzleistung aus den Haus-Werten? Nur bei klaren Werten."""
    return p1_w is not None and bezug_w is not None and min(abs(p1_w), abs(bezug_w)) >= 200 and p1_w * bezug_w < 0


def pruefen(d: dict[str, Any]) -> list[dict[str, str]]:
    """Einrichtungs-Prüfung: [{"id", "art": gut|warnung|fehler, "t", "u"}]. Bei „fehler“ wird nichts geschaltet."""
    out: list[dict[str, str]] = []

    def z(i: str, art: str, t: str, u: str) -> None:
        out.append({"id": i, "art": art, "t": t, "u": u})

    if not d.get("manager"):
        z("manager", "fehler", "Zendure Manager", "Nicht gefunden. Installiere die Zendure-Integration über HACS und melde den Speicher dort an.")
        return out
    if d.get("op") in (None, "unavailable", "unknown"):
        z("manager", "fehler", "Zendure Manager", "Meldet sich gerade nicht.")
    else:
        z("manager", "gut", "Zendure Manager", "Gefunden")
    p = d.get("p1") or {}
    if not p.get("ent"):
        z("p1", "fehler", "Zähler im Zendure Manager", "In den Optionen der Zendure-Integration ist kein P1-Sensor eingetragen.")
    elif not p.get("da"):
        z("p1", "fehler", "Zähler im Zendure Manager", f"{p['ent']} gibt es nicht. Trage in den Optionen der Zendure-Integration deinen Netz-Sensor ein.")
    elif p.get("w") is None:
        z("p1", "fehler", "Zähler im Zendure Manager", f"{p.get('name') or p['ent']} liefert gerade keine Zahl.")
    elif d.get("verdreht"):
        z("p1", "fehler", "Zähler im Zendure Manager", "Das Vorzeichen ist verdreht. Bezug muss plus sein, Einspeisung minus.")
    elif (p.get("alt") or 0) > P1_ALT_S:
        z("p1", "warnung", "Zähler im Zendure Manager", f"Letzter Wert vor {round(p['alt'] / 60)} Minuten. Ohne neue Werte regelt der Speicher nicht.")
    else:
        w = round(p["w"])
        z("p1", "gut", "Zähler im Zendure Manager", f"{p.get('name') or p['ent']}: {'Bezug' if w >= 0 else 'Einspeisung'} {abs(w)} W")
    G = d.get("geraete") or []
    if not G:
        z("geraet", "fehler", "Speicher", "Der Zendure Manager kennt noch kein Gerät.")
    for g in G:
        n, s = g["name"], g.get("status")
        if g.get("sicherung") == "unused":
            z("sicherung", "fehler", f"{n}: Sicherungsgruppe", "Steht auf „Nicht verwendet“. Ohne Gruppe lässt der Manager das Gerät aus.")
        elif s == 2:
            z("hems", "fehler", f"{n}: HEMS", "In der Zendure-App regelt noch HEMS. Schalte es dort aus, sonst arbeiten zwei gegeneinander.")
        elif s == 1:
            z("geraet", "warnung", n, "Kalibriert sich gerade und folgt so lange nicht.")
        elif s in VERBUNDEN:
            z("geraet", "gut", n, "Verbunden")
        else:
            z("geraet", "fehler", n, "Nicht verbunden")
    if d.get("soc") is None:
        z("soc", "warnung", "Ladestand", "Fehlt. Netzladen geht erst mit Ladestand.")
    return out


def bereit(P: list[dict[str, str]]) -> bool:
    return not any(x["art"] == "fehler" for x in P)
