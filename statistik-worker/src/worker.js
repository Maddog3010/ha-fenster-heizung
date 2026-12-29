// Maddog3010 Zentrale (Ordner und Cloudflare-Name weiter „statistik-worker“ / „stats-stromwaerme“) – Versions-Statistik, Fehlerberichte und Umfragen auf Cloudflare Workers + D1.
//
//   stats.stromwaerme.dev  Eingang:   POST /v1/ping, /v1/forget, /v1/errors, /v1/errors/forget, /v1/surveys/answer, /v1/surveys/forget
//                                     und GET /v1/surveys (ab Build 14). Heraus gehen nur veröffentlichte Umfragen (Test-Umfragen nur
//                                     mit Testcode), freigegebene Ergebnisse, der Status eigener Fehler und /health.
//   dash.stromwaerme.dev   Dashboard: nur mit gültigem Cloudflare-Access-Token (wird hier geprüft, nicht nur vorausgesetzt).
//
// Gespeichert wird je Installation: zufällige Kennung, Version, Kanal, erster/letzter Tag. Keine IP-Adresse,
// kein User-Agent. Die Begrenzung pro Absender übernimmt eine Cloudflare-Rate-Limit-Regel (siehe Anleitung).

import { wishList, wishVote, wishIdea, wishForget, WISH_MAX_BODY, wishDash } from "./wuensche.js";
import { ticketNew, ticketReply, ticketClose, ticketPoll, ticketImg, ticketForget, ticketAway, ticketCleanup, ticketDash, ticketDashImage, ticketDashBericht, TICKET_CSS, TK_MAX_BODY } from "./tickets.js";
import { serverIngest, serverDash, serverCleanup, SERVER_CSS, SRV_MAX_BODY } from "./server.js";
import { appIngest, appDash, appCleanup, APP_MAX_BODY } from "./app.js";
import { LOG_MAX_BODY, LOG_CSS, validLog, dbLogPut, dbLogForget, dbLogCleanup, logList, logListHtml, logLoadOne, logHtml } from "./protokoll.js";
import { kindOf, bump, saveCron, sysCleanup, schemaCheck, warnHtml, sysLoad, sysHtml, SYS_CSS } from "./system.js";
import { snapToday, snapCleanup, loadSnaps, langzeitHtml, lostAfterUpdate, lostHtml, cohorts, cohortHtml, csv, EXPORTS, CSV_CSS, modTrend, modTrendHtml, loadModDaily } from "./langzeit.js";
import { REL_MAX_BODY, REL_CSS, relIngest, relDash, kvGet, kvSet } from "./release.js";
import { detCompute, detHtml, DET_CSS, ghIssue, dbErrIssue } from "./detektiv.js";
import { radarLoad, radarHtml, RADAR_CSS } from "./radar.js";
import { RANG_MAX_BODY, RANG_CSS, rangIngest, rangDash, rangCleanup } from "./rang.js";
import { flagsPublic, flagsDash, FLAGS_CSS } from "./flags.js";
import { berichtLoad, berichtHtml, BERICHT_CSS } from "./bericht.js";
import { UPD_MAX_BODY, UPD_CSS, updIngest, updDash, updAuto } from "./update.js";
import { THEME_VARS, THEME_CSS, THEME_BTN, banHtml, sparkSvg, themeOf } from "./design.js";
import { TIERS, sponsorLoad, sponsorHtml, sponsorCsvRows, SPONSOR_CSV_HEAD } from "./sponsor.js";
import { surveyList, surveyImage, surveyAnswer, surveyForget, surveyDash, surveyCleanup, SURVEY_CSS, ANSWER_MAX_BODY } from "./umfragen.js";
import { haMatrixHtml, versionErrPart, versionErrHtml, pc1, dbErrMerge, dbErrSplit, errOwnStatus, validErrors, dbErrors, dbErrForget, dbErrCleanup, errLoad, errLoadOne, errRender, errRenderOne, issueParts, ERR_CSS, ERR_MAX_BODY, validStatus, dbErrStatus, loadReleases, releaseMarks, markSvg, weekHtml, laggards, lagHtml } from "./fehler.js";
import { NAME, SEITEN, tabs, startLoad, startHtml, NAVI_CSS } from "./navi.js";
/** Build 9: Version dieses Dashboards/Workers – steht im Banner und unter /health. Bei jedem Build hochzählen. */
export const DASH = { build: 35, patch: 0, date: "2026-12-29" };   // patch = Korrektur innerhalb eines Builds (Anzeige „Build 13.1“)
/** Kopf jeder Seite: Projekt und Seite */
const titelVon = (k) => { const s = SEITEN[k]; return !s ? "Strom &amp; Wärme" : s.t === "Start" ? NAME : s.pr === "Strom &amp; Wärme" ? `${s.pr} <span>${s.t}</span>` : `<span>${s.t}</span>`; };
const dashChip = () => `<span class="chip dv" title="Version der Zentrale – nach „wrangler deploy“ prüfen, ob der neue Stand aktiv ist">Dashboard Build ${DASH.build}${DASH.patch ? "." + DASH.patch : ""} · ${DASH.date.slice(8, 10)}.${DASH.date.slice(5, 7)}.${DASH.date.slice(0, 4)}</span>`;
const banChips = (today) => `<span class="chips">${THEME_BTN}${dashChip()}<span class="chip">nur du · Stand ${e(today)}</span></span>`;
export const SCHEMAS = [1, 2, 3, 4];   // Schema 1: ohne Module · Schema 2: mit Modulliste · Schema 3 (Build 6): dazu HA-Version „2026.11“ · Schema 4 (Build 20): dazu die Sponsor-Stufe
export const MODULES = { ww: "2 Warmwasser", en: "3 Energie", gs: "4 Gerätestrom", lu: "5 Lüftung", rb: "6 Rollläden", wp: "7 Wärmepumpe", ev: "8 E-Auto", wx: "9 Wetter", ga: "10 Garten", sf: "11 Sicherheit", pl: "12 Pool & Sauna", bt: "13 Batterie", dt: "14 Stromtarif", wa: "15 Wartung", sp: "16 Prognose", ef: "19 Hausfluss" };
const MAX_BODY = 1024;
const PING_MIN_GAP = 3600;
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const VER_RE = /^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?(?:[bn](\d{1,3}))?$/;   /* Build 18: auch next-Versionen (n) */

