"""Modul 10 (Garten & Bewässerung) · Build 2 bis 5: Prüfen und Aufräumen der Gartendaten (Grundstück als Vieleck, Bausteine mit Winkel). Reine Rechenlogik, schaltet nichts."""
from __future__ import annotations

import math
import re
from typing import Any

BREITE = 12.0   # bisherige feste Länge des Grundstücks in Metern (x), Voreinstellung
TIEFE = 8.2     # bisherige feste Tiefe (y), Voreinstellung
PLOT_MIN = (5.0, 5.0)     # kleinste Größe des Grundstücks (Breite, Tiefe)
PLOT_MAX = (60.0, 40.0)   # größte Größe
PLOT_POS = 200.0          # Lage des Grundstücks auf der Karte: -200 bis 200 m
PLOT_STD = {"x": 0.0, "y": 0.0, "w": BREITE, "d": TIEFE}
MAX_EL = 120
RASTER = 0.01             # gespeichert wird auf 1 cm genau
MAX_ECKEN = 24            # Ecken des Grundstücks (Vieleck)
MIN_ECKEN = 3
MIN_KANTE = 0.5           # kürzeste Kante in Metern
FLAECHE_MIN = 25.0        # m²
FLAECHE_MAX = 2400.0
VERSION = 5               # Datenversion (5: Planbild und Kreuzungen)

# Typ: (Breite, Tiefe, Höhe) als Voreinstellung, Minimum und Maximum je Maß, blockierend (darf sich nicht mit anderen überschneiden)
TYPEN: dict[str, dict[str, Any]] = {
    "haus": {"std": (3.0, 2.7, 2.6), "mn": (1.0, 1.0, 1.0), "mx": (8.0, 8.0, 8.0), "block": True},
    "hochbeet": {"std": (3.4, 1.2, 0.7), "mn": (0.5, 0.5, 0.2), "mx": (6.0, 3.0, 1.2), "block": True},
    "gewaechshaus": {"std": (3.0, 2.9, 2.4), "mn": (1.5, 1.5, 1.5), "mx": (6.0, 6.0, 3.5), "block": True},
    "zisterne": {"std": (1.4, 1.4, 2.4), "mn": (0.6, 0.6, 0.8), "mx": (3.0, 3.0, 4.0), "block": True},
    "obstbaum": {"std": (1.6, 1.6, 2.6), "mn": (0.6, 0.6, 1.0), "mx": (4.0, 4.0, 6.0), "block": True},
    "regner": {"std": (0.3, 0.3, 0.2), "mn": (0.2, 0.2, 0.1), "mx": (0.6, 0.6, 0.6), "block": False},
    "tropfbeet": {"std": (3.0, 1.0, 0.1), "mn": (0.5, 0.3, 0.05), "mx": (8.0, 4.0, 0.3), "block": False},
    "pumpe": {"std": (0.7, 0.5, 0.5), "mn": (0.3, 0.3, 0.2), "mx": (1.5, 1.5, 1.2), "block": True},
    "ventil": {"std": (0.3, 0.3, 0.3), "mn": (0.2, 0.2, 0.2), "mx": (0.6, 0.6, 0.6), "block": False},
    "verteiler": {"std": (1.5, 0.55, 0.42), "mn": (0.5, 0.3, 0.2), "mx": (3.0, 1.0, 1.0), "block": True},
    "sensor": {"std": (0.2, 0.2, 0.6), "mn": (0.1, 0.1, 0.2), "mx": (0.5, 0.5, 1.5), "block": False},
}
# Leitungen (Build 6): Anschlüsse je Baustein (Name, erlaubte Arten), Arten, Nennweiten, Lagen
ARTEN = ("regen", "druck", "tropf", "ueberlauf")
DN = (16, 20, 25, 32)
LAGEN = ("unten", "oben")
MAX_LEITUNGEN = 200
MAX_PUNKTE = 40
MIN_LAENGE = 0.3
KREUZ = ("auto", "bruecke", "tief", "aus")   # Kreuzung: auto = oberirdisch Brücke, unterirdisch tiefer; aus = nichts, die Prüfung meldet sie
PLAN_MAX_ZEICHEN = 400_000                   # Planbild als Data-URL, höchstens etwa 300 kB Bild
PLAN_FORMATE = ("data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,")
BRUECKE_HOEHE = 0.6                          # größte Höhe einer Brücke in Metern
ANSCHLUESSE: dict[str, dict[str, tuple[str, ...]]] = {
    "haus": {"regenrohr": ("regen",)},
    "zisterne": {"zulauf": ("regen",), "entnahme": ("regen", "druck"), "ueberlauf": ("ueberlauf",)},
    "pumpe": {"saug": ("regen", "druck"), "druck": ("druck",)},
    "ventil": {"ein": ("druck", "tropf"), "aus": ("druck", "tropf")},
    "verteiler": {"ein": ("druck", "tropf"), "aus1": ("tropf",), "aus2": ("tropf",), "aus3": ("tropf",), "aus4": ("tropf",)},
    "regner": {"ein": ("tropf",)},
    "tropfbeet": {"ein": ("tropf",), "ende": ("tropf",)},
}
ZONEN = (0, 1, 2, 3, 4)   # 0 = keine Zone
_ID = re.compile(r"^[A-Za-z0-9_-]{1,16}$")


