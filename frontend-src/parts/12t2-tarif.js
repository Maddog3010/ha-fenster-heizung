  /* ================= Modul 14: Stromtarif · v0.6 Tarif-Dienst (Backend tarif.py) · v0.7 neue Optik · v0.9 Tarif-Check, Woche, Daten prüfen ================= */
  /* Daten: tarif_get einmal, danach Push über tarif_sub (neue Viertelstunde, Preise für morgen). Rückfall: Abruf jede Minute. */
  _tfLoad(force) {
    if (!this._hass) return;
    this._tfSub();
    if (this._tfBusy || (!force && this._tfD && Date.now() - this._tfD.ts < (this._tfUnsub ? 300000 : 60000))) return;
    this._tfBusy = true;
    this._hass.callWS({ type: "fenster_heizung/tarif_get" }).then((r) => { this._tfD = { d: r || {}, ts: Date.now() }; }).catch(() => { this._tfD = { d: { error: true }, ts: Date.now() }; })
      .finally(() => { this._tfBusy = false; this._tfRedraw(); });
  }
  _tfSub() {
    const c = this._hass && this._hass.connection;
    if (this._tfUnsub || this._tfSubTry || !c || !c.subscribeMessage) return;
    this._tfSubTry = true;
    c.subscribeMessage((m) => { const old = (this._tfD && this._tfD.d) || {}; this._tfD = { d: { ...old, ...m, found: old.found }, ts: Date.now() }; this._tfRedraw(); }, { type: "fenster_heizung/tarif_sub" })
      .then((u) => { this._tfUnsub = u; }).catch(() => { this._tfSubTry = false; });
  }
  _tfRedraw() {
    if (this._modal && this._modal.type === "tfset") this._renderModal();
    if ((this._mdActive && this._mdActive() === "dt" && !this._stOpen) || (this._tm2Shows && this._tm2Shows("dt")) || this._tfWantR) { this._tfWantR = false; this._render(); }
  }
  _tf() { const d = this._stDrOv("dt", (this._tfD && this._tfD.d) || {}); return { series: [], found: [], ...d, cfg: { src: "auto", sensor: "", boerse: "auto", add: 18.6, vat: 19, down: 3, up: 4, res: "q", win_h: 3, ...(d.cfg || {}), nne: { on: false, ht_from: 17, ht_to: 20, ht_ct: 6.1, nt_from: 0, nt_to: 6, nt_ct: -4.2, ...((d.cfg || {}).nne || {}) }, devs: { ...((d.cfg || {}).devs || {}) }, alarm: this._tfAlarmCfg((d.cfg || {}).alarm) }, now: d.now || {}, devs: d.devs || [], alarm: d.alarm || {}, alog: d.alog || [] }; }
  _tfAlarmCfg(a = {}) { const x = a || {}; return { to: x.to || [], below: { on: false, ct: 20, ...(x.below || {}) }, above: { on: false, ct: 40, ...(x.above || {}) }, neg: { on: true, ...(x.neg || {}) }, tomorrow: { on: false, ...(x.tomorrow || {}) }, lead: x.lead || 0 }; }
  _tfHm(ts) { return ts == null ? "–" : new Date(ts * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
  _tfDayKey(ts) { const d = new Date(ts * 1000); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; }
  _tfIsTomorrow(ts) { const t = new Date(); t.setHours(24, 0, 0, 0); return ts * 1000 >= t.getTime(); }
  _tfWhen(ts) { return (this._tfIsTomorrow(ts) ? "morgen " : "") + this._tfHm(ts); }
  _tfLv(ct, avg, C) { if (ct == null || avg == null) return ""; if (ct < 0) return "neg"; if (ct <= avg - C.down) return "cheap"; if (ct >= avg + C.up) return "dear"; return "normal"; }
  _tfCol(lv) { return ({ cheap: "#22c55e", normal: "#94a3b8", dear: "#ef4444", neg: "#3b82f6" })[lv] || "#64748b"; }
  _tfName(lv) { return ({ cheap: "Günstig", normal: "Normal", dear: "Teuer", neg: "Negativ" })[lv] || "–"; }
  _tfCt(v, d = 1) { return v == null || !isFinite(v) ? "–" : num(v, d); }
  /* Tagesschnitt je Kalendertag (gewichtet), damit morgen nach seinem eigenen Schnitt gefärbt wird */
  _tfAvgs(ser) { const m = {}; ser.forEach((x) => { const k = this._tfDayKey(x.s); (m[k] = m[k] || [0, 0]); m[k][0] += x.ct * x.d; m[k][1] += x.d; }); return Object.fromEntries(Object.entries(m).map(([k, [a, w]]) => [k, a / w])); }
  _tfHourly(ser) { const by = new Map(); ser.forEach((x) => { const k = Math.floor(x.s / 3600) * 3600; if (!by.has(k)) by.set(k, []); by.get(k).push(x.ct); }); return [...by.entries()].map(([s, v]) => ({ s, d: 3600, ct: v.reduce((a, b) => a + b, 0) / v.length })); }
  /* Sonne aus Modul 16 (Stunde → kWh) als Zeitpunkte */
  _tfSun() {
    if (!this._mdState().on.sp) return null;
    if (!this._spD) { this._spLoad(); return null; }
    let C; try { C = this._spCalc(); } catch (_) { return null; }
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime() / 1000, d1 = new Date(d0); d1.setDate(d1.getDate() + 1); const t1 = d1.getTime() / 1000;
    const pts = [...(C.rows || []).map(([h, v]) => [t0 + h * 3600, v]), ...(C.tm || []).map(([h, v]) => [t1 + h * 3600, v])].filter((p) => isFinite(p[1]));
    return pts.some((p) => p[1] > 0.01) ? pts : null;
  }
  /* B1/B3 · Preisband: Balken je Viertelstunde/Stunde in Stufenfarbe, Jetzt-Linie, Schnitt gestrichelt, bestes Fenster umrandet, morgen hinterlegt */
  _tfBand(S, o = {}) {
    let ser = (S.series || []).filter((x) => x.ct != null && isFinite(x.ct));
    if (o.res === "h" && ser.length && ser[0].d < 3600) ser = this._tfHourly(ser);
    const avgs = this._tfAvgs(S.series || []);
    if (o.from != null) ser = ser.filter((x) => x.s + x.d > o.from);
    if (o.to != null) ser = ser.filter((x) => x.s < o.to);
    if (ser.length < 2) return "";
    const C = S.cfg, t0 = ser[0].s, t1 = ser[ser.length - 1].s + ser[ser.length - 1].d, span = t1 - t0, X = (t) => ((t - t0) / span) * 100;
    const vals = ser.map((x) => x.ct), mx = Math.max(...vals), mn = Math.min(...vals), neg = mn < 0;
    const lo = neg ? Math.min(mn * 1.15, -(mx - mn) * 0.16) : Math.max(0, mn - Math.max(2, (mx - mn) * 0.45)), hi = mx + Math.max(1, (mx - mn) * 0.12), H = 100, Y = (v) => H - ((v - lo) / (hi - lo)) * H, base = neg ? Y(0) : H;
    const gap = ser.length > 120 ? 0.12 : ser.length > 60 ? 0.2 : 0.35, now = Date.now() / 1000;
    const farben = [], fuell = (lv) => { const c = this._tfCol(lv); let i = farben.indexOf(c); if (i < 0) i = farben.push(c) - 1; return `url(#${gid}${i})`; }, gid = `tfg${this._tfGid = ((this._tfGid || 0) + 1) % 1e4}_`;
    const bars = ser.map((x) => { const l = X(x.s), w = Math.max(0.05, X(x.s + x.d) - l - gap), lv = this._tfLv(x.ct, avgs[this._tfDayKey(x.s)], C), y = Y(x.ct), past = x.s + x.d <= now;
      return `<rect x="${l.toFixed(3)}" y="${Math.min(y, base).toFixed(2)}" width="${w.toFixed(3)}" height="${Math.max(0.6, Math.abs(base - y)).toFixed(2)}" fill="${fuell(lv)}"${past ? ' opacity=".38"' : ""}><title>${this._tfWhen(x.s)} · ${this._tfCt(x.ct)} ct/kWh · ${this._tfName(lv)}</title></rect>`; }).join("");
    const tm = new Date(); tm.setHours(24, 0, 0, 0); const tms = tm.getTime() / 1000;
    const shade = tms > t0 && tms < t1 ? `<rect x="${X(tms).toFixed(3)}" y="0" width="${(100 - X(tms)).toFixed(3)}" height="${H}" class="tfmo"/>` : "";
    let sun = "";
    const SP = o.sun ? this._tfSun() : null;
    if (SP) { const smx = Math.max(...SP.map((p) => p[1])), pts = SP.filter((p) => p[0] + 3600 > t0 && p[0] < t1).map((p) => [Math.max(0, Math.min(100, X(p[0] + 1800))), H - (p[1] / smx) * H * 0.62]);
      if (pts.length > 2) sun = `<path d="M${pts[0][0].toFixed(2)} ${H}${pts.map((p) => `L${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("")}L${pts[pts.length - 1][0].toFixed(2)} ${H}Z" class="tfsun"/>`; }
    const avgT = S.today && S.today.avg != null ? S.today.avg : null, ya = avgT != null && avgT > lo && avgT < hi ? Y(avgT) : null;
    const B = o.best && o.best.e > t0 && o.best.s < t1 ? o.best : null;
    const nowL = now > t0 && now < t1 ? X(now) : null;
    const html = [];
    if (shade) html.push(`<span class="tfl mo" style="left:calc(${X(tms).toFixed(2)}% + 6px)">morgen</span>`);
    if (ya != null) html.push(`<span class="tfl av" style="top:${ya.toFixed(1)}%">Ø ${this._tfCt(avgT)} ct</span>`);
    if (nowL != null) html.push(`<span class="tfl nw" style="left:${nowL.toFixed(2)}%">jetzt</span>`);
    if (B && o.bestLbl !== false) html.push(`<span class="tfl bw${neg ? " up" : ""}" style="left:${((X(Math.max(B.s, t0)) + X(Math.min(B.e, t1))) / 2).toFixed(2)}%">günstigste ${S.cfg.win_h} Std.</span>`);
    const ticks = [], step = span > 30 * 3600 ? 6 : span > 14 * 3600 ? 3 : 2;
    for (let t = Math.ceil(t0 / 3600) * 3600; t < t1; t += 3600) { const h = new Date(t * 1000).getHours(); if (h % step === 0 && !(nowL != null && Math.abs(X(t) - nowL) < 2.5)) ticks.push(`<span style="left:${X(t).toFixed(2)}%">${String(h).padStart(2, "0")}</span>`); }
    return `<div class="tfband ${o.cls || ""}" style="--bh:${o.h || 150}px"><div class="tfplot"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>${glasBalken(gid, farben)}</defs>${shade}${sun}${bars}
        ${neg ? `<line x1="0" x2="100" y1="${base.toFixed(2)}" y2="${base.toFixed(2)}" class="tfzero"/>` : ""}${ya != null ? `<line x1="0" x2="100" y1="${ya.toFixed(2)}" y2="${ya.toFixed(2)}" class="tfavg"/>` : ""}
        ${B ? `<rect x="${X(Math.max(B.s, t0)).toFixed(3)}" y="2" width="${(X(Math.min(B.e, t1)) - X(Math.max(B.s, t0))).toFixed(3)}" height="${H - 2}" rx="1.2" class="tfbest"/>` : ""}
        ${nowL != null ? `<line x1="${nowL.toFixed(3)}" x2="${nowL.toFixed(3)}" y1="0" y2="${H}" class="tfnow"/>` : ""}</svg>${html.join("")}</div>
      ${o.axis === false ? "" : `<div class="tfax">${ticks.join("")}</div>`}</div>`;
  }
  _tfBest(S) { const b = S.best, bm = S.best_tomorrow; return bm && b && bm.avg < b.avg - 0.05 ? bm : b || bm; }
  _tfBanner(S) {
    const C = S.cfg, N = S.now, lv = N.lv || "normal", col = this._tfCol(lv), T = S.today || {}, M = S.tomorrow, best = this._tfBest(S), mv = MV.dt;
    const parts = [];
    if (N.until) { const nxt = (S.series || []).find((x) => x.s === N.until); parts.push(`${this._tfName(lv).toLowerCase()} bis ${this._tfWhen(N.until)}${nxt ? `, danach ${this._tfCt(nxt.ct)} ct` : ""}`); }
    else parts.push(this._tfName(lv).toLowerCase() + " bis zum Ende der bekannten Preise");
    if (best) parts.push(`günstigste ${C.win_h} Std. ${this._tfIsTomorrow(best.s) ? "morgen " : "ab "}${this._tfHm(best.s)}–${this._tfHm(best.e)} Uhr`);
    const d = N.ct != null && T.avg != null ? N.ct - T.avg : null;
    const chips = [`<span class="tflvp" style="--lc:${col}">${this._tfName(lv)}${d != null ? ` · ${d >= 0 ? "+" : "−"}${this._tfCt(Math.abs(d))} ct ${d >= 0 ? "über" : "unter"} Ø` : ""}</span>`];
    chips.push(`<span class="chip">${M ? `Morgen Ø ${this._tfCt(M.avg)} ct` : "Morgen ab ca. 13 Uhr"}</span>`);
    if (S.neg) chips.push(`<span class="chip tfneg">${ic("energy", 13)}Negativ ab ${this._tfWhen(S.neg.s)}</span>`);
    else if (M) chips.push(`<span class="chip">tiefster Preis morgen ${this._tfCt(M.min)} ct</span>`);
    const end = (S.series || []).length ? S.series[S.series.length - 1].s + S.series[S.series.length - 1].d : null;
    const band = this._tfBand(S, { from: Date.now() / 1000 - 2 * 3600, to: end, best, h: 132, cls: "tfbn" });
    {   /* Next: neuer Stil, das Preisband bleibt darunter */
      const dz = lv === "dear" ? "hint" : lv === "neg" || lv === "cheap" ? "ok" : "mut", pl = [d != null ? `${d >= 0 ? "+" : "−"}${this._tfCt(Math.abs(d))} ct ${d >= 0 ? "über" : "unter"} Ø` : "", M ? `Morgen Ø ${this._tfCt(M.avg)} ct` : "Morgen ab ca. 13 Uhr", S.neg ? `Negativ ab ${this._tfWhen(S.neg.s)}` : M ? `tiefster Preis morgen ${this._tfCt(M.min)} ct` : ""].filter(Boolean);
      return this._s2Modkopf("Strompreis", `${S.src_name || "–"} · ${parts.join(" · ")}`, this._s2Chip(this._tfName(lv), dz), [], `<div class="s2pills">${pl.map((c) => `<span>${esc(c)}</span>`).join("")}</div><div class="s2acts tfbi">${band}</div>`, `<div class="s2big"><b>${this._tfCt(N.ct)}<i>ct/kWh</i></b></div>`, "dt");
    }
    return `<div class="card tfbnr" style="--lc:${col}"><div class="tfbt"><div class="tfbl">${ic("chart", 15)}Strompreis jetzt · ${esc(S.src_name || "–")}</div>
        <div class="tfbb">${this._tfCt(N.ct)}<small>ct/kWh</small></div><div class="tfbs">${esc(parts.join(" · "))}</div><div class="tfbc">${chips.join("")}</div></div>
      <div class="tfbi">${band}${mv ? `<span class="mlv">v${esc(mv.v)} · Build ${mv.b}</span>` : ""}</div></div>`;
  }
  /* B2 · Kacheln 2.0: ruhig, Zustandspunkt, kein farbiger Rahmen */
  _tfTiles(S) {
    const C = S.cfg, N = S.now, T = S.today || {}, M = S.tomorrow, best = this._tfBest(S);
    const tile = (icon, name, val, unit, sub, lv) => { const c = lv ? this._tfCol(lv) : "#2dd4bf"; return `<div class="wxtl" style="--tc:${c}"><div class="wxth"><span class="wxti">${ic(icon, 20)}</span><i class="wxdot" aria-hidden="true"></i></div>
      <div class="wxtn">${name}</div><div class="wxtv">${val}${unit ? `<small>${unit}</small>` : ""}</div><div class="wxts">${sub}</div></div>`; };
    const lvH = this._tfLv(N.next_h, T.avg, C), up = N.next_h != null && N.ct != null ? N.next_h - N.ct : null;
    const out = [
      tile("bolt", "Jetzt", this._tfCt(N.ct), "ct", `${this._tfName(N.lv).toLowerCase()}${N.until ? " · bis " + this._tfWhen(N.until) : ""}`, N.lv),
      tile("up", "Nächste Stunde", this._tfCt(N.next_h), "ct", up == null ? "–" : Math.abs(up) < 0.3 ? "→ etwa gleich" : up > 0 ? "↗ wird teurer" : "↘ wird günstiger", lvH),
      tile("clock", "Bestes Fenster", best ? this._tfHm(best.s) : "–", best ? "Uhr" : "", best ? `${this._tfIsTomorrow(best.s) ? "morgen" : "heute"} · Ø ${this._tfCt(best.avg)} ct` : "Zu wenig Preise", best ? this._tfLv(best.avg, T.avg, C) || "cheap" : ""),
      M ? tile("today", "Morgen", this._tfCt(M.avg), "ct Ø", T.avg != null ? `${M.avg <= T.avg ? "−" : "+"}${this._tfCt(Math.abs(M.avg - T.avg))} ct zu heute` : `${this._tfCt(M.min)} bis ${this._tfCt(M.max)} ct`, T.avg != null && M.avg <= T.avg ? "cheap" : "normal")
        : tile("today", "Morgen", "–", "", "noch nicht veröffentlicht · ab ca. 13 Uhr", ""),
      S.saved_m && S.saved_m.n ? tile("chart", "Gespart im Monat", `${S.saved_m.save >= 0 ? "" : "−"}${num(Math.abs(S.saved_m.save), 2)}`, "€", `${S.saved_m.save >= 0 ? "gegenüber Festpreis" : "mehr als mit Festpreis"} · ${num(S.saved_m.kwh, 0)} kWh${S.saved_m.est ? " · teils geschätzt" : ""}`, S.saved_m.save >= 0 ? "cheap" : "dear")
        : S.neg ? tile("energy", "Negativer Preis", this._tfWhen(S.neg.s).replace("morgen ", ""), "Uhr", `${this._tfIsTomorrow(S.neg.s) ? "morgen" : "heute"} · bis ${this._tfCt(S.neg.min)} ct`, "neg")
        : tile("alert", "Teuerste Zeit", S.dear ? this._tfHm(S.dear.s) : "–", S.dear ? "Uhr" : "", S.dear ? `${this._tfIsTomorrow(S.dear.s) ? "morgen" : "heute"} · ${this._tfCt(S.dear.ct)} ct` : "–", S.dear ? "dear" : "")];
    return `<div class="wxtiles tftiles">${out.join("")}</div>`;
  }
  /* B3 · Heute und morgen in einem Band */
  _tfDays(S) {
    const res = this._tfView || S.cfg.res || "q", q = (S.series || []).some((x) => x.d < 3600), sun = !!this._tfSun(), wk = (S.week || []).length >= 2;
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const end = (S.series || []).length ? S.series[S.series.length - 1].s + S.series[S.series.length - 1].d : null;
    const leg = [["cheap", "günstig"], ["normal", "normal"], ["dear", "teuer"], ["neg", "negativ"]].map(([k, t]) => `<span><i style="background:${this._tfCol(k)}"></i>${t}</span>`).join("") + (sun ? `<span><i class="sn"></i>${ic("sun", 12)}Sonne (Modul 16)</span>` : "");
    const M = S.tomorrow, T = S.today;
    return `<div class="card"><div class="wxtlh"><h2>${ic("chart", 18)}Heute und morgen</h2>${q || wk ? `<div class="seg wxseg">${q ? `<button class="${res === "q" ? "sel" : ""}" data-act="tfxview" data-k="q">15 Min.</button>` : ""}<button class="${res === "h" ? "sel" : ""}" data-act="tfxview" data-k="h">Stunden</button>${wk ? `<button class="${res === "w" ? "sel" : ""}" data-act="tfxview" data-k="w">Woche</button>` : ""}</div>` : ""}</div>
      ${res === "w" && wk ? this._tfWeek(S) : this._tfBand(S, { from: d0.getTime() / 1000, to: end, res, best: S.best_tomorrow || S.best, sun: true, h: 190 })}
      <div class="tfleg">${leg}</div>
      <div class="tfdays"><div><span class="mut">Heute</span><b>Ø ${this._tfCt(T && T.avg)} ct</b><small>${T ? `${this._tfCt(T.min)} bis ${this._tfCt(T.max)} ct · ${num(T.hours, 0)} Std.` : "–"}</small></div>
        <div><span class="mut">Morgen</span><b>${M ? `Ø ${this._tfCt(M.avg)} ct` : "noch offen"}</b><small>${M ? `${this._tfCt(M.min)} bis ${this._tfCt(M.max)} ct${M.neg ? ` · ${M.neg} × negativ` : ""}` : "Die Börse veröffentlicht gegen 13 Uhr, der Dienst holt sie dann von selbst."}</small></div></div></div>`;
  }
  /* Günstigste Zeiten ab jetzt (je eine Stunde, ohne Überschneidung) */
  _tfSlots(S) {
    const N = S.now, sl = S.slots || [], T = S.today || {}, mx = Math.max(1, ...sl.map((x) => Math.abs(x.avg)), N.ct || 0);
    if (!sl.length) return "";
    const rows = sl.map((x, i) => { const sv = N.ct != null ? N.ct - x.avg : null, lv = this._tfLv(x.avg, T.avg, S.cfg) || "cheap";
      return `<div class="tfsl"><span class="tfrk">${i + 1}</span><div class="tfst"><b>${this._tfIsTomorrow(x.s) ? "Morgen " : ""}${this._tfHm(x.s)}–${this._tfHm(x.e)} Uhr</b><small>${sv != null && sv > 0.05 ? `${this._tfCt(sv)} ct günstiger als jetzt` : "etwa wie jetzt"}</small></div>
        <div class="tfsb"><i style="width:${Math.max(6, (Math.abs(x.avg) / mx) * 100).toFixed(0)}%;background:${this._tfCol(lv)}"></i></div><b class="tfsv">${this._tfCt(x.avg)}<small> ct</small></b></div>`; }).join("");
    return `<div class="card"><h2>${ic("clock", 18)}Günstigste Stunden ab jetzt</h2>${rows}<div class="gst" style="margin-top:6px">Je eine Stunde, ohne Überschneidung – zum Waschen, Spülen, Laden oder Heizen.</div></div>`;
  }
  _tfSrcCard(S) {
    const C = S.cfg, res = (S.series || []).some((x) => x.d < 3600) ? "15 Minuten" : (S.series || []).length > 2 ? "Stunden" : "–";
    const row = (k, v) => `<div><span class="mut">${k}</span><b>${v}</b></div>`;
    return `<div class="card"><h2>${ic("sliders", 18)}Woher die Preise kommen</h2><div class="spsrc">
      ${row("Quelle", esc(S.src_name || "–") + (C.src === "auto" ? " · automatisch" : ""))}${row("Auflösung", res)}
      ${row("Preis", S.boerse ? `Endpreis aus Börsenpreis + ${this._tfCt(C.add, 2)} ct, ${num(C.vat, 0)} % MwSt.` : S.src === "tibber" || S.src === "octopus" ? `Endpreis von ${S.src === "tibber" ? "Tibber" : "Octopus"}` : "wie geliefert")}
      ${row("Gespeicherte Tage", `${S.hist_days || 0} von 400`)}${C.nne.on ? row("Netzentgelt", `zeitvariabel · ${C.nne.ht_from}–${C.nne.ht_to} Uhr +${this._tfCt(C.nne.ht_ct)} ct`) : ""}
      ${S.note ? `<div class="spsrcw">${ic("alert", 14)}${esc(S.note)}</div>` : ""}</div></div>`;
  }
  _dtPage() {
    this._tfLoad();
    const S = this._tf(), adm = this._hass.user && this._hass.user.is_admin;
    const n2 = !!(this._n2DtAn && this._n2DtAn()), W = (h) => (n2 ? this._n2DtPage({ S, adm, leer: h }) : h);
    if (!this._tfD) return W(`<div class="card empty">${ic("chart", 30)}<div style="margin-top:8px">Preise werden geladen …</div></div>`);
    if (S.error || !S.src) return W(`${this._betaBox("Modul 14 holt die Preise jetzt selbst – direkt von Tibber oder Octopus Energy oder aus einem Preis-Sensor.")}<div class="card empty">${ic("chart", 30)}
      <div style="margin-top:8px"><b>Noch keine Strompreise.</b><br>Verbinde Tibber oder Octopus Energy im Store oder wähle einen Preis-Sensor mit Preisliste (Tibber, Nord Pool, EPEX Spot, aWATTar …). Ohne beides gilt der Festpreis aus den Haus-Werten.</div>
      ${adm ? `<button class="btn2 pri" style="margin-top:12px" data-act="tfxopen">${ic("sliders", 16)} Quelle wählen</button>` : ""}</div>`);
    if (S.src === "fix") return W(`${this._betaBox("Mit einem Festpreis gibt es keine günstigen Zeiten. Verbinde Tibber oder Octopus Energy oder wähle einen Preis-Sensor.")}
      <div class="card"><h2>${ic("bolt", 18)}Festpreis</h2><div class="wxtiles tftiles"><div class="wxtl" style="--tc:#2dd4bf"><div class="wxtn">Arbeitspreis</div><div class="wxtv">${this._tfCt(S.now.ct)}<small>ct/kWh</small></div><div class="wxts">aus den Haus-Werten</div></div></div>
      ${adm ? `<button class="btn2" style="margin-top:12px" data-act="tfxopen">${ic("sliders", 16)} Quelle wählen</button>` : ""}</div>${this._tfSrcCard(S)}`);
    if (n2) return this._n2DtPage({ S, adm });
    return `${this._tfBanner(S)}${this._tfTiles(S)}${this._betaBox("Neu in v0.9: „Lohnt sich dein Tarif?“, Wochenansicht und „Daten prüfen“ in den Einstellungen.")}
      ${this._ehTarifCard(S)}${this._tfDevCard(S)}${this._tfDays(S)}${this._tfCheckCard(S)}<div class="wxcols">${this._tfSlots(S)}${this._tfAlarmCard(S)}</div>${this._tfSrcCard(S)}`;
  }
  /* Startseite: Preis, Stufe, Mini-Band der nächsten 12 Stunden */
  _tfStartK(K) {
    this._tfLoad(); if (!this._tfD) this._tfWantR = true;
    const S = this._tf(); if (!this._tfD || S.error || !S.src || S.now.ct == null) return null;
    const N = S.now, now = Date.now() / 1000, sl = (S.slots || [])[0];
    K.v = this._tfCt(N.ct); K.u = "ct"; K.l1 = `${this._tfName(N.lv).toLowerCase()}${N.until ? " bis " + this._tfHm(N.until) : ""}`;
    if (S.src !== "fix" && sl) K.l2 = N.lv === "cheap" || N.lv === "neg" ? "jetzt günstig" : `günstig ab ${this._tfWhen(sl.s)}`;
    K.z = N.lv === "dear" ? "hint" : N.lv === "neg" ? "act" : "ok";
    if (S.src !== "fix") K.gr = this._tfBand(S, { from: now - 1800, to: now + 12 * 3600, res: "h", h: 40, axis: false, bestLbl: false, cls: "tfmini" }).replace(/<span class="tfl[^>]*>[^<]*<\/span>/g, "");
    return K;
  }
  /* ================= v0.8 · C1 Bestes Fenster je Gerät ================= */
  _tfDur(sec) { const m = Math.round(sec / 300) * 5, h = Math.floor(m / 60); return h ? `${h} Std.${m % 60 ? ` ${String(m % 60).padStart(2, "0")} Min.` : ""}` : `${m} Min.`; }
  _tfDevCard(S) {
    const all = S.devs || [], adm = this._hass.user && this._hass.user.is_admin;
    if (!this._mdState().on.gs) return "";
    if (!all.length) return `<div class="card"><h2>${ic("clock", 18)}Bestes Fenster je Gerät</h2><div class="mut sm">Lege in Modul 4 Geräte mit Leistungsmessung an (Waschmaschine, Trockner, Spülmaschine …). Nach zwei Läufen kennt Modul 14 die Laufzeit und schlägt die günstigste Startzeit vor.</div></div>`;
    const on = all.filter((x) => x.on), rows = on.map((d) => {
      const T = GS_TYP[d.typ] || {}, w = d.w, lv = w ? this._tfLv(w.avg, (S.today || {}).avg, S.cfg) || "cheap" : "";
      const sub = w ? `${this._tfDur(d.dur)} (gelernt, ${d.n} Läufe)${d.curve ? " · Kurve" : ""} · ${w.sun >= 10 ? `${w.sun} % Sonne + Preis` : "Preis"}${d.by != null ? ` · fertig bis ${d.by} Uhr` : ""}${d.from != null ? ` · ab ${d.from} Uhr` : ""}`
        : d.running ? "läuft gerade" : d.n < 2 ? `Noch zu wenig Läufe (${d.n} von 2) – Modul 4 lernt die Laufzeit` : "Kein passendes Fenster in den bekannten Preisen";
      const when = w ? (w.now ? "jetzt" : `${this._tfIsTomorrow(w.s) ? "morgen " : "heute "}${this._tfHm(w.s)}`) : "–";
      const det = w ? `Ø ${this._tfCt(w.avg)} ct${w.save >= 0.01 ? ` · −${num(w.save, 2)} € gg. jetzt` : w.now ? " · jetzt am günstigsten" : ""}` : "";
      const btn = !w || !adm ? "" : w.now ? `<span class="tfbadge ok">Jetzt starten</span>` : d.rem ? `<button class="tfbadge on" data-act="tfxrem" data-k="${esc(d.id)}" title="Erinnerung löschen">${ic("bell", 13)}${this._tfHm(d.rem)}</button>` : `<button class="tfbadge" data-act="tfxrem" data-k="${esc(d.id)}">Erinnern</button>`;
      return `<div class="tfdev ${w ? "" : "off"}" style="--lc:${this._tfCol(lv)}"><span class="tfdi">${ic(T.i || "plug", 20)}</span><div class="tfdn"><b>${esc(d.name)}</b><small>${esc(sub)}</small></div>
        <div class="tfdw"><b>${when}</b><small>${det}</small></div>${btn}</div>`; }).join("");
    const offN = all.length - on.length;
    return `<div class="card"><div class="wxtlh"><h2>${ic("clock", 18)}Bestes Fenster je Gerät</h2>${adm ? `<button class="ibtn" data-act="tfxopen" data-k="g" aria-label="Geräte wählen">${ic("sliders", 16)}</button>` : ""}</div>
      ${rows || `<div class="mut sm">Kein Gerät gewählt.</div>`}
      <div class="gst" style="margin-top:8px">Laufzeit und Verbrauch gelernt aus Modul 4, bewertet mit Preis × Verbrauchsverlauf${S.cfg.sun ? "; erwartete Sonne zählt mit dem Einspeisepreis" : ""}. „Erinnern“ meldet sich zur Startzeit.${offN ? ` ${offN} ${offN === 1 ? "Gerät" : "Geräte"} ohne Fenster (z. B. Kühlschrank) – in den Einstellungen wählbar.` : ""}</div></div>`;
  }
  /* ================= v0.8 · C2 Preisalarm ================= */
  _tfAlarmCard(S) {
    const A = S.cfg.alarm, V = S.alarm || {}, adm = this._hass.user && this._hass.user.is_admin;
    const per = (p) => p ? `${this._tfIsTomorrow(p.s) ? "morgen " : p.s * 1000 <= Date.now() ? "jetzt bis " : "heute "}${p.s * 1000 <= Date.now() ? "" : this._tfHm(p.s) + "–"}${this._tfHm(p.e)}` : "nicht in Sicht";
    const sw = (k, on) => adm ? `<button class="sw ${on ? "on" : ""}" data-act="tfxal" data-k="${k}" aria-pressed="${!!on}" aria-label="Alarm ${k}"></button>` : "";
    const row = (k, icon, col, name, chip) => `<div class="tfal"><span class="tfai" style="color:${col}${icon === "down" ? ";transform:rotate(180deg)" : ""}">${ic(icon === "down" ? "up" : icon, 17)}</span><b>${name}</b>${chip ? `<span class="chip">${esc(chip)}</span>` : ""}${sw(k, A[k].on)}</div>`;
    const tgt = (V.targets || []).length, log = (S.alog || []).slice(0, 3);
    return `<div class="card"><div class="wxtlh"><h2>${ic("bell", 18)}Preisalarm</h2>${adm ? `<button class="ibtn" data-act="tfxopen" data-k="m" aria-label="Preisalarm einstellen">${ic("sliders", 16)}</button>` : ""}</div>
      ${row("below", "down", "#22c55e", `Unter ${this._tfCt(A.below.ct, A.below.ct % 1 ? 1 : 0)} ct`, per(V.below))}
      ${row("neg", "energy", "#3b82f6", "Negativer Preis", per(V.neg))}
      ${row("above", "up", "#ef4444", `Über ${this._tfCt(A.above.ct, A.above.ct % 1 ? 1 : 0)} ct`, per(V.above))}
      ${row("tomorrow", "today", "#2dd4bf", "Preise für morgen da", V.tomorrow ? "heute schon da" : "ab ca. 13 Uhr · mit Kurzfassung")}
      <div class="gst" style="margin-top:6px">${tgt ? `Meldung an ${(V.an || V.targets).map((x) => esc(this._tfDienst(x))).join(", ")}` : "Noch kein Meldedienst gewählt"} · je Zeitraum höchstens einmal${A.lead ? ` · ${A.lead} Min. vorher` : ""}.</div>
      ${log.length ? `<div class="tflog">${log.map((x) => `<div><small>${new Date(x.t * 1000).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</small><span><b>${esc(x.title)}</b> ${esc(x.msg)}</span></div>`).join("")}</div>` : ""}</div>`;
  }
  _tfDienst(n) { return String(n || "").replace(/^notify\./, "").replace(/^mobile_app_/, "").replace(/_/g, " ").replace(/\b\p{L}/gu, (c) => c.toUpperCase()).replace(/\bIphone\b/g, "iPhone").replace(/\bIpad\b/g, "iPad"); }
  /* ---------- Einstellungen (Reiter Quelle · Preis · Geräte · Meldungen) ---------- */
  _tfSave(cfg) {
    if (!(this._tfD && this._tfD.d && this._tfD.d.cfg)) { this._toast("Noch nicht geladen, bitte kurz warten und nochmal versuchen"); return; }
    if (this._stDrOn("dt")) { this._stDrSet("dt", this._tfD.d.cfg, cfg, this._tf().cfg); this._renderModal(); return; }
    this._tfD = { d: { ...this._tf(), cfg }, ts: Date.now() };
    clearTimeout(this._tfT);
    this._tfT = setTimeout(() => {
      this._tfT = null;
      this._hass.callWS({ type: "fenster_heizung/tarif_set", cfg: this._tf().cfg }).then((r) => { this._tfD = { d: r || {}, ts: Date.now() }; this._tfRedraw(); this._render(); })
        .catch(() => this._toast("Die Einstellung konnte nicht gespeichert werden"));
    }, 500);
    this._render(); this._renderModal();
  }
  _tfPatch(fn) { const c = JSON.parse(JSON.stringify(this._tf().cfg)); fn(c); this._tfSave(c); }
  _tfAct(a, b) {
    const k = b.dataset.k, s = Number(b.dataset.s), S0 = this._tf();
    if (a === "tfxopen") { if (k) this._tfTab = k; this._tfLoad(true); if (this._meAbo) this._meAbo(); this._modal = { type: "tfset" }; this._renderModal(); return; }
    if (a === "tfxview") { this._tfView = k; this._render(); return; }
    if (a === "tfxtab") { this._tfTab = k; this._renderModal(); return; }
    if (a === "tfxsrc") { this._tfPatch((c) => { c.src = k; }); return; }
    if (a === "tfxoct") { if (this._stDrGuard()) return; this._act("igoc", b); if (this._modal) this._modal.heim = "tfset"; return; }
    if (a === "tfxtib") { if (this._stDrGuard()) return; this._act("igtb", b); if (this._modal) this._modal.heim = "tfset"; return; }
    if (a === "tfxruhe") { if (this._stDrGuard()) return; this._modal = null; this._renderModal(); this._stOpen = true; this._act("mdsta", { dataset: { k: "me" } }); return; }
    if (a === "tfxdc") { this._tfDc = !this._tfDc; this._renderModal(); return; }
    if (a === "tfxbo") { this._tfPatch((c) => { c.boerse = k; }); return; }
    if (a === "tfxres") { this._tfView = null; this._tfPatch((c) => { c.res = k; }); return; }
    if (a === "tfxnne") { this._tfPatch((c) => { c.nne.on = !c.nne.on; }); return; }
    if (a === "tfxrem") { const on = !(this._tf().devs || []).find((x) => x.id === k && x.rem); this._hass.callWS({ type: "fenster_heizung/tarif_remind", dev: k, on }).then((r) => { if (r.snap) this._tfD = { d: { ...this._tf(), ...r.snap }, ts: Date.now() }; this._toast(r.ok ? (on ? `Erinnerung um ${this._tfHm(r.ts)} Uhr gestellt` : "Erinnerung gelöscht") : r.msg || "Das hat nicht geklappt"); this._render(); }).catch(() => this._toast("Das hat nicht geklappt")); return; }
    if (a === "tfxal") { this._tfPatch((c) => { c.alarm[k].on = !c.alarm[k].on; }); return; }
    if (a === "tfxns") { this._tfPatch((c) => { const t = c.alarm.to; c.alarm.to = t.includes(k) ? t.filter((x) => x !== k) : [...t, k]; }); return; }
    if (a === "tfxlead") { this._tfPatch((c) => { c.alarm.lead = Number(k); }); return; }
    if (a === "tfxsun") { this._tfPatch((c) => { c.sun = !c.sun; }); return; }
    if (a === "tfxdev") { const D = (this._tf().devs || []).find((x) => x.id === k); this._tfPatch((c) => { const o = c.devs[k] || {}; c.devs[k] = { ...o, on: !(D ? D.on : o.on) }; }); return; }
    if (a === "tfxtest") { if (this._stDrN && this._stDrN()) { this._toast("Erst speichern, dann testen"); return; } this._hass.callWS({ type: "fenster_heizung/tarif_test" }).then((r) => this._toast(r && r.sent ? `Test an ${r.sent} ${r.sent === 1 ? "Dienst" : "Diensten"} gesendet` : "Kein Benachrichtigungsdienst gewählt")).catch(() => this._toast("Test fehlgeschlagen")); return; }
    if (a === "tfxck" || a === "tfxckp") { const C = this._tfCk || {}, per = a === "tfxck" ? k : C.per || "m"; let ref = C.ref || "";
      if (a === "tfxckp") { const st = Number(k); if (per === "y") ref = String(Number(ref.slice(0, 4)) + st); else { const d = new Date(Number(ref.slice(0, 4)), Number(ref.slice(5, 7)) - 1 + st, 1); ref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; } }
      else ref = per === "y" ? (ref || "").slice(0, 4) : (C.per === "y" ? "" : ref);
      this._tfCkLoad(per, ref); return; }
    if (a === "tfxcmpreset") { this._tfPatch((c) => { c.cmp = { ...(c.cmp || {}), ct: null }; }); this._tfCk = null; return; }
    if (a === "tfxstep") {
      const R = { add: [0, 60, 2], vat: [0, 30, 1], down: [0.5, 20, 1], up: [0.5, 20, 1], win_h: [1, 8, 0], ht_ct: [-30, 30, 2], nt_ct: [-30, 30, 2], a_below: [-20, 100, 1], a_above: [0, 150, 1], c_ct: [1, 100, 2], c_base: [-50, 50, 2] }[k];
      if (!R) return;
      this._tfPatch((c) => {
        let o = c, f = k;
        if (k.startsWith("ht_") || k.startsWith("nt_")) o = c.nne;
        else if (k.startsWith("a_")) { o = c.alarm[k.slice(2)]; f = "ct"; }
        else if (k.startsWith("c_")) { c.cmp = { ct: null, base: 0, ...(c.cmp || {}) }; o = c.cmp; f = k.slice(2); if (o.ct == null && f === "ct") o.ct = (this._tfCk && this._tfCk.d && this._tfCk.d.cmp_ct) || (S0.fix_ct != null ? S0.fix_ct : 30); }
        o[f] = Math.round(Math.max(R[0], Math.min(R[1], (Number(o[f]) || 0) + s)) * 10 ** R[2]) / 10 ** R[2];
      });
    }
  }
  /* Auswahlfelder der Einstellungen */
  _tfChange(t) {
    const f = t.dataset.f, k = t.dataset.k, v = t.value;
    if (f === "tfxsens") { this._tfPatch((c) => { c.sensor = v; }); return true; }
    if (f === "tfxh") { this._tfPatch((c) => { c.nne[k] = Number(v); }); return true; }
    if (f === "tfxby" || f === "tfxfrom") { const D = (this._tf().devs || []).find((x) => x.id === k), w = v === "" ? null : Number(v); this._tfPatch((c) => { const o = c.devs[k] || { on: D ? D.on : true }; c.devs[k] = { on: o.on !== false, by: o.by ?? null, from: o.from ?? null, [f === "tfxby" ? "by" : "from"]: w }; }); return true; }
    return false;
  }
  /* ================= v0.9 · A7 „Lohnt sich dein Tarif?“ · A3 Woche · A9 Daten prüfen · A10 Hinweis auf der Startseite ================= */
  _tfCkLoad(per, ref) {
    if (!this._hass) return;
    this._tfCk = { ...(this._tfCk || {}), per: per || "m", ref: ref || "", busy: true };
    this._hass.callWS({ type: "fenster_heizung/tarif_check", per: per || "m", ref: ref || "" }).then((r) => { this._tfCk = { per: r.per, ref: r.ref, d: r, ts: Date.now() }; })
      .catch(() => { this._tfCk = { per: per || "m", ref: ref || "", d: { error: true }, ts: Date.now() }; }).finally(() => { this._tfWantR = true; this._tfRedraw(); this._render(); });
  }
  _tfCheckCard(S) {
    const K = this._tfCk;
    if (!K || (!K.d && !K.busy) || (K.d && Date.now() - (K.ts || 0) > 600000 && !K.busy)) { if (!K || !K.busy) this._tfCkLoad(K ? K.per : "m", K ? K.ref : ""); }
    const R = (K && K.d) || null, per = (K && K.per) || "m";
    const head = `<div class="wxtlh"><h2>${ic("chart", 18)}Lohnt sich dein Tarif?</h2><div class="seg wxseg"><button class="${per === "m" ? "sel" : ""}" data-act="tfxck" data-k="m">Monat</button><button class="${per === "y" ? "sel" : ""}" data-act="tfxck" data-k="y">Jahr</button></div></div>`;
    if (!R) return `<div class="card">${head}<div class="mut sm">Wird gerechnet …</div></div>`;
    if (R.error) return `<div class="card">${head}<div class="mut sm">Der Tarif-Check ist gerade nicht verfügbar.</div></div>`;
    const MONL = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    const nav = `<div class="tfckn"><button class="ibtn" data-act="tfxckp" data-k="-1" aria-label="zurück">‹</button><b>${esc(R.title)}</b><button class="ibtn" data-act="tfxckp" data-k="1" aria-label="weiter">›</button></div>`;
    if (!R.n) {
      const why = !R.eb ? "Dafür braucht es das Haus-Energiebuch (Einstellungen → Haus → Energiequellen mit Netz-Sensor)." : !R.first ? "Die Preis-Historie ist noch leer – sie füllt sich ab heute jeden Tag." : `Für diesen Zeitraum gibt es keine Preise oder keinen Verbrauch. Preise sind gespeichert seit ${new Date(R.first).toLocaleDateString("de-DE")}.`;
      return `<div class="card">${head}${nav}<div class="mut sm" style="margin-top:6px">${why}</div></div>`;
    }
    if (!R.ready) {  // Kein Ergebnis gegen einen Standardwert: erst mit eigenem Vergleichspreis und genug Tagen Daten
      const need = R.need || 7, have = Math.min(R.have || 0, need), left = need - have;
      const msg = R.cmp_own ? `Noch ${left} ${left === 1 ? "Tag" : "Tage"} Daten, dann steht hier dein Ergebnis.` : "Trage deinen Vergleichspreis ein, zum Beispiel das Angebot deines alten Anbieters. Ohne eigenen Preis gibt es kein Ergebnis, denn ein Standardwert wäre keine faire Grundlage.";
      const bar = `<div style="height:6px;border-radius:3px;background:rgba(128,128,128,.25);margin:10px 0 4px"><i style="display:block;height:100%;width:${(have / need * 100).toFixed(0)}%;border-radius:3px;background:#22c55e"></i></div><small class="mut">Tag ${have} von ${need}${R.cmp_own ? "" : " · Vergleichspreis fehlt"}</small>`;
      return `<div class="card">${head}${nav}<div class="gst" style="margin-top:8px">${esc(msg)}${this._admin() && !R.cmp_own ? ` <button class="lnk" data-act="tfxopen" data-k="p">Vergleichspreis eintragen</button>` : ""}</div>${bar}</div>`;
    }
    const sv = R.save, tile = (l, v, s, c) => `<div class="tfckt"><span class="mut">${l}</span><b${c ? ` style="color:${c}"` : ""}>${v}</b><small>${s}</small></div>`;
    const tiles = `<div class="tfcks">${tile(`Bezahlt (${esc(S.src_name || "dynamisch")})`, `${num(R.paid, 2)} €`, `Ø ${this._tfCt(R.ct)} ct/kWh · ${num(R.kwh, 0)} kWh`)}
      ${tile("Mit Festpreis wäre", `${num(R.fix, 2)} €`, `${this._tfCt(R.cmp_ct, 2)} ct/kWh${R.cmp_own ? "" : " laut Haus-Werten"}${R.base ? ` · ${R.base > 0 ? "+" : "−"}${num(Math.abs(R.base), 2)} € Grundgebühr` : ""}`)}
      ${tile(sv >= 0 ? "Ersparnis" : "Mehrkosten", `${sv >= 0 ? "+" : "−"}${num(Math.abs(sv), 2)} €`, R.fix > 0 ? `${num(Math.abs(sv) / R.fix * 100, 0)} % ${sv >= 0 ? "günstiger" : "teurer"}` : "", sv >= 0 ? "#22c55e" : "#ef4444")}</div>`;
    const rows = per === "y" ? (R.months || []).map((m) => ({ l: MONL[Number(m.m.slice(5, 7)) - 1].slice(0, 3), ct: m.ct, t: `${MONL[Number(m.m.slice(5, 7)) - 1]}: ${num(m.paid, 2)} € statt ${num(m.fix, 2)} € · Ø ${this._tfCt(m.ct)} ct${m.est ? ` · ${m.est} Tage geschätzt` : ""}`, est: m.est >= m.n, lv: m.save >= 0 ? "cheap" : "dear" }))
      : (R.days || []).map((d) => ({ l: String(Number(d.d.slice(8, 10))), ct: d.ct, t: `${new Date(d.d).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" })}: ${num(d.kwh, 1)} kWh · Ø ${this._tfCt(d.ct)} ct · ${num(d.paid, 2)} €${d.est ? " · geschätzt" : ""}`, est: d.est, lv: d.lv }));
    const n = per === "y" ? 12 : Math.max(28, rows.length), mx = Math.max(R.cmp_ct, ...rows.map((r) => r.ct || 0)) * 1.12, fy = 100 - (R.cmp_ct / mx) * 100;
    const bars = rows.map((r) => `<div class="tfckb${r.est ? " est" : ""}" title="${esc(r.t)}"><i style="height:${Math.max(2, ((r.ct || 0) / mx) * 100).toFixed(1)}%;background:${this._tfCol(r.lv || "normal")}"></i><small>${r.l}</small></div>`).join("");
    const chart = `<div class="tfckc" style="--n:${n}"><div class="tfckf" style="top:${fy.toFixed(1)}%"><span>Festpreis ${this._tfCt(R.cmp_ct)} ct</span></div>${bars}</div>`;
    const note = [per === "y" ? "Balken: dein Ø Preis je Monat, grün = günstiger als Festpreis." : "Balken: dein Ø Preis je Tag (nach Verbrauch gewichtet), Farbe = Preisstufe.", R.est ? `${R.est} ${R.est === 1 ? "Tag" : "Tage"} aus Tageswerten geschätzt (blass)${R.hours_from ? `, Stundenwerte ab ${new Date(R.hours_from).toLocaleDateString("de-DE")}` : ""}.` : "", "Gerechnet mit deinem Netzbezug aus dem Haus-Energiebuch, ohne Solarstrom und Akku."].filter(Boolean).join(" ");
    return `<div class="card">${head}${nav}${tiles}${chart}<div class="gst" style="margin-top:8px">${esc(note)}${this._admin() ? ` <button class="lnk" data-act="tfxopen" data-k="p">Vergleichspreis ändern</button>` : ""}</div></div>`;
  }
  _tfWeek(S) {
    const W = S.week || [], C = S.cfg, td = new Date(), today = `${td.getFullYear()}-${String(td.getMonth() + 1).padStart(2, "0")}-${String(td.getDate()).padStart(2, "0")}`;
    const all = W.flatMap((d) => [d.min, d.max]), lo = Math.min(0, ...all), hi = Math.max(...all) * 1.08, Y = (v) => 100 - ((v - lo) / (hi - lo)) * 100;
    const cols = W.map((d) => { const lv = d.neg ? "neg" : this._tfLv(d.avg, W.reduce((a, x) => a + x.avg, 0) / W.length, C) || "normal", dt = new Date(d.d + "T12:00:00");
      return `<div class="tfwk${d.tomorrow ? " tm" : ""}" title="${esc(dt.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }))}: Ø ${this._tfCt(d.avg)} ct · ${this._tfCt(d.min)} bis ${this._tfCt(d.max)} ct${d.neg ? ` · ${d.neg} × negativ` : ""}">
        <div class="tfwkp"><span class="tfwkr" style="top:${Y(d.max).toFixed(1)}%;bottom:${(100 - Y(d.min)).toFixed(1)}%"></span>${d.neg ? `<span class="tfwkn" style="top:${Y(d.min).toFixed(1)}%"></span>` : ""}<span class="tfwka" style="top:${Y(d.avg).toFixed(1)}%;--c:${this._tfCol(lv)}"></span><em style="top:${Y(d.avg).toFixed(1)}%">${this._tfCt(d.avg, 0)}</em></div>
        <small>${d.tomorrow ? "morgen" : d.d === today ? "heute" : dt.toLocaleDateString("de-DE", { weekday: "short" })}</small></div>`; }).join("");
    return `<div class="tfwkc">${cols}</div><div class="mut sm" style="margin-top:6px">Punkt: Tagesschnitt in Stufenfarbe · Säule: günstigste bis teuerste Zeit · blau: negative Preise. Aus der eigenen Preis-Historie.</div>`;
  }
  /* A10: Hinweis auf der Startseite, sobald negative Preise bekannt sind („Später“ und „Ansehen“ kommen von der Hinweise-Zentrale) */
  _tfHint() {
    this._tfLoad();
    const S = this._tf();
    if (!this._tfD || S.error || !S.neg || S.src === "fix") return null;
    const ser = (S.series || []).filter((x) => x.s + x.d > Date.now() / 1000), i0 = ser.findIndex((x) => x.s === S.neg.s);
    let e = S.neg.s; for (let i = Math.max(0, i0); i < ser.length && ser[i].ct < 0; i++) e = ser[i].s + ser[i].d;
    const tm = this._tfIsTomorrow(S.neg.s), now = S.neg.s * 1000 <= Date.now();
    return { k: `tf:neg:${S.neg.s}`, i: "energy", hd: "pvRoof", mod: "dt", src: "Modul 14", c: "in", r: tm ? "morgen" : now ? "jetzt" : "heute",
      t: `${now ? "Jetzt" : tm ? "Morgen" : "Heute"} ${now ? "bis " + this._tfHm(e) : this._tfHm(S.neg.s) + "–" + this._tfHm(e)} negative Strompreise`, s: `bis ${this._tfCt(S.neg.min)} ct/kWh · gut für Auto, Akku und große Verbraucher` };
  }
  _tfModal() {
    const S = this._tf(), C = S.cfg, A = C.alarm, H = this._hass, tab = { w: "g" }[this._tfTab] || (["q", "p", "g", "m"].includes(this._tfTab) ? this._tfTab : "q");
    const K = (x, xp) => (xp ? this._dsKarte(x).replace("<section ", "<section data-xp ") : this._dsKarte(x)), kopf = (g, f, t, u = "", r = "") => this._dsKopf(g, f, t, "", u, r), Z = (t, u, r) => this._dsZeile(t, u, r);
    const step = (k, val, unit, d, fmt) => `<span class="dsst"><button data-act="tfxstep" data-k="${k}" data-s="-${d}" aria-label="weniger">${ic("minus", 16)}</button><b>${fmt != null ? fmt : val} ${unit}</b><button data-act="tfxstep" data-k="${k}" data-s="${d}" aria-label="mehr">${ic("plus", 16)}</button></span>`;
    const sw = (act, on, l, k = "") => this._dsSw(l, act, k, on), btn = (act, t, x = "") => `<button class="btn2" data-act="${act}" ${x}>${t}</button>`, pille = (an, t) => `<span class="dsp1 ${an ? "" : "n"}">${t}</span>`;
    const wahl = (f, k, w, O, l) => `<select data-f="${f}" data-k="${esc(k)}" aria-label="${esc(l)}">${O.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(w ?? "") ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`, feld = (x) => `<span class="dss">${x}</span>`;
    const h = (n) => `${n} Uhr`, avg = S.today && S.today.avg, avgT = avg != null ? `${this._tfCt(avg)} ct` : "";
    const hero = `<section class="card stcard dsk tfh"><div class="t"><span class="big">${this._tfCt(S.now.ct)} <small>ct/kWh</small></span><span class="cs">${pille(S.src && S.src !== "fix", S.src ? `${esc(S.src_name || "")} · aktiv` : "Keine Preise")}${S.now.ct != null && S.now.lv ? pille(0, this._tfName(this._tfLv(S.now.ct, avg, C) || S.now.lv)) : ""}${avgT ? pille(0, `Ø heute ${avgT}`) : ""}</span></div>${S.note ? `<p>${esc(S.note)}</p>` : ""}${this._tfBand(S, { h: 120, res: C.res })}</section>`;
    let body = "";
    if (tab === "q") {
      const found = S.found || [], sens = found.filter((f) => f.id !== "tibber" && f.id !== "octopus"), oct = found.find((f) => f.id === "octopus"), tib = found.find((f) => f.id === "tibber"), std = tib && /Std|Stunden/.test(tib.res);
      const gew = C.sensor ? sens.find((f) => f.id === C.sensor) || { id: C.sensor, name: this._wzName(C.sensor), boerse: S.sens && S.sens.id === C.sensor ? S.sens.boerse : false } : S.sens && !(S.sens.id && this._tfD && this._tfD.d && this._tfD.d.cfg && this._tfD.d.cfg.sensor) ? S.sens : null;
      const O = [["", "Aus den Haus-Werten oder Modul 1"], ...sens.map((f) => [f.id, `${f.name} · ${f.res}`]), ...(C.sensor && !sens.some((f) => f.id === C.sensor) ? [[C.sensor, `${this._wzName(C.sensor)} · gerade ohne Preisliste`]] : [])];
      const q = (k, t, u) => `<button class="dsrad ${C.src === k ? "on" : ""}" role="radio" aria-checked="${C.src === k}" data-act="tfxsrc" data-k="${k}"><i></i><span><b>${t}</b><small>${u}</small></span>${S.src === k ? pille(1, "Aktiv") : ""}</button>`;
      const art = C.boerse === "on" || (C.boerse === "auto" && gew && gew.boerse);
      body = K(kopf("price", "#fbbf24", "Preisquelle", "Fällt sie aus, springt die nächste ein") + `<div role="radiogroup" aria-label="Preisquelle">${q("auto", "Automatisch", oct && !tib ? "Octopus Energy, sonst Preis-Sensor, sonst Festpreis" : "Tibber, sonst Preis-Sensor, sonst Festpreis")}${q("tibber", "Tibber direkt", tib ? `Verbunden · ${std ? "Stundenpreise" : "Viertelstunden-Preise"}` : "Nicht verbunden")}${q("octopus", "Octopus Energy direkt", oct ? `Verbunden · ${/Std|Stunden/.test(oct.res) ? "Stundenpreise" : "Viertelstunden-Preise"}` : "Nicht verbunden")}${q("sensor", "Preis-Sensor", gew ? esc(gew.name) : sens.length ? "Noch keiner gewählt" : "Kein passender gefunden")}${q("fix", "Festpreis", S.fix_ct != null ? `${this._tfCt(S.fix_ct)} ct aus Haus › Preise &amp; Tarif` : "Noch keiner unter Haus › Preise &amp; Tarif eingetragen")}</div>`
          + (tib ? "" : Z("Tibber", "Mit deinem Zugriffstoken, ohne weitere Integration", btn("tfxtib", "Verbinden")))
          + (oct ? "" : Z("Octopus Energy", "Mit den Zugangsdaten deines Kundenkontos", btn("tfxoct", "Verbinden")))
          + (sens.length || C.sensor ? Z("Sensor", sens.length ? `${sens.length} ${sens.length === 1 ? "passender" : "passende"} mit Preisliste gefunden` : "Gerade liefert keiner eine Preisliste", feld(wahl("tfxsens", "", C.sensor, O, "Preis-Sensor"))) : Z("", "Als Preis-Sensor taugt jeder Sensor mit einer Preisliste für heute und morgen, zum Beispiel von Nord Pool, EPEX Spot oder aWATTar.", ""))
          + (gew ? Z("Dieser Sensor liefert", C.boerse === "auto" ? (gew.boerse ? "Erkannt: Börsenpreis. Aufschläge und Steuer kommen dazu (Reiter „Preis“)" : "Erkannt: Endpreis. Es kommt nichts mehr dazu") : art ? "Aufschläge und Steuer kommen dazu (Reiter „Preis“)" : "Es kommt nichts mehr dazu", this._dsSeg("Dieser Sensor liefert", "tfxbo", C.boerse, [["auto", "Automatisch"], ["on", "Börsenpreis"], ["off", "Endpreis"]])) : ""))
        + K(kopf("schedule", "#60a5fa", "Preisband") + (S.src === "tibber" && S.res >= 3600 ? Z("Auflösung", "Tibber liefert gerade Stundenwerte. 15 Minuten gibt es erst nach dem Umstellen bei Tibber", btn("tfxtib", "Tibber umstellen"))
          : S.src === "octopus" && S.res >= 3600 ? Z("Auflösung", "Octopus liefert gerade Stundenmittel. 15 Minuten stellst du in der Verbindung um", btn("tfxoct", "Umstellen"))
          : S.res >= 3600 ? Z("Auflösung", S.src === "fix" ? "Beim Festpreis gibt es keine Auflösung" : "Diese Quelle liefert nur Stundenwerte", "")
          : Z("Auflösung", "Gespeichert werden immer die Viertelstunden", this._dsSeg("Auflösung", "tfxres", C.res, [["q", "15 Min."], ["h", "Stunden"]]))));
      const L = S.datacheck || [], bad = L.filter((x) => x.st !== "ok").length, auf = this._tfDc || bad;
      if (L.length) body += K(`<button class="sxrow st3r" data-act="tfxdc" aria-expanded="${!!auf}">${this._dsRing("shield", "#34d399")}<span class="sxt"><b>Daten prüfen</b><small>${L.length} Punkte</small></span>${pille(!bad, bad ? `${bad} ${bad === 1 ? "Hinweis" : "Hinweise"}` : "Alles in Ordnung")}</button>` + (auf ? L.map((x) => Z(esc(x.t), esc(x.v), pille(x.st === "ok", x.st === "ok" ? "Gut" : x.st === "bad" ? "Fehlt" : "Hinweis"))).join("") : ""), true);
    } else if (tab === "p") {
      const cm = C.cmp || { ct: null, base: 0 }, cur = S.fix_ct != null ? S.fix_ct : null, noetig = S.boerse || C.boerse === "on", N = C.nne;
      const std = (k) => wahl("tfxh", k, N[k], Array.from({ length: k.endsWith("to") ? 24 : 24 }, (_, i) => { const x = k.endsWith("to") ? i + 1 : i; return [x, h(x)]; }), { ht_from: "Hochtarif von", ht_to: "Hochtarif bis", nt_from: "Niedertarif von", nt_to: "Niedertarif bis" }[k]);
      body = K(kopf("bolt", "#facc15", "Stufen", `Gemessen am Schnitt des Tages${avgT ? `, heute ${avgT}` : ""}`)
          + `<div class="tfsk" aria-hidden="true"><div><span style="background:${this._tfCol("cheap")}">Günstig</span><span style="background:#64748b">Normal</span><span style="background:${this._tfCol("dear")}">Teuer</span></div>${avg != null ? `<p><span>bis ${this._tfCt(avg - C.down)} ct</span><span>ab ${this._tfCt(avg + C.up)} ct</span></p>` : ""}</div>`
          + Z("Günstig ab", "unter dem Schnitt", step("down", C.down, "ct", 0.5, this._tfCt(C.down))) + Z("Teuer ab", "über dem Schnitt. Unter 0 ct gilt immer „negativ“", step("up", C.up, "ct", 0.5, this._tfCt(C.up))))
        + K(kopf("store", "#fb923c", "Endpreis aus Börsenpreis", noetig ? "Dein Sensor liefert den Börsenpreis. Das hier kommt dazu" : S.src === "tibber" ? "Gerade nicht nötig: Tibber liefert schon den Endpreis" : S.src === "octopus" ? "Gerade nicht nötig: Octopus liefert schon den Endpreis" : "Nur nötig, wenn dein Sensor den Börsenpreis liefert")
          + Z("Aufschläge netto", "Netzentgelt, Umlagen, Stromsteuer, Konzessionsabgabe, Anbieter", step("add", C.add, "ct", 0.1, this._tfCt(C.add, 2))) + Z("Mehrwertsteuer", `10 ct Börse → ${this._tfCt((10 + C.add) * (1 + C.vat / 100))} ct`, step("vat", C.vat, "%", 1, num(C.vat, 0))), true)
        + K(kopf("schedule", "#60a5fa", "Netzentgelt nach Uhrzeit", "§ 14a, Modul 3. Nur wenn du es beim Netzbetreiber gewählt hast", sw("tfxnne", N.on, "Netzentgelt nach Uhrzeit"))
          + (N.on ? Z("Hochtarif", N.ht_from === N.ht_to ? "Von und bis sind gleich: gilt nie" : "Kommt auf den Preis drauf", feld(std("ht_from") + std("ht_to") + step("ht_ct", N.ht_ct, "ct", 0.1, this._tfCt(N.ht_ct, 2)))) + Z("Niedertarif", N.nt_from === N.nt_to ? "Von und bis sind gleich: gilt nie" : "Meist ein Abzug", feld(std("nt_from") + std("nt_to") + step("nt_ct", N.nt_ct, "ct", 0.1, this._tfCt(N.nt_ct, 2)))) : ""), true)
        + K(kopf("report", "#c084fc", "Vergleich mit Festpreis", "Für „Lohnt sich dein Tarif?“")
          + Z("Festpreis", cm.ct == null ? "Aus Haus › Preise &amp; Tarif. Für ein Ergebnis dein Vergleichsangebot eintragen" : `Eigener Wert · <button class="lnk" data-act="tfxcmpreset">Haus-Werte nehmen</button>`, step("c_ct", cm.ct == null ? cur || 30 : cm.ct, "ct", 0.5, this._tfCt(cm.ct == null ? (cur ?? 30) : cm.ct, 2)))
          + Z("Grundgebühr-Unterschied", "Je Monat. Positiv, wenn der Festpreis-Vertrag mehr kostet", step("c_base", cm.base || 0, "€", 0.5, num(cm.base || 0, 2))));
    } else if (tab === "g") {
      const gxT = { wasch: "washer", trockner: "dryer", spuel: "dishwasher" };
      const devs = (S.devs || []).map((d) => { const c = C.devs[d.id] || {}, on = c.on != null ? c.on : d.on, by = d.id in C.devs ? c.by : d.by, from = d.id in C.devs ? c.from : d.from, bild = gxT[d.typ] && this._gx(gxT[d.typ], 34);
        const opt = (L, w, leer, vor = "") => [["", leer], ...[...new Set([...L, ...(w != null ? [w] : [])])].sort((a, b) => a - b).map((x) => [x, vor + h(x)])];
        return `<div class="tfgd"><div><span class="i">${bild || ic((GS_TYP[d.typ] || {}).i || "plug", 24)}</span><span class="sxt"><b>${esc(d.name)}</b><small>${d.n ? `${d.n} ${d.n === 1 ? "Lauf" : "Läufe"} gelernt` : "noch keine Läufe"}${d.dur ? ` · ${this._tfDur(d.dur)}` : ""}</small></span>${sw("tfxdev", on, "Fenster für " + esc(d.name), esc(d.id))}</div>
          ${on ? `<div class="w"><label>Fertig bis${wahl("tfxby", d.id, by, opt([7, 12, 16, 18, 20, 22], by, "egal"), "Fertig bis, " + d.name)}</label><label>Frühestens ab${wahl("tfxfrom", d.id, from, opt([6, 7, 8, 9], from, "jederzeit"), "Frühestens ab, " + d.name)}</label></div>` : ""}</div>`; }).join("");
      body = K(kopf("schedule", "#60a5fa", "Günstige Zeit") + Z("Länge „Bestes Fenster“", "Für die Kachel und die Meldung für morgen", step("win_h", C.win_h, "Std.", 1)) + Z("Sonne einrechnen", "Erwartete Erzeugung, vorsichtig zur Hälfte. Eigener Strom zählt mit dem Einspeisepreis", sw("tfxsun", C.sun, "Sonne einrechnen")))
        + K(kopf("plug", "#2dd4bf", "Bestes Fenster je Gerät", "Aus Modul 4, Laufzeit und Verbrauch werden gelernt") + (devs || Z("", "Noch keine Geräte in Modul 4.", "")));
    } else {
      const alle = [...new Set([...Object.keys(((H.services || {}).notify) || {}).filter((n) => !["send_message", "reload", "persistent_notification"].includes(n)).sort().map((n) => "notify." + n), ...A.to])], V = S.alarm || {};
      const handy = alle.filter((n) => n.startsWith("notify.mobile_app_") || A.to.includes(n)), rest = alle.filter((n) => !handy.includes(n)), M = this._meD, an = V.an || V.targets || [], anders = !this._stDrN() && A.to.length && JSON.stringify([...an].sort()) !== JSON.stringify([...A.to].sort());
      const gr = (k, t, u, d) => Z(t, u, `<span class="dss tfgr">${A[k].on ? step("a_" + k, A[k].ct, "ct", 1, this._tfCt(A[k].ct, A[k].ct % 1 ? 1 : 0)) : ""}${sw("tfxal", A[k].on, t, k)}</span>`);
      body = K(kopf("bell", "#fbbf24", "Preisalarm", "Je Zeitraum höchstens einmal") + Z("Negativer Preis", "Gute Zeit für Akku, Auto und große Verbraucher", sw("tfxal", A.neg.on, "Negativer Preis", "neg")) + gr("below", "Unter einer Grenze", "") + gr("above", "Über einer Grenze", "")
          + Z("Preise für morgen da", "Einmal am Tag mit Schnitt, Spanne und günstigsten Stunden", sw("tfxal", A.tomorrow.on, "Preise für morgen da", "tomorrow")) + Z("Wann", "", this._dsSeg("Wann", "tfxlead", A.lead, [[0, "Zu Beginn"], [15, "15 Min."], [30, "30 Min."], [60, "1 Std."]])))
        + K(kopf("people", "#34d399", "Wer bekommt es?", A.to.length ? "" : an.length ? `Ohne Auswahl wie bei Modul 4: ${an.map((x) => esc(this._tfDienst(x))).join(", ")}` : "Noch niemand gewählt") + handy.map((n) => Z(esc(this._tfDienst(n)), "", sw("tfxns", A.to.includes(n), esc(this._tfDienst(n)), esc(n)))).join("")
          + (rest.length ? `<div class="dsc tfr">${rest.map((n) => `<button data-act="tfxns" data-k="${esc(n)}" aria-pressed="false">${esc(this._tfDienst(n))}</button>`).join("")}</div>` : "") + (alle.length ? "" : Z("", "Kein Benachrichtigungsdienst gefunden. Die Home-Assistant-App auf dem Handy bringt einen mit.", ""))
          + (anders ? Z("", `Unter „Mitteilungen“ geändert, gerade bekommen es: ${an.length ? an.map((x) => esc(this._tfDienst(x))).join(", ") : "niemand"}`, "") : "") + Z("Test senden", "Kommt sofort, auch in der Ruhezeit", btn("tfxtest", "Senden")))
        + K(this._dsNav("bell", "#60a5fa", "Ruhezeit", M && M.ruhe ? (M.ruhe.an ? `Gilt für alle Meldungen · ${esc(M.ruhe.von)} bis ${esc(M.ruhe.bis)} Uhr` : "Ausgeschaltet. Preisalarme kommen auch nachts") : "Gilt für alle Meldungen", "tfxruhe"));
    }
    const bar = `<div class="tmbt1" role="tablist">${[["q", "Quelle"], ["p", "Preis"], ["g", "Geräte"], ["m", "Meldungen"]].map(([k, t]) => `<button role="tab" class="${tab === k ? "sel" : ""}" aria-selected="${tab === k}" data-act="tfxtab" data-k="${k}">${t}</button>`).join("")}</div>`;
    return this._dsBlatt("Stromtarif", this._tfD ? hero + bar + body : this._dsKarte(this._dsZeile("", "Lade …", "")));
  }
