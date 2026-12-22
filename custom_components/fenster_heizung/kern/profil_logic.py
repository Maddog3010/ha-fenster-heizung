"""next2 N8 – Haus-Profile (reine Logik): Ein Profil legt sich über die Einstellungen und ändert sie nicht.

Die Module fragen beim Rechnen nach ihrem Aufschlag: Heizung (Grad), Warmwasser und E-Auto (überdeckte Einstellungen).
Endet das Profil, rechnen sie wieder mit ihren eigenen Werten – es gibt nichts zurückzustellen.
„Urlaub“ ist kein eigener Schalter, sondern der Urlaub unter Anwesenheit.
"""
from __future__ import annotations

import copy
from datetime import date
from typing import Any

from .saetze_logic import anwenden, ww_vorlagen

PROFILE = ("sparen", "urlaub", "gaeste")
NAMEN = {"": "Normal", "sparen": "Sparen", "urlaub": "Urlaub", "gaeste": "Gäste"}
SPAREN_K = 1.0
MAX_TAGE = 14


def clean(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    a = r.get("auto") if isinstance(r.get("auto"), dict) else {}
    zahl = lambda v: float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None  # noqa: E731
    kal = str(a.get("kal") or "")
    return {"aktiv": r.get("aktiv") if r.get("aktiv") in ("sparen", "gaeste") else "", "von": zahl(r.get("von")), "bis": zahl(r.get("bis")), "wer": str(r.get("wer") or "")[:40], "selbst": bool(r.get("selbst")),
            "gast": str(r.get("gast") or "")[:64], "wie": str(r.get("wie") or "")[:64],
            "kal_bis": str(r.get("kal_bis") or "")[:10],   # Urlaub aus dem Kalender, der schon übernommen wurde
            "auto": {"weg": bool(a.get("weg")), "kal": kal if kal.startswith("calendar.") and len(kal) < 120 else ""}}


def heiz_delta(profil: str) -> float:
    return -SPAREN_K if profil == "sparen" else 0.0


def ww(cfg: dict[str, Any], profil: str, heute: date, letzter: date | None) -> dict[str, Any]:
    """Warmwasser mit Profil. Der wöchentliche Legionellenschutz und alle Grenzen bleiben immer, wie sie sind."""
    if profil in ("sparen", "gaeste"):
        k = "sparen" if profil == "sparen" else "komfort"
        return anwenden(cfg, next(v for v in ww_vorlagen(cfg) if v["k"] == k)["werte"])
    if profil != "urlaub":
        return cfg
    out = copy.deepcopy(cfg)
    if letzter is not None and heute >= letzter:   # Tag der Rückkehr: wieder warm, dazu einmal Legionellenschutz
        out["leg"]["day"] = heute.weekday()
        return out
    out["heat"]["wd"], out["heat"]["we"] = [], []
    out["circ"]["mode"] = "off"
    out["pv"]["on"] = False
    return out


def ev(cfg: dict[str, Any], profil: str, gast: bool) -> dict[str, Any]:
    """E-Auto mit Profil: Sparen und Urlaub nur mit Sonne; Gäste dürfen laden. „Aus“ bleibt aus."""
    if profil in ("sparen", "urlaub"):
        return {**cfg, "mode": "pv" if cfg["mode"] in ("minpv", "now") else cfg["mode"], "plan": False, "planOn": False, "priceOn": False}
    if profil == "gaeste" and gast and cfg["mode"] == "off":
        return {**cfg, "mode": "pv"}
    return cfg


def zeilen(profil: str, weg: float) -> list[dict[str, str]]:
    """Was das Profil ändert (für die Seite und die Rückfrage)."""
    from .saetze_logic import text  # noqa: PLC0415

    g = lambda t: text(t, {"art": "zahl", "einheit": "°C"})  # noqa: E731
    return {
        "sparen": [{"m": "fh", "n": "Heizung", "t": f"jeder Raum {g(SPAREN_K)} kühler"}, {"m": "ww", "n": "Warmwasser", "t": "kürzer warm, 50 °C"}, {"m": "ev", "n": "E-Auto", "t": "nur mit Sonne, keine Abfahrt"}],
        "urlaub": [{"m": "fh", "n": "Heizung", "t": f"{g(weg)}, vor der Rückkehr wieder warm"}, {"m": "ww", "n": "Warmwasser", "t": "abgesenkt, am letzten Tag Legionellenschutz und wieder warm"},
                   {"m": "ev", "n": "E-Auto", "t": "nur mit Sonne"}, {"m": "sf", "n": "Alarm-Meldungen", "t": "an alle Handys mit der Home-Assistant-App"}],
        "gaeste": [{"m": "fh", "n": "Heizung", "t": "Gästezimmer wie das Wohnzimmer"}, {"m": "ww", "n": "Warmwasser", "t": "den ganzen Tag warm"}, {"m": "ev", "n": "E-Auto", "t": "Gäste dürfen mit Sonne laden"}],
    }.get(profil, [])
