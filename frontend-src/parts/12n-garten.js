  /* ================= Modul 10: Konzept zum Durchklicken (In Entwicklung, Coming soon) ================= */
  _gaTab() {
    let t = this._gaT; if (!t) { try { t = localStorage.getItem("fh_ga_tab"); } catch (_) { /* privater Modus */ } }
    if (GA_TABS.some((x) => x[0] === t) && !GA_SUB[t]) return t;
    for (const [grp, subs] of Object.entries(GA_SUB)) if (grp === t || subs.some((x) => x[0] === t)) return subs.some((x) => x[0] === t) ? t : subs[0][0];
    return "km";
  }
  /* zu welchem Hauptreiter ein Unterreiter gehört */
  _gaGrp(t) {
    for (const [grp, subs] of Object.entries(GA_SUB)) if (subs.some((x) => x[0] === t)) return grp;
    return t;
  }
  /* ---- Build 3: echte Zonen (garten.py) ---- */
  async _gaLoad() {
    if (this._gaBusyL) return;
    this._gaBusyL = true;
    try { this._gaD = await this._hass.callWS({ type: "fenster_heizung/garten_get" }); } catch (_) { if (!this._gaD) this._gaD = { zones: [], log: [], off: true }; }
    this._gaBusyL = false;
    clearTimeout(this._gaTm);
    if ((this._gaD.zones || []).some((z) => z.running)) {
      this._gaTm = setTimeout(() => { if (Date.now() - (this._gaSeen || 0) < 9000) this._gaLoad(); }, 5000);
    }
    this._render();
  }
  async _gaCall(type, extra, okMsg) {
    if (!this._admin()) { this._toast("Nur für Admins"); return false; }
    if (this._gaBusy) return false;
    this._gaBusy = true; this._render();
    let ok = false;
    try {
      const r = await this._hass.callWS({ type: `fenster_heizung/${type}`, ...extra });
      this._gaD = r; ok = true; if (this._gaF) this._gaF = null; if (okMsg) this._toast(typeof okMsg === "function" ? okMsg(r.result) : okMsg);
    } catch (e) { const m = (e && e.message) || "Fehlgeschlagen"; if (this._gaF) this._gaF.err = m; this._toast(m); }
    this._gaBusy = false; clearTimeout(this._gaTm);
    if ((this._gaD.zones || []).some((z) => z.running)) this._gaTm = setTimeout(() => this._gaLoad(), 5000);
    this._render();
    return ok;
  }
  _gaFmt(sec) { const m = Math.floor(sec / 60), r = sec % 60; return `${m}:${String(r).padStart(2, "0")} min`; }
  _gaOpts(z) {
    const base = [5, 10, 15, 20, 30, 45, 60, 90, 120].filter((x) => x < z.max_min).concat([z.max_min]);
    const cur = (this._gaMin || {})[z.id] || Math.min(10, z.max_min);
    return base.map((x) => `<option value="${x}"${x === cur ? " selected" : ""}>${x} min</option>`).join("");
  }
  /* Reiter „Jetzt“: Zonen-Karten mit festen Plätzen; ohne eigene Zonen die Beispielwerte */
  _gaNow() {
    this._gaSeen = Date.now();
    const D = this._gaD, zs = D ? D.zones || [] : [], real = zs.length > 0, adm = this._admin();
    const L = D && D.liters, chips = real ? `<div class="gachips">${[["Heute", L.today], ["7 Tage", L.week], ["Jahr", L.year]].map(([l, v]) => `<span class="gachip" style="--c:#a78bfa"><i></i>${l} <b>${Math.round(v)} l</b></span>`).join("")}${D.saved && D.saved.week > 0 ? `<span class="gachip" style="--c:#4ade80" title="Geschätzte Liter, die durch übersprungene Läufe (Regen, feuchter Boden, Frost, Wind) gespart wurden"><i></i>Gespart 7 Tage <b>${Math.round(D.saved.week)} l</b></span>` : ""}${D.cost && (D.cost.month > 0 || D.cost.year > 0) ? `<span class="gachip" style="--c:#38bdf8" title="Wasser und Pumpenstrom, ohne Test-Läufe"><i></i>Kosten Monat <b>${this._gaEur(D.cost.month)}</b> · Jahr <b>${this._gaEur(D.cost.year)}</b></span>` : ""}${D.sun && D.sun.rise ? `<span class="gachip" style="--c:#fbbf24"><i></i>Sonne <b>${D.sun.rise}–${D.sun.set}</b></span>` : ""}</div>` : `<div class="gachips">${GA_CHIPS.map(([l, v, c]) => `<span class="gachip" style="--c:${c}"><i></i>${l} <b>${v}</b></span>`).join("")}</div>`;
    let cards;
    if (real) {
      cards = zs.map((z) => {
        const run = z.running, pr = run && z.total_s ? Math.round(((z.total_s - z.left_s) / z.total_s) * 100) : 0;
        const bad = !z.state || z.state === "unavailable" || z.state === "unknown";
        const c = run ? "#4ade80" : bad ? "#f87171" : z.queued ? "#fbbf24" : "#94a3b8", st = run ? (z.test ? "Test läuft" : "läuft") : bad ? "nicht erreichbar" : z.queued ? "wartet" : "bereit";
        const kind = (D.kinds[z.kind] || {}).name || z.kind;
        const sx = z.soil ? this._hass.states[z.soil] : null, sv = sx ? parseFloat(sx.state) : NaN;
        const soil = z.soil ? `<div class="gazf"><span>Bodenfeuchte</span><b>${Number.isFinite(sv) ? Math.round(sv) + " %" : "kein Wert"}</b></div>` : "";
        const act = !adm ? "" : run
          ? `<div class="gazact"><button class="btn2" data-act="gaxstop" data-z="${esc(z.id)}"${this._gaBusy ? " disabled" : ""}>Stopp</button></div>`
          : `<div class="gazact"><select data-f="gaxmin" data-z="${esc(z.id)}" aria-label="Dauer">${this._gaOpts(z)}</select><button class="btn2 pri" data-act="gaxstart" data-z="${esc(z.id)}"${this._gaBusy || bad ? " disabled" : ""}>Wässern</button><button class="btn2" data-act="gaxtest" data-z="${esc(z.id)}"${this._gaBusy || bad ? " disabled" : ""} title="Ventil 10 Sekunden öffnen">Test</button></div>`;
        const inf = this._gaZInf(z);
        return `<div class="gazc gazc2" style="--c:${inf.c}"><div class="gazh">${this._gaRingMini(z)}<div class="gazht"><b>${esc(z.name)}</b><span class="mut sm">${esc(inf.sub)}</span></div><span class="gazs">${st}</span></div>
          <div class="gazm">${esc(kind)} · ${run ? "noch " + this._gaFmt(z.left_s) : "max. " + z.max_min + " min"}</div>
          <div class="gazb" role="progressbar" aria-valuenow="${pr}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt"><i style="width:${pr}%"></i></div>${soil}${act}</div>`;
      }).join("");
    } else {
      cards = GA_ZONES.map(([n, a, st, tx, c, pr, mo]) => `<div class="gazc" style="--c:${c}"><div class="gazh"><i class="gazd"></i><b>${esc(n)}</b><span class="gazs">${esc(st)}</span></div>
        <div class="gazm">${esc(a)} · ${esc(tx)}</div><div class="gazb" role="progressbar" aria-valuenow="${pr}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt"><i style="width:${pr}%"></i></div>
        <div class="gazf"><span>Bodenfeuchte</span><b>${mo} %</b></div></div>`).join("");
    }
    const pu = D && D.pause_until && D.pause_until > D.now ? D.pause_until : 0;
    const hint = real ? "" : `<div class="gasoon" style="margin-top:12px">${ic("info", 20)}<div>${!D ? "Lade …" : D.off ? "Der Garten ist gerade nicht erreichbar. Gezeigt werden Beispielwerte." : "Das sind Beispielwerte. Lege unter <b>Anlage › Zonen</b> deine erste Zone an, dann kannst du von Hand wässern."}</div></div>`;
    const log = real && D.log && D.log.length ? `<h3 style="margin:14px 0 6px;font-size:.9rem">Verlauf</h3><div class="galog">${D.log.slice(0, 8).map((e) => `<div><span>${new Date(e.t * 1000).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span><b>${esc(e.name)}</b><span>${e.min ? e.min + " min" : ""}${e.l ? " · " + Math.round(e.l) + " l" : ""}${e.sp ? " · " + Math.round(e.sp) + " l gespart" : ""}${e.c ? " · " + this._gaEur(e.c) : ""}${e.kwh ? " · " + e.kwh + " kWh" : ""}</span><em>${esc(e.src ? e.src + ": " : "")}${esc(e.why)}</em></div>`).join("")}</div>` : "";
    const btns = real && adm ? `<div class="gabtns"><button class="btn2" data-act="gaxpause" data-h="${pu ? 0 : 24}"${this._gaBusy ? " disabled" : ""}>${pu ? "Pause beenden" : "Pause 24 h"}</button>${pu ? `<span class="mut sm">Pause bis ${new Date(pu * 1000).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })}. Sie gilt für den Zeitplan, Handläufe gehen weiter.</span>` : ""}</div>` : "";
    const mb = D && D.melder_block ? `<div class="gasoon" style="margin:8px 0;border-color:#f87171">${ic("info", 20)}<div><b>Gesperrt: ${esc(D.melder_block)}.</b><br><span class="mut">Alle Ventile sind zu. Zeitplan und Handläufe laufen wieder, sobald der Melder trocken ist.</span></div></div>` : "";
    return `<div class="card"><h2>${ic("drop", 18)}Jetzt im Garten${real ? "" : ` <span class="gasmr">Beispielwerte</span>`}</h2>${mb}${D && D.winter && D.winter.active ? `<div class="gachips" style="margin:0 0 8px"><span class="gachip" style="--c:#60a5fa"><i></i>Winterpause: der Zeitplan ruht</span></div>` : ""}${chips}<div class="gazg">${cards}</div>${btns}${hint}${log}</div>`;
  }
  /* Reiter „Zonen“: anlegen, bearbeiten, löschen */
  _gaZones() {
    const D = this._gaD, zs = D ? D.zones || [] : [], adm = this._admin(), F = this._gaF;
    if (!adm) return `<div class="card"><h2>${ic("drop", 18)}Zonen</h2><div class="mut">Zonen verwalten können nur Admins.</div></div>`;
    const kinds = D && D.kinds ? D.kinds : {};
    const rows = zs.map((z) => `<div class="gazrow">${this._gaRingMini(z)}<div class="gazrt"><b>${esc(z.name)}</b><span class="mut sm">${esc(this._gaZInf(z).sub)} · ${esc((kinds[z.kind] || {}).name || z.kind)} · ${esc(z.entity)} · max. ${z.max_min} min${z.area ? " · " + z.area + " m²" : ""}</span></div>
      ${this._gaDel === z.id ? `<div class="gazrb"><span class="mut sm">Wirklich löschen?</span><button class="btn2" data-act="gaxdelok" data-z="${esc(z.id)}">Ja, löschen</button><button class="btn2" data-act="gaxdelno">Nein</button></div>`
        : `<div class="gazrb"><button class="btn2" data-act="gaxedit" data-z="${esc(z.id)}">Bearbeiten</button><button class="btn2" data-act="gaxdel" data-z="${esc(z.id)}">Löschen</button></div>`}</div>`).join("");
    let form = "";
    if (F) {
      const used = new Set(zs.filter((z) => z.id !== F.id).map((z) => z.entity));
      const ents = Object.keys(this._hass.states).filter((e) => /^(switch|valve|input_boolean)\./.test(e) && !used.has(e)).sort();
      const nm = (e) => { const x = this._hass.states[e]; return (x && x.attributes && x.attributes.friendly_name) || e; };
      const ko = Object.keys(kinds).map((k) => `<option value="${k}"${F.kind === k ? " selected" : ""}>${esc(kinds[k].name)}</option>`).join("");
      const sensors = Object.keys(this._hass.states).filter((e) => e.startsWith("sensor.")).sort();
      const so = `<option value="">Sensor wählen …</option>` + sensors.map((e) => `<option value="${esc(e)}"${F.sensor === e ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
      const bo = `<option value="">kein Sensor</option>` + sensors.map((e) => `<option value="${esc(e)}"${F.soil === e ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
      const lo = `<option value="">kein Sensor</option>` + sensors.map((e) => `<option value="${esc(e)}"${F.level === e ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
      const eo = `<option value="">Ventil wählen …</option>` + ents.map((e) => `<option value="${esc(e)}"${F.entity === e ? " selected" : ""}>${esc(nm(e))} (${esc(e)})</option>`).join("");
      form = `<div class="card gazform"><h2>${F.id ? "Zone bearbeiten" : "Neue Zone"}</h2>
        <label>Name<input data-f="gaxname" type="text" maxlength="40" value="${esc(F.name)}" placeholder="z. B. Rasen vorn"></label>
        <label>Art<select data-f="gaxkind">${ko}</select></label>
        <label>Ventil (Schalter)<select data-f="gaxent">${eo}</select></label>
        <label>Max. Laufzeit in Minuten<input data-f="gaxmax" type="number" min="1" max="120" value="${esc(String(F.max_min))}"></label>
        <label>Wassermenge messen mit<select data-f="gaxsrc"><option value="est"${F.src === "est" ? " selected" : ""}>Schätzwert (Liter pro Minute)</option><option value="meter"${F.src === "meter" ? " selected" : ""}>Wasserzähler (Zählerstand)</option><option value="flow"${F.src === "flow" ? " selected" : ""}>Durchfluss-Sensor (l/min)</option></select></label>
        ${F.src === "est" ? `<label>Liter pro Minute<input data-f="gaxlpm" type="number" min="0.1" max="200" step="0.1" value="${esc(String(F.lpm))}"></label>` : `<label>Sensor<select data-f="gaxsens">${so}</select></label><label>Ersatzwert ohne Messung (l/min)<input data-f="gaxlpm" type="number" min="0.1" max="200" step="0.1" value="${esc(String(F.lpm))}"></label>`}
        <label>Fläche in m² (optional)<input data-f="gaxarea" type="number" min="0" max="5000" value="${esc(String(F.area))}"></label>
        <label>Bodenfeuchte-Sensor (optional)<select data-f="gaxsoil">${bo}</select></label>
        ${F.soil ? `<label>Nicht wässern ab (Prozent)<input data-f="gaxsmax" type="number" min="1" max="100" value="${esc(String(F.soil_max))}"></label><label>Sofort wässern unter (Prozent, dann zählt Regen nicht)<input data-f="gaxsmin" type="number" min="0" max="99" value="${esc(String(F.soil_min))}"></label>` : ""}
        <label>Füllstand-Sensor (Pool, Zisterne; optional)<select data-f="gaxlv">${lo}</select></label>
        ${F.level ? `<label>Nachfüllen, wenn der Füllstand unter … liegt<input data-f="gaxlmin" type="number" min="0" step="any" value="${esc(String(F.lv_min))}"></label><label>Stopp bei Füllstand<input data-f="gaxlmax" type="number" min="0" step="any" value="${esc(String(F.lv_max))}"></label><div class="mut sm">Gilt für Zeitplan-Läufe und Handläufe. Bei „Pool / Zisterne nachfüllen“ zählt das Wetter nicht.</div>` : ""}
        <label class="gachk"><input data-f="gaxwoff" type="checkbox"${F.wind_off ? " checked" : ""}> Wind ignorieren (z. B. Tropfschlauch, Gewächshaus)</label>
        ${F.err ? `<div class="gazerr">${esc(F.err)}</div>` : ""}
        <div class="gabtns"><button class="btn2 pri" data-act="gaxsave"${this._gaBusy ? " disabled" : ""}>Speichern</button><button class="btn2" data-act="gaxcancel">Abbrechen</button></div></div>`;
    }
    const full = D && zs.length >= D.max_zones;
    return `<div class="card"><h2>${ic("drop", 18)}Zonen</h2>${rows || `<div class="mut">Noch keine Zone. Lege deine erste Zone an: Name, Art und das Ventil, das sie schaltet.</div>`}
      ${F ? "" : `<div class="gabtns"><button class="btn2 pri" data-act="gaxnew"${full ? " disabled" : ""}>+ Zone hinzufügen</button></div>`}
      <div class="mut sm" style="margin-top:10px">Sicherheit: Jeder Lauf endet spätestens nach der Max-Laufzeit, es läuft immer nur eine Zone, und ein Ventil, das ohne Lauf offen ist, wird nach höchstens 30 Sekunden geschlossen. Beim Start von Home Assistant werden alle Ventile geschlossen.</div></div>${form}${D ? this._gaAnlage() + this._gaRegen() : ""}`;
  }
  /* Reiter „Plan“: Wochenplan je Zone, Jahreszeit-Faktor, Leck-Schutz */
  _gaDraft(z) { this._gaPl = this._gaPl || {}; if (!this._gaPl[z.id]) this._gaPl[z.id] = JSON.parse(JSON.stringify(z.plan || { on: false, days: [], starts: [], min: 15 })); return this._gaPl[z.id]; }
  _gaPlan() {
    this._gaSeen = Date.now();
    const D = this._gaD, zs = D ? D.zones || [] : [];
    if (!this._admin()) return `<div class="card"><h2>${ic("clock", 18)}Plan</h2><div class="mut">Den Zeitplan einstellen können nur Admins.</div></div>`;
    if (!zs.length) return `<div class="card"><h2>${ic("clock", 18)}Plan</h2><div class="mut">Lege zuerst im Bereich <b>Anlage › Zonen</b> eine Zone an.</div></div>`;
    const W = D.wx || {}, chk = this._gaChk;
    const wxf = (k, lab, step, mn, mx) => `<label>${lab}<input data-f="gaxwx" data-k="${k}" type="number" min="${mn}" max="${mx}" step="${step}" value="${esc(String(W[k]))}"></label>`;
    const cres = chk ? `<div class="galog" style="margin-top:8px">${chk.zones.map((r) => `<div><b>${esc(r.name)}</b><span>${r.go ? "würde wässern (" + r.min + " min)" : "würde ausfallen"}</span><em>${esc(r.why)}</em></div>`).join("")}</div><div class="mut sm" style="margin-top:6px">${chk.temp != null ? chk.temp + " °C" : "keine Temperatur"}${chk.wind != null ? ", Wind " + Math.round(chk.wind) + " km/h" : ""}${chk.soon != null ? ", Regen in " + W.soon_h + " h: " + chk.soon + " mm" : ", keine Vorhersage"}, Regen letzte 24 h: ${chk.rain24} mm${chk.note ? ". " + esc(chk.note) : ""}</div>` : "";
    const warn = `<div class="card"><h2>${ic("cloud", 18)}Wetter-Check</h2>
      <div class="mut sm" style="margin:0 0 8px">Vor jedem Zeitplan-Start prüft Modul 10 das Wetter aus Modul 9 und den Bodenfeuchte-Sensor der Zone. Handläufe und Test-Läufe werden nie blockiert. Fehlen Wetterdaten, wird trotzdem gewässert und der Verlauf vermerkt „ohne Wetter“.</div>
      <div class="gazform">${wxf("frost", "Nicht wässern unter (°C, Frost)", 0.5, -10, 15)}${wxf("wind", "Nicht wässern über (km/h, Wind)", 5, 5, 100)}
      <label class="gachk"><input data-f="gaxwxnow" type="checkbox"${W.rain_now ? " checked" : ""}> Nicht wässern, wenn es gerade regnet</label>
      ${wxf("rain_soon", "Nicht wässern bei Regen über (mm) in den nächsten …", 0.5, 0, 50)}${wxf("soon_h", "… Stunden", 1, 1, 24)}${wxf("rain_24", "Nicht wässern, wenn in den letzten 24 h mehr fiel als (mm)", 0.5, 0, 100)}
      <label class="gachk"><input data-f="gaxevap" type="checkbox"${D.evap ? " checked" : ""}> Verdunstung: Dauer nach der Höchsttemperatur der letzten 3 Tage (statt festem Faktor)</label></div>
      <div class="mut sm" style="margin-top:8px">${D.evap ? (D.tmax3 != null ? `Höchsttemperatur im Mittel ${D.tmax3} °C.` : "Noch keine Temperaturen gesammelt, bis dahin gilt der feste Faktor.") + " Bis 15 °C: 60 %, bis 22 °C: 90 %, bis 28 °C: 110 %, bis 33 °C: 130 %, darüber 150 %." : "Der feste Jahreszeit-Faktor gilt."} Höchsttemperatur und Regen der letzten Tage kommen aus den Tageswerten von Modul 9. Zusätzlich zählt Modul 10 den Regen stundenweise selbst mit und speichert ihn, auch über Neustarts. Regen, der fällt, während Home Assistant aus ist, kann nicht gezählt werden.</div>
      <div class="gabtns"><button class="btn2" data-act="gaxcheck"${this._gaBusy ? " disabled" : ""}>Jetzt prüfen</button></div>${cres}</div>`;
    const g = `<div class="card"><h2>${ic("clock", 18)}Zeitplan</h2>
      <div class="gazform"><label>Jahreszeit-Faktor in Prozent (Dauer × Faktor, höchstens die Max-Laufzeit${D.evap ? "; gerade ersetzt durch die Verdunstung" : ""})<input data-f="gaxfac" type="number" min="30" max="200" step="10" value="${D.factor}"></label>
      <label class="gachk"><input data-f="gaxleak" type="checkbox"${D.leak ? " checked" : ""}> Leck-Schutz: Wassermenge ohne Lauf melden und Ventile schließen (nur mit Zähler oder Durchfluss-Sensor)</label></div>
      <div class="mut sm" style="margin-top:8px">${D.sun && D.sun.rise ? `Sonnenaufgang ${D.sun.rise}, Sonnenuntergang ${D.sun.set} (aus sun.sun, auf etwa 2 Minuten genau).` : "Der Sonnenstand (sun.sun) ist nicht verfügbar. Startzeiten nach Sonne laufen dann nicht."}</div></div>`;
    const DN = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    const cards = zs.map((z) => {
      const d = this._gaDraft(z), zid = esc(z.id);
      const days = DN.map((n, i) => `<button class="gadayb${d.days.includes(i) ? " on" : ""}" data-act="gaxpday" data-z="${zid}" data-d="${i}" aria-pressed="${d.days.includes(i)}">${n}</button>`).join("");
      const starts = d.starts.map((st, i) => `<div class="gast3"><select data-f="gaxpmode" data-z="${zid}" data-i="${i}" aria-label="Startart"><option value="time"${st.mode === "time" ? " selected" : ""}>Uhrzeit</option><option value="sunrise"${st.mode === "sunrise" ? " selected" : ""}>Nach Sonnenaufgang</option><option value="sunset"${st.mode === "sunset" ? " selected" : ""}>Nach Sonnenuntergang</option><option value="pv"${st.mode === "pv" ? " selected" : ""}>Bei PV-Überschuss</option></select>
        ${st.mode === "pv" ? `<input data-f="gaxpt" data-z="${zid}" data-i="${i}" type="time" value="${esc(st.t)}" aria-label="Fenster ab"><span class="mut sm">bis</span><input data-f="gaxpt2" data-z="${zid}" data-i="${i}" type="time" value="${esc(st.t2 || "17:00")}" aria-label="Fenster bis"><input data-f="gaxpwatt" data-z="${zid}" data-i="${i}" type="number" min="50" max="10000" step="50" value="${st.watt || 400}" aria-label="Überschuss mindestens (Watt)" title="Überschuss mindestens (Watt)"><span class="mut sm">W</span><select data-f="gaxppick" data-z="${zid}" data-i="${i}" aria-label="Startzeit wählen"><option value="surplus"${(st.pick || "surplus") === "surplus" ? " selected" : ""}>Start, sobald der Überschuss reicht</option><option value="sun"${st.pick === "sun" ? " selected" : ""}>Start zur sonnigsten Stunde (Prognose)</option></select><select data-f="gaxpfb" data-z="${zid}" data-i="${i}" aria-label="Bei zu wenig Überschuss"><option value="skip"${(st.fb || "skip") === "skip" ? " selected" : ""}>Zu wenig Überschuss: ausfallen</option><option value="grid"${st.fb === "grid" ? " selected" : ""}>Zu wenig Überschuss: mit Netzstrom laufen</option></select>` : st.mode === "time" ? `<input data-f="gaxpt" data-z="${zid}" data-i="${i}" type="time" value="${esc(st.t)}">` : `<input data-f="gaxpoff" data-z="${zid}" data-i="${i}" type="number" min="-180" max="180" value="${st.off}" aria-label="Minuten Versatz"><span class="mut sm">min</span>`}
        ${st.mode === "pv" ? "" : `<select data-f="gaxpflex" data-z="${zid}" data-i="${i}" aria-label="Spielraum für günstigen Strom" title="Bei dynamischem Strompreis später starten, wenn es günstiger wird">${(D.flex_opts || [0]).map((x) => `<option value="${x}"${(st.flex || 0) === x ? " selected" : ""}>${x ? "bis +" + x + " min günstiger" : "genau zur Zeit"}</option>`).join("")}</select>`}
        <button class="btn2" data-act="gaxpdel" data-z="${zid}" data-i="${i}" aria-label="Startzeit entfernen">✕</button></div>`).join("");
      const inf = this._gaZInf(z);
      return `<div class="card gazform gapz" style="--c:${inf.c}"><div class="gapzh">${this._gaRingMini(z)}<div><h2 style="margin:0">${esc(z.name)}</h2><span class="mut sm">${esc(inf.sub)}</span></div></div>
        <label class="gachk"><input data-f="gaxpon" data-z="${zid}" type="checkbox"${d.on ? " checked" : ""}> Zeitplan an</label>
        <div class="gadays">${days}</div>${starts}
        <div class="gabtns"><button class="btn2" data-act="gaxpadd" data-z="${zid}"${d.starts.length >= 3 ? " disabled" : ""}>+ Startzeit</button></div>
        <label>Dauer in Minuten (Max-Laufzeit ${z.max_min})<input data-f="gaxpmin" data-z="${zid}" type="number" min="1" max="120" value="${d.min}"></label>
        <div class="gabtns"><button class="btn2 pri" data-act="gaxpsave" data-z="${zid}"${this._gaBusy ? " disabled" : ""}>Speichern</button></div></div>`;
    }).join("");
    const heute = zs.map((z) => ({ z, n: this._gaKNext({ ventil: z.entity }), f: this._gaZInf(z) })).filter((x) => x.f.s === "run" || (x.n && /^Heute/.test(x.n.sub))).sort((a, b) => (a.f.s === "run" ? "0" : a.n.l).localeCompare(b.f.s === "run" ? "0" : b.n.l));
    const fahr = `<div class="card"><h2>${ic("clock", 18)}Fahrplan heute</h2>${heute.length ? heute.map((x) => `<div class="gafr">${this._gaRingMini(x.z)}<b>${esc(x.f.s === "run" ? "jetzt" : x.n.l)}</b><span>${esc(x.z.name)}</span><span class="mut sm">${esc(x.f.s === "run" ? x.f.sub : "geplant")}</span></div>`).join("") : `<div class="mut">Heute steht kein Start mehr an.</div>`}</div>`;
    return `${fahr}${cards}${warn}${g}`;
  }
  _gaChange(t) {
    if (this._gaGrChange(t)) return true;
    if (this._gaSlChange(t)) return true;
    if (this._gaHyChange(t)) return true;
    if (this._gaRgChange(t)) return true;
    if (this._gaKlChange(t)) return true;
    if (this._gaDgChange(t)) return true;
    if (this._gaPaChange(t)) return true;
    if (this._gaEpChange(t)) return true;
    if (this._gaEtChange(t)) return true;
    if (this._gaBdChange(t)) return true;
    const f = t.dataset.f;
    if (f === "gaxfac") { this._gaCall("garten_opts", { factor: parseInt(t.value, 10) || 0 }, "Faktor gespeichert"); return true; }
    if (f === "gaxevap") { this._gaCall("garten_opts", { evap: !!t.checked }, t.checked ? "Verdunstungsfaktor an" : "Fester Faktor"); return true; }
    if (f === "gaxwxnow" || f === "gaxwx") {
      const wx = { ...((this._gaD || {}).wx || {}) };
      if (f === "gaxwxnow") wx.rain_now = !!t.checked; else wx[t.dataset.k] = parseFloat(t.value);
      this._gaCall("garten_opts", { wx }, "Wetter-Grenzwerte gespeichert"); return true;
    }
    if (f === "gaxleak") { this._gaCall("garten_opts", { leak: !!t.checked }, t.checked ? "Leck-Schutz an" : "Leck-Schutz aus"); return true; }
    if (f && f.startsWith("gaxp")) {
      const z = ((this._gaD || {}).zones || []).find((x) => x.id === t.dataset.z); if (!z) return false;
      const d = this._gaDraft(z), i = +t.dataset.i;
      if (f === "gaxpon") d.on = !!t.checked;
      else if (f === "gaxpmin") d.min = parseInt(t.value, 10) || 0;
      else if (f === "gaxpmode" && d.starts[i]) { d.starts[i].mode = t.value; if (t.value === "pv") { d.starts[i].t = "10:00"; d.starts[i].t2 = "17:00"; d.starts[i].watt = 400; d.starts[i].fb = "skip"; d.starts[i].pick = "surplus"; d.starts[i].flex = 0; } this._render(); }
      else if (f === "gaxpt2" && d.starts[i]) d.starts[i].t2 = t.value;
      else if (f === "gaxpwatt" && d.starts[i]) d.starts[i].watt = parseInt(t.value, 10) || 400;
      else if (f === "gaxpfb" && d.starts[i]) d.starts[i].fb = t.value;
      else if (f === "gaxppick" && d.starts[i]) d.starts[i].pick = t.value;
      else if (f === "gaxpt" && d.starts[i]) d.starts[i].t = t.value;
      else if (f === "gaxpoff" && d.starts[i]) d.starts[i].off = parseInt(t.value, 10) || 0;
      else if (f === "gaxpflex" && d.starts[i]) d.starts[i].flex = parseInt(t.value, 10) || 0;
      return true;
    }
    if (f.startsWith("gaxk") && this._gaKChange(f, t)) return true;
    if (f.startsWith("gaxq") && this._gaMapChange(f, t)) return true;
    if (f.startsWith("gaxan") && this._gaAnChange(f, t)) return true;
    if (f.startsWith("gaxlb") && this._gaLabChange(f, t)) return true;
    if (f.startsWith("gaxpr") && this._gaPrfChange(f, t)) return true;
    if (f === "gaxmin") { this._gaMin = { ...(this._gaMin || {}), [t.dataset.z]: +t.value }; return true; }
    const F = this._gaF; if (!F) return false;
    if (f === "gaxname") { F.name = t.value; return true; }
    if (f === "gaxmax") { F.max_min = t.value; return true; }
    if (f === "gaxarea") { F.area = t.value; return true; }
    if (f === "gaxsrc") { F.src = t.value; this._render(); return true; }
    if (f === "gaxlpm") { F.lpm = t.value; F.touchedLpm = true; return true; }
    if (f === "gaxsens") { F.sensor = t.value; return true; }
    if (f === "gaxkind") { const k = (this._gaD.kinds || {})[t.value]; F.kind = t.value; if (k && !F.touchedMax) F.max_min = k.max_min; if (k && !F.touchedLpm) F.lpm = k.lpm; this._render(); return true; }
    if (f === "gaxent") { F.entity = t.value; return true; }
    if (f === "gaxsoil") { F.soil = t.value; this._render(); return true; }
    if (f === "gaxsmax") { F.soil_max = t.value; return true; }
    if (f === "gaxsmin") { F.soil_min = t.value; return true; }
    if (f === "gaxwoff") { F.wind_off = !!t.checked; return true; }
    if (f === "gaxlv") { F.level = t.value; this._render(); return true; }
    if (f === "gaxlmin") { F.lv_min = t.value; return true; }
    if (f === "gaxlmax") { F.lv_max = t.value; return true; }
    return false;
  }
  /* Kopf im Hofkarten-Stil: Name, Lage des Gartens und Chips mit dem aktuellen Zustand */
  _gaHead() {
    const D = this._gaD || {}, zs = D.zones || [], runs = zs.filter((z) => z.running).length, wait = zs.filter((z) => z.queued).length;
    const g2 = this._g2 && this._g2.garten, g = g2 && (g2.elemente || []).length ? g2 : null;
    const sub = g ? `${g.garten.breite} × ${g.garten.tiefe} m · ${(g.elemente || []).length} Elemente · ${(g.zonen || []).length} Zonen` : "Dein Garten, deine Zonen, dein Wasser";
    const chip = (c, txt) => `<span class="gahc" style="--c:${c}"><i></i>${txt}</span>`;
    const chips = this._gaD ? [chip(runs ? "#38bdf8" : "#4ade80", runs ? `${runs} Zone${runs > 1 ? "n" : ""} läuft` : "Alles ruhig"), wait ? chip("#f59e0b", `${wait} wartet`) : "", D.pause_until && D.pause_until > D.now ? chip("#f59e0b", "Pause") : "", D.winter && D.winter.active ? chip("#93c5fd", "Winterpause") : "", D.liters && D.liters.today ? chip("#a78bfa", `Heute ${Math.round(D.liters.today)} l`) : ""].join("") : "";
    return `<div class="gahead"><div><b>Garten &amp; Bewässerung</b><span class="mut sm">${esc(sub)}</span></div><div class="gahchips">${chips}</div></div>`;
  }
  _gaPage() {
    const t = this._gaTab();
    const grp = this._gaGrp(t), subs = GA_SUB[grp];
    this._gaWxLoad();
    const W = this._gaWx || {}, sai = { fruehling: "Frühling", sommer: "Sommer", herbst: "Herbst", winter: "Winter" }[this._g2 && this._g2.garten ? this._gaKSaison(this._g2.garten) : ""] || "";
    const wx = [sai, typeof W.temp === "number" ? String(Math.round(W.temp * 10) / 10).replace(".", ",") + " °C" : "", typeof W.rain24 === "number" ? (W.rain24 > 0 ? String(Math.round(W.rain24 * 10) / 10).replace(".", ",") + " mm Regen" : "kein Regen") : ""].filter(Boolean).join(" · ");
    const tabs = `<div class="gatbar"><span class="gatpill">Garten</span><div class="sftabs gatabs" role="tablist">${GA_TABS.map(([k, l]) => `<button class="${k === grp ? "on" : ""}" role="tab" aria-selected="${k === grp}" data-act="gaxtab" data-k="${k}">${l}</button>`).join("")}</div>${wx ? `<span class="gatwx">${esc(wx)}</span>` : ""}</div>${subs ? `<div class="gasub" role="tablist" aria-label="${esc((GA_TABS.find((x) => x[0] === grp) || [])[1] || "")}">${subs.map(([k, l]) => `<button class="${k === t ? "on" : ""}" role="tab" aria-selected="${k === t}" data-act="gaxtab" data-k="${k}">${l}</button>`).join("")}</div>` : ""}`;
    let body = "";
    if (!this._gaD && !this._gaBusyL) this._gaLoad();
    if (t === "jt") body = this._gaNow();
    else if (t === "zo") body = this._gaZones();
    else if (t === "pl") body = this._gaPlan();
    else if (t === "ab") body = this._gaAbr();
    else if (t === "lb") body = this._gaLab();
    else if (t === "hl") body = this._gaHelp();
    else if (t === "pr") body = this._gaPrf();
    else if (t === "gp") body = this._gaMap();
    else if (t === "km") body = this._gaKarte();
    else if (t === "an") body = this._gaAnbau();
    else if (t === "bk") body = this._gaBauen();
    else if (t === "vg") body = this._gaVerlegen();
    else if (t === "sl") body = this._gaStueck();
    else if (t === "lp") body = this._gaPass();
    else if (t === "dr") body = this._gaDruck();
    else if (t === "fs") body = this._gaFehler();
    else if (t === "pp") body = this._gaPflanzplan();
    else if (t === "gk") body = this._gaKlima();
    else if (t === "dg") body = this._gaDuenger();
    else if (t === "pa") body = this._gaParallel();
    else if (t === "ep") body = this._gaEigene();
    else if (t === "et") body = this._gaErnte();
    else if (t === "er") body = this._gaErinn();
    else if (t === "wf") body = this._gaWinterfest();
    else if (t === "vl") body = this._gaVerlauf();
    return `${this._gaGross()}${this._gaHead()}${tabs}<div style="display:grid;gap:12px">${body}</div>
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>Beta (0.45)</b><br><span class="mut">Modul 10 wird neu gebaut. Die Karte, Bauen und Anbau sind neu, Anlage, Zeitplan, Verlauf und Einstellungen arbeiten noch mit der bisherigen Steuerung. Die Bewässerung läuft unverändert weiter.</span></div></div>`;
  }
  _gaAct(a, b) {
    if (a.startsWith("gaxq")) { this._gaMapAct(a, b); return; }
    if (a.startsWith("gaxk")) { this._gaKAct(a, b); return; }
    if (a.startsWith("gaxg")) { this._gaGrAct(a, b); return; }
    if (a.startsWith("gaxsl") || a === "gaxlppdf") { this._gaSlAct(a, b); return; }
    if (a.startsWith("gaxhy")) { this._gaHyAct(a, b); return; }
    if (a.startsWith("gaxrg")) { this._gaRgAct(a, b); return; }
    if (a === "gaxuzstart") { this._gaUzAct(a, b); return; }
    if (a === "gaxppuse") { this._gaPpAct(a, b); return; }
    if (a.startsWith("gaxwk")) { this._gaKlAct(a, b); return; }
    if (a.startsWith("gaxdg")) { this._gaDgAct(a, b); return; }
    if (a.startsWith("gaxprl")) { this._gaPaAct(a); return; }
    if (a.startsWith("gaxep")) { this._gaEpAct(a, b); return; }
    if (a.startsWith("gaxet")) { this._gaEtAct(a, b); return; }
    if (a === "gaxffjahr") { if (this._admin()) this._gaFfAbschluss(); return; }
    if (a === "gaxffdel") { if (this._admin()) this._gaFfDel(b.dataset.e, b.dataset.j); return; }
    if (a.startsWith("gaxwf")) { this._gaWfAct(a, b); return; }
    if (a === "gaxansave" || a === "gaxanfilter" || a === "gaxanremind" || a === "gaxanaltest") { this._gaAnAct(a); return; }
    if (a.startsWith("gaxab") || a.startsWith("gaxlb")) { this._gaAbAct(a, b); return; }
    if (a.startsWith("gaxpr")) { this._gaPrfAct(a, b); return; }
    if (a === "gaxtab") { this._gaT = b.dataset.k; if ((this._gaT === "km" || this._gaT === "bk") && this._g2) { this._hass.callWS({ type: "fenster_heizung/garten2_get" }).then((r) => { this._g2 = r; this._render(); }).catch(() => {}); } try { localStorage.setItem("fh_ga_tab", this._gaT); } catch (_) { /* privater Modus */ } this._render(); }
    else if (a === "gaxnew") { this._gaF = { id: "", name: "", kind: "lawn", entity: "", max_min: 30, area: "", src: "est", lpm: 8, sensor: "", soil: "", soil_max: 60, soil_min: 25, wind_off: false, level: "", lv_min: 40, lv_max: 80, err: "" }; this._render(); }
    else if (a === "gaxedit") { const z = ((this._gaD || {}).zones || []).find((x) => x.id === b.dataset.z); if (z) { this._gaF = { id: z.id, name: z.name, kind: z.kind, entity: z.entity, max_min: z.max_min, area: z.area || "", src: z.src || "est", lpm: z.lpm || 8, sensor: z.sensor || "", soil: z.soil || "", soil_max: z.soil_max || 60, soil_min: z.soil_min != null ? z.soil_min : 25, wind_off: !!z.wind_off, level: z.level || "", lv_min: z.lv_min != null ? z.lv_min : 40, lv_max: z.lv_max != null ? z.lv_max : 80, err: "", touchedMax: true, touchedLpm: true }; this._render(); } }
    else if (a === "gaxcancel") { this._gaF = null; this._render(); }
    else if (a === "gaxsave") {
      const F = this._gaF; if (!F) return;
      const zone = { name: F.name, kind: F.kind, entity: F.entity, max_min: parseInt(F.max_min, 10) || 0, area: parseFloat(F.area) || 0, src: F.src, lpm: parseFloat(F.lpm) || 0, sensor: F.sensor, soil: F.soil, soil_max: parseInt(F.soil_max, 10) || 60, soil_min: parseInt(F.soil_min, 10) || 0, wind_off: !!F.wind_off, level: F.level || "", lv_min: parseFloat(F.lv_min) || 0, lv_max: parseFloat(F.lv_max) || 0 };
      this._gaCall(F.id ? "garten_update" : "garten_add", F.id ? { zid: F.id, zone } : { zone }, "Zone gespeichert");
    }
    else if (a === "gaxdel") { this._gaDel = b.dataset.z; this._render(); }
    else if (a === "gaxdelno") { this._gaDel = null; this._render(); }
    else if (a === "gaxdelok") { const z = b.dataset.z; this._gaDel = null; this._gaCall("garten_remove", { zid: z }, "Zone gelöscht"); }
    else if (a === "gaxstart") { const z = b.dataset.z, zz = (this._gaD.zones || []).find((x) => x.id === z), m = (this._gaMin || {})[z] || Math.min(10, zz ? zz.max_min : 10); this._gaCall("garten_start", { zid: z, minutes: m }, (r) => `Läuft: ${r.minutes} Minuten`); }
    else if (a === "gaxstop") { this._gaCall("garten_stop", { zid: b.dataset.z }, "Gestoppt"); }
    else if (a === "gaxmore") { this._gaCall("garten_more", { zid: b.dataset.z, min: 10 }, "10 Minuten länger"); }
    else if (a === "gaxtest") { this._gaCall("garten_test", { zid: b.dataset.z }, (r) => `Test läuft 10 Sekunden, Ventil meldete nach ${r.reaction_s} s`); }
    else if (a === "gaxpause") { this._gaCall("garten_pause", { hours: +b.dataset.h }, +b.dataset.h ? "Pause für 24 Stunden" : "Pause beendet"); }
    else if (a === "gaxpday" || a === "gaxpadd" || a === "gaxpdel") {
      const z = ((this._gaD || {}).zones || []).find((x) => x.id === b.dataset.z); if (!z) return;
      const d = this._gaDraft(z);
      if (a === "gaxpday") { const k = +b.dataset.d; d.days = d.days.includes(k) ? d.days.filter((x) => x !== k) : [...d.days, k].sort(); }
      else if (a === "gaxpadd") { if (d.starts.length < 3) d.starts.push({ mode: "time", t: "06:00", off: 0, flex: 0 }); }
      else d.starts.splice(+b.dataset.i, 1);
      this._render();
    }
    else if (a === "gaxpsave") { const z = b.dataset.z, d = this._gaDraft({ id: z }); this._gaCall("garten_plan", { zid: z, plan: d }, "Zeitplan gespeichert").then((ok) => { if (ok && this._gaPl) delete this._gaPl[z]; }); }
    else if (a === "gaxcheck") { this._gaCall("garten_check", {}, (res) => { this._gaChk = res; return "Geprüft, es wurde nichts geschaltet"; }); }
  }
