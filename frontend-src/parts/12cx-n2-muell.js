  /* ================= next2 N4.14: Modul 17 Müllabfuhr in der Schablone =================
     Müll ist ein Addon: Es ruft von außen diese Hülle (siehe addons/muell), die Inhalte bleiben seine. Bilanz aus nächster Abholung,
     Tonnen, draußen, Erinnerung; Einstellungen im Blatt. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
  _n2MuAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2MuPage() {
    this._muLoad(); const S = this._mu(), J = (x) => esc(JSON.stringify(x)), adm = this._admin(), body = this._muPage(), set = adm ? `einstellungen data-n2act="muxopen"` : "";
    if (!S.on) return `<sw-modulseite class="n2mu" modul="mu" symbol="bin" titel="Müllabfuhr" satz="${esc(S.error ? "Die Müllabfuhr ist gerade nicht erreichbar." : "Die Abholtermine werden geladen.")}" ${set}><div class="n2muk">${body}</div></sw-modulseite>`;
    const rows = S.bins || [], up = rows.filter((x) => x.next).sort((a, b) => a.days - b.days), nx = up[0], C = S.cfg || {}, due = rows.filter((x) => ["out", "today"].includes(x.state)), done = rows.filter((x) => x.state === "done");
    const wann = (d) => (d === 0 ? "heute" : d === 1 ? "morgen" : `in ${d} Tagen`);
    const satz = !S.cal ? "Noch kein Abfallkalender gewählt – dann siehst du hier die nächsten Abholungen." : !nx ? "Keine Abholung in nächster Zeit." : due.length ? `${due.some((x) => x.state === "today") ? "Heute" : "Morgen"} wird abgeholt: ${due.map((x) => x.name).join(", ")}. Tippe auf die Tonne, wenn sie draußen steht.` : `Nichts zu tun – als Nächstes ${nx.name} ${wann(nx.days)}.`;
    const bil = [
      { titel: "Nächste Abholung", wert: nx ? wann(nx.days) : "–", einheit: "", art: nx && nx.days <= 1 ? "warnung" : "info", vergleich: nx ? nx.name : "kein Termin" },
      { titel: "Tonnen", wert: String(rows.length), einheit: "", art: "info", vergleich: "Abfallarten" },
      { titel: "Draußen", wert: String(done.length), einheit: "", art: due.length ? "warnung" : "gut", vergleich: due.length ? `${due.length} noch rausstellen` : "nichts offen" },
      { titel: "Erinnerung", wert: C.push && C.push.on ? "an" : "aus", einheit: "", art: "info", vergleich: C.time ? `am Vorabend um ${C.time} Uhr` : "keine Zeit gewählt" },
    ];
    const verb = this._n2Verbunden([["li", "lamp", "leuchtet in der Tonnenfarbe"], ["wx", "weather", "warnt vor Sturm und Frost"]]);
    return `<sw-modulseite class="n2mu" modul="mu" symbol="bin" titel="Müllabfuhr" satz="${esc(satz)}" ${set}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div class="n2muk">${body}</div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }
