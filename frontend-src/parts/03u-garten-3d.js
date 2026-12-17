/* Modul 10 (Garten & Bewässerung) · Build 2 bis 5: isometrische Zeichnung des Gartens aus Bausteinen (Bauen in 3D). Reine Zeichenfunktionen, schaltet nichts. */
const GA_PLOT0 = { pts: [[0, 0], [12, 0], [12, 8.2], [0, 8.2]], x: 0, y: 0, w: 12, d: 8.2 }, GA_PMIN = [5, 5], GA_PMAX = [60, 40], GA_PPOS = 200, GA_ECKEN = [3, 24], GA_KANTE = 0.5, GA_FLAECHE = [25, 2400], GA_U = 30, GA_OX = 230, GA_OY = 100, GA_C = 0.8660254, GA_ZC = { 1: "#a78bfa", 2: "#2dd4bf", 3: "#38bdf8", 4: "#f472b6" };
/* Spiegel der Prüfung im Backend (garten_logic.py): Voreinstellung, Minimum, Maximum, blockierend, Name */
const GA_T = {
  haus: { n: "Haus", std: [3, 2.7, 2.6], mn: [1, 1, 1], mx: [8, 8, 8], b: 1 },
  hochbeet: { n: "Hochbeet", std: [3.4, 1.2, 0.7], mn: [0.5, 0.5, 0.2], mx: [6, 3, 1.2], b: 1 },
  gewaechshaus: { n: "Gewächshaus", std: [3, 2.9, 2.4], mn: [1.5, 1.5, 1.5], mx: [6, 6, 3.5], b: 1 },
  zisterne: { n: "Zisterne", std: [1.4, 1.4, 2.4], mn: [0.6, 0.6, 0.8], mx: [3, 3, 4], b: 1 },
  obstbaum: { n: "Obstbaum", std: [1.6, 1.6, 2.6], mn: [0.6, 0.6, 1], mx: [4, 4, 6], b: 1 },
  regner: { n: "Regner", std: [0.3, 0.3, 0.2], mn: [0.2, 0.2, 0.1], mx: [0.6, 0.6, 0.6], b: 0 },
  tropfbeet: { n: "Tropfbeet", std: [3, 1, 0.1], mn: [0.5, 0.3, 0.05], mx: [8, 4, 0.3], b: 0 },
  pumpe: { n: "Pumpe", std: [0.7, 0.5, 0.5], mn: [0.3, 0.3, 0.2], mx: [1.5, 1.5, 1.2], b: 1 },
  ventil: { n: "Ventil", std: [0.3, 0.3, 0.3], mn: [0.2, 0.2, 0.2], mx: [0.6, 0.6, 0.6], b: 0 },
  verteiler: { n: "Verteiler", std: [1.5, 0.55, 0.42], mn: [0.5, 0.3, 0.2], mx: [3, 1, 1], b: 1 },
  sensor: { n: "Sensor", std: [0.2, 0.2, 0.6], mn: [0.1, 0.1, 0.2], mx: [0.5, 0.5, 1.5], b: 0 },
};
const GA_MAXEL = 120;
/* Beispielgarten (Vorlage, „Zurücksetzen“ stellt ihn wieder her) */
const GA_BEISPIEL = [
  ["haus", 0.3, 0.3, 3, 2.7, 2.6, 0], ["zisterne", 4.6, 0.5, 1.4, 1.4, 2.4, 0], ["pumpe", 5, 2.5, 0.7, 0.5, 0.5, 0], ["verteiler", 4.55, 3.55, 1.5, 0.55, 0.42, 0],
  ["hochbeet", 7.1, 0.5, 3.4, 1.2, 0.7, 1], ["hochbeet", 7.1, 2.1, 3.4, 1.2, 0.7, 1], ["gewaechshaus", 8.2, 4.2, 3, 2.9, 2.4, 2],
  ["obstbaum", 5.6, 5.6, 1.6, 1.6, 2.6, 3], ["regner", 1.5, 5.4, 0.3, 0.3, 0.2, 3], ["regner", 3.2, 5.4, 0.3, 0.3, 0.2, 3], ["regner", 3.2, 6.9, 0.3, 0.3, 0.2, 3],
  ["tropfbeet", 1, 3.6, 3, 1, 0.1, 4], ["sensor", 10.1, 3.4, 0.2, 0.2, 0.6, 0],
].map((a, i) => ({ id: "b" + (i + 1), t: a[0], x: a[1], y: a[2], w: a[3], d: a[4], h: a[5], a: 0, z: a[6] }));

