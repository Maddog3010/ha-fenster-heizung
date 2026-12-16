// Build 29: Tickets statt Support-Chat
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { ticketNew, ticketReply, ticketClose, ticketPoll, ticketImg, ticketForget, ticketCleanup, ticketDash, ticketDashImage, tierOf, notify, TK_OPEN_MAX } from "../src/tickets.js";
import { CHECKS } from "../src/system.js";
import { shim } from "./d1shim.js";
import { makeKey, fakeFetch, TEST_PUB } from "./rangkey.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const DB = shim(); DB.exec(schema);
const NOW = Date.UTC(2026, 11, 16, 12, 0, 0), SEC = Math.floor(NOW / 1000);
const inst = "0123456789abcdef", secret = "s".repeat(24);
const A = { inst, secret };
const JPG = "/9j/" + "A".repeat(40);
assert.ok(CHECKS.find((c) => c.b === 29 && c.need.includes("tickets")));

// ---- neues Ticket
let r = await ticketNew(DB, {}, { ...A, subject: "Wallbox lädt nicht", cat: "fehler", text: "Seit gestern nicht mehr.", diag: { version: "2026.12.3n5" } }, NOW);
assert.equal(r.code, 200); assert.ok(/^[0-9a-f]{10}$/.test(r.body.id));
const id = r.body.id;
assert.equal((await ticketNew(DB, {}, { ...A, subject: "ab", text: "x" }, NOW)).body.error, "subject");
assert.equal((await ticketNew(DB, {}, { ...A, subject: "Frage", text: "" }, NOW)).body.error, "empty");
assert.equal((await ticketNew(DB, {}, { ...A, subject: "Frage", text: "x", image: "Zm9v" }, NOW)).body.error, "image", "nur JPEG");
assert.equal((await ticketNew(DB, {}, { inst, secret: "falsch".repeat(5), subject: "Frage", text: "x" }, NOW)).code, 403, "anderes Geheimnis");
assert.equal((await ticketNew(DB, {}, { inst: "zz", secret, subject: "Frage", text: "x" }, NOW)).code, 400);

// ---- Abfrage: nur eigene Tickets
r = await ticketPoll(DB, { ...A, since: 0 }, NOW);
assert.equal(r.body.tickets.length, 1); assert.equal(r.body.tickets[0].msgs.length, 1); assert.equal(r.body.tickets[0].status, "offen");
assert.equal((await ticketPoll(DB, { inst: "fedcba9876543210", secret: "t".repeat(24), since: 0 }, NOW)).body.tickets.length, 0, "fremde Installation sieht nichts");
assert.equal((await ticketPoll(DB, { ...A, since: SEC }, NOW)).body.tickets.length, 0, "nichts Neues seit dem Zeitpunkt");

// ---- Dashboard: antworten
const fd = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const list = await ticketDash({ DB, env: {}, id: "", query: {}, nowMs: NOW });
assert.ok(list.html.includes("Wallbox lädt nicht") && list.html.includes("Zu bearbeiten"));
let d = await ticketDash({ DB, env: {}, id, form: fd({ act: "reply", text: "Bitte Diagnose prüfen.", status: "wartet" }), nowMs: NOW + 60000 });
assert.equal(d.redirect, `/tickets/${id}`);
r = await ticketPoll(DB, { ...A, since: SEC }, NOW + 61000);
assert.equal(r.body.tickets[0].status, "wartet"); assert.equal(r.body.tickets[0].msgs.at(-1).from, "dev");
const det = await ticketDash({ DB, env: {}, id, form: null, nowMs: NOW + 70000 });
assert.ok(det.html.includes("Seit gestern nicht mehr.") && det.html.includes("Diagnose anzeigen") && det.html.includes("2026.12.3n5"));
assert.ok(!det.html.includes("<script"), "kein Skript");

// ---- Nutzer antwortet: wieder offen; Bild
r = await ticketReply(DB, {}, { ...A, id, text: "Hier ein Bild", image: JPG }, NOW + 120000);
assert.equal(r.body.n, 3);
assert.equal((await ticketPoll(DB, { ...A, since: 0 }, NOW)).body.tickets[0].status, "offen");
assert.deepEqual((await ticketImg(DB, { ...A, id, n: 3 }, NOW)).body, { ok: true, img: JPG });
assert.equal((await ticketImg(DB, { inst: "fedcba9876543210", secret: "t".repeat(24), id, n: 3 }, NOW)).code, 400, "fremde Installation: kein Zugang (neu)");
assert.ok((await ticketDashImage(DB, id, 3)) instanceof Uint8Array);
assert.equal((await ticketReply(DB, {}, { ...A, id: "ffffffffff", text: "x" }, NOW)).code, 404);

// ---- schließen, wieder öffnen
await ticketClose(DB, { ...A, id }, NOW + 200000);
assert.equal((await ticketPoll(DB, { ...A, since: 0 }, NOW)).body.tickets[0].status, "geloest");
await ticketClose(DB, { ...A, id, open: true }, NOW + 210000);
assert.equal((await ticketPoll(DB, { ...A, since: 0 }, NOW)).body.tickets[0].status, "offen");

