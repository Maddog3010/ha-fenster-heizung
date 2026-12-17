"""Modul 19 Hausfluss v1.2 – Fluss-Rechner (rein, ohne Home Assistant, damit sich alles testen lässt).

Bisher hat das Dashboard die Flüsse bei jedem Sensor-Wechsel selbst gerechnet. Das war unruhig (Flackern zwischen 0 und ein paar Watt)
und hat den Browser belastet. Der Rechner hier läuft im Backend, glättet die Werte und liefert fertige Flüsse; das Dashboard zeichnet nur noch.

Regeln – genau wie bisher im Dashboard (`_efxNodeW`, `_efxCalc`, `_efxMix`):
  Leistung einer Kachel in W: positiv = zur Kachel, negativ = ins Haus.
  Hausverbrauch = Zufluss (Solar, Netzbezug, Akku entladen) minus Abfluss (Einspeisung, Akku laden); Verbraucher-Kacheln gehören zum Haus.
  Herkunft: Einspeisung und Akku-Laden kommen zuerst aus Solar.

Neu in v1.2:
  B3  Glättung (gleitender Mittelwert, ca. 10 s) und Hysterese: eine Linie erscheint ab 30 W und verschwindet erst unter 15 W.
  B2  Bilanz-Prüfung: weicht die Rechnung länger als zwei Minuten ab, kommt ein Hinweis – mit Vorschlag, welches Vorzeichen zu verdrehen ist.
  B1  Fertige Flüsse (von → nach, W) für Dashboard, Zeitreise und andere Module.
"""
from __future__ import annotations

import math
import re
from typing import Any, Callable

FLOWS = ("consume", "supply", "both", "split")
HYST_ON = 30.0          # W: ab hier gilt eine Kachel als aktiv
HYST_OFF = 15.0         # W: darunter wieder ruhend
TAU_S = 5.0             # Zeitkonstante der Glättung; nach ca. 10 s ist ein Sprung zu rund 85 % angekommen
BILANZ_MIN_W = 150.0    # kleinere Abweichungen zählen nie
BILANZ_REL = 0.10       # und nie weniger als 10 % der größeren Seite
BILANZ_SEIT_S = 120.0   # Abweichung muss so lange anhalten, bevor ein Hinweis kommt
BILANZ_TEXT = {
    "minus": "Rechnerisch fließt mehr aus dem Haus ab, als hineinkommt.",
    "verbraucher": "Die Verbraucher-Kacheln zusammen brauchen mehr, als das Haus verbraucht.",
    "sensor": "Der Hausverbrauch-Sensor weicht von der Rechnung aus den Kacheln ab.",
}

_RX_PV = re.compile(r"pvroof|balcony|forecast|sonne|solar|☀|🌤|\bpv\b|balkon|photovolt")
_RX_BAT = re.compile(r"battery|akku|🔋|batter|speicher")
_RX_NET = re.compile(r"grid|netz|strommast|bezug|einspeis")


class Leser:
    """Liest Sensoren in Watt. `w(eid)` gibt None zurück, wenn der Sensor fehlt oder „nicht verfügbar“ meldet; `unit(eid)` die Einheit."""

    def __init__(self, w: Callable[[str], float | None], unit: Callable[[str], str] | None = None) -> None:
        self.w = w
        self.unit = unit or (lambda _e: "")


# --------------------------------------------------------------------------- Kachel → Leistung
def power_id(n: dict[str, Any], leser: Leser) -> str:
    """Welcher Sensor steuert die Linie? Leer = „Unten“, wenn das eine Leistung in W oder kW ist (wie im Dashboard)."""
    if n.get("power"):
        return str(n["power"])
    b = n.get("bottom")
    return str(b) if b and re.match(r"^k?W$", leser.unit(str(b)) or "", re.I) else ""


