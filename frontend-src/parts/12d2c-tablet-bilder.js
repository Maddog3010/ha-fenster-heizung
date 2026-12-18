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
    if (/auto|wallbox|ladestation|\bev\b|fahrzeug|\bcar\b/.test(t)) return "auto";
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
  _tm2Tod() { const h = new Date().getHours(); return h >= 7 && h < 18 ? "day" : h >= 18 && h < 22 || h === 6 ? "eve" : "night"; }
  _tm2House(size = 64) { return `<svg class="tm2dsc" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">${this._tm2Uid(TM2IMG.house[this._tm2Tod()])}</svg>`; }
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
