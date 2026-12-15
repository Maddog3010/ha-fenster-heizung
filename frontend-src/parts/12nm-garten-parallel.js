  /* ================= Modul 10 · Parallel laufende Zonen (Build 43) ================= */
  _gaPaForm() { const P0 = (this._gaD || {}).parallel || {}; return this._gaPaF || { on: !!P0.on, max: P0.max || 2, lpm: P0.lpm || 0 }; }
  _gaParallel() {
    const D = this._gaD || {}, P0 = D.parallel, adm = this._admin();
    if (!P0) return `<div class="card"><h2>${ic("drop", 18)}Parallel laufen</h2><div class="mut">Lade …</div></div>`;
    const F = this._gaPaForm(), dis = adm ? "" : " disabled", de = (v, d = 1) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: d });
    const zs = (D.zones || []), lpm = (z) => +z.lpm || 0;
    const live = P0.laufen > 0 ? `<div class="gahyr ok"><i>✓</i><span>Jetzt ${P0.laufen === 1 ? "läuft 1 Zone" : "laufen " + P0.laufen + " Zonen"}, zusammen ${de(P0.summe_lpm)} von ${de(P0.lpm)} Litern je Minute.</span></div>` : "";
    const pass = zs.map((z) => {
      const mit = zs.filter((o) => o.id !== z.id && lpm(z) + lpm(o) <= F.lpm + 1e-9).map((o) => o.name);
      const solo = F.lpm > 0 && lpm(z) > F.lpm;
      return `<div class="gapaz${solo ? " bad" : ""}"><b>${esc(z.name)}</b><span class="mut sm">${de(lpm(z))} l/min</span><span class="sm">${solo ? "braucht mehr, als die Pumpe schafft" : F.lpm <= 0 ? "erst die Leistung eintragen" : mit.length ? "passt zusammen mit " + esc(mit.join(", ")) : "läuft allein"}</span></div>`;
    }).join("");
    return `<div class="card gazform"><h2>${ic("drop", 18)}Parallel laufen</h2>
      <div class="gahyr wn"><i>!</i><span><b>Ab Werk läuft immer nur eine Zone.</b> Schalte Parallel nur ein, wenn Pumpe und Anschluss genug Wasser für mehrere Zonen liefern. Sonst fällt der Druck und die Tropfer arbeiten ungleichmäßig.</span></div>
      <div class="gahyr ok"><i>✓</i><span>Eine neue Zone startet nur, wenn die Summe der Literleistungen unter deiner Grenze bleibt. Tests laufen immer allein. Dünger wird nur dosiert, wenn eine Zone allein läuft.</span></div>
      ${live}
      <div class="gahyset" style="display:grid">
        <label>Leistung von Pumpe und Anschluss (Liter je Minute)<input data-f="gaxprl" data-k="lpm" type="number" min="0" max="2000" step="1" value="${F.lpm}"${dis}></label>
        <label>Höchstens gleichzeitig (2 bis 4)<input data-f="gaxprl" data-k="max" type="number" min="2" max="4" step="1" value="${F.max}"${dis}></label></div>
      <label class="gachk"><input data-f="gaxprl" data-k="on" type="checkbox"${F.on ? " checked" : ""}${dis}> Zonen dürfen parallel laufen</label>
      ${zs.length ? `<div class="gagl" style="margin-top:8px">Was passt zusammen</div><div class="gapa">${pass}</div>` : `<div class="mut sm">Lege zuerst Zonen an.</div>`}
      ${adm ? `<div class="gabtns"><button class="btn2 pri" data-act="gaxprlsave"${this._gaPaF ? "" : " disabled"}>Speichern</button><button class="btn2" data-act="gaxprlreset"${this._gaPaF ? "" : " disabled"}>Zurücksetzen</button></div>` : `<div class="mut sm">Nur Admins können das ändern.</div>`}
    </div>`;
  }
  _gaPaChange(t) {
    if (t.dataset.f !== "gaxprl") return false;
    const F = { ...this._gaPaForm() }, k = t.dataset.k;
    if (k === "on") F.on = !!t.checked; else F[k] = +t.value || 0;
    this._gaPaF = F; this._render();
    return true;
  }
  _gaPaAct(a) {
    if (!this._admin()) return;
    if (a === "gaxprlreset") { this._gaPaF = null; this._render(); return; }
    if (a === "gaxprlsave" && this._gaPaF) { const F = this._gaPaF; this._gaPaF = null; this._gaCall("garten_opts", { parallel: F }, F.on ? "Parallel ist an" : "Parallel ist aus"); }
  }
