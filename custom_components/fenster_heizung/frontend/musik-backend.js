/* Strom & Wärme · Modul 23 Musik · Musik-Backend (v0.1, In Entwicklung)
   Eigene Seite in der Seitenleiste, nur für Administratoren. Hier wird Musik eingerichtet –
   bedient wird sie nur im Tablet-Modus. v0.1: Übersicht mit Prüfung, Lautsprecher mit Testton, AirPlay-Suche. */
(() => {
  const VER = "0.1";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const P = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    home: P('<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
    src: P('<path d="M4 6h16M4 12h16M4 18h10"/>'),
    lib: P('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    spk: P('<rect x="6" y="2" width="12" height="20" rx="3"/><circle cx="12" cy="14" r="3.5"/><circle cx="12" cy="6.5" r="1"/>'),
    grp: P('<path d="M9 15l6-6M10 6l1-1a4 4 0 0 1 6 6l-1 1M14 18l-1 1a4 4 0 0 1-6-6l1-1"/>'),
    fav: P('<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>'),
    bell: P('<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21a2 2 0 0 0 4 0"/>'),
    bolt: P('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    tab: P('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M11 16h2"/>'),
    user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    sys: P('<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'),
    menu: P('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    play: P('<path d="M7 4l13 8-13 8z"/>'),
    air: P('<path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/><path d="M12 15l5 6H7z"/>'),
    ref: P('<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>'),
  };
  const NAV = [
    ["ueb", "Übersicht", "home", ""], ["src", "Quellen", "src", "v0.3"], ["lib", "Bibliothek", "lib", "v0.3"], ["spk", "Lautsprecher", "spk", ""],
    ["grp", "Räume & Gruppen", "grp", "v0.5"], ["fav", "Playlists & Favoriten", "fav", "v0.7"], ["wk", "Wecker", "bell", "v0.7"],
    ["auto", "Automatik & Durchsagen", "bolt", "v0.9"], ["tab", "Tablet & Kacheln", "tab", "v0.5"], ["usr", "Zugriff & Benutzer", "user", "v0.9"], ["sys", "System & Protokoll", "sys", ""],
  ];
  const PLAN = {
    src: ["Quellen", "Musikordner (NAS über SMB, /media), Internetradio, später Podcasts und Hörbücher. Mit Einlese-Fortschritt und Zeitplan."],
    lib: ["Bibliothek", "Titel, Alben und Interpreten pflegen, Cover tauschen, Prüfliste für Dateien ohne Angaben – deine Musikdateien bleiben unangetastet."],
    grp: ["Räume & Gruppen", "Feste und lose Gruppen, AirPlay-Gruppen im Gleichtakt, Versatz je Raum ausgleichen."],
    fav: ["Playlists & Favoriten", "Playlists anlegen und sortieren, Favoriten für Start-Kachel und Wandansicht."],
    wk: ["Wecker", "Zeiten, Tage, Raum, Quelle, sanftes Lauterwerden, Licht und Ansage."],
    auto: ["Automatik & Durchsagen", "Regeln mit anderen Modulen, Ruhezeiten, Lautstärke für Durchsagen. Rauchmelder-Stopp ist immer an."],
    tab: ["Tablet & Kacheln", "Mini-Player im Kopf, Start-Kachel, Wandansicht mit Cover, Tablet als Lautsprecher."],
    usr: ["Zugriff & Benutzer", "Wer bedienen und wer einrichten darf, Kindersicherung, Lautstärke-Grenzen je Raum."],
  };
  const CSS = `
  :host{display:block;height:100%;background:#f8fafc;color:#0f172a;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
  *{box-sizing:border-box}
  .wrap{display:flex;height:100%;min-height:100vh}
  .side{width:272px;flex:none;background:#0f172a;color:#cbd5e1;padding:18px 12px;display:flex;flex-direction:column;gap:3px}
  .logo{display:flex;gap:10px;align-items:center;margin:0 6px 16px}.logo img{width:36px;height:36px;border-radius:50%}
  .logo b{display:block;color:#fff;font-size:16px}.logo span{font-size:11px;color:#94a3b8}
  .nv{display:flex;gap:10px;align-items:center;padding:10px 12px;white-space:nowrap;border-radius:9px;font-size:14px;cursor:pointer;border:0;background:none;color:inherit;text-align:left;width:100%;font:inherit}
  .nv:hover{background:#1e293b}.nv.on{background:#0d9488;color:#fff}.nv em{margin-left:auto;font-style:normal;font-size:10px;color:#64748b;border:1px solid #334155;border-radius:6px;padding:1px 5px}
  .nv.on em{color:#ccfbf1;border-color:#5eead4}
  .ver{margin-top:auto;font-size:11px;color:#64748b;padding:6px}
  .main{flex:1;padding:26px 30px;min-width:0;overflow:auto}
  .top{display:none;align-items:center;gap:10px;margin-bottom:12px}.top button{border:0;background:#e2e8f0;border-radius:9px;padding:8px;cursor:pointer;color:#0f172a}
  .hd{display:flex;align-items:center;gap:10px;margin-bottom:18px;flex-wrap:wrap}.hd>div:first-child{flex:1;min-width:220px}
  h1{font-size:26px;margin:0}.hd span{font-size:14px;color:#64748b}
  .btn{display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font:600 14px inherit;font-family:inherit;cursor:pointer;color:#0f172a}
  .btn.pri{background:#0d9488;color:#fff;border-color:#0d9488}.btn[disabled]{opacity:.5;cursor:default}
  .k4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:16px}
  .k{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px}.k span{font-size:13px;color:#64748b}.k b{display:block;font-size:28px;margin:4px 0}.k em{font-style:normal;font-size:13px;color:#64748b}
  .g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px;margin-bottom:16px}.card h2{font-size:17px;margin:0 0 12px}
  .chk{padding:10px 12px;border-radius:9px;margin-bottom:8px;font-size:14px;display:flex;gap:8px}
  .chk.ok{background:#f0fdfa;color:#115e59}.chk.warn{background:#fffbeb;color:#92400e}.chk.bad{background:#fef2f2;color:#991b1b}.chk.info{background:#f1f5f9;color:#475569}
  .ev{font-size:14px;padding:9px 0;border-bottom:1px solid #f1f5f9;color:#334155;display:flex;gap:12px}.ev em{font-style:normal;color:#94a3b8;font-weight:600;flex:none;width:92px}
  table{width:100%;border-collapse:collapse;font-size:14px}th{text-align:left;color:#64748b;font-weight:600;font-size:12px;padding:8px;border-bottom:1px solid #e2e8f0;white-space:nowrap}
  td{padding:10px 8px;border-bottom:1px solid #f1f5f9;color:#334155;vertical-align:middle}td b{color:#0f172a}
  .st{padding:3px 9px;border-radius:8px;font-size:12px;font-weight:600;white-space:nowrap}.st.on{background:#ccfbf1;color:#115e59}.st.off{background:#fee2e2;color:#991b1b}
  .pv{padding:3px 8px;border-radius:7px;font-size:12px;background:#e2e8f0;color:#334155;font-weight:600;white-space:nowrap}.pv.v2{background:#ede9fe;color:#5b21b6}.pv.air{background:#e0e7ff;color:#3730a3}
  .lnk{border:0;background:none;color:#0d9488;font:600 13px inherit;font-family:inherit;cursor:pointer;padding:4px 0;display:inline-flex;gap:5px;align-items:center}.lnk[disabled]{color:#94a3b8;cursor:default}
  .sm{font-size:12px;color:#64748b}.empty{text-align:center;padding:30px 10px;color:#64748b}
  .plan{max-width:640px}.plan .badge{display:inline-block;background:#fef3c7;color:#92400e;font-weight:700;font-size:12px;border-radius:8px;padding:4px 10px;margin-bottom:10px}
  .toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0f172a;color:#fff;padding:12px 18px;border-radius:12px;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);z-index:9}
  .off{max-width:560px;margin:60px auto;text-align:center}.off h1{margin-bottom:10px}
  @media (max-width:900px){.side{display:none}.side.open{display:flex;position:fixed;inset:0 auto 0 0;z-index:5}.top{display:flex}.k4{grid-template-columns:repeat(2,minmax(0,1fr))}.g2{grid-template-columns:1fr}.main{padding:16px}}
  `;
  const zeit = (t) => { const d = new Date(t * 1000), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const ZST = { idle: "bereit", playing: "spielt", paused: "pausiert", off: "aus", on: "an", standby: "Standby", buffering: "lädt" };
  const mb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

  class SwMusikBackend extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); this._v = "ueb"; this._d = null; this._busy = {}; this._side = false; }
    set hass(h) { const first = !this._hass; this._hass = h; if (first) { this._load(); this._t = setInterval(() => this._load(), 15000); } }
    set narrow(n) { this._narrow = n; }
    set panel(p) { this._panel = p; }
    disconnectedCallback() { clearInterval(this._t); this._t = null; }
    connectedCallback() { if (this._hass && !this._t) { this._load(); this._t = setInterval(() => this._load(), 15000); } this._render(); }
    async _load() {
      try { this._d = await this._hass.callWS({ type: "fenster_heizung/musik_status" }); this._err = ""; }
      catch (e) { this._err = (e && e.message) || "Musik-Kern antwortet nicht"; }
      this._render();
    }
    _toast(t) { this._tst = t; this._render(); clearTimeout(this._tt); this._tt = setTimeout(() => { this._tst = ""; this._render(); }, 3500); }
    async _ton(eid) {
      this._busy[eid] = true; this._render();
      try { const r = await this._hass.callWS({ type: "fenster_heizung/musik_testton", entity_id: eid }); this._toast(r.text); }
      catch (e) { this._toast((e && e.message) || "Testton nicht möglich"); }
      this._busy[eid] = false; this._load();
    }
    async _air() {
      this._busy.air = true; this._render();
      try { this._d = await this._hass.callWS({ type: "fenster_heizung/musik_airplay" }); this._toast(`${(this._d.airplay || []).length} AirPlay-Geräte gefunden`); }
      catch (e) { this._toast((e && e.message) || "Suche nicht möglich"); }
      this._busy.air = false; this._render();
    }
    _click(e) {
      const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === "nav") { this._v = b.dataset.k; this._side = false; this._render(); }
      else if (a === "menu") { this._side = !this._side; this._render(); }
      else if (a === "ha-menu") { this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })); }
      else if (a === "ton") this._ton(b.dataset.k);
      else if (a === "air") this._air();
      else if (a === "load") this._load();
    }
    _ueb(d) {
      const L = d.lautsprecher || [], on = L.filter((x) => x.online).length, z = (d.db && d.db.zahlen) || {}, ev = d.ereignisse || [];
      const chk = (d.pruefung || []).map((c) => `<div class="chk ${esc(c.k)}">${c.k === "ok" ? "✓" : c.k === "info" ? "i" : "!"} <span>${esc(c.t)}</span></div>`).join("");
      return `<div class="hd"><div><h1>Übersicht</h1><span>Zustand von Musik-Kern, Datenbank, Stream-Adresse und Lautsprechern</span></div><button class="btn" data-a="load">${I.ref} Aktualisieren</button></div>
      <div class="k4"><div class="k"><span>Titel</span><b>${z.titel || 0}</b><em>Bibliothek kommt in v0.3</em></div>
        <div class="k"><span>Lautsprecher</span><b>${on} / ${L.length}</b><em>${L.length - on ? `${L.length - on} offline` : "alle erreichbar"}</em></div>
        <div class="k"><span>AirPlay im Netz</span><b>${d.airplay ? d.airplay.length : "–"}</b><em>${d.airplay ? `gesucht ${zeit(d.airplay_zeit)}` : "noch nicht gesucht"}</em></div>
        <div class="k"><span>Musik-Kern</span><b style="color:${d.db && d.db.ok ? "#0d9488" : "#b91c1c"}">${d.db && d.db.ok ? "bereit" : "Fehler"}</b><em>musik.db · ${d.db && d.db.groesse ? mb(d.db.groesse) : "–"}</em></div></div>
      <div class="g2"><div class="card"><h2>Prüfung</h2>${chk}</div>
      <div class="card"><h2>Letzte Ereignisse</h2>${ev.length ? ev.map((x) => `<div class="ev"><em>${zeit(x.zeit)}</em><span>${esc(x.text)}</span></div>`).join("") : `<div class="empty">Noch keine Ereignisse – spiel unter „Lautsprecher“ einen Testton ab.</div>`}</div></div>`;
    }
    _spk(d) {
      const L = d.lautsprecher || [];
      const rows = L.map((x) => `<tr><td><b>${esc(x.name)}</b><div class="sm">${esc(x.entity_id)}</div></td><td><span class="pv ${x.treiber === "airplay" ? "air" : ""}">${esc(x.treiber_name)}</span>${x.baustufe ? `<div class="sm">${esc(x.baustufe === "v0.3" ? "eigener Treiber ab v0.3" : x.baustufe)}</div>` : ""}</td>
        <td><span class="st ${x.online ? "on" : "off"}">${x.online ? esc(ZST[x.state] || x.state) : "offline"}</span></td><td>${x.url_ok ? "ja" : `<span class="sm">nein</span>`}</td>
        <td><button class="lnk" data-a="ton" data-k="${esc(x.entity_id)}" ${!x.online || !x.url_ok || this._busy[x.entity_id] ? "disabled" : ""}>${I.play}${this._busy[x.entity_id] ? "läuft …" : "Testton"}</button></td></tr>`).join("");
      const A = d.airplay;
      const air = A == null ? `<div class="empty">Noch nicht gesucht. Die Suche dauert etwa 3 Sekunden.</div>` : !A.length ? `<div class="empty">Keine AirPlay-Geräte gefunden. Home Assistant muss im selben Netzwerk sein (Host-Netzwerk).</div>`
        : `<table><tr><th>Gerät</th><th>Art</th><th>Modell</th><th>Adresse</th></tr>${A.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td><span class="pv ${x.airplay2 ? "v2" : ""}">AirPlay ${x.airplay2 ? 2 : 1}</span></td><td>${esc(x.modell || "–")}</td><td class="sm">${esc(x.host)}</td></tr>`).join("")}</table>`;
      return `<div class="hd"><div><h1>Lautsprecher</h1><span>Alle Lautsprecher aus Home Assistant und AirPlay-Geräte im Netzwerk. Raum und Grenzen festlegen kommt in v0.3.</span></div></div>
      <div class="card"><h2>Aus Home Assistant (${L.length})</h2>${L.length ? `<table><tr><th>Gerät</th><th>Treiber</th><th>Zustand</th><th>Spielt Adressen</th><th></th></tr>${rows}</table>` : `<div class="empty">Keine media_player-Entitäten gefunden.</div>`}
        <p class="sm">Der Testton wird über die eigene Stream-Adresse des Musik-Kerns abgespielt (${esc(d.stream || "keine interne Adresse")}). Die Adresse gilt nur 3 Minuten.</p></div>
      <div class="card"><div class="hd" style="margin-bottom:8px"><div><h2 style="margin:0">AirPlay im Netzwerk</h2><span class="sm">Gefunden über Bonjour – nur ansehen. Abspielen über den eigenen AirPlay-Treiber kommt in v0.3.</span></div>
        <button class="btn pri" data-a="air" ${this._busy.air ? "disabled" : ""}>${I.air} ${this._busy.air ? "Suche läuft …" : "AirPlay suchen"}</button></div>${air}</div>`;
    }
    _sys(d) {
      const z = (d.db && d.db.zahlen) || {};
      return `<div class="hd"><div><h1>System &amp; Protokoll</h1><span>Technische Angaben zum Musik-Kern</span></div></div>
      <div class="card"><h2>Musik-Kern</h2><table>
        <tr><td>Version</td><td><b>Modul 23 · v${esc(d.version || VER)}</b> · In Entwicklung</td></tr>
        <tr><td>Datenbank</td><td>${d.db && d.db.ok ? `musik.db · Schema ${esc(d.db.schema)} · ${mb(d.db.groesse || 0)}` : `Fehler: ${esc((d.db && d.db.fehler) || "unbekannt")}`}</td></tr>
        <tr><td>Tabellen</td><td class="sm">${Object.entries(z).map(([k, v]) => `${esc(k)} ${v}`).join(" · ")}</td></tr>
        <tr><td>Stream-Adresse</td><td>${esc(d.stream || "keine")}/api/fenster_heizung/musik/…</td></tr>
        <tr><td>Sicherung</td><td class="sm">Die Datenbank wird ab v0.3 in die automatische Sicherung (WebDAV/SMB) aufgenommen – ohne die Musikdateien.</td></tr>
      </table></div>`;
    }
    _plan(k) { const p = PLAN[k], n = NAV.find((x) => x[0] === k); return `<div class="plan"><div class="hd"><div><h1>${esc(p[0])}</h1></div></div><div class="card"><span class="badge">Kommt in ${esc(n[3])}</span><p>${esc(p[1])}</p><p class="sm">Der Fahrplan steht im Konzept „Modul 23 – Musik“. Bis dahin ist dieser Bereich nur ein Platzhalter.</p></div></div>`; }
    _render() {
      const d = this._d, nav = NAV.map(([k, t, i, s]) => `<button class="nv ${this._v === k ? "on" : ""}" data-a="nav" data-k="${k}">${I[i]}<span>${esc(t)}</span>${s ? `<em>${s}</em>` : ""}</button>`).join("");
      let body;
      if (!d) body = this._err ? `<div class="off"><h1>Musik-Kern nicht erreichbar</h1><p>${esc(this._err)}</p><button class="btn" data-a="load">Erneut versuchen</button></div>` : `<div class="empty">Wird geladen …</div>`;
      else if (!d.an) body = `<div class="off"><h1>Musik ist ausgeschaltet</h1><p>Schalte „Musik im Tablet“ in Strom &amp; Wärme unter Tablet-Modus → Einstellungen → Module ein.</p></div>`;
      else body = this._v === "ueb" ? this._ueb(d) : this._v === "spk" ? this._spk(d) : this._v === "sys" ? this._sys(d) : this._plan(this._v);
      this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="wrap"><nav class="side ${this._side ? "open" : ""}"><div class="logo"><img src="/fenster_heizung_static/icon.png?v=2" alt=""><div><b>Musik-Backend</b><span>Strom &amp; Wärme · Modul 23</span></div></div>${nav}<div class="ver">v${VER} · In Entwicklung · Build 1</div></nav>
        <main class="main"><div class="top"><button data-a="ha-menu" aria-label="Home-Assistant-Menü">${I.menu}</button><button data-a="menu" aria-label="Bereiche">${I.src}</button><b>Musik-Backend</b></div>${body}</main></div>${this._tst ? `<div class="toast" role="status">${esc(this._tst)}</div>` : ""}`;
      if (!this._bound) { this.shadowRoot.addEventListener("click", (e) => this._click(e)); this._bound = true; }
    }
  }
  if (!customElements.get("sw-musik-backend")) customElements.define("sw-musik-backend", SwMusikBackend);
})();
