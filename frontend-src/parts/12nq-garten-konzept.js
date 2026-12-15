  /* ================= Modul 10 · Karte wie im Konzept (Build 48): Zonen links mit Ebenen, Karte, Zonen-Panel rechts ================= */
  _gaEbenen() { const e = this._gaEb || {}; return { z: e.z !== false, l: e.l !== false, w: e.w !== false, s: e.s !== false }; }
  _gaKEben() {
    const e = this._gaEbenen(), row = (k, t) => `<button class="gaebr${e[k] ? " on" : ""}" role="checkbox" aria-checked="${e[k]}" data-act="gaxkeb" data-k="${k}"><i>${e[k] ? "✓" : ""}</i>${t}</button>`;
    return `<div class="gaeb"><b>EBENEN</b>${row("z", "Zonen")}${row("l", "Leitungen")}${row("w", "Wetter")}${row("s", "Sensoren")}</div>`;
  }
  /* Panel rechts: die gewählte Zone, sonst die laufende */
  _gaKDet(g, kat, sel) {
    const zs = g.zonen || [], els = g.elemente || [], de = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
    const se = els.find((e) => e.id === sel);
    let z = se ? zs.find((x) => x.id === se.zone) : null;
    if (!z) z = zs.find((x) => this._gaKZstate(x).run) || null;
    if (!z) return `<aside class="gaidet" aria-label="Zone"><h3>Keine Zone gewählt</h3><p class="mut sm">Tippe links eine Zone oder auf der Karte einen Ring an. Dann siehst du hier, wie es ihr geht, und kannst sie steuern.</p></aside>`;
    const i = zs.indexOf(z), st = this._gaKZstate(z), f = this._gaKZinfo(z, st), a = this._gaKAlt(z), adm = this._admin(), steu = !!(g.garten || {}).steuerung;
    const mine = els.filter((e) => e.zone === z.id);
    const sx = a && a.soil ? this._hass.states[a.soil] : null, sv = sx ? parseFloat(sx.state) : NaN;
    const fluss = a && a.running && a.lpm ? de(a.lpm) + " l/min" : "–";
    const rest = f.s === "run" ? Math.max(1, Math.ceil((st.left || 0) / 60)) + " min" : "–";
    const rows = [["Fluss", fluss], ["Läuft noch", rest], ["Boden", Number.isFinite(sv) ? Math.round(sv) + " %" : "–"], ["Elemente", String(mine.length)]];
    let akt = "";
    if (!adm) akt = `<div class="mut sm">Steuern können nur Admins.</div>`;
    else if (!steu) akt = `<div class="mut sm">Starten und Stoppen gehen hier, sobald die neue Steuerung an ist. Bis dahin unter „Anlage › Von Hand“.</div>`;
    else if (!a) akt = `<div class="mut sm">Kein Ventil gewählt oder dem System unbekannt.</div>`;
    else if (a.running) akt = `<button class="gaidb" data-act="gaxstop" data-z="${esc(a.id)}"${this._gaBusy ? " disabled" : ""}><span>Stopp</span><i>■</i></button><button class="gaidb" data-act="gaxmore" data-z="${esc(a.id)}"${this._gaBusy || a.test ? " disabled" : ""}><span>10 min mehr</span><i>＋</i></button>`;
    else akt = this._gaKZctl(g, z);
    return `<aside class="gaidet" aria-label="Zone ${esc(z.name)}" style="--c:${f.c}"><h3>${esc(z.name)}</h3><div class="mut sm">Zone ${i + 1} · ${esc(f.s === "run" ? "läuft" : f.sub)}</div><b class="gaidl">JETZT</b>${rows.map(([k, v]) => `<div class="gaidr"><span>${k}</span><b>${esc(v)}</b></div>`).join("")}<b class="gaidl">AKTION</b><div class="gaida">${akt}</div></aside>`;
  }
