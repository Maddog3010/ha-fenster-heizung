  /* ================= Tablet-Modus · runde Bilder und Vollbild-Szenen (neue Optik) =================
     Zeichnungen aus TM2IMG (02c-tablet-bilder.js): runde Scheiben mit Ring, Vollbild-Hintergründe für Kacheln,
     Szenen für die Summen und das Haus. Nur im Tablet-Modus, das Handy bleibt unverändert. */
  _tm2Uid(s) { this._tm2Un = ((this._tm2Un || 0) + 1) % 1e6; return s.replace(/§/g, "q" + this._tm2Un); }
  /* Art einer Kachel aus Bild, Name und Art; null = keine Zeichnung, die Kachel bleibt wie sie ist */
  _tm2Art(n) {
    const t = (String(n.image || "") + " " + String(n.image_alt || "") + " " + String(n.name || "")).toLowerCase();
    if (/waschmasch|washer/.test(t)) return "wm";
    if (/warmwasser|boiler|heizstab/.test(t)) return "ww";
    if (/w[aä]rmepumpe|waermepumpe|heatpump/.test(t)) return "wp";
    if (/wallbox|ladestation|ladepunkt/.test(t)) return "wb";
    if (/k[üu]hlschrank|fridge|k[üu]hltruhe|gefrier/.test(t)) return "kue";
    if (/auto|\bev\b|fahrzeug|\bcar\b/.test(t)) return "auto";
    if (/akku|batter|speicher|🔋/.test(t)) return "akku";
    if (/netz|grid|strommast|bezug|einspeis/.test(t)) return "netz";
    if (/pvroof|balcony|sonne|solar|\bpv\b|balkon|photovolt|☀/.test(t)) return "solar";
    if (/heiz|radiator|heizk/.test(t)) return "heiz";
    if (/steckdose|plug|socket/.test(t)) return "sd";
    return null;
  }
  /* Stufe für Auto, Akku und Waschmaschine: drei Füllstände (20, 50 und 80 Prozent) */
  _tm2Lvl(art, pct) { return /^(auto|akku|wm)$/.test(art) ? art + (pct == null ? 5 : pct < 35 ? 2 : pct < 65 ? 5 : 8) : art; }
  /* Runde Scheibe; pct zeichnet den Ring als Stand (Auto, Akku, Waschmaschine, Boiler, Heizung) */
  _tm2Disc(art, color, pct, size = 64) {
    const s = TM2IMG.disc[this._tm2Lvl(art, pct)]; if (!s) return "";
    const C = 2 * Math.PI * 27.6, arc = pct != null && /^(auto|akku|wm|ww|heiz)$/.test(art) ? `<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${(Math.max(0, Math.min(100, pct)) / 100 * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"/></g>` : "";
    return `<svg class="tm2dsc" viewBox="195 0 62 62" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(s.replace(/@C@/g, color))}${arc}</svg>`;
  }
  /* Szene über die ganze Kachel (262 × 62, rechts verankert), Auto/Akku/Waschmaschine mit passendem Füllstand */
  _tm2Bleed(art, color, pct) {
    const s = TM2IMG.bleed[this._tm2Lvl(art, pct)]; if (!s) return "";
    return `<svg class="tm2bg" viewBox="0 0 262 62" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(s.replace(/@C@/g, color))}</svg>`;
  }
  /* Szene für die vier Summen unten: sol, net, aut, vor */
  _tm2SumImg(kind) {
    const s = TM2IMG.sum[kind]; if (!s) return "";
    return `<svg class="tm2sbg" viewBox="0 0 260 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${this._tm2Uid(s)}</svg>`;
  }
  /* Modul 4: Art des Geräts aus seinem Typ, Scheibe (pct = Fortschritt als Ring, sonst voller Ring) und hohe Kachel-Szene */
  _tm2GsKey(d) { const t = this._gsTyp(d); return { wasch: "wm", trockner: "tr", spuel: "sp", kuehl: "kue", ofen: "of" }[t] || (TM2GS.disc[t] ? t : "sonst"); }
  _tm2GsCol(d) { return TM2GS.col[this._tm2GsKey(d)]; }
  /* Typen ohne eigene Szene: ihr Symbol auf der neutralen Scheibe */
  _tm2GsSym(d) { const t = this._gsTyp(d), k = t !== "sonst" && this._tm2GsKey(d) === "sonst" && this._gxAlt(t); return k ? (x, y, g) => this._gx(k, g).replace("<svg ", `<svg x="${x}" y="${y}" `) : null; }
  _tm2GsDisc(d, size = 48, pct = null) {
    const k = this._tm2GsKey(d), y = this._tm2GsSym(d), s = y ? `<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="3.4"/><circle r="24.5" fill="#334155"/></g>${y(208, 13, 36)}` : TM2GS.disc[k], c = TM2GS.col[k], C = 2 * Math.PI * 27.6;
    const ring = pct == null ? `<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${c}" stroke-width="3.4" opacity=".85"/></g>` : `<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${(Math.max(.02, Math.min(1, pct)) * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"/></g>`;
    return `<svg class="tm2dsc" viewBox="195 0 62 62" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(s.replace(/@C@/g, c))}${ring}</svg>`;
  }
  _tm2GsTall(d) {
    const k = this._tm2GsKey(d), y = this._tm2GsSym(d);
    if (y) return `<svg class="tm2bg tm2gbg" viewBox="0 0 262 215" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(`<defs><linearGradient id="bgS§" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1e293b"/><stop offset="1" stop-color="#475569"/></linearGradient><linearGradient id="slS§"><stop stop-color="#080a0e" stop-opacity=".9"/><stop offset=".5" stop-color="#080a0e" stop-opacity=".55"/><stop offset=".8" stop-color="#080a0e" stop-opacity="0"/></linearGradient></defs><rect width="262" height="215" fill="url(#bgS§)"/><circle cx="195" cy="90" r="70" fill="#94a3b8" opacity=".2"/><rect width="262" height="215" fill="url(#slS§)"/>`)}${y(145, 58, 100)}</svg>`;
    return `<svg class="tm2bg tm2gbg" viewBox="0 0 262 215" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(TM2GS.tall[k].replace(/@C@/g, TM2GS.col[k]))}</svg>`;
  }
  /* Modul 16: Himmel-Szene für die Zahlen, Scheiben (treff, korr, gest) und Dach der Anlage */
  _tm2SpSky(k) { return `<svg class="tm2bg tm2sky" viewBox="0 0 300 100" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(TM2SP.sky[k])}</svg>`; }
  _tm2SpDisc(k, c, size = 56) {
    const C = 2 * Math.PI * 27.6;
    return `<svg class="tm2dsc" viewBox="195 0 62 62" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(TM2SP.disc[k].replace(/@C@/g, c))}<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${c}" stroke-width="3.4" opacity=".85"/></g></svg>`;
  }
  _tm2SpRoof(name) {
    const t = String(name || "").toLowerCase(), k = /flach|garage|carport|balkon/.test(t) ? "flat" : /west/.test(t) ? "west" : /ost|east/.test(t) ? "ost" : "sued";
    return `<svg class="tm2roof" viewBox="0 0 300 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${this._tm2Uid(TM2SP.roof[k])}</svg>`;
  }
  /* Modul 17: Art der Tonne aus Bild und Name; Scheibe, hohe Kachel-Szene und Straßen-Szene */
  _tm2MuKey(img, name) {
    if (img === "tonne") { const t = String(name || "").toLowerCase(); return /bio|gr[üu]n.?tonne|k[üu]che/.test(t) ? "tonneb" : /papier|pappe|karton/.test(t) ? "tonnep" : "tonne"; }
    return TM2MU.obj[img] ? img : "tonne";
  }
  _tm2MuDisc(img, name, c, size = 48) {
    const k = this._tm2MuKey(img, name), col = c || "#78716c";
    return `<svg class="tm2dsc" viewBox="195 0 62 62" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(TM2MU.disc[k].replace(/@C@/g, col))}<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${col}" stroke-width="3.4" opacity=".9"/></g></svg>`;
  }
  _tm2MuTall(img, name, c) { const k = this._tm2MuKey(img, name); return `<svg class="tm2bg tm2gbg" viewBox="0 0 262 215" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(TM2MU.tall[k].replace(/@C@/g, c || "#78716c"))}</svg>`; }
  _tm2MuStreet(items) {
    const objs = items.slice(0, 3).map((x, i) => `<g transform="translate(${720 + i * 100},96) scale(2.1)">${TM2MU.obj[this._tm2MuKey(x.img, x.name)].replace(/@C@/g, x.color || "#78716c")}</g>`).join("");
    return `<svg class="tm2bg tm2street" viewBox="0 0 1100 176" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(TM2MU.street)}${objs}${this._tm2Uid(TM2MU.streetR)}</svg>`;
  }
  _tm2Tod() { const h = new Date().getHours(); return h >= 7 && h < 18 ? "day" : h >= 18 && h < 22 || h === 6 ? "eve" : "night"; }
  _tm2House(size = 64) { return `<svg class="tm2dsc" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(TM2IMG.house[this._tm2Tod()])}</svg>`; }
  /* Marken mit Live-Werten im Kopfband (Modul 1 und 3, nur querformat und neue Optik) */
  _tm2HdChips(v) {
    const mk = (a, b) => `<i><u>${a}</u>${b}</i>`; let out = [];
    if (v === "fh") {
      const rs = this._collect(), st = rs.map((r) => this._rkState(r)), cur = st.map((x) => x.cur).filter((x) => x != null), heat = st.filter((x) => x.heating).length, open = st.reduce((a, x) => a + x.anyOpen, 0);
      if (cur.length) out.push(mk("Ø innen", `${num(cur.reduce((a, b) => a + b, 0) / cur.length, 1)} °C`));
      if (rs.length) out.push(mk("Heizt", `${heat} von ${rs.length}`));
      if (open) out.push(mk("Offen", String(open)));
    } else if (v === "gs" && this._gsState().devices.length && this._gsD && !this._gsD.err) {
      const devs = this._tm2GsDevs(), T = this._gsAgg(devs.map((d) => d.id), this._gsDayP()).t, run = devs.filter((d) => d.running).length;
      out.push(mk("Heute gespart", `${num(T.sv, 2)} €`));
      if (T.own != null) out.push(mk("Eigener Strom", `${num(T.own, 0)} %`));
      out.push(mk("Läuft", `${run} von ${devs.length}`));
    } else if (v === "sp" && this._tm2SpReady()) {
      const C = this._spCalc(), f1 = (x) => this._spF(x);
      out.push(mk(C.night ? "Morgen" : "Heute erwartet", `${f1(C.night ? C.tmr : C.base)} kWh`));
      if (!C.night) out.push(mk("Morgen", `${f1(C.tmr)} kWh`));
      if (C.acc != null) out.push(mk("Treffsicherheit", `${C.acc} %`));
    } else if (v === "mu" && this._tm2MuReady()) {
      const S = this._mu(), R = S.bins || [], A = R.filter((x) => x.days === 0 && x.next), B = R.filter((x) => x.days === 1 && x.next);
      if (A.length) out.push(mk("Heute", this._muNames(A)));
      if (B.length) out.push(mk("Morgen", this._muNames(B)));
      if (S.cfg && S.cfg.bags && S.cfg.bags.on && S.bags != null) out.push(mk("Säcke", `${S.bags} übrig`));
    } else if (v === "ev" && this._evData().any) {
      const d = this._evData(), N = this._evNow(d), w = (N.sn && N.sn.want) || {};
      if (N.soc != null) out.push(mk("Ladestand", `${d.est ? "≈ " : ""}${num(N.soc, 0)} %`));
      if (this._wbOn()) { out.push(mk("Modus", N.c.enabled ? N.modeN : "Aus")); if (w.surplus_w != null) out.push(mk("Überschuss", `${num(Math.max(0, w.surplus_w) / 1000, 1)} kW`)); }
    } else if (v === "bt" && this._btD) {
      const F = this._tm2BtLage(this._btD);
      if (F.soc != null) out.push(mk("Akku", `${num(F.soc, 0)} %`));
      if (F.akku) out.push(mk(F.lad ? "Lädt" : "Entlädt", wfmt(F.akku)));
      if (F.netz != null) out.push(mk(F.netz < 0 ? "Einspeisung" : "Netz", wfmt(Math.abs(F.netz))));
    } else if (v === "wx" && this._tm2WxReady()) {
      const X = this._tm2WxSit(), d = X.d, nx = X.soon[0];
      if (d.o.t != null) out.push(mk("Jetzt", `${num(d.o.t, 1)} °C`));
      if (isFinite(d.mx) && d.mx > 0) out.push(mk("Wind", `${num(d.mx, 0)} km/h`));
      out.push(mk("Warnung", X.lv ? `Stufe ${X.lv}` : nx ? `${X.NM[nx]} ab ${this._tm2When((X.W[nx] || {}).ahead)}` : "keine"));
    } else if (v === "abrechnung" && this._tm2AbReady()) {
      const D = this._tm2AbS().d, C = D.cards || {}, K = this.constructor.TM2_AB_SP, ks = Object.keys(C).filter((k) => C[k]);
      const bad = ks.filter((k) => C[k].fc && C[k].fc.ergebnis != null && C[k].fc.ergebnis < 0).map((k) => (K[k] || [k])[0]);
      out.push(mk("Verträge", String(ks.length)));
      if ((D.meters || []).length) out.push(mk("Zähler", String(D.meters.length)));
      out.push(mk("Hochrechnung", bad.length ? `${bad.join(", ")} im Minus` : "im Plan"));
    } else if (v === "en" && this._enConfigured()) {
      const n = this._enNow();
      if (n) { out.push(mk("Solar", wfmt(n.pv)), mk("Haus", wfmt(n.house))); if (n.imp > 20 || n.exp > 20) out.push(mk(n.exp > 20 ? "Einspeisung" : "Netz", wfmt(n.exp > 20 ? n.exp : n.imp))); if (n.hasBat && n.soc != null) out.push(mk("Akku", `${Math.round(n.soc)} %`)); }
    }
    return out.length ? `<span class="tm2hc">${out.join("")}</span>` : "";
  }
  /* Hausfluss-Brett im Tablet auf die freie Höhe skalieren */
  _tm2EfNeuFit() {
    const b = this.shadowRoot && this.shadowRoot.getElementById("efneu"), box = b && b.closest(".tm2efb"); if (!b || !box) return;
    const H = box.clientHeight; if (!H) return;
    let z = parseFloat(b.style.getPropertyValue("--nz")) || .8;
    for (let i = 0; i < 5; i++) {
      const h = b.getBoundingClientRect().height; if (!h) break;
      if (h > H && z > .4) z = Math.max(.4, z * Math.pow(H / h, 1.2) * .99);
      else if (h < H * .88 && z < 1.5) z = Math.min(1.5, z * Math.min(1.25, Math.pow(H / h, .8)));
      else break;
      b.style.setProperty("--nz", z.toFixed(3));
    }
    this._efNwZ = { k: "w", z: +z.toFixed(3) };   /* fürs nächste Neuzeichnen merken: sonst startet das Brett jedes Mal klein (.8) und springt erst danach auf die richtige Größe */
    this._efxNeuLines();
  }
