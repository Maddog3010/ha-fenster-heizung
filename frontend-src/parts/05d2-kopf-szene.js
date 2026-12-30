  /* ================= Kopfleiste Variante D (nur next, 2026.12.2n51) =================
     Vektor-Szene je Modul hinter der Kopfleiste: Akzentfarbe (Lichtfleck, Wellen, Schriftzug, Logo-Ring, Versions-Pille),
     leise Linienzeichnung als Motiv und große umrandete Modulnummer. Start, Labs und Store ohne Nummer, mit größerem Motiv.
     Knöpfe der Kopfleiste bekommen Symbole aus dem HD-Symbolsatz (Stil Modul 19) statt Emoji und Strich-Symbolen.
     Wird nach jedem Neuaufbau auf die vorhandene Kopfleiste gelegt – die Seiten selbst bleiben unverändert. */
  static KD = {
    st: [null, "#6f97e8", "#2dd4bf", `<path d="M6 30L32 8l26 22"/><path d="M12 25v31h40V25"/><path d="M27 56V40h10v16"/><path d="M34 16l-6 9h6l-3 7"/>`],
    gr: [0, "#60a5fa", "#a78bfa", `<rect x="6" y="10" width="52" height="44" rx="2"/><path d="M30 10v18M30 36v18M6 32h16M38 32h20M44 32v22"/><path d="M30 28a8 8 0 0 1 8 8"/>`],
    fh: [1, "#fb923c", "#38bdf8", `<rect x="8" y="8" width="30" height="38" rx="2"/><path d="M23 8v38M8 27h30"/><path d="M46 46c-3-4 3-6 0-10s3-6 0-10M54 46c-3-4 3-6 0-10s3-6 0-10"/>`],
    ww: [2, "#f87171", "#38bdf8", `<path d="M26 8c-8 11-13 18-13 25a13 13 0 0 0 26 0c0-7-5-14-13-25z"/><path d="M42 44c4-3 8-3 12 0M42 52c4-3 8-3 12 0M20 34a6 6 0 0 0 6 6"/>`],
    en: [3, "#facc15", "#22c55e", `<path d="M30 6L16 32h12l-4 24 18-30H30z"/><path d="M46 54V40M53 54V30M60 54V44"/>`],
    gs: [4, "#fbbf24", "#a78bfa", `<circle cx="40" cy="30" r="16"/><path d="M34 26v6M46 26v6M40 38v3"/><path d="M2 54C14 54 18 44 26 44h4"/><rect x="28" y="40" width="10" height="8" rx="2"/>`],
    lu: [5, "#67e8f9", "#a5f3fc", `<circle cx="32" cy="32" r="4"/><path d="M32 28c-2-10 4-18 12-16-2 8-6 13-12 16zM36 32c10-2 18 4 16 12-8-2-13-6-16-12zM32 36c2 10-4 18-12 16 2-8 6-13 12-16zM28 32c-10 2-18-4-16-12 8 2 13 6 16 12z"/>`],
    rb: [6, "#c4b5fd", "#fcd34d", `<rect x="10" y="8" width="38" height="44" rx="2"/><path d="M10 16h38M10 24h38M10 32h38M10 40h38"/><circle cx="54" cy="12" r="6"/>`],
    wp: [7, "#ef4444", "#38bdf8", `<rect x="6" y="14" width="44" height="36" rx="4"/><circle cx="24" cy="32" r="11"/><path d="M24 21v22M13 32h22M17 25l14 14M31 25L17 39"/><path d="M40 22h4M40 28h4M40 34h4"/><path d="M54 24c3 4-3 6 0 10s-3 6 0 10"/>`],
    ev: [8, "#60a5fa", "#34d399", `<path d="M6 40l6-12c1-3 3-4 6-4h20c3 0 5 1 7 4l7 12v8H6z"/><circle cx="16" cy="48" r="5"/><circle cx="44" cy="48" r="5"/><path d="M52 40c6 0 8-6 8-14V12"/><path d="M57 12h6"/>`],
    wx: [9, "#38bdf8", "#c7d2fe", `<path d="M14 38a9 9 0 0 1 2-17.8A13 13 0 0 1 41 17a10 10 0 0 1 9 11 8 8 0 0 1-2 10z"/><path d="M20 46l-3 7M30 46l-3 7M40 46l-3 7"/>`],
    ga: [10, "#4ade80", "#38bdf8", `<path d="M32 54V30"/><path d="M32 36c-12 0-18-8-18-18 10 0 18 6 18 18zM32 30c0-12 7-18 18-18 0 10-6 18-18 18z"/><path d="M52 40c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z"/>`],
    sf: [11, "#f43f5e", "#fda4af", `<path d="M32 6l20 8v14c0 14-9 22-20 28C21 50 12 42 12 28V14z"/><path d="M24 30l6 6 11-12"/>`],
    pl: [12, "#06b6d4", "#fb923c", `<path d="M4 40c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0M4 50c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0"/><rect x="40" y="6" width="8" height="24" rx="4"/><circle cx="44" cy="30" r="6"/>`],
    bt: [13, "#a78bfa", "#4ade80", `<rect x="8" y="16" width="42" height="30" rx="5"/><path d="M54 26v10"/><path d="M14 22h10v18H14zM28 22h10v18H28z"/>`],
    dt: [14, "#e879f9", "#fbbf24", `<path d="M4 50h56"/><path d="M6 44h8v-10h8v-14h8v20h8v-8h8v12h8v-26h6"/>`],
    wa: [15, "#94a3b8", "#fbbf24", `<path d="M40 8a12 12 0 0 0-11 16L8 45l7 7 21-21a12 12 0 0 0 16-11l-7 4-5-5z"/><rect x="40" y="38" width="20" height="18" rx="2"/><path d="M40 44h20M46 34v6M54 34v6"/>`],
    sp: [16, "#fde047", "#fb923c", `<circle cx="20" cy="18" r="9"/><path d="M20 3v4M5 18h4M9 7l3 3M31 7l-3 3"/><path d="M22 56l6-24h30l-6 24z"/><path d="M25 44h30M40 32l-3 24"/>`],
    mu: [17, "#84cc16", "#a3a3a3", `<path d="M14 18h36M26 18v-5h12v5"/><path d="M17 18l3 36h24l3-36"/><path d="M27 26v20M37 26v20"/>`],
    li: [18, "#fde68a", "#fbbf24", `<path d="M22 40c-6-4-9-10-9-16a19 19 0 0 1 38 0c0 6-3 12-9 16v6H22z"/><path d="M24 52h16M27 58h10M32 24v10"/>`],
    ef: [19, "#2dd4bf", "#fbbf24", `<circle cx="12" cy="20" r="7"/><circle cx="52" cy="20" r="7"/><circle cx="32" cy="48" r="8"/><path d="M18 24C26 32 28 36 28 41M46 24C38 32 36 36 36 41M19 20h26"/>`],
    ra: [null, "#2dd4bf", "#0ea5e9", `<path d="M8 28 32 8l24 20v28H8z"/><path d="M32 28v28M8 40h24M32 42h24"/>`],
    pn: [null, "#4ade80", "#0ea5e9", `<circle cx="32" cy="32" r="24"/><path d="M32 18v14l10 7"/>`],
    eb: [null, "#2ee6a6", "#0ea5e9", `<path d="M14 8h36v48H14zM22 8v48M38 18 30 32h8l-4 12"/>`],
    be: [null, "#5eead4", "#3b82f6", `<path d="M10 54V34M24 54V22M38 54V40M52 54V12"/>`],
    abrechnung: [20, "#34d399", "#fbbf24", `<path d="M14 6h36v52l-6-4-6 4-6-4-6 4-6-4-6 4z"/><path d="M22 18h20M22 26h20M22 34h12"/>`],
    saugroboter: [21, "#c084fc", "#67e8f9", `<circle cx="30" cy="34" r="22"/><circle cx="30" cy="34" r="8"/><path d="M14 22a20 20 0 0 1 32 0M50 10l6-4M54 16h8"/>`],
    mk: [23, "#f472b6", "#a78bfa", `<path d="M22 46V12l30-6v34"/><circle cx="16" cy="46" r="6"/><circle cx="46" cy="40" r="6"/><path d="M22 22l30-6"/>`],
    lb: [null, "#8b5cf6", "#c4b5fd", `<path d="M24 6h16M27 6v16L12 50a5 5 0 0 0 4 7h32a5 5 0 0 0 4-7L37 22V6"/><path d="M17 42h30"/><circle cx="28" cy="48" r="2"/><circle cx="38" cy="50" r="1.5"/>`],
    es: [null, "#5eead4", "#60a5fa", `<circle cx="32" cy="32" r="9"/><circle cx="32" cy="32" r="18"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M13.6 50.4l5.7-5.7M44.7 19.3l5.7-5.7"/>`],
    po: [null, "#fb7185", "#60a5fa", `<circle cx="20" cy="20" r="8"/><path d="M6 54c0-10 6-17 14-17s14 7 14 17"/><path d="M48 54s-12-12-12-21a12 12 0 0 1 24 0c0 9-12 21-12 21z"/><circle cx="48" cy="33" r="4"/>`],
    lo: [null, "#fbbf24", "#f472b6", `<path d="M8 46L12 18l12 12 8-18 8 18 12-12 4 28z"/><path d="M8 54h48"/><circle cx="32" cy="38" r="3"/>`],
    so: [null, "#f59e0b", "#fde68a", `<path d="M12 20h40l-4 36H16z"/><path d="M22 26v-8a10 10 0 0 1 20 0v8"/>`],
  };
  _kdOn() { return !this._tmOn(); }
  /* Welcher Bereich ist offen? Seit 2026.12.2n54 auch Einstellungen, Personen & Standort und Sponsor-Lounge */
  _kdKey() {
    if (this._blOn && this._blOn()) return null;
    if (this._igOpen && this._admin()) return "so";
    if (this._ortOpen && this._admin()) return "po";
    if (this._labOpen && this._admin()) return "lb";
    if (this._stOpen && this._admin()) return "es";
    if (this._loOpen) return "lo";
    const id = this._mdActive();
    return this.constructor.KD[id] ? id : null;
  }
  /* Szene in echter Pixelgröße der Kopfleiste (keine Verzerrung); zwischengespeichert, solange Bereich und Größe gleich bleiben */
  _kdScene(k, w, h, nar) {
    const key = `${k}|${w}|${h}|${nar ? 1 : 0}`;
    if (this._kdC && this._kdC.k === key) return this._kdC.s;
    const [n, a, b, mot] = this.constructor.KD[k], u = "kd" + (this.constructor._kdN = ((this.constructor._kdN || 0) + 1) % 1e6) + "_";
    const y0 = h * 0.72, f = (v) => v.toFixed(0);
    let waves = "";
    for (let i = 0; i < 3; i++) { const o = i * h * 0.08;
      waves += `<path d="M0 ${f(y0 + o)} C${f(w * .16)} ${f(y0 - h * .16 + o)} ${f(w * .3)} ${f(y0 + h * .12 + o)} ${f(w * .46)} ${f(y0 - h * .02 + o)} S${f(w * .76)} ${f(y0 - h * .18 + o)} ${f(w)} ${f(y0 - h * .06 + o)}" stroke="url(#${u}w)" stroke-width="${(1.6 - i * .45).toFixed(2)}" opacity="${(1 - i * .3).toFixed(2)}"/>`; }
    let ms = Math.min(1.7, h / (nar ? 104 : 70)), mx = nar ? w * .4 : w * .62, my = nar ? h * .12 : 4;
    if (n == null) { ms *= 1.25; mx += nar ? 30 : w * .08; my -= 8; }
    const num = n == null ? "" : `<text x="${f(w - 14)}" y="${f(h - 6)}" text-anchor="end" font-weight="900" font-size="${f(nar ? h * .76 : h * 1.25)}" fill="none" stroke="${a}" stroke-opacity=".15" stroke-width="1.4">${String(n).padStart(2, "0")}</text>`;
    const s = `<svg class="kdsc" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false"><defs>`
      + `<radialGradient id="${u}g" cx=".1" cy=".65" r=".55"><stop offset="0" stop-color="${a}" stop-opacity=".22"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="${u}h" cx=".85" cy=".1" r=".45"><stop offset="0" stop-color="${b}" stop-opacity=".12"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`
      + `<linearGradient id="${u}w" x1="0" x2="1"><stop offset="0" stop-color="${a}" stop-opacity="0"/><stop offset="${nar ? ".35" : ".5"}" stop-color="${a}" stop-opacity="0"/><stop offset="${nar ? ".7" : ".75"}" stop-color="${a}" stop-opacity=".5"/><stop offset="1" stop-color="${b}" stop-opacity=".4"/></linearGradient></defs>`
      + `<rect width="${w}" height="${h}" fill="url(#${u}g)"/><rect width="${w}" height="${h}" fill="url(#${u}h)"/><g fill="none">${waves}</g>`
      + `<g transform="translate(${f(mx)} ${f(my)}) scale(${ms.toFixed(2)})" fill="none" stroke="${a}" stroke-opacity="${nar ? ".24" : ".18"}" stroke-width="${(2.2 / ms).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${mot}</g>${num}</svg>`;
    this._kdC = { k: key, s };
    return s;
  }
  /* Symbol in einem Knopf gegen ein HD-Symbol tauschen (nur einmal je Knopf) */
  _kdIco(el, k, s = 20) { if (!el || el.dataset.kdi) return; el.dataset.kdi = "1"; el.insertAdjacentHTML("afterend", this._gx(k, s)); el.remove(); }
  _kdApply(sr) {
    if (!sr) return;
    /* Einstellungen, Personen & Standort, Lounge und Store zeichnen sich nach dem Laden auch direkt neu (ohne _render):
       ein Beobachter auf #main legt die Szene dann wieder auf (2026.12.2n54) */
    const main = sr.getElementById("main");
    if (main && this._kdMain !== main && window.MutationObserver) {
      if (this._kdMO) this._kdMO.disconnect();
      this._kdMain = main;
      this._kdMO = new MutationObserver(() => { const b = main.querySelector(".bar"); if (b && (this.hasAttribute("n2leiste") ? !b.classList.contains("kd") : !b.querySelector(":scope > .kdsz")) && this._kdOn() && this._kdKey()) { try { this._kdApply(sr); } catch (_) { /* nur Schmuck */ } } });
      this._kdMO.observe(main, { childList: true });
    }
    const bar = sr.querySelector("#main .bar");
    if (!bar) return;
    const k = this._kdOn() ? this._kdKey() : null;
    if (!k) { bar.classList.remove("kd"); const o = bar.querySelector(":scope > .kdsz"); if (o) o.remove(); return; }
    try { this._mrDock(bar); } catch (_) { /* nur Optik */ }
    try { this._mrMobDock(bar); } catch (_) { /* nur Optik */ }
    const [, a] = this.constructor.KD[k], nar = bar.classList.contains("nar");
    bar.classList.add("kd"); bar.style.setProperty("--kd", a);
    const leiste = this.hasAttribute("n2leiste");   /* N14: Kopf am Desktop unsichtbar (Seitenleiste) – keine Szene, kein Messen */
    if (!leiste) {
    const w = Math.max(240, Math.round(bar.clientWidth)), h = Math.max(56, Math.round(bar.clientHeight));
    let box = bar.querySelector(":scope > .kdsz");
    if (!box) { box = document.createElement("div"); box.className = "kdsz"; bar.prepend(box); }
    const s = this._kdScene(k, w, h, nar);
    if (box.dataset.k !== this._kdC.k) { box.innerHTML = s; box.dataset.k = this._kdC.k; }
    }
    /* Knöpfe: HD-Symbole wie in Modul 19 */
    bar.querySelectorAll('.kc[data-act="supopen"] > span[aria-hidden]').forEach((e) => this._kdIco(e, "chat"));
    bar.querySelectorAll('.kc[data-act="supmail"] > span[aria-hidden]').forEach((e) => this._kdIco(e, "mail"));
    bar.querySelectorAll('.pillbtn[data-act="mdst"] > svg:not(.gx)').forEach((e) => this._kdIco(e, "tune"));
    bar.querySelectorAll('.pillbtn[data-act="edit"] > svg:not(.gx)').forEach((e) => this._kdIco(e, "pencil"));
    bar.querySelectorAll('.pillbtn[data-act="tmopen"] > svg:not(.gx)').forEach((e) => this._kdIco(e, "tablet"));
    bar.querySelectorAll(".pillbtn.spnb .spnstar:not(.sun):not(.snow)").forEach((e) => this._kdIco(e, "star"));
    bar.querySelectorAll(".mrbell > svg:not(.gx)").forEach((e) => this._kdIco(e, "bell"));   /* n49: Glocke und „Alle“ mit HD-Bild */
    bar.querySelectorAll(".mrall > svg:not(.gx)").forEach((e) => this._kdIco(e, "modules"));
    bar.querySelectorAll(".hzbk > svg:not(.gx)").forEach((e) => this._kdIco(e, "house", 24));
    this._kdLogoApply(bar);
    this._kdMark(bar);
    /* Größe ändert sich (Drehen, Fenster ziehen): Szene neu zeichnen */
    if (!this._kdRO && window.ResizeObserver) {
      this._kdRO = new ResizeObserver(() => { const r = this.shadowRoot; if (r) { const b = r.querySelector("#main .bar.kd"); if (b && b.querySelector(".kdsz") && Math.abs(b.clientWidth - (this._kdW || 0)) > 2) { this._kdW = b.clientWidth; this._kdApply(r); } } });
      this._kdRO.observe(this);
    }
    if (!leiste) this._kdW = bar.clientWidth;
  }
  /* Maddog3010-Logo als Signatur: eigene Zeile unter Plakette und Beschreibung, „nur Sponsor Max“ daneben (2026.12.2n56) */
  /* Name der Integration als Wasserzeichen in der Szene (n49): im freien Raum zwischen Titel und Kopf-Knöpfen, Schrift passt sich der Lücke an.
     Nur Desktop/Tablet-Breite; ist die Lücke kleiner als 170 Pixel, entfällt es. Liegt in .kdsz und nimmt keine Klicks an. */
  _kdMark(bar) {
    const box = bar && bar.querySelector(":scope > .kdsz"); if (!box) return;
    let m = box.querySelector(":scope > .kdwm");
    if (bar.classList.contains("nar")) { if (m) m.remove(); return; }
    if (!m) {
      /* Wortmarke als SVG (n49 Build 2): feine Verlaufs-Kontur, zart gefüllt, weit gesperrt, links und rechts eine auslaufende Linie */
      const u = "kdwm" + Math.random().toString(36).slice(2, 7);
      m = document.createElement("div"); m.className = "kdwm"; m.setAttribute("aria-hidden", "true");
      m.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fde68a"/><stop offset=".45" stop-color="#fbbf24"/><stop offset=".62" stop-color="#fb923c"/><stop offset="1" stop-color="#f87171"/></linearGradient>
        <linearGradient id="${u}l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbbf24" stop-opacity="0"/><stop offset="1" stop-color="#fbbf24" stop-opacity=".9"/></linearGradient><linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f87171" stop-opacity=".9"/><stop offset="1" stop-color="#f87171" stop-opacity="0"/></linearGradient></defs>
        <rect class="ll" fill="url(#${u}l)"/><rect class="lr" fill="url(#${u}r)"/>
        <text x="0" y="0" font-family="Roboto,Arial,sans-serif" font-weight="600" font-size="100" letter-spacing="30" fill="url(#${u}g)" fill-opacity=".55" stroke="url(#${u}g)" stroke-width="1.2" paint-order="stroke">STROM <tspan font-weight="300">&amp;</tspan> WÄRME</text></svg>`;
      box.appendChild(m);
    }
    const fit = () => {
      /* Platz: rechts unter der Knopfreihe, zwischen Knöpfen und Modulleiste – dort ist immer frei, nichts wird verdrängt (n49 Build 3) */
      /* Knopfreihe = Hülle aller Kopf-Knöpfe (auf der Startseite gibt es keinen gemeinsamen Kasten) */
      const bs = [...bar.querySelectorAll(".pillbtn")].filter((e) => !e.closest(".mrf") && e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect());
      if (!bs.length || !m.isConnected) return;
      const o = bar.getBoundingClientRect(), l = Math.min(...bs.map((g) => g.left)), rr = Math.max(...bs.map((g) => g.right)), bo = Math.max(...bs.map((g) => g.bottom));
      const r2 = { left: l, right: rr, bottom: bo, width: rr - l };
      const ds = [...bar.querySelectorAll(".mrf .mrd")].map((e) => e.getBoundingClientRect()).filter((g) => g.top > r2.bottom && g.right > r2.left && g.left < r2.right).map((g) => g.top);   /* nur Kreise unter der Knopfreihe */
      const yb = ds.length ? Math.min(...ds) : r2.bottom + 30, room = yb - r2.bottom;
      const sv = m.querySelector("svg"), t = sv.querySelector("text"); m.style.display = "block"; t.setAttribute("x", 0); t.setAttribute("y", 0);
      const bb = t.getBBox(), tw = bb.width, th = bb.height, pad = 40;
      const fs = Math.min(18, (r2.width * .6) / (tw + 2 * pad) * 100, (room + 2) / th * 100);   /* Schrift klein und dezent */
      if (fs < 8) { m.style.display = "none"; return; }
      /* n49 Build 4: die Linien laufen bis fast an die Enden der Knopfreihe – das Wasserzeichen wird so lang wie die Reihe */
      const lw = Math.max(tw * .2, ((r2.width * .97) * 100 / fs - tw - 2 * pad) / 2), vw = tw + 2 * (lw + pad);
      t.setAttribute("x", lw + pad); t.setAttribute("y", -bb.y);
      const cy = th * .5, L = sv.querySelector(".ll"), R = sv.querySelector(".lr");
      const lh = 100 / Math.max(fs, 1) * 1.1;   /* Linie etwa 1 Pixel dick */
      for (const [E, x] of [[L, 0], [R, vw - lw]]) { E.setAttribute("x", x); E.setAttribute("y", cy - lh / 2); E.setAttribute("width", lw); E.setAttribute("height", lh); }
      sv.setAttribute("viewBox", `0 0 ${vw} ${th}`);
      const w = vw * fs / 100, h = th * fs / 100;
      sv.setAttribute("width", w); sv.setAttribute("height", h);
      m.style.cssText = `display:block;left:${r2.left - o.left + (r2.width - w) / 2}px;top:${r2.bottom - o.top + (room - h) / 2}px`;
    };
    fit(); requestAnimationFrame(fit);
  }
  _kdLogoApply(bar) {
    const sp = bar.querySelector(".brand .nxb");
    bar.querySelectorAll(".brand span:has(.nxb) .tag:not([title])").forEach((t) => { t.title = t.textContent; });   /* gekürzte Beschreibung: voller Text beim Darüberfahren */
    if (sp && !bar.querySelector(".kdsig")) sp.parentNode.insertAdjacentHTML("beforeend", `<i class="kdbr" aria-hidden="true"></i><em class="kdsig"><img src="${LOGO_URL}" alt="" draggable="false"><span>by Maddog3010</span></em>`);
  }
