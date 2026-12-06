  /* ================= Modul 19 v1.5 – Neue Ansicht (Konzept „Hauptbildschirm“) =================
     Quellen als Kreise über dem Haus, Verbraucher als Karten links und rechts, Linien wie Strahlen zum Haus,
     darunter Jetzt-Tipp, „Heute: woher → wohin“ und die Zeitreise. Nur am Computer und Tablet quer; Handy und Wand-Ansicht bleiben wie sie sind. */
  _efxNeu(items, hubW) {
    const c = this._efxCfg(), hub = c.hub, mix = this._efMix || { tot: 0 }, f = (w) => this._efxFmtW(Math.abs(w));
    const rank = (x) => (x.n.flow === "supply" ? 0 : 1);
    const srcs = items.filter((x) => x.src).sort((a, b) => rank(a) - rank(b) || (b.on - a.on)), circ = srcs.slice(0, 3), extra = srcs.slice(3);
    const cons = items.filter((x) => !x.src), bot = cons.filter((x) => /^bottom/.test(x.p)), side = cons.filter((x) => !/^bottom/.test(x.p));
    const left = side.filter((x) => EF_POS[x.p][0] <= 2), right = side.filter((x) => EF_POS[x.p][0] > 2);
    const bar = mix.tot > 0 ? `<i class="nnb" aria-hidden="true">${EF_MIX.map(([k, , col]) => (mix[k] > 0 ? `<b style="width:${(mix[k] / mix.tot * 100).toFixed(1)}%;background:${col}"></b>` : "")).join("")}</i>` : "";
    const card = (x, s, tag) => {
      const au = this._efxAuto(x.n), pz = this._efxPreis(x.n), t = tag || (au ? au.txt : pz ? pz.txt : "");
      const sub = x.nd ? "keine Daten" : au && x.on ? `${au.txt}${x.n.bottom_label ? " · " + x.n.bottom_label : ""}` : x.n.bottom_label || this._efxSub(x);
      return `<button class="nn${x.on ? " on" : ""}${x.nd ? " nd" : ""}" data-s="${s}" data-act="efxdet" data-k="${x.p}" data-p="${x.p}" data-w="${Math.round(x.w)}" data-c="${x.col}" style="--c:${x.col}" aria-label="${esc(x.n.name)}: ${x.nd ? "keine Daten" : f(x.w)}">
        <span class="nni">${this._efxImgN(x.n, { on: x.on })}</span><span class="nnt"><small>${esc(x.n.name)}</small><b>${x.nd ? "–" : f(x.w)}</b><em>${esc(sub)}</em></span>${t ? `<span class="nng">${esc(t)}</span>` : ""}${x.on && !x.nd && x.n.flow === "consume" ? bar : ""}</button>`;
    };
    const circle = (x) => {
      const pz = this._efxPreis(x.n), sub = x.nd ? "keine Daten" : pz ? pz.txt : x.n.bottom_label || this._efxSub(x);
      return `<button class="nns${x.on ? " on" : ""}${x.nd ? " nd" : ""}" data-s="t" data-act="efxdet" data-k="${x.p}" data-p="${x.p}" data-w="${Math.round(x.w)}" data-c="${x.col}" style="--c:${x.col}" aria-label="${esc(x.n.name)}: ${x.nd ? "keine Daten" : f(x.w)}">
        <span class="nnr">${this._efxImgN(x.n, { on: x.on })}</span><span class="nnt"><b>${x.nd ? "–" : (x.w > 5 && x.kind === "bat" ? "+" : "") + f(x.w)}</b><em>${esc(x.n.name)} · ${esc(sub)}</em></span></button>`;
    };
    return `<div class="efneu" id="efneu" data-cvd="${c.cvd ? 1 : ""}"><svg class="eflines" aria-hidden="true"></svg>
      <div class="nncol l">${left.map((x) => card(x, "l")).join("")}</div>
      <div class="nnmid"><div class="nnsrc">${circ.map(circle).join("")}</div><div class="nnhub">${this._efxNodeHtml("hub", hub, hubW)}</div><div class="nnhl">${esc(hub.name || "Haus")}${mix.tot > 0 ? " · " + esc(this._efxMixTxt(mix)) : ""}</div></div>
      <div class="nncol r">${right.map((x) => card(x, "r")).join("")}</div>
      ${bot.length || extra.length ? `<div class="nnbot">${extra.map((x) => card(x, "b", "QUELLE")).join("")}${bot.map((x) => card(x, "b")).join("")}</div>` : ""}</div>`;
  }
  /* Strahlen vom Haus zu allen Karten und Kreisen; Teilchen über den gemeinsamen Zeichen-Takt */
  _efxNeuLines() {
    const r = this.shadowRoot, b = r && r.getElementById("efneu"), svg = b && b.querySelector("svg.eflines"), h = b && (b.querySelector(".efn.hub .efhr") || b.querySelector(".efn.hub")); if (!b || !svg || !h) return;
    const g = b.getBoundingClientRect(), hb = h.getBoundingClientRect(), hx = hb.left - g.left + hb.width / 2, hy = hb.top - g.top + hb.height / 2, rr = hb.width / 2 - 1;
    const c = this._efxCfg(), cvd = !!c.cvd; let an = this._rkCfg().anim; try { if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) an = "aus"; } catch (_) { /* egal */ }
    b.dataset.an = an; let off = "", act = "", spec = [];
    b.querySelectorAll(".nn,.nns").forEach((el) => {
      const q = (el.querySelector(".nnr") || el).getBoundingClientRect(), s = el.dataset.s, w = +el.dataset.w, col = el.dataset.c, on = el.classList.contains("on"), p = el.dataset.p;
      const nx = q.left - g.left + q.width / 2, ny = q.top - g.top + q.height / 2, ang = Math.atan2(ny - hy, nx - hx), sx = hx + Math.cos(ang) * rr, sy = hy + Math.sin(ang) * rr;
      let ex = nx, ey = ny, d;
      if (s === "l" || s === "r") { ex = s === "l" ? q.right - g.left : q.left - g.left; const k = Math.abs(ex - sx) * .5; d = `M${sx.toFixed(1)},${sy.toFixed(1)} C${(sx + (s === "l" ? -k : k)).toFixed(1)},${sy.toFixed(1)} ${(ex + (s === "l" ? k : -k)).toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`; }
      else { ey = s === "t" ? q.bottom - g.top : q.top - g.top; const k = Math.abs(ey - sy) * .5, up = ey < sy; d = `M${sx.toFixed(1)},${sy.toFixed(1)} C${sx.toFixed(1)},${(sy + (up ? -k : k)).toFixed(1)} ${ex.toFixed(1)},${(ey + (up ? k : -k)).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`; }
      const pid = `efn_${p}`, f = Math.max(0, Math.min(1, (Math.log10(Math.max(10, Math.abs(w))) - 1) / 2.5));
      if (!on) { off += `<path id="${pid}" class="eftr" d="${d}" stroke="${col}"/>`; return; }
      const nd0 = c.nodes[p] || {}, dash = cvd ? (nd0.link === "grid" || /grid/.test(nd0.image || "") ? ' stroke-dasharray="11 7"' : nd0.link === "bat" || /batt/.test(nd0.image || "") ? ' stroke-dasharray="1 7"' : "") : "", sw = (1.6 + 2.6 * f).toFixed(1);
      act += `<path class="efgl" d="${d}" stroke="${col}" stroke-width="${(+sw + 4).toFixed(1)}"/><path id="${pid}" class="efln" d="${d}" stroke="${col}" stroke-width="${sw}"${dash}/>`;
      if (an !== "aus") spec.push({ pid, n: Math.round(3 + 7 * f), dur: +(4.8 - 3.2 * f).toFixed(2), r: 1.5 + 1.2 * f, rev: w <= 0, col });
    });
    const out = off + act; if (svg.innerHTML !== out) svg.innerHTML = out;
    this._efxCanvas(b, svg, spec, an);
  }
  /* Jetzt-Tipp: einfache Regeln aus Überschuss und Preis (ohne Prognose) */
  _efxTipp(items) {
    const net = items.find((x) => x.kind === "net"), lv = this._efxLive(), pr = lv && lv.preis, f = (w) => this._efxFmtW(Math.abs(w));
    let t = "";
    if (net && net.w > 300) t = `<b>Jetzt-Tipp:</b> ${f(net.w)} gehen gerade ins Netz – ein Gerät jetzt zu starten nutzt den Überschuss.`;
    else if (pr && pr.stufe === "guenstig") t = `<b>Jetzt-Tipp:</b> Der Strom ist gerade günstig (${pr.ct.toLocaleString("de-DE", { maximumFractionDigits: 1 })} ct) – eine gute Zeit für Waschmaschine, Spülmaschine und Co.`;
    else if (pr && pr.stufe === "teuer" && net && net.w < -300) t = `<b>Jetzt-Tipp:</b> Der Strom ist gerade teuer (${pr.ct.toLocaleString("de-DE", { maximumFractionDigits: 1 })} ct) – große Verbraucher später starten.`;
    return t ? `<div class="nntip" role="status">${ic("info", 16)}<span>${t}</span></div>` : "";
  }
  /* Heute: woher → wohin als zwei Balken (Quellen oben, Ziele unten) */
  _efxWoher() {
    const H = this._efxStatLoad({ range: "day", off: 0 }); if (!H || H.err || !H.any) return "";
    const T = H.tot, c = this._efxCfg(), f1 = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: 1 });
    const src = [["Sonne", T.gen, "#fbbf24"], ["Akku", T.bat, "#4ade80"], ["Netz", T.imp, "#818cf8"]].filter(([, v]) => v > 0.05);
    const cs = Object.keys(EF_POS).filter((p) => c.nodes[p] && c.nodes[p].on && c.nodes[p].flow === "consume").map((p) => [c.nodes[p].name, (H.cons[p] || {}).kwh || 0, c.nodes[p].color || EF_POS[p][3]]).filter(([, v]) => v > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const rest = Math.max(0, T.use - cs.reduce((a, [, v]) => a + v, 0)), dst = [["Haus", rest, "#2dd4bf"], ...cs, ["in Akku", T.chg, "#4ade80"], ["Einspeisung", T.exp, "#d97706"]].filter(([, v]) => v > 0.05);
    const row = (a) => { const tot = a.reduce((s, [, v]) => s + v, 0) || 1; return `<div class="nnbr">${a.map(([l, v, col]) => `<span style="flex:${v};background:${col}" title="${esc(l)} ${f1(v)} kWh">${v / tot >= .07 ? `<em>${esc(l)} ${f1(v)}</em>` : ""}</span>`).join("")}</div>`; };
    return src.length && dst.length ? `<div class="nnbx"><h4>Heute · woher → wohin</h4>${row(src)}${row(dst)}</div>` : "";
  }
  /* Zeitreise: Solar und Verbrauch über den Tag aus dem Energiebuch (stündlich), heute oder gestern */
  _efxZeit() {
    const off = this._efNeuDay === -1 ? -1 : 0, H = this._efxStatLoad({ range: "day", off });
    const bt = (k, l) => `<button class="${off === k ? "on" : ""}" data-act="efnday" data-k="${k}" aria-pressed="${off === k}">${l}</button>`;
    const head = `<div class="nnzh"><h4>Zeitreise</h4><span class="nnzb">${bt(-1, "gestern")}${bt(0, "heute")}</span></div>`;
    if (!H || H.err || !H.any || !(H.bars || []).length) return `<div class="nnbx nnz">${head}<small class="mut">${H && H.err ? "Keine Verlaufsdaten" : "Verlauf wird geladen …"}</small></div>`;
    const Wd = 1000, Ht = 110, n = H.bars.length, X = (i) => ((i + .5) / n) * Wd, mx = Math.max(0.1, ...H.bars.map((b) => Math.max(b.gen || 0, b.use || 0))), Y = (v) => Ht - 6 - (v / mx) * (Ht - 14);
    const pts = (k) => H.bars.map((b, i) => `${X(i).toFixed(1)},${Y(b[k] || 0).toFixed(1)}`).join(" ");
    const now = new Date(), nx = off === 0 ? ((now.getHours() + now.getMinutes() / 60) / 24) * Wd : -1;
    const ax = [0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => `<text x="${(h / 24 * Wd).toFixed(0)}" y="${Ht + 14}" text-anchor="${h === 0 ? "start" : h === 24 ? "end" : "middle"}">${String(h).padStart(2, "0")}</text>`).join("");
    return `<div class="nnbx nnz">${head}<svg viewBox="0 0 ${Wd} ${Ht + 20}" role="img" aria-label="Solar und Verbrauch über den Tag"><polygon points="${X(0).toFixed(1)},${Ht - 6} ${pts("gen")} ${X(n - 1).toFixed(1)},${Ht - 6}" fill="#fbbf24" opacity=".22"/><polyline points="${pts("gen")}" fill="none" stroke="#fbbf24" stroke-width="2.2"/><polyline points="${pts("use")}" fill="none" stroke="#2dd4bf" stroke-width="2.2"/>${nx >= 0 ? `<line x1="${nx.toFixed(1)}" x2="${nx.toFixed(1)}" y1="2" y2="${Ht - 6}" stroke="#fff" stroke-width="1.5" opacity=".8"/><circle cx="${nx.toFixed(1)}" cy="4" r="4" fill="#fff"/>` : ""}${ax}</svg><div class="nnzl"><span style="color:#fbbf24">● Solar</span><span style="color:#2dd4bf">● Verbrauch</span><small class="mut">Prognose und Tag abspielen folgen</small></div></div>`;
  }
