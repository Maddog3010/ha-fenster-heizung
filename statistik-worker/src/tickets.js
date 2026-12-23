// Build 29: Tickets – ersetzen den Support-Chat (Telegram-Vermittler). Anfragen kommen aus dem Panel, du antwortest im Dashboard.
//
//   Öffentlich (stats.…):  POST /v1/tickets/new · /reply · /close · /poll · /img · /forget   GET /v1/tickets/away
//   Dashboard (dash.…):    /tickets, /tickets/<Nummer>, /tickets/<Nummer>/<n>.jpg – nur hinter Cloudflare Access (Prüfung in worker.js)
//
// Wer schreibt, trägt eine Installations-Nummer (16 Zeichen) mit Geheimnis. Das Geheimnis wird nur als Hash gespeichert und
// beim ersten Ticket festgelegt. Den Sponsor-Nachweis (Schlüssel, GitHub-Token oder Entwickler-Signatur) prüft der Worker selbst
// mit der Schlüssel-Zentrale; gespeichert wird nur die Stufe und der Anzeigename, nie Schlüssel oder Token.
// Telegram ist nur noch ein Hinweis („Neues Ticket“) mit Link zum Dashboard, wenn BOT_TOKEN und ADMIN_CHAT_ID gesetzt sind.
import { verifyKey, loadMeta, ghLookup, ghEvaluate, PUBLIC_KEY, TOKEN_RE } from "./schluessel.js";

const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const b64d = (s) => { const t = String(s).replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(t + "=".repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)); };

export const TK_MAX_BODY = 2_300_000;
export const TK_TEXT = 2000;
export const TK_SUBJECT = 80;
export const TK_IMG_B64 = 1_500_000;
export const TK_REPLY_IMG_B64 = 700_000;
export const TK_DIAG = 60_000;
export const TK_OPEN_MAX = 10;               // gleichzeitig offene Tickets je Installation
export const TK_MSGS_MAX = 200;              // Nachrichten je Ticket
export const TK_PER_HOUR = { free: 6, sponsor: 20, max: 30 };
export const TK_FREE_PER_DAY = 20;
export const TK_KEEP_DAYS = 180;             // gelöste Tickets bleiben so lange
export const CATS = ["frage", "fehler", "wunsch"];
export const CAT_TXT = { frage: "Frage", fehler: "Fehler", wunsch: "Wunsch" };
export const STATUS = ["offen", "arbeit", "wartet", "geloest"];
export const ST_TXT = { offen: "Offen", arbeit: "In Arbeit", wartet: "Wartet auf dich", geloest: "Gelöst" };
const INST_RE = /^[0-9a-f]{16}$/, TID_RE = /^[0-9a-f]{10}$/;
const randomId = () => [...crypto.getRandomValues(new Uint8Array(5))].map((x) => x.toString(16).padStart(2, "0")).join("");
const clean = (t, n) => String(t ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\r\n?/g, "\n").trim().slice(0, n);
const line = (t, n) => clean(t, n).replace(/\s+/g, " ");
/** Diagnose als JSON-Text. Nie mitten im Text abschneiden: Ist sie zu lang, fallen erst Daten des Fehler-Checks weg, dann alles bis auf die Eckdaten. */
export function diagText(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return "";
  let s = JSON.stringify(d);
  if (s.length <= TK_DIAG) return s;
  const c = d.fehlercheck && typeof d.fehlercheck === "object" ? { ...d.fehlercheck, daten: {}, gekuerzt: ["daten weggelassen (zu groß)"] } : undefined;
  s = JSON.stringify({ ...d, ...(c ? { fehlercheck: c } : {}) });
  return s.length <= TK_DIAG ? s : JSON.stringify({ version: line(d.version, 30), ha: line(d.ha, 30), zu_gross: true });
}
const lesen = (s) => { try { const o = JSON.parse(s); return o && typeof o === "object" ? o : null; } catch { return null; } };   // auch früher abgeschnittene Diagnosen dürfen die Seite nicht verhindern
const bad = (code, error) => ({ code, body: { ok: false, error } });
const rank = { max: 0, sponsor: 1, free: 2 };

