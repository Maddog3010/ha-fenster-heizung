  /* ================= next2: Einstellungen › System (2027.1.1n31) =================
     Sieben Seiten aus den Bausteinen von „Darstellung“ (_ds…): Fehler-Check, Geräte prüfen, Programmfehler, Sichern & Wiederherstellen,
     Änderungsverlauf, Versionen & Updates, Daten & Umfragen. In den Einstellungen öffnen sie als Seite, sonst als Blatt.
     Gerechnet und gespeichert wird dort, wo es hingehört (extbackup.py, verlauf.py, diag.py, stats.py, fehler.py, surveys.py). */
  _syChip(t, art = "ok") { return `<span class="syc ${art}">${t}</span>`; }
  _syKopf(chip, art, titel, unter, mehr = "", id = "") { return `<section class="card stcard syh"${id ? ` id="${id}"` : ""}>${chip ? this._syChip(chip, art) : ""}<h3>${titel}</h3>${unter ? `<p>${unter}</p>` : ""}${mehr}</section>`; }
  _syKnopf(t, act, pri = false, x = "") { return `<button class="btn2 ${pri ? "pri" : ""}" data-act="${act}" ${x}>${t}</button>`; }
  _syZeile(g, c, t, unter, rechts = "", mehr = "") { return `<div class="syl">${this._dsRing(g, c, 24)}<span class="sxt"><b>${t}</b>${unter ? `<small>${unter}</small>` : ""}${mehr}</span>${rechts}</div>`; }
  _syGr(t) { return `<h4 class="dsgr">${t}</h4>`; }
  /* Unterseite (Ansehen, Löschen, Fragen): im Blatt mit eigener Kopfzeile, als Seite mit „Zurück“ */
  _syUnter(titel, unter, inhalt, zu) {
    return `<div class="ov" data-act="${zu}"></div><div class="sheet dsp sysub" role="dialog" aria-modal="true" aria-label="${titel.replace(/<[^>]*>/g, "").trim()}"><div class="sh"><div><b>${titel}</b>${unter ? `<span>${unter}</span>` : ""}</div><button class="ibtn" data-act="${zu}" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="syz"><button class="lnk dsback" data-act="${zu}">‹ Zurück</button><h3>${titel}</h3>${unter ? `<p>${unter}</p>` : ""}</div>${this._dsKarte(`<div class="syp">${inhalt}</div>`)}</div>`;
  }
  _syZeit(ts) { const d = new Date(typeof ts === "number" ? ts * 1000 : ts); return isNaN(d) ? "" : this._stWhen(d.getTime() / 1000); }

  /* ---- Übersicht */
  _sySeite() {
    const adm = this._admin(), n = this._dsNav.bind(this), chip = (t, k) => `<em class="sxc ${k}">${t}</em>`, L = this._stLog || [], up = this._upd && vgt(this._upd.latest, this._ver);
    const verl = n("schedule", "#60a5fa", "Änderungsverlauf", L.length ? `Zuletzt ${esc(this._stWhen(L[0].t))}, ${esc(this._syLogName(L[0])[0])}` : "Wer hat wann was geändert", "mdstlog");
    const vers = n("store", "#c084fc", "Versionen &amp; Updates", up ? `${esc(this._upd.latest)} ist da` : "Was neu ist und welche Module du hast", "mver", "", up ? chip("Update", "warn") : "");
    if (!this._dgD && !this._dgLd && this._hass) { this._dgLd = 1; this._mwLoad(); this._hass.callWS({ type: "fenster_heizung/get_diag" }).then((r) => { this._dgD = r; if (this._stOpen) this._render(); }).catch(() => {}); }
    const auf = this._syAuff().filter((x) => !x.ok).length, ger = n("sensor", "#2dd4bf", "Geräte prüfen", "Ventile, Fenster und alle Sensoren", "diag", "", !this._dgD ? "" : auf ? chip(auf, "wa") : chip("OK", "ok"));
    if (!adm) return `<div class="dsp">${this._dsKarte(ger + verl + vers)}</div>`;
    if (!this._errD && !this._errLd) { this._errLd = 1; this._errLoad().then(() => this._render()).catch(() => {}); }
    const S = this._sySich(), E = this._errD ? this._errD.items.length : 0, U = this._umfOpenList().length, behoben = this._errD ? this._errD.items.filter((x) => (x.fix || {}).s === "behoben").length : 0;
    const P = [];
    if (S.art === "wa") P.push([S.kurz, S.unter, "gen", S.knopf]);
    if (up) P.push([`Version ${esc(this._upd.latest)} ist da`, `Installiert ist ${esc(this._ver)}`, "news", "Ansehen"]);
    const kopf = this._syKopf(P.length ? `${P.length} ${P.length === 1 ? "Punkt" : "Punkte"} offen` : "Alles in Ordnung", P.length ? "wa" : "ok", P.length === 1 ? P[0][0] : P.length ? "Bitte einmal ansehen" : "System läuft", P.length === 1 ? P[0][1] : P.length ? P.map((x) => x[0]).join(" · ") : "Nichts zu tun.",
      `<div class="sy3"><div><small>Version</small><b>${esc(this._ver || "–")}</b></div><div><small>Sicherung</small><b class="${S.art}">${S.wert}</b></div><div><small>Fehler</small><b>${this._errD ? E : "–"}</b></div></div>${P.length ? `<div class="syb">${P.map((x, i) => this._syKnopf(P.length > 1 ? `${x[3]}${x[2] === "gen" ? "" : ` · ${esc(this._upd.latest)}`}` : x[3], x[2], !i)).join("")}</div>` : ""}`);
    return `<div class="dsp">${kopf}${this._syGr("Wenn etwas klemmt")}${this._dsKarte(n("target", "#60a5fa", "Fehler-Check", "Sag, was nicht geht. Ich prüfe und melde es auf Wunsch", "fcxopen") + ger
        + n("fuse", "#fb7185", "Programmfehler", !E ? "Keine in den letzten 30 Tagen" : behoben ? `${behoben} von ${E} behoben` : "Aus den letzten 30 Tagen", "errxopen", "", E ? chip(E, behoben === E ? "ok" : "wa") : ""))}
      ${this._syGr("Deine Einstellungen")}${this._dsKarte(n("backup", "#818cf8", "Sichern &amp; Wiederherstellen", "Datei, Homeserver, frühere Stände", "gen", "", S.art === "aus" ? "" : chip(S.chip, S.art)) + verl)}
      ${this._syGr("Strom &amp; Wärme")}${this._dsKarte(vers + n("chat", "#fbbf24", "Daten &amp; Umfragen", "Was du freiwillig teilst", "stsopen", "", U ? chip(U === 1 ? "1 Umfrage" : `${U} Umfragen`, "ok") : ""))}</div>`;
  }

  /* ---- Sichern & Wiederherstellen. Zustand der Ablage: aus, fehlt etwas, noch nie gelaufen, fehlgeschlagen, gesichert */
  _sySich(c = (this._stEbk || {}).cfg) {
    const L = (c && c.last) || {}, wann = L.t ? this._syZeit(L.t) : "";
    if (!c || !c.on) return { art: "aus", wert: "nur hier", chip: "", titel: "Nur auf diesem Home Assistant", unter: "Speichere ab und zu eine Datei oder schalte unten den Homeserver ein." };
    if (c.fehlt) return { art: "wa", wert: "noch keine", chip: esc(c.fehlt), kurz: "Die Sicherung ist nicht fertig eingerichtet", titel: esc(c.fehlt), unter: `Der Homeserver ist eingeschaltet, aber es ${/ und /.test(c.fehlt) ? "fehlen" : "fehlt"} noch: ${esc(c.fehlt.replace(/ fehl(t|en)$/, ""))}. So wird nichts gesichert.`, knopf: "Einrichten" };
    if (!L.t) return { art: "wa", wert: "noch keine", chip: "Noch keine", kurz: "Noch keine Sicherung auf dem Homeserver", titel: "Noch nicht gelaufen", unter: c.when === "change" ? "Die erste kommt nach deiner nächsten Änderung. Oder jetzt gleich." : `Die erste kommt ${c.when === "weekly" ? "am Sonntag" : "heute Nacht oder morgen"} um ${esc(c.time)} Uhr. Oder jetzt gleich.`, knopf: "Jetzt sichern" };
    if (!L.ok) return { art: "wa", wert: "fehlgeschlagen", chip: "Fehlgeschlagen", kurz: "Die letzte Sicherung ist fehlgeschlagen", titel: `Fehlgeschlagen ${esc(wann)}`, unter: esc(L.msg || "Grund unbekannt"), knopf: "Ansehen" };
    if (c.when !== "change" && Date.now() / 1000 - L.t > 8 * 86400) return { art: "wa", wert: esc(wann), chip: "Veraltet", kurz: "Die letzte Sicherung ist über eine Woche alt", titel: `Zuletzt ${esc(wann)}`, unter: "Seit über einer Woche kam keine neue dazu.", knopf: "Ansehen" };
    return { art: "ok", wert: esc(wann), chip: esc(wann), titel: `Gesichert ${esc(wann)}`, unter: `Auf deinem Homeserver · ${Math.max(1, Math.round((L.size || 0) / 1024))} KB · ${L.count === 1 ? "1 Datei" : `${L.count || 0} Dateien`}` };
  }
  _sySichKopf(m) {
    const c = m.ebk || (this._stEbk || {}).cfg, S = this._sySich(c), an = c && c.on && !c.fehlt, dis = m.ebkBusy ? "disabled" : "";
    const msg = m.ebkMsg ? `<div class="sym ${m.ebkMsg.ok ? "ok" : "wa"}" role="status">${esc(m.ebkMsg.msg || (m.ebkMsg.ok ? "Hat geklappt" : "Hat nicht geklappt"))}</div>` : "";
    return this._syKopf({ ok: "Gesichert", wa: "Bitte ansehen", aus: "Ohne Homeserver" }[S.art], S.art, S.titel, S.unter, `${msg}${an ? `<div class="syb">${this._syKnopf(m.ebkBusy ? "Bitte warten …" : "Jetzt sichern", "ebkrun", true, dis)}${this._syKnopf("Verbindung testen", "ebktest", false, dis)}</div>` : ""}`, "syebk");
  }
  _syGen(m) {
    if (m.lauf) return this._dsBlatt("Sichern &amp; Wiederherstellen", this._syKopf("Läuft", "ok", m.lauf, "Bitte lass diese Seite offen. Heizung und Automatiken starten dabei kurz neu.", `<div class="syw" role="status"><i></i></div>`));
    const d = m.restore, zurueck = "rsno";
    if (d) {
      const st = d.stores && typeof d.stores === "object" ? Object.keys(d.stores).length : 0, nR = Object.keys(d.rooms).length, nP = Object.values(d.plans || {}).filter((p) => p && p.entries && p.entries.length).length;
      return this._syUnter("Sicherung einlesen?", `${esc(new Date(d.created).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" }))} · Version ${esc(d.version || "?")}`,
        `<ul class="syn"><li>${nR === 1 ? "1 Raum" : `${nR} Räume`} und ${nP === 1 ? "1 Heizplan" : `${nP} Heizpläne`}</li><li>${st ? "Alle Module, Regeln, Haus-Profile und Mitteilungen" : "Nur Räume, Aussehen, Anwesenheit und Modul 2 bis 4. Die Datei stammt aus einer älteren Version"}</li></ul>
         <p>Das ersetzt deine jetzigen Einstellungen. Danach lädt sich Strom &amp; Wärme von selbst neu.</p><div class="syb">${this._syKnopf("Einlesen", "rsgo", true)}${this._syKnopf("Abbrechen", "rsno")}</div>`, zurueck);
    }
    const q = m.bakAsk;
    if (q) return this._syUnter(`${esc(q.n)} zurückholen?`, `Stand vom ${esc(q.t)}`, `<p>Das ersetzt den jetzigen Stand von „${esc(q.n)}“. Danach lädt sich Strom &amp; Wärme von selbst neu.</p><div class="syb">${this._syKnopf("Zurückholen", "bakyes", true)}${this._syKnopf("Abbrechen", "bakno")}</div>`, "bakno");
    const datei = this._dsKarte(this._dsKopf("copy", "#60a5fa", "Sicherung als Datei", "", "Alles in einer Datei")
      + `<div class="sych">${["Räume und Heizpläne", "Alle Module", "Haus und Preise", "Regeln", "Haus-Profile", "Mitteilungen", "Aussehen", "Tablets", "Tags"].map((x) => `<span>${x}</span>`).join("")}</div>
      <div class="syb">${this._syKnopf("Datei speichern", "bk", true)}${this._syKnopf("Datei einlesen", "rs")}</div><input type="file" accept="application/json,.json" data-f="rsfile" hidden>` + this._dsZeile("", "Nie dabei: Sponsor-Schlüssel, Tibber-Token, Octopus-Zugang, Tikko-Zugang und Passwörter."));
    return this._dsBlatt("Sichern &amp; Wiederherstellen", this._sySichKopf(m) + datei + this._syAblage(m) + this._syStaende(m));
  }
  _syAblage(m) {
    const c = m.ebk, K = (r = "") => this._dsKopf("backup", "#818cf8", "Homeserver", "all", "Sichert von selbst auf dein NAS oder in einen Ordner", r);
    if (!c) return this._dsKarte(K() + this._dsZeile("", m.ebkErr ? "Gerade nicht verfügbar." : "Wird geladen …"));
    const sw = (k, an, l, u) => this._dsZeile(l, u, this._dsSw(l, "ebktog", k, an)), seg = (l, k, O, u = "") => this._dsZeile(l, u, `<div class="seg dsg" role="group" aria-label="${l}">${O.map(([v, t]) => `<button class="${String(c[k]) === String(v) ? "sel" : ""}" aria-pressed="${String(c[k]) === String(v)}" data-act="ebkset" data-k="${k}" data-v="${v}">${t}</button>`).join("")}</div>`);
    const inp = (k, l, ph, typ = "text", u = "") => `<label class="syf"><b>${l}</b><input class="syin" type="${typ}" data-f="ebk" data-k="${k}" maxlength="300" value="${typ === "password" ? "" : esc(c[k] || "")}" placeholder="${esc(ph)}" autocomplete="off" autocapitalize="off" spellcheck="false">${u ? `<small>${u}</small>` : ""}</label>`;
    if (!c.on) return this._dsKarte(K(this._dsSw("Homeserver", "ebktog", "on", false)));
    const wo = c.kind === "webdav" ? inp("url", "Adresse", "https://nas.local:5006/ha-sicherung") + sw("verify", c.verify !== false, "Zertifikat prüfen", "Bei selbst erstellten Zertifikaten ausschalten")
      : c.kind === "smb" ? inp("host", "Server", "nas.local oder 192.168.1.20") + inp("share", "Freigabe", "sicherung") + inp("path", "Unterordner (freiwillig)", "ha/strom-waerme") : inp("folder", "Ordner in Home Assistant", "/media/sicherung", "text", "Zum Beispiel ein Netzwerkspeicher unter /media oder /share");
    const an = c.kind === "folder" ? "" : inp("user", "Benutzer", "") + inp("pw", "Passwort", c.pw_set ? "gespeichert, zum Ändern neu eingeben" : "", "password", "Bleibt in deinem Home Assistant und steht nie in einer Sicherung");
    return this._dsKarte(K(this._dsSw("Homeserver", "ebktog", "on", true)) + seg("Ziel", "kind", [["webdav", "WebDAV"], ["smb", "SMB"], ["folder", "Ordner"]]) + wo + an
      + seg("Wann", "when", [["change", "Bei Änderung"], ["daily", "Täglich"], ["weekly", "Sonntags"]], c.when === "change" ? "Kurz nach einer Änderung, höchstens einmal pro Stunde" : "") + (c.when === "change" ? "" : inp("time", "Uhrzeit", "03:30", "time"))
      + seg("Aufbewahren", "keep", [[7, "7 Tage"], [14, "14 Tage"], [30, "30 Tage"]])
      + `<details class="syd" data-dk="sy-inhalt"><summary><b>Was gesichert wird</b><small>${["settings", "rooms", "stats", "bg"].every((k) => c.inc[k]) ? "Alles" : "Nicht alles"}</small></summary>${sw("inc.settings", c.inc.settings, "Einstellungen aller Module", "")}${sw("inc.rooms", c.inc.rooms, "Räume und Heizpläne", "")}${sw("inc.stats", c.inc.stats, "Statistik", "")}${sw("inc.bg", c.inc.bg, "Bild im Melderplan von Modul 11", "")}</details>`);
  }
  _syBereich(key, name) {
    const k = String(key).replace(/^fenster_heizung_/, ""), M = this.constructor.SY_BER[k] || (/^addon_licht/.test(k) ? ["lamp", "#facc15"] : /^addon_saug/.test(k) ? ["robot", "#94a3b8"] : /^addon_/.test(k) ? ["euro", "#fbbf24"] : k.length > 20 ? ["radiator", "#fb923c"] : ["modules", "#94a3b8"]);
    return [M[0], M[1], String(name || "").replace(/^Modul \d+( bis \d+)? /, "").replace(/^\((.*)\)$/, "$1")];
  }
  static SY_BER = { wallbox: ["car", "#22d3ee"], wallbox_stats: ["car", "#22d3ee"], batterie: ["battery", "#a78bfa"], beschattung: ["shutter", "#94a3b8"], solar: ["forecast", "#facc15"], tarif: ["price", "#fbbf24"], haus: ["house", "#34d399"], raeume: ["house", "#34d399"], wetter: ["weather", "#818cf8"],
    entfeuchter: ["dehumid", "#38bdf8"], heizer: ["heater", "#fb923c"], raumregeln: ["thermostat", "#fb923c"], general: ["thermostat", "#fb923c"], waermekern: ["thermostat", "#fb923c"], sicherheit: ["smoke", "#fb7185"], wasser: ["boiler", "#38bdf8"], geraete: ["plug", "#2dd4bf"], energiebuch: ["pvRoof", "#facc15"], muell: ["bin", "#84cc16"],
    hausfluss: ["flow", "#34d399"], tags: ["nfc", "#2dd4bf"], tablets: ["tablet", "#60a5fa"], layout: ["palette", "#c084fc"], meldestelle: ["bell", "#60a5fa"], saetze: ["pencil", "#fbbf24"], profil: ["schedule", "#34d399"], hausplan: ["schedule", "#60a5fa"], presence: ["people", "#94a3b8"], advent: ["tanne", "#34d399"], saison: ["tanne", "#34d399"], labs: ["labs", "#4ade80"], messwerk: ["sensor", "#2dd4bf"], wartung: ["wrench", "#94a3b8"] };
  _syStaende(m) {
    const L = m.baks, K = this._dsKopf("schedule", "#60a5fa", "Frühere Stände", "", "Vor Änderungen kopiert, bis zu 4 je Bereich");
    if (!L) return this._dsKarte(K + this._dsZeile("", "Wird geladen …"));
    if (!L.length) return this._dsKarte(K + this._dsZeile("", "Noch keine. Sie entstehen von selbst, sobald du etwas änderst."));
    const S = [...L].sort((a, b) => String((b.snaps[0] || {}).ts || "").localeCompare(String((a.snaps[0] || {}).ts || ""))), alle = m.bakOpen || S.length <= 4;
    const zeile = (x) => { const [g, c, n] = this._syBereich(x.key, x.name), o = m.bakSel === x.key;
      return this._syZeile(g, c, esc(n || x.name), `${esc(this._syZeit((x.snaps[0] || {}).ts))} · ${x.snaps.length === 1 ? "1 Stand" : `${x.snaps.length} Stände`}`, `<button class="btn2" data-act="bakrow" data-k="${esc(x.key)}" aria-expanded="${o}">${o ? "Schließen" : "Zurückholen"}</button>`)
        + (o ? `<div class="sych syst">${x.snaps.map((s) => `<button data-act="bakgo" data-k="${esc(x.key)}" data-i="${s.i}" data-n="${esc(n || x.name)}" data-t="${esc(this._syZeit(s.ts))}">${esc(this._syZeit(s.ts))}</button>`).join("")}</div>` : ""); };
    return this._dsKarte(K + (alle ? S : S.slice(0, 3)).map(zeile).join("") + (S.length > 4 ? this._dsZeile("", "", `<button class="lnk" data-act="bakopen">${m.bakOpen ? "Weniger zeigen" : `Alle ${S.length} Bereiche ›`}</button>`) : ""));
  }
  /* Datei speichern: das Backend stellt alles zusammen, genau wie für den Homeserver */
  async _backup() {
    let d; try { d = (await this._hass.callWS({ type: "fenster_heizung/backup_datei" })).data; } catch (_) { this._toast("Die Sicherung konnte nicht erstellt werden"); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: "application/json" })), a = document.createElement("a");
    a.href = url; a.download = `strom-waerme-sicherung-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    this._toast("Sicherung gespeichert");
  }
  async _restore() {
    const d = this._modal && this._modal.restore; if (!d) return;
    this._modal = { type: "gen", lauf: "Sicherung wird eingelesen" }; this._renderModal();
    let r;
    try {
      const t = JSON.stringify(d), G = 500000, n = Math.ceil(t.length / G);
      if (n < 3) r = await this._hass.callWS({ type: "fenster_heizung/restore", data: d });
      else for (let i = 0; i < n; i++) r = await this._hass.callWS({ type: "fenster_heizung/restore_teil", n: i, von: n, text: t.slice(i * G, (i + 1) * G) });
    } catch (e) { this._act("gen", document.createElement("button")); this._toast((e && e.message) || "Das Einlesen hat nicht geklappt"); return; }
    await this._syWarten(r && r.missing ? `${r.missing} ${r.missing === 1 ? "Raum" : "Räume"} aus der Datei gibt es hier nicht` : "");
  }
  /* Warten, bis alles neu geladen ist, dann die Seite frisch öffnen */
  async _syWarten(hinweis = "") {
    for (let i = 0; i < 90; i++) {
      await new Promise((f) => setTimeout(f, i ? 1000 : 300));
      try { if ((await this._hass.callWS({ type: "fenster_heizung/bereit" })).bereit) { this._modal = null; this._renderModal(); this._toast(hinweis ? `Fertig. ${hinweis}` : "Fertig, alles ist wieder da"); setTimeout(() => this._syNeu(), hinweis ? 4000 : 1200); return; } } catch (_) { /* kurz nicht erreichbar */ }
    }
    this._modal = null; this._renderModal(); this._toast("Das dauert länger als gedacht. Starte Home Assistant neu, dann gilt die Sicherung.");
  }
  _syNeu() { location.reload(); }

  /* ---- Änderungsverlauf */
  static SY_GR = [["heiz", "Heizung", ["general", "raumregeln", "entfeuchter"]], ["en", "Energie", ["modules.energy", "modules.gs", "solar", "hausfluss", "tarif"]], ["auto", "Auto", ["wallbox"]], ["akku", "Akku", ["batterie"]], ["haus", "Haus", ["haus", "Räume", "ww", "modules"]], ["roll", "Rollläden", ["beschattung"]], ["rest", "Übriges", []]];
  static SY_LOG = { general: ["thermostat", "#fb923c", "Heizung"], raumregeln: ["thermostat", "#fb923c", "Heizregeln"], haus: ["house", "#34d399", "Haus"], "Räume": ["house", "#34d399", "Räume"], modules: ["modules", "#fb923c", "Module"], ww: ["boiler", "#38bdf8", "Warmwasser"], tarif: ["price", "#fbbf24", "Stromtarif"], wetter: ["weather", "#818cf8", "Wetter"],
    wallbox: ["car", "#22d3ee", "Auto"], batterie: ["battery", "#a78bfa", "Akku"], beschattung: ["shutter", "#94a3b8", "Rollläden"], sicherheit: ["smoke", "#fb7185", "Sicherheit"], solar: ["forecast", "#facc15", "Solar-Prognose"], entfeuchter: ["dehumid", "#38bdf8", "Entfeuchter"], hausfluss: ["flow", "#34d399", "Hausfluss"], tags: ["nfc", "#2dd4bf", "Tags"], muell: ["bin", "#84cc16", "Müllabfuhr"] };
  static SY_FELD = { "haus.gas.price": "Gaspreis", "haus.gas.brw": "Brennwert", "wallbox.enabled": "Laderegelung", "wallbox.mode": "Lademodus", "wallbox.vehicles": "Fahrzeuge", "wallbox.price": "Strompreis", "batterie.modus": "Betriebsart", "batterie.steuern": "Steuerung", "batterie.netz_ziel": "Netzladen bis", "batterie.netz_w": "Leistung beim Netzladen", "batterie.preis": "Preise im Sparpilot", "batterie.reserve": "Reserve", "batterie.auto_sperre": "Akku schonen beim Autoladen", "batterie.auto_netz": "Netzladen mit dem Auto", "batterie.ki": "KI im Sparpilot", "batterie.groesse": "Größe", "batterie.melden": "Meldungen",
    "beschattung.laeden": "Rollläden", "beschattung.schatten": "Stellung beim Beschatten", "beschattung.sturm": "Sturmschutz", "beschattung.markisen": "Markisen", "beschattung.zeiten": "Zeiten", "beschattung.hitze": "Hitzeschutz", "beschattung.waerme": "Wärme halten", "beschattung.melden": "Meldungen", "tags.tags": "Eingerichtete Tags", "entfeuchter.devs": "Geräte", "muell.kinds": "Tonnen", "muell.notify": "Meldungen", "sicherheit.ents": "Melder", "sicherheit.notify": "Meldungen", "solar.sites": "Anlagen", "solar.src": "Quelle", "hausfluss.tiles": "Kacheln" };
  /* [Text, Symbol, Farbe] einer Zeile, ohne Pfade aus dem Speicher zu zeigen, wo es einen Namen gibt */
  _syLogName(e) {
    const a = String(e.path || "").split(".")[0], M = this.constructor.SY_LOG[a] || ["modules", "#94a3b8", a], F = this.constructor.SY_FELD, p = String(e.path || "").split(".");
    if (e.many) return [e.many > 40 ? "Sicherung eingelesen" : `${M[2]} · mehrere Werte`, e.many > 40 ? "backup" : M[0], e.many > 40 ? "#818cf8" : M[1]];
    const kat = this._catBy(e.path), feld = kat ? kat.t : F[p.slice(0, 3).join(".")] || F[p.slice(0, 2).join(".")] || (a === "modules" ? this._catLabel(e.path).replace(/^Module: /, "") : "") || (p[1] ? p[1].charAt(0).toUpperCase() + p[1].slice(1).replace(/_/g, " ") : "");
    return [kat || a === "modules" ? feld : feld ? `${M[2]} · ${feld}` : M[2], M[0], M[1]];
  }
  _syWert(p, v) {
    const W = { "wallbox.mode": { off: "Aus", pv: "Nur Sonne", minpv: "Sonne + Netz", now: "Sofort" } }[p] || {}, M = /^batterie\./.test(p) && typeof v === "string" ? (this.constructor.BT_M || {})[v] : null;
    return W[v] || (M && M[1]) || this._stFmt(p, v);
  }
  _syLogGr(e) { const p = String(e.path || ""), G = this.constructor.SY_GR; return (G.find((g) => g[2].some((x) => x.includes(".") && p.startsWith(x))) || G.find((g) => g[2].includes(p.split(".")[0])) || G[G.length - 1])[0]; }
  _syVerlauf() {
    const m = this._modal, L = this._stLog, adm = this._admin(), f = m.f || "", G = this.constructor.SY_GR;
    if (!L) return this._dsBlatt("Änderungsverlauf", this._dsKarte(this._dsZeile("", "Wird geladen …")));
    if (!L.length) return this._dsBlatt("Änderungsverlauf", this._syKopf("", "", "Noch keine Änderungen", "Ab jetzt steht hier, wer wann was geändert hat. Jede Änderung lässt sich einzeln zurücknehmen."));
    const da = new Set(L.map((e) => this._syLogGr(e))), reiter = da.size < 2 ? "" : `<div class="syt" role="group" aria-label="Bereich">${[["", "Alle"], ...G.filter((g) => da.has(g[0]))].map(([k, t]) => `<button class="${f === k ? "sel" : ""}" aria-pressed="${f === k}" data-act="syxlog" data-k="${k}">${t}</button>`).join("")}</div>`;
    const V = L.filter((e) => !f || this._syLogGr(e) === f), max = m.max || 40, T = new Map(), tag = (t) => { const d = new Date(t * 1000), h = new Date(); return d.toDateString() === h.toDateString() ? "Heute" : d.toDateString() === new Date(Date.now() - 864e5).toDateString() ? "Gestern" : d.toLocaleDateString("de-DE", { day: "numeric", month: "long" }); };
    V.slice(0, max).forEach((e) => { const k = tag(e.t); T.set(k, [...(T.get(k) || []), e]); });
    const zeile = (e) => { const [t, g, c] = this._syLogName(e), hm = new Date(e.t * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), a = this._syWert(e.path, e.old), n = this._syWert(e.path, e.new), wert = e.many ? `${e.many} Werte auf einmal` : (e.old === null && e.new === null) || (a === n) ? "geändert" : `<span class="alt">${esc(a)}</span> → ${esc(n)}`;
      return this._syZeile(g, c, esc(t), `${wert} · ${e.undone ? "zurückgenommen · " : String(e.note || "").startsWith("undo:") ? "Rücknahme · " : ""}${esc(e.who || "")} · ${hm}`, adm && e.undo && !e.undone ? `<button class="btn2" data-act="mdstundo" data-k="${e.id}" aria-label="${esc(t)} zurücknehmen">Zurück</button>` : ""); };
    return this._dsBlatt("Änderungsverlauf", reiter + [...T].map(([k, x]) => this._syGr(k) + this._dsKarte(x.map(zeile).join(""))).join("") + (V.length > max ? `<div class="syb">${this._syKnopf(`${V.length - max} ältere zeigen`, "syxmehr")}</div>` : "") + this._dsKarte(this._dsZeile("", "Die letzten 200 Änderungen. Was nur dieses Gerät betrifft, steht nicht hier.")));
  }

  /* ---- Geräte prüfen: Ventile, Fenster und jeder Sensor, den ein Modul nutzt (Messwerk) */
  _syGesehen() { try { return JSON.parse(swLS.getItem("sw_dg_ok") || "{}") || {}; } catch (_) { return {}; } }
  _syAuff(data = this._dgD) {
    const out = [], da = new Set(), G = this._syGesehen(), V = (data && data.valves) || [], dazu = (e, g, t, wo, l) => { da.add(e); const k = `${e}|${String(l[1]).replace(/\d+/g, "")}`.slice(0, 160); out.push({ e, k, g, t, wo, lvl: l[0], u: l[1], h: l[2] || "", ok: !!G[k] }); };
    const nm = (e) => this._wzName(e), schlimm = (L) => L.find((x) => x[0] === "bad") || L[0];
    for (const r of this._collect()) {
      for (const e of r.thermos || []) { const i = this._vInfo(e, V.find((v) => v.entity === e)); da.add(e); if (i.lvl !== "ok") dazu(e, /Batterie/.test((schlimm(i.lines.length ? i.lines : [["bad", i.msg || "Problem"]]) || [])[1]) ? "battery" : "thermostat", nm(e), r.name, schlimm(i.lines.length ? i.lines : [["bad", i.msg || "Problem"]])); }
      for (const e of r.windows || []) { const i = this._wInfo(e); da.add(e); if (i.lvl !== "ok") dazu(e, /Batterie/.test(schlimm(i.lines)[1]) ? "battery" : "window", nm(e), r.name, schlimm(i.lines)); }
    }
    for (const t of (this._mwD || {}).tasks || []) t.ents.forEach((e, i) => { const c = t.chk[i] || {}; if (da.has(e) || !["dead", "missing", "unit"].includes(c.st)) return; dazu(e, "sensor", nm(e), t.n, [c.st === "unit" ? "warn" : "bad", c.txt || "Kein Wert"]); });
    for (const r of data ? this._dgRows(data) : []) if (r.lvl !== "ok" && !da.has(r.entity)) dazu(r.entity, r.entity.startsWith("notify.") ? "bell" : "sensor", r.name, `${r.room} · ${r.role}`, [r.lvl, r.msg]);
    return out.sort((a, b) => a.ok - b.ok || (a.lvl === "warn") - (b.lvl === "warn"));
  }
  _syGeraete() {
    const m = this._modal, R = this._collect(), A = m.data ? this._syAuff(m.data) : [], neu = A.filter((x) => !x.ok), bad = neu.filter((x) => x.lvl === "bad").length, nV = R.reduce((a, r) => a + (r.thermos || []).length, 0), nF = R.reduce((a, r) => a + (r.windows || []).length, 0), T = (this._mwD || {}).tasks || [], lg = (m.data && m.data.log) || [];
    if (!m.data) return this._dsBlatt("Geräte prüfen", this._syKopf("Prüfung läuft", "ok", "Einen Moment", "Ich frage alle Geräte ab.", `<div class="syw" role="status"><i></i></div>`));
    const alle = new Set([...R.flatMap((r) => [...(r.thermos || []), ...(r.windows || [])]), ...T.flatMap((t) => t.ents), ...(m.data.devices || []).map((d) => d.entity)]).size, um = m.at ? `Geprüft um ${m.at.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr` : "";
    const kopf = this._syKopf(neu.length ? `${neu.length} auffällig` : "Alles in Ordnung", neu.length ? (bad ? "bad" : "wa") : "ok", alle ? (neu.length ? `${Math.max(0, alle - neu.length)} von ${alle} in Ordnung` : alle === 1 ? "1 Gerät geprüft" : `${alle} Geräte geprüft`) : "Noch keine Geräte eingerichtet", `${um}${m.error ? `. ${esc(m.error)}` : ""}`, `<div class="syb">${this._syKnopf(m.loading ? "Prüfe …" : "Erneut prüfen", "dgre", true, m.loading ? "disabled" : "")}</div>`);
    const tab = ["auf", "valve", "win", "sens", "log"].includes(m.tab) ? m.tab : "auf";
    const reiter = `<div class="syt" role="group" aria-label="Ansicht">${[["auf", `Auffällig ${neu.length}`], ["valve", `Ventile ${nV}`], ["win", `Fenster ${nF}`], ["sens", "Alle Sensoren"], ["log", `Protokoll${lg.length ? ` ${lg.length}` : ""}`]].map(([k, t]) => `<button class="${tab === k ? "sel" : ""}" aria-pressed="${tab === k}" data-act="dgtab" data-k="${k}">${t}</button>`).join("")}</div>`;
    const zeile = (x) => this._syZeile(x.g, x.ok ? "#94a3b8" : x.lvl === "bad" ? "#ff7d6b" : "#ffb020", esc(x.t), `${esc(x.wo)} · ${esc(x.u)}${x.h ? `. ${esc(x.h)}` : ""}`, `<button class="btn2" data-act="syxok" data-k="${esc(x.k)}">${x.ok ? "Wieder zeigen" : "Verstanden"}</button>`);
    let inhalt = "";
    if (tab === "auf") { const alt = A.filter((x) => x.ok); inhalt = (neu.length ? this._dsKarte(neu.map(zeile).join("")) : this._dsKarte(this._dsZeile("Nichts auffällig", "Alle Geräte melden sich und haben genug Batterie."))) + (alt.length ? this._syGr("Verstanden") + this._dsKarte(alt.map(zeile).join("")) : ""); }
    else if (tab === "valve" || tab === "win") inhalt = this._dsKarte(`<div class="syp dg">${tab === "valve" ? this._dgValves(m) : this._dgWindows(m)}</div>`);
    else if (tab === "sens") {
      const G = (this._mwD || {}).groups || {}, P = { ok: "", dead: "bad", missing: "bad", unit: "wa", open: "wa" };
      inhalt = !T.length ? this._dsKarte(this._dsZeile("", "Noch keine Sensoren eingerichtet.")) : Object.keys(G).map((g) => { const X = T.filter((t) => t.g === g && t.ents.length); return X.length ? this._syGr(esc(G[g])) + this._dsKarte(X.map((t) => `<div class="syl"><i class="syi ${P[t.st] || "ok"}" aria-hidden="true"></i><span class="sxt"><b>${esc(t.n)}</b><small>${esc(t.ents.map((e) => this._wzName(e)).join(", "))}</small></span><span class="z ${P[t.st]}">${esc(t.st === "ok" || t.st === "open" ? this._mwVal(t.ents[0]) : (t.chk.find((c) => c.st !== "ok") || {}).txt || "kein Wert")}</span></div>`).join("")) : ""; }).join("") + this._dsKarte(this._dsNav("sensor", "#2dd4bf", "Sensoren zuordnen und tauschen", "Unter Geräte &amp; Dienste", "mdsta", "mw"));
    } else inhalt = lg.length ? `<div class="syb syfrei">${this._syKnopf("Kopieren", "dgcopy")}${this._syKnopf("Leeren", "dgclr")}</div>` + this._dsKarte(lg.slice(0, 100).map((e) => `<div class="syl"><i class="syi ${e.level === "error" ? "bad" : e.level === "warning" ? "wa" : "ok"}" aria-hidden="true"></i><span class="sxt"><b>${esc(e.msg)}</b><small>${esc(e.room || "Allgemein")} · ${esc(this._syZeit(e.t))}</small></span></div>`).join("")) : this._dsKarte(this._dsZeile("Noch nichts protokolliert", "Hier stehen fehlgeschlagene Schaltvorgänge und Geräte, die nicht erreichbar waren."));
    const cfg = this._vcfg(), N = Object.keys((this._hass.services || {}).notify || {}).filter((n) => !["send_message", "reload", "persistent_notification"].includes(n)).map((n) => "notify." + n).sort(), seg = (l, act, w, O) => this._dsSeg(l, act, w, O);
    const melden = tab === "auf" || tab === "valve" || tab === "win" ? this._dsKarte(this._dsKopf("bell", "#60a5fa", "Bei Problemen melden", "all", "Ventile und Fensterkontakte, höchstens einmal am Tag je Problem")
      + this._dsZeile("Handy", "", `<span class="dss"><select data-f="vnotify" aria-label="Handy"><option value="">Keine Meldung</option>${[...new Set([...N, ...(cfg.notify ? [cfg.notify] : [])])].map((n) => `<option value="${esc(n)}" ${cfg.notify === n ? "selected" : ""}>${esc(n.replace(/^notify\.(mobile_app_)?/, "").replace(/_/g, " "))}</option>`).join("")}</select></span>`)
      + this._dsZeile("Batterie schwach ab", "Gilt überall, auch auf „Heute“", seg("Batterie schwach ab", "hzbat", cfg.warn, [[5, "5 %"], [10, "10 %"], [15, "15 %"], [20, "20 %"]]))
      + this._dsZeile("Fenster unverändert ab", "Danach gilt ein Kontakt als auffällig", `<span class="dss"><span class="onum"><input type="number" inputmode="numeric" data-f="vdays" value="${cfg.days || 7}" min="1" max="60" step="1" aria-label="Tage"><i>Tage</i></span></span>`)) : "";
    return this._dsBlatt("Geräte prüfen", kopf + reiter + inhalt + (this._admin() ? melden + this._dsKarte(this._dsNav("target", "#60a5fa", "Etwas anderes geht nicht?", "Zum Fehler-Check", "fcxopen")) : ""));
  }

  /* ---- Programmfehler */
  _syFehlerName(e) {
    const k = String(e.kind || ""), g = String(e.msg || "");
    if (e.src === "befehl") return /invalid_format/.test(k + g) ? "Home Assistant hat eine Anfrage abgelehnt" : /timeout/i.test(k + g) ? "Home Assistant hat nicht rechtzeitig geantwortet" : "Ein Befehl hat nicht geklappt";
    if (e.src === "oberflaeche") return /Neuaufbau/.test(e.where || "") ? "Eine Seite ließ sich nicht zeichnen" : "Fehler auf einer Seite";
    return /ServiceNotFound/.test(k) ? "Ein Dienst in Home Assistant fehlt" : /Timeout/.test(k) ? "Eine Abfrage hat zu lange gedauert" : /Client|Connection/.test(k) ? "Eine Verbindung ist abgebrochen" : "Fehler im Hintergrund";
  }
  _syFehler() {
    const D = this._errD; if (!D) return this._dsBlatt("Programmfehler", this._dsKarte(this._dsZeile("", "Wird geladen …")));
    const C = D.cfg || {}, on = !!C.on, skip = new Set(C.skip || []), I = D.items, U = D.upd || {}, beh = I.filter((x) => (x.fix || {}).s === "behoben").length, tag = (d) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.` : "");
    const kopf = !I.length ? this._syKopf("Alles in Ordnung", "ok", "Keine Programmfehler", `In den letzten ${D.keep_days} Tagen ist nichts aufgetreten.`)
      : this._syKopf(beh ? `${beh} von ${I.length} behoben` : `${I.length} offen`, beh === I.length ? "ok" : "wa", `${I.length} Fehler in ${D.keep_days} Tagen`, U.n ? `${U.n === 1 ? "Einer ist" : `${U.n} sind`} in Version ${esc(U.to)} behoben.` : "Das sind Fehler im Programm, nicht in deinen Geräten.", U.n ? `<div class="syb">${this._syKnopf("Zum Update", "errxupd", true)}</div>` : "");
    const liste = I.map((e) => { const f = e.fix || {}, sk = skip.has(e.fp), [c, a, t] = f.s === "behoben" ? [f.fx ? `Behoben in ${esc(f.fx)}` : "Behoben", "ok", f.again ? "Trotzdem wieder aufgetreten. Der Entwickler sieht das mit dem nächsten Bericht." : f.upd ? `Mit dem Update auf ${esc(f.fx)} ist er weg.` : f.wait ? "Kommt mit der nächsten stabilen Version." : "Schon installiert, nichts zu tun."] : f.s === "arbeit" ? ["In Arbeit", "in", "Der Entwickler arbeitet daran."] : f.s ? ["Bekannt", "in", "Der Entwickler kennt den Fehler."] : on && !sk ? [e.nd > 0 ? "Wird gemeldet" : "Gemeldet", "in", e.nd > 0 ? "Geht mit dem nächsten Bericht an den Entwickler." : "Der Entwickler sieht den Fehler."] : ["Nicht gemeldet", "aus", on ? "Du hast ihn vom Senden ausgenommen." : "Fehlerberichte sind aus."];
      const tech = `${esc(e.kind)}: ${esc(e.msg || "–")}${(e.chain && e.chain.length > 1 ? e.chain : [e.where]).filter(Boolean).map((x) => `\n${esc(x)}`).join("")}\nVersion ${esc((e.vers || []).join(", ") || "?")}${e.ha ? ` · Home Assistant ${esc(e.ha)}` : ""}`;
      return `<div class="sye"><div class="k">${this._syChip(c, a)}<span class="n">${num(e.n)}× · ${tag(e.last)}</span></div><b class="t">${this._syFehlerName(e)}</b><p>${esc(e.mod)}. ${t}</p>
        <details data-dk="sy-${esc(e.fp)}"><summary class="lnk">Technische Angaben</summary><pre class="stsjs">${tech}</pre></details>
        <div class="a"><button class="lnk" data-act="errxcopy" data-k="${esc(e.fp)}">Kopieren</button>${on ? `<button class="lnk" data-act="errxskip" data-k="${esc(e.fp)}" data-v="${sk ? "0" : "1"}">${sk ? "Doch senden" : "Nicht senden"}</button>` : ""}<button class="lnk" data-act="errxdelone" data-k="${esc(e.fp)}">Entfernen</button></div></div>`; }).join("");
    return this._dsBlatt("Programmfehler", kopf + (I.length ? this._dsKarte(liste) + `<div class="syb syfrei">${this._syKnopf("Alle kopieren", "errxcopyall")}${this._syKnopf("Alle entfernen", "errxclear")}</div>` : "")
      + this._dsKarte(this._dsNav("chat", "#fbbf24", "Berichte an den Entwickler", on ? (C.last_ok ? `Zuletzt ${esc(this._stsWhen(C.last_ok))}` : "Der erste kommt bald") : "Freiwillig, ohne Namen und Werte", "stsopen", "", `<em class="sxc ${on ? "ok" : "off"}">${on ? "An" : "Aus"}</em>`)) + this._dsKarte(this._dsZeile("", "Ohne Namen, Werte und Adressen. Das Protokoll bleibt auf deinem Home Assistant.")));
  }

  /* ---- Daten & Umfragen: alles Freiwillige an einer Stelle */
  _syDaten() {
    const S = this._stsS(), U = this._umfS(), E = this._errD || {}, C = E.cfg || {}, P = E.proto || {}, wann = (t) => (t ? `Zuletzt ${esc(this._stsWhen(t))}` : "Noch nichts gesendet"), off = this._umfOpenList(), s = off[0];
    const sw = (l, k, an) => `<button class="sw ${an ? "on" : ""}" data-act="syxan" data-k="${k}" role="switch" aria-checked="${!!an}" aria-label="${l}"></button>`, ans = (k, t = "Ansehen") => `<button class="lnk sya" data-act="syxsehen" data-k="${k}">${t}</button>`;
    const kopf = s ? this._syKopf(s.state === "test" ? "Test-Umfrage" : "Neue Umfrage", "ok", esc(s.title), s.status === "pending" ? "Deine Antwort ist noch nicht angekommen." : `${this._umfCount(s)} · ${this._umfMin(s)}${s.to ? ` · bis ${this._umfDay(s.to)}` : ""}`, `<div class="syb">${s.status === "pending" ? this._syKnopf("Erneut senden", "umfsend", true, `data-id="${s.id}"`) : this._syKnopf("Mitmachen", "syxumf", true, `data-id="${s.id}"`)}</div>`) : "";
    const rest = U.on ? U.surveys.filter((x) => x !== s) : [], st = { answered: ["Gesendet", "ok"], ended: ["Vorbei", "off"], pending: ["Offen", "wa"], open: ["Neu", "ok"], declined: ["Offen", ""] };
    const etwas = S.id || C.id || U.mine;
    return this._dsBlatt("Daten &amp; Umfragen", kopf + this._syGr("Das teilst du freiwillig") + this._dsKarte(
        this._syZeile("meter", "#2dd4bf", "Versions-Statistik", `Version und welche Module an sind, einmal am Tag. ${S.on ? wann(S.last_ok) : ""}`, sw("Versions-Statistik", "sts", S.on), ans("sts", S.on ? "Ansehen" : "Was würde gesendet?"))
        + this._syZeile("fuse", "#fb7185", "Fehlerberichte", `Programmfehler, einmal am Tag. ${C.on ? wann(C.last_ok) : ""}`, sw("Fehlerberichte", "err", C.on), ans("err", C.on ? "Ansehen" : "Was würde gesendet?"))
        + (C.on ? this._syZeile("schedule", "#60a5fa", "Tagesprotokoll", `Datei mit den Fehlern des Tages, löscht sich nach 30 Tagen. ${P.on && P.day ? `Zuletzt ${esc(P.day.slice(8, 10))}.${esc(P.day.slice(5, 7))}.` : ""}`, sw("Tagesprotokoll", "proto", P.on), ans("proto", P.on ? "Ansehen" : "Was würde gesendet?")) : "")
        + this._syZeile("chat", "#fbbf24", "Umfragen", "Fragt einmal am Tag nach neuen Umfragen, ohne Angaben zu dir.", sw("Umfragen", "umf", U.on))
        + (U.on ? this._dsZeile("Auf neue Umfragen hinweisen", "", sw("Auf neue Umfragen hinweisen", "umfpop", U.popup)) : ""))
      + this._dsKarte(this._dsKopf("shield", "#94a3b8", "Nie dabei", "", "Name, Standort, Räume, Geräte und Messwerte. Deine IP-Adresse wird nicht gespeichert"))
      + (rest.length ? this._syGr("Umfragen") + this._dsKarte(rest.map((x) => { const [t, c] = x.state === "test" ? ["Test", "wa"] : st[x.status] || ["", ""]; return `<button class="sxrow st3r" data-act="syxumf" data-id="${x.id}">${this._dsRing("chat", "#fbbf24", 24)}<span class="sxt"><b>${esc(x.title)}</b><small>${x.status === "ended" ? (x.result ? "Ergebnis ansehen" : "Beendet") : x.status === "answered" ? "Deine Antwort ansehen oder ändern" : this._umfCount(x)}</small></span><em class="sxc ${c}">${t}</em><span class="sxg">${ic("chev", 16)}</span></button>`; }).join("")) : "")
      + (etwas ? this._dsKarte(this._dsZeile("Alles auf dem Server löschen", "Statistik, Fehlerberichte, Tagesprotokoll und Umfrage-Antworten", this._syKnopf("Löschen", "syxweg"))) : "")
      + `<div class="stslks"><a class="stslk" href="https://github.com/Maddog3010/ha-fenster-heizung#versions-statistik-und-datenschutz" target="_blank" rel="noopener noreferrer">Datenschutz</a></div>`);
  }
  _syWeg() { return this._syUnter("Alles auf dem Server löschen?", "", `<p>Gelöscht werden deine Versions-Statistik, alle Fehlerberichte, das Tagesprotokoll und deine Umfrage-Antworten. Statistik und Fehlerberichte schalten sich dabei aus. Deine Einstellungen bleiben.</p><div class="syb">${this._syKnopf(this._modal.busy ? "Löscht …" : "Löschen", "syxwegok", true, this._modal.busy ? "disabled" : "")}${this._syKnopf("Abbrechen", "stsback")}</div>`, "stsback"); }

  /* ---- Versionen & Updates */
  _syVersionen() {
    if (this._modal && this._modal.sub === "mod") return this._mvModModal();
    const cur = this._ver || "", nx = vnext(cur), bt = vbeta(cur), u = this._upd, g = this._gen || {}, neu = u && u.latest && vgt(u.latest, cur), L = (nx || bt ? REL : REL.filter((r) => !vbeta(r.v) && !vnext(r.v))).slice(0, 5), M = this._mvAll(), reif = M.filter((x) => modSt(x) === "ok" || !x.beta).length;
    const kanal = nx ? "Next, nur mit Sponsor Max" : bt ? "Beta, eine Testversion" : "Stabil", x = `href="https://github.com/Maddog3010/ha-fenster-heizung/releases" target="_blank" rel="noopener"`;
    return this._dsBlatt("Versionen &amp; Updates", this._syKopf(neu ? "Update da" : u && u.error ? "Nicht geprüft" : "Aktuell", neu || (u && u.error) ? "wa" : "ok", esc(neu ? u.latest : cur || "–"), `${neu ? `Installiert ist ${esc(cur)} · ` : ""}Kanal ${kanal}${u && u.error ? `. ${esc(u.error)}` : ""}`, `<div class="syb">${neu ? this._syKnopf("Was ist neu?", "news", true) : ""}${this._syKnopf("Jetzt prüfen", "chk", !neu)}</div>`)
      + this._dsKarte(this._dsZeile("Auf neue Versionen hinweisen", `Installiert wird ${this._isMkt() ? "im Marketplace" : "in HACS"}`, this._dsSw("Auf neue Versionen hinweisen", "gupd", "", g.updates !== false)))
      + this._syGr("Zuletzt neu") + this._dsKarte(L.map((r) => `<div class="sye"><div class="k"><b>${esc(r.v)}</b>${r.v === cur ? `<em class="sxc ok">Installiert</em>` : ""}<span class="n">${esc(this._relDate(r.d))}</span></div><ul class="syn">${r.t.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("") || this._dsZeile("", "Keine Einträge gefunden."))
      + this._dsKarte(this._dsNav("modules", "#fb923c", "Modulversionen", `${M.length} Module, ${reif} stabil`, "mvsub", "mod") + `<a class="sxrow st3r" ${x}>${this._dsRing("store", "#c084fc")}<span class="sxt"><b>Alle Versionen auf GitHub</b><small>Mit allen Änderungen</small></span><span class="sxg">${ic("chev", 16)}</span></a>`)
      + this._dsKarte(this._dsZeile("So liest du die Nummer", "Jahr, Monat, Ausgabe: 2027.1.2 ist die zweite Version im Januar 2027. Ein b oder n am Ende steht für eine Testversion.")));
  }

  _syAct(a, b) {
    const k = b.dataset.k, m = this._modal, fail = () => this._toast("Das ging nicht"), daten = () => { this._modal = { type: "sts", mode: "main" }; }, re = () => { this._renderModal(); this._render(); };
    const err = (act, x = {}) => this._hass.callWS({ type: "fenster_heizung/err_cfg", act, ...x }).then((r) => { this._errD = r; return r; });
    if (a === "syxlog" && m) { m.f = k; m.max = 0; this._renderModal(); }
    else if (a === "syxmehr" && m) { m.max = (m.max || 40) + 60; this._renderModal(); }
    else if (a === "syxok") { const G = this._syGesehen(), da = new Set(this._syAuff((m && m.data) || undefined).map((x) => x.k)); if (G[k]) delete G[k]; else G[k] = 1; try { swLS.setItem("sw_dg_ok", JSON.stringify(Object.fromEntries(Object.keys(G).filter((x) => da.has(x)).slice(-40).map((x) => [x, 1])))); } catch (_) { /* egal */ } re(); }
    else if (a === "syxumf") this._umfOpen(b.dataset.id, { from: "list" });
    else if (a === "syxsehen") {
      if (k === "sts") { this._modal = { type: "sts", mode: "data", back: "main" }; this._renderModal(); }
      else { this._modal = { type: "errlog", mode: "main", daten: 1 }; this._errAct(k === "err" ? "errxdata" : "errxpview", b); }
    } else if (a === "syxan") {
      const S = this._stsS(), C = (this._errD || {}).cfg || {}, P = (this._errD || {}).proto || {}, U = this._umfS();
      if (k === "sts") { if (S.on) this._stsWS("answer", { on: false }).then(() => { re(); this._toast("Statistik aus, auf dem Server gelöscht"); }).catch(fail); else { this._modal = { type: "sts", mode: "ask", from: "main" }; this._renderModal(); } }
      else if (k === "err") { if (C.on) err("answer", { on: false }).then(() => { re(); this._toast("Fehlerberichte aus, auf dem Server gelöscht"); }).catch(fail); else { this._modal = { type: "errlog", mode: "ask", from: "main", daten: 1 }; this._renderModal(); } }
      else if (k === "proto") err("proto", { on: !P.on }).then(() => { re(); this._toast(P.on ? "Tagesprotokoll aus, Datei gelöscht" : "Tagesprotokoll ist an"); }).catch(fail);
      else this._umfWS("opts", k === "umf" ? { on: !U.on } : { popup: !U.popup }).then(re).catch(fail);
    } else if (a === "syxweg") { this._modal = { type: "sts", mode: "alles", back: "main" }; this._renderModal(); }
    else if (a === "syxwegok" && m) {
      m.busy = true; this._renderModal();
      const S = this._stsS(), C = (this._errD || {}).cfg || {}, U = this._umfS(), J = [];
      if (S.id) J.push(this._stsWS("forget").then((r) => r.forgotten)); if (C.id) J.push(err("forget").then((r) => r.forgotten)); if (U.mine) J.push(this._umfWS("forget").then((r) => !r.failed));
      Promise.allSettled(J).then((R) => { daten(); re(); this._toast(R.every((x) => x.status === "fulfilled" && x.value !== false) ? "Alles auf dem Server gelöscht" : "Nicht alles gelöscht, der Server war nicht erreichbar. Versuch es später noch einmal"); });
    }
  }
