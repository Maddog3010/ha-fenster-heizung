  /* ================= Tablet-Modus · Stufe 4: Modul 8 E-Auto ohne Scrollen =================
     Reiter Laden (Carport, Überschuss, Modus, Schnellstart), Planung (Plan für 24 Stunden und vier Werte) und Statistik.
     Laden und Schnellstart gehen wie bisher ohne PIN. Fahrzeuge, Wallbox und Ladungen öffnen nach der PIN die ganze Seite. */
  _tm2Shows(id) { return !!(this._tmOn && this._tmOn() && true && !this._tmSleep && this._tmV() === id); }
  /* Ganze Modulseite (mit Scrollen) wieder schließen, sobald man das Modul verlässt – danach gilt wieder die PIN */
  _tm2FullOff() { this._evWallFull = false;
this._tm2AbExit(); }
  /* Scheiben und Szenen (Bilder in TM2EV, 02f) */
  _tm2EvDisc(k, size = 52) {
    const c = TM2EV.col[k] || "#60a5fa", b = TM2EV.bg[k] || TM2EV.bg.car;
    return `<svg class="tm2dsc" viewBox="-31 -31 62 62" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(`<defs><linearGradient id="eb§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b[0]}"/><stop offset="1" stop-color="${b[1]}"/></linearGradient><clipPath id="ec§"><circle r="26"/></clipPath></defs><circle r="26" fill="url(#eb§)"/><g clip-path="url(#ec§)"><g transform="scale(.95)">${TM2EV.ic[k]}</g></g><circle r="27.6" fill="none" stroke="${c}" stroke-width="3.4" opacity=".9"/>`)}</svg>`;
  }
  _tm2EvScn(k) {
    const sk = TM2EV.sky[k];
    return `<svg class="tm2evs" viewBox="0 0 300 124" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(`<defs><linearGradient id="ms§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk[0]}"/><stop offset="1" stop-color="${sk[1]}"/></linearGradient><linearGradient id="ml§" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#080a0e" stop-opacity=".9"/><stop offset=".5" stop-color="#080a0e" stop-opacity=".5"/><stop offset=".85" stop-color="#080a0e" stop-opacity="0"/></linearGradient></defs><rect width="300" height="124" fill="url(#ms§)"/>${TM2EV.scn[k]}<path d="M0 112 H300 V124 H0Z" fill="#0f172a" opacity=".6"/><rect width="300" height="124" fill="url(#ml§)"/>`)}</svg>`;
  }
  _tm2EvLine(d, N) {
    if (!N.wbOn) return d.charging ? `Lädt${d.power != null ? ` mit ${num(d.power / 1000, 1)} kW` : ""}` : d.plugged ? "Angesteckt" : d.range != null ? `Reichweite ${num(d.range, 0)} km` : "Nicht angesteckt";
    if (!N.sn.ok) return this._wbD ? "Wallbox nicht erreichbar" : "Wird geladen";
    if (N.w.state === "rauch") return "Gestoppt: Rauchalarm";
    if (d.charging) return `Lädt${N.sun != null ? (N.sun >= 50 ? " mit Sonne" : " mit Netzstrom") : ""}${d.power != null ? ` · ${num(d.power / 1000, 1)} kW` : ""}${N.doneT ? ` · fertig ca. ${N.doneT}` : ""}`;
    if (d.plugged) return N.soc != null && N.soc >= N.goal ? "Angesteckt · Ziel erreicht" : `Angesteckt · ${!N.c.enabled ? "Regelung aus" : N.w.state === "wartet" ? "wartet auf Sonne" : N.w.state === "plan_wartet" ? "wartet auf das Ladefenster" : "lädt gerade nicht"}`;
    const away = this._evAway(d.veh);
    return away && !away.home ? `Unterwegs mit ${away.name}${away.zone ? ` · ${away.zone}` : ""}` : "Nicht angesteckt";
  }
  _tm2Ev() {
    const d = this._evData();
    if (!d.any) return this._tm2None("car", "Noch kein Fahrzeug eingerichtet.", "Fahrzeug und Wallbox richtest du in der normalen Ansicht ein.");
    if (!this._wbOn()) return this._tm2EvPlain(d);
    this._wbLoad();
    const t = this._tm2Tab("ev");
    return t === "plan" ? this._tm2EvPlan(d) : t === "stat" ? this._tm2EvStat() : this._tm2EvCharge(d);
  }
  /* Carport mit Ladestand unten links. Die Zeichnung entsteht erst, wenn die Größe ihres Platzes feststeht (_tm2Charts) */
  _tm2EvScene(d, N, over = "") {
    const soc = N.soc != null ? `${d.est ? "≈ " : ""}${num(N.soc, 0)} %` : "";
    const name = d.veh ? d.veh.name : this._evTitle(d.veh);
    const sub = !N.wbOn || d.charging ? this._tm2EvLine(d, N) : [d.plugged ? "Angesteckt" : this._tm2EvLine(d, N), N.c.enabled ? `Modus ${N.modeN}` : "Regelung aus"].join(" · ");
    return `<div class="tm2evsc${N.night ? " nt" : ""}"><div class="tm2ch tm2evpic" data-tm2ch="evsc"></div>
      <div class="tm2evbadge"><b>${soc || esc(name)}</b><small>${esc(sub)}</small>${soc ? `<small class="d">${esc(name)}${d.range != null ? ` · ${num(d.range, 0)} km` : ""}</small>` : ""}</div>${over}</div>`;
  }
  _tm2EvDraw(box, w, h) {
    const d = this._evData(), N = this._evNow(d);
    let W = Math.round(290 * w / h), H = 290, s = 0.94;
    if (W < 760) { W = 760; H = Math.round(760 * h / w); s = 1; }
    if (H === 290) s = Math.min(s, (W - 150) / 710);   /* Wandkasten bleibt rechts neben dem Ladestand, das Auto ganz im Bild */
    const sx = H > 290 ? 25 : Math.min(Math.round(W - 710 * s - 5), Math.max(250, Math.round((W - 710 * s) / 2)));
    box.innerHTML = this._evCarport(d, N, W, H, { sfx: "t2", sx, s }).replace('class="evsc"', 'class="evsc tm2evsvg"');
  }
  _tm2EvWarn(d, N) {
    const sn = N.sn, H = this._wbHints ? this._wbHints() : [];
    if (!sn.ok) return this._wbD ? "Wallbox nicht erreichbar. Prüfe Strom und WLAN der Wallbox." : "";
    if (sn.dimmed) return `§ 14a: Der Netzbetreiber dimmt gerade auf ${num((N.c.dim || {}).kw || 4.2, 1)} kW.`;
    if (sn.stale) return "Der Netz-Sensor meldet seit Minuten keinen neuen Wert.";
    return H.length ? String(H[0][0]).replace(/<[^>]*>/g, "") : "";
  }
  _tm2EvSur(d, N) {
    const sn = N.sn, w = sn.want || {}, e = sn.eff || sn.cfg || {}, adm = this._admin(), c = N.c;
    if (!c.enabled) return `<div class="card tm2sur"><div class="tm2sh"><span>${ic("sun", 18)}PV-Überschuss</span>${adm ? `<button class="tm2mini" data-act="tm2g" data-g="wbsw" data-k="wbon">${ic("lock", 16)}Laderegelung einschalten</button>` : ""}</div><small class="mut">Die Laderegelung ist aus. Die Wallbox lädt nach ihren eigenen Einstellungen.</small></div>`;
    if (w.surplus_w == null) return `<div class="card tm2sur"><div class="tm2sh"><span>${ic("sun", 18)}PV-Überschuss</span></div><small class="mut">Kein Wert. Dafür braucht es den Netz-Sensor (Modul 3).</small></div>`;
    const minA = e.minA || 6, maxA = e.maxA || 16, ph = String(e.ph || "auto"), V = 230, startW = e.startW || 1400;
    const start = ph !== "3" ? Math.max(startW, minA * V) : Math.max(startW, minA * V * 3), full = maxA * V * (ph !== "1" ? 3 : 1);
    const sp = Math.max(0, w.surplus_w), ch = d.charging && d.power != null ? Math.max(0, d.power) : 0, grid = Math.max(0, ch - sp);
    const top = Math.min(full, Math.max(start * 2, sp * 1.15, ch * 1.1)), pc = (x) => Math.max(0, Math.min(100, x / top * 100)), kw = (x) => num(x / 1000, x % 1000 === 0 ? 1 : 2);
    const t = w.timer, mm = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} Min.` : `${s} s`);
    const txt = t && t.left > 0 ? (t.k === "start" ? `startet in ca. ${mm(t.left)}` : `stoppt in ca. ${mm(t.left)}`)
      : ch > 0 ? `lädt mit ${kw(ch)} kW${grid > 50 ? ` · davon ${kw(grid)} kW aus dem Netz` : ""}` : sp < start ? `es fehlen ${kw(start - sp)} kW` : "reicht für den Start";
    return `<div class="card tm2sur"><div class="tm2sh"><span>${ic("sun", 18)}PV-Überschuss</span><em>jetzt ${kw(sp)} kW – ${txt}</em></div>
      <div class="tm2surb" role="img" aria-label="Überschuss ${kw(sp)} kW, Start ab ${kw(start)} kW"><i class="s" style="width:${pc(Math.min(sp, top))}%"></i>${grid > 50 ? `<i class="g" style="left:${pc(sp)}%;width:${Math.max(0, pc(ch) - pc(sp))}%"></i>` : ""}<span style="left:${pc(start)}%"></span></div>
      <div class="tm2surx"><span>0</span><span style="left:${pc(start)}%" class="m">Start ab ${kw(start)} kW</span><span>${kw(top)} kW</span></div></div>`;
  }
  _tm2EvCharge(d) {
    const N = this._evNow(d), c = N.c, sn = N.sn, adm = this._admin(), q = sn.quick && sn.quick.k;
    const M = [["off", "Aus", "off", "lädt nicht", "#94a3b8"], ["pv", "Sonne", "sun", "nur Überschuss", "#fbbf24"], ["minpv", "Sonne + Netz", "mix", "Rest aus dem Netz", "#2dd4bf"], ["now", "Voll", "full", "so schnell es geht", "#f97316"]];
    const Q = [["h1", "1 Stunde voll", "h1"], ["goal", "Bis zum Ziel", "goal"], ["sun", "Heute nur Sonne", "sonly"]];
    const can = adm && c.enabled, vs = c.vehicles || [], warn = this._tm2EvWarn(d, N), price = this._evPriceChip();
    const who = vs.length > 1 || sn.who_set ? `<button class="tm2mini" data-act="tm2x" data-k="ev" data-id="who">${ic("car", 16)}${esc(sn.who_set === "guest" ? "Gastfahrzeug" : sn.who && sn.who.kind === "guest" ? "Gast lädt" : d.veh ? d.veh.name : "Wer lädt?")}</button>` : "";
    const over = `${warn ? `<div class="tm2evw">${ic("alert", 18)}<span>${esc(warn)}</span></div>` : ""}<div class="tm2evtr">${price}${who}${adm ? `<button class="tm2mini" data-act="tm2g" data-g="tm2evfull" data-k="set" aria-label="Einstellungen">${ic("lock", 16)}Einstellungen</button>` : ""}</div>`;
    const modes = `<div class="tm2evm">${M.map(([k, t, g, sub, kc]) => `<button class="${N.mode === k ? "sel" : ""}" style="--k:${kc}" data-act="wbmode" data-k="${k}" aria-pressed="${N.mode === k}" ${can ? "" : "disabled"}>${this._tm2EvScn(g)}<b>${t}</b><small>${sub}</small>${this._tm2EvDisc(g, 52)}</button>`).join("")}</div>`;
    const min = sn.quick && sn.quick.until ? Math.max(1, Math.ceil((sn.quick.until * 1000 - Date.now()) / 6e4)) : 0;
    const quick = q ? `<div class="tm2evq on">${this._tm2EvDisc(q === "h1" ? "h1" : q === "goal" ? "goal" : "sonly", 40)}<span><b>Schnellstart läuft: ${esc((Q.find((x) => x[0] === q) || ["", ""])[1])}</b><small>${q === "h1" ? `noch ${min} Minuten` : q === "goal" ? "bis zum Ladelimit oder zum Abstecken" : "bis Mitternacht, nur mit Überschuss"}</small></span><button class="stop" data-act="wbxq" data-k="" ${adm ? "" : "disabled"}>Stopp</button></div>`
      : `<div class="tm2evq">${Q.map(([k, t, g]) => `<button style="--k:${TM2EV.col[g]}" data-act="wbxq" data-k="${k}" ${adm && c.enabled ? "" : "disabled"}>${this._tm2EvDisc(g, 36)}<b>${t}</b></button>`).join("")}</div>`;
    return `${this._tm2EvScene(d, N, over)}${this._tm2EvSur(d, N)}
      <div class="tm2lbl">Wie soll geladen werden?</div>${modes}
      <div class="tm2lbl">Schnellstart</div>${quick}`;
  }
  /* Ohne Wallbox: Carport und vier Werte des Fahrzeugs */
  _tm2EvPlain(d) {
    const N = this._evNow(d);
    const tiles = [
      this._tm2Tile4("Ladestand", N.soc != null ? num(N.soc, 0) : "–", N.soc != null ? "%" : "", N.soc != null ? (d.est ? "geschätzt" : "laut Fahrzeug") : "kein Sensor", "#34d399", this._tm2EvDisc("goal", 58)),
      this._tm2Tile4("Reichweite", d.range != null ? num(d.range, 0) : "–", d.range != null ? "km" : "", d.range != null ? "laut Fahrzeug" : "kein Sensor", "#60a5fa", this._tm2EvDisc("road", 58)),
      this._tm2Tile4("Kilometerstand", d.odo != null ? num(d.odo, 0) : "–", d.odo != null ? "km" : "", d.odo != null ? "gesamt" : "kein Sensor", "#a78bfa", this._tm2EvDisc("car", 58)),
      this._tm2Tile4("Ladeleistung", d.power != null ? num(d.power / 1000, 1) : "–", d.power != null ? "kW" : "", esc(this._tm2EvLine(d, N)), "#fbbf24", this._tm2EvDisc("full", 58))].join("");
    return `${this._tm2EvScene(d, N)}<div class="tm2sums">${tiles}</div>`;
  }
  /* ---------- Planung ---------- */
  _tm2EvHours() {
    const F = (this._wbFcD && this._wbFcD.data) || {}, H = F.hours || [], PL = F.plan || {}, SL = (F.slot_min || 60) / 60, sel = PL.sel || {};
    const h0 = new Date(); h0.setMinutes(0, 0, 0);
    const bins = Array.from({ length: 24 }, (_, i) => ({ t: new Date(h0.getTime() + i * 36e5), sun: 0, net: 0 }));
    H.forEach((x, i) => {
      const e = Number(sel[i]) || 0; if (!e) return;
      const k = Math.floor((new Date(x.t).getTime() - h0.getTime()) / 36e5); if (k < 0 || k > 23) return;
      const kw = e / SL, share = kw > 0 ? Math.max(0, Math.min(1, (x.pv || 0) / kw)) : 0;
      bins[k].sun += e * share; bins[k].net += e * (1 - share);
    });
    return bins;
  }
  _tm2EvPlanChart(box, w, h) {
    const bins = this._tm2EvHours(), F = (this._wbFcD && this._wbFcD.data) || {}, PL = F.plan || {}, H = F.hours || [];
    const mx = Math.max(1, ...bins.map((b) => b.sun + b.net)) * 1.2, step = enStep(mx), top = Math.ceil(mx / step) * step;
    const rich = h >= 210, bw0 = (w - 40 - 64) / 24, wide = bw0 >= 22;
    const x0 = 44, x1 = w - 64, y0 = rich ? 30 : 22, y1 = h - (rich ? (wide ? 62 : 40) : 22), bw = (x1 - x0) / 24, bar = Math.max(4, Math.min(28, bw * 0.66)), Y = (v) => y1 - v / top * (y1 - y0);
    const hp = {}; H.forEach((x) => { const t = new Date(x.t), k = Math.floor((t.getTime() - bins[0].t.getTime()) / 36e5); if (k >= 0 && k < 24 && x.price != null && hp[k] == null) hp[k] = x.price; });
    const pv = {}; H.forEach((x) => { const k = Math.floor((new Date(x.t).getTime() - bins[0].t.getTime()) / 36e5); if (k >= 0 && k < 24) pv[k] = Math.max(pv[k] || 0, x.pv || 0); });
    const pr = Object.values(hp), lo = Math.min(...pr), hi = Math.max(...pr), pcol = (v) => { const q = hi - lo < 0.5 ? 0.5 : (v - lo) / (hi - lo); return q < 0.34 ? "#34d399" : q < 0.67 ? "#fbbf24" : "#f87171"; };
    let g = `<defs><linearGradient id="cs§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".55" stop-color="#fbbf24"/><stop offset="1" stop-color="#d97706"/></linearGradient><linearGradient id="cn§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#99f6e4"/><stop offset=".55" stop-color="#2dd4bf"/><stop offset="1" stop-color="#0f766e"/></linearGradient><pattern id="hp§" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 V6" stroke="#042f2e" stroke-opacity=".35" stroke-width="2"/></pattern><filter id="cg§" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter></defs>`;
    /* Tag und Nacht */
    if (rich) bins.forEach((b, i) => { const hr = b.t.getHours(), day = (pv[i] || 0) > 0.05, night = !day && (hr >= 21 || hr < 6); if (day || night) g += `<rect x="${(x0 + i * bw).toFixed(1)}" y="${y0 - 8}" width="${bw.toFixed(1)}" height="${y1 - y0 + 8}" fill="${day ? "#fbbf24" : "#6366f1"}" opacity="${day ? 0.09 : 0.14}"/>`; });
    g += `<text x="${x0 - 8}" y="${rich ? y0 - 14 : 12}" class="tm2ax" text-anchor="end">kWh</text>`;
    for (let v = 0; v <= top + 1e-9; v += step) g += `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tm2gl"/><text x="${x0 - 8}" y="${(Y(v) + 4).toFixed(1)}" class="tm2ax" text-anchor="end">${num(v, step < 1 ? 1 : 0)}</text>`;
    const every = bw < 24 ? 6 : 3, soc0 = PL.soc, soc1 = PL.target, haveSoc = rich && PL.ok && PL.plan && PL.plan.kwh > 0 && soc0 != null && soc1 != null && soc1 > soc0;
    const SOC = (p) => y1 - (p - soc0) / (soc1 - soc0) * (y1 - y0);
    let cum = 0, last = -1, pts = [], peak = -1, pk = 0;
    const bars = bins.map((b, i) => {
      const cx = x0 + i * bw + bw / 2, x = cx - bar / 2, tot = b.sun + b.net, hr = b.t.getHours();
      if (tot > pk) { pk = tot; peak = i; }
      cum += tot; if (tot > 0.01) last = i; if (haveSoc) pts.push([cx, SOC(Math.min(soc1, soc0 + cum / PL.plan.kwh * (soc1 - soc0))), tot > 0.01]);
      const r = (from, to, fill, hatch) => (to - from > 0.01 ? `<rect x="${x.toFixed(1)}" y="${Y(to).toFixed(1)}" width="${bar.toFixed(1)}" height="${Math.max(2, Y(from) - Y(to)).toFixed(1)}" rx="5" fill="${rich ? `url(#${fill}§)` : fill}"><title>${hr} Uhr · ${num(tot, 1)} kWh</title></rect>${rich && hatch ? `<rect x="${x.toFixed(1)}" y="${Y(to).toFixed(1)}" width="${bar.toFixed(1)}" height="${Math.max(2, Y(from) - Y(to)).toFixed(1)}" rx="5" fill="url(#hp§)"/>` : ""}` : "");
      let o = rich && tot > 0.01 ? `<rect x="${x.toFixed(1)}" y="${Y(tot).toFixed(1)}" width="${bar.toFixed(1)}" height="${(Y(0) - Y(tot)).toFixed(1)}" rx="5" fill="${b.sun >= b.net ? "#fbbf24" : "#2dd4bf"}" opacity=".35" filter="url(#cg§)"/>` : "";
      o += r(0, b.sun, rich ? "cs" : "#fbbf24", false) + r(b.sun, tot, rich ? "cn" : "#2dd4bf", true);
      if (rich && tot > 0.01 && wide) o += `<text x="${cx.toFixed(1)}" y="${(Y(tot) - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${num(tot, 1)}</text>`;
      if (rich && wide) o += b.sun > 0.01 ? `<circle cx="${cx.toFixed(1)}" cy="${y1 + 12}" r="3.4" fill="#fbbf24"/>` : b.net > 0.01 ? `<path transform="translate(${cx.toFixed(1)},${y1 + 12}) scale(.5)" d="M3 -9 L-6 2 H-1 L-3 9 L6 -2 H1Z" fill="#2dd4bf"/>` : "";
      if (hr % every === 0 || (rich && wide)) o += `<text x="${cx.toFixed(1)}" y="${rich ? y1 + 28 : h - 5}" class="tm2ax" text-anchor="middle">${String(hr).padStart(2, "0")}</text>`;
      if (rich && wide && hp[i] != null) { const c = pcol(hp[i]); o += `<rect x="${x.toFixed(1)}" y="${y1 + 36}" width="${bar.toFixed(1)}" height="17" rx="5" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-opacity=".7"/><text x="${cx.toFixed(1)}" y="${y1 + 48}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${c}">${Math.round(hp[i])}</text>`; }
      return o;
    }).join("");
    if (rich && wide) g += `<text x="${x0 - 8}" y="${y1 + 48}" class="tm2ax" text-anchor="end">ct</text>`;
    const pill = (x, y, t, bg, fg, anchor = "middle") => { const wd = t.length * 6.3 + 18, xl = Math.max(2, Math.min(w - wd - 2, anchor === "end" ? x - wd : anchor === "start" ? x : x - wd / 2)); return `<rect x="${xl.toFixed(1)}" y="${y}" width="${wd.toFixed(1)}" height="17" rx="8.5" fill="${bg}"/><text x="${(xl + wd / 2).toFixed(1)}" y="${y + 12}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${fg}">${t}</text>`; };
    let line = "";
    if (haveSoc && pts.length) {
      for (let p = Math.ceil(soc0 / 4) * 4; p <= soc1 + 0.01; p += 4) line += `<text x="${x1 + 8}" y="${(SOC(p) + 4).toFixed(1)}" font-size="10.5" fill="#34d399">${p} %</text>`;
      line += `<text x="${x1 + 8}" y="${y0 - 14}" font-size="10" fill="#34d399">Ladestand</text><polyline points="${[[x0, SOC(soc0)]].concat(pts.map((q) => [q[0], q[1]])).map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ")}" fill="none" stroke="#34d399" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` + pts.filter((q) => q[2]).map((q) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.4" fill="#052e16" stroke="#6ee7b7" stroke-width="2"/>`).join("");
      if (last >= 0 && !(PL.left > 0.05)) line += pill(pts[last][0], pts[last][1] + 10, `Ziel ${soc1} % erreicht`, "#064e3b", "#a7f3d0");
    }
    let marks = "";
    if (rich) {
      marks += `<line x1="${x0 + 2}" x2="${x0 + 2}" y1="${y0 - 4}" y2="${y1}" stroke="#60a5fa" stroke-width="2"/>` + pill(x0 - 2, y0 - 22, "jetzt", "#1d4ed8", "#dbeafe", "start");
      if (peak >= 0 && pk > 0.05 && wide) marks += pill(x0 + peak * bw + bw / 2, Math.max(2, Y(pk) - 32), `Spitze ${num(pk, 1)} kWh`, "#78350f", "#fde68a");
    }
    const dl = PL.deadline ? new Date(PL.deadline) : null, k = dl ? (dl.getTime() - bins[0].t.getTime()) / 36e5 : -1, dx = k > 0 && k < 24 ? x0 + k * bw : null;
    const dep = dx != null ? `<line x1="${dx.toFixed(1)}" x2="${dx.toFixed(1)}" y1="${y0 - 6}" y2="${y1}" ${rich ? 'stroke="#f87171" stroke-width="2" stroke-dasharray="5 4"' : 'class="tm2dl"'}/>` + (rich ? pill(dx + 4, y0 - 24, `Abfahrt ${dl.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`, "#7f1d1d", "#fecaca", dx > w - 150 ? "end" : "start") : `<text x="${(dx + (dx > w - 120 ? -6 : 6)).toFixed(1)}" y="${y0 + 6}" class="tm2ax b" text-anchor="${dx > w - 120 ? "end" : "start"}">Abfahrt ${dl.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</text>`) : "";
    box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Geplante Ladung je Stunde, Sonne und günstiges Netz">${this._tm2Uid(g + bars + line + marks + dep)}</svg>`;
  }
  _tm2EvPlan(d) {
    this._wbFcLoad();
    const F = this._wbFcD && this._wbFcD.data, c = this._wb(), adm = this._admin();
    if (!F) return this._tm2None("clock", "Vorhersage wird geladen …");
    const PL = F.plan || { ok: false }, H = F.hours || [];
    if (F.error || !H.length) return this._tm2None("sun", "Keine Vorhersage verfügbar.", "Für den Plan braucht es Stundenpreise und eine PV-Prognose.");
    const edit = adm ? `<button class="tm2mini" data-act="tm2g" data-g="tm2evfull" data-k="plan">${ic("lock", 16)}Abfahrt ändern</button>` : "";
    const strat = "Sonne zuerst, dann günstig";
    if (!PL.ok) return `<div class="card tm2cc tm2evpl"><div class="tm2sh"><span>${ic("plan", 18)}Ladeplan</span>${edit}</div><div class="tm2none">${ic("car", 40)}<div>${PL.why === "soc" ? `Für einen Plan fehlt der Ladestand${PL.veh ? ` von ${esc(PL.veh)}` : ""}.` : "Der Plan wird berechnet …"}</div></div></div>`;
    const sh = PL.plan.kwh > 0 ? PL.plan.pv / PL.plan.kwh * 100 : 0, none = PL.need <= 0.05;
    const note = PL.day_ok === false ? "An diesem Tag gilt keine Abfahrt" : this._wbSnap().planAn ? (PL.cal ? "Fertig zum Termin" : "Rechtzeitig fertig ist an") : "Plan wird nur angezeigt";
    const tiles = [
      this._tm2Tile4("Bis zum Ziel", num(PL.plan.kwh, 1), "kWh", none ? "Ziel schon erreicht" : PL.left > 0.05 ? `${num(PL.left, 1)} kWh fehlen im Plan` : `von ${num(PL.soc, 0)} auf ${PL.target} %`, "#34d399", this._tm2EvDisc("goal", 58)),
      this._tm2Tile4("Abfahrt", esc(PL.until || c.planTime || "–"), "", PL.cal ? "aus dem Kalender" : PL.own ? `${esc(PL.veh)}` : "eingestellt", "#60a5fa", this._tm2EvDisc("car", 58)),
      this._tm2Tile4("Davon Sonne", num(PL.plan.pv, 1), "kWh", `${num(sh, 0)} %`, "#fbbf24", this._tm2EvDisc("sun", 58)),
      this._tm2Tile4("Kosten", `ca. ${num(PL.plan.cost, 2)} €`, "", strat, "#f87171", this._tm2EvDisc("euro", 58))].join("");
    return `<div class="card tm2cc tm2evpl"><div class="tm2sh"><span>${ic("plan", 18)}Plan für die nächsten 24 Stunden</span><span class="tm2shr"><span class="tm2legend"><i style="background:#fbbf24"></i>Sonne <i style="background:#2dd4bf"></i>günstiges Netz <i style="background:#34d399"></i>Ladestand</span>${edit}</span></div>
      <small class="tm2note">${esc(note)}${PL.veh ? ` · ${esc(PL.veh)}` : ""}</small><div class="tm2ch" data-tm2ch="evplan"></div></div><div class="tm2sums">${tiles}</div>`;
  }
  /* ---------- Statistik ---------- */
  _tm2EvSlots(D, S, R) {
    const days = D.days || [], MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"], out = [];
    if (S.per === "y") for (let m = 0; m < 12; m++) { const a = new Date(R.d0.getFullYear(), m, 1), x = this._evAgg(days, a, new Date(R.d0.getFullYear(), m + 1, 1)); out.push({ l: MON[m], pv: x.pv, grid: x.grid, aw: x.aw, go: a, per: "m" }); }
    else if (S.per === "d") (D.sessions || []).filter((x) => { const t = new Date(x.start); return t >= R.d0 && t < R.d1; }).reverse().forEach((x) => out.push({ l: new Date(x.start).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), pv: x.pv, grid: x.src === "away" ? 0 : x.kwh - x.pv, aw: x.src === "away" ? x.kwh : 0 }));
    else for (let t = new Date(R.d0); t < R.d1; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) { const x = this._evAgg(days, t, new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)); out.push({ l: S.per === "w" ? ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][t.getDay()] : String(t.getDate()), pv: x.pv, grid: x.grid, aw: x.aw, go: new Date(t), per: "d" }); }
    return out;
  }
  _tm2EvStatChart(box, w, h) {
    const D = this._wbAwMerge((this._wbStD && this._wbStD.data) || {}), S = this._evSt(), R = this._evRange(S.per, S.at), slots = this._tm2EvSlots(D, S, R);
    if (!slots.some((s) => s.pv + s.grid + (s.aw || 0) > 0.05)) { box.innerHTML = `<div class="tm2none">${ic("car", 40)}<div>In diesem Zeitraum wurde nicht geladen.</div></div>`; return; }
    const mx = Math.max(1, ...slots.map((s) => s.pv + s.grid + (s.aw || 0))) * 1.18, step = enStep(mx), top = Math.ceil(mx / step) * step;
    const rich = h >= 210, x0 = 44, x1 = w - 8, y0 = rich ? 30 : 18, y1 = h - (rich ? 50 : 22), bw = (x1 - x0) / slots.length, bar = Math.max(4, Math.min(46, bw * 0.66)), Y = (v) => y1 - v / top * (y1 - y0);
    const tots = slots.map((s) => s.pv + s.grid + (s.aw || 0)), act = tots.filter((t) => t > 0.05), avg = act.reduce((a, b) => a + b, 0) / (act.length || 1), best = Math.max(...tots), today = new Date(); today.setHours(0, 0, 0, 0);
    let g = `<defs><linearGradient id="ss§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient><linearGradient id="sn§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93c5fd"/><stop offset="1" stop-color="#3b82f6"/></linearGradient><linearGradient id="sa§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#99f6e4"/><stop offset="1" stop-color="#14b8a6"/></linearGradient></defs><text x="${x0 - 8}" y="${rich ? y0 - 14 : 11}" class="tm2ax" text-anchor="end">kWh</text>`;
    for (let v = 0; v <= top + 1e-9; v += step) g += `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tm2gl"/><text x="${x0 - 8}" y="${(Y(v) + 4).toFixed(1)}" class="tm2ax" text-anchor="end">${num(v, step < 1 ? 1 : 0)}</text>`;
    const every = Math.max(1, Math.ceil(26 / bw)), WD = ["S", "M", "D", "M", "D", "F", "S"], lab = bw >= 20;
    const bars = slots.map((s, i) => {
      const cx = x0 + i * bw + bw / 2, x = cx - bar / 2, haus = s.pv + s.grid, tot = haus + (s.aw || 0), we = s.go && s.per === "d" && (s.go.getDay() === 0 || s.go.getDay() === 6), isT = s.go && s.per === "d" && s.go.getTime() === today.getTime();
      const r = (from, to, fill) => (to - from > 0.01 ? `<rect x="${x.toFixed(1)}" y="${Y(to).toFixed(1)}" width="${bar.toFixed(1)}" height="${Math.max(2, Y(from) - Y(to)).toFixed(1)}" rx="${rich ? 5 : 4}" fill="${rich ? `url(#${fill}§)` : fill === "ss" ? "#fbbf24" : fill === "sn" ? "#60a5fa" : "#2dd4bf"}"/>` : "");
      let o = `<g ${s.go ? `data-act="wbvgo" data-k="${s.go.getTime()}" data-p="${s.per}" style="cursor:pointer"` : ""}><title>${esc(s.l)}: ${num(tot, 1)} kWh</title>`;
      if (rich && we) o += `<rect x="${(x0 + i * bw).toFixed(1)}" y="${y0 - 6}" width="${bw.toFixed(1)}" height="${y1 - y0 + 6}" fill="currentColor" opacity=".06"/>`;
      o += `<rect x="${(x0 + i * bw).toFixed(1)}" y="${y0}" width="${bw.toFixed(1)}" height="${y1 - y0}" fill="transparent"/>${r(0, s.pv, "ss")}${r(s.pv, haus, "sn")}${r(haus, tot, "sa")}`;
      if (rich && lab && tot > 0.05) o += `<text x="${cx.toFixed(1)}" y="${(Y(tot) - (tot === best ? 18 : 6)).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">${num(tot, tot >= 10 ? 0 : 1)}</text>`;
      if (rich && tot === best && tot > 0.05 && bw >= 14) o += `<path transform="translate(${cx.toFixed(1)},${(Y(tot) - 9).toFixed(1)}) scale(.85)" d="M0 -8 L2.4 -2.4 L8 -2 L3.6 1.6 L5 7.4 L0 4.2 L-5 7.4 L-3.6 1.6 L-8 -2 L-2.4 -2.4Z" fill="#fde047" stroke="#a16207" stroke-width=".8"/>`;
      if (i % every === 0) o += `<text x="${cx.toFixed(1)}" y="${rich && s.go && s.per === "d" && S.per === "m" ? y1 + 26 : rich ? y1 + 16 : h - 5}" class="tm2ax" text-anchor="middle"${isT ? ' font-weight="700" fill="#fbbf24"' : ""}>${esc(s.l)}</text>`;
      if (rich && s.go && s.per === "d" && S.per === "m" && i % every === 0 && bw >= 14) o += `<text x="${cx.toFixed(1)}" y="${y1 + 13}" class="tm2ax" text-anchor="middle" font-size="9">${WD[s.go.getDay()]}</text>`;
      if (rich && haus > 0.05 && bw >= 12 && i % every === 0) { const q = s.pv / haus, c = q >= 0.8 ? "#34d399" : q >= 0.6 ? "#fbbf24" : "#f87171"; o += `<circle cx="${cx.toFixed(1)}" cy="${y1 + 40}" r="5" fill="${c}" opacity=".25"/><circle cx="${cx.toFixed(1)}" cy="${y1 + 40}" r="3.3" fill="${c}"/>`; }
      return o + "</g>";
    }).join("");
    const avgl = rich && act.length > 1 ? `<line x1="${x0}" x2="${x1}" y1="${Y(avg).toFixed(1)}" y2="${Y(avg).toFixed(1)}" stroke="#a78bfa" stroke-width="1.6" stroke-dasharray="6 4"/><rect x="${x1 - 92}" y="${y0 - 24}" width="90" height="17" rx="8.5" fill="#4c1d95"/><text x="${x1 - 47}" y="${y0 - 12}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ddd6fe">Ø ${num(avg, 1)} kWh</text>` : "";
    const sl = rich ? `<text x="${x0 - 8}" y="${y1 + 43}" class="tm2ax" text-anchor="end" font-size="9">Sonne</text>` : "";
    box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Geladene Energie, Sonne und Netz">${this._tm2Uid(g + bars + avgl + sl)}</svg>`;
  }
  _tm2EvStat() {
    this._wbStatLoad();
    const D = this._wbStD && this._wbStD.data, adm = this._admin();
    if (!D || D.error) return this._tm2None("chart", D ? "Die Statistik konnte gerade nicht geladen werden." : "Statistik wird geladen …");
    const S = this._evSt(), R = this._evRange(S.per, S.at), M = this._wbAwMerge(D), days = M.days, T = this._evAgg(days, R.d0, R.d1), run = R.d1 > new Date();
    const MONL = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], fd = (t) => t.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
    const title = S.per === "d" ? R.d0.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" }) : S.per === "w" ? `${fd(R.d0)} – ${fd(new Date(R.d1 - 864e5))}` : S.per === "m" ? `${MONL[R.d0.getMonth()]} ${R.d0.getFullYear()}` : String(R.d0.getFullYear());
    const ses = M.sessions.filter((x) => { const t = new Date(x.start); return t >= R.d0 && t < R.d1; });
    const sh = T.pv + T.grid > 0 ? T.pv / (T.pv + T.grid) * 100 : 0, d100 = T.km > 0 ? T.cost / T.km * 100 : null;
    const tiles = [
      this._tm2Tile4("Geladen", num(T.kwh, 1), "kWh", `${ses.length} ${ses.length === 1 ? "Ladung" : "Ladungen"} · ${num(sh, 0)} % Sonne`, "#2dd4bf", this._tm2EvDisc("kwh", 58)),
      this._tm2Tile4("Kosten", `${num(T.cost, 2)} €`, "", T.aw > 0.05 ? "mit unterwegs" : "nur Netzstrom", "#f87171", this._tm2EvDisc("euro", 58)),
      this._tm2Tile4("Kilometer", T.km > 0 ? num(T.km, 0) : "–", T.km > 0 ? "km" : "", d100 != null ? `${num(d100, 2)} € je 100 km` : "braucht den Kilometerstand", "#60a5fa", this._tm2EvDisc("road", 58)),
      this._tm2Tile4("Gespart", `${num(Math.max(0, T.full - T.cost), 2)} €`, "", "gegenüber nur Netzstrom", "#34d399", this._tm2EvDisc("save", 58))].join("");
    const seg = [["d", "Tag"], ["w", "Woche"], ["m", "Monat"], ["y", "Jahr"]].map(([k, l]) => `<button class="${S.per === k ? "sel" : ""}" data-act="wbvper" data-k="${k}" aria-pressed="${S.per === k}">${l}</button>`).join("");
    const per = this._tm2Land() ? (window.innerHeight < 700 ? 3 : window.innerHeight < 760 ? 5 : 8) : window.innerHeight < 1100 ? 2 : 4, p = this._tm2Page("evses", ses.length, per);
    const rows = ses.slice(p.from, p.to).map((x) => { const t = new Date(x.start), s2 = x.kwh > 0 ? x.pv / x.kwh * 100 : 0;
      return `<div class="tm2ses">${this._tm2EvDisc("car", 38)}<span><b>${t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</b><small>${t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}${x.running ? " · läuft" : ""}</small></span><span class="n"><b>${esc(x.veh || "Unbekannt")}</b><small>${x.src === "away" ? esc(x.note || "von dir eingetragen") : `${num(s2, 0)} % Sonne`}</small></span><span class="v"><b>${num(x.kwh, 1)} kWh</b><small>${x.cost != null ? `${num(x.cost, 2)} €` : "&nbsp;"}</small></span></div>`; }).join("");
    return `<div class="tm2bar"><div class="tm2seg">${seg}</div><div class="tm2per"><button data-act="wbvnav" data-k="-1" aria-label="Zurück">${ic("back", 20)}</button><b>${esc(title)}</b><button class="nx" data-act="wbvnav" data-k="1" aria-label="Weiter" ${run ? "disabled" : ""}>${ic("back", 20)}</button></div></div>
      <div class="tm2sums">${tiles}</div>
      <div class="tm2stat"><div class="card tm2cc"><div class="tm2sh"><span>${ic("chart", 18)}${S.per === "d" ? "Ladungen an diesem Tag" : S.per === "y" ? "Geladen je Monat" : "Geladen je Tag"}</span><span class="tm2legend"><i style="background:#fbbf24"></i>Sonne <i style="background:#60a5fa"></i>Netz ${T.aw > 0.05 ? `<i style="background:#2dd4bf"></i>Unterwegs ` : ""}<i style="background:#34d399"></i>ab 80 % Sonne <i style="background:#f87171"></i>unter 60 %</span></div><div class="tm2ch" data-tm2ch="evst"></div></div>
        <div class="card tm2cc tm2sesc" data-sw="evses"><div class="tm2sh"><span>${ic("list", 18)}Ladungen</span>${adm ? `<button class="tm2mini" data-act="tm2g" data-g="tm2evfull" data-k="stat">${ic("lock", 16)}Bearbeiten</button>` : ""}</div>
          ${rows ? `<div class="tm2sesl">${rows}</div>${this._tm2Pager("evses", p, "")}` : `<div class="mut tm2nox">Keine Ladungen in diesem Zeitraum.</div>`}</div></div>`;
  }
  /* „Wer lädt gerade?“ als Fenster */
  _tm2EvModal() {
    const d = this._evData(), N = this._evNow(d), row = this._evWhoRow(N);
    return `<div class="ov" data-act="close"></div><div class="sheet tm2rm" role="dialog" aria-modal="true"><div class="sh"><div><b>Wer lädt gerade?</b><small>${esc(this._wbName())}</small></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>${row || `<div class="mut">Kein Fahrzeug eingerichtet.</div>`}</div>`;
  }
