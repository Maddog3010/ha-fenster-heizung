  /* ================= next2 N4.16: Seiten außerhalb der Module in der Schablone =================
     Store, Labs, Personen & Standort und die Sponsor-Lounge zeichnen ihren Inhalt wie bisher (eigene Kopfzeile mit „Fertig“ bleibt),
     bekommen aber die Seitenhülle: Kopf mit Lage-Satz, Bilanz, Inhalt darunter. Das Max-Cockpit lebt in der Lounge (Reiter Max) und in der Tablet-Wand, es hat keine eigene Seite.
     Tablet-Modus und „Optik: wie bisher“ bleiben bisherig. */
  _n2SonderAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !(this._tmOn && this._tmOn()); }
  _n2SonderInfo(art) {
    const B = (titel, wert, vergleich, art2 = "info", einheit = "") => ({ titel, wert: String(wert), einheit, art: art2, vergleich });
    if (art === "store") {
      const c = this._stoCat(), on = c.filter((x) => x.on).length, l = this._stoLuecken(c).length;
      return { symbol: "store", titel: "Store", satz: `${c.length} Dienste im Katalog, ${on} davon verbunden.`, bilanz: [B("Dienste", c.length, "im Katalog"), B("Verbunden", on, on ? "erkannt in Home Assistant" : "noch keiner", on ? "gut" : "info"), B("Fehlt noch", l, l ? "für deine Module" : "nichts, alles da", l ? "warnung" : "gut")] };
    }
    if (art === "labs") {
      const c = this._labCat(), n = this._labCount(), m = this._labModule(), d = this._labDienste();
      return { symbol: "labs", titel: "Labs", satz: `${c.length + 2} Experimente, ${m.length} Module und ${d.length} Dienste sind gerade in Erprobung.`, bilanz: [B("Experimente", c.length + 2, n ? `${n} davon an` : "noch keins an", n ? "gut" : "info"), B("Module", m.length, "in Erprobung"), B("Dienste", d.length, "Beta im Store"), B("Fest eingebaut", LAB_FERTIG.length, "frühere Labs", "gut")] };
    }
    if (art === "ort") {
      const P = this._ortPersons(), home = P.filter((x) => x.home).length, aw = P.filter((x) => !x.home && x.dist != null).length, ic2 = [...new Set(P.flatMap((x) => x.tr).filter((x) => x.icloud).map((x) => x.id))].length;
      return { symbol: "people", titel: "Personen & Standort", satz: !P.length ? "Noch keine Personen gefunden. Lege sie in Home Assistant unter Einstellungen → Personen an." : `${home} von ${P.length} ${P.length === 1 ? "Person ist" : "Personen sind"} zu Hause.`, bilanz: [B("Personen", P.length, "im Haushalt"), B("Zu Hause", home, `von ${P.length}`, home ? "gut" : "info"), B("Unterwegs", aw, "mit Ortung"), B("iCloud", ic2, ic2 ? "Konten verbunden" : "noch keine Quelle")] };
    }
    if (art === "lounge") {
      const s = this._spnS(), mx = this._lgMax();
      return { symbol: "heartGem", titel: s.active ? "Sponsor-Lounge" : "Sponsor-Bereich", satz: !s.active ? "Was Sponsoren bekommen und wie du das Projekt unterstützen kannst." : mx ? "Sponsor Max: Vorabversionen, Labs für Sponsoren und das Max-Cockpit." : "Sponsor: Vorabversionen und Labs für Sponsoren.", bilanz: [] };
    }
    return null;
  }
  _n2SonderWrap(art) {
    if (!this._n2SonderAn()) return;
    const sr = this.shadowRoot, wrap = sr && sr.querySelector("#main .wrap"); if (!wrap || wrap.querySelector(":scope > sw-modulseite")) return;
    const o = this._n2SonderInfo(art); if (!o) return;
    wrap.style.maxWidth = "1400px";   /* wie die Modulseiten der Schablone */
    wrap.innerHTML = `<sw-modulseite class="n2so n2so-${art}" breitbild modul="${art}" symbol="${esc(o.symbol)}" titel="${esc(o.titel)}" satz="${esc(o.satz)}">
      ${o.bilanz.length ? `<sw-bilanz slot="bilanz" werte="${esc(JSON.stringify(o.bilanz))}"></sw-bilanz>` : ""}
      <div class="n2sok">${wrap.innerHTML}</div></sw-modulseite>`;
  }
