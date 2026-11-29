  /* Leitungsplan (Addon, nur Sponsor Max): Strom-, Wasser-, Abwasser-, Heizungs- und Datenleitungen in der Wand festhalten.
     Waagerecht: zwei Punkte im Plan antippen, dazu die Höhe über dem Boden (Fußleiste, Steckdosenhöhe, Decke). Senkrecht: ein Punkt, die Leitung läuft von Boden bis Decke.
     Gespeichert im Plan unter „ln“. Ebene „Leitungen“ zeigt sie im Plan, die Liste im Reiter „Etage & Plan“ hilft beim Nachsehen und Löschen. */
  _grLnK() { return [["strom", "Strom", "#f59e0b"], ["wasser", "Wasser", "#38bdf8"], ["abwasser", "Abwasser", "#a8a29e"], ["heizung", "Heizung", "#ef4444"], ["daten", "Daten", "#a78bfa"]]; }
  _grLnBtn(html) {
    if (!this._grMax || !this._grMax()) return String(html);
    const on = !!this._grLy().ln;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="ln" aria-pressed="${on}"><i style="background:#f59e0b"></i>Leitungen</button>`);
  }
  _grLnSt() { return (this._grLnS = this._grLnS || { k: "strom", v: false, hz: 115 }); }
  _grLnLen(q) { const sc = this._sfScale() || 40; return Math.hypot(q.x2 - q.x, q.y2 - q.y) / sc; }
  _grLnBox() {
    if (!this._grMax || !this._grMax()) return "";
    const ed = this._sfEd, P = ed && ed.plan; if (!P) return "";
    const S = this._grLnSt(), K = this._grLnK(), fl = (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id), list = (P.ln || []).filter((q) => q.fl === fl), on = !!ed.ln;
    const kn = (k) => (K.find((x) => x[0] === k) || K[0]);
    const rows = list.map((q) => `<div class="grlnr"><i style="background:${kn(q.k)[2]}"></i><span>${kn(q.k)[1]}: ${q.v ? "senkrecht, Boden bis Decke" : `waagerecht, ${num(this._grLnLen(q), 1)} m in ${q.hz} cm Höhe`}</span><button data-act="grxlndel" data-v="${esc(q.id)}" aria-label="Leitung löschen">${ic("close", 12)}</button></div>`).join("");
    return `<div class="sffld grlnb"><label>Leitungen in der Wand <i class="spntier">Max</i></label>
      <div class="grseg">${K.map((x) => `<button class="${S.k === x[0] ? "on" : ""}" data-act="grxlnk" data-v="${x[0]}" style="box-shadow:inset 0 -3px 0 ${x[2]}">${x[1]}</button>`).join("")}</div>
      <div class="grseg" style="margin-top:6px"><button class="${!S.v ? "on" : ""}" data-act="grxlnv" data-v="0">waagerecht</button><button class="${S.v ? "on" : ""}" data-act="grxlnv" data-v="1">senkrecht</button></div>
      ${S.v ? "" : `<div class="grseg" style="margin-top:6px">${[[30, "Fußleiste 30 cm"], [115, "Steckdose 115 cm"], [250, "Decke 250 cm"]].map((h) => `<button class="${S.hz === h[0] ? "on" : ""}" data-act="grxlnh" data-v="${h[0]}">${h[1]}</button>`).join("")}</div>`}
      <div style="margin-top:8px"><button class="btn2 ${on ? "on" : ""}" data-act="grxlngo">${on ? (ed.ln.p.length ? "Zweiten Punkt antippen …" : S.v ? "Punkt im Plan antippen …" : "Ersten Punkt antippen …") : "Leitung zeichnen"}</button>${on ? ` <button class="btn2" data-act="grxlnno">Abbrechen</button>` : ""}</div>
      ${rows ? `<div class="grlnl">${rows}</div>` : `<div class="mut sm" style="margin-top:6px">Noch keine Leitung auf dieser Etage.</div>`}
      <style>.grlnr{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:.82rem}.grlnr i{width:10px;height:10px;border-radius:99px;flex:none}.grlnr span{flex:1}.grlnr button{border:0;background:transparent;color:inherit;opacity:.7;min-width:30px;min-height:30px}</style></div>`;
  }
  _grLnAct(a, v) {
    const ed = this._sfEd, P = ed && ed.plan, S = this._grLnSt(); if (!P || !(this._grMax && this._grMax())) return false;
    if (a === "grxlnk") { S.k = v; this._render(); return true; }
    if (a === "grxlnv") { S.v = v === "1"; if (ed.ln) ed.ln.p = []; this._render(); return true; }
    if (a === "grxlnh") { S.hz = Number(v) || 115; this._render(); return true; }
    if (a === "grxlngo") { ed.ln = ed.ln ? null : { p: [] }; ed.meas = null; this._render(); return true; }
    if (a === "grxlnno") { ed.ln = null; this._render(); return true; }
    if (a === "grxlndel") { this._sfSnap(); P.ln = (P.ln || []).filter((q) => q.id !== v); this._render(); return true; }
    return false;
  }
  /* Tipp auf den Plan im Zeichenmodus; true, wenn der Tipp verbraucht wurde */
  _grLnTap(x, y) {
    const ed = this._sfEd, P = ed && ed.plan, S = this._grLnSt(); if (!P || !ed.ln) return false;
    const fl = (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id), id = "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    if (S.v) { this._sfSnap(); (P.ln = P.ln || []).push({ id, fl, k: S.k, v: 1, x: Math.round(x), y: Math.round(y), x2: Math.round(x), y2: Math.round(y) }); ed.ln = { p: [] }; this._render(); return true; }
    if (ed.ln.fl && ed.ln.fl !== fl) ed.ln = { p: [] };   /* Etage gewechselt: angefangene Leitung verwerfen */
    ed.ln.fl = fl; ed.ln.p.push([Math.round(x), Math.round(y)]);
    if (ed.ln.p.length === 2) { const [a, b] = ed.ln.p; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 8) { this._sfSnap(); (P.ln = P.ln || []).push({ id, fl, k: S.k, x: a[0], y: a[1], x2: b[0], y2: b[1], hz: S.hz }); } ed.ln = { p: [], fl }; }
    this._render(); return true;
  }
  _grLnDraw(sr) {
    if (!sr) return; const ed = this._sfEd, edit = !!(ed && ed.ln), on = !!this._grLy().ln || edit; if (!on || !(this._grMax && this._grMax())) return;
    const P = (edit ? ed.plan : this._grPlan()); if (!P || P.error) return; const K = this._grLnK(), kn = (k) => (K.find((x) => x[0] === k) || K[0]);
    sr.querySelectorAll("svg.grzsvg, svg.sfpe").forEach((svg) => {
      if (svg.querySelector(".grln")) return; const fl = svg.dataset.fl || (this._sfFl ? this._sfFl() : ((P.floors || [])[0] || {}).id); let g = "";
      (P.ln || []).filter((q) => q.fl === fl).forEach((q) => {
        const c = kn(q.k)[2];
        g += q.v ? `<circle cx="${q.x}" cy="${q.y}" r="6" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="2.2"/><path d="M${q.x} ${q.y - 3}v6M${q.x - 2} ${q.y - 1}l2 -2l2 2M${q.x - 2} ${q.y + 1}l2 2l2 -2" stroke="${c}" stroke-width="1.2" fill="none"/>`
          : `<path d="M${q.x} ${q.y}L${q.x2} ${q.y2}" stroke="${c}" stroke-width="3.2" stroke-dasharray="9 5" stroke-linecap="round" stroke-opacity=".9"/><text x="${(q.x + q.x2) / 2}" y="${(q.y + q.y2) / 2 - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="${c}" stroke="#0b1220" stroke-width="2.4" paint-order="stroke">${q.hz} cm</text>`;
      });
      if (edit && ed.ln.p.length) g += ed.ln.p.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#f59e0b" stroke="#451a03" stroke-width="2"/>`).join("");
      svg.insertAdjacentHTML("beforeend", `<g class="grln" pointer-events="none">${g}</g>`);
    });
  }
