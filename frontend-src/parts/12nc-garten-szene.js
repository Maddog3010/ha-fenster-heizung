  /* ================= Modul 10 · Szene (Build 23): der Garten als gezeichnete Schrägansicht, wie im Konzept ================= */
  _gaIShade(hex, f) {
    const n = parseInt(String(hex).slice(1), 16) || 0;
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f <= 1 ? v * f : v + (255 - v) * (f - 1)))));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  _gaIKurz(sec) { const n = Math.max(0, Math.round(sec || 0)); return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); }
  /* Ring einer Zone: Spur plus Bogen, bei laufender Zone im Verhältnis der Restzeit */
  _gaIRing(cx, cy, r, col, st, sw) {
    const circ = Math.round(2 * Math.PI * r * 10) / 10, run = st.k === "run" && st.total > 0, frac = run ? Math.max(0.04, Math.min(1, st.left / st.total)) : 1;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width="${sw}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${Math.round(circ * frac * 10) / 10} ${circ}" transform="rotate(-90 ${cx} ${cy})"${st.k === "run" && !run ? ' class="gakrun"' : ""}/>`;
  }
  _gaIPal(sai) {
    return {
      fruehling: { gr: "#74c05f", gr2: "#62b052", krone: "#86cf72", bl: "#f9a8d4", bo: "#7a5230", sky: ["#cfe8fb", "#f2f9ff"], dach: "#6b7280" },
      sommer: { gr: "#52ab4b", gr2: "#419a42", krone: "#3d9a44", bl: "#ef4444", bo: "#6b4627", sky: ["#a9dcf9", "#e3f3fd"], dach: "#5b6472" },
      herbst: { gr: "#a8a548", gr2: "#938f3c", krone: "#e08a2e", bl: "#dc2626", bo: "#5d3f25", sky: ["#fbe3c0", "#fff3e3"], dach: "#5b6472" },
      winter: { gr: "#f1f5f9", gr2: "#e2e9f1", krone: "#cbd5e1", bl: "#ffffff", bo: "#d5dce5", sky: ["#d3dde8", "#eef2f7"], dach: "#f8fafc" },
    }[sai] || this._gaIPal("sommer");
  }
  /* Der ganze Garten als Schrägansicht (nur zum Ansehen). Bearbeitet wird in der Plan-Ansicht von oben. */
  _gaKIso(g, kat, sai, sel) {
    const G = g.garten, B = G.breite, T = G.tiefe, S = 14, C = 0.866, mx = 26, my = 14, HM = 7;
    const pal = this._gaIPal(sai), win = sai === "winter";
    const ox = mx + T * C * S, oy = my + HM * S;
    const W = Math.round((B + T) * C * S + 2 * mx), H = Math.round((B + T) * 0.5 * S + HM * S + 0.9 * S + 2 * my);
    const P = (x, y, z) => [Math.round(((x - y) * C * S + ox) * 10) / 10, Math.round(((x + y) * 0.5 * S - z * S + oy) * 10) / 10];
    const pt = (a) => a.map((p) => p.join(",")).join(" ");
    const poly = (a, fill, ex) => `<polygon points="${pt(a)}" fill="${fill}"${ex || ""}/>`;
    const kp = this._gaPKat();
    const zonen = g.zonen || [];
    const zc = (id) => { const i = zonen.findIndex((z) => z.id === id); return i < 0 ? "" : GA2_ZC[i % GA2_ZC.length]; };
    const zst = {}; zonen.forEach((z) => { zst[z.id] = this._gaKZstate(z); });
    const SH = (c, f) => this._gaIShade(c, f);
    /* ---- Hilfen je Element: lokale Koordinaten (0..b, 0..t), gedreht um die Mitte */
    const mk = (e) => {
      const a = ((e.drehung || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), b = e.b, t = e.t;
      const w = (lx, ly) => { const dx = lx - b / 2, dy = ly - t / 2; return [e.x + b / 2 + dx * co - dy * si, e.y + t / 2 + dx * si + dy * co]; };
      const L = (lx, ly, z) => { const q = w(lx, ly); return P(q[0], q[1], z); };
      const vis = (nx, ny) => { const wx = nx * co - ny * si, wy = nx * si + ny * co; return { v: wx + wy > 0.02, lum: 0.76 + 0.3 * (-0.6 * wx + 0.8 * wy) }; };
      return { e, b, t, w, L, vis, cx: e.x + b / 2, cy: e.y + t / 2 };
    };
    /* Quader mit Seitenflächen; Rückgabe: Markup */
    const box = (m, h, col, z0, top) => {
      const { b, t, L, vis } = m, z = z0 || 0;
      const F = [[0, 1, [[0, t], [b, t]]], [1, 0, [[b, t], [b, 0]]], [0, -1, [[b, 0], [0, 0]]], [-1, 0, [[0, 0], [0, t]]]];
      let s = "";
      for (const [nx, ny, [p, q]] of F) { const v = vis(nx, ny); if (v.v) s += poly([L(p[0], p[1], z), L(q[0], q[1], z), L(q[0], q[1], h), L(p[0], p[1], h)], SH(col, v.lum), ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"'); }
      return s + (top === false ? "" : poly([L(0, 0, h), L(b, 0, h), L(b, t, h), L(0, t, h)], SH(top || col, 1.12), ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"'));
    };
    const flat = (m, col, z, ex) => poly([m.L(0, 0, z || 0.03), m.L(m.b, 0, z || 0.03), m.L(m.b, m.t, z || 0.03), m.L(0, m.t, z || 0.03)], col, ex || "");
    const ell = (p, rx, ry, fill, ex) => `<ellipse cx="${p[0]}" cy="${p[1]}" rx="${rx}" ry="${ry}" fill="${fill}"${ex || ""}/>`;
    const cyl = (cx, cy, r, h, col, topc) => {
      const p0 = P(cx, cy, 0), p1 = P(cx, cy, h), rx = Math.round(r * S * 1.22 * 10) / 10, ry = Math.round(r * S * 0.71 * 10) / 10;
      return ell(p0, rx, ry, SH(col, 0.7)) + `<rect x="${p0[0] - rx}" y="${p1[1]}" width="${rx * 2}" height="${p0[1] - p1[1]}" fill="${SH(col, 0.85)}"/>` + ell(p1, rx, ry, topc || SH(col, 1.15), ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"');
    };
    const shadow = (cx, cy, r) => ell(P(cx, cy, 0), r * S * 1.3, r * S * 0.75, "#0b1220", ' fill-opacity=".16"');
    const glass = "#bfe6f7";
    /* ---- Gebäude */
    const roofHouse = (m, h, rh, wall, rc) => {
      const { b, t, L, vis } = m, ax = b >= t;
      let s = box(m, h, wall, 0, false);
      const r1 = ax ? L(0, t / 2, h + rh) : L(b / 2, 0, h + rh), r2 = ax ? L(b, t / 2, h + rh) : L(b / 2, t, h + rh);
      const sl = ax
        ? [[0, -1, [L(0, 0, h), L(b, 0, h), r2, r1]], [0, 1, [L(0, t, h), L(b, t, h), r2, r1]]]
        : [[-1, 0, [L(0, 0, h), L(0, t, h), r2, r1]], [1, 0, [L(b, 0, h), L(b, t, h), r2, r1]]];
      const gab = ax ? [[-1, 0, [L(0, 0, h), L(0, t, h), r1]], [1, 0, [L(b, 0, h), L(b, t, h), r2]]] : [[0, -1, [L(0, 0, h), L(b, 0, h), r1]], [0, 1, [L(0, t, h), L(b, t, h), r2]]];
      for (const [nx, ny, a] of gab) { const v = vis(nx, ny); if (v.v) s += poly(a, SH(wall, v.lum), ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"'); }
      for (const [nx, ny, a] of sl.slice().sort((p, q) => { const u = vis(p[0], p[1]), w2 = vis(q[0], q[1]); return (u.lum) - (w2.lum); })) { const v = vis(nx, ny); if (v.v) s += poly(a, SH(rc, 0.78 + (v.lum - 0.5) * 0.6), ' stroke="#0b1220" stroke-opacity=".3" stroke-width=".6"'); }
      return s;
    };
    const windows = (m, h, n) => {
      let s = ""; const { b, t, L, vis } = m;
      [[0, 1, [0, t], [b, t]], [1, 0, [b, t], [b, 0]]].forEach(([nx, ny, p, q]) => {
        if (!vis(nx, ny).v) return;
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.min(n, Math.floor(len / 2.2)));
        for (let i = 0; i < k; i++) {
          const f0 = (i + 0.5) / k - 0.09, f1 = (i + 0.5) / k + 0.09, at = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
          const a = at(f0), c = at(f1);
          s += poly([L(a[0], a[1], 1.0), L(c[0], c[1], 1.0), L(c[0], c[1], h - 0.6), L(a[0], a[1], h - 0.6)], win ? "#9db8cc" : "#cfe8f7", ' stroke="#f8fafc" stroke-width="1"');
        }
      });
      return s;
    };
    const posts = (m, h, col, al) => {
      const { b, t, L } = m;
      let s = [[0, t], [b, t], [b, 0], [0, 0]].map(([x, y]) => `<line x1="${L(x, y, 0)[0]}" y1="${L(x, y, 0)[1]}" x2="${L(x, y, h)[0]}" y2="${L(x, y, h)[1]}" stroke="#7c5a3a" stroke-width="2"/>`).join("");
      return s + poly([L(0, 0, h), L(b, 0, h), L(b, t, h), L(0, t, h)], col, ` fill-opacity="${al || 0.9}" stroke="#0b1220" stroke-opacity=".3" stroke-width=".6"`);
    };
    /* ---- Pflanzen */
    const fruit = (typ) => /obst|apfel|birn|kirsch|pflaum|pfirsich|quitte/.test(typ);
    const tree = (m, typ) => {
      const r = Math.max(0.5, Math.max(m.b, m.t) / 2 * 0.85), th = 1.1 + r * 0.55, cz = th + r * 0.8, c = [m.cx, m.cy];
      let s = shadow(c[0], c[1], r);
      if (/nadel/.test(typ)) {
        const base = win ? "#2f5d47" : "#1f6b3f"; s += `<line x1="${P(c[0], c[1], 0)[0]}" y1="${P(c[0], c[1], 0)[1]}" x2="${P(c[0], c[1], 0.8)[0]}" y2="${P(c[0], c[1], 0.8)[1]}" stroke="#6b4a2b" stroke-width="3"/>`;
        for (let i = 0; i < 3; i++) { const z0 = 0.5 + i * r * 1.1, rr = r * (1.15 - i * 0.28), a = P(c[0], c[1], z0), tp = P(c[0], c[1], z0 + r * 1.5); s += poly([[a[0] - rr * S * 1.1, a[1]], [a[0] + rr * S * 1.1, a[1]], tp], SH(base, 0.85 + i * 0.12), ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"') + (win ? poly([[tp[0] - rr * S * 0.5, tp[1] + rr * S * 0.55], [tp[0] + rr * S * 0.5, tp[1] + rr * S * 0.55], tp], "#fff") : ""); }
        return s;
      }
      const p0 = P(c[0], c[1], 0), p1 = P(c[0], c[1], th);
      s += `<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="#6b4a2b" stroke-width="${Math.max(3, r * 2.4)}" stroke-linecap="round"/>`;
      const q = P(c[0], c[1], cz), R = r * S * 1.05;
      if (win) {
        for (const [dx, dy] of [[-0.9, -0.5], [0.9, -0.6], [0, -1.1], [-0.5, -0.1], [0.6, 0]]) s += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${q[0] + dx * R * 0.7}" y2="${q[1] + dy * R * 0.8}" stroke="#6b4a2b" stroke-width="1.6" stroke-linecap="round"/>`;
        return s + ell([q[0], q[1] - R * 0.5], R * 0.45, R * 0.18, "#fff", ' fill-opacity=".9"');
      }
      const k = pal.krone;
      s += `<circle cx="${q[0] + R * 0.18}" cy="${q[1] + R * 0.12}" r="${R}" fill="${SH(k, 0.78)}"/><circle cx="${q[0] - R * 0.1}" cy="${q[1] - R * 0.08}" r="${R * 0.92}" fill="${k}"/><circle cx="${q[0] - R * 0.28}" cy="${q[1] - R * 0.3}" r="${R * 0.5}" fill="${SH(k, 1.22)}" fill-opacity=".8"/>`;
      if (fruit(typ) && sai !== "winter") for (const [dx, dy] of [[-0.5, -0.1], [0.3, -0.4], [0.5, 0.3], [-0.1, 0.4], [0.05, -0.1]]) s += `<circle cx="${q[0] + dx * R}" cy="${q[1] + dy * R}" r="${Math.max(1.6, R * 0.1)}" fill="${pal.bl}"/>`;
      return s;
    };
    const smallPlants = (m, col, n) => {
      let s = "";
      for (let i = 0; i < n; i++) { const lx = ((i * 0.618 + 0.17) % 1) * m.b, ly = ((i * 0.382 + 0.31) % 1) * m.t, p = m.L(lx, ly, 0.3); s += `<circle cx="${p[0]}" cy="${p[1]}" r="${Math.max(2.5, S * 0.28)}" fill="${win ? "#e2e8f0" : i % 3 === 0 ? SH(col, 1.2) : col}" stroke="#0b1220" stroke-opacity=".2" stroke-width=".5"/>`; }
      return s;
    };
    const bed = (m, raised) => {
      const e = m.e, h = raised ? 0.5 : 0.1, plantings = (e.pflanzen || []).map((x) => (kp[x.pflanze] || {}).farbe).filter(Boolean);
      let s = raised ? box(m, h, "#b08968", 0, win ? "#e8edf2" : pal.bo) : flat(m, win ? "#e8edf2" : pal.bo, h, ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"');
      if (win) return s;
      const step = Math.max(0.55, Math.sqrt((m.b * m.t) / 70)), pts = [];
      for (let ly = step / 2; ly < m.t; ly += step) for (let lx = step / 2; lx < m.b; lx += step) pts.push([lx, ly]);
      pts.sort((p, q) => { const a = m.w(p[0], p[1]), c = m.w(q[0], q[1]); return a[0] + a[1] - (c[0] + c[1]); });
      const grun = sai === "fruehling" ? 0 : 1;
      pts.forEach(([lx, ly], i) => {
        const col = plantings.length ? plantings[i % plantings.length] : "#58b24d", p = m.L(lx, ly, h + 0.05), r = Math.max(2.2, S * 0.24);
        if (!grun && !plantings.length) { s += `<circle cx="${p[0]}" cy="${p[1]}" r="${r * 0.5}" fill="#8a6a45"/>`; return; }
        s += `<ellipse cx="${p[0]}" cy="${p[1] - r * 0.6}" rx="${r}" ry="${r * 1.05}" fill="${sai === "herbst" ? SH(col, 0.85) : col}" stroke="#14532d" stroke-opacity=".35" stroke-width=".5"/><circle cx="${p[0] - r * 0.25}" cy="${p[1] - r * 0.95}" r="${r * 0.42}" fill="#fff" fill-opacity=".25"/>`;
      });
      return s;
    };
    /* ---- ein Element */
    const draw = (e) => {
      const k = kat[e.typ] || { art: "objekt", name: e.typ }, m = mk(e), ty = e.typ, art = k.art;
      if (art === "flaeche") {
        if (/hochbeet|fruehbeet/.test(ty)) return bed(m, true);
        if (/rasen|wiese/.test(ty)) return flat(m, pal.gr2, 0.02, ' stroke="#0b1220" stroke-opacity=".12" stroke-width=".5"') + (/wiese/.test(ty) && !win ? smallPlants(m, "#f9a8d4", 14) : "");
        if (/weg|kies|pflaster|terrasse|tritt/.test(ty)) { const c = /terrasse/.test(ty) ? "#d9c7a6" : /kies/.test(ty) ? "#cfc9bd" : "#b9b4aa"; return flat(m, win ? "#e8edf2" : c, 0.04, ' stroke="#0b1220" stroke-opacity=".2" stroke-width=".6"'); }
        if (/teich/.test(ty)) return flat(m, "#7c8a77", 0.03) + poly([m.L(0.15, 0.15, 0.06), m.L(m.b - 0.15, 0.15, 0.06), m.L(m.b - 0.15, m.t - 0.15, 0.06), m.L(0.15, m.t - 0.15, 0.06)], win ? "#cfe3f1" : "#3ba7d9", ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"');
        if (/pool/.test(ty)) return box(m, 0.35, "#e5e7eb", 0, "#e5e7eb") + poly([m.L(0.25, 0.25, 0.36), m.L(m.b - 0.25, 0.25, 0.36), m.L(m.b - 0.25, m.t - 0.25, 0.36), m.L(0.25, m.t - 0.25, 0.36)], "#38bdf8");
        return bed(m, false);
      }
      if (art === "pflanze") {
        if (/hecke|wein|spalier/.test(ty)) return box(m, /hecke/.test(ty) ? 1.3 : 1.1, win ? "#94a3b8" : pal.krone, 0, win ? "#f1f5f9" : SH(pal.krone, 1.15));
        if (/baum|birke|eiche|weide|palme/.test(ty)) return tree(m, ty);
        if (/pflanzkuebel/.test(ty)) return cyl(m.cx, m.cy, Math.max(0.3, m.b / 2), 0.45, "#b45309", win ? "#e8edf2" : pal.bo) + (win ? "" : smallPlants({ ...m, b: 0, t: 0, L: (a, b2, z) => P(m.cx, m.cy, 0.5) }, pal.bl, 1));
        return smallPlants(m, /sonnen/.test(ty) ? "#facc15" : /rose|lavendel/.test(ty) ? "#c084fc" : pal.krone, Math.max(3, Math.min(14, Math.round(m.b * m.t * 4))));
      }
      if (art === "technik") {
        if (/zisterne|regentonne|druckkessel|brunnen/.test(ty)) { const r = Math.max(0.35, Math.min(m.b, m.t) / 2); return shadow(m.cx, m.cy, r) + cyl(m.cx, m.cy, r, /regentonne/.test(ty) ? 1.0 : /zisterne/.test(ty) ? 1.5 : 0.8, /brunnen/.test(ty) ? "#8b8f99" : "#3b82a6"); }
        if (/ibc/.test(ty)) return box(m, 1.1, "#9ec7d8", 0, "#b9dbe8");
        if (/rotor|regner|spruehkopf|nebel|tropfer|dusche/.test(ty)) {
          const p0 = P(m.cx, m.cy, 0), p1 = P(m.cx, m.cy, 0.5), run = e.zone && (zst[e.zone] || {}).run;
          return `<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="#334155" stroke-width="2.4"/><circle cx="${p1[0]}" cy="${p1[1]}" r="3" fill="#22c55e"/>` + (run ? `<path class="gakrun" d="M${p1[0] - 11},${p1[1] + 5} Q${p1[0]},${p1[1] - 16} ${p1[0] + 11},${p1[1] + 5}" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/>` : "");
        }
        const mm = mk({ ...e, b: Math.max(0.5, e.b), t: Math.max(0.4, e.t), x: e.x + e.b / 2 - Math.max(0.5, e.b) / 2, y: e.y + e.t / 2 - Math.max(0.4, e.t) / 2 });
        return box(mm, 0.45, /ventil|steuer|gateway|sensor|melder/.test(ty) ? "#16a34a" : "#475569", 0, "#86efac");
      }
      /* Objekt */
      if (/wohnhaus/.test(ty)) return box(m, 0.01, "#a3392f", 0, false) + roofHouse(m, 2.9, 1.3, win ? "#f1f5f9" : "#b83a30", pal.dach) + windows(m, 2.9, 4);
      if (/gartenhaus|schuppen|huette|stall|unterstand|lagerbox|bienen/.test(ty)) { const hh = /wohn|gartenhaus/.test(ty) ? 2.4 : /hundehuette/.test(ty) ? 0.8 : /bienen|lager/.test(ty) ? 0.9 : 2.1; return roofHouse(m, hh, Math.min(1.2, hh * 0.5), win ? "#f1f5f9" : "#c9a36b", pal.dach) + (/gartenhaus/.test(ty) ? windows(m, hh, 2) : ""); }
      if (/garage/.test(ty)) return roofHouse(m, 2.5, 0.9, win ? "#f1f5f9" : "#b83a30", pal.dach) + (m.vis(0, 1).v ? poly([m.L(m.b * 0.15, m.t, 0.1), m.L(m.b * 0.85, m.t, 0.1), m.L(m.b * 0.85, m.t, 2.0), m.L(m.b * 0.15, m.t, 2.0)], "#9ca3af", ' stroke="#f8fafc" stroke-width="1"') : "");
      if (/gewaechshaus|wintergarten/.test(ty)) return roofHouse(m, 1.9, 1.0, glass, glass).replace(/stroke="#0b1220"/g, 'stroke="#64748b"');
      if (/carport|pergola|pavillon/.test(ty)) return posts(m, 2.4, /pergola/.test(ty) ? "#a16207" : "#cbd5e1", /pergola/.test(ty) ? 0.35 : 0.9);
      if (/whirlpool/.test(ty)) return cyl(m.cx, m.cy, Math.max(0.5, m.b / 2), 0.9, "#7c93a8", "#38bdf8");
      if (/trampolin/.test(ty)) return shadow(m.cx, m.cy, m.b / 2) + cyl(m.cx, m.cy, Math.max(0.5, m.b / 2), 0.7, "#1e293b", "#334155");
      if (/sonnenschirm/.test(ty)) { const p0 = P(m.cx, m.cy, 0), p1 = P(m.cx, m.cy, 2.1), R = m.b * S * 0.6; return shadow(m.cx, m.cy, m.b / 2) + `<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="#78716c" stroke-width="2"/>` + poly([[p1[0] - R, p1[1] + R * 0.35], [p1[0] + R, p1[1] + R * 0.35], [p1[0], p1[1] - R * 0.35]], "#f59e0b", ' stroke="#0b1220" stroke-opacity=".25" stroke-width=".6"'); }
      if (/solar/.test(ty)) return poly([m.L(0, 0, 1.0), m.L(m.b, 0, 1.0), m.L(m.b, m.t, 0.4), m.L(0, m.t, 0.4)], "#1e3a8a", ' stroke="#93c5fd" stroke-width=".8"');
      if (/zaun|mauer|tor/.test(ty)) return box(mk({ ...e, t: Math.max(0.15, e.t) }), /mauer/.test(ty) ? 0.9 : 1.0, /mauer/.test(ty) ? "#9ca3af" : /tor/.test(ty) ? "#8b5a2b" : "#f1f5f9");
      if (/findling/.test(ty)) return shadow(m.cx, m.cy, m.b / 2) + ell(P(m.cx, m.cy, 0.35), m.b * S * 0.8, m.b * S * 0.55, "#9ca3af", ' stroke="#0b1220" stroke-opacity=".3" stroke-width=".6"');
      if (/springbrunnen|vogeltraenke/.test(ty)) return cyl(m.cx, m.cy, Math.max(0.4, m.b / 2), 0.5, "#9ca3af", "#7dd3fc");
      if (/sandkasten/.test(ty)) return box(m, 0.25, "#b08968", 0, "#f0d9a8");
      if (/kompost/.test(ty)) return box(m, 0.9, "#7c5a3a", 0, "#5b3f25");
      if (/sitzgruppe|liege|grill|feuer/.test(ty)) return box(m, 0.55, "#a16207", 0, "#d6a65a");
      return box(m, Math.max(0.5, Math.min(1.6, Math.max(m.b, m.t) * 0.5)), "#b08968");
    };
    /* ---- zusammensetzen */
    const g0 = [P(0, 0, 0), P(B, 0, 0), P(B, T, 0), P(0, T, 0)], dep = 0.7;
    let s = `<svg class="gakiso" viewBox="0 0 ${W} ${H}" role="img" aria-label="Garten als Schrägansicht" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="gaisoSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.sky[0]}"/><stop offset="1" stop-color="${pal.sky[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#gaisoSky)"/>`;
    s += poly([P(0, T, 0), P(B, T, 0), P(B, T, -dep), P(0, T, -dep)], "#6b4a2b") + poly([P(B, T, 0), P(B, 0, 0), P(B, 0, -dep), P(B, T, -dep)], "#573b22");
    s += poly(g0, pal.gr, ' stroke="#0b1220" stroke-opacity=".2"');
    for (let x = 5; x < B; x += 5) s += `<line x1="${P(x, 0, 0)[0]}" y1="${P(x, 0, 0)[1]}" x2="${P(x, T, 0)[0]}" y2="${P(x, T, 0)[1]}" stroke="#fff" stroke-opacity=".07"/>`;
    for (let y = 5; y < T; y += 5) s += `<line x1="${P(0, y, 0)[0]}" y1="${P(0, y, 0)[1]}" x2="${P(B, y, 0)[0]}" y2="${P(B, y, 0)[1]}" stroke="#fff" stroke-opacity=".07"/>`;
    /* Zaun an den hinteren Kanten */
    const fence = (a, b2) => { let f = `<polyline points="${pt([P(a[0], a[1], 0.9), P(b2[0], b2[1], 0.9)])}" fill="none" stroke="#f8fafc" stroke-width="1.6"/><polyline points="${pt([P(a[0], a[1], 0.45), P(b2[0], b2[1], 0.45)])}" fill="none" stroke="#f8fafc" stroke-width="1.2"/>`; const n = Math.max(2, Math.round(Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 1.5)); for (let i = 0; i <= n; i++) { const x = a[0] + ((b2[0] - a[0]) * i) / n, y = a[1] + ((b2[1] - a[1]) * i) / n; f += `<line x1="${P(x, y, 0)[0]}" y1="${P(x, y, 0)[1]}" x2="${P(x, y, 0.9)[0]}" y2="${P(x, y, 0.9)[1]}" stroke="#f8fafc" stroke-width="1.6"/>`; } return f; };
    s += fence([0, 0], [B, 0]) + fence([0, 0], [0, T]);
    const els = (g.elemente || []).slice(), order = (e) => ((kat[e.typ] || {}).art === "flaeche" ? 0 : 1);
    const flats = els.filter((e) => order(e) === 0), rest = els.filter((e) => order(e) === 1).sort((a, b) => a.x + a.b / 2 + a.y + a.t / 2 + (a.b + a.t) * 0.25 - (b.x + b.b / 2 + b.y + b.t / 2 + (b.b + b.t) * 0.25));
    const wrap = (e, inner) => { const k = kat[e.typ] || { name: e.typ }, lab = e.name || k.name; return `<g class="gakel gaisoel${sel === e.id ? " on" : ""}" data-act="gaxkel" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="${esc(lab)}"><title>${esc(lab)}</title>${inner}</g>`; };
    flats.forEach((e) => { s += wrap(e, draw(e)); });
    for (const l of g.leitungen || []) {
      const pts = (l.punkte || []).map((p) => P(p[0], p[1], 0.06)), col = zc(l.zone) || (l.art === "haupt" ? "#38bdf8" : "#7dd3fc"), run = l.zone && (zst[l.zone] || {}).run, unter = l.verlegung === "unter";
      s += `<polyline points="${pt(pts)}" fill="none" stroke="#0b1220" stroke-opacity=".3" stroke-width="${l.art === "haupt" ? 5 : 4}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pt(pts)}" fill="none" stroke="${col}" stroke-width="${l.art === "haupt" ? 3 : 2.2}" stroke-linecap="round" stroke-linejoin="round"${unter ? ' stroke-dasharray="7 4"' : ""}${run ? ' class="gakrun"' : ""} stroke-opacity=".95" pointer-events="none"/>`;
    }
    rest.forEach((e) => { s += wrap(e, draw(e)); });
    const se = els.find((e) => e.id === sel);
    if (se) { const m = mk(se); s += poly([m.L(-0.2, -0.2, 0.05), m.L(m.b + 0.2, -0.2, 0.05), m.L(m.b + 0.2, m.t + 0.2, 0.05), m.L(-0.2, m.t + 0.2, 0.05)], "none", ' stroke="#fbbf24" stroke-width="2.4" stroke-dasharray="5 3" pointer-events="none"'); }
    /* Zonen-Marken mit Ring und Restzeit */
    const SC = { run: "#38bdf8", ok: "#22c55e", wait: "#f59e0b", bad: "#ef4444" };
    zonen.forEach((z) => {
      const st = zst[z.id]; if (!st || st.k === "frei") return;
      const mine = els.filter((e) => e.zone === z.id); if (!mine.length) return;
      const e = mine.find((x) => (kat[x.typ] || {}).art === "flaeche") || mine[0], m = mk(e), art = (kat[e.typ] || {}).art, p = P(m.cx, m.cy, art === "pflanze" ? 6.2 : art === "flaeche" ? 1.8 : 3.4);
      const txt = st.k === "run" ? this._gaIKurz(st.left) : st.k === "bad" ? "!" : st.k === "wait" ? "…" : "";
      s += `<g data-act="gaxkel" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="Zone ${esc(z.name)}: ${esc(st.t)}"><circle cx="${p[0]}" cy="${p[1]}" r="12.5" fill="#fff" stroke="#0b1220" stroke-opacity=".2"/>${this._gaIRing(p[0], p[1], 10, SC[st.k] || "#94a3b8", st, 3.2)}${txt ? `<text x="${p[0]}" y="${p[1] + 2.6}" text-anchor="middle" font-size="${txt.length > 3 ? 6.2 : 8}" font-weight="700" fill="#0f172a">${esc(txt)}</text>` : `<path d="M${p[0]},${p[1] - 5} c2.6,3.4 4,5 4,7 a4,4 0 0 1 -8,0 c0,-2 1.4,-3.6 4,-7z" fill="${SC[st.k] || "#94a3b8"}"/>`}</g>`;
    });
    return s + "</svg>";
  }
  /* Szene links, Zonen rechts, Statusband unten */
  _gaKIsoLayout(g, kat, sai, sel, demo, info) {
    const zonen = g.zonen || [], els = g.elemente || [], SC = { run: "#38bdf8", ok: "#22c55e", wait: "#f59e0b", bad: "#ef4444", frei: "#94a3b8" };
    const sts = zonen.map((z) => this._gaKZstate(z)), runs = sts.filter((s) => s.run).length, waits = sts.filter((s) => s.k === "wait").length, bads = zonen.filter((z, i) => sts[i].k === "bad");
    const L = (this._gaD || {}).liters;
    const dot = bads.length ? "#ef4444" : runs ? "#38bdf8" : "#4ade80";
    const head = bads.length ? `Störung: ${esc(bads[0].name)}${bads.length > 1 ? " +" + (bads.length - 1) : ""}` : "Alles in Ordnung";
    const inf = zonen.map((z, i) => this._gaKZinfo(z, sts[i])), lock = inf.find((f) => f.s === "lock"), D0 = this._gaD || {};
    const zist = this._gaZist(), r24 = typeof D0.rain24 === "number" ? D0.rain24 : null, adm = this._admin();
    const bar = `<div class="gaisobar" role="status"><b style="color:${bads.length ? "#ff8a80" : "#6fe09b"}">● ${head}</b>${runs ? `<span>${runs} Zone${runs === 1 ? " läuft" : "n laufen"}</span>` : ""}${waits ? `<span>${waits} wartet</span>` : ""}${zist ? `<span>${esc(zist)}</span>` : ""}${r24 != null ? `<span>Regen 24 h ${String(Math.round(r24 * 10) / 10).replace(".", ",")} mm</span>` : ""}${L && L.today ? `<span>Heute ${Math.round(L.today)} l</span>` : ""}${lock ? `<span class="gaisolk">${esc(lock.why)}</span>` : `<span class="mut gaisolk">${esc({ fruehling: "Frühling", sommer: "Sommer", herbst: "Herbst", winter: "Winter" }[sai] || "")}</span>`}</div>`;
    const ord = []; zonen.forEach((z, i) => { if (!z.teil_von || !zonen.some((x) => x.id === z.teil_von)) { ord.push(i); zonen.forEach((k, j) => { if (k.teil_von === z.id) ord.push(j); }); } });
    const rows = ord.map((i) => [zonen[i], i]).map(([z, i]) => {
      const mine = els.filter((e) => e.zone === z.id), main = mine.find((x) => (kat[x.typ] || {}).art === "flaeche") || mine[0], f = inf[i];
      const isSel = sel && mine.some((e) => e.id === sel);
      return `<button class="gaizr${f.s === "run" ? " on" : ""}${isSel ? " sel" : ""}${z.teil_von ? " gaizsub" : ""}" aria-pressed="${!!isSel}" style="--c:${f.c}" data-act="gaxkel" data-id="${main ? esc(main.id) : ""}" aria-label="Zone ${esc(z.name)}: ${esc(f.sub)}"><span class="gairing" aria-hidden="true">${esc(f.l)}</span><span class="gaizt"><b>${esc(z.name)}</b><span>${esc(f.sub)}</span></span><span class="gaizc" aria-hidden="true">›</span></button>`;
    }).join("");
    const paused = (D0.pause_until || 0) > Date.now() / 1000;
    const knoepfe = adm && zonen.length ? `<div class="gaizk"><button class="gaizstop" data-act="gaxknotaus">Alles stopp</button><button class="gaizpause" data-act="gaxkpause" data-h="${paused ? 0 : 24}">${paused ? "Pause beenden" : "Pause 24 h"}</button></div>` : "";
    const fach = !!this._g2Fach, mehr = zonen.length > 3;
    const pan = `<aside class="gaisopan${fach ? " auf" : ""}${mehr ? " mehr" : ""}" aria-label="Zonen"><button class="gaifach" data-act="gaxkfach" aria-expanded="${fach}" aria-label="${fach ? "Fach einklappen" : "Alle Zonen zeigen"}"><i></i></button><h3>Zonen</h3>${rows || `<div class="mut sm">Noch keine Zonen. Lege sie unter Bearbeiten an.</div>`}${knoepfe}${mehr ? `<button class="gaifmehr" data-act="gaxkfach">${fach ? "Weniger zeigen" : "Alle " + zonen.length + " Zonen"}</button>` : ""}<div class="mut sm gaihint">Ein Tipp auf eine Zone in der Liste oder auf den Ring springt zum Objekt und öffnet seine Karte.</div></aside>`;
    const tab = this._g2Wall ? this._gaWallCard(zonen, sts, inf) : "";
    const det = this._g2Wall ? "" : this._gaKDet(g, kat, sel);
    return `<div class="gai3w"><div class="gaiso${this._g2Wall ? " gaisow" : ""}"><div class="gaisomap">${this._gaKSzene(g, kat, sai, sel, demo, sts) || this._gaKIso(g, kat, sai, sel)}${tab}${bar}${info && !this._g2Wall ? `<div class="gaisoinfo">${info}</div>` : ""}</div>${pan}${this._g2Wall ? "" : this._gaKEben()}${det}</div></div>`;
  }
