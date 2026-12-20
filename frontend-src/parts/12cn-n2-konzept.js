  /* ================= next2 N4.13: Lüftung (5), Rollläden (6), Wärmepumpe (7), Pool & Sauna (12) in der Schablone =================
     Diese vier Module sind noch „In Entwicklung“: Der Reiter „Jetzt“ zeigt echte Werte, die übrigen Reiter sind Entwürfe mit Beispielwerten.
     In der Schablone: Kopf mit Lage-Satz, Bilanz aus den echten Werten, „Jetzt“ als Hauptbild, die Entwürfe als Reiter in den Details,
     „Verbunden mit“ und ein Hinweis in der Seitenspalte. Es wird nichts geschaltet. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
  _n2KzAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2KzCfg(id) {
    const T = (t, v, sub, art) => ({ titel: t, wert: v, einheit: "", art: art || "info", vergleich: sub });
    if (id === "lu") {
      const rooms = this._collect(), L = rooms.map((r) => ({ r, a: this._airData(r) })).filter((x) => x.a), feucht = L.filter((x) => x.a.rh >= 60), schimmel = L.filter((x) => x.a.lvl >= 2);
      const mx = L.length ? L.reduce((m, x) => (x.a.rh > m.a.rh ? x : m)) : null;
      return { titel: "Lüftung & Raumluft", symbol: "fan", tabs: LU_TABS, steps: LU_STEPS, ideas: LU_IDEAS, open: LU_OPEN, tab: this._luTab(), shot: (k) => this._luShot(k), act: "luxtab", live: this._luLive(), cls: "n2lu",
        satz: !rooms.length ? "Noch keine Räume eingerichtet – die Luftfeuchte kommt aus den Raum-Sensoren in Modul 1." : !L.length ? "Noch kein Raum hat einen Luftfeuchte-Sensor." : feucht.length ? `${feucht.length} ${feucht.length === 1 ? "Raum ist" : "Räume sind"} eher feucht – am feuchtesten: ${mx.r.name} mit ${num(mx.a.rh)} %.` : `Raumluft in Ordnung – am feuchtesten ist ${mx.r.name} mit ${num(mx.a.rh)} %.`,
        bil: [T("Räume", String(rooms.length), "in Modul 1"), T("Mit Sensor", String(L.length), L.length ? "Luftfeuchte bekannt" : "Sensor fehlt"), T("Feuchteste", mx ? num(mx.a.rh) + " %" : "–", mx ? mx.r.name : "kein Wert", mx && mx.a.rh >= 70 ? "warnung" : mx ? "gut" : "info"), T("Schimmelrisiko", schimmel.length ? String(schimmel.length) : "keins", schimmel.length ? "Räume erhöht" : "in allen Räumen niedrig", schimmel.length ? "warnung" : "gut")],
        verb: [["fh", "radiator", "kennt Raum und Sensoren"], ["wx", "weather", "liefert Außenluft"], ["en", "energyMix", "zeigt den Stromverbrauch"]], hinweis: "Der Reiter „Jetzt“ zeigt deine echten Räume. Die Entwürfe nutzen Beispielwerte, es wird nichts geschaltet." };
    }
    if (id === "rb") {
      const h = this._hass, sun = h.states["sun.sun"], o = this._out(), el = sun ? Number(sun.attributes.elevation) : NaN, az = sun ? Number(sun.attributes.azimuth) : NaN;
      const dir = isFinite(az) ? ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"][Math.round(az / 45) % 8] : "";
      return { titel: "Rollläden & Beschattung", symbol: "shutter", tabs: RB_TABS, steps: RB_STEPS, ideas: RB_IDEAS, open: RB_OPEN, tab: this._rbTab(), shot: (k) => this._rbShot(k), act: "rbxtab", live: this._rbLive(), cls: "n2rb",
        satz: !isFinite(el) ? "Keine Sonnen-Entität gefunden – ohne sie kann die Beschattung nicht planen." : el > 0 ? `Die Sonne steht ${num(el, 0)} ° hoch im ${dir}${o.t != null ? `, draußen sind es ${num(o.t, 1)} °C` : ""}. Geschaltet wird noch nichts.` : "Die Sonne ist unter dem Horizont – die Rollläden brauchen keine Beschattung. Geschaltet wird noch nichts.",
        bil: [T("Sonnenhöhe", isFinite(el) ? num(el, 0) + " °" : "–", isFinite(el) ? (el > 0 ? "über dem Horizont" : "unter dem Horizont") : "keine Sonnen-Entität"), T("Richtung", dir || "–", isFinite(az) ? num(az, 0) + " °" : ""), T("Draußen", o.t != null ? num(o.t, 1) + " °C" : "–", "Außentemperatur"), T("Luftfeuchte", o.rh != null ? num(o.rh) + " %" : "–", "draußen")],
        verb: [["fh", "radiator", "meldet Heizbedarf"], ["wx", "weather", "liefert Sonne und Wind"], ["sp", "sun", "liefert die Prognose"]], hinweis: "Der Reiter „Jetzt“ zeigt den echten Sonnenstand. Die Entwürfe nutzen Beispielwerte, es wird nichts gefahren." };
    }
    if (id === "wp") {
      const o = this._out();
      return { titel: "Wärmepumpe", symbol: "heatpump", tabs: WP_TABS, steps: WP_STEPS, ideas: WP_IDEAS, open: WP_OPEN, tab: this._wpTab(), shot: (k) => this._wpShot(k), act: "wpxtab", live: this._wpLive(), cls: "n2wp",
        satz: o.t == null ? "Noch kein Außentemperatur-Sensor – die Abtau-Einschätzung braucht ihn." : o.t < 7 ? `Draußen sind es ${num(o.t, 1)} °C – Abtauen wird wahrscheinlicher. Die Planung ist noch in Entwicklung.` : `Draußen sind es ${num(o.t, 1)} °C – kaum Abtau-Bedarf. Die Planung ist noch in Entwicklung.`,
        bil: [T("Außentemperatur", o.t != null ? num(o.t, 1) + " °C" : "–", o.t != null ? "draußen" : "Sensor fehlt"), T("Luftfeuchte", o.rh != null ? num(o.rh) + " %" : "–", "draußen"), T("Abtauen", o.t == null ? "–" : o.t < 7 ? "wahrscheinlich" : "selten", o.t == null ? "kein Wert" : "nach der Außentemperatur", o.t != null && o.t < 7 ? "warnung" : "info"), T("Laufzeit", "–", "kommt mit der Planung")],
        verb: [["fh", "radiator", "gibt Heizbedarf vor"], ["dt", "price", "liefert günstige Stunden"], ["sp", "sun", "liefert Solarstrom"], ["en", "energyMix", "zeigt den Verbrauch"]], hinweis: "Der Reiter „Jetzt“ zeigt die echten Außenbedingungen. Die Entwürfe nutzen Beispielwerte, es wird nichts geschaltet." };
    }
    const pv = this._pvNow(), pr = this._price(), o = this._out();
    return { titel: "Pool & Sauna", symbol: "pool", tabs: PL_TABS, steps: PL_STEPS, ideas: PL_IDEAS, open: PL_OPEN, tab: this._plTab(), shot: (k) => this._plShot(k), act: "plxtab", live: this._plLive(), cls: "n2pl",
      satz: pv == null && !pr ? "Noch kein PV-Sensor und kein Preis gewählt – beides braucht die Planung für Pumpe und Heizung." : `${pv != null ? (pv >= 1000 ? `${wfmt(pv)} PV-Überschuss – gut für Pumpe und Heizung` : `${wfmt(pv)} PV-Überschuss – eher wenig`) : "Kein PV-Sensor gewählt"}${pr ? `, Strom kostet ${num(pr, 1)} ct/kWh` : ""}. Geschaltet wird noch nichts.`,
      bil: [T("PV-Überschuss", pv != null ? wfmt(pv) : "–", pv != null ? (pv >= 1000 ? "gut für Pumpe und Heizung" : "eher wenig") : "Sensor fehlt", pv != null && pv >= 1000 ? "gut" : "info"), T("Strompreis", pr ? num(pr, 1) + " ct" : "–", pr ? "je kWh, aus Modul 1" : "Preis fehlt"), T("Außentemperatur", o.t != null ? num(o.t, 1) + " °C" : "–", o.t != null && o.t < 10 ? "Pool-Heizung lohnt kaum" : "draußen"), T("Pumpe", "–", "kommt mit der Planung")],
      verb: [["sp", "sun", "liefert Solarstrom"], ["dt", "price", "liefert günstige Stunden"], ["wx", "weather", "liefert Außenluft"], ["en", "energyMix", "zeigt den Verbrauch"]], hinweis: "Der Reiter „Jetzt“ zeigt die echten Bedingungen. Die Entwürfe nutzen Beispielwerte, es wird nichts geschaltet." };
  }
  _n2KzPage(id) {
    const c = this._n2KzCfg(id), J = (x) => esc(JSON.stringify(x));
    const t = c.tab === "j" ? "fp" : c.tab;
    const tabs = `<div class="sftabs gatabs" role="tablist">${c.tabs.filter((x) => x[0] !== "j").map(([k, l]) => `<button class="${k === t ? "on" : ""}" role="tab" aria-selected="${k === t}" data-act="${c.act}" data-k="${k}">${l}</button>`).join("")}</div>`;
    const ent = t !== "fp" ? c.shot(t) : `<div class="gast">${c.steps.map(([n, tt, d], i) => `<div class="s"><b><span class="gastg ${i === 0 ? "d" : "s"}">Stufe ${n}</span>${tt}</b><span class="d">${d}</span></div>`).join("")}</div>
      <div class="card"><h2>${ic("puzzle", 18)}Weitere Ideen</h2><div class="gschips">${c.ideas.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div>
      <div class="card"><h2>${ic("info", 18)}Noch offen</h2><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">${c.open.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    const verb = this._n2Verbunden(c.verb);
    return `<sw-modulseite class="n2kp ${c.cls}" modul="${id}" symbol="${c.symbol}" titel="${esc(c.titel)}" satz="${esc(c.satz)}">
      <sw-bilanz slot="bilanz" werte="${J(c.bil)}"></sw-bilanz>
      <div class="n2kpk">${c.live}</div>
      <div slot="details" class="n2kpk">${tabs}<div style="display:grid;gap:12px;margin-top:10px">${ent}</div></div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      <sw-tipp slot="seite">${esc("In Entwicklung: " + c.hinweis)}</sw-tipp>
    </sw-modulseite>`;
  }
