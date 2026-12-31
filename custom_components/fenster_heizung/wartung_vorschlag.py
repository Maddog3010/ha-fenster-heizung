"""Modul 15, Schritt W5: Vorschläge aus Wetter und Modulen. Nur Rechnen, keine Daten aus Home Assistant.

Ein Vorschlag legt nie von selbst einen Termin an. „Termin anlegen“ öffnet den Editor mit vorbereiteten Angaben, „Dieses Jahr nicht“ lässt ihn bis
zur nächsten Saison ruhen, „Nicht mehr“ gilt dauerhaft. Hinweise zu einem Anlass (Sturm, Legionellenschutz) hakt man mit „Erledigt“ ab.
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any

FROST, KALT, WARM = 0.0, 7.0, 7.0
SEIT_TAGE = 14      # so lange bleibt ein Wetter-Vorschlag stehen, auch wenn die Vorhersage sich wieder ändert
STURM_TAGE = 7
STURM = {"storm": "Sturm", "hail": "Hagel", "thunder": "Gewitter", "rain": "Starkregen"}
ANLASS = ("sturm", "leg")   # Vorschläge mit Kennung des Anlasses: „sturm:2027-01-12“
MAX_AUS = 200
RICHT = "Richtwert. Was in der Anleitung des Geräts steht, geht vor."

# Typ in Modul 4 -> (Arbeit, Symbol, nach Läufen, sonst Abstand, Notiz)
PFLEGE: dict[str, tuple[str, str, int, tuple[int, str], str]] = {
    "wasch": ("entkalken", "laundry", 50, (12, "m"), RICHT), "waschtro": ("entkalken", "laundry", 50, (12, "m"), RICHT),
    "trockner": ("Wärmetauscher reinigen", "laundry", 30, (12, "m"), "Das Flusensieb nach jedem Lauf. " + RICHT), "spuel": ("Sieb und Sprüharme reinigen", "pot", 30, (3, "m"), RICHT),
    "kaffee": ("entkalken", "pot", 0, (3, "m"), RICHT), "kocher": ("entkalken", "pot", 0, (2, "m"), RICHT), "dunst": ("Fettfilter reinigen", "pot", 0, (3, "m"), RICHT),
    "gefrier": ("abtauen", "tools", 0, (1, "y"), RICHT), "klima": ("Filter reinigen", "fan", 0, (3, "m"), RICHT), "entf": ("Filter reinigen", "drop", 0, (2, "m"), RICHT),
    "befe": ("entkalken", "drop", 0, (1, "m"), RICHT), "lreinig": ("Filter wechseln", "fan", 0, (6, "m"), RICHT), "lueft": ("Filter wechseln", "fan", 0, (6, "m"), RICHT), "venti": ("reinigen", "fan", 0, (1, "y"), RICHT),
}


def saison(d: date) -> str:
    """Der Winter zählt zum Jahr, in dem er beginnt: Januar 2028 gehört zu „2027“."""
    return str(d.year if d.month >= 7 else d.year - 1)


def clean(raw: Any) -> dict[str, Any]:
    r = raw if isinstance(raw, dict) else {}
    tag = lambda v: isinstance(v, str) and len(v) == 10 and v[:4].isdigit()  # noqa: E731
    st = r.get("sturm") if isinstance(r.get("sturm"), dict) else {}
    return {"aus": {str(k)[:80]: str(v)[:8] for k, v in list((r.get("aus") if isinstance(r.get("aus"), dict) else {}).items())[-MAX_AUS:]},
            "seit": {str(k)[:40]: v for k, v in (r.get("seit") if isinstance(r.get("seit"), dict) else {}).items() if tag(v)},
            "sturm": {"d": st["d"], "art": st["art"]} if tag(st.get("d")) and st.get("art") in STURM else {}}


def wetter(rows: Any) -> dict[str, float]:
    """Tiefstwert der nächsten 48 Stunden und Mittel der nächsten drei Tage aus der Stundenvorhersage."""
    T = [float(x["temp"]) for x in rows or [] if isinstance(x, dict) and isinstance(x.get("temp"), (int, float))]
    out = {"min": min(T[:48])} if len(T) >= 12 else {}
    return {**out, **({"mittel": sum(T) / len(T)} if len(T) >= 48 else {})}


def merken(vor: dict[str, Any], w: dict[str, float], heute: date) -> bool:
    """Wetterlage festhalten, damit ein Vorschlag nicht mit jeder neuen Vorhersage kommt und geht. True, wenn sich etwas geändert hat."""
    alt = dict(vor["seit"])
    m = heute.month
    lage = {"frost": 9 <= m <= 12 and w.get("min", 99) <= FROST, "winterreifen": 10 <= m <= 12 and w.get("mittel", 99) < KALT, "sommerreifen": 3 <= m <= 5 and w.get("mittel", -99) > WARM and w.get("min", -99) > 2}
    for k, an in lage.items():
        if k in vor["seit"] and vor["seit"][k] < (heute - timedelta(days=SEIT_TAGE)).isoformat():
            del vor["seit"][k]
        if an:
            vor["seit"][k] = heute.isoformat()
    if vor["sturm"] and vor["sturm"]["d"] < (heute - timedelta(days=STURM_TAGE)).isoformat():
        vor["sturm"] = {}
    return alt != vor["seit"]


def _hat(namen: list[str], *worte: str) -> bool:
    return any(w in n for n in namen for w in worte)


def vorschlaege(tasks: list[dict[str, Any]], vor: dict[str, Any], heute: date, lage: dict[str, Any]) -> list[dict[str, Any]]:
    """lage: {"autos": [{id, name, km}], "auto": bool, "geraete": [{id, name, typ}], "legio": {"ok", "ts"}, "heizung": bool, "quellen": {modul}, "akte": bool, "schaden": Link}.

    Ergebnis: [{"k", "t", "s", "icon", "m" (Quellmodul), "art": termin | anlass | doppelt, "task" | "link" | "tid"}], das Dringendste zuerst."""
    N, out = [t["name"].lower() for t in tasks], []
    zae = {(t.get("zae") or {}).get("id") for t in tasks if t.get("zae")}
    fest = {"art": "monat", "every": 1, "unit": "y", "mon": heute.month, "mtag": min(heute.day, 28)}

    def neu(k: str, t: str, s: str, icon: str, m: str, art: str = "termin", **x: Any) -> None:
        aus = vor["aus"].get(k) or (vor["aus"].get(k.split(":")[0]) if k.split(":")[0] in ANLASS else None)
        if aus == "immer" or aus == "weg" or (aus and aus == saison(heute)):
            return
        out.append({"k": k, "t": t, "s": s, "icon": icon, "m": m, "art": art, **x})

    if vor["sturm"]:
        name = STURM[vor["sturm"]["art"]]
        neu(f"sturm:{vor['sturm']['d']}", "Dach, Rinne und Markise ansehen", f"Der {name} ist vorbei" if name != "Gewitter" else "Das Gewitter ist vorbei", "roof", "wx", "anlass", **({"link": lage["schaden"]} if lage.get("schaden") else {}))
    lg = lage.get("legio") or {}
    if lg.get("ok") is False and lg.get("ts"):
        neu(f"leg:{int(lg['ts'])}", "Speicher und Heizstab prüfen", "Der Legionellenschutz hat seine Temperatur nicht gehalten", "boiler", "ww", "anlass")
    if "frost" in vor["seit"] and not _hat(N, "außenwasser", "aussenwasser", "wasser abstellen", "gartenleitung"):
        neu("frost", "Außenwasser abstellen", "Der erste Frost ist vorhergesagt", "drop", "wx", task={**fest, "name": "Außenwasser abstellen", "icon": "drop", "area": "Garten", "note": "Gartenleitung entleeren, Schlauch abnehmen", "first": heute.isoformat()})
    if lage.get("auto"):
        km = next((f"{a['km']:,} km".replace(",", ".") for a in lage.get("autos") or [] if a.get("km")), "")
        for k, w, s in (("winterreifen", "Winterreifen", "In den nächsten Tagen bleibt es unter 7 °C"), ("sommerreifen", "Sommerreifen", "Es bleibt über 7 °C")):
            if k in vor["seit"] and not _hat(N, k):
                neu(k, f"{w} aufziehen", s + (f", Stand {km}" if km else ""), "car", "wx", task={**fest, "name": f"{w} aufziehen", "icon": "car", "area": "Auto", "first": heute.isoformat()})
    if lage.get("heizung") and (heute.month, heute.day) >= (9, 1) and (heute.month, heute.day) <= (10, 20) and not _hat(N, "entlüft"):
        neu("heizzeit", "Heizkörper entlüften", "Die Heizzeit beginnt bald", "flame", "fh", task={**fest, "name": "Heizkörper entlüften", "icon": "flame", "area": "Heizung", "note": "Batterien der Thermostate gleich mit prüfen", "mon": 9, "mtag": 15})
    for m, worte in (("sf", ("rauchmelder", "melder prüfen", "melder testen")), ("saugroboter", ("saugrobot", "hauptbürste", "seitenbürste"))):
        if m in (lage.get("quellen") or ()):
            for t in tasks:
                if not t.get("off") and _hat([t["name"].lower()], *worte):
                    neu(f"doppelt:{t['id']}", f"„{t['name']}“ steht doppelt", "Das andere Modul liefert diesen Termin schon mit", "tools", m, "doppelt", tid=t["id"])
    for a in lage.get("autos") or []:
        if a["id"] not in zae and not _hat(N, "inspektion"):
            neu(f"insp:{a['id']}", f"{a['name']}: Inspektion", "Zählt mit dem Kilometerstand aus Modul 8", "car", "ev", task={"name": f"{a['name']} Inspektion"[:40], "icon": "car", "area": "Auto", "pro": True, "lead": 42, "every": 2, "unit": "y", "zae": {"typ": "km", "id": a["id"], "ziel": 30000}, "note": "Abstand laut Serviceheft"})
            break
    for g in lage.get("geraete") or []:
        p = PFLEGE.get(g.get("typ") or "")
        if p is None or g["id"] in zae or not g.get("name") or _hat(N, g["name"].lower()):
            continue
        arbeit, icon, laeufe, (every, unit), note = p
        z = {"zae": {"typ": "laeufe", "id": g["id"], "ziel": laeufe}} if laeufe and not g.get("dauer") else {}
        neu(f"geraet:{g['id']}", f"{g['name']}: {arbeit}", f"Nach {laeufe} Läufen, gezählt von Modul 4" if z else "Passende Pflege zu diesem Gerät", icon, "gs", task={"name": f"{g['name']} {arbeit}"[:40], "icon": icon, "every": every, "unit": unit, "note": note, **z})
    return out


def abhaken(vor: dict[str, Any], k: str, was: str, heute: date) -> bool:
    """was: nie (dauerhaft), jahr (bis zur nächsten Saison), fertig (nur dieser Anlass)."""
    if was not in ("nie", "jahr", "fertig") or not k:
        return False
    kopf = k.split(":")[0]
    ziel = kopf if was == "nie" and kopf in ANLASS else k
    vor["aus"].pop(ziel, None)
    vor["aus"][ziel[:80]] = "immer" if was == "nie" else "weg" if was == "fertig" else saison(heute)
    for x in list(vor["aus"])[:-MAX_AUS]:
        del vor["aus"][x]
    return True
