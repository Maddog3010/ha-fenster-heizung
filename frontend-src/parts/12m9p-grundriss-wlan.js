  /* WLAN-Abdeckung (Addon, nur Sponsor Max): jeder Raum bekommt eine Farbe nach der geschätzten Funkstärke des besten WLAN-Zugangspunkts auf der Etage.
     Schätzung ohne Messung: Abstand im Verhältnis zur Reichweite des Zugangspunkts, dazu je durchquerter Wand ein Zuschlag. */
  _grWlBtn(html) {
    if (this._grGdBtn) html = this._grGdBtn(html);
    if (this._grSchBtn) html = this._grSchBtn(html);
    if (this._grLnBtn) html = this._grLnBtn(html);
    if (!this._grAdd || !this._grAdd("gr_wlan")) return String(html);
    const on = !!this._grLy().wl;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="wl" aria-pressed="${on}"><i style="background:#22c55e"></i>WLAN</button>`);
  }
  _grWlRoomPts(r) { return Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]; }
  _grWlCross(a, b, c, d) {   /* schneiden sich die Strecken a–b und c–d? */
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }
  /* Stufe je Raum: [Anteil, Wände, Name der Stufe 0–3, Abstand in m] oder null ohne Zugangspunkt */
  _grWlRate(P, fl, r) {
    const sc = this._sfScale() || 100, aps = (P.items || []).filter((i) => i.t === "h" && i.fl === fl && i.hk === "wlan");
    if (!aps.length) return null;
    const pts = this._grWlRoomPts(r), cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const walls = (P.items || []).filter((i) => i.t === "w" && i.fl === fl), rooms = (P.items || []).filter((i) => i.t === "r" && i.fl === fl && !i.ds);
    let best = null;
    aps.forEach((ap) => {
      const a = [ap.x, ap.y], b = [cx, cy], dm = Math.hypot(a[0] - b[0], a[1] - b[1]) / sc;
      let n = walls.filter((w) => this._grWlCross(a, b, [w.x, w.y], [w.x2, w.y2])).length, e = 0;
      rooms.forEach((q) => { const pp = this._grWlRoomPts(q); pp.forEach((p0, k) => { if (this._grWlCross(a, b, p0, pp[(k + 1) % pp.length])) e++; }); });
      n = Math.max(n, Math.ceil(e / 2));   /* Wand-Teile liegen meist auf den Raumkanten: nicht doppelt zählen */
      const f = dm / (ap.rg || 10) + 0.18 * n, lv = f < 0.5 ? 3 : f < 0.85 ? 2 : f < 1.2 ? 1 : 0;
      if (!best || f < best[0]) best = [f, n, lv, dm];
    });
    return best;
  }
  _grWlDraw(sr) {
    if (!sr || !this._grLy().wl || !this._grAdd || !this._grAdd("gr_wlan")) return;
    const P = this._grPlan(); if (!P || P.error) return;
    const T = [["kein Empfang", "#ef4444"], ["schwach", "#f59e0b"], ["mittel", "#84cc16"], ["gut", "#22c55e"]];
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grwl")) return; const fl = svg.dataset.fl; let g = "";
      (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds).forEach((r) => {
        const R = this._grWlRate(P, fl, r), pts = this._grWlRoomPts(r), x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1]));
        const d = pts.map((p) => p.join(",")).join(" ");
        if (!R) { g += `<polygon points="${d}" fill="#64748b" fill-opacity=".25"/><text x="${x0 + 10}" y="${y0 + 20}" font-size="11" font-weight="700" fill="#e2e8f0" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">kein WLAN-Punkt</text>`; return; }
        const t = T[R[2]];
        g += `<polygon points="${d}" fill="${t[1]}" fill-opacity=".34"/><text x="${x0 + 10}" y="${y0 + 22}" font-size="14" font-weight="800" fill="#fff" stroke="#0b1220" stroke-width="3" paint-order="stroke">${t[0]}</text><text x="${x0 + 10}" y="${y0 + 38}" font-size="10.5" fill="#e2e8f0" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${String(R[3].toFixed(1)).replace(".", ",")} m · ${R[1]} Wand${R[1] === 1 ? "" : "e"}</text>`;
      });
      svg.insertAdjacentHTML("beforeend", `<g class="grwl" pointer-events="none">${g}</g>`);
    });
  }