export async function ticketsReady(DB) {
  try { await DB.prepare("SELECT 1 FROM tickets LIMIT 1").first(); await DB.prepare("SELECT 1 FROM ticket_msgs LIMIT 1").first(); await DB.prepare("SELECT 1 FROM tinst LIMIT 1").first(); return true; } catch { return false; }
}
async function kvGet(DB, k) { try { const r = await DB.prepare("SELECT v FROM syskv WHERE k=?").bind(k).first(); return r ? r.v : ""; } catch { return ""; } }
async function sha256(s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join(""); }

/** Abwesenheits-Hinweis (im Dashboard gesetzt), leer = da */
export const ticketAway = async (DB) => ({ ok: true, away: clean(await kvGet(DB, "tickets_away"), 200) });

// ---------------------------------------------------------------- Sponsor-Nachweis
/** → { tier: "free" | "sponsor" | "max", name, via } – ohne gültigen Nachweis „free“ */
export async function tierOf(DB, proof, inst, nowMs, x = {}) {
  const free = { tier: "free", name: "", via: "" };
  if (!proof || typeof proof !== "object") return free;
  const today = S(nowMs), fetcher = x.fetcher || fetch, pub = x.pub || PUBLIC_KEY;
  try {
    if (proof.kind === "key" && typeof proof.key === "string") {
      const meta = await loadMeta(DB, nowMs, fetcher), r = await verifyKey(proof.key, today, meta.revoked, pub);
      return r.ok ? { tier: r.tier, name: line(proof.name, 40) || "Sponsor", via: "Schlüssel " + r.kid.slice(1) } : free;
    }
    if (proof.kind === "github" && typeof proof.token === "string" && TOKEN_RE.test(proof.token)) {
      const meta = await loadMeta(DB, nowMs, fetcher), g = await ghLookup(proof.token, x.fetcher || fetch);
      if (!g || !g.found) return free;
      const r = ghEvaluate({ ...g.info, ended: "" }, today, meta.stufen);
      return r.ok ? { tier: r.tier, name: line(g.login, 40), via: "GitHub" } : free;
    }
    if (proof.kind === "dev" && typeof proof.sig === "string" && typeof proof.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(proof.day)) {
      if (Math.abs(Date.parse(proof.day + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) > 86400000) return free;
      const k = await crypto.subtle.importKey("raw", b64d(pub), { name: "Ed25519" }, false, ["verify"]);
      return (await crypto.subtle.verify({ name: "Ed25519" }, k, b64d(proof.sig), new TextEncoder().encode(`chat:${inst}:${proof.day}`)))
        ? { tier: "max", name: "Entwickler (Test)", via: "Entwickler" } : free;
    }
  } catch { /* ohne Nachweis weiter */ }
  return free;
}

// ---------------------------------------------------------------- Zugang
async function auth(DB, d, nowMs, create) {
  if (!d || typeof d !== "object" || Array.isArray(d) || !INST_RE.test(String(d.inst || "")) || typeof d.secret !== "string" || d.secret.length < 20 || d.secret.length > 80) return { err: bad(400, "format") };
  if (!(await ticketsReady(DB))) return { err: bad(404, "unbekannt") };
  const h = await sha256(d.secret), r = await DB.prepare("SELECT sh FROM tinst WHERE inst=?").bind(d.inst).first();
  if (r) return r.sh === h ? { inst: d.inst } : { err: bad(403, "forbidden") };
  if (!create) return { inst: d.inst, fresh: true };
  await DB.prepare("INSERT INTO tinst(inst, sh, created) VALUES(?,?,?)").bind(d.inst, h, Math.floor(nowMs / 1000)).run();
  return { inst: d.inst };
}
function image(b, max) {
  if (b == null || b === "") return { ok: true, v: "" };
  const s = typeof b === "string" && b.startsWith("data:") ? b.split(",", 2)[1] || "" : b;
  if (typeof s !== "string" || s.length > max || !/^[A-Za-z0-9+/=]+$/.test(s) || !s.startsWith("/9j/")) return { ok: false };   // nur JPEG
  return { ok: true, v: s };
}
async function rate(DB, inst, tier, now) {
  const n = (await DB.prepare("SELECT COUNT(*) n FROM ticket_msgs m JOIN tickets t ON t.id=m.tid WHERE t.inst=? AND m.who='me' AND m.ts>?").bind(inst, now - 3600).first()).n;
  if (n >= (TK_PER_HOUR[tier] || TK_PER_HOUR.free)) return false;
  if (tier === "free") return (await DB.prepare("SELECT COUNT(*) n FROM ticket_msgs m JOIN tickets t ON t.id=m.tid WHERE t.inst=? AND m.who='me' AND m.ts>?").bind(inst, now - 86400).first()).n < TK_FREE_PER_DAY;
  return true;
}

/** Hinweis an Telegram – nur wenn eingerichtet, Fehler stören nie */
export async function notify(env, text, fetcher = fetch) {
  if (!env || !env.BOT_TOKEN || !env.ADMIN_CHAT_ID) return false;
  try {
    const r = await fetcher(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env.ADMIN_CHAT_ID, text: text.slice(0, 1000), parse_mode: "HTML", disable_web_page_preview: true }) });
    return r.ok;
  } catch { return false; }
}
const tierTag = (t) => (t === "max" ? "⭐ MAX" : t === "sponsor" ? "♥ Sponsor" : "Nutzer");

