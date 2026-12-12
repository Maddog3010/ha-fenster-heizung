// Build 22: Release-Radar (Reiter „Releases“) – wie schnell sich neue Versionen verbreiten und wie gesund sie sind.
//
// Verbreitung = Anteil der an einem Tag aktiven Installationen (Tabelle daily), die auf dieser Version laufen,
// gemessen ab dem ersten Tag, an dem die Version gemeldet wurde. Fehlerquote und Urteil kommen unverändert aus der
// Release-Reife (fehler.js, nur Installationen mit Fehler-Zustimmung). Es gibt keine neue Tabelle und keine Migration.

import { loadReleases, errLoad, laggards, lagHtml, vcmp, vshort, channelOf, AMP, pc1 } from "./fehler.js";

const DAY = 86400000;
const CURVE_DAYS = 21;
const THRESH = [25, 50, 80];
const PALETTE = ["var(--acc)", "#38bdf8", "#f5b73b", "#a78bfa", "#f87171", "#94a3b8"];
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const dMs = (s) => Date.parse(s + "T00:00:00Z");
const dStr = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * dl: Zeilen {day, id, version} · rel: [{v, d}] (erster Tag je Version) · reife: Release-Reife-Liste · versions: [[v, n]] (30 Tage)
 * Liefert die neuesten `max` Versionen mit Kurve, Zeit bis 25/50/80 %, Anteil heute und Urteil.
 */
export function radarCompute({ dl, rel, reife, versions, a30, today, max = 6 }) {
  const byDay = new Map();
  for (const x of dl) {
    let o = byDay.get(x.day);
    if (!o) byDay.set(x.day, (o = { tot: 0, v: new Map() }));
    o.tot++;
    o.v.set(x.version, (o.v.get(x.version) || 0) + 1);
  }
  const vc = new Map(versions || []), rd = new Map((reife || []).map((x) => [x.v, x]));
  const list = [...(rel || [])].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : vcmp(b.v, a.v))).slice(0, max);
  const firstDay = (rel || []).reduce((m, x) => (x.d < m ? x.d : m), "9999-99-99");
  const items = list.map(({ v, d }, i) => {
    const live = Math.max(0, Math.round((dMs(today) - dMs(d)) / DAY)), curve = [];
    for (let k = 0; k <= Math.min(live, CURVE_DAYS); k++) {
      const o = byDay.get(dStr(dMs(d) + k * DAY));
      curve.push(o && o.tot ? Math.round((1000 * (o.v.get(v) || 0)) / o.tot) / 10 : null);
    }
    const reach = {};
    const first = d === firstDay;   // die allererste Version hat keinen Vorgänger: ihre „Verbreitung“ ist kein Rollout
    for (const t of THRESH) { const k = first ? -1 : curve.findIndex((s) => s != null && s >= t); reach[t] = k < 0 ? null : k; }
    const inst = vc.get(v) || 0, R = rd.get(v) || null;
    return { v, d, first, ch: channelOf(v), live, curve, reach, inst, share: a30 ? Math.round((100 * inst) / a30) : 0, R, color: PALETTE[i % PALETTE.length] };
  });
  const stables = items.filter((x) => x.ch === "stable"), betas = items.filter((x) => x.ch === "beta");
  const t50 = stables.map((x) => x.reach[50]).filter((k) => k != null).sort((a, b) => a - b);
  const median = t50.length ? t50[Math.floor((t50.length - 1) / 2)] : null;
  const notes = [];
  for (const x of items) {
    if (x.R && ["Hotfix prüfen", "nicht freigeben"].includes(x.R.amp)) notes.push({ v: x.v, t: "warn", m: `${x.R.amp}: ${x.R.why}` });
    else if (x.ch === "stable" && x === stables[0] && x.live >= 10 && x.share < 50) notes.push({ v: x.v, t: "info", m: `seit ${x.live} Tagen live, aber erst ${x.share} % der aktiven Installationen sind darauf. Die Verbreitung ist langsam.` });
  }
  const fast = stables.filter((x) => x.reach[50] != null).sort((a, b) => a.reach[50] - b.reach[50])[0];
  if (fast && stables.filter((x) => x.reach[50] != null).length > 1) notes.push({ v: fast.v, t: "ok", m: `am schnellsten verbreitet: 50 % nach ${fast.reach[50]} ${fast.reach[50] === 1 ? "Tag" : "Tagen"}.` });
  return { items, newestStable: stables[0] || null, newestBeta: betas[0] || null, median, notes, a30 };
}

export async function radarLoad(DB, today) {
  const dl = (await DB.prepare("SELECT day, id, version FROM daily").all()).results;
  const rel = await loadReleases(DB), er = await errLoad(DB, today, 30);
  const vers = (await DB.prepare("SELECT version v, COUNT(*) n FROM installs WHERE last_day>=? GROUP BY version").bind(dStr(dMs(today) - 29 * DAY)).all()).results;
  const versions = vers.map((x) => [x.v, x.n]), a30 = versions.reduce((a, x) => a + x[1], 0);
  const R = radarCompute({ dl, rel, reife: er.reife ? er.reife.list : [], versions, a30, today });
  R.lag = laggards(er.rows, versions.sort((a, b) => vcmp(b[0], a[0])));
  return R;
}

// ---------------------------------------------------------------- Ansicht
const ampTag = (R) => { if (!R) return '<span class="tg" style="background:var(--line2);color:var(--mut)">–</span>'; const x = AMP[R.amp] || AMP.abwarten; return `<span class="tg" title="${e(R.why)}" style="background:${x[1]};color:${x[2]}">${e(x[0])}</span>`; };
const days = (k) => (k == null ? "–" : `${k} ${k === 1 ? "Tag" : "Tage"}`);

