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
    const m = { nichts: "Es leuchtet nichts auf.", nicht_jetzt: "Noch nicht.", falsch: "Das stimmt nicht.", aus: "Geheimes ist ausgeschaltet.", unbekannt: "Unbekannt.", falsch_vitrine: "Die Reihenfolge in der Vitrine stimmt noch nicht." };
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
    window.addEventListener("input", (ev) => { const t = ev.composedPath && ev.composedPath()[0]; if (!t || !t.classList || !t.classList.contains("lgnwi")) return; t.value = t.value.replace(/\D/g, "").slice(-1); const n = t.nextElementSibling; if (t.value && n && n.classList && n.classList.contains("lgnwi")) n.focus(); }, true);
    window.addEventListener("keydown", (ev) => { const t = ev.composedPath && ev.composedPath()[0]; if (ev.key === "Backspace" && t && t.classList && t.classList.contains("lgnwi") && !t.value) { const p = t.previousElementSibling; if (p && p.classList && p.classList.contains("lgnwi")) { p.focus(); p.value = ""; } } }, true);
    this._lgIdle = Date.now();
    ["pointerdown", "keydown", "scroll"].forEach((n) => window.addEventListener(n, () => { this._lgIdle = Date.now(); }, { passive: true, capture: true }));
    setInterval(() => { if (this._loOpen && Date.now() - this._lgIdle >= 600000) { this._lgIdle = Date.now(); this._lgEgg("geduld"); } }, 30000);
  }
  /* ---- n69: Bereich „Rätsel“ auf der Erfolge-Seite (über „Geheimes“): Weg, Eingabefelder und Zeiten je Kette.
     Zeigt nur Stand und Zeiten – nie Ziffern oder Lösungen. Ketten erscheinen nacheinander (Backend entscheidet). ---- */
  _lgNwDur(sec) { const s = Math.max(0, sec | 0); return s >= 86400 ? Math.ceil(s / 86400) + " Tage" : s >= 3600 ? Math.ceil(s / 3600) + " Std." : Math.max(1, Math.ceil(s / 60)) + " Min."; }
  _lgNwBoxes(g, n, k, label, btn) {
    const boxes = Array.from({ length: n }, () => `<input class="lgnwi" data-g="${g}" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="${esc(label)}">`).join("");
    return `<div class="lgnwl">${esc(label)}</div><div class="lgnwin">${boxes}<button class="btn2 pri" data-act="lgxnw" data-k="${k}" data-n="${n}">${esc(btn)}</button></div>`;
  }
  _lgNwGraph(S, narrow) {
    const C = { done: ["#16a36a", "#fff", "none"], now: ["#1e293b", "#fbbf24", "#fbbf24"], wait: ["#1e293b", "#a5b4fc", "#818cf8"], lock: ["#2a3440", "#64748b", "none"] };
    const nd = (x, y, id, lab, below, r) => { const c = C[S[id]] || C.lock, dash = S[id] === "wait" ? ' stroke-dasharray="4 3"' : "";
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[0]}" ${c[2] !== "none" ? `stroke="${c[2]}" stroke-width="2.6"${dash}` : ""}/><text x="${x}" y="${y + 5}" text-anchor="middle" font-weight="800" font-size="${narrow ? 11 : 15}" fill="${c[1]}">${id === "6" ? "★" : id === "1" ? "1" : id}</text>${lab ? `<text x="${x}" y="${below}" text-anchor="middle" font-size="${narrow ? 9 : 12}" fill="#cbd5e1">${esc(lab)}</text>` : ""}`; };
    const ln = (d, dash) => `<path d="${d}" fill="none" stroke="#475569" stroke-width="2.2"${dash ? ' stroke-dasharray="6 5"' : ""}/>`;
    if (narrow) {
      const xs = { "1": 16, "2a": 58, "2b": 100, "3": 150, "4": 200, "5": 250, "6": 300 };
      return `<svg viewBox="0 0 316 46" class="lgnwg" role="img" aria-label="Weg der Nachtwache">${ln("M16 23H300")}${Object.entries(xs).map(([id, x]) => nd(x, 23, id, "", 0, 11)).join("")}</svg>`;
    }
    return `<svg viewBox="0 0 640 160" class="lgnwg" role="img" aria-label="Weg der Nachtwache">${ln("M72 80C120 80 130 34 190 34C250 34 270 80 320 80")}${ln("M72 80C120 80 130 126 190 126C250 126 270 80 320 80", 1)}${ln("M356 80H424M460 80H528M564 80H592")}
      ${nd(54, 80, "1", "Mond", 120, 20)}${nd(190, 34, "2a", "Spur A", 8, 20)}${nd(190, 126, "2b", "Spur B", 160, 20)}${nd(338, 80, "3", "Siegel", 120, 20)}${nd(442, 80, "4", "Schlüssel", 120, 20)}${nd(546, 80, "5", "Code", 120, 20)}${nd(610, 80, "6", "", 0, 17)}</svg>`;
  }
  _lgNwR1(R, narrow) {
    const Z = R.zeiten || {}, S = R.schritte || {}, nm = this._lgNwMsg ? `<small class="lgwarn">${esc(this._lgNwMsg)}</small>` : "";
    let act = "", cap = "";
    if (R.siegel) act = this._lgNwBoxes("siegel", 3, "siegel", "Siegel: drei Ziffern aus dem Protokoll (Diagnose)", "Versiegeln");
    else if (R.versiegelt) cap = "Das Siegel ruht. Es öffnet sich am Tag danach.";
    else if (R.offen && !R.schluessel) act = this._lgNwBoxes("schluessel", 1, "schluessel", R.spitzen != null ? `Das Siegel zeigt ${R.spitzen} Spitzen. Gib die Zahl ein.` : "Das Siegel spricht nur in tiefer Nacht (0–5 Uhr).", "Eingeben");
    else if (R.tastatur) act = this._lgNwBoxes("code", 6, "code", "Code: sechs Ziffern (Spur A und Spur B)", "Öffnen") + (R.hinweis_in === 0 && !R.hinweis_b ? `<div class="gbtns"><button class="btn2" data-act="lgxnw" data-k="hinweis">Hinweis zeigen</button></div>` : "");
    else if (!S["2a"] || S["2a"] !== "done") cap = Z.a_in ? `Das Haus beobachtet die Nacht. Spur A steht in etwa ${this._lgNwDur(Z.a_in)} im Protokoll (Diagnose).` : "Das Haus beobachtet die Nacht. Schau ins Protokoll (Diagnose).";
    const b = Z.b_tage == null ? "Spur B steht im Protokoll (Diagnose)." : Z.b_tage === 0 ? "Spur B: heute Nacht möglich (22–5 Uhr, solange der Mond zunimmt)." : `Spur B ist erst bei zunehmendem Mond lesbar, nächstes Fenster in ${Z.b_tage} ${Z.b_tage === 1 ? "Tag" : "Tagen"}.`;
    const sp = R.sperre ? `Gesperrt – noch ${this._lgNwDur(R.sperre)}` : "";
    const rows = [["Nächster Versuch", R.sperre ? `in ${this._lgNwDur(R.sperre)}` : "jetzt", R.sperre ? "" : " ok", "nach einem Fehler: 1 Min. · 1 Std. · 24 Std."],
      ["Spur A", S["2a"] === "done" ? "im Protokoll" : Z.a_in ? `in ${this._lgNwDur(Z.a_in)}` : "–", S["2a"] === "done" ? " ok" : "", "6 Std. nach dem Mond"],
      ["Spur B", Z.b_tage == null ? "im Protokoll" : Z.b_tage === 0 ? "heute Nacht" : `in ${Z.b_tage} ${Z.b_tage === 1 ? "Tag" : "Tagen"}`, Z.b_tage == null ? " ok" : "", "nachts bei zunehmendem Mond"],
      ["Siegel", S["3"] === "done" ? (R.offen ? "offen" : "ruht bis morgen") : S["3"] === "now" ? "wartet auf Spur A" : "–", "", "öffnet am Tag nach dem Versiegeln"],
      ["Hinweis auf B", R.hinweis_in == null ? "gesperrt" : R.hinweis_in === 0 ? "jetzt" : `in ${this._lgNwDur(R.hinweis_in)}`, R.hinweis_in === 0 ? " ok" : "", "24 Std. nach dem Schlüssel"]]
      .map(([n, v, c, t]) => `<div class="lgnwr"><span><b>${esc(n)}</b><small>${esc(t)}</small></span><em class="${c.trim()}">${esc(v)}</em></div>`).join("");
    return `<div class="lgnwc"><div class="lgt lgnw" style="--c:#818cf8"><h4>${this._gx("moon", 16)} Nachtwache <small class="mut">Teil ${R.teile} von ${R.von}</small></h4>${this._lgNwGraph(S, narrow)}${act}<small class="lgnwcap">${esc(cap ? cap + " " : "")}${esc(b)}</small>${sp ? `<small class="lgwarn">${esc(sp)}</small>` : ""}${nm}</div>
      <div class="lgt lgnwz" style="--c:#818cf8"><h4>⏳ Zeit</h4>${rows}</div></div>`;
  }
  /* Logbuch (R2): Eingabe nur im letzten Teil, Hinweise gestaffelt (nach 24 h und 72 h), Notizen aus den Funden */
  _lgR2Teile(k, breit) {
    const fz = (k.fz || []).length ? `<small class="mut" style="display:block;margin-top:6px">Im Logbuch notiert: ${k.fz.map((x) => `<b style="letter-spacing:.12em">${esc(x)}</b>`).join(" · ")}</small>` : "";
    let inp = "";
    if (k.eingabe && k.frei) {
      const h = k.hinweis_n >= 2 ? "" : k.hinweis_in === 0 ? `<button class="btn2" data-act="lgxkt" data-k="r2" data-a="hinweis">Hinweis ${(k.hinweis_n || 0) + 1} von 2</button>` : "";
      const wt = k.hinweis_in > 0 ? `<small class="mut" style="display:block;margin-top:6px">Hinweis ${(k.hinweis_n || 0) + 1} von 2 in ${this._lgNwDur(k.hinweis_in)}</small>` : "";
      const row = `<div class="lgrin"><input id="lgk-r2" maxlength="24" autocomplete="off" placeholder="Das fehlende Wort" aria-label="Das fehlende Wort" style="letter-spacing:.1em;font-size:1rem"><button class="btn2 pri" data-act="lgxkt" data-k="r2" data-a="antwort">Senden</button>${breit ? "" : h}</div>`;
      inp = row + (breit && h ? `<div class="gbtns">${h}</div>` : "") + wt;
    }
    return { fz, inp };
  }
  _lgNwKette(k) {
    const N = { r2: ["Logbuch", "report", "#fbbf24"], r3: ["Schatzkarte", "roadmap", "#2dd4bf"], r4: ["Die Lange Reise", "star", "#f472b6"] }, [name, ico, col] = N[k.kette] || ["Rätsel", "star", "#818cf8"];
    if (k.fertig && !(k.zweige && k.zweige.length)) return `<div class="lgnwdone" style="--c:${col}">${this._gx(ico, 16)} <b>${esc(name)}</b> <small class="mut">gelöst</small>${k.schluss ? `<small class="mut" style="display:block;flex-basis:100%">${esc(k.schluss)}</small>` : ""}</div>`;
    const von = k.von || 1, cur = Math.min(k.teil, von - 1), dots = k.kette === "r3" ? "" : `<svg viewBox="0 0 ${von * 30} 24" class="lgnwdots" aria-hidden="true">${Array.from({ length: von }, (_, i) => `<circle cx="${12 + i * 30}" cy="12" r="9" fill="${i < k.teil ? "#16a36a" : "#2a3440"}" ${i === cur && !k.fertig ? `stroke="${col}" stroke-width="2.4"` : ""}/>`).join("")}</svg>`;
    const zw = (k.zweige || []).map((z) => `<div class="lgli"><span><span>Weg: ${esc(z.name)}</span><small>${esc(z.hinweis)}</small></span></div>`).join("");
    const msg = this._lgKetMsg && this._lgKetMsg[k.kette] ? `<small class="lgwarn">${esc(this._lgKetMsg[k.kette])}</small>` : "";
    const frei = k.kette === "r3" ? true : k.frei, sp = k.sperre ? `<small class="lgwarn">Gesperrt – noch ${this._lgNwDur(k.sperre)}</small>` : "";
    const R2 = k.kette === "r2" ? this._lgR2Teile(k, false) : null;
    const inp = R2 ? R2.inp : frei ? `<div class="lgrin"><input id="lgk-${k.kette}" maxlength="24" autocomplete="off" placeholder="Antwort" aria-label="Antwort" style="letter-spacing:.1em;font-size:1rem"><button class="btn2 pri" data-act="lgxkt" data-k="${k.kette}" data-a="antwort">Senden</button>${k.kette !== "r3" ? `<button class="btn2" data-act="lgxkt" data-k="${k.kette}" data-a="hinweis">Hinweis</button>` : ""}</div>` : "";
    const wt = k.kette === "r4" && k.tag ? `<small class="mut">Tag ${k.tag} von 7${k.warte ? " · nächster Stern in " + this._lgNwDur(k.warte) : ""}</small>` : k.warte ? `<small class="mut">Nächster Teil in ${this._lgNwDur(k.warte)}</small>` : k.kette === "r3" ? `<small class="mut">Neue Karte jeden Samstag um 8 Uhr.</small>` : "";
    const tst = k.kette === "r4" && !k.tag && this._spnS().state === "dev" ? `<div class="lgrin"><button class="btn2" data-act="lgxkt" data-k="r4" data-a="start">Test: Reise jetzt starten</button></div>` : "";
    return `<div class="lgt lgnw" style="--c:${col}"><h4>${this._gx(ico, 16)} ${esc(name)} <small class="mut">${k.kette === "r3" ? "" : "Teil " + Math.min(k.teil + 1, von) + " von " + von}</small></h4>${dots}<div class="lgli"><span><span>${esc(k.text || "")}</span>${wt}${R2 ? R2.fz : ""}</span></div>${zw}${tst}${inp}${msg}${sp}</div>`;
  }
  _lgRaetselBereich(D) {
    if (!D || !D.geheim || !D.geheim.an) return "";
    const R = D.raetsel, K = D.ketten || [], narrow = !!this._narrow;
    if (!R && !K.length) return "";
    const r1 = R ? (R.fertig ? `<div class="lgnwdone" style="--c:#818cf8">${this._gx("moon", 16)} <b>Nachtwache</b> <small class="mut">gelöst</small></div>` : this._lgNwR1(R, narrow)) : "";
    return `<div class="lgnwb"><div class="lgqh"><h4>Rätsel</h4></div>${r1}${K.map((k) => this._lgNwKette(k)).join("")}</div>`;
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
      const R2 = k.kette === "r2" ? this._lgR2Teile(k, true) : null;
      const inp = R2 ? R2.inp : frei ? `<div class="lgrin"><input id="lgk-${k.kette}" maxlength="24" autocomplete="off" aria-label="Antwort" style="letter-spacing:.1em;font-size:1rem"><button class="btn2 pri" data-act="lgxkt" data-k="${k.kette}" data-a="antwort">Senden</button></div>${k.kette !== "r3" ? `<div class="gbtns"><button class="btn2" data-act="lgxkt" data-k="${k.kette}" data-a="hinweis">Hinweis (erster Buchstabe)</button></div>` : ""}` : "";
      return `<div class="lgt" style="--c:#818cf8"><h4>${this._gx(ico, 16)} ${name} <small class="mut">${k.kette === "r3" ? "" : Math.min(k.teil + 1, k.von) + " von " + k.von}</small></h4><div class="lgli"><span><span>${esc(k.text || "")}</span>${k.warte ? `<small class="mut">in ${k.warte >= 3600 ? Math.ceil(k.warte / 3600) + " Std." : Math.ceil(k.warte / 60) + " Min."}</small>` : ""}${R2 ? R2.fz : ""}</span></div>${zw}${inp}${msg}${sp}</div>`;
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
        this._lgKetMsg = { ...(this._lgKetMsg || {}), [kk]: r.code === "hinweis" ? (r.text || "Der erste Buchstabe: " + r.buchstabe) : r.ok ? "" : this._lgRaetselMsg(r) };
        if (r.ok && (r.neu || []).length) this._toast("✦ Etwas Geheimes gefunden"); else if (r.ok && r.code === "geloest") this._toast("✦ Gelöst");
        this._lgErfLoad(false);
      }).catch(() => { /* egal */ });
      return true;
    }
    if (a === "lgxprev") {   /* Logbuch Teil 2→3: Vorschau im Kopf antippen, wenn der Verlauf stimmt */
      const k = ((this._lgErf && this._lgErf.ketten) || []).find((x) => x.kette === "r2" && !x.fertig && x.teil === 1);
      if (!k) return true;
      this._hass.callWS({ type: "fenster_heizung/raetsel_kette", kette: "r2", aktion: "farbe", wert: String(b.dataset.g || "") }).then((r) => {
        if (r.ok) { this._toast("✦ Im Verlauf leuchtet etwas auf – im Logbuch notiert"); this._fundD = {}; this._lgErfLoad(false); this._render(); }
      }).catch(() => { /* egal */ });
      return true;
    }
    if (a === "lgxfund") {
      const ak = b.dataset.a;
      if (ak === "stern") { const l = b.dataset.l, q = this._sternSeq || (this._sternSeq = []); if (!q.includes(l)) q.push(l); this._render(); return true; }
      if (ak === "sternreset") { this._sternSeq = []; this._render(); return true; }
      const kk = b.dataset.k, i = this.shadowRoot.getElementById("lgf-" + ak), v = ak === "sternsend" ? (this._sternSeq || []).join("") : i ? i.value.trim() : "";
      if (!v && !["vitrine", "bild", "notiz"].includes(ak)) return true;
      this._hass.callWS({ type: "fenster_heizung/raetsel_kette", kette: kk, aktion: ["support", "vitrine", "bild", "notiz"].includes(ak) ? ak : "antwort", wert: v }).then((r) => {
        this._fundMsg = r.ok ? "" : this._lgRaetselMsg(r); this._sternSeq = []; this._fundD = {};
        if (r.ok && r.code === "bild") this._toast("Das Bild entsteht – die Zeile am Rand ist erst morgen lesbar");
        else if (r.ok && r.code === "notiz") this._toast("✦ Im Logbuch notiert");
        else if (r.ok && r.code === "antwort") this._toast("✦ Der Support antwortet");
        if (r.ok && (r.neu || []).length) this._toast("✦ Etwas Geheimes gefunden"); else if (r.ok && r.code === "geloest") this._toast("✦ Gelöst");
        this._lgErfLoad(false); this._render();
      }).catch(() => { /* egal */ });
      return true;
    }
    if (a === "lgxnw") {
      const k = b.dataset.k, n = Number(b.dataset.n || 1), v = Array.from(this.shadowRoot.querySelectorAll(`.lgnwi[data-g="${k}"]`)).map((i) => i.value).join("");
      if (k === "hinweis") { this._lgRa("hinweis").then((r) => { this._lgNwMsg = r.ok ? "Die letzten drei Ziffern: " + r.b : this._lgRaetselMsg(r); this._render(); }); return true; }
      if (v.length < n) return true;
      this._lgRa(k, v).then((r) => { this._lgNwMsg = r.ok ? "" : this._lgRaetselMsg(r); if (r.code === "geloest") this._toast("✦ Nachtwache gelöst"); else if (r.ok) this._toast(r.code === "versiegelt" ? "Versiegelt" : "Das Siegel öffnet etwas"); this._render(); });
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
  /* ---- Rätselketten: Fundstücke an den Orten (n71) ----
     Der Kern sagt, was an einem Ort liegt; die Seite zeigt es nur. Eingefügt wird nach jedem Aufbau, so muss keine Seite etwas wissen. */
  _fundOrt() {
    if (this._stOpen || this._igOpen || this._labOpen) return "";
    if (this._loOpen) return { start: "start", neu: "neu", extras: "extras", support: "support", erfolge: "erfolge", look: "aussehen", bilder: "bilder", konto: "konto", mitreden: "mitreden" }[this._lgPg()] || "";
    return { fh: "m_wp", en: "m_pv", ev: "m_auto", gr: "grundriss" }[this._mdActive && this._mdActive()] || "";
  }
  _fundLoad(ort) {
    const E = this._lgErf;
    if (!ort || !this._hass || !E || !(E.ketten || []).length) return;
    const F = this._fundD || (this._fundD = {}), t = F[ort] || { t: 0, v: [], busy: false };
    F[ort] = t;
    if (t.busy || Date.now() - t.t < 45000) return;
    t.busy = true;
    this._hass.callWS({ type: "fenster_heizung/raetsel_fund", ort }).then((r) => {
      const v = (r && r.funde) || [], neu = JSON.stringify(v) !== JSON.stringify(t.v);
      t.v = v; t.t = Date.now(); t.busy = false;
      if (neu && this._fundOrt() === ort) this._render();
    }).catch(() => { t.t = Date.now(); t.busy = false; });
  }
  _fundItem(f) {
    const hd = `<small>✦ ${esc(f.name)} · Fundstück</small>`;
    if (f.art === "eingabe") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><div class="lgrin"><input id="lgf-${esc(f.aktion)}" maxlength="24" autocomplete="off" aria-label="Wort" style="letter-spacing:.1em;font-size:1rem"><button class="btn2 pri" data-act="lgxfund" data-a="${esc(f.aktion)}" data-k="${esc(f.kette)}">Senden</button></div></div>`;
    if (f.art === "bild") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><div class="lgrin"><button class="btn2 pri" data-act="lgxfund" data-a="bild" data-k="${esc(f.kette)}">Vorschau erzeugen</button></div></div>`;
    if (f.art === "bildzeile") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><svg viewBox="0 0 200 84" class="lgfp" aria-hidden="true"><rect x="1" y="1" width="198" height="82" rx="8" fill="#1a2129" stroke="#818cf8" stroke-width="2"/><rect x="12" y="12" width="176" height="46" rx="4" fill="#10161c" stroke="#2a3440"/><circle cx="52" cy="38" r="12" fill="#fbbf24" opacity=".85"/><path d="M92 50 l22 -22 l18 16 l14 -12 l22 18z" fill="#2dd4bf" opacity=".7"/><text x="100" y="73" text-anchor="middle" fill="#a78bfa" font-size="9.5" font-weight="700" letter-spacing="3">${esc(f.zeile)}</text></svg><div class="lgrin"><button class="btn2 pri" data-act="lgxfund" data-a="notiz" data-k="${esc(f.kette)}">Zeile ins Logbuch schreiben</button></div></div>`;
    if (f.art === "notiz") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><small class="lgfn">¹ Zustand „wartet“: <b style="letter-spacing:.14em">${esc(f.zeile)}</b></small><div class="lgrin"><button class="btn2 pri" data-act="lgxfund" data-a="notiz" data-k="${esc(f.kette)}">Fußnote ins Logbuch schreiben</button></div></div>`;
    if (f.art === "vitrine") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><div class="lgrin"><button class="btn2 pri" data-act="lgxfund" data-a="vitrine" data-k="${esc(f.kette)}">Reihenfolge prüfen</button></div></div>`;
    if (f.art === "flacker") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><div class="lgfl">${(f.teile || []).map((x, i) => `<b style="animation-delay:${i}s">${esc(x)}</b>`).join("")}</div></div>`;
    if (f.art === "versteckt") return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><svg viewBox="0 0 200 70" class="lgfp" aria-hidden="true"><rect width="200" height="70" rx="8" fill="#1a2129" stroke="#2a3440"/><text x="12" y="26" fill="#e6edf3" font-size="11" font-weight="700">Mein Jahr</text><text x="12" y="44" fill="#9aa7b4" font-size="7">Erfolge · Sonne · Wärme</text><text x="150" y="63" fill="#818cf8" font-size="5" opacity=".28">${esc(f.versteckt)}</text></svg></div>`;
    if (f.art === "sterne") {
      const P = [[18, 62], [48, 30], [84, 52], [116, 20], [146, 48], [172, 70], [186, 28]], L = f.buchstaben || [], q = this._sternSeq || [];
      const pos = Object.fromEntries(L.map((l, i) => [l, P[i % 7]])), lines = q.slice(1).map((l, i) => `<line x1="${pos[q[i]][0]}" y1="${pos[q[i]][1]}" x2="${pos[l][0]}" y2="${pos[l][1]}" stroke="#fbbf24" stroke-width="1.6"/>`).join("");
      const dots = L.map((l) => `<g data-act="lgxfund" data-a="stern" data-l="${esc(l)}" style="cursor:pointer"><circle cx="${pos[l][0]}" cy="${pos[l][1]}" r="9" fill="${q.includes(l) ? "#fbbf24" : "#2a3440"}"/><text x="${pos[l][0]}" y="${pos[l][1] + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="${q.includes(l) ? "#10161c" : "#e6edf3"}">${esc(l)}</text></g>`).join("");
      return `<div class="lgfd">${hd}<span>${esc(f.text)}</span><svg viewBox="0 0 200 90" class="lgfp" role="group" aria-label="Sieben Sterne">${lines}${dots}</svg><div class="lgrin"><button class="btn2" data-act="lgxfund" data-a="sternreset">Neu beginnen</button><button class="btn2 pri" data-act="lgxfund" data-a="sternsend" data-k="${esc(f.kette)}" ${q.length === L.length ? "" : "disabled"}>Verbinden (${q.length}/${L.length})</button></div></div>`;
    }
    return `<div class="lgfd">${hd}<span>${esc(f.text)}</span></div>`;
  }
  _fundApply(sr) {
    try {
      const ort = this._fundOrt(); if (!sr || !ort) return;
      this._fundLoad(ort);
      const t = this._fundD && this._fundD[ort]; if (!t || !t.v.length) return;
      const host = this._loOpen ? sr.querySelector(".lgpg") : sr.getElementById("main"); if (!host || host.querySelector(".lgfund")) return;
      const box = document.createElement("div"); box.className = "lgfund";
      box.innerHTML = t.v.map((f) => this._fundItem(f)).join("") + (this._fundMsg ? `<small class="lgwarn">${esc(this._fundMsg)}</small>` : "");
      host.insertBefore(box, host.firstChild);
    } catch (_) { /* ein Fundstück darf nie die Seite stören */ }
  }
