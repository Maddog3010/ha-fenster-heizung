  /* ================= Tablet-Modus · Einstellungen in neuer Optik (2026.11.5b13) =================
     Kopf mit kleiner Vorschau des Tablets (Leiste, Startseite, Ausrichtung) und dem Zustand auf einen Blick.
     Fünf Reiter statt einer langen Liste: Tablet, Anzeige, Module, Display, Verwalten (nur Administratoren in der normalen Ansicht).
     Neu: Startseite wählbar, Ruhebild „Uhr“, Wetter-Szene abschaltbar, Nachtruhe (Ruhebild dunkler, Display-Licht gedimmt),
     Display testen, Ruhemodus jetzt, Seite neu laden, Leiste und Module mit einem Tipp zurücksetzen. */
  _tmHome() { const h = this._tmC().home; return h && h !== "st" && this._tmItems().some((x) => x.id === h) ? h : "st"; }
  _tmHm(d = new Date()) { return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
  _tmNight() {
    const n = this._tmC().night || {}; if (!n.on || n.from === n.to) return false;
    const hm = this._tmHm(); return n.from < n.to ? hm >= n.from && hm < n.to : hm >= n.from || hm < n.to;
  }
  /* Kleines Bild des Tablets: Leiste, Startseite und Ausrichtung wie eingestellt */
  _tmxPreview(c) {
    const items = this._tmItems(), L = this._mdList(), land = window.innerWidth >= window.innerHeight, home = this._tmHome();
    const bild = (x, s) => (x.id === "lg" || x.id === "mx" ? this._gx(x.id === "mx" ? "crown" : "star", s) || ic(x.icon, s) : this._mrDisc(L.find((m) => m.id === x.id) || x, s));
    const leiste = `<div class="l"><span class="${home === "st" ? "a" : ""}">${this._gx("house", 15)}</span>${this._tm2Rail(items).map((x) => `<span class="${home === x.id ? "a" : ""}">${bild(x, 17)}</span>`).join("")}<span>${this._gx("modules", 14)}</span></div>`;
    const kacheln = home === "st" && !this._tm2WandAn(), seite = items.find((x) => x.id === home);
    const mitte = home !== "st" && seite ? `<div class="m k1"><div>${bild(seite, 44)}</div></div>`
      : kacheln ? `<div class="m k">${items.filter((x) => x.id !== "st").slice(0, 6).map((x) => `<div>${bild(x, 26)}</div>`).join("")}</div>`
      : `<div class="m"><div class="u">${this._tmHm()}</div><div class="h" style="background-image:url(${this._glasBild("haus-tag")})"></div><div class="z" style="--z:#7c6a58"></div><div class="z" style="--z:#5a7a72"></div><div class="z" style="--z:#6b6480"></div></div>`;
    return `<div class="tmb1${land ? "" : " hoch"}" aria-hidden="true"><div>${land ? leiste + mitte : mitte + leiste}</div></div>`;
  }
  _tmxState(ent, onWord, offWord) {
    const s = ent && this._hass.states[ent]; if (!s) return ["", "–"];
    const on = s.state === "on", ago = s.last_changed ? this._hzSince(s.last_changed) : "";
    return [on ? "on" : "off", `${on ? onWord : offWord}${ago ? ` · ${ago}` : ""}`];
  }
  _tmSetHtml() {
    const inT = this._modal.type === "tmset", me = this._tmMe(), c = this._tmC(), adm = this._admin(), lock = this._tmLocked(), st = this._hass.states;
    const mods = this._mdList().filter((x) => x.id !== "st"), items = this._tmItems();
    const tabs = [["dev", "Gerät"], ["show", "Anzeige"], ["mods", "Module"], ["disp", "Display"], ...(!inT && adm ? [["adm", "Alle Tablets"]] : [])];
    const tab = tabs.some((t) => t[0] === this._tmxTab) ? this._tmxTab : "dev", dis = lock ? " disabled" : "";
    const zu = (h) => (lock ? h.replace(/<(button|input|select)(?=[ >])/g, "<$1 disabled") : h);   /* gesperrt: ansehen ja, ändern nein */
    const seg = (name, act, w, O) => this._dsSeg(name, act, w, O), sw = (act, an, name, k = "") => this._dsSw(name, act, k, an), Z = (t, u, r) => this._dsZeile(t, u, r);
    const kopf = (g, f, t, u, r) => this._dsKopf(g, f, t, "", u, r), K = (x) => this._dsKarte(x), btn = (act, t, extra = "", pri = "") => `<button class="btn2 ${pri}" data-act="${act}" ${extra}>${t}</button>`;
    const pille = (an, t) => `<span class="dsp1 ${an ? "" : "n"}">${t}</span>`, feld = (x) => `<span class="dss">${x}</span>`;
    const disp = c.screen ? (st[c.screen] ? `Display ${st[c.screen].state === "on" ? "an" : "aus"}` : "Display-Schalter fehlt") : c.notify ? "HA-App weckt" : "Display nicht verbunden";
    const hero = `<section class="card stcard dsk tmbh">${this._tmxPreview(c)}<div class="r"><h3>${esc(me.name)} ${this._dsLv("dev")}</h3><p>${esc(this._tmKind().label)} · ${window.innerWidth} × ${window.innerHeight}</p>
      <div class="cs">${inT ? pille(1, "Tablet-Modus an") : ""}${pille(me.has_pin, me.has_pin ? "Mit PIN" : "Ohne PIN")}${pille(c.notify || (c.screen && st[c.screen]), disp)}${c.night && c.night.on ? pille(this._tmNight(), `Nachts dunkler ${c.night.from}–${c.night.to}`) : ""}</div>
      ${inT ? "" : zu(seg("Tablet-Modus", "tmmode", this._tmMode(), [["off", "Aus"], ["auto", "Automatisch"], ["on", "Immer an"]])) + `<p class="h">Ersetzt auf diesem Gerät die normale Ansicht. Automatisch: Touchgeräte ab 600 px Breite.</p>`}</div></section>`;
    const sperre = lock ? K(kopf("shield", "#fbbf24", "Geschützt mit PIN", "Ansehen geht, Ändern erst nach der PIN", btn("tmunl", "Entsperren", "", "pri"))) : "";
    let body = "";
    if (tab === "dev") {
      const opts = items.map((x) => `<option value="${x.id}"${this._tmHome() === x.id ? " selected" : ""}>${esc(x.id === "st" ? "Start" : this._tm2Name(x))}</option>`).join(""), wand = this._tm2WandAn();
      body = zu(K(kopf("tablet", "#60a5fa", "Dieses Tablet")
          + Z("Name", "Damit du die Tablets auseinanderhältst", feld(`<input data-f="tmname" value="${esc(me.name)}" maxlength="24" aria-label="Name">`))
          + Z("PIN", me.has_pin ? "6 Stellen · schützt die Einstellungen und Schalten mit Folgen" : "Ohne PIN kann jeder am Tablet alles ändern", btn("tmchg", me.has_pin ? "PIN ändern" : "PIN festlegen", "", me.has_pin ? "" : "pri")))
        + K(kopf("house", "#34d399", "Startseite")
          + Z("Öffnet zuerst", "Auch nach der Zeit ohne Berührung", feld(`<select data-f="tmsel" data-k="home" aria-label="Startseite">${opts}</select>`))
          + Z("„Start“ zeigt", "Übersicht: Uhr, Haus und Räume. Module: Kacheln zum Blättern", seg("Start zeigt", "tm2wds", wand ? "wand" : "tiles", [["wand", "Übersicht"], ["tiles", "Module"]]))
          + (adm && !wand ? Z("Modulkacheln", "Welche Kacheln „Start“ zeigt. Gilt für alle Tablets", btn("hztiles", "Kacheln wählen")) : "")
          + Z("Zurück zur Startseite nach", "Ohne Berührung", seg("Zurück zur Startseite nach", "tmih", c.idle_home, [[0, "Aus"], [2, "2 Min."], [5, "5 Min."], [15, "15 Min."]]))))
        + (inT ? K(kopf("bolt", "#facc15", "Jetzt") + `<div class="dsb tmbj">${btn("tmsleepnow", "Ruhemodus jetzt")}${btn("tmreload", "Seite neu laden")}${zu(btn("tmend", "Tablet-Modus beenden"))}</div>`)
          : K(kopf("plug", "#2dd4bf", "Immer im Tablet-Modus starten", "Diesen Link als Startseite in Fully Kiosk oder Kiosk Satellite eintragen") + `<div class="tmbl"><code>${esc(this._tmUrlStr())}</code>${btn("tmcopy", "Kopieren")}</div>`));
    } else if (tab === "show") {
      const haus = `linear-gradient(90deg,rgba(10,14,20,.75),transparent),url(${this._glasBild("haus-tag")})`, uhr = this._tmHm();
      const R = [["auto", "Haus nach Wetter", `<i style="background-image:${haus}">${uhr}</i>`], ["clock", "Nur Uhr", `<i>${uhr}</i>`], ...[["en", "Energie", `<i>${this._gx("bolt", 42)}</i>`], ["ef", "Hausfluss", `<i>${this._gx("house", 42)}</i>`]].filter(([k]) => mods.some((x) => x.id === k) && (k !== "ef" || this._efxSp()))];
      const n = c.night || {};
      body = zu(K(kopf("palette", "#c084fc", "Größe") + Z("Schrift und Tasten", "Auto richtet sich nach dem Display", seg("Größe", "tmsz", c.size, [["auto", "Auto"], ["large", "Groß"], ["xl", "Sehr groß"]])))
        + K(kopf("moon", "#818cf8", "Ruhemodus", "Ruhebild statt Inhalt. Berühren oder Bewegung weckt auf")
          + Z("Beginnt nach", "Ohne Berührung", seg("Ruhemodus nach", "tmsl", c.sleep, [[0, "Aus"], [5, "5 Min."], [15, "15 Min."], [30, "30 Min."]]))
          + `<div class="tmbr" role="group" aria-label="Ruhebild">${R.map(([k, t, b]) => `<button class="${c.rest === k ? "on" : ""}" aria-pressed="${c.rest === k}" data-act="tm2rest" data-k="${k}">${b}${t}</button>`).join("")}</div>`
          + (c.rest === "auto" ? Z("", "Ist gerade Energie oder Hausfluss offen, bleibt deren Wandanzeige stehen") : "")
          + (mods.some((x) => x.id === "wx") ? Z("Wetter-Szene bei einer Warnung", "Zeigt die Lage, solange die Warnung läuft", sw("tmrestwx", c.rest_wx !== false, "Wetter-Szene bei einer Warnung")) : "")
          + Z("Warnungen wecken auf", "Zum Beispiel ein Alarm oder ein Unwetter", sw("tmww", c.wake_warn, "Warnungen wecken auf")))
        + K(kopf("lamp", "#facc15", "Nachts dunkler", n.on ? "" : "Dunkleres Ruhebild und weniger Licht am Display", sw("tmnight", n.on, "Nachts dunkler"))
          + (n.on ? Z("Zeit", this._tmNight() ? "Gerade ist Nachtruhe" : "Gerade ist keine Nachtruhe", feld(`<input type="time" data-f="tmnf" value="${esc(n.from || "22:00")}" aria-label="von"><input type="time" data-f="tmnt" value="${esc(n.to || "06:00")}" aria-label="bis">`))
            + Z("Helligkeit", "Nur, wenn das Display in Home Assistant ein Licht ist", seg("Helligkeit", "tmnbri", n.bri, [[10, "10 %"], [20, "20 %"], [30, "30 %"], [50, "50 %"]])) : "")));
    } else if (tab === "mods") {
      const rail = this._tm2Rail(items), ids = rail.map((x) => x.id), hid = c.dock_hide || [], own = (c.rail || []).length > 0, mk = this._mdState().on.mk;
      const bild = (x, s) => (x.id === "lg" || x.id === "mx" ? this._gx(x.id === "mx" ? "crown" : "star", s) : this._mrDisc(x, s));
      body = zu(K(kopf("modules", "#fb923c", "Leiste", "Start, bis zu vier Module und „Mehr“")
          + `<div class="tmbd"><div class="f">${this._gx("house", 34)}Start</div>${rail.map((x) => `<div>${bild(x, 34)}${esc(this._tm2Name(x))}</div>`).join("")}<div class="f">${this._gx("modules", 34)}Mehr</div></div>
          <div class="tmbm">${mods.map((x) => { const o = hid.includes(x.id) ? "aus" : ids.includes(x.id) ? "leiste" : "mehr"; return `<div class="${o === "aus" ? "off" : ""}"><span>${this._mrDisc(x, 30)}</span><b>${esc(this._tm2Name(x))}</b>${this._dsSeg(esc(this._tm2Name(x)), "tmort", o, [["leiste", "Leiste"], ["mehr", "Mehr"], ["aus", "Aus"]], x.id)}</div>`; }).join("")}</div>`
          + (own || hid.length ? Z("", "Eigene Auswahl", btn("tmrailreset", "Automatisch")) : Z("", "Gerade automatisch: Modul 1 bis 4, alle Module sichtbar")))
        + (this._mxOk() ? K(kopf("crown", "#fbbf24", "Max-Cockpit") + Z("In der Leiste", "Eigener Punkt nach „Start“. Das letzte Modul rutscht nach „Mehr“", sw("tmmxopt", this._mxTab().dock, "Max-Cockpit in der Leiste", "dock")) + Z("Als Kachel auf „Start“", "Die Zusammenfassung, wenn „Start“ die Module zeigt", sw("tmmxopt", this._mxTab().tile, "Max-Cockpit als Kachel", "tile"))) : "")
        + K(this._dsKopf("music", "#c084fc", "Musik", "all", `Modul 23, in Entwicklung. Nur im Tablet-Modus sichtbar${adm ? "" : ". Ändern können das nur Administratoren"}`, adm ? sw("tmmk", mk, "Musik im Tablet") : pille(mk, mk ? "An" : "Aus")) + (adm && mk ? Z("Musik einrichten", "Boxen und Quellen", btn("tmmkbe", "Öffnen")) : "")));
    } else if (tab === "disp") {
      const alle = Object.keys(st).filter((e) => e.startsWith("binary_sensor.")), mot = alle.filter((e) => ["motion", "occupancy", "presence"].includes((st[e].attributes || {}).device_class)), ms = this._tmxState(c.motion, "Bewegung", "ruhig");
      const dienste = [...new Set([...Object.keys((this._hass.services || {}).notify || {}).filter((x) => x.startsWith("mobile_app_")).sort(), ...(c.notify ? [c.notify] : [])])];
      const wahl = (list, w, k, leer, re) => (lock ? pille(0, w ? esc((st[w] && st[w].attributes.friendly_name) || w) : "Keiner") : `<div class="tmbw">${this._wzSel(list, w, "tmsel", `data-k="${k}"`, leer, re)}</div>`);
      body = K(kopf("tablet", "#60a5fa", "Display", "Home Assistant schaltet das Display des Tablets", c.screen ? pille(st[c.screen] && st[c.screen].state === "on", st[c.screen] ? (st[c.screen].state === "on" ? "An" : "Aus") : "Fehlt in Home Assistant") : "")
          + Z("Schalter", "Fully Kiosk: Schalter „Screen“. Kiosk Satellite: Licht „Screen“", wahl(this._tmScreens(c.screen), c.screen, "screen", "– keiner –", /screen|display|bildschirm/i))
          + zu(Z("Ausschalten nach", "Ohne Bewegung. Braucht Schalter und Bewegungsmelder", seg("Display ausschalten nach", "tmoff", c.off_after, [[0, "Nie"], [10, "10 Min."], [30, "30 Min."]]))
          + Z("Android ohne Kiosk-App", "Die HA-App kann das Display nur einschalten", feld(`<select data-f="tmsel" data-k="notify" aria-label="HA-App (Android)"><option value="">Keine</option>${dienste.map((d) => `<option value="${esc(d)}"${d === c.notify ? " selected" : ""}>${esc(d.replace(/^mobile_app_/, "").replace(/_/g, " "))}</option>`).join("")}</select>`))
          + (c.screen || c.notify ? Z("Jetzt ausprobieren", c.screen ? "Geht kurz aus und nach 3 Sekunden wieder an" : "Die HA-App bekommt den Befehl zum Einschalten", btn("tmtest", "Display testen")) : "")))
        + K(kopf("people", "#34d399", "Bewegungsmelder", "Bewegung schaltet das Display an und beendet das Ruhebild", c.motion ? pille(ms[0] === "on", ms[0] ? ms[1] : "Fehlt in Home Assistant") : "")
          + Z("Sensor", "Wird auch bei dunklem Display überwacht", wahl(mot.length ? mot : alle, c.motion, "motion", "– keiner –")));
    } else {
      const T = (this._tm && this._tm.tablets) || [];
      body = K(kopf("tablet", "#60a5fa", "Alle Tablets", "Nur für Administratoren") + (T.length ? T.map((t) => Z(`${esc(t.name)}${t.id === me.id ? " · dieses" : ""}`, `${t.kind === "fully" ? "Fully Kiosk" : t.kind === "app" ? "HA-App" : "Browser"} · ${esc(t.size || "")} · ${t.has_pin ? "mit PIN" : "ohne PIN"} · zuletzt ${t.seen ? this._hzSince(new Date(t.seen * 1000).toISOString()) : "–"}`,
          t.has_pin || t.id !== me.id ? feld(`${t.has_pin ? btn("tmreset", "PIN zurücksetzen", `data-id="${esc(t.id)}"`) : ""}${t.id === me.id ? "" : btn("tmdel", "Entfernen", `data-id="${esc(t.id)}"`)}`) : "")).join("") : Z("", "Noch kein Tablet angemeldet")))
        + (this._mqOn && this._mqOn("tb") ? K(this._dsNav("crown", "#fbbf24", "Wand-Tablet-Extras", "Raum, Nacht, Schnellaktionen, Alarm · Sponsor Max · für dieses Tablet", "mqxset", "tb")) : "");
    }
    const bar = `<div class="tmbt1" role="tablist">${tabs.map(([k, t]) => `<button role="tab" class="${tab === k ? "sel" : ""}" aria-selected="${tab === k}" data-act="tmxtab" data-k="${k}">${t}</button>`).join("")}</div>`;
    const fuss = inT ? btn("tmdone", "Fertig", "", "pri") : btn("tmstart", "Tablet-Modus jetzt starten", dis, "pri");
    return this._dsBlatt("Tablet-Modus", `${hero}${sperre}${bar}<div class="tmbk">${body}</div><div class="tmbf">${fuss}</div>`, inT ? "tmdone" : "close");
  }
  _tmxAct(a, b) {
    const k = b.dataset.k, c = this._tmC();
    if (a === "tmxtab") { this._tmxTab = k; this._renderModal(); const sh = this.shadowRoot.querySelector("#modal .sheet"); if (sh) sh.scrollTop = 0; return true; }
    if (a === "tmreload") { location.reload(); return true; }
    if (a === "tmsleepnow") { this._modal = null; this._renderModal(); this._tmSleep = true; this._tmGuard = Date.now() + 700; this._render(); return true; }
    if (this._tmLocked()) return false;
    if (a === "tmmxopt") { if (["dock", "tile"].includes(k)) { this._mxTabSet({ [k]: !this._mxTab()[k] }); this._renderModal(); this._render(); } return true; }
    if (a === "tmrestwx") { this._tmSave({ rest_wx: c.rest_wx === false }); return true; }
    if (a === "tmnight") { this._tmSave({ night: { ...(c.night || {}), on: !(c.night && c.night.on) } }); return true; }
    if (a === "tmnbri") { this._tmSave({ night: { ...(c.night || {}), bri: +k } }); return true; }
    if (a === "tmrailreset") { this._tmSave({ rail: [], dock_hide: [] }); return true; }
    if (a === "tmort") {   /* Modul in der Leiste, unter „Mehr“ oder aus */
      const v = b.dataset.v, alle = this._tm2Rail(this._tmItems()).map((x) => x.id), fest = alle.filter((x) => x === "lg" || x === "mx").length, cur = alle.filter((x) => x !== "lg" && x !== "mx"), hid = (c.dock_hide || []).filter((x) => x !== k), rest = cur.filter((x) => x !== k);
      if (v === "leiste") {
        if (cur.includes(k)) return true;
        if (cur.length >= 4 - fest) { this._toast(fest ? `Neben Lounge und Cockpit ${4 - fest === 1 ? "passt ein Modul" : `passen ${4 - fest} Module`} in die Leiste. Erst eines auf „Mehr“ stellen.` : "In die Leiste passen vier Module. Erst eines auf „Mehr“ stellen."); return true; }
        this._tmSave({ rail: [...cur, k], dock_hide: hid }); return true;
      }
      if (cur.includes(k) && !rest.length) { this._toast("Mindestens ein Modul bleibt in der Leiste."); return true; }
      this._tmSave({ dock_hide: v === "aus" ? [...hid, k] : hid, ...(cur.includes(k) ? { rail: rest } : {}) }); return true;
    }
    if (a === "tmmk") {   /* Modul 23 · Musik: global an/aus (Administratoren), Musik-Backend erscheint dann in der Seitenleiste */
      const s = this._mdState(); s.on.mk = !s.on.mk; this._mdSave(); this._renderModal(); this._render();
      this._toast(s.on.mk ? "Musik ist an – das Musik-Backend steht gleich in der Seitenleiste" : "Musik ist aus");
      return true;
    }
    if (a === "tmmkbe") { this._modal = null; this._renderModal(); this._nav(MK_BACKEND); return true; }
    if (a === "tmtest") {
      const me = this._tmMe();
      this._hass.callWS({ type: "fenster_heizung/tm_test", tid: me.id, ...(this._tmPin ? { pin: this._tmPin } : {}) })
        .then((r) => this._toast(r && r.ok ? (r.off ? "Display geht kurz aus und nach 3 Sekunden wieder an" : "Die HA-App bekommt den Befehl zum Einschalten") : r && r.error === "fehlt" ? "Der Display-Schalter fehlt in Home Assistant" : "Erst einen Display-Schalter wählen"))
        .catch(() => this._toast("Das ging nicht – ist die Integration aktuell?"));
      return true;
    }
    return false;
  }
