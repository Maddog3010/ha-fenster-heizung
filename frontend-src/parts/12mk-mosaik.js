  /* ================= Mosaik (Beta): eigene Seite mit beliebigen Teilen aus allen Modulen =================
     Layout liegt in layout.mosaik (Form und Grenzen prüft der Server in mosaik_logic.py). Der Reiter steht frei wählbar
     (ganz vorn, hinter Start, hinter einem Modul, ganz hinten). Bearbeiten dürfen nur Administratoren.
     Bausteine: Wert, Ampel, Balken, Verlauf 24 h (Sponsor). Basis: bis 6 Kacheln, Sponsor: bis 40. Optik: Modulfarben,
     Grafiken der Tablet-Szenen (_hzHdFor + _gx), Stile Verlauf / Voll / Rahmen (Sponsor). */
  static MK_COL = { orange: ["#fb923c", "#ea580c", "Orange"], gelb: ["#facc15", "#d97706", "Gelb"], gruen: ["#4ade80", "#15803d", "Grün"], tuerkis: ["#2dd4bf", "#0e7490", "Türkis"], blau: ["#60a5fa", "#2563eb", "Blau"], violett: ["#a78bfa", "#6d28d9", "Violett"], rosa: ["#f472b6", "#be185d", "Rosa"], rot: ["#f87171", "#b91c1c", "Rot"] };
  static MK_MOD = { fh: "orange", ww: "rot", en: "gelb", gs: "tuerkis", mu: "gruen", li: "gelb", ef: "violett", sf: "rosa", wx: "blau" };
  static MK_BLK = { wert: ["Wert", "Die wichtigste Zahl groß"], ampel: ["Ampel", "Zustand mit Farbpunkt"], balken: ["Balken", "Anteil als Balken"], verlauf: ["Verlauf 24 Std.", "Kurve der letzten 24 Stunden"] };
  static MK_ST = { grad: "Verlauf", fill: "Voll", frame: "Rahmen" };
  _mkRaw() { const c = (this._cfg && this._cfg.layout && this._cfg.layout.mosaik) || {}; return c; }
  _mkCfg() {
    const r = JSON.parse(JSON.stringify(this._mkRaw()));
    return { v: 1, show: r.show !== false, name: r.name || "Mosaik", pos: r.pos && r.pos.k ? r.pos : { k: "start", after: "" }, head: r.head !== false, qa: r.qa !== false, look: r.look || "mod", secs: Array.isArray(r.secs) ? r.secs : [] };
  }
  _mkSp() { try { return !!this._spnS().active; } catch (_) { return false; } }
  _mkN(c) { return (c.secs || []).reduce((s, x) => s + (x.tiles || []).length, 0); }
  _mkMax() { return this._mkSp() ? 40 : 6; }
  _mkId(p) { return p + Math.random().toString(36).slice(2, 8); }
  /* Reiter in die Modulliste einfügen (nicht im Tablet-Modus: dort kommt später ein Wand-Raster) */
  _mkInsert(list) {
    const c = this._mkRaw(); if (c.show === false) return list;
    try { if (this._tmOn && this._tmOn()) return list; } catch (_) { /* egal */ }
    const out = list.slice(), p = c.pos || {}, name = c.name || "Mosaik", st = out.findIndex((m) => m.start);
    let i;
    if (p.k === "front") i = 0;
    else if (p.k === "end") i = out.length;
    else if (p.k === "after") { const j = out.findIndex((m) => m.id === p.after); i = j < 0 ? st + 1 : j + 1; }
    else i = st + 1;
    out.splice(Math.max(0, i), 0, { ...MOD_MK, name, short: name });
    return out;
  }
  _mkCol(t, sec) { const X = this.constructor, id = t.c || X.MK_MOD[t.m] || "", f = X.MK_COL[id]; if (f) return f; const k = Object.keys(X.MK_COL); return X.MK_COL[(sec && X.MK_COL[sec.col] && !t.c && !X.MK_MOD[t.m]) ? sec.col : k[Math.abs([...t.m].reduce((s, ch) => s + ch.charCodeAt(0), 0)) % k.length]]; }
  _mkMods() { return this._mdList().filter((m) => !m.start && !m.mk && !m.ext); }
  _mkTile(t, sec, ed) {
    const X = this.constructor, m = this._mdList().find((x) => x.id === t.m); if (!m) return "";
    const K = this._hzK(m), [c1, c2] = this._mkCol(t, sec), hd = K.hd || this._hzHdFor(m), z = K.z || "ok";
    const pic = K.pic || (hd ? this._gx(hd, 44, K.o || {}) : ic(m.icon, 26)), val = K.v == null ? "–" : String(K.v), zt = X.HZ_ZT[z] || "";
    let mid;
    if (t.b === "ampel") mid = `<span class="mkamp"><i class="mkd z-${z}"></i><b>${esc(zt)}</b></span><span class="mkl">${K.l1 || ""}</span>`;
    else if (t.b === "balken" && K.p != null) mid = `<span class="mkv">${esc(val)}<small>${esc(K.u || "")}</small></span><span class="mkbar"><i style="width:${Math.round(Math.max(0, Math.min(1, K.p)) * 100)}%"></i></span><span class="mkl">${K.l1 || ""}</span>`;
    else if (t.b === "verlauf") { const hv = K.ent ? this._hzHist(K.ent) : null; mid = `<span class="mkv">${esc(val)}<small>${esc(K.u || "")}</small></span><span class="mkgr">${hv && hv.length > 1 ? this._hzSpark(hv, 160, 36) : `<small>${K.ent ? "Verlauf wird geladen …" : "Kein Verlauf vorhanden"}</small>`}</span>`; }
    else mid = `<span class="mkv">${esc(val)}<small>${esc(K.u || "")}</small></span><span class="mkl">${K.l1 || ""}</span>`;
    const inner = `<span class="mkp">${pic}</span><span class="mkt2"><span class="mkn">${esc(m.short || m.name)}</span>${mid}</span>`;
    return `<div class="mkt st-${t.st || "grad"} sz${t.sz || 1} z-${z}${ed ? " ed" : ""}" style="--c1:${c1};--c2:${c2}" data-sort="mktile" data-id="${esc(t.id)}">
      <button class="mkb" data-act="${ed ? "mkedit" : "mdgo"}" data-k="${esc(ed ? t.id : t.m)}" aria-label="${esc(m.name)}">${inner}</button>${ed ? `<span class="mkgrip" data-handle title="Verschieben" aria-label="Verschieben">${ic("grip", 18)}</span>` : ""}</div>`;
  }
  _mkHead(c) {
    const cand = ["fh", "ww", "en", "gs"], all = this._mkMods(), pick = cand.map((id) => all.find((m) => m.id === id)).filter(Boolean), more = all.filter((m) => !cand.includes(m.id));
    const vals = [...pick, ...more].map((m) => ({ m, K: this._hzK(m) })).filter((x) => x.K.z !== "off" && x.K.v != null && x.K.v !== "–").slice(0, 4);
    const Q = this._mkSp() ? 8 : 2, qa = c.qa && this._tgxLoad ? (this._tgxLoad(), this._hzQa().slice(0, Q)) : [];
    return `<div class="mkhead"><div class="mkgreet"><b>${this._hzGreet()}</b></div>${vals.length ? `<div class="mkvals">${vals.map((x) => `<button class="mkval" data-act="mdgo" data-k="${esc(x.m.id)}"><b>${esc(x.K.v)}<small>${esc(x.K.u || "")}</small></b><span>${esc(x.m.short || x.m.name)}</span></button>`).join("")}</div>` : ""}${qa.length ? `<div class="hzqa mkqa" role="toolbar" aria-label="Schnellaktionen">${qa.map((q, i) => `<button class="hzqb" data-act="hzqa" data-k="${i}">${ic(this._tgxIcon(q.act), 16)}<span>${esc(this._hzQaName(q))}</span></button>`).join("")}</div>` : ""}</div>`;
  }
  _mkPage() {
    const c = this._mkCfg(), ed = !!this._mkEd && this._admin(), n = this._mkN(c), X = this.constructor;
    const head = c.head ? this._mkHead(c) : "";
    if (!c.secs.length || (!n && !ed)) {
      return `${head}<div class="card empty mkempty">${ic("grid", 40)}<div class="mket">${esc(c.name)} ist noch leer</div><div class="sm">Hier zeigst du beliebige Teile aus allen Modulen auf einer Seite.</div>${this._admin() ? `<div class="mkact"><button class="btn2 pri" data-act="mkadd">${ic("plus", 16)} Kachel hinzufügen</button><button class="btn2" data-act="mkvorl">${ic("sun", 16)} Vorlage „Morgens“</button></div>` : `<div class="sm">Ein Administrator kann sie einrichten.</div>`}</div>`;
    }
    const secs = c.secs.map((s) => `<section class="mksec" style="--c1:${(X.MK_COL[s.col] || X.MK_COL.orange)[0]};--c2:${(X.MK_COL[s.col] || X.MK_COL.orange)[1]}">
      <div class="mksh">${ed ? `<button class="mksc" data-act="mksc" data-k="${esc(s.id)}" aria-label="Farbe wechseln"><i></i></button><input class="mksn" data-f="mksname" data-s="${esc(s.id)}" value="${esc(s.name)}" maxlength="30" aria-label="Name des Abschnitts"><button class="ibtn" data-act="mksdel" data-k="${esc(s.id)}" aria-label="Abschnitt entfernen">${ic("trash", 18)}</button>` : `<i class="mksd"></i><b>${esc(s.name)}</b>`}</div>
      <div class="mkgrid" data-sort-container="mktile" data-s="${esc(s.id)}">${s.tiles.map((t) => this._mkTile(t, s, ed)).join("")}${ed && !s.tiles.length ? `<div class="mkhint">Noch keine Kachel in diesem Abschnitt</div>` : ""}</div></section>`).join("");
    const bar = ed ? `<div class="mkbarx"><button class="btn2 pri" data-act="mkadd">${ic("plus", 16)} Kachel hinzufügen</button><button class="btn2" data-act="mksadd">${ic("layers", 16)} Abschnitt</button><span class="mkcnt">${n} von ${this._mkMax()} Kacheln${this._mkSp() ? "" : " · Sponsor: bis 40"}</span></div>` : "";
    return `${head}${bar}${secs}`;
  }
  _mkPills() {
    if (!this._admin()) return "";
    return `<button class="pillbtn" data-act="mkset" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>${this._mkEd ? `<button class="pillbtn pri" data-act="mkdone">${ic("check", 16)}<span class="bl">Fertig</span></button>` : `<button class="pillbtn" data-act="mkedit0">${ic("pencil", 16)}<span class="bl">Anpassen</span></button>`}`;
  }
  _mkSet(fn, render = true) { const c = this._mkCfg(); fn(c); this._cfg.layout.mosaik = c; this._saveLayout(); if (render) { this._render(); if (this._modal) this._renderModal(); } }
  _mkReorder(sid, ids) { const c = this._mkCfg(), s = c.secs.find((x) => x.id === sid); if (!s) return; const by = Object.fromEntries(s.tiles.map((t) => [t.id, t])); s.tiles = ids.map((i) => by[i]).filter(Boolean); this._cfg.layout.mosaik = c; }
  _mkChange(t) {
    const f = t.dataset.f;
    if (f === "mksname") { this._mkSet((c) => { const s = c.secs.find((x) => x.id === t.dataset.s); if (s) s.name = t.value.trim().slice(0, 30) || "Zuhause"; }, false); return true; }
    if (f === "mkname") { this._mkSet((c) => { c.name = t.value.trim().slice(0, 20) || "Mosaik"; }); return true; }
    if (f === "mkshow") { this._mkSet((c) => { c.show = !!t.checked; }); return true; }
    if (f === "mkhead") { this._mkSet((c) => { c.head = !!t.checked; }); return true; }
    if (f === "mkqa") { this._mkSet((c) => { c.qa = !!t.checked; }); return true; }
    if (f === "mkpos") { const v = t.value; this._mkSet((c) => { c.pos = v.startsWith("after:") ? { k: "after", after: v.slice(6) } : { k: v, after: "" }; }); return true; }
    if (f === "mksecsel" && this._modal && this._modal.t) { this._modal.t.sec = t.value; return true; }
    return false;
  }
  _mkAct(a, b) {
    const k = b.dataset.k, X = this.constructor;
    if (!this._admin() && a !== "mkx") return;
    if (a === "mkedit0") { this._mkEd = true; this._render(); }
    else if (a === "mkdone") { this._mkEd = false; this._render(); }
    else if (a === "mkset") { this._modal = { type: "mkset" }; this._renderModal(); }
    else if (a === "mkadd") {
      const c = this._mkCfg(); if (this._mkN(c) >= this._mkMax()) { this._toast(this._mkSp() ? "Mehr als 40 Kacheln gehen nicht" : "Basis: bis zu 6 Kacheln. Mehr gibt es für Sponsoren"); return; }
      this._modal = { type: "mkadd", step: 1, t: { m: "", b: "wert", sz: 1, c: "", st: "grad", sec: (c.secs[0] || {}).id || "" }, edit: "" }; this._renderModal();
    }
    else if (a === "mkedit") { const c = this._mkCfg(); for (const s of c.secs) { const t = s.tiles.find((x) => x.id === k); if (t) { this._modal = { type: "mkadd", step: 3, t: { ...t, sec: s.id }, edit: k }; this._renderModal(); return; } } }
    else if (a === "mkam") { this._modal.t.m = k; this._modal.step = 2; this._renderModal(); }
    else if (a === "mkab") { if (k === "verlauf" && !this._mkSp()) { this._toast("Verlauf 24 Std. gibt es für Sponsoren"); return; } this._modal.t.b = k; this._modal.step = 3; this._renderModal(); }
    else if (a === "mkback") { this._modal.step = Math.max(1, this._modal.step - 1); this._renderModal(); }
    else if (a === "mkstep") { this._modal.step = Number(k); this._renderModal(); }
    else if (a === "mksz") { this._modal.t.sz = Number(k); this._renderModal(); }
    else if (a === "mkc") { if (k && !this._mkSp()) { this._toast("Eigene Farben gibt es für Sponsoren"); return; } this._modal.t.c = k; this._renderModal(); }
    else if (a === "mkst") { if (k !== "grad" && !this._mkSp()) { this._toast("Weitere Stile gibt es für Sponsoren"); return; } this._modal.t.st = k; this._renderModal(); }
    else if (a === "mkok") {
      const M = this._modal, t = M.t; let sid = t.sec;
      this._mkSet((c) => {
        if (!c.secs.length) c.secs.push({ id: this._mkId("ms_"), name: "Zuhause", col: "orange", tiles: [] });
        const tile = { id: M.edit || this._mkId("mt_"), m: t.m, b: t.b, sz: t.sz, c: t.c || "", st: t.st || "grad" };
        if (M.edit) { for (const s of c.secs) { const i = s.tiles.findIndex((x) => x.id === M.edit); if (i >= 0) { if (s.id === sid) s.tiles[i] = tile; else { s.tiles.splice(i, 1); (c.secs.find((x) => x.id === sid) || s).tiles.push(tile); } break; } } }
        else (c.secs.find((x) => x.id === sid) || c.secs[0]).tiles.push(tile);
      }, false);
      this._modal = null; this._renderModal(); this._render();
    }
    else if (a === "mkdel") { const id = this._modal && this._modal.edit; this._mkSet((c) => { c.secs.forEach((s) => { s.tiles = s.tiles.filter((x) => x.id !== id); }); }, false); this._modal = null; this._renderModal(); this._render(); }
    else if (a === "mksadd") { const c = this._mkCfg(); if (c.secs.length >= 8) { this._toast("Bis zu 8 Abschnitte"); return; } const ks = Object.keys(X.MK_COL); this._mkSet((x) => { x.secs.push({ id: this._mkId("ms_"), name: "Neuer Abschnitt", col: ks[x.secs.length % ks.length], tiles: [] }); }); }
    else if (a === "mksdel") { this._mkSet((c) => { c.secs = c.secs.filter((s) => s.id !== k); }); }
    else if (a === "mksc") { const ks = Object.keys(X.MK_COL); this._mkSet((c) => { const s = c.secs.find((x) => x.id === k); if (s) s.col = ks[(ks.indexOf(s.col) + 1) % ks.length]; }); }
    else if (a === "mkvorl") { this._mkVorlage(); }
  }
  /* Vorlage „Morgens“: Haus, Warmwasser, Energie (soweit vorhanden) und Schnellaktionen */
  _mkVorlage() {
    const have = this._mkMods().map((m) => m.id), want = [["fh", "wert"], ["ww", "ampel"], ["en", "balken"], ["gs", "wert"]].filter(([id]) => have.includes(id)).slice(0, 4);
    if (!want.length) { this._toast("Dafür ist noch kein Modul eingerichtet"); return; }
    this._mkSet((c) => { c.head = true; c.qa = true; c.secs = [{ id: this._mkId("ms_"), name: "Morgens", col: "gelb", tiles: want.map(([m, b], i) => ({ id: this._mkId("mt_"), m, b, sz: i === 0 ? 2 : 1, c: "", st: "grad" })) }]; });
    this._toast("Vorlage „Morgens“ eingefügt");
  }
  _mkModal(m) {
    const X = this.constructor, c = this._mkCfg(), x = `<button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button>`;
    if (m.type === "mkset") {
      const opts = [["front", "Ganz vorn"], ["start", "Hinter Start"], ...this._mkMods().filter((q) => q.id !== "mk").map((q) => ["after:" + q.id, "Hinter " + (q.short || q.name)]), ["end", "Ganz hinten"]], cur = c.pos.k === "after" ? "after:" + c.pos.after : c.pos.k;
      return `<div class="ov" data-act="close"></div><div class="sheet mkset" role="dialog" aria-modal="true"><div class="sh"><div><b>Mosaik · Einstellungen</b><span>Eigene Seite mit Teilen aus allen Modulen · Beta</span></div>${x}</div>
        <label class="mkrow"><span>Name des Reiters</span><input data-f="mkname" value="${esc(c.name)}" maxlength="20"></label>
        <label class="mkrow"><span>Platz im Modulreiter</span><select data-f="mkpos">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
        <label class="mkrow chk"><input type="checkbox" data-f="mkshow"${c.show ? " checked" : ""}><span>Mosaik anzeigen</span></label>
        <label class="mkrow chk"><input type="checkbox" data-f="mkhead"${c.head ? " checked" : ""}><span>Kopfband mit Begrüßung und Werten</span></label>
        <label class="mkrow chk"><input type="checkbox" data-f="mkqa"${c.qa ? " checked" : ""}><span>Schnellaktionen (${this._mkSp() ? "bis 8" : "bis 2"}) im Kopfband</span></label>
        <div class="sm mkinfo">${this._mkSp() ? "Sponsor: bis 40 Kacheln, alle Bausteine, freie Farben und Stile." : "Basis: bis 6 Kacheln mit Wert, Ampel und Balken. Sponsoren bekommen bis 40 Kacheln, Verlauf 24 Std., freie Farben und Stile."}</div>
        <div class="foot2"><button class="btn2" data-act="mkvorl">Vorlage „Morgens“ einfügen</button><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
    }
    const t = m.t, mods = this._mkMods(), mm = mods.find((q) => q.id === t.m), sp = this._mkSp();
    const stepsHd = (n, ti, su) => `<div class="sh"><div><b>${ti}</b><span>${su}</span></div>${x}</div>`;
    if (m.step === 1) return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${stepsHd(1, "Kachel hinzufügen", "Schritt 1 von 3 · Aus welchem Modul?")}<div class="mkpick">${mods.map((q) => { const K = this._hzK(q), hd = K.hd || this._hzHdFor(q), [c1, c2] = this._mkCol({ m: q.id, c: "" }); return `<button class="mkpm" data-act="mkam" data-k="${esc(q.id)}" style="--c1:${c1};--c2:${c2}">${hd ? this._gx(hd, 34) : ic(q.icon, 24)}<b>${esc(q.short || q.name)}</b><small>${K.v != null ? esc(K.v) + " " + esc(K.u || "") : ""}</small></button>`; }).join("")}</div></div>`;
    if (m.step === 2) return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${stepsHd(2, esc(mm ? mm.name : ""), "Schritt 2 von 3 · Welcher Baustein?")}<div class="mkpick one">${Object.keys(X.MK_BLK).map((b) => `<button class="mkpb${b === "verlauf" && !sp ? " lock" : ""}" data-act="mkab" data-k="${b}"><b>${X.MK_BLK[b][0]}${b === "verlauf" && !sp ? " · Sponsor" : ""}</b><small>${X.MK_BLK[b][1]}</small></button>`).join("")}</div><div class="foot2"><button class="btn2" data-act="mkback">Zurück</button></div></div>`;
    const col = this._mkCol(t), prev = mm ? this._mkTile({ ...t, id: "mt_x" }, c.secs.find((s) => s.id === t.sec), false).replace('data-sort="mktile"', "") : "";
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${stepsHd(3, m.edit ? "Kachel anpassen" : esc(mm ? mm.name : ""), m.edit ? "Größe, Farbe und Platz" : "Schritt 3 von 3 · Größe und Farbe")}
      <div class="mkprev">${prev}</div>
      ${m.edit ? `<div class="mkchips">${Object.keys(X.MK_BLK).map((b) => `<button class="mkch${t.b === b ? " sel" : ""}" data-act="mkab" data-k="${b}">${X.MK_BLK[b][0]}</button>`).join("")}</div>` : ""}
      <div class="mkl2">Größe</div><div class="mkchips">${[[1, "Klein"], [2, "Breit"], [4, "Ganze Zeile"]].map(([v, l]) => `<button class="mkch${t.sz === v ? " sel" : ""}" data-act="mksz" data-k="${v}">${l}</button>`).join("")}</div>
      <div class="mkl2">Farbe${sp ? "" : " · freie Farben für Sponsoren"}</div><div class="mkchips"><button class="mkch${!t.c ? " sel" : ""}" data-act="mkc" data-k="">Modulfarbe</button>${Object.keys(X.MK_COL).map((k) => `<button class="mksw${t.c === k ? " sel" : ""}${sp ? "" : " lock"}" data-act="mkc" data-k="${k}" style="--c1:${X.MK_COL[k][0]};--c2:${X.MK_COL[k][1]}" aria-label="${X.MK_COL[k][2]}"></button>`).join("")}</div>
      <div class="mkl2">Stil${sp ? "" : " · Voll und Rahmen für Sponsoren"}</div><div class="mkchips">${Object.keys(X.MK_ST).map((k) => `<button class="mkch${t.st === k ? " sel" : ""}${k !== "grad" && !sp ? " lock" : ""}" data-act="mkst" data-k="${k}">${X.MK_ST[k]}</button>`).join("")}</div>
      ${c.secs.length > 1 ? `<label class="mkrow"><span>Abschnitt</span><select data-f="mksecsel">${c.secs.map((s) => `<option value="${esc(s.id)}"${s.id === t.sec ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>` : ""}
      <div class="foot2">${m.edit ? `<button class="btn2 dng" data-act="mkdel">${ic("trash", 16)} Entfernen</button>` : `<button class="btn2" data-act="mkback">Zurück</button>`}<button class="btn2 pri" data-act="mkok">${m.edit ? "Fertig" : "Hinzufügen"}</button></div></div>`;
  }
