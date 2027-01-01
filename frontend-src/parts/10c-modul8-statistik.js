  /* Ladestatistik: Balkendiagramm pro Tag, Anteil Sonne/Netz, Kosten */
  _wbStT() { if (this._wbTab === undefined && FH_CACHE.tab) this._wbTab = FH_CACHE.tab; /* Register bleibt nach dem Neuaufbau der Seite erhalten */
    return this._wbTab === "stat" ? "stat" : this._wbTab === "plan" ? "plan" : "laden"; }
  _wbStatLoad(force) {
    if (!this._hass || this._wbStBusy) return;
    if (!force && this._wbStD && Date.now() - this._wbStD.ts < 30000) return;
    this._wbStBusy = true;
    if (!this._wbStD && FH_CACHE.st) this._wbStD = { ...FH_CACHE.st, ts: 0 };
    let fail = false;
    this._hass.callWS({ type: "fenster_heizung/wb_stats" }).then((r) => { this._wbStD = { data: r || {}, ts: Date.now() }; FH_CACHE.st = this._wbStD; this._wbStFail = 0; })
      .catch(() => { fail = true; this._wbStFail = (this._wbStFail || 0) + 1; const had = this._wbStD && this._wbStD.data && !this._wbStD.data.error;
        if (had) this._wbStD = { ...this._wbStD, ts: Date.now() - 27000 }; /* letzten Stand behalten, in 3 s neu versuchen */
        else if (this._wbStFail >= 3) this._wbStD = { data: { error: true }, ts: Date.now() - 20000 }; })
      .finally(() => { this._wbStBusy = false; if (fail && this._wbStFail < 3) setTimeout(() => this._wbStatLoad(true), 1500); if ((["stat", "laden"].includes(this._wbStT()) || this._tm2Shows("ev")) && this._wbVisible()) this._render(); });
  }
  _wbStS() { const n = new Date(); return this._wbStV || (this._wbStV = { per: "m", y: n.getFullYear(), m: n.getMonth(), what: "e", by: "src" }); }
  _wbStAct(a, b) {
    const S = this._wbStS(), k = b.dataset.k;
    if (a === "wbblatt") { this._eaAuf(); return; }   /* next2: Einstellungen im Blatt */
    if (a === "wbtab") { this._wbTab = k; FH_CACHE.tab = k; this._edit = false; }
    else if (a === "wbgo") { this._eaAuf(k === "veh" ? "" : k === "wb" ? "box" : k === "grd" ? "schutz" : k); return; }
    else if (a === "wbsper") S.per = k;
    else if (a === "wbswhat") S.what = k;
    else if (a === "wbsby") S.by = k;
    else if (a === "wbnav") { const d = Number(k); if (S.per === "m") { let m = S.m + d, y = S.y; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } S.m = m; S.y = y; } else S.y += d; }
    this._render();
  }
