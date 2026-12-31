  /* ================= Modul 15 · Schritt W2: Termin als Satz einrichten, Fachbetrieb anmelden =================
     Der Entwurf steht in _wtEd. Grün hinterlegte Wörter öffnen ihr Feld direkt unter dem Satz. Beim Tippen wird nur der Satz neu
     geschrieben, nie das Feld: Ein neu gezeichnetes Datumsfeld schließt am iPhone die Auswahl. */
  static WT_TYP = { laeufe: ["Lauf", "Läufe", "Läufen", "Nach Läufen", 50, [20, 50, 100, 200]], stunden: ["Stunde", "Stunden", "Stunden", "Nach Stunden", 1000, [500, 1000, 2000, 4000]], km: ["km", "km", "km", "Nach Kilometern", 15000, [10000, 15000, 20000, 30000]], fahrten: ["Fahrt", "Fahrten", "Fahrten", "Nach Fahrten", 5000, [1000, 2000, 5000, 10000]] };
  static WT_MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  _wtTpl() {
    return [["Heizungswartung", { every: 1, unit: "y", icon: "flame", area: "Heizung", pro: true, lead: 42 }], ["Schornsteinfeger", { every: 1, unit: "y", icon: "flame", area: "Heizung", pro: true, lead: 42 }],
      ["Lüftungsfilter wechseln", { every: 6, unit: "m", icon: "fan", area: "Lüftung" }], ["Waschmaschine entkalken", { typ: "laeufe", ziel: 50, such: /wasch/i, icon: "laundry" }], ["Dachrinne reinigen", { art: "monat", mon: 11, mtag: 15, icon: "roof", area: "Haus" }],
      ["Außenwasser abstellen", { art: "monat", mon: 11, mtag: 1, icon: "drop", area: "Garten" }], ["Wasserfilter spülen", { every: 2, unit: "m", icon: "drop", area: "Wasser" }], ["Dunstabzug-Filter", { every: 3, unit: "m", icon: "pot", area: "Küche" }],
      ["Auto-Inspektion", { typ: "km", ziel: 30000, every: 2, unit: "y", icon: "car", area: "Auto", pro: true, lead: 42 }], ["Hauptuntersuchung (HU)", { every: 2, unit: "y", icon: "car", area: "Auto", pro: true, lead: 42 }], ["Rauchmelder prüfen", { every: 1, unit: "y", icon: "shield", area: "Sicherheit" }], ["Klimaanlage Filter", { every: 3, unit: "m", icon: "fan", area: "Klima" }],
      ["Rollladen prüfen", { typ: "fahrten", ziel: 5000, every: 2, unit: "y", icon: "home" }]];
  }
  _wtLeer() { return { name: "", area: "", art: "zeit", every: 6, unit: "m", mon: 1, mtag: 1, lead: 7, last: "", first: "", icon: "tools", note: "", dev: "", pro: false, off: false, zae: null, feld: "name" }; }
  /* Was sich zählen lässt: Module 4, 6 und 8 vom Backend, dazu Sensoren mit Betriebsstunden */
  _wtQuellen(typ) {
    const L = (this._wt().zaehler || []).filter((z) => z.typ === typ).map((z) => ({ id: z.id, name: z.name, n: z.n }));
    if (typ === "stunden") {
      const H = this._hass.states || {};
      Object.keys(H).filter((e) => e.startsWith("sensor.") && /^(h|min)$/.test((H[e].attributes || {}).unit_of_measurement || "") && /betrieb|laufzeit|stunden|operat|runtime|hours|uptime/i.test(`${e} ${(H[e].attributes || {}).friendly_name || ""}`))
        .slice(0, 40).forEach((e) => L.push({ id: e, name: this._wzName(e), n: parseFloat(H[e].state) }));
    }
    const z = this._wtEd && this._wtEd.zae; if (z && z.typ === typ && z.id && !L.some((x) => x.id === z.id)) L.push({ id: z.id, name: z.id.includes(".") ? this._wzName(z.id) : "bisherige Quelle", n: null });
    return L;
  }
  _wtMenge(typ, n, fall = 1) { const T = this.constructor.WT_TYP[typ]; return `${num(n, 0)} ${+n === 1 ? T[0] : T[fall]}`; }
  _wtDauer(n, u, dativ) { n = +n || 1; const W = { d: ["Tag", "Tage", "Tagen"], w: ["Woche", "Wochen", "Wochen"], m: ["Monat", "Monate", "Monaten"], y: ["Jahr", "Jahre", "Jahren"] }[u] || ["Monat", "Monate", "Monaten"]; return `${n} ${n === 1 ? W[0] : W[dativ ? 2 : 1]}`; }
  _wtLeadTx(n) { n = +n || 0; return n === 0 ? "erst am Tag selbst" : n === 1 ? "einen Tag vorher" : n % 7 === 0 ? (n === 7 ? "eine Woche vorher" : `${n / 7} Wochen vorher`) : `${n} Tage vorher`; }
  _wtFest(t) { return `${+t.mtag || 1}. ${this.constructor.WT_MON[(+t.mon || 1) - 1]}`; }
  _wtSatz() {
    const E = this._wtEd, z = E.zae, w = (k, t, neu) => `<button class="n2sau${neu ? " neu" : ""}${E.feld === k ? " auf" : ""}" data-act="waxtfeld" data-k="${k}" aria-expanded="${E.feld === k}">${esc(t)}</button>`;
    const q = z && this._wtQuellen(z.typ).find((x) => x.id === z.id);
    let wann;
    if (z) wann = ` nach ${w("ziel", this._wtMenge(z.typ, z.ziel, 2))} von ${w("quelle", q ? q.name : "wähle ein Gerät", !q)}, ${w("frist", E.art === "zaehler" ? "ohne Frist" : `spätestens nach ${this._wtDauer(E.every, E.unit, true)}`)}.`;
    else if (E.art === "monat") wann = ` ${w("jahre", +E.every > 1 ? `alle ${E.every} Jahre` : "jedes Jahr")} am ${w("fest", this._wtFest(E))}.`;
    else wann = ` ${w("abstand", this._wtEvery(E))}.`;
    const da = z && (z.schon != null && z.schon !== "" ? this._wtMenge(z.typ, +z.schon || 0) : E.zahl != null && z.alt ? this._wtMenge(z.typ, E.zahl) : z.typ === "laeufe" && E.last ? "wird nachgezählt" : this._wtMenge(z.typ, 0));
    const zuletzt = E.last ? `Zuletzt erledigt am ${w("last", this._wtDay(E.last))}` : E.art === "zeit" && !z ? `Noch nie erledigt, das erste Mal ${w("first", E.first ? `am ${this._wtDay(E.first)}` : "wähle ein Datum", !E.first)} (oder ${w("last", "zuletzt erledigt")})` : `Zuletzt erledigt: ${w("last", "noch nie")}`;
    return `<p>${w("name", E.name || "Name des Termins", !E.name)}${wann}</p><p>${zuletzt}${z ? `, ${E.last ? "seitdem" : "bisher"} ${w("schon", da)}` : ""}.</p><p>Das macht ${w("pro", E.pro ? "ein Fachbetrieb" : "jemand im Haus")}. Erinnere ${w("lead", this._wtLeadTx(E.lead))}.</p>`;
  }
  _wtFeld() {
    const E = this._wtEd, z = E.zae, k = E.feld;
    const inp = (f, type, x = "") => `<input type="${type}" data-f="wtf" data-k="${f}" value="${esc(f.startsWith("z.") ? (z || {})[f.slice(2)] ?? "" : E[f] ?? "")}" ${x}>`;
    const wahl = (f, L, an) => `<div class="n2sae w" role="radiogroup">${L.map(([v, t]) => `<button role="radio" aria-checked="${v === an}" class="${v === an ? "on" : ""}" data-act="waxtwahl" data-f0="${f}" data-v="${esc(String(v))}">${esc(t)}</button>`).join("")}</div>`;
    const sel = (f, L) => `<select data-f="wtf" data-k="${f}" aria-label="${f}">${L.map(([v, t]) => `<option value="${v}" ${String(v) === String(E[f]) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    const einheit = `${sel("unit", [["d", "Tage"], ["w", "Wochen"], ["m", "Monate"], ["y", "Jahre"]])}`;
    if (k === "name") return `<div class="n2sae wtlang">${inp("name", "text", 'maxlength="40" placeholder="zum Beispiel Heizungswartung" aria-label="Name"')}</div>`;
    if (k === "abstand") return `<div class="n2sae"><span>alle</span>${inp("every", "number", 'min="1" max="3650" inputmode="numeric" aria-label="Abstand"')}${einheit}</div>`;
    if (k === "frist") return `${wahl("frist", [["mit", "Mit Frist"], ["ohne", "Ohne Frist"]], E.art === "zaehler" ? "ohne" : "mit")}${E.art === "zaehler" ? "" : `<div class="n2sae"><span>spätestens nach</span>${inp("every", "number", 'min="1" max="3650" inputmode="numeric" aria-label="Frist"')}${einheit}</div>`}`;
    if (k === "jahre") return wahl("every", [[1, "Jedes Jahr"], [2, "Alle 2 Jahre"], [3, "Alle 3 Jahre"], [5, "Alle 5 Jahre"], [10, "Alle 10 Jahre"]], +E.every || 1);
    if (k === "fest") return `<div class="n2sae">${sel("mtag", Array.from({ length: 31 }, (_, i) => [i + 1, `${i + 1}.`]))}${sel("mon", this.constructor.WT_MON.map((m, i) => [i + 1, m]))}</div>`;
    if (k === "ziel" && z) return `${wahl("z.ziel", this.constructor.WT_TYP[z.typ][5].map((n) => [n, num(n, 0)]), +z.ziel)}<div class="n2sae"><span>oder</span>${inp("z.ziel", "number", 'min="1" max="200000" inputmode="numeric" aria-label="Anzahl"')}<span>${this.constructor.WT_TYP[z.typ][1]}</span></div>`;
    if (k === "quelle" && z) { const Q = this._wtQuellen(z.typ); return Q.length ? wahl("z.id", Q.map((x) => [x.id, x.name]), z.id) : `<div class="n2sae">Dafür ist noch nichts eingerichtet.</div>`; }
    if (k === "schon" && z) return `<div class="n2sae">${inp("z.schon", "number", 'min="0" inputmode="numeric" aria-label="Seitdem gezählt"')}<span>${this.constructor.WT_TYP[z.typ][1]} seit der letzten Erledigung</span></div>`;
    if (k === "last") return `<div class="n2sae w">${inp("last", "date", `max="${esc(this._wt().today || "")}" aria-label="Zuletzt erledigt"`)}<button data-act="waxtwahl" data-f0="last" data-v="">Noch nie</button></div>`;
    if (k === "first") return `<div class="n2sae">${inp("first", "date", 'aria-label="Erster Termin"')}</div>`;
    if (k === "pro") return wahl("pro", [[false, "Jemand im Haus"], [true, "Ein Fachbetrieb"]], !!E.pro);
    if (k === "lead") return wahl("lead", [[0, "Am Tag selbst"], [3, "3 Tage"], [7, "1 Woche"], [14, "2 Wochen"], [30, "30 Tage"], [42, "6 Wochen"]], +E.lead);
    return "";
  }
  _wtEditor() {
    const E = this._wtEd, neu = !E.id, C = this.constructor, ask = this._wtDelAsk === E.id;
    const da = Object.keys(C.WT_TYP).filter((t) => (E.zae && E.zae.typ === t) || this._wtQuellen(t).length);
    const an = E.zae ? E.zae.typ : E.art, arten = [["zeit", "Nach Zeit"], ["monat", "Immer im selben Monat"], ...da.map((t) => [t, C.WT_TYP[t][3]])];
    const icons = ["tools", "flame", "fan", "drop", "shield", "heatpump", "boiler", "home", "roof", "plant", "car", "robot", "energy", "sun", "wave", "lamp", "laundry", "pot"];
    const vor = neu && !E.name ? `<h4>Vorlage</h4><div class="wttpl">${this._wtTpl().map((x, i) => !(x[0] === "Rauchmelder prüfen" && (this._wt().quellen || []).some((q) => q.m === "sf" && q.an)) && (!x[1].typ || this._wtQuellen(x[1].typ).length) ? `<button data-act="waxttpl" data-i="${i}">${esc(x[0])}</button>` : "").join("")}</div>` : "";
    return `<div class="n2peb wtsb"><div class="n2sat wtsz">${this._wtSatz()}</div><div class="wtfd">${this._wtFeld()}</div>${vor}
      <h4>Wann ist er fällig?</h4><div class="n2sae w" role="radiogroup">${arten.map(([k, t]) => `<button role="radio" aria-checked="${k === an}" class="${k === an ? "on" : ""}" data-act="waxtart" data-k="${k}">${t}</button>`).join("")}</div>
      <details class="wtmehr" ${this._wtMehr ? "open" : ""}><summary>Raum, Symbol und Notiz</summary><label>Raum oder Anlage<input type="text" data-f="wtf" data-k="area" value="${esc(E.area || "")}" maxlength="30" list="wtraum" placeholder="zum Beispiel Heizraum"></label><datalist id="wtraum">${((this._raStand() || {}).raeume || []).map((r) => `<option value="${esc(r.name)}">Raum</option>`).join("")}</datalist>
        ${this._wtDinge().length ? `<label>Gehört zu (Haus-Akte)<select data-f="wtf" data-k="dev"><option value="">nichts</option>${[...new Set([...this._wtDinge(), ...(E.dev ? [E.dev] : [])])].map((n) => `<option ${n === E.dev ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}
        <label>Notiz<input type="text" data-f="wtf" data-k="note" value="${esc(E.note || "")}" maxlength="200" placeholder="zum Beispiel Filtertyp oder Telefonnummer"></label><div class="wtic">${icons.map((k) => `<button class="${(E.icon || "tools") === k ? "on" : ""}" data-act="waxticon" data-k="${k}" aria-label="${k}">${ic(k, 18)}</button>`).join("")}</div>
        ${neu ? "" : `<div class="wtzz"><span><b>Pausiert</b><small>Keine Ampel und keine Meldung</small></span><button class="sw ${E.off ? "on" : ""}" data-act="waxtoff" role="switch" aria-checked="${!!E.off}" aria-label="Pausiert"></button></div>`}</details>
      <div class="n2saf wtfu">${neu ? "" : `<button class="lnk wtdel" data-act="waxtdel">${ask ? "Wirklich löschen?" : "Löschen"}</button>`}<button class="n2pek" data-act="waxtcancel">Abbrechen</button><button class="n2pek h" data-act="waxtsave">Speichern</button></div></div>`;
  }
  _wtBlatt() {
    const A = this._wtAn; if (A) return this._wtAnmBlatt(A);
    if (!this._wtEd && this._wtDet) return this._wtDetBlatt();
    return this._wtEd ? this._dsBlatt(this._wtEd.id ? "Termin ändern" : "Neuer Termin", this._wtEditor(), "waxtcancel") : "";
  }
  /* Fachbetrieb: Termin eintragen */
  _wtAnmBlatt(A) {
    const t = (this._wt().tasks || []).find((x) => x.id === A.id) || {};
    return this._dsBlatt(`${esc(t.name || "Fachbetrieb")} anmelden`, `<div class="n2peb wtsb"><p class="wtp">${t.due && !t.apt ? `Fällig am ${this._wtDay(t.due)}.` : ""} Mit Datum kommt am Vortag eine Meldung und danach die Frage, ob alles erledigt ist.</p>
      <div class="wtmehr"><label>Tag<input type="date" data-f="wtf" data-k="a.d" min="${esc(this._wt().today || "")}" value="${esc(A.d || "")}"></label><label>Uhrzeit<input type="text" data-f="wtf" data-k="a.z" maxlength="30" placeholder="zum Beispiel 9 bis 11 Uhr" value="${esc(A.z || "")}"></label></div>
      <div class="n2saf wtfu">${t.apt || t.ang ? `<button class="lnk wtdel" data-act="waxtanmweg">Anmeldung entfernen</button>` : `<button class="lnk" data-act="waxtanmohne">Datum steht noch nicht fest</button>`}<button class="n2pek h" data-act="waxtanmok">Eintragen</button></div></div>`, "waxtcancel");
  }
  _wtAuf() { this._modal = { type: "wted" }; this._renderModal(); }
  _wtZu() { this._wtEd = this._wtAn = this._wtDet = this._wtFin = null; this._wtDelAsk = null; if (this._modal && this._modal.type === "wted") { this._modal = null; this._renderModal(); } this._render(); }
  _wtIn(t) {
    const k = t.dataset.k; if (k === "gnotify") { this._wtGn = t.value; return; }
    if (k === "pdf.haus") { const m = this._modal; if (m && m.type === "wtpdf") { m.haus = t.value; const v = this.shadowRoot.querySelector(".ebpdf .ebpv svg"); if (v) v.outerHTML = this._ebPdfSvg(this._wtPdfSeiten(m)[m.s || 0]); } return; }
    if (k.startsWith("f.")) { if (this._wtFin) this._wtFin[k.slice(2)] = t.value; return; }
    if (k.startsWith("a.")) { if (this._wtAn) this._wtAn[k.slice(2)] = t.value; return; }
    const E = this._wtEd; if (!E) return;
    if (k.startsWith("z.")) { if (E.zae) E.zae[k.slice(2)] = t.value; } else E[k] = t.type === "checkbox" ? t.checked : t.value;
    const s = this.shadowRoot.querySelector(".wtsz"); if (s) s.innerHTML = this._wtSatz();
  }
  /* Der Editor merkt sich beim Neuzeichnen, was offen war */
  _wtNeu() { const d = this.shadowRoot.querySelector("details.wtmehr"); if (d) this._wtMehr = d.open; this._renderModal(); }
  _wtEdAct(a, b) {
    const E = this._wtEd, C = this.constructor, id = b.dataset.id || "", T = this._wt().tasks || [];
    if (a === "waxtnew") { this._wtAn = null; this._wtEd = this._wtLeer(); this._wtMehr = false; this._wtDelAsk = null; this._wtAuf(); return true; }
    if (a === "waxtedit") {
      const t = T.find((x) => x.id === id); if (!t) return true;
      this._wtEd = { ...this._wtLeer(), ...Object.fromEntries(["id", "name", "area", "art", "every", "unit", "mon", "mtag", "last", "first", "lead", "note", "dev", "pro", "off", "icon", "zahl"].filter((k) => t[k] != null).map((k) => [k, t[k]])), zae: t.zae ? { typ: t.zae.typ, id: t.zae.id, ziel: t.zae.ziel, alt: true } : null, feld: "" };
      this._wtAn = null; this._wtMehr = false; this._wtDelAsk = null; this._wtAuf(); return true;
    }
    if (a === "waxtanm") { const t = T.find((x) => x.id === id); if (t) { this._wtAn = { id, d: (t.apt && t.apt.d) || (t.ang && t.ang.d) || "", z: (t.ang && t.ang.z) || "" }; this._wtEd = null; this._wtAuf(); } return true; }
    if (/^waxtanm(ok|ohne|weg)$/.test(a)) {
      const A = this._wtAn; if (!A) return true; if (a === "waxtanmok" && !A.d) { this._toast("Bitte einen Tag wählen"); return true; }
      this._wtCall({ type: "fenster_heizung/wt_act", act: a === "waxtanmweg" ? "aptweg" : "apt", tid: A.id, d: a === "waxtanmok" ? A.d : "", note: a === "waxtanmok" ? A.z || "" : "" }, () => { this._wtZu(); this._toast(a === "waxtanmweg" ? "Anmeldung entfernt" : a === "waxtanmok" ? `Eingetragen für ${this._wtDay(A.d)}` : "Als angemeldet gemerkt"); }); return true;
    }
    if (a === "waxtcancel") { this._wtZu(); return true; }
    if (!E) return false;
    if (a === "waxtfeld") { E.feld = E.feld === b.dataset.k ? "" : b.dataset.k; if (E.feld === "schon" && E.zae && E.zae.schon == null && E.zae.alt) E.zae.schon = E.zahl; this._wtNeu(); const i = this.shadowRoot.querySelector(".wtfd input[type=text]"); if (i) i.focus(); return true; }
    if (a === "waxtart") {
      const k = b.dataset.k;
      if (C.WT_TYP[k]) { const Q = this._wtQuellen(k); if (!E.zae || E.zae.typ !== k) E.zae = { typ: k, id: Q.length === 1 ? Q[0].id : "", ziel: C.WT_TYP[k][4] }; if (E.art === "monat") Object.assign(E, { art: "zeit", every: 12, unit: "m" }); E.feld = E.zae.id ? "ziel" : "quelle"; }
      else { E.zae = null; if (k === "monat" && E.art !== "monat") Object.assign(E, { every: 1, unit: "y", mon: +(this._wt().today || "2027-01").slice(5, 7) }); E.art = k; E.feld = k === "monat" ? "fest" : "abstand"; }
      this._wtNeu(); return true;
    }
    if (a === "waxtwahl") {
      const f = b.dataset.f0, v = b.dataset.v;
      if (f === "z.id") { E.zae.id = v; delete E.zae.schon; E.zae.alt = false; E.feld = ""; const q = this._wtQuellen(E.zae.typ).find((x) => x.id === v); if (!E.name && q) E.name = `${q.name} warten`; }
      else if (f === "z.ziel") { E.zae.ziel = +v; E.feld = ""; } else if (f === "frist") { E.art = v === "ohne" ? "zaehler" : "zeit"; if (v === "ohne") E.feld = ""; }
      else if (f === "pro") { const p = v === "true"; if (p !== E.pro) E.lead = p ? Math.max(42, +E.lead || 0) : 7; E.pro = p; E.feld = ""; }
      else if (f === "last") { E.last = ""; E.feld = E.art === "zeit" && !E.zae ? "first" : ""; } else { E[f] = +v; E.feld = ""; }
      this._wtNeu(); return true;
    }
    if (a === "waxttpl") {
      const x = this._wtTpl()[+b.dataset.i]; if (!x) return true; const { typ, ziel, such, ...r } = x[1]; Object.assign(E, { art: "zeit", zae: null }, r.art === "monat" ? { every: 1, unit: "y" } : {}, r, { name: x[0], feld: "last" });
      if (typ) { const Q = this._wtQuellen(typ), q = Q.find((y) => such && such.test(y.name)) || (Q.length === 1 ? Q[0] : null); E.zae = { typ, ziel, id: q ? q.id : "" }; if (!r.every) Object.assign(E, { every: 12, unit: "m" }); if (!q) E.feld = "quelle"; }
      this._wtNeu(); return true;
    }
    if (a === "waxticon") { E.icon = b.dataset.k; this._wtNeu(); return true; }
    if (a === "waxtoff") { E.off = !E.off; this._wtNeu(); return true; }
    if (a === "waxtsave") {
      if (!String(E.name || "").trim()) { E.feld = "name"; this._wtNeu(); this._toast("Bitte einen Namen eingeben"); return true; }
      if (E.zae && !E.zae.id) { E.feld = "quelle"; this._wtNeu(); this._toast("Bitte wählen, was gezählt wird"); return true; }
      const { feld, zahl, zae, ...task } = E, z = zae && { typ: zae.typ, id: zae.id, ziel: +zae.ziel || C.WT_TYP[zae.typ][4], ...(zae.schon != null && zae.schon !== "" && !(zae.alt && +zae.schon === zahl) ? { schon: +zae.schon || 0 } : {}) };
      this._wtCall({ type: "fenster_heizung/wt_save", task: { ...task, every: +E.every || 1, lead: E.lead === "" ? 7 : +E.lead, mon: +E.mon || 1, mtag: +E.mtag || 1, zae: z || null } }, (r) => { const t = (r.tasks || []).find((x) => x.id === r.id); this._wtZu(); this._toast(t && t.due ? `Gespeichert, nächster Termin ${this._wtDay(t.due)}` : "Gespeichert"); });
      return true;
    }
    if (a === "waxtdel") {
      if (!E.id) return true; if (this._wtDelAsk !== E.id) { this._wtDelAsk = E.id; this._wtNeu(); return true; }
      this._wtCall({ type: "fenster_heizung/wt_act", act: "del", tid: E.id }, () => { this._wtZu(); this._toast("Termin gelöscht"); }); return true;
    }
    return false;
  }
