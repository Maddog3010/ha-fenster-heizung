  /* ================= next2 N6.7a: Modulregister – jedes Modul nach demselben Schema =================
     Eine Zeile je Modul der Schablone. Die Regeln stehen in docs/next2/MODUL_SCHEMA.md, geprüft werden sie mit
     .github/scripts/modul_pruefen.py (läuft in build.py --check und in tests/test_next2_modulschema.py). Neue Module legt
     frontend-src/neues_modul.py gleich richtig an.
       titel    Titel der Seite (= titel="…" an <sw-modulseite>)        symbol   Symbol der Seite (aus der Symbol-Bibliothek)
       datei    eigene Teil-Datei unter frontend-src/parts/                 blatt    "eigen" (Knopf öffnet ein eigenes Blatt) oder
       test     eigene Testdatei unter tests/                                        "gemeinsam" (Modul-Blatt, N2_MS_HAUS)
       an       nur wenn abweichend: Name der Prüfmethode (sonst _n2<Id>An)  immer    Seite steht ohne Prüfung in der Schablone
       direkt   neue Module: die Seite wird direkt aus dem Register gezeichnet    seite    false = keine Seite der Schablone (Start)
       raum: Backend-Datei mit raum.karte (R14) oder "nein"; fest     Seite in frontend-src/module/<id>.js (Hülle: 12cp-n2-modul-huelle.js)
       ausnahme Grund, warum das Modul (noch) vom Schema abweicht
     Die Methodennamen _n2<Id>An und _n2<Id>Page ergeben sich aus der ID (fh → _n2FhAn, _n2FhPage). */
  static N2_MODULE = {
    st: { titel: "Start", symbol: "home", datei: "12c7-n2-heute.js", blatt: "eigen", test: "test_next2_heute.py", seite: false, ausnahme: "Startseite: eigene Bauart (Heute), keine Modulseite" },
    ra: { titel: "Räume", symbol: "flat", datei: "12ci-n2-raeume.js", blatt: "eigen", test: "test_next2_raeume.py", direkt: true, raum: "nein", protokoll: "nein" },
    pn: { titel: "Plan", symbol: "schedule", datei: "12cj2-n2-hausplan.js", blatt: "eigen", test: "test_next2_hausplan.py", direkt: true, raum: "nein", protokoll: "kern/hausplan.py" },
    be: { titel: "Bericht", symbol: "report", datei: "12cj3-n2-bericht.js", blatt: "eigen", test: "test_next2_ergebnisse.py", direkt: true, raum: "nein", protokoll: "nein" },
    eb: { titel: "Energiebuch", symbol: "ebuch", datei: "12cj8-n2-energiebuch.js", blatt: "eigen", test: "test_next2_energiebuch.py", direkt: true, raum: "nein", protokoll: "nein" },
    fh: { titel: "Fenster & Heizung", symbol: "radiator", datei: "12cc-n2-fenster.js", blatt: "eigen", test: "test_next2_fenster.py", immer: true, protokoll: "heizung_protokoll.py", raum: "kern/raum_karten.py" },
    ww: { titel: "Warmwasser & Zirkulation", symbol: "boiler", datei: "12ce-n2-warmwasser.js", blatt: "eigen", test: "test_next2_warmwasser.py", immer: true, protokoll: "wasser_protokoll.py", raum: "nein" },
    en: { titel: "Energie", symbol: "energyMix", datei: "12c8-n2-energie.js", blatt: "eigen", test: "test_next2_energie.py", immer: true, raum: "nein" },
    gs: { titel: "Gerätestrom", symbol: "plug", datei: "12c9-n2-geraete.js", blatt: "eigen", test: "test_next2_geraete.py", immer: true, raum: "geraete.py" },
    lu: { titel: "Lüftung & Raumluft", symbol: "fan", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): drei Module teilen eine Seite, bis sie ausgebaut sind" },
    rb: { titel: "Rollläden & Beschattung", symbol: "shutter", datei: "12cn1-n2-rollaeden.js", blatt: "eigen", test: "test_next2_rollaeden.py", raum: "beschattung.py", protokoll: "beschattung.py" },
    wp: { titel: "Wärmepumpe", symbol: "heatpump", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): drei Module teilen eine Seite, bis sie ausgebaut sind" },
    ev: { titel: "Elektroauto & Wallbox", symbol: "car", datei: "12cd-n2-eauto.js", blatt: "eigen", test: "test_next2_eauto.py", immer: true, protokoll: "wallbox_protokoll.py", raum: "nein" },
    wx: { titel: "Wetter & Warnungen", symbol: "shield", datei: "12cf-n2-wetter.js", blatt: "eigen", test: "test_next2_wetter.py", immer: true, raum: "nein" },
    ga: { titel: "Garten", symbol: "garden", datei: "12co-n2-garten.js", blatt: "gemeinsam", test: "test_next2_garten.py", raum: "nein" },
    sf: { titel: "Sicherheit im Haus", symbol: "shield", datei: "12cl-n2-sicherheit.js", blatt: "eigen", test: "test_next2_sicherheit.py", raum: "sicherheit.py" },
    pl: { titel: "Pool & Sauna", symbol: "pool", datei: "12cn-n2-konzept.js", blatt: "gemeinsam", test: "test_next2_konzept.py", an: "_n2KzAn", ausnahme: "Entwurfsseite (N4.13): drei Module teilen eine Seite, bis sie ausgebaut sind" },
    bt: { titel: "Batteriespeicher", symbol: "battery", datei: "12cj-n2-batterie.js", blatt: "eigen", test: "test_next2_batterie.py", raum: "nein", protokoll: "batterie.py" },
    dt: { titel: "Stromtarif", symbol: "price", datei: "12cg-n2-tarif.js", blatt: "eigen", test: "test_next2_tarif.py", immer: true, raum: "nein" },
    wa: { titel: "Wartung", symbol: "wrench", datei: "12cm-n2-wartung.js", blatt: "gemeinsam", test: "test_next2_wartung.py", raum: "wartung.py" },
    sp: { titel: "Solar-Prognose", symbol: "sun", datei: "12ch-n2-solar.js", blatt: "eigen", test: "test_next2_solar.py", immer: true, raum: "nein" },
    mu: { titel: "Müllabfuhr", symbol: "bin", datei: "12cx-n2-muell.js", blatt: "eigen", test: "test_next2_muell.py", raum: "nein" },
    li: { titel: "Licht & Lampen", symbol: "lamp", datei: "12cy-n2-licht.js", blatt: "eigen", test: "test_next2_licht.py", raum: "kern/raum_karten.py" },
    ef: { titel: "Hausfluss", symbol: "flow", datei: "12ca-n2-hausfluss.js", blatt: "eigen", test: "test_next2_hausfluss.py", immer: true, raum: "nein" },
    mk: { titel: "Musik", symbol: "music", datei: "12cz-n2-musik.js", blatt: "gemeinsam", test: "test_next2_musik.py", raum: "nein" },
    abrechnung: { titel: "Abrechnungen", symbol: "price", datei: "12ck-n2-abrechnung.js", blatt: "eigen", test: "test_next2_abrechnung.py", raum: "nein" },
    saugroboter: { titel: "Saugroboter", symbol: "vacuum", datei: "saugroboter.js", blatt: "eigen", test: "test_next2_saugroboter.py", fest: true, raum: "nein" },
  };
  _n2Reg(id) { const R = this.constructor.N2_MODULE[id]; return R ? { id, ...R } : null; }
  _n2RegAn(id) { const R = this.constructor.N2_MODULE[id]; return R ? R.an || `_n2${id[0].toUpperCase()}${id.slice(1)}An` : ""; }
  /* Steht die Seite gerade in der Schablone? (Kopf am Handy, n2mod/n2schmal in _n2Sync) */
  _n2InSchablone(a) {
    const R = this.constructor.N2_MODULE[a];
    if (R && !R.fest) { if (R.seite === false) return false; if (R.immer) return true; const f = this[this._n2RegAn(a)]; return !!(f && f.call(this)); }
    return !!(this._n2FmAn && this._n2FmAn(a));
  }
  /* Neue Module (direkt: true): Seite aus dem Register, ohne alte Ansicht */
  _n2Direkt(a) {
    const R = this.constructor.N2_MODULE[a];
    if (!R || !R.direkt || !this._n2InSchablone(a)) return "";
    const f = this[`_n2${a[0].toUpperCase()}${a.slice(1)}Page`];
    return f ? f.call(this) : "";
  }
  /* Bausteine für neue Module: gleiche Prüfung, gleicher Kopf, gleicher Leerzustand */
  _n2SchabloneAn() { return !!(globalThis.swNext2 && customElements.get("sw-modulseite")) && !this._edit && !(this._tmOn && this._tmOn()); }
  _n2Kopf(R, satz) {
    const eig = R.blatt === "eigen" && this._admin() ? ` einstellungen data-n2act="${R.direkt ? "n2" : ""}${esc(R.id)}xopen"` : "";
    return `class="n2${esc(R.id)}" modul="${esc(R.id)}" symbol="${esc(R.symbol)}" titel="${esc(R.titel)}" satz="${esc(satz)}"${eig}`;
  }
  _n2Leer(R, satz) { return `<sw-modulseite ${this._n2Kopf(R, satz)}><div class="card empty">${ic(R.symbol, 36)}<div>${esc(satz)}</div></div></sw-modulseite>`; }
