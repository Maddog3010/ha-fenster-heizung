  /* ================= next2 N8: Haus-Profile und Regeln =================
     Einstellungen › Haus-Profile: Normal, Sparen, Urlaub, Gäste. Ein Profil liegt über den Einstellungen (kern/profil.py) und
     hinterlässt nichts. Einstellungen › Regeln: alles, was mit „Immer so“ gemerkt wurde, mit Rückweg. */
  static N2PF = { "": ["house", "Normal", "Alles nach deinen Einstellungen"], sparen: ["price", "Sparen", "Räume 1 °C kühler, Auto nur mit Sonne"], urlaub: ["sun", "Urlaub", "Haus abgesenkt, zur Rückkehr warm"], gaeste: ["people", "Gäste", "Warmwasser den ganzen Tag, Gästezimmer warm"] };
  _n2PfAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._n2PfAb) return;
    this._n2PfAb = D.abo("profil", () => { this._n2PfD = D.stand("profil").wert || null; if (!this._modal && (this._mdActive() === "st" || this._stOpen)) this._render(); });
    this._n2PfD = D.stand("profil").wert || null;
  }
  _n2PfBis(D) { if (D.aktiv === "urlaub" && D.urlaub) return `bis ${new Date(D.urlaub.to + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" })}`; return D.bis ? `bis ${new Date(D.bis * 1000).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}` : "bis zum Ausschalten"; }
  _n2PfChip() { this._n2PfAbo(); const D = this._n2PfD; if (!D || !D.aktiv) return ""; const P = this.constructor.N2PF[D.aktiv]; return `<button class="c n2pfc" data-act="n2pfgo" style="--c:var(--sw-info,#60a5fa)">Profil „${P[1]}“ ${this._n2PfBis(D)}</button>`; }
  _n2PfSeite(roh) {
    const card = (h, t) => roh(`<div class="n2pfi">${h}</div>`, t);
    this._n2PfAbo(); const D = this._n2PfD;
    if (!D || !D.zeilen) return card(`<div class="n2leer">Die Haus-Profile werden geladen …</div>`);
    const F = this._n2PfF || (this._n2PfF = {}), W = F.wahl === undefined ? D.aktiv : F.wahl, tag = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const K = Object.entries(this.constructor.N2PF).map(([k, [s, n, u]]) => { const an = D.aktiv === k, pl = k === "urlaub" && D.urlaub && D.urlaub.geplant; return `<button class="${W === k ? "on" : ""}" aria-pressed="${W === k}" data-act="n2pfw" data-k="${k}">${this._gx(s, 36) || ""}<b>${n}</b><small>${an && k ? this._n2PfBis(D) : pl ? `ab ${new Date(D.urlaub.from + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" })}` : u}</small>${an ? "<i>● aktiv</i>" : pl ? "<i>geplant</i>" : ""}</button>`; }).join("");
    const nm = { fh: "radiator", ww: "boiler", ev: "car", sf: "shield" }, Z = (D.zeilen[W] || []).filter((z) => z.m === "fh" || z.m === "sf" || this._mdList().some((m) => m.id === z.m));
    const wie = W && W !== D.aktiv, sel = (k, v) => `<label class="n2pfs"><span>${k === "gast" ? "Gästezimmer" : "heizt wie"}</span><select data-n2pf="${k}"><option value="">bitte wählen</option>${D.raeume.map((r) => `<option value="${esc(r.id)}" ${v === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label>`;
    const zeit = W === "urlaub" ? `<div class="n2pfz"><label class="n2pfs"><span>Vom</span><input type="date" data-n2pf="von" value="${esc(F.von || (D.urlaub && D.urlaub.from) || tag(0))}"></label><label class="n2pfs"><span>bis zur Rückkehr am</span><input type="date" data-n2pf="bis" value="${esc(F.bis || (D.urlaub && D.urlaub.to) || tag(7))}"></label></div>`
      : W ? `<div class="n2pec" role="group" aria-label="Dauer">${[["", "bis zum Ausschalten"], ["1", "1 Tag"], ["3", "3 Tage"], ["7", "7 Tage"]].map(([k, t]) => `<button class="${(F.tage || "") === k ? "on" : ""}" aria-pressed="${(F.tage || "") === k}" data-act="n2pft" data-k="${k}">${t}</button>`).join("")}</div>` : "";
    const gast = W === "gaeste" ? `<div class="n2pfz">${sel("gast", F.gast === undefined ? D.gast : F.gast)}${sel("wie", F.wie === undefined ? D.wie : F.wie)}</div>` : "";
    const knopf = W === D.aktiv && W ? `<button class="n2pek" data-act="n2pfs" data-k="">Beenden, zurück zu „Normal“</button>${W === "urlaub" || W === "gaeste" ? `<button class="n2pek h" data-act="n2pfs" data-k="${W}">Änderung übernehmen</button>` : ""}` : W ? `<button class="n2pek h" data-act="n2pfs" data-k="${W}">„${this.constructor.N2PF[W][1]}“ ${W === "urlaub" ? "planen" : "einschalten"}</button>` : D.aktiv ? `<button class="n2pek h" data-act="n2pfs" data-k="">Zurück zu „Normal“</button>` : D.urlaub && D.urlaub.geplant ? `<button class="n2pek" data-act="n2pfs" data-k="">Geplanten Urlaub löschen</button>` : "";
    const kal = Object.keys(this._hass.states).filter((e) => e.startsWith("calendar.")).sort(), A = D.auto || {};
    const auto = card(`<div class="n2per o"><span><b>Alle weg: „Sparen“</b><small>Endet, sobald jemand heimkommt</small></span><button class="sw ${A.weg ? "on" : ""}" role="switch" aria-checked="${!!A.weg}" aria-label="Sparen, wenn alle weg sind" data-act="n2pfa" ${D.sponsor ? "" : "disabled"}></button></div>
      <div class="n2per o"><span><b>Kalender: „Urlaub“</b><small>Ein Termin mit „Urlaub“ im Titel plant den Urlaub</small></span><select data-n2pf="kal" aria-label="Kalender" ${D.sponsor ? "" : "disabled"}><option value="">aus</option>${kal.map((e) => `<option value="${esc(e)}" ${A.kal === e ? "selected" : ""}>${esc(this._wzName(e))}</option>`).join("")}</select></div>
      ${D.sponsor ? "" : `<div class="mut sm" style="margin-top:8px">Die Automatik ist für Sponsoren. Profile von Hand sind für alle.</div>`}`, "Von selbst umschalten");
    return `<p class="mut" style="margin:0 2px 14px">Ein Tipp stellt alle Module passend um. Deine Einstellungen bleiben, danach gelten sie wieder.</p><div class="n2sav n2pfk" role="group" aria-label="Profile">${K}</div>
      ${W || knopf ? card(`${Z.map((z) => `<div class="n2pfq"><span aria-hidden="true">${this._gx(nm[z.m], 28) || ""}</span><b>${esc(z.n)}</b><span>${this._n2PeTxt(z.t)}</span></div>`).join("")}${gast}${zeit}${F.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(F.fehler)}</span></div>` : ""}<div class="n2pekn" style="margin-top:14px">${knopf}</div>`, W ? `Was „${this.constructor.N2PF[W][1]}“ ändert` : "Normal") : ""}${auto}`;
  }
  _n2RgSeite(roh) {
    const card = (h) => roh(`<div class="n2pfi">${h}</div>`);
    if (!this._n2RgD) { this._n2RgD = { laedt: 1 }; this._hass.callWS({ type: "fenster_heizung/regeln_get" }).then((r) => { this._n2RgD = r; this._render(); }).catch(() => { this._n2RgD = { regeln: [] }; this._render(); }); }
    const L = this._n2RgD.regeln; if (!L) return card(`<div class="n2leer">Wird geladen …</div>`);
    if (!L.length) return card(`<div class="n2leer">Noch keine Regeln. Nimmst du eine Entscheidung mit „Rückgängig“ zurück, kannst du dort „Immer so“ wählen. Dann steht sie hier.</div>`);
    return card(L.map((e) => `<div class="n2per o"><span><b>${this._n2PeTxt(e.text)}</b><small>Vorher: ${this._n2PeTxt(e.bisher || "")}<br>${esc(e.wer)}, ${new Date(e.t * 1000).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}</small></span><button class="lnk" data-act="n2pfr" data-k="${e.id}">Zurücknehmen</button></div>`).join(""));
  }
  _n2PfLesen() { const F = this._n2PfF || (this._n2PfF = {}); this.shadowRoot.querySelectorAll("[data-n2pf]").forEach((i) => { if (i.dataset.n2pf !== "kal") F[i.dataset.n2pf] = i.value; }); return F; }
  _n2PfSende(d, text) {
    const F = this._n2PfF || (this._n2PfF = {});
    return this._hass.callWS({ type: "fenster_heizung/profil_set", daten: d }).then((r) => { this._n2PfD = r; this._n2PfF = {}; this._render(); if (text) this._n2SaMeldung(text); this._n2SaFrisch(""); }).catch((x) => { F.fehler = (x && x.message) || "Das hat nicht geklappt."; this._render(); });
  }
  _n2PfAct(a, k) {
    const D = this._n2PfD || {};
    if (a === "n2pfgo") { this._modal = null; this._renderModal(); this._stOpen = true; this._stA = "pf"; this._stS = ""; this._n2PfF = {}; this._render(); const s = this._scrollEl && this._scrollEl(); if (s) s.scrollTop = 0; return true; }
    if (a === "n2pfw") { this._n2PfF = { ...this._n2PfLesen(), wahl: k, fehler: "" }; this._render(); return true; }
    if (a === "n2pft") { this._n2PfF = { ...this._n2PfLesen(), tage: k }; this._render(); return true; }
    if (a === "n2pfa") { this._n2PfSende({ auto: { weg: !(D.auto || {}).weg } }); return true; }
    if (a === "n2pfkal") { this._n2PfSende({ auto: { kal: k } }); return true; }
    if (a === "n2pfr") { this._n2SaZurueck(+k).then(() => { this._n2RgD = null; this._render(); }); return true; }
    if (a === "n2pfs") {
      const F = this._n2PfLesen(), d = { profil: k, ...(k === "urlaub" ? { von: F.von, bis: F.bis } : k ? { tage: F.tage ? +F.tage : null } : {}), ...(k === "gaeste" ? { gast: F.gast || "", wie: F.wie || "" } : {}) };
      this._n2PfSende(d, k ? `Profil „${this.constructor.N2PF[k][1]}“ ${k === "urlaub" ? "geplant" : "eingeschaltet"}` : "Es gelten wieder deine normalen Einstellungen"); return true;
    }
    return false;
  }