// ---------------------------------------------------------------- Öffentlich
export async function ticketNew(DB, env, d, nowMs, x = {}) {
  const a = await auth(DB, d, nowMs, true);
  if (a.err) return a.err;
  const subject = line(d.subject, TK_SUBJECT), text = clean(d.text, TK_TEXT), cat = CATS.includes(d.cat) ? d.cat : "frage";
  if (subject.length < 3) return bad(400, "subject");
  const img = image(d.image, TK_IMG_B64);
  if (!img.ok) return bad(400, "image");
  if (!text && !img.v) return bad(400, "empty");
  const diag = diagText(d.diag);
  const now = Math.floor(nowMs / 1000), who = await tierOf(DB, d.proof, a.inst, nowMs, x);
  if (!(await rate(DB, a.inst, who.tier, now))) return bad(429, "too_many");
  if ((await DB.prepare("SELECT COUNT(*) n FROM tickets WHERE inst=? AND status!='geloest'").bind(a.inst).first()).n >= TK_OPEN_MAX) return bad(429, "zu_viele_offen");
  const id = randomId();
  await DB.prepare("INSERT INTO tickets(id, inst, tier, name, subject, cat, status, created, updated, last_user, last_dev, seen) VALUES(?,?,?,?,?,?,?,?,?,?,0,0)")
    .bind(id, a.inst, who.tier, who.name, subject, cat, "offen", now, now, now).run();
  await DB.prepare("INSERT INTO ticket_msgs(tid, n, who, text, ts, img, diag) VALUES(?,?,?,?,?,?,?)").bind(id, 1, "me", text, now, img.v, diag).run();
  await notify(env, `🎫 <b>Neues Ticket</b> · ${tierTag(who.tier)}${who.name ? " · " + e(who.name) : ""}\n${e(CAT_TXT[cat])}: ${e(subject)}\nhttps://${env && env.DASH_HOST || "dash.stromwaerme.dev"}/tickets/${id}`, x.fetcher);
  return { code: 200, body: { ok: true, id, ts: now, away: (await ticketAway(DB)).away } };
}

