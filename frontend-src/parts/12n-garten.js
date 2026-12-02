  /* ================= Modul 10: Konzept zum Durchklicken (In Entwicklung, Coming soon) ================= */
  _gaTab() {
    let t = this._gaT; if (!t) { try { t = localStorage.getItem("fh_ga_tab"); } catch (_) { /* privater Modus */ } }
    return GA_TABS.some((x) => x[0] === t) ? t : "jt";
  }
  _gaSel(k) { const s = (this._gaP || {})[k], n = GA_PINS[k].pins.length; return Number.isInteger(s) && s >= 0 && s < n ? s : 0; }
  _gaShot(k) {
    const d = GA_PINS[k], sel = this._gaSel(k), cur = d.pins[sel];
    const pins = d.pins.map((p, i) => `<button class="gapin${i === sel ? " on" : ""}" style="left:${p[0]}%;top:${p[1]}%" data-act="gaxpin" data-k="${k}" data-i="${i}" aria-label="${esc(p[2])}" aria-pressed="${i === sel}">${i + 1}</button>`).join("");
    const rows = d.pins.map((p, i) => i === sel ? "" : `<button class="garow" data-act="gaxpin" data-k="${k}" data-i="${i}"><span class="gan">${i + 1}</span>${esc(p[2])}</button>`).join("");
    return `<div class="gamain"><div class="gashot"><img data-keep="1" src="${GA_IMG}${d.img}${this._ver ? "?v=" + encodeURIComponent(this._ver) : ""}" alt="${esc(d.alt)}" loading="lazy" decoding="async">${pins}<span class="gatip">Tippe auf eine Zahl</span></div>
      <div class="galist"><div class="card gacur"><div class="gah"><span class="gan">${sel + 1}</span><b>${esc(cur[2])}</b></div><p>${esc(cur[3])}</p></div>${rows}</div></div>`;
  }
  /* ---- Build 3: echte Zonen (garten.py) ---- */
  async _gaLoad() {
    if (this._gaBusyL) return;
    this._gaBusyL = true;
    try { this._gaD = await this._hass.callWS({ type: "fenster_heizung/garten_get" }); } catch (_) { if (!this._gaD) this._gaD = { zones: [], log: [], off: true }; }
    this._gaBusyL = false;
    clearTimeout(this._gaTm);
    if ((this._gaD.zones || []).some((z) => z.running)) {
      this._gaTm = setTimeout(() => { if (Date.now() - (this._gaSeen || 0) < 9000) this._gaLoad(); }, 5000);
    }
    this._render();
  }
  async _gaCall(type, extra, okMsg) {
    if (!this._admin()) { this._toast("Nur für Admins"); return false; }
    if (this._gaBusy) return false;
    this._gaBusy = true; this._render();
    let ok = false;
    try {
      const r = await this._hass.callWS({ type: `fenster_heizung/${type}`, ...extra });
      this._gaD = r; ok = true; if (this._gaF) this._gaF = null; if (okMsg) this._toast(typeof okMsg === "function" ? okMsg(r.result) : okMsg);
    } catch (e) { const m = (e && e.message) || "Fehlgeschlagen"; if (this._gaF) this._gaF.err = m; this._toast(m); }
    this._gaBusy = false; clearTimeout(this._gaTm);
    if ((this._gaD.zones || []).some((z) => z.running)) this._gaTm = setTimeout(() => this._gaLoad(), 5000);
    this._render();
    return ok;
  }
  _gaFmt(sec) { const m = Math.floor(sec / 60), r = sec % 60; return `${m}:${String(r).padStart(2, "0")} min`; }
  _gaOpts(z) {
    const base = [5, 10, 15, 20, 30, 45, 60, 90, 120].filter((x) => x < z.max_min).concat([z.max_min]);
    const cur = (this._gaMin || {})[z.id] || Math.min(10, z.max_min);
    return base.map((x) => `<option value="${x}"${x === cur ? " selected" : ""}>${x} min</option>`).join("");
  }
  /* Reiter „Jetzt“: Zonen-Karten mit festen Plätzen; ohne eigene Zonen die Beispielwerte */
  _gaNow() {
    this._gaSeen = Date.now();
    const D = this._gaD, zs = D ? D.zones || [] : [], real = zs.length > 0, adm = this._admin();
    const chips = real ? "" : `<div class="gachips">${GA_CHIPS.map(([l, v, c]) => `<span class="gachip" style="--c:${c}"><i></i>${l} <b>${v}</b></span>`).join("")}</div>`;
    let cards;
    if (real) {
      cards = zs.map((z) => {
        const run = z.running, pr = run && z.total_s ? Math.round(((z.total_s - z.left_s) / z.total_s) * 100) : 0;
        const bad = !z.state || z.state === "unavailable" || z.state === "unknown";
        const c = run ? "#4ade80" : bad ? "#f87171" : "#94a3b8", st = run ? (z.test ? "Test läuft" : "läuft") : bad ? "nicht erreichbar" : "bereit";
        const kind = (D.kinds[z.kind] || {}).name || z.kind;
        const act = !adm ? "" : run
          ? `<div class="gazact"><button class="btn2" data-act="gaxstop" data-z="${esc(z.id)}"${this._gaBusy ? " disabled" : ""}>Stopp</button></div>`
          : `<div class="gazact"><select data-f="gaxmin" data-z="${esc(z.id)}" aria-label="Dauer">${this._gaOpts(z)}</select><button class="btn2 pri" data-act="gaxstart" data-z="${esc(z.id)}"${this._gaBusy || bad ? " disabled" : ""}>Wässern</button><button class="btn2" data-act="gaxtest" data-z="${esc(z.id)}"${this._gaBusy || bad ? " disabled" : ""} title="Ventil 10 Sekunden öffnen">Test</button></div>`;
        return `<div class="gazc" style="--c:${c}"><div class="gazh"><i class="gazd"></i><b>${esc(z.name)}</b><span class="gazs">${st}</span></div>
          <div class="gazm">${esc(kind)} · ${run ? "noch " + this._gaFmt(z.left_s) : "max. " + z.max_min + " min"}</div>
          <div class="gazb" role="progressbar" aria-valuenow="${pr}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt"><i style="width:${pr}%"></i></div>${act}</div>`;
      }).join("");
    } else {
      cards = GA_ZONES.map(([n, a, st, tx, c, pr, mo]) => `<div class="gazc" style="--c:${c}"><div class="gazh"><i class="gazd"></i><b>${esc(n)}</b><span class="gazs">${esc(st)}</span></div>
        <div class="gazm">${esc(a)} · ${esc(tx)}</div><div class="gazb" role="progressbar" aria-valuenow="${pr}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt"><i style="width:${pr}%"></i></div>
        <div class="gazf"><span>Bodenfeuchte</span><b>${mo} %</b></div></div>`).join("");
    }
    const pu = D && D.pause_until && D.pause_until > D.now ? D.pause_until : 0;
    const hint = real ? "" : `<div class="gasoon" style="margin-top:12px">${ic("info", 20)}<div>${!D ? "Lade …" : D.off ? "Der Garten ist gerade nicht erreichbar. Gezeigt werden Beispielwerte." : "Das sind Beispielwerte. Lege im Reiter <b>Zonen</b> deine erste Zone an, dann kannst du von Hand wässern."}</div></div>`;
    const log = real && D.log && D.log.length ? `<h3 style="margin:14px 0 6px;font-size:.9rem">Verlauf</h3><div class="galog">${D.log.slice(0, 8).map((e) => `<div><span>${new Date(e.t * 1000).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span><b>${esc(e.name)}</b><span>${e.min ? e.min + " min" : ""}</span><em>${esc(e.why)}</em></div>`).join("")}</div>` : "";
    const btns = real && adm ? `<div class="gabtns"><button class="btn2" data-act="gaxpause" data-h="${pu ? 0 : 24}"${this._gaBusy ? " disabled" : ""}>${pu ? "Pause beenden" : "Pause 24 h"}</button>${pu ? `<span class="mut sm">Pause bis ${new Date(pu * 1000).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })}. Sie gilt für den Zeitplan (kommt später), Handläufe gehen weiter.</span>` : ""}</div>` : "";
    return `<div class="card"><h2>${ic("drop", 18)}Jetzt im Garten${real ? "" : ` <span class="gasmr">Beispielwerte</span>`}</h2>${chips}<div class="gazg">${cards}</div>${btns}${hint}${log}</div>`;
  }
  /* Reiter „Zonen“: anlegen, bearbeiten, löschen */
  _gaZones() {
    const D = this._gaD, zs = D ? D.zones || [] : [], adm = this._admin(), F = this._gaF;
    if (!adm) return `<div class="card"><h2>${ic("drop", 18)}Zonen</h2><div class="mut">Zonen verwalten können nur Admins.</div></div>`;
    const kinds = D && D.kinds ? D.kinds : {};
    const rows = zs.map((z) => `<div class="gazrow"><div><b>${esc(z.name)}</b><span class="mut sm">${esc((kinds[z.kind] || {}).name || z.kind)} · ${esc(z.entity)} · max. ${z.max_min} min${z.area ? " · " + z.area + " m²" : ""}</span></div>
      ${this._gaDel === z.id ? `<div class="gazrb"><span class="mut sm">Wirklich löschen?</span><button class="btn2" data-act="gaxdelok" data-z="${esc(z.id)}">Ja, löschen</button><button class="btn2" data-act="gaxdelno">Nein</button></div>`
        : `<div class="gazrb"><button class="btn2" data-act="gaxedit" data-z="${esc(z.id)}">Bearbeiten</button><button class="btn2" data-act="gaxdel" data-z="${esc(z.id)}">Löschen</button></div>`}</div>`).join("");
    let form = "";
    if (F) {
      const used = new Set(zs.filter((z) => z.id !== F.id).map((z) => z.entity));
      const ents = Object.keys(this._hass.states).filter((e) => /^(switch|valve|input_boolean)\./.test(e) && !used.has(e)).sort();
      const nm = (e) => { const x = this._hass.states[e]; return (x && x.attributes && x.attributes.friendly_name) || e; };
      const ko = Object.keys(kinds).map((k) => `<option value="${k}"${F.kind === k ? " selected" : ""}>${esc(kinds[k].name)}</option>`).join("");
      const eo = `<option value="">Ventil wählen …</option>` + ents.map((e) => `<option value="${esc(e)}"${F.entity === e ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
      form = `<div class="card gazform"><h2>${F.id ? "Zone bearbeiten" : "Neue Zone"}</h2>
        <label>Name<input data-f="gaxname" type="text" maxlength="40" value="${esc(F.name)}" placeholder="z. B. Rasen vorn"></label>
        <label>Art<select data-f="gaxkind">${ko}</select></label>
        <label>Ventil (Schalter)<select data-f="gaxent">${eo}</select></label>
        <label>Max. Laufzeit in Minuten<input data-f="gaxmax" type="number" min="1" max="120" value="${esc(String(F.max_min))}"></label>
        <label>Fläche in m² (optional)<input data-f="gaxarea" type="number" min="0" max="5000" value="${esc(String(F.area))}"></label>
        ${F.err ? `<div class="gazerr">${esc(F.err)}</div>` : ""}
        <div class="gabtns"><button class="btn2 pri" data-act="gaxsave"${this._gaBusy ? " disabled" : ""}>Speichern</button><button class="btn2" data-act="gaxcancel">Abbrechen</button></div></div>`;
    }
    const full = D && zs.length >= D.max_zones;
    return `<div class="card"><h2>${ic("drop", 18)}Zonen</h2>${rows || `<div class="mut">Noch keine Zone. Lege deine erste Zone an: Name, Art und das Ventil, das sie schaltet.</div>`}
      ${F ? "" : `<div class="gabtns"><button class="btn2 pri" data-act="gaxnew"${full ? " disabled" : ""}>+ Zone hinzufügen</button></div>`}
      <div class="mut sm" style="margin-top:10px">Sicherheit: Jeder Lauf endet spätestens nach der Max-Laufzeit, es läuft immer nur eine Zone, und ein Ventil, das ohne Lauf offen ist, wird nach höchstens 30 Sekunden geschlossen. Beim Start von Home Assistant werden alle Ventile geschlossen.</div></div>${form}`;
  }
  _gaChange(t) {
    const f = t.dataset.f;
    if (f === "gaxmin") { this._gaMin = { ...(this._gaMin || {}), [t.dataset.z]: +t.value }; return true; }
    const F = this._gaF; if (!F) return false;
    if (f === "gaxname") { F.name = t.value; return true; }
    if (f === "gaxmax") { F.max_min = t.value; return true; }
    if (f === "gaxarea") { F.area = t.value; return true; }
    if (f === "gaxkind") { const k = (this._gaD.kinds || {})[t.value]; F.kind = t.value; if (k && !F.touchedMax) F.max_min = k.max_min; this._render(); return true; }
    if (f === "gaxent") { F.entity = t.value; return true; }
    return false;
  }
  _gaPage() {
    const t = this._gaTab();
    const tabs = `<div class="sftabs gatabs" role="tablist">${GA_TABS.map(([k, l]) => `<button class="${k === t ? "on" : ""}" role="tab" aria-selected="${k === t}" data-act="gaxtab" data-k="${k}">${l}</button>`).join("")}</div>`;
    let body = "";
    if (!this._gaD && !this._gaBusyL) this._gaLoad();
    if (t === "jt") body = this._gaNow();
    else if (t === "zo") body = this._gaZones();
    else if (t === "an" || t === "bk") body = this._gaShot(t);
    else if (t === "hy") body = `<div class="card"><h2>${ic("tablet", 18)}Auch auf dem Handy</h2><div class="mut sm" style="margin:0 0 10px">Die Karte steht oben, Baukasten und Eigenschaften darunter. Bedient wird per Touch.</div><div class="gaph"><figure><div class="gashot"><img data-keep="1" src="${GA_IMG}ga-handy1.jpg" alt="Gartenplan auf dem Handy" loading="lazy" decoding="async"></div><figcaption>Ansicht</figcaption></figure><figure><div class="gashot"><img data-keep="1" src="${GA_IMG}ga-handy2.jpg" alt="Baukasten auf dem Handy" loading="lazy" decoding="async"></div><figcaption>Baukasten</figcaption></figure></div></div>`;
    else if (t === "te") body = `<div class="gafeat">${GA_TECH.map(([i, n, d]) => `<div class="gafc"><b>${ic(i, 18)}${n}</b><span>${d}</span></div>`).join("")}</div>`;
    else body = `<div class="gast">${GA_STEPS.map(([n, tt, d], i) => `<div class="s"><b><span class="gastg ${i === 0 ? "d" : "s"}">Stufe ${n}</span>${tt}</b><span class="d">${d}</span></div>`).join("")}</div>
      <div class="card"><h2>${ic("puzzle", 18)}Weitere Ideen</h2><div class="gschips">${GA_IDEAS.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div>
      <div class="card"><h2>${ic("info", 18)}Noch offen</h2><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">${GA_OPEN.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    return `${tabs}<div style="display:grid;gap:12px">${body}</div>
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>In Entwicklung (0.3)</b><br><span class="mut">Du kannst Zonen anlegen und von Hand wässern. Zeitplan, Bodenfeuchte, Regen-Check und der Gartenplan zum Platzieren folgen. Die Bilder in Ansicht und Baukasten sind Vorschauen, die Karte darin ist eine nachgezeichnete Skizze im OSM-Stil.</span></div></div>`;
  }
  _gaAct(a, b) {
    if (a === "gaxtab") { this._gaT = b.dataset.k; try { localStorage.setItem("fh_ga_tab", this._gaT); } catch (_) { /* privater Modus */ } this._render(); }
    else if (a === "gaxnew") { this._gaF = { id: "", name: "", kind: "lawn", entity: "", max_min: 30, area: "", err: "" }; this._render(); }
    else if (a === "gaxedit") { const z = ((this._gaD || {}).zones || []).find((x) => x.id === b.dataset.z); if (z) { this._gaF = { id: z.id, name: z.name, kind: z.kind, entity: z.entity, max_min: z.max_min, area: z.area || "", err: "", touchedMax: true }; this._render(); } }
    else if (a === "gaxcancel") { this._gaF = null; this._render(); }
    else if (a === "gaxsave") {
      const F = this._gaF; if (!F) return;
      const zone = { name: F.name, kind: F.kind, entity: F.entity, max_min: parseInt(F.max_min, 10) || 0, area: parseFloat(F.area) || 0 };
      this._gaCall(F.id ? "garten_update" : "garten_add", F.id ? { zid: F.id, zone } : { zone }, "Zone gespeichert");
    }
    else if (a === "gaxdel") { this._gaDel = b.dataset.z; this._render(); }
    else if (a === "gaxdelno") { this._gaDel = null; this._render(); }
    else if (a === "gaxdelok") { const z = b.dataset.z; this._gaDel = null; this._gaCall("garten_remove", { zid: z }, "Zone gelöscht"); }
    else if (a === "gaxstart") { const z = b.dataset.z, zz = (this._gaD.zones || []).find((x) => x.id === z), m = (this._gaMin || {})[z] || Math.min(10, zz ? zz.max_min : 10); this._gaCall("garten_start", { zid: z, minutes: m }, (r) => `Läuft: ${r.minutes} Minuten`); }
    else if (a === "gaxstop") { this._gaCall("garten_stop", { zid: b.dataset.z }, "Gestoppt"); }
    else if (a === "gaxtest") { this._gaCall("garten_test", { zid: b.dataset.z }, (r) => `Test läuft 10 Sekunden, Ventil meldete nach ${r.reaction_s} s`); }
    else if (a === "gaxpause") { this._gaCall("garten_pause", { hours: +b.dataset.h }, +b.dataset.h ? "Pause für 24 Stunden" : "Pause beendet"); }
    else if (a === "gaxpin") { this._gaP = { ...(this._gaP || {}), [b.dataset.k]: +b.dataset.i }; this._render(); }
  }
