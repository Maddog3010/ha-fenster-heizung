  /* ================= Fehler-Statistik Build 1: Fehlerprotokoll (lokal) =================
     Programmfehler aus Backend, Befehlen und Oberfläche – bereinigt, zusammengefasst, 30 Tage. Einstellungen → System → Fehlerprotokoll.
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
  _errRow(row) {
    const n = this._errD ? this._errD.items.length : 0;
    const on = !!(this._errD && this._errD.cfg && this._errD.cfg.on);
    const u = (this._errD && this._errD.upd && this._errD.upd.n) || 0;   /* Build 7: in einer neueren Version behoben */
    return row("alert", "Fehlerprotokoll", u ? `${u} ${u === 1 ? "Fehler ist" : "Fehler sind"} in ${esc(this._errD.upd.to)} behoben – Update verfügbar` : `Programmfehler der letzten 30 Tage${on ? (((this._errD.proto || {}).asked) ? " · Berichte an" : " · Berichte an · neu: Tagesprotokoll") : " · zum Kopieren für den Support"}`, "errxopen", "", u ? `<em class="sxc ok">${ic("download", 13)} ${u}</em>` : n ? `<em class="sxc warn">${n}</em>` : `<em class="sxc ok">0</em>`);
  }
  _errLoad() { return this._hass.callWS({ type: "fenster_heizung/err_list" }).then((r) => { this._errD = r; return r; }); }
  _errModal() {
    const D = this._errD, m = this._modal, C = (D && D.cfg) || {}, SRC = { backend: ["Backend", "#a78bfa"], befehl: ["Befehl", "#f59e0b"], oberflaeche: ["Oberfläche", "#38bdf8"] };
    const fd = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) : "");
    const css = `<style>.erri{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}.erri.off{opacity:.6}.errh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-bottom:4px}.errs{border-radius:999px;padding:1px 8px;font-size:.72rem;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 15%,transparent)}.errn{margin-left:auto;font-weight:700}
      .errm{font-family:ui-monospace,Menlo,monospace;font-size:.8rem;word-break:break-word;margin:2px 0}.errw{font-family:ui-monospace,Menlo,monospace}.errb{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px;align-items:center}.errb .lnk{display:inline-flex;align-items:center;gap:4px}.errst{font-size:.74rem;color:var(--mut)}.errst.on{color:var(--teal)}
      .errempty{display:flex;flex-direction:column;align-items:center;gap:4px;padding:22px 0;color:var(--teal)}.errempty span{color:var(--mut);font-size:.86rem}.errnote{border-radius:12px;padding:10px 12px;margin-bottom:10px;background:color-mix(in srgb,var(--teal) 9%,transparent);font-size:.86rem}
      .errsend{border:1px solid var(--line);border-radius:14px;padding:12px;margin-bottom:12px}.errsend .vrow{margin:0}
      .errfx{border-radius:999px;padding:1px 9px;font-size:.72rem;font-weight:700;margin-left:auto;color:var(--c);background:color-mix(in srgb,var(--c) 15%,transparent);white-space:nowrap}.errfx+.errn{margin-left:0}
      .errfxl{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:6px;font-size:.84rem}.errupd{display:flex;align-items:center;gap:10px;border-radius:12px;padding:10px 12px;margin-bottom:10px;background:color-mix(in srgb,var(--teal) 14%,transparent)}.errupd span{flex:1}</style>`;
    const wrap = (title, sub, body, ov) => `<div class="ov" data-act="${ov}"></div><div class="sheet stssh" role="dialog" aria-modal="true" aria-label="${esc(title)}">${css}<div class="sh"><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div><button class="ibtn" data-act="${m.mode === "ask" ? "errxno" : "close"}" aria-label="Schließen">${ic("close", 20)}</button></div>${body}</div>`;
    if (m.mode === "ask") {
      return wrap(`${ic("alert", 18)} Fehlerberichte an den Entwickler?`, "",
        `<p class="stsp">Darf Strom &amp; Wärme Programmfehler einmal am Tag anonym an den Entwickler schicken? So werden Fehler gefunden und behoben, bevor du sie melden musst.</p>
         <div class="stsbox"><b class="stsh">Das wird gesendet (1× pro Tag – ohne neue Fehler nur „0 Fehler“)</b>
           <ul><li>Zufällige Kennung – eine eigene, ohne Bezug zur Versions-Statistik</li><li>Version von Strom &amp; Wärme und Home Assistant</li><li>Welche Module an sind, nur als Kurzzeichen (z. B. gr, ev, wx)</li><li>Je Fehler: Modul, Fehlerart, bis zu drei Stellen im Code von Strom &amp; Wärme, bereinigte Meldung, Anzahl, erstes und letztes Datum</li><li>Bei Fehlern der Oberfläche: auf welcher Geräteart (Handy, Tablet, Computer, App) – ohne Gerätenamen oder Modell</li></ul></div>
         <div class="mut sm">Nicht gesendet: Entitäten, Raum- und Gerätenamen, Werte, Adressen, Standort. Du siehst vorher jede Zeile und kannst einzelne weglassen. Probleme der Geräte-Diagnose werden nie gesendet.</div>
         <div class="gbtns"><button class="btn2 pri" data-act="errxyes">Ja, Fehlerberichte senden</button><button class="btn2" data-act="errxno">Nein danke</button></div>
         <div class="mut sm" style="text-align:center;margin:2px 0 0">Jederzeit änderbar: Einstellungen → System → Fehlerprotokoll</div>`, "errxno");
    }
    if (m.mode === "data") {
      const R = D && D.report, real = C.on;
      return wrap("Das wird gesendet", real ? "Nächster Bericht, genau so" : "So sähe der Bericht aus (Beispiel-Kennung)",
        `<pre class="stsjs" aria-label="Bericht">${esc(JSON.stringify(R && R.errors && R.errors.length ? R : { ...(R || {}), errors: [] }, null, 2))}</pre>
         <div class="mut sm" style="margin:2px 0 10px">${R && R.errors && R.errors.length ? `${R.errors.length} ${R.errors.length === 1 ? "Fehler" : "Fehler"} seit dem letzten Bericht.` : "Keine neuen Fehler – gesendet wird nur „0 Fehler“ mit Version und Modulen. So zählt deine Installation bei der Fehlerquote als fehlerfrei."} Weggelassene Fehler fehlen hier.</div>
         <div class="gbtns"><button class="btn2 pri" data-act="errxback">Zurück</button></div>`, "errxback");
    }
    if (m.mode === "del") {
      return wrap("Berichte auf dem Server löschen?", "", `<div class="stsbox">Der Server löscht alle Fehlerberichte deiner Kennung, hier wird die Kennung vergessen und das Senden schaltet sich aus. Das Fehlerprotokoll auf deinem Home Assistant bleibt.</div>
        <div class="gbtns"><button class="btn2" data-act="errxback">Abbrechen</button><button class="btn2 stsdan" data-act="errxdelok">Löschen und ausschalten</button></div>`, "errxback");
    }
    if (m.mode === "plog") {   /* Build 15: genau die Datei, die als Nächstes gesendet wird */
      const V = m.plog, F = V && V.file;
      return wrap("Das Tagesprotokoll", "Die Datei der letzten 24 Stunden, genau so",
        `${!V ? `<div class="mut sm">Wird geladen …</div>` : F ? `<pre class="stsjs" aria-label="Tagesprotokoll">${esc(JSON.stringify(F, null, 2))}</pre>
         <div class="mut sm" style="margin:2px 0 10px">${V.n} ${V.n === 1 ? "Zeile" : "Zeilen"}. Gesendet wird höchstens einmal am Tag, nachts. Auf dem Server liegt immer nur diese eine Datei von dir; eine neue ersetzt die alte, nach 30 Tagen wird sie gelöscht. Weggelassene Fehler fehlen auch hier.</div>`
        : `<div class="stsbox">In den letzten 24 Stunden ist kein Fehler aufgetreten – dann wird auch keine Datei gesendet.</div>`}
         <div class="gbtns"><button class="btn2 pri" data-act="errxback">Zurück</button></div>`, "errxback");
    }
    if (m.mode === "pdel") {
      return wrap("Tagesprotokoll auf dem Server löschen?", "", `<div class="stsbox">Der Server löscht die Datei mit deinem Tagesprotokoll. Das Protokoll bleibt eingeschaltet, heute wird keine neue gesendet. Deine Fehlerberichte bleiben unberührt.</div>
        <div class="gbtns"><button class="btn2" data-act="errxback">Abbrechen</button><button class="btn2 stsdan" data-act="errxpdelok">Datei löschen</button></div>`, "errxback");
    }
    const skip = new Set(C.skip || []), on = !!C.on, when = (t, n) => this._stsWhen(t, n);
    /* Build 15: komplettes Tagesprotokoll – eigene Zustimmung, eine Datei, einmal am Tag */
    const P = (D && D.proto) || {}, pErr = P.err === "noch kein Bericht" || P.err === "noch nicht" ? "Der Server nimmt das Protokoll noch nicht an – es wird später erneut versucht." : P.err ? "Der Server war zuletzt nicht erreichbar – der nächste Versuch kommt von selbst." : "";
    const proto = !on ? "" : !P.asked ? `<div class="stsbox" style="margin-top:10px"><b class="stsh">Neu: vollständiges Tagesprotokoll mitsenden?</b>
          <div class="mut sm">Hilft, einen Fehler genau nachzuvollziehen: einmal am Tag eine Datei mit allen Fehlern der letzten 24 Stunden – mit Uhrzeit, Aufrufkette und den Warnungen davor. Bereinigt wie die Berichte: keine Namen, Entitäten, Werte oder Adressen. Auf dem Server liegt nur eine Datei je Nutzer (die neue ersetzt die alte), nach 30 Tagen wird sie gelöscht.</div>
          <div class="gbtns"><button class="btn2 pri" data-act="errxpyes">Ja, mitsenden</button><button class="btn2" data-act="errxpno">Nein danke</button></div><div class="stslks"><button class="lnk" data-act="errxpview">Was würde gesendet?</button></div></div>`
      : P.on ? `<div class="vrow" style="margin-top:12px"><span><b>Tagesprotokoll mitsenden</b><small class="mut" style="display:block">1× am Tag nachts, eine Datei, nur mit Fehlern. ${P.day ? "Zuletzt: " + esc(P.day.slice(8, 10) + "." + P.day.slice(5, 7) + ".") : "Noch nicht gesendet."} Seit gestern: ${P.n} ${P.n === 1 ? "Eintrag" : "Einträge"}.</small></span><button class="sw on" data-act="errxpno" role="switch" aria-checked="true" aria-label="Tagesprotokoll mitsenden"></button></div>
          ${pErr ? `<div class="stsnote">${pErr}</div>` : ""}<div class="gbtns"><button class="btn2" data-act="errxpview">Tagesprotokoll ansehen</button><button class="btn2 stsdan" data-act="errxpdel">Datei auf dem Server löschen</button></div>`
      : `<div class="vrow" style="margin-top:12px"><span><b>Tagesprotokoll mitsenden</b><small class="mut" style="display:block">Aus. Es wird keine Datei gesendet.</small></span><button class="sw" data-act="errxpyes" role="switch" aria-checked="false" aria-label="Tagesprotokoll mitsenden"></button></div>`;
    const send = D ? `<div class="errsend"><div class="vrow"><span><b>Fehlerberichte senden</b><small class="mut" style="display:block">${on ? "1× am Tag anonym an den Entwickler – neue Fehler oder „0 Fehler“, bereinigt." : "Aus. Das Protokoll bleibt auf deinem Home Assistant."}</small></span><button class="sw ${on ? "on" : ""}" data-act="${on ? "errxoff" : "errxask"}" role="switch" aria-checked="${on}" aria-label="Fehlerberichte senden"></button></div>
        ${on ? `<div class="stsrows" style="margin-top:8px"><div><span>Zuletzt gesendet</span><b>${esc(when(C.last_ok))}${C.last_ok ? " ✓" : ""}</b></div><div><span>Nächster Bericht</span><b>${esc(when(C.next, true))}</b></div><div><span>Kennung</span><b>${esc(C.id)}</b></div></div>
          ${C.err && C.last_try > C.last_ok ? `<div class="stsnote">${C.err === "noch nicht" ? "Der Server nimmt Fehlerberichte noch nicht an. Die Berichte bleiben hier und werden später nachgeschickt." : "Der Server war zuletzt nicht erreichbar. Nichts geht verloren – der nächste Versuch kommt von selbst."}</div>` : ""}
          <div class="gbtns"><button class="btn2" data-act="errxdata">Das wird gesendet</button><button class="btn2" data-act="errxsend"${m.busy ? " disabled" : ""}>${m.busy ? "Sendet …" : "Jetzt senden"}</button></div>
          <div class="gbtns"><button class="btn2 stsdan" data-act="errxdel">Meine Berichte auf dem Server löschen</button></div>
          ${proto}` : `<div class="stslks"><button class="lnk" data-act="errxdata">Was würde gesendet?</button></div>`}</div>` : "";
    /* Build 7: Rückmeldung vom Entwickler – nur mit Zustimmung, „ignoriert“ zeigt nichts */
    const fxChip = (f) => !f ? "" : f.s === "behoben" ? `<span class="errfx" style="--c:var(--teal)">${f.fx ? `Behoben in ${esc(f.fx)}` : "Behoben"}</span>` : f.s === "arbeit" ? `<span class="errfx" style="--c:#60a5fa">in Arbeit</span>` : `<span class="errfx" style="--c:#94a3b8">bekannt</span>`;
    const fxLine = (f) => !f || f.s !== "behoben" || !f.fx ? (f && f.s === "arbeit" ? `<div class="errfxl mut">Der Entwickler arbeitet an diesem Fehler.</div>` : "")
      : f.again ? `<div class="errfxl mut">Trotz Korrektur in ${esc(f.fx)} wieder aufgetreten – der Entwickler sieht das mit dem nächsten Bericht.</div>`
      : f.upd ? `<div class="errfxl"><span>Behoben in ${esc(f.fx)}${f.beta_fix ? " (Testversion)" : ""} – Update installieren</span><button class="lnk" data-act="errxupd">${ic("download", 14)} Zum Update</button></div>`
      : f.wait ? `<div class="errfxl mut">Behoben in der Testversion ${esc(f.fx)} – kommt mit der nächsten stabilen Version.</div>` : "";
    const U = (D && D.upd) || {}, updBox = U.n ? `<div class="errupd">${ic("download", 20)}<span><b>Update verfügbar</b><br>${U.n === 1 ? "1 deiner Fehler ist" : `${U.n} deiner Fehler sind`} in einer neueren Version behoben (${esc(U.to)}).</span><button class="btn2 pri" data-act="errxupd" style="flex:none">Zum Update</button></div>` : "";
    const list = !D ? `<div class="mut sm">Wird geladen …</div>` : !D.items.length ? `<div class="errempty">${ic("check", 22)}<b>Keine Programmfehler</b><span>In den letzten ${D.keep_days} Tagen ist nichts aufgetreten.</span></div>`
      : D.items.map((e) => { const sk = skip.has(e.fp); return `<div class="erri${on && sk ? " off" : ""}"><div class="errh"><span class="errs" style="--c:${(SRC[e.src] || ["", "#94a3b8"])[1]}">${(SRC[e.src] || [e.src])[0]}</span><b>${esc(e.mod)}</b>${fxChip(e.fix)}<span class="errn">${num(e.n)}×</span><span class="mut sm">${e.first === e.last ? fd(e.last) : `${fd(e.first)} – ${fd(e.last)}`}</span></div>
          <div class="errm">${esc(e.kind)}: ${esc(e.msg || "–")}</div>${e.chain && e.chain.length > 1 ? `<div class="mut sm errw">${e.chain.map((c, i) => `${i ? "← " : ""}${esc(c)}`).join("<br>")}</div>` : e.where ? `<div class="mut sm errw">${esc(e.where)}</div>` : ""}
          <div class="mut sm">Version ${esc((e.vers || []).join(", ") || "?")}${e.ha ? ` · Home Assistant ${esc(e.ha)}` : ""}</div>${fxLine(e.fix)}
          <div class="errb">${on ? `<span class="errst ${sk ? "" : "on"}">${sk ? "wird nicht gesendet" : e.nd > 0 ? "kommt in den nächsten Bericht" : "schon gesendet"}</span><button class="lnk" data-act="errxskip" data-k="${esc(e.fp)}" data-v="${sk ? "0" : "1"}">${sk ? "wieder senden" : "weglassen"}</button>` : ""}<button class="lnk" data-act="errxcopy" data-k="${esc(e.fp)}">${ic("copy", 14)} Kopieren</button><button class="lnk" data-act="errxdelone" data-k="${esc(e.fp)}">Entfernen</button></div></div>`; }).join("");
    return wrap("Fehlerprotokoll", D ? `${D.items.length} Fehler · letzte ${D.keep_days} Tage` : "",
      `<div class="errnote">Nur Programmfehler von Strom &amp; Wärme, bereinigt: keine Entitäten, Namen, Werte oder Adressen. Mit „Kopieren“ kannst du einen Fehler für den Support oder ein GitHub-Issue weitergeben.</div>
      ${updBox}${send}${list}${D && D.items.length ? `<div class="gbtns" style="margin-top:6px"><button class="btn2" data-act="errxcopyall">Alle kopieren</button><button class="btn2" data-act="errxclear">Alle löschen</button></div>` : ""}`, "close");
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
    if (a === "errxask") { m.mode = "ask"; m.from = "main"; this._renderModal(); }
    else if (a === "errxyes") cfg("answer", { on: true }).then(() => { this._toast("Danke – Fehlerberichte sind an"); if (m.first) { this._modal = null; } else m.mode = "main"; re(); }).catch(fail);
    else if (a === "errxno") cfg("answer", { on: false }).then(() => { if (m.first || !m.from) this._modal = null; else m.mode = "main"; re(); }).catch(() => { this._modal = null; this._renderModal(); });
    else if (a === "errxoff") cfg("answer", { on: false }).then(() => { re(); this._toast("Fehlerberichte aus, auf dem Server gelöscht"); }).catch(fail);
    else if (a === "errxskip") cfg("skip", { fp: k, on: b.dataset.v === "1" }).then(re).catch(fail);
    else if (a === "errxdata") { m.back = m.mode || "main"; m.mode = "data"; this._renderModal(); }
    else if (a === "errxback") { m.mode = m.back && !["data", "del", "plog", "pdel"].includes(m.back) ? m.back : "main"; m.back = ""; this._renderModal(); }
    else if (a === "errxpyes") cfg("proto", { on: true }).then(() => { this._toast("Tagesprotokoll ist an"); re(); }).catch(fail);
    else if (a === "errxpno") cfg("proto", { on: false }).then((r) => { re(); this._toast(r.deleted === false ? "Aus – Server war nicht erreichbar" : "Tagesprotokoll aus, Datei auf dem Server gelöscht"); }).catch(fail);
    else if (a === "errxpview") { m.back = m.mode || "main"; m.mode = "plog"; m.plog = null; this._renderModal(); cfg("protoview").then((r) => { m.plog = r.view; this._renderModal(); }).catch(() => { m.mode = "main"; this._renderModal(); fail(); }); }
    else if (a === "errxpdel") { m.mode = "pdel"; this._renderModal(); }
    else if (a === "errxpdelok") cfg("protodel").then((r) => { m.mode = "main"; re(); this._toast(r.deleted ? "Datei auf dem Server gelöscht" : "Server nicht erreichbar – später noch einmal versuchen"); }).catch(fail);
    else if (a === "errxsend") { m.busy = true; this._renderModal(); cfg("send").then((r) => { m.busy = false; re(); const S = r.send || {}; this._toast(S.sent ? (S.n ? `${S.n} Fehler gesendet` : "Gemeldet: keine neuen Fehler") : S.why === "nichts" ? "Nichts Neues zu senden" : S.why === "noch nicht" ? "Server nimmt Fehlerberichte noch nicht an" : S.why === "zu oft" ? "Gerade erst gesendet – in einer Stunde wieder möglich" : "Server nicht erreichbar – später erneut"); }).catch(() => { m.busy = false; re(); fail(); }); }
    else if (a === "errxdel") { m.mode = "del"; this._renderModal(); }
    else if (a === "errxdelok") cfg("forget").then((r) => { m.mode = "main"; re(); this._toast(r.forgotten ? "Gelöscht, Senden aus" : "Hier gelöscht, Server nicht erreichbar"); }).catch(fail);
  }
