  /* ================= Modul 19 v1.5 – Neue Ansicht (Konzept „Hauptbildschirm“) =================
     Quellen als Kreise über dem Haus, Verbraucher als Karten links und rechts, Linien wie Strahlen zum Haus,
     darunter Jetzt-Tipp, „Heute: woher → wohin“ und die Zeitreise. Am Computer, auf dem Handy (zwei Spalten) und in der Wand-Ansicht (quer und hoch, ohne Scrollen). */
  _efxNeu(items, hubW, arr, mode) {
    const c = this._efxCfg(), hub = c.hub, mix = this._efMix || { tot: 0 }, f = (w) => this._efxFmtW(Math.abs(w));
    const rank = (x) => (x.n.flow === "supply" ? 0 : 1);
    const srcs = items.filter((x) => x.src).sort((a, b) => rank(a) - rank(b) || (b.on - a.on)), nc = srcs.filter((x) => x.kind === "bat").length > 1 ? 4 : 3, circ = srcs.slice(0, nc), extra = srcs.slice(nc);  /* zwei Speicher: vier Kreise, damit beide oben stehen */
    const cons = items.filter((x) => !x.src), bot = cons.filter((x) => /^bottom/.test(x.p)), side = cons.filter((x) => !/^bottom/.test(x.p));
    const left = side.filter((x) => EF_POS[x.p][0] <= 2), right = side.filter((x) => EF_POS[x.p][0] > 2);
    const bar = mix.tot > 0 ? `<i class="nnb" aria-hidden="true">${EF_MIX.map(([k, , col]) => (mix[k] > 0 ? `<b style="width:${(mix[k] / mix.tot * 100).toFixed(1)}%;background:${col}"></b>` : "")).join("")}</i>` : "";
    const c0 = c.nodes, frei = (L) => L.find((s) => !c0[s]), fl = frei(["left_1", "left_2", "left_3", "left_4"]), fr = frei(["right_1", "right_2", "right_3", "right_4"]);
    const mv = (x, list, i, side) => {  /* Anordnen: Pfeile tauschen mit dem Nachbarn, ⇄ wechselt die Seite */
      if (!arr) return "";
      const b = (t, lbl, ic2, dis) => `<button class="nnmb" data-act="efnmv" data-k="${x.p}|${t}" aria-label="${lbl}" title="${lbl}" ${t && !dis ? "" : "disabled"}>${ic2}</button>`, prev = list[i - 1], next = list[i + 1];
      const horiz = side === "t";
      if (horiz) return `<span class="nnmv">${xyOf(x) ? `<button class="nnmb" data-act="efnreset" data-k="${x.p}" aria-label="Zurück an den Platz in der Reihe" title="Zurück an den Platz in der Reihe">⟲</button>` : `<span class="nnmh">ziehen</span>`}</span>`;
      return `<span class="nnmv">${b(prev && prev.p, "nach oben", "▲")}${b(next && next.p, "nach unten", "▼")}${side === "l" ? b(fr, "auf die rechte Seite", "⇄") : side === "r" ? b(fl, "auf die linke Seite", "⇄") : ""}</span>`;
    };
    const xyOf = (x) => { const v = mode ? null : x.n.xy; return Array.isArray(v) && v.length === 2 ? v : null; };
    const wrap = (html, x, list, i, side) => {
      const xy = side === "t" ? xyOf(x) : null;
      const fc = xy && this._efFitC && this._efFitC[x.p], key = xy ? xy.join(",") : "", pos = fc && fc.k === key ? fc : null;  /* schon eingepasste Lage gleich mitzeichnen, sonst springt der Kreis bei jedem Neuzeichnen */
      return `<div class="nnx${arr ? " arr" : ""}${side === "t" ? " nnc" : ""}${xy ? " fr" : ""}" data-p="${x.p}"${xy ? ` style="left:${pos ? pos.l : (xy[0] * 100).toFixed(1) + "%"};top:${pos ? pos.t : (xy[1] * 100).toFixed(1) + "%"}"` : ""}>${html}${mv(x, list, i, side)}</div>`;
    };
    const card = (x, s, tag) => {
      const au = this._efxAuto(x.n), pz = this._efxPreis(x.n), t = tag || (au ? au.txt : pz ? pz.txt : "");
      const zs = x.nd ? null : this._efxState(x.n, x.w), lvl = zs && zs.lvl != null ? Math.max(0, Math.min(100, Math.round(zs.lvl))) : null, md = this._efxMode(x.n), sub0 = x.nd ? "keine Daten" : au && x.on ? `${au.txt}${x.n.bottom_label ? " · " + x.n.bottom_label : ""}` : x.n.bottom_label || this._efxSub(x), sub = md && !x.nd ? `${sub0} · ${md.txt}` : sub0;
      const art = this._tm2EfN && !x.nd ? this._tm2Art(x.n) : null, bg = art ? this._tm2Bleed(art, x.col, zs && zs.lvl != null ? zs.lvl : null) : "";  /* Tablet: Szene füllt die Kachel */
      return `<button class="nn${x.on ? " on" : ""}${x.nd ? " nd" : ""}${bg ? " d" : ""}" data-s="${s}" data-act="efxdet" data-k="${x.p}" data-p="${x.p}" data-w="${Math.round(x.w)}" data-c="${x.col}" style="--c:${x.col}" aria-label="${esc(x.n.name)}: ${x.nd ? "keine Daten" : f(x.w)}">
        ${bg}<span class="nni">${this._efxImgN(x.n, { on: x.on })}</span><span class="nnt"><small>${esc(x.n.name)}</small><b>${x.nd ? "–" : f(x.w)}${lvl != null ? `<span class="nnlv" title="Ladestand">${lvl} %</span>` : ""}</b><em>${esc(sub)}</em></span>${lvl != null ? `<i class="nnsoc" aria-hidden="true"><b style="width:${lvl}%"></b></i>` : ""}${t ? `<span class="nng">${esc(t)}</span>` : ""}${x.on && !x.nd && x.n.flow === "consume" ? bar : ""}</button>`;
    };
    const circle = (x) => {
      const pz = this._efxPreis(x.n), zs = x.nd ? null : this._efxState(x.n, x.w), lv = zs && zs.lvl != null ? ` · Ladestand ${Math.round(zs.lvl)} %` : "", sub = (x.nd ? "keine Daten" : pz ? pz.txt : x.n.bottom_label || this._efxSub(x)) + lv;
      return `<button class="nns${x.on ? " on" : ""}${x.nd ? " nd" : ""}" data-s="t" data-act="efxdet" data-k="${x.p}" data-p="${x.p}" data-w="${Math.round(x.w)}" data-c="${x.col}" style="--c:${x.col}" aria-label="${esc(x.n.name)}: ${x.nd ? "keine Daten" : f(x.w)}">
        <span class="nnt"><b>${x.nd ? "–" : (x.w > 5 && x.kind === "bat" ? "+" : "") + f(x.w)}</b><em>${esc(x.n.name)} · ${esc(sub)}</em></span><span class="nnr">${this._efxImgN(x.n, { on: x.on })}</span></button>`;
    };
    const m = mode === "m" || mode === "wh", w = mode === "w", nw = this._efNwZ && this._efNwZ.k === mode ? this._efNwZ.z : 0, z = nw || (m ? (mode === "wh" ? 1.15 : 1) : w ? .8 : ({ klein: .85, mittel: 1.1, gross: 1.3 }[this._efSize()] || 1));
    if (m) {  /* Handy und Wand hoch: Verbraucher abwechselnd links/rechts in zwei Spalten, Lage der Kreise ignoriert */
      const all = []; for (let i = 0; i < Math.max(left.length, right.length); i++) { if (left[i]) all.push(left[i]); if (right[i]) all.push(right[i]); }
      all.push(...extra, ...bot); const odd = all.length % 2 === 1;
      return `<div class="efneu mob${mode === "wh" ? " wh" : ""}" id="efneu" data-cvd="${c.cvd ? 1 : ""}" style="--nz:${z}"><svg class="eflines" aria-hidden="true"></svg>
      <div class="nnmid"><div class="nnsrc${circ.length > 3 ? " vier" : ""}">${circ.map((x) => circle(x)).join("")}</div><div class="nnhub">${this._efxNodeHtml("hub", hub, hubW)}</div><div class="nnhl">${esc(hub.name || "Haus")}${mix.tot > 0 ? " · " + esc(this._efxMixTxt(mix)) : ""}</div></div>
      <div class="nnmg">${all.map((x, i) => `<div class="nnx${odd && i === all.length - 1 ? " wide" : ""}" data-p="${x.p}">${card(x, "m", extra.includes(x) ? "QUELLE" : "")}</div>`).join("")}</div></div>`;
    }
    return `${arr ? `<div class="stowarn" style="margin:0 0 8px">${ic("info", 16)}<span>Anordnen: Pfeile verschieben eine Karte, ⇄ wechselt die Seite. Die Kreise oben ziehst du frei an jede Stelle, ⟲ stellt sie zurück in die Reihe.</span></div>` : ""}<div class="efneu${w ? " wd" : ""}${arr ? " arr" : ""}${circ.some((x) => xyOf(x)) ? " hasfr" : ""}" id="efneu" data-cvd="${c.cvd ? 1 : ""}" style="--nz:${z}"><svg class="eflines" aria-hidden="true"></svg>
      <div class="nncol l">${left.map((x, i) => wrap(card(x, "l"), x, left, i, "l")).join("")}</div>
      <div class="nnmid"><div class="nnsrc${circ.length > 3 ? " vier" : ""}">${circ.map((x, i) => (xyOf(x) ? "" : wrap(circle(x), x, circ, i, "t"))).join("")}</div><div class="nnhub">${this._efxNodeHtml("hub", hub, hubW)}</div><div class="nnhl">${esc(hub.name || "Haus")}${mix.tot > 0 ? " · " + esc(this._efxMixTxt(mix)) : ""}</div></div>
      ${circ.map((x, i) => (xyOf(x) ? wrap(circle(x), x, circ, i, "t") : "")).join("")}
      <div class="nncol r">${right.map((x, i) => wrap(card(x, "r"), x, right, i, "r")).join("")}</div>
      ${bot.length || extra.length ? `<div class="nnbot">${[...extra.map((x) => [x, card(x, "b", "QUELLE")]), ...bot.map((x) => [x, card(x, "b")])].map(([x, h], i, a) => wrap(h, x, a.map((q) => q[0]), i, "b")).join("")}</div>` : ""}</div>`;
  }
  /* Wand-Ansicht: die Neue Ansicht so skalieren, dass alles über dem Dock Platz hat (ohne Scrollen) und den Wert für das nächste Neuzeichnen merken */
  _efxNeuWallFit() {
    const b = this.shadowRoot && this.shadowRoot.getElementById("efneu"); if (!b || !b.closest(".wall")) return;
    const vh = window.innerHeight || 800, dock = this.shadowRoot.querySelector(".tmdock"), lim = (dock ? dock.getBoundingClientRect().top : vh - 70) - b.getBoundingClientRect().top - 12, hoch = !!b.closest(".hoch");
    let z = parseFloat(b.style.getPropertyValue("--nz")) || 1;
    for (let i = 0; i < 5; i++) {
      const h = b.getBoundingClientRect().height; if (!h || lim < 120) break;
      if (h > lim && z > .45) z = Math.max(.45, z * Math.pow(lim / h, 1.2) * .99);
      else if (h < lim * .86 && z < 1.6) z = Math.min(1.6, z * Math.min(1.25, Math.pow(lim / h, .8)));
      else break;
      b.style.setProperty("--nz", z.toFixed(3));
    }
    this._efNwZ = { k: hoch ? "wh" : "w", z: +z.toFixed(3) };
  }
  /* Freie Kreise samt Beschriftung ganz im Rahmen halten (die Lage ist die Mitte des Kreises samt Text) */
  _efxNeuFit(b, w) {
    this._efxNeuFit0(b, w);
    if (this._dragging) return;
    const c = this._efFitC || (this._efFitC = {}), p = w.dataset.p, o = this._efxCfg().nodes[p], xy = o && o.xy;
    if (Array.isArray(xy) && xy.length === 2) c[p] = { k: xy.join(","), l: w.style.left, t: w.style.top };
  }
  _efxNeuFit0(b, w) {
    const g = b.getBoundingClientRect(), r = w.getBoundingClientRect(); if (!g.width || !r.width) return;
    const m = 8, mb = this._efArr ? 16 : m; let dx = 0, dy = 0;
    if (r.left < g.left + m) dx = g.left + m - r.left; else if (r.right > g.right - m) dx = g.right - m - r.right;
    if (r.top < g.top + m) dy = g.top + m - r.top; else if (r.bottom > g.bottom - mb) dy = g.bottom - mb - r.bottom;
    const hb = b.querySelector(".nnhub");  /* nie über das Haus: liegt ein Kreis auf dem Haus-Ring, wandert er darüber */
    if (hb) { const h = hb.getBoundingClientRect(), x0 = r.left + dx, x1 = r.right + dx, y1 = r.bottom + dy; if (x1 > h.left - 6 && x0 < h.right + 6 && y1 > h.top - 10 && r.top + dy < h.bottom) dy -= y1 - (h.top - 10); }
    if (r.top + dy < g.top + m) dy = g.top + m - r.top;
    if (!dx && !dy) return;
    w.style.left = ((parseFloat(w.style.left) / 100 * g.width + dx) / g.width * 100).toFixed(2) + "%"; w.style.top = ((parseFloat(w.style.top) / 100 * g.height + dy) / g.height * 100).toFixed(2) + "%";
  }
  /* Anordnen: Kreise mit dem Finger oder der Maus frei verschieben; die Lage wird als Anteil von Breite und Höhe gespeichert */
  _efxNeuDrag(b) {
    b.querySelectorAll(".nnx.nnc.arr").forEach((w) => {
      w.onpointerdown = (ev) => {
        if (ev.button > 0 || ev.target.closest(".nnmb")) return;
        ev.preventDefault(); if (w.parentElement !== b) { w.classList.add("fr"); b.appendChild(w); } const gb = b.getBoundingClientRect(), p = w.dataset.p; let xy = null; this._dragging = true;
        try { w.setPointerCapture(ev.pointerId); } catch (_) { /* egal */ }
        const mv = (e) => { const x = Math.min(.97, Math.max(.03, (e.clientX - gb.left) / gb.width)), y = Math.min(.97, Math.max(.03, (e.clientY - gb.top) / gb.height)); w.classList.add("fr"); w.style.left = (x * 100).toFixed(1) + "%"; w.style.top = (y * 100).toFixed(1) + "%"; this._efxNeuFit(b, w); xy = [+(parseFloat(w.style.left) / 100).toFixed(3), +(parseFloat(w.style.top) / 100).toFixed(3)]; this._efxNeuLines(); };
        const up = () => { w.removeEventListener("pointermove", mv); w.removeEventListener("pointerup", up); w.removeEventListener("pointercancel", up); this._dragging = false;
          if (!xy) return; const c = this._efxClone(); if (c.nodes[p]) { c.nodes[p].xy = xy; this._efxPut(c).then(() => this._render()); } };
        w.addEventListener("pointermove", mv); w.addEventListener("pointerup", up); w.addEventListener("pointercancel", up);
      };
    });
  }
  /* Strahlen vom Haus zu allen Karten und Kreisen; Teilchen über den gemeinsamen Zeichen-Takt */
  _efxNeuLines() {
    const r = this.shadowRoot, b = r && r.getElementById("efneu"), svg = b && b.querySelector("svg.eflines"), h = b && (b.querySelector(".efn.hub .efhr") || b.querySelector(".efn.hub")); if (!b || !svg || !h) return;
    b.querySelectorAll(".nnx.fr").forEach((w) => this._efxNeuFit(b, w));  /* zuerst ganz in den Rahmen, dann die Linien */
    const g = b.getBoundingClientRect(), hb = h.getBoundingClientRect(), hx = hb.left - g.left + hb.width / 2, hy = hb.top - g.top + hb.height / 2, rr = hb.width / 2 - 1;
    const c = this._efxCfg(), cvd = !!c.cvd; let an = this._rkCfg().anim; try { if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) an = "aus"; } catch (_) { /* egal */ }
    b.dataset.an = an; let off = "", act = "", spec = [];
    b.querySelectorAll(".nn,.nns").forEach((el) => {
      const q = (el.querySelector(".nnr") || el).getBoundingClientRect(), s = el.dataset.s, w = +el.dataset.w, col = el.dataset.c, on = el.classList.contains("on"), p = el.dataset.p;
      const nx = q.left - g.left + q.width / 2, ny = q.top - g.top + q.height / 2, ang = Math.atan2(ny - hy, nx - hx), sx = hx + Math.cos(ang) * rr, sy = hy + Math.sin(ang) * rr;
      let ex = nx, ey = ny, d;
      if (s === "m") {  /* Handy/Wand hoch: ein Strang aus dem Haus nach unten, Abzweig zu jeder Karte */
        const wide = el.closest(".nnx").classList.contains("wide"), cr = el.getBoundingClientRect(), left = cr.left - g.left + cr.width / 2 < hx, ey2 = cr.top - g.top + cr.height / 2, bx = hx, by = hb.bottom - g.top - 2;
        if (wide) d = `M${bx.toFixed(1)},${by.toFixed(1)} L${bx.toFixed(1)},${(cr.top - g.top).toFixed(1)}`;
        else { const exx = left ? cr.right - g.left : cr.left - g.left, r0 = 10, dir = left ? -1 : 1; d = `M${bx.toFixed(1)},${by.toFixed(1)} L${bx.toFixed(1)},${(ey2 - r0).toFixed(1)} Q${bx.toFixed(1)},${ey2.toFixed(1)} ${(bx + dir * r0).toFixed(1)},${ey2.toFixed(1)} L${exx.toFixed(1)},${ey2.toFixed(1)}`; }
      } else
      if (s === "l" || s === "r") { ex = s === "l" ? q.right - g.left : q.left - g.left; const dx = Math.abs(ex - sx), wd = b.classList.contains("wd"), k = dx * .5, k1 = wd ? dx * .72 : k, k2 = wd ? Math.min(34, dx * .3) : k;  /* Wand: lange waagerecht unter den Kreisen, Anstieg erst kurz vor der Karte */ d = `M${sx.toFixed(1)},${sy.toFixed(1)} C${(sx + (s === "l" ? -k1 : k1)).toFixed(1)},${sy.toFixed(1)} ${(ex + (s === "l" ? k2 : -k2)).toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`; }
      else { ey = s === "t" ? q.bottom - g.top : q.top - g.top; const k = Math.abs(ey - sy) * .5, up = ey < sy; d = `M${sx.toFixed(1)},${sy.toFixed(1)} C${sx.toFixed(1)},${(sy + (up ? -k : k)).toFixed(1)} ${ex.toFixed(1)},${(ey + (up ? k : -k)).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`; }
      const pid = `efn_${p}`, f = Math.max(0, Math.min(1, (Math.log10(Math.max(10, Math.abs(w))) - 1) / 2.5));
      if (!on) { off += `<path id="${pid}" class="eftr" d="${d}" stroke="${col}"/>`; return; }
      const nd0 = c.nodes[p] || {}, dash = cvd ? (nd0.link === "grid" || /grid/.test(nd0.image || "") ? ' stroke-dasharray="11 7"' : nd0.link === "bat" || /batt/.test(nd0.image || "") ? ' stroke-dasharray="1 7"' : "") : "", sw = (1.6 + 2.6 * f).toFixed(1);
      act += `<path class="efgl" d="${d}" stroke="${col}" stroke-width="${(+sw + 4).toFixed(1)}"/><path id="${pid}" class="efln" d="${d}" stroke="${col}" stroke-width="${sw}"${dash}/>`;
      if (an !== "aus") spec.push({ pid, n: Math.round(3 + 7 * f), dur: +(4.8 - 3.2 * f).toFixed(2), r: 1.5 + 1.2 * f, rev: w <= 0, col });
    });
    const out = off + act; if (svg.innerHTML !== out) svg.innerHTML = out;
    this._efxCanvas(b, svg, spec, an); this._efxNeuDrag(b); this._efxNeuZeitBind();
  }
  /* C3 Blick nach vorn „In 2 Stunden“: Sonne aus Modul 16, Haus aus dem Tagesprofil der letzten Tage, Preis aus Modul 14, Akku daraus gerechnet */
  _efxVorData() {
    const K = this._efxKompakt(), now = new Date(), nowMs = +now, c = K.c;
    let rows = [], tm = [], hasFc = false;
    if (this._mdState().on.sp) { if (!this._spD) this._spWantR = true; this._spLoad(); try { const C = this._spCalc(); rows = C.rows || []; tm = C.tm || []; hasFc = rows.some((r) => r[1] > .01) || tm.some((r) => r[1] > .01); } catch (_) { hasFc = false; } }
    const rm = Object.fromEntries(rows), tmm = Object.fromEntries(tm);
    const solar = (dh) => { if (!hasFc) return null; const t = new Date(nowMs + dh * 36e5), m = t.getDate() === now.getDate() ? rm : tmm; return m[t.getHours()] || 0; };
    /* Haus: Mittel der Stunde aus den letzten drei Tagen (kWh je Stunde = kW) */
    const days = [-1, -2, -3].map((o) => this._efxStatLoad({ range: "day", off: o })).filter((H) => H && !H.err && H.any && (H.bars || []).length);
    const prof = (h) => { if (!days.length) return null; const v = days.map((H) => { const n = H.bars.length; let sum = 0; H.bars.forEach((b, i) => { if (Math.floor(i * 24 / n) === h) sum += b.use || 0; }); return sum; }); return v.reduce((a, b) => a + b, 0) / v.length; };
    const houseNow = Math.abs(K.hubW) / 1000, house = (dh) => { if (dh === 0) return houseNow; const p = prof(new Date(nowMs + dh * 36e5).getHours()); return p == null ? houseNow : p; };
    /* Preis */
    let price = null; try { this._tfLoad(); const S = this._tf(); const ser = S.series || []; price = (dh) => { const t = (nowMs + dh * 36e5) / 1000; let v = null; ser.forEach((x) => { if (x.s <= t) v = x.ct; }); return v != null ? v : S.now && S.now.ct != null ? S.now.ct : null; }; if (!ser.length && !(S.now && S.now.ct != null)) price = null; } catch (_) { price = null; }
    if (!price) { const pr = Number(this._price()) || 0; price = pr > 0 ? () => pr : () => null; }
    const hasBat = !!K.bat && !K.bat.nd, cap = K.cap || 0, lim = cap > 0 ? cap * .5 : 2.5;
    const out = {};
    [0, 1, 2, 3, 4].forEach((dh) => {
      if (dh === 0) { out[0] = { pv: K.pv && !K.pv.nd ? Math.max(0, -K.pv.w) / 1000 : 0, house: houseNow, net: K.net && !K.net.nd ? -K.net.w / 1000 : 0, bat: hasBat ? K.bat.w / 1000 : 0, soc: K.soc, ct: price(0) }; return; }
      const pv = solar(dh), h = house(dh);
      if (pv == null) { out[dh] = { pv: null, house: h, net: null, bat: null, soc: null, ct: price(dh) }; return; }
      let bat = 0;
      if (hasBat) {
        const prev = out[dh - 1], soc0 = prev.soc == null ? null : prev.soc, sur = pv - h;
        if (sur > 0 && (soc0 == null || soc0 < 99)) bat = Math.min(sur, lim); else if (sur < 0 && (soc0 == null || soc0 > 2)) bat = -Math.min(-sur, lim);
      }
      const prev = out[dh - 1], soc = hasBat && cap > 0 && prev.soc != null ? Math.max(0, Math.min(100, prev.soc + bat / cap * 100)) : null;
      out[dh] = { pv, house: h, net: h - pv + bat, bat, soc, ct: price(dh) };
    });
    return { out, hasFc, c };
  }
  _efxVoraus(items) {
    if (!this._efxD || !this._tm2EfNodes().length) return "";
    const sel = [0, 1, 2, 4].includes(this._efVor) ? this._efVor : 2, V = this._efxVorData(), o = V.out[sel], f = (kw) => (Math.round(Math.abs(kw) * 10) / 10).toLocaleString("de-DE", { minimumFractionDigits: 1 }) + " kW";
    const tabs = [[0, "Jetzt"], [1, "+1 h"], [2, "+2 h"], [4, "+4 h"]].map(([k, l]) => `<button class="${sel === k ? "on" : ""}" data-act="efnvor" data-k="${k}" aria-pressed="${sel === k}">${l}</button>`).join("");
    const tile = (cls, g, go, big, sub, col) => `<div class="nnvt ${cls}" style="--c:${col}"><span class="nnvi">${this._gx(g, 42, go)}</span><b>${big}</b><small>${sub}</small></div>`;
    const unk = sel !== 0 && o.pv == null, K = this._efxKompakt();
    const hz = sel === 0 ? "jetzt" : `in ${sel} h`;  /* klare Zeitangabe statt „erwartet“ */
    const sol = tile("sun", "pvRoof", { on: (o.pv || 0) > .05 }, unk ? "–" : f(o.pv), unk ? "keine Prognose (Modul 16)" : "Sonne " + hz, "#fbbf24");
    const netv = sel === 0 ? (K.net && !K.net.nd ? -K.net.w / 1000 : 0) : o.net;
    const net = tile("net", "grid", {}, unk || netv == null ? "–" : f(netv), (unk || netv == null ? "Netz" : netv < -.05 ? "Einspeisung" : netv > .05 ? "Bezug" : "Netz") + (o.ct != null ? ` · ${(Math.round(o.ct * 10) / 10).toLocaleString("de-DE")} ct` : ""), netv != null && netv < -.05 ? "#34d399" : "#818cf8");
    const house = tile("house", "house", { on: true }, f(o.house), "Hausverbrauch " + hz, "#2dd4bf");
    const hasBat = K.bat && !K.bat.nd, sv = o.soc != null ? Math.round(o.soc) : K.soc != null && sel === 0 ? Math.round(K.soc) : null, bsoc = sv != null ? ` · ${sel === 0 ? "" : "dann "}${sv} %` : "";
    const bat = hasBat ? tile("bat", "battery", { lvl: o.soc != null ? o.soc : K.soc == null ? 60 : K.soc }, unk || o.bat == null ? "–" : f(o.bat), (unk ? "Akku" : o.bat > .02 ? "Akku lädt" : o.bat < -.02 ? "Akku entlädt" : "Akku ruht") + bsoc, "#34d399") : "";
    /* Tipp: reicht die Sonne später (nicht) mehr? */
    let tip = "";
    const dev = (items || []).find((x) => !x.src && !x.on && /sp[üu]l|wasch|trockn|geschirr/i.test(x.n.name || "")), dn = dev ? dev.n.name : "Ein Gerät";
    if (V.hasFc) {
      const s0 = V.out[0].pv - V.out[0].house;
      if (s0 >= .3 && V.out[2].pv != null && V.out[2].pv < V.out[2].house) tip = `<b>Tipp: ${esc(dn)} jetzt starten</b><small>in 2 h reicht die Sonne nicht mehr</small>`;
      else if (s0 < .3) { const k = [1, 2, 3, 4].find((d) => V.out[d].pv != null && V.out[d].pv - V.out[d].house >= .5); if (k) tip = `<b>Tipp: ${esc(dn)} in ${k} h starten</b><small>dann reicht die Sonne (${f(V.out[k].pv - V.out[k].house)} Überschuss erwartet)</small>`; }
    }
    return `<div class="nnbx nnv"><div class="nnzh"><h4>Blick nach vorn · ${sel === 0 ? "Jetzt" : `In ${sel} ${sel === 1 ? "Stunde" : "Stunden"}`}</h4><span class="nnvs" role="group" aria-label="Zeitpunkt">${tabs}</span></div>
      <div class="nnvr">${sol}${net}${house}${bat}</div>${tip ? `<div class="nnvtip" role="status">${tip}</div>` : ""}
      <small class="mut nnvf">Eine Schätzung: Sonnenprognose${V.hasFc ? "" : " (noch nicht eingerichtet)"}, dein Verbrauch der letzten Tage und der Strompreis${K.cap > 0 ? ", Akku nach seiner Kapazität" : ""}.</small></div>`;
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
    const src = [["Sonne", T.gen, "#fbbf24"], ["Akku", T.bat, "#4ade80"], ["Netz", T.imp, "#f87171"]].filter(([, v]) => v > 0.05);
    const cs = Object.keys(EF_POS).filter((p) => c.nodes[p] && c.nodes[p].on && c.nodes[p].flow === "consume").map((p) => [c.nodes[p].name, (H.cons[p] || {}).kwh || 0, c.nodes[p].color || EF_POS[p][3]]).filter(([, v]) => v > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const rest = Math.max(0, T.use - cs.reduce((a, [, v]) => a + v, 0)), dst = [["Haus", rest, "#2dd4bf"], ...cs, ["in Akku", T.chg, "#4ade80"], ["Einspeisung", T.exp, "#d97706"]].filter(([, v]) => v > 0.05);
    const row = (a) => { const tot = a.reduce((s, [, v]) => s + v, 0) || 1, kl = a.filter(([, v]) => v / tot < .17); return `<div class="nnbr">${a.map(([l, v, col]) => `<span style="flex:${v};background:${col}" title="${esc(l)} ${f1(v)} kWh">${v / tot >= .17 ? `<em>${esc(l)} ${f1(v)}</em>` : ""}</span>`).join("")}</div>${kl.length ? `<div class="nnlg">${kl.map(([l, v, col]) => `<span><i style="background:${col}"></i>${esc(l)} ${f1(v)}</span>`).join("")}</div>` : ""}`; };  /* kleine Abschnitte: Beschriftung als Legende darunter, damit nichts übereinander liegt */
    return src.length && dst.length ? `<div class="nnbx"><h4>Heute · woher → wohin</h4>${row(src)}${row(dst)}</div>` : "";
  }
  /* Zeitreise: Solar und Verbrauch über den Tag aus dem Energiebuch (stündlich), heute oder gestern */
  _efxZeit() {
    const off = Math.min(0, Math.round(Number(this._efNeuDay) || 0)), H = this._efxStatLoad({ range: "day", off }), T = this._efNeuT;
    const dt = new Date(); dt.setHours(0, 0, 0, 0); dt.setDate(dt.getDate() + off);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const lbl = off === 0 ? "Heute" : off === -1 ? "Gestern" : dt.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
    const playing = !!this._efNeuPlaying;
    const bt = (act, k, l, t, dis) => `<button data-act="${act}" data-k="${k}" title="${t}" aria-label="${t}"${dis ? " disabled" : ""}>${l}</button>`;
    const head = `<div class="nnzh"><h4>Zeitreise</h4><span class="nnzb">${bt("efnstep", -1, "‹", "Einen Tag zurück")}<label class="nnzd" title="Tag wählen">${lbl}<input type="date" value="${iso}" max="${(() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; })()}" aria-label="Tag wählen"></label>${bt("efnstep", 1, "›", "Einen Tag vor", off >= 0)}${off < 0 ? bt("efnday", 0, "Heute", "Zu heute springen") : ""}${bt("efnplay", 0, playing ? "❚❚ Pause" : "▶ Tag abspielen", playing ? "Anhalten" : "Den Tag abspielen")}</span></div>`;
    if (!H || H.err || !H.any || !(H.bars || []).length) return `<div class="nnbx nnz">${head}<small class="mut">${H && H.err ? "Keine Verlaufsdaten" : "Verlauf wird geladen …"}</small></div>`;
    this._efNeuH = H;
    /* Prognose-Linie (nur heute): erwartete Solarleistung je Stunde aus Modul 16, gepunktet über dem echten Verlauf */
    let fc = null;
    if (off === 0 && this._mdState().on.sp) { if (!this._spD) this._spWantR = true; this._spLoad(); try { const R = this._spCalc().rows; if (R && R.some((r) => r[1] > .01)) fc = Object.fromEntries(R); } catch (_) { fc = null; } }
    this._efNeuFc = fc;
    const evh = this._efxEvHours(H); this._efNeuEvH = evh;
    const Wd = 1000, Ht = 110, n = H.bars.length, X = (i) => ((i + .5) / n) * Wd, kb = 24 / n, mx = Math.max(0.1, ...H.bars.map((b) => Math.max(b.gen || 0, b.use || 0)), ...(fc ? Object.values(fc).map((v) => v * kb) : [0])), Y = (v) => Ht - 6 - (v / mx) * (Ht - 14);
    const pts = (k) => H.bars.map((b, i) => `${X(i).toFixed(1)},${Y(b[k] || 0).toFixed(1)}`).join(" ");
    const now = new Date(), nx = T != null ? (T / 24) * Wd : off === 0 ? ((now.getHours() + now.getMinutes() / 60) / 24) * Wd : -1;
    const ax = [0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => `<text x="${(h / 24 * Wd).toFixed(0)}" y="${Ht + 14}" text-anchor="${h === 0 ? "start" : h === 24 ? "end" : "middle"}">${String(h).padStart(2, "0")}</text>`).join("");
    return `<div class="nnbx nnz">${head}<svg viewBox="0 0 ${Wd} ${Ht + 20}" role="img" aria-label="Solar und Verbrauch über den Tag"><defs><linearGradient id="nzga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbbf24" stop-opacity=".6"/><stop offset="1" stop-color="#fbbf24" stop-opacity=".06"/></linearGradient></defs>${glasBahn(0, 0, Wd, Ht - 4, 14)}<polygon points="${X(0).toFixed(1)},${Ht - 6} ${pts("gen")} ${X(n - 1).toFixed(1)},${Ht - 6}" fill="url(#nzga)"/><polyline points="${pts("gen")}" fill="none" stroke="#fbbf24" stroke-width="2.2"/><polyline points="${pts("use")}" fill="none" stroke="#2dd4bf" stroke-width="2.2"/>${evh.map((x) => { const xx = x.h0 / 24 * Wd; return `<polygon class="nze" points="${(xx - 7).toFixed(1)},${Ht - 1} ${(xx + 7).toFixed(1)},${Ht - 1} ${xx.toFixed(1)},${Ht - 13}" fill="#f87171" opacity=".95"><title>${esc(this._efxEvTxt(x.ev))}</title></polygon>`; }).join("")}${fc ? `<polyline points="${Array.from({ length: 24 }, (_, h) => `${((h + .5) / 24 * Wd).toFixed(1)},${Y((fc[h] || 0) * kb).toFixed(1)}`).join(" ")}" fill="none" stroke="#fcd34d" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".95"/>` : ""}<line class="nzl" x1="${nx.toFixed(1)}" x2="${nx.toFixed(1)}" y1="2" y2="${Ht - 6}" stroke="var(--sw-text,#fff)" stroke-width="1.5" opacity=".8"${nx < 0 ? ' style="display:none"' : ""}/><circle class="nzc" cx="${nx.toFixed(1)}" cy="4" r="4" fill="var(--sw-text,#fff)"${nx < 0 ? ' style="display:none"' : ""}/>${ax}</svg><div class="nnzl"><span style="color:#fbbf24">● Solar</span><span style="color:#2dd4bf">● Verbrauch</span>${evh.length ? `<span style="color:#f87171" title="Netzbezug ab 1 kW, mit Begründung">▲ Netzbezug-Spitze</span>` : ""}${fc ? `<span style="color:#fcd34d" title="Prognose aus Modul 16">┅ erwartet</span>` : ""}<small class="mut nzr">${T != null ? this._efxNeuReadout(H, T) : "Tippe in den Verlauf, um eine Uhrzeit zu wählen"}</small></div></div>`;
  }
  /* C4: Satz zu einer Netzbezug-Spitze („2,8 kW aus dem Netz: Backofen + Auto“) und die Spitzen eines Tages als Stunden-Bereiche */
  _efxEvTxt(ev) {
    const c = this._efxCfg(), nm = (ev.who || []).map((p) => (c.nodes[p] || {}).name || p); if (ev.bat) nm.push("Akku lädt");
    return `${(Math.round(ev.peak / 10) / 100).toLocaleString("de-DE")} kW aus dem Netz: ${nm.length ? nm.join(" + ") : "Grundlast"}`;
  }
  _efxEvHours(H) { const hr = (t) => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; }; return ((H && H.events) || []).map((ev) => ({ h0: hr(ev.s), h1: Math.max(hr(ev.s) + .1, hr(ev.e) > hr(ev.s) ? hr(ev.e) : 24), ev })); }
  _efxNeuReadout(H, T) {
    const i = Math.min(H.bars.length - 1, Math.max(0, Math.floor((T / 24) * H.bars.length))), b = H.bars[i] || {}, kw = (v) => (Math.round((v || 0) * (H.bars.length / 24) * 100) / 100).toLocaleString("de-DE") + " kW";
    const h = Math.floor(T), m = Math.floor((T - h) * 60);
    const fc = this._efNeuFc, ex = fc ? ` · erwartet ${(Math.round((fc[Math.floor(T)] || 0) * 100) / 100).toLocaleString("de-DE")} kW` : "";
    const eh = this._efxEvHours(H).find((x) => T >= x.h0 && T < x.h1), et = eh ? ` · ▲ ${this._efxEvTxt(eh.ev)}` : "";
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} · Solar ${kw(b.gen)}${ex} · Verbrauch ${kw(b.use)}${et}`;
  }
  /* Marke und Anzeige direkt im Bild verschieben (ohne neu zu zeichnen) */
  _efxNeuMark() {
    const z = this.shadowRoot && this.shadowRoot.querySelector(".nnz"), H = this._efNeuH, T = this._efNeuT;
    if (!z || !H || T == null) { this._efNeuPlaying = false; return false; }
    const x = ((T / 24) * 1000).toFixed(1), l = z.querySelector(".nzl"), c = z.querySelector(".nzc"), r = z.querySelector(".nzr");
    if (l) { l.setAttribute("x1", x); l.setAttribute("x2", x); l.style.display = ""; } if (c) { c.setAttribute("cx", x); c.style.display = ""; } if (r) r.textContent = this._efxNeuReadout(H, T);
    return true;
  }
  _efxNeuPlay(on) {
    cancelAnimationFrame(this._efNeuRaf); this._efNeuPlaying = !!on;
    if (!on) { this._render(); return; }
    if (this._efNeuT == null || this._efNeuT >= 23.9) this._efNeuT = 0;
    let last = performance.now();
    const step = (t) => {
      if (!this._efNeuPlaying) return;
      this._efNeuT = Math.min(24, this._efNeuT + ((t - last) / 1000) * 3); last = t;  /* 3 Stunden je Sekunde: ein Tag in 8 Sekunden */
      if (!this._efxNeuMark()) return;
      if (this._efNeuT >= 24) { this._efNeuPlaying = false; this._render(); return; }
      this._efNeuRaf = requestAnimationFrame(step);
    };
    this._efNeuRaf = requestAnimationFrame(step);
  }
  /* Tag wählen (Datumsfeld) und Uhrzeit antippen oder ziehen */
  _efxNeuZeitBind() {
    const z = this.shadowRoot && this.shadowRoot.querySelector(".nnz"); if (!z) return;
    const d = z.querySelector('input[type="date"]');
    if (d) d.onchange = () => { if (!d.value) return; const [y, m, dd] = d.value.split("-").map(Number), t = new Date(); t.setHours(0, 0, 0, 0);
      this._efxNeuDay(Math.min(0, Math.round((new Date(y, m - 1, dd) - t) / 864e5))); };
    const s = z.querySelector("svg");
    if (s) s.onpointerdown = (ev) => {
      const r = s.getBoundingClientRect(); let on = true; this._efNeuPlaying = false; cancelAnimationFrame(this._efNeuRaf);
      const set = (e) => { let t = Math.min(23.99, Math.max(0, ((e.clientX - r.left) / r.width) * 24)); const sn = (this._efNeuEvH || []).find((x) => Math.abs(t - x.h0) < .4); if (sn) t = Math.min(23.99, sn.h0 + .02); this._efNeuT = t; this._efxNeuMark(); };
      try { s.setPointerCapture(ev.pointerId); } catch (_) { /* egal */ }
      set(ev); s.onpointermove = (e) => { if (on) set(e); }; s.onpointerup = s.onpointercancel = () => { on = false; this._render(); };
    };
  }
  _efxNeuDay(off) { cancelAnimationFrame(this._efNeuRaf); this._efNeuPlaying = false; this._efNeuT = null; this._efNeuDay = Math.min(0, off); this._render(); }
