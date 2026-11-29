  /* Leitungsplan (Addon, nur Sponsor Max): Strom-, Wasser-, Abwasser-, Heizungs- und Datenleitungen in der Wand festhalten.
     Waagerecht: zwei Punkte im Plan antippen, dazu die Höhe über dem Boden (Fußleiste, Steckdosenhöhe, Decke). Senkrecht: ein Punkt, die Leitung läuft von Boden bis Decke.
     Gespeichert im Plan unter „ln“. Ebene „Leitungen“ zeigt sie im Plan, die Liste im Reiter „Etage & Plan“ hilft beim Nachsehen und Löschen. */
  _grLnK() { return [["strom", "Strom", "#f59e0b"], ["wasser", "Wasser", "#38bdf8"], ["abwasser", "Abwasser", "#a8a29e"], ["heizung", "Heizung", "#ef4444"], ["daten", "Daten", "#a78bfa"]]; }
  _grLnBtn(html) {
    if (!this._grAdd || !this._grAdd("gr_leitungen")) return String(html);
    const on = !!this._grLy().ln;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="ln" aria-pressed="${on}"><i style="background:#f59e0b"></i>Leitungen</button>`);
  }
  _grLnSt() { return (this._grLnS = this._grLnS || { k: "strom", v: false, hz: 115 }); }
  _grLnLen(q) { const sc = this._sfScale() || 40; return Math.hypot(q.x2 - q.x, q.y2 - q.y) / sc; }
  _grLnBox() {
    if (!this._grAdd || !this._grAdd("gr_leitungen")) return "";
    const ed = this._sfEd, P = ed && ed.plan; if (!P) return "";
    const S = this._grLnSt(), K = this._grLnK(), fl = (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id), all = (P.ln || []).filter((q) => q.fl === fl), on = !!ed.ln;
    const PS = 3, np = Math.max(1, Math.ceil(all.length / PS)), pg = Math.min(Math.max(0, S.pg || 0), np - 1), list = all.slice(pg * PS, pg * PS + PS);   /* Liste blättern: das Menü soll nicht mit jeder Leitung länger werden */
    const kn = (k) => (K.find((x) => x[0] === k) || K[0]);
    const rows = list.map((q) => `<div class="grlnr"><i style="background:${kn(q.k)[2]}"></i><span>${kn(q.k)[1]}: ${q.v ? "senkrecht, Boden bis Decke" : `waagerecht, ${num(this._grLnLen(q), 1)} m in ${q.hz} cm Höhe`}</span><button data-act="grxlnmv" data-v="${esc(q.id)}:-10:0" aria-label="nach links">←</button><button data-act="grxlnmv" data-v="${esc(q.id)}:10:0" aria-label="nach rechts">→</button><button data-act="grxlnmv" data-v="${esc(q.id)}:0:-10" aria-label="nach oben">↑</button><button data-act="grxlnmv" data-v="${esc(q.id)}:0:10" aria-label="nach unten">↓</button>${q.v ? "" : `<button data-act="grxlnmh" data-v="${esc(q.id)}:-5" aria-label="5 cm tiefer">−5</button><button data-act="grxlnmh" data-v="${esc(q.id)}:5" aria-label="5 cm höher">+5</button>`}<button data-act="grxlndel" data-v="${esc(q.id)}" aria-label="Leitung löschen">${ic("close", 12)}</button></div>`).join("");
    return `<div class="sffld grlnb"><label>Leitungen in der Wand <i class="spntier">Max</i></label>
      <div class="grseg">${K.map((x) => `<button class="${S.k === x[0] ? "on" : ""}" data-act="grxlnk" data-v="${x[0]}" style="box-shadow:inset 0 -3px 0 ${x[2]}">${x[1]}</button>`).join("")}</div>
      <div class="grseg" style="margin-top:6px"><button class="${!S.v ? "on" : ""}" data-act="grxlnv" data-v="0">waagerecht</button><button class="${S.v ? "on" : ""}" data-act="grxlnv" data-v="1">senkrecht</button></div>
      ${S.v ? "" : `<div class="grseg" style="margin-top:6px">${[[30, "Fußleiste 30 cm"], [115, "Steckdose 115 cm"], [250, "Decke 250 cm"]].map((h) => `<button class="${S.hz === h[0] ? "on" : ""}" data-act="grxlnh" data-v="${h[0]}">${h[1]}</button>`).join("")}</div>`}
      <div style="margin-top:8px"><button class="btn2 ${on && ed.ln.wv ? "on" : ""}" data-act="grxlnwv">${on && ed.ln.wv ? "Wand antippen …" : "Wandansicht"}</button> <button class="btn2 ${on && !ed.ln.wv ? "on" : ""}" data-act="grxlngo">${on && ed.ln.wv && this._grWvOpen ? (S.v ? "In der Wandansicht antippen …" : this._grWvP ? "Zweiten Punkt in der Wandansicht …" : "In der Wandansicht antippen …") : on && !ed.ln.wv ? (ed.ln.p.length ? "Zweiten Punkt antippen …" : S.v ? "Punkt im Plan antippen …" : "Ersten Punkt antippen …") : "Leitung zeichnen"}</button>${on ? ` <button class="btn2" data-act="grxlnno">Abbrechen</button>` : ""}</div>
      ${this._grWvSel ? `<div style="margin-top:8px"><button class="btn2 on" data-act="grxlnwvo">Wandansicht groß zeigen</button> <button class="btn2 ${this._grLnSt().sd === "d" ? "on" : ""}" data-act="grxlnsd" data-v="d">🔌 Steckdose setzen</button> <button class="btn2 ${this._grLnSt().sd === "l" ? "on" : ""}" data-act="grxlnsd" data-v="l">💡 Lichtschalter setzen</button></div>` : ""}
      ${rows ? `<div class="grlnl">${rows}</div>${np > 1 ? `<div class="grseg" style="margin-top:4px;align-items:center"><button data-act="grxlnpg" data-v="-1" ${pg ? "" : "disabled"} aria-label="vorherige Seite">‹</button><span class="mut sm" style="flex:1;text-align:center">${all.length} Leitungen · Seite ${pg + 1} von ${np}</span><button data-act="grxlnpg" data-v="1" ${pg < np - 1 ? "" : "disabled"} aria-label="nächste Seite">›</button></div>` : ""}` : `<div class="mut sm" style="margin-top:6px">Noch keine Leitung auf dieser Etage.</div>`}
      <style>.grlnr{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;padding:4px 0;font-size:.82rem}.grlnr i{width:10px;height:10px;border-radius:99px;flex:none}.grlnr span{flex:1 1 60%}.grlnr button{border:0;background:transparent;color:inherit;opacity:.7;min-width:30px;min-height:30px}.grlnr span{min-width:0}</style></div>`;
  }
  _grLnAct(a, v) {
    const ed = this._sfEd, P = ed && ed.plan, S = this._grLnSt(); if (!P || !(this._grAdd && this._grAdd("gr_leitungen"))) return false;
    if (a === "grxlnpg") { S.pg = Math.max(0, (S.pg || 0) + (Number(v) || 0)); this._render(); return true; }
    if (a === "grxlnsd") { S.sd = v && S.sd !== v ? v : v ? "" : S.sd ? "" : "d"; this._grWvP = null; if (S.sd && this._grWvSel) { if (!ed.ln) ed.ln = { p: [], wv: true }; ed.ln.wv = true; this._grWvOpen = true; } else if (S.sd) this._toast("Erst eine Wand wählen: „Wandansicht“ und die Wand im Plan antippen"); this._render(); return true; }
    if (a === "grxlnvf") { S.vf = v === "1"; this._grWvP = null; this._render(); return true; }
    if (a === "grxlnk") { S.k = v; this._render(); return true; }
    if (a === "grxlnv") { S.v = v === "1"; if (ed.ln) ed.ln.p = []; this._render(); return true; }
    if (a === "grxlnh") { S.hz = Number(v) || 115; this._render(); return true; }
    if (a === "grxlngo" && ed.ln && ed.ln.wv && this._grWvOpen) { this._toast("Zeichnen in der Wandansicht: einfach auf die Wand tippen"); return true; }
    if (a === "grxlngo") { ed.ln = ed.ln && !ed.ln.wv ? null : { p: [] }; ed.meas = null; this._render(); return true; }
    if (a === "grxlnwv") { ed.ln = ed.ln && ed.ln.wv ? null : { p: [], wv: true }; ed.meas = null; this._render(); return true; }
    if (a === "grxlnno") { ed.ln = null; this._grWvSel = null; this._grWvOpen = false; this._render(); return true; }
    if (a === "grxlnwvo") { if (!ed.ln) ed.ln = { p: [], wv: true }; this._grWvOpen = true; this._render(); return true; }
    if (a === "grxlnwvx") { this._grWvOpen = false; this._grWvP = null; this._render(); return true; }
    if (a === "grxlnmv" || a === "grxlnmh") {   /* Leitung verschieben (Schritt 10 Punkte, Höhe 5 cm) oder in der Höhe ändern */
      const [id, d1, d2] = String(v).split(":"), q = (P.ln || []).find((z) => z.id === id); if (!q) return true; this._sfSnap();
      if (a === "grxlnmv") { const dx = Number(d1) || 0, dy = Number(d2) || 0; q.x += dx; q.x2 += dx; q.y += dy; q.y2 += dy; } else q.hz = Math.max(0, Math.min(400, (q.hz || 0) + (Number(d1) || 0)));
      this._render(); return true;
    }
    if (a === "grxlndel") { this._sfSnap(); P.ln = (P.ln || []).filter((q) => q.id !== v); this._render(); return true; }
    return false;
  }
  /* Tipp auf den Plan im Zeichenmodus; true, wenn der Tipp verbraucht wurde */
  _grLnTap(x, y) {
    const ed = this._sfEd, P = ed && ed.plan, S = this._grLnSt(); if (!P || !ed.ln) return false;
    if (ed.ln.wv) { const w = this._grWvPick(P, this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id, x, y); if (w) { this._grWvSel = w; this._grWvOpen = true; } else this._toast("Keine Wand in der Nähe – tippe dicht an eine Wand"); this._render(); return true; }
    const fl = (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id), id = "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    if (S.v) { this._sfSnap(); (P.ln = P.ln || []).push({ id, fl, k: S.k, v: 1, x: Math.round(x), y: Math.round(y), x2: Math.round(x), y2: Math.round(y) }); ed.ln = { p: [] }; this._render(); return true; }
    if (ed.ln.fl && ed.ln.fl !== fl) ed.ln = { p: [] };   /* Etage gewechselt: angefangene Leitung verwerfen */
    ed.ln.fl = fl; ed.ln.p.push([Math.round(x), Math.round(y)]);
    if (ed.ln.p.length === 2) { const [a, b] = ed.ln.p; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 8) { this._sfSnap(); (P.ln = P.ln || []).push({ id, fl, k: S.k, x: a[0], y: a[1], x2: b[0], y2: b[1], hz: S.hz }); } ed.ln = { p: [], fl }; }
    this._render(); return true;
  }
  /* Wandansicht so groß wie der Plan selbst: liegt über dem Plan, „Schließen“ geht zurück zum Plan (zum Wählen einer anderen Wand) */
  _grWvOverlay(sr) {
    const ed = this._sfEd, host = sr && sr.querySelector && sr.querySelector(".grcv .sfpl.edit"); if (!host || !ed || !ed.ln || !ed.ln.wv || !this._grWvSel || !this._grWvOpen || host.querySelector(".grwvo")) return;
    const g = this._grWvSvg(ed.plan, this._grWvSel, true); if (!g) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    this._grWvBind = 0;
    host.insertAdjacentHTML("beforeend", `<div class="grwvo" style="position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;padding:16px 18px;background:#0b1220f2;border-radius:inherit;overflow:auto;font-size:1rem"><div style="display:flex;align-items:center;gap:12px;margin-bottom:6px"><b style="flex:1;font-size:1.05rem">Wand von vorn <span class="grwvro" style="margin-left:12px;font-weight:600;color:#fbbf24;font-size:.95rem">Zeiger: –</span></b><button class="btn2 pri" data-act="grxlnwvx" style="min-height:44px;padding:0 18px">Schließen</button></div>${g}</div>`);
    const hr = host.querySelector(".grwvhit"); if (hr) {
      hr.addEventListener("click", (e) => this._grWvTap(e, hr));
      const mv = (e) => { const r = this._grWvPos(e, hr); if (!r) return; const ro = host.querySelector(".grwvro"), cr = host.querySelector(".grwvcr"); if (ro) ro.textContent = `Stelle ${r.u} cm · Höhe ${r.h} cm`; if (cr) { cr.style.display = ""; cr.querySelector(".grwvcv").setAttribute("d", `M${r.x} ${r.pt}V${r.pb}`); cr.querySelector(".grwvch").setAttribute("d", `M${r.pl} ${r.y}H${r.pr}`); } };
      hr.addEventListener("pointermove", mv); hr.addEventListener("pointerdown", mv);
      hr.addEventListener("pointerleave", () => { const cr = host.querySelector(".grwvcr"); if (cr) cr.style.display = "none"; });
    }
  }
  /* Zeigerlage auf der Wand: Stelle entlang der Wand und Höhe über dem Boden (je 5 cm) */
  _grWvPos(e, hr) {
    const svg = hr.ownerSVGElement; if (!svg || !svg.createSVGPoint) return null; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; let c; try { c = pt.matrixTransform(svg.getScreenCTM().inverse()); } catch (_) { return null; }
    const PL = +hr.dataset.pl, PT = +hr.dataset.pt, s = +hr.dataset.s, Wcm = +hr.dataset.w, H = +hr.dataset.h, snap = (v) => Math.round(v / 5) * 5;
    const u = Math.max(0, Math.min(Wcm, snap((c.x - PL) / s))), h = Math.max(0, Math.min(H, snap(H - (c.y - PT) / s)));
    return { u, h, x: PL + u * s, y: PT + (H - h) * s, pl: PL, pr: PL + Wcm * s, pt: PT, pb: PT + H * s };
  }
  /* Tipp in die große Wandansicht: Stelle entlang der Wand und Höhe über dem Boden → Leitung in den Plan */
  _grWvTap(e, hr) {
    const ed = this._sfEd, P = ed && ed.plan, w = this._grWvSel, S = this._grLnSt(); if (!P || !w || !(this._grAdd && this._grAdd("gr_leitungen"))) return;
    const pos = this._grWvPos(e, hr); if (!pos) return; const Wcm = +hr.dataset.w, u = pos.u, h = pos.h;
    const at = (cm) => [Math.round(w.a[0] + ((w.b[0] - w.a[0]) * cm) / Wcm), Math.round(w.a[1] + ((w.b[1] - w.a[1]) * cm) / Wcm)];
    const id = "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    if (S.sd) {   /* Steckdose / Schalter an die Wand setzen (Höhe = Tipp-Höhe) */
      const [x, y] = at(u); this._sfSnap(); P.items.push({ id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fl: w.fl, t: "h", hk: S.sd === "s" ? "schalter" : S.sd === "l" ? "lichtschalter" : "steckdose", x, y, r: 0, n: "", e: "", hh: h });
      this._toast(`${{ d: "Steckdose", l: "Lichtschalter", s: "Schalter" }[S.sd]} gesetzt, ${h} cm hoch`); this._render(); return;
    }
    const q = this._grWvP;
    if (S.v && S.vf) { this._sfSnap(); const [x, y] = at(u); P.ln = (P.ln || []).concat([{ id, fl: w.fl, k: S.k, v: 1, x, y, x2: x, y2: y }]); this._grWvP = null; this._toast("Senkrechte Leitung, Boden bis Decke"); this._render(); return; }
    if (S.v) {
      if (!q) { this._grWvP = { k: "p", u, h }; this._render(); return; }
      this._grWvP = null; if (Math.abs(h - q.h) < 5) { this._toast("Unten und oben liegen zu nah beieinander"); this._render(); return; }
      this._sfSnap(); const [x, y] = at(q.u); (P.ln = P.ln || []).push({ id, fl: w.fl, k: S.k, v: 1, x, y, x2: x, y2: y, hz: Math.min(q.h, h), hz2: Math.max(q.h, h) }); this._toast(`Senkrechte Leitung von ${Math.min(q.h, h)} bis ${Math.max(q.h, h)} cm`); this._render(); return;
    }
    if (!q) { this._grWvP = { k: "p", u, h }; this._render(); return; }
    this._grWvP = null; if (Math.abs(u - q.u) < 5) { this._toast("Die beiden Punkte liegen zu nah beieinander"); this._render(); return; }
    this._sfSnap(); const a = at(q.u), b = at(u); (P.ln = P.ln || []).push({ id, fl: w.fl, k: S.k, x: a[0], y: a[1], x2: b[0], y2: b[1], hz: q.h }); this._toast(`${(this._grLnK().find((k) => k[0] === S.k) || [])[1] || "Leitung"} gesetzt, ${q.h} cm hoch`); this._render();
  }
  _grLnDraw(sr) {
    this._grWvOverlay(sr);
    if (!sr) return; const ed = this._sfEd, edit = !!(ed && ed.ln), on = !!this._grLy().ln || edit; if (!on || !(this._grAdd && this._grAdd("gr_leitungen"))) return;
    const P = (edit ? ed.plan : this._grPlan()); if (!P || P.error) return; const K = this._grLnK(), kn = (k) => (K.find((x) => x[0] === k) || K[0]);
    sr.querySelectorAll("svg.grzsvg, svg.sfpe").forEach((svg) => {
      if (svg.querySelector(".grln")) return; const fl = svg.dataset.fl || (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id); let g = "";
      (P.ln || []).filter((q) => q.fl === fl).forEach((q) => {
        const c = kn(q.k)[2];
        g += q.v ? `<circle cx="${q.x}" cy="${q.y}" r="6" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="2.2"/><path d="M${q.x} ${q.y - 3}v6M${q.x - 2} ${q.y - 1}l2 -2l2 2M${q.x - 2} ${q.y + 1}l2 2l2 -2" stroke="${c}" stroke-width="1.2" fill="none"/>`
          : `<path d="M${q.x} ${q.y}L${q.x2} ${q.y2}" stroke="${c}" stroke-width="3.2" stroke-dasharray="9 5" stroke-linecap="round" stroke-opacity=".9"/><text x="${(q.x + q.x2) / 2}" y="${(q.y + q.y2) / 2 - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2.4" paint-order="stroke">${q.hz} cm</text>`;
      });
      if (this._grWvSel && this._grWvSel.fl === fl) { const w = this._grWvSel; g += `<path d="M${w.a[0]} ${w.a[1]}L${w.b[0]} ${w.b[1]}" stroke="#2dd4bf" stroke-width="6" stroke-linecap="round" stroke-opacity=".55"/>`; }
      if (edit && ed.ln.p && ed.ln.p.length) g += ed.ln.p.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#f59e0b" stroke="#451a03" stroke-width="2"/>`).join("");
      svg.insertAdjacentHTML("beforeend", `<g class="grln" pointer-events="none">${g}</g>`);
    });
  }
  /* ---- Wandansicht: eine Wand von vorn – Boden, Decke, Leitungen (waagerecht in ihrer Höhe, senkrecht als Strich), Türen, Fenster, Steckdosen ---- */
  _grWvSegs(P, fl) {   /* Wand-Teile und Raumkanten der Etage als Strecken [x1, y1, x2, y2] */
    const out = []; (P.items || []).filter((i) => i.fl === fl).forEach((i) => {
      if (i.t === "w") out.push([i.x, i.y, i.x2, i.y2]);
      else if (i.t === "r" && !i.ds) { const p = Array.isArray(i.pts) && i.pts.length >= 3 ? i.pts : [[i.x, i.y], [i.x + i.w, i.y], [i.x + i.w, i.y + i.h], [i.x, i.y + i.h]]; p.forEach((q, k) => { const n = p[(k + 1) % p.length]; out.push([q[0], q[1], n[0], n[1]]); }); }
    });
    return out;
  }
  _grWvDist(sg, x, y) {   /* [Abstand zur Strecke, Lage entlang der Strecke in Pixeln, Länge, Abstand zur Geraden] */
    const dx = sg[2] - sg[0], dy = sg[3] - sg[1], L = Math.hypot(dx, dy) || 1e-9, u = ((x - sg[0]) * dx + (y - sg[1]) * dy) / L, c = Math.max(0, Math.min(L, u));
    return [Math.hypot(x - (sg[0] + (dx / L) * c), y - (sg[1] + (dy / L) * c)), u, L, Math.abs((x - sg[0]) * dy - (y - sg[1]) * dx) / L];   /* [4] = Abstand zur Geraden */
  }
  _grWvPick(P, fl, x, y) {
    let best = null; this._grWvSegs(P, fl).forEach((sg) => { const d = this._grWvDist(sg, x, y)[0]; if (d <= 22 && (!best || d < best.d)) best = { d, sg }; });
    return best ? { fl, a: [best.sg[0], best.sg[1]], b: [best.sg[2], best.sg[3]] } : null;
  }
  _grWvSvg(P, w, big) {
    const sc = (this._sfScale ? this._sfScale() : 40) / 100, sg = [w.a[0], w.a[1], w.b[0], w.b[1]], Lpx = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]), Wcm = Math.round(Lpx / sc);
    if (Wcm < 20) return "";
    const rms = (P.items || []).filter((r) => r.t === "r" && r.fl === w.fl && !r.ds), mx = (sg[0] + sg[2]) / 2, my = (sg[1] + sg[3]) / 2;
    const near = rms.filter((r) => { const p = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y + r.h]], x0 = Math.min(...p.map((q) => q[0])) - 16, x1 = Math.max(...p.map((q) => q[0])) + 16, y0 = Math.min(...p.map((q) => q[1])) - 16, y1 = Math.max(...p.map((q) => q[1])) + 16; return mx >= x0 && mx <= x1 && my >= y0 && my <= y1; });
    const H = Math.max(200, Math.min(500, ...[Math.max(0, ...near.map((r) => r.hh || 0)) || 250])), S = big ? Math.max(0.4, Math.min(3, 820 / Wcm, 400 / H)) : Math.max(0.4, Math.min(0.9, 300 / Wcm)), PL = 34, PT = 14, Wp = Wcm * S, Hp = H * S, X = (u) => PL + (u / sc) * S * 1, Y = (h) => PT + Hp - h * S;
    const on = (x, y, tol) => { const d = this._grWvDist(sg, x, y); return d[0] <= tol && d[1] >= -tol && d[1] <= Lpx + tol ? d[1] : null; };   /* Lage entlang der Wand oder null */
    const Kc = Object.fromEntries(this._grLnK().map((k) => [k[0], k])); let g = "", leg = new Set();
    for (let m = 0; m <= Wcm; m += 100) g += `<path d="M${PL + m * S} ${PT + Hp}v5" stroke="#64748b"/><text x="${PL + m * S}" y="${PT + Hp + 16}" text-anchor="middle" font-size="9" fill="#94a3b8">${m / 100} m</text>`;
    [30, 115, 250].filter((h) => h <= H).forEach((h) => { g += `<path d="M${PL} ${Y(h)}H${PL + Wp}" stroke="#475569" stroke-dasharray="2 4" stroke-width=".8"/><text x="${PL - 4}" y="${Y(h) + 3}" text-anchor="end" font-size="9" fill="#94a3b8">${h}</text>`; });
    (P.items || []).filter((i) => i.fl === w.fl && (i.t === "d" || i.t === "f")).forEach((i) => {
      const u = on(i.x, i.y, 14); if (u == null) return; const cm = (u / sc) * 1, bw = (i.t === "d" ? 90 : 120), x0 = PL + Math.max(0, cm * S - (bw * S) / 2), wid = Math.min(bw * S, PL + Wp - x0), y0 = i.t === "d" ? Y(205) : Y(210), h0 = i.t === "d" ? 205 * S : 120 * S;
      g += `<rect x="${x0}" y="${y0}" width="${wid}" height="${h0}" fill="${i.t === "d" ? "#7c5a2e" : "#38bdf8"}" fill-opacity=".28" stroke="${i.t === "d" ? "#c19a66" : "#7dd3fc"}" stroke-width="1.2"/><text x="${x0 + wid / 2}" y="${y0 + 11}" text-anchor="middle" font-size="9" fill="#e2e8f0">${i.t === "d" ? "Tür" : "Fenster"}</text>`;
    });
    (P.items || []).filter((i) => i.fl === w.fl && i.t === "h" && ["steckdose", "schalter", "lichtschalter"].includes(i.hk)).forEach((i) => {   /* Steckdosen und Schalter: maßstabsgetreu 8 × 8 cm, mit Ring und Beschriftung, damit man sie findet */
      const u = on(i.x, i.y, 14); if (u == null) return; const k = i.hk, hh = i.hh != null ? i.hh : k === "steckdose" ? 30 : 105, cx = PL + (u / sc) * S, cy = Y(hh), r = 4 * S, c = k === "steckdose" ? "#fbbf24" : k === "lichtschalter" ? "#a3e635" : "#38bdf8", nm = k === "steckdose" ? "Steckdose" : k === "lichtschalter" ? "Lichtschalter" : "Schalter";
      const ring = Math.max(r + 5, 11);
      g += `<g><title>${nm} · ${hh} cm über dem Boden · Maß 8 × 8 cm</title><circle cx="${cx}" cy="${cy}" r="${ring}" fill="${c}" fill-opacity=".14" stroke="${c}" stroke-opacity=".5" stroke-dasharray="3 3"/><rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" rx="${Math.max(1, r * 0.2)}" fill="#0b1220" stroke="${c}" stroke-width="1.6"/>${k === "steckdose" ? `<circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="none" stroke="${c}" stroke-width="1"/><circle cx="${cx - r * 0.22}" cy="${cy}" r="${Math.max(0.6, r * 0.1)}" fill="${c}"/><circle cx="${cx + r * 0.22}" cy="${cy}" r="${Math.max(0.6, r * 0.1)}" fill="${c}"/>` : `<rect x="${cx - r * 0.55}" y="${cy - r * 0.62}" width="${r * 1.1}" height="${r * 1.24}" rx="${Math.max(0.8, r * 0.15)}" fill="none" stroke="${c}" stroke-width="1"/><rect x="${cx - r * 0.38}" y="${cy - r * 0.42}" width="${r * 0.76}" height="${r * 0.84}" rx="1" fill="${c}" fill-opacity="${k === "lichtschalter" ? 0.9 : 0.55}"/>`}<text x="${cx}" y="${cy - ring - 4}" text-anchor="middle" font-size="${big ? 11 : 9}" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${nm} · ${hh} cm</text></g>`;
    });
    let n = 0;
    (P.ln || []).filter((q) => q.fl === w.fl).forEach((q) => {
      const c = (Kc[q.k] || Kc.strom)[2];
      if (q.v) { const u = on(q.x, q.y, 14); if (u == null) return; n++; leg.add(q.k); const x = PL + (u / sc) * S, y0 = q.hz2 != null ? Y(q.hz2) : PT, y1 = q.hz2 != null ? Y(q.hz) : PT + Hp; g += `<path d="M${x} ${y0}V${y1}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>${q.hz2 != null ? `<text x="${x + 6}" y="${(y0 + y1) / 2}" font-size="9" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2" paint-order="stroke">${q.hz}–${q.hz2} cm</text>` : ""}`; return; }
      const d1 = this._grWvDist(sg, q.x, q.y), d2 = this._grWvDist(sg, q.x2, q.y2), u1 = d1[1], u2 = d2[1];
      if (d1[3] > 14 || d2[3] > 14 || (u1 < -14 && u2 < -14) || (u1 > Lpx + 14 && u2 > Lpx + 14)) return;   /* liegt entlang dieser Wand (auch wenn sie darüber hinausläuft, dann wird gekappt) */
      n++; leg.add(q.k); const xa = PL + (Math.max(0, Math.min(Lpx, u1)) / sc) * S, xb = PL + (Math.max(0, Math.min(Lpx, u2)) / sc) * S;
      g += `<path d="M${xa} ${Y(q.hz)}H${xb}" stroke="${c}" stroke-width="3" stroke-linecap="round"/><text x="${(xa + xb) / 2}" y="${Y(q.hz) - 4}" text-anchor="middle" font-size="9" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2" paint-order="stroke">${q.hz} cm</text>`;
    });
    let hit = ""; if (big) {
      const q0 = this._grWvP, S0 = this._grLnSt();
      g += `<g class="grwvcr" pointer-events="none" style="display:none"><path class="grwvcv" d="M0 ${PT}V${PT + Hp}" stroke="#fbbf24" stroke-width=".8" stroke-dasharray="3 3"/><path class="grwvch" d="M${PL} 0H${PL + Wp}" stroke="#fbbf24" stroke-width=".8" stroke-dasharray="3 3"/></g>`;
      if (q0 && q0.k === "p" && S0.v) g += `<circle cx="${PL + q0.u * S}" cy="${Y(q0.h)}" r="6" fill="${(Kc[S0.k] || Kc.strom)[2]}" stroke="#fff" stroke-width="1.5"/><text x="${PL + q0.u * S + 9}" y="${Y(q0.h) + 3}" font-size="10" fill="#e2e8f0">unten ${q0.h} cm</text>`;
      if (q0 && q0.k === "p" && !S0.v) g += `<circle cx="${PL + q0.u * S}" cy="${Y(q0.h)}" r="6" fill="${(Kc[S0.k] || Kc.strom)[2]}" stroke="#fff" stroke-width="1.5"/><text x="${PL + q0.u * S}" y="${Y(q0.h) - 10}" text-anchor="middle" font-size="10" fill="#e2e8f0">${q0.h} cm</text>`;
      hit = `<rect class="grwvhit" x="${PL}" y="${PT}" width="${Wp}" height="${Hp}" fill="transparent" style="cursor:crosshair" data-pl="${PL}" data-pt="${PT}" data-s="${S}" data-w="${Wcm}" data-h="${H}" data-lpx="${Lpx}"/>`;
    }
    const lg = [...leg].map((k) => `<span><i style="background:${Kc[k][2]}"></i>${Kc[k][1]}</span>`).join("");
    return `<div class="grwv"><div style="font-weight:700;margin:10px 0 4px">Wandansicht · ${String((Wcm / 100).toFixed(2)).replace(".", ",")} m × ${String((H / 100).toFixed(2)).replace(".", ",")} m</div>
      <div style="overflow-x:auto"><svg viewBox="0 0 ${Math.round(PL + Wp + 14)} ${Math.round(PT + Hp + 24)}" ${big ? 'style="width:100%;max-height:78%"' : `width="${Math.round(PL + Wp + 14)}"`} role="img" aria-label="Wand von vorn"><rect x="${PL}" y="${PT}" width="${Wp}" height="${Hp}" fill="#1e293b" stroke="#94a3b8" stroke-width="1.4"/><path d="M${PL - 6} ${PT + Hp}H${PL + Wp + 6}" stroke="#a8a29e" stroke-width="2.4"/>${g}${hit}</svg></div>
      ${big ? `<div class="grwvh" style="margin:4px 0;font-size:.9rem;color:#fbbf24">${this._grAdd && this._grAdd("gr_leitungen") ? (this._grLnSt().sd ? `${{ d: "Steckdose", l: "Lichtschalter", s: "Schalter" }[this._grLnSt().sd]} setzen (8 × 8 cm): Stelle und Höhe auf der Wand antippen. Nochmal auf den Button tippen beendet das Setzen.` : this._grLnSt().v ? (this._grLnSt().vf ? "Senkrechte Leitung über die ganze Wand: Stelle antippen." : this._grWvP ? "Oberen Punkt antippen – gleiche Stelle, andere Höhe." : "Senkrechte Leitung: Unteren Punkt antippen (Stelle und Höhe).") : this._grWvP ? "Zweiten Punkt antippen – gleiche Höhe wie der erste." : "Leitung zeichnen: Ersten Punkt auf der Wand antippen (Stelle und Höhe).") : ""}</div>` : ""}${big ? `<div class="grseg" style="margin:2px 0 6px">${[["d", "🔌 Steckdose"], ["l", "💡 Lichtschalter"], ["s", "Schalter / Taster"]].map(([k, t]) => `<button class="${this._grLnSt().sd === k ? "on" : ""}" data-act="grxlnsd" data-v="${k}" style="font-weight:700">${t}${this._grLnSt().sd === k ? " setzen" : ""}</button>`).join("")}</div>` : ""}${big && this._grLnSt().v && !this._grLnSt().sd ? `<div class="grseg" style="margin:2px 0 6px"><button class="${this._grLnSt().vf ? "" : "on"}" data-act="grxlnvf" data-v="0">Von … bis (2 Tipps)</button><button class="${this._grLnSt().vf ? "on" : ""}" data-act="grxlnvf" data-v="1">Boden bis Decke (1 Tipp)</button></div>` : ""}<div class="mut sm" style="display:flex;gap:10px;flex-wrap:wrap">${lg || (n ? "" : "Keine Leitung an dieser Wand.")}<span>Maße: Höhe in cm über dem Boden</span></div>
      <style>.grwv i{display:inline-block;width:9px;height:9px;border-radius:99px;margin-right:4px}</style></div>`;
  }
