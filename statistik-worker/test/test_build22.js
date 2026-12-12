// Build 22: Release-Radar (Verbreitung je Version, Tempo, Urteil, Reiter „Releases“)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { radarCompute, radarHtml, RADAR_CSS } from "../src/radar.js";
import { TABS } from "../src/fehler.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const rf = globalThis.fetch; globalThis.fetch = async (u, ...a) => (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : rf(u, ...a));
const mk = () => { const DB = shim(); DB.exec(schema); return { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" }; };
const dget = (env, path, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const DAY = 86400000, S = (ms) => new Date(ms).toISOString().slice(0, 10), today = S(Date.now()), ago = (n) => S(Date.now() - n * DAY);

assert.ok(DASH.build >= 22);
assert.ok(TABS.find((t) => t[0] === "r" && t[3] === true), "Reiter Releases ist sichtbar");

// ---- Rechnung: 20 Installationen, A seit 10 Tagen, B seit 4 Tagen; B-Anteil 10, 30, 50, 70, 90 %
const A = "2026.12.1", B = "2026.12.2", dl = [];
for (let d = 10; d >= 0; d--) for (let i = 0; i < 20; i++) {
  const k = 4 - d, onB = d <= 4 ? i < [2, 6, 10, 14, 18][k] : false;
  dl.push({ day: ago(d), id: "i" + i, version: onB ? B : A });
}
const R = radarCompute({ dl, rel: [{ v: A, d: ago(10) }, { v: B, d: ago(4) }], reife: [], versions: [[B, 18], [A, 2]], a30: 20, today });
const rb = R.items[0], ra = R.items[1];
assert.equal(rb.v, B); assert.equal(rb.live, 4);
assert.deepEqual(rb.curve, [10, 30, 50, 70, 90]);
assert.deepEqual(rb.reach, { 25: 1, 50: 2, 80: 4 });
assert.equal(rb.share, 90);
assert.equal(ra.curve[0], 100);                      // A ist am Tag des Erscheinens bei allen
assert.equal(ra.first, true); assert.deepEqual(ra.reach, { 25: null, 50: null, 80: null }, "erste Version hat keinen Rollout");
assert.equal(R.newestStable.v, B); assert.equal(R.median, 2);
assert.equal(R.newestBeta, null);
// Sonderfälle: Lücken ohne Meldungen, Version ohne Daten, begrenzte Anzahl
const R2 = radarCompute({ dl: [], rel: [{ v: B, d: ago(3) }], reife: [], versions: [], a30: 0, today });
assert.deepEqual(R2.items[0].curve, [null, null, null, null]); assert.equal(R2.items[0].reach[50], null); assert.equal(R2.median, null);
const many = Array.from({ length: 9 }, (_, i) => ({ v: `2026.12.${i + 1}`, d: ago(i) }));
assert.equal(radarCompute({ dl: [], rel: many, reife: [], versions: [], a30: 0, today }).items.length, 6);
// Hinweise: langsame Verbreitung und Warnung aus der Reife
const slow = radarCompute({ dl: [], rel: [{ v: A, d: ago(12) }], reife: [{ v: A, amp: "gut", why: "ok", quote: 0.1, clean: 0.99 }], versions: [[A, 3]], a30: 20, today });
assert.ok(slow.notes.some((n) => n.t === "info" && n.m.includes("langsam")));
const warn = radarCompute({ dl: [], rel: [{ v: B, d: ago(2) }], reife: [{ v: B, amp: "Hotfix prüfen", why: "1 neuer offener Fehler", quote: 0.3, clean: 0.9 }], versions: [[B, 5]], a30: 20, today });
assert.ok(warn.notes.some((n) => n.t === "warn" && n.m.includes("Hotfix prüfen")));

// ---- Seite: leer, dann mit Daten; nur hinter Access; kein Skript; Text wird maskiert
let env = mk();
assert.equal((await dget(env, "/releases", null)).status, 403, "nur hinter Access");
let h = await (await dget(env, "/releases")).text();
assert.ok(h.includes("Noch keine Versionen gemeldet") && h.includes('<a href="/releases" class="on">Releases</a>') && !/<script/i.test(h));
env = mk();
for (const x of dl) await env.DB.prepare("INSERT INTO daily(day,id,version,channel) VALUES(?,?,?,?)").bind(x.day, x.id, x.version, "stable").run();
for (let i = 0; i < 20; i++) await env.DB.prepare("INSERT INTO installs(id,first_day,last_day,version,channel,last_ts) VALUES(?,?,?,?,?,?)").bind("i" + i, ago(10), today, i < 18 ? B : A, "stable", Date.now()).run();
h = await (await dget(env, "/releases")).text();
assert.ok(h.includes("<polyline") && h.includes(">2026.12.2</b>") && h.includes("2 Tage") && h.includes("90 %") && h.includes("Release-Radar"), "Kurve, Tabelle, Anteil");
assert.ok(!/<script/i.test(h) && h.includes('class="ban kd"') && h.includes("var(--acc)"));
assert.equal((await dget(env, "/releases?x=1")).status, 200);
assert.equal((await worker.fetch(new Request("https://dash.x.dev/releases", { method: "POST", headers: { "cf-access-jwt-assertion": tok, origin: "https://dash.x.dev" }, body: "a=1" }), env)).status, 404, "nur lesen");
assert.ok(RADAR_CSS.includes(".rleg"));
assert.ok(radarHtml({ items: [], notes: [], lag: { total: 0, list: [], any: false } }).includes("Noch keine Versionen"));
console.log("test_build22 ok");
