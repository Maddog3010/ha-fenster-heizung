class FensterHeizungPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._narrow = false; this._edit = false; this._modal = null; this._dragging = false;
    this._cfg = { layout: { blocks: [], rooms: [], icons: {}, groups: [] }, plans: {}, presence: { mode: "home" } };
    this._gen = { updates: true, summer: { mode: "auto", temp: 18, days: 3 }, wxadj: { on: false, mild: 12, down: 1, frost: 0, up: 1 }, pv: { ...PVDEF } };
    this._learn = {}; this._st = null; this._stOpen = false; this._labOpen = false; this._loOpen = false; this._ortOpen = false; this._igOpen = false; this._pollN = 0;
  }
  connectedCallback() {
    if (this._weg) { this._weg = false; if (this._hass) setTimeout(() => { if (this.isConnected) { this._render(); this._resume(); } }, 0); }   /* wieder eingehängt: Stand nachholen */
    this._ro = new ResizeObserver(() => { if (this._hass && !this._dragging && Math.abs(this.clientWidth - (this._w || 0)) > 24) this._render(); });
    this._ro.observe(this);
    this._ti = setInterval(() => this._tick(), 1000);
    /* Zurück aus einer anderen App: offenes Modul neu laden (der letzte Stand bleibt bis dahin stehen) */
    this._vis = () => { if (document.visibilityState !== "visible" || !this._hass) return; setTimeout(() => this._resume(), 400); };
    document.addEventListener("visibilitychange", this._vis);
  }
  /* Verlassen: Home Assistant legt beim nächsten Öffnen eine neue Seite an. Diese hier darf ab jetzt nichts mehr zeichnen und keine Adresse mehr setzen. */
  disconnectedCallback() { this._weg = true; ["_holdT", "_prT", "_mlT", "_wbT"].forEach((k) => clearTimeout(this[k])); this._ro && this._ro.disconnect(); this._msnRo && this._msnRo.disconnect(); clearInterval(this._ti); clearInterval(this._supW); clearInterval(this._supTimer); if (this._vis) document.removeEventListener("visibilitychange", this._vis); }
  _tick() {
    this._tmTick();
    if (this._sfAlarmTick) this._sfAlarmTick();
    this._visFix();
    if (this._rkTick) this._rkTick();
    if (this._saiTick) this._saiTick();
    if (this._hass && ++this._pollN % 60 === 0) { this._pollGen(); this._mdPoll(); this._adLoad(true); }
    this.shadowRoot.querySelectorAll("[data-since]").forEach((el) => {
      const c = cdown(+el.dataset.since, +el.dataset.need), b = el.querySelector("[data-cd]"), f = el.querySelector("[data-bar]");
      if (b) b.textContent = c.txt; if (f) f.style.width = c.pct + "%"; el.classList.toggle("done", c.left <= 0);
    });
  }
  /* Gleicher Aufbau, neue Zahlen (Konzept K3): Werte, Linienstärken und Füllstände ins behaltene Element übernehmen,
     damit laufende Animationen nicht neu starten. Nur für Elemente mit data-ks. false = Aufbau anders, dann ersetzen. */
  _kkSync(o, n) {
    const A = o.querySelectorAll("*"), B = n.querySelectorAll("*"); if (A.length !== B.length) return false;
    for (let i = 0; i < A.length; i++) if (A[i].tagName !== B[i].tagName) return false;
    for (let i = 0; i < A.length; i++) {
      const x = A[i], y = B[i];
      for (const at of y.attributes) { if (at.name === "id" || at.name === "href" || /url\(#/.test(at.value)) continue; if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value); }
      if (!y.firstElementChild && x.textContent !== y.textContent) x.textContent = y.textContent;
    }
    return true;
  }
  /* Bewegung nur, wenn sichtbar (Konzept H2): Bilder außerhalb des Bildschirms halten an.
     Ein behaltenes Bild wird beim Neuaufbau kurz aus der Seite genommen; eine veraltete Meldung „nicht sichtbar“ darf es nicht anhalten,
     deshalb wird „0“ nur gesetzt, wenn das Bild wirklich außerhalb liegt (und der Takt prüft angehaltene Bilder jede Sekunde nach). */
  _visNow(el) {
    if (!el.isConnected) return false;
    const r = el.getBoundingClientRect(), H = window.innerHeight || 0, W = window.innerWidth || 0;
    return r.width > 0 && r.height > 0 && r.bottom > -40 && r.top < H + 40 && r.right > -40 && r.left < W + 40;
  }
  _visObs() {
    if (typeof IntersectionObserver === "undefined" || !this.shadowRoot) return;
    const io = this._io || (this._io = new IntersectionObserver((es) => es.forEach((e) => { if (e.target.isConnected) e.target.setAttribute("data-vis", e.isIntersecting || this._visNow(e.target) ? "1" : "0"); }), { rootMargin: "40px" }));
    io.disconnect(); this.shadowRoot.querySelectorAll("[data-an]").forEach((el) => io.observe(el));  /* neu beobachten: entfernte Bilder fallen so heraus */
  }
  _visFix() { if (!this.shadowRoot || document.hidden) return; this.shadowRoot.querySelectorAll('[data-vis="0"]').forEach((el) => { if (this._visNow(el)) el.setAttribute("data-vis", "1"); }); }
  /* Laufende CSS-Bewegung über den Neuaufbau retten: Wird ein Element aus der Seite genommen und wieder eingesetzt, beginnt seine
     Animation von vorn (Safari: hält sogar an, bis gescrollt wird). Stand je Element und Animation merken und danach wieder setzen. */
  _animSave(kk) {
    const out = new Map();
    try {
      Object.values(kk).forEach((o) => { if (!o.getAnimations) return; const els = [o, ...o.querySelectorAll("*")];
        const m = new Map();
        o.getAnimations({ subtree: true }).forEach((a) => { const t = a.effect && a.effect.target, i = els.indexOf(t); if (i >= 0 && a.currentTime != null) m.set(`${i}|${a.animationName || ""}`, a.currentTime); });
        if (m.size) out.set(o, m);
      });
    } catch (_) { /* ältere Browser: dann eben von vorn */ }
    return out;
  }
  _animLoad(at) {
    try {
      at.forEach((m, o) => { if (!(o instanceof Element) || !o.isConnected || !o.getAnimations) return; const els = [o, ...o.querySelectorAll("*")];
        o.getAnimations({ subtree: true }).forEach((a) => { const t = a.effect && a.effect.target, v = m.get(`${els.indexOf(t)}|${a.animationName || ""}`); if (v != null) a.currentTime = v; });
      });
    } catch (_) { /* egal */ }
  }
  /* Karten lückenlos (Mauerwerk): jede Karte belegt so viele 2-px-Zeilen wie sie hoch ist und rutscht in die kürzeste Spalte.
     Sofort nach dem Zeichnen gemessen (kein Springen), danach hält ein ResizeObserver es aktuell (Diagramme laden nach). */
  _msn() {
    const sr = this.shadowRoot; if (!sr) return;
    const ro = this._msnRo || (typeof ResizeObserver !== "undefined" ? (this._msnRo = new ResizeObserver((es) => es.forEach((e) => this._msnSpan(e.target)))) : null);  /* eigener Beobachter: this._ro beobachtet die Breite des Panels */
    if (ro) ro.disconnect();
    sr.querySelectorAll(".hero.m3x > .m3ss").forEach((sc) => this._msnSpan(sc));  /* nur beim Neuaufbau messen: beobachtet würde Ring → Textumbruch → Höhe → Szenenbreite → Ring endlos hin und her springen */  /* Energie-Szene: Breite für Ring und Text */
    sr.querySelectorAll(".mublks").forEach((g) => {
      const items = [...g.children]; if (items.length < 2) return;
      g.classList.remove("mauer"); const hs = items.map((it) => it.getBoundingClientRect().height);
      g.classList.add("mauer"); items.forEach((it, i) => { it.style.gridRowEnd = `span ${Math.max(1, Math.ceil((hs[i] + 14) / 2))}`; if (ro) ro.observe(it); });
    });
  }
  _msnSpan(it) { if (it.classList.contains("m3ss")) { const w = Math.round(it.getBoundingClientRect().width); if (w && it.parentElement) it.parentElement.style.setProperty("--m3w", w + "px"); return; } if (!it.parentElement || !it.parentElement.classList.contains("mauer")) return; const sp = `span ${Math.max(1, Math.ceil((it.getBoundingClientRect().height + 14) / 2))}`; if (it.style.gridRowEnd !== sp) it.style.gridRowEnd = sp; }
  /* Nach Rückkehr in die App oder neuer Verbindung zu Home Assistant: Daten des offenen Moduls frisch holen.
     Die angezeigten Werte bleiben stehen, bis die neuen da sind – nichts springt auf 0. */
  _resume() {
    if (!this._hass || !this.isConnected) return;
    this._feCheck();   /* nach einem Neustart: wurde inzwischen eine andere Version installiert? */
    const m = this._mdActive && this._mdActive();
    if (m === "ev") { this._wbLoad(true); this._wbStatLoad(true); this._wbFcLoad(true); }
    if (m === "gs") this._gsLoad(true);
    if (m === "sf") { this._sfxRetry = 0; this._sfxLoad(true); }
    if (m === "ef" && this._efxD && this._efxD.err) this._efxLoad(true);
  }
  set hass(h) {
    const first = !this._hass;
    if (h && h.connection && h.connection !== this._hcon) {  /* Verbindung neu aufgebaut → sobald bereit, nachladen */
      this._hcon = h.connection;
      try { h.connection.addEventListener("ready", () => { if (this._hass && this._hass.connection === h.connection) setTimeout(() => this._resume(), 300); }); } catch (_) { /* ältere Home-Assistant-Version */ }
    }
    this._hass = this._errWrap(h);   /* Fehler-Statistik: fehlgeschlagene eigene Befehle ins Fehlerprotokoll (eigene Kopie) */
    if (first) this._load();
    /* Tippt jemand gerade in ein Suchfeld (Katalog im Baukasten), wird nicht neu gezeichnet: Das Feld würde sonst verschwinden und die Tastatur schließen. Nach dem Tippen wird nachgeholt. */
    const fo = this.shadowRoot && this.shadowRoot.activeElement;
    if (fo && fo.classList && (fo.classList.contains("grkq") || fo.classList.contains("grzr"))) this._renderHeld = true; else { this._renderHeld = false; this._render(); }
    if (this._modal && !this._weg) this._mlPruefe();   /* jedes offene Fenster folgt den Werten, die es zeigt */
  }
  /* ================= Fenster, Schalter und Scrollstellen: eine Regel für alle Module =================
     Früher standen vier Fensterarten in einer Liste, die bei neuen Werten mitgezeichnet wurden. Alle anderen blieben stehen: Der Schalter war
     umgelegt, das Fenster zeigte den alten Stand. Jetzt merkt sich jedes Fenster, welche Entitäten es beim Zeichnen gelesen hat, und wird neu
     gezeichnet, sobald sich eine davon ändert. Nie während einer Eingabe, eines Tipps oder beim Scrollen. */
  _mlMit(tun) {
    const h = this._hass; if (!h || !h.states || this._mlRec) return tun();
    const rec = this._mlRec = new Set(), roh = h.states;
    this._hass = { ...h, states: new Proxy(roh, { get(t, k) { if (typeof k === "string") rec.add(k); return t[k]; }, has(t, k) { if (typeof k === "string") rec.add(k); return k in t; } }) };
    const ers = this._hass;
    try { return tun(); } finally { this._mlRec = null; if (this._hass === ers) this._hass = h; this._mlIds = rec; this._mlStand = roh; this._mlFuer = this._modal; }
  }
  _mlSchmutzig(box) {   /* getippt, aber noch nicht übernommen: Fenster nicht anfassen */
    for (const e of box.querySelectorAll("input,textarea,select")) {
      if (e.tagName === "SELECT") { const o = [...e.options], vor = o.findIndex((x) => x.defaultSelected); if (e.selectedIndex !== (vor < 0 ? (e.multiple || !o.length ? -1 : 0) : vor)) return true; }
      else if (e.type === "checkbox" || e.type === "radio") { if (e.checked !== e.defaultChecked) return true; }
      else if (e.type === "file") { if (e.value) return true; }
      else if (e.type !== "hidden" && e.value !== e.defaultValue) return true;
    }
    return false;
  }
  _mlPruefe() {
    const m = this._modal, box = this.shadowRoot && this.shadowRoot.getElementById("modal"), neu = this._hass && this._hass.states, alt = this._mlStand;
    if (!m || !box || !box.firstElementChild || this._mlFuer !== m || !this._mlIds || !neu || !alt || alt === neu) return;
    let anders = false; for (const id of this._mlIds) if (alt[id] !== neu[id]) { anders = true; break; }
    if (!anders) return;
    clearTimeout(this._mlT);
    const ae = this.shadowRoot.activeElement, warte = (ms) => { this._mlT = setTimeout(() => this._mlPruefe(), ms); };
    if (this._press || this._dragging || (this._hold && Date.now() < this._hold)) { warte(300); return; }
    if ((ae && box.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) || this._mlSchmutzig(box)) { warte(1500); return; }
    const seit = performance.now() - (this._mlZ || -1e4); if (seit < 700) { warte(720 - seit); return; }   /* höchstens rund einmal pro Sekunde */
    this._mlZ = performance.now();
    const st = this._scListe(box); this._renderModal(); this._scZurueck(box, st);
  }
  /* Gescrollte Listen innerhalb einer Seite oder eines Fensters: Stelle über den Neuaufbau hinweg behalten (nicht mehr je Liste einzeln eingetragen) */
  _scListe(wurzel) {
    const out = [], S = this._scBew; if (!S || !wurzel) return out;
    S.forEach((e) => {
      if (!e.isConnected) { S.delete(e); return; }
      if (!wurzel.contains(e) || (!e.scrollTop && !e.scrollLeft)) return;
      const kl = this._scKl(e); out.push({ kl, n: [...wurzel.querySelectorAll(e.localName)].filter((x) => this._scKl(x) === kl).indexOf(e), y: e.scrollTop, x: e.scrollLeft });
    });
    return out;
  }
  _scKl(e) { return e.localName + "|" + String((e.getAttribute && e.getAttribute("class")) || "").trim().split(/\s+/)[0]; }
  _scZurueck(wurzel, st) {
    st.forEach((s) => { const e = [...wurzel.querySelectorAll(s.kl.split("|")[0])].filter((x) => this._scKl(x) === s.kl)[s.n]; if (!e) return;
      if (s.y && Math.abs(e.scrollTop - s.y) > 1) e.scrollTop = s.y; if (s.x && Math.abs(e.scrollLeft - s.x) > 1) e.scrollLeft = s.x; });
  }
  /* Schalter einer Entität: sofort sichtbar umlegen, dann schalten. Bis Home Assistant den neuen Zustand meldet (höchstens 6 s), gilt die Wahl;
     klappt es nicht, springt er zurück und es steht da, warum. */
  _schalte(ids, an, b) {
    const L = [].concat(ids).filter(Boolean); if (!L.length) return;
    const S = this._swSoll || (this._swSoll = {}), zeichne = () => { this._render(); if (this._modal) this._renderModal(); };
    L.forEach((e) => { S[e] = { an, t: Date.now() }; });
    if (b && b.classList) { b.classList.toggle("on", an); ["aria-checked", "aria-pressed"].forEach((x) => { if (b.hasAttribute(x)) b.setAttribute(x, String(an)); }); }
    const art = L[0].split(".")[0];
    Promise.resolve(this._hass.callService(art, an ? "turn_on" : "turn_off", { entity_id: L.length === 1 ? L[0] : L }))
      .catch(() => { L.forEach((e) => { delete S[e]; }); this._toast("Schalten hat nicht geklappt"); zeichne(); });
    zeichne();
    setTimeout(() => { const offen = L.filter((e) => S[e] && Date.now() - S[e].t >= 5900); if (offen.length) { offen.forEach((e) => { delete S[e]; }); zeichne(); } }, 6000);
  }
  _istAn(eid, st) {
    const an = !!st && st.state === "on", s = this._swSoll && this._swSoll[eid];
    if (!s) return an;
    if (an === s.an || Date.now() - s.t > 6000) { delete this._swSoll[eid]; return an; }
    return s.an;
  }
  set narrow(v) { this._narrow = v; this._render(); }
  set panel(_) {}
  set route(_) {}

  async _load() {
    try {
      const r = await this._hass.callWS({ type: "fenster_heizung/get_state" });
      this._cfg = { layout: { blocks: [], rooms: [], icons: {}, groups: [], ...(r.layout || {}) }, plans: r.plans || {}, presence: r.presence || { mode: "home" } };
      this._ver = r.version || ""; this._haus = r.haus || null; this._feChk(this._ver);
      this._st = r.status || null;
      this._gen = { updates: true, summer: { mode: "auto", temp: 18, days: 3 }, wxadj: { on: false, mild: 12, down: 1, frost: 0, up: 1 }, ...(r.general || {}) };
      this._gen.summer = { mode: "auto", temp: 18, days: 3, ...(this._gen.summer || {}) };
      this._gen.wxadj = { on: false, mild: 12, down: 1, frost: 0, up: 1, ...(this._gen.wxadj || {}) };
      this._gen.pv = { ...PVDEF, ...(this._gen.pv || {}) };
      this._gen.frost = { ...FRDEF, ...(this._gen.frost || {}) };
      this._mdApply(r);
      this._cfgOk = true; this._cfgTry = 0;
    } catch (e) {
      /* Laden fehlgeschlagen (z. B. Home Assistant startet gerade neu): Standardwerte nur anzeigen, nie speichern – sonst würden
         Messräume, Gruppen, Farben und Fotos mit leeren Werten überschrieben. Nach kurzer Zeit neu versuchen. */
      this._cfgOk = false; this._cfgTry = (this._cfgTry || 0) + 1;
      if (this._cfgTry <= 6) setTimeout(() => { if (!this._cfgOk && this._hass) this._load(); }, 5000 * this._cfgTry);
    }
    this._cfgReady = true;
    if (this._cfgOk && this._admin()) this._msRescueLoad();
    try { await this._tmLoad(); } catch (_) { /* Tablet-Modus ist optional */ }
    try { await this._spnLoad(); this._spnApply(); } catch (_) { /* Sponsor-Bereich ist optional */ }
    try { await this._saiLoad(); await this._advLoad(); } catch (_) { /* Weihnachts-Theme ist optional */ }
    if (this._admin()) this._supWatch();
    if (this._admin()) { this._stsInit(); this._errInit(); this._umfInit(); }
    try { if (this._admin() && new URLSearchParams(location.search).get("support") === "1") { history.replaceState(null, "", location.pathname); this._supOpen(); } } catch (_) { /* Link aus der Handy-Mitteilung */ }
    try { this._upd = await this._hass.callWS({ type: "fenster_heizung/get_update" }); } catch (_) { this._upd = null; }
    if (vbeta(this._ver)) { try { this._blG = await this._hass.callWS({ type: "fenster_heizung/beta_gate" }); } catch (_) { this._blG = null; } }  /* Beta-Freigabe, für alle Nutzer */
    this._adLoad(true);
    this._render();
  }
  _admin() { return !!(this._hass && this._hass.user && this._hass.user.is_admin); }
  _saveLayout() {
    if (!this._cfgOk) { this._toast("Einstellungen werden noch geladen – bitte gleich noch einmal"); if (this._hass) this._load(); return; }
    this._hass.callWS({ type: "fenster_heizung/set_layout", layout: this._cfg.layout }).then(() => this._hsPoll()).catch(() => this._toast("Layout konnte nicht gespeichert werden")); }
  _toast(msg) {
    const t = this.shadowRoot.getElementById("toast"); if (!t) return;
    t.innerHTML = `<div class="toast">${esc(msg)}</div>`; clearTimeout(this._tt);
    this._tt = setTimeout(() => (t.innerHTML = ""), 2600);
  }

  _my() { try { const j = JSON.parse(localStorage.getItem("fh_my") || "{}"); return { on: !!j.on, hidden: j.hidden || [], order: j.order || [], hb: j.hb || [] }; } catch (_) { return { on: false, hidden: [], order: [], hb: [] }; } }
  _mySet(m) { try { localStorage.setItem("fh_my", JSON.stringify(m)); } catch (_) { /* privater Modus */ } }
  _collect(raw) {
    const l = this._collect0(), my = this._my();
    if (raw || this._edit || !my.on) return l;
    const v = l.filter((r) => !my.hidden.includes(r.id));
    return my.order.length ? v.sort((x, y) => { const a = my.order.indexOf(x.id), b = my.order.indexOf(y.id); return (a < 0 ? 999 : a) - (b < 0 ? 999 : b); }) : v;
  }
  _collect0() {
    const h = this._hass, rooms = new Map();
    for (const [eid, ent] of Object.entries(h.entities || {})) {
      if (ent.platform !== "fenster_heizung") continue;
      const st = h.states[eid];
      if (!st) continue;
      const key = ent.device_id || eid, dv = (h.devices || {})[key];
      if (dv && (/^Modul \d+$/.test(dv.model || "") || String(dv.name || "").startsWith("Strom & Wärme ·"))) continue;   /* Geräte der Module (Wetter, E-Auto, Solar-Prognose …) sind kein Raum */
      let r = rooms.get(key);
      if (!r) {
        const dev = (h.devices || {})[key] || {};
        r = { id: key, name: dev.name_by_user || dev.name || eid, sc: {}, hist: {} };
        rooms.set(key, r);
      }
      const a = st.attributes || {};
      if (eid.startsWith("switch.")) { if (a.funktion === "heizplan") { r.planOn = st.state === "on"; } else if (a.funktion === "heizer") { r.htrSw = eid; r.htrOn = st.state === "on"; } else { r.sw = eid; r.on = this._istAn(eid, st); } }
      else if (a.zeitraum) {
        r.fuel = FUELS[a.brennstoff] ? a.brennstoff : "erdgas";
        r.sc[a.zeitraum] = { min: Number(st.state) || 0, gas: Number(a.gespart_menge ?? a.gespartes_gas_m3) || 0, kwh: a.gespartes_gas_kwh || 0 };
        r.apk = Number(a.menge_pro_kwh) || r.apk || 0.1;
        if (a.zeitraum === "day") { r.pauses = a.pausen_heute || 0; r.kw = a.aktuelle_leistung_kw || 0; r.hist = a.verlauf || {}; }
      } else if ("thermostate" in a) {
        r.modeEid = eid; r.mode = st.state; r.why = a.grund || []; r.windows = a.fenster || []; r.thermos = Object.keys(a.thermostate || {}); if (a.entry_id) r.id = a.entry_id; r.humEid = a.luftfeuchte_sensor || ""; r.rtEid = a.raumtemperatur_sensor || ""; r.rtUse = a.raumtemperatur_nutzung || {}; r.rtVal = typeof a.raumtemperatur_wert === "number" ? a.raumtemperatur_wert : null; r.wxOff = a.wetter_anpassung === "aus"; r.htr = a.heizer || null; r.reg = a.regelung || null; r.pres = a.praesenz || null; r.airOff = a.lueftungshinweise === "aus"; r.airEvery = a.lueften_nach_h != null ? Number(a.lueften_nach_h) : 8; r.lastAir = a.zuletzt_gelueftet ? new Date(a.zuletzt_gelueftet).getTime() : 0;
      }
    }
    const list = [...rooms.values()];
    const cc = this._cfg.layout.colors || {};
    [...list].sort((x, y) => x.name.localeCompare(y.name, "de")).forEach((r, i) => { r.ci = i; r.color = HEX.test(cc[r.id] || "") ? cc[r.id] : COLORS[i % COLORS.length]; });
    const order = this._cfg.layout.rooms || [], prio = { heizung_pausiert: 0, regelung_aktiv: 1, nur_fenstermeldung: 2, regelung_aus: 3 };
    return list.sort((x, y) => {
      const ix = order.indexOf(x.id), iy = order.indexOf(y.id);
      if (ix >= 0 && iy >= 0) return ix - iy;
      if (ix >= 0) return -1;
      if (iy >= 0) return 1;
      return (prio[x.mode] ?? 9) - (prio[y.mode] ?? 9) || x.name.localeCompare(y.name, "de");
    });
  }
  _icon(r) { return (this._cfg.layout.icons || {})[r.id] || roomIcon(r.name); }
  _blockOrder() {
    const known = Object.keys(BLOCKS), o = (this._cfg.layout.blocks || []).filter((b) => known.includes(b)), my = this._my();
    const miss = known.filter((b) => !o.includes(b));
    let all = [...o, ...miss];
    if (miss.includes("pv") && all.includes("rooms")) { all = all.filter((b) => b !== "pv"); all.splice(all.indexOf("rooms"), 0, "pv"); }
    return my.on && !this._edit ? all.filter((b) => !my.hb.includes(b)) : all;
  }

  _days(rooms, n = 14) {
    const out = [], now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      out.push({ d, iso, v: rooms.map((r) => (i === 0 ? r.sc.day?.min || 0 : Number(r.hist[iso]) || 0)) });
    }
    return out;
  }
  _chart(rooms, dim) {
    const days = this._days(rooms), W = dim ? Math.max(260, Math.round(dim.w)) : Math.max(300, Math.min(1100, (this.clientWidth || 390) - 62)), H = dim ? Math.max(120, Math.round(dim.h)) : 230, L = 36, R = 6, T = 12, B = 30;
    this._w = this.clientWidth;
    const lblStep = W < 480 ? 3 : 2;
    const tot = days.map((x) => x.v.reduce((a, b) => a + b, 0));
    const step = [30, 60, 120, 240, 480].find((s) => Math.max(...tot, 1) / s <= 4) || 480;
    const max = Math.max(Math.ceil(Math.max(...tot, 1) / step) * step, step);
    const iw = (W - L - R) / days.length, bw = iw * 0.62, y = (v) => T + (H - T - B) * (1 - v / max);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Pausenzeit pro Tag">`;
    for (let v = 0; v <= max; v += step) {
      s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="${v ? "3 4" : "0"}"/>`;
      s += `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mut)">${v}</text>`;
    }
    days.forEach((dd, i) => {
      const x = L + iw * i + (iw - bw) / 2; let acc = 0;
      dd.v.forEach((v, k) => {
        if (v <= 0) return;
        const y1 = y(acc + v), h = y(acc) - y1; acc += v;
        s += `<rect x="${x}" y="${y1}" width="${bw}" height="${Math.max(h, 1)}" rx="3" fill="${rooms[k].color}"/>`;
      });
      const today = i === days.length - 1, lab = (days.length - 1 - i) % lblStep === 0;
      if (lab) s += `<text x="${today ? x + bw : x + bw / 2}" y="${H - 8}" text-anchor="${today ? "end" : "middle"}" font-size="12" fill="${today ? "var(--primary-text-color)" : "var(--mut)"}" font-weight="${today ? 700 : 400}">${today ? "heute" : dd.d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })}</text>`;
    });
    if (!tot.some(Boolean)) s += `<text x="${(L + W - R) / 2}" y="${(T + H - B) / 2}" text-anchor="middle" font-size="13" fill="var(--mut)">Noch keine Pausen in den letzten 14 Tagen</text>`;
    return s + "</svg>";
  }
  _spark(r) {
    const days = this._days([r], 7).map((x) => x.v[0]), max = Math.max(...days, 1);
    return `<svg viewBox="0 0 84 30" width="84" height="30" aria-hidden="true">${days.map((v, i) =>
      `<rect x="${i * 12 + 1}" y="${28 - Math.max((v / max) * 26, 1.5)}" width="9" height="${Math.max((v / max) * 26, 1.5)}" rx="2.5" fill="var(--teal)" opacity="${i === 6 ? 1 : 0.45}"/>`).join("")}</svg>`;
  }
  _art() {
    return `<svg class="art" viewBox="0 0 200 150" aria-hidden="true">
    <circle cx="100" cy="72" r="62" fill="rgba(255,255,255,.07)"/>
    <rect x="26" y="8" width="114" height="84" rx="9" fill="#ecfeff"/><rect x="34" y="16" width="98" height="68" rx="5" fill="#0b3b4a"/>
    <rect x="38" y="20" width="44" height="60" rx="2" fill="#bfeaf2"/><path d="M60 20v60M38 50h44" stroke="#ecfeff" stroke-width="3"/>
    <path d="M88 20l36 9v42l-36 9z" fill="#d4f3f8" stroke="#ecfeff" stroke-width="3" stroke-linejoin="round"/><path d="M88 50l36 0" stroke="#ecfeff" stroke-width="2.5"/>
    <rect x="34" y="104" width="100" height="36" rx="9" fill="#fff"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${44 + i * 15}" y="111" width="8" height="22" rx="4" fill="#0f766e"/>`).join("")}
    <circle cx="150" cy="122" r="9" fill="#f59e0b"/><circle cx="150" cy="122" r="4.5" fill="#fde68a"/>
    <g transform="translate(144 4) scale(2.2)"><path d="M12 2.5c1.1 3 5.2 5.4 5.2 10.2A5.2 5.2 0 0 1 12 18a5.2 5.2 0 0 1-5.2-5.3c0-2.2 1.2-3.6 2.4-4.8.2 1.8 1 2.8 2 3.2C11.6 8.6 10.8 5.4 12 2.5z" fill="#fb923c"/>
    <path d="M12 9c.6 1.8 2.8 2.9 2.8 5.2A2.8 2.8 0 0 1 12 17a2.8 2.8 0 0 1-2.8-2.8c0-1.2.7-2 1.3-2.6.1 1 .5 1.5 1 1.8C11.4 11.3 11 10 12 9z" fill="#fde047"/></g>
    <path d="M150 50l36 36" stroke="#ecfeff" stroke-width="4" stroke-linecap="round"/></svg>`;
  }

  _pres() { return { mode: "home", temp: 16, preheat: true, preheat_time: "12:00", auto: true, persons: [], away_after: 30, ...(this._cfg.presence || {}) }; }
  _away() { const p = this._pres(); return (p.effective ?? p.mode) !== "home"; }
  _fmtD(iso) { return iso ? new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) : "–"; }

  /* ---------------- Gruppen ---------------- */
  _collapsed() {
    try { return new Set(JSON.parse(localStorage.getItem("fh_collapsed") || "[]")); } catch (_) { return new Set(); }
  }
