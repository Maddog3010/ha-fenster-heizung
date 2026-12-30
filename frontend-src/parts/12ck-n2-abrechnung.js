  /* ================= next2 N4.11: Modul 20 Abrechnungen in der Schablone =================
     Das Modul liefert die Inhalte (Satz, Bilanz, Reiter, Seite, Aktionen); die Hülle kommt von hier. Bilanz: Ergebnis des Abrechnungsjahrs,
     Verträge, Zähler, nächster Termin. Hauptbild: die Reiter Übersicht, Verträge, Zähler, Abschläge, Rechnungen, Fahrtkosten, Vorräte.
     Einstellungen öffnen im Blatt. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. Ohne diese Hülle zeichnet das Modul wie bisher. */
  _n2AbrechnungAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()) && !this._tm2AbFull; }
  _n2AbrechnungPage(o) {
    const { satz, bil, tabs, body, aktionen, foot, leer, adm } = o, J = (x) => esc(JSON.stringify(x)), set = adm ? `einstellungen data-n2act="fmxa" data-fm="abrechnung" data-a="settings"` : "";
    if (leer != null) return `<sw-modulseite class="n2ab" modul="abrechnung" symbol="price" titel="Abrechnungen" satz="${esc(satz)}" ${set}><div class="n2abk">${leer}</div></sw-modulseite>`;
    const verb = this._n2Verbunden([["dt", "price", "nimmt den Vertragspreis"], ["gs", "plug", "rechnet mit dem Preis"], ["ev", "car", "liefert Fahrtkosten"], ["sp", "sun", "liefert die Einspeisung"], ["eb", "ebuch", "zählt die Kosten", "wk"]]);
    return `<sw-modulseite class="n2ab" breitbild modul="abrechnung" symbol="price" titel="Abrechnungen" satz="${esc(satz)}" ${set}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${aktionen ? `<div slot="steuerung" class="n2abk n2abst">${aktionen}</div>` : ""}
      <div class="n2abk">${tabs}<div class="abpg">${body}</div></div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      <div slot="seite" class="n2abk">${foot}</div>
    </sw-modulseite>`;
  }
