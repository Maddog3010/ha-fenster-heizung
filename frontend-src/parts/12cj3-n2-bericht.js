  /* ================= next2 N11: Bericht (Ergebnisse, Ziele, Mitteilungen) =================
     Seite mit drei Reitern: Monatsbericht für alle, Ziele (Sponsor) und der Verlauf der Mitteilungen (kern/ergebnisse.py, kern/meldestelle.py).
     Dazu Einstellungen › Mitteilungen (Ruhezeit, wer was bekommt), die Karten „Ziele“ und Ruhezeit-Frage auf „Heute“ und die Tipps des Coachs auf der
     Seite des Moduls, zu dem sie gehören. */
  _beS() { return this._be || (this._be = { tab: "b", ym: "", f: null }); }
  _beLade(neu) {
    const S = this._beS(), k = S.ym || "jetzt", C = S.c || (S.c = {}), x = C[k];
    if (!neu && x && (x.busy || Date.now() - x.t < 120000)) return x.v;
    C[k] = { v: x && x.v, t: Date.now(), busy: true };
    this._hass.callWS({ type: "fenster_heizung/ergebnisse_get", ym: S.ym }).then((r) => { C[k] = { v: r, t: Date.now() }; }).catch((e) => { C[k] = { v: x && x.v ? x.v : { fehler: (e && e.message) || "nicht verfügbar" }, t: Date.now() }; })
      .finally(() => { if (!this._modal && ["be", "st", "en", "gs", "fh"].includes(this._mdActive())) this._render(); });
    return C[k].v;
  }
  _beJetzt() { const S = this._beS(), alt = S.ym; S.ym = ""; const r = this._beLade(); S.ym = alt; return r && !r.fehler && r.b ? r : null; }   /* Stand ohne gewählten Monat: für „Heute“ und Tipps */
  _meAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._meAb || !this._hass) return;
    const nimm = () => { const w = D.stand("meldungen").wert; if (w && w.ruhe) this._meD = w; };
    this._meAb = D.abo("meldungen", () => { nimm(); if (!this._modal && (["be", "st"].includes(this._mdActive()) || this._stOpen)) this._render(); });
    nimm();
  }
  _n2BeAn() { return this._n2SchabloneAn(); }
  _beEur(v) { return v == null ? "–" : num(v, Math.abs(v) < 10 ? 2 : 0); }
  _n2BePage() {
    const S = this._beS(), R = this._n2Reg("be"), D = this._beLade();
    this._meAbo();
    if (!D) return this._n2Leer(R, "Der Bericht wird gerechnet.");
    if (D.fehler) return this._n2Leer(R, "Der Bericht ist gerade nicht verfügbar. Er braucht Solar, Netz oder Akku unter Einstellungen › Haus.");
    const tabs = `<div class="rakopf"><span class="rasg" role="group" aria-label="Ansicht">${[["b", "Bericht"], ["z", "Ziele"], ["m", "Mitteilungen"]].map(([k, t]) => `<button class="${S.tab === k ? "on" : ""}" aria-pressed="${S.tab === k}" data-act="n2betab" data-k="${k}">${t}</button>`).join("")}</span></div>`;
    return S.tab === "z" ? this._beZiele(D, R, tabs) : S.tab === "m" ? this._beMeldungen(R, tabs) : this._beBericht(D, R, tabs);
  }
  _beBericht(D, R, tabs) {
    const b = D.b, s = b.s, v = b.v, d = (x, k, e, gut) => { if (!v || v[k] == null || s[k] == null) return x || ""; return `${v.name}: ${k === "kosten" ? this._beEur(v[k]) : num(v[k], k === "note" ? 1 : 0)}${e}`; };
    const bil = [
      { titel: b.laeuft ? "Strom bisher" : "Strom", wert: this._beEur(s.kosten), einheit: s.kosten == null ? "" : "€", art: v && v.kosten != null && s.kosten > v.kosten ? "warnung" : "gut", vergleich: d(s.use ? `${num(s.use, 0)} kWh verbraucht` : "", "kosten", " €") },
      { titel: "Sonnenanteil", wert: s.sonne == null ? "–" : num(s.sonne, 0), einheit: s.sonne == null ? "" : "%", art: "sonne", vergleich: d(s.gen ? `${num(s.gen, 0)} kWh erzeugt` : "", "sonne", " %") },
      { titel: "Komfort-Note", wert: s.note == null ? "–" : num(s.note, 1), einheit: "", art: s.note == null ? "info" : s.note < 3 ? "gut" : "warnung", vergleich: s.note == null ? "wird ab jetzt gesammelt" : d(`${s.notentage} ${s.notentage === 1 ? "Tag" : "Tage"}, 1 ist sehr gut`, "note", "") },
      { titel: "Durch den Plan", wert: s.spartage ? this._beEur(s.spar) : "–", einheit: s.spartage ? "€" : "", art: "gut", vergleich: s.spartage ? `geschätzt, ${s.spartage} ${s.spartage === 1 ? "Tag" : "Tage"} gesteuert` : "steuert noch nichts" },
    ], J = (x) => esc(JSON.stringify(x)), J2 = b.jahr.filter((m) => m.wert != null).length;
    const wahl = D.monate.length > 1 ? `<select data-be="ym" aria-label="Monat">${D.monate.map((m) => `<option value="${m.ym}" ${m.ym === b.ym ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>` : `<b>${esc(b.name)}</b>`;
    const t = D.tipps[0];
    return `<sw-modulseite ${this._n2Kopf(R, `${b.name}${b.laeuft ? ", bis heute" : ""}`)}><sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz><div>${tabs}
      <section class="card behero"><small>Das Wichtigste</small><h2>${esc(b.satz)}</h2>${b.luecke > 1 ? `<p>An ${b.luecke} Tagen wurde nicht gemessen.</p>` : ""}</section>
      <section class="card"><h3 class="pnh">Sonnenanteil im Jahr<small>${J2 < 12 ? `${J2} ${J2 === 1 ? "Monat" : "Monate"} gemessen` : "die letzten 12 Monate"}</small></h3>${J2 ? `<sw-diagramm data-kk="bejahr" typ="balken" einheit="%" hoehe="180" dezimal="0" titel="Sonnenanteil je Monat" beschriftungen="${J(b.jahr.map((m) => m.name))}" reihen="${J([{ name: "Sonne", art: "sonne", werte: b.jahr.map((m) => m.wert) }])}"></sw-diagramm>` : `<div class="n2leer">Die Balken erscheinen, sobald ein Monat gemessen ist.</div>`}</section></div>
      <div class="card raside" slot="seite"><h3>Zeitraum</h3><div class="bewahl">${wahl}</div><div class="n2leer">${v ? `Verglichen mit ${esc(v.name)}${b.laeuft ? ", gleiche Tage" : ""}.` : "Für einen Vergleich fehlen noch Daten."}${D.sponsor || !D.monate.length ? "" : " Den Vergleich mit dem Vorjahr gibt es für Sponsoren."}</div>${D.sponsor ? `<button class="pillbtn" data-act="n2bepdf" style="margin-top:8px">Als PDF drucken</button>` : ""}</div>
      ${D.heiz && D.heiz.eur ? `<div class="card raside" slot="seite"><h3>Heizkosten</h3><div class="raz"><i aria-hidden="true">${this._gx("radiator", 26) || ""}</i><span><b>${this._beEur(D.heiz.eur)} €</b><small>am meisten: ${esc(D.heiz.top)}</small></span></div></div>` : ""}
      ${t ? `<div class="card raside" slot="seite"><h3>Tipp</h3>${this._beTippZeile(t)}</div>` : ""}</sw-modulseite>`;
  }
  _beTippZeile(t) {
    const adm = this._admin();
    return `<div class="raz"><i aria-hidden="true">${this._gx(t.s, 26) || ""}</i><span><b>${esc(t.text)}</b></span></div><div class="pnkn">${t.art === "dev" ? `<button class="pillbtn pri" data-act="n2pngo">Zum Plan</button>` : `<button class="pillbtn pri" data-act="hzgo" data-k="${esc(t.modul)}">Ansehen</button>`}${adm ? `<button class="pillbtn" data-act="n2betip" data-k="${esc(t.id)}">Nicht mehr zeigen</button>` : ""}</div>`;
  }
  /* Tipp des Coachs oben auf der Seite des Moduls */
  _n2Tipp(modul) {
    if (!this._n2SchabloneAn() || !this._spnS().active) return "";
    const D = this._beJetzt(), t = D && D.tipps.find((x) => x.modul === modul); if (!t) return "";
    return `<section class="card betipp" data-kk="betipp"><i aria-hidden="true">${this._gx(t.s, 34) || ""}</i><span><b>Tipp</b><small>${esc(t.text)}</small></span><span class="pnkn">${t.art === "dev" ? `<button class="pillbtn pri" data-act="n2pngo">Zum Plan</button>` : ""}${this._admin() ? `<button class="pillbtn" data-act="n2betip" data-k="${esc(t.id)}">Nicht mehr zeigen</button>` : ""}</span></section>`;
  }
  _beWert(z, w) { return `${z.art === "kosten" ? this._beEur(w) : num(w, z.art === "note" ? 1 : 0)}${z.einheit ? ` ${z.einheit}` : ""}`; }
  _beZeile(z) {
    const p = z.ist == null ? 0 : z.art === "note" ? (5 - z.ist) / (5 - z.wert) * 100 : z.ist / z.wert * 100, art = { gut: "gut", geschafft: "gut", knapp: "warnung", schlecht: "schlecht", verfehlt: "schlecht" }[z.lage] || "info";
    const L = { gut: "auf Kurs", geschafft: "geschafft", knapp: "knapp", schlecht: "wird eng", verfehlt: "verfehlt", kommt: "geplant", leer: "" }[z.lage];
    return `<div class="bez"><div class="k"><b>${esc(z.name)} ${z.hoch ? "ab" : "unter"} ${this._beWert(z, z.wert)}</b><em>${z.ist == null ? "" : this._beWert(z, z.ist)}</em></div><div class="b" role="img" aria-label="${esc(z.name)}: ${L}"><i style="width:${Math.max(2, Math.min(100, p)).toFixed(0)}%;--f:var(--sw-fuell-${art},var(--sw-${art}))"></i></div><small>${L ? `<b class="t-${art}">${L}</b> · ` : ""}${esc(z.text)}</small></div>`;
  }
  _beZiele(D, R, tabs) {
    const S = this._beS(), adm = this._admin();
    if (!D.sponsor) return `<sw-modulseite ${this._n2Kopf(R, "Ein Ziel für den Monat, mit Hochrechnung aus deinen eigenen Werten.")}><div>${tabs}<section class="card"><div class="n2leer">Ziele gibt es für Sponsoren: Sonnenanteil, Autarkie, Stromkosten, Solarertrag oder Komfort-Note. <button class="lnk" data-act="spnopen">Mehr dazu</button></div></section></div></sw-modulseite>`;
    const f = S.f || (S.f = { art: "sonne", ym: D.jetzt, wert: null }), v = (D.vorschlag[f.art] || {})[f.ym], A = D.arten[f.art], w = f.wert == null ? (v ? v.wert : { sonne: 30, autarkie: 50, kosten: 80, ertrag: 300, note: 2 }[f.art]) : f.wert;
    const G = [...new Set(D.ziele.map((z) => z.ym))].sort().reverse(), nm = (ym) => (D.monate.find((m) => m.ym === ym) || {}).name || `${D.namen[ym] || ym} ${ym.slice(0, 4)}`;
    const auf = D.ziele.filter((z) => z.ym === D.jetzt), ok = auf.filter((z) => ["gut", "geschafft"].includes(z.lage)).length;
    return `<sw-modulseite ${this._n2Kopf(R, auf.length ? `${ok} von ${auf.length} ${auf.length === 1 ? "Ziel" : "Zielen"} auf Kurs.` : "Noch kein Ziel für diesen Monat.")}><div>${tabs}
      ${G.map((ym) => `<section class="card"><h3 class="pnh">${esc(nm(ym))}</h3>${D.ziele.filter((z) => z.ym === ym).map((z) => `<div class="bezr">${this._beZeile(z)}${adm ? `<button class="lnk" data-act="n2bezw" data-k="${z.art}|${z.ym}" aria-label="Ziel ${esc(z.name)} löschen">Löschen</button>` : ""}</div>`).join("")}</section>`).join("")}
      ${adm ? `<section class="card"><h3 class="pnh">Neues Ziel</h3><p class="besatz"><select data-be="art" aria-label="Art">${Object.entries(D.arten).map(([k, a]) => `<option value="${k}" ${k === f.art ? "selected" : ""}>${a.name}</option>`).join("")}</select> ${A.hoch ? "ab" : "unter"} <input type="number" data-be="wert" aria-label="Wert" min="${A.von}" max="${A.bis}" step="${f.art === "note" ? "0.1" : "1"}" value="${w}"> ${A.einheit} im <select data-be="zym" aria-label="Monat">${[D.jetzt, D.naechster].map((m) => `<option value="${m}" ${m === f.ym ? "selected" : ""}>${esc(D.namen[m])}</option>`).join("")}</select>.</p>
      <div class="n2leer">${v ? `Vorschlag aus deinen Werten: ${this._beWert({ art: f.art, einheit: A.einheit }, v.wert)}. ${/^letzte/.test(v.woher) ? "Die letzten Monate" : esc(v.woher)}: ${this._beWert({ art: f.art, einheit: A.einheit }, v.basis)}.` : "Für einen Vorschlag fehlen noch Werte aus den letzten Monaten."}</div>${S.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(S.fehler)}</span></div>` : ""}
      <div class="pnkn" style="margin-top:12px"><button class="pillbtn pri" data-act="n2bezn">Ziel anlegen</button></div></section>` : ""}</div></sw-modulseite>`;
  }
  _beMeldungen(R, tabs) {
    const M = this._meD, adm = this._admin(); if (!M) return `<sw-modulseite ${this._n2Kopf(R, "")}><div>${tabs}<section class="card"><div class="n2leer">Wird geladen …</div></section></div></sw-modulseite>`;
    const tag = (t) => { const d = new Date(t * 1000), h = new Date(); return d.toDateString() === h.toDateString() ? "Heute" : d.toDateString() === new Date(h - 864e5).toDateString() ? "Gestern" : d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }); };
    let vor = ""; const st = { wartet: "wartet bis zum Ende der Ruhezeit", nachgeholt: "nach der Ruhezeit gesendet" };
    const L = M.verlauf.map((e) => { const g = tag(e.t), k = g !== vor ? `${vor ? "</section>" : ""}<section class="card"><h3 class="pnh">${esc(g)}</h3>` : ""; vor = g;
      return `${k}<div class="raz"><i aria-hidden="true">${this._gx((M.arten[e.art] || [])[1] || "bell", 26) || ""}</i><span><b>${esc(e.titel || "Strom & Wärme")}</b><small>${esc(e.text)}</small><small class="bean">${esc(e.an.join(", "))}${st[e.st] ? ` · ${st[e.st]}` : ""}</small></span><em>${this._pnUhr(e.t)}</em></div>`; }).join("") + (vor ? "</section>" : "");
    const q = M.ruhe;
    return `<sw-modulseite ${this._n2Kopf(R, M.warten ? `${M.warten} ${M.warten === 1 ? "Meldung wartet" : "Meldungen warten"} bis ${q.bis} Uhr.` : M.verlauf.length ? "Was das Haus in den letzten 14 Tagen gemeldet hat." : "In den letzten 14 Tagen ging keine Meldung aufs Handy.")}><div>${tabs}${L || `<section class="card"><div class="n2leer">Noch keine Mitteilungen. Welche Meldungen es gibt, stellst du in den Modulen ein.</div></section>`}</div>
      <div class="card raside" slot="seite"><h3>Ruhezeit</h3><div class="n2leer">${q.an ? `Von ${q.von} bis ${q.bis} Uhr ist Ruhe. Alarm und Unwetter kommen immer sofort.` : "Aus. Meldungen kommen zu jeder Zeit."}</div>${adm ? `<button class="pillbtn" data-act="n2mego" style="margin-top:8px">Mitteilungen einstellen</button>` : ""}</div></sw-modulseite>`;
  }
  /* ---- „Heute“ */
  _beHeute() {
    const D = this._beJetzt(); if (!D || !D.sponsor) return ""; const L = D.ziele.filter((z) => z.ym === D.jetzt);
    return L.length ? L.map((z) => this._beZeile(z)).join("") : "";
  }
  _meFrage() {   /* einmalige Frage an bestehende Installationen (Entscheidung 35) */
    this._meAbo(); const M = this._meD; if (!M || !M.frage || !this._admin()) return "";
    return `<div class="pnw"><div class="raz"><i aria-hidden="true">${this._gx("schedule", 26) || ""}</i><span><b>Nachts Ruhe vor Meldungen?</b><small>Von 22:00 bis 6:30 Uhr wartet alles bis zum Morgen, außer Alarm und Unwetter.</small></span></div><div class="pnkn"><button class="pillbtn pri" data-act="n2meja">Ja, gern</button><button class="pillbtn" data-act="n2menein">Nein danke</button></div></div>`;
  }
  /* ---- Einstellungen › Mitteilungen */
  _n2MeSeite(roh) {
    const card = (h, t) => roh(`<div class="n2pfi">${h}</div>`, t); this._meAbo();
    const S = this._meS || (this._meS = {});
    if (!S.d) { if (!S.l) { S.l = 1; this._hass.callWS({ type: "fenster_heizung/meldungen_get", tafel: true }).then((r) => { S.d = r; S.f = JSON.parse(JSON.stringify(r.cfg)); }).catch((e) => { S.d = { fehler: (e && e.message) || "nicht verfügbar" }; }).finally(() => { S.l = 0; this._render(); }); } return card(`<div class="n2leer">Wird geladen …</div>`); }
    if (S.d.fehler) return card(`<div class="n2leer">${esc(S.d.fehler)}</div>`);
    const D = S.d, f = S.f, uhr = (k) => `<select data-me="${k}" aria-label="${k === "von" ? "Ruhe von" : "Ruhe bis"}">${Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, "0")}:${i % 2 ? "30" : "00"}`).map((t) => `<option ${t === f.ruhe[k] ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    const an = (z, s) => { const w = (f.wer[z.id] || {})[s]; return w === undefined ? z.modul.includes(s) : w; };
    const tafel = D.dienste.length ? `<div class="metafel"><table><thead><tr><th scope="col">Art</th>${D.dienste.map((d) => `<th scope="col">${esc(d.name)}${d.da ? "" : "<br><small>nicht erreichbar</small>"}</th>`).join("")}</tr></thead><tbody>${D.zeilen.map((z) => `<tr><th scope="row"><span>${this._gx(z.s, 24) || ""}${esc(z.name)}</span></th>${D.dienste.map((d) => { const x = an(z, d.id); return `<td><button class="sw ${x ? "on" : ""}" role="switch" aria-checked="${x}" aria-label="${esc(z.name)} an ${esc(d.name)}" data-act="n2mew" data-k="${z.id}|${esc(d.id)}"></button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : `<div class="n2leer">In Home Assistant ist noch kein Gerät für Meldungen eingerichtet. Installiere dafür die Home-Assistant-App auf dem Handy.</div>`;
    return `${card(`<div class="n2per o"><span><b>Ruhezeit</b><small>Alarm, Frostgefahr und Unwetter kommen immer sofort</small></span><button class="sw ${f.ruhe.an ? "on" : ""}" role="switch" aria-checked="${f.ruhe.an}" aria-label="Ruhezeit" data-act="n2mer"></button></div>
      ${f.ruhe.an ? `<p class="besatz">Ruhe von ${uhr("von")} bis ${uhr("bis")} Uhr. Danach kommt alles gesammelt.</p>` : ""}
      <p class="besatz">Dieselbe Meldung <select data-me="gleich" aria-label="Gleiche Meldung">${[[0, "immer senden"], [10, "höchstens alle 10 Minuten"], [60, "höchstens einmal je Stunde"], [1440, "höchstens einmal am Tag"]].map(([v, t]) => `<option value="${v}" ${v === f.gleich ? "selected" : ""}>${t}</option>`).join("")}</select>.</p>`, "Wann")}
      ${card(`<p class="mut" style="margin:0 0 10px">Ob ein Modul überhaupt etwas meldet, stellst du im Modul ein. Hier legst du fest, wer es bekommt. Den Alarm behält immer mindestens ein Gerät.</p>${tafel}`, "Wer bekommt was")}
      ${S.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(S.fehler)}</span></div>` : ""}<div class="n2pekn"><button class="n2pek" data-act="n2meab" ${S.neu ? "" : "disabled"}>Verwerfen</button><button class="n2pek h" data-act="n2mesp" ${S.neu && !S.busy ? "" : "disabled"}>Speichern</button></div>`;
  }
  _beWahl(i) {   /* change-Ereignis aus 06-ereignisse */
    const S = this._beS(), k = i.dataset.be, m = i.dataset.me;
    if (m) { const f = this._meS && this._meS.f; if (!f) return; if (m === "gleich") f.gleich = +i.value; else f.ruhe[m] = i.value; this._meS.neu = true; this._render(); return; }
    if (k === "ym") { S.ym = i.value; this._render(); return; }
    if (!S.f) return; S.fehler = "";
    if (k === "art") { S.f.art = i.value; S.f.wert = null; } else if (k === "zym") { S.f.ym = i.value; S.f.wert = null; } else if (k === "wert") S.f.wert = i.value === "" ? null : +i.value;
    this._render();
  }
  _beTun(d, text) {
    const S = this._beS();
    return this._hass.callWS({ type: "fenster_heizung/ergebnisse_act", ym: S.ym, ...d }).then((r) => { S.c = { [S.ym || "jetzt"]: { v: r, t: Date.now() } }; S.fehler = ""; if (text) this._n2SaMeldung(text); this._render(); }).catch((e) => { S.fehler = (e && e.message) || "Das hat nicht geklappt."; this._n2SaMeldung(S.fehler); this._render(); });
  }
  _bePdf() {
    const D = this._beLade(); if (!D || !D.b) return; const b = D.b, s = b.s, v = b.v, mx = Math.max(...b.jahr.map((m) => m.wert || 0), 1), z = (t, w, u) => `<div><span>${t}</span><b>${w}</b><small>${esc(u || "")}</small></div>`;
    const w = window.open("", "_blank"); if (!w) { this._n2SaMeldung("Der Browser hat das Druckfenster blockiert"); return; }
    const vg = (k, e) => (v && v[k] != null ? `${v.name}: ${k === "kosten" ? this._beEur(v[k]) : num(v[k], k === "note" ? 1 : 0)}${e}` : "");
    w.document.write(`<!DOCTYPE html><html lang="de"><meta charset="utf-8"><title>Bericht ${esc(b.name)}</title><style>@page{size:A4;margin:16mm}body{font:15px/1.5 system-ui,sans-serif;color:#17212f;margin:0}h1{font-size:28px;margin:0}header{border-bottom:4px solid #0f766e;padding-bottom:10px;margin-bottom:16px}.s{font-size:21px;font-weight:700;margin:0 0 18px}.k{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.k div{background:#eef7f5;border-radius:12px;padding:12px 16px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.k span,.k small{display:block;color:#4b5b6b}.k b{font-size:26px}h2{font-size:17px;margin:24px 0 8px}.j{display:flex;align-items:flex-end;gap:8px;height:150px}.j div{flex:1;text-align:center;font-size:12px}.j i{display:block;background:#e8960c;border-radius:5px 5px 0 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}footer{margin-top:28px;color:#4b5b6b;font-size:12px}</style>
      <header><h1>Bericht ${esc(b.name)}</h1></header><p class="s">${esc(b.satz)}</p><div class="k">${z("Strom", s.kosten == null ? "–" : `${this._beEur(s.kosten)} €`, vg("kosten", " €"))}${z("Sonnenanteil", s.sonne == null ? "–" : `${num(s.sonne, 0)} %`, vg("sonne", " %"))}${z("Komfort-Note", s.note == null ? "–" : num(s.note, 1), vg("note", ""))}${z("Durch den Plan gespart (geschätzt)", s.spartage ? `${this._beEur(s.spar)} €` : "–", "")}</div>
      <h2>Sonnenanteil im Jahr</h2><div class="j">${b.jahr.map((m) => `<div>${m.wert == null ? "" : `${num(m.wert, 0)} %`}<i style="height:${((m.wert || 0) / mx * 105).toFixed(0)}px"></i>${m.name}</div>`).join("")}</div>
      ${D.ziele.filter((x) => x.ym === b.ym).length ? `<h2>Ziele</h2>${D.ziele.filter((x) => x.ym === b.ym).map((x) => `<p style="margin:4px 0">${esc(x.name)} ${x.hoch ? "ab" : "unter"} ${this._beWert(x, x.wert)}: ${x.ist == null ? "–" : this._beWert(x, x.ist)}, ${esc(x.text)}</p>`).join("")}` : ""}<footer>Strom & Wärme, ${new Date().toLocaleDateString("de-DE")}. Kosten ohne Grundpreis.</footer>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  }
  _n2BeAct(a, k) {
    const S = this._beS(), M = this._meS || {};
    if (a === "n2betab") { S.tab = k; this._render(); return true; }
    if (a === "n2bego") { S.tab = k || "b"; this._mdActiveSet("be"); this._stOpen = false; this._render(); return true; }
    if (a === "n2bepdf") { this._bePdf(); return true; }
    if (!this._admin()) return true;
    if (a === "n2mego" || a === "n2bexopen") { this._meS = null; this._modal = null; this._renderModal(); this._stOpen = true; this._stA = "me"; this._stS = ""; this._render(); const s = this._scrollEl && this._scrollEl(); if (s) s.scrollTop = 0; return true; }
    if (a === "n2betip") { this._beTun({ act: "tipp_aus", id_: k }, "Der Tipp kommt nicht mehr"); return true; }
    if (a === "n2bezw") { const [art, ym] = k.split("|"); this._beTun({ act: "ziel_weg", daten: { art, ym } }, "Ziel gelöscht"); return true; }
    if (a === "n2bezn") { const i = this.shadowRoot.querySelector('[data-be="wert"]'), f = S.f; this._beTun({ act: "ziel", daten: { art: f.art, ym: f.ym, wert: i ? +i.value : f.wert } }, "Ziel angelegt").then(() => { if (!S.fehler) S.f = null; }); return true; }
    if (a === "n2meja" || a === "n2menein") { this._hass.callWS({ type: "fenster_heizung/meldungen_act", act: "ruhe", an: a === "n2meja" }).then((r) => { this._meD = r; this._n2SaMeldung(a === "n2meja" ? "Von 22:00 bis 6:30 Uhr ist jetzt Ruhe" : "Meldungen kommen weiter zu jeder Zeit"); this._render(); }).catch((e) => this._n2SaMeldung((e && e.message) || "Das hat nicht geklappt")); return true; }
    if (!M.f) return true;
    if (a === "n2mer") { M.f.ruhe.an = !M.f.ruhe.an; M.neu = true; this._render(); return true; }
    if (a === "n2mew") { const [z, s] = k.split("|"), Z = M.d.zeilen.find((x) => x.id === z), w = M.f.wer[z] || (M.f.wer[z] = {}), jetzt = w[s] === undefined ? Z.modul.includes(s) : w[s]; w[s] = !jetzt;
      M.fehler = z === "alarm" && !M.d.dienste.some((d) => (w[d.id] === undefined ? Z.modul.includes(d.id) : w[d.id])) && Z.modul.length ? "Den Alarm muss mindestens ein Gerät bekommen. Schalte zuerst ein anderes ein." : ""; if (M.fehler) w[s] = jetzt; M.neu = true; this._render(); return true; }
    if (a === "n2meab") { this._meS = null; this._render(); return true; }
    if (a === "n2mesp") { M.busy = true; this._hass.callWS({ type: "fenster_heizung/meldungen_act", act: "einstellen", daten: { ruhe: M.f.ruhe, gleich: M.f.gleich, wer: M.f.wer } }).then((r) => { this._meD = r; this._meS = null; this._n2SaMeldung("Mitteilungen gespeichert"); this._render(); }).catch((e) => { M.busy = false; M.fehler = (e && e.message) || "Das hat nicht geklappt."; this._render(); }); return true; }
    return true;
  }
