  /* ================= Einheitliches Banner für alle Module =================
     Links Titelzeile, große Zahl, Zusatzzeile und Chips, rechts ein Logo-Feld mit dem Symbol des Moduls. */
  _modLogo(id) { return `<div class="mlogo" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${MOD_ART[id] || ""}</svg>${MV[id] ? `<span class="mlv">v${esc(MV[id].v)} · Build ${MV[id].b}</span>` : ""}</div>`; }
  _modRing(pct, label) {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    return `<div class="mring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="rb"/><circle cx="60" cy="60" r="50" class="rf" stroke-dasharray="${(p * 3.1416).toFixed(1)} 314.2" transform="rotate(-90 60 60)"/></svg><div class="rv"><b>${p}<small>%</small></b><span>${esc(label)}</span></div></div>`;
  }
  _modHero(id, o) {
    if (this._s2On()) return this._s2Hero({ ...o, lbl: o.lbl }, id);   /* Next: neuer Stil */
    const chips = (o.chips || []).filter(Boolean), sc = o.scene && this._sbOn && this._sbOn();
    return `<div class="card hero mh a-${id}${o.cls ? " " + o.cls : ""}${sc ? " sbx" : ""}">${sc ? this._sbArt(id, o.scene) : this._modLogo(id)}<div class="lbl">${ic(o.icon || "info", 16)}${esc(o.lbl)}</div><div class="big${o.small ? " bs" : ""}">${esc(o.big)}${o.unit ? `<small>${esc(o.unit)}</small>` : ""}</div>${o.sub ? `<div class="sub">${esc(o.sub)}</div>` : ""}${chips.length ? `<div class="chips">${chips.map((c) => /^§(dev|soon|ok|warn|bad)\|/.test(c) ? `<span class="chip st${c.slice(1, c.indexOf("|"))}">${esc(c.slice(c.indexOf("|") + 1))}</span>` : `<span class="chip">${esc(c)}</span>`).join("")}</div>` : ""}</div>`;
  }
  /* Banner der Module ohne eigenes Banner (aus den Werten, die die Seite ohnehin zeigt) */
  _modHeroFor(id) {
    try {
      if (id === "lu" && this._sbOn && this._sbOn()) { const D = this._sbLuData(); return this._modHero("lu", { icon: "fan", lbl: "Lüftung & Raumluft", ...D }); }
      if (id === "lu") return this._modHero("lu", { icon: "fan", lbl: "Lüftung & Raumluft", big: "Lüftung", small: true, sub: "Räume heute, Entwürfe zum Durchklicken", chips: ["§dev|In Entwicklung", "§soon|Coming soon …"] });
      if (id === "rb" && this._sbOn && this._sbOn()) { const D = this._sbRbData(); return this._modHero("rb", { icon: "sun", lbl: "Rollläden & Beschattung", ...D }); }
      if (id === "rb") return this._modHero("rb", { icon: "sun", lbl: "Rollläden & Beschattung", big: "Rollläden", small: true, sub: "Sonnenstand heute, Entwürfe zum Durchklicken", chips: ["§dev|In Entwicklung", "§soon|Coming soon …"] });
      if (id === "wp" && this._sbOn && this._sbOn()) { const D = this._sbWpData(); return this._modHero("wp", { icon: "thermo", lbl: "Wärmepumpe", ...D }); }
      if (id === "wp") return this._modHero("wp", { icon: "thermo", lbl: "Wärmepumpe", big: "Wärmepumpe", small: true, sub: "Außenbedingungen heute, Entwürfe zum Durchklicken", chips: ["§dev|In Entwicklung", "§soon|Coming soon …"] });
      if (id === "li" && this._liOn() && this._liHero) { const h = this._liHero(); if (h) return h; }  // Modul 18 ab Build 3: Haus-Szene (null = „Optik wie bisher“)
      if (id === "li" && this._liOn()) { const rooms = this._liRooms(), shown = rooms.filter((r) => !r.hid), lamps = shown.flatMap((r) => r.lamps).filter((x) => !x.un), on = lamps.filter((x) => x.on); return this._modHero("li", { icon: "lamp", lbl: "Licht & Lampen", big: String(on.length), unit: on.length === 1 ? "Lampe an" : "Lampen an", sub: lamps.length ? `von ${lamps.length} in ${shown.length} ${shown.length === 1 ? "Raum" : "Räumen"}` : "Keine Lampen gefunden" }); }
      if (id === "mu" && this._muOn()) { const S = this._mu(); const rows = (S && S.bins) || []; if (!S || !S.on || !S.cal) return this._modHero("mu", { icon: "trash", lbl: "Müllabfuhr", big: "–", small: true, sub: "Noch kein Abfallkalender gewählt" }); const due = rows.filter((x) => ["out", "today"].includes(x.state)), soon = rows.filter((x) => x.state === "soon"), up = rows.filter((x) => x.next).sort((a, b) => a.days - b.days)[0]; const big = due.length ? (due.some((x) => x.state === "today") ? "Heute" : "Jetzt raus") : soon.length ? "Morgen" : up ? (up.days === 0 ? "Heute" : `in ${up.days} Tagen`) : "–"; const names = (due.length ? due : soon.length ? soon : up ? [up] : []).map((x) => x.name); return this._modHero("mu", { icon: "trash", lbl: "Nächste Abholung", big, small: true, sub: names.join(", ") || "Keine Termine gefunden" }); }
      if (id === "ev" && this._evNew()) return this._evBanner();
      if (id === "ev") { const d = this._evData(); return this._modHero("ev", { icon: "car", lbl: "Elektroauto & Wallbox", big: d.soc != null ? num(d.soc, 0) : "–", unit: d.soc != null ? "%" : "", sub: !d.any ? "Noch kein Fahrzeug eingerichtet" : d.charging ? `Lädt${d.power != null ? " mit " + num(d.power / 1000, 1) + " kW" : ""}` : d.plugged ? "Angesteckt, lädt nicht" : "Nicht angesteckt", chips: [d.range != null ? `Reichweite ${num(d.range, 0)} km` : "", d.odo != null ? `${num(d.odo, 0)} km gefahren` : ""] }); }
      if (id === "ga" && this._sbOn && this._sbOn()) { const D = this._sbGaData(); return this._modHero("ga", { icon: "plant", lbl: "Garten & Bewässerung", ...D }); }
      if (id === "ga") return this._modHero("ga", { icon: "plant", lbl: "Garten & Bewässerung", big: "Gartenplan", small: true, sub: "Ein Konzept zum Durchklicken, noch ohne Funktion", chips: ["§dev|In Entwicklung", "§soon|Coming soon …"] });
      if (id === "pl" && this._sbOn && this._sbOn()) { const D = this._sbPlData(); return this._modHero("pl", { icon: "wave", lbl: "Pool & Sauna", ...D }); }
      if (id === "pl") return this._modHero("pl", { icon: "wave", lbl: "Pool & Sauna", big: "Pool & Sauna", small: true, sub: "Bedingungen heute, Entwürfe zum Durchklicken", chips: ["§dev|In Entwicklung", "§soon|Coming soon …"] });
      if (id === "bt" && this._sbOn && this._sbOn()) { const D = this._sbBtData(); return this._modHero("bt", { icon: "energy", lbl: "Batteriespeicher", ...D }); }
      if (id === "bt") return this._modHero("bt", { icon: "energy", lbl: "Batteriespeicher", big: "Batteriespeicher", small: true, sub: "Ladestand jetzt, Entwürfe zum Durchklicken", chips: ["§dev|In Entwicklung", "§soon|Coming soon …"] });
      if (id === "dt") return "";  /* Modul 14 v0.7: eigenes Preisband-Banner in der Seite */
      if (id === "wa") { this._wtLoad && this._wtLoad(); const S = (this._wtD && this._wtD.d && this._wtD.d.sum) || null, f = S ? (S.over || 0) + (S.due || 0) : 0; return this._modHero("wa", { scene: this._sbWa ? this._sbWa(this._wtD && this._wtD.d) : "", icon: "tools", lbl: "Wartung & Erinnerungen", big: S && S.total ? (f ? String(f) : "Alles im Plan") : "Wartung", small: !(S && S.total && f), sub: !S || !S.total ? "Lege deine ersten Termine an" : f ? `${f === 1 ? "Termin ist" : "Termine sind"} fällig${S.soon ? ` · ${S.soon} bald` : ""}` : S.next ? `Als Nächstes: ${S.next.name}` : `${S.total} ${S.total === 1 ? "Termin" : "Termine"}`, chips: ["§dev|In Entwicklung", S && S.done_year ? `${S.done_year} erledigt dieses Jahr` : ""] }); }
      if (id === "sp" && this._spNew && this._spNew()) return this._spBanner();
      if (id === "sp") { const S = this._sp(); if (!this._spD || S.error || !S.found) return this._modHero("sp", { icon: "sun", lbl: "Solar-Prognose", big: "–", sub: S && S.error ? "Prognose nicht geladen" : "Noch keine Prognose" }); return this._modHero("sp", { icon: "sun", lbl: "Solar heute (Prognose)", big: num(S.today, 1), unit: "kWh", sub: `Morgen ${num(S.tomorrow, 1)} kWh`, chips: [S.got != null ? `Bisher ${num(S.got, 1)} kWh` : ""] }); }
    } catch (e) { return ""; }
    return "";
  }
