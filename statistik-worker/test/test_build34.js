// Build 34: Reiter „Abrechnungen“ – ganzer Weg über worker.fetch: Eingang, Grenzen, Dashboard, Aufräumen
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

assert.ok(DASH.build >= 34);
// ---- Eingang prüft
assert.equal((await post("new", { ...A, text: "" })).error, "empty");
assert.equal((await post("new", { ...A, text: "Hallo", image: "iVBORw0" })).error, "image");
assert.equal((await post("new", { inst: "x", secret: "y", text: "Hallo" })).code, 400);
assert.equal((await post("new", "kein json")).code, 400); assert.equal((await post("gibtsnicht", A)).code, 404); assert.equal((await post("constructor", A)).code, 404);
assert.equal((await post("new", "x".repeat(APP_MAX_BODY + 1))).code, 413);
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM app_inst").first()).n, 0, "Ungültiges legt keinen Zugang an");
assert.deepEqual((await post("poll", A)).tickets, [], "ohne Meldung eine leere Liste");
// ---- anlegen, doppelt senden, fremder Zugriff
const N = { ...A, cat: "fehler", text: "Abschlag <script>x</script> stimmt nicht\nzweite Zeile", image: JPG, version: "0.1.1", geraet: G, nonce: "abcdefgh12" }, id = (await post("new", N)).id;
assert.match(id, /^[0-9a-f]{10}$/); assert.equal((await post("new", N)).id, id); assert.equal((await DB.prepare("SELECT COUNT(*) n FROM app_tickets").first()).n, 1);
assert.equal((await post("poll", { ...A, secret: "f".repeat(32) })).code, 403); assert.equal((await post("reply", { ...B, id, text: "fremd" })).code, 404);
await post("new", { ...B, text: "Andere Frage" }); assert.equal((await post("reply", { ...B, id, text: "fremd" })).code, 404); assert.equal((await post("close", { ...B, id })).code, 404);
const roh = JSON.stringify(DB.raw.prepare("SELECT * FROM app_inst").all()); assert.ok(!roh.includes(A.secret), "Geheimnis nur als Hash");
assert.ok(tele.length === 2 && tele[0].includes("Fehler") && tele[0].includes("/app/" + id) && !tele[0].includes("Abschlag"), "Telegram ohne Text der Meldung");
// ---- Dashboard
assert.equal((await get("/app", "")).status, 403); assert.equal((await get(`/app/${id}/1.jpg`, "")).status, 403);
let h = await (await get("/app")).text();
assert.ok(h.includes('href="/app" class="on">Abrechnungen</a>') && h.includes("mit Screenshot") && h.includes("Abschläge") && !h.includes("<script>x") && !h.includes("Datenbank unvollständig"));
h = await (await get("/app/" + id)).text();
assert.ok(h.includes("zweite Zeile") && h.includes(`/app/${id}/1.jpg`) && h.includes("Test Tab") && !h.includes("quatsch") && !h.includes("<b>120</b>") && !h.includes("<script>x"));
const jpg = await get(`/app/${id}/1.jpg`); assert.equal(jpg.headers.get("content-type"), "image/jpeg"); assert.equal(Buffer.from(await jpg.arrayBuffer()).toString("base64"), JPG);
assert.equal((await get(`/app/${id}/2.jpg`)).status, 404); assert.equal((await get("/app/0000000000")).status, 404);
assert.equal((await senden("/app/" + id, { act: "antwort", text: "x" }, "https://boese.dev")).status, 403);
assert.equal((await senden("/app/" + id, { act: "antwort", text: "Schau ich mir an." })).status, 303);
// ---- Antwort kommt an, Rückfrage öffnet wieder, behoben
let t = (await post("poll", A)).tickets[0]; assert.ok(t.status === "wartet" && t.msgs[1].who === "dev" && t.msgs[1].text === "Schau ich mir an." && t.msgs[0].img === 1);
assert.equal((await post("reply", { ...A, id, text: "Danke", version: "0.1.2" })).code, 200); t = (await post("poll", A)).tickets[0]; assert.ok(t.status === "offen" && t.msgs.length === 3);
assert.ok((await senden("/app/" + id, { act: "behoben", version: "abc" })).headers.get("location").endsWith("?h=version"));
await senden("/app/" + id, { act: "behoben", version: "0.1.2" }); t = (await post("poll", A)).tickets[0]; assert.ok(t.fixed === "0.1.2" && t.status === "geloest");
assert.ok((await (await get("/app?f=geloest")).text()).includes("Behoben in 0.1.2"));
// ---- Grenzen
let r; for (let i = 0; i < APP.stunde; i++) r = await post("new", { ...A, text: "Noch eine " + i }); assert.equal(r.error, "too_many");
// ---- sperren
await senden("/app/" + id, { act: "sperren" }); assert.equal((await post("poll", A)).error, "gesperrt"); await senden("/app/" + id, { act: "sperren" }); assert.equal((await post("poll", A)).code, 200);
// ---- löschen durch den Nutzer, nachts aufräumen
assert.equal((await post("forget", A)).code, 200); assert.equal((await DB.prepare("SELECT COUNT(*) n FROM app_msgs").first()).n, 1); assert.equal((await post("forget", A)).code, 200);
const idB = (await post("poll", B)).tickets[0].id; await appCleanup(DB, Date.now() + 200 * 864e5); assert.equal((await post("poll", B)).tickets.length, 1, "Offenes bleibt");
await post("close", { ...B, id: idB }); await appCleanup(DB, Date.now() + 200 * 864e5); assert.equal((await DB.prepare("SELECT (SELECT COUNT(*) FROM app_inst)+(SELECT COUNT(*) FROM app_msgs)+(SELECT COUNT(*) FROM app_tickets) n").first()).n, 0);
// ---- vor der Migration: Hinweis statt Fehler
const alt = shim(); alt.exec("CREATE TABLE x(a)"); assert.equal((await appIngest(alt, {}, "new", N, Date.now())).code, 503); assert.ok((await appDash({ DB: alt, nowMs: Date.now() })).html.includes("migrate-build34.sql")); await appCleanup(alt, Date.now());
console.log("Build 34: alles in Ordnung");