export async function ticketReply(DB, env, d, nowMs, x = {}) {
  const a = await auth(DB, d, nowMs, false);
  if (a.err) return a.err;
  if (a.fresh || typeof d.id !== "string" || !TID_RE.test(d.id)) return bad(a.fresh ? 404 : 400, a.fresh ? "unbekannt" : "format");
  const t = await DB.prepare("SELECT * FROM tickets WHERE id=? AND inst=?").bind(d.id, a.inst).first();
  if (!t) return bad(404, "unbekannt");
  const text = clean(d.text, TK_TEXT), img = image(d.image, TK_IMG_B64);
  if (!img.ok) return bad(400, "image");
  if (!text && !img.v) return bad(400, "empty");
  const now = Math.floor(nowMs / 1000);
  if (!(await rate(DB, a.inst, t.tier, now))) return bad(429, "too_many");
  const n = (await DB.prepare("SELECT COALESCE(MAX(n),0) m FROM ticket_msgs WHERE tid=?").bind(t.id).first()).m + 1;
  if (n > TK_MSGS_MAX) return bad(429, "voll");
  await DB.prepare("INSERT INTO ticket_msgs(tid, n, who, text, ts, img, diag) VALUES(?,?,?,?,?,?,?)").bind(t.id, n, "me", text, now, img.v, diagText(d.diag)).run();
  await DB.prepare("UPDATE tickets SET status='offen', updated=?, last_user=? WHERE id=?").bind(now, now, t.id).run();
  await notify(env, `💬 <b>Antwort im Ticket</b> · ${tierTag(t.tier)}\n${e(t.subject)}\nhttps://${env && env.DASH_HOST || "dash.stromwaerme.dev"}/tickets/${t.id}`, x.fetcher);
  return { code: 200, body: { ok: true, n, ts: now } };
}

/** Nutzer: als gelöst markieren oder wieder öffnen */
export async function ticketClose(DB, d, nowMs) {
  const a = await auth(DB, d, nowMs, false);
  if (a.err) return a.err;
  if (a.fresh || typeof d.id !== "string" || !TID_RE.test(d.id)) return bad(a.fresh ? 404 : 400, a.fresh ? "unbekannt" : "format");
  const t = await DB.prepare("SELECT status FROM tickets WHERE id=? AND inst=?").bind(d.id, a.inst).first();
  if (!t) return bad(404, "unbekannt");
  const now = Math.floor(nowMs / 1000);
  await DB.prepare("UPDATE tickets SET status=?, updated=?, last_user=? WHERE id=?").bind(d.open === true ? "offen" : "geloest", now, now, d.id).run();
  return { code: 200, body: { ok: true, ts: now } };
}

/** Alle Tickets dieser Installation, die sich seit `since` geändert haben (mit Nachrichten; Bilder einzeln über /img) */
export async function ticketPoll(DB, d, nowMs) {
  const a = await auth(DB, d, nowMs, false);
  if (a.err) return a.err;
  const away = (await ticketAway(DB)).away;
  if (a.fresh) return { code: 200, body: { ok: true, tickets: [], away } };
  const since = Math.max(0, Math.floor(Number(d.since) || 0));
  const rows = (await DB.prepare("SELECT id, tier, subject, cat, status, created, updated, last_dev FROM tickets WHERE inst=? AND updated>? ORDER BY updated DESC LIMIT 40").bind(a.inst, since).all()).results;
  const out = [];
  for (const t of rows) {
    const ms = (await DB.prepare("SELECT n, who, text, ts, (img!='') hasimg FROM ticket_msgs WHERE tid=? ORDER BY n").bind(t.id).all()).results;
    out.push({ id: t.id, subject: t.subject, cat: t.cat, status: t.status, created: t.created, updated: t.updated, last_dev: t.last_dev,
      msgs: ms.map((m) => ({ n: m.n, from: m.who, text: m.text, ts: m.ts, img: !!m.hasimg })) });
  }
  return { code: 200, body: { ok: true, tickets: out, away } };
}

export async function ticketImg(DB, d, nowMs) {
  const a = await auth(DB, d, nowMs, false);
  if (a.err) return a.err;
  if (a.fresh || typeof d.id !== "string" || !TID_RE.test(d.id) || !Number.isInteger(d.n)) return bad(400, "format");
  const r = await DB.prepare("SELECT m.img FROM ticket_msgs m JOIN tickets t ON t.id=m.tid WHERE m.tid=? AND m.n=? AND t.inst=?").bind(d.id, d.n, a.inst).first();
  return r && r.img ? { code: 200, body: { ok: true, img: r.img } } : bad(404, "unbekannt");
}

