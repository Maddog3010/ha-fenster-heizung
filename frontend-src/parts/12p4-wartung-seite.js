  /* ================= Modul 15 · Schritt W3: Seite mit Termine, Jahr und Heft =================
     Termine: „Jetzt dran“ mit großem Knopf, darunter die nächsten 30 Tage; was länger Zeit hat, bleibt eingeklappt. Ein Tipp auf die Zeile öffnet
     den Termin mit Verlauf und Kosten. Jahr: zwölf Monate. Heft: alles Erledigte eines Jahres nach Termin, mit Kosten. */
  static WT_GX = { tools: "wrench", flame: "heater", fan: "fan", drop: "humidity", shield: "smoke", heatpump: "heatpump", boiler: "boiler", home: "house", roof: "house", plant: "garden", car: "car", robot: "robot", energy: "bolt", sun: "sun", wave: "pool", lamp: "lamp", laundry: "washer", pot: "hood" };
  static WT_ANS = [["t", "Termine"], ["j", "Jahr"], ["h", "Heft"]];
  _wtAns() { let t = this._waT; if (!t) { try { t = swLS.getItem("fh_wa_tab"); } catch (_) { /* privater Modus */ } } return ["t", "j", "h"].includes(t) ? t : "t"; }
  _wtBild(t, s = 28) { return this._gx(this.constructor.WT_GX[t.icon] || "wrench", s) || ic(t.icon || "tools", s - 6); }
  _wtDran(t) { return t.st === "due" || t.st === "over"; }
  _wtTeilen(T) {
    const f = (g) => T.filter(g), nah = (t) => !this._wtDran(t) && t.days != null && t.days <= 30 && t.st !== "off";
    return { dran: f((t) => this._wtDran(t)), nah: f(nah), rest: f((t) => !this._wtDran(t) && !nah(t)) };
  }
  /* Unterzeile: erst was zu tun ist, dann woher und wie oft */
  _wtUnter(t) {
    const w = this._wtDran(t) ? `<em class="${t.st}">${esc(this._wtWhen(t))}</em>` : "", z = t.zae && t.zahl != null ? `${num(t.zahl, 0)} von ${this._wtMenge(t.zae.typ, t.zae.ziel, 2)}` : t.zae ? "Zähler antwortet nicht" : "";
    const bis = !w && t.pro && !t.ang && t.st === "soon" && t.due ? `fällig ${this._wtDay(t.due).slice(0, 6)}` : "";
    if (t.q) return [w, t.sub ? esc(t.sub) : "", t.q.alt ? `seit ${this._wtDay(t.q.alt).slice(0, 6)} keine Daten` : "", t.area ? esc(t.area) : esc(t.q.n)].filter(Boolean).slice(0, 3).join("\u00a0· ");
    return [w || bis, z || esc(this._wtEvery(t)), t.ang && t.ang.z ? esc(t.ang.z) : t.ang && !t.ang.d ? "angemeldet" : "", t.pro && !t.ang ? "Fachbetrieb" : "", t.area ? esc(t.area) : ""].filter(Boolean).slice(0, 3).join("\u00a0· ");
  }
  _wtHeute(t) { const h = (t.hist || [])[(t.hist || []).length - 1]; return !!(h && h.d === this._wt().today && "prev" in h); }
  _wtZeile(t) {
    const dran = this._wtDran(t), undo = this._wtHeute(t), b = (a, x, k = "") => `<button class="wqk ${k}" data-act="${a}" data-id="${esc(t.id)}">${x}</button>`, p = t.pct != null && !dran ? 100 - t.pct : t.zae && t.zahl != null && !dran ? Math.min(100, Math.round((t.zahl / t.zae.ziel) * 100)) : null;
    const wann = t.st === "off" ? ["pausiert", ""] : t.st === "new" ? ["offen", "Datum fehlt"] : t.days == null ? (t.q ? [t.pct != null ? `${t.pct} %` : "", t.pct != null ? "übrig" : ""] : ["", "zählt"]) : [`${this._wtDay(t.due).slice(0, 6)}${t.due.slice(0, 4) !== (this._wt().today || "").slice(0, 4) && t.days > 300 ? t.due.slice(0, 4) : ""}`, t.apt ? "Termin" : t.gesch ? "geschätzt" : t.days === 1 ? "morgen" : `in ${t.days} Tagen`];
    const re = undo ? b("waxtundo", "Rückgängig", "le") : t.q && t.q.akt === "oeffnen" && (dran || t.st === "soon") ? b("waxtziel", /ablesen$/.test(t.name) ? "Ablesen" : "Öffnen", dran ? "h" : "") : dran ? b("waxtdone", "Erledigt", "h") : t.pro && !t.ang && t.st === "soon" ? b("waxtanm", "Anmelden") : `<span class="wqd">${wann[0]}<small>${wann[1]}</small></span>`;
    return `<div class="wqz ${t.st}"><button class="wqb" data-act="waxtdet" data-id="${esc(t.id)}"><i aria-hidden="true">${this._wtBild(t)}</i><span><b>${esc(t.name)}</b><small>${this._wtUnter(t)}</small>${p != null ? `<u><s style="width:${p}%"></s></u>` : ""}</span></button>${re}</div>`;
  }
  _wtKarte(t, x, k = "") { return `<sw-karte titel="${esc(t)}" class="${k}">${x}</sw-karte>`; }
  _wtTermine() {
    const D = this._wt(), T = D.tasks || [], adm = this._admin(), P = this._wtTeilen(T), L = (x) => x.map((t) => this._wtZeile(t)).join("");
    if (!T.length) return this._wtKarte("Noch keine Termine", `<p class="wqp">Leg eine Wartung an, zum Beispiel „Heizungswartung jedes Jahr“. Strom & Wärme erinnert dich dann von selbst.</p>${adm ? `<button class="wqk h" data-act="waxtnew">Ersten Termin anlegen</button>` : `<p class="wqp">Anlegen können nur Administratoren.</p>`}`) + this._wtVor() + this._haTipp() + this._wtGar();
    const auf = this._wtAlle || (!P.dran.length && !P.nah.length), erste = P.rest.find((t) => t.days != null);
    return this._wtMelFrage() + (P.dran.length ? this._wtKarte("Jetzt dran", L(P.dran)) : "") + (P.nah.length ? this._wtKarte("In den nächsten 30 Tagen", L(P.nah)) : "")
      + this._wtVor() + (P.rest.length ? this._wtKarte("Später", auf ? L(P.rest) : `<div class="wqt"><span><b>${P.rest.length} ${P.rest.length === 1 ? "Termin" : "Termine"}</b>${erste ? `<small>als Erstes: ${esc(erste.name)} am ${this._wtDay(erste.due)}</small>` : ""}</span><button class="wqk" data-act="waxtalle">Alle zeigen</button></div>`) : "")
      + this._haTipp() + this._wtGar();
  }
  /* Zwölf Monate ab heute: Wiederkehrendes steht in jedem Monat, in dem es dran ist, Überfälliges im laufenden */
  _tm2WaAdd(d, n, unit) {
    const x = new Date(d);
    if (unit === "d") x.setDate(x.getDate() + n); else if (unit === "w") x.setDate(x.getDate() + 7 * n); else if (unit === "y") x.setFullYear(x.getFullYear() + n); else x.setMonth(x.getMonth() + n);
    return x;
  }
  _tm2WaMonths(D) {
    const today = D.today || new Date().toISOString().slice(0, 10), ty = +today.slice(0, 4), tm = +today.slice(5, 7) - 1;
    const M = Array.from({ length: 12 }, (_, i) => ({ y: ty + Math.floor((tm + i) / 12), m: (tm + i) % 12, it: [] })), end = new Date(ty, tm + 12, 1), td = new Date(`${today}T00:00:00`);
    (D.tasks || []).filter((t) => t.st !== "off" && t.due).forEach((t) => {
      let d = new Date(`${t.due}T12:00:00`), n = 0;
      while (isFinite(d) && d < end && n++ < (t.q || (t.zae && t.art === "zaehler") ? 1 : 500)) {
        const i = (d.getFullYear() - ty) * 12 + d.getMonth() - tm;
        if (i >= 0) { if (!M[i].it.some((x) => x.t === t)) M[i].it.push({ t, d, over: n === 1 && d < td }); } else if (n === 1) M[0].it.push({ t, d, over: true });
        d = this._tm2WaAdd(d, Math.max(1, +t.every || 1), t.unit);
      }
    });
    M.forEach((x) => x.it.sort((a, b) => (a.over === b.over ? a.d - b.d : a.over ? -1 : 1)));
    return M;
  }
  _wtJahr() {
    const D = this._wt(), M = this._tm2WaMonths(D), sel = Math.min(11, this._wtMon || 0), C = this.constructor, x = M[sel], max = Math.max(1, ...M.map((m) => m.it.length));
    const sp = M.map((m, i) => { const z = m.it.slice(0, m.it.length > 5 ? 4 : 5); return `<button class="${i === sel ? "on" : ""}" data-act="waxtmon" data-i="${i}" aria-pressed="${i === sel}" aria-label="${C.WT_MON[m.m]} ${m.y}: ${m.it.length} ${m.it.length === 1 ? "Termin" : "Termine"}">${m.it.length > 5 ? `<i class="n">+${m.it.length - 4}</i>` : ""}${z.map((q) => `<i class="${q.over ? "o" : ""}">${this._wtBild(q.t, 20)}</i>`).join("")}<span>${C.WT_MON[m.m].slice(0, 3)}</span></button>`; }).join("");
    const li = x.it.map((q) => `<div class="wqz"><button class="wqb" data-act="waxtdet" data-id="${esc(q.t.id)}"><i aria-hidden="true">${this._wtBild(q.t)}</i><span><b>${esc(q.t.name)}</b><small>${esc(this._wtEvery(q.t))}</small></span></button><span class="wqd">${q.over ? "überfällig" : this._wtDay(this._ebIsoTag(q.d)).slice(0, 6)}<small>${q.t.gesch && !q.over ? "geschätzt" : ""}</small></span></div>`).join("");
    return this._wtKarte("Die nächsten 12 Monate", `<div class="wqj" style="--h:${Math.min(5, max)}">${sp}</div>`) + this._wtKarte(`${C.WT_MON[x.m]} ${x.y}`, li || `<p class="wqp">In diesem Monat steht nichts an.</p>`);
  }
  _ebIsoTag(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  _wtHeftT() { return [...(this._wt().tasks || []), ...(this._wt().heft || [])]; }
  _wtJahre() { const J = new Set([+(this._wt().today || "2027").slice(0, 4)]); this._wtHeftT().forEach((t) => (t.hist || []).forEach((h) => J.add(+h.d.slice(0, 4)))); return [...J].sort((a, b) => b - a); }
  _wtHeftDaten(j) {
    const G = this._wtHeftT().map((t) => { const L = (t.hist || []).map((h, nr) => ({ ...h, nr })).filter((h) => h.d.startsWith(String(j))).reverse(); return { t, L, eur: L.reduce((s, h) => s + (h.cost || 0), 0) }; }).filter((g) => g.L.length);
    return { G: G.sort((a, b) => b.eur - a.eur || b.L[0].d.localeCompare(a.L[0].d)), eur: G.reduce((s, g) => s + g.eur, 0), n: G.reduce((s, g) => s + g.L.length, 0) };
  }
  _wtHeft() {
    const J = this._wtJahre(), j = J.includes(this._wtJ) ? this._wtJ : J[0], H = this._wtHeftDaten(j), i = J.indexOf(j);
    const nav = J.length > 1 ? `<div class="wqn"><button data-act="waxtjahr" data-v="${J[i + 1] || ""}" ${J[i + 1] ? "" : "disabled"} aria-label="Früheres Jahr">‹</button><b>${j}</b><button data-act="waxtjahr" data-v="${J[i - 1] || ""}" ${J[i - 1] ? "" : "disabled"} aria-label="Späteres Jahr">›</button></div>` : "";
    if (!H.n) return nav + this._wtKarte(`Wartungsheft ${j}`, `<p class="wqp">Noch nichts erledigt. Jedes „Erledigt“ landet hier mit Datum, Kosten und Notiz.</p>`);
    const row = (g) => `<div class="wqz"><button class="wqb" data-act="waxtdet" data-id="${esc(g.t.id)}"><i aria-hidden="true">${this._wtBild(g.t)}</i><span><b>${esc(g.t.name)}</b><small>${g.L.slice(0, 2).map((h) => `${this._wtDay(h.d).slice(0, 6)}${h.note ? ` ${esc(h.note)}` : ""}`).join(" · ")}${g.L.length > 2 ? ` · ${g.L.length - 2} weitere` : ""}</small></span></button><span class="wqd">${g.eur ? `${num(g.eur, 2)} €` : "–"}<small>${g.L.length === 1 ? "1 Eintrag" : `${g.L.length} Einträge`}</small></span></div>`;
    return nav + this._wtKarte(`Wartungsheft ${j}`, H.G.map(row).join("") + `<div class="wqt su"><span>Zusammen</span><b>${num(H.eur, 2)} €</b></div>`) + `<p class="wqp kl">Kosten und Notizen trägst du am Termin ein. Das Energiebuch übernimmt sie von selbst.</p>` + this._wtPdfKarte();
  }
  _wtPage() {
    this._wtLoad();
    if (!this._wtD) return `<p class="wqp">Termine werden geladen …</p>`;
    const D = this._wt(); if (D.error && !D.tasks) return this._wtKarte("Termine nicht geladen", `<p class="wqp">Modul 15 antwortet nicht. Starte Home Assistant nach einem Update einmal neu.</p>`);
    const k = this._wtAns(); return `<div class="wqs">${k === "j" ? this._wtJahr() : k === "h" ? this._wtHeft() : this._wtTermine()}</div>`;
  }
  _wtLeiste() {
    const k = this._wtAns(), voll = (this._wt().eigene ?? (this._wt().tasks || []).length) >= (this._wt().max || 100);
    return `<div class="wql"><div class="wqu" role="tablist">${this.constructor.WT_ANS.map(([a, b]) => `<button role="tab" aria-selected="${a === k}" class="${a === k ? "on" : ""}" data-act="waxtans" data-k="${a}">${b}</button>`).join("")}</div>${this._admin() && !voll ? `<button class="wqk" data-act="waxtnew" aria-label="Neuer Termin">${ic("plus", 16)}Termin</button>` : ""}</div>`;
  }
  _waPage() { return this._wtLeiste() + this._wtPage(); }
  /* ---- Ein Termin im Einzelnen ---- */
  _wtDetBlatt() {
    const t = this._wtHeftT().find((x) => x.id === this._wtDet); if (!t) return "";
    const Q = t.q, weg = Q && !t.st, adm = this._admin() && !Q, H = (t.hist || []).map((h, nr) => ({ ...h, nr })).reverse(), z = (a, b) => b ? `<div class="wqi"><span>${a}</span><b>${b}</b></div>` : "", k = (a, x, c = "") => `<button class="n2pek ${c}" data-act="${a}" data-id="${esc(t.id)}">${x}</button>`, F = this._wtFin;
    const eur = H.reduce((s, h) => s + (h.cost || 0), 0), dev = this._wtDing(t);
    const felder = `<div class="wtmehr">${F && F.nr == null && Q ? (Q.akt === "sicher" ? `<p class="wtp">Dabei wird auch die Restlaufzeit am Roboter zurückgesetzt. Das lässt sich nicht zurücknehmen.</p>` : `<p class="wtp">${esc(Q.n)} übernimmt das heutige Datum.</p>`) : ""}${F && F.nr == null && !Q ? `<label>Erledigt am<input type="date" data-f="wtf" data-k="f.d" max="${esc(this._wt().today || "")}" value="${esc(F.d || "")}"></label>` : ""}<label>Kosten in Euro<input type="text" inputmode="decimal" data-f="wtf" data-k="f.cost" value="${F ? esc(F.cost ?? "") : ""}" placeholder="leer lassen, wenn es nichts gekostet hat"></label><label>Notiz<input type="text" maxlength="200" data-f="wtf" data-k="f.note" value="${F ? esc(F.note || "") : ""}" placeholder="zum Beispiel Filter G4 gewechselt"></label></div>`;
    if (F) return this._dsBlatt(F.nr == null ? `${esc(t.name)}: erledigt` : `Eintrag vom ${this._wtDay(F.d)}`, `<div class="n2peb wtsb">${felder}<div class="n2saf wtfu">${k("waxtfinz", "Zurück")}${k("waxtfinok", F.nr == null ? "Erledigt" : "Speichern", "h")}</div></div>`, "waxtcancel");
    const stand = weg ? "Nicht mehr aktiv" : Q && t.days == null ? (t.pct != null ? `Noch ${t.pct} %` : "Nichts zu tun") : t.st === "off" ? "Pausiert" : this._wtWhen(t).replace(/^./, (c) => c.toUpperCase());
    return this._dsBlatt(esc(t.name), `<div class="n2peb wtsb"><div class="wqkopf ${t.st}"><i aria-hidden="true">${this._wtBild(t, 40)}</i><span><b>${esc(stand)}</b><small>${t.due && t.days > 0 && !t.apt ? `${t.gesch ? "Aus der Nutzung geschätzt: " : ""}${this._wtDay(t.due)}` : t.apt && t.ang && t.ang.z ? esc(t.ang.z) : ""}</small></span></div>
      <div class="n2peg wqis">${Q ? z("Kommt aus", esc(this._wtQName(Q.m))) + z("Betrifft", esc(t.sub)) + (Q.alt ? z("Letzte Daten", this._wtDay(Q.alt)) : "") : z("Rhythmus", esc(this._wtEvery(t)) + (t.zae && t.art !== "zaehler" ? `, spätestens nach ${this._wtDauer(t.every, t.unit, true)}` : ""))}${t.zae ? z("Bisher", t.zahl == null ? "Zähler antwortet nicht" : `${this._wtMenge(t.zae.typ, t.zahl)}`) : ""}${weg ? "" : z("Zuletzt", t.last ? this._wtDay(t.last) : Q ? "" : "noch nie")}${z("Raum", esc(t.area))}${z("Macht", t.pro ? "ein Fachbetrieb" : "")}${z("Notiz", esc(t.note))}${dev ? z("Gehört zu", esc(dev.name)) + z("Gekauft", dev.buy ? `${this._wtDay(dev.buy)}${dev.age && dev.age.y ? `, ${dev.age.y} ${dev.age.y === 1 ? "Jahr" : "Jahre"} alt` : ""}` : "") + z("Garantie", dev.end ? (dev.end < (this._wt().today || "") ? `seit ${this._wtDay(dev.end)} abgelaufen` : `bis ${this._wtDay(dev.end)}`) : "") : ""}</div>
      <div class="wqat">${this._wtHeute(t) ? k("waxtundo", "Rückgängig") : weg ? "" : Q && Q.akt === "oeffnen" ? k("waxtziel", `In ${esc(Q.n)} öffnen`, "h") : t.st !== "off" ? k("waxtfin", "Erledigt …", "h") : ""}${t.pro && !Q && !this._wtHeute(t) && t.st !== "off" ? k("waxtanm", t.ang ? "Anmeldung ändern" : "Anmelden") : ""}${this._wtDran(t) && !this._wtHeute(t) && !(Q && Q.still) ? k("waxtspaet", "In 3 Tagen erinnern") : ""}${adm ? k("waxtedit", "Ändern") : ""}${dev ? `<a class="n2pek" href="hausakte://ding?name=${encodeURIComponent(dev.name)}">In der Haus-Akte öffnen</a>` : ""}${Q && !weg && Q.akt !== "oeffnen" ? k("waxtziel", `${esc(Q.n)} öffnen`) : ""}</div>
      ${H.length ? `<h4>Verlauf${eur ? ` · zusammen ${num(eur, 2)} €` : ""}</h4><div class="n2peg">${H.slice(0, 20).map((h) => `<button class="n2sar wqv" data-act="waxteintrag" data-id="${esc(t.id)}" data-nr="${h.nr}"><i aria-hidden="true">✓</i><span><b>${this._wtDay(h.d)}${h.who ? ` · ${esc(h.who)}` : ""}</b><small>${h.note ? esc(h.note) : "Kosten oder Notiz ergänzen"}</small></span><em>${h.cost != null ? `${num(h.cost, 2)} €` : ""}</em></button>`).join("")}</div>` : ""}</div>`, "waxtcancel");
  }
  /* ---- Termine aus anderen Modulen (Schritt W4) ---- */
  _wtQName(m) { const x = MODS.find((y) => y.id === m); return x ? `Modul ${x.n} ${this._msName(x)}` : ""; }
  _wtSprung(t) {
    const q = t.q || {}; if (q.ziel) { try { history.replaceState(null, "", `${location.pathname}?modul=${q.m}&${q.ziel}`); } catch (_) { /* egal */ } if (this._fmX && this._fmX[q.m]) this._fmX[q.m].deep = false; }
    this._wtZu(); this._stOpen = false; this._mdActiveSet(q.m); this._render();
  }
  _wtQuellSeite() {
    const Q = this._wt().quellen || []; if (!Q.length) return "";
    const adm = this._admin(), G = { sf: "smoke", saugroboter: "robot", abrechnung: "tariff" };
    return this._dsKarte(this._dsKopf("wrench", "#94a3b8", "Aus anderen Modulen", "", "Was dort eingerichtet ist, erscheint hier von selbst") + Q.map((q) => this._dsZeile(esc(this._wtQName(q.m) || q.n), `${q.zahl} ${q.zahl === 1 ? "Termin" : "Termine"}`, adm ? `<button class="sw ${q.an ? "on" : ""}" data-act="waxtquelle" data-m="${esc(q.m)}" data-an="${q.an ? 1 : 0}" role="switch" aria-checked="${!!q.an}" aria-label="${esc(q.n)}"></button>` : q.an ? "an" : "aus")).join(""));
  }
  _wtSeitAct(a, b) {
    const id = b.dataset.id || "", t = this._wtHeftT().find((x) => x.id === (id || this._wtDet));
    if (a === "waxtans") { this._waT = b.dataset.k; try { swLS.setItem("fh_wa_tab", this._waT); } catch (_) { /* privater Modus */ } this._render(); return true; }
    if (a === "waxtalle") { this._wtAlle = true; this._render(); return true; }
    if (a === "waxtmon") { this._wtMon = +b.dataset.i; this._render(); return true; }
    if (a === "waxtjahr") { this._wtJ = +b.dataset.v; this._render(); return true; }
    if (a.startsWith("waxtpdf")) return this._wtPdfAct(a, b);
    if (a.startsWith("waxtv")) return this._wtVorAct(a, b);
    if (a === "waxtziel" && t) { this._wtSprung(t); return true; }
    if (a === "waxtdone" && t && t.q && t.q.akt === "sicher") { this._wtDet = t.id; this._wtFin = { d: this._wt().today || "" }; this._wtEd = this._wtAn = null; this._wtAuf(); return true; }
    if (a === "waxtquelle") { this._wtCall({ type: "fenster_heizung/wt_quelle", modul: b.dataset.m, an: b.dataset.an !== "1" }, () => this._toast("Gespeichert")); return true; }
    if (a === "waxtdet") { this._wtDet = id; this._wtFin = this._wtEd = this._wtAn = null; this._wtAuf(); return true; }
    if (a === "waxtfin") { this._wtFin = { d: this._wt().today || "" }; this._renderModal(); return true; }
    if (a === "waxtfinz") { this._wtFin = null; this._renderModal(); return true; }
    if (a === "waxteintrag" && t) { const nr = +b.dataset.nr, h = (t.hist || [])[nr]; if (h) { this._wtFin = { nr, d: h.d, cost: h.cost == null ? "" : String(h.cost).replace(".", ","), note: h.note || "" }; this._renderModal(); } return true; }
    if (a === "waxtfinok" && t) {
      const F = this._wtFin || {}, c = String(F.cost ?? "").trim().replace(/\s|€/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); if (c && !(isFinite(+c) && +c >= 0)) { this._toast("Die Kosten sind nicht lesbar, zum Beispiel 118,50"); return true; }
      const m = { type: "fenster_heizung/wt_act", tid: t.id, cost: c === "" ? null : +c, note: F.note || "" };
      this._wtCall(F.nr == null ? { ...m, act: "done", d: F.d || "", ...(t.q ? { sicher: t.q.akt === "sicher" } : {}) } : { ...m, act: "eintrag", nr: F.nr }, () => { const neu = F.nr == null; this._wtFin = null; if (neu) this._wtZu(); this._toast(neu ? "Erledigt" : "Gespeichert"); }); return true;
    }
    if (a === "waxtspaet") { this._wtCall({ type: "fenster_heizung/wt_act", act: "later", tid: id }, () => { this._wtZu(); this._toast("In drei Tagen kommt die Erinnerung wieder"); }); return true; }
    return false;
  }
