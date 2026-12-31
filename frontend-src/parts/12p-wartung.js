  /* ================= Modul 15: Daten, Meldungen und Garantien (Seite: 12p4, Editor: 12p3) ================= */
  _waAct(a, b) {
    if (a.startsWith("waxg")) { this._wtGarAct(a, b); return; }
    this._wtAct(a, b);
  }

  /* ---- Termine (echte Daten aus wartung.py) ---- */
  _wtLoad(force, alt = 15000) {
    if (!this._hass || this._wtBusy) return;
    if (!force && this._wtD && Date.now() - this._wtD.ts < alt) return;
    const vor = this._wtSig();
    this._wtBusy = true;
    this._hass.callWS({ type: "fenster_heizung/wt_get" }).then((r) => { this._wtD = { d: r || {}, ts: Date.now() }; })
      .catch(() => { this._wtD = { d: { ...((this._wtD && this._wtD.d) || {}), error: true }, ts: Date.now() - 10000 }; })
      .finally(() => { this._wtBusy = false; if ((this._mdActive && (this._mdActive() === "wa" || this._mdActive() === "ef")) || (this._tm2Shows && this._tm2Shows("wa")) || (this._stOpen && ["md", "ak"].includes(this._stA)) || (this._wtHz && vor !== this._wtSig())) this._render(); if (this._modal && ["msset", "stodet"].includes(this._modal.type)) this._renderModal(); });
  }
  /* Fällige Termine für die Hinweise auf „Heute“ (Schritt W1). Geladen wird dort höchstens alle fünf Minuten. */
  _wtSig() { return ((this._wtD && this._wtD.d && this._wtD.d.tasks) || []).filter((t) => t.st === "due" || t.st === "over").map((t) => t.id + t.st + t.days).join(); }
  _wtHints() {
    if (!this._mdState().on.wa) return [];
    this._wtHz = true; this._wtLoad(false, 300000);
    const L = (this._wt().tasks || []).filter((t) => (t.st === "due" || t.st === "over") && !(t.q && t.q.still)), u = (t) => [t.area, t.pro ? "Fachbetrieb" : ""].filter(Boolean).map(esc).join(" · ");
    if (!L.length) return [];
    if (L.length <= 2) return L.map((t) => ({ k: `wa:${t.id}:${t.last || t.first}`, i: "tools", hd: "wrench", t: esc(t.name), s: [esc(this._wtWhen(t)), u(t)].filter(Boolean).join(" · "), r: "heute", c: "wa", mod: "wa", ...(t.q && t.q.akt !== "ok" ? {} : { wtid: t.id }) }));
    return [{ k: `wa:${L.map((t) => t.id).sort().join()}`, i: "tools", hd: "wrench", t: `${L.length} Wartungen sind fällig`, s: L.slice(0, 3).map((t) => esc(t.name)).join(", ") + (L.length > 3 ? ` und ${L.length - 3} weitere` : ""), r: "heute", c: "wa", mod: "wa" }];
  }
  _wt() { return (this._wtD && this._wtD.d) || {}; }
  _wtDay(iso) { if (!iso) return "–"; const [y, m, d] = String(iso).split("-"); return `${d}.${m}.${y}`; }
  _wtEvery(t) {
    if (t.q) return t.sub || t.q.n || "";
    if (t.zae) return `nach ${this._wtMenge(t.zae.typ, t.zae.ziel, 2)}`; if (t.art === "monat") return `${+t.every > 1 ? `alle ${t.every} Jahre` : "jedes Jahr"} am ${this._wtFest(t)}`;
    const n = +t.every || 1, u = t.unit in { d: 1, w: 1, m: 1, y: 1 } ? t.unit : "m"; return n === 1 ? { d: "jeden Tag", w: "jede Woche", m: "jeden Monat", y: "jedes Jahr" }[u] : `alle ${n} ${{ d: "Tage", w: "Wochen", m: "Monate", y: "Jahre" }[u]}`; }
  _wtWhen(t) {
    const d = t.days;
    if (t.st === "off") return "pausiert";
    if (t.st === "new") return "noch kein Datum";
    if (t.apt) return d === 0 ? "Termin heute" : d === 1 ? "Termin morgen" : d > 1 ? `Termin am ${this._wtDay(t.due)}` : d === -1 ? "Termin war gestern" : `Termin war vor ${-d} Tagen`;
    if (t.voll) { const z = t.zae || ((this._wt().tasks || []).find((x) => x.id === t.id) || {}).zae; return `nach ${z ? this._wtMenge(z.typ, t.zahl, 2) : num(t.zahl, 0)} fällig`; }
    if (d == null) return "zählt";
    if (t.gesch && d > 0) return `${d === 1 ? "morgen" : d > 60 ? `am ${this._wtDay(t.due)}` : `in ${d} Tagen`}, geschätzt`;
    if (d === 0) return "heute fällig";
    if (d === 1) return "morgen";
    if (d > 1) return d > 60 ? `am ${this._wtDay(t.due)}` : `in ${d} Tagen`;
    return d === -1 ? "seit gestern fällig" : `seit ${-d} Tagen fällig`;
  }
  _wtPct(t) {
    if (t.voll) return 100; if (t.pct != null) return 100 - t.pct;
    const zp = t.zae && t.zahl != null ? Math.min(100, Math.round((t.zahl / t.zae.ziel) * 100)) : 0; if (t.zae && (t.gesch || !t.due || !t.last)) return zp;
    if (!t.due || !t.last) return t.st === "new" ? 0 : 100;
    const a = new Date(t.last + "T12:00:00").getTime(), b = new Date(t.due + "T12:00:00").getTime(), n = Date.now();
    return Math.max(zp, Math.min(100, Math.round(((n - a) / Math.max(1, b - a)) * 100)));
  }
  /* ---- Geräte aus der Haus-Akte („Gehört zu“, ab App 0.16): Alter, Rauchmelder-Lebensdauer, Garantie ---- */
  _wtDevAge(d) { const a = d.age; if (!a) return ""; const y = a.y === 1 ? "1 Jahr" : `${a.y} Jahre`; return a.y === 0 ? (a.m === 1 ? "1 Monat alt" : `${a.m} Monate alt`) : a.m ? `${y} ${a.m === 1 ? "1 Monat" : a.m + " Monate"} alt` : `${y} alt`; }
  _wtDevKind(k) { return { rauchmelder: "Rauchmelder", solar: "Solar", speicher: "Speicher", waermepumpe: "Wärmepumpe", wallbox: "Wallbox", sonstiges: "Sonstiges" }[k] || "Gerät"; }
  _wtDevIc(k) { return { rauchmelder: "alert", solar: "sun", speicher: "bolt", waermepumpe: "heatpump", wallbox: "plug", sonstiges: "link" }[k] || "link"; }
  /* Kurze Zeile für Steckbrief und Liste: Garantie bis … oder Rauchmelder-Hinweis */
  _wtDevInfo(d) {
    const out = [];
    if (d.life === "over") out.push(["due", "Austausch fällig"]); else if (d.life === "soon") out.push(["soon", "Austausch einplanen"]); else if (d.life === "ok") out.push(["ok", "im Plan"]);
    if (d.gar) out.push([d.gar.st === "over" ? "over" : d.gar.st, d.gar.days < 0 ? "Garantie abgelaufen" : `Garantie bis ${this._wtDay(d.end)}`]);
    return out;
  }
  _wtDevs() {
    const G = this._wt().gar, L = (G && G.devs) || [];
    if (!G || !G.on || !L.length) return "";
    const rows = L.map((d) => `<div class="wtr ${d.life === "over" ? "over" : ""}"><div class="wtring" style="--p:${d.life === "over" ? 100 : d.life === "soon" ? 90 : 40};--c:${d.life === "over" ? "#f87171" : d.life === "soon" ? "#fbbf24" : "#2dd4bf"}"><span>${ic(this._wtDevIc(d.kind), 18)}</span></div>
      <div class="t"><b>${esc(d.name)}</b><small>${[this._wtDevKind(d.kind), d.room, [d.brand, d.model].filter(Boolean).join(" "), this._wtDevAge(d)].filter(Boolean).map(esc).join(" · ")}</small>${this._wtDevInfo(d).map(([st, t]) => `<span class="wtst ${st}" style="margin-right:4px">${esc(t)}</span>`).join("")}</div></div>`).join("");
    return `<div class="wtdevs" style="margin-top:14px"><div style="font-weight:800;margin-bottom:6px">Geräte aus der Haus-Akte</div><div class="wtl">${rows}</div>
      <div class="mut sm" style="margin-top:6px">Rauchmelder halten rund 10 Jahre. Ab dem 9. Jahr und einen Monat vor dem 10. Jahr gibt es eine Meldung.</div></div>`;
  }

  /* ---- Garantien aus der App „Haus-Akte“ (nur lesen, Ampel wie bei den Terminen) ---- */
  _wtGar() {
    const G = this._wt().gar, adm = this._admin();
    if (!G || !this._haAn()) return "";   /* einschalten: Einstellungen › Verbinden › Haus-Akte */
    const S = G.sum || {}, all = !!this._wtGall, today = (this._wt().today || "");
    const col = { ok: "#2dd4bf", soon: "#fbbf24", due: "#f87171", over: "#8e99ae" };
    const lbl = { ok: "im Plan", soon: "bald", due: "endet gleich", over: "abgelaufen" };
    const open = (G.items || []).filter((g) => g.days >= 0), gone = (G.items || []).length - open.length;
    const shown = all ? G.items || [] : open.slice(0, 6);
    const when = (g) => g.days === 0 ? "endet heute" : g.days === 1 ? "endet morgen" : g.days > 1 ? (g.days > 90 ? `bis ${this._wtDay(g.end)}` : `noch ${g.days} Tage`) : `seit ${-g.days} Tagen vorbei`;
    const pct = (g) => { if (!g.months) return 100; const e = new Date(g.end + "T12:00:00").getTime(), a = e - g.months * 30.44 * 864e5; return Math.max(0, Math.min(100, Math.round(((Date.now() - a) / (e - a)) * 100))); };
    const rows = shown.map((g) => `<div class="wtr ${g.st === "over" ? "off" : g.st}"><div class="wtring" style="--p:${pct(g)};--c:${col[g.st]}"><span>${ic("shield", 18)}</span></div>
      <div class="t"><b>${esc(g.name)}</b><small>${[g.room, g.months ? g.months + " Monate Garantie" : ""].filter(Boolean).map(esc).join(" · ")}</small><span class="wtst ${g.st}">${lbl[g.st]} · ${esc(when(g))}</span></div></div>`).join("");
    const more = !all && open.length > 6 ? `${open.length - 6} weitere` : "";
    const toggle = (more || gone) ? `<button class="wtlink" data-act="waxgall">${all ? "Nur die nächsten zeigen" : [more, gone ? `${gone} abgelaufen` : ""].filter(Boolean).join(" · ") + " anzeigen"}</button>` : "";
    const stamp = G.at ? `Zuletzt von der App: ${this._wtDay(G.at.slice(0, 10))}${G.at.slice(0, 10) === today ? " (heute)" : ""}` : "Noch nichts von der App erhalten";
    const adm_ = adm ? `<div class="wtacts" style="margin-top:12px"><button class="btn2" data-act="waxgset">Einstellungen</button></div>` : "";
    return `<div class="card wtg"><h2 style="margin:0">${ic("shield", 18)}Garantien aus der Haus-Akte</h2>
      <div class="mut sm" style="margin:4px 0 10px">${S.total || 0} Garantien · ${(S.soon || 0) + (S.due || 0)} enden bald · ${S.over || 0} abgelaufen · ${esc(stamp)}</div>
      ${rows ? `<div class="wtl">${rows}</div>` : `<div class="mut">Noch keine Garantien. Tippe in der App unter Strom & Wärme auf „Jetzt senden“.</div>`}${toggle}${this._wtDevs()}${adm_}</div>`;
  }
  _wtGarAct(a, b) {
    if (b.tagName === "A" && (a === "waxgappl" || a === "waxgappd")) { setTimeout(() => this._wtGarAct(a, {}), 400); return; }   /* erst den Link öffnen lassen: ein neu gezeichneter Knopf bricht ihn ab */
    if (this._haAct(a, b)) return;
    this._wtGarAct0(a, b); this._haMal();
  }
  _wtGarAct0(a, b) {
    const call = (m, ok) => this._wtCall({ type: "fenster_heizung/wt_gar", ...m }, ok);
    if (a === "waxgappv") { this._haStand("verb"); if (!(this._wt().gar || {}).on || !this._admin()) return; a = "waxgaddr"; }
    if (a === "waxgall") { this._wtGall = !this._wtGall; this._render(); }
    else if (a === "waxgon") call({ on: true }, (r) => { this._wtGa = { url: r.url, path: r.path }; this._toast("Verbindung eingeschaltet"); });
    else if (a === "waxgoff") { if (!this._wtGoff) { this._wtGoff = true; this._render(); return; } this._wtGoff = false; call({ on: false }, () => { this._wtGa = null; this._toast("Verbindung aus, Garantien gelöscht"); }); }
    else if (a === "waxgnot") { this._wtGoff = false; this._render(); }
    else if (a === "waxgrenew") call({ renew: true }, (r) => { this._wtGa = { url: r.url, path: r.path }; this._toast("Neue Adresse – in der App ändern"); });
    else if (a === "waxglead") call({ lead: +b.dataset.v }, () => this._toast("Gespeichert"));
    else if (a === "waxgnotify") call({ notify: String(this._wtGn || "").trim() }, () => { this._wtGn = null; this._toast("Gespeichert"); });
    else if (a === "waxgaddr") this._hass.callWS({ type: "fenster_heizung/wt_gar_addr" }).then((r) => { this._wtGa = { url: r.url, path: r.path }; this._haMal(); }).catch(() => this._toast("Adresse nicht geladen"));
    else if (a === "waxgcopy") { const A = this._wtGa || {}; this._clip(A.url || A.path || "", "Adresse kopiert"); }
  }
  _wtCall(msg, ok) {
    if (this._wtSending) return; this._wtSending = true;
    this._hass.callWS(msg).then((r) => {
      if (r && r.tasks) this._wtD = { d: r, ts: Date.now() };
      if (r && r.ok === false) this._toast({ name: "Bitte einen Namen eingeben", full: "Es sind schon 100 Termine angelegt", future: "Das Datum liegt in der Zukunft", past: "Der Tag liegt in der Vergangenheit", unknown: "Den Termin gibt es nicht mehr", quelle: "Das Modul hat nicht geantwortet. Nichts wurde abgehakt.", nothing: "Nichts zum Zurücknehmen", max: "Nur mit Sponsor Max", lead: "Dieser Vorlauf ist nicht erlaubt", notify: "Der Dienst muss mit notify. beginnen" }[r.err] || "Hat nicht geklappt");
      else if (ok) ok(r);
    }).catch((e) => this._toast("Nicht gespeichert: " + ((e && e.message) || e))).finally(() => { this._wtSending = false; this._render(); if (this._modal && this._modal.type === "wted" && this._wtDet && !this._wtFin) this._renderModal(); this._haMal(); });
  }
  /* ---- Erinnern: einmalige Frage im Modul, danach unter Einstellungen (nur Administratoren) ---- */
  _wtHandys() {
    const M = this._wt().mel || {}, N = Object.keys((this._hass.services || {}).notify || {}).filter((n) => n.startsWith("mobile_app_")).map((n) => "notify." + n);
    return [...new Set([...N, ...(M.to || [])])].sort();
  }
  _wtHandy(s) { const n = s.replace(/^notify\.(mobile_app_)?/, "").replace(/_/g, " "); return n.replace(/(^|\s)(\S)/g, (_, x, y) => x + y.toUpperCase()).replace(/\biphone\b/gi, "iPhone").replace(/\bipad\b/gi, "iPad"); }
  _wtMelFrage() {
    const M = this._wt().mel, H = this._wtHandys();
    if (!M || M.gefragt || !this._admin() || !H.length) return "";
    return `<div class="card wtfr"><b>Soll dich Strom & Wärme erinnern?</b><p>Ist eine Wartung fällig, kommt morgens um ${esc(M.zeit)} Uhr eine Meldung. Abhaken geht direkt darin.</p>
      <div class="wtacts"><button class="btn2 pri" data-act="waxtmja">${H.length === 1 ? `Ja, auf ${esc(this._wtHandy(H[0]))}` : `Ja, auf alle ${H.length} Geräte`}</button>${H.length > 1 ? `<button class="btn2" data-act="waxtmwahl">Auswählen</button>` : ""}<button class="btn2" data-act="waxtmnein">Nein</button></div></div>`;
  }
  _wtMelSeite() {
    const M = this._wt().mel, H = this._wtHandys(); if (!M) return "";
    const sw = (an, k, l, x = "") => `<button class="sw ${an ? "on" : ""}" data-act="waxtmsw" data-k="${k}" ${x} role="switch" aria-checked="${!!an}" aria-label="${esc(l)}"></button>`;
    if (!this._admin()) return this._dsKarte(this._dsKopf("schedule", "#fbbf24", "Erinnern", "", M.an && M.to.length ? `Um ${esc(M.zeit)} Uhr auf ${M.to.length} ${M.to.length === 1 ? "Gerät" : "Geräte"}` : "Aus") + this._dsZeile("", "Ändern können das nur Administratoren."));
    const an = M.an && M.to.length;
    return this._dsKarte(this._dsKopf("schedule", "#fbbf24", "Erinnern", "", !H.length ? "Kein Gerät verbunden" : an ? `Um ${esc(M.zeit)} Uhr, alles in einer Meldung` : M.an ? "Wähle mindestens ein Gerät" : "Aus", H.length ? sw(M.an, "an", "Erinnern") : "")
      + (!H.length ? this._dsZeile("", "Melde dich auf dem Handy in der App von Home Assistant an, dann erscheint es hier.") : !M.an ? "" : H.map((s) => this._dsZeile(esc(this._wtHandy(s)), "", sw(M.to.includes(s), "to", this._wtHandy(s), `data-s="${esc(s)}"`))).join("")
        + this._dsZeile("Uhrzeit", "", `<span class="dss"><select data-f="mzxwtzeit" aria-label="Uhrzeit">${(M.zeiten || []).map((z) => `<option ${z === M.zeit ? "selected" : ""}>${z}</option>`).join("")}</select></span>`)
        + this._dsZeile("Nachhaken", "Jede Woche, solange etwas überfällig ist", sw(M.nach, "nach", "Nachhaken"))));
  }
  _wtMelSet(cfg, txt) { this._wtCall({ type: "fenster_heizung/wt_mel", cfg }, () => this._toast(txt || "Gespeichert")); }
  _wtMelAct(a, b) {
    const M = this._wt().mel || { to: [] };
    if (a === "waxtmja") this._wtMelSet({ an: true, to: this._wtHandys() }, "Erinnerungen sind an");
    else if (a === "waxtmnein") this._wtMelSet({ an: false }, "Einschalten geht jederzeit in den Einstellungen");
    else if (a === "waxtmwahl") { this._modal = { type: "msset", id: "wa" }; this._renderModal(); }
    else if (b.dataset.k === "to") { const s = b.dataset.s; this._wtMelSet({ to: M.to.includes(s) ? M.to.filter((x) => x !== s) : [...M.to, s] }); }
    else this._wtMelSet({ [b.dataset.k]: !M[b.dataset.k] });
  }
  _wtAct(a, b) {
    if (a.startsWith("waxg")) { this._wtGarAct(a, b); return; }
    if (/^waxtm(ja|nein|wahl|sw)$/.test(a)) { this._wtMelAct(a, b); return; }
    const id = b.dataset.id || "", T = this._wt().tasks || [];
    if (this._wtSeitAct(a, b) || this._wtEdAct(a, b)) return;
    if (a === "waxtdone") this._wtCall({ type: "fenster_heizung/wt_act", act: "done", tid: id }, (r) => { const t = (r.tasks || []).find((x) => x.id === id); this._toast(t && t.due ? `Erledigt – nächster Termin ${this._wtDay(t.due)}` : "Erledigt"); });
    else if (a === "waxtundo") this._wtCall({ type: "fenster_heizung/wt_act", act: "undo", tid: id }, () => this._toast("Zurückgenommen"));
  }
