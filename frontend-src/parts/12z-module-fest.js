  /* ================= Module 17, 18, 20, 21 (next2 N9c, vorher Addons) =================
     Sie sind fest eingebaut und werden wie jedes Modul ein- und ausgeschaltet. Ihre Seite liegt in frontend-src/module/<id>.js; build.py legt sie als
     eigene Datei unter frontend/lazy/ ab, geladen wird sie erst, wenn das Modul an ist. Die Seite ist ein ES-Modul:
       export default (api) => ({ page(p, m), tile(p, s), act(p, a, el), change(p, el), modal(p, type), mixin, icons, art, css })
     Der Python-Teil steht in module/<id>/, gestartet von module_fest.py. Aktionen heißen data-act="fmxa" data-fm="<id>" data-a="<aktion>". */
  _fmStand() { return (this._fmD && this._fmD.d) || []; }
  _fmVon(id) { return this._fmStand().find((a) => a.id === id) || null; }
  _fmAn(id) { const a = this._fmVon(id); return !!a && a.status === "on"; }
  /* Methoden von Müllabfuhr und Licht (_mu…, _li…) bringt deren Datei als Mixin mit. */
  _muOn() { return this._fmAn("muell") && typeof this._mu === "function"; }
  _liOn() { return this._fmAn("licht") && typeof this._liPage === "function"; }
  _fmLade(force, neu) {
    if (!this._hass || this._fmBusy) return;
    if (!force && this._fmD && Date.now() - this._fmD.ts < 30000) return;
    this._fmBusy = true;
    this._hass.callWS({ type: "fenster_heizung/module_stand", ...(neu ? { neu: true } : {}) }).then((r) => { this._fmD = { d: (r && r.module) || [], ts: Date.now() }; this._fmHole(); })
      .catch(() => { this._fmD = { d: this._fmStand(), ts: Date.now() }; })
      .finally(() => { this._fmBusy = false; this._render(); if (this._modal && String(this._modal.type).startsWith("fmx")) this._renderModal(); });
  }
  _fmApi() {
    return { v: 1, ic, esc, num, ico, ICONS, MOD_ART, STG, MV,
      call: (id, cmd, data) => this._hass.callWS({ type: "fenster_heizung/modul_call", modul: id, cmd, data: data || {} }) };
  }
  _fmHole() {
    this._fmDefs = this._fmDefs || {}; this._fmJs = this._fmJs || {};
    this._fmStand().filter((a) => a.status === "on").forEach((a) => {
      const js = a.js || SW_LAZY_BASE + SW_LAZY["modul-" + a.id];
      if (this._fmJs[a.id] === js) return;
      this._fmJs[a.id] = js;
      import(js).then((mod) => {
        const def = (mod.default || mod)(this._fmApi()) || {};
        if (typeof def.mixin === "function") {
          const P = Object.getPrototypeOf(this);
          Object.getOwnPropertyNames(def.mixin.prototype).filter((n) => n !== "constructor").forEach((n) => { P[n] = def.mixin.prototype[n]; });
        }
        Object.assign(ICONS, def.icons || {}); if (def.art) MOD_ART[a.id] = def.art;
        this._fmDefs[a.id] = def;
        try { if (!this._fmDeep && new URLSearchParams(location.search).get("modul") === a.mid) { this._fmDeep = 1; this._mdActiveSet(a.mid); } } catch (_) { /* Direktlink aus einer Mitteilung: diese Module laden nach dem Kern */ }
        this._render(); if (this._modal) this._renderModal();
      }).catch((e) => { this._fmDefs[a.id] = { err: String(e && e.message || e) }; delete this._fmJs[a.id]; this._render(); });
    });
  }
  _fmDef(id) { return (this._fmDefs || {})[id]; }
  _fmSeite(m) {
    const d = this._fmDef(m.fest), a = this._fmVon(m.fest), karte = (i, t, s) => `<div class="card empty">${ic(i, 36)}<div style="margin:10px 0 4px;font-weight:700">${t}</div>${s}</div>`;
    if (a && a.status === "error") return karte("alert", `${esc(m.name)} läuft nicht`, `<span class="sm">${esc(a.err || "")}</span>${this._admin() ? `<br><button class="btn2" style="margin-top:12px" data-act="fmxneu" data-k="${esc(m.fest)}">Erneut starten</button>` : ""}`);
    if (!d) return karte("puzzle", esc(m.name), "Die Seite wird geladen …");
    if (d.err) return karte("alert", esc(m.name), `Die Seite ließ sich nicht laden.<br><span class="sm">${esc(d.err)}</span>`);
    const css = d.css ? `<style>${d.css}</style>` : "";
    try { if (typeof d.schablone === "function" && this._n2FmAn && this._n2FmAn(m.id)) { const o = d.schablone(this, m); if (o) return css + this._n2FmHuelle(m, o); } return css + d.page(this, m); } catch (e) { return karte("alert", "Fehler in dieser Seite", `<span class="sm">${esc(e.message)}</span>`); }
  }
  _fmKachel(m) { const a = this._fmVon(m.fest), s = (a && a.summary && a.summary.tile) || {}; return { sub: esc(s.sub || ""), c: s.c || "" }; }
  _fmHinweise() { return this._fmStand().filter((a) => a.status === "on").flatMap((a) => ((a.summary || {}).hints || []).map((h) => ({ i: ICONS[h.i] ? h.i : "info", t: esc(h.t), s: esc(h.s || ""), r: h.c === "bad" ? "jetzt" : "", c: h.c || "", mod: a.mid }))); }
  _fmModal() { const m = this._modal, d = this._fmDef(m.id); return d && d.modal ? (d.css ? `<style>${d.css}</style>` : "") + d.modal(this, m) : ""; }
  _fmxAct(a, b) {
    const k = b.dataset.k;
    if (a === "fmxneu") { delete (this._fmJs || {})[k]; this._fmLade(true, true); this._toast("Das Modul wird neu gestartet"); }
    else if (a === "fmxset") {
      const d = this._fmDef(k); if (!d || !d.act) { this._toast(this._fmAn(k) ? "Die Seite des Moduls wird noch geladen" : "Schalte das Modul zuerst ein"); return; }
      const t = b.dataset.t || ""; d.act(this, "settings", b); if (this._modal && this._modal.type === "fmx") { if (t) this._modal.tab = t; this._renderModal(); }
    }
    else if (a === "fmxa") { const d = this._fmDef(b.dataset.fm); if (d && d.act) d.act(this, b.dataset.a, b); }
  }
  /* Suche in den Einstellungen: jedes dieser Module bringt seine Einträge mit (def.search) */
  _fmSuche(C) {
    const extra = this._fmStand().filter((a) => a.status === "on").flatMap((a) => { const d = this._fmDef(a.id) || {}, m = MODS.find((x) => x.fest === a.id);
      return (Array.isArray(d.search) && m ? d.search : []).map((x) => ({ id: `modul.${a.id}.${x.id}`, t: x.t, p: x.p || `Module › Modul ${m.n}`, k: `modul ${m.n} ${m.name} ${x.k || ""}`.toLowerCase(), go: ["fmxset", a.id], tab: x.tab || "", h: x.h || "", v: x.v ? () => { try { return x.v(this); } catch (_) { return ""; } } : undefined })); });
    return extra.length ? C.concat(extra) : C;
  }
  /* Tippen in einem Feld dieser Module, ohne neu zu zeichnen: input(p, el) liefert true, wenn das Modul es behandelt hat */
  _fmxInput(t) { const d = this._fmDef(t.dataset.fm); return !!(d && d.input && d.input(this, t)); }
  _fmxChange(t) { const d = this._fmDef(t.dataset.fm); if (d && d.change) { d.change(this, t); return true; } return false; }
