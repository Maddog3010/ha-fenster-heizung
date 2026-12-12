// Build 23: Fernschalter (Flags)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { flagsPublic, flagsHtml, FLAG_MAX } from "../src/flags.js";
import { TABS } from "../src/fehler.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const rf = globalThis.fetch; globalThis.fetch = async (u, ...a) => (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : rf(u, ...a));
const DB = shim(); DB.exec(schema);
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" };
const get = (path, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const post = (fields, { t = tok, origin = "https://dash.x.dev", path = "/flags" } = {}) => worker.fetch(new Request(`https://dash.x.dev${path}`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", origin, ...(t ? { "cf-access-jwt-assertion": t } : {}) }, body: new URLSearchParams(fields).toString() }), env);
const pub = async () => { const r = await worker.fetch(new Request("https://stats.x.dev/v1/flags"), env); return { r, j: await r.json() }; };

assert.ok(DASH.build >= 23);
assert.ok(TABS.find((t) => t[0] === "x" && t[3] === true && t[2] === "Flags"));

// ---- öffentlich: leer, kurz zwischenspeicherbar, kein POST
let p = await pub();
assert.equal(p.r.status, 200); assert.deepEqual(p.j, { ok: true, v: 1, flags: {} });
assert.match(p.r.headers.get("cache-control"), /max-age=300/);
assert.equal((await worker.fetch(new Request("https://stats.x.dev/v1/flags", { method: "POST", body: "{}" }), env)).status, 404);

// ---- Dashboard nur hinter Access, nur gleiche Herkunft
assert.equal((await get("/flags", null)).status, 403);
assert.equal((await post({ act: "save", name: "wallbox_kwh", off: "on" }, { t: null })).status, 403);
assert.equal((await post({ act: "save", name: "wallbox_kwh", off: "on" }, { origin: "https://boese.example" })).status, 403);
let h = await (await get("/flags")).text();
assert.ok(h.includes("Fernschalter") && h.includes("Noch kein Schalter") && h.includes('class="on">Flags'));
assert.ok(!/<script/i.test(h), "kein Skript");

// ---- anlegen, abschalten, ausliefern
let r = await post({ act: "save", name: "wallbox_kwh", msg: "Vorübergehend aus <b>Fehler</b>", until: "2026.12.2b28", off: "on" });
assert.equal(r.status, 303);
h = await (await get("/flags")).text();
assert.ok(h.includes("wallbox_kwh") && h.includes("abgeschaltet") && h.includes("bis 2026.12.2b28") && h.includes("gespeichert"));
assert.ok(!h.includes("<b>Fehler</b>"), "Hinweis ohne Markup");
p = await pub();
assert.deepEqual(Object.keys(p.j.flags), ["wallbox_kwh"]);
assert.equal(p.j.flags.wallbox_kwh.until, "2026.12.2b28");
assert.ok(!p.j.flags.wallbox_kwh.msg.includes("<"));

// ---- Prüfungen
const bad = async (f) => { await post(f); return (await (await get("/flags")).text()).includes("fg-msg err"); };
assert.ok(await bad({ act: "save", name: "Falsch-Name!" }));
assert.ok(await bad({ act: "save", name: "ok_name", until: "gestern" }));
assert.ok(await bad({ act: "toggle", name: "gibt_es_nicht" }));
assert.ok(await bad({ act: "boese", name: "wallbox_kwh" }));
assert.deepEqual(Object.keys((await pub()).j.flags), ["wallbox_kwh"]);

// ---- zweiter Schalter ist aktiv (nicht abgeschaltet) und wird nicht ausgeliefert; umschalten
await post({ act: "save", name: "cloud_poll", msg: "" });
assert.deepEqual(Object.keys((await pub()).j.flags), ["wallbox_kwh"]);
await post({ act: "toggle", name: "cloud_poll" });
assert.deepEqual(Object.keys((await pub()).j.flags).sort(), ["cloud_poll", "wallbox_kwh"]);
await post({ act: "toggle", name: "wallbox_kwh" });
assert.deepEqual(Object.keys((await pub()).j.flags), ["cloud_poll"]);
await post({ act: "del", name: "cloud_poll" });
assert.deepEqual((await pub()).j.flags, {});
h = await (await get("/flags")).text();
assert.ok(h.includes("wallbox_kwh: wieder eingeschaltet") && h.includes("cloud_poll: gelöscht"));

// ---- Obergrenze
for (let i = 0; i < FLAG_MAX + 3; i++) await post({ act: "save", name: `f_${i}`, off: "on" });
assert.equal(Object.keys((await pub()).j.flags).length, FLAG_MAX - 1 /* wallbox_kwh ist noch da, aber aktiv */ );

// ---- Ansicht allein
assert.ok(flagsHtml({ items: {}, log: [] }, null, { ok: true, v: 1, flags: {} }).includes("Noch kein Schalter"));
console.log("test_build23 ok");
