  /* ================= next2 N4.15: Addon-Vertrag für die Schablone + Modul 23 Musik =================
     Ein Addon liefert in seiner Definition `schablone(p, m)` und bekommt dafür die Seitenhülle vom Host:
       { symbol, titel, satz, bilanz: [{titel, wert, einheit, art, vergleich}], steuerung?: html, body: html, details?: html,
         verbunden?: [[modulId, symbol, text]], tipp?: text, einstellungen?: "<adxa-Aktion>" }
     Einstellungen öffnen im gemeinsamen Blatt (Modal-Typ „adx“ des Addons). Ohne next2 (oder im Tablet-Modus) gilt weiter `page`. Siehe addons/VORLAGE.md. */
  _n2AdOn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2AdAn(id) {
    if (!id || !this._n2AdOn()) return false;
    const m = this._mdList().find((x) => x.id === id), d = m && m.addon ? this._adDef(m.aid || m.id) : null;
    return !!(d && typeof d.schablone === "function");
  }
  _n2AdHuelle(m, o) {
    const J = (x) => esc(JSON.stringify(x)), adm = this._admin(), id = m.aid || m.id;
    const verb = o.verbunden ? this._n2Verbunden(o.verbunden) : [];
    return `<sw-modulseite class="n2ad n2ad-${esc(id)}" ${o.breit ? "breitbild" : ""} modul="${esc(m.id)}" symbol="${esc(o.symbol || m.icon || "puzzle")}" titel="${esc(o.titel || m.name)}" satz="${esc(o.satz || "")}" ${o.einstellungen && adm ? `einstellungen data-n2act="adxa" data-ad="${esc(id)}" data-a="${esc(o.einstellungen)}"` : ""}>
      ${o.bilanz && o.bilanz.length ? `<sw-bilanz slot="bilanz" werte="${J(o.bilanz)}"></sw-bilanz>` : ""}
      ${o.steuerung ? `<div slot="steuerung" class="n2adst">${o.steuerung}</div>` : ""}
      <div class="n2adk">${o.body || ""}</div>
      ${o.details ? `<div slot="details" class="n2adk">${o.details}</div>` : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((x) => x.id))}"></sw-verbunden>` : ""}
      ${o.tipp ? `<sw-tipp slot="seite">${esc(o.tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
  /* ---- Modul 23 Musik: bisher nur im Tablet-Modus, jetzt auch als Seite der Schablone (In Entwicklung, v0.1) */
  _n2MkAn() { return this._n2AdOn(); }
  _n2MkPage() {
    this._mkLoad(); const d = this._mkD, J = (x) => esc(JSON.stringify(x)), adm = this._admin();
    const L = d ? d.lautsprecher || [] : [], on = L.filter((x) => x.online).length, ap = d && d.airplay, db = (d && d.db) || {};
    const satz = !d ? (this._mkErr ? `Der Musik-Kern antwortet nicht: ${this._mkErr}` : "Der Musik-Kern wird geladen.") : !db.ok ? "Der Musik-Kern meldet einen Fehler mit der Datenbank." : !L.length ? "Der Musik-Kern läuft. In Home Assistant gibt es noch keine Lautsprecher." : on === L.length ? `Alle ${L.length} Lautsprecher sind erreichbar. Abspielen kommt mit v0.3.` : `${on} von ${L.length} Lautsprechern erreichbar. Abspielen kommt mit v0.3.`;
    const bil = [
      { titel: "Musik-Kern", wert: !d ? "…" : db.ok ? "bereit" : "Fehler", einheit: "", art: !d ? "info" : db.ok ? "gut" : "warnung", vergleich: d && db.ok ? `Datenbank Schema ${db.schema}` : d ? String(db.fehler || "Datenbank nicht geöffnet") : "wird geladen" },
      { titel: "Lautsprecher", wert: d ? String(on) : "–", einheit: d ? `/ ${L.length}` : "", art: d && L.length && on < L.length ? "warnung" : "info", vergleich: !L.length ? "keine in Home Assistant" : on === L.length ? "alle erreichbar" : `${L.length - on} offline` },
      { titel: "AirPlay", wert: ap ? String(ap.length) : "–", einheit: "", art: "info", vergleich: ap ? `${ap.filter((x) => x.airplay2).length} mit AirPlay 2` : "Suche im Musik-Backend" },
      { titel: "Stand", wert: "v0.1", einheit: "", art: "info", vergleich: "Abspielen ab v0.3" }];
    const rows = L.length ? `<div class="card"><h2>${ic("music", 18)}Lautsprecher</h2><div class="wxl">${L.map((x) => `<div class="wxr ${x.online ? "" : "hot"}"><span class="wxi" style="background:none">${ic("music", 20)}</span><div class="wxm"><div class="wxn">${esc(x.name || x.id || "Lautsprecher")}</div><div class="wxs">${x.online ? "erreichbar" : "offline"}</div></div></div>`).join("")}</div></div>` : `<div class="card empty">${ic("music", 36)}<div style="margin:10px 0 4px;font-weight:700">Noch keine Lautsprecher</div>Sobald Home Assistant Lautsprecher kennt, erscheinen sie hier.</div>`;
    const be = adm ? `<div class="card"><h2>${ic("sliders", 18)}Musik-Backend</h2><div class="mut" style="margin-bottom:10px">Lautsprecher, Testton und AirPlay-Suche richtest du im Musik-Backend ein (nur Administratoren).</div><button class="btn2 pri" data-act="tmmkbe">${ic("link", 16)} Musik-Backend öffnen</button></div>` : "";
    return `<sw-modulseite class="n2ad n2ad-mk" modul="mk" symbol="music" titel="Musik" satz="${esc(satz)}">
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div class="n2adk">${rows}${be}</div>
      <sw-tipp slot="seite">In Entwicklung: Der Musik-Kern ist noch ein Neubau (v0.1). Es wird noch nichts abgespielt.</sw-tipp>
    </sw-modulseite>`;
  }
