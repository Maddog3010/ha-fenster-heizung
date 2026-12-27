// Build 32: Reiter „Server“ – Tickets, Fehler-Checks, Abstürze und Versionen vom eigenen Server (Repository strom-waerme-server).
//
//   Öffentlich (stats.…):  POST /v1/server/tickets/new · reply · close · poll · forget   POST /v1/server/stand · absturz · vergiss
//   Dashboard (dash.…):    /server, /server/checks, /server/tickets, /server/tickets/<id>, /server/abstuerze, /server/versionen – nur hinter Cloudflare Access
//
// Alles liegt in eigenen Tabellen (srv_*). Die Integration und ihre Reiter bleiben davon unberührt.
// Tickets sind anonym: Zufallsnummer mit Geheimnis (nur als Hash gespeichert). Keine IP-Adresse, kein Name, kein User-Agent.
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const HEX16 = /^[0-9a-f]{16}$/, TID = /^[0-9a-f]{10}$/, VER = /^\d{1,5}\.\d{1,4}\.\d{1,4}$/;
const clean = (t, n) => String(t ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\r\n?/g, "\n").trim().slice(0, n);
const line = (t, n) => clean(t, n * 2).replace(/\s+/g, " ").slice(0, n);
const bad = (code, error) => ({ code, body: { ok: false, error } });
const gut = (x = {}) => ({ code: 200, body: { ok: true, ...x } });
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const zufall = () => [...crypto.getRandomValues(new Uint8Array(5))].map((x) => x.toString(16).padStart(2, "0")).join("");

export const SRV_MAX_BODY = 2_300_000;
export const SRV = { text: 2000, betreff: 80, bild: 1_500_000, bericht: 60_000, stunde: 6, tag: 20, offen: 10, msgs: 200, alleStunde: 120, alleTag: 600, neueNummernTag: 200, absturzTag: 2000, tage: 180 };
const CAT = { fehler: "Fehler", frage: "Frage", wunsch: "Wunsch" };
const ST = { offen: "Offen", arbeit: "In Arbeit", wartet: "Wartet auf Nutzer", geloest: "Gelöst" };
const ERG = { programm: "Verdacht Programmfehler", geraet: "Gerät oder Netz", einstellung: "Einstellung", nichts: "Nichts gefunden" };
const AUF = { proxmox: "Proxmox", docker: "Docker", ha: "HA-App", pi: "Raspberry Pi", linux: "Linux" };
const auf = (x) => (Object.hasOwn(AUF, x) ? x : "");

const eins = (DB, sql, ...a) => DB.prepare(sql).bind(...a).first();
const alle = async (DB, sql, ...a) => (await DB.prepare(sql).bind(...a).all()).results;
const tu = (DB, sql, ...a) => DB.prepare(sql).bind(...a).run();
const da = async (DB) => { try { await DB.prepare("SELECT 1 FROM srv_inst LIMIT 1").first(); await DB.prepare("SELECT 1 FROM srv_absturz LIMIT 1").first(); return true; } catch { return false; } };

