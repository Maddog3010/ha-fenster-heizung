  /* Modul 10 (Garten & Bewässerung) · Build 2: 3D-Szene und Bauen in 3D. Schaltet nichts. */
  _gaLoad() {
    if (this._gaLd || !this._hass || !this._hass.callWS) return;
    this._gaLd = true;
    this._hass.callWS({ type: "fenster_heizung/garten_get" }).then((r) => { this._gaSaved = r || null; this._render(); }).catch(() => { this._gaSaved = null; });
  }
  _gaEls() { return this._gaDr ? this._gaDr.els : (this._gaSaved && this._gaSaved.els) || null; }
  _gaR1(v) { return Math.round(v * 10) / 10; }
  _gaClamp(e) {
    const s = GA_T[e.t];
    e.w = this._gaR1(Math.min(s.mx[0], Math.max(s.mn[0], e.w))); e.d = this._gaR1(Math.min(s.mx[1], Math.max(s.mn[1], e.d))); e.h = this._gaR1(Math.min(s.mx[2], Math.max(s.mn[2], e.h)));
    e.x = this._gaR1(Math.min(GA_W - e.w, Math.max(0, e.x))); e.y = this._gaR1(Math.min(GA_D - e.d, Math.max(0, e.y)));
  }
  _gaSnap() { const D = this._gaDr; D.hist.push(JSON.stringify(D.els)); if (D.hist.length > 50) D.hist.shift(); D.fut = []; D.dirty = true; }
  _gaRedraw() { const svg = this.shadowRoot && this.shadowRoot.querySelector(".gasv"); if (svg && this._gaDr) svg.innerHTML = gaSzene(this._gaDr.els, this._gaDr.sel, true); }
  _gaGround(e) {
    const svg = this.shadowRoot.querySelector(".gasv"), m = svg && svg.getScreenCTM && svg.getScreenCTM();
    if (!m) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(m.inverse()), a = (q.x - GA_OX) / (GA_C * GA_U), b = (q.y - GA_OY) / (0.5 * GA_U);
    return { x: (a + b) / 2, y: (b - a) / 2 };
  }
  /* Zeiger: Baustein antippen wählt ihn, Ziehen verschiebt ihn im 0,1-m-Raster */
  _gaPtr(e, kind) {
    const D = this._gaDr; if (!D) return;
    if (kind === "d") {
      const svg = this.shadowRoot.querySelector(".gasv"); if (!svg || !svg.contains(e.target)) return;
      const g = e.target.closest && e.target.closest("[data-gid]"), el = g && D.els.find((o) => o.id === g.dataset.gid);
      e.preventDefault();
      if (!el) { D.sel = null; this._render(); return; }
      D.sel = el.id; const p = this._gaGround(e);
      this._gaDrag = p ? { id: el.id, p, x: el.x, y: el.y, moved: false } : null;
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
      this._gaRedraw();
    } else if (kind === "m" && this._gaDrag) {
      const dr = this._gaDrag, el = D.els.find((o) => o.id === dr.id), p = this._gaGround(e); if (!el || !p) return;
      const nx = this._gaR1(dr.x + p.x - dr.p.x), ny = this._gaR1(dr.y + p.y - dr.p.y);
      if (!dr.moved) { if (Math.abs(nx - el.x) < 0.1 && Math.abs(ny - el.y) < 0.1) return; dr.moved = true; const keep = { x: el.x, y: el.y }; el.x = dr.x; el.y = dr.y; this._gaSnap(); el.x = keep.x; el.y = keep.y; }
      el.x = nx; el.y = ny; this._gaClamp(el); this._gaRedraw();
    } else if ((kind === "u" || kind === "c") && this._gaDrag) { this._gaDrag = null; this._render(); }
  }
  _gaPage() {
    this._gaLoad();
    const sv = this._gaSaved, D = this._gaDr, adm = this._admin(), edit = !!D, els = this._gaEls();
    const eb = ["top", "all", "under"].includes(this._gaEb) ? this._gaEb : "all", gl = !!this._gaGlas, dyn = !!els;
    const Z = [["1", "#a78bfa", "Hochbeete", "bereit · nächster Lauf 06:30", 0], ["2", "#2dd4bf", "Gewächshaus", "läuft · 04:12 · 6,2 l/min", 1], ["3", "#38bdf8", "Rasen & Obstbaum", "läuft · 11:40 · 14 l/min", 1], ["4", "#f472b6", "Gemüsebeet", "bereit · nächster Lauf 07:00", 0]];
    const seg = [["top", "Oben"], ["all", "Beides"], ["under", "Unten"]].map(([k, t]) => `<button type="button" class="${eb === k ? "on" : ""}" data-act="gaxeb" data-k="${k}" aria-pressed="${eb === k}">${t}</button>`).join("");
    const zr = dyn
      ? [1, 2, 3, 4].map((n) => { const c = els.filter((e) => e.z === n).length; return `<div class="gazr" style="--a:${GA_ZC[n]}"><div class="zb">Z${n}</div><div><b>Zone ${n}</b><span class="s">${c} ${c === 1 ? "Baustein" : "Bausteine"}</span></div></div>`; }).join("")
      : Z.map(([n, c, t, s, on]) => `<div class="gazr" style="--a:${c}"><div class="zb">Z${n}</div><div><b>${t.replace("&", "&amp;")}</b><span class="s">${s}</span></div><div class="sw2 ${on ? "on" : ""}" role="img" aria-label="${on ? "an" : "aus"}, gesperrt"></div></div>`).join("");
    const glas = gl && !dyn ? `<div class="card gabox"><div class="gahd"><h2>${ic("drop", 18)}Wasserglas</h2><span class="gatag">BEISPIEL</span></div>
      <div class="gagl" style="margin-top:8px"><svg viewBox="0 -30 260 230" role="img" aria-label="Wasserglas-Zisterne, 72 Prozent gefüllt">${GA_TANK}</svg><div><div class="pc">72<small> %</small></div><div class="mut" style="font-size:.82rem;margin:4px 0 8px">2.300 von 3.200 l · Beispielwert</div>
      <div class="gapt"><i style="background:#38bdf8"></i>Zulauf · Regenwasser<span>fließt</span></div><div class="gapt"><i style="background:#2dd4bf"></i>Entnahme · Pumpe<span>läuft</span></div><div class="gapt"><i style="background:#fb923c"></i>Überlauf<span>trocken</span></div></div></div></div>` : "";
    /* Werkzeugleiste und rechte Spalte im Bearbeiten-Modus */
    let bar = "", side = "";
    if (edit) {
      const bad = D.els.some((e) => gaKonflikt(D.els, e)), sel = D.els.find((e) => e.id === D.sel);
      bar = `<div class="gabar"><button type="button" class="gab" data-act="gaxundo" ${D.hist.length ? "" : "disabled"}>Rückgängig</button><button type="button" class="gab" data-act="gaxredo" ${D.fut.length ? "" : "disabled"}>Wiederholen</button><button type="button" class="gab" data-act="gaxreset">Beispielgarten</button><span style="flex:1"></span><button type="button" class="gab" data-act="gaxcancel">Abbrechen</button><button type="button" class="gab pri" data-act="gaxok" ${bad ? "disabled" : ""}>Fertig</button></div>${bad ? '<div class="gawarn">Zwei Bausteine überschneiden sich (rot). Verschiebe einen davon, dann geht „Fertig“.</div>' : ""}`;
      const kk = Object.keys(GA_T).map((t) => `<button type="button" class="gab" data-act="gaxadd" data-k="${t}">${GA_T[t].n}</button>`).join("");
      const st = (lbl, key, step) => `<div class="gast"><span>${lbl}</span><button type="button" class="gab" data-act="gaxdim" data-k="${key}-" aria-label="${lbl} kleiner">−</button><b>${String(sel[key]).replace(".", ",")} m</b><button type="button" class="gab" data-act="gaxdim" data-k="${key}+" aria-label="${lbl} größer">+</button></div>`;
      const props = sel ? `<div class="gast"><b style="font-size:1rem">${GA_T[sel.t].n}</b><span style="margin-left:auto">${String(sel.x).replace(".", ",")} / ${String(sel.y).replace(".", ",")} m</span></div>${st("Breite", "w")}${st("Tiefe", "d")}${st("Höhe", "h")}
        <div class="gast"><span>Zone</span>${[0, 1, 2, 3, 4].map((n) => `<button type="button" class="gab ${sel.z === n ? "pri" : ""}" data-act="gaxzone" data-k="${n}">${n ? "Z" + n : "–"}</button>`).join("")}</div>
        <div class="gast"><button type="button" class="gab" data-act="gaxrot">Drehen 90°</button><button type="button" class="gab" data-act="gaxdel">Löschen</button></div>` : '<div class="mut" style="font-size:.84rem">Tippe einen Baustein in der Szene an, um ihn zu verschieben, zu drehen oder zu ändern.</div>';
      side = `<div class="card gabox"><div class="gahd"><h2>Baukasten</h2></div><div class="gabk">${kk}</div></div><div class="card gabox" style="margin-top:12px"><div class="gahd"><h2>Eigenschaften</h2></div><div style="margin-top:8px">${props}</div></div>`;
    }
    const head = edit ? "Garten bauen" : "Garten in 3D";
    const tool = edit ? "" : `${dyn ? "" : `<div class="gaseg" role="group" aria-label="Ebene">${seg}</div>`}${adm && (dyn || sv === null) ? `<button type="button" class="gab" data-act="gaxedit">${ic("pencil", 15)} Bearbeiten</button>` : ""}`;
    const scene = dyn ? gaSzene(els, edit ? D.sel : null, edit) : GA_SCENE;
    const info = edit ? `<b>Bauen in 3D.</b> Bausteine hinzufügen, per Ziehen verschieben, drehen und anpassen. Das Raster ist 0,1 m. Gespeichert wird erst mit „Fertig“. Es wird nichts geschaltet.`
      : `<b>${dyn ? "Dein Garten." : "Neuaufbau, Build 2."}</b> ${dyn ? "Du kannst ihn mit „Bearbeiten“ umbauen. Es wird nichts geschaltet." : "Du siehst einen Beispielgarten mit Beispielwerten. Es wird nichts geschaltet. Mit „Bearbeiten“ baust du ihn selbst um (nur Administratoren)."}`;
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${GA_DEFS}</svg>
      <div class="banner" style="margin:0 0 12px">${ic("info", 18)}<div>${info}</div></div>
      <div class="gagrid"><div class="card gabox"><div class="gahd"><h2>${ic("drop", 18)}${head}</h2><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${tool}</div></div>${bar}
        <div class="gascn" data-eb="${eb}" ${edit ? 'data-edit="1"' : ""}><svg class="gasv" viewBox="0 0 560 480" role="img" aria-label="Garten in 3D: ${dyn ? els.length + " Bausteine" : "Beispielgarten mit Haus, Hochbeeten, Gewächshaus, Rasen und Wasserglas-Zisterne"}">${scene}</svg>${dyn ? "" : '<button type="button" class="gaglbtn" data-act="gaxglas" aria-label="Wasserglas anzeigen"></button>'}</div>
        <div class="galeg"><span><i></i>oberirdisch</span>${dyn ? "" : '<span><i class="d"></i>unterirdisch</span><span>Tipp auf das Wasserglas zeigt Füllstand und Anschlüsse</span>'}${edit ? "<span>Gestrichelt: Zone</span>" : ""}</div></div>
        <div>${edit ? side : `<div class="card gabox"><div class="gahd"><h2>Zonen</h2>${dyn ? "" : '<span class="gatag">BEISPIEL</span>'}</div><div style="margin-top:10px">${zr}</div><div class="mut" style="font-size:.78rem">${dyn ? "Zonen bekommen ihre Schalter in einem späteren Build." : "Die Schalter sind gesperrt."}</div></div>${glas ? `<div style="margin-top:12px">${glas}</div>` : ""}`}</div></div>
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>Beta (0.48)</b><br><span class="mut">Neuaufbau, Build 2 · Bauen in 3D, Stand 15.12.2026.</span></div></div>`;
  }
  _gaAct(a, b) {
    const D = this._gaDr, k = b.dataset.k;
    if (a === "gaxeb") { this._gaEb = k; this._render(); return; }
    if (a === "gaxglas") { this._gaGlas = !this._gaGlas; this._render(); return; }
    if (a === "gaxedit") {
      if (!this._admin()) { this._toast("Bearbeiten dürfen nur Administratoren"); return; }
      const src = this._gaSaved && this._gaSaved.els ? this._gaSaved.els : GA_BEISPIEL;
      this._gaDr = { els: JSON.parse(JSON.stringify(src)), sel: null, hist: [], fut: [], dirty: false }; this._render(); return;
    }
    if (!D) return;
    const sel = D.els.find((e) => e.id === D.sel);
    if (a === "gaxcancel") { this._gaDr = null; this._gaDrag = null; this._render(); return; }
    if (a === "gaxok") {
      if (D.els.some((e) => gaKonflikt(D.els, e))) { this._toast("Zwei Bausteine überschneiden sich"); return; }
      this._hass.callWS({ type: "fenster_heizung/garten_save", els: D.els, ...(this._gaSaved ? { rev: this._gaSaved.rev } : {}) })
        .then((r) => { this._gaSaved = r; this._gaDr = null; this._render(); })
        .catch((err) => this._toast("Speichern nicht möglich: " + ((err && err.message) || err)));
      return;
    }
    if (a === "gaxundo" || a === "gaxredo") {
      const from = a === "gaxundo" ? D.hist : D.fut, to = a === "gaxundo" ? D.fut : D.hist;
      if (!from.length) return;
      to.push(JSON.stringify(D.els)); D.els = JSON.parse(from.pop()); if (!D.els.some((e) => e.id === D.sel)) D.sel = null; this._render(); return;
    }
    if (a === "gaxreset") {
      if (!window.confirm("Den Garten auf den Beispielgarten zurücksetzen? Dein gespeicherter Garten wird dabei gelöscht.")) return;
      this._hass.callWS({ type: "fenster_heizung/garten_reset" }).then(() => { this._gaSaved = null; this._gaDr = null; this._render(); }).catch((err) => this._toast("Zurücksetzen nicht möglich: " + ((err && err.message) || err)));
      return;
    }
    if (a === "gaxadd") {
      if (!GA_T[k]) return;
      if (D.els.length >= GA_MAXEL) { this._toast("Es sind höchstens " + GA_MAXEL + " Bausteine möglich"); return; }
      this._gaSnap();
      let id; do { id = "n" + Math.floor(Math.random() * 1e9).toString(36); } while (D.els.some((e) => e.id === id));
      const s = GA_T[k], [x, y] = gaFrei(D.els, k);
      D.els.push({ id, t: k, x, y, w: s.std[0], d: s.std[1], h: s.std[2], rot: 0, z: 0 }); D.sel = id; this._render(); return;
    }
    if (!sel) return;
    if (a === "gaxdim") {
      const key = k[0], dir = k[1] === "+" ? 1 : -1, step = key === "h" ? 0.1 : 0.5, old = sel[key];
      this._gaSnap(); sel[key] = this._gaR1(old + dir * step); this._gaClamp(sel); this._render(); return;
    }
    if (a === "gaxrot") { this._gaSnap(); const w = sel.w; sel.w = sel.d; sel.d = w; sel.rot = sel.rot === 90 ? 0 : 90; this._gaClamp(sel); this._render(); return; }
    if (a === "gaxzone") { this._gaSnap(); sel.z = +k; this._render(); return; }
    if (a === "gaxdel") { this._gaSnap(); D.els = D.els.filter((e) => e.id !== sel.id); D.sel = null; this._render(); }
  }
