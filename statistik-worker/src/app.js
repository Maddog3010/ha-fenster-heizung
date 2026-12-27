// Build 34: Reiter „Abrechnungen“ – Support der Tablet-App „Abrechnungen im Plus“ mit Screenshot.
//
//   Öffentlich (stats.…):  POST /v1/app/new · reply · close · poll · forget
//   Dashboard (dash.…):    /app, /app/<id>, /app/<id>/<n>.jpg – nur hinter Cloudflare Access (Prüfung in worker.js)
//
// Eigene Tabellen (app_*), die anderen Reiter bleiben davon unberührt. Meldungen sind anonym: Zufallsnummer mit Geheimnis
// (nur als Hash gespeichert). Keine IP-Adresse, kein Name.
import { e, clean, line, bad, gut, sha, zufall, bild, eins, alle, tu, abwesend, tg, wer, vor, CATF, STF } from "./server.js";

const HEX16 = /^[0-9a-f]{16}$/, TID = /^[0-9a-f]{10}$/, VER = /^\d{1,4}(\.\d{1,4}){1,3}(b\d{1,3})?$/;
export const APP_MAX_BODY = 2_300_000;
export const APP = { text: 2000, betreff: 80, stunde: 6, tag: 20, offen: 10, msgs: 200, alleStunde: 60, alleTag: 300, neueNummernTag: 100, tage: 180 };
const CAT = { fehler: "Fehler", frage: "Frage", wunsch: "Wunsch" };
const ST = { offen: "Offen", arbeit: "In Arbeit", wartet: "Wartet auf Nutzer", geloest: "Gelöst" };
const GER = { seite: "Seite", modell: "Gerät", android: "Android", webview: "WebView", groesse: "Bildschirm", glas: "Glas", farben: "Farben" };
const da = async (DB) => { try { await DB.prepare("SELECT 1 FROM app_inst LIMIT 1").first(); await DB.prepare("SELECT 1 FROM app_msgs LIMIT 1").first(); return true; } catch { return false; } };

// ---------------------------------------------------------------- Öffentlich
async function ausweis(DB, d, now, anlegen) {
  if (!HEX16.test(String(d.inst || "")) || typeof d.secret !== "string" || d.secret.length < 20 || d.secret.length > 80) return { err: bad(400, "format") };
  const h = await sha(d.secret), r = await eins(DB, "SELECT sh, gesperrt FROM app_inst WHERE inst=?", d.inst);
  if (r) return r.sh !== h ? { err: bad(403, "forbidden") } : r.gesperrt ? { err: bad(403, "gesperrt") } : { inst: d.inst };
  if (!anlegen) return { err: bad(404, "unbekannt") };
  if ((await eins(DB, "SELECT COUNT(*) n FROM app_inst WHERE created>?", now - 86400)).n >= APP.neueNummernTag) return { err: bad(429, "voll") };
  await tu(DB, "INSERT INTO app_inst(inst, sh, created) VALUES(?,?,?)", d.inst, h, now);
  return { inst: d.inst };
}
async function grenze(DB, inst, now) {
  const z = async (seit) => eins(DB, "SELECT COUNT(*) n, COALESCE(SUM(t.inst=?),0) i FROM app_msgs m JOIN app_tickets t ON t.id=m.tid WHERE m.who='me' AND m.ts>?", inst, seit);
  const h = await z(now - 3600), t = await z(now - 86400);
  return h.i >= APP.stunde || t.i >= APP.tag ? bad(429, "too_many") : h.n >= APP.alleStunde || t.n >= APP.alleTag ? bad(429, "voll") : null;
}
/** Dieselbe Nachricht noch einmal (Verbindung riss nach dem Speichern ab): nicht doppelt anlegen. */
const schonDa = (DB, inst, nonce) => (nonce ? eins(DB, "SELECT m.tid id FROM app_msgs m JOIN app_tickets t ON t.id=m.tid WHERE t.inst=? AND m.nonce=?", inst, nonce) : null);
const nonceVon = (d) => (/^[0-9a-z]{8,40}$/.test(String(d.nonce || "")) ? d.nonce : "");
const geraet = (g) => JSON.stringify(Object.fromEntries(Object.keys(GER).map((k) => [k, line(g && typeof g === "object" ? g[k] : "", 60)]).filter((x) => x[1])));
/** Hinweis an Telegram: nur Art und Link, nie der Text oder das Bild. */
async function hinweis(env, text, fetcher = fetch) {
  if (!env?.BOT_TOKEN || !env.ADMIN_CHAT_ID) return;
  try {
    await fetcher(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: env.ADMIN_CHAT_ID, text: ("🧾 <b>Abrechnungen im Plus</b> · " + text).slice(0, 1000), parse_mode: "HTML", disable_web_page_preview: true }) });
  } catch { /* ein Hinweis darf nie stören */ }
}
const link = (env, id) => `https://${env?.DASH_HOST || "dash.stromwaerme.dev"}/app/${id}`;