class GartenFehler(ValueError):
    def __init__(self, code: str, text: str) -> None:
        super().__init__(text)
        self.code = code
        self.text = text


def _r(v: Any, lo: float, hi: float, std: float) -> float:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return std
    if f != f or f in (float("inf"), float("-inf")):   # NaN, unendlich
        return std
    return round(round(min(hi, max(lo, f)) / RASTER) * RASTER, 2)


def _num(v: Any) -> float | None:
    if isinstance(v, bool):
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def _rect(x: float, y: float, w: float, d: float) -> list[list[float]]:
    return [[x, y], [round(x + w, 2), y], [round(x + w, 2), round(y + d, 2)], [x, round(y + d, 2)]]


def bbox(pts: list[list[float]]) -> dict[str, float]:
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return {"x": min(xs), "y": min(ys), "w": round(max(xs) - min(xs), 2), "d": round(max(ys) - min(ys), 2)}


def _plot_von_pts(pts: list[list[float]]) -> dict[str, Any]:
    return {"pts": pts, **bbox(pts)}


def flaeche(pts: list[list[float]]) -> float:
    s = 0.0
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]
        s += p[0] * q[1] - q[0] * p[1]
    return abs(s) / 2


def umfang(pts: list[list[float]]) -> float:
    return sum(math.dist(p, pts[(i + 1) % len(pts)]) for i, p in enumerate(pts))


def _cross(o: list[float], a: list[float], b: list[float]) -> float:
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def _on_seg(p: list[float], a: list[float], b: list[float], eps: float = 1e-6) -> bool:
    if abs(_cross(a, b, p)) > eps * max(1.0, math.dist(a, b)):
        return False
    return min(a[0], b[0]) - eps <= p[0] <= max(a[0], b[0]) + eps and min(a[1], b[1]) - eps <= p[1] <= max(a[1], b[1]) + eps


def _seg_schneidet(a: list[float], b: list[float], c: list[float], d: list[float]) -> bool:
    """Schneiden oder berühren sich die Strecken ab und cd?"""
    d1, d2, d3, d4 = _cross(c, d, a), _cross(c, d, b), _cross(a, b, c), _cross(a, b, d)
    if ((d1 > 1e-9 and d2 < -1e-9) or (d1 < -1e-9 and d2 > 1e-9)) and ((d3 > 1e-9 and d4 < -1e-9) or (d3 < -1e-9 and d4 > 1e-9)):
        return True
    return _on_seg(a, c, d) or _on_seg(b, c, d) or _on_seg(c, a, b) or _on_seg(d, a, b)