/* Dreht ein Baustein, ist beim Zeichnen GA_RC gesetzt: gaP dreht dann jeden Bodenpunkt um die Mitte des Bausteins */
let GA_RC = null;
const gaR = (x, y) => { if (!GA_RC) return [x, y]; const dx = x - GA_RC.cx, dy = y - GA_RC.cy; return [GA_RC.cx + dx * GA_RC.c - dy * GA_RC.s, GA_RC.cy + dx * GA_RC.s + dy * GA_RC.c]; };
const gaP = (x, y, z = 0) => { const r = gaR(x, y); return [GA_OX + (r[0] - r[1]) * GA_C * GA_U, GA_OY + (r[0] + r[1]) * 0.5 * GA_U - z * GA_U]; };
const gaPt = (pts) => pts.map((p) => { const q = gaP(...p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ");
const gaPoly = (pts, fill, extra = "") => `<polygon points="${gaPt(pts)}" fill="${fill}" ${extra}/>`;
/* Fläche zeichnen, wenn sie zur Kamera zeigt (Kamera blickt aus Richtung +x, +y, +z). ref ist ein Punkt im Inneren des Körpers; fill darf eine Funktion der Flächennormale sein. */
const gaFace = (pts, fill, extra, ref) => {
  const q = pts.slice(0, 3).map((p) => { const r = gaR(p[0], p[1]); return [r[0], r[1], p[2]]; }), rr = gaR(ref[0], ref[1]);
  const u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], v = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * (q[0][0] - rr[0]) + n[1] * (q[0][1] - rr[1]) + n[2] * (q[0][2] - ref[2]) < 0) n = n.map((t) => -t);
  if (n[0] + n[1] + n[2] <= 1e-9) return "";
  return gaPoly(pts, typeof fill === "function" ? fill(n) : fill, extra);
};
/* Quader: die sichtbaren Seiten und die Deckfläche (auch wenn der Baustein gedreht ist) */
const gaBox = (x0, y0, x1, y1, z0, z1, c, st = "#0f1824", op = 1) => {
  const ex = `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`, ref = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], col = (n) => (n[0] > n[1] ? c.r : c.l);
  return gaFace([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], col, ex, ref) + gaFace([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], col, ex, ref) +
    gaFace([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col, ex, ref) + gaFace([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], col, ex, ref) +
    gaPoly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c.t, ex);
};
const gaEll = (cx, cy, z, r, fill, extra = "") => { const [X, Y] = gaP(cx, cy, z); return `<ellipse cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" rx="${(1.2247 * GA_U * r).toFixed(1)}" ry="${(0.7071 * GA_U * r).toFixed(1)}" fill="${fill}" ${extra}/>`; };
const gaCyl = (cx, cy, r, z0, z1, fill, top, extra = "") => {
  const [X, Yb] = gaP(cx, cy, z0), Yt = gaP(cx, cy, z1)[1], rx = 1.2247 * GA_U * r;
  return gaEll(cx, cy, z0, r, fill, extra) + `<rect x="${(X - rx).toFixed(1)}" y="${Yt.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yt).toFixed(1)}" fill="${fill}" ${extra}/>` + gaEll(cx, cy, z1, r, top || fill, extra);
};
const gaShade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
const gaCol = (t) => ({ t, l: gaShade(t, 0.82), r: gaShade(t, 0.64) });
const gaGable = (x0, y0, x1, y1, zw, zr, cw, cr, op = 1, st = "#0f1824") => {
  const ym = (y0 + y1) / 2, ex = `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`, ref = [(x0 + x1) / 2, ym, zw + (zr - zw) * 0.3], sl = (n) => (n[0] + n[1] > 0 ? cr.t : cr.l);
  return gaFace([[x1, y0, zw], [x1, y1, zw], [x1, ym, zr]], cw.r, ex, ref) + gaFace([[x0, y0, zw], [x0, y1, zw], [x0, ym, zr]], cw.r, ex, ref) +
    gaFace([[x0, y0, zw], [x1, y0, zw], [x1, ym, zr], [x0, ym, zr]], sl, ex, ref) + gaFace([[x0, y1, zw], [x1, y1, zw], [x1, ym, zr], [x0, ym, zr]], sl, ex, ref);
};
const gaPlants = (e, z0, n) => {
  let o = ""; const lang = e.w >= e.d, L = lang ? e.w : e.d, k = Math.max(1, Math.round(L / 0.55));
  for (let i = 0; i < k; i++) {
    const f = (i + 0.5) / k, x = lang ? e.x + f * e.w : e.x + e.w / 2, y = lang ? e.y + e.d / 2 : e.y + f * e.d, [X, Y] = gaP(x, y, z0);
    o += `<circle cx="${X.toFixed(1)}" cy="${(Y - 7).toFixed(1)}" r="8" fill="${n % 2 ? "#3f9a4a" : "#4caf50"}"/><circle cx="${(X + 2).toFixed(1)}" cy="${(Y - 10).toFixed(1)}" r="2.2" fill="#e5484d"/>`;
  }
  return o;
};
const gaZ0 = (e) => {
  const x0 = e.x, y0 = e.y, x1 = e.x + e.w, y1 = e.y + e.d, h = e.h, cx = e.x + e.w / 2, cy = e.y + e.d / 2;
  switch (e.t) {
    case "haus": {
      const hw = h * 0.7;
      return gaBox(x0, y0, x1, y1, 0, hw, { t: "#efe3cf", l: "#e8dcc6", r: "#cdbfa6" }) + gaGable(x0 - 0.15, y0 - 0.15, x1 + 0.15, y1 + 0.15, hw, h, { r: "#cdbfa6" }, { l: "#a63f2a", t: "#c9553a" });
    }
    case "hochbeet":
      return gaBox(x0, y0, x1, y1, 0, h, { t: "#4d3524", l: "#8a6240", r: "#63452a" }) + gaPlants(e, h, 0);
    case "gewaechshaus": {
      const hw = h * 0.68, g = { t: "#bfeaf5", l: "#bfeaf5", r: "#9fd5e6" };
      return gaBox(x0, y0, x1, y1, 0, 0.3, { t: "#7a5a3a", l: "#7a5a3a", r: "#5e4429" }) + gaBox(x0, y0, x1, y1, 0.3, hw, g, "#e9fbff", 0.3) + gaGable(x0, y0, x1, y1, hw, h, { r: "#9fd5e6" }, g, 0.3, "#e9fbff") + gaPlants({ ...e, x: x0 + 0.3, y: y0 + 0.3, w: e.w - 0.6, d: e.d - 0.6 }, 0.3, 1);
    }
    case "zisterne": {
      const r = Math.min(e.w, e.d) / 2, lv = 0.72, [X, Yb] = gaP(cx, cy, 0), Yt = gaP(cx, cy, h)[1], Yw = Yb - (Yb - Yt) * lv, rx = 1.2247 * GA_U * r, ry = 0.7071 * GA_U * r;
      return gaEll(cx, cy, 0, r, "#0b5f9c", 'stroke="#0f1824" stroke-width=".6"') +
        `<rect x="${(X - rx).toFixed(1)}" y="${Yt.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yt).toFixed(1)}" fill="url(#ga_glassBody)"/>` +
        `<rect x="${(X - rx).toFixed(1)}" y="${Yw.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yw).toFixed(1)}" fill="url(#ga_waterBody)" fill-opacity=".85"/>` +
        `<ellipse cx="${X.toFixed(1)}" cy="${Yw.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#4cc3f5" fill-opacity=".9"/>` +
        `<ellipse cx="${X.toFixed(1)}" cy="${Yt.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#dff4ff" fill-opacity=".18" stroke="#2dd4bf" stroke-width="2"/>`;
    }
    case "obstbaum": {
      const [X, Yb] = gaP(cx, cy, 0), Yk = gaP(cx, cy, h * 0.45)[1], Yc = gaP(cx, cy, h * 0.72)[1], R = Math.min(e.w, e.d) * GA_U * 0.55;
      return gaEll(cx, cy, 0, Math.min(e.w, e.d) / 2, "#000", 'fill-opacity=".22"') + `<line x1="${X.toFixed(1)}" y1="${Yb.toFixed(1)}" x2="${X.toFixed(1)}" y2="${Yk.toFixed(1)}" stroke="#6b4a2f" stroke-width="6" stroke-linecap="round"/>` +
        `<circle cx="${(X - R * 0.5).toFixed(1)}" cy="${(Yc + R * 0.1).toFixed(1)}" r="${(R * 0.8).toFixed(1)}" fill="#3a8f46"/><circle cx="${(X + R * 0.5).toFixed(1)}" cy="${(Yc + R * 0.1).toFixed(1)}" r="${(R * 0.8).toFixed(1)}" fill="#3a8f46"/><circle cx="${X.toFixed(1)}" cy="${(Yc - R * 0.35).toFixed(1)}" r="${R.toFixed(1)}" fill="#4caf50"/>` +
        [[-0.4, 0.1], [0.3, -0.3], [0.5, 0.3], [-0.1, -0.6]].map(([a, b]) => `<circle cx="${(X + a * R).toFixed(1)}" cy="${(Yc + b * R).toFixed(1)}" r="2.6" fill="#e5484d"/>`).join("");
    }
    case "regner": {
      const [X, Y] = gaP(cx, cy, 0.2);
      return gaCyl(cx, cy, Math.min(e.w, e.d) / 2, 0, h, "#8aa0b8", "#aab9cc") + [-1, 0, 1].map((k) => `<path d="M${X.toFixed(1)} ${Y.toFixed(1)} q${14 * k} -22 ${28 * k} 0" fill="none" stroke="#7dd3fc" stroke-opacity=".6" stroke-width="1.6"/>`).join("");
    }
    case "tropfbeet": {
      let o = gaBox(x0, y0, x1, y1, 0, h, { t: "#5a3d28", l: "#46301f", r: "#3a2519" });
      const lang = e.w >= e.d;
      for (let i = 1; i <= 3; i++) { const f = i / 4; o += `<polyline points="${gaPt(lang ? [[x0 + 0.1, y0 + f * e.d, h], [x1 - 0.1, y0 + f * e.d, h]] : [[x0 + f * e.w, y0 + 0.1, h], [x0 + f * e.w, y1 - 0.1, h]])}" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-dasharray="3 3"/>`; }
      return o;
    }
    case "pumpe":
      return gaBox(x0, y0, x1, y1, 0, h, { t: "#4a6a8e", l: "#3c5a7a", r: "#2d455f" }) + gaCyl(x0 + e.w * 0.3, cy, Math.min(e.w, e.d) * 0.25, h, h + 0.12, "#2dd4bf");
    case "ventil":
      return gaCyl(cx, cy, Math.min(e.w, e.d) / 2, 0, h, "#2dd4bf", "#5eead4", 'stroke="#0f1824" stroke-width=".6"');
    case "verteiler": {
      let o = gaBox(x0, y0, x1, y1, 0, h, { t: "#3a4b63", l: "#2d3b50", r: "#232f40" });
      for (let i = 0; i < 4; i++) o += gaCyl(x0 + ((i + 0.5) / 4) * e.w, cy, Math.min(e.d * 0.2, 0.11), h, h + 0.14, GA_ZC[i + 1]);
      return o;
    }
    case "sensor": {
      const [X, Yb] = gaP(cx, cy, 0), Yt = gaP(cx, cy, h)[1];
      return `<line x1="${X.toFixed(1)}" y1="${Yb.toFixed(1)}" x2="${X.toFixed(1)}" y2="${Yt.toFixed(1)}" stroke="#9fb0c3" stroke-width="2.5"/><rect x="${(X - 4).toFixed(1)}" y="${(Yt - 6).toFixed(1)}" width="8" height="8" rx="2" fill="#0b1220" stroke="#2dd4bf" stroke-width="1.5"/>`;
    }
  }
  return "";
};
const gaZeichne = (e) => {
  const a = ((e.a || 0) * Math.PI) / 180;
  GA_RC = a ? { cx: e.x + e.w / 2, cy: e.y + e.d / 2, c: Math.cos(a), s: Math.sin(a) } : null;
  try { return gaZ0(e); } finally { GA_RC = null; }
};
/* ---- Geometrie: Grundfläche eines Bausteins, Überschneidung, Vieleck-Grundstück (Spiegel von garten_logic.py) ---- */
const gaRd = (v) => Math.round(v * 100) / 100;
const gaFm = (v) => String(gaRd(v)).replace(".", ",");
const gaFp = (e) => {
  const cx = e.x + e.w / 2, cy = e.y + e.d / 2, a = ((e.a || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.d], [e.x, e.y + e.d]].map(([px, py]) => { const dx = px - cx, dy = py - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; });
};
const gaSat = (p, q) => {
  for (const poly of [p, q]) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ax = -(b[1] - a[1]), ay = b[0] - a[0], tol = 1e-6 * Math.hypot(ax, ay);
      let pm = Infinity, pM = -Infinity, qm = Infinity, qM = -Infinity;
      for (const v of p) { const t = ax * v[0] + ay * v[1]; pm = Math.min(pm, t); pM = Math.max(pM, t); }
      for (const v of q) { const t = ax * v[0] + ay * v[1]; qm = Math.min(qm, t); qM = Math.max(qM, t); }
      if (pM <= qm + tol || qM <= pm + tol) return false;
    }
  }
  return true;
};
const gaUeber = (a, b) => gaSat(gaFp(a), gaFp(b));
const gaCross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const gaOnSeg = (p, a, b, eps = 1e-6) => Math.abs(gaCross(a, b, p)) <= eps * Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])) && p[0] >= Math.min(a[0], b[0]) - eps && p[0] <= Math.max(a[0], b[0]) + eps && p[1] >= Math.min(a[1], b[1]) - eps && p[1] <= Math.max(a[1], b[1]) + eps;
const gaIn = (p, pts) => {
  let ins = false;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (gaOnSeg(p, a, b)) return true;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
};
const gaDrin = (e, pl) => !pl || !pl.pts || gaFp(e).every((p) => gaIn(p, pl.pts));
const gaKonflikt = (els, e, pl) => !gaDrin(e, pl) || !!(GA_T[e.t].b && els.some((o) => o.id !== e.id && GA_T[o.t].b && gaUeber(e, o)));
const gaBB = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: gaRd(Math.max(...xs) - x), d: gaRd(Math.max(...ys) - y) }; };
const gaPlotMk = (pts) => { const q = pts.map((p) => [gaRd(p[0]), gaRd(p[1])]); return { pts: q, ...gaBB(q) }; };
const gaRect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const gaIsRect = (pts) => pts.length === 4 && Math.abs(pts[0][1] - pts[1][1]) < 1e-6 && Math.abs(pts[1][0] - pts[2][0]) < 1e-6 && Math.abs(pts[2][1] - pts[3][1]) < 1e-6 && Math.abs(pts[3][0] - pts[0][0]) < 1e-6 && pts[0][0] < pts[1][0] && pts[0][1] < pts[2][1];
const gaFlaeche = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const gaUmfang = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
const gaSegX = (a, b, c, d) => {
  const d1 = gaCross(c, d, a), d2 = gaCross(c, d, b), d3 = gaCross(a, b, c), d4 = gaCross(a, b, d);
  if (((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9))) return true;
  return gaOnSeg(a, c, d) || gaOnSeg(b, c, d) || gaOnSeg(c, a, b) || gaOnSeg(d, a, b);
};
/* Kantenpaare, die sich kreuzen, berühren oder auf sich zurückfalten */
const gaKreuz = (pts) => {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      const c = pts[j], d = pts[(j + 1) % n];
      if (j === i + 1 || (i === 0 && j === n - 1)) {
        const [o, e1, e2] = j === i + 1 ? [b, a, d] : [a, b, c];
        if (Math.abs(gaCross(o, e1, e2)) < 1e-9 && (e1[0] - o[0]) * (e2[0] - o[0]) + (e1[1] - o[1]) * (e2[1] - o[1]) > 0) out.push([i, j]);
        continue;
      }
      if (gaSegX(a, b, c, d)) out.push([i, j]);
    }
  }
  return out;
};
/* Prüfung der Form (wie im Backend): null, wenn in Ordnung, sonst { msg, bad: Kantennummern } */
const gaPlotFehler = (pts) => {
  const n = pts.length;
  if (n < GA_ECKEN[0] || n > GA_ECKEN[1]) return { msg: "Das Grundstück braucht " + GA_ECKEN[0] + " bis " + GA_ECKEN[1] + " Ecken.", bad: [] };
  if (pts.some((p) => Math.abs(p[0]) > GA_PPOS || Math.abs(p[1]) > GA_PPOS)) return { msg: "Das Grundstück liegt zu weit außerhalb der Karte (höchstens 200 m vom Nullpunkt).", bad: [] };
  const kurz = pts.map((p, i) => [i, Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1])]).filter(([, l]) => l < GA_KANTE - 1e-9).map(([i]) => i);
  if (kurz.length) return { msg: "Eine Kante ist kürzer als 0,5 m.", bad: kurz };
  const kr = gaKreuz(pts);
  if (kr.length) return { msg: "Die Kanten des Grundstücks kreuzen sich.", bad: [...new Set(kr.flat())] };
  const bb = gaBB(pts), fl = gaFlaeche(pts);
  if (bb.w < GA_PMIN[0] - 1e-9 || bb.d < GA_PMIN[1] - 1e-9 || bb.w > GA_PMAX[0] + 1e-9 || bb.d > GA_PMAX[1] + 1e-9) return { msg: "Das Grundstück muss zwischen 5 × 5 m und 60 × 40 m groß sein.", bad: [] };
  if (fl < GA_FLAECHE[0] - 1e-9 || fl > GA_FLAECHE[1] + 1e-9) return { msg: "Die Fläche muss zwischen 25 und 2.400 m² liegen.", bad: [] };
  return null;
};
const gaInnenwinkel = (pts, i) => {
  const n = pts.length, a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
  let w = Math.atan2(v2[1], v2[0]) - Math.atan2(v1[1], v1[0]);
  w = ((w * 180) / Math.PI + 360) % 360;
  const sA = pts.reduce((s, p, k) => { const q = pts[(k + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  return sA > 0 ? (360 - w) % 360 : w;   // Innenwinkel unabhängig von der Umlaufrichtung
};
const gaFuss = (e, z, col, extra = "") => `<polygon points="${gaPt(gaFp(e).map(([x, y]) => [x, y, z]))}" fill="none" stroke="${col}" stroke-width="2" ${extra}/>`;
/* Ausschnitt (viewBox) um das Grundstück: pad = Rand in Metern */
const gaVB = (pl, pad) => {
  const xs = [], ys = [];
  for (const [x, y] of [[pl.x - pad, pl.y - pad], [pl.x + pl.w + pad, pl.y - pad], [pl.x + pl.w + pad, pl.y + pl.d + pad], [pl.x - pad, pl.y + pl.d + pad]]) { xs.push(gaP(x, y, 0)[0]); ys.push(gaP(x, y, 6.5)[1], gaP(x, y, -2.2)[1]); }
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return [x0, y0, x1 - x0, y1 - y0];
};
const gaVBs = (pl, pad) => gaVB(pl, pad).map((v) => v.toFixed(1)).join(" ");
const gaGroundOf = (X, Y) => { const a = (X - GA_OX) / (GA_C * GA_U), b = (Y - GA_OY) / (0.5 * GA_U); return [(a + b) / 2, (b - a) / 2]; };
/* Sichtbarer Bereich auf dem Boden (Rechteck) zu einem Ausschnitt */
const gaVis = (vb) => { const q = [[vb[0], vb[1]], [vb[0] + vb[2], vb[1]], [vb[0] + vb[2], vb[1] + vb[3]], [vb[0], vb[1] + vb[3]]].map((p) => gaGroundOf(p[0], p[1])); return { x0: Math.min(...q.map((p) => p[0])), x1: Math.max(...q.map((p) => p[0])), y0: Math.min(...q.map((p) => p[1])), y1: Math.max(...q.map((p) => p[1])) }; };
const GA_GRIFF = [["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0], ["e", 1, 0.5], ["se", 1, 1], ["s", 0.5, 1], ["sw", 0, 1], ["w", 0, 0.5]];
const gaPill = (X, Y, t, col = "#e6edf3", sc = 1, attr = "") => {
  const w = (7.4 * t.length + 12) * sc;
  return `<g ${attr}><rect x="${(X - w / 2).toFixed(1)}" y="${(Y - 10 * sc).toFixed(1)}" width="${w.toFixed(1)}" height="${(20 * sc).toFixed(1)}" rx="${(10 * sc).toFixed(1)}" fill="#0b1220" stroke="${col}" stroke-opacity=".7" stroke-width="${sc}"/><text x="${X.toFixed(1)}" y="${(Y + 4.2 * sc).toFixed(1)}" text-anchor="middle" font-size="${(12 * sc).toFixed(1)}" font-weight="700" fill="${col}">${t}</text></g>`;
};
/* Gitterlinien im sichtbaren Bereich (nie mehr als 600 je Richtung) */
const gaGitter = (step, vis, bb) => {
  if (!step) return "";
  const x0 = Math.max(bb.x, vis.x0), x1 = Math.min(bb.x + bb.w, vis.x1), y0 = Math.max(bb.y, vis.y0), y1 = Math.min(bb.y + bb.d, vis.y1);
  if (x1 <= x0 || y1 <= y0 || (x1 - x0) / step > 600 || (y1 - y0) / step > 600) return "";
  let mi = "", ma = "";
  for (let k = Math.ceil(x0 / step - 1e-9); k * step <= x1 + 1e-9; k++) { const x = k * step, l = `<polyline points="${gaPt([[x, y0, 0], [x, y1, 0]])}"/>`; if (Math.abs(x - Math.round(x)) < 1e-6) ma += l; else mi += l; }
  for (let k = Math.ceil(y0 / step - 1e-9); k * step <= y1 + 1e-9; k++) { const y = k * step, l = `<polyline points="${gaPt([[x0, y, 0], [x1, y, 0]])}"/>`; if (Math.abs(y - Math.round(y)) < 1e-6) ma += l; else mi += l; }
  return `<g fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="${(vis.sc || 1).toFixed(2)}">${mi}</g><g fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="${(vis.sc || 1).toFixed(2)}">${ma}</g>`;
};
/* Ganze Szene: Boden (Vieleck), im Bearbeiten-Modus Umgebung, Raster, Griffe; Bausteine von hinten nach vorn.
   o: { vb, grid (Meter, 0 = aus), ecken, pc (gewählte Ecke), guides [{ax, v}], dot [x,y], mess [[x,y]], messZu } */
const gaSzene = (els, sel, edit, plot, pad, o = {}) => {
  const pl = plot || GA_PLOT0, pts = pl.pts || gaRect(pl.x, pl.y, pl.x + pl.w, pl.y + pl.d), n = pts.length, S = 1.9, pm = pad || 8, vb = o.vb || gaVB(pl, pm), sc = o.vb ? vb[2] / 640 : Math.max(1, vb[2] / 640), bb = gaBB(pts);
  const sA = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), fe = edit ? gaPlotFehler(pts) : null;
  let r = "";
  if (edit) {
    const ex = Math.floor((bb.x - pm) / 2) * 2, ey = Math.floor((bb.y - pm) / 2) * 2, fx = Math.ceil((bb.x + bb.w + pm) / 2) * 2, fy = Math.ceil((bb.y + bb.d + pm) / 2) * 2;
    r += gaPoly([[ex, ey, 0], [fx, ey, 0], [fx, fy, 0], [ex, fy, 0]], "#2b3846", 'stroke="#3a4a5c" stroke-width="1"');
    const vis = gaVis(vb); let g = "";
    if ((vis.x1 - vis.x0) / 2 < 120) { for (let x = Math.max(ex, Math.ceil(vis.x0 / 2) * 2); x <= Math.min(fx, vis.x1); x += 2) g += `<polyline points="${gaPt([[x, ey, 0], [x, fy, 0]])}"/>`; for (let y = Math.max(ey, Math.ceil(vis.y0 / 2) * 2); y <= Math.min(fy, vis.y1); y += 2) g += `<polyline points="${gaPt([[ex, y, 0], [fx, y, 0]])}"/>`; }
    r += `<g fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="${sc}">${g}</g>`;
  }
  const walls = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], nx = sA > 0 ? dy : -dy, ny = sA > 0 ? -dx : dx;
    if (nx + ny > 1e-9) walls.push([a[0] + b[0] + a[1] + b[1], a, b, nx > ny]);
  }
  walls.sort((p, q) => p[0] - q[0]);
  for (const [, a, b, xs] of walls) r += gaPoly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -S], [a[0], a[1], -S]], xs ? "#3a2519" : "#5e3f2a");
  const pc = fe ? "#ef4444" : edit && sel === "plot" ? "#2dd4bf" : "#2f6a30";
  r += `<polygon points="${gaPt(pts.map((p) => [p[0], p[1], 0]))}" fill="#5aa84b" stroke="${pc}" stroke-width="${edit && (sel === "plot" || fe) ? 2.5 * sc : 1}" ${edit ? 'data-pm="1" data-handle="1" style="cursor:move"' : ""}/>`;
  if (edit && o.grid !== 0) {
    const vis = gaVis(vb); vis.sc = sc;
    r += `<clipPath id="ga_pc"><polygon points="${gaPt(pts.map((p) => [p[0], p[1], 0]))}"/></clipPath><g clip-path="url(#ga_pc)" pointer-events="none">${gaGitter(o.grid === undefined ? 1 : o.grid, vis, bb)}</g>`;
  }
  if (fe) for (const i of fe.bad) r += `<polyline points="${gaPt([[pts[i][0], pts[i][1], 0.03], [pts[(i + 1) % n][0], pts[(i + 1) % n][1], 0.03]])}" fill="none" stroke="#ef4444" stroke-width="${4 * sc}" stroke-linecap="round" pointer-events="none"/>`;
  if (o.plan && !o.plan.ue) r += gaPlanSvg(o.plan);
  if (o.ps && o.ps.length) r += gaMassPunkte(o.ps, sc);
  const pipes = o.pipes || [], kxs = gaKreuzungen(pipes, els), pg = (lage) => pipes.filter((q) => (q.lage === "oben") === (lage === "oben")).map((q) => gaPipeSvg(q, els, o.psel === q.id, sc, edit, o.st && o.st[q.id], kxs.filter((k) => k.ueber === q.id))).join("");
  r += `<g class="gaug">${pg("unten")}</g>`;
  const sorted = els.slice().sort((a, b) => (a.x + a.w / 2 + a.y + a.d / 2 + (a.h < 0.3 ? -9 : 0)) - (b.x + b.w / 2 + b.y + b.d / 2 + (b.h < 0.3 ? -9 : 0)));
  r += '<g class="gaog">';
  for (const e of sorted) {
    const bad = edit && gaKonflikt(els, e, pl), on = edit && e.id === sel;
    r += `<g data-gid="${e.id}" ${edit ? 'data-handle="1" style="cursor:grab"' : ""}>`;
    if (e.z) r += gaFuss(e, 0.02, GA_ZC[e.z], 'stroke-dasharray="5 4" stroke-opacity=".9"');
    r += gaZeichne(e);
    if (on || bad) r += gaFuss(e, 0.03, bad ? "#ef4444" : "#fff", on ? 'stroke-dasharray="6 3"' : "") + gaFuss(e, e.h, bad ? "#ef4444" : "#2dd4bf");
    if (e.t === "haus") r += gaFenster(e, false);
    r += "</g>";
  }
  r += pg("oben");
  if (o.plan && o.plan.ue) r += gaPlanSvg(o.plan);
  if (edit) for (const k of kxs) if (!k.ueber) { const [X, Y] = gaP(k.x, k.y, 0.35); r += `<g pointer-events="none"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(8 * sc).toFixed(1)}" fill="#0b1220" fill-opacity=".85" stroke="#fb923c" stroke-width="${(2 * sc).toFixed(1)}"/><text x="${X.toFixed(1)}" y="${(Y + 4 * sc).toFixed(1)}" font-size="${(11 * sc).toFixed(1)}" font-weight="800" text-anchor="middle" fill="#fb923c">!</text></g>`; }
  r += "</g>";
  if (o.dunkel > 0) {
    const v = o.vb || [-300, -300, 2000, 2000];
    r += `<rect x="${(v[0] - 20).toFixed(1)}" y="${(v[1] - 20).toFixed(1)}" width="${(v[2] + 40).toFixed(1)}" height="${(v[3] + 40).toFixed(1)}" fill="#060c2a" fill-opacity="${o.dunkel}" style="mix-blend-mode:multiply" pointer-events="none"/><g class="gaug" pointer-events="none">${pg("unten")}</g>` + els.filter((e) => e.t === "haus").map((e) => gaFenster(e, true)).join("");
  }
  if (edit && o.psel) {
    const q = pipes.find((x) => x.id === o.psel);
    if (q) {
      const pts = gaPipePts(q, els), z = q.lage === "oben" ? GA_ZO : GA_ZU;
      for (let i = 0; i + 1 < pts.length && pts.length < GA_MAXPT; i++) { const [X, Y] = gaP((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, z); r += `<g data-pi="${q.id}|${i}" data-handle="1" style="cursor:copy"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5 * sc).toFixed(1)}" fill="#0b1220" stroke="#2dd4bf" stroke-width="${(1.6 * sc).toFixed(1)}"/><path d="M${(X - 2.4 * sc).toFixed(1)} ${Y.toFixed(1)}h${(4.8 * sc).toFixed(1)}M${X.toFixed(1)} ${(Y - 2.4 * sc).toFixed(1)}v${(4.8 * sc).toFixed(1)}" stroke="#2dd4bf" stroke-width="${(1.6 * sc).toFixed(1)}"/></g>`; }
      for (let i = 1; i + 1 < pts.length; i++) { const [X, Y] = gaP(pts[i][0], pts[i][1], z), on = o.pq === i; r += `<circle data-pq="${q.id}|${i}" data-handle="1" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${((on ? 8 : 6.5) * sc).toFixed(1)}" fill="${on ? "#2dd4bf" : "#fff"}" stroke="${on ? "#fff" : "#2dd4bf"}" stroke-width="${(2.2 * sc).toFixed(1)}" style="cursor:pointer"/>`; }
    }
  }
  if (edit && o.tool === "l") {
    const pd = o.pd;
    for (const e of els) for (const po of gaPorts(e)) {
      const own = pd && pd.a && pd.a.el === po.el && pd.a.p === po.id, used = gaPortUsed(pipes, po.el, po.id);
      r += gaRing(po, own ? "start" : used ? "belegt" : pd && !po.arts.includes(pd.art) ? "no" : "frei", sc);
    }
    if (pd) {
      const pts = pd.pts.concat(pd.cur ? [pd.cur] : []), z = pd.lage === "oben" ? GA_ZO : GA_ZU;
      if (pts.length > 1) r += `<polyline points="${gaPt(pts.map((q) => [q[0], q[1], z]))}" fill="none" stroke="#fbbf24" stroke-width="${(3 * sc).toFixed(1)}" stroke-dasharray="${(7 * sc).toFixed(1)} ${(4 * sc).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
      for (const q of pd.pts.slice(1)) { const [X, Y] = gaP(q[0], q[1], z); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(4.5 * sc).toFixed(1)}" fill="#fbbf24" pointer-events="none"/>`; }
      if (pd.cur && pts.length > 1) { const a = pts[pts.length - 2], b = pts[pts.length - 1], [X, Y] = gaP((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + 0.1); r += gaPill(X, Y - 14 * sc, gaFm(Math.hypot(b[0] - a[0], b[1] - a[1])) + " m", "#fbbf24", sc, 'pointer-events="none"'); }
    }
  }
  if (edit && sel === "plot") {
    if (gaIsRect(pts) && !o.ecken) {
      for (const [k, fx, fy] of GA_GRIFF) {
        const [X, Y] = gaP(bb.x + fx * bb.w, bb.y + fy * bb.d, 0.03), rr = (k.length === 2 ? 7 : 6) * sc;
        r += `<rect data-ph="${k}" data-handle="1" x="${(X - rr).toFixed(1)}" y="${(Y - rr).toFixed(1)}" width="${(2 * rr).toFixed(1)}" height="${(2 * rr).toFixed(1)}" rx="${(3 * sc).toFixed(1)}" fill="#fff" stroke="#2dd4bf" stroke-width="${2.2 * sc}" style="cursor:pointer"/>`;
      }
    } else {
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = sA > 0 ? (b[1] - a[1]) / (len || 1) : -(b[1] - a[1]) / (len || 1), ny = sA > 0 ? -(b[0] - a[0]) / (len || 1) : (b[0] - a[0]) / (len || 1);
        const [LX, LY] = gaP(mx + nx * 1.1, my + ny * 1.1, 0.05);
        r += gaPill(LX, LY, gaFm(len) + " m", fe && fe.bad.includes(i) ? "#f87171" : "#e6edf3", sc, `data-pl="${i}" data-handle="1" style="cursor:text"`);
        if (n < GA_ECKEN[1]) { const [X, Y] = gaP(mx, my, 0.05); r += `<g data-pe="${i}" data-handle="1" style="cursor:copy"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5.5 * sc).toFixed(1)}" fill="#0b1220" stroke="#2dd4bf" stroke-width="${1.6 * sc}"/><path d="M${(X - 2.6 * sc).toFixed(1)} ${Y.toFixed(1)}h${(5.2 * sc).toFixed(1)}M${X.toFixed(1)} ${(Y - 2.6 * sc).toFixed(1)}v${(5.2 * sc).toFixed(1)}" stroke="#2dd4bf" stroke-width="${1.5 * sc}"/></g>`; }
      }
      for (let i = 0; i < n; i++) {
        const [X, Y] = gaP(pts[i][0], pts[i][1], 0.05), on = o.pc === i;
        r += `<circle data-pc="${i}" data-handle="1" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${((on ? 8.5 : 7) * sc).toFixed(1)}" fill="${on ? "#2dd4bf" : "#fff"}" stroke="${on ? "#fff" : "#2dd4bf"}" stroke-width="${2.2 * sc}" style="cursor:pointer"/>`;
      }
    }
  }
  for (const g of o.guides || []) {
    const a = g.ax === "x" ? [[g.v, bb.y - 1.5, 0.04], [g.v, bb.y + bb.d + 1.5, 0.04]] : [[bb.x - 1.5, g.v, 0.04], [bb.x + bb.w + 1.5, g.v, 0.04]];
    r += `<polyline points="${gaPt(a)}" fill="none" stroke="#fbbf24" stroke-width="${1.6 * sc}" stroke-dasharray="${6 * sc} ${4 * sc}" pointer-events="none"/>`;
  }
  if (o.dot) { const [X, Y] = gaP(o.dot[0], o.dot[1], 0.06); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(6 * sc).toFixed(1)}" fill="#fbbf24" fill-opacity=".3" stroke="#fbbf24" stroke-width="${2 * sc}" pointer-events="none"/>`; }
  const ms = o.mess || [];
  if (ms.length) {
    const L = o.messZu && ms.length > 2 ? [...ms, ms[0]] : ms;
    r += `<polyline points="${gaPt(L.map((p) => [p[0], p[1], 0.06]))}" fill="${o.messZu && ms.length > 2 ? "#38bdf8" : "none"}" fill-opacity=".18" stroke="#38bdf8" stroke-width="${2.6 * sc}" stroke-linejoin="round" pointer-events="none"/>`;
    for (let i = 1; i < L.length; i++) { const [X, Y] = gaP((L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2, 0.1); r += gaPill(X, Y - 14 * sc, gaFm(Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])) + " m", "#38bdf8", sc, 'pointer-events="none"'); }
    for (const p of ms) { const [X, Y] = gaP(p[0], p[1], 0.07); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5 * sc).toFixed(1)}" fill="#38bdf8" fill-opacity=".3" stroke="#38bdf8" stroke-width="${2 * sc}" pointer-events="none"/>`; }
  }
  return r;
};
const gaFrei = (els, t, pl) => {
  const s = GA_T[t], [w, d] = s.std, p = pl || GA_PLOT0;
  for (let y = p.y; y + d <= p.y + p.d + 1e-6; y += 0.5) for (let x = p.x; x + w <= p.x + p.w + 1e-6; x += 0.5) { const c = { x, y, w, d, t, id: "", a: 0 }; if (!gaKonflikt(els, c, p)) return [gaRd(x), gaRd(y)]; }
  return [p.x, p.y];
};
/* ---- Leitungen (Build 6): Anschlüsse, Glas-Optik, Zeichnung. Die Leitungen schalten nichts. ---- */
const GA_ARTEN = { regen: ["Regenwasser", "#38bdf8"], druck: ["Druck", "#2dd4bf"], tropf: ["Tropf", "#a78bfa"], ueberlauf: ["Überlauf", "#fb923c"] };
const GA_DN = [16, 20, 25, 32], GA_MAXPIPE = 200, GA_MAXPT = 40, GA_MINLEN = 0.3, GA_ZU = -0.22, GA_ZO = 0.3, GA_RUND = { zisterne: 1, ventil: 1, regner: 1 };
/* Spiegel von ANSCHLUESSE in garten_logic.py: [Kennung, Name, Kante (E = x+w, S = y+d, N = y, W = x), Anteil entlang der Kante, erlaubte Arten (erste = Voreinstellung)] */
const GA_PORTS = {
  haus: [["regenrohr", "Regenrohr", "E", 0.7, ["regen"]]],
  zisterne: [["zulauf", "Zulauf", "W", 0.5, ["regen"]], ["entnahme", "Entnahme", "E", 0.5, ["druck", "regen"]], ["ueberlauf", "Überlauf", "S", 0.5, ["ueberlauf"]]],
  pumpe: [["saug", "Saugseite", "W", 0.5, ["regen", "druck"]], ["druck", "Druckseite", "E", 0.5, ["druck"]]],
  ventil: [["ein", "Eingang", "W", 0.5, ["druck", "tropf"]], ["aus", "Ausgang", "E", 0.5, ["druck", "tropf"]]],
  verteiler: [["ein", "Eingang", "W", 0.5, ["druck", "tropf"]], ["aus1", "Ausgang 1", "S", 0.125, ["tropf"]], ["aus2", "Ausgang 2", "S", 0.375, ["tropf"]], ["aus3", "Ausgang 3", "S", 0.625, ["tropf"]], ["aus4", "Ausgang 4", "S", 0.875, ["tropf"]]],
  regner: [["ein", "Eingang", "S", 0.5, ["tropf"]]],
  tropfbeet: [["ein", "Eingang", "W", 0.5, ["tropf"]], ["ende", "Ende", "E", 0.5, ["tropf"]]],
};
/* Anschlüsse eines Bausteins in Weltkoordinaten (mit Drehung); dx, dy zeigt vom Baustein weg */
const gaPorts = (e) => (GA_PORTS[e.t] || []).map(([id, name, kante, f, arts]) => {
  const cx = e.x + e.w / 2, cy = e.y + e.d / 2, r = Math.min(e.w, e.d) / 2, dx = kante === "E" ? 1 : kante === "W" ? -1 : 0, dy = kante === "S" ? 1 : kante === "N" ? -1 : 0;
  let lx, ly;
  if (GA_RUND[e.t]) { lx = cx + dx * r; ly = cy + dy * r; } else if (dx) { lx = dx > 0 ? e.x + e.w : e.x; ly = e.y + e.d * f; } else { lx = e.x + e.w * f; ly = dy > 0 ? e.y + e.d : e.y; }
  const a = ((e.a || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), px = lx - cx, py = ly - cy;
  return { id, name, arts, el: e.id, x: gaRd(cx + px * c - py * s), y: gaRd(cy + px * s + py * c), dx: dx * c - dy * s, dy: dx * s + dy * c };
});
const gaPortOf = (els, el, pid) => { const e = els.find((o) => o.id === el); return e ? gaPorts(e).find((p) => p.id === pid) || null : null; };
const gaPortUsed = (pipes, el, pid, skip) => pipes.some((q) => q.id !== skip && [q.a, q.b].some((x) => x && x.el === el && x.p === pid));
/* Linienzug einer Leitung: die Enden folgen immer ihren Anschlüssen */
const gaPipePts = (p, els) => {
  const pts = p.pts.map((q) => [q[0], q[1]]), pa = p.a && gaPortOf(els, p.a.el, p.a.p), pb = p.b && gaPortOf(els, p.b.el, p.b.p);
  if (pa) pts[0] = [pa.x, pa.y]; if (pb) pts[pts.length - 1] = [pb.x, pb.y];
  return pts;
};
const gaPipeLen = (pts) => pts.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
/* Prüfung einer Leitung: Liste der Hinweise (leer = in Ordnung). Offene Enden sind erlaubt, werden aber orange gezeigt. */
const gaPipeFehler = (p, els) => {
  const f = [];
  if (!p.a || !gaPortOf(els, p.a.el, p.a.p)) f.push("Anfang offen");
  if (!p.b || !gaPortOf(els, p.b.el, p.b.p)) f.push("Ende offen");
  if (gaPipeLen(gaPipePts(p, els)) < GA_MINLEN - 1e-9) f.push("zu kurz");
  return f;
};
/* Stückliste: Anzahl und Länge je Art */
const gaStueck = (pipes, els) => {
  const o = {};
  for (const p of pipes) { const k = (o[p.art] = o[p.art] || { n: 0, l: 0, off: 0 }); k.n++; k.l += gaPipeLen(gaPipePts(p, els)); if (gaPipeFehler(p, els).length) k.off++; }
  return o;
};
/* Glasleitung: Glasmantel mit Glanzlicht, Wasserfüllung in der Farbe der Art. pts: [[x, y, z], …] */
const gaGlas = (pts3, art, dn, under, o = {}) => {
  const zs = o.st || "";
  const k = GA_U / 46, w = ({ 16: 0.72, 20: 0.86, 25: 1, 32: 1.2 }[dn] || 1) * 7.2, P = pts3.map((q) => gaP(q[0], q[1], q[2])), col = (GA_ARTEN[art] || GA_ARTEN.druck)[1];
  const dd = (Q) => "M" + Q.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" L");
  const L = (Q, c, op, sw, ex = "") => `<path d="${dd(Q)}" fill="none" stroke="${c}" stroke-opacity="${op}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
  let r = "";
  if (under) r += L(P, "#000", 0.3, w + 9 * k) + L(P, "#c9a46b", 0.22, w + 5 * k, `stroke-dasharray="${(3 * k).toFixed(1)} ${(5 * k).toFixed(1)}"`);
  else r += L(P.map((q) => [q[0] + 2.5 * k, q[1] + 4 * k]), "#000", 0.28, w + k);
  if (o.sel) r += L(P, "#2dd4bf", 0.55, w + 9 * k);
  const fc = zs === "leak" ? "#fb923c" : zs === "frost" ? "#e8f6ff" : col;
  if (zs === "leak") r += L(P, "#fb923c", 0.38, w + 8 * k);
  r += L(P, zs === "frost" ? "#ffffff" : "#e3f6ff", 0.9, w + 3.2 * k) + L(P, "#243447", 0.92, w + 1.4 * k) + L(P.map((q) => [q[0], q[1] + w * (zs === "idle" ? 0.3 : 0.22)]), fc, zs === "idle" ? 0.4 : zs === "frost" ? 0.95 : 0.8, w * (zs === "idle" ? 0.34 : 0.62));
  r += L(P.map((q) => [q[0] - w * 0.18, q[1] - w * 0.22]), "#fff", 0.6, Math.max(1, w * 0.13));
  if (zs === "flow") { const per = 8.6 * k; r += `<path d="${dd(P)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="${Math.max(1.4, w * 0.2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(0.1).toFixed(1)} ${per.toFixed(1)}"><animate attributeName="stroke-dashoffset" from="0" to="${o.rev ? "" : "-"}${per.toFixed(1)}" dur="1.1s" repeatCount="indefinite"/></path>`; }
  if (zs === "frost") r += L(P, "#fff", 0.9, Math.max(1, w * 0.12), `stroke-dasharray="${(1.5 * k).toFixed(1)} ${(3 * k).toFixed(1)}"`);
  return r;
};
/* Eine Leitung als Ganzes (Enden steigen am Anschluss aus der Erde bzw. aus der Wand) */
const gaPipeSvg = (p, els, sel, sc, edit, fl, kx) => {
  const pts = gaPipePts(p, els), z = p.lage === "oben" ? GA_ZO : GA_ZU, p3 = [];
  const a = p.a && gaPortOf(els, p.a.el, p.a.p), b = p.b && gaPortOf(els, p.b.el, p.b.p);
  if (a) p3.push([pts[0][0], pts[0][1], 0.02]);
  for (const q of pts) p3.push([q[0], q[1], z]);
  if (b) p3.push([pts[pts.length - 1][0], pts[pts.length - 1][1], 0.02]);
  const pb = kx && kx.length ? gaBruecke(p3, kx, p.lage === "oben") : p3;
  let r = `<g data-pg="${p.id}">` + gaGlas(pb, p.art, p.dn, p.lage !== "oben", { sel, st: fl && fl.s, rev: fl && fl.rev });
  if (fl && (fl.s === "leak" || fl.s === "frost")) {
    let tot = gaPipeLen(pts), h = tot / 2, mx = pts[0][0], my = pts[0][1];
    for (let i = 1; i < pts.length; i++) { const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (h <= sl) { const t = sl ? h / sl : 0; mx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t; my = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t; break; } h -= sl; }
    if (fl.s === "leak") { const [X, Y] = gaP(mx, my, 0.02); r += gaEll(mx, my, 0.03, 0.55, "#38bdf8", 'fill-opacity=".6" stroke="#7dd3fc" stroke-opacity=".9" stroke-width="1"') + `<circle cx="${X.toFixed(1)}" cy="${(Y - 8 * sc).toFixed(1)}" r="${(2.4 * sc).toFixed(1)}" fill="#e0f5ff"/><circle cx="${(X + 4 * sc).toFixed(1)}" cy="${(Y - 15 * sc).toFixed(1)}" r="${(1.8 * sc).toFixed(1)}" fill="#e0f5ff"/>`; }
    else { const [X, Y] = gaP(mx, my, p.lage === "oben" ? GA_ZO + 0.3 : 0.3); r += `<text x="${X.toFixed(1)}" y="${Y.toFixed(1)}" font-size="${(15 * sc).toFixed(1)}" text-anchor="middle" fill="#bfe6fb" pointer-events="none">❄</text>`; }
  }
  if (edit) r += `<polyline points="${gaPt(pb)}" fill="none" stroke="transparent" stroke-width="${(14 * sc).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" data-pipe="${p.id}" data-handle="1" style="cursor:pointer"/>`;
  for (const [i, q] of [[0, a], [pts.length - 1, b]]) if (!q) { const [X, Y] = gaP(pts[i][0], pts[i][1], z); r += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(5 * sc).toFixed(1)}" fill="#0b1220" stroke="#fb923c" stroke-width="${(2.2 * sc).toFixed(1)}" pointer-events="none"/>`; }
  return r + "</g>";
};
/* Anschluss-Ring: Zustand frei, belegt, passt nicht, Start; Anschlüsse auf der abgewandten Seite sind gestrichelt */
const gaRing = (po, st, sc) => {
  const col = { frei: "#2dd4bf", belegt: "#64748b", no: "#475569", start: "#fbbf24" }[st] || "#2dd4bf", hid = po.dx + po.dy <= 0.01, [X, Y] = gaP(po.x, po.y, 0.04);
  return `<g data-port="${po.el}|${po.id}" data-handle="1" style="cursor:${st === "frei" || st === "start" ? "pointer" : "not-allowed"}"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(11 * sc).toFixed(1)}" fill="transparent"/>` +
    gaEll(po.x, po.y, 0.04, 0.2, "#0b1220", `fill-opacity=".85" stroke="${col}" stroke-width="${(2 * sc).toFixed(1)}" ${hid ? `stroke-dasharray="${(3 * sc).toFixed(1)} ${(2 * sc).toFixed(1)}"` : ""}`) +
    `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${((st === "belegt" ? 3.4 : 2.4) * sc).toFixed(1)}" fill="${col}"/></g>`;
};

/* Fenster des Hauses auf den sichtbaren Wänden; nachts leuchten sie */
const gaFenster = (e, lit) => {
  const cx = e.x + e.w / 2, cy = e.y + e.d / 2, a = ((e.a || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const R = (x, y) => { const px = x - cx, py = y - cy; return [cx + px * c - py * s, cy + px * s + py * c]; };
  let r = "";
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    if (dx * c - dy * s + dx * s + dy * c <= 0.05) continue;
    const L = dx ? e.d : e.w, n = L > 2.4 ? 2 : 1, ww = Math.min(0.7, L * 0.18), z0 = 0.8 * Math.min(1, e.h / 2.4), z1 = z0 + Math.min(0.7, e.h * 0.26), fx = dx ? (dx > 0 ? e.x + e.w : e.x) : 0, fy = dy ? (dy > 0 ? e.y + e.d : e.y) : 0;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : 0.3 + i * 0.4, t0 = f * L - ww / 2, t1 = f * L + ww / 2;
      const A = dx ? R(fx, e.y + t0) : R(e.x + t0, fy), B = dx ? R(fx, e.y + t1) : R(e.x + t1, fy);
      r += `<polygon points="${gaPt([[A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1], [A[0], A[1], z1]])}" fill="${lit ? "#fde68a" : "#9db0c4"}" fill-opacity="${lit ? 1 : 0.5}" stroke="#3a2f1a" stroke-opacity=".7" stroke-width=".6" pointer-events="none"/>`;
    }
  }
  return r;
};
/* Wasserfluss durch das Leitungsnetz (nur Zeichnung). sim: pumpe, ventil (offen), regen, fuell (%), temp (°C), leak (Leitungs-Id oder null) */
const GA_SIM0 = { pumpe: true, ventil: true, regen: false, fuell: 72, temp: 12, leak: null };
const gaFluss = (els, pipes, sim) => {
  const st = {}, warn = [], byEl = (id) => els.find((x) => x.id === id), frost = (p) => sim.temp <= (p.lage === "oben" ? 2 : -10);
  for (const p of pipes) st[p.id] = { s: "idle", rev: false };
  const seen = new Set(), queue = [], pipeAt = (el, pt) => pipes.find((p) => [p.a, p.b].some((x) => x && x.el === el && x.p === pt));
  const feed = (el, pt) => { const k = el + "|" + pt; if (!seen.has(k)) { seen.add(k); queue.push([el, pt]); } };
  const outs = (e, pt) => e.t === "pumpe" ? (pt === "saug" && sim.pumpe && sim.fuell >= 15 ? ["druck"] : []) : e.t === "ventil" ? (sim.ventil ? [pt === "ein" ? "aus" : "ein"] : []) : e.t === "verteiler" ? (pt === "ein" ? ["aus1", "aus2", "aus3", "aus4"] : []) : e.t === "tropfbeet" ? (pt === "ein" ? ["ende"] : []) : [];
  for (const e of els) { if (e.t === "zisterne" && sim.fuell > 0) { feed(e.id, "entnahme"); if (sim.fuell >= 95) feed(e.id, "ueberlauf"); } if (e.t === "haus" && sim.regen) feed(e.id, "regenrohr"); }
  while (queue.length) {
    const [el, pt] = queue.shift(), p = pipeAt(el, pt); if (!p || frost(p) || st[p.id].s === "flow") continue;
    const at = p.a && p.a.el === el && p.a.p === pt; st[p.id] = { s: "flow", rev: !at };
    const far = at ? p.b : p.a, e2 = far && byEl(far.el); if (!e2) continue;
    seen.add(far.el + "|" + far.p);
    for (const o of outs(e2, far.p)) feed(far.el, o);
  }
  const nm = (x) => { const e = x && byEl(x.el); return e ? GA_T[e.t].n : "offen"; };
  pipes.forEach((p, i) => {
    const w = "Leitung " + (i + 1) + " (" + nm(p.a) + " → " + nm(p.b) + ")";
    if (sim.leak === p.id) { st[p.id] = { s: "leak", rev: st[p.id].rev }; warn.push({ k: "leck", id: p.id, t: "Leck markiert: " + w }); }
    if (frost(p)) { st[p.id] = { s: "frost", rev: false }; warn.push({ k: "frost", id: p.id, t: "Frostgefahr: " + w + (p.lage === "oben" ? ", oberirdisch" : ", unterirdisch") }); }
  });
  return { st, warn };
};
/* Wie dunkel die Szene ist (0 bis 0,55): von Hand oder nach dem Sonnenstand aus Home Assistant, sonst nach der Uhr */
const gaDunkel = (modus, sun, now) => {
  if (modus === "tag") return 0; if (modus === "abend") return 0.28; if (modus === "nacht") return 0.55;
  if (sun && sun.attributes && isFinite(+sun.attributes.elevation)) { const h = +sun.attributes.elevation; return h >= 4 ? 0 : h >= -4 ? 0.28 : 0.55; }
  const h = now.getHours() + now.getMinutes() / 60; return h >= 7.5 && h < 18 ? 0 : (h >= 6 && h < 7.5) || (h >= 18 && h < 20.5) ? 0.28 : 0.55;
};

/* Build 8: Kreuzungen von Leitungen und Planbild */
const GA_KREUZ = [["auto", "Automatisch"], ["bruecke", "Brücke"], ["tief", "Tiefer"], ["aus", "Aus"]];
const GA_PLAN_MAX = 400000;
const gaSchnitt = (a, b, c, d) => {
  const rx = b[0] - a[0], ry = b[1] - a[1], qx = d[0] - c[0], qy = d[1] - c[1], det = rx * qy - ry * qx;
  if (Math.abs(det) < 1e-9) return null;
  const t = ((c[0] - a[0]) * qy - (c[1] - a[1]) * qx) / det, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / det;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [a[0] + t * rx, a[1] + t * ry];
};
/* Alle Kreuzungen von Leitungen gleicher Lage (wie in garten_logic.py): ueber = Leitung, die drüber oder drunter geht, null = ungelöst */
const gaKreuzungen = (pipes, els) => {
  const out = [], P = pipes.map((q) => gaPipePts(q, els));
  for (let i = 0; i < pipes.length; i++) for (let j = i + 1; j < pipes.length; j++) {
    const p = pipes[i], q = pipes[j];
    if ((p.lage === "oben") !== (q.lage === "oben")) continue;
    const A = P[i], B = P[j], ends = [A[0], A[A.length - 1], B[0], B[B.length - 1]];
    for (let s = 0; s < A.length - 1; s++) for (let t = 0; t < B.length - 1; t++) {
      const x = gaSchnitt(A[s], A[s + 1], B[t], B[t + 1]);
      if (!x || ends.some((e) => Math.hypot(e[0] - x[0], e[1] - x[1]) < 0.05)) continue;
      let wer = null, mod = p.lage === "oben" ? "bruecke" : "tief";
      for (const z of [q, p]) { const kr = z.kr || "auto"; if (kr !== "aus") { wer = z.id; if (kr === "bruecke" || kr === "tief") mod = kr; break; } }
      out.push({ x: Math.round(x[0] * 100) / 100, y: Math.round(x[1] * 100) / 100, a: p.id, b: q.id, ueber: wer, mod });
    }
  }
  return out;
};
/* Brücke: die Leitung hebt sich (oder senkt sich) in einem Bogen über die Kreuzung */
const gaBruecke = (p3, ks, oben) => {
  let q = p3.slice();
  for (const k of ks) {
    const out = [];
    for (let i = 0; i < q.length; i++) {
      out.push(q[i]); if (i === q.length - 1) break;
      const a = q[i], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      const t = ((k.x - a[0]) * dx + (k.y - a[1]) * dy) / (L * L), cx = a[0] + dx * t, cy = a[1] + dy * t;
      if (t <= 0.001 || t >= 0.999 || Math.hypot(k.x - cx, k.y - cy) > 0.06) continue;
      const w = Math.min(0.55, t * L * 0.9, (1 - t) * L * 0.9), z0 = a[2] + (b[2] - a[2]) * t, dz = k.mod === "tief" ? -0.4 : oben ? 0.5 : 0.3;
      const at = (u, zz) => [a[0] + (dx / L) * (t * L + u), a[1] + (dy / L) * (t * L + u), zz];
      out.push(at(-w, z0), at(-w * 0.45, z0 + dz), at(0, z0 + dz), at(w * 0.45, z0 + dz), at(w, z0));
    }
    q = out;
  }
  return q;
};
/* Planbild flach auf dem Boden (Bild 0..1 wird auf die Bodenebene abgebildet) */
const gaPlanSvg = (pl) => {
  if (!pl || !pl.img) return "";
  const a = ((pl.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), w = pl.w, h = pl.w * (pl.r || 0.75);
  const W = (u, v) => { const px = (u - 0.5) * w, py = (v - 0.5) * h; return gaP(pl.x + px * c - py * s, pl.y + px * s + py * c, 0.012); };
  const o = W(0, 0), ux = W(1, 0), uy = W(0, 1);
  const m = [ux[0] - o[0], ux[1] - o[1], uy[0] - o[0], uy[1] - o[1], o[0], o[1]].map((v) => v.toFixed(3)).join(" ");
  return `<image href="${pl.img}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" opacity="${pl.op}" transform="matrix(${m})" pointer-events="none"/>`;
};
/* Maßstab: zwei Punkte und die echte Länge ergeben die neue Breite; Punkt A bleibt stehen */
const gaPlanMass = (pl, a, b, real) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!(d > 0.01) || !(real >= 0.1 && real <= 500)) return null;
  const f = real / d, w = pl.w * f;
  if (w < 1 || w > 200) return null;
  return { ...pl, w: Math.round(w * 100) / 100, x: Math.round((a[0] + (pl.x - a[0]) * f) * 100) / 100, y: Math.round((a[1] + (pl.y - a[1]) * f) * 100) / 100 };
};
const gaMassPunkte = (ps, sc) => {
  let r = "";
  if (ps.length === 2) { const [X1, Y1] = gaP(ps[0][0], ps[0][1], 0.05), [X2, Y2] = gaP(ps[1][0], ps[1][1], 0.05); r += `<line x1="${X1.toFixed(1)}" y1="${Y1.toFixed(1)}" x2="${X2.toFixed(1)}" y2="${Y2.toFixed(1)}" stroke="#fbbf24" stroke-width="${(2.4 * sc).toFixed(1)}" stroke-dasharray="${(6 * sc).toFixed(1)} ${(4 * sc).toFixed(1)}" pointer-events="none"/>`; }
  ps.forEach((q, i) => { const [X, Y] = gaP(q[0], q[1], 0.05); r += `<g pointer-events="none"><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(7 * sc).toFixed(1)}" fill="#0b1220" stroke="#fbbf24" stroke-width="${(2.2 * sc).toFixed(1)}"/><text x="${X.toFixed(1)}" y="${(Y + 3.6 * sc).toFixed(1)}" font-size="${(10 * sc).toFixed(1)}" font-weight="800" text-anchor="middle" fill="#fbbf24">${i ? "B" : "A"}</text></g>`; });
  return r;
};
