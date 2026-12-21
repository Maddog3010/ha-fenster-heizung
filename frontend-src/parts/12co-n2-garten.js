  /* ================= next2 N4.14: Modul 10 Garten in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Bausteine, Fläche, Zonen, Leitungen), Hauptbild die 3D-Ansicht. „Bearbeiten“ bleibt eine Werkzeugseite.
     Einstellungen im gemeinsamen Modul-Blatt. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. (N6.7a: Müll und Licht in eigenen Dateien.) */
  _n2GaAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()) && !this._gaDr; }
  _n2GaPage(o) {
    const { defs, grid, els, plot, dyn, sv } = o, J = (x) => esc(JSON.stringify(x));
    const fl = plot && plot.pts ? Math.round(gaFlaeche(plot.pts)) : 0, zonen = dyn ? new Set(els.filter((e) => e.z > 0).map((e) => e.z)).size : 4, nP = dyn ? ((sv && sv.pipes) || []).length : 0;
    const satz = dyn ? `Dein Garten: ${els.length} ${els.length === 1 ? "Baustein" : "Bausteine"} auf ${num(fl, 0)} m². Es wird nichts geschaltet.` : "Beispielgarten mit Beispielwerten – mit „Bearbeiten“ baust du deinen eigenen. Es wird nichts geschaltet.";
    const bil = [
      { titel: "Bausteine", wert: dyn ? String(els.length) : "Beispiel", einheit: "", art: "info", vergleich: dyn ? "im Garten" : "noch nicht eingerichtet" },
      { titel: "Fläche", wert: fl ? num(fl, 0) : "–", einheit: fl ? "m²" : "", art: "info", vergleich: "Grundstück" },
      { titel: "Zonen", wert: String(zonen), einheit: "", art: "info", vergleich: dyn ? "mit Bausteinen belegt" : "Beispiel" },
      { titel: "Leitungen", wert: String(nP), einheit: "", art: "info", vergleich: nP ? "im Plan" : "noch keine gezeichnet" },
    ];
    const verb = this._n2Verbunden([["wx", "weather", "liefert Regen und Frost"], ["sp", "sun", "liefert Sonne"], ["gr", "houseGarage", "kennt das Grundstück"]]);
    return `<sw-modulseite class="n2ga" breitbild modul="ga" symbol="garden" titel="Garten" satz="${esc(satz)}">
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div class="n2gak">${defs}${grid}</div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      <sw-tipp slot="seite">In Entwicklung: Du siehst ${dyn ? "deinen Garten" : "einen Beispielgarten"}, es wird nichts geschaltet. Mit „Bearbeiten“ baust du ihn um (nur Administratoren).</sw-tipp>
    </sw-modulseite>`;
  }