const RUF = {
  async new(DB, env, d, now, x) {
    const text = clean(d.text, APP.text), img = bild(d.image), cat = Object.hasOwn(CAT, d.cat) ? d.cat : "frage";
    if (img === null) return bad(400, "image");
    if (text.length < 3) return bad(400, "empty");
    const a = await ausweis(DB, d, now, true);
    if (a.err) return a.err;
    const nonce = nonceVon(d), alt = await schonDa(DB, a.inst, nonce);
    if (alt) return gut({ id: alt.id });
    const g = await grenze(DB, a.inst, now);
    if (g) return g;
    if ((await eins(DB, "SELECT COUNT(*) n FROM app_tickets WHERE inst=? AND status!='geloest'", a.inst)).n >= APP.offen) return bad(429, "zu_viele_offen");
    const id = zufall(), z = line(text.split("\n")[0], 400), subject = z.length > APP.betreff ? z.slice(0, APP.betreff - 1) + "…" : z;
    await DB.batch([
      DB.prepare("INSERT INTO app_tickets(id, inst, subject, cat, version, geraet, created, updated) VALUES(?,?,?,?,?,?,?,?)").bind(id, a.inst, subject, cat, VER.test(d.version) ? d.version : "", geraet(d.geraet), now, now),
      DB.prepare("INSERT INTO app_msgs(tid, n, who, text, ts, img, nonce) VALUES(?,1,'me',?,?,?,?)").bind(id, text, now, img, nonce)]);
    await hinweis(env, `Neue Meldung: ${CAT[cat]}${img ? " · mit Screenshot" : ""}\n${link(env, id)}`, x.fetcher);
    return gut({ id });
  },
  async reply(DB, env, d, now, x) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err;
    const t = TID.test(String(d.id || "")) && await eins(DB, "SELECT * FROM app_tickets WHERE id=? AND inst=?", d.id, a.inst);
    if (!t) return bad(404, "unbekannt");
    const text = clean(d.text, APP.text), img = bild(d.image), nonce = nonceVon(d);
    if (img === null) return bad(400, "image");
    if (!text && !img) return bad(400, "empty");
    if (await schonDa(DB, a.inst, nonce)) return gut({ id: t.id });
    const g = await grenze(DB, a.inst, now), n = (await eins(DB, "SELECT MAX(n) m FROM app_msgs WHERE tid=?", t.id)).m + 1;
    if (g || n > APP.msgs) return g || bad(429, "too_many");
    await DB.batch([DB.prepare("INSERT INTO app_msgs(tid, n, who, text, ts, img, nonce) VALUES(?,?,'me',?,?,?,?)").bind(t.id, n, text, now, img, nonce),
      DB.prepare("UPDATE app_tickets SET updated=?, version=?, geraet=?, status=CASE status WHEN 'arbeit' THEN 'arbeit' ELSE 'offen' END WHERE id=?").bind(now, VER.test(d.version) ? d.version : t.version, d.geraet ? geraet(d.geraet) : t.geraet, t.id)]);
    await hinweis(env, `Antwort auf eine Meldung\n${link(env, t.id)}`, x.fetcher);
    return gut({ id: t.id });
  },
  async close(DB, env, d, now) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err;
    if (!TID.test(String(d.id || "")) || !(await eins(DB, "SELECT 1 x FROM app_tickets WHERE id=? AND inst=?", d.id, a.inst))) return bad(404, "unbekannt");
    await tu(DB, "UPDATE app_tickets SET status='geloest', updated=? WHERE id=?", now, d.id);
    return gut({ id: d.id });
  },
  /** Alle Meldungen dieses Tablets mit Verlauf, ohne Bilder */
  async poll(DB, env, d, now) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err.body.error === "unbekannt" ? gut({ tickets: [], away: await abwesend(DB) }) : a.err;
    const ts = await alle(DB, "SELECT id, subject, cat, status, fixed, created, updated FROM app_tickets WHERE inst=? ORDER BY updated DESC LIMIT 30", a.inst);
    for (const t of ts) t.msgs = await alle(DB, "SELECT n, who, text, ts, (img!='') img FROM app_msgs WHERE tid=? ORDER BY n", t.id);
    return gut({ tickets: ts, away: await abwesend(DB) });
  },
  async forget(DB, env, d, now) {
    const a = await ausweis(DB, d, now, false);
    if (a.err) return a.err.body.error === "unbekannt" ? gut() : a.err;
    await DB.batch([DB.prepare("DELETE FROM app_msgs WHERE tid IN (SELECT id FROM app_tickets WHERE inst=?)").bind(a.inst), DB.prepare("DELETE FROM app_tickets WHERE inst=?").bind(a.inst), DB.prepare("DELETE FROM app_inst WHERE inst=?").bind(a.inst)]);
    return gut();
  },
};
export async function appIngest(DB, env, weg, d, nowMs, x = {}) {
  const f = Object.hasOwn(RUF, weg) ? RUF[weg] : null;
  if (!f) return bad(404, "weg");
  if (!d || typeof d !== "object" || Array.isArray(d)) return bad(400, "format");
  if (!(await da(DB))) return bad(503, "migration");
  return f(DB, env, d, Math.floor(nowMs / 1000), x);
}
/** Nachts: Gelöstes nach 180 Tagen, Nummern ohne Meldung ebenso */
export async function appCleanup(DB, nowMs) {
  if (!(await da(DB))) return;
  const cut = Math.floor(nowMs / 1000) - APP.tage * 86400;
  await DB.batch([DB.prepare("DELETE FROM app_msgs WHERE tid IN (SELECT id FROM app_tickets WHERE status='geloest' AND updated<?)").bind(cut), DB.prepare("DELETE FROM app_tickets WHERE status='geloest' AND updated<?").bind(cut),
    DB.prepare("DELETE FROM app_inst WHERE gesperrt=0 AND created<? AND inst NOT IN (SELECT inst FROM app_tickets)").bind(cut)]);
}

