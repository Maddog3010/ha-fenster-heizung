  /* ================= Sponsor-Lounge 2.0 · Stufe L7: „Sponsor werden“ – Vergleich und Erfolge-Anreiz (ohne Sponsoring) ================= */
  /* „Du hättest schon N Erfolge“: gezählt wird auch ohne Sponsoring, Punkte werden erst mit Sponsoring gutgeschrieben */
  _lgTeaser() {
    const D = this._lgErf;
    if (!D) { if (!this._lgTzLoad) { this._lgTzLoad = true; this._lgErfLoad(false); } return ""; }
    if (D.err || !D.erreicht) return "";
    const tot = (D.punkte || 0) + (D.pause || 0), R = this.constructor.LG_RANKS; let ri = 0; R.forEach((r, i) => { if (tot >= r[1]) ri = i; });
    return `<div class="lgt lgteaser" style="--c:${R[ri][2]}"><div class="lgkr">${this._lgRank(ri, 72)}<span class="n"><b>Du hättest schon ${D.erreicht} ${D.erreicht === 1 ? "Erfolg" : "Erfolge"}</b><small>Das wären ${tot} Punkte und der Rang ${esc(R[ri][0])}. Gezählt wird bei dir schon jetzt – mit Sponsoring werden die Punkte gutgeschrieben.</small></span></div></div>`;
  }
  /* drei Stufen nebeneinander: was frei bleibt und was Sponsoren bekommen */
  _lgVergleich(s) {
    const J = "✓", N = "–", rows = [
      ["Alle Module, Statistik, Wetter, Wartung", J, J, J], ["Ideen einreichen", J, J, J], ["Erfolge sammeln", J, J, J], ["Punkte und Rang", N, J, J],
      ["Vorabversionen 14 Tage früher", N, J, J], ["Hausfluss, Uhr-Stile, Verläufe", N, J, J], ["Energie-Coach, Monatsbericht", N, J, J],
      ["Über Wünsche abstimmen", N, J, "doppelt"], ["Morgen-Briefing, Jahres-Poster", N, N, J], ["Wohnklima-Zeugnis, Heizkosten je Raum", N, N, J],
      ["Max-Cockpit, Haus &amp; Grundriss", N, N, J], ["Next-Versionen, Glut-Verlauf", N, N, J]];
    const cell = (v) => `<td class="${v === N ? "no" : "yes"}">${v}</td>`;
    return `<div class="lgt lgcmp" style="--c:#f472b6"><h4>Was ist wo dabei?</h4><div class="lgcmpw"><table class="lgcmpt"><thead><tr><th></th><th>Frei</th><th>♥ Sponsor</th><th class="mx">★ Max</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${cell(r[1])}${cell(r[2])}${cell(r[3])}</tr>`).join("")}</tbody></table></div>
      <small class="lgwn">Alles, was heute frei ist, bleibt frei. Max baut auf Sponsor auf.</small></div>`;
  }
