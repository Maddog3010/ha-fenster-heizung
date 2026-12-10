  /* ================= Einstellungen 3.0 (E3): Entwurf und Speichern-Leiste =================
     Pilot Modul 8 und Modul 17: Öffnest du ihre Einstellungen im Einstell-Menü (als Seite), werden Änderungen erst gesammelt
     und mit „Speichern“ über den gemeinsamen Weg im Kern (settings_patch) übernommen – nur die geänderten Felder, mit dem
     Ausgangswert. Hat jemand dasselbe Feld inzwischen woanders geändert, meldet der Kern einen Konflikt statt zu überschreiben.
     Außerhalb des Einstell-Menüs (Zahnrad im Modul) speichern die Module wie bisher sofort.
     E4: dazu Modul 9, 11, 14, 16 (über den Kern) und Modul 2, 3, 4 („md“: gemeinsamer Speicher der Grundmodule, der Entwurf
     liegt dort im Browser und „Speichern“ schickt ihn über den bisherigen Weg ab). */
  static ST_DR = { evset: "ev", muset: "mu", wxset: "wx", sfset: "sf", tfset: "dt", spset: "sp", wwset: "md", enset: "md", gsset: "md" };
  _stDrOv(mod, d) { const p = this._stDrP(mod); return p ? { ...d, cfg: { ...(d.cfg || {}), ...p } } : d; }
  /* Grundmodule: Ausgangsstand beim Öffnen merken, Änderungen als Unterschied zählen */
  _stMdFlat() {
    const b = this._mdBackup(), o = {};
    for (const [k, v] of Object.entries(b.modules || {})) o["modules." + k] = JSON.stringify(v === undefined ? null : v);
    for (const [k, v] of Object.entries(b.ww || {})) o["ww." + k] = JSON.stringify(v === undefined ? null : v);
    return o;
  }
  _stMdStart() { if (this._stDr && this._stDr.m === "md") return; if (!this._mdState().loaded) return; this._stDr = { m: "md", loc: true, o: this._stMdFlat(), p: {}, b: {} }; }
  _stMdMark() { const d = this._stDr, f = this._stMdFlat(); d.p = {}; for (const k of new Set([...Object.keys(f), ...Object.keys(d.o)])) if (f[k] !== d.o[k]) d.p[k] = 1; this._stBar(); }
  _stDrMod() { const m = this._modal; return m && this._stEmb && this._stEmb() ? this.constructor.ST_DR[m.type] || "" : ""; }
  _stDrOn(mod) { return !!mod && this._stDrMod() === mod; }
  _stDrP(mod) { const d = this._stDr; return d && d.m === mod ? d.p : null; }
  _stDrN() { const d = this._stDr; return d ? Object.keys(d.p).length : 0; }
  /* srv: Stand vom Server, nxt: gewünschter Stand, cur: Stand, den die Seite gerade zeigt (mit Standardwerten und Entwurf).
     Gezählt werden nur Felder, die wirklich angefasst wurden; zurückgedreht auf den Ausgangswert zählen sie nicht mehr. */
  _stDrSet(mod, srv, nxt, cur) {
    let d = this._stDr; if (!d || d.m !== mod) d = this._stDr = { m: mod, p: {}, b: {}, f: {} };
    const J = (v) => JSON.stringify(v === undefined ? null : v); srv = srv || {}; cur = cur || {}; nxt = nxt || {};
    const keys = new Set([...Object.keys(d.p), ...Object.keys(nxt).filter((k) => J(nxt[k]) !== J(cur[k]))]);
    for (const k of keys) {
      if (!(k in nxt)) continue;
      if (!(k in d.f)) d.f[k] = cur[k];  /* so, wie die Seite es vor der ersten Änderung zeigte */
      if (J(nxt[k]) === J(d.f[k])) { delete d.p[k]; delete d.b[k]; }
      else { d.p[k] = nxt[k]; if (!(k in d.b)) d.b[k] = srv[k] === undefined ? null : srv[k]; }
    }
    this._stBar();
  }
  _stBarHtml() {
    const n = this._stDrN(), busy = !!this._stDrBusy;
    if (!n) return `<div class="stsave"><span class="stbok">${ic("check", 14)} Alles gespeichert</span><small>Änderungen werden erst mit „Speichern“ übernommen</small></div>`;
    return `<div class="stsave on"><span class="stbd"></span><span class="stbt"><b>${n} ${n === 1 ? "Änderung" : "Änderungen"} nicht gespeichert</b><small>Erst „Speichern“ übernimmt sie</small></span>
      <button class="btn2" data-act="stdrno"${busy ? " disabled" : ""}>Verwerfen</button><button class="btn2 pri" data-act="stdrok"${busy ? " disabled" : ""}>${busy ? "Speichert …" : "Speichern"}</button></div>`;
  }
  _stBar() { const b = this.shadowRoot && this.shadowRoot.querySelector("#stpage .stsave"); if (b) b.outerHTML = this._stBarHtml(); }
  _stDrApply(m, snap) {
    if (!snap) return;
    const t = Date.now();
    if (m === "ev") { this._wbD = { snap, ts: t }; if (this._wbFcD && this._wbFcLoad) this._wbFcLoad(true); }
    else if (m === "mu") this._muD = { d: snap, ts: t };
    else if (m === "wx") { this._wxsD = { d: snap, ts: t }; if (this._hsPoll) this._hsPoll(); }
    else if (m === "sf") { this._sfxD = { d: snap, ts: t }; if (this._grDirty) this._grDirty(); }
    else if (m === "dt") { this._tfD = { d: snap, ts: t }; if (this._tfRedraw) this._tfRedraw(); }
    else if (m === "sp") this._spD = { d: snap, ts: t };
  }
  _stDrSave() {
    const d = this._stDr; if (!d || this._stDrBusy) return;
    this._stDrBusy = true; this._stBar();
    if (d.loc) {  /* Grundmodule: bisheriger Speicherweg, aber erst jetzt */
      const p = this._mdSend();
      if (!p) { this._stDrBusy = false; this._stBar(); return; }
      p.then(() => { if (this._stDr === d) this._stDr = null; this._toast("Gespeichert"); })
        .catch(() => this._toast("Speichern fehlgeschlagen"))
        .finally(() => { this._stDrBusy = false; this._renderModal(); });
      return;
    }
    this._hass.callWS({ type: "fenster_heizung/settings_patch", modul: d.m, patch: d.p, basis: d.b })
      .then((r) => { if (this._stDr === d) this._stDr = null; this._stDrApply(d.m, r && r.snap); this._toast(r && r.geaendert && r.geaendert.length ? "Gespeichert" : "Gespeichert – es hat sich nichts geändert"); })
      .catch((e) => this._toast(e && e.code === "konflikt" ? `${e.message}. „Verwerfen“ lädt den aktuellen Stand.` : `Speichern fehlgeschlagen${e && e.message ? `: ${e.message}` : ""}`))
      .finally(() => { this._stDrBusy = false; this._renderModal(); });
  }
  _stDrDrop(quiet) {
    const d = this._stDr; this._stDr = null;
    if (d && d.m === "ev" && this._wbLoad) this._wbLoad(true);
    if (d && d.m === "mu" && this._muLoad) this._muLoad(true);
    const L = { wx: "_wxsLoad", sf: "_sfxLoad", dt: "_tfLoad", sp: "_spLoad" }[d && d.m]; if (L && this[L]) this[L](true);
    if (d && d.m === "md" && this._hass) {  /* gespeicherten Stand neu holen und übernehmen */
      this._hass.callWS({ type: "fenster_heizung/get_modules" }).then((x) => { if (x) { this._mdApply(x); this._renderModal(); if (!this._stDrMod()) this._render(); } }).catch(() => this._toast("Gespeicherter Stand konnte nicht geladen werden"));
    }
    if (!quiet) this._renderModal();
  }
  /* Verlassen der Seite mit offenen Änderungen: nicht still verwerfen, sondern auf die Leiste zeigen */
  _stDrGuard() {
    if (!this._stDrN() || !this._stDrMod()) return false;
    this._toast("Es gibt nicht gespeicherte Änderungen – bitte erst speichern oder verwerfen");
    const b = this.shadowRoot.querySelector("#stpage .stsave"); if (b) { b.classList.remove("pulse"); void b.offsetWidth; b.classList.add("pulse"); }
    return true;
  }
  /* aufgerufen bei jedem Neuaufbau: Seite auf anderem Weg verlassen (Sprung in ein Modul usw.) → Entwurf verwerfen und Bescheid geben */
  _stDrTidy() {
    if (this._stEmbWas && !this._stOpen && this._modal && this.constructor.ST_EMB[this._modal.type]) { this._modal = null; this._stEmbWas = false; this._renderModal0(); }
    if (this._stDr && !this._stDrMod()) { const n = this._stDrN(); this._stDrDrop(true); if (n) this._toast("Nicht gespeicherte Änderungen wurden verworfen"); }
  }

  /* ================= Einstellungen 3.0 (E5): Einfach / Experte =================
     Im Modus „Einfach“ blendet die Seite eines Moduls im Einstell-Menü die Bereiche aus, die man für den Alltag nicht braucht
     (Feinabstimmung, Diagnose, Sonderfälle). Erkannt werden sie an ihrer Zwischenüberschrift (.lsec); die Module selbst bleiben
     unverändert. Neue Installationen (noch kein Raum) starten mit „Einfach“, bestehende mit „Experte“. Gespeichert im Layout. */
  static ST_XP = {
    fh: ["Regelung im Detail", "Stufen am Gerät", "Kopfkarten-Hintergrund"],
    wwset: ["Vorzeichen prüfen", "Tagessummen für Woche, Monat und Jahr"],
    enset: ["Vorzeichen prüfen", "Tagessummen für Woche, Monat und Jahr"],
    gsset: ["Startempfehlung", "Darstellung"],
    evset: ["Phasenumschaltung", "Hausakku", "Teurer Strom"],
    wxset: ["Wetterstation (optional)", "Amtliche Warnungen", "Datenquellen", "Vorwarnung"],
    sfset: ["Batterie und Erreichbarkeit", "Prüf-Erinnerung"],
    tfset: ["Endpreis für Börsenpreise", "Zeitvariables Netzentgelt", "Daten prüfen", "Tarif-Check"],
    spset: ["Korrigierte Prognose", "Ansicht"],
    muset: ["Zustand der Quellen", "Nicht erkannt", "Titel testen", "Labs", "Diagnose", "Vorrat Säcke"],
  };
  _stMode() {
    const L = (this._cfg && this._cfg.layout) || {};
    if (L.stmode === "einfach" || L.stmode === "experte") return L.stmode;
    return (this._collect ? this._collect().length : 0) > 0 ? "experte" : "einfach";
  }
  /* beim ersten Öffnen festschreiben, sonst würde eine neue Installation mit dem ersten Raum still auf „Experte“ springen */
  _stModeFix() {
    const L = this._cfg && this._cfg.layout; if (!L || L.stmode || !this._cfgOk || !this._admin() || this._stModeT) return;
    this._stModeT = true; L.stmode = this._stMode(); if (this._saveLayout) this._saveLayout();
  }
  _stModeSet(m) { const L = this._cfg && this._cfg.layout; if (!L || (m !== "einfach" && m !== "experte")) return; L.stmode = m; this._stXpOnce = false; if (this._saveLayout) this._saveLayout(); }
  _stModeSw() {
    const m = this._stMode();
    return `<div class="stmode" role="group" aria-label="Einstellungen zeigen"><button class="${m === "einfach" ? "on" : ""}" data-act="stmode" data-k="einfach">Einfach</button><button class="${m === "experte" ? "on" : ""}" data-act="stmode" data-k="experte">Experte</button></div>`;
  }
  /* nach dem Füllen der Seite: Experten-Bereiche markieren und im Modus „Einfach“ ausblenden */
  _stXpApply(pg, type) {
    const T = this.constructor.ST_XP[type]; if (!T || !pg) return;
    const hide = this._stMode() === "einfach" && !this._stXpOnce; let n = 0;
    pg.querySelectorAll(".lsec").forEach((h) => {
      const t = (h.textContent || "").trim(); if (!T.some((x) => t.startsWith(x))) return;
      n++; h.classList.add("stxp");
      for (let e = h.nextElementSibling; e && !e.classList.contains("lsec") && !e.classList.contains("foot2") && !e.classList.contains("stsave"); e = e.nextElementSibling) e.classList.add("stxp");
    });
    pg.classList.toggle("easy", hide);
    if (!n) return;
    const sh = pg.querySelector(".sheet") || pg, ft = sh.querySelector(":scope > .foot2");
    (ft || sh).insertAdjacentHTML(ft ? "beforebegin" : "beforeend", hide
      ? `<button class="stxpb" data-act="stxpshow">${ic("sliders", 15)}<span><b>${n} ${n === 1 ? "Experten-Bereich" : "Experten-Bereiche"} ausgeblendet</b><small>Modus „Einfach“ · hier antippen zum Zeigen</small></span></button>`
      : this._stMode() === "einfach" ? `<button class="stxpb" data-act="stxphide">${ic("sliders", 15)}<span><b>Experten-Bereiche wieder ausblenden</b><small>gelb markiert</small></span></button>` : "");
  }
