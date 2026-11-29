  /* D7 Ebene „Belegung“ (v0.18): jeder Raum bekommt eine Farbe nach Nutzungsanteil, dazu Stunden pro Tag und ein 24-Stunden-Profil.
     Daten: Websocket fenster_heizung/gr_belegung (Verlauf der Bewegungs-/Präsenzmelder je Raum, 7 Tage), 10 Minuten zwischengespeichert. */
  /* Addons von Modul 0 gehören zu Sponsor Max */
  _grMax() { return !!(this._lgMax && this._lgMax()); }
  /* Erweiterungen von Modul 0 sind Addons (gr_wlan, gr_leitungen, gr_pakete, gr_fahrzeuge): nur mit Sponsor Max und nur, wenn das Addon installiert und aktiv ist.
     Solange die Addon-Liste noch nicht da ist (oder fehlt), gilt es als aktiv, damit nichts flackert. */
  _grHasAd(id) {
    const S = this._ad && this._ad.d; if (!S || S.error || !(S.addons || []).length) { if (this._adLoad && !this._ad) this._adLoad(); return true; }
    const a = S.addons.find((x) => x.id === id); return !a || (!!a.installed && a.status === "on");
  }
  _grAdd(id) { return this._grMax() && this._grHasAd(id); }
  _grBelBtn(html) {
    if (!this._grMax()) return String(html);
    const on = !!this._grLy().bel;
    return String(html).replace(/^(<div class="grl[^"]*">)/, `$1<button class="${on ? "on" : ""}" data-act="grxly" data-k="bel" aria-pressed="${on}"><i style="background:#f97316"></i>Belegung</button>`);
  }
  _grBelLoad() {
    const B = this._grBel, now = Date.now(); if (this._grBelBusy || (B && now - B.t < 600000)) return;
    this._grBelBusy = true;
    this._hass.callWS({ type: "fenster_heizung/gr_belegung", days: 7 }).then((d) => { this._grBel = { t: Date.now(), d }; }).catch(() => { this._grBel = { t: Date.now(), d: null }; }).finally(() => { this._grBelBusy = false; this._render(); });
  }
  _grBelDraw(sr) {
    if (!sr || !this._grLy().bel) return; this._grBelLoad(); const B = this._grBel; if (!B || !B.d) return;
    const P = this._grPlan(); if (!P || P.error) return;
    sr.querySelectorAll("svg.grzsvg").forEach((svg) => {
      if (svg.querySelector(".grbl")) return; const fl = svg.dataset.fl; let g = "";
      (P.items || []).filter((r) => r.t === "r" && r.fl === fl && !r.ds && B.d.rooms[r.id]).forEach((r) => {
        const R = B.d.rooms[r.id], pts = Array.isArray(r.pts) && r.pts.length >= 3 ? r.pts : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
        const d = pts.map((p) => p.join(",")).join(" "), x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1])), tx = x0 + 10;
        if (!R.sensors) { g += `<polygon points="${d}" fill="#64748b" fill-opacity=".28"/><text x="${tx}" y="${y0 + 20}" font-size="11" font-weight="700" fill="#e2e8f0" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">kein Melder</text>`; return; }
        const s = Math.min(1, R.share * 4), hue = Math.round(210 - 190 * s), mx = Math.max(1, ...R.profile), bw = Math.min(4, Math.max(1.5, (x1 - x0 - 24) / 24)), by = y1 - 8, fs = (y1 - y0) < 90 ? 11 : 14;
        const bars = R.profile.map((v, i) => `<rect x="${tx + i * bw}" y="${by - (v / mx) * 18}" width="${bw - 0.7}" height="${Math.max(0.6, (v / mx) * 18)}" fill="#fff" fill-opacity=".9"/>`).join("");
        g += `<polygon points="${d}" fill="hsl(${hue} 85% 52%)" fill-opacity="${(0.25 + s * 0.35).toFixed(2)}"/><text x="${tx}" y="${y0 + 8 + fs}" font-size="${fs}" font-weight="800" fill="#fff" stroke="#0b1220" stroke-width="3" paint-order="stroke">${String(R.hours_per_day).replace(".", ",")} h/Tag</text><text x="${tx}" y="${y0 + 10 + fs * 2}" font-size="9.5" fill="#fff" stroke="#0b1220" stroke-width="2.5" paint-order="stroke">${String(R.sessions_per_day).replace(".", ",")}× genutzt${R.peak.length ? " · meist " + R.peak.join(", ") + " Uhr" : ""}</text>${bars}`;
      });
      svg.insertAdjacentHTML("beforeend", `<g class="grbl" pointer-events="none">${g}</g>`);
    });
  }
