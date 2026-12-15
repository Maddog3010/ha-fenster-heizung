  /* ================= Modul 10 · Düngerdosierer und Winterfest-Assistent (Build 40) ================= */
  _gaDuenger() {
    const D = this._gaD || {}, D0 = D.duenger, adm = this._admin(), st = this._hass.states;
    if (!D0) return `<div class="card"><h2>${ic("drop", 18)}Düngerdosierer</h2><div class="mut">Lade …</div></div>`;
    const F = this._gaDgF || { ...D0, zonen: [...(D0.zonen || [])], tage: [...(D0.tage || [])] };
    const nm = (e) => { const x = st[e]; return (x && x.attributes && x.attributes.friendly_name) || e; };
    const used = new Set((D.zones || []).map((z) => z.entity).concat([(D.pump || {}).entity, (D.regen || {}).ventil]).concat((D.klima || []).map((c) => c.nebel)).filter(Boolean));
    const pumps = Object.keys(st).filter((e) => /^(switch|valve|input_boolean)\./.test(e) && !used.has(e)).sort();
    const sens = Object.keys(st).filter((e) => /^(sensor|input_number)\./.test(e)).sort();
    const opt = (list, cur, leer) => `<option value="">${leer}</option>` + list.concat(cur && !list.includes(cur) ? [cur] : []).map((e) => `<option value="${esc(e)}"${e === cur ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
    const dis = adm ? "" : " disabled", de = (v, d = 1) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: d });
    const pct = F.kanister_l ? Math.round(100 * D0.rest_l / F.kanister_l) : 0, ml = F.dauer_s * F.ml_s;
    const TG = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    const kan = `<div class="gadgk"><div class="gadgt"><i style="height:${Math.max(0, Math.min(100, pct))}%;background:${pct < 15 ? "#e0483a" : "#2fbf71"}"></i></div><div><b>${de(D0.rest_l)} l von ${de(F.kanister_l)} l</b><span class="mut sm">${D0.sensor ? "aus dem Sensor" : "vom Verbrauch gerechnet"} · je Lauf ${de(ml, 0)} ml${D0.laeuft ? " · dosiert gerade" : ""}</span></div></div>`;
    return `<div class="card gazform"><h2>${ic("drop", 18)}Düngerdosierer</h2>
      <div class="gahyr wn"><i>!</i><span><b>Nur nach Anleitung des Düngers dosieren.</b> Der Dosierplan rechnet nicht selbst, er folgt deinen Angaben.</span></div>
      <div class="gahyr ok"><i>✓</i><span>Dünger läuft nur, solange die Zone läuft, einmal je Lauf und nur, wenn der Durchfluss stimmt (mit Durchfluss-Sensor). Danach wird mit klarem Wasser nachgespült. Stoppt die Zone, geht die Pumpe sofort aus.</span></div>
      ${kan}
      <label>Dosierpumpe<select data-f="gaxdg" data-k="pumpe"${dis}>${opt(pumps, F.pumpe, "Schalter oder Ventil wählen …")}</select></label>
      <div class="gagl" style="margin-top:4px">Zonen</div><div class="gauzl">${(D.zones || []).map((z) => `<label class="gachk"><input type="checkbox" data-f="gaxdg" data-k="zone" data-z="${esc(z.id)}"${F.zonen.includes(z.id) ? " checked" : ""}${dis}> ${esc(z.name)}</label>`).join("")}</div>
      <div class="gagl" style="margin-top:4px">Wochentage</div><div class="gadays">${TG.map((n, i) => `<button class="gadayb${F.tage.includes(i) ? " on" : ""}" data-act="gaxdgtag" data-d="${i}" aria-pressed="${F.tage.includes(i)}"${dis}>${n}</button>`).join("")}</div>
      <div class="gahyset" style="display:grid">
        <label>Start nach dem Zonenstart (Sekunden)<input data-f="gaxdg" data-k="ab_s" type="number" min="30" max="1800" step="10" value="${F.ab_s}"${dis}></label>
        <label>Dosieren (Sekunden)<input data-f="gaxdg" data-k="dauer_s" type="number" min="5" max="600" step="5" value="${F.dauer_s}"${dis}></label>
        <label>Leistung der Pumpe (ml je Sekunde)<input data-f="gaxdg" data-k="ml_s" type="number" min="0.1" max="100" step="0.1" value="${F.ml_s}"${dis}></label>
        <label>Nachspülen mindestens (Minuten)<input data-f="gaxdg" data-k="spuel_min" type="number" min="1" max="30" value="${F.spuel_min}"${dis}></label>
        <label>Kanister (Liter)<input data-f="gaxdg" data-k="kanister_l" type="number" min="0.5" max="1000" step="0.5" value="${F.kanister_l}"${dis}></label>
        <label>Füllstand des Kanisters (optional)<select data-f="gaxdg" data-k="sensor"${dis}>${opt(sens, F.sensor, "ohne Sensor, vom Verbrauch rechnen")}</select></label></div>
      <label class="gachk"><input data-f="gaxdg" data-k="on" type="checkbox"${F.on ? " checked" : ""}${dis}> Düngerdosierer einschalten</label>
      ${adm ? `<div class="gabtns"><button class="btn2 pri" data-act="gaxdgsave"${this._gaDgF ? "" : " disabled"}>Speichern</button><button class="btn2" data-act="gaxdgvoll">Kanister aufgefüllt</button>${this._gaDgF ? `<button class="btn2" data-act="gaxdgreset">Verwerfen</button>` : ""}</div>` : ""}</div>`;
  }
  _gaDgForm() { const D0 = (this._gaD || {}).duenger || {}; return this._gaDgF || { ...D0, zonen: [...(D0.zonen || [])], tage: [...(D0.tage || [])] }; }
  _gaDgClean(F) { const { laeuft, ...r } = F; return r; }
  _gaDgChange(t) {
    if (t.dataset.f !== "gaxdg") return false;
    const F = this._gaDgForm(), k = t.dataset.k;
    if (k === "zone") F.zonen = t.checked ? [...new Set(F.zonen.concat([t.dataset.z]))] : F.zonen.filter((z) => z !== t.dataset.z);
    else if (k === "on") F.on = !!t.checked;
    else if (k === "pumpe" || k === "sensor") F[k] = t.value;
    else F[k] = +t.value;
    this._gaDgF = F; this._render();
    return true;
  }
  _gaDgAct(a, b) {
    if (!this._admin()) return;
    if (a === "gaxdgreset") { this._gaDgF = null; this._render(); return; }
    if (a === "gaxdgtag") { const F = this._gaDgForm(), d = +b.dataset.d; F.tage = F.tage.includes(d) ? F.tage.filter((x) => x !== d) : F.tage.concat([d]).sort(); this._gaDgF = F; this._render(); return; }
    if (a === "gaxdgvoll") { const F = this._gaDgClean(this._gaDgForm()); F.rest_l = F.kanister_l; this._gaDgF = null; this._gaCall("garten_opts", { duenger: F }, "Kanister als voll eingetragen"); return; }
    if (a === "gaxdgsave" && this._gaDgF) { const F = this._gaDgClean(this._gaDgF); this._gaDgF = null; this._gaCall("garten_opts", { duenger: F }, F.on ? "Düngerdosierer ist an" : "Düngerdosierer gespeichert"); }
  }
  _gaWinterfest() {
    const D = this._gaD || {}, W = D.winterfest, adm = this._admin();
    if (!W) return `<div class="card"><h2>${ic("info", 18)}Winterfest machen</h2><div class="mut">Lade …</div></div>`;
    const jahr = new Date().getFullYear(), alt = W.jahr && W.jahr !== jahr, done = alt ? {} : W.done || {}, na = alt ? [] : W.na || [];
    const winterAn = !!(D.winter && D.winter.active);
    const S = W.schritte.filter((s) => !na.includes(s.id)), ok = S.filter((s) => done[s.id] || (s.id === "pause" && winterAn)).length;
    const next = S.find((s) => !(done[s.id] || (s.id === "pause" && winterAn)));
    const rows = W.schritte.map((s, i) => {
      const isNa = na.includes(s.id), isDone = !!done[s.id] || (s.id === "pause" && winterAn), cur = next && next.id === s.id;
      const extra = s.id === "pause" ? `<span class="mut sm">${winterAn ? "Winterpause ist an." : "Die Winterpause schaltest du unter Anlage › Zonen ein."}</span>` : "";
      return `<div class="gawf${isDone ? " ok" : ""}${cur ? " cur" : ""}${isNa ? " na" : ""}"><button class="gawfc" data-act="gaxwf" data-s="${s.id}" data-v="${isDone ? 0 : 1}" aria-pressed="${isDone}" aria-label="${esc(s.t)}"${adm && !isNa && s.id !== "pause" ? "" : " disabled"}>${isDone ? "✓" : cur ? "●" : i + 1}</button><div><span>${esc(s.t)}</span>${extra}</div>${adm && s.id !== "pause" ? `<button class="gawfn" data-act="gaxwfna" data-s="${s.id}" data-v="${isNa ? 0 : 1}">${isNa ? "doch nötig" : "trifft nicht zu"}</button>` : ""}</div>`;
    }).join("");
    const pct = S.length ? Math.round(100 * ok / S.length) : 0;
    return `<div class="card"><h2>${ic("info", 18)}Winterfest machen</h2><p class="mut sm" style="margin-top:0">Schritt für Schritt durch das Entleeren. Dein Stand wird gespeichert und gilt für ${jahr}.</p>
      <div class="gawfbar"><i style="width:${pct}%"></i></div><div class="mut sm" style="margin:4px 0 10px">${ok} von ${S.length} Schritten erledigt</div>${rows}
      ${adm ? `<div class="gabtns">${next && next.id !== "pause" ? `<button class="btn2 pri" data-act="gaxwf" data-s="${next.id}" data-v="1">Schritt ${W.schritte.findIndex((s) => s.id === next.id) + 1} erledigt</button>` : ""}<button class="btn2" data-act="gaxwfneu">Neu beginnen</button></div>` : ""}</div>`;
  }
  _gaWfAct(a, b) {
    if (!this._admin()) return;
    if (a === "gaxwfneu") { this._gaCall("garten_winterfest", { neu: true }, "Winterfest neu begonnen"); return; }
    if (a === "gaxwf") { this._gaCall("garten_winterfest", { schritt: b.dataset.s, erledigt: b.dataset.v === "1" }, b.dataset.v === "1" ? "Erledigt" : "Zurückgenommen"); return; }
    if (a === "gaxwfna") this._gaCall("garten_winterfest", { schritt: b.dataset.s, na: b.dataset.v === "1" }, b.dataset.v === "1" ? "Trifft nicht zu" : "Wieder in der Liste");
  }
