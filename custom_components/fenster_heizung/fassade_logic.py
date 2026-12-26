"""next2: Modul 6 – das eigene Haus: Form, Dach und welche Fenster wirklich wo sitzen. Reine Logik ohne Home Assistant.

- Vier Wände, benannt nach dem gerade stehenden Haus: O, S, W, N. Steht es schräg (45 Grad), zeigt die Wand S nach Südwesten.
- Ein Teil ist ein Fenster, eine Tür, ein Balkon oder eine Markise. „x“ ist die Mitte in Prozent der Wand, von außen gesehen von links nach rechts.
- Eigene Maße in Metern sind freiwillig: b Breite, h Höhe, y Unterkante über dem Boden der Etage. Fehlen sie, gilt das übliche Maß der Art (RBH_ART in der Oberfläche).
- Eine Markise kann zu einer Terrassenüberdachung gehören (an = deren id): auf oder unter dem Dach, oder senkrecht vorn, links und rechts (wo).
- Die Etage über der letzten ist das Dach: Dachfenster oder Gaube auf der Schräge, Fenster, Türen und Balkone im Giebel.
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
ART = ("fenster", "breit", "klein", "tuer", "schiebe", "haustuer", "garage", "markise", "bodentief", "balkon", "ueberdachung")
TUEREN = ("tuer", "schiebe", "haustuer", "garage")
IM_DACH = ("fenster", "klein", "breit", "bodentief", "tuer")       # auf der Schräge brauchen alle außer den ersten beiden eine Gaube
IM_GIEBEL = (*IM_DACH, "schiebe", "balkon")
TYP = ("auf", "unter", "senk")                                    # Markise auf oder unter der Überdachung, oder senkrecht. Fehlt es: Gelenkarm an der Wand
ORT = ("vorn", "links", "rechts")
LINKS = {"S": "W", "W": "N", "N": "O", "O": "S"}                  # welche Seite liegt links, wenn man von außen vor der Wand steht
RECHTS = {v: k for k, v in LINKS.items()}
MAX = 60
_ID = re.compile(r"^[a-z0-9]{1,12}$")
_COVER = re.compile(r"^cover\.[a-z0-9_]+$")


def _zahl(v: Any, lo: float, hi: float, d: float, n: int = 1) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        return d
    return round(max(lo, min(hi, v)), n)


def _wahl(v: Any, L: tuple[str, ...], d: str) -> str:
    return v if isinstance(v, str) and v in L else d


def richtung(wand: str, schraeg: bool) -> str:
    return (SCHRAEG if schraeg else GERADE).get(wand, "")


def teil_richtung(t: dict[str, Any], schraeg: bool) -> str:
    """Wohin zeigt das Teil? Eine Senkrechtmarkise an der Seite der Überdachung zeigt zur Nachbarwand."""
    return richtung({"links": LINKS, "rechts": RECHTS}.get(t.get("wo", ""), {}).get(t["w"], t["w"]), schraeg)


def wand(ri: str, schraeg: bool) -> str:
    """Welche Wand schaut in diese Richtung? Liegt die Richtung dazwischen, dieselbe wie bei „Steht etwas im Weg?“."""
    for w in WAENDE:
        if richtung(w, schraeg) == ri:
            return w
    return ({"NO": "N", "SO": "O", "SW": "W", "NW": "N"} if not schraeg else {"N": "N", "O": "O", "S": "S", "W": "W"}).get(ri, "")


def auf_schraege(h: dict[str, Any], w: str) -> bool:
    """Liegt über dieser Wand eine Dachschräge? Sonst ist dort der Giebel."""
    ns = h["first"] == "NS"
    return h["dach"] == "walm" or (h["dach"] == "sattel" and (w in ("S", "N")) != ns) or (h["dach"] == "pult" and w == ("O" if ns else "S"))


def _oben(h: dict[str, Any], t: dict[str, Any]) -> int:
    """Höchste Etage für dieses Teil. -1 = gar kein Platz, etwa ein Balkon am Haus mit nur einer Etage."""
    et, art = h["etagen"], t["art"]
    if art in ("haustuer", "garage", "ueberdachung"):
        return 0
    if h["dach"] != "flach" and (art in ("fenster", "klein") or (art in IM_DACH and t.get("gaube") is True) if auf_schraege(h, t["w"]) else art in IM_GIEBEL):
        return et
    return et - 1 if art != "balkon" or et > 1 else -1


def _masse(t: dict[str, Any]) -> dict[str, Any]:
    """Nur, was der Mensch wirklich eingestellt hat."""
    art, m = t["art"], {}
    if art == "markise" and t.get("typ") in TYP:
        m["typ"] = t["typ"]
        if isinstance(t.get("an"), str) and _ID.match(t["an"]):
            m["an"] = t["an"]
            if m["typ"] == "senk":
                m["wo"] = _wahl(t.get("wo"), ORT, "vorn")
        elif m["typ"] != "senk":
            del m["typ"]                                     # ohne Überdachung gibt es kein Auf- oder Unterdach
    if art == "ueberdachung":
        m |= {"ti": _zahl(t.get("ti"), 1, 6, 3, 2)}
        if (v := _zahl(t.get("h"), 2, 3.5, -1, 2)) >= 0:
            m["h"] = v
        if t.get("dicht") is True:
            m["dicht"] = True
    elif art != "balkon" and (art != "markise" or m.get("typ") == "senk" and "an" not in m):
        for k, lo, hi in (("h", 0.3, 6), ("y", 0, 8)):
            if (v := _zahl(t.get(k), lo, hi, -1, 2)) >= 0:
                m[k] = v
    if art == "bodentief" and t.get("fb") is True:
        m["fb"] = True
    if art == "balkon":
        m["ti"] = _zahl(t.get("ti"), 0.5, 4, 1.4, 2)
    if (art == "balkon" or m.get("fb")) and t.get("gel") == "glas":
        m["gel"] = "glas"
    return m


def _anbauten(T: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Was zu einer Überdachung gehört, zieht mit ihr um. Je Überdachung ein Tuch oben und eins je Seite."""
    D, voll, out = {t["id"]: t for t in T if t["art"] == "ueberdachung"}, set(), []
    for t in T:
        if a := t.get("an"):
            platz = (a, t.get("wo", "dach"))
            if a not in D or platz in voll:
                continue
            voll.add(platz)
            t["w"], t["et"] = D[a]["w"], 0
        out.append(t)
    return out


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
        if (oben := _oben(out, t)) < 0:
            continue
        e = t.get("e") if isinstance(t.get("e"), str) and _COVER.match(t["e"]) and t["e"] in frei[mk] else ""
        frei[mk].discard(e)
        ids.add(t["id"])
        ebene = int(_zahl(t.get("et"), 1 if t["art"] == "balkon" else 0, oben, 0))
        b = (_zahl(t.get("b"), 0.5, 7, 2, 2) if t.get("typ") == "senk" else _zahl(t.get("b"), 1.5, 7, 3.5, 2)) if mk else _zahl(t.get("b"), 1, 25, 4 if t["art"] == "ueberdachung" else 3, 2) if t["art"] in ("balkon", "ueberdachung") else _zahl(t.get("b"), 0.3, 8, 0, 2) if t.get("b") else 0
        out["teile"].append({"id": t["id"], "art": t["art"], "w": t["w"], "et": ebene, "x": _zahl(t.get("x"), 0, 100, 50, 2), "b": b, "e": e if t["art"] not in ("balkon", "ueberdachung") else "", **_masse(t),
                             **({"gaube": True} if ebene == et and t.get("gaube") is True and auf_schraege(out, t["w"]) else {})})
    out["teile"] = _anbauten(out["teile"])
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
        if not (t := wo.get(m["e"])):
            continue
        m["typ"] = t.get("typ", "")
        if m["seite"] != (r := teil_richtung(t, h["schraeg"])):
            m["seite"] = r
            if m["stufe"] != "beschatten":
                m["lauf"] = 0                       # andere Richtung, anderer Probelauf


def seite_gilt(cfg: dict[str, Any]) -> None:
    """Wurde die Himmelsrichtung in den Einstellungen geändert, zieht das Fenster an die passende Wand um."""
    h = cfg.get("haus")
    if not h:
        return
    fest = {t["e"] for t in h["teile"] if t.get("an")}         # an der Überdachung bestimmt allein der Platz, wohin sie zeigt
    ri = {x["e"]: x["seite"] for x in [*cfg["laeden"], *cfg["markisen"]] if x["seite"] and x["e"] not in fest}
    for t in h["teile"]:
        if (r := ri.get(t["e"])) and richtung(t["w"], h["schraeg"]) != r and (w := wand(r, h["schraeg"])):
            t["w"] = w
    wo = {t["e"]: t for t in h["teile"] if t["e"]}
    for m in cfg["markisen"]:                                  # die Bauart steht am Haus
        if t := wo.get(m["e"]):
            m["typ"] = t.get("typ", "")
            if t.get("an"):
                m["seite"] = teil_richtung(t, h["schraeg"])