// ---------------------------------------------------------------- Öffentlich
async function ausweis(DB, d, now, anlegen) {
  if (!HEX16.test(String(d.inst || "")) || typeof d.secret !== "string" || d.secret.length < 20 || d.secret.length > 80) return { err: bad(400, "format") };
  const h = await sha(d.secret), r = await eins(DB, "SELECT sh, gesperrt FROM srv_inst WHERE inst=?", d.inst);
  if (r) return r.sh !== h ? { err: bad(403, "forbidden") } : r.gesperrt ? { err: bad(403, "gesperrt") } : { inst: d.inst };
  if (!anlegen) return { err: bad(404, "unbekannt") };
  // Nummern lassen sich beliebig erzeugen, deshalb zusätzlich eine Grenze für alle zusammen
  if ((await eins(DB, "SELECT COUNT(*) n FROM srv_inst WHERE created>?", now - 86400)).n >= SRV.neueNummernTag) return { err: bad(429, "voll") };
  await tu(DB, "INSERT INTO srv_inst(inst, sh, created) VALUES(?,?,?)", d.inst, h, now);
  return { inst: d.inst };
}
function bild(b) {
  if (b == null || b === "") return "";
  return typeof b === "string" && b.length <= SRV.bild && b.startsWith("/9j/") && /^[A-Za-z0-9+/]+={0,2}$/.test(b) ? b : null;   // nur JPEG
}
/** Bericht nur ganz oder gar nicht: Mitten im Text abgeschnitten wäre er nicht mehr lesbar. */
function berichtVon(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return { t: "" };
  const t = JSON.stringify(b);
  if (t.length > SRV.bericht) return { t: "" };
  return { t, erg: Object.hasOwn(ERG, b.ergebnis) ? b.ergebnis : "", punkt: line(b.punkt, 40), nr: /^FC-[2-9A-Z]{4}$/.test(b.nummer) ? b.nummer : "" };
}
async function grenze(DB, inst, now) {
  const z = async (seit) => eins(DB, "SELECT COUNT(*) n, COALESCE(SUM(t.inst=?),0) i FROM srv_msgs m JOIN srv_tickets t ON t.id=m.tid WHERE m.who='me' AND m.ts>?", inst, seit);
  const h = await z(now - 3600), t = await z(now - 86400);
  return h.i >= SRV.stunde || t.i >= SRV.tag ? bad(429, "too_many") : h.n >= SRV.alleStunde || t.n >= SRV.alleTag ? bad(429, "voll") : null;
}
const schonDa = (DB, inst, nonce) => (nonce ? eins(DB, "SELECT m.tid id, m.ts FROM srv_msgs m JOIN srv_tickets t ON t.id=m.tid WHERE t.inst=? AND m.nonce=?", inst, nonce) : null);
async function hinweis(env, text, fetcher = fetch) {
  if (!env || !env.BOT_TOKEN || !env.ADMIN_CHAT_ID) return;
  try {
    await fetcher(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: env.ADMIN_CHAT_ID, text: ("🖥 <b>Server</b> · " + text).slice(0, 1000), parse_mode: "HTML", disable_web_page_preview: true }) });
  } catch { /* ein Hinweis darf nie stören */ }
}
const abwesend = async (DB) => { try { return clean((await DB.prepare("SELECT v FROM syskv WHERE k='tickets_away'").first())?.v, 200); } catch { return ""; } };
const nonceVon = (d) => (/^[0-9-]{3,40}$/.test(String(d.nonce || "")) ? d.nonce : "");

