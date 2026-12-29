// Build 21: Update per Klick – der Worker aktualisiert sich über eine GitHub Action, ohne Terminal.
//
//   Eingang (stats.…):   POST /v1/update/heads   · Stand der Quellen (Build, Commit); jedes Repository meldet nur seine
//                        POST /v1/update/status  · Fortschritt eines Laufs (Schritte, Ergebnis, Versions-IDs)
//                        nur mit „Authorization: Bearer <RELEASE_TOKEN>“ (GitHub Action des Repos)
//   Dashboard (dash.…):  /update – nur hinter Cloudflare Access (Prüfung in worker.js)
//
// Ablauf: Knopf im Dashboard → Worker startet worker-update.yml per workflow_dispatch (Secret GH_TOKEN)
// → die Action testet, setzt eine Rückspul-Marke der Datenbank, spielt Migrationen ein, veröffentlicht, prüft /health
// und meldet jeden Schritt hierher zurück. Der Worker selbst kennt keinen Cloudflare-Schlüssel.
// Auto-Update: standardmäßig AUS. Wenn eingeschaltet, prüft der nächtliche Cron (scheduled), ob die gewählte Quelle neuer ist,
// und startet dann einen Lauf – immer mit Tests, Sicherung und Zurückrollen, pro Commit nur ein Versuch.

import { kvGet, kvSet, tokenOk, ghDispatch } from "./release.js";

export const UPD_MAX_BODY = 32 * 1024;
/** Build 36: „zentrale“ = eigenes Repository (Zweig main), „next“ = bisheriger Weg über ha-fenster-heizung, nur für den Übergang. */
export const SOURCES = ["zentrale", "next"];
const QN = { zentrale: "Zentrale", next: "next (alt)" };
/** Startet die Action im Repository, zu dem die Quelle gehört. */
const los = (env, src, inputs, fetcher) => (src === "zentrale"
  ? ghDispatch(env, "update.yml", inputs, fetcher, env.ZENTRALE_REPO || "Maddog3010/maddog3010-zentrale")
  : ghDispatch(env, "worker-update.yml", inputs, fetcher));