// ---------------------------------------------------------------- Versionen
export function verKey(v) {
  const m = VER_RE.exec(v || "");
  if (!m) return [0, 0, 0, 0, 0, 0];
  const [, y, mo, r, h, b] = m;
  return [+y, +mo, +r, +(h || 0), b !== undefined ? 0 : 1, +(b || 0)];   // Build 5: Korrektur vor Beta – 2026.11.4.3b1 ist neuer als 2026.11.4.2
}
export function cmp(a, b) {
  const x = verKey(a), y = verKey(b);
  for (let i = 0; i < 6; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
const desc = (a, b) => cmp(b, a);
export const channelOf = (v) => (/[bn]\d+$/.test(v || "") ? "beta" : "stable");

export function validPing(d) {
  if (!d || typeof d !== "object" || Array.isArray(d) || !SCHEMAS.includes(d.schema)) return null;
  const { id, version, channel } = d;
  if (typeof id !== "string" || !ID_RE.test(id)) return null;
  if (typeof version !== "string" || !VER_RE.test(version) || typeof channel !== "string") return null;
  if (channel !== channelOf(version)) return null;
  let modules = null; // null = Schema 1 / nicht gemeldet
  let ha = null;      // null = vor Schema 3 / nicht gemeldet
  let tier = null;    // null = vor Schema 4 / nicht gemeldet; sonst none | sponsor | max (Build 20)
  if (d.schema >= 4) {
    if (typeof d.tier !== "string" || !TIERS.includes(d.tier)) return null;
    tier = d.tier;
  }
  if (d.schema >= 3) {
    if (d.ha != null && d.ha !== "" && (typeof d.ha !== "string" || !/^\d{4}\.\d{1,2}$/.test(d.ha))) return null;
    ha = d.ha ? d.ha.replace(/\.0(\d)$/, ".$1") : null;
  }
  if (d.schema >= 2) {
    const m = d.modules;
    const keys = Object.keys(MODULES);
    if (!Array.isArray(m) || m.length > keys.length || m.some((x) => typeof x !== "string" || !keys.includes(x))) return null;
    modules = keys.filter((k) => m.includes(k)).join(","); // feste Reihenfolge, Duplikate fallen weg
  }
  // next2 N1.6: optionale Messpunkte je Gerät (Schema bleibt 4). Ungültig → nur die Messpunkte fallen weg, die Meldung zählt.
  let mess = null;
  if (Array.isArray(d.mess) && d.mess.length <= 3) {
    const ok = (v, hi) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= hi;
    const m = d.mess.filter((x) => x && typeof x === "object" && MESS_DEVS.includes(x.dev) && ok(x.laden, 60000) && ok(x.neu_alt, 10000) && ok(x.neu_n2, 10000) && ok(x.fehler, 99));
    const seen = new Set();
    mess = m.filter((x) => !seen.has(x.dev) && seen.add(x.dev)).map((x) => ({ dev: x.dev, laden: Math.round(x.laden), neu_alt: x.neu_alt, neu_n2: x.neu_n2, fehler: Math.round(x.fehler) }));
    if (!mess.length) mess = null;
  }
  return { id, version, channel, modules, ha, tier, mess };
}
const MESS_DEVS = ["pc", "tablet", "handy"];

// ---------------------------------------------------------------- Datum (UTC, als Text JJJJ-MM-TT)
const dayMs = 86400000;
const D = (s) => Date.parse(s + "T00:00:00Z");
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const wd = (ms) => (new Date(ms).getUTCDay() + 6) % 7; // Montag = 0
const diff = (a, b) => Math.round((D(a) - D(b)) / dayMs);

// ---------------------------------------------------------------- Datenbank
/** next2 N1.6: Messpunkte (erstes Bild, Neuaufbauten pro Minute, Fehler) je Tag, Installation und Gerät. Ohne Tabelle: still weglassen. */
export async function dbMess(DB, p, day) {
  if (!p.mess) return;
  try {
    await DB.batch(p.mess.map((m) => DB.prepare("INSERT OR REPLACE INTO mess(day, id, version, dev, laden, neu_alt, neu_n2, fehler) VALUES(?,?,?,?,?,?,?,?)")
      .bind(day, p.id, p.version, m.dev, m.laden, m.neu_alt, m.neu_n2, m.fehler)));
  } catch { /* vor migrate-build30.sql */ }
}

export async function dbPing(DB, p, nowMs) {
  const now = Math.floor(nowMs / 1000);
  const day = S(nowMs);
  const row = await DB.prepare("SELECT last_ts FROM installs WHERE id=?").bind(p.id).first();
  if (row && now - row.last_ts < PING_MIN_GAP) return "too_many";
  const ins = () => DB.prepare(
    "INSERT INTO installs(id, first_day, last_day, version, channel, last_ts, modules, ha) VALUES(?,?,?,?,?,?,?,?) " +
    "ON CONFLICT(id) DO UPDATE SET last_day=excluded.last_day, version=excluded.version, channel=excluded.channel, last_ts=excluded.last_ts, modules=excluded.modules, ha=excluded.ha"
  ).bind(p.id, day, day, p.version, p.channel, now, p.modules, p.ha ?? null);
  try {   /* Build 20: dazu die Sponsor-Stufe (Spalte tier) – ohne migrate-build20.sql geht es unten wie bisher weiter */
    await DB.batch([
      DB.prepare(
        "INSERT INTO installs(id, first_day, last_day, version, channel, last_ts, modules, ha, tier) VALUES(?,?,?,?,?,?,?,?,?) " +
        "ON CONFLICT(id) DO UPDATE SET last_day=excluded.last_day, version=excluded.version, channel=excluded.channel, last_ts=excluded.last_ts, modules=excluded.modules, ha=excluded.ha, tier=excluded.tier"
      ).bind(p.id, day, day, p.version, p.channel, now, p.modules, p.ha ?? null, p.tier ?? null),
      DB.prepare("INSERT OR REPLACE INTO daily(day, id, version, channel, modules, tier) VALUES(?,?,?,?,?,?)").bind(day, p.id, p.version, p.channel, p.modules, p.tier ?? null),
    ]);
    await dbMess(DB, p, day);
    return "ok";
  } catch { /* Spalte fehlt noch */ }
  try {   /* Build 11: Module auch in der Tagesliste (für „Modul-Nutzung im Verlauf“) */
    await DB.batch([ins(), DB.prepare("INSERT OR REPLACE INTO daily(day, id, version, channel, modules) VALUES(?,?,?,?,?)").bind(day, p.id, p.version, p.channel, p.modules)]);
  } catch {   /* vor migrate-build11.sql: ohne Spalte – eine Meldung darf daran nie scheitern */
    await DB.batch([ins(), DB.prepare("INSERT OR REPLACE INTO daily(day, id, version, channel) VALUES(?,?,?,?)").bind(day, p.id, p.version, p.channel)]);
  }
  return "ok";
}
export async function dbForget(DB, id) {
  await DB.batch([DB.prepare("DELETE FROM installs WHERE id=?").bind(id), DB.prepare("DELETE FROM daily WHERE id=?").bind(id)]);
  try { await DB.prepare("DELETE FROM mess WHERE id=?").bind(id).run(); } catch { /* vor migrate-build30.sql */ }
}
export async function dbCleanup(DB, keepDays, todayMs) {
  const cut = S(todayMs - keepDays * dayMs);
  await DB.batch([
    DB.prepare("DELETE FROM daily WHERE id IN (SELECT id FROM installs WHERE last_day<?)").bind(cut),
    DB.prepare("DELETE FROM installs WHERE last_day<?").bind(cut),
    DB.prepare("DELETE FROM daily WHERE day<?").bind(S(todayMs - 400 * dayMs)),
  ]);
  try { await DB.prepare("DELETE FROM mess WHERE day<?").bind(cut).run(); } catch { /* vor migrate-build30.sql */ }
}

// ---------------------------------------------------------------- Auswertung (Port von server.py: compute)
export function compute(installs, daily, todayStr, releases = []) {
  // installs: [id, first_day, last_day, version, channel, modules]; daily: [day, id, version, channel]
  const today = D(todayStr);
  const age = (r) => diff(todayStr, r[2]);
  const act30 = installs.filter((r) => age(r) <= 29);
  const act7 = installs.filter((r) => age(r) <= 6);
  const out = {
    today: todayStr, total: installs.length, a30: act30.length, a7: act7.length,
    new7: installs.filter((r) => diff(todayStr, r[1]) <= 6).length,
    inactive: installs.filter((r) => age(r) > 14).length,
    yday: new Set(daily.filter((r) => r[0] === S(today - dayMs)).map((r) => r[1])).size,   // Build 33: gestern gemeldet
  };
  const vc = {};
  for (const r of act30) vc[r[3]] = (vc[r[3]] || 0) + 1;
  out.versions = Object.entries(vc).sort((a, b) => desc(a[0], b[0]));
  const newest = out.versions.length ? out.versions[0][0] : "";
  out.newest = newest;
  out.newest_share = act30.length && newest ? Math.round((100 * vc[newest]) / act30.length) : 0;
  const ch = { stable: 0, beta: 0 };
  for (const r of act30) ch[r[4]] = (ch[r[4]] || 0) + 1;
  out.channels = { stable: ch.stable, beta: ch.beta };
  const withm = act30.filter((r) => r[5] !== null && r[5] !== undefined);
  const mc = {};
  for (const r of withm) for (const k of String(r[5]).split(",")) if (k && MODULES[k]) mc[MODULES[k]] = (mc[MODULES[k]] || 0) + 1;
  out.mod_base = withm.length;
  out.modules = Object.entries(mc).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  out.ha = haStats(act30);   // Build 6 · V2
  out.seen = [
    ["heute", installs.filter((r) => age(r) === 0).length],
    ["2–7 Tage", installs.filter((r) => age(r) >= 1 && age(r) <= 6).length],
    ["8–14 Tage", installs.filter((r) => age(r) >= 7 && age(r) <= 14).length],
    ["> 14 Tage", out.inactive],
  ];
  // Wochenverlauf: letzte 8 Wochen, Montag bis Sonntag
  const mon = today - wd(today) * dayMs;
  const weeks = [];
  for (let k = 7; k >= 0; k--) weeks.push(mon - k * 7 * dayMs);
  const wFrom = S(weeks[0]);
  const per = new Map();
  for (const [day, id, v] of daily) {
    if (day < wFrom) continue;
    const w = D(day) - wd(D(day)) * dayMs;
    const k = w + "|" + id;
    if (!per.has(k) || cmp(v, per.get(k)) > 0) per.set(k, v);
  }
  const wk = weeks.map(() => ({}));
  const idx = new Map(weeks.map((w, n) => [w, n]));
  for (const [k, v] of per) {
    const w = +k.split("|")[0];
    if (idx.has(w)) wk[idx.get(w)][v] = (wk[idx.get(w)][v] || 0) + 1;
  }
  const allv = [...new Set(wk.flatMap((w) => Object.keys(w)))].sort(desc);
  const top = allv.slice(0, 4);
  out.week_versions = top;
  out.week_from = S(weeks[0]);
  out.rel = releaseMarks(releases, out.week_from, todayStr, 6);   // Build 5: Release-Marken im Wochenverlauf
  out.weeks = weeks.map((w, n) => {
    const d = new Date(w);
    const counts = {};
    for (const v of top) counts[v] = wk[n][v] || 0;
    return {
      label: String(d.getUTCDate()).padStart(2, "0") + "." + String(d.getUTCMonth() + 1).padStart(2, "0") + ".",
      counts, other: Object.entries(wk[n]).filter(([v]) => !top.includes(v)).reduce((s, [, c]) => s + c, 0),
    };
  });
  // Update-Tempo der letzten Versionen
  const since = S(today - 60 * dayMs);
  const drows = daily.filter((r) => r[0] >= since).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const first = {};
  for (const [day, , v] of drows) if (!(v in first)) first[v] = day;
  const cand = Object.keys(first).sort(desc).slice(0, 3);
  const curves = [];
  for (const v of cand) {
    const r0 = D(first[v]);
    const span = Math.round((today - r0) / dayMs);
    if (span < 2) continue;
    const cohort = new Set(drows.filter(([day]) => D(day) >= r0 && D(day) <= r0 + 14 * dayMs).map((r) => r[1]));
    if (cohort.size < 2) continue;
    const pts = [];
    for (let d = 0; d <= Math.min(span, 14); d++) {
      const have = new Set(drows.filter(([day, , vv]) => vv === v && D(day) <= r0 + d * dayMs).map((r) => r[1]));
      let n = 0;
      for (const i of have) if (cohort.has(i)) n++;
      pts.push(Math.round((1000 * n) / cohort.size) / 10);
    }
    curves.push({ v, pts });
    if (curves.length === 2) break;
  }
  out.curves = curves;
  out.t50 = null;
  for (const c of curves) {
    const d = c.pts.findIndex((p) => p >= 50);
    if (d >= 0) { out.t50 = d; break; }
  }
  return out;
}

/** Build 6 · V2: Home-Assistant-Versionen aller aktiven Installationen (r[6] = „2026.11“), neueste zuerst, mit „diese oder neuer“ */
const haKey = (v) => v.split(".").map(Number);
const haCmp = (a, b) => { const x = haKey(a), y = haKey(b); return x[0] - y[0] || x[1] - y[1]; };
export function haStats(act30, share = 95) {
  const c = {};
  for (const r of act30) if (typeof r[6] === "string" && /^\d{4}\.\d{1,2}$/.test(r[6])) c[r[6]] = (c[r[6]] || 0) + 1;
  const base = Object.values(c).reduce((a, b) => a + b, 0);
  let cum = 0;
  const rows = Object.entries(c).sort((a, b) => haCmp(b[0], a[0])).map(([v, n]) => { cum += n; return [v, n, base ? Math.round((1000 * cum) / base) / 10 : 0]; });
  const hit = rows.find((x) => x[2] >= share) || null;
  return { base, rows, min: hit ? { v: hit[0], p: Math.floor(hit[2]) } : null };
}
function haHtml(h) {
  if (!h || !h.base) return '<div class="c"><h2>Home Assistant</h2><div class="u">alle aktiven Installationen</div><div class="empty">Ab Build 6 meldet die Versions-Statistik die Home-Assistant-Version mit (ohne Patch-Stufe).</div></div>';
  const rows = h.rows.slice(0, 10), mx = Math.max(...rows.map((x) => x[1]));
  const svg = `<svg viewBox="0 0 460 ${26 * rows.length}" role="img" aria-label="Home-Assistant-Versionen">${rows.map(([v, n, c], k) => { const w = Math.max(3, (210 * n) / mx), y = k * 26;
    return `<text x="0" y="${y + 17}" fill="var(--tx2)" font-size="12">${e(v)}</text><rect x="70" y="${y + 4}" width="${f1(w)}" height="16" rx="4" fill="#3987e5"/><text x="${f1(70 + w + 8)}" y="${y + 17}" fill="var(--tx)" font-size="12">${n} · ${Math.round((100 * n) / h.base)} %</text><text x="458" y="${y + 17}" fill="var(--mut)" font-size="11" text-anchor="end">${f1(c).replace(".", ",")} % ≥</text>`; }).join("")}</svg>`;
  return `<div class="c"><div style="display:flex;justify-content:space-between;gap:8px"><h2>Home Assistant</h2><a class="csv" href="/export/ha.csv">CSV</a></div><div class="u">alle aktiven Installationen (30 Tage) · Basis ${h.base}${h.min ? ` · <b style="color:var(--acc)">${h.min.p} % auf ${e(h.min.v)} oder neuer</b>` : ""}</div>${svg}<div class="l">rechts: Anteil auf dieser oder neuerer Version – Grundlage für die Mindestversion in hacs.json</div></div>`;
}

export async function loadAndCompute(DB, todayStr) {
  const ins = await DB.prepare("SELECT id, first_day, last_day, version, channel, modules, ha FROM installs").all();
  const since = S(D(todayStr) - 60 * dayMs - 8 * 7 * dayMs); // großzügig; compute() filtert selbst
  const dl = await DB.prepare("SELECT day, id, version, channel FROM daily WHERE day>=?").bind(since).all();
  const a = (rs) => rs.results.map((r) => Object.values(r));
  return compute(a(ins), a(dl), todayStr, await loadReleases(DB));
}

// ---------------------------------------------------------------- Darstellung (Port von server.py: render)
const VCOL = ["#86b6ef", "#5598e7", "#2a78d6", "#1c5cab"];
const CSS = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.45 system-ui,Segoe UI,Roboto,sans-serif}
.w{max-width:1100px;margin:0 auto;padding:14px}.ban{background:#0e5f59;border-radius:16px;padding:16px 20px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.ban h1{margin:0;font-size:1.35rem}.ban small{color:#bfe9e5;display:block}.chip{background:#134e4a;color:#bfe9e5;border-radius:99px;padding:4px 12px;font-size:.78rem;font-weight:700}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:10px 0}.c{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px}
.c .t{color:var(--tx2);font-size:.82rem}.c .n{font-size:1.9rem;font-weight:800;margin:2px 0}.c .s{color:var(--mut);font-size:.74rem}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px}.c h2{margin:0 0 2px;font-size:1rem}.c .u{color:var(--mut);font-size:.78rem;margin-bottom:8px}
.l{display:flex;gap:12px;flex-wrap:wrap;font-size:.78rem;color:var(--tx2);margin-top:6px}.l i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.empty{color:var(--mut);padding:20px 0;text-align:center}.chips{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.chip.dv{background:#0b3f3b;border:1px solid #2a7d76;color:#fff}
.vk{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:10px 0}.vh{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0 0}.vh h2{margin:0;font-size:1.25rem}svg{max-width:100%;height:auto}.f{color:var(--mut);font-size:.74rem;margin:12px 2px}`;
const e = (x) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const f1 = (x) => (Math.round(x * 10) / 10).toString();

function bars(rows, colors, labelW = 96, link = null) {
  if (!rows.length) return '<div class="empty">Noch keine Daten</div>';
  const mx = Math.max(...rows.map((r) => r[1])) || 1;
  const tot = rows.reduce((s, r) => s + r[1], 0) || 1;
  let s = `<svg viewBox="0 0 460 ${30 * rows.length}" role="img" aria-label="Balkendiagramm">`;
  rows.forEach(([name, v], n) => {
    const col = typeof colors === "string" ? colors : colors[Math.min(n, colors.length - 1)];
    const w = Math.max(3, (250 * v) / mx), y = n * 30;
    const lab = `<text x="0" y="${y + 19}" fill="var(--tx2)" font-size="12"${link ? ' text-decoration="underline"' : ""}>${e(name)}</text>`;
    s += `${link ? `<a href="${link(name)}">${lab}</a>` : lab}<rect x="${labelW}" y="${y + 5}" width="${f1(w)}" height="18" rx="4" fill="${col}"/>` +
      `<text x="${f1(labelW + w + 8)}" y="${y + 19}" fill="var(--tx)" font-size="12">${v} · ${Math.round((100 * v) / tot)} %</text>`;
  });
  return s + "</svg>";
}
function modBars(rows, base) {
  if (!rows.length || !base) return '<div class="empty">Noch keine Modul-Angaben</div>';
  rows = rows.slice(0, 16);
  let s = `<svg viewBox="0 0 460 ${26 * rows.length}" role="img" aria-label="Modul-Nutzung">`;
  rows.forEach(([name, v], n) => {
    const w = Math.max(3, (240 * v) / base), y = n * 26;
    s += `<text x="0" y="${y + 17}" fill="var(--tx2)" font-size="12">${e(name)}</text><rect x="120" y="${y + 4}" width="${f1(w)}" height="16" rx="4" fill="#3987e5"/>` +
      `<text x="${f1(120 + w + 8)}" y="${y + 17}" fill="var(--tx)" font-size="12">${Math.round((100 * v) / base)} %</text>`;
  });
  return s + "</svg>";
}
function columns(weeks, vers, rel = [], from = "") {
  const tot = weeks.map((w) => Object.values(w.counts).reduce((a, b) => a + b, 0) + w.other);
  if (!tot.some(Boolean)) return '<div class="empty">Noch keine Daten</div>';
  const mx = Math.max(...tot) || 1;
  let s = '<svg viewBox="0 -16 460 206" role="img" aria-label="Versionen pro Woche">';
  if (from) s += markSvg(rel, (d) => { const k = Math.round((D(d) - D(from)) / dayMs); return k < 0 || k > 55 ? null : f1(6 + Math.floor(k / 7) * 56 + ((k % 7) * 50) / 7); }, -6, 158, -6, 460);
  weeks.forEach((w, n) => {
    const x = 6 + n * 56, bw = 38;
    let y = 158;
    const stack = [];
    for (let k = vers.length - 1; k >= 0; k--) stack.push([w.counts[vers[k]] || 0, VCOL[k]]);
    stack.push([w.other, "var(--mut2)"]);
    for (const [v, col] of stack) {
      if (!v) continue;
      const h = (140 * v) / mx;
      y -= h;
      s += `<rect x="${x}" y="${f1(y)}" width="${bw}" height="${f1(Math.max(h - 1.5, 1))}" rx="3" fill="${col}"/>`;
    }
    s += `<text x="${x + bw / 2}" y="176" fill="var(--mut)" font-size="10" text-anchor="middle">${e(w.label)}</text>`;
    if (tot[n]) s += `<text x="${x + bw / 2}" y="${f1(y - 4)}" fill="var(--tx2)" font-size="10" text-anchor="middle">${tot[n]}</text>`;
  });
  return s + "</svg>";
}
function curvesSvg(curves) {
  if (!curves.length) return '<div class="empty">Sobald eine neue Version zwei Tage alt ist, erscheint hier das Update-Tempo.</div>';
  const cols = ["#3987e5", "#d95926"];
  let s = '<svg viewBox="0 0 460 190" role="img" aria-label="Update-Tempo">';
  for (const p of [0, 50, 100]) {
    const y = 160 - (140 * p) / 100;
    s += `<line x1="40" x2="400" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1"/><text x="34" y="${y + 4}" fill="var(--mut)" font-size="10" text-anchor="end">${p} %</text>`;
  }
  curves.forEach((c, n) => {
    const pts = c.pts.map((v, d) => `${f1(40 + (360 * d) / 14)},${f1(160 - (140 * v) / 100)}`).join(" ");
    s += `<polyline points="${pts}" fill="none" stroke="${cols[n]}" stroke-width="2.5"/>`;
    const d = c.pts.length - 1;
    s += `<text x="${f1(Math.min(40 + (360 * d) / 14 + 6, 404))}" y="${f1(160 - (140 * c.pts[d]) / 100 + 4)}" fill="var(--tx2)" font-size="11">${e(c.v)}</text>`;
  });
  for (const d of [0, 3, 7, 10, 14]) s += `<text x="${40 + (360 * d) / 14}" y="178" fill="var(--mut)" font-size="10" text-anchor="middle">${d}</text>`;
  return s + "</svg>";
}
export function render(r, retention = "180", x = {}) {
  const ch = r.channels, cht = ch.stable + ch.beta;
  const kan = cht
    ? `<svg viewBox="0 0 460 40"><rect x="0" y="6" width="${f1((440 * ch.stable) / cht)}" height="26" rx="5" fill="#3987e5"/>` +
      `<rect x="${f1((440 * ch.stable) / cht + 2)}" y="6" width="${f1(Math.max((440 * ch.beta) / cht - 2, 0))}" height="26" rx="5" fill="#d95926"/>` +
      `<text x="10" y="24" fill="#fff" font-size="12" font-weight="700">Stabil ${Math.round((100 * ch.stable) / cht)} %</text>` +
      `<text x="${f1((440 * ch.stable) / cht + 10)}" y="24" fill="#fff" font-size="12" font-weight="700">${ch.beta ? "Beta " + Math.round((100 * ch.beta) / cht) + " %" : ""}</text></svg>`
    : '<div class="empty">Noch keine Daten</div>';
  const legend = r.week_versions.map((v, k) => `<span><i style="background:${VCOL[k]}"></i>${e(v)}</span>`).join("");
  const t50 = r.t50 !== null ? `${r.t50} Tage` : "–";
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Versionen · ${NAME}</title><style>${THEME_VARS}${CSS}${ERR_CSS}${CSV_CSS}${SYS_CSS}${LOG_CSS}${THEME_CSS}${NAVI_CSS}</style></head><body><div class="w">
${banHtml("v", "Welche Version ist im Einsatz? · anonym · Version und Module", banChips(r.today), titelVon("v"))}${tabs("v")}${x.week ? weekHtml(x.week) : ""}
<div class="k"><div class="c"><div class="t">Aktive Installationen</div><div class="n">${r.a30}</div><div class="s">30 Tage · ${r.a7} in den letzten 7 Tagen · ${r.yday} gestern</div>${sparkSvg(r.weeks.map((w) => Object.values(w.counts).reduce((a, b) => a + b, 0) + w.other))}</div>
<div class="c"><div class="t">Neu diese Woche</div><div class="n">+${r.new7}</div><div class="s">${r.inactive} Installationen seit &gt;14 Tagen inaktiv</div></div>
<div class="c"><div class="t">Auf neuester Version</div><div class="n">${r.newest_share} %</div><div class="s">${e(r.newest || "–")}</div></div>
<div class="c"><div class="t">Update-Tempo</div><div class="n">${e(t50)}</div><div class="s">bis 50 % einer neuen Version nutzen</div></div></div>
${x.sp !== undefined ? sponsorHtml(x.sp) : ""}<div class="g"><div class="c"><div style="display:flex;justify-content:space-between;gap:8px"><h2>Versionen aktuell</h2><a class="csv" href="/export/versionen.csv">CSV</a></div><div class="u">${r.a30} aktive Installationen (30 Tage)</div>${bars(r.versions.slice(0, 8), VCOL, 96, (v) => `/version/${encodeURIComponent(v)}`)}</div>
<div class="c"><h2>Verlauf: Versionen pro Woche</h2><div class="u">Neueste Version je Installation und Woche</div>${columns(r.weeks, r.week_versions, r.rel, r.week_from)}<div class="l">${legend}${(r.rel || []).length ? '<span><i style="background:#d95926"></i>neue Version erschienen</span>' : ""}</div></div>
<div class="c"><h2>Kanal &amp; Aktivität</h2><div class="u">Kanal (30 Tage)</div>${kan}<div class="u" style="margin-top:10px">Zuletzt gesehen</div>${bars(r.seen, "#3987e5", 78)}</div>
<div class="c"><h2>Update-Tempo</h2><div class="u">Anteil auf neuer Version nach x Tagen</div>${curvesSvg(r.curves)}</div>
<div class="c"><div style="display:flex;justify-content:space-between;gap:8px"><h2>Modul-Nutzung</h2><a class="csv" href="/export/module.csv">CSV</a></div><div class="u">Installationen mit Modul an · Basis ${r.mod_base} (30 Tage)</div>${modBars(r.modules, r.mod_base)}</div>${haHtml(r.ha)}${x.lag ? lagHtml(x.lag) : ""}${x.lost ? lostHtml(x.lost) : ""}${x.coh ? cohortHtml(x.coh) : ""}${x.mt !== undefined ? modTrendHtml(x.mt) : ""}${x.lz !== undefined ? langzeitHtml(x.lz, x.rel) : ""}</div>
<div class="f">Nur Teilnehmende zählen: Die Zahlen sind Untergrenzen und zeigen Trends, keine absolute Nutzerzahl. Kennungen ohne Meldung seit ${e(retention)} Tagen werden gelöscht.</div></div></body></html>`;
}

// ---------------------------------------------------------------- Build 9 · S1 Release-Bericht je Version
export async function versionReport(DB, v, todayStr) {
  const [r, er] = [await loadAndCompute(DB, todayStr), await errLoad(DB, todayStr, 30)];
  const rel = await loadReleases(DB), d0 = (rel.find((x) => x.v === v) || {}).d || "";
  const from = S(D(todayStr) - 29 * dayMs);
  const per = (await DB.prepare("SELECT day, COUNT(*) n FROM daily WHERE version=? AND day>=? GROUP BY day").bind(v, from).all()).results;
  const ha = (await DB.prepare("SELECT ha, COUNT(*) n FROM installs WHERE version=? AND last_day>=? GROUP BY ha").bind(v, from).all()).results;
  const inst = (r.versions.find((x) => x[0] === v) || [v, 0])[1];
  const P = versionErrPart(er, v);
  if (!inst && !d0 && !P.R && !P.neu.length && !P.fixed.length) return null;
  const pm = new Map(per.map((x) => [x.day, x.n]));
  const days = Array.from({ length: 30 }, (_, i) => { const d = S(D(todayStr) - (29 - i) * dayMs); return { d, n: pm.get(d) || 0 }; });
  const all = r.versions.map((x) => x[0]), i = all.indexOf(v);
  return { v, ch: channelOf(v), d0, live: d0 ? diff(todayStr, d0) : null, inst, share: r.a30 ? Math.round((100 * inst) / r.a30) : 0, a30: r.a30,
    newer: i > 0 ? all.slice(0, i).filter((x) => cmp(x, v) > 0) : [], days, ha: ha.filter((x) => x.ha).sort((a, b) => b.n - a.n), P, week: er.week };
}
const AMPC = { bereit: "var(--accbg)|var(--acc)", gut: "var(--accbg)|var(--acc)", abwarten: "var(--abg)|var(--atx)", "nicht freigeben": "var(--rbg)|var(--rtx)", "Hotfix prüfen": "var(--rbg)|var(--rtx)", "Update empfehlen": "var(--obg)|var(--otx)", abgelöst: "var(--line2)|var(--mut)", älter: "var(--line2)|var(--mut)" };
export function versionHtml(R) {
  const X = R.P.R, a = X ? (AMPC[X.amp] || AMPC.abwarten).split("|") : null, fd = (d) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.` : "");
  const pq = (x) => (x && x.quote != null ? `${Math.round(x.quote * 100)} %` : "–"), pcl = (x) => (x && x.clean != null ? pc1(x.clean) : "–");
  const cmpTxt = [R.P.prev && R.P.prev.quote != null ? `vorher ${e(R.P.prev.v.replace(/^\d{4}\./, ""))}: ${pq(R.P.prev)}` : "", R.P.stable && R.P.stable.quote != null && R.P.stable !== R.P.prev ? `Stabil ${e(R.P.stable.v.replace(/^\d{4}\./, ""))}: ${pq(R.P.stable)}` : ""].filter(Boolean).join(" · ");
  const mx = Math.max(1, ...R.days.map((x) => x.n)), xOf = (d) => { const k = R.days.findIndex((x) => x.d === d); return k < 0 ? null : k * 20 + 10; };
  const pts = R.days.map((x, k) => `${k * 20 + 10},${f1(80 - (x.n / mx) * 70)}`).join(" ");
  const chart = R.days.some((x) => x.n) ? `<svg viewBox="0 -14 600 112" role="img" aria-label="Verbreitung">${R.d0 && xOf(R.d0) != null ? markSvg([{ v: R.v, d: R.d0 }], xOf, -4, 80, -6) : ""}<polyline points="${pts}" fill="none" stroke="#3987e5" stroke-width="2.5"/><text x="2" y="92" fill="var(--mut)" font-size="9">${fd(R.days[0].d)}</text><text x="598" y="92" fill="var(--mut)" font-size="9" text-anchor="end">heute · ${R.days.at(-1).n}</text></svg>` : '<div class="empty">Keine Versions-Meldungen in den letzten 30 Tagen.</div>';
  const haT = R.ha.length ? `<table class="mini">${R.ha.slice(0, 6).map((x) => `<tr><td>${e(x.ha)}</td><td class="num">${x.n} Inst.</td></tr>`).join("")}</table>` : '<div class="empty">Keine Angaben (erst ab 2026.11.5b1).</div>';
  return `<div class="c"><div class="flt"><a href="/versionen">← Versionen</a><a href="/fehler">Fehler</a></div>
    <div class="vh"><h2>${e(R.v)}</h2><span class="tg" style="background:${R.ch === "beta" ? "var(--obg);color:var(--otx)" : "var(--bbg);color:var(--btx)"}">${R.ch === "beta" ? "Beta" : "Stabil"}</span>${X ? `<span class="tg" style="background:${a[0]};color:${a[1]}">${e(X.amp)}</span><span class="u" style="margin:0">${e(X.why)}</span>` : ""}</div>
    <div class="u" style="margin-top:4px">${R.d0 ? `zuerst gemeldet am ${e(R.d0)} · seit ${R.live} ${R.live === 1 ? "Tag" : "Tagen"}` : "Erscheinungstag unbekannt"}${R.newer.length ? ` · neuere Versionen: ${R.newer.slice(-3).map((x) => `<a class="lga" href="/version/${encodeURIComponent(x)}">${e(x)}</a>`).join(", ")}` : " · neueste Version"}</div></div>
  <div class="vk"><div class="c"><div class="t">Installationen</div><div class="n">${R.inst}</div><div class="s">${R.share} % aller ${R.a30} aktiven (30 Tage)</div></div>
    <div class="c"><div class="t">Fehlerquote</div><div class="n">${pq(X)}</div><div class="s">${X && X.counted ? `${X.err} von ${X.inst} mit Fehler` : "erst mit Tages-Meldungen (ab 2026.11.5b1)"}${cmpTxt ? ` · ${cmpTxt}` : ""}</div></div>
    <div class="c"><div class="t">Fehlerfreie Tage</div><div class="n">${pcl(X)}</div><div class="s">${X && X.useDays ? `${X.useDays - X.errDays} von ${X.useDays} Nutzungstagen ohne Fehler` : "Nutzungstage ohne Fehler"}</div></div>
    <div class="c"><div class="t">Neu · behoben</div><div class="n">${R.P.neu.length} · ${R.P.fixed.length}</div><div class="s">Fehler neu in dieser Version · hier behoben</div></div></div>
  ${versionErrHtml(R.P, R.v)}
  <div class="g" style="margin-top:10px"><div class="c"><h2>Verbreitung</h2><div class="u">Installationen auf ${e(R.v)} pro Tag · 30 Tage · orange: erschienen</div>${chart}</div>
    <div class="c"><h2>Home Assistant</h2><div class="u">Installationen auf dieser Version</div>${haT}</div></div>`;
}

