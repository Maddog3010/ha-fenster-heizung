  /* Modul 11 (Beta): Reiter Übersicht, Grundriss (Baukasten), Wartung und Einstellungen. Daten und Meldungen kommen aus sicherheit.py. */
  _sfTab() { let t = this._sfT; if (!t) { try { t = swLS.getItem("fh_sf_tab"); } catch (_) { /* privater Modus */ } } return ["ov", "me", "pl", "wa", "se"].includes(t) ? t : "ov"; }
  _sfMon(s) { return /^\d{4}-\d{2}$/.test(s || "") ? s.slice(5) + "/" + s.slice(0, 4) : ""; }
  _sfDur(d) { d = Math.max(0, Math.round(d)); return d < 14 ? `${d} ${d === 1 ? "Tag" : "Tagen"}` : d < 70 ? `${Math.round(d / 7)} Wochen` : d < 700 ? `${Math.round(d / 30)} Monate` : `${num(d / 365, 1)} Jahre`; }
  _sfDate(iso) { const t = iso ? new Date(iso) : null; return t && isFinite(t) ? t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "nie"; }
  _sfDetMap() { const m = {}; this._sfList().forEach((d) => { m[d.id] = d; }); return m; }
  /* Etagen kommen aus „Räume“ (next2 N9); den gezeichneten Plan gibt es nicht mehr */
  _sfPl() { const D = this._raStand ? this._raStand() : null; return { floors: ((D && D.etagen) || []).map((e) => ({ id: e.id, n: e.name })) }; }
  _sfDepRows(nurWahl) {
    const H = this._hass, C = this._sfx().cfg;
    const rb = nurWahl ? [] : (this._sfx().rb || []).filter((x) => !C.depart.ents.includes(x.id)).map((x) => ({ id: x.id, name: x.name, open: true, txt: x.txt, ico: "blinds" }));
    return [...C.depart.ents.map((e) => {
      const s = H.states[e], st = s ? s.state : "unavailable", dom = e.split(".")[0], dc = s ? (s.attributes || {}).device_class : "", open = ["on", "open", "opening", "unlocked"].includes(st);
      const txt = dom === "lock" ? (open ? "entriegelt" : "verriegelt") : dom === "switch" || dom === "light" || dom === "input_boolean" ? (open ? "an" : "aus") : st === "unavailable" || st === "unknown" ? "unbekannt" : open ? "offen" : "zu";
      return { id: e, name: this._wzName(e), open, txt, ico: dom === "lock" ? "lock" : dom === "light" ? "lamp" : dom === "switch" || dom === "input_boolean" ? "energy" : dc === "door" || dc === "garage_door" ? "door" : "windowOpen" };
    }), ...rb];
  }
  _sfStat() {
    const S = this._sfx(), C = S.cfg, l = this._sfList(), al = l.filter((x) => x.alarm), pa = l.filter((x) => x.paused && !x.alarm), act = l.filter((x) => !x.paused), low = act.filter((x) => x.bat != null && x.bat < C.bat.pct), off = act.filter((x) => x.off);
    const due = C.test.on ? act.filter((x) => x.test_due && !x.off) : [], life = act.filter((x) => x.life_days != null && x.life_days <= C.lead), op = this._sfDepRows().filter((x) => x.open), ask = act.filter((x) => x.ask);
    /* Ausgeschaltete Melder (pa) zählen nicht bei Batterie, Erreichbarkeit, Prüfung und Lebensdauer; ein Alarm zählt immer */
    return { S, C, l, al, pa, act, ask, low, off, due, life, op, bad: al.length ? "alarm" : low.length || off.length || due.length || life.length || ask.length ? "warn" : "ok" };
  }
  _sfLogo(bad) {
    if (bad === "ok") return this._modLogo("sf");
    return `<div class="mlogo" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M32 5 9 14v17c0 14 9 22 23 28 14-6 23-14 23-28V14z" class="f"/><path d="M32 22v17"/><path d="M32 46v.5"/></svg></div>`;
  }
  _sfPageOld() {
    this._sfxLoad();
    const T = this._sfStat(), { C, l, al, low, off, due, life, op } = T, tab = this._sfTab();
    const msg = !l.length ? ["Noch keine Melder", "Melder aus Home Assistant erscheinen hier automatisch. Du kannst sie auch unter Einstellungen von Hand hinzufügen."]
      : al.length ? [`${al.length} ${al.length === 1 ? "Alarm" : "Alarme"} aktiv`, al.map((x) => x.name + (x.room || x.area ? " (" + (x.room || x.area) + ")" : "")).join(", ")]
        : T.bad === "warn" ? ["Alles ruhig, aber es gibt Hinweise", [low.length ? `${low.length} Batterie${low.length === 1 ? "" : "n"} schwach` : "", off.length ? `${off.length} nicht erreichbar` : "", due.length ? "Prüfung fällig" : "", life.length ? `${life.length} Melder zu tauschen` : ""].filter(Boolean).join(" · ")]
          : ["Alles in Ordnung", `${l.length} ${l.length === 1 ? "Melder meldet" : "Melder melden"} keinen Alarm, alle erreichbar und mit guter Batterie`];
    const chip = (ico, t, w) => `<span class="chip${w ? " st warn" : ""}">${ic(ico, 16)}${t}</span>`;
    const hero = `<div class="card hero mh a-sf sfh ${T.bad}">${this._sfLogo(T.bad)}<div class="lbl">${ic("shield", 16)}Sicherheit im Haus</div><div class="big">${esc(msg[0])}</div><div class="sub">${esc(msg[1])}</div>
      <div class="chips">${chip("shield", `${l.length} Melder`)}${low.length ? chip("alert", `${low.length} Batterie schwach`, 1) : ""}${off.length ? chip("alert", `${off.length} nicht erreichbar`, 1) : ""}${due.length ? chip("clock", "Prüfung fällig", 1) : ""}${life.length ? chip("alert", `${life.length} zu tauschen`, 1) : ""}${op.length ? chip("lock", `${op.length} offen beim Gehen`, 1) : ""}${!C.notify.to.length ? chip("bell", "Keine Meldung eingerichtet") : ""}</div></div>`;
    const tabs = [["ov", "Übersicht"], ["pl", "Räume"], ["wa", "Wartung"], ["se", "Einstellungen"]];
    const bar = `<div class="sftabs" role="tablist">${tabs.map(([k, t]) => `<button class="${k === tab ? "on" : ""}" data-act="sfxtab" data-k="${k}" role="tab" aria-selected="${k === tab}">${t}</button>`).join("")}</div>`;
    const body = tab === "pl" ? this._sfPlan(T) : tab === "wa" ? this._sfWart(T) : tab === "se" ? this._sfSet(T) : this._sfOv(T);
    return `${this._betaBox("Das Modul liest vorhandene Melder und meldet Alarme aufs Handy. Es ersetzt keine zertifizierten Rauchmelder oder Alarmanlage.")}${hero}${bar}${body}`;
  }
  /* ---- Übersicht: Ampel, Abfahrt-Prüfung, Ereignisse, Melder */
  _sfCardOld(x) {
    const C = this._sfx().cfg, KN = this._sfxKind(), adm = this._admin(), st = x.alarm ? ["alarm", "ALARM"] : x.off ? ["off", "Nicht erreichbar"] : ["ok", "In Ordnung"], bt = x.bat != null ? Math.max(0, Math.min(100, x.bat)) : null, bc = bt == null ? "" : bt < C.bat.pct ? "#f87171" : bt < 40 ? "#f59e0b" : "#34d399", where = [x.floor ? (this._sfPl().floors.find((f) => f.id === x.floor) || {}).n : "", x.room || x.area].filter(Boolean).join(" · ");
    return `<div class="sfd ${st[0]}"><div class="sfdh"><span class="sfdi">${ic(KN[x.k][1], 20)}</span><div class="sfdt"><b>${esc(x.name)}</b><small>${esc(x.kind)}${where ? " · " + esc(where) : ""}</small></div><span class="sfs ${st[0]}">${st[1]}</span></div>
      <div class="sfb">${bt != null ? `<div class="sfbar"><i style="width:${bt}%;background:${bc}"></i></div><span>${ic("energy", 13)} Batterie ${num(bt, 0)} %${bt < C.bat.pct ? " · schwach" : ""}</span>` : `<span class="mut">Batterie unbekannt</span>`}${x.alarm && x.since ? `<span class="sfsince">seit ${esc(this._sfAgo(x.since))}</span>` : ""}${adm && x.test ? `<button class="lnk" data-act="sfxpress" data-k="${esc(x.id)}">${ic("bell", 14)}Testen</button>` : ""}</div></div>`;
  }
  _sfOvParts(T) {
    const { S, C, l, al, low, off, due, life } = T, rows = this._sfDepRows(), H = this._hass;
    const dot = (c) => `<span class="sfdot ${c}"></span>`, ap = (c, a, b) => `<div class="sfap">${dot(c)}<span>${a}</span><b>${b}</b></div>`;
    const ampel = `<div class="card sfc"><h2>${ic("shield", 18)}Ampel</h2>
      ${ap(al.length ? "r" : "g", "Alarme", al.length ? `${al.length} aktiv` : "keine")}${ap(low.length ? "a" : "g", "Batterien", low.length ? `${low.length} schwach` : "in Ordnung")}${ap(off.length ? "a" : "g", "Erreichbarkeit", l.length ? `${l.length - off.length} von ${l.length}` : "–")}
      ${ap(due.length ? "a" : "g", "Prüfung", !C.test.on ? "aus" : due.length ? "fällig" : S.test && S.test.last ? "zuletzt " + this._sfAgo(S.test.last) : "läuft")}${ap(life.length ? "a" : "g", "Lebensdauer", life.length ? `${life.length} zu tauschen` : "in Ordnung")}</div>`;
    const pp = this._pres(), op = (this._ortPersons ? this._ortPersons() : []).filter((x) => x.count), pers = op, home = pp.mode === "away" || pp.mode === "vacation" ? 0 : op.filter((x) => x.home).length, fr = C.depart.frost, ft = fr.on && fr.ent && H.states[fr.ent] ? parseFloat(fr.ent.startsWith("weather.") ? H.states[fr.ent].attributes.temperature : H.states[fr.ent].state) : NaN;
    const water = l.filter((x) => x.k === "water" && x.alarm), open = rows.filter((x) => x.open);
    const dep = `<div class="card sfc"><h2>${ic("lock", 18)}Abfahrt-Prüfung${rows.length ? `<small class="${open.length ? "sfwarn" : "mut"}">${open.length ? `${open.length} offen` : "alles zu"}</small>` : ""}</h2>
      ${rows.length ? rows.map((x) => `<div class="sfap">${ic(x.ico, 16)}<span>${esc(x.name)}</span><span class="sft ${x.open ? "a" : "g"}">${x.txt.toUpperCase()}</span></div>`).join("") : `<div class="mut sm">Hier zeigt das Modul, was offen ist, bevor du gehst: Fenster, Türen, Herd, Garage. ${this._admin() ? `Wähle es unter <button class="lnk" data-act="sfxtab" data-k="se">Einstellungen</button> aus.` : ""}</div>`}
      ${pers.length ? `<div class="sfap">${ic("users", 16)}<span>Anwesenheit</span><b>${home ? `${home} von ${pers.length} zu Hause` : "alle unterwegs"}</b></div>` : ""}
      ${isFinite(ft) && ft < fr.below ? `<div class="sfhint warn">${ic("alert", 16)}<span>Frostgefahr: draußen ${num(ft, 0)} °C. Fenster schließen, Leitungen und Außenhahn prüfen.</span></div>` : ""}
      ${water.length ? `<div class="sfhint warn">${ic("drop", 16)}<span>Wasser gemeldet: ${esc(water.map((x) => x.name).join(", "))}</span></div>` : ""}
      ${rows.length && !home && open.length ? `<div class="sfhint warn">${ic("alert", 16)}<span>Niemand ist zu Hause, aber ${open.length} ${open.length === 1 ? "Ding ist" : "Dinge sind"} offen.</span></div>` : ""}</div>`;
    const lg = (S.log || []).slice(0, 12), col = { alarm: "#ef4444", warn: "#f59e0b", ok: "#34d399", off: "#94a3b8" };
    const log = `<div class="card sfc"><h2>${ic("clock", 18)}Ereignisse</h2>${lg.length ? `<div class="sftl">${lg.map((x) => `<div style="--c:${col[x.c] || "#64748b"}"><b>${esc(x.x)}</b><small>${esc(new Date(x.t).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</small></div>`).join("")}</div>` : `<div class="mut sm">Noch keine Ereignisse. Alarme, schwache Batterien, Prüfungen und die Abfahrt-Prüfung erscheinen hier.</div>`}</div>`;
    const empty = !l.length ? `<div class="card sfc"><h2>${ic("puzzle", 18)}Melder verbinden</h2><div class="mut sm" style="margin:0 0 10px">Das Modul liest Melder mit der Geräteklasse Rauch, CO, Gas, Wasser, Hitze oder Sicherheit. Für X-Sense, Zigbee, Z-Wave und Homematic gibt es unter Einstellungen → Integrationen eine Anleitung.</div>${this._admin() ? `<button class="btn2 pri" data-act="sfxgoig" style="flex:none;padding:10px 18px">${ic("puzzle", 16)} Integrationen öffnen</button>` : ""}</div>` : "";
    const list = l.length ? `<div class="card sfc"><h2>${ic("bell", 18)}Melder<small class="mut">${l.length}</small></h2><div class="sfg">${l.map((x) => this._sfCard(x)).join("")}</div></div>` : "";
    return { empty, ampel, log, dep, list };
  }
  _sfOvOld(T) { const p = this._sfOvParts(T); return `${p.empty}<div class="enc"><div class="enco">${p.ampel}${p.log}</div><div class="enco">${p.dep}</div></div>${p.list}`; }
  _sfDetFacts(x) {
    const C = this._sfx().cfg, rows = [["Eingebaut", x.inst ? this._sfMon(x.inst) : "nicht eingetragen"], ["Tausch fällig", x.life && x.inst ? this._sfMon((+x.inst.slice(0, 4) + x.life) + x.inst.slice(4)) : "nicht eingetragen"], ["Zuletzt geprüft", this._sfDate(x.tested || (this._sfx().test || {}).last)], ["Batterie-Typ", x.btype || "nicht eingetragen"]];
    if (x.bat_days != null) rows.splice(1, 0, ["Batterie reicht noch", "etwa " + this._sfDur(x.bat_days)]);
    return `<div class="sffacts">${rows.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join("")}</div>${this._admin() ? `<div class="sfbtn" style="margin-top:10px">${x.test ? `<button class="btn2" data-act="sfxpress" data-k="${esc(x.id)}">Test auslösen</button>` : ""}<button class="btn2" data-act="sfxtested" data-k="${esc(x.id)}">Als geprüft</button></div>` : ""}`;
  }
  /* ---- Wartung */
  _sfWartParts(T) {
    const { S, C, l, life, due } = T, adm = this._admin(), now = Date.now(), bad = (x) => x.life_days != null && x.life_days < 0;
    const row = (x) => {
      const m = x.inst && x.life ? (() => { const s = new Date(x.inst + "-01").getTime(), e = new Date((+x.inst.slice(0, 4) + x.life) + x.inst.slice(4) + "-01").getTime(); return Math.max(0, Math.min(100, ((now - s) / (e - s)) * 100)); })() : null;
      const st = bad(x) ? ["r", "Tausch überfällig"] : x.life_days != null && x.life_days <= C.lead ? ["a", `Tausch in ${this._sfDur(x.life_days)}`] : x.test_due ? ["a", "Prüfung fällig"] : ["g", "In Ordnung"];
      const c = st[0] === "r" ? "#ef4444" : st[0] === "a" ? "#f59e0b" : "#34d399";
      return `<div class="sfwr"><div class="sfwm"><b>${esc(x.name)}</b>
        <small>${x.inst ? `Einbau ${this._sfMon(x.inst)}${x.life ? ` · Tausch ${this._sfMon((+x.inst.slice(0, 4) + x.life) + x.inst.slice(4))}` : ""}` : (adm ? `<button class="lnk" data-act="sfxeditdet" data-k="${esc(x.id)}">Einbaudatum eintragen</button>` : "Kein Einbaudatum")}</small>
        <small>${x.bat != null ? `Batterie ${num(x.bat, 0)} %${x.bat_days != null ? ` · reicht noch etwa ${this._sfDur(x.bat_days)}` : ""}` : "Batterie unbekannt"} · zuletzt geprüft ${esc(this._sfDate(x.tested || (S.test || {}).last))}</small>
        ${m != null ? `<div class="sfbar" style="margin-top:6px;max-width:300px"><i style="width:${m}%;background:${c}"></i></div>` : ""}</div>
        <div class="sfwr2"><span class="sft ${st[0]}">${st[1].toUpperCase()}</span>${adm ? `<button class="lnk" data-act="sfxtested" data-k="${esc(x.id)}">${ic("check", 14)}Geprüft</button>` : ""}</div></div>`;
    };
    const shop = {};
    l.forEach((x) => { if (x.bat != null && (x.bat < C.bat.pct + 10 || (x.bat_days != null && x.bat_days < 90))) { const k = x.btype || "Batterie (Typ fehlt)"; (shop[k] = shop[k] || []).push(x.name); } });
    const newd = l.filter((x) => bad(x)).map((x) => x.name);
    const list = `<div class="card sfc"><h2>${ic("clock", 18)}Lebensdauer und Batterie</h2>${l.length ? `<div class="sfwg">${l.map(row).join("")}</div>` : `<div class="mut sm">Noch keine Melder.</div>`}</div>`;
    const sl = `<div class="card sfc"><h2>${ic("energy", 18)}Einkaufsliste</h2>${Object.keys(shop).length || newd.length ? `${Object.keys(shop).map((k) => `<div class="sfap"><span>${shop[k].length} × ${esc(k)}<small class="mut" style="display:block">${esc(shop[k].join(", "))}</small></span><b>bald</b></div>`).join("")}${newd.length ? `<div class="sfap"><span>${newd.length} × neuer Melder<small class="mut" style="display:block">${esc(newd.join(", "))}</small></span><b>fällig</b></div>` : ""}<div class="sfbtn" style="margin-top:8px"><button class="btn2" data-act="sfxcopy">${ic("copy", 15)} Liste kopieren</button></div>` : `<div class="mut sm">Im Moment ist nichts zu besorgen. Batterien unter ${C.bat.pct + 10} % und Melder am Ende der Lebensdauer erscheinen hier.</div>`}</div>`;
    const yr = new Date().getFullYear(), pr = `<div class="card sfc"><h2>${ic("list", 18)}Jahresprotokoll ${yr}</h2><div class="mut sm" style="margin:0 0 10px">Eine Seite zum Abheften oder für Vermieter und Versicherung: alle Melder mit Einbau, Tausch, letzter Prüfung und Batterie. ${C.proto.name || C.proto.addr ? "" : `Name und Adresse für den Kopf trägst du in den Einstellungen ein.`}</div>
      <div class="sfbtn"><button class="btn2 pri" data-act="sfxprint">${ic("download", 15)} PDF erstellen</button><button class="btn2" data-act="sfxhtml">Als Datei laden</button></div></div>`;
    return { list, sl, pr };
  }
  _sfWartOld(T) { const p = this._sfWartParts(T); return `<div class="enc"><div class="enco">${p.list}</div><div class="enco">${p.sl}${p.pr}</div></div>`; }
  _sfxProto() {
    const T = this._sfStat(), { C, l, S } = T, yr = new Date().getFullYear(), P = C.proto, fl = (id) => (this._sfPl().floors.find((f) => f.id === id) || {}).n || "";
    const rows = l.map((x) => { const end = x.inst && x.life ? this._sfMon((+x.inst.slice(0, 4) + x.life) + x.inst.slice(4)) : "–", res = x.life_days != null && x.life_days < 0 ? "Tausch fällig" : x.bat != null && x.bat < C.bat.pct ? "Batterie schwach" : x.off ? "nicht erreichbar" : "in Ordnung"; return `<tr><td>${esc(x.name)}</td><td>${esc([fl(x.floor), x.room || x.area].filter(Boolean).join(" · ") || "–")}</td><td>${esc(x.kind)}</td><td>${esc(this._sfMon(x.inst) || "–")}</td><td>${esc(end)}</td><td>${esc(this._sfDate(x.tested || (S.test || {}).last))}</td><td>${x.bat != null ? num(x.bat, 0) + " %" : "–"}</td><td>${res}</td></tr>`; }).join("");
    const ev = (S.log || []).filter((x) => new Date(x.t).getFullYear() === yr).slice(0, 20).map((x) => `<li>${esc(new Date(x.t).toLocaleDateString("de-DE"))}: ${esc(x.x)}</li>`).join("");
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Prüfprotokoll Melder ${yr}</title><style>body{font:14px/1.45 system-ui,sans-serif;margin:32px;color:#111}h1{font-size:22px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:16px 0}th,td{border:1px solid #bbb;padding:6px 8px;text-align:left;font-size:12.5px}th{background:#eee}.k{display:flex;gap:32px;margin:8px 0 14px;color:#333}.s{margin-top:40px;display:flex;gap:60px}.s div{border-top:1px solid #333;padding-top:4px;min-width:200px;font-size:12px}small{color:#555}</style></head><body><h1>Prüfprotokoll Rauch- und Sicherheitsmelder ${yr}</h1><small>Erstellt am ${new Date().toLocaleDateString("de-DE")} mit Strom &amp; Wärme</small>
      <div class="k"><span><b>Name:</b> ${esc(P.name) || "&nbsp;______________"}</span><span><b>Adresse:</b> ${esc(P.addr) || "&nbsp;______________"}</span><span><b>Geprüft von:</b> ${esc(P.who) || "&nbsp;______________"}</span></div>
      <table><thead><tr><th>Melder</th><th>Ort</th><th>Art</th><th>Eingebaut</th><th>Tausch bis</th><th>Zuletzt geprüft</th><th>Batterie</th><th>Ergebnis</th></tr></thead><tbody>${rows || `<tr><td colspan="8">Keine Melder</td></tr>`}</tbody></table>
      ${ev ? `<b>Ereignisse ${yr}</b><ul>${ev}</ul>` : ""}<div class="s"><div>Datum</div><div>Unterschrift</div></div></body></html>`;
  }
  /* Ausgabe als Datei: auf Handy und Tablet über das Teilen-Menü (in der App geht weder Drucken noch ein Download), am Rechner als Download */
  _sfDeliver(data, name, mime, title) {
    try {
      const blob = new Blob([data], { type: mime }), file = typeof File !== "undefined" ? new File([blob], name, { type: mime }) : null, touch = window.matchMedia && window.matchMedia("(pointer:coarse)").matches;
      if (file && touch && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title }).catch(() => {}); return; }
      const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); this._toast(`Gespeichert: ${name}`);
    } catch (_) { this._toast("Das hat nicht geklappt"); }
  }
  _sfxPrint() { this._sfxPdf("proto"); }
  _sfxHtml() { this._sfDeliver(this._sfxProto(), `Pruefprotokoll-Melder-${new Date().getFullYear()}.html`, "text/html", "Prüfprotokoll Melder"); }
  /* ---- Einstellungen: Melder und Batterie, Abfahrt-Prüfung, Allgemein */
  _sfSetOld(T, ex = {}) {
    const { C, l } = T, H = this._hass, adm = this._admin(), KN = this._sfxKind(), NM = this._sfxNames();
    if (!adm) return `<div class="card sfc"><div class="mut sm">Die Einstellungen kann nur ein Administrator ändern.</div></div>`;
    const sw = (act, k, on, label) => `<button class="sw ${on ? "on" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${!!on}" aria-label="${label}"></button>`;
    const sel = l.find((x) => x.id === this._sfSelDet) || null, ids = new Set(l.map((x) => x.id));
    const cand = Object.keys(H.states).filter((e) => e.startsWith("binary_sensor.") && !ids.has(e));
    const rowsL = l.map((x) => `<button class="sfmr${sel && sel.id === x.id ? " on" : ""}" data-act="sfxeditdet" data-k="${esc(x.id)}"><span class="sfdi">${ic(KN[x.k][1], 18)}</span><span class="sfmt"><b>${esc(x.name)}</b><small>${esc([(this._sfPl().floors.find((f) => f.id === x.floor) || {}).n, x.room || x.area].filter(Boolean).join(" · ") || "ohne Raum")}${x.bat != null ? " · Batterie " + num(x.bat, 0) + " %" : ""}${x.manual ? " · von Hand" : ""}</small></span>${ic("pencil", 15)}</button>`).join("");
    const det = `<div class="card sfc" data-sec="melder"><h2>${ic("shield", 18)}Melder<small class="mut">${l.length}</small></h2><div class="mut sm" style="margin:-4px 0 8px">Gefunden werden Melder mit der Geräteklasse Rauch, CO, Gas, Wasser, Hitze oder Sicherheit. Alles andere fügst du von Hand hinzu.</div>${rowsL || `<div class="mut sm">Noch keine Melder gefunden.</div>`}
      <div class="sffld" style="margin-top:10px"><label>Melder von Hand hinzufügen</label>${this._sfSel(cand, "", "sfxmadd", "", "+ Binärsensor wählen", /rauch|smoke|wasser|water|leck|gas|co|hitze|heat/i)}</div></div>`;
    let ed = `<div class="card sfc"><div class="mut sm">Wähle links einen Melder, um Raum, Batterie, Einbaudatum und Prüfung festzulegen.</div></div>`;
    if (sel) {
      const m = (C.meta || {})[sel.id] || {}, fld = (lab, inner) => `<div class="sffld"><label>${lab}</label>${inner}</div>`, o = (arr, cur) => arr.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${t}</option>`).join(""), mf = (k, extra = "") => `data-f="sfxmf" data-k="${k}" data-e="${esc(sel.id)}" ${extra}`;
      const bat = Object.keys(H.states).filter((e) => e.startsWith("sensor.") && ((H.states[e].attributes || {}).device_class === "battery" || /batter|akku/i.test(e))), btn = Object.keys(H.states).filter((e) => e.startsWith("button."));
      const bty = ["CR123A", "CR2", "CR2032", "AA", "AAA", "9 V Block", "Lithium 10 Jahre", "Akku", "Netzbetrieb"], curT = m.btype || "";
      ed = `<div class="card sfc"><h2>${ic(KN[sel.k][1], 18)}${esc(sel.name)}</h2>
        ${fld("Name", `<input class="osel" ${mf("name")} value="${esc(m.name || "")}" maxlength="40" placeholder="${esc(this._wzName(sel.id))}">`)}
        ${fld("Art", `<select class="osel" ${mf("kind")}>${o(Object.keys(NM).map((k) => [k, KN[k][0]]), sel.k)}</select>`)}
        ${fld("Etage", `<select class="osel" ${mf("floor")}><option value="">– keine –</option>${o(this._sfPl().floors.map((f) => [f.id, esc(f.n)]), m.floor || "")}</select>`)}
        ${fld(`Raum${sel.area ? ` (aus Home Assistant: ${esc(sel.area)})` : ""}`, `<input class="osel" ${mf("room")} value="${esc(m.room || "")}" maxlength="40" placeholder="${esc(sel.area || "zum Beispiel Schlafzimmer")}">`)}
        <div class="sfgrp">BATTERIE</div>
        ${fld(`Batterie-Sensor${sel.bat != null ? ` (aktuell ${num(sel.bat, 0)} %)` : " (nicht gefunden)"}`, this._sfSel(bat, m.bat || "", "sfxmbat", `data-e="${esc(sel.id)}"`, "automatisch suchen", /batter|akku/i))}
        ${fld("Batterie-Typ (für die Einkaufsliste)", `<select class="osel" ${mf("btype")}><option value="">– unbekannt –</option>${o(bty.map((b) => [b, b]), curT)}</select>`)}
        <div class="mut sm">Warnen ab ${C.bat.pct} % stellst du unter „Weitere Einstellungen“ ein.</div>
        <div class="sfgrp">LEBENSDAUER UND PRÜFUNG</div>
        ${fld("Eingebaut am", `<input class="osel" type="month" ${mf("inst")} value="${esc(m.inst || "")}">`)}
        ${fld("Austausch nach", `<select class="osel" ${mf("life")}>${o([[0, "nicht überwachen"], [5, "5 Jahren"], [7, "7 Jahren"], [10, "10 Jahren (Rauchmelder)"], [15, "15 Jahren"]], m.life || 0)}</select>`)}
        ${fld("Prüfen alle", `<select class="osel" ${mf("int")}>${o([[0, `wie allgemein (${C.test.months} ${C.test.months === 1 ? "Monat" : "Monate"})`], [1, "1 Monat"], [3, "3 Monate"], [6, "6 Monate"], [12, "12 Monate"]], m.int || 0)}</select>`)}
        ${fld(`Test-Knopf des Melders${sel.test ? "" : " (keiner gefunden)"}`, this._sfSel(btn, m.press || "", "sfxmpress", `data-e="${esc(sel.id)}"`, "automatisch suchen", /test/i))}
        <div class="sfbtn" style="margin-top:12px"><button class="btn2 sfdel" data-act="sfxrmdet" data-k="${esc(sel.id)}">${sel.manual ? "Entfernen" : "Ausblenden"}</button><button class="btn2 pri" data-act="sfxeditdet" data-k="">Fertig</button></div></div>`;
    }
    const rows = this._sfDepRows(true), dc = Object.keys(H.states).filter((e) => { const d = e.split(".")[0], dcl = (H.states[e].attributes || {}).device_class; return d === "cover" || d === "lock" || d === "switch" || d === "light" || d === "input_boolean" || (d === "binary_sensor" && ["window", "door", "garage_door", "opening"].includes(dcl)); }).filter((e) => !C.depart.ents.includes(e));
    let m1 = []; try { m1 = [...new Set(this._collect0().flatMap((r) => r.windows || []))].filter((e) => !C.depart.ents.includes(e)); } catch (_) { /* Modul 1 nicht bereit */ }
    const fr = C.depart.frost, wx = Object.keys(H.states).filter((e) => e.startsWith("weather.") || (e.startsWith("sensor.") && (H.states[e].attributes || {}).device_class === "temperature"));
    const dep = `<div class="card sfc" data-sec="abfahrt"><h2>${ic("lock", 18)}Abfahrt-Prüfung</h2><div class="mut sm" style="margin:-4px 0 6px">Du bekommst eine Meldung, wenn alle Personen weg sind und hier noch etwas offen ist. Kameras und Schlösser werden nur angezeigt, nie gesteuert.</div>
      <div class="vrow"><span>Beim Verlassen melden<small class="mut" style="display:block">Wenn die letzte Person geht</small></span>${sw("sfxdep", "", C.depart.on, "Abfahrt-Prüfung")}</div>${(this._mdState().on || {}).rb ? `<div class="vrow"><span>Rollläden und Markise<small class="mut" style="display:block">Meldet auch, was oben oder draußen ist</small></span>${sw("sfxdrb", "", !!C.depart.rb, "Rollläden und Markise melden")}</div>` : ""}
      ${rows.map((x, i) => `<div class="sfap">${ic(x.ico, 16)}<span>${esc(x.name)}</span><button class="ibtn" data-act="sfxdrm" data-i="${i}" aria-label="Entfernen">${ic("close", 16)}</button></div>`).join("")}
      <div class="sffld">${this._sfSel(dc, "", "sfxdadd", "", "+ Fenster, Tür, Herd oder Garage", /fenster|window|tür|door|herd|haust|garage|bügel/i)}</div>
      ${m1.length ? `<button class="btn2" data-act="sfxdm1" style="flex:none;width:100%;margin-top:8px">${m1.length} Fenster aus Modul 1 übernehmen</button>` : ""}
      <div class="vrow"><span>Frost-Hinweis<small class="mut" style="display:block">Warnen, wenn es draußen kalt wird</small></span>${sw("sfxfrost", "", fr.on, "Frost-Hinweis")}</div>
      ${fr.on ? `${this._n2HwZeile("thermo", "Außentemperatur", this._n2HwTemp(this._n2HwAussen()), "wx", "Wetter-Entität oder Außenfühler")}<div class="vrow"><span>Hinweis unter</span><div class="step" style="flex:none"><button data-act="sfxfb" data-s="-1" aria-label="weniger">${ic("minus", 16)}</button><b>${fr.below} °C</b><button data-act="sfxfb" data-s="1" aria-label="mehr">${ic("plus", 16)}</button></div></div>` : ""}</div>`;
    const q = C.quiet, gen = `<div class="card sfc" data-sec="allg"><h2>${ic("bell", 18)}Allgemein</h2>
      <div class="vrow"><span>Ruhezeit<small class="mut" style="display:block">Nur Alarme kommen durch, Hinweise warten</small></span>${sw("sfxq", "", q.on, "Ruhezeit")}</div>
      ${q.on ? `<div class="sfbtn"><div class="sffld" style="flex:1"><label>Von</label><span class="tin">${this._tIn(q.from, false, `Uhrzeit`)}<input type="hidden" data-f="sfxqt" data-k="from" value="${q.from}"></span></div><div class="sffld" style="flex:1"><label>Bis</label><span class="tin">${this._tIn(q.to, false, `Uhrzeit`)}<input type="hidden" data-f="sfxqt" data-k="to" value="${q.to}"></span></div></div>` : ""}
      <div class="sffld"><label>Erinnerung vor Ablauf der Lebensdauer</label><div class="gschips">${[[0, "Aus"], [7, "7 Tage"], [14, "14 Tage"], [30, "30 Tage"], [60, "60 Tage"]].map(([k, t]) => `<button class="gsch ${C.lead === k ? "sel" : ""}" data-act="sfxlead" data-k="${k}" aria-pressed="${C.lead === k}">${t}</button>`).join("")}</div></div>
      <div class="sfgrp">KOPF DES JAHRESPROTOKOLLS</div>
      ${[["name", "Name", "zum Beispiel Familie Müller"], ["addr", "Adresse", "Straße, Ort"], ["who", "Geprüft von", "Name"]].map(([k, t, p]) => `<div class="sffld"><label>${t}</label><input class="osel" data-f="sfxpr" data-k="${k}" value="${esc(C.proto[k])}" maxlength="60" placeholder="${p}"></div>`).join("")}
      <button class="btn2" data-act="sfxopen" style="flex:none;width:100%;margin-top:10px">${ic("pencil", 15)} Weitere Einstellungen (Alarm-Aktionen, Batterie, Meldungen)</button></div>`;
    return `<div class="enc"><div class="enco">${det}${dep}</div><div class="enco">${ed}${ex.mid || ""}${gen}${ex.post || ""}</div></div>`;
  }
  /* ---- Aktionen und Eingaben der neuen Oberfläche */
  _sfxNewOld(a, b) {
    const k = b.dataset.k, s = Number(b.dataset.s);
    if (a === "sfxtab" && k === "se" && this._n2SfAn && this._n2SfAn()) { this._sfxLoad(true); this._modal = { type: "sfset" }; this._renderModal(); return true; }
    if (a === "sfxtab") { this._sfT = k; try { swLS.setItem("fh_sf_tab", k); } catch (_) { /* privater Modus */ } this._render(); return true; }
    if (a === "sfxprint") { this._sfxPrint(); return true; }
    if (a === "sfxhtml") { this._sfxHtml(); return true; }
    if (a === "sfxcopy") { const T = this._sfStat(), C = T.C, sh = {}; T.l.forEach((x) => { if (x.bat != null && (x.bat < C.bat.pct + 10 || (x.bat_days != null && x.bat_days < 90))) { const q = x.btype || "Batterie"; sh[q] = (sh[q] || 0) + 1; } }); const txt = Object.entries(sh).map(([q, n]) => `${n} × ${q}`).concat(T.l.filter((x) => x.life_days != null && x.life_days < 0).map((x) => `1 × neuer Melder (${x.name})`)).join("\n") || "Nichts zu besorgen"; this._clip(txt, "Liste kopiert"); return true; }
    if (a === "sfxplsel") { this._sfSelDet = this._sfSelDet === k ? "" : k; this._render(); return true; }
    if (a === "sfxjump") { const el = (this.shadowRoot || this).querySelector(`[data-sec="${k}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" }); return true; }
    if (a === "sfxeditdet") { this._sfSelDet = k || ""; this._sfT = "se"; this._render(); return true; }
    if (a === "sfxrmdet") { this._sfSelDet = ""; this._sfxPatch((c) => { if (c.add.includes(k)) { c.add = c.add.filter((x) => x !== k); delete c.meta[k]; } else if (!c.excl.includes(k)) c.excl.push(k); }); return true; }
    if (a === "sfxdep") { this._sfxPatch((c) => { c.depart.on = !c.depart.on; }); return true; }
    if (a === "sfxdrb") { this._sfxPatch((c) => { c.depart.rb = !c.depart.rb; }); return true; }
    if (a === "sfxfrost") { this._sfxPatch((c) => { c.depart.frost.on = !c.depart.frost.on; }); return true; }
    if (a === "sfxfb") { this._sfxPatch((c) => { c.depart.frost.below = Math.max(-10, Math.min(10, c.depart.frost.below + s)); }); return true; }
    if (a === "sfxdrm") { this._sfxPatch((c) => { c.depart.ents.splice(Number(b.dataset.i), 1); }); return true; }
    if (a === "sfxdm1") { let w = []; try { w = [...new Set(this._collect0().flatMap((r) => r.windows || []))]; } catch (_) { /* leer */ } this._sfxPatch((c) => { w.forEach((e) => { if (!c.depart.ents.includes(e) && c.depart.ents.length < 30) c.depart.ents.push(e); }); }); return true; }
    if (a === "sfxq") { this._sfxPatch((c) => { c.quiet.on = !c.quiet.on; }); return true; }
    if (a === "sfxlead") { this._sfxPatch((c) => { c.lead = Number(k); }); return true; }
    return false;
  }
  _sfxNewChange(t) {
    const f = t.dataset.f, v = t.value || "";
    if (f === "sfxmadd") { if (v) { this._sfxPatch((c) => { if (!c.add.includes(v) && c.add.length < 60) c.add.push(v); }); this._sfSelDet = v; } return true; }
    if (f === "sfxdadd") { if (v) this._sfxPatch((c) => { if (!c.depart.ents.includes(v) && c.depart.ents.length < 30) c.depart.ents.push(v); }); return true; }
    if (f === "sfxfent") { this._sfxPatch((c) => { c.depart.frost.ent = v; }); return true; }
    if (f === "sfxtts") { this._sfxPatch((c) => { c.tts[t.dataset.k] = v; }); return true; }
    if (f === "sfxcont") { this._sfxPatch((c) => { c.contact.to = v; }); return true; }
    if (f === "sfxqt") { this._sfxPatch((c) => { c.quiet[t.dataset.k] = v || c.quiet[t.dataset.k]; }); return true; }
    if (f === "sfxpr") { this._sfxPatch((c) => { c.proto[t.dataset.k] = v.trim(); }); return true; }
    if (f === "sfxmf" || f === "sfxmbat" || f === "sfxmpress") {
      const e = t.dataset.e, key = f === "sfxmbat" ? "bat" : f === "sfxmpress" ? "press" : t.dataset.k;
      this._sfxPatch((c) => { const m = (c.meta[e] = c.meta[e] || {}); m[key] = ["life", "int"].includes(key) ? Number(v) || 0 : v; if (key === "kind" && !v) delete m.kind; });
      return true;
    }
    return false;
  }
  /* Reiter „Räume“ (next2 N9): Räume nach Etagen mit ihren Meldern, Alarm zuerst; ersetzt den Grundriss */
  _sfPlan(T) {
    const D = this._raStand(), adm = this._admin(); if (!D) return `<div class="card sfc"><div class="n2leer">Die Räume werden geladen …</div></div>`;
    const je = {}; T.l.forEach((x) => { const r = x.raum && D.raeume.find((q) => q.id === x.raum); (je[r ? r.id : ""] = je[r ? r.id : ""] || []).push(x); });
    const st = (x) => ({ alarm: ["Alarm", "schlecht"], pause: ["ausgeschaltet", "leise"], off: ["nicht erreichbar", "warnung"], warn: ["Batterie schwach", "warnung"], ok: ["ruhig", "gut"] })[this._sfSt(x)] || ["ruhig", "gut"];
    const zeile = (x) => { const [t, c] = st(x); return `<button class="raz" data-act="sfxplsel" data-k="${esc(x.id)}" aria-expanded="${this._sfSelDet === x.id}"><i aria-hidden="true">${this._sfHd(x.k, this._sfSt(x), 28)}</i><span><b>${esc(x.name)}</b><small>${esc(x.kind)}${x.bat != null ? `, Batterie ${num(x.bat, 0)} %` : ""}</small></span><em style="--c:var(--sw-${c})">${t}</em></button>${this._sfSelDet === x.id ? this._sfDetFacts(x) : ""}`; };
    const karte = (name, L, r) => { const o = ((r && r.w && r.w.offen) || []).length, al = L.some((x) => x.alarm && !x.paused); return `<section class="card sfc${al ? " sfral" : ""}"><h2>${esc(name)}<span class="sfhr">${o ? `<span class="rach" style="--c:var(--sw-info)">${o === 1 ? "Fenster offen" : `${o} Fenster offen`}</span>` : ""}${r ? `<button class="lnk" data-act="n2rago" data-k="${esc(r.id)}">Zum Raum ›</button>` : ""}</span></h2>${L.map(zeile).join("") || `<div class="mut sm">Kein Melder in diesem Raum.</div>`}</section>`; };
    const rang = (r) => ((je[r.id] || []).some((x) => x.alarm && !x.paused) ? 0 : je[r.id] ? 1 : 2);
    const G = this._raGruppen(D.raeume.filter((r) => r.bild !== "aussen" || je[r.id])).map((g) => ({ ...g, r: [...g.r].sort((a, b) => rang(a) - rang(b)) })).sort((a, b) => Math.min(...a.r.map(rang)) - Math.min(...b.r.map(rang)) || 0);
    const ohne = D.raeume.filter((r) => r.bild !== "aussen" && !(je[r.id] || []).some((x) => x.k === "smoke")).map((r) => r.name);
    return `${ohne.length && T.l.some((x) => x.k === "smoke") ? `<div class="rahin">${this._gx("smoke", 28) || ""}<span><b>Ohne Rauchmelder:</b> ${esc(ohne.slice(0, 6).join(", "))}${ohne.length > 6 ? ` und ${ohne.length - 6} weitere` : ""}. Pflicht sind sie in Schlaf- und Kinderzimmern und in Fluren.</span></div>` : ""}
      ${G.map((g) => `${g.name ? `<div class="raet">${esc(g.name)}</div>` : ""}<div class="rakg">${g.r.map((r) => karte(r.name, je[r.id] || [], r)).join("")}</div>`).join("")}
      ${(je[""] || []).length ? `<div class="raet">Noch ohne Raum</div><div class="rakg">${karte("Ohne Raum", je[""])}</div>` : ""}
      ${adm ? `<div class="rakopf" style="margin-top:16px"><button class="pillbtn" data-act="n2rano">Notfall-Blatt drucken</button><button class="pillbtn" data-act="hzgo" data-k="ra">Räume und Zuordnung</button></div>` : ""}`;
  }