// ---------------------------------------------------------------- Dashboard
const stTag = (t) => (t.fixed ? tg("Behoben in " + t.fixed, ...STF.geloest) : tg(ST[t.status] || t.status, ...(STF[t.status] || STF.offen)));
const FLT = { "": ["Zu bearbeiten", (t) => t.status === "offen" || t.status === "arbeit"], wartet: ["Wartet auf Nutzer", (t) => t.status === "wartet"], geloest: ["Gelöst", (t) => t.status === "geloest"], alle: ["Alle", () => true] };
const lesen = (s) => { try { return JSON.parse(s) || {}; } catch { return {}; } };

/** → { html, code } | { redirect } | { jpg }; weg = Teil hinter /app/ */
export async function appDash({ DB, weg = "", form = null, query = {}, nowMs }) {
  const now = Math.floor(nowMs / 1000), [id, extra] = weg.split("/");
  if (!(await da(DB))) return { html: `<div class="c sv"><h2>Datenbank noch nicht erweitert</h2><p>Einmal ausführen: <code>npx wrangler d1 execute stats --remote --file migrate-build34.sql</code></p></div>` };
  if (id) {
    const t = TID.test(id) && await eins(DB, "SELECT * FROM app_tickets WHERE id=?", id);
    if (!t) return { html: `<div class="c sv"><div class="empty">Diese Meldung gibt es nicht mehr.</div><a class="sb" href="/app">Zur Liste</a></div>`, code: 404 };
    if (form) {
      const act = String(form.get("act") || ""), text = clean(form.get("text"), 4000), v = String(form.get("version") || "").trim();
      const antwort = async (tx) => tu(DB, "INSERT INTO app_msgs(tid, n, who, text, ts) SELECT ?, MAX(n)+1, 'dev', ?, ? FROM app_msgs WHERE tid=?", id, tx, now, id);
      if (act === "antwort" && text) { await antwort(text); await tu(DB, "UPDATE app_tickets SET status='wartet', updated=? WHERE id=?", now, id); }
      else if (act === "status" && Object.hasOwn(ST, form.get("status"))) await tu(DB, "UPDATE app_tickets SET status=?, updated=? WHERE id=?", form.get("status"), now, id);
      else if (act === "behoben") {
        if (!VER.test(v)) return { redirect: `/app/${id}?h=version` };
        await antwort(`Behoben in Version ${v}.`); await tu(DB, "UPDATE app_tickets SET fixed=?, status='geloest', updated=? WHERE id=?", v, now, id);
      } else if (act === "sperren") await tu(DB, "UPDATE app_inst SET gesperrt=1-gesperrt WHERE inst=?", t.inst);
      else if (act === "loeschen") { await DB.batch([DB.prepare("DELETE FROM app_msgs WHERE tid=?").bind(id), DB.prepare("DELETE FROM app_tickets WHERE id=?").bind(id)]); return { redirect: "/app" }; }
      return { redirect: `/app/${id}` };
    }
    if (extra) {
      const bm = /^(\d{1,3})\.jpg$/.exec(extra), b = bm && (await eins(DB, "SELECT img FROM app_msgs WHERE tid=? AND n=?", id, +bm[1]))?.img;
      return b ? { jpg: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) } : { code: 404 };
    }
    const m = await alle(DB, "SELECT n, who, text, ts, (img!='') img FROM app_msgs WHERE tid=? ORDER BY n", id), g = lesen(t.geraet), sperre = (await eins(DB, "SELECT gesperrt FROM app_inst WHERE inst=?", t.inst))?.gesperrt;
    const mehr = await alle(DB, "SELECT id, subject, updated FROM app_tickets WHERE inst=? AND id!=? ORDER BY updated DESC LIMIT 5", t.inst, id);
    return { html: `<div class="c sv"><a class="u" href="/app">‹ Alle Meldungen</a><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-top:6px"><div><h2 style="font-size:1.35rem">${e(t.subject)}</h2><div class="u">${wer(t.inst)} · Version ${e(t.version || "unbekannt")} · ${vor(t.created, now)}</div></div><div>${tg(CAT[t.cat] || t.cat, ...(CATF[t.cat] || CATF.frage))} ${stTag(t)}</div></div></div>
<div class="s2"><div><div class="c sv" style="margin:0"><h2>Verlauf</h2>${m.map((x) => `<div class="nm ${x.who === "dev" ? "dev" : ""}">${x.img ? `<a href="/app/${id}/${x.n}.jpg" target="_blank" rel="noopener"><img alt="Screenshot vom Nutzer, zum Vergrößern antippen" src="/app/${id}/${x.n}.jpg"></a>` : ""}${e(x.text)}<small>${x.who === "dev" ? "Du" : "Nutzer"} · ${vor(x.ts, now)}</small></div>`).join("")}</div></div>
<div><div class="c sv" style="margin:0"><h2>Antworten</h2><form method="post"><textarea name="text" rows="5" maxlength="4000" required aria-label="Antwort"></textarea><button class="sb h" name="act" value="antwort">Senden</button></form><p class="u">Die Antwort erscheint in der App, sobald sie das nächste Mal geöffnet wird.</p></div>
<div class="c sv" style="margin:0"><h2>Tablet</h2><table>${Object.keys(GER).filter((k) => g[k]).map((k) => `<tr><td>${GER[k]}</td><td><b>${e(g[k])}</b></td></tr>`).join("") || `<tr><td>Keine Angaben</td></tr>`}</table></div>
<div class="c sv" style="margin:0"><h2>Behoben</h2>${query.h === "version" ? '<p style="color:var(--red)">Bitte eine Version wie 0.1.1 eintragen.</p>' : ""}<form method="post"><input type="text" name="version" placeholder="0.1.1" value="${e(t.fixed)}" required aria-label="Behoben in Version"><button class="sb h" name="act" value="behoben">Behoben in dieser Version</button></form></div>
${mehr.length ? `<div class="c sv" style="margin:0"><h2>Vom selben Tablet</h2>${mehr.map((x) => `<p style="margin:0 0 6px"><a href="/app/${x.id}">${e(x.subject)}</a><br><span class="u">${vor(x.updated, now)}</span></p>`).join("")}</div>` : ""}
<div class="c sv" style="margin:0"><h2>Verwalten</h2><form method="post"><select name="status" aria-label="Status">${Object.entries(ST).map(([k, v]) => `<option value="${k}"${k === t.status ? " selected" : ""}>${v}</option>`).join("")}</select><button class="sb" name="act" value="status">Status setzen</button></form><form method="post"><button class="sb" name="act" value="sperren">${sperre ? "Tablet entsperren" : "Tablet sperren"}</button></form><details><summary>Meldung löschen</summary><form method="post" style="margin-top:8px"><button class="sb" name="act" value="loeschen">Endgültig löschen</button></form></details></div></div></div>` };
  }
  if (form) return { code: 400 };
  const l = await alle(DB, "SELECT t.*, (SELECT COUNT(*) FROM app_msgs m WHERE m.tid=t.id AND m.img!='') bilder FROM app_tickets t ORDER BY updated DESC LIMIT 300"), f = Object.hasOwn(FLT, query.f || "") ? query.f || "" : "", z = l.filter(FLT[f][1]);
  return { html: `<div class="sub">${Object.entries(FLT).map(([k, [t, fn]]) => `<a href="/app${k ? "?f=" + k : ""}" class="${k === f ? "on" : ""}"${k === f ? ' aria-current="page"' : ""}>${t} ${l.filter(fn).length}</a>`).join("")}</div><div class="c sv"><h2>Meldungen aus der App</h2>${z.length ? `<table><tr><th>Meldung</th><th>Art</th><th class="hide">Seite</th><th class="hide">Version</th><th class="hide">Wann</th><th>Status</th></tr>${z.map((t) => `<tr><td><a href="/app/${t.id}">${e(t.subject)}</a><small>${wer(t.inst)}${t.bilder ? " · mit Screenshot" : ""}</small></td><td>${tg(CAT[t.cat] || t.cat, ...(CATF[t.cat] || CATF.frage))}</td><td class="hide">${e(lesen(t.geraet).seite || "–")}</td><td class="hide">${e(t.version || "–")}</td><td class="hide">${vor(t.updated, now)}</td><td>${stTag(t)}</td></tr>`).join("")}</table>` : `<div class="empty">${l.length ? "Nichts in dieser Ansicht." : "Noch keine Meldungen."}</div>`}</div>` };
}
