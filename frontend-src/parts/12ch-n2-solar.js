  /* ================= next2 N4.9: Modul 16 Solar-Prognose in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Heute erwartet, Heute bisher, Morgen, Treffsicherheit), Hauptbild: Kurve Prognose und Ertrag
     (Heute/Morgen). Details: Anlagen einzeln, „Wie gut war die Prognose?“. Seitenspalte: Startempfehlungen für Geräte,
     „Verbunden mit“. Einstellungen öffnen im Blatt. Anpassen- und Tablet-Modus bleiben bisherig. */
  _n2SpAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2SpPage(o) {
    const { S, C, day, adm, leer } = o, J = (x) => esc(JSON.stringify(x)), set = adm ? `einstellungen data-n2act="spxopen"` : "", lt = this.style.colorScheme === "light" ? " lt" : "";
    if (leer != null) {
      const sz = !this._spD ? "Die Prognose wird geladen." : S.error ? "Die Prognose konnte nicht geladen werden." : "Noch keine Prognose.";
      return `<sw-modulseite class="n2sp" modul="sp" symbol="sun" titel="Solar-Prognose" satz="${esc(sz)}" ${set}><div class="spx n2spk${lt}">${leer}</div></sw-modulseite>`;
    }
    const sp = this._koSpanne(), f1 = (v) => this._spF(v), night = C.night, vor = C.vor, got = S.got;
    const vt = vor == null ? "" : Math.abs(vor) < .1 ? "genau im Plan" : vor > 0 ? `+${f1(vor)} kWh vor Plan` : `${f1(-vor)} kWh hinter Plan`;
    const dp = S.today > 0 ? Math.round((S.tomorrow - S.today) / S.today * 100) : null;
    const satz = night ? `Nach Sonnenuntergang – heute ${f1(got != null ? got : C.base)} kWh ${got != null ? "erzeugt" : "erwartet"}, morgen erwartet ${f1(C.tmr)} kWh.`
      : `Heute ${f1(C.base)} kWh erwartet${got != null ? `, bisher ${f1(got)} kWh${vt ? ` (${vt})` : ""}` : ""}. Morgen ${f1(C.tmr)} kWh.`;
    const bil = [
      { titel: "Heute erwartet", wert: f1(C.base), einheit: "kWh", art: "info", vergleich: sp ? `meist ${f1(S.today * sp.lo)} bis ${f1(S.today * sp.hi)} kWh` : C.cf !== 1 ? `korrigiert ×${num(C.cf, 2)}` : "Prognose von heute früh" },
      { titel: night && got != null ? "Heute erzeugt" : "Heute bisher", wert: got != null ? f1(got) : "–", einheit: got != null ? "kWh" : "", art: got == null ? "info" : vor >= -.1 ? "gut" : "warnung",
        vergleich: got == null ? (S.has_act ? "Sensor liefert keinen Wert" : "Kein Ertragssensor") : `${vt}${C.base > 0 ? ` · ${Math.round(got / C.base * 100)} % des Tages` : ""}` },
      { titel: "Morgen", wert: f1(C.tmr), einheit: "kWh", art: dp != null && dp >= 15 ? "gut" : "info", vergleich: dp == null ? "" : dp === 0 ? "wie heute" : dp < 0 ? `${-dp} % weniger als heute` : `${dp} % mehr als heute` },
      { titel: "Treffsicherheit", wert: C.acc != null ? String(C.acc) : "–", einheit: C.acc != null ? "%" : "", art: C.acc == null ? "info" : C.acc >= 85 ? "gut" : C.acc < 70 ? "warnung" : "info", vergleich: C.acc == null ? "braucht Ertragssensor und einige Tage" : `${C.nAcc} ${C.nAcc === 1 ? "Tag" : "Tage"} verglichen` },
    ];
    const seg = `<div class="spseg"><button class="${day === "today" ? "on" : ""}" data-act="spxday" data-k="today">Heute</button><button class="${day === "tomorrow" ? "on" : ""}" data-act="spxday" data-k="tomorrow">Morgen</button><span class="mut sm">kWh je Stunde</span></div>`;
    const low = this._spLow(C), dup = this._spDupBox(), sites = this._spSites(C);
    const hist = `<div class="card spcard"><h2>${ic("chart", 18)}Wie gut war die Prognose?</h2>${this._spHist(C)}<div class="mut sm" style="margin-top:6px">Quelle: ${esc(S.src || "–")}${(S.sites || []).length ? " · " + S.sites.map(esc).join(", ") : ""}</div></div>`;
    const bd = S.best, devs = bd ? this._spDevs(bd.kwh * C.cf) : [], inWin = bd && S.best_day === "today" && C.nh >= bd.from && C.nh < bd.to, over = bd && S.best_day === "today" && C.nh >= bd.to;
    const rec = bd && !over ? `<div class="card spcard"><h2>${ic("clock", 18)}Startempfehlungen</h2>
      <div style="margin:6px 0 10px"><b>${inWin ? "Jetzt bis " + bd.to + " Uhr" : `${S.best_day === "today" ? "Heute" : "Morgen"} ${bd.from}–${bd.to} Uhr`}</b><div class="mut sm">${f1(bd.kwh * C.cf)} kWh Sonne erwartet – die ergiebigste Zeit</div></div>
      ${devs.length ? `<div style="display:grid;gap:8px">${devs.map((d) => `<button class="sprb" data-act="mdgo" data-k="${d.m}" title="${esc(d.ml)} öffnen">${this._gx(d.g, 24, { on: true })}<span>${esc(d.n)}<small>${inWin ? "jetzt starten" : `Start ${bd.from}:00`}${d.need ? ` · ~${num(d.need, 1)} kWh` : ""} · ${esc(d.ml)}</small></span></button>`).join("")}</div>`
        : `<div class="mut sm">Für die Sonne in diesem Fenster passt gerade kein Gerät aus Modul 4, 8 oder 2.</div>`}</div>` : "";
    const verb = this._n2Verbunden([["en", "energyMix", "liefert den Ertragssensor"], ["gs", "plug", "startet Geräte mit Sonne"], ["ev", "car", "lädt mit dem Überschuss"], ["ww", "boiler", "heizt mit dem Überschuss"], ["dt", "price", "zeigt das Preisband in der Kurve"]]);
    const tipp = night && bd && S.best_day === "tomorrow" ? `Morgen ${bd.from}–${bd.to} Uhr ist die ergiebigste Zeit – große Verbraucher dafür vormerken.` : "";
    const W = (cls, h) => `<div ${cls} class="spx n2spk${lt}">${h}</div>`;
    return `<sw-modulseite class="n2sp" modul="sp" symbol="sun" titel="Solar-Prognose" satz="${esc(satz)}" ${set}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${dup || low ? `<div slot="bilanz" class="spx n2spk${lt}">${dup}${low}</div>` : ""}
      <div class="spx n2spk${lt}"><div class="card spcard"><h2>${ic("chart", 18)}Prognose und Ertrag über den Tag</h2>${seg}${this._spChart(C, day)}</div></div>
      ${sites ? W('slot="details"', sites) : ""}${W('slot="details"', hist)}${this._koErtrag()}
      ${rec ? W('slot="seite"', rec) : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
