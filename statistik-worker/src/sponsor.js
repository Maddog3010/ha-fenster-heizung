// Build 20: Sponsor-Zahlen – nur die Anzahl je Stufe (Sponsor, Sponsor Max), nie Namen, Schlüssel oder Kennungen.
// Quelle ist die freiwillige Versions-Statistik: Ab Schema 4 meldet die Integration die echte Stufe „none“, „sponsor“
// oder „max“ – ohne Adventskalender-Tagesschlüssel und ohne den Entwickler-Zugang. Ältere Versionen melden nichts
// (Spalte leer) und stehen deshalb als „noch keine Angabe“ in einer eigenen Zeile.

export const TIERS = ["none", "sponsor", "max"];
const RANK = { none: 1, sponsor: 2, max: 3 };
const known = (t) => typeof t === "string" && Object.hasOwn(RANK, t);
const dayMs = 86400000;
const D = (s) => Date.parse(s + "T00:00:00Z");
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const wd = (ms) => (new Date(ms).getUTCDay() + 6) % 7;   // Montag = 0
const e = (x) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const f1 = (x) => (Math.round(x * 10) / 10).toString();
export const SP_COL = { sponsor: "var(--acc2)", max: "var(--amb)", none: "var(--mut)", unknown: "var(--line)" };
export const SP_WEEKS = 12;

/**
 * Reine Auswertung. installs: [{id, first_day, last_day, version, tier}], daily: [{day, id, tier}] (nur Zeilen mit Angabe).
 * Gezählt werden Installationen (nicht Personen), die mit Zustimmung zur Statistik gemeldet haben.
 */
export function sponsorCompute(installs, daily, todayStr) {
  const today = D(todayStr);
  const age = (d) => Math.round((today - D(d)) / dayMs);
  const act = installs.filter((r) => age(r.last_day) <= 29);
  const n = { none: 0, sponsor: 0, max: 0, unknown: 0 };
  for (const r of act) n[known(r.tier) ? r.tier : "unknown"]++;
  const withTier = n.none + n.sponsor + n.max;
  const maxNext = act.filter((r) => r.tier === "max" && /n\d+$/.test(r.version || "")).length;

  // Zugänge und Abgänge: die letzten 7 Tage gegen die 7 Tage davor, je Installation die höchste gemeldete Stufe
  const win = (from, to) => {
    const m = new Map();
    for (const x of daily) {
      if (!known(x.tier) || x.day < from || x.day > to) continue;
      const o = m.get(x.id);
      if (!o || RANK[x.tier] > o) m.set(x.id, RANK[x.tier]);
    }
    return m;
  };
  const curFrom = S(today - 6 * dayMs);
  const cur = win(curFrom, todayStr), prev = win(S(today - 13 * dayMs), S(today - 7 * dayMs));
  const firstDay = new Map(installs.map((r) => [r.id, r.first_day]));
  const flow = (t) => {
    const r = RANK[t];
    let inn = 0, out = 0;
    for (const [id, v] of cur) {
      if (v !== r) continue;
      // Zugang: vorher eine andere Stufe gemeldet – oder die Installation ist selbst neu. Wer nur vorher noch keine Stufe meldete (älteres Update), zählt nicht.
      if (prev.has(id) ? prev.get(id) !== r : (firstDay.get(id) || "") >= curFrom) inn++;
    }
    for (const [id, v] of prev) if (v === r && cur.has(id) && cur.get(id) !== r) out++;
    return { in: inn, out };
  };
  const hasPrev = prev.size > 0 && cur.size > 0;

  // Verlauf: letzte 12 Wochen (Montag bis Sonntag), je Installation die höchste Stufe der Woche
  const mon = today - wd(today) * dayMs;
  const starts = [];
  for (let k = SP_WEEKS - 1; k >= 0; k--) starts.push(mon - k * 7 * dayMs);
  const idx = new Map(starts.map((w, i) => [w, i]));
  const per = new Map();
  for (const x of daily) {
    if (!known(x.tier)) continue;
    const t = D(x.day), w = t - wd(t) * dayMs;
    if (!idx.has(w)) continue;
    const k = w + "|" + x.id, o = per.get(k);
    if (!o || RANK[x.tier] > o) per.set(k, RANK[x.tier]);
  }
  const weeks = starts.map((w) => {
    const d = new Date(w);
    return { label: String(d.getUTCDate()).padStart(2, "0") + "." + String(d.getUTCMonth() + 1).padStart(2, "0") + ".", n: 0, sponsor: 0, max: 0 };
  });
  for (const [k, r] of per) {
    const w = weeks[idx.get(+k.split("|")[0])];
    w.n++;
    if (r === RANK.sponsor) w.sponsor++;
    else if (r === RANK.max) w.max++;
  }
  for (const w of weeks) if (!w.n) { w.sponsor = null; w.max = null; }   // keine Angabe in dieser Woche: Lücke statt Null

  return {
    base: act.length, none: n.none, sponsor: n.sponsor, max: n.max, unknown: n.unknown, withTier,
    share: withTier ? Math.round((100 * (n.sponsor + n.max)) / withTier) : null, paid: n.sponsor + n.max,
    maxNext, flow: hasPrev ? { sponsor: flow("sponsor"), max: flow("max") } : null,
    weeks, any: withTier > 0,
  };
}

