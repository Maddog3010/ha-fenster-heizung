  /* ================= Modul 16 · Eigene Prognose (Quelle „Eigene Prognose“, Rechnung in solar_eigen.py) =================
     Einstellungen: Standort, Anlagen (Name, kWp, Neigung, Ausrichtung, Verluste, Wechselrichter), Verschattung lernen.
     Ausrichtung wie bei Forecast.Solar: 0 = Süd, −90 = Ost, 90 = West. */
  _spOwnCfg() {
    const o = (this._sp().cfg || {}).own || {};
    return { lat: null, lon: null, albedo: .2, learn: true, ...o, plants: (o.plants || []).map((p) => ({ ...p, faces: (p.faces || [{ kwp: p.kwp || 5, tilt: p.tilt == null ? 30 : p.tilt, az: p.az || 0 }]).map((f) => ({ ...f })) })) };
  }
  _spOwnDirs() { return [[0, "Süd"], [-45, "Südost"], [-90, "Ost"], [-135, "Nordost"], [180, "Nord"], [135, "Nordwest"], [90, "West"], [45, "Südwest"]]; }
  _spOwnAct(a, k) {
    const o = this._spOwnCfg();
    if (a === "spxoadd") { if (o.plants.length < 8) o.plants.push({ n: `Anlage ${o.plants.length + 1}`, faces: [{ kwp: 5, tilt: 30, az: 0 }], loss: 14, inv_w: 0 }); }
    else if (a === "spxodel") { o.plants.splice(Number(k), 1); }
    else if (a === "spxofadd") { const p = o.plants[Number(k)]; if (p && p.faces.length < 6) { const l = p.faces[p.faces.length - 1] || { kwp: 5, tilt: 30, az: 0 }; p.faces.push({ kwp: l.kwp, tilt: l.tilt, az: l.az === 0 ? 90 : 0 }); } }
    else if (a === "spxofdel") { const [i, j] = String(k).split(":").map(Number); const p = o.plants[i]; if (p && p.faces.length > 1) p.faces.splice(j, 1); }
    else if (a === "spxolearn") { o.learn = !(o.learn !== false); }
    else if (a === "spxogeo") {
      if (o.lat == null) { const c = (this._hass && this._hass.config) || {}; o.lat = Math.round((c.latitude || 51) * 1e4) / 1e4; o.lon = Math.round((c.longitude || 10) * 1e4) / 1e4; } else { o.lat = null; o.lon = null; }
    }
    return o;
  }
  _spOwnChange(t) {
    const c = { ...this._sp().cfg }, o = this._spOwnCfg(), p = t.dataset.p;
    if (t.dataset.f === "spxog") { o[p] = t.value === "" ? null : Number(t.value); if (o.lat == null || o.lon == null) { o.lat = null; o.lon = null; } }
    else { const i = Number(t.dataset.i), pl = o.plants[i]; if (!pl) return true;
      if (t.dataset.j != null && t.dataset.j !== "") { const fc = pl.faces[Number(t.dataset.j)]; if (!fc) return true; fc[p] = Number(t.value); } else pl[p] = p === "n" ? t.value : Number(t.value); }
    c.own = o; this._spSave(c); return true;
  }
  _spOwn() {
    const S = this._sp(), O = this._spOwnCfg(), adm = this._admin(), f1 = (v) => this._spF(v), dis = adm ? "" : "disabled", cands = S.cands || [], hc = (this._hass && this._hass.config) || {};
    const fld = (i, k, l, u, v, lo, hi, st, j) => `<label class="spof"><span>${l}</span><span class="onum"><input type="number" inputmode="decimal" data-f="spxo" data-i="${i}" ${j == null ? "" : `data-j="${j}"`} data-p="${k}" value="${v}" min="${lo}" max="${hi}" step="${st}" ${dis}><i>${u}</i></span></label>`;
    const dirs = this._spOwnDirs();
    const card = (p, i) => {
      const c = cands[i], many = p.faces.length > 1, kwp = p.faces.reduce((a, f) => a + (Number(f.kwp) || 0), 0);
      const face = (f, j) => { const known = dirs.some((d) => d[0] === f.az);
        return `<div class="spface"><div class="spfh"><b>${many ? `Fläche ${j + 1}` : "Fläche"}</b>${adm && many ? `<button class="ibtn" data-act="spxofdel" data-k="${i}:${j}" aria-label="Fläche entfernen">${ic("close", 16)}</button>` : ""}</div>
          <div class="spog3">${fld(i, "kwp", "Leistung", "kWp", f.kwp, .05, 500, .1, j)}${fld(i, "tilt", "Neigung", "°", f.tilt, 0, 90, 1, j)}
          <label class="spof"><span>Ausrichtung</span><select class="osel" data-f="spxo" data-i="${i}" data-j="${j}" data-p="az" aria-label="Ausrichtung" ${dis}>${dirs.map((d) => `<option value="${d[0]}" ${d[0] === f.az ? "selected" : ""}>${d[1]}</option>`).join("")}${known ? "" : `<option value="${f.az}" selected>${f.az}°</option>`}</select></label></div></div>`; };
      return `<div class="card spoc"><div class="spoh"><input class="otxt" data-f="spxo" data-i="${i}" data-p="n" value="${esc(p.n)}" maxlength="30" aria-label="Name der Anlage" ${dis}>
        ${adm && O.plants.length > 1 ? `<button class="ibtn" data-act="spxodel" data-k="${i}" aria-label="Anlage entfernen">${ic("trash", 18)}</button>` : ""}</div>
        ${p.faces.map(face).join("")}
        ${adm && p.faces.length < 6 ? `<button class="spoadd sm2" data-act="spxofadd" data-k="${i}">${ic("plus", 14)}Fläche hinzufügen<small>${many ? "" : "z. B. Westseite am selben Wechselrichter"}</small></button>` : ""}
        <div class="spog">${fld(i, "loss", "Verluste", "%", p.loss, 0, 60, 1)}${fld(i, "inv_w", "Wechselrichter-Grenze", "W", p.inv_w || "", 0, 1000000, 50).replace("<input ", '<input placeholder="keine" ')}</div>
        <div class="spov">${many ? `${p.faces.length} Flächen · ${num(kwp, 1)} kWp gesamt · ` : ""}${c ? `heute <b>${f1(c.t)}</b> · morgen <b>${f1(c.m)}</b> kWh` : "wird beim nächsten Abruf berechnet"}${p.inv_w ? ` · ${many ? "alle Flächen zusammen " : ""}gedeckelt bei ${p.inv_w} W` : ""}</div></div>`;
    };
    const own = S.own || {}, hasAct = !!(S.cfg && S.cfg.act);
    const lstat = !hasAct ? "Zum Lernen brauchst du unten einen Ertragssensor." : !own.days ? "Noch keine Tage ausgewertet – das erste Lernen folgt nach der nächsten Nacht."
      : `${own.days} ${own.days === 1 ? "Tag" : "Tage"} ausgewertet · ${own.fields} Felder gelernt${own.min != null && own.min < .95 ? ` · stärkste Abschattung ×${num(own.min, 2)}` : ""}`;
    return `<div class="spown">
      <div class="vrow spgeo"><span>${ic("pin", 15)} Standort<small class="mut" style="display:block">${O.lat == null ? `Wie Home Assistant · ${num(hc.latitude || 0, 2)} / ${num(hc.longitude || 0, 2)}` : "Eigener Standort"}</small></span>
        <button class="btn2" data-act="spxogeo" ${dis}>${O.lat == null ? "Ändern" : "Wie Home Assistant"}</button></div>
      ${O.lat != null ? `<div class="spogeo"><label class="spof"><span>Breite</span><span class="onum"><input type="number" inputmode="decimal" data-f="spxog" data-p="lat" value="${O.lat}" min="-90" max="90" step="0.01" ${dis}><i>°</i></span></label>
        <label class="spof"><span>Länge</span><span class="onum"><input type="number" inputmode="decimal" data-f="spxog" data-p="lon" value="${O.lon}" min="-180" max="180" step="0.01" ${dis}><i>°</i></span></label></div>` : ""}
      <div class="mut sm" style="margin:10px 0 4px">${O.plants.length} ${O.plants.length === 1 ? "Anlage" : "Anlagen"} · die Summe geht in Banner, Kacheln und Sensoren</div>
      ${O.plants.map(card).join("")}
      ${adm && O.plants.length < 8 ? `<button class="spoadd" data-act="spxoadd">${ic("plus", 16)}Anlage hinzufügen</button>` : ""}
      <div class="vrow" style="margin-top:8px"><span>Verschattung lernen<small class="mut" style="display:block">${lstat}</small></span>
        <button class="sw ${O.learn !== false ? "on" : ""}" data-act="spxolearn" aria-pressed="${O.learn !== false}" aria-label="Verschattung lernen" ${dis}></button></div>
      <div class="mut sm" style="margin-top:6px">Das Wetter kommt von <b>Open-Meteo.com</b> (CC BY 4.0), ohne Konto. Abruf höchstens alle 30 Minuten.</div></div>`;
  }
