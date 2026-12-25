  /* ================= next2 N5.3: Einstellungen am Ort =================
     Jedes Modul der Schablone hat ein Einstellungen-Blatt: Hat es eigene Einstellungen, ist das ihr Blatt; sonst zeigt das
     gemeinsame Modul-Blatt (msset) Status, Ein/Aus und die Haus-Werte, die das Modul nutzt. Das zentrale Menü
     (Einstellungen › Module) öffnet genau dasselbe Blatt – es gibt eine Fassung jeder Einstellung. */
  static N2_MS_HAUS = { lu: ["aussen"], rb: ["wind", "aussen"], wp: ["aussen", "preis"], ga: ["wetter", "aussen"], pl: ["pv", "preis"], bt: ["preis", "batterie"], wa: [], mk: [] };
  /* Module ohne eigenes Blatt: der Knopf „Einstellungen“ im Seitenkopf öffnet das gemeinsame Blatt */
  _n2MsAttach() {
    const sr = this.shadowRoot, adm = this._admin();
    if (!sr || !adm) return;
    sr.querySelectorAll("sw-modulseite[modul]").forEach((n) => {
      const id = n.getAttribute("modul");
      if (n.hasAttribute("einstellungen") || !(id in this.constructor.N2_MS_HAUS)) return;
      n.dataset.n2act = "msxopen"; n.dataset.k = id; n.setAttribute("einstellungen", "");
    });
  }
  /* Leistung aller Speicher, egal ob ein Sensor mit Vorzeichen oder je einer für Laden und Entladen gewählt ist */
  _n2HwAkku() {
    if (!this._enBats().length) return "";
    const s = this._enBatW(); if (s == null) return "liefert gerade nichts";
    return s > 5 ? `lädt ${wfmt(s)}` : s < -5 ? `entlädt ${wfmt(-s)}` : "ruht";
  }
  _n2MsRows(id) {
    const E = this._enState(), nm = (e) => (e ? this._wzName(e) : ""), W = () => (this._wxs && this._wxs().cfg) || {};
    const R = {
      aussen: () => this._n2HwZeile("thermo", "Außentemperatur", this._n2HwTemp(this._n2HwAussen()), "wx", "Wetter-Entität oder Außenfühler"),
      wind: () => this._n2HwZeile("fan", "Wind", nm(W().wind) || "aus der Wetter-Entität", "wx", "Für die Sturmwarnung"),
      wetter: () => this._n2HwZeile("partly", "Wetterquelle", nm(this._wxCfg().entity) || "automatisch", "wx", "Wetter-Entität des Hauses"),
      preis: () => this._n2HwZeile("total", "Strompreis", `${num(this._price(), 1)} ct/kWh`, "pr", "Bezugspreis"),
      pv: () => this._n2HwZeile("sun", "Solar-Leistung", nm(E.ent.pv), "en", "Solaranlage"),
      batterie: () => this._n2HwZeile("battery", "Batterie", this._n2HwAkku(), "en", "Leistung des Speichers"),
    };
    return (this.constructor.N2_MS_HAUS[id] || []).map((k) => R[k]()).join("");
  }
  _n2MsModal() {
    const id = (this._modal || {}).id, m = MODS.find((x) => x.id === id);
    if (!m) return "";
    const adm = this._admin(), s = this._mdState(), on = this._stIsOn(m), rows = this._n2MsRows(id), v = MV[id];
    const st = m.beta ? STG[modSt(m)].t : "Stabil";
    return `<div class="ov" data-act="msxdone"></div><div class="sheet" role="dialog" aria-modal="true">
      <div class="sh"><div><b>${esc(m.name)}</b><span>Modul ${m.n} · Einstellungen</span></div><button class="ibtn" data-act="msxdone" aria-label="Schließen">${ic("close", 18)}</button></div>
      <div class="lsec">${ic("info", 15)}Stand</div>
      <div class="vrow"><span>Status<small class="mut" style="display:block">${m.beta ? "Neue Module wachsen in Stufen; Einstellungen kommen mit." : "Fertig und im Alltag erprobt."}</small></span><b>${esc(st)}${v ? " · v" + esc(v.v) : ""}</b></div>
      ${adm && id !== "fh" ? `<div class="vrow"><span>Modul eingeschaltet<small class="mut" style="display:block">Ausschalten löscht nichts.</small></span><button class="sw ${on ? "on" : ""}" data-act="msxtog" data-k="${esc(id)}" aria-pressed="${!!on}" aria-label="${esc(m.name)} ein- oder ausschalten"></button></div>` : ""}
      <div class="lsec">${ic("home", 15)}Werte aus dem Haus</div>
      ${rows || `<div class="mut sm" style="margin:4px 0 8px">Dieses Modul braucht keine Haus-Werte.</div>`}
      <div class="mut sm" style="margin:10px 0 0">${rows ? "Diese Werte gehören dem ganzen Haus und werden nur dort geändert. " : ""}Eigene Einstellungen hat dieses Modul noch nicht; sie kommen mit seinen nächsten Stufen.</div>
      <div class="foot2"><button class="btn2 pri" data-act="msxdone">Fertig</button></div></div>`;
  }
  _n2MsAct(a, b) {
    if (a === "msxopen") { this._stOpen = false; this._modal = { type: "msset", id: b.dataset.k }; this._renderModal(); return true; }
    if (a === "msxdone") { this._modal = null; this._renderModal(); return true; }
    if (a === "msxtog") { const k = b.dataset.k; this._modal = null; this._renderModal(); this._mdAct("mdtog", { dataset: { k }, closest: () => null }); return true; }
    return false;
  }
