  /* Elektroauto & Wallbox (Beta) */
  _evState() { const s = this._mdState(); return s.ev || (s.ev = { brand: "", model: "", body: "limousine", color: "blue", ent: { soc: "", odo: "", range: "", plug: "", power: "", charging: "" } }); }
  _evNum(eid) { const st = eid && this._hass.states[eid]; if (!st) return null; const v = parseFloat(String(st.state).replace(",", ".")); return isFinite(v) ? (st.attributes.unit_of_measurement === "kW" ? v * 1000 : v) : null; }
  /* v0.6: jedes Fahrzeug hat eigene Sensoren und ein eigenes Aussehen. Es gilt das an der Karte erkannte Fahrzeug,
     sonst das Fahrzeug ohne Karte, sonst das einzige. Stecker und Ladeleistung kommen von der Wallbox. */
  _evVeh() { const sn = this._wbSnap(), vs = sn.cfg.vehicles || []; return vs.find((x) => x.id === sn.veh) || vs.find((x) => x.id === sn.cfg.defVeh) || (vs.length === 1 ? vs[0] : null) || vs[0] || null; }
  _evLook(v) { v = v === undefined ? this._evVeh() : v; const L = this._evState(); return v ? { brand: v.brand || "", model: v.model || "", body: v.body || "limousine", color: v.color || "blue", name: v.name } : { brand: L.brand, model: L.model, body: L.body, color: L.color, name: "" }; }
  _evTitle(v) { const L = this._evLook(v); return v || (v === undefined && this._evVeh()) ? (L.name || "Fahrzeug") : ([L.brand === "Andere" ? "" : L.brand, L.model].filter(Boolean).join(" ") || "Fahrzeug & Wallbox"); }
  _evThumb(x, w = 96) { const L = this._evLook(x); return `<svg viewBox="282 96 428 164" width="${w}" height="${Math.round(w * 0.383)}" aria-hidden="true">${this._evCarHD(L.body, L.color, { uid: "t" + x.id, port: false }).svg}</svg>`; }
  _evData() {
    const v = this._evVeh(), L = this._evState().ent, E = { ...L, ...(v ? { soc: (v.ent || {}).soc, odo: (v.ent || {}).odo, range: (v.ent || {}).range } : {}) }, st = this._hass.states, S = (e) => (e && st[e] ? String(st[e].state).toLowerCase() : "");
    const sn = this._wbSnap(), wb = this._wbOn() && sn.ok ? sn.info : null;
    const est = v && !E.soc && (sn.est || {})[v.id] ? sn.est[v.id] : null;
    const power = wb && wb.power != null ? wb.power : E.power ? this._evNum(E.power) : null, soc = est ? est.soc : this._evNum(E.soc), odo = this._evNum(E.odo), range = this._evNum(E.range);
    if (wb && wb.car != null) /* die verbundene Wallbox hat Vorrang vor den alten Sensoren, die oft nachhängen */ return { soc, est, odo, range, power, charging: wb.car === 2, plugged: [2, 3, 4].includes(wb.car), any: true, veh: v };
    const ON = /^(on|true|yes|connected|plugged|plugged_in|ev_connected|vehicle_connected|charging|ready|waiting|complete|finished|preparing|suspended)/, OFF = /^(off|false|no|disconnected|unplugged|not_connected|available|unavailable|unknown|none)/;
    const chg = E.charging ? ON.test(S(E.charging)) && !OFF.test(S(E.charging)) : power != null && power >= 100;
    const plug = E.plug ? ON.test(S(E.plug)) && !OFF.test(S(E.plug)) : chg;
    return { soc, est, odo, range, power, charging: plug && chg, plugged: plug || chg, any: Object.values(E).some(Boolean) || !!v || this._wbOn(), veh: v };
  }
