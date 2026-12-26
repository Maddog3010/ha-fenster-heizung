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

  /* ================= next2 N6.7: ruhiges Neuzeichnen (Fehler aus dem Test von 2027.1.1n1) =================
     1. Gleiches Bild nicht neu aufbauen: Ergibt ein Neuzeichnen von #main oder #modal genau denselben Inhalt wie zuletzt (bis auf
        die Kennungen der Farbverläufe, die bei jedem Zeichnen neu vergeben werden), bleibt der alte Inhalt stehen. Das gilt nur, wenn nicht gerade jemand getippt oder
        geklickt hat – dann soll ein Neuzeichnen Eingaben bewusst zurücksetzen dürfen (Abbrechen, Verwerfen).
     2. Seitenposition halten: Beim Neuaufbau sind die Lit-Bausteine (<sw-modulseite> …) einen Augenblick leer. Die Seite wurde
        dadurch kurz niedrig, Safari schob sie nach oben, und das Zurückscrollen kam zu früh. Jetzt behält #main seine Höhe, bis
        die Bausteine gezeichnet sind und der Inhalt bis zur alten Stelle reicht; danach geht es dorthin zurück. */
  _n2Gleich(box) {
    if (!box || box.__swGleich) return;
    const d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"), self = this;
    const N = (x) => x.replace(/(\bid="|url\(#|href="#)[^")]*/g, "$1");   /* Kennungen der Farbverläufe zählen bei jedem Zeichnen weiter */
    let alt = null;
    box.__swGleich = true;
    Object.defineProperty(box, "innerHTML", { configurable: true, get() { return d.get.call(this); },
      set(v) {
        const n = typeof v === "string" ? N(v) : null;
        if (n !== null && n === alt && this.firstChild && !self._n2Hand()) {
          const m = globalThis.swNext2 && globalThis.swNext2.messung; if (m) m.gleich = (m.gleich || 0) + 1;
          return;
        }
        d.set.call(this, v); alt = n;
      } });
  }
  _n2Hand() { return performance.now() - (this._n2HandT || -1e9) < 800; }
  _n2Halt(main, sc, sy) {
    const tok = (this._n2HaltN = (this._n2HaltN || 0) + 1);
    /* Kommt ein Neuaufbau, während noch gehalten wird, läuft dieselbe Frist weiter. Sonst bliebe die alte Höhe bei vielen neuen Werten stehen. Nach einem Seitenwechsel gilt auch dabei keine alte Stelle. */
    const lief = this._n2HaltLauf || (this._n2HaltLauf = { t: performance.now(), ohne: !(sy > 0) }); if (lief.ohne) sy = 0;
    const y0 = sc ? sc.scrollTop : 0, faehrt = this._scFaehrt();
    const lit = [...main.querySelectorAll("*")].filter((n) => n.localName.includes("-") && n.updateComplete && !n.hasUpdated);
    const hoehe = parseFloat(main.style.minHeight) || 0, t0 = lief.t, zeit = this._n2Hand() ? 400 : 1500;
    /* Wie hoch ist der Inhalt ohne die gehaltene Höhe? An den Kindern gemessen, damit dafür nichts freigegeben werden muss: Safari schiebt die Seite sonst sofort hoch. */
    const inhalt = () => { const o = main.getBoundingClientRect().top; return [...main.children].reduce((h, n) => Math.max(h, n.getBoundingClientRect().bottom - o), 0) + (parseFloat(getComputedStyle(main).paddingBottom) || 0); };
    /* Reicht der Inhalt bis zur gemerkten Stelle? Unter ihm bleibt nur, was außerhalb von #main steht. */
    const reicht = () => !sc || !(sy > 0) || inhalt() >= Math.min(hoehe, Math.max(sy, sc.scrollTop) + sc.clientHeight - (sc.scrollHeight - main.offsetHeight)) - 1;
    const los = () => {
      if (this._n2HaltN !== tok) return;
      if (reicht()) { frei(); return; }
      /* Der Inhalt ist noch zu kurz: Das Kartenmosaik misst erst richtig, wenn die Bausteine stehen, der Kopf wächst ein, zwei Bilder später. Solange bleibt die Höhe. */
      try { this._msn(); } catch (_) { /* egal */ }
      if (reicht() || performance.now() - t0 > zeit) frei(); else requestAnimationFrame(los);
    };
    const frei = () => {
      this._n2HaltLauf = null; stelle(); main.style.minHeight = "";
      if (sc && sy > 0) this._scMerk(sc, this._mdActive(), sy);   /* erst jetzt zeigt sich, ob die Seite zu kurz ist: Stelle merken */
      /* Bausteine in Bausteinen (Kopf, Kacheln) zeichnen ein, zwei Bilder später. Darf der Browser die Seite in dieser Zeit schon wieder selbst festhalten, hält er sich an etwas, das noch wächst, und schiebt sie um genau dieses Stück. */
      let n = 3; const ruhe = () => { if (this._n2HaltN !== tok) return; if (--n) { requestAnimationFrame(ruhe); return; } const z = this._scZiel; if (!z) stelle(); main.style.overflowAnchor = ""; }; requestAnimationFrame(ruhe);
    };
    const stelle = () => {
      /* Hat der Nutzer seit dem Neuaufbau weitergescrollt (Finger, Rad, Schwung), gilt seine Stelle. Die alte noch einmal zu setzen warf ihn bei jedem neuen Wert zurück. */
      if (sc && sy > 0 && Math.abs(sc.scrollTop - y0) > 0 && (faehrt || this._scFaehrt())) sy = sc.scrollTop;
      if (sc && sy > 0 && Math.abs(sc.scrollTop - sy) > 2) { try { sc.scrollTop = Math.min(sy, Math.max(0, sc.scrollHeight - sc.clientHeight)); this._scEigen = sc.scrollTop; } catch (_) { /* egal */ } }
    };
    const frist = new Promise((ok) => setTimeout(ok, 1500));   /* Sicherheitsnetz: ein Baustein, der nie fertig meldet, hält die Höhe nicht fest */
    Promise.race([Promise.all(lit.map((n) => n.updateComplete.catch(() => true))), frist]).then(() => requestAnimationFrame(los), los);
  }
