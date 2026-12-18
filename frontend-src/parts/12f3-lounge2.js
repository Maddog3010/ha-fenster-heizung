  /* ================= Sponsor-Lounge 2.0 · Stufe L1: Seiten, Reiter, Max-Cockpit als Reiter =================
     Die Lounge ist keine lange Seite mehr, sondern hat Seiten mit einer Leiste wie die Modulleiste (Start, Neu für dich, Extras,
     Max-Cockpit, Support, Abzeichen & Aussehen, Konto). Mitreden, Erfolge und Meine Bilder kommen mit späteren Stufen (Flag in LG_PG).
     Den Schalter „wie bisher“ und die alte lange Seite gibt es nicht mehr (n76). Der Max-Cockpit-Reiter in der Modulleiste
     ist je Gerät einstellbar (localStorage fh_mxtab: { on, pos }); pos = first | after:<Modul> | end. */
  static LG_PG = [
    ["start", "Start", "Übersicht", "lounge", true], ["neu", "Neu für dich", "Frisch", "beta", true], ["extras", "Extras", "Schalter", "coach", true],
    ["max", "Max-Cockpit", "★ Sponsor Max", "crown", true], ["mitreden", "Mitreden", "Ideen", "vote", true], ["support", "Support", "Fragen", "chat", true],
    ["erfolge", "Erfolge", "Plaketten", "trophy", true], ["look", "Aussehen", "Abzeichen & Stil", "palette2", true], ["bilder", "Meine Bilder", "Poster & Karten", "gallery", true],
    ["konto", "Konto", "Sponsoring", "key", true]];
  _lgPg() { const k = this._lgPage; return this.constructor.LG_PG.some((p) => p[0] === k && p[4]) ? k : "start"; }
  _lgMxOpenN() { const A = this._mxA; return A && A.props ? A.props.filter((p) => p.state === "new").length : 0; }
  _lgTabs(s) {
    const cur = this._lgPg(), nw = this._lgNew(), sup = this._supS().unread || 0;
    this._lgErfBesuch(); this._lgEggInit(); this._lgGeraet();
    return `<nav class="mbar lgpgs" aria-label="Seiten der Lounge">${this.constructor.LG_PG.filter((p) => p[4]).map(([k, n, sm, ico]) => {
      const dot = k === "neu" && nw.fresh ? `<i class="sdot">${nw.fresh}</i>` : k === "support" && sup ? `<i class="sdot">${sup}</i>` : k === "erfolge" && this._lgErf && (this._lgErf.neu || []).length ? `<i class="sdot">${this._lgErf.neu.length}</i>` : k === "max" && this._lgMxOpenN() ? `<i class="sdot">${this._lgMxOpenN()}</i>` : "";
      return `<button class="mtab ${k === cur ? "sel" : ""}${k === "max" ? " lgmxt" : ""}" data-act="lgxpg" data-k="${k}" aria-pressed="${k === cur}">${this._gx(ico, 22, { on: true, lvl: 80 })}<span><small>${sm}</small><b>${n}</b></span>${dot}</button>`;
    }).join("")}</nav>`;
  }
  _lgPages(s, C) {
    if (this._tm2LgFlag) return `<div class="lgpg" data-pg="${this._lgPg()}">${this._tm2LgPg(s, C)}</div>`;
    const pg = this._lgPg(), { mx, dev } = C;
    const card = (t, c, body) => `<div class="lgt" style="--c:${c}"><h4>${t}</h4>${body}</div>`;
    let body = "";
    const desk = !this._narrow, hd = desk ? this._lgHead(s) : "";
    if (pg === "start" && desk) body = this._lgStartP(s, C);
    else if (pg === "extras" && desk) body = this._lgExtrasP(s, C);
    else if (pg === "mitreden" && desk) body = this._lgMitrDesk(s, C);
    else if (pg === "erfolge" && desk) body = this._lgErfDesk(s, C);
    else if (pg === "start") body = `<div class="lgtop">${C.b1}${C.b2}</div><div class="lg2">${this._lgRingCard(s, C)}${this._lgWirkung(s)}</div>${C.up}${this._lgMond()}`;
    else if (pg === "neu" && desk) body = this._lgNeuDesk(s, C);
    else if (pg === "neu") body = `${C.nAll}${this._lgZeit(s)}<div class="lg2 s3row">${C.s3}</div>`;
    else if (pg === "bilder") body = this._lgBilderPage(s, C);
    else if (pg === "erfolge") body = this._lgErfPage(s, C);
    else if (pg === "extras") body = `<div class="lgt" style="--c:#2dd4bf"><h4>Deine Extras</h4>${this._lgRegRows("extras", C) || C.x3.filter((r) => r[0] === "xr").map((r) => r[1]).join("")}${C.x3.filter((r) => r[0] === "x").map((r) => r[1]).join("")}</div>`;
    else if (pg === "max" && desk && !(mx || dev)) body = this._lgMaxMuster(s, C);
    else if (pg === "max") body = (mx || dev) && desk ? this._lgMaxDesk(s) : mx || dev ? `${this._lgMxTabCard()}${this._mxSection()}${this._mqCards()}` : `${C.up}<div class="lgt lgnote2x"><b>Das Max-Cockpit</b><small>Haus-Autopilot, Wächter, Woche voraus, Was-wäre-wenn und mehr – an einem Ort. Mit Sponsor Max bekommst du es als eigenen Reiter in der Modulleiste.</small></div>`;
    else if (pg === "mitreden") body = this._lgMitreden(s, C);
    else if (pg === "support") body = desk ? this._lgSupDesk(s, C) : C.sup;
    else if (pg === "look") body = `${desk ? this._lgLookPrev(s, C) : ""}${C.b4b}${this._lgVitrineCard(s, C)}${desk ? this._lgLookKarten(C) : card("Kopf &amp; Ruhemodus", "#a78bfa", this._lgRegRows("look", C) || C.x3.filter((r) => r[0] === "lk").map((r) => r[1]).join(""))}`;
    else if (pg === "konto") body = this._lgKonto(s, C);
    if (desk && !["start", "extras", "erfolge", "mitreden", "neu", "support", "max"].includes(pg)) body = hd + body;
    return `<div class="lgpg" data-pg="${pg}">${body}</div>`;
  }
  /* Extras-Register aus dem Kern (lounge_get): die Seite zeichnet sich aus der Liste; ohne Antwort greift die bisherige Zeile */
  _lgRegLoad() {
    if (!this._hass || this._lgRegBusy) return Promise.resolve();
    this._lgRegBusy = true;
    return this._hass.callWS({ type: "fenster_heizung/lounge_get" }).then((r) => { this._lgReg = r; this._lgRegBusy = false; if (this._loOpen) this._render(); }).catch(() => { this._lgRegBusy = false; });
  }
  _lgRegRows(seite, C) {
    const R = this._lgReg; if (!R || !Array.isArray(R.extras)) { if (!this._lgReg) this._lgRegLoad(); return ""; }
    const { li, sw, seg } = C, mx = C.mx || C.dev;
    return R.extras.filter((e) => e.seite === seite).map((e) => {
      const tag = e.ab === "max" ? ` <span class="lggd">★</span>` : "";
      if (e.art === "wahl") {
        const tier = R.tier, ok = (o) => !o[2] || (R.aktiv && tier === "max");
        return li(esc(e.name), `<span class="gschs">${e.optionen.map((o) => `<button class="gsch ${String(e.wert) === String(o[0]) ? "sel" : ""}${ok(o) ? "" : " lgmxo"}" data-act="lgxreg" data-e="${e.id}" data-k="${o[0]}" ${ok(o) && this._admin() ? "" : "disabled"}>${esc(o[1])}${ok(o) ? "" : " ★"}</button>`).join("")}</span>`);
      }
      const off = !e.frei || !this._admin();
      return li(esc(e.name) + tag, `<button class="sw ${e.wert ? "on" : ""}" data-act="lgxreg" data-e="${e.id}" data-k="${e.wert ? 0 : 1}" aria-pressed="${!!e.wert}" aria-label="${esc(e.name)}" ${off ? "disabled" : ""}></button>`, !e.frei ? (e.ab === "max" ? "Mit Sponsor Max" : "Mit Sponsoring") : esc(e.hinweis || ""));
    }).join("");
  }
  _lgRegSet(id, val) {
    const e = this._lgReg && this._lgReg.extras.find((x) => x.id === id); if (!e || !e.frei) return;
    const v = e.art === "schalter" ? (val === "1" || val === 1 || val === true) : val;
    e.wert = v; this._render();
    this._spnPref({ [id]: v });
  }
  /* Konto: Stand des Sponsorings, Anmeldung, Ansicht der Lounge */
  _lgKonto(s, C) {
    const { mx, dev, li, seg } = C, adm = this._admin();
    const days = s.days, ring = days != null && !dev ? this._lgRing(Math.max(0, Math.min(1, days / 365)), 120, mx ? "#fbbf24" : "#f472b6", String(Math.max(0, days)), days === 1 ? "Tag übrig" : "Tage übrig") : this._gx(mx ? "crown" : "heartGem", 96, { on: true });
    const renew = !dev && days != null && days <= (mx ? 14 : 30) ? `<a class="btn2 ${mx ? "lggold" : "lgpk"}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${mx ? "★ Max verlängern" : "♥ Verlängern"}</a>` : "";
    const sub = [dev ? "Entwickler-Zugang: alle Extras und Max sind frei" : mx ? "Sponsor Max" : "Sponsor", s.since ? "seit " + esc(this._spnDate(s.since)) : "", s.max_ended ? `Max ist am ${esc(this._spnDate(s.max_ended))} ausgelaufen` : "",
      s.source === "github" ? "über GitHub" : s.source ? "mit Schlüssel" : ""].filter(Boolean).join(" · ");
    const acc = `<div class="lgt lgkonto" style="--c:${mx ? "#fbbf24" : "#f472b6"}"><div class="lgkr"><span data-act="lgxegg" data-k="krone10">${ring}</span><span class="n"><b>${dev ? "Entwickler" : mx ? "★ Sponsor Max" : "♥ Sponsor"}</b><small>${sub}</small>${renew ? `<span class="lgbtns">${renew}</span>` : ""}</span></div></div>`;
    /* Erinnerung vor Ablauf (Backend meldet 14 und 3 Tage vorher): Schalter aus dem Register, Ziel = Handy-Dienst oder nur Home Assistant */
    const P = s.saved_prefs || s.prefs || {}, N = (this._hass && this._hass.services && this._hass.services.notify) || {}, svcs = Object.keys(N).filter((k) => /^mobile_app_/.test(k)).slice(0, 6);
    const cur = P.remind_svc || "", chips = [["", "Nur in Home Assistant"], ...svcs.map((k) => ["notify." + k, k.replace(/^mobile_app_/, "").replace(/_/g, " ")])];
    const rem = `<div class="lgt" style="--c:#38bdf8"><h4>Erinnerung vor Ablauf</h4>${this._lgRegRows("konto", C)}${P.remind !== false ? li("Meldung auf", `<span class="gschs">${chips.map(([k, t]) => `<button class="gsch ${cur === k ? "sel" : ""}" data-act="lgxsvc" data-k="${esc(k)}" ${adm ? "" : "disabled"}>${esc(t)}</button>`).join("")}</span>`, "Sie kommt 14 und 3 Tage vor dem Ablauf") : ""}</div>`;
    return `${acc}${rem}${this._lgSiegel()}${this._lgKetten()}${this._lgErfKonto()}${!this._narrow ? this._lgKontoKarten(s, C) : ""}${C.up}${this._narrow ? this._lgFoot || "" : ""}`;
  }
  /* Max-Cockpit als Reiter in der Modulleiste (je Gerät) */
  _mxTab() { try { const o = JSON.parse(localStorage.getItem("fh_mxtab") || "{}"); return { on: !!o.on, pos: typeof o.pos === "string" ? o.pos : "after:st", tile: !!o.tile, dock: !!o.dock, head: !!o.head }; } catch (_) { return { on: false, pos: "after:st", tile: false, dock: false, head: false }; } }
  /* Wo das Cockpit erscheint (je Gerät, nur Max und Entwickler): Reiter, Kachel auf der Startseite, Tablet-Dock, Knopf „Max“ im Kopf */
  _mxOk() { return !!(this._lgMax() || this._spnS().state === "dev"); }
  _mxTileOn() { return this._mxOk() && this._mxTab().tile; }
  _mxDockOn() { return this._mxOk() && this._mxTab().dock; }
  _mxHeadOn() { return this._mxOk() && this._mxTab().head; }
  _mxSum() {
    const n = this._mxA && this._mxA.props ? this._lgMxOpenN() : null, W = this._mxW && this._mxW.cfg;
    return mxSummary(n, W ? W.on !== false : null, this._ver || "");
  }
  _mxTileHtml() {
    if (this._mxLoad) this._mxLoad();
    const n = this._lgMxOpenN(), sz = this._hzKs ? this._hzKs() : "m", sum = this._mxSum();
    if (!this._hzNew || !this._hzNew()) return `<button class="hzt" data-act="lgxmxopen"><span class="hti">${this._gx("crown", 22, { on: true })}</span><b>Max-Cockpit</b><small>${esc(sum)}</small>${n ? `<i class="sdot">${n}</i>` : ""}</button>`;
    return `<button class="hzk z-${n ? "hint" : "ok"} sz-${sz}" lang="de" data-act="lgxmxopen" aria-label="Max-Cockpit: ${esc(sum)}"><i class="hzdot" aria-hidden="true"></i>
      <div class="hzkh"><span class="hzki">${this._gx("crown", sz === "s" ? 26 : 32, { on: true })}</span><span class="hzkn"><b>Max-Cockpit</b><small>Sponsor Max${n ? ` · ${n} neu` : ""}</small></span></div>
      <div class="hzks">${esc(sum)}</div></button>`;
  }
  _mxTabSet(o) { try { localStorage.setItem("fh_mxtab", JSON.stringify({ ...this._mxTab(), ...o })); } catch (_) { /* egal */ } }
  _mxTabOn() { return this._mxTab().on && (this._lgMax() || this._spnS().state === "dev"); }
  _mxTabHtml() {
    const n = this._lgMxOpenN();
    return `<button class="mtab lgmxt" data-act="lgxmxopen" aria-label="Max-Cockpit">${this._gx("crown", 20, { on: true })}<span><small>Sponsor Max</small><b>Cockpit</b></span>${n ? `<i class="sdot">${n}</i>` : ""}</button>`;
  }
  _mxIns(arr) {
    if (!this._mxTabOn()) return arr.join("");
    if (this._mxLoad) this._mxLoad();
    const ids = this._mdList().map((m) => m.id), pos = this._mxTab().pos;
    let i = arr.length;
    if (pos === "first") i = 0; else if (pos.startsWith("after:")) { const j = ids.indexOf(pos.slice(6)); i = j < 0 ? arr.length : j + 1; }
    return [...arr.slice(0, i), this._mxTabHtml(), ...arr.slice(i)].join("");
  }
  _lgMxTabCard() {
    const t = this._mxTab(), ml = this._mdList(), adm = this._admin();
    const posOpts = [["first", "Ganz vorn"], ...(ml.some((m) => m.id === "st") ? [["after:st", "Nach Start"]] : []), ["end", "Am Ende"]];
    const sw = `<button class="sw ${t.on ? "on" : ""}" data-act="lgxmxtab" aria-pressed="${t.on}" aria-label="Als Reiter in der Modulleiste" ${adm ? "" : "disabled"}></button>`;
    const chips = ml.map((m) => `<button class="gsch ${t.pos === "after:" + m.id ? "sel" : ""}" data-act="lgxmxpos" data-k="after:${esc(m.id)}">${esc(m.short)}</button>`).join("");
    const opt = (k, n, sm) => `<div class="lgli"><span><span>${n}</span><small>${sm}</small></span><button class="sw ${t[k] ? "on" : ""}" data-act="lgxmxopt" data-k="${k}" aria-pressed="${!!t[k]}" aria-label="${n}" ${adm ? "" : "disabled"}></button></div>`;
    return `<div class="lgt" style="--c:#fbbf24"><h4>Wo erscheint das Cockpit?</h4>
      <div class="lgli"><span><span>Heute</span><small>${esc(this._mxSum() || "Wird geladen …")}</small></span></div>
      <div class="lgli"><span><span>Als Reiter in der Modulleiste</span><small>Neben „Übersicht · Start“ und den Modulen – gilt nur auf diesem Gerät</small></span>${sw}</div>
      ${t.on ? `<div class="lgli"><span><span>Position</span><small>Wo der Reiter oben steht</small></span><span class="gschs">${posOpts.map(([k, l]) => `<button class="gsch ${t.pos === k ? "sel" : ""}" data-act="lgxmxpos" data-k="${k}">${l}</button>`).join("")}</span></div>
      <div class="lgmxpos"><small>oder direkt nach</small><span class="gschs">${chips}</span></div>` : ""}
      ${opt("tile", "Kachel auf der Startseite", "Die Zusammenfassung als Kachel")}${opt("dock", "Im Tablet-Dock", "Eigener Punkt nach „Start“, das letzte Modul rutscht nach „Mehr“")}${opt("head", "Knopf „Max“ im Kopf", "Öffnet direkt das Cockpit statt der Lounge")}</div>`;
  }
  _lg2Act(a, b) {
    const k = b.dataset.k;
    if (this._lg8Act(a, b) || this._lg3Act(a, b) || this._lgErfAct(a, b) || this._lg5Act(a, b) || this._lg6Act(a, b)) return true;
    if (a === "lgxsvc") { this._spnPref({ remind_svc: k }); return true; }
    if (a === "lgxreg") { this._lgRegSet(b.dataset.e, k); return true; }
    if (a === "lgxpg") { this._lgPage = k; this._render(); try { this.shadowRoot.getElementById("main").scrollTop = 0; } catch (_) { /* egal */ } return true; }
    if (a === "lgxmxtab") { this._mxTabSet({ on: !this._mxTab().on }); this._render(); return true; }
    if (a === "lgxmxpos") { this._mxTabSet({ pos: k, on: true }); this._render(); return true; }
    if (a === "lgxmxopt") { const k = b.dataset.k; if (["tile", "dock", "head"].includes(k) && this._admin()) { this._mxTabSet({ [k]: !this._mxTab()[k] }); this._render(); } return true; }
    if (a === "lgxmxopen") { this._loOpen = true; this._lgPage = "max"; this._labOpen = false; this._igOpen = false; this._stOpen = false; this._modal = null; this._renderModal(); this._render(); this._spnLoad().then(() => this._render()); return true; }
    return false;
  }