const RUF = {
  async "tickets/new"(DB, env, d, now, x) {
    const subject = line(d.subject, SRV.betreff), text = clean(d.text, SRV.text), img = bild(d.image), b = berichtVon(d.bericht), cat = Object.hasOwn(CAT, d.cat) ? d.cat : "frage";
    if (subject.length < 3) return bad(400, "subject");
    if (img === null) return bad(400, "image");
    if (!text && !img && !b.t) return bad(400, "empty");
    const a = await ausweis(DB, d, now, true);
    if (a.err) return a.err;
    const nonce = nonceVon(d), alt = await schonDa(DB, a.inst, nonce);
    if (alt) return gut({ id: alt.id, ts: alt.ts });
    const g = await grenze(DB, a.inst, now);
    if (g) return g;
    if ((await eins(DB, "SELECT COUNT(*) n FROM srv_tickets WHERE inst=? AND status!='geloest'", a.inst)).n >= SRV.offen) return bad(429, "zu_viele_offen");
    const id = zufall();
    await DB.batch([
      DB.prepare("INSERT INTO srv_tickets(id, inst, subject, cat, version, laeuft, ergebnis, punkt, nummer, created, updated) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(id, a.inst, subject, cat, VER.test(d.version) ? d.version : "", auf(d.laeuft), b.erg || "", b.punkt || "", b.nr || "", now, now),
      DB.prepare("INSERT INTO srv_msgs(tid, n, who, text, ts, img, bericht, nonce) VALUES(?,1,'me',?,?,?,?,?)").bind(id, text, now, img, b.t, nonce)]);
    await hinweis(env, `${CAT[cat]}: ${e(subject)}${b.erg ? `\nFehler-Check: ${ERG[b.erg]}` : ""}\nhttps://${env?.DASH_HOST || "dash.stromwaerme.dev"}/server/tickets/${id}`, x.fetcher);
    return gut({ id, ts: now, away: await abwesend(DB) });
  },
  async "tickets/reply"(DB, env, d, now, x) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err;
    const t = TID.test(String(d.id || "")) && await eins(DB, "SELECT * FROM srv_tickets WHERE id=? AND inst=?", d.id, a.inst);
    if (!t) return bad(404, "unbekannt");
    const text = clean(d.text, SRV.text), img = bild(d.image), nonce = nonceVon(d);
    if (img === null) return bad(400, "image");
    if (!text && !img) return bad(400, "empty");
    if (await schonDa(DB, a.inst, nonce)) return gut({ id: t.id });
    const g = await grenze(DB, a.inst, now), n = (await eins(DB, "SELECT MAX(n) m FROM srv_msgs WHERE tid=?", t.id)).m + 1;
    if (g || n > SRV.msgs) return g || bad(429, "too_many");
    await DB.batch([DB.prepare("INSERT INTO srv_msgs(tid, n, who, text, ts, img, nonce) VALUES(?,?,'me',?,?,?,?)").bind(t.id, n, text, now, img, nonce),
      DB.prepare("UPDATE srv_tickets SET updated=?, status=CASE status WHEN 'arbeit' THEN 'arbeit' ELSE 'offen' END WHERE id=?").bind(now, t.id)]);
    await hinweis(env, `Antwort zu „${e(t.subject)}“\nhttps://${env?.DASH_HOST || "dash.stromwaerme.dev"}/server/tickets/${t.id}`, x.fetcher);
    return gut({ id: t.id });
  },
  async "tickets/close"(DB, env, d, now) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err;
    if (!TID.test(String(d.id || "")) || !(await eins(DB, "SELECT 1 x FROM srv_tickets WHERE id=? AND inst=?", d.id, a.inst))) return bad(404, "unbekannt");
    await tu(DB, "UPDATE srv_tickets SET status='geloest', updated=? WHERE id=?", now, d.id);
    return gut();
  },
  async "tickets/poll"(DB, env, d, now) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err;
    const seit = Number.isInteger(d.since) && d.since > 0 ? d.since : 0;
    const ts = await alle(DB, "SELECT id, status, fixed FROM srv_tickets WHERE inst=? AND updated>=? ORDER BY updated DESC LIMIT 50", a.inst, seit), aus = [];
    for (const t of ts) aus.push({ ...t, msgs: await alle(DB, "SELECT n, who, text, ts FROM srv_msgs WHERE tid=? AND who='dev' AND ts>=? ORDER BY n", t.id, seit) });
    return gut({ tickets: aus, now, away: await abwesend(DB) });
  },
  async "tickets/forget"(DB, env, d, now) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err.body.error === "unbekannt" ? gut() : a.err;
    await DB.batch([DB.prepare("DELETE FROM srv_msgs WHERE tid IN (SELECT id FROM srv_tickets WHERE inst=?)").bind(a.inst), DB.prepare("DELETE FROM srv_tickets WHERE inst=?").bind(a.inst), DB.prepare("DELETE FROM srv_inst WHERE inst=?").bind(a.inst)]);
    return gut();
  },
  async stand(DB, env, d, now) {
    if (!HEX16.test(String(d.nr || "")) || !VER.test(String(d.version || "")) || !["beta", "stabil"].includes(d.kanal)) return bad(400, "format");
    const heute = S(now * 1000);
    if (!(await eins(DB, "SELECT 1 x FROM srv_stand WHERE nr=?", d.nr)) && (await eins(DB, "SELECT COUNT(*) n FROM srv_stand WHERE erst=?", heute)).n >= SRV.neueNummernTag) return bad(429, "voll");
    await tu(DB, "INSERT INTO srv_stand(nr, version, kanal, laeuft, erst, zuletzt) VALUES(?,?,?,?,?,?) ON CONFLICT(nr) DO UPDATE SET version=excluded.version, kanal=excluded.kanal, laeuft=excluded.laeuft, zuletzt=excluded.zuletzt", d.nr, d.version, d.kanal, auf(d.laeuft), heute, heute);
    return gut();
  },
  async absturz(DB, env, d, now) {
    if (!HEX16.test(String(d.nr || "")) || !VER.test(String(d.version || "")) || !Array.isArray(d.zeilen)) return bad(400, "format");
    if (!(await eins(DB, "SELECT 1 x FROM srv_stand WHERE nr=?", d.nr))) return bad(403, "forbidden");
    const z = d.zeilen.slice(-20).map((x) => line(x, 300)).filter(Boolean);
    if (!z.length) return gut();
    const kern = z.slice(-3).join("\n").replace(/\d+/g, "#"), fp = (await sha(d.version + "\n" + kern)).slice(0, 12);   // gleiche letzte Zeilen = gleicher Absturz
    if ((await eins(DB, "SELECT COUNT(*) n FROM srv_absturz WHERE zuletzt>?", now - 86400)).n >= SRV.absturzTag) return bad(429, "voll");
    await tu(DB, "INSERT INTO srv_absturz(fp, nr, version, laeuft, zeilen, erst, zuletzt) VALUES(?,?,?,?,?,?,?) ON CONFLICT(fp, nr) DO UPDATE SET n=n+1, zuletzt=excluded.zuletzt", fp, d.nr, d.version, auf(d.laeuft), z.join("\n"), now, now);
    return gut();
  },
  async vergiss(DB, env, d) {
    if (!HEX16.test(String(d.nr || ""))) return bad(400, "format");
    await DB.batch([DB.prepare("DELETE FROM srv_stand WHERE nr=?").bind(d.nr), DB.prepare("DELETE FROM srv_absturz WHERE nr=?").bind(d.nr)]);
    return gut();
  },
};
export async function serverIngest(DB, env, weg, d, nowMs, x = {}) {
  const f = Object.hasOwn(RUF, weg) ? RUF[weg] : null;
  if (!f) return bad(404, "weg");
  if (!d || typeof d !== "object" || Array.isArray(d)) return bad(400, "format");
  if (!(await da(DB))) return bad(503, "migration");
  return f(DB, env, d, Math.floor(nowMs / 1000), x);
}
export async function serverCleanup(DB, nowMs) {
  if (!(await da(DB))) return;
  const cut = Math.floor(nowMs / 1000) - SRV.tage * 86400, tag = S(cut * 1000);
  await DB.batch([
    DB.prepare("DELETE FROM srv_msgs WHERE tid IN (SELECT id FROM srv_tickets WHERE status='geloest' AND updated<?)").bind(cut), DB.prepare("DELETE FROM srv_tickets WHERE status='geloest' AND updated<?").bind(cut),
    DB.prepare("DELETE FROM srv_inst WHERE gesperrt=0 AND created<? AND inst NOT IN (SELECT inst FROM srv_tickets)").bind(cut),
    DB.prepare("DELETE FROM srv_stand WHERE zuletzt<?").bind(tag), DB.prepare("DELETE FROM srv_absturz WHERE zuletzt<?").bind(cut)]);
}

// ---------------------------------------------------------------- Dashboard
export const SERVER_CSS = `.w>.tabs a[href="/app"]{margin-bottom:12px}.sub{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}.sub a{padding:7px 14px;border-radius:12px;border:1px solid var(--line);color:var(--tx2);font-weight:600;text-decoration:none}.sub .on{background:#818cf8;color:#0f1419;border-color:#818cf8}
.sv{margin-top:12px}.sv table{width:100%;border-collapse:collapse}.sv th{text-align:left;color:var(--mut);font-size:.8rem;padding:6px 8px;border-bottom:1px solid var(--line)}.sv td{padding:9px 8px;border-bottom:1px solid var(--line2);vertical-align:middle}.sv tr:last-child td{border-bottom:0}.sv td small{display:block;color:var(--mut)}.sv a{color:inherit;font-weight:700}
.sg{display:inline-block;padding:2px 10px;border-radius:99px;font-size:.8rem;font-weight:700;white-space:nowrap}.pt{display:inline-block;width:10px;height:10px;border-radius:9px;margin-right:8px}.sv pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px 14px;font:12.5px/1.55 ui-monospace,monospace;max-height:420px;overflow:auto}
.s2{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:12px;margin-top:12px}.s2>div{display:grid;gap:12px;align-content:start;min-width:0}.nm{padding:10px 14px;border-radius:16px;background:var(--bg);border:1px solid var(--line);margin:0 0 8px;max-width:88%;white-space:pre-wrap;overflow-wrap:anywhere}.nm.dev{margin-left:auto;background:rgba(129,140,248,.18)}.nm small{display:block;color:var(--mut);margin-top:3px}.nm img{max-width:100%;border-radius:10px;display:block;margin-bottom:6px}
.sv textarea,.sv input[type=text],.sv select{width:100%;background:var(--bg);color:var(--tx);border:1px solid var(--line);border-radius:12px;padding:9px 12px;font:inherit}.sv form{display:grid;gap:9px;margin:0 0 12px}.sb{display:inline-block;padding:8px 15px;border-radius:12px;font:inherit;font-weight:700;border:1px solid var(--line);background:var(--line2);color:var(--tx);cursor:pointer;text-decoration:none}.sb.h{background:#818cf8;color:#0f1419;border-color:#818cf8}@media(max-width:900px){.s2{grid-template-columns:1fr}.sv .hide{display:none}}`;
const tg = (t, b, f) => `<span class="sg" style="background:${b};color:${f}">${e(t)}</span>`;
const ERGF = { programm: ["#7f1d1d", "#fecaca"], geraet: ["#7c2d12", "#fdba74"], einstellung: ["#1e3a8a", "#bfdbfe"], nichts: ["#334155", "#e2e8f0"] }, CATF = { fehler: ["#7f1d1d", "#fecaca"], frage: ["#1e3a8a", "#bfdbfe"], wunsch: ["#713f12", "#fde68a"] }, STF = { offen: ["#7f1d1d", "#fecaca"], arbeit: ["#713f12", "#fde68a"], wartet: ["#1e3a5f", "#bfdbfe"], geloest: ["#14532d", "#bbf7d0"] };
const ergTag = (x) => (x ? tg(ERG[x], ...ERGF[x]) : ""), stTag = (t) => (t.fixed ? tg("Behoben in " + t.fixed, ...STF.geloest) : tg(ST[t.status] || t.status, ...(STF[t.status] || STF.offen)));
/** Kurzname aus der Zufallsnummer, damit mehrere Tickets eines Servers erkennbar zusammengehören */
const wer = (inst) => `<i class="pt" style="background:hsl(${parseInt(inst.slice(0, 4), 16) % 360} 70% 62%)"></i>Nutzer ${e(inst.slice(0, 4).toUpperCase())}`;
const vor = (ts, now) => { const m = Math.max(0, Math.floor((now - ts) / 60)); return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.floor(m / 60)} Std.` : m < 2880 ? "gestern" : `vor ${Math.floor(m / 1440)} Tagen`; };
const leer = (t) => `<div class="empty">${t}</div>`;
const SUB = [["", "Überblick"], ["checks", "Fehler-Checks"], ["tickets", "Tickets"], ["abstuerze", "Abstürze"], ["versionen", "Versionen"]];
const vkey = (v) => v.split(".").map((x) => x.padStart(5, "0")).join(".");

const listeT = (l, now, check) => (l.length ? `<table><tr><th>${check ? "Bericht" : "Von"}</th><th>${check ? "Problem" : "Betreff"}</th><th>${check ? "Ergebnis" : "Art"}</th><th class="hide">Version</th><th class="hide">Läuft auf</th><th class="hide">Wann</th><th>Status</th></tr>${l.map((t) => `<tr><td>${check ? `<b>${e(t.nummer || "–")}</b>` : wer(t.inst)}</td><td><a href="/server/tickets/${t.id}">${e(t.subject)}</a><small>${check ? wer(t.inst) : t.ergebnis ? "Fehler-Check: " + e(ERG[t.ergebnis]) : "ohne Bericht"}</small></td><td>${check ? ergTag(t.ergebnis) : tg(CAT[t.cat], ...CATF[t.cat])}</td><td class="hide">${e(t.version || "–")}</td><td class="hide">${e(AUF[t.laeuft] || "–")}</td><td class="hide">${vor(t.updated, now)}</td><td>${stTag(t)}</td></tr>`).join("")}</table>` : leer("Hier ist noch nichts angekommen."));

/** → { html, code } | { redirect } | { datei } | { jpg }; weg = Teil hinter /server/ */
export async function serverDash({ DB, weg = "", form = null, query = {}, nowMs }) {
  const now = Math.floor(nowMs / 1000), [teil, id, extra] = weg.split("/");
  if (!(await da(DB))) return { html: `<div class="c sv"><h2>Datenbank noch nicht erweitert</h2><p>Einmal ausführen: <code>npx wrangler d1 execute stats --remote --file migrate-build32.sql</code></p></div>` };
  const sub = (on) => `<div class="sub">${SUB.map(([p, t]) => `<a href="/server${p ? "/" + p : ""}" class="${p === on ? "on" : ""}"${p === on ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</div>`;

  if (teil === "tickets" && id) {
    const t = TID.test(id) && await eins(DB, "SELECT * FROM srv_tickets WHERE id=?", id);
    if (!t) return { html: sub("tickets") + `<div class="c sv">${leer("Dieses Ticket gibt es nicht mehr.")}</div>`, code: 404 };
    if (form) {
      const act = String(form.get("act") || ""), text = clean(form.get("text"), 4000), v = String(form.get("version") || "").trim();
      const antwort = async (tx) => tu(DB, "INSERT INTO srv_msgs(tid, n, who, text, ts) SELECT ?, MAX(n)+1, 'dev', ?, ? FROM srv_msgs WHERE tid=?", id, tx, now, id);
      if (act === "antwort" && text) { await antwort(text); await tu(DB, "UPDATE srv_tickets SET status='wartet', updated=? WHERE id=?", now, id); }
      else if (act === "status" && Object.hasOwn(ST, form.get("status"))) await tu(DB, "UPDATE srv_tickets SET status=?, updated=? WHERE id=?", form.get("status"), now, id);
      else if (act === "behoben") {
        if (!VER.test(v)) return { redirect: `/server/tickets/${id}?h=version` };
        await antwort(text || `Behoben in ${v}.`); await tu(DB, "UPDATE srv_tickets SET fixed=?, status='geloest', updated=? WHERE id=?", v, now, id);
      } else if (act === "sperren") await tu(DB, "UPDATE srv_inst SET gesperrt=1-gesperrt WHERE inst=?", t.inst);
      else if (act === "loeschen") { await DB.batch([DB.prepare("DELETE FROM srv_msgs WHERE tid=?").bind(id), DB.prepare("DELETE FROM srv_tickets WHERE id=?").bind(id)]); return { redirect: "/server/tickets" }; }
      return { redirect: `/server/tickets/${id}` };
    }
    const m = await alle(DB, "SELECT * FROM srv_msgs WHERE tid=? ORDER BY n", id), roh = m.find((x) => x.bericht)?.bericht || "";
    if (extra === "bericht.json") return roh ? { datei: { name: `${t.nummer || "bericht-" + id}.json`, body: JSON.stringify(JSON.parse(roh), null, 1) } } : { code: 404 };
    const bm = /^(\d{1,3})\.jpg$/.exec(extra || "");
    if (bm) { const b = m.find((x) => x.n === +bm[1])?.img; return b ? { jpg: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) } : { code: 404 }; }
    if (extra) return { code: 404 };
    let b = null; try { b = roh ? JSON.parse(roh) : null; } catch { /* ungültig: nur nicht zeigen */ }
    const kette = Array.isArray(b?.kette) ? b.kette.filter((g) => g && typeof g === "object").slice(0, 20) : [], sperre = (await eins(DB, "SELECT gesperrt FROM srv_inst WHERE inst=?", t.inst))?.gesperrt;
    const gleich = t.punkt ? await alle(DB, "SELECT id, subject, version, updated FROM srv_tickets WHERE punkt=? AND ergebnis=? AND id!=? ORDER BY updated DESC LIMIT 5", t.punkt, t.ergebnis, id) : [];
    return { html: `${sub(t.ergebnis ? "checks" : "tickets")}<div class="c sv"><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center"><div><h2 style="font-size:1.35rem">${e(t.subject)}</h2><div class="u">${wer(t.inst)} · ${CAT[t.cat]}${t.nummer ? " · " + e(t.nummer) : ""} · ${e(t.version || "Version unbekannt")}${t.laeuft ? " · " + AUF[t.laeuft] : ""} · ${vor(t.created, now)}</div></div><div>${ergTag(t.ergebnis)} ${stTag(t)}</div></div></div>
<div class="s2"><div>${kette.length ? `<div class="c sv" style="margin:0"><h2>Prüfkette</h2><table>${kette.map((g, i) => `<tr><td style="width:150px"><i class="pt" style="background:${g.ok === false ? "#f87171" : g.ok ? "#34d399" : "#94a3b8"}"></i><b>${i + 1} · ${e(line(g.name, 40))}</b></td><td>${g.ok === false ? "<b>stimmt nicht:</b> " : ""}${e(line(g.text, 300))}</td></tr>`).join("")}</table></div>` : ""}
<div class="c sv" style="margin:0"><h2>Verlauf</h2>${m.map((x) => `<div class="nm ${x.who === "dev" ? "dev" : ""}">${x.img ? `<img alt="Bild vom Nutzer" src="/server/tickets/${id}/${x.n}.jpg">` : ""}${e(x.text) || (x.bericht ? "Bericht vom Fehler-Check" : "")}<small>${x.who === "dev" ? "Du" : "Nutzer"} · ${vor(x.ts, now)}</small></div>`).join("")}</div>
${b ? `<div class="c sv" style="margin:0"><h2>Ganzer Bericht</h2><pre>${e(JSON.stringify(b, null, 1))}</pre></div>` : ""}</div>
<div><div class="c sv" style="margin:0"><h2>Antworten</h2><form method="post"><textarea name="text" rows="5" maxlength="4000" required aria-label="Antwort"></textarea><button class="sb h" name="act" value="antwort">Senden</button></form><p class="u">Die Antwort erscheint im Server des Nutzers, meist innerhalb von 15 Minuten.</p></div>
<div class="c sv" style="margin:0"><h2>Behoben</h2>${query.h === "version" ? '<p style="color:var(--red)">Bitte eine Version wie 0.1.1 eintragen.</p>' : ""}<form method="post"><input type="text" name="version" placeholder="0.1.1" value="${e(t.fixed)}" required aria-label="Behoben in Version"><button class="sb h" name="act" value="behoben">Behoben in dieser Version</button></form>${roh ? `<a class="sb" href="/server/tickets/${id}/bericht.json">Bericht laden</a>` : ""}</div>
${gleich.length ? `<div class="c sv" style="margin:0"><h2>Gleiches Ergebnis</h2>${gleich.map((g) => `<p style="margin:0 0 6px"><a href="/server/tickets/${g.id}">${e(g.subject)}</a><br><span class="u">${e(g.version)} · ${vor(g.updated, now)}</span></p>`).join("")}</div>` : ""}
<div class="c sv" style="margin:0"><h2>Verwalten</h2><form method="post"><select name="status" aria-label="Status">${Object.entries(ST).map(([k, v]) => `<option value="${k}"${k === t.status ? " selected" : ""}>${v}</option>`).join("")}</select><button class="sb" name="act" value="status">Status setzen</button></form><form method="post"><button class="sb" name="act" value="sperren">${sperre ? "Nummer entsperren" : "Nummer sperren"}</button></form><details><summary>Ticket löschen</summary><form method="post" style="margin-top:8px"><button class="sb" name="act" value="loeschen">Endgültig löschen</button></form></details></div></div></div>` };
  }
  if (teil === "abstuerze") {
    if (form) { if (/^[0-9a-f]{12}$/.test(String(form.get("fp") || ""))) await tu(DB, "UPDATE srv_absturz SET erledigt=1 WHERE fp=?", form.get("fp")); return { redirect: "/server/abstuerze" }; }
    const l = await alle(DB, "SELECT fp, version, SUM(n) n, COUNT(*) s, MAX(zuletzt) zuletzt, MAX(zeilen) zeilen, MIN(erledigt) erledigt FROM srv_absturz GROUP BY fp ORDER BY erledigt, zuletzt DESC LIMIT 50");
    return { html: sub("abstuerze") + (l.length ? l.map((x) => `<div class="c sv"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h2>${e(line(x.zeilen.split("\n").pop(), 140))}</h2><div class="u">${e(x.version)} · ${x.s} Server · ${x.n}× · ${vor(x.zuletzt, now)}</div></div>${x.erledigt ? tg("Erledigt", ...STF.geloest) : `<form method="post" style="margin:0"><input type="hidden" name="fp" value="${x.fp}"><button class="sb">Erledigt</button></form>`}</div><details><summary>Ausgabe</summary><pre>${e(x.zeilen)}</pre></details></div>`).join("") : `<div class="c sv">${leer("Keine Abstürze gemeldet.")}</div>`) };
  }
  const seit = S(nowMs - 29 * 86400e3), stand = await alle(DB, "SELECT version, kanal, laeuft, COUNT(*) n FROM srv_stand WHERE zuletzt>=? GROUP BY version, kanal, laeuft", seit), summe = stand.reduce((a, x) => a + x.n, 0);
  const nach = (k) => Object.entries(stand.reduce((a, x) => ({ ...a, [x[k]]: (a[x[k]] || 0) + x.n }), {})), vers = nach("version").sort((a, b) => (vkey(a[0]) < vkey(b[0]) ? 1 : -1));
  if (teil === "versionen") {
    const tab = (t, r) => `<div class="c sv"><h2>${t}</h2><table>${r.map(([k, n]) => `<tr><td style="width:160px"><b>${e(k)}</b></td><td><div style="height:14px;border-radius:7px;background:#818cf8;width:${Math.max(2, Math.round((100 * n) / summe))}%"></div></td><td style="width:110px">${n} · ${Math.round((100 * n) / summe)} %</td></tr>`).join("")}</table></div>`;
    return { html: sub("versionen") + (summe ? tab("Versionen, letzte 30 Tage", vers) + tab("Läuft auf", nach("laeuft").map(([k, n]) => [AUF[k] || "unbekannt", n]).sort((a, b) => b[1] - a[1])) + tab("Kanal", nach("kanal").map(([k, n]) => [k === "beta" ? "Beta" : "Stabil", n])) : `<div class="c sv">${leer("Noch keine Meldung. Es zählen nur Server, die zugestimmt haben.")}</div>`) };
  }
  if (teil && !["tickets", "checks"].includes(teil)) return { code: 404 };
  const offen = query.alle ? "" : "status!='geloest'", art = Object.hasOwn(ERG, query.e) ? query.e : "";
  const l = await alle(DB, `SELECT * FROM srv_tickets WHERE ${[offen, teil === "checks" ? "ergebnis!=''" : "", art ? "ergebnis=?" : ""].filter(Boolean).join(" AND ") || "1"} ORDER BY updated DESC LIMIT 200`, ...(art ? [art] : []));
  const flt = `<div class="sub" style="margin:0 0 8px"><a href="?" class="${query.alle ? "" : "on"}">Offene</a><a href="?alle=1" class="${query.alle ? "on" : ""}">Alle</a>${teil === "checks" ? Object.entries(ERG).map(([k, t]) => `<a href="?e=${k}${query.alle ? "&alle=1" : ""}" class="${art === k ? "on" : ""}">${t}</a>`).join("") : ""}</div>`;
  if (teil) return { html: `${sub(teil)}<div class="c sv"><h2>${teil === "checks" ? "Fehler-Checks" : "Tickets von allen Servern"}</h2>${flt}${listeT(l, now, teil === "checks")}</div>` };
  const v = l.filter((t) => t.ergebnis === "programm"), abst = (await eins(DB, "SELECT COUNT(DISTINCT fp) n FROM srv_absturz WHERE erledigt=0")).n, k = (t, n, s) => `<div class="c"><div class="t">${t}</div><div class="n">${n}</div><div class="s">${s}</div></div>`;
  return { html: `${sub("")}<div class="k">${k("Server aktiv", summe, "letzte 30 Tage, mit Zustimmung")}${k("Offene Tickets", l.length, `${l.filter((t) => t.created > now - 86400).length} neu seit gestern`)}${k("Verdacht Programmfehler", v.length, v[0] ? e(v[0].subject) : "keiner offen")}${k("Abstürze", abst, "noch nicht erledigt")}</div><div class="c sv"><h2>Zuletzt</h2>${listeT(l.slice(0, 12), now, false)}</div>` };
}

/* Build 34: dieselben Bausteine nutzt der Reiter „Abrechnungen“ (app.js) */
export { e, clean, line, bad, gut, sha, zufall, bild, eins, alle, tu, abwesend, tg, wer, vor, CATF, STF };
