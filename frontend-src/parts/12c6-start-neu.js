  /* ================= Startseite Neu (Next, P2) =================
     Bausteine: Kopf mit Status-Chip, Kennzahlen-Reihe, Karte mit Kopf (.s2c), Kennzahl-Kachel (.s2kz), Zeile (.s2r).
     Die Seite nutzt die vorhandenen Datenfunktionen und Blöcke weiter (Reihenfolge, Ein- und Ausblenden bleiben).
     Aktiv nur in der Next-Version, per Schalter „Startseite: Neu / Klassisch“ umschaltbar. Keine Bubbles. */
  _s2On() { const c = this._hzCfg(); return vnext(this._ver) && c.look !== "classic" && c.v2 !== "classic"; }
  /* Baustein: Chip mit Zustand (ok / hint / warn) */
  _s2Chip(txt, z) { return `<span class="s2chip z-${z || "ok"}">${esc(txt)}</span>`; }
  /* Baustein: Kennzahl-Kachel, antippen öffnet das Modul */
  _s2Kz(lbl, val, unit, sub, mod, z, tab) {
    return `<button class="s2kz${z ? ` ${z}` : ""}" data-act="${tab ? "tmgo" : "hzgo"}" data-k="${mod}"><small>${esc(lbl)}</small><b>${esc(val)}<i>${esc(unit)}</i></b><em>${esc(sub || "")}</em></button>`;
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
    if (o.t != null && kz.length < 4) kz.push(this._s2Kz("Außen", num(o.t, 1), "°C", "", "", o.t <= 0 ? "b" : "", tab));
    return kz.length ? `<div class="s2kr n${kz.length}">${kz.join("")}</div>` : "";
  }
  /* Kopf: Begrüßung, Status als Chip, darunter die Kennzahlen-Reihe (tab: Tablet, ohne Hinweiskarte, antippen öffnet Tablet-Modul) */
  _s2Kopf(hints, tab) {
    const L = this._hzLevel(hints), g = this._hzGreet().split(" · "), tap = !tab && (L.n || L.info);
    return `<div class="s2kopf${tab ? " s2tk" : ""}"><div class="s2hd"><div class="s2gr"><b>${g[0]}</b><small>${g[1] || ""}</small></div>
      <${tap ? `button data-act="hzgo" data-k="" data-b="hinweise"` : "div"} class="s2st z-${L.z}">${this._s2Chip(L.t, L.z)}</${tap ? "button" : "div"}></div>
      ${this._s2KzRow(tab)}</div>${tab || !this._advCard ? "" : this._advCard()}`;
  }
  /* Energie: große Kachel mit Netz, Haus, Solar, Speicher; E-Auto als eigene Zeile nur mit Modul 8 */
  _s2Energie() {
    if (!this._enOn()) return ""; const N = this._enNow(); if (!N) return "";
    const E = this._mdState().on.ev ? this._evStartK() : null, mini = this._m3ScMini(N);
    const t = (l, v, s, c) => this._labTile(l, v, s, c);
    const net = N.exp > 0 ? t("Netz", `${num(N.exp / 1000, 1)} kW`, "Einspeisung", "green") : t("Netz", `${num(N.imp / 1000, 1)} kW`, N.imp > 0 ? "Bezug" : "ausgeglichen", N.imp > 0 ? "amber" : "");
    const ev = E ? `<button class="s2r" data-act="hzgo" data-k="ev"><span class="s2ri">${ic("car", 20)}</span><span class="s2rx"><b>${esc(E.name || "E-Auto")}</b><small>${E.chg ? "lädt" : "steht"}</small></span><span class="s2rv">${E.est ? "≈ " : ""}${num(E.soc, 0)} %</span></button>` : "";
    return `<div class="card s2c hzgo" data-act="hzgo" data-k="en" role="button" tabindex="0"><h2>${ic("energy", 18)}Energie jetzt<span class="hzrt">Modul 3</span></h2>${mini ? `<div class="m3mrow">${mini}</div>` : ""}<div class="lugrid">${net}${t("Haus", `${num(N.house / 1000, 1)} kW`, "Verbrauch", "")}${t("Solar", `${num(N.pv / 1000, 1)} kW`, N.pv > 50 ? "erzeugt" : "aus", N.pv > 50 ? "green" : "")}${N.soc != null ? t("Speicher", `${num(N.soc, 0)} %`, N.bc > 0 ? "lädt" : N.dis > 0 ? "entlädt" : "bereit", "") : ""}</div></div>${ev ? `<div class="card s2c s2ev">${ev}</div>` : ""}`;
  }
