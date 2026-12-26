  _setCollapsed(set) { try { swLS.setItem("fh_collapsed", JSON.stringify([...set])); } catch (_) { /* Speicher gesperrt */ } }
  _updBanner() {
    const u = this._upd, g = this._gen || {};
    if (!this._admin() || !u || g.updates === false || !vgt(u.latest, this._ver)) return "";
    try { if (swLS.getItem("fh_upd_skip") === u.latest) return ""; } catch (_) { /* egal */ }
    return `<div class="upd">${ic("bell", 22)}<div><b>Neue Version ${esc(u.latest)} verfügbar</b><span>Installiert ist ${esc(this._ver)}${u.date ? " · veröffentlicht am " + esc(new Date(u.date + "T12:00:00").toLocaleDateString("de-DE")) : ""}</span>${this._spnLine()}</div><button class="lnk" data-act="news">Das ist neu</button><button class="ibtn" data-act="updx" aria-label="Ausblenden">${ic("close", 18)}</button></div>`;
  }
  _view() { try { const v = swLS.getItem("fh_view"); return v === "compact" ? "compact" : "detail"; } catch (_) { return "detail"; } }
  /* Raumtemperatur: Raumsensor (falls gesetzt, für diesen Zweck aktiv und gültig), sonst Thermostat. use: show | learn | dew | heater */
  _rt(r, use) {
    const h = this._hass, th = (r.thermos || []).map((e) => h.states[e]).filter(Boolean), t0 = th[0], tv = t0?.attributes.current_temperature, thv = tv != null && isFinite(Number(tv)) ? Number(tv) : null;
    let sv = null;
    const se = r.rtEid && !r.rtAlt && (!r.rtUse || r.rtUse["rt_" + use] !== false) ? h.states[r.rtEid] : null;
    if (se && !["unknown", "unavailable", ""].includes(se.state)) { let v = parseFloat(se.state); const u = se.attributes.unit_of_measurement; if (u === "°F") v = (v - 32) * 5 / 9; else if (u === "K") v -= 273.15; if (isFinite(v) && v >= -20 && v <= 50) sv = v; }
    const fail = !!(r.rtEid && se && sv == null);
    return { t: sv != null ? sv : thv, th: thv, sensor: sv != null, fail, missing: !!(r.rtEid && !se && !(r.rtUse && r.rtUse["rt_" + use] === false)), diff: sv != null && thv != null ? thv - sv : null };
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
  _gActions(a, b) {
    const L = this._cfg.layout; L.groups = L.groups || [];
    if (a === "gtog") { const c = this._collapsed(), id = b.dataset.g; c.has(id) ? c.delete(id) : c.add(id); this._setCollapsed(c); this._render(); }
    else if (a === "gsw") {
      const rooms = this._collect(), g = L.groups.find((x) => x.id === b.dataset.g);
      const ids = g ? g.rooms : rooms.filter((r) => !L.groups.some((x) => x.rooms.includes(r.id))).map((r) => r.id);
      const mem = rooms.filter((r) => ids.includes(r.id) && r.sw), all = mem.every((r) => r.on);
      if (mem.length) this._schalte(mem.map((r) => r.sw), !all, b);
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
    let s = `<svg class="hchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.noPv ? "Heizerleistung" : "PV-Überschuss und Heizerleistung"}"><defs>${glasBalken("hrg", ["var(--teal)"])}</defs>${glasBahn(L, T, iw, ih)}`;
    for (let i = 0; i <= 4; i++) { const w = (wmax * i) / 4; s += `<line x1="${L}" x2="${W - R}" y1="${y(w)}" y2="${y(w)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L - 6}" y="${y(w) + 4}" text-anchor="end" font-size="10.5" fill="var(--mut)">${w >= 1000 ? num(w / 1000, 1) + " kW" : w + " W"}</text>`; }
    for (const hh of [0, 6, 12, 18, 24]) s += `<line x1="${x(hh * 60)}" x2="${x(hh * 60)}" y1="${T}" y2="${T + ih}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${x(hh * 60)}" y="${H - 8}" text-anchor="${hh === 0 ? "start" : hh === 24 ? "end" : "middle"}" font-size="10.5" fill="var(--mut)">${String(hh).padStart(2, "0")}:00</text>`;
    const a = d.pts[0], z = d.pts[d.pts.length - 1], dx = x(5) - x(0);
    for (const w of d.steps || []) if (w <= wmax) s += `<line x1="${L}" x2="${W - R}" y1="${y(w)}" y2="${y(w)}" stroke="var(--teal)" stroke-width="1" stroke-dasharray="2 3" opacity=".55"/>`;
    if (!d.noPv) s += `<path d="${d.pts.map((q, i) => `${i ? "L" : "M"}${x(q.t).toFixed(1)} ${y(q.pv).toFixed(1)}`).join(" ")} L${x(z.t)} ${T + ih} L${x(a.t)} ${T + ih} Z" fill="#fbbf24" opacity=".2"/><path d="${d.pts.map((q, i) => `${i ? "L" : "M"}${x(q.t).toFixed(1)} ${y(q.pv).toFixed(1)}`).join(" ")}" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linejoin="round"/>`;
    for (const q of d.pts) if (q.heat > 0) s += `<rect x="${x(q.t).toFixed(1)}" y="${y(q.heat).toFixed(1)}" width="${(dx + 0.6).toFixed(1)}" height="${(T + ih - y(q.heat)).toFixed(1)}" fill="url(#hrg0)" opacity=".85"/>`;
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
    let s = `<svg class="rchart rvlv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventilöffnung"><defs><linearGradient id="rvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c" stop-opacity=".45"/><stop offset="1" stop-color="#fb923c" stop-opacity=".06"/></linearGradient></defs>${glasBahn(L, T, W - 10 - L, ih, 8)}`;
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
    let s = `<svg class="rchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperaturverlauf"><defs><linearGradient id="rag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--teal)" stop-opacity=".34"/><stop offset="1" stop-color="var(--teal)" stop-opacity="0"/></linearGradient></defs>${glasBahn(L, T, iw, ih)}`;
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
  _learnFor(id) {
    if (this._learn[id] !== undefined) return this._learn[id];
    this._learn[id] = null;
    this._hass.callWS({ type: "fenster_heizung/get_learning", entry_id: id }).then((d) => { this._learn[id] = d || false; if (this._modal && this._modal.type === "rep" && this._modal.id === id) this._renderModal(); else this._koNeu(["fh"]); }).catch(() => { this._learn[id] = false; });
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
    if (!isFinite(rh) || t == null || !isFinite(Number(t))) return null;   /* Fühler ohne Wert: keine Aussage zu Feuchte und Schimmel */
    const o = this._out(), L = r.luft, c = L ? { td: L.taupunkt, ts: L.wand, rs: L.wandfeuchte, lvl: L.stufe, dry: L.lueften_hilft } : airCalc(Number(t), rh, o.t, o.rh);   /* gerechnet wird im Backend (kern/luft_logic.py), auch wenn die Seite zu ist */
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
  _airLite(r) {
    if (r.airOff || r.humEid) return null;
    const h = this._hass, t = this._rt(r, "dew").t;
    if (t == null) return null;
    const o = this._out(), ts = o.t == null ? Number(t) - 4 : o.t + 0.7 * (Number(t) - o.t), crit = Math.min(100, (80 * esat(Number(t))) / esat(ts));
    const wins = (r.windows || []).map((e) => h.states[e]).filter(Boolean), open = wins.filter((w) => ["on", "open"].includes(w.state));
    const since = open.length ? Math.min(...open.map((w) => new Date(w.last_changed || Date.now()).getTime())) : 0;
    const last = open.length ? Date.now() : (r.lastAir || 0);
    const hrs = last ? (Date.now() - last) / 3600000 : null, every = r.airEvery == null ? 8 : r.airEvery;
    return { t: Number(t), ts, crit, open: open.length, since, need: ventMin(o.t), hrs, every, due: every > 0 && hrs != null && hrs >= every, estimated: o.t == null };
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
  _acc() { const a = this._cfg.layout.accent; return HEX.test(a || "") ? a : DEF_ACC; }
  _applyLook() {
    const roh = this._acc(), hell = this.hasAttribute("hell"), F = this._akzentFarben(roh, hell), st = this.style;
    st.setProperty("--teal", F.akzent); st.setProperty("--on-acc", onColor(F.akzent));
    /* Eigene Akzentfarbe gilt auch für die Bausteine der neuen Oberfläche; bei Türkis bleiben die Standardwerte (und ein Home-Assistant-Thema) */
    const T = { akzent: F.akzent, "auf-akzent": onColor(F.akzent), "glas-haupt": `linear-gradient(${F.h1},${F.h2})`, "glas-haupt-rand": F.h2, "glas-haupt-schatten": "0 5px 12px rgba(0,0,0,.28), inset 0 1.5px 0 rgba(255,255,255,.4)" };
    for (const [k, v] of Object.entries(T)) { if (roh === DEF_ACC) st.removeProperty(`--sw-thema-${k}`); else st.setProperty(`--sw-thema-${k}`, v); }
  }
  /* Akzent für Schrift und Linien (im Hellen abgedunkelt) und Verlauf für Haupttasten, dunkel genug für weiße Schrift (Kontrast ab 4,5) */
  _akzentFarben(hex, hell) {
    const n = parseInt(hex.slice(1), 16), C = [n >> 16, (n >> 8) & 255, n & 255], lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]), mal = (f) => C.map((x) => Math.round(x * f)), h = (c) => "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("");
    const bis = (k) => { let f = 1; while (f > 0.05 && 1.05 / (lum(mal(f)) + 0.05) < k) f -= 0.02; return f; };
    const a = bis(4.6);
    return { akzent: hell ? h(mal(bis(6.6))) : hex, h1: h(mal(a)), h2: h(mal(a * 0.78)) };
  }
  _wxCfg() { const w = this._cfg.layout.wx || {}; return { on: w.on !== false, entity: w.entity || "", outdoor: w.outdoor || "" }; }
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
    if (f === "lacc" && HEX.test(t.value)) L.accent = t.value;
    else if (f === "rcolc" && m && HEX.test(t.value)) L.colors = { ...(L.colors || {}), [m.id]: t.value };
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

  /* Das Element, das die Seite scrollt (Home Assistant: je nach Handy/Tablet das Dokument oder ein Container um das Panel) */
  _scrollEl() {
    if (this._scEl && this._scEl.isConnected) return this._scEl;
    let n = this, e = null;
    for (let i = 0; n && i < 40; i++) { n = n.parentNode && n.parentNode.host ? n.parentNode.host : n.parentNode; if (n && n.nodeType === 1) { const o = getComputedStyle(n).overflowY; if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight + 4) { e = n; break; } } }
    if (e) this._scEl = e; return e || document.scrollingElement || document.documentElement;  /* nur ein echter Container wird gemerkt */
  }
  /* Wird die Seite kurz niedriger (eine Zeile oder Karte fehlt für einen Moment), kann die alte Stelle nicht gehalten werden.
     Dann merken, wo der Nutzer war, und dorthin zurück, sobald die Seite wieder hoch genug ist. Sonst rutscht sie bei jedem Mal ein Stück weiter
     nach oben. Hat er inzwischen selbst gescrollt oder das Modul gewechselt, gilt nur noch die neue Stelle. */
  _scSoll(sc, id) {
    const y = sc ? sc.scrollTop : 0, z = this._scZiel;
    if (z && z.sc === sc && z.id === id && Math.abs(y - z.ist) <= 2 && Date.now() - z.t < 60000) return z.soll;
    this._scZiel = null; return y;
  }
  _scMerk(sc, id, soll) {
    const ist = sc.scrollTop, z = this._scZiel;
    this._scZiel = soll - ist > 2 ? { sc, id, soll, ist, t: z && z.soll === soll ? z.t : Date.now() } : null;
  }
  /* Bewegt der Nutzer die Seite gerade? Finger oder Rad eben benutzt, oder die Seite war vor dem Neuaufbau schon in Fahrt (Schwung, Bildlaufleiste, Tasten).
     Was wir selbst setzen (_scEigen), zählt nicht. Ein einzelner Sprung (nachgeladenes Bild) auch nicht: Fahrt sind mindestens drei Schritte kurz nacheinander. */
  _scFahrtAn(sc) {
    const ziel = !sc || sc === document.scrollingElement || sc === document.documentElement ? window : sc, F0 = this._scFahrt;   /* ein Container in Home Assistant meldet sein Scrollen nur an sich selbst */
    if (F0 && F0.ziel === ziel) return; this._scFahrtAus();
    const o = { passive: true }, F = this._scFahrt = { t: [], h: -1e9, ziel, hand: () => { F.h = performance.now(); },
      roll: () => { const y = (sc || document.documentElement).scrollTop; if (this._scEigen != null && Math.abs(y - this._scEigen) <= 1) return; this._scEigen = null; F.t = [...F.t.slice(-2), performance.now()]; } };
    ["touchmove", "wheel"].forEach((e) => window.addEventListener(e, F.hand, o)); ziel.addEventListener("scroll", F.roll, o);
  }
  _scFahrtAus() {
    const F = this._scFahrt; if (!F) return; this._scFahrt = null;
    ["touchmove", "wheel"].forEach((e) => window.removeEventListener(e, F.hand)); F.ziel.removeEventListener("scroll", F.roll);
  }
  _scFaehrt() { const F = this._scFahrt, n = performance.now(); return !!F && (n - F.h < 400 || (F.t.length > 2 && n - F.t[0] < 250)); }
  /* Die Modulleiste behält beim Neuzeichnen ihre Scrollposition. Beim Wechsel des Moduls wird das gewählte Tab in die Mitte geholt. */
  _renderJetzt() {
    if (this._weg) return;   /* verlassene Seite */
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
    const scL = sr0 ? this._scListe(sr0.getElementById("main")) : [];
    const HS = ".grrail,.grl,.sffl", hsx = {}; if (sr0) sr0.querySelectorAll(HS).forEach((e, n) => { if (e.scrollLeft) hsx[e.className.split(" ")[0] + "|" + n] = e.scrollLeft; });
    /* senkrechte Listen im Baukasten (Gegenstands-Katalog): Position und Suchtext merken */
    const VS = ".grkl,.grprops,.grrail", vsx = {}; if (sr0) sr0.querySelectorAll(VS).forEach((e, n) => { if (e.scrollTop) vsx[e.className.split(" ")[0] + "|" + n] = e.scrollTop; });
    const kq = sr0 && sr0.querySelector(".grkq"), kqv = kq ? kq.value : "", kqf = !!(kq && sr0.activeElement === kq);
    const mrq0 = sr0 && sr0.querySelector(".mrq"), mrqf = !!(mrq0 && sr0.activeElement === mrq0);  /* Modul-Rad: Suchfeld behält den Fokus */
    const keep = {}; if (sr0) sr0.querySelectorAll("img[data-keep]").forEach((i) => { keep[i.getAttribute("src")] = i; });  /* Bilder behalten, sonst flackern sie bei jedem Neuaufbau */
    const kk = {}; if (sr0) sr0.querySelectorAll("#main [data-kk]").forEach((e) => { kk[e.dataset.kk] = e; });  /* Raumbilder (Raumkarte 2.0): gleicher Zustand = altes Bild bleibt, Bewegung läuft weiter */
    /* Seitenposition merken: ändert sich beim Neuaufbau die Höhe (Daten laden nach, Zeilen kommen oder gehen), schiebt der Browser die Seite sonst ein Stück – besonders ganz unten ruckt es dann einmal */
    const sc = this._scrollEl(), sy = this._scSoll(sc, id); this._scFahrtAn(sc);
    const mainEl = sr0 && sr0.getElementById("main"), halt = sy > 0 && mainEl ? mainEl.offsetHeight : 0;   /* N6.7: Höhe halten, bis die Lit-Bausteine gezeichnet sind */
    if (halt) { mainEl.style.minHeight = halt + "px"; mainEl.style.overflowAnchor = "none"; }   /* solange nicht vom Browser verschieben lassen: Dann war jede Bewegung der Nutzer */
    const at = this._animSave(kk);  /* Stand der laufenden Bewegung (Flüsse, Wolken …), sonst beginnt sie bei jedem neuen Wert von vorn */
    try { this._render0(); this._fundApply(sr0); try { this._kdApply(sr0); } catch (_) { /* Kopf-Szene vor dem Zurückscrollen, sonst ändert sie danach die Höhe und die Seite wandert (2026.12.2n54) */ } this._kontaktLeiste(); if (sr0) { sr0.querySelectorAll("img[data-keep]").forEach((i) => { const o = keep[i.getAttribute("src")]; if (o && o !== i) i.replaceWith(o); }); sr0.querySelectorAll("#main [data-kk]").forEach((n) => { const o = kk[n.dataset.kk]; if (o && o !== n && !n.contains(o) && (!n.hasAttribute("data-ks") || this._kkSync(o, n))) n.replaceWith(o); }); this._animLoad(at); this._visObs(); if (this._nxKopfKurz) this._nxKopfKurz(sr0); if (this._saiDeco) this._saiDeco(sr0); { const bw = this._rkCfg().anim; if (this.getAttribute("bewegung") !== bw) this.setAttribute("bewegung", bw); } this._msn(); if (this._hzAnimRun) this._hzAnimRun(); } } catch (err) { console.error("fenster_heizung render", err); try { this._errJs(err, "Neuaufbau"); } catch (_) { /* nie stören */ } if (this._toast && Date.now() - (this._errT || 0) > 4000) { this._errT = Date.now(); this._toast("Anzeigefehler: " + (err && err.message || err)); } return; }
    this._dkApply(sr0 && sr0.getElementById("main"));  /* aufgeklappte Bereiche vor dem Zurückscrollen öffnen, sonst ist die Seite dafür noch zu kurz */
    if (scL.length && sr0) { const mn = sr0.getElementById("main"); if (this._scKey && this._scKey.split("|")[0] === id) this._scZurueck(mn, scL); }
    { const k = id + "|" + (this._efT || "") + "|" + (this._efPr ? this._efPr.range : ""); this._scGleich = k === this._scKey; if (sc && sy > 0 && k === this._scKey) { try { if (Math.abs(sc.scrollTop - sy) > 2) { sc.scrollTop = Math.min(sy, Math.max(0, sc.scrollHeight - sc.clientHeight)); this._scEigen = sc.scrollTop; } this._scMerk(sc, id, sy); } catch (_) { /* egal */ } } this._scKey = k; }  /* gleiche Seite: alte Position zurück */
    if (halt) this._n2Halt(mainEl, sc, this._scGleich ? sy : 0);
    if (sr0) sr0.querySelectorAll(HS).forEach((e, n) => { const v = hsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollLeft = v; });
    if (sr0) sr0.querySelectorAll(VS).forEach((e, n) => { const v = vsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollTop = v; });
    if (kqv && sr0) { const q = sr0.querySelector(".grkq"); if (q) { q.value = kqv; q.dispatchEvent(new Event("input", { bubbles: true })); if (kqf) q.focus(); sr0.querySelectorAll(VS).forEach((e, n) => { const v = vsx[e.className.split(" ")[0] + "|" + n]; if (v) e.scrollTop = v; }); } }
    if (mrqf && sr0) { const q = sr0.querySelector(".mrq"); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (_) { /* Typ ohne Auswahl */ } } }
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
    if (this._loOpen && this._tmOn() && true && this._spnS().active) { this._lgRender(); return; }  /* Sponsor-Lounge im Tablet-Rahmen (neue Optik) */
    if (this._tmOn()) { this._tmRender(); return; }
    if (this._igOpen && this._admin()) { this._igRender(); this._n2SonderWrap("store"); return; }
    if (this._ortOpen && this._admin()) { this._ortRender(); this._n2SonderWrap("ort"); return; }
    if (this._labOpen && this._admin()) { this._labRender(); this._n2SonderWrap("labs"); return; }
    if (this._stOpen && this._admin()) { this._stRender(); return; }
    if (this._loOpen) { this._lgRender(); this._n2SonderWrap("lounge"); return; }
    if (this._mdActive() !== "fh") { this._mdRender(); return; }
    this._edit = false;   /* Modul 1 hat keinen Anpassen-Modus mehr: Reihenfolge und Ausblenden stehen in den Einstellungen unter „Ansicht“ */
    const rooms = this._collect(), adm = this._admin(), sum = (sc, k) => rooms.reduce((a, r) => a + (r.sc[sc]?.[k] || 0), 0);
    const fset = new Set(rooms.map((r) => r.fuel || "erdgas")), F = fset.size === 1 ? FUELS[[...fset][0]] : MIXED, amt = (sc) => sum(sc, fset.size > 1 ? "kwh" : "gas");
    const blocks = rooms.length ? this._n2Tipp("fh") + this._n2FhPage({ rooms, amt, F, adm })
      : !this._mdState().loaded ? "" : `<div class="card empty">${this._gx("radiator", 64) || ""}<div>Noch keine Räume mit Heizung eingerichtet.</div>${adm ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px"><button class="btn2 pri" data-act="wz" style="flex:none;padding:12px 22px">${ic("tools", 16)} Einrichtungsassistent starten</button><button class="btn2" data-act="n2raneu" style="flex:none;padding:12px 22px">${ic("plus", 16)} Raum anlegen</button></div>` : "Ein Administrator kann die Einrichtung starten."}</div>`;
    sr.getElementById("main").innerHTML = `
      <div class="bar${this._narrow ? " nar" : ""}">${this._narrow ? `<button class="ib0" data-act="menu" aria-label="Menü">${ic("menu", 24)}</button>` : ""}
        <div class="brand"><img class="blogo" src="${ICON_URL}" alt="" draggable="false"><div><em class="pn">${esc(PRODUCT)}</em><b><i class="mn">Modul 1 – </i>Fenster &amp; Heizung</b><span>${this._mvChip("fh")}<em class="tag">Smarte Fenster- und Heizungssteuerung</em>${this._verTag()}</span></div></div>
        ${this._barR(`${this._tmBtn()}${this._spnBtn()}${this._labBtn()}${this._stoBtn()}${adm ? `<button class="pillbtn" data-act="mdst" aria-label="Einstellungen">${ic("sliders", 16)}<span class="bl">Einstellungen</span></button>` : ""}`, "fh")}</div>
      ${this._mdBar()}<div class="wrap">${this._mvPop("fh")}${this._updBanner()}${this._tmHint()}${this._labCards("fh")}${blocks}</div>`;
  }

