  /* ================= next2 N4.10: Modul 0 Haus & Grundriss in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Etagen, Räume, Melder, Lampen), Hauptbild: der Plan mit Etagen, Ebenen und Zoom.
     Steuerung: „Grundriss bearbeiten“ (öffnet den Baukasten – der bleibt eine Werkzeugseite). Details: Räume, Ebenen.
     Seitenspalte: „Verbunden mit“ und Hinweis, wenn jemand anderes den Plan bearbeitet. Einstellungen sowie Sichern & Einlesen
     öffnen im Blatt. Tablet-Modus, Baukasten und „Optik: wie bisher“ bleiben bisherig. */
  _n2GrAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()) && !this._grTv && !!(this._grLookNew && this._grLookNew()) && !(this._sfEd && this._sfEd.host === "gr"); }
  _n2GrPage(o) {
    const { css, P, D, st, rq, adm, uTxt, fls, items, card, leer } = o, J = (x) => esc(JSON.stringify(x)), set = adm ? `einstellungen data-n2act="grxopenset"` : "";
    if (leer != null) {   /* wird geladen, nicht erreichbar oder noch kein Plan: einfache Seite mit der bisherigen Karte */
      const sz = !P ? "Der Grundriss wird geladen." : P.error ? "Der Grundriss ist gerade nicht erreichbar." : "Noch kein Grundriss – einmal zeichnen, in allen Modulen nutzen.";
      return `${css}<sw-modulseite class="n2gr" modul="gr" symbol="houseGarage" titel="Haus &amp; Grundriss" satz="${esc(sz)}" ${set}><div class="n2grk">${leer}</div></sw-modulseite>`;
    }
    const nFl = fls.filter((f) => !f.ga).length, hasGa = fls.some((f) => f.ga), ly = (st && st.layers) || {}, nR = (st && st.rooms) || items.filter((i) => i.t === "r").length;
    const nS = ly.sf != null ? ly.sf : items.filter((i) => i.t === "m").length, nL = ly.licht != null ? ly.licht : items.filter((i) => i.t === "l").length;
    const satz = `${nFl} ${nFl === 1 ? "Etage" : "Etagen"}${hasGa ? " + Grundstück" : ""} · ${nR} ${nR === 1 ? "Raum" : "Räume"} · ${nS} Melder und ${nL} Lampen im Plan – genutzt von ${uTxt}.`;
    const bil = [
      { titel: "Etagen", wert: String(nFl), einheit: "", art: "info", vergleich: hasGa ? "und das Grundstück" : "im Plan" },
      { titel: "Räume", wert: String(nR), einheit: "", art: rq.open ? "warnung" : "gut", vergleich: rq.open ? `${rq.open} ohne Bereich` : "alle einem Bereich zugeordnet" },
      { titel: "Melder", wert: String(nS), einheit: "", art: "info", vergleich: "Modul 11 · im Plan" },
      { titel: "Lampen", wert: String(nL), einheit: "", art: "info", vergleich: "Modul 18 · im Plan" },
    ];
    const fl = fls.some((f) => f.id === this._grFl) ? this._grFl : (fls[0] || {}).id, lock = D && D.lock && D.lock.sid !== this._grSid() ? D.lock : null;
    const verb = this._n2Verbunden([["fh", "flame", "färbt die Wärmekarte"], ["sf", "shield", "zeigt Melder im Plan"], ["li", "lamp", "zeigt Lampen im Plan"]]);
    return `${css}<sw-modulseite class="n2gr" breitbild modul="gr" symbol="houseGarage" titel="Haus &amp; Grundriss" satz="${esc(satz)}" ${set}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${adm || fls.length > 1 ? `<div slot="steuerung" class="n2grk n2grst">${fls.length > 1 ? `<span class="sffl">${fls.map((f) => `<button class="${f.id === fl ? "on" : ""}" data-act="grxfl" data-k="${esc(f.id)}" aria-pressed="${f.id === fl}">${esc(f.n)}</button>`).join("")}</span>` : ""}${adm ? `<button class="btn2 pri" data-act="grxedit">${ic("pencil", 16)} Grundriss bearbeiten</button>` : ""}</div>` : ""}
      <div class="n2grk">${card}</div>
      <div slot="details" class="n2grk">${this._grRoomsView(P)}</div><div slot="details" class="n2grk">${this._grLayersView(P)}</div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${lock ? `<sw-tipp slot="seite">${esc(`${lock.by} bearbeitet den Plan gerade – bearbeiten geht danach wieder.`)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
  /* Blatt: Einstellungen und „Sichern & Einlesen“ als zwei Reiter (Abschnitte, die das Blatt zu Reitern macht) */
  _n2GrBlatt() {
    const P = this._grRaw(), D = this._grS0().d || {};
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sh"><div><b>Haus &amp; Grundriss</b><span>Modul 0 · Einstellungen</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("sliders", 15)}Einstellungen</div>${this._grSetView(D)}
      <div class="lsec">${ic("sliders", 15)}Sichern &amp; Einlesen</div>${P ? this._grIoView(P, D) : ""}
      <div class="foot2"><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
