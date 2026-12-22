  /* ================= Modul 3 · Neue Optik Stufe 4 (Konzept „Modul 3 – Neue Optik“): Diagramme & Kosten =================
     D1: Preisband unter der Tageskurve (Stundenpreise aus dem Preissensor, relativ zum Tagesdurchschnitt), Preis im Tooltip.
         Die gestrichelte Prognose aus Modul 16 gibt es schon seit v1.1.
     D2: Woche, Monat, Jahr gespiegelt: oben Solar (selbst genutzt + eingespeist), unten Netzbezug.
     D3: Jahr zusätzlich als Solar-Kalender (kWh pro Tag, bester Tag mit ★), ein Abruf der Langzeitstatistik je Jahr, gemerkt bis Mitternacht.
     E1: Kosten-Treppe mit Symbolen, Bilanz eingerahmt. E2: Sparschwein – Vorteil seit Beginn der Aufzeichnung bzw. Inbetriebnahme,
         mit freiwilligen Anschaffungskosten (layout.m3.cost, layout.m3.since = "JJJJ-MM").
     G1: „Wohin der Strom geht“ als Ring mit HD-Symbolen, Auto aus Modul 8, „Haushalt und Rest“ aufklappbar mit den Geräten aus Modul 4.
     Bewegung: Werte zählen beim Zeitraumwechsel kurz hoch (nur mit Animationen Dezent/Voll, nie bei „Bewegung reduzieren“). */
  /* ---- D1: Preisband ---- */
  /* Preisband als Teil der Tageskurve: Zeile direkt unter dem Kurvenbereich (y0), darunter die Uhrzeiten */
  _m3Band(L, iw, y0) {
    const P = this._m3Prices(); if (!P) return null;
    const n = P.v.length, lo = Math.min(...P.v), hi = Math.max(...P.v), cw = iw / n;
    const col = (v) => { const r = v <= P.avg ? -Math.min(1, (P.avg - v) / Math.max(.1, P.avg - lo)) : Math.min(1, (v - P.avg) / Math.max(.1, hi - P.avg)); return r < -.45 ? "#4ade80" : r < -.1 ? "#a3e635" : r < .15 ? "#facc15" : r < .5 ? "#fb923c" : "#f87171"; };
    const now = new Date(), ci = Math.floor((now.getHours() * 60 + now.getMinutes()) / P.step), cur = P.v[Math.min(n - 1, ci)], q = this._m3PriceAt(now.getHours() * 60 + now.getMinutes());
    const g = `<g class="m3band" aria-label="Strompreis heute">${P.v.map((v, i) => `<rect x="${(L + i * cw + .7).toFixed(1)}" y="${y0 + 5}" width="${Math.max(1, cw - 1.4).toFixed(1)}" height="14" rx="3" fill="${col(v)}" opacity="${i < ci ? .5 : 1}"><title>${String(Math.floor(i * P.step / 60)).padStart(2, "0")}:${String(Math.round(i * P.step % 60)).padStart(2, "0")} Uhr · ${num(v, 1)} ct</title></rect>`).join("")}${ci < n ? `<rect x="${(L + ci * cw - .5).toFixed(1)}" y="${y0 + 3}" width="${(cw + 1).toFixed(1)}" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/>` : ""}<text x="${L - 6}" y="${y0 + 16}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">ct</text></g>`;
    const l = `<div class="m3bandl"><span>Strom jetzt <b style="color:${q ? q.rel[1] : "inherit"}">${num(cur, 1)} ct${q ? " · " + q.rel[0] : ""}</b> · Schnitt heute ${num(P.avg, 1)} ct · billigste Stunde ${num(lo, 1)} ct</span><span class="m3bsc">günstig<i></i>teuer</span></div>`;
    return { g, l };
  }
  _m3PriceAt(min) { const P = this._m3Prices(); if (!P) return null; const v = P.v[Math.min(P.v.length - 1, Math.floor(min / P.step))]; return v == null ? null : { v, rel: v <= P.avg * .93 ? ["günstig", "#4ade80"] : v >= P.avg * 1.07 ? ["teuer", "#f87171"] : ["mittel", "#facc15"] }; }
  /* ---- D2: Balken gespiegelt ---- */
  _m3Bars(v, G) {
    const E = this._enState(), yr = E.range === "year", { Wd, Ht, L, R, T, ih } = G, hl = E.hl, op = (f) => (!hl || hl === f ? 1 : .25);
    const up = Math.max(.5, ...v.map((d) => d.pv)), dn = Math.max(0, ...v.map((d) => d.imp)), stp = enStep(up + dn), tU = Math.ceil(up / stp) * stp, tD = dn > 0 ? Math.ceil(dn / stp) * stp : 0;
    const Y = (x) => T + ((tU - x) / (tU + tD)) * ih, gw = (Wd - L - R) / v.length, bw = Math.max(3, Math.min(24, gw * .66));
    let s = ""; for (let x = -tD, c = 0; x <= tU && c < 14; x += stp, c++) s += `<line x1="${L}" x2="${Wd - R}" y1="${Y(x).toFixed(1)}" y2="${Y(x).toFixed(1)}" stroke="currentColor" opacity="${x === 0 ? .4 : .12}"/><text x="${L - 6}" y="${(Y(x) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${num(Math.abs(x), x % 1 ? 1 : 0)}</text>`;
    const rr = (x, y, w, h, c, o, top) => (h < .5 ? "" : `<path d="${top ? `M${x} ${y + h}V${y + Math.min(3, h)}q0 -3 3 -3h${w - 6}q3 0 3 3V${y + h}z` : `M${x} ${y}V${y + h - Math.min(3, h)}q0 3 3 3h${w - 6}q3 0 3 -3V${y}z`}" fill="${c}" opacity="${o}"/>`);
    v.forEach((d, i) => {
      const x = +(L + i * gw + (gw - bw) / 2).toFixed(1);
      if (d.fut) s += `<rect x="${x}" y="${(Y(0) - 1.5).toFixed(1)}" width="${bw.toFixed(1)}" height="3" rx="1.5" fill="currentColor" opacity=".15"/>`;
      else {
        const self = Math.max(0, d.pv - d.exp), y1 = Y(self), y2 = Y(self + d.exp);
        s += `<rect x="${x}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, Y(0) - y1).toFixed(1)}" fill="url(#m3g0)" opacity="${op("pv")}"/>` + rr(x, +y2.toFixed(1), +bw.toFixed(1), +(y1 - y2).toFixed(1), "url(#m3g1)", op("exp"), true);
        s += rr(x, +Y(0).toFixed(1), +bw.toFixed(1), +(Y(-d.imp) - Y(0)).toFixed(1), "url(#m3g2)", op("imp"), false);
        if (d.star) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y2 - 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#fde047">★</text>`;
        s += `<rect class="enhit" x="${(L + i * gw).toFixed(1)}" y="${T}" width="${gw.toFixed(1)}" height="${ih}" fill="transparent" data-act="enpick" data-k="${i}"/>`;
      }
      const lab = yr ? d.d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "") : E.range === "week" ? d.d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "") : String(d.d.getDate());
      if (yr || E.range === "week" || i % 5 === 0 || i === v.length - 1) s += `<text x="${(L + i * gw + gw / 2).toFixed(1)}" y="${Ht - 8}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${lab}</text>`;
    });
    this._enTipD = { k: "bar", Wd, L, iw: Wd - L - R, gw, v };
    return `${yr ? this._m3CalSeg() : ""}<div class="enchw"><svg class="wwchart enchart" viewBox="0 0 ${Wd} ${Ht}" role="img" aria-label="Solar oben, Netzbezug unten"><defs>${glasBalken("m3g", ["#fbbf24", "#34d399", "#f87171"])}</defs>${glasBahn(L, T, Wd - L - R, ih)}<text x="${L - 6}" y="${T - 10}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">kWh</text><text x="${Wd - R}" y="${T - 10}" text-anchor="end" font-size="11" font-weight="700" fill="#fbbf24">Solar ↑</text>${tD ? `<text x="${Wd - R}" y="${Ht - 22}" text-anchor="end" font-size="11" font-weight="700" fill="#f87171">Netzbezug ↓</text>` : ""}${s}<rect class="encur" x="0" y="${T}" width="0" height="${ih}" rx="4" fill="none" stroke="currentColor" opacity="0"/></svg><div class="entt" hidden></div></div>
      <div class="legend"><span><i style="background:#fbbf24"></i>Solar selbst genutzt</span><span><i style="background:#34d399"></i>eingespeist</span><span><i style="background:#f87171"></i>Netzbezug (nach unten)</span></div><div class="mut sm" style="margin:4px 0 0">Ein Tipp auf einen Balken öffnet ${yr ? "den Monat" : "den Tag"}.</div>`;
  }
  /* ---- D3: Solar-Kalender ---- */
  _m3CalSeg() { const c = !!this._m3CalOn; return `<div class="seg wwseg m3cseg" role="group" aria-label="Jahresansicht"><button class="${c ? "" : "sel"}" data-act="m3cal" data-k="0" aria-pressed="${!c}">Monate</button><button class="${c ? "sel" : ""}" data-act="m3cal" data-k="1" aria-pressed="${c}">Kalender</button></div>`; }
  _m3CalLoad(y) {
    const td = new Date().toDateString(), C = this._m3CalD;
    if (C && C.y === y && (C.day === td || y < new Date().getFullYear())) return C;
    if (this._m3CalBusy === y) return null; this._m3CalBusy = y;
    const src = this._enSrc(), list = [src.pv, src.pv2].filter(Boolean), s = new Date(y, 0, 1), e = new Date(Math.min(Date.now(), +new Date(y + 1, 0, 1)));
    const q = (t, ty) => { const ids = list.filter((x) => x.t === t).map((x) => x.id); return ids.length ? this._hass.callWS({ type: "recorder/statistics_during_period", start_time: s.toISOString(), end_time: e.toISOString(), statistic_ids: ids, period: "day", types: [ty] }) : Promise.resolve({}); };
    Promise.all([q("e", "change"), q("p", "mean")]).then(([re, rp]) => {
      const days = {};
      list.forEach((x) => (((x.t === "e" ? re : rp) || {})[x.id] || []).forEach((r) => {
        const d = new Date(typeof r.start === "number" ? r.start : Date.parse(r.start)), k = `${d.getMonth()}-${d.getDate()}`;
        const v = x.t === "e" ? r.change * x.k : r.mean * x.k * 24 / 1000; if (isFinite(v)) days[k] = (days[k] || 0) + Math.max(0, v);
      }));
      this._m3CalD = { y, day: td, days };
    }).catch(() => { this._m3CalD = { y, day: td, days: {}, err: true }; }).finally(() => { this._m3CalBusy = null; if (this._mdActive() === "en") this._render(); });
    return null;
  }
  _m3Cal() {
    const P = this._enPer(), y = P.s.getFullYear(), C = this._m3CalLoad(y), seg = this._m3CalSeg();
    if (!C) return `${seg}<div class="mut sm" style="padding:30px 0;text-align:center">Kalender wird geladen …</div>`;
    const vals = Object.values(C.days); if (!vals.length) return `${seg}<div class="mut sm" style="padding:30px 0;text-align:center">${C.err ? "Die Tageswerte konnten nicht geladen werden." : "Für dieses Jahr gibt es keine Tageswerte."}</div>`;
    const mx = Math.max(...vals), best = Object.entries(C.days).sort((a, b) => b[1] - a[1])[0], MN = "JFMAMJJASOND", today = new Date();
    const c = (v) => { const f = Math.min(1, v / mx); return `color-mix(in srgb,#fbbf24 ${Math.round(12 + f * 88)}%,#3a3320)`; };
    let g = "";
    for (let m = 0; m < 12; m++) {
      g += `<b>${MN[m]}</b>`;
      const dim = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= 31; d++) {
        const k = `${m}-${d}`, v = C.days[k], fut = new Date(y, m, d) > today;
        if (d > dim) { g += `<i class="nx"></i>`; continue; }
        g += v == null || fut ? `<i class="em"></i>` : `<i style="background:${c(v)}" title="${d}.${m + 1}.: ${num(v, 1)} kWh" data-act="m3day" data-k="${y}-${m + 1}-${d}" role="button">${best[0] === k ? "★" : ""}</i>`;
      }
    }
    const [bm, bd] = best[0].split("-").map(Number), bdt = new Date(y, bm, bd).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
    return `${seg}<div class="m3cal">${g}</div><div class="m3call"><span>wenig</span><i></i><span>viel · bester Tag ${bdt}: ${num(best[1], 1)} kWh ★</span></div><div class="mut sm" style="margin:4px 0 0">Ein Tipp auf einen Tag öffnet ihn. Summe ${num(vals.reduce((a, x) => a + x, 0), 0)} kWh Solar.</div>`;
  }
  /* ---- E1: Kosten-Treppe mit Symbolen ---- */
  _m3Water(buy, sell, saved, net) {
    /* Höhe nach den Werten: oben Platz für den größten Plus-Wert, unten für den größten Minus-Wert, darunter die Symbolzeile */
    const W = 460, up = Math.max(.01, sell + saved, net > 0 ? net : 0), dn = Math.max(buy, net < 0 ? -net : 0), plot = 128, k = plot / (up + dn || 1);
    const top = 24, base = top + up * k, bot = base + dn * k, H = Math.round(bot + (dn > 0 ? 24 : 6) + 34), bw = 76, eur = (v) => `${v >= 0 ? "+" : "−"}${num(Math.abs(v), 2)} €`;
    const it = [["Netzbezug", -buy, "#f87171", 0, "grid", 0], ["Einspeisung", sell, "#34d399", 0, "grid", 1], ["Selbst genutzt", saved, "#fbbf24", sell, "pvRoof", 0], ["Bilanz", net, "#2dd4bf", 0, "euro", 0]];
    let s = `<line x1="8" y1="${base.toFixed(1)}" x2="${W - 8}" y2="${base.toFixed(1)}" stroke="currentColor" opacity=".3" stroke-dasharray="4 4"/>`;
    it.forEach(([l, v, c, from, g, ex], i) => {
      const x = 16 + i * 112, y0 = base - from * k, h = Math.max(3, Math.abs(v) * k), y = v >= 0 ? y0 - h : y0, last = i === 3, nc = last && v < 0 ? "#f87171" : c;
      const lbl = (yy) => `<text x="${x + bw / 2}" y="${yy.toFixed(1)}" text-anchor="middle" font-size="13" font-weight="${last ? 800 : 700}" fill="${nc}">${eur(v)}</text>`;
      s += last ? `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="9" fill="${nc}" fill-opacity=".14" stroke="${nc}" stroke-width="2.4"/>` + (h > 26 ? `<text x="${x + bw / 2}" y="${(y + h / 2 + 5).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="${nc}">${eur(v)}</text>` : lbl(v >= 0 ? y - 6 : y + h + 15))
        : `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="7" fill="${c}"/>` + lbl(v >= 0 ? y - 6 : y + h + 15);
      s += this._gx(g, 26, {}).replace("<svg ", `<svg x="${x + 2}" y="${H - 30}" `) + (g === "grid" ? `<circle cx="${x + 25}" cy="${H - 8}" r="5.5" fill="${ex ? "#34d399" : "#f87171"}"/><text x="${x + 25}" y="${H - 5.5}" text-anchor="middle" font-size="8" font-weight="800" fill="#fff">${ex ? "↑" : "↓"}</text>` : "") + `<text x="${x + 32}" y="${H - 13}" font-size="11.5" fill="currentColor" opacity=".75">${l}</text>`;
    });
    return `<svg class="enwf m3wf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kosten und Vorteil">${s}</svg>`;
  }
  /* ---- E2: Sparschwein 2.0 ----
     Vorteil Monat für Monat: selbst verbraucht × Bezugspreis des Jahres + eingespeist × Vergütung − Akku-Verluste − laufende Kosten.
     Vor der Aufzeichnung (Inbetriebnahme vor dem ersten Statistik-Monat): eingetragene Jahreswerte, sonst Zählerstand minus Statistik,
     sonst Schätzung aus den aufgezeichneten Monaten. Bezugspreis je Jahr: eigener Eintrag, sonst Ø Deutschland (BDEW) für vergangene Jahre. */
  _m3PigLoad() {
    const C = this._m3PigD, td = new Date().toDateString(), m = this._cfg.layout.m3 || {}, key = td + "|" + (m.since || "");
    if (C && C.key === key) return C; if (this._m3PigBusy) return null; this._m3PigBusy = true;
    const src = this._enSrc(), need = ["pv", "exp"].every((k) => src[k] && src[k].t === "e" && !src[k].sg);
    if (!need) { this._m3PigBusy = false; return (this._m3PigD = { key, need: true }); }
    const E = this._enState(), B = this._enBats(), bat = B.length ? B.flatMap((b) => (b.mode === "two" ? [["bin", b.bchg], ["bout", b.bdis]] : B.length > 1 ? [["", ""]] : [])).map(([f, id]) => { const k = id && this._enKind(id); return k && k.t === "e" ? { f, id, ...k } : null; }) : [];
    const list = [...["pv", "pv2", "exp"].map((k) => src[k] && src[k].t === "e" && !src[k].sg ? { f: k === "pv2" ? "pv" : k, ...src[k] } : null), ...(bat.every(Boolean) ? bat : [])].filter(Boolean);
    const s0 = m.since && /^\d{4}-\d{2}$/.test(m.since) ? new Date(+m.since.slice(0, 4), +m.since.slice(5, 7) - 1, 1) : new Date(2010, 0, 1);
    /* Zählerstand jetzt (für die Zeit vor der Aufzeichnung) */
    const life = { pv: 0, exp: 0 }; let lifeOk = { pv: true, exp: true };
    list.filter((x) => x.f === "pv" || x.f === "exp").forEach((x) => { const v = parseFloat((this._hass.states[x.id] || {}).state); if (isFinite(v) && v >= 0) life[x.f] += v * x.k; else lifeOk[x.f] = false; });
    this._hass.callWS({ type: "recorder/statistics_during_period", start_time: s0.toISOString(), end_time: new Date().toISOString(), statistic_ids: [...new Set(list.map((x) => x.id))], period: "month", types: ["change"] }).then((r) => {
      const mon = {};
      list.forEach((x) => ((r || {})[x.id] || []).forEach((y) => { const v = y.change * x.k; if (!isFinite(v) || v <= 0) return; const d = new Date(typeof y.start === "number" ? y.start : Date.parse(y.start)), mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; const o = mon[mk] || (mon[mk] = { pv: 0, exp: 0, bin: 0, bout: 0 }); o[x.f] += v; }));
      Object.keys(mon).forEach((k) => { if (!(mon[k].pv > 0)) delete mon[k]; });
      this._m3PigD = { key, mon, life: { pv: lifeOk.pv ? life.pv : null, exp: lifeOk.exp ? life.exp : null }, bat: bat.every(Boolean) && bat.length >= 2 };
    }).catch(() => { this._m3PigD = { key, err: true }; }).finally(() => { this._m3PigBusy = false; if (this._mdActive() === "en") this._render(); });
    return null;
  }
  /* Rechnet aus den Monatswerten das ganze Sparschwein (rein, ohne Zugriffe außer Einstellungen und Preisen) */
  _m3PigCalc(D) {
    const m = this._cfg.layout.m3 || {}, now = new Date(), cy = now.getFullYear(), mkey = (y, mo) => `${y}-${String(mo + 1).padStart(2, "0")}`;
    const PROF = [.03, .05, .08, .11, .13, .13, .13, .12, .09, .06, .04, .03];  /* Anteil am Jahresertrag je Monat (Deutschland, grob) */
    const rec = D.mon || {}, keys = Object.keys(rec).sort(); if (!keys.length) return null;
    const first = keys[0], since = m.since && /^\d{4}-\d{2}$/.test(m.since) && m.since < first ? m.since : null;
    const months = {}; keys.forEach((k) => { months[k] = { ...rec[k], src: "ha" }; });
    let pre = null;
    if (since) {
      const gap = []; for (let y = +since.slice(0, 4), mo = +since.slice(5, 7) - 1; mkey(y, mo) < first; mo === 11 ? (y++, mo = 0) : mo++) gap.push([y, mo]);
      const recPv = keys.reduce((a, k) => a + rec[k].pv, 0), recEx = keys.reduce((a, k) => a + rec[k].exp, 0), recW = keys.reduce((a, k) => a + PROF[+k.slice(5, 7) - 1], 0);
      const exQ = recPv > 0 ? Math.min(1, recEx / recPv) : .5, man = m.pre || {};
      const lifePre = (f, r) => (D.life && D.life[f] != null && D.life[f] - r > Math.max(1, r * .05)) ? D.life[f] - r : null;
      const cPv = lifePre("pv", recPv), cEx = lifePre("exp", recEx), gW = gap.reduce((a, [, mo]) => a + PROF[mo], 0) || 1;
      /* Jahre mit eigenem Eintrag zuerst, der Rest per Zählerstand bzw. Schätzung */
      const manY = new Set(Object.keys(man).filter((y) => man[y] && man[y].pv > 0).map(Number));
      const restW = gap.filter(([y]) => !manY.has(y)).reduce((a, [, mo]) => a + PROF[mo], 0) || 1;
      const manPv = [...manY].reduce((a, y) => a + (+man[y].pv || 0), 0), manEx = [...manY].reduce((a, y) => a + (+man[y].exp || 0), 0);
      const how = cPv != null ? "zaehler" : "schaetzung", estYear = recW > 0 ? recPv / recW : 0;
      gap.forEach(([y, mo]) => {
        const k = mkey(y, mo), w = PROF[mo];
        if (manY.has(y)) { const yw = gap.filter(([yy]) => yy === y).reduce((a, [, mm]) => a + PROF[mm], 0) || 1, M = man[y]; months[k] = { pv: +M.pv * w / yw, exp: (M.exp != null && M.exp !== "" ? +M.exp : +M.pv * exQ) * w / yw, bin: 0, bout: 0, src: "eingetragen" }; return; }
        const pv = how === "zaehler" ? Math.max(0, cPv - manPv) * w / restW : estYear * w, ex = cEx != null ? Math.max(0, cEx - manEx) * w / restW : pv * exQ;
        months[k] = { pv, exp: Math.min(pv, ex), bin: 0, bout: 0, src: how };
      });
      pre = { from: since, to: gap.length ? mkey(...gap[gap.length - 1]) : since, n: gap.length, how: manY.size && how !== "zaehler" ? "eingetragen" : how, man: manY.size, expHow: cEx != null ? "zaehler" : "anteil" };
    }
    const BDEW = { 2014: 29.14, 2015: 28.7, 2016: 28.8, 2017: 29.28, 2018: 29.47, 2019: 30.46, 2020: 31.81, 2021: 32.16, 2022: 37.91, 2023: 45.73, 2024: 40.92, 2025: 39.6 };
    const py = m.py || {}, today = this._price(), feed = m.feed > 0 ? +m.feed : this._feed(), batOn = m.bat !== false && D.bat;
    const priceOf = (y) => py[y] > 0 ? { ct: +py[y], src: "eigen" } : y >= cy ? { ct: today, src: "heute" } : BDEW[y] ? { ct: BDEW[y], src: "bdew" } : { ct: today, src: "heute" };
    const T = { pv: 0, exp: 0, self: 0, loss: 0, eSelf: 0, eExp: 0, eLoss: 0, pre: 0 }, Y = {}, list = [];
    Object.keys(months).sort().forEach((k) => {
      const o = months[k], y = +k.slice(0, 4), pr = priceOf(y), loss = batOn ? Math.max(0, o.bin - o.bout) : 0, self = Math.max(0, o.pv - o.exp - loss);
      const eS = self * pr.ct / 100, eE = o.exp * feed / 100, eL = loss * pr.ct / 100, v = eS + eE;
      T.pv += o.pv; T.exp += o.exp; T.self += self; T.loss += loss; T.eSelf += eS; T.eExp += eE; T.eLoss += eL; if (o.src !== "ha") T.pre += v;
      const A = Y[y] || (Y[y] = { pv: 0, exp: 0, v: 0, ct: pr.ct, psrc: pr.src, src: new Set(), n: 0 }); A.pv += o.pv; A.exp += o.exp; A.v += v; A.src.add(o.src); A.n++;
      list.push({ k, pv: o.pv, exp: o.exp, self, v, src: o.src });
    });
    const start = Object.keys(months).sort()[0], s0 = new Date(+start.slice(0, 4), +start.slice(5, 7) - 1, 1), nMon = list.length;
    const runY = m.run > 0 ? +m.run : 0, run = runY * nMon / 12, adv = T.eSelf + T.eExp - run;
    const last12 = list.slice(-12).reduce((a, x) => a + x.v, 0) - (list.length >= 12 ? runY : runY * Math.min(12, list.length) / 12);
    const yr = list.length >= 12 ? last12 : list.length ? last12 / list.length * 12 : 0;
    const cost = Number(m.cost) || 0, rest = Math.max(0, cost - adv), payY = cost > 0 && yr > 0 ? rest / yr : null;
    const payAt = payY != null && rest > 0 ? new Date(now.getFullYear(), now.getMonth() + Math.round(payY * 12), 1) : null;
    const pAvg = T.self > 0 ? T.eSelf / T.self * 100 : today;
    return { T, Y, list, adv, run, runY, start: s0, nMon, pre, feed, pAvg, last12: yr, cost, rest, payAt, done: cost > 0 && rest <= 0, rend: cost > 0 && yr > 0 ? yr / cost * 100 : null, batOn, batAvail: D.bat };
  }
  _m3Pig() {
    const D = this._m3PigLoad(), m = this._cfg.layout.m3 || {}, h = `<h2>${ic("total", 18)}Sparschwein · Vorteil durch Solar</h2>`;
    const pig = `<svg class="m3pig" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="59" rx="20" ry="3" fill="#000" opacity=".2"/><ellipse cx="30" cy="38" rx="21" ry="16" fill="#f9a8d4"/><ellipse cx="26" cy="32" rx="12" ry="7" fill="#fff" opacity=".35"/><circle cx="50" cy="38" r="7" fill="#f472b6"/><circle cx="48.5" cy="37" r="1.3" fill="#831843"/><circle cx="52" cy="37" r="1.3" fill="#831843"/><circle cx="42" cy="31" r="1.8" fill="#1f2937"/><path d="M36 24 l4 -6 l3 7z" fill="#f472b6"/><rect x="16" y="50" width="6" height="7" rx="2" fill="#f472b6"/><rect x="34" y="50" width="6" height="7" rx="2" fill="#f472b6"/><path d="M9 36 q-5 -2 -3 -6" fill="none" stroke="#f472b6" stroke-width="2.2" stroke-linecap="round"/><rect x="24" y="21" width="10" height="2.4" rx="1.2" fill="#831843"/><circle cx="29" cy="12" r="7" fill="#fbbf24" stroke="#b45309" stroke-width="1.2"/><text x="29" y="15" text-anchor="middle" font-size="8" font-weight="800" fill="#92400e">€</text></svg>`;
    if (!D) return `<div class="card">${h}<div class="mut sm" style="padding:18px 0">Wird berechnet …</div></div>`;
    if (D.need) return `<div class="card">${h}<div class="m3pg">${pig}<div><b>Braucht Energiezähler</b><span class="mut sm">Für den Vorteil seit Beginn braucht es Zähler in kWh für Solar und Einspeisung (Haus → Energiequellen). Mit reinen Leistungssensoren geht es nicht über Jahre.</span></div></div></div>`;
    if (D.err) return `<div class="card">${h}<div class="mut sm">Die Langzeitstatistik konnte nicht geladen werden.</div></div>`;
    const R = this._m3PigCalc(D);
    if (!R) return `<div class="card">${h}<div class="mut sm">Noch keine Monatswerte in der Langzeitstatistik.</div></div>`;
    const tab = this._m3PigTab || "all", T = R.T, mo = (d) => d.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
    const dur = (() => { const n = R.nMon, y = Math.floor(n / 12), r = n % 12; return [y ? `${y} Jahr${y === 1 ? "" : "e"}` : "", r ? `${r} Monat${r === 1 ? "" : "e"}` : ""].filter(Boolean).join(" ") || "1 Monat"; })();
    const lbl = m.since && R.pre ? "seit Inbetriebnahme" : m.since ? "seit Inbetriebnahme" : "seit Beginn der Aufzeichnung";
    const HOW = { zaehler: "aus dem Zählerstand", eingetragen: "eingetragen", schaetzung: "geschätzt" }, ym = (k) => { const [y, mm] = k.split("-"); return `${mm}/${y}`; };
    const tabs = `<div class="gschips" style="margin:12px 0 8px">${[["all", "Gesamt"], ["mon", "Monate"], ["yr", "Jahre"]].map(([k, t]) => `<button class="gsch ${tab === k ? "sel" : ""}" data-act="m3pigtab" data-k="${k}" aria-pressed="${tab === k}">${t}</button>`).join("")}</div>`;
    let body = "";
    if (tab === "all") {
      const ln = (c, b, sm, e, neg) => `<div class="m3pln${neg ? " neg" : ""}"><i style="background:${c}"></i><div><b>${b}</b><small>${sm}</small></div><em>${e}</em></div>`;
      body = `${R.pre ? `<div class="m3pln pre"><i style="background:#fbbf24"></i><div><b>Davon vor der Aufzeichnung: ${num(T.pre, 0)} €</b><small>${ym(R.pre.from)} – ${ym(R.pre.to)} · ${R.pre.how === "zaehler" ? "Solar aus dem Zählerstand" : R.pre.how === "eingetragen" ? "eingetragene Jahreswerte" : "geschätzt aus den aufgezeichneten Monaten"}${R.pre.how === "schaetzung" ? " – genauer mit eigenen Jahreswerten (Anpassen → Aussehen)" : ""}</small></div></div>` : ""}
        <div class="m3pls">${ln("#f59e0b", "Selbst verbraucht", `${num(T.self, 0)} kWh × Ø ${num(R.pAvg, 1)} ct`, num(T.eSelf, 0) + " €")}
        ${ln("#34d399", "Eingespeist", `${num(T.exp, 0)} kWh × ${num(R.feed, 2)} ct Vergütung`, num(T.eExp, 0) + " €")}
        ${R.batOn && T.loss > 0 ? ln("#f87171", "Akku-Verluste", `${num(T.loss, 0)} kWh rein, aber nicht wieder raus – nicht als gespart gezählt`, "−" + num(T.eLoss, 0) + " €", 1) : ""}
        ${R.runY ? ln("#64748b", "Laufende Kosten", `${num(R.runY, 0)} € im Jahr`, "−" + num(R.run, 0) + " €", 1) : ""}
        <div class="m3pln sum"><div><b>Vorteil</b><small>Eigenverbrauch ${T.pv > 0 ? Math.round(T.self / T.pv * 100) : 0} % · Solar ${num(T.pv, 0)} kWh</small></div><em>${num(R.adv, 0)} €</em></div></div>
        ${R.cost > 0 ? `<div class="m3pgb"><i style="width:${Math.min(100, R.adv / R.cost * 100).toFixed(1)}%"></i></div><div class="m3pgl"><span>${num(Math.min(100, R.adv / R.cost * 100), 0)} % der Anlage bezahlt</span><span>Ziel ${num(R.cost, 0)} €</span></div>` : `<div class="mut sm" style="margin:8px 0 0">${this._admin() ? "Trag unter Anpassen → Aussehen die Anschaffungskosten ein, dann siehst du, wie viel der Anlage schon bezahlt ist." : ""}</div>`}
        <div class="m3pk"><div><small>Letzte 12 Monate</small><b>${num(R.last12, 0)} €</b></div>${R.cost > 0 ? `<div><small>${R.done ? "Bezahlt" : "Abbezahlt etwa"}</small><b>${R.done ? "✓" : R.payAt ? R.payAt.toLocaleDateString("de-DE", { month: "short", year: "numeric" }) : "–"}</b></div><div><small>Rendite</small><b>${R.rend != null ? num(R.rend, 1) + " % / Jahr" : "–"}</b></div>` : ""}</div>`;
    } else if (tab === "mon") {
      const L = R.list.slice(-24), mx = Math.max(1, ...L.map((x) => x.pv)), best = R.list.reduce((a, x) => x.v > (a ? a.v : -1) ? x : a, null);
      body = `<div class="m3pch">${L.map((x) => `<div title="${ym(x.k)}: ${num(x.pv, 0)} kWh, ${num(x.v, 0)} €${x.src !== "ha" ? " (" + HOW[x.src] + ")" : ""}" class="${x.src !== "ha" ? "pre" : ""}"><i style="height:${(x.exp / mx * 100).toFixed(1)}%;background-color:#34d399"></i><i style="height:${(x.self / mx * 100).toFixed(1)}%;background-color:#f59e0b"></i></div>`).join("")}</div>
        <div class="m3pcx">${L.map((x, i) => `<span>${i % 3 ? "" : ym(x.k).replace("/20", "/")}</span>`).join("")}</div>
        <div class="m3leg"><span style="--c:#f59e0b">Selbst verbraucht</span><span style="--c:#34d399">Eingespeist</span>${L.some((x) => x.src !== "ha") ? `<span style="--c:#fbbf24">gestreift: vor der Aufzeichnung</span>` : ""}</div>
        <div class="mut sm" style="margin-top:6px">${R.list.length > 24 ? "Die letzten 24 Monate. " : ""}${best ? `Bester Monat: <b>${ym(best.k)} · ${num(best.v, 0)} €</b> (${num(best.pv, 0)} kWh).` : ""} Antippen bzw. darüberfahren zeigt die Zahlen.</div>`;
    } else {
      const PS = { eigen: "eigener Preis", heute: "heutiger Preis", bdew: "Ø Deutschland (BDEW)" };
      body = `<table class="m3pt"><tr><th>Jahr</th><th>Solar</th><th>Einsp.</th><th>Bezug</th><th>Vorteil</th></tr>${Object.keys(R.Y).sort().map((y) => { const A = R.Y[y], sr = [...A.src].filter((x) => x !== "ha"); return `<tr><td>${y}${A.n < 12 ? ` <small class="mut">${A.n} Mon.</small>` : ""}${sr.length ? `<br><small class="m3pq">${sr.map((x) => HOW[x]).join(", ")}</small>` : ""}</td><td>${num(A.pv, 0)}</td><td>${num(A.exp, 0)}</td><td>${num(A.ct, 1)} ct<br><small class="mut">${PS[A.psrc]}</small></td><td><b>${num(A.v, 0)} €</b></td></tr>`; }).join("")}
        <tr><td><b>Gesamt</b></td><td><b>${num(T.pv, 0)}</b></td><td><b>${num(T.exp, 0)}</b></td><td>Ø ${num(R.pAvg, 1)} ct</td><td><b>${num(T.eSelf + T.eExp, 0)} €</b></td></tr></table>
        <div class="mut sm" style="margin-top:6px">kWh. ${R.batOn && T.loss > 0 ? "Akku-Verluste sind in der Spalte Vorteil schon abgezogen. " : ""}${R.runY ? `Laufende Kosten (${num(R.run, 0)} €) sind nur im Gesamtwert abgezogen. ` : ""}Eigene Preise und Jahreswerte unter Anpassen → Aussehen → Sparschwein.</div>`;
    }
    return `<div class="card">${h}<div class="m3pg">${pig}<div><div class="m3pgv">${num(R.adv, 0)} €</div><span class="mut">Vorteil durch Solar ${lbl} (${mo(R.start)}) · ${dur}</span></div></div>${tabs}${body}
      <details class="m3phow"><summary>Wie gerechnet?</summary>Solar und Einspeisung kommen Monat für Monat aus der Langzeitstatistik von Home Assistant${R.pre ? `; die Zeit davor (${ym(R.pre.from)} – ${ym(R.pre.to)}) ${R.pre.how === "zaehler" ? "aus dem Zählerstand deiner Sensoren minus dem, was die Statistik kennt, nach üblichem Jahresverlauf auf die Monate verteilt" : R.pre.how === "eingetragen" ? "aus deinen eingetragenen Jahreswerten" : "geschätzt aus den aufgezeichneten Monaten"}` : ""}. Selbst verbraucht = Solar − Einspeisung${R.batOn ? " − Akku-Verluste" : ""}. Jedes Jahr wird mit seinem Bezugspreis gerechnet (eigener Eintrag, sonst für vergangene Jahre der Ø-Haushaltsstrompreis in Deutschland laut BDEW, sonst der heutige Preis), die Einspeisung mit ${num(R.feed, 2)} ct. „Abbezahlt etwa“ rechnet mit dem Vorteil der letzten 12 Monate weiter.${R.batAvail ? "" : " Akku-Verluste brauchen getrennte Energiezähler für Laden und Entladen (Haus → Energiequellen)."}</details></div>`;
  }
  /* ---- G1: Ring „Wohin der Strom geht“ ---- */
  _m3Dist(houseK, heatK, heatPv, wwK, price) {
    const cd = this._m3Car() ? this._m3CarDay() || { kwh: 0, pv: 0 } : null, carK = cd ? cd.kwh : 0, restK = Math.max(0, houseK - heatK - wwK - carK), tot = Math.max(.01, heatK + wwK + carK + restK);
    const it = [["heat", "Heizung (Raumheizer)", heatK, "#f97316", "radiator", heatK > 0 ? Math.round(heatPv / heatK * 100) + " % Solar" : ""], ["ww", "Warmwasser (Heizstab)", wwK, "#38bdf8", "boiler", ""], ...(cd ? [["car", "Auto (Modul 8)", carK, "#22d3ee", "car", cd.kwh > 0 ? Math.round(cd.pv / cd.kwh * 100) + " % Solar" : ""]] : []), ["rest", "Haushalt und Rest", restK, "#2dd4bf", "fridge", ""]];
    const r = 46, C = 2 * Math.PI * r; let off = 0;
    const arcs = it.map(([, , v, c]) => { const f = v / tot; if (f <= 0) return ""; const len = Math.max(0, f * C - (f < 1 ? 2 : 0)), a = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${c}" stroke-width="16" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 60 60)"/>`; off += f * C; return a; }).join("");
    const gsOn = this._m3Has("gs"); let sub = "";
    if (this._m3RestOpen) {
      let devs = [];
      if (gsOn) { this._gsLoad(); const H = (this._gsD && this._gsD.hist) || {}, n = new Date(), td = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; devs = (this._gsState().devices || []).map((d) => ({ n: d.name || "Gerät", g: this._gxAlt(d.img || d.icon || "") || "plug", v: (H[d.id] || []).filter((x) => x.d === td).reduce((a, x) => a + (x.s || 0) + (x.b || 0) + (x.g || 0), 0) })).filter((d) => d.v > .005).sort((a, b) => b.v - a.v); }
      const used = devs.reduce((a, d) => a + d.v, 0);
      sub = `<div class="m3dsub">${devs.map((d) => `<div>${this._gx(d.g, 22)}<b>${esc(d.n)}</b><span>${num(d.v, 2)} kWh</span></div>`).join("")}<div>${this._gx("plug", 22)}<b>Sonstiges</b><span>${num(Math.max(0, restK - used), 1)} kWh</span></div>${gsOn ? "" : `<em class="mut sm">Mit Modul 4 (Gerätestrom) erscheinen hier Waschmaschine, Trockner und Co. einzeln.</em>`}</div>`;
    }
    return `<div class="card"><h2>${ic("layers", 18)}Wohin der Strom heute geht</h2><div class="m3dist"><div class="m3dr"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="16"/>${arcs}</svg><div><b>${num(tot, 1)}</b><span>kWh heute</span></div></div>
      <div class="m3dl">${it.map(([k, l, v, c, g, x]) => `<div class="m3di${k === "rest" ? " rest" : ""}" style="--c:${c}"${k === "rest" ? ` data-act="m3rest" role="button" tabindex="0" aria-expanded="${!!this._m3RestOpen}"` : ""}>${this._gx(g, 32, { on: v > 0 })}<div><small>${l}</small><b>${num(v, 1)} kWh · ${Math.round(v / tot * 100)} %${x ? ` · <em>${x}</em>` : ""}</b>${k === "rest" ? `<small class="m3dx">${gsOn ? "Geräte aus Modul 4" : "Aufschlüsseln"} ${this._m3RestOpen ? "▴" : "▾"}</small>` : ""}</div><span class="m3de">${num(v * price / 100, 2)} €</span></div>`).join("")}</div></div>${sub}
      <div class="mut sm" style="margin:8px 0 0">Warmwasser ist aus der Laufzeit des Heizstabs geschätzt. Der Rest ist Verbrauch minus Heizung, Warmwasser${cd ? " und Auto" : ""}.</div></div>`;
  }
  /* ---- Bewegung: Werte zählen beim Zeitraumwechsel hoch ---- */
  _m3Count() {
    if (!this._m3Cnt || Date.now() - this._m3Cnt > 1500 || this._rkCfg().anim === "aus") return;
    try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (_) { /* ohne matchMedia */ }
    this._m3Cnt = 0;
    requestAnimationFrame(() => this.shadowRoot.querySelectorAll(".m3tiles .v, .m3ring .rv b").forEach((el) => {
      const t = el.firstChild; if (!t || t.nodeType !== 3) return;
      const raw = t.textContent.trim(), dec = (raw.split(",")[1] || "").length, to = parseFloat(raw.replace(/\./g, "").replace(",", ".")); if (!isFinite(to) || to <= 0) return;
      const t0 = performance.now(), D = 650, step = (now) => { const f = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - f, 3); t.textContent = num(to * e, dec); if (f < 1) requestAnimationFrame(step); else t.textContent = raw; };
      requestAnimationFrame(step);
    }));
  }
  /* „In Betrieb seit“ als zwei Auswahlfelder (Monat, Jahr) statt Monatsfeld: Das Monatsfeld des Browsers klappte bei jedem neuen Wert aus Home Assistant wieder zu (2026.12.2n52) */
  _m3SinceSel(since) {
    const MN = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    const cy = new Date().getFullYear(), y = since ? +since.slice(0, 4) : 0, mo = since ? +since.slice(5, 7) : 0;
    const ys = []; for (let k = cy; k >= 2000; k--) ys.push(k);
    return `<span class="m3since"><select class="inp" data-f="enm3sinceM" aria-label="Monat der Inbetriebnahme"><option value="">Monat</option>${MN.map((n, i) => `<option value="${i + 1}"${mo === i + 1 ? " selected" : ""}>${n}</option>`).join("")}</select><select class="inp" data-f="enm3sinceY" aria-label="Jahr der Inbetriebnahme"><option value="">Jahr</option>${ys.map((k) => `<option value="${k}"${y === k ? " selected" : ""}>${k}</option>`).join("")}</select></span>`;
  }
  _m3PigLook() {
    
    const m = this._cfg.layout.m3 || {}, cy = new Date().getFullYear(), y0 = m.since ? +m.since.slice(0, 4) : null;
    const BD = { 2014: 29.14, 2015: 28.7, 2016: 28.8, 2017: 29.28, 2018: 29.47, 2019: 30.46, 2020: 31.81, 2021: 32.16, 2022: 37.91, 2023: 45.73, 2024: 40.92, 2025: 39.6 };
    const D = this._m3PigD, first = D && D.mon ? Object.keys(D.mon).sort()[0] : null, preYears = y0 && first ? Array.from({ length: +first.slice(0, 4) - y0 + 1 }, (_, i) => y0 + i) : [];
    const years = y0 ? Array.from({ length: cy - y0 }, (_, i) => y0 + i) : [], py = m.py || {}, pre = m.pre || {};
    return `<div class="lsec">${ic("total", 15)}Sparschwein (freiwillig)</div>
      <div class="vrow"><span>Anschaffungskosten der Anlage<small class="mut" style="display:block">In Euro, mit Akku und Montage. Leer: nur der Vorteil.</small></span><input class="inp" style="width:110px" type="number" min="0" step="100" data-f="enm3cost" value="${m.cost ? esc(String(m.cost)) : ""}" placeholder="z. B. 3400"></div>
      <div class="vrow"><span>In Betrieb seit<small class="mut" style="display:block">Monat der Inbetriebnahme. Liegt er vor der Aufzeichnung in Home Assistant, wird die Zeit davor ergänzt.</small></span>${this._m3SinceSel(m.since)}</div>
      ${m.feed ? `<div class="vrow"><span>Eigene Einspeisevergütung<small class="mut" style="display:block">ct/kWh. Bei EEG-Anlagen fest für 20 Jahre. Eigener Wert nur für Modul 3, überschreibt den Haus-Preis (${num(this._feed(), 2)} ct). Leeren, dann gilt wieder der Haus-Preis.</small></span><input class="inp" style="width:110px" type="number" min="0" max="100" step="0.01" data-f="enm3feed" value="${m.feed ? esc(String(m.feed)) : ""}" placeholder="${num(this._feed(), 2)}"></div>` : this._n2HwZeile("total", "Einspeisevergütung", `${num(this._feed(), 2)} ct/kWh`, "pr", "Auch für Modul 1, 4 und 8")}
      <div class="vrow"><span>Laufende Kosten im Jahr<small class="mut" style="display:block">Euro, z. B. Versicherung, Wartung, Zählermiete. Wird abgezogen.</small></span><input class="inp" style="width:110px" type="number" min="0" step="10" data-f="enm3run" value="${m.run ? esc(String(m.run)) : ""}" placeholder="0"></div>
      <div class="vrow"><span>Akku-Verluste abziehen<small class="mut" style="display:block">Braucht getrennte Energiezähler für Laden und Entladen.</small></span>${this._sw ? this._sw("enm3bat", "", m.bat !== false, "Akku-Verluste abziehen") : `<button class="gsch ${m.bat !== false ? "sel" : ""}" data-act="enm3bat">${m.bat !== false ? "An" : "Aus"}</button>`}</div>
      ${years.length ? `<div class="mut sm" style="margin:10px 0 4px"><b>Bezugspreis je Jahr</b> (ct/kWh, mit Grundpreis anteilig). Leer: Ø Deutschland laut BDEW, für das laufende Jahr der heutige Preis.</div>
      <div class="m3py">${years.map((y) => `<label><span>${y}</span><input class="inp" type="number" min="0" max="200" step="0.01" data-f="enm3py" data-k="${y}" value="${py[y] ? esc(String(py[y])) : ""}" placeholder="${BD[y] != null ? num(BD[y], 2) : num(this._price(), 1)}"></label>`).join("")}</div>` : ""}
      ${preYears.length ? `<div class="mut sm" style="margin:12px 0 4px"><b>Jahreswerte vor der Aufzeichnung</b> (kWh, freiwillig). Home Assistant zeichnet erst ab ${first.slice(5, 7)}/${first.slice(0, 4)} auf. Aus Jahresabrechnung der Einspeisung oder Wechselrichter-App – genauer als Zählerstand oder Schätzung. Einspeisung leer: anteilig.</div>
      <div class="m3py pre">${preYears.map((y) => `<label><span>${y}${y === +first.slice(0, 4) ? " (bis " + first.slice(5, 7) + ")" : ""}</span><input class="inp" type="number" min="0" step="1" data-f="enm3pre" data-k="${y}" data-w="pv" value="${pre[y] && pre[y].pv ? esc(String(pre[y].pv)) : ""}" placeholder="Solar"><input class="inp" type="number" min="0" step="1" data-f="enm3pre" data-k="${y}" data-w="exp" value="${pre[y] && pre[y].exp != null ? esc(String(pre[y].exp)) : ""}" placeholder="Einspeisung"></label>`).join("")}</div>` : ""}`;
  }

