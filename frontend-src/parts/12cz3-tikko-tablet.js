  /* ================= Tikko im Tablet-Modus (Familien-Aufgaben am Wandtablet) =================
     Tikko ist das Ticketsystem der Familie auf einem eigenen Server. Im Tablet-Modus erscheint nach der Einrichtung unter „Mehr“
     ein Tikko-Symbol. Wer es antippt, wählt sein Bild: Kinder sind sofort drin, Eltern geben immer die PIN aus Tikko ein.
     Alles läuft über das Backend (tikko.py): der Zugangsschlüssel bleibt im Home Assistant, PIN, Rechte und Abmeldezeit prüft Tikko.
     Desktop und Handy zeigen nichts davon; die Einrichtung steht in Einstellungen → Familie · Tikko (immer da). */
  _tkS() {
    return this._tk || (this._tk = { cfg: null, cfgTs: 0, stand: null, standTs: 0, standErr: "", sess: null, ansicht: "wahl", pin: "", err: "", info: "", busy: false, tab: "nach", liste: null, fehler: "", bis: 0, wahlBis: 0, badge: 0, wahlId: 0, bild: {}, bildFrage: new Set(), bildWarte: new Set() });
  }
  _tkShown() { const T = this._tkS(); return !!(this._tmOn && this._tmOn() && T.cfg && T.cfg.verbunden && T.cfg.an); }
  _tkDauer(rolle) { const c = this._tkS().cfg || {}; return ((rolle === "eltern" ? c.eltern_s : c.kind_s) || (rolle === "eltern" ? 60 : 45)) * 1000; }
  _tkBadge() { const T = this._tkS(); return T.sess ? (T.sess.zaehler | 0) : T.cfg && T.cfg.zaehler && T.stand ? (T.stand.offen | 0) : 0; }
  _tkEmoji(id) {
    if (!/^[0-9a-f-]{4,24}$/.test(id || "")) return "🐾";
    const T = this._tkS(), u = T.bild[id];
    if (u) return `<img class="tkb" src="${u}" alt="" draggable="false">`;   /* 3D-Symbol aus Tikko, kommt über das Backend */
    if (!T.cfg || T.cfg.bilder3d !== false) this._tkBildFrage(id);
    try { return String.fromCodePoint(...id.split("-").map((h) => parseInt(h, 16))); } catch (_) { return "🐾"; }
  }
  _tkBildFrage(id) {
    const T = this._tkS(); if (T.bildFrage.has(id) || T.bildWarte.has(id)) return;
    T.bildWarte.add(id); clearTimeout(T.bildUhr); T.bildUhr = setTimeout(() => this._tkBilderHolen(), 80);
  }
  async _tkBilderHolen() {
    const T = this._tkS(); if (!this._hass || T.bildBusy || !T.bildWarte.size) return;
    const codes = [...T.bildWarte].slice(0, 24); codes.forEach((c) => { T.bildWarte.delete(c); T.bildFrage.add(c); });
    T.bildBusy = true;
    const r = await this._hass.callWS({ type: "fenster_heizung/tikko_bild", codes }).catch(() => null);
    T.bildBusy = false;
    const b = r && r.bilder ? r.bilder : {}, neu = Object.keys(b).filter((c) => typeof b[c] === "string" && b[c].startsWith("data:image/webp;base64,"));
    neu.forEach((c) => { T.bild[c] = b[c]; });
    if (neu.length && this._tkShown() && this._tmV() === "tk") this._render();
    if (T.bildWarte.size) T.bildUhr = setTimeout(() => this._tkBilderHolen(), 80);
  }
  _tkFarbe(c) { return /^#[0-9a-fA-F]{6}$/.test(c || "") ? c : "#64748b"; }
  _tkVor(ts) {
    const m = Math.max(0, Math.round((Date.now() / 1000 - (ts || 0)) / 60));
    return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tg.`;
  }
  _tkCall(tun, d) {
    return this._hass.callWS({ type: "fenster_heizung/tikko_do", tun, d: d || {} }).then((r) => r || { ok: false, msg: "Keine Antwort.", code: 0 }).catch(() => ({ ok: false, msg: "Home Assistant antwortet nicht.", code: 0 }));
  }
  _tkLoadCfg() {
    const T = this._tkS(); if (!this._hass || T.cfgBusy) return Promise.resolve();
    T.cfgBusy = true; T.cfgTs = Date.now();
    return this._hass.callWS({ type: "fenster_heizung/tikko_get" }).then((r) => {
      const vorher = this._tkShown(); T.cfg = (r && r.cfg) || { verbunden: false, an: false };
      if (vorher !== this._tkShown()) { if (!this._tkShown() && this._tmV() === "tk") this._tmView = "st"; this._tkEnde(""); this._render(); }
    }).catch(() => {}).finally(() => { T.cfgBusy = false; });
  }
  _tkLoadStand() {
    const T = this._tkS(); if (!this._hass || T.standBusy) return Promise.resolve();
    T.standBusy = true; T.standTs = Date.now();
    return this._tkCall("stand").then((r) => {
      const b = this._tkBadge(); T.stand = r.ok ? r : null; T.standErr = r.ok ? "" : r.msg;
      if (b !== this._tkBadge() || (this._tmV() === "tk" && !T.sess)) this._render();
    }).finally(() => { T.standBusy = false; });
  }
  async _tkLadeListe() {
    const T = this._tkS(), s = T.sess; if (!s || T.listeBusy) return;
    T.listeBusy = true;
    const r = await this._tkCall("liste", { token: s.token });
    T.listeBusy = false;
    if (T.sess !== s) return;
    if (r.ok) { T.liste = r.tickets; s.zaehler = r.zaehler; T.fehler = ""; this._tkTouch(); }
    else if (r.code === 401) { this._tkEnde("Du wurdest abgemeldet."); return; }
    else T.fehler = r.msg;
    this._render();
  }
  _tkTouch() {
    const T = this._tkS();
    if (T.sess) T.bis = Date.now() + this._tkDauer(T.sess.person.rolle); else T.wahlBis = Date.now() + this._tkDauer("kind");
  }
  _tkBetreten() {
    const T = this._tkS(); T.info = ""; T.err = "";
    if (!T.sess) { T.ansicht = "wahl"; T.pin = ""; }
    this._tkTouch(); this._tkLoadCfg(); this._tkLoadStand();
  }
  /* Abmelden: bei Zeitablauf, mit dem Knopf oder wenn jemand die Tikko-Seite verlässt */
  _tkEnde(info) {
    const T = this._tkS();
    if (T.sess) this._tkCall("abmelden", { token: T.sess.token });
    T.sess = null; T.liste = null; T.pin = ""; T.err = ""; T.fehler = ""; T.ansicht = "wahl"; T.tab = "nach"; T.info = info || "";
    this._tkTouch();
    if (this._tmV() === "tk") this._render();
  }
  _tkTick() {
    const T = this._tkS(), jetzt = Date.now();
    if (this._hass && !T.cfgBusy && jetzt - T.cfgTs > 60000) this._tkLoadCfg();
    if (!this._tkShown()) { if (T.sess) this._tkEnde(""); return; }
    if (!T.standBusy && jetzt - T.standTs > 60000) this._tkLoadStand();
    if (this._tmV() !== "tk") { if (T.sess) this._tkEnde(""); return; }
    const sr = this.shadowRoot, rest = Math.max(0, Math.ceil(((T.sess ? T.bis : T.wahlBis) - jetzt) / 1000));
    sr.querySelectorAll("[data-tkcd]").forEach((e) => { e.textContent = String(rest); });
    if (rest > 0) return;
    if (T.sess) this._tkEnde("Abgemeldet. Bis später!");
    else { T.info = ""; this._tmView = "st"; this._render(); }
  }
  /* ---------- Anzeige ---------- */
  _tkBody() {
    const T = this._tkS();
    let inner;
    if (!T.stand) {
      if (!T.standBusy && Date.now() - T.standTs > 4000) this._tkLoadStand();
      inner = T.standErr ? `<div class="tkleer"><b>${esc(T.standErr)}</b><small>Aufgaben lassen sich gerade nicht ansehen. Nichts geht verloren.</small><button class="tkbtn" data-act="tmtkneu">Nochmal versuchen</button></div>` : `<div class="tkleer"><b>Tikko wird geladen …</b></div>`;
    } else if (T.sess) inner = T.sess.person.rolle === "eltern" ? this._tkEltern() : this._tkKind();
    else inner = T.ansicht === "pin" ? this._tkPin() : this._tkWahl();
    return `<div class="tkw">${inner}</div>`;
  }
  _tkWahl() {
    const T = this._tkS(), P = (T.stand && T.stand.personen) || [];
    const kn = (p) => `<button class="tkp" data-act="tmtkwahl" data-id="${p.id}" style="--c:${this._tkFarbe(p.farbe)}" ${T.busy ? "disabled" : ""}><span class="tkav">${this._tkEmoji(p.bild)}</span><b>${esc(p.name)}</b><small>${p.pin ? `${ic("lock", 13)} mit PIN` : "ohne PIN"}</small></button>`;
    return `<div class="tkh"><div><h2>Wer bist du?</h2><small>${T.info ? esc(T.info) : "Tippe auf dein Bild."}</small></div></div>
      ${T.err ? `<div class="tkerr">${esc(T.err)}</div>` : ""}
      <div class="tkwahl">${P.length ? P.map(kn).join("") : `<div class="tkleer"><b>In Tikko gibt es noch keine Personen.</b></div>`}</div>
      <div class="tkfoot"><span>Zurück zum Start in <b data-tkcd>${Math.max(0, Math.ceil((T.wahlBis - Date.now()) / 1000))}</b> s</span>${T.stand && T.cfg && T.cfg.zaehler ? `<span>${T.stand.offen} offen${T.stand.nachschauen ? ` · ${T.stand.nachschauen} zum Nachschauen` : ""}</span>` : ""}</div>`;
  }
  _tkPin() {
    const T = this._tkS(), p = ((T.stand && T.stand.personen) || []).find((x) => x.id === T.wahlId), n = Math.max(4, T.pin.length);
    const key = (k, t) => `<button class="tkkey${k === "ok" ? " ok" : ""}" data-act="tmtkkey" data-k="${k}" aria-label="${k === "back" ? "Löschen" : k === "ok" ? "Bestätigen" : k}" ${T.busy ? "disabled" : ""}>${t}</button>`;
    return `<div class="tkh"><div><h2>Hallo ${esc(p ? p.name : "")}, bitte deine PIN</h2><small>Die PIN ist jedes Mal nötig, auch kurz nach dem letzten Mal.</small></div><span class="tkgr"></span><button class="tkbtn" data-act="tmtkzurueck">Abbrechen</button></div>
      <div class="tkdots" aria-label="${T.pin.length} Ziffern eingegeben">${Array.from({ length: n }, (_, i) => `<i class="${i < T.pin.length ? "f" : ""}"></i>`).join("")}</div>
      <div class="tkerr${T.err ? "" : " leer"}" role="alert">${esc(T.err || " ")}</div>
      <div class="tkpad">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => key(k, k)).join("")}${key("back", "←")}${key("0", "0")}${key("ok", "OK")}</div>
      <div class="tkfoot"><span>Zurück zum Start in <b data-tkcd>${Math.max(0, Math.ceil((T.wahlBis - Date.now()) / 1000))}</b> s</span></div>`;
  }
  _tkSteps(t) {
    return t.schritte && t.schritte.length ? `<div class="tkst">${t.schritte.map((s) => `<button class="tkstp${s.ok ? " ok" : ""}" data-act="tmtkschritt" data-t="${t.id}" data-s="${s.id}" data-ok="${s.ok ? 0 : 1}" ${t.kann.includes("schritt") ? "" : "disabled"}>${s.ok ? ic("check", 14) : ""}<span>${esc(s.text)}</span></button>`).join("")}</div>` : "";
  }
  _tkKopf(titel, sub) {
    const T = this._tkS();
    return `<div class="tkh"><div><h2>${titel}</h2><small>${sub}</small></div><span class="tkgr"></span><span class="tkchip">${ic("lock", 14)} ${esc(T.sess.person.name)} · noch <b data-tkcd>${Math.max(0, Math.ceil((T.bis - Date.now()) / 1000))}</b> s</span><button class="tkbtn" data-act="tmtkaus">Abmelden</button></div>
      ${T.fehler ? `<div class="tkerr">${esc(T.fehler)}</div>` : ""}`;
  }
  _tkKind() {
    const T = this._tkS(), L = T.liste;
    if (!L) { this._tkLadeListe(); return `${this._tkKopf(`Hallo ${esc(T.sess.person.name)}!`, "Deine Aufgaben werden geladen …")}`; }
    const mein = L.filter((t) => t.mein && ["angenommen", "arbeit"].includes(t.status)), warte = L.filter((t) => t.mein && t.status === "pruefen"), frei = L.filter((t) => t.kann.includes("nehmen"));
    const karte = (t) => `<div class="tkk"><span class="tkem">${this._tkEmoji(t.bild)}</span><b>${esc(t.titel)}</b>${t.raum ? `<small>${esc(t.raum)}</small>` : ""}${this._tkSteps(t)}<button class="tkbtn ok gross" data-act="tmtkdo" data-t="${t.id}" data-a="fertig" ${T.busy ? "disabled" : ""}>${ic("check", 20)} Fertig</button></div>`;
    const freie = (t) => `<div class="tkk frei"><span class="tkem">${this._tkEmoji(t.bild)}</span><b>${esc(t.titel)}</b>${t.knochen ? `<small>${t.knochen} ${t.knochen === 1 ? "Knochen" : "Knochen"}</small>` : ""}<button class="tkbtn gross" data-act="tmtkdo" data-t="${t.id}" data-a="nehmen" ${T.busy ? "disabled" : ""}>Ich mach das</button></div>`;
    return `${this._tkKopf(`Hallo ${esc(T.sess.person.name)}!`, mein.length ? `Heute zu tun · ${mein.length} ${mein.length === 1 ? "Aufgabe" : "Aufgaben"}` : "Gerade ist nichts offen.")}
      ${mein.length ? `<div class="tkgrid">${mein.map(karte).join("")}</div>` : `<div class="tkleer"><b>${warte.length ? "Alles gemeldet!" : "Alles geschafft!"}</b><small>${warte.length ? "Mama oder Papa schauen gleich nach." : "Du hast nichts mehr zu tun."}</small></div>`}
      ${warte.length && mein.length ? `<div class="tkwarte">${ic("clock", 16)} ${warte.map((t) => esc(t.titel)).join(", ")}: Mama oder Papa schauen nach.</div>` : ""}
      ${frei.length ? `<h3 class="tkh3">Noch frei</h3><div class="tkgrid">${frei.map(freie).join("")}</div>` : ""}`;
  }
  _tkZeile(t, aktionen) {
    const st = { neu: "Frei", angenommen: "Angenommen", arbeit: "In Arbeit", pruefen: "Nachschauen" }[t.status] || t.status;
    return `<div class="tkz ${t.status}"><span class="tkem">${this._tkEmoji(t.bild)}</span><span class="tkzt"><b>${esc(t.titel)}</b><small>${t.wer_name ? esc(t.wer_name) + " · " : ""}${st}${t.status === "pruefen" ? " · " + this._tkVor(t.geaendert) : ""}${t.knochen ? ` · ${t.knochen} Knochen` : ""}</small>${this._tkSteps(t)}</span><span class="tkact">${aktionen}</span></div>`;
  }
  _tkEltern() {
    const T = this._tkS(), L = T.liste;
    if (!L) { this._tkLadeListe(); return `${this._tkKopf(esc(T.sess.person.name), "Aufgaben werden geladen …")}`; }
    const nach = L.filter((t) => t.status === "pruefen"), meine = L.filter((t) => t.mein && ["angenommen", "arbeit"].includes(t.status));
    const b = (t, a, txt, kl) => `<button class="tkbtn ${kl || ""}" data-act="tmtkdo" data-t="${t.id}" data-a="${a}" ${T.busy ? "disabled" : ""}>${txt}</button>`;
    const akt = (t) => (t.kann.includes("passt") ? b(t, "passt", `${ic("check", 16)} Abhaken`, "ok") + b(t, "nochmal", "Zurück") : "") + (t.kann.includes("nehmen") ? b(t, "nehmen", "Annehmen", "ok") : "") + (t.mein && ["angenommen", "arbeit"].includes(t.status) ? b(t, "fertig", `${ic("check", 16)} Fertig`, "ok") : "") + (t.status === "pruefen" && !t.kann.includes("passt") ? `<small class="tkhin">Muss jemand anderes prüfen</small>` : "");
    const tabs = [["nach", `Nachschauen ${nach.length}`], ["alle", "Alle Aufgaben"], ["meine", `Meine ${meine.length}`]];
    const tab = T.tab === "alle" || T.tab === "meine" ? T.tab : "nach", liste = tab === "nach" ? nach : tab === "meine" ? meine : L;
    const leer = { nach: ["Nichts zum Nachschauen", "Sobald ein Kind „Fertig“ tippt, erscheint es hier."], alle: ["Keine offenen Aufgaben", "Alles erledigt."], meine: ["Für dich ist nichts offen", ""] }[tab];
    return `${this._tkKopf(esc(T.sess.person.name), "Aufgaben der Familie")}
      <div class="tktabs" role="tablist">${tabs.map(([k, t]) => `<button class="${tab === k ? "sel" : ""}" role="tab" aria-selected="${tab === k}" data-act="tmtktab" data-k="${k}">${t}</button>`).join("")}</div>
      <div class="tkliste">${liste.length ? liste.map((t) => this._tkZeile(t, akt(t))).join("") : `<div class="tkleer"><b>${leer[0]}</b>${leer[1] ? `<small>${leer[1]}</small>` : ""}</div>`}</div>`;
  }
  /* ---------- Bedienung ---------- */
  async _tkLogin(id, pin) {
    const T = this._tkS(); if (T.busy) return; T.busy = true; this._render();
    const r = await this._tkCall("anmelden", pin ? { id, pin } : { id });
    T.busy = false;
    if (r.ok) { T.sess = { token: r.token, person: r.person, zaehler: r.zaehler }; T.pin = ""; T.err = ""; T.info = ""; T.liste = null; T.tab = "nach"; T.ansicht = "liste"; this._tkTouch(); this._render(); this._tkLadeListe(); return; }
    T.pin = ""; T.err = r.msg || "Das hat nicht geklappt."; T.ansicht = pin !== undefined || r.code === 403 || r.code === 429 ? "pin" : "wahl";
    if (r.code === 0 || r.code === 404) T.ansicht = "wahl";
    this._tkTouch(); this._render();
  }
  async _tkTun(tid, aktion, extra) {
    const T = this._tkS(), s = T.sess; if (!s || T.busy) return; T.busy = true; this._render();
    const r = await this._tkCall("aktion", { token: s.token, id: tid, aktion, ...(extra || {}) });
    T.busy = false;
    if (T.sess !== s) return;
    if (r.ok) { s.zaehler = r.zaehler; T.fehler = ""; this._tkTouch(); if (aktion === "passt") this._toast("Abgehakt"); else if (aktion === "nochmal") this._toast("Zurück an das Kind"); else if (aktion === "fertig") this._toast("Gemeldet"); }
    else if (r.code === 401) { this._tkEnde("Du wurdest abgemeldet."); return; }
    else T.fehler = r.msg;
    await this._tkLadeListe(); this._render();
    this._tkLoadStand();
  }
  _tkAct(a, b) {
    const T = this._tkS(), k = b.dataset.k;
    if (a === "tmtkneu") { T.standTs = 0; T.standErr = ""; this._tkLoadStand(); this._render(); return true; }
    if (a === "tmtkwahl") {
      const p = ((T.stand && T.stand.personen) || []).find((x) => x.id === +b.dataset.id); if (!p) return true;
      T.wahlId = p.id; T.err = ""; T.pin = "";
      if (p.pin || p.rolle === "eltern") { T.ansicht = "pin"; this._tkTouch(); this._render(); } else this._tkLogin(p.id);
      return true;
    }
    if (a === "tmtkzurueck") { T.ansicht = "wahl"; T.pin = ""; T.err = ""; this._tkTouch(); this._render(); return true; }
    if (a === "tmtkkey") {
      if (T.busy) return true;
      this._tkTouch();
      if (k === "back") T.pin = T.pin.slice(0, -1); else if (k === "ok") { if (T.pin.length >= 4) this._tkLogin(T.wahlId, T.pin); else { T.err = "Die PIN hat mindestens 4 Ziffern."; this._render(); } return true; } else if (T.pin.length < 8) T.pin += k;
      T.err = ""; this._render(); return true;
    }
    if (a === "tmtkaus") { this._tkEnde("Abgemeldet. Bis später!"); return true; }
    if (a === "tmtktab") { T.tab = k; this._tkTouch(); this._render(); this._tkLadeListe(); return true; }
    if (a === "tmtkdo") { this._tkTun(+b.dataset.t, b.dataset.a); return true; }
    if (a === "tmtkschritt") { this._tkTun(+b.dataset.t, "schritt", { schritt: +b.dataset.s, ok: b.dataset.ok === "1" }); return true; }
    return false;
  }
  /* ---------- Einstellungen → Familie · Tikko (immer da, am Rechner, Handy und Tablet) ---------- */
  _tkSeite(card, row, lv) {
    const T = this._tkS(), adm = this._admin();
    if (!T.cfg && !T.cfgBusy && Date.now() - (T.cfgTs || 0) > 60000) this._tkLoadCfg().then(() => { if (this._stOpen) this._render(); });
    const c = T.cfg || { verbunden: false, an: true, zaehler: true, kind_s: 45, eltern_s: 60, url: "" };
    const sw = (act, on, t, sub) => `<button class="sxrow st3r tksw" role="switch" aria-checked="${on}" data-act="${act}" ${adm ? "" : "disabled"}><span class="sxt"><b>${t}</b><small>${sub}</small></span><span class="tktog${on ? " an" : ""}" aria-hidden="true"></span></button>`;
    const sek = (act, werte, cur) => `<span class="tkseg">${werte.map((v) => `<button class="${cur === v ? "sel" : ""}" data-act="${act}" data-k="${v}" ${adm ? "" : "disabled"}>${v} s</button>`).join("")}</span>`;
    const status = c.verbunden ? `<em class="sxc ok">Verbunden</em>` : `<em class="sxc off">Nicht eingerichtet</em>`;
    const feld = `<div class="tkfeld"><label for="tkurl">Adresse von Tikko</label><input id="tkurl" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="http://192.168.2.232:8080" value="${esc(T.draft && T.draft.tkurl != null ? T.draft.tkurl : c.url || "")}" ${adm ? "" : "disabled"}>
      <label for="tkkey">Schlüssel</label><input id="tkkey" type="password" autocomplete="off" spellcheck="false" placeholder="${c.verbunden ? "gespeichert · leer lassen zum Behalten" : "tk_ … aus Tikko einfügen"}" ${adm ? "" : "disabled"} value="${esc((T.draft && T.draft.tkkey) || "")}">
      <small>Den Schlüssel erzeugst du in Tikko unter Einstellungen → Tickets aus Home Assistant. Er bleibt im Home Assistant und geht nie an ein Tablet oder Handy.</small>
      <div class="tkbtns"><button class="btn2 pri" data-act="tksetsave" ${adm ? "" : "disabled"}>${c.verbunden ? "Speichern und testen" : "Verbinden und testen"}</button>${c.verbunden ? `<button class="btn2" data-act="tksettest" ${adm ? "" : "disabled"}>Nur testen</button><button class="btn2 ${T.trennen ? "warn" : ""}" data-act="tksetcut" ${adm ? "" : "disabled"}>${T.trennen ? "Wirklich trennen?" : "Verbindung trennen"}</button>` : ""}</div>
      <div id="tkmsg" class="tkmsg" role="status">${esc(T.setMsg || "")}</div></div>`;
    return `${card(`<div class="sxrow stinfo st3r">${this._stIco("tablet")}<span class="sxt"><b>Tikko am Wandtablet ${status}</b><small>${c.verbunden ? "Das Tikko-Symbol erscheint im Tablet-Modus unter „Mehr“. Auf Rechner und Handy bleibt alles wie es ist." : "Nach dem Verbinden erscheint im Tablet-Modus ein Tikko-Symbol. Kinder erledigen dort ihre Aufgaben, Eltern schauen mit PIN nach und haken ab."}</small></span></div>${adm ? "" : `<div class="sxrow stinfo st3r"><span class="sxt"><b>Nur für Administratoren</b><small>Tikko einrichten dürfen nur Administratoren von Home Assistant.</small></span></div>`}`)}
      ${card(feld, "Verbindung")}
      ${c.verbunden ? card(`${sw("tksetan", !!c.an, "Im Tablet-Modus anzeigen", "Ausgeschaltet verschwindet das Symbol, die Verbindung bleibt")}${sw("tksetzaehler", !!c.zaehler, "Zähler auch ohne Anmeldung zeigen", "Gelber Zähler am Symbol: wie viele Aufgaben in der Familie offen sind, ohne Namen")}${sw("tksetbild", c.bilder3d !== false, "3D-Symbole aus Tikko zeigen", "Dieselben bunten Symbole wie in Tikko (ab Tikko 3.3). Ausgeschaltet zeigt das Tablet die Emojis des Geräts")}
        <div class="sxrow stinfo st3r"><span class="sxt"><b>Abmelden nach</b><small>Kinder, ohne Antippen</small></span>${sek("tksetkind", [30, 45, 60, 90], c.kind_s)}</div>
        <div class="sxrow stinfo st3r"><span class="sxt"><b>Abmelden nach</b><small>Eltern, ohne Antippen</small></span>${sek("tksetelt", [45, 60, 90, 120], c.eltern_s)}</div>`, "Anzeige") : ""}`;
  }
  async _tkSetAct(a, b) {
    if (!this._admin() || !this._hass) return;
    const T = this._tkS(), sr = this.shadowRoot, msg = (t, ok) => { T.setMsg = t; const e = sr.getElementById("tkmsg"); if (e) { e.textContent = t; e.className = "tkmsg" + (ok === true ? " ok" : ok === false ? " er" : ""); } };
    const setze = async (cfg) => { const r = await this._hass.callWS({ type: "fenster_heizung/tikko_set", cfg }).catch(() => null); if (r && r.ok) { T.cfg = r.cfg; T.cfgTs = Date.now(); T.stand = null; T.standTs = 0; return r; } msg((r && r.msg) || "Das ging nicht.", false); return null; };
    if (a === "tksetsave" || a === "tksettest") {
      const url = sr.getElementById("tkurl"), key = sr.getElementById("tkkey"), cfg = a === "tksetsave" ? { url: url ? url.value : "", key: key ? key.value : "" } : undefined;
      msg("Tikko wird gefragt …"); T.trennen = false;
      const t = await this._hass.callWS({ type: "fenster_heizung/tikko_test", ...(cfg ? { cfg } : {}) }).catch(() => ({ ok: false, msg: "Home Assistant antwortet nicht." }));
      if (!t.ok) { msg(t.msg || "Tikko antwortet nicht.", false); return; }
      if (cfg && !(await setze(cfg))) return; if (cfg) T.draft = null;
      T.setMsg = `Verbunden mit Tikko ${t.version} · ${t.personen} ${t.personen === 1 ? "Person" : "Personen"}.`; this._render(); this._tkLoadStand(); return;
    }
    if (a === "tksetcut") {
      if (!T.trennen) { T.trennen = true; this._render(); return; }
      T.trennen = false; if (await setze({ trennen: true })) { T.setMsg = "Getrennt. Der Schlüssel ist gelöscht."; this._tkEnde(""); this._render(); } return;
    }
    const c = T.cfg || {}, k = b && b.dataset ? +b.dataset.k : 0;
    const patch = a === "tksetan" ? { an: !c.an } : a === "tksetzaehler" ? { zaehler: !c.zaehler } : a === "tksetbild" ? { bilder3d: c.bilder3d === false } : a === "tksetkind" ? { kind_s: k } : a === "tksetelt" ? { eltern_s: k } : null;
    if (patch && (await setze(patch))) this._render();
  }
