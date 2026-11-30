  /* ================= Modul 0 · E2c Rest: Varianten, Sets nach Raumart, Möbelliste, eigene Gegenstände =================
     Varianten: ein Gegenstand hat mehrere Größen (Bett 90 bis 200 cm, Sofa 2-/3-Sitzer, Kühlschrank einzeln oder Side-by-Side) – frei für alle.
     Sets nach Raumart: im Blatt „Boden & Höhe“ schlägt der Baukasten zum Raumnamen ein Set vor (Bad → „Bad komplett“) – Max.
     Möbelliste: je Raum alle Gegenstände mit Maßen, zum Drucken oder als Tabelle (CSV) – für alle, zum Beispiel für einen Umzug.
     Eigene Gegenstände: Name, Größe und Form wählen; sie landen im eigenen Paket „Eigene Gegenstände“ und lassen sich mit „Sichern“ teilen – Max. */
  _grVars() {
    return { bett: [["140×200", 140, 200], ["160×200", 160, 200], ["180×200", 180, 200], ["200×200", 200, 200]], bett1: [["90×200", 90, 200], ["100×200", 100, 200], ["120×200", 120, 200]],
      sofa: [["2-Sitzer", 160, 90], ["3-Sitzer", 220, 90], ["4-Sitzer", 280, 95], ["Ecke", 260, 160]], sessel: [["Klein", 70, 70], ["Normal", 80, 80], ["Groß", 95, 90]],
      kuehlschrank: [["Einzeln", 60, 65], ["Side-by-Side", 90, 70]], tisch: [["4 Personen", 140, 80], ["6 Personen", 180, 90], ["8 Personen", 240, 100]],
      schrank: [["100 cm", 100, 60], ["150 cm", 150, 60], ["200 cm", 200, 60], ["250 cm", 250, 60]], kleiderschrank: [["150 cm", 150, 60], ["200 cm", 200, 60], ["250 cm", 250, 60], ["300 cm", 300, 60]],
      teppich: [["160×230", 160, 230], ["200×300", 200, 300], ["240×340", 240, 340]], kommode: [["80 cm", 80, 50], ["120 cm", 120, 50], ["160 cm", 160, 50]] };
  }
  _grVarRow(sel) {
    if (!sel || sel.t !== "o") return ""; const V = (this._grVars()[sel.ok] || []); if (!V.length) return "";
    const sc = this._sfScale ? this._sfScale() : 40, cm = (px) => Math.round((px / sc) * 100), r90 = Math.round((sel.r || 0) / 90) % 2 === 1;
    const wc = cm(sel.w), hc = cm(sel.h);
    return `<div class="sffld" style="margin:6px 0"><label>Größe wählen</label><div class="grseg">${V.map((v, n) => `<button class="${Math.abs(wc - v[1]) < 4 && Math.abs(hc - v[2]) < 4 ? "on" : ""}" data-act="grxvar" data-v="${n}">${v[0]}</button>`).join("")}</div></div>`;
  }
  _grNeoRot(sel) { return this._grNeoRot0(sel) + this._grVarRow(sel) + (this._grVbProps ? this._grVbProps(sel) : ""); }
  _grExtraAct(a, b) {
    const ed = this._sfEd, v = b.dataset.v;
    if (a === "grxvar") {
      const cur = ed && ed.plan.items.find((x) => x.id === ed.sel); if (!cur) return true; const V = this._grVars()[cur.ok]; if (!V || !V[Number(v)]) return true;
      const sc = this._sfScale(), c = V[Number(v)], cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2; this._sfSnap();
      cur.w = Math.max(4, Math.round((c[1] / 100) * sc)); cur.h = Math.max(4, Math.round((c[2] / 100) * sc)); cur.x = Math.round(cx - cur.w / 2); cur.y = Math.round(cy - cur.h / 2); this._render(); return true;
    }
    if (a === "grxpaksug") { const T = this._grFloorTargets ? this._grFloorTargets() : [], r = T[0]; if (!ed || !r || !this._grAdd("gr_pakete")) return true; this._sfSnap(); const was = this._grPak; this._grPak = v; this._grPakPlace(ed.plan, r.fl, r.x + r.w / 2, r.y + r.h / 2); this._grPak = was; this._render(); return true; }
    if (a === "grxmbl") { this._grMoebelOpen(false); return true; }
    if (a === "grxmblcsv") { this._grMoebelOpen(true); return true; }
    if (a === "grxcishape") { this._grCiSt().f = v; this._render(); return true; }
    if (a === "grxciadd") { this._grCiAdd(); return true; }
    return false;
  }
  /* Set zur Raumart vorschlagen */
  _grPakSugBox(T) {
    if (!T || T.length !== 1 || !this._grAdd || !this._grAdd("gr_pakete")) return ""; const n = String(T[0].n || "").toLowerCase();
    const id = /bad|wc|dusch/.test(n) ? "bad" : /schlaf/.test(n) ? "schlaf" : /wohn/.test(n) ? "wohn" : /küche|kueche/.test(n) ? "kuechel" : /büro|buero|arbeit|office/.test(n) ? "office" : /ess/.test(n) ? "essen6" : /terrasse|balkon/.test(n) ? "terr" : "";
    const p = id && this._grPakL().find((q) => q[0] === id); if (!p) return "";
    return `<div class="grpsec"><b>Einrichten <i class="spntier">Max</i></b><div class="mut sm" style="margin:4px 0">Passend zu „${esc(T[0].n)}“:</div><button class="btn2 on" data-act="grxpaksug" data-v="${id}">${esc(p[1])} einsetzen · ${p[2].length} Teile</button></div>`;
  }
  /* Möbelliste: Gegenstände je Raum (Mitte des Gegenstands im Raum), Maße in cm */
  _grMoebel(P) {
    const sc = P.scale > 0 ? P.scale : 40, fn = Object.fromEntries((P.floors || []).map((f) => [f.id, f.n || f.id])), rooms = (P.items || []).filter((r) => r.t === "r" && !r.ds), out = [];
    (P.items || []).filter((i) => i.t === "o").forEach((i) => {
      const cx = i.x + (i.w || 0) / 2, cy = i.y + (i.h || 0) / 2, r = rooms.find((q) => q.fl === i.fl && this._grInRoom && this._grInRoom(q, cx, cy)), k = this._grMk(i);
      out.push({ fl: fn[i.fl] || "", room: r ? r.n || "Raum" : "ohne Raum / außen", name: (i.n ? i.n + " · " : "") + k.n, w: Math.round((i.w / sc) * 100), h: Math.round((i.h / sc) * 100), hh: i.hh || "" });
    });
    return out.sort((a, b) => a.fl.localeCompare(b.fl, "de") || a.room.localeCompare(b.room, "de") || a.name.localeCompare(b.name, "de"));
  }
  _grMoebelOpen(csv) {
    const P = this._sfEd ? this._sfEd.plan : this._grPlan(); if (!P || P.error) return; const L = this._grMoebel(P);
    if (!L.length) { this._toast("Im Plan stehen noch keine Möbel oder Gegenstände."); return; }
    const sv = (txt, type, name) => { const u = URL.createObjectURL(new Blob([txt], { type })); if (name) { const a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } else { window.open(u, "_blank"); } };
    if (csv) { sv("﻿" + ["Etage;Raum;Gegenstand;Breite cm;Tiefe cm", ...L.map((r) => [r.fl, r.room, r.name, r.w, r.h].join(";"))].join("\n"), "text/csv;charset=utf-8", "moebelliste.csv"); return; }
    let cur = "", h = `<!doctype html><meta charset="utf-8"><title>Möbelliste</title><body style="font:14px Arial;margin:24px"><h1 style="font-size:20px">Möbelliste · ${new Date().toLocaleDateString("de-DE")}</h1>`;
    L.forEach((r) => { const key = r.fl + "|" + r.room; if (key !== cur) { if (cur) h += "</table>"; cur = key; h += `<h2 style="font-size:16px;margin:16px 0 4px">${esc(r.fl)} · ${esc(r.room)}</h2><table style="border-collapse:collapse;width:100%">`; } h += `<tr><td style="border-bottom:1px solid #ccc;padding:3px 6px">${esc(r.name)}</td><td style="border-bottom:1px solid #ccc;padding:3px 6px;text-align:right;white-space:nowrap">${r.w} × ${r.h} cm</td></tr>`; });
    sv(h + `</table><p style="margin-top:16px;color:#666">${L.length} Gegenstände</p>`, "text/html;charset=utf-8", "");
  }
  /* Eigene Gegenstände anlegen */
  _grCiSt() { return (this._grCiS = this._grCiS || { n: "", w: 80, h: 60, f: "box" }); }
  _grCiShapes() {
    const R = (x, y, w, h, rx, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f || "F"}" stroke="S"/>`;
    return { box: ["Kasten", R(0, 0, 100, 100, 3)], round: ["Rund", `<circle cx="50" cy="50" r="48" fill="F" stroke="S"/><circle cx="50" cy="50" r="30" fill="none" stroke="S"/>`],
      rug: ["Teppich", R(0, 0, 100, 100, 4, "none") + R(7, 9, 86, 82, 3, "none")], rows: ["Regal", R(0, 0, 100, 100, 1) + `<path d="M25 0V100M50 0V100M75 0V100" fill="none" stroke="S"/>`],
      seat: ["Sitz", R(0, 0, 100, 100, 10) + R(0, 0, 100, 28, 8) + R(0, 0, 16, 100, 6) + R(84, 0, 16, 100, 6)], doors: ["Schrank", R(0, 0, 100, 100, 1) + `<path d="M50 0V100M0 0L100 100" fill="none" stroke="S"/>`] };
  }
  _grCiChange(t) {
    const f = t.dataset.f; if (!["grxcin", "grxciw", "grxcih"].includes(f)) return false; const S = this._grCiSt(), v = t.value;
    if (f === "grxcin") S.n = String(v).slice(0, 30); else S[f === "grxciw" ? "w" : "h"] = Math.max(10, Math.min(1500, Number(v) || 60));
    return true;
  }
  _grCiBox() {
    if (!this._grAdd || !this._grAdd("gr_pakete")) return ""; const S = this._grCiSt(), SH = this._grCiShapes();
    return `<details class="grpsec"><summary><b>Eigenen Gegenstand anlegen</b></summary>
      <div class="sffld"><label>Name</label><input class="osel" data-f="grxcin" value="${esc(S.n)}" maxlength="30" placeholder="zum Beispiel Werkbank"></div>
      <div class="sffld"><label>Breite · Tiefe (cm)</label><div class="sfbtn"><input class="osel" type="number" inputmode="numeric" data-f="grxciw" value="${S.w}" min="10" max="1500"><input class="osel" type="number" inputmode="numeric" data-f="grxcih" value="${S.h}" min="10" max="1500"></div></div>
      <div class="sffld"><label>Form</label><div class="grseg">${Object.entries(SH).map(([k, x]) => `<button class="${S.f === k ? "on" : ""}" data-act="grxcishape" data-v="${k}">${x[0]}</button>`).join("")}</div></div>
      <div class="gbtns"><button class="btn2 pri" data-act="grxciadd">Anlegen</button></div>
      <div class="mut sm">Der Gegenstand liegt im Paket „Eigene Gegenstände“ und erscheint im Katalog. Mit „Sichern“ im Pakete-Kasten lässt er sich für ein anderes Haus teilen.</div></details>`;
  }
  _grCiAdd() {
    const S = this._grCiSt(); if (!S.n.trim()) { this._toast("Bitte einen Namen eingeben."); return; }
    const own = (((this._grS0().d || {}).packs || {}).eigene) || { id: "eigene", name: "Eigene Gegenstände", v: "1", items: [] };
    if ((own.items || []).length >= 80) { this._toast("Das Paket ist voll (höchstens 80 Gegenstände)."); return; }
    const item = { id: "e" + Date.now().toString(36), n: S.n.trim(), cat: "Eigene", w: S.w, h: S.h, svg: this._grCiShapes()[S.f][1] };
    this._hass.callWS({ type: "fenster_heizung/gr_set", pack_import: { ...own, items: [...(own.items || []), item] } }).then((r) => { this._grS0().d = r; S.n = ""; this._toast("Gegenstand angelegt – im Katalog unter „Eigene Gegenstände (Paket)“."); this._render(); }).catch((e) => this._toast(String((e && e.message) || e)));
  }
