  /* Build 7: Pumpe, Wassermelder, Wasserpreis und Warnschwelle (Karte „Anlage“ im Reiter Zeitplan) */
  _gaAnDraft() {
    const D = this._gaD || {};
    if (!this._gaAn) this._gaAn = { pump: { ...(D.pump || { entity: "", lead: 5, lag: 2, power: "" }) }, melder: [...(D.melder || [])], water: { ...(D.water || { price: 0, sewer: 0 }) }, warn: D.warn != null ? D.warn : 800 };
    return this._gaAn;
  }
  _gaEur(v) { return `${(+v || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`; }
  _gaAnlage() {
    const D = this._gaD || {}, A = this._gaAnDraft(), st = this._hass.states;
    const zoneEnt = new Set((D.zones || []).map((z) => z.entity));
    const ids = (pre) => Object.keys(st).filter((e) => pre.some((p) => e.startsWith(p))).sort();
    const opt = (list, cur, none) => `<option value="">${none}</option>` + list.map((e) => `<option value="${esc(e)}"${e === cur ? " selected" : ""}>${esc((st[e] && st[e].attributes && st[e].attributes.friendly_name) || e)}</option>`).join("");
    const pumps = ids(["switch.", "valve.", "input_boolean."]).filter((e) => !zoneEnt.has(e));
    const watts = ids(["sensor."]).filter((e) => { const a = st[e].attributes || {}; return a.device_class === "power" || a.unit_of_measurement === "W"; });
    const wet = ids(["binary_sensor."]).filter((e) => { const dc = (st[e].attributes || {}).device_class; return dc === "moisture" || A.melder.includes(e); });
    const ml = wet.length ? wet.map((e) => `<label class="gachk"><input data-f="gaxanm" data-e="${esc(e)}" type="checkbox"${A.melder.includes(e) ? " checked" : ""}> ${esc((st[e].attributes || {}).friendly_name || e)}</label>`).join("") : `<div class="mut sm">Keine Feuchte-Melder gefunden (Binär-Sensoren mit Geräteklasse „Feuchtigkeit“).</div>`;
    const ws = D.water_src;
    const wprice = ws != null ? `<div class="mut sm">Der Wasserpreis kommt aus Modul 20 (${ws} ct je m³). Dein eigener Wert gilt nur, wenn dort nichts steht.</div>` : "";
    return `<div class="card gazform"><h2>${ic("drop", 18)}Anlage</h2>
      <label>Pumpe oder Hauptventil für alle Zonen (optional)<select data-f="gaxanp">${opt(pumps, A.pump.entity, "keine")}</select></label>
      ${A.pump.entity ? `<label>Vorlauf: Pumpe läuft schon, bevor das Ventil öffnet (Sekunden)<input data-f="gaxanl" data-k="lead" type="number" min="0" max="60" value="${esc(String(A.pump.lead))}"></label>
      <label>Nachlauf: Pumpe läuft nach dem letzten Ventil weiter (Sekunden)<input data-f="gaxanl" data-k="lag" type="number" min="0" max="60" value="${esc(String(A.pump.lag))}"></label>
      <label>Leistungs-Sensor der Pumpe (optional, für die Stromkosten)<select data-f="gaxanw">${opt(watts, A.pump.power, "keiner")}</select></label>` : ""}
      <div class="gafld"><b>Wassermelder (Not-Aus)</b>${ml}<div class="mut sm">Meldet einer Wasser, schließen alle Ventile und die Pumpe. Zeitplan und Handläufe bleiben gesperrt, bis der Melder trocken ist und 5 Minuten Ruhe sind.</div></div>
      <label>Wasserpreis in Euro je m³ (0 = keine Wasserkosten)<input data-f="gaxanwp" data-k="price" type="number" min="0" max="50" step="0.01" value="${esc(String(A.water.price))}"></label>
      <label>Abwassergebühr in Euro je m³ (nur wenn sie auf das Gartenwasser anfällt, sonst 0)<input data-f="gaxanwp" data-k="sewer" type="number" min="0" max="50" step="0.01" value="${esc(String(A.water.sewer))}"></label>${wprice}
      <label>Warnung bei Tagesverbrauch über (Liter, 0 = aus)<input data-f="gaxanwarn" type="number" min="0" max="100000" step="50" value="${esc(String(A.warn))}"></label>
      <div class="gabtns"><button class="btn2 pri" data-act="gaxansave"${this._gaBusy ? " disabled" : ""}>Speichern</button></div></div>`;
  }
  _gaAnChange(f, t) {
    const A = this._gaAnDraft();
    if (f === "gaxanp") { A.pump.entity = t.value; if (!t.value) A.pump.power = ""; this._render(); }
    else if (f === "gaxanl") A.pump[t.dataset.k] = parseInt(t.value, 10) || 0;
    else if (f === "gaxanw") A.pump.power = t.value;
    else if (f === "gaxanm") { const e = t.dataset.e; A.melder = t.checked ? [...new Set([...A.melder, e])] : A.melder.filter((x) => x !== e); }
    else if (f === "gaxanwp") A.water[t.dataset.k] = parseFloat(t.value) || 0;
    else if (f === "gaxanwarn") A.warn = parseInt(t.value, 10) || 0;
    else return false;
    return true;
  }
  _gaAnAct(a) {
    if (a !== "gaxansave") return false;
    const A = this._gaAnDraft();
    this._gaCall("garten_opts", { pump: A.pump, melder: A.melder, water: A.water, warn: A.warn }, "Anlage gespeichert").then((ok) => { if (ok) this._gaAn = null; });
    return true;
  }
