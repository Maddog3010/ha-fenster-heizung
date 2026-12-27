  /* ================= Fehler-Statistik Build 1: Fehlerprotokoll (lokal) =================
     Programmfehler aus Backend, Befehlen und Oberfläche – bereinigt, zusammengefasst, 30 Tage. Einstellungen › System › Programmfehler (12cy6), Zustimmung unter Daten & Umfragen.
     Die Oberfläche meldet fehlgeschlagene Befehle (Schema-Fehler wie „expected str at 'id'“, unbekannte Befehle, unerwartete Fehler)
     und eigene Anzeigefehler an fenster_heizung/err_report. In Build 1 wird nichts versendet. */
  _errWrap(h) {
    /* 2026.11.4.8: Das hass-Objekt von Home Assistant wird nicht mehr verändert. Vorher legten wir unseren Umschlag direkt um
       dessen callWS; Home Assistant kopiert das Objekt bei jeder Änderung ({ ...hass }), und so konnten sich Umschläge ineinander
       stapeln, bis ein Befehl mit „RangeError: Maximum call stack size exceeded“ endete. Jetzt bekommt nur diese Seite eine
       eigene Kopie mit genau einem Umschlag – egal, wie oft Home Assistant das Objekt neu baut oder wer sonst callWS umlegt. */
    this.constructor._errInst = this;   /* Anzeigefehler meldet immer die zuletzt aktive Seite */
    if (!this.constructor._errHook && typeof window !== "undefined") {
      this.constructor._errHook = true;
      const mine = (s) => /fenster_heizung_static|fenster-heizung-panel/.test(String(s || "")), now = () => this.constructor._errInst;
      window.addEventListener("error", (ev) => { if (mine(ev.filename) || mine(ev.error && ev.error.stack)) now()._errJs(ev.error || ev.message, "Fenster"); });
      window.addEventListener("unhandledrejection", (ev) => { const r = ev.reason; if (r && mine(r.stack)) now()._errJs(r, "Versprechen"); });
    }
    if (!h || typeof h.callWS !== "function") return h;
    const orig = h.callWS.__fhOrig || h.callWS, self = this;
    /* nur eigene Befehle; der Fehler wird unverändert weitergereicht */
    const wrap = function (msg) { self._fcRuf = (self._fcRuf || 0) + 1; return orig.call(this, msg).catch((e) => { try { self._errCmd(msg, e); } catch (_) { /* nie stören */ } throw e; }); };
    Object.defineProperty(wrap, "__fhOrig", { value: orig });
    return { ...h, callWS: wrap };
  }
  _errDev() { const w = window.innerWidth || 1000; return w < 600 ? "handy" : w < 1100 ? "tablet" : "pc"; }
  _errSend(p) {
    const t = Date.now(); this._errQ = (this._errQ || []).filter((x) => t - x < 60000);
    if (this._errQ.length >= 10 || !this._hass) return;   /* höchstens 10 Meldungen pro Minute */
    this._errQ.push(t);
    try { this._hass.callWS({ type: "fenster_heizung/err_report", dev: this._errDev(), fe: FE_VER, ...p }).catch(() => { /* älteres Backend */ }); } catch (_) { /* egal */ }
  }
  /* Fehlgeschlagener Befehl: nur echte Programmfehler – „nicht bereit“, „nicht gefunden“ und Hinweise zur Eingabe
     („invalid_input“, z. B. „mindestens eine Entität wählen“) sind erwartete Antworten */
  _errCmd(msg, e) {
    const type = String((msg && msg.type) || "");
    if (!type.startsWith("fenster_heizung/") || type === "fenster_heizung/err_report" || type === "fenster_heizung/err_list") return;
    const code = String((e && e.code) || "");
    if (!["invalid_format", "unknown_command", "unknown_error", "home_assistant_error"].includes(code)) return;
    this._errSend({ src: "befehl", kind: code, where: type.slice(16), cmd: type, msg: String((e && e.message) || "") });
  }
  /* Anzeigefehler (Neuaufbau, Fenster-Fehler aus panel.js): Fehlerart und innerste Funktion aus dem Stapel */
  _errJs(err, where) {
    const st = String((err && err.stack) || ""), fn = (st.split("\n").map((l) => (l.match(/at (?:FensterHeizungPanel\.)?([A-Za-z_$][\w$]*) \(/) || l.match(/^([A-Za-z_$][\w$]*)@/) || [])[1]).find((x) => x && !/^(Array|Object|Function|eval)$/.test(x))) || "";
    this._errSend({ src: "oberflaeche", kind: String((err && err.name) || "Fehler").slice(0, 60), where: (fn ? `${fn} · ` : "") + where, msg: String((err && err.message) || err || "") });
  }
  /* ---- Einstellungen → System */
  _errLoad() { return this._hass.callWS({ type: "fenster_heizung/err_list" }).then((r) => { this._errD = r; return r; }); }
  _errModal() {
    const D = this._errD, m = this._modal, C = (D && D.cfg) || {};
    const wrap = (title, sub, body, ov) => !m.first ? this._syUnter(title, sub, body, ov) : `<div class="ov" data-act="${ov}"></div><div class="sheet stssh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh"><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div><button class="ibtn" data-act="${m.mode === "ask" ? "errxno" : "close"}" aria-label="Schließen">${ic("close", 20)}</button></div>${body}</div>`;
    if (m.mode === "ask") {
      return wrap(`${ic("alert", 18)} Fehlerberichte an den Entwickler?`, "",
        `<p class="stsp">Darf Strom &amp; Wärme Programmfehler einmal am Tag anonym an den Entwickler schicken? So werden Fehler gefunden und behoben, bevor du sie melden musst.</p>
         <div class="stsbox"><b class="stsh">Das wird gesendet (1× pro Tag – ohne neue Fehler nur „0 Fehler“)</b>
           <ul><li>Zufällige Kennung – eine eigene, ohne Bezug zur Versions-Statistik</li><li>Version von Strom &amp; Wärme und Home Assistant</li><li>Welche Module an sind, nur als Kurzzeichen (z. B. gr, ev, wx)</li><li>Je Fehler: Modul, Fehlerart, bis zu drei Stellen im Code von Strom &amp; Wärme, bereinigte Meldung, Anzahl, erstes und letztes Datum</li><li>Bei Fehlern der Oberfläche: auf welcher Geräteart (Handy, Tablet, Computer, App) – ohne Gerätenamen oder Modell</li></ul></div>
         <div class="mut sm">Nicht gesendet: Entitäten, Raum- und Gerätenamen, Werte, Adressen, Standort. Du siehst vorher jede Zeile und kannst einzelne weglassen. Probleme der Geräte-Diagnose werden nie gesendet.</div>
         <div class="gbtns"><button class="btn2 pri" data-act="errxyes">Ja, Fehlerberichte senden</button><button class="btn2" data-act="errxno">Nein danke</button></div>
         <div class="mut sm" style="text-align:center;margin:2px 0 0">Jederzeit änderbar: Einstellungen › System › Daten &amp; Umfragen</div>`, "errxno");
    }
    if (m.mode === "data") {
      const R = D && D.report, real = C.on;
      return wrap("Das wird gesendet", real ? "Nächster Bericht, genau so" : "So sähe der Bericht aus (Beispiel-Kennung)",
        `<pre class="stsjs" aria-label="Bericht">${esc(JSON.stringify(R && R.errors && R.errors.length ? R : { ...(R || {}), errors: [] }, null, 2))}</pre>
         <div class="mut sm" style="margin:2px 0 10px">${R && R.errors && R.errors.length ? `${R.errors.length} ${R.errors.length === 1 ? "Fehler" : "Fehler"} seit dem letzten Bericht.` : "Keine neuen Fehler – gesendet wird nur „0 Fehler“ mit Version und Modulen. So zählt deine Installation bei der Fehlerquote als fehlerfrei."} Weggelassene Fehler fehlen hier.</div>
         <div class="gbtns"><button class="btn2 pri" data-act="errxback">Zurück</button></div>`, "errxback");
    }
    if (m.mode === "plog") {   /* Build 15: genau die Datei, die als Nächstes gesendet wird */
      const V = m.plog, F = V && V.file;
      return wrap("Das Tagesprotokoll", "Die Datei der letzten 24 Stunden, genau so",
        `${!V ? `<div class="mut sm">Wird geladen …</div>` : F ? `<pre class="stsjs" aria-label="Tagesprotokoll">${esc(JSON.stringify(F, null, 2))}</pre>
         <div class="mut sm" style="margin:2px 0 10px">${V.n} ${V.n === 1 ? "Zeile" : "Zeilen"}. Gesendet wird höchstens einmal am Tag, nachts. Auf dem Server liegt immer nur diese eine Datei von dir; eine neue ersetzt die alte, nach 30 Tagen wird sie gelöscht. Weggelassene Fehler fehlen auch hier.</div>`
        : `<div class="stsbox">In den letzten 24 Stunden ist kein Fehler aufgetreten – dann wird auch keine Datei gesendet.</div>`}
         <div class="gbtns"><button class="btn2 pri" data-act="errxback">Zurück</button></div>`, "errxback");
    }
    return this._syFehler();
  }
  /* Einmal fragen (Build 2): wer bei der Versions-Statistik mitmacht oder eine Beta nutzt – sobald nichts anderes offen ist */
  _errInit() {
    this._errLoad().then((r) => { const C = (r && r.cfg) || {}; if (!C.asked && (C.stats_on || C.channel === "beta")) this._errTry(0); }).catch(() => { /* älteres Backend */ });
  }
  _errTry(n) {
    const C = (this._errD && this._errD.cfg) || {};
    if (C.asked || n > 12 || this._tmOn()) return;
    if (this._n2Leise && this._n2Leise()) { this._render(); return; }   /* next2: steht in der Glocke (Neuigkeiten) */
    if (this._modal || this._blOn() || !this._stsS().asked) { setTimeout(() => this._errTry(n + 1), 20000); return; }   /* erst nach der Versions-Statistik */
    setTimeout(() => { if (!this._modal && !((this._errD || {}).cfg || {}).asked) { this._askShown = true; this._modal = { type: "errlog", mode: "ask", first: true }; this._renderModal(); } }, n ? 0 : 4000);
  }
  _errAct(a, b) {
    const k = b && b.dataset ? b.dataset.k : "", D = this._errD, m = this._modal, copy = (t) => this._clip(t, "Kopiert");
    const cfg = (act, extra = {}) => this._hass.callWS({ type: "fenster_heizung/err_cfg", act, ...extra }).then((r) => { this._errD = r; return r; });
    const re = () => { this._renderModal(); this._render(); }, fail = () => this._toast("Das ging nicht");
    if (a === "errxopen") { this._modal = { type: "errlog", mode: "main" }; this._renderModal(); this._errLoad().then(() => { if (this._modal && this._modal.type === "errlog") this._renderModal(); this._render(); }).catch(() => this._toast("Fehlerprotokoll nicht erreichbar")); return; }
    if (a === "errxupd") { this._modal = null; this._renderModal(); this._storeOpen(true); return; }
    if (a === "errxcopy" && D) { const e = D.items.find((x) => x.fp === k); if (e) copy(e.text); return; }
    if (a === "errxcopyall" && D) { copy(D.items.map((e) => e.text).join("\n\n")); return; }
    if (a === "errxdelone" || a === "errxclear") {
      this._hass.callWS({ type: "fenster_heizung/err_list", clear: true, ...(a === "errxdelone" ? { fp: k } : {}) }).then((r) => { this._errD = r; re(); this._toast(a === "errxdelone" ? "Entfernt" : "Fehlerprotokoll geleert"); }).catch(fail);
      return;
    }
    if (!m || m.type !== "errlog") return;
    const heim = () => { if (m.first || !m.from) this._modal = null; else if (m.daten) this._modal = { type: "sts", mode: "main" }; else m.mode = "main"; };
    if (a === "errxyes") cfg("answer", { on: true }).then(() => { this._toast("Danke – Fehlerberichte sind an"); heim(); re(); }).catch(fail);
    else if (a === "errxno") cfg("answer", { on: false }).then(() => { heim(); re(); }).catch(() => { this._modal = null; this._renderModal(); });
    else if (a === "errxskip") cfg("skip", { fp: k, on: b.dataset.v === "1" }).then(re).catch(fail);
    else if (a === "errxdata") { m.back = m.mode || "main"; m.mode = "data"; this._renderModal(); }
    else if (a === "errxback") { if (m.daten && m.back !== "ask") this._modal = { type: "sts", mode: "main" }; else { m.mode = m.back === "ask" ? "ask" : "main"; m.back = ""; } this._renderModal(); }
    else if (a === "errxpview") { m.back = m.mode || "main"; m.mode = "plog"; m.plog = null; this._renderModal(); cfg("protoview").then((r) => { m.plog = r.view; this._renderModal(); }).catch(() => { m.mode = "main"; this._renderModal(); fail(); }); }
  }
