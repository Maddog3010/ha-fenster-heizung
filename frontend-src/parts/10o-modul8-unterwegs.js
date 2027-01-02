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
      try { old = JSON.parse(swLS.getItem("fh_away") || "null"); } catch (_) { /* kein Speicher */ }
      if (d && !d.rows.length && old && Array.isArray(old.rows) && old.rows.length && this._admin()) { d = { home: old.home || d.home, rows: old.rows }; this._wbAwayD = { ...d, loaded: true }; this._wbAwSave(true); }
      else if (d) this._wbAwayD = { ...d, m20: r.m20 || [], m20autos: r.m20autos || [], loaded: true };
    }).catch(() => { /* Server nicht erreichbar: leer lassen */ }).finally(() => { this._wbAwBusy = false; this._render(); });
  }
  _wbAwSave(migrate) {
    const D = this._wbAwayD;
    this._hass.callWS({ type: "fenster_heizung/away_set", data: { home: D.home, rows: D.rows } }).then((r) => {
      if (r && r.ok) { this._wbAwayD = { home: r.home, rows: r.rows, m20: r.m20 || [], m20autos: r.m20autos || [], loaded: true }; if (migrate) { try { swLS.removeItem("fh_away"); } catch (_) { /* kein Speicher */ } } this._render(); }
    }).catch(() => { this._toast("Eintrag konnte nicht gespeichert werden"); this._wbAwayD = null; this._render(); });
  }
  /* Eigene Einträge in die Ladestatistik einrechnen: Tage und Ladungen als Kopie, die Serverdaten bleiben unverändert.
     sdays: jede Ladung zählt am Starttag, damit Kacheln, Balken, Karten und Liste dieselbe Summe zeigen */
  _wbAwMerge(D) {
    const A = this._wbAwD(), rows = A.rows.concat(A.m20 || []), days = (D.sdays || D.days || []).map((r) => ({ ...r, veh: { ...(r.veh || {}) } })), idx = {};
    days.forEach((r) => { idx[r.d] = r; });
    rows.forEach((w) => {
      const r = idx[w.d] || (idx[w.d] = (days.push({ d: w.d, pv: 0, grid: 0, cost: 0, full: 0, km: 0, veh: {} }), days[days.length - 1]));
      r.aw = (r.aw || 0) + w.kwh; r.weg = (r.weg || 0) + w.eur; r.cost += w.eur; r.full = (r.full || 0) + w.eur; r.km = (r.km || 0) + (w.km || 0);
      const v = r.veh["Unterwegs"] || (r.veh["Unterwegs"] = { kwh: 0, cost: 0, km: 0 }); v.kwh += w.kwh; v.cost += w.eur; v.km += w.km || 0;
    });
    const sessions = (D.sessions || []).concat(rows.map((w) => ({ start: w.d + "T12:00:00", kwh: w.kwh, pv: 0, cost: w.eur, veh: "Unterwegs", note: w.o, src: "away", card: "" })));
    sessions.sort((a, b) => String(b.start).localeCompare(String(a.start)));
    return { ...D, days, sessions };
  }
  _wbAwayPage() {
    const D = this._wbAwD(), adm = this._admin(), n = new Date(), heute = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`, autos = (this._wb().vehicles || []).map((v) => v.name), ver = D.m20autos || [], rows = D.rows.concat((D.m20 || []).map((r) => ({ ...r, von20: true }))).sort((a, b) => b.d.localeCompare(a.d)), kwh = rows.reduce((s, r) => s + r.kwh, 0), eur = rows.reduce((s, r) => s + r.eur, 0), ct = this._price();
    const v0 = this._evVeh(), SD = (this._wbStD && this._wbStD.data) || {}, last = v0 ? (SD.odoset || {})[v0.id] : null, ed = D.edit ? rows.find((r) => r.id === D.edit) : null, q = (x) => esc(String(x == null ? "" : x)), tag = (d) => new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
    const f = (id, l, t, ph, x = "") => `<label class="awf"><span>${l}</span><input id="${id}" type="${t}" placeholder="${ph}" ${x} autocomplete="off"></label>`;
    const form = adm ? `<h4>${ed ? "Eintrag ändern" : "Neuer Eintrag"}</h4><div class="beg m8aw"><div class="awgrid">${f("aw-d", "Datum", "date", "", `value="${ed ? q(ed.d) : heute}"`)}${f("aw-o", "Ort oder Anbieter", "text", "Autohof A7", `maxlength="60" value="${ed ? q(ed.o) : ""}"`)}${f("aw-k", "Geladen in kWh", "text", "38,5", `inputmode="decimal" value="${ed ? q(String(ed.kwh).replace(".", ",")) : ""}"`)}${f("aw-e", "Bezahlt in €", "text", "17,80", `inputmode="decimal" value="${ed ? q(String(ed.eur).replace(".", ",")) : ""}"`)}${!ed && v0 && !(v0.ent || {}).odo ? f("aw-m", `Kilometerstand${last ? `, zuletzt ${num(last.km, 0)}` : ", freiwillig"}`, "text", "24318", 'inputmode="numeric"') : ""}${autos.length > 1 ? `<label class="awf"><span>Auto</span><select id="aw-v">${(ed && !ed.veh ? [""] : []).concat(autos).map((n) => `<option value="${q(n)}" ${n === (ed ? ed.veh || "" : v0 ? v0.name : "") ? "selected" : ""}>${q(n || "Nicht zugeordnet")}</option>`).join("")}</select></label>` : ""}</div>
      <div class="m8c"><button class="on" data-act="wbawadd">${ed ? "Änderung speichern" : "Eintragen"}</button>${ed ? `<button data-act="wbawcancel">Abbrechen</button>` : ""}</div><div class="awerr" id="aw-err" aria-live="polite"></div></div>` : "";
    const list = rows.map((r) => `<div><time>${tag(r.d)}</time><span><b>${esc(r.o || "Unterwegs")}</b><small>${r.veh && autos.length > 1 ? `${esc(r.veh)}, ` : ""}${num(r.eur / r.kwh * 100, 0)} ct je kWh${r.von20 ? ", eingetragen in Modul 20" : ""}</small>${adm && !r.von20 ? `<button class="lnk" data-act="wbawedit" data-k="${r.id}">Ändern</button> <button class="lnk" data-act="wbawdel" data-k="${r.id}">Löschen</button>` : ""}</span><span class="r"><b>${num(r.kwh, 1)} kWh</b><small>${num(r.eur, 2)} €</small></span></div>`).join("");
    return `${form}${rows.length ? `<h4>Bisher</h4><p class="m8t">${num(kwh, 1)} kWh für ${num(eur, 2)} €.${ct > 0 ? ` Zu Hause aus dem Netz wären es etwa ${num(kwh * ct / 100, 2)} € gewesen.` : ""}</p><div class="m8li">${list}</div>` : `<p class="m8t">Noch nichts eingetragen.</p>`}${this._btFInfo(ver.length ? `Einmal eintragen genügt: Hier Eingetragenes zählt auch bei den Fahrtkosten in Modul 20 und im Energiebuch, und umgekehrt.${ver.length > 1 && D.rows.some((r) => !r.veh) ? " Bei Einträgen ohne Auto musst du vorher eines wählen." : ""}` : "Das sind deine eigenen Angaben. Sie zählen in der Auswertung mit und gelten auf allen Geräten.")}`;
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
      const root = this.shadowRoot, v = (id) => { const e = root.getElementById(id); return e ? e.value : ""; }, err = (t) => { const e = root.getElementById("aw-err"); if (e) { e.textContent = t; } };
      const odoRaw = String(v("aw-m")).trim(), odo = odoRaw === "" ? null : parseFloat(odoRaw.replace(/\./g, "").replace(",", ".")), kwh = parseFloat(String(v("aw-k")).replace(",", ".")), eur = parseFloat(String(v("aw-e")).replace(",", ".")), d = v("aw-d");
      if (!/^\d{4}-\d\d-\d\d$/.test(d)) return err("Bitte ein Datum wählen.");
      if (!(kwh > 0 && kwh < 500)) return err("Bitte die geladenen kWh eintragen (größer als 0).");
      if (!(eur >= 0 && eur < 1000)) return err("Bitte den bezahlten Betrag in Euro eintragen.");
      const v0 = this._evVeh && this._evVeh(), SD = (this._wbStD && this._wbStD.data) || {}, last = v0 ? (SD.odoset || {})[v0.id] : null;
      if (odo !== null && !(odo >= 0 && odo < 2000000)) return err("Bitte den Kilometerstand vom Auto eintragen.");
      if (!D.edit && odo !== null && last && odo < last.km) return err(`Der Kilometerstand ist kleiner als der letzte Eintrag (${num(last.km, 0)} km).`);
      const o = String(v("aw-o")).replace(/[<>]/g, "").trim().slice(0, 60), old = D.edit ? D.rows.find((r) => r.id === D.edit) : null;
      const aut = v("aw-v") || (old && old.veh) || ((this._wb().vehicles || []).length === 1 ? this._wb().vehicles[0].name : ""), mitA = aut ? { veh: aut } : {};
      if (old) { Object.assign(old, { d, o, kwh, eur, ...mitA }); D.edit = null; this._toast("Eintrag geändert"); }
      else D.rows.push({ id: Date.now().toString(36), d, o, kwh, eur, km: 0, ...mitA });
      D.rows = D.rows.slice(-300); this._wbAwSave(); this._render();
      if (odo !== null && v0 && !(v0.ent || {}).odo) this._wbAwOdo(v0.id, odo);
    } else if (a === "wbawedit") { D.edit = b.dataset.k; this._render(); const f = this.shadowRoot.getElementById("aw-d"); if (f && f.scrollIntoView) f.scrollIntoView({ block: "center", behavior: "smooth" }); }
    else if (a === "wbawcancel") { D.edit = null; this._render(); }
    else if (a === "wbawdel") { if (D.edit === b.dataset.k) D.edit = null; D.rows = D.rows.filter((r) => r.id !== b.dataset.k); this._wbAwSave(); this._render(); }
    else return false;
    return true;
  }