/** Lädt und rechnet. Gibt null zurück, wenn die Spalten fehlen (vor migrate-build20.sql) – das Dashboard zeigt dann einen Hinweis. */
export async function sponsorLoad(DB, todayStr) {
  try {
    const ins = (await DB.prepare("SELECT id, first_day, last_day, version, tier FROM installs").all()).results;
    const since = S(D(todayStr) - (SP_WEEKS * 7 + 7) * dayMs);
    const dl = (await DB.prepare("SELECT day, id, tier FROM daily WHERE day>=? AND tier IS NOT NULL").bind(since).all()).results;
    return sponsorCompute(ins, dl, todayStr);
  } catch { return null; }
}

/** CSV „sponsoren“: Meldungen je Tag und Stufe (nur Zahlen, 365 Tage). */
export async function sponsorCsvRows(DB, todayStr) {
  try {
    const from = S(D(todayStr) - 365 * dayMs);
    const rs = (await DB.prepare("SELECT day, tier, COUNT(*) n FROM daily WHERE day>=? GROUP BY day, tier").bind(from).all()).results;
    const m = new Map();
    for (const x of rs) {
      const row = m.get(x.day) || { sponsor: 0, max: 0, none: 0, unknown: 0 };
      row[known(x.tier) ? x.tier : "unknown"] += x.n;
      m.set(x.day, row);
    }
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, r]) => [d, r.sponsor, r.max, r.none, r.unknown]);
  } catch { return []; }
}
export const SPONSOR_CSV_HEAD = ["Tag", "Sponsor", "Sponsor Max", "ohne Sponsor", "ohne Angabe (ältere Version)"];

// ---------------------------------------------------------------- Darstellung
const flowText = (f) => (f ? `+${f.in} · −${f.out} diese Woche` : "Zugänge und Abgänge ab der zweiten Woche mit Angabe");

function stufenSvg(sp) {
  const rows = [["ohne Sponsor", sp.none, SP_COL.none], ["Sponsor", sp.sponsor, SP_COL.sponsor], ["Sponsor Max", sp.max, SP_COL.max], ["noch keine Angabe", sp.unknown, SP_COL.unknown]];
  const mx = Math.max(1, ...rows.map((r) => r[1])), tot = sp.base || 1;
  let s = `<svg viewBox="0 0 460 ${30 * rows.length}" role="img" aria-label="Stufen der aktiven Installationen">`;
  rows.forEach(([name, v, col], i) => {
    const w = Math.max(3, (230 * v) / mx), y = i * 30;
    s += `<text x="0" y="${y + 19}" fill="var(--tx2)" font-size="12">${e(name)}</text><rect x="120" y="${y + 5}" width="${f1(w)}" height="18" rx="4" fill="${col}"/>` +
      `<text x="${f1(120 + w + 8)}" y="${y + 19}" fill="var(--tx)" font-size="12">${v} · ${Math.round((100 * v) / tot)} %</text>`;
  });
  return s + "</svg>";
}

