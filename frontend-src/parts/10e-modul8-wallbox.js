  /* Laderegelung der Wallbox in Modul 8 (Modus, Ladeplan, Schwellen; angelehnt an das Prinzip von evcc) */
  _wbCard(d, part) {
    this._wbLoad();
    const s = this._wbSnap(), c = s.cfg, i = s.info, w = s.want, adm = this._admin(), soc = d.soc != null ? d.soc : s.soc;
    if (!this._wbOn()) return `<div class="card lusoon">${ic("energy", 26)}<div><b>Laderegelung</b><span class="mut">Verbinde zuerst deine Wallbox im Store: go-e oder KEBA direkt, oder jede andere Wallbox über Home Assistant.</span></div><div style="display:flex;gap:8px;flex-wrap:wrap;flex:none">${adm ? `<button class="btn2 pri" data-act="igopen">Integrationen</button>` : ""}<button class="btn2" data-act="igwbinfo">${ic("info", 16)} Welche Wallbox passt?</button></div></div>`;
    const modes = [["off", "Aus", "close"], ["pv", "Sonne", "sun"], ["minpv", "Sonne + Netz", "bolt"], ["now", "Voll", "energy"]];
    const wsn = s.who, wveh = wsn && wsn.kind === "vehicle" ? c.vehicles.find((x) => x.name === wsn.name) : null, em = wsn ? (wveh ? wveh.mode : wsn.kind === "guest" ? c.guest.mode : c.mode) : c.mode;
    const info = { off: "Es wird nicht geladen.", pv: "Lädt nur mit Überschuss aus der Solaranlage. Ohne Überschuss pausiert die Ladung.", minpv: "Lädt immer mit dem Mindeststrom und nutzt zusätzlich den PV-Überschuss.", now: "Lädt sofort mit dem eingestellten Höchststrom, unabhängig von der Sonne." }[em];
    const tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    const stp = (lab, key, val, unit, step, hint) => `<div class="vrow"><span>${lab}${hint ? `<small class="mut" style="display:block">${hint}</small>` : ""}</span><div class="step" style="flex:none"><button data-act="wbstep" data-k="${key}" data-s="${-step}" aria-label="weniger" ${adm ? "" : "disabled"}>${ic("minus", 18)}</button><b>${val} ${unit}</b><button data-act="wbstep" data-k="${key}" data-s="${step}" aria-label="mehr" ${adm ? "" : "disabled"}>${ic("plus", 18)}</button></div></div>`;
    const sw = (lab, key, on, hint) => `<div class="vrow"><span>${lab}${hint ? `<small class="mut" style="display:block">${hint}</small>` : ""}</span><button class="sw ${on ? "on" : ""}" data-act="wbsw" data-k="${key}" aria-pressed="${on}" aria-label="${lab}" ${adm ? "" : "disabled"}></button></div>`;
    const chips = (key, opts, cur) => `<div class="gschips" style="margin:6px 0">${opts.map(([k, l]) => `<button class="gsch ${cur === k ? "sel" : ""}" data-act="wbset" data-key="${key}" data-k="${k}" aria-pressed="${cur === k}" ${adm ? "" : "disabled"}>${l}</button>`).join("")}</div>`;
    const hhmm = (iso) => { const t = iso ? new Date(iso) : null; return t && isFinite(t) ? t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : ""; };
    const pw = i.power != null ? wfmt(i.power) : "–", pl = s.plan || {};
    const status = !s.ok ? ["Nicht erreichbar", s.error || "keine Antwort"] : c.enabled ? [i.car_text || "–", (w.state === "pausiert" ? "Regelung pausiert" : w.state === "pv" ? "Lädt mit PV-Überschuss" : w.state === "voll" ? "Lädt mit voller Leistung" : w.state === "minpv" ? "Mindeststrom plus PV" : w.state === "wartet" ? "Wartet auf Überschuss" : w.state === "plan_wartet" ? "Wartet auf das Ladefenster" : w.state === "gesperrt" ? "Wartet auf eine Karte" : w.state === "rauch" ? "Gestoppt: Rauchalarm" : w.state === "limit" ? "Ladelimit erreicht" : w.state === "fertig" ? "Fertig geladen" : "Wallbox ist aus")] : [i.car_text || "–", "Regelung ist aus"];
    const ha = this._wbHa(c), kb = this._wbKeba(c), sec = (k, ico, t, sm, b, wn) => this._wbSec(k, ico, t, sm, b, wn), X = this._wbxParts(), nv = c.vehicles.length, nc = ((i && i.cards) || []).length, nt = Object.values(c.notify || {}).filter((v) => v === true).length;
    const mainCard = `<div class="card ocard"><h2>${ic("energy", 18)}Wallbox · ${esc(this._wbName())}</h2>
        ${s.ok && i.ctrl === false ? `<div class="gst on" style="margin:0 0 8px">${ic("info", 15)}<span>Für diese Wallbox ist keine Schalter-Entität gewählt. Strom &amp; Wärme zeigt nur an und regelt nicht. <button class="lnk" data-act="igwbha">Entitäten wählen</button></span></div>` : ""}
        ${sw("Laderegelung aktiv", "wbon", c.enabled, c.enabled ? "Strom &amp; Wärme steuert Start, Ladestrom und Phasen." : "Aus: Es wird nichts an der Wallbox verändert.")}
        <div class="seg3 wbm" style="grid-template-columns:repeat(4,1fr)">${modes.map(([k, l, ic_]) => `<button class="${em === k ? "sel" : ""}" data-act="wbmode" data-k="${k}" aria-pressed="${em === k}" ${adm && !c.planOn ? "" : "disabled"}>${ic(ic_, 22)}${l}</button>`).join("")}</div>
        <div class="mut sm" style="margin:-2px 0 10px">${c.planOn ? "Die <b>Planung</b> steuert die Wallbox. Der Modus gilt wieder, wenn du sie im Register „Planung“ ausschaltest." : info + " " + (wsn ? (wveh ? `Gilt für <b>${esc(wveh.name)}</b> (${!wsn.auto ? "Karte " + esc(String(wsn.card)) : this._wbNoCard() ? "fest zugeordnet" : "ohne Karte"}).` : "Gilt für das Gastfahrzeug.") : "Gilt, solange kein Fahrzeug an einer Karte erkannt wird.")}</div>
        <div class="lugrid">${tile("Status", esc(status[0]), esc(status[1]))}${tile("Ladeleistung", pw, i.cur != null ? `${num(i.cur, 0)} A · ${i.phases || "–"} ${i.phases === 1 ? "Phase" : "Phasen"}` : "–")}${tile("PV-Überschuss", w.surplus_w != null ? wfmt(w.surplus_w) : "–", c.enabled ? "aus dem Netz-Sensor (Haus-Werte)" : "bei aktiver Regelung")}${tile("Ladestand", soc != null ? num(soc, 0) + " %" : "–", soc != null ? `Limit ${c.limit} %` : "kein Sensor gewählt")}</div>
        ${c.enabled && w.reason ? `<div class="gst">${ic("info", 15)}${esc(w.reason)}</div>` : ""}${this._wbLockBox()}
        ${i.session_wh != null ? `<div class="mut sm" style="margin-top:6px">Diese Ladung: ${num(i.session_wh / 1000, 1)} kWh · gesamt ${i.total_wh != null ? num(i.total_wh / 1000, 0) + " kWh" : "–"}${i.fw ? " · Firmware " + esc(i.fw) : ""}</div>` : ""}</div>`;
    const logCard = `<div class="card ocard"><h2>${ic("list", 18)}Letzte Entscheidungen</h2>${s.log.length ? `<div class="rev">${s.log.slice(0, this._wbLogAll ? 12 : 4).map((e) => `<div style="--c:var(--teal)"><time>${hhmm(e.t)}</time><i></i><span>${esc(e.x)}</span></div>`).join("")}${s.log.length > 4 ? `<button class="lnk" data-act="wblog" style="margin-top:6px">${this._wbLogAll ? "Weniger anzeigen" : `Alle ${Math.min(12, s.log.length)} anzeigen`}</button>` : ""}</div>` : `<div class="mut sm">Noch nichts. Hier steht, wann die Regelung die Wallbox umgestellt hat und warum.</div>`}</div>`;
    const regBody = `<div class="lsec">${ic("energy", 15)}Ladestrom</div>
        ${stp("Mindest-Ladestrom", "minA", c.minA, "A", 1, "Darunter lädt das Auto nicht (6 bis 32 A, je nach Wallbox)")}${stp("Höchster Ladestrom", "maxA", c.maxA, "A", 1)}
        <div class="lsec" style="margin-top:12px">${ic("sliders", 15)}Phasenumschaltung</div>${this._wbKeba(c) ? `<div class="mut sm">Die KEBA kann die Phasen nicht selbst umschalten. Gerechnet wird fest mit ${c.wbx.ph === 1 ? "1 Phase" : "3 Phasen"} (einstellbar im Store unter „KEBA KeContact“).</div>` : this._wbHa(c) && !(c.wbx.ent || {}).phase ? `<div class="mut sm">Diese Wallbox hat keine Phasen-Entität. Gerechnet wird fest mit ${c.wbx.ph === 1 ? "1 Phase" : "3 Phasen"} (einstellbar im Store unter „Andere Wallbox“).</div>` : `${chips("ph", [["auto", "Automatisch"], ["1", "1 Phase"], ["3", "3 Phasen"]], c.ph)}
        <div class="mut sm">Automatisch: Bei wenig Sonne 1 Phase (ab ${wfmt(230 * c.minA)}), bei viel Sonne 3 Phasen (ab ${wfmt(230 * 3 * c.minA)}). Die Umschaltung erfolgt höchstens alle 10 Minuten.</div>`}
        <div class="lsec" style="margin-top:12px">${ic("sun", 15)}Start und Stopp bei Sonne</div>
        ${stp("Starten ab Überschuss", "startW", wfmt(c.startW), "", 100)}${stp("Start nach", "onMin", c.onMin, "Min.", 1, "Der Überschuss muss so lange da sein")}${stp("Stopp nach", "offMin", c.offMin, "Min.", 1, "Verhindert ständiges Ein- und Ausschalten bei Wolken")}
        <div class="lsec" style="margin-top:12px">${ic("car", 15)}Fahrzeug</div>
        ${stp("Laden bis Ladestand", "limit", c.limit, "%", 5, "Braucht den Ladestand-Sensor des Fahrzeugs")}<div class="vrow"><span>Akkukapazität<small class="mut" style="display:block">Für die Berechnung des Ladeplans, mit einer Nachkommastelle (z. B. 77,4)</small></span><div class="step" style="flex:none"><button data-act="wbstep" data-k="cap" data-s="-0.1" aria-label="weniger" ${adm ? "" : "disabled"}>${ic("minus", 18)}</button><span class="onum"><input type="text" inputmode="decimal" data-f="wbcap" value="${num(c.cap, 1)}" aria-label="Akkukapazität in kWh" style="width:64px;text-align:center" ${adm ? "" : "disabled"}><i>kWh</i></span><button data-act="wbstep" data-k="cap" data-s="0.1" aria-label="mehr" ${adm ? "" : "disabled"}>${ic("plus", 18)}</button></div></div>`;
    const B = s.bat || {}, ind = (h) => `<div style="margin-left:4px;padding-left:12px;border-left:2px solid var(--teal)">${h}</div>`, batBody = `<div class="lsec">${ic("home", 15)}Hausakku</div>
        ${sw("Hausakku nicht ins Auto entladen", "batProtect", c.batProtect !== false, "Was der Hausakku gerade abgibt, zählt nicht als Überschuss. So lädt das Auto mit Sonne – nicht aus dem Akku. Braucht den Akku-Sensor unter Einstellungen → Haus.")}
        ${sw("Auto vor dem Hausakku", "carFirst", !!c.carFirst, "Was der Hausakku gerade aus Sonne lädt, darf zuerst ins Auto. Schließt „Hausbatterie zuerst laden“ aus.")}
        ${B.chg || B.dis ? `<div class="mut sm" style="margin:-2px 0 8px">Hausakku jetzt: ${B.chg ? "lädt mit " + wfmt(B.chg) : "gibt " + wfmt(B.dis) + " ab"}.</div>` : ""}
        ${sw("Hausbatterie zuerst laden", "batOn", c.batOn, "Das Auto bekommt erst Überschuss, wenn die Batterie voll genug ist (Ladestand-Sensor in Modul 1)")}
        ${c.batOn ? ind(stp("Batterie mindestens", "batSoc", c.batSoc, "%", 5)) : ""}
        <div class="lsec" style="margin-top:16px">${ic("bolt", 15)}Günstiger Strom</div>
        ${sw("Bei günstigem Preis mit Netzstrom laden", "priceOn", c.priceOn, "Braucht einen Preis-Sensor (dynamischer Tarif) in Modul 1")}
        ${c.priceOn ? ind(stp("Günstig bis", "priceMax", c.priceMax, "ct/kWh", 1)) : ""}
        <div class="lsec" style="margin-top:16px">${ic("shield", 15)}Teurer Strom</div>
        ${sw("Preissperre", "priceLock", !!c.priceLock, "Über deiner Grenze kein Netzstrom. „Voll“ und Schnellstart werden nie gesperrt.")}
        ${c.priceLock ? ind(stp("Sperren über", "priceLockMax", c.priceLockMax || 50, "ct/kWh", 1) + sw("Ladeplan darf die Sperre durchbrechen", "priceLockPlan", !!c.priceLockPlan, "Damit das Auto sicher rechtzeitig voll ist")) : ""}`;
    const depCard = `<div class="card ocard"><h2>${ic("clock", 18)}Standard-Abfahrt</h2>
        <div class="mut sm" style="margin:0 0 8px">Gilt für alle Fahrzeuge ohne eigene Abfahrt, für Gäste und ohne erkannte Karte. Braucht den Ladestand-Sensor des Fahrzeugs.</div>
        ${stp("Ziel-Ladestand", "planSoc", c.planSoc, "%", 5)}
        <div class="vrow"><span>Bis</span><span class="tin">${this._tIn(esc(c.planTime), !adm, `Uhrzeit`)}<input type="hidden" data-f="wbtime" value="${esc(c.planTime)}" aria-label="Uhrzeit" ></span></div>${chips("planDays", [["all", "Täglich"], ["wk", "Mo–Fr"], ["we", "Wochenende"]], c.planDays)}
        ${sw("Spätestens mit Netzstrom nachladen", "plan", c.plan, "Reicht die Sonne nicht, startet die Wallbox im Modus „Sonne“ zur berechneten Zeit mit Netzstrom. Die Planung nach Preis und Sonne ersetzt das, wenn sie aktiv ist.")}
        <div class="gst">${ic("clock", 15)}<span>${soc == null ? "Ohne Ladestand-Sensor ist keine Planung möglich (Fahrzeug einrichten)." : pl.need_kwh > 0 && pl.start ? `Es fehlen etwa <b>${num(pl.need_kwh, 0)} kWh</b>. Reicht die Sonne bis ${esc(c.planTime)} nicht, startet die Wallbox spätestens um <b>${hhmm(pl.start)} Uhr</b> mit Netzstrom.` : pl.need_kwh > 0 ? "Für diesen Tag ist keine Ladung geplant." : "Das Ziel ist schon erreicht."}</span></div></div>`;
    if (part === "dep") return depCard;
    if (part === "set") return `${this._wbCheck()}<div class="wsall"><span class="mut sm">Tippe auf einen Bereich, um ihn zu öffnen.</span><span><button class="lnk" data-act="wbsecall" data-k="1">Alle öffnen</button><button class="lnk" data-act="wbsecall" data-k="0">Alle schließen</button></span></div>
      ${sec("wb", "energy", "Wallbox und Verbindung", `${esc(this._wbName())} · ${ha ? "über Home Assistant" : esc(c.ip)}${s.ok ? "" : " · nicht erreichbar"}`, `${kb && s.ok && i.blocked && !c.enabled ? `<div class="gst on" style="margin:0 0 8px;align-items:flex-start">${ic("alert", 15)}<span>Die KEBA ist gesperrt (Freigabe aus), die Laderegelung ist aber aus. Freigeben kannst du sie im Store unter „KEBA KeContact“ → „Verbindung testen“ → „Jetzt freigeben“, oder du schaltest die Regelung ein.</span></div>` : ""}<div class="lugrid">${tile("Gerät", esc(i.type || (ha ? "Wallbox" : kb ? "KEBA KeContact" : "go-e Charger")), esc(this._wbName()))}${ha ? tile("Anbindung", "Home Assistant", esc(c.wbx.plat || "eigene Auswahl")) : tile(kb ? "Anbindung" : "Adresse", kb ? "Direkt (UDP)" : esc(c.ip), kb ? `${esc(c.ip)} · ${s.ok ? "erreichbar" : "nicht erreichbar"}` : s.ok ? "erreichbar" : "nicht erreichbar")}${kb ? tile("Steuerung", "Freigabe + Strom", s.ok ? `Freigabe ${i.ena_user === 1 ? "an" : "aus"}${i.ama ? " · bis " + i.ama + " A" : ""}` : "–") : ha ? tile("Steuerung", i.ctrl === false ? "nur Anzeige" : "Schalter" + ((c.wbx.ent || {}).current ? " + Strom" : "") + ((c.wbx.ent || {}).phase ? " + Phasen" : ""), i.ctrl === false ? "keine Schalter-Entität" : "über die Integration") : tile("Firmware", esc(i.fw || "–"), i.serial ? "Seriennr. " + esc(i.serial) : "–")}${tile("Gesamt geladen", i.total_wh != null ? num(i.total_wh / 1000, 0) + " kWh" : "–", "seit Inbetriebnahme")}</div>
        <div class="mut sm" style="margin:8px 0">Die Verbindung zur Wallbox richtest du im Store ein (go-e oder KEBA direkt, „Andere Wallbox“ über Home Assistant), dort auch Tibber und Octopus Energy.</div><div style="display:flex;gap:8px;flex-wrap:wrap">${adm ? `${ha || kb ? "" : `<button class="btn2" data-act="wbtest" ${this._wbTest && this._wbTest.busy ? "disabled" : ""}>${ic("check", 16)} Verbindung testen</button>`}<button class="btn2" data-act="${ha ? "igwbha" : kb ? "igkeba" : "igopen"}">${ic("tools", 16)} ${ha ? "Entitäten ändern" : kb ? "Verbindung testen / ändern" : "Verbindung ändern"}</button>` : ""}<button class="btn2" data-act="igwbinfo">${ic("info", 16)} Welche Wallboxen gehen?</button></div>${this._wbTest && !this._wbTest.busy ? `<div class="gst ${this._wbTest.ok ? "" : "on"}" style="margin-top:8px">${ic(this._wbTest.ok ? "check" : "info", 15)}<span>${this._wbTest.ok ? `Verbindung steht: ${esc(this._wbTest.type || "go-e Charger")}, Firmware ${esc(this._wbTest.fw || "–")}.` : esc(this._wbTest.error || "Keine Antwort")}</span></div>` : ""}`, !s.ok)}
      ${sec("reg", "sliders", "Laderegelung", `${c.minA} bis ${c.maxA} A · Phasen ${c.ph === "auto" ? "automatisch" : c.ph} · Limit ${c.limit} %`, regBody)}
      ${`<div class="card ocard wsec"><button data-act="wbtab" data-k="veh">${ic("car", 20)}<span class="wst"><b>Fahrzeuge${ha ? "" : " und Karten"}</b><span>${nv} ${nv === 1 ? "Fahrzeug" : "Fahrzeuge"} · eigenes Register „Fahrzeuge“</span></span><span class="wch" style="transform:rotate(-90deg)">${ic("chev", 18)}</span></button></div>`}
      ${sec("bat", "home", "Hausbatterie und Strompreis", `${c.batProtect !== false ? "Akku geschützt" : "Akku nicht geschützt"}${c.carFirst ? " · Auto zuerst" : ""} · Batterie ${c.batOn ? "zuerst bis " + c.batSoc + " %" : "egal"} · Preisgrenze ${c.priceOn ? c.priceMax + " ct" : "aus"} · Sperre ${c.priceLock ? "über " + c.priceLockMax + " ct" : "aus"}`, batBody)}
      ${sec("dim", "bolt", "§ 14a – Dimmen durch den Netzbetreiber", c.dim && c.dim.on ? `An · ${num(c.dim.kw, 1)} kW${s.dimmed ? " · dimmt gerade" : ""}` : "Aus", this._wbDimBody(c, s))}
      ${sec("grd", "shield", "Hausanschluss-Schutz", c.guard.on ? `An · höchstens ${c.guard.maxA} A pro Phase` : "Aus", X.guard)}
      ${sec("rau", "alert", "Rauchalarm", c.smoke === false ? "Aus" : this._stIsOn(MODS.find((x) => x.id === "sf")) ? "An · stoppt das Laden" : "Wirkt, sobald Modul 11 eingeschaltet ist", sw("Bei Rauchalarm nicht laden", "smoke", c.smoke !== false, "Löst in Modul 11 ein Rauch-, Hitze- oder Gasmelder aus, stoppt das Laden sofort. Weiter geht es erst nach „Entwarnung“ in Modul 8 oder wenn du den Alarm in Modul 11 als Fehlalarm bestätigst."))}
      ${sec("ntf", "bell", "Benachrichtigungen", nt ? `${nt} von 5 Meldungen · ${c.notify.to.length ? c.notify.to.map((x) => esc(x.replace("notify.", ""))).join(", ") : "kein Empfänger"}` : "Aus", X.notify)}
      `;
    return `${mainCard}
      <div class="card ocard"><h2>${ic("energy", 18)}Schnellstart</h2>${X.quick}</div>
      ${logCard}`;
  }
  /* Preissperre: Zustand, Warnung zum Ladeziel und „Trotzdem laden“ */
  _wbLockBox() {
    const s = this._wbSnap(), c = s.cfg, L = (s.want || {}).lock;
    if (c.alarm) { const t = new Date(c.alarm.t), h = isFinite(t) ? t.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " Uhr" : "";
      return `<div class="card" role="alert" style="display:block;border:2px solid #ef4444 !important;background:color-mix(in srgb,#ef4444 20%,transparent) !important;margin:0 0 14px"><b>Rauchalarm: Das Laden ist gestoppt</b><div class="mut sm" style="margin-top:3px">${esc(c.alarm.name || "Ein Melder")} hat ausgelöst${h ? ` (${h})` : ""}. Prüfe zuerst Auto, Wallbox und Umgebung. Bei Feuer sofort 112 anrufen.</div>${this._admin() ? `<button class="btn2" data-act="wbxq" data-k="clear" style="margin-top:8px;min-height:44px">Entwarnung, wieder laden</button>` : ""}</div>`; }
    if (!c.enabled || !c.priceLock || !L) return "";
    const box = (col, t, sub, btn) => `<div class="card" style="display:block;border:1px solid ${col};margin:8px 0"><b>${t}</b><div class="mut sm" style="margin-top:3px">${sub}</div>${btn || ""}</div>`;
    const b = (k, l) => this._admin() ? `<button class="btn2" data-act="wbxq" data-k="${k}" style="margin-top:8px">${l}</button>` : "";
    const main = L.st === "locked" ? box("#ef4444", `Gesperrt: ${L.ct} ct liegen über ${L.max} ct`, "Kein Netzstrom. Bei Sonnenüberschuss wird weiter geladen.", L.btn ? b("unlock", "Trotzdem laden") + `<span class="mut sm" style="margin-left:8px">gilt bis zum Abstecken</span>` : "")
      : L.st === "over" ? box("#f59e0b", "Preissperre übergangen", `Du hast volles Laden gewählt · aktuell ${L.ct} ct`)
      : L.st === "plan" ? box("#f59e0b", "Ladeplan durchbricht die Preissperre", `Aktuell ${L.ct} ct, Grenze ${L.max} ct`)
      : L.st === "free" ? box("#f59e0b", "Preissperre aufgehoben", `Bis zum Abstecken · aktuell ${L.ct} ct`, b("relock", "Wieder sperren"))
      : L.st === "noprice" ? box("#64748b", "Kein Strompreis verfügbar", "Die Preissperre greift gerade nicht.") : "";
    return main + (L.warn ? box("#f59e0b", "Ladeziel in Gefahr", esc(L.warn)) : "");
  }
  _wbAct(a, b) {
    if (a.startsWith("wbgoe") && this._goeAct(a, b)) return;
    if (a === "wbwho") { const k = b.dataset.k || ""; this._hass.callWS({ type: "fenster_heizung/wb_who", k }).then((r) => { this._wbD = { snap: r, ts: Date.now() }; this._render(); this._toast(k === "guest" ? "Gastfahrzeug lädt – bis zum Abstecken" : k ? "Fahrzeug gewählt – bis zum Abstecken" : "Wieder automatisch"); }).catch(() => this._toast("Konnte nicht umgestellt werden")); return; }
    if (a === "wbkmfrom") { const c = this._wb(); this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === b.dataset.v ? { ...x, kmFrom: (((x.kmFrom || 1) - 1 + Number(b.dataset.s) + 12) % 12) + 1 } : x)) }, true); this._renderModal(); return; }
    if (a === "wbkmok") return this._evKmOdo(b);
    if (a === "wbkmhopen" || a === "wbkmhveh" || a === "wbkmhok" || a === "wbkmhfill") return this._evKmHistAct(a, b);
    if (a === "wbstretry") { this._wbStFail = 0; this._wbStatLoad(true); return; }
    if (a === "wbwall") { this._evWallFull = b.dataset.k === "full"; this._render(); return; }
    if (a.startsWith("wbr")) return this._rfAct(a, b);
    if (a.startsWith("wbv")) return this._evStAct(a, b);
    if (a.startsWith("wbx") || a === "wbcsv") return this._wbxAct(a, b);
    if (a.startsWith("wbd")) return this._wbdAct(a, b);
    if (a === "wbtab" || a === "wbblatt" || a === "wbsec" || a === "wbsecall" || a === "wbgo" || a === "wbplan" || a === "wbsrc" || a === "wbpv" || a === "wbsper" || a === "wbswhat" || a === "wbsby" || a === "wbnav") return this._wbStAct(a, b);
    if (a.startsWith("wbaw")) { this._wbAwayAct(a, b); return; }
    if (a === "wbtest") { this._wbTest = { busy: true }; this._render(); this._hass.callWS({ type: "fenster_heizung/wb_test", ip: this._wb().ip }).then((r) => { this._wbTest = r || { ok: false, error: "Keine Antwort" }; }).catch(() => { this._wbTest = { ok: false, error: "Keine Antwort von Home Assistant" }; }).finally(() => this._render()); return; }
    if (a === "wblog") { this._wbLogAll = !this._wbLogAll; if (!this._wbLogAll) this._wbLogF = ""; this._render(); return; }
    if (a === "wblogf") { this._wbLogF = b.dataset.k || ""; this._render(); return; }
    const c = this._wb(), k = b.dataset.k, R = { minA: [6, 32], maxA: [6, 32], startW: [500, 8000], onMin: [0, 15], offMin: [0, 30], limit: [50, 100], planSoc: [20, 100], cap: [10, 150], batSoc: [0, 100], priceMax: [1, 80], priceLockMax: [1, 200], baseW: [0, 3000] };
    if (a === "wbmode") { const who = this._wbSnap().who, v = who && who.kind === "vehicle" ? c.vehicles.find((x) => x.name === who.name) : null; if (v) this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === v.id ? { ...x, mode: k } : x)) }); else if (who && who.kind === "guest") this._wbSave({ guest: { ...c.guest, mode: k } }); else this._wbSave({ mode: k }); }
    else if (a === "wbset") this._wbSave({ [b.dataset.key]: k });
    else if (a === "wbsw" && k === "wbon") { if (c.enabled) this._wbSave({ enabled: false }, true); else { this._modal = { type: "wbon" }; this._renderModal(); return; } }
    else if (a === "wbsw" && k === "carFirst") this._wbSave({ carFirst: !c.carFirst, ...(!c.carFirst ? { batOn: false } : {}) });
    else if (a === "wbsw" && k === "batOn") this._wbSave({ batOn: !c.batOn, ...(!c.batOn ? { carFirst: false } : {}) });
    else if (a === "wbsw" && k === "batProtect") this._wbSave({ batProtect: c.batProtect === false });
    else if (a === "wbdimsw") this._wbSave({ dim: { ...(c.dim || { kw: 4.2, ent: "" }), on: !(c.dim && c.dim.on) } });
    else if (a === "wbdimkw") { const d = c.dim || { on: false, ent: "", kw: 4.2 }; this._wbSave({ dim: { ...d, kw: Math.round(Math.max(1.4, Math.min(22, d.kw + Number(b.dataset.s))) * 10) / 10 } }); }
    else if (a === "wbsw" && k === "smoke") this._wbSave({ smoke: c.smoke === false });
    else if (a === "wbsw") this._wbSave({ [k]: !c[k] });
    else if (a === "wbstep") { const r = R[k], v = Math.round(Math.max(r[0], Math.min(r[1], c[k] + Number(b.dataset.s))) * 10) / 10, p = { [k]: v }; if (k === "minA" && c.maxA < v) p.maxA = v; if (k === "maxA" && c.minA > v) p.minA = v; this._wbSave(p); }
    else if (a === "wbyes") { this._wbSave({ enabled: true }, true); this._modal = null; this._renderModal(); this._toast("Laderegelung ist an"); }
    this._render();
  }
  /* B7 § 14a EnWG: Signal des Netzbetreibers (Steuerbox, Binärsensor oder Schalter) begrenzt die Ladeleistung */
  _wbDimBody(c, s) {
    const d = c.dim || { on: false, ent: "", kw: 4.2 }, adm = this._admin(), st = this._hass.states, o = Object.keys(st).filter((e) => /^(binary_sensor|input_boolean|switch|sensor)\./.test(e));
    return `<div class="mut sm" style="margin:0 0 8px">Für steuerbare Verbrauchseinrichtungen nach § 14a EnWG: Ist das Signal an, lädt die Wallbox höchstens mit der vorgegebenen Leistung (mindestens 4,2 kW). Ohne Anmeldung beim Netzbetreiber brauchst du das nicht.</div>
      <div class="vrow"><span>Dimmen beachten</span><button class="sw ${d.on ? "on" : ""}" data-act="wbdimsw" aria-pressed="${d.on}" aria-label="Dimmen beachten" ${adm ? "" : "disabled"}></button></div>
      ${d.on ? `<div class="mut sm" style="margin:6px 0 2px">Signal „gedimmt“ (an = dimmen)</div>${this._wzSel(o, d.ent, "wbdim", 'data-k="ent"', "– kein Signal –", /14a|steuer|dimm|netzbetreiber|limit|eeb|rundsteuer/i)}
        <div class="vrow"><span>Höchstens</span><div class="step" style="flex:none"><button data-act="wbdimkw" data-s="-0.1" aria-label="weniger" ${adm ? "" : "disabled"}>${ic("minus", 18)}</button><b>${num(d.kw, 1)} kW</b><button data-act="wbdimkw" data-s="0.1" aria-label="mehr" ${adm ? "" : "disabled"}>${ic("plus", 18)}</button></div></div>
        ${s.dimmed ? `<div class="gst on">${ic("info", 15)}Der Netzbetreiber dimmt gerade.</div>` : ""}` : ""}`;
  }
  _wbOnModal() {
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Laderegelung einschalten?</b><span>Wallbox · ${esc(this._wbName())}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="mut" style="margin:6px 0 10px">Strom &amp; Wärme startet und stoppt dann die Ladung und stellt Ladestrom und Phasen ein. Wenn du die Wallbox in ihrer App von Hand umstellst, pausiert die Regelung 30 Minuten.</div>
      <div class="gst">${ic("info", 15)}Tipp für den ersten Test: Modus „Aus“ lassen, dann „Voll“ mit niedrigem Höchststrom (zum Beispiel 6 A) und die Wirkung in der App der Wallbox beobachten.</div>
      <div class="foot2" style="margin-top:14px"><button class="btn2" data-act="close">Abbrechen</button><button class="btn2 pri" data-act="wbyes">Einschalten</button></div></div>`;
  }
  _wbLater(t) { /* Zeitfeld nicht mitten in der Eingabe neu aufbauen (Safari meldet jede Ziffer einzeln) */ clearTimeout(this._wbLT); this._wbLT = setTimeout(() => { const ae = this.shadowRoot.activeElement; if (ae && (ae.type === "time" || (ae.dataset && ae.dataset.tin))) { ae.addEventListener("blur", () => this._render(), { once: true }); } else this._render(); }, 700); }
  _wbChange(t) { const f = t.dataset.f;
    if (f === "wbsescost") { this._sesGrab(); return true; }
    if (f === "wbgph") { const c = this._wb(), ph = [0, 1, 2].map((n) => (c.guard.ph || [])[n] || ""); ph[Number(t.dataset.k)] = t.value || ""; this._wbSave({ guard: { ...c.guard, ph } }, true); this._render(); return true; }
    if (f === "wbdim") { const c = this._wb(); this._wbSave({ dim: { ...(c.dim || { on: true, kw: 4.2 }), ent: t.value || "" } }, true); this._render(); return true; }
    if (f === "wbdcal" || f === "wbdkw") { const c = this._wb(), v = f === "wbdkw" ? String(t.value || "").replace(/[<>"&]/g, "").trim().slice(0, 30) : t.value || "";
      this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === t.dataset.v ? { ...x, dep: { ...this._wbDep(x), [f === "wbdcal" ? "cal" : "calKw"]: v } } : x)) }, true); this._render(); return true; }
    if (f === "wbvp") { const c = this._wb(); this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === t.dataset.v ? { ...x, person: t.value || "" } : x)) }, true); this._renderModal(); return true; }
    if (f === "wbpdfct" || f === "wbpdfname") { const c = this._wb(), p = { ...(c.pdf || { ct: 30, name: "" }) }; if (f === "wbpdfct") { const v = parseFloat(String(t.value).replace(",", ".")); if (isFinite(v)) p.ct = Math.max(0, Math.min(200, v)); } else p.name = String(t.value || "").replace(/[<>"'&]/g, "").slice(0, 60); this._wbSave({ pdf: p }); this._renderModal(); return true; }
    if (f === "wbvky") { const c = this._wb(), v = parseInt(String(t.value).replace(/\D/g, ""), 10); this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === t.dataset.v ? { ...x, kmYear: isFinite(v) ? Math.max(0, Math.min(200000, v)) : 0 } : x)) }, true); this._renderModal(); return true; }
    if (f === "wbvn" || f === "wbvm" || f === "wbvb" || f === "wbvc" || f === "wbve") {
      const c = this._wb(), id = t.dataset.v, clean = (v, n) => String(v || "").replace(/[<>"'&]/g, "").slice(0, n);
      const fn = f === "wbvn" ? (x) => ({ ...x, name: clean(t.value, 30).trim() || x.name }) : f === "wbvm" ? (x) => ({ ...x, model: clean(t.value, 30) }) : f === "wbvb" ? (x) => ({ ...x, brand: clean(t.value, 20).trim() || "Andere" })
        : f === "wbvc" ? (x) => { const v = parseFloat(String(t.value).replace(",", ".")); return { ...x, cap: isFinite(v) && v > 0 ? Math.round(Math.max(10, Math.min(150, v)) * 10) / 10 : 0 }; }
        : (x) => ({ ...x, ent: { ...(x.ent || {}), [t.dataset.k]: t.value || "" } });
      this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === id ? fn(x) : x)) }, f === "wbve");
      if (f === "wbve" || f === "wbvc") this._renderModal();
      return true;
    } if (f === "wbcap") { const v = parseFloat(String(t.value).replace(",", ".")); if (isFinite(v)) this._wbSave({ cap: Math.round(Math.max(10, Math.min(150, v)) * 10) / 10 }); else this._render(); return true; } if (f === "wbdt") { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t.value)) { const c = this._wb(); this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === t.dataset.v ? { ...x, dep: { ...this._wbDep(x), time: t.value } } : x)) }); this._wbLater(t); } return true; } if (f === "wbradd") { const c = this._wb(); if (t.value) { this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === t.dataset.v ? { ...x, ids: [...x.ids, Number(t.value)] } : x)) }, true); this._render(); } return true; } if (f === "wbtime") { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t.value)) { this._wbSave({ planTime: t.value }); this._wbLater(t); } return true; } return false; }
