  /* ================= next2: Modul 8 „Auswertung“ =================
     Vier Zahlen, Verlauf, Ladungen. Alles Weitere liegt in einem Blatt (B.s): alle Ladungen, Zahlen im Vergleich, Gefahren, Unterwegs, Mehr. */
  static EV_MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  /* Zeitraum, Summen, Vorzeitraum und Ladungen an einer Stelle. Läuft der Zeitraum noch, zählt beim Vorzeitraum nur derselbe Anteil. */
  _evZahlen() {
    this._wbStatLoad();
    const D0 = (this._wbStD && this._wbStD.data) || null; if (!D0 || D0.error) return { fehler: D0 ? 1 : 0 };
    const S = this._evSt(), R = this._evRange(S.per, S.at), D = this._wbAwMerge(D0), T = this._evAgg(D.days, R.d0, R.d1), lauf = R.d1 > new Date();
    const pE = lauf && S.per !== "d" ? (() => { const t = new Date(R.prev); t.setDate(t.getDate() + Math.ceil((new Date() - R.d0) / 864e5)); return t < R.d0 ? t : R.d0; })() : R.d0, V = this._evAgg(D.days, R.prev, pE);
    const ses = D.sessions.filter((x) => { const t = new Date(x.start); return t >= R.d0 && t < R.d1; }), fd = (t) => t.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
    const titel = S.per === "d" ? R.d0.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long", year: "numeric" }) : S.per === "w" ? `${fd(R.d0)} bis ${fd(new Date(R.d1 - 864e5))}` : S.per === "m" ? `${this.constructor.EV_MON[R.d0.getMonth()]} ${R.d0.getFullYear()}` : String(R.d0.getFullYear());
    return { D0, D, S, R, T, V, ses, lauf, titel, vor: { d: "Vortag", w: "Vorwoche", m: "Vormonat", y: "Vorjahr" }[S.per] };
  }
  _evAuswertung() {
    const Z = this._evZahlen(); if (!Z.T) return `<section class="card empty">${this._gx("meter", 40)}<p class="m8t">${Z.fehler ? `Die Auswertung konnte gerade nicht geladen werden. <button class="lnk" data-act="wbstretry">Nochmal versuchen</button>` : "Die Auswertung wird geladen …"}</p></section>`;
    const { S, T, ses } = Z, adm = this._admin();
    const seg = [["d", "Tag"], ["w", "Woche"], ["m", "Monat"], ["y", "Jahr"]].map(([k, t]) => `<button class="${S.per === k ? "on" : ""}" data-act="wbvper" data-k="${k}" aria-pressed="${S.per === k}">${t}</button>`).join("");
    return `<div class="m8n"><div class="m8c" role="group" aria-label="Zeitraum">${seg}</div><div class="m8w"><button data-act="wbvnav" data-k="-1" aria-label="Zurück">‹</button><b>${esc(Z.titel)}</b><button data-act="wbvnav" data-k="1" aria-label="Weiter" ${Z.lauf ? "disabled" : ""}>›</button></div></div>
      ${this._evBilanz(Z)}
      <div class="m82 aw"><section class="card"><h2>${this._gx("meter", 26)}${{ d: "Ladungen an diesem Tag", y: "Geladen je Monat" }[S.per] || "Geladen je Tag"}</h2>${T.kwh > 0.05 ? this._evBalken(Z) : `<p class="m8t">In diesem Zeitraum wurde nicht geladen.</p>`}</section>
      <section class="card"><h2>${this._gx("schedule", 26)}Ladungen${ses.length > 5 ? `<button class="lnk m8re" data-act="n2evb" data-k="ladungen">Alle ${ses.length} ›</button>` : ""}</h2>${ses.length ? `<div class="m8li">${ses.slice(0, 5).map((x) => this._evLadung(x)).join("")}</div>` : `<p class="m8t">Keine Ladungen in diesem Zeitraum.</p>`}
        <div class="m8c">${adm ? `<button data-act="n2evb" data-k="unterwegs">Unterwegs geladen</button>` : ""}<button data-act="wbvpdf">Ladenachweis</button><button data-act="n2evb" data-k="mehr">Mehr …</button></div></section></div>`;
  }
  _evBalken({ S, R, D, ses }) {
    const MK = this.constructor.EV_MON, TG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], B = [];
    if (S.per === "y") for (let m = 0; m < 12; m++) { const a = new Date(R.d0.getFullYear(), m, 1); B.push({ l: MK[m].slice(0, 3), n: MK[m], ...this._evAgg(D.days, a, new Date(R.d0.getFullYear(), m + 1, 1)), go: a, p: "m" }); }
    else if (S.per === "d") ses.slice().reverse().forEach((x) => B.push({ bat: x.bat || 0, l: x.src === "away" ? "unterw." : new Date(x.start).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), pv: x.pv, grid: x.src === "away" ? 0 : x.kwh - x.pv, aw: x.src === "away" ? x.kwh : 0 }));
    else for (let t = new Date(R.d0); t < R.d1; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) B.push({ l: S.per === "w" ? TG[t.getDay()] : String(t.getDate()), n: t.toLocaleDateString("de-DE", { day: "numeric", month: "long" }), ...this._evAgg(D.days, t, new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)), go: new Date(t), p: "d" });
    const W = this._evNarrow() ? 330 : 560, H = 184, un = 158, mx = Math.max(1, ...B.map((b) => b.pv + b.grid + (b.aw || 0))), r10 = 10 ** Math.floor(Math.log10(mx / 2)), st = [1, 2, 5, 10].map((x) => x * r10).find((x) => mx / x <= 3.01) || mx, li = 30, bw = (W - li - 4) / Math.max(1, B.length), br = Math.min(bw * 0.68, 40), Y = (v) => un - v / mx * (un - 14), sch = B.length > 16 ? 5 : 1;
    const lin = []; for (let v = st; v <= mx * 1.001; v += st) lin.push(v);
    const sum = B.reduce((a, b) => ({ pv: a.pv + b.pv, grid: a.grid + b.grid, aw: a.aw + (b.aw || 0), bat: a.bat + (b.bat || 0) }), { pv: 0, grid: 0, aw: 0, bat: 0 });
    return `<svg class="m8v" viewBox="0 0 ${W} ${H}" role="img" aria-label="Geladene Kilowattstunden nach Herkunft">${lin.map((v) => `<line x1="${li}" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="gl"/><text x="${li - 5}" y="${(Y(v) + 4).toFixed(1)}" class="tz e">${num(v, v % 1 ? 1 : 0)}</text>`).join("")}<text x="0" y="10" class="tz">kWh</text>
      ${B.map((b, i) => { const x = li + i * bw + (bw - br) / 2, g = b.pv + b.grid + (b.aw || 0); let u = un; const t = [[b.pv, "so"], [b.bat || 0, "ak"], [b.grid - (b.bat || 0), "ne"], [b.aw || 0, "aw"]].map(([v, c]) => { const h = v / mx * (un - 14); if (h < 0.4) return ""; u -= h; return `<rect x="${x.toFixed(1)}" y="${u.toFixed(1)}" width="${br.toFixed(1)}" height="${Math.max(0.6, h - 1).toFixed(1)}" rx="2" class="${c}"/>`; }).join("");
        return `<g ${b.go && g > 0 ? `class="k" role="button" tabindex="0" data-act="wbvgo" data-k="${b.go.getTime()}" data-p="${b.p}" aria-label="${esc(b.n)}: ${num(g, 1)} kWh"` : ""}><title>${esc(b.n || b.l)}: ${num(g, 1)} kWh, davon Sonne ${num(b.pv, 1)}</title><rect x="${(li + i * bw).toFixed(1)}" y="10" width="${bw.toFixed(1)}" height="${un - 10}" fill="transparent"/>${t}</g>${sch === 1 || i === 0 || (i + 1) % sch === 0 ? `<text x="${(x + br / 2).toFixed(1)}" y="${H - 8}" class="tz m">${esc(b.l)}</text>` : ""}`; }).join("")}<line x1="${li}" x2="${W}" y1="${un}" y2="${un}" class="ba"/></svg>
      <div class="m8l"><span class="so">Sonne ${num(sum.pv, 0)}</span>${sum.bat > 0.05 ? `<span class="ak">Hausakku ${num(sum.bat, 0)}</span>` : ""}<span class="ne">Netz ${num(sum.grid - sum.bat, 0)}</span>${sum.aw > 0.05 ? `<span class="aw">Unterwegs ${num(sum.aw, 0)}</span>` : ""}</div>`;
  }
  _evLadung(x, wahl) {
    const t = new Date(x.start), aw = x.src === "away", ed = !x.running && !aw && this._admin(), on = wahl && wahl.has(x.start), pick = wahl && ed;
    const zus = [aw ? (x.note ? `unterwegs, ${esc(x.note)}` : "unterwegs") : x.running ? "läuft gerade" : `${t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr${x.min ? `, ${x.min >= 60 ? `${num(x.min / 60, 1)} Std.` : `${num(x.min, 0)} Min.`}` : ""}`, x.card && esc(x.card), !aw && x.note && esc(x.note), x.biz && "dienstlich", (x.edit || x.orig != null || x.pcost || x.pct != null) && "von Hand geändert", x.src === "goe" && "aus der go-e-App"].filter(Boolean).join(", ");
    const in_ = `${pick ? `<span class="evck" aria-hidden="true">${on ? ic("check", 14) : ""}</span>` : `<time>${t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</time>`}<span><b>${esc(aw ? "Unterwegs" : x.veh || "Unbekannt")}${pick ? `, ${t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : ""}</b><small>${zus}</small></span><span class="r"><b>${num(x.kwh, 1)} kWh</b><small>${aw ? "" : `${num(x.kwh > 0 ? x.pv / x.kwh * 100 : 0, 0)} % Sonne, `}${num(x.cost, 2)} €</small></span>`;
    return pick ? `<button class="${on ? "on" : ""}" role="checkbox" aria-checked="${!!on}" data-act="wbvsel" data-k="${esc(x.start)}">${in_}</button>` : ed && !wahl ? `<button data-act="wbvses" data-k="${esc(x.start)}" aria-label="Ladung vom ${t.toLocaleDateString("de-DE")} bearbeiten">${in_}</button>` : aw && this._admin() ? `<button data-act="n2evb" data-k="unterwegs">${in_}</button>` : `<div>${in_}</div>`;
  }

  /* ---- Blatt (liegt neben #main, übersteht jedes Neuzeichnen). Öffnet sich darüber ein Fenster, macht es so lange Platz. */
  _evBNeu() {
    const B = this._evB, r = this.shadowRoot; let b = r.querySelector("sw-blatt.n2evb");
    if (!B) return; if (this._modal) { if (b && b.offen) { this._evBWeg = true; b.offen = false; } return; }
    if (!b) { b = document.createElement("sw-blatt"); b.className = "n2evb n2rab2"; b.breite = 680; r.append(b); b.addEventListener("sw-schliessen", () => { if (!this._modal) this._evB = null; }); }
    const ae = r.activeElement; if (b.offen && B.s === b._s && ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName) && b.contains(ae)) return;
    const S = { ladungen: ["Alle Ladungen", "_evBLadungen"], zahlen: ["Zahlen im Vergleich", "_evBZahlen"], km: ["Gefahren", "_evBKm"], unterwegs: ["Unterwegs geladen", "_evBUnterwegs"], mehr: ["Mehr", "_evBMehr"] }[B.s], html = this[S[1]](); b.titel = S[0]; b._s = B.s;
    if (b._html !== html) { b.innerHTML = html; b._html = html; } if (!b.offen) b.offen = true;
  }
  _evBZu() { const b = this.shadowRoot.querySelector("sw-blatt.n2evb"); this._evB = null; if (b) b.offen = false; }
  _evBZeit(Z) { return `<p class="m8t"><b>${esc(Z.titel)}</b></p>`; }
  _evBLadungen() {
    const Z = this._evZahlen(); if (!Z.T) return `<p class="m8t">Wird geladen …</p>`;
    const W = this._evSel(), { ses, T, S, D0, R } = Z, adm = this._admin(), ids = ses.filter((x) => !x.running && x.src !== "away").map((x) => x.start), alle = ids.length && ids.every((x) => W.set.has(x));
    /* Läuft eine Ladung über Mitternacht, ist die Rechnung am Tag nicht eindeutig: dann kein Hinweis */
    const uber = S.per === "d" && (D0.sessions || []).some((x) => { const a = new Date(x.start); return a < R.d0 && new Date(a.getTime() + (x.min || 0) * 6e4) >= R.d0; }), fehlt = uber ? 0 : Math.max(0, T.kwh - ses.reduce((a, x) => a + x.kwh, 0));
    return `${this._evBZeit(Z)}${adm && ids.length ? `<div class="m8c">${W.on ? `<button data-act="wbvselall" data-all="${esc(ids.join("|"))}">${alle ? "Keine" : `Alle ${ids.length}`}</button><button data-act="wbvselveh" ${W.set.size ? "" : "disabled"}>Auto zuordnen</button><button class="rot" data-act="wbvseldel" ${W.set.size ? "" : "disabled"}>${W.set.size ? `${W.set.size} löschen` : "Löschen"}</button><button data-act="wbvselon">Fertig</button>` : `<button data-act="wbvselon">Auswählen</button>`}</div>` : ""}
      ${ses.length ? `<div class="m8li">${ses.map((x) => this._evLadung(x, W.on ? W.set : null)).join("")}</div>` : `<p class="m8t">Keine Ladungen in diesem Zeitraum.</p>`}
      ${fehlt > 0.3 ? this._btFInfo(`${num(fehlt, 1)} kWh stehen in keiner Ladung. Sie zählen in der Auswertung mit. Das passiert nach einem Neustart beim Laden oder wenn Ladungen gelöscht wurden.`, "warn") : ""}${this._btFInfo("Eine Ladung über Mitternacht zählt an dem Tag, an dem sie begonnen hat.")}`;
  }
  _evBZahlen() {
    const Z = this._evZahlen(); if (!Z.T) return `<p class="m8t">Wird geladen …</p>`;
    const { T, V, ses, R, S } = Z, adm = this._admin(), cv = this._wb().vehicles || [], ant = (x) => (x.pv + x.grid > 0 ? x.pv / (x.pv + x.grid) * 100 : null), je = (a, b) => (b > 0 ? a / b * 100 : null), zl = (v, d, u) => (v == null ? "–" : `${num(v, d)} ${u}`);
    const zeile = ([t, a, b, d, u]) => `<tr><th>${t}</th><td>${zl(a, d, u)}</td><td>${zl(b, d, u)}</td></tr>`;
    const auto = Object.entries(T.veh).sort((a, b) => b[1].kwh - a[1].kwh), karten = {}; ses.forEach((x) => { if (!x.card) return; const k = karten[x.card] || (karten[x.card] = { kwh: 0, cost: 0, n: 0, veh: x.veh, L: [] }); k.kwh += x.kwh; k.cost += x.cost; k.n++; if (!x.running) k.L.push(x.start); });
    return `${this._evBZeit(Z)}<table class="m8ta"><thead><tr><td></td><th>${{ d: "Der Tag", w: "Die Woche", m: "Der Monat", y: "Das Jahr" }[S.per]}</th><th>${Z.vor}</th></tr></thead><tbody>${[["Geladen", T.kwh, V.kwh, 1, "kWh"], ["Sonne zu Hause", ant(T), ant(V), 0, "%"], ["Kosten", T.cost, V.cost, 2, "€"], ["Gespart gegenüber nur Netzstrom", Math.max(0, T.full - T.cost), Math.max(0, V.full - V.cost), 2, "€"], ["Gefahren", T.km || null, V.km || null, 0, "km"], ["Verbrauch je 100 km", je(T.kwh, T.km), je(V.kwh, V.km), 1, "kWh"], ["Kosten je 100 km", je(T.cost, T.km), je(V.cost, V.km), 2, "€"]].map(zeile).join("")}</tbody></table>
      ${Z.lauf && S.per !== "d" ? `<p class="m8t">Verglichen wird mit demselben Teil davon, weil der Zeitraum noch läuft.</p>` : ""}
      ${auto.length ? `<h4>Je Auto</h4><div class="m8li">${auto.map(([n, v]) => { const x = cv.find((y) => y.name === n); return `<div><i aria-hidden="true">${x ? this._evThumb(x, 64) : this._gx("car", 28)}</i><span><b>${esc(n)}</b><small>${v.km > 0 ? `${num(v.km, 0)} km${v.kwh > 0 ? `, ${num(v.kwh / v.km * 100, 1)} kWh je 100 km` : ""}` : "ohne Kilometer"}</small>${n === "Unbekannt" && adm && cv.length ? `<button class="lnk" data-act="wbvasg" data-k="${R.d0.getTime()}" data-e="${R.d1.getTime()}">Auto zuordnen</button>` : ""}</span><span class="r"><b>${num(v.kwh, 1)} kWh</b><small>${num(v.cost, 2)} €</small></span></div>`; }).join("")}</div>` : ""}
      ${Object.keys(karten).length ? `<h4>Je Karte</h4><div class="m8li">${Object.entries(karten).map(([n, k]) => `<div><span><b>${esc(n)}</b><small>${esc(k.veh || "Unbekannt")}, ${k.n} ${k.n === 1 ? "Ladung" : "Ladungen"}</small>${adm && k.L.length ? `<button class="lnk" data-act="wbvcardveh" data-k="${esc(n)}" data-all="${esc(k.L.join("|"))}">Anderes Auto zuordnen</button>` : ""}</span><span class="r"><b>${num(k.kwh, 1)} kWh</b><small>${num(k.cost, 2)} €</small></span></div>`).join("")}</div>` : ""}
      ${this._evKosten(T)}`;
  }
  /* Bezahlt und entgangen getrennt: Die Kosten oben sind nur, was du wirklich bezahlst */
  _evKosten(T) {
    const z = (t, u, e) => `<div><span><b>${t}</b><small>${u}</small></span><span class="r"><b>${num(e, 2)} €</b></span></div>`, zu = Math.max(0, T.cost - T.weg), netz = Math.max(0, T.grid - T.bat), neben = T.fe + T.ba;
    return `<h4>Woraus sich die Kosten ergeben</h4><div class="m8li">${z("Netzstrom zu Hause", `${num(netz, 1)} kWh`, zu)}${T.aw > 0.05 ? z("Unterwegs", `${num(T.aw, 1)} kWh`, T.weg) : ""}</div>
      ${neben > 0.005 ? `<h4>Was dir dafür entgeht</h4><div class="m8li">${T.fe > 0.005 ? z("Sonne nicht eingespeist", `${num(T.pv, 1)} kWh`, T.fe) : ""}${T.ba > 0.005 ? z("Strom aus dem Hausakku", `${num(T.bat, 1)} kWh, mit Speicherverlust`, T.ba) : ""}</div><p class="m8t">Zusammen mit den Kosten sind das <b>${num(T.cost + neben, 2)} €</b>.</p>` : ""}
      ${this._btFInfo(neben > 0.005 ? "Für Sonne bezahlst du nichts, du bekommst nur keine Einspeisevergütung dafür. Beim Hausakku gilt dasselbe, gerechnet wird, als wäre er mit Sonne geladen." : "Kosten sind der Netzstrom zu Hause und was du unterwegs bezahlt hast. Einspeisung und Hausakku zählen mit, sobald eine Vergütung eingetragen ist. Ältere Ladungen haben diese Werte nicht.")}`;
  }
  _evBKm() { const Z = this._evZahlen(); return Z.T ? `${this._evBZeit(Z)}<div class="evkmw">${this._evKmCards(Z.D, Z.S, Z.R, Z.T, Z.V, Z.lauf)}</div>` : `<p class="m8t">Wird geladen …</p>`; }
  _evBUnterwegs() { return this._wbAwayPage(); }
  _evBMehr() {
    const adm = this._admin(), n = (((this._wbStD && this._wbStD.data) || {}).sessions || []).length, z = (a, sym, t, u, c = "") => `<button class="be ${c}" data-act="${a}"><i aria-hidden="true">${this._gx(sym, 28) || ic("list", 24)}</i><span><b>${t}</b><small>${u}</small></span><em aria-hidden="true">›</em></button>`;
    return `<div class="beg">${z("wbvpdf", "euro", "Ladenachweis", "Als PDF, zum Beispiel für den Arbeitgeber")}${z("wbcsv", "meter", "Als Tabelle speichern", "Alle Tage und Ladungen als CSV-Datei")}${adm && this._goeOn() ? z("wbgoe", "wallbox", "Aus der go-e übernehmen", "Fehlende Ladungen aus dem Ladelog der go-e-App") : ""}</div>${adm && n ? `<div class="beg">${z("wbvclear", "fuse", "Alle Ladungen löschen", `${n} gespeicherte Ladungen. Vorher wird noch einmal gefragt`, "m8rot")}</div>` : ""}`;
  }
  _n2EvbAct(a, k) { if (k === "zu") { this._evBZu(); return true; } this._evB = { s: k }; this._evBNeu(); return true; }
