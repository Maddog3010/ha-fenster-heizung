  /* ================= Modul 10 · Reiter „Verlegen“ und Großansicht (Build 35) ================= */
  _gaVerlegbar(typ) { return GA2_VERLEGBAR.includes(typ); }
  _gaVerlegen() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    const raw = this._g2;
    if (!raw) return `<div class="card"><h2>${ic("drop", 18)}Verlegen</h2><div class="mut">Lade …</div></div>`;
    const leer = !((raw.garten || {}).elemente || []).length && !!raw.demo, g = leer ? raw.demo : raw.garten, kat = {};
    (raw.katalog || []).forEach((k) => { kat[k.typ] = k; });
    const els = (g.elemente || []).filter((e) => this._gaVerlegbar(e.typ));
    const rows = els.map((e) => {
      const k = kat[e.typ] || { name: e.typ }, inn = e.innen, z = (g.zonen || []).find((x) => x.id === e.zone);
      const sub = inn ? `${inn.reihen} Reihe${inn.reihen === 1 ? "" : "n"} · Tropfer alle ${Math.round(inn.tropfer * 100)} cm${inn.nebel ? " · " + inn.nebel + " Nebeldüsen" : ""}${inn.sensor ? " · Sensor" : ""}` : "noch nicht verlegt";
      return `<button class="gavg" data-act="gaxgopen" data-id="${esc(e.id)}" data-demo="${leer ? 1 : 0}" style="--c:${inn ? "#2fbf71" : "#b9c1c9"}"><span class="gavgi" aria-hidden="true">${inn ? "✓" : "＋"}</span><span class="gavgt"><b>${esc(e.name || k.name)}</b><span class="mut sm">${esc(k.name)} · ${e.b} × ${e.t} m${z ? " · Zone " + esc(z.name) : ""}</span><span class="sm">${esc(sub)}</span></span><span class="gaizc" aria-hidden="true">›</span></button>`;
    }).join("");
    return `<div class="card"><h2>${ic("drop", 18)}Verlegen</h2><p class="mut" style="margin-top:0">Hier legst du fest, was in Hochbeeten, Beeten und Gewächshäusern liegt: Reihen mit Tropfschlauch, Tropfer, Zuleitung, Sensoren und im Gewächshaus Sprühnebel und Lüfter. Die Großansicht zeigt alles im Schnitt, die Reihen erscheinen danach auch auf der Karte.</p>${leer ? `<div class="gasoon" style="margin-bottom:8px">${ic("info", 20)}<div class="mut">Das ist der Beispielgarten. Ansehen geht, speichern erst, wenn du einen eigenen Garten hast.</div></div>` : ""}${rows || `<div class="mut">Im Garten gibt es noch kein Hochbeet, Beet oder Gewächshaus. Lege eins im Reiter Bauen an.</div>`}</div>`;
  }
  _gaGrOpen(id, demo) {
    const raw = this._g2 || {}, g = demo ? raw.demo : raw.garten, e = ((g || {}).elemente || []).find((x) => x.id === id);
    if (!e) return;
    this._gaGr = { id, demo: !!demo, tool: "", det: false, typ: e.typ, name: e.name, b: e.b, t: e.t, innen: e.innen ? { ...e.innen } : null, res: null, busy: false, dirty: false, z: 1, err: "" };
    try { const sai = this._gaKSaison(g); this._gaSzLoad(this._gaSzKey(g, sai, !!demo), sai, !!demo); } catch (_) { /* Übersicht ist nur ein Zusatz */ }
    this._gaGrLoad();
  }
  _gaGrLoad() {
    const G = this._gaGr; if (!G) return;
    const sai = this._g2 && this._g2.garten ? this._gaKSaison(G.demo ? this._g2.demo : this._g2.garten) : "sommer";
    const req = { type: "fenster_heizung/garten2_gross", eid: G.id, saison: sai, demo: G.demo };
    if (G.innen) req.innen = G.innen;
    const tok = (G.tok || 0) + 1; G.tok = tok; G.busy = true; this._render();
    this._hass.callWS(req)
      .then((r) => { if (this._gaGr !== G || G.tok !== tok) return; G.res = r; if (!G.innen) G.innen = { ...r.innen }; G.err = ""; })
      .catch((e) => { if (this._gaGr === G) G.err = (e && e.message) || "Großansicht nicht verfügbar"; })
      .finally(() => { if (this._gaGr === G && G.tok === tok) G.busy = false; this._render(); });
  }
  _gaGrSet(k, v) {
    const G = this._gaGr; if (!G || !G.innen) return;
    G.innen = { ...G.innen, [k]: v }; G.dirty = true;
    clearTimeout(this._gaGrT); this._gaGrT = setTimeout(() => this._gaGrLoad(), 180);
    this._render();
  }
  _gaGross() {
    const G = this._gaGr; if (!G) return "";
    const r = G.res, I = G.innen || {}, haus = /gewaechshaus|wintergarten/.test(G.typ), adm = this._admin();
    const num = (v, d) => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",");
    const K = r ? r.kennzahlen : null;
    const stats = K ? `<span><span class="mut">Tropfschlauch</span> <b>${num(K.reihen_m, 1)} m</b></span><span><span class="mut">Rohr</span> <b>${num(K.rohr_m, 1)} m</b></span><span><span class="mut">Tropfer</span> <b>${K.tropfer}</b></span>${K.nebel ? `<span><span class="mut">Düsen</span> <b>${K.nebel}</b></span>` : ""}<span><span class="mut">Durchfluss</span> <b>${num(K.lpm, 1)} l/min</b></span>` : "";
    const step = (k, d, lab, txt) => `<div class="gagt"><span class="gagl">${lab}</span><button data-act="gaxgstep" data-k="${k}" data-d="${-d}" aria-label="${lab} weniger">−</button><b>${txt}</b><button data-act="gaxgstep" data-k="${k}" data-d="${d}" aria-label="${lab} mehr">+</button></div>`;
    const tog = (k, lab) => `<button class="gagtog${I[k] ? " on" : ""}" data-act="gaxgtog" data-k="${k}" aria-pressed="${!!I[k]}">${lab}</button>`;
    const grp = G.innen ? {
      reihen: [ "≡", "Reihen", `${haus ? step("beete", 1, "Beete", I.beete || 1) : ""}${step("reihen", 1, "Reihen", I.reihen)}` ],
      tropfer: [ "•", "Tropfer", `${step("tropfer", 0.05, "Abstand", Math.round(I.tropfer * 100) + " cm")}${step("lph", 0.4, "Leistung", num(I.lph, 1) + " l/h")}${haus ? step("nebel", 1, "Nebeldüsen", I.nebel || 0) : ""}` ],
      zu: [ "／", "Zuleitung", `<div class="gagt"><span class="gagl">Zuleitung</span><button class="${I.zuleitung === "links" ? "on" : ""}" data-act="gaxgzu" data-k="links">links</button><button class="${I.zuleitung === "rechts" ? "on" : ""}" data-act="gaxgzu" data-k="rechts">rechts</button></div>` ],
      sens: [ "◉", "Sensoren", `<div class="gagt">${tog("sensor", "Bodensensor")}${haus ? tog("luefter", "Lüfter") + tog("klima", "Klimasensor") : ""}</div>` ],
      vorl: [ "▤", "Vorlagen", r && r.vorlagen && r.vorlagen.length ? `<label class="gagl">Vorlage<select data-f="gaxgvorl"><option value="">Vorlage einfügen …</option>${r.vorlagen.map((v) => `<option value="${esc(v.key)}">${esc(v.name)}</option>`).join("")}</select></label>` : `<span class="mut sm">Keine Vorlagen für dieses Objekt.</span>` ],
    } : null;
    const rail = grp ? `<div class="gagrail" role="toolbar" aria-label="Werkzeuge">${Object.keys(grp).map((k) => `<button class="${G.tool === k ? "on" : ""}" data-act="gaxgtool" data-k="${k}" aria-pressed="${G.tool === k}" aria-label="${grp[k][1]}" title="${grp[k][1]}">${grp[k][0]}</button>`).join("")}</div>${G.tool && grp[G.tool] ? `<div class="gagfly" aria-label="${grp[G.tool][1]}"><b class="gagfh">${grp[G.tool][1]}</b>${grp[G.tool][2]}</div>` : ""}` : "";
    const leg = r ? `<ol class="gagleg">${r.legende.map((x) => `<li><i>${x.n}</i>${esc(x.t)}</li>`).join("")}</ol>` : "";
    const z = G.z || 1, zp = Math.round((z - 1) / 2 * 100);
    const save = adm && !G.demo ? `<button class="gagdone" data-act="gaxgsave"${G.busy || !G.dirty ? " disabled" : ""}>Fertig</button>` : "";
    const sc = this._gaSz && this._gaSz.r && this._gaSz.r.svg ? this._gaSz.r : null;
    let mini = "";
    if (sc) {
      const gg = G.demo ? (this._g2 || {}).demo : (this._g2 || {}).garten, el = ((gg || {}).elemente || []).find((x) => x.id === G.id), an = (sc.anker || {})[el && el.zone] || null;
      const vb = (sc.svg.match(/viewBox="([^"]+)"/) || [])[1], [vx, vy, vw, vh] = vb ? vb.split(" ").map(Number) : [0, 0, 1, 1];
      const mk = an ? `<rect x="${an.x - vw * 0.09}" y="${an.y - vh * 0.09}" width="${vw * 0.18}" height="${vh * 0.18}" rx="6" fill="none" stroke="#e0a82e" stroke-width="${Math.max(3, vw / 90)}"/>` : "";
      const s = sc.svg, j = s.lastIndexOf("</svg>");
      mini = `<div class="gagmini" aria-hidden="true">${s.slice(0, j).replace(/<svg /, '<svg width="100%" height="100%" ') + mk + s.slice(j)}</div>`;
    }
    const det = G.det && K ? `<div class="gagdet">${[["Tropfschlauch", num(K.reihen_m, 1) + " m"], ["Rohr", num(K.rohr_m, 1) + " m"], ["Tropfer", K.tropfer], ...(K.nebel ? [["Düsen", K.nebel]] : []), ["Durchfluss", num(K.lpm != null ? K.lpm : K.durchfluss_lpm || 0, 1) + " l/min"], ...(K.kosten != null ? [["Kosten", "≈ " + Math.round(K.kosten) + " €"]] : [])].map(([k2, v]) => `<div><span class="mut">${k2}</span><b>${v}</b></div>`).join("")}<span class="mut sm">Die Stückliste mit Preisen steht im Reiter Bauen › Stückliste.</span></div>` : "";
    return `<div class="gagross${G.det ? " hasdet" : ""}" role="dialog" aria-modal="true" aria-label="Großansicht ${esc(G.name || G.typ)}">
      <div class="gagbg">${r ? `<div class="gagin" style="transform:scale(${z})">${r.svg}</div>` : `<div class="gagload">${G.err ? esc(G.err) : "Lade …"}</div>`}</div>
      <div class="gagtitle">${esc(G.name || ((this._g2.katalog || []).find((k) => k.typ === G.typ) || {}).name || G.typ)} · Verlegen${G.busy ? ' <span class="mut">…</span>' : ""}</div>
      <div class="gagtop">${G.dirty ? `<span class="gagdirty">Nicht gespeichert</span>` : ""}${save}<button data-act="gaxgclose">${G.dirty ? "Verwerfen" : "Schließen"}</button></div>
      ${rail}
      <div class="gagzoom" aria-label="Zoom"><button data-act="gaxgzoom" data-d="1" aria-label="Vergrößern"${z >= 3 ? " disabled" : ""}>+</button><span class="gagtrack" aria-hidden="true"><i style="bottom:${zp}%"></i></span><button data-act="gaxgzoom" data-d="-1" aria-label="Verkleinern"${z <= 1 ? " disabled" : ""}>−</button><b>${Math.round(z * 100)} %</b><button class="gagfit" data-act="gaxgfit"${z <= 1 ? " disabled" : ""}>Anpassen</button></div>
      ${leg}${mini}${det}<div class="gagstats">${stats}${G.err && r ? `<span class="gagerr">${esc(G.err)}</span>` : ""}${K ? `<button class="gagdb" data-act="gaxgdet" aria-expanded="${!!G.det}">Details ${G.det ? "▼" : "▲"}</button>` : ""}</div></div>`;
  }
  _gaGrAct(a, b) {
    const G = this._gaGr;
    if (a === "gaxgopen") { this._gaGrOpen(b.dataset.id, b.dataset.demo === "1"); return; }
    if (!G) return;
    const I = G.innen || {}, haus = /gewaechshaus|wintergarten/.test(G.typ);
    if (a === "gaxgclose") { this._gaGr = null; this._render(); return; }
    if (a === "gaxgtool") { G.tool = G.tool === b.dataset.k ? "" : b.dataset.k; this._render(); return; }
    if (a === "gaxgdet") { G.det = !G.det; this._render(); return; }
    if (a === "gaxgfit") { G.z = 1; this._render(); return; }
    if (a === "gaxgzoom") { G.z = Math.max(1, Math.min(3, (G.z || 1) + (+b.dataset.d) * 0.5)); this._render(); return; }
    if (a === "gaxgzu") { this._gaGrSet("zuleitung", b.dataset.k); return; }
    if (a === "gaxgtog") { this._gaGrSet(b.dataset.k, !I[b.dataset.k]); return; }
    if (a === "gaxgstep") {
      const k = b.dataset.k, d = +b.dataset.d, lim = { reihen: [1, haus ? 4 : 12, 0], tropfer: [0.1, 1, 2], lph: [0.4, 8, 1], nebel: [0, 20, 0], beete: [1, 2, 0] }[k];
      if (!lim) return;
      const v = Math.round(Math.max(lim[0], Math.min(lim[1], (+I[k] || 0) + d)) * 10 ** lim[2]) / 10 ** lim[2];
      if (v !== I[k]) this._gaGrSet(k, k === "lph" ? Math.max(0.5, v) : v);
      return;
    }
    if (a === "gaxgsave") {
      if (!this._admin() || G.demo || !this._g2 || !this._g2.garten) return;
      const d = JSON.parse(JSON.stringify(this._g2.garten)), e = (d.elemente || []).find((x) => x.id === G.id);
      if (!e) { G.err = "Element nicht mehr da"; this._render(); return; }
      e.innen = G.innen; G.busy = true; this._render();
      this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: d })
        .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten }; this._gaSz = null; this._gaSl = null; this._gaHy = null; G.dirty = false; this._toast("Verlegung gespeichert"); })
        .catch((e2) => { G.err = (e2 && e2.message) || "Speichern fehlgeschlagen"; })
        .finally(() => { G.busy = false; this._render(); });
    }
  }
  _gaGrChange(t) {
    if (t.dataset.f !== "gaxgvorl" || !this._gaGr || !this._gaGr.res) return false;
    const v = (this._gaGr.res.vorlagen || []).find((x) => x.key === t.value);
    if (v) { this._gaGr.innen = { ...this._gaGr.innen, ...v.innen }; this._gaGr.dirty = true; this._gaGrLoad(); }
    return true;
  }
