  /* ================= next2: Modul 18 Licht & Lampen in der Schablone =================
     Hülle mit Satz, Umschalter, Bilanz und Verbindungen. Der Inhalt steht in frontend-src/module/licht.js. */
  _n2LiAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()) && typeof this._liInhalt === "function"; }
  _n2LiSatz(shown, on, long) {
    const D = this._liD(), RI = D.rinfo || {}, R = (D.rules || []).filter((r) => r.on), n = shown.filter((r) => r.on.length).length, warn = R.filter((r) => (RI[r.id] || {}).warn).length;
    if (this._liTabJetzt() === "auto") return D.rpause ? "Die Automatik ist pausiert." : !R.length ? "Noch keine Regel. Das Licht schaltest du selbst." : `${R.length} ${R.length === 1 ? "Regel passt" : "Regeln passen"} auf${warn ? `, bei ${warn} fehlt noch etwas` : ""}.`;
    if (this._liTabJetzt() === "szenen") { const Z = this._liSz(), l = Z.filter((z) => this._liSzAn(z)).map((z) => z.n); return l.length ? `Gerade läuft ${l.slice(0, 2).join(" und ")}.` : Z.length ? `${Z.length} ${Z.length === 1 ? "Szene" : "Szenen"}, gerade läuft keine.` : "Licht festhalten und mit einem Tipp wiederholen."; }
    if (!shown.length) return "Noch keine Lampen.";
    const l = long[0];
    return on.length ? `Licht an in ${n === 1 ? `einem Raum: ${shown.find((r) => r.on.length).name}` : `${n} Räumen`}.${l ? ` Vielleicht vergessen: ${l.r.k === "_" ? l.l[0].name : l.r.name}.` : ""}` : "Alles ist aus.";
  }
  _n2LiPage() {
    const rooms = this._liRooms(), shown = rooms.filter((r) => !r.hid), lamps = shown.flatMap((r) => r.lamps).filter((x) => !x.un), on = lamps.filter((x) => x.on), D = this._liD(), long = this._liLong(), t = this._liTabJetzt(), J = (x) => esc(JSON.stringify(x));
    const h = Object.values(D.today || {}).reduce((a, v) => a + v, 0) / 3600, lg = on.length ? on.reduce((a, x) => (x.since > a.since ? x : a)) : null;
    const s = this._hass.states["sun.sun"], nacht = this._liNight(), sun = s && s.attributes && (nacht ? s.attributes.next_rising : s.attributes.next_setting), hm = (x) => new Date(x).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const bil = [
      { titel: "Lampen an", wert: String(on.length), einheit: "", art: on.length ? "sonne" : "info", vergleich: `von ${lamps.length}` },
      { titel: "Licht heute", wert: h < 0.1 ? "0" : num(h, h < 10 ? 1 : 0), einheit: "Std.", art: "info", vergleich: "alle Lampen zusammen" },
      { titel: "Am längsten an", wert: lg ? this._liDur(lg.since) : "–", einheit: "", art: long.length ? "warnung" : "info", vergleich: lg ? lg.name : "nichts an" },
      ...(sun ? [{ titel: nacht ? "Sonnenaufgang" : "Sonnenuntergang", wert: hm(sun), einheit: "", art: "info", vergleich: nacht ? "dann wird es hell" : "dann gilt es als dunkel" }] : []),
    ];
    const verb = this._n2Verbunden([["ra", "flat", "ordnet Lampen zu"], ["sf", "shield", "schaltet bei Alarm"], ["mu", "bin", "leuchtet in der Tonnenfarbe"]]);
    this._liBlattNach();
    return `<sw-modulseite class="n2li" breitbild modul="li" symbol="lamp" titel="Licht &amp; Lampen" satz="${esc(this._n2LiSatz(shown, on, long))}" ${this._admin() ? `einstellungen data-n2act="lixopen"` : ""}>
      <sw-umschalter slot="steuerung" beschriftung="Ansicht" data-n2act="lixtab" wert="${t}" optionen="${J([{ wert: "raeume", text: "Räume" }, { wert: "szenen", text: "Szenen" }, { wert: "auto", text: "Automatik" }])}"></sw-umschalter>
      ${t === "raeume" && lamps.length ? `<sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>` : ""}
      ${this._liInhalt()}
      ${t === "raeume" && verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }
