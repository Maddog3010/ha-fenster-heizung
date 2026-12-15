"""Zeichenbibliothek der Szene (Modul 10): Schrägansicht in Vektorgrafik mit Verläufen, Fenstern, Türen, Bäumen, Technik und Jahreszeiten.

Das ist die Bibliothek, mit der das Konzept gezeichnet wurde. Reine Python-Funktionen ohne Home-Assistant-Importe, jede liefert SVG-Text.
Koordinaten sind Meter im Garten (x nach rechts unten, y nach links unten, z nach oben). ``s`` ist eine Jahreszeit aus ``SEA``.
"""
# ruff: noqa
# flake8: noqa
# pylint: skip-file
from __future__ import annotations

import math
import random

U = 22
DEFS = {}
def shade(h, f):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    r, g, b = [int(h[i:i+2], 16) for i in (0, 2, 4)]
    return '#%02x%02x%02x' % tuple(max(0, min(255, int(c * f))) for c in (r, g, b))
def _id(p, *a): return p + ''.join(str(c).lstrip('#').replace('.', '_').replace('-', 'm') for c in a)
def lg(c1, c2, x1=0, y1=0, x2=0, y2=1):
    i = _id('l', c1, c2, x1, y1, x2, y2)
    DEFS[i] = f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
    return f'url(#{i})'
def rg(c1, c2, fx=.35, fy=.3, r=.8):
    i = _id('r', c1, c2, fx, fy, r)
    DEFS[i] = f'<radialGradient id="{i}" cx=".5" cy=".5" r="{r}" fx="{fx}" fy="{fy}"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></radialGradient>'
    return f'url(#{i})'
DEFS['shd'] = '<radialGradient id="shd"><stop offset="0" stop-color="#17261a" stop-opacity=".5"/><stop offset=".55" stop-color="#17261a" stop-opacity=".2"/><stop offset="1" stop-color="#17261a" stop-opacity="0"/></radialGradient>'
DEFS['glow'] = '<radialGradient id="glow"><stop offset="0" stop-color="#fff0a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffd54a" stop-opacity="0"/></radialGradient>'

def P(x, y, z=0): return ((x - y) * 0.866 * U, (x + y) * 0.5 * U - z * U)
def pt(x, y, z=0):
    a, b = P(x, y, z); return f'{a:.1f},{b:.1f}'
def poly(pts, fill, stroke='none', sw=0, op=1):
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}" stroke-linejoin="round"/>'
def line(a, b, col, w, op=1):
    return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{col}" stroke-width="{w}" stroke-linecap="round" opacity="{op}"/>'
def circ(cx, cy, r, fill, op=1, stroke='none', sw=0):
    return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}" opacity="{op}" stroke="{stroke}" stroke-width="{sw}"/>'
def ell(cx, cy, rx, ry, fill, op=1):
    return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{fill}" opacity="{op}"/>'
def shadow(cx, cy, rx, ry, op=1):
    return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="url(#shd)" opacity="{op}"/>'

SEA = {
 'summer': dict(g1='#7fbd55', g2='#6fae48', leaf='#58a840', leaf2='#3b8a33', hi='#8ed06a', roof='#8a8e98', soil='#6f4c34', plant='#62b448', path='#d9cdb0', water='#4aa8d8', hedge='#3f8f3a', conif='#2c6e45', trunk='#6b4a2a', fruit='#e0483a', fence='#f4efe4', glass='#cdeaf6', edge='#8b6a47', snow=False),
 'spring': dict(g1='#98cf6e', g2='#86c15f', leaf='#95d06a', leaf2='#6fb455', hi='#b6e88c', roof='#8a8e98', soil='#76503a', plant='#a8de7c', path='#d9cdb0', water='#58b4de', hedge='#68b04c', conif='#3a7d4c', fruit='#f6b8cb', edge='#8b6a47', snow=False, trunk='#6b4a2a', fence='#f4efe4', glass='#cdeaf6'),
 'autumn': dict(g1='#b3a855', g2='#a39a48', leaf='#e08a2e', leaf2='#bd541d', hi='#f2b25a', roof='#858993', soil='#664530', plant='#cf7d2c', path='#cbbf9c', water='#4a95b8', hedge='#8a9a3a', conif='#2d5e40', trunk='#5f4326', fruit='#c93a2a', fence='#ece5d4', glass='#c7e1ec', edge='#7e603f', snow=False),
 'winter': dict(g1='#f6f9fc', g2='#e4ecf4', leaf='#ffffff', leaf2='#e4ecf3', hi='#ffffff', roof='#eef3f8', soil='#e9eef3', plant='#ffffff', path='#e1e5ea', water='#cfe6f3', hedge='#3f6f52', conif='#2a5a45', trunk='#6b4a2a', fruit='#ffffff', fence='#f7f8f9', glass='#e3f1f9', edge='#c3ced8', snow=True),
}
for _k, _v in SEA.items():
    for _kk, _vv in SEA['summer'].items(): _v.setdefault(_kk, _vv)
WALL = '#b32e29'
TRIM = '#f4eee2'

def box(x, y, z, w, d, h, col, rim=.6):
    L = [pt(x, y + d, z), pt(x + w, y + d, z), pt(x + w, y + d, z + h), pt(x, y + d, z + h)]
    R = [pt(x + w, y, z), pt(x + w, y + d, z), pt(x + w, y + d, z + h), pt(x + w, y, z + h)]
    T = [pt(x, y, z + h), pt(x + w, y, z + h), pt(x + w, y + d, z + h), pt(x, y + d, z + h)]
    sk = shade(col, .55)
    return (poly(L, lg(shade(col, .98), shade(col, .74)), sk, rim) + poly(R, lg(shade(col, .78), shade(col, .54)), sk, rim) + poly(T, lg(shade(col, 1.14), shade(col, .98)), sk, rim))
def flat(x, y, w, d, col, z=0.03, stroke='none', sw=0, op=1):
    return poly([pt(x, y, z), pt(x + w, y, z), pt(x + w, y + d, z), pt(x, y + d, z)], col, stroke, sw, op)
def gshadow(x, y, w, d, dx=1.3, dy=.5, op=.22):
    return poly([pt(x, y + d, .02), pt(x + w, y + d, .02), pt(x + w + dx, y + d + dy, .02), pt(x + w + dx, y + dy, .02), pt(x + w, y, .02), pt(x + dx * .4, y + d, .02)], '#10230f', 'none', 0, op)

# ---------- Fenster, Tür ----------
def win(x, y, z, w, h, axis, s, shut=True):
    def Q(u, v): return pt(x + u, y, z + v) if axis == 'x' else pt(x, y + u, z + v)
    def Qp(u, v): return P(x + u, y, z + v) if axis == 'x' else P(x, y + u, z + v)
    glass = lg('#ffe9a8', '#f2b94f') if s['snow'] else lg('#9ccbe8', '#e6f3fb')
    o = ''
    if shut:
        o += poly([Q(-.38, 0), Q(-.06, 0), Q(-.06, h), Q(-.38, h)], lg('#8a2a26', '#5e1815'), '#4a1210', .5)
        o += poly([Q(w + .06, 0), Q(w + .38, 0), Q(w + .38, h), Q(w + .06, h)], lg('#8a2a26', '#5e1815'), '#4a1210', .5)
    o += poly([Q(-.09, -.09), Q(w + .09, -.09), Q(w + .09, h + .09), Q(-.09, h + .09)], TRIM)
    o += poly([Q(0, 0), Q(w, 0), Q(w, h), Q(0, h)], glass, '#d9d2c2', .6)
    o += line(Qp(w / 2, 0), Qp(w / 2, h), TRIM, 1.2) + line(Qp(0, h / 2), Qp(w, h / 2), TRIM, 1.2)
    o += poly([Q(.08, .08), Q(.42, .08), Q(.16, h * .5), Q(.08, h * .5)], '#ffffff', 'none', 0, .38)
    o += poly([Q(-.16, -.02), Q(w + .16, -.02), Q(w + .16, -.14), Q(-.16, -.14)], '#cfc8b8', '#a39c8c', .5)
    return o
def door(x, y, s, dh=2.0):
    o = box(x - .12, y, 0, 1.24, .42, .13, '#a29c92')
    o += poly([pt(x - .08, y, 0), pt(x + 1.08, y, 0), pt(x + 1.08, y, dh + .08), pt(x - .08, y, dh + .08)], TRIM)
    o += poly([pt(x, y, .13), pt(x + 1, y, .13), pt(x + 1, y, dh), pt(x, y, dh)], lg('#7a4a2a', '#4b2c17'), '#3a2010', .6)
    o += poly([pt(x + .22, y, dh * .55), pt(x + .78, y, dh * .55), pt(x + .78, y, dh * .9), pt(x + .22, y, dh * .9)], lg('#ffe9a8', '#f2b94f') if s['snow'] else lg('#9ccbe8', '#e6f3fb'), TRIM, .8)
    a, b = P(x + .84, y, dh * .45); o += circ(a, b, 1.5, '#e8c25a', 1, '#8a6a1a', .5)
    return o

# ---------- Dach ----------
def roof(x, y, w, d, h, rh, s, e=.35, ice=True):
    rc = s['roof']; yf = y + d + e; yb = y - e; ym = y + d / 2; ze = h - .2; zt = h + rh; X0, X1 = x - e, x + w + e
    back = [pt(X0, yb, ze), pt(X1, yb, ze), pt(X1, ym, zt), pt(X0, ym, zt)]
    front = [pt(X0, yf, ze), pt(X1, yf, ze), pt(X1, ym, zt), pt(X0, ym, zt)]
    o = poly(back, lg(shade(rc, 1.08), shade(rc, .88)), shade(rc, .6), .7)
    o += poly(front, lg(shade(rc, .98), shade(rc, .70)), shade(rc, .55), .8)
    for t in [.16, .32, .48, .64, .8]:
        yy = yf + (ym - yf) * t; zz = ze + (zt - ze) * t
        o += line(P(X0, yy, zz), P(X1, yy, zz), '#000', .8, .17)
        for j in range(int((w + 2 * e) / .55)):
            px = X0 + (j + (t * 6 % 2) * .5) * .55
            if px < X1: o += line(P(px, yy, zz), P(px, yy + (ym - yf) * .16, zz + (zt - ze) * .16), '#000', .6, .1)
    o += poly([pt(X0, yf, ze), pt(X1, yf, ze), pt(X1, yf, ze - .24), pt(X0, yf, ze - .24)], '#efe9dc', '#b8b1a0', .5)
    o += line(P(X0, ym, zt), P(X1, ym, zt), shade(rc, 1.25), 3)
    o += line(P(X1, yf, ze), P(X1, ym, zt), '#efe9dc', 2.6) + line(P(X1, yb, ze), P(X1, ym, zt), '#efe9dc', 2.6)
    if s['snow']:
        sf = [pt(X0, yf + .02, ze + .12), pt(X1, yf + .02, ze + .12), pt(X1, ym + .03, zt + .1), pt(X0, ym + .03, zt + .1)]
        sb = [pt(X0, yb + .02, ze + .12), pt(X1, yb + .02, ze + .12), pt(X1, ym - .03, zt + .1), pt(X0, ym - .03, zt + .1)]
        o += poly(sb, lg('#ffffff', '#e3edf6'), '#ffffff', 3.5)
        o += poly(sf, lg('#ffffff', '#cbdceb'), '#ffffff', 3.5)
        o += line(P(X0, yf + .05, ze + .05), P(X1, yf + .05, ze + .05), '#bcd0e2', 1.4, .9)
        n = int((w + 2 * e) / .5)
        for j in range(n + 1):
            a, b = P(X0 + j * (X1 - X0) / n, yf, ze + .02); o += circ(a, b + 1, 3.4, '#ffffff')
        if ice:
            for j in range(1, int(w / 1.0)):
                px = X0 + j * (w + 2 * e) / int(w / 1.0) - .2
                o += poly([pt(px - .09, yf, ze - .22), pt(px + .09, yf, ze - .22), pt(px, yf, ze - .22 - (.35 + .2 * (j % 2)))], '#d6edf9', '#b6d6e8', .4, .95)
    return o

def gable(x, y, w, d, h, rh, wall, s, wins=(), door_at=None, rwin=True, chim=True, ww=1.0):
    o = gshadow(x, y, w, d, 1.5, .6)
    Lp = [pt(x, y + d, 0), pt(x + w, y + d, 0), pt(x + w, y + d, h), pt(x, y + d, h)]
    Rp = [pt(x + w, y, 0), pt(x + w, y + d, 0), pt(x + w, y + d, h), pt(x + w, y, h)]
    G = [pt(x + w, y, h), pt(x + w, y + d, h), pt(x + w, y + d / 2, h + rh)]
    o += poly(Lp, lg(shade(wall, 1.02), shade(wall, .74)), shade(wall, .5), .7)
    o += poly(Rp, lg(shade(wall, .8), shade(wall, .56)), shade(wall, .45), .7)
    o += poly(G, lg(shade(wall, .82), shade(wall, .62)), shade(wall, .45), .7)
    z = .5
    while z < h - .1:
        o += line(P(x, y + d, z), P(x + w, y + d, z), '#000', .7, .15) + line(P(x + w, y, z), P(x + w, y + d, z), '#000', .7, .15); z += .36
    base = .42
    o += poly([pt(x, y + d, 0), pt(x + w, y + d, 0), pt(x + w, y + d, base), pt(x, y + d, base)], lg('#8f8a80', '#625e57'))
    o += poly([pt(x + w, y, 0), pt(x + w, y + d, 0), pt(x + w, y + d, base), pt(x + w, y, base)], lg('#6f6c65', '#4b4842'))
    o += line(P(x + w, y + d, 0), P(x + w, y + d, h), TRIM, 2.4) + line(P(x, y + d, 0), P(x, y + d, h), TRIM, 2)
    for wx in wins: o += win(x + wx, y + d, h * .36, ww, h * .42, 'x', s)
    if door_at is not None: o += door(x + door_at, y + d, s, min(2.0, h - .3))
    if rwin: o += win(x + w, y + d / 2 - .5, h * .36, ww, h * .42, 'y', s, shut=True)
    o += roof(x, y, w, d, h, rh, s)
    if chim:
        cx0, cz = x + w * .24, h + rh * .5
        o += box(cx0, y + d / 2 - .38, cz, .66, .76, 1.15, '#8a4f3e')
        o += box(cx0 - .06, y + d / 2 - .44, cz + 1.15, .78, .88, .12, '#b8aea0')
        if s['snow']:
            o += flat(cx0 - .06, y + d / 2 - .44, .78, .88, '#ffffff', cz + 1.27)
            sx, sy = P(cx0 + .3, y + d / 2, cz + 1.5)
            for i, (r, op) in enumerate([(5, .75), (7.5, .55), (10.5, .35), (14, .2)]):
                o += circ(sx + i * 3.5, sy - i * 9, r, '#f2f5f8', op)
    return o

def house(x, y, s, w=6, d=4): return gable(x, y, w, d, 3.0, 2.0, WALL, s, wins=(.55, 4.35), door_at=2.5, rwin=True, chim=True)
def shed(x, y, s): return gable(x, y, 3, 3, 2.0, 1.2, '#a9302b', s, wins=(1.9,), door_at=.5, rwin=False, chim=False, ww=.8)
def pumpenhaus(x, y, s): return gable(x, y, 2, 2, 1.4, .8, '#b8453a', s, wins=(.7,), door_at=None, rwin=False, chim=False, ww=.6)

# ---------- Gewächshaus ----------
def greenhouse(x, y, s, w=3.4, d=2.6, h=1.6, rh=1.0):
    gl = s['glass']; fr = '#f6f4ee'; o = gshadow(x, y, w, d, 1.3, .5, .18)
    o += box(x - .06, y - .06, 0, w + .12, d + .12, .24, '#8a8174')
    rnd = random.Random(5)
    for i in range(4):
        px = x + .55 + i * .75
        for (py, zz) in [(y + .6, .24), (y + d - .6, .24)]:
            a, b = P(px, py, zz)
            o += f'<rect x="{a-3.6:.1f}" y="{b-5:.1f}" width="7.2" height="5" rx="1" fill="#b5532f"/>'
            if not s['snow'] or True:
                col = ['#62b448', '#4a9a3a', '#78c455', '#3f8a35'][i % 4]
                o += circ(a, b - 9, 5.4, rg(shade(col, 1.25), shade(col, .75))) + circ(a - 2, b - 11, 2.2, shade(col, 1.35), .8)
                if i % 2 == 0 and not s['snow']: o += circ(a + 2, b - 13, 1.8, '#e0483a')
    A = .5 if not s['snow'] else .72
    o += poly([pt(x, y, h), pt(x + w, y, h), pt(x + w, y + d / 2, h + rh), pt(x, y + d / 2, h + rh)], lg('#ffffff', gl, 0, 0, 1, 1), fr, 1.1, A)
    o += poly([pt(x + w, y, 0.24), pt(x + w, y + d, 0.24), pt(x + w, y + d, h), pt(x + w, y, h)], lg(shade(gl, 1.0), shade(gl, .8), 0, 0, 1, 1), fr, 1.3, A)
    o += poly([pt(x + w, y, h), pt(x + w, y + d, h), pt(x + w, y + d / 2, h + rh)], lg(shade(gl, .98), shade(gl, .8), 0, 0, 1, 1), fr, 1.3, A)
    o += poly([pt(x, y + d, .24), pt(x + w, y + d, .24), pt(x + w, y + d, h), pt(x, y + d, h)], lg('#ffffff', gl, 0, 0, 1, 1), fr, 1.5, A)
    o += poly([pt(x, y + d, h), pt(x + w, y + d, h), pt(x + w, y + d / 2, h + rh), pt(x, y + d / 2, h + rh)], lg('#ffffff', shade(gl, .92), 0, 0, 1, 1), fr, 1.4, A)
    n = int(w / .85)
    for i in range(1, n + 1):
        px = x + i * w / n
        o += line(P(px, y + d, .24), P(px, y + d, h), fr, 1.5)
        o += line(P(px, y + d, h), P(px, y + d / 2, h + rh), fr, 1.2)
    o += line(P(x, y + d, h * .62), P(x + w, y + d, h * .62), fr, 1.2)
    o += line(P(x + w, y, h * .62), P(x + w, y + d, h * .62), fr, 1.2)
    o += line(P(x, y + d / 2, h + rh), P(x + w, y + d / 2, h + rh), fr, 2.6)
    dx = x + w * .5 - .45
    o += poly([pt(dx, y + d, .24), pt(dx + .9, y + d, .24), pt(dx + .9, y + d, h * .95), pt(dx, y + d, h * .95)], 'rgba(255,255,255,.35)', fr, 2)
    a, b = P(dx + .78, y + d, h * .5); o += circ(a, b, 1.3, '#9a9a9a')
    o += poly([pt(x + .15, y + d, h * .9), pt(x + .75, y + d, h * .9), pt(x + .45, y + d, h * 1.4)], '#ffffff', 'none', 0, .0)
    o += poly([pt(x + .35, y + d, .5), pt(x + .75, y + d, .4), pt(x + .75, y + d, h - .2), pt(x + .55, y + d, h - .2)], '#ffffff', 'none', 0, .3)
    if s['snow']:
        o += poly([pt(x, y + d + .02, h + .02), pt(x + w, y + d + .02, h + .02), pt(x + w, y + d / 2 + .08, h + rh + .02), pt(x, y + d / 2 + .08, h + rh + .02)], lg('#ffffff', '#dbe8f3'), '#ffffff', 2.5, .95)
    return o

# ---------- Bäume ----------
def bare_branches(bx, by, k, snow):
    o = ''
    def br(x0, y0, ang, ln, dep):
        nonlocal o
        if dep == 0: return
        x1 = x0 + math.sin(ang) * ln; y1 = y0 - math.cos(ang) * ln
        o += line((x0, y0), (x1, y1), '#5a4029', max(1.0, dep * 1.15 * k))
        if snow and dep <= 3: o += ell((x0 + x1) / 2, (y0 + y1) / 2 - 1.6, ln * .4, 1.9 * k, '#ffffff', .96)
        br(x1, y1, ang - .55, ln * .74, dep - 1); br(x1, y1, ang + .5, ln * .78, dep - 1)
    ty = by - 2.3 * U * k
    br(bx, ty, 0, 17 * k, 4); br(bx, ty + 4 * k, -.95, 14 * k, 3); br(bx, ty + 4 * k, .95, 14 * k, 3)
    return o

def trunk(bx, by, k, tc):
    return poly([f'{bx-4.2*k:.1f},{by+1.5:.1f}', f'{bx+4.2*k:.1f},{by+1.5:.1f}', f'{bx+2.2*k:.1f},{by-2.4*U*k:.1f}', f'{bx-2.2*k:.1f},{by-2.4*U*k:.1f}'], lg(shade(tc, 1.25), shade(tc, .62), 0, 0, 1, 0), shade(tc, .5), .6) + \
        line((bx - 1 * k, by), (bx - .4 * k, by - 2 * U * k), shade(tc, .5), .8, .5)

def tree_leaf(x, y, s, k=1.0, fruit=False, blossom=False):
    bx, by = P(x, y, 0); o = shadow(bx + 12 * k, by + 3, 30 * k, 10 * k)
    o += trunk(bx, by, k, s['trunk'])
    cy = by - 2.9 * U * k
    if s['snow']:
        o += bare_branches(bx, by, k, True)
        return o
    rnd = random.Random(int(x * 13 + y * 7))
    L1, L2, HI = s['leaf'], s['leaf2'], s['hi']
    for dx, dy, r in [(-17, 10, 13), (17, 10, 13), (0, 15, 14), (-9, -4, 15), (10, -4, 15), (0, -14, 13)]:
        o += circ(bx + dx * k, cy + dy * k, r * k, rg(shade(L2, 1.1), shade(L2, .62)))
    for dx, dy, r in [(-13, 4, 11), (12, 3, 11), (0, -8, 13), (-4, 9, 10), (7, 10, 9), (-12, -6, 8)]:
        o += circ(bx + dx * k, cy + dy * k, r * k, rg(shade(L1, 1.18), shade(L1, .78)))
    for dx, dy, r in [(-8, -13, 6), (5, -17, 5), (-15, -2, 5), (12, -8, 4.5)]:
        o += circ(bx + dx * k, cy + dy * k, r * k, rg(shade(HI, 1.1), L1), .9)
    if blossom:
        for dx, dy in [(-12, 2), (8, -6), (14, 8), (-4, 10), (0, -12), (-14, 12), (4, 2), (-8, -9)]:
            o += circ(bx + dx * k, cy + dy * k, 3.6 * k, '#f6b8cb') + circ(bx + dx * k, cy + dy * k, 1.3 * k, '#fff3f6')
    if fruit:
        for dx, dy in [(-12, 4), (6, -4), (12, 9), (-3, 12), (-1, -10), (-14, 14), (9, 15)]:
            o += circ(bx + dx * k, cy + dy * k, 3.3 * k, rg('#ff8a7a', s['fruit'])) + circ(bx + dx * k - 1, cy + dy * k - 1, 1 * k, '#ffffff', .8)
    if s is SEA['autumn']:
        for dx in (-22, -14, 20, 26, 8):
            o += ell(bx + dx * k, by + (4 + (dx % 5)) * k, 3.2 * k, 1.5 * k, '#d9822b', .9)
    return o

def tree_conif(x, y, s, k=1.0, deco=False):
    bx, by = P(x, y, 0); o = shadow(bx + 12 * k, by + 3, 28 * k, 9 * k)
    o += f'<rect x="{bx-2.6*k:.1f}" y="{by-9*k:.1f}" width="{5.2*k:.1f}" height="{9*k:.1f}" fill="{lg("#8a5e36","#4f341c",0,0,1,0)}"/>'
    c = s['conif']
    for i, (w, hh, off) in enumerate([(30, 30, 6), (25, 28, 26), (20, 26, 44), (14, 24, 60)]):
        top = by - (off + hh) * k; bot = by - off * k
        pts = [(bx, top)]
        n = 6
        for j in range(n + 1):
            fx = -1 + 2 * j / n; pts.append((bx + fx * w * k, bot + (3.2 if j % 2 else -1.0) * k))
        o += poly([f'{a:.1f},{b:.1f}' for a, b in pts], lg(shade(c, 1.4), shade(c, .6), 0, 0, 1, 0), shade(c, .5), .6)
        for fx in (-.5, 0, .5):
            o += line((bx, top + 6 * k), (bx + fx * w * k, bot - 1 * k), shade(c, .55), .8, .45)
        if s['snow']:
            hh2 = (bot - top)
            sp = [(bx, top), (bx + w * .6 * k, top + hh2 * .62), (bx + w * .38 * k, top + hh2 * .52), (bx + w * .2 * k, top + hh2 * .68), (bx, top + hh2 * .55), (bx - w * .22 * k, top + hh2 * .7), (bx - w * .38 * k, top + hh2 * .52), (bx - w * .6 * k, top + hh2 * .62)]
            o += poly([f'{a:.1f},{b:.1f}' for a, b in sp], lg('#ffffff', '#d3e3f0', 0, 0, 1, 1), '#ffffff', 1.5, .97)
    if deco:
        for dx, dy, cc in [(-8, 22, '#ffd54a'), (7, 34, '#ff6b6b'), (-3, 46, '#ffd54a'), (9, 14, '#6bd0ff'), (-10, 36, '#6bd0ff')]:
            o += circ(bx + dx * k, by - dy * k, 2.6 * k, cc)
        o += circ(bx, by - 86 * k, 4 * k, '#ffd54a')
    return o

# ---------- Hecke, Zaun ----------
def hedge(x, y, w, d, s, h=.9):
    o = flat(x - .1, y - .1, w + .5, d + .5, '#10230f', .02, 'none', 0, .16)
    alongx = w >= d; n = max(2, int((w if alongx else d) * 1.5))
    for i in range(n):
        t = (i + .5) / n
        px, py = (x + t * w, y + d / 2) if alongx else (x + w / 2, y + t * d)
        cx, cy = P(px, py, h * .55)
        c = s['hedge']
        o += ell(cx, cy + 3, 15.5, 12.5, lg(shade(c, 1.0), shade(c, .55)))
        o += ell(cx, cy - 1, 14, 11.5, rg(shade(c, 1.3), shade(c, .7)))
        o += circ(cx - 4, cy - 5, 3.4, shade(c, 1.45), .7)
        if s['snow']: o += ell(cx, cy - 7, 12.5, 4.6, lg('#ffffff', '#d7e5f1'), .97)
    return o

def fence(x0, y0, x1, y1, s):
    c = s['fence']; n = int(max(abs(x1 - x0), abs(y1 - y0)))
    o = f'<line x1="{P(x0,y0,0)[0]+4:.1f}" y1="{P(x0,y0,0)[1]+3:.1f}" x2="{P(x1,y1,0)[0]+4:.1f}" y2="{P(x1,y1,0)[1]+3:.1f}" stroke="#10230f" stroke-width="5" opacity=".16" stroke-linecap="round"/>'
    for z in (.32, .68): o += line(P(x0, y0, z), P(x1, y1, z), shade(c, .8), 2.6)
    m = n * 2
    for i in range(m + 1):
        t = i / m; px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        a, b = P(px, py, 0); ty = b - .98 * U
        o += poly([f'{a-2.3:.1f},{b:.1f}', f'{a+2.3:.1f},{b:.1f}', f'{a+2.3:.1f},{ty+3.2:.1f}', f'{a:.1f},{ty:.1f}', f'{a-2.3:.1f},{ty+3.2:.1f}'], lg('#ffffff', shade(c, .8), 0, 0, 1, 0), shade(c, .6), .5)
        if s['snow']: o += ell(a, ty + 1, 2.6, 1.5, '#ffffff', .98)
    return o

# ---------- Beete ----------
def plant(px, py, z, kind, s, big=1.0):
    bx, by = P(px, py, z)
    if s['snow']: return ''
    pl = s['plant']; sp = s is SEA['spring']; k = (.62 if sp else 1.0) * big
    if kind == 'cab':
        o = circ(bx, by - 5 * k, 6.4 * k, rg(shade(pl, 1.3), shade(pl, .68)))
        for dx in (-4.4, 4.4): o += ell(bx + dx * k, by - 3 * k, 3.6 * k, 2.8 * k, shade(pl, .85))
        return o + circ(bx - 1.5 * k, by - 7 * k, 2.2 * k, shade(pl, 1.5), .75)
    if kind == 'lett':
        o = ''
        for dx, dy in [(-3.5, 0), (3.5, 0), (0, -2.4), (-1.5, 1.6), (1.8, 1.4)]:
            o += ell(bx + dx * k, by - 3.5 * k + dy * k, 3.8 * k, 2.8 * k, rg(shade(pl, 1.35), shade(pl, .85)))
        return o
    if kind == 'carrot':
        o = ''
        for a in (-.5, 0, .5): o += line((bx, by - 1), (bx + math.sin(a) * 6 * k, by - 1 - math.cos(a) * 8 * k), '#4fa840', 1.5)
        return o + circ(bx, by - 1, 1.8, '#e8892b')
    if kind == 'flower':
        col = ['#ffd54a', '#ff8fa8', '#ffffff', '#b58cf0'][int(abs(px * 3 + py)) % 4]
        o = line((bx, by - 1), (bx, by - 8 * k), '#4a9a3a', 1.4) + ell(bx - 2.6, by - 4, 2.6, 1.3, '#4a9a3a')
        return o + circ(bx, by - 9.5 * k, 3.4 * k, col) + circ(bx, by - 9.5 * k, 1.3 * k, '#e8a020')
    o = line((bx, by), (bx, by - 15 * k), '#8a6a3a', 1.4)
    for dy in (-5, -9, -12): o += ell(bx + (2 if dy % 2 else -2), by + dy * k, 3.4 * k, 2 * k, '#4f9a3a')
    for dx, dy in [(-2.5, -8), (2.5, -11), (0, -5)]: o += circ(bx + dx, by + dy * k, 2.1 * k, '#e0483a')
    return o

def bed(x, y, w, d, s, rows=3):
    wood = '#a47b4f'
    o = gshadow(x, y, w, d, .5, .3, .12)
    o += box(x - .16, y - .16, 0, w + .32, d + .32, .26, wood)
    if s['snow']:
        o += flat(x, y, w, d, lg('#ffffff', '#d9e6f1', 0, 0, 1, 1), .27, '#cfdbe6', 1)
        rnd = random.Random(int(x * 10 + y))
        for i in range(int(w * d * .8)):
            a, b = P(x + rnd.random() * w, y + rnd.random() * d, .27); o += ell(a, b, 7 + rnd.random() * 5, 2.4 + rnd.random() * 1.6, '#ffffff', .85)
        for i in range(rows):
            yy = y + (i + .5) * d / rows; o += line(P(x + .3, yy, .28), P(x + w - .3, yy, .28), '#c4d3e0', 1.6, .8)
        o += poly([pt(x - .16, y - .16, .26), pt(x + w + .16, y - .16, .26), pt(x + w + .16, y + d + .16, .26), pt(x - .16, y + d + .16, .26)], 'none', '#ffffff', 2.6, .9)
        return o
    o += flat(x, y, w, d, lg(shade(s['soil'], 1.15), shade(s['soil'], .85), 0, 0, 1, 1), .27)
    kinds = ['cab', 'lett', 'carrot', 'flower', 'tomato']
    for i in range(rows):
        yy = y + (i + .5) * d / rows
        o += line(P(x + .2, yy + .12, .28), P(x + w - .2, yy + .12, .28), shade(s['soil'], 1.4), 1.2, .55)
        o += line(P(x + .2, yy - .12, .28), P(x + w - .2, yy - .12, .28), shade(s['soil'], .6), 1.6, .6)
    for i in range(rows):
        yy = y + (i + .5) * d / rows; kind = kinds[i % 5]
        nn = int((w - .6) / (.85 if kind in ('cab', 'tomato') else .6))
        for j in range(nn):
            px = x + .45 + j * (w - .9) / max(1, nn - 1)
            if s is SEA['autumn'] and kind == 'cab' and j % 2 == 0:
                a, b = P(px, yy, .28); o += ell(a, b - 4, 6, 5, rg('#ffb25a', '#c9661a')) + line((a, b - 8), (a + 1, b - 10), '#4a7a2a', 1.6)
            else:
                o += plant(px, yy, .28, kind, s)
    return o

def lawn(x, y, w, d, s):
    o = flat(x, y, w, d, lg(shade(s['g1'], 1.1), shade(s['g1'], .96), 0, 0, 1, 1), .03, shade(s['g2'], .8), 1.4)
    rnd = random.Random(3)
    for i in range(int(w * d * 2.2)):
        a, b = P(x + rnd.random() * w, y + rnd.random() * d, .03)
        if not s['snow']: o += line((a, b), (a + rnd.uniform(-2, 2), b - rnd.uniform(3, 5.5)), shade(s['g2'], .72), 1.1, .8)
    return o

def path(x, y, w, d, s):
    o = ''; rnd = random.Random(int(x * 3 + y * 5)); pc = s['path']
    alongx = w >= d; n = int(max(w, d))
    for i in range(n):
        for r in range(max(1, int(round((d if alongx else w) / 1.0)))):
            if alongx: a0, b0 = x + i + .06, y + r * (d / max(1, round(d))) + .06; ww, dd = .88, d / max(1, round(d)) - .12
            else: a0, b0 = x + r * (w / max(1, round(w))) + .06, y + i + .06; ww, dd = w / max(1, round(w)) - .12, .88
            v = rnd.uniform(.93, 1.07)
            o += poly([pt(a0, b0, .05), pt(a0 + ww, b0, .05), pt(a0 + ww, b0 + dd, .05), pt(a0, b0 + dd, .05)], lg(shade(pc, v * 1.08), shade(pc, v * .88), 0, 0, 1, 1), shade(pc, .72), 1.6)
            o += poly([pt(a0 + .05, b0 + dd, .05), pt(a0 + ww, b0 + dd, .05), pt(a0 + ww, b0 + dd, .0), pt(a0 + .05, b0 + dd, .0)], shade(pc, .6), 'none', 0, .5)
            if s['snow']:
                o += ell(*P(a0 + ww / 2, b0 + dd / 2, .06), 9, 3.2, '#ffffff', .85)
    return o

def pond(cx, cy, rx, ry, s):
    def ring(a, b, z): return [pt(cx + a * math.cos(t), cy + b * math.sin(t), z) for t in [i * math.pi / 16 for i in range(32)]]
    o = poly(ring(rx + .5, ry + .5, .02), '#10230f', 'none', 0, .18)
    stones = []
    for i in range(22):
        t = i * 2 * math.pi / 22; stones.append((cy + (ry + .28) * math.sin(t) + cx + (rx + .28) * math.cos(t), t))
    for _, t in sorted(stones, key=lambda z: z[0]):
        if math.sin(t) < 0: o += ell(*P(cx + (rx + .28) * math.cos(t), cy + (ry + .28) * math.sin(t), .08), 6, 4.2, rg('#cfc9bd', '#8f897d'))
    if s['snow']:
        o += poly(ring(rx, ry, .1), rg('#f2f9fe', '#b9d8ec', .4, .3, .9), '#a9cde4', 1)
        a, b = P(cx - .3, cy, .11); o += line((a - 14, b - 4), (a + 6, b + 3), '#9ec6de', 1.2) + line((a + 6, b + 3), (a + 18, b - 2), '#9ec6de', 1.2)
        for dx, dy in [(.8, .4), (-.7, .6), (.2, -.5)]: o += ell(*P(cx + dx, cy + dy, .12), 9, 3, '#ffffff', .9)
    else:
        o += poly(ring(rx, ry, .1), rg('#8fd3f0', s['water'], .4, .3, .95), shade(s['water'], .7), 1)
        o += poly(ring(rx * .6, ry * .6, .11), '#ffffff', 'none', 0, .12)
        a, b = P(cx - .5, cy - .2, .12); o += ell(a, b, 14, 3.6, '#ffffff', .45)
        for dx, dy, rr in [(.7, .3, 6), (-.8, .5, 5), (.1, -.5, 5.2)]:
            a, b = P(cx + dx, cy + dy, .13); o += ell(a, b, rr, rr * .45, rg('#58b84a', '#2f7d33')) + line((a, b), (a + rr, b - 1), s['water'], 1.4, .9)
        a, b = P(cx + .7, cy + .3, .14); o += circ(a, b - 2, 2.8, '#fff3f6') + circ(a, b - 2, 1.1, '#ffd54a')
    for _, t in sorted(stones, key=lambda z: z[0]):
        if math.sin(t) >= 0: o += ell(*P(cx + (rx + .28) * math.cos(t), cy + (ry + .28) * math.sin(t), .1), 6.4, 4.6, rg('#d8d2c6', '#8a8478')) + (ell(*P(cx + (rx + .28) * math.cos(t), cy + (ry + .28) * math.sin(t), .18), 5, 2.4, '#ffffff', .9) if s['snow'] else '')
    ax, ay = P(cx - rx * .8, cy - ry * .6, .1)
    for i, dx in enumerate((-5, -1, 3, 6)):
        o += line((ax + dx, ay), (ax + dx + (i - 1.5), ay - 17 - i * 2), '#5a8a3a' if not s['snow'] else '#a8946a', 1.4)
        o += ell(ax + dx + (i - 1.5), ay - 17 - i * 2, 1.6, 3.4, '#6a4a2a')
    return o

def tank(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 10, by + 4, 26, 9)
    body = lg('#6dbcf0', '#2a6fab', 0, 0, 1, 0)
    o += f'<rect x="{bx-13:.1f}" y="{by-36:.1f}" width="26" height="36" fill="{body}"/>' + ell(bx, by, 13, 5, '#2a6fab')
    for zz in (12, 24): o += f'<rect x="{bx-13:.1f}" y="{by-zz:.1f}" width="26" height="2.4" fill="#1f5a90" opacity=".55"/>'
    o += ell(bx, by - 36, 13, 5, lg('#a5dcfa', '#4a98d4', 0, 0, 1, 1)) + ell(bx, by - 38.5, 5, 2.2, '#2a6fab')
    o += line((bx + 13, by - 8), (bx + 20, by - 8), '#555', 2.4) + circ(bx + 20, by - 6, 2.2, '#c0392b')
    o += poly([f'{bx-10:.1f},{by-33:.1f}', f'{bx-7:.1f},{by-33:.1f}', f'{bx-7:.1f},{by-6:.1f}', f'{bx-10:.1f},{by-6:.1f}'], '#ffffff', 'none', 0, .25)
    if s['snow']: o += ell(bx, by - 37, 12.5, 4.6, '#ffffff', .96)
    return o

def deck(x, y, w, d, s):
    o = gshadow(x, y, w, d, 1.0, .4, .16) + box(x, y, 0, w, d, .22, '#b68a5a')
    n = int(w * 1.6)
    for i in range(1, n):
        px = x + i * w / n; o += line(P(px, y, .22), P(px, y + d, .22), shade('#b68a5a', .72), 1.1, .85)
        if i % 2: o += poly([pt(px - w / n, y, .22), pt(px, y, .22), pt(px, y + d, .22), pt(px - w / n, y + d, .22)], '#ffffff', 'none', 0, .07)
    for (px, py) in [(x + .6, y + d - .5), (x + w - .7, y + d - .5), (x + w / 2, y + d - .45)]:
        bx, by = P(px, py, .22)
        o += poly([f'{bx-5.5:.1f},{by-10:.1f}', f'{bx+5.5:.1f},{by-10:.1f}', f'{bx+4:.1f},{by:.1f}', f'{bx-4:.1f},{by:.1f}'], lg('#d0704a', '#9a3f20'), '#7a2f18', .5)
        if s['snow']: o += ell(bx, by - 11, 6.4, 2.6, '#ffffff', .98)
        else:
            o += circ(bx, by - 14, 7, rg('#7fc65a', '#3f8a33')) + circ(bx - 3, by - 16, 3, '#9ad676', .8)
            o += circ(bx + 2, by - 15, 2.4, '#f0a0b8') + circ(bx - 4, by - 13, 2, '#ffd54a')
    if s['snow']: o += poly([pt(x, y, .22), pt(x + w, y, .22), pt(x + w, y + d, .22), pt(x, y + d, .22)], lg('#ffffff', '#dbe8f3', 0, 0, 1, 1), '#ffffff', 2, .92)
    return o

def lamp(x, y, s):
    bx, by = P(x, y, 0)
    o = shadow(bx + 6, by + 2, 9, 3.5)
    o += poly([f'{bx-1.8:.1f},{by:.1f}', f'{bx+1.8:.1f},{by:.1f}', f'{bx+1.1:.1f},{by-2.5*U:.1f}', f'{bx-1.1:.1f},{by-2.5*U:.1f}'], lg('#3a424c', '#14181d', 0, 0, 1, 0))
    o += ell(bx, by - 2.55 * U, 7, 2.6, '#14181d')
    hy = by - 2.55 * U
    o += circ(bx, hy - 7, 17 if s['snow'] else 12, 'url(#glow)')
    o += poly([f'{bx-4.5:.1f},{hy-1:.1f}', f'{bx+4.5:.1f},{hy-1:.1f}', f'{bx+5.5:.1f},{hy-13:.1f}', f'{bx-5.5:.1f},{hy-13:.1f}'], lg('#fff6c8', '#ffd54a'), '#14181d', 1.1)
    o += poly([f'{bx-7:.1f},{hy-13:.1f}', f'{bx+7:.1f},{hy-13:.1f}', f'{bx:.1f},{hy-19:.1f}'], '#14181d')
    return o

def bench(x, y, s):
    o = gshadow(x, y, 1.8, .55, .8, .3, .16)
    for lx in (x + .15, x + 1.5): o += box(lx, y + .08, 0, .12, .4, .46, '#2a2f36')
    for i in range(3):
        o += box(x, y + i * .19, .46, 1.8, .16, .09, '#a8743f' if i % 2 else '#b98450')
    for i in range(2): o += box(x, y + .02, .62 + i * .26, 1.8, .07, .16, '#9a6a3a')
    if s['snow']: o += flat(x, y, 1.8, .55, '#ffffff', .56, 'none', 0, .9)
    return o

def composter(x, y, s):
    o = gshadow(x, y, 1.2, 1.2, .8, .3, .16) + box(x, y, 0, 1.2, 1.2, .9, '#8f5f36')
    for i in range(1, 5): o += line(P(x, y + 1.2, i * .18), P(x + 1.2, y + 1.2, i * .18), '#4a2f18', 1.1, .8)
    o += flat(x - .05, y - .05, 1.3, 1.3, lg('#6a4a2a', '#4a321c', 0, 0, 1, 1), .93)
    if s['snow']: o += flat(x - .05, y - .05, 1.3, 1.3, '#ffffff', .95, 'none', 0, .95)
    return o

def ground(w, d, s):
    th = .62
    cx, cy = P(w / 2, d / 2, -th)
    o = shadow(cx + 6, cy + 14, (w + d) * .5 * .866 * U * 1.12, (w + d) * .5 * .5 * U * .9)
    L = [pt(0, d, 0), pt(w, d, 0), pt(w, d, -th), pt(0, d, -th)]
    R = [pt(w, 0, 0), pt(w, d, 0), pt(w, d, -th), pt(w, 0, -th)]
    ed = s['edge']
    o += poly(L, lg(shade(ed, 1.05), shade(ed, .62)), shade(ed, .5), .8) + poly(R, lg(shade(ed, .8), shade(ed, .5)), shade(ed, .4), .8)
    rnd = random.Random(11)
    for i in range(40):
        t = rnd.random() * w; zz = -rnd.uniform(.18, th - .08)
        o += ell(*P(t, d, zz), rnd.uniform(3, 7), 1.5, '#000', .12)
    tg = s['g2'] if not s['snow'] else '#ffffff'
    o += poly([pt(0, d, 0), pt(w, d, 0), pt(w, d, -.2), pt(0, d, -.2)], shade(tg, .88)) + poly([pt(w, 0, 0), pt(w, d, 0), pt(w, d, -.2), pt(w, 0, -.2)], shade(tg, .68))
    o += poly([pt(0, 0, 0), pt(w, 0, 0), pt(w, d, 0), pt(0, d, 0)], lg(shade(s['g1'], 1.12), shade(s['g1'], .93), 0, 0, 1, 1))
    for i in range(0, int(w), 2):
        o += poly([pt(i, 0, 0), pt(i + 1, 0, 0), pt(i + 1, d, 0), pt(i, d, 0)], s['g2'], 'none', 0, .5)
    rnd = random.Random(7)
    for i in range(170):
        a, b = P(rnd.uniform(.4, w - .4), rnd.uniform(.4, d - .4), 0)
        if s['snow']:
            o += ell(a, b, rnd.uniform(5, 12), rnd.uniform(1.4, 2.6), '#c9d9e8', .55)
            if i % 3 == 0: o += circ(a + 3, b - 2, 1.1, '#ffffff', .95)
        else:
            for dx in (-2, 0, 2): o += line((a + dx * .4, b), (a + dx, b - rnd.uniform(3.5, 6)), shade(s['g2'], .7), 1.1, .85)
    if not s['snow']:
        cols = ['#ffffff', '#ffd54a', '#ff9fb8'] if s is not SEA['autumn'] else ['#e8a23a', '#c9552a']
        for i in range(55):
            a, b = P(rnd.uniform(.5, w - .5), rnd.uniform(.5, d - .5), 0); c = cols[i % len(cols)]
            o += circ(a, b - 2.5, 1.6, c) + (circ(a, b - 2.5, .6, '#e8a020') if c == '#ffffff' else '')
    return o

# ============ Zusätzliche Elemente ============
WOOD = '#a47b4f'
def garage(x, y, s, w=4.2, d=3.6, h=2.3):
    o = gable(x, y, w, d, h, 1.3, '#7d8ea0', s, wins=(), door_at=None, rwin=False, chim=False)
    dx0, dx1, zt = x + .4, x + w - .4, h - .55
    o += poly([pt(dx0, y + d, 0), pt(dx1, y + d, 0), pt(dx1, y + d, zt), pt(dx0, y + d, zt)], lg('#f6f6f4', '#c4c8cd'), '#8c929a', 1.1)
    for i in range(1, 5): o += line(P(dx0, y + d, zt * i / 5), P(dx1, y + d, zt * i / 5), '#9aa0a8', 1)
    o += poly([pt(dx0 + .35, y + d, zt * .74), pt(dx1 - .35, y + d, zt * .74), pt(dx1 - .35, y + d, zt * .9), pt(dx0 + .35, y + d, zt * .9)], lg('#9ccbe8', '#e6f3fb'), '#8c929a', .8)
    return o
def doghouse(x, y, s):
    o = gable(x, y, 1.3, 1.1, .8, .5, '#b98450', s, wins=(), door_at=None, rwin=False, chim=False)
    return o + poly([pt(x + .35, y + 1.1, 0), pt(x + .95, y + 1.1, 0), pt(x + .95, y + 1.1, .42), pt(x + .65, y + 1.1, .6), pt(x + .35, y + 1.1, .42)], '#2a1a10')
def pergola(x, y, s, w=3.6, d=2.8, h=2.4):
    o = gshadow(x, y, w, d, 1.2, .5, .12)
    for (px, py) in [(x, y), (x + w - .2, y), (x, y + d - .2), (x + w - .2, y + d - .2)]: o += box(px, py, 0, .2, .2, h, '#efe9dc')
    o += box(x - .1, y, h, w + .2, .22, .18, WOOD) + box(x - .1, y + d - .22, h, w + .2, .22, .18, WOOD)
    n = int(w / .45)
    for i in range(n + 1): o += box(x - .05 + i * (w - .05) / n, y - .1, h + .18, .1, d + .2, .08, shade(WOOD, 1.1))
    if not s['snow']:
        for i in range(n):
            a, b = P(x + .15 + i * (w - .3) / n, y + d * (.3 + .4 * ((i * 37) % 10) / 10), h + .4)
            o += circ(a, b, 7.5, rg(shade(s['leaf'], 1.2), shade(s['leaf2'], .8)), .95)
    else:
        o += poly([pt(x - .1, y, h + .26), pt(x + w + .1, y, h + .26), pt(x + w + .1, y + d, h + .26), pt(x - .1, y + d, h + .26)], '#ffffff', 'none', 0, .55)
    return o
def pool(x, y, s, w=4.4, d=2.8):
    o = gshadow(x, y, w, d, .6, .3, .1) + box(x - .25, y - .25, 0, w + .5, d + .5, .12, '#e8e4da')
    if s['snow']:
        o += flat(x, y, w, d, lg('#4f6f90', '#2c445e', 0, 0, 1, 1), .13, '#d8e2ec', 1.5)
        o += flat(x + .2, y + .2, w - .4, d - .4, lg('#ffffff', '#dde8f2', 0, 0, 1, 1), .14, 'none', 0, .88)
    else:
        o += flat(x, y, w, d, lg('#86e6f2', '#2a9ec4', 0, 0, 1, 1), .13, '#e3f8fc', 1.5)
        for i in range(1, 4): o += line(P(x + .3, y + i * d / 4, .14), P(x + w - .3, y + i * d / 4, .14), '#ffffff', 1, .35)
        a, b = P(x + w * .3, y + d * .35, .15); o += ell(a, b, 15, 3.6, '#ffffff', .4)
    for dy in (.55, 1.0): o += line(P(x + w, y + dy + .5, .13), P(x + w, y + dy + .5, .9), '#c8ced4', 2)
    o += line(P(x + w, y + .55 + .5, .9), P(x + w, y + 1.0 + .5, .9), '#c8ced4', 2)
    return o
def sandbox(x, y, s, w=1.8, d=1.8):
    o = gshadow(x, y, w, d, .8, .3, .12) + box(x, y, 0, w, .14, .3, WOOD) + box(x, y, 0, .14, d, .3, WOOD)
    o += flat(x + .14, y + .14, w - .28, d - .28, '#ffffff' if s['snow'] else lg('#f3deA4'.lower(), '#d9bd78', 0, 0, 1, 1), .24)
    a, b = P(x + .8, y + .8, .24)
    if not s['snow']: o += poly([f'{a-4:.1f},{b-7:.1f}', f'{a+4:.1f},{b-7:.1f}', f'{a+3:.1f},{b:.1f}', f'{a-3:.1f},{b:.1f}'], '#e0483a') + line((a + 4, b - 4), (a + 11, b - 12), '#2f7bd4', 2)
    o += box(x, y + d - .14, 0, w, .14, .3, WOOD) + box(x + w - .14, y, 0, .14, d, .3, WOOD)
    return o
def gate(x, y, s, w=1.6):
    o = ''
    for z in (.3, .75): o += line(P(x, y, z), P(x + w, y, z), shade(s['fence'], .8), 2.6)
    for i in range(int(w * 4) + 1):
        px = x + i * w / int(w * 4); a, b = P(px, y, 0); ty = b - (1.05 - .18 * abs(i - int(w * 2)) / max(1, int(w * 2))) * U
        o += poly([f'{a-2.3:.1f},{b:.1f}', f'{a+2.3:.1f},{b:.1f}', f'{a+2.3:.1f},{ty+3:.1f}', f'{a:.1f},{ty:.1f}', f'{a-2.3:.1f},{ty+3:.1f}'], lg('#ffffff', shade(s['fence'], .8), 0, 0, 1, 0), shade(s['fence'], .6), .5)
    o += box(x - .2, y - .15, 0, .3, .3, 1.3, '#8a8e98') + box(x + w - .1, y - .15, 0, .3, .3, 1.3, '#8a8e98')
    if s['snow']: o += flat(x - .2, y - .15, .3, .3, '#ffffff', 1.3) + flat(x + w - .1, y - .15, .3, .3, '#ffffff', 1.3)
    return o
def stonewall(x, y, w, d, s, h=1.0):
    o = box(x, y, 0, w, d, h, '#a09b90')
    for z in (.33, .66): o += line(P(x, y + d, z), P(x + w, y + d, z), '#4a463e', .9, .6)
    for r, z in enumerate((0, .33, .66)):
        for i in range(int(w / .55)): o += line(P(x + .3 + i * .55 + (.27 if r % 2 else 0), y + d, z), P(x + .3 + i * .55 + (.27 if r % 2 else 0), y + d, z + .33), '#4a463e', .8, .55)
    o += box(x - .05, y - .05, h, w + .1, d + .1, .13, '#bdb8ac')
    if s['snow']: o += flat(x - .05, y - .05, w + .1, d + .1, '#ffffff', h + .13, 'none', 0, .95)
    return o

def tree_birch(x, y, s, k=1.0):
    bx, by = P(x, y, 0); o = shadow(bx + 10 * k, by + 3, 24 * k, 8 * k)
    o += poly([f'{bx-3.2*k:.1f},{by+1:.1f}', f'{bx+3.2*k:.1f},{by+1:.1f}', f'{bx+1.8*k:.1f},{by-3.1*U*k:.1f}', f'{bx-1.8*k:.1f},{by-3.1*U*k:.1f}'], lg('#ffffff', '#cfcac0', 0, 0, 1, 0), '#a8a398', .5)
    for i in range(7): o += line((bx - 2.4 * k, by - (6 + i * 8.5) * k), (bx + 1.4 * k, by - (6 + i * 8.5) * k), '#2a2a2a', 1.6 * k, .85)
    if s['snow']:
        o2 = ''
        def br(x0, y0, ang, ln, dep):
            nonlocal o2
            if dep == 0: return
            x1 = x0 + math.sin(ang) * ln; y1 = y0 - math.cos(ang) * ln
            o2 += line((x0, y0), (x1, y1), '#d6d0c4', max(1, dep * .9 * k))
            if dep <= 3: o2 += ell((x0 + x1) / 2, (y0 + y1) / 2 - 1.4, ln * .36, 1.7 * k, '#ffffff', .96)
            br(x1, y1, ang - .5, ln * .74, dep - 1); br(x1, y1, ang + .55, ln * .76, dep - 1)
        ty = by - 3.1 * U * k; br(bx, ty, 0, 15 * k, 4); br(bx, ty + 5 * k, -.9, 12 * k, 3); br(bx, ty + 5 * k, .9, 12 * k, 3)
        return o + o2
    col = {'spring': '#b6e88c', 'summer': '#8fd06a', 'autumn': '#f2c24a'}[[k_ for k_, v in SEA.items() if v is s][0]]
    cy = by - 3.4 * U * k
    for dx, dy, r in [(-11, 8, 10), (11, 8, 10), (0, 12, 11), (-6, -2, 12), (7, -3, 12), (0, -13, 10)]: o += circ(bx + dx * k, cy + dy * k, r * k, rg(shade(col, 1.15), shade(col, .7)))
    for dx, dy, r in [(-5, -10, 5), (6, -4, 4.5), (-10, 2, 4)]: o += circ(bx + dx * k, cy + dy * k, r * k, shade(col, 1.35), .85)
    return o
def shrub(x, y, s, k=1.0):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 2, 18 * k, 6 * k)
    if s['snow']:
        o += ell(bx, by - 5 * k, 14 * k, 9 * k, lg('#ffffff', '#cfdfee'), 1)
        for dx in (-6, 0, 7): o += line((bx + dx * k, by - 8 * k), (bx + dx * 1.4 * k, by - 18 * k), '#6b4a2a', 1.3)
        return o
    c = s['leaf2']
    for dx, dy, r in [(-8, -6, 8), (8, -6, 8), (0, -9, 9), (-3, -3, 8), (5, -2, 7)]: o += circ(bx + dx * k, by + dy * k, r * k, rg(shade(c, 1.3), shade(c, .65)))
    fc = {'spring': '#f6b8cb', 'summer': '#ff8fb0', 'autumn': '#e8a23a'}[[k_ for k_, v in SEA.items() if v is s][0]]
    for dx, dy in [(-9, -8), (-2, -14), (7, -9), (1, -4), (-6, -2), (10, -3)]: o += circ(bx + dx * k, by + dy * k, 2.6 * k, fc) + circ(bx + dx * k, by + dy * k, 1 * k, '#fff3a8')
    return o
def flowerbed(x, y, w, d, s):
    o = gshadow(x, y, w, d, .4, .2, .1) + box(x - .12, y - .12, 0, w + .24, d + .24, .2, '#b8b2a6')
    if s['snow']:
        o += flat(x, y, w, d, lg('#ffffff', '#d9e6f1', 0, 0, 1, 1), .21, 'none', 0)
        rnd = random.Random(2)
        for i in range(6): o += ell(*P(x + rnd.random() * w, y + rnd.random() * d, .22), 9, 2.8, '#ffffff', .9)
        return o
    o += flat(x, y, w, d, lg(shade(s['soil'], 1.15), shade(s['soil'], .85), 0, 0, 1, 1), .21)
    rnd = random.Random(int(x * 7 + 3)); cols = ['#ff6b8a', '#ffd54a', '#ffffff', '#b58cf0', '#ff9a3c']
    pts = sorted([(x + .3 + rnd.random() * (w - .6), y + .3 + rnd.random() * (d - .6)) for _ in range(int(w * d * 3))], key=lambda t: t[0] + t[1])
    for i, (px, py) in enumerate(pts):
        a, b = P(px, py, .21); c = cols[i % 5]
        o += ell(a, b - 2, 4.2, 2.4, shade(s['leaf2'], 1.0)) + line((a, b), (a, b - 7), '#3f8a33', 1.2) + circ(a, b - 8.5, 3.3, c) + circ(a, b - 8.5, 1.2, '#e8a020' if c != '#ffd54a' else '#c9852a')
    return o
def raised_bed(x, y, s, w=2.4, d=1.2):
    o = gshadow(x, y, w, d, .6, .3, .12) + box(x, y, 0, w, d, .8, WOOD)
    for z in (.27, .54): o += line(P(x, y + d, z), P(x + w, y + d, z), '#4a321c', 1, .55) + line(P(x + w, y, z), P(x + w, y + d, z), '#4a321c', 1, .55)
    if s['snow']: return o + flat(x + .08, y + .08, w - .16, d - .16, lg('#ffffff', '#d9e6f1', 0, 0, 1, 1), .81)
    o += flat(x + .08, y + .08, w - .16, d - .16, lg(shade(s['soil'], 1.1), shade(s['soil'], .8), 0, 0, 1, 1), .81)
    for i in range(int(w / .6)):
        for r in range(2): o += plant(x + .35 + i * .6, y + .35 + r * .5, .81, ['lett', 'cab', 'flower'][(i + r) % 3], s, .9)
    return o
def gravel(x, y, w, d, s):
    o = flat(x, y, w, d, lg('#d8d1c2', '#b7b0a0', 0, 0, 1, 1), .04, '#a39c8c', 1.2)
    rnd = random.Random(4)
    for i in range(int(w * d * 12)):
        a, b = P(x + rnd.random() * w, y + rnd.random() * d, .05); o += ell(a, b, rnd.uniform(1.3, 2.6), rnd.uniform(.8, 1.4), rnd.choice(['#efe9db', '#9e978a', '#c3bba9']), .9)
    if s['snow']: o += flat(x, y, w, d, '#ffffff', .06, 'none', 0, .82)
    return o

# Technik
def sprinkler(x, y, s, run=False, spray=False, ang=(0, math.pi), r=3.6):
    o = ''
    if run or spray:
        n = 19
        if run:
            pts = [pt(x, y, .07)] + [pt(x + r * math.cos(a), y + r * math.sin(a), .07) for a in [ang[0] + (ang[1] - ang[0]) * i / (n - 1) for i in range(n)]]
            o += poly(pts, 'rgba(90,190,255,.22)', '#8fd6ff', 1.4)
        for j in range(7):
            a = ang[0] + (ang[1] - ang[0]) * (j + .5) / 7; rr = r if run else 1.5
            sx, sy = P(x, y, .5); ex, ey = P(x + rr * math.cos(a), y + rr * math.sin(a), .06); mx, my = P(x + rr * .5 * math.cos(a), y + rr * .5 * math.sin(a), 1.7 if run else 1.4)
            o += f'<path d="M{sx:.1f} {sy:.1f} Q{mx:.1f} {2*my-(sy+ey)/2:.1f} {ex:.1f} {ey:.1f}" fill="none" stroke="#c4e9ff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>'
            for t in (.35, .6, .85):
                qx = (1 - t) ** 2 * sx + 2 * (1 - t) * t * mx + t * t * ex; qy = (1 - t) ** 2 * sy + 2 * (1 - t) * t * (2 * my - (sy + ey) / 2) + t * t * ey
                o += circ(qx, qy, 1.5, '#e6f6ff', .95)
    bx, by = P(x, y, .05)
    o += ell(bx, by + 1, 6, 2.4, '#14181d') + f'<rect x="{bx-2.2:.1f}" y="{by-8:.1f}" width="4.4" height="8" fill="{lg("#6a7480","#2d343c",0,0,1,0)}"/>' + ell(bx, by - 8, 3.4, 1.5, '#2f7bd4') + circ(bx, by - 8.5, 1.4, '#ffffff')
    return o
def valvebox(x, y, s):
    o = gshadow(x, y, .9, .7, .4, .2, .15) + box(x, y, 0, .9, .7, .2, '#2f8f46') + box(x + .05, y + .05, .2, .8, .6, .07, '#25783a')
    for px in (.28, .62): a, b = P(x + px, y + .35, .3); o += ell(a, b, 5.2, 2.6, '#e6b422') + ell(a, b - 1, 3.2, 1.5, '#f7d76a')
    if s['snow']: o += flat(x + .05, y + .05, .8, .6, '#ffffff', .27, 'none', 0, .9)
    return o
def standpipe(x, y, s):
    bx, by = P(x, y, 0)
    o = ell(bx, by, 10, 4, '#aaa59a') + ell(bx, by - 1, 8, 3, '#c8c3b8')
    o += line((bx, by - 1), (bx, by - 24), lg('#c8d0d8', '#7f8993', 0, 0, 1, 0), 4.2) + line((bx, by - 22), (bx + 8, by - 20), '#8a929c', 3.2) + circ(bx + 8, by - 18, 1.8, '#4aa8d8')
    o += line((bx - 2, by - 26), (bx + 4, by - 26), '#c0392b', 3.4)
    return o
def pump(x, y, s):
    o = gshadow(x, y, 1.1, .8, .5, .2, .14) + box(x - .1, y - .1, 0, 1.3, 1.0, .08, '#b8b4aa')
    o += box(x, y, .08, .6, .6, .5, '#2a6fab') + box(x + .55, y + .1, .1, .5, .4, .4, '#4a5560')
    a, b = P(x + .3, y + .3, .6); o += ell(a, b, 7, 3, '#d0dae4') + line((a, b), (a, b - 14), '#8a929c', 4) + line((a, b - 14), (a + 12, b - 20), '#8a929c', 4)
    a2, b2 = P(x + 1.0, y + .3, .35); o += circ(a2, b2, 3, '#e0483a')
    return o
def heatpump(x, y, s):
    o = gshadow(x, y, 1.4, .7, .6, .3, .16) + box(x + .1, y + .05, 0, .2, .5, .15, '#555') + box(x + 1.1, y + .05, 0, .2, .5, .15, '#555') + box(x, y, .15, 1.4, .7, 1.0, '#d6dbe0')
    cx, cy = P(x + .7, y + .7, .68)
    o += f'<g transform="translate({cx:.1f} {cy:.1f}) matrix(1 .577 0 1 0 0)"><circle r="12" fill="#eef1f4" stroke="#9aa3ac" stroke-width="1.2"/><circle r="9" fill="none" stroke="#b6bdc5" stroke-width="1"/><circle r="5" fill="none" stroke="#b6bdc5" stroke-width="1"/><circle r="2.2" fill="#8a929c"/><line x1="-12" y1="0" x2="12" y2="0" stroke="#b6bdc5" stroke-width="1"/><line x1="0" y1="-12" x2="0" y2="12" stroke="#b6bdc5" stroke-width="1"/></g>'
    if s['snow']: o += flat(x, y, 1.4, .7, '#ffffff', 1.15, 'none', 0, .95)
    return o
def solar(x, y, s, w=2.8, d=1.3):
    o = gshadow(x, y, w, d, .8, .3, .12)
    for lx in (x + .2, x + w - .3): o += line(P(lx, y + .1, 1.2), P(lx, y + d * .5, .05), '#9aa0a8', 2.4) + line(P(lx, y + d, .5), P(lx, y + d * .5, .05), '#9aa0a8', 2.4)
    pts = [pt(x, y, 1.25), pt(x + w, y, 1.25), pt(x + w, y + d, .5), pt(x, y + d, .5)]
    o += poly(pts, lg('#2a4a8a', '#4a7ac4', 0, 0, 1, 1), '#c8ced4', 2)
    for i in range(1, 6): o += line(P(x + i * w / 6, y, 1.25), P(x + i * w / 6, y + d, .5), '#9db6e0', .8, .8)
    for j in (1, 2): o += line(P(x, y + j * d / 3, 1.25 - j * .25), P(x + w, y + j * d / 3, 1.25 - j * .25), '#9db6e0', .8, .8)
    o += poly([pt(x + .2, y + .05, 1.22), pt(x + .9, y + .05, 1.22), pt(x + .55, y + d * .6, .85), pt(x + .1, y + d * .6, .85)], '#ffffff', 'none', 0, .2)
    if s['snow']: o += poly([pt(x, y, 1.27), pt(x + w, y, 1.27), pt(x + w, y + d * .5, .9), pt(x, y + d * .5, .9)], lg('#ffffff', '#dbe8f3'), '#ffffff', 2, .95)
    return o
def well(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 8, by + 3, 24, 8)
    o += f'<rect x="{bx-14:.1f}" y="{by-17:.1f}" width="28" height="17" fill="{lg("#cfc9bd","#8a8478",0,0,1,0)}"/>' + ell(bx, by, 14, 5.4, '#7d776b')
    for zz in (6, 12): o += f'<path d="M{bx-14:.1f} {by-zz:.1f} Q{bx:.1f} {by-zz+7:.1f} {bx+14:.1f} {by-zz:.1f}" fill="none" stroke="#6a655a" stroke-width="1" opacity=".7"/>'
    o += ell(bx, by - 17, 14, 5.4, lg('#e4ded2', '#aaa497', 0, 0, 1, 1)) + ell(bx, by - 17, 10, 3.8, '#1f3a4c' if not s['snow'] else '#cfe6f3')
    for sx in (-11, 11): o += line((bx + sx, by - 17), (bx + sx, by - 44), '#7a5a3a', 3)
    o += poly([f'{bx:.1f},{by-58:.1f}', f'{bx+18:.1f},{by-41:.1f}', f'{bx-18:.1f},{by-41:.1f}'], lg('#c0443a', '#8a2a24', 0, 0, 1, 1), '#6a1e1a', .8)
    if s['snow']: o += poly([f'{bx:.1f},{by-58:.1f}', f'{bx+13:.1f},{by-46:.1f}', f'{bx-13:.1f},{by-46:.1f}'], '#ffffff', 'none', 0, .95)
    o += line((bx - 11, by - 34), (bx + 11, by - 34), '#4a321c', 2.4) + line((bx, by - 34), (bx, by - 26), '#8a7a5a', 1) + f'<rect x="{bx-3:.1f}" y="{by-26:.1f}" width="6" height="5" fill="#7a5a3a"/>'
    return o

# Ausstattung
def table_set(x, y, s):
    o = ''
    ch = sorted([(-1.15, 0), (0, -1.15), (1.15, 0), (0, 1.15)], key=lambda t: t[0] + t[1])
    def chair(dx, dy):
        cx, cy = x + dx, y + dy
        o2 = box(cx - .24, cy - .24, 0, .48, .48, .42, '#7a5a3a')
        o2 += box(cx - .24 + (.34 if dx < 0 else 0) if dx else cx - .24, cy - .24 + (.34 if dy < 0 else 0) if dy else cy - .24, .42, (.14 if dx else .48), (.14 if dy else .48), .5, '#6a4a2a')
        return o2
    for dx, dy in ch[:2]: o += chair(dx, dy)
    bx, by = P(x, y, 0); o += line((bx, by), (bx, by - .72 * U), '#4a3a2a', 3.4) + ell(bx, by - .75 * U, 20, 9.5, lg('#c99a62', '#8a5c32', 0, 0, 1, 1)) + ell(bx, by - .75 * U - 1.5, 17, 7.5, '#d2a770', .8)
    for dx, dy in ch[2:]: o += chair(dx, dy)
    if s['snow']: o += ell(bx, by - .78 * U, 17, 7, '#ffffff', .95)
    return o
