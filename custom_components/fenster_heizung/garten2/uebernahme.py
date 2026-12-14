"""Übernahme der bisherigen Zonen in den neuen Garten und Prüfung für die „Neue Steuerung“ (Modul 10, Datenmodell 2).

Reine Logik ohne Home-Assistant-Importe. Die bisherigen Zonen werden nur gelesen, nie verändert.
"""
from __future__ import annotations

import re
from typing import Any

from .model import MAX_ZONEN
from .pruefen import ENTITY_RE, GartenFehler, clean_text

_ID_BAD = re.compile(r"[^a-z0-9_]")


def _neue_id(basis: str, belegt: set[str]) -> str:
    kern = _ID_BAD.sub("", str(basis).lower())[:20] or "zone"
    cand = "z_" + kern
    n = 2
    while cand in belegt:
        suf = f"_{n}"
        cand = ("z_" + kern)[: 24 - len(suf)] + suf
        n += 1
    return cand[:24]


def plan(alte_zonen: list[dict[str, Any]], garten: dict[str, Any]) -> dict[str, Any]:
    """Was würde übernommen? ``neu`` sind fertige Zonen des neuen Gartens, ``uebersprungen`` nennt den Grund je Zone."""
    zonen = list(garten.get("zonen", []))
    ventile = {z.get("ventil") for z in zonen if z.get("ventil")}
    belegt = {z["id"] for z in zonen}
    neu: list[dict[str, Any]] = []
    skip: list[dict[str, str]] = []
    for z in alte_zonen:
        name = clean_text(z.get("name"), "Zonenname")
        ent = z.get("entity") or ""
        if not name:
            skip.append({"name": str(z.get("id", "?")), "grund": "ohne Namen"})
        elif not isinstance(ent, str) or not ENTITY_RE.match(ent):
            skip.append({"name": name, "grund": "kein Schalter, Ventil oder Eingabe-Schalter"})
        elif ent in ventile:
            skip.append({"name": name, "grund": "schon im neuen Garten"})
        elif len(zonen) + len(neu) >= MAX_ZONEN:
            skip.append({"name": name, "grund": f"mehr als {MAX_ZONEN} Zonen gehen nicht"})
        else:
            zid = _neue_id(z.get("id") or name, belegt)
            belegt.add(zid)
            ventile.add(ent)
            neu.append({"id": zid, "name": name, "ventil": ent})
    return {"neu": neu, "uebersprungen": skip}


def steuerung_pruefen(garten: dict[str, Any], alte_zonen: list[dict[str, Any]]) -> None:
    """Einschalten der neuen Steuerung nur, wenn mindestens eine Zone ein Ventil hat, das die bisherige Steuerung kennt."""
    bekannt = {z.get("entity") for z in alte_zonen}
    if not any(z.get("ventil") and z["ventil"] in bekannt for z in garten.get("zonen", [])):
        raise GartenFehler("Keine Zone mit einem Ventil, das die bisherige Steuerung kennt. Übernimm zuerst deine Zonen.")
