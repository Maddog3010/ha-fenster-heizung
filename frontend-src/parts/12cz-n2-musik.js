  /* ================= next2 N4.15: Modul 23 Musik in der Schablone =================
     Bisher nur im Tablet-Modus, jetzt auch als Seite der Schablone (In Entwicklung, v0.1). Bilanz: Musik-Kern, Lautsprecher, AirPlay,
     Stand; Einstellungen im gemeinsamen Modul-Blatt. */
  _n2MkAn() { return this._n2FmOn(); }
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
