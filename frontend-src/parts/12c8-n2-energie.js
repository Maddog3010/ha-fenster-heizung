  /* ================= next2 N4.1: Modul 3 Energie in der Schablone =================
     Die Seite zeichnet <sw-energie> (frontend-next2/src/module/energie.ts). Hier werden nur die Werte aus der bisherigen
     Datenquelle (Langzeitstatistik, Haus-Energiebuch, Preise) zusammengestellt. Zeitraum, Blättern und Einstellungen laufen
     über die bekannten Aktionen (enrange, enoff, mdst) – so gibt es eine Wahrheit. „Wie bisher“ entfällt mit next2. */
  _n2EnAn() { return !!(globalThis.swNext2 && customElements.get("sw-energie")); }
  _n2EnPage() { this._n2EnD = this._n2EnDaten(); return `${this._n2Tipp("en")}<sw-energie data-kk="n2en"></sw-energie>${this._koEn()}`; }
  _n2EnNach() {
    const sr = this.shadowRoot; if (!sr || !this._n2EnD) return;
    const ids = this._mdList().map((m) => m.id);
    sr.querySelectorAll("sw-energie").forEach((el) => { el.daten = this._n2EnD; el.module = ids; el.anordnung = el.hasAttribute("data-wand") ? "wand" : "auto"; });
  }
  /* „Verbunden mit“ für jede Modulseite: nur aktive Module mit echtem Wert (aus der Start-Kennzahl des anderen Moduls) */
  _n2Verbunden(REL) {
    const L = this._mdList(), verbunden = [];
    REL.forEach(([id, symbol, richtung, teil]) => {
      const m = L.find((x) => x.id === id); if (!m) return;
      let wert = "", text = "", aus = false;
      try { const K = this._hzK(m); aus = !!(K && K.z === "off"); if (K && K.z !== "off" && K.v != null && K.v !== "–" && !K.tx) wert = `${K.v}${K.u ? (K.u === "%" ? " %" : " " + K.u) : ""}`; text = this._n2EnTxt(K && K.l1 ? K.l1 : ""); } catch (_) { /* Modul noch nicht geladen */ }
      if (!text) { try { text = this._n2EnTxt(this._tm2Status(m)); } catch (_) { text = ""; } }
      if (id !== "ef" && (aus || /nicht eingerichtet|in entwicklung|nicht geladen|keine geräte/i.test(text))) return;   /* nur Module, die wirklich etwas liefern oder nutzen */
      if (id === "eb" && teil) {   /* E4: die Kosten dieses Moduls im laufenden Monat */
        const D = this._ebLade({ range: "month", off: 0 }); if (!D || D.fehler || !D.zeilen) return;
        const z = teil === "wk" ? { eur: (D.weitere || []).reduce((a, w) => a + w.eur, 0) } : D.zeilen.find((x) => x.id === teil); if (!z || z.eur < 0.005) return;
        wert = `${num(z.eur, 2)} €`; text = "Kosten in diesem Monat";
      }
      const KURZ = { en: "Energie", gs: "Gerätestrom", ef: "Hausfluss", fh: "Fenster & Heizung", ev: "Elektroauto & Wallbox", ww: "Warmwasser & Zirkulation", wx: "Wetter & Warnungen", dt: "Stromtarif", sp: "Solar-Prognose", ra: "Räume", pn: "Plan", be: "Bericht", eb: "Energiebuch", bt: "Batteriespeicher", abrechnung: "Abrechnungen", sf: "Sicherheit im Haus", wa: "Wartung", lu: "Lüftung & Raumluft", rb: "Rollläden & Beschattung", wp: "Wärmepumpe", pl: "Pool & Sauna", ga: "Garten", mu: "Müllabfuhr", li: "Licht & Lampen", mk: "Musik" };   /* H3: derselbe Name wie im Seitenkopf */
      verbunden.push({ modul: id, symbol, titel: KURZ[id] || m.name, text: id === "ef" ? "Fluss jetzt ansehen" : text, wert: String(wert).slice(0, 14), richtung });
    });
    return verbunden;
  }
  _n2EnTxt(h) { return String(h || "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }
  _n2EnDaten() {
    const E = this._enState(), adm = this._admin();
    if (!this._enConfigured()) return { status: "einrichten", admin: adm, bilanz: [], verbunden: [] };
    this._enLoad(); if (E.ent.pv && this._mdState().ww.ent.rod && this._wwLoad) this._wwLoad();
    const n = this._enNow(), sum = this._enSum(), ok = !!(sum && !sum.empty), P = this._enPer(), range = E.range || "day", price = this._price(), feed = this._feed();
    const isToday = range === "day" && P.cur, per = this._enLabel(P), cl = this._enCmpLbl(), prev = E.cmp !== "off" ? this._enPrevSum() : null;
    const kwh = (v) => (v == null ? "–" : num(v, v >= 100 ? 0 : v >= 10 ? 1 : 2));
    const self = ok ? Math.max(0, sum.pv - sum.exp) : null, aut = ok && sum.house > 0 ? Math.round(Math.min(100, Math.max(0, (1 - sum.imp / sum.house) * 100))) : null;
    const evq = ok && sum.pv > 0 ? Math.round(Math.min(100, self / sum.pv * 100)) : null;
    const buy = ok ? sum.imp * price / 100 : 0, sell = ok ? sum.exp * feed / 100 : 0, ohne = ok ? sum.house * price / 100 : 0, eigen = Math.max(0, ohne - buy);
    const cmp = (cur, old, good) => {
      if (!prev || old == null || old < 0.05 || cur == null) return null;
      const d = Math.round((cur - old) / old * 100); if (!isFinite(d)) return null;
      return { t: `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d)} % ${cl}`, trend: d > 0 ? "auf" : d < 0 ? "ab" : "", gut: d === 0 || good === "none" ? undefined : (d > 0) === (good === "up") };
    };
    const bw = (titel, wert, einheit, art, c, sonst) => ({ titel, wert, einheit, art, vergleich: c ? c.t : sonst || "", trend: c ? c.trend : "", gut: c ? c.gut : undefined });
    const bilanz = [
      bw("Erzeugt", kwh(ok ? sum.pv : null), "kWh", "sonne", ok && cmp(sum.pv, prev && prev.pv, "up"), evq != null ? `${evq} % selbst genutzt` : ""),
      bw("Verbraucht", kwh(ok ? sum.house : null), "kWh", "info", ok && cmp(sum.house, prev && prev.house, "down"), ok ? `${kwh(sum.imp)} kWh aus dem Netz` : ""),
      bw("Autarkie", aut == null ? "–" : String(aut), "%", "gut", null, ok ? `${kwh(sum.exp)} kWh eingespeist` : ""),
      bw("Vorteil", ok ? num(eigen + sell, 2) : "–", "€", "akzent", null, `bei ${num(price, 1)} ct/kWh`),
    ];
    /* Verlauf: Verbrauch je Abschnitt nach Herkunft (Sonne direkt · Akku · Netz) */
    let verlauf = null, H = { s: 0, a: 0, g: 0, c: 0 };
    const now = Date.now();
    if (range === "day") {
      const s = this._enSamples();
      if (s && s.length) {
        const S = Array(24).fill(null), A = Array(24).fill(null), G = Array(24).fill(null), k = 5 / 60 / 1000;
        s.forEach((x) => { const h = Math.min(23, Math.floor(x.t / 60)); H.c += Math.max(0, x.bat || 0) * k; S[h] = (S[h] || 0) + x.sd * k; A[h] = (A[h] || 0) + x.bd * k; G[h] = (G[h] || 0) + x.imp * k; });
        S.forEach((v, i) => { H.s += v || 0; H.a += A[i] || 0; H.g += G[i] || 0; });
        verlauf = { titel: `Verbrauch je Stunde · Woher`, einheit: "kWh", beschriftungen: Array.from({ length: 24 }, (_, i) => String(i)), reihen: [{ name: "Sonne", art: "sonne", werte: S }, { name: "Akku", art: "gut", werte: A }, { name: "Netz", art: "schlecht", werte: G }] };
      }
    } else if (this._enH && this._enH.key === range + ":" + (E.off || 0)) {
      const b = this._enBk();
      if (b.some((d) => d.pv || d.imp || d.exp)) {
        const zuk = (d) => +d.d > now && !(d.pv || d.imp);
        const S = b.map((d) => (zuk(d) ? null : Math.max(0, d.pv - d.exp - (d.bchg || 0)))), A = b.map((d) => (zuk(d) ? null : d.bdis || 0)), G = b.map((d) => (zuk(d) ? null : d.imp));
        S.forEach((v, i) => { H.s += v || 0; H.a += A[i] || 0; H.g += G[i] || 0; });
        b.forEach((d) => { H.c += d.bchg || 0; });
        const lab = b.map((d) => (range === "year" ? d.d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "") : range === "week" ? d.d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "") : String(d.d.getDate())));
        verlauf = { titel: `Verbrauch je ${range === "year" ? "Monat" : "Tag"} · Woher`, einheit: "kWh", beschriftungen: lab, reihen: [{ name: "Sonne", art: "sonne", werte: S }, { name: "Akku", art: "gut", werte: A }, { name: "Netz", art: "schlecht", werte: G }] };
      }
    }
    /* H3: Netz-Anteil aus derselben Summe wie die Autarkie; nur Sonne und Akku werden nach dem Verlauf aufgeteilt */
    const eig = ok ? Math.max(0, sum.house - sum.imp) : 0, sa = H.s + H.a, akk = sa > 0 ? eig * H.a / sa : 0;
    const herkunft = ok ? { titel: `Herkunft · ${range === "day" ? (P.cur ? "heute" : this._enLabel(P, true)) : per}`, autarkie: aut, sonne: eig - akk, akku: akk, netz: Math.min(sum.imp, sum.house) } : null;
    const kosten = ok ? { ohne, eigen, verguetung: sell, netto: buy - sell, preis: `Bezug ${num(price, 1)} ct/kWh · Einspeisung ${num(feed, 1)} ct/kWh (Einstellungen › Haus)` } : null;
    /* Wohin der Strom geht – Heizer und Heizstab zählen nur Tageswerte */
    let verbraucher = null, vh = "Die Aufteilung gibt es für heute – Heizer und Heizstab zählen nur Tageswerte.";
    if (isToday && ok) {
      const rooms = this._htrRooms(), heatK = rooms.reduce((a, r) => a + (Number(r.htr.heute_kwh) || 0), 0), ws = this._mdState().ww;
      const wwK = ws.ent.rod ? (this._wwMinutesOn(ws.ent.rod) || 0) / 60 * ws.pv.watt / 1000 : 0, rest = Math.max(0, sum.house - heatK - wwK), tot = Math.max(0.01, sum.house);
      if (heatK > 0.01 || wwK > 0.01) verbraucher = [["radiator", "Heizung (Raumheizer)", heatK], ["boiler", "Warmwasser (Heizstab)", wwK], ["house", "Haushalt und Rest", rest]].filter((x) => x[2] > 0.005).map(([symbol, titel, v]) => ({ symbol, titel, kwh: v, anteil: v / tot * 100 }));
      else vh = "Für die Aufteilung fehlen Messwerte einzelner Verbraucher (Raumheizer, Heizstab).";
    }
    /* ohne Aufteilung der Verbraucher: wohin der Solarstrom ging (selbst genutzt · in den Akku · ins Netz) */
    let vtitel = "Wohin der Strom geht";
    if (!verbraucher && ok && sum.pv > 0.05) {
      const direkt = Math.max(0, sum.pv - sum.exp - H.c), tot = Math.max(0.01, direkt + H.c + sum.exp);
      verbraucher = [["house", "Direkt im Haus genutzt", direkt], ["battery", "In den Akku", H.c], ["grid", "Ins Netz eingespeist", sum.exp]].filter((x) => x[2] > 0.005).map(([symbol, titel, v]) => ({ symbol, titel, kwh: v, anteil: v / tot * 100 }));
      vtitel = "Wohin der Solarstrom geht";
    }
    /* Verbunden mit: wer Energie nutzt oder Werte liefert – mit dem Wert aus dem anderen Modul */
    const verbunden = this._n2Verbunden([["gs", "plug", "nutzt"], ["ev", "car", "nutzt"], ["fh", "radiator", "nutzt"], ["ww", "boiler", "nutzt"], ["wp", "heatpump", "nutzt"], ["bt", "battery", "liefert"], ["dt", "price", "liefert"], ["sp", "forecast", "liefert"], ["ef", "flow", ""], ["eb", "ebuch", "zählt die Kosten"]]);
    /* Satz und Tipp aus den Werten von jetzt */
    let satz;
    if (!n) satz = "Solar- oder Netz-Sensor liefern gerade keinen Wert.";
    else if (P.cur && range === "day") satz = `Gerade ${wfmt(n.pv)} Sonne, ${n.exp > 20 ? `${wfmt(n.exp)} gehen ins Netz` : n.imp > 20 ? `${wfmt(n.imp)} kommen aus dem Netz` : "das Netz ist ausgeglichen"}${aut != null ? ` – heute ${aut} % ohne Netz` : ""}.`;
    else satz = ok ? `${per}: ${aut != null ? `${aut} % ohne Netz, ` : ""}${kwh(sum.pv)} kWh von der Sonne.` : `${per}: noch keine Werte.`;
    let tipp = "";
    if (n && n.exp >= 500) tipp = `${wfmt(n.exp)} Solar gehen gerade ins Netz. Wer jetzt Waschmaschine, Spülmaschine oder Auto startet, nutzt sie selbst.`;
    else if (n && n.imp >= 1500) tipp = `Hoher Netzbezug: ${wfmt(n.imp)}. Unter „Wohin der Strom geht“ und in Gerätestrom siehst du, wer gerade zieht.`;
    else if (n && n.hasBat && n.soc != null && n.soc < 20 && n.pv < 200) tipp = `Der Akku hat nur noch ${Math.round(n.soc)} %. Ohne Sonne kommt der Strom bis morgen aus dem Netz.`;
    else if (ok && evq != null && evq < 50 && sum.pv > 1) tipp = `Nur ${evq} % des Solarstroms wurden selbst genutzt. Große Verbraucher in die Mittagszeit legen bringt mehr.`;
    return { status: n ? "ok" : "keine_werte", satz, zeitraum: range, periode: per, ende: !!P.cur, heute: isToday, bilanz, verlauf, herkunft, kosten, verbraucher, verbraucherTitel: vtitel, verbraucherHinweis: vh, verbunden, tipp,
      hinweis: range === "day" ? "" : this._n2EnTxt(this._enNote()), admin: adm };
  }
