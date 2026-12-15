"""Prüfung aller Eingaben des neuen Gartens (Modul 10, Datenmodell 2). Ohne Home-Assistant-Importe.

Streng (``strict=True``) bei Eingaben von außen: der erste Fehler wirft ``GartenFehler``, nichts wird halb übernommen.
Nachsichtig (``strict=False``) beim Lesen gespeicherter Daten: kaputte Einträge fallen weg, der Rest bleibt.
"""
from __future__ import annotations

import math
import re
from typing import Any

from .katalog import KATALOG
from . import fruchtfolge as _ff
from .pflanzen import PFLANZEN, clean_eigene
from . import innen as _innen
from . import stueckliste as _stueck
from . import hydraulik as _hyd
from .model import (
    DREHUNG_SCHRITT, GARTEN_MAX, GARTEN_MIN, LEITUNG_ARTEN, MATERIAL, MAX_ELEMENTE, MAX_PFLANZEN, MENGE_MAX, MAX_LEITUNGEN, MAX_PUNKTE, MAX_ZONEN,
    NAME_MAX, SAISONS, TIEFE_MAX, VERLEGUNG, VERSION, leerer_garten, raster,
)

ID_RE = re.compile(r"^[a-z0-9_]{1,24}$")
ENTITY_RE = re.compile(r"^(switch|valve|input_boolean)\.[a-z0-9_]{1,80}$")
_CTRL = re.compile(r"[\x00-\x1f\x7f]")


class GartenFehler(ValueError):
    """Eine Eingabe des Gartens ist ungültig."""


def _zahl(v: Any, name: str, lo: float, hi: float) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise GartenFehler(f"{name}: Zahl erwartet")
    f = float(v)
    if not math.isfinite(f):
        raise GartenFehler(f"{name}: keine gültige Zahl")
    if f < lo or f > hi:
        raise GartenFehler(f"{name}: erlaubt sind {lo:g} bis {hi:g}")
    return f


def clean_text(v: Any, name: str = "Text", maxlen: int = NAME_MAX) -> str:
    if v is None:
        return ""
    if not isinstance(v, str):
        raise GartenFehler(f"{name}: Text erwartet")
    return _CTRL.sub("", v).strip()[:maxlen]


def _id(v: Any, name: str) -> str:
    if not isinstance(v, str) or not ID_RE.match(v):
        raise GartenFehler(f"{name}: ungültige Kennung")
    return v


def clean_zone(raw: Any) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise GartenFehler("Zone: Objekt erwartet")
    zid = _id(raw.get("id"), "Zone")
    name = clean_text(raw.get("name"), "Zonenname")
    if not name:
        raise GartenFehler("Zone: Name fehlt")
    ventil = raw.get("ventil") or ""
    if ventil and (not isinstance(ventil, str) or not ENTITY_RE.match(ventil)):
        raise GartenFehler("Zone: Ventil muss ein Schalter, ein Ventil oder ein Eingabe-Schalter sein")
    out = {"id": zid, "name": name, "ventil": ventil}
    teil = raw.get("teil_von") or ""
    if teil:
        if not isinstance(teil, str) or not ID_RE.match(teil) or teil == zid:
            raise GartenFehler("Zone: „Teil von“ muss eine andere Zone sein")
        out["teil_von"] = teil
    return out


def unterzonen_pruefen(zonen: list[dict[str, Any]], strict: bool = True) -> None:
    """Unterzonen haben genau eine Ebene: die Hauptzone gibt es, und sie ist selbst keine Unterzone."""
    ids = {z["id"]: z for z in zonen}
    for z in zonen:
        t = z.get("teil_von")
        if not t:
            continue
        ok = t in ids and not ids[t].get("teil_von")
        if not ok:
            if strict:
                raise GartenFehler(f"Zone {z['name']}: Hauptzone gibt es nicht oder ist selbst eine Unterzone")
            z.pop("teil_von", None)


DATUM_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ANBAU_TYPEN = ("gewaechshaus",)   # Elemente, in denen etwas wächst, obwohl sie keine Beete sind


def darf_bepflanzt_werden(typ: str) -> bool:
    return KATALOG[typ]["art"] in ("flaeche", "pflanze") or typ in ANBAU_TYPEN


