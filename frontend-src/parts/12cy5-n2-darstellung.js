  /* ================= next2: Einstellungen › Darstellung (2027.1.1n29) =================
     Drei Seiten aus denselben Bausteinen: „Farben & Bewegung“ (_modal look), „Weihnachten“ (sai) und „Startseite „Heute““ (hzset).
     Sie öffnen sich immer als Seite in den Einstellungen (_dsAuf). Alle Werte gelten sofort. Gespeichert wird wie bisher:
     layout.accent, layout.rk, layout.start, die Weihnachts-Werte im Backend (saison.py, advent.py), die Karten von „Heute“ je Person. */
  _dsAuf(typ, s = "") {
    if (!this._admin()) return;
    this._modal = { type: typ, s }; this._stOpen = true; this._stA = "lk"; this._stS = ""; this._igOpen = this._labOpen = this._ortOpen = this._loOpen = false; this._edit = false; this._mrAllOpen = false;
    this._render(); this._renderModal(); try { const sc = this._scrollEl(); if (sc) sc.scrollTop = 0; } catch (_) { /* egal */ }
    if (typ === "sai") { if (!this._saiD) this._saiLoad().then(() => this._renderModal()); if (!this._advD) this._advLoad().then(() => this._renderModal()); }
    if (typ === "hzset") this._tgxLoad();
  }
  /* Bausteine */
  _dsBlatt(titel, inhalt, zu = "close") { return `<div class="ov" data-act="${zu}"></div><div class="sheet wide dsp" role="dialog" aria-modal="true" aria-label="${titel}"><div class="sh"><div><b>${titel}</b></div><button class="ibtn" data-act="${zu}" aria-label="Schließen">${ic("close", 20)}</button></div>${inhalt}</div>`; }
  _dsKarte(x) { return `<section class="card sxl stcard dsk">${x}</section>`; }
  _dsLv(k) { return k === "dev" ? `<em class="stlv l3" title="Gilt nur für diesen Browser und ist nicht in der Sicherung">📱 nur dieses Gerät</em>` : k === "usr" ? `<em class="stlv l2" title="Gilt für dich auf allen Geräten">👤 für dich, alle Geräte</em>` : `<em class="stlv l1" title="Gilt für alle Benutzer und Geräte">🏠 für alle</em>`; }
  _dsRing(g, c, s = 26) { return `<span class="sthx" style="--c:${c}">${this._gx(g, s)}</span>`; }
  _dsKopf(g, c, t, lv, unter, rechts = "") { return `<div class="sxrow stinfo st3r">${this._dsRing(g, c)}<span class="sxt"><b>${t} ${lv ? this._dsLv(lv) : ""}</b>${unter ? `<small>${unter}</small>` : ""}</span>${rechts}</div>`; }
  _dsZeile(t, unter, rechts = "") { return `<div class="dsz"><span class="sxt">${t ? `<b>${t}</b>` : ""}${unter ? `<small>${unter}</small>` : ""}</span>${rechts}</div>`; }
  _dsSeg(name, act, wert, O, k = "") { return `<div class="seg dsg" role="group" aria-label="${name}">${O.map(([v, t, vor]) => `<button class="${String(wert) === String(v) ? "sel" : ""}" aria-pressed="${String(wert) === String(v)}" data-act="${act}" data-k="${k || v}" data-v="${v}">${vor || ""}${t}</button>`).join("")}</div>`; }
  _dsSw(name, act, k, an) { return `<button class="sw ${an ? "on" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${!!an}" aria-label="${name}"></button>`; }
  _dsNav(g, c, t, unter, act, k = "", extra = "") { return `<button class="sxrow st3r" data-act="${act}" data-k="${k}">${this._dsRing(g, c)}<span class="sxt"><b>${t}</b><small>${unter}</small></span>${extra}<span class="sxg">${ic("chev", 16)}</span></button>`; }
  /* Seite „Darstellung“, sortiert danach, für wen etwas gilt */
  _dsSeite() {
    const me = this._tmMe(), G = (t, x) => `<h4 class="dsgr">${t}</h4>${this._dsKarte(x)}`;
    return `<div class="dsp">${G("Für alle", this._dsZeilen())}${G("Nur für dich · auf allen deinen Geräten", this._dsKopf("modules", "#fb923c", "Raumkarten", "", "Räume in Modul 1. Am Handy immer als Zeilen", this._dsSeg("Raumkarten", "view", this._view(), [["detail", "Groß"], ["compact", "Kompakt"]])) + this._usZeile())}${G("Nur dieses Gerät", this._dsNav("tablet", "#60a5fa", "Tablet-Modus", `${{ off: "Aus", auto: "Automatisch", on: "An" }[this._tmMode()]} · ${esc(me.name)} · ${me.has_pin ? "mit" : "ohne"} PIN`, "tmopen") + this._glasZeile())}</div>`;
  }
  /* Übersicht: die drei Zeilen mit dem, was gerade gilt */
  _dsZeilen() {
    const B = { aus: "aus", dezent: "dezent", voll: "voll" }, r = this._rkCfg(), c = this._hzCfg(), K = this._n2HK(), n = K.l.length + K.r.length;
    if (!this._admin()) return this._dsKopf("palette", "#c084fc", "Farben, Weihnachten und Startseite", "all", "Ändern können das nur Administratoren");
    return this._dsNav("palette", "#c084fc", "Farben &amp; Bewegung", `${ACC_N[this._acc()] || "Eigene Farbe"} · Bewegung ${B[r.norm]} · am Wand-Tablet ${B[r.tab]}`, "look")
      + this._dsNav("tanne", "#34d399", "Weihnachten", esc(this._saiStatus()), "saixdlg")
      + this._dsNav("house", "#4da3ff", "Startseite „Heute“", c.on ? `${c.open === "start" ? "Öffnet zuerst" : "Öffnet die letzte Seite"} · ${n - K.aus.length} von ${n} Karten` : "Ausgeschaltet", "hzopen");
  }
  /* 1 · Farben & Bewegung */
  _dsFarben() {
    const a = this._acc(), r = this._rkCfg(), eigen = !ACCENTS.includes(a), S = [["aus", "Aus"], ["dezent", "Dezent"], ["voll", "Voll"]];
    const farben = ACCENTS.map((c) => `<button class="${a === c ? "on" : ""}" aria-pressed="${a === c}" data-act="lacc" data-k="${c}"><i style="--c:${c}"></i>${ACC_N[c]}</button>`).join("")
      + `<label class="${eigen ? "on" : ""}"><i class="${eigen ? "" : "bunt"}" style="--c:${a}"></i>Eigene<input type="color" data-f="lacc" value="${a}" aria-label="Eigene Farbe"></label>`;
    return this._dsBlatt("Farben &amp; Bewegung", this._dsKarte(`${this._dsKopf("palette", "#c084fc", "Akzentfarbe", "all", "Gilt für Tasten, Schalter, Reiter und Links")}
        <div class="dsf">${farben}</div>
        <div class="dsv" aria-hidden="true"><small>So sieht es aus</small><span class="btn2 pri">Speichern</span><span class="sw on"></span><span class="lnk">Zum Plan ›</span><span class="bal"><i></i></span></div>`)
      + this._dsKarte(this._dsKopf("fan", "#38bdf8", "Bewegung", "all", "Hausfluss, Wetter vor dem Haus und Lichterkette")
        + this._dsZeile("Handy, iPad und Computer", "Dezent: ruhige Linien. Voll: dazu Regen, Schnee und Wind", this._dsSeg("Bewegung", "rkanim", r.norm, S))
        + this._dsZeile("Wand-Tablet", "Aus schont schwache Tablets wie das Fire", this._dsSeg("Bewegung am Wand-Tablet", "rktanim", r.tab, S))
        + this._dsZeile("", "„Bewegung reduzieren“ am Gerät und „Ruhig“ im Profil-Menü gehen immer vor.")));
  }
  /* 2 · Weihnachten */
  _dsWeihnacht() {
    if (!this._saiD) return this._dsBlatt("Weihnachten", this._dsKarte(this._dsZeile("", "Wird geladen …")));
    if (this._modal.s === "test") return this._dsWeihnachtTest();
    const c = this._saiCfg(), s = this._saiState(this._saiNow()), A = this._advD, ac = this._advCfg(), t = this._advTier(), sp = t === "sponsor" || t === "max", mx = t === "max", simu = this._saiSimAn();
    const heute = s.day, letzter = heute.getMonth() === 11 && heute.getDate() === 27, tag = heute.getMonth() === 11 && heute.getDate() === 26;
    const titel = c.modus === "aus" ? "Ausgeschaltet" : s.vis ? this._saiText(s) : "Startet am 1. Dezember";
    const unter = c.modus === "aus" ? "Alles sieht aus wie im übrigen Jahr" : !s.vis ? "Endet am 27. Dezember von selbst" : c.modus === "an" ? "Immer an, auch nach dem 27. Dezember" : `${s.kz ? `${s.kz} ${s.kz === 1 ? "Kerze" : "Kerzen"} · ` : ""}endet ${letzter ? "heute Nacht" : tag ? "morgen, 27.12.," : "am 27.12."} von selbst`;
    let bild = ""; try { bild = this._glasHaus("schnee"); } catch (_) { /* kein Bild */ }
    const licht = this._dsLichter(c.lichter && c.modus !== "aus"), fp = (k) => `<i class="dsp3">${({ klassisch: ["#e05a6b", "#f4d58d", "#3fa37a"], eis: ["#8cc8f5", "#e8f4ff", "#6fb6e8"], gold: ["#f4d58d", "#d9a94a", "#fff3c0"] })[k].map((x) => `<u style="background:${x}"></u>`).join("")}</i>`;
    const zu = (k) => (k === "max" ? mx : sp) ? "" : `<em class="dsl">${k === "max" ? "Sponsor Max" : "Sponsor"}</em>`;
    const wahl = [["A", "Raster", ""], ["B", "Kranz", ""], ["C", "Sterne", "sponsor"], ["D", "Dorf", "max"]].map(([v, n, k]) => `<button class="${ac.variante === v ? "on" : ""}" aria-pressed="${ac.variante === v}" data-act="advxset" data-k="variante" data-v="${v}"><span class="m" aria-hidden="true">${this._dsAdvMini(v)}</span><b>${n}</b>${k ? zu(k) : ""}</button>`).join("");
    const gesperrt = A && ((ac.variante === "C" && !sp) || (ac.variante === "D" && !mx)), N = Object.keys((this._hass.services || {}).notify || {}).filter((k) => k !== "persistent_notification" && k !== "send_message").sort();
    const zeiten = []; for (let h = 5; h <= 21; h++) for (const m of ["00", "30"]) zeiten.push(`${String(h).padStart(2, "0")}:${m}`);
    const meld = ac.notify.on ? this._dsZeile("Wann und wohin", ac.notify.dienst ? "" : "Wähle ein Handy, sonst kommt keine Meldung.", `<span class="dss"><select data-f="advnzeit" aria-label="Uhrzeit">${zeiten.map((x) => `<option ${x === ac.notify.zeit ? "selected" : ""}>${x}</option>`).join("")}</select><select data-f="advndienst" aria-label="Gerät"><option value="">Handy wählen …</option>${N.map((k) => `<option value="notify.${esc(k)}" ${ac.notify.dienst === "notify." + k ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></span>`)
      + (ac.notify.dienst ? this._dsZeile("An brennende Kerzen erinnern", "An Adventssonntagen, wenn alle das Haus verlassen", this._dsSw("Kerzen-Erinnerung", "advxkerz", "", ac.kerzen)) : "") : "";
    return this._dsBlatt("Weihnachten", `<section class="card stcard dsh">${licht}${bild ? `<div class="bi" aria-hidden="true" style="background-image:url(${bild})"></div>` : ""}<span class="c${s.vis ? "" : " ruht"}">${simu ? "Simulation" : s.vis ? "Aktiv" : c.modus === "aus" ? "Aus" : "Ruht"}</span><h3>${esc(titel)}</h3><p>${unter}</p></section>`
      + this._dsKarte(this._dsZeile(`Wann ${this._dsLv("all")}`, { auto: "Automatisch: jedes Jahr vom 1. bis 27. Dezember", an: "Immer sichtbar, zum Beispiel für Bildschirmfotos", aus: "Kein Schmuck und kein Adventskalender" }[c.modus], this._dsSeg("Wann", "saixmode", c.modus, [["auto", "Automatisch"], ["an", "Immer an"], ["aus", "Aus"]])))
      + (c.modus === "aus" ? "" : this._dsKarte(this._dsKopf("lamp", "#facc15", "Schmuck", "", "Auf „Heute“ und am Wand-Tablet")
        + this._dsZeile("Lichterkette", "", this._dsSw("Lichterkette", "saixtog", "lichter", c.lichter))
        + (A ? (c.lichter ? this._dsZeile("Farben der Lichterkette", sp ? "" : "Eis-Blau und Gold mit Sponsor", this._dsSeg("Farben der Lichterkette", "advxset", this._advEff().farbset, [["klassisch", "Klassisch", fp("klassisch")], ["eis", "Eis-Blau", fp("eis")], ["gold", "Gold", fp("gold")]], "farbset")) : "")
          + this._dsZeile("Schneefall", sp ? "" : "Mittel und Stark mit Sponsor", this._dsSeg("Schneefall", "advxset", this._advEff().schnee, [["aus", "Aus"], ["leicht", "Leicht"], ["mittel", "Mittel"], ["stark", "Stark"]], "schnee")) : "")
        + this._dsZeile("Tage bis Heiligabend zeigen", "", this._dsSw("Tage bis Heiligabend", "saixtog", "countdown", c.countdown)))
      + (A ? this._dsKarte(this._dsKopf("schedule", "#fb7185", "Adventskalender", "", "Karte auf „Heute“, 1. Dezember bis 6. Januar")
        + `<div class="dska">${wahl}</div>` + (gesperrt ? this._dsZeile("", `Gewählt, aber mit ${ac.variante === "C" ? "Sponsor" : "Sponsor Max"}. Bis dahin siehst du das Raster.`) : "")
        + this._dsZeile("Geöffnete Türchen", "Ein Kalender für die ganze Familie oder jeder seinen eigenen", this._dsSeg("Geöffnete Türchen", "advxset", ac.stand, [["gemeinsam", "Gemeinsam"], ["benutzer", "Pro Person"]], "stand"))
        + this._dsZeile("Meldung „Türchen ist da“", "", this._dsSw("Meldung", "advxnot", "", ac.notify.on)) + meld
        + this._dsZeile("Tagesschlüssel", "Aus den Türchen 6, 13, 20 und 24", `<span class="dss"><input data-f="advkey" placeholder="SW26-1206-SPON-…" aria-label="Tagesschlüssel"><button class="btn2" data-act="advxkeyin">Einlösen</button></span>`)) : ""))
      + (this._saiD.dev || (A && A.dev) ? this._dsKarte(this._dsNav("wrench", "#94a3b8", "Testen", simu ? "Simulation läuft gerade" : "Datum simulieren, Türchen ansehen, Kalender zurücksetzen", "saixdlg", "test", `<em class="sxc ok">Entwickler</em>`)) : ""));
  }
  _saiSimAn() { const d = this._saiD, s = d && d.sim; return !!(s && s.on && Date.now() / 1000 < s.until); }
  /* Lichterkette im Kopfbild der Einstellungen: zeigt die Wahl auch außerhalb der Weihnachtszeit */
  _dsLichter(an) {
    if (!an) return ""; const C = this._advLightCols(), K = Array.isArray(C) && C.length ? C : ["#e05a6b", "#f4d58d", "#3fa37a", "#8cc8f5", "#c9a6f5"];
    return `<div class="saiL" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--c:${K[i % K.length]};--i:${i}"></i>`).join("")}</div>`;
  }
  _dsAdvMini(v) {
    if (v === "B") return this._saiKranz(4, 92);
    if (v === "D") return `<svg width="120" height="78" viewBox="0 0 120 78"><ellipse cx="60" cy="80" rx="80" ry="17" fill="#e9f1f3"/><path d="M6 50 20 36 34 50V68H6zM86 50 100 36 114 50V68H86z" fill="#46505e"/><path d="M34 42 60 20 86 42V68H34z" fill="#5a6678"/><path d="M30 44 60 18 90 44" stroke="#fff" stroke-width="4" fill="none"/><path d="M4 51 20 35 36 51M84 51 100 35 116 51" stroke="#fff" stroke-width="3" fill="none"/><path d="M44 48h9v9h-9zM67 48h9v9h-9zM15 54h7v7h-7zM96 54h7v7h-7z" fill="#f4d58d"/></svg>`;
    return `<svg width="104" height="66">${Array.from({ length: 18 }, (_, i) => { const x = i % 6, y = Math.floor(i / 6);
      return v === "A" ? `<rect x="${4 + x * 16.5}" y="${4 + y * 20}" width="14" height="17" rx="4" fill="${i < 14 ? "#2d7a5c" : i === 14 ? "#e05a6b" : "#33415a"}"/>` : `<text x="${11 + x * 16.5}" y="${18 + y * 20}" font-size="14" text-anchor="middle" fill="${i < 14 ? "#fcd34d" : "#43526b"}">★</text>`; }).join("")}</svg>`;
  }
  /* 2b · Weihnachten › Testen (nur mit Entwickler-Zugang) */
  _dsWeihnachtTest() {
    const d = this._saiD, sim = this._saiSimAn(), y = this._saiState(this._saiNow()).day.getFullYear(), at = sim ? String(d.sim.at || "") : "";
    const Q = [["11-30T23:59", "30.11. 23:59"], ["12-01T08:00", "1.12."], ["12-06T08:00", "6.12."], ["12-20T08:00", "20.12."], ["12-24T08:00", "24.12."], ["12-25T08:00", "25.12."], ["12-27T08:00", "27.12."], ["12-28T08:00", "28.12."]];
    const zurueck = `<button class="lnk dsback" data-act="saixdlg">‹ Weihnachten</button>`;
    if (!d.dev && !(this._advD && this._advD.dev)) return this._dsBlatt("Weihnachten testen", zurueck + this._dsKarte(this._dsZeile("", "Das geht nur mit Entwickler-Zugang.")));
    return this._dsBlatt("Weihnachten testen", zurueck + (d.dev ? this._dsKarte(this._dsKopf("schedule", "#60a5fa", "Datum simulieren", "", "Verschiebt nur Schmuck und Kalender. Heizpläne, Automationen und Entitäten bleiben bei der echten Zeit")
        + (sim ? this._dsZeile(`Läuft: ${esc(at.replace("T", " "))}`, `Endet um ${new Date(d.sim.until * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr`, `<button class="btn2" data-act="saixoff">Beenden</button>`) : "")
        + `<div class="dsc">${Q.map(([v, l]) => `<button class="${at.slice(5, 10) === v.slice(0, 5) ? "sel" : ""}" data-act="saixsim" data-k="${y}-${v}">${l}</button>`).join("")}</div>`
        + this._dsZeile("Eigener Zeitpunkt", "", `<span class="dss"><input data-f="saisimat" value="${sim ? esc(at) : `${y}-12-24T08:00`}" placeholder="JJJJ-MM-TTTHH:MM" aria-label="Zeitpunkt"><select data-f="saisimmin" aria-label="Dauer">${[15, 30, 60, 120, 480].map((n) => `<option value="${n}" ${n === (this._saiMin || 60) ? "selected" : ""}>${n < 60 ? n + " Min." : n / 60 + " Std."}</option>`).join("")}</select><button class="btn2" data-act="saixgo">Simulieren</button></span>`)) : "")
      + (this._advD && this._advD.dev ? this._dsKarte(this._dsKopf("tanne", "#34d399", "Kalender testen", "", "In der Simulation geöffnete Türchen werden nicht gespeichert")
        + `<div class="dsc"><button data-act="advxpeek">Alle Türchen ansehen</button><button data-act="advxreset">Kalender zurücksetzen</button><button data-act="advxsign">Tages-Codes signieren</button></div>`
        + this._dsZeile("Testschlüssel", "SW26-XMAS-SPON-T7K4-Q9M2 · SW26-XMAS-SMAX-T3R8-D5VX. Echte Tagesschlüssel siehst du nur mit „Entwickler-Zugang zum Testen aus“ in der Sponsor-Lounge.")) : ""));
  }
  /* 3 · Startseite „Heute“ */
  static DS_KARTEN = { kennzahlen: ["energyMix", "Kennzahlen", "Solar, Haus, Akku, Netz"], plan: ["schedule", "Hausplan", "nächste 24 Stunden"], entschieden: ["pencil", "Heute entschieden", ""], unten: ["flat", "Räume · Läuft gerade", ""], advent: ["tanne", "Adventskalender", "im Dezember"],
    wartet: ["chat", "Wartet auf dein Ja", ""], hinweise: ["bell", "Hinweise", ""], schnell: ["bolt", "Schnellaktionen", ""], ziele: ["target", "Ziele", ""], woche: ["meter", "Diese Woche", ""] };
  _dsQaBild(q) { const g = { fh: "thermostat", pe: "people", lf: "dehumid", ww: "boiler", ev: "car", sf: "smoke", mu: "bin", li: "lamp", rb: "shutter" }[this._hzQaGroup(q)]; return (g && this._gx(g, 30)) || ic(this._tgxIcon(q.act), 24); }
  _dsStart() {
    const c = this._hzCfg(), K = this._n2HK(), D = this.constructor.DS_KARTEN, st = this._hass.states, Q = this._hzQaOn() ? this._hzQa() : [];
    const karten = [...K.l, ...K.r].filter((id) => D[id]).map((id) => { const [g, t, u] = D[id], an = !K.aus.includes(id); return `<div class="${an ? "" : "aus"}"><span aria-hidden="true">${this._gx(g, 28)}</span><span>${t}${u ? `<small>${u}</small>` : ""}</span>${this._dsSw(t, "n2hk", id + ":aus", an)}</div>`; }).join("");
    const eigen = Q.map((q) => `<span>${this._dsQaBild(q)}${esc(this._hzQaName(q))}</span>`).join(""), vor = [["car", "Auto voll laden"], ["people", "Ich bin weg"], ["boiler", "Warmwasser jetzt"], ["sun", "Auto nur Sonne"]].map(([g, t]) => `<span>${this._gx(g, 26)}${t}</span>`).join("");
    const nm = (e) => esc(st[e] ? this._wzName(e) : e), aus = c.batoff, thr = Object.entries(c.batthr).filter(([e]) => !aus.includes(e));
    const ausn = thr.map(([e, v]) => this._dsZeile(nm(e), esc(e), `<div class="seg dsg" role="group" aria-label="Schwelle">${[5, 10, 15, 20].map((p) => `<button class="${v === p ? "sel" : ""}" aria-pressed="${v === p}" data-act="hzbatthr" data-k="${esc(e)}" data-v="${p}">${p} %</button>`).join("")}</div>`)).join("")
      + aus.map((e) => this._dsZeile(nm(e), `${esc(e)} · meldet nie`, `<button class="btn2" data-act="hzbaton" data-k="${esc(e)}">Wieder melden</button>`)).join("");
    return this._dsBlatt("Startseite „Heute“", this._dsKarte(this._dsKopf("house", "#4da3ff", "Öffnen &amp; Begrüßung", "all")
        + this._dsZeile("Startseite verwenden", c.on ? "" : "Aus: Das Dashboard öffnet das zuletzt benutzte Modul", this._dsSw("Startseite verwenden", "hzsw", "on", c.on))
        + (c.on ? this._dsZeile("Beim Öffnen zeigen", "", this._dsSeg("Beim Öffnen zeigen", "hzopenm", c.open, [["start", "Heute"], ["last", "Letzte Seite"]])) + this._dsZeile("Mit Namen begrüßen", "", this._dsSw("Mit Namen begrüßen", "hzsw", "greet", c.greet)) : ""))
      + (c.on ? this._dsKarte(`${this._dsKopf("modules", "#fb923c", "Karten auf „Heute“", "usr", "Ein- und ausblenden. Verschieben geht direkt auf der Seite")}<div class="dskk">${karten}</div><div class="dsb"><button class="btn2" data-act="hzordnen">Auf der Seite anordnen</button></div>`)
        + this._dsKarte(`${this._dsKopf("bolt", "#facc15", "Schnellaktionen", "all", Q.length ? `${Q.length} von 8 gewählt, auf „Heute“ und am Wand-Tablet mit Modulkacheln` : "Vorauswahl. Du kannst bis zu 8 eigene wählen")}<div class="dsq">${eigen || vor}<button data-act="hzqaset">Auswählen</button></div>`) : "")
      + this._dsKarte(this._dsKopf("battery", "#a78bfa", "Leere Batterien melden", "all", "Fensterkontakte, Melder und andere Geräte")
        + this._dsZeile("Melden ab", "Hausspeicher und Auto zählen nicht mit", this._dsSeg("Melden ab", "hzbat", c.bat, [[5, "5 %"], [10, "10 %"], [15, "15 %"], [20, "20 %"]]))
        + (ausn ? this._dsZeile("Ausnahmen", "Geräte mit eigener Schwelle oder ohne Meldung") + ausn : this._dsZeile("Ausnahmen", "Keine. „Nie melden“ und „Erst ab 5 %“ stehen direkt am Hinweis"))));
  }
