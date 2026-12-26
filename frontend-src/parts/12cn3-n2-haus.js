  /* ================= next2 N12: das eigene Haus in Modul 6 =================
     Reiter „Haus“: Haus in 3D, Fenster antippen und fahren, darunter die Karten der gewählten Wand. „Haus einrichten“: Dach, Etagen und jedes Fenster an seinem Platz.
     Vier Wände O, S, W, N; steht das Haus schräg, zeigt S nach Südwesten. Geprüft und gespeichert wird in fassade_logic.py. */
  static RBH_ART = { fenster: ["Fenster", 1.3, 1.35, 0.85], breit: ["Breites Fenster", 2.2, 1.35, 0.85], klein: ["Kleines Fenster", 0.75, 0.8, 1.35], tuer: ["Terrassentür", 1.7, 2.15, 0.1], schiebe: ["Schiebetür", 3.1, 2.15, 0.1], haustuer: ["Haustür", 1.15, 2.15, 0.1], garage: ["Garagentor", 2.7, 2.15, 0.1], markise: ["Markise", 3.5, 0.4, 2.3], bodentief: ["Bodentiefes Fenster", 1.1, 2.2, 0.1], balkon: ["Balkon", 3, 1, 0], ueberdachung: ["Terrassenüberdachung", 4, 2.6, 0] };
  static RBH_MK = { auf: "Aufdach-Markise", unter: "Unterdach-Markise", senk: "Senkrechtmarkise" };
  static RBH_DACH = [["sattel", "Satteldach", "M4 20 24 6 44 20V30H4z"], ["walm", "Walmdach", "M3 20 15 7H33L45 20V30H3z"], ["pult", "Pultdach", "M4 9 44 18V30H4z"], ["flach", "Flachdach", "M4 13H44V30H4z"]];
  static RBH_WAND = [["weiss", "Weiß", "#f4f1ea"], ["creme", "Creme", "#f0dfbd"], ["grau", "Grau", "#c9cdd2"], ["klinker", "Klinker", "#b4664c"], ["holz", "Holz", "#c19266"]];
  static RBH_ZIEGEL = [["rot", "Rot", "#c2583c"], ["braun", "Braun", "#8a5a41"], ["anthrazit", "Anthrazit", "#59616d"]];
  _rbhRi(w, sch) { return sch ? { O: "SO", S: "SW", W: "NW", N: "NO" }[w] : w; }
  _rbhVon(ri, sch) { return (sch ? { SO: "O", SW: "S", NW: "W", NO: "N", O: "O", S: "S", W: "W", N: "N" } : { O: "O", S: "S", W: "W", N: "N", SO: "O", SW: "W", NW: "N", NO: "N" })[ri] || ""; }
  _rbhN(w, H = this._rbHaus()) { const r = this._rbhRi(w, H.schraeg); return this.constructor.RB_RI.find((x) => x[0] === r)[1]; }
  _rbhLang(H, w) { return w === "S" || w === "N" ? H.breit : H.tief; }
  /* Übliche Maße: Name, Breite, Höhe, Unterkante über dem Boden der Etage */
  _rbhAr(t) { return t.typ === "senk" ? ["Senkrechtmarkise", 2, 2.2, 0.1] : this.constructor.RBH_ART[t.art]; }
  _rbhB(t) { return t.b || this._rbhAr(t)[1]; }
  _rbhH(t) { return t.h || this._rbhAr(t)[2]; }
  _rbhNam(t) { return t.art === "tuer" && t.et ? "Balkontür" : t.fb ? "Französischer Balkon" : t.typ ? this.constructor.RBH_MK[t.typ] : this._rbhAr(t)[0]; }
  _rbhBod(t) { return !["fenster", "breit", "klein"].includes(t.art) && !(t.typ === "senk" && !t.an); }   /* steht auf dem Boden der Etage, eine eigene Unterkante gibt es dort nicht */
  /* Nur Teile derselben Ebene stören einander */
  _rbhEb(t) { return t.typ === "senk" ? "senk" : ["markise", "balkon", "ueberdachung"].includes(t.art) ? t.art : ""; }
  _rbhEl(H, t) { return t.an ? H.teile.find((y) => y.id === t.an && y.art === "ueberdachung") : null; }
  _rbhVorn(d) { const ti = d.ti || 3; return this._rbhH(d) - Math.min(0.35, ti * 0.1); }   /* Höhe der Überdachung an der vorderen Kante */
  /* Was an einer Überdachung hängt, geht mit ihr mit oder fällt mit ihr weg */
  _rbhAnh(H) { H.teile = H.teile.filter((t) => { if (!t.an) return true; const d = this._rbhEl(H, t); if (d) { t.w = d.w; t.et = 0; } return !!d; }); }
  _rbhPlatz(H, d) { return ["dach", "vorn", "links", "rechts"].filter((o) => !H.teile.some((t) => t.an === d.id && (t.wo || "dach") === o)); }
  /* Fläche über und an einer Wand in Metern: Länge, Traufe, First, Lauf der Schräge und halbe Breite oben */
  _rbhFl(H, w) {
    const la = w === "S" || w === "N", ns = H.first === "NS", L = ns ? H.tief : H.breit, T = ns ? H.breit : H.tief, W = this._rbhLang(H, w), schr = this._rbhSchr(H, w), haupt = la !== ns, fh = H.dach === "flach" ? 0.35 : H.dach === "pult" ? T * 0.26 : T / 2 * (H.dach === "walm" ? 0.62 : 0.78);
    const lauf = H.dach === "pult" ? T : haupt ? T / 2 : Math.min(L, T) / 2, re = w === "O" || w === "N", hoch = H.dach === "pult" && !schr && haupt;
    return { W, wh: H.etagen * 2.75, fh, schr, hoch, re, lauf, sin: fh / Math.hypot(lauf, fh), ob: H.dach !== "walm" ? W / 2 : haupt ? Math.max(0, (L - T) / 2) : 0, dach: H.dach !== "flach",
      linie: (x) => (hoch ? fh : H.dach === "pult" ? fh * (re ? x / W : 1 - x / W) : fh * (1 - Math.abs(x - W / 2) / (W / 2))) };
  }
  /* Wo sitzt ein Teil? Alles in Metern, von außen gesehen: links, rechts, Unter- und Oberkante über dem Erdboden. Auch das 3D-Bild rechnet damit. */
  _rbhR(H, t) {
    const d = this._rbhEl(H, t); if (d) { const R = this._rbhR(H, d), v = this._rbhVorn(d), s = t.wo === "links" ? [R.l - 0.1, R.l + 0.14] : t.wo === "rechts" ? [R.r - 0.14, R.r + 0.1] : [R.l + 0.12, R.r - 0.12], [u, o] = t.typ === "senk" ? [t.wo === "vorn" ? v - 0.75 : 0.2, v - 0.12] : t.typ === "auf" ? [v + 0.06, R.o + 0.12] : [v - 0.1, v + 0.06]; return { c: (s[0] + s[1]) / 2, l: s[0], r: s[1], u, o, ort: "wand", F: R.F }; }
    const F = this._rbhFl(H, t.w), b = this._rbhB(t), c = t.x / 100 * F.W, im = t.et >= H.etagen && F.dach, ort = !im ? "wand" : !F.schr ? "giebel" : t.gaube ? "gaube" : "dach", h = this._rbhH(t) * (ort === "dach" ? F.sin : 1);
    const y = t.y != null ? t.y : ort === "gaube" ? 0.35 : ort === "dach" ? Math.max(0.2, F.fh * 0.42 - h / 2) : ort === "giebel" && !this._rbhBod(t) ? Math.max(0.2, Math.min(1.1, F.fh * 0.36) - h / 2) : this._rbhAr(t)[3], u = t.et * 2.75 + y;
    return { c, l: c - b / 2, r: c + b / 2, u, o: u + h, ort, F };
  }
  /* Unterste und oberste Etage, die für ein Teil geht. Auf der Schräge brauchen alle außer kleinen Fenstern eine Gaube. */
  _rbhEt(H, t) {
    const F = this._rbhFl(H, t.w); if (["haustuer", "garage", "ueberdachung"].includes(t.art) || t.an) return [0, 0];
    return [t.art === "balkon" ? 1 : 0, F.dach && (["fenster", "klein", "breit", "bodentief", "tuer"].includes(t.art) || (!F.schr && ["schiebe", "balkon"].includes(t.art))) ? H.etagen : H.etagen - 1];
  }
  _rbhNorm(H, t) { const s = t.et >= H.etagen && this._rbhFl(H, t.w).schr; if (!s) delete t.gaube; else if (!["fenster", "klein"].includes(t.art)) t.gaube = true; if (this._rbhBod(t)) delete t.y; if (t.art !== "bodentief") delete t.fb; if (!["balkon", "ueberdachung"].includes(t.art)) delete t.ti; if (t.art !== "balkon" && !t.fb) delete t.gel; if (t.art !== "ueberdachung") delete t.dicht; if (t.art !== "markise") { delete t.typ; delete t.an; delete t.wo; } else if (t.typ !== "senk") { delete t.wo; if (!t.an) delete t.typ; } return t; }
  /* Liegt das Teil ganz auf der Fläche und auf nichts anderem? Markisen und Balkone stören nur ihresgleichen. g = Abstand zum Nachbarn */
  _rbhPasst(H, t, g = 0.05) {
    if (t.an) return !!this._rbhEl(H, t) && !H.teile.some((y) => y.id !== t.id && y.an === t.an && (y.wo || "dach") === (t.wo || "dach"));
    const R = this._rbhR(H, t), F = R.F, m = F.W / 2, z = 0.001, [lo, hi] = this._rbhEt(H, t), eb = this._rbhEb(t), halb = (y) => m + (F.ob - m) * y / F.fh, ra = Math.abs(R.c - m) + (R.r - R.l) / 2; if (t.et < lo || t.et > hi) return false;
    if (eb) { if (R.l < -z || R.r > F.W + z || (eb === "senk" && (R.u < -z || R.o > F.wh + z))) return false; }
    else if (R.l < 0.1 - z || R.r > F.W - 0.1 + z || R.u < -z) return false;
    else if (R.ort === "wand") { if (R.o > F.wh + z) return false; }
    else if (R.ort === "giebel") { if (R.u < F.wh - z || Math.min(F.linie(R.l), F.linie(R.r)) < R.o - F.wh + 0.15) return false; }
    else if (R.u < F.wh + 0.15 - z || R.o + (R.ort === "gaube" ? 0.3 : 0.2) > F.wh + F.fh || ra + 0.25 > halb((R.ort === "gaube" ? R.u : R.o) - F.wh)) return false;
    return H.teile.every((y) => { if (y.id === t.id || y.w !== t.w || y.an || this._rbhEb(y) !== eb) return true; const Q = this._rbhR(H, y); return Q.r + g <= R.l + z || Q.l >= R.r + g - z || Q.o + g <= R.u + z || Q.u >= R.o + g - z; });
  }
  /* Zeigt diese Wand auf eine Dachschräge? Sonst liegt über ihr der Giebel. */
  _rbhSchr(H, w) { const l = w === "S" || w === "N", ns = H.first === "NS"; return H.dach === "walm" || (H.dach === "sattel" && l !== ns) || (H.dach === "pult" && w === (ns ? "O" : "S")); }
  /* Ohne eigenes Haus: ein Musterhaus, in dem die Rollläden gleichmäßig auf ihrer Seite sitzen */
  _rbHaus() {
    const D = this._rbD; if (D.cfg.haus) return D.cfg.haus;
    const M = this._mkL(D), k = JSON.stringify([D.laeden.map((x) => [x.e, x.richtung || x.seite, x.tuer]), M.map((m) => [m.e, m.seite])]); if (this._rbhK === k) return this._rbhA;
    const ri = [...D.laeden.map((x) => x.richtung || x.seite), ...M.map((m) => m.seite)].filter(Boolean), H = { dach: "sattel", first: "OW", etagen: 1, breit: 11, tief: 9, schraeg: ri.filter((r) => r.length === 2).length > ri.length / 2, wand: "weiss", ziegel: "rot", teile: [] };
    const je = { O: [], S: [], W: [], N: [] }; D.laeden.forEach((x) => { const w = this._rbhVon(x.richtung || x.seite, H.schraeg); if (w) je[w].push({ art: x.tuer ? "tuer" : "fenster", e: x.e }); });
    const tw = ["N", "O", "W", "S"].reduce((a, b) => (je[b].length < je[a].length ? b : a)); je[tw].splice(Math.floor(je[tw].length / 2), 0, { art: "haustuer", e: "" });
    let n = 0;
    Object.keys(je).forEach((w) => {
      const W = this._rbhLang(H, w), R = []; je[w].sort((a, b) => (b.art !== "fenster") - (a.art !== "fenster")).forEach((t) => { let r = R.findIndex((z) => z.reduce((s, y) => s + this._rbhB(y) + 0.5, 0) + this._rbhB(t) + 0.5 <= W); if (r < 0) { R.push([]); r = R.length - 1; } R[r].push(t); });
      R.slice(0, 3).forEach((z, et) => { if (z.length > 2 && z[0].art !== "fenster") z.splice(1, 0, z.shift()); const s = (W - z.reduce((a, y) => a + this._rbhB(y), 0)) / (z.length + 1); let x = 0; z.forEach((t) => { const b = this._rbhB(t); x += s; H.teile.push({ id: `a${n++}`, art: t.art, w, et, x: Math.round((x + b / 2) / W * 1000) / 10, b: 0, e: t.e }); x += b; }); H.etagen = Math.max(H.etagen, et + 1); });
    });
    M.slice(0, 4).forEach((m) => { const w = this._rbhVon(m.seite, H.schraeg); if (w) { const t = { id: `a${n++}`, art: "markise", w, et: 0, x: 50, b: 3.5, e: m.e }, x = this._rbhFrei(H, t, 50); if (x != null) { t.x = x; H.teile.push(t); } } });
    this._rbhK = k; this._rbhA = H; return H;
  }
  /* An welcher Wand sitzt dieser Rollladen? */
  _rbhWo(x) { const H = this._rbHaus(), t = H.teile.find((y) => y.e === x.e); return t ? t.w : this._rbD.cfg.haus ? "" : this._rbhVon(x.richtung || x.seite, H.schraeg); }
  _rbhSonne(D, w) { const H = this._rbHaus(); return (H.schraeg && D.sonne.richt ? D.sonne.richt[this._rbhRi(w, true)] : D.sonne.seiten[w]) || []; }
  _rbhSpaet(D, s) { const Z = this._rbhSonne(D, s), j = Date.now() / 1000, z = Z.find((x) => x[1] > j); return !Z.length ? "heute keine Sonne" : !z ? "heute keine Sonne mehr" : z[0] <= j ? `Sonne bis ${this._rbUhr(z[1])}` : `Sonne ab ${this._rbUhr(z[0])}`; }
  /* Die Teile mit Namen und Stellung, so wie das 3D-Bild sie braucht */
  _rbhTeile(H, wahl, nurName) {
    const D = this._rbD; return H.teile.map((t) => { const mk = t.art === "markise", x = t.e ? (mk ? this._mkL(D) : D.laeden).find((y) => y.e === t.e) : null;
      const R = this._rbhR(H, t), d = this._rbhEl(H, t) || t, D3 = d === t ? R : this._rbhR(H, d); return { id: t.id, art: t.art, w: t.w, b: this._rbhB(d), h: this._rbhH(d), c: D3.c - R.F.W / 2, u: D3.u, typ: t.typ || "", wo: t.an ? t.wo || "dach" : "", vorn: d.art === "ueberdachung" ? this._rbhVorn(d) : 0, dicht: !!t.dicht, ort: R.ort, boden: this._rbhBod(t), fb: !!t.fb, glas: t.gel === "glas", ti: d.ti || (d.art === "ueberdachung" ? 3 : 1.4), name: x ? x.name : t.e && nurName ? this._rbInfo(t.e).name : "", zu: x ? (mk ? x.pos : x.zu) : mk && nurName ? 100 : 0, lad: !!t.e && !mk, an: t.id === wahl, offen: !!(x && x.offen) }; });
  }
  _rbhBau(H) { return { dach: H.dach, first: H.first, etagen: H.etagen, breit: H.breit, tief: H.tief, schraeg: H.schraeg, wand: H.wand, ziegel: H.ziegel }; }
  _rbhTipp(d) { this._rbSe = d.s; this._rbWa = d.id || ""; this._rbE = null; this._render(); }

  /* ---- Mond: Nach Sonnenuntergang zählt sein Bogen, der gerade läuft oder in dieser Nacht noch kommt. Gerechnet für den Ort in beschattung_logic.py. */
  _rbhNacht(t = this._rbZeit()) { const B = this._rbD.sonne.bogen, i = Math.max(1, B.findIndex((b) => b[0] >= t)), a = B[i - 1], b = B[i] || a; return a[1] + (b[0] > a[0] ? (b[1] - a[1]) * Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0) < -0.8; }
  _rbhMond(t = this._rbZeit()) {
    const M = this._rbD.mond; if (!M || !M.bahn || !M.bahn.length) return null; const B = M.bahn, G = -0.8, Q = []; let z = null;
    B.forEach((b, i) => { if (b[1] > G) { if (!z) { const v = B[i - 1]; z = { bahn: [], auf: v ? Math.round(v[0] + (G - v[1]) / (b[1] - v[1]) * (b[0] - v[0])) : 0, unter: 0 }; Q.push(z); } z.bahn.push(b); } else if (z) { const v = B[i - 1]; z.unter = Math.round(v[0] + (v[1] - G) / (v[1] - b[1]) * (b[0] - v[0])); z = null; } });
    const S = this._rbD.sonne.bogen, h = (S.find((b) => b[1] > G) || S[0])[0], ende = t < h ? h : h + 86400, x = Q.find((q) => (q.unter || Infinity) >= t && (q.auf || 0) < ende), n = B.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a)), al = n[3], p = Math.round((1 - Math.cos(al * Math.PI / 180)) * 50);
    const nah = (g, w = 6.5) => Math.abs((al - g + 540) % 360 - 180) < w, name = nah(0, 12) ? "Neumond" : nah(180, 12) ? "Vollmond" : nah(90) ? "Zunehmender Halbmond" : nah(270) ? "Abnehmender Halbmond" : al < 90 ? "Zunehmende Sichel" : al < 180 ? "Zunehmender Mond" : al < 270 ? "Abnehmender Mond" : "Abnehmende Sichel";
    return { bogen: x || null, da: !!x && (x.auf || 0) <= t, alter: al, prozent: p, name, breite: M.breite };
  }
  /* Kleine Mondscheibe: zunehmend ist rechts hell, südlich des Äquators links */
  _rbhMondBild(m, g = 22) {
    const c = Math.cos(m.alter * Math.PI / 180), re = (m.alter < 180) === (m.breite >= 0), w = Math.abs(c * 10).toFixed(2), d = `M12 2A10 10 0 0 1 12 22A${w} 10 0 0 ${c > 0 ? 0 : 1} 12 2Z`;
    return `<svg class="rbmo" width="${g}" height="${g}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#33415a"/><path d="${d}" fill="#f5efdc"${re ? "" : ` transform="matrix(-1 0 0 1 24 0)"`}/><circle cx="12" cy="12" r="10" fill="none" stroke="#94a3b8"/></svg>`;
  }
  _rbhMondZeit(m) {
    if (m.name === "Neumond") return "nicht zu sehen"; const b = m.bogen; if (!b) return "heute Nacht nicht zu sehen";
    return m.da ? (b.unter ? `geht um ${this._rbUhr(b.unter)} Uhr unter` : "geht heute nicht unter") : `geht um ${this._rbUhr(b.auf)} Uhr auf`;
  }
  _rbhNachtLage() { const n = this._rbhNacht(), m = n ? this._rbhMond() : null; return { nacht: n, mond: m && m.bogen ? { bahn: m.bogen.bahn, breite: m.breite } : null }; }
  _rbhLeg() {
    const m = this._rbhNacht() && this._rbhMond(); if (!m) return `<span><i aria-hidden="true"></i>Sonne scheint auf diese Seite</span><span><i class="p" aria-hidden="true"></i>Sonnenbahn heute</span>`;
    return `<span>${this._rbhMondBild(m)}<b>${m.name}</b></span><span>${m.prozent} % beleuchtet</span><span>${this._rbhMondZeit(m)}</span>`;
  }
  _rbhSatz(D) { const m = this._rbhNacht() && this._rbhMond(), Z = this._rbhSonne(D, this._rbS()); return m ? `${m.name}, ${m.prozent} % beleuchtet, ${this._rbhMondZeit(m)}` : Z.length ? `Sonne auf dieser Seite: ${Z.map((z) => `${this._rbUhr(z[0])} bis ${this._rbUhr(z[1])}`).join(", ")} Uhr` : "Heute scheint keine Sonne auf diese Seite"; }

  /* ---- Reiter „Haus“ */
  _rbhSeg(act, an, H) { return `<div class="rasg" role="group" aria-label="Seite des Hauses">${["O", "S", "W", "N"].map((k) => `<button class="${k === an ? "on" : ""}" aria-pressed="${k === an}" data-act="${act}" data-k="${k}">${this._rbhN(k, H).replace(/en$/, "")}</button>`).join("")}</div>`; }
  _rbhLeiste(D, adm) {
    const H = this._rbHaus(), t = H.teile.find((x) => x.id === this._rbWa), sag = (a) => `<div class="rbwl leer"><span>${a}</span></div>`;
    if (!t) return D.laeden.length || this._mkL(D).length ? sag("Tippe am Haus ein Fenster an, um es zu fahren.") : "";
    const mk = t.art === "markise", x = t.e ? (mk ? this._mkL(D) : D.laeden).find((y) => y.e === t.e) : null, A = this._rbhNam(t);
    if (!x) return `<div class="rbwl"><span><b>${A}</b><small>${mk ? "Noch keine Markise zugeordnet" : ["haustuer", "garage", "ueberdachung"].includes(t.art) ? "Wird hier nicht gefahren" : "Ohne Rollladen"}</small></span>${adm ? `<button class="pillbtn" data-act="n2rbxo" data-k="${esc(t.id)}">Ändern</button>` : ""}</div>`;
    const E = this._rbE && this._rbE.e === x.e ? this._rbE : null;
    return `<div class="rbwl"><span><b>${esc(x.name)}</b><small>${x.da ? (mk ? this._mkSt(x.pos, x) : this._rbSt(x.zu)) : "nicht erreichbar"}${!mk && this._rbWas(x, true) ? `, ${esc(this._rbWas(x, true))}` : ""}</small></span>${mk ? this._mkKnoepfe(x) : x.probe || !adm ? this._rbKn(x) : `<div class="rbks"><button class="rbk on" style="grid-column:1/-1" data-act="n2rbpr" data-k="${esc(x.e)}">Fahrprobe starten</button></div>`}${E ? this._rbHin(esc(E.text), E.trotz ? "warn" : "rot", E.trotz ? `<button class="n2pek" data-act="n2rbt">Trotzdem fahren</button>` : "") : ""}</div>`;
  }
  _rbhRegler(D) { const t = this._rbZeit(), max = Math.round((D.sonne.bogen[D.sonne.bogen.length - 1][0] - this._rbT0()) / 60); return `<div class="rbr"><input type="range" min="0" max="${max}" step="5" value="${Math.round((t - this._rbT0()) / 60)}" data-rbz aria-label="Uhrzeit"><output>${this._rbUhr(t)}</output>${this._rbMin != null ? `<button class="lnk" data-act="n2rbj">Jetzt</button>` : ""}</div>`; }
  _rbhSeite(D, adm, kopf, satz, alle, nicht) {
    const L = D.laeden, M = this._mkL(D), s = this._rbS(), H = this._rbHaus(), hat = L.length || M.length;
    const grp = (w) => { const G = L.filter((x) => this._rbhWo(x) === w), K = M.filter((m) => this._rbhWo(m) === w); return { n: G.length + K.length, h: `<div class="rbs"><b>${w ? this._rbhN(w) : "Noch ohne Platz am Haus"}</b><span>${w ? this._rbhSpaet(D, w) : adm ? `<button class="lnk" data-act="n2rbxo">Platz geben ›</button>` : ""}</span></div>${G.length + K.length ? `<div class="rbg">${G.map((x) => this._rbKarte(x)).join("")}${K.map((m) => this._mkKarte(m, D)).join("")}</div>` : `<p class="btp">Auf dieser Seite ist kein Rollladen.</p>`}` }; };
    const da = this._rbAlS ? this._rbReihe().map(grp).filter((g) => g.n) : [grp(s)], ohne = grp("");
    return `<section class="card rbhh"><div class="rbhk">${hat ? this._rbhSeg("n2rbs", s) : `<div><h2>${esc(kopf)}</h2><p>${esc(satz)}</p></div>`}${alle}</div>${nicht}${hat ? `
      <div class="rbhr"><div class="rbszp" data-rbsz><div class="lade">Das Haus wird geladen …</div></div>${adm ? `<button class="pillbtn" data-act="n2rbxo">${ic("home", 17)}Haus einrichten</button>` : ""}</div>${this._rbhLeiste(D, adm)}
      ${!D.cfg.haus && adm ? this._rbHin("Das ist noch ein Musterhaus. Stell dein Dach und deine Fenster ein, dann sitzt jeder Rollladen dort, wo er wirklich ist.", "", `<button class="n2pek" data-act="n2rbxo">Haus einrichten</button>`) : ""}
      ${this._rbhRegler(D)}<div class="rbl" data-rbhm>${this._rbhLeg()}</div>` : ""}</section>
      ${hat ? `<section class="card">${da.map((g) => g.h).join("")}${ohne.n ? ohne.h : ""}${this._rbAlS || L.length + M.length > da[0].n + ohne.n ? `<button class="lnk rbal" data-act="n2rbal">${this._rbAlS ? `Nur ${this._rbhN(s)} zeigen` : `Alle ${L.length + M.length} zeigen`} ›</button>` : ""}</section>` : ""}`;
  }

  /* ---- Haus einrichten */
  _rbhAuf(id = "") {
    if (!this._rbB) this._rbOeffne(); const B = this._rbB; if (!B) return; if (!B.f.haus) { B.f.haus = JSON.parse(JSON.stringify(this._rbHaus())); B.neu = true; }
    const t = id && B.f.haus.teile.find((x) => x.id === id); Object.assign(B, { art: "haus", hw: t ? t.w : B.neu && !id ? "form" : this._rbS(), ht: t ? id : "", fehler: "" }); this._rbNeu();
  }
  /* Nächster freier Platz in derselben Höhe, sonst null */
  _rbhFrei(H, t, x, g) {
    if (t.an) return this._rbhPasst(H, t) ? t.x : null;
    const W = this._rbhLang(H, t.w), b = this._rbhB(t), lo = (this._rbhEb(t) ? 0 : 0.1) + b / 2, z = Math.max(lo, Math.min(W - lo, x / 100 * W)), k = { ...t }; if (lo > W - lo + 0.001) return null;
    if (Math.abs(z - x / 100 * W) < 0.001) { k.x = x; if (this._rbhPasst(H, k, g)) return x; }
    for (let d = 0; d <= W; d += 0.05) for (const m of [z - d, z + d]) { k.x = Math.round(m / W * 1e4) / 100; if (this._rbhPasst(H, k, g)) return k.x; } return null;
  }
  /* Setzt das Teil so nah wie möglich an x. Im Dach darf ein Fenster dafür kleiner werden. */
  _rbhSetz(H, t, x, g) {
    this._rbhNorm(H, t); let p = this._rbhFrei(H, t, x, g); if (p != null) { t.x = p; return true; } if (t.et < H.etagen || this._rbhBod(t)) return false;
    const h = t.h, y = t.y; t.y = 0.2; for (let n = this._rbhH(t); n >= 0.5; n -= 0.1) { t.h = Math.round(n * 100) / 100; p = this._rbhFrei(H, t, x, g); if (p != null) { t.x = p; return true; } }
    if (h == null) delete t.h; else t.h = h; if (y == null) delete t.y; else t.y = y; return false;
  }
  /* Unterkante auf u Meter über dem Erdboden: Etage und Höhe darin. Was auf dem Boden steht, rastet auf der nächsten Etage ein. */
  _rbhHoehe(H, t, u) {
    const [lo, hi] = this._rbhEt(H, t), bod = this._rbhBod(t), wh = H.etagen * 2.75, q = bod ? Math.round((u - this._rbhAr(t)[3]) / 2.75) : Math.floor((u + this._rbhH(t) / 2) / 2.75);
    t.et = Math.max(lo, Math.min(hi, q)); this._rbhNorm(H, t); if (bod) return; const R = this._rbhR(H, t), h = R.o - R.u, im = t.et >= H.etagen;
    t.y = Math.round(Math.max(im ? R.ort === "giebel" ? 0.05 : 0.15 : 0, im ? u - wh : Math.min(u, wh - h) - t.et * 2.75) * 100) / 100;
  }
  /* Markise an eine Überdachung setzen: wo = dach, vorn, links oder rechts */
  _rbhAn(d, typ, wo, e = "") {
    const B = this._rbB, H = B.f.haus, frei = this._rbhPlatz(H, d); if (H.teile.length >= 60) { B.fehler = "Mehr als 60 Teile gehen nicht."; return; } if (typ === "senk" && !frei.includes(wo)) wo = frei.find((o) => o !== "dach"); if (!wo || !frei.includes(wo)) { B.fehler = typ === "senk" ? "Vorn, links und rechts hängt schon eine Senkrechtmarkise." : "Auf oder unter dem Dach ist schon eine Markise."; return; }
    const id = `t${(Date.now() % 1e8).toString(36)}${H.teile.length}`.slice(0, 12); H.teile.push({ id, art: "markise", w: d.w, et: 0, x: 50, b: typ === "senk" ? 2 : 3.5, e, typ, an: d.id, ...(typ === "senk" ? { wo } : {}) }); B.ht = id; B.hw = d.w;
  }
  _rbhNeu(k, e = "", vorb = null) {
    const B = this._rbB, H = B.f.haus, senk = k === "senk", art = k === "franz" ? "bodentief" : senk ? "markise" : k, w = B.hw === "form" ? "S" : B.hw, id = `t${(Date.now() % 1e8).toString(36)}${H.teile.length}`.slice(0, 12); if (H.teile.length >= 60) { B.fehler = "Mehr als 60 Teile gehen nicht."; return; }
    const v0 = H.teile.find((x) => x.id === B.ht && x.w === w), v = v0 && v0.an ? this._rbhEl(H, v0) : v0; if (senk && !vorb && v && v.art === "ueberdachung") { this._rbhAn(v, "senk", "vorn", e); return; }
    const um = senk && !vorb && v && ["fenster", "breit", "klein", "bodentief", "tuer", "schiebe"].includes(v.art) && v.et < H.etagen ? { b: Math.min(7, Math.round((this._rbhB(v) + 0.2) * 100) / 100), h: Math.round((this._rbhH(v) + 0.15) * 100) / 100, y: Math.max(0, Math.round((this._rbhR(H, v).u - v.et * 2.75 - 0.05) * 100) / 100) } : null;   /* genau vor das gewählte Fenster */
    const n = { ...(vorb || { b: { markise: senk ? 2 : 3.5, ueberdachung: 4, balkon: v && !this._rbhEb(v) ? Math.max(3, Math.round((this._rbhB(v) + 1.2) * 10) / 10) : 3 }[art] || 0, ...(k === "franz" ? { fb: true } : {}), ...(art === "balkon" ? { ti: 1.4 } : art === "ueberdachung" ? { ti: 3 } : {}), ...(senk ? { typ: "senk", ...(um || {}) } : {}) }), id, art, w, et: 0, x: 50, e }, [lo, hi] = this._rbhEt(H, n);
    if (lo > hi) { B.fehler = "Ein Balkon braucht eine Etage über dem Erdgeschoss oder einen Giebel."; return; }
    for (const g of [0.28, 0.05]) for (const et of [...new Set([v ? v.et : k === "franz" ? 1 : 0, lo, 0, 1, 2, 3])].filter((q) => q >= lo && q <= hi)) { const t = { ...n, et }; if (this._rbhSetz(H, t, v ? v.x : 50, g)) { H.teile.push(t); B.ht = id; B.hw = w; return; } }
    B.fehler = "Auf dieser Seite ist kein Platz mehr. Verschieb oder lösche zuerst etwas.";
  }
  /* Passt nach einer Änderung an Form oder Größe noch alles? Was keinen Platz mehr hat, fällt weg und wird genannt. */
  _rbhRichten(H, imDach) {
    const alt = H.teile; let weg = 0, um = 0; H.teile = [];
    alt.sort((a, b) => !!a.an - !!b.an).forEach((t) => { if (t.an) { if (this._rbhEl(H, t)) H.teile.push(t); else weg++; return; } const a = t.et, [lo, hi] = this._rbhEt(H, t); if (lo > hi) { weg++; return; } if (t.et > hi || t.et >= H.etagen && imDach) delete t.y; t.et = Math.max(lo, Math.min(hi, t.et)); let ok = this._rbhSetz(H, t, t.x); for (let et = lo; !ok && et <= hi; et++) { t.et = et; ok = this._rbhSetz(H, t, t.x); } if (!ok) { weg++; return; } if (t.et !== a) um++; H.teile.push(t); });
    return [um ? `${um === 1 ? "Ein Teil sitzt" : `${um} Teile sitzen`} jetzt auf einer anderen Etage.` : "", weg ? `${weg === 1 ? "Ein Teil hat" : `${weg} Teile haben`} keinen Platz mehr und ${weg === 1 ? "ist" : "sind"} weggefallen.` : ""].filter(Boolean).join(" ");
  }
  _rbhFeld(d, v) {
    const B = this._rbB, H = B.f.haus, t = H.teile.find((x) => x.id === B.ht), k = d.rbhs; B.fehler = "";
    if (d.rbhf) { H[d.rbhf] = Math.max(5, Math.min(25, Math.round((+String(v).replace(",", ".") || 10) * 10) / 10)); B.fehler = this._rbhRichten(H); }
    else if (t && k === "e") { H.teile.forEach((y) => { if (y.e === v) y.e = ""; }); t.e = v; }
    else if (t) {
      const n = { ...t }, W = this._rbhLang(H, t.w), R = this._rbhR(H, t), m = +String(v).replace(",", ".") / 100, zahl = ["l", "b", "h", "y", "ti"].includes(k); if (zahl && (v === "" || !isFinite(m))) { this._rbNeu(); return; }
      const ueb = t.art === "ueberdachung", G = { b: t.typ === "senk" ? [0.5, 7] : t.art === "markise" ? [1.5, 7] : t.art === "balkon" || ueb ? [1, 25] : [0.3, 8], h: ueb ? [2, 3.5] : [0.3, 6], y: [0, 8], ti: ueb ? [1, 6] : [0.5, 4] }[k], z = G ? Math.max(G[0], Math.min(G[1], m)) : m; let ok;
      if (k === "l") { n.x = Math.round((z + this._rbhB(t) / 2) / W * 1e4) / 100; ok = this._rbhPasst(H, n); }
      else if (k === "b") { n.b = z; n.x = Math.round((R.l + z / 2) / W * 1e4) / 100; ok = this._rbhPasst(H, n) || this._rbhSetz(H, n, n.x); }
      else if (k === "h" || k === "y") { n[k] = z; if (k === "h" && n.y == null && !this._rbhBod(n)) n.y = Math.round((R.u - t.et * 2.75) * 100) / 100; ok = this._rbhPasst(H, n); }
      else if (k === "ti") { n.ti = z; ok = true; }
      else if (k === "davor") { n.fb = v !== ""; if (!n.fb) delete n.fb; if (v === "glas") n.gel = "glas"; else delete n.gel; ok = true; }
      else if (k === "gel") { if (v === "glas") n.gel = v; else delete n.gel; ok = true; }
      else if (k === "dicht") { if (v) n.dicht = true; else delete n.dicht; ok = true; }
      else if (k === "typ") {
        const [y, a, o] = v.split("|"); ["typ", "an", "wo", "h", "y"].forEach((q) => delete n[q]); n.b = y === "senk" ? 2 : 3.5; if (y) n.typ = y; if (a) { n.an = a; n.x = 50; n.et = 0; if (y === "senk") n.wo = o; } else if (t.an) n.x = this._rbhEl(H, t).x;
        ok = this._rbhSetz(H, n, n.x);
      }
      else if (k === "gaube") { delete n.y; delete n.h; if (v) n.gaube = true; else delete n.gaube; ok = this._rbhSetz(H, n, n.x); }
      else {
        if (k === "art") { const eb = (a) => (a === "markise" ? 1 : ["haustuer", "garage", "balkon", "ueberdachung"].includes(a) ? 2 : 0); if (eb(v) !== eb(t.art) || eb(v) === 2) n.e = ""; n.art = v; n.b = { markise: 3.5, balkon: 3, ueberdachung: 4 }[v] || 0; ["h", "y", "typ", "an", "wo", "ti"].forEach((q) => delete n[q]); if (v === "balkon") n.ti = 1.4; if (v === "ueberdachung") n.ti = 3; }
        else { if (k === "w") n.w = v; else n.et = +v; if (n.et >= H.etagen || t.et >= H.etagen) { delete n.y; delete n.gaube; } }
        const [lo, hi] = this._rbhEt(H, n); n.et = Math.max(lo, Math.min(hi, n.et)); ok = lo <= hi && this._rbhSetz(H, n, n.x);
      }
      if (!ok) B.fehler = zahl ? "So passt es nicht: Dort ist schon etwas, oder die Wand ist zu Ende." : "Dort ist kein Platz.";
      else { this._rbhNorm(H, n); H.teile[H.teile.indexOf(t)] = n; this._rbhAnh(H); if (k === "w") B.hw = v; }
    }
    this._rbNeu();
  }
  /* Wand von außen: Fenster ziehen, antippen */
  _rbhWand(H, w, wahl) {
    const S = 40, EB = 2.75, F = this._rbhFl(H, w), { W, wh, schr, re, hoch, ob } = F, dh = F.fh;
    const X = (m) => (m + 0.7) * S, Y = (m) => (wh + dh + 0.35 - m) * S, br = (W + 1.4) * S, ho = (wh + dh + 1.05) * S, f = (L, k) => L.find((x) => x[0] === k)[2], wa = f(this.constructor.RBH_WAND, H.wand), zi = f(this.constructor.RBH_ZIEGEL, H.ziegel), P = (L) => L.map(([a, b]) => `${X(a).toFixed(0)},${Y(b).toFixed(0)}`).join(" ");
    /* von außen gesehen liegt die hohe Seite des Pultdachs bei Ost und Nord rechts, sonst links */
    const dachB = H.dach === "flach" ? `<polygon points="${P([[-0.15, wh], [W + 0.15, wh], [W + 0.15, wh + dh], [-0.15, wh + dh]])}" fill="#8b929c"/>` : schr ? `<polygon points="${P([[-0.45, wh - 0.1], [W + 0.45, wh - 0.1], [W / 2 + ob + (H.dach === "walm" ? 0 : 0.45), wh + dh], [W / 2 - ob - (H.dach === "walm" ? 0 : 0.45), wh + dh]])}" fill="${zi}"/>`
      : H.dach === "pult" ? `<polygon points="${P(hoch ? [[0, wh], [W, wh], [W, wh + dh], [0, wh + dh]] : re ? [[0, wh], [W, wh], [W, wh + dh]] : [[0, wh], [W, wh], [0, wh + dh]])}" fill="${wa}"/><polyline points="${P(hoch ? [[-0.4, wh + dh], [W + 0.4, wh + dh]] : re ? [[-0.4, wh], [W + 0.4, wh + dh]] : [[-0.4, wh + dh], [W + 0.4, wh]])}" stroke="${zi}" stroke-width="10" fill="none"/>`
      : `<polygon points="${P([[0, wh], [W, wh], [W / 2, wh + dh]])}" fill="${wa}"/><polyline points="${P([[-0.45, wh - 0.3], [W / 2, wh + dh + 0.05], [W + 0.45, wh - 0.3]])}" stroke="${zi}" stroke-width="10" fill="none"/>`;
    const gel = (x, y, b, h, glas) => (glas ? `<rect x="${x}" y="${y}" width="${b}" height="${h}" fill="#dff1f7" fill-opacity=".62" stroke="#64748b" stroke-width="3"/>` : `<path d="${Array.from({ length: Math.max(2, Math.round(b / 6)) + 1 }, (_, i, A = Math.max(2, Math.round(b / 6))) => `M${(x + i * b / A).toFixed(1)} ${y}v${h}`).join("")}" stroke="#475569" stroke-width="1.8"/><path d="M${x - 2} ${y}h${b + 4}M${x - 2} ${y + h}h${b + 4}" stroke="#334155" stroke-width="4"/>`);
    const teil = (t) => {
      const R = this._rbhR(H, t), b = R.r - R.l, h = R.o - R.u, n = t.e ? this._rbInfo(t.e).name : "", an = t.id === wahl, x = X(R.l), y = Y(R.o), bw = b * S, bh = h * S, tur = t.art === "haustuer" || t.art === "garage", rah = an ? `<rect x="${x - 7}" y="${y - 7}" width="${bw + 14}" height="${bh + 14}" rx="6" fill="none" stroke="#0d9488" stroke-width="5"/>` : "";
      const gr = (inh, name) => `<g data-t="${esc(t.id)}" data-act="n2rbxs" data-k="${esc(t.id)}" tabindex="0" role="button" aria-pressed="${an}" aria-label="${esc(name)}">${inh}</g>`, tuch = (x0, y0, b0, h0, k) => { const m = Math.max(2, Math.round(b0 / 24)); return `<rect x="${x0}" y="${y0}" width="${b0}" height="${h0}" rx="2" fill="#fff7ed"/>${Array.from({ length: m }, (_, i) => `<rect x="${(x0 + i * b0 / m).toFixed(1)}" y="${y0}" width="${(b0 / m / 2).toFixed(1)}" height="${h0}" fill="${k}"/>`).join("")}`; };
      if (t.art === "ueberdachung") {
        const v = this._rbhVorn(t), yv = Y(v), pf = [0, ...(b > 4.5 ? [bw / 2 - 3.5] : []), bw - 7]; return gr(`<rect x="${x}" y="${y}" width="${bw}" height="${yv - y + 18}" fill="transparent"/>${rah}<path d="M${x + 9} ${y}H${x + bw - 9}L${x + bw} ${yv}H${x}z" fill="${t.dicht ? "#8b929c" : "#cfe8f2"}" fill-opacity="${t.dicht ? 1 : 0.75}" stroke="#475569" stroke-width="2"/><rect x="${x - 2}" y="${yv - 1}" width="${bw + 4}" height="8" rx="1.5" fill="#475569"/>${pf.map((p) => `<rect x="${x + p}" y="${yv + 6}" width="7" height="${Y(0) - yv - 6}" fill="#475569"/>`).join("")}`, "Terrassenüberdachung");
      }
      if (t.typ && t.an) return gr(`<rect x="${x - 5}" y="${y - 3}" width="${bw + 10}" height="${bh + 6}" fill="transparent"/>${rah}${t.wo === "links" || t.wo === "rechts" ? `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="2" fill="#0f766e" fill-opacity=".85"/>` : t.typ === "senk" ? `<g opacity=".88">${tuch(x, y, bw, bh, "#0f766e")}</g>` : tuch(x, y, bw, bh, "#ea580c")}`, `${this._rbhNam(t)}${t.wo ? ` ${t.wo}` : ""}${n ? ` ${n}` : ""}`);
      if (t.typ === "senk") return gr(`<rect x="${x - 4}" y="${y - 4}" width="${bw + 8}" height="${bh + 8}" fill="transparent"/>${rah}<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="none" stroke="#475569" stroke-width="3"/><g opacity=".88">${tuch(x, y, bw, bh * 0.4, "#0f766e")}</g><rect x="${x - 3}" y="${y - 4}" width="${bw + 6}" height="8" rx="2" fill="#475569"/>`, `Senkrechtmarkise${n ? ` ${n}` : ""}`);
      if (t.art === "balkon") return `<g data-t="${esc(t.id)}" data-act="n2rbxs" data-k="${esc(t.id)}" tabindex="0" role="button" aria-pressed="${an}" aria-label="Balkon"><rect x="${x}" y="${y}" width="${bw}" height="${bh + 8}" fill="transparent"/>${rah}${gel(x, y, bw, bh, t.gel === "glas")}<rect x="${x - 3}" y="${y + bh - 2}" width="${bw + 6}" height="9" rx="2" fill="#94a3b8"/></g>`;
      return `<g data-t="${esc(t.id)}" data-act="n2rbxs" data-k="${esc(t.id)}" tabindex="0" role="button" aria-pressed="${an}" aria-label="${esc(`${this._rbhNam(t)}${n ? ` ${n}` : ""}`)}"><rect x="${x - 8}" y="${y - 10}" width="${bw + 16}" height="${bh + 30}" fill="transparent"/>${R.ort === "gaube" ? `<path d="M${x - 11} ${y + bh + 8}V${y - 9}H${x + bw + 11}V${y + bh + 8}z" fill="${wa}" stroke="#00000055" stroke-width="2"/><path d="M${x - 20} ${y - 13}h${bw + 40}" stroke="#00000066" stroke-width="13"/><path d="M${x - 19} ${y - 13}h${bw + 38}" stroke="${zi}" stroke-width="9"/>` : ""}${rah}
        ${t.art === "markise" ? `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="#ea580c"/>${Array.from({ length: Math.floor(b * 1.6) }, (_, i) => `<rect x="${x + (i + 0.25) * bw / Math.floor(b * 1.6)}" y="${y}" width="${bw / Math.floor(b * 1.6) / 2}" height="${bh}" fill="#fff7ed"/>`).join("")}` : `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${t.art === "haustuer" ? "#2f6f5e" : t.art === "garage" ? "#d7dbe0" : "#8fbde0"}" stroke="#fff" stroke-width="5"/>${tur || b < 1 ? "" : `<path d="M${x + bw / 2} ${y}v${bh}" stroke="#fff" stroke-width="4"/>`}${t.e ? `<rect x="${x - 2}" y="${y - 4}" width="${bw + 4}" height="${bh * 0.34}" rx="2" fill="#aeb8c4"/><path d="M${x} ${y + bh * 0.08}h${bw}M${x} ${y + bh * 0.19}h${bw}" stroke="#7d8997" stroke-width="2"/>` : ""}${t.fb ? gel(x - 4, y + bh - 36, bw + 8, 36, t.gel === "glas") : ""}`}</g>`;
    };
    /* Namen liegen über allem, sonst verdeckt sie der Balkon */
    const name = (t) => { const n = t.e ? this._rbInfo(t.e).name : "", R = this._rbhR(H, t), bw = (R.r - R.l) * S; if (t.wo === "links" || t.wo === "rechts") return ""; return n ? `<text data-n="${esc(t.id)}" x="${X(R.c)}" y="${Y(R.u) + (this._rbhBod(t) && t.art !== "markise" && t.et ? 24 : 19)}" text-anchor="middle">${esc(n.length * 9.4 > Math.max(bw + 26, 64) ? `${n.slice(0, Math.max(5, Math.floor((bw + 26) / 9.4) - 1))}…` : n)}</text>` : ""; };
    /* Maße des gewählten Teils: Abstand von links und Unterkante über dem Boden der Etage */
    const g = H.teile.find((t) => t.id === wahl && t.w === w), eb = (t) => (t.an ? 4 : t.art === "markise" ? 3 : t.art === "ueberdachung" ? 2 : t.art === "balkon" ? 1 : 0);
    return `<svg class="rbhw" data-rbhw viewBox="0 0 ${br.toFixed(0)} ${ho.toFixed(0)}" role="group" aria-label="${esc(`Wand ${this._rbhN(w, H)}, von außen gesehen`)}"><rect x="0" y="${Y(0)}" width="${br}" height="${0.7 * S}" fill="#7fa36b"/><rect x="${X(0)}" y="${Y(wh)}" width="${W * S}" height="${wh * S}" fill="${wa}"/>${Array.from({ length: H.etagen - 1 }, (_, i) => `<path d="M${X(0)} ${Y((i + 1) * EB)}h${W * S}" stroke="#00000022" stroke-width="2"/>`).join("")}<path d="${Array.from({ length: Math.floor(W + 0.001) + 1 }, (_, i) => `M${X(i)} ${Y(0)}v${i % 5 ? 7 : 13}`).join("")}" stroke="#ffffffcc" stroke-width="2"/>${dachB}${H.teile.filter((t) => t.w === w).sort((a, b) => eb(a) - eb(b)).map(teil).join("")}<g class="nam">${H.teile.filter((t) => t.w === w).map(name).join("")}</g><g class="mass" data-rbhl>${g ? this._rbhMasse(H, g) : ""}</g></svg>`;
  }
  /* Maßlinien und, beim Ziehen, die Hilfslinien Hx und Hy */
  _rbhMasse(H, t, Hx = [], Hy = []) {
    if (t.an) return ""; const S = 40, R = this._rbhR(H, t), F = R.F, X = (m) => ((m + 0.7) * S).toFixed(1), Y = (m) => ((F.wh + F.fh + 0.35 - m) * S).toFixed(1), cm = (m) => `${Math.round(m * 100)}`, my = R.u + (R.o - R.u) * (this._rbhBod(t) ? 0.72 : 0.5), b0 = t.et * 2.75, li = R.l > 0.04, un = !this._rbhBod(t) && R.u - b0 > 0.04;
    return `${Hx.map((m) => `<path class="hl" d="M${X(m)} 0V${Y(0)}"/>`).join("")}${Hy.map((m) => `<path class="hl" d="M${X(0)} ${Y(m)}H${X(F.W)}"/>`).join("")}${li ? `<path d="M${X(0)} ${Y(my)}H${X(R.l)}M${X(0)} ${Y(my + 0.14)}V${Y(my - 0.14)}"/><text x="${X(R.l / 2)}" y="${+Y(my) - 7}" text-anchor="middle">${cm(R.l)}</text>` : ""}${un ? `<path d="M${X(R.c)} ${Y(b0)}V${Y(R.u)}M${X(R.c - 0.14)} ${Y(b0)}H${X(R.c + 0.14)}"/><text x="${+X(R.c) + 7}" y="${+Y((b0 + R.u) / 2) + 6}">${cm(R.u - b0)}</text>` : ""}`;
  }
  _rbBlHaus(B) {
    const H = B.f.haus, C = this.constructor, A = C.RBH_ART, form = B.hw === "form", t = H.teile.find((x) => x.id === B.ht && x.w === B.hw), fe = (n, u, r) => `<div class="rbf2"><span>${n}${u ? `<small>${u}</small>` : ""}</span>${r}</div>`, farb = (L, k, n) => fe(n, "", `<div class="rbhc" role="group" aria-label="${n}">${L.map(([v, l, f]) => `<button data-act="n2rbxf" data-k="${k}|${v}" aria-pressed="${H[k] === v}" aria-label="${l}" title="${l}" style="--f:${f}"></button>`).join("")}</div>`);
    const seg = (k, L, n) => `<div class="rasg" role="group" aria-label="${n}">${L.map(([v, l]) => `<button class="${String(H[k]) === String(v) ? "on" : ""}" aria-pressed="${String(H[k]) === String(v)}" data-act="n2rbxf" data-k="${k}|${v}">${l}</button>`).join("")}</div>`;
    const alle = [...B.f.laeden.map((x) => ({ e: x.e, mk: false })), ...B.f.markisen.map((x) => ({ e: x.e, mk: true }))], ohne = alle.filter((x) => !H.teile.some((y) => y.e === x.e)), nm = (e) => { const y = [...B.f.laeden, ...B.f.markisen].find((z) => z.e === e); return (y && y.name) || this._rbInfo(e).name; };
    let inh;
    if (form) inh = `<h4>Dach</h4><div class="rbhd" role="group" aria-label="Dach">${C.RBH_DACH.map(([k, n, d]) => `<button data-act="n2rbxf" data-k="dach|${k}" aria-pressed="${H.dach === k}"><svg viewBox="0 0 48 34" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join("")}</div>
      <div class="pnfr">${H.dach === "sattel" || H.dach === "walm" ? fe("Der First läuft", "Die Schrägen zeigen zu den anderen beiden Seiten", seg("first", H.schraeg ? [["OW", "Südost–Nordwest"], ["NS", "Nordost–Südwest"]] : [["OW", "Ost–West"], ["NS", "Nord–Süd"]], "Der First läuft")) : H.dach === "pult" ? fe("Das Dach fällt ab nach", "", seg("first", [["OW", this._rbhN("S", H)], ["NS", this._rbhN("O", H)]], "Das Dach fällt ab nach")) : ""}${fe("Etagen ohne Dach", "", seg("etagen", [[1, "1"], [2, "2"], [3, "3"]], "Etagen"))}</div>
      <h4>Lage und Größe</h4><div class="pnfr">${fe("Die Wände zeigen nach", "Schräg heißt: um 45° gedreht", seg("schraeg", [[false, "N, O, S, W"], [true, "NO, SO, SW, NW"]], "Die Wände zeigen nach"))}${fe(`Länge ${this._rbhN("S", H)}seite, in m`.replace("enseite", "seite"), "", `<input type="number" min="5" max="25" step="0.1" data-rbhf="breit" value="${H.breit}" inputmode="decimal" aria-label="Länge der Wand ${this._rbhN("S", H)} in Metern">`)}${fe(`Länge ${this._rbhN("O", H)}seite, in m`.replace("enseite", "seite"), "", `<input type="number" min="5" max="25" step="0.1" data-rbhf="tief" value="${H.tief}" inputmode="decimal" aria-label="Länge der Wand ${this._rbhN("O", H)} in Metern">`)}</div>
      <h4>Farben</h4><div class="pnfr">${farb(C.RBH_WAND, "wand", "Wand")}${farb(C.RBH_ZIEGEL, "ziegel", "Dach")}</div>`;
    else {
      const [unten, oben] = t ? this._rbhEt(H, t) : [0, 0], R = t && this._rbhR(H, t), mz = (n, k, v) => `<label>${n}<span><input type="number" step="1" min="0" data-rbhs="${k}" value="${Math.round(v * 100)}" inputmode="numeric"> cm</span></label>`, stp = B.stp || 0.1, etn = (i) => (i >= H.etagen ? (this._rbhSchr(H, t.w) ? "im Dach" : "im Giebel") : i ? `${i}. Etage` : "Erdgeschoss"), mk = t && t.art === "markise", dv = t && (t.art === "ueberdachung" ? t : this._rbhEl(H, t)), DL = t && t.art === "markise" ? H.teile.filter((y) => y.art === "ueberdachung" && y.w === t.w) : [], fahr = t && !["haustuer", "garage", "balkon", "ueberdachung"].includes(t.art);
      inh = `<div class="rbhwb">${this._rbhWand(H, B.hw, B.ht)}</div>${t ? "" : `<p class="btp mut">Von außen gesehen. Antippen zum Ändern, ziehen zum Verschieben. Beim Ziehen rastet ein Teil an den Kanten der anderen ein.</p>`}
        ${t ? `<div class="pnfr rbhtf"><div class="rbhtk"><b>${esc(t.e ? nm(t.e) : this._rbhNam(t))}</b>${t.an ? "" : `<button class="pillbtn" data-act="n2rbxk">Kopieren</button>`}<button class="pillbtn" data-act="n2rbxd">Entfernen</button></div>
          ${t.an ? "" : `<div class="rbhv"><div class="rbhp" role="group" aria-label="Verschieben">${[["l", "Nach links", "M15 5l-7 7 7 7"], ["h", this._rbhBod(t) ? "Eine Etage höher" : "Höher", "M5 15l7-7 7 7"], ["r", this._rbhBod(t) ? "Eine Etage tiefer" : "Tiefer", "M5 9l7 7 7-7"], ["re", "Nach rechts", "M9 5l7 7-7 7"]].filter(([k]) => oben > unten || !this._rbhBod(t) || !["h", "r"].includes(k)).map(([k, l, d]) => `<button class="pillbtn" data-act="n2rbxm" data-k="${k}" aria-label="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join("")}</div>
          <div class="rasg" role="group" aria-label="Schrittweite">${[[0.01, "1 cm"], [0.1, "10 cm"], [0.5, "50 cm"]].map(([v, l]) => `<button class="${v === stp ? "on" : ""}" aria-pressed="${v === stp}" data-act="n2rbxt" data-k="${v}">${l}</button>`).join("")}</div></div>
          <div class="rbhm">${mz("Von links", "l", R.l)}${mz("Breite", "b", this._rbhB(t))}${this._rbhBod(t) ? "" : mz(R.ort === "wand" ? "Über dem Boden" : "Über der Traufe", "y", R.u - t.et * 2.75)}${t.art === "balkon" || t.art === "ueberdachung" ? mz("Tiefe", "ti", t.ti || (t.art === "balkon" ? 1.4 : 3)) : ""}${t.art === "balkon" || (mk && t.typ !== "senk") ? "" : mz(t.art === "ueberdachung" ? "Höhe an der Wand" : "Höhe", "h", this._rbhH(t))}</div>`}
          ${fe("Art", "", this._rbAusw(Object.keys(A).map((k) => [k, k === "tuer" ? "Terrassen- oder Balkontür" : A[k][0]]), t.art, `data-rbhs="art"`, "Art"))}${t.art === "ueberdachung" ? fe("Dach", "", this._rbAusw([["", "Glas"], ["1", "geschlossen"]], t.dicht ? "1" : "", `data-rbhs="dicht"`, "Dach")) : ""}${mk ? fe("Bauart", DL.length ? "" : "Aufdach und Unterdach brauchen eine Terrassenüberdachung auf dieser Seite", this._rbAusw([["", "Gelenkarm, an der Wand"], ["senk", "Senkrecht, an der Wand"], ...DL.flatMap((d, i) => { const z = DL.length > 1 ? ` (${i + 1})` : ""; return [[`auf|${d.id}`, `Aufdach${z}`], [`unter|${d.id}`, `Unterdach${z}`], ...["vorn", "links", "rechts"].map((o) => [`senk|${d.id}|${o}`, `Senkrecht, ${o}${z}`])]; })], [t.typ, t.an, t.wo].filter(Boolean).join("|"), `data-rbhs="typ"`, "Bauart")) : ""}${t.art === "bodentief" ? fe("Davor", "", this._rbAusw([["", "nichts"], ["stab", "Französischer Balkon, Stäbe"], ["glas", "Französischer Balkon, Glas"]], t.fb ? t.gel || "stab" : "", `data-rbhs="davor"`, "Davor")) : t.art === "balkon" ? fe("Geländer", "", this._rbAusw([["", "Stäbe"], ["glas", "Glas"]], t.gel || "", `data-rbhs="gel"`, "Geländer")) : ""}${fahr ? fe(mk ? "Markise" : "Rollladen", "", this._rbAusw([["", mk ? "keine" : "ohne Rollladen"], ...alle.filter((x) => x.mk === mk).map((x) => { const o = H.teile.find((y) => y.e === x.e); return [x.e, `${nm(x.e)}${o && o.id !== t.id ? ` (jetzt ${this._rbhN(o.w, H)})` : ""}`]; })], t.e, `data-rbhs="e"`, mk ? "Markise" : "Rollladen")) : ""}
          ${oben > unten ? fe("Etage", "", this._rbAusw(Array.from({ length: oben - unten + 1 }, (_, i) => [i + unten, etn(i + unten)]), t.et, `data-rbhs="et"`, "Etage")) : ""}${["dach", "gaube"].includes(R.ort) && ["fenster", "klein"].includes(t.art) ? fe("Im Dach", "", this._rbAusw([["", "Dachfenster"], ["1", "in einer Gaube"]], t.gaube ? "1" : "", `data-rbhs="gaube"`, "Im Dach")) : ""}${t.an ? "" : fe("Seite", "", this._rbAusw(["O", "S", "W", "N"].map((k) => [k, this._rbhN(k, H)]), t.w, `data-rbhs="w"`, "Seite"))}</div>${dv ? `<h4>Markise an der Überdachung</h4><div class="rbhn">${this._rbhPlatz(H, dv).flatMap((o) => (o === "dach" ? [["auf|dach", "Aufdach"], ["unter|dach", "Unterdach"]] : [[`senk|${o}`, `Senkrecht, ${o}`]])).map(([k, n]) => `<button class="pillbtn" data-act="n2rbxa" data-k="${esc(dv.id)}|${k}">+ ${n}</button>`).join("")}</div>` : ""}` : ""}
        ${ohne.length ? `<h4>Noch ohne Platz</h4><div class="rbhn">${ohne.map((x) => `<button class="pillbtn" data-act="n2rbxe" data-k="${esc(x.e)}">+ ${esc(nm(x.e))}</button>`).join("")}</div><p class="btp mut">Antippen setzt ihn auf diese Seite.</p>` : ""}
        <h4>Hinzufügen</h4><div class="rbhn">${["fenster", "breit", "klein", "bodentief", "franz", "tuer", "schiebe", "balkon", "haustuer", "garage", "ueberdachung", "markise", "senk"].map((k) => `<button class="pillbtn" data-act="n2rbxn" data-k="${k}">+ ${k === "senk" ? "Senkrechtmarkise" : k === "franz" ? "Französischer Balkon" : k === "tuer" ? "Terrassen- oder Balkontür" : A[k][0]}</button>`).join("")}</div>`;
    }
    return ["Haus einrichten", `<div class="rbszp klein" data-rbhs3><div class="lade">Das Haus wird geladen …</div></div><div class="rasg rbhs" role="tablist"><button role="tab" class="${form ? "on" : ""}" aria-selected="${form}" data-act="n2rbxw" data-k="form">Form</button>${["O", "S", "W", "N"].map((k) => { const n = H.teile.filter((x) => x.w === k).length; return `<button role="tab" class="${B.hw === k ? "on" : ""}" aria-selected="${B.hw === k}" data-act="n2rbxw" data-k="${k}" aria-label="${this._rbhN(k, H)}, ${n} Teile">${this._rbhN(k, H).replace(/en$/, "")}</button>`; }).join("")}</div>${inh}`,
      `<button class="n2pek" data-act="n2rbzu">Abbrechen</button><button class="n2pek h" data-act="n2rbxok" ${this._rbBusy ? "disabled" : ""}>Speichern</button>`];
  }
  /* Vorschau in 3D im Blatt, ein eigenes Element neben dem großen */
  _rbh3(b) {
    const B = this._rbB, p = b.querySelector("[data-rbhs3]"); if (!p || !B || B.art !== "haus") return; if (this._rbFlach || this._glasDicht()) { p.style.display = "none"; return; }
    const los = () => { if (!p.isConnected || this._rbB !== B) return; try { if (!this._rb3h) { const e = document.createElement("sw-fassade"); e.start(); e.addEventListener("sw-teil", (ev) => { const C = this._rbB; if (C && C.art === "haus") { C.hw = ev.detail.s; C.ht = ev.detail.id; C.fehler = ""; this._rbNeu(); } }); e.addEventListener("sw-3d-weg", () => { this._rb3h = null; }); this._rb3h = e; }
      if (this._rb3h.parentElement !== p) p.replaceChildren(this._rb3h); const H = B.f.haus, B0 = this._rbD.sonne.bogen, m = B0.reduce((x, y) => (y[1] > x[1] ? y : x), B0[0]); this._rb3h.setze({ bogen: B0, t: m[0], seite: B.hw === "form" ? "S" : B.hw, haus: this._rbhBau(H), teile: this._rbhTeile(H, B.ht, true), pv: this._rbhPv(), hell: this.hasAttribute("hell"), weg: 90, nah: true }); } catch (_) { p.style.display = "none"; } };
    if (customElements.get("sw-fassade")) los(); else swLazy("szene").then(los).catch(() => { p.style.display = "none"; });
  }
  _rbhPv() { try { const N = this._enNow(); return !!this._enState().ent.pv || !!(N && N.pv > 0); } catch (_) { return false; } }
  /* Um dx, dy Meter gezogen: 5-cm-Raster, dazu rasten Kanten und Mitte an den anderen Teilen und der Wandmitte ein. m = Fangweite in Metern */
  _rbhZug(H, t, dx, dy, m) {
    const n = { ...t }, a = this._rbhR(H, t), W = a.F.W, rand = this._rbhEb(t) ? 0 : 0.1, N = H.teile.filter((y) => y.id !== t.id && y.w === t.w && !y.an).map((y) => this._rbhR(H, y)), Lx = [], Ly = [];
    const fang = (E, Z) => { let g = null; E.forEach((e) => Z.forEach((k) => { if (Math.abs(k - e) < m && (!g || Math.abs(k - e) < Math.abs(g[0]))) g = [k - e, k]; })); return g; };
    if (!this._rbhBod(t)) { let u = Math.round((a.u + dy) * 20) / 20; const h = this._rbhH(t), g = fang([u, u + h], N.flatMap((q) => [q.u, q.o])); if (g) { u += g[0]; Ly.push(g[1]); } this._rbhHoehe(H, n, u); if (g && Math.abs(this._rbhR(H, n).u - u) > 0.02) Ly.pop(); } else this._rbhHoehe(H, n, a.u + dy);
    const b = a.r - a.l; let l = Math.round((a.l + dx) * 20) / 20; const g = fang([l, l + b / 2, l + b], [...N.flatMap((q) => [q.l, q.c, q.r]), W / 2]); if (g) { l += g[0]; Lx.push(g[1]); }
    const k = Math.max(rand, Math.min(W - rand - b, l)); if (Math.abs(k - l) > 0.01) Lx.length = 0; n.x = Math.round((k + b / 2) / W * 1e4) / 100; return { t: n, x: Lx, y: Ly };
  }
  _rbhZiehen(b) {
    let z = null;
    b.addEventListener("pointerdown", (ev) => { const g = ev.target.closest && ev.target.closest("[data-rbhw] g[data-t]"), B = this._rbB; b._zog = 0; if (!g || !B || ev.button) return; const t = B.f.haus.teile.find((x) => x.id === g.dataset.t), s = g.ownerSVGElement; if (t && t.an) return; z = { g, t, x: ev.clientX, y: ev.clientY, k: s.viewBox.baseVal.width / s.getBoundingClientRect().width, an: false }; });
    b.addEventListener("pointermove", (ev) => {
      if (!z) return; const dx = ev.clientX - z.x, dy = ev.clientY - z.y, B = this._rbB; if (!B || (!z.an && Math.hypot(dx, dy) < 6)) return; if (!z.an) { z.an = true; try { z.g.setPointerCapture(ev.pointerId); } catch (_) { /* schon losgelassen */ } } ev.preventDefault();
      const H = B.f.haus, a = this._rbhR(H, z.t), Z = this._rbhZug(H, z.t, dx * z.k / 40, -dy * z.k / 40, 6 * z.k / 40), n = this._rbhR(H, Z.t); z.n = Z.t; const ok = this._rbhPasst(H, Z.t);
      const q = z.g.ownerSVGElement.querySelector(`[data-n="${z.t.id}"]`); for (const y of [z.g, q]) if (y) { y.setAttribute("transform", `translate(${((n.c - a.c) * 40).toFixed(1)} ${((a.o - n.o) * 40).toFixed(1)})`); y.style.opacity = ok ? "" : "0.45"; } const l = z.g.ownerSVGElement.querySelector("[data-rbhl]"); if (l) l.innerHTML = this._rbhMasse(H, Z.t, Z.x, Z.y);
    });
    const los = (ev) => {
      const q = z; z = null; const B = this._rbB; if (!q || !q.an || !B) return; b._zog = Date.now(); const H = B.f.haus; B.fehler = ""; B.ht = q.t.id;
      if (ev.type !== "pointercancel" && q.n) { if (this._rbhPasst(H, q.n) || this._rbhSetz(H, q.n, q.n.x)) H.teile[H.teile.indexOf(q.t)] = q.n; else B.fehler = "Dort ist kein Platz."; }
      this._rbNeu();
    };
    b.addEventListener("pointerup", los); b.addEventListener("pointercancel", los);
    b.addEventListener("click", (ev) => { if (Date.now() - (b._zog || 0) < 250) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    b.addEventListener("keydown", (ev) => { const g = ev.target.closest && ev.target.closest("g[data-t]"); if (!g || !["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) return; ev.preventDefault(); this._rbB.ht = g.dataset.t; if (ev.key.startsWith("Arrow")) this._rbhAct("n2rbxm", { ArrowLeft: "l", ArrowRight: "re", ArrowUp: "h", ArrowDown: "r" }[ev.key]); else this._rbNeu(); const n = b.querySelector(`g[data-t="${this._rbB.ht}"]`); if (n) n.focus(); });
  }
  _rbhAct(a, k) {
    if (a === "n2rbxo") { this._rbhAuf(k || ""); return; } const B = this._rbB; if (!B || B.art !== "haus") return; const H = B.f.haus, t = H.teile.find((x) => x.id === B.ht); B.fehler = "";
    if (a === "n2rbxw") { B.hw = k; if (!t || t.w !== k) B.ht = ""; }
    else if (a === "n2rbxs") B.ht = B.ht === k ? "" : k;
    else if (a === "n2rbxf") { const [f, v] = k.split("|"); H[f] = f === "etagen" ? +v : f === "schraeg" ? v === "true" : v; if (["etagen", "dach", "first"].includes(f)) B.fehler = this._rbhRichten(H, f !== "etagen"); }
    else if (a === "n2rbxn") this._rbhNeu(k);
    else if (a === "n2rbxe") { const m = B.f.markisen.find((x) => x.e === k), d = m && m.typ && (H.teile.find((y) => y.id === B.ht && y.art === "ueberdachung") || H.teile.find((y) => y.art === "ueberdachung" && y.w === B.hw)); if (d) { this._rbhAn(d, m.typ, m.typ === "senk" ? "vorn" : "dach", k); this._rbNeu(); return; } const x = B.f.laeden.find((y) => y.e === k); this._rbhNeu(m ? (m.typ === "senk" ? "senk" : "markise") : x && x.tuer ? "tuer" : "fenster", k); }
    else if (a === "n2rbxa") { const [i, y, o] = k.split("|"), d = H.teile.find((x) => x.id === i); if (d) this._rbhAn(d, y, o); }
    else if (a === "n2rbxd") { const d = t && this._rbhEl(H, t); H.teile = H.teile.filter((x) => x.id !== B.ht); this._rbhAnh(H); B.ht = d ? d.id : ""; }
    else if (a === "n2rbxt") B.stp = +k;
    else if (a === "n2rbxk" && t) { const { id, e, ...v } = t; this._rbhNeu(t.fb ? "franz" : t.typ === "senk" ? "senk" : t.art, "", v); }
    else if (a === "n2rbxm" && t && !t.an) {
      const st = B.stp || 0.1, W = this._rbhLang(H, t.w), R = this._rbhR(H, t); let ok = false;
      if (k === "h" || k === "r") { const n = { ...t }; this._rbhHoehe(H, n, R.u + (k === "h" ? 1 : -1) * (this._rbhBod(t) ? 2.75 : st)); const Q = this._rbhR(H, n); ok = Math.abs(Q.u - R.u) > 0.004 && (this._rbhBod(t) ? this._rbhSetz(H, n, n.x) : this._rbhPasst(H, n)); if (ok) H.teile[H.teile.indexOf(t)] = n; }
      else for (let s = st; !ok && s < W; s += Math.max(st, 0.05)) { const n = { ...t, x: Math.round((R.c + (k === "l" ? -s : s)) / W * 1e5) / 1e3 }; if (this._rbhPasst(H, n)) { t.x = n.x; ok = true; } }   /* steht etwas im Weg, geht es dahinter weiter */
      if (!ok) B.fehler = "Weiter geht es hier nicht.";
    }
    else if (a === "n2rbxok") { this._rbSichern(true).then((r) => { if (r) { this._rbZu(); this._rb3h = null; this._n2SaMeldung("Haus gespeichert"); } }); return; }
    this._rbNeu();
  }
