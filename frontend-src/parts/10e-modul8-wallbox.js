  /* Laderegelung der Wallbox in Modul 8 (Modus, Ladeplan, Schwellen; angelehnt an das Prinzip von evcc) */
  _wbCard(d) {
    this._wbLoad();
    const s = this._wbSnap(), c = s.cfg, i = s.info, w = s.want, adm = this._admin(), soc = d.soc != null ? d.soc : s.soc;
    if (!this._wbOn()) return `<div class="card lusoon">${ic("energy", 26)}<div><b>Laderegelung</b><span class="mut">Verbinde zuerst deine Wallbox im Store: go-e oder KEBA direkt, oder jede andere Wallbox über Home Assistant.</span></div><div style="display:flex;gap:8px;flex-wrap:wrap;flex:none">${adm ? `<button class="btn2 pri" data-act="igopen">Integrationen</button>` : ""}<button class="btn2" data-act="igwbinfo">${ic("info", 16)} Welche Wallbox passt?</button></div></div>`;
    const modes = [["off", "Aus", "close"], ["pv", "Sonne", "sun"], ["minpv", "Sonne + Netz", "bolt"], ["now", "Voll", "energy"]];
    const wsn = s.who, wveh = wsn && wsn.kind === "vehicle" ? c.vehicles.find((x) => x.name === wsn.name) : null, em = wsn ? (wveh ? wveh.mode : wsn.kind === "guest" ? c.guest.mode : c.mode) : c.mode;
    const info = { off: "Es wird nicht geladen.", pv: "Lädt nur mit Überschuss aus der Solaranlage. Ohne Überschuss pausiert die Ladung.", minpv: "Lädt immer mit dem Mindeststrom und nutzt zusätzlich den PV-Überschuss.", now: "Lädt sofort mit dem eingestellten Höchststrom, unabhängig von der Sonne." }[em];
    const tile = (t, v, sub) => `<div class="luroom"><span class="mut">${t}</span><span class="lv">${v}</span><span class="mut">${sub}</span></div>`;
    const sw = (lab, key, on, hint) => `<div class="vrow"><span>${lab}${hint ? `<small class="mut" style="display:block">${hint}</small>` : ""}</span><button class="sw ${on ? "on" : ""}" data-act="wbsw" data-k="${key}" aria-pressed="${on}" aria-label="${lab}" ${adm ? "" : "disabled"}></button></div>`;
    const hhmm = (iso) => { const t = iso ? new Date(iso) : null; return t && isFinite(t) ? t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : ""; };
    const pw = i.power != null ? wfmt(i.power) : "–", pl = s.plan || {};
    const status = !s.ok ? ["Nicht erreichbar", s.error || "keine Antwort"] : c.enabled ? [i.car_text || "–", (w.state === "pausiert" ? "Regelung pausiert" : w.state === "pv" ? "Lädt mit PV-Überschuss" : w.state === "voll" ? "Lädt mit voller Leistung" : w.state === "minpv" ? "Mindeststrom plus PV" : w.state === "wartet" ? "Wartet auf Überschuss" : w.state === "plan_wartet" ? "Wartet auf das Ladefenster" : w.state === "gesperrt" ? "Wartet auf eine Karte" : w.state === "rauch" ? "Gestoppt: Rauchalarm" : w.state === "limit" ? "Ladelimit erreicht" : w.state === "fertig" ? "Fertig geladen" : "Wallbox ist aus")] : [i.car_text || "–", "Regelung ist aus"];
    const X = this._wbxParts();
    const mainCard = `<div class="card ocard"><h2>${ic("energy", 18)}Wallbox · ${esc(this._wbName())}</h2>
        ${s.ok && i.ctrl === false ? `<div class="gst on" style="margin:0 0 8px">${ic("info", 15)}<span>Für diese Wallbox ist keine Schalter-Entität gewählt. Strom &amp; Wärme zeigt nur an und regelt nicht. <button class="lnk" data-act="igwbha">Entitäten wählen</button></span></div>` : ""}
        ${sw("Laderegelung aktiv", "wbon", c.enabled, c.enabled ? "Strom &amp; Wärme steuert Start, Ladestrom und Phasen." : "Aus: Es wird nichts an der Wallbox verändert.")}
        <div class="seg3 wbm" style="grid-template-columns:repeat(4,1fr)">${modes.map(([k, l, ic_]) => `<button class="${em === k ? "sel" : ""}" data-act="wbmode" data-k="${k}" aria-pressed="${em === k}" ${adm ? "" : "disabled"}>${ic(ic_, 22)}${l}</button>`).join("")}</div>
        <div class="mut sm" style="margin:-2px 0 10px">${info + " " + (wsn ? (wveh ? `Gilt für <b>${esc(wveh.name)}</b> (${!wsn.auto ? "Karte " + esc(String(wsn.card)) : this._wbNoCard() ? "fest zugeordnet" : "ohne Karte"}).` : "Gilt für das Gastfahrzeug.") : "Gilt, solange kein Fahrzeug an einer Karte erkannt wird.")}</div>
        <div class="lugrid">${tile("Status", esc(status[0]), esc(status[1]))}${tile("Ladeleistung", pw, i.cur != null ? `${num(i.cur, 0)} A · ${i.phases || "–"} ${i.phases === 1 ? "Phase" : "Phasen"}` : "–")}${tile("PV-Überschuss", w.surplus_w != null ? wfmt(w.surplus_w) : "–", c.enabled ? "aus dem Netz-Sensor (Haus-Werte)" : "bei aktiver Regelung")}${tile("Ladestand", soc != null ? num(soc, 0) + " %" : "–", soc != null ? `Limit ${c.limit} %` : "kein Sensor gewählt")}</div>
        ${c.enabled && w.reason ? `<div class="gst">${ic("info", 15)}${esc(w.reason)}</div>` : ""}${this._wbLockBox()}
        ${i.session_wh != null ? `<div class="mut sm" style="margin-top:6px">Diese Ladung: ${num(i.session_wh / 1000, 1)} kWh · gesamt ${i.total_wh != null ? num(i.total_wh / 1000, 0) + " kWh" : "–"}${i.fw ? " · Firmware " + esc(i.fw) : ""}</div>` : ""}</div>`;
    const logCard = `<div class="card ocard"><h2>${ic("list", 18)}Letzte Entscheidungen</h2>${s.log.length ? `<div class="rev">${s.log.slice(0, this._wbLogAll ? 12 : 4).map((e) => `<div style="--c:var(--teal)"><time>${hhmm(e.t)}</time><i></i><span>${esc(e.x)}</span></div>`).join("")}${s.log.length > 4 ? `<button class="lnk" data-act="wblog" style="margin-top:6px">${this._wbLogAll ? "Weniger anzeigen" : `Alle ${Math.min(12, s.log.length)} anzeigen`}</button>` : ""}</div>` : `<div class="mut sm">Noch nichts. Hier steht, wann die Regelung die Wallbox umgestellt hat und warum.</div>`}</div>`;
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
    if (a === "wbkmok") return this._evKmOdo(b);
    if (a === "wbkmhopen" || a === "wbkmhveh" || a === "wbkmhok" || a === "wbkmhfill") return this._evKmHistAct(a, b);
    if (a === "wbstretry") { this._wbStFail = 0; this._wbStatLoad(true); return; }
    if (a === "wbwall") { this._evWallFull = b.dataset.k === "full"; this._render(); return; }
    if (a.startsWith("wbv")) return this._evStAct(a, b);
    if (a.startsWith("wbx") || a === "wbcsv") return this._wbxAct(a, b);
    if (a === "wbtab" || a === "wbblatt" || a === "wbgo" || a === "wbsper" || a === "wbswhat" || a === "wbsby" || a === "wbnav") return this._wbStAct(a, b);
    if (a.startsWith("wbaw")) { this._wbAwayAct(a, b); return; }
    if (a === "wblog") { this._wbLogAll = !this._wbLogAll; if (!this._wbLogAll) this._wbLogF = ""; this._render(); return; }
    if (a === "wblogf") { this._wbLogF = b.dataset.k || ""; this._render(); return; }
    const c = this._wb(), k = b.dataset.k;
    if (a === "wbmode") { const who = this._wbSnap().who, v = who && who.kind === "vehicle" ? c.vehicles.find((x) => x.name === who.name) : null; if (v) this._wbSave({ vehicles: c.vehicles.map((x) => (x.id === v.id ? { ...x, mode: k } : x)) }); else if (who && who.kind === "guest") this._wbSave({ guest: { ...c.guest, mode: k } }); else this._wbSave({ mode: k }); }
    else if (a === "wbsw" && k === "wbon") { if (c.enabled) this._wbSave({ enabled: false }, true); else { this._modal = { type: "wbon" }; this._renderModal(); return; } }
    else if (a === "wbyes") { this._wbSave({ enabled: true }, true); this._modal = null; this._renderModal(); this._toast("Laderegelung ist an"); }
    this._render();
  }
  _wbOnModal() {
    return `<div class="ov" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">
      <div class="sh"><div><b>Laderegelung einschalten?</b><span>Wallbox · ${esc(this._wbName())}</span></div><button class="ibtn" data-act="close" aria-label="Schließen">${ic("close", 20)}</button></div>
      <div class="mut" style="margin:6px 0 10px">Strom &amp; Wärme startet und stoppt dann die Ladung und stellt Ladestrom und Phasen ein. Wenn du die Wallbox in ihrer App von Hand umstellst, pausiert die Regelung 30 Minuten.</div>
      <div class="gst">${ic("info", 15)}Tipp für den ersten Test: Modus „Aus“ lassen, dann „Voll“ mit niedrigem Höchststrom (zum Beispiel 6 A) und die Wirkung in der App der Wallbox beobachten.</div>
      <div class="foot2" style="margin-top:14px"><button class="btn2" data-act="close">Abbrechen</button><button class="btn2 pri" data-act="wbyes">Einschalten</button></div></div>`;
  }
  _wbChange(t) { const f = t.dataset.f;
    if (f === "wbsescost") { this._sesGrab(); return true; }
    if (f === "wbpdfct" || f === "wbpdfname") { const c = this._wb(), p = { ...(c.pdf || { ct: 30, name: "" }) }; if (f === "wbpdfct") { const v = parseFloat(String(t.value).replace(",", ".")); if (isFinite(v)) p.ct = Math.max(0, Math.min(200, v)); } else p.name = String(t.value || "").replace(/[<>"'&]/g, "").slice(0, 60); this._wbSave({ pdf: p }); this._renderModal(); return true; }
    return false; }
