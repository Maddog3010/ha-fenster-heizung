  /* ================= Modul 10 · neue Karte (Build 15): zeigt den Garten aus Datenmodell 2, ohne etwas zu schalten ================= */
  _gaKLoad() {
    if (this._g2Busy || this._g2) return;
    this._g2Busy = true;
    this._hass.callWS({ type: "fenster_heizung/garten2_get" })
      .then((r) => { this._g2 = r; })
      .catch(() => { this._g2 = { err: true }; })
      .finally(() => { this._g2Busy = false; this._render(); });
  }
  _gaKSaison(g) {
    const s = (g.garten || {}).saison || "auto", w = this._g2Sai || s;
    if (w !== "auto") return w;
    const m = new Date().getMonth() + 1;
    return m >= 3 && m <= 5 ? "fruehling" : m >= 6 && m <= 8 ? "sommer" : m >= 9 && m <= 11 ? "herbst" : "winter";
  }
  /* Zone des neuen Gartens → Zustand aus dem laufenden Garten (Ventil gleich Entität) */
  _gaKZstate(z) {
    const zs = ((this._gaD || {}).zones) || [];
    const hit = z.ventil ? zs.find((x) => x.entity === z.ventil) : null;
    if (!z.ventil || !hit) return { k: "frei", t: z.ventil ? "kein Ventil gefunden" : "ohne Ventil", run: false, left: 0 };
    if (hit.running) return { k: "run", t: "läuft · noch " + this._gaFmt(hit.left_s), run: true, left: hit.left_s, total: hit.total_s || 0 };
    const bad = !hit.state || hit.state === "unavailable" || hit.state === "unknown";
    return bad ? { k: "bad", t: "nicht erreichbar", run: false } : hit.queued ? { k: "wait", t: "wartet", run: false } : { k: "ok", t: "bereit", run: false };
  }
  _gaKScene(g, kat, sai, sel, edit, ex0) {
    const G = g.garten, B = G.breite, T = G.tiefe, f = 10;
    const grund = { fruehling: "#3f7d3c", sommer: "#2c6a38", herbst: "#6f6a34", winter: "#7f93a6" }[sai];
    const boden = { fruehling: "#7a5230", sommer: "#6b4627", herbst: "#5d3f25", winter: "#8b8f99" }[sai];
    const lauf = { fruehling: "#4fae55", sommer: "#2fa04a", herbst: "#c9803a", winter: "#a9b7c4" }[sai];
    const zc = (id) => { const i = (g.zonen || []).findIndex((z) => z.id === id); return i < 0 ? "" : GA2_ZC[i % GA2_ZC.length]; };
    const zst = {}; (g.zonen || []).forEach((z) => { zst[z.id] = this._gaKZstate(z); });
    let s = `<svg class="gakmap${(ex0 || {}).mm ? " gakmm" : ""}"${edit ? ' data-act="gaxkmap"' : ""} viewBox="${((ex0 || {}).view || [0, 0, B * f, T * f]).join(" ")}" role="img" aria-label="Gartenkarte" preserveAspectRatio="xMidYMid meet"><rect width="${B * f}" height="${T * f}" fill="${grund}" rx="4"/>`;
    for (let x = 10; x < B; x += 5) s += `<line x1="${x * f}" y1="0" x2="${x * f}" y2="${T * f}" stroke="#fff" stroke-opacity=".05"/>`;
    for (let y = 5; y < T; y += 5) s += `<line x1="0" y1="${y * f}" x2="${B * f}" y2="${y * f}" stroke="#fff" stroke-opacity=".05"/>`;
    const els = (g.elemente || []).slice().sort((a, b) => ({ flaeche: 0, objekt: 1, technik: 2, pflanze: 3 }[(kat[a.typ] || {}).art] || 0) - ({ flaeche: 0, objekt: 1, technik: 2, pflanze: 3 }[(kat[b.typ] || {}).art] || 0));
    for (const e of els) {
      const k = kat[e.typ] || { art: "objekt", name: e.typ }, x = e.x * f, y = e.y * f, w = e.b * f, h = e.t * f, cx = x + w / 2, cy = y + h / 2;
      const col = zc(e.zone), run = e.zone && (zst[e.zone] || {}).run, on = sel === e.id || ((ex0 || {}).multi || []).includes(e.id);
      const fill = k.art === "flaeche" ? (/rasen|wiese/.test(e.typ) ? lauf : /weg|kies|pflaster|tritt/.test(e.typ) ? "#a8a29a" : boden) : k.art === "pflanze" ? lauf : k.art === "technik" ? "#38bdf8" : /haus|garage|carport|schuppen/.test(e.typ) ? "#9aa3b2" : "#b08968";
      let sh;
      if (k.art === "pflanze" && e.typ !== "hecke" && e.typ !== "weinreben") { const r = Math.max(w, h) / 2; sh = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" fill-opacity=".85"/>`; }
      else if (k.art === "technik") { const r = Math.max(5, Math.min(w, h) / 2); sh = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#0b1220" stroke-opacity=".5"/>`; }
      else sh = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k.art === "flaeche" ? 5 : 2}" fill="${fill}" fill-opacity="${k.art === "flaeche" ? ".9" : "1"}" stroke="#0b1220" stroke-opacity=".35"/>`;
      const ring = col ? `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="8" fill="none" stroke="${col}" stroke-width="${run ? 3 : 2}"${run ? ' class="gakrun"' : ' stroke-opacity=".8"'}/>` : "";
      const lab = e.name || k.name, fs = 7, fits = w > lab.length * 4.2 && h >= 9;
      s += `<g class="gakel${on ? " on" : ""}" data-act="gaxkel" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="${esc(lab)}" transform="rotate(${e.drehung || 0} ${cx} ${cy})">${ring}${sh}${fits ? `<text x="${cx}" y="${cy + 2.5}" text-anchor="middle" font-size="${fs}" fill="#fff" stroke="#000" stroke-opacity=".35" stroke-width=".4" paint-order="stroke">${esc(lab)}</text>` : ""}${on ? `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="8" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 3"/>` : ""}</g>`;
    }
    const ex = ex0 || {};
    for (const l of g.leitungen || []) {
      const pts = (l.punkte || []).map((p) => `${p[0] * f},${p[1] * f}`).join(" "), col = zc(l.zone) || (l.art === "haupt" ? "#38bdf8" : "#7dd3fc"), on = ex.lsel === l.id;
      s += `<g class="gaklt${on ? " on" : ""}"${edit ? ` data-act="gaxklt" data-id="${esc(l.id)}" tabindex="0" role="button" aria-label="Leitung"` : ""}>${edit ? `<polyline points="${pts}" fill="none" stroke="transparent" stroke-width="9" stroke-linecap="round"/>` : ""}${on ? `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="${l.art === "haupt" ? 6 : 5}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".55"/>` : ""}<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${l.art === "haupt" ? 3 : 2}" stroke-linecap="round" stroke-linejoin="round"${l.verlegung === "unter" ? ' stroke-dasharray="7 4"' : ""} stroke-opacity=".9"/></g>`;
    }
    if (ex.draw && ex.draw.length) {
      const pts = ex.draw.map((p) => `${p[0] * f},${p[1] * f}`).join(" ");
      s += `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="3 3" stroke-linecap="round" pointer-events="none"/>` + ex.draw.map((p, n) => `<circle cx="${p[0] * f}" cy="${p[1] * f}" r="${n === 0 ? 4 : 3}" fill="${n === 0 ? "#4ade80" : "#fff"}" stroke="#0b1220" pointer-events="none"/>`).join("");
    }
    if (ex.pts && ex.pts.length) {
      const hr = Math.max(2.2, 5 / (ex.z || 1));
      s += ex.pts.map((p, n) => `<g data-act="gaxkltpt" data-i="${n}" tabindex="0" role="button" aria-label="Leitungspunkt ${n + 1}"><circle cx="${p[0] * f}" cy="${p[1] * f}" r="${hr * 2}" fill="transparent"/><circle cx="${p[0] * f}" cy="${p[1] * f}" r="${hr}" fill="${n === ex.pi ? "#fbbf24" : n === 0 ? "#4ade80" : "#fff"}" stroke="#0b1220" stroke-width="${hr / 4}"/></g>`).join("");
    }
    if (sai === "winter") s += `<rect width="${B * f}" height="${T * f}" rx="4" fill="#dbeafe" fill-opacity=".12" pointer-events="none"/>`;
    return s + "</svg>";
  }
  _gaKarte() {
    this._gaSeen = Date.now();
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    if (!this._gaD && !this._gaBusyL) this._gaLoad();
    const raw = this._g2, adm = this._admin();
    if (!raw) return `<div class="card"><h2>${ic("drop", 18)}Karte</h2><div class="mut">Lade …</div></div>`;
    if (raw.err || !raw.garten) return `<div class="card"><h2>${ic("drop", 18)}Karte</h2><div class="gasoon">${ic("info", 20)}<div class="mut">Der neue Garten ist gerade nicht erreichbar. Versuche es gleich noch einmal.</div></div></div>`;
    if (this._g2E) return this._gaKEdit(raw);
    const leer = !(raw.garten.elemente || []).length && !!raw.demo;
    const g = leer ? raw.demo : raw.garten, kat = {};
    (raw.katalog || []).forEach((k) => { kat[k.typ] = k; });
    const sai = this._gaKSaison(g), sel = this._g2Sel || "", wall = !!this._g2Wall, ans = this._g2Ans === "plan" ? "plan" : "szene";
    const SN = { auto: "Auto", fruehling: "Frühling", sommer: "Sommer", herbst: "Herbst", winter: "Winter" };
    const sbar = `<div class="gakbar" role="group" aria-label="Jahreszeit">${["auto", "fruehling", "sommer", "herbst", "winter"].map((k) => `<button class="${(this._g2Sai || "auto") === k ? "on" : ""}" data-act="gaxksai" data-k="${k}">${SN[k]}</button>`).join("")}</div>`;
    const zs = g.zonen || [];
    const runs = zs.filter((z) => this._gaKZstate(z).run).length;
    const L = (this._gaD || {}).liters;
    const chips = `<div class="gachips"><span class="gachip" style="--c:#4ade80"><i></i>Jahreszeit <b>${SN[sai]}</b></span><span class="gachip" style="--c:${runs ? "#38bdf8" : "#94a3b8"}"><i></i>${runs ? runs + " Zone" + (runs > 1 ? "n" : "") + " läuft" : "Alles ruhig"}</span>${L ? `<span class="gachip" style="--c:#a78bfa"><i></i>Heute <b>${Math.round(L.today)} l</b></span>` : ""}<span class="gachip" style="--c:#fbbf24"><i></i>${(g.elemente || []).length} Elemente</span></div>`;
    const zl = zs.length ? `<div class="gakz">${zs.map((z, i) => { const st = this._gaKZstate(z), n = (g.elemente || []).filter((e) => e.zone === z.id).length; return `<div class="gakzr" style="--c:${GA2_ZC[i % GA2_ZC.length]}"><i></i><b>${esc(z.name)}</b><span class="mut sm">${n} Element${n === 1 ? "" : "e"}</span><span class="gakzs ${st.k}">${esc(st.t)}</span>${leer ? "" : this._gaKZctl(g, z)}</div>`; }).join("")}</div>` : "";
    let info = "";
    const se = (g.elemente || []).find((e) => e.id === sel);
    if (se) {
      const k = kat[se.typ] || { name: se.typ, gruppe: "" }, z = zs.find((x) => x.id === se.zone);
      if (z && ans !== "plan") info = this._gaKZkarte(g, z, se, kat);
      else info = `<div class="gaksheet"><div><b>${esc(se.name || k.name)}</b><span class="mut sm">${esc(k.name)} · ${se.b} × ${se.t} m${se.drehung ? " · " + se.drehung + "°" : ""}${z ? " · Zone " + esc(z.name) : ""}</span>${this._gaKWas(se)}</div><span style="display:flex;gap:6px">${this._gaVerlegbar(se.typ) ? `<button class="btn2" data-act="gaxgopen" data-id="${esc(se.id)}" data-demo="${leer ? 1 : 0}">Verlegen</button>` : ""}<button class="btn2" data-act="gaxkel" data-id="">Schließen</button></span></div>`;
    }
    const demo = leer ? `<div class="gasoon" style="margin-bottom:8px">${ic("info", 20)}<div><b>Beispielgarten.</b> <span class="mut">Dein Garten ist noch leer. Das Bearbeiten kommt mit dem Baukasten (Build 16).${adm ? " Wenn du magst, übernimmst du das Beispiel schon jetzt als Startpunkt." : ""}</span>${adm ? `<div style="margin-top:6px"><button class="btn2" data-act="gaxkdemo"${this._gaBusy ? " disabled" : ""}>Beispiel übernehmen</button></div>` : ""}</div></div>` : "";
    return `<div class="card gakcard${wall ? " gakwall" : ""}">${wall && this._g2Lock ? `<button class="gaklock" data-act="gaxkunlock" aria-label="Wandtablet entsperren"></button>` : ""}<div class="gakhd"><h2>${ic("drop", 18)}Karte <span class="gasmr">Neu</span></h2><span style="display:flex;gap:6px">${adm && !wall ? `<button class="btn2" data-act="gaxkedit">Bearbeiten</button>` : ""}<span class="gakbar" style="margin:0" role="group" aria-label="Ansicht"><button class="${ans === "plan" ? "" : "on"}" data-act="gaxkans" data-k="szene">Szene</button><button class="${ans === "plan" ? "on" : ""}" data-act="gaxkans" data-k="plan">Plan</button></span><button class="btn2" data-act="gaxkwall" aria-pressed="${wall}">${wall ? "Zurück" : "Wandtablet"}</button></span></div>${demo}${chips}${sbar}${ans === "plan" ? this._gaKScene(g, kat, sai, sel) : this._gaKIsoLayout(g, kat, sai, sel, leer, info)}<div class="gakleg mut sm" aria-hidden="true"><span><i class="ring"></i>Ring = Zone</span><span><i class="dash"></i>unter der Erde</span><span><i class="solid"></i>oberirdisch</span><span><i class="pulse"></i>läuft gerade</span></div>${ans === "plan" ? info : ""}${leer ? "" : this._gaKSt(g)}${ans === "plan" ? zl : ""}</div>`;
  }
  _gaKWas(e) {
    const kp = this._gaPKat(), l = (e.pflanzen || []).map((x) => { const p = kp[x.pflanze]; return p ? `${p.name}${x.sorte ? " (" + x.sorte + ")" : ""} ${x.menge}×` : ""; }).filter(Boolean);
    return l.length ? `<span class="sm">Hier wächst: ${esc(l.join(", "))}</span>` : "";
  }
  _gaKAct(a, b) {
    if (this._g2Wall) { if (this._g2Lock) { this._g2Lock = false; this._gaWallArm(); this._render(); return; } this._gaWallArm(); }
    if (a === "gaxksteu" || a === "gaxkuebern" || a === "gaxknotaus") { this._gaKStAct(a, b); return; }
    if (a.startsWith("gaxkq")) { this._gaQAct(a, b); return; }
    if (a === "gaxkdreh") { this._gaAns4 = ((this._gaAns4 || 0) + (+b.dataset.d || 1) + 4) % 4; this._gaZ = { s: 1, x: 0, y: 0 }; this._render(); return; }
    if (a === "gaxklicht") { this._gaLichtAus = !this._gaLichtAus; this._render(); return; }
    if (a === "gaxkeb") { const e = this._gaEbenen(), k = b.dataset.k; this._gaEb = { ...e, [k]: !e[k] }; this._render(); return; }
    if (a === "gaxkwx") { this._gaWxAus = !this._gaWxAus; this._render(); return; }
    if (a === "gaxkzoom") { this._gaZStep(+b.dataset.d); return; }
    if (a === "gaxkel" && this._gaZmoved && Date.now() - this._gaZmoved < 350) return;
    if (a === "gaxkfach") { this._g2Fach = !this._g2Fach; this._render(); return; }
    if (a === "gaxkpause") { const h = +b.dataset.h; this._gaCall("garten_pause", { hours: h }, h ? "Pause für 24 Stunden" : "Pause beendet"); return; }
    if (a === "gaxkans") { this._g2Ans = b.dataset.k === "plan" ? "plan" : "szene"; this._render(); return; }
    if (a === "gaxkbv") { this._g2AnV = b.dataset.k; this._render(); return; }
    if (a === "gaxkba") { this._g2AnA = b.dataset.k; this._render(); return; }
    if (a === "gaxkedit") { if (this._g2 && this._g2.garten) this._gaKStart(this._g2); return; }
    if (this._g2E && a !== "gaxkel" && a !== "gaxksai" && a !== "gaxkwall" && this._gaKEditAct(a, b)) return;
    if (a === "gaxksai") { this._g2Sai = b.dataset.k === "auto" ? "" : b.dataset.k; this._render(); }
    else if (a === "gaxkel") { if (this._g2E) { this._gaKTap(b, true); return; } const id = b.dataset.id || ""; this._g2Sel = this._g2Sel === id ? "" : id; this._render(); }
    else if (a === "gaxkwall") { this._g2Wall = !this._g2Wall; this._g2Lock = false; this._gaWallArm(); this._render(); }
    else if (a === "gaxkdemo") {
      if (!this._admin()) { this._toast("Nur für Admins"); return; }
      if (this._gaBusy || !(this._g2 && this._g2.demo)) return;
      this._gaBusy = true; this._render();
      this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: this._g2.demo })
        .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten, err: false }; this._toast("Beispielgarten übernommen"); })
        .catch((e) => this._toast((e && e.message) || "Fehlgeschlagen"))
        .finally(() => { this._gaBusy = false; this._render(); });
    }
  }
