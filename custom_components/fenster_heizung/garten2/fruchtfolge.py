"""Fruchtfolge und Erntetagebuch (Modul 10, Anbau).

Fruchtfolge: Je Beet merkt sich der Garten, was in früheren Jahren darauf stand (`historie`). Aus der Pflanzenfamilie
und dem Nährstoffbedarf folgen Hinweise für das laufende Jahr. Mehrjährige Pflanzen und eigene Pflanzen sind neutral.
Erntetagebuch: Einträge mit Datum, Pflanze, Menge in kg oder Stück. Reine Python-Logik ohne Home Assistant.
"""
from __future__ import annotations

import re
from typing import Any

FAMILIEN: dict[str, str] = {
    "nachtschatten": "Nachtschattengewächse", "kuerbis": "Kürbisgewächse", "huelsen": "Hülsenfrüchte", "dolden": "Doldenblütler",
    "lauch": "Lauchgewächse", "kohl": "Kreuzblütler", "gaensefuss": "Fuchsschwanzgewächse", "korb": "Korbblütler", "gras": "Süßgräser",
}
# Anbaupause in Jahren, bis dieselbe Familie wieder auf das Beet soll
PAUSE: dict[str, int] = {"nachtschatten": 3, "kuerbis": 2, "huelsen": 3, "dolden": 3, "lauch": 3, "kohl": 4, "gaensefuss": 3, "korb": 2, "gras": 2}
FAMILIE: dict[str, str] = {}
for _fam, _keys in {
    "nachtschatten": "tomate paprika aubergine kartoffel", "kuerbis": "gurke zucchini kuerbis", "huelsen": "buschbohne stangenbohne erbse",
    "dolden": "moehre sellerie fenchel petersilie dill", "lauch": "zwiebel knoblauch lauch", "kohl": "kohlrabi brokkoli blumenkohl weisskohl rosenkohl gruenkohl rucola radieschen",
    "gaensefuss": "rote_bete spinat mangold", "korb": "salat", "gras": "mais",
}.items():
    for _k in _keys.split():
        FAMILIE[_k] = _fam

HIST_MAX = 10
HIST_PFLANZEN_MAX = 20
ERNTE_MAX = 800
EINHEITEN = ("kg", "stk")
_KEY = re.compile(r"^[a-z0-9_]{1,24}$")
_DATUM = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_ID = re.compile(r"^[a-z0-9_]{1,24}$")


def clean_historie(raw: Any, bekannt: set[str], strict: bool = True) -> list[dict[str, Any]]:
    """Frühere Jahre eines Beetes: [{jahr, pflanzen:[Schlüssel]}], neueste zuerst, ein Eintrag je Jahr."""
    if raw in (None, []):
        return []
    if not isinstance(raw, list):
        if strict:
            raise ValueError("Fruchtfolge: Liste erwartet")
        return []
    if strict and len(raw) > HIST_MAX:
        raise ValueError(f"Fruchtfolge: höchstens {HIST_MAX} Jahre je Beet")
    out: dict[int, list[str]] = {}
    for item in raw[:HIST_MAX]:
        try:
            if not isinstance(item, dict) or isinstance(item.get("jahr"), bool):
                raise ValueError("Fruchtfolge: Eintrag mit Jahr erwartet")
            jahr = int(item["jahr"])
            if not 2000 <= jahr <= 2100:
                raise ValueError("Fruchtfolge: Jahr zwischen 2000 und 2100")
            pf = item.get("pflanzen")
            if not isinstance(pf, list):
                raise ValueError("Fruchtfolge: Pflanzenliste erwartet")
            keys: list[str] = []
            for k in pf[:HIST_PFLANZEN_MAX]:
                if not isinstance(k, str) or k not in bekannt:
                    raise ValueError("Fruchtfolge: unbekannte Pflanze")
                if k not in keys:
                    keys.append(k)
            if jahr in out and strict:
                raise ValueError("Fruchtfolge: ein Jahr nur einmal")
            out[jahr] = keys
        except (ValueError, TypeError, KeyError):
            if strict:
                raise
    return [{"jahr": j, "pflanzen": out[j]} for j in sorted(out, reverse=True)]