// ---------------------------------------------------------------- Build 10: Langzeit, Verloren nach Update, Treue, Export
export async function build10Data(DB, today) {
  const dl = (await DB.prepare("SELECT day, id, version FROM daily").all()).results;
  const ins = (await DB.prepare("SELECT first_day, last_day FROM installs").all()).results;
  const md = await loadModDaily(DB, today);   /* Build 11 */
  return { lz: await loadSnaps(DB, today), lost: lostAfterUpdate(dl, today), coh: cohorts(ins, today), rel: await loadReleases(DB), mt: md == null ? null : modTrend(md, today, MODULES) };
}
const csvRes = (name, body) => new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="stromwaerme-${name}-${S(Date.now())}.csv"`, "cache-control": "no-store", "x-robots-tag": "noindex" } });
export async function exportCsv(DB, name, today) {
  const pc = (q) => (q == null ? null : Math.round(q * 1000) / 10);
  if (name === "verlauf") return csvRes(name, csv(["Tag", "aktiv 30 Tage", "aktiv 7 Tage", "Beta", "neueste Version", "Anteil neueste %", "mit Fehler-Zustimmung", "Fehlerquote %", "fehlerfreie Tage %", "Quelle"],
    ((await loadSnaps(DB, today, 730)) || []).map((x) => [x.day, x.a30, x.a7, x.beta, x.newest, x.newest_share, x.rep, pc(x.quote), pc(x.clean), x.src === "r" ? "nachgerechnet" : "Tageswert"])));
  if (name === "modulverlauf") {
    const md = await loadModDaily(DB, today), T = md == null ? null : modTrend(md, today, MODULES);
    return csvRes(name, csv(["Modul", ...(T ? T.weeks.map((w) => `Woche ab ${w.w} %`) : [])], T ? T.mods.map((m) => [m.label, ...m.pts.map((q) => (q == null ? null : Math.round(q * 1000) / 10))]) : []));
  }
  if (name === "verloren" || name === "treue") {
    const B = await build10Data(DB, today);
    if (name === "verloren") return csvRes(name, csv(["Version", "aktualisiert", "verstummt", "Anteil %", "jünger als 7 Tage"], B.lost.map((x) => [x.v, x.upd, x.lost, pc(x.q), x.open])));
    return csvRes(name, csv(["neu in Woche ab", "neu", ...B.coh.ks.map((k) => `aktiv nach ${k} Wo. %`)], B.coh.rows.map((x) => [x.week, x.n, ...x.ret.map(pc)])));
  }
  if (name === "sponsoren") return csvRes(name, csv(SPONSOR_CSV_HEAD, await sponsorCsvRows(DB, today)));   /* Build 20 */
  const r = await loadAndCompute(DB, today);
  if (name === "versionen") return csvRes(name, csv(["Version", "Kanal", "Installationen 30 Tage", "Anteil %"], r.versions.map(([v, n]) => [v, channelOf(v) === "beta" ? "Beta" : "Stabil", n, r.a30 ? pc(n / r.a30) : null])));
  if (name === "ha") return csvRes(name, csv(["Home Assistant", "Installationen", "diese oder neuer %"], r.ha.rows));
  const er = await errLoad(DB, today, 30);
  if (name === "module") return csvRes(name, csv(["Modul", "Installationen mit Modul an", "Anteil %", "davon mit Fehler", "Fehlerquote %"], [
    ...r.modules.map(([m, n]) => { const k = Object.entries(MODULES).find(([, l]) => l === m), x = k && er.mods.list.find((y) => y.k === k[0]); return [m, n, r.mod_base ? pc(n / r.mod_base) : null, x ? x.aff : null, x ? pc(x.q) : null]; }),
    ...er.mods.list.filter((x) => x.always || !MODULES[x.k]).map((x) => [x.label, x.on, null, x.aff, pc(x.q)])]));
  if (name === "reife") return csvRes(name, csv(["Version", "Kanal", "Installationen", "mit Fehler", "Fehlerquote %", "fehlerfreie Tage %", "neue Fehler", "Tage live", "Tage ohne neuen Fehler", "Ampel", "Grund"],
    er.reife.list.map((x) => [x.v, x.ch === "beta" ? "Beta" : "Stabil", x.inst, x.err, pc(x.quote), pc(x.clean), x.neu, x.live, x.quiet, x.amp, x.why])));
  return csvRes(name, csv(["Fehler-ID", "Status", "behoben in", "Modul", "Quelle", "Art", "Meldung", "Stelle", "zuerst", "zuletzt", "seit Version", "Installationen 30 Tage", "Anzahl 30 Tage", "Installationen gesamt", "zusammengeführt"],
    er.rows.map((x) => [x.fp, x.status, x.fixed_in, x.mod, x.src, x.kind, x.msg, x.where, x.first_day, x.last_day, x.first_ver, x.inst, x.hits, x.inst_all, (x.merged || []).map((m) => m.fp).join(" ")])));
}

// ---------------------------------------------------------------- Cloudflare-Access-Token prüfen (RS256)
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
const jwtJson = (s) => JSON.parse(new TextDecoder().decode(b64u(s)));
let jwksCache = { at: 0, keys: null, team: "" };

export async function verifyAccess(token, env, nowMs = Date.now(), fetcher = fetch) {
  if (!token || !env.TEAM_DOMAIN || !env.POLICY_AUD || /^(DEIN-|HIER-)/.test(env.TEAM_DOMAIN + env.POLICY_AUD)) return false;
  try {
    const [h, p, sig] = token.split(".");
    if (!h || !p || !sig) return false;
    const head = jwtJson(h), pay = jwtJson(p);
    if (head.alg !== "RS256") return false;
    const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
    if (!aud.includes(env.POLICY_AUD)) return false;
    if (pay.iss !== "https://" + env.TEAM_DOMAIN) return false;
    if (typeof pay.exp !== "number" || pay.exp * 1000 < nowMs) return false;
    if (jwksCache.team !== env.TEAM_DOMAIN || nowMs - jwksCache.at > 3600e3 || !jwksCache.keys) {
      const res = await fetcher(`https://${env.TEAM_DOMAIN}/cdn-cgi/access/certs`);
      if (!res.ok) return false;
      jwksCache = { at: nowMs, keys: (await res.json()).keys || [], team: env.TEAM_DOMAIN };
    }
    const jwk = jwksCache.keys.find((k) => k.kid === head.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sig), new TextEncoder().encode(h + "." + p));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- Anfragen
