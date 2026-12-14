  /* ================= Modul 10 · Leitungen (Build 17): im Baukasten zeichnen, ändern, löschen ================= */
  _gaKLDef(art) {
    return art === "haupt" ? { art, verlegung: "unter", material: "pe32", tiefe: 0.5 } : art === "zone" ? { art, verlegung: "unter", material: "pe25", tiefe: 0.3 } : { art, verlegung: "ober", material: "tropf16", tiefe: 0 };
  }
  _gaKLLen(pts) { let m = 0; for (let i = 1; i < pts.length; i++) m += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return m; }
  _gaKLStart() {
    const E = this._g2E; if (!E) return;
    if (E.d.leitungen.length >= GA2_MAX_LT) { this._toast("Mehr als " + GA2_MAX_LT + " Leitungen gehen nicht"); return; }
    E.lt = { ...this._gaKLDef("zone"), zone: "", punkte: [] }; E.tool = ""; E.sel = ""; E.lsel = ""; this._render();
  }
  /* Endpunkt in einem Element mit Wasseranschluss? Dann merken wir uns das Element als Anschluss */
  _gaKLEnd(p) {
    const E = this._g2E, kat = {}; ((this._g2 || {}).katalog || []).forEach((k) => { kat[k.typ] = k; });
    const hit = E.d.elemente.filter((e) => (kat[e.typ] || {}).wasser && p[0] >= e.x && p[0] <= e.x + e.b && p[1] >= e.y && p[1] <= e.y + e.t);
    return hit.length ? hit[hit.length - 1].id : "";
  }
  _gaKLAdd(b) {
    const E = this._g2E, L = E && E.lt; if (!L) return;
    const pt = this._gaKPoint(b), G = E.d.garten; if (!pt) return;
    if (L.punkte.length >= GA2_MAX_PT) { this._toast("Mehr als " + GA2_MAX_PT + " Punkte gehen nicht"); return; }
    const p = [this._gaKR(Math.max(0, Math.min(G.breite, pt.x))), this._gaKR(Math.max(0, Math.min(G.tiefe, pt.y)))];
    const last = L.punkte[L.punkte.length - 1];
    if (last && last[0] === p[0] && last[1] === p[1]) return;
    L.punkte.push(p); this._render();
  }
  _gaKLDone() {
    const E = this._g2E, L = E && E.lt; if (!L || L.punkte.length < 2) return;
    this._gaKPush();
    const l = { id: this._gaKId(E.d.leitungen, "l"), art: L.art, verlegung: L.verlegung, material: L.material, tiefe: L.verlegung === "ober" ? 0 : L.tiefe, zone: L.zone, punkte: L.punkte, von: this._gaKLEnd(L.punkte[0]), nach: this._gaKLEnd(L.punkte[L.punkte.length - 1]) };
    E.d.leitungen.push(l); E.lt = null; E.lsel = l.id; this._render();
  }
  _gaKLEnds(l) { l.von = this._gaKLEnd(l.punkte[0]); l.nach = this._gaKLEnd(l.punkte[l.punkte.length - 1]); }
  _gaKVAct(a, b) {
    const E = this._g2E; if (!E) return;
    if (a === "gaxkvzoom") { E.zoom = Math.max(1, Math.min(8, (E.zoom || 1) + +b.dataset.d)); if (E.zoom === 1) { E.cx = null; } }
    else if (a === "gaxkvpan") { const G = E.d.garten, z = E.zoom || 1; E.cx += +b.dataset.x * G.breite / z * 0.25; E.cy += +b.dataset.y * G.tiefe / z * 0.25; }
    else if (a === "gaxkvbig") E.big = !E.big;
    this._render();
  }
  _gaKLSel() { const E = this._g2E; return E ? E.d.leitungen.find((l) => l.id === E.lsel) || null : null; }
  _gaKLChange(t) {
    const E = this._g2E, p = t.dataset.p, v = t.value, L = E.lt || null, tgt = L || this._gaKLSel(); if (!tgt) return true;
    if (!L) this._gaKPush();
    if (p === "art") Object.assign(tgt, this._gaKLDef(v)); else if (p === "tiefe") tgt.tiefe = parseFloat(v) || 0; else tgt[p] = v;
    if (p === "verlegung") tgt.tiefe = v === "ober" ? 0 : (tgt.tiefe || 0.3);
    this._render(); return true;
  }
  _gaKLForm(d) {
    const E = this._g2E, L = E.lt, l = L || this._gaKLSel(); if (!l) return "";
    const o = (arr, cur) => arr.map(([v, n]) => `<option value="${v}"${v === cur ? " selected" : ""}>${n}</option>`).join("");
    const zo = [["", "ohne Zone"]].concat(d.zonen.map((z) => [z.id, z.name]));
    const len = this._gaKLLen(l.punkte), lt = `${len.toFixed(1).replace(".", ",")} m`;
    const sel = (p, arr, cur, lab) => `<label>${lab}<select data-f="gaxklp" data-p="${p}">${o(arr, cur)}</select></label>`;
    const body = `<div class="gakgrid">${sel("art", [["haupt", "Hauptleitung"], ["zone", "Zonenleitung"], ["abzweig", "Abzweig"]], l.art, "Art")}${sel("verlegung", [["unter", "unter der Erde"], ["ober", "oberirdisch"]], l.verlegung, "Verlegung")}${sel("material", [["pe32", "PE 32 mm"], ["pe25", "PE 25 mm"], ["tropf16", "Tropfschlauch 16 mm"], ["schlauch", "Gartenschlauch"]], l.material, "Material")}${l.verlegung === "unter" ? sel("tiefe", [["0.2", "20 cm tief"], ["0.3", "30 cm tief"], ["0.4", "40 cm tief"], ["0.5", "50 cm tief"], ["0.8", "80 cm tief"]], String(l.tiefe), "Tiefe") : ""}${sel("zone", zo, l.zone || "", "Zone")}</div>`;
    if (L) return `<div class="gaksheet gakedit"><div><b>Neue Leitung</b><span class="mut sm">${L.punkte.length} Punkte · ${lt}. Tippe auf die Karte, um Punkte zu setzen.</span></div>${body}<div class="gakbar"><button data-act="gaxkltback"${L.punkte.length ? "" : " disabled"}>Punkt zurück</button><button class="on" data-act="gaxkltdone"${L.punkte.length >= 2 ? "" : " disabled"}>Fertig</button><button data-act="gaxkltcancel">Abbrechen</button></div></div>`;
    return `<div class="gaksheet gakedit"><div><b>Leitung</b><span class="mut sm">${E.pi >= 0 ? `Punkt ${E.pi + 1} gewählt, mit den Pfeilen verschieben. ` : "Tippe einen Punkt an, um ihn zu verschieben. "}${l.punkte.length} Punkte · ${lt}${l.von ? " · ab Element" : ""}${l.nach ? " · bis Element" : ""}</span></div>${body}${E.pi >= 0 ? `<div class="gakpad" role="group" aria-label="Punkt verschieben"><span></span><button data-act="gaxkmv" data-x="0" data-y="-1" aria-label="nach oben">▲</button><span></span><button data-act="gaxkmv" data-x="-1" data-y="0" aria-label="nach links">◀</button><button data-act="gaxkltpins" aria-label="Punkt einfügen">+</button><button data-act="gaxkmv" data-x="1" data-y="0" aria-label="nach rechts">▶</button><span></span><button data-act="gaxkmv" data-x="0" data-y="1" aria-label="nach unten">▼</button><span></span></div>` : ""}<div class="gakbar">${E.pi >= 0 ? `<button data-act="gaxkltpins">Punkt einfügen</button><button data-act="gaxkltpdel">Punkt löschen</button>` : ""}<button data-act="gaxkltrev">Richtung umkehren</button><button data-act="gaxkltdel">Löschen</button><button data-act="gaxklt" data-id="">Fertig</button></div></div>`;
  }
  _gaKLAct(a, b) {
    const E = this._g2E; if (!E) return false;
    if (a === "gaxkltnew") this._gaKLStart();
    else if (a === "gaxklt") { if (E.lt) { this._gaKLAdd(b); return true; } const id = b.dataset.id || ""; E.lsel = E.lsel === id ? "" : id; E.sel = ""; E.pi = -1; this._render(); }
    else if (a === "gaxkltpt") { if (E.lt) { this._gaKLAdd(b); return true; } const i = +b.dataset.i; E.pi = E.pi === i ? -1 : i; this._render(); }
    else if (a === "gaxkltpins") {
      const l = this._gaKLSel(); if (!l || E.pi < 0) return true;
      if (l.punkte.length >= GA2_MAX_PT) { this._toast("Mehr als " + GA2_MAX_PT + " Punkte gehen nicht"); return true; }
      const i = Math.min(E.pi, l.punkte.length - 2), p = l.punkte[i], q = l.punkte[i + 1];
      this._gaKPush(); l.punkte.splice(i + 1, 0, [this._gaKR((p[0] + q[0]) / 2), this._gaKR((p[1] + q[1]) / 2)]); E.pi = i + 1; this._render();
    }
    else if (a === "gaxkltpdel") {
      const l = this._gaKLSel(); if (!l || E.pi < 0) return true;
      if (l.punkte.length <= 2) { this._toast("Eine Leitung braucht mindestens 2 Punkte"); return true; }
      this._gaKPush(); l.punkte.splice(E.pi, 1); E.pi = -1; this._gaKLEnds(l); this._render();
    }
    else if (a === "gaxkltback") { if (E.lt) { E.lt.punkte.pop(); this._render(); } }
    else if (a === "gaxkltdone") this._gaKLDone();
    else if (a === "gaxkltcancel") { E.lt = null; this._render(); }
    else if (a === "gaxkltdel") { const l = this._gaKLSel(); if (l) { this._gaKPush(); E.d.leitungen = E.d.leitungen.filter((x) => x.id !== l.id); E.lsel = ""; this._render(); } }
    else if (a === "gaxkltrev") { const l = this._gaKLSel(); if (l) { this._gaKPush(); l.punkte.reverse(); const v = l.von; l.von = l.nach; l.nach = v; this._render(); } }
    else return false;
    return true;
  }
