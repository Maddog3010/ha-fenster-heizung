  /* Planung: Strompreis- und PV-Vorhersage, günstigste Ladefenster */
  _wbFcLoad(force) {
    if (!this._hass || this._wbFcBusy) return;
    if (!force && this._wbFcD && Date.now() - this._wbFcD.ts < 60000) return;
    this._wbFcBusy = true;
    if (!this._wbFcD && FH_CACHE.fc) this._wbFcD = { ...FH_CACHE.fc, ts: 0 };
    let fail = false;
    this._hass.callWS({ type: "fenster_heizung/wb_forecast" }).then((r) => { this._wbFcD = { data: r || {}, ts: Date.now() }; FH_CACHE.fc = this._wbFcD; this._wbFcFail = 0; })
      .catch(() => { fail = true; this._wbFcFail = (this._wbFcFail || 0) + 1; const had = this._wbFcD && this._wbFcD.data && !this._wbFcD.data.error;
        if (had) this._wbFcD = { ...this._wbFcD, ts: Date.now() - 57000 }; else if (this._wbFcFail >= 3) this._wbFcD = { data: { error: true }, ts: Date.now() - 50000 }; })
      .finally(() => { this._wbFcBusy = false; if (fail && this._wbFcFail < 3) setTimeout(() => this._wbFcLoad(true), 1500); if ((["plan", "laden"].includes(this._wbStT()) || this._tm2Shows("ev")) && this._wbVisible()) this._render(); });
  }
  /* Geplante Ladefenster und woher die Vorhersage kommt. Gerechnet wird im Backend, eingestellt im Blatt. */
  _wbFenster() {
    const F = this._wbFcD && this._wbFcD.data; if (!F || F.error || !(F.hours || []).length) return "";
    const H = F.hours, SL = (F.slot_min || 60) / 60, W = (F.plan && F.plan.ok && F.plan.wins) || [], FS = F.fs || {}, uhr = (t) => t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const z = W.map((w) => { const a = H[w.s] && new Date(H[w.s].t), e = H[w.e - 1] && new Date(new Date(H[w.e - 1].t).getTime() + SL * 36e5); if (!a || !e) return ""; const min = Math.round((e - a) / 6e4);
      return `<div class="wbse"><div><b>${uhr(a)} bis ${uhr(e)}</b><span class="mut sm">${a.toDateString() === new Date().toDateString() ? "heute" : "morgen"}, ${min < 120 ? `${min} Min.` : `${num(min / 60, min % 60 ? 1 : 0)} Std.`}</span></div><div class="wbsb"><i style="width:${w.share}%"></i></div><div class="wbsv"><b>${num(w.kwh, 1)} kWh</b><span class="mut sm">${num(w.share, 0)} % Sonne, ${num(w.cost, 2)} €</span></div></div>`; }).join("");
    return `<div class="card"><h2>${ic("clock", 18)}Geplante Ladefenster</h2>${z ? `<div class="wbses">${z}</div>` : `<div class="mut sm">Bis zur Abfahrt ist keine Ladung nötig oder geplant.</div>`}
      <div class="mut sm" style="margin:10px 0 0">Strompreis: ${esc(F.price_src || "noch keiner")}. Sonne: ${esc(F.pv_src || (FS.found ? "Prognose" : "noch keine Prognose"))}. Der Plan wird alle paar Minuten neu gerechnet.</div></div>`;
  }
