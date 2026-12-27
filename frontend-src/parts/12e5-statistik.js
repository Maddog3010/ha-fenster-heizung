  /* ================= Versions-Statistik (freiwillig, anonym) =================
     Popup einmalig nach dem Update (nur Administratoren, nicht im Tablet-Modus); Schalter und Löschen unter Einstellungen › System › Daten & Umfragen (12cy6).
     Gesendet wird höchstens 1× pro Tag: zufällige Kennung, Versionsnummer, Kanal, die Kurzzeichen der eingeschalteten Module und die HA-Version ohne Patch-Stufe (stats.py). Ohne „Ja“ wird nichts gesendet. */
  _stsS() { return this._stsD || { ok: false, asked: true, on: false, version: "", channel: "stable", id: "", last_ok: 0, last_try: 0, next: 0, err: "", url_dev: "", payload: null }; }
  _stsWS(act, extra = {}) {
    return this._hass.callWS({ type: "fenster_heizung/stats", act, ...extra }).then((r) => { this._stsD = r; return r; });
  }
  /* beim Start: Stand laden und – falls noch nie gefragt – das Popup zeigen, sobald nichts anderes offen ist */
  _stsInit() {
    this._stsWS("get").then((r) => { if (r && !r.asked) this._stsTry(0); }).catch(() => { /* Statistik ist optional */ });
  }
  _stsTry(n) {
    const S = this._stsS();
    if (S.asked || n > 12) return;
    if (this._n2Leise && this._n2Leise()) { this._render(); return; }   /* next2: steht in der Glocke (Neuigkeiten) */
    const busy = this._modal || this._blOn() || this._tmOn();
    if (this._tmOn()) return;  // an der Wandtafel nicht fragen; es kommt beim nächsten Öffnen am Handy oder Computer
    if (busy) { setTimeout(() => this._stsTry(n + 1), 15000); return; }
    setTimeout(() => { if (!this._modal && !this._stsS().asked) { this._askShown = true; this._modal = { type: "sts", mode: "ask", first: true }; this._renderModal(); } }, n ? 0 : 2500);
  }
  _stsWhen(ts, next) {
    if (!ts) return next ? "gleich" : "noch nicht";
    const d = new Date(ts * 1000), now = new Date(), p = (x) => String(x).padStart(2, "0"), hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
    const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), diff = Math.round((day(d) - day(now)) / 864e5);
    if (next && ts * 1000 <= Date.now()) return "gleich";
    if (diff === 0) return next ? "heute" : `heute, ${hm}`;
    if (diff === 1) return "morgen";
    if (diff === -1) return `gestern, ${hm}`;
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${next ? "" : ", " + hm}`;
  }
  _stsModal() {
    const S = this._stsS(), m = this._modal, x = `<button class="ibtn" data-act="${m.mode === "ask" ? "stsno" : "close"}" aria-label="Schließen">${ic("close", 20)}</button>`;
    const link = `<a class="stslk" href="https://github.com/Maddog3010/ha-fenster-heizung#versions-statistik-und-datenschutz" target="_blank" rel="noopener noreferrer">Datenschutz</a>`;
    const wrap = (title, sub, body, ov) => !m.first ? this._syUnter(title, sub, body, ov) : `<div class="ov" data-act="${ov}"></div><div class="sheet stssh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh"><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div>${x}</div>${body}</div>`;
    if (m.mode === "data") {
      const P = S.payload, json = P ? JSON.stringify(P, null, 2) : "";
      return wrap("Gesendete Daten", S.on ? "Genau das wird gesendet" : "So sieht die Meldung aus (Beispiel-Kennung)",
        `<pre class="stsjs" aria-label="Meldung">${esc(json)}</pre>
         <div class="mut sm" style="margin:2px 0 10px">Das ist alles. Keine IP-Adresse, kein Name, keine Räume, Geräte oder Sensorwerte. Gesendet wird höchstens 1× pro Tag${S.on ? "" : ", und erst nach deinem „Ja“"}.</div>
         <div class="gbtns"><button class="btn2" data-act="stscopy">Kopieren</button><button class="btn2 pri" data-act="stsback">Zurück</button></div>`, "stsback");
    }
    if (m.mode === "alles") return this._syWeg();
    if (m.mode !== "ask") return this._syDaten();
    return wrap(`${ic("chart", 18)} Hilf mit, Strom &amp; Wärme besser zu machen`, "",
        `<p class="stsp">Darf die Integration anonym mitteilen, welche Version du nutzt und welche Module eingeschaltet sind? Es werden <b>nur diese Angaben</b> erhoben – sonst nichts.</p>
         <div class="stsbox"><b class="stsh">Das wird gesendet (höchstens 1× pro Tag)</b>
           <ul><li>Zufällige Kennung (ohne Bezug zu dir oder Home Assistant)</li><li>Versionsnummer, z. B. ${esc(S.version || "2026.11.4")}</li><li>Kanal: Stabil oder Beta</li><li>Welche Module an sind, nur als Kurzzeichen (z. B. ww, en, gs)</li><li>Home-Assistant-Version ohne Patch-Stufe, z. B. 2026.11</li><li>Sponsor-Stufe: nur „none“, „sponsor“ oder „max“ – ohne Namen und ohne Schlüssel</li></ul></div>
         <div class="mut sm">Nicht gesendet: Name, Standort, Räume, Geräte, Sensorwerte, Sponsor-Name oder -Schlüssel, eigene Erweiterungen. Deine IP-Adresse wird nicht gespeichert.</div>
         <div class="stslks"><button class="lnk" data-act="stsdata">Gesendete Daten ansehen</button><span>·</span>${link}</div>
         <div class="gbtns"><button class="btn2 pri" data-act="stsyes">Ja, teilnehmen</button><button class="btn2" data-act="stsno">Nein danke</button></div>
         <div class="mut sm" style="text-align:center;margin:2px 0 0">Jederzeit änderbar: Einstellungen › System › Daten &amp; Umfragen</div>`, "stsno");
  }
  _stsAct(a, b) {
    const m = this._modal, S = this._stsS(), fail = () => this._toast("Das ging nicht");
    if (a === "stsopen") { this._modal = { type: "sts", mode: "main" }; this._renderModal(); const re = () => { if (this._modal && this._modal.type === "sts") this._renderModal(); }; this._stsWS("get").then(re).catch(() => {}); this._errLoad().then(re).catch(() => {}); this._umfWS("get").then(re).catch(() => {}); return; }
    if (a === "stsurl") { const el = this.shadowRoot.querySelector('[data-f="stsurl"]'); this._stsWS("opts", { url_dev: String((el && el.value) || "").trim() }).then(() => { this._renderModal(); this._toast("Gespeichert"); }).catch(fail); return; }
    if (!m || m.type !== "sts") return;
    const done = () => { if (m.from) { m.mode = "main"; m.from = ""; } else this._modal = null; this._renderModal(); this._render(); };
    if (a === "stsyes") this._stsWS("answer", { on: true }).then(() => { this._toast("Danke fürs Mitmachen"); done(); }).catch(fail);
    else if (a === "stsno") this._stsWS("answer", { on: false }).then(done).catch(done);
    else if (a === "stsdata") { m.back = m.mode; m.mode = "data"; this._renderModal(); }
    else if (a === "stsback") { m.mode = m.back || "main"; m.back = ""; this._renderModal(); }
    else if (a === "stscopy") this._clip(JSON.stringify(S.payload, null, 2), "Kopiert");
  }
