  /* ================= next2 N4.7: Modul 9 Wetter & Warnungen in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Warnstufe, Amtlich, Draußen, Vorwarnung), Hauptbild: Zeitleiste der nächsten 48 Stunden.
     Details: Eigene Warnungen, Amtliche Warnungen, Was passiert, Verlauf, Rückblick. Seitenspalte: Verstanden/Schließen,
     Vorsorge, Mond, Karte, „Verbunden mit“. Einstellungen öffnen im Blatt. Anpassen- und Tablet-Modus bleiben bisherig. */
  _n2WxAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2WxPage(o) {
    const { S, C, d, hm, bHead, bSub, bLv, tone, soon, offOn, OL, offHot, O, staleBox, nextCard, tiles, acts, log, offCard, adm } = o, J = (x) => esc(JSON.stringify(x));
    const wnd = d.wind != null && isFinite(d.wind) ? d.wind : null, temp = d.o && d.o.t != null ? d.o.t : null;
    const satz = `${bHead}. ${bSub}`.replace(/\.\.$/, ".").replace(/([^.!?])$/, "$1.");
    const offN = OL.length, offLv = Math.max(0, ...OL.filter((x) => !x.vorab && !x.kommt).map((x) => x.stufe || 0));
    const bil = [
      { titel: "Warnstufe", wert: bLv ? `Stufe ${bLv}` : "Ruhig", einheit: "", art: bLv >= 3 ? "warnung" : bLv ? "warnung" : "gut", vergleich: bLv ? this._wxLvName(bLv) : "Keine Warnung aktiv" },
      { titel: "Amtlich", wert: !offOn ? "aus" : offN ? String(offN) : "keine", einheit: offN ? (offN === 1 ? "Meldung" : "Meldungen") : "", art: offHot || offLv ? "warnung" : "info", vergleich: !offOn ? "nicht eingerichtet" : offN ? "DWD, NINA oder MeteoAlarm" : "DWD, NINA oder MeteoAlarm" },
      { titel: "Draußen", wert: temp != null ? num(temp, 1) : "–", einheit: temp != null ? "°C" : "", art: "info", vergleich: wnd != null ? `Wind ${num(wnd, 0)} km/h${d.mx > wnd ? `, Böen ${num(d.mx, 0)}` : ""}` : "kein Windwert" },
      { titel: "Vorwarnung", wert: !C.ahead.on ? "aus" : soon.length ? "erwartet" : "ruhig", einheit: "", art: soon.length ? "warnung" : "info", vergleich: C.ahead.on ? `${C.ahead.hours} ${C.ahead.hours === 1 ? "Stunde" : "Stunden"} Vorlauf` : "Vorhersage nicht genutzt" },
    ];

    const mond = this._wxMondCard(), mp = this._wxMap(S), vor = this._wxVor(S, hm), bar = this._wxBar(S, hm), rev = this._wxReview(S);
    const verb = this._n2Verbunden([["fh", "window", "meldet offene Fenster"], ["ga", "garden", "schützt den Garten"]]);
    const tipp = tone === "soon" && soon.length ? `${this._wxsNames()[soon[0]]} wird erwartet – Vorsorge prüfen, bevor es losgeht.` : "";
    return `<sw-modulseite class="n2wx" modul="wx" symbol="shield" titel="Wetter &amp; Warnungen" satz="${esc(satz)}" ${adm ? `einstellungen data-n2act="wxsopen"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${staleBox ? `<div slot="bilanz" class="n2wxk">${staleBox}</div>` : ""}
      ${this._koWetter(S)}${nextCard}
      <div slot="details" class="n2wxk">${tiles}</div>
      ${offCard ? `<div slot="details" class="n2wxk">${offCard}</div>` : ""}
      <div slot="details" class="n2wxk">${acts}</div><div slot="details" class="n2wxk">${log}</div>
      ${rev ? `<div slot="details" class="n2wxk">${rev}</div>` : ""}
      ${this._glasVorTuer()}
      ${bar ? `<div slot="seite" class="n2wxk">${bar}</div>` : ""}
      ${vor ? `<div slot="seite" class="n2wxk">${vor}</div>` : ""}
      ${mp ? `<div slot="seite" class="n2wxk">${mp}</div>` : ""}${mond ? `<div slot="seite" class="n2wxk">${mond}</div>` : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
