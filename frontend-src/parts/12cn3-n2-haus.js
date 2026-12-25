  /* ================= next2 N12: das eigene Haus in Modul 6 =================
     Reiter „Haus“: Haus in 3D, Fenster antippen und fahren, darunter die Karten der gewählten Wand. „Haus einrichten“: Dach, Etagen und jedes Fenster an seinem Platz.
     Vier Wände O, S, W, N; steht das Haus schräg, zeigt S nach Südwesten. Geprüft und gespeichert wird in fassade_logic.py. */
  static RBH_ART = { fenster: ["Fenster", 1.3, 1.35, 0.85], breit: ["Breites Fenster", 2.2, 1.35, 0.85], klein: ["Kleines Fenster", 0.75, 0.8, 1.35], tuer: ["Terrassentür", 1.7, 2.15, 0.1], schiebe: ["Schiebetür", 3.1, 2.15, 0.1], haustuer: ["Haustür", 1.15, 2.15, 0.1], garage: ["Garagentor", 2.7, 2.15, 0.1], markise: ["Markise", 3.5, 0.4, 2.3] };
  static RBH_DACH = [["sattel", "Satteldach", "M4 20 24 6 44 20V30H4z"], ["walm", "Walmdach", "M3 20 15 7H33L45 20V30H3z"], ["pult", "Pultdach", "M4 9 44 18V30H4z"], ["flach", "Flachdach", "M4 13H44V30H4z"]];
  static RBH_WAND = [["weiss", "Weiß", "#f4f1ea"], ["creme", "Creme", "#f0dfbd"], ["grau", "Grau", "#c9cdd2"], ["klinker", "Klinker", "#b4664c"], ["holz", "Holz", "#c19266"]];
  static RBH_ZIEGEL = [["rot", "Rot", "#c2583c"], ["braun", "Braun", "#8a5a41"], ["anthrazit", "Anthrazit", "#59616d"]];
  _rbhRi(w, sch) { return sch ? { O: "SO", S: "SW", W: "NW", N: "NO" }[w] : w; }
  _rbhVon(ri, sch) { return (sch ? { SO: "O", SW: "S", NW: "W", NO: "N", O: "O", S: "S", W: "W", N: "N" } : { O: "O", S: "S", W: "W", N: "N", SO: "O", SW: "W", NW: "N", NO: "N" })[ri] || ""; }
  _rbhN(w, H = this._rbHaus()) { const r = this._rbhRi(w, H.schraeg); return this.constructor.RB_RI.find((x) => x[0] === r)[1]; }
  _rbhLang(H, w) { return w === "S" || w === "N" ? H.breit : H.tief; }
  _rbhB(t) { return t.art === "markise" ? t.b || 3.5 : this.constructor.RBH_ART[t.art][1]; }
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
    const D = this._rbD; return H.teile.map((t) => { const A = this.constructor.RBH_ART[t.art], mk = t.art === "markise", x = t.e ? (mk ? this._mkL(D) : D.laeden).find((y) => y.e === t.e) : null;
      return { id: t.id, art: t.art, w: t.w, et: t.et, x: t.x, b: this._rbhB(t), h: A[2], y: A[3], name: x ? x.name : t.e && nurName ? this._rbInfo(t.e).name : "", zu: x ? (mk ? x.pos : x.zu) : mk && nurName ? 100 : 0, lad: !!t.e && !mk, an: t.id === wahl, offen: !!(x && x.offen) }; });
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
    const mk = t.art === "markise", x = t.e ? (mk ? this._mkL(D) : D.laeden).find((y) => y.e === t.e) : null, A = this.constructor.RBH_ART[t.art][0];
    if (!x) return `<div class="rbwl"><span><b>${A}</b><small>${mk ? "Noch keine Markise zugeordnet" : t.art === "haustuer" || t.art === "garage" ? "Wird hier nicht gefahren" : "Ohne Rollladen"}</small></span>${adm ? `<button class="pillbtn" data-act="n2rbxo" data-k="${esc(t.id)}">Ändern</button>` : ""}</div>`;
    const E = this._rbE && this._rbE.e === x.e ? this._rbE : null;
    return `<div class="rbwl"><span><b>${esc(x.name)}</b><small>${x.da ? (mk ? this._mkSt(x.pos) : this._rbSt(x.zu)) : "nicht erreichbar"}${!mk && this._rbWas(x, true) ? `, ${esc(this._rbWas(x, true))}` : ""}</small></span>${mk ? this._mkKnoepfe(x) : x.probe || !adm ? this._rbKn(x) : `<div class="rbks"><button class="rbk on" style="grid-column:1/-1" data-act="n2rbpr" data-k="${esc(x.e)}">Fahrprobe starten</button></div>`}${E ? this._rbHin(esc(E.text), E.trotz ? "warn" : "rot", E.trotz ? `<button class="n2pek" data-act="n2rbt">Trotzdem fahren</button>` : "") : ""}</div>`;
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
  /* Nächster freier Platz auf derselben Etage, sonst null. Markisen hängen über den Fenstern und stören nur einander. */
  _rbhFrei(H, t, x) {
    const W = this._rbhLang(H, t.w), b = this._rbhB(t), mk = t.art === "markise", A = H.teile.filter((y) => y.id !== t.id && y.w === t.w && y.et === t.et && (y.art === "markise") === mk), lo = (b / 2 + 0.15) / W * 100, hi = 100 - lo; if (lo > hi) return null;
    const ok = (p) => p >= lo - 0.01 && p <= hi + 0.01 && A.every((y) => Math.abs(y.x - p) / 100 * W >= (this._rbhB(y) + b) / 2 + 0.28), z = Math.max(lo, Math.min(hi, x));
    for (let d = 0; d <= 100; d += 0.5) for (const p of [z - d, z + d]) if (ok(p)) return Math.round(p * 10) / 10; return null;
  }
  _rbhOben(H, art) { return H.dach !== "flach" && ["fenster", "klein"].includes(art) ? H.etagen : ["haustuer", "garage", "markise"].includes(art) ? 0 : H.etagen - 1; }
  _rbhNeu(art, e = "") {
    const B = this._rbB, H = B.f.haus, w = B.hw === "form" ? "S" : B.hw, id = `t${(Date.now() % 1e8).toString(36)}${H.teile.length}`.slice(0, 12); if (H.teile.length >= 60) { B.fehler = "Mehr als 60 Teile gehen nicht."; return; }
    const v = H.teile.find((x) => x.id === B.ht); for (const et of [...new Set([v && v.w === w ? Math.min(v.et, this._rbhOben(H, art)) : 0, 0, 1, 2, 3])].filter((n) => n <= this._rbhOben(H, art))) { const t = { id, art, w, et, x: 50, b: art === "markise" ? 3.5 : 0, e }, x = this._rbhFrei(H, t, v && v.w === w ? v.x : 50); if (x != null) { t.x = x; H.teile.push(t); B.ht = id; B.hw = w; return; } }
    B.fehler = "Auf dieser Seite ist kein Platz mehr. Verschieb oder lösche zuerst etwas.";
  }
  /* Passt nach einer Änderung an Form oder Größe noch alles? Was keinen Platz mehr hat, fällt weg und wird genannt. */
  _rbhRichten(H) {
    const alt = H.teile; let weg = 0, um = 0; H.teile = [];
    alt.forEach((t) => { const oben = this._rbhOben(H, t.art), a = t.et; t.et = Math.min(t.et, oben); let x = this._rbhFrei(H, t, t.x); for (let et = 0; x == null && et <= oben; et++) { t.et = et; x = this._rbhFrei(H, t, t.x); } if (x == null) { weg++; return; } if (t.et !== a) um++; t.x = x; H.teile.push(t); });
    return [um ? `${um === 1 ? "Ein Teil sitzt" : `${um} Teile sitzen`} jetzt auf einer anderen Etage.` : "", weg ? `${weg === 1 ? "Ein Teil hat" : `${weg} Teile haben`} keinen Platz mehr und ${weg === 1 ? "ist" : "sind"} weggefallen.` : ""].filter(Boolean).join(" ");
  }
  _rbhFeld(d, v) {
    const B = this._rbB, H = B.f.haus, t = H.teile.find((x) => x.id === B.ht); B.fehler = "";
    if (d.rbhf) { H[d.rbhf] = Math.max(5, Math.min(25, Math.round((+String(v).replace(",", ".") || 10) * 2) / 2)); B.fehler = this._rbhRichten(H); }
    else if (t && d.rbhs === "e") { H.teile.forEach((y) => { if (y.e === v) y.e = ""; }); t.e = v; }
    else if (t && d.rbhs === "b") { const a = t.b; t.b = Math.max(1.5, Math.min(7, +v || 3.5)); const x = this._rbhFrei(H, t, t.x); if (x == null) { t.b = a; B.fehler = "So breit passt sie nicht an diese Wand."; } else t.x = x; }
    else if (t) { const a = { ...t }; if (d.rbhs === "art") { if ((v === "markise") !== (t.art === "markise")) t.e = ""; t.art = v; if (["haustuer", "garage"].includes(v)) t.e = ""; t.et = Math.min(t.et, this._rbhOben(H, v)); } else if (d.rbhs === "w") t.w = v; else t.et = +v; const x = this._rbhFrei(H, t, t.x); if (x == null) { Object.assign(t, a); B.fehler = "Dort ist kein Platz."; } else { t.x = x; if (d.rbhs === "w") B.hw = v; } }
    this._rbNeu();
  }
  /* Wand von außen: Fenster ziehen, antippen */
  _rbhWand(H, w, wahl) {
    const S = 40, EB = 2.75, W = this._rbhLang(H, w), wh = H.etagen * EB, schr = this._rbhSchr(H, w), lauf = H.dach === "pult" ? this._rbhLang(H, w === "S" || w === "N" ? "O" : "S") : 0, dh = H.dach === "flach" ? 0.4 : H.dach === "pult" ? Math.min(2.4, lauf * 0.26) : Math.min(schr ? 2.7 : 3.6, (schr ? this._rbhLang(H, w === "S" || w === "N" ? "O" : "S") : W) / 2 * (H.dach === "walm" ? 0.62 : 0.78));
    const X = (m) => (m + 0.7) * S, Y = (m) => (wh + dh + 0.35 - m) * S, br = (W + 1.4) * S, ho = (wh + dh + 1.05) * S, f = (L, k) => L.find((x) => x[0] === k)[2], wa = f(this.constructor.RBH_WAND, H.wand), zi = f(this.constructor.RBH_ZIEGEL, H.ziegel);
    const hoch = H.dach === "pult" && !schr && w === (H.first === "NS" ? "W" : "N"), P = (L) => L.map(([a, b]) => `${X(a).toFixed(0)},${Y(b).toFixed(0)}`).join(" ");
    /* von außen gesehen liegt die hohe Seite des Pultdachs bei Ost und Süd rechts oder links */
    const re = { O: true, W: false, N: true, S: false }[w], dachB = H.dach === "flach" ? `<polygon points="${P([[-0.15, wh], [W + 0.15, wh], [W + 0.15, wh + dh], [-0.15, wh + dh]])}" fill="#8b929c"/>` : schr ? `<polygon points="${P(H.dach === "walm" ? [[-0.45, wh - 0.1], [W + 0.45, wh - 0.1], [Math.max(W / 2, W - dh / 0.62), wh + dh], [Math.min(W / 2, dh / 0.62), wh + dh]] : [[-0.45, wh - 0.1], [W + 0.45, wh - 0.1], [W + 0.45, wh + dh], [-0.45, wh + dh]])}" fill="${zi}"/>`
      : H.dach === "pult" ? `<polygon points="${P(hoch ? [[0, wh], [W, wh], [W, wh + dh], [0, wh + dh]] : re ? [[0, wh], [W, wh], [W, wh + dh]] : [[0, wh], [W, wh], [0, wh + dh]])}" fill="${wa}"/><polyline points="${P(hoch ? [[-0.4, wh + dh], [W + 0.4, wh + dh]] : re ? [[-0.4, wh], [W + 0.4, wh + dh]] : [[-0.4, wh + dh], [W + 0.4, wh]])}" stroke="${zi}" stroke-width="10" fill="none"/>`
      : `<polygon points="${P([[0, wh], [W, wh], [W / 2, wh + dh]])}" fill="${wa}"/><polyline points="${P([[-0.45, wh - 0.3], [W / 2, wh + dh + 0.05], [W + 0.45, wh - 0.3]])}" stroke="${zi}" stroke-width="10" fill="none"/>`;
    const teil = (t) => {
      const A = this.constructor.RBH_ART[t.art], b = this._rbhB(t), da = t.et >= H.etagen; let c = t.x / 100 * W; if (da) { const q = schr ? Math.max(0, W / 2 - (H.dach === "walm" ? dh / 0.62 * 0.55 : 0) - b / 2 - 0.3) : H.dach === "pult" ? W : W * 0.16; c = W / 2 + Math.max(-q, Math.min(q, c - W / 2)); }
      const h = da ? Math.min(A[2], dh * 0.52) : A[2], y0 = da ? wh + Math.max(0.2, dh * 0.36 - h / 2) : t.et * EB + A[3], n = t.e ? this._rbInfo(t.e).name : "", an = t.id === wahl, x = X(c - b / 2), y = Y(y0 + h), bw = b * S, bh = h * S, tur = t.art === "haustuer" || t.art === "garage", kurz = n.length * 9.4 > Math.max(bw + 26, 64) ? `${n.slice(0, Math.max(5, Math.floor((bw + 26) / 9.4) - 1))}…` : n;
      return `<g data-t="${esc(t.id)}" data-act="n2rbxs" data-k="${esc(t.id)}" tabindex="0" role="button" aria-pressed="${an}" aria-label="${esc(`${A[0]}${n ? ` ${n}` : ""}`)}"><rect x="${x - 8}" y="${y - 10}" width="${bw + 16}" height="${bh + 30}" fill="transparent"/>${an ? `<rect x="${x - 7}" y="${y - 7}" width="${bw + 14}" height="${bh + 14}" rx="6" fill="none" stroke="#0d9488" stroke-width="5"/>` : ""}
        ${t.art === "markise" ? `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="#ea580c"/>${Array.from({ length: Math.floor(b * 1.6) }, (_, i) => `<rect x="${x + (i + 0.25) * bw / Math.floor(b * 1.6)}" y="${y}" width="${bw / Math.floor(b * 1.6) / 2}" height="${bh}" fill="#fff7ed"/>`).join("")}` : `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${t.art === "haustuer" ? "#2f6f5e" : t.art === "garage" ? "#d7dbe0" : "#8fbde0"}" stroke="#fff" stroke-width="5"/>${tur || b < 1 ? "" : `<path d="M${x + bw / 2} ${y}v${bh}" stroke="#fff" stroke-width="4"/>`}${t.e ? `<rect x="${x - 2}" y="${y - 4}" width="${bw + 4}" height="${bh * 0.34}" rx="2" fill="#aeb8c4"/><path d="M${x} ${y + bh * 0.08}h${bw}M${x} ${y + bh * 0.19}h${bw}" stroke="#7d8997" stroke-width="2"/>` : ""}`}
        ${n ? `<text x="${x + bw / 2}" y="${y + bh + 19}" text-anchor="middle">${esc(kurz)}</text>` : ""}</g>`;
    };
    return `<svg class="rbhw" data-rbhw viewBox="0 0 ${br.toFixed(0)} ${ho.toFixed(0)}" role="group" aria-label="${esc(`Wand ${this._rbhN(w, H)}, von außen gesehen`)}"><rect x="0" y="${Y(0)}" width="${br}" height="${0.7 * S}" fill="#7fa36b"/><rect x="${X(0)}" y="${Y(wh)}" width="${W * S}" height="${wh * S}" fill="${wa}"/>${Array.from({ length: H.etagen - 1 }, (_, i) => `<path d="M${X(0)} ${Y((i + 1) * EB)}h${W * S}" stroke="#00000022" stroke-width="2"/>`).join("")}${dachB}${[...H.teile].filter((t) => t.w === w).sort((a, b) => (a.art === "markise") - (b.art === "markise")).map(teil).join("")}</svg>`;
  }
  _rbBlHaus(B) {
    const H = B.f.haus, C = this.constructor, A = C.RBH_ART, form = B.hw === "form", t = H.teile.find((x) => x.id === B.ht && x.w === B.hw), fe = (n, u, r) => `<div class="rbf2"><span>${n}${u ? `<small>${u}</small>` : ""}</span>${r}</div>`, farb = (L, k, n) => fe(n, "", `<div class="rbhc" role="group" aria-label="${n}">${L.map(([v, l, f]) => `<button data-act="n2rbxf" data-k="${k}|${v}" aria-pressed="${H[k] === v}" aria-label="${l}" title="${l}" style="--f:${f}"></button>`).join("")}</div>`);
    const seg = (k, L, n) => `<div class="rasg" role="group" aria-label="${n}">${L.map(([v, l]) => `<button class="${String(H[k]) === String(v) ? "on" : ""}" aria-pressed="${String(H[k]) === String(v)}" data-act="n2rbxf" data-k="${k}|${v}">${l}</button>`).join("")}</div>`;
    const alle = [...B.f.laeden.map((x) => ({ e: x.e, mk: false })), ...B.f.markisen.map((x) => ({ e: x.e, mk: true }))], ohne = alle.filter((x) => !H.teile.some((y) => y.e === x.e)), nm = (e) => { const y = [...B.f.laeden, ...B.f.markisen].find((z) => z.e === e); return (y && y.name) || this._rbInfo(e).name; };
    let inh;
    if (form) inh = `<h4>Dach</h4><div class="rbhd" role="group" aria-label="Dach">${C.RBH_DACH.map(([k, n, d]) => `<button data-act="n2rbxf" data-k="dach|${k}" aria-pressed="${H.dach === k}"><svg viewBox="0 0 48 34" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join("")}</div>
      <div class="pnfr">${H.dach === "sattel" || H.dach === "walm" ? fe("Der First läuft", "Die Schrägen zeigen zu den anderen beiden Seiten", seg("first", H.schraeg ? [["OW", "Südost–Nordwest"], ["NS", "Nordost–Südwest"]] : [["OW", "Ost–West"], ["NS", "Nord–Süd"]], "Der First läuft")) : H.dach === "pult" ? fe("Das Dach fällt ab nach", "", seg("first", [["OW", this._rbhN("S", H)], ["NS", this._rbhN("O", H)]], "Das Dach fällt ab nach")) : ""}${fe("Etagen ohne Dach", "", seg("etagen", [[1, "1"], [2, "2"], [3, "3"]], "Etagen"))}</div>
      <h4>Lage und Größe</h4><div class="pnfr">${fe("Die Wände zeigen nach", "Schräg heißt: um 45° gedreht", seg("schraeg", [[false, "N, O, S, W"], [true, "NO, SO, SW, NW"]], "Die Wände zeigen nach"))}${fe(`Länge ${this._rbhN("S", H)}seite, in m`.replace("enseite", "seite"), "", `<input type="number" min="5" max="25" step="0.5" data-rbhf="breit" value="${H.breit}" inputmode="decimal" aria-label="Länge der Wand ${this._rbhN("S", H)} in Metern">`)}${fe(`Länge ${this._rbhN("O", H)}seite, in m`.replace("enseite", "seite"), "", `<input type="number" min="5" max="25" step="0.5" data-rbhf="tief" value="${H.tief}" inputmode="decimal" aria-label="Länge der Wand ${this._rbhN("O", H)} in Metern">`)}</div>
      <h4>Farben</h4><div class="pnfr">${farb(C.RBH_WAND, "wand", "Wand")}${farb(C.RBH_ZIEGEL, "ziegel", "Dach")}</div>`;
    else {
      const oben = t ? this._rbhOben(H, t.art) : 0, etn = (i) => (i >= H.etagen ? (this._rbhSchr(H, t.w) ? "Dachfenster" : "im Giebel") : i ? `${i}. Etage` : "Erdgeschoss"), mk = t && t.art === "markise", fahr = t && !["haustuer", "garage"].includes(t.art);
      inh = `<div class="rbhwb">${this._rbhWand(H, B.hw, B.ht)}</div><p class="btp mut">Von außen gesehen. Antippen zum Ändern, ziehen zum Verschieben.</p>
        ${t ? `<div class="pnfr rbhtf"><div class="rbhtk"><b>${esc(t.e ? nm(t.e) : A[t.art][0])}</b><button class="pillbtn" data-act="n2rbxm" data-k="-1" aria-label="Nach links">‹</button><button class="pillbtn" data-act="n2rbxm" data-k="1" aria-label="Nach rechts">›</button><button class="pillbtn" data-act="n2rbxd">Entfernen</button></div>
          ${fe("Art", "", this._rbAusw(Object.keys(A).map((k) => [k, A[k][0]]), t.art, `data-rbhs="art"`, "Art"))}${fahr ? fe(mk ? "Markise" : "Rollladen", "", this._rbAusw([["", mk ? "keine" : "ohne Rollladen"], ...alle.filter((x) => x.mk === mk).map((x) => { const o = H.teile.find((y) => y.e === x.e); return [x.e, `${nm(x.e)}${o && o.id !== t.id ? ` (jetzt ${this._rbhN(o.w, H)})` : ""}`]; })], t.e, `data-rbhs="e"`, mk ? "Markise" : "Rollladen")) : ""}
          ${mk ? fe("Breite in m", "", `<input type="number" min="1.5" max="7" step="0.5" data-rbhs="b" value="${t.b}" inputmode="decimal" aria-label="Breite der Markise in Metern">`) : ""}${oben ? fe("Etage", "", this._rbAusw(Array.from({ length: oben + 1 }, (_, i) => [i, etn(i)]), t.et, `data-rbhs="et"`, "Etage")) : ""}${fe("Seite", "", this._rbAusw(["O", "S", "W", "N"].map((k) => [k, this._rbhN(k, H)]), t.w, `data-rbhs="w"`, "Seite"))}</div>` : ""}
        ${ohne.length ? `<h4>Noch ohne Platz</h4><div class="rbhn">${ohne.map((x) => `<button class="pillbtn" data-act="n2rbxe" data-k="${esc(x.e)}">+ ${esc(nm(x.e))}</button>`).join("")}</div><p class="btp mut">Antippen setzt ihn auf diese Seite.</p>` : ""}
        <h4>Hinzufügen</h4><div class="rbhn">${["fenster", "breit", "klein", "tuer", "schiebe", "haustuer", "garage", "markise"].map((k) => `<button class="pillbtn" data-act="n2rbxn" data-k="${k}">+ ${A[k][0]}</button>`).join("")}</div>`;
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
  _rbhZiehen(b) {
    let z = null;
    b.addEventListener("pointerdown", (ev) => { const g = ev.target.closest && ev.target.closest("[data-rbhw] g[data-t]"), B = this._rbB; b._zog = 0; if (!g || !B || ev.button) return; const t = B.f.haus.teile.find((x) => x.id === g.dataset.t), s = g.ownerSVGElement; z = { g, t, x: ev.clientX, y: ev.clientY, k: s.viewBox.baseVal.width / s.getBoundingClientRect().width, an: false }; });
    b.addEventListener("pointermove", (ev) => { if (!z) return; const dx = ev.clientX - z.x, dy = ev.clientY - z.y; if (!z.an && Math.hypot(dx, dy) < 6) return; if (!z.an) { z.an = true; try { z.g.setPointerCapture(ev.pointerId); } catch (_) { /* schon losgelassen */ } } ev.preventDefault(); z.dx = dx * z.k; z.dy = dy * z.k; z.g.setAttribute("transform", `translate(${z.dx.toFixed(1)} ${z.dy.toFixed(1)})`); });
    const los = (ev) => {
      const q = z; z = null; const B = this._rbB; if (!q || !q.an || !B) return; b._zog = Date.now(); const H = B.f.haus, t = q.t, a = { ...t }, W = this._rbhLang(H, t.w); B.fehler = ""; B.ht = t.id;
      if (ev.type !== "pointercancel") { t.et = Math.max(0, Math.min(this._rbhOben(H, t.art), t.et + Math.round(-q.dy / 40 / 2.75))); const x = this._rbhFrei(H, t, t.x + q.dx / 40 / W * 100); if (x == null) { Object.assign(t, a); B.fehler = "Dort ist kein Platz."; } else t.x = x; }
      this._rbNeu();
    };
    b.addEventListener("pointerup", los); b.addEventListener("pointercancel", los);
    b.addEventListener("click", (ev) => { if (Date.now() - (b._zog || 0) < 250) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    b.addEventListener("keydown", (ev) => { const g = ev.target.closest && ev.target.closest("g[data-t]"); if (!g || !["Enter", " ", "ArrowLeft", "ArrowRight"].includes(ev.key)) return; ev.preventDefault(); this._rbB.ht = g.dataset.t; if (ev.key.startsWith("Arrow")) this._rbhAct("n2rbxm", ev.key === "ArrowLeft" ? "-1" : "1"); else this._rbNeu(); const n = b.querySelector(`g[data-t="${this._rbB.ht}"]`); if (n) n.focus(); });
  }
  _rbhAct(a, k) {
    if (a === "n2rbxo") { this._rbhAuf(k || ""); return; } const B = this._rbB; if (!B || B.art !== "haus") return; const H = B.f.haus, t = H.teile.find((x) => x.id === B.ht); B.fehler = "";
    if (a === "n2rbxw") { B.hw = k; if (!t || t.w !== k) B.ht = ""; }
    else if (a === "n2rbxs") B.ht = B.ht === k ? "" : k;
    else if (a === "n2rbxf") { const [f, v] = k.split("|"); H[f] = f === "etagen" ? +v : f === "schraeg" ? v === "true" : v; if (["etagen", "dach"].includes(f)) B.fehler = this._rbhRichten(H); }
    else if (a === "n2rbxn") this._rbhNeu(k);
    else if (a === "n2rbxe") { const m = B.f.markisen.some((x) => x.e === k), x = B.f.laeden.find((y) => y.e === k); this._rbhNeu(m ? "markise" : x && x.tuer ? "tuer" : "fenster", k); }
    else if (a === "n2rbxd") { H.teile = H.teile.filter((x) => x.id !== B.ht); B.ht = ""; }
    else if (a === "n2rbxm" && t) { const W = this._rbhLang(H, t.w); for (let s = 0.25; s < W; s += 0.25) { const z = t.x + +k * s / W * 100, x = this._rbhFrei(H, t, z); if (x == null) break; if ((x - t.x) * +k > 0.2) { t.x = x; break; } if (z < 0 || z > 100) break; } }
    else if (a === "n2rbxok") { this._rbSichern(true).then((r) => { if (r) { this._rbZu(); this._rb3h = null; this._n2SaMeldung("Haus gespeichert"); } }); return; }
    this._rbNeu();
  }