function verlaufSvg(sp) {
  const W = 460, H = 130, L = 26, R = 8, T = 8, B = 22, n = sp.weeks.length;
  const mx = Math.max(1, ...sp.weeks.map((w) => Math.max(w.sponsor || 0, w.max || 0)));
  const X = (i) => L + ((W - L - R) * i) / Math.max(1, n - 1), Y = (v) => T + (H - T - B) * (1 - v / mx);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sponsoren pro Woche">`;
  for (const g of [0, mx]) s += `<line x1="${L}" x2="${W - R}" y1="${f1(Y(g))}" y2="${f1(Y(g))}" stroke="var(--line2)"/><text x="${L - 4}" y="${f1(Y(g) + 4)}" fill="var(--mut)" font-size="10" text-anchor="end">${g}</text>`;
  for (const [key, col, name] of [["sponsor", SP_COL.sponsor, "Sponsor"], ["max", SP_COL.max, "Sponsor Max"]]) {
    let d = "", pen = false;
    sp.weeks.forEach((w, i) => { if (w[key] == null) { pen = false; return; } d += `${pen ? "L" : "M"}${f1(X(i))},${f1(Y(w[key]))}`; pen = true; });
    if (d) s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2"/>`;
    sp.weeks.forEach((w, i) => { if (w[key] != null) s += `<circle cx="${f1(X(i))}" cy="${f1(Y(w[key]))}" r="3" fill="${col}"><title>${e(name)} · Woche ab ${e(w.label)}: ${w[key]}</title></circle>`; });
  }
  for (const i of [0, Math.floor((n - 1) / 2), n - 1]) s += `<text x="${f1(X(i))}" y="${H - 6}" fill="var(--mut)" font-size="10" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${e(sp.weeks[i].label)}</text>`;
  return s + "</svg>";
}

export function sponsorHtml(sp) {
  if (sp === null) return '<div class="c"><h2>Sponsoren</h2><div class="u">Sponsor-Zahlen</div><div class="empty">Die Datenbank braucht noch die Erweiterung <b>migrate-build20.sql</b> (Befehl im Reiter System).</div></div>';
  if (!sp.any) return '<div class="c"><h2>Sponsoren</h2><div class="u">Sponsor-Zahlen · nur Anzahl</div><div class="empty">Noch keine Angaben: Die Stufe kommt mit der ersten Version, die sie meldet (Schema 4).</div></div>';
  const kpi = (title, v, col, sub) => `<div class="c" style="border-color:${col}55"><div class="t">${title}</div><div class="n" style="color:${col}">${v}</div><div class="s">${sub}</div></div>`;
  const share = sp.share === null ? "–" : `${sp.share} %`;
  return `<div class="k">${kpi("Sponsor", sp.sponsor, SP_COL.sponsor, `aktive Installationen (30 Tage) · ${e(flowText(sp.flow && sp.flow.sponsor))}`)}` +
    `${kpi("Sponsor Max", sp.max, SP_COL.max, `aktive Installationen (30 Tage) · ${e(flowText(sp.flow && sp.flow.max))}`)}` +
    `<div class="c"><div class="t">Sponsor-Anteil</div><div class="n">${share}</div><div class="s">${sp.paid} von ${sp.withTier} Installationen mit Angabe</div></div>` +
    `<div class="c"><div class="t">Sponsor Max im Kanal next</div><div class="n" style="color:${SP_COL.max}">${sp.maxNext}<span style="font-size:.9rem;color:var(--mut)"> von ${sp.max}</span></div><div class="s">nutzen die next-Version (Neuaufbau)</div></div></div>` +
    `<div class="g"><div class="c"><h2>Stufen der aktiven Installationen</h2><div class="u">30 Tage · Basis ${sp.base} · „noch keine Angabe“ = ältere Versionen ohne Schema 4</div>${stufenSvg(sp)}</div>` +
    `<div class="c"><div style="display:flex;justify-content:space-between;gap:8px"><h2>Verlauf: Sponsoren pro Woche</h2><a class="csv" href="/export/sponsoren.csv">CSV</a></div><div class="u">${SP_WEEKS} Wochen · Installationen mit Angabe, höchste Stufe der Woche · Lücke = keine Angabe</div>${verlaufSvg(sp)}` +
    `<div class="l"><span><i style="background:${SP_COL.sponsor}"></i>Sponsor</span><span><i style="background:${SP_COL.max}"></i>Sponsor Max</span></div></div></div>` +
    `<div class="f" style="margin-top:0">Gezählt werden Installationen mit Zustimmung zur Statistik, nicht Personen – die Zahlen sind Untergrenzen. Ohne Tagesschlüssel aus dem Adventskalender und ohne Entwickler-Zugang.</div>`;
}
