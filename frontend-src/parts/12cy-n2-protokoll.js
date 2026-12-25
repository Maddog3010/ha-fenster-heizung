  /* ================= next2 N7: „Heute entschieden“, „Warum?“ und „Rückgängig“ =================
     Das Haus erklärt, was es von selbst geschaltet hat. Quelle ist das Kern-Protokoll (kern/protokoll.py) über das Abo
     „protokoll“ (heute) und protokoll_get (Verlauf, 30 Tage). Lesen dürfen alle, zurücknehmen nur Administratoren –
     geprüft wird das im Backend, die Oberfläche blendet den Knopf nur aus. */
  static N2PE = { fh: ["radiator", "Heizung"], ww: ["boiler", "Warmwasser"], ev: ["car", "E-Auto"], gs: ["plug", "Geräte"], bt: ["battery", "Akku"], rb: ["shutter", "Rollläden"], hp: ["house", "Haus-Profil"] };
  _n2PeAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._n2PeAb) return;
    this._n2PeAb = D.abo("protokoll", () => {
      this._n2PeD = D.stand("protokoll").wert || null;
      if (this._n2PeB) this._n2PeNeu();
      if (["st", "fh", "ww", "ev", "bt", "rb"].includes(this._mdActive()) && !this._modal) this._render();
    });
    this._n2PeD = D.stand("protokoll").wert || null;
  }
  _n2PeHeute(m) {
    this._n2PeAbo();
    const heute = new Date().toDateString(), an = this._mdList().map((x) => x.id);
    return ((this._n2PeD && this._n2PeD.heute) || []).filter((e) => new Date(e.t * 1000).toDateString() === heute && (m ? e.m === m : e.m === "hp" || an.includes(e.m)));
  }
  /* Zahl und Einheit nicht trennen („21 °C“) */
  _n2PeTxt(t) { return esc(t || "").replace(/(\d) (°C|kW|W|%|A|Uhr|Min\.)/g, "$1\u00a0$2"); }
  _n2PeUhr(t) { const d = new Date(t * 1000); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; }
  /* Schaltet der Heizplan mehrere Räume zur selben Zeit, ist das auf der Startseite eine Zeile */
  _n2PeBuendel(L) {
    const out = [], plan = (e) => e.m === "fh" && e.a === "plan" && !e.weg;
    for (let i = 0; i < L.length; i++) {
      let j = i; while (plan(L[i]) && j + 1 < L.length && plan(L[j + 1]) && Math.abs(L[j + 1].t - L[i].t) < 120) j++;
      if (j - i < 2) { out.push(L[i]); continue; }
      const G = L.slice(i, j + 1), runter = G.filter((e) => /abgesenkt/.test(e.titel)).length;
      out.push({ ...L[i], id: 0, titel: `${G.length} Räume ${runter === G.length ? "abgesenkt" : runter ? "umgestellt" : "wärmer gestellt"}`, viele: true }); i = j;
    }
    return out;
  }
  _n2PeZeile(e) {
    const [sym] = this.constructor.N2PE[e.m] || ["schedule"], unter = e.weg ? `zurückgenommen von ${esc(e.weg.wer)}, ${this._n2PeUhr(e.weg.t)}` : this._n2PeTxt(e.unter);
    return `<button class="n2pez${e.weg ? " weg" : ""}" data-act="${e.viele ? "n2pev" : "n2pew"}" data-k="${e.viele ? e.m : e.id}"><time>${this._n2PeUhr(e.t)}</time><span class="s" style="--f:var(--sw-modul-${e.m},var(--sw-akzent))" aria-hidden="true">${this._gx(sym, 26) || ""}</span><span class="x"><b>${this._n2PeTxt(e.titel)}</b><small>${unter}</small></span><em>${e.viele ? "Ansehen" : "Warum?"}</em></button>`;
  }
  _n2PeKarte() { const L = this._n2PeBuendel(this._n2PeHeute()); return L.length ? `<div class="n2pel">${L.slice(0, 4).map((e) => this._n2PeZeile(e)).join("")}</div>` : ""; }
  _n2PeModul(m) {
    const L = this._n2PeBuendel(this._n2PeHeute(m));
    return `<sw-karte slot="seite" titel="Heute entschieden" class="n2pem"><button slot="aktion" class="lnk" data-act="n2pev" data-k="${m}">Verlauf ›</button>${L.length ? `<div class="n2pel eng">${L.slice(0, 5).map((e) => this._n2PeZeile(e)).join("")}</div>` : `<div class="mut sm">Heute noch nichts. Was die letzten 30 Tage war, steht im Verlauf.</div>`}</sw-karte>`;
  }
  /* ---- Blatt (liegt neben #main, übersteht also jedes Neuzeichnen) */
  _n2PeBlatt() {
    const r = this.shadowRoot; let b = r.querySelector("sw-blatt.n2peb");
    if (!b) {
      b = document.createElement("sw-blatt"); b.className = "n2peb"; b.breite = 470; r.append(b);
      b.addEventListener("sw-schliessen", () => { this._n2PeB = null; });
    }
    return b;
  }
  _n2PeFinde(id) { const V = this._n2PeV || {}; return ((this._n2PeD && this._n2PeD.heute) || []).find((e) => e.id === id) || (V.liste || []).find((e) => e.id === id); }
  _n2PeNeu() {
    const B = this._n2PeB; if (!B) return;
    const b = this._n2PeBlatt(), [titel, inhalt, fuss] = B.art === "warum" ? this._n2PeWarum(B) : ["Verlauf", this._n2PeVerlauf(B), ""];
    const html = inhalt + (fuss ? `<div slot="fuss" class="n2pef">${fuss}</div>` : "");
    b.titel = titel; if (b._html !== html) { b.innerHTML = html; b._html = html; }
    if (!b.offen) b.offen = true;
  }
  _n2PeZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2peb"); this._n2PeB = null; if (b) { b.offen = false; } }
  _n2PeWarum(B) {
    const e = this._n2PeFinde(B.id); if (!e) return ["Warum?", `<div class="n2leer">Dieser Eintrag ist nicht mehr da.</div>`, ""];
    if (B.immerAuf && B.immer) return ["Immer so?", `<p class="n2pes">Du hast „${esc(e.titel)}“ zurückgenommen. Soll das künftig immer so sein?</p>
      <h4>Das ändert sich dauerhaft</h4><div class="n2sat"><p><b>${this._n2PeTxt(B.immer.neu)}</b></p></div><h4>Bisher</h4><div class="n2sat"><p>${this._n2PeTxt(B.immer.bisher)}</p></div>
      <div class="n2peh"><b aria-hidden="true">i</b><span>Das ist die normale Einstellung des Moduls. Unter Einstellungen › Regeln nimmst du sie mit einem Tipp zurück.</span></div>${B.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(B.fehler)}</span></div>` : ""}`,
      `<div class="n2pekn"><button class="n2pek" data-act="n2pein">Nur dieses Mal</button><button class="n2pek h" data-act="n2peis" data-k="${e.id}" ${B.busy ? "disabled" : ""}>Immer so</button></div>`];
    const adm = this._admin(), min = Math.max(0, Math.round((Date.now() / 1000 - e.t) / 60)), seit = min < 60 ? `${min} Min.` : min < 1440 ? `${Math.floor(min / 60)} Std. ${min % 60} Min.` : `${Math.floor(min / 1440)} ${min < 2880 ? "Tag" : "Tagen"}`;
    const geht = e.geht && !(e.bis && Date.now() / 1000 >= e.bis), heute = new Date(e.t * 1000).toDateString() === new Date().toDateString();
    const wann = `${heute ? "" : new Date(e.t * 1000).toLocaleDateString("de-DE", { day: "numeric", month: "long" }) + ", "}${this._n2PeUhr(e.t)} Uhr`;
    const g = (e.gruende || []).map((x) => `<div class="n2per"><i class="${x.soll ? (x.ok ? "ja" : "nein") : "info"}" aria-hidden="true">${x.soll ? (x.ok ? "✓" : "✕") : "·"}</i><span><b>${esc(x.n)}</b>${x.soll ? `<small>${esc(x.soll)}</small>` : ""}</span><em>${esc(x.ist)}</em></div>`).join("");
    const kasten = (cl, t) => `<div class="n2peh ${cl}" role="${cl === "rot" ? "alert" : "note"}"><b aria-hidden="true">i</b><span>${t}</span></div>`;
    let hinweis = "";
    if (e.weg) hinweis = kasten("", `<b>Zurückgenommen</b> von ${esc(e.weg.wer)} um ${this._n2PeUhr(e.weg.t)} Uhr: ${esc(e.weg.text)}.`);
    else if (e.hin) hinweis = kasten("", `<b>${esc(e.hin)}.</b> Es ist nichts passiert, die Einstellung von Hand gilt.`);
    else if (geht) hinweis = kasten("", `<b>Rückgängig:</b> ${esc(e.rueck)}${adm ? "" : " Das dürfen nur Administratoren."}`);
    else if (e.zu) hinweis = kasten("", esc(e.zu));
    else if (["legionellen", "schutz"].includes(e.a)) hinweis = kasten("", "Das dient der Sicherheit und lässt sich nicht zurücknehmen.");
    if (B.fehler) hinweis += kasten("rot", esc(B.fehler));
    const anders = adm && e.gilt ? this._n2PeAnders(e.m) : [];
    const liste = B.anders && anders.length ? `<div class="n2pea">${anders.map((c) => `<button data-act="n2peb" data-k="${esc(JSON.stringify({ id: c.id, p: c.p || {} }))}">${c.t}</button>`).join("")}</div>` : "";
    const kn = [];
    if (anders.length) kn.push(`<button class="n2pek" data-act="n2peo" aria-expanded="${!!B.anders}">Jetzt anders ${B.anders ? "▴" : "▾"}</button>`);
    if (adm && geht) kn.push(`<button class="n2pek h" data-act="n2per" data-k="${e.id}" ${B.busy ? "disabled" : ""}>${B.busy ? "Einen Moment …" : "Rückgängig"}</button>`);
    if (adm && e.weg && B.immer === undefined) { B.immer = null; this._hass.callWS({ type: "fenster_heizung/protokoll_immer", nr: e.id }).then((r) => { if (r && r.neu) { B.immer = r; this._n2PeNeu(); } }).catch(() => { /* ohne „Immer so“ */ }); }
    if (adm && e.weg && B.immer) kn.push(`<button class="n2pek" data-act="n2peia">Immer so …</button>`);
    if (adm && e.weg && e.haelt) kn.push(`<button class="n2pek h" data-act="n2peu" data-k="${e.id}" ${B.busy ? "disabled" : ""}>${B.busy ? "Einen Moment …" : "Wieder automatisch"}</button>`);
    return [e.frage || e.titel, `${B.von != null ? `<button class="lnk n2pez0" data-act="n2pev" data-k="${esc(B.von)}">‹ Verlauf</button>` : ""}<p class="n2pes">${esc(e.satz || e.unter)}</p>
      ${g ? `<h4>${e.gruende.some((x) => x.soll) ? "Was dafür nötig war" : "Auf einen Blick"}</h4><div class="n2peg">${g}</div>` : ""}
      <h4>${e.gilt && !e.weg ? "Bisher" : "Wann"}</h4><div class="n2peg"><div class="n2per o"><span><b>${esc(e.titel)}</b><small>${esc(e.unter || "")}${e.n > 1 ? ` · ${e.n}-mal angepasst` : ""}</small></span><em>${e.gilt && !e.weg ? `seit ${seit}` : wann}</em></div></div>${hinweis}`,
      kn.length ? `${liste}<div class="n2pekn">${kn.join("")}</div>` : ""];
  }
  /* „Jetzt anders“: vorhandene Befehle des Moduls */
  _n2PeAnders(m) {
    let B = []; try { B = this._n2Befehle(); } catch (_) { return []; }
    const T = { ww_jetzt: "Jetzt voll aufheizen", ev_voll: "Voll laden", ev_sonne: "Heute nur mit Sonne" };
    return (m === "ww" ? ["ww_jetzt"] : m === "ev" ? ["ev_voll", "ev_sonne"] : []).filter((id) => B.some((c) => c.id === id)).map((id) => ({ id, t: T[id] }));
  }
  _n2PeVerlauf(B) {
    const V = this._n2PeV || {}, mods = Object.entries(this.constructor.N2PE).filter(([k]) => k === "hp" || this._mdList().some((m) => m.id === k));
    const chips = `<div class="n2pec" role="group" aria-label="Filter">${[["", ["", "Alle"]], ...mods].map(([k, x]) => `<button class="${B.m === k ? "on" : ""}" data-act="n2pev" data-k="${k}" aria-pressed="${B.m === k}">${x[1]}</button>`).join("")}</div>`;
    if (V.fehler) return `${chips}<div class="n2leer">Der Verlauf ist gerade nicht verfügbar: ${esc(V.fehler)}</div>`;
    if (V.m !== B.m || !V.liste) return `${chips}<div class="n2leer">Wird geladen …</div>`;
    if (!V.liste.length) return `${chips}<div class="n2leer">Noch keine Einträge. Sobald das Haus etwas von selbst schaltet, steht es hier mit dem Grund.</div>`;
    const tag = (t) => { const d = new Date(t * 1000), h = new Date(), g = new Date(Date.now() - 864e5); return d.toDateString() === h.toDateString() ? "Heute" : d.toDateString() === g.toDateString() ? "Gestern" : d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }); };
    let alt = "", out = "";
    V.liste.forEach((e) => { const t = tag(e.t); if (t !== alt) { out += `${alt ? "</div>" : ""}<h4>${t}</h4><div class="n2pel">`; alt = t; } out += this._n2PeZeile(e); });
    return `${chips}${out}</div>${V.mehr ? `<button class="n2pek" style="width:100%;margin-top:12px" data-act="n2pem">Ältere anzeigen</button>` : ""}`;
  }
  _n2PeHole(m, vor) {
    const alt = vor ? this._n2PeV.liste : [];
    this._hass.callWS({ type: "fenster_heizung/protokoll_get", modul: m, ...(vor ? { vor } : {}) })
      .then((r) => { if (!this._n2PeB || (this._n2PeB.art === "verlauf" && this._n2PeB.m !== m)) return; this._n2PeV = { m, liste: [...alt, ...(r.liste || [])], mehr: !!r.mehr }; })
      .catch((x) => { this._n2PeV = { m, fehler: (x && x.message) || "keine Verbindung" }; }).finally(() => this._n2PeNeu());
  }
  _n2PeAct(a, k) {
    const B = this._n2PeB;
    if (a === "n2pew") { this._n2PeB = { art: "warum", id: +k, von: B && B.art === "verlauf" ? B.m : null }; this._n2PeNeu(); return true; }
    if (a === "n2pev") { this._n2PeB = { art: "verlauf", m: k || "" }; if (!this._n2PeV || this._n2PeV.m !== (k || "") || !B) this._n2PeHole(k || ""); this._n2PeNeu(); return true; }
    if (a === "n2pem") { const L = (this._n2PeV || {}).liste || []; if (L.length) this._n2PeHole(B.m, L[L.length - 1].id); return true; }
    if (a === "n2peo") { B.anders = !B.anders; this._n2PeNeu(); return true; }
    if (a === "n2peia" || a === "n2pein") { B.immerAuf = a === "n2peia"; B.fehler = ""; this._n2PeNeu(); return true; }
    if (a === "n2peis") {
      if (B.busy) return true; B.busy = true; this._n2PeNeu();
      this._hass.callWS({ type: "fenster_heizung/protokoll_immer", nr: +k, speichern: true }).then((r) => { this._n2PeZu(); this._n2SaFrisch(r.modul); this._n2RgD = null; this._n2SaMeldung("Gemerkt: " + r.neu); })
        .catch((x) => { B.busy = false; B.fehler = (x && x.message) || "Das hat nicht geklappt."; this._n2PeNeu(); });
      return true;
    }
    if (a === "n2peb") { this._n2PeZu(); this._n2Befehl(k); return true; }
    if (a === "n2pet") { setTimeout(() => { this._n2PeT = !this._n2PeT; this._render(); }, 0); return true; }
    if (a === "n2per" || a === "n2peu") {
      if (!B || B.busy) return true;
      B.busy = true; B.fehler = ""; this._n2PeNeu();
      this._hass.callWS({ type: "fenster_heizung/protokoll_zurueck", nr: +k, auto: a === "n2peu" }).then((r) => {
        const V = this._n2PeV; if (V && V.liste) V.liste = V.liste.map((e) => (e.id === r.eintrag.id ? r.eintrag : e));
        if (this._n2PeD && this._n2PeD.heute) this._n2PeD = { ...this._n2PeD, heute: this._n2PeD.heute.map((e) => (e.id === r.eintrag.id ? r.eintrag : e)) };
        this._n2PeZu(); this._render(); if (B && this._n2WbNeu) this._n2WbNeu();
        const rm = globalThis.swNext2 && globalThis.swNext2.rueckmeldung; if (rm) rm(r.text, { art: "gut" }, this.shadowRoot); else this._toast(r.text);
      }).catch((x) => { B.busy = false; B.fehler = (x && x.message) || "Das hat nicht geklappt."; this._n2PeNeu(); });
      return true;
    }
    return false;
  }