def ids_of(n: dict[str, Any], leser: Leser) -> list[str]:
    """Alle Leistungssensoren einer Kachel (für „keine Daten“)."""
    if n.get("flow") == "split":
        return [e for e in (n.get("power_to_node"), n.get("power_to_house")) if e]
    if n.get("group"):
        return list(n["group"])
    p = power_id(n, leser)
    return [p] if p else []


def no_data(n: dict[str, Any], leser: Leser) -> bool:
    ids = ids_of(n, leser)
    return bool(ids) and all(leser.w(e) is None for e in ids)


def node_w(n: dict[str, Any], leser: Leser) -> float:
    """Leistung einer Kachel in W: positiv = zur Kachel, negativ = ins Haus. Fehlende Werte zählen als 0."""
    flow = n.get("flow", "consume")
    grp = n.get("group") or []
    if grp and flow != "split":
        s = sum(abs(v) for v in (leser.w(e) for e in grp) if v is not None)
        return -s if flow == "supply" else s
    if flow == "split":
        a, b = leser.w(n.get("power_to_node") or ""), leser.w(n.get("power_to_house") or "")
        return (abs(a) if a is not None else 0.0) - (abs(b) if b is not None else 0.0)
    v = leser.w(power_id(n, leser))
    if v is None:
        return 0.0
    if flow == "supply":
        return -abs(v)
    if flow == "consume":
        return abs(v)
    return -v if n.get("invert") else v


def kind(n: dict[str, Any]) -> str:
    """Was die Kachel ist, für die Herkunft: pv, bat, net oder oth (wie im Dashboard)."""
    t = f"{n.get('image') or ''} {n.get('image_alt') or ''} {n.get('name') or ''}".lower()
    if _RX_PV.search(t):
        return "pv"
    if _RX_BAT.search(t):
        return "bat"
    if _RX_NET.search(t):
        return "net"
    return "oth"


# --------------------------------------------------------------------------- Verknüpfung mit den Haus-Werten (B5)
LINKS = ("pv", "pv2", "grid", "bat", "bat2", "bat3", "bat4")  # bat2 … = weitere Speicher (energy.bats, Kennung b2 …)


def resolve_link(n: dict[str, Any], en: dict[str, Any]) -> dict[str, Any]:
    """Kachel mit `link`: die Sensoren kommen aus Einstellungen → Haus → Energiequellen (`en`), nicht aus der Kachel.
    Ist dort nichts gewählt, bleiben die eigenen Sensoren der Kachel – es geht also nie etwas verloren."""
    link = n.get("link")
    if link not in LINKS or not isinstance(en, dict):
        return n
    ent = en.get("ent") if isinstance(en.get("ent"), dict) else {}
    out = dict(n)
    if link in ("pv", "pv2"):
        if ent.get(link):
            out["power"], out["flow"] = ent[link], "supply"
    elif link == "grid":
        if ent.get("grid"):
            out["power"], out["flow"], out["invert"] = ent["grid"], "both", en.get("sign") == "import"
    elif link == "bat":
        if en.get("bmode") == "two":
            if ent.get("bchg") or ent.get("bdis"):
                out.update({"flow": "split", "power": "", "power_to_node": ent.get("bchg", ""), "power_to_house": ent.get("bdis", "")})
        elif ent.get("bat"):
            out.update({"flow": "both", "power": ent["bat"], "invert": en.get("bsign", "charge") != "charge"})
    else:  # bat2 bis bat4
        b = next((x for x in en.get("bats") or [] if isinstance(x, dict) and x.get("id") == "b" + link[-1]), None)
        if b and b.get("mode") == "two":
            if b.get("bchg") or b.get("bdis"):
                out.update({"flow": "split", "power": "", "power_to_node": b.get("bchg", ""), "power_to_house": b.get("bdis", "")})
        elif b and b.get("bat"):
            out.update({"flow": "both", "power": b["bat"], "invert": b.get("sign", "charge") != "charge"})
    return out