def kreuzungen(pts: list[list[float]]) -> list[tuple[int, int]]:
    """Paare von Kanten, die sich kreuzen oder berühren (nicht benachbarte), und Kanten die auf sich zurückfalten."""
    n = len(pts)
    out: list[tuple[int, int]] = []
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        for j in range(i + 1, n):
            c, d = pts[j], pts[(j + 1) % n]
            if j == i + 1 or (i == 0 and j == n - 1):   # benachbart: nur Zurückfalten prüfen
                o, e1, e2 = (b, a, d) if j == i + 1 else (a, b, c)
                if abs(_cross(o, e1, e2)) < 1e-9 and ((e1[0] - o[0]) * (e2[0] - o[0]) + (e1[1] - o[1]) * (e2[1] - o[1])) > 0:
                    out.append((i, j))
                continue
            if _seg_schneidet(a, b, c, d):
                out.append((i, j))
    return out


def im_vieleck(p: list[float], pts: list[list[float]]) -> bool:
    """Punkt im Vieleck, der Rand zählt dazu."""
    n = len(pts)
    inside = False
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        if _on_seg(p, a, b):
            return True
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            inside = not inside
    return inside


def clean_plot(raw: Any) -> dict[str, Any]:
    """Grundstück säubern (für das Laden, tolerant): Eckenliste auf 1 cm gerundet, alte Rechtecke (x, y, w, d) werden zu vier Ecken."""
    r = raw if isinstance(raw, dict) else {}
    pts_raw = r.get("pts")
    if isinstance(pts_raw, list) and MIN_ECKEN <= len(pts_raw) <= MAX_ECKEN:
        pts: list[list[float]] = []
        for p in pts_raw:
            if isinstance(p, (list, tuple)) and len(p) == 2 and _num(p[0]) is not None and _num(p[1]) is not None:
                pts.append([_r(p[0], -PLOT_POS, PLOT_POS, 0.0), _r(p[1], -PLOT_POS, PLOT_POS, 0.0)])
        if len(pts) == len(pts_raw):
            return _plot_von_pts(pts)
    w = _r(r.get("w"), PLOT_MIN[0], PLOT_MAX[0], PLOT_STD["w"])
    d = _r(r.get("d"), PLOT_MIN[1], PLOT_MAX[1], PLOT_STD["d"])
    x = _r(r.get("x"), -PLOT_POS, PLOT_POS, 0.0)
    y = _r(r.get("y"), -PLOT_POS, PLOT_POS, 0.0)
    return _plot_von_pts(_rect(x, y, w, d))


def fuss(e: dict[str, Any]) -> list[list[float]]:
    """Die vier Ecken des Bausteins auf dem Boden, um die Mitte um den Winkel a gedreht."""
    cx, cy = e["x"] + e["w"] / 2, e["y"] + e["d"] / 2
    a = math.radians(e.get("a", 0.0))
    c, s = math.cos(a), math.sin(a)
    out = []
    for px, py in ((e["x"], e["y"]), (e["x"] + e["w"], e["y"]), (e["x"] + e["w"], e["y"] + e["d"]), (e["x"], e["y"] + e["d"])):
        dx, dy = px - cx, py - cy
        out.append([cx + dx * c - dy * s, cy + dx * s + dy * c])
    return out


