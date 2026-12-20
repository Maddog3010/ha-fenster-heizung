  _setCollapsed(set) { try { swLS.setItem("fh_collapsed", JSON.stringify([...set])); } catch (_) { /* Speicher gesperrt */ } }
  _updBanner() {
    const u = this._upd, g = this._gen || {};
    if (!this._admin() || !u || g.updates === false || !vgt(u.latest, this._ver)) return "";
    try { if (swLS.getItem("fh_upd_skip") === u.latest) return ""; } catch (_) { /* egal */ }
    return `<div class="upd">${ic("bell", 22)}<div><b>Neue Version ${esc(u.latest)} verfügbar</b><span>Installiert ist ${esc(this._ver)}${u.date ? " · veröffentlicht am " + esc(new Date(u.date + "T12:00:00").toLocaleDateString("de-DE")) : ""}</span>${this._spnLine()}</div><button class="lnk" data-act="news">Das ist neu</button><button class="ibtn" data-act="updx" aria-label="Ausblenden">${ic("close", 18)}</button></div>`;
  }
  _view() { try { const v = swLS.getItem("fh_view"); return v === "compact" ? "compact" : v === "plan" && this._rkOn() ? "plan" : "detail"; } catch (_) { return "detail"; } }
  _viewBar() {
    const v = this._view();
    return `<div class="vbar"><button class="myb ${this._my().on ? "on" : ""}" data-act="my">${ic("user", 15)}Meine Ansicht</button><div class="vseg" role="group" aria-label="Ansicht der Raumkarten">${[["compact", "list", "Kompakt"], ["detail", "grid", "Detail"], ...(this._rkOn() ? [["plan", "home", "Grundriss"]] : [])].map(([k, i, l]) => `<button class="${v === k ? "sel" : ""}" data-act="view" data-k="${k}" aria-pressed="${v === k}">${ic(i, 16)}${l}</button>`).join("")}</div></div>`;
  }
  _rv(r) { return this._view() === "compact" ? this._row(r) : this._rkOn() ? this._room2(r) : this._room(r); }
  /* Raumtemperatur: Raumsensor (falls gesetzt, für diesen Zweck aktiv und gültig), sonst Thermostat. use: show | learn | dew | heater */
  _rt(r, use) {
    const h = this._hass, th = (r.thermos || []).map((e) => h.states[e]).filter(Boolean), t0 = th[0], tv = t0?.attributes.current_temperature, thv = tv != null && isFinite(Number(tv)) ? Number(tv) : null;
    let sv = null;
    const se = r.rtEid && (!r.rtUse || r.rtUse["rt_" + use] !== false) ? h.states[r.rtEid] : null;
    if (se && !["unknown", "unavailable", ""].includes(se.state)) { let v = parseFloat(se.state); const u = se.attributes.unit_of_measurement; if (u === "°F") v = (v - 32) * 5 / 9; else if (u === "K") v -= 273.15; if (isFinite(v) && v >= -20 && v <= 50) sv = v; }
    const fail = !!(r.rtEid && se && sv == null);
    return { t: sv != null ? sv : thv, th: thv, sensor: sv != null, fail, missing: !!(r.rtEid && !se), diff: sv != null && thv != null ? thv - sv : null };
  }
  /* Diagnose der Regelung: Ziel, Raum, je Thermostat Soll, Messwert, Unterschied, Ventil, Ausgleich */
  _regDiag(r) {
    const g = r.reg, h = this._hass;
    if (!g || !(g.geraete || []).length) return "";
    const deg = (v) => (v == null ? "–" : num(v, 1) + " °C"), sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + num(Math.abs(v), 1) + " K";
    const head = `<div class="rgh"><div><span>Ziel</span><b>${deg(g.ziel)}</b><i>${g.ziel == null ? "kein Heizplan aktiv" : "Heizplan / Abwesenheit"}</i></div><div><span>Raum</span><b>${g.raum != null ? deg(g.raum) : "–"}</b><i>${r.rtEid ? (g.raum != null ? "Raumsensor" : "Raumsensor ohne Wert") : "kein Raumsensor"}</i></div></div>`;
    let tip = "";
    const rows = g.geraete.map((x) => {
      const name = h.states[x.e]?.attributes.friendly_name || x.e, live = x.ist != null && g.raum != null ? x.ist - g.raum : null;
      if (live != null && !x.extern && Math.abs(live) >= 1 && !g.ausgleich && !g.aus_bei_ziel) tip = `Das Thermostat misst ${num(Math.abs(live), 1)} K ${live > 0 ? "mehr" : "weniger"} als der Raum. Offset-Ausgleich oder „Aus bei Ziel“ in den Raumeinstellungen kann helfen.`;
      const tags = [];
      if (g.satt) tags.push(`<em class="ok">aus: Ziel erreicht</em>`);
      else if (x.manuell) tags.push(`<em class="warn">von Hand geändert: Ausgleich pausiert bis zum nächsten Schaltpunkt</em>`);
      else if (x.extern) tags.push(x.gesendet != null ? `<em class="ok">Raumtemperatur ${deg(x.gesendet)} um ${esc(x.gesendet_um)} Uhr an das Thermostat gesendet</em>` : `<em>Raumtemperatur wird beim nächsten Takt an das Thermostat gesendet</em>`);
      else if (g.ausgleich && Math.abs(x.ausgleich || 0) >= 0.1) tags.push(`<em>Ausgleich ${sg(x.ausgleich)}</em>`);
      return `<div class="rgr"><div class="rgn">${esc(name)}<span>${esc({ off: "aus", heat: "Heizen", auto: "Automatik", unavailable: "nicht erreichbar" }[x.modus] || x.modus)}</span></div>
        <div class="rgv"><div><span>Soll</span><b>${deg(x.soll)}</b></div><div><span>misst</span><b>${deg(x.ist)}</b></div><div><span>Unterschied</span><b>${live != null ? sg(live) : "–"}</b></div><div><span>Ventil</span><b>${x.ventil != null ? Math.round(x.ventil) + " %" : "–"}</b></div></div>${tags.join("")}</div>`;
    }).join("");
    const foot = r.rtEid ? g.geraete.every((x) => x.extern) ? `Das Thermostat regelt mit der Temperatur deines Raumsensors statt nur mit seinem eigenen Fühler am Heizkörper. Deshalb wird der Sollwert nicht verschoben. „Aus bei Ziel“ ist ${g.aus_bei_ziel ? "an" : "aus"}.` : `Offset-Ausgleich ${g.ausgleich ? "an" : "aus"} · Aus bei Ziel ${g.aus_bei_ziel ? "an" : "aus"}` : "Mit einem Raumsensor kann die Integration das Thermostat korrigieren (Raumeinstellungen → Raumtemperatur-Sensor).";
    return `<div class="lsec">${ic("thermo", 15)}Regelung im Detail</div><div class="rgd">${head}${rows}${tip ? `<div class="rtn">${esc(tip)}</div>` : ""}<div class="mut sm">${foot}</div></div>`;
  }
  _rtNote(rt, r) {
    const g = r && r.reg;
    if (g && g.satt) return "Ziel erreicht: Thermostate aus";
    if (g && (g.geraete || []).length && g.geraete.every((x) => x.extern)) return "Thermostat bekommt die Raumtemperatur";
    const base = !rt.sensor || rt.diff == null || Math.abs(rt.diff) < 0.5 ? "" : `Thermostat ${num(Math.abs(rt.diff), 1)} K ${rt.diff > 0 ? "wärmer" : "kälter"} als der Raum`;
    const comp = g && g.ausgleich && g.ziel != null && (g.geraete || []).some((x) => Math.abs(x.ausgleich || 0) >= 0.5) ? "wird ausgeglichen" : "";
    return base && comp ? base + ", " + comp : base;
  }
  _head() { return this._view() === "compact" ? `<div class="chead ${this._edit ? "ed" : ""}${this._rkOn() ? " rkc" : ""}">${this._edit ? "<span></span>" : ""}<span></span><span>Raum</span><span>Fenster</span><span>Heizung</span><span>Heizplan</span><span>Pausiert</span><span></span><span></span></div>` : ""; }
  _row(r) {
    let wcell = "", hcell = "", pcell = "";
    const h = this._hass, m = MODE[r.mode] || MODE.regelung_aus, edit = this._edit, adm = this._admin();
    const wins = (r.windows || []).map((e) => h.states[e]).filter(Boolean), open = wins.filter((w) => ["on", "open"].includes(w.state));
    const th = (r.thermos || []).map((e) => h.states[e]).filter(Boolean), t0 = th[0], rt = this._rt(r, "show"), cur = rt.t, tgt = t0?.attributes.temperature;
    const hv = t0 ? (t0.state === "off" ? "aus" : t0.state === "heat" || t0.state === "heat_cool" ? "heizt" : t0.state === "auto" ? "Automatik" : t0.state) : "–";
    const d = r.sc.day || { min: 0, gas: 0, kwh: 0 };
    const p0 = this._cfg.plans[r.id] || { enabled: false, entries: [] }, pts = points(p0.entries), now = nowMin(), today = Math.floor(now / 1440);
    const planOn = (r.planOn ?? p0.enabled) && !this._away() && !this._sum().active;
    const plan = pts.length
      ? `<b>${num(at(pts, now), 1)} °C jetzt</b><span ${planOn ? "" : 'style="opacity:.5"'}>${barRow(pts, today, now)}</span>`
      : `<b style="color:var(--mut);font-weight:500">kein Plan</b>`;
    const icon = this._rkOn()
      ? (edit ? `<button class="rk2minib" data-act="icon" data-id="${esc(r.id)}" aria-label="Raumbild ändern">${this._rkMini(r)}<span class="pen">${ic("pencil", 11)}</span></button>` : this._rkMini(r))
      : edit
      ? `<button class="rico" style="${rcStyle(r.color)}" data-act="icon" data-id="${esc(r.id)}" aria-label="Symbol ändern">${ico(this._icon(r), 28)}<span class="pen">${ic("pencil", 11)}</span></button>`
      : `<div class="rico" style="${rcStyle(r.color)}">${ico(this._icon(r), 28)}</div>`;
    const rk = this._rkOn(), pph = rk ? { c: "", s: "" } : this._ph(r);
    const s2 = rk ? this._rkState(r) : null;
    if (rk) {
      const wk = s2.open.length ? "offen" : s2.tilt.length ? "gekippt" : "";
      wcell = `<div class="cell w1 win ${wk ? "rkw" : ""}"><b${wk ? ' style="color:#60a5fa"' : ""}>${wk ? `${this._rkClock(s2).replace('width="30" height="30"', 'width="20" height="20"')}${wk} · ${s2.mins} Min.` : `${this._gx("window", 18)}geschlossen`}</b>${esc(wk ? [...s2.open, ...s2.tilt].map((x) => x.w.attributes.friendly_name || x.w.entity_id).join(", ") : s2.wins.length + " Fenster")}</div>`;
      hcell = `<div class="cell w2 rkh"><b><i class="rkdot" style="background:${s2.col}"></i><span style="color:${this._rkCol(cur, s2.lo, s2.hi)}">${cur != null ? num(cur, 1) + " °C" : hv}</span></b>${esc(s2.anyOpen ? (r.mode === "heizung_pausiert" ? "pausiert" : "Fenster offen") : s2.lab)}${s2.ziel != null ? ` · Ziel ${num(s2.ziel, 1)}` : ""}</div>`;
      pcell = s2.pts.length ? `<div class="cell plan2"><b>${num(s2.curPlan, 1)} °C jetzt</b>${this._rkBandMini(s2)}</div>` : `<div class="cell plan2"><b style="color:var(--mut);font-weight:500">kein Plan</b></div>`;
    }
    return `<div class="card crow ${edit ? "ed" : ""}${rk ? " rkc" : ""}${pph.c}"${pph.s} data-sort="room" data-id="${esc(r.id)}">
      ${edit ? `<span class="grip" data-handle title="Verschieben">${ic("grip", 18)}</span>` : ""}${icon}
      <div class="rn"><b>${esc(r.name)}</b><span class="pill ${m.c}">${m.t}</span>${this._rkPrChip(r)}${this._airChip(r)}${this._htrChip(r)}${this._devChip(r)}</div>
      <div class="cells">
        ${wcell || `<div class="cell w1 win ${open.length ? "amber" : ""}"><b>${ic(open.length ? "windowOpen" : "window", 15)}${open.length ? `${open.length} von ${wins.length} offen` : "geschlossen"}</b>${esc(open.length ? open.map((w) => w.attributes.friendly_name || w.entity_id).join(", ") : wins.length + (wins.length === 1 ? " Fenster" : " Fenster"))}</div>`}
        ${hcell || `<div class="cell w2"><b>${cur != null ? num(cur, 1) + " °C" : hv}</b>${t0 ? (cur != null && tgt != null ? `Ziel ${num(tgt, 1)} · ` : "") + hv + (rt.sensor && rt.th != null ? ` · Thermostat ${num(rt.th, 1)}` : "") : "kein Thermostat"}</div>`}
        ${pcell || `<div class="cell plan2">${plan}</div>`}
        <div class="cell w4"><b>${num(d.min)} Min.</b>~${num(d.gas, 2)} ${unitOf(FUELS[r.fuel || "erdgas"])}</div>
      </div>
      <div class="acts">${adm ? `<button class="ibtn" data-act="opt" data-id="${esc(r.id)}" aria-label="Raumeinstellungen">${ic("sliders", 16)}</button>` : ""}<button class="ibtn" data-act="why" data-id="${esc(r.id)}" aria-label="Warum?">${ic("info", 16)}</button><button class="ibtn" data-act="rep" data-id="${esc(r.id)}" aria-label="Bericht">${ic("chart", 16)}</button>${adm ? `<button class="ibtn" data-act="plan" data-id="${esc(r.id)}" aria-label="Heizplan bearbeiten">${ic("pencil", 16)}</button>` : ""}</div>
      <button class="sw ${r.on ? "on" : ""}" data-act="sw" data-sw="${esc(r.sw)}" aria-label="Fensterregelung umschalten" aria-pressed="${!!r.on}"></button></div>`;
  }
  _groupsHtml(rooms) {
    const groups = (this._cfg.layout.groups || []).filter((g) => g && g.name), edit = this._edit, adm = this._admin();
    const roomBtn = adm ? `<button class="gadd" data-act="msxadd">${ic("plus", 18)}Raum hinzufügen</button>` : "";
    const addBtn = (edit && adm ? `<button class="gadd" data-act="gadd">${ic("plus", 18)}Gruppe hinzufügen</button>` : "") + roomBtn;
    if (this._view() === "plan" && !edit) return this._viewBar() + this._gpView(rooms) + this._msSection() + roomBtn;
    if (!groups.length) return this._viewBar() + this._head() + `<div class="rooms ${this._view() === "compact" ? "list" : ""}" data-sort-container="room">${rooms.map((r) => this._rv(r)).join("")}</div>${this._msSection()}${addBtn}`;
    const used = new Set(groups.flatMap((g) => g.rooms || [])), rest = rooms.filter((r) => !used.has(r.id)), col = this._collapsed();
    const list = groups.map((g) => ({ ...g, members: rooms.filter((r) => (g.rooms || []).includes(r.id)) }));
    if (rest.length) list.push({ id: "_rest", name: "Weitere Räume", icon: "home", members: rest, fixed: true });
    const dot = { green: "#34d399", amber: "#f59e0b", slate: "#7dd3fc", gray: "#94a3b8" }, rkg = this._rkOn();
    const html = list.map((g, gi) => {
      const m = g.members, paused = m.filter((r) => r.mode === "heizung_pausiert").length, min = m.reduce((a, r) => a + (r.sc.day?.min || 0), 0);
      const fs = new Set(m.map((r) => r.fuel || "erdgas")), amount = fs.size === 1 ? `${num(m.reduce((a, r) => a + (r.sc.day?.gas || 0), 0), 2)} ${FUELS[[...fs][0]].label}` : `${num(m.reduce((a, r) => a + (r.sc.day?.kwh || 0), 0), 1)} kWh Wärme`;
      const allOn = m.length > 0 && m.every((r) => r.on), closed = col.has(g.id);
      const stat = m.length ? `${m.length} ${m.length === 1 ? "Raum" : "Räume"} · ${paused ? paused + " pausiert" : "alle aktiv"} · ${num(min)} Min. · ${amount}` : "Noch keine Räume";
      const mv = edit && adm && !g.fixed ? `<button class="gmv up" data-act="gmv" data-g="${esc(g.id)}" data-dir="-1" ${gi === 0 ? "disabled" : ""} aria-label="Gruppe nach oben">${ic("chev", 16)}</button><button class="gmv" data-act="gmv" data-g="${esc(g.id)}" data-dir="1" ${gi >= groups.length - 1 ? "disabled" : ""} aria-label="Gruppe nach unten">${ic("chev", 16)}</button><button class="gedit" data-act="gedit" data-g="${esc(g.id)}" aria-label="Gruppe bearbeiten">${ic("pencil", 16)}</button>` : "";
      const body = !m.length ? "" : closed
        ? `<div class="gmini${rkg ? " rk2gm" : ""}">${m.map((r) => { const t = this._rt(r, "show").t, s3 = rkg ? this._rkState(r) : null; return rkg ? `<span class="gm" style="--c:${s3.col}">${this._rkMiniById(r.id, "gmm")}<span><b>${esc(r.name)}</b><small>${t != null ? num(t, 1) + " °C · " : ""}${esc(s3.lab)}</small></span></span>` : `<span class="gm" style="--c:${dot[(MODE[r.mode] || MODE.regelung_aus).c]}"><i></i>${esc(r.name)}${t != null ? `<small>${num(t, 1)} °C</small>` : ""}</span>`; }).join("")}</div>`
        : `<div class="rooms ${this._view() === "compact" ? "list" : ""}" data-sort-container="room">${m.map((r) => this._rv(r)).join("")}</div>`;
      return `<section class="grp ${closed ? "col" : ""}" data-gid="${esc(g.id)}"><div class="gh">
        <span class="gico">${ic(g.icon || "layers", 20)}</span><div class="gn"><b>${esc(g.name)}</b><span>${stat}</span></div>${rkg && m.length ? `<div class="rk2gs" aria-hidden="true">${m.map((r) => { const s3 = this._rkState(r); return `<i style="--c:${s3.col}" title="${esc(r.name)} · ${esc(s3.lab)}"><svg viewBox="0 0 20 18" width="20" height="18"><path d="M2 8 L10 2 L18 8 V17 H2Z" fill="var(--c)" opacity=".85"/><rect x="8" y="10" width="4" height="7" fill="var(--card)" opacity=".7"/></svg></i>`; }).join("")}</div>` : ""}${mv}
        ${m.some((r) => r.sw) ? `<div class="gsw"><span>Fensterregelung</span><button class="sw ${allOn ? "on" : ""}" data-act="gsw" data-g="${esc(g.id)}" aria-label="Fensterregelung der Gruppe ${esc(g.name)} umschalten" aria-pressed="${allOn}"></button></div>` : ""}
        <button class="gtog" data-act="gtog" data-g="${esc(g.id)}" aria-label="Gruppe ein- oder ausklappen" aria-expanded="${!closed}">${ic("chev", 18)}</button></div>${body}</section>`;
    }).join("");
    return this._viewBar() + this._head() + html + this._msSection() + addBtn;
  }
  _gActions(a, b) {
    const L = this._cfg.layout; L.groups = L.groups || [];
    if (a === "gtog") { const c = this._collapsed(), id = b.dataset.g; c.has(id) ? c.delete(id) : c.add(id); this._setCollapsed(c); this._render(); }
    else if (a === "gsw") {
      const rooms = this._collect(), g = L.groups.find((x) => x.id === b.dataset.g);
      const ids = g ? g.rooms : rooms.filter((r) => !L.groups.some((x) => x.rooms.includes(r.id))).map((r) => r.id);
      const mem = rooms.filter((r) => ids.includes(r.id) && r.sw), all = mem.every((r) => r.on);
      if (mem.length) this._hass.callService("switch", all ? "turn_off" : "turn_on", { entity_id: mem.map((r) => r.sw) });
    }
    else if (a === "gmv") {
      const i = L.groups.findIndex((x) => x.id === b.dataset.g), j = i + +b.dataset.dir;
      if (i >= 0 && L.groups[j]) { [L.groups[i], L.groups[j]] = [L.groups[j], L.groups[i]]; this._saveLayout(); this._render(); }
    }
    else if (a === "gedit" || a === "gadd") {
      const g = a === "gedit" ? L.groups.find((x) => x.id === b.dataset.g) : null;
      this._modal = { type: "grp", draft: g ? { ...g, rooms: [...g.rooms] } : { id: "g" + Date.now().toString(36).slice(-8), name: "", icon: GROUP_ICONS[0], rooms: [], isNew: true } };
      this._renderModal();
    }
    else if (a === "gpick") { const d = this._modal.draft, id = b.dataset.r; d.rooms = d.rooms.includes(id) ? d.rooms.filter((x) => x !== id) : [...d.rooms, id]; this._renderModal(); }
    else if (a === "gicon") { this._modal.draft.icon = b.dataset.k; this._renderModal(); }
    else if (a === "gsave") {
      const d = this._modal.draft; d.name = (d.name || "").trim();
      if (!d.name) { this._toast("Bitte einen Namen eingeben"); return; }
      L.groups.forEach((x) => (x.rooms = x.rooms.filter((r) => !d.rooms.includes(r))));
      const i = L.groups.findIndex((x) => x.id === d.id), { isNew, ...clean } = d;
      if (i >= 0) L.groups[i] = clean; else L.groups.push(clean);
      this._saveLayout(); this._modal = null; this._renderModal(); this._render();
    }
    else if (a === "gdel") { L.groups = L.groups.filter((x) => x.id !== this._modal.draft.id); this._saveLayout(); this._modal = null; this._renderModal(); this._render(); }
  }

  /* ---------------- Ventilöffnung ---------------- */
  /* Ventilöffnung (%) eines Thermostats: Attribut am Thermostat oder Entität am selben Gerät (wie raumregelung.valve_of im Backend) */
  _vlvSrc(eid) {
    const own = ((this._vcfg().vlvsrc) || {})[eid];
    if (own === "none") return null;
    if (own) return { e: own, own: true };
    const C = (this._vlvC = this._vlvC || {}), c = C[eid]; if (c && (c.v || Date.now() - c.at < 3e5)) return c.v;
    const H = this._hass, s = H.states[eid]; if (!s) return null;
    const A = s.attributes || {}, k = ["valve_position", "pi_heating_demand", "valve_opening", "valve", "position"].find((x) => typeof A[x] === "number");
    let v = k ? { a: k } : null;
    if (!v) {
      const E = H.entities || {}, dev = (E[eid] || {}).device_id;
      const sib = dev ? Object.keys(E).find((o) => o !== eid && E[o].device_id === dev && /^(number|sensor)\./.test(o) && /valve_position|pi_heating_demand|valve_opening|ventil(_?offnung|_?oeffnung|stellung)?$/i.test(o)) : null;
      if (sib) v = { e: sib };
    }
    C[eid] = { v, at: Date.now() }; return v;
  }
  _vlvOf(eid) {
    const v = this._vlvSrc(eid), S = this._hass.states; if (!v) return null;
    const x = v.a ? (S[eid] || {}).attributes?.[v.a] : parseFloat((S[v.e] || {}).state);
    return typeof x === "number" && isFinite(x) ? Math.max(0, Math.min(100, x)) : null;
  }
  /* Ventilöffnung des Raums: Durchschnitt aller Thermostate mit Wert (null = keins meldet eine Öffnung) */
  _vlvRoom(r) { const v = (r.thermos || []).map((e) => this._vlvOf(e)).filter((x) => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }

  /* ---------------- Bericht ---------------- */
  _repDays(n = 14) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push({ iso: this._isoDay(-i), d, today: i === 0 }); }
    return out;
  }
  _hrOpen(id) { this._modal = { type: "hrep", id, day: this._isoDay(0), loading: true }; this._hrLoad(this._modal); this._renderModal(); }
  async _hrLoad(m) {
    const r = this._collect(true).find((x) => x.id === m.id); if (!r || !r.htr) return;
    const [y, mo, d] = m.day.split("-").map(Number), start = new Date(y, mo - 1, d), end = new Date(Math.min(+new Date(y, mo - 1, d + 1), Date.now()));
    const h = r.htr, p = this._pv(), ids = [h.leistung_sensor || h.entity, p.sensor, (r.thermos || [])[0]].filter(Boolean);
    m.loading = true; m.data = null; m.error = null; const tok = (this._hrTok = (this._hrTok || 0) + 1); m.tok = tok;
    try {
      const res = await this._hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ids, include_start_time_state: true, significant_changes_only: false, minimal_response: false, no_attributes: false });
      if (m.tok !== tok) return;
      m.data = this._hrBuild(r, res || {}, start, end);
    } catch (e) { if (m.tok !== tok) return; m.error = "Der Verlauf konnte nicht aus Home Assistant geladen werden."; }
    m.loading = false; if (this._modal === m) this._renderModal();
  }
  _hrBuild(r, res, start, end) {
    const h = r.htr, p = this._pv(), t0 = +start / 1000, last = Math.min(1435, Math.floor((+end - +start) / 60000));
    const ser = (eid) => { let a = {}; return ((res && res[eid]) || []).map((x) => { if (x.a) a = x.a; return { t: ((x.lu ?? x.lc ?? t0) - t0) / 60, s: x.s, a }; }); };
    const at = (list, m) => { let v = null; for (const x of list) { if (x.t <= m) v = x; else break; } return v; };
    const hs = ser(h.leistung_sensor || h.entity), ps = ser(p.sensor), ts = ser((r.thermos || [])[0]), pts = [];
    for (let m = 0; m <= last; m += 5) {
      const hv = at(hs, m); let heat = 0;
      if (hv) { if (h.leistung_sensor) { heat = parseFloat(hv.s); if (!isFinite(heat)) heat = 0; } else if (["on", "heat", "auto", "heat_cool"].includes(hv.s)) { const stp = stepsOf(h), pi = (h.presets || []).indexOf(hv.a && hv.a.preset_mode); heat = pi >= 0 && stp[pi] ? stp[pi] : stp[0] || Number(h.watt) || 0; } else heat = 0; }
      const pv = at(ps, m); let ex = pv ? parseFloat(pv.s) : 0; if (!isFinite(ex)) ex = 0; if (p.sign === "import") ex = -ex;
      const tv = at(ts, m), temp = tv && tv.a && tv.a.current_temperature != null ? Number(tv.a.current_temperature) : null;
      pts.push({ t: m, heat, pv: htrFrost(h) ? (p.sensor && pv ? Math.max(0, ex + heat) : 0) : Math.max(0, ex) + heat, temp });  /* bei Frost zählt Netzbezug nicht als PV */
    }
    const fr = htrFrost(h), grid = (q, w) => fr && q.pv < w * 0.5;
    let wasGrid = false;
    let kwh = 0, pvk = 0, mins = 0; const ev = []; let prev = 0;
    for (const q of pts) {
      kwh += (q.heat * 5) / 60000; pvk += (Math.min(q.heat, q.pv) * 5) / 60000; if (q.heat > 0) mins += 5;
      if (q.heat > 0 && prev === 0) ev.push({ t: q.t, c: "#34d399", x: "Heizer an", y: `${grid(q, q.heat) ? "Netzstrom (Frost)" : "Überschuss " + wfmt(q.pv)}${stepsOf(h).length > 1 ? " · Stufe " + (stepsOf(h).indexOf(q.heat) + 1) : ""}${h.thermo_aus ? " · Thermostat aus" : ""}` });
      if (q.heat === 0 && prev > 0) ev.push({ t: q.t, c: "#94a3b8", x: "Heizer aus", y: wasGrid || h.modus === "frost" ? "Zuheizen beendet" : q.temp != null && q.temp >= (Number(h.ziel) || 99) - 0.3 ? `Zieltemperatur ${num(h.ziel, 1)} °C erreicht` : "Überschuss zu gering" }); if (h.thermo_aus && q.heat === 0 && prev > 0) ev[ev.length - 1].y += " · Thermostat regelt wieder";
      if (q.heat > 0 && prev > 0 && q.heat !== prev) ev.push({ t: q.t, c: q.heat > prev ? "#fbbf24" : "#fb923c", x: q.heat > prev ? "Stufe erhöht" : "Stufe verringert", y: `${wfmt(prev)} → ${wfmt(q.heat)}${grid(q, q.heat) ? "" : ` bei ${wfmt(q.pv)} Überschuss`}` });
      if (q.heat > 0) wasGrid = grid(q, q.heat);
      prev = q.heat;
    }
    return { steps: stepsOf(h), pts, kwh, pvk, mins, ev, hasT: pts.some((q) => q.temp != null), noPv: fr && !p.sensor };
  }
  _hrChart(d) {
    const cw = this.clientWidth || 390, avail = cw >= 720 ? Math.min(780, cw * 0.94) : cw, W = Math.max(300, Math.min(748, Math.floor(avail - 32))), H = W < 500 ? 240 : 280, L = 42, R = d.hasT ? 34 : 10, T = 12, B = 26, iw = W - L - R, ih = H - T - B;
    const wmax = Math.max(1000, Math.ceil(Math.max(...d.pts.map((q) => Math.max(q.pv, q.heat))) / 1000) * 1000);
    const tv = d.pts.map((q) => q.temp).filter((v) => v != null), tlo = tv.length ? Math.floor(Math.min(...tv) - 1) : 0, thi = tv.length ? Math.ceil(Math.max(...tv) + 1) : 1;
    const x = (m) => L + (iw * m) / 1440, y = (w) => T + ih * (1 - w / wmax), yt = (t) => T + ih * (1 - (t - tlo) / (thi - tlo));
    this._hrGeo = { W, x, L, iw };
    let s = `<svg class="hchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.noPv ? "Heizerleistung" : "PV-Überschuss und Heizerleistung"}">`;
    for (let i = 0; i <= 4; i++) { const w = (wmax * i) / 4; s += `<line x1="${L}" x2="${W - R}" y1="${y(w)}" y2="${y(w)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L - 6}" y="${y(w) + 4}" text-anchor="end" font-size="10.5" fill="var(--mut)">${w >= 1000 ? num(w / 1000, 1) + " kW" : w + " W"}</text>`; }
    for (const hh of [0, 6, 12, 18, 24]) s += `<line x1="${x(hh * 60)}" x2="${x(hh * 60)}" y1="${T}" y2="${T + ih}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${x(hh * 60)}" y="${H - 8}" text-anchor="${hh === 0 ? "start" : hh === 24 ? "end" : "middle"}" font-size="10.5" fill="var(--mut)">${String(hh).padStart(2, "0")}:00</text>`;
    const a = d.pts[0], z = d.pts[d.pts.length - 1], dx = x(5) - x(0);
    for (const w of d.steps || []) if (w <= wmax) s += `<line x1="${L}" x2="${W - R}" y1="${y(w)}" y2="${y(w)}" stroke="var(--teal)" stroke-width="1" stroke-dasharray="2 3" opacity=".55"/>`;
    if (!d.noPv) s += `<path d="${d.pts.map((q, i) => `${i ? "L" : "M"}${x(q.t).toFixed(1)} ${y(q.pv).toFixed(1)}`).join(" ")} L${x(z.t)} ${T + ih} L${x(a.t)} ${T + ih} Z" fill="#fbbf24" opacity=".2"/><path d="${d.pts.map((q, i) => `${i ? "L" : "M"}${x(q.t).toFixed(1)} ${y(q.pv).toFixed(1)}`).join(" ")}" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linejoin="round"/>`;
    for (const q of d.pts) if (q.heat > 0) s += `<rect x="${x(q.t).toFixed(1)}" y="${y(q.heat).toFixed(1)}" width="${(dx + 0.6).toFixed(1)}" height="${(T + ih - y(q.heat)).toFixed(1)}" fill="var(--teal)" opacity=".62"/>`;
    if (tv.length) {
      s += `<path d="${d.pts.filter((q) => q.temp != null).map((q, i) => `${i ? "L" : "M"}${x(q.t).toFixed(1)} ${yt(q.temp).toFixed(1)}`).join(" ")}" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-dasharray="5 4"/>`;
      for (let t = Math.ceil(tlo / 2) * 2; t <= thi; t += 2) s += `<text x="${W - R + 5}" y="${yt(t) + 4}" font-size="10.5" fill="#7dd3fc">${t}°</text>`;
    }
    s += `<line id="hxl" x1="0" x2="0" y1="${T}" y2="${T + ih}" stroke="var(--mut)" opacity=".7"/></svg>`;
    return s;
  }
  _hrHover(min) {
    const d = this._hrData; if (!d || !d.pts.length || !this._hrGeo) return;
    const sr = this.shadowRoot, p = d.pts.reduce((a, q) => (Math.abs(q.t - min) < Math.abs(a.t - min) ? q : a), d.pts[0]), xl = sr.getElementById("hxl"), out = sr.getElementById("hxr");
    if (xl) { xl.setAttribute("x1", this._hrGeo.x(p.t)); xl.setAttribute("x2", this._hrGeo.x(p.t)); }
    if (out) out.innerHTML = `<b>${String(Math.floor(p.t / 60)).padStart(2, "0")}:${String(p.t % 60).padStart(2, "0")} Uhr</b>${d.noPv ? "" : `<span><i style="background:#fbbf24"></i>Überschuss ${wfmt(p.pv)}</span>`}<span><i style="background:var(--teal)"></i>Heizer ${p.heat > 0 ? wfmt(p.heat) : "aus"}</span>${p.temp != null ? `<span><i style="background:#7dd3fc"></i>${num(p.temp, 1)} °C</span>` : ""}`;
  }
  /* Heizerbericht ohne PV: Netzstrom statt PV-Anteil und Vorteil; `cost` = heutige Kosten, sonst geschätzt mit dem Strompreis */
  _hrNetTiles(kwh, cost) { return `<div style="--a:#60a5fa"><span>${ic("bolt", 15)}aus dem Netz</span><b>${num(kwh, 1)} <small>kWh</small></b></div><div style="--a:#a78bfa"><span>${ic("flame", 15)}${cost == null ? "≈ Kosten" : "Kosten"}</span><b>${num(cost == null ? (kwh * this._price()) / 100 : cost, 2)} <small>€</small></b></div>`; }
  _hrBody(r, m) {
    const h = r.htr; if (!h) return `<div class="mut">Für diesen Raum ist kein Elektroheizer eingerichtet.</div>`;
    const p = this._pv(), vk = h.verlauf || {}, today = this._isoDay(0), days = Array.from({ length: 7 }, (_, i) => this._isoDay(i - 6));
    const kw = (iso) => (iso === today ? Number(h.heute_kwh) || 0 : vk[iso] ? Number(vk[iso][0]) || 0 : 0), mx = Math.max(0.1, ...days.map(kw));
    const chips = days.map((iso) => `<button class="hrd ${iso === m.day ? "sel" : ""}" data-act="hrday" data-d="${iso}" aria-label="${iso}"><span>${new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" }).slice(0, 2)}</span><i><b style="height:${Math.max(5, (kw(iso) / mx) * 100)}%"></b></i><em>${num(kw(iso), 1)}</em></button>`).join("");
    let body = "";
    if (m.loading) body = `<div class="mut" style="padding:34px 0;text-align:center">Lädt …</div>`;
    else if (m.error) body = `<div class="mut" style="padding:24px 0">${esc(m.error)}</div>`;
    else if (m.data) {
      const d = m.data; this._hrData = d;
      const share = d.kwh > 0 ? Math.round((d.pvk / d.kwh) * 100) : 0, gain = (d.pvk * Math.max(0, this._price() - this._feed())) / 100;
      body = `<div class="hrt"><div style="--a:var(--teal)"><span>${ic("clock", 15)}Laufzeit</span><b>${hmin(d.mins)}</b></div><div style="--a:#fbbf24"><span>${ic("bolt", 15)}Energie</span><b>${num(d.kwh, 1)} <small>kWh</small></b></div>${d.noPv ? this._hrNetTiles(d.kwh, m.day === today ? Number(h.heute_kosten) || 0 : null) : `<div style="--a:#34d399"><span>${ic("sun", 15)}aus PV</span><b>${share} <small>%</small></b></div><div style="--a:#a78bfa"><span>${ic("flame", 15)}Vorteil</span><b>${num(gain, 2)} <small>€</small></b></div>`}</div>
        <div class="hlg">${d.noPv ? "" : `<span><i style="background:#fbbf24"></i>PV-Überschuss</span>`}<span><i style="background:var(--teal)"></i>Heizer (gestrichelt: Stufen)</span>${d.hasT ? `<span><i style="background:#7dd3fc"></i>Raumtemperatur</span>` : ""}</div>
        <div class="hcw">${this._hrChart(d)}</div><div class="hxr" id="hxr"></div>
        <div class="lsec" style="margin-top:14px">Ereignisse</div>${d.ev.length ? d.ev.map((e) => `<div class="hre"><em>${String(Math.floor(e.t / 60)).padStart(2, "0")}:${String(e.t % 60).padStart(2, "0")}</em><i style="background:${e.c}"></i><div><b>${e.x}</b><span>${e.y}</span></div></div>`).join("") : `<div class="mut sm">An diesem Tag hat der Heizer nicht geheizt.</div>`}
        ${d.noPv ? `<div class="mut sm" style="margin-top:10px">Ohne PV-Sensor kommt der ganze Strom aus dem Netz.</div>` : `<div class="mut sm" style="margin-top:10px">Vorteil = PV-Strom statt Netzbezug (${num(this._price(), 2)} ct/kWh${p.price_mode === "entity" && p.price_sensor ? ", aktuell" : ""}) abzüglich entgangener Einspeisevergütung (${num(this._feed(), 2)} ct/kWh${p.feed_mode === "entity" && p.feed_sensor ? ", aktuell" : ""}).</div>`}`;
    }
    return `<div class="hrds">${chips}</div>${body}`;
  }
  _hrAllBody() {
    const rs = this._htrRooms(), p = this._pv(), today = this._isoDay(0), days = Array.from({ length: 7 }, (_, i) => this._isoDay(i - 6));
    const kw = (r, iso) => (iso === today ? Number(r.htr.heute_kwh) || 0 : r.htr.verlauf && r.htr.verlauf[iso] ? Number(r.htr.verlauf[iso][0]) || 0 : 0);
    const pvd = (r, iso) => (iso === today ? Number(r.htr.heute_pv_kwh) || 0 : r.htr.verlauf && r.htr.verlauf[iso] ? Number(r.htr.verlauf[iso][1]) || 0 : 0);
    const tot = days.map((iso) => rs.reduce((a, r) => a + kw(r, iso), 0)), mx = Math.max(0.1, ...tot);
    const sum = tot.reduce((a, b) => a + b, 0), pvs = days.reduce((a, iso) => a + rs.reduce((b, r) => b + pvd(r, iso), 0), 0), gain = (pvs * Math.max(0, this._price() - this._feed())) / 100;
    const noPv = !p.sensor && rs.every((r) => r.htr.modus === "frost");
    const cols = days.map((iso, i) => `<div class="hac"><em>${num(tot[i], 1)}</em><div class="hab">${rs.map((r) => `<b style="height:${(kw(r, iso) / mx) * 100}%;background:${r.color}" title="${esc(r.name)} ${num(kw(r, iso), 1)} kWh"></b>`).join("")}</div><span>${new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short" }).slice(0, 2)}</span></div>`).join("");
    return `<div class="hrt"><div style="--a:#fbbf24"><span>${ic("bolt", 15)}Energie, 7 Tage</span><b>${num(sum, 1)} <small>kWh</small></b></div>${noPv ? this._hrNetTiles(sum, null) : `<div style="--a:#34d399"><span>${ic("sun", 15)}aus PV</span><b>${sum > 0 ? Math.round((pvs / sum) * 100) : 0} <small>%</small></b></div><div style="--a:#a78bfa"><span>${ic("flame", 15)}Vorteil</span><b>${num(gain, 2)} <small>€</small></b></div>`}<div style="--a:var(--teal)"><span>${ic("clock", 15)}Heizer</span><b>${rs.length}</b></div></div>
      <div class="hac-w">${cols}</div><div class="hlg">${rs.map((r) => `<span><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join("")}</div>
      <div class="lsec" style="margin-top:12px">Pro Raum</div>${rs.map((r) => { const k = days.reduce((a, iso) => a + kw(r, iso), 0), pk = days.reduce((a, iso) => a + pvd(r, iso), 0); return `<div class="hre"><i style="background:${r.color}"></i><div style="flex:1"><b>${esc(r.name)}</b><span>${wfmt(r.htr.watt)} · Ziel ${num(r.htr.modus === "frost" && r.htr.frost ? r.htr.frost.ziel : r.htr.ziel, 1)} °C</span></div><div style="text-align:right"><b>${num(k, 1)} kWh</b><span>${noPv ? "Netzstrom" : `${k > 0 ? Math.round((pk / k) * 100) : 0} % PV`}</span></div></div>`; }).join("")}`;
  }
  _repOpen(id) { this._modal = { type: "rep", id, day: this._isoDay(0), keepScroll: 99999 }; this._repLoad(this._modal); this._renderModal(); }
  async _repLoad(m) {
    const r = this._collect().find((x) => x.id === m.id); if (!r) return;
    const day = m.day, [y, mo, d] = day.split("-").map(Number), start = new Date(y, mo - 1, d), nextDay = new Date(y, mo - 1, d + 1), end = new Date(Math.min(+nextDay, Date.now()));
    this._repCache = this._repCache || new Map();
    const key = m.id + "|" + day, hit = this._repCache.get(key);
    if (hit && (day !== this._isoDay(0) ? true : Date.now() - hit.at < 60000)) { m.data = hit.data; m.error = null; m.loading = false; return; }
    const tok = (this._repTok = (this._repTok || 0) + 1);
    m.loading = true; m.data = null; m.error = null; m.tok = tok;
    const vsib = (r.thermos || []).map((e) => (this._vlvSrc(e) || {}).e).filter(Boolean);
    const ids = [...new Set([...(r.thermos || []), ...(r.rtEid ? [r.rtEid] : []), ...(r.windows || []), ...(r.modeEid ? [r.modeEid] : []), ...vsib])];
    try {
      const res = await this._hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ids, include_start_time_state: true, significant_changes_only: false, minimal_response: false, no_attributes: false });
      if (m.tok !== tok) return;
      m.data = this._repBuild(r, res || {}, start, end);
      this._repCache.set(key, { at: Date.now(), data: m.data });
    } catch (e) {
      if (m.tok !== tok) return;
      m.error = "Der Verlauf konnte nicht aus Home Assistant geladen werden.";
    }
    m.loading = false;
    if (this._modal === m) this._renderModal();
  }
  _repBuild(r, res, start, end) {
    const t0 = +start / 1000, endMin = Math.max(5, Math.floor((+end - +start) / 60000));
    const ser = (eid) => { let a = {}; return (res[eid] || []).map((x) => { if (x.a) a = x.a; return { t: Math.max(0, ((x.lu ?? x.lc ?? t0) - t0) / 60), s: x.s, a }; }); };
    const at = (list, t) => { let v = null; for (const x of list) { if (x.t <= t) v = x; else break; } return v; };
    const th = (r.thermos || []).map(ser), rts = r.rtEid && !(r.rtUse && r.rtUse.rt_show === false) ? ser(r.rtEid) : [], wins = (r.windows || []).map((e) => ({ e, list: ser(e), name: this._hass.states[e]?.attributes.friendly_name || "Fenster" })), mode = r.modeEid ? ser(r.modeEid) : [];
    const num2 = (v) => (typeof v === "number" ? v : Number(v)), ok = (v) => v != null && v !== "" && Number.isFinite(num2(v));
    const VK = ["valve_position", "pi_heating_demand", "valve_opening", "valve", "position"];
    const vs = (r.thermos || []).map((e, i) => { const src = this._vlvSrc(e); return src && src.e ? { l: ser(src.e), st: true } : { l: th[i], st: false }; });
    const vOf = (x, st) => { if (!x) return null; const v = st ? parseFloat(x.s) : (() => { const k = VK.find((k2) => typeof x.a[k2] === "number"); return k ? x.a[k] : NaN; })(); return isFinite(v) ? Math.max(0, Math.min(100, v)) : null; };
    const pts = []; let lastTemp = null, lastTh = null, lastRt = null, hasRt = false;
    for (let m = 0; m <= endMin; m += 5) {
      const ts = th.map((l) => at(l, m)).filter(Boolean), cs = ts.map((x) => x.a.current_temperature).filter(ok).map(num2);
      if (cs.length) lastTh = lastTemp = cs.reduce((a, b) => a + b, 0) / cs.length;
      const rv = at(rts, m); if (rv && ok(rv.s)) { lastRt = num2(rv.s); hasRt = true; } else if (rv) lastRt = null;
      if (lastRt != null) lastTemp = lastRt;
      const md = at(mode, m), paused = !!md && md.s === "heizung_pausiert";
      const tg = ts.filter((x) => x.s !== "off" && x.s !== "unavailable").map((x) => x.a.temperature).filter(ok).map(num2);
      const w = wins.find((x) => at(x.list, m)?.s === "on");
      const vv = vs.map((v) => vOf(at(v.l, m), v.st)).filter((x) => x != null), vlv = vv.length ? Math.round(vv.reduce((a, b) => a + b, 0) / vv.length) : null;
      if (lastTemp != null) pts.push({ t: m, temp: Math.round(lastTemp * 10) / 10, th: lastTh != null ? Math.round(lastTh * 10) / 10 : null, rs: lastRt != null, tgt: !paused && tg.length ? tg.reduce((a, b) => a + b, 0) / tg.length : null, paused, open: w ? w.name : null, vlv });
    }
    const intervals = (list, on) => { const out = []; let cur = null; for (const x of list) { if (on(x)) { if (!cur) cur = [x.t, endMin]; } else if (cur) { cur[1] = x.t; out.push(cur); cur = null; } } if (cur) out.push(cur); return out; };
    const pauses = intervals(mode, (x) => x.s === "heizung_pausiert").filter(([a, b]) => b > a);
    const opens = []; wins.forEach((w) => intervals(w.list, (x) => x.s === "on").forEach(([a, b]) => b > a && opens.push({ s: a, e: b, name: w.name })));
    opens.sort((a, b) => a.s - b.s);
    const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m) % 60).padStart(2, "0")}`, ev = [];
    for (const o of opens) {
      ev.push({ t: o.s, c: "#60a5fa", x: `${o.name} geöffnet`, y: "Offenes Fenster erkannt" });
      if (o.e < endMin || !(Date.now() - +end < 90000)) ev.push({ t: o.e, c: "#60a5fa", x: `${o.name} geschlossen`, y: `${Math.round(o.e - o.s)} Min. offen` });
    }
    for (const [a, b] of pauses) { ev.push({ t: a, c: "#f59e0b", x: "Heizung pausiert", y: "wegen offenem Fenster" }); if (b < endMin) ev.push({ t: b, c: "#34d399", x: "Heizung wieder aktiv", y: "Fenster geschlossen" }); }
    let prev = null;
    for (const p of pts) { if (p.tgt != null) { if (prev != null && Math.abs(p.tgt - prev) >= 0.25) ev.push({ t: p.t, c: "var(--teal)", x: `Solltemperatur ${num(p.tgt, 1)} °C`, y: "Heizplan oder Änderung am Thermostat" }); prev = p.tgt; } }
    ev.sort((a, b) => a.t - b.t).forEach((e) => (e.h = hh(e.t)));
    const temps = pts.map((p) => p.temp), pm = pauses.reduce((a, [x, y]) => a + (y - x), 0), openMin = opens.reduce((a, o) => a + (o.e - o.s), 0);
    const vl = pts.map((p) => p.vlv).filter((x) => x != null), hasVlv = vl.length > 0;
    return { pts, pauses, opens, ev, hasRt, hasVlv, vAvg: hasVlv ? vl.reduce((a, b) => a + b, 0) / vl.length : 0, vMax: hasVlv ? Math.max(...vl) : 0, vOpen: vl.filter((x) => x > 0).length * 5, end: endMin, pm, openMin, kwh: pm / 60 * (r.kw || 0), apk: r.apk || 0.1, fuel: r.fuel || "erdgas",
      avg: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : 0, min: temps.length ? Math.min(...temps) : 0, max: temps.length ? Math.max(...temps) : 0 };
  }
  _repHover(min) {
    const d = this._repData; if (!d || !d.pts.length) return;
    const sr = this.shadowRoot, g = this._repGeo, p = d.pts.reduce((a, q) => (Math.abs(q.t - min) < Math.abs(a.t - min) ? q : a), d.pts[0]);
    const x = g.x(p.t), y = g.y(p.temp), xl = sr.getElementById("rxl"), c = sr.getElementById("rxc"), tip = sr.getElementById("rtip");
    if (xl) { xl.setAttribute("x1", x); xl.setAttribute("x2", x); }
    if (c) { c.setAttribute("cx", x); c.setAttribute("cy", y); }
    const vx = sr.getElementById("rvxl"); if (vx) { vx.setAttribute("x1", x); vx.setAttribute("x2", x); }
    if (!tip) return;
    const hh = `${String(Math.floor(p.t / 60)).padStart(2, "0")}:${String(p.t % 60).padStart(2, "0")}`;
    tip.style.left = Math.min(Math.max(x / g.W * 100, 17), 83) + "%";
    tip.innerHTML = `${hh} Uhr<b>${num(p.temp, 1)} °C${d.hasRt && p.rs ? " Raum" : ""}</b>${d.hasRt && p.th != null ? `<div class="st" style="--c:#a78bfa"><i></i>Thermostat ${num(p.th, 1)} °C</div>` : ""}<div class="st" style="--c:${p.paused ? "#f59e0b" : "#34d399"}"><i></i>${p.paused ? "Heizung pausiert" : p.tgt != null ? "Ziel " + num(p.tgt, 1) + " °C" : "Thermostat aus"}</div>${d.hasVlv && p.vlv != null ? `<div class="st" style="--c:#fb923c"><i></i>Ventil ${num(p.vlv)} %</div>` : ""}${p.open ? `<div class="wo">${esc(p.open)} offen</div>` : ""}`;
  }
  /* Ventilöffnung als eigene Spur unter dem Temperaturverlauf (0–100 %), gleiche Zeitachse */
  _repVlv(d) {
    const g = this._repGeo; if (!g || !d.hasVlv) return "";
    const W = g.W, H = 74, T = 6, B = 6, ih = H - T - B, L = g.L, x = g.x, y = (v) => T + ih * (1 - v / 100);
    let s = `<svg class="rchart rvlv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventilöffnung"><defs><linearGradient id="rvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c" stop-opacity=".45"/><stop offset="1" stop-color="#fb923c" stop-opacity=".06"/></linearGradient></defs>`;
    for (const v of [0, 50, 100]) s += `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="var(--mut)">${v}%</text>`;
    let seg = [], segs = [];
    for (const p of d.pts) { if (p.vlv == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push(p); }
    if (seg.length) segs.push(seg);
    for (const sg of segs) {
      let path = "", py = null;
      sg.forEach((p, i) => { if (!i) path += `M${x(p.t).toFixed(1)} ${y(p.vlv).toFixed(1)} `; else { if (py !== p.vlv) path += `L${x(p.t).toFixed(1)} ${y(py).toFixed(1)} `; path += `L${x(p.t).toFixed(1)} ${y(p.vlv).toFixed(1)} `; } py = p.vlv; });
      const a = sg[0], z = sg[sg.length - 1];
      s += `<path d="${path} L${x(z.t)} ${y(0)} L${x(a.t)} ${y(0)} Z" fill="url(#rvg)"/><path d="${path}" fill="none" stroke="#fb923c" stroke-width="1.8" stroke-linejoin="round"/>`;
    }
    return s + `<line id="rvxl" x1="0" x2="0" y1="${T}" y2="${T + ih}" stroke="var(--mut)" opacity=".7"/></svg>`;
  }
  _repChart(d) {
    const cw = this.clientWidth || 390, avail = cw >= 720 ? Math.min(780, cw * 0.94) : cw, W = Math.max(300, Math.min(748, Math.floor(avail - 32))), H = W < 500 ? 250 : 300, L = 34, R = 10, T = 12, B = 26;
    const iw = W - L - R, ih = H - T - B, vals = d.pts.flatMap((p) => [p.temp, ...(p.tgt != null ? [p.tgt] : []), ...(d.hasRt && p.th != null ? [p.th] : [])]);
    let lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1); if (hi - lo < 6) { lo -= 2; hi += 2; }
    const x = (m) => L + iw * m / 1440, y = (v) => T + ih * (1 - (v - lo) / (hi - lo));
    this._repGeo = { W, x, y, L, iw };
    let s = `<svg class="rchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperaturverlauf"><defs><linearGradient id="rag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--teal)" stop-opacity=".34"/><stop offset="1" stop-color="var(--teal)" stop-opacity="0"/></linearGradient></defs>`;
    for (let v = Math.ceil(lo / 2) * 2; v <= hi; v += 2) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${v}°</text>`;
    for (const h of [0, 6, 12, 18, 24]) s += `<line x1="${x(h * 60)}" x2="${x(h * 60)}" y1="${T}" y2="${T + ih}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${x(h * 60)}" y="${H - 8}" text-anchor="${h === 0 ? "start" : h === 24 ? "end" : "middle"}" font-size="11" fill="var(--mut)">${String(h).padStart(2, "0")}:00</text>`;
    for (const [a, b] of d.pauses) s += `<rect x="${x(a)}" y="${T}" width="${Math.max(2, x(b) - x(a))}" height="${ih}" fill="#f59e0b" opacity=".16"/>`;
    let tp = "", open = false, py = null;
    for (const p of d.pts) {
      if (p.tgt == null) { open = false; py = null; continue; }
      if (!open) { tp += `M${x(p.t).toFixed(1)} ${y(p.tgt).toFixed(1)} `; open = true; }
      else { if (py !== p.tgt) tp += `L${x(p.t).toFixed(1)} ${y(py).toFixed(1)} `; tp += `L${x(p.t).toFixed(1)} ${y(p.tgt).toFixed(1)} `; }
      py = p.tgt;
    }
    if (tp) s += `<path d="${tp}" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-dasharray="5 4" opacity=".9"/>`;
    const line = d.pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.temp).toFixed(1)}`).join(" "), last = d.pts[d.pts.length - 1];
    if (d.hasRt) { const tl = d.pts.filter((p) => p.th != null).map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.th).toFixed(1)}`).join(" "); if (tl) s += `<path d="${tl}" fill="none" stroke="#a78bfa" stroke-width="1.8" stroke-linejoin="round" opacity=".95"/>`; }
    s += `<path d="${line} L${x(last.t)} ${T + ih} L${x(d.pts[0].t)} ${T + ih} Z" fill="url(#rag)"/><path d="${line}" fill="none" stroke="var(--teal)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const o of d.opens) { const p = d.pts.find((q) => q.t >= o.s) || last; s += `<circle cx="${x(o.s)}" cy="${y(p.temp)}" r="5" fill="var(--card)" stroke="#60a5fa" stroke-width="2.4"/>`; }
    s += `<line id="rxl" x1="0" x2="0" y1="${T}" y2="${T + ih}" stroke="var(--mut)" opacity=".7"/><circle id="rxc" r="5.5" cx="0" cy="0" fill="var(--card)" stroke="var(--teal)" stroke-width="2.4"/></svg>`;
    return s;
  }
  _repBody(r, m) {
    const days = this._repDays(), idx = days.findIndex((x) => x.iso === m.day), d = m.data;
    const head = `<div class="rdays">${days.map((x) => `<button class="rd ${x.iso === m.day ? "sel" : ""} ${x.today ? "today" : ""}" data-act="repday" data-d="${x.iso}" aria-label="${x.d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}"><small>${"SMDMDFS"[x.d.getDay()]}</small><b>${x.d.getDate()}</b></button>`).join("")}</div>`;
    const nav = `<div class="rnav"><button class="lnk" data-act="repnav" data-s="-1" ${idx <= 0 ? "disabled style=\"opacity:.4\"" : ""}>‹ Vorheriger Tag</button><button class="lnk" data-act="repnav" data-s="1" ${idx >= days.length - 1 ? "disabled style=\"opacity:.4\"" : ""}>Nächster Tag ›</button></div>`;
    this._repData = null;
    if (m.loading) return head + `<div class="rmsg">Verlauf wird geladen …</div>` + nav;
    if (m.error) return head + `<div class="rmsg">${esc(m.error)}</div>` + nav;
    if (!d || !d.pts.length) return head + `<div class="rmsg">Für diesen Tag liegen keine Verlaufsdaten vor.<br><span class="sm">Der Bericht nutzt den Verlauf (Recorder) von Home Assistant. Er reicht so weit zurück, wie dort Daten aufbewahrt werden.</span></div>` + nav;
    this._repData = d;
    const F = FUELS[d.fuel] || FUELS.erdgas, bar = []; let prev = null;
    for (const p of d.pts) { const k = p.paused ? "p" : "a"; if (prev && prev.k === k) prev.n += 5; else bar.push((prev = { k, n: 5 })); }
    return head + `<div class="rtiles">
        <div class="tile" style="--a:var(--teal)"><div class="t">${ic("thermo", 15)}Ø Temperatur</div><div class="v">${num(d.avg, 1)}<small>°C</small></div><div class="g">${num(d.min, 1)} – ${num(d.max, 1)} °C</div></div>
        <div class="tile" style="--a:#f59e0b"><div class="t">${ic("radiator", 15)}Pausiert</div><div class="v">${num(d.pm)}<small>Min.</small></div><div class="g">${ic("flame", 13)}~${num(d.kwh * d.apk, 2)} ${F.label.split(" ")[0]}</div></div>
        <div class="tile" style="--a:#60a5fa"><div class="t">${ic("windowOpen", 15)}Fenster offen</div><div class="v">${d.opens.length}<small>×</small></div><div class="g">${num(d.openMin)} Min. gesamt</div></div>
      </div>
      <div class="rleg"><span style="--c:var(--teal)"><i></i>${d.hasRt ? "Raum (Sensor)" : "Temperatur"}</span>${d.hasRt ? `<span style="--c:#a78bfa"><i></i>Thermostat</span>` : ""}<span style="--c:#7dd3fc"><i class="d"></i>Ziel (Thermostat)</span><span style="--c:#f59e0b"><i class="b"></i>Heizung pausiert</span><span style="--c:#60a5fa"><i class="o"></i>Fenster geöffnet</span>${d.hasVlv ? `<span style="--c:#fb923c"><i></i>Ventilöffnung</span>` : ""}</div>
      <div class="rwrap" id="rwrap">${this._repChart(d)}${d.hasVlv ? `<div class="rvh"><span>${ic("radiator", 13)}Ventilöffnung</span><small>Ø ${num(d.vAvg)} % · max. ${num(d.vMax)} % · ${d.vOpen >= 60 ? num(d.vOpen / 60, 1) + " Std." : num(d.vOpen) + " Min."} geöffnet</small></div>${this._repVlv(d)}` : ""}<div class="rtip" id="rtip"></div></div>
      <div class="rbar" aria-hidden="true">${bar.map((b) => `<i style="width:${b.n / 1440 * 100}%;background:${b.k === "p" ? "#f59e0b" : "#34d399"}"></i>`).join("")}</div>
      <div class="rleg" style="margin:6px 0 0"><span style="--c:#34d399"><i class="b" style="background:#34d399"></i>Heizung aktiv</span><span style="--c:#f59e0b"><i class="b" style="background:#f59e0b"></i>pausiert wegen Fenster</span></div>
      <div class="mut sm" style="margin:14px 0 2px"><b style="color:var(--primary-text-color)">Ereignisse</b></div>
      <div class="rev">${d.ev.length ? d.ev.map((e) => `<div style="--c:${e.c}"><time>${e.h}</time><i></i><span>${esc(e.x)}<small>${esc(e.y)}</small></span></div>`).join("") : `<div style="--c:var(--line)"><time></time><i></i><span>Keine Ereignisse an diesem Tag</span></div>`}</div>` + nav;
  }

  _isoDay(add = 0) { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  /* Anwesenheit ist geladen, wenn das Backend die vollständigen Einstellungen geschickt hat (nicht nur der Startwert { mode }) */
  _presOk() { const p = this._cfg.presence; return !!(p && "temp" in p && "people" in p); }
  /* Nur die geänderten Werte schicken (patch). Solange die Anwesenheit nicht geladen ist, wird nichts gespeichert, damit keine Grundwerte
     (16 °C, keine Home-Zone, keine Personen) die echten Einstellungen überschreiben. */
  _presSend(patch) {
    if (!this._presOk()) { this._toast("Anwesenheit wird noch geladen – bitte gleich noch einmal"); return false; }
    this._cfg.presence = { ...this._cfg.presence, ...patch };
    this._hass.callWS({ type: "fenster_heizung/set_presence", presence: patch })
      .then((r) => { this._cfg.presence = r; this._render(); })
      .catch(() => this._toast("Anwesenheit konnte nicht gespeichert werden"));
    return true;
  }
  _savePresence() {
    this._hass.callWS({ type: "fenster_heizung/set_presence", presence: this._cfg.presence })
      .then((r) => { this._cfg.presence = r; this._render(); })
      .catch(() => this._toast("Anwesenheit konnte nicht gespeichert werden"));
  }
  _presenceCard() {
    const p = this._pres(), h = this._hass, adm = this._admin();
    const persons = this._ortPersons().filter((x) => !p.persons.length || p.persons.includes(x.id)), zn = this._ort().own ? this._ort().zone : null;
    const days = p.to ? Math.max(0, Math.ceil((new Date(p.to + "T23:59:59") - new Date()) / 864e5)) : 0;
    const stat = p.mode === "vacation" && p.effective === "home"
      ? `<b>Urlaub geplant:</b> ${this._fmtD(p.from)} bis ${this._fmtD(p.to)} · Absenkung ${num(p.temp, 1)} °C`
      : p.mode === "vacation"
        ? `<b>Urlaub bis ${this._fmtD(p.to)}</b> (noch ${days} Tage) · Absenkung ${num(p.temp, 1)} °C${p.preheat ? ` · Vorheizen am Rückkehrtag ab ${p.preheat_time} Uhr` : ""}`
        : p.mode === "away" ? `<b>Abwesend:</b> Räume auf ${num(p.temp, 1)} °C abgesenkt. ${p.cal ? "Mit dem nächsten Termin im Kalender" : p.origin === "auto" ? "Bei Rückkehr einer Person" : "Nach dem Umschalten auf „Zu Hause“"} gilt wieder der Heizplan.${p.origin === "calendar" ? " (vom Kalender umgeschaltet)" : p.origin === "automation" ? " (von einer Automation umgeschaltet)" : ""}`
        : `<b>Zu Hause:</b> Alle Heizpläne laufen normal.${p.origin === "calendar" ? " Termin im Kalender läuft." : p.origin === "automation" ? " Von einer Automation umgeschaltet." : ""}${p.cal ? " Belegung nach Kalender ist an." : p.auto ? " Automatisch abwesend, wenn alle Personen " + p.away_after + " Min. unterwegs sind." : ""}`;
    return `<div class="card pres"><h2>${ic("home", 18)}Anwesenheit &amp; Urlaub</h2>
      <div class="seg3">${[["home", "home", "Zu Hause"], ["away", "door", "Abwesend"], ["vacation", "suitcase", "Urlaub"]].map(([k, i, l]) => `<button class="${p.mode === k ? "sel" : ""}" data-act="pm" data-k="${k}" ${adm ? "" : "disabled"}>${ic(i, 22)}${l}</button>`).join("")}</div>
      <div class="pstat">${stat}</div>
      ${persons.length ? `<div class="pers">${persons.map((s) => `<span class="per ${s.home ? "home" : ""}"><i></i>${esc(s.name)} · ${s.unavailable && !s.tr.length ? "keine Ortung" : s.home ? "zu Hause" : s.dist != null ? "unterwegs, " + this._ortFmtD(s.dist) : "unterwegs"}</span>`).join("")}</div>${zn ? `<div class="mut sm" style="margin-top:6px">Home-Zone ${zn.r} m · ${persons.filter((x) => x.home).length} von ${persons.length} zu Hause</div>` : ""}` : ""}
      ${adm ? `<div class="plnk"><button class="lnk" data-act="vac">${ic("suitcase", 16)}Urlaub planen</button><button class="lnk" data-act="pset">${ic("sliders", 16)}Einstellungen</button><button class="lnk" data-act="ortopen">${ic("pin", 16)}Personen &amp; Standort</button></div>` : ""}</div>`;
  }

  _planBox(r) {
    const p0 = this._cfg.plans[r.id] || { enabled: false, entries: [] }, p = { ...p0, enabled: r.planOn ?? p0.enabled }, pts = points(p.entries), adm = this._admin();
    const btn = adm ? `<button class="ibtn" data-act="plan" data-id="${esc(r.id)}" aria-label="Heizplan bearbeiten">${ic("pencil", 17)}</button>` : "";
    if (!pts.length) return `<div class="plan"><div class="ph"><span class="pt">${ic("plan", 18)}Heizplan</span><span class="pill gray">nicht eingerichtet</span></div>${adm ? `<button class="lnk" data-act="plan" data-id="${esc(r.id)}">${ic("plus", 16)}Heizplan einrichten</button>` : ""}</div>`;
    const now = nowMin(), today = Math.floor(now / 1440), cur = at(pts, now), nx = nextPt(pts, now), nw = nx.w % 10080, nd = Math.floor(nw / 1440);
    const when = nd === today && nx.w > now ? "heute" : nd === (today + 1) % 7 ? "morgen" : DAYS[nd];
    return `<div class="plan ${p.enabled && !this._away() && !this._sum().active ? "" : "off"}"><div class="ph"><span class="pt">${ic("plan", 18)}Heizplan</span><span class="pill ${p.enabled ? "green" : "gray"}">${p.enabled ? "aktiv" : "aus"}</span>${btn}</div>
      <div class="pnow">Jetzt <b>${num(cur, 1)} °C</b> · ab ${when} ${fmtT(nw % 1440)} Uhr <b>${num(nx.t, 1)} °C</b></div>${bar(pts, today, now)}</div>`;
  }

  _ph(r) { const u = (this._cfg.layout.photos || {})[r.id]; return u ? { c: " hph", s: ` style="--ph:url('${esc(u)}')"` } : { c: "", s: "" }; }
  _out() {
    const c = this._wxCfg(), st = this._hass.states, wid = c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather."));
    const w = wid ? st[wid] : null, o = c.outdoor ? st[c.outdoor] : null;
    const ov = o && isFinite(parseFloat(o.state)) ? parseFloat(o.state) : null, wv = w && w.attributes.temperature != null ? Number(w.attributes.temperature) : null;
    return { t: ov ?? wv, rh: w && w.attributes.humidity != null ? Number(w.attributes.humidity) : null, w: w ? w.state : null };
  }
  _sum() {
    const g = (this._gen || {}).summer || { mode: "auto", temp: 18, days: 3 }, o = this._out();
    const on = this._st && typeof this._st.summer === "boolean" ? this._st.summer : g.mode === "on" || (g.mode === "auto" && o.t != null && o.t >= Number(g.temp));
    return { ...g, active: on, out: o.t };
  }
  _wxAdj(r) {
    const g = (this._gen || {}).wxadj;
    if (!g || !g.on || (r && r.wxOff) || this._away() || this._sum().active) return null;
    if (this._st && this._st.delta !== undefined) { const d = Number(this._st.delta) || 0; return d ? { d, fr: d > 0, why: this._st.why || "" } : null; }
    const o = this._out(); if (o.t == null) return null;
    if (o.t <= g.frost) return { d: Number(g.up), fr: true, why: `Frost, ${num(o.t, 1)} °C draußen` };
    const sun = o.w === "sunny";
    if (o.t >= g.mild || (sun && o.t >= g.mild - 5)) return { d: -Number(g.down), fr: false, why: `${sun ? "Sonne" : "mild"}, ${num(o.t, 1)} °C draußen` };
    return null;
  }
  _wxaNote(r) {
    const a = this._wxAdj(r); if (!a || !a.d) return "";
    return `<div class="pnote wxa ${a.fr ? "fr" : ""}">${ic(a.fr ? "snow" : "sun", 16)}Wetter-Anpassung: Ziel ${a.d > 0 ? "+" : "−"}${num(Math.abs(a.d), 1)} °C (${a.why})</div>`;
  }
  _learnFor(id) {
    if (this._learn[id] !== undefined) return this._learn[id];
    this._learn[id] = null;
    this._hass.callWS({ type: "fenster_heizung/get_learning", entry_id: id }).then((d) => { this._learn[id] = d || false; if (this._modal && this._modal.type === "rep" && this._modal.id === id) this._renderModal(); }).catch(() => { this._learn[id] = false; });
    return null;
  }
  _learnBox(r) {
    const d = this._learnFor(r.id);
    if (d === null) return "";
    if (!d) return `<div class="learn"><div class="lt">${ic("clock", 16)}Aufheizzeit</div><div class="mut sm">Noch nicht genug Daten. Nach ein paar Aufheizphasen erscheint hier die gelernte Zeit.</div></div>`;
    const fmt = (h) => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} Min.` : `${m} Min.`; };
    const t = fmt(4 / d.rate), mx = Math.max(...d.bands.map((b) => b.min_per_k));
    return `<div class="learn"><div class="lt">${ic("clock", 16)}Aufheizzeit<em>gelernt aus ${d.days} Tagen · ${d.samples} Aufheizphasen</em></div>
      <div class="lbig"><b>${t}</b><span>von 17 auf 21 °C, etwa ${num(d.rate, 1)} K pro Stunde</span></div>
      ${d.bands.map((b) => `<div class="lrow"><span>${esc(b.label)}</span><div class="lbar"><i style="width:${Math.round((b.min_per_k / mx) * 100)}%"></i></div><b>${b.min_per_k} Min./K</b><small>${b.n}×</small></div>`).join("")}
      <div class="lhint">${ic("info", 14)}Tipp: Lege Heizplan-Einträge etwa ${t} früher, damit der Raum pünktlich warm ist. Bei Frost dauert es länger.</div></div>`;
  }
  _airData(r) {
    const h = this._hass, he = !r.airOff && r.humEid && h.states[r.humEid]; if (!he) return null;
    const rh = parseFloat(he.state), t = this._rt(r, "dew").t;
    if (!isFinite(rh) || t == null) return null;
    const o = this._out(), c = airCalc(Number(t), rh, o.t, o.rh);
    const open = (r.windows || []).map((e) => h.states[e]).filter((w) => w && ["on", "open"].includes(w.state));
    const since = open.length ? Math.min(...open.map((w) => new Date(w.last_changed || Date.now()).getTime())) : 0;
    return { rh, t: Number(t), ...c, o, open: open.length, since, need: ventMin(o.t) };
  }
  _airMsg(a) {
    if (a.open) { const c = cdown(a.since, a.need); return `<div class="airmsg ${c.left <= 0 ? "done" : "green"}" data-since="${a.since}" data-need="${a.need}">${ic("windy", 16)}<div><b>Lüften läuft</b> · <span data-cd>${c.txt}</span><div class="pr"><i data-bar style="width:${c.pct}%"></i></div></div></div>`; }
    const dry = a.dry ? "" : " Draußen ist die Luft gerade feuchter, Lüften bringt wenig. Besser etwas wärmer heizen oder entfeuchten.";
    if (a.lvl === 2) return `<div class="airmsg red">${ic("alert", 16)}<div><b>Schimmelgefahr an kalten Wänden</b> (ca. ${num(a.rs)} % Wandfeuchte). ${a.dry ? `Jetzt ca. ${a.need} Min. stoßlüften und Möbel von Außenwänden abrücken.` : dry.trim()}</div></div>`;
    if (a.lvl === 1 || a.rh >= 60) return `<div class="airmsg amber">${ic("drop", 16)}<div><b>Luft ist feucht</b>${a.dry ? `: bald ca. ${a.need} Min. stoßlüften.` : "."}${a.dry ? "" : dry}</div></div>`;
    return `<div class="airmsg green">${ic("check", 16)}<div><b>Raumluft in Ordnung</b>, kein Lüftungsbedarf.</div></div>`;
  }
  _airBox(r) {
    const a = this._airData(r); if (!a) return this._airLiteBox(r);
    const [ml, mc] = MOLD[a.lvl], hc = a.rh >= 70 ? "red" : a.rh >= 60 ? "amber" : "green";
    return `<div class="air"><div class="ac ${hc}"><div class="t">${ic("drop", 13)}Luftfeuchte</div><div class="v">${num(a.rh)} %</div><div class="gauge"><i style="width:${Math.min(100, a.rh)}%"></i></div></div>
      <div class="ac slate"><div class="t">${ic("thermo", 13)}Taupunkt</div><div class="v">${num(a.td, 1)} °C</div><div class="s">Wand ${num(a.ts, 1)} °C</div></div>
      <div class="ac ${mc}"><div class="t">${ic("alert", 13)}Schimmel</div><div class="v">${ml}</div><div class="s">${num(a.rs)} % Wand</div></div></div>${this._airMsg(a)}`;
  }
  _rate(k) {
    const p = this._pv();
    if (p[k + "_mode"] === "entity" && p[k + "_sensor"]) {
      const s = this._hass.states[p[k + "_sensor"]], v = s ? parseFloat(String(s.state).replace(",", ".")) : NaN;
      if (isFinite(v) && v >= 0) {
        const u = String((s.attributes || {}).unit_of_measurement || "").toLowerCase();
        return /ct|cent/.test(u) ? v : /€|eur/.test(u) || v < 5 ? v * 100 : v;
      }
    }
    return Number(p[k]) || 0;
  }
  _price() { return this._rate("price"); }
  _feed() { return this._rate("feed"); }
  _pv() { return { ...PVDEF, ...((this._gen || {}).pv || {}) }; }
  _htrRooms() { return this._collect(true).filter((r) => r.htr).sort((a, b) => (a.htr.prio || 9) - (b.htr.prio || 9)); }
  _htrTotal() { return this._htrRooms().reduce((a, r) => a + (Number(r.htr.watt_now) || 0), 0); }
  _pvNow() {
    const p = this._pv(), st = p.sensor && this._hass.states[p.sensor]; if (!st) return null;
    let v = parseFloat(st.state); if (!isFinite(v)) return null;
    if (st.attributes.unit_of_measurement === "kW") v *= 1000;
    if (p.sign === "import") v = -v;
    return Math.max(0, v) + this._htrTotal();   // Leistung der Heizer wird hinzugerechnet
  }
  _soc() { return this._enSocAll(); }  /* Hausakku: mehrere Speicher zusammen, nach Kapazität gewichtet */
  _soc1() { const p = this._pv(), st = p.soc_sensor && this._hass.states[p.soc_sensor], v = st && parseFloat(st.state); return isFinite(v) ? v : null; }
  _pvChip() { if (!this._htrRooms().length) return ""; const w = this._pvNow(); return w == null ? "" : `<span class="chip">${ic("bolt", 16)}PV-Überschuss ${wfmt(w)}</span>`; }
  _htrBox(r) {
    const h = r.htr; if (!h) return "";
    const [, c] = HTR[h.status] || HTR.aus, on = htrOn(h), share = h.heute_kwh > 0 ? Math.round((h.heute_pv_kwh / h.heute_kwh) * 100) : null, many = stepsOf(h).length > 1;
    const head = on ? `${many ? `Stufe ${h.stufe} von ${stepsOf(h).length} · ` : ""}${h.status === "frost" ? "Zuheizen bei Frost (Netzstrom) · " : many ? "" : "Heizt mit PV-Überschuss · "}${wfmt(h.watt_now)}` : this._htrLab(h);
    return `<div class="htr ${c}${h.status === "frost" ? " frun" : ""}"><div class="htrh"><span class="htri">${ic("bolt", 18)}</span><div class="htrt"><b>Elektroheizer</b><span>${head}</span></div>
      <button class="why" data-act="hrep" data-id="${esc(r.id)}" aria-label="Heizer-Bericht">${ic("chart", 13)}Bericht</button>${r.htrSw ? `<button class="sw ${r.htrOn ? "on" : ""}" data-act="sw" data-sw="${esc(r.htrSw)}" aria-pressed="${!!r.htrOn}" aria-label="Elektroheizer ein oder aus"></button>` : ""}</div>
      ${this._stepBar(h)}${htrFrost(h) ? this._htrFrostMeta(h, share) : `<div class="htrm"><span>${num(h.heute_kwh, 1)} kWh heute${share != null ? ` · ${share} % PV` : ""}</span><span>${hmin(h.heute_min)} Laufzeit</span><span>Ziel ${num(h.ziel, 1)} °C</span></div>`}${this._htrKeep(h) ? `<div class="htrn">${ic("check", 13)}Bei Frost bleiben die Heizkörper an</div>` : h.modus !== "frost" && h.thermo_aus ? (on ? `<div class="htrn">${ic("check", 13)}Thermostat ist aus, solange der Heizer läuft</div>` : `<div class="htrn mut">${ic("clock", 13)}Thermostat regelt, bis der Heizer startet</div>`) : ""}</div>`;
  }
  _presetRows(d, st, row) {
    const e = st[d.htr_entity]; if (!d.htr_entity || !d.htr_entity.startsWith("climate.") || !e) return "";
    const pm = (e.attributes.preset_modes || []).filter((x) => x !== "none"), steps = parseSteps(d.htr_steps).length ? parseSteps(d.htr_steps) : [Number(d.htr_watt) || 0];
    const guess = pm.filter((x) => /^[A-Za-z]*\d+$/.test(x)), cur = (i) => (d.htr_presets && d.htr_presets[i]) || guess[i] || "";
    return `<div class="lsec" style="margin-top:6px">${ic("sliders", 15)}Stufen am Gerät</div>
      <div class="mut sm" style="margin:0 0 6px">Einschalten: Modus Heizen mit der gewählten Voreinstellung. Ausschalten: Modus Aus. Beim Stufenwechsel ändert sich nur die Voreinstellung.</div>
      ${steps.map((w, i) => row(`Stufe ${i + 1} · ${wfmt(w)}`, "", `<select class="osel" data-f="hpre" data-i="${i}"><option value="">– keine –</option>${pm.map((x) => `<option ${cur(i) === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`)).join("")}
      ${row("Zieltemperatur am Gerät", "Das Gerät hat ein eigenes Thermostat (aktuell " + num(e.attributes.temperature, 0) + " °C). Es würde sonst vorzeitig abschalten.", this._seg2(d, "htr_devtemp", [["max", "Auf " + num(e.attributes.max_temp || 35) + " °C"], ["keep", "Unverändert"]]))}`;
  }
  _seg2(d, k, opts) { return `<div class="seg oseg">${opts.map(([v, l]) => `<button class="${d[k] === v ? "sel" : ""}" data-act="oset" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div>`; }
  _stepScale(h) {
    if (h.modus === "frost") return "";
    const st = stepsOf(h), p = this._pv(); let av = this._pvNow(); if (av != null) av = Math.max(0, av - this._htrRooms().filter((x) => x.htr !== h && (x.htr.prio || 9) < (h.prio || 9)).reduce((a, x) => a + (Number(x.htr.watt_now) || 0), 0)); if (av == null || h.status === "warm" || h.status === "aus" || h.status === "zeit") return "";
    const th = st.map((w) => w + p.reserve), max = Math.max(av, th[th.length - 1]) * 1.05, pc = (w) => Math.min(100, (w / max) * 100);
    const i = h.status === "pv" ? (h.stufe || 1) - 1 : -1, auto = h.auto !== "off";
    const up = i >= 0 && th[i + 1] != null ? th[i + 1] : null, hint = !auto ? `Feste Vorgabe: läuft nur auf der höchsten Stufe, ab ${wfmt(th[th.length - 1])}.` : i < 0 ? "" : `Regelt automatisch: ${up != null ? `ab ${wfmt(up)} Stufe ${i + 2}, ` : "höchste Stufe erreicht, "}unter ${wfmt(th[i])} ${i > 0 ? "Stufe " + i : "aus"}.`;
    return `<div class="stsc" aria-label="Überschuss im Verhältnis zu den Stufen"><div class="stbar"><i style="width:${pc(av)}%"></i>${th.map((w, k) => `<u style="left:${pc(w)}%" class="${av >= w ? "ok" : ""}"><b>${k + 1}</b></u>`).join("")}</div><div class="stlb"><span>Für diesen Heizer frei: ${wfmt(av)}</span></div></div>${hint ? `<div class="htrn">${ic("bolt", 13)}${hint}</div>` : ""}`;
  }
  _stepBar(h) {
    const st = stepsOf(h), p = this._pv();
    return `${st.length > 1 ? `<div class="stp">${st.map((w, i) => `<span class="${htrOn(h) && h.stufe === i + 1 ? "on" : ""}"><b>${i + 1}</b>${wfmt(w)}${h.presets && h.presets[i] ? `<small>${esc(h.presets[i])}</small>` : ""}</span>`).join("")}</div>` : ""}${this._stepScale(h)}${h.status === "wartet" ? `<div class="htrn mut">${ic("bolt", 13)}Startet ab ${wfmt(st[0] + p.reserve)} Überschuss (Stufe 1 plus ${wfmt(p.reserve)} Reserve)</div>` : ""}`;
  }
  _htrChip(r) {
    const h = r.htr; if (!h) return "";
    const [lab, c] = HTR[h.status] || HTR.aus;
    return `<span class="achip ${c}">${ic("bolt", 12)}${htrOn(h) ? (stepsOf(h).length > 1 ? "Stufe " + h.stufe + " · " : h.status === "frost" ? "Frost-Heizer " : "PV-Heizer ") + wfmt(h.watt_now) : lab}</span>`;
  }
  _pvBlock() {
    const rs = this._htrRooms(); if (!rs.length) return "";
    const p = this._pv(), w = this._pvNow(), tot = this._htrTotal(), soc = this._soc();
    const kwh = rs.reduce((a, r) => a + (Number(r.htr.heute_kwh) || 0), 0), pvk = rs.reduce((a, r) => a + (Number(r.htr.heute_pv_kwh) || 0), 0);
    const share = kwh > 0 ? Math.round((pvk / kwh) * 100) : 0, gain = (pvk * Math.max(0, this._price() - this._feed())) / 100, cap = Math.max(w ?? 0, tot, 1);
    const seg = rs.filter((r) => r.htr.watt_now > 0).map((r) => `<i style="width:${(r.htr.watt_now / cap) * 100}%;background:${r.color}" title="${esc(r.name)} ${wfmt(r.htr.watt_now)}"></i>`).join("");
    const rk = this._rkOn(), anyFr = rs.some((r) => htrFrost(r.htr)), onlyFr = rs.every((r) => r.htr.modus === "frost"), cost = rs.reduce((a, r) => a + (Number(r.htr.heute_kosten) || 0), 0);
    return `<div class="card pvb${rk ? " rk2pvb" : ""}"><div class="pvh"><span class="pt">${rk ? this._gx("heater", 30, { stage: rs.some((r) => r.htr.watt_now > 0) ? 2 : 0, on: rs.some((r) => r.htr.watt_now > 0) }) : ic("bolt", 18)}${anyFr ? "Elektroheizer" : "PV-Heizer"}</span><button class="lnk" data-act="hrepall">${ic("chart", 15)}Bericht</button></div>
      ${w == null ? (onlyFr ? "" : `<div class="mut sm">Noch kein PV-Sensor gewählt. <button class="lnk" data-act="n2hw" data-k="en">Im Haus wählen</button></div>`) : `<div class="pvbig"><b>${wfmt(w)}</b><span>PV-Überschuss${soc != null ? ` · Batterie ${num(soc)} %${p.soc_min ? ` (ab ${num(p.soc_min)} % für Heizer)` : ""}` : ""}</span></div>
      <div class="pvbar">${seg}</div><div class="pvlg"><span>${wfmt(tot)} an Heizer verteilt</span><span>${wfmt(Math.max(0, w - tot))} frei</span></div>`}
      <div class="pvrows">${rs.map((r) => { const h = r.htr, [lab, c] = HTR[h.status] || HTR.aus; return `<div class="pvr">${rk ? this._rkMiniById(r.id, "pvm") : `<i style="background:${r.color}"></i>`}<b>${esc(r.name)}${rk && stepsOf(h).length > 1 ? `<span class="rk2stp pv">${stepsOf(h).map((x, i) => `<i class="${htrOn(h) && h.watt_now > 0 && h.stufe >= i + 1 ? "on" : ""}"></i>`).join("")}</span>` : ""}</b><span class="pill ${c}">${lab}</span><em>${h.watt_now > 0 ? (stepsOf(h).length > 1 ? `St. ${h.stufe}/${stepsOf(h).length} · ` : "") + wfmt(h.watt_now) : "bis " + wfmt(stepsOf(h).slice(-1)[0])}</em></div>`; }).join("")}</div>
      <div class="pvt"><div><b>${num(kwh, 1)} kWh</b><span>Heizer heute</span></div>${onlyFr ? `<div><b>${num(Math.max(0, kwh - pvk), 1)} kWh</b><span>aus dem Netz</span></div><div><b>${num(cost, 2)} €</b><span>Netzstrom heute</span></div>` : `<div><b>${share} %</b><span>aus PV-Überschuss</span></div><div><b>≈ ${num(gain, 2)} €</b><span>Vorteil heute</span></div>`}</div></div>`;
  }
  _airLite(r) {
    if (r.airOff || r.humEid) return null;
    const h = this._hass, t = this._rt(r, "dew").t;
    if (t == null) return null;
    const o = this._out(), ts = o.t == null ? Number(t) - 4 : o.t + 0.7 * (Number(t) - o.t), crit = Math.min(100, (80 * esat(Number(t))) / esat(ts));
    const wins = (r.windows || []).map((e) => h.states[e]).filter(Boolean), open = wins.filter((w) => ["on", "open"].includes(w.state));
    const since = open.length ? Math.min(...open.map((w) => new Date(w.last_changed || Date.now()).getTime())) : 0;
    const last = open.length ? Date.now() : (r.lastAir || this._airHistFor(r) || 0);
    const hrs = last ? (Date.now() - last) / 3600000 : null, every = r.airEvery == null ? 8 : r.airEvery;
    return { t: Number(t), ts, crit, open: open.length, since, need: ventMin(o.t), hrs, every, due: every > 0 && hrs != null && hrs >= every, estimated: o.t == null };
  }
  _airHistFor(r) {
    const hist = (this._airHist = this._airHist || {}), c = hist[r.id];
    if (c !== undefined) return c;   // gefunden (ms) oder 0 = nichts im Verlauf
    hist[r.id] = 0;
    const ids = r.windows || []; if (!ids.length) return 0;
    const end = new Date(), start = new Date(+end - 9 * 864e5);
    this._hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ids, include_start_time_state: true, significant_changes_only: false, minimal_response: true, no_attributes: true }).then((res) => {
      let best = 0;
      for (const id of ids) { let prev = null; for (const x of (res && res[id]) || []) { const on = ["on", "open"].includes(x.s); const t = (x.lu ?? x.lc ?? 0) * 1000; if (prev && !on && t > best) best = t; prev = on; } }
      hist[r.id] = best; if (best) this._render();
    }).catch(() => {});
    return 0;
  }
  _ago(h) { return h == null ? "unbekannt" : h < 1 ? (h * 60 < 2 ? "gerade eben" : `vor ${Math.round(h * 60)} Min.`) : h < 48 ? `vor ${Math.round(h)} Std.` : `vor ${Math.round(h / 24)} Tagen`; }
  _airLiteBox(r) {
    const a = this._airLite(r); if (!a) return "";
    const cc = a.crit < 60 ? "amber" : "slate", adm = this._admin();
    let msg;
    if (a.open) { const c = cdown(a.since, a.need); msg = `<div class="airmsg ${c.left <= 0 ? "done" : "green"}" data-since="${a.since}" data-need="${a.need}">${ic("windy", 16)}<div><b>Lüften läuft</b> · <span data-cd>${c.txt}</span><div class="pr"><i data-bar style="width:${c.pct}%"></i></div></div></div>`; }
    else if (a.due) msg = `<div class="airmsg amber">${ic("windy", 16)}<div><b>Länger nicht gelüftet</b> (${this._ago(a.hrs)}). Jetzt ca. ${a.need} Min. stoßlüften.</div></div>`;
    else if (a.crit < 60) msg = `<div class="airmsg amber">${ic("alert", 16)}<div><b>Kalte Wände:</b> halte die Luftfeuchte unter ${num(Math.floor(a.crit))} %. Ohne Sensor kann die Karte sie nicht messen.</div></div>`;
    else msg = `<div class="airmsg green">${ic("check", 16)}<div><b>Kein Lüftungsbedarf erkannt</b>, zuletzt gelüftet ${this._ago(a.hrs)}</div></div>`;
    return `<div class="air"><div class="ac ${a.due ? "amber" : "green"}"><div class="t">${ic("windy", 13)}Gelüftet</div><div class="v">${a.open ? "jetzt" : a.hrs == null ? "unbekannt" : this._ago(a.hrs).replace("vor ", "")}</div><div class="s">${a.every > 0 ? `Erinnern: ${a.every}&nbsp;Std.` : "ohne Erinnerung"}</div></div>
      <div class="ac slate"><div class="t">${ic("thermo", 13)}Wand</div><div class="v">${num(a.ts, 1)}&nbsp;°C</div><div class="s">${a.estimated ? "grob geschätzt" : "Außenwand"}</div></div>
      <div class="ac ${cc}"><div class="t">${ic("drop", 13)}Kritisch ab</div><div class="v">${a.crit >= 90 ? "&gt;&nbsp;90" : num(Math.floor(a.crit))}&nbsp;%</div><div class="s">an der Wand</div></div></div>${msg}
      ${adm ? `<button class="lnk" data-act="airsetup" data-id="${esc(r.id)}">${ic("drop", 15)}Luftfeuchte-Sensor wählen für genaue Warnung</button>` : ""}`;
  }
  _airLiteChip(r) {
    const a = this._airLite(r); if (!a) return "";
    if (a.open) { const c = cdown(a.since, a.need); return `<span class="achip green" data-since="${a.since}" data-need="${a.need}">${ic("windy", 12)}<span data-cd>${c.txt}</span></span>`; }
    return `<span class="achip ${a.due ? "amber" : "slate"}">${ic("windy", 12)}Gelüftet ${this._ago(a.hrs)}</span>`;
  }
  _airChip(r) {
    const a = this._airData(r); if (!a) return this._airLiteChip(r);
    if (a.open) { const c = cdown(a.since, a.need); return `<span class="achip green" data-since="${a.since}" data-need="${a.need}">${ic("windy", 12)}<span data-cd>${c.txt}</span></span>`; }
    const [ml, mc] = MOLD[a.lvl]; return `<span class="achip ${mc}">${ic("drop", 12)}${num(a.rh)} % · Schimmel ${ml}</span>`;
  }
  _acc() { const a = this._cfg.layout.accent; return HEX.test(a || "") ? a : DEF_ACC; }
  _applyLook() { const a = this._acc(); this.style.setProperty("--teal", a); this.style.setProperty("--on-acc", onColor(a)); }
  /* ---------------- Kopfkarten-Hintergrund ---------------- */
  _heroCfg() { const h = this._cfg.layout.hero || {}; return { mode: ["time", "season", "weather"].includes(h.mode) ? h.mode : "standard", own: h.own && typeof h.own === "object" ? h.own : {} }; }
  _sunPhase() {
    const s = (this._hass.states || {})["sun.sun"];
    if (s) { const el = Number(s.attributes.elevation); if (isFinite(el)) return el < -4 ? "night" : el <= 8 ? (s.attributes.rising ? "sunrise" : "sunset") : "day"; return s.state === "below_horizon" ? "night" : "day"; }
    const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h < 5.5 || h >= 21 ? "night" : h < 8 ? "sunrise" : h < 18 ? "day" : "sunset";
  }
  _season() {
    const m = new Date().getMonth(), lat = this._hass.config && Number(this._hass.config.latitude), n = m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3, order = ["spring", "summer", "autumn", "winter"];
    return order[isFinite(lat) && lat < 0 ? (n + 2) % 4 : n];
  }
  _wxSlot() {
    const c = this._wxCfg(), st = this._hass.states, wid = c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather.")), night = this._sunPhase() === "night";
    if (!wid) return night ? "clear-night" : "sunny";
    const map = { sunny: "sunny", "clear-night": "clear-night", partlycloudy: "partlycloudy", cloudy: "cloudy", rainy: "rainy", pouring: "pouring", snowy: "snowy", "snowy-rainy": "snowy", hail: "snowy", fog: "fog", lightning: "lightning", "lightning-rainy": "lightning", windy: "cloudy", "windy-variant": "cloudy", exceptional: "cloudy" };
    let k = map[st[wid].state] || "cloudy"; if (k === "sunny" && night) k = "clear-night"; if (k === "clear-night" && !night) k = "sunny"; return k;
  }
  _heroSlot(mode) { return mode === "time" ? this._sunPhase() : mode === "season" ? this._season() : this._wxSlot(); }
  _heroBg() {
    const c = this._heroCfg(); if (c.mode === "standard") return "";
    const slot = this._heroSlot(c.mode), own = c.own[c.mode + ":" + slot];
    return own && /^data:image\//.test(own) ? `<div class="hbg hph" style="background-image:url('${esc(own)}')"></div>` : this._heroSvg(c.mode, slot, "h", this._sunPhase() === "night");
  }
  _heroSvg(mode, slot, p, night) {
    night = !!night && mode === "weather" && slot !== "clear-night";
    let seed = 11; const R = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296, f = (n) => Math.round(n * 10) / 10;
    const mix = (hex, t) => { const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), b = [5, 10, 28]; return "#" + a.map((v, i) => Math.round(v * (1 - t) + b[i] * t).toString(16).padStart(2, "0")).join(""); };
    const grad = (st) => `<defs><linearGradient id="${p}g" x1="0" y1="0" x2="0" y2="1">${st.map(([o, col]) => `<stop offset="${o}" stop-color="${night ? mix(col, 0.62) : col}"/>`).join("")}</linearGradient></defs><rect width="400" height="200" fill="url(#${p}g)"/>`;
    const stars = (n) => Array.from({ length: n }, () => `<circle cx="${f(R() * 400)}" cy="${f(R() * 115)}" r="${f(0.5 + R() * 1)}" fill="#fff" opacity="${f(0.35 + R() * 0.6)}"/>`).join("");
    const hills = (c1, c2, y = 150) => `<path d="M0 ${y}C60 ${y - 30} 120 ${y - 24} 190 ${y - 8}S330 ${y - 34} 400 ${y - 12}V200H0Z" fill="${c1}"/><path d="M0 ${y + 22}C80 ${y + 4} 150 ${y + 12} 230 ${y + 20}S350 ${y + 6} 400 ${y + 16}V200H0Z" fill="${c2}"/>`;
    const sun = (x, y, r, col, glow) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="${glow}" opacity=".18"/><circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="${glow}" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`;
    const moon = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="#cfd8ff" opacity=".12"/><mask id="${p}m"><rect width="400" height="200" fill="#fff"/><circle cx="${x + r * 0.5}" cy="${y - r * 0.25}" r="${r * 0.92}" fill="#000"/></mask><circle cx="${x}" cy="${y}" r="${r}" fill="#f4f1d8" mask="url(#${p}m)"/>`;
    const cloud = (x, y, s, op, col) => `<g opacity="${op}" fill="${col}" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="36" ry="12"/><ellipse cx="-17" cy="-9" rx="19" ry="13"/><ellipse cx="11" cy="-14" rx="23" ry="16"/></g>`;
    const rain = (n, len, op) => Array.from({ length: n }, () => { const x = f(R() * 420), y = f(R() * 190); return `<path d="M${x} ${y}l-4 ${len}" stroke="#cfe6ff" stroke-width="1.2" opacity="${op}" stroke-linecap="round"/>`; }).join("");
    const snow = (n, c) => Array.from({ length: n }, () => `<circle cx="${f(R() * 400)}" cy="${f(R() * 190)}" r="${f(0.8 + R() * 1.9)}" fill="${c || "#fff"}" opacity="${f(0.5 + R() * 0.5)}"/>`).join("");
    const fog = () => [40, 78, 112, 146].map((y, i) => `<rect x="${i % 2 ? -30 : 20}" y="${y}" width="420" height="22" rx="11" fill="#e8eef2" opacity="${f(0.16 + i * 0.05)}"/>`).join("");
    const leaves = (n) => Array.from({ length: n }, () => `<ellipse cx="${f(R() * 400)}" cy="${f(R() * 190)}" rx="${f(3 + R() * 3)}" ry="${f(1.8 + R() * 1.6)}" fill="${["#e0451f", "#f08a1f", "#f4c430", "#b5471d"][Math.floor(R() * 4)]}" opacity=".85" transform="rotate(${Math.round(R() * 180)} ${f(R() * 400)} ${f(R() * 190)})"/>`).join("");
    const petals = (n) => Array.from({ length: n }, () => `<circle cx="${f(R() * 400)}" cy="${f(R() * 190)}" r="${f(1.6 + R() * 2)}" fill="${["#ffd1e3", "#fff", "#ffb6d2"][Math.floor(R() * 3)]}" opacity=".85"/>`).join("");
    const bolt = (x, y) => `<polygon points="${x},${y} ${x - 14},${y + 34} ${x - 3},${y + 34} ${x - 10},${y + 62} ${x + 16},${y + 24} ${x + 4},${y + 24} ${x + 12},${y}" fill="#fff6b0" opacity=".95"/><polygon points="${x},${y} ${x - 14},${y + 34} ${x - 3},${y + 34} ${x - 10},${y + 62} ${x + 16},${y + 24} ${x + 4},${y + 24} ${x + 12},${y}" fill="#fff6b0" opacity=".25" transform="scale(1.4)" transform-origin="${x} ${y}"/>`;
    const cl = (op, col, pts) => pts.map(([x, y, s]) => cloud(x, y, s, op, col)).join("");
    let b = "";
    if (mode === "time") {
      if (slot === "night") b = grad([[0, "#050a1c"], [0.6, "#14214a"], [1, "#2a2f66"]]) + stars(70) + moon(310, 48, 18) + hills("#0a1230", "#070d24", 160);
      else if (slot === "sunrise") b = grad([[0, "#27255e"], [0.45, "#8a4a86"], [0.75, "#f08a6a"], [1, "#fbd38a"]]) + sun(300, 152, 22, "#fff3c0", "#ffd27a") + hills("#3a2a52", "#241a3c", 152);
      else if (slot === "sunset") b = grad([[0, "#1c2a60"], [0.4, "#75397c"], [0.75, "#e5604b"], [1, "#fbab5c"]]) + sun(110, 152, 24, "#ffe2a0", "#ff9f5a") + hills("#3b2447", "#241634", 152);
      else b = grad([[0, "#1a5aa6"], [0.6, "#3f9ad6"], [1, "#9ad8f0"]]) + sun(320, 44, 20, "#fff7c2", "#fff1a0") + cl(0.7, "#fff", [[90, 56, 1.1], [210, 92, 0.8]]) + hills("#2f7d6a", "#1f5f55", 160);
    } else if (mode === "season") {
      if (slot === "spring") b = grad([[0, "#1b6a7a"], [0.55, "#6fbf9a"], [1, "#d6efb0"]]) + sun(330, 40, 14, "#fffbd0", "#fff2a0") + hills("#4f9a5a", "#3a7d49", 152) + petals(34);
      else if (slot === "summer") b = grad([[0, "#0d5f9a"], [0.5, "#29a8c8"], [1, "#fbe9a0"]]) + sun(318, 42, 24, "#fff4b0", "#ffe27a") + cl(0.55, "#fff", [[100, 60, 0.9]]) + hills("#e1b84a", "#c79a2e", 155);
      else if (slot === "autumn") b = grad([[0, "#2c1a14"], [0.5, "#8e4520"], [1, "#e6903a"]]) + sun(290, 78, 15, "#ffd9a0", "#ff9f5a") + hills("#4b2412", "#33180d", 155) + leaves(34);
      else b = grad([[0, "#0a2240"], [0.55, "#2c5d8c"], [1, "#a9cbe3"]]) + snow(74) + hills("#e8f1f8", "#cfe0ee", 158);
    } else {
      const day = !night;
      if (slot === "clear-night") b = grad([[0, "#050a1c"], [0.6, "#14214a"], [1, "#2a2f66"]]) + stars(70) + moon(310, 48, 18) + hills("#0a1230", "#070d24", 160);
      else if (slot === "sunny") b = grad([[0, "#1a5aa6"], [0.6, "#3f9ad6"], [1, "#9ad8f0"]]) + sun(320, 44, 20, "#fff7c2", "#fff1a0") + hills("#2f7d6a", "#1f5f55", 160);
      else if (slot === "partlycloudy") b = grad([[0, "#2a649f"], [0.6, "#5aa0d0"], [1, "#a9d6ea"]]) + sun(320, 48, 18, "#fff7c2", "#fff1a0") + cl(0.85, "#fff", [[110, 64, 1.2], [250, 96, 1], [330, 74, 0.8]]) + hills("#2f7d6a", "#1f5f55", 162);
      else if (slot === "cloudy") b = grad([[0, "#46566a"], [0.6, "#6f8196"], [1, "#a2b2c2"]]) + cl(0.85, "#d6dee6", [[80, 52, 1.3], [200, 86, 1.5], [320, 56, 1.2], [140, 120, 1.1]]) + hills("#44566a", "#34455a", 166);
      else if (slot === "rainy") b = grad([[0, "#2b3a4f"], [0.6, "#4b5f78"], [1, "#7288a0"]]) + cl(0.9, "#8b9bb0", [[80, 46, 1.4], [210, 70, 1.6], [330, 48, 1.3]]) + rain(60, 14, 0.55) + hills("#2c3b50", "#1f2d40", 168);
      else if (slot === "pouring") b = grad([[0, "#1b2638"], [0.6, "#35465d"], [1, "#586d86"]]) + cl(0.95, "#6f8096", [[70, 44, 1.5], [200, 64, 1.7], [330, 44, 1.4]]) + rain(140, 18, 0.6) + hills("#1d2a3c", "#142030", 170);
      else if (slot === "snowy") b = grad([[0, "#415a74"], [0.6, "#7f9bb5"], [1, "#c4d6e4"]]) + cl(0.8, "#e4ecf3", [[90, 48, 1.3], [250, 74, 1.4]]) + snow(80) + hills("#eef4f9", "#d6e4ef", 164);
      else if (slot === "fog") b = grad([[0, "#5c6b78"], [0.6, "#8a98a4"], [1, "#b9c4cc"]]) + hills("#6f7f8c", "#5f6f7c", 150) + fog();
      else b = grad([[0, "#1c2233"], [0.6, "#323a55"], [1, "#4f5a78"]]) + cl(0.95, "#59627f", [[80, 46, 1.5], [220, 66, 1.7], [330, 44, 1.3]]) + rain(70, 14, 0.4) + bolt(250, 70) + hills("#171d2e", "#101626", 170);
      void day;
    }
    return `<svg class="hbg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b}</svg>`;
  }
  _heroPick(inp) {
    const file = inp.files && inp.files[0], key = this._heroTarget; if (!file || !key) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const w = Math.min(900, img.width), h = Math.round(img.height * w / img.width), c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      let q = 0.72, d = c.toDataURL("image/jpeg", q);
      while (d.length > 150000 && q > 0.3) { q -= 0.08; d = c.toDataURL("image/jpeg", q); }
      if (d.length > 190000) { this._toast("Bild ist zu groß"); return; }
      const hc = this._heroCfg(), own = { ...hc.own, [key]: d };
      if (Object.keys(own).length > 12) { this._toast("Höchstens 12 eigene Hintergründe"); return; }
      this._cfg.layout.hero = { mode: hc.mode, own }; this._saveLayout(); this._render(); this._renderModal();
    };
    img.onerror = () => this._toast("Bild konnte nicht gelesen werden");
    img.src = url;
  }
  _heroLook() {
    const c = this._heroCfg(), slots = HERO_SLOTS[c.mode] || [], act = c.mode === "standard" ? "" : this._heroSlot(c.mode);
    const info = { standard: "Die gewohnte Kopfkarte.", time: "Der Hintergrund folgt dem Sonnenstand (Sonne „sun.sun“, sonst die Uhrzeit): Nacht, Sonnenaufgang, Tag und Sonnenuntergang.", season: "Der Hintergrund folgt der Jahreszeit (meteorologisch, auf der Südhalbkugel umgekehrt).", weather: "Der Hintergrund zeigt das aktuelle Wetter, nachts dunkler. Das Wetter kommt von der Wetter-Entität oben." }[c.mode];
    return `<div class="lsec">${ic("image", 15)}Kopfkarten-Hintergrund</div>
      <div class="seg" style="margin-top:6px">${HERO_MODES.map(([k, l]) => `<button class="${c.mode === k ? "sel" : ""}" data-act="hmode" data-k="${k}">${l}</button>`).join("")}</div>
      <div class="mut sm" style="margin:0 0 8px">${info}</div>
      ${slots.length ? `<div class="hsl">${slots.map(([k, l], i) => { const own = c.own[c.mode + ":" + k], key = c.mode + ":" + k; return `<div class="hsc ${act === k ? "on" : ""}"><div class="hth">${own ? `<div class="hbg hph" style="background-image:url('${esc(own)}')"></div>` : this._heroSvg(c.mode, k, "t" + i, false)}${act === k ? `<em>jetzt</em>` : ""}</div><b>${l}</b><div class="hac"><button class="lnk" data-act="hup" data-k="${key}">${own ? "Ersetzen" : "Eigenes Foto"}</button>${own ? `<button class="lnk dng" data-act="hdel" data-k="${key}">${ic("trash", 13)}</button>` : ""}</div></div>`; }).join("")}</div><input type="file" accept="image/*" data-f="hfile" hidden>
      <div class="mut sm" style="margin:6px 0 8px">Mit „Eigenes Foto“ ersetzt du den Hintergrund für diesen Fall. Das Foto wird verkleinert (ca. 900 px) und für alle Nutzer gespeichert. Höchstens 12 Fotos.</div>` : ""}`;
  }
  _wxCfg() { const w = this._cfg.layout.wx || {}; return { on: w.on !== false, entity: w.entity || "", outdoor: w.outdoor || "" }; }
  _wx() {
    const c = this._wxCfg(); if (!c.on) return "";
    const st = this._hass.states, wid = c.entity && st[c.entity] ? c.entity : Object.keys(st).find((k) => k.startsWith("weather."));
    const w = wid ? st[wid] : null, o = c.outdoor ? st[c.outdoor] : null;
    const ov = o && isFinite(parseFloat(o.state)) ? parseFloat(o.state) : null, wv = w && w.attributes.temperature != null ? Number(w.attributes.temperature) : null;
    const temp = ov ?? wv; if (temp == null && !w) return "";
    const [ico, lab] = w ? (WX[w.state] || ["cloud", w.state]) : ["thermo", "Außentemperatur"];
    const a = w ? w.attributes : {}, unit = (o && o.attributes.unit_of_measurement) || a.temperature_unit || "°C";
    const det = [a.humidity != null ? `${num(Math.round(a.humidity))} % Luftfeuchte` : "", a.wind_speed != null ? `Wind ${num(Math.round(a.wind_speed))} ${a.wind_speed_unit || "km/h"}` : ""].filter(Boolean).join(" · ");
    return `<div class="wx"><span class="wxi">${ic(ico, 28)}</span><div><div class="wxt">${temp != null ? num(temp, 1) : "–"}<small>${esc(unit)} draußen</small></div><div class="wxc">${esc(lab)}</div>${det ? `<div class="wxd">${esc(det)}</div>` : ""}</div></div>`;
  }
  _saveGen() {
    this._hass.callWS({ type: "fenster_heizung/set_general", general: this._gen }).then((r) => {
      if (r && r.general) { this._gen = { ...this._gen, ...r.general }; this._st = r.status || null; this._render(); if (this._modal && ["gen", "fh", "hspr", "enset"].includes(this._modal.type)) this._renderModal(); }
      this._mdPoll(); this._hsPoll(); this._stSaved();  /* Haus verteilt Netz, Ladestand und Preise auch an Modul 3 */
    }).catch(() => this._toast("Einstellung konnte nicht gespeichert werden"));
  }
  _pollGen() {
    this._hass.callWS({ type: "fenster_heizung/get_general" }).then((r) => {
      if (!r || this._dragging || (this._modal && (this._modal.type === "gen" || this._modal.type === "fh"))) return;
      this._st = r.status || null; this._gen = { ...this._gen, ...(r.general || {}) };
      /* Anwesenheit nachladen: das Backend schaltet selbst zwischen „Zu Hause“ und „Abwesend“ um. Während ein Fenster dazu offen ist, nicht dazwischenfunken. */
      if (r.presence && !(this._modal && ["pset", "vac"].includes(this._modal.type)) && !String((this._modal || {}).type || "").startsWith("ort")) this._cfg.presence = r.presence;
      this._render();
    }).catch(() => {});
  }
  async _backup() {
    const rooms = {}, list = this._collect(true);
    for (const r of list) { try { const o = await this._hass.callWS({ type: "fenster_heizung/get_options", entry_id: r.id }); rooms[r.id] = { name: r.name, options: o.options }; } catch (_) { rooms[r.id] = { name: r.name }; } }
    const data = { app: "fenster_heizung", format: 1, version: this._ver, created: new Date().toISOString(), layout: this._cfg.layout, plans: this._cfg.plans, presence: this._cfg.presence, general: this._gen, modules: this._mdBackup().modules, wasser: this._mdBackup().ww, rooms };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })), a = document.createElement("a");
    a.href = url; a.download = `fenster-heizung-sicherung-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    this._toast(`Sicherung gespeichert (${list.length} ${list.length === 1 ? "Raum" : "Räume"})`);
  }
  async _restore() {
    const d = this._modal && this._modal.restore; if (!d) return;
    let res = null;
    try { res = await this._hass.callWS({ type: "fenster_heizung/restore", data: d }); } catch (e) { this._toast((e && e.message) || "Wiederherstellen fehlgeschlagen"); return; }
    this._modal = null; this._renderModal(); this._learn = {}; await this._load();
    const miss = res && res.missing ? ` · ${res.missing} ${res.missing === 1 ? "Raum" : "Räume"} nicht gefunden` : "";
    this._toast(`Sicherung wiederhergestellt${miss}`);
  }
  _genChange(t) {
    const f = t.dataset && t.dataset.f;
    if (f === "ebk") return this._ebkChange(t);
    if (f === "gwxn") { const v = Number(t.value); this._gen.wxadj = { ...this._gen.wxadj, [t.dataset.k]: isFinite(v) ? v : 0 }; this._saveGen(); this._render(); this._renderModal(); return true; }
    if (f === "gpvs" || f === "gpvb") { this._gen.pv = { ...this._pv(), [f === "gpvs" ? "sensor" : "soc_sensor"]: t.value }; this._saveGen(); this._render(); this._renderModal(); return true; }
    if (f === "gpvp") { this._gen.pv = { ...this._pv(), [t.dataset.p + "_sensor"]: t.value }; this._saveGen(); this._render(); this._renderModal(); return true; }
    if (f === "gpvn") { const v = Number(t.value), lo = t.min !== "" && t.min != null ? Number(t.min) : 0, hi = t.max !== "" && t.max != null ? Number(t.max) : 100; this._gen.pv = { ...this._pv(), [t.dataset.k]: isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 100) / 100)) : 0 }; this._saveGen(); this._render(); this._renderModal(); return true; }
    if (f === "gfr") { const v = Number(t.value), k = t.dataset.k; if (t.value !== "" && isFinite(v)) { this._gen.frost = { ...this._frost(), [k]: Math.min(Number(t.max), Math.max(Number(t.min), k === "watt" ? Math.round(v) : Math.round(v * 10) / 10)) }; this._saveGen(); } this._render(); this._renderModal(); return true; }
    if (f === "gth") { const v = Math.min(35, Math.max(5, Number(t.value) || 18)); this._gen.summer = { ...this._gen.summer, temp: v }; this._saveGen(); this._render(); this._renderModal(); return true; }
    if (f === "rsfile") {
      const file = t.files && t.files[0]; if (!file) return true;
      file.text().then((txt) => {
        let d; try { d = JSON.parse(txt); } catch (_) { d = null; }
        if (!d || d.app !== "fenster_heizung" || !d.rooms) { this._toast("Das ist keine gültige Sicherung"); return; }
        this._modal = { type: "gen", restore: d }; this._renderModal();
      });
      t.value = ""; return true;
    }
    return false;
  }
  _lookChange(t) {
    if (this._genChange(t)) return;
    const f = t.dataset && t.dataset.f, L = this._cfg.layout, m = this._modal;
    if (!f) return false;
    if (f === "rfile") { this._photoPick(t); return true; }
    if (f === "hfile") { this._heroPick(t); t.value = ""; return true; }
    if (f === "lacc" && HEX.test(t.value)) L.accent = t.value;
    else if (f === "rcolc" && m && HEX.test(t.value)) L.colors = { ...(L.colors || {}), [m.id]: t.value };
    else if (f === "hsshort" && m) { const v = String(t.value || "").trim().slice(0, 12), sh = { ...(L.short || {}) }; if (v) sh[m.id] = v; else delete sh[m.id]; L.short = sh; }
    else if (f === "lwxe") L.wx = { ...(L.wx || {}), entity: t.value };
    else if (f === "lwxo") L.wx = { ...(L.wx || {}), outdoor: t.value };
    else return false;
    this._saveLayout(); this._render(); this._renderModal(); return true;
  }
  _photoPick(inp) {
    const file = inp.files && inp.files[0], m = this._modal; if (!file || !m) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const w = Math.min(560, img.width), h = Math.round(img.height * w / img.width), c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      let q = 0.72, d = c.toDataURL("image/jpeg", q);
      while (d.length > 110000 && q > 0.3) { q -= 0.08; d = c.toDataURL("image/jpeg", q); }
      if (d.length > 140000) { this._toast("Bild ist zu groß"); return; }
      this._cfg.layout.photos = { ...(this._cfg.layout.photos || {}), [m.id]: d };
      this._saveLayout(); this._render(); this._renderModal();
    };
    img.onerror = () => this._toast("Bild konnte nicht gelesen werden");
    img.src = url;
  }
  _room(r) {
    const h = this._hass, m = MODE[r.mode] || MODE.regelung_aus, edit = this._edit;
    const wins = (r.windows || []).map((e) => h.states[e]).filter(Boolean), open = wins.filter((w) => ["on", "open"].includes(w.state));
    const wc = open.length ? "amber" : "green", winName = (w) => w.attributes.friendly_name || w.entity_id;
    const th = (r.thermos || []).map((e) => h.states[e]).filter(Boolean), t0 = th[0], rt = this._rt(r, "show"), cur = rt.t, tgt = t0?.attributes.temperature;
    const hv = t0 ? (t0.state === "off" ? "aus" : t0.state === "heat" || t0.state === "heat_cool" ? "heizt" : t0.state === "auto" ? "Automatik" : t0.state) : "–";
    const hc = !t0 ? "gray" : t0.state === "off" ? "slate" : "green";
    const d = r.sc.day || { min: 0, gas: 0, kwh: 0 };
    const icon = edit
      ? `<button class="rico" style="${rcStyle(r.color)}" data-act="icon" data-id="${esc(r.id)}" aria-label="Symbol ändern">${ico(this._icon(r), 32)}<span class="pen">${ic("pencil", 11)}</span></button>`
      : `<div class="rico" style="${rcStyle(r.color)}">${ico(this._icon(r), 32)}</div>`;
    return `<div class="card room${this._ph(r).c}"${this._ph(r).s} data-m="${m.c}" data-sort="room" data-id="${esc(r.id)}"><div class="rh">
      ${edit ? `<span class="grip" data-handle title="Verschieben">${ic("grip", 18)}</span>` : ""}${icon}
      <div class="rn"><b>${esc(r.name)}</b><div class="pl"><span class="pill ${m.c}">${m.t}</span><button class="why" data-act="why" data-id="${esc(r.id)}" aria-label="Warum?">${ic("info", 13)}Warum?</button><button class="why" data-act="rep" data-id="${esc(r.id)}" aria-label="Bericht">${ic("chart", 13)}Bericht</button>${this._devChip(r)}</div></div>
      ${this._admin() ? `<button class="ibtn gear" data-act="opt" data-id="${esc(r.id)}" aria-label="Raumeinstellungen">${ic("sliders", 17)}</button>` : ""}
      <button class="sw ${r.on ? "on" : ""}" data-act="sw" data-sw="${esc(r.sw)}" aria-label="Fensterregelung umschalten" aria-pressed="${!!r.on}"></button></div>
      <div class="two">
        <div class="box ${wc}"><div class="t">${ic(open.length ? "windowOpen" : "window", 18)}Fenster</div>
          <div class="v">${open.length ? `${open.length} von ${wins.length} offen` : "alle geschlossen"}</div>
          <div class="s">${esc(open.length ? open.map(winName).join(", ") : wins.map(winName).join(", ") || "–")}</div></div>
        <div class="box ${hc}"><div class="t">${ic("radiator", 18)}Heizung</div>
          <div class="v">${cur != null ? num(cur, 1) + " °C" : hv}</div>
          <div class="s">${t0 ? (cur != null && tgt != null ? `Ziel ${num(tgt, 1)} °C · ` : "") + hv : "kein Thermostat"}${th.length > 1 ? ` (+${th.length - 1})` : ""}</div>${rt.sensor ? `<div class="rtx"><span>Raum</span><b>${num(rt.t, 1)} °C</b><span>Thermostat</span><b>${rt.th != null ? num(rt.th, 1) + " °C" : "–"}</b></div>${this._rtNote(rt, r) ? `<div class="rtn">${esc(this._rtNote(rt, r))}</div>` : ""}` : rt.fail ? `<div class="rtn warn">Raumsensor meldet nicht, es gilt das Thermostat</div>` : ""}</div>
      </div>
      ${this._planBox(r)}${this._wxaNote(r)}${this._away() ? `<div class="pnote">${ic("suitcase", 16)}${this._pres().effective === "vacation" || this._pres().mode === "vacation" ? "Urlaubsmodus" : "Abwesend"}: Absenkung auf ${num(this._pres().temp, 1)} °C, der Heizplan ruht.</div>` : this._sum().active ? `<div class="pnote">${ic("sun", 16)}Sommermodus: Der Heizplan ruht, die Fenstermeldung bleibt aktiv.</div>` : ""}
      ${this._htrBox(r)}${this._airBox(r)}${this._lfBox(r.id)}
      <div class="foot"><div class="a"><b>${num(d.min)} Min. pausiert</b><span>${r.pauses || 0}× heute · ~${num(d.gas, 2)} ${FUELS[r.fuel || "erdgas"].label} · ${num(r.kw, 2)} kW</span></div>${this._spark(r)}</div></div>`;
  }

  /* Das Element, das die Seite scrollt (Home Assistant: je nach Handy/Tablet das Dokument oder ein Container um das Panel) */
  _scrollEl() {
    if (this._scEl && this._scEl.isConnected) return this._scEl;
    let n = this, e = null;
    for (let i = 0; n && i < 40; i++) { n = n.parentNode && n.parentNode.host ? n.parentNode.host : n.parentNode; if (n && n.nodeType === 1) { const o = getComputedStyle(n).overflowY; if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight + 4) { e = n; break; } } }
    if (e) this._scEl = e; return e || document.scrollingElement || document.documentElement;  /* nur ein echter Container wird gemerkt */
  }
  /* Die Modulleiste behält beim Neuzeichnen ihre Scrollposition. Beim Wechsel des Moduls wird das gewählte Tab in die Mitte geholt. */
  _render() {
    if (this._lazyWarte()) return;
    try { if (globalThis.swNext2) globalThis.swNext2.messung.alt++; } catch (_) { /* next2-Messpunkt: Neuaufbauten */ }
    if (this._press || (this._hold && Date.now() < this._hold)) { this._prPend = true; return; }
    const sr0 = this.shadowRoot, ae0 = sr0 && sr0.activeElement;
    /* Läuft gerade eine Eingabe (Uhrzeit, Zahl, Text), wird die Seite nicht neu aufgebaut. Home Assistant meldet laufend neue Werte, das würde das Feld mitten im Tippen wegwerfen. Nach dem Verlassen des Feldes wird nachgezogen. */
    if (ae0 && ((ae0.tagName === "INPUT" && (["time", "date", "month", "number", "text"].includes(ae0.type) || (ae0.dataset.f === "pkq" && !this._pkForce)) && !ae0.classList.contains("stoq")) || (ae0.tagName === "TEXTAREA" && ae0.dataset.f === "kmhist")) && sr0.getElementById("main") && sr0.getElementById("main").contains(ae0)) {
      if (this._inHook !== ae0) { this._inHook = ae0; ae0.addEventListener("blur", () => { this._inHook = null; setTimeout(() => this._render(), 0); }, { once: true }); }
      return;
    }
    /* Auch ein geöffnetes Auswahlfeld darf nicht neu aufgebaut werden, sonst klappt es bei jedem neuen Wert aus Home Assistant sofort wieder zu. Nach der Auswahl oder dem Verlassen wird nachgezogen. */
    if (ae0 && ae0.tagName === "SELECT" && !(this._inHook === ae0 && Date.now() - (this._selT || 0) > 25000)) {
      if (this._inHook !== ae0) { this._inHook = ae0; this._selT = Date.now(); const done = () => { ae0.removeEventListener("blur", done); ae0.removeEventListener("change", chg); this._inHook = null; setTimeout(() => this._render(), 0); }, chg = () => setTimeout(() => { try { ae0.blur(); } catch (_) {} if (this._inHook === ae0) done(); }, 60); ae0.addEventListener("blur", done); ae0.addEventListener("change", chg); }
      return;
    }
    if (this._stDrTidy) this._stDrTidy();
    const bar = sr0 && sr0.querySelector(".mbar"), x = bar ? bar.scrollLeft : null, id = this._mdActive();
    /* Wischleisten (Werkzeuge im Baukasten, Ebenen, Etagen): Position merken, sonst springen sie bei jedem Neuaufbau an den Anfang zurück */
    const HS = ".grrail,.grl,.sffl", hsx = {}; if (sr0) sr0.querySelectorAll(HS).forEach((e, n) => { if (e.scrollLeft) hsx[e.className.split(" ")[0] + "|" + n] = e.scrollLeft; });
    /* senkrechte Listen im Baukasten (Gegenstands-Katalog): Position und Suchtext merken */
    const VS = ".grkl,.grprops,.grrail", vsx = {}; if (sr0) sr0.querySelectorAll(VS).forEach((e, n) => { if (e.scrollTop) vsx[e.className.split(" ")[0] + "|" + n] = e.scrollTop; });
    const kq = sr0 && sr0.querySelector(".grkq"), kqv = kq ? kq.value : "", kqf = !!(kq && sr0.activeElement === kq);
    const mrq0 = sr0 && sr0.querySelector(".mrq"), mrqf = !!(mrq0 && sr0.activeElement === mrq0);  /* Modul-Rad: Suchfeld behält den Fokus */
    const keep = {}; if (sr0) sr0.querySelectorAll("img[data-keep]").forEach((i) => { keep[i.getAttribute("src")] = i; });  /* Bilder behalten, sonst flackern sie bei jedem Neuaufbau */
    const kk = {}; if (sr0) sr0.querySelectorAll("#main [data-kk]").forEach((e) => { kk[e.dataset.kk] = e; });  /* Raumbilder (Raumkarte 2.0): gleicher Zustand = altes Bild bleibt, Bewegung läuft weiter */
    /* Seitenposition merken: ändert sich beim Neuaufbau die Höhe (Daten laden nach, Zeilen kommen oder gehen), schiebt der Browser die Seite sonst ein Stück – besonders ganz unten ruckt es dann einmal */
    const sc = this._scrollEl(), sy = sc ? sc.scrollTop : 0, sh = sc ? sc.scrollHeight : 0;
    const at = this._animSave(kk);  /* Stand der laufenden Bewegung (Flüsse, Wolken …), sonst beginnt sie bei jedem neuen Wert von vorn */
    try { this._render0(); this._fundApply(sr0); try { this._kdApply(sr0); } catch (_) { /* Kopf-Szene vor dem Zurückscrollen, sonst ändert sie danach die Höhe und die Seite wandert (2026.12.2n54) */ } this._kontaktLeiste(); if (sr0) { sr0.querySelectorAll("img[data-keep]").forEach((i) => { const o = keep[i.getAttribute("src")]; if (o && o !== i) i.replaceWith(o); }); sr0.querySelectorAll("#main [data-kk]").forEach((n) => { const o = kk[n.dataset.kk]; if (o && o !== n && !n.contains(o) && (!n.hasAttribute("data-ks") || this._kkSync(o, n))) n.replaceWith(o); }); this._animLoad(at); this._visObs(); if (this._nxKopfKurz) this._nxKopfKurz(sr0); if (this._saiDeco) this._saiDeco(sr0); this._msn(); if (this._hzAnimRun) this._hzAnimRun(); } } catch (err) { console.error("fenster_heizung render", err); try { this._errJs(err, "Neuaufbau"); } catch (_) { /* nie stören */ } if (this._toast && Date.now() - (this._errT || 0) > 4000) { this._errT = Date.now(); this._toast("Anzeigefehler: " + (err && err.message || err)); } return; }
    { const k = id + "|" + (this._efT || "") + "|" + (this._efPr ? this._efPr.range : ""); if (sc && sy > 0 && k === this._scKey && Math.abs(sc.scrollTop - sy) > 2) { try { sc.scrollTop = Math.min(sy, Math.max(0, sc.scrollHeight - sc.clientHeight)); } catch (_) { /* egal */ } } this._scKey = k; }  /* gleiche Seite: alte Position zurück */
    if (sr0) sr0.querySelectorAll(HS).forEach((e, n) => { const v = hsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollLeft = v; });
    if (sr0) sr0.querySelectorAll(VS).forEach((e, n) => { const v = vsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollTop = v; });
    if (this._grKatApply && sr0) this._grKatApply(sr0); if (this._grFit && sr0) this._grFit(sr0); if (this._grMarkDraw && sr0) this._grMarkDraw(sr0); if (this._grMeasDraw && sr0) this._grMeasDraw(sr0); if (this._grBelDraw && sr0) this._grBelDraw(sr0); if (this._grZrDraw && sr0) this._grZrDraw(sr0); if (this._grWlDraw && sr0) this._grWlDraw(sr0); if (this._grLnDraw && sr0) this._grLnDraw(sr0); if (this._grSchDraw && sr0) this._grSchDraw(sr0); if (this._grGdDraw && sr0) this._grGdDraw(sr0); if (this._grSlDraw && sr0) this._grSlDraw(sr0); if (this._grVbDraw && sr0) this._grVbDraw(sr0);
    if (kqv && sr0) { const q = sr0.querySelector(".grkq"); if (q) { q.value = kqv; q.dispatchEvent(new Event("input", { bubbles: true })); if (kqf) q.focus(); sr0.querySelectorAll(VS).forEach((e, n) => { const v = vsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollTop = v; }); } }
    if (mrqf && sr0) { const q = sr0.querySelector(".mrq"); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (_) { /* Typ ohne Auswahl */ } } }
    this._dkApply(sr0 && sr0.getElementById("main"));
    try { this._n2Sync(); } catch (e) { console.error("[next2] Router", e); }
    try { if (this._mdState().loaded) this._n2Leiste(); } catch (e) { console.error("[next2] Seitenleiste", e); }
    try { if (this._n2H() && this._mdState().loaded) this._n2ReiterLernen(); if (this._n2HNach) this._n2HNach(); } catch (_) { /* Suche: Reiter merken */ }
    try { this._kdApply(sr0); } catch (_) { /* Kopf-Szene (next) ist nur Schmuck */ }
    this._umfDot();
    const nb = sr0 && sr0.querySelector(".mbar"); if (!nb) { this._mbId = id; return; }
    if (this._mbId !== id || x == null) {
      const t = nb.querySelector(".mtab.sel"); if (t) nb.scrollLeft = Math.max(0, t.offsetLeft - (nb.clientWidth - t.offsetWidth) / 2);
    } else nb.scrollLeft = x;
    this._mbId = id;
  }
  _render0() {
    if (!this._hass || this._dragging) return;
    const sr = this.shadowRoot;
    if (!this._built) { this._build(); }
    if (this._feNew) this._feShow();   /* Hinweis „Update installiert“ liegt außerhalb von #main und bleibt beim Neuaufbau stehen */
    const bg = getComputedStyle(this).backgroundColor.match(/\d+/g) || [15, 20, 25];
    this.style.colorScheme = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) < 140 ? "dark" : "light";
    this._applyLook();
    if (this._blOn()) { this._blRender(); return; }  /* Testversion ohne Freigabe (Max sofort, Sponsor nach 3 Tagen): nur der Weg zurück zur stabilen Version */
    if (this._loOpen && this._tmOn() && this._tm2On() && this._spnS().active) { this._lgRender(); return; }  /* Sponsor-Lounge im Tablet-Rahmen (neue Optik) */
    if (this._tmOn()) { this._tmRender(); return; }
    if (this._igOpen && this._admin()) { this._igRender(); this._n2SonderWrap("store"); return; }
    if (this._ortOpen && this._admin()) { this._ortRender(); this._n2SonderWrap("ort"); return; }
    if (this._labOpen && this._admin()) { this._labRender(); this._n2SonderWrap("labs"); return; }
    if (this._stOpen && this._admin()) { this._stRender(); return; }
    if (this._loOpen) { this._lgRender(); this._n2SonderWrap("lounge"); return; }
    if (this._mdActive() !== "fh") { this._mdRender(); return; }
    const rooms = this._collect(), edit = this._edit, adm = this._admin();
    const sum = (sc, k) => rooms.reduce((a, r) => a + (r.sc[sc]?.[k] || 0), 0);
    const paused = rooms.filter((r) => r.mode === "heizung_pausiert").length;
    const fset = new Set(rooms.map((r) => r.fuel || "erdgas")), F = fset.size === 1 ? FUELS[[...fset][0]] : MIXED, mixed = fset.size > 1;
    const amt = (sc) => (mixed ? sum(sc, "kwh") : sum(sc, "gas"));
    const dateStr = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    const tiles = [["day", "today", "Heute", "var(--teal)"], ["month", "month", "Monat", "#60a5fa"], ["year", "year", "Jahr", "#a78bfa"], ["total", "total", "Gesamt", "#f472b6"]];
    const content = {
      hero: () => this._s2On() ? this._s2Modkopf("Fenster & Heizung", `Heute ${F.short} gespart (geschätzt) · ${dateStr}`, this._s2Chip(`${paused} von ${rooms.length} ${rooms.length === 1 ? "Raum" : "Räumen"} pausiert`, paused ? "ok" : "mut"), [
        this._s2Kz("Pausiert", num(sum("day", "min")), "Min.", "heute", null, ""),
        this._s2Kz("Wärme", num(sum("day", "kwh"), 1), "kWh", "heute", null, ""),
        ...(this._msList().length ? [this._s2Kz("Messräume", String(this._msList().length), "", this._msList().length === 1 ? "Raum" : "Räume", null, "")] : []),
      ], `${this._wx()}<div class="s2pills">${this._saiChip()}${this._sum().active ? `<span class="chip sum">${ic("sun", 16)}Sommermodus${this._sum().out != null ? ` · ${num(this._sum().out, 1)} °C draußen` : ""}</span>` : ""}${(() => { const a = this._wxAdj(); return a && a.d ? `<span class="chip">${ic(a.fr ? "snow" : "partly", 16)}Wetter-Anpassung ${a.d > 0 ? "+" : "−"}${num(Math.abs(a.d), 1)} °C</span>` : ""; })()}${this._pvChip()}</div>`, `<div class="s2big"><b>${num(amt("day"), 2)}<i>${F.label}</i></b></div>`, "fh") : `<div class="card hero mh a-fh${this._heroCfg().mode !== "standard" ? " hs" : ""}${this._hsCfg().on ? " hsx" : ""}${this._saiHeroCls()}">${this._heroBg()}${this._saiLights()}${this._saiSnow()}${this._hsCfg().on ? this._hsScene(rooms) : this._modLogo("fh")}
        <div class="lbl">${ic("flame", 16)}Heute ${F.short} gespart (geschätzt)</div>
        <div class="big">${num(amt("day"), 2)}<small>${F.label}</small></div><div class="sub">${esc(dateStr)}</div>${this._wx()}
        <div class="chips">${this._saiChip()}${this._sum().active ? `<span class="chip sum">${ic("sun", 16)}Sommermodus${this._sum().out != null ? ` · ${num(this._sum().out, 1)} °C draußen` : ""}</span>` : ""}${(() => { const a = this._wxAdj(); return a && a.d ? `<span class="chip">${ic(a.fr ? "snow" : "partly", 16)}Wetter-Anpassung ${a.d > 0 ? "+" : "−"}${num(Math.abs(a.d), 1)} °C</span>` : ""; })()}${this._pvChip()}<span class="chip">${ic("clock", 16)}${num(sum("day", "min"))} Min. pausiert</span>
          <span class="chip">${ic("radiator", 16)}${paused} von ${rooms.length} ${rooms.length === 1 ? "Raum" : "Räumen"} pausiert</span>
          <span class="chip">${ic("thermo", 16)}${num(sum("day", "kwh"), 1)} kWh Wärme</span>${this._msList().length ? `<span class="chip">${ic("drop", 16)}${this._msList().length} ${this._msList().length === 1 ? "Messraum" : "Messräume"}</span>` : ""}</div></div>`,
      presence: () => this._presenceCard(),
      pv: () => this._pvBlock(),
      tiles: () => `<div class="tiles">${tiles.map(([sc, ico, lab, col]) => `<div class="tile" style="--a:${col}">
        <div class="t">${ic(ico, 17)}${lab}</div><div class="v">${num(sum(sc, "min"))}<small>Min.</small></div>
        <div class="g">${ic("flame", 14)}${num(amt(sc), 2)} ${unitOf(F)}</div></div>`).join("")}</div>`,
      chart: () => `<div class="card"><h2>${ic("clock", 18)}Pausenzeit pro Tag · letzte 14 Tage</h2>${this._chart(rooms)}
        <div class="legend">${[...rooms].sort((a, b) => a.ci - b.ci).map((r) => `<span><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join("")}</div></div>`,
      rooms: () => this._lfLocCard() + this._groupsHtml(rooms),
    };
    // Reihenfolge der Räume im Diagramm = Reihenfolge der Farben, deshalb nach Farbe
    const chartRooms = [...rooms].sort((a, b) => a.ci - b.ci);
    content.chart = () => `<div class="card"><h2>${ic("clock", 18)}Pausenzeit pro Tag · letzte 14 Tage</h2>${this._chart(chartRooms)}
        <div class="legend">${chartRooms.map((r) => `<span><i style="background:${r.color}"></i>${esc(r.name)}</span>`).join("")}</div></div>`;
    const n2fh = rooms.length && this._n2FhAn && this._n2FhAn() ? this._n2FhPage({ rooms, sum, amt, F, paused, adm }) : "";   /* next2 N4.4a: Schablone */
    const blocks = n2fh ? n2fh : rooms.length ? this._blockOrder().map((id) => (!content[id]() && !edit ? "" : `<section class="blk ${edit ? "editing" : ""}" data-sort="block" data-id="${id}">
        ${edit ? `<div class="etag"><span class="grip" data-handle title="Verschieben">${ic("grip", 18)}</span>${BLOCKS[id]}</div>` : ""}${content[id]()}</section>`)).join("")
      : `<div class="card empty">${this._rkOn() ? `<div class="rk2empty">${this._rkArt("wohnen", { k: "ok", col: "#2dd4bf", open: [], tilt: [], anyOpen: 0, act: null, heating: false, t0: null, night: false, lfs: [] })}</div>` : ""}${this._msList().length ? "Noch keine Räume mit Heizung eingerichtet." : "Noch keine Räume eingerichtet."}<br>${adm ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px"><button class="btn2 pri" data-act="wz" style="flex:none;padding:12px 22px">${ic("tools", 16)} Einrichtungsassistent starten</button><button class="btn2" data-act="msxadd" style="flex:none;padding:12px 22px">${ic("plus", 16)} Raum hinzufügen</button></div>` : "Ein Administrator kann die Einrichtung starten."}</div>${this._lfLocCard()}${this._msSection()}`;
    sr.getElementById("main").innerHTML = `
      <div class="bar${this._narrow ? " nar" : ""}">${this._narrow ? `<button class="ib0" data-act="menu" aria-label="Menü">${ic("menu", 24)}</button>` : ""}
        <div class="brand"><img class="blogo" src="${ICON_URL}" alt="" draggable="false"><div><em class="pn">${esc(PRODUCT)}</em><b><i class="mn">Modul 1 – </i>Fenster &amp; Heizung</b><span>${this._mvChip("fh")}<em class="tag">Smarte Fenster- und Heizungssteuerung</em>${this._verTag()}</span></div></div>
        ${this._barR(`${this._tmBtn()}${this._spnBtn()}${this._labBtn()}${this._stoBtn()}${adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>` : ""}${adm ? (edit ? `<button class="pillbtn pri" data-act="done">${ic("check", 16)}<span class="bl">Fertig</span></button>` : `<button class="pillbtn" data-act="edit">${ic("pencil", 16)}<span class="bl">Anpassen</span></button>`) : ""}`, "fh")}</div>
      ${this._mdBar()}<div class="wrap">${edit ? "" : this._mvPop("fh")}${edit ? `<div class="banner">${ic("grip", 18)}<div>Ziehe Karten und Bereiche an den Griffen, um sie zu verschieben. Tippe auf ein Raumbild oder Raumsymbol, um Raumtyp, Symbol, Farbe und Foto zu ändern. Unter „Darstellung“ stellst du Akzentfarbe und Wetter ein.</div></div>` : ""}
        ${!edit ? this._updBanner() : ""}${!edit ? this._tmHint() : ""}${!edit ? this._labCards("fh") : ""}${blocks}${rooms.length ? `<div class="note">${mixed ? "Bei gemischten Brennstoffen wird die Ersparnis als Heizenergie in kWh gezeigt. Sie ist eine grobe Schätzung." : "Die " + F.noun + " ist eine grobe Schätzung. Die echte Ersparnis liegt etwas darunter."}</div>` : ""}</div>`;
  }

