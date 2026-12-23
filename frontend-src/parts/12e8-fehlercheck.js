  /* ================= next2 N17: Fehler-Check =================
     Der Nutzer klickt sein Problem an, das Backend prüft (fehlercheck.py) und schreibt den Bericht. Katalog und Prüfungen stehen dort,
     hier sind nur die Schritte, die Messung auf der Seite (Neuzeichnen, Platz, Tipps, Antwortzeit) und die Freigabe zum Senden.
     Einstiege: Einstellungen › System, „Stimmt etwas nicht?“ unter jeder Modulseite, Ticket der Art „Fehler“, Suche. */
  _fcWS(act, x = {}) { return this._hass.callWS({ type: "fenster_heizung/fehlercheck", act, ...x }); }
  _fcRow(row) { return row("search", "Fehler-Check", "Etwas funktioniert nicht? Hier prüfen lassen und bei Bedarf melden", "fcxopen"); }
  _fcOpen(modul = "") {
    this._modal = { type: "fcx", s: "lade", w: { modul: "", gruppe: "", kennung: "", ort: "", wann: "", davor: "", erwartet: "" }, q: "" };
    this._renderModal();
    const t0 = performance.now();
    this._fcWS("katalog").then((r) => {
      this._fcK = r; this._fcMs = performance.now() - t0;
      const m = this._modal; if (!m || m.type !== "fcx") return;
      if (modul && r.module.some((x) => x.id === modul)) { m.w.modul = modul; m.fest = true; m.s = "gruppe"; } else m.s = "modul";
      this._renderModal();
    }).catch(() => { if (this._modal && this._modal.type === "fcx") { this._modal.s = "weg"; this._renderModal(); } });
  }
  _fcMod(id) { return ((this._fcK || {}).module || []).find((x) => x.id === id); }
  _fcGruppen(id) { const K = this._fcK, M = this._fcMod(id); return [...(M ? M.g : K.ohne), ...K.alle]; }
  _fcPunkt() { const w = this._modal.w; if (w.kennung === "unklar") return this._fcK.unklar; const g = this._fcGruppen(w.modul).find((x) => x.id === w.gruppe); return g && g.o.find((x) => x.id === w.kennung); }
  _fcId() { const w = this._modal.w, m = w.modul || "alle"; return w.kennung === "unklar" ? `${m}.unklar` : w.gruppe === "mod" ? `${m}.${w.kennung}` : `${m}.${w.gruppe}.${w.kennung}`; }
  _fcNach(s) {   /* nächster Schritt; was sich von selbst beantwortet, entfällt */
    const m = this._modal, M = this._fcMod(m.w.modul), F = ["modul", "gruppe", "punkt", "ort", "wann", "davor", "messen"];
    let i = F.indexOf(s) + 1;
    if (F[i] === "ort" && !(m.w.gruppe === "mod" && M && M.orte && M.orte.length > 1)) i++;
    if (F[i] === "messen" && !/[AT]/.test((this._fcPunkt() || {}).b || "")) return this._fcLauf();
    (m.weg = m.weg || []).push(s); m.s = F[i]; m.q = ""; this._renderModal();
  }
  _fcTreffer(q) {
    const W = q.toLowerCase().split(/\s+/).filter((x) => x.length > 1), K = this._fcK, out = [];
    if (!W.length) return out;
    const rein = (M, G) => G.forEach((g) => g.o.forEach((o) => {
      const t = o.t.toLowerCase(), w = o.w.toLowerCase(), n = (M ? M.n : "").toLowerCase();
      let p = 0; for (const x of W) { const y = t.includes(x) ? 3 : w.includes(x) ? 2 : n.includes(x) ? 1 : 0; if (!y) return; p += y; }
      out.push({ p, M, g, o });
    }));
    K.module.forEach((M) => rein(M, M.g)); rein(null, [...K.alle, ...K.ohne]);
    return out.sort((a, b) => b.p - a.p).slice(0, 12);
  }
  _fcModal() {
    const m = this._modal, K = this._fcK, w = m.w || {}, X = `<button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button>`;
    const M = K ? this._fcMod(w.modul) : null, P = K && w.kennung ? this._fcPunkt() : null;
    const F = ["modul", "gruppe", "punkt", "ort", "wann", "davor", "messen"], nr = F.indexOf(m.s);
    const wo = [w.modul ? (M ? M.n : "") : m.s === "modul" || m.s === "lade" ? "" : "Kein bestimmtes Modul", P && nr > 2 ? P.t : ""].filter(Boolean).join(" · ");
    const zur = (m.weg || []).length && nr >= 0 ? `<button class="ibtn" data-act="fcxzur" aria-label="Zurück"><span aria-hidden="true" style="font-size:1.5rem;line-height:1">‹</span></button>` : "";
    const wrap = (t, sub, b) => `<div class="ov" data-act="close"></div><div class="sheet wide fcsh" role="dialog" aria-modal="true" aria-label="Fehler-Check"><div class="sh">${zur}<div style="flex:1;min-width:0"><b>${t}</b><span>${esc(sub)}</span></div>${X}</div>
      ${nr >= 0 ? `<div class="fcbal" aria-hidden="true">${F.slice(0, 6).map((_, i) => `<i class="${i <= Math.min(nr, 5) ? "on" : ""}"></i>`).join("")}</div>` : ""}${b}</div>`;
    const op = (act, k, t, p, x = "", cls = "") => `<button class="fco ${cls}" data-act="${act}" data-k="${esc(k)}">${x}<span><b>${esc(t)}</b>${p ? `<small>${esc(p)}</small>` : ""}</span><span class="fcch" style="flex:none">${ic("chev", 16)}</span></button>`;
    const gx = (id) => { const M = MODS.find((x) => x.id === id), k = id === "st" ? "house" : (this.constructor.MR_GX || {})[id] || (M && this._gxAlt && this._gxAlt(M.icon)) || ""; return `<span class="fcgx" aria-hidden="true">${(k && this._gx(k, 32)) || ic(M ? M.icon : "grid", 24)}</span>`; };
    if (m.s === "lade") return wrap("Fehler-Check", "", `<div class="fclauf"><i></i><span>Einen Moment …</span></div>`);
    if (m.s === "weg") return wrap("Fehler-Check", "", `<div class="fcwarn">${ic("alert", 20)}<span>Der Fehler-Check antwortet nicht. Starte Home Assistant neu. Klappt es dann nicht, findest du denselben Bericht unter Einstellungen › Geräte &amp; Dienste › Strom &amp; Wärme › Diagnose herunterladen.</span></div><div class="gbtns"><button class="btn2 pri" data-act="supopen">Ticket schreiben</button></div>`);
    if (m.s === "modul") {
      const T = m.q ? this._fcTreffer(m.q) : null;
      const such = `<label class="fcs">${ic("search", 18)}<input type="search" id="fcq" value="${esc(m.q)}" placeholder="Zum Beispiel: kalt, flackert, lädt nicht" aria-label="Problem suchen" autocomplete="off"></label>`;
      const L = T ? (T.length ? T.map((x) => `<button class="fco" data-act="fcxtr" data-k="${esc(x.M ? x.M.id : "")}" data-g="${x.g.id}" data-o="${x.o.id}">${x.M ? gx(x.M.id) : `<span class="fcgx">${ic(x.g.i, 24)}</span>`}<span><b>${esc(x.o.t)}</b><small>${esc(x.M ? x.M.n : x.g.t + ", in jedem Modul")}</small></span></button>`).join("") : `<div class="fcneb">Dazu habe ich nichts gefunden. Wähle unten ein Modul oder „Kein bestimmtes Modul“.</div>` + op("fcxmod", "", "Kein bestimmtes Modul", "", "", "aus"))
        : K.module.map((x) => op("fcxmod", x.id, x.n, "", gx(x.id))).join("") + op("fcxmod", "", "Kein bestimmtes Modul", "Start, Update, Tempo, Tablet, Personen, Sponsor", `<span class="fcgx">${ic("grid", 26)}</span>`, "aus");
      return wrap("Fehler-Check", "Ich prüfe nur und ändere nichts", `<h3 class="fcq">Wo stimmt etwas nicht?</h3>${such}<div class="fcl ${T ? "" : "zw"}" id="fcliste">${L}</div>`);
    }
    if (m.s === "gruppe") return wrap("Fehler-Check", wo, `<h3 class="fcq">Worum geht es?</h3><div class="fcl">${this._fcGruppen(w.modul).map((g) => op("fcxgr", g.id, g.t, g.o.slice(0, 3).map((o) => o.t).join(", ") + (g.o.length > 3 ? " …" : ""), g.id === "mod" ? gx(w.modul) : `<span class="fcgx">${ic(g.i, 24)}</span>`)).join("")}${op("fcxpk", "unklar", K.unklar.t, K.unklar.p, "", "aus")}</div>`);
    if (m.s === "punkt") { const g = this._fcGruppen(w.modul).find((x) => x.id === w.gruppe); return wrap("Fehler-Check", wo, `<h3 class="fcq">Was genau passiert?</h3><div class="fcl">${g.o.map((o) => op("fcxpk", o.id, o.t, o.p)).join("")}${op("fcxpk", "unklar", K.unklar.t, K.unklar.p, "", "aus")}</div>`); }
    if (m.s === "ort") return wrap("Fehler-Check", wo, `<h3 class="fcq">${w.modul === "fh" ? "In welchem Raum?" : "Welches Gerät?"}</h3><div class="fcl zw">${M.orte.map((o) => op("fcxort", o.id, o.n, "")).join("")}${op("fcxort", "", w.modul === "fh" ? "In allen Räumen" : "Bei allen", "", "", "aus")}</div>`);
    const dr = K && K.dringend[this._fcId()], warn = dr ? `<div class="fcwarn" role="alert">${ic("alert", 20)}<span><b>Zuerst: </b>${esc(dr)}</span></div>` : "";
    if (m.s === "wann") {
      const d0 = new Date(), T = [...Array(9)].map((_, i) => { const d = new Date(d0); d.setDate(d0.getDate() - i - 1); return d; }), z = m.z = m.z || { t: 1, h: d0.getHours(), m: 0 };
      const sel = (id, L, v, l) => `<select id="${id}" aria-label="${l}">${L.map(([a, t]) => `<option value="${a}"${String(a) === String(v) ? " selected" : ""}>${t}</option>`).join("")}</select>`;
      const zeit = w.wann === "heute" || w.wann === "tag" ? `<div class="fczeit">${w.wann === "tag" ? sel("fcd", T.map((d, i) => [i + 1, d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" })]), z.t, "Tag") : ""}<span>etwa um</span>${sel("fch", [...Array(24)].map((_, i) => [i, String(i).padStart(2, "0")]), z.h, "Stunde")}<span>:</span>${sel("fcm", [0, 15, 30, 45].map((i) => [i, String(i).padStart(2, "0")]), z.m, "Minute")}<span>Uhr</span></div>` : "";
      return wrap("Fehler-Check", wo, `${warn}<h3 class="fcq">Wann passiert es?</h3><div class="fcw" role="radiogroup">${K.wann.map(([k, t]) => `<button class="gsch ${w.wann === k ? "sel" : ""}" role="radio" aria-checked="${w.wann === k}" data-act="fcxwann" data-k="${k}">${esc(t)}</button>`).join("")}</div>${zeit}
        <div class="gbtns"><button class="btn2 pri" data-act="fcxweiter" ${w.wann ? "" : "disabled"}>Weiter</button></div>`);
    }
    if (m.s === "davor") return wrap("Fehler-Check", wo, `<h3 class="fcq">Was war kurz davor?</h3><div class="fcw" role="radiogroup">${K.davor.map(([k, t]) => `<button class="gsch ${w.davor === k ? "sel" : ""}" role="radio" aria-checked="${w.davor === k}" data-act="fcxdav" data-k="${k}">${esc(t)}</button>`).join("")}</div>
        <label class="fclab" for="fcerw">Was hättest du erwartet? <small class="mut">(freiwillig)</small></label><input class="fcin" id="fcerw" maxlength="80" value="${esc(w.erwartet)}" placeholder="Zum Beispiel: Auto lädt">
        <div class="gbtns" style="margin-top:14px"><button class="btn2 pri" data-act="fcxweiter">${/[AT]/.test((P || {}).b || "") ? "Weiter" : "Jetzt prüfen"}</button></div>`);
    if (m.s === "messen") {
      const T = /T/.test(P.b);
      return wrap("Fehler-Check", wo, `<h3 class="fcq">${T ? "Zeig mir den Knopf" : "Zeig mir die Stelle"}</h3><p style="line-height:1.5;margin:0 0 14px">${T ? "Dieses Fenster schließt sich. Geh auf die Seite, tippe unten auf „Start“ und danach einmal auf den Knopf, der nicht reagiert." : "Dieses Fenster schließt sich. Geh auf die Seite, auf der es passiert, und tippe unten auf „Start“. Ich beobachte die Seite 15 Sekunden lang."}</p>
        <div class="gbtns"><button class="btn2 pri" data-act="fcxmess">Zur Seite</button><button class="btn2" data-act="fcxohne">Ohne Messung prüfen</button></div>`);
    }
    if (m.s === "lauf") return wrap("Fehler-Check", wo, `<div class="fclauf" role="status"><i></i><b>Ich prüfe gerade</b><span class="mut">Messwerte, Einstellungen, Entscheidungen, Geräte</span></div>`);
    if (m.s === "erg") return wrap("Ergebnis", wo, this._fcErgebnis(m.r, warn));
    if (m.s === "bericht") return wrap("Das wird gesendet", m.r.id, this._fcBericht(m));
    if (m.s === "fertig") return wrap("Gesendet", m.r.id, `<div class="fcerg" style="--c:#4fd39a"><b>${m.dran ? "Der Bericht hängt an deinem Ticket." : "Dein Ticket ist angelegt."}</b><p>Die Antwort kommt unter Support-Tickets.</p></div><div class="gbtns"><button class="btn2 pri" data-act="fcxtick">Ticket öffnen</button><button class="btn2" data-act="close">Fertig</button></div>`);
    return wrap("Fehler-Check", "", "");
  }
  _fcErgebnis(r, warn) {
    const e = r.ergebnis, C = { einstellung: "#ffc04d", geraet: "#ff9d6b", eingriff: "#b39dff", programm: "#ff7d6b", nichts: "#4fd39a" }[e.art], Z = { ok: ["✓", "in Ordnung"], warn: ["!", "Hinweis"], bad: ["!", "Hier klemmt es"], na: ["–", "nicht geprüft"] };
    const GO = { mdgo: "Zum Modul", mdsta: "Zu den Einstellungen", mdsts: "Zu den Einstellungen", gen: "Sichern & Wiederherstellen", diag: "Diagnose öffnen", spnopen: "Zur Lounge", errxupd: "Zum Update", errxopen: "Fehlerprotokoll", mdstlog: "Änderungsverlauf", ortopen: "Personen & Standort", fcxneu: "Seite neu laden" };
    const go = e.go ? `<button class="btn2 pri" data-act="fcxgo" data-a="${esc(e.go[0])}" data-k="${esc(e.go[1] || "")}">${GO[e.go[0]] || "Dorthin"}</button>` : "";
    const vor = r.vorab.filter((x) => x.art !== "ok"), alt = this._modal.alt;
    return `${warn}<div class="fcerg" style="--c:${C}" role="status"><em>${esc(e.titel)}</em><b>${esc(e.fund || e.text)}</b>${e.hilfe ? `<p>${esc(e.hilfe)}</p>` : e.fund ? `<p>${esc(e.text)}</p>` : `<p>Bleibt das Problem, sende den Bericht als Ticket.</p>`}${go}</div>
      ${alt && alt !== e.titel ? `<div class="fcneb">Vorher: ${esc(alt)}</div>` : alt ? `<div class="fcneb">Noch einmal geprüft: Das Ergebnis ist dasselbe.</div>` : ""}
      ${vor.length ? `<div class="fcwarn">${ic("info", 20)}<span>${vor.map((x) => esc(x.text)).join("<br>")}</span></div>` : ""}
      <div class="fck">${r.glieder.map((g) => { const f = g.funde.filter((x) => x.art !== "na"), a = g.art; return `<details${a === "bad" && e.glied === g.k ? " open" : ""}><summary><i class="fcp ${a}" aria-hidden="true">${Z[a][0]}</i><b>${esc(g.n)}</b><span>${a === "ok" && f.length === 1 ? esc(f[0].text) : Z[a][1]}</span></summary>${f.length ? `<ul>${f.map((x) => `<li class="${x.art}">${esc(x.text)}${x.hilfe && x.text !== e.fund ? `<small>${esc(x.hilfe)}</small>` : ""}</li>`).join("")}${g.mehr ? `<li class="mut">und ${g.mehr} weitere</li>` : ""}</ul>` : `<ul><li class="mut">Für diese Auswahl gibt es hier nichts zu prüfen.</li></ul>`}</details>`; }).join("")}</div>
      ${r.offen.length ? `<div class="fcneb"><b>Nicht prüfbar</b><ul>${r.offen.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      ${r.hinweise.length ? `<div class="fcneb"><b>Außerdem aufgefallen</b><ul>${r.hinweise.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      <div class="gbtns"><button class="btn2 ${e.art === "programm" || e.art === "nichts" || !e.go ? "pri" : ""}" data-act="fcxber">${ic("send", 16)} Als Ticket melden</button><button class="btn2" data-act="fcxnoch">Noch einmal prüfen</button></div>`;
  }
  _fcBericht(m) {
    const S = this._supS(), off = (this._fcK.offen || {})[this._fcId()];
    if (!m.b) return `<div class="fclauf"><i></i><span>Bericht wird gebaut …</span></div>`;
    if (!S.privacy) return `<div class="fcwarn">${ic("lock", 20)}<span>Bevor du etwas sendest, lies bitte einmal den Datenschutz-Hinweis zu den Tickets. Danach geht es hier weiter.</span></div><ul style="line-height:1.5;padding-left:20px;margin:0 0 14px">${this._supPrivacyTxt()}</ul><div class="gbtns"><button class="btn2 pri" data-act="fcxpriv">${ic("check", 16)} Verstanden</button></div>`;
    return `<p style="margin:0 0 10px;line-height:1.5">Räume und Geräte heißen im Bericht ${m.echt ? "wie bei dir" : "„Raum A“ oder „Thermostat 1“"}. Zugangsdaten, Adressen, Standort und Kalender sind nie dabei.</p>
      <pre class="fcpre" tabindex="0">${esc(m.roh ? JSON.stringify(m.b, null, 1) : m.txt)}</pre>
      <div class="vrow"><span>Echte Namen mitsenden<small class="mut" style="display:block">Hilft, wenn du im Text einen Raum nennst</small></span><button class="sw ${m.echt ? "on" : ""}" data-act="fcxecht" role="switch" aria-checked="${!!m.echt}" aria-label="Echte Namen mitsenden"><i></i></button></div>
      <div class="stslks" style="margin:2px 0 10px"><button class="lnk" data-act="fcxroh">${m.roh ? "Lesbaren Teil zeigen" : "Alle Daten ansehen"}</button><button class="lnk" data-act="fcxcopy">Kopieren</button><button class="lnk" data-act="fcxdatei">Als Datei speichern</button></div>
      ${m.img ? `<div class="supimgprev"><img src="${m.img}" alt="Ausgewähltes Bild"><span>Bild wird mitgeschickt</span><button class="ibtn" data-act="fcximgx" aria-label="Bild entfernen">${ic("close", 16)}</button></div>` : `<button class="btn2" data-act="fcximg" style="width:100%;margin-bottom:12px">${ic("image", 16)} Bildschirmfoto anhängen</button>`}
      <label class="fclab" for="fczus">Noch etwas dazu? <small class="mut">(freiwillig)</small></label><textarea class="fcin" id="fczus" maxlength="900" placeholder="In deinen Worten">${esc(m.zus || "")}</textarea>
      ${off ? `<div class="fcneb" style="margin-top:12px"><b>Dazu gibt es schon ein offenes Ticket:</b> ${esc(off.n)}</div><div class="gbtns"><button class="btn2 pri" data-act="fcxsend" data-k="${esc(off.id)}" ${m.busy ? "disabled" : ""}>An dieses Ticket hängen</button><button class="btn2" data-act="fcxsend" data-k="" ${m.busy ? "disabled" : ""}>Neues Ticket</button></div>`
        : `<div class="gbtns" style="margin-top:12px"><button class="btn2 pri" data-act="fcxsend" data-k="" ${m.busy ? "disabled" : ""}>${ic("send", 16)} ${m.busy ? "Sendet …" : "Als Ticket senden"}</button></div>`}`;
  }
  _fcBind(box) {
    const m = this._modal, q = box.querySelector("#fcq"), an = (id, fn) => { const e = box.querySelector(id); if (e) { e.addEventListener("input", () => fn(e.value)); e.addEventListener("change", () => fn(e.value)); } };
    if (q) { q.addEventListener("input", () => { m.q = q.value; const p = q.selectionStart; this._renderModal(); const n = this.shadowRoot.querySelector("#fcq"); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (_) { /* egal */ } } }); }
    an("#fcd", (v) => { m.z.t = +v; }); an("#fch", (v) => { m.z.h = +v; }); an("#fcm", (v) => { m.z.m = +v; }); an("#fcerw", (v) => { m.w.erwartet = v; }); an("#fczus", (v) => { m.zus = v; });
  }
  _fcUm() { const m = this._modal, w = m.w; if (w.wann !== "heute" && w.wann !== "tag") return null; const d = new Date(); if (w.wann === "tag") d.setDate(d.getDate() - m.z.t); d.setHours(m.z.h, m.z.m, 0, 0); return Math.min(d.getTime(), Date.now()) / 1000; }
  _fcLauf(mess) {
    const m = this._modal, w = m.w, um = m.um === undefined ? this._fcUm() : m.um; m.um = um; m.s = "lauf"; this._renderModal();
    const t0 = performance.now();
    return this._fcWS("katalog").catch(() => null).then((K) => {
      if (K) this._fcK = K;
      const ua = navigator.userAgent, S = this._n2Seite ? this._n2Seite() : null;
      const panel = { ...(mess || m.mess || {}), antwort: Math.round(performance.now() - t0), fe: String(FE_VER), be: String(this._ver || FE_VER), geraet: this._errDev(), breite: window.innerWidth, hoehe: window.innerHeight, thema: this.hasAttribute("hell") ? "hell" : "dunkel",
        browser: /Home ?Assistant/i.test(ua) ? "Home-Assistant-App" : /Fully/i.test(ua) ? "Fully Kiosk" : /Silk/i.test(ua) ? "Silk" : /Edg/i.test(ua) ? "Edge" : /Firefox/i.test(ua) ? "Firefox" : /Chrome/i.test(ua) ? "Chrome" : /Safari/i.test(ua) ? "Safari" : "anderer", seite: S ? S.art + (S.id ? " " + S.id : "") : "Tablet-Modus" };
      m.mess = mess || m.mess;
      return this._fcWS("pruefen", { modul: w.modul, gruppe: w.gruppe, kennung: w.kennung, ort: w.ort, wann: w.wann || "jetzt", um, erwartet: w.erwartet, davor: w.davor, panel });
    }).then((r) => { m.r = r; m.b = null; m.s = "erg"; if (this._modal === m || !this._modal) { this._modal = m; this._renderModal(); } })
      .catch(() => { m.s = "weg"; if (this._modal === m) this._renderModal(); });
  }
  /* ---- Messung auf der Seite: Leiste unten, der Rest bleibt bedienbar */
  _fcLeiste(t, s, k) {
    let l = this.shadowRoot.querySelector(".fcleiste");
    if (!t) { if (l) l.remove(); return; }
    if (!l) { l = document.createElement("div"); l.className = "fcleiste"; l.setAttribute("role", "status"); this.shadowRoot.appendChild(l); }
    l.innerHTML = `<span><b>${esc(t)}</b><small>${esc(s)}</small></span>${k ? `<button class="pri" data-act="fcxstart">${k}</button>` : ""}<button data-act="fcxabbr">Abbrechen</button>`;
  }
  _fcMessen() {
    const m = this._fcM, T = /T/.test(m.b), main = this.shadowRoot.querySelector("#main"), R = { sek: 0, neu: 0, werte: 0, spruenge: 0 }, t0 = Date.now(); let ende = false;
    let st = this._hass.states, h = main ? main.scrollHeight : 0;
    const mo = new MutationObserver((L) => { if (L.some((x) => x.type === "childList" && [...x.removedNodes].some((n) => n.nodeType === 1) && [...x.addedNodes].some((n) => n.nodeType === 1))) R.neu++; });
    if (main) mo.observe(main, { childList: true, subtree: true });
    const tk = setInterval(() => { if (this._hass.states !== st) { st = this._hass.states; R.werte++; } if (main) { const n = main.scrollHeight; if (Math.abs(n - h) >= 4) { R.spruenge++; h = n; } }
      if (!T) { const s = Math.min(15, Math.round((Date.now() - t0) / 1000)); this._fcLeiste("Ich beobachte die Seite", `Noch ${15 - s} Sekunden, bitte nichts antippen`); if (Date.now() - t0 >= 15000) fertig(); } else if (Date.now() - t0 > 30000) fertig(); }, 200);
    const fehler = []; const onErr = (e) => fehler.push(String((e.error && e.error.message) || (e.reason && e.reason.message) || e.message || "Fehler").slice(0, 160));
    window.addEventListener("error", onErr); window.addEventListener("unhandledrejection", onErr);
    const tipp = (e) => {
      const P = e.composedPath(), kn = P.find((x) => x.nodeType === 1 && (x.tagName === "BUTTON" || x.tagName === "A" || x.tagName === "INPUT" || x.tagName === "SELECT" || (x.getAttribute && (x.getAttribute("data-act") || x.getAttribute("role") === "button"))));
      if (P.some((x) => x.classList && x.classList.contains("fcleiste"))) return;
      window.removeEventListener("click", tipp, true);
      const z = kn || P.find((x) => x.nodeType === 1); let wirkt = false;
      const m2 = new MutationObserver((L) => { if (L.some((x) => !(x.target.closest && x.target.closest(".fcleiste")))) wirkt = true; }); m2.observe(this.shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true });
      const pf = location.href, ws = this._fcRuf || 0, md = this._modal, s0 = this._hass.states;
      this._fcLeiste("Tipp erkannt", "Ich sehe nach, was passiert");
      setTimeout(() => { m2.disconnect(); R.tipp = { was: String((z.getAttribute && z.getAttribute("aria-label")) || z.textContent || z.tagName).replace(/\s+/g, " ").trim().slice(0, 50), wo: this._fcSel(z), knopf: !!kn, wirkung: location.href !== pf || (this._fcRuf || 0) > ws || this._modal !== md || (wirkt && this._hass.states === s0), unklar: wirkt, fehler: fehler[0] || "" }; fertig(); }, 1500);
    };
    if (T) { this._fcLeiste("Tippe jetzt auf den Knopf", "Ich zeichne nur diesen einen Tipp auf"); setTimeout(() => window.addEventListener("click", tipp, true), 60); }
    const fertig = (ab) => {
      if (ende) return; ende = true; clearInterval(tk); mo.disconnect(); window.removeEventListener("click", tipp, true); window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onErr); this._fcStopp = null; this._fcLeiste("");
      if (ab) { this._modal = m.modal; this._modal.s = "messen"; this._renderModal(); return; }
      R.sek = T ? 0 : Math.round((Date.now() - t0) / 1000); if (!T) Object.assign(R, this._fcPlatz(main));
      this._modal = m.modal; this._fcLauf(R);
    };
    this._fcStopp = fertig;
  }
  _fcSel(e) { return `${e.tagName.toLowerCase()}${typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`.slice(0, 60); }
  /* Texte, die breiter sind als ihr Platz, Bilder ohne Inhalt, seitlicher Überlauf */
  _fcPlatz(wurzel) {
    const eng = []; let bilder = 0;
    const geh = (r) => { for (const e of r.querySelectorAll("*")) {
      if (e.shadowRoot) geh(e.shadowRoot);
      if (e.tagName === "IMG" && e.complete && !e.naturalWidth && e.getAttribute("src")) bilder++;
      if (eng.length >= 6 || e.children.length > 2 || e.scrollWidth <= e.clientWidth + 2 || !e.clientWidth) continue;
      const t = (e.textContent || "").replace(/\s+/g, " ").trim(); if (!t || t.length > 80) continue;
      const s = getComputedStyle(e); if (s.overflowX === "visible" || s.overflowX === "auto" || s.overflowX === "scroll" || s.visibility === "hidden" || +s.opacity === 0) continue;
      eng.push({ t: t.slice(0, 50), wo: this._fcSel(e) });
    } };
    if (wurzel) geh(wurzel);
    return { eng, bilder, ueber: wurzel ? Math.max(0, wurzel.scrollWidth - wurzel.clientWidth) : 0 };
  }
  _fcBerLaden() { const m = this._modal; m.s = "bericht"; m.b = null; this._renderModal(); return Promise.all([this._fcWS("bericht", { nr: m.r.id, echt: !!m.echt }), this._supLoad()]).then(([r]) => { m.b = r.bericht; m.txt = r.text; if (this._modal === m) this._renderModal(); }).catch(() => { this._toast("Dieser Bericht ist nicht mehr da. Bitte noch einmal prüfen."); m.s = "erg"; this._renderModal(); }); }
  _fcAct(a, b) {
    const k = (b.dataset || {}).k || "", m = this._modal;
    if (a === "fcxopen") return this._fcOpen(k);
    if (a === "fcxmodul") return this._fcOpen(this._mdActive());
    if (a === "fcxstart") return this._fcMessen();
    if (a === "fcxabbr") { if (this._fcStopp) this._fcStopp(true); else { this._fcLeiste(""); this._modal = this._fcM.modal; this._renderModal(); } return; }
    if (!m || m.type !== "fcx") return;
    const w = m.w;
    if (a === "fcxmod") { w.modul = k; this._fcNach("modul"); }
    else if (a === "fcxtr") { Object.assign(w, { modul: k, gruppe: b.dataset.g, kennung: b.dataset.o }); this._fcNach("punkt"); m.weg = ["modul"]; }
    else if (a === "fcxgr") { w.gruppe = k; this._fcNach("gruppe"); }
    else if (a === "fcxpk") { w.kennung = k; if (k === "unklar") w.gruppe = m.s === "gruppe" ? "mod" : w.gruppe; const s = m.s; this._fcNach("punkt"); m.weg[m.weg.length - 1] = s; }
    else if (a === "fcxort") { w.ort = k; this._fcNach("ort"); }
    else if (a === "fcxwann") { w.wann = k; this._renderModal(); }
    else if (a === "fcxdav") { w.davor = k; this._renderModal(); }
    else if (a === "fcxweiter") { if (m.s === "wann") m.um = this._fcUm(); this._fcNach(m.s); }
    else if (a === "fcxzur") { m.s = m.weg.pop(); m.q = ""; this._renderModal(); }
    else if (a === "fcxmess") { this._fcM = { modal: m, b: this._fcPunkt().b }; this._modal = null; this._renderModal(); this._fcLeiste(/T/.test(this._fcM.b) ? "Bereit für deinen Tipp" : "Bereit zum Beobachten", "Öffne die Seite mit dem Problem", "Start"); }
    else if (a === "fcxohne") this._fcLauf();
    else if (a === "fcxnoch") { m.alt = m.r.ergebnis.titel; this._fcLauf(); }
    else if (a === "fcxber") this._fcBerLaden();
    else if (a === "fcxecht") { m.echt = !m.echt; this._fcBerLaden(); }
    else if (a === "fcxroh") { m.roh = !m.roh; this._renderModal(); }
    else if (a === "fcxcopy") this._clip(m.roh ? JSON.stringify(m.b, null, 1) : m.txt, "Kopiert");
    else if (a === "fcxdatei") { const u = URL.createObjectURL(new Blob([JSON.stringify(m.b, null, 1)], { type: "application/json" })), l = document.createElement("a"); l.href = u; l.download = `fehler-check-${m.r.id}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    else if (a === "fcxpriv") this._supWS("privacy").then(() => this._renderModal());
    else if (a === "fcximg") this._supPick();
    else if (a === "fcximgx") { m.img = ""; this._renderModal(); }
    else if (a === "fcxsend") {
      if (m.busy) return; m.busy = true; this._renderModal();
      this._fcWS("senden", { nr: m.r.id, echt: !!m.echt, zusatz: m.zus || "", tid: k, ...(m.img ? { image: m.img } : {}) }).then((r) => {
        m.busy = false; if (!r.ok) { this._toast(this._supErr(r.error)); this._renderModal(); return; }
        m.tid = r.id; m.dran = !!k; m.s = "fertig"; this._renderModal(); this._supLoad();
      }).catch(() => { m.busy = false; this._renderModal(); this._toast("Das ging nicht. Du kannst den Bericht als Datei speichern."); });
    }
    else if (a === "fcxtick") this._supOpen(m.tid);
    else if (a === "fcxgo") {
      const z = b.dataset.a;
      if (z === "fcxneu") { location.reload(); return; }
      this._modal = null; this._renderModal();
      const kn = document.createElement("button"); kn.dataset.act = z; if (k) kn.dataset.k = k; kn.hidden = true;
      this.shadowRoot.appendChild(kn); kn.click(); kn.remove();
    }
  }
