// Statistik Build 15: komplettes Fehlerprotokoll je Nutzer.
// Genau eine Datei pro Kennung (neue ersetzt alte), höchstens einmal am Tag, 30 Tage aufbewahrt, nur von Installationen, die schon
// Fehlerberichte gesendet haben (Zustimmung) und das Protokoll eigens eingeschaltet haben. Der Worker prüft jedes Feld noch einmal,
// bereinigt Adressen und Entitäten ein zweites Mal und zeigt alles im Dashboard nur als Text an (nie als HTML).
import { vcmp } from "./fehler.js";

export const LOG_SCHEMA = 1;
export const LOG_MAX_BODY = 200 * 1024;     // höchstens 200 KB je Datei
export const LOG_MAX_ENTRIES = 200;
export const LOG_KEEP_DAYS = 30;
export const LOG_MAX_ROWS = 5000;            // Schutz vor Überfüllung: mehr Dateien gleichzeitig nimmt der Worker nicht an
const dayMs = 86400000;
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const VER_RE = /^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?(?:[bn](\d{1,3}))?$/;   /* Build 18: auch next-Versionen (n) */
const HA_RE = /^\d{4}\.\d{1,2}(?:\.\d{1,2})?(?:b\d{1,3}|\.dev\d{0,12})?$/;
const T_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const CHAIN_RE = /^[\w-][\w./-]{0,79}(?::\d{1,6})?(?: [A-Za-z_]\w{0,60})?$/;
const SRC = ["backend", "befehl", "oberflaeche"];
const DOM = "sensor|binary_sensor|switch|light|climate|cover|fan|input_boolean|input_number|input_select|input_text|input_datetime|number|select|button|lock|media_player|person|device_tracker|zone|weather|sun|automation|script|scene|group|timer|counter|water_heater|humidifier|vacuum|camera|alarm_control_panel|notify|update|event|todo|calendar|image|text|valve|siren";
const channelOf = (v) => (/[bn]\d+$/.test(v || "") ? "beta" : "stable");
const ENT_RE = new RegExp(`\\b(${DOM})\\.[\\p{L}\\p{N}_]+`, "giu");
/** Zweite Bereinigung auf dem Server: Adressen, Kennungen, Entitäten, Pfade, Schlüssel – falls die Integration etwas übersieht. */
export const cleanLine = (s, max) => String(s).replace(/[\u0000-\u001f\u007f]/g, " ")
  .replace(/https?:\/\/\S+|wss?:\/\/\S+|\b[\w.+-]+@[\w-]+\.[\w.-]+\b|\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/gi, "<adresse>")
  .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b[0-9a-f]{20,}\b/gi, "<id>")
  .replace(/\b(?:eyJ[\w-]{10,}|[A-Za-z0-9_-]{32,})\b/g, "<schluessel>")
  .replace(ENT_RE, "$1.*").replace(/(?:[A-Za-z]:)?(?:[\\/][\w.\-]+){2,}[\\/]?/g, "<pfad>").slice(0, max);

/** Datei prüfen und neu zusammenbauen. Gibt nur Bekanntes weiter; bei jedem Zweifel null. */
export function validLog(d) {
  if (!d || typeof d !== "object" || Array.isArray(d) || d.schema !== LOG_SCHEMA) return null;
  const { id, day, version, channel, ha, entries } = d;
  if (typeof id !== "string" || !ID_RE.test(id) || typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  if (typeof version !== "string" || !VER_RE.test(version) || channel !== channelOf(version)) return null;
  if (ha != null && ha !== "" && (typeof ha !== "string" || !HA_RE.test(ha))) return null;
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > LOG_MAX_ENTRIES) return null;
  const mods = d.mods == null ? [] : d.mods;
  if (!Array.isArray(mods) || mods.length > 30 || mods.some((m) => typeof m !== "string" || !/^[a-z]{2}$/.test(m))) return null;
  const out = [];
  for (const x of entries) {
    if (!x || typeof x !== "object") return null;
    const { t, fp, src, mod, kind, where, msg } = x, n = x.n ?? 1;
    if (typeof t !== "string" || !T_RE.test(t) || typeof fp !== "string" || !/^[0-9a-f]{12}$/.test(fp) || !SRC.includes(src)) return null;
    if (typeof mod !== "string" || !/^[\wÄÖÜäöüß .&-]{1,30}$/.test(mod) || typeof kind !== "string" || !/^[\w.\- ]{1,60}$/.test(kind)) return null;
    if (typeof where !== "string" || where.length > 120 || typeof msg !== "string" || msg.length > 400 || !Number.isInteger(n) || n < 1 || n > 1e6) return null;
    let chain, ctx;
    if (x.chain != null) { if (!Array.isArray(x.chain) || x.chain.length > 3 || x.chain.some((c) => typeof c !== "string" || !CHAIN_RE.test(c) || c.includes(".."))) return null; chain = x.chain; }
    if (x.ctx != null) { if (!Array.isArray(x.ctx) || x.ctx.length > 3 || x.ctx.some((c) => typeof c !== "string" || c.length > 300)) return null; ctx = x.ctx.map((c) => cleanLine(c, 200)); }
    out.push({ t, fp, src, mod, kind, where: cleanLine(where, 120), msg: cleanLine(msg, 200), n, ...(chain ? { chain } : {}), ...(ctx && ctx.length ? { ctx } : {}) });
  }
  return { id, day, version, channel, ha: ha || "", mods: [...new Set(mods)].sort(), entries: out };
}

/** Kennzahlen der Datei (für die Liste, ohne die ganze Datei zu laden): je Fehler-Fingerabdruck die Anzahl. */
export function fpCounts(entries) {
  const m = new Map();
  for (const x of entries) m.set(x.fp, (m.get(x.fp) || 0) + x.n);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([fp, n]) => ({ fp, n }));
}

/** Datei ablegen: eine je Kennung. Ergebnis: ok · unbekannt (noch kein Bericht) · schon_da (heute schon erhalten) · voll · falscher_tag · migration */
export async function dbLogPut(DB, p, nowMs) {
  const today = S(nowMs);
  if (p.day !== today && p.day !== S(nowMs - dayMs) && p.day !== S(nowMs + dayMs)) return "falscher_tag";   // Zeitzone: ein Tag Toleranz
  try {
    const known = await DB.prepare("SELECT rid FROM err_reporters WHERE rid=?").bind(p.id).first();
    if (!known) return "unbekannt";   // nur Installationen, die Fehlerberichte senden – eine fremde Kennung kann nichts ablegen
    const old = await DB.prepare("SELECT day FROM err_logs WHERE rid=?").bind(p.id).first();
    if (old && old.day === today) return "schon_da";
    if (!old) { const c = await DB.prepare("SELECT COUNT(*) n FROM err_logs").first(); if (c && c.n >= LOG_MAX_ROWS) return "voll"; }
    const data = JSON.stringify({ schema: LOG_SCHEMA, day: p.day, version: p.version, channel: p.channel, ha: p.ha, mods: p.mods, entries: p.entries });
    const n = p.entries.reduce((a, x) => a + x.n, 0);
    await DB.prepare("INSERT INTO err_logs(rid, day, ts, version, channel, ha, n, size, fps, data) VALUES(?,?,?,?,?,?,?,?,?,?) " +
      "ON CONFLICT(rid) DO UPDATE SET day=excluded.day, ts=excluded.ts, version=excluded.version, channel=excluded.channel, ha=excluded.ha, n=excluded.n, size=excluded.size, fps=excluded.fps, data=excluded.data")
      .bind(p.id, today, Math.floor(nowMs / 1000), p.version, p.channel, p.ha, n, data.length, JSON.stringify(fpCounts(p.entries)), data).run();
    return "ok";
  } catch { return "migration"; }   // Tabelle fehlt (migrate-build15.sql noch nicht ausgeführt)
}
export async function dbLogForget(DB, rid) {
  try { await DB.prepare("DELETE FROM err_logs WHERE rid=?").bind(rid).run(); } catch { /* vor Build 15 */ }
}
export async function dbLogCleanup(DB, todayMs) {
  try { await DB.prepare("DELETE FROM err_logs WHERE day<?").bind(S(todayMs - LOG_KEEP_DAYS * dayMs)).run(); } catch { /* vor Build 15 */ }
}

