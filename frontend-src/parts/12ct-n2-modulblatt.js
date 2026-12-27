  /* ================= next2 N5.3: Einstellungen am Ort =================
     Jedes Modul der Schablone hat ein Einstellungen-Blatt: Hat es eigene Einstellungen, ist das ihr Blatt; sonst zeigt das
     gemeinsame Modul-Blatt (msset) Status, Ein/Aus und die Haus-Werte, die das Modul nutzt. Das zentrale Menü
     (Einstellungen › Module) öffnet genau dasselbe Blatt – es gibt eine Fassung jeder Einstellung. */
  static N2_MS_HAUS = { lu: ["aussen"], wp: ["aussen", "preis"], ga: ["wetter", "aussen"], pl: ["pv", "preis"], bt: ["preis", "batterie"], wa: [], mk: [] };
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
