  /* ================= next2 N12: Modul 6 Rollläden & Beschattung in der Schablone =================
     v0.8: Haus mit Fenstern und Sonnenbahn in 3D (Paket „szene“, 12cn3), Tagesplan, Automatik (Hitze, morgens und abends, Sonnenwärme), Fluchtweg und Tablet-Modus. Markise in 12cn2. Gefahren und
     entschieden wird im Backend (beschattung.py, beschattung_zeiten.py, beschattung_sonne.py), der Stand kommt über das Abo „beschattung“. */
  static RB_SEITE = { S: ["Süden", "Süd"], W: ["Westen", "West"], O: ["Osten", "Ost"], N: ["Norden", "Nord"] };
  static RB_RI = [["N", "Norden"], ["NO", "Nordosten"], ["O", "Osten"], ["SO", "Südosten"], ["S", "Süden"], ["SW", "Südwesten"], ["W", "Westen"], ["NW", "Nordwesten"]];
  static RB_LAND = [["", "nur bundesweite"], ["BW", "Baden-Württemberg"], ["BY", "Bayern"], ["BE", "Berlin"], ["BB", "Brandenburg"], ["HB", "Bremen"], ["HH", "Hamburg"], ["HE", "Hessen"], ["MV", "Mecklenburg-Vorpommern"], ["NI", "Niedersachsen"], ["NW", "Nordrhein-Westfalen"], ["RP", "Rheinland-Pfalz"], ["SL", "Saarland"], ["SN", "Sachsen"], ["ST", "Sachsen-Anhalt"], ["SH", "Schleswig-Holstein"], ["TH", "Thüringen"], ["AT", "Österreich"], ["-", "keine"]];
  _n2RbAn() { return this._n2SchabloneAn(); }
  _rbAbo() {
    const D = globalThis.swNext2 && globalThis.swNext2.daten; if (!D || this._rbAb || !this._hass) return;
    const nimm = () => { const w = D.stand("beschattung").wert; if (w && w.cfg) this._rbD = w; };
    this._rbAb = D.abo("beschattung", () => { nimm(); if (!this._modal && this._rbDa() && !this._stOpen && !this._rbZieh) this._render(); });
    nimm();
  }
  _rbDa() { return this._mdActive() === "rb" || !!(this._tm2Shows && this._tm2Shows("rb")); }
  _rbAu(D) { return D.auto || { noch: [], morgen: [], hell: null, dunkel: null, feiertag: "" }; }
  static RB_WARUM = { hell: "Es wird hell", frueh: "Es ist hell", dunkel: "Es wird dunkel", spaet: "späteste Uhrzeit", zeit: "nach Uhrzeit", hitze: "Hitzeschutz", sonneweg: "Sonne ist weg", urlaub: "Urlaub, jeden Tag anders" };
  /* „7 Rollläden schließen“ oder „Bad öffnet“ */
  _rbGr(g) { const n = g.namen.length, p = g.ziel > 0 && g.ziel < 97 ? ` zu ${g.ziel}\u00a0%` : ""; return n === 1 ? `${g.namen[0]} ${g.ziel ? "schließt" : "öffnet"}${p}` : `${n} Rollläden ${g.ziel ? "schließen" : "öffnen"}${p}`; }
  _rbSf(D, k) { return (D.cfg[k] || {}).stufe || "aus"; }
  _rbNix(D) { return ["zeiten", "hitze", "waerme"].every((k) => this._rbSf(D, k) === "aus") && !(D.auto && D.auto.urlaub && this._rbSf(D, "urlaub") === "steuern"); }
  /* Unterzeile eines Rollladens: was die Automatik mit ihm vorhat */
  _rbWas(x, lang, kurz) {
    if (this._rbNix(this._rbD) || !x.probe) return "";
    if (x.ruht) { const w = x.weil || "von Hand"; return lang ? `${w}, ruht bis ${this._rbUhr(x.ruht)} Uhr` : w; }
    if (x.sperr && x.sperr.wartet) return x.sperr.text;
    const f = (x.plan || [])[0], z = f && f[3] === false ? "würde um" : "", sch = f && f[1] > 0 && f[1] < 97;
    if (f && x.hitze && f[2] === "sonneweg") return `${kurz ? "Hitze" : "Hitzeschutz"} bis ${this._rbUhr(f[0])}`;
    if (f && sch) return z ? `${z} ${this._rbUhr(f[0])} Schatten geben` : `${kurz ? "Hitze" : "Schatten"} ab ${this._rbUhr(f[0])}`;
    if (f && kurz) return `${f[1] ? "zu" : "auf"} um ${this._rbUhr(f[0])}`;
    if (f) return z ? `${z} ${this._rbUhr(f[0])} ${f[1] ? "schließen" : "öffnen"}` : `${f[1] ? "schließt" : "öffnet"} um ${this._rbUhr(f[0])}`;
    return x.sperr ? x.sperr.text : x.ohne ? (kurz ? "ohne Kontakt" : "schließt nicht von selbst") : "";
  }
  _rbSt(z) { return z == null ? "unbekannt" : z >= 97 ? "zu" : z <= 3 ? "offen" : `${z} % zu`; }
  _rbUhr(t) { const d = new Date(t * 1000); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; }
  _rbReihe() { return ["S", "W", "O", "N"]; }
  /* Fenster im Raumbild: In allen Bildern sitzt es an derselben Stelle, der Rollladen wird darübergezeichnet */
  _rbBild(x, id) {
    const P = [[72.3, 49.7], [134.4, 51.8]], y0 = 43.2, h = 113.6, z = Math.max(0, Math.min(100, x.zu || 0)), b = h * z / 100, auf = x.offen === true && x.bild !== "aussen", n = `rbc${String(id).replace(/\W/g, "")}`;
    const lam = (a, w) => Array.from({ length: Math.ceil(b / 7.1) }, (_, k) => `<path d="M${a} ${(y0 + b - k * 7.1).toFixed(1)}h${w}" stroke="#7d8997" stroke-width="1.5"/><path d="M${a} ${(y0 + b - k * 7.1 - 5.4).toFixed(1)}h${w}" stroke="#dbe2ea" stroke-width="1.1"/>`).join("");
    const f = P.map(([a, w], i) => `<clipPath id="${n}${i}"><rect x="${a}" y="${y0}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${n}${i})">${x.sonne ? `<rect x="${a}" y="${y0}" width="${w}" height="${h}" fill="#ffd34d" opacity=".34"/>` : ""}${b ? `<rect x="${a}" y="${y0}" width="${w}" height="${b.toFixed(1)}" fill="#aeb8c4"/>${lam(a, w)}<rect x="${a}" y="${(y0 + b - 2.6).toFixed(1)}" width="${w}" height="3.4" fill="#66717e"/>` : ""}</g>`).join("");
    return `<svg class="rbb" viewBox="44 22 226 142" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(`${x.name}: ${this._rbSt(x.zu)}${auf ? ", Fenster offen" : ""}`)}"><image href="/fenster_heizung_static/img/raum/${esc(x.bild)}${auf && !b ? "-auf" : ""}.webp" width="640" height="293"/>${auf && !b ? "" : f}</svg>`;
  }
  _rbHin(t, art = "", kn = "") { return `<div class="n2peh ${art}" role="${art === "rot" ? "alert" : "note"}"><b aria-hidden="true">${art ? "!" : "i"}</b><span>${t}${kn}</span></div>`; }
  /* Knöpfe eines Rollladens; während der Fahrt wird der passende zu „Stopp“ */
  _rbKn(x) {
    const S = this._rbD.cfg.schatten, f = x.faehrt != null || x.bewegt, tot = !x.da || !x.probe || this._rbBusy === x.e;
    const kn = (z, t, an) => { const ziel = z === "schatten" ? S : z, hier = f && x.halt && (x.faehrt != null ? x.faehrt === ziel : z === 0); return hier ? `<button class="rbk halt" data-act="n2rbst" data-k="${esc(x.e)}">Stopp</button>` : `<button class="rbk${an && !f ? " on" : ""}" data-act="n2rbf" data-k="${esc(x.e)}|${z}" ${tot ? "disabled" : ""} aria-label="${esc(`${x.name}: ${t}`)}">${t}</button>`; };
    return `<div class="rbks">${kn(0, "Auf", x.zu === 0)}${kn(100, "Zu", x.zu === 100)}${x.schatten ? kn("schatten", "Schatten", x.zu != null && Math.abs(x.zu - S) <= 3) : ""}</div>`;
  }
  _rbKarte(x) {
    const f = x.faehrt != null || x.bewegt, E = this._rbE && this._rbE.e === x.e ? this._rbE : null;
    const chip = x.fehler ? ["schlecht", "Störung"] : !x.da ? ["schlecht", "nicht erreichbar"] : !x.probe ? ["warnung", "Fahrprobe fehlt"] : x.offen ? ["warnung", x.tuer ? "Tür ist offen" : "Fenster offen"] : x.offen === null && x.tuer ? ["warnung", "Kontakt antwortet nicht"] : x.hitze ? ["gut", "Hitzeschutz"] : x.sonne ? ["sonne", "Sonne am Fenster"] : ["gut", "bereit"];
    return `<div class="rbf">${this._rbBild(x, x.e)}<div class="rbz"><b>${esc(x.name)}</b><b>${x.da ? this._rbSt(x.zu) : "–"}</b></div><small>${x.fehler ? esc(x.fehler) : f ? `fährt gerade${x.faehrt != null ? `, Ziel: ${this._rbSt(x.faehrt)}` : ""}` : [x.raum && x.raum !== x.name ? esc(x.raum) : "", esc(this._rbWas(x, true))].filter(Boolean).join(", ")}${!f && x.ruht && !this._rbNix(this._rbD) ? ` <button class="lnk rbfr" data-act="n2rbfrei" data-k="${esc(x.e)}" aria-label="${esc(`${x.name}: Automatik wieder einschalten`)}">Automatik an</button>` : ""}</small><span class="rbc ${chip[0]}"><i aria-hidden="true"></i>${chip[1]}</span>
      ${x.probe || !this._admin() ? this._rbKn(x) : `<div class="rbks"><button class="rbk on" style="grid-column:1/-1" data-act="n2rbpr" data-k="${esc(x.e)}">Fahrprobe starten</button></div>`}
      ${E ? this._rbHin(esc(E.text), E.trotz ? "warn" : "rot", E.trotz ? `<button class="n2pek" data-act="n2rbt">Trotzdem fahren</button>` : "") : ""}</div>`;
  }
  _rbLage(D) {
    const L = D.laeden, W = D.wetter, feh = L.filter((x) => x.fehler), un = L.filter((x) => x.zu >= 97).length, tl = L.filter((x) => x.zu > 3 && x.zu < 97).length, so = L.filter((x) => x.sonne).length, fa = L.filter((x) => x.faehrt != null).length;
    const mk = this._mkL(D), mr = mk.find((m) => m.fehler) || mk.find((m) => m.gruende.length && (m.pos == null || m.pos > 3) && (m.stufe === "knoepfe" || !m.da));
    if (mr) return [`${mr.name} braucht Hilfe`, mr.fehler || `${mr.gruende[0].text}. Fahr sie jetzt ein.`];
    if (!L.length && mk.length) return [`${mk[0].name} ist ${this._mkSt(mk[0].pos, mk[0])}`, this._mkSatz(mk[0]) || "Rollläden kannst du in den Einstellungen dazunehmen."];
    if (!L.length) return ["Noch kein Rollladen ausgewählt", "Wähl aus, welche Rollläden aus Home Assistant dieses Modul fahren darf."];
    if (feh.length) return [`${feh[0].name} braucht Hilfe`, feh[0].fehler];
    if (D.hitze && D.hitze.rauch) return ["Rauchalarm", "Die Rollläden sind als Fluchtweg oben."];
    if (W.sturm) return ["Es stürmt", D.cfg.sturm === "aus" ? "Lass keinen Rollladen auf halber Höhe stehen." : "Kein Rollladen bleibt auf halber Höhe."];
    if (W.frost && D.cfg.laeden.some((x) => !x.geschuetzt)) return ["Kalt und nass", "Ein Rollladen könnte angefroren sein. Schau nach, bevor du fährst."];
    if (fa) return [`${fa === 1 ? "Ein Rollladen fährt" : `${fa} Rollläden fahren`}`, "Anhalten geht jederzeit."];
    const t = un === L.length ? "Alles zu" : !un && !tl ? "Alles offen" : `${un + tl} von ${L.length} unten`;
    const g = this._rbAu(D).noch.find((y) => y.echt !== false), hi = L.filter((x) => x.hitze);
    if (hi.length) { const S = [...new Set(hi.map((x) => x.seite))]; return [S.length === 1 && S[0] ? `Der ${this.constructor.RB_SEITE[S[0]][0]} bleibt kühl` : "Die Hitze bleibt draußen", `${hi.length === 1 ? "Ein Rollladen hält" : `${hi.length} Rollläden halten`} die Sonne ab.${g ? ` Um ${this._rbUhr(g.t)} Uhr: ${this._rbGr(g)}.` : ""}`]; }
    if (g) return [t, `Um ${this._rbUhr(g.t)} Uhr: ${this._rbGr(g)}.`];
    return [t, so ? `Die Sonne scheint gerade auf ${so === 1 ? "ein Fenster" : `${so} Fenster`}.` : D.sonne.h > 0 ? "Gerade scheint auf kein Fenster die Sonne." : "Die Sonne ist untergegangen."];
  }
  _n2RbPage() {
    this._rbAbo();
    const D = this._rbD, R = this._n2Reg("rb"); if (!D) return this._n2Leer(R, "Die Rollläden werden geladen.");
    const J = (x) => esc(JSON.stringify(x)), L = D.laeden, adm = this._admin(), tab = ["plan", "auto"].includes(this._rbTb) ? this._rbTb : "haus", o = this._out(), t = D.wetter.t != null ? D.wetter.t : o.t, [kopf, satz] = this._rbLage(D);
    const ri = this.constructor.RB_RI[Math.round(D.sonne.a / 45) % 8][1], unten = L.filter((x) => x.zu > 3).length, offen = L.filter((x) => x.offen).length;
    const mo = D.sonne.h < -0.8 ? this._rbhMond(Date.now() / 1000) : null, bil = [mo ? { titel: "Mond", wert: String(mo.prozent), einheit: "%", art: "info", vergleich: mo.name } : { titel: "Sonne", wert: D.sonne.h > 0 ? num(D.sonne.h, 0) : "–", einheit: D.sonne.h > 0 ? "°" : "", art: D.sonne.h > 0 ? "sonne" : "info", vergleich: D.sonne.h > 0 ? `im ${ri}` : "untergegangen" }, { titel: "Draußen", wert: t != null ? num(t, t % 1 ? 1 : 0) : "–", einheit: t != null ? "°C" : "", art: D.wetter.frost ? "warnung" : "info", vergleich: D.wetter.sturm ? "Sturm" : D.wetter.frost ? "kalt und nass" : D.hitze && D.hitze.hoch != null ? `heute bis ${num(D.hitze.hoch, 0)} °C` : D.wetter.da ? "aus Modul 9" : "Modul 9 ist aus" },
      { titel: "Unten", wert: L.length ? String(unten) : "–", einheit: L.length ? `von ${L.length}` : "", art: "info", vergleich: L.length ? "ganz oder teilweise" : "noch keiner ausgewählt" }, { titel: "Fenster offen", wert: String(offen), einheit: "", art: offen ? "warnung" : "gut", vergleich: offen ? L.filter((x) => x.offen).map((x) => x.name).slice(0, 2).join(", ") : "an diesen Rollläden" }];
    const reiter = `<div slot="steuerung" class="rasg rbt" role="tablist">${[["haus", "Haus"], ["plan", "Tagesplan"], ["auto", "Automatik"]].map(([k, n]) => `<button role="tab" class="${k === tab ? "on" : ""}" aria-selected="${k === tab}" data-act="n2rbtab" data-k="${k}">${n}</button>`).join("")}</div>`;
    const alle = L.some((x) => x.probe) ? `<div class="rbks"><button class="rbk" data-act="n2rba" data-k="auf" ${this._rbBusy ? "disabled" : ""}>Alle hoch</button><button class="rbk" data-act="n2rba" data-k="stopp">Stopp</button><button class="rbk" data-act="n2rba" data-k="zu" ${this._rbBusy ? "disabled" : ""}>Alle runter</button></div>` : adm && (L.length || !this._mkL(D).length) ? `<div class="rbse"><button class="pillbtn pri" data-act="${L.length ? "n2rbpr" : "n2rbwahl"}">${L.length ? "Fahrprobe starten" : "Rollläden auswählen"}</button></div>` : "";
    const nicht = this._rbN && this._rbN.length ? this._rbHin(`Nicht gefahren: ${this._rbN.map((x) => `<b>${esc(x.name)}</b> (${esc(x.text)})`).join(" ")}`, "warn", `<button class="n2pek" data-act="n2rbnz">Verstanden</button>`) : "";
    const zeile = (s) => { const Z = this._rbhSonne(D, s), n = L.filter((x) => this._rbhWo(x) === s).length; return `<div class="raz"><i aria-hidden="true">${this._gx("sun", 26) || ""}</i><span><b>${this._rbhN(s)}</b><small>${n === 1 ? "1 Rollladen" : n ? `${n} Rollläden` : "kein Rollladen"}</small></span><em>${Z.map((z) => `${this._rbUhr(z[0])} bis ${this._rbUhr(z[1])}`).join("<br>") || "keine Sonne"}</em></div>`; };
    const seiten = `<div class="card raside" slot="seite"><h3>Sonne je Seite, heute</h3>${["O", "S", "W", "N"].map(zeile).join("")}</div>${adm ? `<div class="card raside" slot="seite"><h3>Steht etwas im Weg?</h3><p class="btp">Nachbarhaus, Baum oder Hügel: Stell je Seite ein, ab welcher Höhe die Sonne darüber kommt.</p><button class="lnk" data-act="n2rbopen">Einstellen ›</button></div>` : ""}`;
    const verb = this._n2Verbunden([["wx", "weather", "meldet Sturm und Frost"], ["fh", "radiator", "kennt offene Fenster"], ["ra", "flat", "kennt Raum und Himmelsrichtung"], ["sp", "sun", "liefert die Prognose"], ["sf", "shield", "meldet Rauch"], ["wa", "wrench", "nutzt die Fahrten"]]);
    return `<sw-modulseite class="n2rb" modul="rb" symbol="shutter" titel="Rollläden &amp; Beschattung" satz="${esc(L.length || this._mkL(D).length ? `${kopf}. ${satz}` : satz)}" ${adm ? `einstellungen data-n2act="rbxopen"` : ""}>
      ${reiter}${innerWidth < 700 ? "" : `<sw-bilanz slot="bilanz" werte="${J(bil)}"></sw-bilanz>`}<div class="n2kpk" style="display:grid;gap:16px;min-width:0">${tab === "plan" ? this._rbPlan(D, adm) : tab === "auto" ? this._rbAuto(D, adm) : this._rbhSeite(D, adm, kopf, satz, alle, nicht)}</div>
      ${tab !== "auto" ? this._rbNoch(D) : this._rbQuelle(D)}${this._n2PeModul("rb")}${tab === "haus" && L.length ? seiten : ""}
      ${verb.length ? `<sw-verbunden slot="seite" eintraege="${J(verb)}" module="${J(this._mdList().map((m) => m.id))}"></sw-verbunden>` : ""}
    </sw-modulseite>`;
  }

  /* ---- Heute noch: die nächsten Fahrten, danach die von morgen */
  _rbNochZ(D, max = 5) {
    const A = this._rbAu(D), L = A.noch.length ? A.noch : A.morgen, sym = (g) => (g.ziel && g.grund !== "hitze" ? "moon" : "sun");
    return [A.noch.length ? "Heute noch" : "Morgen", L.slice(0, max).map((g) => `<div class="raz${g.echt === false ? " bl" : ""}"><i aria-hidden="true">${this._gx(sym(g), 26) || ic(sym(g), 24)}</i><span><b>${esc(this._rbGr(g))}</b><small>${this.constructor.RB_WARUM[g.grund] || ""}${g.namen.length > 1 && g.namen.length < 4 ? `: ${esc(g.namen.join(", "))}` : ""}</small></span><em>${this._rbUhr(g.t)}</em></div>`)];
  }
  /* Steht etwas in der Liste, das nur angezeigt wird? */
  _rbNur(D) { const A = this._rbAu(D), L = A.noch.length ? A.noch : A.morgen, n = L.filter((g) => g.echt === false).length; return !n ? "" : n === L.length ? "Nur angezeigt. Gefahren wird nichts." : "Blass: nur angezeigt."; }
  _rbNoch(D) {
    if (!D.laeden.length) return ""; const [t, Z] = this._rbNochZ(D), st = this._rbNix(D) ? "aus" : "";
    return `<div class="card raside" slot="seite"><h3>${t}</h3>${st === "aus" ? `<p class="btp">Von selbst fährt gerade nichts.</p><button class="lnk" data-act="n2rbtab" data-k="auto">Automatik ansehen ›</button>` : `${Z.join("") || `<p class="btp">Es steht nichts an.</p>`}${this._rbNur(D) ? `<p class="btp mut">${this._rbNur(D)}</p>` : ""}`}</div>`;
  }
  /* ---- Tagesplan: links vom Strich, was war, rechts, was kommt. Zeiten in Prozent des Tages, damit auch die Zeitumstellung passt. */
  _rbSpur(x, D) {
    const B = D.sonne.bogen, t0 = B[0][0], t1 = B[B.length - 1][0], now = Date.now() / 1000, X = (t) => Math.max(0, Math.min(100, (t - t0) / (t1 - t0) * 100)), out = [];
    const st = (a, b, c, z, t) => { const l = X(a), w = X(b) - l; if (w > 0.15) out.push(`<span class="${c}" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%${z != null ? `;--z:${(35 + z * 0.65).toFixed(0)}%` : ""}" title="${esc(`${this._rbUhr(a)} bis ${this._rbUhr(b)}: ${t}`)}"></span>`); };
    const V = x.verlauf || []; V.forEach((v, i) => { if (v[1] > 3) st(v[0], i + 1 < V.length ? V[i + 1][0] : now, v[2] === "hand" ? "h" : "z", v[1], `${this._rbSt(v[1])}${v[2] === "hand" ? ", von Hand" : ""}`); });
    if (x.sperr) st(x.sperr.von, Math.max(x.sperr.von + 600, x.sperr.wartet ? now : x.sperr.bis), "s", null, x.sperr.text);
    let z = x.zu, t = now; for (const f of x.plan || []) { if (z > 3) st(t, f[0], "p", z, "geplant zu"); t = f[0]; z = f[1]; } if (z > 3 && ((x.plan || []).length || x.zu > 3)) st(t, t1, "p", z, "geplant zu");
    return out.join("");
  }
  _rbPlanBild(D, L, tap) {
    const B = D.sonne.bogen, t0 = B[0][0], t1 = B[B.length - 1][0], jx = Math.max(0, Math.min(100, (Date.now() / 1000 - t0) / (t1 - t0) * 100)), mx = Math.max(...B.map((b) => b[1])), n = B.length - 1;
    const so = B.map((b, i) => `${i ? "L" : "M"}${(i / n * 100).toFixed(2)} ${(20 - Math.max(0, b[1]) / 65 * 19).toFixed(2)}`).join(""), tag = tap ? "button" : "div";
    const h = (std) => { const d = new Date(t0 * 1000); d.setHours(std, 0, 0, 0); return (d / 1000 - t0) / (t1 - t0) * 100; };
    return `<div class="rbp"><div class="rbj" aria-hidden="true"><span></span><span class="t"><b style="left:${Math.max(6, Math.min(94, jx)).toFixed(2)}%">${this._rbUhr(Date.now() / 1000)}</b></span></div>
      <div class="rbpz"><span class="n"><b>Sonne</b><small>${mx > 0 ? `bis ${num(mx, 0)}° hoch` : "kommt nicht heraus"}</small></span><span class="t"><svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="${so}V20H0Z"/></svg><u style="left:${jx.toFixed(2)}%"></u></span></div>
      ${L.map((x) => `<${tag} class="rbpz" ${tap ? `data-act="n2rbz"` : ""}><span class="n"><b>${esc(x.name)}</b><small>${esc(x.faehrt != null ? "fährt gerade" : this._rbWas(x, false, true) || this._rbSt(x.zu))}</small></span><span class="t">${this._rbSpur(x, D)}<u style="left:${jx.toFixed(2)}%"></u></span></${tag}>`).join("")}
      <div class="rbj u" aria-hidden="true"><span></span><span class="t">${[0, 6, 12, 18].map((s) => `<i style="left:${h(s).toFixed(2)}%">${s}</i>`).join("")}<i style="left:100%">24</i></span></div></div>`;
  }
  _rbLeg() { return `<div class="rbl rbpl"><span><i class="z" aria-hidden="true"></i>zu, je kräftiger, desto weiter</span><span><i class="g" aria-hidden="true"></i>geplant</span><span><i class="h" aria-hidden="true"></i>von Hand</span><span><i class="s" aria-hidden="true"></i>wartet oder bleibt oben</span></div>`; }
  _rbPlan(D, adm) {
    if (!D.laeden.length) return `<section class="card"><h3 class="pnh">Tagesplan</h3><p class="btp">Wähl zuerst deine Rollläden aus.</p></section>`;
    const st = this._rbNix(D) ? "aus" : this._rbNur(D).startsWith("Nur") ? "zeigen" : "", A = this._rbAu(D);
    return `<section class="card"><h3 class="pnh">Tagesplan</h3>${st === "aus" ? this._rbHin("Die Automatik ist ausgeschaltet. Der Plan zeigt nur, was war.", "", adm ? `<button class="n2pek" data-act="n2rbtab" data-k="auto">Zur Automatik</button>` : "") : st === "zeigen" ? this._rbHin("Die Automatik steht auf „zeigen“. Gefahren wird nichts.") : ""}
      ${this._rbPlanBild(D, D.laeden, adm)}${this._rbLeg()}${A.feiertag ? `<p class="btp mut">Heute ist ${esc(A.feiertag)}. Es gelten die Zeiten vom Wochenende.</p>` : ""}</section>`;
  }

  /* ---- Automatik: Regel mit drei Stufen, darunter, was immer gilt */
  _rbZeitSatz(D) {
    const Z = D.cfg.zeiten, u = (t) => t.replace(/^0/, ""), a = Z.auf, b = Z.ab, n = Z.aus.length;
    return `${a.art === "hell" ? `Auf, wenn es hell ist, nicht vor ${u(a.wk)}, am Wochenende ${u(a.we)} Uhr` : a.art === "zeit" ? `Auf um ${u(a.wk)}, am Wochenende um ${u(a.we)} Uhr` : "Auf nicht von selbst"}. ${b.art === "dunkel" ? `Zu, wenn es dunkel wird, spätestens ${u(b.spaet)} Uhr` : b.art === "zeit" ? `Zu um ${u(b.spaet)} Uhr` : "Zu nicht von selbst"}.${n ? ` ${n === 1 ? "Eine Ausnahme" : `${n} Ausnahmen`}.` : ""}`;
  }
  static RB_REGEL = { hitze: "Hitze draußen halten", zeiten: "Morgens und abends", waerme: "Sonnenwärme nutzen", urlaub: "Im Urlaub bewohnt wirken" };
  _rbStufen(D, adm, r) { const s = this._rbSf(D, r); return `<div class="rasg rbsf" role="group" aria-label="${this.constructor.RB_REGEL[r]}">${["aus", "zeigen", "steuern"].map((k) => `<button class="${s === k ? "on" : ""}${s === k && k === "steuern" ? " st" : ""}" aria-pressed="${s === k}" data-act="n2rbstu" data-k="${r}|${k}" ${adm && !this._rbBusy ? "" : "disabled"}>${k}</button>`).join("")}</div>`; }
  /* Woher Modul 6 weiß, ob die Sonne wirklich scheint */
  _rbQuelle(D) {
    const H = D.hitze; if (!H || !D.laeden.length) return "";
    return `<div class="card raside" slot="seite"><h3>Scheint die Sonne?</h3><div class="raz"><i aria-hidden="true">${this._gx(H.sonnig === false ? "weather" : "sun", 26) || ""}</i><span><b>${D.sonne.h <= 0 ? "Sie ist untergegangen" : H.sonnig == null ? "Unbekannt" : H.sonnig ? "Ja" : "Nein, Wolken"}</b><small>${D.sonne.h <= 0 ? "" : this._n2PeTxt(H.quelle)}</small></span><em>${D.sonne.h <= 0 ? "" : esc(H.wert)}</em></div>${H.lernt ? `<p class="btp mut">Deine Solaranlage lernt noch, ${H.lernt === 1 ? "einen Tag" : `${H.lernt} Tage`}. Bis dahin zählt das Wetter aus Modul 9.</p>` : ""}</div>`;
  }
  _rbFrost(c) { return { an: true, unter: 4, std: 12, ...((c && c.frost) || {}) }; }
  _rbFrostSatz(D) {
    if (!D.wetter.da) return "Dafür braucht es Modul 9. Es ist gerade aus.";
    const F = this._rbFrost(D.cfg), W = D.wetter, n = D.laeden.filter((x) => (D.cfg.laeden.find((y) => y.e === x.e) || {}).geschuetzt).map((x) => x.name);
    if (!F.an) return "Ausgeschaltet. Modul 6 fährt auch, wenn ein Rollladen angefroren sein könnte.";
    return `Unter ${F.unter}\u00a0°C fährt bis ${F.std} Stunden nach Regen oder Schnee nichts von selbst.${n.length ? ` Ausgenommen: ${esc(n.join(", "))}.` : ""}${W.frost && W.nass ? ` Gerade gesperrt, zuletzt nass um ${this._rbUhr(W.nass)} Uhr. Bleibt es trocken, endet die Sperre um ${this._rbUhr(W.nass + F.std * 3600)} Uhr.` : ""}`;
  }
  _rbAuto(D, adm) {
    const c = D.cfg, z = (s, t, u) => `<div class="raz"><i aria-hidden="true">${this._gx(s, 28) || ic(s, 26)}</i><span><b>${t}</b><small>${u}</small></span></div>`, oh = D.laeden.filter((x) => x.ohne).map((x) => x.name);
    const H = D.hitze || {}, h = c.hitze, re = (r, s, u, akt, txt) => `<div class="rbre">${z(s, this.constructor.RB_REGEL[r], u)}<div class="rbsz">${this._rbStufen(D, adm, r)}${adm ? `<button class="lnk" data-act="${akt}">${txt} ›</button>` : ""}</div></div>`;
    const raus = D.laeden.filter((x) => x.probe && x.hitze_nein && x.hitze_nein !== "ausgenommen"), U = H.umzug;
    const um = U && !U.nein && adm ? `<section class="card"><h3 class="pnh">Umzug aus Modul 9</h3><p class="btp">Modul 9 fährt bei Hitze ${U.n === 1 ? "einen Rollladen" : `${U.n} Rollläden`}${U.auto ? " von selbst" : " auf Knopfdruck"}: ${esc(U.namen.join(", "))}. Es schließt sie immer ganz. Modul 6 kann das übernehmen und lässt einen Spalt Licht.</p>${U.fehlt ? `<p class="btp mut">${U.fehlt === 1 ? "Für einen Rollladen" : `Für ${U.fehlt} Rollläden`} fehlt noch die Fahrprobe. Bis dahin fährt weiter Modul 9.</p>` : ""}<div class="rbse"><button class="pillbtn pri" data-act="n2rbum" data-k="ja" ${this._rbBusy ? "disabled" : ""}>${U.fehlt ? "Weiter zur Fahrprobe" : "Übernehmen"}</button><button class="pillbtn" data-act="n2rbum" data-k="nein">Bei Modul 9 lassen</button></div></section>` : "";
    if (!D.laeden.length) return this._mkAuto(D, adm) || `<section class="card"><h3 class="pnh">Regeln</h3><p class="btp">Wähl zuerst deine Rollläden aus.</p></section>`;
    return `${um}<section class="card rbau"><h3 class="pnh">Regeln</h3>
      ${re("hitze", "sun", `Scheint die Sonne aufs Fenster und wird es heute mindestens ${h.ab}\u00a0°C warm: zu ${h.zu}\u00a0%.`, "n2rbh", "Temperaturen ändern")}
      ${re("zeiten", "schedule", esc(this._rbZeitSatz(D)), "n2rbz", "Zeiten und Ausnahmen ändern")}
      ${re("waerme", "flame", `Bleibt es heute unter ${c.waerme.unter}\u00a0°C, schließt die Sonnenseite erst, wenn die Sonne weg ist.`, "n2rbh", "Grenze ändern")}
      ${re("urlaub", "house", `Ist in Modul 1 Urlaub eingestellt, fahren die Rollläden jeden Tag zu etwas anderen Zeiten.${D.auto && D.auto.urlaub ? " Der Urlaub läuft gerade." : ""}`, "n2rbz", "Uhrzeiten ändern")}
      <p class="btp mut">„zeigen“ schreibt nur auf, was die Regel getan hätte. Du findest es unter „Heute entschieden“.</p>
      ${!D.wetter.da ? this._rbHin("Hitze und Sonnenwärme brauchen das Wetter aus Modul 9. Es ist gerade aus.", "warn") : ""}
      ${raus.length && this._rbSf(D, "hitze") !== "aus" ? this._rbHin(`Ohne Hitzeschutz: ${raus.map((x) => `${esc(x.name)} (${esc(x.hitze_nein)})`).join(", ")}.`, "", adm ? `<button class="n2pek" data-act="n2rbopen">Einstellen</button>` : "") : ""}
      ${oh.length ? this._rbHin(`${esc(oh.join(", "))}: Ohne eigenen Kontakt schließt eine Tür nicht von selbst. Du könntest draußen stehen.`, "", adm ? `<button class="n2pek" data-act="n2rbopen">Kontakt wählen</button>` : "") : ""}</section>
      ${this._mkAuto(D, adm)}
      <section class="card rbau"><h3 class="pnh">Gilt immer</h3><div class="raz"><i aria-hidden="true">${this._gx("smoke", 28) || ""}</i><span><b>Rauchalarm</b><small>${!H.sicherheit ? "Dafür braucht es Modul 11. Es ist gerade aus." : c.rauch ? "Alle Rollläden gehen als Fluchtweg hoch. Nur mit Fahrprobe." : "Auf Wunsch gehen alle Rollläden als Fluchtweg hoch. Das ist noch aus."}</small></span><button class="sw ${c.rauch ? "on" : ""}" data-act="n2rbra" aria-pressed="${!!c.rauch}" aria-label="Bei Rauchalarm alle Rollläden öffnen" ${adm ? "" : "disabled"}></button></div>${z("windowOpen", "Offene Tür", "Sie schließt nie von selbst. Bei einem offenen Fenster wartet Modul 6 bis zu zwei Stunden.")}${z("weather", "Frost und Nässe", this._rbFrostSatz(D)).replace(/<\/div>$/, adm && D.wetter.da ? `<button class="lnk" data-act="n2rbfo">Ändern ›</button></div>` : "</div>")}
      ${z("shield", "Sturm", c.sturm === "aus" ? "Ausgeschaltet. Du findest es in den Einstellungen." : "Kein Rollladen bleibt auf halber Höhe.")}${z("shutter", "Deine Hand", c.pause === "naechste" ? "Fährst du selbst, ruht dieser Rollladen bis zur nächsten Uhrzeit." : "Fährst du selbst, ruht dieser Rollladen bis zum nächsten Morgen.")}</section>`;
  }

  /* ---- Haus mit Sonnenbahn in 3D. Das Element bleibt dasselbe, wenn die Seite neu gezeichnet wird. */
  _rbS() { if (this._rbSe) return this._rbSe; const D = this._rbD, A = [...D.laeden, ...this._mkL(D)], mo = this._rbhNacht() && this._rbhMond();
    if (mo && mo.da) { const t = this._rbZeit(), b = mo.bogen.bahn.reduce((x, y) => (Math.abs(y[0] - t) < Math.abs(x[0] - t) ? y : x)), s = this._rbHaus().schraeg, w = ["N", "O", "S", "W"][Math.round((b[2] - (s ? 45 : 0) + 360) / 90) % 4]; if (A.some((x) => this._rbhWo(x) === w)) return w; }   /* nachts die Seite, auf der der Mond steht */
    const so = A.find((x) => x.sonne && this._rbhWo(x)) || A.find((x) => this._rbhWo(x)); return so ? this._rbhWo(so) : "S"; }
  _rbT0() { const B = this._rbD.sonne.bogen; return B.length ? B[0][0] : 0; }
  _rbZeit() { return this._rbMin == null ? Date.now() / 1000 : this._rbT0() + this._rbMin * 60; }
  _rbLage3() {
    const D = this._rbD, s = this._rbS(), H = this._rbHaus(), h = { SO: "O", SW: "W", NW: "N", NO: "N" }[this._rbhRi(s, H.schraeg)] || s;
    return { bogen: D.sonne.bogen, t: this._rbZeit(), seite: s, haus: this._rbhBau(H), teile: this._rbhTeile(H, this._rbWa), pv: this._rbhPv(), hell: this.hasAttribute("hell"), weg: D.cfg.weg[h] || 0, ...this._rbhNachtLage() };
  }
  _rbAttach() {
    const sr = this.shadowRoot, p = sr && sr.querySelector("[data-rbsz]"); if (!p || !this._rbD) return;
    const r = sr.querySelector("[data-rbz]");
    if (r && !r._rb) {
      r._rb = 1;
      r.addEventListener("input", () => { this._rbZieh = true; this._rbMin = +r.value; const o = r.parentElement.querySelector("output"); if (o) o.textContent = this._rbUhr(this._rbZeit()); const lg = sr.querySelector("[data-rbhm]"), ls = sr.querySelector("[data-rbhms]"); if (lg) lg.innerHTML = this._rbhLeg(); if (ls) ls.textContent = this._rbhSatz(this._rbD); if (this._rb3 && this._rb3.setze) this._rb3.setze(this._rbLage3()); else if (this._rbFlach) this._rbZeichne(p); });
      r.addEventListener("change", () => { this._rbZieh = false; this._render(); });
    }
    if (this._rbFlach || this._glasDicht()) { this._rbZeichne(p); return; }
    const haenge = () => {
      if (!p.isConnected) return;
      try { if (!this._rb3) { const e = document.createElement("sw-fassade"); e.start(); e.addEventListener("sw-teil", (ev) => this._rbhTipp(ev.detail)); e.addEventListener("sw-3d-weg", () => { this._rb3 = null; this._rbFlach = true; this._render(); }); this._rb3 = e; } if (this._rb3.parentElement !== p) p.replaceChildren(this._rb3); this._rb3.setze(this._rbLage3());
        if (this._tm2Shows && this._tm2Shows("rb") && !this._rbMass) { const t = performance.now(); this._rbMass = 1; requestAnimationFrame(() => requestAnimationFrame(() => { if (performance.now() - t > 4000) { this._rb3 = null; this._rbFlach = true; this._render(); } })); } }   /* schwaches Tablet: einfache Zeichnung */
      catch (_) { this._rb3 = null; this._rbFlach = true; this._rbZeichne(p); }
    };
    if (customElements.get("sw-fassade")) haenge(); else swLazy("szene").then(haenge).catch(() => { this._rbZeichne(p); });
  }
  /* Ohne 3D (alte Tablets, Glas auf „dicht“): Höhe der Sonne über den Tag, gelb = scheint auf die gewählte Seite */
  _rbZeichne(p) {
    const D = this._rbD, B = D.sonne.bogen, s = this._rbS(), t0 = this._rbT0(), X = (t) => 20 + (t - t0) / 86400 * 560, Y = (h) => 210 - Math.max(0, h) / 65 * 170, t = this._rbZeit(), Z = this._rbhSonne(D, s);
    const l = (F) => F.map((b, i) => `${i ? "L" : "M"}${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join(""), j = B.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a), B[0]);
    const m = this._rbhNacht(t) ? this._rbhMond(t) : null;
    p.innerHTML = `<svg viewBox="0 0 600 250" role="img" aria-label="Höhe der Sonne über den Tag"><path d="M20 210H580" stroke="currentColor" opacity=".4"/><path d="${l(B.filter((b) => b[1] > 0))}" fill="none" stroke="#94a3b8" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>${Z.map((z) => `<path d="${l(B.filter((b) => b[0] >= z[0] && b[0] <= z[1]))}" fill="none" stroke="#fbbf24" stroke-width="7" stroke-linecap="round"/>`).join("")}${j[1] > 0 ? `<circle cx="${X(j[0]).toFixed(1)}" cy="${Y(j[1]).toFixed(1)}" r="11" fill="#fde047" stroke="#f59e0b" stroke-width="3"/><text x="${X(j[0]).toFixed(1)}" y="${(Y(j[1]) - 20).toFixed(1)}" text-anchor="middle">${num(j[1], 0)}° hoch</text>` : m && m.bogen ? `<path d="${l(m.bogen.bahn.filter((b) => b[0] >= t0 && b[0] <= t0 + 86400))}" fill="none" stroke="#b9cbe6" stroke-width="4" stroke-linecap="round"/><text x="300" y="30" text-anchor="middle">${m.name}, ${this._rbhMondZeit(m)}</text>` : `<text x="300" y="120" text-anchor="middle">Die Sonne ist unter dem Horizont</text>`}${[6, 12, 18].map((h) => `<text x="${20 + h / 24 * 560}" y="234" text-anchor="middle">${h}</text>`).join("")}</svg>`;
  }

  /* ---- Einstellungen-Blatt: Übersicht, Auswahl, ein Rollladen, Fahrprobe */
  _rbOeffne(art = "haupt", e = "") {
    if (!this._admin() || !this._rbD) { this._rbAbo(); if (this._admin()) this._toast("Modul 6 wird noch geladen, bitte gleich nochmal versuchen"); return; }
    if (this._stOpen && art === "haupt") this._modal = { type: "rbset" }; else if (!(this._modal && this._modal.type === "rbset")) this._stOpen = false;
    this._rbB = { art, e, f: JSON.parse(JSON.stringify(this._rbD.cfg)), fehler: "" }; if (art === "wahl") this._rbSuche(); if (this._modal && this._modal.type === "rbset") this._renderModal(); else this._rbNeu();
  }
  _rbSuche() { const B = this._rbB; this._hass.callWS({ type: "fenster_heizung/beschattung_get", gefunden: true }).then((r) => { if (this._rbB === B) { B.G = r.gefunden; this._rbNeu(); } }).catch((x) => { if (this._rbB === B) { B.G = []; B.fehler = (x && x.message) || "Keine Verbindung"; this._rbNeu(); } }); }
  _rbNeu() {
    const B = this._rbB, r = this.shadowRoot; if (!B) return;
    let b = r.querySelector("sw-blatt.n2rbb");
    if (!b) {
      b = document.createElement("sw-blatt"); b.className = "n2rbb n2rab2"; b.breite = 600; this._msOrt(b, "rbset"); this._rbhZiehen(b);
      b.addEventListener("sw-schliessen", () => { this._rbB = null; });
      b.addEventListener("change", (ev) => {
        const d = ev.target.dataset || {}, C = this._rbB, v = ev.target.value; if (!C) return; if (d.rbhf || d.rbhs) { this._rbhFeld(d, v); return; } const x = C.f.laeden.find((y) => y.e === C.e);
        if (d.rbm) { const m = C.f.markisen.find((y) => y.e === C.e); if (m) { const G = { grenze: [15, 60, 28], warm: [5, 30, 18], weit: [30, 100, 100] }[d.rbm]; m[d.rbm] = G ? Math.max(G[0], Math.min(G[1], Math.round(+v || G[2]))) : v; if (d.rbm === "klasse" || d.rbm === "typ") this._rbNeu(); } } else if (d.rbfr) C.f.frost = { ...this._rbFrost(C.f), [d.rbfr]: +v }; else if (d.rbg) C.f[d.rbg] = d.rbg === "schatten" ? +v : v; else if (d.rbw) C.f.weg[d.rbw] = +v; else if (d.rbx && x) x[d.rbx] = d.rbx === "zeit" ? Math.max(0, Math.min(180, Math.round(+v || 0))) : d.rbx === "wind" ? (+v > 0 ? Math.max(20, Math.min(90, Math.round(+v))) : 0) : v;
      });
    }
    this._msOrt(b, "rbset"); const X = this[`_rbBl${B.art[0].toUpperCase()}${B.art.slice(1)}`](B); b.titel = b.seite && B.art === "haupt" ? "" : X[0];
    const html = `${X[1]}${B.fehler ? this._rbHin(esc(B.fehler), "rot") : ""}<div slot="fuss" class="n2pef"><div class="n2pekn">${X[2]}</div></div>`; if (b._html !== html) { b.innerHTML = html; b._html = html; } if (B.art === "haus") this._rbh3(b); if (!b.offen) b.offen = true;
  }
  _rbInfo(e) { return this._rbD.laeden.find((x) => x.e === e) || this._mkL(this._rbD).find((x) => x.e === e) || ((this._rbB && this._rbB.G) || []).find((x) => x.e === e) || { e, name: this._wzName(e) }; }
  _rbAusw(L, v, d, l) { return `<select ${d} aria-label="${esc(l)}">${L.map(([k, t]) => `<option value="${esc(String(k))}" ${String(k) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`; }
  _rbBlHaupt(B) {
    const D2 = this._rbD.hitze || {}, st3 = (s) => ({ aus: "ausgeschaltet", zeigen: "wird nur angezeigt", steuern: "fährt von selbst" }[s]), S = this._hass.states;
    const sens = Object.keys(S).filter((e) => e.startsWith("sensor.") && /^(k?lx|k?lux|W\/m²)$/i.test((S[e].attributes || {}).unit_of_measurement || "")).map((e) => [e, this._wzName(e)]).sort((a, b) => a[1].localeCompare(b[1], "de"));
    if (B.f.sensor && !sens.some((x) => x[0] === B.f.sensor)) sens.push([B.f.sensor, this._wzName(B.f.sensor)]);
    const f = B.f, N = this.constructor.RB_SEITE, m = MODS.find((x) => x.id === "rb"), an = this._stIsOn(m), z = (s, t, u, r) => `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx(s, 28) || ""}</i><span><b>${t}</b><small>${u}</small></span>${r}</div></div>`;
    const li = f.laeden.map((x) => { const i = this._rbInfo(x.e), ri = this.constructor.RB_RI.find((r) => r[0] === (x.seite || i.richtung)); return `<button class="raz" data-act="n2rbein" data-k="${esc(x.e)}"><i aria-hidden="true">${this._gx("shutter", 26) || ""}</i><span><b>${esc(x.name || i.name)}</b><small>${ri ? ri[1] : "Seite fehlt"}, ${x.probe ? "Fahrprobe gemacht" : "Fahrprobe fehlt"}</small></span><em>Ändern</em></button>`; }).join("");
    const mli = f.markisen.map((x) => `<button class="raz" data-act="n2rbme2" data-k="${esc(x.e)}"><i aria-hidden="true">${this._gx("shutter", 26) || ""}</i><span><b>${esc(x.name || this._rbInfo(x.e).name)}</b><small>${x.raus ? this.constructor.MK_ST.find((s) => s[0] === x.stufe)[1] : "Fahrprobe fehlt"}</small></span><em>Ändern</em></button>`).join("");
    return ["Rollläden einstellen", `${f.laeden.length || f.markisen.length ? `<h4>Dein Haus</h4><div class="n2peg"><button class="raz" data-act="n2rbxo"><i aria-hidden="true">${this._gx("house", 26) || ""}</i><span><b>Haus einrichten</b><small>${this._rbD.cfg.haus ? "Dach, Etagen und Fenster" : "Noch ein Musterhaus"}</small></span><em>Ändern</em></button></div>` : ""}<h4>Deine Rollläden</h4>${li ? `<div class="n2peg">${li}</div>` : `<p class="btp">Noch keiner ausgewählt.</p>`}<div class="rbse" style="margin-top:10px"><button class="pillbtn" data-act="n2rbwahl">Auswählen</button>${f.laeden.some((x) => !x.probe) ? `<button class="pillbtn" data-act="n2rbpr">Fahrprobe starten</button>` : ""}</div>${mli ? `<h4>Markise</h4><div class="n2peg">${mli}</div>` : ""}
      ${f.laeden.length ? `<h4>Automatik</h4><div class="n2peg"><button class="raz" data-act="n2rbz"><i aria-hidden="true">${this._gx("schedule", 26) || ""}</i><span><b>Zeiten und Ausnahmen</b><small>Morgens und abends ${st3(f.zeiten.stufe)}</small></span><em>Ändern</em></button><button class="raz" data-act="n2rbh"><i aria-hidden="true">${this._gx("sun", 26) || ""}</i><span><b>Hitze und Sonnenwärme</b><small>Hitzeschutz ${st3(f.hitze.stufe)}</small></span><em>Ändern</em></button><button class="raz" data-act="n2rbfo"><i aria-hidden="true">${this._gx("weather", 26) || ""}</i><span><b>Frost und Nässe</b><small>${this._rbFrost(f).an ? `Wartet unter ${this._rbFrost(f).unter} °C, bis ${this._rbFrost(f).std} Stunden nach Regen` : "ausgeschaltet"}</small></span><em>Ändern</em></button></div>
      ${z("sun", "Scheint die Sonne wirklich?", "„automatisch“ nimmt den Sensor, sonst die Solaranlage, sonst das Wetter", this._rbAusw([["auto", "automatisch"], ["sensor", "nur Sensor"], ["pv", "Solaranlage"], ["wetter", "Wetter"]], f.quelle, `data-rbg="quelle"`, "Scheint die Sonne wirklich?"))}
      ${sens.length || f.sensor ? z("weather", "Sensor für Helligkeit", "In Lux oder W/m², zum Beispiel aus der Wetterstation", this._rbAusw([["", "keiner"], ...sens], f.sensor, `data-rbg="sensor"`, "Sensor für Helligkeit")) : ""}
      ${D2.umgezogen ? z("shield", "Hitzeschutz aus Modul 9", "Modul 6 hat ihn übernommen", `<button class="pillbtn" data-act="n2rbum" data-k="zurueck">Zurückgeben</button>`) : D2.umzug && D2.umzug.nein ? z("shield", "Hitzeschutz in Modul 9", "Modul 9 fährt bei Hitze noch selbst", `<button class="pillbtn" data-act="n2rbum" data-k="ja">Übernehmen</button>`) : ""}
      ${z("shutter", "Nach einer Fahrt von Hand", "So lange lässt die Automatik diesen Rollladen in Ruhe", this._rbAusw([["morgen", "bis zum nächsten Morgen"], ["naechste", "bis zur nächsten Uhrzeit"]], f.pause, `data-rbg="pause"`, "Nach einer Fahrt von Hand"))}
      ${z("schedule", "Feiertage", "zählen wie das Wochenende", this._rbAusw(this.constructor.RB_LAND, f.land, `data-rbg="land"`, "Feiertage"))}
      ${z("bell", "Hinweis bei jeder Fahrt", "Aufs Handy, wenn Modul 6 von selbst gefahren ist", `<button class="sw ${f.hinweis ? "on" : ""}" data-act="n2rbhi" aria-pressed="${!!f.hinweis}" aria-label="Hinweis bei jeder Fahrt"></button>`)}` : ""}
      <h4>Verhalten</h4>${z("sun", "Schatten", "So weit schließt der Knopf „Schatten“", this._rbAusw([50, 60, 70, 80, 85, 90].concat([50, 60, 70, 80, 85, 90].includes(f.schatten) ? [] : [f.schatten]).map((v) => [v, `${v} % zu`]), f.schatten, `data-rbg="schatten"`, "Schatten"))}
      ${z("weather", "Bei Sturm von selbst fahren", "Auf halber Höhe kann der Wind Schaden anrichten. Was in deiner Anleitung steht, geht vor", this._rbAusw([["aus", "aus"], ["naeher", "ganz auf oder zu"], ["auf", "immer ganz auf"]], f.sturm, `data-rbg="sturm"`, "Bei Sturm"))}
      ${z("bell", "Meldung bei Störung", "Wenn ein Rollladen nach zwei Versuchen nicht ankommt", `<button class="sw ${f.melden ? "on" : ""}" data-act="n2rbme" aria-pressed="${!!f.melden}" aria-label="Meldung bei Störung"></button>`)}
      <h4>Steht etwas im Weg?</h4><div class="pnfr"><small>So hoch muss die Sonne stehen, damit sie über Nachbarhaus oder Bäume kommt.</small>${["O", "S", "W", "N"].map((s) => `<div class="rbf2"><span>${N[s][0]}</span>${this._rbAusw([[0, "nichts"], [10, "10° Zaun, Hecke"], [20, "20° Haus weiter weg"], [30, "30° Haus nebenan"], [45, "45° sehr nah"]].concat([0, 10, 20, 30, 45].includes(f.weg[s]) ? [] : [[f.weg[s], `${f.weg[s]}°`]]), f.weg[s], `data-rbw="${s}"`, N[s][0])}</div>`).join("")}</div>
      ${this._stEmb() ? "" : z("shutter", "Modul eingeschaltet", "Ausschalten löscht nichts", `<button class="sw ${an ? "on" : ""}" data-act="n2rbmod" aria-pressed="${!!an}" aria-label="Modul 6 ein- oder ausschalten"></button>`)}`,
      `<button class="n2pek" data-act="n2rbzu">Abbrechen</button><button class="n2pek h" data-act="n2rbsave" ${this._rbBusy ? "disabled" : ""}>Speichern</button>`];
  }
  _rbBlWahl(B) {
    const G = B.G, da = (e) => B.f.laeden.some((x) => x.e === e), ri = (s) => (this.constructor.RB_RI.find((r) => r[0] === s) || ["", "Seite fehlt noch"])[1];
    const li = !G ? `<div class="n2leer">Wird gesucht …</div>` : !G.length ? `<div class="n2leer">In Home Assistant ist kein Rollladen. Richte ihn dort zuerst ein.</div>` : `<div class="n2peg">${G.filter((x) => !x.markise).map((x) => `<button class="n2sar" role="checkbox" aria-checked="${da(x.e)}" data-act="n2rbw" data-k="${esc(x.e)}"><i aria-hidden="true">${da(x.e) ? "✓" : ""}</i><span><b>${esc(x.name)}</b><small>${esc(x.raum || "ohne Raum")}, ${ri(x.seite)}</small></span></button>`).join("")}</div>${G.some((x) => x.markise) ? `<h4>Markisen</h4><div class="n2peg">${G.filter((x) => x.markise).map((x) => { const j = B.f.markisen.some((y) => y.e === x.e); return `<button class="n2sar" role="checkbox" aria-checked="${j}" data-act="n2rbmw" data-k="${esc(x.e)}"><i aria-hidden="true">${j ? "✓" : ""}</i><span><b>${esc(x.name)}</b><small>${esc(x.raum || "ohne Raum")}</small></span></button>`; }).join("")}</div>` : ""}`;
    return ["Rollläden auswählen", `<p class="btp">Gefahren wird nur, was hier angehakt ist. Tore zeigt die Liste nicht.</p>${li}`, `<button class="n2pek" data-act="n2rbhaupt">Zurück</button><button class="n2pek h" data-act="n2rbwei" ${this._rbBusy || !G ? "disabled" : ""}>${B.f.laeden.some((x) => !x.probe) || B.f.markisen.some((x) => !x.raus) ? "Weiter zur Fahrprobe" : "Speichern"}</button>`];
  }
  _rbBlFrost(B) {
    const f = B.f, F = this._rbFrost(f), q = this._rbD.wetter.nassq;
    return ["Frost und Nässe", `<div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("weather", 28) || ""}</i><span><b>Bei Frost und Nässe warten</b><small>Ein angefrorener Rollladen kann beim Fahren kaputtgehen</small></span><button class="sw ${F.an ? "on" : ""}" data-act="n2rbfr" aria-pressed="${F.an}" aria-label="Bei Frost und Nässe warten"></button></div>${F.an ? `<div class="rbf2"><span>Unter dieser Temperatur<small>Hersteller raten zu 4 °C</small></span>${this._rbAusw([5, 4, 3, 2, 1, 0].map((v) => [v, `${v} °C`]), F.unter, `data-rbfr="unter"`, "Unter dieser Temperatur")}</div><div class="rbf2"><span>So lange nach Regen oder Schnee<small>Danach gilt der Rollladen als trocken</small></span>${this._rbAusw([2, 4, 6, 8, 12].map((v) => [v, `${v} Stunden`]), F.std, `data-rbfr="std"`, "So lange nach Regen oder Schnee")}</div><div class="rbf2"><span>Ob es nass ist, meldet<small>${q ? "Angekündigter Regen zählt nicht, angekündigter Schnee schon" : "Auch angekündigter Regen zählt. Genauer wird es mit einem Regenmelder in Modul 9"}</small></span><b>${{ melder: "dein Regenmelder", sensor: "dein Regensensor" }[q] || "die Vorhersage"}</b></div>` : ""}</div>${F.an ? "" : this._rbHin("Modul 6 fährt dann auch bei Eis. Schalte das nur aus, wenn deine Rollläden geschützt liegen oder der Antrieb bei Widerstand selbst stoppt.", "warn")}${F.an && f.laeden.length ? `<h4>Vor Regen geschützt</h4><p class="btp">Diese Rollläden fahren auch bei Frost von selbst. Wähl nur, was unter Dach oder Balkon liegt.</p><div class="n2peg">${f.laeden.map((x) => `<button class="n2sar" role="checkbox" aria-checked="${!!x.geschuetzt}" data-act="n2rbgs" data-k="${esc(x.e)}"><i aria-hidden="true">${x.geschuetzt ? "✓" : ""}</i><span><b>${esc(x.name || this._rbInfo(x.e).name)}</b></span></button>`).join("")}</div>` : ""}`,
      `<button class="n2pek" data-act="n2rbhaupt">Zurück</button><button class="n2pek h" data-act="n2rbsave" ${this._rbBusy ? "disabled" : ""}>Speichern</button>`];
  }
  _rbBlEin(B) {
    const x = B.f.laeden.find((y) => y.e === B.e), i = this._rbInfo(B.e), S = this._hass.states, R = this.constructor.RB_RI, fe = (t, u, r) => `<div class="rbf2"><span>${t}${u ? `<small>${u}</small>` : ""}</span>${r}</div>`;
    const K = Object.keys(S).filter((e) => e.startsWith("binary_sensor.") && ["window", "door", "opening"].includes(S[e].attributes.device_class)).map((e) => [e, this._wzName(e)]).sort((a, b) => a[1].localeCompare(b[1], "de")); if (x.kontakt && x.kontakt !== "-" && !K.some((k) => k[0] === x.kontakt)) K.push([x.kontakt, this._wzName(x.kontakt)]);
    const rr = !x.seite && i.richtung ? (R.find((r) => r[0] === i.richtung) || [])[1] : "";
    return [x.name || i.name, `<div class="pnfr">${fe("Name", "", `<input type="text" data-rbx="name" value="${esc(x.name)}" maxlength="40" placeholder="${esc(i.name)}" aria-label="Name">`)}
      ${fe("Seite des Hauses", rr ? `aus „Räume“: ${rr}` : "Wohin zeigt das Fenster?", this._rbAusw([["", "wie der Raum"], ...R], x.seite, `data-rbx="seite"`, "Seite des Hauses"))}
      ${fe("Fensterkontakt", "verhindert das Aussperren", this._rbAusw([["", "wie der Raum"], ["-", "keiner"], ...K], x.kontakt, `data-rbx="kontakt"`, "Fensterkontakt"))}
      ${fe("Das ist eine Tür", "Ist sie offen, fragt das Modul nach, bevor es schließt", `<button class="sw ${x.tuer ? "on" : ""}" data-act="n2rbtu" aria-pressed="${!!x.tuer}" aria-label="Das ist eine Tür"></button>`)}
      ${fe("Hitzeschutz", "Schließt bei Hitze, solange die Sonne auf dieses Fenster scheint", `<button class="sw ${x.hitze !== false ? "on" : ""}" data-act="n2rbhz" aria-pressed="${x.hitze !== false}" aria-label="Hitzeschutz"></button>`)}
      ${i.prozent === false ? fe("Fahrzeit in Sekunden", "von ganz oben bis ganz unten. Dann geht auch „Schatten“", `<input type="number" min="0" max="180" data-rbx="zeit" value="${x.zeit || ""}" inputmode="numeric" aria-label="Fahrzeit in Sekunden">`) : ""}
      ${fe("Hochfahren ab Wind, in km/h", `Für Außenjalousien und Stoffrollos. ${typeof i.windvor === "number" && i.windvor && !x.wind ? `Vorschlag: ${i.windvor}. ` : ""}Leer lassen bei Rollläden`, `<input type="number" min="0" max="90" data-rbx="wind" value="${x.wind || ""}" inputmode="numeric" aria-label="Hochfahren ab Wind in km/h">`)}</div>
      <div class="pnfr"><div class="kz"><i aria-hidden="true">${this._gx("shutter", 28) || ""}</i><span><b>Fahrprobe</b><small>${i.fahrten ? `${num(i.fahrten, 0)} Fahrten bisher. ` : ""}${x.probe === "um" ? "Gemacht. Der Antrieb läuft andersherum, das ist gemerkt" : x.probe ? "Gemacht, er fährt richtig" : "Fehlt noch"}</small></span><button class="pillbtn" data-act="n2rbpr" data-k="${esc(x.e)}">${x.probe ? "Wiederholen" : "Starten"}</button></div></div>`,
      `<button class="n2pek" data-act="n2rbhaupt">Zurück</button><button class="n2pek h" data-act="n2rbsave" ${this._rbBusy ? "disabled" : ""}>Speichern</button>`];
  }
  _rbBlProbe(B) {
    const L = B.f.laeden, n = L.findIndex((y) => y.e === B.e), i = this._rbInfo(B.e), p = B.p;
    const inhalt = !p ? `<p class="n2pes">Der Rollladen fährt gleich ein kurzes Stück. Sieh hin, in welche Richtung er läuft.</p>${this._rbBild({ ...i, bild: i.bild || "raum" }, "probe")}<div class="n2pea"><button data-act="n2rbpl" ${this._rbBusy ? "disabled" : ""}>${this._rbBusy ? "Er fährt …" : "Kurz anfahren"}</button></div>`
      : `<p class="n2pes">Was hast du gesehen?${p.haelt ? "" : " Dieser Antrieb kann nicht anhalten, er fährt ganz durch."}</p><div class="n2pea"><button data-act="n2rbpa" data-k="runter">Er fuhr herunter</button><button data-act="n2rbpa" data-k="hoch">Er fuhr hoch</button><button data-act="n2rbpa" data-k="nichts">Es ist nichts passiert</button></div><button class="lnk" data-act="n2rbpl" ${this._rbBusy ? "disabled" : ""}>Noch einmal anfahren</button>`;
    return [`Fahrprobe: ${i.name}`, `<p class="btp mut">${n + 1} von ${L.length}</p>${inhalt}`, `<button class="n2pek" data-act="n2rbzu">Später</button>${L.some((y) => !y.probe && y.e !== B.e) ? `<button class="n2pek" data-act="n2rbpn">Überspringen</button>` : ""}`];
  }
  _rbZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2rbb"); this._rbB = null; if (b) b.offen = false; this._msBlattZu("rbset"); }
  _rbTun(act, daten = {}, wer = "x") {
    if (this._rbBusy && act !== "stopp" && !(act === "alle" && !daten.ziel)) return Promise.resolve(null);
    this._rbBusy = wer; this._rbE = null; if (this._rbB) { this._rbB.fehler = ""; this._rbNeu(); } this._render();
    return this._hass.callWS({ type: "fenster_heizung/beschattung_act", act, daten }).then((r) => { this._rbD = r.stand; return r; })
      .catch((x) => { const text = (x && x.message) || "Das hat nicht geklappt."; if (this._rbB) this._rbB.fehler = text; else this._rbE = { e: daten.e, ziel: daten.ziel, text, trotz: !!(x && x.code === "einwand"), act }; if (!this._rbB && !daten.e) this._toast(text); return null; })
      .finally(() => { this._rbBusy = ""; if (this._rbB) this._rbNeu(); this._render(); });
  }
  _rbSichern(haus) { const f = this._rbB.f; return this._rbTun("einstellen", { ...(haus ? { haus: f.haus } : {}), laeden: f.laeden, markisen: f.markisen, schatten: f.schatten, sturm: f.sturm, frost: f.frost, weg: f.weg, melden: f.melden, hinweis: f.hinweis, pause: f.pause, land: f.land, quelle: f.quelle, sensor: f.sensor }).then((r) => { if (r && this._rbB) this._rbB.f = JSON.parse(JSON.stringify(r.stand.cfg)); return r; }); }
  /* Fahrprobe öffnen: erst speichern, dann der gewünschte oder der nächste ohne Probe */
  _rbProbe(e) {
    if (!this._rbB) this._rbOeffne(); if (!this._rbB) return;
    this._rbSichern().then((r) => { const B = this._rbB; if (!r || !B) return; const x = B.f.laeden.find((y) => (e ? y.e === e : !y.probe)); if (!x) { this._rbZu(); this._n2SaMeldung("Gespeichert"); return; } Object.assign(B, { art: "probe", e: x.e, p: null }); this._rbNeu(); });
  }
  _rbWeiter(nach) { const B = this._rbB, L = B.f.laeden, i = L.findIndex((y) => y.e === nach), x = [...L.slice(i + 1), ...L.slice(0, i)].find((y) => !y.probe); if (x) { Object.assign(B, { e: x.e, p: null }); this._rbNeu(); } else { this._rbZu(); this._n2SaMeldung("Fahrprobe fertig"); } }
  /* ---- Tablet-Modus: Jetzt, Fassade, Tagesplan. Alles auf einer Seite, viele Rollläden werden geblättert. Fahren ohne PIN, Einstellen mit PIN. */
  _tm2RbStatus() { const D = this._rbD; if (!D) return "Wird geladen"; const [a, b] = this._rbLage(D); return esc(`${a} · ${b}`); }
  _tm2Rb() {
    this._rbAbo(); const D = this._rbD, t = this._tm2Tab("rb"); if (!D) return this._tm2None("blinds", "Die Rollläden werden geladen …");
    if (!D.laeden.length) return this._mkL(D).length ? `<div class="tm2rb"><div class="card re">${this._tm2Mk(D)}</div></div>` : this._tm2None("blinds", "Noch kein Rollladen ausgewählt.", "Auswählen kannst du in der normalen Ansicht.");
    return `<div class="tm2rb">${t === "haus" ? this._tm2RbHaus(D) : t === "plan" ? this._tm2RbPlan(D) : this._tm2RbJetzt(D)}</div>`;
  }
  _tm2RbNoch(D, max) { const [t, Z] = this._rbNochZ(D, max); return `<h3>${t}${this._rbNur(D).startsWith("Nur") ? " (nur angezeigt)" : ""}</h3><div class="l">${this._rbNix(D) ? `<p>Von selbst fährt gerade nichts.</p>` : Z.join("") || `<p>Es steht nichts an.</p>`}</div>`; }
  _tm2RbAlle() { const b = this._rbBusy ? "disabled" : ""; return `<div class="rbks"><button class="rbk" data-act="n2rba" data-k="auf" ${b}>Alle hoch</button><button class="rbk" data-act="n2rba" data-k="stopp">Stopp</button><button class="rbk" data-act="n2rba" data-k="zu" ${b}>Alle runter</button></div>`; }
  _tm2RbEin() { return this._admin() ? `<button class="tm2mini" data-act="tm2g" data-g="n2rbz">${ic("lock", 16)}Zeiten</button><button class="tm2mini" data-act="tm2g" data-g="n2rbh">${ic("lock", 16)}Hitze</button><button class="tm2mini" data-act="tm2g" data-g="rbxopen">${ic("lock", 16)}Einstellen</button>` : ""; }
  _tm2RbJetzt(D) {
    const land = this._tm2Land(), H = window.innerHeight, c = land ? 4 : 2, r = land ? (H >= 740 ? 2 : 1) : H >= 1100 ? 3 : 2, p = this._tm2Page("rb", D.laeden.length, c * r), N = this._rbN && this._rbN.length ? this._rbN : null;
    const karten = D.laeden.slice(p.from, p.to).map((x) => {
      const f = x.faehrt != null || x.bewegt, tot = !x.da || !x.probe || this._rbBusy === x.e, S = D.cfg.schatten, E = this._rbE && this._rbE.e === x.e ? this._rbE : null;
      const kn = (z, t, an) => { const ziel = z === "schatten" ? S : z, hier = f && x.halt && (x.faehrt != null ? x.faehrt === ziel : z === 0); return hier ? `<button class="rbk halt" data-act="n2rbst" data-k="${esc(x.e)}">Stopp</button>` : `<button class="rbk${an && !f ? " on" : ""}" data-act="n2rbf" data-k="${esc(x.e)}|${z}" ${tot ? "disabled" : ""} aria-label="${esc(`${x.name}: ${t}`)}">${t}</button>`; };
      const unter = x.fehler ? "Störung" : !x.da ? "nicht erreichbar" : !x.probe ? "Fahrprobe fehlt" : x.offen ? (x.tuer ? "Tür ist offen" : "Fenster offen") : x.hitze && !f ? this._rbWas(x) || "Hitzeschutz" : f ? "fährt gerade" : this._rbWas(x);
      return `<div class="card">${this._rbBild(x, `t${x.e}`)}<div class="rbz"><b>${esc(x.name)}</b><b>${x.da ? this._rbSt(x.zu) : "–"}</b></div><small>${esc(unter) || "&nbsp;"}</small>${E ? `<div class="ew"><span>${esc(E.text)}</span><button class="rbk" data-act="n2rbez">Lassen</button>${E.trotz ? `<button class="rbk halt" data-act="n2rbt">Trotzdem</button>` : ""}</div>` : ""}
        <div class="rbks">${kn(0, "Auf", x.zu === 0)}${kn(100, "Zu", x.zu === 100)}${x.schatten ? kn("schatten", "Schatten", x.zu != null && Math.abs(x.zu - S) <= 3) : ""}</div></div>`;
    }).join("");
    return `<div class="o${this._mkL(D).length ? " mitmk" : ""}"><div class="sz"><div class="rbszp" data-rbsz><div class="lade">Das Haus wird geladen …</div></div></div>
      <div class="card re">${N ? `<h3>Nicht gefahren</h3><div class="l">${N.slice(0, 2).map((x) => `<p><b>${esc(x.name)}</b> ${esc(x.text)}</p>`).join("")}${N.length > 2 ? `<p>und ${N.length - 2} weitere</p>` : ""}<button class="tm2mini" data-act="n2rbnz">Verstanden</button></div>` : (land && H < 700 && this._mkL(D).length ? "" : this._tm2RbNoch(D, land && H >= 700 && !this._mkL(D).length ? 2 : 1))}${this._tm2Mk(D)}${this._tm2RbAlle()}</div></div>
      <div class="k" style="--c:${c};--r:${Math.min(r, Math.ceil((p.to - p.from) / c))}">${karten}</div>${this._tm2Pager("rb", p, "Rollläden")}`;
  }
  _tm2RbHaus(D) {
    const s = this._rbS(), t = this._rbZeit(), max = Math.round((D.sonne.bogen[D.sonne.bogen.length - 1][0] - this._rbT0()) / 60), L = D.laeden.filter((x) => this._rbhWo(x) === s), wa = this._rbHaus().teile.some((y) => y.id === this._rbWa && y.e && y.art !== "markise");
    return `<div class="tm2bar"><div class="tm2seg" role="group" aria-label="Seite des Hauses">${["O", "S", "W", "N"].map((k) => `<button class="${k === s ? "sel" : ""}" aria-pressed="${k === s}" data-act="n2rbs" data-k="${k}">${this._rbhN(k).replace(/en$/, "")}</button>`).join("")}</div><small data-rbhms>${esc(this._rbhSatz(D))}</small></div>
      <div class="sz gr"><div class="rbszp" data-rbsz><div class="lade">Das Haus wird geladen …</div></div></div>
      <div class="card fu"><div class="rbr"><input type="range" min="0" max="${max}" step="5" value="${Math.round((t - this._rbT0()) / 60)}" data-rbz aria-label="Uhrzeit"><output>${this._rbUhr(t)}</output>${this._rbMin != null ? `<button class="tm2mini" data-act="n2rbj">Jetzt</button>` : ""}</div>${wa ? this._rbhLeiste(D, false) : `<div class="rbcs">${L.slice(0, 5).map((x) => `<span class="rbc ${x.offen ? "warnung" : "sonne"}"><i aria-hidden="true"></i>${esc(x.name)} <span>${this._rbSt(x.zu)}</span></span>`).join("") || `<span class="rbc">Auf dieser Seite ist kein Rollladen</span>`}</div>`}</div>`;
  }
  _tm2RbPlan(D) {
    const land = this._tm2Land(), per = Math.max(3, Math.floor((window.innerHeight - (land ? 322 : 600)) / 50)), p = this._tm2Page("rbp", D.laeden.length, per), adm = this._admin();
    const seg = [["hitze", "Hitze"], ["zeiten", "Morgens und abends"]].map(([r, n]) => { const s = this._rbSf(D, r); return `<div class="rg"><small>${n}</small><div class="tm2seg" role="group" aria-label="${this.constructor.RB_REGEL[r]}">${["aus", "zeigen", "steuern"].map((k) => `<button class="${s === k ? "sel" : ""}" aria-pressed="${s === k}" data-act="tm2g" data-g="n2rbstu" data-k="${r}|${k}" ${adm && !this._rbBusy ? "" : "disabled"}>${k}</button>`).join("")}</div></div>`; }).join("");
    return `<div class="tm2bar">${seg}<span class="ei">${this._tm2RbEin()}</span></div><div class="tp"><div class="card">${this._rbPlanBild(D, D.laeden.slice(p.from, p.to), false)}${this._rbLeg()}${this._tm2Pager("rbp", p, "Rollläden")}</div><div class="card re">${this._tm2RbNoch(D, land ? 5 : 2)}</div></div>`;
  }

  _n2RbAct(a, k) {
    const B = this._rbB;
    if (a === "n2rbtab") { this._rbTb = k; this._render(); return true; }
    if (a === "n2rbs") { this._rbSe = k; this._rbWa = ""; this._render(); return true; }
    if (a === "n2rbal") { this._rbAlS = !this._rbAlS; this._render(); return true; }
    if (a === "n2rbj") { this._rbMin = null; this._render(); return true; }
    if (a === "n2rbez") { this._rbE = null; this._render(); return true; }
    if (a === "n2rbnz") { this._rbN = null; this._render(); return true; }
    if (a === "n2rbzu") { this._rbZu(); return true; }
    if (!this._rbD) return true;
    if (a.startsWith("n2rbm") && this._mkAct(a, k)) return true;
    if (a === "n2rbf") { const [e, z] = k.split("|"); this._rbTun("fahren", { e, ziel: z === "schatten" ? z : +z }, e); return true; }
    if (a === "n2rbt") { const E = this._rbE; if (E) this._rbTun(E.act || "fahren", { e: E.e, ziel: E.ziel, trotzdem: true }, E.e); return true; }
    if (a === "n2rbst") { this._rbTun("stopp", { e: k }, k); return true; }
    if (a === "n2rba") { this._rbN = null; this._rbTun("alle", k === "stopp" ? {} : { ziel: k }, "alle").then((r) => { if (r && r.ergebnis && k !== "stopp") { this._rbN = r.ergebnis.nicht; this._render(); } }); return true; }
    if (a === "n2rbfrei") { this._rbTun("frei", { e: k }, k); return true; }
    if (!this._admin()) return true;
    if (a.startsWith("n2rbx")) { this._rbhAct(a, k); return true; }
    if (a === "n2rbstu") { const [r, s] = k.split("|"); this._rbTun("einstellen", { [r]: { ...this._rbD.cfg[r], stufe: s } }); return true; }
    if (a === "n2rbra") { this._rbTun("einstellen", { rauch: !this._rbD.cfg.rauch }); return true; }
    if (a === "n2rbum") { if (B) this._rbZu(); this._rbTun("umzug", { antwort: k }).then((r) => { if (!r) return; if (r.ergebnis && r.ergebnis.probe) this._rbProbe(""); else this._n2SaMeldung(k === "nein" ? "Modul 9 fährt weiter" : k === "zurueck" ? "Modul 9 fährt wieder" : "Modul 6 hat übernommen"); }); return true; }
    if (a === "n2rbh") { if (B) this._rbZu(); const b = document.createElement("button"); b.dataset.n2act = "rbxopen"; if (!this._n2SaAuf || !this._n2SaAuf("rbh", b)) this._rbOeffne(); return true; }
    if (a === "n2rbz") { if (B) this._rbZu(); const b = document.createElement("button"); b.dataset.n2act = "rbxopen"; if (!this._n2SaAuf || !this._n2SaAuf("rb", b)) this._rbOeffne(); return true; }
    if (a === "n2rbopen") this._rbOeffne();
    else if (a === "n2rbwahl") { if (B) { B.art = "wahl"; B.fehler = ""; this._rbSuche(); this._rbNeu(); } else this._rbOeffne("wahl"); }
    else if (a === "n2rbpr") this._rbProbe(k);
    else if (a === "n2rbmod") { this._rbZu(); this._mdAct("mdtog", { dataset: { k: "rb" }, closest: () => null }); }
    else if (a === "n2rbfo") { if (!this._rbB) this._rbOeffne(); if (this._rbB) { this._rbB.art = "frost"; this._rbNeu(); } }
    else if (!B) return true;
    else if (a === "n2rbhaupt") { B.art = "haupt"; this._rbNeu(); }
    else if (a === "n2rbein") { B.art = "ein"; B.e = k; this._rbNeu(); }
    else if (a === "n2rbme") { B.f.melden = !B.f.melden; this._rbNeu(); }
    else if (a === "n2rbfr") { const F = this._rbFrost(B.f); B.f.frost = { ...F, an: !F.an }; this._rbNeu(); }
    else if (a === "n2rbgs") { const x = B.f.laeden.find((y) => y.e === k); x.geschuetzt = !x.geschuetzt; this._rbNeu(); }
    else if (a === "n2rbhi") { B.f.hinweis = !B.f.hinweis; this._rbNeu(); }
    else if (a === "n2rbhz") { const x = B.f.laeden.find((y) => y.e === B.e); x.hitze = x.hitze === false; this._rbNeu(); }
    else if (a === "n2rbtu") { const x = B.f.laeden.find((y) => y.e === B.e); x.tuer = !x.tuer; this._rbNeu(); }
    else if (a === "n2rbw") { const i = B.f.laeden.findIndex((x) => x.e === k); if (i >= 0) B.f.laeden.splice(i, 1); else { const g = B.G.find((x) => x.e === k); B.f.laeden.push({ e: k, name: "", seite: "", kontakt: "", tuer: !!(g && g.tuer), probe: "", zeit: 0, wind: (g && g.wind) || 0 }); } this._rbNeu(); }
    else if (a === "n2rbwei") { const mk = B.f.markisen.find((x) => !x.raus); if (B.f.laeden.some((x) => !x.probe)) this._rbProbe(""); else if (mk) this._mkAct("n2rbmp", mk.e); else this._rbSichern().then((r) => { if (r) { this._rbZu(); this._n2SaMeldung("Gespeichert"); } }); }
    else if (a === "n2rbsave") this._rbSichern().then((r) => { if (r) { this._rbZu(); this._n2SaMeldung("Gespeichert"); } });
    else if (a === "n2rbpl") this._rbTun("probe", { e: B.e }).then((r) => { if (r && this._rbB === B) { B.p = r.ergebnis; this._rbNeu(); } });
    else if (a === "n2rbpn") this._rbWeiter(B.e);
    else if (a === "n2rbpa") { const e = B.e; this._rbTun("probe_antwort", { e, sah: k }).then((r) => { if (!r || this._rbB !== B) return; B.f = JSON.parse(JSON.stringify(r.stand.cfg)); if (k === "nichts") { B.p = null; B.fehler = "Prüfe, ob der Antrieb Strom hat und in Home Assistant fährt."; this._rbNeu(); } else this._rbWeiter(e); }); }
    return true;
  }
