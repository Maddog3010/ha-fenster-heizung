  /* ================= next2 N4.12: Modul 11 Sicherheit in der Schablone =================
     Kopf mit Lage-Satz (Alarm, Hinweise oder alles in Ordnung), Bilanz: Alarme, Melder, Batterien, Prüfung. Hauptbild: die Reiter
     Übersicht, Melder, Grundriss und Wartung mit ihren bisherigen Inhalten. Die Einstellungen (früher ein Reiter) öffnen im Blatt.
     Seitenspalte: „Verbunden mit“. Tablet-Modus und „Optik: wie bisher“ (auch „Melder: wie bisher“) bleiben bisherig. */
  _n2SfAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()) && !!(this._sfNew && this._sfNew()); }
  _n2SfPage() {
    this._sfxLoad();
    const T = this._sfStat(), { l, al, low, due, life, pa, act, bad } = T, off = T.off.filter((x) => !x.ask), J = (x) => esc(JSON.stringify(x)), adm = this._admin();
    let tab = this._sfTab(); if (tab === "se") tab = "ov";
    const tabs = [["ov", "Übersicht"], ["me", "Melder"], ["pl", "Grundriss"], ["wa", "Wartung"]];
    const bar = `<div class="sftabs" role="tablist">${tabs.map(([k, t]) => `<button class="${k === tab ? "on" : ""}" data-act="sfxtab" data-k="${k}" role="tab" aria-selected="${k === tab}">${t}</button>`).join("")}</div>`;
    const body = this._sfV ? this._sfView(this._sfV, T) : tab === "me" ? this._sfMel(T) : tab === "pl" ? this._sfPlan(T) : tab === "wa" ? this._sfWart(T) : this._sfOv(T);
    let satz;
    if (!l.length) satz = "Noch keine Melder – sie erscheinen hier automatisch aus Home Assistant oder du trägst sie in den Einstellungen ein.";
    else if (al.length) satz = `${al.length > 1 ? al.length + " Alarme aktiv" : "Alarm: " + String(al[0].kind || "Melder").replace(/melder$/i, "alarm") + " · " + (al[0].room || al[0].area || al[0].name)} – ${al.map((x) => x.name).join(", ")}.`;
    else if (bad === "warn") satz = "Alles ruhig, aber Hinweise: " + [low.length ? `${low.length} Batterie${low.length === 1 ? "" : "n"} schwach` : "", off.length ? `${off.length} nicht erreichbar` : "", due.length ? "Prüfung fällig" : "", life.length ? `${life.length} Melder zu tauschen` : ""].filter(Boolean).join(", ") + ".";
    else satz = `Alles in Ordnung – ${act.length} Melder, alle erreichbar, Batterien gut${pa.length ? `, ${pa.length} ausgeschaltet` : ""}.`;
    const last = T.S.test && T.S.test.last;
    const bil = [
      { titel: "Alarme", wert: al.length ? String(al.length) : "keine", einheit: "", art: al.length ? "warnung" : "gut", vergleich: al.length ? "aktiv" : "alles ruhig" },
      { titel: "Melder", wert: String(act.length), einheit: "", art: off.length ? "warnung" : "info", vergleich: off.length ? `${off.length} nicht erreichbar` : pa.length ? `${pa.length} ausgeschaltet` : "alle erreichbar" },
      { titel: "Batterien", wert: low.length ? String(low.length) : "gut", einheit: "", art: low.length ? "warnung" : "gut", vergleich: low.length ? `${low.length === 1 ? "Batterie" : "Batterien"} schwach` : "alle über der Schwelle" },
      { titel: "Prüfung", wert: !T.C.test.on ? "aus" : due.length ? "fällig" : "läuft", einheit: "", art: due.length ? "warnung" : "gut", vergleich: last ? "zuletzt " + this._sfAgo(last) : "noch nie geprüft" },
    ];
    const verb = this._n2Verbunden([["gr", "houseGarage", "zeigt Melder im Plan"], ["fh", "radiator", "meldet offene Fenster"], ["wa", "wrench", "plant den Tausch"], ["en", "energyMix", "schaltet bei Alarm"]]);
    return `<sw-modulseite class="n2sf" breitbild modul="sf" symbol="shield" titel="Sicherheit im Haus" satz="${esc(satz)}" ${adm ? `einstellungen data-n2act="sfxopen"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div class="n2sfk">${this._sfBetaLine()}${bar}<div class="sfv9">${body}</div></div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }
  /* Blatt: die Einstellungen (früher der Reiter) mit „Fertig“ unten */
  _n2SfBlatt() {
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sh"><div><b>Sicherheit im Haus</b><span>Modul 11 · Einstellungen</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("sliders", 15)}Einstellungen</div><div class="sfv9">${this._sfSet(this._sfStat())}</div>
      <div class="foot2"><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