function chartSvg(items) {
  const W = 640, H = 230, L = 38, T = 12, B = 28, pw = W - L - 12, ph = H - T - B, X = (k) => L + (k / CURVE_DAYS) * pw, Y = (s) => T + ph - (s / 100) * ph;
  const grid = [0, 25, 50, 75, 100].map((s) => `<line x1="${L}" x2="${W - 12}" y1="${Y(s)}" y2="${Y(s)}" stroke="var(--line)" stroke-width="1"${s % 50 ? ' stroke-dasharray="3 4"' : ""}/><text x="${L - 6}" y="${Y(s) + 3.5}" text-anchor="end" font-size="10" fill="var(--mut)">${s} %</text>`).join("");
  const xs = [0, 3, 7, 14, 21].map((k) => `<text x="${X(k)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--mut)">${k === 0 ? "Tag 0" : k}</text>`).join("");
  const lines = items.map((x) => {
    const pts = x.curve.map((s, k) => (s == null ? null : [X(k), Y(s)])).filter(Boolean);
    if (!pts.length) return "";
    const last = pts[pts.length - 1];
    return `<polyline points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${x.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><title>${e(x.v)}</title></polyline><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.6" fill="${x.color}"/>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verbreitung der Versionen in den ersten ${CURVE_DAYS} Tagen" style="width:100%;height:auto">${grid}${xs}${lines}</svg>`;
}

export function radarHtml(R) {
  if (!R.items.length) return '<div class="c"><h2>Release-Radar</h2><div class="empty">Noch keine Versionen gemeldet.</div></div>';
  const kpi = (t, n, s) => `<div class="c"><div class="t">${t}</div><div class="n">${n}</div><div class="s">${s}</div></div>`;
  const one = (x, label) => (x ? kpi(label, e(vshort(x.v)), `seit ${x.live} ${x.live === 1 ? "Tag" : "Tagen"} · ${x.share} % der Installationen (${x.inst})`) : kpi(label, "–", "in den letzten Tagen keine"));
  const k = `<div class="k">${one(R.newestStable, "Neueste stabile")}${one(R.newestBeta, "Neueste Beta")}${kpi("Rollout-Tempo (stabil)", R.median == null ? "–" : `${R.median} ${R.median === 1 ? "Tag" : "Tage"}`, R.median == null ? "noch keine stabile Version bei 50 %" : "Median bis 50 % der aktiven Installationen")}${kpi("Nachzügler", String(R.lag.total), "aktive Installationen mit schon behobenem Fehler")}</div>`;
  const shown = R.items.filter((x) => !x.first);   // die erste Version hat keinen Rollout und bleibt aus dem Diagramm
  const legend = shown.map((x) => `<span class="rl"><i style="background:${x.color}"></i>${e(vshort(x.v))}</span>`).join("");
  const rows = R.items.map((x) => `<tr><td><i class="dot" style="background:${x.color}"></i><a class="lga" href="/version/${encodeURIComponent(x.v)}"><b>${e(x.v)}</b></a></td><td>${x.ch === "beta" ? "Beta" : "Stabil"}</td><td class="num">${x.live}</td>
    <td class="num">${x.inst} <small>(${x.share} %)</small></td><td class="num">${days(x.reach[25])}</td><td class="num">${days(x.reach[50])}</td><td class="num hide">${days(x.reach[80])}</td>
    <td class="num">${x.R && x.R.quote != null ? Math.round(x.R.quote * 100) + " %" : "–"}</td><td class="num hide">${x.R && x.R.clean != null ? pc1(x.R.clean) : "–"}</td><td>${ampTag(x.R)}</td></tr>`).join("");
  const notes = R.notes.length ? R.notes.map((n) => `<div class="rn ${n.t}"><b>${e(vshort(n.v))}</b> · ${e(n.m)}</div>`).join("") : '<div class="empty">Keine Auffälligkeiten.</div>';
  return `${k}<div class="g"><div class="c"><h2>Verbreitung nach Tagen</h2><div class="u">Anteil der aktiven Installationen auf der Version, ab dem Tag, an dem sie zuerst gemeldet wurde</div>${chartSvg(shown)}<div class="rleg">${legend}</div></div>
    <div class="c"><h2>Beobachtungen</h2><div class="u">automatisch aus den Zahlen, ohne Bewertung von Hand</div>${notes}</div></div>
    <div class="c"><h2>Die letzten ${R.items.length} Versionen</h2><div class="u">Zeit bis 25, 50 und 80 % ab Erscheinen · Fehlerquote und Urteil aus der Release-Reife (30 Tage)</div>
    <div class="tw"><table class="et"><tr><th>Version</th><th>Kanal</th><th class="num">live seit (Tage)</th><th class="num">Installationen</th><th class="num">25 %</th><th class="num">50 %</th><th class="num hide">80 %</th><th class="num">Fehlerquote</th><th class="num hide">fehlerfreie Tage</th><th>Urteil</th></tr>${rows}</table></div></div>
    ${lagHtml(R.lag)}`;
}

export const RADAR_CSS = `.rleg{display:flex;gap:14px;flex-wrap:wrap;margin-top:6px;font-size:.8rem;color:var(--tx2)}.rl i,.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px}
.et td small{white-space:nowrap}.rn{border-top:1px solid var(--line2);padding:9px 0;font-size:.88rem;color:var(--tx2)}.rn.warn{color:var(--rtx)}.rn.ok{color:var(--acc)}.tw{overflow-x:auto}
@media(max-width:900px){.et .hide{display:none}}`;
