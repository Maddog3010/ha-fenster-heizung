"""next2 N8 – Einstellen in Sätzen (reine Logik, ohne Home Assistant, damit testbar).

Aus den Einstellungen eines Moduls entstehen Sätze mit Feldern. Jedes Feld zeigt auf einen Pfad in den Einstellungen
(„heat.wd.0.from“); eine Änderung ist deshalb immer nur {Pfad: Wert}. Gespeichert wird auf dem Weg des Moduls – hier
entsteht keine zweite Fassung einer Einstellung, und beim Lesen ändert sich nichts.

Vorlagen (nur Module, die etwas steuern: 1, 2, 8 und 9) sind ebenfalls {Pfad: Wert}. Sicherheit steht in keiner Vorlage:
Legionellenschutz, Verbrühschutz, Hausanschluss-Schutz, § 14a, Rauch- und Wassermelder.
"""
from __future__ import annotations

import copy
from typing import Any

WTAGE = ("Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag")
WK, WE = [0, 1, 2, 3, 4], [5, 6]
AN = [[True, "an"], [False, "aus"]]


# --------------------------------------------------------------------------- Pfade
def hole(d: Any, pfad: str) -> Any:
    for t in pfad.split("."):
        if isinstance(d, list):
            if not t.isdigit() or int(t) >= len(d):
                return None
            d = d[int(t)]
        elif isinstance(d, dict):
            d = d.get(t)
        else:
            return None
    return d


def setze(d: Any, pfad: str, wert: Any) -> None:
    """Wert setzen; der Weg dorthin muss schon da sein (kein Anlegen fremder Felder)."""
    teile = pfad.split(".")
    ziel = hole(d, ".".join(teile[:-1])) if len(teile) > 1 else d
    k = teile[-1]
    if isinstance(ziel, list) and k.isdigit() and int(k) < len(ziel):
        ziel[int(k)] = wert
    elif isinstance(ziel, dict) and k in ziel:
        ziel[k] = wert
    else:
        raise ValueError(f"Unbekanntes Feld {pfad}")


def anwenden(cfg: dict[str, Any], werte: dict[str, Any]) -> dict[str, Any]:
    """Kopie mit den neuen Werten. Kurze Pfade zuerst: eine ganze Liste vor einem Eintrag darin."""
    out = copy.deepcopy(cfg)
    for p in sorted(werte, key=lambda x: x.count(".")):
        setze(out, p, copy.deepcopy(werte[p]))
    return out


# --------------------------------------------------------------------------- Bausteine
def f(pfad: str, art: str, **k: Any) -> dict[str, Any]:
    """Feld: art = zeit, zahl (einheit, min, max, step), wahl (opt = [[Wert, Text], …]), fuehler (rolle, domains)."""
    return {"p": pfad, "art": art, **k}


def grad(p: str, lo: float, hi: float, step: float = 1) -> dict[str, Any]:
    return f(p, "zahl", einheit="°C", min=lo, max=hi, step=step)


def tat(text: str, werte: dict[str, Any]) -> dict[str, Any]:
    """Kleiner Knopf im Satz, der mehrere Werte setzt (Zeitfenster dazu oder weg)."""
    return {"tat": text, "werte": werte}


def satz(*teile: Any, kopf: str = "") -> dict[str, Any]:
    return {"kopf": kopf, "teile": list(teile)}


def text(v: Any, feld: dict[str, Any]) -> str:
    """Wert so, wie er im Satz steht."""
    a = feld["art"]
    if a == "zeit":
        h, _, m = str(v or "0:00").partition(":")
        return f"{int(h or 0)}:{m or '00'}"
    if a == "wahl":
        return next((t for w, t in feld["opt"] if w == v), str(v))
    if a == "zahl":
        if v is None:
            return "–"
        s = f"{float(v):.2f}".rstrip("0").rstrip(".").replace(".", ",").replace("-", "−")
        e = feld.get("einheit", "")
        return f"{s} {e}".strip()
    return str(v or "")


