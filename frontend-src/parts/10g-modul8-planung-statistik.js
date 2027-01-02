  /* ================= Modul 8 · v0.8 Planung & Statistik in der neuen Optik =================
     A12 Ladeplan als ein Band (Sonne als Fläche, Preis als Streifen, Ladefenster, Abfahrt) · A13 Statistik mit Tag/Woche/Monat/Jahr wie Modul 3/4
     B4 geschätzter Ladestand für Autos ohne Sensor. Der Plan kommt fertig aus dem Backend (B1). */
  /* A13: Statistik – Zeitraum wie Modul 3/4, Kacheln mit Vergleich, pro 100 km, Fahrzeuge und Karten */
  _evNarrow() { return (window.innerWidth || 1000) < 620; }
  _evSt() { const n = new Date(); return this._evStV || (this._evStV = { per: "m", at: new Date(n.getFullYear(), n.getMonth(), n.getDate()) }); }
  _evRange(per, at) {
    const a = new Date(at), d0 = per === "d" ? new Date(a.getFullYear(), a.getMonth(), a.getDate()) : per === "w" ? (() => { const x = new Date(a.getFullYear(), a.getMonth(), a.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; })() : per === "m" ? new Date(a.getFullYear(), a.getMonth(), 1) : new Date(a.getFullYear(), 0, 1);
    const d1 = per === "d" ? new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 1) : per === "w" ? new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 7) : per === "m" ? new Date(d0.getFullYear(), d0.getMonth() + 1, 1) : new Date(d0.getFullYear() + 1, 0, 1);
    const prev = per === "d" ? new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - 1) : per === "w" ? new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - 7) : per === "m" ? new Date(d0.getFullYear(), d0.getMonth() - 1, 1) : new Date(d0.getFullYear() - 1, 0, 1);
    return { d0, d1, prev };
  }
  _evAgg(days, d0, d1) {
    const key = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`, a = key(d0), b = key(d1), T = { pv: 0, grid: 0, aw: 0, bat: 0, fe: 0, ba: 0, weg: 0, cost: 0, full: 0, km: 0, veh: {} };
    days.filter((r) => r.d >= a && r.d < b).forEach((r) => { T.pv += r.pv; T.grid += r.grid; T.aw += r.aw || 0; T.bat += r.bat || 0; T.fe += r.fe || 0; T.ba += r.ba || 0; T.weg += r.weg || 0; T.cost += r.cost; T.full += r.full || 0; T.km += r.km || 0;
      Object.entries(r.veh || {}).forEach(([n, x]) => { const v = T.veh[n] || (T.veh[n] = { kwh: 0, cost: 0, km: 0 }); v.kwh += x.kwh; v.cost += x.cost; v.km += x.km || 0; }); });
    T.kwh = T.pv + T.grid + T.aw; return T;
  }
  _evStAct(a, b) {
    if ((a.startsWith("wbvsel") || a.startsWith("wbvbulk") || a === "wbvcardveh" || a === "wbvclear") && this._bulkAct(a, b)) return;
    if (a.startsWith("wbvpdf")) return this._wbPdfAct(a, b);
    if (a.startsWith("wbvses")) return this._sesAct(a, b);
    if (a.startsWith("wbvasg")) return this._asgAct(a, b);
    const S = this._evSt(), k = b.dataset.k;
    if (a === "wbvper") S.per = k;
    else if (a === "wbvnav") { const d = Number(k), t = new Date(S.at); if (S.per === "d") t.setDate(t.getDate() + d); else if (S.per === "w") t.setDate(t.getDate() + 7 * d); else if (S.per === "m") t.setMonth(t.getMonth() + d, 1); else t.setFullYear(t.getFullYear() + d, 0, 1); S.at = t; }
    else if (a === "wbvgo") { S.at = new Date(Number(k)); S.per = b.dataset.p || "d"; }
    else if (a === "wbvestok") { const inp = this.shadowRoot.querySelector('[data-f="wbvest"]'), v = parseFloat(String(inp && inp.value || "").replace(",", ".")); if (!isFinite(v) || v < 0 || v > 100) { this._toast("Bitte einen Ladestand von 0 bis 100 % eingeben"); return; }
      this._hass.callWS({ type: "fenster_heizung/wb_est", vid: b.dataset.v, soc: v }).then((r) => { this._wbD = { snap: r, ts: Date.now() }; this._renderModal(); this._render(); this._toast("Ladestand übernommen"); }).catch(() => this._toast("Ladestand konnte nicht gespeichert werden")); return; }
    this._render();
  }