const RUNS_KEEP = 12;
const STALE_MS = 45 * 60 * 1000;   // ohne Rückmeldung länger als das gilt ein Lauf als abgelaufen
const KEY_RE = /^[0-9a-f]{12}$/;
const SHA_RE = /^[0-9a-f]{7,40}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MARK_RE = /^[0-9a-f-]{20,120}$/;
const MIG_RE = /^migrate-build\d{1,3}\.sql$/;
const STEPS = [["tests", "Tests laufen lassen"], ["backup", "Datenbank sichern"], ["migrate", "Migrationen einspielen"], ["deploy", "Worker veröffentlichen"], ["health", "Health prüfen, Build vergleichen"]];
const STEP_IDS = STEPS.map((s) => s[0]);
const SSTATE = ["wartet", "läuft", "ok", "fehler", "übersprungen"];
const ACTIVE = ["gestartet", "läuft"];
const END = ["fertig", "fehler", "zurückgerollt"];
const DEFAULT_CFG = { src: "zentrale", tests: true, backup: true, rollback: true, auto: false, auto_src: "zentrale" };
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const str = (x, n) => String(x ?? "").slice(0, n);
const int = (x, max) => { const n = Number(x); return Number.isInteger(n) && n >= 0 && n <= max ? n : 0; };
const ghUrl = (x) => (/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/[\w/?.=&#-]+$/.test(String(x || "")) ? String(x).slice(0, 300) : "");
const rndKey = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join("");
const iso = (ms) => new Date(ms).toISOString();

// ---------------------------------------------------------------- Prüfung der Meldungen
export function validHeads(d) {
  if (!d || typeof d !== "object" || d.v !== 1 || !d.heads || typeof d.heads !== "object") return null;
  const out = {};
  for (const s of SOURCES) {
    const h = d.heads[s];
    if (!h) continue;
    if (typeof h !== "object" || !SHA_RE.test(String(h.sha || ""))) return null;
    out[s] = { sha: String(h.sha).slice(0, 40), build: int(h.build, 9999), patch: int(h.patch, 99), subject: str(h.subject, 160), date: str(h.date, 10) };
  }
  return Object.keys(out).length ? out : null;
}

export function validRunStatus(d) {
  if (!d || typeof d !== "object" || d.v !== 1 || !KEY_RE.test(String(d.key || ""))) return null;
  const steps = {}, notes = {};
  for (const id of STEP_IDS) {
    if (d.steps && SSTATE.includes(d.steps[id])) steps[id] = d.steps[id];
    if (d.notes && typeof d.notes[id] === "string") notes[id] = str(d.notes[id], 200);
  }
  const st = String(d.status || "");
  const r = { key: d.key, steps, notes };
  if (ACTIVE.includes(st) || END.includes(st)) r.status = st;
  if (UUID_RE.test(String(d.version_id || ""))) r.version_id = d.version_id;
  if (UUID_RE.test(String(d.prev_version || ""))) r.prev_version = d.prev_version;
  if (MARK_RE.test(String(d.mark || ""))) r.mark = d.mark;
  if (d.build !== undefined) { r.build = int(d.build, 9999); r.patch = int(d.patch, 99); }
  if (typeof d.error === "string") r.error = str(d.error, 2000);
  if (typeof d.log === "string") r.log = str(d.log, 4000);
  if (typeof d.tests === "string") r.tests = str(d.tests, 120);
  if (Array.isArray(d.migs)) r.migs = d.migs.filter((x) => MIG_RE.test(String(x))).slice(0, 20);
  if (d.run !== undefined) r.run = ghUrl(d.run);
  return r;
}

const blankSteps = (o) => Object.fromEntries(STEPS.map(([id]) => [id, (id === "tests" && !o.tests) || (id === "backup" && !o.backup) ? "übersprungen" : "wartet"]));

export async function updIngest(DB, env, req, path, d, nowMs) {
  if (!tokenOk(req, env)) return { code: 401, body: { ok: false } };
  if (path === "/v1/update/heads") {
    const h = validHeads(d);
    if (!h) return { code: 400, body: { ok: false } };
    const alt = (await kvGet(DB, "upd_heads")) || {};
    await kvSet(DB, "upd_heads", { ...Object.fromEntries(SOURCES.filter((s) => alt[s]).map((s) => [s, alt[s]])), ...h, got: iso(nowMs) });
    return { code: 200, body: { ok: true } };
  }
  const r = validRunStatus(d);
  if (!r) return { code: 400, body: { ok: false } };
  const runs = (await kvGet(DB, "upd_runs")) || [];
  let i = runs.findIndex((x) => x.key === r.key);
  if (i < 0) { runs.unshift({ key: r.key, at: iso(nowMs), mode: "update", source: "", opts: {}, status: "gestartet", steps: blankSteps({ tests: true, backup: true }) }); i = 0; }
  const { steps, notes, ...rest } = r, row = runs[i];
  Object.assign(row, rest, { steps: { ...row.steps, ...steps }, notes: { ...(row.notes || {}), ...notes } });
  if (END.includes(row.status)) {
    row.done = iso(nowMs);
    const t = row.mode === "rollback" && row.status === "fertig" && row.of ? runs.find((x) => x.key === row.of) : null;
    if (t) t.status = "zurückgerollt";   // der Lauf, der zurückgerollt wurde, bekommt keinen zweiten „Zurückrollen“-Knopf
  }
  else if (row.status === "gestartet" && Object.values(row.steps).some((s) => s === "läuft" || s === "ok")) row.status = "läuft";
  await kvSet(DB, "upd_runs", runs.slice(0, RUNS_KEEP));
  return { code: 200, body: { ok: true } };
}

// ---------------------------------------------------------------- Einstellungen, Stand
const cfgOf = (c) => {   // früher gewählte Quellen (main, beta) gibt es nicht mehr; ein Auto-Update darauf wird abgeschaltet statt umgebogen
  const x = { ...DEFAULT_CFG, ...(c || {}) };
  if (!SOURCES.includes(x.src)) x.src = DEFAULT_CFG.src;
  if (!SOURCES.includes(x.auto_src)) { x.auto_src = DEFAULT_CFG.auto_src; x.auto = false; }
  return x;
};
const newer = (h, cur) => (h.build - cur.build) || ((h.patch || 0) - (cur.patch || 0));
const busy = (runs, nowMs) => runs.find((r) => ACTIVE.includes(r.status) && nowMs - Date.parse(r.at) < STALE_MS);

async function startRun(DB, env, { mode, source, opts, auto, versionId, head, of, nowMs, fetcher }) {
  const runs = (await kvGet(DB, "upd_runs")) || [];
  const key = rndKey();
  const row = { key, at: iso(nowMs), mode, source, auto: !!auto, opts, status: "gestartet", steps: mode === "rollback" ? { ...blankSteps({}), tests: "übersprungen", backup: "übersprungen", migrate: "übersprungen" } : blankSteps(opts), notes: {} };
  if (of) row.of = of;
  if (head) { row.build = head.build; row.patch = head.patch; row.sha = head.sha; }
  runs.unshift(row);
  await kvSet(DB, "upd_runs", runs.slice(0, RUNS_KEEP));
  const inputs = { mode, source, key, tests: String(!!opts.tests), backup: String(!!opts.backup), autorollback: String(!!opts.rollback), version_id: versionId || "", auto: String(!!auto) };
  const err = await los(env, source, inputs, fetcher);
  if (err) {
    const rs = (await kvGet(DB, "upd_runs")) || [], i = rs.findIndex((x) => x.key === key);
    if (i >= 0) { rs[i].status = "fehler"; rs[i].error = err; rs[i].done = iso(nowMs); await kvSet(DB, "upd_runs", rs); }
  }
  return err;
}

/** Nächtlich aus scheduled(): nur wenn Auto-Update eingeschaltet ist und die Quelle neuer ist als der laufende Worker. */
export async function updAuto({ DB, env, cur, nowMs = Date.now(), fetcher = fetch }) {
  const cfg = cfgOf(await kvGet(DB, "upd_cfg"));
  if (cfg.auto !== true || !SOURCES.includes(cfg.auto_src)) return "aus";
  const heads = await kvGet(DB, "upd_heads"), h = heads && heads[cfg.auto_src];
  if (!h || newer(h, cur) <= 0) return "nichts Neues";
  const last = await kvGet(DB, "upd_auto");
  if (last && last.sha === h.sha) return "dieser Stand wurde schon versucht";   // nie zweimal denselben Stand: kein Dauerschleifen-Risiko
  if (busy((await kvGet(DB, "upd_runs")) || [], nowMs)) return "es läuft schon ein Update";
  await kvSet(DB, "upd_auto", { sha: h.sha, at: iso(nowMs) });
  const err = await startRun(DB, env, { mode: "update", source: cfg.auto_src, opts: { tests: true, backup: true, rollback: true }, auto: true, head: h, nowMs, fetcher });
  return err ? "Start fehlgeschlagen: " + err : "gestartet";
}

// ---------------------------------------------------------------- Dashboard
export async function updDash({ DB, env, form, query = {}, cur, nowMs = Date.now(), fetcher = fetch }) {
  const cfg = cfgOf(await kvGet(DB, "upd_cfg"));
  const heads = (await kvGet(DB, "upd_heads")) || {};
  if (form) {
    const act = String(form.get("act") || "");
    const msg = async (t, m) => { await kvSet(DB, "upd_msg", { t, m }); return { redirect: "/update" }; };
    const pick = (k, dflt) => (SOURCES.includes(String(form.get(k))) ? String(form.get(k)) : dflt);
    if (act === "check") {
      const fr = [];
      for (const s of SOURCES) { const x = await los(env, s, { mode: "heads", source: "main", key: "", tests: "false", backup: "false", autorollback: "false", version_id: "", auto: "false" }, fetcher); if (x) fr.push(`${QN[s]}: ${x}`); }
      const err = fr.join(" · ");
      return msg(err ? "err" : "ok", err || "Stand wird neu eingelesen – in etwa einer Minute neu laden.");
    }
    if (act === "rollback") {
      const runs = (await kvGet(DB, "upd_runs")) || [], r = runs.find((x) => x.key === String(form.get("key") || ""));
      if (!r || !UUID_RE.test(String(r.prev_version || "")) || r.status !== "fertig") return msg("err", "Dafür gibt es keine frühere Version zum Zurückrollen.");
      if (busy(runs, nowMs)) return msg("err", "Es läuft gerade ein Update – bitte warten.");
      const err = await startRun(DB, env, { mode: "rollback", source: r.source, opts: { tests: false, backup: false, rollback: false }, versionId: r.prev_version, of: r.key, nowMs, fetcher });
      return msg(err ? "err" : "ok", err || "Zurückrollen gestartet. Der Fortschritt erscheint unten.");
    }
    const src = pick("src", cfg.src);
    const next = { ...cfg, src, tests: form.has("tests"), backup: form.has("backup"), rollback: form.has("rollback"), auto: form.has("auto"), auto_src: pick("auto_src", cfg.auto_src) };
    await kvSet(DB, "upd_cfg", next);
    if (act === "ask") return { redirect: `/update?frage=${src}` };
    if (act === "start") {
      const runs = (await kvGet(DB, "upd_runs")) || [];
      if (busy(runs, nowMs)) return msg("err", "Es läuft schon ein Update – bitte warten, bis es fertig ist.");
      const err = await startRun(DB, env, { mode: "update", source: src, opts: { tests: next.tests, backup: next.backup, rollback: next.rollback }, head: heads[src], nowMs, fetcher });
      return msg(err ? "err" : "ok", err || `Update von ${QN[src]} gestartet. Der Fortschritt erscheint hier (meist nach 2–4 Minuten fertig).`);
    }
    return msg("ok", "Einstellungen gespeichert.");
  }
  const runs = (await kvGet(DB, "upd_runs")) || [];
  const msg = await kvGet(DB, "upd_msg");
  if (msg) await DB.prepare("DELETE FROM syskv WHERE k='upd_msg'").run().catch(() => {});
  const frage = SOURCES.includes(query.frage) ? query.frage : "";
  const live = busy(runs, nowMs);
  return { html: updHtml({ heads, runs, cfg, msg, env, cur, nowMs, frage }), refresh: !!live };
}

// ---------------------------------------------------------------- Ansicht
const dt = (s) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}. ${s.slice(11, 16)}` : "–");
const bld = (b, p) => (b ? `Build ${b}${p ? "." + p : ""}` : "–");
const dur = (r) => { if (!r.done) return "–"; const s = Math.round((Date.parse(r.done) - Date.parse(r.at)) / 1000); return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`; };
const REL = (n) => (n > 0 ? "neuer" : n < 0 ? "älter" : "gleicher Stand");
const statusTag = (r, nowMs) => {
  if (ACTIVE.includes(r.status) && nowMs - Date.parse(r.at) >= STALE_MS) return '<span class="tg" style="background:var(--abg);color:var(--atx)">keine Rückmeldung</span>';
  const m = { gestartet: ["läuft", "var(--bbg)", "var(--btx)"], läuft: ["läuft", "var(--bbg)", "var(--btx)"], fertig: ["erfolgreich", "color-mix(in srgb,#34d399 22%,transparent)", "#34d399"],
    fehler: ["fehlgeschlagen", "var(--rbg)", "var(--rtx)"], zurückgerollt: ["zurückgerollt", "var(--abg)", "var(--atx)"] }[r.status] || [e(r.status), "var(--line)", "var(--mut)"];
  return `<span class="tg" style="background:${m[1]};color:${m[2]}">${m[0]}</span>`;
};

