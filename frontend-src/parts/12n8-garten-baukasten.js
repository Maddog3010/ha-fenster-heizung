  /* ================= Modul 10 · Baukasten (Build 16): Elemente und Zonen im neuen Garten bearbeiten ================= */
  _gaKE() { return this._g2E || null; }
  _gaKPush() { const E = this._g2E; if (!E) return; E.undo.push(JSON.stringify(E.d)); if (E.undo.length > 30) E.undo.shift(); E.dirty = true; E.err = ""; }
  _gaKR(v) { return Math.round(v * 10) / 10; }
  _gaKSponsor() { try { return !!this._spnS().active; } catch (_) { return false; } }
  _gaKStart(raw) {
    this._g2E = { d: JSON.parse(JSON.stringify(raw.garten)), tool: "", sel: "", grp: "pflanzen", grob: false, undo: [], dirty: false, err: "", ask: false, busy: false, multi: [], mm: false };
    this._g2Sel = ""; this._render();
  }
  _gaKId(list, pre) {
    const have = new Set(list.map((x) => x.id));
    for (let i = 0; i < 50; i++) { const id = pre + "_" + Math.random().toString(36).slice(2, 8); if (!have.has(id)) return id; }
    return pre + "_" + Date.now().toString(36);
  }
  _gaKPoint(b) {
    const p = this._lpt, svg = this.shadowRoot.querySelector(".gakmap"), E = this._g2E;
    if (!svg || !E) return null;
    const G = E.d.garten, r = svg.getBoundingClientRect(), V = E.view || [0, 0, G.breite * 10, G.tiefe * 10], vw = V[2], vh = V[3], sc = Math.min(r.width / vw, r.height / vh);
    if (!p || Date.now() - p.t > 1500 || !sc) return { x: G.breite / 2, y: G.tiefe / 2 };
    const ox = (r.width - vw * sc) / 2, oy = (r.height - vh * sc) / 2;
    return { x: ((p.x - r.left - ox) / sc + V[0]) / 10, y: ((p.y - r.top - oy) / sc + V[1]) / 10 };
  }
  _gaKPlace(typ, pt) {
    const E = this._g2E, k = ((this._g2 || {}).katalog || []).find((x) => x.typ === typ);
    if (!E || !k) return;
    if (E.d.elemente.length >= GA2_MAX_EL) { this._toast("Mehr als " + GA2_MAX_EL + " Elemente gehen nicht"); return; }
    if (!k.basis && !this._gaKSponsor()) { this._toast("Dieses Element ist für Sponsoren"); return; }
    const G = E.d.garten, b = Math.min(k.b, G.breite), t = Math.min(k.t, G.tiefe);
    const x = this._gaKR(Math.max(0, Math.min(G.breite - b, pt.x - b / 2))), y = this._gaKR(Math.max(0, Math.min(G.tiefe - t, pt.y - t / 2)));
    this._gaKPush();
    const e = { id: this._gaKId(E.d.elemente, "e"), typ, x, y, b, t, drehung: 0, zone: "", name: "", pflanzen: [] };
    E.d.elemente.push(e); E.sel = e.id; E.tool = ""; this._render();
  }
  _gaKTap(b, onEl) {
    const E = this._g2E; if (!E) return;
    if (E.lt) { this._gaKLAdd(b); return; }
    if (E.tool) { const pt = this._gaKPoint(b); if (pt) this._gaKPlace(E.tool, pt); return; }
    if (onEl) {
      const id = b.dataset.id || "";
      if (E.mm || (this._gaKmod && Date.now() - this._gaKmod < 5000)) { E.mm = true; if (E.sel) { E.multi = Array.from(new Set((E.multi || []).concat([E.sel]))); E.sel = ""; } E.multi = (E.multi || []).includes(id) ? E.multi.filter((x) => x !== id) : (E.multi || []).concat([id]); E.lsel = ""; this._render(); return; }
      E.sel = E.sel === id ? "" : id; E.lsel = ""; this._render();
    }
    else if (E.mm && (E.multi || []).length) { E.multi = []; this._render(); }
    else if (E.sel) { E.sel = ""; this._render(); }
  }
  _gaKSel() { const E = this._g2E; return E ? E.d.elemente.find((e) => e.id === E.sel) || null : null; }
  _gaKMove(dx, dy) {
    const E = this._g2E, l = this._gaKLSel();
    if ((E.multi || []).length) { this._gaKMMove(dx, dy); return; }
    if (l && !this._gaKSel() && E.pi >= 0 && l.punkte[E.pi]) {
      const s = E.grob ? 1 : 0.1, G = E.d.garten, q = l.punkte[E.pi];
      const x = this._gaKR(Math.max(0, Math.min(G.breite, q[0] + dx * s))), y = this._gaKR(Math.max(0, Math.min(G.tiefe, q[1] + dy * s)));
      if (x === q[0] && y === q[1]) return;
      this._gaKPush(); q[0] = x; q[1] = y; this._gaKLEnds(l); this._render(); return;
    }
    const e = this._gaKSel(); if (!e) return;
    const s = E.grob ? 1 : 0.1, G = E.d.garten;
    const x = this._gaKR(Math.max(0, Math.min(G.breite - e.b, e.x + dx * s))), y = this._gaKR(Math.max(0, Math.min(G.tiefe - e.t, e.y + dy * s)));
    if (x === e.x && y === e.y) return;
    this._gaKPush(); this._gaKFollow([e.id], this._gaKR(x - e.x), this._gaKR(y - e.y)); e.x = x; e.y = y; this._render();
  }
  _gaKSize(db, dt) {
    const E = this._g2E, e = this._gaKSel(); if (!e) return;
    const s = E.grob ? 1 : 0.1, G = E.d.garten;
    const b = this._gaKR(Math.max(0.1, Math.min(G.breite - e.x, e.b + db * s))), t = this._gaKR(Math.max(0.1, Math.min(G.tiefe - e.y, e.t + dt * s)));
    if (b === e.b && t === e.t) return;
    this._gaKPush(); e.b = b; e.t = t; this._render();
  }
  _gaKDel() {
    const E = this._g2E, e = this._gaKSel(); if (!E || !e) return;
    this._gaKPush();
    E.d.elemente = E.d.elemente.filter((x) => x.id !== e.id);
    E.d.leitungen.forEach((l) => { if (l.von === e.id) l.von = ""; if (l.nach === e.id) l.nach = ""; });
    E.sel = ""; this._render();
  }
  _gaKZoneAdd() {
    const E = this._g2E; if (!E) return;
    if (E.d.zonen.length >= GA2_MAX_ZO) { this._toast("Mehr als " + GA2_MAX_ZO + " Zonen gehen nicht"); return; }
    this._gaKPush();
    E.d.zonen.push({ id: this._gaKId(E.d.zonen, "z"), name: "Zone " + (E.d.zonen.length + 1), ventil: "" }); this._render();
  }
  _gaKZoneDel(id) {
    const E = this._g2E; if (!E) return;
    this._gaKPush();
    E.d.zonen = E.d.zonen.filter((z) => z.id !== id);
    E.d.zonen.forEach((z) => { if (z.teil_von === id) delete z.teil_von; });
    E.d.elemente.forEach((e) => { if (e.zone === id) e.zone = ""; });
    E.d.leitungen.forEach((l) => { if (l.zone === id) l.zone = ""; });
    this._render();
  }
  _gaKSave() {
    const E = this._g2E; if (!E || E.busy) return;
    if (!this._admin()) { this._toast("Nur für Admins"); return; }
    E.busy = true; E.err = ""; this._render();
    this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: E.d })
      .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten }; this._g2E = null; this._gaSl = null; this._gaHy = null; this._gaPp = null; this._toast("Garten gespeichert"); })
      .catch((e) => { E.err = (e && e.message) || "Speichern fehlgeschlagen"; E.busy = false; })
      .finally(() => this._render());
  }
  _gaKChange(f, t) {
    const E = this._g2E; if (!E) return false;
    if (f.startsWith("gaxkp")) return this._gaKPChange(f, t);
    if (f === "gaxklp") return this._gaKLChange(t);
    if (f === "gaxkmuzone") return this._gaKMChange(t);
    if (f === "gaxkname") { const e = this._gaKSel(); if (e) { e.name = t.value.slice(0, 40); E.dirty = true; } return true; }
    if (f === "gaxkzone") { const e = this._gaKSel(); if (e) { this._gaKPush(); e.zone = t.value; this._render(); } return true; }
    if (f === "gaxkzname") { const z = E.d.zonen.find((x) => x.id === t.dataset.z); if (z) { z.name = t.value.slice(0, 40); E.dirty = true; } return true; }
    if (f === "gaxkzteil") { const z = E.d.zonen.find((x) => x.id === t.dataset.z); if (z) { this._gaKPush(); if (t.value) z.teil_von = t.value; else delete z.teil_von; this._render(); } return true; }
    if (f === "gaxkzvent") { const z = E.d.zonen.find((x) => x.id === t.dataset.z); if (z) { this._gaKPush(); z.ventil = t.value; this._render(); } return true; }
    return false;
  }
  _gaKEdit(raw) {
    const E = this._g2E, d = E.d, kat = {}, sai = this._gaKSaison(d), sp = this._gaKSponsor();
    const G = d.garten, zm = E.zoom || 1, vw = G.breite * 10 / zm, vh = G.tiefe * 10 / zm;
    if (E.cx == null) { E.cx = G.breite / 2; E.cy = G.tiefe / 2; }
    E.cx = Math.max(vw / 20, Math.min(G.breite - vw / 20, E.cx)); E.cy = Math.max(vh / 20, Math.min(G.tiefe - vh / 20, E.cy));
    E.view = [E.cx * 10 - vw / 2, E.cy * 10 - vh / 2, vw, vh];
    const lsel = this._gaKLSel(), vbar = `<div class="gakbar" role="group" aria-label="Ansicht"><button data-act="gaxkvzoom" data-d="-1"${zm <= 1 ? " disabled" : ""} aria-label="Verkleinern">−</button><span class="gachip" style="--c:#38bdf8"><i></i>Zoom <b>×${zm}</b></span><button data-act="gaxkvzoom" data-d="1"${zm >= 8 ? " disabled" : ""} aria-label="Vergrößern">+</button><button data-act="gaxkvpan" data-x="-1" data-y="0" aria-label="nach links"${zm <= 1 ? " disabled" : ""}>◀</button><button data-act="gaxkvpan" data-x="0" data-y="-1" aria-label="nach oben"${zm <= 1 ? " disabled" : ""}>▲</button><button data-act="gaxkvpan" data-x="0" data-y="1" aria-label="nach unten"${zm <= 1 ? " disabled" : ""}>▼</button><button data-act="gaxkvpan" data-x="1" data-y="0" aria-label="nach rechts"${zm <= 1 ? " disabled" : ""}>▶</button><button data-act="gaxkvbig" aria-pressed="${!!E.big}">${E.big ? "Kleiner" : "Großansicht"}</button></div>`;
    (raw.katalog || []).forEach((k) => { kat[k.typ] = k; });
    const GR = raw.gruppen || {}, e = this._gaKSel(), stp = E.grob ? "1 m" : "10 cm";
    const tb = `<div class="gakbar"><button data-act="gaxkundo"${E.undo.length ? "" : " disabled"}>Zurück</button><button class="${E.mm ? "on" : ""}" data-act="gaxkmumode" aria-pressed="${!!E.mm}">Mehrfach</button><button class="${E.grob ? "on" : ""}" data-act="gaxkgrob" aria-pressed="${E.grob}">Schritt ${stp}</button><button class="on" data-act="gaxksave"${E.busy || !E.dirty ? " disabled" : ""}>${E.busy ? "Speichert …" : "Speichern"}</button><button data-act="${E.ask ? "gaxkcancelok" : "gaxkcancel"}">${E.ask ? "Wirklich verwerfen?" : "Abbrechen"}</button></div>`;
    const grp = `<div class="gakbar" role="tablist">${Object.keys(GR).map((k) => `<button class="${E.grp === k ? "on" : ""}" role="tab" data-act="gaxkgrp" data-k="${esc(k)}">${esc(GR[k])}</button>`).join("")}</div>`;
    const pal = `<div class="gakpal">${(raw.katalog || []).filter((k) => k.gruppe === E.grp).map((k) => { const lock = !k.basis && !sp; return `<button class="${E.tool === k.typ ? "on" : ""}${lock ? " lock" : ""}" data-act="gaxktool" data-t="${esc(k.typ)}"${lock ? ' title="Für Sponsoren"' : ""}><b>${esc(k.name)}</b><span>${k.b} × ${k.t} m${lock ? " · Sponsor" : ""}</span></button>`; }).join("")}</div>`;
    const hint = E.tool ? `<div class="gasoon" style="margin:8px 0">${ic("info", 20)}<div><b>${esc((kat[E.tool] || {}).name || "")}</b> <span class="mut">Tippe auf die Karte, dann steht das Element dort.</span></div></div>` : "";
    let sel = "";
    if (E.mm) sel = this._gaKMSheet(kat) || `<div class="gasoon" style="margin:8px 0">${ic("info", 20)}<div><b>Mehrfach</b> <span class="mut">Tippe Elemente an oder ziehe einen Rahmen um sie. Mit Umschalt-Taste kommt etwas zur Auswahl dazu.</span></div></div>`;
    else if (e) {
      const k = kat[e.typ] || { name: e.typ }, zo = [`<option value="">ohne Zone</option>`].concat(d.zonen.map((z) => `<option value="${esc(z.id)}"${z.id === e.zone ? " selected" : ""}>${esc(z.name)}</option>`)).join("");
      sel = `<div class="gaksheet gakedit"><div><b>${esc(e.name || k.name)}</b><span class="mut sm">${esc(k.name)} · ${e.b} × ${e.t} m · ${e.drehung}° · bei ${e.x} / ${e.y} m</span></div>
        <div class="gakpad" role="group" aria-label="Verschieben"><span></span><button data-act="gaxkmv" data-x="0" data-y="-1" aria-label="nach oben">▲</button><span></span><button data-act="gaxkmv" data-x="-1" data-y="0" aria-label="nach links">◀</button><button data-act="gaxkrot" data-d="15" aria-label="drehen">⟳</button><button data-act="gaxkmv" data-x="1" data-y="0" aria-label="nach rechts">▶</button><span></span><button data-act="gaxkmv" data-x="0" data-y="1" aria-label="nach unten">▼</button><span></span></div>
        <div class="gakbar"><button data-act="gaxksz" data-b="-1" data-t="0">Breite −</button><button data-act="gaxksz" data-b="1" data-t="0">Breite +</button><button data-act="gaxksz" data-b="0" data-t="-1">Tiefe −</button><button data-act="gaxksz" data-b="0" data-t="1">Tiefe +</button><button data-act="gaxkrot" data-d="-15">Links drehen</button></div>
        <label>Name<input data-f="gaxkname" maxlength="40" value="${esc(e.name)}" placeholder="${esc(k.name)}"></label><label>Zone<select data-f="gaxkzone">${zo}</select></label>${this._gaKPForm(e, (raw.katalog || []).find((q) => q.typ === e.typ))}
        <div class="gakbar"><button data-act="gaxkdup">Kopieren</button><button data-act="gaxkdel">Löschen</button><button data-act="gaxkel" data-id="">Fertig</button></div></div>`;
    }
    const vent = Object.keys((this._hass || {}).states || {}).filter((i) => /^(switch|valve|input_boolean)\./.test(i)).sort().slice(0, 300);
    const zl = `<div class="gakz"><h3 style="margin:10px 0 2px;font-size:.9rem">Zonen</h3>${d.zonen.map((z, i) => `<div class="gakzr gakzedit" style="--c:${GA2_ZC[i % GA2_ZC.length]}"><i></i><input data-f="gaxkzname" data-z="${esc(z.id)}" maxlength="40" value="${esc(z.name)}" aria-label="Zonenname"><button class="btn2" data-act="gaxkzdel" data-z="${esc(z.id)}">Löschen</button><select data-f="gaxkzvent" data-z="${esc(z.id)}" aria-label="Ventil" style="grid-column:2/4"><option value="">ohne Ventil</option>${vent.map((v) => `<option value="${esc(v)}"${v === z.ventil ? " selected" : ""}>${esc(v)}</option>`).join("")}${z.ventil && !vent.includes(z.ventil) ? `<option value="${esc(z.ventil)}" selected>${esc(z.ventil)}</option>` : ""}</select>${this._gaUzSel(d, z)}</div>`).join("")}<div><button class="btn2" data-act="gaxkzadd"${d.zonen.length >= GA2_MAX_ZO ? " disabled" : ""}>Zone anlegen</button></div></div>`;
    const pw = this._gaPassWarn(E.d);
    const err = (E.err ? `<div class="gasoon" style="margin:8px 0;border-color:#f87171">${ic("info", 20)}<div>${esc(E.err)}</div></div>` : "") + (pw.length ? `<div class="gasoon" style="margin:8px 0;border-color:#e0a82e">${ic("info", 20)}<div><b>Leitung im Boden:</b> ${pw.map((w) => esc(w.txt)).join(" · ")}. Speichern geht trotzdem.</div></div>` : "");
    return `<div class="card gakcard${this._g2Wall || E.big ? " gakwall" : ""}"><div class="gakhd"><h2>${ic("drop", 18)}Karte bearbeiten</h2></div>${err}${tb}${vbar}${this._gaKScene(d, kat, sai, E.sel, true, { lsel: E.lsel, draw: E.lt ? E.lt.punkte : null, view: E.view, z: zm, pts: lsel && !E.lt ? lsel.punkte : null, pi: E.pi, multi: E.multi, mm: E.mm })}${hint}${sel}${this._gaKLForm(d)}<div class="gakbar" style="margin-top:8px"><button data-act="gaxkltnew"${E.lt ? " disabled" : ""}>Leitung zeichnen</button></div>${grp}${pal}${zl}</div>`;
  }
  _gaKEditAct(a, b) {
    const E = this._g2E; if (!E) return false;
    if (a.startsWith("gaxkp")) return this._gaKPAct(a, b);
    if (a.startsWith("gaxklt") && this._gaKLAct(a, b)) return true;
    if (a.startsWith("gaxkmu")) return this._gaKMAct(a, b);
    if (a.startsWith("gaxkv")) { this._gaKVAct(a, b); return true; }
    if (this._gaKdragT && Date.now() - this._gaKdragT < 350 && (a === "gaxkmap" || a === "gaxkltpt" || a === "gaxklt")) return true;
    if (a === "gaxkmap") this._gaKTap(b, false);
    else if (a === "gaxkundo") { const s = E.undo.pop(); if (s) { E.d = JSON.parse(s); if (!E.d.elemente.some((x) => x.id === E.sel)) E.sel = ""; E.multi = (E.multi || []).filter((i) => E.d.elemente.some((x) => x.id === i)); E.dirty = E.undo.length > 0 || E.dirty; this._render(); } }
    else if (a === "gaxkgrob") { E.grob = !E.grob; this._render(); }
    else if (a === "gaxksave") this._gaKSave();
    else if (a === "gaxkcancel") { if (!E.dirty) { this._g2E = null; } else E.ask = true; this._render(); }
    else if (a === "gaxkcancelok") { this._g2E = null; this._render(); }
    else if (a === "gaxkgrp") { E.grp = b.dataset.k; this._render(); }
    else if (a === "gaxktool") { E.tool = E.tool === b.dataset.t ? "" : b.dataset.t; E.sel = ""; E.multi = []; E.mm = false; E.lt = null; E.lsel = ""; this._render(); }
    else if (a === "gaxkmv") this._gaKMove(+b.dataset.x, +b.dataset.y);
    else if (a === "gaxksz") this._gaKSize(+b.dataset.b, +b.dataset.t);
    else if (a === "gaxkrot") { const e = this._gaKSel(); if (e) { this._gaKPush(); e.drehung = (((e.drehung + +b.dataset.d) % 360) + 360) % 360; this._render(); } }
    else if (a === "gaxkdel") this._gaKDel();
    else if (a === "gaxkdup") {
      const e = this._gaKSel(); if (!e) return true;
      if (E.d.elemente.length >= GA2_MAX_EL) { this._toast("Mehr als " + GA2_MAX_EL + " Elemente gehen nicht"); return true; }
      const G = E.d.garten; this._gaKPush();
      const c = { ...e, pflanzen: (e.pflanzen || []).map((x) => ({ ...x })), id: this._gaKId(E.d.elemente, "e"), x: this._gaKR(Math.min(G.breite - e.b, e.x + 1)), y: this._gaKR(Math.min(G.tiefe - e.t, e.y + 1)) };
      E.d.elemente.push(c); E.sel = c.id; this._render();
    }
    else if (a === "gaxkzadd") this._gaKZoneAdd();
    else if (a === "gaxkzdel") this._gaKZoneDel(b.dataset.z);
    else return false;
    return true;
  }
