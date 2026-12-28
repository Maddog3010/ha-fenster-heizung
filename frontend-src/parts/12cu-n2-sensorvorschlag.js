  /* ================= next2 N5.4: Einrichtung I – Sensor-Vorschläge je Rolle =================
     Zu jeder Rolle (Solar, Netz, Haus, Batterie, Ladestand, Außentemperatur, Wind) gibt es einen Steckbrief aus Einheit,
     Geräteklasse, Name und bekannten Integrationen. Daraus entsteht je Auswahlfeld ein Vorschlag mit Sicherheit:
     „sicher“ (ein klarer Treffer), „zwei Kandidaten“ (zwei liegen gleichauf) oder „bitte prüfen“ (nichts passt eindeutig). */
  static N2_SV = {
    pv: { t: "Solar-Leistung", unit: /^k?W$/, dc: ["power"], name: /solar|pv\b|pv_|photovolt|erzeug|wechselrichter|inverter|dach|generat/i, plat: /fronius|solaredge|sma|kostal|huawei|enphase|growatt|goodwe|victron|solax|sungrow|apsystems|hoymiles|opendtu|ahoy|envertech|sofar|solis/i, not: /energie|ertrag|tages|gesamt|total|today|yield|netz|grid|batter|akku|speicher|prognose|forecast/i },
    pv2: { t: "Zweite Solaranlage", unit: /^k?W$/, dc: ["power"], name: /balkon|zweite|mini|bkw|garage|carport|hoymiles|opendtu|ahoy/i, plat: /hoymiles|opendtu|ahoy|apsystems|envertech/i, not: /energie|ertrag|tages|gesamt|total|today|yield|netz|grid|batter|akku|speicher|prognose|forecast/i },
    grid: { t: "Netz-Sensor", unit: /^k?W$/, dc: ["power"], name: /netz|grid|zähler|zaehler|smart.?meter|bezug|einspeis|meter|\bp1\b|import|export/i, plat: /tibber|shelly|tasmota|iometer|discovergy|homewizard|dsmr|ebz|easymeter|tibber|sma|kostal|fronius|growatt/i, not: /pv|solar|batter|akku|speicher|haus|house|wallbox|auto/i },
    house: { t: "Hausverbrauch", unit: /^k?W$/, dc: ["power"], name: /haus|verbrauch|house|load|consum|gesamt/i, plat: /shelly|sma|tibber|kostal/i, not: /pv|solar|netz|grid|batter|akku|wallbox|auto|prognose|pump|pool|plug|steckdose|wasch|trockn|spül|spuel|kühl|kuehl|gefrier|herd|ofen|heute|today|\btag\b/i },
    bat: { t: "Batterie-Leistung", unit: /^k?W$/, dc: ["power"], name: /batter|akku|speicher|zendure|powerwall|sonnen|byd|e3dc|hyper|storage|victron/i, plat: /zendure|sonnen|e3dc|victron|byd|solax|huawei|powerwall|growatt|sma/i, not: /ladestand|soc|energie|pv|solar|netz|grid|auto|fahrzeug|wallbox/i },
    soc: { t: "Batterie-Ladestand", unit: /^%$/, dc: ["battery"], name: /soc|ladestand|state.?of.?charge|batter|akku|speicher/i, plat: /zendure|sonnen|e3dc|victron|byd|solax|huawei|powerwall|growatt|sma/i, not: /auto|fahrzeug|handy|phone|tesla|melder|fenster|tür|tuer|schloss|sensor.*batterie.*(melder|fenster)|thermostat|fernbedienung|tablet|ipad|iphone/i },
    outdoor: { t: "Außentemperatur", unit: /°[CF]/, dc: ["temperature"], name: /außen|aussen|outdoor|outside|draußen|draussen|garten|terrasse|balkon|wetterstation|ecowitt|netatmo/i, plat: /ecowitt|netatmo|ambient|weatherflow|tempest|buienradar|dwd|met|openweather|shelly|zigbee|mqtt/i, not: /wohnzimmer|bad|schlaf|kinder|büro|buero|keller|küche|kueche|flur|raum|room|heiz|vorlauf|rücklauf|ruecklauf|boiler|wasser|pool|kühl|kuehl|gefrier|cpu|server|taupunkt|gefühlt|feels|dew/i },
    wind: { t: "Wind", unit: /^(km\/h|m\/s|mph|kn)$/i, dc: ["wind_speed"], name: /wind|böe|boe|gust|sturm/i, plat: /ecowitt|netatmo|ambient|weatherflow|tempest|buienradar|dwd|openweather/i, not: /richtung|direction|bearing|grad/i },
  };
  /* Rolle eines Auswahlfeldes aus seiner Kennung („Feld|data-k=…“) */
  _n2SvRolle(pid) {
    const f = String(pid || "").split("|")[0], k = (/data-k="([^"]*)"/.exec(pid) || [])[1] || "";
    if (f === "enent") return { pv: "pv", pv2: "pv2", grid: "grid", house: "house", bat: "bat", bchg: "bat", bdis: "bat" }[k] || "";
    if (f === "enbat") return k === "soc" ? "soc" : k ? "bat" : "";
    if (f === "wzv") return k === "outdoor" ? "outdoor" : k === "pv.sensor" ? "grid" : k === "pv.soc_sensor" ? "soc" : "";
    if (f === "wxsselout") return "outdoor";
    if (f === "wxsselwind") return "wind";
    return "";
  }
  /* Zusatzpunkte aus dem Steckbrief: Einheit, Geräteklasse, Name, bekannte Integration; Abzüge für Unpassendes */
  _n2SvPunkte(e, rolle) {
    const R = this.constructor.N2_SV[rolle], st = this._hass.states[e], a = (st && st.attributes) || {}, A = this._pkArea(e), nm = `${this._wzName(e)} ${e} ${A.devName}`, why = [];
    if (!R) return { p: 0, why, fit: false };
    let p = 0;
    const u = a.unit_of_measurement || "", dc = a.device_class || "";
    if (R.unit.test(u)) { p += 14; why.push(`Einheit ${u}`); } else p -= 30;
    if (R.dc.includes(dc)) { p += 10; why.push(`Geräteklasse ${dc}`); }
    if (R.name.test(nm)) { p += 22; why.push("Name passt"); }
    if (R.plat.test(`${A.plat} ${A.man}`)) { p += 10; why.push(`Integration ${(A.plat || A.man).replace(/_/g, " ")}`); }
    if (R.not.test(nm)) { p -= 24; why.push("Name klingt nach etwas anderem"); }
    return { p, why, fit: R.name.test(nm) && !R.not.test(nm) || R.plat.test(`${A.plat} ${A.man}`) && !R.not.test(nm) };
  }
  /* Sicherheit aus den sortierten Treffern: sicher / zwei Kandidaten / bitte prüfen */
  _n2SvStufe(sc) {
    const a = sc[0], b = sc[1];
    if (!a || a.s < 55) return "pruefen";
    if (b && a.s >= 70 && b.s >= 70 && a.s - b.s <= 10) return "zwei";
    if (a.s >= 75 && (!b || a.s - b.s >= 15)) return "sicher";
    return "pruefen";
  }
  _n2SvListe(pid, opts, cur) {
    const rolle = this._n2SvRolle(pid);
    if (!rolle) return null;
    const ctx = this._pkCtx(), sc = [...new Set(opts)].map((e) => this._pkScore(e, null, ctx, cur, rolle)).sort((a, b) => b.s - a.s || this._wzName(a.e).localeCompare(this._wzName(b.e), "de"));
    return { rolle, sc, stufe: this._n2SvStufe(sc) };
  }
  /* Zeile unter einem noch leeren Auswahlfeld: Vorschlag mit Sicherheit und Knopf „Übernehmen“ */
  _n2SvZeile(pid, opts, cur) {
    if (cur) return "";
    const v = this._n2SvListe(pid, opts, cur);
    if (!v || !v.sc.length || v.sc[0].s < 55 || !v.sc[0].fit) return "";
    const L = { sicher: ["sicher", "Sicher"], zwei: ["zwei", "Zwei Kandidaten"], pruefen: ["pruefen", "Bitte prüfen"] }[v.stufe], pick = (x, pri) => `<button class="btn2 ${pri ? "pri" : ""}" data-act="pkpick" data-pid="${esc(pid)}" data-v="${esc(x.e)}">${v.stufe === "zwei" ? esc(this._wzName(x.e)) : "Übernehmen"}</button>`;
    const x = v.sc[0], y = v.sc[1];
    return `<div class="n2sv ${L[0]}" role="group" aria-label="Vorschlag"><span class="n2svb">${L[1]}</span><span class="n2svt">${v.stufe === "zwei" ? `<b>Welcher passt?</b><small>Beide sehen passend aus – nimm den, der misst, was du meinst</small>` : `<b>${esc(this._wzName(x.e))}</b><small>${esc(x.why.slice(0, 3).join(" · "))}</small>`}</span>${v.stufe === "zwei" ? `<span class="n2svw">${pick(x, true)}${pick(y, false)}</span>` : pick(x, v.stufe === "sicher")}</div>`;
  }