def fuelle(cfg: dict[str, Any], saetze: list[dict[str, Any]], alt: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Werte und Texte in die Felder schreiben; `neu` = anders als gespeichert."""
    out = []
    for s in saetze:
        teile = []
        for t in s["teile"]:
            if isinstance(t, dict) and "p" in t:
                v = hole(cfg, t["p"])
                t = {**t, "v": v, "t": text(v, t)}
                if alt is not None and hole(alt, t["p"]) != v:
                    t["neu"] = True
            teile.append(t)
        out.append({"kopf": s["kopf"], "teile": teile})
    return out


def lesbar(s: dict[str, Any]) -> str:
    """Satz als Text (für Verlauf, Regeln und Vorlesen)."""
    out = "".join(t if isinstance(t, str) else t.get("t", "") if "p" in t else "" for t in s["teile"]).strip()
    return f"{s['kopf']}: {out}" if s["kopf"] else out


def unterschied(alt: list[dict[str, Any]], neu: list[dict[str, Any]]) -> list[str]:
    """Sätze, die nachher anders lauten."""
    a = {lesbar(s) for s in alt}
    return [t for t in (lesbar(s) for s in neu) if t not in a]


# --------------------------------------------------------------------------- Modul 2 Warmwasser
def _hm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


def _luecke(L: list[dict[str, Any]]) -> tuple[str, str] | None:
    """Eine freie Stunde für ein neues Zeitfenster: mittags, sonst die erste Lücke."""
    belegt = [(_min(w["from"]), _min(w["to"])) for w in L]
    for a in (720, *range(300, 1380, 30)):
        if all(a + 60 <= x or a >= y for x, y in belegt):
            return _hm(a), _hm(a + 60)
    return None


def _fenster(cfg: dict[str, Any], basis: str, temp: bool, kopf: str) -> dict[str, Any]:
    L = hole(cfg, basis) or []
    teile: list[Any] = []
    for i, _w in enumerate(L):
        if i:
            teile.append(" und ")
        if temp:
            teile += [grad(f"{basis}.{i}.temp", 30, 70), " "]
        teile += ["von ", f(f"{basis}.{i}.from", "zeit"), " bis ", f(f"{basis}.{i}.to", "zeit")]
        if len(L) > 1:
            teile.append(tat("Zeit entfernen", {basis: L[:i] + L[i + 1:]}))
    if len(L) < 4:
        frei = _luecke(L)
        if frei:
            neu = {"from": frei[0], "to": frei[1], **({"temp": (L[0]["temp"] if L else 55)} if temp else {})}
            teile.append(tat("Zeit dazu", {basis: sorted([*L, neu], key=lambda w: w["from"])}))
    return satz(*(teile or ["keine Zeiten"]), kopf=kopf)


def ww(c: dict[str, Any]) -> list[dict[str, Any]]:
    out = [_fenster(c, "heat.wd", True, "Speicher Montag bis Freitag"), _fenster(c, "heat.we", True, "Speicher am Wochenende"),
           satz("Sonst sind es ", grad("heat.low", 30, 55), ", auch wenn niemand da ist.")]
    if c["ent"]["rod"]:
        s = ["Der Heizstab nutzt Sonnenstrom: ", f("pv.on", "wahl", opt=[[True, "ja"], [False, "nein"]])]
        if c["pv"]["on"]:
            s += [", bis ", grad("pv.max", 50, 65), ", ab ", f("pv.min", "zahl", einheit="W", min=300, max=6000, step=100), " Überschuss"]
        out.append(satz(*s, "."))
    if c["ent"]["pump"]:
        opt = [["plan", "nach Zeitplan"], ["demand", "bei Bedarf"], ["interval", "alle paar Minuten"], ["off", "gar nicht"]]
        s = ["Die Zirkulation läuft ", f("circ.mode", "wahl", opt=opt)]
        if c["circ"]["mode"] == "interval":
            s += [": ", f("circ.on", "zahl", einheit="Min.", min=1, max=15, step=1), " alle ", f("circ.every", "zahl", einheit="Min.", min=10, max=120, step=5)]
        if c["circ"]["mode"] == "demand":
            s += [", dann ", f("circ.run", "zahl", einheit="Min.", min=1, max=15, step=1)]
        out.append(satz(*s, "."))
        if c["circ"]["mode"] in ("plan", "interval"):
            out += [_fenster(c, "circ.wd", False, "Zirkulation Montag bis Freitag"), _fenster(c, "circ.we", False, "Zirkulation am Wochenende")]
    out.append(satz("Oben im Speicher misst ", f("ent.top", "fuehler", rolle="speicher", domains=["sensor"]), ".", kopf="Fühler"))
    return out


def _w(*z: tuple[str, str], temp: int | None = None) -> list[dict[str, Any]]:
    return [{"from": a, "to": b, **({"temp": temp} if temp else {})} for a, b in z]


def ww_vorlagen(c: dict[str, Any]) -> list[dict[str, Any]]:
    komfort, normal = (("05:00", "22:00"),), (("05:00", "07:30"), ("16:30", "21:30"))
    out = [
        {"k": "komfort", "name": "Komfort", "unter": "länger warm", "symbol": "boiler", "werte": {
            "heat.wd": _w(*komfort, temp=55), "heat.we": _w(("06:30", "22:30"), temp=55), "heat.low": 48,
            "circ.mode": "plan", "circ.wd": _w(*komfort), "circ.we": _w(("06:30", "22:30"))}},
        {"k": "ausgewogen", "name": "Ausgewogen", "unter": "morgens und abends", "symbol": "house", "werte": {
            "heat.wd": _w(*normal, temp=55), "heat.we": _w(("07:00", "10:00"), ("17:00", "21:30"), temp=55), "heat.low": 42,
            "circ.mode": "plan", "circ.wd": _w(("05:30", "08:00"), ("17:00", "21:30")), "circ.we": _w(("07:00", "10:30"), ("17:00", "21:30"))}},
        {"k": "sparen", "name": "Sparen", "unter": "kürzer, 50 °C", "symbol": "price", "werte": {
            "heat.wd": _w(("05:30", "07:00"), ("18:00", "21:00"), temp=50), "heat.we": _w(("07:30", "09:30"), ("18:00", "21:00"), temp=50), "heat.low": 42,
            **({"circ.mode": "demand"} if c["ent"]["trig"] else {"circ.mode": "interval", "circ.every": 30, "circ.wd": _w(("05:30", "07:00"), ("18:00", "21:00")), "circ.we": _w(("07:30", "09:30"), ("18:00", "21:00"))})}},
    ]
    if not c["ent"]["pump"]:   # ohne Pumpe gehört die Zirkulation nicht zur Vorlage
        for v in out:
            v["werte"] = {k: x for k, x in v["werte"].items() if not k.startswith("circ.")}
    return out


# --------------------------------------------------------------------------- Modul 8 E-Auto
LADEN = [["pv", "nur mit Sonne"], ["minpv", "mit mindestens 6 A, mit Sonne mehr"], ["now", "sofort und voll"], ["off", "gar nicht"]]


def ev_pfade(c: dict[str, Any]) -> dict[str, str]:
    """Modus, Limit und Abfahrt gehören zum Fahrzeug; ohne Fahrzeug gelten die Werte der Wallbox."""
    V = c.get("vehicles") or []
    i = next((n for n, v in enumerate(V) if v["id"] == (c.get("fzg") or c.get("defVeh"))), 0 if V else -1)
    if i < 0:
        return {"name": "Das Auto", "mode": "mode", "limit": "limit", "soc": "planSoc", "time": "planTime", "days": "planDays"}
    b = f"vehicles.{i}."
    dep = V[i]["dep"]["on"]
    return {"name": V[i]["name"], "mode": b + "mode", "limit": b + "limit", **({"soc": b + "dep.soc", "time": b + "dep.time", "days": b + "dep.days"} if dep
                                                                             else {"soc": "planSoc", "time": "planTime", "days": "planDays"})}


def ev(c: dict[str, Any]) -> list[dict[str, Any]]:
    p = ev_pfade(c)
    laden = [[k, t.replace("6 A", f"{c['minA']} A")] for k, t in LADEN]
    s = [f"{p['name']} lädt ", f(p["mode"], "wahl", opt=laden)]
    if hole(c, p["mode"]) in ("pv", "minpv"):
        s += [", ab ", f("startW", "zahl", einheit="W", min=500, max=8000, step=100), " Überschuss"]
    V = c.get("vehicles") or []
    out = [satz("Diese Sätze gelten für ", f("fzg", "wahl", opt=[[v["id"], v["name"]] for v in V]), ".")] if len(V) > 1 else []
    out += [satz(*s, "."), satz("Bei ", f(p["limit"], "zahl", einheit="%", min=50, max=100, step=5), " ist Schluss.")]
    opt = [["", "ohne feste Abfahrt"], ["netz", "bis zur Abfahrt, notfalls mit Netzstrom"], ["plan", "bis zur Abfahrt, zu den günstigsten Zeiten"]]
    s = ["Geladen wird ", f("abfahrt", "wahl", opt=opt)]
    if c["abfahrt"]:
        s += [": ", f(p["soc"], "zahl", einheit="%", min=20, max=100, step=5), " um ", f(p["time"], "zeit"), " Uhr, ",
              f(p["days"], "wahl", opt=[["all", "jeden Tag"], ["wk", "Montag bis Freitag"], ["we", "am Wochenende"]])]
    out.append(satz(*s, "."))
    s = ["Der Hausakku kommt zuerst dran: ", f("batOn", "wahl", opt=[[True, "ja"], [False, "nein"]])]
    if c["batOn"]:
        s += [", bis er ", f("batSoc", "zahl", einheit="%", min=0, max=100, step=5), " hat"]
    out.append(satz(*s, "."))
    s = ["Bei billigem Strom lädt es auch aus dem Netz: ", f("priceOn", "wahl", opt=[[True, "ja"], [False, "nein"]])]
    if c["priceOn"]:
        s += [", bis ", f("priceMax", "zahl", einheit="ct", min=1, max=80, step=1)]
    out.append(satz(*s, "."))
    s = ["Bei teurem Strom ist das Netz gesperrt: ", f("priceLock", "wahl", opt=[[True, "ja"], [False, "nein"]])]
    if c["priceLock"]:
        s += [", über ", f("priceLockMax", "zahl", einheit="ct", min=1, max=200, step=1)]
    out.append(satz(*s, "."))
    return out


def ev_hinweise(c: dict[str, Any]) -> list[dict[str, Any]]:
    """„Billig bis“ über der Preissperre: Die Sperre gewinnt. Sie ist eine Schutzgrenze, deshalb hebt sie nur ein Tipp an."""
    if not (c["priceOn"] and c["priceLock"] and c["priceMax"] > c["priceLockMax"]) or hole(c, ev_pfade(c)["mode"]) not in ("pv", "minpv"):
        return []
    return [{"text": f"Über {c['priceLockMax']} ct ist das Netz gesperrt. Zwischen {c['priceLockMax']} und {c['priceMax']} ct lädt es deshalb nur mit Sonne.",
             "tat": f"Sperre auf {c['priceMax']} ct anheben", "werte": {"priceLockMax": c["priceMax"]}}]


def ev_folge(c: dict[str, Any]) -> str:
    """Was die Einstellung bedeutet; die Preissperre begrenzt den Netzstrom, „sofort und voll“ sperrt sie nie."""
    m, a = hole(c, ev_pfade(c)["mode"]), c["abfahrt"]
    ct = c["priceLockMax"] if c["priceLock"] else None
    if m == "off":
        return "Es wird nicht geladen."
    if m == "now":
        return "Ein Teil des Stroms kommt immer aus dem Netz." if ct is None else "Ein Teil des Stroms kommt immer aus dem Netz. Die Sperre bei teurem Strom gilt hier nicht."
    if m == "minpv":
        return "Ein Teil des Stroms kommt immer aus dem Netz." if ct is None else f"Ein Teil des Stroms kommt aus dem Netz, aber nur bis {ct} ct. Darüber lädt nur die Sonne."
    if a:
        t = "Reicht die Sonne nicht, kommt der Rest bis zur Abfahrt aus dem Netz." if a == "netz" else "Reicht die Sonne nicht, lädt es zu den günstigsten Stunden bis zur Abfahrt."
        return t if ct is None or c["priceLockPlan"] else f"{t} Über {ct} ct bleibt das Netz gesperrt, dann kann das Auto zur Abfahrt leerer sein."
    return "" if c["priceOn"] else "Geladen wird nur mit Sonne. An trüben Tagen bleibt das Auto leerer."


def ev_lesen(c: dict[str, Any]) -> dict[str, Any]:
    """Zwei Schalter der Wallbox (Abfahrt, Planung nach Preis) werden im Satz eine Wahl."""
    V = c.get("vehicles") or []
    return {**c, "fzg": c.get("defVeh") or (V[0]["id"] if V else ""), "abfahrt": "plan" if c["planOn"] else "netz" if c["plan"] else ""}


def ev_schreiben(c: dict[str, Any], alt: dict[str, Any]) -> dict[str, Any]:
    c = dict(c)
    a = c.pop("abfahrt", "")
    c.pop("fzg", None)   # nur die Auswahl im Blatt, keine Einstellung
    if a != ev_lesen(alt)["abfahrt"]:
        c["plan"], c["planOn"] = a == "netz", a == "plan"
    return c


def ev_vorlagen(c: dict[str, Any]) -> list[dict[str, Any]]:
    p = ev_pfade(c)
    ab = {p["soc"]: 80, p["time"]: "07:00", p["days"]: "all"}
    return [
        {"k": "komfort", "name": "Komfort", "unter": "immer bereit", "symbol": "car", "werte": {p["mode"]: "minpv", "abfahrt": "netz", **ab, "batOn": False}},
        {"k": "ausgewogen", "name": "Ausgewogen", "unter": "Sonne, zur Abfahrt voll", "symbol": "house", "werte": {p["mode"]: "pv", "abfahrt": "netz", **ab, "batOn": True, "batSoc": 30}},
        {"k": "sparen", "name": "Sparen", "unter": "nur mit Sonne", "symbol": "sun", "werte": {p["mode"]: "pv", "abfahrt": "", "batOn": True, "batSoc": 60, "priceOn": False}},
    ]


# --------------------------------------------------------------------------- Modul 9 Wetter
def wx(c: dict[str, Any]) -> list[dict[str, Any]]:
    w, jn = c["warn"], [[True, "ja"], [False, "nein"]]
    out = [satz("Vor Sturm warnen: ", f("warn.storm.on", "wahl", opt=jn), *([", ab ", f("warn.storm.kmh", "zahl", einheit="km/h", min=30, max=120, step=5)] if w["storm"]["on"] else []), "."),
           satz("Vor Starkregen warnen: ", f("warn.rain.on", "wahl", opt=jn), *([", ab ", f("warn.rain.mm", "zahl", einheit="mm/h", min=2, max=50, step=1)] if w["rain"]["on"] else []), "."),
           satz("Vor Frost warnen: ", f("warn.frost.on", "wahl", opt=jn), *([", ab ", grad("warn.frost.temp", -10, 5)] if w["frost"]["on"] else []), "."),
           satz("Vor Hitze warnen: ", f("warn.heat.on", "wahl", opt=jn), *([", ab ", grad("warn.heat.temp", 20, 45)] if w["heat"]["on"] else []), "."),
           satz("Vorher Bescheid sagen: ", f("ahead.on", "wahl", opt=jn), *([", ", f("ahead.hours", "zahl", einheit="Std.", min=1, max=12, step=1), " vorher"] if c["ahead"]["on"] else []), "."),
           satz("Amtliche Warnungen des Wetterdienstes zeigen: ", f("official.on", "wahl", opt=jn), ".")]
    return out


def wx_vorlagen(_c: dict[str, Any]) -> list[dict[str, Any]]:
    def v(kmh: int, frost: int, std: int) -> dict[str, Any]:
        return {"warn.storm.on": True, "warn.storm.kmh": kmh, "warn.frost.on": True, "warn.frost.temp": frost, "ahead.on": True, "ahead.hours": std}
    return [{"k": "frueh", "name": "Früh", "unter": "lieber einmal mehr", "symbol": "bell", "werte": v(50, 2, 6)},
            {"k": "ausgewogen", "name": "Ausgewogen", "unter": "wie ab Werk", "symbol": "house", "werte": v(60, 0, 3)},
            {"k": "ernst", "name": "Nur Ernstes", "unter": "selten, aber wichtig", "symbol": "shield", "werte": v(75, -3, 3)}]


# --------------------------------------------------------------------------- Module ohne Vorlage
def en(c: dict[str, Any]) -> list[dict[str, Any]]:
    def z(t: str, p: str, rolle: str) -> dict[str, Any]:
        return satz(t, f(p, "fuehler", rolle=rolle, domains=["sensor"]), ".")
    E = c["energy"]
    out = [z("Die Solarleistung kommt von ", "energy.ent.pv", "pv"), z("Den Netzanschluss misst ", "energy.ent.grid", "grid")]
    if E["ent"].get("grid"):
        out.append(satz("Zeigt dieser Fühler einen positiven Wert, ist das ", f("energy.sign", "wahl", opt=[["import", "Bezug aus dem Netz"], ["export", "Einspeisung"], ["", "noch nicht festgelegt"]]), "."))
    out.append(z("Den Hausverbrauch misst ", "energy.ent.house", "house"))
    if E.get("bmode") == "two":
        out += [z("Das Laden des Akkus misst ", "energy.ent.bchg", "bat"), z("Das Entladen misst ", "energy.ent.bdis", "bat")]
    else:
        out.append(z("Den Akku misst ", "energy.ent.bat", "bat"))
        if E["ent"].get("bat"):
            out.append(satz("Zeigt dieser Fühler einen positiven Wert, heißt das: Der Akku ", f("energy.bsign", "wahl", opt=[["charge", "lädt"], ["discharge", "entlädt"]]), "."))
    out.append(z("Den Ladestand des Akkus zeigt ", "soc", "soc"))
    return out


def gs(c: dict[str, Any]) -> list[dict[str, Any]]:
    out = [satz(f"{d['name']} läuft ab ", f(f"devices.{i}.thr", "zahl", einheit="W", min=1, max=500, step=1), " und ist nach ", f(f"devices.{i}.end", "zahl", einheit="Min.", min=1, max=120, step=1), " Ruhe fertig.")
           for i, d in enumerate(c["devices"]) if not d.get("perm")]
    ziel = ["Das Ziel mit Sonne sind ", f("goal", "zahl", einheit="€", min=0, max=500, step=5), " im Monat" + (" (0 = kein Ziel)" if not c["goal"] else ""), "."]
    return [*out, satz(*ziel)]


def sf(c: dict[str, Any]) -> list[dict[str, Any]]:
    jn = [[True, "ja"], [False, "nein"]]
    return [satz("Bei Alarm wird alle ", f("repeat", "zahl", einheit="Min.", min=0, max=60, step=5), " erinnert, bis jemand quittiert" + (" (0 = nur einmal)" if not c["repeat"] else ""), "."),
            satz("Bei schwacher Batterie melden: ", f("bat.on", "wahl", opt=jn), *([", ab ", f("bat.pct", "zahl", einheit="%", min=5, max=50, step=5)] if c["bat"]["on"] else []), "."),
            satz("Ist ein Melder nicht erreichbar, melden: ", f("off.on", "wahl", opt=jn), *([", nach ", f("off.min", "zahl", einheit="Min.", min=15, max=1440, step=15)] if c["off"]["on"] else []), "."),
            satz("Ans Prüfen erinnern: ", f("test.on", "wahl", opt=jn), *([", ", f("test.months", "wahl", opt=[[1, "jeden Monat"], [3, "alle 3 Monate"], [6, "alle 6 Monate"], [12, "einmal im Jahr"]])] if c["test"]["on"] else []), "."),
            satz("Beim Weggehen auf offene Fenster hinweisen: ", f("depart.on", "wahl", opt=jn), ".")]


def dt(c: dict[str, Any]) -> list[dict[str, Any]]:
    a, jn = c["alarm"], [[True, "ja"], [False, "nein"]]
    return [satz("Der Preis kommt ", f("src", "wahl", opt=[["auto", "automatisch aus dem Haus"], ["tibber", "von Tibber"], ["sensor", "aus einem Fühler"], ["fix", "als Festpreis aus dem Haus"]]), "."),
            *([satz("Den Preis liefert ", f("sensor", "fuehler", rolle="preis", domains=["sensor"]), ".")] if c["src"] == "sensor" else []),
            satz("Als günstigste Zeit gelten ", f("win_h", "zahl", einheit="Std.", min=1, max=8, step=1), " am Stück."),
            satz("Bei billigem Strom melden: ", f("alarm.below.on", "wahl", opt=jn), *([", unter ", f("alarm.below.ct", "zahl", einheit="ct", min=-20, max=100, step=1)] if a["below"]["on"] else []), "."),
            satz("Bei teurem Strom melden: ", f("alarm.above.on", "wahl", opt=jn), *([", über ", f("alarm.above.ct", "zahl", einheit="ct", min=0, max=150, step=1)] if a["above"]["on"] else []), "."),
            satz("Bei negativen Preisen melden: ", f("alarm.neg.on", "wahl", opt=jn), "."),
            satz("Nachts still sein: ", f("alarm.quiet.on", "wahl", opt=jn), *([", von ", f("alarm.quiet.from", "zahl", einheit="Uhr", min=0, max=23, step=1), " bis ", f("alarm.quiet.to", "zahl", einheit="Uhr", min=0, max=23, step=1)] if a["quiet"]["on"] else []), ".")]


def sp(c: dict[str, Any]) -> list[dict[str, Any]]:
    out = [satz("Die Prognose kommt von ", f("src", "wahl", opt=[["forecast", "Forecast.Solar"], ["own", "der eigenen Berechnung"], ["sensor", "einem Fühler"]]), ".")]
    if c["src"] == "sensor":
        out.append(satz("Dieser Fühler liefert sie: ", f("fc_sensor", "fuehler", rolle="energie", domains=["sensor"]), "."))
    out.append(satz("Den echten Ertrag misst ", f("act", "fuehler", rolle="energie", domains=["sensor"]), "."))
    if c["act"]:
        out.append(satz("Er zählt ", f("mode", "wahl", opt=[["day", "jeden Tag ab null"], ["total", "immer weiter"]]), "."))
    out.append(satz("Die Prognose lernt aus dem echten Ertrag: ", f("corr", "wahl", opt=[[True, "ja"], [False, "nein"]]), "."))
    return out


def mu(c: dict[str, Any]) -> list[dict[str, Any]]:
    jn = [[True, "ja"], [False, "nein"]]
    out = [satz("Am Abend vorher wird um ", f("time", "zeit"), " Uhr erinnert, aufs Handy: ", *([f("push.on", "wahl", opt=jn)] if c["push"]["to"] else ["noch niemand gewählt (unter „Alle Felder“)"]), "."),
           satz("Am Morgen noch einmal erinnern: ", f("morning.on", "wahl", opt=jn), *([", um ", f("morning.time", "zeit"), " Uhr"] if c["morning"]["on"] else []), "."),
           satz("Ans Reinholen erinnern: ", f("back.on", "wahl", opt=jn), *([", um ", f("back.time", "zeit"), " Uhr"] if c["back"]["on"] else []), "."),
           satz("„Später“ heißt ", f("snooze", "wahl", opt=[[30, "30 Minuten"], [60, "eine Stunde"], [90, "90 Minuten"], [120, "2 Stunden"], [180, "3 Stunden"]]), ".")]
    return out


def ef(_c: dict[str, Any]) -> list[dict[str, Any]]:
    jn = [[True, "ja"], [False, "nein"]]
    return [satz("Der Fluss erscheint ", f("view", "wahl", opt=[["brett", "als Brett"], ["neu", "als Haus mit Umgebung"]]), ", bewegt mit ", f("fx", "wahl", opt=[["punkte", "Punkten"], ["teilchen", "Teilchen"]]), "."),
            satz("Die Kacheln sind ", f("shape", "wahl", opt=[["kachel", "eckig"], ["rund", "rund"]]), ", die Linien ", f("lines", "wahl", opt=[["mono", "einfarbig"], ["grad", "mit Farbverlauf"]]), "."),
            satz("Am Handy zeigt sich ", f("mobile", "wahl", opt=[["fluss", "der Fluss"], ["raster", "ein Raster"], ["brett", "das ganze Brett"]]), "."),
            satz("Unter dem Bild stehen die Werte von heute: ", f("today", "wahl", opt=jn), "."),
            satz("Farben für Farbenblinde: ", f("cvd", "wahl", opt=jn), ".")]


def ab(_c: dict[str, Any]) -> list[dict[str, Any]]:
    jn = [[True, "ja"], [False, "nein"]]
    out = [satz("Preise aus den Verträgen gelten für das ganze Haus: ", f("mirror", "wahl", opt=jn), ".")]
    for k, n, hi in (("strom", "Strom", 100000), ("gas", "Gas", 200000), ("wasser", "Wasser", 2000)):
        out.append(satz(f"Der Vergleich rechnet bei {n} mit ", f(f"verbrauch.{k}", "zahl", einheit="m³" if k == "wasser" else "kWh", min=1, max=hi, step=10 if k == "wasser" else 100), " im Jahr."))
    return out


# --------------------------------------------------------------------------- Modul 6 Rollläden: morgens und abends
def rb(c: dict[str, Any]) -> list[dict[str, Any]]:
    Z = c["zeiten"]
    A, U = Z["auf"], Z["ab"]
    auf = [f("zeiten.auf.art", "wahl", opt=[["hell", "wenn es hell wird"], ["zeit", "nach Uhrzeit"], ["nie", "nicht von selbst"]])]
    if A["art"] != "nie":
        n = "nicht vor " if A["art"] == "hell" else "um "
        auf += [f", Montag bis Freitag {n}", f("zeiten.auf.wk", "zeit"), f" Uhr, am Wochenende und an Feiertagen {n}", f("zeiten.auf.we", "zeit"), " Uhr"]
    ab = [f("zeiten.ab.art", "wahl", opt=[["dunkel", "wenn es dunkel wird"], ["zeit", "nach Uhrzeit"], ["nie", "nicht von selbst"]])]
    if U["art"] != "nie":
        ab += [", spätestens um " if U["art"] == "dunkel" else " um ", f("zeiten.ab.spaet", "zeit"), " Uhr"]
    out = [satz("Diese Zeiten ", f("zeiten.stufe", "wahl", opt=[["aus", "sind ausgeschaltet"], ["zeigen", "werden nur angezeigt"], ["steuern", "fahren deine Rollläden"]]), "."),
           satz("Öffnen: ", *auf, ".", kopf="Morgens"), satz("Schließen: ", *ab, ".", kopf="Abends")]
    aus, da = Z["aus"], {x["e"] for x in Z["aus"]}
    frei = [x for x in c["laeden"] if x["e"] not in da]
    for i, x in enumerate(aus):
        p = f"zeiten.aus.{i}."
        teile: list[Any] = [f(p + "e", "wahl", opt=[[y["e"], y["name"]] for y in c["laeden"] if y["e"] == x["e"] or y["e"] not in da]), " öffnet ",
                            f(p + "auf", "wahl", opt=[["haus", "wie das Haus"], ["hell", "wenn es hell wird"], ["zeit", "um"], ["nie", "nicht von selbst"]])]
        teile += [" ", f(p + "aufz", "zeit"), " Uhr"] if x["auf"] == "zeit" else []
        teile += [" und schließt ", f(p + "ab", "wahl", opt=[["haus", "wie das Haus"], ["dunkel", "wenn es dunkel wird"], ["zeit", "um"], ["nie", "nicht von selbst"]])]
        teile += [" ", f(p + "abz", "zeit"), " Uhr"] if x["ab"] == "zeit" else []
        out.append(satz(*teile, ". ", tat("Ausnahme entfernen", {"zeiten.aus": aus[:i] + aus[i + 1:]}), kopf="" if i else "Ausnahmen"))
    if frei:
        neu = {"zeiten.aus": [*aus, {"e": frei[0]["e"], "auf": "zeit", "aufz": "07:30", "ab": "zeit", "abz": "19:30"}]}
        out.append(satz("Noch eine Ausnahme " if aus else "Alle Rollläden folgen dem Haus. ", tat("Ausnahme dazu", neu), kopf="" if aus else "Ausnahmen"))
    return out


def rbh(c: dict[str, Any]) -> list[dict[str, Any]]:
    stufen = [["aus", "ist ausgeschaltet"], ["zeigen", "wird nur angezeigt"], ["steuern", "fährt deine Rollläden"]]
    return [satz("Der Hitzeschutz ", f("hitze.stufe", "wahl", opt=stufen), ".", kopf="Hitze"),
            satz("Wird es heute mindestens ", grad("hitze.ab", 18, 38), " warm, auf der Sonnenseite zu ", f("hitze.zu", "zahl", einheit="%", min=30, max=100, step=5), " schließen."),
            satz("Nur, wenn der Raum mindestens ", grad("hitze.raum", 15, 30, 0.5), " hat."),
            satz("Bei Wolken wieder öffnen, wenn die Sonne ", f("hitze.weg", "zahl", einheit="Minuten", min=10, max=120, step=5), " weg ist."),
            satz("Die Sonnenwärme ", f("waerme.stufe", "wahl", opt=[["aus", "wird nicht genutzt"], ["zeigen", "wird nur angezeigt"], ["steuern", "wird genutzt"]]), ".", kopf="Sonnenwärme"),
            satz("Bleibt es heute unter ", grad("waerme.unter", 0, 20), ", schließt die Sonnenseite erst, wenn die Sonne weg ist.")]


def rbh_vorlagen(_c: dict[str, Any]) -> list[dict[str, Any]]:
    v = lambda ab, zu: {"hitze.ab": ab, "hitze.zu": zu}  # noqa: E731
    return [{"k": "sanft", "name": "Sanft", "unter": "erst ab 28 °C", "symbol": "shutter", "werte": v(28, 70)}, {"k": "ausgewogen", "name": "Ausgewogen", "unter": "ab 25 °C, 70 %", "symbol": "sun", "werte": v(25, 70)},
            {"k": "kuehl", "name": "Kühl", "unter": "ab 22 °C, 85 %", "symbol": "flame", "werte": v(22, 85)}]


# --------------------------------------------------------------------------- Modul 1 Heizung
def fh_punkte(entries: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]] | None:
    """Heizplan eines Raums als Werktag und Wochenende; None, wenn sich einzelne Tage darin unterscheiden."""
    tag = {d: sorted(({"time": e["time"], "temp": float(e["temp"])} for e in entries if d in e["days"]), key=lambda x: x["time"]) for d in range(7)}
    if any(tag[d] != tag[0] for d in WK) or tag[5] != tag[6]:
        return None
    return {"wk": tag[0], "we": tag[5]}


def fh_eintraege(plan: dict[str, list[dict[str, Any]]], kuehler: float = 0) -> list[dict[str, Any]]:
    wk = [{**p, "temp": p["temp"] - kuehler} for p in plan["wk"]]
    we = [{**p, "temp": p["temp"] - kuehler} for p in plan["we"]]
    if wk == we:
        return [{"days": WK + WE, **p} for p in wk]
    return [{"days": WK, **p} for p in wk] + [{"days": WE, **p} for p in we]


def fh_abstand(plan: dict[str, Any] | None, haupt: dict[str, Any] | None) -> float | None:
    """Um wie viel Grad ist dieser Plan überall gleich kühler als der gemeinsame? None = ein anderer Plan."""
    if not plan or not haupt or not (plan["wk"] or plan["we"]):
        return None
    if any(len(plan[k]) != len(haupt[k]) for k in ("wk", "we")):
        return None
    d = {round(h["temp"] - p["temp"], 1) for k in ("wk", "we") for p, h in zip(plan[k], haupt[k])}
    if len(d) != 1 or any(p["time"] != h["time"] for k in ("wk", "we") for p, h in zip(plan[k], haupt[k])):
        return None
    return d.pop()


def fh_lesen(stand: dict[str, Any]) -> dict[str, Any]:
    """Aus den Räumen die gemeinsame Sicht: häufigster Plan (bei Gleichstand der wärmste) und wer ihm folgt."""
    R = {k: v for k, v in stand.items() if k.startswith("r:")}
    P = {k: fh_punkte(r["plan"]["entries"]) if r["plan"]["enabled"] else None for k, r in R.items()}
    kand = [p for p in P.values() if p and (p["wk"] or p["we"])]
    haupt = None
    if kand:
        def rang(p: dict[str, Any]) -> tuple[float, float]:
            temps = [x["temp"] for k in ("wk", "we") for x in p[k]]
            return sum(fh_abstand(q, p) is not None for q in kand), sum(temps) / len(temps)
        haupt = max(kand, key=rang)
    abst = {k: fh_abstand(p, haupt) for k, p in P.items()}
    verz = [r["delay"] for r in R.values()]
    raeume = []
    for k, r in R.items():
        a = abst[k]
        raeume.append({"id": k[2:], "name": r["name"], "an": a is not None, "kuehler": a or 0,
                       "unter": ("folgt dem Plan aus dem Satz" if not a else f"{text(abs(a), {'art': 'zahl', 'einheit': '°C'})} {'kühler' if a > 0 else 'wärmer'}, das bleibt so") if a is not None
                       else "eigener Plan" if r["plan"]["enabled"] else "kein Heizplan"})
    return {"plan": copy.deepcopy(haupt) or {"wk": [], "we": []}, "weg": stand["weg"], "delay": max(set(verz), key=verz.count) / 60 if verz else 1,
            "wahl": [x["id"] for x in raeume if x["an"]], "raeume": raeume}


def fh(c: dict[str, Any]) -> list[dict[str, Any]]:
    gleich = c["plan"]["wk"] == c["plan"]["we"] and bool(c["plan"]["wk"])
    out: list[dict[str, Any]] = []
    for k, kopf in ((("wk", "Täglich"),) if gleich else (("wk", "Montag bis Freitag"), ("we", "Am Wochenende"))):
        L = c["plan"][k]
        teile: list[Any] = []
        for i, _p in enumerate(L):
            teile += [", ab " if i else "Ab ", f(f"plan.{k}.{i}.time", "zeit"), " " if i else " sind es ", grad(f"plan.{k}.{i}.temp", 5, 30, 0.5)]
            if len(L) > 1:
                teile.append(tat("Schaltpunkt entfernen", {f"plan.{x}": L[:i] + L[i + 1:] for x in (("wk", "we") if gleich else (k,))}))
        if len(L) < 8:
            neu = sorted([*L, {"time": "12:00", "temp": L[0]["temp"] if L else 21.0}], key=lambda x: x["time"])
            teile.append(tat("Schaltpunkt dazu", {f"plan.{x}": neu for x in (("wk", "we") if gleich else (k,))}))
        out.append(satz(*(teile if L else ["Noch kein Heizplan. ", *teile]), kopf=kopf))
    if gleich:
        out[0]["teile"].append(tat("Wochenende anders", {"plan.we": [{**p, "temp": p["temp"]} for p in c["plan"]["we"][:-1]] + [{**c["plan"]["we"][-1], "time": _spaeter(c["plan"]["we"][-1]["time"])}]}))
    out += [satz("Ist niemand da, sind es ", grad("weg", 5, 25, 0.5), "."),
            satz("Steht ein Fenster länger als ", f("delay", "zahl", einheit="Min.", min=0, max=30, step=0.5), " offen, pausiert die Heizung.")]
    return out


def _spaeter(t: str) -> str:
    return _hm(min(_min(t) + 30, 1439))


def fh_gleich(alt: dict[str, Any], werte: dict[str, Any]) -> dict[str, Any]:
    """Gilt der Plan jeden Tag (auch nach Vorlage oder neuem Schaltpunkt), ändert ein Feld aus „Täglich“ auch das Wochenende."""
    mitte = anwenden(alt, {p: v for p, v in werte.items() if p in ("plan.wk", "plan.we")})["plan"]
    if mitte["wk"] != mitte["we"]:
        return werte
    out = dict(werte)
    for p, v in werte.items():
        if p.startswith("plan.wk."):
            out.setdefault(p.replace("plan.wk.", "plan.we.", 1), v)
    return out


def fh_vorlagen(_c: dict[str, Any]) -> list[dict[str, Any]]:
    def v(k: str, name: str, unter: str, sym: str, p: list[tuple[str, float]], weg: float) -> dict[str, Any]:
        L = [{"time": a, "temp": float(b)} for a, b in p]
        return {"k": k, "name": name, "unter": unter, "symbol": sym, "werte": {"plan.wk": L, "plan.we": copy.deepcopy(L), "weg": weg}}
    return [v("komfort", "Komfort", "22 °C, nachts 19", "radiator", [("06:00", 22), ("23:00", 19)], 18.0),
            v("ausgewogen", "Ausgewogen", "21 °C, nachts 18", "house", [("06:00", 21), ("22:00", 18)], 16.0),
            v("sparen", "Sparen", "20 °C, nachts 17", "price", [("06:00", 20), ("08:00", 17), ("16:00", 20), ("22:00", 17)], 15.0)]


def fh_schreiben(sicht: dict[str, Any], stand: dict[str, Any], alt: dict[str, Any]) -> dict[str, Any]:
    """Neue Sicht auf die angekreuzten Räume verteilen. Räume ohne Häkchen bleiben, wie sie sind."""
    out = copy.deepcopy(stand)
    out["weg"] = float(sicht["weg"])
    plan_neu = sicht["plan"] != alt["plan"]
    vorher = set(alt["wahl"])
    for r in alt["raeume"]:
        k = f"r:{r['id']}"
        if r["id"] not in sicht["wahl"] or k not in out:
            continue
        if plan_neu or r["id"] not in vorher:   # neu angekreuzt: bekommt den gemeinsamen Plan
            out[k]["plan"] = {**out[k]["plan"], "enabled": bool(sicht["plan"]["wk"] or sicht["plan"]["we"]), "entries": fh_eintraege(sicht["plan"], r["kuehler"])}
        if sicht["delay"] != alt["delay"]:
            out[k]["delay"] = int(round(float(sicht["delay"]) * 60))
    return out


# --------------------------------------------------------------------------- Prüfen
def _min(t: Any) -> int:
    h, m = str(t).split(":")
    return int(h) * 60 + int(m)


def pruefe(modul: str, cfg: dict[str, Any]) -> list[str]:
    """Hinweise, warum sich dieser Stand nicht speichern lässt."""
    out: list[str] = []
    if modul == "ww":
        for p, n in (("heat.wd", "Speicher Montag bis Freitag"), ("heat.we", "Speicher am Wochenende"), ("circ.wd", "Zirkulation Montag bis Freitag"), ("circ.we", "Zirkulation am Wochenende")):
            L = sorted(hole(cfg, p) or [], key=lambda w: _min(w["from"]))
            if any(_min(w["to"]) <= _min(w["from"]) for w in L):
                out.append(f"{n}: Das Ende muss nach dem Beginn liegen.")
            elif any(_min(b["from"]) < _min(a["to"]) for a, b in zip(L, L[1:])):
                out.append(f"{n}: Zwei Zeiten überschneiden sich.")
    if modul == "fh":
        for k, n in (("wk", "Montag bis Freitag"), ("we", "Am Wochenende")):
            z = [p["time"] for p in cfg["plan"][k]]
            if len(set(z)) != len(z):
                out.append(f"{n}: Zwei Schaltpunkte haben dieselbe Uhrzeit.")
        if bool(cfg["plan"]["wk"]) != bool(cfg["plan"]["we"]):
            out.append("Der Heizplan braucht Zeiten für alle Tage.")
    if modul == "rb":
        n = {x["e"]: x["name"] for x in cfg["laeden"]}
        if len({x["e"] for x in cfg["zeiten"]["aus"]}) != len(cfg["zeiten"]["aus"]):
            out.append("Ein Rollladen kann nur eine Ausnahme haben.")
        out += [f"{n.get(x['e'], 'Ausnahme')}: Öffnen muss vor dem Schließen liegen." for x in cfg["zeiten"]["aus"] if x["auf"] == x["ab"] == "zeit" and _min(x["aufz"]) >= _min(x["abz"])]
        if cfg["zeiten"]["auf"]["art"] != "nie" and cfg["zeiten"]["ab"]["art"] != "nie" and max(_min(cfg["zeiten"]["auf"][k]) for k in ("wk", "we")) >= _min(cfg["zeiten"]["ab"]["spaet"]):
            out.append("Öffnen muss vor dem Schließen liegen.")
    return out


def feld_ok(feld: dict[str, Any], v: Any) -> bool:
    a = feld["art"]
    if a == "zeit":
        try:
            h, m = str(v).split(":")
            return len(m) == 2 and 0 <= int(h) <= 23 and 0 <= int(m) <= 59
        except ValueError:
            return False
    if a == "zahl":
        return isinstance(v, (int, float)) and not isinstance(v, bool) and feld["min"] <= v <= feld["max"]
    if a == "wahl":
        return any(w == v and type(w) is type(v) for w, _ in feld["opt"])
    return isinstance(v, str) and (v == "" or v.split(".")[0] in feld["domains"])


# --------------------------------------------------------------------------- Folgen
def _stufen_ww(L: list[dict[str, Any]], low: float) -> list[tuple[int, float]]:
    out = [(0, float(low))]
    for w in sorted(L, key=lambda x: _min(x["from"])):
        out += [(_min(w["from"]), float(w["temp"])), (_min(w["to"]), float(low))]
    return out


def _stufen_fh(L: list[dict[str, Any]]) -> list[tuple[int, float]]:
    if not L:
        return []
    S = sorted(L, key=lambda x: x["time"])
    return [(0, float(S[-1]["temp"])), *((_min(p["time"]), float(p["temp"])) for p in S)]


def mittel(stufen: list[tuple[int, float]]) -> float:
    s = 0.0
    for i, (m, t) in enumerate(stufen):
        s += t * ((stufen[i + 1][0] if i + 1 < len(stufen) else 1440) - m)
    return s / 1440


def folgen(modul: str, alt: dict[str, Any], neu: dict[str, Any]) -> dict[str, Any]:
    """Tageskurve (Soll vorher und nachher) und geschätzte Folge. Nur, was sich ohne erfundene Messwerte sagen lässt."""
    if modul == "ww":
        A, B = _stufen_ww(alt["heat"]["wd"], alt["heat"]["low"]), _stufen_ww(neu["heat"]["wd"], neu["heat"]["low"])
        d = (mittel(B) * 5 + mittel(_stufen_ww(neu["heat"]["we"], neu["heat"]["low"])) * 2 - mittel(A) * 5 - mittel(_stufen_ww(alt["heat"]["we"], alt["heat"]["low"])) * 2) / 7
        # Wärmeverlust eines Speichers der Klasse C: 16,66 + 8,33 · V^0,4 Watt bei 45 K Unterschied
        kwh = d / 45 * (16.66 + 8.33 * neu["size"] ** 0.4) * 24 / 1000
        t = "" if abs(kwh) < 0.02 else f"Etwa {text(round(abs(kwh), 2 if abs(kwh) < 0.1 else 1), {'art': 'zahl'})} kWh {'mehr' if kwh > 0 else 'weniger'} Wärmeverlust am Tag (geschätzt nach Speichergröße)."
        return {"alt": A, "neu": B, "text": t, "einheit": "°C"}
    if modul == "fh":
        A, B = _stufen_fh(alt["plan"]["wk"]), _stufen_fh(neu["plan"]["wk"])
        if not B:
            return {}
        t = ""
        if A:
            d = (mittel(B) * 5 + mittel(_stufen_fh(neu["plan"]["we"])) * 2 - mittel(A) * 5 - mittel(_stufen_fh(alt["plan"]["we"])) * 2) / 7
            if abs(d) >= 0.1:
                t = f"Im Schnitt {text(round(abs(d), 1), {'art': 'zahl'})} °C {'wärmer' if d > 0 else 'kühler'}, das sind grob {max(1, round(abs(d) * 6))} % {'mehr' if d > 0 else 'weniger'} Heizenergie."
        return {"alt": A, "neu": B, "text": t, "einheit": "°C"}
    if modul == "ev":
        return {"text": ev_folge(neu)}
    return {}


SAETZE = {"fh": fh, "ww": ww, "ev": ev, "wx": wx, "en": en, "gs": gs, "sf": sf, "dt": dt, "sp": sp, "mu": mu, "ef": ef, "abrechnung": ab, "rb": rb, "rbh": rbh}
HINWEISE = {"ev": ev_hinweise}
VORLAGEN = {"fh": fh_vorlagen, "ww": ww_vorlagen, "ev": ev_vorlagen, "wx": wx_vorlagen, "rbh": rbh_vorlagen}
TITEL = {"fh": "Heizung", "ww": "Warmwasser", "ev": "E-Auto", "wx": "Wetter-Warnungen", "en": "Energie", "gs": "Gerätestrom", "sf": "Sicherheit", "dt": "Stromtarif", "sp": "Solar-Prognose",
         "mu": "Müllabfuhr", "ef": "Hausfluss", "abrechnung": "Abrechnungen", "rb": "Morgens und abends", "rbh": "Hitze und Sonne"}


def passt(cfg: dict[str, Any], v: dict[str, Any]) -> bool:
    return all(hole(cfg, p) == w for p, w in v["werte"].items())


def bauen(modul: str, alt: dict[str, Any], werte: dict[str, Any]) -> tuple[dict[str, Any], list[str]]:
    """Entwurf aus gespeichertem Stand und Änderungen, dazu Fehler. Erlaubt sind nur Felder, die in den Sätzen oder Vorlagen stehen."""
    if modul == "fh":
        werte = fh_gleich(alt, werte)
    neu = anwenden(alt, werte)
    fehler = pruefe(modul, neu)
    felder = {t["p"]: t for c in (alt, neu) for s in SAETZE[modul](c) for t in s["teile"] if isinstance(t, dict) and "p" in t}
    erlaubt = {p for c in (alt, neu) for v in VORLAGEN.get(modul, lambda _c: [])(c) for p in v["werte"]}
    erlaubt |= {p for c in (alt, neu) for s in SAETZE[modul](c) for t in s["teile"] if isinstance(t, dict) and "tat" in t for p in t["werte"]}
    for p, v in werte.items():
        if p in felder:
            if not feld_ok(felder[p], hole(neu, p)):
                fd = felder[p]
                fehler.append(f"Erlaubt sind {text(fd['min'], fd)} bis {text(fd['max'], fd)}." if fd["art"] == "zahl" else "Dieser Wert passt hier nicht.")
        elif p in erlaubt or (modul == "fh" and (p == "wahl" or p.startswith("plan.we."))):
            if p == "wahl" and not (isinstance(v, list) and all(isinstance(x, str) for x in v)):
                fehler.append("Raum-Auswahl nicht lesbar.")
        else:
            fehler.append(f"Unbekanntes Feld {p}")
    return neu, list(dict.fromkeys(fehler))


def sicht(modul: str, alt: dict[str, Any], werte: dict[str, Any]) -> dict[str, Any]:
    """Alles, was das Blatt zeigt."""
    neu, fehler = bauen(modul, alt, werte)
    A, B = fuelle(alt, SAETZE[modul](alt)), fuelle(neu, SAETZE[modul](neu), alt)
    out: dict[str, Any] = {"modul": modul, "titel": TITEL[modul] if modul in ("rb", "rbh") else f"{TITEL[modul]} einstellen", "saetze": B, "fehler": fehler, "geaendert": {**neu, "fzg": 0} != {**alt, "fzg": 0}, "neu": unterschied(A, B),
                           "vorlagen": [{**v, "an": passt(neu, v)} for v in VORLAGEN[modul](neu)] if modul in VORLAGEN else [], "folgen": folgen(modul, alt, neu),
                           "hinweise": HINWEISE[modul](neu) if modul in HINWEISE else []}
    if modul == "fh":
        vorher = set(alt["wahl"])
        out["raeume"] = [{**r, "an": r["id"] in neu["wahl"], "unter": r["unter"] if (r["id"] in neu["wahl"]) == (r["id"] in vorher) else "bekommt den Plan aus dem Satz" if r["id"] in neu["wahl"] else "bleibt, wie er ist"} for r in alt["raeume"]]
        plan = neu["plan"] != alt["plan"]
        out["anzahl"] = len([r for r in alt["raeume"] if r["id"] in neu["wahl"] and (plan or r["id"] not in vorher)])
    return out
