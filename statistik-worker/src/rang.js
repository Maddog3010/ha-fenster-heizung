// Build 25: Rangliste der Erfolge (die besten 10). Freiwillig: Nur wer in der Integration (Zweig next) zustimmt, sendet
// Spitzname, erreichte Stufen je Erfolg und das Startdatum. Der Worker traut den Punkten nicht, sondern rechnet sie aus den Stufen
// selbst nach (Katalog in rang_katalog.js, erzeugt aus der Integration). Gewertet werden nur Sponsoren; Auffälliges wartet auf
// deine Freigabe. Sichtbar nur für Teilnehmer, die ihre Zufallskennung kennen. Löschen jederzeit über /v1/rang/forget.
import { RANG_KAT, RANG_GEHEIM, PUNKTE, STUFEN_PUNKTE } from "./rang_katalog.js";
import { kvGet, kvSet } from "./release.js";
import { resolve, claim, kidText } from "./schluessel.js";

export const RANG_MAX_BODY = 8 * 1024;
export const RAENGE = [["Funke", 0], ["Glut", 250], ["Flamme", 750], ["Sonne", 1500], ["Polarstern", 3000], ["Supernova", 5000]];
export const BONUS_MAX = 650;
export const TOP = 10;
export const MIN_GAP_MS = 10 * 60 * 1000;      // höchstens eine Meldung je 10 Minuten und Kennung
export const AKTIV_TAGE = 90;                  // ohne Meldung so lange fällt man aus der Wertung
export const KEEP_DAYS = 365;                  // ohne Meldung so lange bleibt der Eintrag, dann wird er gelöscht
const START_MIN = "2026-01-01";
const RID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const VER_RE = /^\d{4}\.\d{1,2}\.\d{1,2}(?:\.\d{1,2})?(?:[bn]\d{1,3})?$/;   // auch Beta (b) und next (n): 2026.12.2n66
const TIERS = ["none", "sponsor", "max"];
const dayMs = 86400000;
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const intIn = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;

export const rangIndex = (p) => RAENGE.reduce((a, [, ab], i) => (p >= ab ? i : a), 0);
export const stufePunkte = (n, s) => (n === 4 ? STUFEN_PUNKTE.slice(0, s).reduce((a, b) => a + b, 0) : s >= 1 ? 0 : 0);

// ---------------------------------------------------------------- Namen
const BAD = ["nazi", "hitler", "adolf", "heilhitler", "sieg heil", "fick", "ficker", "scheiss", "scheis", "arschloch", "hure", "nutte", "fotze", "wichser", "schlampe", "neger", "kanake", "spast", "vergewalt",
  "fuck", "shit", "bitch", "cunt", "nigger", "nigga", "faggot", "whore", "rapist", "kkk", "isis", "pimmel", "titten"];
const leet = (s) => s.toLowerCase().replace(/[@4]/g, "a").replace(/[3]/g, "e").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/[5$]/g, "s").replace(/7/g, "t").replace(/ß/g, "ss").replace(/[^a-zäöü]/g, "");
export const nameOk = (s) => { const k = leet(s); return !BAD.some((b) => k.includes(b.replace(/ /g, ""))); };
const A1 = ["Sonnen", "Watt", "Heiz", "Nord", "Speicher", "Kilowatt", "Frost", "Lüft", "Funken", "Strom", "Dach", "Wind"], A2 = ["fuchs", "wurm", "kater", "licht", "bär", "könig", "dachs", "falke", "igel", "otter", "luchs", "specht"];
export function autoName(rid) { const h = [...rid.replace(/-/g, "")].reduce((a, c) => (a * 31 + parseInt(c, 16)) >>> 0, 7); return A1[h % A1.length] + A2[(h >>> 8) % A2.length]; }
export function cleanName(x) {
  const s = String(x ?? "").normalize("NFKC").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();
  return /^[\p{L}\p{N}][\p{L}\p{N} -]{1,18}[\p{L}\p{N}]$/u.test(s) ? s : "";
}