/** Alle Tickets, Nachrichten und den Zugang dieser Installation löschen */
export async function ticketForget(DB, d, nowMs) {
  const a = await auth(DB, d, nowMs, false);
  if (a.err) return a.err;
  if (!a.fresh) {
    await DB.prepare("DELETE FROM ticket_msgs WHERE tid IN (SELECT id FROM tickets WHERE inst=?)").bind(a.inst).run();
    await DB.prepare("DELETE FROM tickets WHERE inst=?").bind(a.inst).run();
    await DB.prepare("DELETE FROM tinst WHERE inst=?").bind(a.inst).run();
  }
  return { code: 200, body: { ok: true } };
}

/** Nachts: gelöste Tickets nach 180 Tagen, Zugänge ohne Tickets nach 180 Tagen */
export async function ticketCleanup(DB, nowMs) {
  if (!(await ticketsReady(DB))) return;
  const lim = Math.floor(nowMs / 1000) - TK_KEEP_DAYS * 86400;
  await DB.prepare("DELETE FROM ticket_msgs WHERE tid IN (SELECT id FROM tickets WHERE status='geloest' AND updated<?)").bind(lim).run();
  await DB.prepare("DELETE FROM tickets WHERE status='geloest' AND updated<?").bind(lim).run();
  await DB.prepare("DELETE FROM tinst WHERE created<? AND inst NOT IN (SELECT inst FROM tickets)").bind(lim).run();
}

// ---------------------------------------------------------------- Dashboard
const ago = (ts, now) => { const m = Math.max(0, Math.round((now - ts) / 60)); return m < 60 ? `${m} Min.` : m < 1440 ? `${Math.round(m / 60)} Std.` : `${Math.round(m / 1440)} Tg.`; };
const dt = (ts) => { const d = new Date(ts * 1000); return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}. ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
const tierHtml = (t) => (t === "max" ? `<span class="tg" style="background:#3b2f0e;color:#fbbf24">★ Max</span>` : t === "sponsor" ? `<span class="tg" style="background:#0e3b36;color:#2dd4bf">♥ Sponsor</span>` : `<span class="tg" style="background:#2a2a28;color:#a8a79f">Nutzer</span>`);
const stHtml = (s) => `<span class="tg" style="background:${{ offen: "#4a1d1d", arbeit: "#3b2f0e", wartet: "#1e3a5f", geloest: "#143d2a" }[s] || "#2a2a28"};color:${{ offen: "#fca5a5", arbeit: "#fbbf24", wartet: "#93c5fd", geloest: "#86efac" }[s] || "#ccc"}">${e(ST_TXT[s] || s)}</span>`;
export const TICKET_CSS = `.tkm{margin:10px 0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);max-width:760px}.tkm.me{background:#1b2230}.tkm.dev{background:#16302a;margin-left:24px}.tkm small{display:block;color:var(--mut);margin-bottom:4px}.tkm img{max-width:100%;max-height:320px;border-radius:8px;display:block;margin-top:8px}.tkm pre{white-space:pre-wrap;word-break:break-word;margin:0;font:inherit}.tkf textarea{width:100%;min-height:110px;box-sizing:border-box;background:var(--bg2,#1a1a19);color:inherit;border:1px solid var(--line);border-radius:8px;padding:8px;font:inherit}.tkf .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px}.tkd{max-height:300px;overflow:auto;font-size:.78rem}.fcb{margin:10px 0 4px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(0,0,0,.18)}.fch{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.fch a{margin-left:auto}.fcg{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin:10px 0}.fcg>div{border:1px solid var(--line);border-radius:8px;padding:8px}.fcg small{margin:4px 0 0!important;overflow-wrap:anywhere}.fcb ul{margin:4px 0 8px;padding-left:18px}`;

