  /* ================= Startseite: Bewegung der Zahlen, Kacheln am Tablet, Schnellaktionen =================
     Kacheln wählen und sortieren gilt für die Modulkacheln am Wandtablet (Tablet-Modus › „Start“ zeigt Module).
     Schnellaktionen: feste Aktionen wie bei Tags & Karten; die Liste wählt der Admin (Backend prüft sie) und sie ersetzt die Vorauswahl auf „Heute“.
     Aktionen, die das ganze Haus oder die Sicherheit betreffen, werden immer bestätigt. layout.start: tiles = { order, hidden }, qa. */
  /* Bewegung: eine Einstellung für alles (Farben & Bewegung, layout.rk) */
  _hzAnim() { return this._rkCfg().anim; }
  _hzWrap(html) { return `<div class="hzpg" data-hzan="${this._hzAnim()}">${html}</div>`; }
  /* Nach dem Zeichnen: geänderte Zahlen weich nachzählen, geänderte Ringe neu füllen. Beim ersten Öffnen einmal alles. */
  _hzAnimRun() {
    const sr = this.shadowRoot, pg = sr && sr.querySelector(".hzpg"); if (!pg) { this._hzAV = null; return; }
    const an = pg.dataset.hzan, red = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, first = !this._hzAV, M = this._hzAV || (this._hzAV = {});
    pg.querySelectorAll("[data-hzn]").forEach((el) => {
      const k = el.dataset.hzn, txt = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.nodeValue : "", v = parseFloat(String(txt).replace(/\./g, "").replace(",", ".")), old = M[k];
      M[k] = v; if (an === "aus" || red || !isFinite(v) || first || old == null || old === v || !isFinite(old)) return;
      const dec = (String(txt).split(",")[1] || "").length, t0 = performance.now(), node = el.firstChild;
      const step = (t) => { const f = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - f, 3); node.nodeValue = num(old + (v - old) * e, dec); if (f < 1 && node.isConnected) requestAnimationFrame(step); else node.nodeValue = txt; };
      requestAnimationFrame(step);
    });
    pg.querySelectorAll("[data-hzr]").forEach((el) => {
      const k = "r:" + el.dataset.hzr, v = el.getAttribute("stroke-dasharray"), old = M[k]; M[k] = v;
      if (an === "aus" || red || (!first && old === v)) return;
      el.classList.remove("hzfill"); void el.getBoundingClientRect(); el.classList.add("hzfill");
    });
  }
  /* ---------- E2 · Kacheln wählen ---------- */
  _hzTiles() { const t = (this._cfg.layout.start || {}).tiles || {}; return { order: Array.isArray(t.order) ? t.order : [], hidden: Array.isArray(t.hidden) ? t.hidden : [] }; }
  _hzMods(all) {
    const T = this._hzTiles(), L = this._mdList().filter((m) => m.id !== "st"), o = T.order;
    const s = L.slice().sort((a, b) => { const i = o.indexOf(a.id), j = o.indexOf(b.id); return (i < 0 ? 999 + L.indexOf(a) : i) - (j < 0 ? 999 + L.indexOf(b) : j); });
    return all ? s : [...(this._mxTileOn() ? [{ id: "mx", n: 0, short: "Max-Cockpit", name: "Max-Cockpit", icon: "crown", mx: true }] : []), ...s.filter((m) => !T.hidden.includes(m.id))];
  }
  /* ---------- E3 · Schnellaktionen ---------- */
  _hzQaOn() { return ((this._cfg.layout.start || {}).qa !== false); }
  _hzQa() { this._tgxLoad(); const D = this._tgxD; return D && D.cfg && Array.isArray(D.cfg.quick) ? D.cfg.quick : []; }
  _hzQaName(q) { return q.name || (this._tgxD ? this._tgxDesc(q.act) : q.act.k); }
  _hzQaGroup(q) { const D = this._tgxD, a = D && D.actions.find((x) => x.k === q.act.k); return a ? a.g : ""; }
  _hzQaRow(tm) {
    const Q = this._hzQaOn() ? this._hzQa() : []; if (!Q.length) return "";
    return `<div class="hzqa${tm ? " tm" : ""}" role="toolbar" aria-label="Schnellaktionen">${Q.map((q, i) => `<button class="hzqb" data-act="hzqa" data-k="${i}">${ic(this._tgxIcon(q.act), tm ? 22 : 16)}<span>${esc(this._hzQaName(q))}</span></button>`).join("")}</div>`;
  }
  _hzQaRun(i) {
    const Q = this._hzQa(), q = Q[i]; if (!q) return;
    const need = (this._tgxD.confirm || []).includes(q.act.k);
    if (need) { this._modal = { type: "hzqaok", i }; this._renderModal(); return; }
    this._hzQaDo(i);
  }
  _hzQaDo(i) {
    this._hass.callWS({ type: "fenster_heizung/tg_quick", idx: Number(i) }).then((r) => { this._tgxD = r; this._tgxTs = Date.now(); const x = r.quick_res || {}; this._toast(x.msg || (x.ok ? "Ausgeführt" : "Das hat nicht geklappt")); this._render(); })
      .catch(() => this._toast("Das hat nicht geklappt"));
  }
  /* Auswahl für die Schnellaktionen: feste Aktionen ohne Zusatz, Urlaub 7 Tage, Melder alle, je Tonne und je Entfeuchter */
  _hzQaOptions() {
    const D = this._tgxD; if (!D) return [];
    const out = [];
    D.actions.forEach((a) => {
      if (this._tgxNeed(a.k)) return;
      if (/^li_(night|arrive|cozy)$/.test(a.k) && !this._hzQa().some((q) => q.act.k === a.k)) return;   /* stehen als eigene Szenen da */
      if (!a.arg) out.push({ act: { k: a.k, arg: null }, g: a.g, gn: a.gn });
      else if (a.arg === "days") out.push({ act: { k: a.k, arg: 7 }, g: a.g, gn: a.gn });
      else if (a.arg === "det") out.push({ act: { k: a.k, arg: "" }, g: a.g, gn: a.gn });
      else if (a.arg === "bin") Object.keys(D.bins || {}).forEach((b) => out.push({ act: { k: a.k, arg: b }, g: a.g, gn: a.gn }));
      else if (a.arg === "liscene") (D.liszenen || []).forEach((z) => out.push({ act: { k: a.k, arg: z.id }, g: a.g, gn: a.gn }));
      else if (a.arg === "lfdev") this._lfDevs().forEach((d) => out.push({ act: { k: a.k, arg: d.id }, g: a.g, gn: a.gn }));
    });
    return out;
  }
  _hzQaKey(act) { return `${act.k}|${act.arg == null ? "" : act.arg}`; }
  _hzQaModal() {
    const m = this._modal, adm = this._admin();
    if (m.type === "hzqaok") {
      const q = this._hzQa()[m.i]; if (!q) return "";
      return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sh"><div><b>${esc(this._hzQaName(q))}?</b><span>Schnellaktion · wirkt sofort</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
        <div class="gst on">${ic("alert", 15)}<span>Das schaltet echte Geräte oder ändert die Regelung im ganzen Haus.</span></div>
        <div class="gbtns" style="margin-top:12px"><button class="btn2" data-act="close">Abbrechen</button><button class="btn2 pri" data-act="hzqago" data-k="${m.i}">${ic("check", 16)} Ausführen</button></div></div>`;
    }
    /* hzqaset: Auswahl (Admin) */
    const D = this._tgxD; if (!D) { this._tgxLoad(); return `<div class="ov" data-act="close"></div><div class="sheet"><div class="mut sm">Lade Aktionen …</div></div>`; }
    const sel = this._hzQa(), keys = sel.map((q) => this._hzQaKey(q.act)), opts = this._hzQaOptions(), groups = [...new Set(opts.map((o) => o.gn))];
    const row = (o) => { const on = keys.includes(this._hzQaKey(o.act)); return `<div class="hzo ${on ? "on" : ""}"><button class="hzck ${on ? "on" : ""}" data-act="hzqat" data-k="${esc(JSON.stringify(o.act))}" aria-pressed="${on}" ${adm ? "" : "disabled"}>${on ? ic("check", 14) : ""}</button><span class="hzoi">${ic(this._tgxIcon(o.act), 18)}</span><span class="hzot"><b>${esc(this._tgxDesc(o.act))}</b>${(D.confirm || []).includes(o.act.k) ? "<small>wird immer bestätigt</small>" : ""}</span></div>`; };
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true"><div class="sh"><div><b>Schnellaktionen wählen</b><span>Bis zu 8 · gilt für alle Nutzer</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="mut sm" style="margin:0 0 8px">Dieselben festen Aktionen wie bei Tags & Karten. ${sel.length} gewählt. Ohne eigene Auswahl zeigt „Heute“ die Vorauswahl. Diese Liste können auch Nutzer ohne Admin-Rechte auslösen.</div>
      ${groups.map((g) => `<div class="lsec">${esc(g)}</div>${opts.filter((o) => o.gn === g).map(row).join("")}`).join("")}
      <div class="gbtns" style="margin-top:10px"><button class="btn2 pri" data-act="hzback">${ic("check", 16)} Fertig</button></div></div>`;
  }
  _hzQaToggle(actJson) {
    let act; try { act = JSON.parse(actJson); } catch (_) { return; }
    const cur = this._hzQa().map((q) => ({ name: q.name || "", act: q.act })), k = this._hzQaKey(act), i = cur.findIndex((q) => this._hzQaKey(q.act) === k);
    if (i >= 0) cur.splice(i, 1); else if (cur.length >= 8) { this._toast("Mehr als 8 Schnellaktionen sind nicht möglich"); return; } else cur.push({ name: "", act });
    this._hass.callWS({ type: "fenster_heizung/tg_quick_set", quick: cur }).then((r) => { this._tgxD = r; this._tgxTs = Date.now(); if ((this._cfg.layout.start || {}).qa === false) this._hzSave({ qa: true }); this._renderModal(); this._render(); }).catch(() => this._toast("Das hat nicht geklappt"));
  }
  /* ---------- Einstellungen ---------- */
  _hzTilesModal() {
    const adm = this._admin(), T = this._hzTiles(), all = this._hzMods(true), vis = all.filter((m) => !T.hidden.includes(m.id));
    const row = (m) => { const on = !T.hidden.includes(m.id), i = vis.indexOf(m); return `<div class="hzo ${on ? "on" : ""}"><button class="hzck ${on ? "on" : ""}" data-act="hztt" data-k="${m.id}" aria-pressed="${on}" aria-label="${esc(m.short)}" ${adm ? "" : "disabled"}>${on ? ic("check", 14) : ""}</button><span class="hzoi">${this._hzHdFor(m) ? this._gx(this._hzHdFor(m), 24) : ic(m.icon, 18)}</span><span class="hzot"><b>${esc(m.short)}</b><small>${m.n ? `Modul ${m.n}` : ""}</small></span>${on && adm ? `<button class="ibtn" data-act="hztm" data-d="up" data-k="${m.id}" aria-label="Nach vorn" ${i === 0 ? "disabled" : ""}>${ic("up", 16)}</button><button class="ibtn dn" data-act="hztm" data-d="down" data-k="${m.id}" aria-label="Nach hinten" ${i === vis.length - 1 ? "disabled" : ""}>${ic("up", 16)}</button>` : ""}</div>`; };
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true"><div class="sh"><div><b>Kacheln wählen</b><span>Wand-Tablets mit Modulkacheln · gilt für alle</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="mut sm" style="margin:0 0 8px">Haken blendet die Kachel ein oder aus, die Pfeile ändern die Reihenfolge. Das Modul selbst bleibt eingeschaltet.</div>
      ${vis.map(row).join("")}${all.filter((m) => T.hidden.includes(m.id)).map(row).join("")}
      <div class="gbtns" style="margin-top:10px"><button class="btn2" data-act="hztreset">Reihenfolge zurücksetzen</button><button class="btn2 pri" data-act="hzback">${ic("check", 16)} Fertig</button></div></div>`;
  }
  _hzAct4(a, b) {
    const k = b.dataset.k;
    if (a === "hztiles") { this._modal = { type: "hztiles", back: this._modal }; this._renderModal(); return true; }
    if (a === "hztt") { const T = this._hzTiles(), h = T.hidden.includes(k) ? T.hidden.filter((x) => x !== k) : [...T.hidden, k]; this._hzSave({ tiles: { ...T, hidden: h } }); return true; }
    if (a === "hztm") { const T = this._hzTiles(), ids = this._hzMods(true).map((m) => m.id).filter((x) => !T.hidden.includes(x)), i = ids.indexOf(k), j = i + (b.dataset.d === "up" ? -1 : 1); if (i < 0 || j < 0 || j >= ids.length) return true; [ids[i], ids[j]] = [ids[j], ids[i]]; this._hzSave({ tiles: { ...T, order: [...ids, ...T.hidden] } }); return true; }
    if (a === "hztreset") { this._hzSave({ tiles: { order: [], hidden: this._hzTiles().hidden } }); return true; }
    if (a === "hzqaset") { this._tgxLoad(true); this._modal = { type: "hzqaset", back: this._modal }; this._renderModal(); return true; }
    if (a === "hzqat") { this._hzQaToggle(k); return true; }
    if (a === "hzqa") { this._hzQaRun(Number(k)); return true; }
    if (a === "hzqago") { this._modal = null; this._renderModal(); this._hzQaDo(Number(k)); return true; }
    return false;
  }
