  /* Modul 8 · Unterwegs geladen: eigene Einträge ohne Auto-Integration (Vorschau) */
  _wbAwD() {
    if (!this._wbAwayD) { this._wbAwayD = { home: 30, rows: [], loaded: false }; this._wbAwLoad(); }
    return this._wbAwayD;
  }
  /* Einträge liegen in Home Assistant; ältere, nur im Browser gespeicherte Einträge werden einmal übernommen */
  _wbAwLoad() {
    if (this._wbAwBusy || !this._hass) return;
    this._wbAwBusy = true;
    this._hass.callWS({ type: "fenster_heizung/away_get" }).then((r) => {
      let d = r && r.ok ? { home: r.home, rows: r.rows || [] } : null, old = null;
      try { old = JSON.parse(localStorage.getItem("fh_away") || "null"); } catch (_) { /* kein Speicher */ }
      if (d && !d.rows.length && old && Array.isArray(old.rows) && old.rows.length && this._admin()) { d = { home: old.home || d.home, rows: old.rows }; this._wbAwayD = { ...d, loaded: true }; this._wbAwSave(true); }
      else if (d) this._wbAwayD = { ...d, loaded: true };
    }).catch(() => { /* Server nicht erreichbar: leer lassen */ }).finally(() => { this._wbAwBusy = false; this._render(); });
  }
  _wbAwSave(migrate) {
    const D = this._wbAwayD;
    this._hass.callWS({ type: "fenster_heizung/away_set", data: { home: D.home, rows: D.rows } }).then((r) => {
      if (r && r.ok) { this._wbAwayD = { home: r.home, rows: r.rows, loaded: true }; if (migrate) { try { localStorage.removeItem("fh_away"); } catch (_) { /* kein Speicher */ } } this._render(); }
    }).catch(() => { this._toast("Eintrag konnte nicht gespeichert werden"); this._wbAwayD = null; this._render(); });
  }
  _wbAwEur(v) { return `${num(v, 2)} €`; }
  _wbAwaySec() { return `<h3 class="awh">${ic("car", 18)} Ladung unterwegs eintragen <small class="mut">zählt in der Ladestatistik mit</small></h3>${this._wbAwayPage(true)}`; }
  /* Eigene Einträge in die Ladestatistik einrechnen: Tage und Ladungen als Kopie, die Serverdaten bleiben unverändert.
     sdays: jede Ladung zählt am Starttag, damit Kacheln, Balken, Karten und Liste dieselbe Summe zeigen */
  _wbAwMerge(D) {
    const rows = this._wbAwD().rows, days = (D.sdays || D.days || []).map((r) => ({ ...r, veh: { ...(r.veh || {}) } })), idx = {};
    days.forEach((r) => { idx[r.d] = r; });
    rows.forEach((w) => {
      const r = idx[w.d] || (idx[w.d] = (days.push({ d: w.d, pv: 0, grid: 0, cost: 0, full: 0, km: 0, veh: {} }), days[days.length - 1]));
      r.aw = (r.aw || 0) + w.kwh; r.cost += w.eur; r.full = (r.full || 0) + w.eur; r.km = (r.km || 0) + (w.km || 0);
      const v = r.veh["Unterwegs"] || (r.veh["Unterwegs"] = { kwh: 0, cost: 0, km: 0 }); v.kwh += w.kwh; v.cost += w.eur; v.km += w.km || 0;
    });
    const sessions = (D.sessions || []).concat(rows.map((w) => ({ start: w.d + "T12:00:00", kwh: w.kwh, pv: 0, cost: w.eur, veh: "Unterwegs", note: w.o, src: "away", card: "" })));
    sessions.sort((a, b) => String(b.start).localeCompare(String(a.start)));
    return { ...D, days, sessions };
  }
  _wbAwayPage(compact) {
    const D = this._wbAwD(), adm = this._admin(), now = new Date(), ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const rows = D.rows.slice().sort((a, b) => b.d.localeCompare(a.d)), mon = rows.filter((r) => r.d.startsWith(ym));
    const sum = (L) => ({ kwh: L.reduce((s, r) => s + r.kwh, 0), eur: L.reduce((s, r) => s + r.eur, 0) });
    const M = sum(mon), A = sum(rows), home = (M.kwh * D.home) / 100, diff = M.eur - home;
    const dm = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }); } catch (_) { return d; } };
    const tile = (t, v, sub, c = "") => `<div class="luroom"><span class="mut lt">${t}</span><span class="lv" ${c}>${v}</span><span class="mut">${sub}</span></div>`;
    const tiles = `<div class="lugrid">${tile("Unterwegs geladen", `${num(M.kwh, 1)} kWh`, `in diesem Monat · ${mon.length} ${mon.length === 1 ? "Mal" : "Mal"}`)}${tile("Kosten", this._wbAwEur(M.eur), M.kwh ? `Ø ${num((M.eur / M.kwh) * 100, 0)} ct/kWh` : "noch nichts eingetragen")}${tile("Zu Hause wäre es günstiger um", M.kwh ? this._wbAwEur(Math.max(0, diff)) : "–", M.kwh ? `bei ${num(D.home, 0)} ct/kWh daheim` : "Dein Strompreis daheim unten eintragbar", diff > 0.005 ? `style="color:#fbbf24"` : "")}</div>`;
    const v0 = this._evVeh && this._evVeh(), SD = (this._wbStD && this._wbStD.data) || {}, last = v0 ? (SD.odoset || {})[v0.id] : null;
    const odoField = v0 && !(v0.ent || {}).odo ? `<label class="awf"><span class="mut">Kilometerstand (optional)</span><input id="aw-m" type="number" inputmode="numeric" step="1" min="0" placeholder="aktueller Stand am Auto" autocomplete="off"><small class="mut">${esc(v0.name)}${last ? ` · zuletzt ${num(last.km, 0)} km am ${new Date(last.d + "T12:00:00").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : " · der erste Stand ist der Startwert"}</small></label>` : v0 ? `<div class="awf mut"><small>Der Kilometerstand kommt von deinem Fahrzeug-Sensor, die gefahrenen Kilometer zählen automatisch.</small></div>` : "";
    const field = (id, lab, type, ph, extra = "") => `<label class="awf"><span class="mut">${lab}</span><input id="${id}" type="${type}" placeholder="${ph}" ${extra} autocomplete="off"></label>`;
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const ed = D.edit ? rows.find((r) => r.id === D.edit) : null, q = (x) => esc(String(x == null ? "" : x));
    const form = adm ? `<div class="card awform"><h2>${ic(ed ? "pencil" : "plus", 18)}${ed ? "Eintrag ändern" : "Ladevorgang eintragen"}</h2>
      <div class="awgrid">${field("aw-d", "Datum", "date", "", `value="${ed ? q(ed.d) : today}"`)}${field("aw-o", "Ort oder Anbieter", "text", "z. B. Autohof A7, Ionity", `maxlength="60" value="${ed ? q(ed.o) : ""}"`)}${field("aw-k", "Geladen (kWh)", "number", "z. B. 38,5", `step="0.1" min="0" value="${ed ? q(ed.kwh) : ""}"`)}${field("aw-e", "Bezahlt (€)", "number", "z. B. 17,80", `step="0.01" min="0" value="${ed ? q(ed.eur) : ""}"`)}${ed ? "" : odoField}</div>
      <div class="gbtns"><button class="btn2 pri" data-act="wbawadd">${ed ? "Änderung speichern" : "Speichern"}</button>${ed ? `<button class="btn2" data-act="wbawcancel">Abbrechen</button>` : ""}</div>
      <div class="awerr mut sm" id="aw-err" aria-live="polite"></div></div>` : "";
    const list = rows.length ? rows.map((r) => `<div class="awrow"><span class="awd">${dm(r.d)}</span><span class="n"><b>${esc(r.o || "Unterwegs")}</b><small class="mut">${num(r.kwh, 1)} kWh · ${num((r.eur / r.kwh) * 100, 0)} ct/kWh${r.km ? " · " + num(r.km, 0) + " km" : ""}</small></span><b class="awe">${this._wbAwEur(r.eur)}</b>${adm ? `<button class="ibtn" data-act="wbawedit" data-k="${r.id}" aria-label="Eintrag ändern">${ic("pencil", 15)}</button><button class="ibtn" data-act="wbawdel" data-k="${r.id}" aria-label="Eintrag löschen">${ic("trash", 15)}</button>` : ""}</div>`).join("") : `<div class="card empty">${ic("car", 30)}<div class="sm" style="margin-top:8px">Noch kein Ladevorgang unterwegs eingetragen. Trag ein, wo du geladen hast – so siehst du, was es kostet und was es zu Hause gekostet hätte.</div></div>`;
    const homeRow = adm ? `<div class="vrow"><span>Dein Strompreis zu Hause<small class="mut" style="display:block">Für den Vergleich. Du schätzt ihn selbst, er wird nicht gemessen.</small></span><div class="step" style="flex:none"><button data-act="wbawhome" data-k="-1" aria-label="weniger">−</button><b>${num(D.home, 0)} ct</b><button data-act="wbawhome" data-k="1" aria-label="mehr">+</button></div></div>` : "";
    return `${compact ? "" : tiles}<div class="mcols"><div>${form}</div><div class="card"><h2>${ic("list", 18)}Unterwegs geladen${rows.length ? ` <small class="mut">${rows.length} gesamt · ${this._wbAwEur(A.eur)}</small>` : ""}</h2>${list.startsWith("<div class=\"card empty") ? list : `<div class="awlist">${list}</div>`}${homeRow}<div class="mut sm" style="margin-top:8px">Alles sind deine eigenen Angaben, keine Messwerte. Sie werden in Home Assistant gespeichert und gelten auf allen Geräten.</div></div></div>`;
  }
  /* Kilometerstand über die vorhandene Kilometer-Funktion von Modul 8: Die Strecke seit dem letzten Stand wird auf die Tage dazwischen verteilt */
  _wbAwOdo(vid, km) {
    this._hass.callWS({ type: "fenster_heizung/wb_odo", vid, km }).then((r) => {
      if (!r || !r.ok) { this._toast((r && r.err) || "Kilometerstand konnte nicht gespeichert werden"); return; }
      if (r.snap) this._wbD = { snap: r.snap, ts: Date.now() };
      this._toast(r.base ? "Startwert gespeichert – ab dem nächsten Stand wird gezählt" : `${num(r.km, 0)} km auf ${r.days} ${r.days === 1 ? "Tag" : "Tage"} verteilt`);
      this._wbStatLoad(true);
    }).catch(() => this._toast("Kilometerstand konnte nicht gespeichert werden"));
  }
  _wbAwayAct(a, b) {
    const D = this._wbAwD();
    if (a === "wbawadd") {
      const root = this.shadowRoot, v = (id) => { const e = root.getElementById(id); return e ? e.value : ""; }, err = (t) => { const e = root.getElementById("aw-err"); if (e) { e.textContent = t; e.style.color = "#f87171"; } };
      const odoRaw = String(v("aw-m")).trim(), odo = odoRaw === "" ? null : parseFloat(odoRaw.replace(/\./g, "").replace(",", ".")), kwh = parseFloat(String(v("aw-k")).replace(",", ".")), eur = parseFloat(String(v("aw-e")).replace(",", ".")), d = v("aw-d");
      if (!/^\d{4}-\d\d-\d\d$/.test(d)) return err("Bitte ein Datum wählen.");
      if (!(kwh > 0 && kwh < 500)) return err("Bitte die geladenen kWh eintragen (größer als 0).");
      if (!(eur >= 0 && eur < 1000)) return err("Bitte den bezahlten Betrag in Euro eintragen.");
      const v0 = this._evVeh && this._evVeh(), SD = (this._wbStD && this._wbStD.data) || {}, last = v0 ? (SD.odoset || {})[v0.id] : null;
      if (odo !== null && !(odo >= 0 && odo < 2000000)) return err("Bitte den Kilometerstand vom Auto eintragen.");
      if (!D.edit && odo !== null && last && odo < last.km) return err(`Der Kilometerstand ist kleiner als der letzte Eintrag (${num(last.km, 0)} km).`);
      const o = String(v("aw-o")).replace(/[<>]/g, "").trim().slice(0, 60), old = D.edit ? D.rows.find((r) => r.id === D.edit) : null;
      if (old) { Object.assign(old, { d, o, kwh, eur }); D.edit = null; this._toast("Eintrag geändert"); }
      else D.rows.push({ id: Date.now().toString(36), d, o, kwh, eur, km: 0 });
      D.rows = D.rows.slice(-300); this._wbAwSave(); this._render();
      if (odo !== null && v0 && !(v0.ent || {}).odo) this._wbAwOdo(v0.id, odo);
    } else if (a === "wbawedit") { D.edit = b.dataset.k; this._render(); const f = this.shadowRoot.getElementById("aw-d"); if (f && f.scrollIntoView) f.scrollIntoView({ block: "center", behavior: "smooth" }); }
    else if (a === "wbawcancel") { D.edit = null; this._render(); }
    else if (a === "wbawdel") { if (D.edit === b.dataset.k) D.edit = null; D.rows = D.rows.filter((r) => r.id !== b.dataset.k); this._wbAwSave(); this._render(); }
    else if (a === "wbawhome") { D.home = Math.max(5, Math.min(99, D.home + Number(b.dataset.k))); this._wbAwSave(); this._render(); }
    else return false;
    return true;
  }
