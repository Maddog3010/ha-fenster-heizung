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
    this._ro = new ResizeObserver(() => { const w = this.clientWidth; if (this._hass && !this._dragging && Math.abs(w - (this._w || 0)) > 24) { this._w = w; this._render(); } });   /* N6.7: Breite merken – sonst zeichnete jede Höhenänderung neu */
    this._ro.observe(this);
    this._ti = setInterval(() => this._tick(), 1000);
    /* Zurück aus einer anderen App: offenes Modul neu laden (der letzte Stand bleibt bis dahin stehen) */
    this._vis = () => { if (document.visibilityState !== "visible" || !this._hass) return; setTimeout(() => this._resume(), 400); };
    document.addEventListener("visibilitychange", this._vis);
  }
  /* Verlassen: Home Assistant legt beim nächsten Öffnen eine neue Seite an. Diese hier darf ab jetzt nichts mehr zeichnen und keine Adresse mehr setzen. */
  disconnectedCallback() { this._weg = true; this._scFahrtAus(); ["_holdT", "_prT", "_mlT", "_wbT"].forEach((k) => clearTimeout(this[k])); ["_pnAb", "_meAb"].forEach((k) => { if (this[k]) { this[k](); this[k] = null; } }); if (this._raAb) { this._raAb(); this._raAb = null; } if (this._n2PfAb) { this._n2PfAb(); this._n2PfAb = null; } if (this._n2PeAb) { this._n2PeAb(); this._n2PeAb = null; } this._ro && this._ro.disconnect(); this._msnRo && this._msnRo.disconnect(); clearInterval(this._ti); clearInterval(this._supW); clearInterval(this._supTimer); if (this._vis) document.removeEventListener("visibilitychange", this._vis); }
  _tick() {
    this._tmTick();
    if (this._sfAlarmTick) this._sfAlarmTick();
    this._visFix();
    if (this._rkTick) this._rkTick();
    if (this._saiTick) this._saiTick();
    if (this._hass && ++this._pollN % 60 === 0) { this._pollGen(); this._mdPoll(); this._fmLade(true); }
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
    const alt = this._hassRoh; this._hassRoh = h;
    if (h && h.states && this._schluesselAnders(alt && alt.states, h.states)) this._keyGen = (this._keyGen || 0) + 1;   /* Sensor kam hinzu oder fiel weg */
    this._hass = this._lesWrap(this._errWrap(h));
    try { if (globalThis.swNext2 && globalThis.swNext2.daten) globalThis.swNext2.daten.setHass(h); } catch (_) { /* next2-Daten-Schicht: nur geänderte Entitäten wecken */ }
    try { this.toggleAttribute("hell", !!(h && h.themes && h.themes.darkMode === false)); if (this._built) this._glasAn(); } catch (_) { /* next2-Tokens: helles Thema */ }   /* Fehler-Statistik: fehlgeschlagene eigene Befehle ins Fehlerprotokoll (eigene Kopie) */
    if (first) this._load();
    if (first || this._renderHeld || this._lesNoetig(alt, h)) { this._renderHeld = false; this._render(); }
    else { try { if (globalThis.swNext2) globalThis.swNext2.messung.gespart = (globalThis.swNext2.messung.gespart || 0) + 1; } catch (_) { /* Messpunkt */ } }
    if (first) try { globalThis.swNext2 && globalThis.swNext2.bildFertig(); } catch (_) { /* next2-Messpunkt: erstes Bild */ }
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
  /* next2 N2.1: Home Assistant reicht die Adresse herein (…/m/en, …/start). Zurück im Browser und Links öffnen die passende Seite. */
  set route(r) { this._route = r; try { this._n2Route(); } catch (e) { console.error("[next2] Router", e); } }
  _n2H() { return (globalThis.swNext2 && globalThis.swNext2.huelle) || null; }
  /* Welche Seite gerade zu sehen ist – in derselben Reihenfolge wie _render0. Tablet-Modus und Sperrseite haben keine eigene Adresse. */
  _n2Bereit() { return !!(this._hass && this._cfg && this._mdState().loaded); }
  _n2Seite() {
    if ((this._blOn && this._blOn()) || (this._tmOn && this._tmOn())) return null;
    const a = this._admin();
    if (this._igOpen && a) return { art: "store" };
    if (this._ortOpen && a) return { art: "ort" };
    if (this._labOpen && a) return { art: "labs" };
    if (this._stOpen && a) return { art: "einstellungen" };
    if (this._loOpen) return { art: "lounge" };
    return { art: "modul", id: this._mdActive() };
  }
  _n2Setze(s) {
    if (!s) return false;
    if (s.art === "modul" && !this._mdList().some((m) => m.id === s.id)) return false;   /* unbekanntes oder ausgeschaltetes Modul: bleiben, wo wir sind */
    if (["store", "ort", "labs", "einstellungen"].includes(s.art) && !this._admin()) return false;
    this._igOpen = this._ortOpen = this._labOpen = this._stOpen = this._loOpen = false;
    if (s.art === "modul") this._mdActiveSet(s.id);
    else this[{ store: "_igOpen", ort: "_ortOpen", labs: "_labOpen", einstellungen: "_stOpen", lounge: "_loOpen" }[s.art]] = true;
    this._edit = false;
    return true;
  }
  _n2Route() {
    const H = this._n2H();
    if (!H || !this._route || !this._n2Bereit()) return;   /* vor dem Laden: wird nach dem ersten Bild nachgeholt */
    if (!this._n2Ok) { this._n2Sync(); return; }   /* erste Adresse: über den Erststart (ersetzt statt neuer Eintrag) */
    /* Nur die echte Adresse zählt: Eine verspätet hereingereichte alte Adresse hat sonst mitten in einem anderen Modul in das alte zurückgeworfen. */
    { const v = String(this._route.prefix || "").replace(/\/$/, ""), p = location.pathname, echt = v && p.startsWith(v + "/") ? H.seiteAusPfad(p.slice(v.length)) : null, neu = H.seiteAusPfad(this._route.path);
      if (this._weg || (echt && neu && (echt.art !== neu.art || echt.id !== neu.id))) return; }
    const s = H.router.ausRoute(this._route);
    if (!s) return;
    if (this._n2Setze(s)) { this._render(); try { const sc = this._scrollEl(); if (sc) sc.scrollTop = 0; } catch (_) { /* egal */ } }
    else { const j = this._n2Seite(); if (j) H.router.melde(this._route.prefix, j, true); }   /* unbekannte Seite: Adresse auf das Gezeigte zurück */
  }
  _n2Sync() {
    try { this._usStart(); } catch (e) { console.error("[next2] Benutzer", e); }
    { const a = this._mdActive(), w = this._n2InSchablone(a) && !this._edit && !this._stOpen && !this._igOpen && this._n2HeuteAn && this._n2HeuteAn() && this._n2Breit && this._n2Breit(); if (w !== this.hasAttribute("n2mod")) this.toggleAttribute("n2mod", w);
      /* H3: am Handy auf Modulseiten der Schablone nur eine schmale Kopfzeile (Menü, Name, Glocke, mehr) – Karussell bleibt der Startseite */
      const s = this._n2InSchablone(a) && !this._edit && !this._stOpen && !this._igOpen && !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !(this._tmOn && this._tmOn()) && !(this._n2Breit && this._n2Breit());
      if (s !== this.hasAttribute("n2schmal")) this.toggleAttribute("n2schmal", s);
      try { this._n2NavSync(); } catch (e) { console.error("[next2] Leiste unten", e); }   /* N13b */
      try { this._fcFuss(); } catch (e) { console.error("[next2] Fehler-Check", e); }   /* N17 */
      try { this._n2MwKnopf(s); } catch (e) { console.error("[next2] Modulauswahl", e); }   /* N6.7c: Titel öffnet die Modulauswahl */
      if (s) { const bn = this.shadowRoot && this.shadowRoot.querySelector("#main .bar .brand b"), N = (this._n2Reg(a) || {}).titel || (this._n2FmAn && this._n2FmAn(a) ? ((this._mdList().find((x) => x.id === a) || {}).name || "") : "");   /* N6.7a: Titel aus dem Modulregister */
        if (bn && N) { const t = [...bn.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); if (t && t.textContent.trim() !== N) t.textContent = N; } } }   /* H3: Modulseiten der Schablone bis 1 400 px */
    if (this.hasAttribute("n2start") && !(this._mdActive() === "st" && this._n2HeuteAn && this._n2HeuteAn() && !this._stOpen && !this._igOpen)) this.removeAttribute("n2start");
    try { const hu = this.shadowRoot.querySelector("sw-huelle"); if (hu) hu.toggleAttribute("ohne-rahmen", !this._n2Seite()); } catch (_) { /* egal */ }   /* Tablet-Modus, Sperrseite: nur Inhalt */
    const H = this._n2H();
    if (!H || !this._route || !this._n2Bereit()) return;
    let erst = false;
    if (!this._n2Ok) { this._n2Ok = erst = true; const s = H.seiteAusPfad(this._route.path); if (s && this._n2Setze(s)) { H.router.aktuell = s; setTimeout(() => this._render(), 0); return; } }   /* Link mit Seite: erst nach dem Laden möglich */
    const s = this._n2Seite();
    if (s) H.router.melde(this._route.prefix, s, erst);
  }
  /* next2 N2.2: Seitenleiste am Desktop – dieselben Favoriten und Meldungspunkte wie die Modulleiste im Banner */
  _n2LeisteDaten() {
    const all = this._mdList(), a = this._mdActive(), full = all.filter((m) => !m.start), ids = full.map((m) => m.id), adm = this._admin();
    const seite = this._n2Seite(), modulSeite = !!seite && seite.art === "modul";
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const dot = {}; H.forEach((h) => { if (h.mod && !dot[h.mod]) dot[h.mod] = h.c === "bad" ? "#ff6b5e" : h.c === "wa" ? "#ffb020" : "#4da3ff"; });
    const gx = (g, fb) => this._gx(g, 30) || ic(fb || "puzzle", 22);
    const ein = (m) => ({ id: m.id, name: m.name, kurz: m.short, farbe: this._mrCol(m.id), symbol: (this.constructor.MR_GX[m.id] && this._gx(this.constructor.MR_GX[m.id], 30)) || (this._gxAlt && this._gxAlt(m.icon) && this._gx(this._gxAlt(m.icon), 30)) || ic(m.icon, 22), punkt: dot[m.id] || "", aktiv: modulSeite && m.id === a && !this._mrAllOpen });
    const fest = ["ra", "pn"].map((k) => full.find((m) => m.id === k)).filter(Boolean), fav = [...fest, ...this._mrFavs(ids).filter((k) => k !== "ra" && k !== "pn").map((k) => full.find((m) => m.id === k)).filter(Boolean)];   /* N9: „Räume“ steht fest unter „Heute“, N10: danach „Plan“ */
    const cur = full.find((m) => m.id === a);
    const s = this._spnS(), gold = s.active && s.tier === "max" && s.prefs.badge_style !== "heart";
    const unten = [];
    if (adm) unten.push({ id: "labopen", name: "Labs: experimentelle Funktionen", kurz: "Labs", farbe: "#a78bfa", symbol: gx("labs", "flask"), aktiv: !!seite && seite.art === "labs" });
    if (adm) unten.push({ id: "igopen", name: "Store: Integrationen und Dienste", kurz: "Store", farbe: "#2dd4bf", symbol: gx("store", "puzzle"), punkt: this._stoTodoJetzt() ? "#ffb020" : "", aktiv: !!seite && seite.art === "store" });
    if (adm) unten.push({ id: "mdst", name: "Einstellungen", kurz: "Einstell.", farbe: "#94a3b8", symbol: gx("tune", "sliders"), aktiv: !!seite && seite.art === "einstellungen" });
    if (s.active || adm) unten.push({ id: s.active && this._mxHeadOn && this._mxHeadOn() ? "lgxmxopen" : "spnopen", name: s.active ? "Sponsor-Lounge" : "Sponsor werden", kurz: gold ? "Max" : "Sponsor", farbe: "#fbbf24", symbol: gold ? gx("crown", "heart") : ic("heart", 22), aktiv: !!seite && seite.art === "lounge" });
    return {
      logo: ICON_URL, version: String(this._ver || FE_VER),
      heute: all.some((m) => m.start) && this._hzOn() ? { id: "st", name: "Startseite", kurz: "Heute", farbe: "#4da3ff", symbol: gx("house", "home"), punkt: "", aktiv: modulSeite && a === "st" && !this._mrAllOpen } : undefined,
      favoriten: fav.map(ein),
      aktuell: cur && !fav.includes(cur) ? ein(cur) : undefined,
      alle: { anzahl: full.length, offen: !!this._mrAllOpen, symbol: gx("modules", "puzzle") },
      unten,
    };
  }
  /* next2 N2.4: Mitteilungszentrale – alles, was sich von selbst meldet, an einer Stelle (Glocke) statt in Fenstern */
  _n2Zentrale() {
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const col = { bad: "#ff6b5e", wa: "#ffb020", in: "#4da3ff" }, list = this._mdList(), adm = this._admin();
    const kurz = (t) => String(t || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    const hw = H.map((h) => { const mm = h.mod && list.find((x) => x.id === h.mod), text = kurz(h.t); return { key: "h:" + (h.mod || "") + ":" + text.slice(0, 60), text, quelle: String(h.src || (mm ? mm.short : "Hinweis")), farbe: col[h.c] || "#3ddc97", act: "mdgo", k: mm ? mm.id : "st", wichtig: h.c === "bad" }; });
    if (this._n2Ruhe() === "wichtig") hw.splice(0, hw.length, ...hw.filter((x) => x.wichtig));   /* Nur Wichtiges */
    const neu = [], ruhe = this._n2Ruhe(), fragen = ruhe === "lebendig" || (ruhe === "ruhig" && Date.now() - this._n2Seit() >= 3 * 864e5);
    if (this._feNew && this._feHide !== this._feNew && ruhe !== "wichtig") neu.push({ key: "fe:" + this._feNew, text: `Neu laden, damit ${this._feNew} auch hier läuft.`, quelle: "Update installiert", farbe: "#2dd4bf", act: "n2reload", k: "", knopf: "Neu laden" });
    try { const S = this._stsD; if (fragen && adm && S && !S.asked && !(this._tmOn && this._tmOn())) neu.push({ key: "sts", text: "Darf Strom & Wärme anonym melden, welche Version läuft? Eine Frage, jederzeit änderbar.", quelle: "Versions-Statistik", farbe: "#a78bfa", act: "n2sts", k: "", knopf: "Ansehen" }); } catch (_) { /* egal */ }
    try { const C = (this._errD && this._errD.cfg) || null; if (fragen && adm && C && !C.asked && (C.stats_on || C.channel === "beta") && this._stsS().asked) neu.push({ key: "err", text: "Sollen Programmfehler anonym an den Entwickler gehen?", quelle: "Fehlerberichte", farbe: "#a78bfa", act: "n2err", k: "", knopf: "Ansehen" }); } catch (_) { /* egal */ }
    try { const S = this._umfS(), s = S.prompt && this._umfFind(S.prompt); if (ruhe !== "wichtig" && adm && s && s.status === "open" && !this._umfAsked) neu.push({ key: "umf:" + s.id, text: s.title, quelle: "Umfrage", farbe: "#38bdf8", act: "n2umf", k: s.id, knopf: "Mitmachen" }); } catch (_) { /* egal */ }
    try { const r = typeof REL !== "undefined" && REL[0]; let g = ""; try { g = swLS.getItem("sw_n2_neu_gelesen") || ""; } catch (_) { /* egal */ }
      if (r && r.v !== g && ruhe !== "wichtig") neu.push({ key: "rel:" + r.v, text: (r.t || []).slice(0, 3).join(" · "), quelle: "Neu in " + r.v, farbe: "#2dd4bf", act: "n2rel", k: r.v, knopf: "Ansehen" }); } catch (_) { /* egal */ }
    /* Verlauf: was einmal da war, mit Uhrzeit; erledigt, wenn es nicht mehr ansteht */
    let V = []; try { V = JSON.parse(swLS.getItem("sw_n2_verlauf") || "[]"); } catch (_) { V = []; }
    const jetzt = Date.now(), alle = [...hw, ...neu], an = new Set(alle.map((x) => x.key));
    let neuV = false;
    alle.forEach((x) => { if (!V.some((v) => v.key === x.key)) { V.unshift({ key: x.key, text: x.text.slice(0, 160), quelle: x.quelle, farbe: x.farbe, t: jetzt }); neuV = true; } });
    if (neuV) { V = V.slice(0, 40); try { swLS.setItem("sw_n2_verlauf", JSON.stringify(V)); } catch (_) { /* egal */ } }
    const zeit = (t) => { const d = new Date(t), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }); };
    return {
      wichtig: hw.filter((x) => x.wichtig), hinweise: hw.filter((x) => !x.wichtig), neu,
      verlauf: V.slice(0, 20).map((v) => ({ text: v.text, quelle: v.quelle, farbe: v.farbe, zeit: zeit(v.t), offen: an.has(v.key) })),
    };
  }
  /* Handy und schmale Fenster: dieselben Neuigkeiten in der Glocke des Banners */
  _n2Extra() { if (!this._n2Leise()) return []; try { return this._n2Zentrale().neu; } catch (_) { return []; } }
  /* next2 N2.6: Suche – Module, Seiten, Reiter, Einstellungen (Katalog) und Sensoren (Messwerk, „genutzt in“) */
  _n2Suche(q) {
    const N = (s) => this._stNorm(s), w = N(q).split(/\s+/).filter(Boolean), passt = (s) => w.every((x) => N(s).includes(x));
    const list = this._mdList(), adm = this._admin(), gx = (g, fb) => this._gx(g, 26) || ic(fb || "puzzle", 20);
    const msym = (m) => (this.constructor.MR_GX[m.id] && this._gx(this.constructor.MR_GX[m.id], 26)) || (this._gxAlt && this._gxAlt(m.icon) && this._gx(this._gxAlt(m.icon), 26)) || ic(m.icon, 20);
    if (!this._mwD) try { this._mwLoad(); } catch (_) { /* Messwerk optional */ }
    const nah = (m) => (passt(`${m.name} ${m.short} ${m.start ? "heute startseite" : ""}`) ? 0 : 1);   /* Treffer im Namen zuerst, dann in der Beschreibung */
    const mods = list.filter((m) => !w.length || passt(`${m.name} ${m.short} ${m.start ? "start heute startseite" : "modul " + m.n} ${m.tag || ""}`))
      .sort((a, b) => (w.length ? nah(a) - nah(b) : 0))
      .map((m) => ({ text: m.start ? "Heute" : m.name, unter: m.start ? "Startseite" : (m.n ? `Modul ${m.n}` : m.tag), symbol: m.start ? gx("house", "home") : msym(m), act: "mdgo", k: m.id, seite: true }));
    const S = [["Einstellungen", "einstellungen alle bereiche", "mdst", "tune", "sliders", adm], ["Haus-Profile", "profil sparen urlaub gäste gaeste normal", "n2pfgo", "house", "home", adm], ["Store", "store integrationen dienste", "igopen", "store", "puzzle", adm], ["Labs", "labs experimentell", "labopen", "labs", "flask", adm],
      ["Sponsor-Lounge", "sponsor lounge max", "spnopen", "crown", "heart", true], ["Alle Module", "alle module übersicht", "mdrall", "modules", "puzzle", true], ["Tablet-Modus", "tablet wand vollbild kiosk", "tmopen", "tablet", "tablet", true]];
    const seiten = S.filter((x) => x[5] && (!w.length || passt(x[0] + " " + x[1]))).map(([t, , act, g, fb]) => ({ text: t, unter: "Seite", symbol: gx(g, fb), act, k: "", seite: act !== "tmopen" }));
    let BF = []; try { BF = this._n2Befehle(); } catch (_) { BF = []; }
    if (!w.length) return [{ titel: "Befehle – zum Beispiel", treffer: BF.filter((c) => c.beispiel).map((c) => ({ text: `„${c.beispiel}“`, unter: "eintippen und Enter", symbol: c.symbol, act: "n2bsp", k: c.beispiel })) }, { titel: "Module", treffer: mods.slice(0, 8) }, { titel: "Seiten", treffer: seiten }];
    const mname = (id) => (list.find((m) => m.id === id) || {}).name || "";
    const befehle = BF.map((c) => { let p = null; try { p = c.passt(q); } catch (_) { p = null; } return p ? { text: c.titel(p), unter: "Befehl · " + mname(c.modul), symbol: c.symbol, act: "n2befehl", k: JSON.stringify({ id: c.id, p }) } : null; }).filter(Boolean);
    let R = []; try { R = JSON.parse(swLS.getItem("sw_n2_reiter") || "[]"); } catch (_) { R = []; }
    const reiter = R.filter((r) => list.some((m) => m.id === r.m) && passt(`${r.text} ${(list.find((m) => m.id === r.m) || {}).name || ""}`) && w.some((x) => N(r.text).includes(x))).slice(0, 8)   /* mindestens ein Wort im Reiternamen, sonst listet „batterie“ alle Reiter des Batteriemoduls */
      .map((r) => { const m = list.find((x) => x.id === r.m); return { text: r.text, unter: `Reiter in ${m.name}`, symbol: msym(m), act: "n2reiter", k: JSON.stringify(r) }; });
    const ein = this._stFind(q).map((e) => { const v = this._stVal(e); return { text: e.t, unter: [String(e.p || "").replace(/&amp;/g, "&"), v && v !== "–" ? v : ""].filter(Boolean).join(" · "), symbol: ic("sliders", 18), act: "n2st", k: e.id }; });
    const D = this._mwD, mn = (D && D.mods) || {};
    const sens = this._mwFind(q).map((t) => ({ text: t.n, unter: [t.ents.map((e) => this._wzName(e)).join(", "), (t.uses || []).length ? "genutzt in " + [...new Set(t.uses.map((u) => mn[u.m] || "Modul " + u.m))].join(", ") : ""].filter(Boolean).join(" · "), symbol: ic(this._mwIcon(t.g), 18), act: "mdmwd", k: t.id }));
    /* next2 N9: Räume und „Wo ist …?“ – Geräte mit ihrem Raum */
    const wo = N(q).replace(/^wo (ist|sind|steht|haengt|hangt)( (der|die|das|den|mein|meine))? ?/, "").replace(/\?/g, "").split(/\s+/).filter(Boolean), RD = wo.length ? (this._raStand() || {}).raeume || [] : [], rp = (s) => wo.every((x) => N(s).includes(x)), en = (e) => { const s = this._hass.states[e]; return (s && s.attributes.friendly_name) || ""; };
    const rk = RD.filter((r) => rp(r.name)).map((r) => ({ text: r.name, unter: ["Raum", this._raEtage(r.etage), r.w && r.w.t != null ? `${num(r.w.t, 1)} °C` : ""].filter(Boolean).join(" · "), symbol: gx("flat", "home"), act: "n2rago", k: r.id, seite: true }));
    const gk = RD.flatMap((r) => (r.ents || []).filter((e) => en(e) && rp(en(e))).map((e) => ({ text: en(e), unter: `in ${r.name}`, symbol: gx({ light: "lamp", climate: "radiator", vacuum: "vacuum" }[e.split(".")[0]] || "flat", "home"), act: "n2rago", k: r.id, seite: true }))).slice(0, 6);
    return [{ titel: "Befehle", treffer: befehle }, { titel: "Räume", treffer: [...rk, ...gk] }, { titel: "Module", treffer: mods.slice(0, 5) }, { titel: "Seiten", treffer: seiten }, { titel: "Reiter", treffer: reiter }, { titel: "Einstellungen", treffer: ein.slice(0, 8) }, { titel: "Sensoren", treffer: sens.slice(0, 6) }];
  }
  /* next2 N2.7: Befehle je Modul – feste Muster (Uhrzeit, Prozent, Zahl), Bestätigung mit Zeitraum und Kosten */
  _n2Befehle() {
    const B = globalThis.swNext2 && globalThis.swNext2.befehle; if (!B) return [];
    const list = this._mdList(), has = (id) => list.some((m) => m.id === id), adm = this._admin(), C = [];
    const sym = (g, fb) => this._gx(g, 28) || ic(fb, 22), ws = (msg) => this._hass.callWS(msg);
    const uhr = (iso) => { const d = new Date(iso); return d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr"; };
    const hm = (d) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const wb = has("ev") ? this._wbSnap() : null;
    if (adm && wb && wb.cfg && wb.cfg.enabled) {
      const lad = ["auto", "wagen", "fahrzeug", "lad", "e-auto"];
      C.push({ id: "ev_bis", modul: "ev", symbol: sym("car", "car"), knopf: "Laden planen", beispiel: "Auto bis 7 Uhr laden",
        passt: (t) => { const at = B.uhrzeit(t); return at && B.enthaelt(t, lad) && B.enthaelt(t, ["bis", "um", "fertig", "lad"]) ? { at, soc: B.prozent(t) } : null; },
        titel: (p) => `Auto bis ${p.at} Uhr laden${p.soc ? ` auf ${p.soc} %` : ""}`,
        vorschau: async (p) => {
          const r = await ws({ type: "fenster_heizung/wb_once", at: p.at, dry: true, ...(p.soc ? { soc: p.soc } : {}) }), P = r.plan || {};
          const z = [["Abfahrt", uhr(r.at)], ["Ziel", `${r.soc} %${P.soc != null ? ` (jetzt ${num(P.soc, 0)} %)` : ""}`]];
          if (!P.ok) return { zeilen: z, hinweis: P.why === "soc" ? "Der Ladestand des Autos ist gerade unbekannt. Zeitraum und Kosten rechnet die Regelung, sobald er bekannt ist." : "Ohne Preis- und Solarprognose lädt die Regelung rechtzeitig vor der Abfahrt." };
          const T = r.t || [], sm = r.slot_min || 60, f = (i) => new Date(T[i]);
          const fenster = (P.wins || []).map((w) => `${hm(f(w.s))}–${hm(new Date(f(w.e - 1).getTime() + sm * 60000))}`);
          const kwh = (P.wins || []).reduce((a, w) => a + w.kwh, 0), eur = (P.wins || []).reduce((a, w) => a + w.cost, 0), sonne = kwh ? Math.round((P.wins || []).reduce((a, w) => a + w.kwh * w.share, 0) / kwh) : 0;
          z.push(["Benötigt", `${num(P.need, 1)} kWh`], ["Zeitraum", fenster.length ? fenster.join(", ") : "keine Ladung nötig"], ["Kosten", `≈ ${num(eur, 2)} €${kwh ? ` · ${sonne} % Sonne` : ""}`]);
          return { zeilen: z, hinweis: P.left > 0.5 ? `Bis ${p.at} Uhr fehlen voraussichtlich ${num(P.left, 1)} kWh – das Ziel wird eventuell nicht ganz erreicht.` : "Gilt einmal; danach lädt das Auto wieder nach deinen Einstellungen." };
        },
        aus: async (p) => { await ws({ type: "fenster_heizung/wb_once", at: p.at, ...(p.soc ? { soc: p.soc } : {}) }); this._n2WbNeu(); return `Geplant: Auto bis ${p.at} Uhr geladen`; },
        zurueck: async () => { await ws({ type: "fenster_heizung/wb_once", off: true }); this._n2WbNeu(); } });
      const quick = (id, kind, titel, woerter, zeilen, beispiel) => C.push({ id, modul: "ev", symbol: sym("car", "car"), knopf: "Starten", beispiel,
        passt: (t) => (B.enthaelt(t, lad) && woerter(t) && !B.uhrzeit(t) ? {} : null), titel: () => titel, vorschau: async () => ({ zeilen, hinweis: "Endet von selbst; „Schnellstart beenden“ hält ihn früher an." }),
        aus: async () => { await ws({ type: "fenster_heizung/wb_quick", kind }); this._n2WbNeu(); return titel; },
        zurueck: kind ? async () => { await ws({ type: "fenster_heizung/wb_quick", kind: "" }); this._n2WbNeu(); } : null });
      quick("ev_voll", "goal", "Auto jetzt voll laden", (t) => B.enthaelt(t, ["voll", "jetzt", "sofort"]) && !B.enthaelt(t, ["stunde", "sonne"]), [["Was", "sofort mit voller Leistung"], ["Bis", "zum Ladeziel"]], "Auto jetzt voll laden");
      quick("ev_h1", "h1", "Auto 1 Stunde voll laden", (t) => B.enthaelt(t, ["stunde"]), [["Was", "sofort mit voller Leistung"], ["Dauer", "1 Stunde"]]);
      quick("ev_sonne", "sun", "Auto heute nur mit Sonne laden", (t) => B.enthaelt(t, ["sonne", "solar", "pv"]), [["Was", "nur mit Solarüberschuss"], ["Bis", "heute 23:59 Uhr"]]);
      quick("ev_stopp", "", "Schnellstart beenden", (t) => B.enthaelt(t, ["stopp", "stop", "beend", "abbrech", "halt"]), [["Was", "zurück zur normalen Regelung"]]);
    }
    if (adm && this._presOk && this._presOk()) {
      const p0 = this._pres();
      C.push({ id: "weg", modul: "fh", symbol: sym("door", "door"), knopf: "Abwesend", beispiel: "Ich bin weg",
        passt: (t) => (B.enthaelt(t, [["bin weg"], ["abwesend"], ["ich geh"], ["wir gehen"], ["wir sind weg"]].flat()) ? {} : null),
        titel: () => "Ich bin weg", vorschau: async () => ({ zeilen: [["Räume", `auf ${num(p0.temp, 1)} °C abgesenkt`], ["Bis", "du wieder da bist"], ...(p0.preheat ? [["Vorheizen", "vor der Rückkehr, wenn sie bekannt ist"]] : [])] }),
        aus: async () => { this._n2PresVor = this._pres().mode; this._presSend({ mode: "away" }); this._render(); return "Abwesend: Räume werden abgesenkt"; },
        zurueck: async () => { this._presSend({ mode: this._n2PresVor || "home" }); this._render(); } });
      C.push({ id: "da", modul: "fh", symbol: sym("house", "home"), knopf: "Zu Hause",
        passt: (t) => (B.enthaelt(t, [["bin da"], ["wieder da"], ["zu hause"], ["zuhause"], ["bin zuruck"], ["sind da"]].flat()) ? {} : null),
        titel: () => "Ich bin wieder da", vorschau: async () => ({ zeilen: [["Räume", "zurück zum normalen Heizplan"]] }),
        aus: async () => { this._n2PresVor = this._pres().mode; this._presSend({ mode: "home" }); this._render(); return "Zu Hause: normaler Heizplan"; },
        zurueck: async () => { this._presSend({ mode: this._n2PresVor || "away" }); this._render(); } });
    }
    if (adm && has("ww")) {
      const W = this._mdState().ww || {}, wasser = ["warmwasser", "wasser", "speicher", "boiler", "dusch"];
      const cmd = async (c, v) => { const r = await ws({ type: "fenster_heizung/wasser_cmd", cmd: c, value: v }); this._mdT = null; this._mdApply(r); this._render(); };
      C.push({ id: "ww_jetzt", modul: "ww", symbol: sym("boiler", "drop"), knopf: "Aufheizen", beispiel: "Warmwasser jetzt",
        passt: (t) => (B.enthaelt(t, wasser) && B.enthaelt(t, ["jetzt", "sofort", "aufheiz", "heiz", "boost", "warm machen", "mach"]) ? {} : null),
        titel: () => "Warmwasser jetzt aufheizen", vorschau: async () => ({ zeilen: [["Ziel", `einmal auf ${num((W.leg || {}).temp || 60, 0)} °C`], ["Danach", "wieder nach Plan"]], hinweis: "Dauer und Kosten hängen vom Speicher und vom Wärmeerzeuger ab." }),
        aus: async () => { await cmd("boost", true); return "Warmwasser wird aufgeheizt"; }, zurueck: async () => { await cmd("boost", false); } });
      C.push({ id: "ww_zirk", modul: "ww", symbol: sym("boiler", "drop"), knopf: "Starten",
        passt: (t) => (B.enthaelt(t, ["zirkulation", "pumpe"]) ? {} : null), titel: () => "Zirkulation 5 Minuten",
        vorschau: async () => ({ zeilen: [["Was", "Zirkulationspumpe läuft 5 Minuten"]] }), aus: async () => { await cmd("circ5", true); return "Zirkulationspumpe läuft 5 Minuten"; }, zurueck: async () => { await cmd("circ5", false); } });
    }
    if (has("rb") && swLazyDa("methoden")) this._rbBefehle(B, C, sym);   /* „Heute“ ruft das schon beim Start: dafür kein Paket holen */
    return C;
  }
  _n2WbNeu() { try { this._wbLoad(true); } catch (_) { /* egal */ } }
  async _n2Befehl(k) {
    let x = null; try { x = JSON.parse(k); } catch (_) { return; }
    const c = this._n2Befehle().find((y) => y.id === x.id), el = this.shadowRoot && this.shadowRoot.querySelector("sw-befehl");
    if (!c || !el) { this._toast("Dieser Befehl ist gerade nicht verfügbar"); return; }
    const p = x.p || {}, basis = { titel: c.titel(p), symbol: c.symbol, knopf: c.knopf, zeilen: [] };
    el.daten = { ...basis, laedt: true }; el.laeuft = false; el.offen = true;
    el.onausfuehren = async () => {
      el.laeuft = true;
      try {
        const t = await c.aus(p);
        el.offen = false; el.laeuft = false;
        const rm = globalThis.swNext2 && globalThis.swNext2.rueckmeldung;
        if (rm) rm(t, { art: "gut", rueckgaengig: c.zurueck ? () => { c.zurueck(p).then(() => this._toast("Rückgängig gemacht")).catch(() => this._toast("Rückgängig ging nicht")); } : undefined }, this.shadowRoot); else this._toast(t);
      } catch (e) { el.laeuft = false; el.daten = { ...el.daten, fehler: "Das hat nicht geklappt: " + ((e && e.message) || e) }; }
    };
    try { el.daten = { ...basis, ...(await c.vorschau(p)) }; }
    catch (e) { el.daten = { ...basis, zeilen: [], fehler: "Vorschau nicht möglich: " + ((e && e.message) || e), gesperrt: false }; }
  }
  /* Reiter der Module lernen: nach jedem Zeichnen die Reiter der offenen Modulseite merken (für die Suche) */
  _n2ReiterLernen() {
    const s = this._n2Seite(); if (!s || s.art !== "modul") return;
    const m = this._mdActive(), tabs = [...this.shadowRoot.querySelectorAll('#main [role="tab"][data-act]')].filter((b) => !b.closest(".mrf,.bar,.mrmore2"));
    const neu = tabs.map((b) => ({ m, text: b.textContent.replace(/\s+/g, " ").trim().slice(0, 40), act: b.dataset.act, v: b.dataset.v || "", k: b.dataset.k || "" })).filter((x) => x.text);
    if (!neu.length) return;
    let R = []; try { R = JSON.parse(swLS.getItem("sw_n2_reiter") || "[]"); } catch (_) { R = []; }
    const alt = JSON.stringify(R.filter((r) => r.m === m)), jetzt = JSON.stringify(neu);
    if (alt === jetzt) return;
    R = [...R.filter((r) => r.m !== m), ...neu].slice(-300);
    try { swLS.setItem("sw_n2_reiter", JSON.stringify(R)); } catch (_) { /* egal */ }
  }
  _n2ZAct(a, k) {
    if (a === "n2sa0") { const [m, act] = k.split("|"), b = document.createElement("button"); b.dataset.n2act = act; if (!this._n2SaAuf || !this._n2SaAuf(m, b)) this._act(act, b); return; }   /* Energie und Gerätestrom: Knopf liegt in einem eigenen Element */
    if (a.startsWith("n2sa")) return this._n2SaAct(a, k);   /* N8: Einstellen in Sätzen */
    if (a === "n2glas") { this._glasSetze(k); return true; }   /* N13a: Durchsicht der Karten */
    if (a.startsWith("n2ko")) return this._n2KoAct(a, k);   /* N11b: neue Fähigkeiten */
    if (a.startsWith("n2be") && a !== "n2befehl") return this._n2BeAct(a, k);   /* N11: Bericht */
    if (a.startsWith("n2eb")) return this._n2EbAct(a, k);   /* E1: Energiebuch */
    if (a.startsWith("n2me")) return this._n2BeAct(a, k);
    if (a.startsWith("n2rb")) return this._n2RbAct(a, k);   /* Modul 6: Rollläden */
    if (a === "n2evb") return this._n2EvbAct(a, k);   /* Modul 8: Blatt der Auswertung */
    if (a.startsWith("n2ea")) return this._n2EaAct(a, k);   /* Modul 8: Einstellungen */
    if (a.startsWith("n2bt")) return this._n2BtAct(a, k);   /* Modul 13: Speicher steuern */
    if (a.startsWith("n2pn")) return this._n2PnAct(a, k);   /* N10: Hausplan */
    if (a.startsWith("n2rs")) return this._rsAct(a, k);   /* N9d: Grundriss */
    if (a.startsWith("n2ra")) return this._n2RaAct(a, k);   /* N9: Räume */
    if (a.startsWith("n2pf")) return this._n2PfAct(a, k);   /* N8: Haus-Profile und Regeln */
    if (a.startsWith("n2pe")) return this._n2PeAct(a, k);   /* N7: „Warum?“, Verlauf, Rückgängig */
    if (a === "n2nav" || a.startsWith("n2mw")) return this._n2MwAct(a, k);   /* N6.7c: Modulauswahl am Handy */
    if (a === "n2suche") { const su = this.shadowRoot && this.shadowRoot.querySelector("sw-suche"); if (su) su.auf(); this._mrMore = false; return true; }
    if (a === "n2befehl") { this._n2Befehl(k); return true; }
    if (a === "n2bsp") { const su = this.shadowRoot && this.shadowRoot.querySelector("sw-suche"); if (su) su.auf(k); return true; }
    if (a === "n2st") { this._igOpen = this._ortOpen = this._labOpen = this._loOpen = false; this._mrAllOpen = false; this._stGo(k); return true; }
    if (a === "n2reiter") {
      let r = null; try { r = JSON.parse(k); } catch (_) { return true; }
      this._igOpen = this._ortOpen = this._labOpen = this._stOpen = this._loOpen = false; this._mrAllOpen = false; this._mdActiveSet(r.m); this._render();
      setTimeout(() => { const b = [...this.shadowRoot.querySelectorAll(`#main [role="tab"][data-act="${r.act}"]`)].find((x) => (x.dataset.v || "") === r.v && (x.dataset.k || "") === r.k); if (b) { try { this._act(r.act, b); } catch (e) { console.error("[next2] Reiter", e); } } }, 30);
      return true;
    }
    if (a === "n2reload") { location.reload(); return true; }
    if (a === "n2ruhe") { this._n2RuheSetze(k); return true; }
    if (a === "n2sts") { this._askShown = true; this._modal = { type: "sts", mode: "ask", first: true }; this._renderModal(); return true; }
    if (a === "n2err") { this._askShown = true; this._modal = { type: "errlog", mode: "ask", first: true }; this._renderModal(); return true; }
    if (a === "n2umf") { this._umfAsked = true; this._umfOpen(k, { popup: true }); try { this._umfWS("shown", { sid: k }).catch(() => {}); } catch (_) { /* egal */ } this._render(); return true; }
    if (a === "n2rel") { try { swLS.setItem("sw_n2_neu_gelesen", k); } catch (_) { /* egal */ } this._act("mver", document.createElement("button")); this._render(); return true; }
    return false;
  }
  /* next2 N2.5: Ruhiger Modus – Lebendig · Ruhig (Standard) · Nur Wichtiges; je Gerät gespeichert */
  _n2Ruhe() { if (!(globalThis.swNext2 && globalThis.swNext2.huelle)) return "lebendig"; let r = ""; try { r = swLS.getItem("sw_n2_ruhe") || ""; } catch (_) { /* egal */ } return ["lebendig", "ruhig", "wichtig"].includes(r) ? r : "ruhig"; }
  _n2RuheSetze(r) { try { swLS.setItem("sw_n2_ruhe", r); } catch (_) { /* egal */ } this.setAttribute("n2ruhe", r); this._toast({ lebendig: "Lebendig: alles an", ruhig: "Ruhig: Neues sammelt sich in der Glocke", wichtig: "Nur Wichtiges: nur Warnungen und Alarme" }[r] || ""); this._render(); }
  /* Seit wann läuft next2 auf diesem Gerät – erste Fragen kommen im Ruhigen Modus erst nach drei Tagen */
  _n2Seit() { let t = 0; try { t = +swLS.getItem("sw_n2_seit") || 0; if (!t) { t = Date.now(); swLS.setItem("sw_n2_seit", String(t)); } } catch (_) { t = Date.now(); } return t; }
  _n2AufStart() { const s = this._n2Seite(); return !!s && s.art === "modul" && this._mdActive() === "st"; }
  /* Fenster, die sich früher von selbst geöffnet haben, gehen mit next2 in die Glocke – nur im Modus „Lebendig“ wie bisher als Fenster (Alarme bleiben immer Fenster) */
  _n2Leise() { return !!(globalThis.swNext2 && globalThis.swNext2.huelle) && this._n2Ruhe() !== "lebendig"; }
  /* next2 N2.3: schlanker Kopf am Desktop – Inhalte aus dem (ausgeblendeten) Banner der Seite */
  _n2KopfDaten() {
    const sr = this.shadowRoot, bar = sr && sr.querySelector("#main .bar"), q = (s) => bar && bar.querySelector(s);
    const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
    let titel = "", unter = "";
    const b = q(".brand b"); if (b) { const c = b.cloneNode(true); c.querySelectorAll(".mn").forEach((x) => x.remove()); titel = txt(c); }
    unter = txt(q(".brand .mrcat")) || txt(q(".brand .tag"));
    const seite = this._n2Seite(), a = this._mdActive(), m = seite && seite.art === "modul" ? this._mdList().find((x) => x.id === a) : null;
    if (!titel) titel = m ? m.name : "Strom & Wärme";
    /* H3: ein Name je Seite – wie im Seitenkopf der Schablone und in der Seitenleiste */
    const N2N = { st: "Heute", en: "Energie", gs: "Gerätestrom", ef: "Hausfluss", fh: "Fenster & Heizung", ev: "Elektroauto & Wallbox", ww: "Warmwasser & Zirkulation", wx: "Wetter & Warnungen", dt: "Stromtarif", sp: "Solar-Prognose", ra: "Räume", pn: "Plan", be: "Bericht", eb: "Energiebuch", bt: "Batteriespeicher", abrechnung: "Abrechnungen", sf: "Sicherheit im Haus", wa: "Wartung", lu: "Lüftung & Raumluft", rb: "Rollläden & Beschattung", wp: "Wärmepumpe", pl: "Pool & Sauna" };
    if (m && N2N[a] && (a === "st" || (a === "en" && this._n2EnAn && this._n2EnAn()) || (a === "gs" && this._n2GsAn && this._n2GsAn()) || (a === "ef" && this._n2EfAn && this._n2EfAn()) || (a === "fh" && this._n2FhAn && this._n2FhAn()))) titel = N2N[a];
    const sym = (e) => { const s = e && e.querySelector("svg, img"); return s ? s.outerHTML : ""; };
    const NAV = ["tmopen", "spnopen", "lgxmxopen", "supopen", "supmail", "labopen", "igopen", "mdrbell", "mdrall", "mdst", "n2pfgo", "mver", "mdrstep", "mdrinfo", "mdgo", "mvx", "edit"];
    const aktionen = [], menue = [];
    if (bar) bar.querySelectorAll("button[data-act]").forEach((x) => {
      const act = x.dataset.act, t = txt(x) || x.getAttribute("aria-label") || "";
      if (!NAV.includes(act) && t && !aktionen.some((y) => y.act === act)) aktionen.push({ act, k: x.dataset.k || "", text: t.slice(0, 28), haupt: x.classList.contains("pri") });
    });
    const mb = (act, text) => { const x = bar && bar.querySelector(`[data-act="${act}"]`); if (x) menue.push({ act, k: x.dataset.k || "", text, symbol: sym(x) }); };
    mb("edit", "Anpassen"); mb("tmopen", "Tablet-Modus"); mb("supopen", "Support-Chat"); mb("supmail", "Nachricht an den Entwickler");
    const ruhe = this._n2Ruhe(), chip = this._feNew && this._feHide !== this._feNew && ruhe === "ruhig" ? { text: "Neue Version · beim nächsten Öffnen", act: "n2reload", k: "" } : undefined;
    let H = []; try { H = this._hzHints() || []; } catch (_) { /* Hinweise noch nicht bereit */ }
    const col = { bad: "#ff6b5e", wa: "#ffb020", in: "#4da3ff" }, list = this._mdList();
    const zentrale = this._n2Zentrale();
    let wetter;
    try {
      const c = this._wxCfg(), st = this._hass.states, wid = this._hzWxId && this._hzWxId(), w = wid ? st[wid] : null, o = c.outdoor ? st[c.outdoor] : null;
      const ov = o && isFinite(parseFloat(o.state)) ? parseFloat(o.state) : null, wv = w && w.attributes.temperature != null ? Number(w.attributes.temperature) : null, t = ov ?? wv;
      if (c.on && t != null) { const lab = w ? ((WX[w.state] || ["cloud", w.state])[1]) : ""; wetter = { text: `${num(t, 0)}°${lab ? " · " + lab : ""}`, symbol: this._gx("weather", 24) || ic("cloud", 18), act: "mdgo", k: list.some((x) => x.id === "wx") ? "wx" : "st" }; }
    } catch (_) { /* ohne Wetter */ }
    const info = [["Version", txt(q(".nxv")) ? "NEXT " + txt(q(".nxv")) : String(this._ver || FE_VER)], ["Modul", [txt(q(".mvb")).replace("▾", "").trim(), txt(q(".stb"))].filter(Boolean).join(" · ")], ["Zugang", txt(q(".nxm"))], ["Entwickler", txt(q(".kdsig")).replace(/^by\s*/, "")]].filter((r) => r[1]);
    const u = this._hass && this._hass.user;
    return { titel, unter, symbol: m ? ((this.constructor.MR_GX[m.id] && this._gx(this.constructor.MR_GX[m.id], 34)) || (this._gxAlt && this._gxAlt(m.icon) && this._gx(this._gxAlt(m.icon), 34)) || ic(m.icon, 26)) : a === "st" && seite && seite.art === "modul" ? this._gx("house", 34) : "", farbe: m ? this._mrCol(m.id) : "", aktionen, wetter, zentrale, ruhe, chip, profil: { name: (u && u.name) || "Profil", menue, info } };
  }
  _n2Leiste() {
    const sr = this.shadowRoot, L = sr && sr.querySelector("sw-seitenleiste"), hu = sr && sr.querySelector("sw-huelle");
    if (!L || !hu) return;
    const an = hu.hasAttribute("breit") && !hu.hasAttribute("ohne-rahmen");
    this.toggleAttribute("n2leiste", an);
    const ru = this._n2Ruhe(); if (this.getAttribute("n2ruhe") !== ru) this.setAttribute("n2ruhe", ru);   /* Banner am Desktop ohne Modulleiste und ohne die Knöpfe, die jetzt links stehen */
    if (!an) return;
    const d = this._n2LeisteDaten(), j = JSON.stringify(d);
    if (j !== this._n2LJ || !L.daten) { this._n2LJ = j; L.daten = d; }
    else if (L.hasUpdated && !L.shadowRoot.querySelector("nav")) L.requestUpdate();   /* nie leer stehen bleiben */
    const Kf = sr.querySelector("sw-kopf");
    if (Kf) { const k = this._n2KopfDaten(), kj = JSON.stringify(k); if (kj !== this._n2KJ || !Kf.daten) { this._n2KJ = kj; Kf.daten = k; } }
  }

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
    if (vbeta(this._ver) || vnext(this._ver)) { try { this._blG = await this._hass.callWS({ type: "fenster_heizung/beta_gate" }); } catch (_) { this._blG = null; } }  /* Beta-Freigabe, für alle Nutzer */
    this._fmLade(true);
    this._render();
    this._geladen = true;   /* Start fertig (alle Abfragen beantwortet) – Tests warten darauf statt auf eine feste Zeit */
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

  _my() { try { const j = JSON.parse(swLS.getItem("fh_my") || "{}"); return { on: !!j.on, hidden: j.hidden || [], order: j.order || [], hb: j.hb || [] }; } catch (_) { return { on: false, hidden: [], order: [], hb: [] }; } }
  _mySet(m) { try { swLS.setItem("fh_my", JSON.stringify(m)); } catch (_) { /* privater Modus */ } }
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
      else if ("thermostate" in a) {
        r.modeEid = eid; r.mode = st.state; r.why = a.grund || []; r.windows = a.fenster || []; r.thermos = Object.keys(a.thermostate || {}); if (a.entry_id) r.id = a.entry_id; r.humEid = a.luftfeuchte_sensor || ""; r.rtEid = a.raumtemperatur_sensor || ""; r.rtUse = a.raumtemperatur_nutzung || {}; r.rtAlt = a.raumtemperatur_alt === true; r.rtVal = typeof a.raumtemperatur_wert === "number" ? a.raumtemperatur_wert : null; r.wxOff = a.wetter_anpassung === "aus"; r.htr = a.heizer || null; r.reg = a.regelung || null; r.pres = a.praesenz || null; r.airOff = a.lueftungshinweise === "aus"; r.airEvery = a.lueften_nach_h != null ? Number(a.lueften_nach_h) : 8; r.lastAir = a.zuletzt_gelueftet ? new Date(a.zuletzt_gelueftet).getTime() : 0;
        const E = a.ersparnis || {}; r.fuel = FUELS[E.brennstoff] ? E.brennstoff : "erdgas"; r.apk = Number(E.menge_pro_kwh) || 0.1; r.pauses = E.pausen || 0; r.kw = E.kw || 0; r.sparAb = E.neu_ab || "";
        ["day", "month", "year", "total"].forEach((k) => { const v = E[k]; if (v) r.sc[k] = { gas: Number(v[0]) || 0, kwh: Number(v[1]) || 0 }; });
        r.luft = a.luft || null; r.ohneWirkung = a.ohne_wirkung === true;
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

  _pres() { return { mode: "home", temp: 16, preheat: true, preheat_time: "12:00", auto: true, persons: [], away_after: 30, cal: "", cal_pre: 120, cal_kw: "", ...(this._cfg.presence || {}) }; }
  _away() { const p = this._pres(); return (p.effective ?? p.mode) !== "home"; }
  _fmtD(iso) { return iso ? new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) : "–"; }

  /* ---------------- Gruppen ---------------- */
  _collapsed() {
    try { return new Set(JSON.parse(swLS.getItem("fh_collapsed") || "[]")); } catch (_) { return new Set(); }
  }
