  /* ================= Automatische Sicherung auf einen Homeserver (WebDAV, SMB, Ordner) ================= */
  _ebkSave(redraw, danach = false) {
    const m = this._modal; if (!m || m.type !== "gen" || !m.ebk) return;
    clearTimeout(this._ebkT);
    const go = () => {
      const c = this._modal && this._modal.ebk; if (!c) return;
      const cfg = { ...c, pw: (this._modal.ebkPw || "") }; delete cfg.last; delete cfg.pw_set;
      this._hass.callWS({ type: "fenster_heizung/ebk_set", cfg }).then((r) => { if (this._modal && this._modal.type === "gen" && r && r.cfg) { this._modal.ebk = { ...r.cfg, last: this._modal.ebk.last || r.cfg.last }; this._modal.ebkPw = ""; this._stEbk = { cfg: this._modal.ebk }; const ae = this.shadowRoot.activeElement; if (redraw || (danach && !(ae && ae.dataset && ae.dataset.f === "ebk"))) this._renderModal(); } })
        .catch(() => this._toast("Die Einstellung konnte nicht gespeichert werden"));
    };
    if (redraw) { this._renderModal(); go(); } else this._ebkT = setTimeout(go, 400);
  }
  _ebkChange(t) {
    const m = this._modal, c = m && m.ebk, k = t.dataset.k; if (!c || !k) return true;
    if (k === "pw") { m.ebkPw = t.value; if (t.value) c.pw_set = true; } else c[k] = t.value;
    this._ebkSave(false, true); return true;
  }
  _ebkAct(a, b) {
    const m = this._modal, c = m && m.ebk; if (!c) return;
    const k = b.dataset.k;
    if (a === "ebktog") { if (k.startsWith("inc.")) c.inc = { ...c.inc, [k.slice(4)]: !c.inc[k.slice(4)] }; else c[k] = !(c[k] !== false && c[k]); this._ebkSave(true); }
    else if (a === "ebkset") { c[k] = k === "keep" ? +b.dataset.v : b.dataset.v; m.ebkMsg = null; this._ebkSave(true); }
    else if (a === "ebktest" || a === "ebkrun") {
      if (m.ebkBusy) return;
      const run = a === "ebkrun"; m.ebkBusy = true; m.ebkMsg = null; this._renderModal();
      const cfg = { ...c, pw: m.ebkPw || "" }; delete cfg.last; delete cfg.pw_set;
      const done = (msg, last) => { if (this._modal !== m) return; m.ebkBusy = false; m.ebkMsg = msg; if (last) c.last = last; this._stEbk = { cfg: c }; this._renderModal(); };
      const pre = run ? this._hass.callWS({ type: "fenster_heizung/ebk_set", cfg }).then((r) => { m.ebkPw = ""; if (r && r.cfg) Object.assign(c, r.cfg, { last: c.last }); }) : Promise.resolve();
      pre.then(() => this._hass.callWS(run ? { type: "fenster_heizung/ebk_run" } : { type: "fenster_heizung/ebk_test", cfg }))
        .then((r) => { if (run) done({ ok: !!(r.res && r.res.ok), msg: (r.res && r.res.msg) || "" }, r.res); else done({ ok: !!r.ok, msg: r.msg || "" }); })
        .catch(() => done({ ok: false, msg: "Keine Antwort von Home Assistant" }));
    }
  }
