  /* ================= Sponsor-Lounge 2.0 · Stufe L5: Geheimes & Rätsel (Rätselkette „Nachtwache“, Easter Eggs) =================
     Die Lösungen stehen nur im Backend. Die Oberfläche zeigt nur den Stand und schickt Eingaben dorthin. */
  /* Zähler für Erfolge (nicht geheim): einmal je Tag und Gerätetyp, Stile und Stimmen einzeln – ohne Abruf, nur melden */
  _lgCount(art) { if (this._hass) this._hass.callWS({ type: "fenster_heizung/erfolge_ereignis", art }).catch(() => { /* egal */ }); }
  _lgGeraet() {
    const d = new Date().toISOString().slice(0, 10); if (this._lgGD === d) return; this._lgGD = d;
    if (this._narrow) this._lgCount("handy");
    if (this._tmOn && this._tmOn()) this._lgCount("tablet");
  }
  _lgGeheimAn() { const D = this._lgErf; return !!(D && D.geheim && D.geheim.an); }
  /* Karte „Geheimes“ auf der Erfolge-Seite: nur Zähler und Gefundenes – Ungefundenes bleibt verborgen */
  _lgGeheimCard(D) {
    const G = D.geheim; if (!G || !G.an) return "";
    const rows = G.liste.map((g) => `<div class="lger lgsec"><span class="lgsecp">${this._lgPlaque(g.tier || "x", this._gx(g.icon, 40, { on: true, lvl: 80 }), 44, {})}</span><span class="n"><b>${esc(g.name)}</b><small>${esc(g.text)}</small><small class="mut">gefunden am ${esc(this._spnDate(g.am))}</small></span></div>`).join("");
    return `<div class="lgt lgsecc" style="--c:#818cf8"><h4>${this._gx("moon", 16)} Geheimes <small class="mut">${G.gefunden} von ${G.gesamt} gefunden</small></h4>${rows || `<div class="mut sm">Noch nichts gefunden. Manches zeigt sich nur zu besonderer Zeit, an besonderen Orten oder nach besonderen Tipps.</div>`}</div>`;
  }
  /* Mond auf der Startseite: unscheinbar; tippen nur nachts wirkt, und erst mit offenem Schlüssel öffnet er die Tastatur */
  _lgMond() {
    if (!this._lgGeheimAn()) return "";
    const R = this._lgErf && this._lgErf.raetsel, key = R && R.tastatur;
    return `<div class="lgmondz"><button class="lgmond${key ? " on" : ""}" data-act="lgxmond" aria-label="Mond">${this._gx("moon", 22, { on: !!key, lvl: 60 })}</button></div>`;
  }
  _lgRaetselMsg(r) {
    const m = { nicht_jetzt: "Noch nicht.", falsch: "Das stimmt nicht.", aus: "Geheimes ist ausgeschaltet.", unbekannt: "Unbekannt." };
    if (r.code === "sperre" || (r.code === "falsch" && r.sperre)) { const s = r.sperre || 60; return "Falsch. Bitte warte " + (s >= 3600 ? Math.ceil(s / 3600) + " Std." : Math.ceil(s / 60) + " Min.") + "."; }
    return m[r.code] || "";
  }
  _lgRa(aktion, wert) {
    if (!this._hass) return Promise.resolve({ ok: false, code: "nicht_jetzt" });
    return this._hass.callWS({ type: "fenster_heizung/raetsel", aktion, wert: wert || "" }).then((r) => { this._lgErfLoad(false); return r; }).catch(() => ({ ok: false, code: "nicht_jetzt" }));
  }
  _lgEgg(art) {
    if (!this._hass || !this._lgGeheimAn()) return;
    this._hass.callWS({ type: "fenster_heizung/erfolge_ereignis", art }).then((r) => { if (r && r.neu && r.neu.length) { this._toast("✦ Etwas Geheimes gefunden"); this._lgErfLoad(false); } }).catch(() => { /* egal */ });
  }
  /* Tipp-Zähler (Logo 7×, Krone 10×) und Tastenfolge; Geduld: 10 Minuten offen ohne Tipp */
  _lgTap(k, n) {
    const t = Date.now(), e = this._lgTapS && this._lgTapS.k === k && t - this._lgTapS.t < 2500 ? this._lgTapS : { k, n: 0 };
    e.n++; e.t = t; this._lgTapS = e;
    if (e.n >= n) { this._lgTapS = null; this._lgEgg(k); }
  }
  _lgEggInit() {
    if (this._lgEggOn) return; this._lgEggOn = true;
    const KON = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]; let pos = 0;
    window.addEventListener("keydown", (ev) => { if (!this._loOpen) { pos = 0; return; } const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; pos = key === KON[pos] ? pos + 1 : (key === KON[0] ? 1 : 0); if (pos === KON.length) { pos = 0; this._lgEgg("konami"); } });
    this._lgIdle = Date.now();
    ["pointerdown", "keydown", "scroll"].forEach((n) => window.addEventListener(n, () => { this._lgIdle = Date.now(); }, { passive: true, capture: true }));
    setInterval(() => { if (this._loOpen && Date.now() - this._lgIdle >= 600000) { this._lgIdle = Date.now(); this._lgEgg("geduld"); } }, 30000);
  }
  /* Siegel-Karte im Konto: nur sichtbar, wenn die Kette begonnen wurde */
  _lgSiegel() {
    const R = this._lgErf && this._lgErf.raetsel; if (!R || R.fertig) return "";
    let body = "";
    if (R.siegel) body = `<div class="lgli"><span><span>Ein Siegel</span><small>Es verlangt drei Ziffern, die das Haus in der Nacht aufgeschrieben hat.</small></span></div><div class="lgrin"><input id="lgr-in" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Drei Ziffern"><button class="btn2 pri" data-act="lgxsieg" data-k="siegel">Versiegeln</button></div>`;
    else if (R.versiegelt) body = `<div class="lgli"><span><span>Das Siegel ruht</span><small>Es öffnet sich am Tag danach.</small></span></div>`;
    else if (R.offen && !R.schluessel) body = R.spitzen != null
      ? `<div class="lgli"><span><span>Das Siegel ist offen</span><small>Es zeigt ${R.spitzen} Spitzen. Die Zahl öffnet etwas.</small></span></div><div class="lgrin"><input id="lgr-in" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Zahl"><button class="btn2 pri" data-act="lgxsieg" data-k="schluessel">Eingeben</button></div>`
      : `<div class="lgli"><span><span>Das Siegel ist offen</span><small>Es spricht nur in tiefer Nacht.</small></span></div><div class="lgrin"><input id="lgr-in" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Zahl"><button class="btn2 pri" data-act="lgxsieg" data-k="schluessel">Eingeben</button></div>`;
    else if (R.schluessel) body = `<div class="lgli"><span><span>Der Schlüssel ist gefunden</span><small>Am Mond auf der Startseite geht es weiter.</small></span></div>`;
    else body = `<div class="lgli"><span><span>Etwas wurde beobachtet</span><small>Schau ins Protokoll unter Diagnose.</small></span></div>`;
    return `<div class="lgt lgsiegel" style="--c:#818cf8"><h4>${this._gx("moon", 16)} Siegel</h4>${body}${R.sperre ? `<small class="lgwarn">Gesperrt – bitte etwas warten.</small>` : ""}</div>`;
  }
  /* Ketten R2–R4: nur der Hinweis der aktuellen Aufgabe, ein Eingabefeld, bei R2 und R4 ein Hinweis-Knopf (erster Buchstabe) */
  _lgKetten() {
    const K = this._lgErf && this._lgErf.ketten; if (!K || !K.length) return "";
    const N = { r2: ["Logbuch", "report"], r3: ["Schatzkarte", "roadmap"], r4: ["Die Lange Reise", "star"] };
    return K.map((k) => {
      const [name, ico] = N[k.kette];
      if (k.fertig && !(k.zweige && k.zweige.length)) return `<div class="lgt" style="--c:#818cf8"><h4>${this._gx(ico, 16)} ${name}</h4><div class="lgli"><span><span>Gelöst</span><small>Danke fürs Miträtseln.</small></span></div></div>`;
      const sp = k.sperre ? `<small class="lgwarn">Gesperrt – bitte etwas warten.</small>` : "";
      const zw = (k.zweige || []).map((z) => `<div class="lgli"><span><span>Weg: ${esc(z.name)}</span><small>${esc(z.hinweis)}</small></span></div>`).join("");
      const msg = this._lgKetMsg && this._lgKetMsg[k.kette] ? `<small class="lgwarn">${esc(this._lgKetMsg[k.kette])}</small>` : "";
      const frei = k.kette === "r3" ? true : k.frei;
      const inp = frei ? `<div class="lgrin"><input id="lgk-${k.kette}" maxlength="24" autocomplete="off" aria-label="Antwort" style="letter-spacing:.1em;font-size:1rem"><button class="btn2 pri" data-act="lgxkt" data-k="${k.kette}" data-a="antwort">Senden</button></div>${k.kette !== "r3" ? `<div class="gbtns"><button class="btn2" data-act="lgxkt" data-k="${k.kette}" data-a="hinweis">Hinweis (erster Buchstabe)</button></div>` : ""}` : "";
      return `<div class="lgt" style="--c:#818cf8"><h4>${this._gx(ico, 16)} ${name} <small class="mut">${k.kette === "r3" ? "" : Math.min(k.teil + 1, k.von) + " von " + k.von}</small></h4><div class="lgli"><span><span>${esc(k.text || "")}</span>${k.warte ? `<small class="mut">in ${k.warte >= 3600 ? Math.ceil(k.warte / 3600) + " Std." : Math.ceil(k.warte / 60) + " Min."}</small>` : ""}</span></div>${zw}${inp}${msg}${sp}</div>`;
    }).join("");
  }
  _lgKeysModal() {
    const R = (this._lgErf && this._lgErf.raetsel) || {}, msg = this._lgKMsg ? `<p class="lgwarn">${esc(this._lgKMsg)}</p>` : "";
    const hint = R.hinweis_b ? `<p class="mut sm">Der Hinweis wurde schon einmal gezeigt.</p>` : R.hinweis_in === 0 ? `<div class="gbtns"><button class="btn2" data-act="lgxkey" data-k="hinweis">Hinweis zeigen</button></div>` : "";
    return ["Der Mond", `<div class="lgpop"><p>Sechs Ziffern. Das Haus weiß, welche.</p><div class="lgrin"><input id="lgr-in" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Sechs Ziffern"><button class="btn2 pri" data-act="lgxkey" data-k="code">Öffnen</button></div>${msg}${hint}</div>`];
  }
  _lgEggModal() {
    const m = this._modal;
    if (m.type === "lgkeys") return this._lgKeysModal();
    return ["Lichtmuster", `<div class="lgpop"><div class="lgpopt">${this._gx("moon", 72, { on: true, lvl: 80 })}<p>Der Mond zeigt ein Lichtmuster. Das Haus hat es gesehen – und beobachtet jetzt die Nacht.</p></div><p class="mut sm">Schau morgen früh ins Protokoll (Diagnose).</p></div>`];
  }
  _lg5Act(a, b) {
    if (a === "lgxkt") {
      const kk = b.dataset.k, i = this.shadowRoot.getElementById("lgk-" + kk), v = i ? i.value.trim() : "", ak = b.dataset.a;
      if (ak === "antwort" && !v) return true;
      this._hass.callWS({ type: "fenster_heizung/raetsel_kette", kette: kk, aktion: ak, wert: v }).then((r) => {
        this._lgKetMsg = { ...(this._lgKetMsg || {}), [kk]: r.code === "hinweis" ? "Der erste Buchstabe: " + r.buchstabe : r.ok ? "" : this._lgRaetselMsg(r) };
        if (r.ok && (r.neu || []).length) this._toast("✦ Etwas Geheimes gefunden"); else if (r.ok && r.code === "geloest") this._toast("✦ Gelöst");
        this._lgErfLoad(false);
      }).catch(() => { /* egal */ });
      return true;
    }
    if (a === "lgxegg") { const k = b.dataset.k; if (k === "logo7") this._lgTap("logo7", 7); else if (k === "krone10") this._lgTap("krone10", 10); else if (k === "emb") { this._lgEmbI = ((this._lgEmbI == null ? 0 : this._lgEmbI) + 1) % 6; (this._lgEmbS = this._lgEmbS || new Set()).add(this._lgEmbI); if (this._lgEmbS.size >= 6) { this._lgEmbS = new Set(); this._lgEgg("embleme6"); } this._render(); } return true; }
    if (a === "lgxmond") {
      const R = this._lgErf && this._lgErf.raetsel;
      if (R && R.tastatur) { this._lgKMsg = ""; this._modal = { type: "lgkeys" }; this._renderModal(); return true; }
      this._lgRa("mond").then((r) => { if (r.code === "muster") { this._modal = { type: "lgmond" }; this._renderModal(); } else if (r.code !== "schon") this._toast(r.code === "nicht_jetzt" ? "Der Mond schweigt." : this._lgRaetselMsg(r)); });
      return true;
    }
    if (a === "lgxsieg") {
      const i = this.shadowRoot.getElementById("lgr-in"), v = i ? i.value.trim() : ""; if (!v) return true;
      this._lgRa(b.dataset.k, v).then((r) => { this._toast(r.ok ? (r.code === "versiegelt" ? "Versiegelt" : "Das Siegel öffnet etwas") : this._lgRaetselMsg(r)); this._render(); });
      return true;
    }
    if (a === "lgxkey") {
      const i = this.shadowRoot.getElementById("lgr-in"), v = i ? i.value.trim() : "";
      if (b.dataset.k === "hinweis") { this._lgRa("hinweis").then((r) => { this._lgKMsg = r.ok ? "Die letzten drei Ziffern: " + r.b : this._lgRaetselMsg(r); this._renderModal(); }); return true; }
      if (!v) return true;
      this._lgRa("code", v).then((r) => { if (r.code === "geloest") { this._modal = null; this._renderModal(); this._toast("✦ Nachtwache gelöst"); } else { this._lgKMsg = this._lgRaetselMsg(r); this._renderModal(); } });
      return true;
    }
    return false;
  }