// ---- Bericht aus dem Fehler-Check (Build 31)
export const FC_ERG = { programm: ["Programmfehler", "#4a1d1d", "#fca5a5"], einstellung: ["Einstellung", "#3b2f0e", "#fbbf24"], geraet: ["Gerät", "#3b2412", "#fdba74"], eingriff: ["Eingriff von außen", "#2e2352", "#c4b5fd"], nichts: ["Nichts gefunden", "#143d2a", "#86efac"] };
const ergHtml = (a) => { const x = FC_ERG[a]; return x ? `<span class="tg" style="background:${x[1]};color:${x[2]}">${x[0]}</span>` : ""; };
export function berichtHtml(c, id, n) {
  const Z = { ok: ["✓", "#86efac"], warn: ["!", "#fbbf24"], bad: ["!", "#fca5a5"], na: ["–", "#8b8a84"] }, G = Array.isArray(c.glieder) ? c.glieder : [], E = c.ergebnis || {}, P = c.problem || {};
  const li = (L) => L.map((x) => `<li>${e(typeof x === "string" ? x : x && x.text)}</li>`).join("");
  return `<div class="fcb"><div class="fch"><b>Fehler-Check ${e(c.id)}</b> ${ergHtml(E.art)} <a href="/tickets/${id}/${n}.json" download="${e(line(c.id, 12))}.json">Daten herunterladen</a></div>
<div class="u">${[P.modulname, P.text, P.ort, P.wann, P.davor && "davor: " + P.davor, P.erwartet && "erwartet: " + P.erwartet].filter(Boolean).map(e).join(" · ")}</div>
<div class="fcg">${G.map((g) => { const z = Z[g.art] || Z.na; return `<div><b style="color:${z[1]}">${z[0]} ${e(g.n)}</b>${(g.funde || []).filter((f) => f && f.art !== "na").slice(0, 4).map((f) => `<small${f.art === "bad" ? ` style="color:#fca5a5"` : ""}>${e(f.text)}</small>`).join("") || "<small>nicht geprüft</small>"}</div>`; }).join("")}</div>
${Array.isArray(c.offen) && c.offen.length ? `<div class="u">Nicht prüfbar:</div><ul>${li(c.offen)}</ul>` : ""}<details><summary>Daten ansehen</summary><pre class="tkd">${e(JSON.stringify({ panel: c.panel, daten: c.daten, gekuerzt: c.gekuerzt }, null, 2))}</pre></details></div>`;
}
/** Bericht einer Nachricht als Datei fürs Dashboard */
export async function ticketDashBericht(DB, id, n) {
  if (!TID_RE.test(id) || !(await ticketsReady(DB))) return null;
  const r = await DB.prepare("SELECT diag FROM ticket_msgs WHERE tid=? AND n=?").bind(id, n).first(), o = r && r.diag ? lesen(r.diag) : null;
  return o && o.fehlercheck ? JSON.stringify(o.fehlercheck, null, 1) : null;
}

