"""next2 N9d – der Grundriss eines Raums (rein, ohne Home Assistant).

Alles in cm, links oben ist 0/0. Ein Riss: {"p": [[x, y], …] Ecken im Uhrzeigersinn, "el": [Elemente]}.
Elemente:  {"id", "t": "f" Fenster | "d" Tür, "w": Wand (Ecke i bis i+1), "s": Abstand der linken Kante von Ecke i, "b": Breite, "a": 0–3 Anschlag, "e": Kontakt}
           {"id", "t": "m" Möbel, "k": Art, "x", "y": Mitte, "bw", "bh", "r": Drehung}
           {"id", "t": "g" Gerät, "e": Entität, "x", "y": Mitte}
Geräte ohne Platz setzt die Oberfläche selbst.
"""
from __future__ import annotations

import math
import re
from typing import Any

MOEBEL = ("bett", "bett1", "sofa", "sessel", "tisch", "couchtisch", "schreibtisch", "schrank", "regal", "kommode", "tvboard", "kueche", "insel", "kuehlschrank", "waschmaschine",
          "badewanne", "dusche", "wc", "waschbecken", "treppe", "auto", "fahrrad", "pflanze", "heizkoerper", "kiste")
MIN, MAX, ECKEN, ELEMENTE = 60, 3000, 16, 60
_ID = re.compile(r"^[A-Za-z0-9_\-]{1,24}$")
_ENT = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")


def _z(v: Any, lo: float, hi: float, d: float) -> int:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return int(d)
    return int(round(min(hi, max(lo, f)))) if math.isfinite(f) else int(d)


def inhalt(p: list[list[int]]) -> float:
    """Fläche in m²."""
    return round(abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2 / 10000, 1)


def _kreuzt(p: list[list[int]]) -> bool:
    n = len(p)

    def dreh(a: list[int], b: list[int], c: list[int]) -> int:
        v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        return (v > 0) - (v < 0)
    for i in range(n):
        for j in range(i + 2, n):
            if (j + 1) % n == i:
                continue
            a, b, c, d = p[i], p[i + 1], p[j], p[(j + 1) % n]
            if dreh(a, b, c) * dreh(a, b, d) < 0 and dreh(c, d, a) * dreh(c, d, b) < 0:
                return True
    return False


def laenge(p: list[list[int]], w: int) -> float:
    a, b = p[w], p[(w + 1) % len(p)]
    return math.hypot(b[0] - a[0], b[1] - a[1])


def sauber(r: Any) -> dict[str, Any] | None:
    """None, wenn daraus kein Raum wird. Der Umriss rückt nach 0/0 und läuft im Uhrzeigersinn."""
    if not isinstance(r, dict) or not isinstance(r.get("p"), list) or not 3 <= len(r["p"]) <= ECKEN:
        return None
    p: list[list[int]] = []
    for q in r["p"]:
        if not isinstance(q, (list, tuple)) or len(q) != 2:
            return None
        v = [_z(q[0], -MAX, 2 * MAX, 0), _z(q[1], -MAX, 2 * MAX, 0)]
        if not p or v != p[-1]:
            p.append(v)
    if len(p) > 3 and p[0] == p[-1]:
        p.pop()
    x0, y0 = min(q[0] for q in p), min(q[1] for q in p)
    p = [[q[0] - x0, q[1] - y0] for q in p]
    b, h = max(q[0] for q in p), max(q[1] for q in p)
    if len(p) < 3 or not MIN <= b <= MAX or not MIN <= h <= MAX or _kreuzt(p) or inhalt(p) < 0.3:
        return None
    n, gedreht = len(p), sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) < 0
    if gedreht:
        p = p[::-1]
    el, ids, ents = [], set(), set()
    for e in r.get("el") or [] if isinstance(r.get("el"), list) else []:
        if not isinstance(e, dict) or e.get("t") not in ("f", "d", "m", "g") or len(el) >= ELEMENTE:
            continue
        i = str(e.get("id") or "")
        if not _ID.match(i) or i in ids:
            i = f"n{len(el)}"
            while i in ids:
                i += "x"
        ent = str(e.get("e") or "") if _ENT.match(str(e.get("e") or "")) else ""
        if e["t"] in ("f", "d"):
            w = _z(e.get("w"), 0, n - 1, 0)
            br, s = _z(e.get("b"), 30, 600, 100), _z(e.get("s"), 0, MAX, 0)
            if gedreht:
                L = laenge(p, (n - 2 - w) % n)
                w, s = (n - 2 - w) % n, int(max(0, L - s - br))
            L = laenge(p, w)
            br = int(min(br, L))
            o = {"id": i, "t": e["t"], "w": w, "s": int(min(s, L - br)), "b": br, "a": _z(e.get("a"), 0, 3, 0), "e": ent}
        else:
            o = {"id": i, "t": e["t"], "x": _z(_minus(e.get("x"), x0), 0, b, b / 2), "y": _z(_minus(e.get("y"), y0), 0, h, h / 2)}
            if e["t"] == "g":
                if not ent or ent in ents:
                    continue
                ents.add(ent)
                o["e"] = ent
            else:
                o.update(k=e["k"] if e.get("k") in MOEBEL else "kiste", bw=_z(e.get("bw"), 15, 800, 80), bh=_z(e.get("bh"), 10, 800, 60), r=_z(e.get("r"), 0, 359, 0))
        ids.add(i)
        el.append(o)
    return {"p": p, "el": el}


