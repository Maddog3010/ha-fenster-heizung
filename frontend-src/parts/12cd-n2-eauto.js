  /* ================= next2 N4.5a: Modul 8 Elektroauto & Wallbox (Register Laden) in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Ladestand, Ladeleistung, heute geladen, Reichweite), Hauptbild: Ladeband, Überschuss und
     „Wie soll geladen werden?“. Details: Heute (Zeitleiste) und das technische Wallbox-Protokoll. Seit N7 oben in der Seitenspalte: „Heute entschieden“. Seitenspalte: Fahrzeug, Hinweise,
     „Verbunden mit“. Die übrigen Register (Planung, Statistik, Fahrzeuge, Einstellungen) bleiben bis N4.5b wie bisher. */
  _n2EvAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2EvJa() { return this._n2EvAn() && this._wbOn() && true && !!this._evData().any; }
  _n2EvSatz(d) {
    const N = this._evNow(d), nm = d.veh ? d.veh.name : "Das Auto", hm = (t) => t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    if (!N.wbOn) return "Keine Wallbox verbunden – verbinde sie im Store.";
    if (!N.sn.ok) return "Wallbox nicht erreichbar – prüfe Strom und WLAN der Wallbox.";
    if (!N.c.enabled) return "Regelung aus – die Wallbox lädt nach ihren eigenen Einstellungen.";
    if (N.c.alarm) return "Laden gestoppt: Ein Rauchmelder hat ausgelöst.";
    if (d.charging) return `${nm} lädt ${N.sun != null && N.sun >= 50 ? "mit Sonne" : "mit Netzstrom"}${N.soc != null ? `, ${num(N.soc, 0)} % → Ziel ${N.goal} %` : ""}${N.done ? `, fertig ca. ${hm(N.done)} Uhr` : ""}.`;
    if (d.plugged) return N.soc != null && N.soc >= N.goal ? `${nm} ist angesteckt, Ziel ${N.goal} % erreicht.` : `${nm} ist angesteckt – ${String(N.w.reason || "wartet auf den nächsten Ladeplan").replace(/[.]$/, "")}.`;
    const aw = this._evAway(d.veh);
    return aw && !aw.home ? `${nm} ist unterwegs${aw.zone ? " (" + aw.zone + ")" : ""}.` : `${nm} ist nicht angesteckt.`;
  }
  /* N4.5b: Planung, Statistik, Fahrzeuge und Einstellungen – bisheriger Inhalt in der Schablone (ein Register = eine Spalte) */
  _n2EvReg(d, t) {
    const lock = t === "set" ? "" : this._wbLockBox();
    if (t === "plan") return `${lock}${this._evPlanNew(d)}`;
    if (t === "stat") return `${lock}${this._evStatNew()}${this._evAwIn ? "" : this._wbAwaySec()}`;
    if (t === "veh") return `${lock}${this._rfCard(false)}`;
    if (t === "set") return this._wbCard(d, "set");
    return "";
  }
  _n2EvPage(d) {
    const t = this._wbStT(), ST = t === "laden" ? "" : this._n2EvReg(d, t);
    if (ST) return `<sw-modulseite class="n2ev" breitbild modul="ev" symbol="car" titel="Elektroauto &amp; Wallbox" ${this._admin() ? `einstellungen data-n2act="wbblatt"` : ""} satz="${esc(this._n2EvSatz(d))}">
      <div slot="steuerung">${this._evTabsNew(true)}</div>${ST}</sw-modulseite>`;
    const N = this._evNow(d), J = (x) => esc(JSON.stringify(x));
    this._wbStatLoad();
    const T = (this._wbStD && this._wbStD.data) || null, n = new Date(), td = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`, r = T && (T.days || []).find((x) => x.d === td);
    const kwh = r ? r.pv + r.grid : 0, sh = kwh > 0 ? r.pv / kwh * 100 : 0, ph = N.i.phases ? `${N.i.phases} ${N.i.phases === 1 ? "Phase" : "Phasen"}` : "";
    const bil = [
      { titel: "Ladestand", wert: N.soc != null ? num(N.soc, 0) : "–", einheit: N.soc != null ? "%" : "", art: "info", vergleich: N.soc != null ? `Ziel ${N.goal} %${N.dep ? " bis " + N.dep.time : ""}` : "kein Sensor" },
      { titel: "Ladeleistung", wert: d.charging && d.power != null ? num(d.power / 1000, 1) : "0", einheit: "kW", art: d.charging ? "gut" : "info", vergleich: d.charging ? [ph, N.sun != null ? `${num(N.sun, 0)} % Sonne` : ""].filter(Boolean).join(" · ") : "lädt gerade nicht" },
      { titel: "Heute geladen", wert: num(kwh, 1), einheit: "kWh", art: sh >= 50 ? "gut" : "info", vergleich: kwh > 0 ? `${num(sh, 0)} % Sonne · ${num(r.cost, 2)} €` : "noch nicht geladen" },
      { titel: "Reichweite", wert: d.range != null ? num(d.range, 0) : "–", einheit: d.range != null ? "km" : "", art: "info", vergleich: d.odo != null ? `${num(d.odo, 0)} km gesamt` : "kein Sensor" },
    ];
    const verb = this._n2Verbunden([["en", "energyMix", "liefert"], ["ef", "flow", ""], ["wx", "weather", ""], ["eb", "ebuch", "zählt die Kosten", "ev"]]);
    const H = (this._wbHints ? this._wbHints() : []).filter((x) => x[1] !== "wb").map((x) => String(x[0]).replace(/<[^>]*>/g, "")), tipp = (N.sn.dimmed ? [`§ 14a: Der Netzbetreiber dimmt gerade – die Wallbox lädt höchstens mit ${num((N.c.dim || {}).kw || 4.2, 1)} kW.`] : []).concat(H)[0] || "";
    const auto = d.veh ? `<sw-karte slot="seite" titel="${esc(d.veh.name)}"><div class="n2evc">${this._evScene(d)}<span class="gsst ${d.charging ? "on" : ""}">${d.charging ? "Lädt" + (d.power != null ? " mit " + num(d.power / 1000, 1) + " kW" : "") : d.plugged ? "Angesteckt, lädt nicht" : "Nicht angesteckt"}</span></div></sw-karte>` : "";
    return `<sw-modulseite class="n2ev" modul="ev" symbol="car" titel="Elektroauto &amp; Wallbox" satz="${esc(this._n2EvSatz(d))}" ${this._admin() ? `einstellungen data-n2act="wbblatt"` : ""}>
      <div slot="steuerung">${this._evTabsNew(true)}</div>
      ${N.c.alarm ? `<div slot="bilanz">${this._wbLockBox()}</div>` : ""}<sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${this._koPlan("ev", 'slot="bilanz"')}${N.c.alarm ? "" : this._wbLockBox()}${this._evBand(d)}${this._evSurplus(d)}${this._evModes(d)}
      <div slot="details" class="n2evk">${this._evToday()}</div><div slot="details" class="n2evk"><details class="n2pet"${this._n2PeT ? " open" : ""}><summary data-act="n2pet">Wallbox-Protokoll<small>Befehle, Fehler und Karten im Einzelnen</small></summary>${this._n2PeT ? this._evWhy() : ""}</details></div>
      ${this._n2PeModul("ev")}${auto}${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
