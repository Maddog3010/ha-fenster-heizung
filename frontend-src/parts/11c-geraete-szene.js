  _gsDayP() { const s = new Date(); s.setHours(0, 0, 0, 0); return { rg: "day", s, e: new Date(+s + 864e5), n: 1, u: "d", off: 0, cur: true }; }
  _gsMonthP() { const n = new Date(), s = new Date(n.getFullYear(), n.getMonth(), 1), e = new Date(n.getFullYear(), n.getMonth() + 1, 1); return { rg: "month", s, e, n: Math.round((e - s) / 864e5), u: "d", off: 0, cur: true }; }
  /* ---- H2 Tablet: Geräte-Wand quer, Liste hoch ---- */
  _gsWall(devs, P) {
    const port = window.innerHeight > window.innerWidth, T = this._gsAgg(devs.map((d) => d.id), this._gsDayP()).t;
    const rk = (d) => (d.running ? 0 : this._gsMode(d) === "done" ? 1 : 2), sorted = devs.map((d, i) => ({ d, i })).sort((a, b) => rk(a.d) - rk(b.d) || a.i - b.i).map((x) => x.d);
    const st = (d) => { const R = this._gsRestInfo(d); return d.running ? `<small class="run">läuft · ${R && !R.learn ? `noch ${Math.max(1, Math.round(R.rest / 60))} Min.` : wfmt(d.w[0] + d.w[1] + d.w[2])}</small>` : this._gsMode(d) === "done" ? `<small class="done">fertig ${this._gsHm(d.last.ts)}</small>` : this._gsFix(d) ? `<small class="ok">${this._gsFixTxt(d)}</small>` : `<small>${d.cover >= 70 ? `${num(d.cover, 0)} % Solar` : "aus"}</small>`; };
    const fresh = (d) => this._gsMode(d) === "done" && Date.now() - new Date(d.last.ts).getTime() < 15 * 60000;
    const head = `<div class="gswh2"><span>Heute gespart <b>${num(T.sv, 2)} €</b></span><small>${T.own != null ? `${num(T.own, 0)} % eigener Strom` : ""}</small></div>`;
    if (port) return `${head}<div class="gslist big">${sorted.map((d) => { const a = this._gsAgg([d.id], this._gsDayP()).t; return `<button class="gsrow2" data-act="gsdet" data-k="${esc(d.id)}"><span class="gsrimg">${this._gxRing(this._gsHd(d), d.running ? { pv: d.w[0], bat: d.w[1], net: d.w[2] } : { pv: a.v[0], bat: a.v[1], net: a.v[2] }, 52, { on: d.running })}</span><span class="gsrt"><b>${esc(d.name)}</b>${st(d)}</span><b class="gsrc">${d.running ? wfmt(d.w[0] + d.w[1] + d.w[2]) : num(a.c, 2) + " €"}</b></button>`; }).join("")}</div>`;
    const pg = Math.max(0, Math.min(this._gsWallP || 0, Math.ceil(sorted.length / 6) - 1)), six = sorted.slice(pg * 6, pg * 6 + 6);
    const tile = (d) => {
      const a = this._gsAgg([d.id], this._gsDayP()).t, base = d.running ? d.w : a.v, tot = base[0] + base[1] + base[2], R = this._gsRestInfo(d);
      return `<button class="card gswt2 ${d.running ? "run" : ""} ${fresh(d) ? "fresh" : ""}" data-act="gsdet" data-k="${esc(d.id)}"><span class="gswth">${this._gxRing(this._gsHd(d), tot > 0 ? { pv: base[0], bat: base[1], net: base[2] } : {}, 64, { on: d.running })}<span class="gsrt"><b>${esc(d.name)}</b>${st(d)}</span></span>
        <span class="gswtv"><b>${d.running ? wfmt(tot) : num(a.c, 2) + " €"}</b><span class="gsrbar">${tot > 0 ? base.map((x, i) => (x > 0 ? `<i style="flex:${x};background:${GS_COL[i]}"></i>` : "")).join("") : ""}</span></span>
        ${d.running && R && !R.learn ? `<span class="g2prog"><i style="width:${Math.round(R.p * 100)}%"></i></span>` : `<span class="g2prog empty"></span>`}</button>`;
    };
    const pages = Math.ceil(sorted.length / 6);
    return `${head}<div class="gswall">${six.map(tile).join("")}</div>${pages > 1 ? `<div class="gswpg"><button class="ibtn" data-act="gswp" data-k="-1" ${pg === 0 ? "disabled" : ""} aria-label="Vorige Geräte">${ic("back", 18)}</button><span>${pg + 1} / ${pages}</span><button class="ibtn nx" data-act="gswp" data-k="1" ${pg >= pages - 1 ? "disabled" : ""} aria-label="Nächste Geräte">${ic("back", 18)}</button></div>` : ""}`;
  }
  /* ---- W7 Jahresrückblick ---- */
  _gsYearRows(devs) { return devs.filter((d) => d.yr && d.yr[0] > 0 && this._gsTyp(d) !== "kuehl").map((d) => ({ d, n: d.yr[0], sun: d.yr[1], kwh: d.yr[2], sv: d.yr[3] })).sort((a, b) => b.n - a.n); }
  _gsVerb(d) { return { wasch: "gewaschen", spuel: "gespült", trockner: "getrocknet" }[this._gsTyp(d)] || "gelaufen"; }
  _gsYearCard(devs) {
    const R = this._gsYearRows(devs), y = new Date().getFullYear(); if (!R.length) return "";
    const sv = R.reduce((a, r) => a + r.sv, 0), n = R.reduce((a, r) => a + r.n, 0), sun = R.reduce((a, r) => a + r.sun, 0);
    return `<div class="card gsyr"><h2>${ic("today", 18)}Dein Jahr ${y}<button class="lgopen" data-act="gsyshare" style="margin-left:auto">Als Bild teilen</button></h2>
      <div class="gsyrs">${R.slice(0, 4).map((r) => `<div>${this._gx(this._gsHd(r.d), 34, { on: true, lvl: 80 })}<span><b>Mit Sonne ${this._gsVerb(r.d)}: ${num(r.sun)} von ${num(r.n)}</b><small>${esc(r.d.name)} · ${num(r.sv, 2)} € gespart</small></span></div>`).join("")}</div>
      <div class="lgnote2">${num(sun)} von ${num(n)} Läufen mit Sonne (über 70 % eigener Strom) · ${num(sv, 2)} € gespart. Gezählt wird seit Modul 4 v1.3.</div></div>`;
  }
  _gsYearSvg(devs) {
    const R = this._gsYearRows(devs).slice(0, 4), y = new Date().getFullYear(), W = 1080, H = 1350, f = "Roboto,system-ui,sans-serif";
    const sv = R.reduce((a, r) => a + r.sv, 0), n = R.reduce((a, r) => a + r.n, 0), sun = R.reduce((a, r) => a + r.sun, 0);
    const row = (r, i) => { const yy = 560 + i * 170, im = this._gx(this._gsHd(r.d), 120, { on: true, lvl: 85 }).replace(/^<svg[^>]*>/, `<svg x="90" y="${yy}" width="120" height="120" viewBox="0 0 64 64">`);
      return `<rect x="70" y="${yy - 15}" width="940" height="150" rx="28" fill="#fff" fill-opacity=".06"/>${im}<text x="240" y="${yy + 52}" font-family="${f}" font-size="42" font-weight="800" fill="#fbbf24">Mit Sonne ${this._gsVerb(r.d)}: ${r.sun} von ${r.n}</text><text x="240" y="${yy + 100}" font-family="${f}" font-size="30" fill="#9aa7b4">${esc(r.d.name)} · ${num(r.sv, 2)} € gespart</text>`; };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:380px;display:block;margin:0 auto;border-radius:12px"><rect width="${W}" height="${H}" fill="#0f1419"/>
      <text x="70" y="120" font-family="${f}" font-size="30" letter-spacing="7" font-weight="700" fill="#5eead4">STROM &amp; WÄRME · GERÄTESTROM</text>
      <text x="66" y="250" font-family="${f}" font-size="120" font-weight="900" fill="#e6edf3">${y}</text>
      <text x="70" y="350" font-family="${f}" font-size="46" font-weight="800" fill="#e6edf3">${sun} von ${n} Läufen mit Sonne</text>
      <text x="70" y="420" font-family="${f}" font-size="40" fill="#34d399">${num(sv, 2)} € gespart</text>${R.map(row).join("")}
      <text x="${W / 2}" y="${H - 60}" text-anchor="middle" font-family="${f}" font-size="26" fill="#9aa7b4">aus den eigenen Daten · github.com/Maddog3010</text></svg>`;
  }
  _gsYearShare() {
    const devs = ((this._gsD || {}).devices) || [], svg = this._gsYearSvg(devs).replace('width="100%" style="max-width:380px;display:block;margin:0 auto;border-radius:12px"', 'width="1080" height="1350"'), img = new Image();
    img.onload = () => { try { const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; c.getContext("2d").drawImage(img, 0, 0, 1080, 1350); c.toBlob((bl) => { if (!bl) return; const name = `Geraetestrom_${new Date().getFullYear()}.png`, f = new File([bl], name, { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: "Mein Jahr mit der Sonne" }).catch(() => {}); else if (this._s3Save) this._s3Save(bl, name); }, "image/png"); } catch (_) { this._toast("Bild nicht möglich"); } };
    img.onerror = () => this._toast("Bild nicht möglich"); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  /* W2 Standby-Zeile für die Geräte-Seite */
  _gsStandby(d) {
    if (d.sbw == null || d.sbw < 0.5 || this._gsTyp(d) === "kuehl") return "";
    const eur = d.sbw * 8.76 * ((this._price ? this._price() : 30) / 100);
    return `<div class="gssby">${ic("plug", 14)}<span>Standby <b>${num(d.sbw, d.sbw < 10 ? 1 : 0)} W</b> · ${num(eur, 2)} € im Jahr</span>${eur >= 5 ? `<em>Steckdosenleiste mit Schalter spart das</em>` : ""}</div>`;
  }
  _gsSzAct(a, b) {
    const k = b.dataset.k, G = this._gsState();
    if (a === "gsringt") { this._gsRingP = this._gsRingP === "period" ? "today" : "period"; this._render(); return true; }
    if (a === "gswp") { this._gsWallP = Math.max(0, (this._gsWallP || 0) + Number(k)); this._render(); return true; }
    if (a === "gsyshare") { this._gsYearShare(); return true; }
    if (a === "gsscene") { G.scene = G.scene === false; this._mdSave(); this._renderModal(); this._render(); return true; }
    if (a === "gsanim") { G.anim = k; this._mdSave(); this._renderModal(); this._render(); return true; }
    if (a === "gsgoal") { G.goal = Math.max(0, Math.min(500, (+G.goal || 0) + Number(k))); this._mdSave(); this._renderModal(); this._render(); return true; }
    return false;
  }
