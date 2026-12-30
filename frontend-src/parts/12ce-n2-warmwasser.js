  /* ================= next2 N4.6: Modul 2 Warmwasser in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (oben im Speicher, Duschen, Zirkulation, Legionellenschutz), Hauptbild: Speicherverlauf 24 Std.
     Details: Zeitplan, Zirkulation, Legionellenschutz, PV-Überschuss. Seitenspalte: Speicher mit Tasten, Zustand,
     „Verbunden mit“. Einstellungen öffnen im Blatt (Modul einrichten). Anpassen- und Tablet-Modus bleiben bisherig. */
  _n2WwAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2WwPage(o) {
    const { W, E, t, st, sh, want, pumpOn, rv, legD, pvNow, hasGen, hasPump, srcMin, pumpMin, acts, chart, heatC, circC, legC, pvC, dg, adm } = o, J = (x) => esc(JSON.stringify(x));
    const art = st[2] === "ok" ? "gut" : st[2] === "warn" ? "warnung" : "info";
    const satz = `${st[1]}${t.top != null ? ` – oben im Speicher ${num(t.top, 1)} °C, Soll ${num(want, 0)} °C` : ""}${sh != null ? `, reicht für ca. ${sh} ${sh === 1 ? "Dusche" : "Duschen"}` : ""}.`;
    const bil = [
      { titel: "Oben im Speicher", wert: t.top != null ? num(t.top, 1) : "–", einheit: "°C", art, vergleich: `Soll ${num(want, 0)} °C · ${W.size} Liter` },
      { titel: "Duschen", wert: sh != null ? String(sh) : "–", einheit: "", art: "info", vergleich: sh != null ? "reicht für ca." : "kein Wert" },
      { titel: "Zirkulation", wert: hasPump ? (pumpOn ? "an" : "aus") : "–", einheit: "", art: pumpOn ? "gut" : "info", vergleich: rv != null ? `Rücklauf ${num(rv, 1)} °C` : hasPump ? "Pumpe" : "keine Pumpe" },
      { titel: "Legionellenschutz", wert: !hasGen || legD == null ? "–" : String(legD), einheit: legD == null ? "" : legD === 1 ? "Tag her" : "Tage her", art: legD != null && legD > 9 ? "warnung" : "info", vergleich: !hasGen ? "kein Erzeuger" : W.leg.on ? `Nächster Lauf ${DAYS[W.leg.day]} ${W.leg.time}` : "ausgeschaltet" },
    ];
    const lauf = [hasGen && srcMin != null ? `Erzeuger ${srcMin} Min. aktiv` : "", hasPump && pumpMin != null ? `Zirkulation ${pumpMin} Min.` : ""].filter(Boolean).join(" · ");
    const verb = this._n2Verbunden([["en", "energyMix", "liefert"], ["wp", "heatpump", "nutzt"], ["eb", "ebuch", "zählt die Kosten", "ww"]]);
    const tipp = W.pv.on && E.rod && pvNow != null && pvNow > 50 ? `Gerade ${wfmt(pvNow)} Überschuss – der Heizstab darf den Speicher bis ${W.pv.max} °C laden.` : "";
    return `<sw-modulseite class="n2ww" modul="ww" symbol="boiler" titel="Warmwasser &amp; Zirkulation" satz="${esc(satz)}" ${adm ? `einstellungen data-n2act="mdsetup"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${this._koPlan("ww", 'slot="bilanz"')}${chart}
      <div slot="details" class="n2wwk">${heatC}</div><div slot="details" class="n2wwk">${circC}</div>${this._koMuster(sh, hasGen)}<div slot="details" class="n2wwk">${legC}</div>${W.leg.on ? this._koLegSonne() : ""}<div slot="details" class="n2wwk">${pvC}</div>
      ${this._n2PeModul("ww")}
      <sw-karte slot="seite" titel="Speicher">${this._wwTank(t)}${lauf ? `<div class="mut sm" style="margin-top:8px">${esc(lauf)} · letzte 24 Std.</div>` : ""}${acts ? `<div class="n2wwa">${acts}</div>` : ""}</sw-karte>
      <div slot="seite" class="n2wwk">${dg}</div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
