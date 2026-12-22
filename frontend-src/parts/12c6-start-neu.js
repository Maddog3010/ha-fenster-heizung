  /* ================= Startseite Neu (Next, P2) =================
     Bausteine: Kopf mit Status-Chip, Kennzahlen-Reihe, Karte mit Kopf (.s2c), Kennzahl-Kachel (.s2kz), Zeile (.s2r).
     Die Seite nutzt die vorhandenen Datenfunktionen und Blöcke weiter (Reihenfolge, Ein- und Ausblenden bleiben).
     Aktiv nur in der Next-Version, per Schalter „Startseite: Neu / Klassisch“ umschaltbar. Keine Bubbles. */
  /* Baustein: Chip mit Zustand (ok / hint / warn) */
  /* Schnittstelle für Module mit eigener Datei (Müll, Licht, Abrechnung, Saugroboter): der neue Stil gilt seit N6.2a immer */
  _s2On() { return true; }
  _s2Chip(txt, z) { return `<span class="s2chip z-${z || "ok"}">${esc(txt)}</span>`; }
  /* Baustein: Kennzahl-Kachel, antippen öffnet das Modul (mod = null: reine Anzeige) */
  _s2Kz(lbl, val, unit, sub, mod, z, tab, act) {
    const inner = `<small>${esc(lbl)}</small><b>${esc(val)}<i>${esc(unit)}</i></b><em>${esc(sub || "")}</em>`;
    return act ? `<button class="s2kz${z ? ` ${z}` : ""}" data-act="${act}">${inner}</button>` : mod == null ? `<div class="s2kz stat${z ? ` ${z}` : ""}">${inner}</div>` : `<button class="s2kz${z ? ` ${z}` : ""}" data-act="${tab ? "tmgo" : "hzgo"}" data-k="${mod}">${inner}</button>`;
  }
  /* Kennzahlen-Reihe (Solar, Haus, Netz, Akku; ohne Energie-Modul die Außentemperatur) */
  _s2KzRow(tab) {
    const o = this._out(), N = this._enOn() ? this._enNow() : null, kz = [];
    if (N) {
      kz.push(this._s2Kz("Solar", num(N.pv / 1000, 1), "kW", N.pv > 50 ? "erzeugt" : "keine Sonne", "en", N.pv > 50 ? "g" : "", tab));
      kz.push(this._s2Kz("Haus", num(N.house / 1000, 1), "kW", "Verbrauch", "en", "", tab));
      kz.push(N.exp > 0 ? this._s2Kz("Netz", num(N.exp / 1000, 1), "kW", "Einspeisung", "en", "g", tab) : this._s2Kz("Netz", num(N.imp / 1000, 1), "kW", N.imp > 0 ? "Bezug" : "ausgeglichen", "en", N.imp > 0 ? "a" : "", tab));
      if (N.soc != null) kz.push(this._s2Kz("Akku", num(N.soc, 0), "%", N.bc > 0 ? "lädt" : N.dis > 0 ? "entlädt" : "bereit", "en", "", tab));
    }
    if (o.t != null && kz.length < 4) kz.push(this._s2Kz("Außen", num(o.t, 1), "°C", "", null, o.t <= 0 ? "b" : "", tab));
    return kz.length ? `<div class="s2kr n${kz.length}">${kz.join("")}</div>` : "";
  }
  /* Kopf: Begrüßung, Status als Chip, darunter die Kennzahlen-Reihe (tab: Tablet, ohne Hinweiskarte, antippen öffnet Tablet-Modul) */
  _s2Kopf(hints, tab) {
    const L = this._hzLevel(hints), g = this._hzGreet().split(" · "), tap = !tab && (L.n || L.info);
    const LK = !tab ? S2LOOK.home : null, chip = `<${tap ? `button data-act="hzgo" data-k="" data-b="hinweise"` : "div"} class="s2st z-${L.z}">${this._s2Chip(L.t, L.z)}</${tap ? "button" : "div"}>`;
    if (LK) return `<div class="s2kopf s2lv s2j" style="--ac:${LK[0]}"><div class="s2strip">${S2SZENE("home", LK[0])}</div><div class="s2hd"><div class="s2gr"><b>${g[0]}</b><small>${g[1] || ""}</small></div>${chip}</div>
      ${this._s2KzRow(tab)}</div>${this._advCard ? this._advCard() : ""}`;
    return `<div class="s2kopf s2tk"><div class="s2hd"><div class="s2gr"><b>${g[0]}</b><small>${g[1] || ""}</small></div>${chip}</div>
      ${this._s2KzRow(tab)}</div>${tab || !this._advCard ? "" : this._advCard()}`;
  }
  /* Energie: große Kachel mit Netz, Haus, Solar, Speicher; E-Auto als eigene Zeile nur mit Modul 8 */
  /* A6 Kompaktkarte „Hausfluss“: Sonne oben, Netz links, Haus in der Mitte, Akku rechts, darunter eine Zeile mit Eigenanteil, Akku und Kosten */
  _hzHausfluss() {
    if (!this._mdList().some((m) => m.id === "ef") || !this._mdState().on.ef) return "";
    if (!this._efxD) { this._efxLoad(); return ""; }
    if (!this._efxSp() || !this._tm2EfNodes().length) return "";
    const K = this._efxKompakt(), f = (w) => this._efxFmtW(Math.abs(w)), col = { pv: "#fbbf24", net: K.net && K.net.w > 5 ? "#34d399" : "#818cf8", bat: "#a78bfa" };
    const at = (g, x, y, sz) => g.replace("<svg ", `<svg x="${x - sz / 2}" y="${y - sz / 2}" `);
    const H = this._efxStatLoad({ range: "day", off: 0 }), T = H && H.any ? H.tot : null, price = Number(this._price()) || 0, eur = T && price > 0 ? T.imp * price / 100 : null;
    const ln = (d, c, w, fwd) => `<path class="ln${Math.abs(w) > 5 ? " on" : ""}${fwd ? "" : " rev"}" d="${d}" stroke="${c}"/>`;
    const node = (x, y, c, glyph, v, l) => `<circle cx="${x}" cy="${y}" r="22" style="fill:color-mix(in srgb,${c} 14%,transparent);stroke:${c}" stroke-width="2.4"/>${glyph}${v != null ? `<text class="v" x="${x}" y="${y + 40}">${esc(v)}</text><text class="l" x="${x}" y="${y + 54}">${esc(l)}</text>` : ""}`;
    const pv = K.pv, bat = K.bat, net = K.net, nd = (s) => !s || s.nd;
    const svg = `<svg class="hzk" viewBox="0 0 320 178" role="img" aria-label="Hausfluss: Solar, Netz, Haus und Akku">
      ${pv ? ln("M160,70 L160,52", col.pv, pv.w, false) : ""}${net ? ln("M130,100 L74,100", col.net, net.w, net.w > 5) : ""}${bat ? ln("M190,100 L246,100", col.bat, bat.w, bat.w > 5) : ""}
      ${pv ? node(160, 28, col.pv, at(this._gx("pvRoof", 34, { on: pv.w < -5 }), 160, 28, 34), null) : ""}${pv ? `<text class="v" x="200" y="33" style="text-anchor:start">${nd(pv) ? "–" : esc(f(pv.w))}</text>` : ""}
      ${net ? node(50, 100, col.net, at(this._gx("grid", 34, {}), 50, 100, 34), nd(net) ? "–" : f(net.w), net.w > 5 ? "Einspeisung" : net.w < -5 ? "Bezug" : "Netz") : ""}
      <g transform="translate(160,100)">${this._efxRingSvg(K.mix, 30, 5)}${at(this._gx("house", 30, { on: true }), 0, -1, 30)}</g><text class="v" x="160" y="142">${esc(this._efxFmtW(Math.abs(K.hubW)))}</text><text class="l" x="160" y="156">Haus</text>
      ${bat ? node(270, 100, col.bat, at(this._gx("battery", 34, { lvl: K.soc == null ? null : K.soc, z: true }), 270, 100, 34), nd(bat) ? "–" : f(bat.w), K.soc != null ? `Akku ${Math.round(K.soc)} %` : bat.w > 5 ? "lädt" : bat.w < -5 ? "entlädt" : "Akku") : ""}</svg>`;
    const cap = [K.eigen != null ? `<b>${K.eigen} %</b> eigen` : "", K.soc != null ? `Akku <b>${Math.round(K.soc)} %</b>` : "", eur != null ? `<b>${num(eur, 2)} €</b> heute` : ""].filter(Boolean).join(" · ");
    return `<div class="card s2c hzgo" data-act="hzgo" data-k="ef" role="button" tabindex="0"><h2>${ic("energy", 18)}Hausfluss<span class="hzrt">Modul 19</span></h2>${svg}${cap ? `<div class="hzkc">${cap}</div>` : ""}</div>`;
  }
  _s2Energie() {
    if (!this._enOn()) return ""; const N = this._enNow(); if (!N) return "";
    const E = this._mdState().on.ev ? this._evStartK() : null, mini = this._m3ScMini(N);
    const t = (l, v, s, c) => this._labTile(l, v, s, c);
    const net = N.exp > 0 ? t("Netz", `${num(N.exp / 1000, 1)} kW`, "Einspeisung", "green") : t("Netz", `${num(N.imp / 1000, 1)} kW`, N.imp > 0 ? "Bezug" : "ausgeglichen", N.imp > 0 ? "amber" : "");
    const ev = E ? `<button class="s2r" data-act="hzgo" data-k="ev"><span class="s2ri">${ic("car", 20)}</span><span class="s2rx"><b>${esc(E.name || "E-Auto")}</b><small>${E.chg ? "lädt" : "steht"}</small></span><span class="s2rv">${E.est ? "≈ " : ""}${num(E.soc, 0)} %</span></button>` : "";
    return `<div class="card s2c hzgo" data-act="hzgo" data-k="en" role="button" tabindex="0"><h2>${ic("energy", 18)}Energie jetzt<span class="hzrt">Modul 3</span></h2>${mini ? `<div class="m3mrow">${mini}</div>` : ""}<div class="lugrid">${net}${t("Haus", `${num(N.house / 1000, 1)} kW`, "Verbrauch", "")}${t("Solar", `${num(N.pv / 1000, 1)} kW`, N.pv > 50 ? "erzeugt" : "aus", N.pv > 50 ? "green" : "")}${N.soc != null ? t("Speicher", `${num(N.soc, 0)} %`, N.bc > 0 ? "lädt" : N.dis > 0 ? "entlädt" : "bereit", "") : ""}</div></div>${ev ? `<div class="card s2c s2ev">${ev}</div>` : ""}`;
  }
  /* n29 (nur Handy): Doppelten Titel vermeiden. Steht oben im Modul ein Kopf mit Bild (Look J) mit dem Modulnamen, zeigt die Kopfleiste nur noch „Modul …“. */
  _nxKopfKurz(sr) {
    if (!sr) return;
    try { if (!window.matchMedia("(max-width:600px)").matches) return; } catch (_) { return; }   /* nur am Handy, der Desktop bleibt wie bisher */
    const main = sr.getElementById("main"), b = main && main.querySelector(".bar .brand b"), mn = b && b.querySelector(".mn");
    const kopf = main && main.querySelector(".s2kopf.s2mod.s2j");   /* Modul-Kopf mit Bild, egal wie tief eingebettet (Modul 1 legt ihn in eigene Abschnitte) */
    if (!b || !mn || !kopf) return;
    const nr = mn.textContent.replace(/[\s–-]+$/, "").trim();
    if (!nr) return;
    b.title = b.textContent.trim(); b.textContent = nr; b.classList.add("nxkurz");
    const mv = main.querySelector(".bar .brand span .mvb"); if (mv) b.appendChild(mv);   /* Modulversion neben „Modul …“, die Kopfleiste wird eine Zeile flacher */
  }
  /* Baustein: Modulkopf (Titel, Untertitel, Statuschip, große Zahl, Kennzahlen-Reihe, optional Knöpfe) für Module in Next */
  /* Look (Farbe, Symbol, Szene) eines Moduls, auch für Add-ons */
  _s2Look(id) { return S2LOOK[id] || S2LOOK_DEF; }
  /* Bildstreifen eines Moduls (auch für Add-ons) */
  _s2Szene(id, ac) { return S2SZENE(id, ac); }
  _s2Modkopf(titel, sub, chip, kz, acts, big, id) {
    const L = S2LOOK[id] || S2LOOK_DEF, bg = big ? `<div class="bigrow">${big}</div>` : "";
    return `<div class="s2kopf s2mod s2lv s2j" style="--ac:${L[0]}"><div class="s2strip">${S2SZENE(id, L[0])}</div><div class="s2hd"><div class="s2gr"><b>${esc(titel)}</b><small>${esc(sub || "")}</small></div>${chip || ""}</div>${bg}${kz && kz.length ? `<div class="s2kr n${kz.length}">${kz.join("")}</div>` : ""}${acts || ""}</div>`;
  }
  /* Das gemeinsame Banner aller Module (_modHero) im neuen Stil: Titel, Zustand als Chip, große Zahl, Zusatzchips */
  _s2Hero(o, id) {
    const chips = (o.chips || []).filter(Boolean), Z = { ok: "ok", warn: "hint", bad: "warn", dev: "mut", soon: "mut" }, st = [], rest = [];
    chips.forEach((c) => { const m = /^§(dev|soon|ok|warn|bad)\|(.*)$/.exec(c); if (m) st.push([m[2], Z[m[1]]]); else rest.push(c); });
    const head = st.length ? this._s2Chip(st[0][0], st[0][1]) : "", more = [...st.slice(1).map((x) => x[0]), ...rest];
    const dup = o.small && o.big && String(o.lbl || "").startsWith(String(o.big));   /* Titel nicht doppelt als große Zahl */
    const big = !dup && o.big != null && o.big !== "" ? `<div class="s2big${o.small ? " sm" : ""}"><b>${esc(o.big)}${o.unit ? `<i>${esc(o.unit)}</i>` : ""}</b></div>` : "";
    return this._s2Modkopf(o.lbl, o.sub, head, [], more.length ? `<div class="s2pills">${more.map((c) => `<span>${esc(c)}</span>`).join("")}</div>` : "", big, id);
  }