def _datum_ok(v: str) -> bool:
    import datetime
    if not DATUM_RE.match(v):
        return False
    try:
        datetime.date.fromisoformat(v)
    except ValueError:
        return False
    return True


def clean_pflanzung(raw: Any, eigene: set[str] | None = None) -> dict[str, Any]:
    """Ein Eintrag „das wächst hier“: Pflanze aus dem Katalog, freie Sorte, Menge, Datum der Aussaat oder Pflanzung."""
    if not isinstance(raw, dict):
        raise GartenFehler("Pflanze: Objekt erwartet")
    key = raw.get("pflanze")
    if not isinstance(key, str) or (key not in PFLANZEN and key not in (eigene or set())):
        raise GartenFehler("Pflanze: unbekannt")
    menge = raw.get("menge", 1)
    if isinstance(menge, bool) or not isinstance(menge, (int, float)) or int(menge) != menge or not 1 <= menge <= MENGE_MAX:
        raise GartenFehler(f"Menge: ganze Zahl von 1 bis {MENGE_MAX} erwartet")
    gesaet = raw.get("gesaet") or ""
    if gesaet and (not isinstance(gesaet, str) or not _datum_ok(gesaet)):
        raise GartenFehler("Datum: Format JJJJ-MM-TT erwartet")
    return {"pflanze": key, "sorte": clean_text(raw.get("sorte"), "Sorte"), "menge": int(menge), "gesaet": gesaet,
            "notiz": clean_text(raw.get("notiz"), "Notiz", 80)}


def _pflanzungen(raw: Any, typ: str, strict: bool, eigene: set[str] | None = None) -> list[dict[str, Any]]:
    if raw in (None, []):
        return []
    if not isinstance(raw, list):
        if strict:
            raise GartenFehler("Pflanzen: Liste erwartet")
        return []
    if strict and not darf_bepflanzt_werden(typ):
        raise GartenFehler("Hier kann nichts wachsen")
    if strict and len(raw) > MAX_PFLANZEN:
        raise GartenFehler(f"Pflanzen: höchstens {MAX_PFLANZEN} je Element")
    if not darf_bepflanzt_werden(typ):
        return []
    out: list[dict[str, Any]] = []
    for item in raw[:MAX_PFLANZEN]:
        try:
            out.append(clean_pflanzung(item, eigene))
        except GartenFehler:
            if strict:
                raise
    return out


def clean_element(raw: Any, breite: float, tiefe: float, zonen: set[str], strict: bool = True, eigene: set[str] | None = None) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise GartenFehler("Element: Objekt erwartet")
    eid = _id(raw.get("id"), "Element")
    typ = raw.get("typ")
    if not isinstance(typ, str) or typ not in KATALOG:
        raise GartenFehler("Element: unbekannter Typ")
    kat = KATALOG[typ]
    b = raster(_zahl(raw.get("b", kat["b"]), "Breite", 0.1, GARTEN_MAX))
    t = raster(_zahl(raw.get("t", kat["t"]), "Tiefe", 0.1, GARTEN_MAX))
    x = raster(_zahl(raw.get("x"), "Position x", 0.0, breite))
    y = raster(_zahl(raw.get("y"), "Position y", 0.0, tiefe))
    if x + b > breite + 1e-6 or y + t > tiefe + 1e-6:
        raise GartenFehler("Element: liegt nicht ganz im Grundstück")
    dr = raw.get("drehung", 0)
    dr = int(_zahl(dr, "Drehung", 0, 359))
    if dr % DREHUNG_SCHRITT:
        raise GartenFehler(f"Drehung: nur in {DREHUNG_SCHRITT}-Grad-Schritten")
    zone = raw.get("zone") or ""
    if zone and zone not in zonen:
        raise GartenFehler("Element: Zone gibt es nicht")
    out = {"id": eid, "typ": typ, "x": x, "y": y, "b": b, "t": t, "drehung": dr, "zone": zone, "name": clean_text(raw.get("name"), "Name"),
           "pflanzen": _pflanzungen(raw.get("pflanzen"), typ, strict, eigene)}
    try:
        inn = _innen.clean_innen(raw.get("innen"), typ, b, t, strict)
    except _innen.GartenFehler as err:
        raise GartenFehler(str(err)) from None
    if inn is not None:
        out["innen"] = inn
    if raw.get("historie") not in (None, []) and darf_bepflanzt_werden(typ):
        try:
            hist = _ff.clean_historie(raw.get("historie"), set(PFLANZEN) | set(eigene or ()), strict)
        except ValueError as err:
            raise GartenFehler(str(err)) from None
        if hist:
            out["historie"] = hist
    return out


