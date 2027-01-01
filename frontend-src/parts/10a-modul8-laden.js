  _wbxParts() {
    const sn = this._wbSnap(), c = sn.cfg, q = sn.quick && sn.quick.k, adm = this._admin(), Q = [["h1", "1 Stunde voll"], ["goal", "Bis zum Ziel voll"], ["sun", "Heute nur Sonne"]];
    const min = sn.quick && sn.quick.until ? Math.max(1, Math.ceil((sn.quick.until * 1000 - Date.now()) / 6e4)) : 0;
    return {
      quick: `        <div class="mut sm" style="margin:0 0 6px">Einmalig, ohne den Modus oder die Planung zu ändern. Endet von selbst, beim Abstecken oder mit „Stopp“.</div>
        ${q ? `<div class="otr"><span class="oav" style="width:36px;height:36px;background:#2dd4bf">${ic("energy", 18)}</span><div class="opi"><b>Schnellstart läuft: ${esc(Q.find((x) => x[0] === q)[1])}</b><small>${q === "h1" ? `Noch ${min} Minuten.` : q === "goal" ? "Bis zum Ladelimit oder zum Abstecken." : "Bis Mitternacht, nur mit Überschuss."}</small></div><button class="btn2 dng" data-act="wbxq" data-k="" style="flex:none">Stopp</button></div>` : `<div class="gschips">${Q.map(([k, l]) => `<button class="gsch" data-act="wbxq" data-k="${k}" ${adm && c.enabled ? "" : "disabled"}>${l}</button>`).join("")}</div>${c.enabled ? "" : `<div class="mut sm" style="margin-top:6px">Schalte zuerst die Laderegelung ein.</div>`}`}` };
  }
  /* Hinweise mit Sprung zur Lösung (Statusleiste und Satz-Zeile der neuen Optik) */
  _wbHints() {
    const s = this._wbSnap(), c = s.cfg, w = s.want || {}, who = s.who;
    const veh = who && who.kind === "vehicle" ? c.vehicles.find((x) => x.name === who.name) : null;
    const em = who ? (veh ? veh.mode : who.kind === "guest" ? c.guest.mode : c.mode) : c.mode;
    const N = [];
    if (!s.ok) N.push([`Keine Verbindung zur Wallbox${s.error ? " (" + esc(s.error) + ")" : ""}. Prüfe Strom und WLAN der Wallbox.`, "wb", "Verbindung prüfen"]);
    else if (c.enabled && s.hold > 0) N.push([`Du hast die Wallbox von Hand umgestellt. Die Regelung pausiert noch ${Math.ceil(s.hold / 60)} Min. und regelt dann wieder.`]);
    if (s.ok && c.enabled && !s.hold && w.state === "gesperrt") N.push(["Die Regelung wartet auf eine Karte. Lege die Karte an der Wallbox an.", "box", "Karten ansehen"]);
    if (s.ok && c.enabled && s.lock_open) N.push([`„Nur mit Karte“ ist an, aber die go-e lädt auch ohne Karte (Zugangskontrolle „Offen“ in der go-e-App). Strom &amp; Wärme regelt deshalb trotzdem${who ? ` wie „${esc(who.name)}“ mit Limit ${who.limit} %` : ""}. Damit wirklich nur mit Karte geladen wird, stelle die Zugangskontrolle auf „Authentifizierung erforderlich“.`, "box", "Karten ansehen"]);
    if (s.ok && c.enabled && !s.hold && w.state && w.state !== "gesperrt" && w.surplus_w == null && (em === "pv" || em === "minpv")) N.push(["Es fehlt ein Netz-Sensor für den Überschuss (Einstellungen → Haus → Energiequellen). Ohne ihn wird nicht mit Sonne geladen."]);
    return N;
  }
  /* Einrichtungs-Check im Register Einstellungen */
  _wbCheck() {
    this._wbFcLoad(); this._tbLoad(); this._ocLoad();
    const s = this._wbSnap(), c = s.cfg, i = s.info, w = s.want || {}, F = this._wbFcD && this._wbFcD.data, AN = this._anbieter().jetzt, cards = (i && i.cards) || [];
    const noCard = c.vehicles.filter((x) => !x.ids.length);
    const R = [
      [s.ok ? "ok" : "bad", "Wallbox verbunden", s.ok ? `${esc(this._wbName())} antwortet${i.ctrl === false ? ", aber ohne Schalter: nur Anzeige" : ""}.` : "Keine Antwort von der Wallbox.", "wb", "Prüfen"],
      [s.soc != null ? "ok" : "warn", "Ladestand-Sensor des Fahrzeugs", s.soc != null ? `Ladestand ${num(s.soc, 0)} %.` : "Ohne ihn gibt es keine Planung und kein Ladelimit.", "veh", "Wählen"],
      [!c.enabled || !w.state ? "opt" : w.surplus_w != null ? "ok" : "warn", "Netz-Sensor für den Überschuss", !c.enabled || !w.state ? "Wird geprüft, sobald die Regelung läuft." : w.surplus_w != null ? `Überschuss ${wfmt(w.surplus_w)}.` : "Fehlt unter Einstellungen → Haus → Energiequellen."],
      [c.vehicles.length ? "ok" : "warn", "Fahrzeug angelegt", c.vehicles.length ? c.vehicles.map((x) => esc(x.name)).join(", ") : "Lege ein Fahrzeug an, damit Modus und Limit pro Fahrzeug gelten.", "veh", "Anlegen"],
      this._wbNoCard(c) ? [c.defVeh ? "ok" : c.vehicles.length ? "warn" : "opt", "Fahrzeug an dieser Wallbox", c.defVeh ? `${esc((c.vehicles.find((x) => x.id === c.defVeh) || {}).name || "")} ist fest zugeordnet.` : c.vehicles.length ? "Die Wallbox meldet keine Karten. Wähle das Fahrzeug, das hier lädt." : "Zuerst ein Fahrzeug anlegen.", "veh", "Wählen"] : [!c.vehicles.length ? "opt" : !cards.length ? "warn" : noCard.length ? "warn" : "ok", "Karten zugeordnet", !c.vehicles.length ? "Zuerst ein Fahrzeug anlegen." : !cards.length ? "In der go-e-App sind noch keine RFID-Karten angelegt." : noCard.length ? `${noCard.map((x) => esc(x.name)).join(", ")} ${noCard.length === 1 ? "hat" : "haben"} noch keine Karte.` : "Jedes Fahrzeug hat mindestens eine Karte.", "veh", "Zuordnen"],
      /* Build 10: Befehle, veralteter Ladestand, Hausanschluss-Schutz und Datenprüfung */
      ...(s.cmd ? [[!s.ok ? "opt" : s.cmd.pend || s.cmd.fail ? "warn" : s.cmd.ok ? "ok" : "opt", "Befehle an die Wallbox", s.cmd.pend ? "Ein Befehl kommt gerade nicht an. Es wird weiter gesendet." : s.cmd.fail ? `Heute ${s.cmd.fail} ${s.cmd.fail === 1 ? "Befehl" : "Befehle"} nicht angekommen, ${s.cmd.ok} übernommen.` : s.cmd.ok ? `Heute ${s.cmd.ok} ${s.cmd.ok === 1 ? "Befehl" : "Befehle"} übernommen${s.cmd.last && s.cmd.last.ok ? `, zuletzt nach ${num(s.cmd.last.s, 0)} s` : ""}.` : "Heute noch kein Befehl nötig."]] : []),
      ...Object.entries(s.socEst || {}).map(([vid, e]) => ["warn", `Ladestand ${esc((c.vehicles.find((x) => x.id === vid) || {}).name || "")} veraltet`, `Letzter Wert ${num(e.sensor, 0)} % vor ${num(e.min, 0)} Min. Seither ${num(e.kwh, 1)} kWh geladen, Schätzung ${num(e.soc, 0)} % – sie gilt für das Ladelimit.`]),
      [c.guard && c.guard.on ? "ok" : "opt", "Hausanschluss-Schutz (optional)", c.guard && c.guard.on ? `An: höchstens ${c.guard.maxA} A je Phase für Haus und Wallbox zusammen.` : "Empfohlen bei 11- oder 22-kW-Wallboxen: drosselt die Wallbox, bevor die Hauptsicherung auslöst.", "grd", "Einrichten"],
      ...(s.check && s.check.t ? [[s.check.ok ? "ok" : "warn", "Datenprüfung der Ladestatistik", s.check.ok ? (s.check.fixed ? `Beim Start ${s.check.fixed} Fahrzeug-Werte an die Ladungen angeglichen.` : "Beim Start geprüft, ohne Befund.") : "Die Prüfung beim Start ist fehlgeschlagen. Details im Protokoll von Home Assistant."]] : []),
      [AN ? "ok" : "opt", "Strompreis (optional)", AN ? `${AN.n} ist verbunden.` : "Für die Planung nach Preis: Tibber oder Octopus Energy unter Einstellungen → Integrationen verbinden oder einen Preis-Sensor in Modul 1 wählen."],
      [F && F.fs && F.fs.found ? "ok" : "opt", "PV-Prognose (optional)", F && F.fs && F.fs.found ? (F.fs.m16 ? "Kommt aus Modul 16 (Solar-Prognose)." : "Forecast.Solar wurde erkannt.") : "Für die Planung nach Sonne: Modul 16 einschalten oder Forecast.Solar in Home Assistant einrichten."],
    ];
    const need = R.filter((r) => r[0] !== "opt"), done = need.filter((r) => r[0] === "ok").length, all = need.length && done === need.length;
    const ico = { ok: ["check", "#2dd4bf"], warn: ["info", "#f59e0b"], bad: ["info", "#f87171"], opt: ["minus", "#64748b"] };
    return `<div class="card ocard"><h2>${ic("check", 18)}Einrichtung<span class="mut sm" style="margin-left:auto;font-weight:500">${all ? "Alles bereit" : `${done} von ${need.length} erledigt`}</span></h2>
      <div class="gsbar" role="progressbar" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${need.length}"><i style="width:${need.length ? done / need.length * 100 : 0}%;background:${all ? "#2dd4bf" : "#f59e0b"}"></i></div>
      ${R.map((r) => `<div class="wck"><span class="wcki" style="color:${ico[r[0]][1]}">${ic(ico[r[0]][0], 16)}</span><span class="wckt"><b>${r[1]}</b><small class="mut">${r[2]}</small></span>${r[0] !== "ok" && r[3] && this._admin() ? `<button class="lnk" data-act="wbgo" data-k="${r[3]}">${r[4]}</button>` : ""}</div>`).join("")}</div>`;
  }
  _wbxAct(a, b) {
    const k = b.dataset.k;
    if (a === "wbxq") { this._hass.callWS({ type: "fenster_heizung/wb_quick", kind: k || "" }).then((r) => { this._wbD = { snap: this._wbSaveT ? { ...r, cfg: this._wbSnap().cfg } : r, ts: Date.now() }; this._render(); if (k === "clear") this._toast(r.cfg && r.cfg.alarm ? "Ein Melder löst noch aus. Entwarnung geht erst danach." : "Die Wallbox regelt wieder"); }).catch(() => this._toast(k === "clear" ? "Entwarnung kam nicht an" : "Schnellstart konnte nicht gestartet werden")); return; }
    if (a === "wbcsv") return this._wbCsv();
    this._render();
  }
  _wbCsv() {
    const D = (this._wbStD && this._wbStD.data) || {}, days = D.sdays || D.days || [];
    if (!days.length) return this._toast("Noch keine Ladungen zum Exportieren");
    const f = (v, n) => String(Number(v || 0).toFixed(n)).replace(".", ","), rows = [["Datum", "Sonne kWh", "Netz kWh", "Gesamt kWh", "Kosten EUR", "Kosten ohne Sonne EUR", "Kilometer"]];
    days.forEach((r) => rows.push([r.d, f(r.pv, 2), f(r.grid, 2), f(r.pv + r.grid, 2), f(r.cost, 2), f(r.full, 2), f(r.km, 1)]));
    rows.push([]); rows.push(["Ladevorgänge"]); rows.push(["Start", "Dauer Minuten", "Fahrzeug", "kWh", "davon Sonne kWh", "Kosten EUR"]);
    (D.sessions || []).forEach((x) => rows.push([x.start, f(x.min, 0), x.veh, f(x.kwh, 2), f(x.pv, 2), f(x.cost, 2)]));
    const csv = "\ufeff" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    try { const u = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), el = document.createElement("a"); el.href = u; el.download = "ladestatistik.csv"; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); this._toast("Ladestatistik exportiert"); }
    catch (e) { this._toast("Export nicht möglich"); }
  }
