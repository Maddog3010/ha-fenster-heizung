  /* ================= next2 E4: Energiebuch, Buchungen =================
     Jede Ladung (Modul 8), jeder Gerätelauf (Modul 4) und jede Ausgabe (Module 15, 17, 20) mit dem Preis von damals, dazu die laufenden Kosten
     anteilig (energiebuch_weitere.py). Als Tabelle (CSV) speicherbar. */
  static EBB_M = { ev: "Auto", gs: "Geräte", abrechnung: "Verträge und Auto", wa: "Wartung", mu: "Müll" };
  static EBB_NR = { ev: "Modul 8", gs: "Modul 4", abrechnung: "Modul 20", wa: "Modul 15", mu: "Modul 17" };
  _ebbS() { const S = this._ebS(); return S.b || (S.b = { f: "", eins: false, n: 40 }); }
  _ebbLade(s, e) {
    const C = this._ebbC || (this._ebbC = {}), a = this._ebIso(s), b = this._ebIso(e), k = a + b, x = C[k];
    if (x && (x.busy || Date.now() - x.t < 60000)) return x.v;
    C[k] = { v: x && x.v, t: Date.now(), busy: true };
    this._hass.callWS({ type: "fenster_heizung/energiebuch_buchungen", start: a, end: b }).then((v) => { C[k] = { v, t: Date.now() }; }).catch((f) => { C[k] = { v: x && x.v ? x.v : { fehler: (f && f.message) || "nicht verfügbar" }, t: Date.now() }; })
      .finally(() => { const m = this._modal; if (m && m.type === "ebpdf") this._renderModal(); else if (!m && this._mdActive() === "eb") this._render(); });
    return C[k].v;
  }
  _ebbZeit(t) { const d = new Date(t.length > 10 ? t : t + "T12:00:00"), a = d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }); return t.length > 10 ? `${a} ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}` : a; }
  _ebbCt(b) { return b.netz > 0.05 ? num(b.eur / b.netz * 100, 1) : "–"; }
  _ebbMenge(b) { return b.kwh != null ? `${num(b.kwh, 2)} kWh` : b.menge ? `${num(b.menge, b.menge % 1 ? 2 : 0)} ${b.einheit || ""}`.trim() : ""; }
  _ebbListe(D) { const S = this._ebbS(); return D.b.filter((b) => (!S.f || b.m === S.f) && (!S.eins || Math.abs(b.eur) >= 1)); }
  _ebbSeite(R0, tabs) {
    const E = this._ebS(), S = this._ebbS(), P = { range: E.range, off: E.off }, R = this._efPer(P), lbl = this._efPLbl(P, R), nav = tabs + this._ebNav(lbl), D = this._ebbLade(R.s, R.e), M = this.constructor.EBB_M, NR = this.constructor.EBB_NR;
    const leer = (t) => `<sw-modulseite ${this._n2Kopf(R0, t)}><div>${nav}<section class="card"><div class="n2leer">${t}</div></section></div></sw-modulseite>`;
    if (!D) return leer("Die Buchungen werden geladen.");
    if (D.fehler) return leer("Die Buchungen sind gerade nicht verfügbar. Versuche es in einer Minute noch einmal.");
    if (!D.b.length && !D.fest.length) return leer("In diesem Zeitraum gibt es keine Buchungen.");
    const da = Object.keys(M).filter((k) => D.b.some((b) => b.m === k)); if (S.f && !da.includes(S.f)) S.f = "";
    const L = this._ebbListe(D), sum = L.reduce((a, b) => a + b.eur, 0), ids = this._mdList().map((m) => m.id), F = S.f || S.eins ? [] : D.fest, WK = this.constructor.EB_WK;
    const bild = (b) => (b.m === "ev" ? this._gx("car", 28) : b.m === "gs" ? this._ebBild({ bild: b.bild }, "gs") : this._gx(WK[b.art] || "euro", 28)) || "";
    const chip = (k, t, on) => `<button class="${on ? "on" : ""}" aria-pressed="${!!on}" data-act="n2ebbf" data-k="${k}">${t}</button>`;
    const zeile = (b) => { const u = [`<span class="nw">${this._ebbZeit(b.t)}</span>${b.kwh != null || b.menge ? `<span class="ebmg"> · ${this._ebbMenge(b)}</span>` : ""}`, b.laeuft ? "läuft noch" : "", b.text ? esc(b.text) : ""].filter(Boolean).join(" · ");
      return `<div class="ebz bu"><i aria-hidden="true">${bild(b)}</i><div class="t"><span><b>${esc(b.name)}</b>${ids.includes(b.m) ? `<button class="ebm" data-act="mdgo" data-k="${b.m}" aria-label="${NR[b.m]} öffnen">${NR[b.m]} ›</button>` : ""}</span><small>${u}</small></div><div class="z m">${this._ebbMenge(b)}</div><div class="z m">${b.netz != null ? `${num(b.netz, 2)} kWh` : ""}</div><div class="z m">${b.netz != null ? this._ebbCt(b) : ""}</div><div class="z"><b>${this._ebEur(b.eur)}</b></div></div>`; };
    const hin = [["Ladungen und Läufe stehen an dem Tag, an dem sie beginnen. Dauerläufer wie der Kühlschrank und das übrige Haus haben keine einzelnen Buchungen, sie stehen in der Übersicht."]];
    if (D.laeufe_ab && D.laeufe_ab > this._ebIso(R.s)) hin.push([`Einzelne Geräteläufe gibt es erst ab dem ${new Date(D.laeufe_ab + "T12:00:00").toLocaleDateString("de-DE")}. Modul 4 hebt die letzten 200 auf.`]);
    if (D.mehr) hin.push([`${D.mehr} ältere Buchungen fehlen in der Liste. Wähle einen kürzeren Zeitraum.`]);
    return `<sw-modulseite ${this._n2Kopf(R0, `${lbl}: ${D.b.length} ${D.b.length === 1 ? "Buchung" : "Buchungen"}.`)}><div>${nav}<div class="ebach ebbf" role="group" aria-label="Auswahl">${chip("", "Alle", !S.f)}${da.map((k) => chip(k, M[k], S.f === k)).join("")}${chip("1", "Ab 1 €", S.eins)}</div>
      <section class="card">${L.length ? `<div class="ebz bu kopf" aria-hidden="true"><i></i><div class="t">Was</div><div class="z m">Menge</div><div class="z m">aus dem Netz</div><div class="z m">ct/kWh</div><div class="z">Kosten</div></div>${L.slice(0, S.n).map(zeile).join("")}${L.length > S.n ? `<button class="ebauf" data-act="n2ebbn">weitere ${Math.min(60, L.length - S.n)} von ${L.length} zeigen</button>` : ""}<div class="ebz bu s"><i></i><div class="t"><b>${L.length} ${L.length === 1 ? "Buchung" : "Buchungen"}</b></div><div class="z m"></div><div class="z m"></div><div class="z m"></div><div class="z"><b>${this._ebEur(sum)}</b></div></div>` : `<div class="n2leer">${D.b.length ? "Für diese Auswahl gibt es keine Buchungen." : "Keine einzelnen Buchungen, nur laufende Kosten."}</div>`}</section>
      ${F.length ? `<section class="card"><h3 class="pnh">Laufende Kosten<small>anteilig für den Zeitraum</small></h3>${F.map((x) => `<div class="ebz w"><i aria-hidden="true">${this._gx(WK[x.art] || "euro", 28) || ""}</i><div class="t"><b>${esc(x.name)}</b><small>${this._ebbZeit(x.ab)} bis ${this._ebbZeit(x.bis)}${x.menge ? ` · ${num(x.menge, 1)} ${x.einheit}` : ""}${x.est ? " · geschätzt" : ""}${x.ohne ? " · ohne Zählerstand, nur Grundpreis" : ""}${x.text ? ` · ${esc(x.text)}` : ""}</small></div><div class="z"><b>${this._ebEur(x.eur)}</b></div></div>`).join("")}</section>` : ""}
      <section class="card">${hin.map(([t]) => `<div class="ebok n">${ic("info", 18)}<span>${t}</span></div>`).join("")}</section></div>
      <div class="card raside" slot="seite"><h3>Als Tabelle</h3><div class="n2leer">Die gezeigte Auswahl als CSV-Datei, zum Beispiel für Excel oder Numbers.</div><button class="pillbtn pri" style="margin-top:10px" data-act="n2ebbcsv" ${L.length || F.length ? "" : "disabled"}>CSV speichern</button></div></sw-modulseite>`;
  }
  /* Semikolon und Dezimalkomma, wie es Excel auf Deutsch erwartet. Text, der wie eine Formel beginnt, wird entschärft */
  _ebbCsv(D) {
    const S = this._ebbS(), t = (v) => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }, z = (v, d) => (v == null ? "" : Number(v).toFixed(d).replace(".", ",")), NR = this.constructor.EBB_NR;
    const dt = (s) => { const d = new Date(s.length > 10 ? s : s + "T12:00:00"); return [d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }), s.length > 10 ? d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : ""]; };
    const L = [["Datum", "Uhrzeit", "Bis", "Was", "Modul", "Menge", "Einheit", "Netzstrom kWh", "ct je kWh Netz", "Kosten EUR", "Notiz"].join(";")];
    this._ebbListe(D).forEach((b) => L.push([...dt(b.t), "", t(b.name), NR[b.m] || "", z(b.kwh != null ? b.kwh : b.menge, 2), b.kwh != null ? "kWh" : t(b.einheit), z(b.netz, 2), b.netz > 0.05 ? z(b.eur / b.netz * 100, 1) : "", z(b.eur, 2), t(b.laeuft ? "läuft noch" : b.text)].join(";")));
    if (!S.f && !S.eins) D.fest.forEach((x) => L.push([dt(x.ab)[0], "", dt(x.bis)[0], t(x.name), NR[x.m] || "", z(x.menge, 2), t(x.einheit), "", "", z(x.eur, 2), t(["anteilig", x.est ? "geschätzt" : "", x.text || ""].filter(Boolean).join(", "))].join(";")));
    return "\ufeff" + L.join("\r\n") + "\r\n";
  }
  _ebbAct(a, k) {
    const S = this._ebbS();
    if (a === "n2ebbf") { if (k === "1") S.eins = !S.eins; else S.f = k; S.n = 40; }
    else if (a === "n2ebbn") S.n += 60;
    else if (a === "n2ebbcsv") {
      const E = this._ebS(), R = this._efPer({ range: E.range, off: E.off }), D = this._ebbLade(R.s, R.e); if (!D || D.fehler) return true;
      const u = URL.createObjectURL(new Blob([this._ebbCsv(D)], { type: "text/csv;charset=utf-8" })), el = document.createElement("a"), s = this._ebIso(R.s);
      el.href = u; el.download = `energiebuch-buchungen-${E.range === "year" ? s.slice(0, 4) : E.range === "month" ? s.slice(0, 7) : s}.csv`; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); this._toast("Buchungen als CSV gespeichert"); return true;
    }
    this._render(); return true;
  }
