// Build 19: Wünsche & „Was kommt“ – Sponsor-Lounge 2.0, Seite „Mitreden“.
//
//   Öffentlich (stats.…):  GET /v1/wishes · POST /v1/wishes/vote · POST /v1/wishes/idea
//   Dashboard (dash.…):    /wuensche – nur hinter Cloudflare Access (Prüfung in worker.js)
//
// Wer abstimmt, trägt nur einen Zufallscode für Wünsche (nicht die Kennung der Statistik). Ideen erscheinen erst nach
// Freigabe im Dashboard. Eine Stimme zählt 1, die eines Max-Sponsors 2 (die Angabe kommt von der Integration – gedacht als
// Gewichtung, nicht als Sicherheit). „Was kommt“ entsteht aus dem Release-Plan: Pakete mit `lounge: ja` in pakete.yml.
const dayMs = 86400000;
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const dmy = (d) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : "–");

export const WISH_MAX_BODY = 2048;
export const WISH_TEXT = 140;
export const WISH_PENDING_PER_RID = 3;      // offene (noch ungeprüfte) Ideen je Zufallscode
export const WISH_IDEAS_PER_DAY = 2;         // neue Ideen je Zufallscode und Tag
export const WISH_OPEN_CAP = 300;            // so viele geprüfte Wünsche gleichzeitig sichtbar
export const WISH_VOTE_GAP = 2;              // Sekunden zwischen zwei Stimmen desselben Codes
export const STATUS = ["neu", "offen", "geplant", "umgesetzt", "abgelehnt"];
const WID_RE = /^[0-9a-f]{10}$/;
const RID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const randomId = () => [...crypto.getRandomValues(new Uint8Array(5))].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function wishesReady(DB) {
  try { await DB.prepare("SELECT 1 FROM wishes LIMIT 1").first(); await DB.prepare("SELECT 1 FROM wvotes LIMIT 1").first(); return true; } catch { return false; }
}
async function kvGet(DB, k) {
  try { const r = await DB.prepare("SELECT v FROM syskv WHERE k=?").bind(k).first(); return r ? JSON.parse(r.v) : null; } catch { return null; }
}
const clean = (t) => String(t ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();

/** „Was kommt“: Pakete mit lounge: ja, die noch nicht in main sind (und die zuletzt übernommenen) */
export function roadmapOf(plan) {
  const out = [];
  for (const p of (plan && plan.pakete) || []) {
    if (!p.lounge) continue;
    const st = String(p.status || "").split(" ")[0];
    const stufe = st === "in-main" ? "da" : st === "nur-next" ? "next" : (p.kanal === "next" ? "next" : "beta");
    out.push({ id: p.id, name: p.lounge_text || p.name, art: p.art, modul: p.modul, kanal: p.kanal, stufe, ab: st === "in-main" ? String(p.status).slice(8, 40) : "" });
  }
  const rank = { beta: 0, next: 1, da: 2 };
  return out.sort((a, b) => rank[a.stufe] - rank[b.stufe] || a.name.localeCompare(b.name)).slice(0, 40);
}

export async function wishList(DB, rid = "") {
  if (!(await wishesReady(DB))) return { ok: true, wishes: [], roadmap: roadmapOf(await kvGet(DB, "rel_plan")), mine: [] };
  const rows = (await DB.prepare("SELECT w.id, w.text, w.status, w.done_in, w.created, COALESCE((SELECT SUM(v.w) FROM wvotes v WHERE v.wid=w.id),0) votes FROM wishes w WHERE w.status IN ('offen','arbeit','geplant','umgesetzt') ORDER BY CASE w.status WHEN 'umgesetzt' THEN 1 ELSE 0 END, votes DESC, w.created DESC LIMIT ?").bind(WISH_OPEN_CAP).all()).results;
  const mine = RID_RE.test(rid) ? (await DB.prepare("SELECT wid FROM wvotes WHERE rid=?").bind(rid).all()).results.map((r) => r.wid) : [];
  const pend = RID_RE.test(rid) ? (await DB.prepare("SELECT COUNT(*) n FROM wishes WHERE rid=? AND status='neu'").bind(rid).first()).n : 0;
  return { ok: true, wishes: rows.map((r) => ({ id: r.id, text: r.text, status: r.status, votes: r.votes, done_in: r.done_in || "", ts: String(r.created || "").slice(0, 10) })), roadmap: roadmapOf(await kvGet(DB, "rel_plan")), mine, pending: pend };
}

export async function wishVote(DB, d, nowMs) {
  const bad = (code, error) => ({ code, body: { ok: false, error } });
  if (!d || typeof d !== "object" || Array.isArray(d) || d.schema !== 1) return bad(400, "format");
  if (typeof d.rid !== "string" || !RID_RE.test(d.rid) || typeof d.id !== "string" || !WID_RE.test(d.id)) return bad(400, "format");
  if (!(await wishesReady(DB))) return bad(404, "unbekannt");
  const w = await DB.prepare("SELECT status FROM wishes WHERE id=?").bind(d.id).first();
  if (!w || !["offen", "arbeit", "geplant"].includes(w.status)) return bad(404, "unbekannt");
  const now = Math.floor(nowMs / 1000);
  const last = await DB.prepare("SELECT MAX(ts) t FROM wvotes WHERE rid=?").bind(d.rid).first();
  if (last && last.t && now - last.t < WISH_VOTE_GAP) return bad(429, "too_many");
  if (d.on === false) await DB.prepare("DELETE FROM wvotes WHERE wid=? AND rid=?").bind(d.id, d.rid).run();
  else await DB.prepare("INSERT INTO wvotes(wid, rid, w, ts) VALUES(?,?,?,?) ON CONFLICT(wid, rid) DO UPDATE SET w=excluded.w, ts=excluded.ts").bind(d.id, d.rid, d.max === true ? 2 : 1, now).run();
  return { code: 200, body: { ok: true } };
}

export async function wishIdea(DB, d, nowMs) {
  const bad = (code, error) => ({ code, body: { ok: false, error } });
  if (!d || typeof d !== "object" || Array.isArray(d) || d.schema !== 1) return bad(400, "format");
  if (typeof d.rid !== "string" || !RID_RE.test(d.rid)) return bad(400, "format");
  const text = clean(d.text);
  if (text.length < 8 || text.length > WISH_TEXT) return bad(400, "text");
  if (!(await wishesReady(DB))) return bad(404, "unbekannt");
  const today = S(nowMs);
  if ((await DB.prepare("SELECT COUNT(*) n FROM wishes WHERE rid=? AND status='neu'").bind(d.rid).first()).n >= WISH_PENDING_PER_RID) return bad(429, "wartet");
  if ((await DB.prepare("SELECT COUNT(*) n FROM wishes WHERE rid=? AND created=?").bind(d.rid, today).first()).n >= WISH_IDEAS_PER_DAY) return bad(429, "heute");
  await DB.prepare("INSERT INTO wishes(id, text, status, rid, mx, created, done_in) VALUES(?,?,?,?,?,?,'')").bind(randomId(), text, "neu", d.rid, d.max === true ? 1 : 0, today).run();
  return { code: 200, body: { ok: true } };
}

export async function wishForget(DB, d) {
  if (!d || typeof d.rid !== "string" || !RID_RE.test(d.rid) || !(await wishesReady(DB))) return { code: 400, body: { ok: false } };
  await DB.prepare("DELETE FROM wvotes WHERE rid=?").bind(d.rid).run();
  await DB.prepare("UPDATE wishes SET rid='' WHERE rid=?").bind(d.rid).run();
  return { code: 200, body: { ok: true } };
}

// ---------------------------------------------------------------- Dashboard
export async function wishDash({ DB, form }) {
  if (!(await wishesReady(DB))) return { html: `<div class="c"><div class="empty">Die Tabellen für Wünsche fehlen noch (migrate-build19.sql).</div></div>` };
  let ok = "";
  if (form) {
    const id = String(form.get("id") || ""), act = String(form.get("act") || "");
    if (!WID_RE.test(id)) return { code: 400 };
    const map = { frei: "offen", ab: "abgelehnt", plan: "geplant", arbeit: "arbeit", fertig: "umgesetzt", zurueck: "neu" };
    if (act === "del") await DB.prepare("DELETE FROM wishes WHERE id=?").bind(id).run();
    else if (map[act]) {
      const done = act === "fertig" ? clean(form.get("done_in")).slice(0, 30) : "";
      await DB.prepare("UPDATE wishes SET status=?, done_in=? WHERE id=?").bind(map[act], done, id).run();
      if (act === "ab" || act === "zurueck") await DB.prepare("DELETE FROM wvotes WHERE wid=?").bind(id).run();
    } else return { code: 400 };
    return { redirect: "/wuensche" };
  }
  const rows = (await DB.prepare("SELECT w.*, COALESCE((SELECT SUM(v.w) FROM wvotes v WHERE v.wid=w.id),0) votes, (SELECT COUNT(*) FROM wvotes v WHERE v.wid=w.id) n FROM wishes w ORDER BY created DESC LIMIT 400").all()).results;
  const btn = (id, act, t, extra = "") => `<form method="post" style="display:inline"><input type="hidden" name="id" value="${e(id)}"><input type="hidden" name="act" value="${act}">${extra}<button>${t}</button></form>`;
  const card = (title, list, fn) => `<div class="c"><h2>${title} <small>${list.length}</small></h2>${list.length ? list.map(fn).join("") : `<div class="empty">Nichts.</div>`}</div>`;
  const line = (r) => `<div class="rp" style="cursor:default"><div><b>${e(r.text)}</b><br><small>${dmy(r.created)}${r.mx ? " · von Max" : ""}${r.status !== "neu" ? ` · ${r.votes} Punkte (${r.n} Stimmen)` : ""}${r.done_in ? ` · in ${e(r.done_in)}` : ""}</small></div></div>`;
  const neu = rows.filter((r) => r.status === "neu"), off = rows.filter((r) => r.status === "offen"), pl = rows.filter((r) => r.status === "geplant"), ar = rows.filter((r) => r.status === "arbeit"), um = rows.filter((r) => r.status === "umgesetzt");
  const html = `${ok}${card("Neue Ideen – zur Prüfung", neu, (r) => `${line(r)}<div>${btn(r.id, "frei", "Freigeben")} ${btn(r.id, "ab", "Ablehnen")}</div>`)}
${card("Offen – es wird abgestimmt", off, (r) => `${line(r)}<div>${btn(r.id, "plan", "Geplant")} ${btn(r.id, "arbeit", "In Arbeit")} ${btn(r.id, "fertig", "Umgesetzt", `<input name="done_in" placeholder="Version" size="10">`)} ${btn(r.id, "ab", "Ablehnen")} ${btn(r.id, "zurueck", "Zurück zur Prüfung")}</div>`)}
${card("In Arbeit", ar, (r) => `${line(r)}<div>${btn(r.id, "fertig", "Umgesetzt", `<input name="done_in" placeholder="Version" size="10">`)} ${btn(r.id, "plan", "Zurück auf geplant")} ${btn(r.id, "frei", "Wieder offen")}</div>`)}
${card("Geplant", pl, (r) => `${line(r)}<div>${btn(r.id, "arbeit", "In Arbeit")} ${btn(r.id, "fertig", "Umgesetzt", `<input name="done_in" placeholder="Version" size="10">`)} ${btn(r.id, "frei", "Wieder offen")}</div>`)}
${card("Umgesetzt", um, (r) => `${line(r)}<div>${btn(r.id, "frei", "Wieder offen")} ${btn(r.id, "del", "Löschen")}</div>`)}`;
  return { html };
}
