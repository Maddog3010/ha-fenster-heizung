  /* ================= next2 N6.4b: Neuzeichnen nur, wenn sich etwas Gelesenes geändert hat =================
     Home Assistant reicht bei jeder Änderung irgendeines Sensors ein neues hass herein – oft mehrmals pro Sekunde. Bisher baute
     das jedes Mal die ganze Seite neu. Jetzt merkt sich jedes Zeichnen, welche Einträge aus hass.states es gelesen hat
     (Hülle um states, _lesWrap). Bei der nächsten Aktualisierung wird nur neu gezeichnet, wenn sich einer davon geändert hat
     (Home Assistant behält für unveränderte Sensoren dasselbe Objekt) oder sich Benutzer, Thema, Sprache oder die Register
     ändern. Listet das Zeichnen alle Sensoren auf (automatische Suche nach Wetter, Außentemperatur, Personen …), liest es die
     Treffer danach einzeln – die zählen dann mit; dazu wird neu gezeichnet, sobald ein Sensor hinzukommt oder wegfällt. Sicherheitsnetz:
     spätestens nach 30 Sekunden wird trotzdem neu gezeichnet (Uhrzeiten, „seit … Min.“). */
  _lesWrap(h) {
    if (!h || !h.states || typeof h.states !== "object") return h;
    const m = this._lesP || (this._lesP = new WeakMap());
    let p = m.get(h.states);
    if (!p) {
      const self = this;
      p = new Proxy(h.states, {
        get(t, k) { const r = self._lesRec; if (r && typeof k === "string") r.add(k); return t[k]; },
        has(t, k) { const r = self._lesRec; if (r && typeof k === "string") r.add(k); return k in t; },
        ownKeys(t) { if (self._lesRec) self._lesAlle = true; return Reflect.ownKeys(t); },
      });
      m.set(h.states, p);
    }
    return { ...h, states: p };
  }
  _lesNoetig(alt, neu) {
    if (!alt || !neu || !this._lesSet || !this._lesSet.size) return true;
    if (Date.now() - (this._lesT || 0) > 30000) return true;
    for (const k of ["user", "themes", "selectedTheme", "language", "locale", "entities", "devices", "areas", "config"]) if (alt[k] !== neu[k]) return true;
    const a = alt.states, n = neu.states;
    if (a === n) return false;
    for (const id of this._lesSet) if (a[id] !== n[id]) return true;
    if (this._lesAlleZuletzt) {   /* aufgelistet: neu zeichnen, wenn ein Sensor hinzukam oder wegfiel */
      const ka = Object.keys(a), kn = Object.keys(n);
      if (ka.length !== kn.length) return true;
      for (const k of kn) if (!(k in a)) return true;
    }
    return false;
  }
  _render() {
    const oben = !this._lesRec;
    if (oben) { this._lesRec = new Set(); this._lesAlle = false; }
    try { return this._renderJetzt(); } finally {
      if (oben) { this._lesSet = this._lesRec; this._lesAlleZuletzt = this._lesAlle; this._lesRec = null; this._lesT = Date.now(); }
    }
  }
  /* Suche über alle Sensoren (z. B. „welche sind Batterien?“): Ergebnis gemerkt, bis ein Sensor hinzukommt oder wegfällt
     (höchstens 30 s). Die Suche selbst zählt nicht als „gelesen“ – nur die Treffer, wenn der Aufrufer sie danach liest. */
  _n2Finde(name, pruef) {
    const st = this._hass && this._hass.states; if (!st) return [];
    const C = this._findeC || (this._findeC = {}), c = C[name], jetzt = Date.now();
    const r = this._lesRec; if (r) this._lesAlle = true;
    if (c && c.gen === (this._keyGen || 0) && jetzt - c.t < 30000) return c.ids;
    this._lesRec = null;
    try { const ids = Object.keys(st).filter((id) => pruef(id, st[id])); C[name] = { gen: this._keyGen || 0, t: jetzt, ids }; return ids; } finally { this._lesRec = r; }
  }
  _schluesselAnders(a, n) {
    if (!a || !n) return true; if (a === n) return false;
    const ka = Object.keys(a), kn = Object.keys(n); if (ka.length !== kn.length) return true;
    for (const k of kn) if (!(k in a)) return true;
    return false;
  }

