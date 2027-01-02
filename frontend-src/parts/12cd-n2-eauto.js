  /* ================= next2: Modul 8 Elektroauto & Wallbox, Seite „Laden“ =================
     Vier Blöcke: Jetzt, Bis zur Abfahrt, Bis dahin laden, Heute. Hinweise stehen nur oben, wenn etwas zu tun ist.
     Auswertung: 12cd3, Einstellungen: 12cd2. Dieselben Blöcke zeigt die Tablet-Ansicht, wenn sie nicht in ihre eigene Seite passt. */
  _n2EvAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !(this._tmOn && this._tmOn()); }
  _n2EvJa() { return this._n2EvAn() && this._wbOn() && !!this._evData().any; }
  _n2EvSatz(d) {
    const N = this._evNow(d), nm = d.veh ? d.veh.name : "Das Auto", hm = (t) => t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    if (!N.wbOn) return "Keine Wallbox verbunden. Verbinde sie im Store.";
    if (!N.sn.ok) return "Wallbox nicht erreichbar. Prüfe Strom und WLAN der Wallbox.";
    if (!N.c.enabled) return "Regelung aus. Die Wallbox lädt nach ihren eigenen Einstellungen.";
    if (N.c.alarm) return "Laden gestoppt: Ein Rauchmelder hat ausgelöst.";
    if (d.charging) return `${nm} lädt ${N.sun != null && N.sun >= 50 ? "mit Sonne" : "mit Netzstrom"}${N.soc != null ? `, ${num(N.soc, 0)} % → Ziel ${N.goal} %` : ""}${N.done ? `, fertig ca. ${hm(N.done)} Uhr` : ""}.`;
    if (d.plugged) return N.soc != null && N.soc >= N.goal ? `${nm} ist angesteckt, Ziel ${N.goal} % erreicht.` : `${nm} ist angesteckt. ${String(N.w.reason || "Wartet auf den nächsten Ladeplan").replace(/[.]$/, "")}.`;
    const aw = this._evAway(d.veh);
    return aw && !aw.home ? `${nm} ist unterwegs${aw.zone ? " (" + aw.zone + ")" : ""}.` : `${nm} ist nicht angesteckt.`;
  }
  _evTabs() {
    const t = this._wbStT(), b = (k, l, g) => `<button class="${t === k ? "sel" : ""}" data-act="wbtab" data-k="${k}" aria-pressed="${t === k}">${this._gx(g, 20, { on: t === k ? 1 : 0 })}<span>${l}</span></button>`;
    return `<div class="evtabs">${b("laden", "Laden", "bolt")}${b("stat", "Auswertung", "meter")}</div>`;
  }
  _n2EvPage(d) {
    return `<sw-modulseite class="n2ev" breitbild modul="ev" symbol="car" titel="Elektroauto &amp; Wallbox" satz="${esc(this._wbStT() === "stat" ? "Was das Auto geladen hat und was es gekostet hat." : this._n2EvSatz(d))}" ${this._admin() ? `einstellungen data-n2act="wbblatt"` : ""}>
      <div slot="steuerung">${this._evTabs()}</div>${this._evInhalt(d)}</sw-modulseite>`;
  }
  _evInhalt(d) { setTimeout(() => this._evBNeu(), 0); return `<div class="m8">${this._wbStT() === "stat" ? this._evAuswertung() : this._evLaden(d)}</div>`; }
  _evPage() {
    const d = this._evData(), adm = this._admin();
    if (!d.any) return `<div class="card empty">${ic("car", 36)}<div style="margin:10px 0 4px;font-weight:700;color:var(--primary-text-color)">Noch kein Auto eingerichtet</div>
      <div class="sm" style="max-width:460px;margin:0 auto 14px">Verbinde deine Wallbox im Store und lege dein Auto an. Dann lädt es mit Sonne und ist rechtzeitig fertig.</div>
      ${adm ? `<div class="m8kn mitte"><button class="btn2 pri" data-act="n2eaauf" data-k="v">Auto anlegen</button><button class="btn2" data-act="igopen">Wallbox verbinden</button></div>` : "Ein Administrator kann das Modul einrichten."}</div>`;
    if (this._n2EvJa()) return this._n2EvPage(d);
    return `${this._wbOn() ? this._evTabs() : ""}${this._evInhalt(d)}`;
  }

  _evLaden(d) {
    const N = this._evNow(d); this._wbStatLoad(); if (N.wbOn) this._wbFcLoad();
    if (!N.wbOn) return `${this._evHinweise(N)}${this._evJetzt(d, N)}<div class="m8kn"><button class="btn2" data-act="n2evb" data-k="unterwegs">Unterwegs geladen</button></div>`;
    return `${this._evHinweise(N)}${this._koPlan ? this._koPlan("ev") : ""}${this._evJetzt(d, N)}<div class="m82">${this._evAbfahrt(d, N)}${this._evModus(N, d)}</div>${this._evHeute()}`;
  }
  /* Nur, wenn etwas zu tun ist oder gerade anders läuft als eingestellt */
  _evHinweise(N) {
    const s = N.sn, H = N.wbOn ? this._wbHints() : [["Keine Wallbox verbunden. go-e und KEBA gehen direkt, andere über Home Assistant.", "wb", "Verbinden"]];
    if (N.wbOn && s.dimmed) H.unshift([`§ 14a: Der Netzbetreiber drosselt gerade. Die Wallbox lädt höchstens mit ${num((N.c.dim || {}).kw || 4.2, 1)} kW.`]);
    if (s.guard && s.guard.limited && !s.guard.blind) H.unshift([`Der Hausanschluss ist ausgelastet (${num(s.guard.total_a, 0)} von ${s.guard.max_a} A). Die Wallbox wird gebremst.`]);
    if (s.guard && s.guard.blind) H.unshift(["Kein Messwert vom Hausanschluss. Die Wallbox lädt nur mit dem Mindeststrom.", "grd", "Ansehen"]);
    if (N.wbOn && s.stale) H.unshift(["Der Netz-Sensor meldet seit Minuten nichts Neues. Mit Sonne wird deshalb nicht weiter erhöht."]);
    if (N.wbOn && s.ok && !N.c.enabled) H.push(["Die Laderegelung ist aus. Strom &amp; Wärme verändert nichts an der Wallbox.", "", "Einschalten", 'data-act="wbsw" data-k="wbon"']);
    return `${N.wbOn ? this._wbLockBox() : ""}${H.map((n) => `<div class="m8h">${ic("info", 18)}<span>${n[0]}</span>${n[2] && this._admin() ? `<button class="lnk" ${n[3] || `data-act="wbgo" data-k="${n[1]}"`}>${n[2]}</button>` : ""}</div>`).join("")}`;
  }
  /* Woher der Strom gerade kommt: Sonne, Hausakku, Netz (Watt) */
  _evQuellen(d, N) {
    const p = d.charging ? Math.max(0, d.power || 0) : 0, so = N.w.surplus_w; if (!p || so == null) return p ? { p } : { p: 0 };
    const sonne = Math.min(p, Math.max(0, so)), akku = Math.min(p - sonne, Math.max(0, (N.sn.bat || {}).dis || 0));
    return { p, sonne, akku, netz: p - sonne - akku };
  }
  _evJetzt(d, N) {
    const v = d.veh, adm = this._admin(), Q = this._evQuellen(d, N), e = N.sn.eff || N.c, kw = (w) => `${num(w / 1000, 1)} kW`, soc = N.soc;
    const st = N.c.alarm ? "Gestoppt" : d.charging ? "Lädt" : d.plugged ? (soc != null && soc >= N.goal ? "Ziel erreicht" : "Wartet") : "Nicht angesteckt";
    /* Wie viel vom Rest aus Sonne kommt: laut Plan, sonst nach dem gewählten Modus */
    const PL = ((this._wbFcD && this._wbFcD.data) || {}).plan || {}, plan = N.sn.planAn && PL.ok && PL.plan && PL.plan.kwh > 0;
    const ant = plan ? Math.min(1, PL.plan.pv / PL.plan.kwh) : N.mode === "pv" ? 1 : N.sun != null ? N.sun / 100 : 0, s = Math.max(0, Math.min(100, soc || 0)), g = Math.max(s, Math.min(100, N.goal)), m = s + (g - s) * ant;
    const band = soc == null ? "" : `<div class="m8b" role="img" aria-label="Ladestand ${num(s, 0)} %, Ziel ${N.goal} %"><i class="voll" style="width:${s}%"></i>${m > s ? `<i class="so" style="left:${s}%;width:${m - s}%"></i>` : ""}${g > m ? `<i class="ne" style="left:${m}%;width:${g - m}%"></i>` : ""}</div>
      <div class="m8r"><span>${d.range != null ? `${num(d.range, 0)} km jetzt` : ""}</span><span>${N.need > 0.05 ? `noch <b>${num(N.need, 1)} kWh</b>${g > s ? `: ${ant >= 0.995 ? "Sonne" : ant <= 0.005 ? "Netz" : `${num(ant * 100, 0)} % Sonne`}` : ""}` : ""}</span></div>`;
    const qu = (sym, t, w) => `<span class="${w > 20 ? "" : "o"}">${this._gx(sym, 20, { on: w > 20 ? 1 : 0 })}${t} ${w > 20 ? kw(w) : "0"}</span>`;
    const minA = e.minA || 6, ph = String(e.ph || "auto"), ab1 = Math.max(e.startW || 1400, minA * 230 * (ph === "3" ? 3 : 1)), T = N.w.timer, zeit = (x) => (x >= 60 ? `${Math.round(x / 60)} Min.` : `${x} Sek.`);
    const ueb = N.wbOn && N.c.enabled && N.w.surplus_w != null ? `Überschuss ${kw(Math.max(0, N.w.surplus_w))}. Lädt ab ${kw(ab1)}${ph === "auto" ? `, mit 3 Phasen ab ${kw(minA * 690)}` : ""}.${T && T.left > 0 ? ` <b>${T.k === "start" ? "Startet" : "Pausiert"} in etwa ${zeit(T.left)}</b>, wenn es so bleibt.` : ""}` : "";
    return `<section class="card m8j"><div class="m8jt"><h2>${esc(v ? v.name : "Auto")}<span class="m8st ${d.charging ? "an" : ""}">${st}</span></h2>
        ${soc != null ? `<div class="m8g">${d.est ? "≈ " : ""}${num(soc, 0)}<i>%</i>${N.goal > soc + 0.5 ? `<span>→ ${N.goal} %</span>` : ""}</div>` : `<p class="m8t">${v && adm ? `Ohne Ladestand gibt es kein Ladelimit und keine Abfahrt. <button class="lnk" data-act="n2eaauf" data-k="v:${esc(v.id)}">Ladestand einrichten</button>` : "Ladestand unbekannt"}</p>`}
        ${band}${d.est && d.est.stale && adm && v ? `<p class="m8t">Geschätzt, seit dem Abstecken unsicher. <button class="lnk" data-act="n2eaauf" data-k="v:${esc(v.id)}">Neu eingeben</button></p>` : ""}
        ${Q.p ? `<div class="m8q"><span>${this._gx("bolt", 20, { on: 1 })}<b>${kw(Q.p)}</b></span>${Q.sonne != null ? `${qu("sun", "Sonne", Q.sonne)}${Q.akku > 20 || (N.sn.bat || {}).dis != null ? qu("battery", "Akku", Q.akku) : ""}${qu("grid", "Netz", Q.netz)}` : ""}${N.i.cur != null ? `<span class="o">${num(N.i.cur, 0)} A, ${N.i.phases || 1} ${(N.i.phases || 1) === 1 ? "Phase" : "Phasen"}</span>` : ""}</div>` : ""}
        ${ueb ? `<p class="m8t">${ueb}</p>` : ""}</div>
      <div class="m8sz">${this._evCarport(d, N, 560, 330, { sfx: "j", sx: 6, s: 0.88 }).replace("xMaxYMax", "xMidYMax")}</div></section>`;
  }

  /* Ein Plan: Sonne zuerst, der Rest in den günstigsten Stunden bis zur Abfahrt */
  _evAbfahrt(d, N) {
    const v = d.veh, adm = this._admin(), F = (this._wbFcD && this._wbFcD.data) || null, PL = (F && F.plan) || {}, D = (v && v.dep) || {}, an = !!D.on, cal = PL.cal, dis = adm ? "" : "disabled";
    const kopf = (r) => `<h2>${this._gx("schedule", 26)}Bis zur Abfahrt${r}</h2>`;
    if (!v || (N.who && N.who.kind === "guest")) return `<section class="card">${kopf("")}<p class="m8t">${N.who && N.who.kind === "guest" ? "Für Gäste gibt es keine Abfahrt. Es gilt der Modus daneben." : adm ? `Noch kein Auto angelegt. <button class="lnk" data-act="n2eaauf" data-k="v">Auto anlegen</button>` : "Noch kein Auto angelegt."}</p></section>`;
    const sw = `<button class="sw ${an ? "on" : ""}" data-act="wbab" aria-pressed="${an}" aria-label="Rechtzeitig fertig" ${dis}></button>`;
    const P = Array.from({ length: 17 }, (_, i) => 20 + i * 5).filter((x) => x <= v.limit || x === D.soc), tage = { all: "jeden Tag", wk: "Montag bis Freitag", we: "am Wochenende" }[D.days] || "jeden Tag";
    const feld = an ? `<div class="m8f"><span>Um</span><span class="tin">${this._tIn(esc(D.time || "07:00"), !adm, "Abfahrt")}<input type="hidden" data-f="wbabz" value="${esc(D.time || "07:00")}"></span><span>auf</span><select data-f="wbabs" aria-label="Geladen auf" ${dis}>${[...new Set([...P, D.soc || 80])].sort((a, b) => a - b).map((x) => `<option value="${x}" ${x === D.soc ? "selected" : ""}>${x} %</option>`).join("")}</select>${adm ? `<button class="lnk" data-act="n2eaauf" data-k="v:${esc(v.id)}">${tage}</button>` : `<span>${tage}</span>`}</div>` : "";
    const kal = cal ? `<p class="m8t">Aus dem Kalender: <b>${esc(cal.msg || "Termin")}</b>, losfahren ${this._evTag(new Date(cal.at))} um ${N.tm(new Date(cal.at))} Uhr mit ${PL.target} %.</p>` : "";
    const sag = (t, u = "", c = "") => `<div class="m8s ${c}"><b>${t}</b>${u ? `<small>${u}</small>` : ""}</div>`;
    let rest = "";
    if (!an && !cal) rest = `<p class="m8t">Aus: Es zählt nur der Modus${window.innerWidth > 900 ? " daneben" : " darunter"}. Eingeschaltet kommt der Rest rechtzeitig in den günstigsten Stunden.</p>`;
    else if (N.mode !== "pv" && !cal) rest = `<p class="m8t">${{ now: "Bei „Voll“ lädt es sofort. Die Abfahrt zählt erst wieder bei „Sonne“.", minpv: "Bei „Sonne + Netz“ lädt es durchgehend. Reicht das nicht, wird es zum Schluss schneller.", off: "Bei „Aus“ lädt es nicht, auch nicht zur Abfahrt." }[N.mode] || ""}</p>`;
    else if (!F) rest = `<p class="m8t">Der Plan wird gerechnet …</p>`;
    else if (!PL.ok) rest = PL.why === "soc" ? sag("Ohne Ladestand gibt es keinen Plan", adm ? `<button class="lnk" data-act="n2eaauf" data-k="v:${esc(v.id)}">Ladestand einrichten</button>` : "", "w") : sag("Keine Vorhersage da", "Das Auto startet dann spätestens so, dass es rechtzeitig fertig wird. Für günstige Stunden braucht es einen Stromtarif oder eine Solar-Prognose.", "w");
    else if (PL.day_ok === false) rest = `<p class="m8t">Für den nächsten Tag ist keine Abfahrt eingestellt. Bis dahin lädt es nur mit Sonne.</p>`;
    else if (PL.need <= 0.05) rest = sag("Das Ziel ist schon erreicht", "Bis zur Abfahrt muss nichts mehr geladen werden.");
    else {
      const H = F.hours || [], SL = (F.slot_min || 60) * 6e4, W = PL.wins || [], l = W[W.length - 1], e = PL.left > 0.05 ? new Date(PL.deadline) : l && H[l.e - 1] ? new Date(new Date(H[l.e - 1].t).getTime() + SL) : null, pr = H.some((h) => h.price > 0);
      rest = `${this._evPlanBild(F, PL)}${sag(`${d.plugged ? "Fertig" : "Jetzt angesteckt, wäre es fertig"}${e ? ` ${this._evTag(e)} um ${N.tm(e)} Uhr` : ""}${pr ? `, kostet etwa ${num(PL.plan.cost, 2)} €` : ""}.`, `${PL.left > 0.05 ? `${num(PL.left, 1)} kWh kommen erst kurz vor der Abfahrt aus dem Netz. ` : ""}${pr && PL.imm && PL.imm.cost - PL.plan.cost > 0.05 ? `Sofort voll laden: ${num(PL.imm.cost, 2)} €. ` : ""}${pr ? "Gerechnet ist der Netzstrom." : ""}`)}`;
    }
    return `<section class="card">${kopf(sw)}${feld}${kal}${rest}</section>`;
  }
  _evTag(t) { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return t.toDateString() === n.toDateString() ? "heute" : t.toDateString() === m.toDateString() ? "morgen" : t.toLocaleDateString("de-DE", { weekday: "long" }); }
  _evPlanBild(F, PL) {
    const SL = (F.slot_min || 60) / 60, jetzt = Date.now(), dl = new Date(PL.deadline), W = this._evNarrow() ? 330 : 560, hoch = 150, ob = 24, un = 104;
    const S = (F.hours || []).map((h, i) => ({ ...h, i, t: new Date(h.t) })).filter((x) => x.t.getTime() + SL * 36e5 > jetzt && x.t < new Date(dl.getTime() + 36e5)); if (!S.length) return "";
    const t0 = S[0].t.getTime(), t1 = Math.max(S[S.length - 1].t.getTime() + SL * 36e5, dl.getTime()), X = (t) => 6 + (Math.max(t0, Math.min(t1, +t)) - t0) / (t1 - t0) * (W - 12), mx = Math.max(2, ...S.map((x) => x.pv || 0)) * 1.1, Y = (v) => un - v / mx * (un - ob - 14), ms = SL * 36e5;
    const pr = S.map((x) => x.price || 0), lo = Math.min(...pr), hi = Math.max(...pr), col = (p) => { const r = hi - lo < 0.5 ? 0.5 : (p - lo) / (hi - lo); return r < 0.25 ? "#34d399" : r < 0.5 ? "#a3e635" : r < 0.75 ? "#fbbf24" : "#f87171"; };
    const fl = `M${X(t0)} ${un} ${S.map((x) => `L${X(+x.t + ms / 2).toFixed(1)} ${Y(x.pv || 0).toFixed(1)}`).join(" ")} L${X(t1)} ${un}Z`, std = (t1 - t0) / 36e5, sch = std > 14 ? 3 : std > 7 ? 2 : 1;
    let b = -99;
    const fen = (PL.wins || []).map((w) => { const a = S.find((x) => x.i === w.s), z = S.find((x) => x.i === w.e - 1); if (!a || !z) return ""; const x = X(+a.t), br = Math.max(4, X(+z.t + ms) - x), so = w.share >= 50, txt = `${num(w.kwh, 1)} kWh`, lb = txt.length * 7.4, tx = Math.min(x, W - 6 - lb), frei = tx > b + 6; if (frei) b = tx + lb;
      return `<rect x="${x.toFixed(1)}" y="${ob}" width="${br.toFixed(1)}" height="${un - ob}" rx="7" class="${so ? "fs" : "fn"}"><title>${so ? "Sonne" : "Netz"}: ${txt}</title></rect>${frei ? `<text x="${tx.toFixed(1)}" y="${ob - 8}" class="${so ? "ts" : "tn"}">${txt}</text>` : ""}`; }).join("");
    return `<svg class="m8p" viewBox="0 0 ${W} ${hoch}" role="img" aria-label="Geplante Ladefenster bis zur Abfahrt mit Sonne und Strompreis"><path d="${fl}" class="sf"/>${fen}
      ${hi > 0 ? S.map((x) => `<rect x="${(X(+x.t) + 0.5).toFixed(1)}" y="${un + 6}" width="${Math.max(1, X(+x.t + ms) - X(+x.t) - 1).toFixed(1)}" height="10" rx="2" fill="${col(x.price || 0)}"><title>${x.t.getHours()} Uhr: ${num(x.price, 1)} ct</title></rect>`).join("") : ""}
      ${S.filter((x) => x.t.getMinutes() === 0 && x.t.getHours() % sch === 0 && X(+x.t) < W - 22).map((x) => `<text x="${X(+x.t).toFixed(1)}" y="${hoch - 12}" class="tz">${String(x.t.getHours()).padStart(2, "0")}</text>`).join("")}
      <line x1="${X(dl).toFixed(1)}" x2="${X(dl).toFixed(1)}" y1="${ob - 4}" y2="${un + 18}" class="ab"/></svg>
      <div class="m8l"><span class="so">Sonne</span><span class="ne">Netz</span>${hi > 0 ? `<span class="pr">Strompreis ${hi - lo < 0.5 ? `${num(lo, 0)} ct` : `${num(lo, 0)} bis ${num(hi, 0)} ct`}</span>` : ""}<span class="ab">Abfahrt</span></div>`;
  }

  _evModus(N, d) {
    const c = N.c, adm = this._admin(), s = N.sn, q = s.quick && s.quick.k, zu = adm && c.enabled && !c.alarm ? "" : "disabled", ct = (s.price || {}).ct, ml = s.quick && s.quick.until ? Math.max(1, Math.ceil((s.quick.until * 1000 - Date.now()) / 6e4)) : 0;
    const M = [["off", "Aus", "plug", "lädt nicht"], ["pv", "Sonne", "sun", "nur Überschuss"], ["minpv", "Sonne + Netz", "grid", `immer ab ${c.minA} A`], ["now", "Voll", "bolt", "sofort"]], Q = [["h1", "1 Stunde voll"], ["goal", `Jetzt bis ${N.limit} %`], ["sun", "Heute nur Sonne"]];
    const vs = c.vehicles || [], set = s.who_set || "", jetzt = set || (N.who ? (N.who.kind === "guest" ? "guest" : N.who.id) : "");
    return `<section class="card"><h2>${this._gx("bolt", 26)}${s.planAn ? "Bis dahin laden" : "So lädt es"}${ct != null ? `<span class="m8re">Strom jetzt ${num(ct, 0)} ct</span>` : ""}</h2>
      <div class="m8m" role="group" aria-label="Modus">${M.map(([k, t, g, u]) => `<button class="${N.mode === k ? "on" : ""}" data-act="wbmode" data-k="${k}" aria-pressed="${N.mode === k}" ${zu}>${this._gx(g, 30, { on: N.mode === k ? 1 : 0 })}<b>${t}</b><small>${u}</small></button>`).join("")}</div>
      ${!d.plugged && c.enabled && d.veh && d.veh.plug && d.veh.plug !== "last" ? `<p class="m8t">Beim Anstecken startet ${esc(d.veh.name)} mit „${N.MN[d.veh.plug] || "Sonne"}“.${adm ? ` <button class="lnk" data-act="n2eaauf" data-k="v:${esc(d.veh.id)}">Ändern</button>` : ""}</p>` : ""}
      <h3>Einmal anders <small>${q ? "" : "ohne etwas umzustellen"}</small></h3>
      ${q ? `<div class="m8s"><b>${esc((Q.find((x) => x[0] === q) || ["", "Läuft"])[1])}</b><small>${q === "h1" ? `Noch ${ml} ${ml === 1 ? "Minute" : "Minuten"}` : q === "goal" ? "Bis zum Ladelimit oder zum Abstecken" : "Bis Mitternacht"}</small>${adm ? `<button class="btn2" data-act="wbxq" data-k="">Beenden</button>` : ""}</div>` : `<div class="m8c">${Q.map(([k, t]) => `<button data-act="wbxq" data-k="${k}" ${zu}>${t}</button>`).join("")}</div>`}
      ${vs.length > 1 || (vs.length && !this._wbNoCard(c)) || set ? `<h3>Wer lädt? <small>${set ? "bis zum Abstecken" : jetzt ? "selbst erkannt" : "nicht erkannt"}</small></h3><div class="m8c" role="group" aria-label="Wer lädt?">${[...vs.map((v) => [v.id, v.name]), ["guest", "Gast"]].map(([k, t]) => `<button class="${jetzt === k ? "on" : ""}" aria-pressed="${jetzt === k}" data-act="wbwho" data-k="${esc(k)}" ${adm ? "" : "disabled"}>${esc(t)}</button>`).join("")}${set ? `<button data-act="wbwho" data-k="" ${adm ? "" : "disabled"}>Wieder automatisch</button>` : ""}</div>` : ""}</section>`;
  }
  /* Was heute passiert ist und warum. Antippen zeigt den Grund und den Weg zurück. */
  _evHeute() {
    const L = this._n2PeBuendel ? this._n2PeBuendel(this._n2PeHeute("ev")) : [], T = (this._wbStD && this._wbStD.data) || {}, n = new Date(), td = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`, r = (T.days || []).find((x) => x.d === td), kwh = r ? r.pv + r.grid : 0;
    return `<section class="card n2pem"><h2>${this._gx("meter", 26)}Heute<button class="lnk m8re" data-act="n2pev" data-k="ev">Verlauf ›</button></h2>${kwh > 0.05 ? `<p class="m8t"><b>${num(kwh, 1)} kWh geladen</b>, ${num(r.pv / kwh * 100, 0)} % Sonne, ${num(r.cost, 2)} € für Netzstrom</p>` : ""}${L.length ? `<div class="n2pel">${L.slice(0, 5).map((e) => this._n2PeZeile(e)).join("")}</div>` : kwh > 0.05 ? "" : `<p class="m8t">Heute wurde noch nicht geladen.</p>`}</section>`;
  }
  /* Auswertung: vier Zahlen, jede lässt sich antippen */
  _evBilanz({ T, ses }) {
    const haus = T.pv + T.grid, so = haus > 0 ? T.pv / haus * 100 : 0;
    const bil = [
      { titel: "Geladen", wert: num(T.kwh, T.kwh < 100 ? 1 : 0), einheit: "kWh", mehr: "ladungen", vergleich: T.aw > 0.05 ? `davon ${num(T.aw, 0)} unterwegs` : `${ses.length} ${ses.length === 1 ? "Ladung" : "Ladungen"}` },
      { titel: "Sonne", wert: haus > 0 ? num(so, 0) : "–", einheit: haus > 0 ? "%" : "", art: "sonne", mehr: "zahlen", vergleich: haus > 0 ? T.bat > 0.05 ? `${num(T.bat / haus * 100, 0)} % Akku, ${num(Math.max(0, 100 - so - T.bat / haus * 100), 0)} % Netz` : `${num(100 - so, 0)} % Netz` : "nichts zu Hause geladen" },
      { titel: "Kosten", wert: num(T.cost, 2), einheit: "€", mehr: "zahlen", vergleich: T.km > 0 ? `${num(T.cost / T.km * 100, 2)} € je 100 km` : T.aw > 0.05 ? "mit unterwegs" : "für Netzstrom" },
      { titel: "Gefahren", wert: T.km > 0 ? num(T.km, 0) : "–", einheit: T.km > 0 ? "km" : "", mehr: "km", vergleich: T.km > 0 && T.kwh > 0 ? `${num(T.kwh / T.km * 100, 1)} kWh je 100 km` : T.km > 0 ? "nicht geladen" : "Kilometerstand fehlt" },
    ];
    return `<sw-bilanz data-mehr="n2evb" werte="${esc(JSON.stringify(bil))}"></sw-bilanz>`;
  }
  /* Abfahrt direkt auf der Seite ändern */
  _evDep(x) { const v = this._evVeh(); if (!v || !this._admin()) return; const c = this._wb(), D = { soc: 80, time: "07:00", days: "all", ...(v.dep || {}) }; this._wbSave({ vehicles: c.vehicles.map((y) => (y.id === v.id ? { ...y, dep: { ...D, ...x } } : y)) }); this._render(); }
  _evZeit(z) {   /* erst speichern, wenn Stunde und Minute getippt sind */
    const ae = this.shadowRoot.activeElement;
    if (ae && ae.dataset && ae.dataset.tin) { ae.addEventListener("blur", () => setTimeout(() => { const h = this.shadowRoot.querySelector('.m8 [data-f="wbabz"]'); this._evZeit(h ? h.value : z); }, 400), { once: true }); return; }
    const v = this._evVeh(); if (v && /^([01]\d|2[0-3]):[0-5]\d$/.test(z) && (v.dep || {}).time !== z) this._evDep({ time: z });
  }