function stepsHtml(run) {
  const st = run ? run.steps : blankSteps({ tests: true, backup: true });
  return `<div class="stp">${STEPS.map(([id, t], i) => {
    const s = st[id] || "wartet", cls = s === "ok" ? "ok" : s === "läuft" ? "run" : s === "fehler" ? "bad" : "", sym = s === "ok" ? "✓" : s === "fehler" ? "✕" : s === "übersprungen" ? "–" : i + 1;
    const note = (run && run.notes && run.notes[id]) || (s === "übersprungen" ? "ausgeschaltet" : "");
    return `<div class="${cls}"><i>${sym}</i>${t}<small>${e(note)}</small></div>`;
  }).join("")}</div>`;
}

function histRow(r, canRollback, nowMs) {
  const what = r.mode === "rollback" ? "Zurückrollen" : bld(r.build, r.patch);
  const links = r.run ? ` · <a href="${e(r.run)}" target="_blank" rel="noopener">Lauf</a>` : "";
  const btn = canRollback ? `<form method="post"><input type="hidden" name="key" value="${e(r.key)}"><button name="act" value="rollback" class="btnl">Zurückrollen</button></form>` : "";
  const more = [r.error ? `<pre class="rerr">${e(r.error)}</pre>` : "", r.tests ? `<small>Tests: ${e(r.tests)}</small> ` : "", r.migs && r.migs.length ? `<small>Migrationen: ${r.migs.map(e).join(", ")}</small> ` : "",
    r.mark ? `<small>Rückspul-Marke: <code>${e(r.mark)}</code> (Cloudflare Time Travel)</small>` : "", r.error && r.log ? `<details><summary>Protokollauszug</summary><pre>${e(r.log)}</pre></details>` : ""].filter(Boolean).join("");
  const err = more ? `<tr><td></td><td colspan="5">${more}</td></tr>` : "";
  return `<tr><td>${dt(r.at)}</td><td>${what}</td><td>${e(QN[r.source] || r.source || "–")}${r.auto ? " · automatisch" : ""}${links}</td><td>${dur(r)}</td><td>${statusTag(r, nowMs)}</td><td>${btn}</td></tr>${err}`;
}

