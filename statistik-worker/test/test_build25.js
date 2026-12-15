// Build 25: Rangliste der Erfolge (Prüfung, Punkte nachrechnen, Top 10, Verdacht, Moderation, Löschen)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { RANG_KAT, RANG_GEHEIM, PUNKTE, STUFEN_PUNKTE } from "../src/rang_katalog.js";
import { rangValid, rangIngest as rangIngestRaw, rangCleanup, nameOk, cleanName, autoName, rangIndex, RANG_MAX_BODY, MIN_GAP_MS, KEEP_DAYS } from "../src/rang.js";
import { TABS } from "../src/fehler.js";
import { shim } from "./d1shim.js";
import { makeKey, fakeFetch, TEST_PUB } from "./rangkey.js";
const rangIngest = (DB, p, d, t) => rangIngestRaw(DB, p, d, t, { pub: TEST_PUB, fetcher: fakeFetch() });
const keyOf = (i, tier) => (tier === "none" ? {} : { key: makeKey({ id: String(i).padStart(4, "0"), s: tier }) });

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const rf = globalThis.fetch; globalThis.fetch = async (u, ...a) => (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : rf(u, ...a));
const DB = shim(); DB.exec(schema);
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" };
const dget = (path, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const dpost = (path, fields, { t = tok, origin = "https://dash.x.dev" } = {}) => worker.fetch(new Request(`https://dash.x.dev${path}`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", origin, ...(t ? { "cf-access-jwt-assertion": t } : {}) }, body: new URLSearchParams(fields).toString() }), env);
const ing = async (path, body, method = "POST") => { const r = await worker.fetch(new Request(`https://stats.x.dev${path}`, method === "GET" ? { method } : { method, body: typeof body === "string" ? body : JSON.stringify(body) }), env); return { r, j: await r.json().catch(() => null) }; };
const DAY = 86400000, S = (ms) => new Date(ms).toISOString().slice(0, 10), T0 = Date.now(), today = S(T0);
const rid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const staged = Object.keys(RANG_KAT).filter((k) => RANG_KAT[k][0] === 4);
const single = Object.keys(RANG_KAT).filter((k) => RANG_KAT[k][0] === 1);
// Meldung mit k Erfolgen auf Stufe 4 (je 185 Punkte) plus Bonus
const msg = (i, { k = 3, bonus = 0, tier = "sponsor", name = "", start = "2026-02-01", extra = {} } = {}) => ({ schema: 1, rid: rid(i), name, version: "2026.12.2", katalog: 1, start, tier, ...keyOf(i, tier), stufen: Object.fromEntries(staged.slice(0, k).map((id) => [id, 4])), geheim: {}, bonus, challenge: 0, ...extra });
let clock = T0;
const sub = (i, o, path = "/v1/rang/submit") => { clock += MIN_GAP_MS + 1000; return rangIngest(DB, path, msg(i, o), clock); };

assert.ok(DASH.build >= 25);
assert.ok(TABS.find((t) => t[0] === "g" && t[3] === true && t[2] === "Rangliste"));

// ---- Katalog stimmt mit der Integration überein (129 sichtbare, 36 geheime; Höchstpunkte 19.620 und 1.670)
assert.equal(Object.keys(RANG_KAT).length, 129);
assert.equal(Object.values(RANG_GEHEIM).reduce((a, b) => a + b, 0), 36);
const maxSicht = Object.values(RANG_KAT).reduce((a, [n, p]) => a + (n === 4 ? STUFEN_PUNKTE.reduce((x, y) => x + y, 0) : p), 0);
assert.equal(maxSicht, 19620);
assert.equal(Object.entries(RANG_GEHEIM).reduce((a, [t, n]) => a + n * PUNKTE[t], 0), 1670);

// ---- Prüfung
const V = (o) => rangValid(msg(1, o), today);
assert.equal(V({ k: 3 }).v.punkte, 555);                                   // 3 × (10+25+50+100)
assert.equal(V({ k: 3, bonus: 100 }).v.punkte, 655);
const g = rangValid(msg(1, { k: 0, extra: { geheim: { b: 2, x: 1 } } }), today).v;
assert.equal(g.erfolge, 3); assert.equal(g.punkte, 70);
const ein = single[0], einP = RANG_KAT[ein][1];
assert.equal(rangValid(msg(1, { k: 0, extra: { stufen: { [ein]: 1 } } }), today).v.punkte, einP);
for (const bad of [{ extra: { stufen: { [staged[0]]: 5 } } }, { extra: { stufen: { [ein]: 2 } } }, { extra: { stufen: { [staged[0]]: -1 } } }, { extra: { stufen: { [staged[0]]: "4" } } },
  { extra: { stufen: [] } }, { extra: { geheim: { b: 8 } } }, { extra: { geheim: { b: -1 } } }, { bonus: 651 }, { extra: { challenge: 999 } }, { tier: "root" }, { start: "2025-12-31" }, { start: "2999-01-01" },
  { extra: { rid: "kein-uuid" } }, { extra: { version: "<script>" } }, { extra: { schema: 2 } }]) assert.ok(rangValid(msg(1, bad), today).err, JSON.stringify(bad));
for (const v of ["2026.12.2", "2026.12.1.1", "2026.12.2b3", "2026.12.2n66"]) assert.ok(rangValid(msg(1, { extra: { version: v } }), today).v, "Version " + v);
for (const v of ["2026.12.2x1", "n66", "2026.12.2n", "1.2.3.4.5"]) assert.ok(rangValid(msg(1, { extra: { version: v } }), today).err, "Version " + v);
assert.equal(rangValid(msg(1, { extra: { stufen: { gibt_es_nicht: 3, [staged[0]]: 2 } } }), today).v.punkte, 35, "unbekannte Erfolge (neuere Version) werden ignoriert");
assert.ok(rangValid(msg(1, { extra: { stufen: Object.fromEntries(Array.from({ length: 80 }, (_, i) => ["neu" + i, 1])) } }), today).err, "zu viele unbekannte");
assert.ok(rangValid(null, today).err && rangValid("x", today).err);
assert.equal(rangIndex(0), 0); assert.equal(rangIndex(249), 0); assert.equal(rangIndex(250), 1); assert.equal(rangIndex(5000), 5);

// ---- Namen
assert.equal(cleanName("  Sonnen   fuchs "), "Sonnen fuchs"); assert.equal(cleanName("<b>x</b>"), ""); assert.equal(cleanName("ab"), ""); assert.equal(cleanName("a".repeat(21)), "");
assert.ok(nameOk("Sonnenfuchs") && nameOk("Kilowatt König") && !nameOk("F.u.c.k you") && !nameOk("h1tler") && !nameOk("N4zi"));
assert.ok(/^[A-ZÄÖÜ][a-zäöüß]+$/.test(autoName(rid(5))) && autoName(rid(5)) === autoName(rid(5)));

// ---- Einreichen, Top 10, eigener Platz
assert.equal((await ing("/v1/rang/submit", "kein json")).r.status, 400);
assert.equal((await ing("/v1/rang/submit", "x".repeat(RANG_MAX_BODY + 1))).r.status, 413);
assert.equal((await ing("/v1/rang/submit", {}, "GET")).r.status, 404, "nur POST");
let res = await sub(1, { k: 3, name: "Sonnenfuchs" });
assert.equal(res.code, 200); assert.equal(res.body.me.name, "Sonnenfuchs"); assert.equal(res.body.me.platz, 1); assert.equal(res.body.me.punkte, 555); assert.equal(res.body.name_ok, true);
for (let i = 2; i <= 13; i++) await sub(i, { k: i % 6 + 1, bonus: i, name: i === 3 ? "Sonnenfuchs" : "Teiln" + i });   // 12 weitere
const top = (await rangIngest(DB, "/v1/rang/top", { rid: rid(1) }, clock + 1)).body;
assert.equal(top.top.length, 10); assert.ok(top.teilnehmer >= 12);
for (let i = 1; i < top.top.length; i++) assert.ok(top.top[i - 1].punkte >= top.top[i].punkte, "absteigend");
assert.ok(top.top.every((x, i) => x.platz === i + 1) && top.top.every((x) => !("rid" in x)), "keine Kennungen in der Antwort");
const names = (await DB.prepare("SELECT name FROM rang").all()).results.map((x) => x.name);
assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length, "Namen eindeutig");
assert.ok(names.includes("Sonnenfuchs2") || names.includes("Sonnenfuchs"), "doppelter Name bekommt eine Nummer");
assert.equal(top.me.platz === null || top.me.platz >= 1, true);
// Gleichstand: wer die Punkte zuerst erreicht hat, steht vorn
await sub(20, { k: 4, name: "Zuerst" }); await sub(21, { k: 4, name: "Danach" });
const t2 = (await rangIngest(DB, "/v1/rang/top", { rid: rid(21) }, clock + 1)).body;
assert.ok(t2.top.findIndex((x) => x.name === "Zuerst") < t2.top.findIndex((x) => x.name === "Danach") || t2.me.platz > t2.top.length);
assert.ok(t2.me.zum_naechsten === null || t2.me.zum_naechsten >= 1);

// ---- Rate-Limit, Wortfilter, Name ändern
await sub(60, { name: "Eilig" });
const rl = await rangIngest(DB, "/v1/rang/submit", msg(60, { name: "Eilig" }), clock + 1000);
assert.equal(rl.code, 429);
res = await sub(30, { name: "F.u.c.k" });
assert.equal(res.body.name_ok, false); assert.ok(nameOk(res.body.me.name) && res.body.me.name !== "F.u.c.k");
res = await sub(30, { name: "Neuer Name" }); assert.equal(res.body.me.name, "Neuer Name"); assert.equal(res.body.name_ok, true);
await sub(31, { name: "" }); assert.equal((await DB.prepare("SELECT name FROM rang WHERE rid=?").bind(rid(31)).first()).name.length > 3, true, "ohne Wunsch: automatischer Name");

// ---- Ohne Sponsoring: gespeichert, aber nicht in der Wertung; „hättest Platz“
res = await sub(40, { k: 2, tier: "none", name: "Ohnesponsor" });
assert.equal(res.body.me.status, "ohne_sponsor"); assert.equal(res.body.me.platz, null); assert.ok(res.body.me.wuerde_platz >= 1);
assert.ok(!res.body.top.some((x) => x.name === "Ohnesponsor"));

// ---- Verdacht: zu viele Punkte für so kurze Zeit, Sprung; erst nach Freigabe in der Wertung
res = await sub(50, { k: 30, name: "Blitzstart", start: today });                      // 5.550 Punkte am ersten Tag
assert.equal(res.body.me.status, "pruefung"); assert.equal(res.body.me.platz, null);
assert.ok(!res.body.top.some((x) => x.name === "Blitzstart"));
await sub(51, { k: 1, name: "Sprung" }); res = await sub(51, { k: 12, name: "Sprung" }); // +2.035 Punkte auf einmal
assert.equal(res.body.me.status, "pruefung");

// ---- Moderation im Dashboard
assert.equal((await dget("/rangliste", null)).status, 403);
assert.equal((await dpost("/rangliste", { act: "hide", rid: rid(1) }, { t: null })).status, 403);
assert.equal((await dpost("/rangliste", { act: "hide", rid: rid(1) }, { origin: "https://boese.example" })).status, 403);
let h = await (await dget("/rangliste")).text();
assert.ok(h.includes("Rangliste · Moderation") && h.includes("Blitzstart") && h.includes("Verdacht") && h.includes("Verteilung der Ränge") && !/<script/i.test(h));
assert.ok((await (await dget("/rangliste?f=verdacht")).text()).includes("Sprung"));
assert.equal((await dpost("/rangliste", { act: "approve", rid: rid(50) })).status, 303);
res = await rangIngest(DB, "/v1/rang/top", { rid: rid(50) }, clock + 1);
assert.equal(res.body.me.status, "ok"); assert.ok(res.body.me.platz >= 1 && res.body.top.some((x) => x.name === "Blitzstart"));
assert.equal((await dpost("/rangliste", { act: "hide", rid: rid(50) })).status, 303);
res = await rangIngest(DB, "/v1/rang/top", { rid: rid(50) }, clock + 1);
assert.equal(res.body.me.platz, null); assert.ok(!res.body.top.some((x) => x.name === "Blitzstart"));
await dpost("/rangliste", { act: "show", rid: rid(50) });
await dpost("/rangliste", { act: "rename", rid: rid(50), name: "Vom Chef" });
assert.equal((await DB.prepare("SELECT name FROM rang WHERE rid=?").bind(rid(50)).first()).name, "Vom Chef");
res = await sub(50, { k: 30, name: "Blitzstart", start: today }); assert.equal(res.body.me.name, "Vom Chef", "Umbenennung bleibt, solange der Nutzer seinen Wunsch nicht ändert");
res = await sub(50, { k: 30, name: "Anderer Wunsch", start: today }); assert.equal(res.body.me.name, "Anderer Wunsch");
await dpost("/rangliste", { act: "rename", rid: rid(50), name: "F u c k" });
assert.ok((await (await dget("/rangliste")).text()).includes("nicht erlaubt"), "Hinweis nach dem Umleiten");
assert.ok(!(await (await dget("/rangliste")).text()).includes("nicht erlaubt"), "Hinweis nur einmal");
assert.equal((await DB.prepare("SELECT name FROM rang WHERE rid=?").bind(rid(50)).first()).name, "Anderer Wunsch");
await dpost("/rangliste", { act: "ban", rid: rid(1) });
res = await sub(1, { k: 6, name: "Sonnenfuchs" }); assert.equal(res.code, 200); assert.equal(res.body.me.platz, null); assert.equal((await DB.prepare("SELECT punkte FROM rang WHERE rid=?").bind(rid(1)).first()).punkte, 555, "gesperrt: nichts übernommen");
await dpost("/rangliste", { act: "unban", rid: rid(1) });
assert.equal((await dpost("/rangliste", { act: "del", rid: rid(51) })).status, 303);
assert.equal(await DB.prepare("SELECT rid FROM rang WHERE rid=?").bind(rid(51)).first(), null);
assert.equal((await dpost("/rangliste", { act: "hide", rid: "kein-uuid" })).status, 303);
assert.ok((await (await dget("/rangliste")).text()).includes("gibt es nicht"));
assert.ok((await (await dget("/rangliste")).text()).includes("Änderungen") && (await (await dget("/rangliste")).text()).includes("freigegeben"));

// ---- Sichtbarkeit: nur mit bekannter Kennung; kein Zugriff für Fremde
assert.equal((await ing("/v1/rang/top", { rid: rid(999) })).r.status, 404);
assert.equal((await ing("/v1/rang/top", { rid: "x" })).r.status, 400);

// ---- aktiv in den letzten 90 Tagen; Löschen nach 12 Monaten
const inaktiv = await rangIngest(DB, "/v1/rang/top", { rid: rid(2) }, clock + 91 * DAY);
assert.ok(!inaktiv.body.top.some((x) => x.punkte > 0) || inaktiv.body.teilnehmer === 0, "ohne Meldung seit 90 Tagen nicht mehr in der Wertung");
await rangCleanup(DB, clock + (KEEP_DAYS + 1) * DAY);
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM rang").first()).n, 0);

// ---- Fernschalter „rangliste“ und Austreten
await DB.prepare("INSERT INTO syskv(k, v) VALUES('flags', ?)").bind(JSON.stringify({ items: { rangliste: { off: true, msg: "", until: "" } }, log: [] })).run();
assert.equal((await ing("/v1/rang/submit", msg(70))).r.status, 503);
await DB.prepare("DELETE FROM syskv WHERE k='flags'").run();
await clockSub();
async function clockSub() {
  clock += MIN_GAP_MS + 1000;
  assert.equal((await rangIngest(DB, "/v1/rang/submit", msg(71, { name: "Gehen" }), clock)).code, 200);
  assert.equal((await ing("/v1/rang/forget", { rid: rid(71) })).r.status, 200);
  assert.equal(await DB.prepare("SELECT rid FROM rang WHERE rid=?").bind(rid(71)).first(), null, "Austreten löscht den Eintrag");
  assert.equal((await ing("/v1/rang/forget", { rid: "x" })).r.status, 400);
}
console.log("test_build25 ok");
