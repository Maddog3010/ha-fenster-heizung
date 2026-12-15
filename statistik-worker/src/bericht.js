// Build 26: Wochenbericht (Reiter „Bericht“) – die letzten 7 Tage auf einer Seite, mit Vergleich zur Woche davor.
//
// Alles kommt aus vorhandenen Tabellen (daily, installs, err_*, rang, answers, syskv); es gibt keine neue Tabelle und keine Migration.
// Fehlt eine Tabelle (alte Datenbank), bleibt der Abschnitt leer. „Zu erledigen“ sagt, wo du hinschauen solltest; der Textblock unten
// lässt sich kopieren (zum Beispiel für eine Nachricht an dich selbst).

import { kvGet } from "./release.js";

const DAY = 86400000;
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const dMs = (s) => Date.parse(s + "T00:00:00Z");
const fd = (d) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.` : "");
export const BER = { drop: 20, quoteUp: 5, errInst: 3, topErr: 5 };

const one = async (DB, sql, ...bind) => { try { const r = await DB.prepare(sql).bind(...bind).first(); return r || null; } catch { return null; } };
const all = async (DB, sql, ...bind) => { try { return (await DB.prepare(sql).bind(...bind).all()).results || []; } catch { return []; } };

/** Rohzahlen → Bericht. Reine Rechnung, damit sie sich ohne Datenbank prüfen lässt. */
export function berichtCompute(r) {
  const pct = (a, b) => (b > 0 ? Math.round((1000 * (a - b)) / b) / 10 : null);
  const act = { n: r.active, prev: r.activePrev, d: pct(r.active, r.activePrev) };
  const quote = r.reporters > 0 ? Math.round((1000 * r.withErr) / r.reporters) / 10 : null;
  const quotePrev = r.reportersPrev > 0 ? Math.round((1000 * r.withErrPrev) / r.reportersPrev) / 10 : null;
  const todo = [];
  if (act.d != null && act.d <= -BER.drop && r.activePrev >= 5) todo.push({ t: "warn", m: `Aktive Installationen ${Math.abs(act.d)} % weniger als in der Woche davor (${r.active} statt ${r.activePrev}).`, href: "/" });
  if (quote != null && quotePrev != null && quote - quotePrev >= BER.quoteUp) todo.push({ t: "warn", m: `Fehlerquote gestiegen: ${quote} % statt ${quotePrev} %.`, href: "/fehler" });
  for (const x of r.newErrors.filter((x) => x.inst >= BER.errInst)) todo.push({ t: "warn", m: `Neuer Fehler in ${x.mod || "?"} betrifft ${x.inst} Installationen: ${String(x.msg || "").slice(0, 80)}`, href: `/fehler/${x.fp}` });
  if (r.rang && r.rang.pending > 0) todo.push({ t: "info", m: `${r.rang.pending} ${r.rang.pending === 1 ? "Eintrag" : "Einträge"} der Rangliste ${r.rang.pending === 1 ? "wartet" : "warten"} auf Freigabe.`, href: "/rangliste" });
  if (r.cron && r.cron.ok === false) todo.push({ t: "warn", m: `Der nächtliche Lauf meldete einen Fehler (${fd(r.cron.day)} ${r.cron.time || ""}).`, href: "/system" });
  else if (!r.cron) todo.push({ t: "info", m: "Der nächtliche Lauf hat noch nie gemeldet.", href: "/system" });
  else if (r.cron.day < S(dMs(r.today) - DAY)) todo.push({ t: "warn", m: `Der nächtliche Lauf war zuletzt am ${fd(r.cron.day)}.`, href: "/system" });
  if (r.flagsOff.length) todo.push({ t: "info", m: `Abgeschaltet per Fernschalter: ${r.flagsOff.join(", ")}.`, href: "/flags" });
  const sp = (t) => r.tiers[t] || 0, spPrev = (t) => r.tiersPrev[t] || 0;
  return {
    today: r.today, from: r.from, act, neu: { n: r.neu, prev: r.neuPrev }, weg: r.weg,
    sponsor: { sponsor: sp("sponsor"), max: sp("max"), dSponsor: sp("sponsor") - spPrev("sponsor"), dMax: sp("max") - spPrev("max") },
    versions: r.versions, quote, quotePrev, reporters: r.reporters, withErr: r.withErr, newErrors: r.newErrors, openErrors: r.openErrors,
    rang: r.rang, answers: r.answers, cron: r.cron, todo,
  };
}

export async function berichtLoad(DB, today, nowMs = Date.now()) {
  const from = S(dMs(today) - 6 * DAY), pf = S(dMs(today) - 13 * DAY), pt = S(dMs(today) - 7 * DAY);
  const n = async (sql, ...b) => { const x = await one(DB, sql, ...b); return x ? +x.n || 0 : 0; };
  const tiers = async (a, b) => { const o = {}; for (const x of await all(DB, "SELECT tier, COUNT(DISTINCT id) n FROM daily WHERE day>=? AND day<=? GROUP BY tier", a, b)) o[x.tier || "none"] = x.n; return o; };
  const versions = (await all(DB, "SELECT version v, COUNT(*) n FROM installs WHERE last_day>=? GROUP BY version ORDER BY n DESC LIMIT 4", from)).map((x) => [x.v, x.n]);
  const newErrors = (await all(DB, `SELECT g.fp fp, g.mod mod, g.msg msg, g.status status, g.first_day first, COUNT(DISTINCT h.rid) inst, SUM(h.n) hits
    FROM err_groups g JOIN err_hits h ON h.fp=g.fp WHERE g.first_day>=? AND h.day>=? AND g.status NOT IN ('ignoriert','behoben') GROUP BY g.fp ORDER BY inst DESC, hits DESC LIMIT ?`, from, from, BER.topErr));
  let rang = null;
  const rt = await one(DB, "SELECT COUNT(*) n FROM rang");
  if (rt) {
    const since = nowMs - 7 * DAY, live = nowMs - 90 * DAY;
    rang = {
      teilnehmer: await n("SELECT COUNT(*) n FROM rang WHERE tier<>'none' AND versteckt=0 AND gesperrt=0 AND verdacht=0 AND zuletzt>=?", live),
      pending: await n("SELECT COUNT(*) n FROM rang WHERE verdacht=1 AND geprueft=0 AND versteckt=0 AND gesperrt=0"),
      neu: await n("SELECT COUNT(*) n FROM rang WHERE erst>=?", since), gesamt: rt.n || 0,
    };
  }
  const F = await kvGet(DB, "flags"), flagsOff = F && F.items ? Object.entries(F.items).filter(([, v]) => v && v.off).map(([k]) => k) : [];
  const cron = await kvGet(DB, "cron");
  return berichtCompute({
    today, from, tiers: await tiers(from, today), tiersPrev: await tiers(pf, pt), versions,
    active: await n("SELECT COUNT(DISTINCT id) n FROM daily WHERE day>=?", from),
    activePrev: await n("SELECT COUNT(DISTINCT id) n FROM daily WHERE day>=? AND day<=?", pf, pt),
    neu: await n("SELECT COUNT(*) n FROM installs WHERE first_day>=?", from), neuPrev: await n("SELECT COUNT(*) n FROM installs WHERE first_day>=? AND first_day<=?", pf, pt),
    weg: await n("SELECT COUNT(DISTINCT id) n FROM daily WHERE day>=? AND day<=? AND id NOT IN (SELECT id FROM daily WHERE day>=?)", pf, pt, from),
    reporters: await n("SELECT COUNT(DISTINCT rid) n FROM err_days WHERE day>=?", from), withErr: await n("SELECT COUNT(DISTINCT rid) n FROM err_hits WHERE day>=?", from),
    reportersPrev: await n("SELECT COUNT(DISTINCT rid) n FROM err_days WHERE day>=? AND day<=?", pf, pt), withErrPrev: await n("SELECT COUNT(DISTINCT rid) n FROM err_hits WHERE day>=? AND day<=?", pf, pt),
    newErrors, openErrors: await n("SELECT COUNT(DISTINCT g.fp) n FROM err_groups g JOIN err_hits h ON h.fp=g.fp WHERE h.day>=? AND g.status NOT IN ('ignoriert','behoben')", from),
    rang, answers: await n("SELECT COUNT(*) n FROM answers WHERE day>=?", from), flagsOff, cron: cron && typeof cron === "object" ? cron : null,
  });
}

// ---------------------------------------------------------------- Ansicht
const arrow = (d, goodUp = true, unit = "") => {
  if (d == null || d === 0) return '<span class="bd">±0</span>';
  const good = (d > 0) === goodUp;
  return `<span class="bd ${good ? "ok" : "bad"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d)}${unit}</span>`;
};
const num = (x) => new Intl.NumberFormat("de-DE").format(x);