const json = (code, body) =>
  new Response(JSON.stringify(body ?? { ok: code < 300 }), { status: code, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function ingest(req, env, url) {
  if (req.method === "GET" && url.pathname === "/health") return json(200, { ok: true, build: DASH.build, patch: DASH.patch || 0, date: DASH.date });
  if (req.method === "GET" && url.pathname === "/v1/flags") {   /* Build 23: Fernschalter, öffentlich, kurz zwischenspeicherbar */
    return new Response(JSON.stringify(await flagsPublic(env.DB)), { status: 200, headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
  }
  const im = req.method === "GET" && /^\/v1\/surveys\/img\/([0-9a-f]{12})$/.exec(url.pathname);   /* Build 16: Screenshot einer Umfrage */
  if (im) { const res = await surveyImage(env.DB, im[1], S(Date.now()), url.searchParams.get("test") || ""); return json(res.code, res.body); }
  if (req.method === "GET" && url.pathname === "/v1/surveys") {   /* Build 14: für alle dieselbe Liste, ohne Angaben zur Installation */
    return json(200, { ok: true, surveys: await surveyList(env.DB, S(Date.now()), url.searchParams.get("test") || "") });
  }
  if (req.method === "GET" && url.pathname === "/v1/tickets/away") return json(200, await ticketAway(env.DB));   /* Build 29: Abwesenheits-Hinweis der Tickets */
  if (req.method === "GET" && url.pathname === "/v1/wishes") return json(200, await wishList(env.DB, url.searchParams.get("rid") || ""));   /* Build 19: Wünsche und „Was kommt“ */
  if (req.method === "POST" && (url.pathname === "/v1/release/plan" || url.pathname === "/v1/release/result")) {   /* Build 17: nur die GitHub Action mit RELEASE_TOKEN */
    const raw = await req.arrayBuffer();
    if (raw.byteLength === 0 || raw.byteLength > REL_MAX_BODY) return json(413, { ok: false });
    let d;
    try { d = JSON.parse(new TextDecoder().decode(raw)); } catch { return json(400, { ok: false }); }
    const res = await relIngest(env.DB, env, req, url.pathname, d, Date.now());
    return json(res.code, res.body);
  }
  if (req.method === "POST" && ["/v1/rang/submit", "/v1/rang/top", "/v1/rang/forget"].includes(url.pathname)) {   /* Build 25: Rangliste, freiwillig, Zufallskennung */
    const raw = await req.arrayBuffer();
    if (raw.byteLength === 0 || raw.byteLength > RANG_MAX_BODY) return json(413, { ok: false });
    let d;
    try { d = JSON.parse(new TextDecoder().decode(raw)); } catch { return json(400, { ok: false }); }
    try { const res = await rangIngest(env.DB, url.pathname, d, Date.now()); return json(res.code, res.body); } catch { return json(503, { ok: false }); }
  }
  if (req.method === "POST" && (url.pathname === "/v1/update/heads" || url.pathname === "/v1/update/status")) {   /* Build 21: Rückmeldungen der Update-Action (RELEASE_TOKEN) */
    const raw = await req.arrayBuffer();
    if (raw.byteLength === 0 || raw.byteLength > UPD_MAX_BODY) return json(413, { ok: false });
    let d;
    try { d = JSON.parse(new TextDecoder().decode(raw)); } catch { return json(400, { ok: false }); }
    const res = await updIngest(env.DB, env, req, url.pathname, d, Date.now());
    return json(res.code, res.body);
  }
  if (req.method === "POST" && url.pathname.startsWith("/v1/app/")) {   /* Build 34: Tablet-App „Abrechnungen im Plus“ */
    const raw = await req.arrayBuffer();
    if (raw.byteLength === 0 || raw.byteLength > APP_MAX_BODY) return json(413, { ok: false });
    let d;
    try { d = JSON.parse(new TextDecoder().decode(raw)); } catch { return json(400, { ok: false }); }
    const res = await appIngest(env.DB, env, url.pathname.slice(8), d, Date.now());
    return json(res.code, res.body);
  }
  if (req.method === "POST" && url.pathname.startsWith("/v1/server/")) {   /* Build 32: eigener Server, eigene Tabellen */
    const raw = await req.arrayBuffer();
    if (raw.byteLength === 0 || raw.byteLength > SRV_MAX_BODY) return json(413, { ok: false });
    let d;
    try { d = JSON.parse(new TextDecoder().decode(raw)); } catch { return json(400, { ok: false }); }
    const res = await serverIngest(env.DB, env, url.pathname.slice(11), d, Date.now());
    return json(res.code, res.body);
  }
  if (req.method !== "POST" || !["/v1/ping", "/v1/forget", "/v1/errors", "/v1/errors/forget", "/v1/errors/log", "/v1/errors/log/forget", "/v1/surveys/answer", "/v1/surveys/forget", "/v1/wishes/vote", "/v1/wishes/idea", "/v1/wishes/forget", "/v1/tickets/new", "/v1/tickets/reply", "/v1/tickets/close", "/v1/tickets/poll", "/v1/tickets/img", "/v1/tickets/forget"].includes(url.pathname)) return json(404, { ok: false });
  const raw = await req.arrayBuffer();
  const max = url.pathname === "/v1/errors" ? ERR_MAX_BODY : url.pathname === "/v1/errors/log" ? LOG_MAX_BODY : url.pathname === "/v1/surveys/answer" ? ANSWER_MAX_BODY : url.pathname.startsWith("/v1/tickets/") ? TK_MAX_BODY : url.pathname.startsWith("/v1/wishes/") ? WISH_MAX_BODY : MAX_BODY;
  if (raw.byteLength === 0 || raw.byteLength > max) return json(413, { ok: false });
  let d;
  try { d = JSON.parse(new TextDecoder().decode(raw)); } catch { return json(400, { ok: false }); }
  if (url.pathname.startsWith("/v1/tickets/")) {   /* Build 29: Tickets */
    const k = url.pathname.slice(12), fn = { new: () => ticketNew(env.DB, env, d, Date.now()), reply: () => ticketReply(env.DB, env, d, Date.now()), close: () => ticketClose(env.DB, d, Date.now()), poll: () => ticketPoll(env.DB, d, Date.now()), img: () => ticketImg(env.DB, d, Date.now()), forget: () => ticketForget(env.DB, d, Date.now()) }[k];
    const res = fn ? await fn() : { code: 404, body: { ok: false } };
    return json(res.code, res.body);
  }
  if (url.pathname.startsWith("/v1/wishes/")) {
    const res = url.pathname === "/v1/wishes/vote" ? await wishVote(env.DB, d, Date.now()) : url.pathname === "/v1/wishes/idea" ? await wishIdea(env.DB, d, Date.now()) : await wishForget(env.DB, d);
    return json(res.code, res.body);
  }
  if (url.pathname === "/v1/surveys/answer" || url.pathname === "/v1/surveys/forget") {
    const res = url.pathname === "/v1/surveys/answer" ? await surveyAnswer(env.DB, d, Date.now()) : await surveyForget(env.DB, d);
    return json(res.code, res.body);
  }
  if (url.pathname === "/v1/errors/forget") {   /* Fehler-Statistik: alle Berichte einer Kennung löschen (ab Build 15 auch das Protokoll) */
    const id = d && typeof d === "object" ? d.id : null;
    if (typeof id === "string" && ID_RE.test(id)) { await dbErrForget(env.DB, id); await dbLogForget(env.DB, id); return json(200); }
    return json(400, { ok: false });
  }
  if (url.pathname === "/v1/errors/log/forget") {   /* Build 15: nur das Protokoll einer Kennung löschen (Berichte bleiben) */
    const id = d && typeof d === "object" ? d.id : null;
    if (typeof id === "string" && ID_RE.test(id)) { await dbLogForget(env.DB, id); return json(200); }
    return json(400, { ok: false });
  }
  if (url.pathname === "/v1/errors/log") {   /* Build 15: komplettes Fehlerprotokoll – eine Datei je Kennung, höchstens einmal am Tag */
    const p = validLog(d);
    if (!p) return json(400, { ok: false });
    const res = await dbLogPut(env.DB, p, Date.now());
    if (res === "ok") return json(200, { ok: true, n: p.entries.length });
    return json({ unbekannt: 403, schon_da: 409, voll: 429, falscher_tag: 400, migration: 503 }[res] || 400, { ok: false, error: res });
  }
  if (url.pathname === "/v1/errors") {
    const p = validErrors(d);
    if (!p) return json(400, { ok: false });
    const res = await dbErrors(env.DB, p, Date.now());
    if (res !== "ok") return json(429, { ok: false, error: res });
    return json(200, p.schema >= 3 ? { ok: true, n: p.errors.length, status: await errOwnStatus(env.DB, p) } : { ok: true, n: p.errors.length });
  }
  if (url.pathname === "/v1/forget") {
    const id = d && typeof d === "object" ? d.id : null;
    if (typeof id === "string" && ID_RE.test(id)) { await dbForget(env.DB, id); return json(200); }
    return json(400, { ok: false });
  }
  const p = validPing(d);
  if (!p) return json(400, { ok: false });
  const res = await dbPing(env.DB, p, Date.now());
  return res === "ok" ? json(200) : json(429, { ok: false, error: res });
}

const page = (title, body, today, week = null, tab = "f", sub = "Fehlerberichte · freiwillig · bereinigt", foot = "Nur Installationen, die Fehlerberichte eingeschaltet haben. Berichte älter als 90 Tage werden gelöscht.") => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title.replace(" · Strom &amp; Wärme", "")} · ${NAME}</title><style>${THEME_VARS}${CSS}${ERR_CSS}${CSV_CSS}${SYS_CSS}${tab === "q" ? SURVEY_CSS : ""}${tab === "l" ? REL_CSS : ""}${tab === "u" ? SURVEY_CSS + TICKET_CSS : ""}${tab === "a" ? UPD_CSS : ""}${tab === "r" ? RADAR_CSS : ""}${tab === "x" ? FLAGS_CSS : ""}${tab === "f" ? DET_CSS : ""}${tab === "g" ? RANG_CSS : ""}${tab === "b" ? BERICHT_CSS : ""}${tab === "z" || tab === "k" || tab === "h" ? SERVER_CSS : ""}${THEME_CSS}${NAVI_CSS}</style></head><body><div class="w">
${banHtml(tab, sub, banChips(today), titelVon(tab))}${tabs(tab)}${weekHtml(week)}${body}
<div class="f">${foot}</div></div></body></html>`;
/* Build 13: Hinweis „Datenbank unvollständig“ unter dem Banner aller Reiter */
const withWarn = (s, checks) => { const w = warnHtml(checks); return w ? s.replace('<div class="tabs">', `${w}<div class="tabs">`) : s; };
const html = (s, code = 200) => new Response(s, { status: code, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });

async function dashboard(req, env, url) {
  const fm = /^\/fehler(?:\/([0-9a-f]{12}))?\/?$/.exec(url.pathname), vm = /^\/version\/([0-9.bn]{5,24})\/?$/.exec(url.pathname);
  const xm = /^\/export\/([a-z]{2,12})\.csv$/.exec(url.pathname), sm = url.pathname === "/system";
  const lm = /^\/protokolle(?:\/([0-9a-f]{8}-[0-9a-f]{4})(\.json)?)?\/?$/.exec(url.pathname);   /* Build 15 */
  const um = /^\/umfragen(?:\/(neu|[0-9a-f]{12})(\.csv)?)?\/?$/.exec(url.pathname);   /* Build 14 */
  const rl = /^\/release\/?$/.test(url.pathname);   /* Build 17 */
  const ul = /^\/update\/?$/.test(url.pathname);   /* Build 21 */
  const fg = /^\/flags\/?$/.test(url.pathname);   /* Build 23 */
  const rg = /^\/rangliste\/?$/.test(url.pathname);   /* Build 25 */
  const bb = req.method === "GET" && /^\/bericht\/?$/.test(url.pathname);   /* Build 26 */
  const rr = req.method === "GET" && /^\/releases\/?$/.test(url.pathname);   /* Build 22 */
  const wl = /^\/wuensche\/?$/.test(url.pathname);   /* Build 19 (Reiter y) */
  const tm = /^\/tickets(?:\/([0-9a-f]{10})(?:\/(\d{1,3})\.(jpg|json))?)?\/?$/.exec(url.pathname);   /* Build 29, .json: Bericht aus dem Fehler-Check (Build 31) */
  const sv = /^\/server(?:\/([a-z0-9/.]{0,60}))?$/.exec(url.pathname);   /* Build 32 */
  const ap = /^\/app(?:\/([a-z0-9/.]{0,20}))?$/.exec(url.pathname);   /* Build 34 */
  const post = req.method === "POST" && (sv || ap || (fm && fm[1]) || (um && !um[2]) || rl || ul || fg || rg || wl || (tm && !tm[2]));
  if ((req.method !== "GET" && !post) || (url.pathname !== "/" && url.pathname !== "/versionen" && !fm && !vm && !sm && !um && !lm && !rl && !ul && !rr && !fg && !rg && !bb && !wl && !tm && !sv && !ap && !(xm && EXPORTS.includes(xm[1])) && url.pathname !== "/theme")) return json(404, { ok: false });
  if (!(await verifyAccess(req.headers.get("cf-access-jwt-assertion"), env))) return new Response("Zugriff verweigert", { status: 403, headers: { "cache-control": "no-store" } });
  if (url.pathname === "/theme") {   /* Build 21: Hell/Dunkel merken (nur Cookie, kein Skript) */
    const to = url.searchParams.get("to"), ref = req.headers.get("referer") || "";
    let back = "/";
    try { const r = new URL(ref); if (r.host === url.host && r.pathname !== "/theme") back = r.pathname + r.search; } catch { /* kein Referer */ }
    const ck = to === "light" || to === "dark" ? `sw-theme=${to}; Path=/; Max-Age=31536000; Secure; SameSite=Lax` : "sw-theme=; Path=/; Max-Age=0; Secure; SameSite=Lax";
    return new Response(null, { status: 302, headers: { location: back, "set-cookie": ck, "cache-control": "no-store" } });
  }
  const today = S(Date.now());
  if (sm) {   /* Build 13 · Reiter System */
    const X = await sysLoad(env.DB, today, env), wk = (await errLoad(env.DB, today, 7)).week;
    return html(withWarn(page("System · Strom &amp; Wärme", sysHtml(X, DASH), today, wk, "s", "Zustand der Zentrale", "Zähler ohne Kennungen, 400 Tage aufbewahrt. Was eine Cloudflare-Regel vor dem Worker abweist, wird hier nicht gezählt."), X.checks));
  }
  if (lm) {   /* Build 15 · Reiter Protokolle: nur lesen; die Datei wird nie als HTML ausgeliefert */
    if (lm[1]) {
      const X = await logLoadOne(env.DB, lm[1]);
      if (!X) return html(page("Protokoll · Strom &amp; Wärme", '<div class="c"><div class="empty">Dieses Protokoll gibt es nicht (mehr).</div></div>', today, null, "p"), 404);
      if (lm[2]) return new Response(JSON.stringify(X.d, null, 2), { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="protokoll-${lm[1]}.json"`, "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
      return html(page("Protokoll · Strom &amp; Wärme", logHtml(X), today, null, "p", "Fehlerprotokoll eines Nutzers · bereinigt · nur Text"));
    }
    return html(page("Protokolle · Strom &amp; Wärme", logListHtml(await logList(env.DB, today)), today, null, "p", "Fehlerprotokolle · freiwillig · bereinigt", `Eine Datei je Kennung, höchstens einmal am Tag, nach 30 Tagen gelöscht. Nur Installationen, die Fehlerberichte und das vollständige Protokoll eingeschaltet haben.`));
  }
  const chk = req.method === "GET" && !xm ? await schemaCheck(env.DB) : null;
  let form = null;
  if (post) {   /* Build 4: Änderungen nur aus dem eigenen Dashboard (gleiche Herkunft), nur hinter Access */
    const origin = req.headers.get("origin"), site = req.headers.get("sec-fetch-site");
    if ((origin && origin !== `https://${env.DASH_HOST}`) || (!origin && site !== "same-origin")) return new Response("Fremde Herkunft", { status: 403, headers: { "cache-control": "no-store" } });
    try { form = await req.formData(); } catch { return json(400, { ok: false }); }
  }
  if (ap) {   /* Build 34 · Reiter Abrechnungen */
    const res = await appDash({ DB: env.DB, weg: (ap[1] || "").replace(/\/$/, ""), form, query: Object.fromEntries(url.searchParams), nowMs: Date.now() });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    if (res.jpg) return new Response(res.jpg, { headers: { "content-type": "image/jpeg", "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    if (!res.html) return json(res.code || 404, { ok: false });
    return html(withWarn(page("Abrechnungen im Plus", res.html, today, null, "k", "Support der Tablet-App „Abrechnungen im Plus“", "Meldungen sind anonym. Gelöstes wird nach 180 Tagen gelöscht."), chk), res.code || 200);
  }
  if (sv) {   /* Build 32 · Reiter Server */
    const res = await serverDash({ DB: env.DB, weg: (sv[1] || "").replace(/\/$/, ""), form, query: Object.fromEntries(url.searchParams), nowMs: Date.now() });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    if (res.jpg) return new Response(res.jpg, { headers: { "content-type": "image/jpeg", "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    if (res.datei) return new Response(res.datei.body, { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="${res.datei.name}"`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
    if (!res.html) return json(res.code || 404, { ok: false });
    return html(withWarn(page("Server · Strom &amp; Wärme", res.html, today, null, "z", "Alles vom eigenen Server, getrennt von der Integration", "Tickets sind anonym. Version und Abstürze melden nur Server, die zugestimmt haben. Gelöstes wird nach 180 Tagen gelöscht."), chk), res.code || 200);
  }
  if (tm && tm[2] && tm[3] === "json") {   /* Build 31: Bericht als Datei, nie als HTML */
    const b = await ticketDashBericht(env.DB, tm[1], +tm[2]);
    return b ? new Response(b, { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="fehler-check-${tm[1]}-${tm[2]}.json"`, "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } }) : json(404, { ok: false });
  }
  if (tm && tm[2]) {   /* Build 29: Bild einer Ticket-Nachricht, nur JPEG */
    const b = await ticketDashImage(env.DB, tm[1], +tm[2]);
    return b ? new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } }) : json(404, { ok: false });
  }
  if (tm || wl) {   /* Build 19 · Reiter Wünsche, Build 29 · Reiter Tickets: Änderungen nur aus dem eigenen Dashboard */
    const fm2 = form;   /* Formular ist oben schon gelesen und auf gleiche Herkunft geprüft (ein zweites formData() scheitert) */
    const chk2 = req.method === "GET" ? await schemaCheck(env.DB) : null;
    const res = tm ? await ticketDash({ DB: env.DB, env, id: tm[1] || "", form: fm2, query: Object.fromEntries(url.searchParams), nowMs: Date.now() }) : await wishDash({ DB: env.DB, form: fm2 });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    if (!res.html) return json(res.code || 400, { ok: false });
    return html(withWarn(tm ? page("Tickets · Strom &amp; Wärme", res.html, today, null, "u", "Tickets aus dem Panel · du antwortest hier", "Gelöste Tickets bleiben 180 Tage. Telegram meldet nur noch „Neues Ticket“ mit Link, wenn BOT_TOKEN und ADMIN_CHAT_ID gesetzt sind.")
      : page("Wünsche · Strom &amp; Wärme", res.html, today, null, "y", "Wünsche aus der Sponsor-Lounge · Ideen erst nach deiner Freigabe", "Stimmen tragen nur einen Zufallscode für Wünsche. Max-Stimmen zählen doppelt."), chk2), res.code || 200);
  }
  if (rl) {   /* Build 17 · Reiter Release */
    const res = await relDash({ DB: env.DB, env, form, nowMs: Date.now() });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    return html(withWarn(page("Release · Strom &amp; Wärme", res.html, today, null, "l", "Release-Plan · was aus beta und next nach main kommt", "Nur für dich sichtbar (Cloudflare Access). Der Katalog kommt aus pakete.yml auf beta und next; „Zusammenstellen“ startet die GitHub Action."), chk));
  }
  if (bb) {   /* Build 26 · Reiter Bericht (Wochenbericht) */
    const B = await berichtLoad(env.DB, today, Date.now()), wk = (await errLoad(env.DB, today, 7)).week;
    return html(withWarn(page("Bericht · Strom &amp; Wärme", berichtHtml(B), today, wk, "b", "Wochenbericht · die letzten 7 Tage im Vergleich zur Woche davor", "Alles aus den vorhandenen Zahlen, ohne neue Daten von den Nutzern. „Zu erledigen“ zeigt nur, wo du hinschauen solltest."), chk));
  }
  if (rg) {   /* Build 25 · Reiter Rangliste (Moderation) */
    const res = await rangDash({ DB: env.DB, form, query: Object.fromEntries(url.searchParams), nowMs: Date.now() });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    return html(withWarn(page("Rangliste · Strom &amp; Wärme", res.html, today, null, "g", "Rangliste der Erfolge · freiwillig · nur Spitznamen", "Nur für dich sichtbar (Cloudflare Access). Die Punkte rechnet der Worker aus den gemeldeten Stufen nach; gewertet werden Sponsoren, die in den letzten 90 Tagen gesendet haben."), chk));
  }
  if (fg) {   /* Build 23 · Reiter Flags (Fernschalter) */
    const res = await flagsDash({ DB: env.DB, form, nowMs: Date.now() });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    return html(withWarn(page("Flags · Strom &amp; Wärme", res.html, today, null, "x", "Fernschalter · Funktionen ohne Release abschalten", "Nur für dich sichtbar (Cloudflare Access). Was hier abgeschaltet steht, liefert der Worker unter /v1/flags an die Integrationen aus."), chk));
  }
  if (rr) {   /* Build 22 · Reiter Releases (Release-Radar) */
    const X = await radarLoad(env.DB, today), wk = (await errLoad(env.DB, today, 7)).week;
    return html(withWarn(page("Releases · Strom &amp; Wärme", radarHtml(X), today, wk, "r", "Release-Radar · wie schnell sich Versionen verbreiten und wie gesund sie sind", "Verbreitung = Anteil der an dem Tag aktiven Installationen auf dieser Version. Fehlerquote und Urteil stammen aus der Release-Reife (nur Installationen mit Fehler-Zustimmung)."), chk));
  }
  if (ul) {   /* Build 21 · Reiter Update */
    const res = await updDash({ DB: env.DB, env, form, query: Object.fromEntries(url.searchParams), cur: DASH, nowMs: Date.now() });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    const pg = page("Update · Strom &amp; Wärme", res.html, today, null, "a", "Update · den Worker aktualisieren, ohne Terminal", "Nur für dich sichtbar (Cloudflare Access). Die Arbeit macht die GitHub Action „worker-update.yml“; hier steht, was sie meldet.");
    return html(withWarn(res.refresh ? pg.replace('<meta name="robots" content="noindex">', '<meta name="robots" content="noindex"><meta http-equiv="refresh" content="8">') : pg, chk));
  }
  if (um) {   /* Build 14 · Reiter Umfragen */
    const res = await surveyDash({ DB: env.DB, id: um[1] || "", csvOnly: !!um[2], form, query: Object.fromEntries(url.searchParams), nowMs: Date.now(), modules: MODULES });
    if (res.redirect) return new Response(null, { status: 303, headers: { location: res.redirect, "cache-control": "no-store" } });
    if (res.csv) return csvRes(res.csv.name, res.csv.body);
    if (!res.html) return json(res.code || 400, { ok: false });
    return html(withWarn(page("Umfragen · Strom &amp; Wärme", res.html, today, null, "q", "Umfragen · freiwillig · ohne Namen", "Antworten tragen nur einen Zufallscode je Umfrage und werden 12 Monate nach Ende gelöscht. Wer ohne Anmeldung antwortet, lässt sich nicht prüfen: Die Zahlen sind ein Stimmungsbild."), chk), res.code || 200);
  }
  if (post) {
    const act = String(form.get("act") || "");
    if (act === "merge") {   /* Build 8: diesen Fehler in einen anderen einordnen */
      const m = await dbErrMerge(env.DB, fm[1], String(form.get("into") || ""), Date.now());
      if (m.err) return json(m.err === "unbekannt" ? 404 : 400, { ok: false, error: m.err });
      return new Response(null, { status: 303, headers: { location: `/fehler/${m.root}`, "cache-control": "no-store" } });
    }
    if (act === "split") {
      const kid = String(form.get("fp") || "");
      if (!(await dbErrSplit(env.DB, kid))) return json(404, { ok: false });
      return new Response(null, { status: 303, headers: { location: `/fehler/${fm[1]}`, "cache-control": "no-store" } });
    }
    if (act === "issue") {   /* Build 24: GitHub-Issue per Klick (Secret GH_TOKEN) */
      const D = await errLoadOne(env.DB, fm[1], today);
      if (!D) return json(404, { ok: false });
      const to = D.redirect || fm[1], g = D.g || (await errLoadOne(env.DB, to, today)).g, back = (t, m) => kvSet(env.DB, "det_msg", { t, m, fp: to }).then(() => new Response(null, { status: 303, headers: { location: `/fehler/${to}`, "cache-control": "no-store" } }));
      const D2 = D.redirect ? await errLoadOne(env.DB, to, today) : D;
      if (g.issue) return back("err", `Für diesen Fehler ist schon Issue #${g.issue} eingetragen.`);
      const res = await ghIssue(env, issueParts(D2));
      if (res.err) return back("err", res.err + " Du kannst das Issue weiter über „GitHub-Issue anlegen (vorausgefüllt)“ erstellen.");
      await dbErrIssue(env.DB, to, res.number);
      return back("ok", `Issue #${res.number} wurde angelegt und beim Fehler eingetragen.`);
    }
    const st = validStatus(form);
    if (!st) return json(400, { ok: false });
    if (!(await dbErrStatus(env.DB, fm[1], st, Date.now()))) return json(404, { ok: false });
    return new Response(null, { status: 303, headers: { location: `/fehler/${fm[1]}`, "cache-control": "no-store" } });
  }
  if (vm) {   /* Build 9 · Release-Bericht je Version */
    const v = decodeURIComponent(vm[1]);
    if (!VER_RE.test(v)) return json(404, { ok: false });
    const R = await versionReport(env.DB, v, today);
    return R ? html(withWarn(page(`${e(v)} · Strom &amp; Wärme`, versionHtml(R), today, R.week, "v", "Release-Bericht · eine Version auf einen Blick", "Installationen aus der Versions-Statistik, Fehlerquote und fehlerfreie Tage aus den Fehlerberichten (nur mit Zustimmung)."), chk)) : html(page("Version · Strom &amp; Wärme", `<div class="c"><div class="empty">Zu ${e(v)} gibt es keine Meldungen.</div></div>`, today, null, ""), 404);
  }
  if (fm && fm[1]) {
    const D = await errLoadOne(env.DB, fm[1], today);
    if (D && D.redirect) return new Response(null, { status: 302, headers: { location: `/fehler/${D.redirect}`, "cache-control": "no-store" } });
    if (D && !D.redirect) { const m = await kvGet(env.DB, "det_msg"); if (m && m.fp === fm[1]) { D.msg = m; await env.DB.prepare("DELETE FROM syskv WHERE k='det_msg'").run().catch(() => {}); } }
    return D ? html(withWarn(page("Fehler · Strom &amp; Wärme", errRenderOne(D, env.GITHUB_REPO), today, (await errLoad(env.DB, today, 7)).week), chk)) : html(page("Fehler · Strom &amp; Wärme", '<div class="c"><div class="empty">Diesen Fehler gibt es nicht (mehr).</div></div>', today), 404);
  }
  if (fm) {
    const q = {}; for (const k of ["tage", "mod", "src", "neu", "alle", "ign", "ver"]) { const v = url.searchParams.get(k); if (v) q[k] = v.slice(0, 40); }
    if (q.ver && !VER_RE.test(q.ver)) delete q.ver;
    const days = [30, 90].includes(+q.tage) ? +q.tage : 7, er = await errLoad(env.DB, today, days, true);
    const det = q.ver ? "" : detHtml(detCompute({ rows: er.rows, dd: er.dd, today }), { canIssue: !!env.GH_TOKEN });   /* Build 24 */
    return html(withWarn(page("Fehler · Strom &amp; Wärme", det + errRender(er, q), today, er.week), chk));
  }
  if (xm) return exportCsv(env.DB, xm[1], today);
  if (url.pathname === "/") {   /* Build 35 · Startseite über alle Projekte */
    const X = await startLoad(env.DB, today, Math.floor(Date.now() / 1000)), wk = (await errLoad(env.DB, today, 7)).week;
    return html(withWarn(page("Start", startHtml(X, wk, DASH), today, null, "h", "Alle Projekte auf einen Blick", "Nur für dich sichtbar (Cloudflare Access)."), chk));
  }
  const r = await loadAndCompute(env.DB, today), er = await errLoad(env.DB, today, 7);
  await snapToday(env.DB, today, r, er.reife.list);   /* Build 10: Tageswert speichern (einmal am Tag reicht, mehrfach schadet nicht) */
  const ex = await build10Data(env.DB, today), sp = await sponsorLoad(env.DB, today);   /* Build 20 */
  return html(withWarn(render(r, env.RETENTION_DAYS || "180", { week: er.week, lag: laggards(er.rows, r.versions), sp, ...ex }), chk));
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.hostname === env.INGEST_HOST) {
      const res = await ingest(req, env, url);
      if (req.method === "POST") {   /* Build 13: zählen, ohne die Antwort aufzuhalten */
        const b = bump(env.DB, S(Date.now()), kindOf(url.pathname, res.status));
        if (ctx && ctx.waitUntil) ctx.waitUntil(b); else await b;
      }
      return res;
    }
    if (url.hostname === env.DASH_HOST) {
      const res = await dashboard(req, env, url), th = themeOf(req);
      if (!th || !(res.headers.get("content-type") || "").startsWith("text/html")) return res;
      return new Response((await res.text()).replace('<html lang="de">', `<html lang="de" data-theme="${th}">`), { status: res.status, headers: res.headers });
    }
    return json(404, { ok: false });
  },
  async scheduled(_ev, env, ctx) {
    ctx.waitUntil((async () => {
      const t0 = Date.now(), today = S(t0);
      let snap = false, msg = "";
      try { const r = await loadAndCompute(env.DB, today), er = await errLoad(env.DB, today, 7); snap = await snapToday(env.DB, today, r, er.reife.list); } catch (x) { msg = "Tageswert: " + String((x && x.message) || x).slice(0, 80); }
      try { await Promise.all([dbCleanup(env.DB, +(env.RETENTION_DAYS || 180), Date.now()), dbErrCleanup(env.DB, Date.now()), serverCleanup(env.DB, Date.now()), appCleanup(env.DB, Date.now()), dbLogCleanup(env.DB, Date.now()), snapCleanup(env.DB, Date.now()), sysCleanup(env.DB, Date.now()), surveyCleanup(env.DB, Date.now()), ticketCleanup(env.DB, Date.now()), rangCleanup(env.DB, Date.now())]); }
      catch (x) { msg = (msg ? msg + " · " : "") + "Aufräumen: " + String((x && x.message) || x).slice(0, 80); }
      try { const u = await updAuto({ DB: env.DB, env, cur: DASH }); if (u !== "aus" && u !== "nichts Neues") msg = (msg ? msg + " · " : "") + "Auto-Update: " + u; } catch (x) { msg = (msg ? msg + " · " : "") + "Auto-Update: " + String((x && x.message) || x).slice(0, 80); }
      /* Build 13: letzten Lauf merken (Reiter System) */
      await saveCron(env.DB, { day: today, time: new Date(t0).toISOString().slice(11, 19), ms: Date.now() - t0, ok: !msg, msg, snap });
    })());
  },
};