def clean_leitung(raw: Any, breite: float, tiefe: float, zonen: set[str], ids: set[str]) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise GartenFehler("Leitung: Objekt erwartet")
    lid = _id(raw.get("id"), "Leitung")
    art = raw.get("art")
    if art not in LEITUNG_ARTEN:
        raise GartenFehler("Leitung: Art muss haupt, zone oder abzweig sein")
    verl = raw.get("verlegung", "unter")
    if verl not in VERLEGUNG:
        raise GartenFehler("Leitung: Verlegung muss ober oder unter sein")
    mat = raw.get("material", "pe25")
    if mat not in MATERIAL:
        raise GartenFehler("Leitung: unbekanntes Material")
    tiefe_l = 0.0 if verl == "ober" else raster(_zahl(raw.get("tiefe", 0.3), "Tiefe", 0.0, TIEFE_MAX))
    pts = raw.get("punkte")
    if not isinstance(pts, list) or not 2 <= len(pts) <= MAX_PUNKTE:
        raise GartenFehler(f"Leitung: 2 bis {MAX_PUNKTE} Punkte erwartet")
    punkte = []
    for p in pts:
        if not isinstance(p, (list, tuple)) or len(p) != 2:
            raise GartenFehler("Leitung: Punkt muss [x, y] sein")
        punkte.append([raster(_zahl(p[0], "Punkt x", 0.0, breite)), raster(_zahl(p[1], "Punkt y", 0.0, tiefe))])
    zone = raw.get("zone") or ""
    if zone and zone not in zonen:
        raise GartenFehler("Leitung: Zone gibt es nicht")
    ends = {}
    for k in ("von", "nach"):
        v = raw.get(k) or ""
        if v and (not isinstance(v, str) or v not in ids):
            raise GartenFehler(f"Leitung: {k} verweist auf kein Element")
        ends[k] = v
    return {"id": lid, "art": art, "verlegung": verl, "material": mat, "tiefe": tiefe_l, "zone": zone, "punkte": punkte, **ends}


def _eindeutig(items: list[dict[str, Any]], was: str) -> None:
    seen: set[str] = set()
    for i in items:
        if i["id"] in seen:
            raise GartenFehler(f"{was}: Kennung {i['id']} kommt doppelt vor")
        seen.add(i["id"])


def _streng(raw: dict[str, Any]) -> dict[str, Any]:
    if raw.get("version") != VERSION:
        raise GartenFehler("Garten: Datenmodell Version 2 erwartet")
    g = raw.get("garten")
    if not isinstance(g, dict):
        raise GartenFehler("Garten: Angaben zum Grundstück fehlen")
    breite = raster(_zahl(g.get("breite"), "Breite des Grundstücks", GARTEN_MIN, GARTEN_MAX))
    tiefe = raster(_zahl(g.get("tiefe"), "Tiefe des Grundstücks", GARTEN_MIN, GARTEN_MAX))
    saison = g.get("saison", "auto")
    if saison not in SAISONS:
        raise GartenFehler("Garten: unbekannte Jahreszeit")
    steuerung = g.get("steuerung", False)
    if not isinstance(steuerung, bool):
        raise GartenFehler("Garten: Neue Steuerung muss ein/aus sein")
    zr, er, lr = raw.get("zonen", []), raw.get("elemente", []), raw.get("leitungen", [])
    if not isinstance(zr, list) or not isinstance(er, list) or not isinstance(lr, list):
        raise GartenFehler("Garten: Listen erwartet")
    if len(zr) > MAX_ZONEN:
        raise GartenFehler(f"Garten: höchstens {MAX_ZONEN} Zonen")
    if len(er) > MAX_ELEMENTE:
        raise GartenFehler(f"Garten: höchstens {MAX_ELEMENTE} Elemente")
    if len(lr) > MAX_LEITUNGEN:
        raise GartenFehler(f"Garten: höchstens {MAX_LEITUNGEN} Leitungen")
    zonen = [clean_zone(z) for z in zr]
    _eindeutig(zonen, "Zonen")
    unterzonen_pruefen(zonen)
    zids = {z["id"] for z in zonen}
    try:
        eigene = clean_eigene(raw.get("eigene"), strict=True)
    except ValueError as err:
        raise GartenFehler(str(err)) from None
    ekeys = {e["key"] for e in eigene}
    elemente = [clean_element(e, breite, tiefe, zids, True, ekeys) for e in er]
    _eindeutig(elemente, "Elemente")
    eids = {e["id"] for e in elemente}
    leitungen = [clean_leitung(x, breite, tiefe, zids, eids) for x in lr]
    _eindeutig(leitungen, "Leitungen")
    out = {"version": VERSION, "garten": {"breite": breite, "tiefe": tiefe, "saison": saison, "steuerung": steuerung}, "elemente": elemente, "leitungen": leitungen, "zonen": zonen}
    if eigene:
        out["eigene"] = eigene
    try:
        ernte = _ff.clean_ernte(raw.get("ernte"), set(PFLANZEN) | ekeys, eids, strict=True)
    except ValueError as err:
        raise GartenFehler(str(err)) from None
    if ernte:
        out["ernte"] = ernte
    preise = _stueck.clean_preise(g.get("preise"), strict=True)
    if preise:
        out["garten"]["preise"] = preise
    if g.get("hydraulik") not in (None, {}):
        out["garten"]["hydraulik"] = _hyd.clean_hydraulik(g.get("hydraulik"), strict=True)
    return out