def clean_ernte_eintrag(raw: Any, bekannt: set[str], elemente: set[str]) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise ValueError("Ernte: Objekt erwartet")
    eid = raw.get("id")
    if not isinstance(eid, str) or not _ID.match(eid):
        raise ValueError("Ernte: ungültige Kennung")
    datum = raw.get("datum")
    if not isinstance(datum, str) or not _DATUM.match(datum):
        raise ValueError("Ernte: Datum als JJJJ-MM-TT")
    from datetime import date
    try:
        date.fromisoformat(datum)
    except ValueError:
        raise ValueError("Ernte: Datum gibt es nicht") from None
    pf = raw.get("pflanze")
    if not isinstance(pf, str) or pf not in bekannt:
        raise ValueError("Ernte: unbekannte Pflanze")
    el = raw.get("element") or ""
    if el and (not isinstance(el, str) or el not in elemente):
        el = ""                                    # Beet inzwischen gelöscht: der Eintrag bleibt, nur ohne Beet
    me = raw.get("menge")
    if isinstance(me, bool) or not isinstance(me, (int, float)) or not 0.01 <= float(me) <= 10000:
        raise ValueError("Ernte: Menge zwischen 0,01 und 10000")
    einheit = raw.get("einheit", "kg")
    if einheit not in EINHEITEN:
        raise ValueError("Ernte: Einheit kg oder stk")
    notiz = raw.get("notiz") or ""
    if not isinstance(notiz, str) or len(notiz) > 200:
        raise ValueError("Ernte: Notiz höchstens 200 Zeichen")
    return {"id": eid, "datum": datum, "pflanze": pf, "element": el, "menge": round(float(me), 2), "einheit": einheit,
            "notiz": "".join(c for c in notiz if c >= " " and c != "\x7f").strip()}


def clean_ernte(raw: Any, bekannt: set[str], elemente: set[str], strict: bool = True) -> list[dict[str, Any]]:
    if raw in (None, []):
        return []
    if not isinstance(raw, list):
        if strict:
            raise ValueError("Ernte: Liste erwartet")
        return []
    if strict and len(raw) > ERNTE_MAX:
        raise ValueError(f"Ernte: höchstens {ERNTE_MAX} Einträge")
    out, seen = [], set()
    for item in raw[:ERNTE_MAX]:
        try:
            c = clean_ernte_eintrag(item, bekannt, elemente)
        except ValueError:
            if strict:
                raise
            continue
        if c["id"] in seen:
            if strict:
                raise ValueError("Ernte: Kennung doppelt")
            continue
        seen.add(c["id"])
        out.append(c)
    return out


def pruefen_beet(historie: list[dict[str, Any]], keys: list[str], alle: dict[str, dict[str, Any]], jahr: int) -> list[dict[str, str]]:
    """Hinweise für ein Beet im Jahr `jahr`. Art: bad (Pause fehlt), wn (Vorsicht), ok (passt gut)."""
    out: list[dict[str, str]] = []
    frueher = {h["jahr"]: h["pflanzen"] for h in historie or [] if h["jahr"] < jahr}
    name = lambda k: (alle.get(k) or {}).get("name", k)  # noqa: E731
    fams = []
    for k in keys:
        f = FAMILIE.get(k)
        if f and f not in fams:
            fams.append(f)
    for f in fams:
        pause = PAUSE[f]
        treffer = [(j, k) for j, ks in sorted(frueher.items(), reverse=True) if jahr - j <= pause for k in ks if FAMILIE.get(k) == f]
        if treffer:
            j, k = treffer[0]
            jetzt = next(x for x in keys if FAMILIE.get(x) == f)
            out.append({"art": "bad", "text": f"{FAMILIEN[f]}: {name(k)} stand {j} hier, jetzt {name(jetzt)}. Besser {pause} Jahre Pause, sonst nehmen Krankheiten und Schädlinge zu."})
    vor = frueher.get(jahr - 1)
    if vor is not None:
        stark_jetzt = [k for k in keys if (alle.get(k) or {}).get("zehrer") == "stark"]
        stark_vor = [k for k in vor if (alle.get(k) or {}).get("zehrer") == "stark"]
        if stark_jetzt and stark_vor:
            out.append({"art": "wn", "text": f"Zwei Starkzehrer nacheinander ({name(stark_vor[0])}, jetzt {name(stark_jetzt[0])}). Gut mit Kompost nachdüngen oder Mittel- und Schwachzehrer einplanen."})
        elif stark_jetzt and any(FAMILIE.get(k) == "huelsen" for k in vor):
            out.append({"art": "ok", "text": f"Nach Hülsenfrüchten ist der Boden reich an Stickstoff, das passt gut für {name(stark_jetzt[0])}."})
    return out
