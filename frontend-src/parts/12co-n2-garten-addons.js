  /* ================= next2 N4.14: Garten (10), Müll (17) und Licht (18) in der Schablone =================
     Garten: Kopf mit Lage-Satz, Bilanz (Bausteine, Fläche, Zonen, Leitungen), Hauptbild die 3D-Ansicht. „Bearbeiten“ bleibt eine Werkzeugseite.
     Müll und Licht sind Addons: Sie rufen von außen diese Hüllen (siehe addons/muell und addons/licht), die Inhalte bleiben ihre.
     Müll: Bilanz aus nächster Abholung, Tonnen, draußen, Erinnerung; Einstellungen im Blatt. Licht: Lampen an, Räume, Licht heute, Hinweise.
     Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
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
  /* ---- Modul 17 Müllabfuhr (Addon) */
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
  /* ---- Modul 18 Licht & Lampen (Addon) */
  _n2LiAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()) && !!(this._liNew && this._liNew()); }
  _n2LiPage() {
    const rooms = this._liRooms(), shown = rooms.filter((r) => !r.hid), lamps = shown.flatMap((r) => r.lamps).filter((x) => !x.un), on = lamps.filter((x) => x.on), D = this._liD(), P = this._liPrefs(), long = this._liLong();
    const roomsOn = shown.filter((r) => r.on.length).length, todayS = Object.values(D.today || {}).reduce((a, v) => a + v, 0), h = todayS / 3600, hT = h < 0.1 ? "0" : num(h, h < 10 ? 1 : 0), J = (x) => esc(JSON.stringify(x)), adm = this._admin();
    const s = this._hass.states["sun.sun"], night = this._liNight && this._liNight(), sun = s && s.attributes && (night ? s.attributes.next_rising : s.attributes.next_setting);
    const sunTxt = sun ? `${night ? "Sonnenaufgang" : "Sonnenuntergang"} ${new Date(sun).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}` : "";
    const satz = !lamps.length ? "Noch keine Lampen – sie erscheinen hier, sobald Home Assistant Lampen kennt oder du welche hinzufügst." : `${on.length ? `${on.length} ${on.length === 1 ? "Lampe" : "Lampen"} an in ${roomsOn} ${roomsOn === 1 ? "Raum" : "Räumen"}` : "Alles aus"}${sunTxt ? " · " + sunTxt : ""}${long.length ? ` · ${long.length} ${long.length === 1 ? "Hinweis" : "Hinweise"}` : ""}.`;
    const bil = [
      { titel: "Lampen an", wert: String(on.length), einheit: "", art: "info", vergleich: `von ${lamps.length}` },
      { titel: "Räume", wert: String(roomsOn), einheit: "", art: "info", vergleich: `von ${shown.length} mit Licht` },
      { titel: "Heute", wert: hT, einheit: "Std.", art: "info", vergleich: "Licht gelaufen" },
      { titel: "Hinweise", wert: long.length ? String(long.length) : "keine", einheit: "", art: long.length ? "warnung" : "gut", vergleich: long.length ? "Licht läuft lange" : "alles normal" },
    ];
    const verb = this._n2Verbunden([["mu", "bin", "leuchtet in der Tonnenfarbe"], ["gr", "houseGarage", "zeigt Lampen im Plan"], ["sf", "shield", "schaltet bei Alarm"]]);
    return `<sw-modulseite class="n2li" breitbild modul="li" symbol="lamp" titel="Licht &amp; Lampen" satz="${esc(satz)}" ${adm ? `einstellungen data-n2act="lixopen"` : ""}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div slot="steuerung" class="n2lis">${[["rooms", "Räume", "grid"], ["list", "Liste", "list"], ["plan", "Grundriss", "home"]].map(([k, t, i]) => `<button class="l3pill ${P.view === k ? "sel" : ""}" data-act="lixview" data-k="${k}" aria-pressed="${P.view === k}">${ic(i, 14)}${t}</button>`).join("")}</div>
      <div class="n2lik">${this._liPage()}</div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }
