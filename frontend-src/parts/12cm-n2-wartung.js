  /* ================= next2: Modul 15 Wartung in der Schablone (Inhalt: 12p4-wartung-seite.js) ================= */
  _n2WaAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  /* Nur was wirklich verbunden ist: Module mit einem Zähler an einem Termin, das Energiebuch mit Kosten und die Haus-Akte */
  _n2WaVerbunden(D) {
    const T = D.tasks || [], n = (...typ) => T.filter((t) => t.zae && typ.includes(t.zae.typ) && !t.zae.id.startsWith("sensor.")).length, tx = (x) => `${x} ${x === 1 ? "Termin" : "Termine"}`, V = [], G = D.gar || {};
    const dazu = (modul, symbol, titel, text, wert, richtung = "liefert") => V.push({ modul, symbol, titel, text, wert, richtung }), gs = n("laeufe", "stunden"), km = n("km"), rb = n("fahrten"), eur = (D.sum || {}).cost_year;
    if (gs) dazu("gs", "plug", "Gerätestrom", "zählt Läufe und Stunden", tx(gs)); if (km) dazu("ev", "car", "Elektroauto", "zählt Kilometer", tx(km)); if (rb) dazu("rb", "shutter", "Rollläden", "zählt Fahrten", tx(rb));
    (D.quellen || []).filter((q) => q.an && q.zahl).forEach((q) => dazu(q.m, { sf: "smoke", saugroboter: "robot", abrechnung: "tariff" }[q.m], { sf: "Melder", saugroboter: "Saugroboter", abrechnung: "Abrechnungen" }[q.m], { sf: "Prüfung, Batterie, Austausch", saugroboter: "Bürsten und Filter", abrechnung: "Ablesen und Eichfrist" }[q.m], tx(q.zahl)));
    if (G.on) dazu("hausakte", "shield", "Haus-Akte", "meldet Garantien", String((G.sum || {}).total || 0)); if (eur) dazu("eb", "ebuch", "Energiebuch", "bekommt die Kosten", `${num(eur, 0)} €`, "nutzt");
    return V;
  }
  _n2WaPage() {
    this._wtLoad();
    const D = this._wt(), S = D.sum || {}, T = D.tasks || [], J = (x) => esc(JSON.stringify(x)), yr = (D.today || "").slice(0, 4) || String(new Date().getFullYear()), P = this._wtTeilen(T), k = this._wtAns(), n = P.dran.length, ue = T.filter((t) => t.st === "over").length, fb = P.nah.filter((t) => t.pro).length;
    const erst = P.dran[0] || P.nah[0] || P.rest.find((t) => t.days != null), H = k === "h" && this._wtD ? this._wtHeftDaten(this._wtJ || +yr) : null;
    const satz = !this._wtD ? "Die Termine werden geladen." : D.error && !D.tasks ? "Die Wartung ist gerade nicht erreichbar." : !T.length ? "Hier behältst du alles im Blick, was regelmäßig gemacht werden muss." : H ? (H.n ? `${this._wtJ || yr} ${H.n === 1 ? "war es eine Wartung" : `waren es ${H.n} Wartungen`}${H.eur ? ` für ${num(H.eur, 0)} €` : ""}.` : "Was erledigt ist, steht hier mit Datum und Kosten.")
      : n === 1 ? `${erst.name}: ${this._wtWhen(erst)}.` : n ? `${n} Wartungen sind dran, am dringendsten ${erst.name}.` : erst ? `Nichts fällig. Als Nächstes: ${erst.name}, ${this._wtWhen(erst)}.` : "Nichts fällig.";
    const bil = [{ titel: "Jetzt dran", wert: String(n), einheit: "", art: n ? "warnung" : "gut", vergleich: ue ? `${ue} überfällig` : n ? "heute erledigen" : "alles erledigt" }, { titel: "In 30 Tagen", wert: String(P.nah.length), einheit: "", art: "info", vergleich: fb ? `${fb} mit Fachbetrieb` : P.nah.length ? "in Ruhe planen" : "nichts geplant" },
      { titel: "Später", wert: String(P.rest.length), einheit: "", art: "gut", vergleich: "nichts zu tun" }, { titel: "Kosten " + yr, wert: S.cost_year ? num(S.cost_year, 0) : "–", einheit: S.cost_year ? "€" : "", art: "info", vergleich: `${S.done_year || 0} erledigt` }];
    const V = this._n2WaVerbunden(D);
    return `<sw-modulseite class="n2wa" modul="wa" symbol="wrench" titel="Wartung" satz="${esc(satz)}">
      ${T.length && k === "t" ? `<sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>` : ""}
      <div class="n2wak">${T.length ? this._wtLeiste() : ""}${this._wtPage()}</div>
      ${V.length ? `<sw-verbunden slot="seite" eintraege="${J(V)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }
