  /* ================= Haus-Akte: Android-App installieren und verbinden =================
     Store: Eintrag „Haus-Akte“ für alle Stufen. Die Erstinstallation geht nur auf dem Android-Gerät selbst, Updates holt die App danach selbst von GitHub.
     Einstellungen › Verbinden › Haus-Akte: Verbindung mit Modul 15 (Garantien und Geräte), nur Sponsor Max.
     Modul 15: kleiner Hinweis, solange die App auf diesem Gerät fehlt. */
  _haGeraet() {
    const n = navigator, ua = n.userAgent || "", k = this._tmKind(); if (/iPadOS/.test(k.label)) return "ios";
    if (/Android|Silk|KFA|KFT/i.test(ua)) return k.kind === "fully" ? "kiosk" : /Silk|KFA|KFT/i.test(ua) ? "fire" : "android";
    return /Linux (x86_64|aarch64)/.test(ua) && n.maxTouchPoints > 1 && this._tmTouch() ? "android" : "rechner";   /* Android-Tablets melden sich in Chrome oft als Rechner */
  }
  _haNeu() {   /* neueste Version der App; einmal je Sitzung, nur wenn die Karte zu sehen ist */
    if (this._haR) return this._haR; this._haR = { st: "laedt" };
    fetch("https://api.github.com/repos/Maddog3010/haus-akte-android/releases/latest").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((r) => { const a = (r.assets || []).find((x) => /\.apk$/.test(x.name) && String(x.browser_download_url).startsWith("https://github.com/Maddog3010/haus-akte-android/")); this._haR = a ? { st: "da", v: String(r.tag_name || "").slice(0, 20), url: a.browser_download_url, mb: a.size / 1048576 } : { st: "fehlt" }; })
      .catch((e) => { this._haR = { st: e === 404 ? "fehlt" : "netz" }; }).finally(() => this._haMal());
    return this._haR;
  }
  _haStand(v) { try { if (v != null) swLS.setItem("fh_ha_app", v); return swLS.getItem("fh_ha_app") || ""; } catch (_) { if (v != null) this._haMem = v; return this._haMem || ""; } }
  _haMal() { if (this._modal && ["msset", "stodet"].includes(this._modal.type)) this._renderModal(); if (this._stOpen || this._igOpen || (this._mdActive && this._mdActive() === "wa")) this._render(); }
  _haG() { return this._wt().gar || {}; }
  _haAn() { return !!(this._haG().on && this._lgMax()); }   /* Verbindung eingeschaltet und erlaubt; ersetzt das frühere Lab „ga“ */
  _haMeldet() { const G = this._haG(); return !!(G.on && G.at); }
  _haDa() { return this._haStand() === "da"; }
  /* Eintrag im Store */
  _haBild() {
    const b = (x, y, w, h, r, f, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" opacity="${o}"/>`;
    return `<svg viewBox="0 0 320 180" aria-hidden="true" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block"><defs><linearGradient id="haB" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3b86d6"/><stop offset="1" stop-color="#12365f"/></linearGradient></defs>${b(0, 0, 320, 180, 0, "url(#haB)")}${b(150, 20, 46, 40, 8, "#f0793a")}${b(200, 20, 46, 40, 8, "#fbbf24")}${b(250, 20, 40, 40, 8, "#34d399")}${b(138, 38, 166, 164, 14, "#f8fbff")}${[[62, 92, "#c4552d"], [90, 74, "#2f78c4"], [118, 84, "#4d8230"], [146, 60, "#b98900"]].map(([y, w, f]) => b(152, y, 18, 18, 5, f) + b(178, y + 1, w, 7, 3.5, "#1f3a56") + b(178, y + 11, w * .62, 5, 2.5, "#9fb3c6")).join("")}<svg x="28" y="46" width="88" height="88" viewBox="${(HA_SYMBOL.match(/viewBox="([^"]+)"/) || [0, "0 0 48 48"])[1]}">${HA_SYMBOL.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg></svg>`;
  }
  _haStore() {
    const g = this._haGeraet(), and = g === "android" || g === "fire", da = and && this._haDa(), v = this._haMeldet();
    return { id: "hausakte", app: 1, n: "Haus-Akte", sub: "App für Android und iOS", cat: "apps", c: "#1c5fa8", i: "shield", mids: ["wa"], konto: "", k: "hausakte garantie beleg rechnung inventar versicherung android app", on: da || v, top: 1, nodot: 1, conn: "Lokal", src: "Eigene App",
      zust: da && v ? "Installiert und verbunden" : da ? "Installiert" : v ? "Verbunden" : and ? "Kostenlos" : g === "ios" ? "iOS-App im Test" : "Am Android-Gerät installieren", tat: da || v || !and ? "Ansehen" : "Installieren",
      st: "Belege, Garantien und Schäden in einer App", desc: "Belege scannen, Garantien im Blick behalten und Schäden für die Versicherung festhalten.", feats: [], steps: [] };
  }
  /* Drei Schritte auf Android, sonst ein Satz, wie es geht. Ohne Max entfällt das Verbinden. */
  _haSchritte() {
    const g = this._haGeraet(), G = this._haG(), satz = (t, u) => this._dsZeile(t, u);
    if (g === "rechner") return satz("Auf dem Gerät selbst installieren", "Öffne Strom & Wärme auf deinem Android-Tablet oder -Smartphone und tippe dort im Store auf Haus-Akte. Am Rechner geht es nicht.");
    if (g === "ios") return satz("Haus-Akte für iPhone und iPad", "Die iOS-App ist noch im Test und lässt sich hier nicht laden. Hast du sie schon, funktioniert sie weiter wie bisher.");
    if (g === "kiosk") return satz("Hier lässt sich nichts laden", "Fully Kiosk ist auf Anzeigen eingestellt. Öffne Strom & Wärme auf diesem Tablet einmal in der Home-Assistant-App oder in Chrome.");
    if (this._haDa()) return satz("Auf diesem Gerät installiert", "Updates holt sich die App selbst von GitHub.") + `<div class="syp"><div class="syb"><a class="btn2 pri" href="hausakte://start">App öffnen</a>${this._syKnopf("Neu installieren", "waxgapp0")}</div></div>`;
    const R = this._haNeu(), s = this._haStand(), da = R.st === "da", A = this._wtGa, adm = this._admin(), max = this._lgMax();
    const info = da ? `Version ${esc(R.v)} · ${R.mb.toFixed(1).replace(".", ",")} MB.` : R.st === "laedt" ? "Sucht die neueste Version …" : R.st === "fehlt" ? "Noch nicht veröffentlicht." : "GitHub ist gerade nicht erreichbar.";
    const laden = (t, pri) => da ? `<a class="btn2 ${pri ? "pri" : ""}" data-act="waxgappl" href="${esc(R.url)}" target="_blank" rel="noopener">${t}</a>` : R.st === "netz" ? this._syKnopf("Noch einmal", "waxgappn") : `<button class="btn2" disabled>${t}</button>`;
    const n = s === "auf" ? 2 : s === "verb" && max ? 3 : 1, schritt = (i, t, u) => `<li class="${i < n ? "ok" : i === n ? "an" : ""}"${i === n ? ' aria-current="step"' : ""}><i>${i < n ? ic("check", 14) : i}</i><span><b>${t}</b><small>${u}</small></span></li>`;
    const quelle = g === "fire" ? "Erlaube vorher unter Einstellungen › Sicherheit „Apps unbekannter Herkunft“." : "Fragt Android nach, erlaube „Aus dieser Quelle zulassen“. Meldet sich Play Protect, wähle „Trotzdem installieren“.";
    const kn = n === 1 ? laden("App laden", true) : n === 2 ? this._syKnopf("Ist installiert", max ? "waxgappv" : "waxgappd", true) + laden("Noch einmal laden") : (adm ? this._haVerbKnopf() : "") + this._syKnopf(adm ? "Ohne Verbindung" : "Fertig", "waxgappd", !adm);
    return `<ol class="has">${schritt(1, "App laden", `${info}${da ? " Der Browser lädt die Datei von GitHub, ohne Play Store." : ""}`)}${schritt(2, "Installieren", `Tippe auf die geladene Datei. ${quelle}`)}${max ? schritt(3, "Verbinden", adm ? "Überträgt die Adresse in die App, Abtippen entfällt." : "Das macht ein Administrator.") : ""}</ol><div class="syp"><div class="syb">${kn}</div></div>`;
  }
  _haVerbKnopf() {
    const G = this._haG(), A = this._wtGa;
    return !G.on ? this._syKnopf("Verbindung einschalten", "waxgan", true) : A && A.url ? `<a class="btn2 pri" data-act="waxgappd" href="hausakte://verbinden?adresse=${encodeURIComponent(A.url)}">App verbinden</a>` : this._syKnopf("Adresse laden", "waxgaddr", true);
  }
  /* Blatt im Store, öffnet sich auch über den Hinweis in Modul 15 (deshalb nicht nur für Administratoren) */
  _haBlatt() {
    this._wtLoad(); const x = this._haStore(), max = this._lgMax(), punkt = (g, c, t, u) => `<div class="sxrow stinfo st3r">${this._dsRing(g, c)}<span class="sxt"><b>${t}</b><small>${u}</small></span></div>`;
    return `<div class="ov" data-act="close"></div><div class="sheet wide dsp" role="dialog" aria-modal="true" aria-label="Haus-Akte">
      <div class="sh hakopf"><div class="hak">${HA_SYMBOL}<span><b>Haus-Akte</b><span>${x.zust}</span></span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      ${this._dsKarte(this._haSchritte())}
      ${this._dsKarte(`<p class="hatxt">Die Haus-Akte ist der digitale Ordner für dein Haus. Zu jedem Gerät liegen Rechnung, Garantie, Fotos und Wartungen an einem Ort. Sie ist kostenlos und braucht kein Konto. Belege und Fotos bleiben auf deinem Gerät.</p>`
        + punkt("tablet", "#60a5fa", "Belege scannen und ablegen", "Rechnung fotografieren, die App erkennt das Blatt und zieht es gerade. PDFs gehen auch")
        + punkt("washer", "#2dd4bf", "Steckbrief für jedes Ding", "Marke, Modell, Seriennummer, Kaufdatum, Preis, Raum und Foto")
        + punkt("shield", "#34d399", "Garantien im Blick", "Das Ende rechnet sich aus dem Kaufdatum, mit Erinnerung vorher")
        + punkt("wrench", "#94a3b8", "Wartungen", "Wiederkehrende Aufgaben mit Termin und Verlauf")
        + punkt("weather", "#fb923c", "Schäden festhalten", "Fotos und Angaben als PDF-Bericht für die Versicherung")
        + punkt("euro", "#fbbf24", "Inventarliste", "Alle Dinge mit Kaufpreis als PDF, sortiert nach Räumen")
        + punkt("backup", "#818cf8", "Sperre und Sicherung", "Öffnen mit Fingerabdruck oder PIN, Sicherung als Datei"))}
      <div class="hamax">${this._dsKarte(this._dsKopf("star", "#fbbf24", "Extra mit Sponsor Max", "", "Haus-Akte und Strom & Wärme arbeiten zusammen", max ? `<em class="sxc ok">Aktiv</em>` : "")
        + `<ul>${["Garantien mit Ampel in der Wartung (Modul 15)", "Meldung aufs Handy 7 bis 90 Tage vor dem Ablauf, auch im Morgen-Briefing", "Alter deiner Rauchmelder in Modul 11, mit Hinweis zum Austausch", "Marke, Alter und Garantie an den Kacheln im Hausfluss (Modul 19)", "Nach Sturm oder Hagel fragt Modul 9, ob du Schäden festhalten willst"].map((t) => `<li>${ic("check", 15)}<span>${t}</span></li>`).join("")}</ul>`
        + this._dsZeile("Das wird übertragen", "Name, Raum und Garantieende, bei zugeordneten Geräten auch Marke, Modell, Seriennummer und Kaufdatum. Belege, Fotos, Preise und Notizen nie.")
        + (this._admin() ? `<div class="syp"><div class="syb">${max ? this._syKnopf(this._haMeldet() ? "Verbindung ansehen" : "Verbindung einrichten", "waxgset", false) : this._syKnopf("Sponsor Max ansehen", "spnopen", false)}</div></div>` : ""))}</div>
      ${this._dsKarte(this._dsZeile("Android", "Ab Android 7, auch Fire-Tablets. Installieren ohne Play Store, Updates über GitHub") + this._dsZeile("iPhone und iPad", "iOS-App im Test. Vorhandene Installationen verbinden sich wie bisher"))}</div>`;
  }
  /* Einstellungen › Verbinden › Haus-Akte */
  _haStatus() { return this._haMeldet() ? `<em class="sxc ok">Verbunden</em>` : this._haG().on ? `<em class="sxc wa">Wartet</em>` : `<em class="sxc off">Aus</em>`; }
  _haSeite() {
    this._wtLoad(); const G = this._haG(), S = G.sum || {}, A = this._wtGa, max = this._lgMax(), g = this._haGeraet(), and = g === "android" || g === "fire", x = this._haStore();
    const app = this._dsKarte(`<button class="sxrow st3r" data-act="waxgstore">${HA_SYMBOL}<span class="sxt"><b>Haus-Akte für Android</b><small>${and ? (this._haDa() ? "Auf diesem Gerät installiert" : "Auf diesem Gerät noch nicht installiert") : g === "ios" ? "Für Android-Tablets und -Smartphones" : "Installieren geht am Android-Gerät, im Store"}</small></span><span class="sxg">${ic("chev", 16)}</span></button>`);
    if (!this._wtD) return app + this._dsKarte(this._dsZeile("", "Wird geladen …"));
    if (!max) return app + this._dsKarte(this._dsKopf("shield", "#34d399", "Mit Modul 15 verbinden", "", "Extra für Sponsor Max") + this._dsZeile("", "Garantien und Geräte aus der App erscheinen dann in Strom & Wärme, mit Meldung vor dem Ablauf. Ohne Max funktioniert die App ganz normal, nur ohne Verbindung.", this._syKnopf("Mehr zu Max", "spnopen")));
    const an = this._haAn(), sw = `<button class="sw ${an ? "on" : ""}" data-act="${an ? "waxgoff" : "waxgan"}" role="switch" aria-checked="${an}" aria-label="Mit Modul 15 verbinden"></button>`;
    const kopf = this._dsKopf("shield", "#34d399", "Mit Modul 15 verbinden", "", an ? (G.at ? `Zuletzt gemeldet am ${this._wtDay(G.at.slice(0, 10))}` : "Wartet auf die App") : "Garantien und Geräte aus der App anzeigen", sw);
    if (!an) return app + this._dsKarte(kopf);
    const N = Object.keys((this._hass.services || {}).notify || {}).filter((n) => !["send_message", "persistent_notification", "reload"].includes(n)).map((n) => "notify." + n).sort(), cur = G.notify || "", dv = (G.devs || []).length;
    const aus = this._wtGoff ? `<div class="syp"><p>Beim Ausschalten werden die übertragenen Garantien gelöscht.</p><div class="syb">${this._syKnopf("Ausschalten und löschen", "waxgoff", true)}${this._syKnopf("Abbrechen", "waxgnot")}</div></div>` : "";
    const geraet = and ? `<div class="syp"><p>Dieses Gerät</p><div class="syb">${this._haVerbKnopf().replace("waxgappd", "waxgnix")}</div></div>` : "";
    const apps = (G.apps || []).map((x) => this._dsZeile(esc(x.name), `${x.items} ${x.items === 1 ? "Garantie" : "Garantien"}, ${x.devs} ${x.devs === 1 ? "Gerät" : "Geräte"} · ${this._wtDay(x.at.slice(0, 10))}`, this._haWeg === x.id ? this._syKnopf("Wirklich entfernen?", "waxgweg", false).replace('data-act="waxgweg"', `data-act="waxgweg" data-k="${esc(x.id)}"`) : this._syKnopf("Entfernen", "waxgweg").replace('data-act="waxgweg"', `data-act="waxgweg" data-k="${esc(x.id)}"`))).join("");
    return app + this._dsKarte(kopf + aus + geraet + (A ? `<div class="tmbl"><code>${esc(A.url || A.path)}</code>${this._syKnopf("Kopieren", "waxgcopy")}</div>${this._dsZeile("iPhone und iPad", "In der App unter Einstellungen › Strom & Wärme einfügen, dann „Jetzt senden und testen“. Behandle die Adresse wie ein Passwort.", this._syKnopf("Neue Adresse", "waxgrenew"))}` : this._dsZeile("iPhone und iPad", "Schon verbundene Apps laufen weiter. Für eine neue brauchst du die Adresse", this._syKnopf("Anzeigen", "waxgaddr"))))
      + (apps ? this._dsKarte(`<div class="hatit">Verbundene Apps</div>` + apps) : "")
      + this._dsKarte(this._dsZeile("Vorher Bescheid geben", "So lange vor dem Ende einer Garantie", `<div class="seg dsg" role="group" aria-label="Vorher Bescheid geben">${(G.leads || []).map((n) => `<button class="${n === G.lead ? "sel" : ""}" aria-pressed="${n === G.lead}" data-act="waxglead" data-v="${n}">${n} Tage</button>`).join("")}</div>`)
      + this._dsZeile("Handy", "", `<span class="dss"><select data-f="mzxhandy" aria-label="Handy"><option value="">Keine Meldung</option>${[...new Set([...N, ...(cur ? [cur] : [])])].map((n) => `<option value="${esc(n)}" ${n === cur ? "selected" : ""}>${esc(n.replace(/^notify\.(mobile_app_)?/, "").replace(/_/g, " "))}</option>`).join("")}</select></span>`))
      + this._dsKarte(this._dsNav("wrench", "#94a3b8", `${S.total || 0} ${S.total === 1 ? "Garantie" : "Garantien"} und ${dv} ${dv === 1 ? "Gerät" : "Geräte"}`, "In Modul 15 ansehen", "mdgo", "wa") + (this._mdState().on.wa ? "" : this._dsZeile("", "Modul 15 ist ausgeschaltet. Solange kommen keine Meldungen.")));
  }
  /* kleiner Hinweis in Modul 15: auf Android, solange die App hier fehlt; am Rechner, solange noch nichts verbunden ist */
  _haTipp() {
    const g = this._haGeraet(); let weg = false; try { weg = swLS.getItem("fh_ha_tipp") === "0"; } catch (_) { /* privater Modus */ }
    if (weg || g === "ios" || g === "kiosk" || (g === "rechner" ? this._haMeldet() : this._haDa())) return "";
    return `<div class="hatipp">${HA_SYMBOL}<span><b>Haus-Akte</b><small>${g === "rechner" ? "Belege und Garantien als App fürs Android-Gerät" : "Belege und Garantien als App auf diesem Gerät"}</small></span><button class="btn2" data-act="waxgstore">Ansehen</button><button class="ibtn" data-act="waxgtipx" aria-label="Hinweis ausblenden">${ic("close", 18)}</button></div>`;
  }
  _haAct(a, b) {   /* true = erledigt */
    if (a === "waxgappl") this._haStand("auf");
    else if (a === "waxgappn") this._haR = null;
    else if (a === "waxgappd") this._haStand("da");
    else if (a === "waxgapp0") this._haStand("");
    else if (a === "waxgnix") return true;
    else if (a === "waxgweg") { const k = b.dataset.k; if (this._haWeg !== k) this._haWeg = k; else { this._haWeg = ""; this._wtCall({ type: "fenster_heizung/wt_gar", forget: k }, () => this._toast("Entfernt. Meldet sich die App wieder, erscheint sie erneut.")); } }
    else if (a === "waxgtipx") { try { swLS.setItem("fh_ha_tipp", "0"); } catch (_) { /* privater Modus */ } }
    else if (a === "waxgstore") { this._modal = { type: "stodet", id: "hausakte" }; this._renderModal(); return true; }
    else if (a === "waxgset") { this._modal = null; this._renderModal(); this._igOpen = false; this._stOpen = true; this._stA = "ak"; this._stS = ""; this._render(); return true; }
    else if (a === "waxgan") {   
      if (!this._lgMax()) return true;
      this._wtCall({ type: "fenster_heizung/wt_gar", on: true }, (r) => { this._wtGa = { url: r.url, path: r.path }; this._toast("Verbindung eingeschaltet"); }); return true;
    } else return false;
    this._haMal(); return true;
  }
