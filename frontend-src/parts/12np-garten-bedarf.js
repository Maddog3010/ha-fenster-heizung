  /* ================= Modul 10 · Zeitplan nach Pflanzenbedarf (Build 46) ================= */
  _gaBedarfKarte(P, D, adm) {
    const B = D.bedarf;
    if (!B || P.demo) return "";
    const de = (v) => (+v || 0).toLocaleString("de-DE", { maximumFractionDigits: 1 });
    const rows = (D.zones || []).map((z) => {
      const pz = (P.zonen || []).find((x) => z.entity && x.ventil === z.entity);
      const plan = z.plan ? z.plan.min : "–";
      if (!pz) return `<div class="gapaz"><b>${esc(z.name)}</b><span class="mut sm">Zeitplan ${plan} min</span><span class="sm mut">keine Pflanzen mit dieser Zone verbunden</span></div>`;
      if (pz.minuten == null) return `<div class="gapaz"><b>${esc(z.name)}</b><span class="mut sm">Zeitplan ${plan} min</span><span class="sm mut">Durchfluss fehlt, es bleibt beim Zeitplan</span></div>`;
      const gek = pz.minuten > z.max_min;
      return `<div class="gapaz"><b>${esc(z.name)}</b><span class="mut sm">Zeitplan ${plan} min</span><span class="sm">${B.on ? "läuft mit" : "würde laufen mit"} <b>${Math.min(pz.minuten, z.max_min)} min</b>${gek ? ` (gekürzt, gebraucht wären ${pz.minuten})` : ""}</span></div>`;
    }).join("");
    return `<div class="card gazform"><h2>${ic("drop", 18)}Zeitplan nach Pflanzenbedarf</h2>
      <div class="gahyr wn"><i>!</i><span><b>Ab Werk aus.</b> Wenn du einschaltest, ersetzt der Pflanzenbedarf die Dauer im Zeitplan, aber nur bei Zonen mit Pflanzen und bekanntem Durchfluss. Die Jahreszeit, das Wetter, die Bodenfeuchte und die Max-Laufzeit gelten weiter. Alle anderen Zonen bleiben beim Zeitplan.</span></div>
      <label class="gachk"><input data-f="gaxbd" type="checkbox"${B.on ? " checked" : ""}${adm ? "" : " disabled"}> Dauer im Zeitplan nach Pflanzenbedarf rechnen</label>
      ${rows ? `<div class="gapa" style="margin-top:8px">${rows}</div>` : ""}</div>`;
  }
  _gaBdChange(t) {
    if (t.dataset.f !== "gaxbd") return false;
    if (this._admin()) this._gaCall("garten_opts", { bedarf: { on: !!t.checked } }, t.checked ? "Zeitplan nach Pflanzenbedarf ist an" : "Zeitplan nach Pflanzenbedarf ist aus");
    return true;
  }
