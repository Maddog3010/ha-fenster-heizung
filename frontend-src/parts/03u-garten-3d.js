/* Modul 10 (Garten & Bewässerung) · Build 2: isometrische Zeichnung des Gartens aus Bausteinen (Bauen in 3D). Reine Zeichenfunktionen, schaltet nichts. */
const GA_PLOT0 = { x: 0, y: 0, w: 12, d: 8.2 }, GA_PMIN = [5, 5], GA_PMAX = [60, 40], GA_PPOS = 200, GA_U = 30, GA_OX = 230, GA_OY = 100, GA_C = 0.8660254, GA_ZC = { 1: "#a78bfa", 2: "#2dd4bf", 3: "#38bdf8", 4: "#f472b6" };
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
].map((a, i) => ({ id: "b" + (i + 1), t: a[0], x: a[1], y: a[2], w: a[3], d: a[4], h: a[5], rot: 0, z: a[6] }));

const gaP = (x, y, z = 0) => [GA_OX + (x - y) * GA_C * GA_U, GA_OY + (x + y) * 0.5 * GA_U - z * GA_U];
const gaPt = (pts) => pts.map((p) => { const q = gaP(...p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ");
const gaPoly = (pts, fill, extra = "") => `<polygon points="${gaPt(pts)}" fill="${fill}" ${extra}/>`;
/* Quader: Deckfläche und die beiden sichtbaren Seiten (an y1 und an x1) */
const gaBox = (x0, y0, x1, y1, z0, z1, c, st = "#0f1824", op = 1) =>
  gaPoly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], c.r, `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`) +
  gaPoly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], c.l, `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`) +
  gaPoly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c.t, `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`);
