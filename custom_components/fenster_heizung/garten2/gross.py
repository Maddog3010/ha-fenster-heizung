"""Großansicht eines verlegbaren Elements (Modul 10, Reiter „Verlegen“).

Zeichnet ein Hochbeet, Beet oder Gewächshaus groß mit Schnitt, Tropfschläuchen, Tropfern, Verteiler, Zuleitung,
Sensoren und beim Gewächshaus Sprühnebel und Lüfter. Grundlage ist die Zeichenbibliothek des Konzepts (``szene_lib``),
die Maße kommen aus dem Element, die Verlegung aus ``innen``. Liefert SVG, Legende und Kennzahlen.
"""
from __future__ import annotations

import html
import math
from typing import Any

from . import innen as I
from . import szene_lib as L
from .szene import SEASONS

P = L.P


def _pipe_z(pts: list[tuple[float, float]], z: float, kind: str = "zone", under: bool = True, state: str = "idle") -> str:
    sp = [P(x, y, z) for x, y in pts]
    d = "M" + " L".join(f"{a:.1f} {b:.1f}" for a, b in sp)
    return L.pipe_path(d, L.PIPE_W[kind] * 0.8, under, state, sp, kind)


def _dash(p: tuple[float, float], q: tuple[float, float], col: str = "#a47b4f", w: float = 1.5) -> str:
    return f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" stroke="{col}" stroke-width="{w}" stroke-dasharray="5 4"/>'


def _drips(xs: list[float], y: float, z: float, state: str) -> str:
    o = ""
    c = "#5fc3ff" if state == "run" else "#9aa7b3"
    for x in xs:
        a, b = P(x, y, z)
        o += L.circ(a, b + 5, 1.9, c) + L.circ(a - 0.5, b + 4.4, 0.6, "#fff", 0.9)
    return o


def _badge(x: float, y: float, z: float, n: int) -> str:
    cx, cy = P(x, y, z)
    return (f'<g transform="translate({cx:.1f} {cy:.1f})" font-family="Inter,DejaVu Sans,sans-serif"><circle r="10.5" fill="#17212c" stroke="#fff" stroke-width="2.2"/>'
            f'<text y="4" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">{n}</text></g>')


def _glass(pts: list[Any], a: float = 0.22) -> str:
    return L.poly(pts, f"rgba(205,235,250,{a})", "#e9eef2", 1.3)


PFL = ["lett", "cab", "flower", "carrot"]


