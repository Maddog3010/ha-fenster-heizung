  /* ================= next2 N4.14: Modul 18 Licht & Lampen in der Schablone =================
     Licht ist ein Addon: Es ruft von außen diese Hülle (siehe addons/licht), die Inhalte bleiben seine. Bilanz: Lampen an, Räume,
     Licht heute, Hinweise; Einstellungen im Blatt. Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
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
