  /* Schnitt-Ansicht (v0.18): das Haus von der Seite – Etagen übereinander (Keller unter dem Boden, Dach oben), Räume mit Name, Fläche und Höhe,
     Dachschrägen aus „Boden & Höhe“. Ebene „Schnitt“ in der Ebenen-Leiste; das Bild erscheint über dem Plan. Keine Daten außer dem Plan nötig. */
  _grSchBtn(html) {
    if (this._grSlBtn) html = this._grSlBtn(html);
    const on = !!this._grLy().sch;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="sch" aria-pressed="${on}"><i style="background:#94a3b8"></i>Schnitt</button>`);
  }
  _grSchSvg(P) {
    const sc = (P.scale > 0 ? P.scale : 40) / 100, I = P.items || [], RK = { keller: 0, eg: 1, og: 2, dg: 3, dachboden: 4 }, DEF = { keller: 220, eg: 260, og: 250, dg: 250, dachboden: 200 };
    const fls = (P.floors || []).map((f, n) => ({ f, n })).filter((o) => !o.f.ga && o.f.k !== "garage").sort((a, b) => (RK[a.f.k] ?? 1) - (RK[b.f.k] ?? 1) || a.n - b.n).map((o) => o.f);
    const rms0 = (fl) => I.filter((r) => r.t === "r" && r.fl === fl.id && !r.ds), yr = (r) => { const p = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[0, r.y], [0, r.y + (r.h || 0)]]; return [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]; };
    const ay = fls.flatMap((f) => rms0(f)).map(yr), cut = ay.length ? (Math.min(...ay.map((q) => q[0])) + Math.max(...ay.map((q) => q[1]))) / 2 : 0;   /* Schnittlinie durch die Mitte des Hauses */
    const rms = (fl) => { const a = rms0(fl), c = a.filter((r) => yr(r)[0] <= cut && yr(r)[1] >= cut); return c.length ? c : a; };
    const bb = (r) => { const p = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y]]; return [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))]; };
    const all = fls.flatMap((f) => rms(f)); if (!all.length) return "";
    const X0 = Math.min(...all.map((r) => bb(r)[0])), X1 = Math.max(...all.map((r) => bb(r)[1])), W = Math.max(1, (X1 - X0) / sc);   /* cm */
    const gF = (P.floors || []).filter((f) => f.k === "garage" && !f.ga), gR = gF.flatMap((f) => rms0(f)), gB = gR.length ? [Math.min(...gR.map((r) => bb(r)[0])), Math.max(...gR.map((r) => bb(r)[1]))] : null, GW = gB ? (gB[1] - gB[0]) / sc : 0, Wt = W + (GW ? 60 + GW : 0);   /* Garage steht neben dem Haus auf Geländehöhe */
    const SL = 24, rows = fls.map((f) => { const rs = rms(f); const H = Math.max(...rs.map((r) => r.hh || 0), rs.length ? DEF[f.k] || 250 : 0) || DEF[f.k] || 250; return { f, rs, H: f.hl ? Math.round(H / 2) : H }; }).filter((o) => o.rs.length);
    if (!rows.length) return "";
    const below = rows.filter((o) => o.f.k === "keller"), above = rows.filter((o) => o.f.k !== "keller"), hAbove = above.reduce((t, o) => t + o.H + SL, 0) + 140, hBelow = below.reduce((t, o) => t + o.H + SL, 0) + 40;
    const S = Math.min(560 / Wt, 330 / (hAbove + hBelow)), PX = 70, gx = (x) => PX + ((x - X0) / sc) * S, Wp = Wt * S, Wh = W * S, g0 = 20 + hAbove * S;   /* g0 = Geländelinie */
    let s = `<rect x="${PX - 30}" y="${g0}" width="${Wp + 60}" height="${hBelow * S}" fill="#6b4b2e" fill-opacity=".28"/><path d="M${PX - 30} ${g0}H${PX + Wp + 30}" stroke="#a8a29e" stroke-width="2"/>`;
    let y = g0;
    below.forEach((o) => { const top = y; y += (o.H + SL) * S; s += this._grSchRow(o, top, S, gx, SL, sc, true); });
    y = g0; const top0 = g0;
    above.forEach((o) => { y -= (o.H + SL) * S; s += this._grSchRow(o, y, S, gx, SL, sc, false); });
    if (gB) gF.forEach((f) => { const rs = rms0(f), HG = Math.max(...rs.map((r) => r.hh || 0), 250); rs.forEach((r) => { const [a, b] = this._grSchBb(r), x = PX + (W + 60 + (a - gB[0]) / sc) * S, w = ((b - a) / sc) * S, hh = (r.hh || HG) * S; s += `<path d="M${x} ${g0}V${g0 - hh}H${x + w}V${g0}Z" fill="#1e293b" stroke="#94a3b8" stroke-width="1.4"/><path d="M${x - 3} ${g0 - hh}L${x + w / 2} ${g0 - hh - 22 * S}L${x + w + 3} ${g0 - hh}Z" fill="#7f1d1d" fill-opacity=".45" stroke="#fca5a5" stroke-width="1.2"/><text x="${x + w / 2}" y="${g0 - hh / 2}" text-anchor="middle" font-size="${Math.max(8, Math.min(12, w / 7))}" font-weight="700" fill="#e2e8f0">${esc(r.n || f.n || "Garage")}</text>`; }); });
    const rf = Math.min(Wh * 0.28, 130 * S); s = `<path d="M${PX - 10} ${y}L${PX + Wh / 2} ${y - rf}L${PX + Wh + 10} ${y}Z" fill="#7f1d1d" fill-opacity=".55" stroke="#fca5a5" stroke-width="1.6"/>` + s;
    return `<svg viewBox="0 0 ${Math.round(Wp + PX + 40)} ${Math.round(g0 + hBelow * S + 24)}" width="100%" style="max-height:min(52vh,420px)" role="img" aria-label="Schnitt durchs Haus">${s}<text x="${PX + Wp}" y="${Math.round(g0 + hBelow * S + 18)}" text-anchor="end" font-size="10" fill="#94a3b8">Schnitt in der Mitte des Hauses · Breite ${String((W / 100).toFixed(1)).replace(".", ",")} m</text></svg>`;
  }
  _grSchRow(o, top, S, gx, SL, sc, keller) {
    const H = o.H, h = H * S, nm = String(o.f.n || ""); let s = `<rect x="${gx(Math.min(...o.rs.map((r) => this._grSchBb(r)[0]))) - 4}" y="${top + (keller ? 0 : h)}" width="${(Math.max(...o.rs.map((r) => this._grSchBb(r)[1])) - Math.min(...o.rs.map((r) => this._grSchBb(r)[0]))) / sc * S + 8}" height="${SL * S}" fill="#475569" fill-opacity=".9"/>`;
    const yT = keller ? top + SL * S : top;
    o.rs.forEach((r) => {
      const [a, b] = this._grSchBb(r), x = gx(a), w = ((b - a) / sc) * S, hh = (r.hh || H) * S, kn = r.dn && (r.sd === "w" || r.sd === "o") ? (r.kn || 100) * S : 0;
      let d = `M${x} ${yT + h}V${yT + h - hh}H${x + w}V${yT + h}Z`;
      if (kn) { const run = Math.min(w, ((r.hh || H) - (r.kn || 100)) / Math.tan(((r.dn || 35) * Math.PI) / 180) * S), top2 = yT + h - hh; d = r.sd === "w" ? `M${x} ${yT + h}V${yT + h - kn}L${x + run} ${top2}H${x + w}V${yT + h}Z` : `M${x} ${yT + h}V${top2}H${x + w - run}L${x + w} ${yT + h - kn}V${yT + h}Z`; }
      s += `<path d="${d}" fill="${keller ? "#334155" : "#1e293b"}" stroke="#94a3b8" stroke-width="1.4"/>`;
      const fs = Math.max(8, Math.min(13, w / 7)); s += `<text x="${x + w / 2}" y="${yT + h - hh / 2}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#e2e8f0">${esc(r.n || "")}</text><text x="${x + w / 2}" y="${yT + h - hh / 2 + fs + 2}" text-anchor="middle" font-size="${Math.max(7, fs - 2)}" fill="#94a3b8">${String(((r.hh || H) / 100).toFixed(2)).replace(".", ",")} m</text>`;
    });
    return s + `<text x="64" y="${yT + h - h / 2 + 4}" text-anchor="end" font-size="12" font-weight="700" fill="#e2e8f0">${esc(nm)}</text>`;
  }
  _grSchBb(r) { const p = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, 0], [r.x + (r.w || 0), 0]]; return [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))]; }
  _grSchDraw(sr) {
    if (!sr || !this._grLy().sch) return; const P = this._grPlan(); if (!P || P.error) return;
    const svg = sr.querySelector("svg.grzsvg"); if (!svg || !svg.parentNode || sr.querySelector(".grsch")) return;
    const g = this._grSchSvg(P); const html = `<div class="grsch" style="margin:8px 0;padding:10px;border-radius:14px;background:#ffffff0d"><div style="font-weight:700;margin-bottom:6px">Schnitt durchs Haus</div>${g || '<div class="mut sm">Für den Schnitt braucht der Plan mindestens einen Raum.</div>'}</div>`;
    svg.parentNode.insertAdjacentHTML("beforebegin", html);
  }
