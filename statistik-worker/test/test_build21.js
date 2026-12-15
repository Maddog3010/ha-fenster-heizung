// Build 21: Design (Farbsystem Hell/Dunkel per Cookie, Reiter mit Symbol, Kopf mit Szene, kein Skript)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { ACC, ICON, SCENE, THEME_VARS, THEME_CSS, themeOf, sparkSvg } from "../src/design.js";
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
const dget = (path, h = {}, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: { ...(t ? { "cf-access-jwt-assertion": t } : {}), ...h } }), env);

assert.ok(DASH.build >= 21);
// Jeder sichtbare Reiter hat Farbe, Symbol und Szene; alles SVG
for (const [k] of TABS) { assert.ok(ACC[k] && ICON[k] && SCENE[k], k); assert.ok(ICON[k].startsWith("<svg") && SCENE[k].startsWith("<svg")); }
// Farbsystem: beide Themen, Gerät als Vorgabe
assert.ok(THEME_VARS.includes("html[data-theme=light]") && THEME_VARS.includes("prefers-color-scheme:light"));
assert.ok(THEME_CSS.includes('a[href="/fehler"]::before') && THEME_CSS.includes('a[href="/"]::before') && THEME_CSS.includes("max-width:900px"));
// Seiten: kein Skript, Kopf mit Szene, Reiter mit Marke, Umschalter
for (const p of ["/", "/fehler", "/system", "/protokolle", "/umfragen", "/release"]) {
  const h = await (await dget(p)).text();
  assert.ok(!/<script/i.test(h), `${p}: kein Skript`);
  assert.ok(h.includes('class="ban kd"') && h.includes('class="kdsz"') && h.includes('class="tbrand"') && h.includes('href="/theme?to=dark"'), p);
  assert.ok(!/#(?:111110|1a1a19|3a3a38|8d8c84)\b/i.test(h.replace(/<svg[\s\S]*?<\/svg>/g, "")), `${p}: keine festen Alt-Farben im Stil`);
}
// Cookie: Hell/Dunkel merken, Weiterleitung nur auf die eigene Seite
let r = await dget("/theme?to=light", { referer: "https://dash.x.dev/fehler?alle=1" });
assert.equal(r.status, 302); assert.equal(r.headers.get("location"), "/fehler?alle=1");
assert.ok(/sw-theme=light; Path=\//.test(r.headers.get("set-cookie")) && /Secure/.test(r.headers.get("set-cookie")));
r = await dget("/theme?to=dark", { referer: "https://boese.example/x" }); assert.equal(r.headers.get("location"), "/", "fremde Herkunft wird ignoriert");
r = await dget("/theme?to=auto"); assert.ok(/sw-theme=; .*Max-Age=0/.test(r.headers.get("set-cookie")));
r = await dget("/theme?to=<x>"); assert.ok(/Max-Age=0/.test(r.headers.get("set-cookie")), "unbekannter Wert löscht nur");
assert.equal((await dget("/theme?to=light", {}, null)).status, 403, "nur hinter Access");
assert.equal((await dget("/theme?to=light", {}, "falsch")).status, 403);
// Seite trägt das gewählte Thema
assert.ok((await (await dget("/", { cookie: "a=1; sw-theme=light" })).text()).includes('<html lang="de" data-theme="light">'));
assert.ok((await (await dget("/", { cookie: "sw-theme=dark" })).text()).includes('data-theme="dark"'));
assert.ok(!(await (await dget("/", { cookie: "sw-theme=evil\"><script>" })).text()).includes('<html lang="de" data-theme'), "nur light oder dark");
assert.equal(themeOf(new Request("https://x/", { headers: { cookie: "sw-theme=lightx" } })), "");
// CSV und JSON bleiben unberührt
const csv = await dget("/export/versionen.csv"); assert.ok((csv.headers.get("content-type") || "").startsWith("text/csv")); assert.ok(!(await csv.text()).includes("<html"));
assert.ok(sparkSvg([1, 2, 3]).includes("<polyline") && sparkSvg([1]) === "");
console.log("test_build21 ok");
