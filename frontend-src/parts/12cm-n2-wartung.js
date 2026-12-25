  /* ================= next2 N4.12: Modul 15 Wartung in der Schablone =================
     Kopf mit Lage-Satz, Bilanz: Fällig, Bald, Im Plan, Kosten des Jahres. Hauptbild: die Terminliste mit Erledigt-Knöpfen und Editor.
     Details: die Entwürfe (weitere Reiter) mit Beispielwerten. Bleibt „In Entwicklung“. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
  _n2WaAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2WaPage() {
    this._wtLoad();
    const D = this._wt(), S = D.sum || {}, T = D.tasks || [], J = (x) => esc(JSON.stringify(x)), yr = (D.today || "").slice(0, 4) || String(new Date().getFullYear());
    const fael = (S.over || 0) + (S.due || 0);
    const satz = !this._wtD ? "Die Termine werden geladen." : D.error && !D.tasks ? "Die Wartung ist gerade nicht erreichbar." : !T.length ? "Noch keine Termine – lege Wartungen mit einem Abstand an, zum Beispiel die Heizungswartung." : fael ? `${fael} ${fael === 1 ? "Termin ist" : "Termine sind"} fällig${S.next ? " – als Nächstes: " + S.next.name + " " + this._wtWhen(S.next) : ""}.` : S.next ? `Nichts fällig – als Nächstes: ${S.next.name} ${this._wtWhen(S.next)}.` : "Alles im Plan.";
    const bil = [
      { titel: "Fällig", wert: String(fael), einheit: "", art: fael ? "warnung" : "gut", vergleich: fael ? "jetzt erledigen" : "nichts überfällig" },
      { titel: "Bald", wert: String(S.soon || 0), einheit: "", art: "info", vergleich: "in den nächsten Wochen" },
      { titel: "Im Plan", wert: String(S.ok || 0), einheit: "", art: "gut", vergleich: "Termine ohne Handlungsbedarf" },
      { titel: "Kosten " + yr, wert: S.cost_year ? num(S.cost_year, 0) : "–", einheit: S.cost_year ? "€" : "", art: "info", vergleich: "aus den Erledigt-Einträgen" },
    ];
    const tabs = `<div class="sftabs gatabs" role="tablist">${WA_TABS.filter((x) => x[0] !== "t").map(([k, l]) => `<button class="${k === this._waTab() ? "on" : ""}" role="tab" aria-selected="${k === this._waTab()}" data-act="waxtab" data-k="${k}">${l}</button>`).join("")}</div>`;
    let t = this._waTab(); if (t === "t") t = "fp";
    const ent = t !== "fp" ? this._waShot(t) : `<div class="gast">${WA_STEPS.map(([n, tt, d], i) => `<div class="s"><b><span class="gastg ${i < WA_DONE ? "d" : "s"}">${/^\d+$/.test(n) ? "Build " + n : n}</span>${tt}</b><span class="d">${d}</span></div>`).join("")}</div>
      <div class="card"><h2>${ic("puzzle", 18)}Weitere Ideen</h2><div class="gschips">${WA_IDEAS.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div>
      <div class="card"><h2>${ic("info", 18)}Noch offen</h2><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">${WA_OPEN.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    const verb = this._n2Verbunden([["sf", "shield", "meldet Melder-Tausch"], ["fh", "radiator", "meldet Heizungs-Termine"], ["ww", "boiler", "meldet Kalk und Speicher"], ["rb", "shutter", "zählt die Fahrten"]]);
    return `<sw-modulseite class="n2wa" modul="wa" symbol="wrench" titel="Wartung" satz="${esc(satz)}">
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div class="n2wak">${this._wtPage()}</div>
      <div slot="details" class="n2wak">${tabs}<div style="display:grid;gap:12px;margin-top:10px">${ent}</div></div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      <sw-tipp slot="seite">In Entwicklung: Die Termine sind echt, die Entwürfe darunter zeigen Beispielwerte.</sw-tipp>
    </sw-modulseite>`;
  }