export async function ticketDash({ DB, env, id, form, query = {}, nowMs }) {
  if (!(await ticketsReady(DB))) return { html: `<div class="c"><div class="empty">Die Tabellen für Tickets fehlen noch (migrate-build29.sql).</div></div>` };
  const now = Math.floor(nowMs / 1000);
  if (form) {
    const act = String(form.get("act") || "");
    if (act === "away") { const t = clean(form.get("text"), 200); if (t) await DB.prepare("INSERT INTO syskv(k, v) VALUES('tickets_away', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(t).run(); else await DB.prepare("DELETE FROM syskv WHERE k='tickets_away'").run(); return { redirect: "/tickets" }; }
    if (!id || !TID_RE.test(id)) return { code: 400 };
    const t = await DB.prepare("SELECT * FROM tickets WHERE id=?").bind(id).first();
    if (!t) return { code: 404 };
    if (act === "del") { await DB.prepare("DELETE FROM ticket_msgs WHERE tid=?").bind(id).run(); await DB.prepare("DELETE FROM tickets WHERE id=?").bind(id).run(); return { redirect: "/tickets" }; }
    if (act === "status") { const st = String(form.get("status") || ""); if (!STATUS.includes(st)) return { code: 400 }; await DB.prepare("UPDATE tickets SET status=?, updated=? WHERE id=?").bind(st, now, id).run(); return { redirect: `/tickets/${id}` }; }
    if (act === "reply") {
      const text = clean(form.get("text"), 4000);
      const f = form.get("bild");
      let img = "";
      if (f && typeof f === "object" && f.size > 0) {
        if (f.size > TK_REPLY_IMG_B64 * 0.74) return { code: 413 };
        const b = new Uint8Array(await f.arrayBuffer());
        if (!(b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)) return { code: 400 };
        let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        img = btoa(s);
      }
      if (!text && !img) return { redirect: `/tickets/${id}` };
      const st = STATUS.includes(String(form.get("status"))) ? String(form.get("status")) : "wartet";
      const n = (await DB.prepare("SELECT COALESCE(MAX(n),0) m FROM ticket_msgs WHERE tid=?").bind(id).first()).m + 1;
      await DB.prepare("INSERT INTO ticket_msgs(tid, n, who, text, ts, img, diag) VALUES(?,?,?,?,?,?,'')").bind(id, n, "dev", text, now, img).run();
      await DB.prepare("UPDATE tickets SET status=?, updated=?, last_dev=?, seen=? WHERE id=?").bind(st, now, now, now, id).run();
      return { redirect: `/tickets/${id}` };
    }
    return { code: 400 };
  }
  if (id) {
    const t = await DB.prepare("SELECT * FROM tickets WHERE id=?").bind(id).first();
    if (!t) return { html: `<div class="c"><div class="empty">Dieses Ticket gibt es nicht (mehr).</div></div>`, code: 404 };
    const ms = (await DB.prepare("SELECT n, who, text, ts, (img!='') hasimg, diag FROM ticket_msgs WHERE tid=? ORDER BY n").bind(id).all()).results;
    const diagHtml = (m) => {
      if (!m.diag) return "";
      const o = lesen(m.diag);
      if (!o) return `<details style="margin:8px 0"><summary>Diagnose anzeigen (unvollständig)</summary><pre class="tkd">${e(m.diag)}</pre></details>`;
      const { fehlercheck: c, ...rest } = o;
      return (c ? berichtHtml(c, id, m.n) : "") + (Object.keys(rest).length ? `<details style="margin:8px 0"><summary>Diagnose anzeigen</summary><pre class="tkd">${e(JSON.stringify(rest, null, 2))}</pre></details>` : "");
    };
    const msg = (m) => `<div class="tkm ${m.who}"><small>${m.who === "me" ? e(t.name || "Nutzer") : "Du"} · ${dt(m.ts)}</small><pre>${e(m.text)}</pre>${m.hasimg ? `<a href="/tickets/${id}/${m.n}.jpg" target="_blank" rel="noopener"><img src="/tickets/${id}/${m.n}.jpg" alt="Bild"></a>` : ""}${diagHtml(m)}</div>`;
    const sel = `<select name="status">${STATUS.map((s) => `<option value="${s}"${s === "wartet" ? " selected" : ""}>${e(ST_TXT[s])}</option>`).join("")}</select>`;
    const html = `<div class="c"><h2>${e(t.subject)} ${stHtml(t.status)}</h2>
<div class="u">#${t.id} · ${e(CAT_TXT[t.cat] || t.cat)} · ${tierHtml(t.tier)}${t.name ? " · " + e(t.name) : ""} · Installation ${e(t.inst.slice(0, 4))} · eröffnet ${dt(t.created)}</div>
${ms.map(msg).join("")}
<form method="post" enctype="multipart/form-data" class="tkf" style="margin-top:14px"><input type="hidden" name="act" value="reply"><textarea name="text" maxlength="4000" placeholder="Antwort an den Nutzer" required></textarea>
<div class="row"><label>Danach: ${sel}</label><label>Bild: <input type="file" name="bild" accept="image/jpeg"></label><button class="b1">Antwort senden</button></div></form>
<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><form method="post" style="display:inline"><input type="hidden" name="act" value="status"><input type="hidden" name="status" value="geloest"><button>Als gelöst schließen</button></form>
<form method="post" style="display:inline"><input type="hidden" name="act" value="status"><input type="hidden" name="status" value="arbeit"><button>In Arbeit</button></form>
<form method="post" style="display:inline" onsubmit="return confirm('Ticket endgültig löschen?')"><input type="hidden" name="act" value="del"><button>Löschen</button></form>
<a href="/tickets">Zur Liste</a></div></div>`;
    return { html };
  }
  const f = ["aktiv", "wartet", "geloest", "alle"].includes(query.f) ? query.f : "aktiv", fe = FC_ERG[query.e] ? query.e : "";
  const rows = (await DB.prepare("SELECT id, inst, tier, name, subject, cat, status, created, updated, last_user, last_dev FROM tickets ORDER BY updated DESC LIMIT 400").all()).results;
  const erg = {};   // jüngstes Ergebnis des Fehler-Checks je Ticket; json_extract scheitert an alten, abgeschnittenen Diagnosen, daher json_valid
  for (const r of (await DB.prepare("SELECT tid, n, json_extract(diag,'$.fehlercheck.ergebnis.art') a FROM ticket_msgs WHERE diag!='' AND json_valid(diag) ORDER BY n").all()).results) if (FC_ERG[r.a]) erg[r.tid] = r.a;
  const list = rows.filter((r) => !fe || erg[r.id] === fe).filter((r) => (f === "alle" ? true : f === "aktiv" ? r.status === "offen" || r.status === "arbeit" : f === "wartet" ? r.status === "wartet" : r.status === "geloest"))
    .sort((a, b) => (f === "aktiv" ? (rank[a.tier] - rank[b.tier]) || (a.last_user - b.last_user) : b.updated - a.updated));
  const cnt = (fn) => rows.filter(fn).length;
  const ln = (k, t, n) => `<a href="/tickets${k === "aktiv" && !fe ? "" : `?f=${k}${fe ? `&e=${fe}` : ""}`}" class="${f === k ? "on" : ""}">${t}${n != null ? ` <small>${n}</small>` : ""}</a>`;
  const away = await kvGet(DB, "tickets_away");
  const body = list.length ? `<table class="et"><tr><th>Ticket</th><th>Stufe</th><th>Status</th><th>Fehler-Check</th><th class="hide">Art</th><th class="num">wartet seit</th></tr>${list.map((r) =>
    `<tr><td><a href="/tickets/${r.id}"><b>${e(r.subject)}</b></a><small>#${r.id}${r.name ? " · " + e(r.name) : ""}</small></td><td>${tierHtml(r.tier)}</td><td>${stHtml(r.status)}</td><td>${ergHtml(erg[r.id]) || "–"}</td><td class="hide">${e(CAT_TXT[r.cat] || r.cat)}</td><td class="num">${r.status === "offen" || r.status === "arbeit" ? ago(r.last_user, now) : "–"}</td></tr>`).join("")}</table>`
    : `<div class="empty">${rows.length ? "Keine Tickets in dieser Ansicht." : "Noch keine Tickets."}</div>`;
  const html = `<div class="bar2"><div class="flt">${ln("aktiv", "Zu bearbeiten", cnt((r) => r.status === "offen" || r.status === "arbeit"))}${ln("wartet", "Wartet auf Nutzer", cnt((r) => r.status === "wartet"))}${ln("geloest", "Gelöst", cnt((r) => r.status === "geloest"))}${ln("alle", "Alle", rows.length)}</div>${Object.keys(erg).length ? `<div class="flt">${Object.entries(FC_ERG).filter(([k]) => Object.values(erg).includes(k)).map(([k, x]) => `<a href="/tickets?f=${f}${fe === k ? "" : `&e=${k}`}" class="${fe === k ? "on" : ""}">${x[0]} <small>${rows.filter((r) => erg[r.id] === k).length}</small></a>`).join("")}</div>` : ""}</div>
<div class="c">${body}</div>
<div class="c"><h2>Abwesend</h2><div class="u">Der Text erscheint im Panel über neuen Tickets. Leer lassen = nicht abwesend.</div>
<form method="post" style="margin-top:8px"><input type="hidden" name="act" value="away"><input name="text" value="${e(away)}" maxlength="200" size="50" placeholder="z. B. Bis Montag im Urlaub"> <button>Speichern</button></form></div>`;
  return { html };
}

/** Bild einer Nachricht fürs Dashboard (nur JPEG, nie als HTML) */
export async function ticketDashImage(DB, id, n) {
  if (!TID_RE.test(id) || !(await ticketsReady(DB))) return null;
  const r = await DB.prepare("SELECT img FROM ticket_msgs WHERE tid=? AND n=?").bind(id, n).first();
  return r && r.img ? Uint8Array.from(atob(r.img), (c) => c.charCodeAt(0)) : null;
}
