  /* ================= next2 N9: Räume =================
     Die eine Raumliste des Hauses (kern/raeume.py). Übersicht nach Etagen, Seite je Raum mit den Karten aller Module (Fähigkeit
     raum.karte), Ansichten Wärme/Licht/Sicherheit, Raum anlegen und einstellen in Sätzen, Löschen mit Papierkorb, Umzug aus Modul 1
     und dem früheren Grundriss. Der Stand kommt über das Abo „raeume“; hier liegt nur, was gerade offen ist (_ra). */
  static RA_BILD = { wohnen: "Wohnen", kueche: "Küche", bad: "Bad", schlafen: "Schlafen", kind: "Kind", buero: "Büro", flur: "Flur", keller: "Keller", garage: "Garage", aussen: "Draußen", raum: "Raum" };
  static RA_SYM = { keller: "boiler", garage: "car", aussen: "garden", raum: "flat" };
  static RA_RI = { "": "keine Angabe", N: "Norden", NO: "Nordosten", O: "Osten", SO: "Südosten", S: "Süden", SW: "Südwesten", W: "Westen", NW: "Nordwesten" };
  static RA_ART = { thermostat: ["radiator", "Thermostat"], fenster: ["windowOpen", "Fensterkontakt"], lampe: ["lamp", "Lampe"], melder: ["shield", "Melder"], bewegung: ["people", "Bewegung"], fuehler: ["thermostat", "Fühler"], geraet: ["plug", "Gerät"], sauger: ["robot", "Saugroboter"], musik: ["music", "Musik"] };
  static RA_FARBE = { gut: "var(--sw-gut)", info: "var(--sw-info)", warnung: "var(--sw-warnung)", schlecht: "var(--sw-schlecht)", leise: "var(--sw-leise)" };
  _raS() { return this._ra || (this._ra = { et: "", ans: "waerme", raum: "", tag: 0, k: {}, t: {} }); }
  _raAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._raAb || !this._hass) return;
    const nimm = () => { const w = D.stand("raeume").wert; if (w && w.raeume) { this._raD = w; this._raIdx = null; } };
    this._raAb = D.abo("raeume", () => { nimm(); const a = this._mdActive(); if (a === "ra") this._raKartenHole(true); if (!this._modal && ["ra", "st", "fh"].includes(a) && !this._stOpen) this._render(); });
    nimm();
  }
  _raStand() { this._raAbo(); return this._raD || null; }
  _raRaum(id) { const D = this._raStand(); return D ? D.raeume.find((r) => r.id === id) || null : null; }
  /* Für andere Module: Raum, Schlüssel und Name zu einem Bereich oder einem Eintrag in Modul 1 */
  _raZu(schl) { const D = this._raStand(); return D && schl ? D.raeume.find((r) => r.id === schl || r.bereich === schl || r.heizung === schl) || null : null; }
  _raName(schl) { const r = this._raZu(schl); if (r) return r.name; const x = ((this._hass && this._hass.areas) || {})[schl]; return (x && x.name) || ""; }
  /* Schlüssel des Raums einer Entität (Bereich oder ID) aus der gemeinsamen Raumliste */
  _raIndex(e) {
    const D = this._raStand(); if (!D) return "";
    if (!this._raIdx) { this._raIdx = {}; D.raeume.forEach((r) => (r.ents || []).forEach((x) => { this._raIdx[x] = r.bereich || r.id; })); }
    return this._raIdx[e] || "";
  }
  _raEtage(id) { const D = this._raStand(), e = D && D.etagen.find((x) => x.id === id); return e ? e.name : ""; }
  _raGo(id) { const S = this._raS(); S.raum = id || ""; S.tag = 0; this._mdActiveSet("ra"); this._stOpen = this._igOpen = this._labOpen = this._loOpen = false; this._render(); const s = this._scrollEl && this._scrollEl(); if (s) s.scrollTop = 0; if (id) this._raKartenHole(); }
  _n2RaAn() { return this._n2SchabloneAn(); }

  /* ---- Bild eines Raums: eigenes Foto, sonst 3D-Bild nach Zustand, sonst Symbol */
  _raBildUrl(r) {
    const u = r.heizung && ((this._cfg.layout || {}).photos || {})[r.heizung]; if (u) return u;
    if (!/^(wohnen|kueche|bad|schlafen|kind|buero|flur|keller|garage|aussen|raum)$/.test(r.bild || "")) return "";
    const w = r.w || {}, dunkel = !(this.hasAttribute("hell")) , z = r.bild === "aussen" ? "" : w.offen && w.offen.length ? "-auf" : w.heizt ? "-heizt" : "";
    return `/fenster_heizung_static/img/raum/${r.bild}${dunkel ? "-an" : z}.webp?v=1`;
  }
  _raBi(r, inhalt = "") { const u = this._raBildUrl(r); return `<div class="rabi"${u ? ` style="background-image:url('${esc(u)}')"` : ""}>${u ? "" : this._gx(this.constructor.RA_SYM[r.bild] || "flat", 54) || ""}${inhalt}</div>`; }
  _raNote(n, g = "") { if (n == null) return ""; const c = n < 2 ? "gut" : n < 3 ? "akzent" : n < 4 ? "sonne" : "warnung"; return `<span class="rano ${g}" style="--c:var(--sw-${c})" title="Komfort-Note ${num(n, 1)}, 1 ist sehr gut" role="img" aria-label="Komfort-Note ${num(n, 1)}">${num(n, 1)}</span>`; }
  _raKurz(r) { const w = r.w || {}; return w.alarm ? "Alarm" : w.offen && w.offen.length ? "Fenster auf" : w.heizt ? "heizt" : w.t == null ? "" : w.soll != null && w.t < w.soll - 1 ? "kühler als gewünscht" : w.soll != null ? "am Ziel" : ""; }
  _raAns(r) {   /* Text, Wert und Chip je Ansicht */
    const S = this._raS(), w = r.w || {}, F = this.constructor.RA_FARBE;
    if (S.ans === "licht") return { u: w.lampen ? (w.an ? `${w.an} von ${w.lampen} an` : "alles aus") : "keine Lampen", w: "", c: w.an ? F.gut : "" , chip: w.an ? "Licht an" : "" };
    if (S.ans === "sicher") { const o = (w.offen || []).length; return { u: w.alarm ? w.alarm : o ? `${o} ${o === 1 ? "Fenster" : "Fenster"} offen` : "ruhig", w: "", c: w.alarm ? F.schlecht : o ? F.info : F.gut, chip: w.alarm ? "Alarm" : o ? "offen" : "ruhig" }; }
    return { u: this._raKurz(r), w: w.t == null ? "" : `${num(w.t, 1)}°`, c: w.alarm ? F.schlecht : (w.offen || []).length ? F.info : w.heizt ? F.warnung : "", chip: w.alarm ? "Alarm" : (w.offen || []).length ? "Fenster auf" : w.heizt ? "heizt" : "" };
  }
  _raKachel(r) {
    const a = this._raAns(r), al = !!(r.w && r.w.alarm);
    return `<button class="rak${al ? " al" : ""}" data-act="n2rago" data-k="${esc(r.id)}">${this._raBi(r, a.chip ? `<span class="rach" style="--c:${a.c || "var(--sw-leise)"}">${esc(a.chip)}</span>` : "")}<span class="rat"><span><b>${esc(r.name)}</b><small>${esc(a.u)}</small></span>${a.w ? `<span class="g">${a.w}</span>` : "<span></span>"}${this._raS().ans === "waerme" ? this._raNote(r.w && r.w.note) : ""}</span></button>`;
  }
  _raGruppen(L) {
    const D = this._raStand(), G = D.etagen.map((e) => ({ ...e, r: L.filter((r) => r.etage === e.id) })), o = L.filter((r) => !D.etagen.some((e) => e.id === r.etage));
    if (o.length) G.push({ id: "", name: D.etagen.length ? "Ohne Etage" : "", r: o });
    return G.filter((g) => g.r.length);
  }
  _n2RaPage() {
    const D = this._raStand(), R = this._n2Reg("ra"), adm = this._admin(), S = this._raS(), J = (x) => esc(JSON.stringify(x));
    if (!D) return this._n2Leer(R, "Die Räume werden geladen.");
    if (S.raum && this._raRaum(S.raum)) return this._raSeite(this._raRaum(S.raum));
    S.raum = "";
    const alle = [...D.raeume].sort((a, b) => !!(b.w && b.w.alarm) - !!(a.w && a.w.alarm)), offen = alle.filter((r) => r.w && r.w.offen && r.w.offen.length), al = alle.filter((r) => r.w && r.w.alarm);
    const T = alle.filter((r) => r.w && r.w.t != null && r.bild !== "aussen").map((r) => r.w.t), an = alle.reduce((s, r) => s + ((r.w && r.w.an) || 0), 0);
    const neu = adm ? `<button class="rak raneu" data-act="n2raneu"><i aria-hidden="true">+</i>Raum anlegen<small>aus Home Assistant oder neu</small></button>` : "";
    if (!alle.length) return `<sw-modulseite ${this._n2Kopf(R, "Noch keine Räume. Lege den ersten an, dann nutzen ihn alle Module.")}><div class="rag">${neu}</div>${this._raMess()}</sw-modulseite>`;
    const satz = al.length ? `Alarm in ${al.map((r) => r.name).join(" und ")}.` : `${alle.length} ${alle.length === 1 ? "Raum" : "Räume"}${D.etagen.length > 1 ? ` auf ${D.etagen.length} Etagen` : ""}${offen.length ? `, Fenster offen in ${offen.map((r) => r.name).slice(0, 3).join(", ")}${offen.length > 3 ? " und weiteren" : ""}` : ", alle Fenster zu"}.`;
    const bil = [
      { titel: "Haus-Note", wert: D.note != null ? num(D.note, 1) : "–", einheit: "", art: D.note == null ? "info" : D.note < 3 ? "gut" : "warnung", vergleich: D.note == null ? "noch ohne Fühler" : "1 ist sehr gut" },
      { titel: "Temperatur", wert: T.length ? num(T.reduce((a, b) => a + b, 0) / T.length, 1) : "–", einheit: T.length ? "°C" : "", art: "info", vergleich: T.length ? `${num(Math.min(...T), 1)} bis ${num(Math.max(...T), 1)} °C` : "keine Fühler" },
      { titel: "Fenster offen", wert: String(offen.length), einheit: "", art: offen.length ? "warnung" : "gut", vergleich: offen.length ? (offen.length === 1 ? "in einem Raum" : `in ${offen.length} Räumen`) : "alle zu" },
      { titel: "Lampen an", wert: String(an), einheit: "", art: "info", vergleich: `von ${alle.reduce((s, r) => s + ((r.w && r.w.lampen) || 0), 0)}` },
    ];
    if (S.et && !D.etagen.some((e) => e.id === S.et)) S.et = "";
    const L = S.et ? alle.filter((r) => r.etage === S.et) : alle, sg = (akt, X, name) => `<span class="rasg" role="group" aria-label="${name}">${X.map(([k, t]) => `<button class="${akt === k ? "on" : ""}" aria-pressed="${akt === k}" data-act="${name === "Ansicht" ? "n2raans" : "n2raet"}" data-k="${esc(k)}">${esc(t)}</button>`).join("")}</span>`;
    const G = this._raGruppen(L);
    const teile = G.map((g, i) => { const m2 = g.r.reduce((s, r) => s + (r.m2 || 0), 0); return `${g.name ? `<div class="raet">${esc(g.name)} <small>${g.r.length} ${g.r.length === 1 ? "Raum" : "Räume"}${m2 ? ` · ${num(m2, 0)} m²` : ""}</small></div>` : ""}<div class="rag">${g.r.map((r) => this._raKachel(r)).join("")}${i === G.length - 1 ? neu : ""}</div>`; }).join("");
    const hin = adm && D.fragen.length ? `<div class="rahin" role="status">${this._gx("flat", 30) || ""}<span><b>${D.fragen.length} ${D.fragen.length === 1 ? "Frage" : "Fragen"} zu deinen Räumen.</b> Sie wurden aus Modul 1 und dem früheren Grundriss zusammengeführt.</span><button class="pillbtn pri" data-act="n2raum">Prüfen</button></div>` : "";
    return `<sw-modulseite ${this._n2Kopf(R, satz)}><sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>
      <div>${hin}<div class="rakopf">${D.etagen.length > 1 ? sg(S.et, [["", `Alle ${alle.length}`], ...D.etagen.map((e) => [e.id, e.name])], "Etage") : ""}${sg(S.ans, [["waerme", "Wärme"], ["licht", "Licht"], ["sicher", "Sicherheit"]], "Ansicht")}</div>${teile || `<div class="n2leer">Auf dieser Etage gibt es noch keinen Raum.</div>`}${S.et ? "" : this._raMess()}</div>
      ${adm ? this._raSeite0() : ""}</sw-modulseite>`;
  }
  /* Messräume: nur Temperatur und Feuchte, es wird nichts gesteuert (bis 2027.1.1n5 in Modul 1) */
  _raMess() {
    const L = this._msList(), h = this._msRescueBox(), neu = this._admin() ? `<button class="lnk" data-act="msxadd">Messraum hinzufügen ›</button>` : ""; if (!L.length && !h) return "";
    return `${h}<div class="raet">Messräume <small>nur Temperatur und Luftfeuchte</small></div><div class="rooms msg">${L.map((m) => this._msCard(m)).join("")}</div>${neu}`;
  }
  /* Rechte Spalte: Papierkorb und was für alle gilt */
  _raSeite0() {
    const D = this._raStand(), A = this._raDaten(), n = (A && A.geraete) || [];
    const w = D.weg.length ? `<div class="card raside" slot="seite"><h3>Papierkorb</h3>${D.weg.map((x) => { const t = Math.max(0, 30 - Math.floor((Date.now() / 1000 - x.t) / 86400)); return `<div class="raz"><i aria-hidden="true">${this._gx("flat", 26) || ""}</i><span><b>${esc(x.name)}</b><small>noch ${t} ${t === 1 ? "Tag" : "Tage"}${x.wer ? `, gelöscht von ${esc(x.wer)}` : ""}</small></span><button class="pillbtn" data-act="n2rahol" data-k="${esc(x.id)}">Zurückholen</button></div>`; }).join("")}</div>` : "";
    const z = (a) => n.filter((g) => g.art === a && g.raum).length, on = this._mdState().on;
    const f = `<div class="card raside" slot="seite"><h3>Gilt für alle Räume</h3>${[["radiator", "Heizpläne", "Modul 1", "fh", D.raeume.filter((r) => r.heizung).length], ["shield", "Melder", "Modul 11", "sf", z("melder")], ["lamp", "Lampen", "Modul 18", "li", z("lampe")]].filter((x) => x[3] === "fh" || on[x[3]] || this._mdList().some((m) => m.id === x[3])).map(([s, t, u, k, c]) => `<button class="raz" data-act="hzgo" data-k="${k}"><i aria-hidden="true">${this._gx(s, 26) || ""}</i><span><b>${t}</b><small>${u}</small></span><em>${c}</em></button>`).join("")}</div>`;
    return w + f;
  }
  _raDaten(neu) {
    const S = this._raS(); if (neu) S.d = null;
    if (!S.d && !S.dl && this._admin()) { S.dl = true; this._hass.callWS({ type: "fenster_heizung/raeume_daten" }).then((r) => { S.d = r; }).catch(() => { S.d = { geraete: [], vorschlaege: [] }; }).finally(() => { S.dl = false; if (this._mdActive() === "ra") this._render(); if (this._raB) this._raNeu(); }); }
    return S.d || null;
  }

  /* ---- Seite eines Raums */
  _raKartenHole(still) {
    const S = this._raS(), id = S.raum; if (!id || (S.kl && still)) return;
    S.kl = true;
    this._hass.callWS({ type: "fenster_heizung/raeume_karten", raum: id }).then((r) => { S.k[id] = r.karten || []; }).catch(() => { S.k[id] = S.k[id] || []; }).finally(() => { S.kl = false; if (this._mdActive() === "ra" && !this._modal) this._render(); });
    if (!still || !S.t[id + S.tag]) this._raTagHole();
  }
  _raTagHole() {
    const S = this._raS(), id = S.raum, key = id + S.tag;
    this._hass.callWS({ type: "fenster_heizung/raeume_tag", raum: id, zurueck: S.tag }).then((r) => { S.t[key] = r; }).catch((e) => { S.t[key] = { fehler: (e && e.message) || "nicht verfügbar" }; }).finally(() => { if (this._mdActive() === "ra" && !this._modal) this._render(); });
  }
  _raZeile(z) {
    const F = this.constructor.RA_FARBE, s = (z.s === "plug" && this._gsHd({ typ: z.typ, name: z.t })) || z.s;
    const lst = z.ent && (this._hass.states || {})[z.ent], zan = lst ? this._istAn(z.ent, lst) : !!z.an;   /* Schalter folgt der Lampe selbst, nicht dem letzten Raum-Abruf */
    const r = z.ent ? `<button class="sw ${zan ? "on" : ""}" role="switch" aria-checked="${zan}" aria-label="${esc(z.t)}" data-act="n2rali" data-k="${esc(z.ent)}"></button>` : z.warum ? `<button class="lnk" data-act="n2pev" data-k="fh">Warum?</button>` : z.w ? `<em style="--c:${F[z.art] || "var(--sw-text)"}">${esc(z.w)}</em>` : "";
    return `<div class="raz"><i aria-hidden="true">${this._gx(s, 26) || this._gx("plug", 26) || ""}</i><span><b>${esc(z.t)}</b>${z.u ? `<small>${esc(z.u)}</small>` : ""}</span>${r}</div>`;
  }
  _raSeite(r) {
    const D = this._raStand(), S = this._raS(), w = r.w || {}, l = r.lage || { titel: r.name, text: "" }, adm = this._admin(), F = this.constructor.RA_FARBE, u = this._raBildUrl(r);
    if (!S.k[r.id] && !S.kl) this._raKartenHole();
    const chs = [w.alarm ? ["Alarm", "schlecht"] : null, (w.offen || []).length ? [w.offen.length === 1 ? "Fenster offen" : `${w.offen.length} Fenster offen`, "info"] : null, w.pausiert ? ["Heizung pausiert", "warnung"] : w.heizt ? ["heizt", "warnung"] : null, w.belegt ? ["jemand ist da", "gut"] : null, w.an ? [`${w.an} ${w.an === 1 ? "Lampe" : "Lampen"} an`, "leise"] : null].filter(Boolean);
    if (!chs.length) chs.push(["alles ruhig", "gut"]);
    const K = S.k[r.id] || [], n = r.w && r.w.note, wort = n == null ? "" : n < 1.6 ? "sehr gut" : n < 2.6 ? "gut" : n < 3.6 ? "geht so" : n < 4.6 ? "ausreichend" : "schlecht";
    const klima = w.t != null || w.feuchte != null ? `<section class="card"><h3>Klima</h3><div class="rakl"><div class="w">${w.t != null ? `${num(w.t, 1)} °C` : `${w.feuchte} %`}<small>${[w.soll != null ? `gewünscht ${num(w.soll, 1)} °C` : "", w.feuchte != null && w.t != null ? `Feuchte ${w.feuchte} %` : "", w.co2 != null ? `CO₂ ${w.co2} ppm` : ""].filter(Boolean).join("<br>")}</small></div>${this._raNote(n, "g")}</div>${wort ? `<small class="mut">Komfort jetzt: ${wort}</small>` : ""}</section>` : "";
    const karten = K.map((k) => `<section class="card"><h3>${esc(k.titel)}</h3>${k.zeilen.map((z) => this._raZeile(z)).join("")}</section>`).join("");
    const T = S.t[r.id + S.tag], bis = (T && T.bis) || 24, band = (t, L, c) => (L ? `<span>${t}</span><span class="b" role="img" aria-label="${t}: ${L.length ? L.map(([a, b]) => `${Math.floor(a)} bis ${Math.ceil(b)} Uhr`).join(", ") : "heute nicht"}">${L.map(([a, b]) => `<i style="left:${(a / 24 * 100).toFixed(2)}%;width:${(Math.max(0.12, b - a) / 24 * 100).toFixed(2)}%;--c:${c}"></i>`).join("")}</span>` : "");
    const baender = T && !T.fehler ? band("Belegt", T.belegt, "var(--sw-fuell-gut,var(--sw-gut))") + band("Fenster", T.fenster, "var(--sw-fuell-info,var(--sw-info))") + band("Geheizt", T.heizung, "var(--sw-fuell-warnung,var(--sw-warnung))") : "";
    const mx = this._spnS().active && this._spnS().tier === "max", tagT = S.tag ? new Date(Date.now() - S.tag * 864e5).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }) : "Heute";
    const heute = `<div class="card raside" slot="seite"><h3>${S.tag ? esc(tagT) : "Heute"} im Raum</h3>${baender ? `<div class="rabd">${baender}<span class="s"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 Uhr</span></span></div>` : `<div class="n2leer">${!T ? "Wird geladen …" : T.fehler ? esc(T.fehler) : "Für diesen Raum gibt es keine Melder oder Fensterkontakte."}</div>`}${mx && baender ? `<div class="rabl"><button class="pillbtn" data-act="n2ratag" data-k="1" ${S.tag >= 30 ? "disabled" : ""}>‹ Tag davor</button><button class="pillbtn" data-act="n2ratag" data-k="-1" ${S.tag ? "" : "disabled"}>Tag danach ›</button></div>` : ""}</div>`;
    void bis;
    const lagez = [r.etage ? this._raEtage(r.etage) : "", r.m2 ? `${num(r.m2, 1).replace(",0", "")} m²` : ""].filter(Boolean).join(" · "), det = [r.hoehe ? `${num(r.hoehe / 100, 2)} m hoch` : "", r.richtung ? `Fenster nach ${this.constructor.RA_RI[r.richtung]}` : ""].filter(Boolean).join(", ");
    const ueber = `<div class="card raside" slot="seite"><h3>Über den Raum</h3><div class="raz"><i aria-hidden="true">${this._gx("flat", 26) || ""}</i><span><b>${lagez || esc(r.name)}</b><small>${det || "Größe und Richtung noch nicht eingetragen"}</small></span>${adm ? `<button class="lnk" data-act="n2raein" data-k="${esc(r.id)}">Ändern</button>` : ""}</div>${r.heizung ? `<button class="raz" data-act="n2rafh" data-k="${esc(r.heizung)}"><i aria-hidden="true">${this._gx("radiator", 26) || ""}</i><span><b>Heizplan und Verlauf</b><small>in Modul 1</small></span><em>›</em></button>` : ""}</div>`;
    return `<div class="rakopf rk1"><button class="pillbtn" data-act="n2rago" data-k="">‹ Alle Räume</button><span class="mut"></span>${adm ? `<button class="pillbtn" data-act="n2raein" data-k="${esc(r.id)}">Raum einstellen</button>` : ""}</div>
      <nav class="ratabs" aria-label="Räume">${D.raeume.map((x) => `<button class="${x.id === r.id ? "on" : ""}" ${x.id === r.id ? `aria-current="page"` : ""} data-act="n2rago" data-k="${esc(x.id)}">${esc(x.name)} <small>${x.w && x.w.t != null ? `${num(x.w.t, 1)}°` : "–"}</small></button>`).join("")}</nav>
      <sw-modulseite ${this._n2Kopf(this._n2Reg("ra"), l.text).replace(/ einstellungen.*$/, "")} ohne-titel>
      <div class="rako"><section class="rahe" aria-label="Lage">${u ? `<div class="bi" style="background-image:url('${esc(u)}')" aria-hidden="true"></div>` : ""}<div class="tx"><div class="chs">${chs.map(([t, c]) => `<span class="rach" style="--c:${F[c]}">${esc(t)}</span>`).join("")}</div><h2>${esc(l.titel)}</h2><p>${esc(l.text)}</p></div></section>
      <div class="rakg mitriss">${klima}${this._rsKarte(r)}${karten || (S.k[r.id] ? (klima ? "" : `<section class="card"><div class="n2leer">In diesem Raum ist noch kein Gerät. ${adm ? "Unter „Raum einstellen“ ordnest du welche zu." : ""}</div></section>`) : `<section class="card"><div class="n2leer">Wird geladen …</div></section>`)}</div></div>
      ${heute}${ueber}</sw-modulseite>`;
  }

  /* ---- Blätter: anlegen, einstellen, löschen, Umzug, Notfall, Einstellungen */
  _raAuf(art, x = {}) { if (!this._admin()) return; this._raB = { art, ...x }; this._raDaten(true); this._raNeu(); }
  _raZu0() { const b = this.shadowRoot.querySelector("sw-blatt.n2rab"); this._raB = null; if (b) b.offen = false; }
  _raEl() {
    const r = this.shadowRoot; let b = r.querySelector("sw-blatt.n2rab"); if (b) return b;
    b = document.createElement("sw-blatt"); b.className = "n2rab n2peb"; b.breite = 560; r.append(b);
    b.addEventListener("sw-schliessen", () => { const B = this._raB; this._raB = null; if (B && B.art === "riss" && B.geaendert) this._n2SaMeldung("Grundriss nicht gespeichert", () => { this._raB = B; this._raNeu(); }); });
    b.addEventListener("pointerdown", (e) => this._rsZeiger(e)); b.addEventListener("keydown", (e) => this._rsTaste(e)); b.addEventListener("change", (e) => { if (e.target.dataset && e.target.dataset.rsf && this._raB && this._raB.art === "riss") this._rsFeld(e.target); });
    b.addEventListener("change", (e) => { const i = e.target, B = this._raB; if (!B || !i.dataset || !i.dataset.raf) return; B.f[i.dataset.raf] = i.value; if (["etage", "bereich"].includes(i.dataset.raf)) { if (i.dataset.raf === "bereich") this._raBereich(i.value); this._raNeu(); } });
    b.addEventListener("input", (e) => { const i = e.target, B = this._raB; if (!B || !i.dataset) return; if (i.dataset.raf) B.f[i.dataset.raf] = i.value; if (i.dataset.raq != null) { B.q = i.value; const l = b.querySelector(".ragl"); if (l) l.innerHTML = this._raGeraete(); } });
    return b;
  }
  _raFeld(r) { return { name: r.name || "", etage: r.etage || "", etage_neu: "", bereich: r.bereich || "", bild: r.bild || "raum", m2: r.m2 ? String(r.m2).replace(".", ",") : "", hoehe: r.hoehe ? String(r.hoehe) : "", richtung: r.richtung || "", weg: r.weg || "" }; }
  _raBereich(id) {   /* Bereich gewählt: dessen freie Geräte anhaken */
    const B = this._raB, A = this._raS().d; if (!B || !A) return;
    const v = A.vorschlaege.find((x) => x.bereich === id); if (!v) return;
    v.geraete.forEach((e) => B.g.add(e)); if (!B.f.name) B.f.name = v.name; if (B.f.bild === "raum") B.f.bild = v.bild;
  }
  _raGeraete() {
    const B = this._raB, A = this._raS().d, M = this.constructor.RA_ART, q = (B.q || "").toLowerCase(), H = this._hass.states;
    if (!A) return `<div class="n2leer">Wird geladen …</div>`;
    const L = A.geraete.filter((g) => (q ? `${g.name} ${g.e} ${g.bereich}`.toLowerCase().includes(q) : B.g.has(g.e) || (B.alleG && !g.raum))), ord = Object.keys(M);
    L.sort((a, b) => B.g.has(b.e) - B.g.has(a.e) || ord.indexOf(a.art) - ord.indexOf(b.art));
    const wert = (g) => { const s = H[g.e]; if (!s) return ""; const a = s.attributes || {}; return g.art === "thermostat" ? (a.current_temperature != null ? `${num(a.current_temperature, 1)} °C` : "") : g.art === "fuehler" ? `${isNaN(parseFloat(s.state)) ? "–" : num(parseFloat(s.state), 1)} ${a.unit_of_measurement || ""}` : g.art === "fenster" ? (s.state === "on" ? "offen" : "zu") : ""; };
    const art = (g) => (g.art === "fenster" ? { opening: "Kontakt", door: "Tür", garage_door: "Garagentor" }[((H[g.e] || {}).attributes || {}).device_class] : "") || M[g.art][1];
    return L.slice(0, 60).map((g) => { const an = B.g.has(g.e), wo = g.raum && g.raum !== B.id ? this._raName(g.raum) : ""; return `<button class="n2sar" role="checkbox" aria-checked="${an}" data-act="n2rag" data-k="${esc(g.e)}"><i aria-hidden="true">${an ? "✓" : ""}</i><span><b>${esc(g.name)}</b><small>${art(g)}${wo ? `, jetzt in ${esc(wo)}` : g.bereich && !an ? `, Bereich ${esc(g.bereich)}` : ""}</small><code>${esc(g.e)}</code></span><em>${esc(wert(g))}</em></button>`; }).join("") || `<div class="n2leer">${q ? "Nichts gefunden." : "Noch kein Gerät ausgewählt."}</div>`;
  }
  _raNeu() {
    const B = this._raB; if (!B) return; const bl = this._raEl(), D = this._raStand(), A = this._raS().d, X = this.constructor; let titel = "", h = "", fuss = "";
    const feh = B.fehler ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>${esc(B.fehler)}</span></div>` : "", opt = (v, L) => L.map(([k, t]) => `<option value="${esc(k)}" ${v === k ? "selected" : ""}>${esc(t)}</option>`).join("");
    if (B.art === "raum") {
      const f = B.f, neu = !B.id, rz = (!neu && this._raRaum(B.id)) || {}; titel = neu ? "Raum anlegen" : `${B.name} einstellen`;
      const V = neu && A ? A.vorschlaege : [];
      const vor = V.length && !B.gewaehlt ? `<h4>Vorschläge aus Home Assistant</h4><div class="n2pec">${V.slice(0, 12).map((v) => `<button data-act="n2rav" data-k="${esc(v.bereich)}">${esc(v.name)}${v.geraete.length ? ` · ${v.geraete.length} ${v.geraete.length === 1 ? "Gerät" : "Geräte"}` : ""}</button>`).join("")}</div>` : "";
      const bild = `<div class="rabil" role="group" aria-label="Bild">${Object.entries(X.RA_BILD).map(([k, t]) => `<button class="${f.bild === k ? "on" : ""}" aria-pressed="${f.bild === k}" data-act="n2rabi" data-k="${k}">${this._raBi({ bild: k, w: {} })}${t}</button>`).join("")}</div>`;
      const et = [["", "keine Angabe"], ...D.etagen.map((e) => [e.id, e.name]), ...((A && A.etagen_ha) || []).filter((e) => !D.etagen.some((x) => x.name.toLowerCase() === e.name.toLowerCase())).map((e) => ["neu:" + e.name, e.name]), ["neu", "Neue Etage …"]];
      h = `${feh}${vor}${bild}<div class="rafs"><label>Name<input type="text" maxlength="40" data-raf="name" value="${esc(f.name)}" placeholder="z. B. Gästezimmer"></label>
        <div class="zw"><label>Etage<select data-raf="etage">${opt(f.etage, et)}</select></label><label>Bereich in Home Assistant<select data-raf="bereich">${opt(f.bereich, [["", "keiner"], ...((A && A.bereiche) || []).filter((b) => b.id === f.bereich || !D.raeume.some((r) => r.bereich === b.id)).sort((a, b) => a.name.localeCompare(b.name, "de")).map((b) => [b.id, b.name])])}</select></label></div>
        ${f.etage === "neu" ? `<label>Name der neuen Etage<input type="text" maxlength="40" data-raf="etage_neu" value="${esc(f.etage_neu)}" placeholder="z. B. Dachgeschoss"></label>` : ""}
        <div class="zw">${rz.riss ? `<label>Fläche in m²<input type="text" value="${esc(f.m2)}" disabled title="kommt aus dem Grundriss"></label>` : `<label>Fläche in m²<input type="text" inputmode="decimal" data-raf="m2" value="${esc(f.m2)}"></label>`}<label>Raumhöhe in cm<input type="text" inputmode="numeric" data-raf="hoehe" value="${esc(f.hoehe)}"></label></div>
        <label>Das größte Fenster zeigt nach<select data-raf="richtung">${opt(f.richtung, Object.entries(X.RA_RI))}</select></label></div>
        ${neu ? "" : `<h4>Grundriss</h4><button class="pillbtn" style="width:auto" data-act="n2rsauf" data-k="${esc(B.id)}">${rz.riss ? "Grundriss ändern" : "Raum zeichnen"}</button>`}
        <h4>Gehört in diesen Raum</h4><input class="n2saq" type="search" data-raq value="${esc(B.q || "")}" placeholder="Name oder Entität suchen …" aria-label="Name oder Entität suchen"><div class="n2peg ragl">${this._raGeraete()}</div><button class="lnk" data-act="n2ragall">${B.alleG ? "Nur ausgewählte zeigen" : "Alle Geräte ohne Raum zeigen"}</button>
        <div class="n2peh"><b aria-hidden="true">i</b><span>${neu ? "Mit Thermostat oder Fensterkontakt erscheint der Raum auch in Modul 1." : "Bereiche in Home Assistant bleiben unverändert."}</span></div>`;
      fuss = `${neu ? "" : `<button class="lnk" data-act="n2rawegf">Raum löschen</button>`}<button class="n2pek" data-act="n2razu">Abbrechen</button><button class="n2pek h" data-act="n2rasp" ${B.busy ? "disabled" : ""}>${B.busy ? "Einen Moment …" : neu ? "Raum anlegen" : "Speichern"}</button>`;
    } else if (B.art === "weg") {
      const N = B.n; titel = `${B.name} löschen?`;
      const zl = (L) => `<div class="n2peg" style="padding:4px 14px">${L.map(([s, t, u]) => this._raZeile({ s, t, u })).join("")}</div>`;
      h = !N ? `<div class="n2leer">Wird geladen …</div>` : N.letzter ? `<div class="n2peh rot" role="alert"><b aria-hidden="true">i</b><span>Das ist der letzte Raum mit Heizung oder Fenster. Ohne ihn liefe Strom &amp; Wärme nicht mehr. Lege zuerst einen anderen an.</span></div>`
        : `${feh}<p class="mut" style="margin:0 2px 12px">Die Geräte in Home Assistant bleiben. 30 Tage lang kannst du den Raum zurückholen.</p>${N.weg.length ? `<h4>Das fällt weg</h4>${zl(N.weg)}` : ""}${N.bleibt.length ? `<h4>Das bleibt</h4>${zl(N.bleibt)}` : ""}`;
      fuss = `<button class="n2pek" data-act="n2razu">Abbrechen</button>${N && !N.letzter ? `<button class="n2pek rawarn" data-act="n2rawegj" ${B.busy ? "disabled" : ""}>Löschen</button>` : ""}`;
    } else if (B.art === "umzug") {
      titel = "Räume übernehmen"; const F = D.fragen, ok = D.raeume.length - new Set(F.map((f) => f.raum)).size;
      const fr = (f) => { const v = B.a[f.id] !== false, k = (x) => esc(JSON.stringify([f.id, x])); return `<div class="rafr"><b>${f.art === "gleich" ? `Ist „${esc(f.a)}“ derselbe Raum wie „${esc(f.b)}“?` : `Wozu gehört „${esc(f.a)}“?`}</b><p>${f.art === "gleich" ? `In Modul 1 heißt er ${esc(f.a)}, im Grundriss ${esc(f.b)}. Beide gehören zum selben Bereich.` : "Der Raum steht nur im Grundriss und hat keinen Bereich in Home Assistant."}</p><span class="rasg">${(f.art === "gleich" ? ["Ja, ein Raum", "Nein, zwei Räume"] : ["Eigener Raum", "Weglassen"]).map((t, i) => `<button class="${v === !i ? "on" : ""}" aria-pressed="${v === !i}" data-act="n2rafr" data-k="${k(!i)}">${t}</button>`).join("")}</span></div>`; };
      h = `${feh}${F.map(fr).join("")}${ok ? `<h4>Eindeutig</h4><div class="n2peg" style="padding:4px 14px">${D.raeume.filter((r) => !F.some((f) => f.raum === r.id)).map((r) => this._raZeile({ s: "flat", t: r.name, u: [r.heizung ? "Modul 1" : "", this._raEtage(r.etage), r.m2 ? `${num(r.m2, 1)} m²` : ""].filter(Boolean).join(", "), w: "passt", art: "gut" })).join("")}</div>` : ""}`;
      fuss = `${D.sicherung ? `<button class="lnk" data-act="n2raplan">Alten Plan ansehen</button>` : ""}<button class="n2pek" data-act="n2razu">Später</button><button class="n2pek h" data-act="n2raumj" ${B.busy ? "disabled" : ""}>Übernehmen</button>`;
    } else if (B.art === "notfall") {
      titel = "Notfall-Blatt"; const N = B.f || (B.f = { ...((A && A.notfall) || {}) }); if (A && !B.w) { B.f = { ...A.notfall }; B.w = {}; D.raeume.forEach((r) => { B.w[r.id] = r.weg || ""; B.f["w:" + r.id] = r.weg || ""; }); }
      const f = B.f || N, t = (k, n, p) => `<label>${n}<input type="text" maxlength="160" data-raf="${k}" value="${esc(f[k] || "")}" placeholder="${p}"></label>`;
      h = !A ? `<div class="n2leer">Wird geladen …</div>` : `${feh}<p class="mut" style="margin:0 2px 12px">Räume und Melder füllt das Haus aus. Fluchtwege und Absperrhähne kennst nur du.</p><div class="rafs">${t("adresse", "Adresse", "Musterstraße 1, 12345 Ort")}${t("treffpunkt", "Treffpunkt", "z. B. Garage am Gehweg")}${t("absperren", "Absperren", "Wasser: Keller links, Gas: Hausanschluss")}${t("kontakt", "Kontakt", "z. B. Nachbarn 0123 456789")}</div><h4>Weg nach draußen</h4><div class="rafs">${D.raeume.filter((r) => r.bild !== "aussen").map((r) => t("w:" + r.id, r.name, "z. B. Treppe, Haustür")).join("")}</div>`;
      fuss = `<button class="n2pek" data-act="n2ranos">Speichern</button><button class="n2pek h" data-act="n2ranod">Speichern und drucken</button>`;
    } else if (B.art === "einst") {
      titel = "Räume";
      h = `<div class="n2peg" style="padding:4px 14px"><div class="n2per o"><span><b>Raum-Sensoren in Home Assistant</b><small>Fläche, Temperatur, Feuchte, Lampen, Fenster und Belegung je Raum. Namen und Verlauf bleiben gleich.</small></span><button class="sw ${D.sensoren ? "on" : ""}" role="switch" aria-checked="${!!D.sensoren}" aria-label="Raum-Sensoren" data-act="n2rasen"></button></div></div>
        <h4>Etagen</h4><div class="rafs">${D.etagen.map((e, i) => `<div class="zw" style="grid-template-columns:1fr auto auto"><input type="text" maxlength="40" data-raf="e:${esc(e.id)}" value="${esc((B.f && B.f["e:" + e.id]) ?? e.name)}" aria-label="Name der Etage"><button class="pillbtn" data-act="n2raeh" data-k="${i}" ${i ? "" : "disabled"} aria-label="${esc(e.name)} nach oben">↑</button><button class="pillbtn" data-act="n2raex" data-k="${esc(e.id)}" ${D.raeume.some((r) => r.etage === e.id) ? "disabled" : ""} aria-label="${esc(e.name)} entfernen">✕</button></div>`).join("") || `<div class="n2leer">Noch keine Etagen. Sie entstehen beim Anlegen eines Raums.</div>`}</div>
        ${D.fragen.length ? `<button class="lnk" data-act="n2raum">Räume übernehmen: ${D.fragen.length} offen</button>` : ""}<h4>Weiteres</h4><div class="n2peg" style="padding:4px 14px"><button class="raz" data-act="n2rano"><i aria-hidden="true">${this._gx("shield", 26) || ""}</i><span><b>Notfall-Blatt</b><small>Räume, Melder und Fluchtwege zum Drucken</small></span><em>›</em></button>${D.sicherung ? `<button class="raz" data-act="n2raplan"><i aria-hidden="true">${this._gx("house", 26) || ""}</i><span><b>Früherer Grundriss</b><small>gesichert als Bild und Datei</small></span><em>›</em></button>` : ""}</div>`;
      fuss = `<button class="n2pek h" data-act="n2raets">Fertig</button>`;
    } else if (B.art === "plan") {
      titel = "Früherer Grundriss"; h = B.svg ? `<p class="mut" style="margin:0 2px 12px">Der gezeichnete Plan aus 2026.12. Er liegt auch im Ordner „strom_waerme_sicherung“ von Home Assistant.</p><img alt="Früherer Grundriss" style="width:100%;border-radius:14px;background:#fff" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(B.svg)}">` : `<div class="n2leer">${B.svg === "" ? "Die Datei wurde nicht gefunden." : "Wird geladen …"}</div>`;
      fuss = B.svg ? `<button class="n2pek" data-act="n2rapls" data-k="json">Datei sichern</button><button class="n2pek h" data-act="n2rapls" data-k="svg">Bild sichern</button>` : "";
    }
    if (B.art === "riss") ({ titel, h, fuss } = this._rsBlatt());
    bl.breite = B.art === "riss" ? 860 : 560; bl.titel = titel; const html = h + (fuss ? `<div slot="fuss" class="n2pef n2saf">${fuss}</div>` : ""); if (bl._html !== html) { bl.innerHTML = html; bl._html = html; }
    if (!bl.offen) bl.offen = true;
  }
  _raTun(act, x, dann) {
    const B = this._raB; if (B) { B.busy = true; B.fehler = ""; this._raNeu(); }
    return this._hass.callWS({ type: "fenster_heizung/raeume_act", act, ...x }).then((r) => { if (r.stand) { this._raD = r.stand; } this._raS().k = {}; this._raDaten(true); if (dann) dann(r); this._render(); return r; })
      .catch((e) => { const t = (e && e.message) || "Das hat nicht geklappt."; if (this._raB) { this._raB.busy = false; this._raB.fehler = t; this._raNeu(); } else this._n2SaMeldung(t); });
  }
  _raEtFelder() { const D = this._raStand(), f = (this._raB && this._raB.f) || {}; return D.etagen.map((e, i) => ({ id: e.id, name: f["e:" + e.id] || e.name, stufe: i })); }
  _raNotSenden(dann) {
    const f = this._raB.f, wege = {}; Object.keys(f).filter((k) => k.startsWith("w:")).forEach((k) => { wege[k.slice(2)] = f[k]; });
    return this._raTun("einstellen", { daten: { notfall: { adresse: f.adresse, treffpunkt: f.treffpunkt, absperren: f.absperren, kontakt: f.kontakt }, wege } }, () => { this._raZu0(); if (dann) dann(f); else this._n2SaMeldung("Notfall-Blatt gespeichert"); });
  }
  _raNotDruck(f) {
    const D = this._raStand(), G = (this._raS().d || {}).geraete || [], H = this._hass.states, K = { smoke: "Rauch", heat: "Hitze", carbon_monoxide: "CO", gas: "Gas", moisture: "Wasser", safety: "Sicherheit" };
    const mel = (r) => [...new Set(G.filter((g) => g.raum === r.id && g.art === "melder").map((g) => K[((H[g.e] || {}).attributes || {}).device_class] || "Melder"))].join(", ") || "–";
    const z = this._raGruppen(D.raeume.filter((r) => r.bild !== "aussen")).flatMap((g) => g.r.map((r) => `<tr><td><b>${esc(g.name ? `${g.name} · ${r.name}` : r.name)}</b></td><td>${esc(mel(r))}</td><td>${esc(r.weg || "")}</td></tr>`)).join("");
    const w = window.open("", "_blank"); if (!w) { this._n2SaMeldung("Der Browser hat das Druckfenster blockiert"); return; }
    w.document.write(`<!DOCTYPE html><html lang="de"><meta charset="utf-8"><title>Notfall-Blatt</title><style>@page{size:A4;margin:14mm}body{font:15px/1.5 system-ui,sans-serif;color:#17212f;margin:0}h1{font-size:30px;margin:0;flex:1}header{display:flex;align-items:baseline;border-bottom:4px solid #c2410c;padding-bottom:10px}.k{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0}.k div{background:#fdf3ec;border-radius:12px;padding:10px 14px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.k b{display:block;font-size:22px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:8px 8px 8px 0;border-bottom:1px solid #ccd5e0;vertical-align:top}th{color:#c2410c}</style><header><h1>Notfall-Blatt</h1><span>${esc(f.adresse || "")}<br>Stand ${new Date().toLocaleDateString("de-DE")}</span></header><div class="k"><div>Feuerwehr, Notarzt<b>112</b></div><div>Polizei<b>110</b></div><div>Treffpunkt<b>${esc(f.treffpunkt || "–")}</b></div></div><table><tr><th>Raum</th><th>Melder</th><th>Weg nach draußen</th></tr>${z}</table>${f.absperren ? `<p><b>Absperren:</b> ${esc(f.absperren)}</p>` : ""}${f.kontakt ? `<p><b>Kontakt:</b> ${esc(f.kontakt)}</p>` : ""}</html>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  }
  _n2RaAct(a, k) {
    const S = this._raS(), B = this._raB;
    if (a === "n2rago") { this._raGo(k); return true; }
    if (a === "n2raans") { S.ans = k; this._render(); return true; }
    if (a === "n2raet") { S.et = k; this._render(); return true; }
    if (a === "n2ratag") { S.tag = Math.max(0, Math.min(30, S.tag + +k)); this._render(); if (!S.t[S.raum + S.tag]) this._raTagHole(); return true; }
    if (a === "n2rafh") { this._mdActiveSet("fh"); this._render(); setTimeout(() => { const el = this.shadowRoot.querySelector(`[data-rid="${k}"]`); if (el) el.scrollIntoView({ block: "center" }); }, 150); return true; }
    if (a === "n2rali") { this._schalte(k, !this._istAn(k, (this._hass.states || {})[k])); return true; }
    if (!this._admin()) return true;
    if (a === "n2raxopen") { this._raAuf("einst", { f: {} }); return true; }
    if (a === "n2raneu") { this._raAuf("raum", { id: "", f: this._raFeld({}), g: new Set() }); return true; }
    if (a === "n2raein") { const r = this._raRaum(k); if (!r) return true; this._raAuf("raum", { id: k, name: r.name, f: this._raFeld(r), g: null }); const B2 = this._raB; B2.g = new Set(); this._hass.callWS({ type: "fenster_heizung/raeume_daten" }).then((d) => { S.d = d; if (this._raB === B2) { d.geraete.filter((g) => g.raum === k).forEach((g) => B2.g.add(g.e)); B2.bereit = true; this._raNeu(); } }).catch(() => {}); return true; }
    if (a === "n2raum") { this._raAuf("umzug", { a: {} }); return true; }
    if (a === "n2rano") { this._raAuf("notfall"); return true; }
    if (a === "n2raplan") { this._raAuf("plan"); const B2 = this._raB; this._hass.callWS({ type: "fenster_heizung/raeume_plan" }).then((r) => { B2.svg = r.inhalt || ""; B2.n = r.name; if (this._raB === B2) this._raNeu(); }).catch(() => { B2.svg = ""; this._raNeu(); }); return true; }
    if (a === "n2rapls") { this._hass.callWS({ type: "fenster_heizung/raeume_plan", art: k }).then((r) => { const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([r.inhalt], { type: k === "svg" ? "image/svg+xml" : "application/json" })); l.download = r.name; l.click(); }); return true; }
    if (a === "n2rahol") { this._raTun("zurueckholen", { raum: k }, () => this._n2SaMeldung("Der Raum ist wieder da")); return true; }
    if (!B) return true;
    if (a === "n2razu") { this._raZu0(); return true; }
    if (a === "n2rav") { B.gewaehlt = true; const v = S.d.vorschlaege.find((x) => x.bereich === k); B.f = { ...B.f, name: v.name, bereich: k, bild: v.bild, etage: (this._raStand().etagen.find((e) => e.id === v.etage) || {}).id || (() => { const e = (S.d.etagen_ha || []).find((x) => x.id === v.etage); return e ? "neu:" + e.name : ""; })() }; v.geraete.forEach((e) => B.g.add(e)); this._raNeu(); return true; }
    if (a === "n2rabi") { B.f.bild = k; this._raNeu(); return true; }
    if (a === "n2rag") { if (B.g.has(k)) B.g.delete(k); else B.g.add(k); this._raNeu(); return true; }
    if (a === "n2ragall") { B.alleG = !B.alleG; this._raNeu(); return true; }
    if (a === "n2rasp") {
      if (B.busy || (B.id && !B.bereit)) return true;
      const f = B.f, d = { name: f.name, bereich: f.bereich, bild: f.bild, m2: f.m2, hoehe: f.hoehe, richtung: f.richtung, geraete: [...B.g] };
      if (f.etage === "neu") { if (!f.etage_neu.trim()) { B.fehler = "Bitte gib der neuen Etage einen Namen."; this._raNeu(); return true; } d.etage_neu = f.etage_neu; } else if (f.etage.startsWith("neu:")) d.etage_neu = f.etage.slice(4); else d.etage = f.etage;
      this._raTun("speichern", { raum: B.id, daten: d }, (r) => { const neu = !B.id; this._raZu0(); this._n2SaMeldung(neu ? `„${f.name}“ angelegt` : "Gespeichert"); if (neu) this._raGo(r.raum); }); return true;
    }
    if (a === "n2rawegf") { const id = B.id, n = B.name; this._raB = { art: "weg", id, name: n }; const B2 = this._raB; this._raNeu(); this._hass.callWS({ type: "fenster_heizung/raeume_daten", raum: id }).then((d) => { B2.n = d.nutzung; if (this._raB === B2) this._raNeu(); }); return true; }
    if (a === "n2rawegj") { const id = B.id, n = B.name; this._raTun("loeschen", { raum: id }, () => { this._raZu0(); S.raum = ""; this._n2SaMeldung(`„${n}“ gelöscht`, () => this._raTun("zurueckholen", { raum: id })); }); return true; }
    if (a === "n2rafr") { const [id, v] = JSON.parse(k); B.a[id] = v; this._raNeu(); return true; }
    if (a === "n2raumj") { const an = {}; this._raStand().fragen.forEach((f) => { an[f.id] = B.a[f.id] !== false; }); this._raTun("umzug", { daten: an }, () => { this._raZu0(); this._n2SaMeldung("Deine Räume sind übernommen"); }); return true; }
    if (a === "n2ranos") { this._raNotSenden(); return true; }
    if (a === "n2ranod") { this._raNotSenden((f) => this._raNotDruck(f)); return true; }
    if (a === "n2rasen") { this._raTun("einstellen", { daten: { sensoren: !this._raStand().sensoren } }, () => { B.busy = false; this._raNeu(); }); return true; }
    if (a === "n2raeh") { const E = this._raEtFelder(), i = +k; [E[i - 1], E[i]] = [E[i], E[i - 1]]; B.f = {}; this._raTun("einstellen", { daten: { etagen: E.map((e, n) => ({ ...e, stufe: n })) } }, () => { B.busy = false; this._raNeu(); }); return true; }
    if (a === "n2raex") { this._raTun("einstellen", { daten: { etagen: this._raEtFelder().filter((e) => e.id !== k) } }, () => { B.busy = false; this._raNeu(); }); return true; }
    if (a === "n2raets") { const E = this._raEtFelder(), D = this._raStand(); if (E.some((e, i) => e.name !== D.etagen[i].name)) this._raTun("einstellen", { daten: { etagen: E } }, () => this._raZu0()); else this._raZu0(); return true; }
    return false;
  }
