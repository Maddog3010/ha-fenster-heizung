  /* ================= next2 N4.15: Hülle für Module mit eigener Datei =================
     Ein Modul (frontend-src/module/<id>.js) liefert in seiner Definition `schablone(p, m)` und bekommt dafür die Seitenhülle vom Host:
       { symbol, titel, satz, bilanz: [{titel, wert, einheit, art, vergleich}], steuerung?: html, body: html, details?: html,
         verbunden?: [[modulId, symbol, text]], tipp?: text, einstellungen?: "<fmxa-Aktion>" }
     Einstellungen öffnen im gemeinsamen Blatt (Modal-Typ „adx“ des Moduls). Ohne next2 (oder im Tablet-Modus) gilt weiter `page`. */
  _n2FmOn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2FmAn(id) {
    if (!id || !this._n2FmOn()) return false;
    const m = this._mdList().find((x) => x.id === id), d = m && m.fest ? this._fmDef(m.fest) : null;
    return !!(d && typeof d.schablone === "function");
  }
  _n2FmHuelle(m, o) {
    const J = (x) => esc(JSON.stringify(x)), adm = this._admin(), id = m.fest;
    const verb = o.verbunden ? this._n2Verbunden(o.verbunden) : [];
    return `<sw-modulseite class="n2ad n2ad-${esc(id)}" ${o.breit ? "breitbild" : ""} modul="${esc(m.id)}" symbol="${esc(o.symbol || m.icon || "puzzle")}" titel="${esc(o.titel || m.name)}" satz="${esc(o.satz || "")}" ${o.einstellungen && adm ? `einstellungen data-n2act="fmxa" data-fm="${esc(id)}" data-a="${esc(o.einstellungen)}"` : ""}>
      ${o.bilanz && o.bilanz.length ? `<sw-bilanz slot="bilanz" werte="${J(o.bilanz)}"></sw-bilanz>` : ""}
      ${o.steuerung ? `<div slot="steuerung" class="n2adst">${o.steuerung}</div>` : ""}
      <div class="n2adk">${o.body || ""}</div>
      ${o.details ? `<div slot="details" class="n2adk">${o.details}</div>` : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((x) => x.id))}"></sw-verbunden>` : ""}
      ${o.tipp ? `<sw-tipp slot="seite">${esc(o.tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