def parasol(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 18, by + 4, 34, 11)
    o += ell(bx, by, 7, 2.8, '#555') + line((bx, by), (bx, by - 78), '#c8ced4', 3)
    top = (bx, by - 86); n = 8
    ring = [(bx + 40 * math.cos(2 * math.pi * i / n), by - 60 + 14 * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]
    segs = list(range(n))
    for i in sorted(segs, key=lambda i: math.sin(2 * math.pi * (i + .5) / n)):
        a, b = ring[i], ring[i + 1]
        o += poly([f'{top[0]:.1f},{top[1]:.1f}', f'{a[0]:.1f},{a[1]:.1f}', f'{b[0]:.1f},{b[1]:.1f}'], '#e0483a' if i % 2 == 0 else '#f6f2e8', '#a8372e', .6)
    return o
def grill(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 8, by + 3, 20, 7)
    for dx in (-8, 0, 8): o += line((bx + dx * .8, by - 10), (bx + dx * 1.2, by + 1), '#2a2f36', 2)
    o += circ(bx, by - 20, 13, rg('#5a636e', '#14181d')) + ell(bx, by - 28, 12, 4.4, lg('#6a737e', '#2a2f36'))
    o += line((bx + 12, by - 26), (bx + 21, by - 29), '#8a929c', 2.4) + circ(bx - 4, by - 24, 3, '#fff', .18)
    if not s['snow']:
        for i, (dy, r, op) in enumerate([(-34, 3.5, .5), (-41, 5, .35), (-49, 6.5, .2)]): o += circ(bx + 2 + i * 2, by + dy, r, '#d9dde1', op)
    return o
def bins(x, y, s):
    o = ''
    for i, c in enumerate(['#4a5560', '#e8c53a', '#2f7bd4']):
        bx, by = P(x + i * .85, y - i * .0, 0)
        bx += i * 0; o += shadow(bx + 5, by + 2, 11, 4)
        o += poly([f'{bx-8:.1f},{by:.1f}', f'{bx+8:.1f},{by:.1f}', f'{bx+10:.1f},{by-27:.1f}', f'{bx-10:.1f},{by-27:.1f}'], lg(shade(c, 1.15), shade(c, .7), 0, 0, 1, 0), shade(c, .5), .6)
        o += ell(bx, by - 27, 11, 3.6, shade(c, 1.05)) + ell(bx, by - 29, 11, 3.2, shade(c, 1.3)) + line((bx - 6, by - 31), (bx + 6, by - 31), shade(c, .6), 1.6) + circ(bx - 7, by, 2.6, '#14181d')
        if s['snow']: o += ell(bx, by - 29, 10.5, 3, '#ffffff', .95)
    return o
def woodpile(x, y, s, w=1.8, d=.9, h=.9):
    o = gshadow(x, y, w, d, .8, .3, .14) + box(x, y, 0, w, d, h, '#8a5a30')
    for r in range(3):
        for c in range(int(w / .3)):
            a, b = P(x + .15 + c * .3 + (.15 if r % 2 else 0) * (1 if c < int(w / .3) - 1 else 0), y + d, .15 + r * .28)
            o += circ(a, b, 4.3, rg('#e6c28a', '#b07a42')) + circ(a, b, 2.3, 'none', 1, '#8a5a30', .7) + circ(a, b, .8, '#8a5a30')
    o += box(x - .1, y - .1, h, w + .2, d + .2, .08, '#5a3c20')
    if s['snow']: o += flat(x - .1, y - .1, w + .2, d + .2, '#ffffff', h + .08, 'none', 0, .95)
    return o
def birdhouse(x, y, s):
    o = box(x + .2, y + .2, 0, .1, .1, 1.7, '#6a4a2a') + box(x, y, 1.7, .5, .5, .45, '#b98450') + roof(x, y, .5, .5, 2.15, .32, s, .12, False)
    a, b = P(x + .25, y + .5, 1.92); return o + circ(a, b, 2.2, '#2a1a10')
def mailbox(x, y, s):
    o = box(x + .2, y + .15, 0, .1, .1, 1.0, '#8a8e98') + box(x - .05, y - .05, 1.0, .6, .38, .3, '#c0392b')
    a, b = P(x + .55, y + .15, 1.15); o += poly([pt(x + .55, y, 1.28), pt(x + .55, y + .2, 1.28), pt(x + .55, y + .2, 1.55), pt(x + .55, y, 1.55)], '#e8c53a', '#9a7a10', .6)
    return o
def car(x, y, s, w=3.4, d=1.6):
    o = gshadow(x, y, w, d, 1.0, .4, .22) + box(x, y, .26, w, d, .55, '#3a6fb5') + box(x + .75, y + .12, .81, 1.75, d - .24, .5, '#3a6fb5')
    g = lg('#9ccbe8', '#e6f3fb')
    o += poly([pt(x + .85, y + d - .12, .88), pt(x + 1.6, y + d - .12, .88), pt(x + 1.6, y + d - .12, 1.26), pt(x + .95, y + d - .12, 1.26)], g, '#1f3b73', .8)
    o += poly([pt(x + 1.7, y + d - .12, .88), pt(x + 2.4, y + d - .12, .88), pt(x + 2.3, y + d - .12, 1.26), pt(x + 1.7, y + d - .12, 1.26)], g, '#1f3b73', .8)
    o += poly([pt(x + 2.5, y + .12, .81), pt(x + 2.5, y + d - .12, .81), pt(x + 2.5, y + d - .12, 1.31), pt(x + 2.5, y + .12, 1.31)], g, '#1f3b73', .6, .9)
    for wx in (x + .7, x + w - .7):
        a, b = P(wx, y + d, .3); o += circ(a, b, 5.6, '#14181d') + circ(a, b, 2.6, '#c8ced4')
    a, b = P(x + w, y + .3, .5); o += ell(a, b, 2.2, 1.4, '#fff3a8')
    if s['snow']: o += poly([pt(x + .75, y + .12, 1.31), pt(x + 2.5, y + .12, 1.31), pt(x + 2.5, y + d - .12, 1.31), pt(x + .75, y + d - .12, 1.31)], '#ffffff', 'none', 0, .92)
    return o
def clothesline(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 22, 7)
    o += line((bx, by), (bx, by - 40), '#8a929c', 3) + circ(bx, by - 40, 2.5, '#555')
    ends = [(-26, -8), (26, -8), (-14, 10), (14, 10)]
    for dx, dy in ends: o += line((bx, by - 40), (bx + dx, by - 34 + dy * .3), '#aab2ba', 1.6)
    for dx, dy in ends: o += line((bx, by - 40), (bx + dx, by - 34 + dy * .3), '#aab2ba', 0)
    for a, c in [((-26, -8), (26, -8)), ((-14, 10), (14, 10)), ((-26, -8), (-14, 10)), ((26, -8), (14, 10))]:
        o += line((bx + a[0], by - 34 + a[1] * .3), (bx + c[0], by - 34 + c[1] * .3), '#e8e8e8', .9, .9)
    if not s['snow']:
        for dx, col in [(-18, '#e0483a'), (-4, '#ffffff'), (10, '#2f7bd4')]: o += poly([f'{bx+dx:.1f},{by-33:.1f}', f'{bx+dx+8:.1f},{by-33:.1f}', f'{bx+dx+8:.1f},{by-21:.1f}', f'{bx+dx:.1f},{by-21:.1f}'], col, '#00000022', .5)
    return o
def trampoline(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 10, by + 4, 40, 12)
    for dx in (-26, -8, 12, 28): o += line((bx + dx, by - 22), (bx + dx * 1.05, by + 2), '#2a2f36', 2.6)
    o += ell(bx, by - 24, 34, 15.5, '#2f7bd4') + ell(bx, by - 25, 28, 12.5, rg('#3a3f48', '#14181d'))
    for i in range(18): a = 2 * math.pi * i / 18; o += line((bx + 28 * math.cos(a), by - 25 + 12.5 * math.sin(a)), (bx + 34 * math.cos(a), by - 24 + 15.5 * math.sin(a)), '#8a929c', .8)
    if s['snow']: o += ell(bx, by - 25, 27, 11.5, '#ffffff', .96)
    return o
def snowman(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 2, 16, 6)
    o += circ(bx, by - 9, 11, rg('#ffffff', '#c8d8e8')) + circ(bx, by - 25, 8.5, rg('#ffffff', '#c8d8e8')) + circ(bx, by - 38, 6.5, rg('#ffffff', '#c8d8e8'))
    o += circ(bx - 2.2, by - 39.5, .9, '#222') + circ(bx + 2.2, by - 39.5, .9, '#222') + poly([f'{bx:.1f},{by-38:.1f}', f'{bx+6:.1f},{by-36.5:.1f}', f'{bx:.1f},{by-36:.1f}'], '#ff8a2a')
    o += f'<rect x="{bx-5:.1f}" y="{by-50:.1f}" width="10" height="9" fill="#17212c"/><rect x="{bx-8:.1f}" y="{by-44:.1f}" width="16" height="2.4" fill="#17212c"/><rect x="{bx-6.5:.1f}" y="{by-31:.1f}" width="13" height="3.4" fill="#e0483a"/>'
    return o

# ============ Leitungen ============
PIPE_W = {'haupt': 8.5, 'zone': 6.2, 'drop': 3.6}
def seg_arrows(sp, col='#2eaeff'):
    o = ''
    for (a, b) in zip(sp, sp[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 34: continue
        for t in ([.5] if L < 90 else [.3, .7]):
            mx, my = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            o += f'<polygon points="6,0 -4,4.2 -4,-4.2" transform="translate({mx:.1f} {my:.1f}) rotate({ang:.1f})" fill="#ffffff" stroke="{col}" stroke-width=".8"/>'
    return o
def pipe_path(d, wd, under, state, sp, kind='zone'):
    colU = {'idle': '#7d95ad', 'run': '#2eaeff', 'winter': '#b4c4d3', 'leak': '#ef5350', 'new': '#e0a82e'}[state]
    colO = {'haupt': '#2d3640', 'zone': '#2f9e44', 'drop': '#3a3f45'}[kind]
    if state == 'new': colO = '#e0a82e'
    o = ''
    if state == 'run': o += f'<path d="{d}" fill="none" stroke="#7fd4ff" stroke-opacity=".6" stroke-width="{wd+10}" stroke-linecap="round" stroke-linejoin="round"/>'
    if state == 'leak': o += f'<path d="{d}" fill="none" stroke="#ef5350" stroke-opacity=".3" stroke-width="{wd+8}" stroke-linecap="round" stroke-linejoin="round"/>'
    if under:
        o += f'<path d="{d}" fill="none" stroke="#4a3320" stroke-opacity=".38" stroke-width="{wd+5}" stroke-linecap="round" stroke-linejoin="round"/>'
        o += f'<path d="{d}" fill="none" stroke="{colU}" stroke-width="{wd}" stroke-dasharray="{wd*2.4:.1f} {wd*1.2:.1f}" stroke-linejoin="round"/>'
    else:
        o += f'<path d="{d}" transform="translate(1.6 2.6)" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="{wd+1}" stroke-linecap="round" stroke-linejoin="round"/>'
        o += f'<path d="{d}" fill="none" stroke="{colO}" stroke-width="{wd}" stroke-linecap="round" stroke-linejoin="round"/>'
        o += f'<path d="{d}" transform="translate(-.5 -.9)" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="{max(.8, wd*.34):.1f}" stroke-linecap="round" stroke-linejoin="round"/>'
    if state == 'run':
        o += f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="{max(1.2, wd*.42):.1f}" stroke-dasharray="2 10" stroke-linecap="round" opacity=".95"/>' + seg_arrows(sp)
    if kind == 'drop':
        for (a, b) in zip(sp, sp[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = int(L // 15)
            for i in range(1, n + 1):
                t = i / (n + 1); px, py = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                o += circ(px, py + 4.4, 1.9, '#5fc3ff' if state == 'run' else '#9aa7b3') + circ(px - .5, py + 3.8, .6, '#fff', .9)
    return o
def pipe(pts, kind='zone', under=True, state='idle'):
    zz = .04 if under else .1
    sp = [P(x, y, zz) for x, y in pts]
    d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in sp)
    return pipe_path(d, PIPE_W[kind], under, state, sp, kind)
def pipe_flow(pts, kind='zone', under=True):
    """Ebene für „Wasser fließt“: Leuchten, laufende Striche und Pfeile. Wird zusammen mit der Leitung gezeichnet und von der Oberfläche eingeblendet, wenn die Zone läuft."""
    zz = .04 if under else .1
    sp = [P(x, y, zz) for x, y in pts]
    d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in sp)
    wd = PIPE_W[kind]
    per = wd * 3.6
    o = f'<path d="{d}" fill="none" stroke="#7fd4ff" stroke-opacity=".55" stroke-width="{wd+10}" stroke-linecap="round" stroke-linejoin="round"/>'
    o += f'<path class="gafl" style="--p:{per:.1f}px" d="{d}" fill="none" stroke="#2eaeff" stroke-width="{wd}" stroke-dasharray="{wd*2.4:.1f} {wd*1.2:.1f}" stroke-linejoin="round"/>'
    o += f'<path class="gafl" style="--p:12px" d="{d}" fill="none" stroke="#ffffff" stroke-width="{max(1.2, wd*.42):.1f}" stroke-dasharray="2 10" stroke-linecap="round" opacity=".95"/>'
    return o + seg_arrows(sp)
def node(x, y, kind='zone', under=True, state='idle'):
    a, b = P(x, y, .05)
    col = {'idle': '#7d95ad', 'run': '#2eaeff', 'winter': '#b4c4d3', 'leak': '#ef5350', 'new': '#e0a82e'}[state]
    return circ(a, b, PIPE_W[kind] / 2 + 2.2, '#ffffff', 1, col, 1.6)
def valve_sym(x, y, state='idle'):
    a, b = P(x, y, .12); col = '#2fbf71' if state == 'run' else '#8796a5'
    return (f'<g transform="translate({a:.1f} {b:.1f})"><circle r="9" fill="#fff" stroke="{col}" stroke-width="2"/><polygon points="-5,-4 0,0 -5,4" fill="{col}"/><polygon points="5,-4 0,0 5,4" fill="{col}"/><line x1="0" y1="-9" x2="0" y2="-14" stroke="{col}" stroke-width="2"/><rect x="-3" y="-17" width="6" height="3" rx="1" fill="{col}"/></g>')
def tag(x, y, z, text, col='#17212c', sc=1.25):
    cx, cy = P(x, y, z); tw = 6.1 * len(text) + 14
    return f'<g transform="translate({cx:.1f} {cy:.1f}) scale({sc})" font-family="Inter,DejaVu Sans,sans-serif"><rect x="{-tw/2:.1f}" y="-9" width="{tw:.1f}" height="18" rx="9" fill="#fff" opacity=".96" stroke="#e1e6eb" stroke-width=".8"/><text x="0" y="3.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="{col}">{text}</text></g>'
def ring_pts(cx, cy, r=.9, n=16): return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]

# Netz: (zone, kind, unterirdisch?, punkte)
NET = [
 ('main', 'haupt', True, [(10.6, 5.7), (11.5, 5.5)]),
 ('main', 'haupt', True, [(11.5, 5.5), (11.65, 7.95)]),
 (2, 'zone', True, [(11.65, 7.95), (11.2, 8.0), (3.2, 8.0)]),
 (4, 'zone', True, [(11.65, 8.6), (11.5, 14.4), (16.2, 14.4)]),
 (3, 'zone', True, [(11.5, 5.5), (19.2, 5.5)]),
 (3, 'zone', True, [(18.0, 5.5), (18.0, 3.5), (18.6, 3.5)]),
 (3, 'zone', True, [(20.7, 5.5), (20.7, 4.7)]),
 (6, 'zone', True, [(11.5, 5.5), (12.5, 5.5), (12.5, 1.35)]),
 (6, 'drop', False, [(12.5, 1.35), (21.6, 1.35)]),
 (3, 'drop', False, ring_pts(18.6, 2.8, .85)),
 (3, 'drop', False, ring_pts(20.7, 3.9, .85)),
 (3, 'drop', False, ring_pts(19.2, 5.9, .85)),
]
def net_svg(run=None, state_default='idle', xray=True, new=False, leak=False):
    o = ''
    if xray: o += poly([pt(0, 0, .02), pt(GW, 0, .02), pt(GW, GD, .02), pt(0, GD, .02)], 'rgba(90,60,30,.38)')
    for z, k, u, pts in NET:
        st = state_default
        if run is not None and (z == run or (z == 'main')): st = 'run'
        if leak and z == 6 and k == 'drop': st = 'leak'
        o += pipe(pts, k, u, st)
    nst = lambda z: 'run' if (run is not None and (z == run or z == 'main')) else state_default
    o += node(11.5, 5.5, 'haupt', True, nst('main')) + node(12.5, 5.5, 'zone', True, nst(6)) + node(12.5, 1.35, 'zone', True, nst(6)) + node(18.0, 5.5, 'zone', True, nst(3)) + node(20.7, 5.5, 'zone', True, nst(3))
    if new:
        o += pipe([(19.2, 5.5), (19.2, 9.4)], 'zone', True, 'new') + node(19.2, 9.4, 'zone', True, 'new')
    return o
def valves_svg(run=None, state_default='idle'):
    return (valve_sym(11.65, 7.8, 'run' if run == 2 else state_default) + valve_sym(11.65, 8.75, 'run' if run == 4 else state_default) + valve_sym(12.0, 5.5, 'run' if run == 3 else state_default))

# Pflanzen-Katalog-Thumb
def thumb(kind, s):
    fns = {
     'Wohnhaus': lambda: house(0, 0, s), 'Schuppen': lambda: shed(0, 0, s), 'Garage': lambda: garage(0, 0, s), 'Gewächshaus': lambda: greenhouse(0, 0, s), 'Pumpenhaus': lambda: pumpenhaus(0, 0, s) + tank(3.2, 1.0, s),
     'Pergola': lambda: pergola(0, 0, s), 'Hundehütte': lambda: doghouse(0, 0, s), 'Terrasse': lambda: deck(0, 0, 3.2, 1.6, s), 'Wassertank': lambda: tank(0, 0, s), 'Pumpe': lambda: pump(0, 0, s),
     'Ventilbox': lambda: valvebox(0, 0, s), 'Regner': lambda: sprinkler(0, 0, s, spray=True), 'Wasserhahn': lambda: standpipe(0, 0, s), 'Wärmepumpe': lambda: heatpump(0, 0, s), 'Solarmodul': lambda: solar(0, 0, s),
     'Brunnen': lambda: well(0, 0, s), 'Weg': lambda: path(0, 0, 5, 1, s), 'Kiesfläche': lambda: gravel(0, 0, 4, 3, s), 'Teich': lambda: pond(0, 0, 2, 1.5, s), 'Pool': lambda: pool(0, 0, s),
     'Zaun': lambda: fence(0, 0, 4, 0, s), 'Gartentor': lambda: gate(0, 0, s), 'Steinmauer': lambda: stonewall(0, 0, 4, .5, s), 'Hecke': lambda: hedge(0, 0, 4, .9, s),
     'Laubbaum': lambda: tree_leaf(0, 0, s, 1.2), 'Obstbaum': lambda: tree_leaf(0, 0, s, 1.2, True, s is SEA['spring']), 'Nadelbaum': lambda: tree_conif(0, 0, s, 1.15), 'Birke': lambda: tree_birch(0, 0, s, 1.2),
     'Strauch': lambda: shrub(0, 0, s, 1.6), 'Blumenbeet': lambda: flowerbed(0, 0, 3.2, 2, s), 'Beet': lambda: bed(0, 0, 4, 3, s, 3), 'Hochbeet': lambda: raised_bed(0, 0, s), 'Gemüsefeld': lambda: bed(0, 0, 6, 4.4, s, 5),
     'Rasenfläche': lambda: lawn(0, 0, 4, 3, s), 'Sandkasten': lambda: sandbox(0, 0, s), 'Trampolin': lambda: trampoline(0, 0, s), 'Bank': lambda: bench(0, 0, s), 'Tisch mit Stühlen': lambda: table_set(0, 0, s),
     'Sonnenschirm': lambda: parasol(0, 0, s), 'Grill': lambda: grill(0, 0, s), 'Gartenlampe': lambda: lamp(0, 0, s), 'Komposter': lambda: composter(0, 0, s), 'Mülltonnen': lambda: bins(0, 0, s),
     'Holzstapel': lambda: woodpile(0, 0, s), 'Vogelhaus': lambda: birdhouse(0, 0, s), 'Briefkasten': lambda: mailbox(0, 0, s), 'Auto': lambda: car(0, 0, s), 'Wäschespinne': lambda: clothesline(0, 0, s)}
    return f'<svg class="fit" xmlns="http://www.w3.org/2000/svg" viewBox="-60 -80 120 100" preserveAspectRatio="xMidYMid meet">{fns[kind]()}</svg>'

# ============ Szene v2 ============
GW, GD = 22, 15
def garden(s, overlay='', pipes=False, run=None, xray=False, new=False, leak=False, pstate=None, extras=True):
    items = []
    def add(key, fn): items.append((key, fn))
    add(-1, lambda: path(6.2, 6.6, 14.5, 1.0, s) + path(4.6, 5.8, 1.0, 1.8, s))
    add(-1, lambda: bed(1.5, 8.4, 9, 5.5, s, 5))
    add(-1, lambda: bed(12.5, 9, 4, 3.2, s, 3))
    add(-1, lambda: pond(18.8, 11.6, 2.2, 1.6, s))
    add(0.1, lambda: hedge(0.0, 0.0, 22, .9, s))
    add(0.2, lambda: fence(0, 1, 0, 15, s))
    add(2, lambda: house(1.5, 1.8, s))
    add(8, lambda: shed(9.0, 1.6, s))
    add(9, lambda: greenhouse(13.0, 1.8, s))
    add(14, lambda: tree_leaf(18.6, 2.8, s, 1.0, True, s is SEA['spring']))
    add(15, lambda: tree_leaf(20.7, 3.9, s, 1.0, True, s is SEA['spring']))
    add(16, lambda: tree_leaf(19.2, 5.9, s, 1.0, True, s is SEA['spring']))
    add(13, lambda: tank(10.2, 5.4, s))
    add(7, lambda: deck(1.5, 5.9, 3.2, 1.5, s))
    add(14, lambda: lamp(6.0, 7.9, s))
    add(17, lambda: bench(16.4, 8.0, s))
    add(22, lambda: composter(11.0, 13.4, s))
    add(30, lambda: tree_conif(20.8, 13.6, s, 1.05))
    add(29, lambda: tree_conif(19.2, 14.1, s, .9))
    add(21, lambda: tree_leaf(21.0, 8.4, s, 1.1))
    if pipes:
        add(12, lambda: pump(11.5, 5.5, s))
        add(15.5, lambda: valvebox(11.2, 7.9, s))
        stt = run
        add(11.2, lambda: sprinkler(3.2, 8.0, s, run=(stt == 2), spray=False, ang=(0.05, math.pi - .05), r=4.4))
        add(19.6, lambda: sprinkler(8.6, 8.0, s, run=(stt == 2), spray=False, ang=(0.05, math.pi - .05), r=4.4))
        add(27, lambda: sprinkler(13.6, 14.4, s, run=(stt == 4), spray=False, ang=(math.pi + .05, 2 * math.pi - .05), r=3.0))
        add(30.6, lambda: sprinkler(16.2, 14.4, s, run=(stt == 4), spray=False, ang=(math.pi + .05, 2 * math.pi - .05), r=3.0))
    items.sort(key=lambda t: t[0])
    o = ground(GW, GD, s)
    flats = [fn() for k, fn in items if k < 0]
    rest = [fn() for k, fn in items if k >= 0]
    net = ''
    if pipes:
        st = pstate or 'idle'
        net = net_svg(run, st, xray, new, leak)
    return o + ''.join(flats) + '<g id="ov0">' + net + overlay + '</g>' + ''.join(rest) + (valves_svg(run, pstate or 'idle') if pipes else '')

# ============ Noch mehr Elemente (Runde 3) ============
def sname(s): return next(k for k, v in SEA.items() if v is s)
def cyl(bx, by, rx, h, col, top=None):
    ry = rx * .4
    return (f'<path d="M{bx-rx:.1f} {by-h:.1f} L{bx-rx:.1f} {by:.1f} A{rx:.1f} {ry:.1f} 0 0 0 {bx+rx:.1f} {by:.1f} L{bx+rx:.1f} {by-h:.1f} Z" fill="{lg(shade(col,1.2), shade(col,.7), 0, 0, 1, 0)}" stroke="{shade(col,.5)}" stroke-width=".6"/>'
            + ell(bx, by - h, rx, ry, top or shade(col, 1.3), 1))
def snowcap(bx, by, rx, ry=None): return ell(bx, by, rx, ry or rx * .4, '#ffffff', .95)

def carport(x, y, s, w=3.8, d=3.2, h=2.2):
    o = gshadow(x, y, w, d, 1.2, .5, .12) + flat(x, y, w, d, '#bdb8ac', .03, '#9a958a', 1)
    for (px, py) in [(x, y), (x + w - .2, y)]: o += box(px, py, 0, .2, .2, h, '#6b727c')
    o += car(x + .3, y + .9, s, 3.1, 1.5)
    for (px, py) in [(x, y + d - .2), (x + w - .2, y + d - .2)]: o += box(px, py, 0, .2, .2, h, '#6b727c')
    o += box(x - .15, y - .15, h, w + .3, d + .3, .16, '#7d8ea0')
    if s['snow']: o += flat(x - .15, y - .15, w + .3, d + .3, '#ffffff', h + .16, 'none', 0, .96)
    return o
def pavilion(x, y, s, w=3.0, d=3.0, h=2.0):
    o = gshadow(x, y, w, d, 1.5, .6, .12) + box(x, y, 0, w, d, .12, '#c9b48a')
    for (px, py) in [(x + .05, y + .05), (x + w - .25, y + .05), (x + .05, y + d - .25), (x + w - .25, y + d - .25)]: o += box(px, py, .12, .2, .2, h, '#efe9dc')
    C = [(x - .2, y - .2), (x + w + .2, y - .2), (x + w + .2, y + d + .2), (x - .2, y + d + .2)]; ap = pt(x + w / 2, y + d / 2, h + 1.3)
    col = '#7d3a2e' if not s['snow'] else '#7d3a2e'
    for i, shd in [(0, .7), (3, .85), (1, 1.0), (2, 1.2)]:
        a, b = C[i], C[(i + 1) % 4]
        o += poly([pt(a[0], a[1], h), pt(b[0], b[1], h), ap], lg(shade(col, shd * 1.1), shade(col, shd * .75), 0, 0, 1, 1), shade(col, .5), .6)
    if s['snow']:
        for i in (1, 2):
            a, b = C[i], C[(i + 1) % 4]; m = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
            o += poly([pt(a[0], a[1], h), pt(b[0], b[1], h), pt((a[0] + b[0]) / 2 * .5 + (x + w / 2) * .5, (a[1] + b[1]) / 2 * .5 + (y + d / 2) * .5, h + .65)], '#ffffff', 'none', 0, .93)
    return o
def henhouse(x, y, s):
    o = gshadow(x, y, 2.4, 1.4, .8, .3, .12)
    for (px, py) in [(x + .1, y + .1), (x + 1.4, y + .1), (x + .1, y + 1.0), (x + 1.4, y + 1.0)]: o += box(px, py, 0, .1, .1, .3, '#6a4a2a')
    o += box(x, y, .3, 1.6, 1.2, .1, '#8a5a30') + gable(x, y, 1.6, 1.2, .9, .5, '#c9a06a', s, wins=(), door_at=None, rwin=False, chim=False)
    o += poly([pt(x + 1.6, y + .4, .3), pt(x + 2.4, y + .4, 0), pt(x + 2.4, y + .8, 0), pt(x + 1.6, y + .8, .3)], '#9c7448', '#5a3c20', .6)
    a, b = P(x + 2.05, y + .8, .1); o += ell(a, b - 4, 5, 3.6, '#ffffff') + circ(a + 4, b - 8, 2.2, '#ffffff') + circ(a + 4.6, b - 10.6, 1.3, '#d83a2a') + poly([f'{a+6:.1f},{b-8:.1f}', f'{a+9:.1f},{b-7.4:.1f}', f'{a+6:.1f},{b-6.6:.1f}'], '#f2a62a')
    return o
def beehive(x, y, s):
    o = ''
    for dx in (0, .95):
        px, py = x + dx, y + dx * .2
        o += box(px, py, 0, .7, .7, .22, '#8a8e98') + box(px, py, .22, .7, .7, .3, '#f6f2e8') + box(px, py, .52, .7, .7, .3, '#f2c24a') + box(px - .04, py - .04, .82, .78, .78, .1, '#e6dfcf') + box(px - .06, py - .06, .92, .82, .82, .06, '#7d8ea0')
        a, b = P(px + .35, py + .7, .3); o += ell(a, b, 4, 1.4, '#14181d')
        if s['snow']: o += flat(px - .06, py - .06, .82, .82, '#ffffff', .98, 'none', 0, .95)
    if not s['snow']:
        for dx, dy in [(-10, -52), (6, -58), (16, -46)]:
            a, b = P(x + .9, y + .8, 0); o += circ(a + dx, b + dy, 1.5, '#f2c24a') + ell(a + dx, b + dy - 1.8, 2.4, .9, '#ffffff', .8)
    return o
def coldframe(x, y, s, w=2.2, d=1.3):
    o = gshadow(x, y, w, d, .5, .2, .1) + box(x, y, 0, w, d, .15, WOOD)
    o += poly([pt(x, y + d, .15), pt(x + w, y + d, .15), pt(x + w, y + d, .5), pt(x, y + d, .5)], lg('#9ccbe8', '#e6f3fb'), '#6a4a2a', 1, .9)
    o += poly([pt(x + w, y, .15), pt(x + w, y + d, .15), pt(x + w, y + d, .5), pt(x + w, y, .7)], lg('#b8dcef', '#e6f3fb'), '#6a4a2a', 1, .85)
    o += poly([pt(x, y, .7), pt(x + w, y, .7), pt(x + w, y + d, .5), pt(x, y + d, .5)], lg('#d6ecf8', '#9ccbe8', 0, 0, 1, 1), '#6a4a2a', 1.2, .85)
    for i in range(1, 4): o += line(P(x + i * w / 4, y, .7), P(x + i * w / 4, y + d, .5), '#6a4a2a', .8, .8)
    if s['snow']: o += poly([pt(x, y, .72), pt(x + w, y, .72), pt(x + w, y + d, .52), pt(x, y + d, .52)], '#ffffff', 'none', 0, .93)
    return o
def bridge(x, y, s, w=3.0, d=1.2):
    o = ''; n = 8
    for i in range(n):
        x0 = x + i * w / n; z0 = .1 + .5 * math.sin(math.pi * i / n); z1 = .1 + .5 * math.sin(math.pi * (i + 1) / n)
        o += poly([pt(x0, y, z0), pt(x0 + w / n, y, z1), pt(x0 + w / n, y + d, z1), pt(x0, y + d, z0)], shade('#a47b4f', 1.0 + .08 * (i % 2)), '#5a3c20', .7)
        o += poly([pt(x0, y + d, z0), pt(x0 + w / n, y + d, z1), pt(x0 + w / n, y + d, z1 - .14), pt(x0, y + d, z0 - .14)], '#6a4a2a')
    for yy in (y, y + d):
        pts = [P(x + i * w / n, yy, .1 + .5 * math.sin(math.pi * i / n) + .6) for i in range(n + 1)]
        o += f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a,b in pts)}" fill="none" stroke="#e8dcc4" stroke-width="2.4"/>'
        for i in range(0, n + 1, 2): o += line(P(x + i * w / n, yy, .1 + .5 * math.sin(math.pi * i / n)), P(x + i * w / n, yy, .1 + .5 * math.sin(math.pi * i / n) + .6), '#e8dcc4', 2)
    if s['snow']: o += poly([pt(x, y, .15), pt(x + w, y, .15), pt(x + w, y + d, .15), pt(x, y + d, .15)], '#ffffff', 'none', 0, .35)
    return o
def stairs(x, y, s, n=5, w=1.5):
    o = ''
    for i in range(n): o += box(x + (n - 1 - i) * .5, y, 0, .5, w, .18 * (i + 1), '#bdb8ac' if i % 2 else '#cfcac0')
    if s['snow']:
        for i in range(n): o += flat(x + (n - 1 - i) * .5, y, .5, w, '#ffffff', .18 * (i + 1), 'none', 0, .9)
    return o
def swing(x, y, s):
    o = gshadow(x, y, 2.6, 1.6, 1.6, .5, .12); top = 2.4
    for sy in (y, y + 1.6): o += line(P(x, sy, 0), P(x + .9, sy, top), '#8a5a30', 3.4) + line(P(x + 1.8, sy, 0), P(x + .9, sy, top), '#8a5a30', 3.4)
    o += line(P(x + .9, y, top), P(x + .9, y + 1.6, top), '#6a4a2a', 4.4)
    for sy, c in ((y + .45, '#e0483a'), (y + 1.15, '#2f7bd4')):
        o += line(P(x + .9, sy, top), P(x + .9, sy, .7), '#c8ced4', 1.2) + poly([pt(x + .65, sy - .2, .65), pt(x + 1.15, sy - .2, .65), pt(x + 1.15, sy + .2, .65), pt(x + .65, sy + .2, .65)], c, '#00000033', .6)
    return o
def slide(x, y, s):
    o = gshadow(x, y, 2.6, 1.0, 1.2, .5, .12) + box(x, y, 0, 1.0, 1.0, 1.4, '#2f7bd4') + box(x, y, 1.4, 1.0, 1.0, .08, '#e0483a')
    for ly in (.15, .85): o += line(P(x + .15, y + ly, 0), P(x + .15, y + ly, 1.4), '#c8ced4', 1.4)
    o += poly([pt(x + 1.0, y + .1, 1.0), pt(x + 2.8, y + .1, .08), pt(x + 2.8, y + .9, .08), pt(x + 1.0, y + .9, 1.0)], lg('#ffe27a', '#f2a62a', 0, 0, 1, 1), '#a8741a', .9)
    for yy in (.1, .9): o += line(P(x + 1.0, y + yy, 1.15), P(x + 2.8, y + yy, .25), '#d8a020', 1.6)
    if s['snow']: o += flat(x, y, 1.0, 1.0, '#ffffff', 1.48, 'none', 0, .95)
    return o
def firepit(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 20, 7) + ell(bx, by, 17, 7, '#2a2420')
    for i in range(10):
        a = 2 * math.pi * i / 10; o += ell(bx + 15 * math.cos(a), by + 6 * math.sin(a) - 2, 5, 3.2, ['#9a958a', '#7d786d', '#b3aea2'][i % 3])
    o += circ(bx, by - 2, 17, 'rgba(255,170,60,.22)')
    for dx, dh, c in [(-5, 14, '#f26a1b'), (0, 20, '#f8a31b'), (5, 12, '#f26a1b')]:
        o += f'<path d="M{bx+dx-4:.1f} {by-2:.1f} Q{bx+dx-5:.1f} {by-dh*.6:.1f} {bx+dx:.1f} {by-dh-2:.1f} Q{bx+dx+5:.1f} {by-dh*.6:.1f} {bx+dx+4:.1f} {by-2:.1f}Z" fill="{c}"/>'
    o += f'<path d="M{bx-2:.1f} {by-2:.1f} Q{bx-3:.1f} {by-9:.1f} {bx:.1f} {by-12:.1f} Q{bx+3:.1f} {by-9:.1f} {bx+2:.1f} {by-2:.1f}Z" fill="#ffe27a"/>'
    return o
def hottub(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 34, 11) + cyl(bx, by, 28, 20, '#8a5a30')
    o += ell(bx, by - 20, 24, 9.6, '#7fe0ee' if not s['snow'] else '#ffffff')
    if not s['snow']:
        for dx in (-8, 4, 12): o += ell(bx + dx, by - 20, 6, 1.6, '#ffffff', .45)
        for i, dx in enumerate((-8, 2, 10)): o += circ(bx + dx, by - 32 - i * 3, 5 - i * .6, '#ffffff', .35)
    return o
def raintonne(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 18, 7) + cyl(bx, by, 11, 26, '#3f8a6a')
    for hh in (6, 19): o += f'<path d="M{bx-11:.1f} {by-hh:.1f} A11 4.4 0 0 0 {bx+11:.1f} {by-hh:.1f}" fill="none" stroke="#2a5a46" stroke-width="1.6"/>'
    o += circ(bx + 11, by - 6, 2, '#e6b422') + line((bx - 8, by - 28), (bx - 8, by - 56), '#8a929c', 3)
    if s['snow']: o += ell(bx, by - 26, 10.5, 4, '#ffffff', .95)
    return o
def fountain(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 32, 11) + cyl(bx, by, 26, 9, '#bdb8ac') + ell(bx, by - 9, 22, 8.8, '#cfe8f2' if s['snow'] else '#5fc3e0')
    o += cyl(bx, by - 8, 5, 22, '#cfcac0') + cyl(bx, by - 30, 12, 4, '#cfcac0')
    if not s['snow']:
        for sx in (-1, 1):
            o += f'<path d="M{bx:.1f} {by-36:.1f} Q{bx+sx*14:.1f} {by-52:.1f} {bx+sx*20:.1f} {by-30:.1f}" fill="none" stroke="#c4e9ff" stroke-width="2"/>' + circ(bx + sx * 21, by - 28, 1.6, '#e6f6ff')
        o += line((bx, by - 36), (bx, by - 54), '#c4e9ff', 2) + circ(bx, by - 56, 1.8, '#e6f6ff')
    else: o += ell(bx, by - 9, 20, 7.6, '#ffffff', .9)
    return o
def birdbath(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 14, 5) + cyl(bx, by, 6, 3, '#aaa59a') + cyl(bx, by - 2, 2.8, 20, '#cfcac0') + ell(bx, by - 25, 13, 5, '#aaa59a') + ell(bx, by - 26, 11, 4, '#cfe8f2' if s['snow'] else '#6cc6e2')
    if s['snow']: o += ell(bx, by - 26, 10, 3.4, '#ffffff', .95)
    else: o += ell(bx + 2, by - 29, 3.2, 2.2, '#4a6fa5') + circ(bx + 5, by - 31, 1.6, '#4a6fa5') + poly([f'{bx+6.4:.1f},{by-31.4:.1f}', f'{bx+9:.1f},{by-30.6:.1f}', f'{bx+6.4:.1f},{by-30:.1f}'], '#f2a62a')
    return o
def oscillating(x, y, s):
    o = ''
    for i in range(7):
        a, b = P(x + .15 + i * .22, y, .05); ex, ey = P(x + .15 + i * .22 + .4, y + 2.6, .05)
        o += f'<path d="M{a:.1f} {b-8:.1f} Q{(a+ex)/2:.1f} {b-34:.1f} {ex:.1f} {ey:.1f}" fill="none" stroke="#c4e9ff" stroke-width="1.5" opacity=".9"/>' + circ(ex, ey, 1.4, '#e6f6ff')
    a, b = P(x, y, .05); a2, b2 = P(x + 1.5, y, .05)
    o += line((a, b - 4), (a2, b2 - 4), '#e0483a', 6, 1) + line((a, b - 6), (a2, b2 - 6), '#fff', 1.4, .7) + ell(a, b - 4, 3, 3, '#2f7bd4') + ell(a2, b2 - 4, 3, 3, '#2f7bd4')
    return o
def shower(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 18, 7) + ell(bx, by, 14, 5.6, '#bdb8ac') + ell(bx, by - 1, 11, 4.2, '#cfcac0')
    o += line((bx, by - 1), (bx, by - 54), lg('#d8dde2', '#8a929c', 0, 0, 1, 0), 4) + line((bx, by - 54), (bx + 9, by - 54), '#8a929c', 3.2) + ell(bx + 11, by - 52, 6, 2.4, '#8a929c')
    if not s['snow']:
        for dx in (-1, 1, 3, 5): o += line((bx + 8 + dx * 1.6, by - 50), (bx + 8 + dx * 1.9, by - 16), '#c4e9ff', 1, .7)
    return o
def watermeter(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx + 1, by + 2, 20, 8, '#000', .22) + ell(bx, by, 18, 7.2, '#7d786d') + ell(bx, by - 2, 15, 6, '#2a6fab')
    o += ell(bx, by - 2, 7, 2.8, '#ffffff') + line((bx, by - 2), (bx + 4, by - 3.6), '#c0392b', 1.2) + circ(bx - 11, by - 2, 1.4, '#c8ced4') + circ(bx + 11, by - 2, 1.4, '#c8ced4')
    if s['snow']: o += ell(bx, by - 2, 14, 5.4, '#ffffff', .9)
    return o
def soilsensor(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 6, 2.4, '#000', .22) + line((bx, by), (bx, by - 22), '#3a3f45', 2.6) + f'<rect x="{bx-5:.1f}" y="{by-34:.1f}" width="10" height="14" rx="2" fill="{lg("#ffffff","#cfd5db",0,0,1,0)}" stroke="#9aa3ac" stroke-width=".8"/>' + circ(bx, by - 28, 2, '#2fbf71') + rect_dummy()
    o += f'<path d="M{bx-8:.1f} {by-38:.1f} Q{bx:.1f} {by-46:.1f} {bx+8:.1f} {by-38:.1f}" fill="none" stroke="#2f7bd4" stroke-width="1.4" opacity=".8"/><path d="M{bx-12:.1f} {by-41:.1f} Q{bx:.1f} {by-52:.1f} {bx+12:.1f} {by-41:.1f}" fill="none" stroke="#2f7bd4" stroke-width="1.2" opacity=".5"/>'
    return o
def rect_dummy(): return ''
def weatherstation(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 16, 6) + line((bx, by), (bx, by - 58), lg('#e8ecef', '#8a929c', 0, 0, 1, 0), 3.6)
    o += f'<rect x="{bx-6:.1f}" y="{by-46:.1f}" width="12" height="13" fill="{lg("#ffffff","#cfd5db",0,0,1,0)}" stroke="#9aa3ac" stroke-width=".8"/>' + ''.join(line((bx - 6, by - 44 + i * 3), (bx + 6, by - 44 + i * 3), '#b6bdc5', .8) for i in range(4))
    o += line((bx, by - 58), (bx, by - 62), '#8a929c', 2) + line((bx - 8, by - 62), (bx + 8, by - 62), '#8a929c', 2) + circ(bx - 8, by - 62, 2.8, '#e0483a') + circ(bx + 8, by - 62, 2.8, '#e0483a')
    o += poly([f'{bx+4:.1f},{by-30:.1f}', f'{bx+16:.1f},{by-28:.1f}', f'{bx+14:.1f},{by-24:.1f}', f'{bx+2:.1f},{by-26:.1f}'], '#2a4a8a', '#c8ced4', .8)
    return o
def flagpole(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 10, by + 3, 18, 6) + ell(bx, by, 5, 2, '#8a929c') + line((bx, by), (bx, by - 100), lg('#f2f4f6', '#9aa3ac', 0, 0, 1, 0), 3.4) + circ(bx, by - 102, 2.4, '#e6b422')
    o += f'<path d="M{bx+1:.1f} {by-96:.1f} Q{bx+14:.1f} {by-100:.1f} {bx+28:.1f} {by-94:.1f} L{bx+28:.1f} {by-76:.1f} Q{bx+14:.1f} {by-82:.1f} {bx+1:.1f} {by-78:.1f}Z" fill="#2f7bd4"/><path d="M{bx+1:.1f} {by-90:.1f} Q{bx+14:.1f} {by-94:.1f} {bx+28:.1f} {by-88:.1f} L{bx+28:.1f} {by-82:.1f} Q{bx+14:.1f} {by-88:.1f} {bx+1:.1f} {by-84:.1f}Z" fill="#f6f2e8"/>'
    return o
def rosearch(x, y, s, w=1.7):
    o = ''; n = 12
    for sx in (x, x + w): o += line(P(sx, y, 0), P(sx, y, 2.0), '#efe9dc', 3.2)
    pts = [P(x + w * i / n, y, 2.0 + .5 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    o += f'<polyline points="{" ".join(f"{a:.1f},{b:.1f}" for a,b in pts)}" fill="none" stroke="#efe9dc" stroke-width="3.2"/>'
    if s['snow']: o += f'<polyline points="{" ".join(f"{a:.1f},{b-2:.1f}" for a,b in pts)}" fill="none" stroke="#ffffff" stroke-width="2.4"/>'
    else:
        rnd = random.Random(5)
        for i in range(24):
            t = rnd.random(); side = rnd.choice([0, 1])
            if side: a, b = pts[int(t * n)]
            else: a, b = P(x + rnd.choice([0, w]), y, rnd.random() * 2.0)
            o += circ(a + rnd.uniform(-2, 2), b + rnd.uniform(-2, 2), 3.2, s['leaf2'], .95) + circ(a + rnd.uniform(-3, 3), b + rnd.uniform(-3, 3), 2.2, ['#ff6b8a', '#e0483a', '#ffb0c4'][i % 3])
    return o
def trellis(x, y, s, w=2.2):
    pts = [pt(x, y, 0), pt(x + w, y, 0), pt(x + w, y, 1.8), pt(x, y, 1.8)]
    o = poly(pts, 'rgba(255,255,255,.05)', '#8a5a30', 2.4)
    for i in range(1, 6): o += line(P(x + i * w / 6, y, 0), P(x + i * w / 6, y, 1.8), '#a47b4f', 1.6)
    for j in range(1, 5): o += line(P(x, y, j * .36), P(x + w, y, j * .36), '#a47b4f', 1.6)
    if not s['snow']:
        rnd = random.Random(9)
        for i in range(26):
            a, b = P(x + rnd.random() * w, y, rnd.random() * 1.6 + .1); o += circ(a, b, rnd.uniform(3, 5), rg(shade(s['leaf'], 1.2), shade(s['leaf2'], .8)), .96)
            if i % 4 == 0: o += circ(a + 2, b - 1, 2, '#b58cf0')
    return o
def solarlamp(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 6, 2.4, '#000', .22) + line((bx, by), (bx, by - 22), '#3a3f45', 2.6) + circ(bx, by - 26, 6, rg('#fff6c8', '#f2c24a')) + ell(bx, by - 33, 4, 1.6, '#2a4a8a')
    return circ(bx, by - 26, 13, 'rgba(255,230,140,.25)') + o
def camera(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 5, 2, '#000', .22) + line((bx, by), (bx, by - 50), '#8a929c', 3) + f'<rect x="{bx-4:.1f}" y="{by-58:.1f}" width="16" height="8" rx="3" fill="{lg("#ffffff","#b6bdc5",0,0,1,0)}" stroke="#7d868f" stroke-width=".8"/>' + circ(bx + 12, by - 54, 2.4, '#14181d') + circ(bx + 5, by - 54, 1, '#e0483a')
    return o

# ---- Pflanzen/Deko ----
def palm(x, y, s, k=1.0):
    bx, by = P(x, y, 0); o = shadow(bx + 10, by + 3, 22, 7)
    o += f'<path d="M{bx-3:.1f} {by:.1f} Q{bx+4:.1f} {by-30*k:.1f} {bx+1:.1f} {by-62*k:.1f} L{bx+4:.1f} {by-62*k:.1f} Q{bx+8:.1f} {by-30*k:.1f} {bx+3:.1f} {by:.1f}Z" fill="{lg("#b0865a","#6a4a2a",0,0,1,0)}"/>'
    top = (bx + 2.5, by - 62 * k)
    for ang in [-160, -125, -90, -55, -20, 15, 195]:
        a = math.radians(ang); ex, ey = top[0] + math.cos(a) * 34 * k, top[1] + math.sin(a) * 18 * k + 14 * k
        c = shade('#3f9a3c', 1.0 if ang % 2 else .85)
        o += f'<path d="M{top[0]:.1f} {top[1]:.1f} Q{(top[0]+ex)/2:.1f} {top[1]-14*k:.1f} {ex:.1f} {ey:.1f} Q{(top[0]+ex)/2:.1f} {top[1]-5*k:.1f} {top[0]:.1f} {top[1]:.1f}Z" fill="{c}" stroke="#2a6a2a" stroke-width=".6"/>'
    o += circ(top[0] - 2, top[1] + 3, 2.6, '#6a4a2a') + circ(top[0] + 3, top[1] + 4, 2.6, '#6a4a2a')
    if s['snow']: o += ell(top[0], top[1] - 2, 12, 3, '#ffffff', .9)
    return o
def willow(x, y, s, k=1.0):
    bx, by = P(x, y, 0); o = shadow(bx + 12, by + 3, 30 * k, 9 * k) + poly([f'{bx-4*k:.1f},{by:.1f}', f'{bx+4*k:.1f},{by:.1f}', f'{bx+2*k:.1f},{by-40*k:.1f}', f'{bx-2*k:.1f},{by-40*k:.1f}'], lg('#8a6a4a', '#4a3220', 0, 0, 1, 0))
    rnd = random.Random(7); c = '#8bbf4a' if not s['snow'] else '#a89a88'
    if not s['snow']: o += ell(bx, by - 46 * k, 24 * k, 12 * k, rg(shade(c, 1.2), shade(c, .75)))
    for i in range(34):
        a = rnd.uniform(-1, 1); sx = bx + a * 22 * k; sy = by - 46 * k + abs(a) * 4
        o += f'<path d="M{bx+a*4*k:.1f} {by-46*k:.1f} Q{sx:.1f} {sy-6:.1f} {bx+a*26*k:.1f} {by-(14+rnd.random()*14)*k:.1f}" fill="none" stroke="{shade(c, .8+.4*rnd.random())}" stroke-width="1.3" opacity=".92"/>'
    if s['snow']: o += ell(bx, by - 48 * k, 20 * k, 4, '#ffffff', .92)
    return o
def oak(x, y, s): return tree_leaf(x, y, s, 1.7)
def rosebush(x, y, s, k=1.0):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 2, 18 * k, 6 * k)
    if s['snow']:
        o += ell(bx, by - 5 * k, 13 * k, 8 * k, lg('#ffffff', '#cfdfee'))
        for dx in (-6, 0, 7): o += line((bx + dx * k, by - 6 * k), (bx + dx * 1.3 * k, by - 16 * k), '#7a3a3a', 1.3)
        return o
    for dx, dy, r in [(-8, -6, 8), (8, -6, 8), (0, -10, 9), (-3, -3, 8), (5, -2, 7)]: o += circ(bx + dx * k, by + dy * k, r * k, rg(shade(s['leaf2'], 1.3), shade(s['leaf2'], .65)))
    for dx, dy in [(-9, -9), (-2, -15), (7, -10), (1, -5), (-6, -3), (10, -4), (4, -17)]: o += circ(bx + dx * k, by + dy * k, 3.4 * k, '#e02a4a') + circ(bx + dx * k, by + dy * k, 1.6 * k, '#a01a34')
    return o
def lavender(x, y, s):
    o = ''
    for i, (dx, dy) in enumerate([(0, 0), (.9, .35), (1.8, 0), (.5, .9), (1.4, 1.0)]):
        bx, by = P(x + dx, y + dy, 0); o += ell(bx, by, 9, 3.4, '#000', .18)
        if s['snow']: o += ell(bx, by - 3, 9, 4.4, '#ffffff', .95); continue
        o += ell(bx, by - 4, 8, 5, rg('#9ac08a', '#5a8a54'))
        for j in range(9): o += line((bx - 6 + j * 1.5, by - 6), (bx - 7 + j * 1.8, by - 18 - (j % 3) * 2), '#6a8a54', .8) + ell(bx - 7 + j * 1.8, by - 19 - (j % 3) * 2, 1.3, 3.4, '#9a6ad4')
    return o
def sunflowers(x, y, s):
    o = ''
    for dx, dy, hh in [(0, 0, 50), (.7, .3, 62), (1.4, 0, 46)]:
        bx, by = P(x + dx, y + dy, 0); o += ell(bx, by, 5, 2, '#000', .2) + line((bx, by), (bx, by - hh), '#3f8a33' if not s['snow'] else '#7a6a4a', 2.2)
        if s['snow']: o += circ(bx + 3, by - hh + 3, 5, '#6a4a2a') + ell(bx + 3, by - hh, 5, 2, '#fff', .9); continue
        o += ell(bx - 6, by - hh * .5, 6, 2.4, '#4a9a3c') + ell(bx + 6, by - hh * .65, 6, 2.4, '#4a9a3c')
        for i in range(12): a = 2 * math.pi * i / 12; o += ell(bx + 7 * math.cos(a), by - hh + 7 * math.sin(a), 4, 1.8, '#f6c32a')
        o += circ(bx, by - hh, 4.4, '#5a3a1a')
    return o
def pumpkins(x, y, s):
    o = ''
    for dx, dy, r in [(0, 0, 9), (.9, .5, 7), (1.6, 0, 8)]:
        bx, by = P(x + dx, y + dy, 0); o += ell(bx + 3, by + 1, r + 3, 3, '#000', .2)
        if s['snow']: o += ell(bx, by - r * .6, r, r * .62, '#ffffff', .95); continue
        o += ell(bx, by - r * .7, r, r * .8, rg('#ffa94a', '#d86a10'))
        for k in (-.5, 0, .5): o += f'<path d="M{bx+k*r:.1f} {by-r*1.4:.1f} Q{bx+k*r*1.3:.1f} {by-r*.7:.1f} {bx+k*r:.1f} {by:.1f}" fill="none" stroke="#b84e08" stroke-width=".8"/>'
        o += line((bx, by - r * 1.45), (bx + 1, by - r * 1.8), '#4a7a2a', 2.2)
    return o
def corn(x, y, s):
    o = ''; rnd = random.Random(3)
    for i, (dx, dy) in enumerate([(0, 0), (.5, .1), (1.0, 0), (.2, .5), (.7, .55), (1.2, .5), (0, 1.0), (.6, 1.05), (1.1, 1.0)]):
        bx, by = P(x + dx, y + dy, 0); h = 42 + rnd.random() * 10
        if s['snow']: o += line((bx, by), (bx, by - 14), '#b6a27a', 2) + ell(bx, by - 15, 3, 1.4, '#fff'); continue
        o += line((bx, by), (bx, by - h), '#6aa83a', 2.4)
        for j, sgn in enumerate((-1, 1, -1, 1)): o += f'<path d="M{bx:.1f} {by-10-j*8:.1f} Q{bx+sgn*12:.1f} {by-16-j*8:.1f} {bx+sgn*16:.1f} {by-6-j*7:.1f}" fill="none" stroke="#4a8a2a" stroke-width="2.2"/>'
        o += ell(bx + 3, by - h * .55, 2.2, 5, '#f2c24a') + line((bx, by - h), (bx - 3, by - h - 6), '#c9a34a', 1.2) + line((bx, by - h), (bx + 3, by - h - 6), '#c9a34a', 1.2)
    return o
def vines(x, y, s, w=3.0):
    o = ''
    for px in (x, x + w / 2, x + w): o += line(P(px, y, 0), P(px, y, 1.6), '#8a5a30', 3)
    for z in (.55, 1.1, 1.55): o += line(P(x, y, z), P(x + w, y, z), '#8a929c', 1)
    rnd = random.Random(11)
    if not s['snow']:
        for i in range(22):
            a, b = P(x + rnd.random() * w, y, .3 + rnd.random() * 1.3); o += circ(a, b, rnd.uniform(3, 5), rg(shade(s['leaf'], 1.2), shade(s['leaf2'], .8)), .96)
        for i in range(7):
            a, b = P(x + .3 + i * w / 7.5, y, .55 + (i % 2) * .3); c = '#7a3a8a' if sname(s) != 'spring' else '#9ac08a'
            for dx, dy in [(0, 0), (2.4, 1.2), (-2.4, 1.2), (0, 3), (1.2, 4.6), (-1.2, 4.6)]: o += circ(a + dx, b + dy, 1.9, c)
    else:
        for i in range(8): a, b = P(x + rnd.random() * w, y, 1.0 + rnd.random() * .5); o += line((a, b), (a + 4, b + 6), '#6a4a2a', 1) 
    return o
def berrybush(x, y, s, k=1.0):
    o = shrub(x, y, s, k)
    if s['snow']: return o
    bx, by = P(x, y, 0)
    for dx, dy in [(-8, -8), (0, -13), (8, -7), (3, -4), (-4, -3), (10, -11)]: o += circ(bx + dx * k, by + dy * k, 2.3 * k, '#c0203a') + circ(bx + dx * k - .6, by + dy * k - .6, .7, '#fff', .8)
    return o
def grasses(x, y, s):
    o = ''
    for dx, dy in [(0, 0), (.9, .3), (.4, .8)]:
        bx, by = P(x + dx, y + dy, 0); o += ell(bx, by, 9, 3, '#000', .18)
        c = '#c9b97a' if s['snow'] or sname(s) == 'autumn' else '#8fbf5a'
        for j in range(16):
            a = -1 + j / 7.5; o += f'<path d="M{bx+a*3:.1f} {by:.1f} Q{bx+a*9:.1f} {by-16:.1f} {bx+a*15:.1f} {by-24+abs(a)*6:.1f}" fill="none" stroke="{shade(c, .85+.3*((j*7)%5)/5)}" stroke-width="1.2"/>'
        if not s['snow']:
            for a in (-.6, 0, .6): o += ell(bx + a * 12, by - 26 + abs(a) * 6, 2, 5, '#f0e6c8', .9)
        else: o += ell(bx, by - 2, 8, 2.6, '#ffffff', .9)
    return o
def planter(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 14, 5) + poly([f'{bx-8:.1f},{by-14:.1f}', f'{bx+8:.1f},{by-14:.1f}', f'{bx+5.5:.1f},{by:.1f}', f'{bx-5.5:.1f},{by:.1f}'], lg('#d8814a', '#9a4a22', 0, 0, 1, 0)) + ell(bx, by - 14, 8, 3.2, '#c06a36') + ell(bx, by - 14.5, 6.6, 2.4, '#4a3220')
    if s['snow']: return o + ell(bx, by - 15, 6.4, 2.2, '#ffffff')
    for dx, dy, c in [(-5, -20, '#ff6b8a'), (0, -25, '#ffd54a'), (5, -20, '#b58cf0'), (-2, -18, '#ffffff')]: o += ell(bx + dx * .6, by - 17, 4, 2, s['leaf2']) + line((bx + dx * .6, by - 15), (bx + dx * .8, by + dy * .5 - 12), '#3f8a33', 1.2) + circ(bx + dx * .8, by + dy * .5 - 12, 3, c) + circ(bx + dx * .8, by + dy * .5 - 12, 1, '#e8a020')
    return o
def boulder(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 8, by + 3, 24, 8)
    o += f'<path d="M{bx-16:.1f} {by:.1f} Q{bx-18:.1f} {by-14:.1f} {bx-6:.1f} {by-20:.1f} Q{bx+8:.1f} {by-26:.1f} {bx+16:.1f} {by-10:.1f} Q{bx+18:.1f} {by-2:.1f} {bx+12:.1f} {by+1:.1f}Z" fill="{lg("#b8b3a8","#6e6a60",0,0,1,1)}" stroke="#4a463e" stroke-width=".8"/><path d="M{bx-6:.1f} {by-20:.1f} Q{bx+2:.1f} {by-14:.1f} {bx+4:.1f} {by-2:.1f}" fill="none" stroke="#5a564c" stroke-width=".8" opacity=".6"/>'
    o += ell(bx - 8, by - 4, 5, 2, '#6a9a4a', .85) if not s['snow'] else f'<path d="M{bx-12:.1f} {by-14:.1f} Q{bx-2:.1f} {by-26:.1f} {bx+10:.1f} {by-14:.1f} Q{bx:.1f} {by-17:.1f} {bx-12:.1f} {by-14:.1f}Z" fill="#fff" opacity=".95"/>'
    return o
def rockgarden(x, y, s):
    o = flat(x, y, 3, 2, lg('#d8d1c2', '#b7b0a0', 0, 0, 1, 1), .04, '#a39c8c', 1)
    for dx, dy, k in [(.5, .5, .7), (1.8, .6, .5), (1.2, 1.4, .8)]: o += boulder(x + dx, y + dy, s).replace('', '') if False else ''
    for dx, dy, r in [(.6, .5, 9), (2.0, .7, 7), (1.3, 1.4, 10), (2.5, 1.5, 6)]:
        bx, by = P(x + dx, y + dy, .05); o += ell(bx + 2, by + 1, r + 2, 3.4, '#000', .2) + ell(bx, by - r * .45, r, r * .62, rg('#c8c3b8', '#7a766c')) + (ell(bx, by - r * .8, r * .7, r * .25, '#fff', .9) if s['snow'] else '')
    if not s['snow']:
        for dx, dy, c in [(1.0, .9, '#ff6b8a'), (2.2, 1.1, '#b58cf0'), (.4, 1.4, '#ffd54a')]:
            bx, by = P(x + dx, y + dy, .05); o += ell(bx, by - 3, 4, 2.4, s['leaf2']) + circ(bx, by - 6, 2.2, c)
    return o
def steppers(x, y, s):
    o = ''
    for i, (dx, dy) in enumerate([(0, 0), (.9, .15), (1.9, 0), (2.8, .2), (3.7, 0)]):
        o += flat(x + dx, y + dy, .7, .7, lg('#cfcac0', '#a39e92', 0, 0, 1, 1), .05, '#8a857a', .9)
        if s['snow']: o += flat(x + dx + .05, y + dy + .05, .6, .6, '#ffffff', .06, 'none', 0, .9)
    return o
def gnome(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 3, by + 2, 10, 4) + f'<path d="M{bx-6:.1f} {by:.1f} L{bx-5:.1f} {by-12:.1f} L{bx+5:.1f} {by-12:.1f} L{bx+6:.1f} {by:.1f}Z" fill="{lg("#4a8ad4","#2a5a9a",0,0,1,0)}"/>'
    o += circ(bx, by - 16, 5, '#f2c9a0') + f'<path d="M{bx-5:.1f} {by-15:.1f} Q{bx:.1f} {by-4:.1f} {bx+5:.1f} {by-15:.1f}Z" fill="#fff"/>' + circ(bx, by - 16, .9, '#e08a7a') + poly([f'{bx-5.5:.1f},{by-18:.1f}', f'{bx+5.5:.1f},{by-18:.1f}', f'{bx+1:.1f},{by-34:.1f}'], lg('#e8503a', '#b02a1a', 0, 0, 1, 1))
    return o
def wheelbarrow(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 24, 8) + line((bx + 8, by - 8), (bx + 22, by - 2), '#8a5a30', 2.6) + line((bx + 8, by - 4), (bx + 22, by + 2), '#8a5a30', 0)
    o += poly([f'{bx-14:.1f},{by-16:.1f}', f'{bx+12:.1f},{by-14:.1f}', f'{bx+8:.1f},{by-3:.1f}', f'{bx-10:.1f},{by-4:.1f}'], lg('#d85a3a', '#9a2a1a', 0, 0, 1, 1), '#6a1a10', .8)
    if s['snow']: o += ell(bx - 1, by - 15, 12, 3, '#ffffff', .95)
    else: o += ell(bx - 1, by - 15, 12, 3.4, '#4a3220') + circ(bx - 6, by - 19, 3, '#ff6b8a') + circ(bx + 3, by - 18, 3, '#ffd54a')
    o += circ(bx - 14, by - 3, 6, '#14181d') + circ(bx - 14, by - 3, 2.4, '#c8ced4') + line((bx + 8, by - 8), (bx + 18, by + 2), '#6a4a2a', 2)
    return o
def sunlounger(x, y, s):
    o = gshadow(x, y, 2.0, .8, .5, .2, .12)
    o += poly([pt(x + .6, y, .35), pt(x + 2.0, y, .35), pt(x + 2.0, y + .8, .35), pt(x + .6, y + .8, .35)], '#f6f2e8', '#c8c3b8', .8)
    o += poly([pt(x, y, .9), pt(x + .6, y, .35), pt(x + .6, y + .8, .35), pt(x, y + .8, .9)], lg('#ffffff', '#cfe3f4', 0, 0, 1, 1), '#c8c3b8', .8)
    for (px, py) in [(x + .7, y + .05), (x + .7, y + .7), (x + 1.9, y + .05), (x + 1.9, y + .7)]: o += line(P(px, py, 0), P(px, py, .35), '#8a929c', 2.2)
    o += poly([pt(x, y + .8, .9), pt(x + .6, y + .8, .35), pt(x + 2.0, y + .8, .35), pt(x + 2.0, y + .8, .3), pt(x + .6, y + .8, .3), pt(x, y + .8, .85)], '#e6e1d4', '#c8c3b8', .6)
    if s['snow']: o += poly([pt(x + .6, y, .37), pt(x + 2.0, y, .37), pt(x + 2.0, y + .8, .37), pt(x + .6, y + .8, .37)], '#fff', 'none', 0, .93)
    return o
def hollywood(x, y, s):
    o = gshadow(x, y, 2.4, 1.3, 1.4, .5, .12)
    for sx in (x, x + 2.2): o += line(P(sx, y, 0), P(sx, y + .65, 2.0), '#6b727c', 3) + line(P(sx, y + 1.3, 0), P(sx, y + .65, 2.0), '#6b727c', 3)
    o += line(P(x, y + .65, 2.0), P(x + 2.2, y + .65, 2.0), '#6b727c', 3.4)
    cs = '#e0483a' if not s['snow'] else '#e0483a'
    o += poly([pt(x - .1, y - .1, 2.05), pt(x + 2.3, y - .1, 2.05), pt(x + 2.3, y + 1.4, 2.05), pt(x - .1, y + 1.4, 2.05)], lg('#f6d86a', '#d8a020', 0, 0, 1, 1), '#a8741a', 1)
    o += poly([pt(x + .1, y + .1, .75), pt(x + 2.1, y + .1, .75), pt(x + 2.1, y + 1.2, .75), pt(x + .1, y + 1.2, .75)], lg('#f6f2e8', '#cfcac0', 0, 0, 1, 1), '#aaa59a', .8)
    o += poly([pt(x + .1, y + .15, .75), pt(x + 2.1, y + .15, .75), pt(x + 2.1, y + .15, 1.5), pt(x + .1, y + .15, 1.5)], '#e6dfcf', '#aaa59a', .8, .9)
    if s['snow']: o += flat(x - .1, y - .1, 2.4, 1.5, '#ffffff', 2.1, 'none', 0, .95)
    return o
def bicycle(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 24, 6)
    for dx in (-14, 14): o += f'<ellipse cx="{bx+dx:.1f}" cy="{by-10:.1f}" rx="5" ry="10" fill="none" stroke="#14181d" stroke-width="2"/><ellipse cx="{bx+dx:.1f}" cy="{by-10:.1f}" rx="2" ry="4" fill="none" stroke="#8a929c" stroke-width=".8"/>'
    o += poly([f'{bx-14:.1f},{by-10:.1f}', f'{bx-3:.1f},{by-22:.1f}', f'{bx+9:.1f},{by-22:.1f}', f'{bx+14:.1f},{by-10:.1f}', f'{bx+2:.1f},{by-10:.1f}'], 'none', '#2f7bd4', 2.2) + line((bx - 3, by - 22), (bx + 2, by - 10), '#2f7bd4', 2.2) + line((bx - 5, by - 24), (bx - 1, by - 24), '#14181d', 2.6) + line((bx + 9, by - 22), (bx + 10, by - 28), '#14181d', 2) + line((bx + 7, by - 28), (bx + 13, by - 27), '#14181d', 2.2)
    return o
def mowerbot(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 20, 6) + f'<path d="M{bx-14:.1f} {by-3:.1f} Q{bx-14:.1f} {by-14:.1f} {bx:.1f} {by-15:.1f} Q{bx+14:.1f} {by-14:.1f} {bx+14:.1f} {by-3:.1f}Z" fill="{lg("#ffa94a","#d86a10",0,0,1,0)}" stroke="#9a4a08" stroke-width=".8"/>'
    o += ell(bx, by - 13, 7, 2.4, '#fff', .7) + circ(bx - 9, by - 2, 3.6, '#14181d') + circ(bx + 9, by - 2, 3.6, '#14181d') + circ(bx + 2, by - 9, 1.6, '#e0483a')
    return o
def storagebox(x, y, s):
    o = gshadow(x, y, 1.8, .8, .6, .2, .12) + box(x, y, 0, 1.8, .8, .6, '#8a5a30') + box(x - .04, y - .04, .6, 1.88, .88, .1, '#a47b4f')
    for i in range(1, 4): o += line(P(x + i * .45, y + .8, 0), P(x + i * .45, y + .8, .6), '#5a3c20', .8, .6)
    o += box(x + .75, y + .8, .35, .3, .03, .1, '#c8ced4')
    if s['snow']: o += flat(x - .04, y - .04, 1.88, .88, '#ffffff', .7, 'none', 0, .95)
    return o

THUMB2 = {
 'Carport': lambda s: carport(0, 0, s), 'Pavillon': lambda s: pavilion(0, 0, s), 'Hühnerstall': lambda s: henhouse(0, 0, s), 'Bienenstock': lambda s: beehive(0, 0, s), 'Frühbeet': lambda s: coldframe(0, 0, s),
 'Gartenbrücke': lambda s: bridge(0, 0, s), 'Treppe': lambda s: stairs(0, 0, s), 'Schaukel': lambda s: swing(0, 0, s), 'Rutsche': lambda s: slide(0, 0, s), 'Feuerstelle': lambda s: firepit(0, 0, s),
 'Whirlpool': lambda s: hottub(0, 0, s), 'Regentonne': lambda s: raintonne(0, 0, s), 'Springbrunnen': lambda s: fountain(0, 0, s), 'Vogeltränke': lambda s: birdbath(0, 0, s), 'Rasensprenger': lambda s: oscillating(0, 0, s),
 'Gartendusche': lambda s: shower(0, 0, s), 'Wasserzähler': lambda s: watermeter(0, 0, s), 'Bodensensor': lambda s: soilsensor(0, 0, s), 'Wetterstation': lambda s: weatherstation(0, 0, s), 'Fahnenmast': lambda s: flagpole(0, 0, s),
 'Rosenbogen': lambda s: rosearch(0, 0, s), 'Rankgitter': lambda s: trellis(0, 0, s), 'Solarleuchte': lambda s: solarlamp(0, 0, s), 'Kamera': lambda s: camera(0, 0, s),
 'Palme': lambda s: palm(0, 0, s), 'Trauerweide': lambda s: willow(0, 0, s), 'Eiche': lambda s: oak(0, 0, s), 'Rosenstrauch': lambda s: rosebush(0, 0, s, 1.5), 'Lavendel': lambda s: lavender(0, 0, s),
 'Sonnenblumen': lambda s: sunflowers(0, 0, s), 'Kürbisse': lambda s: pumpkins(0, 0, s), 'Maisfeld': lambda s: corn(0, 0, s), 'Weinreben': lambda s: vines(0, 0, s), 'Beerenstrauch': lambda s: berrybush(0, 0, s, 1.5),
 'Ziergräser': lambda s: grasses(0, 0, s), 'Pflanzkübel': lambda s: planter(0, 0, s), 'Findling': lambda s: boulder(0, 0, s), 'Steingarten': lambda s: rockgarden(0, 0, s), 'Trittsteine': lambda s: steppers(0, 0, s),
 'Gartenzwerg': lambda s: gnome(0, 0, s), 'Schubkarre': lambda s: wheelbarrow(0, 0, s), 'Sonnenliege': lambda s: sunlounger(0, 0, s), 'Hollywoodschaukel': lambda s: hollywood(0, 0, s), 'Fahrrad': lambda s: bicycle(0, 0, s),
 'Mähroboter': lambda s: mowerbot(0, 0, s), 'Schneemann': lambda s: snowman(0, 0, s), 'Weihnachtsbaum': lambda s: tree_conif(0, 0, s, 1.15, True), 'Auflagenbox': lambda s: storagebox(0, 0, s)}
_thumb_old = thumb
def thumb(kind, s):
    if kind in THUMB2: return f'<svg class="fit" xmlns="http://www.w3.org/2000/svg" viewBox="-60 -80 120 100" preserveAspectRatio="xMidYMid meet">{THUMB2[kind](s)}</svg>'
    return _thumb_old(kind, s)

# ============ Bewässerungstechnik (Runde 4) ============
def sv(bx, by, l=.9, col='#2d3640', w=7):
    a = (bx - 19 * l, by - 11 * l - 5); b = (bx + 19 * l, by + 11 * l - 5)
    return line(a, b, '#000', w + 1.2, .22) + line(a, b, col, w) + line((a[0], a[1] - 1.4), (b[0], b[1] - 1.4), '#fff', 1.5, .3)
def gauge_sym(cx, cy, bar=3.2, r=9):
    ang = math.radians(150 + 240 * min(1, bar / 6))
    o = circ(cx, cy, r + 1.4, '#c9a02e') + circ(cx, cy, r, '#ffffff') + circ(cx, cy, r, 'none', 1, '#8a929c', .8)
    for i in range(7):
        a = math.radians(150 + 40 * i); o += line((cx + (r - 3) * math.cos(a), cy + (r - 3) * math.sin(a)), (cx + (r - 1.2) * math.cos(a), cy + (r - 1.2) * math.sin(a)), '#555', .8)
    o += f'<path d="M{cx+(r-2.5)*math.cos(math.radians(330)):.1f} {cy+(r-2.5)*math.sin(math.radians(330)):.1f} A{r-2.5} {r-2.5} 0 0 0 {cx+(r-2.5)*math.cos(math.radians(270)):.1f} {cy+(r-2.5)*math.sin(math.radians(270)):.1f}" fill="none" stroke="#e0483a" stroke-width="1.4"/>'
    return o + line((cx, cy), (cx + (r - 2.5) * math.cos(ang), cy + (r - 2.5) * math.sin(ang)), '#c0392b', 1.4) + circ(cx, cy, 1.3, '#333')
def magnetventil(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 24, 7) + sv(bx, by) + cyl(bx, by - 6, 8, 10, '#c9a02e') + cyl(bx, by - 15, 6.5, 14, '#1d2733', '#2f3a48')
    o += line((bx + 6, by - 24), (bx + 14, by - 16), '#14181d', 1.4) + ell(bx, by - 29, 3, 1.2, '#8a929c') + circ(bx - 3, by - 20, 1.2, '#2fbf71')
    return o
def ventilschacht(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 3, 30, 10) + ell(bx, by, 26, 10.4, '#6b8f3e') + ell(bx, by - 1, 23, 9.2, '#1a1410')
    if s['snow']: return o + ell(bx, by - 2, 24, 9.6, '#ffffff', .97) + ell(bx + 14, by - 8, 18, 7, '#3f6f2a') + ell(bx + 14, by - 9, 18, 6, '#ffffff', .95)
    for dx in (-12, 0, 12): o += cyl(bx + dx, by - 1 + dx * .1, 4.4, 8, '#c9a02e') + cyl(bx + dx, by - 8, 3.6, 7, '#1d2733')
    o += line((bx - 18, by + 2), (bx + 18, by - 3), '#2d3640', 4)
    o += f'<g transform="translate({bx+17:.1f} {by-12:.1f}) rotate(-38)"><ellipse rx="18" ry="7" fill="#3f6f2a" stroke="#2a4a1a" stroke-width=".8"/><ellipse rx="14" ry="5" fill="#4f8a36"/></g>'
    return o
def steuergeraet(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 22, 7) + line((bx - 7, by), (bx - 7, by - 30), '#6a4a2a', 3) + line((bx + 7, by), (bx + 7, by - 30), '#6a4a2a', 3)
    o += f'<rect x="{bx-14:.1f}" y="{by-52:.1f}" width="28" height="30" rx="3" fill="{lg("#ffffff","#cfd5db",0,0,1,1)}" stroke="#8a929c" stroke-width="1"/><rect x="{bx-10:.1f}" y="{by-48:.1f}" width="20" height="10" rx="1.5" fill="#14281f"/><text x="{bx:.1f}" y="{by-40:.1f}" text-anchor="middle" font-size="7" font-weight="700" fill="#5fe08a" font-family="DejaVu Sans">04:00</text>'
    o += ''.join(circ(bx - 7 + i * 7, by - 32, 2, '#8a929c') for i in range(3)) + circ(bx + 9, by - 26, 1.3, '#2fbf71') + line((bx + 14, by - 50), (bx + 20, by - 62), '#8a929c', 1.4)
    return o
def gateway(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 8, 3, '#000', .2) + line((bx, by), (bx, by - 16), '#6a4a2a', 3)
    o += f'<rect x="{bx-10:.1f}" y="{by-28:.1f}" width="20" height="13" rx="2.5" fill="{lg("#2f3a48","#14181d",0,0,1,1)}" stroke="#555" stroke-width=".8"/>' + circ(bx - 5, by - 21, 1.3, '#2fbf71') + circ(bx, by - 21, 1.3, '#2f9bff') + circ(bx + 5, by - 21, 1.3, '#e6b422')
    o += line((bx + 8, by - 28), (bx + 12, by - 40), '#8a929c', 1.6)
    for r in (7, 12): o += f'<path d="M{bx-r:.1f} {by-38:.1f} A{r} {r} 0 0 1 {bx+r:.1f} {by-38:.1f}" fill="none" stroke="#2f7bd4" stroke-width="1.2" opacity="{1 - r/20:.2f}"/>'
    return o
def regensensor(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 6, 2.4, '#000', .2) + line((bx, by), (bx, by - 32), '#8a929c', 2.6) + ell(bx, by - 34, 12, 4.4, lg('#e8eef2', '#8a929c')) + ell(bx, by - 35, 9, 3, '#cfe3f4')
    if not s['snow']:
        for dx, dy in [(-6, -50), (2, -56), (8, -48)]: o += f'<path d="M{bx+dx:.1f} {by+dy:.1f} q-2 4 0 6 q2 -2 0 -6z" fill="#5fc3ff"/>'
    return o
def frostwaechter(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 6, 2.4, '#000', .2) + line((bx, by), (bx, by - 14), '#6a4a2a', 2.6)
    o += f'<rect x="{bx-11:.1f}" y="{by-34:.1f}" width="22" height="20" rx="3" fill="{lg("#6ab8ee","#2f7bd4",0,0,1,1)}" stroke="#1f4f9a" stroke-width="1"/><text x="{bx:.1f}" y="{by-19.5:.1f}" text-anchor="middle" font-size="14" fill="#fff" font-family="DejaVu Sans">❄</text>' + circ(bx + 8, by - 31, 1.3, '#2fbf71')
    return o
def durchfluss(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 24, 7) + sv(bx, by) + cyl(bx, by - 6, 9, 13, '#2f7bd4') + circ(bx, by - 19.6, 6.4, '#ffffff') + circ(bx, by - 19.6, 6.4, 'none', 1, '#14181d', .8) + line((bx, by - 19.6), (bx + 3.5, by - 22), '#c0392b', 1.2) + ell(bx, by - 19.6, 0, 0, '#000', 0)
    return o
def druckminderer(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 24, 7) + sv(bx, by) + cyl(bx, by - 6, 7.5, 9, '#c9a02e') + cyl(bx, by - 15, 4, 8, '#b08820') + circ(bx, by - 29, 3, '#2a2f36') + gauge_sym(bx + 14, by - 22, 3.2, 7)
    o += line((bx, by - 23), (bx, by - 30), '#8a929c', 2.4) + ell(bx, by - 31, 6, 2.4, '#2a2f36')
    return o
def filtr(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 24, 7) + sv(bx, by) + cyl(bx, by - 7, 9, 8, '#8a929c') + cyl(bx, by - 15, 8, 6, '#b6bdc5') + cyl(bx, by + 5, 8, 12, '#a8d8f0', '#d6eefa') + ell(bx, by - 21, 8.5, 3.4, '#6b727c')
    o += line((bx - 5, by - 6), (bx - 5, by + 4), '#fff', 1, .5) + line((bx + 4, by - 20), (bx + 4, by - 24), '#8a929c', 2)
    return o
def rueckschlag(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 22, 6) + sv(bx, by) + cyl(bx, by - 6, 7, 11, '#3a3f45')
    o += poly([f'{bx-5:.1f},{by-9:.1f}', f'{bx+5:.1f},{by-7:.1f}', f'{bx-4:.1f},{by-5:.1f}'], '#ffffff') + ell(bx, by - 17, 7, 2.8, '#555')
    return o
def kugelhahn(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 22, 6) + sv(bx, by) + circ(bx, by - 8, 8, rg('#f0cf6a', '#a8801a')) + line((bx, by - 15), (bx, by - 19), '#8a6a14', 3) + line((bx - 12, by - 19), (bx + 12, by - 24), '#e0483a', 3.4) + circ(bx - 12, by - 19, 2.4, '#e0483a') + circ(bx + 12, by - 24, 2.4, '#e0483a')
    return o
def entleerventil(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 20, 6) + sv(bx, by, .7) + cyl(bx, by - 6, 5, 8, '#c9a02e') + line((bx, by - 12), (bx, by - 18), '#8a6a14', 2.6) + line((bx - 6, by - 18), (bx + 6, by - 18), '#2f7bd4', 3.2)
    o += line((bx, by - 2), (bx, by + 6), '#c9a02e', 3.4) + f'<path d="M{bx:.1f} {by+9:.1f} q-3 4 0 6 q3 -2 0 -6z" fill="#5fc3ff"/>' + f'<path d="M{bx+1:.1f} {by+16:.1f} q-2 3 0 5 q2 -2 0 -5z" fill="#5fc3ff" opacity=".6"/>'
    return o
def druckkessel(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 24, 8) + cyl(bx, by, 13, 32, '#2f7bd4')
    o += f'<path d="M{bx-13:.1f} {by-32:.1f} A13 13 0 0 1 {bx+13:.1f} {by-32:.1f}" fill="{lg("#6ab0f0","#2f7bd4",0,0,1,0)}"/>' + line((bx - 13, by - 14), (bx + 13, by - 14), '#1f4f9a', 1) + gauge_sym(bx + 17, by - 24, 3, 6.5) + sv(bx + 18, by - 4, .5)
    return o
def tauchpumpe(x, y, s):
    o = gshadow(x, y, 1.6, 1.6, 1.0, .4, .12)
    w, d, h = 1.6, 1.6, 1.2
    o += poly([pt(x, y + d, 0), pt(x + w, y + d, 0), pt(x + w, y + d, h), pt(x, y + d, h)], 'rgba(120,190,225,.55)', '#8aa', .8)
    o += poly([pt(x + w, y, 0), pt(x + w, y + d, 0), pt(x + w, y + d, h), pt(x + w, y, h)], 'rgba(90,160,205,.6)', '#8aa', .8)
    bx, by = P(x + .8, y + .9, 0); o += cyl(bx, by - 2, 8, 16, '#4a5560') + cyl(bx, by - 18, 6, 3, '#2f7bd4') + line((bx, by - 22), (bx + 6, by - 44), '#14181d', 1.4) + line((bx + 5, by - 22), (bx + 5, by - 46), '#8a929c', 3)
    o += poly([pt(x, y, h), pt(x + w, y, h), pt(x + w, y + d, h), pt(x, y + d, h)], 'rgba(160,220,245,.7)', '#8aa', .8) + line(P(x, y + d, h), P(x + w, y + d, h), '#fff', 1, .6)
    return o
def zisterne(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 3, 30, 10) + ell(bx, by, 26, 10.4, '#4a7a3a') + ell(bx, by - 3, 22, 8.8, '#2f5a2a') + cyl(bx, by - 3, 14, 6, '#3f8a3a', '#5aa850') + ell(bx, by - 9, 9, 3.6, '#2f6a2a') + circ(bx, by - 9, 1.4, '#c8ced4')
    o += line((bx + 18, by - 4), (bx + 18, by - 22), '#c8ced4', 2.4) + circ(bx + 18, by - 24, 3, '#2f7bd4') + sv(bx - 22, by + 4, .45)
    if s['snow']: o += ell(bx, by - 11, 17, 6.8, '#ffffff', .92)
    return o
def ibc(x, y, s, frac=.65, w=1.2, d=1.2, h=1.4):
    o = gshadow(x, y, w, d, 1.0, .4, .14) + box(x - .06, y - .06, 0, w + .12, d + .12, .1, '#8a8e98')
    for (face, pts_) in (('l', [(x, y + d), (x + w, y + d)]), ('r', [(x + w, y), (x + w, y + d)])):
        (ax, ay), (bx_, by_) = pts_
        o += poly([pt(ax, ay, .1), pt(bx_, by_, .1), pt(bx_, by_, h), pt(ax, ay, h)], 'rgba(235,240,245,.85)', '#9aa0a8', .8)
        o += poly([pt(ax, ay, .1), pt(bx_, by_, .1), pt(bx_, by_, .1 + (h - .1) * frac), pt(ax, ay, .1 + (h - .1) * frac)], 'rgba(60,150,220,.8)')
        o += line(P(ax, ay, .1 + (h - .1) * frac), P(bx_, by_, .1 + (h - .1) * frac), '#d6efff', 1.2, .9)
        for i in range(1, 4): o += line(P(ax + (bx_ - ax) * i / 4, ay + (by_ - ay) * i / 4, .1), P(ax + (bx_ - ax) * i / 4, ay + (by_ - ay) * i / 4, h), '#6b727c', 1)
        for z in (.4, .8, 1.2): o += line(P(ax, ay, z), P(bx_, by_, z), '#6b727c', 1)
    o += poly([pt(x, y, h), pt(x + w, y, h), pt(x + w, y + d, h), pt(x, y + d, h)], '#d8dde2', '#9aa0a8', .8)
    a, b = P(x + w * .5, y + d * .5, h); o += circ(a, b, 4, '#2a2f36') + circ(a, b, 2.4, '#e6b422')
    if s['snow']: o += poly([pt(x, y, h + .02), pt(x + w, y, h + .02), pt(x + w, y + d, h + .02), pt(x, y + d, h + .02)], '#fff', 'none', 0, .95)
    return o
def schlauchtrommel(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 6, by + 3, 24, 8) + line((bx - 12, by), (bx - 8, by - 26), '#555', 2.6) + line((bx + 12, by), (bx + 8, by - 26), '#555', 2.6) + line((bx - 14, by + 1), (bx + 14, by + 1), '#555', 3)
    o += circ(bx, by - 26, 17, '#e0483a') + circ(bx, by - 26, 14, '#2f9e44') + circ(bx, by - 26, 10.5, '#46b85a') + circ(bx, by - 26, 7, '#2f9e44') + circ(bx, by - 26, 4, '#e0483a') + circ(bx, by - 26, 1.4, '#fff')
    o += line((bx + 17, by - 26), (bx + 26, by - 14), '#8a929c', 2.4) + line((bx + 26, by - 14), (bx + 24, by - 4), '#2f9e44', 3)
    return o
def mikrospruher(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 6, 2.4, '#000', .2) + line((bx, by), (bx, by - 14), '#3a3f45', 2) + circ(bx, by - 15, 2.6, '#2f7bd4')
    if not s['snow']:
        for a in range(-3, 4): o += f'<path d="M{bx:.1f} {by-16:.1f} Q{bx+a*5:.1f} {by-30:.1f} {bx+a*9:.1f} {by-6:.1f}" fill="none" stroke="#c4e9ff" stroke-width="1.2" opacity=".9"/>'
        o += ell(bx, by - 4, 22, 5, 'rgba(120,200,255,.2)')
    return o
def rotor(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 10, 4, '#000', .2) + ell(bx, by, 7, 2.8, '#2d343c') + cyl(bx, by - 2, 4.4, 14, '#4a5560') + cyl(bx, by - 15, 5.4, 3, '#2f7bd4', '#6ab0f0')
    if not s['snow']:
        for a in (-1, -.5, 0, .5, 1): o += f'<path d="M{bx:.1f} {by-17:.1f} Q{bx+a*18:.1f} {by-36:.1f} {bx+a*30:.1f} {by-2:.1f}" fill="none" stroke="#c4e9ff" stroke-width="1.3" opacity=".9"/>'
        o += ell(bx, by - 1, 32, 8, 'rgba(120,200,255,.18)')
    return o
def impuls(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 7, 2.8, '#000', .2) + line((bx, by), (bx, by - 14), '#3a3f45', 2.4) + cyl(bx, by - 12, 3.4, 5, '#c9a02e')
    o += line((bx, by - 18), (bx + 12, by - 22), '#8a929c', 2.2) + line((bx + 4, by - 19), (bx + 7, by - 26), '#c9a02e', 1.6) + circ(bx + 12, by - 22, 1.6, '#555')
    if not s['snow']:
        for a in (.5, 1, 1.5): o += f'<path d="M{bx+12:.1f} {by-22:.1f} Q{bx+14+a*12:.1f} {by-38:.1f} {bx+18+a*22:.1f} {by-2:.1f}" fill="none" stroke="#c4e9ff" stroke-width="1.3"/>'
        for dx in (22, 30, 38): o += circ(bx + dx, by - 12 + (dx - 22) * .3, 1.2, '#e6f6ff')
    return o
def tropfer(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx, by, 14, 5, '#000', .15)
    if not s['snow']:
        o += ell(bx - 6, by - 4, 5, 2.4, s['leaf2']) + line((bx - 6, by - 3), (bx - 6, by - 14), '#3f8a33', 1.2) + circ(bx - 6, by - 16, 3.4, '#ff6b8a') + circ(bx - 6, by - 16, 1.2, '#e8a020')
    o += line((bx + 14, by - 1), (bx + 3, by - 4), '#3a3f45', 2) + line((bx + 3, by - 4), (bx, by - 10), '#3a3f45', 1.6) + circ(bx, by - 10, 1.6, '#2f7bd4')
    for i, dy in enumerate((-6, 0, 5)): o += f'<path d="M{bx+.5:.1f} {by+dy:.1f} q-2 3 0 5 q2 -2 0 -5z" fill="#5fc3ff" opacity="{1-i*.25:.2f}"/>'
    return o
def nebel(x, y, s):
    bx, by = P(x, y, 0); o = sv(bx, by, 1.0, '#3a3f45', 4) + ''
    for dx in (-14, 0, 14):
        o += line((bx + dx, by - 5 + dx * .58), (bx + dx, by - 12 + dx * .58), '#3a3f45', 2) + circ(bx + dx, by - 13 + dx * .58, 1.6, '#2f7bd4')
        if not s['snow']:
            for r, op in ((9, .35), (6, .5), (3.4, .65)): o += circ(bx + dx, by - 22 + dx * .58, r, '#e6f6ff', op)
    return o
def verteiler(x, y, s):
    bx, by = P(x, y, 0); o = shadow(bx + 4, by + 2, 26, 7) + sv(bx, by, 1.0, '#2d3640', 8)
    for dx, c in zip((-14, -5, 5, 14), ('#e0483a', '#e6b422', '#2f9e44', '#2f7bd4')):
        o += line((bx + dx, by - 5 + dx * .58), (bx + dx - 3, by - 20 + dx * .58), '#c9a02e', 5) + line((bx + dx - 3, by - 20 + dx * .58), (bx + dx - 3, by - 26 + dx * .58), c, 4.6)
    o += line((bx + 20, by - 12), (bx + 26, by - 6), '#c9a02e', 4)
    return o
def leckagesensor(x, y, s):
    bx, by = P(x, y, 0); o = ell(bx - 4, by + 2, 20, 7.6, '#7fc8ee', .85) + ell(bx - 6, by + 1, 11, 3.4, '#d6efff', .8)
    o += f'<rect x="{bx+6:.1f}" y="{by-14:.1f}" width="14" height="12" rx="2.4" fill="{lg("#ffffff","#cfd5db",0,0,1,1)}" stroke="#8a929c" stroke-width=".9"/>' + circ(bx + 13, by - 8, 2.6, '#e0483a') + circ(bx + 13, by - 8, 6, 'rgba(224,72,58,.25)')
    for r in (8, 13): o += f'<path d="M{bx+13-r:.1f} {by-20:.1f} A{r} {r} 0 0 1 {bx+13+r:.1f} {by-20:.1f}" fill="none" stroke="#e0483a" stroke-width="1.2" opacity="{1-r/20:.2f}"/>'
    return o

THUMB3 = {
 'Magnetventil': magnetventil, 'Ventilschacht': ventilschacht, 'Steuergerät': steuergeraet, 'Funk-Gateway': gateway, 'Regensensor': regensensor, 'Frostwächter': frostwaechter,
 'Durchflussmesser': durchfluss, 'Druckminderer': druckminderer, 'Wasserfilter': filtr, 'Rückschlagventil': rueckschlag, 'Kugelhahn': kugelhahn, 'Entleerventil': entleerventil,
 'Druckkessel': druckkessel, 'Tauchpumpe': tauchpumpe, 'Zisterne': zisterne, 'IBC-Tank': ibc, 'Schlauchtrommel': schlauchtrommel, 'Mikrosprüher': mikrospruher,
 'Getrieberegner': rotor, 'Impulsregner': impuls, 'Tropfer': tropfer, 'Nebeldüse': nebel, 'Schlauchverteiler': verteiler, 'Leckagesensor': leckagesensor}
_thumb_old2 = thumb
def thumb(kind, s):
    if kind in THUMB3: return f'<svg class="fit" xmlns="http://www.w3.org/2000/svg" viewBox="-60 -80 120 100" preserveAspectRatio="xMidYMid meet">{THUMB3[kind](0, 0, s)}</svg>'
    return _thumb_old2(kind, s)

# ---- visuelle Verbesserungen ----
