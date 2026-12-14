  /* ================= Modul 10 · Unterzonen und Regenwasser zuerst (Build 38) ================= */
  /* Auswahl „Teil von“ im Baukasten: nur Hauptzonen, nie sich selbst; eine Zone mit Unterzonen kann selbst keine sein */
  _gaUzSel(d, z) {
    const kinder = d.zonen.some((x) => x.teil_von === z.id);
    const opts = d.zonen.filter((x) => x.id !== z.id && !x.teil_von);
    if (kinder) return `<span class="mut sm" style="grid-column:2/4">Hauptzone mit ${d.zonen.filter((x) => x.teil_von === z.id).length} Unterzone(n)</span>`;
    return `<select data-f="gaxkzteil" data-z="${esc(z.id)}" aria-label="Teil von" style="grid-column:2/4"><option value="">eigenständige Zone</option>${opts.map((x) => `<option value="${esc(x.id)}"${z.teil_von === x.id ? " selected" : ""}>Unterzone von ${esc(x.name)}</option>`).join("")}</select>`;
  }
  _gaUzKinder(g, z) { return (g.zonen || []).filter((x) => x.teil_von === z.id); }
  /* Block in der Zonenkarte einer Hauptzone: Unterzonen, Ablauf nacheinander, Start der Gruppe */
  _gaUzBlock(g, z) {
    const kids = this._gaUzKinder(g, z); if (!kids.length) return "";
    const alt = kids.map((k) => ({ k, a: this._gaKAlt(k) }));
    const dauer = alt.map(({ a }) => (a && a.plan && a.plan.min) || (a ? Math.min(10, a.max_min) : 0));
    const sum = dauer.reduce((x, y) => x + y, 0) || 1, cols = ["#2fbf71", "#2f9bff", "#1f9bb3", "#a78bfa", "#e0a82e"];
    let x = 0;
    const bars = alt.map(({ k }, i) => { const w = dauer[i] / sum * 100, el = `<div class="gauzb" style="left:${x}%;width:${w}%;top:${4 + (i % 3) * 16}px;background:${cols[i % cols.length]}" title="${esc(k.name)}: ${dauer[i]} min">${esc(k.name)}</div>`; x += w; return el; }).join("");
    const ok = alt.every(({ a }) => a), adm = this._admin(), steu = !!(g.garten || {}).steuerung;
    const btn = adm && steu && ok ? `<button class="btn2 pri" data-act="gaxuzstart" data-z="${esc(alt.map(({ a }) => a.id).join(","))}" data-m="${dauer.join(",")}">Alle nacheinander (${sum} min)</button>` : adm && !ok ? `<span class="mut sm">Allen Unterzonen ein Ventil geben, dann lassen sie sich zusammen starten.</span>` : adm && !steu ? `<span class="mut sm">Zusammen starten geht, sobald die neue Steuerung an ist.</span>` : "";
    return `<div class="gauz"><b>Unterzonen</b><div class="gauzl">${alt.map(({ k, a }, i) => `<span class="gachip" style="--c:${cols[i % cols.length]}"><i></i>${esc(k.name)} · ${dauer[i] ? dauer[i] + " min" : "ohne Ventil"}</span>`).join("")}</div><div class="gauzt" style="height:${8 + Math.min(3, alt.length) * 16}px">${bars}</div><div class="mut sm">Nacheinander, jede mit eigenem Ventil und eigener Dauer. Die Hauptzone ist die Summe.</div>${btn}</div>`;
  }
  _gaUzAct(a, b) {
    if (a !== "gaxuzstart" || !this._admin()) return;
    const zids = String(b.dataset.z || "").split(",").filter(Boolean), m = String(b.dataset.m || "").split(",").map(Number);
    this._gaCall("garten_gruppe", { zids, minutes: m }, (r) => `${r.zones.length} Unterzonen nacheinander, zusammen ${r.total} min`);
  }
  /* Karte „Regenwasser zuerst“ unter Anlage › Zonen */
  _gaRegen() {
    const D = this._gaD || {}, R0 = D.regen; if (!R0 || !this._admin()) return "";
    const R = this._gaRgF || R0, st = this._hass.states;
    const nm = (e) => { const x = st[e]; return (x && x.attributes && x.attributes.friendly_name) || e; };
    const used = new Set((D.zones || []).map((z) => z.entity).concat([(D.pump || {}).entity]).filter(Boolean));
    const sens = Object.keys(st).filter((e) => /^(sensor|input_number)\./.test(e)).filter((e) => { const u = ((st[e].attributes || {}).unit_of_measurement || ""); return u === "%" || /zistern|tank|fuell|level/i.test(e); }).sort();
    const vent = Object.keys(st).filter((e) => /^(switch|valve|input_boolean)\./.test(e) && !used.has(e)).sort();
    const opt = (list, cur, leer) => `<option value="">${leer}</option>` + list.concat(cur && !list.includes(cur) ? [cur] : []).map((e) => `<option value="${esc(e)}"${e === cur ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
    const lv = typeof R0.level === "number" ? Math.round(R0.level) : null;
    const status = R0.on ? (R0.block ? `<div class="gahyr wn"><i>!</i><span><b>${esc(R0.block)}.</b> Die Bewässerung ist gesperrt, bis das Ventil zurückmeldet.</span></div>` : `<div class="gahyr ok"><i>✓</i><span>${lv != null ? `Zisterne ${lv} %: ` : ""}${R0.mode === "netz" ? "Es läuft Trinkwasser." : "Es läuft Regenwasser."} Unter ${R0.unter} % wird auf Trinkwasser umgeschaltet, über ${R0.ueber} % zurück.</span></div>`) : `<div class="mut sm">Aus. Ohne Umschaltung nimmt die Anlage das Wasser, das gerade am Ventil anliegt.</div>`;
    return `<div class="card gazform"><h2>${ic("drop", 18)}Regenwasser zuerst</h2><div class="mut sm">Die Anlage nimmt zuerst Wasser aus der Zisterne und schaltet erst bei niedrigem Stand auf Trinkwasser. Das Umschaltventil muss zurückmelden, sonst stoppt die Bewässerung, und du bekommst eine Meldung.</div>${status}
      <label>Füllstand der Zisterne (Prozent)<select data-f="gaxrg" data-k="sensor">${opt(sens, R.sensor, "Sensor wählen …")}</select></label>
      <label>Umschaltventil<select data-f="gaxrg" data-k="ventil">${opt(vent, R.ventil, "Ventil oder Schalter wählen …")}</select></label>
      <label>Trinkwasser fließt, wenn das Ventil<select data-f="gaxrg" data-k="netz"><option value="an"${R.netz === "an" ? " selected" : ""}>an ist</option><option value="aus"${R.netz === "aus" ? " selected" : ""}>aus ist</option></select></label>
      <label>Auf Trinkwasser unter (Prozent)<input data-f="gaxrg" data-k="unter" type="number" min="5" max="60" value="${R.unter}"></label>
      <label>Zurück auf Regenwasser über (Prozent)<input data-f="gaxrg" data-k="ueber" type="number" min="10" max="95" value="${R.ueber}"></label>
      <label class="gachk"><input data-f="gaxrg" data-k="on" type="checkbox"${R.on ? " checked" : ""}> Regenwasser zuerst einschalten</label>
      <div class="gabtns"><button class="btn2 pri" data-act="gaxrgsave"${this._gaRgF ? "" : " disabled"}>Speichern</button>${this._gaRgF ? `<button class="btn2" data-act="gaxrgreset">Verwerfen</button>` : ""}</div></div>`;
  }
  _gaRgChange(t) {
    if (t.dataset.f !== "gaxrg") return false;
    const R0 = (this._gaD || {}).regen || {}, k = t.dataset.k;
    const F = { on: R0.on, sensor: R0.sensor, ventil: R0.ventil, unter: R0.unter, ueber: R0.ueber, netz: R0.netz, ...(this._gaRgF || {}) };
    F[k] = k === "on" ? !!t.checked : (k === "unter" || k === "ueber") ? +t.value : t.value;
    this._gaRgF = F; this._render();
    return true;
  }
  _gaRgAct(a) {
    if (a === "gaxrgreset") { this._gaRgF = null; this._render(); return; }
    if (a === "gaxrgsave" && this._gaRgF) { const F = this._gaRgF; this._gaRgF = null; this._gaCall("garten_opts", { regen: F }, F.on ? "Regenwasser zuerst ist an" : "Regenwasser zuerst gespeichert"); }
  }
