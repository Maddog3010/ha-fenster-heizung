  /* Build 8: Abrechnung (Reiter „Abrechnung“) und Testlabor (Reiter „Testlabor“) */
  _gaAbrRows(year) {
    const A = (this._gaD || {}).acct || {}, by = {};
    Object.keys(A).filter((m) => m.startsWith(String(year))).sort().forEach((m) => {
      Object.entries(A[m]).forEach(([zid, v]) => {
        const r = by[zid] || (by[zid] = { n: v.n, r: 0, m: 0, l: 0, c: 0, k: 0, s: 0, x: 0 });
        r.n = v.n; r.r += v.r; r.m += v.m; r.l += v.l; r.c += v.c; r.k += v.k; r.s += v.s; r.x += v.x;
      });
    });
    return Object.values(by).sort((a, b) => a.n.localeCompare(b.n, "de"));
  }
  _gaAbr() {
    this._gaSeen = Date.now();
    const D = this._gaD || {}, yr = this._gaYear || D.year || new Date().getFullYear(), rows = this._gaAbrRows(yr);
    const years = [...new Set(Object.keys(D.acct || {}).map((m) => +m.slice(0, 4)).concat([D.year || yr]))].sort((a, b) => b - a);
    const f1 = (v) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: 0 });
    const sum = rows.reduce((a, r) => ({ r: a.r + r.r, l: a.l + r.l, c: a.c + r.c, s: a.s + r.s, m: a.m + r.m, k: a.k + r.k }), { r: 0, l: 0, c: 0, s: 0, m: 0, k: 0 });
    const tr = rows.map((r) => `<div class="gazrow"><div><b>${esc(r.n)}</b><span class="mut sm">${r.r} Läufe · ${f1(r.m)} min · ${f1(r.l)} l · ${this._gaEur(r.c)}${r.k ? " · " + r.k.toFixed(2) + " kWh" : ""}${r.s ? " · " + f1(r.s) + " l gespart" : ""}${r.x ? " · " + r.x + " übersprungen" : ""}</span></div></div>`).join("");
    return `<div class="card gazform"><h2>${ic("chart", 18)}Abrechnung</h2>
      <label>Jahr<select data-f="gaxlbyear">${years.map((y) => `<option value="${y}"${y === yr ? " selected" : ""}>${y}</option>`).join("")}</select></label>
      ${rows.length ? `<div class="gazlist">${tr}</div><div class="gachips" style="margin-top:8px"><span class="gachip" style="--c:#38bdf8"><i></i>Gesamt <b>${this._gaEur(sum.c)}</b></span><span class="gachip" style="--c:#a78bfa"><i></i>${f1(sum.l)} l</span><span class="gachip" style="--c:#4ade80"><i></i>${f1(sum.s)} l gespart</span></div>
      <div class="gabtns"><button class="btn2 pri" data-act="gaxabcsv">CSV speichern</button><button class="btn2" data-act="gaxabpdf">Als PDF drucken</button></div>
      <div class="mut sm">Gezählt werden echte Läufe, keine Test-Läufe. Die Werte stehen ab Version 0.8 zur Verfügung, ältere Läufe fehlen. „Als PDF drucken“ öffnet das Druckfenster, dort „Als PDF speichern“ wählen.</div>` : `<div class="mut">Für ${yr} gibt es noch keine Läufe.</div>`}</div>`;
  }
  _gaAbExport(kind) {
    const yr = this._gaYear || (this._gaD || {}).year || new Date().getFullYear(), rows = this._gaAbrRows(yr);
    const de = (v, d) => (+v || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
    if (kind === "csv") {
      const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
      const lines = [["Zone", "Läufe", "Minuten", "Liter", "Kosten in Euro", "kWh Pumpe", "Gespart in Liter", "Übersprungen"].join(";")].concat(rows.map((r) => [q(r.n), r.r, de(r.m, 1), de(r.l, 1), de(r.c, 2), de(r.k, 3), de(r.s, 1), r.x].join(";")));
      const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Garten_Abrechnung_${yr}.csv`; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return;
    }
    const w = window.open("", "_blank"); if (!w) { this._toast("Das Druckfenster wurde blockiert"); return; }
    const sum = rows.reduce((a, r) => ({ l: a.l + r.l, c: a.c + r.c, r: a.r + r.r }), { l: 0, c: 0, r: 0 });
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Gartenbewässerung ${yr}</title><style>body{font:14px/1.4 system-ui,sans-serif;margin:32px;color:#111}h1{font-size:20px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin-top:16px}th,td{border-bottom:1px solid #ccc;padding:6px 8px;text-align:right}th:first-child,td:first-child{text-align:left}tfoot td{font-weight:700;border-top:2px solid #111}small{color:#555}</style>
      <h1>Gartenbewässerung ${yr}</h1><small>Abrechnung der Bewässerungsläufe (ohne Test-Läufe), erstellt mit Strom &amp; Wärme, Modul 10</small>
      <table><thead><tr><th>Zone</th><th>Läufe</th><th>Minuten</th><th>Liter</th><th>Kosten</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.n)}</td><td>${r.r}</td><td>${de(r.m, 0)}</td><td>${de(r.l, 0)}</td><td>${de(r.c, 2)} €</td></tr>`).join("")}</tbody>
      <tfoot><tr><td>Gesamt</td><td>${sum.r}</td><td></td><td>${de(sum.l, 0)}</td><td>${de(sum.c, 2)} €</td></tr></tfoot></table>
      <p><small>Die Kosten enthalten Wasser (und, wenn eingetragen, Abwasser) und den Pumpenstrom, soweit ein Leistungs-Sensor gewählt ist.</small></p><script>window.onload=()=>window.print()</script>`);
    w.document.close();
  }
  /* Testlabor: Szenario wählen, der Server rechnet durch und schaltet nichts */
  _gaLabScn() {
    if (!this._gaLs) this._gaLs = { temp: 18, wind: 5, rain: false, rain24: 0, soon: 0, soil: "", melder: false, pause: false };
    return this._gaLs;
  }
  _gaLab() {
    this._gaSeen = Date.now();
    const D = this._gaD || {}, S = this._gaLabScn(), R = this._gaLabRes;
    if (!this._admin()) return `<div class="card"><h2>${ic("flask", 18)}Testlabor</h2><div class="mut">Das Testlabor ist nur für Admins.</div></div>`;
    if (!(D.zones || []).length) return `<div class="card"><h2>${ic("flask", 18)}Testlabor</h2><div class="mut">Lege zuerst im Bereich <b>Anlage › Zonen</b> eine Zone an.</div></div>`;
    const num = (k, lab, mn, mx, st) => `<label>${lab}<input data-f="gaxlbn" data-k="${k}" type="number" min="${mn}" max="${mx}" step="${st}" value="${esc(String(S[k]))}"></label>`;
    const chk = (k, lab) => `<label class="gachk"><input data-f="gaxlbc" data-k="${k}" type="checkbox"${S[k] ? " checked" : ""}> ${lab}</label>`;
    const pre = [["trocken", { temp: 22, wind: 5, rain: false, rain24: 0, soon: 0, soil: "" }], ["Regen", { temp: 12, wind: 10, rain: true, rain24: 6, soon: 4, soil: "" }], ["Frost", { temp: 2, wind: 10, rain: false, rain24: 0, soon: 0, soil: "" }], ["Sturm", { temp: 15, wind: 60, rain: false, rain24: 0, soon: 0, soil: "" }], ["Hitze", { temp: 34, wind: 5, rain: false, rain24: 0, soon: 0, soil: "20" }]];
    const res = R ? `<div class="galog galab" style="margin-top:8px">${R.zones.map((r) => `<div><span class="gairing gaimini" style="--c:${r.go ? "#2fbf71" : "#e0a82e"}" aria-hidden="true">${r.go ? "✓" : "❚❚"}</span><b>${esc(r.name)}</b><span>${r.go ? "würde wässern (" + r.min + " min)" : "würde ausfallen"}</span><em>${esc(r.why)}</em></div>`).join("")}</div>` : "";
    return `<div class="card gazform"><h2>${ic("flask", 18)}Testlabor</h2>
      <div class="mut sm">Spiele ein Wetter durch und sieh, was der Zeitplan jetzt tun würde. Es wird nichts geschaltet und nichts gespeichert. Der Füllstand kommt aus den echten Sensoren.</div>
      <div class="gachips" style="margin:8px 0">${pre.map(([n]) => `<button class="btn2" data-act="gaxlbpre" data-n="${n}">${n}</button>`).join("")}</div>
      ${num("temp", "Temperatur in °C", -40, 60, 1)}${num("wind", "Wind in km/h", 0, 250, 1)}${num("rain24", "Regen letzte 24 Stunden in mm", 0, 500, 0.5)}${num("soon", "Regen in den nächsten Stunden in mm", 0, 500, 0.5)}
      <label>Bodenfeuchte in Prozent (leer = Bodenfeuchte nicht beachten)<input data-f="gaxlbn" data-k="soil" type="number" min="0" max="100" value="${esc(String(S.soil))}"></label>
      ${chk("rain", "Es regnet gerade")}${chk("melder", "Ein Wassermelder meldet Wasser")}${chk("pause", "Pause ist an")}
      <div class="gabtns"><button class="btn2 pri" data-act="gaxlbrun"${this._gaBusy ? " disabled" : ""}>Durchspielen</button></div>${res}</div>`;
  }
  _gaLabChange(f, t) {
    const S = this._gaLabScn();
    if (f === "gaxlbyear") { this._gaYear = parseInt(t.value, 10); this._render(); return true; }
    if (f === "gaxlbn") { S[t.dataset.k] = t.dataset.k === "soil" ? t.value : (t.value === "" ? 0 : parseFloat(t.value)); return true; }
    if (f === "gaxlbc") { S[t.dataset.k] = !!t.checked; return true; }
    return false;
  }
  _gaAbAct(a, b) {
    if (a === "gaxabcsv") this._gaAbExport("csv");
    else if (a === "gaxabpdf") this._gaAbExport("pdf");
    else if (a === "gaxlbpre") {
      const P = { trocken: { temp: 22, wind: 5, rain: false, rain24: 0, soon: 0, soil: "" }, Regen: { temp: 12, wind: 10, rain: true, rain24: 6, soon: 4, soil: "" }, Frost: { temp: 2, wind: 10, rain: false, rain24: 0, soon: 0, soil: "" }, Sturm: { temp: 15, wind: 60, rain: false, rain24: 0, soon: 0, soil: "" }, Hitze: { temp: 34, wind: 5, rain: false, rain24: 0, soon: 0, soil: "20" } }[b.dataset.n];
      if (P) { this._gaLs = { ...this._gaLabScn(), ...P }; this._render(); }
    }
    else if (a === "gaxlbrun") { const S = this._gaLabScn(); this._gaCall("garten_lab", { scn: { ...S, soil: S.soil === "" ? null : S.soil } }, (r) => { this._gaLabRes = r; return "Durchgespielt, es wurde nichts geschaltet"; }); }
  }
