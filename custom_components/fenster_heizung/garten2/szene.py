"""Szene des neuen Gartens (Modul 10): zeichnet den Garten aus dem Datenmodell mit der Konzept-Bibliothek (``szene_lib``).

Reine Python-Funktion ohne Home-Assistant-Importe. ``render`` bekommt den geprüften Garten, den Katalog, die Jahreszeit und den
Zustand der Zonen und liefert ein SVG. Die Bibliothek zeichnet in Schrägansicht und kennt keine Drehung. Bei 90 und 270 Grad werden
Breite und Tiefe vertauscht, sonst bleibt die Drehung der Plan-Ansicht vorbehalten.
"""
from __future__ import annotations

import html
import math
from typing import Any, Callable

from . import szene_lib as L

SEASONS = {"fruehling": "spring", "sommer": "summer", "herbst": "autumn", "winter": "winter"}
RING_COL = {"run": "#2f9bff", "ok": "#2fbf71", "wait": "#e0a82e", "bad": "#ef5350", "frei": "#8796a5"}

# Flächen werden zuerst gezeichnet (Boden), alles andere von hinten nach vorn
FLAECHEN = {"gemuesefeld", "blumenbeet", "kraeuterspirale", "rasen", "erdbeerbeet", "kartoffelbeet", "kraeuterbeet", "staudenbeet",
            "wildblumenwiese", "felsengarten", "moorbeet", "weg", "kies", "trittsteine", "pflaster", "teich"}

Fn = Callable[[dict[str, Any], dict[str, Any]], str]

# Höhe der Erde in Beeten, auf der die Tropfschläuche aus der Großansicht liegen
INNEN_Z = {"hochbeet": 0.82, "fruehbeet": 0.5, "gemuesefeld": 0.28, "erdbeerbeet": 0.28, "kartoffelbeet": 0.28, "kraeuterbeet": 0.28,
           "moorbeet": 0.28, "staudenbeet": 0.06, "blumenbeet": 0.06}


def _reihen(e: dict[str, Any], s: dict[str, Any]) -> str:
    """Tropfschläuche aus der Verlegung (``innen``) auf dem Beet in der normalen Szene."""
    x, y, w, d, *_ = _geo(e)
    n, z = int(e["innen"].get("reihen", 1)), INNEN_Z[e["typ"]]
    if s.get("snow") or n < 1:
        return ""
    out = ""
    for i in range(n):
        if w >= d:
            ly = y + d * (i + 0.5) / n
            pts = [(x + 0.15, ly), (x + w - 0.15, ly)]
        else:
            lx = x + w * (i + 0.5) / n
            pts = [(lx, y + 0.15), (lx, y + d - 0.15)]
        sp = [L.P(px, py, z) for px, py in pts]
        out += f'<path d="M{sp[0][0]:.1f} {sp[0][1]:.1f} L{sp[1][0]:.1f} {sp[1][1]:.1f}" stroke="#3a3f45" stroke-width="2" stroke-linecap="round" opacity=".75"/>'
    return f'<g class="gakreihen" pointer-events="none">{out}</g>'



def _wd(e: dict[str, Any]) -> tuple[float, float]:
    """Breite und Tiefe so, wie sie in der Schrägansicht liegen (bei 90/270 Grad vertauscht)."""
    b, t = float(e["b"]), float(e["t"])
    return (t, b) if int(round((e.get("drehung") or 0) / 90.0)) % 2 else (b, t)


def _geo(e: dict[str, Any]) -> tuple[float, float, float, float, float, float]:
    """x, y (links oben), Breite, Tiefe, Mitte x, Mitte y. Gedreht um die Mitte des Elements."""
    w, d = _wd(e)
    cx, cy = e["x"] + e["b"] / 2, e["y"] + e["t"] / 2
    return cx - w / 2, cy - d / 2, w, d, cx, cy


def _kscale(e: dict[str, Any], basis: float) -> float:
    return max(0.5, min(2.4, max(e["b"], e["t"]) / basis))


