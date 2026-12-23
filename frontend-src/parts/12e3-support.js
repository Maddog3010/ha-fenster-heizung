  /* ================= Support als Ticket-System (ersetzt den Chat) =================
     Ein Ticket hat Betreff, Art (Frage, Fehler, Wunsch), Verlauf und Status. Es liegt beim Statistik-Worker (support.py);
     Antworten schreibt der Entwickler im Worker-Dashboard, Telegram gibt dort nur einen Hinweis. Vor dem ersten Ticket: Datenschutz-Hinweis. */
  _supS() { return this._supD || { ready: false, tickets: [], msgs: [], privacy: false, unread: 0, solved: 0, access: { active: false, tier: "" }, notify: true }; }
  _supWS(act, extra = {}) {
    return this._hass.callWS({ type: "fenster_heizung/support", act, ...extra }).then((r) => { this._supD = r; return r; });
  }
  _supLoad() { return this._supWS("get").catch(() => null); }
  /* ungelesene Antworten für Kopf und Lounge: beim Start und alle 5 Minuten (lokal, der Abruf beim Worker läuft im Hintergrund der Integration) */
  _supWatch() {
    const chk = () => { const u = this._supS().unread; this._supLoad().then((r) => { if (r && r.unread !== u && !(this._modal && this._modal.type === "sup")) this._render(); }); };
    chk(); clearInterval(this._supW); this._supW = setInterval(() => { if (document.visibilityState === "visible") chk(); }, 300000);
  }
  _supOpen(tid = "") {
    this._modal = { type: "sup", view: "list", tid: "", cat: "frage", diag: false, showDiag: false, confirm: false };
    if (tid) { this._modal.view = "ticket"; this._modal.tid = tid; }
    this._renderModal();
    this._supWS("poll").then(() => this._supRefresh()).catch(() => this._supRefresh());
    clearInterval(this._supTimer);
    this._supTimer = setInterval(() => {
      if (!this._modal || this._modal.type !== "sup") { clearInterval(this._supTimer); this._supTimer = null; this._render(); return; }
      if (document.visibilityState === "visible") this._supWS("poll").then(() => this._supRefresh()).catch(() => { /* nächster Versuch */ });
    }, 20000);
  }
  _supTk(id) { return (this._supS().tickets || []).find((t) => t.id === id); }
  /* Verlauf bzw. Liste neu zeichnen – Eingabefelder behalten Text und Fokus */
  _supRefresh() {
    const m = this._modal;
    if (!m || m.type !== "sup") return;
    const box = this.shadowRoot.querySelector(".supmsgs");
    if (!box || m.set || m.confirm || !this._supS().privacy || m.view === "new") { if (m.view !== "new") this._renderModal(); return; }
    const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.innerHTML = m.view === "ticket" ? this._supThread() : this._supTickets();
    if (m.view === "ticket" && atEnd) box.scrollTop = box.scrollHeight;
    const t = m.view === "ticket" ? this._supTk(m.tid) : null;
    if (t && t.unread) this._supWS0("read", { tid: t.id });
  }
  _supDay(ts) {
    const d = new Date(ts * 1000), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
    const same = (a, b) => a.toDateString() === b.toDateString();
    return same(d, t) ? "Heute" : same(d, y) ? "Gestern" : d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" });
  }
  _supWhen(ts) {
    const d = new Date(ts * 1000), t = new Date();
    return d.toDateString() === t.toDateString() ? d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  }
  _supCat(c) { return { frage: ["Frage", "chat"], fehler: ["Fehler", "alert"], wunsch: ["Wunsch", "heart"] }[c] || ["Frage", "chat"]; }
  _supStat(s) { return { offen: ["Offen", "#38bdf8"], arbeit: ["In Arbeit", "#a78bfa"], wartet: ["Wartet auf dich", "#fbbf24"], geloest: ["Gelöst", "#34d399"] }[s] || ["Offen", "#38bdf8"]; }
  _supTickets() {
    const S = this._supS(), mx = S.access.tier === "max", L = [...(S.tickets || [])].sort((a, b) => (b.updated || 0) - (a.updated || 0));
    if (!L.length) {
      return `<div class="supempty"><span class="supwave">🎫</span><b>Noch kein Ticket</b><span>Stell eine Frage, melde einen Fehler oder schick einen Wunsch. Ich antworte im Ticket${mx ? " – als Sponsor Max kommst du zuerst dran" : ""}.</span>
        <div class="supsugg">${[["frage", "Ich habe eine Frage"], ["fehler", "Ich habe einen Fehler gefunden"], ["wunsch", "Ich habe einen Wunsch"]].map(([k, t]) => `<button class="supchip" data-act="supnew" data-k="${k}">${esc(t)}</button>`).join("")}</div></div>`;
    }
    return `<div class="suptl">${L.map((t) => {
      const [cn, ci] = this._supCat(t.cat), [sn, sc] = this._supStat(t.status), last = (t.msgs || [])[(t.msgs || []).length - 1];
      const pre = last ? (last.text || "Bild").replace(/\s+/g, " ").slice(0, 70) : "";
      return `<button class="suprow ${t.unread ? "unr" : ""}" data-act="supticket" data-k="${esc(t.id)}"><span class="suprc">${ic(ci, 18)}</span>
        <span class="suprb"><b>${esc(t.subject)}</b><small>${last && last.from === "dev" ? "Antwort: " : ""}${esc(pre)}</small></span>
        <span class="suprm"><em style="--s:${sc}">${esc(sn)}</em><small>${this._supWhen(t.updated || t.created || 0)}</small>${t.unread ? `<i class="supdot">1</i>` : ""}</span><span class="sr" hidden>${esc(cn)}</span></button>`;
    }).join("")}</div>`;
  }
  _supThread() {
    const t = this._supTk(this._modal.tid);
    if (!t) return `<div class="supempty"><span>Dieses Ticket gibt es nicht mehr.</span></div>`;
    let last = "", out = "";
    for (const m of t.msgs || []) {
      const day = this._supDay(m.ts);
      if (day !== last) { out += `<div class="supday"><span>${esc(day)}</span></div>`; last = day; }
      const me = m.from === "me", time = new Date(m.ts * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      const txt = esc(m.text || "").replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, "<br>");
      const im = m.img ? this._supImgTag(t.id, m.n) : "";
      out += `<div class="supb ${me ? "me" : "dev"}${m.img && !m.text ? " onlyimg" : ""}"><div class="supbt">${im}${txt}${m.fc ? `<span class="supatt">${ic("clip", 12)} Bericht ${esc(m.fc)} angehängt</span>` : m.diag ? `<span class="supatt">${ic("clip", 12)} Diagnose angehängt</span>` : ""}<span class="supmeta">${time}</span></div></div>`;
    }
    return out;
  }
  /* Bilder werden einzeln nachgeladen und im Speicher gehalten */
  _supImgTag(tid, n) {
    const id = tid + "_" + n, c = (this._supImgs = this._supImgs || {});
    if (c[id]) return `<img class="supimg" src="data:image/jpeg;base64,${c[id]}" alt="Bild" data-act="supimgbig" data-k="${esc(id)}">`;
    if (!c["_req" + id]) { c["_req" + id] = 1; this._supWS0("img", { tid, n }).then((r) => { if (r && r.img) { c[id] = r.img; this._supRefresh(); } }); }
    return `<span class="supimg ph">${ic("image", 22)}</span>`;
  }
  _supWS0(act, extra = {}) { return this._hass.callWS({ type: "fenster_heizung/support", act, ...extra }).catch(() => null); }
  /* Foto wählen → im Browser auf max. 1280 px verkleinern → JPEG */
  /* Dateiauswahl: Safari (iPhone, iPad, Mac) löst „change“ nur zuverlässig aus, wenn das Feld im Dokument hängt.
     Ein nur im Speicher erzeugtes Feld öffnete zwar die Auswahl, das gewählte Bild kam aber nie an (2026.12.2n54). */
  _fileInp(accept) {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = accept;
    inp.setAttribute("aria-hidden", "true"); inp.tabIndex = -1;
    inp.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
    (document.body || document.documentElement).appendChild(inp);
    const gone = () => setTimeout(() => { try { inp.remove(); } catch (_) { /* egal */ } }, 0);
    inp.addEventListener("change", gone); inp.addEventListener("cancel", gone);
    setTimeout(() => { if (inp.isConnected && !(inp.files && inp.files.length)) inp.remove(); }, 600000);
    return inp;
  }
  _supPick() {
    const inp = this._fileInp("image/*");
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const url = URL.createObjectURL(f), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1280 / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        let q = 0.82, d = cv.toDataURL("image/jpeg", q); while (d.length > 1400000 && q > 0.4) { q -= 0.12; d = cv.toDataURL("image/jpeg", q); }
        if (this._modal && ["sup", "fcx"].includes(this._modal.type)) { this._modal.img = d; this._renderModal(); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); this._toast("Das Bild ließ sich nicht öffnen"); };
      img.src = url;
    };
    inp.click();
  }
  _supErr(e) {
    return { subject: "Bitte einen Betreff eingeben (mindestens 3 Zeichen).", empty: "Bitte etwas schreiben.", too_big: "Das Bild ist zu groß.", bad_image: "Das Bild ließ sich nicht lesen.", no_sponsor: "Kein aktives Sponsoring gefunden.", offline: "Keine Verbindung.", too_many: "Zu viele Tickets oder Nachrichten in kurzer Zeit.", too_many_open: "Du hast schon viele offene Tickets – bitte erst welche schließen.", not_ready: "Support ist noch nicht eingerichtet.", privacy: "Bitte erst den Hinweis bestätigen.", unbekannt: "Der Support-Dienst ist noch nicht auf dem neuen Stand (Tickets fehlen). Bitte später noch einmal versuchen.", forbidden: "Der Support-Dienst lehnt diese Installation ab.", format: "Die Anfrage war ungültig.", zu_viele_offen: "Du hast schon viele offene Tickets – bitte erst welche schließen.", voll: "Dieses Ticket ist voll – bitte ein neues anlegen.", bad_reply: "Der Support-Dienst antwortet nicht richtig.", http_404: "Der Support-Dienst kennt keine Tickets. Ist unter Entwickler eine alte Test-Adresse eingetragen?", http_403: "Der Support-Dienst hat die Anfrage abgelehnt (403).", http_500: "Im Support-Dienst ist ein Fehler aufgetreten (500)." }[e] || `Das ging nicht${e ? " (" + e + ")" : ""}.`;
  }
  _supPrivacyTxt() {
    return `<li>Dein Ticket geht an einen kleinen Dienst (Cloudflare, EU/USA) und liegt dort, bis es gelöscht wird (spätestens nach 180 Tagen). Der Entwickler liest und beantwortet es in seinem Dashboard.</li>
        <li>Über <b>Telegram</b> bekommt er nur den Hinweis „Neues Ticket“ bzw. „Antwort“ – nicht den Inhalt.</li>
        <li>Mitgeschickt werden nur: Betreff, Text (und ein Bild, wenn du eins anhängst), eine zufällige Nummer dieser Installation und – falls du Sponsor bist – dein Sponsor-Name und deine Stufe. ${ic("clip", 13)} Diagnosedaten nur, wenn du sie selbst anhängst.</li>
        <li>Der Bericht aus dem <b>Fehler-Check</b> enthält Einstellungen, aktuelle Werte und Entscheidungen des betroffenen Moduls. Räume und Geräte bekommen Kurznamen, außer du gibst die echten frei. Du siehst ihn immer vor dem Senden.</li>
        <li>Mit ${ic("trash", 13)} löschst du alle Tickets jederzeit hier und im Dienst.</li>
        <li>Bitte keine Passwörter, Schlüssel oder Zugangsdaten schreiben.</li>`;
  }
  _supModal() {
    const S = this._supS(), m = this._modal, A = S.access, mx = A.tier === "max", close = `<button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button>`;
    const t = m.view === "ticket" ? this._supTk(m.tid) : null;
    const back = m.view !== "list" ? `<button class="ibtn" data-act="supback" aria-label="Zurück" title="Zurück"><span aria-hidden="true" style="font-size:1.5rem;line-height:1">‹</span></button>` : "";
    const sub = m.view === "new" ? "Neues Ticket" : t ? `${esc(this._supCat(t.cat)[0])} · ${esc(this._supStat(t.status)[0])}` : mx ? `<em class="supmx">★ Bevorzugt</em> Max-Tickets kommen zuerst dran` : A.active ? `<em class="supsp">♥ Sponsor</em> Antwort direkt im Ticket` : "Antwort direkt im Ticket";
    const ttl = t ? esc(t.subject) : "Support · Maddog3010";
    const head = `<div class="suph">${back}${back ? "" : `<img class="supav" src="${LOGO_URL}" alt="">`}<div class="suphn"><b>${ttl}</b><span>${sub}</span></div>${S.privacy && S.ready && m.view === "list" ? `<button class="ibtn" data-act="supset" aria-label="Mitteilungen" title="Mitteilungen">${ic("bell", 18)}</button>` : ""}${S.tickets && S.tickets.length && S.privacy && m.view === "list" ? `<button class="ibtn" data-act="supclear" aria-label="Alle Tickets löschen" title="Alle Tickets löschen">${ic("trash", 18)}</button>` : ""}${close}</div>`;
    const wrap = (b) => `<div class="ov" data-act="close"></div><div class="sheet wide supsh" role="dialog" aria-modal="true" aria-label="Support-Tickets">${head}${b}</div>`;
    if (!S.ready) return wrap(`<div class="supgate"><span class="supgi">${ic("tools", 34)}</span><b>Der Support wird gerade eingerichtet</b><span>Er ist mit einem der nächsten Updates da. Bis dahin erreichst du mich per E-Mail an ${esc(SPN_MAIL)}.</span></div>`);
    if (!S.privacy) {
      return wrap(`<div class="supprv"><b>${ic("lock", 16)} Bevor du ein Ticket schreibst</b>
        <ul>${this._supPrivacyTxt()}</ul>
        <div class="gbtns" style="margin-top:12px"><button class="btn2 pri" data-act="supok">${ic("check", 16)} Verstanden</button></div></div>`);
    }
    if (m.set) {
      const T = S.push_targets || [], nm = (x) => x.replace(/^mobile_app_/, "").replace(/_/g, " ");
      return wrap(`<div class="supprv"><b>${ic("bell", 16)} Wenn eine Antwort kommt</b>
        <div class="vrow" style="margin-top:12px"><span>Meldung in Home Assistant<small class="mut" style="display:block">Glocke unten links in der Seitenleiste</small></span><button class="sw ${S.notify ? "on" : ""}" data-act="supnotify" aria-pressed="${!!S.notify}" aria-label="Meldung in Home Assistant"><i></i></button></div>
        <div class="vrow"><span>Mitteilung aufs Handy<small class="mut" style="display:block">über die Home-Assistant-App · Antippen öffnet das Ticket-Fenster</small></span></div>
        <div class="gschs" style="flex-wrap:wrap;margin:4px 0 0"><button class="gsch ${S.push ? "" : "sel"}" data-act="suppush" data-k="">Aus</button>${T.map((x) => `<button class="gsch ${S.push === x ? "sel" : ""}" data-act="suppush" data-k="${esc(x)}">${esc(nm(x))}</button>`).join("")}</div>
        ${T.length ? "" : `<div class="mut sm" style="margin-top:6px">Kein Handy gefunden. Installiere die Home-Assistant-App und melde dich dort an – dann erscheint es hier.</div>`}
        ${S.push ? `<div class="gbtns" style="margin-top:10px"><button class="btn2" data-act="suppushtest">${ic("send", 15)} Test-Mitteilung senden</button></div>` : ""}
        <div class="gbtns" style="margin-top:16px"><button class="btn2 pri" data-act="supsetok">${ic("check", 16)} Fertig</button></div></div>`);
    }
    if (m.confirm) {
      return wrap(`<div class="supgate"><span class="supgi">${ic("trash", 30)}</span><b>Alle Tickets löschen?</b><span>Sie werden hier und im Dienst gelöscht. Der Entwickler sieht sie danach nicht mehr.</span>
        <div class="gbtns" style="justify-content:center;margin-top:12px"><button class="btn2" data-act="supnoclear">Abbrechen</button><button class="btn2 pri" data-act="supdoclear">${ic("trash", 16)} Löschen</button></div></div>`);
    }
    const D = m.diagData;
    const diagBox = m.diag ? `<div class="supdiag"><span>${ic("clip", 14)} <b>Diagnose wird angehängt:</b> Version, Home-Assistant-Version, eingeschaltete Module, letzte Fehlermeldungen von Strom &amp; Wärme. <button class="lnk" data-act="supdiagshow">${m.showDiag ? "Verbergen" : "Ansehen"}</button></span>
      ${m.showDiag ? `<pre class="supjson">${D ? esc(JSON.stringify(D, null, 2)) : "Lädt …"}</pre>` : ""}</div>` : "";
    const away = S.away ? `<div class="supaway">🌙 <span><b>Gerade abwesend: ${esc(S.away)}</b> Dein Ticket kommt trotzdem an – die Antwort kann etwas dauern.</span></div>` : "";
    const imgPrev = m.img ? `<div class="supimgprev"><img src="${m.img}" alt="Ausgewähltes Bild"><span>Bild wird mitgeschickt</span><button class="ibtn" data-act="supimgx" aria-label="Bild entfernen">${ic("close", 16)}</button></div>` : "";
    const tools = `<button class="supic ${m.diag ? "on" : ""}" data-act="supdiag" aria-pressed="${!!m.diag}" aria-label="Diagnose anhängen" title="Diagnose anhängen">${ic("clip", 20)}</button><button class="supic ${m.img ? "on" : ""}" data-act="supimg" aria-label="Bild anhängen" title="Bild anhängen">${ic("image", 20)}</button>`;
    const net = S.err === "offline" ? `<div class="supnet">${ic("alert", 14)} Keine Verbindung zum Support – neue Antworten kommen, sobald sie wieder steht.</div>` : "";
    if (m.view === "new") {
      const F = m.f || {}, c = m.cat, st = this._supSteps(), act = m.edit || (st.find((x) => !this._supAns(x)) || {}).k, fin = !act;
      const done = st.filter((x) => this._supAns(x) && x.k !== act).map((x) => `<button class="supdn" data-act="supedit" data-k="${x.k}"><span>${esc(x.q)}</span><b>${esc([].concat(F[x.k]).join(", "))}</b><i aria-hidden="true">✎</i></button>`).join("");
      const cur = st.find((x) => x.k === act);
      const opts = cur ? `<div class="supq"><b>${esc(cur.q)}</b>${cur.multi ? `<small class="mut">Mehrere möglich</small>` : ""}<div class="supopts">${cur.o.map((o) => { const on = [].concat(F[cur.k] || []).includes(o); return `<button class="gsch ${on ? "sel" : ""}" data-act="suppick" data-k="${cur.k}" data-v="${esc(o)}">${esc(o)}</button>`; }).join("")}</div>${cur.multi ? `<div class="gbtns" style="margin-top:8px"><button class="btn2 pri" data-act="supmulti" data-k="${cur.k}" ${[].concat(F[cur.k] || []).length ? "" : "disabled"}>Weiter</button></div>` : ""}</div>` : "";
      const need = this._supNeedText(), extra = fin ? `<label class="supfl"><span>Zusatztext <small class="mut">(${need ? "bitte kurz beschreiben" : "optional"})</small></span><textarea class="supta supf" data-k="extra" rows="4" maxlength="1500" placeholder="${c === "fehler" ? "Noch etwas, das ich wissen sollte? z. B. genaue Fehlermeldung" : c === "wunsch" ? "Beschreibe deinen Wunsch in eigenen Worten" : "Deine Frage in eigenen Worten"}">${esc(F.extra || "")}</textarea></label>` : "";
      return wrap(`${away}<div class="supform"><div class="supcats" role="radiogroup" aria-label="Art">${["frage", "fehler", "wunsch"].map((k) => `<button class="gsch ${c === k ? "sel" : ""}" role="radio" aria-checked="${c === k}" data-act="supcat" data-k="${k}">${ic(this._supCat(k)[1], 15)} ${this._supCat(k)[0]}</button>`).join("")}</div>
        ${c === "fehler" && !F.s1 ? `<div class="fctk"><span><b>Erst prüfen lassen?</b>Der Fehler-Check findet viele Ursachen selbst und füllt das Ticket für dich aus.</span><button class="btn2 pri" data-act="fcxopen">Prüfen</button></div>` : ""}
        ${done ? `<div class="supdns">${done}</div>` : ""}${opts}${extra}
        ${fin ? `<div class="mut sm">Bitte keine Passwörter oder Schlüssel. Mit der Diagnose ${ic("clip", 12)} (unten) kann ich dein System besser nachvollziehen.</div>` : ""}</div>${net}${fin ? diagBox + imgPrev : ""}
        <div class="supin">${fin ? tools : ""}<span style="flex:1"></span>${fin ? `<button class="btn2 pri supgo" data-act="supsend">${ic("send", 16)} Ticket senden</button>` : `<span class="mut sm">Antippen – am Ende kannst du noch etwas dazuschreiben.</span>`}</div>`);
    }
    if (m.view === "ticket") {
      const done = t && t.status === "geloest";
      return wrap(`${away}<div class="supmsgs" aria-live="polite">${this._supThread()}</div>${net}${diagBox}${imgPrev}
        ${done ? `<div class="supin"><span class="mut sm" style="flex:1;padding:0 6px">Dieses Ticket ist gelöst.</span><button class="btn2" data-act="supreopen">Wieder öffnen</button></div>`
          : `<div class="supin">${tools}<textarea class="supta" rows="1" maxlength="2000" placeholder="Antwort schreiben" aria-label="Antwort">${esc(this._supDraft || "")}</textarea><button class="supsend" data-act="supsend" aria-label="Senden">${ic("send", 20)}</button></div>
          <div class="supclose"><button class="lnk" data-act="supclosetk">${ic("check", 13)} Ticket als gelöst schließen</button></div>`}`);
    }
    return wrap(`${away}<div class="supmsgs" aria-live="polite">${this._supTickets()}</div>${net}<div class="supin"><button class="btn2 pri supgo" data-act="supnew" data-k="frage" style="flex:1">${ic("plus", 16)} Neues Ticket</button></div>`);
  }
  /* Schritte des geführten Formulars: Die Fragen hängen von den bisherigen Antworten ab */
  _supSteps() {
    const m = this._modal, c = m.cat, F = m.f || {}, o = (...x) => x;
    const S = [{ k: "modul", q: "Was ist betroffen?", o: ["Allgemein / Panel", ...MODS.map((x) => x.name)] }];
    if (c === "fehler") {
      S.push({ k: "s1", q: "Was passiert?", o: o("Funktion tut nichts", "Falscher Wert angezeigt", "Fehlermeldung", "Panel lädt nicht oder hängt", "Geräte reagieren nicht", "Etwas anderes") });
      if (F.s1 === "Fehlermeldung") S.push({ k: "s1b", q: "Wo erscheint die Meldung?", o: o("Im Panel", "In Home Assistant", "In der App des Geräts") });
      if (F.s1 === "Falscher Wert angezeigt") S.push({ k: "s1b", q: "Was stimmt nicht?", o: o("Der Wert ist falsch", "Die Anzeige bleibt stehen", "Einheit oder Format") });
      if (F.s1 === "Geräte reagieren nicht") S.push({ k: "s1b", q: "Seit wann reagieren sie nicht?", o: o("Nach einem Neustart", "Nach einer Änderung an den Geräten", "Ohne erkennbaren Anlass") });
      S.push({ k: "s2", q: "Seit wann?", o: o("Zum ersten Mal", "Seit dem letzten Update", "Seit einer Änderung bei mir", "Schon länger") });
      S.push({ k: "s3", q: "Wie oft?", o: o("Immer", "Manchmal", "Einmalig") });
      S.push({ k: "s4", q: "Schon versucht:", multi: true, o: o("Home Assistant neu gestartet", "Integration neu geladen", "Einstellungen geprüft", "Noch nichts") });
    } else if (c === "wunsch") {
      S.push({ k: "s1", q: "Was möchtest du?", o: o("Neue Funktion", "Bestehendes verbessern", "Optik oder Bedienung", "Neues Gerät unterstützen", "Etwas anderes") });
      if (F.s1 === "Neues Gerät unterstützen") S.push({ k: "s1b", q: "Welche Art Gerät?", o: o("Heizung oder Wärmepumpe", "Wechselrichter oder Batterie", "Wallbox oder Auto", "Zähler oder Sensor", "Etwas anderes") });
      if (F.s1 === "Optik oder Bedienung") S.push({ k: "s1b", q: "Wo?", o: o("Handy", "Tablet-Modus", "Computer", "Überall") });
      S.push({ k: "s2", q: "Wie wichtig ist es dir?", o: o("Nice-to-have", "Wäre hilfreich", "Brauche ich dringend") });
    } else {
      S.push({ k: "s1", q: "Worum geht es?", o: o("Einrichtung", "Bedienung", "Wie eine Funktion arbeitet", "Kosten und Verbrauch", "Sponsoring und Lounge", "Etwas anderes") });
      if (F.s1 === "Einrichtung") S.push({ k: "s1b", q: "Wo hakt es?", o: o("Geräte auswählen", "Werte stimmen nicht", "Ich weiß nicht, wo ich anfangen soll") });
      S.push({ k: "s2", q: "Schon in der Hilfe gesucht?", o: o("Ja, nichts gefunden", "Noch nicht") });
    }
    return S;
  }
  _supAns(x) { const v = (this._modal.f || {})[x.k]; return x.multi ? !!(this._modal.f || {})[x.k + "_ok"] && (v || []).length > 0 : !!v; }
  _supNeedText() { const F = this._modal.f || {}; return ["s1", "s1b"].some((k) => /^Etwas anderes$/.test(F[k] || "")); }
  _supBind(box) {
    const m = this._modal, list = box.querySelector(".supmsgs");
    if (list && m.view === "ticket") list.scrollTop = list.scrollHeight;
    box.querySelectorAll(".supf").forEach((el) => { const h = () => { (m.f = m.f || {})[el.dataset.k] = el.value; }; el.addEventListener("input", h); el.addEventListener("change", h); });
    const ta = m.view === "new" ? null : box.querySelector(".supta");
    if (!ta) return;
    const fit = () => { if (m.view === "new") return; ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; };
    fit();
    ta.addEventListener("input", () => { if (m.view === "new") m.text = ta.value; else this._supDraft = ta.value; fit(); });
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !this._narrow && m.view === "ticket") { e.preventDefault(); this._supSend(); } });
  }
  _supSend() {
    const m = this._modal, box = this.shadowRoot, img = m.img || "";
    if (this._supBusy) return;
    if (m.view === "new") {
      this._supKeep();
      const F = m.f || {}, st = this._supSteps();
      if (st.some((x) => !this._supAns(x))) { this._toast("Bitte erst die Fragen beantworten"); return; }
      if (this._supNeedText() && !String(F.extra || "").trim()) { this._toast("Bitte kurz beschreiben, worum es geht"); return; }
      const art = this._supCat(m.cat)[0], A = (x) => [].concat(F[x.k]).join(", ");
      m.text = [`Art: ${art}`, `Betrifft: ${F.modul}`, ...st.filter((x) => x.k !== "modul").map((x) => `${x.q} ${A(x)}`)].join("\n") + (String(F.extra || "").trim() ? `\n\nZusatz:\n${String(F.extra).trim()}` : "");
      m.subject = `${art} · ${F.modul === "Allgemein / Panel" ? "Allgemein" : F.modul}: ${F.s1 || ""}${F.s1b ? " – " + F.s1b : ""}`.slice(0, 80);
      this._supBusy = true;
      this._supWS("new", { subject: m.subject, cat: m.cat, text: m.text, diag: !!m.diag, ...(img ? { image: img } : {}) }).then((r) => {
        if (!r.ok) { this._toast(this._supErr(r.error)); return; }
        if (img) (this._supImgs = this._supImgs || {})[r.id + "_1"] = img.split(",")[1];
        Object.assign(m, { view: "ticket", tid: r.id, subject: "", text: "", f: {}, edit: "", img: "", diag: false, showDiag: false }); this._renderModal(); this._toast("Ticket gesendet");
      }).catch(() => this._toast("Das ging nicht")).finally(() => { this._supBusy = false; });
      return;
    }
    const ta = box.querySelector(".supta"), text = String((ta && ta.value) || this._supDraft || "").trim();
    if (!text && !img) return;
    this._supBusy = true;
    this._supWS("reply", { tid: m.tid, text, ...(img ? { image: img } : {}) }).then((r) => {
      if (!r.ok) { this._toast(this._supErr(r.error)); return; }
      if (img) { const t = this._supTk(m.tid), n = t && (t.msgs || []).length; if (n) (this._supImgs = this._supImgs || {})[m.tid + "_" + n] = img.split(",")[1]; }
      this._supDraft = ""; Object.assign(m, { img: "", diag: false, showDiag: false }); this._renderModal();
    }).catch(() => this._toast("Das ging nicht")).finally(() => { this._supBusy = false; });
  }
  _supAct(a, b) {
    const k = b.dataset.k, m = this._modal;
    if (a === "supopen") { try { swLS.setItem("fh_tk_info", "1"); } catch (_) { /* egal */ } this._supOpen(); return; }
    if (a === "supnewx") { try { swLS.setItem("fh_tk_info", "1"); } catch (_) { /* egal */ } this._supOpen(); Object.assign(this._modal, { view: "new", cat: k || "frage", f: {}, edit: "", diagAuto: false }); this._renderModal(); return; }
    if (a === "suptkhide") { try { swLS.setItem("fh_tk_info", "1"); } catch (_) { /* egal */ } this._render(); this._toast("Hinweis ausgeblendet"); return; }
    if (a === "supmail") { this._kontaktMail(); return; }
    if (a === "supurl") { const el = this.shadowRoot.querySelector('[data-f="supurl"]'); this._supWS("opts", { url_dev: String((el && el.value) || "").trim() }).then(() => { this._renderModal(); this._toast("Gespeichert"); }).catch(() => this._toast("Das ging nicht")); return; }
    if (!m || m.type !== "sup") return;
    if (a === "supok") { this._supWS("privacy").then(() => this._renderModal()); }
    else if (a === "supsend") this._supSend();
    else if (a === "supnew") { Object.assign(m, { view: "new", cat: k || "frage", f: {}, edit: "", diagAuto: false, img: "", diag: false, showDiag: false }); this._renderModal(); }
    else if (a === "supcat") { this._supKeep(); m.cat = k; m.edit = ""; m.f = { modul: (m.f || {}).modul, extra: (m.f || {}).extra }; this._renderModal(); }
    else if (a === "suppick") {
      const v = b.dataset.v, F = (m.f = m.f || {}), step = this._supSteps().find((x) => x.k === k);
      if (step && step.multi) { const cur = [].concat(F[k] || []); F[k] = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]; F[k + "_ok"] = false; }
      else {
        F[k] = v; m.edit = "";
        if (k === "s1") { delete F.s1b; if (m.cat === "fehler" && ["Funktion tut nichts", "Fehlermeldung", "Panel lädt nicht oder hängt", "Geräte reagieren nicht"].includes(v) && !m.diagAuto) { m.diag = true; m.diagAuto = true; } }
      }
      this._supKeep(); this._renderModal();
    }
    else if (a === "supmulti") { (m.f = m.f || {})[k + "_ok"] = true; m.edit = ""; this._supKeep(); this._renderModal(); }
    else if (a === "supedit") { this._supKeep(); m.edit = k; if (m.f) m.f[k + "_ok"] = false; this._renderModal(); }
    else if (a === "supticket") { Object.assign(m, { view: "ticket", tid: k, img: "", diag: false, showDiag: false }); this._supDraft = ""; this._renderModal(); }
    else if (a === "supback") { Object.assign(m, { view: "list", tid: "", img: "", diag: false, showDiag: false }); this._supWS("get").then(() => this._renderModal()); }
    else if (a === "supclosetk") this._supWS("close", { tid: m.tid }).then((r) => { this._toast(r.ok ? "Ticket geschlossen" : this._supErr(r.error)); this._renderModal(); });
    else if (a === "supreopen") this._supWS("reopen", { tid: m.tid }).then((r) => { if (!r.ok) this._toast(this._supErr(r.error)); this._renderModal(); });
    else if (a === "supdiag") { m.diag = !m.diag; if (!m.diag) m.showDiag = false; this._supKeep(); this._renderModal(); }
    else if (a === "supdiagshow") { m.showDiag = !m.showDiag; this._supKeep(); this._renderModal(); if (m.showDiag && !m.diagData) this._supWS("diag").then((r) => { m.diagData = r.diag; this._renderModal(); }); }
    else if (a === "supimg") { this._supKeep(); this._supPick(); }
    else if (a === "supimgx") { m.img = ""; this._renderModal(); }
    else if (a === "supimgbig") { b.classList.toggle("big"); }
    else if (a === "supset") { m.set = true; this._renderModal(); }
    else if (a === "supsetok") { m.set = false; this._renderModal(); }
    else if (a === "supnotify") this._supWS("opts", { notify: !this._supS().notify }).then(() => this._renderModal());
    else if (a === "suppush") this._supWS("opts", { push: k || "" }).then(() => this._renderModal());
    else if (a === "suppushtest") this._supWS("pushtest").then((r) => this._toast(r.ok ? "Test-Mitteilung gesendet" : "Das ging nicht – ist die App angemeldet?"));
    else if (a === "supclear") { m.confirm = true; this._renderModal(); }
    else if (a === "supnoclear") { m.confirm = false; this._renderModal(); }
    else if (a === "supdoclear") this._supWS("clear").then(() => { Object.assign(m, { confirm: false, view: "list", tid: "" }); this._renderModal(); this._toast("Alle Tickets gelöscht"); });
  }
  /* getippten Text vor dem Neuzeichnen sichern */
  _supKeep() {
    const m = this._modal, r = this.shadowRoot;
    if (m.view === "new") r.querySelectorAll(".supf").forEach((el) => { (m.f = m.f || {})[el.dataset.k] = el.value; });
    else { const ta = r.querySelector(".supta"); if (ta) this._supDraft = ta.value; }
  }
  /* Einmaliger Hinweis auf der Startseite: Der Support ist jetzt ein Ticket-System. Weg, sobald er ausgeblendet oder der Support geöffnet wurde. */
  _tkInfoCard() {
    if (!this._admin() || this._edit) return "";
    const S = this._supS();
    if (!S.ready || (S.tickets || []).length) return "";
    try { if (swLS.getItem("fh_tk_info")) return ""; } catch (_) { /* egal */ }
    return `<div class="tkc"><div class="tkch"><span class="tkci">${ic("chat", 22)}</span><b>Neu: Support per Ticket</b><button class="ibtn" data-act="suptkhide" aria-label="Ausblenden">${ic("close", 18)}</button></div>
      <p>Du musst nicht mehr lange tippen: Tippe an, worum es geht, und schreib nur noch ein paar Worte dazu. Die Antwort kommt in dein Ticket, den Verlauf siehst du jederzeit.</p>
      <div class="tkcs">${[["frage", "Frage stellen"], ["fehler", "Fehler melden"], ["wunsch", "Wunsch senden"]].map(([k, t]) => `<button class="tkcb" data-act="supnewx" data-k="${k}"><span>${ic(this._supCat(k)[1], 18)}</span>${t}</button>`).join("")}</div></div>`;
  }
  /* Karte in der Sponsor-Lounge bzw. im Sponsor-Bereich (für alle) */
  _supCard(mx) {
    const S = this._supS(), n = (S.tickets || []).filter((t) => t.status !== "geloest").length;
    const sub = S.unread ? `<b class="supnew">${S.unread} ${S.unread === 1 ? "neue Antwort" : "neue Antworten"}</b>` : n ? `${n} ${n === 1 ? "offenes Ticket" : "offene Tickets"}` : "Frag, melde Fehler oder schick Wünsche – als Ticket mit Verlauf.";
    return `<div class="lgt lgsup" style="--c:#25d366"><span class="lgsupi">${ic("chat", 26)}${S.unread ? `<i class="supdot">${S.unread}</i>` : ""}</span><span class="n"><b>Support-Tickets${mx ? ` <em class="supmx">★ Bevorzugt</em>` : ""}</b><small>${sub}</small></span><button class="btn2 lgsupb" data-act="supopen">${ic("chat", 16)} Tickets öffnen</button></div>`;
  }
