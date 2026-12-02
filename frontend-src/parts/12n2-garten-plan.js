  /* ================= Modul 10 · Build 6: Gartenplan (Zonen und Symbole auf dem Grundstück) =================
     Der Hintergrund kommt aus Modul 0 (nur lesen: Haus-Umriss, Räume der Etage „Außen“). Platz und Größe der Zonen und die Symbole
     speichert Modul 10 selbst (garten_place, garten_syms): Modul 0 und ältere Versionen bleiben unberührt. Einheiten sind die des Plans,
     P.scale = Einheiten je Meter. Ziehen per Zeiger (Maus und Touch), Tippen wählt, Tippen in den Plan setzt im Platzieren-Modus. */
  _gaMpS() { return (this._gaMp = this._gaMp || { sel: null, kind: "", mode: "", sym: null }); }
  _gaNm(e) { const x = this._hass.states[e]; return (x && x.attributes && x.attributes.friendly_name) || e; }
  _gaSc() { const P = this._grRaw && this._grRaw(); return P && P.scale > 0 ? P.scale : 40; }
  _gaPt(svg, e) {
    const m = svg.getScreenCTM && svg.getScreenCTM(); if (!m) return null;
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(m.inverse()); return { x: q.x, y: q.y };
  }
  _gaSymVal(s) {
    const st = s.e ? this._hass.states[s.e] : null; if (!st) return { txt: "", on: false };
    if (s.k === "valve" || s.k === "tap") return { txt: st.state === "on" || st.state === "open" ? "offen" : "zu", on: st.state === "on" || st.state === "open" };
    const v = parseFloat(st.state); if (!Number.isFinite(v)) return { txt: "kein Wert", on: false };
    return { txt: `${Math.round(v * 10) / 10} ${(st.attributes && st.attributes.unit_of_measurement) || ""}`.trim(), on: false };
  }
  _gaMapBox(P, zs, syms) {
    const xs = [], ys = [], add = (x0, y0, x1, y1) => { xs.push(x0, x1); ys.push(y0, y1); };
    const main = P && (P.floors || []).find((f) => !f.ga && /^(eg|erdgeschoss)$/i.test(f.n)) || (P && (P.floors || []).find((f) => !f.ga));
    const house = main ? (P.items || []).filter((i) => i.t === "r" && i.fl === main.id && !i.ds) : [];
    const lot = P ? (P.floors || []).find((f) => f.ga) : null;
    const lotRooms = lot ? (P.items || []).filter((i) => i.t === "r" && i.fl === lot.id && !i.ds) : [];
    house.concat(lotRooms).forEach((r) => add(r.x, r.y, r.x + r.w, r.y + r.h));
    zs.forEach((z) => { const p = z.pos, c = [p.x + p.w / 2, p.y + p.h / 2], R = Math.hypot(p.w, p.h) / 2; add(c[0] - R, c[1] - R, c[0] + R, c[1] + R); });
    syms.forEach((s) => add(s.x - 30, s.y - 30, s.x + 30, s.y + 30));
    if (!xs.length) { add(0, 0, 1500, 1000); }
    const sc = this._gaSc(), mg = Math.max(60, sc * 2);
    let x0 = Math.min(...xs) - mg, y0 = Math.min(...ys) - mg, x1 = Math.max(...xs) + mg, y1 = Math.max(...ys) + mg;
    if (x1 - x0 < sc * 12) { const c = (x0 + x1) / 2; x0 = c - sc * 6; x1 = c + sc * 6; }
    if (y1 - y0 < sc * 8) { const c = (y0 + y1) / 2; y0 = c - sc * 4; y1 = c + sc * 4; }
    return { x0, y0, x1, y1, house, lotRooms, hasHouse: house.length > 0 };
  }
  _gaZoneState(z) {
    const D = this._gaD || {}, now = Date.now() / 1000;
    if (z.running) return { k: "run", c: "#4ade80", t: `läuft · ${this._gaFmt(Math.max(0, z.left_s || 0))}` };
    if (z.queued) return { k: "q", c: "#38bdf8", t: "wartet" };
    if (D.pause_until > now) return { k: "pause", c: "#94a3b8", t: "Pause" };
    const sx = z.soil ? this._hass.states[z.soil] : null, sv = sx ? parseFloat(sx.state) : NaN;
    if (Number.isFinite(sv) && sv < z.soil_min) return { k: "dry", c: "#fbbf24", t: `trocken · ${Math.round(sv)} %` };
    if (Number.isFinite(sv) && sv >= z.soil_max) return { k: "wet", c: "#38bdf8", t: `feucht · ${Math.round(sv)} %` };
    const pl = z.plan || {};
    return { k: "idle", c: null, t: pl.on && pl.starts && pl.starts.length ? "Zeitplan an" : "aus" };
  }
  _gaMap() {
    this._gaSeen = Date.now(); this._gaPtrInit();
    const D = this._gaD || { zones: [], syms: [], sym_kinds: {} }, mp = this._gaMpS(), adm = this._admin();
    const zs = (D.zones || []), placed = zs.filter((z) => z.pos), loose = zs.filter((z) => !z.pos), syms = D.syms || [];
    const P = this._grPlan();
    if (P === null && !this._gaMapT) { this._gaMapT = setTimeout(() => { this._gaMapT = null; this._render(); }, 900); }
    const B = this._gaMapBox(P && !P.error ? P : null, placed, syms), W = B.x1 - B.x0, H = B.y1 - B.y0, fs = Math.max(9, W / 55), sc = this._gaSc();
    const rot = (p) => (p.r ? ` transform="rotate(${p.r} ${p.x + p.w / 2} ${p.y + p.h / 2})"` : "");
    const pal = ["#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#fbbf24", "#2dd4bf"];
    const pth = (r) => "M" + this._grPoly(r).map((q) => q[0] + " " + q[1]).join("L") + "Z";
    let svg = `<rect x="${B.x0}" y="${B.y0}" width="${W}" height="${H}" rx="${fs}" fill="#1f3a2c" stroke="#3d9a5f" stroke-width="${fs / 8}" ${mp.mode ? 'style="cursor:crosshair"' : ""}/>`;
    B.lotRooms.forEach((r) => { svg += `<path d="${pth(r)}" fill="#2b5a40" fill-opacity=".55" stroke="#4ade80" stroke-opacity=".4" stroke-width="${fs / 10}" pointer-events="none"/>`; });
    if (B.hasHouse) svg += `<g pointer-events="none">${B.house.map((r) => `<path d="${pth(r)}" fill="#cbbfae" stroke="#8a7d6b" stroke-width="${fs / 6}"/>`).join("")}<text x="${(Math.min(...B.house.map((r) => r.x)) + Math.max(...B.house.map((r) => r.x + r.w))) / 2}" y="${(Math.min(...B.house.map((r) => r.y)) + Math.max(...B.house.map((r) => r.y + r.h))) / 2}" text-anchor="middle" font-size="${fs * 1.1}" font-weight="800" fill="#33281c">Haus</text></g>`;
    placed.forEach((z) => {
      const p = z.pos, S = this._gaZoneState(z), i = zs.indexOf(z), c = S.c || pal[i % pal.length], sel = mp.kind === "zone" && mp.sel === z.id, cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      const drops = S.k === "run" ? Array.from({ length: 7 }, (_, j) => `<circle cx="${p.x + p.w * (0.12 + 0.13 * j)}" cy="${p.y + p.h * 0.78}" r="${fs * 0.22}" fill="#bae6fd" opacity=".9"/>`).join("") : "";
      const hs = fs * 0.5, hnd = sel && adm ? [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]].map((q) => `<rect x="${q[0] - hs / 2}" y="${q[1] - hs / 2}" width="${hs}" height="${hs}" fill="#fff" stroke="#2dd4bf" stroke-width="${fs / 14}"/>`).join("") : "";
      svg += `<g data-gzd="${esc(z.id)}" style="cursor:${adm ? "grab" : "pointer"};touch-action:none"><title>${esc(z.name)} · ${esc(S.t)}</title><g${rot(p)}><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${fs * 0.4}" fill="${c}" fill-opacity="${S.k === "run" ? 0.42 : 0.26}" stroke="${c}" stroke-width="${sel ? fs / 5 : fs / 9}"${S.k === "run" || sel ? "" : ` stroke-dasharray="${fs / 2} ${fs / 3}"`}/>${drops}${hnd}</g><text x="${cx}" y="${cy - fs * 0.1}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#fff" pointer-events="none">${esc(z.name)}</text><text x="${cx}" y="${cy + fs * 1.1}" text-anchor="middle" font-size="${fs * 0.8}" fill="#e2e8f0" pointer-events="none">${esc(S.t)}</text></g>`;
    });
    const SC = { valve: ["V", "#fbbf24"], cistern: ["Z", "#38bdf8"], tap: ["H", "#2dd4bf"], sprinkler: ["R", "#4ade80"], soil: ["B", "#f472b6"] };
    syms.forEach((s) => {
      const [ch, c] = SC[s.k] || ["?", "#94a3b8"], v = this._gaSymVal(s), sel = mp.kind === "sym" && mp.sel === s.id, r = fs * 1.05;
      svg += `<g data-gsd="${esc(s.id)}" style="cursor:${adm ? "grab" : "pointer"};touch-action:none"><title>${esc((D.sym_kinds || {})[s.k] || s.k)}${s.n ? " · " + esc(s.n) : ""}${v.txt ? " · " + esc(v.txt) : ""}</title><circle cx="${s.x}" cy="${s.y}" r="${r}" fill="${v.on ? "#4ade80" : c}" stroke="#fff" stroke-width="${sel ? fs / 4 : fs / 12}"/><text x="${s.x}" y="${s.y + fs * 0.32}" text-anchor="middle" font-size="${fs * 0.95}" font-weight="800" fill="#0b1118" pointer-events="none">${ch}</text>${s.n || v.txt ? `<text x="${s.x}" y="${s.y + r + fs * 0.95}" text-anchor="middle" font-size="${fs * 0.75}" fill="#e2e8f0" pointer-events="none" paint-order="stroke" stroke="#0b1118" stroke-width="${fs / 6}">${esc([s.n, v.txt].filter(Boolean).join(" · "))}</text>` : ""}</g>`;
    });
    const hint = mp.mode === "place" ? `Tippe in den Plan: dort liegt die Mitte von „${esc((zs.find((z) => z.id === mp.sel) || {}).name || "")}“.` : mp.mode === "sym" ? "Tippe in den Plan, um das Symbol zu setzen." : adm ? "Zonen und Symbole mit dem Finger oder der Maus verschieben. Antippen zeigt Karte und Werte." : "Antippen zeigt Karte und Werte. Verschieben dürfen nur Admins.";
    const note = P && P.error ? `<div class="mut sm" style="margin-top:6px">Der Grundriss aus Modul 0 ist gerade nicht erreichbar: der Plan zeigt nur das Grundstück.</div>` : !B.hasHouse && P ? `<div class="mut sm" style="margin-top:6px">In Modul 0 gibt es noch kein Haus oder keine Etage „Außen“. Der Gartenplan geht trotzdem; mit einem Grundriss siehst du das Haus als Umriss.</div>` : "";
    const map = `<div class="card gamap"><h2>${ic("grid", 18)}Gartenplan</h2><div class="mut sm" style="margin:0 0 8px">${hint}</div>
      <svg data-gmap="1" viewBox="${B.x0} ${B.y0} ${W} ${H}" role="img" aria-label="Gartenplan mit ${placed.length} Zonen">${svg}</svg>${note}
      ${mp.mode ? `<div class="gabtns"><button class="btn2" data-act="gaxqcancel">Abbrechen</button></div>` : ""}</div>`;
    return `${map}${this._gaMapCard(D, zs, syms, sc)}${this._gaMapLoose(loose, adm)}${this._gaMapSymForm(D, adm)}`;
  }
  _gaMapLoose(loose, adm) {
    if (!loose.length) return "";
    return `<div class="card"><h2>${ic("pin", 18)}Noch nicht platziert</h2><div class="galog">${loose.map((z) => `<div><b>${esc(z.name)}</b><span>${z.area > 0 ? z.area + " m²" : "ohne Fläche"}</span>${adm ? `<button class="btn2" data-act="gaxqplace" data-z="${esc(z.id)}"${this._gaBusy ? " disabled" : ""}>Platzieren</button>` : ""}</div>`).join("")}</div></div>`;
  }
  _gaMapCard(D, zs, syms, sc) {
    const mp = this._gaMpS(), adm = this._admin(), busy = this._gaBusy ? " disabled" : "";
    if (mp.kind === "zone") {
      const z = zs.find((x) => x.id === mp.sel); if (!z || !z.pos) return "";
      const p = z.pos, S = this._gaZoneState(z), m2 = Math.round(p.w * p.h / sc / sc * 10) / 10, run = z.running;
      const fld = (f, l, v, st, mn, mx) => `<label>${l}<input data-f="${f}" type="number" min="${mn}" max="${mx}" step="${st}" value="${esc(String(v))}"></label>`;
      const edit = adm ? `<div class="gazform">${fld("gaxqw", "Breite (m)", Math.round(p.w / sc * 10) / 10, 0.1, 0.3, 80)}${fld("gaxqh", "Tiefe (m)", Math.round(p.h / sc * 10) / 10, 0.1, 0.3, 80)}${fld("gaxqr", "Drehung (Grad)", p.r, 5, 0, 359)}</div>
        <div class="gabtns">${[["←", -1, 0], ["→", 1, 0], ["↑", 0, -1], ["↓", 0, 1]].map(([l, dx, dy]) => `<button class="btn2" data-act="gaxqnud" data-dx="${dx}" data-dy="${dy}" aria-label="Zone verschieben"${busy}>${l}</button>`).join("")}<button class="btn2" data-act="gaxqrm" data-z="${esc(z.id)}"${busy}>Platz entfernen</button></div>` : "";
      return `<div class="card gacur"><h2>${esc(z.name)} <span class="mut sm">${esc(S.t)} · ${m2} m²</span></h2>
        <div class="gabtns">${adm ? (run ? `<button class="btn2" data-act="gaxstop" data-z="${esc(z.id)}"${busy}>Stopp</button>` : `<button class="btn2" data-act="gaxstart" data-z="${esc(z.id)}"${busy}>Wässern ${Math.min(10, z.max_min)} min</button>`) : ""}<button class="btn2" data-act="gaxqgo" data-z="${esc(z.id)}">Zeitplan öffnen</button></div>${edit}</div>`;
    }
    if (mp.kind === "sym") {
      const s = syms.find((x) => x.id === mp.sel); if (!s) return "";
      const v = this._gaSymVal(s);
      return `<div class="card gacur"><h2>${esc((D.sym_kinds || {})[s.k] || s.k)}${s.n ? " · " + esc(s.n) : ""} <span class="mut sm">${esc(v.txt)}</span></h2>
        <div class="mut sm">${s.e ? esc(this._gaNm(s.e)) + " (" + esc(s.e) + ")" : "ohne Entität"}</div>${adm ? `<div class="gabtns"><button class="btn2" data-act="gaxqsymdel" data-id="${esc(s.id)}"${busy}>Symbol löschen</button></div>` : ""}</div>`;
    }
    return "";
  }
  _gaMapSymForm(D, adm) {
    const mp = this._gaMpS(); if (!adm) return "";
    if (!mp.symForm) return `<div class="gabtns"><button class="btn2" data-act="gaxqsymnew"${this._gaBusy ? " disabled" : ""}>Symbol hinzufügen</button></div>`;
    const K = D.sym_kinds || {}, F = mp.symForm, rx = { valve: /^(switch|valve|input_boolean)\./, tap: /^(switch|valve|input_boolean)\./, cistern: /^(sensor|input_number)\./, soil: /^sensor\./ }[F.k];
    const ents = rx ? Object.keys(this._hass.states).filter((e) => rx.test(e)).sort() : [];
    const ko = Object.keys(K).map((k) => `<option value="${k}"${F.k === k ? " selected" : ""}>${esc(K[k])}</option>`).join("");
    const eo = `<option value="">keine Entität</option>` + ents.map((e) => `<option value="${esc(e)}"${F.e === e ? " selected" : ""}>${esc(this._gaNm(e))} (${esc(e)})</option>`).join("");
    return `<div class="card"><h2>${ic("pin", 18)}Symbol setzen</h2><div class="gazform"><label>Art<select data-f="gaxqsk">${ko}</select></label>${rx ? `<label>Entität<select data-f="gaxqse">${eo}</select></label>` : ""}<label>Name (optional)<input data-f="gaxqsn" maxlength="30" value="${esc(F.n || "")}"></label></div>
      <div class="gabtns"><button class="btn2" data-act="gaxqsymset">Im Plan setzen</button><button class="btn2" data-act="gaxqsymcancel">Abbrechen</button></div></div>`;
  }
  _gaMapChange(f, t) {
    const mp = this._gaMpS(), D = this._gaD || {};
    if (f === "gaxqsk" && mp.symForm) { mp.symForm.k = t.value; mp.symForm.e = ""; this._render(); return true; }
    if (f === "gaxqse" && mp.symForm) { mp.symForm.e = t.value; return true; }
    if (f === "gaxqsn" && mp.symForm) { mp.symForm.n = t.value; return true; }
    if (f === "gaxqw" || f === "gaxqh" || f === "gaxqr") {
      const z = (D.zones || []).find((x) => x.id === mp.sel); if (!z || !z.pos) return true;
      const sc = this._gaSc(), p = { ...z.pos }, v = parseFloat(String(t.value).replace(",", "."));
      if (!Number.isFinite(v)) return true;
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      if (f === "gaxqw") p.w = Math.round(Math.min(80, Math.max(0.3, v)) * sc); else if (f === "gaxqh") p.h = Math.round(Math.min(80, Math.max(0.3, v)) * sc); else p.r = ((Math.round(v) % 360) + 360) % 360;
      p.x = Math.round(cx - p.w / 2); p.y = Math.round(cy - p.h / 2);
      this._gaPlace(z.id, p);
      return true;
    }
    return false;
  }
  _gaPlace(zid, pos) {
    const sc = this._gaSc(), area = pos ? Math.round(pos.w * pos.h / sc / sc * 10) / 10 : undefined;
    return this._gaCall("garten_place", pos ? { zid, pos, area } : { zid, pos: null }, pos ? "Platz gespeichert" : "Platz entfernt");
  }
  _gaMapAct(a, b) {
    const mp = this._gaMpS(), D = this._gaD || {}, sc = this._gaSc();
    if (a === "gaxqplace") { mp.sel = b.dataset.z; mp.kind = "zone"; mp.mode = "place"; mp.symForm = null; this._render(); }
    else if (a === "gaxqcancel") { mp.mode = ""; mp.sym = null; this._render(); }
    else if (a === "gaxqgo") { this._gaT = "pl"; try { localStorage.setItem("fh_ga_tab", "pl"); } catch (_) { /* privater Modus */ } this._render(); }
    else if (a === "gaxqrm") { mp.sel = null; mp.kind = ""; this._gaPlace(b.dataset.z, null); }
    else if (a === "gaxqnud") {
      const z = (D.zones || []).find((x) => x.id === mp.sel); if (!z || !z.pos) return;
      this._gaPlace(z.id, { ...z.pos, x: z.pos.x + Math.round(+b.dataset.dx * 0.5 * sc), y: z.pos.y + Math.round(+b.dataset.dy * 0.5 * sc) });
    }
    else if (a === "gaxqsymnew") { mp.symForm = { k: "valve", e: "", n: "" }; this._render(); }
    else if (a === "gaxqsymcancel") { mp.symForm = null; mp.mode = ""; mp.sym = null; this._render(); }
    else if (a === "gaxqsymset") { if (!mp.symForm) return; mp.sym = { ...mp.symForm }; mp.mode = "sym"; mp.symForm = null; this._render(); }
    else if (a === "gaxqsymdel") { const id = b.dataset.id; mp.sel = null; mp.kind = ""; this._gaCall("garten_syms", { syms: ((D.syms || []).filter((s) => s.id !== id)) }, "Symbol gelöscht"); }
  }
  /* Zeiger: ein Listener für den ganzen Dialog; Ziehen von Zonen und Symbolen, Tippen wählt, Tippen in den Plan setzt */
  _gaPtrInit() {
    if (this._gaPtrOk || !this.shadowRoot) return;
    this._gaPtrOk = true;
    this.shadowRoot.addEventListener("pointerdown", (e) => this._gaPd(e));
  }
  _gaPd(e) {
    const svg = e.target && e.target.closest && e.target.closest("svg[data-gmap]"); if (!svg || e.button > 0) return;
    const pt = this._gaPt(svg, e); if (!pt) return;
    const mp = this._gaMpS(), D = this._gaD || {}, zg = e.target.closest("[data-gzd]"), sg = e.target.closest("[data-gsd]");
    if (!zg && !sg) {
      if (!this._admin()) return;
      if (mp.mode === "place" && mp.sel) {
        const z = (D.zones || []).find((x) => x.id === mp.sel), sc = this._gaSc(); if (!z) return;
        const side = z.area > 0 ? Math.sqrt(z.area) * sc : 0, w = Math.round(side || 4 * sc), h = Math.round(side || 3 * sc);
        mp.mode = ""; this._gaPlace(z.id, { x: Math.round(pt.x - w / 2), y: Math.round(pt.y - h / 2), w, h, r: 0 });
      } else if (mp.mode === "sym" && mp.sym) {
        const s = { id: "", k: mp.sym.k, e: mp.sym.e, n: mp.sym.n, x: Math.round(pt.x), y: Math.round(pt.y) };
        mp.mode = ""; mp.sym = null; this._gaCall("garten_syms", { syms: [...(D.syms || []), s] }, "Symbol gesetzt");
      } else if (mp.sel) { mp.sel = null; mp.kind = ""; this._render(); }
      return;
    }
    const kind = zg ? "zone" : "sym", id = zg ? zg.dataset.gzd : sg.dataset.gsd, sel = kind === "zone" ? "[data-gzd]" : "[data-gsd]";
    const obj = kind === "zone" ? (D.zones || []).find((x) => x.id === id) : (D.syms || []).find((x) => x.id === id);
    if (!obj || (kind === "zone" && !obj.pos)) return;
    const o0 = kind === "zone" ? { x: obj.pos.x, y: obj.pos.y } : { x: obj.x, y: obj.y }, dr = { dx: 0, dy: 0, moved: false };
    const adm = this._admin() && !this._gaBusy && !mp.mode;
    const mv = (ev) => {
      const q = this._gaPt(svg, ev); if (!q) return;
      dr.dx = q.x - pt.x; dr.dy = q.y - pt.y;
      if (!dr.moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return;
      if (!adm) return;
      dr.moved = true; ev.preventDefault();
      const g = this.shadowRoot.querySelector(`${sel}[${kind === "zone" ? "data-gzd" : "data-gsd"}="${id}"]`);
      if (g) g.setAttribute("transform", `translate(${dr.dx} ${dr.dy})`);
    };
    const up = () => {
      window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      if (dr.moved && adm) {
        const nx = Math.round(o0.x + dr.dx), ny = Math.round(o0.y + dr.dy);
        if (kind === "zone") this._gaPlace(id, { ...obj.pos, x: nx, y: ny });
        else this._gaCall("garten_syms", { syms: (D.syms || []).map((s) => (s.id === id ? { ...s, x: nx, y: ny } : s)) }, "Symbol verschoben");
      } else { mp.sel = id; mp.kind = kind; mp.symForm = null; this._render(); }
    };
    window.addEventListener("pointermove", mv, { passive: false }); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  }
