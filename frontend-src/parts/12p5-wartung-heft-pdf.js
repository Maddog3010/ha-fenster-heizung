  /* ================= Modul 15 · Schritt W5 und W6: Vorschläge und das Wartungsheft als PDF =================
     Das PDF nutzt dieselben Zeichenbefehle wie das Energiebuch (12cj9): Vorschau und Datei stimmen überein. */
  _wtVor() {
    const L = this._admin() ? this._wt().vor || [] : []; if (!L.length) return "";
    const n = this._wtVorAlle ? L.length : 3, b = (a, x, k, c = "") => `<button class="wqk ${c}" data-act="${a}" data-k="${esc(x.k)}">${k}</button>`, SAI = ["frost", "winterreifen", "sommerreifen", "heizzeit"];
    const zl = (x) => `<div class="wqg"><i aria-hidden="true">${this._wtBild(x)}</i><span><b>${esc(x.t)}</b><small>${esc(x.s)}${x.m ? `\u00a0· ${esc(this._wtQName(x.m).replace(/^(Modul \d+).*/, "$1"))}` : ""}</small></span><div>${x.art === "termin" ? b("waxtvneu", x, "Termin anlegen") : x.art === "doppelt" ? b("waxtvda", x, "Ansehen") : b("waxtvok", x, "Erledigt")}${x.link ? `<a class="wqk" href="${esc(x.link)}">Schaden festhalten</a>` : ""}${SAI.includes(x.k) ? b("waxtvjahr", x, "Dieses Jahr nicht", "le") : ""}${b("waxtvnie", x, x.art === "doppelt" ? "So lassen" : "Nicht mehr", "le")}</div></div>`;
    return this._wtKarte("Vorschläge", L.slice(0, n).map(zl).join("") + (L.length > n ? `<button class="wqk" data-act="waxtvalle">${L.length - n} weitere zeigen</button>` : ""));
  }
  _wtVorAct(a, b) {
    const k = b.dataset.k, x = (this._wt().vor || []).find((v) => v.k === k), was = { waxtvok: "fertig", waxtvjahr: "jahr", waxtvnie: "nie" }[a];
    if (a === "waxtvalle") { this._wtVorAlle = true; this._render(); return true; }
    if (!x) return true;
    if (a === "waxtvneu") { this._wtAn = this._wtDet = null; this._wtEd = { ...this._wtLeer(), ...x.task, feld: "", vor: x.k }; this._wtMehr = false; this._wtAuf(); }
    else if (a === "waxtvda") { this._wtDet = x.tid; this._wtFin = this._wtEd = this._wtAn = null; this._wtAuf(); }
    else if (was) this._wtCall({ type: "fenster_heizung/wt_vor", k, was }, () => this._toast({ fertig: "Erledigt", jahr: "Kommt nächstes Jahr wieder", nie: "Kommt nicht mehr" }[was]));
    return true;
  }
  /* ---- Heft als PDF ---- */
  _wtPdfKarte() {
    const an = this._spnS().active;
    return this._wtKarte("Als PDF", `<div class="wqt"><span><small>${an ? "Für Vermieter, Käufer oder den Handwerker" : "Das Heft als PDF gibt es für Sponsoren"}</small></span><button class="wqk" data-act="${an ? "waxtpdf" : "spnopen"}">${an ? "PDF erstellen" : "Mehr dazu"}</button></div>`);
  }
  _wtPdfSeiten(m) {
    const TX = "0.09 0.13 0.18", MU = "0.32 0.38 0.45", LI = "0.84 0.87 0.90", KO = "0.059 0.369 0.341", l = 51, r = 544, D = this._wt(), seiten = [], logo = m.logo ? this._ebPdfLogo() : null; let ops, y;
    const eur = (v) => `${num(v, 2).replace("−", "-")} €`, T = (x, v, g, o = {}) => ops.push({ t: "text", x: o.r ? x - this._ebPw(v, g, o.b) : x, y: o.y == null ? y : o.y, v: String(v), s: g, b: o.b, c: o.c || TX }), Rf = (x, yy, w, h, c) => ops.push({ t: "rect", x, y: yy, w, h, c }), Li = (yy, w = 0.5, c = LI) => ops.push({ t: "line", x1: l, x2: r, y: yy, w, c });
    const alle = m.y === 0, titel = alle ? "alle Jahre" : String(m.y);
    const neu = (gross) => { ops = []; seiten.push(ops); const h = gross ? 118 : 66; Rf(0, 842 - h, 595, h, KO); if (gross) { T(l, "Wartungsheft", 25, { b: true, c: "1 1 1", y: 786 }); T(l, this._ebPkurz([m.haus, alle ? "Alle Jahre" : `Jahr ${titel}`].filter(Boolean).join(", "), 11, 400), 11, { c: "0.80 0.95 0.92", y: 762 }); } else T(l, `Wartungsheft ${titel}`, 14, { b: true, c: "1 1 1", y: 804 }); if (logo) { const g = gross ? 50 : 30; ops.push({ t: "img", x: r - g, y: 842 - h / 2 - g / 2, w: g, h: g, iw: logo.iw, ih: logo.ih, jpg: logo.jpg, u: logo.u }); } y = 842 - h - (gross ? 36 : 34); };
    const platz = (h) => { if (y - h < 56) neu(false); };
    neu(true);
    const J = this._wtJahre(), G = this._wtHeftT().map((t) => ({ t, L: (t.hist || []).filter((h) => alle || h.d.startsWith(String(m.y))).slice().reverse() })).filter((g) => g.L.length).sort((a, b) => a.t.name.localeCompare(b.t.name, "de"));
    const n = G.reduce((s, g) => s + g.L.length, 0), su = G.reduce((s, g) => s + g.L.reduce((a, h) => a + (h.cost || 0), 0), 0);
    this._ebPzeilen(`${n} ${n === 1 ? "Wartung" : "Wartungen"} an ${G.length} ${G.length === 1 ? "Stelle" : "Stellen"}${m.kosten && su ? `, zusammen ${eur(su)}` : ""}.`, 14, r - l, true).forEach((z) => { T(l, z, 14, { b: true }); y -= 18; }); y -= 6; Li(y + 6, 1.4, TX); y -= 16;
    /* je Termin ein Block: Name, Zusatz, darunter die Einträge */
    G.forEach((g) => {
      platz(62); const sum = g.L.reduce((a, h) => a + (h.cost || 0), 0), zus = [g.t.area, g.t.dev, g.t.pro ? "Fachbetrieb" : "", g.t.st && !g.t.q ? this._wtEvery(g.t) : g.t.q ? this._wtQName(g.t.q.m).replace(/^Modul \d+ /, "") : ""].filter(Boolean).join(", ");
      T(l, this._ebPkurz(g.t.name, 12, 330, true), 12, { b: true }); if (m.kosten && sum && g.L.length > 1) T(r, eur(sum), 11, { b: true, r: 1 }); y -= 14; if (zus) { T(l, this._ebPkurz(zus, 9, r - l), 9, { c: MU }); y -= 14; } Li(y + 6, 0.8, TX); y -= 8;
      g.L.forEach((h) => {
        const x2 = l + 78, breit = (m.kosten ? r - 80 : r) - x2 - (m.wer ? 100 : 0), Z = this._ebPzeilen(h.note || "erledigt", 9.5, breit); if (y - 13 * Z.length < 56) { neu(false); T(l, `${g.t.name}, Fortsetzung`, 9, { c: MU }); y -= 18; }
        T(l, this._wtDay(h.d), 9.5); Z.forEach((z, i) => T(x2, z, 9.5, { y: y - 12 * i })); if (m.wer && h.who) T((m.kosten ? r - 80 : r) - 92, this._ebPkurz(h.who, 9, 90), 9, { c: MU }); if (m.kosten) T(r, h.cost != null ? eur(h.cost) : "–", 9.5, { r: 1 });
        y -= 12 * (Z.length - 1); Li(y - 6, 0.4); y -= 18;
      }); y -= 12;
    });
    const nx = m.plan ? (D.tasks || []).filter((t) => t.due && t.st !== "off").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 25) : [];
    if (nx.length) { platz(90); T(l, "Als Nächstes", 13, { b: true }); y -= 20; nx.forEach((t) => { platz(18); T(l, `${this._wtDay(t.due)}${t.gesch ? " (geschätzt)" : ""}`, 9.5); T(l + 130, this._ebPkurz(t.name, 9.5, 220), 9.5); T(l + 365, this._ebPkurz(this._wtEvery(t), 9, 128), 9, { c: MU }); Li(y - 6, 0.4); y -= 18; }); y -= 12; }
    const gar = m.gar ? ((D.gar || {}).items || []).filter((g) => g.st !== "over") : [];
    if (gar.length) { platz(90); T(l, "Laufende Garantien", 13, { b: true }); y -= 20; gar.forEach((g) => { platz(18); T(l, this._ebPkurz(g.name, 9.5, 230), 9.5); T(l + 250, this._ebPkurz(g.room || "", 9, 130), 9, { c: MU }); T(r, `bis ${this._wtDay(g.end)}`, 9.5, { r: 1 }); Li(y - 6, 0.4); y -= 18; }); y -= 10; }
    platz(26); this._ebPzeilen(`Eingetragen von den Bewohnern in Strom & Wärme${alle && J.length > 1 ? `, seit ${J[J.length - 1]}` : ""}. Je Termin sind die letzten 50 Einträge gespeichert.`, 9, r - l).forEach((z) => { T(l, z, 9, { c: MU }); y -= 13; });
    seiten.forEach((o, i) => { ops = o; Li(42); T(l, `Erstellt mit Strom & Wärme am ${new Date().toLocaleDateString("de-DE")}`, 8, { c: MU, y: 28 }); T(r, `Seite ${i + 1} von ${seiten.length}`, 8, { c: MU, y: 28, r: 1 }); });
    return seiten;
  }
  _wtPdfModal() {
    const m = this._modal, J = [...this._wtJahre(), 0], i = J.indexOf(m.y), S = this._wtPdfSeiten(m), hat = this._wtHeftT().some((t) => (t.hist || []).some((h) => !m.y || h.d.startsWith(String(m.y)))); m.s = Math.min(m.s || 0, S.length - 1);
    const sw = (k, t, u) => `<div class="n2per o"><span><b>${t}</b><small>${u}</small></span><button class="sw ${m[k] ? "on" : ""}" role="switch" aria-checked="${!!m[k]}" aria-label="${t}" data-act="waxtpdfsw" data-k="${k}"></button></div>`;
    return `<div class="ov" data-act="close"></div><div class="sheet wide ebpdf" role="dialog" aria-modal="true" aria-label="Wartungsheft als PDF"><div class="sh"><div><b>Wartungsheft als PDF</b></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="ebpg"><div><div class="ebn"><button data-act="waxtpdfj" data-k="1" aria-label="Früher" ${i < J.length - 1 ? "" : "disabled"}>‹</button><b>${m.y ? `Jahr ${m.y}` : "Alle Jahre"}</b><button data-act="waxtpdfj" data-k="-1" aria-label="Später" ${i > 0 ? "" : "disabled"}>›</button></div>
      <label class="wtpl">Zeile unter dem Titel<input type="text" data-f="wtf" data-k="pdf.haus" maxlength="70" value="${esc(m.haus || "")}" placeholder="zum Beispiel deine Adresse"></label>
      ${sw("kosten", "Kosten", "je Eintrag und als Summe")}${sw("wer", "Wer es gemacht hat", "Namen aus dem Haushalt")}${sw("plan", "Nächste Termine", "die kommenden 25")}${(this._wt().gar || {}).on ? sw("gar", "Garantien", "laufende aus der Haus-Akte") : ""}${sw("logo", "Logo", "oben rechts auf jeder Seite")}
      <button class="btn2 pri" data-act="waxtpdfok" ${hat ? "" : "disabled"}>PDF speichern</button></div><div class="ebpv" aria-live="polite">${hat ? `${this._ebPdfSvg(S[m.s])}${S.length > 1 ? `<div class="ebn"><button data-act="waxtpdfs" data-k="-1" aria-label="Seite zurück" ${m.s ? "" : "disabled"}>‹</button><b>Seite ${m.s + 1} von ${S.length}</b><button data-act="waxtpdfs" data-k="1" aria-label="Seite weiter" ${m.s < S.length - 1 ? "" : "disabled"}>›</button></div>` : ""}` : `<div class="n2leer">In diesem Jahr wurde nichts eingetragen.</div>`}</div></div></div>`;
  }
  _wtPdfAct(a, b) {
    if (!this._spnS().active) return true; const k = b.dataset.k;
    if (a === "waxtpdf") { const J = this._wtJahre(); this._modal = { type: "wtpdf", y: J.includes(this._wtJ) ? this._wtJ : J[0], s: 0, kosten: true, wer: false, plan: true, gar: true, logo: true, haus: "" }; this._renderModal(); return true; }
    const m = this._modal; if (!m || m.type !== "wtpdf") return true;
    if (a === "waxtpdfj") { const J = [...this._wtJahre(), 0]; m.y = J[Math.max(0, Math.min(J.length - 1, J.indexOf(m.y) + +k))]; m.s = 0; }
    else if (a === "waxtpdfsw") m[k] = !m[k];
    else if (a === "waxtpdfs") m.s = Math.max(0, (m.s || 0) + +k);
    else if (a === "waxtpdfok") {
      try { const u = URL.createObjectURL(new Blob([this._pdfBytes(this._wtPdfSeiten(m))], { type: "application/pdf" })), el = document.createElement("a"); el.href = u; el.download = `wartungsheft-${m.y || "alle-jahre"}.pdf`; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); this._toast("Wartungsheft als PDF gespeichert"); } catch (_) { this._toast("Das PDF konnte nicht erstellt werden"); }
      return true;
    }
    this._renderModal(); return true;
  }
  /* ---- Haus-Akte: „Gehört zu“ am Termin ---- */
  _wtDinge() { const G = this._wt().gar || {}; return G.on ? [...new Set([...(G.devs || []), ...(G.items || [])].map((d) => d.name).filter((n) => n && n !== "Ding"))].sort((a, b) => a.localeCompare(b, "de")) : []; }
  _wtDing(t) {
    const G = this._wt().gar || {}; if (!G.on || t.q) return null; const n = (t.dev || "").toLowerCase(), alle = [...(G.devs || []), ...(G.items || [])]; if (!n) return null;
    const d = alle.filter((x) => x.name.toLowerCase() === n); return d.length ? Object.assign({}, ...d.slice().reverse()) : null;
  }
