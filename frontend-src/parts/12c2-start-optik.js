  /* ================= Startseite · Neue Optik Stufe 1 (Konzept_Startseite_Neue-Optik) =================
     Zustandsfarben wie Modul 1 (Türkis gut, Blau Info, Orange aktiv, Bernstein Hinweis, Rot Warnung, Violett Nacht, Grau aus),
     HD-Symbole an den Kacheln, Gesamt-Ampel als Text oben, runde Bubbles mit Ring in Zustandsfarbe.
     Einstellungen in layout.start: amp = false → einfache Kopfzeile. Die Optik „wie bisher“ ist mit N6.2a entfernt. */
  _hzAmpOn() { return this._hzHead() !== "simple"; }
  /* Zustand aus den bisherigen Klassen: bad → Warnung, wa → Hinweis, in → Info, mut → aus */
  _hzZ(c) { return { bad: "warn", wa: "hint", in: "info", mut: "off", act: "act", ok: "ok", night: "night" }[c] || "ok"; }
  static HZ_HD = { fh: "radiator", ww: "boiler", en: "pvRoof", gs: "plug", lu: "fan", rb: "shutter", wp: "heatpump", ev: "car", wx: "weather", ga: "garden", sf: "smoke", pl: "pool", bt: "battery", dt: "price", wa: "wrench", sp: "forecast", ef: "flow", ra: "flat", pn: "schedule", be: "report", mk: "music", mu: "bin", li: "lamp" };
  _hzHdFor(m) {
    const K = this.constructor.HZ_HD, L = this._gxLib().L;
    if (K[m.id]) return K[m.id];
    if (m.icon === "robot") return "robot";
    const a = this._gxAlt(m.icon || ""); return a && L[a] ? a : "";
  }
  /* Räume, die gerade heizen (Thermostat meldet hvac_action heating) */
  _hzHeatN() {
    const st = this._hass.states; let n = 0;
    try { this._collect().forEach((r) => { if ((r.thermos || []).some((e) => st[e] && (st[e].attributes || {}).hvac_action === "heating")) n++; }); } catch (_) { /* egal */ }
    return n;
  }
  /* Zusätzliche Warnungen für die Gesamt-Ampel: Modul 9 (Frost, Sturm, Gewitter …) und Modul 11 (Alarm, offline) */
  _hzWarnX() {
    const out = [], on = this._mdState().on;
    if (on.wx) {
      try {
        const S = this._wxs(), W = (!S.error && S.state && S.state.warn) || this._wxsLocal(), NM = this._wxsNames(), o = this._out();
        Object.keys(NM).forEach((k) => { const w = W[k]; if (w && w.a) out.push({ k: `wx:${k}`, i: k === "frost" ? "snow" : k === "heat" ? "sun" : "alert", t: `Warnung: ${k === "frost" && w.kind === "ice" ? "Glätte" : NM[k]}${w.lv ? ` · Stufe ${w.lv}` : ""}`, s: k === "frost" && o.t != null ? `Draußen ${num(o.t, 1)} °C` : w.v != null && k === "storm" ? `Böen ${num(w.v, 0)} km/h` : "Modul 9", r: "jetzt", c: "bad", soft: true, mod: "wx", hd: "weather", frost: k === "frost" }); });
        const OL = (S.state && S.state.officials) || [], hmx = (iso) => { const t = new Date(iso); return String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0"); };
        if (OL.length) OL.forEach((x, j) => out.push({ k: `wx:off:${j}:${x.titel}`, i: "alert", t: `${x.vorab ? "Vorab" : x.kommt ? "Bald" : "Amtliche Warnung"}: ${esc(x.titel)} · Stufe ${x.stufe}`, s: `${esc(String(x.quelle).split(" · ")[0])}${x.vorab || x.kommt ? (x.von ? " · ab " + hmx(x.von) : "") : x.bis ? " · bis " + hmx(x.bis) : ""}`, r: "jetzt", c: x.vorab || x.kommt ? "warn" : "bad", soft: true, mod: "wx", hd: "weather" }));
        else { const O = S.state && S.state.official; if (O && O.level > 0 && O.title) out.push({ k: "wx:dwd", i: "alert", t: `${esc(O.title)}`, s: "DWD / NINA", r: "jetzt", c: "bad", soft: true, mod: "wx", hd: "weather" }); }
        ((S.vor || []).filter((x) => !x.done)).forEach((x) => out.push({ k: `wx:vor:${x.id}`, i: x.icon === "battery" ? "energy" : x.icon, t: `Vorsorge: ${esc(x.title)}`, s: esc(x.text), r: "jetzt", c: "info", soft: true, mod: "wx", hd: "weather" }));
      } catch (_) { /* Modul 9 noch nicht geladen */ }
    }
    if (on.sf) {
      try {
        const T = this._sfStat();
        T.al.forEach((x) => out.push({ k: `sf:al:${x.id}`, nosn: true, i: "alert", t: `${esc(x.kind || "Melder")} ${esc(x.name || "")}: Alarm`, s: esc(x.room || x.area || "Modul 11"), r: "jetzt", c: "bad", mod: "sf", hd: "smoke", alarm: true }));
        if (T.off.length) out.push({ k: "sf:off", i: "alert", t: T.off.length === 1 ? `Melder offline: ${esc(T.off[0].name || "")}` : `${T.off.length} Melder offline`, s: "Modul 11 · nicht erreichbar", r: "", c: "bad", soft: true, mod: "sf", hd: "smoke" });
      } catch (_) { /* Modul 11 noch nicht geladen */ }
    }
    return out;
  }
  /* Gesamt-Ampel: drei Stufen. Info-Einträge (z. B. Müllabfuhr) lassen die Ampel grün. */
  _hzLevel(hints) {
    const warn = hints.filter((h) => h.c === "bad"), hint = hints.filter((h) => h.c === "wa"), info = hints.filter((h) => h.c !== "bad" && h.c !== "wa");
    const strip = (t) => String(t || "").replace(/<[^>]*>/g, "");
    if (warn.length) return { z: "warn", t: strip(warn[0].t).replace(/^Warnung: /, "Warnung: "), s: [...warn.slice(1), ...hint].slice(0, 2).map((h) => strip(h.t)).join(" · ") || strip(warn[0].s), n: warn.length + hint.length, info: info.length };
    if (hint.length) return { z: "hint", t: hint.length === 1 ? "1 Hinweis" : `${hint.length} Hinweise`, s: hint.slice(0, 2).map((h) => strip(h.t)).join(" · "), n: hint.length, info: info.length };
    return { z: "ok", t: "Alles in Ordnung", s: info.length ? info.slice(0, 2).map((h) => strip(h.t)).join(" · ") : "Keine offenen Hinweise.", n: 0, info: info.length };
  }
  _hzLookRows(c, sw, chip) {
    return `<div class="lsec" style="margin-top:12px">${ic("palette", 15)}Darstellung</div>
      ${`<div class="vrow"><span>Kachelgröße<small class="mut" style="display:block">S: nur die Zahl. M: Zahl mit Ring oder Mini-Verlauf. L: mit großem Verlauf der letzten 24 Stunden.</small></span><span class="gschs">${chip("hzksize", "s", "S", this._hzKs() === "s")}${chip("hzksize", "m", "M", this._hzKs() === "m")}${chip("hzksize", "l", "L", this._hzKs() === "l")}</span></div>`}
      ${this._hzLook4(chip)}
      `;
  }