def _minus(v: Any, d: float) -> Any:
    return v - d if isinstance(v, (int, float)) and not isinstance(v, bool) else None


# ---------------------------------------------------------------- aus dem früheren Plan (Modul 0)
_ALT = {"nachttisch": "kommode", "fz_": "auto", "holzterrasse": ""}


def aus_plan(plan: dict[str, Any], rid: str) -> dict[str, Any] | None:
    """Umriss, Fenster, Türen, Möbel und Geräte eines Raums aus dem früher gezeichneten Plan. Dort zählt ein Meter „scale“ Punkte."""
    IT = [i for i in plan.get("items") or [] if isinstance(i, dict)]
    r = next((i for i in IT if i.get("t") == "r" and str(i.get("id")) == rid), None)
    try:
        k = 100 / float(plan.get("scale") or 40)
    except (TypeError, ValueError, ZeroDivisionError):
        return None
    if r is None:
        return None

    def f(i: dict[str, Any], s: str) -> float:
        v = i.get(s)
        return float(v) if isinstance(v, (int, float)) else 0.0
    pts = r.get("pts") if isinstance(r.get("pts"), list) and len(r["pts"]) >= 3 else [[f(r, "x"), f(r, "y")], [f(r, "x") + f(r, "w"), f(r, "y")], [f(r, "x") + f(r, "w"), f(r, "y") + f(r, "h")], [f(r, "x"), f(r, "y") + f(r, "h")]]
    try:
        p = [[round(float(q[0]) * k), round(float(q[1]) * k)] for q in pts]
    except (TypeError, ValueError, IndexError):
        return None
    el: list[dict[str, Any]] = []
    for n, i in enumerate(IT):
        if i.get("fl") != r.get("fl") or i.get("t") not in ("f", "d", "m", "l", "h", "o", "g", "s"):
            continue
        x, y = (f(i, "x") + f(i, "w") / 2) * k, (f(i, "y") + f(i, "h") / 2) * k
        ent = i.get("e") if isinstance(i.get("e"), str) else ""
        if i["t"] in ("f", "d"):
            best: tuple[float, int, float] | None = None
            for w in range(len(p)):
                a, b = p[w], p[(w + 1) % len(p)]
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                if L < 30:
                    continue
                u = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L
                ab = abs((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / L
                quer = abs(math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) - f(i, "r")) % 180
                if -10 <= u <= L + 10 and ab <= 35 and (min(quer, 180 - quer) < 30 or f(i, "w") and f(i, "h") > f(i, "w")) and (best is None or ab < best[0]):
                    best = (ab, w, u)
            if best:
                br = f(i, "b") or max(f(i, "w"), f(i, "h")) * k
                el.append({"id": f"a{n}", "t": i["t"], "w": best[1], "s": max(0, best[2] - br / 2), "b": br, "a": (1 if i.get("mh") else 0) + (2 if i.get("mv") else 0), "e": ent})
            continue
        if not _drin(p, x, y):
            continue
        if i["t"] in ("m", "l", "g") or i["t"] == "h" and ent:
            if ent:
                el.append({"id": f"a{n}", "t": "g", "e": ent, "x": x, "y": y})
        elif i["t"] in ("o", "s") or i["t"] == "h" and i.get("hk") == "heizkoerper":
            art = "treppe" if i["t"] == "s" else "heizkoerper" if i["t"] == "h" else str(i.get("ok") or "")
            art = "auto" if art.startswith("fz_") else _ALT.get(art, art)
            bw, bh = (f(i, "lw") or 100, max(12, f(i, "dp") or 12)) if i["t"] == "h" else (f(i, "w") * k, f(i, "h") * k)
            el.append({"id": f"a{n}", "t": "m", "k": art, "x": x, "y": y, "bw": bw or 80, "bh": bh or 60, "r": f(i, "r") % 360})
    return sauber({"p": p, "el": el})


def _drin(p: list[list[int]], x: float, y: float) -> bool:
    d = False
    for i, a in enumerate(p):
        b = p[(i + 1) % len(p)]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) or 1e-9) + a[0]:
            d = not d
    return d