// ---------------------------------------------------------------- Prüfung und Punkte
export function rangValid(d, todayStr) {
  if (!d || typeof d !== "object" || d.schema !== 1 || !RID_RE.test(String(d.rid || ""))) return { err: "ungültig" };
  const start = String(d.start || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || start < START_MIN || start > todayStr) return { err: "start" };
  if (!TIERS.includes(d.tier)) return { err: "tier" };
  if (!VER_RE.test(String(d.version || ""))) return { err: "version" };
  if (!d.stufen || typeof d.stufen !== "object" || Array.isArray(d.stufen)) return { err: "stufen" };
  const keys = Object.keys(d.stufen);
  if (keys.length > 300) return { err: "stufen" };
  const st = {}; let unknown = 0, punkte = 0, erfolge = 0;
  for (const k of keys) {
    const kat = RANG_KAT[k];
    if (!kat) { if (++unknown > 60) return { err: "katalog" }; continue; }   // Erfolge einer neueren Version: ignorieren
    const s = d.stufen[k];
    if (!intIn(s, 0, kat[0])) return { err: "stufe" };
    if (s > 0) { st[k] = s; erfolge++; punkte += kat[0] === 4 ? STUFEN_PUNKTE.slice(0, s).reduce((a, b) => a + b, 0) : kat[1]; }
  }
  const geheim = {}, g = d.geheim && typeof d.geheim === "object" && !Array.isArray(d.geheim) ? d.geheim : {};
  for (const [t, max] of Object.entries(RANG_GEHEIM)) {
    const n = g[t] === undefined ? 0 : g[t];
    if (!intIn(n, 0, max)) return { err: "geheim" };
    if (n) { geheim[t] = n; erfolge += n; punkte += n * PUNKTE[t]; }
  }
  const months = (+todayStr.slice(0, 4) - +start.slice(0, 4)) * 12 + (+todayStr.slice(5, 7) - +start.slice(5, 7));
  const bonus = d.bonus === undefined ? 0 : d.bonus, ch = d.challenge === undefined ? 0 : d.challenge;
  if (!intIn(bonus, 0, BONUS_MAX)) return { err: "bonus" };
  if (!intIn(ch, 0, Math.min(540, 15 * (months + 1)))) return { err: "challenge" };
  punkte += bonus + ch;
  const days = Math.max(0, Math.round((Date.parse(todayStr + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / dayMs));
  return { v: { rid: d.rid, tier: d.tier, version: String(d.version), start, stufen: st, geheim, punkte, erfolge, days, nameIn: d.name } };
}

/** Auffällig? Erste Meldung: mehr Punkte, als in so kurzer Zeit denkbar. Folgemeldung: Sprung von über 1500 Punkten. */
export function verdacht(v, old) {
  if (v.punkte >= 19000) return true;
  if (!old) return v.punkte > 800 + v.days * 40;
  return v.punkte - old.punkte > 1500;
}

// ---------------------------------------------------------------- Ablage
async function flagOff(DB) { const F = await kvGet(DB, "flags"); return !!(F && F.items && F.items.rangliste && F.items.rangliste.off); }

async function freeName(DB, wanted, rid) {
  for (let i = 1; i <= 60; i++) {
    const nm = i === 1 ? wanted : (wanted.slice(0, 20 - String(i).length) + i), key = nm.toLowerCase();
    const r = await DB.prepare("SELECT rid FROM rang WHERE nkey=? AND rid<>?").bind(key, rid).first();
    if (!r) return nm;
  }
  return wanted.slice(0, 14) + Math.floor(Math.random() * 90000 + 10000);
}

// ---------------------------------------------------------------- Wochenwerte (Build 27)
export const MONAT_TAGE = 28;
export const monday = (ms) => { const d = new Date(ms), k = (d.getUTCDay() + 6) % 7; return S(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - k * dayMs); };
/** Punkte am Ende der letzten Woche vor `wk` je Teilnehmer: Map rid → Punkte. Leer, wenn die Tabelle fehlt (vor migrate-build27.sql). */
async function lastBefore(DB, wk) {
  try {
    const r = (await DB.prepare("SELECT rid, p1 FROM rang_wk w WHERE wk<? AND wk=(SELECT MAX(wk) FROM rang_wk x WHERE x.rid=w.rid AND x.wk<?)").bind(wk, wk).all()).results;
    return new Map(r.map((x) => [x.rid, x.p1]));
  } catch { return new Map(); }
}
/** Erste Meldung je Teilnehmer: Map rid → { wk, p0 }. */
async function firstRows(DB) {
  try {
    const r = (await DB.prepare("SELECT rid, wk, p0 FROM rang_wk w WHERE wk=(SELECT MIN(wk) FROM rang_wk x WHERE x.rid=w.rid)").all()).results;
    return new Map(r.map((x) => [x.rid, { wk: x.wk, p0: x.p0 }]));
  } catch { return new Map(); }
}
/**
 * Aufsteiger des Monats: Punkte der letzten 4 bis 5 Wochen (ab dem Montag vor 28 Tagen). Wer neuer ist, zählt ab seiner ersten Meldung –
 * die Punkte, die er schon mitbringt, zählen nicht. Platz = nach Zuwachs, dann nach Gesamtpunkten, dann nach Namen.
 */
export function monatsliste(list, vor, erste, w0, rid) {
  const rows = [];
  for (const x of list) {
    const e = erste.get(x.rid), base = vor.has(x.rid) ? vor.get(x.rid) : e ? e.p0 : x.punkte;
    const gewinn = Math.max(0, x.punkte - base);
    if (gewinn > 0) rows.push({ x, gewinn, neu: !!e && e.wk >= w0 && !vor.has(x.rid) });
  }
  rows.sort((a, b) => b.gewinn - a.gewinn || b.x.punkte - a.x.punkte || (a.x.name < b.x.name ? -1 : 1));
  const idx = rows.findIndex((r) => r.x.rid === rid);
  return {
    seit: w0, tage: MONAT_TAGE,
    top: rows.slice(0, TOP).map((r, i) => ({ platz: i + 1, name: r.x.name, rang: RAENGE[rangIndex(r.x.punkte)][0], gewinn: r.gewinn, neu: r.neu, me: r.x.rid === rid })),
    me: { platz: idx >= 0 ? idx + 1 : null, gewinn: idx >= 0 ? rows[idx].gewinn : 0 },
  };
}
/** Platz gegenüber dem Stand am Ende der Vorwoche: + = aufgestiegen, − = abgerutscht, null = damals noch nicht dabei. */
export function platzVor(list, vorwoche, rid) {
  if (!vorwoche.has(rid)) return null;
  const old = list.filter((x) => vorwoche.has(x.rid)).map((x) => ({ rid: x.rid, p: vorwoche.get(x.rid), erst: x.erst, name: x.name }))
    .sort((a, b) => b.p - a.p || a.erst - b.erst || (a.name < b.name ? -1 : 1));
  const was = old.findIndex((x) => x.rid === rid), now = list.findIndex((x) => x.rid === rid);
  return was < 0 || now < 0 ? null : was - now;
}

const eligible = (DB, nowMs) => DB.prepare("SELECT rid, name, punkte, erfolge, erst, start, tier FROM rang WHERE tier<>'none' AND versteckt=0 AND verdacht=0 AND gesperrt=0 AND zuletzt>=? ORDER BY punkte DESC, erst ASC, name ASC LIMIT 5000").bind(nowMs - AKTIV_TAGE * dayMs).all().then((r) => r.results);

async function view(DB, rid, nowMs, extra = {}) {
  const me = await DB.prepare("SELECT * FROM rang WHERE rid=?").bind(rid).first();
  if (!me) return null;
  const list = await eligible(DB, nowMs), idx = list.findIndex((x) => x.rid === rid);
  const top = list.slice(0, TOP).map((x, i) => ({ platz: i + 1, name: x.name, rang: RAENGE[rangIndex(x.punkte)][0], punkte: x.punkte, erfolge: x.erfolge, seit: x.start.slice(0, 7), me: x.rid === rid }));
  const status = me.tier === "none" ? "ohne_sponsor" : me.verdacht ? "pruefung" : "ok";
  const wuerde = me.tier === "none" ? list.filter((x) => x.punkte > me.punkte || (x.punkte === me.punkte && x.erst < me.erst)).length + 1 : null;
  const m0 = monday(nowMs - MONAT_TAGE * dayMs), vorwoche = await lastBefore(DB, monday(nowMs));
  const monat = monatsliste(list, await lastBefore(DB, m0), await firstRows(DB), m0, rid);
  const mine = { name: me.name, platz: idx >= 0 ? idx + 1 : null, vor: idx >= 0 ? platzVor(list, vorwoche, rid) : null, punkte: me.punkte, rang: RAENGE[rangIndex(me.punkte)][0], erfolge: me.erfolge, status, wuerde_platz: wuerde, zum_naechsten: idx > 0 ? list[idx - 1].punkte - me.punkte + 1 : null };
  return { ok: true, v: 1, teilnehmer: list.length, top, me: mine, monat, ...extra };
}

export async function rangIngest(DB, path, d, nowMs, x = {}) {
  const today = S(nowMs);
  if (path === "/v1/rang/forget") {
    if (!d || !RID_RE.test(String(d.rid || ""))) return { code: 400, body: { ok: false } };
    await DB.prepare("DELETE FROM rang WHERE rid=?").bind(d.rid).run();
    try { await DB.prepare("DELETE FROM rang_wk WHERE rid=?").bind(d.rid).run(); } catch { /* vor migrate-build27.sql */ }
    try { await DB.prepare("DELETE FROM rang_k WHERE rid=?").bind(d.rid).run(); } catch { /* vor migrate-build28.sql */ }
    return { code: 200, body: { ok: true } };
  }
  if (path === "/v1/rang/top") {
    if (!d || !RID_RE.test(String(d.rid || ""))) return { code: 400, body: { ok: false } };
    const v = await view(DB, d.rid, nowMs);
    return v ? { code: 200, body: v } : { code: 404, body: { ok: false } };
  }
  if (await flagOff(DB)) return { code: 503, body: { ok: false, aus: true } };   // Fernschalter „rangliste“
  const r = rangValid(d, today);
  if (r.err) return { code: 400, body: { ok: false, error: r.err } };
  const v = r.v, old = await DB.prepare("SELECT * FROM rang WHERE rid=?").bind(v.rid).first();
  if (old && old.gesperrt) return { code: 200, body: { ok: true, v: 1, teilnehmer: 0, top: [], me: { name: old.name, platz: null, punkte: old.punkte, rang: RAENGE[rangIndex(old.punkte)][0], erfolge: old.erfolge, status: "ok", wuerde_platz: null, zum_naechsten: null } } };
  if (old && nowMs - old.zuletzt < MIN_GAP_MS) return { code: 429, body: { ok: false, warte: Math.ceil((MIN_GAP_MS - (nowMs - old.zuletzt)) / 1000) } };
  // Name: Wunsch des Teilnehmers, sonst automatisch; Filter und Eindeutigkeit
  const want = cleanName(v.nameIn), nclient = want.toLowerCase();
  let name, nflag = 0, nfix = old ? old.nfix : 0;
  if (old && old.nfix && nclient === old.nclient) name = old.name;          // von dir umbenannt und seither nicht geändert
  else if (want && nameOk(want)) { name = want; nfix = 0; }
  else { name = old && old.nfix ? old.name : (old && !want ? old.name : autoName(v.rid)); nflag = String(v.nameIn ?? "").trim() ? 1 : 0; }
  name = await freeName(DB, name, v.rid);
  // Build 28: Die gemeldete Stufe zählt nicht. Der Worker prüft Schlüssel oder GitHub-Sponsoring selbst.
  let kz;
  try { kz = await claim(DB, v.rid, await resolve(DB, v.rid, d, nowMs, x), nowMs); } catch { return { code: 503, body: { ok: false } }; }
  v.tier = kz.tier;
  const bad = verdacht(v, old);
  const ver = bad ? 1 : old && old.verdacht && old.geprueft ? 0 : old ? old.verdacht : 0;
  const gepr = bad ? 0 : old ? old.geprueft : 0;
  await DB.prepare(`INSERT INTO rang(rid, name, nkey, nclient, nfix, nflag, punkte, erfolge, geheim, stufen, tier, start, version, erst, zuletzt, versteckt, verdacht, geprueft, gesperrt)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,0)
    ON CONFLICT(rid) DO UPDATE SET name=excluded.name, nkey=excluded.nkey, nclient=excluded.nclient, nfix=excluded.nfix, nflag=excluded.nflag, punkte=excluded.punkte, erfolge=excluded.erfolge,
      geheim=excluded.geheim, stufen=excluded.stufen, tier=excluded.tier, start=excluded.start, version=excluded.version, zuletzt=excluded.zuletzt, verdacht=excluded.verdacht, geprueft=excluded.geprueft,
      erst=CASE WHEN excluded.punkte>rang.punkte THEN excluded.zuletzt ELSE rang.erst END`)
    .bind(v.rid, name, name.toLowerCase(), nclient, nfix, nflag, v.punkte, v.erfolge, Object.values(v.geheim).reduce((a, b) => a + b, 0), JSON.stringify(v.stufen), v.tier, v.start, v.version, nowMs, nowMs, ver, gepr).run();
  try { await DB.prepare("INSERT INTO rang_wk(rid, wk, p0, p1) VALUES(?,?,?,?) ON CONFLICT(rid, wk) DO UPDATE SET p1=excluded.p1").bind(v.rid, monday(nowMs), v.punkte, v.punkte).run(); } catch { /* vor migrate-build27.sql */ }
  return { code: 200, body: await view(DB, v.rid, nowMs, { name_ok: !nflag, schluessel: { state: kz.kstate, bis: kz.kbis || "", warte_tage: kz.wartetage || 0 } }) };
}

export async function rangCleanup(DB, nowMs) {
  try { await DB.prepare("DELETE FROM rang WHERE zuletzt<?").bind(nowMs - KEEP_DAYS * dayMs).run(); } catch { /* vor der Migration: nichts zu tun */ }
  try { await DB.prepare("DELETE FROM rang_wk WHERE wk<? OR rid NOT IN (SELECT rid FROM rang)").bind(S(nowMs - KEEP_DAYS * dayMs)).run(); } catch { /* vor migrate-build27.sql */ }
  try { await DB.prepare("DELETE FROM rang_k WHERE rid NOT IN (SELECT rid FROM rang)").run(); } catch { /* vor migrate-build28.sql */ }
}

// ---------------------------------------------------------------- Dashboard (Moderation)
export async function rangDash({ DB, form, query = {}, nowMs = Date.now() }) {
  if (form) {
    const act = String(form.get("act") || ""), rid = String(form.get("rid") || ""), back = async (t, m) => { await kvSet(DB, "rang_msg", { t, m }); return { redirect: "/rangliste" + (query.f ? "?f=" + encodeURIComponent(query.f) : "") }; };
    const row = RID_RE.test(rid) ? await DB.prepare("SELECT * FROM rang WHERE rid=?").bind(rid).first() : null;
    if (!row) return back("err", "Diesen Eintrag gibt es nicht (mehr).");
    const log = async (t) => { const L = (await kvGet(DB, "rang_log")) || []; L.unshift({ at: new Date(nowMs).toISOString(), t }); await kvSet(DB, "rang_log", L.slice(0, 20)); };
    const up = (sql, ...a) => DB.prepare(sql).bind(...a, rid).run();
    if (act === "approve") { await up("UPDATE rang SET verdacht=0, geprueft=1 WHERE rid=?"); await log(`${row.name}: freigegeben`); return back("ok", `„${row.name}“ ist freigegeben und steht in der Wertung.`); }
    if (act === "hide") { await up("UPDATE rang SET versteckt=1 WHERE rid=?"); await log(`${row.name}: versteckt`); return back("ok", `„${row.name}“ ist versteckt.`); }
    if (act === "show") { await up("UPDATE rang SET versteckt=0 WHERE rid=?"); await log(`${row.name}: eingeblendet`); return back("ok", `„${row.name}“ ist wieder sichtbar.`); }
    if (act === "ban") { await up("UPDATE rang SET gesperrt=1 WHERE rid=?"); await log(`${row.name}: gesperrt`); return back("ok", `„${row.name}“ ist gesperrt. Meldungen werden angenommen, aber nicht mehr gewertet.`); }
    if (act === "unban") { await up("UPDATE rang SET gesperrt=0 WHERE rid=?"); await log(`${row.name}: entsperrt`); return back("ok", `„${row.name}“ ist entsperrt.`); }
    if (act === "del") { await up("DELETE FROM rang WHERE rid=?"); await DB.prepare("DELETE FROM rang_wk WHERE rid=?").bind(rid).run().catch(() => {}); await DB.prepare("DELETE FROM rang_k WHERE rid=?").bind(rid).run().catch(() => {}); await log(`${row.name}: gelöscht`); return back("ok", `„${row.name}“ ist gelöscht. Beim nächsten Senden entsteht ein neuer Eintrag.`); }
    if (act === "rename") {
      const nm = cleanName(form.get("name"));
      if (!nm || !nameOk(nm)) return back("err", "Der Name ist nicht erlaubt (3–20 Zeichen, Buchstaben, Ziffern, Leerzeichen, Bindestrich).");
      const fin = await freeName(DB, nm, rid);
      await up("UPDATE rang SET name=?, nkey=?, nfix=1, nflag=0 WHERE rid=?", fin, fin.toLowerCase());
      await log(`${row.name}: umbenannt in ${fin}`);
      return back("ok", `Neuer Name: „${fin}“.`);
    }
    return back("err", "Unbekannte Aktion.");
  }
  const msg = await kvGet(DB, "rang_msg");
  if (msg) await DB.prepare("DELETE FROM syskv WHERE k='rang_msg'").run().catch(() => {});
  const f = ["verdacht", "namen", "versteckt", "gesperrt", "keine"].includes(query.f) ? query.f : "alle";
  let rows = [], total = 0;
  try {
    rows = (await DB.prepare("SELECT r.rid, r.name, r.punkte, r.erfolge, r.geheim, r.tier, r.start, r.version, r.erst, r.zuletzt, r.versteckt, r.verdacht, r.geprueft, r.gesperrt, r.nflag, COALESCE(k.kid,'') AS kid, COALESCE(k.kstate,'') AS kstate FROM rang r LEFT JOIN rang_k k ON k.rid=r.rid ORDER BY r.punkte DESC, r.erst ASC LIMIT 500").all()).results;
    total = rows.length;
  } catch { rows = []; }
  const wer = await eligible(DB, nowMs).catch(() => []);
  const place = new Map(wer.map((x, i) => [x.rid, i + 1]));
  return { html: rangHtml({ rows, f, msg, place, log: (await kvGet(DB, "rang_log")) || [], nowMs, total, wer }) };
}

const tg = (t, c) => `<span class="tg rg-${c}">${t}</span>`;
const ago = (ms, now) => { const d = Math.floor((now - ms) / dayMs); return d <= 0 ? "heute" : d === 1 ? "gestern" : `vor ${d} Tagen`; };
const KSTATE = { ok: "geprüft", abgelaufen: "abgelaufen", gesperrt: "gesperrt", ungueltig: "ungültig", fehlt: "kein Nachweis", belegt: "Nummer belegt", abgeloest: "abgelöst", kein_sponsor: "kein Sponsor", github_token: "Token ungültig", github_offline: "GitHub offline", github_alt: "Prüfung veraltet" };
export function rangHtml({ rows, f, msg, place, log, nowMs, total, wer }) {
  const n = (fn) => rows.filter(fn).length;
  const stat = { teil: rows.length, wert: wer.length, ver: n((x) => x.verdacht), nam: n((x) => x.nflag), vers: n((x) => x.versteckt), ohne: n((x) => x.tier === "none") };
  const flt = { alle: () => true, verdacht: (x) => x.verdacht, namen: (x) => x.nflag, versteckt: (x) => x.versteckt, gesperrt: (x) => x.gesperrt, keine: (x) => x.tier === "none" }[f];
  const list = rows.filter(flt).slice(0, 100);
  const ln = (k, t, c) => `<a href="/rangliste${k === "alle" ? "" : "?f=" + k}" class="${f === k ? "on" : ""}">${t}${c !== undefined ? ` · ${c}` : ""}</a>`;
  const verteil = RAENGE.map(([nm], i) => [nm, wer.filter((x) => rangIndex(x.punkte) === i).length]);
  const m = msg ? `<div class="rg-msg ${msg.t === "err" ? "err" : "ok"}">${e(msg.m)}</div>` : "";
  const form = (x, act, label, cls = "") => `<form method="post" action="/rangliste${f === "alle" ? "" : "?f=" + f}" class="rg-f"><input type="hidden" name="rid" value="${x.rid}"><button class="btnl ${cls}" name="act" value="${act}">${label}</button></form>`;
  const tr = list.map((x) => `<tr><td class="num">${place.get(x.rid) || "–"}</td><td><b>${e(x.name)}</b><small>${x.rid.slice(0, 8)} · seit ${e(x.start)} · ${e(x.version)}</small></td><td>${x.tier === "max" ? "Max" : x.tier === "sponsor" ? "Sponsor" : "ohne"}${x.kid || x.kstate ? `<small>${e(kidText(x.kid))}${x.kid && x.kstate ? " · " : ""}${e(KSTATE[x.kstate] || x.kstate)}</small>` : ""}</td>
    <td class="num">${x.punkte}<small>${e(RAENGE[rangIndex(x.punkte)][0])}</small></td><td class="num">${x.erfolge}<small>${x.geheim} geheim</small></td><td>${ago(x.zuletzt, nowMs)}</td>
    <td>${x.verdacht ? tg("Verdacht", "bad") : x.geprueft ? tg("geprüft", "ok") : ""}${x.nflag ? tg("Name", "warn") : ""}${x.versteckt ? tg("versteckt", "mut") : ""}${x.gesperrt ? tg("gesperrt", "bad") : ""}</td>
    <td class="rg-act">${x.verdacht ? form(x, "approve", "Freigeben") : ""}${x.versteckt ? form(x, "show", "Einblenden") : form(x, "hide", "Verstecken")}${x.gesperrt ? form(x, "unban", "Entsperren") : form(x, "ban", "Sperren", "rg-del")}${form(x, "del", "Löschen", "rg-del")}
      <form method="post" action="/rangliste" class="rg-f"><input type="hidden" name="rid" value="${x.rid}"><input name="name" maxlength="20" placeholder="Neuer Name" class="rg-in"><button class="btnl" name="act" value="rename">Umbenennen</button></form></td></tr>`).join("");
  const body = list.length ? `<div class="rg-t"><table><thead><tr><th class="num">Platz</th><th>Name</th><th>Stufe</th><th class="num">Punkte</th><th class="num">Erfolge</th><th>Zuletzt</th><th>Status</th><th></th></tr></thead><tbody>${tr}</tbody></table></div>`
    : `<div class="empty">${total ? "Nichts in dieser Ansicht." : "Noch keine Teilnehmer. Die Rangliste füllt sich, sobald die Integration (Zweig next) Erfolge sendet."}</div>`;
  const lg = log.length ? `<table class="mini">${log.map((l) => `<tr><td>${l.at.slice(8, 10)}.${l.at.slice(5, 7)}. ${l.at.slice(11, 16)}</td><td>${e(l.t)}</td></tr>`).join("")}</table>` : '<div class="u" style="margin:0">Noch keine Änderungen.</div>';
  return `${m}<div class="g rg-k"><div class="c"><div class="t">Teilnehmer</div><div class="n">${stat.teil}</div><div class="s">${stat.ohne} ohne Sponsoring</div></div>
    <div class="c"><div class="t">In der Wertung</div><div class="n">${stat.wert}</div><div class="s">Sponsoren, sichtbar, aktiv in den letzten ${AKTIV_TAGE} Tagen</div></div>
    <div class="c"><div class="t">Verdacht</div><div class="n" style="color:${stat.ver ? "#f87171" : "inherit"}">${stat.ver}</div><div class="s">warten auf deine Freigabe</div></div>
    <div class="c"><div class="t">Namen gemeldet</div><div class="n">${stat.nam}</div><div class="s">Wortfilter hat den Wunsch ersetzt</div></div></div>
  <div class="c"><h2>Rangliste · Moderation</h2><div class="u">Teilnehmer sehen nur Top 10, ihren Platz und die Zahl der Teilnehmer. Verdächtige Einträge stehen erst nach „Freigeben“ in der Top 10.</div>
    <div class="flt">${ln("alle", "alle", stat.teil)}${ln("verdacht", "Verdacht", stat.ver)}${ln("namen", "Namen", stat.nam)}${ln("versteckt", "versteckt", stat.vers)}${ln("gesperrt", "gesperrt")}${ln("keine", "ohne Sponsoring", stat.ohne)}</div>${body}</div>
  <div class="rg-2"><div class="c"><h2>Verteilung der Ränge</h2><div class="u">Nur Einträge in der Wertung</div><table class="mini">${verteil.map(([nm, c]) => `<tr><td>${e(nm)}</td><td class="num">${c}</td></tr>`).join("")}</table></div>
    <div class="c"><h2>Änderungen</h2>${lg}</div></div>`;
}

export const RANG_CSS = `.rg-k{grid-template-columns:repeat(4,1fr)}@media(max-width:900px){.rg-k{grid-template-columns:repeat(2,1fr)}}.rg-2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}.rg-2>.c{margin-top:0}@media(max-width:900px){.rg-2{grid-template-columns:1fr}}
.rg-t{overflow-x:auto}.rg-t table{min-width:860px}.rg-t td small{display:block;color:var(--mut);font-size:.74rem}.rg-act{white-space:nowrap}.rg-f{display:inline-flex;gap:4px;margin:0 4px 4px 0;align-items:center}.rg-del{color:#f87171}
.rg-in{background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:5px 8px;font:inherit;font-size:.8rem;width:110px}
.rg-ok{background:color-mix(in srgb,#34d399 22%,transparent);color:#34d399}.rg-bad{background:color-mix(in srgb,#f87171 22%,transparent);color:#f87171}.rg-warn{background:color-mix(in srgb,#fbbf24 22%,transparent);color:#fbbf24}.rg-mut{background:var(--line2);color:var(--mut)}
.rg-msg{border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:.9rem}.rg-msg.ok{background:color-mix(in srgb,#34d399 18%,transparent)}.rg-msg.err{background:color-mix(in srgb,#f87171 20%,transparent)}`;
