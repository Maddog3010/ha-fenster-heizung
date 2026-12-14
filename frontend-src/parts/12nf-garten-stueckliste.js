  /* ================= Modul 10 · Stückliste, Kosten und Leitungspass (Build 36) ================= */
  _gaSlLoad(force) {
    if (this._gaSlBusy || (this._gaSl && !force)) return;
    const raw = this._g2 || {}, demo = !((raw.garten || {}).elemente || []).length && !!raw.demo;
    this._gaSlBusy = true;
    this._hass.callWS({ type: "fenster_heizung/garten2_stueckliste", demo })
      .then((r) => { this._gaSl = { ...r, demo }; })
      .catch((e) => { this._gaSl = { err: (e && e.message) || "Nicht verfügbar" }; })
      .finally(() => { this._gaSlBusy = false; this._render(); });
  }
  _gaEur2(v) { return (+v || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; }
  _gaStueck() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    this._gaSlLoad();
    const S = this._gaSl;
    if (!S) return `<div class="card"><h2>${ic("chart", 18)}Stückliste</h2><div class="mut">Lade …</div></div>`;
    if (S.err) return `<div class="card"><h2>${ic("chart", 18)}Stückliste</h2><div class="mut">${esc(S.err)}</div></div>`;
    const L = S.stueckliste, adm = this._admin() && !S.demo, de1 = (v) => String(v).replace(".", ",");
    let grp = "", rows = "";
    L.zeilen.forEach((z) => {
      if (z.gruppe !== grp) { rows += `<h3 class="gavtag">${esc(z.gruppe)}</h3>`; grp = z.gruppe; }
      rows += `<div class="gasl"><span class="gasln"><b>${esc(z.name)}</b><span class="mut sm">${this._gaEur2(z.preis)} je ${esc(z.einheit)}${z.eigen ? " · eigener Preis" : ""}</span></span><span class="gaslm">${de1(z.menge)} ${esc(z.einheit === "Stück" ? "Stk." : z.einheit)}</span><b class="gasls">${this._gaEur2(z.summe)}</b></div>`;
    });
    const P = this._gaSlP;
    const preise = adm ? `<details class="gaslp"${P ? " open" : ""}><summary>Preise anpassen</summary><div class="mut sm">Richtpreise aus dem Baumarkt 2026. Trage deine eigenen Preise ein, sie gelten nur für deinen Garten.</div>${L.preisliste.map((p) => `<label class="gaslpr"><span>${esc(p.name)} <span class="mut sm">je ${esc(p.einheit)}, Richtpreis ${this._gaEur2(p.richt)}</span></span><input data-f="gaxslp" data-k="${esc(p.key)}" type="number" min="0" max="100000" step="0.05" value="${esc(String(P && P[p.key] != null ? P[p.key] : p.preis))}"></label>`).join("")}<div class="gabtns"><button class="btn2 pri" data-act="gaxslsave"${P ? "" : " disabled"}>Preise speichern</button>${P ? `<button class="btn2" data-act="gaxslreset">Verwerfen</button>` : ""}</div></details>` : "";
    return `<div class="card"><h2>${ic("chart", 18)}Stückliste und Kosten</h2><p class="mut sm" style="margin-top:0">Aus Leitungen, Technik und der Verlegung in Beeten und Gewächshäusern. Rohre mit 10 % Verschnitt.${S.demo ? " Gezeigt wird der Beispielgarten." : ""}</p>
      ${L.zeilen.length ? rows + `<div class="gaslsum"><span>Summe (Richtpreise)</span><b>${this._gaEur2(L.summe)}</b></div>` : `<div class="mut">Noch nichts zu kaufen. Lege Leitungen, Technik oder eine Verlegung an.</div>`}
      <div class="gabtns"><button class="btn2 pri" data-act="gaxslpdf"${L.zeilen.length ? "" : " disabled"}>Als PDF drucken</button><button class="btn2" data-act="gaxslcsv"${L.zeilen.length ? "" : " disabled"}>CSV speichern</button></div>${preise}</div>`;
  }
  _gaPass() {
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    this._gaSlLoad();
    const S = this._gaSl;
    if (!S) return `<div class="card"><h2>${ic("drop", 18)}Leitungspass</h2><div class="mut">Lade …</div></div>`;
    if (S.err) return `<div class="card"><h2>${ic("drop", 18)}Leitungspass</h2><div class="mut">${esc(S.err)}</div></div>`;
    const P = S.pass, MAT = { pe32: "PE 32 mm", pe25: "PE 25 mm", tropf16: "Tropfrohr 16 mm", schlauch: "Schlauch" }, ART = { haupt: "Hauptleitung", zone: "Zonenleitung", abzweig: "Abzweig" };
    const de1 = (v) => String(v).replace(".", ","), pt = (p) => `${de1(p[0])} / ${de1(p[1])} m`;
    const warn = P.warnungen.length ? `<div class="gasoon" style="border-color:#e0a82e;margin-bottom:10px">${ic("info", 20)}<div><b>Achtung beim Graben und Bauen</b>${P.warnungen.map((w) => `<div class="sm">${esc(w.text)}</div>`).join("")}</div></div>` : "";
    const rows = P.leitungen.map((l, i) => `<div class="gapass" style="--c:${l.verlegung === "unter" ? "#3f6a96" : "#2f9e44"}"><span class="gaprn" aria-hidden="true">${i + 1}</span><div><b>${esc(ART[l.art] || l.art)}${l.zone ? " · Zone " + esc(l.zone) : ""}</b><span class="mut sm">${de1(l.laenge)} m · ${esc(MAT[l.material] || l.material)} · ${l.verlegung === "unter" ? "in " + Math.round(l.tiefe * 100) + " cm Tiefe" : "oberirdisch"} · ${l.punkte} Punkte</span><span class="sm">von ${pt(l.von)} nach ${pt(l.nach)} (von der linken oberen Ecke des Grundstücks)</span>${l.stoert.length ? `<span class="sm" style="color:#b7791f">Liegt unter: ${esc(l.stoert.join(", "))}</span>` : ""}</div></div>`).join("");
    return `<div class="card"><h2>${ic("drop", 18)}Leitungspass</h2><p class="mut sm" style="margin-top:0">Lage, Länge, Tiefe und Material jeder Leitung. ${de1(P.unter_m)} m liegen in der Erde. Elemente, die du im Baukasten über eine Leitung im Boden stellst, werden hier gemeldet.</p>${warn}${rows || `<div class="mut">Noch keine Leitungen. Zeichne sie im Baukasten.</div>`}<div class="gabtns"><button class="btn2" data-act="gaxlppdf"${rows ? "" : " disabled"}>Als PDF drucken</button></div></div>`;
  }
  _gaSlAct(a) {
    const S = this._gaSl;
    if (a === "gaxslreset") { this._gaSlP = null; this._render(); return; }
    if (a === "gaxslsave") {
      if (!this._admin() || !this._gaSlP || !this._g2 || !this._g2.garten) return;
      const d = JSON.parse(JSON.stringify(this._g2.garten)), richt = {}; ((S && S.stueckliste.preisliste) || []).forEach((p) => { richt[p.key] = p.richt; });
      const pr = { ...(d.garten.preise || {}) };
      Object.entries(this._gaSlP).forEach(([k, v]) => { if (v === "" || +v === richt[k]) delete pr[k]; else pr[k] = Math.max(0, Math.min(100000, +v)); });
      d.garten.preise = pr;
      this._hass.callWS({ type: "fenster_heizung/garten2_set", garten: d })
        .then((r) => { this._g2 = { ...(this._g2 || {}), garten: r.garten }; this._gaSlP = null; this._toast("Preise gespeichert"); this._gaSlLoad(true); })
        .catch((e) => this._toast((e && e.message) || "Speichern fehlgeschlagen"));
      return;
    }
    if (!S || S.err) return;
    const de = (v, d) => (+v || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
    if (a === "gaxslcsv") {
      const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
      const lines = [["Gruppe", "Teil", "Menge", "Einheit", "Einzelpreis in Euro", "Summe in Euro"].join(";")].concat(S.stueckliste.zeilen.map((z) => [q(z.gruppe), q(z.name), de(z.menge, z.einheit === "m" ? 1 : 0), q(z.einheit), de(z.preis, 2), de(z.summe, 2)].join(";")));
      const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
      const el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = "Garten_Stueckliste.csv"; document.body.appendChild(el); el.click();
      setTimeout(() => { URL.revokeObjectURL(el.href); el.remove(); }, 1000);
      return;
    }
    const w = window.open("", "_blank"); if (!w) { this._toast("Das Druckfenster wurde blockiert"); return; }
    const css = "body{font:14px/1.4 system-ui,sans-serif;margin:32px;color:#111}h1{font-size:20px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin-top:16px}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}td.r,th.r{text-align:right}tfoot td{font-weight:700}";
    if (a === "gaxslpdf") {
      w.document.write(`<!doctype html><meta charset="utf-8"><title>Stückliste Garten</title><style>${css}</style><h1>Stückliste Gartenbewässerung</h1><small>Richtpreise, Rohre mit 10 % Verschnitt, erstellt mit Strom &amp; Wärme, Modul 10</small><table><thead><tr><th>Gruppe</th><th>Teil</th><th class="r">Menge</th><th class="r">Einzelpreis</th><th class="r">Summe</th></tr></thead><tbody>${S.stueckliste.zeilen.map((z) => `<tr><td>${esc(z.gruppe)}</td><td>${esc(z.name)}</td><td class="r">${de(z.menge, z.einheit === "m" ? 1 : 0)} ${esc(z.einheit)}</td><td class="r">${de(z.preis, 2)} €</td><td class="r">${de(z.summe, 2)} €</td></tr>`).join("")}</tbody><tfoot><tr><td colspan="4">Summe</td><td class="r">${de(S.stueckliste.summe, 2)} €</td></tr></tfoot></table><script>window.onload=()=>window.print()<\/script>`);
    } else if (a === "gaxlppdf") {
      w.document.write(`<!doctype html><meta charset="utf-8"><title>Leitungspass Garten</title><style>${css}</style><h1>Leitungspass</h1><small>Lage in Metern von der linken oberen Ecke des Grundstücks, erstellt mit Strom &amp; Wärme, Modul 10</small><table><thead><tr><th>Nr.</th><th>Art</th><th>Material</th><th class="r">Länge</th><th>Tiefe</th><th>von</th><th>nach</th><th>Hinweis</th></tr></thead><tbody>${S.pass.leitungen.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.art)}${l.zone ? " (" + esc(l.zone) + ")" : ""}</td><td>${esc(l.material)}</td><td class="r">${de(l.laenge, 1)} m</td><td>${l.verlegung === "unter" ? Math.round(l.tiefe * 100) + " cm" : "oben"}</td><td>${de(l.von[0], 1)} / ${de(l.von[1], 1)}</td><td>${de(l.nach[0], 1)} / ${de(l.nach[1], 1)}</td><td>${esc(l.stoert.join(", "))}</td></tr>`).join("")}</tbody></table><script>window.onload=()=>window.print()<\/script>`);
    }
    w.document.close();
  }
  _gaSlChange(t) {
    if (t.dataset.f !== "gaxslp") return false;
    this._gaSlP = { ...(this._gaSlP || {}), [t.dataset.k]: t.value === "" ? "" : +t.value };
    return true;
  }
  /* Baukasten: Warnung, wenn ein Element über einer Leitung im Boden steht (wie im Leitungspass) */
  _gaPassWarn(d) {
    const STOERT = ["wohnhaus", "garage", "carport", "schuppen", "gartenhaus", "pavillon", "wintergarten", "gewaechshaus", "pool", "whirlpool", "teich", "obstbaum", "apfelbaum", "birnbaum", "kirschbaum", "pflaumenbaum", "laubbaum", "birke", "eiche", "weide", "nadelbaum", "palme", "terrasse", "steinmauer", "zisterne", "brunnen", "trampolin", "feuerstelle"];
    const cut = (a, b, x0, y0, x1, y1) => { let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) { if (p === 0) { if (q < 0) return false; continue; } const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return false; } return true; };
    const out = [];
    (d.leitungen || []).filter((l) => l.verlegung === "unter").forEach((l) => {
      const P = l.punkte || []; if (P.length < 2) return;
      (d.elemente || []).filter((e) => STOERT.includes(e.typ)).forEach((e) => {
        const x0 = e.x - 0.2, y0 = e.y - 0.2, x1 = e.x + e.b + 0.2, y1 = e.y + e.t + 0.2;
        if (e.id === l.von || e.id === l.nach || [P[0], P[P.length - 1]].some((q) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1)) return;
        for (let i = 1; i < P.length; i++) if (cut(P[i - 1], P[i], x0, y0, x1, y1)) { out.push({ e: e.id, txt: `${e.name || e.typ} steht über einer Leitung in ${Math.round((l.tiefe || 0) * 100)} cm Tiefe` }); break; }
      });
    });
    return out;
  }
