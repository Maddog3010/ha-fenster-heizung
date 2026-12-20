  /* Modul 10 (Garten & Bewässerung) · Build 2 bis 6: 3D-Szene, Bauen in 3D, Grundstück als Vieleck, Zeichenhilfen, Leitungen. Schaltet nichts. */
  _gaLoad() {
    if (this._gaLd || !this._hass || !this._hass.callWS) return;
    this._gaLd = true;
    this._hass.callWS({ type: "fenster_heizung/garten_get" }).then((r) => { this._gaSaved = r || null; this._render(); }).catch(() => { this._gaSaved = null; });
  }
  _gaEls() { return this._gaDr ? this._gaDr.els : (this._gaSaved && this._gaSaved.els) || null; }
  _gaR1(v) { return gaRd(v); }
  _gaF(v) { return gaFm(v); }
  _gaPl() { return this._gaDr ? this._gaDr.plot : (this._gaSaved && this._gaSaved.plot && this._gaSaved.plot.pts ? gaPlotMk(this._gaSaved.plot.pts) : GA_PLOT0); }
  _gaPrefGet(k, d) { try { const v = window.localStorage.getItem("fh_ga_" + k); return v === null ? d : v; } catch (_) { return d; } }
  _gaPrefSet(k, v) { try { window.localStorage.setItem("fh_ga_" + k, v); } catch (_) { /* egal */ } }
  _gaGridChoice() { if (this._gaGridV === undefined) this._gaGridV = this._gaPrefGet("grid", "auto"); return this._gaGridV; }
  _gaOn(k) { if (this["_gaT_" + k] === undefined) this["_gaT_" + k] = this._gaPrefGet(k, "1") !== "0"; return this["_gaT_" + k]; }
  _gaZ() { return (this._gaV && this._gaV.z) || 1; }
  /* Rasterstufe zum Zeichnen: Auto nach Zoom; „aus“ zeichnet nichts, gerastet wird dann auf 1 cm */
  _gaStep() { const c = this._gaGridChoice(); if (c === "aus") return 0.01; if (c === "auto") { const z = this._gaZ(); return z < 1.5 ? 0.5 : z < 4 ? 0.1 : 0.05; } return +c || 0.5; }
  _gaDrawStep() { return this._gaGridChoice() === "aus" ? 0 : this._gaStep(); }
  _gaQ(v, st) { return gaRd(Math.round(v / st) * st); }
  _gaRad() { return 0.4 / this._gaZ(); }
  _gaVb(edit = true) {
    const base = gaVB(this._gaPl(), edit ? 8 : 0.6), v = this._gaV || { z: 1, px: 0, py: 0 }, w = base[2] / v.z, h = base[3] / v.z, cx = base[0] + base[2] / 2 + v.px, cy = base[1] + base[3] / 2 + v.py;
    return [cx - w / 2, cy - h / 2, w, h];
  }
  _gaOpts() { const D = this._gaDr; return { pipes: D.pipes, st: gaFluss(D.els, D.pipes, this._gaSimV()).st, psel: D.sel && String(D.sel).startsWith("p:") ? D.sel.slice(2) : null, pq: D.pq, tool: D.tool, pd: D.pd || null, plan: D.plan || null, ps: D.ps || null, vb: this._gaVb(), grid: this._gaDrawStep(), ecken: !!D.ecken, pc: D.pc, guides: D.guides || [], dot: D.dot || null, mess: D.mess || [], messZu: !!D.messZu }; }
  _gaClamp(e) {
    const s = GA_T[e.t], bb = this._gaPl();
    e.w = gaRd(Math.min(s.mx[0], Math.max(s.mn[0], e.w))); e.d = gaRd(Math.min(s.mx[1], Math.max(s.mn[1], e.d))); e.h = gaRd(Math.min(s.mx[2], Math.max(s.mn[2], e.h)));
    const f = gaFp(e), x0 = Math.min(...f.map((p) => p[0])), x1 = Math.max(...f.map((p) => p[0])), y0 = Math.min(...f.map((p) => p[1])), y1 = Math.max(...f.map((p) => p[1]));
    e.x += Math.max(0, bb.x - x0) - Math.max(0, x1 - (bb.x + bb.w)); e.y += Math.max(0, bb.y - y0) - Math.max(0, y1 - (bb.y + bb.d));
    e.x = gaRd(e.x); e.y = gaRd(e.y);
  }
  _gaState() { const D = this._gaDr; return JSON.stringify({ els: D.els, plot: D.plot, pipes: D.pipes, plan: D.plan ? { ...D.plan, img: undefined } : null }); }
  _gaPush(t) { const D = this._gaDr; D.hist.push(t); if (D.hist.length > 50) D.hist.shift(); D.fut = []; D.dirty = true; }
  _gaSnap() { this._gaPush(this._gaState()); }
  _gaSet(pts) { Object.assign(this._gaDr.plot, gaPlotMk(pts)); }
  _gaRedraw() {
    const D = this._gaDr, root = this.shadowRoot, svg = root && root.querySelector(".gasv");
    if (svg && D) { if (svg.setAttribute) svg.setAttribute("viewBox", this._gaVb().map((v) => v.toFixed(1)).join(" ")); svg.innerHTML = gaSzene(D.els, D.sel, true, D.plot, 8, this._gaOpts()); }
    const inf = root && root.querySelector(".gainfo"); if (inf && D) inf.textContent = D.info || "";
  }
  _gaGround(e) {
    const svg = this.shadowRoot.querySelector(".gasv"), m = svg && svg.getScreenCTM && svg.getScreenCTM();
    if (!m) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(m.inverse()), g = gaGroundOf(q.x, q.y);
    return { x: g[0], y: g[1] };
  }
  /* Rahmen um alle Bausteine (mit Drehung) */
  _gaBox(D) {
    if (!D.els.length) return null;
    const f = D.els.flatMap((e) => gaFp(e));
    return { x0: Math.min(...f.map((p) => p[0])), y0: Math.min(...f.map((p) => p[1])), x1: Math.max(...f.map((p) => p[0])), y1: Math.max(...f.map((p) => p[1])) };
  }
  /* Fangpunkte: Ecken und Kantenmitten des Grundstücks, Ecken und Mitten der Bausteine */
  _gaTargets(skipId) {
    const D = this._gaDr, out = [], p = D.plot.pts, n = p.length;
    p.forEach((q, i) => { out.push(q); const r = p[(i + 1) % n]; out.push([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]); });
    for (const o of D.els) if (o.id !== skipId) out.push(...gaFp(o), [o.x + o.w / 2, o.y + o.d / 2]);
    return out;
  }
  _gaGuides(A, T) {
    const D = this._gaDr; D.guides = [];
    if (!this._gaOn("hilf")) return;
    for (const a of A) for (const t of T) {
      if (Math.abs(a[0] - t[0]) < 0.006 && !D.guides.some((g) => g.ax === "x" && Math.abs(g.v - t[0]) < 1e-6)) D.guides.push({ ax: "x", v: t[0] });
      if (Math.abs(a[1] - t[1]) < 0.006 && !D.guides.some((g) => g.ax === "y" && Math.abs(g.v - t[1]) < 1e-6)) D.guides.push({ ax: "y", v: t[1] });
    }
    D.guides = D.guides.slice(0, 4);
  }
  /* Baustein beim Ziehen: erst Raster, dann Fangpunkte (Ecken und Mitten) in der Nähe */
  _gaSnapEl(el, nx, ny) {
    const D = this._gaDr, st = this._gaStep(); let x = this._gaQ(nx, st), y = this._gaQ(ny, st); D.dot = null; D.guides = [];
    const T = this._gaTargets(el.id), anchors = (q) => [...gaFp(q), [q.x + q.w / 2, q.y + q.d / 2]];
    if (this._gaOn("fang")) {
      const r = this._gaRad(); let best = null;
      for (const a of anchors({ ...el, x, y })) for (const t of T) { const d = Math.hypot(a[0] - t[0], a[1] - t[1]); if (d < r && (!best || d < best.d)) best = { d, dx: t[0] - a[0], dy: t[1] - a[1], t }; }
      if (best) { x = gaRd(x + best.dx); y = gaRd(y + best.dy); D.dot = best.t; }
    }
    this._gaGuides(anchors({ ...el, x, y }), T);
    return [x, y];
  }
  /* Punkt (Ecke, Messpunkt): Raster, dann Fangpunkte; skip = Ecke, die gerade gezogen wird */
  _gaSnapPt(p, skip) {
    const D = this._gaDr, st = this._gaStep(); let q = [this._gaQ(p.x, st), this._gaQ(p.y, st)]; D.dot = null; D.guides = [];
    const T = this._gaTargets(null).filter((t) => !(skip >= 0 && D.plot.pts[skip] && t === D.plot.pts[skip]));
    if (this._gaOn("fang")) { const r = this._gaRad(); let best = null; for (const t of T) { const d = Math.hypot(q[0] - t[0], q[1] - t[1]); if (d < r && (!best || d < best.d)) best = { d, t }; } if (best) { q = [gaRd(best.t[0]), gaRd(best.t[1])]; D.dot = best.t; } }
    this._gaGuides([q], T);
    return q;
  }
  _gaDistSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  _gaDistPoly(P, Q) {
    let m = Infinity;
    for (const [A, B] of [[P, Q], [Q, P]]) for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, this._gaDistSeg(p, B[i], B[(i + 1) % B.length]));
    return m;
  }
  /* Maße beim Ziehen: Abstand zur Grundstücksgrenze und zum nächsten Baustein */
  _gaMsg(el) {
    const D = this._gaDr, f = gaFp(el), r = this._gaDistPoly(f, D.plot.pts); let nb = Infinity;
    for (const o of D.els) if (o.id !== el.id) nb = Math.min(nb, this._gaDistPoly(f, gaFp(o)));
    D.info = "Abstand zum Rand " + gaFm(r) + " m" + (nb < Infinity ? " · zum nächsten Baustein " + gaFm(nb) + " m" : "");
  }
  _gaMessInfo() {
    const m = (this._gaDr && this._gaDr.mess) || [];
    if (!m.length) return "Tippe Punkte in die Szene, um zu messen.";
    const len = m.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - m[i - 1][0], p[1] - m[i - 1][1]) : 0), 0);
    if (this._gaDr.messZu && m.length > 2) return "Fläche " + gaFm(Math.round(gaFlaeche(m) * 100) / 100) + " m² · Umfang " + gaFm(gaUmfang(m)) + " m";
    return m.length + (m.length === 1 ? " Punkt" : " Punkte") + " · Länge " + gaFm(len) + " m";
  }
  /* Zeiger: Baustein, Ecke oder Grundstück antippen wählt es, Ziehen verschiebt (gerastet), Griffe ändern Größe und Form */
  _gaPtr(e, kind) {
    const D = this._gaDr; if (!D) return;
    if (this._gaMulti(e, kind)) return;
    if (kind === "d") {
      const svg = this.shadowRoot.querySelector(".gasv"); if (!svg || !svg.contains(e.target)) return;
      const t = e.target, q = (s) => (t.closest && t.closest(s)), ph = q("[data-ph]"), pcn = q("[data-pc]"), pe = q("[data-pe]"), pln = q("[data-pl]"), g = q("[data-gid]"), pm = q("[data-pm]"), p = this._gaGround(e);
      e.preventDefault();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
      if (D.tool === "h") { this._gaDrag = { mode: "p", cx: e.clientX, cy: e.clientY, v0: { ...(this._gaV || { z: 1, px: 0, py: 0 }) } }; return; }
      if (D.tool === "m") { if (p) { if (D.messZu) { D.mess = []; D.messZu = false; } D.mess = D.mess || []; D.mess.push(this._gaSnapPt(p, -1)); D.info = this._gaMessInfo(); this._render(); } return; }
      if (D.tool === "l") { this._gaPipeDown(q("[data-port]"), p, e.shiftKey); return; }
      if (D.ps && p && D.tool === "w") { if (D.ps.length >= 2) D.ps = []; D.ps.push([gaRd(p.x), gaRd(p.y)]); D.info = D.ps.length === 1 ? "Punkt A gesetzt, jetzt Punkt B" : "Echte Länge A bis B eintippen"; this._render(); return; }
      if (D.pm && D.plan && !D.plan.lock && p && D.tool === "w") { this._gaDrag = { mode: "pn", p, x: D.plan.x, y: D.plan.y, s0: this._gaState(), moved: false }; return; }
      const pqn = q("[data-pq]"), pin = q("[data-pi]"), pgn = q("[data-pipe]");
      if (pqn && p) { const [pid, i] = pqn.dataset.pq.split("|"); D.pq = +i; D.sel = "p:" + pid; this._gaDrag = { mode: "q", id: pid, i: +i, s0: this._gaState(), moved: false }; this._gaRedraw(); return; }
      if (pin) { const [pid, i] = pin.dataset.pi.split("|"), pp = D.pipes.find((o) => o.id === pid); if (pp && pp.pts.length < GA_MAXPT) { this._gaSnap(); const pts = gaPipePts(pp, D.els); pp.pts = pts; pp.pts.splice(+i + 1, 0, [gaRd((pts[+i][0] + pts[+i + 1][0]) / 2), gaRd((pts[+i][1] + pts[+i + 1][1]) / 2)]); D.pq = +i + 1; this._gaDrag = { mode: "q", id: pid, i: +i + 1, s0: null, moved: true }; this._gaRedraw(); } return; }
      if (pgn && !g) { D.sel = "p:" + pgn.dataset.pipe; D.pq = null; this._render(); return; }
      if (ph && p) { this._gaDrag = { mode: "h", k: ph.dataset.ph, p, plot0: JSON.parse(JSON.stringify(D.plot)), s0: this._gaState(), moved: false }; return; }
      if (pe && D.plot.pts.length < GA_ECKEN[1]) {
        const i = +pe.dataset.pe, pts = D.plot.pts, a = pts[i], b = pts[(i + 1) % pts.length];
        this._gaSnap(); pts.splice(i + 1, 0, [gaRd((a[0] + b[0]) / 2), gaRd((a[1] + b[1]) / 2)]); this._gaSet(pts); D.pc = i + 1; D.ecken = true;
        this._gaDrag = { mode: "c", i: i + 1, s0: null, moved: true }; this._gaRedraw(); return;
      }
      if (pcn) { D.pc = +pcn.dataset.pc; this._gaDrag = { mode: "c", i: D.pc, s0: this._gaState(), moved: false }; this._gaRedraw(); return; }
      if (pln) { this._gaDrag = { mode: "l", i: +pln.dataset.pl }; return; }
      const el = g && D.els.find((o) => o.id === g.dataset.gid);
      if (el) { D.sel = el.id; this._gaDrag = p ? { mode: "e", id: el.id, p, x: el.x, y: el.y, s0: this._gaState(), moved: false } : null; this._gaRedraw(); return; }
      if (pm && p) { D.sel = "plot"; this._gaDrag = { mode: "m", p, plot0: JSON.parse(JSON.stringify(D.plot)), pos0: D.els.map((o) => [o.id, o.x, o.y]), pip0: D.pipes.map((q) => [q.id, q.pts.map((c) => [c[0], c[1]])]), mit: D.mit !== !!e.shiftKey, s0: this._gaState(), moved: false }; this._gaRedraw(); return; }
      D.sel = null; D.pc = null; this._render(); return;
    }
    if (kind === "m" && D.tool === "l" && D.pd && !this._gaDrag) { const hp = this._gaGround(e); if (hp) { D.pd.cur = this._gaPipeSnap(hp, e.shiftKey); const pts = D.pd.pts.concat([D.pd.cur]); D.info = "Leitung " + gaFm(gaPipeLen(pts)) + " m · Anschluss antippen oder Punkte setzen"; this._gaRedraw(); } return; }
    const dr = this._gaDrag; if (!dr) return;
    if (kind === "u" || kind === "c") { this._gaDrag = null; D.guides = []; D.dot = null; if (dr.mode === "l" && kind === "u") this._gaEdgeLen(dr.i); else this._render(); return; }
    if (kind !== "m") return;
    if (dr.mode === "p") {
      const svg = this.shadowRoot.querySelector(".gasv"), m = svg && svg.getScreenCTM && svg.getScreenCTM(), k = m && m.a ? m.a : 1;
      this._gaV = { z: dr.v0.z, px: dr.v0.px - (e.clientX - dr.cx) / k, py: dr.v0.py - (e.clientY - dr.cy) / k }; this._gaRedraw(); return;
    }
    const p = this._gaGround(e); if (!p) return;
    if (dr.mode === "e") {
      const el = D.els.find((o) => o.id === dr.id); if (!el) return;
      const [nx, ny] = this._gaSnapEl(el, dr.x + p.x - dr.p.x, dr.y + p.y - dr.p.y);
      if (!dr.moved) { if (Math.abs(nx - el.x) < 1e-9 && Math.abs(ny - el.y) < 1e-9) return; dr.moved = true; this._gaPush(dr.s0); }
      el.x = nx; el.y = ny; this._gaClamp(el); this._gaMsg(el); this._gaRedraw();
    } else if (dr.mode === "pn") {
      if (!D.plan) return; const nx = gaRd(dr.x + p.x - dr.p.x), ny = gaRd(dr.y + p.y - dr.p.y);
      if (!dr.moved) { if (Math.abs(nx - D.plan.x) < 1e-9 && Math.abs(ny - D.plan.y) < 1e-9) return; dr.moved = true; this._gaPush(dr.s0); }
      D.plan.x = Math.min(GA_PPOS, Math.max(-GA_PPOS, nx)); D.plan.y = Math.min(GA_PPOS, Math.max(-GA_PPOS, ny)); this._gaRedraw();
    } else if (dr.mode === "m") {
      const st = this._gaStep(), bb = dr.plot0, ax0 = this._gaQ(p.x - dr.p.x, st), ay0 = this._gaQ(p.y - dr.p.y, st);
      const ax = gaRd(Math.min(GA_PPOS - (bb.x + bb.w), Math.max(-GA_PPOS - bb.x, ax0))), ay = gaRd(Math.min(GA_PPOS - (bb.y + bb.d), Math.max(-GA_PPOS - bb.y, ay0)));
      if (!dr.moved) { if (Math.abs(ax) < 1e-9 && Math.abs(ay) < 1e-9) return; dr.moved = true; this._gaPush(dr.s0); }
      this._gaSet(bb.pts.map((q) => [q[0] + ax, q[1] + ay]));
      if (dr.mit) for (const [id, pp] of dr.pip0) { const q = D.pipes.find((o) => o.id === id); if (q) q.pts = pp.map((c) => [gaRd(c[0] + ax), gaRd(c[1] + ay)]); }
      if (dr.mit) for (const [id, x, y] of dr.pos0) { const o = D.els.find((q) => q.id === id); if (o) { o.x = gaRd(x + ax); o.y = gaRd(y + ay); } }
      this._gaRedraw();
    } else if (dr.mode === "h") {
      if (!dr.moved) { dr.moved = true; this._gaPush(dr.s0); }
      this._gaHandle(dr, p); this._gaRedraw();
    } else if (dr.mode === "q") {
      const pp = D.pipes.find((o) => o.id === dr.id); if (!pp) return;
      const c = this._gaSnapPt(p, -1); if (!dr.moved) { if (Math.abs(c[0] - pp.pts[dr.i][0]) < 1e-9 && Math.abs(c[1] - pp.pts[dr.i][1]) < 1e-9) return; dr.moved = true; this._gaPush(dr.s0); }
      pp.pts = gaPipePts(pp, D.els); pp.pts[dr.i] = [Math.min(GA_PPOS, Math.max(-GA_PPOS, c[0])), Math.min(GA_PPOS, Math.max(-GA_PPOS, c[1]))]; this._gaRedraw();
    } else if (dr.mode === "c") {
      const q = this._gaSnapPt(p, dr.i), pts = D.plot.pts, c = [Math.min(GA_PPOS, Math.max(-GA_PPOS, q[0])), Math.min(GA_PPOS, Math.max(-GA_PPOS, q[1]))];
      if (!dr.moved) { if (Math.abs(c[0] - pts[dr.i][0]) < 1e-9 && Math.abs(c[1] - pts[dr.i][1]) < 1e-9) return; dr.moved = true; this._gaPush(dr.s0); }
      pts[dr.i] = c; this._gaSet(pts); this._gaRedraw();
    }
  }
  /* Rechteck-Griff ziehen: Kanten im Raster, nie kleiner als 5 m und nie über Bausteine hinaus */
  _gaHandle(dr, p) {
    const D = this._gaDr, o = dr.plot0, k = dr.k, st = this._gaStep(), rs = (v) => this._gaQ(v, st), bx = this._gaBox(D);
    let x0 = o.x, x1 = o.x + o.w, y0 = o.y, y1 = o.y + o.d, hint = null;
    if (k.includes("w")) x0 = rs(p.x); if (k.includes("e")) x1 = rs(p.x);
    if (k.includes("n")) y0 = rs(p.y); if (k.includes("s")) y1 = rs(p.y);
    if (bx) {
      if (x0 > bx.x0) { x0 = Math.floor(bx.x0 * 100) / 100; hint = 1; } if (x1 < bx.x1) { x1 = Math.ceil(bx.x1 * 100) / 100; hint = 1; }
      if (y0 > bx.y0) { y0 = Math.floor(bx.y0 * 100) / 100; hint = 1; } if (y1 < bx.y1) { y1 = Math.ceil(bx.y1 * 100) / 100; hint = 1; }
    }
    const lim = (a, b, mn, mx, lo) => { if (b - a < mn) { if (lo) a = b - mn; else b = a + mn; } if (b - a > mx) { if (lo) a = b - mx; else b = a + mx; } return [a, b]; };
    [x0, x1] = lim(x0, x1, GA_PMIN[0], GA_PMAX[0], k.includes("w")); [y0, y1] = lim(y0, y1, GA_PMIN[1], GA_PMAX[1], k.includes("n"));
    this._gaSet(gaRect(x0, y0, x1, y1)); D.hint = hint ? "Ein Baustein ist im Weg, die Grenze geht nicht weiter." : null;
  }
  /* Länge einer Kante eintippen: die hintere Ecke wandert entlang der Kante */
  _gaEdgeLen(i) {
    const D = this._gaDr, pts = D.plot.pts, n = pts.length, a = pts[i], b = pts[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const v = window.prompt("Länge der Kante in Metern", gaFm(len)); if (v === null || v === undefined) return;
    const L = parseFloat(String(v).replace(",", "."));
    if (!(L >= GA_KANTE) || L > 200 || !(len > 0)) { this._toast("Bitte eine Länge ab 0,5 m eingeben"); return; }
    this._gaSnap(); pts[(i + 1) % n] = [gaRd(a[0] + ((b[0] - a[0]) * L) / len), gaRd(a[1] + ((b[1] - a[1]) * L) / len)]; this._gaSet(pts); D.pc = (i + 1) % n; D.ecken = true; this._render();
  }
  _gaZoom(f, qx, qy) {
    const base = gaVB(this._gaPl(), 8), v = this._gaV || (this._gaV = { z: 1, px: 0, py: 0 }), vb0 = this._gaVb(), z1 = Math.min(40, Math.max(1, v.z * f));
    if (z1 === v.z) return;
    const w1 = base[2] / z1, h1 = base[3] / z1;
    if (qx === undefined || qx === null) { qx = vb0[0] + vb0[2] / 2; qy = vb0[1] + vb0[3] / 2; }
    const ox = qx - (qx - vb0[0]) * (w1 / vb0[2]), oy = qy - (qy - vb0[1]) * (h1 / vb0[3]);
    v.z = z1; v.px = ox + w1 / 2 - (base[0] + base[2] / 2); v.py = oy + h1 / 2 - (base[1] + base[3] / 2);
    this._gaRedraw();
  }
  _gaWheel(e) {
    const D = this._gaDr, svg = this.shadowRoot && this.shadowRoot.querySelector(".gasv"); if (!D || !svg || !e.target || !svg.contains || !svg.contains(e.target)) return;
    e.preventDefault();
    const m = svg.getScreenCTM && svg.getScreenCTM(); let q = [undefined, undefined];
    if (m && svg.createSVGPoint) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const r = pt.matrixTransform(m.inverse()); q = [r.x, r.y]; }
    this._gaZoom(e.deltaY < 0 ? 1.25 : 0.8, q[0], q[1]);
  }
  /* Zwei Finger (Tablet, Handy): Zusammenziehen und Spreizen zoomt, beide Finger zusammen bewegt verschiebt die Ansicht. Ein einzelner Finger zeichnet wie bisher. */
  _gaMulti(e, kind) {
    const P = this._gaPtrs || (this._gaPtrs = new Map()), svg = this.shadowRoot && this.shadowRoot.querySelector(".gasv"), id = e.pointerId;
    if (kind === "d") {
      if (!svg || !e.target || !svg.contains || !svg.contains(e.target) || e.pointerType === "mouse") return false;
      P.set(id, { x: e.clientX, y: e.clientY, pin: false });
      if (P.size < 2) return false;
      e.preventDefault(); try { svg.setPointerCapture(id); } catch (_) { /* egal */ }
      const f = [...P.values()].slice(0, 2), r = svg.getBoundingClientRect(), vb = this._gaVb(), v = this._gaV || (this._gaV = { z: 1, px: 0, py: 0 }), mx = (f[0].x + f[1].x) / 2, my = (f[0].y + f[1].y) / 2;
      for (const q of P.values()) q.pin = true;
      const D = this._gaDr; D.guides = []; D.dot = null; this._gaDrag = null;
      this._gaPinch = { d0: Math.max(8, Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y)), z0: v.z, wx: vb[0] + ((mx - r.left) / (r.width || 1)) * vb[2], wy: vb[1] + ((my - r.top) / (r.height || 1)) * vb[3] };
      return true;
    }
    const t = P.get(id);
    if (kind === "m") {
      if (!t) return false;
      t.x = e.clientX; t.y = e.clientY;
      const pn = this._gaPinch; if (!pn) return false;
      const f = [...P.values()].filter((q) => q.pin).slice(0, 2); if (f.length < 2) return true;
      e.preventDefault();
      const r = svg.getBoundingClientRect(), base = gaVB(this._gaPl(), 8), v = this._gaV, z1 = Math.min(40, Math.max(1, pn.z0 * Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) / pn.d0)), w1 = base[2] / z1, h1 = base[3] / z1, mx = (f[0].x + f[1].x) / 2, my = (f[0].y + f[1].y) / 2;
      const x0 = pn.wx - ((mx - r.left) / (r.width || 1)) * w1, y0 = pn.wy - ((my - r.top) / (r.height || 1)) * h1;
      v.z = z1; v.px = x0 + w1 / 2 - (base[0] + base[2] / 2); v.py = y0 + h1 / 2 - (base[1] + base[3] / 2);
      this._gaRedraw(); return true;
    }
    if (kind === "u" || kind === "c") { P.delete(id); if (!t) return false; if (t.pin) { if ([...P.values()].filter((q) => q.pin).length < 2) this._gaPinch = null; return true; } return false; }
    return false;
  }
  /* Vorlagen der Grundstücksform, im Rahmen des bisherigen Grundstücks */
  _gaTpl(k) {
    const D = this._gaDr, b = gaBB(D.plot.pts), x = b.x, y = b.y, w = b.w, d = b.d;
    const T = { rect: gaRect(x, y, x + w, y + d), l: [[x, y], [x + w, y], [x + w, y + d / 2], [x + w / 2, y + d / 2], [x + w / 2, y + d], [x, y + d]], trap: [[x + 0.15 * w, y], [x + 0.85 * w, y], [x + w, y + d], [x, y + d]], tri: [[x, y + d], [x + w / 2, y], [x + w, y + d]] }[k];
    if (!T) return;
    this._gaSnap(); this._gaSet(T); D.pc = null; D.ecken = k !== "rect" && false; D.hint = null; this._render();
  }
  _gaPlRot(deg) {
    const D = this._gaDr, pts = D.plot.pts, b = gaBB(pts), cx = b.x + b.w / 2, cy = b.y + b.d / 2, a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), rot = (px, py) => [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c];
    this._gaSnap(); D.hint = null;
    this._gaSet(pts.map((p) => rot(p[0], p[1])));
    if (D.mit) for (const q of D.pipes) q.pts = q.pts.map((c) => { const r = rot(c[0], c[1]); return [gaRd(r[0]), gaRd(r[1])]; });
    if (D.mit) for (const e of D.els) { const q = rot(e.x + e.w / 2, e.y + e.d / 2); e.x = gaRd(q[0] - e.w / 2); e.y = gaRd(q[1] - e.d / 2); e.a = gaRd((((e.a || 0) + deg) % 360 + 360) % 360); }
    this._render();
  }
  /* Baustein parallel zur nächsten Grundstückskante ausrichten */
  _gaAlign(sel) {
    const pts = this._gaDr.plot.pts, n = pts.length, c = [sel.x + sel.w / 2, sel.y + sel.d / 2]; let best = null;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], d = this._gaDistSeg(c, a, b); if (!best || d < best.d) best = { d, th: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }; }
    if (!best) return;
    const cur = sel.a || 0; let pick = null;
    for (let k = 0; k < 4; k++) { const cand = (((best.th + k * 90) % 360) + 360) % 360, df = Math.abs(((cand - cur + 540) % 360) - 180); if (!pick || df < pick.df) pick = { df, cand }; }
    this._gaSnap(); sel.a = Math.round(pick.cand * 10) / 10 % 360; this._gaClamp(sel); this._render();
  }
  /* ---- Wasserfluss, Leck, Frost, Tag und Nacht (nur Zeichnung, Probelauf mit Beispielwerten) ---- */
  _gaSimV() { return this._gaSim || (this._gaSim = { ...GA_SIM0 }); }
  _gaViewOpts(els, pipes) {
    const fl = gaFluss(els, pipes, this._gaSimV()), sun = this._hass && this._hass.states && this._hass.states["sun.sun"];
    return { pipes, plan: (this._gaSaved && this._gaSaved.plan) || null, st: fl.st, dunkel: gaDunkel(this._gaTagM || "auto", sun, new Date()), psel: this._gaHi || null };
  }
  _gaSimAct(a, k) {
    const m = this._gaSimV();
    if (a === "gaxtag") { this._gaTagM = k; this._render(); return; }
    if (a === "gaxwarn") { this._gaHi = this._gaHi === k ? null : k; this._render(); return; }
    const [n, v] = String(k).split(":");
    if (n === "pumpe" || n === "ventil" || n === "regen") m[n] = v === "1";
    else if (n === "fuell" || n === "temp") m[n] = +v;
    else if (n === "leak") m.leak = v === "" ? null : v;
    this._render();
  }
  _gaSimCard(els, pipes, stueck, zonen) {
    const m = this._gaSimV(), fl = gaFluss(els, pipes, m), tag = this._gaTagM || "auto";
    const seg = (act, items, cur) => `<div class="gaseg" role="group">${items.map(([k, t]) => `<button type="button" class="${String(cur) === String(k) ? "on" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${String(cur) === String(k)}">${t}</button>`).join("")}</div>`;
    const row = (l, b) => `<div class="gast"><span>${l}</span>${b}</div>`;
    const lk = [["leak:", "Aus"]].concat(pipes.slice(0, 6).map((p, i) => ["leak:" + p.id, "L" + (i + 1)]));
    const w = fl.warn.length ? fl.warn.map((x) => `<button type="button" class="gapt" style="width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;cursor:pointer" data-act="gaxwarn" data-k="${x.id}"><i style="background:${x.k === "leck" ? "#fb923c" : "#bfe6fb"}"></i>${x.t}</button>`).join("") : '<div class="mut" style="font-size:.84rem">Keine Warnungen.</div>';
    const wl = fl.warn.length ? `<div class="gawl" role="status"><b>${fl.warn.length}</b><div><span class="gasech" style="margin:0">Warnungen</span>${w}</div></div>` : `<div class="mut" style="font-size:.8rem;margin-bottom:6px" role="status">${w}</div>`;
    const probe = `${row("Pumpe", seg("gaxsim", [["pumpe:1", "An"], ["pumpe:0", "Aus"]], "pumpe:" + (m.pumpe ? 1 : 0)))}${row("Ventile", seg("gaxsim", [["ventil:1", "Auf"], ["ventil:0", "Zu"]], "ventil:" + (m.ventil ? 1 : 0)))}${row("Regen", seg("gaxsim", [["regen:0", "Kein"], ["regen:1", "Regen"]], "regen:" + (m.regen ? 1 : 0)))}
      ${row("Füllstand", seg("gaxsim", [["fuell:10", "10 %"], ["fuell:40", "40 %"], ["fuell:72", "72 %"], ["fuell:100", "100 %"]], "fuell:" + m.fuell))}${row("Außentemperatur", seg("gaxsim", [["temp:-12", "−12"], ["temp:-3", "−3"], ["temp:1", "1"], ["temp:12", "12 °C"]], "temp:" + m.temp))}
      ${pipes.length ? row("Leck an", seg("gaxsim", lk, "leak:" + (m.leak || ""))) : ""}
      <div class="mut" style="font-size:.78rem;margin-top:6px">Der Probelauf ist nur eine Zeichnung. Er schaltet nichts und wird nicht gespeichert.</div>`;
    const tg = `${row("Modus", seg("gaxtag", [["auto", "Auto"], ["tag", "Tag"], ["abend", "Abend"], ["nacht", "Nacht"]], tag))}<div class="mut" style="font-size:.78rem;margin-top:6px">Auto folgt dem Sonnenstand aus Home Assistant (nur lesen), ohne Sonnenstand der Uhr dieses Geräts.</div>`;
    return `${wl}${this._gaAccSec("leit", "Leitungen", stueck, String(pipes.length))}${this._gaAccSec("probe", "Probelauf", probe, "BEISPIELWERTE")}${this._gaAccSec("tag", "Tageszeit", tg)}${this._gaAccSec("zonen", "Zonen", zonen)}`;
  }
  /* ---- Leitungen ---- */
  _gaPipeSnap(p, frei) {
    const D = this._gaDr, q = this._gaSnapPt(p, -1), l = D.pd && D.pd.pts[D.pd.pts.length - 1];
    if (l && !frei) { if (Math.abs(q[0] - l[0]) >= Math.abs(q[1] - l[1])) q[1] = l[1]; else q[0] = l[0]; }
    return q;
  }
  _gaPipeCur() { const D = this._gaDr; return D.pd || (D.sel && String(D.sel).startsWith("p:") ? D.pipes.find((q) => "p:" + q.id === D.sel) : null) || null; }
  _gaPipeDown(portEl, p, frei) {
    const D = this._gaDr;
    if (portEl) {
      const [el, pid] = portEl.dataset.port.split("|"), po = gaPortOf(D.els, el, pid); if (!po) return;
      if (!D.pd) {
        if (gaPortUsed(D.pipes, el, pid)) { this._toast("Dieser Anschluss hat schon eine Leitung"); return; }
        if (D.pipes.length >= GA_MAXPIPE) { this._toast("Es sind höchstens " + GA_MAXPIPE + " Leitungen möglich"); return; }
        D.pd = { art: po.arts[0], dn: 25, lage: "unten", a: { el, p: pid }, pts: [[po.x, po.y]], cur: null }; D.sel = null; D.info = "Leitung ab " + po.name + ": Punkte setzen oder den zweiten Anschluss antippen"; this._render(); return;
      }
      if (D.pd.a.el === el && D.pd.a.p === pid) { this._toast("Wähle einen anderen Anschluss als Ziel"); return; }
      if (gaPortUsed(D.pipes, el, pid)) { this._toast("Dieser Anschluss hat schon eine Leitung"); return; }
      if (!po.arts.includes(D.pd.art)) { this._toast(po.name + " nimmt keine Leitung der Art " + GA_ARTEN[D.pd.art][0] + " auf"); return; }
      if (gaPipeLen(D.pd.pts.concat([[po.x, po.y]])) < GA_MINLEN) { this._toast("Die Leitung ist kürzer als 0,3 m"); return; }
      this._gaPipeFinish({ el, p: pid }, [po.x, po.y]); return;
    }
    if (D.pd && p) {
      if (D.pd.pts.length >= GA_MAXPT - 1) { this._toast("Eine Leitung hat höchstens " + GA_MAXPT + " Punkte"); return; }
      const q = this._gaPipeSnap(p, frei), l = D.pd.pts[D.pd.pts.length - 1];
      if (Math.abs(q[0] - l[0]) < 1e-9 && Math.abs(q[1] - l[1]) < 1e-9) return;
      D.pd.pts.push(q); D.pd.cur = null; this._render();
    }
  }
  _gaPipeFinish(b, pos) {
    const D = this._gaDr, pd = D.pd; let id; do { id = "l" + Math.floor(Math.random() * 1e9).toString(36); } while (D.pipes.some((q) => q.id === id));
    this._gaSnap(); const pts = pd.pts.map((q) => [gaRd(q[0]), gaRd(q[1])]); if (pos) pts.push([gaRd(pos[0]), gaRd(pos[1])]);
    D.pipes.push({ id, art: pd.art, dn: pd.dn, lage: pd.lage, kr: pd.kr || "auto", pts, a: pd.a, b }); D.pd = null; D.tool = "w"; D.sel = "p:" + id; D.pq = null; D.info = ""; this._render();
  }
  _gaPipeAct(a, k) {
    const D = this._gaDr, c = this._gaPipeCur();
    if (a === "gaxpcancel") { D.pd = null; D.info = ""; this._render(); return true; }
    if (a === "gaxpback") { if (D.pd && D.pd.pts.length > 1) { D.pd.pts.pop(); D.pd.cur = null; this._render(); } return true; }
    if (a === "gaxpend") {
      if (!D.pd) return true;
      if (gaPipeLen(D.pd.pts) < GA_MINLEN) { this._toast("Die Leitung ist kürzer als 0,3 m. Setze weitere Punkte."); return true; }
      this._gaPipeFinish(null, null); return true;
    }
    if (!c) return true;
    if (a === "gaxpart") {
      const ends = D.pd ? [D.pd.a] : [c.a, c.b].filter(Boolean);
      for (const x of ends) { const po = gaPortOf(D.els, x.el, x.p); if (po && !po.arts.includes(k)) { this._toast(po.name + " nimmt keine Leitung der Art " + GA_ARTEN[k][0] + " auf"); return true; } }
      if (!D.pd) this._gaSnap(); c.art = k; this._render(); return true;
    }
    if (a === "gaxpdn") { if (!D.pd) this._gaSnap(); c.dn = +k; this._render(); return true; }
    if (a === "gaxplage") { if (!D.pd) this._gaSnap(); c.lage = k; this._render(); return true; }
    if (a === "gaxpkr") { if (!D.pd) this._gaSnap(); c.kr = k; this._render(); return true; }
    if (a === "gaxpdel" && !D.pd) { this._gaSnap(); D.pipes = D.pipes.filter((q) => q !== c); D.sel = null; D.pq = null; this._render(); return true; }
    if (a === "gaxpqdel" && !D.pd) { if (D.pq && D.pq > 0 && D.pq < c.pts.length - 1) { this._gaSnap(); c.pts = gaPipePts(c, D.els); c.pts.splice(D.pq, 1); D.pq = null; this._render(); } return true; }
    return true;
  }
  _gaPipePanel(D) {
    const c = this._gaPipeCur(), F = gaFm;
    if (!c) return `<div class="gast"><b style="font-size:1rem">Leitung</b></div><div class="mut" style="font-size:.84rem;margin-top:6px">Tippe einen freien Anschluss (Ring) an, setze Knickpunkte und tippe zum Schluss einen zweiten Anschluss an. Offene Ringe sind frei, gefüllte belegt. Gestrichelte Ringe liegen auf der abgewandten Seite eines Bausteins.</div>`;
    const draft = !!D.pd, ends = draft ? [D.pd.a] : [c.a, c.b].filter(Boolean);
    const ok = (k) => ends.every((x) => { const po = gaPortOf(D.els, x.el, x.p); return !po || po.arts.includes(k); });
    const row = (lbl, act, items, cur) => `<div class="gast"><span>${lbl}</span><div class="gaseg" role="group" aria-label="${lbl}">${items.map(([k, t, en]) => `<button type="button" class="${String(cur) === String(k) ? "on" : ""}" ${en === false ? "disabled" : ""} data-act="${act}" data-k="${k}" aria-pressed="${String(cur) === String(k)}">${t}</button>`).join("")}</div></div>`;
    const pts = draft ? D.pd.pts : gaPipePts(c, D.els), fe = draft ? [] : gaPipeFehler(c, D.els);
    return `<div class="gast"><b style="font-size:1rem">${draft ? "Leitung ziehen" : "Leitung"}</b><span style="margin-left:auto">${F(Math.round(gaPipeLen(pts) * 100) / 100)} m</span></div>
      ${row("Art", "gaxpart", Object.keys(GA_ARTEN).map((k) => [k, GA_ARTEN[k][0], ok(k)]), c.art)}${row("Nennweite", "gaxpdn", GA_DN.map((n) => [n, "DN " + n]), c.dn)}${row("Lage", "gaxplage", [["unten", "Unter der Erde"], ["oben", "Oberirdisch"]], c.lage)}${row("Kreuzung", "gaxpkr", GA_KREUZ.map(([k, t]) => [k, t]), c.kr || "auto")}
      ${fe.length ? `<div class="gawarn">${fe.join(" · ")}</div>` : ""}
      <div class="gast">${draft ? `<button type="button" class="gab pri" data-act="gaxpend">Ende offen lassen</button><button type="button" class="gab" data-act="gaxpback" ${D.pd.pts.length > 1 ? "" : "disabled"}>Letzter Punkt zurück</button><button type="button" class="gab" data-act="gaxpcancel">Abbrechen</button>` : `<button type="button" class="gab" data-act="gaxpqdel" ${D.pq > 0 && D.pq < c.pts.length - 1 ? "" : "disabled"}>Punkt löschen</button><button type="button" class="gab" data-act="gaxpdel">Leitung löschen</button>`}</div>
      <div class="mut" style="font-size:.78rem;margin-top:6px">${draft ? "Rechtwinklig ist Standard, mit Umschalt geht jeder Winkel." : "Ziehe weiße Punkte, tippe auf ein Plus für einen neuen Punkt."}</div>`;
  }
  _gaKreuzHinweis(pipes, els) {
    const ks = gaKreuzungen(pipes, els), bad = ks.filter((k) => !k.ueber).length;
    return ks.length ? `<div class="gapt" style="margin-top:6px"><span style="margin-left:0">${ks.length} ${ks.length === 1 ? "Kreuzung" : "Kreuzungen"}${bad ? ' · <b style="color:#fb923c">' + bad + " ohne Brücke</b>" : " · alle mit Brücke oder tiefer"}</span></div>` : "";
  }
  /* Prüfung: Kreuzungen im Entwurf, ungelöste mit Ort */
  _gaKreuzCard(D) {
    const ks = gaKreuzungen(D.pipes, D.els); if (!ks.length) return "";
    const bad = ks.filter((k) => !k.ueber), F = gaFm;
    return `<div class="gasec"><div class="gasech"><span>Kreuzungen</span><span class="gatag">${ks.length}</span></div><div>${bad.length ? bad.map((k) => `<div class="gawarn">Kreuzung ohne Lösung bei ${F(k.x)} / ${F(k.y)} m. Stelle bei einer der beiden Leitungen „Kreuzung“ auf Automatisch, Brücke oder Tiefer.</div>`).join("") : '<div class="mut" style="font-size:.84rem">Alle Kreuzungen sind gelöst: oberirdisch geht eine Leitung in einem Bogen drüber, unterirdisch tiefer.</div>'}</div></div>`;
  }
  /* Karte Planbild (Bearbeiten): Bild wählen, Maßstab, Deckkraft, Drehen, Sperren */
  _gaPlanCard(D) {
    const pl = D.plan, F = gaFm, ps = D.ps;
    const seg2 = (act, items, cur) => `<div class="gaseg" role="group">${items.map(([k, t]) => `<button type="button" class="${String(cur) === String(k) ? "on" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${String(cur) === String(k)}">${t}</button>`).join("")}</div>`;
    let h = `<input type="file" accept="image/*" data-gapf="1" style="display:none"><div class="gast"><button type="button" class="gab pri" data-act="gaxbfile">${pl ? "Anderes Bild" : "Bild wählen"}</button>${pl ? '<button type="button" class="gab" data-act="gaxbclr">Entfernen</button>' : ""}</div>`;
    if (!pl) return `<div class="gasec" style="border:0;padding-top:0"><div>${h}<div class="mut" style="font-size:.78rem;margin-top:6px">Ein Foto oder eine Zeichnung liegt halbtransparent unter dem Garten, zum Nachzeichnen. Es wird verkleinert und mit dem Garten gespeichert.</div></div></div>`;
    h += `<div class="gast"><span>Breite</span><b>${F(pl.w)} m</b><span style="margin-left:auto">Höhe</span><b>${F(Math.round(pl.w * pl.r * 100) / 100)} m</b></div>
      <div class="gast"><button type="button" class="gab ${D.pm ? "pri" : ""}" data-act="gaxbm" ${pl.lock ? "disabled" : ""}>Verschieben</button><button type="button" class="gab ${ps ? "pri" : ""}" data-act="gaxbs">Maßstab</button><button type="button" class="gab ${pl.lock ? "pri" : ""}" data-act="gaxblock">Sperren</button><button type="button" class="gab ${pl.ue ? "pri" : ""}" data-act="gaxbue">${pl.ue ? "Über Bausteinen" : "Unter Bausteinen"}</button></div>
      <div class="gast"><span>Deckkraft</span>${seg2("gaxbop", [[0.2, "20"], [0.4, "40"], [0.55, "55"], [0.75, "75"], [1, "100"]], pl.op)}</div>
      <div class="gast"><span>Drehen</span>${[["-15", "−15"], ["-1", "−1"]].map(([k, t]) => `<button type="button" class="gab" data-act="gaxbrot" data-k="${k}">${t}</button>`).join("")}<b>${F(pl.rot || 0)}°</b>${[["1", "+1"], ["15", "+15"]].map(([k, t]) => `<button type="button" class="gab" data-act="gaxbrot" data-k="${k}">${t}</button>`).join("")}</div>`;
    if (ps) h += `<div class="gast"><span>${ps.length < 2 ? "Setze Punkt " + (ps.length ? "B" : "A") + " in der Szene" : "Länge A–B"}</span>${ps.length === 2 ? `<input type="text" inputmode="decimal" data-gapl="1" placeholder="m" style="width:5.5rem"><button type="button" class="gab pri" data-act="gaxbapply">Übernehmen</button>` : ""}</div>`;
    return `<div class="gasec" style="border:0;padding-top:0"><div>${h}<div class="mut" style="font-size:.78rem;margin-top:6px">Der Plan ist nur eine Hilfe zum Nachzeichnen. Er ändert keine Bausteine.</div></div></div>`;
  }
  _gaPlanAct(a, k) {
    const D = this._gaDr, pl = D.plan;
    if (a === "gaxbfile") { const f = this.shadowRoot.querySelector("[data-gapf]"); if (f) f.click(); return; }
    if (a === "gaxbclr") { this._gaSnap(); D.plan = null; D.pm = false; D.ps = null; this._render(); return; }
    if (!pl) return;
    if (a === "gaxbm") { D.pm = !D.pm; D.ps = null; D.tool = "w"; D.info = D.pm ? "Plan mit Finger oder Maus verschieben" : ""; this._render(); return; }
    if (a === "gaxbs") { D.ps = D.ps ? null : []; D.pm = false; D.tool = "w"; D.info = D.ps ? "Zwei Punkte auf eine bekannte Strecke setzen" : ""; this._render(); return; }
    if (a === "gaxblock") { this._gaSnap(); pl.lock = !pl.lock; if (pl.lock) D.pm = false; this._render(); return; }
    if (a === "gaxbue") { this._gaSnap(); pl.ue = !pl.ue; this._render(); return; }
    if (a === "gaxbop") { this._gaSnap(); pl.op = +k; this._render(); return; }
    if (a === "gaxbrot") { if (pl.lock) return; this._gaSnap(); let r = (pl.rot || 0) + +k; r = ((((r + 180) % 360) + 360) % 360) - 180; pl.rot = Math.round(r * 100) / 100; this._render(); return; }
    if (a === "gaxbapply") {
      const inp = this.shadowRoot.querySelector("[data-gapl]"), L = inp ? parseFloat(String(inp.value).replace(",", ".")) : NaN, ps = D.ps;
      if (!ps || ps.length < 2) return;
      const n = gaPlanMass(pl, ps[0], ps[1], L);
      if (!n) { this._toast("Bitte eine Länge zwischen 0,1 und 500 m eingeben. Die Breite des Plans muss danach 1 bis 200 m sein"); return; }
      this._gaSnap(); D.plan = n; D.ps = null; D.info = ""; this._render();
    }
  }
  /* Bild laden: auf höchstens 1600 Pixel verkleinern und als JPEG so lange schärfen, bis es unter dem Limit liegt */
  _gaPlanLoad(file) {
    const D = this._gaDr; if (!D || !file) return;
    if (!/^image\//.test(file.type || "")) { this._toast("Bitte ein Bild wählen"); return; }
    const fr = new FileReader();
    fr.onerror = () => this._toast("Das Bild konnte nicht gelesen werden");
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => this._toast("Das Bild konnte nicht geöffnet werden");
      im.onload = () => {
        const W0 = im.naturalWidth || im.width, H0 = im.naturalHeight || im.height; if (!(W0 > 0 && H0 > 0)) { this._toast("Das Bild ist leer"); return; }
        let mx = 1600, q = 0.8, url = "";
        for (let i = 0; i < 12; i++) {
          const k = Math.min(1, mx / Math.max(W0, H0)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W0 * k)); c.height = Math.max(1, Math.round(H0 * k));
          const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          url = c.toDataURL("image/jpeg", q);
          if (url.length <= GA_PLAN_MAX - 1000) break;
          if (q > 0.5) q -= 0.15; else mx = Math.round(mx * 0.8);
        }
        if (!url || url.length > GA_PLAN_MAX) { this._toast("Das Bild ist zu groß, auch verkleinert"); return; }
        const bb = gaBB(D.plot.pts), w = Math.min(200, Math.max(1, gaRd(Math.max(bb.w, 5))));
        this._gaSnap(); D.planImg = url; D.plan = { img: url, x: gaRd(bb.x + bb.w / 2), y: gaRd(bb.y + bb.d / 2), w, r: Math.round((H0 / W0) * 1000) / 1000, rot: 0, op: 0.55, lock: false, ue: false }; D.ps = []; D.pm = false; D.info = "Maßstab setzen: zwei Punkte auf eine bekannte Strecke"; this._render();
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  _gaStueckCard(pipes, els) {
    const st = gaStueck(pipes, els), ks = Object.keys(GA_ARTEN).filter((k) => st[k]);
    return `<div style="margin-top:2px">${ks.length ? ks.map((k) => `<div class="gapt"><i style="background:${GA_ARTEN[k][1]}"></i>${GA_ARTEN[k][0]} · ${st[k].n}<span>${gaFm(Math.round(st[k].l * 10) / 10)} m${st[k].off ? " · " + st[k].off + " offen" : ""}</span></div>`).join("") + this._gaKreuzHinweis(pipes, els) : '<div class="mut" style="font-size:.84rem">Noch keine Leitungen. Mit „Bearbeiten“ und dem Werkzeug „Leitung“ ziehst du welche. Sie schalten nichts.</div>'}</div>`;
  }
  /* Symbole und Bausteine der neuen Menü-Optik (Build 9: ruhiger, ein Reiter nach dem anderen) */
  _gaIco(k, s) {
    const P = { sel: '<path d="M5 3l12 8-5.5 1.2L9 18z"/>', pipe: '<path d="M3 15h6v-8h8"/><circle cx="3" cy="15" r="1.6"/><circle cx="17" cy="7" r="1.6"/>', mess: '<path d="M3 14L14 3l3 3L6 17z"/><path d="M7 10l2 2M10 7l2 2"/>', hand: '<path d="M7 10V4.5a1.2 1.2 0 012.4 0V9m0-1.5a1.2 1.2 0 012.4 0V9m0-.8a1.2 1.2 0 012.4 0V13a5 5 0 01-5 5h-.4a5 5 0 01-4-2L3 12.5a1.2 1.2 0 012-1.2L7 13"/>', undo: '<path d="M7 5L3 9l4 4"/><path d="M3 9h8a5 5 0 010 10H8"/>', redo: '<path d="M13 5l4 4-4 4"/><path d="M17 9H9a5 5 0 000 10h3"/>', x: '<path d="M5 5l10 10M15 5L5 15"/>', plus: '<path d="M10 4v12M4 10h12"/>', minus: '<path d="M4 10h12"/>', fit: '<path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>', more: '<circle cx="4" cy="10" r="1.4"/><circle cx="10" cy="10" r="1.4"/><circle cx="16" cy="10" r="1.4"/>', grid: '<path d="M3 3h14v14H3zM3 8h14M3 13h14M8 3v14M13 3v14"/>', build: '<path d="M3 17V9l7-6 7 6v8z"/><path d="M8 17v-5h4v5"/>', obj: '<rect x="3" y="3" width="14" height="14" rx="3"/><path d="M7 10h6M10 7v6"/>', plan: '<rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.5" cy="8.5" r="1.4"/><path d="M3 14l4-3 3 2 3-3 4 3"/>', wave: '<path d="M3 8c2-2 3 2 5 0s3 2 5 0 3 2 4 0M3 13c2-2 3 2 5 0s3 2 5 0 3 2 4 0"/>' };
    return `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ""}</svg>`;
  }
  _gaIb(act, ico, label, o) { o = o || {}; return `<button type="button" class="gaib ${o.on ? "on" : ""}" data-act="${act}" ${o.k !== undefined ? `data-k="${o.k}"` : ""} aria-label="${label}" title="${label}" ${o.on !== undefined ? `aria-pressed="${!!o.on}"` : ""} ${o.dis ? "disabled" : ""}>${this._gaIco(ico, 18)}</button>`; }
  _gaTabsBar(D, bad) {
    const T = [["bauen", "build", "Bauen", 0], ["auswahl", "obj", "Auswahl", 0], ["leitungen", "wave", "Leitungen", bad], ["plan", "plan", "Plan", 0]];
    return `<div class="gatabs" role="tablist">${T.map(([k, i, t, b]) => `<button type="button" role="tab" class="${D.tab === k ? "on" : ""}" aria-selected="${D.tab === k}" data-act="gaxtab" data-k="${k}">${this._gaIco(i, 17)}<span>${t}</span>${b ? `<em>${b}</em>` : ""}</button>`).join("")}</div>`;
  }
  _gaKacheln(D) {
    const G = [["Wasser", ["zisterne", "pumpe", "ventil", "verteiler", "regner", "tropfbeet"]], ["Garten", ["haus", "hochbeet", "gewaechshaus", "obstbaum"]], ["Technik", ["sensor"]]];
    const used = G.flatMap((g) => g[1]), rest = Object.keys(GA_T).filter((t) => !used.includes(t)); if (rest.length) G.push(["Sonstiges", rest]);
    const col = { zisterne: "#38bdf8", pumpe: "#a78bfa", ventil: "#2dd4bf", verteiler: "#14b8a6", regner: "#60a5fa", tropfbeet: "#34d399", haus: "#e9d5a6", hochbeet: "#b7835a", gewaechshaus: "#99f6e4", obstbaum: "#86efac", sensor: "#fbbf24" };
    return G.map(([n, ts]) => { const ts2 = ts.filter((t) => GA_T[t]); if (!ts2.length) return ""; const cl = !!D.cg[n]; return `<div class="gagrp"><button type="button" class="gagh" data-act="gaxgrp" data-k="${n}" aria-expanded="${!cl}"><span>${n}</span><span>${cl ? "▸" : "▾"}</span></button>${cl ? "" : `<div class="gatiles">${ts2.map((t) => `<button type="button" class="gatile" data-act="gaxadd" data-k="${t}"><i style="--c:${col[t] || "#94a3b8"}"></i><span>${GA_T[t].n}</span></button>`).join("")}</div>`}</div>`; }).join("");
  }
  _gaAccSec(key, title, inner, tag) {
    const A = this._gaAcc || (this._gaAcc = {}), open = !!A[key];
    return `<div class="gaacc" data-open="${open ? 1 : 0}"><button type="button" class="gagh" data-act="gaxacc" data-k="${key}" aria-expanded="${open}"><span>${title}${tag ? ` <b class="gatag">${tag}</b>` : ""}</span><span>${open ? "▾" : "▸"}</span></button><div class="gaacb">${inner}</div></div>`;
  }
  _gaPage() {
    this._gaLoad();
    const sv = this._gaSaved, D = this._gaDr, adm = this._admin(), edit = !!D, els = this._gaEls(), plot = this._gaPl();
    const eb = ["top", "all", "under"].includes(this._gaEb) ? this._gaEb : "all", gl = !!this._gaGlas, dyn = !!els;
    const Z = [["1", "#a78bfa", "Hochbeete", "bereit · nächster Lauf 06:30", 0], ["2", "#2dd4bf", "Gewächshaus", "läuft · 04:12 · 6,2 l/min", 1], ["3", "#38bdf8", "Rasen & Obstbaum", "läuft · 11:40 · 14 l/min", 1], ["4", "#f472b6", "Gemüsebeet", "bereit · nächster Lauf 07:00", 0]];
    const seg = [["top", "Oben"], ["all", "Beides"], ["under", "Unten"]].map(([k, t]) => `<button type="button" class="${eb === k ? "on" : ""}" data-act="gaxeb" data-k="${k}" aria-pressed="${eb === k}">${t}</button>`).join("");
    const zr = dyn
      ? [1, 2, 3, 4].map((n) => { const c = els.filter((e) => e.z === n).length; return `<div class="gazr" style="--a:${GA_ZC[n]}"><div class="zb">Z${n}</div><div><b>Zone ${n}</b><span class="s">${c} ${c === 1 ? "Baustein" : "Bausteine"}</span></div></div>`; }).join("")
      : Z.map(([n, c, t, s, on]) => `<div class="gazr" style="--a:${c}"><div class="zb">Z${n}</div><div><b>${t.replace("&", "&amp;")}</b><span class="s">${s}</span></div><div class="sw2 ${on ? "on" : ""}" role="img" aria-label="${on ? "an" : "aus"}, gesperrt"></div></div>`).join("");
    const glas = gl && !dyn ? `<div class="card gabox"><div class="gahd"><h2>${ic("drop", 18)}Wasserglas</h2><span class="gatag">BEISPIEL</span></div>
      <div class="gagl" style="margin-top:8px"><svg viewBox="0 -30 260 230" role="img" aria-label="Wasserglas-Zisterne, 72 Prozent gefüllt">${GA_TANK}</svg><div><div class="pc">72<small> %</small></div><div class="mut" style="font-size:.82rem;margin:4px 0 8px">2.300 von 3.200 l · Beispielwert</div>
      <div class="gapt"><i style="background:#38bdf8"></i>Zulauf · Regenwasser<span>fließt</span></div><div class="gapt"><i style="background:#2dd4bf"></i>Entnahme · Pumpe<span>läuft</span></div><div class="gapt"><i style="background:#fb923c"></i>Überlauf<span>trocken</span></div></div></div></div>` : "";
    /* Werkzeugleiste und rechte Spalte im Bearbeiten-Modus */
    let bar = "", side = "", ovl = "";
    if (edit) {
      const F = (v) => gaFm(v), pts = D.plot.pts, fe = gaPlotFehler(pts), bad = !!fe || D.els.some((e) => gaKonflikt(D.els, e, D.plot)), sel = D.els.find((e) => e.id === D.sel), rect = gaIsRect(pts), tool = D.tool || "w", gc = this._gaGridChoice();
      const tg = (act, on, t) => `<button type="button" class="gab ${on ? "pri" : ""}" data-act="${act}" aria-pressed="${!!on}">${t}</button>`;
      const grid = [["auto", "Auto"], ["1", "1 m"], ["0.5", "0,5 m"], ["0.1", "10 cm"], ["0.05", "5 cm"], ["aus", "Aus"]].map(([k, t]) => `<button type="button" class="${gc === k ? "on" : ""}" data-act="gaxgrid" data-k="${k}" aria-pressed="${gc === k}">${t}</button>`).join("");
            const fl = Math.round(gaFlaeche(pts) * 100) / 100;
      const pop = (D.menu ? `<div class="gapop gapop-r" role="menu"><button type="button" class="gab" data-act="gaxreset">Beispielgarten laden</button><button type="button" class="gab" data-act="gaxzoom" data-k="0">Alles zeigen</button></div>` : "");
      bar = `<div class="gatb">${this._gaIb("gaxcancel", "x", "Abbrechen")}${this._gaIb("gaxundo", "undo", "Rückgängig", { dis: !D.hist.length })}${this._gaIb("gaxredo", "redo", "Wiederholen", { dis: !D.fut.length })}<span class="gatt">Garten bearbeiten</span><span style="flex:1"></span><span class="gapw">${this._gaIb("gaxmore", "more", "Mehr", { on: !!D.menu })}${pop}</span><button type="button" class="gab pri" data-act="gaxok" ${bad ? "disabled" : ""}>Fertig</button></div>
        ${fe ? `<div class="gawarn">${fe.msg}</div>` : D.els.some((e) => gaKonflikt(D.els, e, D.plot)) ? '<div class="gawarn">Ein Baustein überschneidet sich oder liegt außerhalb des Grundstücks (rot). Verschiebe ihn, dann geht „Fertig“.</div>' : ""}${D.hint ? `<div class="gawarn">${D.hint}</div>` : ""}
        <div class="gasum">Grundstück ${rect ? F(D.plot.w) + " × " + F(D.plot.d) + " m · " : ""}${F(fl)} m² · Umfang ${F(Math.round(gaUmfang(pts) * 100) / 100)} m</div><div class="gainfo mut" style="font-size:.8rem;min-height:1.2em" aria-live="polite">${D.info || ""}</div>`;
      const rp = D.rp ? `<div class="gapop gapop-u" role="dialog" aria-label="Raster"><div class="gaseg" role="group" aria-label="Raster">${grid}</div><div style="display:flex;gap:6px;margin-top:8px">${tg("gaxfang", this._gaOn("fang"), "Fangen")}${tg("gaxhilf", this._gaOn("hilf"), "Hilfslinien")}</div></div>` : "";
      ovl = `<div class="garail" role="toolbar" aria-label="Werkzeug">${[["w", "sel", "Wählen"], ["l", "pipe", "Leitung"], ["m", "mess", "Messen"], ["h", "hand", "Hand"]].map(([k, i, t]) => this._gaIb("gaxtool", i, t, { k, on: tool === k })).join("")}</div><div class="gazoom">${rp}${this._gaIb("gaxzoom", "minus", "Verkleinern", { k: "-" })}${this._gaIb("gaxzoom", "plus", "Vergrößern", { k: "+" })}${this._gaIb("gaxzoom", "fit", "Alles zeigen", { k: "0" })}${this._gaIb("gaxrp", "grid", "Raster", { on: !!D.rp })}</div>`;
      const st = (lbl, key) => `<div class="gast"><span>${lbl}</span><button type="button" class="gab" data-act="gaxdim" data-k="${key}-" aria-label="${lbl} kleiner">−</button><b>${String(sel[key]).replace(".", ",")} m</b><button type="button" class="gab" data-act="gaxdim" data-k="${key}+" aria-label="${lbl} größer">+</button></div>`;
      const sp = (lbl, key, val) => `<div class="gast"><span>${lbl}</span><button type="button" class="gab" data-act="gaxpl" data-k="${key}-" aria-label="${lbl} kleiner">−</button><b>${F(val)} m</b><button type="button" class="gab" data-act="gaxpl" data-k="${key}+" aria-label="${lbl} größer">+</button></div>`;
      const eckenMode = !rect || D.ecken, pcv = D.pc !== null && D.pc !== undefined && pts[D.pc] ? D.pc : null;
      const pp = D.sel === "plot" ? `<div class="gast"><b style="font-size:1rem">Grundstück</b><span style="margin-left:auto">${F(fl)} m²</span></div>
        <div class="gast"><span>Form</span>${[["rect", "Rechteck"], ["l", "L-Form"], ["trap", "Trapez"], ["tri", "Dreieck"]].map(([k, t]) => `<button type="button" class="gab" data-act="gaxtpl" data-k="${k}">${t}</button>`).join("")}</div>
        ${rect && !D.ecken ? sp("Breite", "w", D.plot.w) + sp("Tiefe", "d", D.plot.d) : `<div class="gast"><span>${pts.length} Ecken</span><span class="mut" style="font-size:.8rem">Plus auf der Kante fügt eine Ecke hinzu.</span></div>`}
        ${rect ? `<div class="gast">${tg("gaxecken", D.ecken, "Ecken bearbeiten")}</div>` : ""}
        ${eckenMode && pcv !== null ? `<div class="gast"><span>Ecke ${pcv + 1}</span><b>${F(pts[pcv][0])} / ${F(pts[pcv][1])} m</b><span>${F(Math.round(gaInnenwinkel(pts, pcv) * 10) / 10)}°</span></div><div class="gast"><button type="button" class="gab" data-act="gaxcdel" ${pts.length > GA_ECKEN[0] ? "" : "disabled"}>Ecke löschen</button></div>` : eckenMode ? '<div class="mut" style="font-size:.8rem">Tippe eine Ecke an, um sie zu wählen.</div>' : ""}
        ${sp("Lage x", "x", D.plot.x)}${sp("Lage y", "y", D.plot.y)}
        <div class="gast"><span>Drehen</span>${[["-15", "−15°"], ["-1", "−1°"], ["1", "+1°"], ["15", "+15°"]].map(([k, t]) => `<button type="button" class="gab" data-act="gaxprot" data-k="${k}">${t}</button>`).join("")}</div>
        <div class="gast"><button type="button" class="gab ${D.mit ? "pri" : ""}" data-act="gaxmit" aria-pressed="${!!D.mit}">Inhalt mitnehmen: ${D.mit ? "an" : "aus"}</button></div>
        <div class="mut" style="font-size:.78rem;margin-top:6px">Ziehe Ecken oder Griffe, oder das Grundstück selbst. Tippe eine Kantenlänge an, um sie einzutippen. Mit Umschalt kehrt sich „Inhalt mitnehmen“ um. Zwischen 5 × 5 und 60 × 40 m, 25 bis 2.400 m².</div>` : "";
      const ang = sel ? gaRd(sel.a || 0) : 0, selPipe = D.sel && String(D.sel).startsWith("p:") ? D.pipes.find((q) => "p:" + q.id === D.sel) : null;
      const props = tool === "m" ? `<div class="gast"><b style="font-size:1rem">Messen</b></div><div class="gainfo2" style="font-size:1.05rem;font-weight:700;color:#38bdf8;margin:6px 0">${this._gaMessInfo()}</div><div class="gast"><button type="button" class="gab" data-act="gaxmclose" ${(D.mess || []).length > 2 ? "" : "disabled"}>${D.messZu ? "Öffnen" : "Schließen"}</button><button type="button" class="gab" data-act="gaxmclr" ${(D.mess || []).length ? "" : "disabled"}>Messung löschen</button></div><div class="mut" style="font-size:.78rem">Messungen werden nicht gespeichert.</div>`
        : tool === "h" ? '<div class="mut" style="font-size:.84rem">Ziehe die Szene, um die Ansicht zu verschieben. Zoomen mit Mausrad oder Plus und Minus. Der Garten ändert sich dabei nicht.</div>'
        : tool === "l" ? this._gaPipePanel(D) : selPipe ? this._gaPipePanel(D) : pp ? pp : sel ? `<div class="gast"><b style="font-size:1rem">${GA_T[sel.t].n}</b><span style="margin-left:auto">${F(sel.x)} / ${F(sel.y)} m</span></div>${st("Breite", "w")}${st("Tiefe", "d")}${st("Höhe", "h")}
        <div class="gast"><span>Winkel</span>${[["-15", "−15"], ["-1", "−1"]].map(([k, t]) => `<button type="button" class="gab" data-act="gaxang" data-k="${k}">${t}</button>`).join("")}<b>${F(ang)}°</b>${[["1", "+1"], ["15", "+15"]].map(([k, t]) => `<button type="button" class="gab" data-act="gaxang" data-k="${k}">${t}</button>`).join("")}</div>
        <button type="button" class="gagh" data-act="gaxmo" aria-expanded="${!!D.mo}"><span>Mehr</span><span>${D.mo ? "▾" : "▸"}</span></button>${D.mo ? `<div class="gast"><button type="button" class="gab" data-act="gaxalign">An Kante ausrichten</button><button type="button" class="gab" data-act="gaxrot">Drehen 90°</button></div>
        <div class="gast"><span>Zone</span>${[0, 1, 2, 3, 4].map((n) => `<button type="button" class="gab ${sel.z === n ? "pri" : ""}" data-act="gaxzone" data-k="${n}">${n ? "Z" + n : "–"}</button>`).join("")}</div>` : ""}
        <div class="gast"><button type="button" class="gab" data-act="gaxdel">Löschen</button></div>` : '<div class="mut" style="font-size:.84rem">Tippe einen Baustein in der Szene an, um ihn zu verschieben, zu drehen oder zu ändern. Tippe auf den Boden, um das Grundstück zu ändern.</div>';
      const au = tool === "l" || selPipe ? "leitungen" : tool === "m" || tool === "h" || D.sel ? "auswahl" : null, sig = tool + "|" + (D.sel || "");
      if (D.tsig !== sig) { D.tsig = sig; if (au) D.tab = au; }
      const nbad = gaKreuzungen(D.pipes, D.els).filter((k) => !k.ueber).length, tp = (k, h) => `<div class="gatp" role="tabpanel" ${D.tab === k ? "" : "hidden"}>${h}</div>`;
      const pl = tool === "l" || selPipe ? props : `<div class="mut" style="font-size:.84rem;margin-bottom:6px">Wähle das Werkzeug „Leitung“ links in der Szene, oder tippe eine Leitung an.</div>`;
      side = `<div class="gapanel">${this._gaTabsBar(D, nbad)}<div class="gasheet-b">${tp("bauen", `<div class="gakacheln">${this._gaKacheln(D)}</div><div class="mut" style="font-size:.78rem;margin-top:8px">Antippen setzt den Baustein in die Mitte der Szene.</div>`)}${tp("auswahl", `${D.sel === "plot" || tool !== "w" || !sel ? "" : `<div class="gast" style="border:0"><button type="button" class="gab" data-act="gaxplot">Grundstück</button></div>`}${tool === "l" || selPipe ? '<div class="mut" style="font-size:.84rem">Die Leitung bearbeitest du im Reiter „Leitungen“.</div>' : props}${!D.sel && tool === "w" ? '<div class="gast" style="border:0"><button type="button" class="gab" data-act="gaxplot">Grundstück bearbeiten</button></div>' : ""}`)}${tp("leitungen", `${pl}${this._gaKreuzCard(D)}`)}${tp("plan", this._gaPlanCard(D))}</div></div>`;
    }
    const head = "Garten in 3D";
    const tool = edit ? "" : `<div class="gaseg" role="group" aria-label="Ebene">${seg}</div>${adm && (dyn || sv === null) ? `<button type="button" class="gab" data-act="gaxedit">${ic("pencil", 15)} Bearbeiten</button>` : ""}`;
    const scene = dyn ? gaSzene(els, edit ? D.sel : null, edit, plot, 8, edit ? this._gaOpts() : this._gaViewOpts(els, (sv && sv.pipes) || [])) : GA_SCENE, vb = dyn ? this._gaVb(edit).map((v) => v.toFixed(1)).join(" ") : "0 0 560 480";
    const info = edit ? `<b>Bauen in 3D.</b> Bausteine hinzufügen, per Ziehen verschieben, in jedem Winkel drehen und anpassen. Das Grundstück hat beliebige Ecken und lässt sich verschieben und drehen. Raster, Fangen und Messen helfen beim genauen Zeichnen. Mit dem Werkzeug „Leitung“ verbindest du Anschlüsse mit Glasleitungen. Ein Planbild darunter hilft beim Nachzeichnen. Gespeichert wird erst mit „Fertig“. Es wird nichts geschaltet.`
      : `<b>${dyn ? "Dein Garten." : "Neuaufbau, Build 9."}</b> ${dyn ? "Du kannst ihn mit „Bearbeiten“ umbauen. Es wird nichts geschaltet." : "Du siehst einen Beispielgarten mit Beispielwerten. Es wird nichts geschaltet. Mit „Bearbeiten“ baust du ihn selbst um (nur Administratoren)."}`;
    const n2 = !edit && this._n2GaAn && this._n2GaAn();   /* next2: Hülle der Schablone, Bearbeiten bleibt Werkzeugseite */
    const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${GA_DEFS}</svg>`, banner = `<div class="banner" style="margin:0 0 12px">${ic("info", 18)}<div>${info}</div></div>`;
    const grid = `<div class="gagrid" ${edit ? 'data-edit="1"' : ""}><div class="card gabox">${edit ? "" : `<div class="gahd"><h2>${ic("drop", 18)}${head}</h2><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${tool}</div></div>`}${bar}
        <div class="gascn" data-eb="${eb}" ${edit ? 'data-edit="1"' : ""}><svg class="gasv" viewBox="${vb}" role="img" aria-label="Garten in 3D: ${dyn ? els.length + " Bausteine" : "Beispielgarten mit Haus, Hochbeeten, Gewächshaus, Rasen und Wasserglas-Zisterne"}">${scene}</svg>${ovl}${dyn ? "" : '<button type="button" class="gaglbtn" data-act="gaxglas" aria-label="Wasserglas anzeigen"></button>'}</div>
        <div class="galeg"><span><i></i>oberirdisch</span>${dyn ? "" : '<span><i class="d"></i>unterirdisch</span><span>Tipp auf das Wasserglas zeigt Füllstand und Anschlüsse</span>'}${edit ? "<span>Gestrichelt: Zone</span>" : ""}</div></div>
        <div class="gaside" ${edit ? `data-edit="1" data-sheet="${D.sheet || "mid"}"` : ""}>${edit ? `<button type="button" class="gagrip" data-act="gaxsheet" aria-label="Menü ein- oder ausklappen"></button>${side}` : `<div class="card gabox">${dyn ? this._gaSimCard(els, (sv && sv.pipes) || [], this._gaStueckCard(sv && sv.pipes || [], els), `<div style="margin-top:6px">${zr}</div><div class="mut" style="font-size:.78rem">Zonen bekommen ihre Schalter in einem späteren Build.</div>`) : `<div class="gahd"><h2>Zonen</h2><span class="gatag">BEISPIEL</span></div><div style="margin-top:10px">${zr}</div><div class="mut" style="font-size:.78rem">Die Schalter sind gesperrt.</div>`}</div>${glas ? `<div style="margin-top:12px">${glas}</div>` : ""}`}</div></div>`;
    if (n2) return this._n2GaPage({ defs, grid, els, plot, dyn, sv, adm });
    return `${defs}${banner}${grid}
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>Beta (0.55)</b><br><span class="mut">Neuaufbau, Build 9 · neues Menü, Stand 18.12.2026.</span></div></div>`;
  }
  /* Grundstück per Plus und Minus: Lage in 0,5-m-Schritten (mit oder ohne Inhalt), Größe nur beim Rechteck */
  _gaPlStep(k) {
    const D = this._gaDr, key = k[0], dir = k[1] === "+" ? 1 : -1, pts = D.plot.pts, b = gaBB(pts), bx = this._gaBox(D);
    D.hint = null;
    if (key === "x" || key === "y") {
      const lo = -GA_PPOS - b[key], hi = GA_PPOS - (b[key] + (key === "x" ? b.w : b.d)), dl = gaRd(Math.min(hi, Math.max(lo, dir * 0.5)));
      if (!dl) return;
      this._gaSnap(); this._gaSet(pts.map((p) => (key === "x" ? [p[0] + dl, p[1]] : [p[0], p[1] + dl])));
      if (D.mit) for (const e of D.els) e[key] = gaRd(e[key] + dl);
      if (D.mit) { const i = key === "x" ? 0 : 1; for (const q of D.pipes) q.pts = q.pts.map((c) => { const r = [c[0], c[1]]; r[i] = gaRd(r[i] + dl); return r; }); }
    } else {
      if (!gaIsRect(pts)) { D.hint = "Breite und Tiefe gelten nur für ein Rechteck. Ziehe bei anderen Formen die Ecken."; this._render(); return; }
      const lo = key === "w" ? GA_PMIN[0] : GA_PMIN[1], hi = key === "w" ? GA_PMAX[0] : GA_PMAX[1];
      let nv = Math.min(hi, Math.max(lo, gaRd(b[key] + dir * 0.5)));
      if (bx && dir < 0) { const need = key === "w" ? bx.x1 - b.x : bx.y1 - b.y; if (nv < need) { nv = Math.min(b[key], Math.ceil(need * 100) / 100); D.hint = "Ein Baustein ist im Weg, die Grenze geht nicht weiter."; } }
      this._gaSnap(); this._gaSet(key === "w" ? gaRect(b.x, b.y, b.x + nv, b.y + b.d) : gaRect(b.x, b.y, b.x + b.w, b.y + nv));
    }
    this._render();
  }
  _gaAct(a, b) {
    const D = this._gaDr, k = b.dataset.k;
    if (a === "gaxeb") { this._gaEb = k; this._render(); return; }
    if (a === "gaxsim" || a === "gaxtag" || a === "gaxwarn") { this._gaSimAct(a, k); return; }
    if (a.startsWith("gaxb") && ["gaxbfile", "gaxbclr", "gaxbm", "gaxbs", "gaxblock", "gaxbue", "gaxbop", "gaxbrot", "gaxbapply"].includes(a)) { if (!D) return; this._gaPlanAct(a, k); return; }
    if (a === "gaxacc") { const A = this._gaAcc || (this._gaAcc = {}); A[k] = !A[k]; this._render(); return; }
    if (a === "gaxglas") { this._gaGlas = !this._gaGlas; this._render(); return; }
    if (a === "gaxedit") {
      if (!this._admin()) { this._toast("Bearbeiten dürfen nur Administratoren"); return; }
      const src = this._gaSaved && this._gaSaved.els ? this._gaSaved.els : GA_BEISPIEL, sp = this._gaSaved && this._gaSaved.plot;
      this._gaV = { z: 1, px: 0, py: 0 };
      this._gaDr = { plan: this._gaSaved && this._gaSaved.plan ? { ...this._gaSaved.plan } : null, planImg: this._gaSaved && this._gaSaved.plan ? this._gaSaved.plan.img : null, pm: false, ps: null, pipes: JSON.parse(JSON.stringify((this._gaSaved && this._gaSaved.pipes) || [])), pd: null, pq: null, els: JSON.parse(JSON.stringify(src)), plot: gaPlotMk(sp && sp.pts ? sp.pts : GA_PLOT0.pts), sel: null, hist: [], fut: [], dirty: false, mit: true, hint: null, tool: "w", ecken: false, pc: null, mess: [], messZu: false, guides: [], dot: null, info: "", tab: ["bauen", "auswahl", "leitungen", "plan"].includes(this._gaPrefGet("tab", "bauen")) ? this._gaPrefGet("tab", "bauen") : "bauen", tsig: null, cg: {}, mo: false, menu: false, rp: false }; this._render(); return;
    }
    if (!D) return;
    if (!["gaxmore", "gaxrp", "gaxgrid", "gaxfang", "gaxhilf"].includes(a) && (D.menu || D.rp)) { D.menu = false; D.rp = false; }
    if (a === "gaxsheet") { D.sheet = D.sheet === "min" ? "mid" : "min"; this._render(); return; }
    if (a === "gaxmore") { D.menu = !D.menu; D.rp = false; this._render(); return; }
    if (a === "gaxrp") { D.rp = !D.rp; D.menu = false; this._render(); return; }
    if (a === "gaxtab") { if (["bauen", "auswahl", "leitungen", "plan"].includes(k)) { D.tab = k; this._gaPrefSet("tab", k); this._render(); } return; }
    if (a === "gaxgrp") { D.cg[k] = !D.cg[k]; this._render(); return; }
    if (a === "gaxmo") { D.mo = !D.mo; this._render(); return; }
    const sel = D.els.find((e) => e.id === D.sel);
    if (a === "gaxcancel") { this._gaDr = null; this._gaDrag = null; this._gaV = null; this._render(); return; }
    if (a === "gaxok") {
      if (D.pd) { this._toast("Beende erst die Leitung (Ende offen lassen oder Abbrechen)"); return; }
      if (gaPlotFehler(D.plot.pts) || D.els.some((e) => gaKonflikt(D.els, e, D.plot))) { this._toast("Das Grundstück oder ein Baustein ist noch nicht in Ordnung (rot)"); return; }
      this._hass.callWS({ type: "fenster_heizung/garten_save", els: D.els, plot: { pts: D.plot.pts }, plan: D.plan || null, pipes: D.pipes.map((q) => ({ ...q, kr: q.kr || "auto", pts: gaPipePts(q, D.els).map((c) => [gaRd(c[0]), gaRd(c[1])]) })), ...(this._gaSaved ? { rev: this._gaSaved.rev } : {}) })
        .then((r) => { this._gaSaved = r; this._gaDr = null; this._gaV = null; this._render(); })
        .catch((err) => this._toast("Speichern nicht möglich: " + ((err && err.message) || err)));
      return;
    }
    if (a === "gaxundo" || a === "gaxredo") {
      const from = a === "gaxundo" ? D.hist : D.fut, to = a === "gaxundo" ? D.fut : D.hist;
      if (!from.length) return;
      to.push(this._gaState()); const z = JSON.parse(from.pop()); D.els = z.els; D.plot = z.plot; D.pipes = z.pipes || []; D.plan = z.plan ? { ...z.plan, img: (D.plan && D.plan.img) || D.planImg } : null; if (D.plan && !D.plan.img) D.plan = null; D.ps = null; D.pd = null; D.pq = null; if (D.sel !== "plot" && !D.els.some((e) => e.id === D.sel) && !D.pipes.some((q) => "p:" + q.id === D.sel)) D.sel = null; if (D.pc !== null && !D.plot.pts[D.pc]) D.pc = null; D.hint = null; this._render(); return;
    }
    if (a === "gaxreset") {
      if (!window.confirm("Den Garten auf den Beispielgarten zurücksetzen? Dein gespeicherter Garten wird dabei gelöscht.")) return;
      this._hass.callWS({ type: "fenster_heizung/garten_reset" }).then(() => { this._gaSaved = null; this._gaDr = null; this._gaV = null; this._render(); }).catch((err) => this._toast("Zurücksetzen nicht möglich: " + ((err && err.message) || err)));
      return;
    }
    if (a === "gaxtool") { D.tool = k; if (k !== "l") D.pd = null; D.guides = []; D.dot = null; D.info = k === "m" ? this._gaMessInfo() : ""; this._render(); return; }
    if (a === "gaxzoom") { if (k === "0") { this._gaV = { z: 1, px: 0, py: 0 }; this._gaRedraw(); } else this._gaZoom(k === "+" ? 1.4 : 1 / 1.4); return; }
    if (a === "gaxgrid") { this._gaGridV = k; this._gaPrefSet("grid", k); this._render(); return; }
    if (a === "gaxfang" || a === "gaxhilf") { const key = a === "gaxfang" ? "fang" : "hilf"; this["_gaT_" + key] = !this._gaOn(key); this._gaPrefSet(key, this["_gaT_" + key] ? "1" : "0"); this._render(); return; }
    if (a === "gaxmclr") { D.mess = []; D.messZu = false; D.info = this._gaMessInfo(); this._render(); return; }
    if (a === "gaxmclose") { if ((D.mess || []).length > 2) D.messZu = !D.messZu; D.info = this._gaMessInfo(); this._render(); return; }
    if (a === "gaxadd") {
      if (!GA_T[k]) return;
      if (D.els.length >= GA_MAXEL) { this._toast("Es sind höchstens " + GA_MAXEL + " Bausteine möglich"); return; }
      this._gaSnap();
      let id; do { id = "n" + Math.floor(Math.random() * 1e9).toString(36); } while (D.els.some((e) => e.id === id));
      const s = GA_T[k], [x, y] = gaFrei(D.els, k, D.plot);
      D.els.push({ id, t: k, x, y, w: s.std[0], d: s.std[1], h: s.std[2], a: 0, z: 0 }); D.sel = id; D.tool = "w"; this._render(); return;
    }
    if (a.startsWith("gaxp") && ["gaxpart", "gaxpdn", "gaxplage", "gaxpkr", "gaxpdel", "gaxpqdel", "gaxpend", "gaxpback", "gaxpcancel"].includes(a)) { this._gaPipeAct(a, k); return; }
    if (a === "gaxplot") { D.sel = "plot"; this._render(); return; }
    if (a === "gaxmit") { D.mit = !D.mit; this._render(); return; }
    if (a === "gaxpl") { this._gaPlStep(k); return; }
    if (a === "gaxtpl") { this._gaTpl(k); return; }
    if (a === "gaxecken") { D.ecken = !D.ecken; D.pc = null; this._render(); return; }
    if (a === "gaxcdel") {
      if (D.pc === null || D.pc === undefined || D.plot.pts.length <= GA_ECKEN[0]) return;
      this._gaSnap(); const pts = D.plot.pts; pts.splice(D.pc, 1); this._gaSet(pts); D.pc = null; this._render(); return;
    }
    if (a === "gaxprot") { this._gaPlRot(+k); return; }
    if (!sel) return;
    if (a === "gaxdim") {
      const key = k[0], dir = k[1] === "+" ? 1 : -1, step = key === "h" ? 0.1 : 0.5, old = sel[key];
      this._gaSnap(); sel[key] = gaRd(old + dir * step); this._gaClamp(sel); this._render(); return;
    }
    if (a === "gaxang") { const dl = +k; this._gaSnap(); const v = Math.abs(dl) === 15 ? Math.round(((sel.a || 0) + dl) / 15) * 15 : (sel.a || 0) + dl; sel.a = gaRd((((v % 360) + 360) % 360)); this._gaClamp(sel); this._render(); return; }
    if (a === "gaxalign") { this._gaAlign(sel); return; }
    if (a === "gaxrot") { this._gaSnap(); sel.a = gaRd((((sel.a || 0) + 90) % 360)); this._gaClamp(sel); this._render(); return; }
    if (a === "gaxzone") { this._gaSnap(); sel.z = +k; this._render(); return; }
    if (a === "gaxdel") {
      this._gaSnap(); const n0 = D.pipes.length; D.pipes = D.pipes.filter((q) => ![q.a, q.b].some((x) => x && x.el === sel.id)); D.els = D.els.filter((e) => e.id !== sel.id); D.sel = null;
      if (n0 > D.pipes.length) this._toast((n0 - D.pipes.length) + (n0 - D.pipes.length === 1 ? " Leitung" : " Leitungen") + " mit gelöscht");
      this._render();
    }
  }
