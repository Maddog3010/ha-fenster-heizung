  /* ================= Modul 10 · Anbau (Build 21): Pflanzen, Sorten, Pflege, Bewässerung und Ernte ================= */
  _gaPMon() { return new Date().getMonth() + 1; }
  _gaPIn(sp, m) { if (!sp) return false; const a = sp[0], b = sp[1]; return a <= b ? m >= a && m <= b : m >= a || m <= b; }
  _gaQLoad(force) {
    if (this._g2QBusy || (this._g2Q && !force)) return;
    this._g2QBusy = true;
    this._hass.callWS({ type: "fenster_heizung/garten2_quellen_get" })
      .then((r) => { this._g2Q = r; })
      .catch(() => { this._g2Q = this._g2Q || { token: {}, bilder: {}, trefle: {}, gesamt: 0 }; })
      .finally(() => { this._g2QBusy = false; this._render(); });
  }
  /* Datenquellen (nur Admins): Fotos und Trefle-Token */
  _gaQKarte() {
    if (!this._admin()) return "";
    const Q = this._g2Q || { token: {}, bilder: {}, trefle: {} }, kat = (this._g2 || {}).pflanzen || [], P = this._g2QP;
    const nb = kat.filter((p) => Q.bilder && Q.bilder[p.key]).length, nt = kat.filter((p) => Q.trefle && Q.trefle[p.key]).length;
    const lauf = P ? `<div class="mut sm" role="status">${esc(P.art === "foto" ? "Fotos" : "Trefle")}: ${P.i} von ${P.n}${P.fehl ? ` · ${P.fehl} ohne Treffer` : ""}${P.letzt ? ` · zuletzt ${esc(P.letzt)}` : ""}</div><div class="gakbar"><button data-act="gaxkqstop">Anhalten</button></div>` : "";
    const tok = (Q.token || {}).gesetzt
      ? `<div class="mut sm">Token gespeichert (endet auf ${esc(Q.token.ende)}). Es bleibt auf dem Server und wird nie angezeigt.</div><div class="gakbar"><button data-act="gaxkqtokdel"${P ? " disabled" : ""}>Token entfernen</button></div>`
      : `<label>Trefle-Token (kostenlos auf trefle.io)<input id="gaq-tok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" placeholder="Eigenes Token einfügen"></label><div class="gakbar"><button class="on" data-act="gaxkqtok">Prüfen und speichern</button></div>`;
    return `<div class="gapq"><h3>Datenquellen</h3>
      <div class="gapt"><b>Fotos</b> Wikidata und Wikimedia Commons, ohne Anmeldung. Es werden nur frei lizenzierte Bilder genommen. Autor und Lizenz stehen unter dem Foto. <span class="mut">${nb} von ${kat.length} geladen.</span></div>
      <div class="gakbar"><button class="on" data-act="gaxkqfoto"${P ? " disabled" : ""}>${nb ? "Fehlende Fotos laden" : "Fotos laden"}</button>${nb ? `<button data-act="gaxkqdel" data-k="fotos"${P ? " disabled" : ""}>Fotos löschen</button>` : ""}</div>
      <div class="gapt"><b>Anbaudaten (Trefle)</b> Zusätzliche Werte zu Licht, Boden, pH und Frost, in der Quelle englisch. Dafür trägt jeder sein eigenes Token ein. <span class="mut">${nt} von ${kat.length} geladen.</span></div>
      ${tok}${(Q.token || {}).gesetzt ? `<div class="gakbar"><button class="on" data-act="gaxkqtref"${P ? " disabled" : ""}>${nt ? "Fehlende Daten laden" : "Daten laden"}</button>${nt ? `<button data-act="gaxkqdel" data-k="trefle"${P ? " disabled" : ""}>Daten löschen</button>` : ""}</div>` : ""}
      ${lauf}<div class="mut sm">Die Dienste begrenzen die Anfragen. Bei einer Fehlermeldung später fortsetzen, schon geladene Einträge bleiben.</div></div>`;
  }
  _gaQAct(a, b) {
    if (!this._admin()) { this._toast("Nur für Admins"); return; }
    const call = (o) => this._hass.callWS(o);
    const Q = () => (this._g2Q = this._g2Q || { token: {}, bilder: {}, trefle: {}, gesamt: 0 });
    if (a === "gaxkqstop") { if (this._g2QP) this._g2QP.stop = true; return; }
    if (this._g2QP) return;
    if (a === "gaxkqtok") {
      const el = this.shadowRoot.querySelector("#gaq-tok"), v = el ? el.value.trim() : "";
      if (!v) { this._toast("Bitte ein Token einfügen"); return; }
      this._g2QP = { art: "tok", i: 0, n: 1 }; this._render();
      call({ type: "fenster_heizung/garten2_quellen_token", token: v })
        .then((r) => { Q().token = r.token; this._toast("Token geprüft und gespeichert"); })
        .catch((e) => this._toast((e && e.message) || "Token abgelehnt"))
        .finally(() => { this._g2QP = null; this._render(); });
    } else if (a === "gaxkqtokdel") {
      call({ type: "fenster_heizung/garten2_quellen_token", token: null })
        .then((r) => { Q().token = r.token; this._toast("Token entfernt"); this._render(); })
        .catch((e) => this._toast((e && e.message) || "Fehlgeschlagen"));
    } else if (a === "gaxkqdel") {
      const art = b.dataset.k === "trefle" ? "trefle" : "fotos";
      call({ type: "fenster_heizung/garten2_quellen_loeschen", art })
        .then(() => { Q()[art === "fotos" ? "bilder" : "trefle"] = {}; this._toast("Gelöscht"); this._render(); })
        .catch((e) => this._toast((e && e.message) || "Fehlgeschlagen"));
    } else if (a === "gaxkqfoto" || a === "gaxkqtref") {
      const foto = a === "gaxkqfoto", feld = foto ? "bilder" : "trefle";
      const todo = ((this._g2 || {}).pflanzen || []).map((p) => p.key).filter((k) => !(Q()[feld] || {})[k]);
      if (!todo.length) { this._toast("Alles schon geladen"); return; }
      const P = (this._g2QP = { art: foto ? "foto" : "tref", i: 0, n: todo.length, fehl: 0, letzt: "", stop: false });
      this._render();
      const next = () => {
        if (P.stop || P.i >= todo.length) { this._g2QP = null; this._toast(`${foto ? "Fotos" : "Daten"}: ${P.i - P.fehl} geladen${P.fehl ? `, ${P.fehl} ohne Treffer` : ""}`); this._render(); return; }
        const key = todo[P.i];
        call({ type: foto ? "fenster_heizung/garten2_foto_holen" : "fenster_heizung/garten2_trefle_holen", key })
          .then((r) => { Q()[feld][key] = r.ergebnis; P.letzt = key; })
          .catch((e) => {
            const m = (e && e.message) || "";
            P.fehl++;
            if (/Token abgelehnt|zu viele|Keine Verbindung/.test(m)) { P.stop = true; this._toast(m); }   // dann hilft Weitermachen nicht
          })
          .finally(() => { P.i++; this._render(); setTimeout(next, 400); });
      };
      next();
    }
  }
  _gaPKat() { const o = {}; this._gaPAlle().forEach((p) => { o[p.key] = p; }); return o; }
  /* Zustand einer Pflanze im aktuellen Monat */
  _gaPSt(p, m) {
    if (this._gaPIn(p.ernte, m)) return { k: "ernte", t: "Ernte jetzt", c: "#4ade80", o: 0 };
    const sa = this._gaPIn(p.aussaat, m), pf = this._gaPIn(p.pflanzung, m);
    if (sa && pf) return { k: "saat", t: "Jetzt säen und pflanzen", c: "#38bdf8", o: 1 };
    if (sa) return { k: "saat", t: "Jetzt säen", c: "#38bdf8", o: 1 };
    if (pf) return { k: "pfl", t: "Jetzt pflanzen", c: "#a78bfa", o: 1 };
    const starts = [p.aussaat, p.pflanzung].filter(Boolean).map((s) => s[0]), e = p.ernte && p.ernte[0], s0 = starts.length ? Math.min(...starts) : e;
    const wachst = e && s0 != null && (s0 <= e ? m > s0 && m < e : m > s0 || m < e);
    return wachst ? { k: "wachst", t: "Wächst", c: "#fbbf24", o: 2 } : { k: "ruhe", t: "Ruhezeit", c: "#94a3b8", o: 3 };
  }
  /* Zeichnung statt Foto: eine einfache Vektorgrafik je Gruppe, in der Farbe der Pflanze */
  _gaPBild(p, px) {
    this._gaQLoad();
    const ph = ((this._g2Q || {}).bilder || {})[p.key];
    if (ph && ph.bild) return `<img class="gapimg" src="${esc(ph.bild)}" width="${px || 44}" height="${px || 44}" alt="${esc(p.name)}" loading="lazy" decoding="async">`;
    const c = p.farbe || "#4ade80", g = "#22c55e", d = "#166534";
    const f = {
      frucht: `<circle cx="24" cy="26" r="14" fill="${c}"/><path d="M24 13l-4 4 4-1 4 1z" fill="${g}"/><ellipse cx="19" cy="22" rx="3.5" ry="2.2" fill="#fff" fill-opacity=".35"/>`,
      gurke: `<rect x="9" y="18" width="30" height="12" rx="6" fill="${c}" transform="rotate(-25 24 24)"/><rect x="14" y="22" width="20" height="2" rx="1" fill="#fff" fill-opacity=".25" transform="rotate(-25 24 24)"/>`,
      paprika: `<path d="M14 20c0-4 20-4 20 0v10c0 8-6 11-10 11s-10-3-10-11z" fill="${c}"/><rect x="22" y="9" width="4" height="8" rx="2" fill="${g}"/><ellipse cx="18" cy="24" rx="2.5" ry="4" fill="#fff" fill-opacity=".3"/>`,
      kuerbis: `<ellipse cx="24" cy="27" rx="16" ry="12" fill="${c}"/><path d="M24 15v24M16 17c-4 6-4 14 0 20M32 17c4 6 4 14 0 20" stroke="#000" stroke-opacity=".18" fill="none"/><rect x="22" y="9" width="4" height="7" rx="2" fill="${d}"/>`,
      schote: `<path d="M8 32c10 4 26-4 32-20-6 2-20 6-32 20z" fill="${c}"/><circle cx="18" cy="27" r="2.2" fill="#fff" fill-opacity=".45"/><circle cx="25" cy="23" r="2.2" fill="#fff" fill-opacity=".45"/><circle cx="32" cy="18" r="2.2" fill="#fff" fill-opacity=".45"/>`,
      wurzel: `<path d="M18 17h12l-6 27z" fill="${c}"/><path d="M24 17c-4-8-8-8-8-10M24 17c0-8 0-9 0-11M24 17c4-8 8-8 8-10" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      rueben: `<circle cx="24" cy="27" r="12" fill="${c}"/><path d="M24 39l-2 7" stroke="${c}" stroke-width="2.5"/><path d="M24 16c-3-6-7-7-9-7M24 16c0-6 0-8 0-9M24 16c3-6 7-7 9-7" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      knolle: `<path d="M8 28c0-9 8-14 17-14 9 0 15 5 15 13 0 8-8 11-16 11S8 35 8 28z" fill="${c}"/><circle cx="18" cy="25" r="1.4" fill="#000" fill-opacity=".25"/><circle cx="28" cy="31" r="1.4" fill="#000" fill-opacity=".25"/><circle cx="31" cy="22" r="1.4" fill="#000" fill-opacity=".25"/>`,
      zwiebel: `<path d="M24 8c2 5 3 6 8 12 6 7 3 20-8 20s-14-13-8-20c5-6 6-7 8-12z" fill="${c}"/><path d="M24 14v24M19 20c-2 6-2 12 0 17M29 20c2 6 2 12 0 17" stroke="#000" stroke-opacity=".12" fill="none"/>`,
      lauch: `<rect x="19" y="22" width="10" height="22" rx="4" fill="#f5f5f4"/><path d="M19 24c-3-8-1-16 5-18 6 2 8 10 5 18z" fill="${c}"/>`,
      blatt: `<path d="M24 42C8 38 4 22 12 12c8 0 12 6 12 6s4-6 12-6c8 10 4 26-12 30z" fill="${c}"/><path d="M24 40V20" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>`,
      kohl: `<circle cx="24" cy="26" r="15" fill="${c}"/><path d="M12 24c4-8 18-10 24 0M14 32c6-6 14-6 20 0M24 12v28" stroke="#000" stroke-opacity=".16" fill="none"/><path d="M10 30c-4-4-2-12 4-14M38 30c4-4 2-12-4-14" stroke="${g}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      kolben: `<ellipse cx="24" cy="25" rx="8" ry="16" fill="${c}"/><path d="M16 25h16M18 17h12M18 33h12M24 9v32" stroke="#000" stroke-opacity=".15"/><path d="M14 40c2-14 4-18 10-24M34 40c-2-14-4-18-10-24" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      kraut: `<path d="M24 44V20" stroke="${d}" stroke-width="3"/><ellipse cx="16" cy="20" rx="8" ry="5" fill="${c}" transform="rotate(-30 16 20)"/><ellipse cx="32" cy="16" rx="8" ry="5" fill="${c}" transform="rotate(30 32 16)"/><ellipse cx="17" cy="32" rx="7" ry="4.5" fill="${c}" transform="rotate(-25 17 32)"/><ellipse cx="31" cy="30" rx="7" ry="4.5" fill="${c}" transform="rotate(25 31 30)"/>`,
      beere: `<circle cx="17" cy="28" r="8" fill="${c}"/><circle cx="31" cy="28" r="8" fill="${c}"/><circle cx="24" cy="18" r="8" fill="${c}"/><circle cx="24" cy="32" r="8" fill="${c}"/><path d="M24 8l-3 4 3-1 3 1z" fill="${g}"/><circle cx="21" cy="16" r="1.8" fill="#fff" fill-opacity=".45"/>`,
      traube: `<circle cx="16" cy="20" r="6" fill="${c}"/><circle cx="28" cy="20" r="6" fill="${c}"/><circle cx="22" cy="28" r="6" fill="${c}"/><circle cx="34" cy="28" r="6" fill="${c}"/><circle cx="28" cy="36" r="6" fill="${c}"/><path d="M22 14c0-4 2-6 6-6" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      stiel: `<path d="M16 44l-4-26M24 44V14M32 44l4-26" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M8 18c4-10 12-8 8 0zM20 14c4-10 12-8 8 0zM32 18c4-10 12-8 8 0z" fill="${g}"/>`,
      baum: `<rect x="21" y="28" width="6" height="16" rx="2" fill="#92400e"/><circle cx="24" cy="20" r="15" fill="${g}"/><circle cx="17" cy="19" r="3.2" fill="${c}"/><circle cx="29" cy="14" r="3.2" fill="${c}"/><circle cx="30" cy="25" r="3.2" fill="${c}"/><circle cx="22" cy="26" r="3.2" fill="${c}"/>`,
    }[p.bild] || `<circle cx="24" cy="24" r="14" fill="${c}"/>`;
    return `<svg class="gapbild" viewBox="0 0 48 48" width="${px || 44}" height="${px || 44}" role="img" aria-label="${esc(p.name)}"><circle cx="24" cy="24" r="23" fill="${c}" fill-opacity=".14"/>${f}</svg>`;
  }
  _gaPKal(p) {
    const m = this._gaPMon(), rows = [["aussaat", "#38bdf8", "Säen"], ["pflanzung", "#a78bfa", "Pflanzen"], ["ernte", "#4ade80", "Ernte"]].filter((r) => p[r[0]]);
    const MO = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"], cw = 22, rh = 9, lw = 44;
    const W = lw + cw * 12, H = 14 + rows.length * (rh + 3);
    let s = `<svg class="gapkal" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalender ${esc(p.name)}">`;
    for (let i = 0; i < 12; i++) s += `<text x="${lw + i * cw + cw / 2}" y="9" text-anchor="middle" font-size="8" fill="currentColor" fill-opacity="${i + 1 === m ? 1 : 0.55}"${i + 1 === m ? ' font-weight="700"' : ""}>${MO[i]}</text>`;
    rows.forEach(([k, col, lab], r) => {
      const y = 14 + r * (rh + 3);
      s += `<text x="0" y="${y + 7.5}" font-size="8" fill="currentColor" fill-opacity=".7">${lab}</text>`;
      for (let i = 1; i <= 12; i++) s += `<rect x="${lw + (i - 1) * cw + 1}" y="${y}" width="${cw - 2}" height="${rh}" rx="2.5" fill="${this._gaPIn(p[k], i) ? col : "currentColor"}" fill-opacity="${this._gaPIn(p[k], i) ? 0.9 : 0.1}"/>`;
    });
    s += `<rect x="${lw + (m - 1) * cw}" y="11" width="${cw}" height="${H - 11}" rx="3" fill="none" stroke="#fbbf24" stroke-width="1.2"/></svg>`;
    return s;
  }
  _gaPTropf(n) { return `<span class="gadrops" title="Wasserbedarf ${["", "wenig", "mittel", "viel"][n]}" aria-label="Wasserbedarf ${["", "wenig", "mittel", "viel"][n]}">${[1, 2, 3].map((i) => `<svg viewBox="0 0 12 14" width="11" height="13"><path d="M6 1c2 3 4 5 4 7.5a4 4 0 0 1-8 0C2 6 4 4 6 1z" fill="#38bdf8" fill-opacity="${i <= n ? 1 : 0.2}"/></svg>`).join("")}</span>`; }
  _gaPDetail(p, meta) {
    return `<div class="gapfakten"><span><em>Wasser</em>${this._gaPTropf(p.wasser)}</span><span><em>Nährstoffe</em>${esc((meta.zehrer || {})[p.zehrer] || p.zehrer)}</span><span><em>Licht</em>${esc((meta.licht || {})[p.licht] || p.licht)}</span><span><em>Abstand</em>${p.abstand} cm</span></div>`;
  }
  /* Großes Foto mit Quellenangabe (Wikimedia Commons, nur frei lizenziert) */
  _gaPFoto(p) {
    const ph = ((this._g2Q || {}).bilder || {})[p.key];
    if (!ph || !ph.bild) return "";
    const link = /^https:\/\/commons\.wikimedia\.org\//.test(ph.seite || "") ? ` · <a href="${esc(ph.seite)}" target="_blank" rel="noopener noreferrer">Commons</a>` : "";
    return `<figure class="gapfig"><img src="${esc(ph.bild)}" alt="${esc(p.name)}" loading="lazy" decoding="async"><figcaption class="mut sm">Foto: ${esc(ph.autor || "unbekannt")} · ${esc(ph.lizenz || "")}${link}</figcaption></figure>`;
  }
  /* Zusatzdaten von Trefle (englische Quelle, Werte 0 bis 10 sind Skalen von Trefle) */
  _gaPTrefle(p) {
    const t = ((this._g2Q || {}).trefle || {})[p.key];
    if (!t) return "";
    const z = [];
    if (t.licht != null) z.push(`Licht ${t.licht}/10`);
    if (t.naehrstoffe != null) z.push(`Nährstoffe im Boden ${t.naehrstoffe}/10`);
    if (t.ph_min != null && t.ph_max != null) z.push(`pH ${t.ph_min} bis ${t.ph_max}`);
    if (t.frost_min_c != null) z.push(`ab ${t.frost_min_c} °C`);
    if (t.tage_bis_ernte != null) z.push(`${Math.round(t.tage_bis_ernte)} Tage bis zur Ernte`);
    if (t.reihenabstand_cm != null) z.push(`Reihenabstand ${t.reihenabstand_cm} cm`);
    if (t.hoehe_cm != null) z.push(`Höhe ${t.hoehe_cm} cm`);
    if (t.aussaat) z.push(`Aussaat (englisch): ${t.aussaat}`);
    return z.length ? `<div class="gapt"><b>Weitere Daten (Trefle)</b> ${esc(z.join(" · "))}</div>` : "";
  }
  _gaPCard(p, meta, ex) {
    const m = this._gaPMon(), st = this._gaPSt(p, m);
    const sorten = ex ? "" : `<div class="gapsorten">${p.sorten.map((s) => `<span>${esc(s)}</span>`).join("")}</div>`;
    return `<div class="gapc" style="--c:${st.c}"><div class="gaph">${this._gaPBild(p, 48)}<div><b>${esc(p.name)}${ex && ex.sorte ? ` <span class="mut">· ${esc(ex.sorte)}</span>` : ""}</b><span class="mut sm">${esc((meta.arten || {})[p.art] || "")}${ex ? ` · ${ex.menge}× · ${esc(ex.ort)}` : ""}</span></div><span class="gapst">${esc(st.t)}</span></div>
      ${ex ? "" : this._gaPFoto(p)}${sorten}${this._gaPKal(p)}${this._gaPDetail(p, meta)}${this._gaPTrefle(p)}
      <div class="gapt"><b>Pflege</b> ${esc(p.pflege)}</div>
      <div class="gapt"><b>Bewässerung</b> ${esc((meta.wasser || {})[String(p.wasser)] || "")}${ex && ex.zone ? `. Zone „${esc(ex.zone)}“: ${esc(ex.zst)}.` : ""}</div>
      <div class="gapt"><b>Ernte</b> ${esc(p.erntehinweis)}${ex && ex.gesaet ? ` <span class="mut">Gesetzt am ${esc(new Date(ex.gesaet + "T12:00:00").toLocaleDateString("de-DE"))}.</span>` : ""}</div></div>`;
  }
  _gaAnbau() {
    this._gaSeen = Date.now();
    if (!this._g2 && !this._g2Busy) this._gaKLoad();
    if (!this._gaD && !this._gaBusyL) this._gaLoad();
    const raw = this._g2;
    if (!raw) return `<div class="card"><h2>${ic("drop", 18)}Anbau</h2><div class="mut">Lade …</div></div>`;
    if (raw.err || !raw.garten || !raw.pflanzen) return `<div class="card"><h2>${ic("drop", 18)}Anbau</h2><div class="gasoon">${ic("info", 20)}<div class="mut">Der Anbau ist gerade nicht erreichbar. Versuche es gleich noch einmal.</div></div></div>`;
    const meta = raw.pflanzen_meta || {}, kat = this._gaPKat(), m = this._gaPMon();
    const leer = !(raw.garten.elemente || []).length && !!raw.demo, g = leer ? raw.demo : raw.garten;
    const MN = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    const zs = {}; (g.zonen || []).forEach((z) => { zs[z.id] = z; });
    const items = [];
    (g.elemente || []).forEach((e) => (e.pflanzen || []).forEach((x) => {
      const p = kat[x.pflanze]; if (!p) return;
      const z = zs[e.zone], zst = z ? this._gaKZstate(z).t : "";
      items.push({ p, ex: { sorte: x.sorte, menge: x.menge, gesaet: x.gesaet, ort: e.name || ((raw.katalog || []).find((k) => k.typ === e.typ) || {}).name || e.typ, zone: z ? z.name : "", zst } });
    }));
    items.sort((a, b) => this._gaPSt(a.p, m).o - this._gaPSt(b.p, m).o || a.p.name.localeCompare(b.p.name, "de"));
    const view = this._g2AnV || "mein", art = this._g2AnA || "";
    const ernte = items.filter((i) => this._gaPSt(i.p, m).k === "ernte").length, tun = items.filter((i) => ["saat", "pfl"].includes(this._gaPSt(i.p, m).k)).length;
    const chips = `<div class="gachips"><span class="gachip" style="--c:#fbbf24"><i></i>${MN[m - 1]}</span><span class="gachip" style="--c:#4ade80"><i></i>Ernte jetzt <b>${ernte}</b></span><span class="gachip" style="--c:#38bdf8"><i></i>Jetzt säen oder pflanzen <b>${tun}</b></span><span class="gachip" style="--c:#a78bfa"><i></i>Einträge <b>${items.length}</b></span></div>`;
    const sw = `<div class="gakbar" role="group" aria-label="Ansicht"><button class="${view === "mein" ? "on" : ""}" data-act="gaxkbv" data-k="mein">Mein Anbau</button><button class="${view === "katalog" ? "on" : ""}" data-act="gaxkbv" data-k="katalog">Pflanzenkatalog</button></div>`;
    let body;
    if (view === "mein") {
      body = items.length ? `<div class="gapg">${items.map((i) => this._gaPCard(i.p, meta, i.ex)).join("")}</div>`
        : `<div class="gasoon">${ic("info", 20)}<div>Du hast noch nichts eingetragen. Öffne die <b>Karte</b>, tippe auf <b>Bearbeiten</b>, wähle ein Beet, ein Hochbeet, ein Gewächshaus oder einen Baum und füge unter <b>Das wächst hier</b> eine Pflanze hinzu.</div></div>`;
    } else {
      const arten = Object.keys(meta.arten || {});
      const fb = `<div class="gakbar" role="group" aria-label="Art"><button class="${art ? "" : "on"}" data-act="gaxkba" data-k="">Alle</button>${arten.map((k) => `<button class="${art === k ? "on" : ""}" data-act="gaxkba" data-k="${esc(k)}">${esc(meta.arten[k])}</button>`).join("")}</div>`;
      const lst = this._gaPAlle().filter((p) => !art || p.art === art);
      body = `${fb}<div class="gapg">${lst.map((p) => this._gaPCard(p, meta, null)).join("")}</div><div class="mut sm" style="margin-top:10px">${lst.length} Pflanzen · ${lst.reduce((n, p) => n + p.sorten.length, 0)} Sorten. ${esc(meta.quelle || "")} Wo kein Foto geladen ist, steht eine Zeichnung.</div>${this._gaQKarte()}`;
    }
    return `<div class="card"><h2>${ic("drop", 18)}Anbau${leer ? ` <span class="gasmr">Beispiel</span>` : ""}</h2>${leer ? `<div class="gasoon" style="margin-bottom:8px">${ic("info", 20)}<div class="mut">Das ist ein Beispielgarten. Sobald du eigene Elemente anlegst, siehst du hier deinen Anbau.</div></div>` : ""}${chips}${sw}${body}</div>`;
  }
  /* Im Baukasten: Abschnitt „Das wächst hier“ am gewählten Element */
  _gaKPForm(e, k) {
    const E = this._g2E, raw = this._g2 || {}, kat = this._gaPAlle(), meta = raw.pflanzen_meta || {};
    if (!(k && (k.art === "flaeche" || k.art === "pflanze" || e.typ === "gewaechshaus"))) return "";
    const pf = E.pf = E.pf || { pflanze: "", sorte: "", menge: 1, gesaet: "" }, by = {};
    kat.forEach((p) => { by[p.key] = p; });
    const list = (e.pflanzen || []).map((x, i) => { const p = by[x.pflanze]; return `<div class="gapitem">${p ? this._gaPBild(p, 28) : ""}<span><b>${esc(p ? p.name : x.pflanze)}</b>${x.sorte ? ` · ${esc(x.sorte)}` : ""} <span class="mut">${x.menge}×</span></span><button class="btn2" data-act="gaxkpdel" data-i="${i}" aria-label="Entfernen">✕</button></div>`; }).join("");
    const opts = Object.keys(meta.arten || {}).map((a) => `<optgroup label="${esc(meta.arten[a])}">${kat.filter((p) => p.art === a).map((p) => `<option value="${esc(p.key)}"${p.key === pf.pflanze ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup>`).join("");
    const cur = by[pf.pflanze], full = (e.pflanzen || []).length >= GA2_MAX_PF;
    return `<div class="gapform"><b>Das wächst hier</b>${list || `<span class="mut sm">Noch nichts eingetragen.</span>`}${this._gaMk((e.pflanzen || []).map((x) => x.pflanze))}
      <label>Pflanze<select data-f="gaxkpsel"><option value="">Pflanze wählen …</option>${opts}</select></label>
      <label>Sorte (eigene sind erlaubt)<input data-f="gaxkpsorte" list="gapsl" maxlength="40" value="${esc(pf.sorte)}" placeholder="${cur ? esc(cur.sorten[0]) : "erst Pflanze wählen"}"><datalist id="gapsl">${cur ? cur.sorten.map((s) => `<option value="${esc(s)}"></option>`).join("") : ""}</datalist></label>
      <div class="gakgrid"><label>Menge<input data-f="gaxkpmenge" type="number" min="1" max="999" step="1" value="${esc(pf.menge)}"></label><label>Gesät oder gesetzt am<input data-f="gaxkpdat" type="date" value="${esc(pf.gesaet)}"></label></div>
      <div class="gakbar"><button class="on" data-act="gaxkpadd"${cur && !full ? "" : " disabled"}>Hinzufügen</button></div>${full ? `<span class="mut sm">Mehr als ${GA2_MAX_PF} gehen nicht.</span>` : ""}</div>`;
  }
  _gaKPChange(f, t) {
    const E = this._g2E; if (!E) return false;
    const pf = E.pf = E.pf || { pflanze: "", sorte: "", menge: 1, gesaet: "" };
    if (f === "gaxkpsel") { pf.pflanze = t.value; pf.sorte = ""; this._render(); }
    else if (f === "gaxkpsorte") pf.sorte = t.value.slice(0, 40);
    else if (f === "gaxkpmenge") pf.menge = t.value;
    else if (f === "gaxkpdat") pf.gesaet = t.value;
    else return false;
    return true;
  }
  _gaKPAct(a, b) {
    const E = this._g2E, e = this._gaKSel(); if (!E || !e) return true;
    if (a === "gaxkpadd") {
      const pf = E.pf; if (!pf || !pf.pflanze) return true;
      if ((e.pflanzen || []).length >= GA2_MAX_PF) { this._toast("Mehr als " + GA2_MAX_PF + " gehen nicht"); return true; }
      const menge = Math.round(Number(pf.menge));
      if (!(menge >= 1 && menge <= 999)) { this._toast("Die Menge muss zwischen 1 und 999 liegen"); return true; }
      this._gaKPush(); e.pflanzen = e.pflanzen || [];
      e.pflanzen.push({ pflanze: pf.pflanze, sorte: (pf.sorte || "").trim().slice(0, 40), menge, gesaet: pf.gesaet || "", notiz: "" });
      E.pf = { pflanze: "", sorte: "", menge: 1, gesaet: "" }; this._render();
    } else if (a === "gaxkpdel") { const i = +b.dataset.i; if (e.pflanzen && e.pflanzen[i]) { this._gaKPush(); e.pflanzen.splice(i, 1); this._render(); } }
    else return false;
    return true;
  }