const gaEll = (cx, cy, z, r, fill, extra = "") => { const [X, Y] = gaP(cx, cy, z); return `<ellipse cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" rx="${(1.2247 * GA_U * r).toFixed(1)}" ry="${(0.7071 * GA_U * r).toFixed(1)}" fill="${fill}" ${extra}/>`; };
const gaCyl = (cx, cy, r, z0, z1, fill, top, extra = "") => {
  const [X, Yb] = gaP(cx, cy, z0), Yt = gaP(cx, cy, z1)[1], rx = 1.2247 * GA_U * r;
  return gaEll(cx, cy, z0, r, fill, extra) + `<rect x="${(X - rx).toFixed(1)}" y="${Yt.toFixed(1)}" width="${(2 * rx).toFixed(1)}" height="${(Yb - Yt).toFixed(1)}" fill="${fill}" ${extra}/>` + gaEll(cx, cy, z1, r, top || fill, extra);
};
const gaShade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
const gaCol = (t) => ({ t, l: gaShade(t, 0.82), r: gaShade(t, 0.64) });
const gaGable = (x0, y0, x1, y1, zw, zr, cw, cr, op = 1, st = "#0f1824") => {
  const ym = (y0 + y1) / 2;
  return gaPoly([[x1, y0, zw], [x1, y1, zw], [x1, ym, zr]], cw.r, `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`) +
    gaPoly([[x0, y0, zw], [x1, y0, zw], [x1, ym, zr], [x0, ym, zr]], cr.l, `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`) +
    gaPoly([[x0, y1, zw], [x1, y1, zw], [x1, ym, zr], [x0, ym, zr]], cr.t, `stroke="${st}" stroke-width=".7" stroke-opacity=".6" fill-opacity="${op}"`);
};
const gaPlants = (e, z0, n) => {
  let o = ""; const lang = e.w >= e.d, L = lang ? e.w : e.d, k = Math.max(1, Math.round(L / 0.55));
  for (let i = 0; i < k; i++) {
    const f = (i + 0.5) / k, x = lang ? e.x + f * e.w : e.x + e.w / 2, y = lang ? e.y + e.d / 2 : e.y + f * e.d, [X, Y] = gaP(x, y, z0);
    o += `<circle cx="${X.toFixed(1)}" cy="${(Y - 7).toFixed(1)}" r="8" fill="${n % 2 ? "#3f9a4a" : "#4caf50"}"/><circle cx="${(X + 2).toFixed(1)}" cy="${(Y - 10).toFixed(1)}" r="2.2" fill="#e5484d"/>`;
  }
  return o;
};
const gaZeichne = (e) => {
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
const gaUeber = (a, b) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.d - 1e-6 && b.y < a.y + a.d - 1e-6;
const gaDrin = (e, pl) => !pl || (e.x >= pl.x - 1e-6 && e.y >= pl.y - 1e-6 && e.x + e.w <= pl.x + pl.w + 1e-6 && e.y + e.d <= pl.y + pl.d + 1e-6);
const gaKonflikt = (els, e, pl) => !gaDrin(e, pl) || !!(GA_T[e.t].b && els.some((o) => o.id !== e.id && GA_T[o.t].b && gaUeber(e, o)));
const gaFuss = (e, z, col, extra = "") => `<polygon points="${gaPt([[e.x, e.y, z], [e.x + e.w, e.y, z], [e.x + e.w, e.y + e.d, z], [e.x, e.y + e.d, z]])}" fill="none" stroke="${col}" stroke-width="2" ${extra}/>`;
/* Ausschnitt (viewBox) um das Grundstück: pad = Rand in Metern */
const gaVB = (pl, pad) => {
  const xs = [], ys = [];
  for (const [x, y] of [[pl.x - pad, pl.y - pad], [pl.x + pl.w + pad, pl.y - pad], [pl.x + pl.w + pad, pl.y + pl.d + pad], [pl.x - pad, pl.y + pl.d + pad]]) { xs.push(gaP(x, y, 0)[0]); ys.push(gaP(x, y, 6.5)[1], gaP(x, y, -2.2)[1]); }
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return [x0, y0, x1 - x0, y1 - y0];
};
const gaVBs = (pl, pad) => gaVB(pl, pad).map((v) => v.toFixed(1)).join(" ");
const GA_GRIFF = [["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0], ["e", 1, 0.5], ["se", 1, 1], ["s", 0.5, 1], ["sw", 0, 1], ["w", 0, 0.5]];
/* Ganze Szene: Boden des Grundstücks, im Bearbeiten-Modus Umgebung und Raster, Bausteine von hinten nach vorn */
const gaSzene = (els, sel, edit, plot, pad) => {
  const pl = plot || GA_PLOT0, S = 1.9, X0 = pl.x, Y0 = pl.y, X1 = pl.x + pl.w, Y1 = pl.y + pl.d, pm = pad || 8, sc = Math.max(1, gaVB(pl, pm)[2] / 640);
  let o = "";
  if (edit) {
    const ex = Math.floor((pl.x - pm) / 2) * 2, ey = Math.floor((pl.y - pm) / 2) * 2, fx = Math.ceil((pl.x + pl.w + pm) / 2) * 2, fy = Math.ceil((pl.y + pl.d + pm) / 2) * 2;
    o += gaPoly([[ex, ey, 0], [fx, ey, 0], [fx, fy, 0], [ex, fy, 0]], "#2b3846", 'stroke="#3a4a5c" stroke-width="1"');
    let g = ""; for (let x = ex + 2; x < fx; x += 2) g += `<polyline points="${gaPt([[x, ey, 0], [x, fy, 0]])}"/>`; for (let y = ey + 2; y < fy; y += 2) g += `<polyline points="${gaPt([[ex, y, 0], [fx, y, 0]])}"/>`;
    o += `<g fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="${sc}">${g}</g>`;
  }
  o += gaPoly([[X1, Y0, 0], [X1, Y1, 0], [X1, Y1, -S], [X1, Y0, -S]], "#3a2519") + gaPoly([[X0, Y1, 0], [X1, Y1, 0], [X1, Y1, -S], [X0, Y1, -S]], "#5e3f2a");
  o += `<polygon points="${gaPt([[X0, Y0, 0], [X1, Y0, 0], [X1, Y1, 0], [X0, Y1, 0]])}" fill="#5aa84b" stroke="${edit && sel === "plot" ? "#2dd4bf" : "#2f6a30"}" stroke-width="${edit && sel === "plot" ? 2.5 * sc : 1}" ${edit ? 'data-pm="1" data-handle="1" style="cursor:move"' : ""}/>`;
  if (edit) {
    let g = ""; for (let x = Math.ceil(X0) ; x < X1; x++) g += `<polyline points="${gaPt([[x, Y0, 0], [x, Y1, 0]])}"/>`; for (let y = Math.ceil(Y0); y < Y1; y++) g += `<polyline points="${gaPt([[X0, y, 0], [X1, y, 0]])}"/>`;
    o += `<g fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="${sc}" pointer-events="none">${g}</g>`;
  }
  const sorted = els.slice().sort((a, b) => (a.x + a.w / 2 + a.y + a.d / 2 + (a.h < 0.3 ? -9 : 0)) - (b.x + b.w / 2 + b.y + b.d / 2 + (b.h < 0.3 ? -9 : 0)));
  for (const e of sorted) {
    const bad = edit && gaKonflikt(els, e, pl), on = edit && e.id === sel;
    o += `<g data-gid="${e.id}" ${edit ? 'data-handle="1" style="cursor:grab"' : ""}>`;
    if (e.z) o += gaFuss(e, 0.02, GA_ZC[e.z], 'stroke-dasharray="5 4" stroke-opacity=".9"');
    o += gaZeichne(e);
    if (on || bad) o += gaFuss(e, 0.03, bad ? "#ef4444" : "#fff", on ? 'stroke-dasharray="6 3"' : "") + gaFuss(e, e.h, bad ? "#ef4444" : "#2dd4bf");
    o += "</g>";
  }
  if (edit && sel === "plot") {
    for (const [k, fx, fy] of GA_GRIFF) {
      const [X, Y] = gaP(X0 + fx * pl.w, Y0 + fy * pl.d, 0.03), r = (k.length === 2 ? 7 : 6) * sc;
      o += `<rect data-ph="${k}" data-handle="1" x="${(X - r).toFixed(1)}" y="${(Y - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" rx="${(3 * sc).toFixed(1)}" fill="#fff" stroke="#2dd4bf" stroke-width="${2.2 * sc}" style="cursor:pointer"/>`;
    }
  }
  return o;
};
const gaFrei = (els, t, pl) => {
  const s = GA_T[t], [w, d] = s.std, p = pl || GA_PLOT0;
  for (let y = p.y; y + d <= p.y + p.d + 1e-6; y += 0.5) for (let x = p.x; x + w <= p.x + p.w + 1e-6; x += 0.5) { const c = { x, y, w, d, t, id: "" }; if (!gaKonflikt(els, c, p)) return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]; }
  return [p.x, p.y];
};