def clean_garten(raw: Any, strict: bool = True) -> dict[str, Any]:
    """Prüft einen ganzen Garten. Streng: Fehler werfen. Nachsichtig: Kaputtes fällt weg, nie eine Ausnahme."""
    if strict:
        if not isinstance(raw, dict):
            raise GartenFehler("Garten: Objekt erwartet")
        return _streng(raw)
    if not isinstance(raw, dict) or raw.get("version") != VERSION:
        return leerer_garten()
    g = raw.get("garten") if isinstance(raw.get("garten"), dict) else {}
    try:
        breite = raster(_zahl(g.get("breite"), "b", GARTEN_MIN, GARTEN_MAX))
        tiefe = raster(_zahl(g.get("tiefe"), "t", GARTEN_MIN, GARTEN_MAX))
    except GartenFehler:
        breite, tiefe = 22.0, 15.0
    saison = g.get("saison") if g.get("saison") in SAISONS else "auto"
    out = leerer_garten(breite, tiefe)
    out["garten"]["saison"] = saison
    out["garten"]["steuerung"] = g.get("steuerung") is True
    preise = _stueck.clean_preise(g.get("preise"), strict=False)
    if preise:
        out["garten"]["preise"] = preise
    if isinstance(g.get("hydraulik"), dict) and g["hydraulik"]:
        out["garten"]["hydraulik"] = _hyd.clean_hydraulik(g["hydraulik"], strict=False)

    def lese(key: str, fn, limit: int, *extra) -> list[dict[str, Any]]:
        res: list[dict[str, Any]] = []
        seen: set[str] = set()
        lst = raw.get(key)
        for item in (lst if isinstance(lst, list) else [])[:limit]:
            try:
                c = fn(item, *extra)
            except GartenFehler:
                continue
            if c["id"] in seen:
                continue
            seen.add(c["id"])
            res.append(c)
        return res

    out["zonen"] = lese("zonen", clean_zone, MAX_ZONEN)
    unterzonen_pruefen(out["zonen"], strict=False)
    zids = {z["id"] for z in out["zonen"]}
    eigene = clean_eigene(raw.get("eigene"), strict=False)
    if eigene:
        out["eigene"] = eigene
    out["elemente"] = lese("elemente", clean_element, MAX_ELEMENTE, breite, tiefe, zids, False, {e["key"] for e in eigene})
    eids = {e["id"] for e in out["elemente"]}
    out["leitungen"] = lese("leitungen", clean_leitung, MAX_LEITUNGEN, breite, tiefe, zids, eids)
    ernte = _ff.clean_ernte(raw.get("ernte"), set(PFLANZEN) | {e["key"] for e in eigene}, eids, strict=False)
    if ernte:
        out["ernte"] = ernte
    return out
