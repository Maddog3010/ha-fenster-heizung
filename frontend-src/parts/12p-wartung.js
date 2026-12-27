  /* ================= Modul 15: Termine (ab v0.2 Build 2) und Konzept zum Durchklicken ================= */
  _waTab() {
    let t = this._waT; if (!t) { try { t = swLS.getItem("fh_wa_tab"); } catch (_) { /* privater Modus */ } }
    return WA_TABS.some((x) => x[0] === t) ? t : "t";
  }
  _waSel(k) { const s = (this._waP || {})[k], n = WA_PINS[k].pins.length; return Number.isInteger(s) && s >= 0 && s < n ? s : 0; }
  _waShot(k) {
    const d = WA_PINS[k], sel = this._waSel(k), cur = d.pins[sel];
    const pins = d.pins.map((p, i) => `<button class="gapin${i === sel ? " on" : ""}" style="left:${p[0]}%;top:${p[1]}%" data-act="waxpin" data-k="${k}" data-i="${i}" aria-label="${esc(p[2])}" aria-pressed="${i === sel}">${i + 1}</button>`).join("");
    const rows = d.pins.map((p, i) => i === sel ? "" : `<button class="garow" data-act="waxpin" data-k="${k}" data-i="${i}"><span class="gan">${i + 1}</span>${esc(p[2])}</button>`).join("");
    return `<div class="card" style="padding:12px 16px"><b>${esc(d.t)}</b><div class="mut sm">${esc(d.alt)}</div></div>
      <div class="gamain"><div class="gashot"><img data-keep="1" src="${GA_IMG}${d.img}${this._ver ? "?v=" + encodeURIComponent(this._ver) : ""}" alt="${esc(d.alt)}" loading="lazy" decoding="async">${pins}<span class="gatip">Tippe auf eine Zahl</span></div>
      <div class="galist"><div class="card gacur"><div class="gah"><span class="gan">${sel + 1}</span><b>${esc(cur[2])}</b></div><p>${esc(cur[3])}</p></div>${rows}</div></div>`;
  }
  _waPage() {
    const t = this._waTab();
    const tabs = `<div class="sftabs gatabs" role="tablist">${WA_TABS.map(([k, l]) => `<button class="${k === t ? "on" : ""}" role="tab" aria-selected="${k === t}" data-act="waxtab" data-k="${k}">${l}</button>`).join("")}</div>`;
    if (t === "t") return `${tabs}${this._wtPage()}`;
    const body = t !== "fp" ? this._waShot(t) : `<div class="gast">${WA_STEPS.map(([n, tt, d], i) => `<div class="s"><b><span class="gastg ${i < WA_DONE ? "d" : "s"}">${/^\d+$/.test(n) ? "Build " + n : n}</span>${tt}</b><span class="d">${d}</span></div>`).join("")}</div>
      <div class="card"><h2>${ic("puzzle", 18)}Weitere Ideen</h2><div class="gschips">${WA_IDEAS.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div>
      <div class="card"><h2>${ic("info", 18)}Noch offen</h2><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">${WA_OPEN.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    return `${tabs}<div style="display:grid;gap:12px">${body}</div>
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>Coming soon …</b><br><span class="mut">Dieses Modul ist in Entwicklung. Unter „Termine“ legst du schon echte Termine an. Die übrigen Reiter zeigen, wie es weitergeht – die Termine in den Bildern sind Beispiele. Erinnerungen aufs Handy kommen mit Build 5.</span></div></div>`;
  }
  _waAct(a, b) {
    if (a.startsWith("waxg")) { this._wtGarAct(a, b); return; }
    if (a.startsWith("waxt") && a !== "waxtab") { this._wtAct(a, b); return; }
    if (a === "waxtab") { this._waT = b.dataset.k; try { swLS.setItem("fh_wa_tab", this._waT); } catch (_) { /* privater Modus */ } this._render(); }
    else if (a === "waxpin") { this._waP = { ...(this._waP || {}), [b.dataset.k]: +b.dataset.i }; this._render(); }
  }

  /* ---- Termine (echte Daten aus wartung.py) ---- */
  _wtLoad(force) {
    if (!this._hass || this._wtBusy) return;
    if (!force && this._wtD && Date.now() - this._wtD.ts < 15000) return;
    this._wtBusy = true;
    this._hass.callWS({ type: "fenster_heizung/wt_get" }).then((r) => { this._wtD = { d: r || {}, ts: Date.now() }; })
      .catch(() => { this._wtD = { d: { ...((this._wtD && this._wtD.d) || {}), error: true }, ts: Date.now() - 10000 }; })
      .finally(() => { this._wtBusy = false; if ((this._mdActive && (this._mdActive() === "wa" || this._mdActive() === "ef")) || (this._tm2Shows && this._tm2Shows("wa")) || (this._stOpen && this._stA === "md")) this._render(); if (this._modal && this._modal.type === "msset") this._renderModal(); });
  }
  _wt() { return (this._wtD && this._wtD.d) || {}; }
  _wtDay(iso) { if (!iso) return "–"; const [y, m, d] = String(iso).split("-"); return `${d}.${m}.${y}`; }
  _wtEvery(t) { const n = +t.every || 1, u = t.unit in { d: 1, w: 1, m: 1, y: 1 } ? t.unit : "m"; return n === 1 ? { d: "jeden Tag", w: "jede Woche", m: "jeden Monat", y: "jedes Jahr" }[u] : `alle ${n} ${{ d: "Tage", w: "Wochen", m: "Monate", y: "Jahre" }[u]}`; }
  _wtWhen(t) {
    const d = t.days;
    if (t.st === "off") return "pausiert";
    if (t.st === "new") return "noch kein Datum";
    if (t.voll) return `nach ${num(t.fahrten, 0)} Fahrten fällig`;
    if (d === 0) return "heute fällig";
    if (d === 1) return "morgen";
    if (d > 1) return d > 60 ? `am ${this._wtDay(t.due)}` : `in ${d} Tagen`;
    return d === -1 ? "seit gestern fällig" : `seit ${-d} Tagen fällig`;
  }
  _wtPct(t) {
    if (t.voll) return 100;
    if (!t.due || !t.last) return t.st === "new" ? 0 : 100;
    const a = new Date(t.last + "T12:00:00").getTime(), b = new Date(t.due + "T12:00:00").getTime(), n = Date.now();
    return Math.max(0, Math.min(100, Math.round(((n - a) / Math.max(1, b - a)) * 100)));
  }
  _wtPage() {
    this._wtLoad();
    const D = this._wt(), S = D.sum || {}, T = D.tasks || [], adm = this._admin(), today = D.today || "";
    if (!this._wtD) return `<div class="card"><span class="mut">Termine werden geladen …</span></div>`;
    if (D.error && !D.tasks) return `<div class="card"><b>Termine nicht geladen</b><div class="mut sm">Modul 15 antwortet nicht. Nach einem Update bitte Home Assistant neu starten.</div></div>`;
    const yr = (today || "").slice(0, 4) || new Date().getFullYear();
    const kpi = `<div class="wtk"><div class="r"><small>Fällig</small><b>${(S.over || 0) + (S.due || 0)}</b></div><div class="a"><small>Bald</small><b>${S.soon || 0}</b></div><div class="g"><small>Im Plan</small><b>${S.ok || 0}</b></div><div class="l"><small>Erledigt ${yr}</small><b>${S.done_year || 0}</b></div></div>`;
    const ed = this._wtEd ? this._wtEditor() : "";
    const bar = `<div class="wtbar"><span class="mut sm">${T.length ? `${T.length} ${T.length === 1 ? "Termin" : "Termine"}${S.next ? ` · als Nächstes: ${esc(S.next.name)} ${esc(this._wtWhen(S.next))}` : ""}` : ""}</span>${adm && !this._wtEd && T.length < (D.max || 100) ? `<button class="btn2" data-act="waxtnew">${ic("plus", 16)} Neuer Termin</button>` : ""}</div>`;
    if (!T.length && !this._wtEd) return `<div style="display:grid;gap:12px">${kpi}<div class="card wtempty">${ic("tools", 30)}<b style="display:block;margin-top:6px">Noch keine Termine</b><p>Lege Wartungen mit einem Abstand an, zum Beispiel „Heizungswartung jedes Jahr“. Ein Tipp auf „Erledigt“ setzt das Datum, der nächste Termin rechnet sich von selbst.</p>${adm ? `<button class="btn2" style="flex:none;padding:10px 18px" data-act="waxtnew">${ic("plus", 16)} Ersten Termin anlegen</button>` : `<span class="mut sm">Anlegen können nur Administratoren.</span>`}</div>${this._wtGar()}</div>`;
    const lbl = { ok: "im Plan", soon: "bald", due: "fällig", over: "überfällig", new: "offen", off: "pausiert" };
    const col = { ok: "#2dd4bf", soon: "#fbbf24", due: "#f87171", over: "#f87171", new: "#a78bfa", off: "#8e99ae" };
    const rows = T.map((t) => {
      const h = (t.hist || [])[(t.hist || []).length - 1], undo = adm && h && h.d === today && "prev" in h;
      const sub = [t.area, this._wtEvery(t), t.last ? `zuletzt ${this._wtDay(t.last)}` : "", t.cov ? (t.fahrten != null ? `${num(t.fahrten, 0)} von ${num(t.ziel, 0)} Fahrten` : "Rollladen fehlt in Modul 6") : "", t.pro ? "Fachbetrieb" : ""].filter(Boolean).map(esc).join(" · ");
      const btns = adm ? `<div class="wtbtns">${undo ? `<button class="wtun" data-act="waxtundo" data-id="${esc(t.id)}">Rückgängig</button>` : ""}${t.st !== "off" && !undo ? `<button class="wtok" data-act="waxtdone" data-id="${esc(t.id)}" aria-label="${esc(t.name)} erledigt">${ic("check", 15)} Erledigt</button>` : ""}<button data-act="waxtedit" data-id="${esc(t.id)}" aria-label="${esc(t.name)} bearbeiten">${ic("pencil", 15)}</button></div>` : "";
      return `<div class="wtr ${t.st}"><div class="wtring" style="--p:${this._wtPct(t)};--c:${col[t.st] || col.ok}"><span>${ic(t.icon || "tools", 18)}</span></div>
        <div class="t"><b>${esc(t.name)}</b><small>${sub}</small><span class="wtst ${t.st}">${lbl[t.st] || ""}${t.st !== "new" && t.st !== "off" ? " · " + esc(this._wtWhen(t)) : ""}</span></div>${btns}</div>`;
    }).join("");
    return `<div style="display:grid;gap:12px">${kpi}${bar}${ed}<div class="wtl">${rows}</div>
      ${S.cost_year ? `<div class="mut sm">Kosten ${yr}: ${num(S.cost_year, 2)} € (aus den Erledigt-Einträgen)</div>` : ""}${this._wtGar()}</div>`;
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

  /* ---- Garantien aus der iOS-App „Haus-Akte“ (nur lesen, Ampel wie bei den Terminen) ---- */
  _wtGar() {
    const G = this._wt().gar, adm = this._admin();
    if (!G || !this._labOn("ga")) return "";
    if (!G.on) {
      if (!adm) return "";
      return `<div class="card wtg"><h2 style="margin:0">${ic("shield", 18)}Garantien aus der Haus-Akte</h2>
        <p class="mut" style="margin:6px 0 10px;line-height:1.45">Die iPhone-App „Haus-Akte“ kann die Enddaten deiner Garantien hierher schicken. Du siehst sie dann mit Ampel neben den Terminen und bekommst eine Meldung, bevor eine Garantie endet. Es werden nur Name, Raum und Enddatum übertragen, dazu Marke, Modell und Kaufdatum für Dinge, die du in der App einem Gerät zugeordnet hast („Gehört zu“). Keine Fotos, Belege und Preise.</p>
        <button class="btn2" data-act="waxgon" style="background:#2dd4bf;color:#06201c;border-color:#2dd4bf">${ic("plus", 16)} Verbindung einschalten</button></div>`;
    }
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
    let adm_ = "";
    if (adm) {
      const A = this._wtGa;
      const curN = this._wtGn != null ? this._wtGn : G.notify || "";
      const svcL = Object.keys((this._hass.services && this._hass.services.notify) || {}).filter((n) => !["send_message", "persistent_notification", "reload"].includes(n)).map((n) => "notify." + n).sort((x, y) => Number(y.startsWith("notify.mobile_app")) - Number(x.startsWith("notify.mobile_app")) || x.localeCompare(y));
      if (curN && !svcL.includes(curN)) svcL.unshift(curN);
      const svcOpts = [`<option value=""${curN ? "" : " selected"}>Keine, nur das Ereignis</option>`, ...svcL.map((n) => `<option value="${esc(n)}"${n === curN ? " selected" : ""}>${esc(n)}</option>`)].join("");
      const addr = A ? `<div class="wtaddr"><code class="wtsel">${esc(A.url || A.path)}</code><button class="btn2" data-act="waxgcopy">Kopieren</button></div>
        <div class="mut sm">Diese Adresse trägst du in der Haus-Akte unter Einstellungen → Strom & Wärme ein. Wer sie kennt, kann Garantien melden. Behandle sie wie ein Passwort.</div>`
        : `<button class="btn2" data-act="waxgaddr">Adresse für die App anzeigen</button>`;
      const ask = this._wtGoff;
      adm_ = `<div class="wtgset"><div><label>Meldung vor Ablauf</label><div class="wttpl">${(G.leads || []).map((n) => `<button class="${n === G.lead ? "on" : ""}" data-act="waxglead" data-v="${n}" aria-pressed="${n === G.lead}">${n} Tage</button>`).join("")}</div></div>
        <div><label>Meldung aufs Handy (optional)</label><div class="inl2"><select class="osel" data-f="wtf" data-k="gnotify">${svcOpts}</select><button class="btn2" data-act="waxgnotify">Speichern</button></div>
        <div class="mut sm">Ohne Dienst gibt es das Ereignis „fenster_heizung_garantie_bald“ für eigene Automationen.</div></div>
        <div>${addr}</div>
        <div class="wtacts"><button class="btn2" data-act="waxgrenew">Neue Adresse erzeugen</button>${ask ? `<button class="btn2 wtdel" data-act="waxgoff" style="margin-left:0">Wirklich ausschalten und Garantien löschen</button><button class="btn2" data-act="waxgnot">Abbrechen</button>` : `<button class="btn2 wtdel" data-act="waxgoff" style="margin-left:0">Verbindung ausschalten</button>`}</div></div>`;
    }
    return `<div class="card wtg"><h2 style="margin:0">${ic("shield", 18)}Garantien aus der Haus-Akte</h2>
      <div class="mut sm" style="margin:4px 0 10px">${S.total || 0} Garantien · ${(S.soon || 0) + (S.due || 0)} enden bald · ${S.over || 0} abgelaufen · ${esc(stamp)}</div>
      ${rows ? `<div class="wtl">${rows}</div>` : `<div class="mut">Noch keine Garantien. Öffne in der Haus-Akte Einstellungen → Strom & Wärme und tippe auf „Jetzt senden und testen“.</div>`}${toggle}${this._wtDevs()}${adm_}</div>`;
  }
  /* Karte „Labs“ oben in Modul 15: Kurzfassung, die große Karte steht unter „Termine“ */
  _lab_ga() {
    const G = this._wt().gar;
    if (!G) return `<div class="mut sm">Die Wartung wird noch geladen.</div>`;
    const jump = `<button class="btn2" data-act="waxgjump" style="margin-top:10px">${ic("shield", 16)} Zu den Garantien</button>`;
    if (!G.on) return `<div style="font-size:1.05rem;margin:2px 0 4px"><b>Noch nicht verbunden</b></div><div class="mut sm">${this._admin() ? "Die Verbindung schaltest du in der Karte „Garantien aus der Haus-Akte“ ein." : "Ein Administrator schaltet die Verbindung ein."}</div>${this._admin() ? jump : ""}`;
    const S = G.sum || {}, today = this._wt().today || "";
    const bald = (S.soon || 0) + (S.due || 0);
    const stamp = G.at ? `Zuletzt von der App: ${this._wtDay(G.at.slice(0, 10))}${G.at.slice(0, 10) === today ? " (heute)" : ""}` : "Noch nichts von der App erhalten";
    const dv = G.devs || [], alt = dv.filter((d) => d.life === "soon" || d.life === "over").length;
    const dtxt = dv.length ? `<div class="mut sm" style="margin-top:2px">${dv.length} ${dv.length === 1 ? "Gerät" : "Geräte"} zugeordnet${alt ? ` · ${alt} ${alt === 1 ? "Rauchmelder wird" : "Rauchmelder werden"} alt` : ""}</div>` : "";
    return `<div style="font-size:1.05rem;margin:2px 0 6px"><b>${S.total || 0}</b> ${(S.total || 0) === 1 ? "Garantie" : "Garantien"}<span class="mut sm"> · ${bald} ${bald === 1 ? "endet" : "enden"} bald · ${S.over || 0} abgelaufen</span></div>${dtxt}<div class="mut sm">${esc(stamp)}</div>${jump}`;
  }
  _wtGarAct(a, b) { this._wtGarAct0(a, b); if (this._modal && this._modal.type === "msset") this._renderModal(); }
  _wtGarAct0(a, b) {
    const call = (m, ok) => this._wtCall({ type: "fenster_heizung/wt_gar", ...m }, ok);
    if (a === "waxgjump") { if (this._waTab() !== "t") { this._waT = "t"; try { swLS.setItem("fh_wa_tab", "t"); } catch (_) { /* privater Modus */ } this._render(); } setTimeout(() => { const e = this.shadowRoot.querySelector(".wtg"); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); return; }
    if (a === "waxgall") { this._wtGall = !this._wtGall; this._render(); }
    else if (a === "waxgon") call({ on: true }, (r) => { this._wtGa = { url: r.url, path: r.path }; this._toast("Verbindung eingeschaltet – Adresse unten"); });
    else if (a === "waxgoff") { if (!this._wtGoff) { this._wtGoff = true; this._render(); return; } this._wtGoff = false; call({ on: false }, () => { this._wtGa = null; this._toast("Verbindung aus, Garantien gelöscht"); }); }
    else if (a === "waxgnot") { this._wtGoff = false; this._render(); }
    else if (a === "waxgrenew") call({ renew: true }, (r) => { this._wtGa = { url: r.url, path: r.path }; this._toast("Neue Adresse – in der App ändern"); });
    else if (a === "waxglead") call({ lead: +b.dataset.v }, () => this._toast("Gespeichert"));
    else if (a === "waxgnotify") call({ notify: String(this._wtGn || "").trim() }, () => { this._wtGn = null; this._toast("Gespeichert"); });
    else if (a === "waxgaddr") this._hass.callWS({ type: "fenster_heizung/wt_gar_addr" }).then((r) => { this._wtGa = { url: r.url, path: r.path }; this._render(); }).catch(() => this._toast("Adresse nicht geladen"));
    else if (a === "waxgcopy") { const A = this._wtGa || {}; this._clip(A.url || A.path || "", "Adresse kopiert"); }
  }
  _wtTpl() { return [["Schornsteinfeger", 1, "y", "flame", "Heizung"], ["Heizungswartung", 1, "y", "flame", "Heizung"], ["Rauchmelder prüfen", 1, "y", "shield", "Sicherheit"], ["Lüftungsfilter", 6, "m", "fan", "Lüftung"], ["Dunstabzug-Filter", 3, "m", "pot", "Küche"], ["Wasserfilter", 6, "m", "drop", "Wasser"], ["Regenrinne reinigen", 1, "y", "roof", "Haus"], ["Klimaanlage Filter", 3, "m", "fan", "Klima"], ["Wärmepumpe Service", 1, "y", "heatpump", "Heizung"], ["Saugroboter Bürsten", 2, "m", "robot", "Geräte"], ["Rollladen prüfen", 2, "y", "home", "Haus"]]; }
  _wtEditor() {
    const E = this._wtEd, isNew = !E.id, u = E.unit || "m";
    const icons = ["tools", "flame", "fan", "drop", "shield", "heatpump", "boiler", "home", "roof", "plant", "car", "robot", "energy", "sun", "wave", "lamp", "laundry", "pot"];
    const fld = (l, h) => `<div><label>${l}</label>${h}</div>`;
    const inp = (k, type = "text", extra = "") => `<input class="osel" type="${type}" data-f="wtf" data-k="${k}" value="${esc(E[k] == null ? "" : String(E[k]))}" ${extra}>`;
    const tpl = isNew ? `<div><label>Vorlage (füllt die Felder, alles änderbar)</label><div class="wttpl">${this._wtTpl().map((x, i) => `<button data-act="waxttpl" data-i="${i}">${esc(x[0])}</button>`).join("")}</div></div>` : "";
    const ask = this._wtDelAsk === E.id;
    return `<div class="card wted"><h2 style="margin:0">${ic(isNew ? "plus" : "pencil", 18)}${isNew ? "Neuer Termin" : "Termin bearbeiten"}</h2>${tpl}
      <div class="row">${fld("Name", inp("name", "text", 'maxlength="40" placeholder="zum Beispiel Heizungswartung"'))}${fld("Raum oder Anlage", inp("area", "text", 'maxlength="30" placeholder="zum Beispiel Heizung" list="wtraum"'))}<datalist id="wtraum">${((this._raStand() || {}).raeume || []).map((r) => `<option value="${esc(r.name)}">Raum</option>`).join("")}</datalist></div>
      <div class="row">${fld("Abstand", `<div class="inl">${inp("every", "number", 'min="1" max="3650" inputmode="numeric"')}<select class="osel" data-f="wtf" data-k="unit">${[["d", "Tage"], ["w", "Wochen"], ["m", "Monate"], ["y", "Jahre"]].map(([k, l]) => `<option value="${k}"${k === u ? " selected" : ""}>${l}</option>`).join("")}</select></div>`)}${fld("Vorwarnung (Tage vorher „bald“)", inp("lead", "number", 'min="0" max="90" inputmode="numeric"'))}</div>
      <div class="row">${fld("Zuletzt erledigt", inp("last", "date", `max="${esc(this._wt().today || "")}"`))}${fld("Erster Termin (wenn noch nie erledigt)", inp("first", "date"))}</div>
      ${(this._wt().zaehler || []).length || E.cov ? `<div class="row">${fld("Zählt Fahrten von (Modul 6)", `<select class="osel" data-f="wtf" data-k="cov"><option value="">keinem Rollladen</option>${[...(this._wt().zaehler || []), ...(E.cov && !(this._wt().zaehler || []).some((z) => z.e === E.cov) ? [{ e: E.cov, name: this._wzName(E.cov), n: 0 }] : [])].map((z) => `<option value="${esc(z.e)}"${z.e === E.cov ? " selected" : ""}>${esc(z.name)} (bisher ${num(z.n, 0)})</option>`).join("")}</select>`)}${fld("Fällig nach so vielen Fahrten", inp("ziel", "number", 'min="10" max="100000" inputmode="numeric"'))}</div><div class="mut sm">Fällig wird der Termin, sobald das Datum oder die Zahl erreicht ist. Gezählt wird ab der letzten Erledigung.</div>` : ""}
      ${fld("Symbol", `<div class="wtic">${icons.map((k) => `<button class="${(E.icon || "tools") === k ? "on" : ""}" data-act="waxticon" data-k="${k}" aria-label="${k}">${ic(k, 18)}</button>`).join("")}</div>`)}
      ${fld("Notiz", inp("note", "text", 'maxlength="200" placeholder="zum Beispiel Filtertyp oder Telefonnummer"'))}
      <label class="ck"><input type="checkbox" data-f="wtf" data-k="pro"${E.pro ? " checked" : ""}> Macht ein Fachbetrieb</label>
      <label class="ck"><input type="checkbox" data-f="wtf" data-k="off"${E.off ? " checked" : ""}> Pausiert (keine Ampel, zählt nicht mit)</label>
      <div class="wtacts"><button class="btn2" data-act="waxtsave" style="background:#2dd4bf;color:#06201c;border-color:#2dd4bf">${ic("check", 16)} Speichern</button><button class="btn2" data-act="waxtcancel">Abbrechen</button>${isNew ? "" : `<button class="btn2 wtdel" data-act="waxtdel">${ic("trash", 16)} ${ask ? "Wirklich löschen?" : "Löschen"}</button>`}</div></div>`;
  }
  _wtIn(t) { if (t.dataset.k === "gnotify") { this._wtGn = t.value; return; } if (!this._wtEd) return; const k = t.dataset.k; this._wtEd[k] = t.type === "checkbox" ? t.checked : t.value; }
  _wtCall(msg, ok) {
    if (this._wtSending) return; this._wtSending = true;
    this._hass.callWS(msg).then((r) => {
      if (r && r.tasks) this._wtD = { d: r, ts: Date.now() };
      if (r && r.ok === false) this._toast({ name: "Bitte einen Namen eingeben", full: "Es sind schon 100 Termine angelegt", future: "Das Datum liegt in der Zukunft", unknown: "Den Termin gibt es nicht mehr", nothing: "Nichts zum Zurücknehmen", max: "Nur mit Sponsor Max", lead: "Dieser Vorlauf ist nicht erlaubt", notify: "Der Dienst muss mit notify. beginnen" }[r.err] || "Hat nicht geklappt");
      else if (ok) ok(r);
    }).catch((e) => this._toast("Nicht gespeichert: " + ((e && e.message) || e))).finally(() => { this._wtSending = false; this._render(); });
  }
  _wtAct(a, b) {
    if (a.startsWith("waxg")) { this._wtGarAct(a, b); return; }
    const id = b.dataset.id || "", T = this._wt().tasks || [];
    if (a === "waxtnew") { this._wtEd = { name: "", area: "", every: 12, unit: "m", lead: 7, last: "", first: "", icon: "tools", note: "", pro: false, off: false, cov: "", ziel: 5000 }; this._wtDelAsk = null; this._render(); }
    else if (a === "waxtedit") { const t = T.find((x) => x.id === id); if (t) { const { hist, st, due, days, created, voll, fahrten, stand, ...rest } = t; this._wtEd = { ziel: 5000, ...rest }; this._wtDelAsk = null; this._render(); } }
    else if (a === "waxtcancel") { this._wtEd = null; this._wtDelAsk = null; this._render(); }
    else if (a === "waxttpl") { const x = this._wtTpl()[+b.dataset.i]; if (x && this._wtEd) { Object.assign(this._wtEd, { name: x[0], every: x[1], unit: x[2], icon: x[3], area: x[4] }); this._render(); } }
    else if (a === "waxticon") { if (this._wtEd) { this._wtEd.icon = b.dataset.k; this._render(); } }
    else if (a === "waxtsave") {
      const E = { ...this._wtEd }; if (!String(E.name || "").trim()) { this._toast("Bitte einen Namen eingeben"); return; }
      E.every = +E.every || 1; E.ziel = +E.ziel || 5000; E.lead = E.lead === "" ? 7 : +E.lead;
      this._wtCall({ type: "fenster_heizung/wt_save", task: E }, (r) => { const t = (r.tasks || []).find((x) => x.id === r.id); this._wtEd = null; this._toast(t && t.due ? `Gespeichert – nächster Termin ${this._wtDay(t.due)}` : "Gespeichert"); });
    }
    else if (a === "waxtdel") {
      if (!this._wtEd || !this._wtEd.id) return;
      if (this._wtDelAsk !== this._wtEd.id) { this._wtDelAsk = this._wtEd.id; this._render(); return; }
      const tid = this._wtEd.id; this._wtCall({ type: "fenster_heizung/wt_act", act: "del", tid }, () => { this._wtEd = null; this._wtDelAsk = null; this._toast("Termin gelöscht"); });
    }
    else if (a === "waxtdone") this._wtCall({ type: "fenster_heizung/wt_act", act: "done", tid: id }, (r) => { const t = (r.tasks || []).find((x) => x.id === id); this._toast(t && t.due ? `Erledigt – nächster Termin ${this._wtDay(t.due)}` : "Erledigt"); });
    else if (a === "waxtundo") this._wtCall({ type: "fenster_heizung/wt_act", act: "undo", tid: id }, () => this._toast("Zurückgenommen"));
  }
