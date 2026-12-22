  /* ================= next2 N4.8: Modul 14 Stromtarif in der Schablone =================
     Kopf mit Lage-Satz, Bilanz (Jetzt, Nächste Stunde, Bestes Fenster, Morgen), Hauptbild: Preiskurve heute und morgen.
     Details: Elektroheizer, Bestes Fenster je Gerät, Tarif-Check, Woher die Preise kommen. Seitenspalte: günstigste Stunden,
     Preisalarm, „Verbunden mit“. Einstellungen öffnen im Blatt. Anpassen- und Tablet-Modus bleiben bisherig. */
  _n2DtAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2DtPage(o) {
    const { S, adm, leer } = o, J = (x) => esc(JSON.stringify(x)), set = adm ? `einstellungen data-n2act="tfxopen"` : "";
    if (leer != null) {   /* geladen wird noch, keine Quelle oder Festpreis: einfache Seite mit den bisherigen Karten */
      const sz = !this._tfD ? "Die Preise werden geladen." : S.src === "fix" ? "Festpreis – ohne dynamische Preise gibt es keine günstigen Zeiten." : "Noch keine Strompreise.";
      return `<sw-modulseite class="n2tf" modul="dt" symbol="price" titel="Stromtarif" satz="${esc(sz)}" ${set}><div class="n2tfk">${leer}</div></sw-modulseite>`;
    }
    const C = S.cfg, N = S.now, T = S.today || {}, M = S.tomorrow, best = this._tfBest(S), lv = N.lv || "normal", nm = this._tfName(lv).toLowerCase();
    const parts = [`${this._tfCt(N.ct)} ct/kWh, ${nm}${N.until ? ` bis ${this._tfWhen(N.until)}` : ""}`];
    if (best) parts.push(`günstigste ${C.win_h} Std. ${this._tfIsTomorrow(best.s) ? "morgen " : "ab "}${this._tfHm(best.s)}–${this._tfHm(best.e)} Uhr`);
    const satz = `Strompreis jetzt ${parts.join(" · ")}.`;
    const art = (l) => (l === "cheap" || l === "neg" ? "gut" : l === "dear" ? "warnung" : "info");
    const dAvg = N.ct != null && T.avg != null ? N.ct - T.avg : null, up = N.next_h != null && N.ct != null ? N.next_h - N.ct : null, lvH = this._tfLv(N.next_h, T.avg, C);
    const bil = [
      { titel: "Jetzt", wert: this._tfCt(N.ct), einheit: "ct/kWh", art: art(lv), vergleich: `${this._tfName(lv)}${dAvg != null ? ` · ${dAvg >= 0 ? "+" : "−"}${this._tfCt(Math.abs(dAvg))} ct zu Ø` : ""}` },
      { titel: "Nächste Stunde", wert: this._tfCt(N.next_h), einheit: "ct", art: art(lvH), vergleich: up == null ? "–" : Math.abs(up) < 0.3 ? "etwa gleich" : up > 0 ? "wird teurer" : "wird günstiger" },
      { titel: "Bestes Fenster", wert: best ? this._tfHm(best.s) : "–", einheit: best ? "Uhr" : "", art: best ? "gut" : "info", vergleich: best ? `${this._tfIsTomorrow(best.s) ? "morgen" : "heute"} · Ø ${this._tfCt(best.avg)} ct` : "Zu wenig Preise" },
      { titel: "Morgen", wert: M ? this._tfCt(M.avg) : "offen", einheit: M ? "ct Ø" : "", art: M && T.avg != null && M.avg <= T.avg ? "gut" : "info", vergleich: M ? (T.avg != null ? `${M.avg <= T.avg ? "−" : "+"}${this._tfCt(Math.abs(M.avg - T.avg))} ct zu heute` : `${this._tfCt(M.min)} bis ${this._tfCt(M.max)} ct`) : "ab ca. 13 Uhr" },
    ];
    const dev = this._tfDevCard(S), eh = this._ehTarifCard(S), chk = this._tfCheckCard(S), slots = this._tfSlots(S), alm = this._tfAlarmCard(S), src = this._tfSrcCard(S);
    const verb = this._n2Verbunden([["gs", "plug", "startet Geräte im günstigen Fenster"], ["ww", "boiler", "heizt in günstigen Stunden höher"], ["ev", "car", "lädt in den günstigsten Stunden"], ["sp", "sun", "zählt die erwartete Sonne mit"]]);
    const tipp = lv === "neg" ? "Der Preis ist negativ – Akku, Auto und große Verbraucher jetzt laufen lassen." : lv === "dear" && best && !this._tfIsTomorrow(best.s) ? `Gerade teuer – Waschmaschine und Co. besser ab ${this._tfHm(best.s)} Uhr starten.` : "";
    return `<sw-modulseite class="n2tf" modul="dt" symbol="price" titel="Stromtarif" satz="${esc(satz)}" ${set}>
      <sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      ${this._tfDays(S)}
      ${eh ? `<div slot="details" class="n2tfk">${eh}</div>` : ""}${dev ? `<div slot="details" class="n2tfk breit">${dev}</div>` : ""}
      <div slot="details" class="n2tfk">${chk}</div><div slot="details" class="n2tfk">${src}</div>
      ${slots ? `<div slot="seite" class="n2tfk">${slots}</div>` : ""}<div slot="seite" class="n2tfk">${alm}</div>
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
      ${tipp ? `<sw-tipp slot="seite">${esc(tipp)}</sw-tipp>` : ""}
    </sw-modulseite>`;
  }