def _beet(s: dict[str, Any], typ: str, W: float, D: float, inn: dict[str, Any], state: str) -> tuple[str, list[tuple[int, str, tuple[float, float, float]]], tuple[float, float]]:
    hoch = typ in ("hochbeet", "fruehbeet")
    x0, y0, H, t = 1.5, 1.3, (0.9 if hoch else 0.3), 0.14
    g = (W + 2.4, D + 2.2)
    o = L.ground(g[0], g[1], s) + L.gshadow(x0, y0, W, D, 1, 0.4, 0.12)
    o += L.box(x0, y0, 0, W, t, H, L.WOOD) + L.box(x0, y0, 0, t, D, H, L.WOOD)
    sx, sy, sw, sd, sh = x0 + t, y0 + t, W - t, D - t, H - 0.24 if hoch else H - 0.06
    o += L.box(sx, sy, 0, sw, sd, sh, "#5a3c24")
    if hoch:
        def layer(z0: float, z1: float, col: str) -> str:
            r = L.poly([L.pt(sx, sy + sd, z0), L.pt(sx + sw, sy + sd, z0), L.pt(sx + sw, sy + sd, z1), L.pt(sx, sy + sd, z1)], col)
            return r + L.poly([L.pt(sx + sw, sy, z0), L.pt(sx + sw, sy + sd, z0), L.pt(sx + sw, sy + sd, z1), L.pt(sx + sw, sy, z1)], L.shade(col, 0.85))
        o += layer(0, 0.14, "#a8a090") + layer(0.14, 0.30, "#7a5a3a") + layer(0.30, sh, "#5a3c24")
    o += L.flat(sx, sy, sw, sd, L.lg("#6a4a2c", "#4a3220", 0, 0, 1, 1), sh)
    for a, b in [((x0, y0 + D), (x0 + W, y0 + D)), ((x0 + W, y0), (x0 + W, y0 + D))]:
        o += _dash(P(a[0], a[1], H), P(b[0], b[1], H))
    n = int(inn["reihen"])
    ys = [sy + sd * (i + 0.5) / n for i in range(n)]
    z = sh - 0.04
    links = inn["zuleitung"] == "links"
    hx = sx + 0.45 if links else sx + sw - 0.45
    ende = sx + sw - 0.15 if links else sx + 0.15
    o += '<g opacity=".95">' + (_pipe_z([(hx, ys[0]), (hx, ys[-1])], z, "zone", True, state) if n > 1 else "")
    for ly in ys:
        o += _pipe_z([(hx, ly), (ende, ly)], z, "drop", True, state)
    o += "</g>"
    step = float(inn["tropfer"])
    cnt = min(26, int((sw - 1.1) / step))
    for ly in ys:
        xs = [(sx + 0.8 + i * step) if links else (sx + sw - 0.8 - i * step) for i in range(max(0, cnt))]
        o += _drips(xs, ly, z, state)
        a, b = P(ende + (0.15 if links else -0.15), ly, z * 0.75)
        o += L.circ(a, b, 3.6, "#fff", 1, "#2eaeff" if state == "run" else "#7d95ad", 1.6)
    mid = ys[len(ys) // 2]
    zx = 0.5 if links else x0 + W + 1.0
    o += _pipe_z([(zx, mid), (hx, mid)], min(0.55, sh), "zone", False, state) + L.node(hx, mid, "zone", True, state)
    # Pflanzen zwischen den Reihen, höchstens 60
    gap = sd / n
    pts = []
    for r in range(n):
        py = sy + gap * r + gap * 0.18
        for i in range(int((sw - 0.6) / 0.9) + 1):
            pts.append((sx + 0.45 + i * 0.9, py))
    pts = sorted(pts[:60], key=lambda p: p[0] + p[1])
    for i, (px, py) in enumerate(pts):
        o += L.plant(px, py, sh, PFL[(i * 7) % 4], s, 0.85)
    bd: list[tuple[int, str, tuple[float, float, float]]] = [
        (1, "Zuleitung mit Absperrhahn", (zx, mid, 0.9)),
        (2, "Verteilrohr", (hx, (ys[0] + ys[-1]) / 2 - 0.3, sh + 0.1)),
        (3, f"Tropfschlauch, {n} Reihe{'n' if n != 1 else ''}", ((sx + sw * 0.65), ys[-1], sh + 0.15)),
        (4, f"Tropfer alle {round(inn.get('echt', step) * 100)} cm", ((sx + sw * 0.45), ys[0], sh + 0.15)),
    ]
    if inn.get("sensor"):
        o += f'<g transform="translate(0 {-sh * L.U:.1f})">{L.soilsensor(sx + sw - 0.5 if links else sx + 0.5, sy + 0.25, s)}</g>'
        bd.append((5, "Bodensensor", (sx + sw - 0.5 if links else sx + 0.5, sy + 0.25, sh + 0.6)))
    if hoch:
        bd.append((len(bd) + 1, "Schnitt: Kies, Erde, Mulch", (x0 + W + 0.3, y0 + D * 0.8, 0.35)))
    return o, bd, g


def _haus(s: dict[str, Any], W: float, D: float, inn: dict[str, Any], state: str) -> tuple[str, list[tuple[int, str, tuple[float, float, float]]], tuple[float, float]]:
    x0, y0, w, d, h, rh = 1.0, 0.8, W, D, 2.0, 3.1
    g = (w + 2.6, d + 1.8)
    o = L.ground(g[0], g[1], s) + L.gshadow(x0, y0, w, d, 1.5, 0.5, 0.12) + L.flat(x0, y0, w, d, L.lg("#d7cfbc", "#bdb5a2", 0, 0, 1, 1), 0.04, "#9a928a", 1)
    pt = L.pt
    o += _glass([pt(x0, y0, 0), pt(x0 + w, y0, 0), pt(x0 + w, y0, h), pt(x0, y0, h)], 0.3) + _glass([pt(x0, y0, 0), pt(x0, y0 + d, 0), pt(x0, y0 + d, h), pt(x0, y0 + d / 2, rh), pt(x0, y0, h)], 0.3)
    o += _glass([pt(x0, y0, h), pt(x0 + w, y0, h), pt(x0 + w, y0 + d / 2, rh), pt(x0, y0 + d / 2, rh)], 0.22)
    mid = y0 + d / 2
    hxl = x0 + 0.8 if inn["zuleitung"] == "links" else x0 + w - 0.8
    xa, xb = (hxl, x0 + w - 0.7) if inn["zuleitung"] == "links" else (x0 + 0.7, hxl)
    beete = int(inn.get("beete", 1))
    bd_d = min(1.15, (d - 0.9) / max(1, beete) - 0.2)
    positions = [y0 + 0.45] if beete == 1 else [y0 + 0.45, y0 + d - 0.45 - bd_d]
    n = int(inn["reihen"])
    z1 = 0.73
    step = float(inn["tropfer"])
    for k, by in enumerate(positions):
        o += L.box(x0 + 0.5, by, 0.04, w - 1.0, bd_d, 0.66, L.WOOD) + L.flat(x0 + 0.6, by + 0.08, w - 1.2, bd_d - 0.16, L.lg("#6a4a2c", "#4a3220", 0, 0, 1, 1), 0.7)
        ys = [by + 0.08 + (bd_d - 0.16) * (i + 0.5) / n for i in range(n)]
        cnt = min(26, int((xb - xa - 0.4) / step))
        for ly in ys:
            o += _pipe_z([(xa, ly), (xb, ly)], z1, "drop", False, state) + _drips([xa + 0.4 + i * step for i in range(max(0, cnt))], ly, z1, state)
        o += _pipe_z([(hxl, mid), (hxl, ys[0] if k == 0 else ys[-1])], 0.2, "zone", False, state)
        pl = sorted([(x0 + 1.1 + i * 0.7, py) for i in range(max(1, int((w - 1.6) / 0.7))) for py in (by + bd_d * 0.15, by + bd_d * 0.6)], key=lambda t_: t_[0] + t_[1])
        for i, (px, py) in enumerate(pl[:28]):
            o += L.plant(px, py, 0.7, "tomato" if i % 3 else ("lett" if k == 0 else "cab"), s, 0.8)
    zu = x0 + w + 0.6 if inn["zuleitung"] == "rechts" else x0 - 0.6
    o += _pipe_z([(zu, mid), (hxl, mid)], 0.12, "haupt", False, state) + L.node(hxl, mid, "haupt", False, state)
    neb = int(inn.get("nebel", 0))
    zn = 2.05
    if neb:
        nx = x0 + w - 0.7
        a, b = P(nx, mid, 0)
        a2, b2 = P(nx, mid, zn)
        o += L.line((a, b), (a2, b2), "#6b727c", 3.4) + _pipe_z([(x0 + 0.6, mid), (nx, mid)], zn, "drop", False, "idle")
        for i in range(neb):
            px = x0 + 0.8 + i * (w - 1.6) / max(1, neb - 1) if neb > 1 else x0 + w / 2
            c, e = P(px, mid, zn)
            o += L.circ(c, e + 3, 1.7, "#2f7bd4") + L.circ(c, e + 9, 5, "#e6f6ff", 0.55) + L.circ(c - 3, e + 14, 4, "#e6f6ff", 0.4)
    o += L.magnetventil(zu, mid - 0.6, s) + L.kugelhahn(zu, mid + 0.5, s)
    o += _glass([pt(x0, y0 + d, 0), pt(x0 + w, y0 + d, 0), pt(x0 + w, y0 + d, h), pt(x0, y0 + d, h)], 0.10) + _glass([pt(x0 + w, y0, 0), pt(x0 + w, y0 + d, 0), pt(x0 + w, y0 + d, h), pt(x0 + w, y0 + d / 2, rh), pt(x0 + w, y0, h)], 0.10)
    o += _glass([pt(x0, y0 + d, h), pt(x0 + w, y0 + d, h), pt(x0 + w, y0 + d / 2, rh), pt(x0, y0 + d / 2, rh)], 0.14)
    sp = max(4, int(w / 0.9))
    for i in range(sp + 1):
        o += L.line(P(x0 + i * w / sp, y0 + d, 0), P(x0 + i * w / sp, y0 + d, h), "#eef1f4", 1.3, 0.85) + L.line(P(x0 + i * w / sp, y0 + d, h), P(x0 + i * w / sp, y0 + d / 2, rh), "#eef1f4", 1.3, 0.85)
    o += L.line(P(x0, y0 + d / 2, rh), P(x0 + w, y0 + d / 2, rh), "#eef1f4", 2.4)
    for yy in (y0 + d, y0):
        o += L.line(P(x0, yy, h), P(x0 + w, yy, h), "#eef1f4", 2.2)
    bd = [(1, "Hauptleitung mit Magnetventil", (zu, mid, 1.0))]
    for k, by in enumerate(positions):
        bd.append((len(bd) + 1, f"Tropfschlauch Beet {'hinten' if k == 0 else 'vorne'}, {n} Reihe{'n' if n != 1 else ''}", (x0 + w * 0.55, by + bd_d / 2, 1.0)))
    if neb:
        bd.append((len(bd) + 1, f"Sprühnebel, {neb} Düse{'n' if neb != 1 else ''}", (x0 + w * 0.4, mid, 2.4)))
    if inn.get("klima") or inn.get("sensor"):
        a, b = P(x0 + w / 2, mid, 2.7)
        o += f'<rect x="{a - 5:.1f}" y="{b - 3:.1f}" width="10" height="7" rx="2" fill="#fff" stroke="#8a929c" stroke-width=".8"/>' + L.circ(a, b + 0.5, 1.6, "#2fbf71")
        bd.append((len(bd) + 1, "Temperatur und Feuchte", (x0 + w / 2 + 1.1, mid + 0.4, 3.2)))
    if inn.get("luefter"):
        fa, fb = P(x0, mid, 2.15)
        o += L.circ(fa, fb, 9, "#e8eef2", 1, "#8a929c", 1.2) + "".join(L.line((fa, fb), (fa + 8 * math.cos(k), fb + 8 * math.sin(k)), "#8a929c", 1.2) for k in (0, 1.57, 3.14, 4.71))
        bd.append((len(bd) + 1, "Lüfter", (x0, mid, 2.5)))
    return o, bd, g


def render(e: dict[str, Any], saison: str, state: str = "idle") -> dict[str, Any]:
    """Großansicht eines Elements. ``e`` braucht typ, b, t und optional innen (sonst die Standardverlegung)."""
    typ = e["typ"]
    if not I.verlegbar(typ):
        raise ValueError("nicht verlegbar")
    W, D = max(e["b"], e["t"]), min(e["b"], e["t"])
    inn = e.get("innen") or I.standard(typ, e["b"], e["t"])
    s = L.SEA[SEASONS.get(saison, "summer")]
    state = state if state in ("idle", "run", "winter") else "idle"
    if s is L.SEA["winter"]:
        state = "winter"
    # große Elemente verkleinern, damit sie auf den Bildschirm passen (wie im Konzept höchstens rund 8 m lang)
    haus = I.VERLEGBAR[typ] == "haus"
    f = max(0.5, min(3.5, (6.4 if haus else 6.0) / W))
    Wd, Dd = W * f, D * f
    zeichen = {**inn, "tropfer": max(0.26, float(inn["tropfer"]) * f), "echt": float(inn["tropfer"])}
    if haus:
        body, bd, g = _haus(s, max(3.0, Wd), max(2.2, min(Dd, 5.0)), zeichen, state)
    else:
        body, bd, g = _beet(s, typ, max(1.4, Wd), max(0.8, min(Dd, 4.2)), zeichen, state)
    L.GW, L.GD = g
    out = body + "".join(_badge(x, y, z, n) for n, _, (x, y, z) in bd)
    xs = [P(0, 0, 0)[0], P(g[0], 0, 0)[0], P(g[0], g[1], 0)[0], P(0, g[1], 0)[0]]
    ys = [P(0, 0, 0)[1], P(g[0], 0, 0)[1], P(g[0], g[1], 0)[1], P(0, g[1], 0)[1]]
    x0, x1 = min(xs) - 30, max(xs) + 30
    y0, y1 = min(ys) - (4.2 if haus else 2.2) * L.U, max(ys) + 0.62 * L.U + 16
    w, h = round(x1 - x0), round(y1 - y0)
    svg = (f'<svg class="gagsvg" xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {w} {h}" role="img" aria-label="Großansicht {html.escape(typ)}" '
           f'preserveAspectRatio="xMidYMid meet"><defs>{"".join(L.DEFS.values())}</defs>{out}</svg>')
    return {"svg": svg, "w": w, "h": h, "legende": [{"n": n, "t": t} for n, t, _ in bd], "kennzahlen": I.kennzahlen(typ, e["b"], e["t"], inn),
            "innen": inn, "massstab": round(f, 3)}
