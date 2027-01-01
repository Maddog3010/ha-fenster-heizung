  /* ================= Modul 8 · v0.9 Build 4: Überschuss-Balken und Strompreis =================
     Balken 0 … eingestellte Höchstleistung mit den Bereichen „zu wenig“, „1 Phase“ und „3 Phasen“, dem genauen Überschuss,
     der Ladeleistung jetzt und dem Netz-Anteil. Dazu Start/Stopp sichtbar (Restzeit aus der Regelung) und der Strompreis als Chip. */
  _evPriceChip() {
    const p = this._wbSnap().price;
    if (!p || p.ct == null) return "";
    const L = { billig: ["#34d399", "günstig laden"], guenstig: ["#86efac", "günstig"], normal: ["#fbbf24", "normal"], teuer: ["#fb923c", "teuer"], fix: ["#94a3b8", "Festpreis"] }[p.lvl] || ["#94a3b8", p.src || ""];
    return `<span class="chip evpc" style="--c:${L[0]}" title="Strompreis jetzt${p.src ? " · " + esc(p.src) : ""}"><i></i>${num(p.ct, 1)} ct/kWh${L[1] ? " · " + esc(L[1]) : ""}</span>`;
  }
