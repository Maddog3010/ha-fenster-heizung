// Build 35: Startseite über alle Projekte, Bereiche, Name
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { appIngest, appDash, appCleanup, APP, APP_MAX_BODY } from "../src/app.js";
import { shim } from "./d1shim.js";

const sql = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 }), jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const tele = []; globalThis.fetch = async (u, o) => (String(u).includes("certs") ? new Response(JSON.stringify({ keys: [jwk] })) : (tele.push(JSON.parse(o.body).text), new Response("{}")));
const DB = shim(); DB.exec(sql("schema.sql")); DB.exec(sql("migrate-build34.sql"));   // zweimal einspielen schadet nicht
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123", BOT_TOKEN: "1:a", ADMIN_CHAT_ID: "1" };
const post = async (weg, d) => { const r = await worker.fetch(new Request("https://stats.x.dev/v1/app/" + weg, { method: "POST", body: typeof d === "string" ? d : JSON.stringify(d) }), env); return { code: r.status, ...(await r.json()) }; };
const get = (p, t = tok) => worker.fetch(new Request("https://dash.x.dev" + p, { headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const senden = (p, o, origin = "https://dash.x.dev") => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return worker.fetch(new Request("https://dash.x.dev" + p, { method: "POST", body: f, headers: { "cf-access-jwt-assertion": tok, origin } }), env); };
const A = { inst: "a1".repeat(8), secret: "s".repeat(32) }, B = { inst: "b2".repeat(8), secret: "t".repeat(32) }, JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString("base64");
const G = { seite: "Abschläge", modell: "Test Tab", android: "14", quatsch: "weg", webview: "<b>120</b>" };

import { NAME, BEREICHE, TABS } from "../src/navi.js";
assert.ok(DASH.build >= 35);
assert.equal((await get("/", "")).status, 403, "Startseite nur mit Anmeldung");
let h = await (await get("/")).text();
assert.ok(h.includes("Kein offenes Ticket.") && h.includes("Nichts zu tun.") && h.includes(`<h1>${NAME}</h1>`) && !/<script/i.test(h), "leer");
// jede Seite ist von der Startseite aus erreichbar, antwortet und markiert sich selbst
assert.equal(new Set(TABS.map((t) => t[0])).size, TABS.length); assert.equal(TABS.length, 16);
for (const [, ber, l] of BEREICHE) for (const [, href, t] of l) {
  assert.ok(h.includes(`href="${href}"`), href); const r = await get(href), s = await r.text(); assert.equal(r.status, 200, href);
  assert.ok(s.includes(`href="${href}" class="on">${l.length > 1 ? t : ber}</a>`), "aktiv: " + href);
}
// Tickets aus allen drei Tabellen, längste Wartezeit zuerst, Gelöstes und Wartendes nicht
const now = Math.floor(Date.now() / 1000), run = (q, ...a) => DB.prepare(q).bind(...a).run();
await run("INSERT INTO tickets(id,inst,subject,cat,status,created,updated) VALUES('aaaaaaaaaa','x','Mitte <script>x','fehler','offen',?,?)", now, now - 5000);
await run("INSERT INTO tickets(id,inst,subject,cat,status,created,updated) VALUES('aaaaaaaaab','x','Erledigt','frage','geloest',?,?)", now, now - 9999);
await run("INSERT INTO srv_tickets(id,inst,subject,cat,status,created,updated) VALUES('bbbbbbbbbb','x','Aelteste','frage','arbeit',?,?)", now, now - 90000);
await run("INSERT INTO app_tickets(id,inst,subject,cat,status,created,updated) VALUES('cccccccccc','x','Neueste','wunsch','offen',?,?)", now, now - 60);
await run("INSERT INTO app_tickets(id,inst,subject,cat,status,created,updated) VALUES('cccccccccd','x','Rueckfrage','wunsch','wartet',?,?)", now, now - 60);
await run("INSERT INTO wishes(id,text,status,created) VALUES('w1','Idee','neu','2026-12-01')");
h = await (await get("/")).text();
const [a, m, n] = ["Aelteste", "Mitte", "Neueste"].map((x) => h.indexOf(x)); assert.ok(a > 0 && a < m && m < n, "Reihenfolge");
assert.ok(!h.includes("Erledigt") && !h.includes("Rueckfrage") && !h.includes("<script>x") && h.includes("Idee wartet auf Freigabe"));
for (const w of ["/tickets/aaaaaaaaaa", "/server/tickets/bbbbbbbbbb", "/app/cccccccccc"]) assert.ok(h.includes(w), w);
assert.ok(h.includes('<div class="t">Offene Tickets</div><div class="n">3</div>'));
// fehlt eine Tabelle, bleibt der Rest sichtbar
DB.exec("DROP TABLE srv_tickets"); h = await (await get("/")).text(); assert.ok(h.includes("Neueste") && h.includes('<div class="n">2</div>'));
console.log("Build 35 ok");
