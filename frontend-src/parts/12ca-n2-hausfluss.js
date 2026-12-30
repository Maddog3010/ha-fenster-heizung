  /* ================= next2 N4.3: Modul 19 Hausfluss in der Schablone =================
     Das Fluss-Bild (neue Ansicht, _efxNeu) ist das Hauptbild; die Bewegung läuft wie bisher weiter (Linien und Punkte
     werden nach jedem Zeichnen neu ausgerichtet, nicht neu gestartet). Zeitreise und „woher → wohin“ sind die Details,
     Vorschau, Tipp und „Verbunden mit“ die Seitenspalte. Reiter Jetzt/Strom in der Kopfzeile. Der Tablet-Modus behält
     seine eigene Wand (12d7), die schon ohne Scrollen auskommt. */
  _n2EfAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")); }
  _n2EfPage(o) {
    const { items, hubW, adm, narrow, arr } = o, da = this._koEfDa(), tab = this._efTab() === "plan" && !da ? "now" : this._efTab(), L = this._efxLook(), lt = this._efLight();
    const J = (x) => esc(JSON.stringify(x)), f = (w) => this._efxFmtW(Math.abs(w));
    const pv = items.filter((x) => x.kind === "pv" && x.w < 0).reduce((a, x) => a - x.w, 0), net = items.find((x) => x.kind === "net"), bat = items.find((x) => x.kind === "bat"), mix = this._efMix || { tot: 0 };
    let soc = null; if (bat) { try { const id = this._efxPctId(bat.n), st = id && this._hass.states[id]; soc = st && isFinite(parseFloat(st.state)) ? parseFloat(st.state) : null; } catch (_) { soc = null; } }
    const eigen = mix.tot > 0 ? Math.round((mix.pv + mix.bat) / mix.tot * 100) : null;
    const bil = [{ titel: "Sonne jetzt", wert: pv ? f(pv).replace(/ ?k?W$/, "") : "0", einheit: pv >= 1000 ? "kW" : "W", art: "sonne", vergleich: pv > 0 ? "liefert gerade" : "keine Sonne" },
      { titel: "Haus jetzt", wert: isNaN(hubW) ? "–" : f(hubW).replace(/ ?k?W$/, ""), einheit: Math.abs(hubW) >= 1000 ? "kW" : "W", art: "info", vergleich: eigen != null ? `${eigen} % aus Sonne und Akku` : "" }];
    if (net) bil.push({ titel: "Netz", wert: f(net.w).replace(/ ?k?W$/, ""), einheit: Math.abs(net.w) >= 1000 ? "kW" : "W", art: net.w > 5 ? "gut" : net.w < -5 ? "schlecht" : "neutral", vergleich: net.w > 5 ? "Einspeisung" : net.w < -5 ? "Bezug" : "ausgeglichen" });
    if (bat) bil.push({ titel: "Akku", wert: soc != null ? num(soc, 0) : f(bat.w).replace(/ ?k?W$/, ""), einheit: soc != null ? "%" : Math.abs(bat.w) >= 1000 ? "kW" : "W", art: "gut", vergleich: soc == null ? (bat.w > 5 ? "lädt" : bat.w < -5 ? "gibt ab" : "ruht") : bat.w > 5 ? `lädt ${f(bat.w)}` : bat.w < -5 ? `gibt ${f(bat.w)} ab` : "ruht" });
    const satz = `${pv > 20 ? `Gerade ${f(pv)} Sonne` : "Gerade keine Sonne"} – das Haus braucht ${isNaN(hubW) ? "–" : f(hubW)}${net ? (net.w > 20 ? `, ${f(net.w)} gehen ins Netz` : net.w < -20 ? `, ${f(net.w)} kommen aus dem Netz` : "") : ""}.`;
    const tippH = this._efxTipp(items), tipp = tippH ? this._n2EnTxt(tippH).replace(/^Jetzt-Tipp:\s*/, "") : "";
    const verb = this._n2Verbunden([["en", "energyMix", "liefert"], ["gs", "plug", "nutzt"], ["ev", "car", "nutzt"], ["bt", "battery", "liefert"], ["dt", "price", "liefert"], ["sp", "forecast", "liefert"], ["wp", "heatpump", "nutzt"], ["eb", "ebuch", "zählt die Kosten"]]);
    const cls = `efx nv${narrow ? " nvm" : ""}${lt ? " lt" : ""}${L.shape === "rund" ? " sh-rund" : ""}`;
    const knoepfe = tab === "now" && !narrow ? `<span slot="aktion" class="n2efk"><sw-knopf art="leise" klein data-act="efxshare" aria-label="Fluss-Bild als Bild teilen">Bild teilen</sw-knopf>${adm ? `<sw-knopf art="${arr ? "haupt" : "leise"}" klein data-act="efxarr" aria-pressed="${arr}">${arr ? "Fertig" : "Anordnen"}</sw-knopf>` : ""}</span>` : "";
    let haupt, details = "";
    if (tab === "strom") haupt = `<sw-karte titel="Strom · Verlauf und Anteile"><div class="efx">${this._efStrom(narrow)}</div></sw-karte>`;
    else if (tab === "plan") { setTimeout(() => this._efxNeuLines(), 0); haupt = this._koEf(items, narrow, cls); }
    else {
      setTimeout(() => this._efxNeuLines(), 0);
      haupt = `<sw-karte titel="Fluss jetzt">${knoepfe}<div class="${cls}">${this._efxBilanzHtml(adm)}${this._efxNeu(items, hubW, arr, narrow ? "m" : undefined)}</div></sw-karte>`;
      const z = this._efxZeit(), w = this._efxWoher();
      details = `${z ? `<div slot="details" class="${cls}">${z}</div>` : ""}${w ? `<div slot="details" class="${cls}">${w}</div>` : ""}`;
    }
    const vor = tab === "now" ? this._efxVoraus(items) : "";
    return `<sw-modulseite class="n2ef" breitbild modul="ef" symbol="flow" titel="Hausfluss" satz="${esc(satz)}" ${adm ? `einstellungen data-n2act="efxopen"` : ""}>
      <sw-umschalter slot="steuerung" beschriftung="Ansicht" data-n2act="efxtab" wert="${tab}" optionen="${J([{ wert: "now", text: "Jetzt" }, { wert: "strom", text: "Strom" }, ...(da ? [{ wert: "plan", text: "Plan" }] : [])])}"></sw-umschalter>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${haupt}${details}
      ${vor ? `<div slot="seite" class="${cls}">${vor}</div>` : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
