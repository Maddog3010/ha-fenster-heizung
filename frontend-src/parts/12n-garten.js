  /* Modul 10 (Garten & Bewässerung) · Build 2: 3D-Szene und Bauen in 3D. Schaltet nichts. */
  _gaLoad() {
    if (this._gaLd || !this._hass || !this._hass.callWS) return;
    this._gaLd = true;
    this._hass.callWS({ type: "fenster_heizung/garten_get" }).then((r) => { this._gaSaved = r || null; this._render(); }).catch(() => { this._gaSaved = null; });
  }
  _gaEls() { return this._gaDr ? this._gaDr.els : (this._gaSaved && this._gaSaved.els) || null; }
  _gaR1(v) { return Math.round(v * 10) / 10; }
  _gaF(v) { return String(Math.round(v * 100) / 100).replace(".", ","); }
  _gaPl() { return this._gaDr ? this._gaDr.plot : (this._gaSaved && this._gaSaved.plot) || GA_PLOT0; }
  _gaClamp(e) {
    const s = GA_T[e.t], pl = this._gaPl();
    e.w = this._gaR1(Math.min(s.mx[0], Math.max(s.mn[0], e.w))); e.d = this._gaR1(Math.min(s.mx[1], Math.max(s.mn[1], e.d))); e.h = this._gaR1(Math.min(s.mx[2], Math.max(s.mn[2], e.h)));
    e.x = this._gaR1(Math.min(pl.x + pl.w - e.w, Math.max(pl.x, e.x))); e.y = this._gaR1(Math.min(pl.y + pl.d - e.d, Math.max(pl.y, e.y)));
  }
  _gaSnap() { const D = this._gaDr; D.hist.push(JSON.stringify({ els: D.els, plot: D.plot })); if (D.hist.length > 50) D.hist.shift(); D.fut = []; D.dirty = true; }
  _gaRedraw() { const svg = this.shadowRoot && this.shadowRoot.querySelector(".gasv"); if (svg && this._gaDr) svg.innerHTML = gaSzene(this._gaDr.els, this._gaDr.sel, true, this._gaDr.plot, 8); }
  _gaGround(e) {
    const svg = this.shadowRoot.querySelector(".gasv"), m = svg && svg.getScreenCTM && svg.getScreenCTM();
    if (!m) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(m.inverse()), a = (q.x - GA_OX) / (GA_C * GA_U), b = (q.y - GA_OY) / (0.5 * GA_U);
    return { x: (a + b) / 2, y: (b - a) / 2 };
  }
  /* Zeiger: Baustein oder Grundstück antippen wählt es, Ziehen verschiebt im 0,1-m-Raster, die Griffe ändern die Größe */
  _gaBox(D) {
    if (!D.els.length) return null;
    return { x0: Math.min(...D.els.map((e) => e.x)), y0: Math.min(...D.els.map((e) => e.y)), x1: Math.max(...D.els.map((e) => e.x + e.w)), y1: Math.max(...D.els.map((e) => e.y + e.d)) };
  }
  _gaPtr(e, kind) {
    const D = this._gaDr; if (!D) return;
    if (kind === "d") {
      const svg = this.shadowRoot.querySelector(".gasv"); if (!svg || !svg.contains(e.target)) return;
      const t = e.target, ph = t.closest && t.closest("[data-ph]"), g = t.closest && t.closest("[data-gid]"), pm = t.closest && t.closest("[data-pm]"), p = this._gaGround(e);
      e.preventDefault();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
      if (ph && p) { this._gaDrag = { mode: "h", k: ph.dataset.ph, p, plot0: { ...D.plot }, moved: false }; return; }
      const el = g && D.els.find((o) => o.id === g.dataset.gid);
      if (el) { D.sel = el.id; this._gaDrag = p ? { mode: "e", id: el.id, p, x: el.x, y: el.y, moved: false } : null; this._gaRedraw(); return; }
      if (pm && p) { D.sel = "plot"; this._gaDrag = { mode: "m", p, plot0: { ...D.plot }, pos0: D.els.map((o) => [o.id, o.x, o.y]), mit: D.mit !== !!e.shiftKey, moved: false }; this._gaRedraw(); return; }
      D.sel = null; this._render(); return;
    }
    const dr = this._gaDrag; if (!dr) return;
    if (kind === "u" || kind === "c") { this._gaDrag = null; this._render(); return; }
    if (kind !== "m") return;
    const p = this._gaGround(e); if (!p) return;
    if (dr.mode === "e") {
      const el = D.els.find((o) => o.id === dr.id); if (!el) return;
      const nx = this._gaR1(dr.x + p.x - dr.p.x), ny = this._gaR1(dr.y + p.y - dr.p.y);
      if (!dr.moved) { if (Math.abs(nx - el.x) < 0.1 && Math.abs(ny - el.y) < 0.1) return; dr.moved = true; const keep = { x: el.x, y: el.y }; el.x = dr.x; el.y = dr.y; this._gaSnap(); el.x = keep.x; el.y = keep.y; }
      el.x = nx; el.y = ny; this._gaClamp(el); this._gaRedraw();
    } else if (dr.mode === "m") {
      const dx = this._gaR1(p.x - dr.p.x), dy = this._gaR1(p.y - dr.p.y);
      if (!dr.moved) { if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) return; dr.moved = true; this._gaSnapMit(dr); }
      const nx = Math.min(GA_PPOS, Math.max(-GA_PPOS, this._gaR1(dr.plot0.x + dx))), ny = Math.min(GA_PPOS, Math.max(-GA_PPOS, this._gaR1(dr.plot0.y + dy))), ax = this._gaR1(nx - dr.plot0.x), ay = this._gaR1(ny - dr.plot0.y);
      D.plot.x = nx; D.plot.y = ny;
      if (dr.mit) for (const [id, x, y] of dr.pos0) { const o = D.els.find((q) => q.id === id); if (o) { o.x = this._gaR1(x + ax); o.y = this._gaR1(y + ay); } }
      this._gaRedraw();
    } else if (dr.mode === "h") {
      if (!dr.moved) { dr.moved = true; const keep = { ...D.plot }; Object.assign(D.plot, dr.plot0); this._gaSnap(); Object.assign(D.plot, keep); }
      this._gaHandle(dr, p); this._gaRedraw();
    }
  }
  _gaSnapMit(dr) { const D = this._gaDr, keep = D.els.map((o) => [o.id, o.x, o.y]), kp = { ...D.plot }; Object.assign(D.plot, dr.plot0); for (const [id, x, y] of dr.pos0) { const o = D.els.find((q) => q.id === id); if (o) { o.x = x; o.y = y; } } this._gaSnap(); Object.assign(D.plot, kp); for (const [id, x, y] of keep) { const o = D.els.find((q) => q.id === id); if (o) { o.x = x; o.y = y; } } }
  /* Griff ziehen: Kanten im 0,5-m-Raster, nie kleiner als 5 m und nie über Bausteine hinaus */
  _gaHandle(dr, p) {
    const D = this._gaDr, o = dr.plot0, k = dr.k, r5 = (v) => Math.round(v * 2) / 2, bx = this._gaBox(D);
    let x0 = o.x, x1 = o.x + o.w, y0 = o.y, y1 = o.y + o.d, hint = null;
    if (k.includes("w")) x0 = r5(p.x); if (k.includes("e")) x1 = r5(p.x);
    if (k.includes("n")) y0 = r5(p.y); if (k.includes("s")) y1 = r5(p.y);
    if (bx) {
      if (x0 > bx.x0) { x0 = Math.floor(bx.x0 * 10) / 10; hint = 1; } if (x1 < bx.x1) { x1 = Math.ceil(bx.x1 * 10) / 10; hint = 1; }
      if (y0 > bx.y0) { y0 = Math.floor(bx.y0 * 10) / 10; hint = 1; } if (y1 < bx.y1) { y1 = Math.ceil(bx.y1 * 10) / 10; hint = 1; }
    }
    const lim = (a, b, mn, mx, lo) => { if (b - a < mn) { if (lo) a = b - mn; else b = a + mn; } if (b - a > mx) { if (lo) a = b - mx; else b = a + mx; } return [a, b]; };
    [x0, x1] = lim(x0, x1, GA_PMIN[0], GA_PMAX[0], k.includes("w")); [y0, y1] = lim(y0, y1, GA_PMIN[1], GA_PMAX[1], k.includes("n"));
    D.plot.x = this._gaR1(x0); D.plot.y = this._gaR1(y0); D.plot.w = this._gaR1(x1 - x0); D.plot.d = this._gaR1(y1 - y0); D.hint = hint ? "Ein Baustein ist im Weg, die Grenze geht nicht weiter." : null;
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
    let bar = "", side = "";
    if (edit) {
      const bad = D.els.some((e) => gaKonflikt(D.els, e, D.plot)), sel = D.els.find((e) => e.id === D.sel), F = (v) => this._gaF(v);
      bar = `<div class="gabar"><button type="button" class="gab" data-act="gaxundo" ${D.hist.length ? "" : "disabled"}>Rückgängig</button><button type="button" class="gab" data-act="gaxredo" ${D.fut.length ? "" : "disabled"}>Wiederholen</button><button type="button" class="gab" data-act="gaxreset">Beispielgarten</button><span style="flex:1"></span><button type="button" class="gab" data-act="gaxcancel">Abbrechen</button><button type="button" class="gab pri" data-act="gaxok" ${bad ? "disabled" : ""}>Fertig</button></div>${bad ? '<div class="gawarn">Ein Baustein überschneidet sich oder liegt außerhalb des Grundstücks (rot). Verschiebe ihn, dann geht „Fertig“.</div>' : ""}${D.hint ? `<div class="gawarn">${D.hint}</div>` : ""}<div class="gasum">Grundstück ${F(D.plot.w)} × ${F(D.plot.d)} m · ${F(Math.round(D.plot.w * D.plot.d * 10) / 10)} m²</div>`;
      const kk = Object.keys(GA_T).map((t) => `<button type="button" class="gab" data-act="gaxadd" data-k="${t}">${GA_T[t].n}</button>`).join("");
      const st = (lbl, key) => `<div class="gast"><span>${lbl}</span><button type="button" class="gab" data-act="gaxdim" data-k="${key}-" aria-label="${lbl} kleiner">−</button><b>${String(sel[key]).replace(".", ",")} m</b><button type="button" class="gab" data-act="gaxdim" data-k="${key}+" aria-label="${lbl} größer">+</button></div>`;
      const sp = (lbl, key, val) => `<div class="gast"><span>${lbl}</span><button type="button" class="gab" data-act="gaxpl" data-k="${key}-" aria-label="${lbl} kleiner">−</button><b>${F(val)} m</b><button type="button" class="gab" data-act="gaxpl" data-k="${key}+" aria-label="${lbl} größer">+</button></div>`;
      const pp = D.sel === "plot" ? `<div class="gast"><b style="font-size:1rem">Grundstück</b><span style="margin-left:auto">${F(D.plot.w * D.plot.d)} m²</span></div>${sp("Breite", "w", D.plot.w)}${sp("Tiefe", "d", D.plot.d)}${sp("Lage x", "x", D.plot.x)}${sp("Lage y", "y", D.plot.y)}
        <div class="gast"><button type="button" class="gab ${D.mit ? "pri" : ""}" data-act="gaxmit" aria-pressed="${!!D.mit}">Inhalt mitnehmen: ${D.mit ? "an" : "aus"}</button></div>
        <div class="mut" style="font-size:.78rem;margin-top:6px">Ziehe die weißen Griffe an Kanten und Ecken oder das Grundstück selbst. Mit Umschalt kehrt sich „Inhalt mitnehmen“ um. Kleiner als 5 × 5 m oder über einen Baustein hinaus geht nicht.</div>` : "";
      const props = pp ? pp : sel ? `<div class="gast"><b style="font-size:1rem">${GA_T[sel.t].n}</b><span style="margin-left:auto">${String(sel.x).replace(".", ",")} / ${String(sel.y).replace(".", ",")} m</span></div>${st("Breite", "w")}${st("Tiefe", "d")}${st("Höhe", "h")}
        <div class="gast"><span>Zone</span>${[0, 1, 2, 3, 4].map((n) => `<button type="button" class="gab ${sel.z === n ? "pri" : ""}" data-act="gaxzone" data-k="${n}">${n ? "Z" + n : "–"}</button>`).join("")}</div>
        <div class="gast"><button type="button" class="gab" data-act="gaxrot">Drehen 90°</button><button type="button" class="gab" data-act="gaxdel">Löschen</button></div>` : '<div class="mut" style="font-size:.84rem">Tippe einen Baustein in der Szene an, um ihn zu verschieben, zu drehen oder zu ändern. Tippe auf den Boden, um das Grundstück zu ändern.</div>';
      side = `<div class="card gabox"><div class="gahd"><h2>Baukasten</h2></div><div class="gabk">${kk}</div></div><div class="card gabox" style="margin-top:12px"><div class="gahd"><h2>Eigenschaften</h2>${D.sel === "plot" ? "" : `<button type="button" class="gab" data-act="gaxplot">Grundstück</button>`}</div><div style="margin-top:8px">${props}</div></div>`;
    }
    const head = edit ? "Garten bauen" : "Garten in 3D";
    const tool = edit ? "" : `${dyn ? "" : `<div class="gaseg" role="group" aria-label="Ebene">${seg}</div>`}${adm && (dyn || sv === null) ? `<button type="button" class="gab" data-act="gaxedit">${ic("pencil", 15)} Bearbeiten</button>` : ""}`;
    const scene = dyn ? gaSzene(els, edit ? D.sel : null, edit, plot, 8) : GA_SCENE, vb = dyn ? gaVBs(plot, edit ? 8 : 0.6) : "0 0 560 480";
    const info = edit ? `<b>Bauen in 3D.</b> Bausteine hinzufügen, per Ziehen verschieben, drehen und anpassen. Das Raster ist 0,1 m. Auch das Grundstück lässt sich vergrößern, verkleinern und verschieben. Gespeichert wird erst mit „Fertig“. Es wird nichts geschaltet.`
      : `<b>${dyn ? "Dein Garten." : "Neuaufbau, Build 3."}</b> ${dyn ? "Du kannst ihn mit „Bearbeiten“ umbauen. Es wird nichts geschaltet." : "Du siehst einen Beispielgarten mit Beispielwerten. Es wird nichts geschaltet. Mit „Bearbeiten“ baust du ihn selbst um (nur Administratoren)."}`;
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${GA_DEFS}</svg>
      <div class="banner" style="margin:0 0 12px">${ic("info", 18)}<div>${info}</div></div>
      <div class="gagrid"><div class="card gabox"><div class="gahd"><h2>${ic("drop", 18)}${head}</h2><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${tool}</div></div>${bar}
        <div class="gascn" data-eb="${eb}" ${edit ? 'data-edit="1"' : ""}><svg class="gasv" viewBox="${vb}" role="img" aria-label="Garten in 3D: ${dyn ? els.length + " Bausteine" : "Beispielgarten mit Haus, Hochbeeten, Gewächshaus, Rasen und Wasserglas-Zisterne"}">${scene}</svg>${dyn ? "" : '<button type="button" class="gaglbtn" data-act="gaxglas" aria-label="Wasserglas anzeigen"></button>'}</div>
        <div class="galeg"><span><i></i>oberirdisch</span>${dyn ? "" : '<span><i class="d"></i>unterirdisch</span><span>Tipp auf das Wasserglas zeigt Füllstand und Anschlüsse</span>'}${edit ? "<span>Gestrichelt: Zone</span>" : ""}</div></div>
        <div>${edit ? side : `<div class="card gabox"><div class="gahd"><h2>Zonen</h2>${dyn ? "" : '<span class="gatag">BEISPIEL</span>'}</div><div style="margin-top:10px">${zr}</div><div class="mut" style="font-size:.78rem">${dyn ? "Zonen bekommen ihre Schalter in einem späteren Build." : "Die Schalter sind gesperrt."}</div></div>${glas ? `<div style="margin-top:12px">${glas}</div>` : ""}`}</div></div>
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>Beta (0.49)</b><br><span class="mut">Neuaufbau, Build 3 · Grundstück, Stand 16.12.2026.</span></div></div>`;
  }
  /* Grundstück per Plus und Minus: Größe in 0,5-m-Schritten, Lage verschiebt (mit oder ohne Inhalt) */
  _gaPlStep(k) {
    const D = this._gaDr, key = k[0], dir = k[1] === "+" ? 1 : -1, pl = D.plot, bx = this._gaBox(D);
    this._gaSnap(); D.hint = null;
    if (key === "x" || key === "y") {
      const nv = Math.min(GA_PPOS, Math.max(-GA_PPOS, this._gaR1(pl[key] + dir * 0.5))), dl = this._gaR1(nv - pl[key]);
      pl[key] = nv; if (D.mit) for (const e of D.els) e[key] = this._gaR1(e[key] + dl);
    } else {
      const lo = key === "w" ? GA_PMIN[0] : GA_PMIN[1], hi = key === "w" ? GA_PMAX[0] : GA_PMAX[1];
      let nv = Math.min(hi, Math.max(lo, this._gaR1(pl[key] + dir * 0.5)));
      if (bx && dir < 0) { const need = key === "w" ? bx.x1 - pl.x : bx.y1 - pl.y; if (nv < need) { nv = Math.min(pl[key], Math.ceil(need * 10) / 10); D.hint = "Ein Baustein ist im Weg, die Grenze geht nicht weiter."; } }
      pl[key] = nv;
    }
    this._render();
  }
  _gaAct(a, b) {
    const D = this._gaDr, k = b.dataset.k;
    if (a === "gaxeb") { this._gaEb = k; this._render(); return; }
    if (a === "gaxglas") { this._gaGlas = !this._gaGlas; this._render(); return; }
    if (a === "gaxedit") {
      if (!this._admin()) { this._toast("Bearbeiten dürfen nur Administratoren"); return; }
      const src = this._gaSaved && this._gaSaved.els ? this._gaSaved.els : GA_BEISPIEL;
      this._gaDr = { els: JSON.parse(JSON.stringify(src)), plot: { ...((this._gaSaved && this._gaSaved.plot) || GA_PLOT0) }, sel: null, hist: [], fut: [], dirty: false, mit: true, hint: null }; this._render(); return;
    }
    if (!D) return;
    const sel = D.els.find((e) => e.id === D.sel);
    if (a === "gaxcancel") { this._gaDr = null; this._gaDrag = null; this._render(); return; }
    if (a === "gaxok") {
      if (D.els.some((e) => gaKonflikt(D.els, e, D.plot))) { this._toast("Ein Baustein überschneidet sich oder liegt außerhalb des Grundstücks"); return; }
      this._hass.callWS({ type: "fenster_heizung/garten_save", els: D.els, plot: D.plot, ...(this._gaSaved ? { rev: this._gaSaved.rev } : {}) })
        .then((r) => { this._gaSaved = r; this._gaDr = null; this._render(); })
        .catch((err) => this._toast("Speichern nicht möglich: " + ((err && err.message) || err)));
      return;
    }
    if (a === "gaxundo" || a === "gaxredo") {
      const from = a === "gaxundo" ? D.hist : D.fut, to = a === "gaxundo" ? D.fut : D.hist;
      if (!from.length) return;
      to.push(JSON.stringify({ els: D.els, plot: D.plot })); const z = JSON.parse(from.pop()); D.els = z.els; D.plot = z.plot; if (D.sel !== "plot" && !D.els.some((e) => e.id === D.sel)) D.sel = null; D.hint = null; this._render(); return;
    }
    if (a === "gaxreset") {
      if (!window.confirm("Den Garten auf den Beispielgarten zurücksetzen? Dein gespeicherter Garten wird dabei gelöscht.")) return;
      this._hass.callWS({ type: "fenster_heizung/garten_reset" }).then(() => { this._gaSaved = null; this._gaDr = null; this._render(); }).catch((err) => this._toast("Zurücksetzen nicht möglich: " + ((err && err.message) || err)));
      return;
    }
    if (a === "gaxadd") {
      if (!GA_T[k]) return;
      if (D.els.length >= GA_MAXEL) { this._toast("Es sind höchstens " + GA_MAXEL + " Bausteine möglich"); return; }
      this._gaSnap();
      let id; do { id = "n" + Math.floor(Math.random() * 1e9).toString(36); } while (D.els.some((e) => e.id === id));
      const s = GA_T[k], [x, y] = gaFrei(D.els, k, D.plot);
      D.els.push({ id, t: k, x, y, w: s.std[0], d: s.std[1], h: s.std[2], rot: 0, z: 0 }); D.sel = id; this._render(); return;
    }
    if (a === "gaxplot") { D.sel = "plot"; this._render(); return; }
    if (a === "gaxmit") { D.mit = !D.mit; this._render(); return; }
    if (a === "gaxpl") { this._gaPlStep(k); return; }
    if (!sel) return;
    if (a === "gaxdim") {
      const key = k[0], dir = k[1] === "+" ? 1 : -1, step = key === "h" ? 0.1 : 0.5, old = sel[key];
      this._gaSnap(); sel[key] = this._gaR1(old + dir * step); this._gaClamp(sel); this._render(); return;
    }
    if (a === "gaxrot") { this._gaSnap(); const w = sel.w; sel.w = sel.d; sel.d = w; sel.rot = sel.rot === 90 ? 0 : 90; this._gaClamp(sel); this._render(); return; }
    if (a === "gaxzone") { this._gaSnap(); sel.z = +k; this._render(); return; }
    if (a === "gaxdel") { this._gaSnap(); D.els = D.els.filter((e) => e.id !== sel.id); D.sel = null; this._render(); }
  }