// ---------------------------------------------------------------- Dashboard
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const nf = (n) => String(n ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const short = (rid) => String(rid).slice(0, 13);   // „xxxxxxxx-xxxx“ – genug zum Wiederfinden, nicht die ganze Kennung
export const LOG_CSS = `.pr td.m{font-family:ui-monospace,Menlo,monospace;font-size:.82rem}.pre{background:var(--pre);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-family:ui-monospace,Menlo,monospace;font-size:.8rem;white-space:pre-wrap;word-break:break-word;margin:6px 0}.pre .t{color:var(--mut)}.pre .c{color:var(--mut);display:block;padding-left:14px}.tg{border-radius:99px;padding:1px 9px;font-size:.74rem;font-weight:700;border:1px solid var(--line)}.tg.neu{color:var(--amb);border-color:var(--amb)}.tg.ok{color:var(--acc);border-color:var(--acc)}.tg.again{color:var(--red);border-color:var(--red)}`;

/** Liste: Dateien (neueste zuerst) und – über alle Dateien – gleiche Fehler zusammengefasst („betrifft N Nutzer mit Protokoll“). */
export async function logList(DB, todayStr, limit = 200) {
  let rows;
  try { rows = (await DB.prepare("SELECT rid, day, ts, version, channel, ha, n, size, fps FROM err_logs ORDER BY ts DESC LIMIT ?").bind(limit).all()).results; } catch { return null; }
  const groups = new Map();
  for (const r of rows) {
    let f = []; try { f = JSON.parse(r.fps || "[]"); } catch { /* alte Zeile */ }
    for (const x of f) { const g = groups.get(x.fp) || { fp: x.fp, users: 0, n: 0 }; g.users++; g.n += x.n; groups.set(x.fp, g); }
  }
  const top = [...groups.values()].sort((a, b) => b.users - a.users || b.n - a.n).slice(0, 25);
  let info = new Map();
  if (top.length) {
    try {
      const q = (await DB.prepare(`SELECT fp, kind, msg, mod, status, fixed_in FROM err_groups WHERE fp IN (${top.map(() => "?").join(",")})`).bind(...top.map((g) => g.fp)).all()).results;
      info = new Map(q.map((x) => [x.fp, x]));
    } catch { /* ohne Fehler-Statistik */ }
  }
  return { rows, top: top.map((g) => ({ ...g, ...(info.get(g.fp) || {}) })), today: todayStr };
}
export function logListHtml(L) {
  if (!L) return `<div class="c"><div class="empty">Die Tabelle für Protokolle fehlt noch. Einmal ausführen: <code>npx wrangler d1 execute stats --remote --file=migrate-build15.sql</code></div></div>`;
  const head = `<div class="c"><h2>Fehlerprotokolle der Nutzer</h2><div class="mut">Eine Datei je Kennung, höchstens einmal am Tag, nach ${LOG_KEEP_DAYS} Tagen gelöscht. ${nf(L.rows.length)} Dateien.</div></div>`;
  if (!L.rows.length) return head + `<div class="c"><div class="empty">Noch kein Protokoll eingegangen. Sie kommen von Installationen, die Fehlerberichte und das vollständige Protokoll eingeschaltet haben.</div></div>`;
  const grp = L.top.length ? `<div class="c"><h2>Gleiche Fehler in den Protokollen</h2><table class="pr"><tr><th>Fehler</th><th>Modul</th><th>Nutzer</th><th>Treffer</th><th>Stand</th></tr>${L.top.map((g) =>
    `<tr><td><a href="/fehler/${e(g.fp)}">${e(g.kind || g.fp)}: ${e(g.msg || "")}</a></td><td>${e(g.mod || "")}</td><td>${nf(g.users)}</td><td>${nf(g.n)}</td><td>${e(g.status === "behoben" ? `behoben in ${g.fixed_in || "?"}` : g.status || "")}</td></tr>`).join("")}</table></div>` : "";
  const tbl = `<div class="c"><h2>Dateien</h2><table class="pr"><tr><th>Kennung</th><th>Version</th><th>Tag</th><th>Fehler</th><th>Größe</th><th></th></tr>${L.rows.map((r) =>
    `<tr><td class="m">${e(short(r.rid))}…</td><td>${e(r.version)}</td><td>${e(r.day)}</td><td>${nf(r.n)}</td><td>${nf(Math.ceil(r.size / 1024))} KB</td><td><a href="/protokolle/${e(short(r.rid))}">Öffnen</a> · <a href="/protokolle/${e(short(r.rid))}.json">Herunterladen</a></td></tr>`).join("")}</table></div>`;
  return head + grp + tbl;
}

export async function logLoadOne(DB, key) {
  let r;
  try { r = await DB.prepare("SELECT rid, day, version, channel, ha, n, size, data FROM err_logs WHERE rid LIKE ? ORDER BY ts DESC LIMIT 1").bind(key + "%").first(); } catch { return null; }
  if (!r) return null;
  let d = null; try { d = JSON.parse(r.data); } catch { return null; }
  let st = new Map();
  try {
    const fps = [...new Set(d.entries.map((x) => x.fp))].slice(0, 100);
    if (fps.length) st = new Map((await DB.prepare(`SELECT fp, status, fixed_in FROM err_groups WHERE fp IN (${fps.map(() => "?").join(",")})`).bind(...fps).all()).results.map((x) => [x.fp, x]));
  } catch { /* ohne Fehler-Statistik */ }
  return { r, d, st };
}
/** Ein Protokoll als Text. Alles wird maskiert; die Datei selbst wird nie als HTML ausgeliefert. */
export function logHtml(X) {
  const { r, d, st } = X;
  const tag = (x) => { const g = st.get(x.fp); if (!g) return `<span class="tg neu">neu</span>`; if (g.status === "behoben" && g.fixed_in) return vcmp(r.version, g.fixed_in) >= 0 ? `<span class="tg again">wieder da (behoben in ${e(g.fixed_in)})</span>` : `<span class="tg ok">behoben in ${e(g.fixed_in)}</span>`; return `<span class="tg">${e(g.status || "offen")}</span>`; };
  const lines = d.entries.map((x) => `<div class="pre"><span class="t">${e(x.t.replace("T", " "))}</span> · ${e(x.mod)} · ${e(x.kind)}${x.n > 1 ? ` · ${x.n}×` : ""} ${tag(x)} <a href="/fehler/${e(x.fp)}">${e(x.fp)}</a><br>${e(x.msg)}${x.where ? `<br><span class="t">${e(x.where)}</span>` : ""}${x.chain ? `<br><span class="t">${x.chain.map((c, i) => `${i ? "← " : ""}${e(c)}`).join("<br>")}</span>` : ""}${(x.ctx || []).map((c) => `<span class="c">davor: ${e(c)}</span>`).join("")}</div>`).join("");
  return `<div class="c"><div class="flt"><a href="/protokolle">← Protokolle</a><a href="/protokolle/${e(short(r.rid))}.json">Herunterladen (.json)</a></div><h2>Protokoll ${e(short(r.rid))}…</h2>
    <div class="mut">Version ${e(r.version)}${r.ha ? ` · Home Assistant ${e(r.ha)}` : ""} · Tag ${e(r.day)} · ${nf(r.n)} Fehler in ${nf(d.entries.length)} Zeilen · Module: ${e((d.mods || []).join(", ") || "–")}</div>${lines}</div>`;
}