export function berichtText(B) {
  const L = [`Wochenbericht ${fd(B.from)}–${fd(B.today)}`,
    `Aktiv: ${B.act.n}${B.act.d == null ? "" : ` (${B.act.d > 0 ? "+" : ""}${B.act.d} %)`} · neu ${B.neu.n} · weg ${B.weg}`,
    `Sponsor ${B.sponsor.sponsor} · Max ${B.sponsor.max}`,
    `Fehlerquote: ${B.quote == null ? "–" : B.quote + " %"} · neue Fehler ${B.newErrors.length}`];
  if (B.rang) L.push(`Rangliste: ${B.rang.teilnehmer} in der Liste, ${B.rang.pending} zu prüfen`);
  L.push(B.todo.length ? "Zu erledigen:" : "Zu erledigen: nichts");
  for (const t of B.todo) L.push(`- ${t.m}`);
  return L.join("\n");
}

export function berichtHtml(B) {
  const kpi = (t, v, s) => `<div class="c"><div class="t">${t}</div><div class="n">${v}</div><div class="s">${s}</div></div>`;
  const k = `<div class="k">${kpi("Aktive Installationen", num(B.act.n), `${B.act.d == null ? "Woche davor ohne Daten" : arrow(B.act.d, true, " %") + " gegenüber " + num(B.act.prev)}`)}
    ${kpi("Neu · weg", `${B.neu.n} · ${B.weg}`, `neu: Woche davor ${B.neu.prev}<br>weg: in der Woche davor aktiv, jetzt nicht mehr`)}
    ${kpi("Sponsoren", `${B.sponsor.sponsor} + ${B.sponsor.max}`, `Sponsor ${arrow(B.sponsor.dSponsor)} · Max ${arrow(B.sponsor.dMax)}`)}
    ${kpi("Fehlerquote", B.quote == null ? "–" : B.quote + " %", B.quotePrev == null ? "nur Installationen mit Zustimmung" : `Woche davor ${B.quotePrev} % ${arrow(B.quote == null ? null : Math.round((B.quote - B.quotePrev) * 10) / 10, false, " Pkt.")}`)}</div>`;
  const todo = B.todo.length ? B.todo.map((t) => `<a class="bt ${t.t}" href="${e(t.href)}">${t.t === "warn" ? "⚠" : "•"} ${e(t.m)}</a>`).join("") : '<div class="empty">Alles ruhig. Nichts, was du tun müsstest.</div>';
  const vers = B.versions.length ? B.versions.map(([v, n]) => `<tr><td><a class="lga" href="/version/${encodeURIComponent(v)}"><b>${e(v)}</b></a></td><td class="num">${n}</td></tr>`).join("") : "";
  const errs = B.newErrors.length ? `<table class="et"><tr><th>Neuer Fehler</th><th>Modul</th><th class="num">Installationen</th><th class="num hide">Anzahl</th></tr>${B.newErrors.map((x) => `<tr><td><a class="lga" href="/fehler/${e(x.fp)}">${e(String(x.msg || x.fp).slice(0, 90))}</a><small>seit ${fd(x.first)}</small></td><td>${e(x.mod)}</td><td class="num">${x.inst}</td><td class="num hide">${x.hits}</td></tr>`).join("")}</table>`
    : '<div class="empty">Keine neuen Fehler in dieser Woche.</div>';
  const rg = B.rang ? `<div class="c"><h2>Rangliste</h2><div class="u">freiwillig, nur Sponsoren</div><div class="bk"><div><b>${B.rang.teilnehmer}</b><small>in der Liste</small></div><div><b>${B.rang.neu}</b><small>neu diese Woche</small></div><div><b>${B.rang.pending}</b><small>zu prüfen</small></div></div></div>` : "";
  return `${k}<div class="g"><div class="c"><h2>Zu erledigen</h2><div class="u">automatisch aus den Zahlen der Woche</div>${todo}</div>
    <div class="c"><h2>Versionen (7 Tage)</h2><div class="u">aktive Installationen je Version</div>${vers ? `<table class="et">${vers}</table>` : '<div class="empty">Keine Meldungen.</div>'}<div class="u" style="margin-top:10px">Umfrage-Antworten: <b>${B.answers}</b></div></div></div>
    <div class="c"><h2>Neue Fehler</h2><div class="u">erstmals in den letzten 7 Tagen gesehen, noch offen</div>${errs}<div class="u" style="margin-top:8px">Offene Fehler mit Treffern in dieser Woche: ${B.openErrors}</div></div>
    ${rg}<div class="c"><h2>Als Text</h2><div class="u">zum Kopieren, zum Beispiel für eine Nachricht an dich selbst</div><pre class="bpre">${e(berichtText(B))}</pre></div>`;
}

export const BERICHT_CSS = `:root{--bb:#fb923c}.bt{display:block;border-top:1px solid var(--line2);padding:9px 0;font-size:.9rem;color:var(--tx2);text-decoration:none}.bt.warn{color:var(--rtx)}.bt:hover{color:var(--tx)}
.bd{font-size:.78rem;padding:1px 7px;border-radius:999px;background:var(--line2);color:var(--mut)}.bd.ok{color:var(--acc)}.bd.bad{color:var(--rtx)}
.bk{display:flex;gap:22px;flex-wrap:wrap;margin-top:8px}.bk div{display:flex;flex-direction:column}.bk b{font-size:1.5rem}.bk small{color:var(--mut)}
.bpre{white-space:pre-wrap;word-break:break-word;background:var(--line2);border-radius:10px;padding:10px 12px;font-size:.82rem;margin:8px 0 0;user-select:all}.tw{overflow-x:auto}
@media(max-width:900px){.et .hide{display:none}}`;
