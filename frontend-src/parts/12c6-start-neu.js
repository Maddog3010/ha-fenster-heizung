  /* ================= Bausteine im neuen Stil (Next, P2) =================
     Kopf mit Status-Chip, Kennzahlen-Reihe, Karte mit Kopf (.s2c), Kennzahl-Kachel (.s2kz), Zeile (.s2r). */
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
  /* Kopf der Tablet-Startseite mit Modulkacheln: Begrüßung, Status als Chip, darunter die Kennzahlen-Reihe */
  _s2Kopf(hints) {
    const L = this._hzLevel(hints), g = this._hzGreet().split(" · ");
    return `<div class="s2kopf s2tk"><div class="s2hd"><div class="s2gr"><b>${g[0]}</b><small>${g[1] || ""}</small></div><div class="s2st z-${L.z}">${this._s2Chip(L.t, L.z)}</div></div>
      ${this._s2KzRow(true)}</div>`;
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
