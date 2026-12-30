  /* ================= next2 N4.2: Modul 4 Gerätestrom in der Schablone =================
     Zeichnet <sw-geraete> (frontend-next2/src/module/geraete.ts) aus fenster_heizung/gs_get. Die Geräte-Seite (gsdet) und
     die Einstellungen (jetzt mit Reitern) bleiben dieselben. Bedienung: gsrange, gsoff, gsset, gsdet, gsrem. */
  _n2GsAn() { return !!(globalThis.swNext2 && customElements.get("sw-geraete")); }
  _n2GsPage() { this._n2GsD = this._n2GsDaten(); return `${this._n2Tipp("gs")}${this._koPlan("gs")}<sw-geraete data-kk="n2gs"></sw-geraete>${this._koGs()}`; }
  _n2GsNach() {
    const sr = this.shadowRoot; if (!sr || !this._n2GsD) return;
    const ids = this._mdList().map((m) => m.id);
    sr.querySelectorAll("sw-geraete").forEach((el) => { el.daten = this._n2GsD; el.module = ids; el.anordnung = el.hasAttribute("data-wand") ? "wand" : "auto"; });
  }
  _n2GsDaten() {
    const adm = this._admin(), G = this._gsState();
    if (!G.devices.length) return { status: "leer", admin: adm, bilanz: [], geraete: [], verbunden: [] };
    this._gsLoad();
    const D = this._gsD;
    if (!D || (D.err && !(D.devices || []).length)) return { status: "laedt", admin: adm, bilanz: [], geraete: [], verbunden: [] };
    const devs = this._mpDevs ? this._mpDevs(D.devices || []) : D.devices || [], ids = devs.map((d) => d.id), P = this._gsPer(), A = this._gsAgg(ids, P), T = A.t, V = this._gsPrev(ids, P), per = this._gsLabel(P);
    const eur = (v) => num(v, 2) + " €", cl = { day: "zum Vortag", week: "zur Vorwoche", month: "zum Vormonat", year: "zum Vorjahr" }[P.rg], now = Date.now();
    const hm = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), dur = (s) => { const x = Math.round(s / 60); return x >= 60 ? `${Math.floor(x / 60)} h ${x % 60} min` : `${x} min`; };
    const cmp = (cur, old, good) => {
      if (!V || old == null || old < 0.005) return null;
      const d = Math.round((cur - old) / old * 100); if (!isFinite(d)) return null;
      return { t: `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d)} % ${cl}`, trend: d > 0 ? "auf" : d < 0 ? "ab" : "", gut: d === 0 || good === "none" ? undefined : (d > 0) === (good === "up") };
    };
    const bw = (titel, wert, einheit, art, c, sonst) => ({ titel, wert, einheit, art, vergleich: c ? c.t : sonst || "", trend: c ? c.trend : "", gut: c ? c.gut : undefined });
    const goal = +G.goal || 0, goalTxt = goal > 0 && P.rg === "month" ? `Monatsziel ${num(goal, 0)} €: ${Math.round(Math.min(999, T.sv / goal * 100))} %` : "";
    const ownC = V && V.own != null && T.own != null ? { t: `${T.own >= V.own ? "+" : "−"}${num(Math.abs(T.own - V.own), 0)} Punkte ${cl}`, trend: T.own > V.own ? "auf" : T.own < V.own ? "ab" : "", gut: T.own === V.own ? undefined : T.own > V.own } : null;
    const bilanz = [
      bw("Gespart", num(T.sv, 2), "€", "gut", cmp(T.sv, V && V.sv, "up"), goalTxt || "mit Sonne und Akku"),
      bw("Kosten", num(T.c, 2), "€", "schlecht", cmp(T.c, V && V.c, "down"), T.n ? `Ø ${eur(T.c / T.n)} je Durchlauf` : "kein Durchlauf"),
      bw("Energie", num(T.kwh, T.kwh >= 100 ? 0 : 1), "kWh", "info", null, `${num(T.n)} ${T.n === 1 ? "Durchlauf" : "Durchläufe"}`),
      bw("Eigener Strom", T.own != null ? num(T.own, 0) : "–", "%", "sonne", ownC, T.kwh ? `${num(T.v[0], 1)} kWh Sonne · ${num(T.v[1], 1)} kWh Akku` : "noch keine Daten"),
    ];
    /* Tagesleiste 6–22 Uhr für die Startfenster */
    const t0 = new Date(); t0.setHours(6, 0, 0, 0); const von = +t0, bis = von + 16 * 36e5;
    const geraete = devs.map((d) => {
      const a = this._gsAgg([d.id], P).t, m = this._gsMode(d), fix = this._gsFix(d), typ = this._gsTyp(d), run = m === "run";
      const base = run ? d.w : a.v, tot = (base[0] || 0) + (base[1] || 0) + (base[2] || 0), none = !run && tot <= 0 && !d.last;
      const R = this._gsRestInfo(d);
      const zustand = run ? "laeuft" : m === "done" ? "fertig" : none ? "leer" : fix ? "dauer" : "bereit";
      const zul = d.last && d.last.ts ? `zuletzt ${new Date(d.last.ts).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })} · ${num(d.last.share, 0)} % eigen` : "";
      const jetzt = run ? `${wfmt(d.w[0] + d.w[1] + d.w[2])}${R ? ` · seit ${dur(R.el)}` : ""}` : m === "done" ? `um ${hm(d.last.ts)} · ${num(d.last.share, 0)} % eigen` : fix ? zul || "läuft rund um die Uhr" : zul || "noch kein Lauf";
      const rest = !run || !R ? null : R.learn ? { text: `lernt die Laufzeit · ${R.n}/3 Läufe`, anteil: 0 } : { text: `${R.rest < 90 ? "gleich fertig" : `noch ~${Math.round(R.rest / 60)} Min.`} · fertig ~ ${hm(R.end)} Uhr`, anteil: R.p };
      const B = d.best;
      let fenster = null;
      if (!run && !fix && B && B.ts * 1000 > now - 15 * 60000) {
        const lang = (d.runs >= 3 && d.med > 0 ? d.med : 7200) * 1000, morgen = B.day === "tomorrow", s = B.ts * 1000 - (morgen ? 864e5 : 0);
        fenster = { von: s, bis: s + lang, morgen, erinnert: !!(d.remind && d.remind * 1000 > now), text: `${morgen ? "morgen " : ""}${hm(B.ts * 1000)}–${hm(B.ts * 1000 + lang)} · ${num(B.pct, 0)} % Sonne` };
      }
      const rat = !run && !fix && /^Jetzt/.test(d.advice || "") ? `${d.advice} · ${num(d.cover, 0)} % Sonne jetzt` : "";
      return { id: d.id, name: d.name || "Gerät", symbol: this._gsHd(d), typ, zustand, jetzt, rest, mix: [base[0] || 0, base[1] || 0, base[2] || 0], kwh: num(a.kwh != null ? a.kwh : tot, 2), kosten: eur(a.c), gespart: eur(a.sv), laeufe: a.n, fenster, rat };
    });
    /* Woher der Strom kam: am Tag je Gerät, sonst je Tag oder Monat */
    let verlauf = null;
    if (P.rg === "day") {
      const R = devs.map((d) => ({ d, t: this._gsAgg([d.id], P).t })).filter((x) => x.t.kwh > 0.001).sort((x, y) => y.t.kwh - x.t.kwh);
      if (R.length) verlauf = { titel: `Woher der Strom kam · ${per}`, beschriftungen: R.map((x) => { const n = String(x.d.name || ""); return n.length > 11 ? n.slice(0, 10) + "…" : n; }), reihen: [0, 1, 2].map((i) => ({ name: ["Sonne", "Akku", "Netz"][i], art: ["sonne", "gut", "schlecht"][i], werte: R.map((x) => x.t.v[i]) })) };
    } else if (T.kwh > 0.001) {
      const zuk = (x) => +x.d > now && !(x.v[0] + x.v[1] + x.v[2]);
      const lab = A.b.map((x) => (P.u === "m" ? x.d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "") : P.rg === "week" ? x.d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "") : String(x.d.getDate())));
      verlauf = { titel: `Woher der Strom kam · je ${P.u === "m" ? "Monat" : "Tag"}`, beschriftungen: lab, reihen: [0, 1, 2].map((i) => ({ name: ["Sonne", "Akku", "Netz"][i], art: ["sonne", "gut", "schlecht"][i], werte: A.b.map((x) => (zuk(x) ? null : x.v[i])) })) };
    }
    /* Akku-Strom: was eine kWh aus dem Speicher kostet */
    let akku = null; const B = D.bat, E = this._enState(), ent = (E && E.ent) || {};
    if (B && (ent.bat || ent.bchg || ent.bdis || ((E && E.bats) || []).length)) {
      if (B.mode === "auto" && B.ct != null) { const sun = Math.max(0, Math.min(100, B.sun || 0)); akku = { ct: num(B.ct, 1), text: `Mischpreis: ${num(sun, 0)} % Sonne · ${num(100 - sun, 0)} % Netz · Verlust ${num(Math.max(0, 100 - (B.eff || 90)), 0)} %${B.kwh < 1 ? " · vorläufig" : ""}` }; }
      else if (B.mode === "auto") akku = { ct: num(B.fix || 0, 1), text: "Der Mischpreis entsteht, sobald der Speicher geladen wurde." };
      else { const free = B.mode === "free" || !(B.fix > 0); akku = { ct: free ? "0" : num(B.fix || 0, 1), text: free ? "Gilt als kostenlos – die Ersparnis kann zu hoch sein." : "Fester Wert (Einstellungen › Akku-Kosten)." }; }
    }
    /* Satz und Tipp */
    const laufen = geraete.filter((g) => g.zustand === "laeuft"), naechst = geraete.filter((g) => g.fenster && !g.fenster.morgen).sort((x, y) => x.fenster.von - y.fenster.von)[0];
    let satz;
    if (laufen.length === 1) satz = `${laufen[0].name} läuft${laufen[0].rest && laufen[0].rest.anteil ? ` – ${laufen[0].rest.text.split(" · ")[0].replace(/\.$/, "")}` : ""}. ${per}: ${eur(T.sv)} gespart.`;
    else if (laufen.length > 1) satz = `${laufen.length} Geräte laufen. ${per}: ${eur(T.sv)} gespart.`;
    else if (naechst) satz = `${naechst.name} am besten ab ${hm(naechst.fenster.von)} starten – ${naechst.fenster.text.split(" · ")[1]}.`;
    else satz = `${per}: ${eur(T.sv)} mit eigenem Strom gespart, ${num(T.n)} ${T.n === 1 ? "Durchlauf" : "Durchläufe"}.`;
    let tipp = "";
    const ohne = geraete.find((g) => g.fenster && !g.fenster.erinnert && !g.fenster.morgen);
    if (ohne) tipp = `${ohne.name}: Start ${ohne.fenster.text.replace(" · ", " bringt ")}. „Erinnern“ meldet sich rechtzeitig.`;
    else if (T.own != null && T.own < 40 && T.kwh > 0.5) tipp = `Nur ${num(T.own, 0)} % eigener Strom. Läufe in die Mittagszeit legen spart am meisten.`;
    const hinweis = !this._gsReady() ? "Solar- und Netz-Sensor fehlen (Modul 3) – bis dahin zählt der ganze Strom als Netzstrom." : D.stale || D.err ? "Verbindung wird wiederhergestellt – das ist der letzte Stand." : "";
    return { status: "ok", satz, hinweis, zeitraum: P.rg, periode: per, ende: !!P.cur, bilanz, geraete, verlauf, tag: { von, bis, jetzt: now >= von && now <= bis ? now : null },
      eigen: T.own, mixSumme: [T.v[0], T.v[1], T.v[2]], akku, verbunden: this._n2Verbunden([["en", "energyMix", "liefert"], ["dt", "price", "liefert"], ["sp", "forecast", "liefert"], ["bt", "battery", "liefert"], ["ef", "flow", ""], ["eb", "ebuch", "zählt die Kosten", "gs"]]), tipp, admin: adm };
  }