# --------------------------------------------------------------------------- Haus und Herkunft
def calc(ws: dict[str, float], nodes: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Hausverbrauch aus den (geglätteten) Leistungen. `total` und `rest` nie unter 0, `raw` zeigt den echten Wert."""
    total = cons = 0.0
    bidir = src = False
    for p, n in nodes.items():
        w = ws.get(p, 0.0)
        if n.get("flow") == "consume":
            cons += abs(w)
            continue
        if n.get("flow") in ("both", "split"):
            bidir = True
        else:
            src = True
        total += -w
    return {"raw": total, "total": max(0.0, total), "rest": max(0.0, total - cons), "cons": cons, "bidir": bidir, "src": src}


def mix(ws: dict[str, float], nodes: dict[str, dict[str, Any]]) -> dict[str, float]:
    """Woher der Strom im Haus kommt: pv, bat, net, oth in W und `tot`."""
    m = {"pv": 0.0, "bat": 0.0, "net": 0.0, "oth": 0.0}
    out = 0.0
    for p, n in nodes.items():
        if n.get("flow") == "consume":
            continue
        w = ws.get(p, 0.0)
        if w < 0:
            m[kind(n)] += -w
        else:
            out += w
    # Mehrere Speicher: Lädt einer den anderen, kommt dieser Teil nicht im Haus an
    lad = sum(w for p, n in nodes.items() if n.get("flow") != "consume" and kind(n) == "bat" and (w := ws.get(p, 0.0)) > 0)
    um = min(m["bat"], lad)
    m["bat"] -= um
    out -= um
    take = min(m["pv"], out)
    m["pv"] -= take
    out -= take
    if out > 0:
        m["oth"] = max(0.0, m["oth"] - out)
    m["tot"] = m["pv"] + m["bat"] + m["net"] + m["oth"]
    return m


def quoten(ws: dict[str, float], nodes: dict[str, dict[str, Any]]) -> dict[str, float | None]:
    """Autarkie und Eigenverbrauch jetzt in Prozent (None, wenn nichts fließt)."""
    mx = mix(ws, nodes)
    aut = round(100.0 * (mx["pv"] + mx["bat"]) / mx["tot"], 1) if mx["tot"] > 1 else None
    pv_tot = -sum(ws.get(p, 0.0) for p, n in nodes.items() if n.get("flow") == "supply" and kind(n) == "pv" and ws.get(p, 0.0) < 0)
    exp = sum(ws.get(p, 0.0) for p, n in nodes.items() if n.get("flow") in ("both", "split") and kind(n) == "net" and ws.get(p, 0.0) > 0)
    eig = round(100.0 * max(0.0, pv_tot - exp) / pv_tot, 1) if pv_tot > 1 else None
    return {"autarkie": aut, "eigen": eig}


def fluesse(ws: dict[str, float], nodes: dict[str, dict[str, Any]], on: dict[str, bool]) -> list[dict[str, Any]]:
    """Fertige Flüsse: Quellen → Haus und Haus → Verbraucher. Nur aktive Kacheln, Betrag in W."""
    out: list[dict[str, Any]] = []
    for p, n in nodes.items():
        w = ws.get(p, 0.0)
        if not on.get(p):
            continue
        if w < 0:
            out.append({"von": p, "nach": "haus", "w": round(-w, 1), "art": kind(n)})
        else:
            out.append({"von": "haus", "nach": p, "w": round(w, 1), "art": kind(n)})
    return out


# --------------------------------------------------------------------------- Glättung und Hysterese
class Glaetter:
    """Gleitender Mittelwert (exponentiell) mit Hysterese je Schlüssel. Ein Neustart beginnt mit dem ersten Wert, ohne Einschwingen."""

    def __init__(self, tau: float = TAU_S) -> None:
        self.tau = tau
        self.w: dict[str, float] = {}
        self.on: dict[str, bool] = {}

    def schritt(self, key: str, raw: float, dt: float) -> tuple[float, bool]:
        prev = self.w.get(key)
        if prev is None or dt <= 0 or dt > 120:
            s = raw  # erster Wert oder lange Pause (Neustart): nicht nachziehen
        else:
            a = 1.0 - math.exp(-dt / self.tau)
            s = prev + a * (raw - prev)
        self.w[key] = s
        was = self.on.get(key, False)
        on = abs(s) >= (HYST_OFF if was else HYST_ON)
        self.on[key] = on
        return s, on

    def vergiss(self, keep: set[str]) -> None:
        for d in (self.w, self.on):
            for k in [k for k in d if k not in keep]:
                del d[k]


# --------------------------------------------------------------------------- Bilanz-Prüfung (B2)
def _toleranz(a: float, b: float) -> float:
    return max(BILANZ_MIN_W, BILANZ_REL * max(abs(a), abs(b)))


def abweichung(ws: dict[str, float], nodes: dict[str, dict[str, Any]], haus_w: float | None) -> tuple[str, float]:
    """(Art, Abweichung in W) oder ("", 0). Art: minus · verbraucher · sensor."""
    c = calc(ws, nodes)
    if c["raw"] < -_toleranz(c["raw"], 0.0):
        return "minus", round(-c["raw"], 1)
    if haus_w is not None and c["src"]:
        d = c["raw"] - haus_w
        if abs(d) > _toleranz(c["raw"], haus_w):
            return "sensor", round(d, 1)
    if (c["src"] or c["bidir"]) and c["cons"] > c["total"] + _toleranz(c["cons"], c["total"]):
        return "verbraucher", round(c["cons"] - c["total"], 1)
    return "", 0.0


def vorschlag(ws: dict[str, float], nodes: dict[str, dict[str, Any]], haus_w: float | None) -> dict[str, Any] | None:
    """Welche Kachel mit „Beides“ würde die Bilanz beheben, wenn man ihr Vorzeichen umkehrt? Nur wenn genau eine das schafft."""
    treffer = []
    for p, n in nodes.items():
        if n.get("flow") != "both" or abs(ws.get(p, 0.0)) < HYST_ON:
            continue
        t = dict(ws)
        t[p] = -ws[p]
        if not abweichung(t, nodes, haus_w)[0]:
            treffer.append(p)
    return {"pos": treffer[0], "invert": not nodes[treffer[0]].get("invert")} if len(treffer) == 1 else None


class Bilanz:
    """Merkt sich, wie lange die Abweichung schon anhält; der Hinweis erscheint erst nach BILANZ_SEIT_S und verschwindet nach der Hälfte der Ruhe."""

    def __init__(self) -> None:
        self.seit: float | None = None
        self.ruhe: float | None = None
        self.hinweis: dict[str, Any] | None = None

    def schritt(self, jetzt: float, ws: dict[str, float], nodes: dict[str, dict[str, Any]], haus_w: float | None) -> dict[str, Any]:
        art, diff = abweichung(ws, nodes, haus_w)
        if art:
            self.ruhe = None
            if self.seit is None:
                self.seit = jetzt
            if jetzt - self.seit >= BILANZ_SEIT_S:
                self.hinweis = {"art": art, "diff": diff, "text": BILANZ_TEXT[art], "fix": vorschlag(ws, nodes, haus_w) if art in ("minus", "sensor") else None}
        else:
            self.seit = None
            if self.hinweis is not None:
                if self.ruhe is None:
                    self.ruhe = jetzt
                if jetzt - self.ruhe >= BILANZ_SEIT_S / 2:
                    self.hinweis = None
                    self.ruhe = None
        return {"ok": self.hinweis is None, "hinweis": self.hinweis}


# --------------------------------------------------------------------------- Alles zusammen
class Rechner:
    """Ein Takt: Rohwerte lesen, glätten, Haus und Herkunft rechnen, Bilanz prüfen. Ohne Home Assistant; `leser` liefert die Sensoren."""

    def __init__(self) -> None:
        self.g = Glaetter()
        self.b = Bilanz()
        self._t: float | None = None

    def takt(self, jetzt: float, nodes: dict[str, dict[str, Any]], hub: dict[str, Any], leser: Leser) -> dict[str, Any]:
        dt = 0.0 if self._t is None else jetzt - self._t
        self._t = jetzt
        self.g.vergiss(set(nodes))
        ws: dict[str, float] = {}
        on: dict[str, bool] = {}
        nd: dict[str, bool] = {}
        for p, n in nodes.items():
            ws[p], on[p] = self.g.schritt(p, node_w(n, leser), dt)
            nd[p] = no_data(n, leser)
            if nd[p]:
                on[p] = False
        c = calc(ws, nodes)
        hb = str(hub.get("bottom") or "")
        hub_w = leser.w(hb) if hb and re.match(r"^k?W$", leser.unit(hb) or "", re.I) else None
        bil = self.b.schritt(jetzt, ws, nodes, hub_w)
        mx = mix(ws, nodes)
        return {
            "ok": bool(nodes),
            "ts": round(jetzt, 1),
            "hub": {"w": round(c["rest"] if hub.get("calc") == "rest" else c["total"], 1), "total": round(c["total"], 1), "rest": round(c["rest"], 1), "raw": round(c["raw"], 1)},
            "mix": {k: round(v, 1) for k, v in mx.items()},
            "n": {p: {"w": round(ws[p], 1), "on": on[p], "nd": nd[p]} for p in nodes},
            "fluesse": fluesse(ws, nodes, on),
            "quote": quoten(ws, nodes),
            "bilanz": bil,
        }


def preis_stufe(ct: float | None, tag: list[float]) -> str | None:
    """günstig / mittel / teuer: Rang des Preises unter den Stundenpreisen des Tages (untere / mittlere / obere Drittel).
    Ohne schwankende Preise (weniger als 6 Werte oder fast gleich) gibt es keine Stufe – ein fester Tarif wird nicht eingefärbt."""
    vals = sorted(v for v in tag if v is not None)
    if ct is None or len(vals) < 6 or vals[-1] - vals[0] < 0.5:
        return None
    rang = sum(1 for v in vals if v < ct) / len(vals)
    return "guenstig" if rang < 1 / 3 else "teuer" if rang >= 2 / 3 else "mittel"


def auto_ansicht(mode: str | None, car: int | None) -> dict[str, Any] | None:
    """Ladeart fürs Auto-Symbol: art = sonne / sonne_netz / voll / aus, dazu laedt und fertig. Ohne Auto am Kabel (car nicht 2/3/4) nichts."""
    if car not in (2, 3, 4):
        return None
    art = {"pv": "sonne", "minpv": "sonne_netz", "now": "voll"}.get(mode or "", "aus")
    return {"art": art, "laedt": car == 2, "fertig": car == 4}


def gleich(a: dict[str, Any] | None, b: dict[str, Any] | None) -> bool:
    """Gleich genug, um nicht neu zu senden: Zeitstempel ignorieren, Leistungen auf 5 W gerundet verglichen."""
    if not a or not b:
        return False

    def f(s: dict[str, Any]) -> Any:
        return (
            s.get("ok"), round(s["hub"]["w"] / 5), tuple(sorted((p, round(v["w"] / 5), v["on"], v["nd"]) for p, v in s["n"].items())),
            tuple(round(s["mix"][k] / 5) for k in ("pv", "bat", "net", "oth")), s["bilanz"]["ok"], (s["bilanz"].get("hinweis") or {}).get("art"),
            (s.get("preis") or {}).get("stufe"), (s.get("auto") or {}).get("art"), (s.get("auto") or {}).get("laedt"),
        )

    return f(a) == f(b)