export function updHtml({ heads, runs, cfg, msg, env = {}, cur, nowMs, frage }) {
  const warn = [];
  if (!env.GH_TOKEN) warn.push("Secret <code>GH_TOKEN</code> fehlt im Worker – das Update kann GitHub nicht starten.");
  if (!env.RELEASE_TOKEN) warn.push("Secret <code>RELEASE_TOKEN</code> fehlt im Worker – GitHub kann keinen Fortschritt zurückmelden.");
  const top = `${msg ? `<div class="rm ${msg.t === "err" ? "bad" : ""}">${e(msg.m)}</div>` : ""}${warn.map((w) => `<div class="rm bad">${w}</div>`).join("")}`;
  const sel = heads[cfg.src], last = runs.find((r) => r.mode === "update" && r.status === "fertig"), cur1 = runs.find((r) => ACTIVE.includes(r.status)) || runs[0];
  const kpi = (t, n, s) => `<div class="c"><div class="t">${t}</div><div class="n">${n}</div><div class="s">${s}</div></div>`;
  const rel = sel ? newer(sel, cur) : 0;
  const k = `<div class="k">${kpi("Läuft jetzt", bld(cur.build, cur.patch), `Stand ${e(cur.date)} · Version aus „/health“`)}
    ${kpi(`Neu in ${QN[cfg.src]}`, sel ? `<span style="color:var(--ua)">${bld(sel.build, sel.patch)}</span>` : "–", sel ? `${REL(rel)} · ${e(sel.sha.slice(0, 7))} · ${e(sel.subject)}` : "Stand noch nicht angekommen")}
    ${kpi("Letztes Update", last ? dt(last.done || last.at) : "–", last ? `${bld(last.build, last.patch)} · ${dur(last)}` : "noch keines über das Dashboard")}
    ${kpi("Auto-Update", cfg.auto ? `<span style="color:var(--ua)">an</span>` : "aus", cfg.auto ? `nachts · Quelle ${QN[cfg.auto_src]}` : "nur auf Wunsch einschaltbar")}</div>`;
  const pill = (s) => { const h = heads[s]; return `<label><input type="radio" name="src" value="${s}"${cfg.src === s ? " checked" : ""}><span>${QN[s]} · ${h ? `${bld(h.build, h.patch)} <em>${REL(newer(h, cur))}</em>` : "Stand unbekannt"}</span></label>`; };
  const opt = (n, on, t, sm) => `<label class="opt"><div>${t}<small>${sm}</small></div><input type="checkbox" class="sw" name="${n}"${on ? " checked" : ""}></label>`;
  const ask = frage ? (() => {
    const h = heads[frage], older = h && newer(h, cur) < 0;
    return `<div class="c ask"><h2>Wirklich aktualisieren?</h2><div class="u">Von <b>${bld(cur.build, cur.patch)}</b> auf <b>${h ? bld(h.build, h.patch) : e(frage)}</b> (Quelle ${QN[frage]}${h ? ` · ${e(h.sha.slice(0, 7))}` : ""}).
      ${older ? "<br><b>Achtung:</b> Das ist ein älterer Stand als der laufende (Zurückstufen). " : ""}Der Worker ist dabei kurz nicht erreichbar, wenn etwas schiefgeht, wird bis zur vorigen Version zurückgerollt.</div>
      <form method="post"><input type="hidden" name="src" value="${e(frage)}">${cfg.tests ? '<input type="hidden" name="tests" value="1">' : ""}${cfg.backup ? '<input type="hidden" name="backup" value="1">' : ""}${cfg.rollback ? '<input type="hidden" name="rollback" value="1">' : ""}${cfg.auto ? '<input type="hidden" name="auto" value="1">' : ""}<input type="hidden" name="auto_src" value="${e(cfg.auto_src)}">
      <div class="rb"><button name="act" value="start" class="bigb">Ja, jetzt aktualisieren</button><a class="lnk2" href="/update">Abbrechen</a></div></form></div>`;
  })() : "";
  const form = `<form method="post" class="c"><h2>Aktualisieren</h2><div class="u">Der Worker startet die GitHub Action. Es öffnet sich kein Terminal.</div>
    <div class="ver">${SOURCES.map(pill).join("")}</div>
    ${opt("tests", cfg.tests, "Zuerst alle Tests", "Bei einem roten Test wird nichts verändert")}
    ${opt("backup", cfg.backup, "Datenbank vorher sichern", "Rückspul-Marke (Cloudflare Time Travel), 30 Tage nutzbar")}
    ${opt("rollback", cfg.rollback, "Bei Fehler automatisch zurückrollen", "Health-Prüfung nach dem Veröffentlichen, sonst vorige Version")}
    ${opt("auto", cfg.auto, "Jede Nacht automatisch aktualisieren", "Standardmäßig aus · nur wenn die Quelle neuer ist · immer mit Tests, Sicherung und Zurückrollen · pro Stand ein Versuch")}
    <div class="opt"><div>Quelle für das Auto-Update<small>Cron des Workers, 03:17 UTC</small></div><select name="auto_src">${SOURCES.map((s) => `<option value="${s}"${cfg.auto_src === s ? " selected" : ""}>${QN[s]}</option>`).join("")}</select></div>
    <div class="rb"><button name="act" value="ask" class="bigb">⬆ Aktualisieren …</button><button name="act" value="save" class="lnk">Einstellungen speichern</button><button name="act" value="check" class="lnk">Stand neu einlesen</button></div></form>`;
  const right = `<div class="c"><h2>Das passiert dabei</h2><div class="u">in dieser Reihenfolge, jeweils mit Haken${cur1 && ACTIVE.includes(cur1.status) ? " · diese Seite lädt von selbst nach" : ""}</div>${stepsHtml(cur1)}
    ${sel ? `<h2 style="margin-top:14px">Neu in ${QN[cfg.src]}</h2><div class="u">${e(sel.subject)} · ${e(sel.sha.slice(0, 7))}${sel.date ? " · " + e(sel.date) : ""}</div>` : ""}</div>`;
  const okRun = runs.find((r) => r.mode === "update" && r.status === "fertig");
  const hist = `<div class="c"><h2>Verlauf</h2><div class="u">Die letzten Aktualisierungen · nur du siehst das</div>${runs.length
    ? `<div class="tw"><table class="et"><tr><th>Wann</th><th>Build</th><th>Quelle</th><th>Dauer</th><th>Ergebnis</th><th></th></tr>${runs.map((r) => histRow(r, okRun && r.key === okRun.key && !!r.prev_version, nowMs)).join("")}</table></div>`
    : '<div class="empty">Noch nichts über das Dashboard aktualisiert.</div>'}</div>`;
  return `${top}${ask}${k}<div class="up2">${form}${right}</div>${hist}`;
}

