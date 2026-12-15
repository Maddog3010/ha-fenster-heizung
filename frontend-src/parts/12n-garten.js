  /* Modul 10 (Garten & Bewässerung) · Build 1: 3D-Szene mit Beispielgarten, schaltet nichts */
  _gaPage() {
    const eb = ["top", "all", "under"].includes(this._gaEb) ? this._gaEb : "all", gl = !!this._gaGlas;
    const Z = [["1", "#a78bfa", "Hochbeete", "bereit · nächster Lauf 06:30", 0], ["2", "#2dd4bf", "Gewächshaus", "läuft · 04:12 · 6,2 l/min", 1], ["3", "#38bdf8", "Rasen & Obstbaum", "läuft · 11:40 · 14 l/min", 1], ["4", "#f472b6", "Gemüsebeet", "bereit · nächster Lauf 07:00", 0]];
    const seg = [["top", "Oben"], ["all", "Beides"], ["under", "Unten"]].map(([k, t]) => `<button type="button" class="${eb === k ? "on" : ""}" data-act="gaxeb" data-k="${k}" aria-pressed="${eb === k}">${t}</button>`).join("");
    const zr = Z.map(([n, c, t, s, on]) => `<div class="gazr" style="--a:${c}"><div class="zb">Z${n}</div><div><b>${t.replace("&", "&amp;")}</b><span class="s">${s}</span></div><div class="sw2 ${on ? "on" : ""}" role="img" aria-label="${on ? "an" : "aus"}, gesperrt"></div></div>`).join("");
    const glas = gl ? `<div class="card gabox"><div class="gahd"><h2>${ic("drop", 18)}Wasserglas</h2><span class="gatag">BEISPIEL</span></div>
      <div class="gagl" style="margin-top:8px"><svg viewBox="0 -30 260 230" role="img" aria-label="Wasserglas-Zisterne, 72 Prozent gefüllt">${GA_TANK}</svg><div><div class="pc">72<small> %</small></div><div class="mut" style="font-size:.82rem;margin:4px 0 8px">2.300 von 3.200 l · Beispielwert</div>
      <div class="gapt"><i style="background:#38bdf8"></i>Zulauf · Regenwasser<span>fließt</span></div><div class="gapt"><i style="background:#2dd4bf"></i>Entnahme · Pumpe<span>läuft</span></div><div class="gapt"><i style="background:#fb923c"></i>Überlauf<span>trocken</span></div></div></div></div>` : "";
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${GA_DEFS}</svg>
      <div class="banner" style="margin:0 0 12px">${ic("info", 18)}<div><b>Neuaufbau, Build 1.</b> Du siehst einen Beispielgarten mit Beispielwerten. Es wird nichts geschaltet. Zonen und Wasserglas werden mit den nächsten Builds echt.</div></div>
      <div class="gagrid"><div class="card gabox"><div class="gahd"><h2>${ic("drop", 18)}Garten in 3D</h2><div class="gaseg" role="group" aria-label="Ebene">${seg}</div></div>
        <div class="gascn" data-eb="${eb}"><svg class="gasv" viewBox="0 0 560 480" role="img" aria-label="Beispielgarten in 3D: Haus, Hochbeete, Gewächshaus, Rasen, Wasserglas-Zisterne und Leitungen">${GA_SCENE}</svg><button type="button" class="gaglbtn" data-act="gaxglas" aria-label="Wasserglas anzeigen"></button></div>
        <div class="galeg"><span><i></i>oberirdisch</span><span><i class="d"></i>unterirdisch</span><span>Tipp auf das Wasserglas zeigt Füllstand und Anschlüsse</span></div></div>
        <div><div class="card gabox"><div class="gahd"><h2>Zonen</h2><span class="gatag">BEISPIEL</span></div><div style="margin-top:10px">${zr}</div><div class="mut" style="font-size:.78rem">Die Schalter sind in Build 1 gesperrt.</div></div>${glas ? `<div style="margin-top:12px">${glas}</div>` : ""}</div></div>
      <div class="gasoon" style="margin-top:12px">${ic("clock", 22)}<div><b>Beta (0.47)</b><br><span class="mut">Neuaufbau, Build 1 · 3D-Szene, Stand 15.12.2026.</span></div></div>`;
  }
  _gaAct(a, b) {
    if (a === "gaxeb") { this._gaEb = b.dataset.k; this._render(); return; }
    if (a === "gaxglas") { this._gaGlas = !this._gaGlas; this._render(); return; }
  }
