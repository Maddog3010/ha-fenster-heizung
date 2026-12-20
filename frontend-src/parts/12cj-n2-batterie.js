  /* ================= next2 N4.11: Modul 13 Batteriespeicher-Planung in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Ladestand, PV-Überschuss, Untergrenze, Betriebsart), Hauptbild: Speicher jetzt und Betriebsarten.
     Details: die Entwürfe (Überblick, Zeitplan, Grenzen, Netzladen, Verlauf, Verknüpfung, Fahrplan) als Reiter – sie zeigen Beispielwerte
     und schalten nichts. Das Modul ist „In Entwicklung“, das steht im Hinweis. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
  _n2BtAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2BtPage() {
    const soc = this._soc(), p = this._pv(), pv = this._pvNow(), J = (x) => esc(JSON.stringify(x));
    const lim = p.soc_min != null && p.soc_sensor ? p.soc_min : null;
    const satz = soc != null ? `Der Speicher steht bei ${num(soc, 0)} %${pv != null && pv > 0 ? ` – ${wfmt(pv)} PV-Überschuss zum Laden` : ""}. Die Planung ist noch in Entwicklung, geschaltet wird nichts.` : "Noch kein Ladestand-Sensor gewählt – den Sensor wählst du in Modul 1. Die Planung ist noch in Entwicklung, geschaltet wird nichts.";
    const bil = [
      { titel: "Ladestand", wert: soc != null ? num(soc, 0) : "–", einheit: soc != null ? "%" : "", art: soc == null ? "info" : lim != null && soc < lim ? "warnung" : "gut", vergleich: soc != null ? "aus dem Sensor in Modul 1" : "Sensor fehlt" },
      { titel: "PV-Überschuss", wert: pv != null ? wfmt(pv) : "–", einheit: "", art: "info", vergleich: pv != null ? "verfügbar zum Laden" : "Sensor fehlt" },
      { titel: "Untergrenze", wert: lim != null ? num(lim, 0) : "–", einheit: lim != null ? "%" : "", art: "info", vergleich: "Heizer erst darüber (Modul 1)" },
      { titel: "Betriebsart", wert: "PV laden", einheit: "", art: "info", vergleich: "Beispiel, wird nicht geschaltet" },
    ];
    let t = this._btTab(); if (t === "j") t = "fp";
    const tabs = `<div class="sftabs gatabs" role="tablist">${BT_TABS.filter((x) => x[0] !== "j").map(([k, l]) => `<button class="${k === t ? "on" : ""}" role="tab" aria-selected="${k === t}" data-act="btxtab" data-k="${k}">${l}</button>`).join("")}</div>`;
    const ent = t !== "fp" ? this._btShot(t) : `<div class="gast">${BT_STEPS.map(([n, tt, d], i) => `<div class="s"><b><span class="gastg ${i === 0 ? "d" : "s"}">Stufe ${n}</span>${tt}</b><span class="d">${d}</span></div>`).join("")}</div>
      <div class="card"><h2>${ic("puzzle", 18)}Weitere Ideen</h2><div class="gschips">${BT_IDEAS.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div>
      <div class="card"><h2>${ic("info", 18)}Noch offen</h2><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">${BT_OPEN.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    const verb = this._n2Verbunden([["fh", "radiator", "nutzt den Ladestand"], ["en", "energyMix", "zeigt den Speicher"], ["sp", "sun", "liefert die Prognose"], ["dt", "price", "liefert günstige Stunden"]]);
    return `<sw-modulseite class="n2bt" modul="bt" symbol="battery" titel="Batteriespeicher" satz="${esc(satz)}">
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div class="n2btk">${this._btLive()}</div>
      <div slot="details" class="n2btk">${tabs}<div style="display:grid;gap:12px;margin-top:10px">${ent}</div></div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      <sw-tipp slot="seite">In Entwicklung: Der Reiter „Jetzt“ zeigt den echten Speicher, alle Entwürfe darunter nutzen Beispielwerte. An der Batterie wird nichts geschaltet.</sw-tipp>
    </sw-modulseite>`;
  }