export const UPD_CSS = `:root{--ua:#34d399}.up2{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin-top:12px}.up2>.c{margin-top:0}@media(max-width:900px){.up2{grid-template-columns:1fr}}
.opt{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line2);font-size:.9rem;cursor:pointer}.opt small{display:block;color:var(--mut);font-size:.78rem}.opt select{background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit}
.sw{appearance:none;-webkit-appearance:none;width:42px;height:24px;border-radius:99px;background:var(--line);position:relative;flex:none;cursor:pointer;margin:0;border:0}.sw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:var(--mut);transition:left .15s}
.sw:checked{background:var(--ua)}.sw:checked::after{left:21px;background:#fff}
.bigb{display:inline-flex;align-items:center;justify-content:center;gap:10px;background:var(--ua)!important;color:#04281c!important;font-weight:800;border:0!important;border-radius:14px!important;padding:14px 22px!important;font-size:1.02rem!important;cursor:pointer}
.lnk2{align-self:center;color:var(--mut)}.ask{border-color:var(--ua)}
.stp{display:flex;flex-direction:column;margin-top:8px}.stp div{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line2)}.stp i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:.8rem;font-weight:800;flex:none;background:var(--line);color:var(--mut)}
.stp .ok i{background:var(--ua);color:#04281c}.stp .run i{background:#38bdf8;color:#04283c;box-shadow:0 0 0 5px rgba(56,189,248,.2)}.stp .bad i{background:var(--red);color:#fff}.stp small{margin-left:auto;color:var(--mut);font-size:.78rem;text-align:right}
.ver{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px}.ver label{cursor:pointer;position:relative}.ver input{position:absolute;opacity:0}.ver span{display:inline-block;border:1.5px solid var(--line);border-radius:99px;padding:5px 14px;font-weight:700;font-size:.84rem}
.ver em{font-style:normal;font-weight:500;color:var(--mut)}.ver input:checked+span{border-color:var(--ua);color:var(--ua);background:color-mix(in srgb,var(--ua) 10%,transparent)}.ver input:focus-visible+span{outline:2px solid var(--ua)}
.btnl{background:var(--line2);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:4px 10px;font:inherit;font-size:.8rem;cursor:pointer}.tw{overflow-x:auto}`;
