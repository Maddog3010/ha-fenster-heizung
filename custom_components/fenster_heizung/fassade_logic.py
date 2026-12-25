"""next2: Modul 6 – das eigene Haus: Form, Dach und welche Fenster wirklich wo sitzen. Reine Logik ohne Home Assistant.

- Vier Wände, benannt nach dem gerade stehenden Haus: O, S, W, N. Steht es schräg (45 Grad), zeigt die Wand S nach Südwesten.
- Ein Teil ist ein Fenster, eine Tür oder eine Markise. „x“ ist die Mitte in Prozent der Wand, von außen gesehen von links nach rechts.
- Die Etage über der letzten ist das Dach: Dachfenster auf der Schräge, Giebelfenster unter dem First.
- Der Platz am Haus sagt, wohin ein Rollladen zeigt. Danach rechnet der Hitzeschutz.
"""
from __future__ import annotations

import math
import re
from typing import Any

WAENDE = ("O", "S", "W", "N")
GERADE = {w: w for w in WAENDE}
SCHRAEG = {"O": "SO", "S": "SW", "W": "NW", "N": "NO"}
DACH = ("sattel", "walm", "pult", "flach")
FIRST = ("OW", "NS")
WAND = ("weiss", "creme", "grau", "klinker", "holz")
ZIEGEL = ("rot", "braun", "anthrazit")
ART = ("fenster", "breit", "klein", "tuer", "schiebe", "haustuer", "garage", "markise")
TUEREN = ("tuer", "schiebe", "haustuer", "garage")
MAX = 60
_ID = re.compile(r"^[a-z0-9]{1,12}$")
_COVER = re.compile(r"^cover\.[a-z0-9_]+$")


def _zahl(v: Any, lo: float, hi: float, d: float) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        return d
    return round(max(lo, min(hi, v)), 1)


def _wahl(v: Any, L: tuple[str, ...], d: str) -> str:
    return v if isinstance(v, str) and v in L else d


def richtung(wand: str, schraeg: bool) -> str:
    return (SCHRAEG if schraeg else GERADE).get(wand, "")


def wand(ri: str, schraeg: bool) -> str:
    """Welche Wand schaut in diese Richtung? Liegt die Richtung dazwischen, dieselbe wie bei „Steht etwas im Weg?“."""
    for w in WAENDE:
        if richtung(w, schraeg) == ri:
            return w
    return ({"NO": "N", "SO": "O", "SW": "W", "NW": "N"} if not schraeg else {"N": "N", "O": "O", "S": "S", "W": "W"}).get(ri, "")


def sauber(h: Any, laeden: list[dict[str, Any]], markisen: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Prüft das Haus. None = noch nicht eingerichtet, dann verteilt die Oberfläche die Fenster selbst."""
    if not isinstance(h, dict):
        return None
    et = int(_zahl(h.get("etagen"), 1, 3, 1))
    dach = _wahl(h.get("dach"), DACH, "sattel")
    out: dict[str, Any] = {"dach": dach, "first": _wahl(h.get("first"), FIRST, "OW"), "etagen": et, "breit": _zahl(h.get("breit"), 5, 25, 11), "tief": _zahl(h.get("tief"), 5, 25, 9),
                           "schraeg": h.get("schraeg") is True, "wand": _wahl(h.get("wand"), WAND, "weiss"), "ziegel": _wahl(h.get("ziegel"), ZIEGEL, "rot"), "teile": []}
    frei = {False: {x["e"] for x in laeden}, True: {m["e"] for m in markisen}}
    ids: set[str] = set()
    for t in h.get("teile") if isinstance(h.get("teile"), list) else []:
        if not isinstance(t, dict) or t.get("w") not in WAENDE or t.get("art") not in ART or not _ID.match(str(t.get("id") or "")) or t["id"] in ids or len(out["teile"]) >= MAX:
            continue
        mk = t["art"] == "markise"
        oben = et if dach != "flach" and t["art"] in ("fenster", "klein") else et - 1       # nur kleine Fenster passen ins Dach
        e = t.get("e") if isinstance(t.get("e"), str) and _COVER.match(t["e"]) and t["e"] in frei[mk] else ""
        frei[mk].discard(e)
        ids.add(t["id"])
        ebene = 0 if t["art"] in ("haustuer", "garage") else int(_zahl(t.get("et"), 0, max(0, oben), 0))
        out["teile"].append({"id": t["id"], "art": t["art"], "w": t["w"], "et": ebene, "x": _zahl(t.get("x"), 0, 100, 50), "b": _zahl(t.get("b"), 1.5, 7, 3.5) if mk else 0, "e": e})
    return out


def haus_gilt(cfg: dict[str, Any]) -> None:
    """Nach dem Einrichten des Hauses: Der Platz bestimmt die Himmelsrichtung. Eine Terrassentür gilt als Tür, das nimmt nur der Mensch zurück."""
    h = cfg.get("haus")
    if not h:
        return
    wo = {t["e"]: t for t in h["teile"] if t["e"]}
    for x in cfg["laeden"]:
        if t := wo.get(x["e"]):
            x["seite"] = richtung(t["w"], h["schraeg"])
            x["tuer"] = x["tuer"] or t["art"] in TUEREN
    for m in cfg["markisen"]:
        if (t := wo.get(m["e"])) and m["seite"] != (r := richtung(t["w"], h["schraeg"])):
            m["seite"] = r
            if m["stufe"] != "beschatten":
                m["lauf"] = 0                       # andere Richtung, anderer Probelauf


def seite_gilt(cfg: dict[str, Any]) -> None:
    """Wurde die Himmelsrichtung in den Einstellungen geändert, zieht das Fenster an die passende Wand um."""
    h = cfg.get("haus")
    if not h:
        return
    ri = {x["e"]: x["seite"] for x in [*cfg["laeden"], *cfg["markisen"]] if x["seite"]}
    for t in h["teile"]:
        if (r := ri.get(t["e"])) and richtung(t["w"], h["schraeg"]) != r and (w := wand(r, h["schraeg"])):
            t["w"] = w
