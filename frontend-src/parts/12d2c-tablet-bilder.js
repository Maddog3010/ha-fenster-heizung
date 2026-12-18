  /* ================= Tablet-Modus · runde Bilder und Vollbild-Szenen (neue Optik) =================
     Zeichnungen aus TM2IMG (02c-tablet-bilder.js): runde Scheiben mit Ring, Vollbild-Hintergründe für Kacheln,
     Szenen für die Summen und das Haus. Nur im Tablet-Modus mit neuer Optik (_tm2On), Handy und „wie bisher“ bleiben. */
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
  _tm2GsKey(d) { return { wasch: "wm", trockner: "tr", spuel: "sp", kuehl: "kue", ofen: "of", kmasch: "of", kochst: "of", mikro: "of", kocher: "of", airfryer: "of", kaffee: "of", gefrier: "kue", pool: "pool", pc: "pc", tv: "tv", werk: "werk" }[this._gsTyp(d)] || "sonst"; }
  _tm2GsCol(d) { return TM2GS.col[this._tm2GsKey(d)]; }
  _tm2GsDisc(d, size = 48, pct = null) {
    const k = this._tm2GsKey(d), s = TM2GS.disc[k], c = TM2GS.col[k], C = 2 * Math.PI * 27.6;
    const ring = pct == null ? `<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${c}" stroke-width="3.4" opacity=".85"/></g>` : `<g transform="translate(226,31)"><circle r="27.6" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${(Math.max(.02, Math.min(1, pct)) * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"/></g>`;
    return `<svg class="tm2dsc" viewBox="195 0 62 62" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(s.replace(/@C@/g, c))}${ring}</svg>`;
  }
  _tm2GsTall(d) { const k = this._tm2GsKey(d); return `<svg class="tm2bg tm2gbg" viewBox="0 0 262 215" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${this._tm2Uid(TM2GS.tall[k].replace(/@C@/g, TM2GS.col[k]))}</svg>`; }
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
    this._efxNeuLines();
  }