def _bed(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.bed(x, y, w, d, s, max(2, min(8, int(w / 1.7))))


def _pt(fn: Callable[..., str]) -> Fn:
    """Punktförmiges Objekt: wird in die Mitte des Elements gesetzt."""
    return lambda e, s: fn(_geo(e)[4], _geo(e)[5], s)


def _box(fn: Callable[..., str]) -> Fn:
    """Objekt mit Breite und Tiefe: wird an die linke obere Ecke gesetzt (Parameter w, d)."""
    return lambda e, s: fn(_geo(e)[0], _geo(e)[1], s, _geo(e)[2], _geo(e)[3])


def _flat(fn: Callable[..., str]) -> Fn:
    """Fläche mit der Parameterfolge (x, y, w, d, s)."""
    return lambda e, s: fn(_geo(e)[0], _geo(e)[1], _geo(e)[2], _geo(e)[3], s)


def _tree(fruit: bool = False, k: float = 4.0) -> Fn:
    return lambda e, s: L.tree_leaf(_geo(e)[4], _geo(e)[5], s, _kscale(e, k), fruit, fruit and s is L.SEA["spring"])


def _house(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    n = max(2, int(w / 2.4))
    wins = tuple(round(0.5 + i * (w - 1.6) / max(1, n - 1), 2) for i in range(n))
    return L.gable(x, y, w, d, 3.0, 2.0, L.WALL, s, wins=wins, door_at=round(w / 2 - 0.5, 2), rwin=True, chim=True)


def _shed(wall: str, h: float, rh: float) -> Fn:
    def f(e: dict[str, Any], s: dict[str, Any]) -> str:
        x, y, w, d, *_ = _geo(e)
        return L.gable(x, y, w, d, h, rh, wall, s, wins=(round(max(0.3, w - 1.2), 2),), door_at=0.5, rwin=False, chim=False, ww=0.8)
    return f


def _zaun(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.fence(x, y, x + w, y, s) if w >= d else L.fence(x, y, x, y + d, s)


def _teich(e: dict[str, Any], s: dict[str, Any]) -> str:
    _, _, w, d, cx, cy = _geo(e)
    return L.pond(cx, cy, w / 2, d / 2, s)


def _vines(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.vines(x, y, s, max(1.5, w))


def _pool(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.pool(x, y, s, w, d)


def _rosearch(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.rosearch(x, y, s, max(1.2, w))


def _trellis(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.trellis(x, y, s, max(1.2, w))


def _gate(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.gate(x, y, s, max(1.0, w))


def _stairs(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.stairs(x, y, s, 5, max(1.0, d))


def _ibc(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.ibc(x, y, s, 0.65, max(0.8, w), max(0.8, d))


def _hedge(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.hedge(x, y, w, d, s)


def _wall(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.stonewall(x, y, w, d, s)


# Katalogtyp -> Zeichenfunktion. Was hier fehlt, bekommt einen einfachen Quader (siehe ``_fallback``).
MAP: dict[str, Fn] = {
    # Gebäude
    "wohnhaus": _house, "garage": lambda e, s: L.garage(_geo(e)[0], _geo(e)[1], s, _geo(e)[2], _geo(e)[3]),
    "carport": _box(L.carport), "schuppen": _shed("#a9302b", 2.0, 1.2), "gartenhaus": _shed("#c9a06a", 2.3, 1.3),
    "hundehuette": _pt(L.doghouse), "huehnerstall": _pt(L.henhouse), "bienenstock": _pt(L.beehive), "pavillon": _box(L.pavilion),
    "pergola": _box(L.pergola), "wintergarten": lambda e, s: L.greenhouse(_geo(e)[0], _geo(e)[1], s, _geo(e)[2], _geo(e)[3]),
    "gewaechshaus": lambda e, s: L.greenhouse(_geo(e)[0], _geo(e)[1], s, _geo(e)[2], _geo(e)[3]),
    "lagerbox": _pt(L.storagebox), "unterstand": _box(L.carport),
    # Beete und Pflanzen
    "hochbeet": _box(L.raised_bed), "gemuesefeld": _bed, "blumenbeet": _flat(L.flowerbed), "kraeuterspirale": _bed,
    "fruehbeet": _box(L.coldframe), "rasen": _flat(L.lawn), "erdbeerbeet": _bed, "kartoffelbeet": _bed, "kraeuterbeet": _bed,
    "staudenbeet": _flat(L.flowerbed), "wildblumenwiese": _flat(L.lawn), "felsengarten": _pt(L.rockgarden), "moorbeet": _bed,
    "obstbaum": _tree(True), "apfelbaum": _tree(True, 5.0), "birnbaum": _tree(True, 5.0), "kirschbaum": _tree(True, 5.0),
    "pflaumenbaum": _tree(True), "laubbaum": _tree(False, 5.0), "birke": lambda e, s: L.tree_birch(_geo(e)[4], _geo(e)[5], s, _kscale(e, 3.0)),
    "eiche": _pt(L.oak), "weide": lambda e, s: L.willow(_geo(e)[4], _geo(e)[5], s, _kscale(e, 6.0)),
    "palme": lambda e, s: L.palm(_geo(e)[4], _geo(e)[5], s, _kscale(e, 2.5)),
    "nadelbaum": lambda e, s: L.tree_conif(_geo(e)[4], _geo(e)[5], s, _kscale(e, 3.0)),
    "hecke": _hedge, "strauch": lambda e, s: L.shrub(_geo(e)[4], _geo(e)[5], s, _kscale(e, 1.2)),
    "rosenstrauch": lambda e, s: L.rosebush(_geo(e)[4], _geo(e)[5], s), "lavendel": _pt(L.lavender), "sonnenblumen": _pt(L.sunflowers),
    "kuerbisse": _pt(L.pumpkins), "mais": _pt(L.corn), "weinreben": _vines, "beerenstrauch": lambda e, s: L.berrybush(_geo(e)[4], _geo(e)[5], s),
    "ziergraeser": _pt(L.grasses), "pflanzkuebel": _pt(L.planter), "rosenbogen": _rosearch, "spalier": _trellis, "kompost": _pt(L.composter),
    # Wasser und Technik
    "ventilbox": _pt(L.valvebox), "magnetventil": _pt(L.magnetventil), "steuergeraet": _pt(L.steuergeraet), "gateway": _pt(L.gateway),
    "regensensor": _pt(L.regensensor), "frostwaechter": _pt(L.frostwaechter), "durchflussmesser": _pt(L.durchfluss),
    "druckminderer": _pt(L.druckminderer), "wasserfilter": _pt(L.filtr), "rueckschlagventil": _pt(L.rueckschlag), "kugelhahn": _pt(L.kugelhahn),
    "entleerventil": _pt(L.entleerventil), "druckkessel": _pt(L.druckkessel), "tauchpumpe": _pt(L.tauchpumpe), "gartenpumpe": _pt(L.pump),
    "zisterne": _pt(L.zisterne), "ibc_tank": _ibc, "regentonne": _pt(L.raintonne), "schlauchtrommel": _pt(L.schlauchtrommel),
    "mikrospruehkopf": _pt(L.mikrospruher), "rotor": _pt(L.rotor), "impulsregner": _pt(L.impuls), "tropfer": _pt(L.tropfer),
    "nebeldusche": _pt(L.nebel), "verteiler": _pt(L.verteiler), "leckagesensor": _pt(L.leckagesensor), "bodensensor": _pt(L.soilsensor),
    "wetterstation": _pt(L.weatherstation), "wasseruhr": _pt(L.watermeter), "standrohr": _pt(L.standpipe), "brunnen": _pt(L.well),
    "getrieberegner": _pt(L.rotor), "schwenkregner": _pt(L.oscillating), "aussendusche": _pt(L.shower),
    # Ausstattung
    "terrasse": _flat(L.deck), "sitzgruppe": _pt(L.table_set), "sonnenschirm": _pt(L.parasol), "grillplatz": _pt(L.grill),
    "feuerstelle": _pt(L.firepit), "whirlpool": _pt(L.hottub), "pool": _pool, "sandkasten": _box(L.sandbox), "schaukel": _pt(L.swing),
    "rutsche": _pt(L.slide), "trampolin": _pt(L.trampoline), "hollywoodschaukel": _pt(L.hollywood), "sonnenliege": _pt(L.sunlounger),
    "muelltonnen": _pt(L.bins), "holzstapel": _box(L.woodpile), "vogelhaus": _pt(L.birdhouse), "vogeltraenke": _pt(L.birdbath),
    "springbrunnen": _pt(L.fountain), "teich": _teich, "briefkasten": _pt(L.mailbox), "fahrradstaender": _pt(L.bicycle),
    "maehroboter": _pt(L.mowerbot), "solaranlage": _box(L.solar), "kamera": _pt(L.camera),
    # Wege und Boden
    "weg": _flat(L.path), "kies": _flat(L.gravel), "trittsteine": _pt(L.steppers), "treppe": _stairs, "bruecke": _box(L.bridge),
    "tor": _gate, "zaun": _zaun, "steinmauer": _wall, "findling": _pt(L.boulder), "pflaster": _flat(L.path),
}


# Messfühler: lassen sich über die Ebene „Sensoren“ der Karte ausblenden
SENSOREN = frozenset({"regensensor", "frostwaechter", "durchflussmesser", "leckagesensor", "bodensensor", "wetterstation", "wasseruhr"})


def _fallback(e: dict[str, Any], s: dict[str, Any]) -> str:
    x, y, w, d, *_ = _geo(e)
    return L.box(x, y, 0, max(0.3, w), max(0.3, d), 0.8, "#b08968")


def _ring(x: float, y: float, z: float, pct: float, col: str, lbl: str, r: int = 17) -> str:
    cx, cy = L.P(x, y, z)
    c = 2 * math.pi * r
    pct = max(0.0, min(100.0, pct))
    return (f'<g font-family="Inter,DejaVu Sans,sans-serif"><circle cx="{cx:.1f}" cy="{cy + 3:.1f}" r="{r + 3}" fill="#000" opacity=".16"/>'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r + 2}" fill="#fff"/>'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r - 3}" fill="none" stroke="#e3ded0" stroke-width="5"/>'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r - 3}" fill="none" stroke="{col}" stroke-width="5" stroke-linecap="round" '
            f'stroke-dasharray="{c * (r - 3) / r * pct / 100:.1f} {c:.1f}" transform="rotate(-90 {cx:.1f} {cy:.1f})"/>'
            f'<text x="{cx:.1f}" y="{cy + 3.6:.1f}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#17212c">{html.escape(lbl)}</text></g>')


def _hoehe(e: dict[str, Any], art: str) -> float:
    """Wie hoch über dem Boden der Ring einer Zone sitzt."""
    if art == "pflanze":
        return 5.2
    if art == "flaeche":
        return 1.4
    return 3.2


ANSICHTEN = ("NO", "SO", "SW", "NW")


def drehen(garten: dict[str, Any], k: int) -> dict[str, Any]:
    """Den ganzen Garten k-mal um 90 Grad im Uhrzeigersinn drehen (für die vier Ansichten). Das Original bleibt unverändert."""
    k = int(k) % 4
    if not k:
        return garten
    g = {**garten, "garten": dict(garten["garten"]), "elemente": [dict(e) for e in garten.get("elemente") or []],
         "leitungen": [{**ln, "punkte": [list(pt) for pt in ln.get("punkte") or []]} for ln in garten.get("leitungen") or []]}
    for _ in range(k):
        w, t = float(g["garten"]["breite"]), float(g["garten"]["tiefe"])
        g["garten"]["breite"], g["garten"]["tiefe"] = t, w
        for e in g["elemente"]:
            cx, cy = e["x"] + e["b"] / 2, e["y"] + e["t"] / 2
            nx, ny = t - cy, cx
            e["x"], e["y"] = nx - e["b"] / 2, ny - e["t"] / 2
            e["drehung"] = ((e.get("drehung") or 0) + 90) % 360
        for ln in g["leitungen"]:
            ln["punkte"] = [[t - float(pt[1]), float(pt[0])] for pt in ln["punkte"]]
    return g


def zonen_sauber(raw: Any) -> dict[str, dict[str, Any]]:
    """Zonenzustände aus einer Anfrage: nur bekannte Zustände, Prozent begrenzt, Text kurz."""
    out: dict[str, dict[str, Any]] = {}
    if not isinstance(raw, dict):
        return out
    for zid, v in list(raw.items())[:40]:
        if not isinstance(zid, str) or not isinstance(v, dict):
            continue
        k = v.get("k") if v.get("k") in RING_COL else "frei"
        try:
            pct = max(0.0, min(100.0, float(v.get("pct", 100))))
        except (TypeError, ValueError):
            pct = 100.0
        out[zid[:64]] = {"k": k, "pct": pct, "lbl": str(v.get("lbl", ""))[:5]}
    return out


def render(garten: dict[str, Any], kat: dict[str, dict[str, Any]], saison: str, zonen: dict[str, dict[str, Any]] | None = None, ansicht: int = 0) -> dict[str, Any]:
    """Der ganze Garten als SVG. ``zonen``: Zone-Kennung -> {k: run|ok|wait|bad|frei, pct: 0-100, lbl: Text im Ring}. ``ansicht``: 0 bis 3 (NO, SO, SW, NW)."""
    ansicht = int(ansicht) % 4
    garten = drehen(garten, ansicht)
    key = SEASONS.get(saison, "summer")
    s = L.SEA[key]
    g = garten["garten"]
    gw, gd = float(g["breite"]), float(g["tiefe"])
    L.GW, L.GD = gw, gd   # die Bibliothek liest die Größe für Netz und Boden
    zonen = zonen or {}
    els = list(garten.get("elemente") or [])
    flats = [e for e in els if e["typ"] in FLAECHEN]
    rest = [e for e in els if e["typ"] not in FLAECHEN]
    rest.sort(key=lambda e: _geo(e)[4] + _geo(e)[5] + (e["b"] + e["t"]) * 0.05)

    def draw(e: dict[str, Any]) -> str:
        try:
            inner = MAP.get(e["typ"], _fallback)(e, s)
        except Exception:  # noqa: BLE001 - ein einzelnes Element darf die Szene nie verhindern
            inner = _fallback(e, s)
        if e.get("innen") and e["typ"] in INNEN_Z:
            inner += _reihen(e, s)
        name = html.escape(str(e.get("name") or (kat.get(e["typ"]) or {}).get("name") or e["typ"]), quote=True)
        return (f'<g class="gakel gaisoel{" gasens" if e["typ"] in SENSOREN else ""}" data-act="gaxkel" data-id="{html.escape(str(e["id"]), quote=True)}" tabindex="0" role="button" '
                f'aria-label="{name}"><title>{name}</title>{inner}</g>')

    out = L.ground(gw, gd, s)
    out += L.hedge(0.0, 0.0, gw, 0.9, s) + L.fence(0, 1, 0, gd, s) if gw >= 8 and gd >= 6 else ""
    out += "".join(draw(e) for e in flats)
    # Leitungen
    winter = key == "winter"
    for ln in garten.get("leitungen") or []:
        pts = [(float(p[0]), float(p[1])) for p in ln.get("punkte") or []]
        if len(pts) < 2:
            continue
        zk = (zonen.get(ln.get("zone") or "") or {}).get("k")
        state = "winter" if winter else "run" if zk == "run" else "idle"
        kind = "haupt" if ln.get("art") == "haupt" else "zone"
        out += '<g class="galeit">' + L.pipe(pts, kind, ln.get("verlegung") != "ober", state) + "</g>"
        if not winter and state != "run":
            # Fließ-Ebene: unsichtbar, bis die Oberfläche die Zone als laufend kennt (data-z = Zone, „*“ = Hauptleitung)
            zid = html.escape(str(ln.get("zone") or "*"), quote=True)
            out += f'<g class="gaflow" data-z="{zid}" style="display:none" pointer-events="none">{L.pipe_flow(pts, kind, ln.get("verlegung") != "ober")}</g>'
    out += "".join(draw(e) for e in rest)
    # Ringe der Zonen: der Server liefert die Ankerpunkte, die Oberfläche zeichnet die Ringe mit dem Zustand von jetzt
    anker: dict[str, dict[str, Any]] = {}
    for z in garten.get("zonen") or []:
        mine = [e for e in els if e.get("zone") == z["id"]]
        if not mine:
            continue
        e = next((x for x in mine if (kat.get(x["typ"]) or {}).get("art") == "flaeche"), mine[0])
        art = (kat.get(e["typ"]) or {}).get("art", "objekt")
        _, _, _, _, cx, cy = _geo(e)
        px, py = L.P(cx, cy, _hoehe(e, art))
        anker[z["id"]] = {"id": e["id"], "x": round(px, 1), "y": round(py, 1)}
    if zonen and not winter:
        for z in garten.get("zonen") or []:
            st = zonen.get(z["id"])
            if not st or st.get("k") == "frei" or z["id"] not in anker:
                continue
            e = next(x for x in els if x["id"] == anker[z["id"]]["id"])
            art = (kat.get(e["typ"]) or {}).get("art", "objekt")
            _, _, _, _, cx, cy = _geo(e)
            k = st.get("k", "ok")
            out += (f'<g data-act="gaxkel" data-id="{html.escape(str(e["id"]), quote=True)}" tabindex="0" role="button" '
                    f'aria-label="Zone {html.escape(str(z.get("name", "")), quote=True)}">'
                    + _ring(cx, cy, _hoehe(e, art), float(st.get("pct", 100 if k != "run" else 0)), RING_COL.get(k, "#8796a5"), str(st.get("lbl", ""))[:5]) + "</g>")
    # Größe der Zeichnung aus den Eckpunkten des Bodens plus Höhe der Bäume und Häuser
    xs = [L.P(0, 0, 0)[0], L.P(gw, 0, 0)[0], L.P(gw, gd, 0)[0], L.P(0, gd, 0)[0]]
    ys = [L.P(0, 0, 0)[1], L.P(gw, 0, 0)[1], L.P(gw, gd, 0)[1], L.P(0, gd, 0)[1]]
    x0, x1 = min(xs) - 30, max(xs) + 30
    y0, y1 = min(ys) - 8.5 * L.U, max(ys) + 0.62 * L.U + 26
    w, h = round(x1 - x0), round(y1 - y0)
    defs = "".join(L.DEFS.values())
    svg = (f'<svg class="gakiso" xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {w} {h}" role="img" aria-label="Garten als Schrägansicht" '
           f'preserveAspectRatio="xMidYMid meet"><defs>{defs}</defs>{out}</svg>')
    return {"svg": svg, "w": w, "h": h, "saison": key, "anker": anker, "ansicht": ANSICHTEN[ansicht]}