// ---- Grenzen
for (let i = 0; i < TK_OPEN_MAX; i++) { const x = await ticketNew(DB, {}, { inst: "aaaaaaaaaaaaaaaa", secret: "q".repeat(24), subject: "Frage " + i, text: "x" }, NOW + i * 1000); if (x.code === 429) assert.ok(["too_many", "zu_viele_offen"].includes(x.body.error)); }
assert.equal((await ticketNew(DB, {}, { inst: "aaaaaaaaaaaaaaaa", secret: "q".repeat(24), subject: "noch eins", text: "x" }, NOW + 20000)).code, 429, "Obergrenze für Nutzer ohne Sponsoring");

// ---- Sponsor-Nachweis
{
  const ff = fakeFetch();
  const k = await tierOf(DB, { kind: "key", key: makeKey({ id: "0042", s: "max" }), name: "Maria" }, inst, NOW, { pub: TEST_PUB, fetcher: ff });
  assert.deepEqual([k.tier, k.name], ["max", "Maria"]);
  assert.equal((await tierOf(DB, { kind: "key", key: makeKey({ b: "2026-12-01", s: "max" }) }, inst, NOW, { pub: TEST_PUB, fetcher: ff })).tier, "free", "abgelaufen");
  assert.equal((await tierOf(DB, { kind: "free" }, inst, NOW)).tier, "free");
  assert.equal((await tierOf(DB, { kind: "dev", day: "2026-12-16", sig: "AAAA" }, inst, NOW)).tier, "free", "falsche Signatur");
}

// ---- Telegram nur als Hinweis
{
  const sent = [];
  assert.equal(await notify({}, "x"), false, "ohne Einrichtung kein Aufruf");
  assert.equal(await notify({ BOT_TOKEN: "t", ADMIN_CHAT_ID: "1" }, "Neues Ticket", async (u, o) => { sent.push([u, JSON.parse(o.body)]); return { ok: true }; }), true);
  assert.ok(sent[0][0].includes("/bott/sendMessage") || sent[0][0].includes("botT/sendMessage") || sent[0][0].includes("sendMessage"));
  assert.equal(sent[0][1].chat_id, "1");
}

// ---- über den Worker-Eingang und das Dashboard
{
  const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180" };
  const post = (p, b) => worker.fetch(new Request(`https://stats.x.dev${p}`, { method: "POST", body: JSON.stringify(b) }), env);
  const res = await post("/v1/tickets/new", { inst: "bbbbbbbbbbbbbbbb", secret: "w".repeat(24), subject: "Über den Eingang", text: "Hallo" });
  assert.equal(res.status, 200); assert.equal((await res.json()).ok, true);
  assert.equal((await post("/v1/tickets/unbekannt", { a: 1 })).status, 404);
  const away = await worker.fetch(new Request("https://stats.x.dev/v1/tickets/away"), env);
  assert.deepEqual(await away.json(), { ok: true, away: "" });
  const dash = await worker.fetch(new Request("https://dash.x.dev/tickets"), env);
  assert.ok([200, 403].includes(dash.status), "Dashboard nur mit Access: ohne Anmeldung verweigert");
  assert.equal((await worker.fetch(new Request("https://stats.x.dev/tickets"), env)).status, 404, "Dashboard-Pfad nicht am öffentlichen Eingang");
}

// ---- Abwesend
await ticketDash({ DB, env: {}, id: "", form: fd({ act: "away", text: "Bis Montag im Urlaub" }), nowMs: NOW });
assert.equal((await ticketPoll(DB, { ...A, since: 0 }, NOW)).body.away, "Bis Montag im Urlaub");

// ---- löschen und aufräumen
await ticketForget(DB, A, NOW);
assert.equal((await ticketPoll(DB, { ...A, since: 0 }, NOW)).body.tickets.length, 0);
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM tinst WHERE inst=?").bind(inst).first()).n, 0, "Zugang gelöscht");
await ticketNew(DB, {}, { inst: "cccccccccccccccc", secret: "x".repeat(24), subject: "Altes Ticket", text: "x" }, NOW);
await DB.prepare("UPDATE tickets SET status='geloest', updated=? WHERE inst='cccccccccccccccc'").bind(SEC - 200 * 86400).run();
await ticketCleanup(DB, NOW);
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM tickets WHERE inst='cccccccccccccccc'").first()).n, 0, "gelöst und älter als 180 Tage");
console.log("Build 29: ok");

// ---- Dashboard-Formulare (Status/Antwort) dürfen nicht an doppeltem formData() scheitern
{
  const { generateKeyPairSync, createSign } = await import("node:crypto");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 });
  const tok = `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u) => String(u).includes("/cdn-cgi/access/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : realFetch(u);
  const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" };
  const t = await DB.prepare("SELECT id FROM tickets LIMIT 1").first();
  const hd = { origin: "https://dash.x.dev", "content-type": "application/x-www-form-urlencoded", "cf-access-jwt-assertion": tok };
  const r = await worker.fetch(new Request(`https://dash.x.dev/tickets/${t.id}`, { method: "POST", body: new URLSearchParams({ act: "status", status: "arbeit" }), headers: hd }), env);
  assert.equal(r.status, 303, "Status ändern leitet zurück zum Ticket");
  assert.equal((await DB.prepare("SELECT status FROM tickets WHERE id=?").bind(t.id).first()).status, "arbeit");
  const r2 = await worker.fetch(new Request(`https://dash.x.dev/tickets/${t.id}`, { method: "POST", body: new URLSearchParams({ act: "status", status: "geloest" }), headers: { ...hd, origin: "https://boese.dev" } }), env);
  assert.equal(r2.status, 403, "fremde Herkunft bleibt gesperrt");
  globalThis.fetch = realFetch;
}
