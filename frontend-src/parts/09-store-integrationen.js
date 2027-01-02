  _wbDef() { return { ip: "", enabled: false, mode: "off", minA: 6, maxA: 16, ph: "auto", startW: 1400, onMin: 1, offMin: 3, limit: 80, plan: false, planSoc: 80, planTime: "07:00", planDays: "all", cap: 60, batOn: true, batSoc: 30, priceOn: false, priceMax: 18, priceLock: false, priceLockMax: 50, priceLockPlan: false, lock: false, reset: true, planOn: false, planStrat: "mix", planSrc: "auto", pvSrc: "auto", baseW: 400, baseAuto: true, selfLimit: false, vs: 2, defVeh: "", look: "new", batProtect: true, carFirst: false, dim: { on: false, ent: "", kw: 4.2 }, pdf: { ct: 30, name: "" }, wbx: { kind: "goe", plat: "", name: "", ent: {}, ph: 3 }, vehicles: [], guest: { mode: "off", limit: 80 }, guard: { on: false, maxA: 35 }, notify: { start: true, goal: true, plan: true, off: true, long: false, to: [] } }; }
  _wbSnap() { if (!this._wbD && FH_CACHE.wb) this._wbD = { ...FH_CACHE.wb, ts: 0 }; /* neu erzeugte Seite: sofort den letzten Stand zeigen, dann neu laden */
    const s = (this._wbD && this._wbD.snap) || {}; return { ...s, cfg: { ...this._wbDef(), ...(s.cfg || {}), ...(this._stDrP("ev") || {}) }, info: s.info || {}, want: s.want || {}, log: s.log || [], plan: s.plan || {} }; }
  _wb() { return this._wbSnap().cfg; }
  /* Ist eine Wallbox eingerichtet? go-e: IP-Adresse · andere Wallbox über Home Assistant: Schalter oder Ladestrom */
  _wbOn(c) { c = c || this._wb(); const w = c.wbx || {}; return w.kind === "ha" ? !!((w.ent || {}).switch || (w.ent || {}).current) : !!c.ip; }
  _wbHa(c) { c = c || this._wb(); return (c.wbx || {}).kind === "ha"; }
  _wbKeba(c) { c = c || this._wb(); return (c.wbx || {}).kind === "keba"; }
  /* Wallbox ohne go-e-Karten (Home Assistant oder KEBA): Fahrzeug fest zuordnen, Phasen fest */
  _wbNoCard(c) { return this._wbHa(c) || this._wbKeba(c); }
  _wbName() { const s = this._wbSnap(), c = s.cfg, i = s.info || {}; return this._wbHa(c) ? (c.wbx.name || i.type || "Wallbox") : this._wbKeba(c) ? (c.wbx.name || i.type || "KEBA KeContact") : (i.name || i.type || "go-e Charger"); }
  _wbVisible() { return !this._modal && ((this._igOpen && this._admin()) || (!this._stOpen && !this._ortOpen && this._mdActive() === "ev") || !!(this._tm2Shows && this._tm2Shows("ev"))); }
  _wbLoad(force) {
    if (!this._hass || this._wbBusy) return;
    if (!force && this._wbD && Date.now() - this._wbD.ts < 4000) return;
    this._wbBusy = true;
    let fail = false;
    this._hass.callWS({ type: "fenster_heizung/wb_get" }).then((r) => { this._wbFail = 0; if (!this._wbSaveT) { this._wbD = { snap: r || {}, ts: Date.now() }; FH_CACHE.wb = this._wbD; } })
      .catch(() => { fail = true; this._wbFail = (this._wbFail || 0) + 1;
        /* Nach dem Zurückwechseln in die App verbindet sich Home Assistant neu – die erste Abfrage scheitert dann oft.
           Den letzten Stand behalten (statt leerer Werte) und gleich noch einmal fragen; „keine Antwort“ erst nach mehreren Fehlversuchen. */
        const had = this._wbD && this._wbD.snap && this._wbD.snap.cfg && !this._wbD.snap.error;
        if (!had && this._wbFail >= 3) this._wbD = { snap: { ok: false, error: "Keine Antwort von Home Assistant" }, ts: Date.now() }; })
      .finally(() => { this._wbBusy = false; if (this._wbVisible()) this._render(); clearTimeout(this._wbT); this._wbT = setTimeout(() => { this._wbT = null; if (this._wbVisible()) this._wbLoad(true); }, fail ? 1500 : 5000); });
  }
  _wbSave(patch, now) {
    if (!(this._wbD && this._wbD.snap && this._wbD.snap.cfg)) { this._toast("Noch nicht geladen, bitte kurz warten und nochmal versuchen"); return; } /* ohne geladenen Stand nicht speichern (sonst würden Standardwerte die Einstellungen überschreiben) */
    /* Einstellungen 3.0: als Seite im Einstell-Menü erst sammeln, „Speichern“ übernimmt (über den Kern) */
    if (this._stDrOn("ev")) { const cur = this._wb(); this._stDrSet("ev", this._wbD.snap.cfg, { ...cur, ...patch }, cur); return; }
    const sn = this._wbSnap(); this._wbD = { snap: { ...sn, cfg: { ...sn.cfg, ...patch } }, ts: Date.now() };
    clearTimeout(this._wbSaveT);
    this._wbSaveT = setTimeout(() => {
      this._wbSaveT = null; const cfg = this._wbSnap().cfg;
      this._hass.callWS({ type: "fenster_heizung/wb_set", cfg }).then((r) => { this._wbD = { snap: r, ts: Date.now() }; if (this._wbFcD) this._wbFcLoad(true); if (this._wbVisible()) this._render(); })
        .catch(() => this._toast("Wallbox-Einstellung konnte nicht gespeichert werden"));
    }, now ? 0 : 500);
  }
  /* ===== Store: Katalog aller Dienste, Startseite (A) und Detailseite (C) ===== */
  _sto0() { return this._sto || (this._sto = { q: "", c: "all" }); }
  _stoCfg() { const t = (this._cfg && this._cfg.layout && this._cfg.layout.store) || {}; return { icon: t.icon !== false, tab: t.tab !== false }; }
  /* ===== Herstellerprofile für Heizkörperthermostate ===== */
  _hsProfiles() {
    const Z = "Zigbee-Integration (ZHA oder Zigbee2MQTT) einrichten und das Thermostat anlernen";
    const T3 = "In den Raumeinstellungen unter „Fenster & Thermostate“ das Thermostat auswählen, das Profil wird automatisch erkannt";
    return {
      tado: { n: "tado°", sub: "Thermostate · Cloud", c: "#f97316", d: "tado", conn: "Cloud", src: "Offiziell", konto: "tado-Konto nötig", desc: "Heizkörper- und Raumthermostate über die tado-Cloud, mit Zeitplan aus der tado-App.",
        feats: ["Heizung beim Lüften ausschalten und danach auf den Zeitplan zurück", "Zeitplan der tado-App bleibt erhalten", "Zieltemperatur und Heizstatus im Dashboard"],
        quirks: [["Zurück zum Zeitplan", "Eine geänderte Temperatur wirkt bei tado als manuelle Übersteuerung. Nach dem Lüften wird deshalb die Automatik erneut gesetzt, damit wieder der Zeitplan gilt."], ["Echtes Aus", "Beim Lüften wird das Thermostat ausgeschaltet, nicht nur abgesenkt."], ["Eigene Fensterfunktion", "tado erkennt offene Fenster teils selbst. Wenn du Fenstersensoren nutzt, ist es sinnvoll, diese Funktion in der tado-App auszuschalten, damit sich beides nicht in die Quere kommt."], ["Zeitlich begrenzt ändern", "Die tado-Aktion „Climate-Timer“ setzt eine Temperatur für eine Dauer, danach gilt wieder der Zeitplan."], ["Begrenzte Abrufe", "Seit Januar 2026 erlaubt tado nur noch eine feste Zahl an Abrufen pro Tag, je nach Abo. Ist sie verbraucht, kommen bis zum nächsten Zurücksetzen (12 Uhr) keine Werte und Befehle mehr an. In der tado-Integration lässt sich der Abstand der Abfragen vergrößern."], ["tado X", "Die neuen tado-X-Geräte gehen nicht über diese Integration. Sie lassen sich über Matter in Home Assistant einbinden."], ["Cloud", "Befehle laufen über die tado-Cloud und können einige Sekunden brauchen. Die Verzögerung für „Fenster offen“ nicht zu kurz wählen."]],
        steps: ["Oben „Einrichten“ tippen, Home Assistant öffnet die tado-Einrichtung", "Mit dem tado-Konto anmelden", T3], note: "" },
      hmip: { n: "Homematic IP", sub: "Thermostate · Access Point", c: "#0ea5e9", d: "homematicip_cloud", conn: "Cloud", src: "Offiziell", konto: "Access Point nötig", desc: "Heizkörperthermostate (z. B. HmIP-eTRV) über den Homematic-IP-Access-Point.",
        feats: ["Heizung beim Lüften auf die kleinste Temperatur und danach zurück auf Automatik", "Zeitprofile des Geräts bleiben erhalten", "Boost und Normal als Voreinstellung nutzbar"],
        quirks: [["Kein echtes Aus", "Die Thermostate kennen nur Automatik und Manuell. „Ausschalten“ setzt darum die kleinste Temperatur des Geräts (meist um 5 °C)."], ["Zurück zum Zeitplan", "Nach dem Lüften wird die Automatik erneut gesetzt, statt die alte Temperatur als manuelle Einstellung zu setzen."], ["Verknüpfung im Gerät", "Mit einem Homematic-IP-Fensterkontakt kann das Thermostat selbst absenken. Nutze entweder die Verknüpfung in der Homematic-IP-App oder Strom & Wärme, nicht beides für dasselbe Fenster."], ["Funk-Begrenzung", "Homematic IP darf nur begrenzt oft senden (Duty Cycle). Viele Befehle in kurzer Zeit werden verzögert."]],
        steps: ["Oben „Einrichten“ tippen und die Homematic-IP-Integration hinzufügen", "Kennung und PIN des Access Points eintragen, dann die blaue Taste drücken, wenn Home Assistant danach fragt", T3], note: "" },
      fritz: { n: "FRITZ!Smart Thermo", sub: "Thermostate · FRITZ!Box", c: "#ef4444", d: "fritzbox", conn: "Lokal", src: "Offiziell", desc: "FRITZ!Smart Thermo 301 und 302 (früher FRITZ!DECT 301 und 302) an der FRITZ!Box, ohne Cloud.",
        feats: ["Heizung beim Lüften ausschalten und danach zurück", "Läuft lokal über die FRITZ!Box", "Komfort- und Spar-Temperatur als Voreinstellung"],
        quirks: [["Eigene Fenstererkennung", "Die FRITZ!-Thermostate erkennen einen Temperatursturz selbst als offenes Fenster. Das kann mit den Fenstersensoren zusammenfallen, schadet aber nicht."], ["Aus möglich", "Das Thermostat lässt sich ausschalten. Die FRITZ!Box setzt dafür den Aus-Wert des Geräts."], ["Zurück zum Zeitplan", "Falls das Thermostat im Automatikbetrieb lief, wird die Automatik nach dem Lüften erneut gesetzt."], ["Aktualität", "Die Werte kommen von der FRITZ!Box und können einige Sekunden alt sein."]],
        steps: ["Oben „Einrichten“ tippen, Home Assistant sucht die FRITZ!Box", "Einen FRITZ!Box-Benutzer mit Berechtigung für Smart Home verwenden", T3], note: "" },
      shelly: { n: "Shelly TRV", sub: "Thermostate · lokal", c: "#2563eb", d: "shelly", conn: "Lokal", src: "Offiziell", desc: "Shelly TRV und Shelly BLU TRV im Heimnetz, ohne Cloud.",
        feats: ["Heizung beim Lüften auf die kleinste Temperatur und danach zurück", "Ventilstellung im Blick", "Optional mit externem Raumfühler"],
        quirks: [["Kein echtes Aus", "Das Gerät hat keinen eigenen Aus-Zustand. „Ausschalten“ bedeutet die kleinste Temperatur (meist 4 °C)."], ["Verzögerte Werte", "Bei Batteriegeräten kommen Werte und Befehle teils erst nach einigen Minuten an. Die Verzögerung für „Fenster offen“ nicht zu kurz wählen."], ["Externer Fühler", "Mit einem externen Raumfühler misst das Thermostat nicht mehr direkt am Heizkörper und regelt genauer."]],
        steps: ["Oben „Einrichten“ tippen und die Shelly-Integration hinzufügen", "Thermostat im selben Netz (BLU TRV über ein Shelly-Gateway)", T3], note: "" },
      aqara: { n: "Aqara E1", sub: "Thermostat · Zigbee", c: "#14b8a6", d: "zha", conn: "Lokal", src: "Offiziell", desc: "Aqara Radiator Thermostat E1 über Zigbee (ZHA oder Zigbee2MQTT).",
        feats: ["Heizung beim Lüften ausschalten und danach zurück", "Temperaturbereich 5 bis 30 °C", "Läuft lokal, ohne Cloud"],
        quirks: [["Echtes Aus", "Das Thermostat kennt Aus und Heizen. Beim Lüften wird es ausgeschaltet."], ["Eigene Fenstererkennung", "Die eingebaute Fenstererkennung kann zusätzlich eingreifen. Mit Fenstersensoren in Strom & Wärme ist es sinnvoll, sie im Gerät auszuschalten."], ["Kalibrieren", "Nach dem Einbau einmal kalibrieren, damit das Ventil sauber fährt."], ["Kindersicherung", "Ist sie an, sind die Tasten am Gerät gesperrt, die Steuerung über Home Assistant geht weiter."]],
        steps: [Z, "Zum Anlernen den Mittelring etwa 10 Sekunden gedrückt halten", T3], note: "" },
      danfoss: { n: "Danfoss Ally", sub: "Thermostat · Zigbee", c: "#dc2626", d: "zha", conn: "Lokal", src: "Offiziell", desc: "Danfoss Ally Heizkörperthermostat über Zigbee (ZHA oder Zigbee2MQTT).",
        feats: ["Heizung beim Lüften auf die kleinste Temperatur und danach zurück", "Temperaturbereich 5 bis 35 °C", "Läuft lokal, ohne Cloud"],
        quirks: [["Kein echtes Aus", "Das Thermostat kennt nur Heizen. „Ausschalten“ setzt darum die kleinste Temperatur (5 °C)."], ["Eigene Fensterfunktion", "Das Thermostat kann ein offenes Fenster selbst erkennen. Mit Fenstersensoren in Strom & Wärme ist es sinnvoll, diese Funktion im Gerät auszuschalten."], ["Heizkörper verdeckt", "Ist der Heizkörper verdeckt (Vorhang, Möbel), den Raumfühler-Modus einstellen, sonst misst das Thermostat zu warm."], ["Externer Raumfühler", "Ein externer Fühler muss regelmäßig neu gemeldet werden, sonst fällt das Thermostat auf den eigenen Fühler zurück."]],
        steps: [Z, "Heizkörper-Einbau mit dem mitgelieferten Adapter, danach Anpassungslauf abwarten", T3], note: "" },
    };
  }
  _hsOf(eid) {
    const H = this._hass, e = (H.entities || {})[eid]; if (!e) return null;
    const pl = String(e.platform || "").toLowerCase(), dev = e.device_id && H.devices ? H.devices[e.device_id] : null, man = String((dev && dev.manufacturer) || "").toLowerCase(), mod = String((dev && dev.model) || "").toLowerCase();
    const P = { tado: "tado", homematicip_cloud: "hmip", homematicip_local: "hmip", homematic: "hmip", fritzbox: "fritz", shelly: "shelly" };
    if (P[pl]) return P[pl];
    if (man.includes("danfoss")) return "danfoss";
    if (/aqara|lumi|xiaomi/.test(man) || mod.includes("srts")) return "aqara";
    return null;
  }
  _hsRoomNote(list) {
    const P = this._hsProfiles(), ids = [...new Set((list || []).map((e) => this._hsOf(e)).filter(Boolean))]; if (!ids.length) return "";
    return ids.map((id) => { const x = P[id]; return `<details class="ohint hsn"><summary><span class="hsd" style="background:${x.c}"></span>${esc(x.n)} erkannt · Besonderheiten (${x.quirks.length})</summary><ul class="stoul">${x.quirks.map(([t, d]) => `<li><b>${esc(t)}:</b> ${esc(d)}</li>`).join("")}</ul></details>`; }).join("");
  }
  /* ===== Katalog: jeder Eintrag am STO_STAND gegen Home Assistant und die Seiten der Dienste geprüft =====
     mids = Module, die den Dienst nutzen · konto = was man zum Einrichten braucht · on = wird genutzt · da = in Home Assistant eingerichtet, aber ohne passendes Gerät */
  _stoCat() {
    const H = this._hass, E = H.entities || {}, S = H.states, ids = Object.keys(S), comps = new Set((H.config && H.config.components) || []), byDom = (d, dom) => ids.filter((k) => (E[k] || {}).platform === d && (!dom || k.startsWith(dom + ".")));
    const wb = this._wbSnap(), c = wb.cfg, T = this._tb(), OC = this._oc(), det = this._sfList(), out = [], ein = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    const HA = "Oben „Einrichten“ tippen, Home Assistant öffnet die Einrichtung", GH = (n) => [`Die Community-Integration über den Marketplace laden (Einstellungen → Marketplace, bis Home Assistant 2026.10: HACS) und Home Assistant neu starten. Die Seite dazu öffnet „Anleitung“`, `Unter Geräte & Dienste „${n}“ hinzufügen`];
    const goeOn = !!c.ip && !this._wbNoCard(c), haOn = this._wbHa(c) && this._wbOn(c), kbOn = this._wbKeba(c) && !!c.ip;
    out.push({ id: "goe", n: "go-e Charger", sub: "Wallbox", cat: "auto", c: "#0ea5e9", i: "energy", mids: ["ev"], on: goeOn, bad: goeOn && !wb.ok, top: 1, act: "iggoe", conn: "Lokal", src: "Direkt", konto: "", k: "goe gemini home",
      st: goeOn ? (wb.ok ? `${(wb.info && wb.info.type) || "go-e Charger"} · ${c.ip}` : `${c.ip} · ${wb.error || "keine Antwort"}`) : "", desc: "Wallbox direkt im Heimnetz lesen und steuern, ohne Cloud und ohne weitere Integration.",
      feats: ["Laden mit Sonne, nach Strompreis und bis zur Abfahrtszeit", "Preissperre und Hausanschluss-Schutz", "Umschalten zwischen 1 und 3 Phasen", "Fahrzeug an der RFID-Karte erkennen"],
      steps: ["In der go-e-App: Einstellungen → Verbindung → API-Einstellungen → „Zugriff auf lokale HTTP API“ einschalten", "Dem go-e im Router eine feste IP-Adresse geben", "Hier „Einrichten“ tippen, IP-Adresse eintragen und die Verbindung testen"], note: "Die lokale API v2 gibt es nur bei neueren Geräten. Der go-e Charger Gemini unterstützt sie." });
    out.push({ id: "wbha", n: "Andere Wallbox", sub: "Wallbox über Home Assistant", cat: "auto", c: "#14b8a6", i: "energy", mids: ["ev"], on: haOn, bad: haOn && !wb.ok, top: 1, act: "igwbha", conn: "Je nach Gerät", src: "Beta", konto: "", k: `easee zaptec pulsar alfen openwb ocpp v2c peblar nrgkick smartevse heidelberg tesla evcc webasto abl ${(wb.known || []).join(" ")}`,
      st: haOn ? `${c.wbx.name || (wb.info && wb.info.type) || "Wallbox"}${wb.ok ? "" : " · " + (wb.error || "keine Antwort")}` : "", desc: "Wallboxen mit Home-Assistant-Integration regeln: Easee, Zaptec, Wallbox Pulsar, Alfen, openWB, Tesla, evcc, OCPP und weitere.",
      feats: ["Laden mit Sonne, nach Strompreis und bis zur Abfahrtszeit", "Preissperre und Hausanschluss-Schutz", "Die Integration wird gesucht, passende Entitäten werden vorgeschlagen", "Ohne Kartenleser: Fahrzeug fest zuordnen"],
      steps: ["Die Integration deiner Wallbox in Home Assistant einrichten (Geräte & Dienste)", "Hier „Einrichten“ tippen und die gefundene Wallbox wählen", "Vorschläge prüfen: Zum Regeln braucht es einen Schalter „Laden an/aus“, für „Sonne“ auch den Ladestrom", "Testen und speichern, dann in Modul 8 die Laderegelung einschalten"], note: "Beta: Wie schnell eine Wallbox reagiert, hängt von ihrer Integration ab. Nach jedem Befehl wartet die Regelung bis zu 90 Sekunden auf die Rückmeldung." });
    out.push({ id: "keba", n: "KEBA KeContact", sub: "Wallbox · auch SolarEdge, BMW, Audi", cat: "auto", c: "#e11d48", i: "energy", mids: ["ev"], on: kbOn, bad: kbOn && !wb.ok, top: 1, act: "igkeba", conn: "Lokal", src: "Direkt · Beta", konto: "", k: "porsche p20 p30",
      st: kbOn ? (wb.ok ? `${(wb.info && wb.info.type) || "KEBA"} · ${c.ip}` : `${c.ip} · ${wb.error || "keine Antwort"}`) : "", desc: "KEBA P20/P30 direkt im Heimnetz lesen und steuern, ohne Cloud. Gilt auch für Keba-Wallboxen unter anderem Namen (SolarEdge EV Charger, BMW, Audi, Porsche).",
      feats: ["Freigabe und Ladestrom direkt an der Wallbox", "Laden mit Sonne, nach Preis, Abfahrtszeit, Preissperre und Hausanschluss-Schutz", "Gesperrte Wallbox erkennen und mit einem Tipp freigeben"],
      steps: ["An der KEBA den DIP-Schalter 1.3 auf ON stellen (UDP-Schnittstelle) – nur durch eine Elektrofachkraft, Wallbox dazu stromlos schalten", "Der KEBA im Router eine feste IP-Adresse geben", "Die Home-Assistant-Integration „Keba Charging Station“ entfernen, falls vorhanden – beide brauchen denselben Port 7090 – und Home Assistant neu starten", "Hier „Einrichten“ tippen, IP-Adresse eintragen und die Verbindung testen"], note: "Beta: Nur ein System darf die KEBA steuern. Regelt zusätzlich z. B. die SolarEdge-App, evcc oder eine Automation, geben sich beide gegensätzliche Befehle." });
    const TF = ["Ladeplanung in Modul 8 zur günstigsten Zeit", "Speicher in Modul 13 nach Preis laden und halten", "Preisband, bestes Startfenster je Gerät und Preisalarm in Modul 14"], TM = ["ev", "bt", "dt"];
    out.push({ id: "tibber", n: "Tibber", sub: "Stromtarif", cat: "tarif", c: "#6366f1", i: "energy", mids: TM, on: !!T.connected, bad: !!T.connected && !!T.error, top: 1, act: "igtb", conn: "Cloud", src: "Direkt", konto: "Tibber-Konto nötig", k: "strompreis dynamisch börse",
      st: T.connected ? (typeof T.error === "string" && T.error) || `${T.home || "Zuhause"}${T.price_now != null ? " · jetzt " + num(T.price_now, 1) + " ct/kWh" : ""}` : "", desc: "Endpreise in Viertelstunden oder Stunden direkt von Tibber, ohne weitere Integration.",
      feats: ["Strompreise von heute und morgen (ab etwa 13 Uhr)", ...TF, "Preise als Stunde, Viertelstunde oder Preisstufe"],
      steps: ["Auf developer.tibber.com anmelden und einen Zugriffstoken erstellen", "Hier „Einrichten“ tippen und den Token eintragen", "Verbindung testen und speichern"], note: "Der Token wird nur in Home Assistant gespeichert und nur an api.tibber.com gesendet. Es werden nur Strompreise abgerufen." });
    out.push({ id: "octopus", n: "Octopus Energy", sub: "Stromtarif", cat: "tarif", c: "#5840ff", i: "energy", mids: TM, on: !!OC.connected, bad: !!OC.connected && !!OC.error, top: 1, neu: 1, act: "igoc", conn: "Cloud", src: "Direkt · Beta", konto: "Octopus-Konto nötig", k: "strompreis dynamisch dynamicoctopus go heat intelligent kraken",
      st: OC.connected ? OC.error || `${OC.home || "Verbunden"}${OC.price_now != null ? " · jetzt " + num(OC.price_now, 1) + " ct/kWh" : ""}` : "", desc: "Strompreise direkt aus deinem Octopus-Vertrag in Deutschland, ohne weitere Integration.",
      feats: ["Dynamischer Tarif: Preise von heute und morgen, sobald Octopus sie veröffentlicht", "Tarife mit günstigen Uhrzeiten, zum Beispiel nachts", ...TF, "Preise als Stunde oder Viertelstunde"],
      steps: ["Ein Kundenkonto bei Octopus Energy Deutschland mit laufendem Stromvertrag", "Hier „Einrichten“ tippen, E-Mail und Passwort des Kundenkontos eintragen", "Verbindung testen, bei mehreren Zählern den richtigen Vertrag wählen und speichern"], note: "Die Zugangsdaten bleiben in Home Assistant und gehen nur an die Schnittstelle von Octopus (api.oeg-kraken.energy). Abgerufen werden nur Vertrag und Preise. Bei „Intelligent Octopus“ steuert Octopus das Laden selbst – dann darf Modul 8 die Wallbox nicht zusätzlich nach Plan schalten." });
    const ep = byDom("epex_spot").length;
    out.push({ id: "epex_spot", d: "epex_spot", n: "EPEX Spot", sub: "Börsenpreis", cat: "tarif", c: "#0f766e", i: "chart", mids: TM, on: ep > 0, top: 1, neu: 1, hacs: "https://github.com/mampfes/ha_epex_spot", conn: "Cloud", src: "Community", konto: "Meist ohne Konto", k: "awattar smard energyforecast entsoe energy-charts nord pool nordpool börsenpreis dynamisch",
      st: ep ? `${ein(ep, "Entität", "Entitäten")} in Home Assistant` : "", desc: "Börsenpreise für jeden anderen dynamischen Tarif, zum Beispiel von SMARD.de, aWATTar oder Energy-Charts.",
      feats: ["Preise von heute und morgen für Deutschland und Österreich", "Modul 14 rechnet Aufschläge und Steuer zum Endpreis dazu", ...TF],
      steps: [...GH("EPEX Spot"), "Quelle wählen: SMARD.de, aWATTar und Energy-Charts gehen ohne Anmeldung", "In Modul 14 unter Einstellungen → Quelle den Sensor wählen und im Reiter „Preis“ die Aufschläge eintragen"],
      note: "Von der Community gepflegt. Die offizielle Integration „Nord Pool“ passt hier nicht: Sie gibt nur den aktuellen Preis weiter, keine Preisliste für den Tag." });
    const W = { warn: ["Amtliche Warnungen mit Stufe 1 bis 4 in Modul 9", "Meldung aufs Handy und Aktionen bei Warnung"], weather: ["Wetter und Vorhersage für Modul 9 und die Wetter-Anzeige", "Vorwarnung aus der Vorhersage"], station: ["Wind, Regen und Temperatur direkt vor Ort", "Genauer als eine Vorhersage für Sturmwarnungen"] };
    const WL = { warn: "Warnungen", weather: "Wetter", station: "Wetterstation" };
    for (const x of this._igWxCatalog()) { const n = byDom(x.d).length;
      out.push({ id: x.d, d: x.d, n: x.n, sub: WL[x.k], cat: "wetter", c: x.c, i: x.i, mids: ["wx"], on: n > 0, da: comps.has(x.d), top: x.top, hacs: x.hacs, conn: x.lok ? "Lokal" : "Cloud", src: x.hacs ? "Community" : "Offiziell", konto: x.konto || "", k: x.s || "", st: n ? `${ein(n, "Entität", "Entitäten")} · genutzt von Modul 9` : "", desc: x.t, feats: W[x.k],
        steps: [...(x.hacs ? GH(x.n) : [HA, x.how || "Den Ort bestätigen und speichern"]), "Modul 9 erkennt den Dienst automatisch. Bei mehreren Quellen wählst du die Zuordnung unter Einstellungen → Modul 9"], note: x.note || "" }); }
    const SO = [["forecast_solar", "Forecast.Solar", "Ertrag deiner Anlage aus Lage, Neigung und Leistung. Eine Dachfläche ist kostenlos.", "", 1, "", ["Neigung, Ausrichtung und Leistung der Anlage eintragen"], "Mehrere Dachflächen brauchen ein bezahltes Konto bei Forecast.Solar. Kostenlos für mehrere Flächen: Open-Meteo Solar Forecast."],
      ["open_meteo_solar_forecast", "Open-Meteo Solar Forecast", "Ertrag mehrerer Dachflächen aus den Wetterdaten von Open-Meteo, kostenlos.", "", 1, "https://github.com/rany2/ha-open-meteo-solar-forecast", ["Je Dachfläche Lage, Neigung, Ausrichtung und Leistung eintragen"], "Von der Community gepflegt."],
      ["solcast_solar", "Solcast", "Sehr genaue Prognose aus Satellitenbildern, mit Schätzung für gute und schlechte Tage.", "Schlüssel nötig", 0, "https://github.com/BJReplay/ha-solcast-solar", ["Auf solcast.com ein kostenloses Konto für Privatanlagen anlegen, das Dach eintragen und den API-Schlüssel kopieren", "Schlüssel in der Integration eintragen"], "Kostenlos sind zwei Dachflächen und zehn Abrufe am Tag. Von der Community gepflegt."]];
    for (const [d, n, desc, konto, top, hacs, st, note] of SO) { const z = byDom(d).length;
      out.push({ id: d, d, n, sub: "Solar-Prognose", cat: "solar", c: "#f59e0b", i: "sun", mids: ["ev", "bt", "sp"], on: z > 0, da: comps.has(d), top, neu: 1, hacs, conn: "Cloud", src: hacs ? "Community" : "Offiziell", konto, k: "pv photovoltaik prognose ertrag sonne", st: z ? `${ein(z, "Entität", "Entitäten")} · genutzt von Modul 16` : "", desc,
        feats: ["Ertrag heute und morgen je Stunde in Modul 16, verglichen mit deinem echten Ertrag", "Laden mit Sonne planen in Modul 8", "Speicher in Modul 13 vorausschauend füllen"], steps: [...(hacs ? GH(n) : [HA]), ...st, "Modul 16 erkennt die Prognose automatisch"], note }); }
    const ze = byDom("zendure_ha").length;
    out.push({ id: "zendure_ha", d: "zendure_ha", n: "Zendure", sub: "Batteriespeicher", cat: "solar", c: "#ea580c", i: "battery", mids: ["bt"], on: ze > 0, da: comps.has("zendure_ha"), top: 1, neu: 1, hacs: "https://github.com/Zendure/Zendure-HA", conn: "Cloud und lokal", src: "Community", konto: "Zendure-Konto nötig", k: "hyper 2000 solarflow hub ace aio sf800 sf2400 akku speicher balkonkraftwerk", st: ze ? `${ein(ze, "Entität", "Entitäten")} · genutzt von Modul 13` : "",
      desc: "Hyper 2000, SolarFlow, Hub, Ace und AIO: Modul 13 liest den Speicher und kann ihn über den Zendure Manager steuern.",
      feats: ["Laden, Halten und Entladen nach Strompreis, Sonne und Wetter", "Sparbuch: was der Speicher wirklich gespart hat", "Ladestand und Leistung auch in der Energie-Übersicht und im Hausfluss"],
      steps: [...GH("Zendure"), "Zugang mit dem Token aus der Zendure-App einrichten und den Netzzähler (P1) wählen, damit der Zendure Manager regeln kann", "In Modul 13 unter Einstellungen den Speicher „Zendure“ wählen"], note: "Braucht mindestens Home Assistant 2026.9. Speicher anderer Hersteller steuert Modul 13 über „Eigener Speicher“: Dort ordnest du die passenden Entitäten selbst zu." });
    const KI = [["anthropic", "Claude", "Anthropic", "#d97706"], ["openai_conversation", "ChatGPT", "OpenAI", "#10a37f"], ["google_generative_ai_conversation", "Google Gemini", "Google", "#2563eb"], ["ollama", "Ollama", "eigener Rechner", "#475569"]];
    for (const [d, n, v, col] of KI) { const z = byDom(d, "ai_task").length, lok = d === "ollama";
      out.push({ id: d, d, n, sub: `KI für den Sparpilot · ${v}`, cat: "solar", c: col, i: "robot", mids: ["bt"], on: z > 0, da: comps.has(d), top: 0, neu: 1, conn: lok ? "Lokal" : "Cloud", src: "Offiziell", konto: lok ? "" : "Schlüssel nötig", k: "ki ai künstliche intelligenz sparpilot llm", st: z ? "Als KI-Aufgabe in Home Assistant bereit" : "",
        desc: lok ? "Eine KI auf dem eigenen Rechner plant den Speicher mit. Nichts verlässt dein Netz." : `${n} plant den Speicher mit: Preise, Sonne und Verbrauch des nächsten Tages.`,
        feats: ["Die KI schlägt den Tagesplan für den Speicher vor", "Der Plan geht durch dieselbe Prüfung wie der eigene von Modul 13", "Ohne brauchbare Antwort gilt der eigene Plan"],
        steps: [...(lok ? ["Ollama auf einem Rechner im Heimnetz installieren und ein Modell laden"] : [`Beim Anbieter (${v}) einen API-Schlüssel erstellen und ein Ausgabenlimit setzen`]), HA, "In Modul 13 unter Einstellungen → Sparpilot die KI wählen"], note: `Nur mit Sponsor Max.${lok ? "" : " Die Abfragen kosten beim Anbieter Geld, meist nach Verbrauch. Ein Abo für die Chat-App reicht dafür nicht."}${d === "anthropic" ? " Mit einem Claude-Abo geht auch der andere Weg: Claude fragt Modul 13. Die Anleitung steht in den Einstellungen von Modul 13." : ""}` }); }
    const anyX = byDom("xsense").length > 0;
    for (const x of this._igSfCatalog()) { const n = det.filter((y) => (y.src || (E[y.id] || {}).platform) === x.d).length, isx = x.d === "xsense";
      out.push({ id: x.id || x.d, d: x.d, n: x.n, sub: "Melder", cat: "sicherheit", c: x.c, i: x.i, mids: ["sf"], on: n > 0, da: comps.has(x.d) || (isx && anyX), top: x.top, hacs: x.hacs, conn: x.cloud ? "Cloud" : "Lokal", src: x.hacs ? "Community" : "Offiziell", konto: x.konto || "", k: "rauchmelder wassermelder co gas " + (x.s || ""), st: n ? `${n} Melder · genutzt von Modul 11` : "", desc: x.t,
        feats: ["Alarm aufs Handy und Aktionen (Licht, Ventil, Sirene)", "Batteriestand und Erreichbarkeit im Blick", "Erinnerung an die regelmäßige Prüfung"],
        steps: isx ? [...GH("X-Sense"), "Am besten mit einem zweiten X-Sense-Konto anmelden, mit dem du nur die Melder teilst", "Fertig: Die Melder erscheinen in Modul 11, mit Batterie und, wenn vorhanden, Testknopf"] : [HA, "Melder anlernen", "Modul 11 erkennt alle Melder (Rauch, CO, Gas, Wasser, Hitze) automatisch"],
        note: isx ? "Die Integration ist umgezogen: Neue Versionen gibt es nur noch unter github.com/Wheemer/ha-xsense, sie brauchen Home Assistant 2026.12.2 oder neuer. Wer noch die alte Quelle (Jarnsen) hat, findet den Umstieg hinter „Anleitung“. Inoffiziell und cloud-basiert: Nach Home-Assistant-Updates kann sie kurz ausfallen. Die Melder selbst alarmieren auch ohne Home Assistant weiter." : x.note || "" }); }
    const hp = this._hsProfiles(), cnt = {}; ids.filter((k) => k.startsWith("climate.")).forEach((k) => { const id = this._hsOf(k); if (id) cnt[id] = (cnt[id] || 0) + 1; });
    for (const id of Object.keys(hp)) { const x = hp[id], n = cnt[id] || 0;
      out.push({ id: "hs_" + id, d: x.d, n: x.n, sub: x.sub, cat: "heizung", c: x.c, i: "thermo", mids: ["fh"], on: n > 0, da: comps.has(x.d), top: 1, conn: x.conn, src: x.src, konto: x.konto || "", k: "thermostat heizkörper", st: n ? `${ein(n, "Thermostat", "Thermostate")} in Home Assistant gefunden` : "", desc: x.desc, feats: x.feats, quirks: x.quirks, steps: x.steps, note: x.note }); }
    { const n = byDom("waste_collection_schedule").length;
      out.push({ id: "wcs", d: "waste_collection_schedule", n: "Abfallkalender", sub: "Waste Collection Schedule", cat: "haus", c: "#16a34a", i: "trash", mids: ["mu"], on: n > 0, da: comps.has("waste_collection_schedule"), top: 1, hacs: "https://github.com/mampfes/hacs_waste_collection_schedule", conn: "Cloud", src: "Community", konto: "", k: "müll müllabfuhr restmüll biotonne entsorger", st: n ? `${ein(n, "Entität", "Entitäten")} · genutzt von Modul 17` : "",
        desc: "Holt die Abholtermine deines Entsorgers in einen Kalender von Home Assistant. Dafür gibt es Hunderte Anbieter.",
        feats: ["Termine für Restmüll, Bio, Papier und Gelben Sack als Kalender", "Modul 17 zeigt sie an und erinnert am Vorabend", "Kennt viele Entsorger in Deutschland, Österreich und der Schweiz"],
        steps: [...GH("Waste Collection Schedule"), "Den Entsorger und die Adresse wählen", "Fertig: Der Kalender erscheint automatisch in Modul 17, oder du wählst ihn in den Einstellungen des Moduls"], note: "Von der Community gepflegt. Dein Entsorger ist nicht dabei? Modul 17 nimmt jeden Kalender aus Home Assistant, auch einen von Hand gepflegten." }); }
    const RO = [["roborock", "Roborock", "Saugroboter aus der Roborock-App, mit Karte und Räumen.", "Roborock-Konto nötig", "", "Mit dem Konto der Roborock-App anmelden", "Einrichtung und Karten laufen über die Cloud, Befehle meist direkt im Heimnetz."],
      ["dreame_vacuum", "Dreame", "Saugroboter von Dreame, Mova und einigen Xiaomi-Modellen, mit Karte.", "Konto nötig", "https://github.com/Tasshack/dreame-vacuum", "Mit dem Konto der Hersteller-App anmelden", "Von der Community gepflegt."]];
    for (const [d, n, desc, konto, hacs, wie, note] of RO) { const z = byDom(d, "vacuum").length;
      out.push({ id: d, d, n, sub: "Saugroboter", cat: "haus", c: "#0891b2", i: "robot", mids: ["saugroboter"], on: z > 0, da: comps.has(d), top: 1, neu: 1, hacs, conn: "Cloud und lokal", src: hacs ? "Community" : "Offiziell", konto, k: "staubsauger wischroboter mova xiaomi", st: z ? `${ein(z, "Roboter", "Roboter")} · genutzt von Modul 21` : "", desc,
        feats: ["Räume antippen und reinigen lassen", "Karte, Status und Verschleißteile auf einen Blick", "Verbrauchte Teile rechtzeitig sehen"], steps: [...(hacs ? GH("Dreame Vacuum") : [HA]), wie, "Modul 21 erkennt den Roboter automatisch"], note: note + " Modul 21 ist noch in Entwicklung." }); }
    out.push(this._haStore());
    const aktiv = new Set(this._mdList().map((m) => m.id)), nr = (id) => (MODS.find((m) => m.id === id) || {}).n;
    out.forEach((x) => { x.mods = x.mids.map((m) => `Modul ${nr(m)}`); x.modt = "Modul " + x.mids.map(nr).join(", ").replace(/, (\d+)$/, " und $1"); x.aktiv = x.mids.some((m) => aktiv.has(m)); x.da = !x.on && !!x.da; x.tag = x.konto || "Ohne Konto"; });
    return out;
  }
  /* Was einem eingeschalteten Modul noch fehlt: [Kategorie, empfohlener Eintrag, Text]. Freiwilliges (Tarif, Melder-Marke) zählt nicht als Lücke. */
  _stoLuecken(cat) {
    const an = new Set(this._mdList().map((m) => m.id)), hat = (f) => cat.some((x) => x.on && f(x)), S = this._hass.states, L = [];
    if (an.has("ev") && this._wbD && !hat((x) => x.cat === "auto")) L.push(["auto", "wbha", "Modul 8 braucht eine Wallbox", "Zwei Marken gehen direkt, viele weitere über Home Assistant."]);
    if (an.has("wx") && !Object.keys(S).some((k) => k.startsWith("weather."))) L.push(["wetter", "open_meteo", "Modul 9 fehlt ein Wetterdienst", "Open-Meteo ist kostenlos und braucht kein Konto."]);
    if (an.has("wx") && !hat((x) => x.sub === "Warnungen")) L.push(["wetter", "dwd_weather_warnings", "Modul 9 fehlen amtliche Warnungen", "Der Deutsche Wetterdienst liefert sie kostenlos und ohne Konto."]);
    if (an.has("sp") && this._spD && this._spD.d && !this._spD.d.error && !this._spD.d.found && !hat((x) => x.sub === "Solar-Prognose")) L.push(["solar", "forecast_solar", "Modul 16 fehlt eine Solar-Prognose", "Forecast.Solar ist für eine Dachfläche kostenlos."]);
    return L;
  }
  /* N6.2b: Der Punkt „Store hat etwas zu tun“ kommt erst mit dem Nachladepaket (ein bis zwei Sekunden nach dem Start) */
  _stoTodoJetzt() { return swLazyDa("methoden") ? this._stoTodo() : 0; }
  _stoTodo() {
    if (!this._hass || !this._admin()) return 0;
    if (this._stoT && Date.now() - this._stoT.ts < 4000) return this._stoT.n;
    let n = 0; try { n = this._stoLuecken(this._stoCat()).length; } catch (_) { /* egal */ }
    this._stoT = { ts: Date.now(), n }; return n;
  }
  /* Kopf: kleine Knöpfe Chat und E-Mail (ersetzt die runden Store-/Labs-Symbole; Store und Labs liegen in der Modul-Leiste) */
  _stoBtn() {
    const n = this._supS().unread || 0;
    return `<span class="kcbar"><button class="pillbtn kc" data-act="supopen" aria-label="Support-Tickets" title="Support-Tickets"><span aria-hidden="true">💬</span>${n ? `<i class="sdot">${n}</i>` : ""}</button><button class="pillbtn kc" data-act="supmail" aria-label="E-Mail an support@stromwaerme.dev" title="E-Mail"><span aria-hidden="true">✉️</span></button></span>`;
  }
  _stoIcon(x, s = 24) { return `<span class="stoi" style="background:linear-gradient(145deg,color-mix(in srgb,${x.c} 78%,#fff),${x.c} 55%,color-mix(in srgb,${x.c} 78%,#000))">${ic(x.i, s)}</span>`; }
  /* Entdecken: Karte mit Beispielbild · Verbunden: schmale Karte mit kleinem Bild und Stand */
  _stoCard(x) {
    if (x.app) return `<button class="stoc${x.on ? " klein" : ""}" data-act="stodet" data-k="${esc(x.id)}"><span class="stomb">${this._haBild()}</span>${x.on ? `<span class="ston"><b>${esc(x.n)}</b><small>${esc(x.st)}</small><span class="stos ok">● ${esc(x.zust)}</span></span><i class="stopf">${ic("chev", 18)}</i>` : `<span class="stocb"><span class="stot">${HA_SYMBOL}<span class="ston"><b>${esc(x.n)}</b><small>${esc(x.sub)} · ${esc(x.modt)}</small></span></span><span class="stod">${esc(x.desc)}</span><span class="stof"><span class="stos nt">${esc(x.zust)}</span><em${x.tat === "Installieren" ? ' class="pri"' : ""}>${esc(x.tat)}</em></span></span>`}</button>`;
    const nam = `${esc(x.n)}${x.neu && !x.on ? `<i class="stneu">Neu</i>` : ""}`;
    if (x.on || x.da) return `<button class="stoc klein" data-act="stodet" data-k="${esc(x.id)}"><span class="stomb">${this._stoBild(x)}</span><span class="ston"><b>${nam}</b><small>${esc(x.on ? x.st : `${x.sub} · ${x.modt}`)}</small><span class="stos ${x.on ? (x.bad ? "bad" : "ok") : "nt"}">${x.on ? `● ${x.bad ? "Nicht erreichbar" : "Verbunden"}` : "In Home Assistant vorhanden"}</span></span><i class="stopf">${ic("chev", 18)}</i></button>`;
    return `<button class="stoc" data-act="stodet" data-k="${esc(x.id)}"><span class="stomb">${this._stoBild(x)}</span><span class="stocb"><span class="stot">${this._stoIcon(x)}<span class="ston"><b>${nam}</b><small>${esc(x.sub)} · ${esc(x.modt)}</small></span></span><span class="stod">${esc(x.desc)}</span><span class="stof"><span class="stos ${x.konto && x.konto !== "Meist ohne Konto" ? "wn" : "nt"}">${esc(x.tag)}</span><em class="pri">Einrichten</em></span></span></button>`;
  }
  _stoGrid() {
    const { q, c, mehr } = this._sto0(), cat = this._stoCat(), W = (q || "").toLowerCase().split(/\s+/).filter(Boolean);
    const hay = (x) => `${x.n} ${x.sub} ${x.desc} ${x.mods.join(" ")} ${x.cat} ${x.k || ""} ${x.konto} ${x.src} ${x.conn}${x.quirks ? " " + x.quirks.map((y) => y[0]).join(" ") : ""}`.toLowerCase();
    const alle = cat.filter((x) => (c === "all" ? true : c === "on" ? x.on : x.cat === c) && W.every((w) => hay(x).includes(w))), frei = q || c !== "all" || mehr;
    const vis = alle.filter((x) => frei || x.on || (x.top && x.aktiv && !x.da)), on = vis.filter((x) => x.on), da = vis.filter((x) => x.da), off = vis.filter((x) => !x.on && !x.da), rest = alle.length - vis.length;
    const gr = (t, u, L, art = "") => (L.length ? `<h3 class="stoh">${t}<small>${u}</small></h3><div class="stog ${art}">${L.map((x) => this._stoCard(x)).join("")}</div>` : "");
    /* Startseite: ein Regal je Thema, auf dem Handy zum Wischen */
    const regale = () => STO_THEMEN.map(([k, t, sy]) => { const L = off.filter((x) => x.cat === k); if (!mehr) alle.filter((x) => x.cat === k && x.aktiv && !x.on && !x.da && !L.includes(x)).slice(0, Math.max(0, 3 - L.length)).forEach((x) => L.push(x)); const n = alle.filter((x) => x.cat === k).length; return L.length ? `<section class="storg"><h3 class="stoh"><span>${ic(sy, 18)}${esc(t)}</span><button class="stoal" data-act="stoc" data-k="${k}" aria-label="${esc(t)}: alle ${n} Dienste">Alle ${n}<i class="stopf">${ic("chev", 14)}</i></button></h3><div class="stog reihe" data-reihe="${k}">${L.map((x) => this._stoCard(x)).join("")}</div></section>` : ""; }).join("");
    const HIN = { heizung: "Deins ist nicht dabei? Modul 1 regelt jedes Thermostat, das Home Assistant kennt. Hier stehen die Hersteller mit eigenen Besonderheiten.", sicherheit: "Modul 11 erkennt jeden Melder, den Home Assistant als Rauch-, CO-, Gas-, Hitze- oder Wassermelder führt, egal von welcher Marke.", solar: "Ohne Dienst geht es auch: Modul 16 kann den Ertrag selbst berechnen („Eigene Prognose“ in seinen Einstellungen).", tarif: "Du hast einen Festpreis? Dann brauchst du hier nichts. Trage ihn unter Einstellungen → Haus → Preise & Tarif ein." };
    const hin = !q && HIN[c] ? `<div class="mut sm" style="margin:2px 4px">${esc(HIN[c])}</div>` : "";
    if (!vis.length) return `<div class="card empty">${ic("puzzle", 30)}<div style="margin-top:8px">${c === "on" && !q ? "Noch kein Dienst verbunden." : "Nichts gefunden. Wünsche kannst du uns über den Support schreiben."}</div></div>`;
    return `${hin}${gr("Verbunden", this._stoZahl(on.length, "Dienst", "Dienste"), on, "kl")}${c === "all" && !q ? regale() : gr("Weitere Dienste", this._stoZahl(off.length, "Dienst", "Dienste"), off)}${gr("Schon in Home Assistant", "noch ohne passendes Gerät für Strom &amp; Wärme", da, "kl")}${rest > 0 && !q && c === "all" ? `<button class="btn2" data-act="stomehr" style="margin:6px auto 0">Alle ${alle.length} Dienste zeigen</button>` : ""}`;
  }
  _stoFeat() {
    const { q, c } = this._sto0(); if (q || c !== "all") return "";
    const cat = this._stoCat(), l = this._stoLuecken(cat)[0], tar = cat.some((x) => x.cat === "tarif" && x.on), x = cat.find((y) => y.id === (l ? l[1] : "octopus"));
    if (!x || x.on || (!l && (tar || !x.aktiv))) return "";
    return `<button class="stofe" data-act="stodet" data-k="${esc(x.id)}"><span class="stofb">${this._stoBild(x)}</span><span class="stofx"><em>${l ? "Fehlt noch" : "Neu im Store · " + esc(x.modt)}</em><b>${esc(l ? l[2] : x.n)}</b><span>${esc(l ? l[3] : x.desc)}</span><i class="stobt">Ansehen</i></span></button>`;
  }
  _stoZahl(n, a, b) { return `${n} ${n === 1 ? a : b}`; }
  _igRender() {
    this._wbLoad(); this._tbLoad(); this._ocLoad(); this._sfxLoad(); this._wtLoad(); if (this._mdState().on.sp) this._spLoad();
    const sr = this.shadowRoot, mainEl = sr.getElementById("main"), ae = sr.activeElement;
    if (ae && mainEl.contains(ae) && (ae.tagName === "SELECT" || ae.classList.contains("stoq"))) return; /* offene Auswahl und Suchfeld nicht durch das automatische Aktualisieren stören */
    const prevOpen = [...mainEl.querySelectorAll("details")].map((d) => d.open), st = this._sto0(), cat = this._stoCat();
    const anz = (k) => cat.filter((x) => (k === "on" ? x.on : x.cat === k)).length, chips = [["all", "Alle", "puzzle", cat.length], ["on", "Verbunden", "check", anz("on")], ...STO_THEMEN.map(([k, t, sy]) => [k, t, sy, anz(k)])];
    const reihen = {}; mainEl.querySelectorAll("[data-reihe]").forEach((r) => { reihen[r.dataset.reihe] = r.scrollLeft; });
    const keep = mainEl.querySelector(".wrap") ? mainEl.scrollTop : 0;
    const seite = `
      <div class="bar${this._narrow ? " nar" : ""}">${this._narrow ? `<button class="ib0" data-act="menu" aria-label="Menü">${ic("menu", 24)}</button>` : ""}
        <div class="brand"><img class="blogo" src="${ICON_URL}" alt="" draggable="false"><div><em class="pn">${esc(PRODUCT)}</em><b>Store</b><span><em class="tag">Integrationen und Dienste</em>${this._verTag()}</span></div></div>
        <button class="pillbtn" data-act="stoset" aria-label="Store anzeigen">${ic("sliders", 16)}<span class="bl">Anzeige</span></button>
        <button class="pillbtn pri" data-act="igback">${ic("check", 16)}<span class="bl">Fertig</span></button></div>
      <div class="wrap"><div class="sxw stow">
        <label class="stosr"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input class="stoq" type="search" data-f="stoq" value="${esc(st.q)}" placeholder="Suchen, z. B. Octopus, Easee, Rauchmelder" aria-label="Suchen" autocomplete="off" spellcheck="false"></label>
        <div class="stoch" data-reihe="chips">${chips.map(([k, t, sy, n]) => `<button class="${st.c === k ? "on" : ""}" data-act="stoc" data-k="${k}" aria-pressed="${st.c === k}">${ic(sy, 16)}${esc(t)}<small>${n}</small></button>`).join("")}</div>
        <div id="stofe">${this._stoFeat()}</div>
        <div id="stogrid">${this._stoGrid()}</div>
        <div class="mut sm" style="margin:6px 4px 0">Der Store ist ein Katalog: Er zeigt Apps und Dienste, die zu deinen Modulen passen, erkennt, was in Home Assistant schon läuft, und führt dich durch die Einrichtung. Die Bilder sind gezeichnete Beispiele mit erfundenen Werten. Stand der Einträge: ${STO_STAND}.</div>
      </div></div>`;
    /* Nur neu zeichnen, wenn sich etwas geändert hat: Sonst springen die Regale beim Wischen zurück */
    if (this._stoAlt === seite && mainEl.querySelector(".stow")) return;
    this._stoAlt = seite; mainEl.innerHTML = seite;
    if (Object.values(reihen).some(Boolean)) requestAnimationFrame(() => mainEl.querySelectorAll("[data-reihe]").forEach((r) => { if (reihen[r.dataset.reihe]) r.scrollLeft = reihen[r.dataset.reihe]; }));   /* erst nach der Seitenhülle, die den Inhalt noch einmal einsetzt */
    const ds = [...mainEl.querySelectorAll("details")]; if (prevOpen.length === ds.length) ds.forEach((d, n) => { d.open = prevOpen[n]; });
    const inp = mainEl.querySelector(".stoq"); if (inp) inp.addEventListener("input", () => { this._sto0().q = inp.value.trim(); const g = sr.getElementById("stogrid"), f = sr.getElementById("stofe"); if (g) g.innerHTML = this._stoGrid(); if (f) f.innerHTML = this._stoFeat(); });
  }
  _stoModal() {
    const m = this._modal; if (m.id === "hausakte") return this._haBlatt();
    const x = this._stoCat().find((y) => y.id === m.id); if (!x) return `<div class="ov" data-act="close"></div>`;
    const adm = this._admin(), add = `/config/integrations/dashboard/add?domain=${x.d}`, man = `/config/integrations/integration/${x.d}`;
    const btn = x.act ? `<button class="btn2 pri" data-act="stogo" data-k="${x.act}">${x.on ? "Verwalten" : "Einrichten"}</button>` : (adm ? (x.hacs && !x.on && !x.da && (this._stoMf || {})[x.d] !== true
      ? `<a class="btn2 pri" href="${x.hacs}" target="_blank" rel="noopener">Anleitung</a>${(this._stoMf || {})[x.d] === false ? "" : `<a class="btn2" href="${add}" target="_blank" rel="noopener">Einrichten</a>`}`
      : `<a class="btn2 pri" href="${x.on || x.da ? man : add}" target="_blank" rel="noopener">${x.on || x.da ? "Verwalten" : "Einrichten"}</a>${x.hacs ? `<a class="btn2" href="${x.hacs}" target="_blank" rel="noopener">Anleitung</a>` : ""}`) : "");
    return `<div class="ov" data-act="close"></div><div class="sheet wide stosh" role="dialog" aria-modal="true">
      <div class="stohd">${this._stoIcon(x, 34).replace('class="stoi"', 'class="stoi big"')}<div><b>${esc(x.n)}</b><small>${esc(x.sub)}${x.src === "Community" ? " · Community" : ""}</small><div class="stoact">${btn}${x.on ? `<span class="stos ${x.bad ? "bad" : "ok"}">● ${x.bad ? "Nicht erreichbar" : "Verbunden"}</span>` : x.da ? `<span class="stos nt">In Home Assistant vorhanden</span>` : ""}</div></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      ${x.on && x.st ? `<div class="mut sm" style="margin:0 0 8px">${esc(x.st)}</div>` : ""}
      <div class="stogal" role="group" aria-label="Beispielbilder">${[0, 1, 2].map((n) => `<span>${this._stoBild(x, n)}</span>`).join("")}</div><div class="mut sm stogt">Beispielbilder mit erfundenen Werten</div>
      <div class="stofa"><div><b>${esc(x.tag)}</b><small>Zugang</small></div><div><b>${esc(x.conn)}</b><small>Verbindung</small></div><div><b>${esc(x.src)}</b><small>Quelle</small></div></div>
      ${x.da ? `<div class="mut sm" style="margin:-4px 0 12px">Die Integration ist in Home Assistant schon eingerichtet, es gibt dort aber noch kein passendes Gerät für ${esc(x.modt)}.</div>` : ""}
      <div class="lsec">${ic("puzzle", 15)}Wird genutzt von</div><div class="gschips">${x.mids.map((m) => MODS.find((y) => y.id === m)).filter(Boolean).map((m) => `<span class="gsch">Modul ${m.n} · ${esc(m.name)}</span>`).join("")}</div>
      <div class="lsec">${ic("check", 15)}Was du bekommst</div><ul class="stoul">${x.feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      ${x.cat === "auto" ? `<button class="btn2" data-act="igwbinfo" style="margin:4px 0 6px">${ic("info", 16)} Welche Wallbox passt?</button>` : ""}
      ${x.quirks ? `<div class="lsec">${ic("sliders", 15)}Besonderheiten dieses Herstellers</div><ul class="stoul stoq2">${x.quirks.map(([t, d]) => `<li><b>${esc(t)}:</b> ${esc(d)}</li>`).join("")}</ul>` : ""}
      <div class="lsec">${ic("tools", 15)}So geht es</div>${x.steps.map((t, n) => `<div class="stost"><b>${n + 1}</b><span>${esc(t)}</span></div>`).join("")}
      ${x.note ? `<div class="stowarn">${ic("info", 16)}<span>${esc(x.note)}</span></div>` : ""}
      ${x.quirks ? `<div class="mut sm" style="margin-top:10px">Die Hinweise stammen aus Herstellerangaben und Erfahrungen der Community. Bitte am eigenen Gerät prüfen, Firmware und Integration können sich unterscheiden.</div>` : ""}
      <div class="foot2" style="margin-top:12px"><button class="btn2" data-act="close">Schließen</button></div></div>`;
  }
  /* Community-Integration schon geladen? Erst dann führt „Einrichten“ in Home Assistant weiter */
  _stoInst(id) {
    const x = this._stoCat().find((y) => y.id === id); if (!x || !x.hacs || x.on || x.da || !this._admin()) return;
    this._hass.callWS({ type: "manifest/get", integration: x.d }).then((r) => !!(r && r.domain)).catch(() => false).then((ok) => { this._stoMf = { ...(this._stoMf || {}), [x.d]: ok }; if (this._modal && this._modal.type === "stodet" && this._modal.id === id) this._renderModal(); });
  }
  _stoSetModal() {
    const t = this._stoCfg();
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Store anzeigen</b><span>gilt für alle Nutzer</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="mut sm" style="margin:0 0 8px">Der Store bleibt immer unter Einstellungen → Allgemein erreichbar. Hier schaltest du die zusätzlichen Zugänge einzeln ein oder aus.</div>
      <div class="ltog"><span><b>Store-Symbol im Kopf</b><br><small class="mut">Puzzle-Symbol neben den Einstellungen, mit Punkt, wenn einem Modul noch ein Dienst fehlt</small></span><button class="sw ${t.icon ? "on" : ""}" data-act="stotog" data-k="icon" aria-pressed="${t.icon}" aria-label="Store-Symbol im Kopf"></button></div>
      <div class="ltog"><span><b>Tab „Store“ in der Modul-Leiste</b><br><small class="mut">Ersetzt den gestrichelten Tab „Erweitern“ am Ende der Leiste</small></span><button class="sw ${t.tab ? "on" : ""}" data-act="stotog" data-k="tab" aria-pressed="${t.tab}" aria-label="Tab Store in der Modul-Leiste"></button></div>
      <div class="foot2"><button class="btn2 pri" data-act="close">Fertig</button></div></div>`;
  }
  _stoAct(a, b) {
    const k = b.dataset.k;
    if (a === "stoc") { this._sto0().c = k; this._sto0().mehr = false; this._render(); }
    else if (a === "stomehr") { this._sto0().mehr = true; this._render(); }
    else if (a === "stodet") { this._modal = { type: "stodet", id: k }; this._renderModal(); this._stoInst(k); }
    else if (a === "stogo") { this._igAct(k, b); }
    else if (a === "stoset") { this._modal = { type: "stoset" }; this._renderModal(); }
    else if (a === "stotog") { const t = this._stoCfg(); this._cfg.layout.store = { ...t, [k]: !t[k] }; this._saveLayout(); this._render(); this._renderModal(); }
  }
  /* Integrationen für Wetter und Warnungen: Dienste mit Status. Eingerichtete Dienste nutzt Modul 9 automatisch (Zuordnung nur bei mehreren). */
  _wxOffAny() { const E = this._hass.entities || {}; return Object.keys(this._hass.states).some((k) => ["dwd_weather_warnings", "nina", "meteoalarm"].includes((E[k] || {}).platform)); }
  _igWxCatalog() {
    const KEY = "Beim Anbieter ein kostenloses Konto anlegen, den API-Schlüssel kopieren und hier eintragen", ST = "station wind regen temperatur";
    return [
      { d: "dwd_weather_warnings", n: "Deutscher Wetterdienst (DWD)", t: "Amtliche Unwetterwarnungen für deinen Landkreis", k: "warn", c: "#ef4444", i: "shield", top: 1, s: "unwetter", how: "Die Warnregion oder ein Gerät mit Standort wählen" },
      { d: "nina", n: "NINA Bevölkerungsschutz", t: "Warnungen von Bund und Ländern (Unwetter, Hochwasser, Gefahren)", k: "warn", c: "#f97316", i: "alert", top: 1, s: "katwarn mowas bbk", how: "Deine Stadt oder deinen Landkreis wählen" },
      { d: "meteoalarm", n: "MeteoAlarm", t: "Wetterwarnungen aus ganz Europa, zum Beispiel für Österreich und die Schweiz", k: "warn", c: "#eab308", i: "shield", how: "Land und Region wählen" },
      { d: "open_meteo", n: "Open-Meteo", t: "Wetter und Vorhersage für jeden Ort, kostenlos und ohne Anmeldung", k: "weather", c: "#0ea5e9", i: "cloud", top: 1 },
      { d: "met", n: "Met.no", t: "Wetter und Vorhersage vom norwegischen Wetterdienst, kostenlos und ohne Anmeldung", k: "weather", c: "#0ea5e9", i: "cloud", top: 1 },
      { d: "openweathermap", n: "OpenWeatherMap", t: "Wetter und Vorhersage mit eigenem Schlüssel", k: "weather", c: "#0ea5e9", i: "cloud", konto: "Schlüssel nötig", how: KEY, note: "Ein neuer Schlüssel wird erst nach 10 Minuten bis 2 Stunden aktiv." },
      { d: "accuweather", n: "AccuWeather", t: "Wetter und Vorhersage mit eigenem Schlüssel", k: "weather", c: "#0ea5e9", i: "cloud", konto: "Schlüssel nötig", how: "Auf developer.accuweather.com registrieren, eine Anwendung anlegen und den API-Schlüssel hier eintragen" },
      { d: "tomorrowio", n: "Tomorrow.io", t: "Wetter und Vorhersage mit eigenem Schlüssel", k: "weather", c: "#0ea5e9", i: "cloud", konto: "Schlüssel nötig", how: KEY },
      { d: "pirateweather", n: "Pirate Weather", t: "Wetter und Stundenvorhersage mit eigenem Schlüssel, Community-Integration", k: "weather", c: "#0ea5e9", i: "cloud", konto: "Schlüssel nötig", hacs: "https://github.com/Pirate-Weather/pirate-weather-ha", note: "Von der Community gepflegt." },
      { d: "ecowitt", n: "Ecowitt", t: "Eigene Wetterstation: Wind, Regen, Temperatur vor Ort", k: "station", c: "#64748b", i: "fan", lok: 1, top: 1, s: ST + " ws90 froggit", how: "Die angezeigte Adresse in der Station unter „DIY Upload Servers → Customized“ eintragen" },
      { d: "netatmo", n: "Netatmo", t: "Eigene Wetterstation: Temperatur, Regen, Wind", k: "station", c: "#64748b", i: "fan", konto: "Netatmo-Konto nötig", s: ST, how: "Mit dem Netatmo-Konto anmelden" },
      { d: "weatherflow", n: "WeatherFlow Tempest", t: "Eigene Wetterstation direkt im Heimnetz: Wind, Regen, Blitze", k: "station", c: "#64748b", i: "fan", lok: 1, s: ST + " blitz", how: "Die Station wird im selben Netz automatisch gefunden", note: "Station und Home Assistant müssen im selben Netz sein." },
      { d: "weatherflow_cloud", n: "WeatherFlow Tempest Cloud", t: "Tempest über die Cloud, zusätzlich mit Vorhersage", k: "station", c: "#64748b", i: "fan", konto: "Schlüssel nötig", s: ST, how: "Im Tempest-Konto einen persönlichen Zugriffstoken erstellen und hier eintragen" },
    ];
  }
  /* Zuordnung der Wetter-Quellen: gehört zu Modul 9 und steht in dessen Einstellungen */
  _wxsAssign() {
    this._wxsLoad(); const H = this._hass, S = H.states, E = H.entities || {}, adm = this._admin(), W = this._wxs().cfg, L = this._wxCfg();
    const fnm = (id) => (S[id].attributes || {}).friendly_name || id, un = (id) => (S[id].attributes || {}).unit_of_measurement || "";
    const ids = Object.keys(S), dup = {}; ids.forEach((k) => { dup[fnm(k)] = (dup[fnm(k)] || 0) + 1; });
    const nm = (id) => esc(dup[fnm(id)] > 1 ? `${fnm(id)} (${id})` : fnm(id)), byDom = (d) => ids.filter((k) => (E[k] || {}).platform === d);
    const weather = ids.filter((k) => k.startsWith("weather.")), wind = [...new Set([...(W.wind && S[W.wind] ? [W.wind] : []), ...ids.filter((k) => k.startsWith("sensor.") && (S[k].attributes.device_class === "wind_speed" || /^(km\/h|m\/s|mph|kn)$/i.test(un(k))) && !/gust|boe|böe/i.test(k))])].slice(0, 12);
    /* Außentemperatur: alle Temperatursensoren, Außen-/Wetterstations-Fühler zuerst; die gewählte Entität ist immer dabei
       (sonst stand „Automatisch“ da, obwohl z. B. „Ecowitt WS90 Temperatur“ gewählt war) */
    const outLike = (k) => /au(ß|ss)en|outdoor|outside|garten|terrasse|balkon|ecowitt|ws\d|wetter|weather|station|netatmo|tempest/i.test(k + " " + (S[k].attributes.friendly_name || "") + " " + ((E[k] || {}).platform || ""));
    const tAll = ids.filter((k) => k.startsWith("sensor.") && S[k].attributes.device_class === "temperature");
    const tmp = [...new Set([...(L.outdoor && S[L.outdoor] ? [L.outdoor] : []), ...tAll.filter(outLike), ...tAll.filter((k) => !outLike(k))])].slice(0, 40);
    const off = ids.filter((k) => /^(sensor|binary_sensor)\./.test(k) && ["dwd_weather_warnings", "nina", "meteoalarm"].includes((E[k] || {}).platform));
    const notify = [...new Set([...Object.keys((H.services || {}).notify || {}).filter((n) => !["send_message", "reload", "persistent_notification"].includes(n)).sort().map((n) => "notify." + n), ...W.notify.to])];
    const opt = (ids2, cur, auto, lab) => `<option value="" ${cur ? "" : "selected"}>${esc(auto)}</option>${ids2.map((id) => `<option value="${esc(id)}" ${cur === id ? "selected" : ""}>${lab(id)}</option>`).join("")}`;
    const sel = (ico, t, f, body, dis) => `<div class="vrow"><span>${ic(ico, 15)} ${t}</span><select class="osel" style="max-width:55%;margin:0" data-f="${f}" aria-label="${t}" ${adm && !dis ? "" : "disabled"}>${body}</select></div>`;
    const multi = weather.length > 1 || wind.length > 1 || tmp.length > 1 || off.length > 1;
    return `<div class="mut sm" style="margin:0 0 4px">${multi ? "Es gibt mehrere Quellen. Standard ist „Automatisch“, du kannst eine bestimmte wählen." : "Es ist jeweils nur eine Quelle da, deshalb passt „Automatisch“."} Die Wetter-Entität und die Außentemperatur gelten auch für die Wetter-Anzeige im Dashboard.</div>
      ${sel("cloud", "Wetter", "wxsselw", opt(weather, L.entity && S[L.entity] ? L.entity : "", weather[0] ? `Automatisch (${(S[weather[0]].attributes || {}).friendly_name || weather[0]})` : "Keine gefunden", (id) => nm(id)), !weather.length)}
      ${sel("fan", "Wind", "wxsselwind", opt(wind, W.wind && S[W.wind] ? W.wind : "", "Automatisch (aus der Wetter-Entität)", (id) => `${nm(id)} · ${esc(S[id].state)} ${esc(un(id))}`), !wind.length)}
      ${sel("thermo", "Außentemperatur", "wxsselout", opt(tmp, L.outdoor && S[L.outdoor] ? L.outdoor : "", "Automatisch (aus der Wetter-Entität)", (id) => `${nm(id)} · ${esc(S[id].state)} ${esc(un(id))}`), !tmp.length)}
      ${sel("shield", "Amtliche Warnung", "wxsseloff", `<option value="" ${W.official.on && !W.official.ent ? "selected" : ""}>${off[0] ? "Automatisch (" + esc((S[off[0]].attributes || {}).friendly_name || off[0]) + ")" : "Keine gefunden"}</option>${off.map((id) => `<option value="${esc(id)}" ${W.official.on && W.official.ent === id ? "selected" : ""}>${nm(id)}</option>`).join("")}<option value="__off" ${W.official.on ? "" : "selected"}>Nicht verwenden</option>`, !off.length)}`;
  }
  _igSfCatalog() {
    return [
      { d: "xsense", n: "X-Sense", t: "Rauch-, CO-, Hitze- und Wassermelder über die X-Sense-Basisstation und die X-Sense-Cloud.", c: "#e11d48", i: "flame", top: 1, cloud: 1, konto: "X-Sense-Konto nötig", hacs: "https://github.com/Wheemer/ha-xsense" },
      { d: "zha", n: "Zigbee (ZHA)", t: "Zigbee-Melder direkt über Home Assistant, ohne Cloud", c: "#f59e0b", i: "shield", top: 1, note: "Dafür braucht Home Assistant einen Zigbee-Stick oder ein Zigbee-Gateway." },
      { d: "mqtt", n: "Zigbee2MQTT / MQTT", t: "Melder über Zigbee2MQTT oder andere MQTT-Geräte", c: "#a855f7", i: "shield", top: 1, s: "z2m mosquitto", note: "Dafür braucht es einen MQTT-Broker, zum Beispiel die App „Mosquitto broker“, und für Zigbee einen Stick." },
      { d: "homematicip_cloud", n: "Homematic IP", t: "Rauch- und Wassermelder von Homematic IP am Access Point", c: "#0ea5e9", i: "shield", top: 1, cloud: 1, konto: "Access Point nötig", s: "hmip swsd" },
      { id: "sf_shelly", d: "shelly", n: "Shelly", t: "Rauch-, Gas- und Wassermelder von Shelly im Heimnetz", c: "#2563eb", i: "shield", s: "plus smoke flood" },
      { d: "zwave_js", n: "Z-Wave", t: "Z-Wave-Melder für Rauch, CO, Gas, Hitze und Wasser", c: "#14b8a6", i: "shield", note: "Dafür braucht Home Assistant einen Z-Wave-Stick." },
      { d: "matter", n: "Matter", t: "Melder mit Matter, zum Beispiel über Thread, von vielen Marken", c: "#64748b", i: "shield", s: "thread" },
      { d: "deconz", n: "deCONZ", t: "Zigbee-Melder über Phoscon und ConBee-Stick", c: "#0d9488", i: "shield", s: "phoscon conbee dresden zigbee" },
      { d: "tuya", n: "Tuya / Smart Life", t: "Rauch-, Gas- und Wassermelder von Tuya-Marken über die Cloud", c: "#f97316", i: "shield", cloud: 1, konto: "Tuya-Konto nötig" },
    ];
  }
  /* Tibber: Strompreise direkt über die Tibber-Schnittstelle */
  _tbLoad(force) {
    if (!this._hass || this._tbBusy) return;
    if (!force && this._tbD && Date.now() - this._tbD.ts < 20000) return;
    this._tbBusy = true;
    this._hass.callWS({ type: "fenster_heizung/tb_get" }).then((r) => { this._tbD = { d: r || {}, ts: Date.now() }; }).catch(() => { this._tbD = { d: { error: true }, ts: Date.now() }; })
      .finally(() => { this._tbBusy = false; if (this._igOpen || this._wbVisible()) this._render(); });
  }
  _tb() { return (this._tbD && this._tbD.d) || {}; }
  /* Octopus Energy: Vertrag und Preise über die Kundenschnittstelle */
  _ocLoad(force) {
    if (!this._hass || this._ocBusy) return;
    if (!force && this._ocD && Date.now() - this._ocD.ts < 20000) return;
    this._ocBusy = true;
    this._hass.callWS({ type: "fenster_heizung/oc_get" }).then((r) => { this._ocD = { d: r || {}, ts: Date.now() }; }).catch(() => { this._ocD = { d: {}, ts: Date.now() }; })
      .finally(() => { this._ocBusy = false; if (this._igOpen || this._wbVisible()) this._render(); });
  }
  _oc() { return (this._ocD && this._ocD.d) || {}; }
  /* Direkt verbundene Anbieter mit wechselnden Preisen und der, den Modul 8 gerade nutzt */
  _anbieter() {
    const T = this._tb(), O = this._oc(), da = [];
    if (T.connected) da.push({ id: "tibber", n: "Tibber", home: T.home || "Zuhause", res: T.res || "h" });
    if (O.connected && O.art !== "fest") da.push({ id: "octopus", n: "Octopus Energy", home: O.home || "", res: O.res || "h" });
    const w = this._wb().planSrc, t = this._tfD && this._tfD.d && this._tfD.d.cfg && this._tfD.d.cfg.src;
    return { da, jetzt: da.find((x) => x.id === w) || da.find((x) => x.id === t) || da[0] || null };
  }
  _ocWahl(I) { const L = (I.ocTest && I.ocTest.homes) || (I.oc.email || I.oc.pw ? [] : this._oc().homes) || []; return { L, v: L.find((x) => x.id === I.oc.home) || L[0] || null }; }
  _igOcModal() {
    const I = this._igS, d = I.oc, t = I.ocTest, O = this._oc(), { L, v } = this._ocWahl(I), inp = (f, ty, w, ph, l, ac) => `<input class="osel" type="${ty}" data-f="${f}" maxlength="200" value="${esc(w)}" placeholder="${esc(ph)}" aria-label="${l}" autocomplete="${ac}" autocapitalize="none" spellcheck="false" style="margin-bottom:8px">`;
    const bis = v && v.min != null ? ` · heute ${num(v.min, 1)} bis ${num(v.max, 1)} ct/kWh` : "", kasten = (ok, b, s) => `<div class="otr"><span class="oav" style="width:36px;height:36px;background:${ok ? "#22c55e" : "#f87171"}">${ic(ok ? "check" : "alert", 18)}</span><div class="opi"><b>${b}</b><small>${s}</small></div></div>`;
    const ART = { dyn: "Dynamischer Tarif", fenster: "Preise nach Uhrzeit", fest: "Fester Preis", leer: "Noch ohne Preise" };
    const ok = !!v && v.art !== "fest" && ((t && t.ok) || O.connected);
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true" aria-label="Octopus Energy">
      <div class="sh"><div><b>Octopus Energy</b><span>Strompreise aus deinem Vertrag · Deutschland</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("shield", 15)}Kundenkonto</div>
      ${inp("igocmail", "email", d.email, O.connected ? `Gespeichert: ${O.user || ""}` : "E-Mail deines Octopus-Kontos", "E-Mail", "off")}${inp("igocpw", "password", d.pw, O.connected ? "Gespeichert – zum Ändern neu eingeben" : "Passwort deines Octopus-Kontos", "Passwort", "off")}
      <div class="mut sm">Es sind dieselben Zugangsdaten wie auf der Octopus-Webseite und in der App. Einen eigenen Schlüssel wie bei Tibber gibt es dafür nicht.</div>
      <div class="foot2" style="margin:10px 0"><button class="btn2" data-act="igoctest" ${I.busy ? "disabled" : ""}>${ic("check", 16)} ${I.busy ? "Prüfe …" : "Verbindung testen"}</button></div>
      ${t && !t.ok ? kasten(false, "Keine Verbindung", esc(t.error || "Keine Antwort von Octopus")) : !t && O.connected && O.error ? kasten(false, "Zuletzt fehlgeschlagen", esc(O.error)) : ""}
      ${v ? kasten(true, t ? "Verbindung steht" : "Verbunden", `${esc(v.tarif)} · ${ART[v.art] || ""}${v.price_now != null ? ` · jetzt ${num(v.price_now, 1)} ct/kWh` : ""}${bis}${v.art === "dyn" ? ` · morgen ${v.tomorrow ? "vorhanden" : "noch nicht veröffentlicht"}` : ""}`) : ""}
      ${L.length > 1 ? `<div class="lsec">${ic("energy", 15)}Vertrag wählen</div><div class="gschips">${L.map((h) => `<button class="gsch ${v.id === h.id ? "sel" : ""}" data-act="igochome" data-k="${esc(h.id)}" aria-pressed="${v.id === h.id}">${esc(h.name)}</button>`).join("")}</div>` : ""}
      ${v && v.fenster && v.fenster.length ? `<div class="lsec">${ic("clock", 15)}Deine Preise nach Uhrzeit</div>${v.fenster.map((f) => `<div class="vrow"><span>${esc(f.name)}<small class="mut" style="display:block">${f.zeit.length ? f.zeit.map((z) => esc(z) + " Uhr").join(", ") : "übrige Zeit"}</small></span><b>${num(f.ct, 1)} ct/kWh</b></div>`).join("")}` : ""}
      ${v && v.art === "fest" ? `<div class="gst on">${ic("info", 15)}<span>Dein Tarif kostet rund um die Uhr gleich viel. Für die Planung nach Preis bringt die Verbindung nichts. Trage den Preis als Festpreis unter Einstellungen → Haus → Preise &amp; Tarif ein.</span></div>` : ""}
      ${v && v.selbst ? `<div class="gst on">${ic("alert", 15)}<span><b>Octopus steuert hier das Laden selbst.</b> Lass in Modul 8 die Planung aus, sonst schalten beide gegeneinander. Zeiten, die Octopus zusätzlich freigibt, kennt Strom &amp; Wärme nicht.</span></div>` : ""}
      ${v && v.art !== "fest" ? `<div class="lsec" style="margin-top:12px">${ic("chart", 15)}Preisauflösung</div>
      <div class="tbvar" style="grid-template-columns:repeat(2,1fr)">${[["h", "Stundenmittel", "Ein Preis pro Stunde. Übersichtlich, mit weniger Schaltvorgängen."], ["q", "Viertelstunden", "Die genauen Preise von Octopus. Der Plan nutzt auch kurze Preistäler."]].map(([k, n, x]) => `<button class="${d.res === k ? "sel" : ""}" data-act="igocres" data-k="${k}" aria-pressed="${d.res === k}"><svg viewBox="0 0 120 44" width="100%" height="44" aria-hidden="true">${this._tbMini(k)}</svg><b>${n}</b><small>${x}</small></button>`).join("")}</div>` : ""}
      <div class="gst">${ic("info", 15)}E-Mail und Passwort liegen nur in deinem Home Assistant und gehen nur an die Schnittstelle von Octopus. In den Sicherungen von Strom &amp; Wärme stehen sie nie. Abgerufen werden nur Vertrag und Preise.</div>
      <div class="foot2" style="margin-top:14px">${O.connected ? `<button class="btn2 dng" data-act="igocrm">${ic("trash", 16)} Entfernen</button>` : `<button class="btn2" data-act="close">Abbrechen</button>`}<button class="btn2 pri" data-act="igocsave" ${ok && !I.busy ? "" : "disabled"}>Speichern</button></div></div>`;
  }
  _igOcAct(a, b) {
    const I = this._igS, zu = () => { const h = this._modal && this._modal.heim; this._modal = h ? { type: h } : null; this._renderModal(); return h; };
    if (a === "igoc") { const O = this._oc(); I.oc = { email: "", pw: "", home: O.home_id || "", res: O.res || "h" }; I.ocTest = null; I.busy = false; this._modal = { type: "igoc" }; this._renderModal(); this._ocLoad(true); return; }
    if (!I.oc) return;
    if (a === "igoctest") {
      const f = (n) => { const x = this.shadowRoot.querySelector(`[data-f="${n}"]`); return x ? x.value : ""; }, d = I.oc; d.email = f("igocmail").trim(); d.pw = f("igocpw");
      I.busy = true; I.ocTest = null; this._renderModal();
      this._hass.callWS({ type: "fenster_heizung/oc_test", email: d.email, pw: d.pw }).then((r) => { if (I.oc !== d) return; I.ocTest = r; const L = (r && r.homes) || []; if (r && r.ok && !L.some((h) => h.id === d.home)) d.home = (L[0] || {}).id || ""; })
        .catch(() => { if (I.oc === d) I.ocTest = { ok: false, error: "Keine Antwort von Home Assistant" }; }).finally(() => { I.busy = false; if (this._modal && this._modal.type === "igoc") this._renderModal(); });
    }
    else if (a === "igocres") { I.oc.res = b.dataset.k; this._renderModal(); }
    else if (a === "igochome") { I.oc.home = b.dataset.k; this._renderModal(); }
    else if (a === "igocsave" || a === "igocrm") {
      const d = I.oc, rm = a === "igocrm", neu = I.ocTest && I.ocTest.ok && d.email && d.pw, w = this._ocWahl(I).v;
      this._hass.callWS({ type: "fenster_heizung/oc_set", ...(rm ? { email: "", pw: "" } : neu ? { email: d.email, pw: d.pw } : {}), home: rm ? "" : (w && w.id) || d.home, res: d.res })
        .then((r) => { this._ocD = { d: r || {}, ts: Date.now() }; this._toast(rm ? "Octopus Energy entfernt" : "Octopus Energy gespeichert"); this._render(); }).catch(() => this._toast("Octopus Energy konnte nicht gespeichert werden"));
      I.oc = { email: "", pw: "", home: "", res: "h" }; I.ocTest = null;
      if (zu()) setTimeout(() => this._tfLoad(true), 1500);
    }
  }
  _tbMini(k) {
    const pr = [20, 19, 17, 15, 14, 14, 15, 18, 24, 30, 33, 31, 27, 22, 18, 16, 16, 18, 24, 28, 25, 21, 19, 18]; // Beispielverlauf
    if (k === "h") return pr.filter((_, i) => i % 4 === 0).map((v, i) => `<rect x="${3 + i * 19.5}" y="${42 - v}" width="16" height="${v}" rx="2" fill="#f59e0b"/>`).join("");
    if (k === "q") return pr.map((v, i) => `<rect x="${3 + i * 4.9}" y="${42 - v}" width="3.6" height="${v}" rx="1" fill="#f59e0b"/>`).join("");
    const col = (v) => v < 17 ? "#2dd4bf" : v < 25 ? "#a3a3a3" : "#f87171";
    return pr.filter((_, i) => i % 2 === 0).map((v, i) => `<rect x="${3 + i * 9.8}" y="${v < 17 ? 18 : v < 25 ? 26 : 34}" width="8.6" height="${v < 17 ? 24 : v < 25 ? 16 : 8}" rx="2" fill="${col(v)}"/>`).join("");
  }
  _igTbModal() {
    const I = this._igS, d = I.tb, t = I.tbTest, T = this._tb();
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Tibber</b><span>Strompreise über die Tibber-Schnittstelle</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("shield", 15)}Zugriffstoken</div>
      <input class="osel" type="password" data-f="igtbtok" maxlength="200" value="${esc(d.token)}" placeholder="${T.connected ? "Gespeichert – zum Ändern neu eingeben" : "Persönlicher Zugriffstoken von Tibber"}" aria-label="Zugriffstoken" autocomplete="off" spellcheck="false">
      <div class="mut sm">Den Token erstellst du auf developer.tibber.com nach der Anmeldung mit deinem Tibber-Konto (Bereich „Create token“).</div>
      <div class="foot2" style="margin:10px 0"><button class="btn2" data-act="igtbtest" ${I.busy || !d.token ? "disabled" : ""}>${ic("check", 16)} ${I.busy ? "Prüfe …" : "Verbindung testen"}</button></div>
      ${t ? `<div class="otr"><span class="oav" style="width:36px;height:36px;background:${t.ok ? "#22c55e" : "#f87171"}">${ic(t.ok ? "check" : "alert", 18)}</span><div class="opi"><b>${t.ok ? "Verbindung steht" : "Keine Verbindung"}</b><small>${t.ok ? `${esc(t.home || "Zuhause")} · jetzt ${num(t.price_now, 1)} ct/kWh · heute ${num(t.min, 1)} bis ${num(t.max, 1)} ct/kWh · morgen ${t.tomorrow ? "vorhanden" : "noch nicht veröffentlicht"}` : esc(t.error || "Der Token wurde nicht akzeptiert")}</small></div></div>` : ""}
      ${t && t.ok && (t.homes || []).length > 1 ? `<div class="lsec">${ic("energy", 15)}Zuhause wählen</div><div class="gschips">${t.homes.map((h) => `<button class="gsch ${d.home === h.id ? "sel" : ""}" data-act="igtbhome" data-k="${esc(h.id)}" aria-pressed="${d.home === h.id}">${esc(h.name)}</button>`).join("")}</div>` : ""}
      <div class="lsec" style="margin-top:12px">${ic("chart", 15)}Preisauflösung</div>
      <div class="tbvar">${[["h", "Stundenmittel", "Ein Preis pro Stunde (Mittel aus vier Viertelstunden). Übersichtlich und stabil, empfohlen."], ["q", "Viertelstunden", "Die genauen 15-Minuten-Preise von Tibber. Der Plan nutzt auch kurze Preistäler, braucht aber mehr Schaltvorgänge."], ["lvl", "Preisstufen", "Nur Tibbers Einstufung (sehr günstig bis teuer). Lädt in günstigen Stufen, ohne genaue Preise zu rechnen. Kosten in der Statistik sind dann grob."]].map(([k, t, x]) => `<button class="${d.res === k ? "sel" : ""}" data-act="igtbres" data-k="${k}" aria-pressed="${d.res === k}"><svg viewBox="0 0 120 44" width="100%" height="44" aria-hidden="true">${this._tbMini(k)}</svg><b>${t}</b><small>${x}</small></button>`).join("")}</div>
      <div class="gst">${ic("info", 15)}Der Token wird nur in Home Assistant gespeichert und nur an api.tibber.com gesendet. Es werden ausschließlich die Strompreise abgerufen, keine Verbrauchsdaten.</div>
      <div class="foot2" style="margin-top:14px">${T.connected ? `<button class="btn2 dng" data-act="igtbrm">${ic("trash", 16)} Entfernen</button>` : `<button class="btn2" data-act="close">Abbrechen</button>`}<button class="btn2 pri" data-act="igtbsave" ${(t && t.ok) || (T.connected && !d.token) ? "" : "disabled"}>Speichern</button></div></div>`;
  }
  /* KEBA KeContact direkt (UDP 7090): IP, Verbindung testen, gesperrte Wallbox freigeben, Phasen, speichern */
  _igKebaModal() {
    const K = this._igS.kb, d = K.draft, t = K.test, c = this._wb();
    const blk = t && t.ok && t.ena_user === 0 && t.car !== 1, sys = t && t.ok && t.ena_user === 1 && t.ena_sys === 0 && t.car !== 1;
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>KEBA KeContact</b><span>Direkte Verbindung im lokalen Netzwerk (UDP 7090) · Beta</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("energy", 15)}IP-Adresse</div>
      <input class="osel" type="text" inputmode="decimal" data-f="igkbip" maxlength="64" value="${esc(d.ip)}" placeholder="z. B. 192.168.1.57" aria-label="IP-Adresse" autocomplete="off">
      <div class="mut sm">Die Adresse findest du in deinem Router. Voraussetzung: DIP-Schalter 1.3 der KEBA auf ON. Es sind nur Adressen im lokalen Netz erlaubt.</div>
      <div class="foot2" style="margin:10px 0"><button class="btn2" data-act="igkbtest" ${K.busy ? "disabled" : ""}>${ic("check", 16)} ${K.busy ? "Prüfe …" : "Verbindung testen"}</button></div>
      ${t ? `<div class="otr"><span class="oav" style="width:36px;height:36px;background:${t.ok ? "#22c55e" : "#f87171"}">${ic(t.ok ? "check" : "alert", 18)}</span><div class="opi"><b>${t.ok ? "Verbindung steht" : "Keine Antwort"}</b><small>${t.ok ? `${esc(t.type || "KEBA")} · Seriennr. ${esc(t.serial || "–")} · Firmware ${esc(t.fw || "–")}` : esc(t.error || "Prüfe IP-Adresse und DIP-Schalter 1.3.")}</small></div></div>
      ${t.ok ? `<div class="mut sm" style="margin:4px 0 8px">${esc(t.car_text || "–")}${t.power != null ? " · " + num(t.power / 1000, 1) + " kW" : ""} · Freigabe ${t.ena_user === 1 ? "an" : "aus"}${t.set_a ? " · " + t.set_a + " A eingestellt" : ""}${t.ama ? " · höchstens " + t.ama + " A (DIP/Kabel)" : ""}</div>` : ""}` : ""}
      ${blk ? `<div class="gst on" style="align-items:flex-start">${ic("alert", 15)}<span><b>Die Wallbox ist gesperrt.</b> Das Laden wurde über die Schnittstelle ausgeschaltet – womöglich von einer anderen Steuerung (z. B. SolarEdge-App, evcc, Automation). Ein Neustart der Wallbox hebt das nicht auf.<br><button class="btn2" data-act="igkbfree" style="margin-top:8px" ${K.busy ? "disabled" : ""}>Jetzt freigeben</button></span></div>` : ""}
      ${sys ? `<div class="gst on" style="align-items:flex-start">${ic("info", 15)}<span>Die Freigabe ist an, die Wallbox ist aber anders gesperrt (Freigabe-Eingang X1, Karte/RFID oder Rückfall bei Funkstille). Bitte an der Wallbox bzw. in ihrer App prüfen.</span></div>` : ""}
      <div class="vrow"><span>Die Wallbox lädt mit<small class="mut" style="display:block">Die KEBA kann die Phasen nicht selbst umschalten. Die Regelung rechnet fest mit dieser Anzahl.</small></span><div class="gschips" style="flex:none">${[1, 3].map((p) => `<button class="gsch ${d.ph === p ? "sel" : ""}" data-act="igkbph" data-k="${p}" aria-pressed="${d.ph === p}">${p} ${p === 1 ? "Phase" : "Phasen"}</button>`).join("")}</div></div>
      <div class="mut sm" style="margin:8px 0 4px">Name in Modul 8</div><input class="otxt" type="text" maxlength="40" data-f="igkbn" value="${esc(d.name)}" placeholder="${esc((t && t.ok && t.type) || "KEBA KeContact")}" aria-label="Name der Wallbox">
      <div class="gst">${ic("info", 15)}<span>Es werden nur Status und Ladeeinstellungen der Wallbox gelesen und gesetzt, keine Daten an Dritte. Die HA-Integration „KEBA KeContact“ muss entfernt sein (gleicher Port). Eine go-e oder „Andere Wallbox“ wird dabei ersetzt.</span></div>
      <div class="foot2" style="margin-top:14px">${this._wbKeba(c) && c.ip ? `<button class="btn2 dng" data-act="igkbrm">${ic("trash", 16)} Entfernen</button>` : `<button class="btn2" data-act="close">Abbrechen</button>`}<button class="btn2 pri" data-act="igkbsave" ${t && t.ok ? "" : "disabled"}>Speichern</button></div></div>`;
  }
  /* Info „Welche Wallbox passt?“: unterstützte Wallboxen und was jeweils geht (Liste der HA-Integrationen kommt aus dem Backend) */
  _igWbInfoModal() {
    const tab = this._wbInfoTab || "all", known = (this._wbSnap().known || []);
    const cap = (on, t) => `<span class="wbcap ${on === true ? "y" : on === false ? "n" : ""}">${esc(t)}</span>`;
    const row = (n, d, caps) => `<div class="wbir"><div><b>${n}</b><small>${d}</small></div><div class="wbcaps">${caps}</div></div>`;
    const lvl = (t, k) => `<span class="wblv ${k}">${t}</span>`;
    const tabs = [["all", "Übersicht"], ["how", "Was geht wie?"], ["own", "Meine ist nicht dabei"]];
    let body = "";
    if (tab === "all") body = `
      <div class="wbig"><div class="wbih"><b>Direkt im Heimnetz</b>${lvl("Voll steuerbar", "l1")}</div><div class="mut sm">Ohne Cloud und ohne weitere Integration. Einrichten im Store.</div>
        ${row("go-e Charger", "Gemini, HOME, V3/V4 · lokale API", cap(true, "An/Aus") + cap(true, "Strom") + cap(true, "Phasen") + cap(true, "RFID") + cap(true, "Energie"))}
        ${row("KEBA KeContact", "P20/P30 · auch SolarEdge EV Charger, BMW, Audi, Porsche · UDP, DIP-Schalter 1.3 · Beta", cap(true, "An/Aus") + cap(true, "Strom") + cap(false, "Phasen") + cap(false, "RFID") + cap(true, "Energie"))}</div>
      <div class="wbig"><div class="wbih"><b>Über Home Assistant</b>${lvl("Je nach Integration", "l2")}</div><div class="mut sm">Die Wallbox braucht eine eigene HA-Integration. Der Assistent unter „Andere Wallbox“ erkennt diese und schlägt die Entitäten vor:</div>
        <div class="wbnames">${known.map((n) => `<span>${esc(n)}</span>`).join("")}</div>
        <div class="mut sm" style="margin-top:8px">Regeln geht nur, wenn die Integration einen <b>Schalter</b> (Laden an/aus) und eine <b>Zahl</b> für den Ladestrom anbietet. Sonst zeigt Modul 8 die Wallbox nur an. Die HA-Integration „Keba Charging Station“ kann das nicht – für die KEBA gibt es den direkten Anschluss.</div></div>
      <div class="wbig"><div class="wbih"><b>Jede andere Wallbox</b>${lvl("Von Hand", "l3")}</div><div class="mut sm">Unter „Andere Wallbox“ die Entitäten selbst wählen – siehe „Meine ist nicht dabei“.</div></div>
      <div class="mut sm" style="margin-top:6px">${cap(true, "grün")} geht · ${cap(false, "durchgestrichen")} geht nicht · „Phasen“ = automatische Umschaltung 1↔3</div>`;
    else if (tab === "how") body = `
      ${row("Laden an/aus", "Pflicht zum Regeln. Ohne: nur Anzeige.", cap(true, "go-e") + cap(true, "KEBA") + cap(null, "HA: Schalter"))}
      ${row("Ladestrom", "Für „Sonne“: der Strom folgt dem Überschuss.", cap(true, "go-e") + cap(true, "KEBA") + cap(null, "HA: Zahl"))}
      ${row("Phasen umschalten", "Laden mit Sonne schon ab etwa 1,4 kW.", cap(true, "go-e") + cap(false, "KEBA") + cap(null, "HA: Auswahl"))}
      ${row("RFID-Karten → Fahrzeug", "Sonst wird das Fahrzeug fest zugeordnet.", cap(true, "go-e") + cap(false, "KEBA") + cap(false, "HA"))}
      ${row("Energie je Ladung", "Für Ladestatistik und Kosten.", cap(true, "go-e") + cap(true, "KEBA") + cap(null, "HA: Sensor"))}
      <div class="mut sm" style="margin-top:8px">Sonne, Strompreis, Preissperre, Ladeplan, Abfahrtszeit und Hausanschluss-Schutz gehen mit jeder Wallbox, die Laden an/aus und Ladestrom kann.</div>`;
    else body = `
      <div class="stost"><b>1</b><span>Prüfe, ob es für deine Wallbox eine Home-Assistant-Integration gibt (Marketplace oder Einstellungen → Geräte &amp; Dienste) und richte sie ein.</span></div>
      <div class="stost"><b>2</b><span>Öffne im Store „Andere Wallbox“. Wird sie nicht erkannt, wähle die Entitäten selbst: einen Schalter für Laden an/aus, eine Zahl für den Ladestrom, optional Leistung, Status und Energie.</span></div>
      <div class="stost"><b>3</b><span>Gibt es keinen Schalter oder keine Zahl, gehen auch eigene Helfer (<code>input_boolean</code> + <code>input_number</code>) mit einer Automation, die sie an die Wallbox weitergibt.</span></div>
      <div class="stost"><b>4</b><span>Klappt es nicht oder soll deine Wallbox direkt unterstützt werden: Schreib uns über den Support im Menü, mit Hersteller, Modell und der verwendeten Integration.</span></div>`;
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Welche Wallbox passt?</b><span>Modul 8 · Elektroauto &amp; Wallbox</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="gschips" style="margin-bottom:10px">${tabs.map(([k, t]) => `<button class="gsch ${tab === k ? "sel" : ""}" data-act="igwbitab" data-k="${k}" aria-pressed="${tab === k}">${t}</button>`).join("")}</div>
      ${body}
      <div class="foot2" style="margin-top:14px"><button class="btn2" data-act="close">Schließen</button>${this._admin() ? `<button class="btn2 pri" data-act="igopen">Zum Store</button>` : ""}</div></div>`;
  }
  _igKbTest(free) {
    const K = this._igS.kb; K.busy = true; this._renderModal();
    this._hass.callWS({ type: "fenster_heizung/wb_keba_test", ip: (K.draft.ip || "").trim(), free: !!free }).then((r) => { K.test = r; if (free && r && r.ok) this._toast(r.ena_user === 1 ? "Freigabe gesendet" : "Freigabe gesendet – die Wallbox meldet weiter „aus“"); })
      .catch(() => { K.test = { ok: false, error: "Keine Antwort von Home Assistant" }; }).finally(() => { K.busy = false; if (this._modal && this._modal.type === "igkeba") this._renderModal(); });
  }
  _igGoeModal() {
    const I = this._igS, d = I.draft, t = I.test, c = this._wb();
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>go-e Charger</b><span>Direkte Verbindung im lokalen Netzwerk</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("energy", 15)}IP-Adresse</div>
      <input class="osel" type="text" inputmode="decimal" data-f="igip" maxlength="64" value="${esc(d.ip)}" placeholder="z. B. 192.168.1.45" aria-label="IP-Adresse" autocomplete="off">
      <div class="mut sm">Die Adresse findest du in der go-e-App oder in deinem Router. Es sind nur Adressen im lokalen Netz erlaubt.</div>
      <div class="foot2" style="margin:10px 0"><button class="btn2" data-act="igtest" ${I.busy ? "disabled" : ""}>${ic("check", 16)} ${I.busy ? "Prüfe …" : "Verbindung testen"}</button></div>
      ${t ? `<div class="otr"><span class="oav" style="width:36px;height:36px;background:${t.ok ? "#22c55e" : "#f87171"}">${ic(t.ok ? "check" : "alert", 18)}</span><div class="opi"><b>${t.ok ? "Verbindung steht" : "Keine Antwort"}</b><small>${t.ok ? `${esc(t.type || "go-e")} · Seriennummer ${esc(t.serial || "–")} · Firmware ${esc(t.fw || "–")}` : esc(t.error || "Prüfe IP-Adresse, WLAN der Wallbox und ob die lokale HTTP-API in der App aktiv ist.")}</small></div></div>` : ""}
      <div class="gst">${ic("info", 15)}Es werden nur Status und Ladeeinstellungen der Wallbox gelesen und gesetzt. Es werden keine Daten an Dritte gesendet.</div>
      <div class="foot2" style="margin-top:14px">${c.ip ? `<button class="btn2 dng" data-act="igrm">${ic("trash", 16)} Entfernen</button>` : `<button class="btn2" data-act="close">Abbrechen</button>`}<button class="btn2 pri" data-act="igsave" ${t && t.ok ? "" : "disabled"}>Speichern</button></div></div>`;
  }
  /* Andere Wallbox über Home Assistant (B5): Integration suchen, Entitäten je Rolle vorschlagen, testen, speichern */
  _igWbRoles() {
    return [["switch", "Laden an/aus", "Schalter, der die Ladung erlaubt oder pausiert. Ohne ihn wird nur angezeigt.", ["switch.", "input_boolean."], true],
      ["current", "Ladestrom (A)", "Zahl-Entität für den Ladestrom. Ohne sie lädt die Wallbox mit ihrem eigenen Strom.", ["number.", "input_number."], true],
      ["power", "Ladeleistung", "Sensor in W oder kW.", ["sensor."], true], ["status", "Status", "Zustand der Wallbox, z. B. „charging“ oder „completed“.", ["sensor."], false],
      ["plug", "Auto angesteckt", "Optional, wenn der Status das nicht zeigt.", ["binary_sensor.", "sensor."], false], ["phase", "Phasen", "Auswahlfeld für 1 oder 3 Phasen (optional).", ["select."], false],
      ["energy", "Energie dieser Ladung", "Optional, in kWh.", ["sensor."], false], ["total", "Zählerstand", "Optional, in kWh.", ["sensor."], false]];
  }
  _igWbhaModal() {
    const W = this._igS.wbha, d = W.draft, t = W.test, c = this._wb(), st = this._hass.states, ids = Object.keys(st), it = (W.items || []).find((x) => x.plat === d.plat);
    const roles = this._igWbRoles(), mine = it ? it.ents.map((e) => e.eid) : [];
    const card = (x) => `<button class="igwb ${d.plat === x.plat ? "sel" : ""}" data-act="igwbplat" data-k="${esc(x.plat)}" aria-pressed="${d.plat === x.plat}"><span class="igwbi">${this._gx("wallbox", 34)}</span><span class="igwbt"><b>${esc(x.name)}</b><small>${esc(x.dev || x.plat)} · ${x.ents.length} Entitäten${x.ctrl ? "" : " · kein Schalter gefunden"}</small></span>${x.known ? `<em class="sxc ok">bekannt</em>` : ""}</button>`;
    const sel = (r) => { const o = ids.filter((e) => r[3].some((p) => e.startsWith(p))); o.sort((a, b) => (mine.includes(b) ? 1 : 0) - (mine.includes(a) ? 1 : 0)); return `<div class="igwr"><div><b>${r[1]}${r[4] ? "" : ` <span class="mut sm">optional</span>`}</b><small class="mut">${r[2]}</small></div>${this._wzSel(o, d.ent[r[0]] || "", "igwe", `data-k="${r[0]}"`, "– keine –", new RegExp((it ? it.plat : "wallbox") + "|charg|lade", "i"))}</div>`; };
    const ok = !!(d.ent.switch || d.ent.current);
    return `<div class="ov" data-act="close"></div><div class="sheet wide" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Andere Wallbox</b><span>Über ihre Home-Assistant-Integration · Beta</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="lsec">${ic("search", 15)}1 · Wallbox wählen</div>
      ${W.busy && !W.items ? `<div class="mut sm">Suche Wallboxen in Home Assistant …</div>` : (W.items || []).length ? `<div class="igwbl">${W.items.map(card).join("")}</div>` : `<div class="gst on">${ic("info", 15)}<span>Keine Wallbox-Integration gefunden. Richte zuerst die Integration deiner Wallbox in Home Assistant ein. Du kannst die Entitäten unten auch von Hand wählen.</span></div>`}
      ${it && it.direct === "keba" ? `<div class="stowarn" style="align-items:flex-start">${ic("alert", 16)}<span><b>Diese Integration kann die KEBA nicht steuern.</b> Die HA-Integration „KEBA KeContact“ bietet keinen Schalter und keine Zahl für den Ladestrom – Modul 8 könnte nur anzeigen. Nimm stattdessen den direkten Anschluss „KEBA KeContact“ im Store. Dafür muss diese HA-Integration entfernt werden (gleicher Port 7090).<br><button class="btn2 pri" data-act="igkeba" style="margin-top:8px">Zu „KEBA KeContact“</button></span></div>` : ""}
      <div class="lsec">${ic("sliders", 15)}2 · Entitäten prüfen</div>
      <div class="mut sm" style="margin:0 0 6px">${it ? `Vorschläge für ${esc(it.name)} sind eingetragen – bitte kurz prüfen.` : "Wähle die Entitäten deiner Wallbox."}</div>
      ${roles.map(sel).join("")}
      ${!d.ent.phase ? `<div class="vrow"><span>Die Wallbox lädt mit<small class="mut" style="display:block">Ohne Phasen-Entität rechnet die Regelung fest mit dieser Anzahl.</small></span><div class="gschips" style="flex:none">${[1, 3].map((p) => `<button class="gsch ${d.ph === p ? "sel" : ""}" data-act="igwbph" data-k="${p}" aria-pressed="${d.ph === p}">${p} ${p === 1 ? "Phase" : "Phasen"}</button>`).join("")}</div></div>` : ""}
      <div class="mut sm" style="margin:8px 0 4px">Name in Modul 8</div><input class="otxt" type="text" maxlength="40" data-f="igwbn" value="${esc(d.name)}" placeholder="${esc(it ? it.name : "Wallbox")}" aria-label="Name der Wallbox">
      <div class="lsec">${ic("check", 15)}3 · Testen</div>
      <div class="foot2" style="margin:4px 0 8px"><button class="btn2" data-act="igwbtest" ${ok && !W.busy ? "" : "disabled"}>${ic("check", 16)} ${W.busy && W.items ? "Lese …" : "Werte lesen"}</button></div>
      ${t ? `<div class="otr"><span class="oav" style="width:36px;height:36px;background:${t.ok ? "#22c55e" : "#f87171"}">${ic(t.ok ? "check" : "alert", 18)}</span><div class="opi"><b>${t.ok ? `${esc(t.car_text || "–")} · ${t.power != null ? num(t.power / 1000, 1) + " kW" : "keine Leistung"}` : "Nicht lesbar"}</b><small>${t.ok ? `Laden ${t.on ? "an" : "aus"}${t.set_a != null ? " · " + t.set_a + " A eingestellt" : ""}${t.ctrl ? "" : " · nur Anzeige (kein Schalter)"}` : esc(t.error || "")}</small></div></div>` : ""}
      <div class="gst">${ic("info", 15)}<span>Gesteuert wird über die Aktionen der Integration (Schalter, Zahl, Auswahl). Es werden keine Daten an Dritte gesendet. Eine go-e, die hier schon direkt verbunden ist, wird dabei ersetzt.</span></div>
      <div class="foot2" style="margin-top:14px">${this._wbHa(c) && this._wbOn(c) ? `<button class="btn2 dng" data-act="igwbrm">${ic("trash", 16)} Entfernen</button>` : `<button class="btn2" data-act="close">Abbrechen</button>`}<button class="btn2 pri" data-act="igwbsave" ${ok ? "" : "disabled"}>Speichern</button></div></div>`;
  }
  _igWbScan() {
    const W = this._igS.wbha; W.busy = true;
    this._hass.callWS({ type: "fenster_heizung/wb_scan" }).then((r) => { W.items = (r && r.items) || []; if (!W.draft.plat && W.items.length && !Object.values(W.draft.ent).some(Boolean)) this._igWbPick(W.items[0].plat); })
      .catch(() => { W.items = []; }).finally(() => { W.busy = false; if (this._modal && this._modal.type === "igwbha") this._renderModal(); });
  }
  _igWbPick(plat) { const W = this._igS.wbha, it = (W.items || []).find((x) => x.plat === plat); if (!it) return; W.draft = { ...W.draft, plat, name: W.draft.name || it.dev || it.name, ent: { ...it.guess } }; W.test = null; }
  _igAct(a, b) {
    const I = this._igS || (this._igS = { draft: { ip: "" }, test: null, busy: false, tb: { token: "", home: "", res: "h" }, tbTest: null });
    if (!I.tb) I.tb = { token: "", home: "" };
    if (a.startsWith("igoc")) return this._igOcAct(a, b);
    if (a === "igopen") { this._igOpen = true; this._stOpen = false; this._sto = { q: "", c: "all" }; this._modal = null; this._renderModal(); this._render(); }
    else if (a === "igback") { this._igOpen = false; this._render(); }
    else if (a === "iggoe") { I.draft = { ip: this._wb().ip }; I.test = null; this._modal = { type: "iggoe" }; this._renderModal(); }
    else if (a === "igtest") {
      I.busy = true; this._renderModal();
      this._hass.callWS({ type: "fenster_heizung/wb_test", ip: (I.draft.ip || "").trim() }).then((r) => { I.test = r; }).catch(() => { I.test = { ok: false, error: "Keine Antwort von Home Assistant" }; })
        .finally(() => { I.busy = false; if (this._modal && this._modal.type === "iggoe") this._renderModal(); });
    }
    else if (a === "igtb") { I.tb = { token: "", home: this._tb().home_id || "", res: this._tb().res || "h" }; I.tbTest = null; this._modal = { type: "igtb" }; this._renderModal(); }
    else if (a === "igtbtest") {
      I.busy = true; this._renderModal();
      this._hass.callWS({ type: "fenster_heizung/tb_test", token: (I.tb.token || "").trim() }).then((r) => { I.tbTest = r; if (r && r.ok && !I.tb.home) I.tb.home = ((r.homes || [])[0] || {}).id || ""; }).catch(() => { I.tbTest = { ok: false, error: "Keine Antwort von Home Assistant" }; })
        .finally(() => { I.busy = false; if (this._modal && this._modal.type === "igtb") this._renderModal(); });
    }
    else if (a === "igtbres") { I.tb.res = b.dataset.k; this._renderModal(); }
    else if (a === "igtbhome") { I.tb.home = b.dataset.k; this._renderModal(); }
    else if (a === "igtbsave") { this._hass.callWS({ type: "fenster_heizung/tb_set", ...(I.tb.token.trim() ? { token: I.tb.token.trim() } : {}), home: I.tb.home, res: I.tb.res || "h" }).then(() => this._tbLoad(true)).catch(() => {}); const h = this._modal && this._modal.heim; this._modal = h ? { type: h } : null; if (h) setTimeout(() => this._tfLoad(true), 1500); this._renderModal(); this._toast("Tibber gespeichert"); }
    else if (a === "igtbrm") { this._hass.callWS({ type: "fenster_heizung/tb_set", token: "", home: "" }).then(() => this._tbLoad(true)).catch(() => {}); this._modal = null; this._renderModal(); this._toast("Tibber entfernt"); }
    else if (a === "igkeba") { const c = this._wb(), w = c.wbx || {}, k = w.kind === "keba"; I.kb = { draft: { ip: k ? c.ip : "", name: k ? w.name : "", ph: w.ph === 1 ? 1 : 3 }, test: null, busy: false }; this._modal = { type: "igkeba" }; this._renderModal(); }
    else if (a === "igwbinfo") { this._wbInfoTab = "all"; this._modal = { type: "igwbinfo" }; this._renderModal(); }
    else if (a === "igwbitab") { this._wbInfoTab = b.dataset.k; this._renderModal(); }
    else if (a === "igkbtest") this._igKbTest(false);
    else if (a === "igkbfree") this._igKbTest(true);
    else if (a === "igkbph") { I.kb.draft.ph = Number(b.dataset.k); this._renderModal(); }
    else if (a === "igkbsave") { const d = I.kb.draft; this._wbSave({ ip: d.ip.trim(), wbx: { kind: "keba", plat: "", name: (d.name || "").trim(), ent: {}, ph: d.ph }, ...(this._wbKeba() ? {} : { enabled: false }) }, true); this._modal = null; this._renderModal(); this._render(); this._toast("KEBA gespeichert"); }
    else if (a === "igkbrm") { this._wbSave({ ip: "", wbx: { kind: "goe", plat: "", name: "", ent: {}, ph: 3 }, enabled: false, mode: "off" }, true); this._modal = null; this._renderModal(); this._render(); this._toast("KEBA entfernt"); }
    else if (a === "igsave") { this._wbSave({ ip: I.draft.ip.trim(), ...(this._wbNoCard() ? { wbx: { kind: "goe", plat: "", name: "", ent: {}, ph: 3 }, enabled: false } : {}) }, true); this._modal = null; this._renderModal(); this._render(); this._toast("go-e Charger gespeichert"); }
    else if (a === "igrm") { this._wbSave({ ip: "", enabled: false, mode: "off" }, true); this._modal = null; this._renderModal(); this._render(); this._toast("go-e Charger entfernt"); }
    else if (a === "igwbha") { const w = this._wb().wbx || {}; I.wbha = { draft: { plat: w.kind === "ha" ? w.plat : "", name: w.kind === "ha" ? w.name : "", ent: { ...(w.kind === "ha" ? w.ent : {}) }, ph: w.ph === 1 ? 1 : 3 }, test: null, items: null, busy: false }; this._modal = { type: "igwbha" }; this._renderModal(); this._igWbScan(); }
    else if (a === "igwbplat") { this._igWbPick(b.dataset.k); this._renderModal(); }
    else if (a === "igwbph") { I.wbha.draft.ph = Number(b.dataset.k); this._renderModal(); }
    else if (a === "igwbtest") { const W = I.wbha; W.busy = true; this._renderModal(); this._hass.callWS({ type: "fenster_heizung/wb_ha_test", wbx: { ...W.draft, kind: "ha" } }).then((r) => { W.test = r; }).catch(() => { W.test = { ok: false, error: "Keine Antwort von Home Assistant" }; }).finally(() => { W.busy = false; if (this._modal && this._modal.type === "igwbha") this._renderModal(); }); }
    else if (a === "igwbsave") { const d = I.wbha.draft; this._wbSave({ wbx: { kind: "ha", plat: d.plat, name: (d.name || "").trim(), ent: d.ent, ph: d.ph }, ...(this._wb().ip ? { ip: "", enabled: false } : {}) }, true); this._modal = null; this._renderModal(); this._render(); this._toast("Wallbox gespeichert"); }
    else if (a === "igwbrm") { this._wbSave({ wbx: { kind: "goe", plat: "", name: "", ent: {}, ph: 3 }, enabled: false, mode: "off" }, true); this._modal = null; this._renderModal(); this._render(); this._toast("Wallbox entfernt"); }
  }
  _igChange(t) { const I = this._igS; if (I && I.wbha && t.dataset.f === "igwe") { I.wbha.draft.ent = { ...I.wbha.draft.ent, [t.dataset.k]: t.value }; I.wbha.test = null; return true; } if (I && I.wbha && t.dataset.f === "igwbn") { I.wbha.draft.name = String(t.value || "").replace(/[<>"'&]/g, "").slice(0, 40); return true; } if (I && I.kb && t.dataset.f === "igkbip") { I.kb.draft.ip = t.value; I.kb.test = null; return true; } if (I && I.kb && t.dataset.f === "igkbn") { I.kb.draft.name = String(t.value || "").replace(/[<>"'&]/g, "").slice(0, 40); return true; } if (I && t.dataset.f === "igip") { I.draft.ip = t.value; I.test = null; return true; } if (I && I.oc && t.dataset.f === "igocmail") { I.oc.email = t.value.trim(); return true; } if (I && I.oc && t.dataset.f === "igocpw") { I.oc.pw = t.value; return true; } if (I && t.dataset.f === "igtbtok") { I.tb.token = t.value; I.tbTest = null; if (this._modal && this._modal.type === "igtb") this._renderModal(); return true; } return false; }

  /* Modul 8: Heute, Schnellstart, Hausanschluss-Schutz, Benachrichtigungen */
