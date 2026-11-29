  /* ================= Modul 0 · v0.18 F1 (Rest): Schrägen im Plan, Treppen-Gegenstück, unbeheizt, Reihenfolge, Split-Level, Balkon-Anteil =================
     Dachschrägen werden im Plan schraffiert: unter 1 m dicht (zählt nicht), 1–2 m locker (zählt halb), dazwischen Höhenlinien bei 1 m und 2 m.
     Die Treppe einer Etage erscheint auf der Etage darüber und darunter als gestrichelter Schatten mit Pfeil. Etagen lassen sich verschieben,
     als unbeheizt oder halbe Etage (Split-Level) markieren; Balkon und Terrasse zählen anteilig (25 oder 50 %) zur Wohnfläche. */
  _grSlBtn(html) {
    if (this._grVbBtn) html = this._grVbBtn(html);
    const on = this._grLy().sl !== false;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="sl" aria-pressed="${on}"><i style="background:#f59e0b"></i>Schrägen</button>`);
  }
  /* Schraffur und Höhenlinien eines Raums mit Dachschräge als SVG-Text; id = eindeutige Nummer für die Schnittfläche */
  _grSlSvg(P, r, id) {
    if (!r || !r.sd || !r.dn) return "";
    const sc = P.scale > 0 ? P.scale : 40, tan = Math.tan((r.dn * Math.PI) / 180), kn = r.kn || 0, hh = r.hh || 250;
    const d1 = ((100 - kn) / tan / 100) * sc, d2 = ((200 - kn) / tan / 100) * sc, dm = ((hh - kn) / tan / 100) * sc;   /* Abstand der Linien von der niedrigen Kante in Plan-Einheiten */
    const x0 = r.x, y0 = r.y, w = r.w, h = r.h, hor = r.sd === "n" || r.sd === "s", len = hor ? h : w;
    const band = (a, b) => { a = Math.max(0, a); b = Math.min(len, b); if (b <= a) return null; if (r.sd === "n") return [x0, y0 + a, w, b - a]; if (r.sd === "s") return [x0, y0 + h - b, w, b - a]; if (r.sd === "w") return [x0 + a, y0, b - a, h]; return [x0 + w - b, y0, b - a, h]; };
    const line = (d) => { if (d <= 0 || d >= len) return ""; if (r.sd === "n") return `M${x0} ${y0 + d}h${w}`; if (r.sd === "s") return `M${x0} ${y0 + h - d}h${w}`; if (r.sd === "w") return `M${x0 + d} ${y0}v${h}`; return `M${x0 + w - d} ${y0}v${h}`; };
    const clip = Array.isArray(r.pts) && r.pts.length >= 3 ? `<clipPath id="grsc${id}"><path d="M${r.pts.map((q) => q.join(" ")).join("L")}Z"/></clipPath>` : `<clipPath id="grsc${id}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}"/></clipPath>`;
    const rect = (b, f) => b ? `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="${f}"/>` : "";
    let s = `<defs>${clip}<pattern id="grsd${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" stroke="#f59e0b" stroke-width="1.6" stroke-opacity=".75"/></pattern><pattern id="grsl${id}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v12" stroke="#f59e0b" stroke-width="1" stroke-opacity=".5"/></pattern></defs><g clip-path="url(#grsc${id})">`;
    s += rect(band(0, d1), `url(#grsd${id})`) + rect(band(d1, d2), `url(#grsl${id})`);
    [[d1, "1 m"], [d2, "2 m"]].forEach(([d, t]) => { const p = line(d); if (!p) return; const tx = hor ? x0 + w - 4 : (r.sd === "w" ? x0 + d : x0 + w - d) + 3, ty = hor ? (r.sd === "n" ? y0 + d : y0 + h - d) - 3 : y0 + 11; s += `<path d="${p}" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="5 3"/><text x="${tx}" y="${ty}" ${hor ? 'text-anchor="end"' : ""} font-size="9" font-weight="700" fill="#fbbf24" stroke="#0b1220" stroke-width="2" paint-order="stroke">${t}</text>`; });
    if (dm < len && dm > 0) { const p = line(dm); if (p) s += `<path d="${p}" stroke="#f59e0b" stroke-width="1" stroke-opacity=".6"/>`; }
    return s + "</g>";
  }
  /* Treppen anderer Etagen: Gegenstück auf der Etage darüber und darunter (Reihenfolge der Etagen im Plan, Grundstück ausgenommen) */
  _grStGhost(P, fl) {
    const F = (P.floors || []).filter((f) => !f.ga), RK = { keller: 0, garage: 1, eg: 1, og: 2, dg: 3, dachboden: 4 }, order = F.map((f, n) => ({ f, n })).sort((a, b) => (RK[a.f.k] ?? 1) - (RK[b.f.k] ?? 1) || a.n - b.n).map((o) => o.f);
    const i = order.findIndex((f) => f.id === fl); if (i < 0) return "";
    let g = "";
    [[i - 1, "↑"], [i + 1, "↓"]].forEach(([j, ar]) => {
      const o = order[j]; if (!o) return;
      (P.items || []).filter((q) => q.t === "s" && q.fl === o.id).forEach((q) => {
        const w = q.w || 60, h = q.h || 90, near = (P.items || []).some((z) => z.t === "s" && z.fl === fl && Math.abs(z.x - q.x) < 20 && Math.abs(z.y - q.y) < 20);
        if (near) return;
        g += `<g opacity=".8"><rect x="${q.x}" y="${q.y}" width="${w}" height="${h}" rx="3" fill="#38bdf8" fill-opacity=".1" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="6 4"/><text x="${q.x + w / 2}" y="${q.y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#7dd3fc">${ar}</text><text x="${q.x + w / 2}" y="${q.y + h + 11}" text-anchor="middle" font-size="9" fill="#7dd3fc" stroke="#0b1220" stroke-width="2" paint-order="stroke">Treppe ${esc(o.n)}</text></g>`;
      });
    });
    return g;
  }
  _grSlDraw(sr) {
    if (!sr) return; const ed = this._sfEd, P = ed ? ed.plan : this._grPlan(); if (!P || P.error) return;
    sr.querySelectorAll("svg.grzsvg, svg.sfpe").forEach((svg) => {
      if (svg.querySelector(".grsl")) return; const fl = svg.dataset.fl || (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id); let g = "", n = 0;
      if (this._grLy().sl !== false) (P.items || []).filter((r) => r.t === "r" && r.fl === fl && r.sd && !r.ds).forEach((r) => { g += this._grSlSvg(P, r, `${fl}_${n++}`.replace(/[^A-Za-z0-9_]/g, "")); });
      g += this._grStGhost(P, fl);
      if (g) svg.insertAdjacentHTML("beforeend", `<g class="grsl" pointer-events="none">${g}</g>`);
    });
  }
  /* Zusatz im Etagen-Blatt: unbeheizt, halbe Etage, verschieben; dazu Balkon-Anteil für das ganze Haus */
  _grFloorXBox(fl) {
    const ed = this._sfEd; if (!ed || !fl) return "";
    const b = (a, v, t, on) => `<button class="gsch ${on ? "sel" : ""}" data-act="${a}" data-v="${v}" aria-pressed="${!!on}">${t}</button>`, i = ed.plan.floors.findIndex((f) => f.id === fl.id), bk = ed.plan.bk || 0;
    return `<div class="mut sm" style="margin:8px 0 4px">Etage</div><div class="gschips">${b("grxub", fl.ub ? 0 : 1, "Unbeheizt", !!fl.ub)}${b("grxhl", fl.hl ? 0 : 1, "Halbe Etage", !!fl.hl)}${i > 0 ? b("grxfm", -1, "← nach vorn", false) : ""}${i < ed.plan.floors.length - 1 ? b("grxfm", 1, "nach hinten →", false) : ""}</div>
      <div class="mut sm" style="margin:8px 0 4px">Balkon und Terrasse zur Wohnfläche</div><div class="gschips">${[[0, "Nicht"], [25, "25 %"], [50, "50 %"]].map(([v, t]) => b("grxbk", v, t, bk === v)).join("")}</div>
      <div class="mut sm" style="margin:8px 0 4px">Möbelliste (je Raum, mit Maßen)</div><div class="gschips"><button class="gsch" data-act="grxmbl">Ansehen und drucken</button><button class="gsch" data-act="grxmblcsv">Als Tabelle (CSV)</button></div>
      <div class="mut sm">Unbeheizt: ohne Heizung. Halbe Etage: Split-Level, im Schnitt halb hoch.</div>`;
  }
  _grFloorXAct(a, b) {
    if (!["grxub", "grxhl", "grxfm", "grxbk"].includes(a)) return false;
    const ed = this._sfEd; if (!ed) return true; const v = Number(b.dataset.v), F = ed.plan.floors, id = this._sfFl(), i = F.findIndex((f) => f.id === id); if (i < 0) return true;
    this._sfSnap();
    if (a === "grxub" || a === "grxhl") { const k = a === "grxub" ? "ub" : "hl"; if (v) F[i][k] = 1; else delete F[i][k]; }
    else if (a === "grxfm") { const j = i + v; if (j >= 0 && j < F.length) { [F[i], F[j]] = [F[j], F[i]]; } }
    else { if (v) ed.plan.bk = v; else delete ed.plan.bk; }
    this._render(); return true;
  }
