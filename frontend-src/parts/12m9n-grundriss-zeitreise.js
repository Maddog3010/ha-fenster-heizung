  /* D2 Zeitreise (v0.18): Regler unter dem Plan, der den Tag rückwärts zeigt – Temperatur, offene Fenster und Bewegung je Raum aus dem Verlauf.
     Daten: Websocket fenster_heizung/gr_zeitreise (ein Tag in 15-Minuten-Schritten je Raum), 5 Minuten zwischengespeichert. */
  _grZrBtn(html) {
    if (this._grWlBtn) html = this._grWlBtn(html);
    if (!this._grMax()) return String(html);
    const on = !!this._grLy().zr;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="zr" aria-pressed="${on}"><i style="background:#a78bfa"></i>Zeitreise</button>`);
  }
  _grZrSt() { return (this._grZr = this._grZr || { day: 0, i: null }); }
  _grZrLoad() {
    const Z = this._grZrSt(), C = (this._grZrC = this._grZrC || {}), c = C[Z.day];
    if (this._grZrBusy || (c && Date.now() - c.t < 300000)) return c ? c.d : null;
    this._grZrBusy = true; const day = Z.day;
    this._hass.callWS({ type: "fenster_heizung/gr_zeitreise", day }).then((d) => { C[day] = { t: Date.now(), d }; }).catch(() => { C[day] = { t: Date.now(), d: null }; }).finally(() => { this._grZrBusy = false; this._render(); });
    return c ? c.d : null;
  }
  _grZrTime(d, i) { if (d && d.t0 != null) { const t = new Date((d.t0 + i * d.step) * 1000); return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; } const m = d ? Math.round((i * d.step) / 60) : 0; return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }
  /* Index der aktuellen Zeit auf der Tagesachse (richtig auch an Tagen mit Zeitumstellung) */
  _grZrNowIdx(d) { return Math.max(0, Math.min(d.n - 1, Math.floor((Date.now() / 1000 - (d.t0 != null ? d.t0 : 0)) / d.step))); }
  _grZrBar() {
    if (!this._grLy().zr) return "";
    const Z = this._grZrSt(), d = this._grZrLoad(), now = new Date();
    if (!d || !d.n) return `<div class="grzrb"><span class="mut sm">Zeitreise: Verlauf wird geladen …</span></div>`;
    const cur = Z.i == null ? (Z.day === 0 ? this._grZrNowIdx(d) : Math.floor(d.n / 2)) : Math.min(d.n - 1, Z.i);
    const dl = Z.day === 0 ? "Heute" : Z.day === 1 ? "Gestern" : `Vor ${Z.day} Tagen`;
    return `<div class="grzrb"><button data-act="grxzr" data-v="d+1" aria-label="Einen Tag früher">‹</button><b class="grzd">${dl}</b><button data-act="grxzr" data-v="d-1" aria-label="Einen Tag später" ${Z.day <= 0 ? "disabled" : ""}>›</button><input class="grzr" data-f="grzr" type="range" min="0" max="${d.n - 1}" value="${cur}" aria-label="Uhrzeit"><span class="grzt">${this._grZrTime(d, cur)} Uhr</span></div>`;
  }
  _grZrDraw(sr, idx) {
    if (!sr || !this._grLy().zr) return; const Z = this._grZrSt(), c = (this._grZrC || {})[Z.day], d = c && c.d; if (!d || !d.n) return;
    const P = this._grPlan(); if (!P || P.error) return;
    const now = new Date(), i = idx != null ? idx : Z.i == null ? (Z.day === 0 ? this._grZrNowIdx(d) : Math.floor(d.n / 2)) : Math.min(d.n - 1, Z.i);
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      const old = svg.querySelector(".grzo"); if (old) old.remove(); const fl = svg.dataset.fl; let g = "";
      (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds && d.rooms[r.id]).forEach((r) => {
        const R = d.rooms[r.id], pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
        const poly = pts.map((p) => p.join(",")).join(" "), x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), t = R.temp && R.temp[i], w = R.win && R.win[i], o = R.occ && R.occ[i], tx = x0 + 10, fs = 14;
        g += `<polygon points="${poly}" fill="${t != null && this._grTcol ? this._grTcol(t) : "#64748b"}" fill-opacity="${t != null ? 0.34 : 0.12}"/>`;
        g += `<text x="${tx}" y="${y0 + 8 + fs}" font-size="${fs}" font-weight="800" fill="#fff" stroke="#0b1220" stroke-width="3" paint-order="stroke">${t != null ? String(t.toFixed(1)).replace(".", ",") + " °C" : "–"}</text>`;
        if (w) g += `<text x="${tx}" y="${y0 + 10 + fs * 2}" font-size="11" font-weight="700" fill="#fecaca" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${w >= 2 ? w + " Fenster" : "Fenster"} offen</text>`;
        if (o) g += `<circle cx="${tx + 6}" cy="${y0 + 14 + fs * 2 + (w ? 12 : -2)}" r="5" fill="#34d399" stroke="#0b1220" stroke-width="1.5"/><text x="${tx + 16}" y="${y0 + 18 + fs * 2 + (w ? 12 : -2)}" font-size="10.5" fill="#d1fae5" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">Bewegung</text>`;
      });
      svg.insertAdjacentHTML("beforeend", `<g class="grzo" pointer-events="none">${g}</g>`);
    });
  }
