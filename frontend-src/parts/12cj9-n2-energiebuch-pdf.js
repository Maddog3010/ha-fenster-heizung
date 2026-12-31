  /* ================= next2 E2: Energiebuch als PDF (Monat und Jahr) =================
     Die Seiten entstehen einmal als Liste einfacher Zeichenbefehle (Text, Linie, Fläche, Bild). Daraus werden die Vorschau (SVG) und die
     Datei (_pdfBytes aus Modul 8, ohne Bibliothek) – was man sieht, kommt auch heraus. Helvetica mit den echten Zeichenbreiten. */
  static EB_HV = [[278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
    [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]];
  static EB_PF = { ev: "0.15 0.39 0.92", gs: "0.49 0.23 0.93", ef: "0.75 0.15 0.83", fh: "0.92 0.45 0.09", ww: "0.03 0.57 0.78", wk: "0.80 0.55 0.05", bt: "0.06 0.62 0.47", rest: "0.58 0.64 0.72" };
  _ebPw(s, g, b) {
    const W = this.constructor.EB_HV[b ? 1 : 0]; let w = 0;
    for (const ch of String(s)) { const c = "ß" === ch ? 98 : (ch.normalize("NFD").charCodeAt(0)); w += ch === "€" || ch === "–" ? 556 : ch === "—" || ch === "…" ? 1000 : ch === "·" ? 278 : c >= 32 && c <= 126 ? W[c - 32] : 556; }
    return w * g / 1000;
  }
  _ebPkurz(s, g, max, b) { s = String(s); if (this._ebPw(s, g, b) <= max) return s; while (s.length > 1 && this._ebPw(s + "…", g, b) > max) s = s.slice(0, -1); return s + "…"; }
  /* Text auf Zeilen verteilen */
  _ebPzeilen(s, g, max, b) { const L = []; let z = ""; String(s).split(" ").forEach((w) => { const t = z ? z + " " + w : w; if (z && this._ebPw(t, g, b) > max) { L.push(z); z = w; } else z = t; }); if (z) L.push(z); return L; }
  _ebPdfTitel(m) { return m.art === "ausw" ? "Auswertung" : m.art === "year" ? `Jahr ${m.y}` : new Date(m.y, m.m, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" }); }
  _ebPdfGrenzen(m) { return m.art === "year" ? [new Date(m.y, 0, 1), new Date(m.y + 1, 0, 1)] : [new Date(m.y, m.m, 1), new Date(m.y, m.m + 1, 1)]; }
  _ebPdfLade(m) {
    const [s, e] = this._ebPdfGrenzen(m), k = this._ebIso(s) + this._ebIso(e), C = (this._ebPc = this._ebPc || {}), x = C[k];
    if (x && (x.busy || Date.now() - x.t < 120000)) return x.v;
    C[k] = { t: Date.now(), busy: true, v: x && x.v };
    this._hass.callWS({ type: "fenster_heizung/energiebuch_get", start: this._ebIso(s), end: this._ebIso(e), ladungen: true }).then((v) => { C[k] = { v, t: Date.now() }; }).catch((err) => { C[k] = { v: { fehler: (err && err.message) || "nicht verfügbar" }, t: Date.now() }; })
      .finally(() => { if ((this._modal || {}).type === "ebpdf") this._renderModal(); });
    return C[k].v;
  }
  /* Logo auf der Kopffarbe als JPEG: der PDF-Schreiber kennt keine Durchsicht */
  _ebPdfLogo() {
    if (this._ebLogo !== undefined) return this._ebLogo;
    this._ebLogo = null; const i = new Image();
    i.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 240; const x = c.getContext("2d"); x.fillStyle = "#0f5e57"; x.fillRect(0, 0, 240, 240); x.drawImage(i, 0, 0, 240, 240); const u = c.toDataURL("image/jpeg", 0.92); this._ebLogo = { u, jpg: atob(u.split(",")[1]), iw: 240, ih: 240 }; if (["ebpdf", "wtpdf"].includes((this._modal || {}).type)) this._renderModal(); } catch (_) { /* ohne Logo */ } };
    i.src = ICON_URL; return null;
  }
  _ebPdfSeiten(D, m) {
    const aw = m.art === "ausw", X = this.constructor.EB_Z, F = this.constructor.EB_PF, KEY = this.constructor.EB_K, H = D.haus, jahr = m.art === "year", titel = this._ebPdfTitel(m), logo = m.logo ? this._ebPdfLogo() : null;
    const TX = "0.09 0.13 0.18", MU = "0.32 0.38 0.45", LI = "0.84 0.87 0.90", KO = "0.059 0.369 0.341", l = 51, r = 544, seiten = []; let ops, y;
    const eur = (v) => `${num(v, 2).replace("−", "-")} €`, kwh = (v) => this._ebKwh(v), Z = (n) => X[n][0];
    const T = (x, v, g, o = {}) => ops.push({ t: "text", x: o.r ? x - this._ebPw(v, g, o.b) : x, y: o.y == null ? y : o.y, v: String(v), s: g, b: o.b, c: o.c || TX }), Rf = (x, yy, w, h, c) => ops.push({ t: "rect", x, y: yy, w, h, c }), Li = (yy, w = 0.5, c = LI, a = l, b = r) => ops.push({ t: "line", x1: a, x2: b, y: yy, w, c });
    const neu = (gross) => {
      ops = []; seiten.push(ops); const h = gross ? 118 : 66; Rf(0, 842 - h, 595, h, KO);
      if (gross) { T(l, "Energiebuch", 25, { b: true, c: "1 1 1", y: 786 }); (aw ? this._ebPzeilen(this._ebaWoerter(m.a, D), 11, 400) : [`${titel}${m.bis ? `, bis ${m.bis}` : ""}`]).slice(0, 2).forEach((z, i) => T(l, z, 11, { c: "0.80 0.95 0.92", y: 762 - 15 * i })); } else T(l, `Energiebuch ${titel}`, 14, { b: true, c: "1 1 1", y: 804 });
      if (logo) { const g = gross ? 50 : 30; ops.push({ t: "img", x: r - g, y: 842 - h / 2 - g / 2, w: g, h: g, iw: logo.iw, ih: logo.ih, jpg: logo.jpg, u: logo.u }); }
      y = 842 - h - (gross ? 36 : 34);
    };
    const platz = (h) => { if (y - h < 56) neu(false); }, ueber = (t, h = 60) => { platz(h); T(l, t, 13, { b: true }); y -= 20; };
    /* Tabelle: Spalten [Text, x, rechtsbündig]; der Kopf steht auf jeder Seite */
    const tabelle = (K, Zs, o = {}) => {
      const a = o.a || l, b = o.b || r, kopf = () => { K.forEach(([t, x, re]) => T(x, t, o.kg || 8.5, { b: true, c: MU, r: re })); Li(y - 6, 0.9, TX, a, b); y -= 20; }; kopf();
      Zs.forEach((z) => { if (y < 62 && !o.fest) { neu(false); kopf(); } if (z.sum) { Li(y + 13, 0.9, TX, a, b); } z.w.forEach((v, i) => { const [, x, re] = K[i], n = K[i + 1], max = re ? 999 : (n ? n[1] - (n[2] ? this._ebPw(z.w[i + 1], o.g || 9.5, z.sum) : 0) : b) - x - 8 - (i === 0 && z.f ? 14 : 0); T(i === 0 && z.f ? x + 14 : x, re ? v : this._ebPkurz(v, o.g || 9.5, max, z.sum), o.g || 9.5, { r: re, b: z.sum }); }); if (z.f) Rf(a, y - 0.5, 8, 8, F[z.f]); if (z.p != null) { Rf(r - 82, y, 82, 6, "0.93 0.95 0.96"); if (z.p > 0) Rf(r - 82, y, Math.max(1, 0.82 * z.p), 6, F[z.f]); } if (!z.sum) Li(y - 6.5, 0.4, LI, a, b); y -= o.h || 19; });
    };
    const fertig = () => { seiten.forEach((o, i) => { ops = o; Li(42); T(l, `Erstellt mit Strom & Wärme am ${new Date().toLocaleDateString("de-DE")}`, 8, { c: MU, y: 28 }); T(r, `Seite ${i + 1} von ${seiten.length}`, 8, { c: MU, y: 28, r: 1 }); }); return seiten; };
    neu(true);
    if (aw) { this._ebPdfAusw(m, { T, Rf, Li, tabelle, ueber, platz, l, r, F, KEY, Z, MU, TX, y: (v) => (v == null ? y : (y = v)) }); return fertig(); }
    const L = this._ebZeilen(D), gr = L.filter((z) => z.id !== "rest")[0], satz = `Du hast ${eur(H.bez - H.ver)} für Strom bezahlt.${gr && gr.p >= 5 ? ` ${this.constructor.EB_SATZ[gr.id]} davon ${Math.round(gr.p)} % gebraucht.` : ""}`;
    this._ebPzeilen(satz, 14, r - l, true).forEach((z) => { T(l, z, 14, { b: true }); y -= 18; }); y -= 6; Li(y + 6, 1.4, TX);
    const aut = H.use > 0.05 ? Math.max(0, Math.round((1 - (H.imp - H.nb) / H.use) * 100)) : null;
    [["Aus dem Netz", kwh(H.imp)], ["Preis im Schnitt", H.imp > 0.05 ? `${num(H.bez / H.imp * 100, 1)} ct` : "–"], ["Unabhängig vom Netz", aut == null ? "–" : `${aut} %`], ["Vorteil Solar und Akku", H.use > 0.05 ? eur(H.voll - H.bez + H.ver - (H.entg || 0)) : "–"]].forEach(([t, v], i) => { T(l + i * 123.3, t, 8.5, { c: MU, y: y - 10 }); T(l + i * 123.3, v, 17, { b: true, y: y - 29 }); });
    y -= 42; Li(y); y -= 28;
    ueber("Kosten nach Modulen", 160);
    tabelle([["Wofür", l], ["Modul", 196], ["Netzstrom", 344, 1], ["Kosten", 406, 1], ["Anteil", 450, 1]], [...L.map((z) => ({ f: z.id, p: z.p, w: [z.name, z.nr ? `${z.nr.replace("Modul ", "")} ${{ ev: "Elektroauto", gs: "Gerätestrom", fh: "Fenster & Heizung", ww: "Warmwasser", ef: "Hausfluss", bt: "Batteriespeicher" }[z.id]}` : "ohne eigene Messung", kwh(z.kwh), eur(z.eur), z.p > 0 && z.p < 1 ? "< 1 %" : `${Math.round(z.p)} %`] })), { sum: true, w: ["Strom aus dem Netz", "", kwh(H.imp), eur(H.bez), ""] }]);
    if (H.entg > 0.005) { T(l, "Entgangene Vergütung für eigenen Solarstrom", 9.5); T(406, eur(H.entg), 9.5, { r: 1 }); Li(y - 6.5, 0.4); y -= 19; }
    T(l, `Vergütung für ${kwh(H.exp)}`, 9.5); T(406, eur(-H.ver), 9.5, { r: 1 }); Li(y - 6.5, 0.4); y -= 34;
    /* Säulen */
    const B = jahr ? Array.from({ length: 12 }, (_, i) => ({ l: new Date(2026, i, 1).toLocaleDateString("de-DE", { month: "short" }).replace(".", ""), w: KEY.map(() => 0) })) : Array.from({ length: new Date(m.y, m.m + 1, 0).getDate() }, (_, i) => ({ l: i % 5 === 0 ? String(i + 1) : "", w: KEY.map(() => 0) }));
    D.tage.forEach((t) => { const b = B[+t.d.slice(jahr ? 5 : 8, jahr ? 7 : 10) - 1]; if (b) t.w.forEach((v, j) => { b.w[j] += Math.max(0, v); }); });
    const su = (b) => b.w.reduce((a, v) => a + v, 0), mx = Math.max(0.01, ...B.map(su)), bw = (r - l) / B.length, hh = 118;
    ueber(jahr ? "Kosten pro Monat" : "Kosten pro Tag", hh + 70); y -= hh - 6; const y0 = y;
    B.forEach((b, i) => { let u = y0; b.w.forEach((v, j) => { const h = v / mx * hh; if (h > 0.05) { Rf(l + i * bw + bw * 0.1, u, bw * 0.8, h, F[KEY[j]]); u += h; } }); if (b.l) T(l + (i + 0.5) * bw - this._ebPw(b.l, 8) / 2, b.l, 8, { c: MU, y: y0 - 12 }); });
    Li(y0, 0.8, TX); y = y0 - 30; let lx = l; KEY.filter((_, j) => B.some((b) => b.w[j] > 0.005)).forEach((k) => { const n = k === "bt" ? "Akku laden" : Z(k); Rf(lx, y - 0.5, 8, 8, F[k]); T(lx + 13, n, 9); lx += 30 + this._ebPw(n, 9); }); y -= 20;
    const top = D.tage.filter((t) => !t.mon).reduce((a, t) => (!a || su(t) > su(a) ? t : a), null); if (top && su(top) > 0.01) { T(l, `Am teuersten war ${new Date(top.d + "T12:00:00").toLocaleDateString("de-DE", { weekday: "long" })}, der ${new Date(top.d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" })}, mit ${eur(su(top))}.`, 9, { c: MU }); y -= 16; }
    /* Jahr: Monate als Tabelle */
    if (jahr) { neu(false); ueber("Monate"); const M = D.tage.length ? B.map((b, i) => ({ b, i })).filter(({ b }) => su(b) > 0.005) : []; { const J = KEY.map((k, j) => [k, j]).filter(([, j]) => B.some((b) => b.w[j] > 0.005)), KU = { ef: "Weitere", fh: "Heizung", bt: "Akku laden" }, sx = (r - l - 70) / (J.length + 1); tabelle([["Monat", l], ...J.map(([k], i) => [KU[k] || Z(k), l + 70 + sx * (i + 1), 1]), ["Summe", r, 1]], [...M.map(({ b, i }) => ({ w: [new Date(2026, i, 1).toLocaleDateString("de-DE", { month: "long" }), ...J.map(([, j]) => num(b.w[j], 2)), eur(su(b))] })), { sum: true, w: ["Summe", ...J.map(([, j]) => num(B.reduce((a, b) => a + b.w[j], 0), 2)), eur(B.reduce((a, b) => a + su(b), 0))] }], { g: J.length > 6 ? 8.5 : 9.5, kg: J.length > 6 ? 7.5 : 8.5 }); }; y -= 22; }
    if (m.geraete) { const G = D.zeilen.filter((z) => ["gs", "fh", "ww", "ef"].includes(z.id)).flatMap((z) => z.teile.map((t) => ({ ...t, m: { gs: "4", fh: "1", ww: "2", ef: "19" }[z.id] }))).sort((a, b) => b.eur - a.eur);
      if (G.length) { if (!jahr) neu(false); ueber("Geräte", 90); tabelle([["Gerät", l], ["Modul", 210], ["Verbrauch", 300, 1], ["Solar", 350, 1], ["Akku", 400, 1], ["Netz", 460, 1], ["Kosten", r, 1]], G.map((t) => ({ w: [t.name, t.m, kwh(t.kwh + (t.pv || 0) + (t.bat || 0)), num(t.pv || 0, 1), num(t.bat || 0, 1), num(t.kwh, 1), eur(t.eur)] }))); y -= 20; } }
    if (m.weitere && (D.weitere || []).length) {
      const s = D.weitere.reduce((a, w) => a + w.eur, 0), NR = { abrechnung: "20 Abrechnungen", wa: "15 Wartung", mu: "17 Müllabfuhr" };
      if (seiten.length === 1) neu(false); ueber("Weitere Kosten", 90);
      tabelle([["Wofür", l], ["Modul", 250], ["Kosten", r, 1]], [...D.weitere.map((w) => ({ w: [`${w.name}${w.est ? " (teils geschätzt)" : ""}`, NR[w.modul] || "", eur(w.eur)] })), { sum: true, w: ["Weitere Kosten", "", eur(s)] }, { sum: true, w: ["Alles zusammen, mit Strom", "", eur(H.bez - H.ver + s)] }]); y -= 20;
    }
    const S = D.ladungen || [];
    if (m.auto && S.length && !jahr) {
      if (seiten.length === 1) neu(false);
      const zl = S.map((s) => { const t = new Date(s.start), n = Math.max(0, s.kwh - (s.pv || 0)); return { w: [`${t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })} ${t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`, num(s.kwh, 2), n > 0.05 ? num((s.cost || 0) / n * 100, 1) : "–", eur(s.cost || 0)] }; });
      ueber("Ladungen des Autos", 120); let i = 0;
      while (i < zl.length) {   /* zwei Spalten nebeneinander, so viele Zeilen wie auf die Seite passen */
        const je = Math.min(Math.ceil((zl.length - i) / 2), Math.max(1, Math.floor((y - 90) / 15.5))), oben = y; let unten = y;
        [[l, 286], [309, r]].forEach(([a, b]) => { const t = zl.slice(i, i + je); i += t.length; if (!t.length) return; y = oben; tabelle([["Beginn", a], ["kWh", a + 118, 1], ["ct/kWh Netz", a + 178, 1], ["Kosten", b, 1]], t, { a, b, g: 9, h: 15.5, fest: true }); unten = Math.min(unten, y); });
        y = unten; if (i < zl.length) neu(false);
      }
      const ev = D.zeilen.find((z) => z.id === "ev") || {}; y -= 4;
      this._ebPzeilen(`${S.length} ${S.length === 1 ? "Ladung" : "Ladungen"}, ${num(S.reduce((a, s) => a + s.kwh, 0), 2)} kWh, ${eur(S.reduce((a, s) => a + (s.cost || 0), 0))}.${ev.vor > 0.05 ? ` Dazu kommen ${kwh(ev.vor)} aus einer Ladung, die im Monat davor begann.` : ""}`, 9, r - l).forEach((z) => { platz(12); T(l, z, 9, { c: MU }); y -= 13; }); y -= 14;
    }
    if (m.buch && !jahr && m.bu && m.bu.b.length) {
      neu(false); ueber("Buchungen", 90);
      tabelle([["Wann", l], ["Was", 125], ["Menge", 400, 1], ["ct/kWh Netz", 470, 1], ["Kosten", r, 1]], m.bu.b.slice().reverse().map((b) => ({ w: [this._ebbZeit(b.t), b.name, this._ebbMenge(b), b.netz != null ? this._ebbCt(b) : "", eur(b.eur)] })), { g: 9, h: 15.5 }); y -= 16;
    }
    const hin = ["Nur Strom aus dem Netz kostet, jede Stunde mit dem Preis, der damals galt. Grundpreis, Gas und Wasser stehen unter „Weitere Kosten“.", D.mehr ? `Die Module messen zusammen ${eur(D.mehr)} mehr, als am Hausanschluss ankam.` : "", D.ohne ? `An ${D.ohne} ${D.ohne === 1 ? "Tag" : "Tagen"} fehlt der Wert des ganzen Hauses. Dort zählen nur die Module.` : "", H.offen > 0.3 ? `Für ${kwh(H.offen)} ist kein Preis bekannt. Sie fehlen in den Kosten.` : "", H.est > Math.max(0.3, H.use * 0.01) ? `${kwh(H.est)} sind geschätzt: Dort gilt der Schnitt des Tages.` : ""].filter(Boolean);
    hin.forEach((t) => this._ebPzeilen(t, 9, r - l).forEach((z) => { platz(12); T(l, z, 9, { c: MU }); y -= 13; }));
    return fertig();
  }
  /* E3: eine eigene Auswertung als Bericht */
  _ebPdfAusw(m, B) {
    const { T, Rf, Li, tabelle, ueber, platz, l, r, F, KEY, Z, MU, TX, y } = B, A = m.a, R = this._ebaRechne(A), f = A.von === "alle" ? "0.06 0.45 0.42" : F[A.von.split(":")[0]], G = "0.80 0.84 0.88", hh = 150;
    this._ebPzeilen(R.satz, 14, r - l, true).forEach((z) => { T(l, z, 14, { b: true }); y(y() - 18); }); y(y() - 14);
    ueber(`${this.constructor.EBA_WAS[A.was][0]} je ${this.constructor.EBA_JE[R.je]}`, hh + 70);
    const al = R.b.flatMap((b) => [b.v, b.c]).filter((v) => v != null), hi = Math.max(0.01, ...al), lo = Math.min(0, ...al), sp = hi - lo, u0 = y() - hh + 6, n0 = u0 - lo / sp * hh, bw = (r - l) / R.b.length, C = R.b.some((b) => b.c != null), jd = Math.ceil(R.b.length / 16);
    const saeule = (x, w, v, c) => { if (v != null && Math.abs(v) / sp * hh > 0.05) Rf(x, v >= 0 ? n0 : n0 + v / sp * hh, w, Math.abs(v) / sp * hh, c); };
    R.b.forEach((b, i) => {
      const x = l + i * bw + bw * 0.1, w = bw * 0.8, v = C ? w * 0.6 : w; if (C) saeule(x, w * 0.36, b.c, G);
      if (b.w) { let u = n0; b.w.forEach((q, j) => { const h = q / sp * hh; if (h > 0.05) { Rf(x + w - v, u, v, h, F[KEY[j]]); u += h; } }); } else saeule(x + w - v, v, b.v, f);
      if (i % jd === 0) T(l + (i + 0.5) * bw - this._ebPw(b.kurz, 8) / 2, b.kurz, 8, { c: MU, y: u0 - 12 });
    });
    Li(n0, 0.8, TX); y(u0 - 30); let lx = l; const le = (n, c) => { Rf(lx, y() - 0.5, 8, 8, c); T(lx + 13, n, 9); lx += 30 + this._ebPw(n, 9); };
    if (R.stapel) KEY.forEach((k, j) => { if (R.b.some((b) => b.w[j] > 0.005)) le(k === "bt" ? "Akku laden" : Z(k), F[k]); }); else if (C) le(this._ebPkurz(this._ebaName(R.D, A.von), 9, 200), f);
    if (C) le(this._ebPkurz(R.cleg, 9, 200), G); y(y() - 32);
    const t = this._ebaTafel(A, R, true); if (t.kopf.length > 8) t.s = t.s.map((x) => x.replace(" €", ""));
    const n = t.kopf.length, a0 = t.art === "p" ? 62 : 200, K = t.kopf.map((h, i) => (i === 0 ? [h, l] : [this._ebPkurz(h, 8.5, 105, true), l + a0 + (r - l - a0) / (n - 1) * i, 1]));
    ueber("Werte", 90); tabelle(K, [...t.z.map((w) => ({ w })), { sum: true, w: t.s }], { g: n > 8 ? 8 : 9, kg: n > 8 ? 7.5 : 8.5, h: 16.5 }); y(y() - 10);
    R.hin.forEach((h) => this._ebPzeilen(h, 9, r - l).forEach((z) => { platz(12); T(l, z, 9, { c: MU }); y(y() - 13); }));
  }
  /* Dieselben Befehle als Bild */
  _ebPdfSvg(ops) {
    const c = (s) => `rgb(${String(s).split(" ").map((x) => Math.round(+x * 255)).join(",")})`;
    return `<svg viewBox="0 0 595 842" role="img" aria-label="Vorschau der Seite" xmlns="http://www.w3.org/2000/svg"><rect width="595" height="842" fill="#fff"/>${ops.map((o) => (o.t === "text" ? `<text x="${o.x.toFixed(1)}" y="${(842 - o.y).toFixed(1)}" font-size="${o.s}"${o.b ? ' font-weight="700"' : ""} fill="${c(o.c)}">${esc(o.v)}</text>` : o.t === "line" ? `<path d="M${o.x1} ${(842 - o.y).toFixed(1)}H${o.x2}" stroke="${c(o.c)}" stroke-width="${o.w}"/>` : o.t === "img" ? `<image href="${o.u}" x="${o.x}" y="${842 - o.y - o.h}" width="${o.w}" height="${o.h}"/>` : `<rect x="${o.x.toFixed(1)}" y="${(842 - o.y - o.h).toFixed(1)}" width="${o.w.toFixed(1)}" height="${o.h.toFixed(1)}" fill="${c(o.c)}"/>`)).join("")}</svg>`;
  }
  _ebPdfModal() {
    const m = this._modal, aw = m.art === "ausw", D = aw ? this._ebaRechne(m.a).D : this._ebPdfLade(m), n = new Date(), akt = m.art === "year" ? m.y === n.getFullYear() : m.y === n.getFullYear() && m.m === n.getMonth(), leer = !aw && D && !D.fehler && !this._ebZeilen(D).length;
    m.bis = akt ? n.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) : "";
    const sw = (k, t, u) => `<div class="n2per o"><span><b>${t}</b><small>${u}</small></span><button class="sw ${m[k] ? "on" : ""}" role="switch" aria-checked="${!!m[k]}" aria-label="${t}" data-act="n2ebpdfsw" data-k="${k}"></button></div>`;
    let bild = `<div class="n2leer">Der Bericht wird gerechnet.</div>`, ok = false;
    if (D && D.fehler) bild = `<div class="n2leer">Das Energiebuch ist gerade nicht verfügbar. Versuche es in einer Minute noch einmal.</div>`;
    else if (leer) bild = `<div class="n2leer">Für diesen Zeitraum gibt es keine Kosten.</div>`;
    else if (D && m.art === "month" && m.buch && !(m.bu = this._ebbLade(...this._ebPdfGrenzen(m)))) bild = `<div class="n2leer">Die Buchungen werden geladen.</div>`;
    else if (D) { if (m.bu && !m.bu.b) m.bu = null; const S = this._ebPdfSeiten(D, m); m.s = Math.min(m.s || 0, S.length - 1); ok = true; bild = `${this._ebPdfSvg(S[m.s])}${S.length > 1 ? `<div class="ebn"><button data-act="n2ebpdfs" data-k="-1" aria-label="Seite zurück" ${m.s ? "" : "disabled"}>‹</button><b>Seite ${m.s + 1} von ${S.length}</b><button data-act="n2ebpdfs" data-k="1" aria-label="Seite weiter" ${m.s < S.length - 1 ? "" : "disabled"}>›</button></div>` : ""}`; }
    return `<div class="ov" data-act="close"></div><div class="sheet wide ebpdf" role="dialog" aria-modal="true" aria-label="Energiebuch als PDF"><div class="sh"><div><b>Energiebuch als PDF</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="ebpg"><div>${aw ? `<div class="n2leer">${esc(D && !D.fehler ? this._ebaWoerter(m.a, D) : "")}</div>` : `<span class="rasg" role="group" aria-label="Art des Berichts">${[["month", "Monat"], ["year", "Jahr"]].map(([k, t]) => `<button class="${m.art === k ? "on" : ""}" aria-pressed="${m.art === k}" data-act="n2ebpdfart" data-k="${k}">${t}</button>`).join("")}</span>
      <div class="ebn"><button data-act="n2ebpdfz" data-k="-1" aria-label="Zurück">‹</button><b>${esc(this._ebPdfTitel(m))}</b><button data-act="n2ebpdfz" data-k="1" aria-label="Weiter" ${akt ? "disabled" : ""}>›</button></div>
      ${sw("geraete", "Geräte einzeln", "Tabelle mit Solar, Akku und Netz")}`}${m.art === "month" ? sw("auto", "Ladungen des Autos", "jede Ladung mit Preis") : ""}${aw ? "" : sw("weitere", "Weitere Kosten", "Grundpreis, Gas, Wasser und Ausgaben")}${m.art === "month" ? sw("buch", "Alle Buchungen", "macht den Bericht länger") : ""}${sw("logo", "Logo", "oben rechts auf jeder Seite")}
      <button class="btn2 pri" data-act="n2ebpdfok" ${ok ? "" : "disabled"}>PDF speichern</button></div><div class="ebpv" aria-live="polite">${bild}</div></div></div>`;
  }
  _ebPdfAct(a, k) {
    const n = new Date();
    if (!this._spnS().active) return true;
    if (a === "n2ebpdf") { const S = this._ebS(), s = this._efPer({ range: S.range, off: S.off }).s; this._modal = { type: "ebpdf", art: S.range === "year" ? "year" : "month", y: s.getFullYear(), m: S.range === "year" ? (s.getFullYear() === n.getFullYear() ? n.getMonth() : 11) : s.getMonth(), s: 0, geraete: true, auto: true, weitere: true, buch: false, logo: true }; this._renderModal(); return true; }
    if (a === "n2ebpdfa") { this._modal = { type: "ebpdf", art: "ausw", a: { ...this._ebaS() }, y: n.getFullYear(), m: n.getMonth(), s: 0, logo: true }; this._renderModal(); return true; }
    const m = this._modal; if (!m || m.type !== "ebpdf") return true;
    if (a === "n2ebpdfart") { m.art = k; m.s = 0; if (k === "month" && m.y === n.getFullYear() && m.m > n.getMonth()) m.m = n.getMonth(); }
    else if (a === "n2ebpdfz") { const t = m.art === "year" ? new Date(m.y + Number(k), m.m, 1) : new Date(m.y, m.m + Number(k), 1); if (t <= n || (m.art === "year" && t.getFullYear() <= n.getFullYear())) { m.y = t.getFullYear(); m.m = t.getMonth(); m.s = 0; } }
    else if (a === "n2ebpdfsw") { m[k] = !m[k]; }
    else if (a === "n2ebpdfs") m.s = Math.max(0, (m.s || 0) + Number(k));
    else if (a === "n2ebpdfok") {
      try {
        const aw = m.art === "ausw", D = aw ? this._ebaRechne(m.a).D : this._ebPdfLade(m), u = URL.createObjectURL(new Blob([this._pdfBytes(this._ebPdfSeiten(D, m))], { type: "application/pdf" })), el = document.createElement("a");
        el.href = u; el.download = aw ? `energiebuch-auswertung-${this._ebIso(n)}.pdf` : `energiebuch-${m.y}${m.art === "year" ? "" : `-${String(m.m + 1).padStart(2, "0")}`}.pdf`; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); this._toast("Energiebuch als PDF gespeichert");
      } catch (_) { this._toast("Das PDF konnte nicht erstellt werden"); }
      return true;
    }
    this._renderModal(); return true;
  }