def clean_el(raw: Any, plot: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Ein Element prüfen: unbekannte Typen fliegen raus, Maße werden ins Raster und in die Grenzen gesetzt, die Mitte bleibt im Rahmen des Grundstücks."""
    pl = plot or _plot_von_pts(_rect(0.0, 0.0, PLOT_STD["w"], PLOT_STD["d"]))
    if not isinstance(raw, dict):
        return None
    t = raw.get("t")
    spec = TYPEN.get(t) if isinstance(t, str) else None
    eid = raw.get("id")
    if spec is None or not isinstance(eid, str) or not _ID.match(eid):
        return None
    w = _r(raw.get("w"), spec["mn"][0], spec["mx"][0], spec["std"][0])
    d = _r(raw.get("d"), spec["mn"][1], spec["mx"][1], spec["std"][1])
    h = _r(raw.get("h"), spec["mn"][2], spec["mx"][2], spec["std"][2])
    x = _r(raw.get("x"), pl["x"] - w / 2, pl["x"] + pl["w"] - w / 2, pl["x"])
    y = _r(raw.get("y"), pl["y"] - d / 2, pl["y"] + pl["d"] - d / 2, pl["y"])
    z = raw.get("z")
    z = z if isinstance(z, int) and not isinstance(z, bool) and z in ZONEN else 0
    a = _num(raw.get("a"))
    a = round(a % 360, 1) if a is not None else 0.0
    if a >= 360:
        a = 0.0
    return {"id": eid, "t": t, "x": x, "y": y, "w": w, "d": d, "h": h, "a": a, "z": z}


def _sat_getrennt(p: list[list[float]], q: list[list[float]]) -> bool:
    for poly in (p, q):
        n = len(poly)
        for i in range(n):
            ex, ey = poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]
            ax, ay = -ey, ex
            pa = [ax * v[0] + ay * v[1] for v in p]
            qa = [ax * v[0] + ay * v[1] for v in q]
            tol = 1e-6 * math.hypot(ax, ay)
            if max(pa) <= min(qa) + tol or max(qa) <= min(pa) + tol:
                return True
    return False


def ueberlappt(a: dict[str, Any], b: dict[str, Any]) -> bool:
    return not _sat_getrennt(fuss(a), fuss(b))


def drin(e: dict[str, Any], plot: dict[str, Any]) -> bool:
    return all(im_vieleck(p, plot["pts"]) for p in fuss(e))


def _ende(raw: Any, els: dict[str, dict[str, Any]], art: str) -> dict[str, str] | None:
    """Ein Leitungsende: {el, p} auf einen vorhandenen Anschluss, sonst None (offenes Ende)."""
    if not isinstance(raw, dict):
        return None
    eid, p = raw.get("el"), raw.get("p")
    e = els.get(eid) if isinstance(eid, str) else None
    if e is None or not isinstance(p, str):
        return None
    erlaubt = ANSCHLUESSE.get(e["t"], {}).get(p)
    if erlaubt is None or art not in erlaubt:
        return None
    return {"el": eid, "p": p}


def laenge(pts: list[list[float]]) -> float:
    return sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))


def clean_leitung(raw: Any, els: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    """Eine Leitung säubern (Laden, tolerant): ungültige Leitungen fliegen raus, Enden an fehlenden oder unpassenden Anschlüssen werden offen."""
    if not isinstance(raw, dict):
        return None
    lid, art = raw.get("id"), raw.get("art")
    if not isinstance(lid, str) or not _ID.match(lid) or art not in ARTEN:
        return None
    dn = raw.get("dn")
    dn = dn if isinstance(dn, int) and not isinstance(dn, bool) and dn in DN else 25
    lage = raw.get("lage") if raw.get("lage") in LAGEN else "unten"
    kr = raw.get("kr") if raw.get("kr") in KREUZ else "auto"
    pr = raw.get("pts")
    if not isinstance(pr, list) or not (2 <= len(pr) <= MAX_PUNKTE):
        return None
    pts: list[list[float]] = []
    for p in pr:
        if not (isinstance(p, (list, tuple)) and len(p) == 2 and _num(p[0]) is not None and _num(p[1]) is not None):
            return None
        pts.append([_r(p[0], -PLOT_POS, PLOT_POS, 0.0), _r(p[1], -PLOT_POS, PLOT_POS, 0.0)])
    return {"id": lid, "art": art, "dn": dn, "lage": lage, "kr": kr, "pts": pts, "a": _ende(raw.get("a"), els, art), "b": _ende(raw.get("b"), els, art)}


def clean_leitungen(raw: Any, els: list[dict[str, Any]]) -> list[dict[str, Any]]:
    m = {e["id"]: e for e in els}
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    belegt: set[tuple[str, str]] = set()
    for r in raw if isinstance(raw, list) else []:
        c = clean_leitung(r, m)
        if c is None or c["id"] in seen or len(out) >= MAX_LEITUNGEN:
            continue
        for k in ("a", "b"):    # ein Anschluss nimmt genau eine Leitung auf: der zweite Zugriff wird zum offenen Ende
            e = c[k]
            if e is not None:
                key = (e["el"], e["p"])
                if key in belegt:
                    c[k] = None
                else:
                    belegt.add(key)
        seen.add(c["id"])
        out.append(c)
    return out


def clean_plan(raw: Any) -> dict[str, Any] | None:
    """Planbild säubern (Laden, tolerant): ungültig wird zu None. img = Data-URL (JPEG, PNG oder WebP), x/y = Mitte in m, w = Breite in m, r = Höhe/Breite, rot in Grad, op = Deckkraft, lock = gesperrt, ue = über den Bausteinen."""
    if not isinstance(raw, dict):
        return None
    img = raw.get("img")
    if not isinstance(img, str) or len(img) > PLAN_MAX_ZEICHEN or not img.startswith(PLAN_FORMATE):
        return None
    kopf = next(f for f in PLAN_FORMATE if img.startswith(f))
    if not re.fullmatch(r"[A-Za-z0-9+/=]+", img[len(kopf):]) or len(img) <= len(kopf):
        return None
    for k in ("x", "y", "w", "r"):
        if _num(raw.get(k)) is None:
            return None
    rot = _num(raw.get("rot"))
    op = _num(raw.get("op"))
    return {
        "img": img,
        "x": _r(raw["x"], -PLOT_POS, PLOT_POS, 0.0),
        "y": _r(raw["y"], -PLOT_POS, PLOT_POS, 0.0),
        "w": _r(raw["w"], 1.0, 200.0, 20.0),
        "r": _r(raw["r"], 0.05, 20.0, 0.75),
        "rot": _r(rot if rot is not None else 0.0, -180.0, 180.0, 0.0),
        "op": _r(op if op is not None else 0.55, 0.1, 1.0, 0.55),
        "lock": raw.get("lock") is True,
        "ue": raw.get("ue") is True,
    }


def pruefe_plan(raw: Any) -> dict[str, Any] | None:
    """Beim Speichern streng: ein vorhandenes Planbild muss gültig sein und unverändert durch die Säuberung kommen (bis auf Rundung)."""
    if raw is None:
        return None
    c = clean_plan(raw)
    if c is None:
        raise GartenFehler("plan", "Das Planbild ist ungültig oder größer als erlaubt")
    for k in ("x", "y", "w", "r", "rot", "op"):
        if abs(float(raw[k]) - c[k]) > 0.011 and k not in ("rot", "op"):
            raise GartenFehler("plan", "Lage oder Größe des Planbilds ist ungültig")
    return c


def _schnitt(a: list[float], b: list[float], c: list[float], d: list[float]) -> list[float] | None:
    """Schnittpunkt zweier Strecken (echtes Kreuzen), sonst None."""
    r = (b[0] - a[0], b[1] - a[1])
    q = (d[0] - c[0], d[1] - c[1])
    det = r[0] * q[1] - r[1] * q[0]
    if abs(det) < 1e-9:
        return None
    t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / det
    u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / det
    if not (0.0 <= t <= 1.0 and 0.0 <= u <= 1.0):
        return None
    return [a[0] + t * r[0], a[1] + t * r[1]]


def leitungs_kreuzungen(pipes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Alle Kreuzungen zwischen Leitungen gleicher Lage. Je Kreuzung: x, y, a, b (Leitungs-IDs, a ist die früher gezeichnete), ueber (ID der Leitung, die drüber oder drunter geht, sonst None = ungelöst) und mod ("bruecke" oder "tief")."""
    out: list[dict[str, Any]] = []
    for i, p in enumerate(pipes):
        for q in pipes[i + 1:]:
            if p["lage"] != q["lage"]:
                continue
            for s in range(len(p["pts"]) - 1):
                for t in range(len(q["pts"]) - 1):
                    x = _schnitt(p["pts"][s], p["pts"][s + 1], q["pts"][t], q["pts"][t + 1])
                    if x is None:
                        continue
                    ende = any(math.dist(x, e) < 0.05 for e in (p["pts"][0], p["pts"][-1], q["pts"][0], q["pts"][-1]))
                    if ende:   # gemeinsamer Endpunkt (Abzweig am Anschluss) ist keine Kreuzung
                        continue
                    wer, mod = None, ("bruecke" if p["lage"] == "oben" else "tief")
                    for z in (q, p):   # die später gezeichnete Leitung quert, sonst die frühere
                        if z["kr"] != "aus":
                            wer = z["id"]
                            if z["kr"] in ("bruecke", "tief"):
                                mod = z["kr"]
                            break
                    out.append({"x": round(x[0], 2), "y": round(x[1], 2), "a": p["id"], "b": q["id"], "ueber": wer, "mod": mod})
    return out


def clean_garten(raw: Any) -> dict[str, Any]:
    """Gespeicherte oder gesendete Gartendaten säubern (für das Laden). Alte Daten ohne Grundstück bekommen 12 × 8,2 m bei (0, 0), alte Rechtecke werden zu vier Ecken."""
    plot = clean_plot(raw.get("plot") if isinstance(raw, dict) else None)
    els: list[dict[str, Any]] = []
    seen: set[str] = set()
    for e in (raw.get("els") if isinstance(raw, dict) else None) or []:
        c = clean_el(e, plot)
        if c and c["id"] not in seen and len(els) < MAX_EL:
            seen.add(c["id"])
            els.append(c)
    rev = raw.get("rev") if isinstance(raw, dict) else 0
    pipes = clean_leitungen(raw.get("pipes") if isinstance(raw, dict) else None, els)
    plan = clean_plan(raw.get("plan") if isinstance(raw, dict) else None)
    return {"v": VERSION, "rev": rev if isinstance(rev, int) and not isinstance(rev, bool) and rev >= 0 else 0, "plot": plot, "els": els, "pipes": pipes, "plan": plan}


def pruefe_plot(raw: Any) -> dict[str, Any]:
    """Beim Speichern streng: Eckenliste (oder altes Rechteck) muss ein einfaches Vieleck im erlaubten Bereich sein, sonst Fehler statt stilles Zurechtrücken."""
    if raw is None:
        return clean_plot(None)
    if not isinstance(raw, dict):
        raise GartenFehler("ungueltig", "Das Grundstück ist ungültig")
    if "pts" in raw:
        pr = raw["pts"]
        if not isinstance(pr, list) or not all(isinstance(p, (list, tuple)) and len(p) == 2 and _num(p[0]) is not None and _num(p[1]) is not None for p in pr):
            raise GartenFehler("ungueltig", "Das Grundstück ist ungültig")
        if not MIN_ECKEN <= len(pr) <= MAX_ECKEN:
            raise GartenFehler("form", f"Das Grundstück braucht {MIN_ECKEN} bis {MAX_ECKEN} Ecken")
        pts = [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in pr]
    else:
        v = {k: _num(raw.get(k)) for k in ("x", "y", "w", "d")}
        if any(f is None for f in v.values()):
            raise GartenFehler("ungueltig", "Das Grundstück ist ungültig")
        pts = _rect(round(v["x"], 2), round(v["y"], 2), round(v["w"], 2), round(v["d"], 2))
    if any(abs(c) > PLOT_POS for p in pts for c in p):
        raise GartenFehler("lage", "Das Grundstück liegt zu weit außerhalb der Karte")
    bb = bbox(pts)
    if not (PLOT_MIN[0] <= bb["w"] <= PLOT_MAX[0] and PLOT_MIN[1] <= bb["d"] <= PLOT_MAX[1]):
        raise GartenFehler("groesse", f"Das Grundstück muss zwischen {PLOT_MIN[0]:g} × {PLOT_MIN[1]:g} m und {PLOT_MAX[0]:g} × {PLOT_MAX[1]:g} m groß sein")
    if any(math.dist(p, pts[(i + 1) % len(pts)]) < MIN_KANTE - 1e-9 for i, p in enumerate(pts)):
        raise GartenFehler("form", f"Jede Kante muss mindestens {MIN_KANTE:g} m lang sein")
    if kreuzungen(pts):
        raise GartenFehler("form", "Die Kanten des Grundstücks dürfen sich nicht kreuzen")
    fl = flaeche(pts)
    if not FLAECHE_MIN - 1e-9 <= fl <= FLAECHE_MAX + 1e-9:
        raise GartenFehler("groesse", f"Die Fläche muss zwischen {FLAECHE_MIN:g} und {FLAECHE_MAX:g} m² liegen")
    return _plot_von_pts(pts)


def pruefe_leitungen(raw: Any, els: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Beim Speichern streng: ungültige Leitungen, falsche Arten an Anschlüssen, doppelt belegte Anschlüsse und zu kurze Leitungen werden abgelehnt. Offene Enden sind erlaubt."""
    if raw is None:
        return []
    if not isinstance(raw, list):
        raise GartenFehler("ungueltig", "Die Leitungen sind keine Liste")
    if len(raw) > MAX_LEITUNGEN:
        raise GartenFehler("zu_viele", f"Es sind höchstens {MAX_LEITUNGEN} Leitungen möglich")
    m = {e["id"]: e for e in els}
    out: list[dict[str, Any]] = []
    belegt: set[tuple[str, str]] = set()
    for r in raw:
        if not isinstance(r, dict):
            raise GartenFehler("ungueltig", "Eine Leitung ist ungültig")
        c = clean_leitung(r, m)
        if c is None or any(c["id"] == o["id"] for o in out):
            raise GartenFehler("ungueltig", "Eine Leitung ist ungültig oder kommt doppelt vor")
        if r.get("dn") != c["dn"] or r.get("lage", "unten") != c["lage"] or r.get("kr", "auto") != c["kr"]:
            raise GartenFehler("ungueltig", "Nennweite, Lage oder Kreuzung einer Leitung ist ungültig")
        for k in ("a", "b"):
            if r.get(k) is not None and r[k] != c[k]:
                raise GartenFehler("anschluss", "Eine Leitung hängt an einem Anschluss, der nicht existiert oder nicht zur Art passt")
            if c[k] is not None:
                key = (c[k]["el"], c[k]["p"])
                if key in belegt:
                    raise GartenFehler("belegt", "Ein Anschluss hat mehr als eine Leitung")
                belegt.add(key)
        if laenge(c["pts"]) < MIN_LAENGE:
            raise GartenFehler("zu_kurz", f"Eine Leitung ist kürzer als {MIN_LAENGE:g} m")
        out.append(c)
    return out


def pruefe_speichern(raw_els: Any, raw_plot: Any = None) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Beim Speichern streng: zu viele Elemente, ungültige Einträge, Bausteine außerhalb des Grundstücks und Überschneidungen werden abgelehnt."""
    plot = pruefe_plot(raw_plot)
    if not isinstance(raw_els, list):
        raise GartenFehler("ungueltig", "Die Gartendaten sind keine Liste")
    if len(raw_els) > MAX_EL:
        raise GartenFehler("zu_viele", f"Es sind höchstens {MAX_EL} Bausteine möglich")
    els: list[dict[str, Any]] = []
    for e in raw_els:
        c = clean_el(e, plot)
        if c is None:
            raise GartenFehler("ungueltig", "Ein Baustein ist ungültig")
        if any(c["id"] == o["id"] for o in els):
            raise GartenFehler("doppelt", "Ein Baustein kommt doppelt vor")
        gx, gy = _num(e.get("x")), _num(e.get("y"))
        if gx is None or gy is None or abs(gx - c["x"]) > 0.05 or abs(gy - c["y"]) > 0.05 or not drin(c, plot):
            raise GartenFehler("ausserhalb", "Ein Baustein liegt außerhalb des Grundstücks")
        els.append(c)
    blk = [e for e in els if TYPEN[e["t"]]["block"]]
    for i, a in enumerate(blk):
        for b in blk[i + 1:]:
            if ueberlappt(a, b):
                raise GartenFehler("ueberlappt", "Zwei Bausteine überschneiden sich")
    return els, plot
