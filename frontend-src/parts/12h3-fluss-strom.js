  /* ================= Modul 19 v0.9 – Strom-Reiter in neuer Optik (Konzept E) und Ideen W2, W3, W4, W7 =================
     E1 Lichtsäulen: Hausverbrauch je Stunde (Tag) bzw. je Tag/Monat, gestapelt nach Herkunft Solar, Akku, Netz, Sonstige.
     E2 Verbraucher mit Solar-Anteil. Rechnung aus der Langzeitstatistik der Kachel-Entitäten (Stunden-Mittelwerte der
        Leistung, im Jahr Tages-Mittelwerte), gleiche Regeln wie das Fluss-Bild: Einspeisung und Akku-Laden zuerst vom Solar.
     Zeitraum Tag · Woche · Monat · Jahr mit ‹ › wie in Modul 3. Kein Sankey (gefiel nicht). */
  _efP() { if (!this._efPr) { let r = "day"; try { r = localStorage.getItem("fh_ef_rng") || "day"; } catch (_) { /* egal */ } this._efPr = { range: ["day", "week", "month", "year"].includes(r) ? r : "day", off: 0 }; } return this._efPr; }
  _efPer(P) {
    const now = new Date(), o = P.off, y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    let s, e, n, u;
    if (P.range === "week") { const wd = (now.getDay() + 6) % 7; s = new Date(y, m, d - wd + 7 * o); e = new Date(y, m, d - wd + 7 * o + 7); n = 7; u = "d"; }
    else if (P.range === "month") { s = new Date(y, m + o, 1); e = new Date(y, m + o + 1, 1); n = new Date(y, m + o + 1, 0).getDate(); u = "d"; }
    else if (P.range === "year") { s = new Date(y + o, 0, 1); e = new Date(y + o + 1, 0, 1); n = 12; u = "m"; }
    else { s = new Date(y, m, d + o); e = new Date(y, m, d + o + 1); n = 24; u = "h"; }
    return { s, e, end: new Date(Math.min(+e, +now)), n, u, cur: o === 0 };
  }
  _efPLbl(P, R) {
    const f = (dt, o) => dt.toLocaleDateString("de-DE", o);
    if (P.range === "day") return P.off === 0 ? "Heute" : P.off === -1 ? "Gestern" : f(R.s, { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
    if (P.range === "week") { const l = new Date(+R.e - 864e5); return `${f(R.s, { day: "2-digit", month: "2-digit" })} – ${f(l, { day: "2-digit", month: "2-digit" })}`; }
    if (P.range === "month") return f(R.s, { month: "long", year: "numeric" });
    return String(R.s.getFullYear());
  }
  /* Verbindung zu Modul 4 (Gerätestrom) und Modul 8 (Wallbox): Tageswerte je Gerät für den Zeitraum */
  _efLkLoad(P, R) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const key = P ? P.range + ":" + P.off : "now", c = (this._efLkC = this._efLkC || {}), h = c[key];
    if (h && Date.now() - h.ts < 12e4) { this._efLk = h.d; return h.d; }
    if (this._efLkBusy === key) return h ? h.d : null;
    this._efLkBusy = key;
    const s = R ? R.s : new Date(), e = R ? R.e : new Date(Date.now() + 864e5);
    this._hass.callWS({ type: "fenster_heizung/ef_link", start: iso(s), end: iso(e) }).then((d) => { c[key] = { ts: Date.now(), d }; this._efLk = d; })
      .catch(() => { c[key] = { ts: Date.now(), d: { gs: [], wb: null } }; })
      .finally(() => { this._efLkBusy = null; if (this._mdSees("ef")) this._render(); if (this._modal && this._modal.type === "efxedit") this._renderModal(); });
    return h ? h.d : null;
  }
  /* Quelle einer Verbraucher-Kachel: { k: "gs"|"wb"|"own", g } */
  _efLkFor(n, L) {
    if (!L || n.flow !== "consume" || n.src === "own") return { k: "own" };
    const ids = [n.power, n.bottom, n.top, n.left, n.right, ...(n.group || [])].filter(Boolean);
    if (n.src === "wb") return L.wb ? { k: "wb", g: L.wb } : { k: "own" };
    if (/^gs:/.test(n.src || "")) { const g = (L.gs || []).find((x) => "gs:" + x.id === n.src); return g ? { k: "gs", g } : { k: "own" }; }
    const g = (L.gs || []).find((x) => x.ent && ids.includes(x.ent)); if (g) return { k: "gs", g };
    if (L.wb && ((L.wb.ents || []).some((x) => ids.includes(x)) || /car|wallbox/i.test(n.image || "") || /\b(auto|e-?auto|wallbox|laden|ladestation|elektroauto)\b/i.test(n.name || ""))) return { k: "wb", g: L.wb };
    return { k: "own" };
  }
  /* kWh-Zähler einer Verbraucher-Kachel: eine der Wert-Entitäten (oben/unten/links/rechts) mit Einheit Wh/kWh/MWh und state_class total(_increasing) */
  _efxEid(n) {
    if (!n || n.flow !== "consume" || (n.group || []).length) return "";
    for (const k of [n.energy, n.bottom, n.top, n.left, n.right]) {
      const st = k && this._hass.states[k], a = (st && st.attributes) || {};
      if (st && /^[kM]?Wh$/i.test(a.unit_of_measurement || "") && /^total/.test(a.state_class || "")) return k;
    }
    return "";
  }
  /* Alle Leistungs-Entitäten, die das Fluss-Bild nutzt (inkl. Gruppen-Kacheln) */
  _efxPowIds(nodes) {
    const ids = new Set();
    nodes.forEach((n) => { if (n.flow === "split") { if (n.power_to_node) ids.add(n.power_to_node); if (n.power_to_house) ids.add(n.power_to_house); } else if ((n.group || []).length) n.group.forEach((e) => ids.add(e)); else { const p = this._efxPid(n); if (p) ids.add(p); } });
    return [...ids];
  }
  _efxStatLoad(P, force) {
    const c = this._efxCfg(), nodes = Object.keys(EF_POS).filter((p) => c.nodes[p] && c.nodes[p].on).map((p) => ({ p, n: c.nodes[p] })), ids = this._efxPowIds(nodes.map((x) => x.n)), R = this._efPer(P);
    const eids = [...new Set(nodes.map((x) => this._efxEid(x.n)).filter(Boolean))], all = [...new Set([...ids, ...eids])];
    const key = P.range + ":" + P.off + ":" + all.join(",");
    const cache = (this._efSt = this._efSt || {});
    if (!ids.length) return null;
    const h = cache[key]; if (h && !force && (!R.cur || Date.now() - h.ts < 12e4)) return h;
    if (this._efStBusy === key) return h || null;
    this._efStBusy = key;
    /* Feiner rechnen, wo es geht: Stunden-Mittel verrechnen Bezug und Einspeisung bzw. Laden und Entladen innerhalb derselben Stunde
       (Auto lädt kurz über der PV-Leistung → Akku/Netz, danach Überschuss → im Stundenmittel „alles Solar“). Die 5-Minuten-Statistik
       hält Home Assistant etwa 10 Tage (recorder purge_keep_days) – für Tag und Woche in dieser Zeit wird mit 5 Minuten gerechnet. */
    const fine = (P.range === "day" || P.range === "week") && Date.now() - +R.s < 9 * 864e5;
    const per = P.range === "year" ? "day" : "hour";
    const hs = new Date(); hs.setMinutes(0, 0, 0);
    const q = (s, e, period) => this._hass.callWS({ type: "recorder/statistics_during_period", start_time: s.toISOString(), end_time: e.toISOString(), statistic_ids: all, period, types: ["mean", "change"] });
    const live = R.cur && +hs < +R.end && +hs >= +R.s;
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    /* Schnell anzeigen statt alles abzuwarten: Stunden-Werte, Energiebuch und die feine 5-Minuten-Statistik laufen gleichzeitig;
       jedes Ergebnis wird sofort gezeigt, die feinere Rechnung ersetzt die grobe, sobald sie da ist. */
    let E = null, base = null, fineOk = false;
    const publish = () => {
      if (!base) return;
      cache[key] = this._efxEbMerge({ ts: Date.now(), live: R.cur, res: base.res, ...this._efxStatCalc(nodes, base.r || {}, R, base.per, P, base.r5 || {}) }, E, R, P);
      if (this._mdSees("ef")) this._render();
    };
    const coarse = () => q(R.s, live ? hs : R.end, per).then((r) => { if (!fineOk) { base = { r, r5: {}, per, res: "h" }; publish(); }
      return live ? q(hs, R.end, "5minute").catch(() => ({})).then((r5) => { if (!fineOk) { base = { r, r5, per, res: "h" }; publish(); } }) : null; });
    const eb = this._hass.callWS({ type: "fenster_heizung/ebuch", start: iso(R.s), end: iso(R.e), res: P.range === "day" ? "hour" : "day" }).catch(() => null).then((x) => { E = x; publish(); });
    const fi = fine ? q(R.s, R.end, "5minute").then((r5) => { if (Object.values(r5 || {}).some((l) => (l || []).length)) { fineOk = true; base = { r: {}, r5, per, res: "5" }; publish(); } }).catch(() => {}) : Promise.resolve();
    Promise.all([coarse(), fi, eb])
      .catch(() => { if (!cache[key]) cache[key] = { ts: Date.now(), err: true, bars: [], cons: [], tot: null }; })
      .finally(() => { if (this._efStBusy === key) this._efStBusy = null; if (this._mdSees("ef")) this._render(); });
    return h || null;
  }
  _efxStatCalc(nodes, r, R, per, P, r5 = {}) {
    const ts = (x) => (typeof x.start === "number" ? x.start : Date.parse(x.start)), unit = (id) => ((this._hass.states[id] || {}).attributes || {}).unit_of_measurement || "";
    const kf = (id) => (/^kW$/i.test(unit(id)) ? 1000 : 1), ef = (id) => (/^Wh$/i.test(unit(id)) ? 0.001 : /^MWh$/i.test(unit(id)) ? 1000 : 1);
    /* map: Zeitpunkt → Leistung je Entität (W), emap: Zeitpunkt → Zähler-Zuwachs (kWh), stp: Länge des Abschnitts in Stunden */
    const map = {}, emap = {}, stp = {};
    const add = (res, step) => Object.entries(res).forEach(([id, l]) => { const k = kf(id), e = ef(id); (l || []).forEach((x) => { const t = ts(x); stp[t] = step;
      if (isFinite(x.mean)) (map[t] = map[t] || {})[id] = x.mean * k;
      if (isFinite(x.change)) (emap[t] = emap[t] || {})[id] = x.change * e; }); });
    add(r, per === "day" ? 24 : 1); add(r5, 1 / 12);
    Object.keys(emap).forEach((t) => { map[t] = map[t] || {}; });
    const val = (t, id) => (map[t] && isFinite(map[t][id]) ? map[t][id] : 0);
    const nodeW = (n, t) => {
      if (n.flow === "split") return Math.abs(val(t, n.power_to_node)) - Math.abs(val(t, n.power_to_house));
      if ((n.group || []).length) return n.group.reduce((a, e) => a + Math.abs(val(t, e)), 0);
      const v = val(t, this._efxPid(n)); return n.flow === "supply" ? -Math.abs(v) : n.flow === "consume" ? Math.abs(v) : n.invert ? -v : v;
    };
    const bucket = (t) => { const d = new Date(t); return P.range === "day" ? d.getHours() : P.range === "year" ? d.getMonth() : Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(R.s.getFullYear(), R.s.getMonth(), R.s.getDate())) / 864e5 + .5); };
    const bars = Array.from({ length: R.n }, () => ({ pv: 0, bat: 0, net: 0, oth: 0, use: 0, gen: 0, exp: 0, imp: 0, chg: 0, pvBat: 0, pvExp: 0, netBat: 0 })), cons = {}, src = {}, evb = [];
    /* tot: Herkunft im Haus (pv, bat, net, oth), dazu Netzbezug gesamt (imp), Einspeisung (exp), Akku geladen (chg) und wohin der Solarstrom ging (pvBat, pvExp) */
    const tot = { pv: 0, bat: 0, net: 0, oth: 0, use: 0, gen: 0, exp: 0, imp: 0, chg: 0, pvBat: 0, pvExp: 0, netBat: 0 };
    Object.keys(map).map(Number).sort((a, b) => a - b).forEach((t) => {
      const m = { pv: 0, bat: 0, net: 0, oth: 0 }, kwh = (stp[t] || 1) / 1000; let out = 0, gen = 0, exp = 0, chg = 0;
      nodes.forEach(({ p, n }) => {
        if (n.flow === "consume") return;
        const k = this._efxKind(n);
        /* getrennte Sensoren (Bezug/Einspeisung, Entladen/Laden): beide Richtungen einzeln zählen statt sie zu verrechnen */
        const parts = n.flow === "split" ? [-Math.abs(val(t, n.power_to_house)), Math.abs(val(t, n.power_to_node))] : [nodeW(n, t)];
        parts.forEach((w) => { if (w < 0) { m[k] += -w; (src[p] = src[p] || { kwh: 0, k }).kwh += -w * kwh; } else if (w > 0) { out += w; if (k === "net") exp += w; if (k === "bat") chg += w; } if (k === "pv") gen += Math.abs(w); });
      });
      if (nodes.filter(({ n }) => this._efxKind(n) === "bat").length > 1) { const um = Math.min(m.bat, chg); m.bat -= um; chg -= um; out -= um; }  /* mehrere Speicher: Umladen kommt nicht im Haus an */
      const imp = m.net, take = Math.min(m.pv, out); m.pv -= take; out -= take; if (out > 0) m.oth = Math.max(0, m.oth - out);
      /* Solar-Überschuss geht zuerst in den Akku, der Rest ins Netz; was der Akku darüber hinaus lädt, kam aus dem Netz */
      const pvBat = Math.min(take, chg), pvExp = Math.min(Math.max(0, take - pvBat), exp), netBat = Math.max(0, Math.min(chg - pvBat, imp));
      m.net = Math.max(0, m.net - netBat);
      const use = m.pv + m.bat + m.net + m.oth, b = bars[bucket(t)]; if (!b) return;
      ["pv", "bat", "net", "oth"].forEach((k) => { b[k] += m[k] * kwh; tot[k] += m[k] * kwh; }); b.use += use * kwh; tot.use += use * kwh; tot.gen += gen * kwh; tot.exp += exp * kwh;
      tot.imp += imp * kwh; tot.chg += chg * kwh; tot.pvBat += pvBat * kwh; tot.pvExp += pvExp * kwh; tot.netBat += netBat * kwh;
      b.gen += gen * kwh; b.exp += exp * kwh; b.imp += imp * kwh; b.chg += chg * kwh; b.pvBat += pvBat * kwh; b.pvExp += pvExp * kwh; b.netBat += netBat * kwh;
      const fpv = use > 0 ? m.pv / use : 0, fbat = use > 0 ? m.bat / use : 0;
      const cw = [];
      nodes.forEach(({ p, n }) => {
        if (n.flow !== "consume") return;
        const eid = this._efxEid(n), ez = eid && emap[t] && isFinite(emap[t][eid]) ? Math.max(0, emap[t][eid]) : null;  // Zähler bevorzugt, sonst aus der Leistung
        const w = ez != null ? ez : Math.max(0, nodeW(n, t)) * kwh, o = (cons[p] = cons[p] || { kwh: 0, pv: 0, bat: 0, net: 0, meter: 0, pow: 0 });
        o.kwh += w; o.pv += w * fpv; o.bat += w * fbat; o.net += w * Math.max(0, 1 - fpv - fbat);   /* Herkunft je Gerät: anteilig nach der Herkunft im Haus in dieser Stunde */ if (ez != null) o.meter++; else o.pow++;
        cw.push([p, Math.max(0, nodeW(n, t))]);
      });
      if (P.range === "day" && imp >= 1000) evb.push({ t, len: (stp[t] || 1) * 3600e3, gd: imp, nb: netBat, cw });   /* Netzbezug-Spitze: ab 1 kW aus dem Netz */
    });
    /* C4 Ereignisse erklären: zusammenhängende Spitzen zu einem Ereignis, dazu die Geräte, die dabei am meisten liefen */
    const events = [];
    evb.sort((x, y) => x.t - y.t).forEach((b) => {
      const wh = b.gd * b.len / 3600e3; let e = events[events.length - 1];
      if (!e || b.t - e.e > b.len) { e = { s: b.t, e: b.t, peak: 0, wh: 0, nb: 0, cw: {} }; events.push(e); }
      e.e = b.t + b.len; e.peak = Math.max(e.peak, b.gd); e.wh += wh; e.nb += b.nb * b.len / 3600e3; b.cw.forEach(([p, w]) => { e.cw[p] = (e.cw[p] || 0) + w * b.len / 3600e3; });
    });
    const ev = events.filter((e) => e.wh >= 100).map((e) => {
      const tot = Object.values(e.cw).reduce((a, b) => a + b, 0), who = Object.entries(e.cw).filter(([, v]) => tot > 0 && v / tot >= .2 && v >= 60).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p]) => p);
      return { s: e.s, e: e.e, peak: Math.round(e.peak), kwh: Math.round(e.wh / 10) / 100, who, bat: e.nb > e.wh * .35 };
    });
    return { bars, cons, tot, src, events: ev, any: Object.keys(map).length > 0 };
  }
  /* Haus-Energiebuch für alle Module: Abfrage (2 Minuten im Speicher) und Hilfen */
  _ebIso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  _ebQ(s, e, res) {
    const k = this._ebIso(s) + ":" + this._ebIso(e) + ":" + res, c = (this._ebC = this._ebC || {});
    if (c[k] && Date.now() - c[k].ts < 12e4) return c[k].p;
    const p = this._hass.callWS({ type: "fenster_heizung/ebuch", start: this._ebIso(s), end: this._ebIso(e), res }).catch(() => null);
    c[k] = { ts: Date.now(), p }; return p;
  }
  /* Summe der Zeilen als Name → kWh (fields aus der Antwort) */
  _ebSum(E, rows) { const F = (E && E.fields) || [], t = {}; F.forEach((f) => { t[f] = 0; }); (rows || []).forEach((r) => r.v.forEach((x, j) => { t[F[j]] += x; })); t.use = (t.pv || 0) + (t.bat || 0) + (t.net || 0); return t; }
  /* Ab wann ist ein Abschnitt vollständig gezählt? (erste volle Stunde bzw. erster voller Tag nach dem Start) */
  _ebFrom(E, unit) { if (!E || !E.first) return null; const f = new Date(E.first * 1000), part = f.getMinutes() || f.getSeconds(); return unit === "h" ? new Date(f.getFullYear(), f.getMonth(), f.getDate(), f.getHours() + (part ? 1 : 0)) : new Date(f.getFullYear(), f.getMonth(), f.getDate() + (f.getHours() || part ? 1 : 0)); }
  /* Haus-Energiebuch (energiebuch.py, alle 20 s): ersetzt je Säule die Rechnung aus der Statistik, sobald es für den ganzen Abschnitt Werte hat */
  _efxEbMerge(H, E, R, P) {
    H.eb = { n: 0, first: (E && E.first) || 0, ok: !!(E && E.ok) };
    if (!E || !E.first || !(E.rows || []).length || !H.bars) return H;
    const F = E.fields || ["pv", "bat", "net", "exp", "chg", "gen", "imp", "pvb", "pvx", "nb"], ix = (k) => F.indexOf(k);
    const d0 = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
    const bStart = (i) => (P.range === "day" ? new Date(R.s.getFullYear(), R.s.getMonth(), R.s.getDate(), i) : P.range === "year" ? new Date(R.s.getFullYear(), i, 1) : new Date(R.s.getFullYear(), R.s.getMonth(), R.s.getDate() + i));
    const bOf = (row) => { const t = d0(row.d); return P.range === "day" ? row.h : P.range === "year" ? t.getMonth() : Math.round((t - new Date(R.s.getFullYear(), R.s.getMonth(), R.s.getDate())) / 864e5); };
    /* nur ganze Abschnitte nach dem Start des Energiebuchs (sonst fehlte der Teil davor) */
    const f = new Date(E.first * 1000), firstOk = P.range === "day" ? new Date(f.getFullYear(), f.getMonth(), f.getDate(), f.getHours() + (f.getMinutes() || f.getSeconds() ? 1 : 0)) : new Date(f.getFullYear(), f.getMonth(), f.getDate() + (f.getHours() || f.getMinutes() ? 1 : 0));
    const acc = {};
    E.rows.forEach((row) => { const i = bOf(row); if (i == null || i < 0 || i >= H.bars.length || bStart(i) < firstOk) return; const a = (acc[i] = acc[i] || new Array(F.length).fill(0)); row.v.forEach((x, j) => { a[j] += x; }); });
    Object.entries(acc).forEach(([i, v]) => {
      const g = (k) => v[ix(k)] || 0;
      H.bars[i] = { pv: g("pv"), bat: g("bat"), net: g("net"), oth: 0, use: g("pv") + g("bat") + g("net"), gen: g("gen"), exp: g("exp"), imp: g("imp"), chg: g("chg"), pvBat: g("pvb"), pvExp: g("pvx"), netBat: g("nb"), eb: true };
      H.eb.n++;
    });
    if (H.eb.n) {
      const T = { pv: 0, bat: 0, net: 0, oth: 0, use: 0, gen: 0, exp: 0, imp: 0, chg: 0, pvBat: 0, pvExp: 0, netBat: 0 };
      H.bars.forEach((b) => Object.keys(T).forEach((k) => { T[k] += b[k] || 0; }));
      H.tot = T; H.any = true;
      /* mehrere Speicher aus den Haus-Werten: Entladen je Speicher ebenfalls aus dem Energiebuch, wenn es den ganzen Zeitraum je Speicher gezählt hat */
      const c = this._efxCfg(), bn = Object.keys(c.nodes).filter((p) => c.nodes[p].on && /^bat/.test(c.nodes[p].link || "")), bid = (p) => "b" + (c.nodes[p].link.slice(3) || "1");
      if (bn.length > 1 && E.bats && E.bats_first && d0(E.bats_first) < R.s && bn.every((p) => E.bats[bid(p)])) { H.src = { ...(H.src || {}) }; bn.forEach((p) => { H.src[p] = { kwh: E.bats[bid(p)][1], k: "bat" }; }); }
    }
    return H;
  }
  _efxResTxt(H) {
    const E = H.eb || {}, all = E.n && E.n === H.bars.length, old = H.res === "5" ? "5-Minuten-Statistik" : "Stundenmitteln der Statistik (Bezug und Einspeisung derselben Stunde gleichen sich dort teils aus)";
    if (all) return "Gerechnet mit dem Haus-Energiebuch (alle 20 Sekunden gezählt).";
    if (E.n) return `Haus-Energiebuch seit ${new Date(E.first * 1000).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} Uhr (alle 20 Sekunden), davor aus ${old}.`;
    if (E.first) return `Das Haus-Energiebuch zählt seit ${new Date(E.first * 1000).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} Uhr und übernimmt ${this._efP().range === "day" ? "ab der nächsten vollen Stunde" : "ab dem nächsten ganzen Tag"}. Bis dahin aus ${old}.`;
    if (E.ok === false) return `Gerechnet aus ${old}. Genauer wird es mit dem Haus-Energiebuch: dafür Solar- und Netzleistung unter Einstellungen → Haus → Energiequellen eintragen.`;
    return `Gerechnet aus ${old}.`;
  }
  /* Verbraucher-Kacheln mit Verbrauch und Solar-Anteil im Zeitraum, größte zuerst (auch für den Tablet-Modus) */
  _efxConsList(P, R, H, c) {
    const L = this._efLkLoad(P, R), ln = (o) => o.pv + o.bat + o.net;
    return Object.keys(EF_POS).filter((p) => c.nodes[p] && c.nodes[p].on && c.nodes[p].flow === "consume").map((p) => {
      const n = c.nodes[p], own = H.cons[p] || { kwh: 0, pv: 0, bat: 0, net: 0, meter: 0 }, lk = this._efLkFor(n, L);
      /* Modul 4/8 erst ab dem Tag, an dem das Gerät dort eingerichtet ist – liegt der Zeitraum davor, eigene Rechnung */
      const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (lk.k !== "own" && lk.g.first && lk.g.first < iso(R.e)) { const g = lk.g; return { p, n, src: lk.k, kwh: ln({ pv: g.pv, bat: g.bat || 0, net: g.net }), pv: g.pv, bat: g.bat || 0, net: g.net, part: g.first > iso(R.s) }; }
      return { p, n, src: own.meter ? "meter" : "pow", kwh: own.kwh, pv: own.pv, bat: own.bat || 0, net: own.net != null ? own.net : Math.max(0, own.kwh - own.pv), own: true };
    }).filter((x) => x.kwh > 0.0005 || x.src === "gs" || x.src === "wb").sort((a, b) => b.kwh - a.kwh);
  }
  /* C4 Ereignisse: Netzbezug-Spitzen des Tages mit Begründung */
  _efxEvCard(H, P) {
    if (P.range !== "day" || !H || H.err || !H.any) return "";
    const L = (H.events || []).slice().sort((a, b) => b.peak - a.peak).slice(0, 6).sort((a, b) => a.s - b.s), hm = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    return `<div class="card"><div class="efh2">${ic("alert", 16)}Ereignisse · Netzbezug-Spitzen</div>${L.length ? L.map((e) => `<div class="efsv" style="--c:#f87171"><span class="efsvt"><b>${hm(e.s)}${e.e - e.s > 6e5 ? ` – ${hm(e.e)}` : ""}</b><small>${esc(this._efxEvTxt(e))}</small></span><span class="efsvv"><b>${(Math.round(e.kwh * 10) / 10).toLocaleString("de-DE")} kWh</b><small class="efsvu">aus dem Netz</small></span></div>`).join("") : `<div class="mut sm">Heute gab es keine Spitze über 1 kW aus dem Netz.</div>`}<div class="efsvf">Ab 1 kW aus dem Netz. Die Geräte sind die, die in dieser Zeit am meisten liefen – gerechnet aus den Leistungswerten der Kacheln.</div></div>`;
  }
  /* Strom-Reiter ohne Wackeln (2026.12.2b3): Die Werte kommen in Schritten (Stunden, 5 Minuten, Energiebuch, Modul 4/8).
     Jeder Schritt baut die Seite neu; war ein Zwischenstand kürzer, schob der Browser die Seite ganz unten einmal hoch.
     Die Höhe wird je Zeitraum gemerkt und als Mindesthöhe gehalten, solange noch nachgeladen wird – die Seite wird nur länger, nie kürzer. */
  _efStrom(narrow) {
    const P = this._efP(), k = P.range + ":" + P.off, h = this._efStrMin(k);
    setTimeout(() => this._efStrMeasure(k), 0);
    return `<div class="efstr"${h ? ` style="min-height:${h}px"` : ""}><div class="efstri">${this._efStrom0(narrow)}</div></div>`;
  }
  _efStrBusy() { return !!(this._efStBusy || this._efLkBusy); }
  /* Mindesthöhe: was der Zeitraum schon einmal hoch war; bei einem neuen Zeitraum, solange er lädt, so hoch wie der letzte fertige */
  _efStrMin(k) {
    const hs = (this._efStrH = this._efStrH || { fin: {} });
    return Math.max(hs[k] || 0, this._efStrBusy() && !hs.fin[k] ? hs._last || 0 : 0);
  }
  _efStrMeasure(k) {
    const sr = this.shadowRoot, el = sr && sr.querySelector(".efstri"), P = this._efPr; if (!el || !P || P.range + ":" + P.off !== k) return;
    const h = Math.ceil(el.offsetHeight); if (!h) return;
    const hs = (this._efStrH = this._efStrH || { fin: {} });
    hs[k] = Math.max(hs[k] || 0, h); if (!this._efStrBusy()) { hs.fin[k] = true; hs._last = hs[k]; }
    const o = el.parentNode, m = this._efStrMin(k); if (o && parseInt(o.style.minHeight || "0", 10) !== m) o.style.minHeight = m + "px";
  }
  _efStrom0(narrow) {
    const P = this._efP(), R = this._efPer(P), c = this._efxCfg(), H = this._efxStatLoad(P), RG = [["day", "Tag"], ["week", "Woche"], ["month", "Monat"], ["year", "Jahr"]];
    const nav = `<div class="efpn"><div class="seg oseg">${RG.map(([k, l]) => `<button class="${P.range === k ? "sel" : ""}" data-act="efxrng" data-k="${k}">${l}</button>`).join("")}</div><div class="efpnv"><button class="ibtn" data-act="efxoff" data-k="-1" aria-label="Zurück">‹</button><b>${esc(this._efPLbl(P, R))}</b><button class="ibtn" data-act="efxoff" data-k="1" ${P.off >= 0 ? "disabled" : ""} aria-label="Weiter">›</button></div></div>`;
    if (!this._efxPowIds(Object.values(c.nodes).filter((n) => n.on)).length) return `${nav}<div class="card empty">${ic("energy", 34)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Keine Leistungssensoren</div>Der Strom-Reiter rechnet mit den Leistungssensoren deiner Kacheln. Lege sie unter „Einrichten“ fest.</div>`;
    if (!H) return `${nav}<div class="card empty">Verlauf wird geladen …</div>`;
    if (H.err || !H.any) return `${nav}<div class="card empty">${ic("info", 30)}<div style="margin:8px 0 2px;font-weight:700;color:var(--primary-text-color)">Keine Langzeitstatistik</div>Für diesen Zeitraum liefert Home Assistant keine Werte. Die Sensoren brauchen eine „state_class“ (measurement), damit sie in der Langzeitstatistik landen.</div>`;
    const T = H.tot, f1 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: v >= 100 ? 0 : 1 }), f2 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2 }), pc = (a, b) => (b > 0 ? Math.round(a / b * 100) : 0);
    const sel = this._efSel != null && this._efSel < H.bars.length ? this._efSel : null;
    const sum = `<div class="efsum">${[["Verbrauch", f1(T.use) + " kWh", "#2dd4bf"], ["aus Solar", pc(T.pv, T.use) + " %", "#fbbf24"], ["Autarkie", (T.use > 0 ? 100 - pc(T.net, T.use) : 0) + " %", "#4ade80"], ["Solar erzeugt", f1(T.gen) + " kWh", "#fbbf24"]].map(([l, v, col]) => `<div><small>${l}</small><b style="color:${col}">${v}</b></div>`).join("")}</div>`;
    /* E1 Lichtsäulen */
    const mx = Math.max(.001, ...H.bars.map((b) => b.use)), lab = (i) => (P.range === "day" ? i : P.range === "year" ? ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][i] : P.range === "week" ? ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][i] : i + 1);
    const tick = (i) => (P.range === "day" ? i % 6 === 0 : P.range === "month" ? i % 5 === 0 : true);
    const cols = H.bars.map((b, i) => `<button class="efsc${sel === i ? " sel" : ""}" data-act="efxsel" data-k="${i}" aria-label="${esc(String(lab(i)))}: ${f1(b.use)} kWh"><span class="efsb" style="height:${(b.use / mx * 100).toFixed(1)}%">${EF_MIX.map(([k, , col]) => (b[k] > 0 && b.use > 0 ? `<i style="height:${(b[k] / b.use * 100).toFixed(2)}%;background:${col}"></i>` : "")).reverse().join("")}</span><small>${tick(i) ? lab(i) : ""}</small></button>`).join("");
    const sb = sel != null ? H.bars[sel] : null;
    const det = sb ? `<div class="efsd"><b>${esc(P.range === "day" ? `${sel}–${sel + 1} Uhr` : P.range === "year" ? new Date(R.s.getFullYear(), sel, 1).toLocaleDateString("de-DE", { month: "long" }) : new Date(R.s.getFullYear(), R.s.getMonth(), R.s.getDate() + sel).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }))}</b> · ${f1(sb.use)} kWh${EF_MIX.filter(([k]) => sb[k] > 0.0005).map(([k, l, col]) => ` · <span style="color:${col}">${pc(sb[k], sb.use)} % ${l}</span>`).join("")}</div>` : `<div class="efsd mut">Tippe auf eine Säule für die Werte</div>`;
    const e1 = `<div class="card efsec1"><div class="efh2">${ic("chart", 16)}Herkunft ${P.range === "day" ? "pro Stunde" : P.range === "year" ? "pro Monat" : "pro Tag"}</div><div class="efcols n${H.bars.length > 24 ? "m" : ""}">${cols}</div><div class="efleg2">${EF_MIX.map(([, l, col]) => `<span><i style="background:${col}"></i>${l}</span>`).join("")}<span class="mut">Höhe = Hausverbrauch</span></div><div class="efsres">${ic("info", 13)}<span>${this._efxResTxt(H)}</span></div>${det}</div>`;
    /* E2 Verbraucher mit Solar-Anteil */
    const list = this._efxConsList(P, R, H, c);
    const SRC = { gs: ["Modul 4", "Werte aus Modul 4 · Gerätestrom (alle 20 s gerechnet)", "gs"], wb: ["Modul 8", "Werte aus Modul 8 · Ladestatistik", "ev"], meter: ["Zähler", "aus dem kWh-Zähler des Geräts", ""], pow: ["aus Leistung", "aus dem Leistungssensor hochgerechnet", ""] };
    const e2 = `<div class="card"><div class="efh2">${ic("energy", 16)}Woher der Strom kam · je Verbraucher</div>${list.length ? list.map((x) => {
      const col = x.n.color || EF_POS[x.p][3], s = pc(x.pv, x.kwh), S3 = SRC[x.src], three = x.bat != null;
      const tag = S3[2] ? `<button class="efsrc lnk" data-act="mdgo" data-k="${S3[2]}" title="${S3[1]}">${S3[0]} ›</button>` : `<em class="efsrc" title="${S3[1]}">${S3[0]}</em>`;
      const bar = three ? [["pv", x.pv], ["bat", x.bat], ["net", x.net]].map(([k, v]) => (v > 0 && x.kwh > 0 ? `<i class="m ${k}" style="width:${(v / x.kwh * 100).toFixed(1)}%"></i>` : "")).join("") : `<i style="width:${s}%"></i>`;
      const det = three ? `<small><span class="c-pv">Solar ${f2(x.pv)}</span>${x.bat > 0.0005 ? ` · <span class="c-bat">Akku ${f2(x.bat)}</span>` : ""}${x.net > 0.0005 ? ` · <span class="c-net">Netz ${f2(x.net)}</span>` : ""}</small>` : `<small>davon ${f2(x.pv)} kWh Solar · ${s} %</small>`;
      return `<div class="efsv" style="--c:${col}"><span class="efq sm"><span class="efqi">${this._efxImgN(x.n, { on: x.kwh > 0 })}</span></span><span class="efsvt"><b>${esc(x.n.name)}${tag}</b><span class="efsvb${three ? " m3" : ""}">${bar}</span>${x.part ? `<small class="efsvp">erst ab Einrichtung in ${S3[0]}</small>` : ""}</span><span class="efsvv"><b>${f2(x.kwh)} kWh</b><small class="efsvu">verbraucht${three ? ` · ${s} % Solar` : ""}</small>${det}</span></div>`; }).join("") : `<div class="mut sm">Keine Verbraucher-Kacheln mit Leistungssensor.</div>`}
      ${list.length ? `<div class="efleg2 efsvl"><span><i style="background:#fbbf24"></i>Solar</span>${list.some((x) => x.bat != null) ? `<span><i style="background:#a78bfa"></i>Akku</span><span><i style="background:#f87171"></i>Netz</span>` : ""}</div>` : ""}
      <div class="efsvf">Ganzer Verbrauch des Geräts. Mit „Modul 4“ oder „Modul 8“ kommen die Werte direkt aus diesen Modulen (Solar, Akku, Netz), sonst rechnet Modul 19 selbst nach der Herkunft des Hausstroms in derselben Stunde.${H.live ? ` Stand ${new Date(H.ts).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}.` : ""}${list.some((x) => x.src === "pow") ? " Mit kWh-Zähler an der Kachel wird die eigene Rechnung genauer." : ""} Quelle ändern: Kachel bearbeiten → „Werte im Strom-Reiter“.</div></div>`;
    return `${nav}${sum}<div class="efsgrid${narrow ? " nar" : ""}"><div class="efsmain">${e1}${this._efxSrcCard(H, c)}</div><div class="efsside">${e2}${this._efxEvCard(H, P)}${this._efxCost(T)}</div></div>`;
  }
  /* ---------------- Woher kam der Strom? Anteile je Quelle, Netz- und Akku-Bilanz, wohin der Solarstrom ging ---------------- */
  _efxSrcCard(H, c) {
    const T = H.tot, f1 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2 }), pc = (a, b) => (b > 0 ? a / b * 100 : 0), pcs = (a, b) => `${Math.round(pc(a, b))} %`;
    if (!(T.use > 0)) return "";
    const COL = Object.fromEntries(EF_MIX.map(([k, , col]) => [k, col])), has = (k) => Object.values(H.src || {}).some((x) => x.k === k) || T[k] > 0.005;
    const bar = (parts, tot) => `<div class="efmx">${parts.filter(([v]) => v > 0.0005).map(([v, col, l]) => `<i style="width:${pc(v, tot).toFixed(2)}%;background:${col}" title="${esc(l)}: ${f1(v)} kWh"></i>`).join("")}</div>`;
    /* einzelne Erzeuger/Speicher, wenn es mehrere einer Art gibt (zwei Solaranlagen, zwei Akkus) */
    const sub = (k) => { const L = Object.entries(H.src || {}).filter(([, x]) => x.k === k && x.kwh > 0.005).map(([p, x]) => ({ n: (c.nodes[p] || {}).name || p, kwh: x.kwh })); return L.length > 1 ? `<div class="efmxs">${L.sort((a, b) => b.kwh - a.kwh).map((x) => `<span>${esc(x.n)} <b>${f1(x.kwh)} kWh</b></span>`).join("")}</div>` : ""; };
    const row = (k, l, v, note) => `<div class="efmxr" style="--c:${COL[k]}"><span class="efmxd"></span><span class="efmxt"><b>${l}</b>${note ? `<small>${note}</small>` : ""}${sub(k)}</span><span class="efmxv"><b>${f1(v)} kWh</b><small>${pcs(v, T.use)}</small></span></div>`;
    const rows = [
      has("pv") ? row("pv", "Solar direkt", T.pv, `${f1(T.gen)} kWh erzeugt`) : "",
      has("bat") ? row("bat", "Akku", T.bat, `entladen ${f1(T.bat)} kWh · geladen ${f1(T.chg)} kWh${T.chg > 0.005 ? ` (${pcs(T.pvBat, T.chg)} aus Solar)` : ""}`) : "",
      row("net", "Netz", T.net, `Bezug ${f1(T.imp)} kWh${T.netBat > 0.005 ? ` (davon ${f1(T.netBat)} kWh in den Akku)` : ""} · Einspeisung ${f1(T.exp)} kWh`),
      T.oth > 0.005 ? row("oth", "Sonstige", T.oth, "Kacheln ohne Art Solar, Akku oder Netz") : ""].join("");
    const pvHome = Math.max(0, T.gen - T.pvBat - T.pvExp);
    const solar = T.gen > 0.005 ? `<div class="efmxh">Wohin ging der Solarstrom? <b>${f1(T.gen)} kWh</b></div>${bar([[pvHome, COL.pv, "ins Haus"], [T.pvBat, COL.bat, "in den Akku"], [T.pvExp, "#4ade80", "ins Netz"]], T.gen)}
      <div class="efmxl"><span><i style="background:${COL.pv}"></i>ins Haus ${f1(pvHome)} kWh · ${pcs(pvHome, T.gen)}</span>${T.pvBat > 0.005 ? `<span><i style="background:${COL.bat}"></i>in den Akku ${f1(T.pvBat)} kWh · ${pcs(T.pvBat, T.gen)}</span>` : ""}<span><i style="background:#4ade80"></i>eingespeist ${f1(T.pvExp)} kWh · ${pcs(T.pvExp, T.gen)}</span></div>` : "";
    const saldo = T.imp - T.exp;
    return `<div class="card efmix"><div class="efh2">${ic("energy", 16)}Woher kam der Strom?<small class="mut">Hausverbrauch ${f1(T.use)} kWh</small></div>
      ${bar(EF_MIX.map(([k, l, col]) => [T[k], col, l]), T.use)}
      <div class="efmxrs">${rows}</div>
      <div class="efmxk"><div><small>Unabhängig vom Netz</small><b style="color:#4ade80">${pcs(T.use - T.net, T.use)}</b></div><div><small>Eigenverbrauch Solar</small><b style="color:${COL.pv}">${T.gen > 0.005 ? pcs(T.gen - T.pvExp, T.gen) : "–"}</b></div><div><small>Netz-Saldo</small><b style="color:${saldo > 0 ? COL.net : "#4ade80"}">${saldo > 0 ? "" : "+"}${f1(Math.abs(saldo))} kWh</b><small>${saldo > 0 ? "mehr bezogen als eingespeist" : "mehr eingespeist als bezogen"}</small></div></div>
      ${solar}</div>`;
  }
  /* ---------------- W4 Tageswerte-Leiste unter dem Brett ---------------- */
  _efxToday() {
    if (this._efxCfg().today === false) return "";
    const H = this._efxStatLoad({ range: "day", off: 0 }); if (!H || H.err || !H.any) return "";
    const T = H.tot, f1 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: 1 });
    const sk = this._efxCfg().sankey ? this._efxSankey() : "";
    return sk + `<div class="eftd"><b>heute</b><span><i style="background:#fbbf24"></i>${f1(T.gen)} kWh Solar</span><span><i style="background:#2dd4bf"></i>${f1(T.use)} kWh Verbrauch</span><span><i style="background:#4ade80"></i>${T.use > 0 ? Math.round(100 - T.net / T.use * 100) : 0} % Autarkie</span>${T.exp > 0.05 ? `<span><i style="background:#a78bfa"></i>${f1(T.exp)} kWh eingespeist</span>` : ""}${this._m3Has && this._m3Has("en") ? `<button class="efgo" data-act="mdgo" data-k="en">Energie öffnen ${ic("chev", 12)}</button>` : ""}</div>`;
  }
  /* A4 Mini-Sankey: Quellen (Solar, Netz, Akku) links, Ziele (Haus, Akku laden, Einspeisung) rechts, Tagessummen in kWh */
  _efxSankey() {
    const H = this._efxStatLoad({ range: "day", off: 0 }); if (!H || H.err || !H.any) return "";
    const T = H.tot, f1 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: 1 });
    const L = [["Solar", "#fbbf24", [["Haus", T.pv], ["Akku", T.pvBat], ["Netz", T.pvExp]]], ["Netz", "#f87171", [["Haus", T.net], ["Akku", T.netBat]]], ["Akku", "#a78bfa", [["Haus", T.bat]]]]
      .map(([n, col, o]) => ({ n, col, o: o.filter(([, v]) => v > 0.005) })).map((x) => ({ ...x, v: x.o.reduce((a, [, v]) => a + v, 0) })).filter((x) => x.v > 0.005);
    const tot = L.reduce((a, x) => a + x.v, 0); if (tot <= 0.01) return "";
    const R = [["Haus", "#2dd4bf"], ["Akku", "#a78bfa"], ["Netz", "#fb7185"]].map(([n, col]) => ({ n: n === "Netz" ? "Einspeisung" : n === "Akku" ? "Akku laden" : n, k: n, col, v: L.reduce((a, x) => a + x.o.filter(([t]) => t === n).reduce((b, [, v]) => b + v, 0), 0) })).filter((x) => x.v > 0.005);
    const W = 600, H0 = 96, gap = 6, bw = 10, X0 = 92, X1 = W - 92 - bw, MIN = 17, sc = (H0 - gap * 3) / tot;
    let y = 4; L.forEach((x) => { x.y = y; x.h = Math.max(MIN, x.v * sc); y += x.h + gap; });
    y = 4; R.forEach((x) => { x.y = y; x.h = Math.max(MIN, x.v * sc); y += x.h + gap; });
    const oy = {}, iy = {}; let ribbons = "";
    L.forEach((x) => { let cy = x.y; x.o.forEach(([t, v]) => { const r = R.find((q) => q.k === t); if (!r) return; const h = Math.max(1.5, v * sc), ty = (iy[t] = iy[t] == null ? r.y : iy[t]), xm = (X0 + bw + X1) / 2;
      ribbons += `<path d="M${X0 + bw},${cy.toFixed(1)} C${xm},${cy.toFixed(1)} ${xm},${ty.toFixed(1)} ${X1},${ty.toFixed(1)} L${X1},${(ty + h).toFixed(1)} C${xm},${(ty + h).toFixed(1)} ${xm},${(cy + h).toFixed(1)} ${X0 + bw},${(cy + h).toFixed(1)}Z" fill="${x.col}" opacity=".32"><title>${esc(x.n)} → ${esc(r.n)}: ${f1(v)} kWh</title></path>`; cy += h; iy[t] += h; }); });
    const nodes = L.map((x) => `<rect x="${X0}" y="${x.y.toFixed(1)}" width="${bw}" height="${x.h.toFixed(1)}" rx="3" fill="${x.col}"/><text x="${X0 - 8}" y="${(x.y + x.h / 2 + 4).toFixed(1)}" text-anchor="end">${esc(x.n)} ${f1(x.v)}</text>`).join("")
      + R.map((x) => `<rect x="${X1}" y="${x.y.toFixed(1)}" width="${bw}" height="${x.h.toFixed(1)}" rx="3" fill="${x.col}"/><text x="${X1 + bw + 8}" y="${(x.y + x.h / 2 + 4).toFixed(1)}">${esc(x.n)} ${f1(x.v)}</text>`).join("");
    return `<div class="efsk"><b>Wohin ging der Strom heute? <small>kWh</small></b><svg viewBox="0 0 ${W} ${Math.max(y, H0) + 4}" role="img" aria-label="Tagesbilanz: Solar ${f1(T.gen)} kWh, Haus ${f1(T.use)} kWh">${ribbons}${nodes}</svg></div>`;
  }
  /* A5 Detail-Blatt je Kachel: jetzt, heute, Herkunft, Sensor */
  _efxDetModal() {
    const m = this._modal, c = this._efxCfg(), n = c.nodes[m.pos]; if (!n) return "";
    const nd = this._efxNoData(n), w = nd ? 0 : this._efxNodeW(n), a = Math.abs(w), col = n.color || EF_POS[m.pos][3] || "#2dd4bf", H = this._efxStatLoad({ range: "day", off: 0 });
    const own = H && !H.err && H.any && H.cons && H.cons[m.pos], f1 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: 2 });
    const rich = n.flow === "supply" ? "liefert Strom" : n.flow === "consume" ? "verbraucht" : w >= 0 ? "nimmt Strom auf" : "gibt Strom ins Haus";
    const row = (l, v) => `<div class="vrow"><span>${l}</span><b>${v}</b></div>`;
    const pid = this._efxPid(n), dot = this._efxDot(n);
    return `<div class="ov" data-act="close"></div><div class="sheet efdet" role="dialog" aria-modal="true" style="--c:${col}"><div class="sh"><div><b>${esc(n.name)}</b><span>${nd ? "Keine Daten" : a < 5 ? "Ruht" : rich}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="efdn"><b style="color:${col}">${nd ? "–" : this._efxFmtW(a)}</b><small>${nd ? "" : w < -5 ? "ins Haus" : w > 5 && n.flow !== "supply" ? "zur Kachel" : ""}</small></div>
      ${row("Heute", own && own.kwh > 0.004 ? `${f1(own.kwh)} kWh` : "–")}
      ${own && own.kwh > 0.004 && own.pv != null && n.flow === "consume" ? row("Davon Solar", `${Math.round(Math.max(0, Math.min(1, own.pv / own.kwh)) * 100)} %`) : ""}
      ${own && own.kwh > 0.004 && n.flow === "consume" && own.bat > 0.0005 ? row("Davon Akku", `${Math.round(Math.max(0, Math.min(1, own.bat / own.kwh)) * 100)} %`) : ""}${own && own.kwh > 0.004 && n.flow === "consume" && own.net > 0.0005 ? row("Davon Netz", `${Math.round(Math.max(0, Math.min(1, own.net / own.kwh)) * 100)} %`) : ""}
      ${dot ? row("Status", esc(dot[1])) : ""}
      ${(() => { const md = this._efxMode(n); return md ? row("Akku-Modus", esc(md.txt)) + (md.goal != null ? row("Ziel-Ladestand", `${md.goal} %`) : "") : ""; })()}
      ${(() => { const au = this._efxAuto(n); return au ? row("Ladeart (Modul 8)", esc(au.txt)) : ""; })()}
      ${(() => { const pz = this._efxPreis(n); return pz ? row("Strompreis jetzt", `<span class="efct-t ${pz.stufe}">${esc(pz.txt)}${pz.lbl ? " · " + pz.lbl : ""}</span>`) : ""; })()}
      ${n.link ? row("Sensor", "aus den Haus-Werten") : pid ? `<button class="vrow efgm" data-act="efxmore" data-e="${esc(pid)}"><span>Sensor<small class="mut" style="display:block">${esc(pid)}</small></span><b>${ic("chev", 16)}</b></button>` : ""}
    </div>`;
  }
  /* ---------------- W2 Vorlagen ---------------- */
  _efxTpl(id) {
    const mk = (p, o) => ({ ...this._efxBlank(p), ...o });
    const T = {
      efh: { top_1: { name: "Solar Dach", image: "hd:pvRoof", flow: "supply", color: "#facc15" }, left_1: { name: "Netz", image: "hd:grid", flow: "split", color: "#f87171" }, left_3: { name: "Akku", image: "hd:battery", flow: "both", color: "#a78bfa" }, right_1: { name: "Warmwasser", image: "hd:boiler", flow: "consume", color: "#38bdf8" }, bottom: { name: "Waschmaschine", image: "hd:washer", flow: "consume", color: "#f97316" } },
      flat: { top_1: { name: "Balkon", image: "hd:balcony", flow: "supply", color: "#fbbf24" }, left_1: { name: "Netz", image: "hd:grid", flow: "split", color: "#f87171" }, right_1: { name: "Kühlschrank", image: "hd:fridge", flow: "consume", color: "#38bdf8" }, right_3: { name: "PC", image: "hd:pc", flow: "consume", color: "#2dd4bf" }, bottom: { name: "Steckdose", image: "hd:plug", flow: "consume", color: "#f97316" } },
      ev: { top_1: { name: "Solar Dach", image: "hd:pvRoof", flow: "supply", color: "#facc15" }, left_1: { name: "Netz", image: "hd:grid", flow: "split", color: "#f87171" }, left_3: { name: "Akku", image: "hd:battery", flow: "both", color: "#a78bfa" }, right_1: { name: "Wallbox", image: "hd:wallbox", flow: "consume", color: "#22d3ee" }, right_3: { name: "Auto", image: "hd:car", flow: "consume", color: "#f472b6", run_w: 100 } },
    }[id];
    if (!T) return;
    const c = this._efxClone(); let n = 0;
    Object.entries(T).forEach(([p, o]) => { if (!c.nodes[p]) { c.nodes[p] = mk(p, o); n++; } });
    if (!c.hub.image || c.hub.image === "🏠") c.hub.image = id === "flat" ? "hd:flat" : "hd:house";
    this._efxPut(c).then(() => { this._toast(n ? `${n} ${n === 1 ? "Kachel" : "Kacheln"} angelegt – jetzt Sensoren zuordnen` : "Alle Plätze der Vorlage sind schon belegt"); this._modal = { type: "efxmgr" }; this._renderModal(); this._render(); });
  }
  _efxTplHtml(adm) {
    return `<div class="eftpl">${EF_TPL.map(([k, g, l, d]) => `<button class="eftpb" data-act="efxtpl" data-k="${k}" ${adm ? "" : "disabled"}>${this._gx(g, 40, { on: true })}<span><b>${l}</b><small>${d}</small></span></button>`).join("")}</div>`;
  }
  /* ---------------- W3 Gruppen-Kachel: Mitglieder anzeigen ---------------- */
  _efxGrpModal() {
    const m = this._modal, n = this._efxCfg().nodes[m.pos]; if (!n) return "";
    const rows = (n.group || []).map((e) => { const w = Math.abs(this._efxToW(e)); return `<button class="vrow efgm" data-act="efxmore" data-e="${esc(e)}"><span>${esc(this._wzName(e))}<small class="mut" style="display:block">${esc(e)}</small></span><b>${isNaN(w) ? "–" : this._efxFmtW(w)}</b></button>`; }).join("");
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sh"><div><b>${esc(n.name)}</b><span>Gruppe · ${(n.group || []).length} Geräte · zusammen ${this._efxFmtW(Math.abs(this._efxNodeW(n)))}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>${rows}</div>`;
  }
  /* ---------------- W7 Sponsor-Abzeichen im Banner ---------------- */
  _efxBadge() { const s = this._spnS(); return s.active && (!s.prefs || s.prefs.badge !== false) ? `<span class="efspb" title="Modul 19 ist ein Extra für Sponsoren">${ic("heart", 12)}${s.tier === "max" ? "Sponsor Max" : "Sponsor"}</span>` : ""; }
