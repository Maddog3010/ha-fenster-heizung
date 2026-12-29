// Build 21: Update per Klick (Reiter „Update“, Rückmeldungen der GitHub Action, Zurückrollen, Auto-Update)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import * as U from "../src/update.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const sent = []; let ghStatus = 204;
const rf = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs")) return new Response(JSON.stringify({ keys: [jwk] }));
  if (String(u).startsWith("https://api.github.com/")) { sent.push({ u: String(u), body: JSON.parse(o.body), auth: o.headers.authorization }); return new Response(ghStatus === 204 ? null : "nein", { status: ghStatus }); }
  return rf(u, o);
};
const DB = shim(); DB.exec(schema);
const TOKEN = "t".repeat(40);
const env = { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123", RELEASE_TOKEN: TOKEN, GH_TOKEN: "gh", GITHUB_REPO: "a/b", ZENTRALE_REPO: "z/z" };
const dget = (path, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const dpost = (path, fields, h = {}) => worker.fetch(new Request(`https://dash.x.dev${path}`, { method: "POST", redirect: "manual", headers: { "cf-access-jwt-assertion": tok, origin: "https://dash.x.dev", ...h }, body: new URLSearchParams(fields) }), env);
const ing = (path, body, t = TOKEN) => worker.fetch(new Request(`https://stats.x.dev${path}`, { method: "POST", headers: { authorization: "Bearer " + t }, body: JSON.stringify(body) }), env);
const page = async () => (await dget("/update")).text();

// ---- Zugang
assert.equal((await dget("/update", null)).status, 403, "nur hinter Access");
assert.equal((await worker.fetch(new Request("https://dash.x.dev/update", { method: "POST", headers: { "cf-access-jwt-assertion": tok, origin: "https://boese.example" }, body: "act=start" }), env)).status, 403, "fremde Herkunft");
assert.equal((await ing("/v1/update/heads", { v: 1, heads: {} }, "falsch".repeat(7))).status, 401);
assert.equal((await worker.fetch(new Request("https://stats.x.dev/v1/update/status", { method: "POST", body: "{}" }), { ...env, RELEASE_TOKEN: "" })).status, 401, "ohne Secret nie offen");

// ---- Seite ohne Daten
let h = await page();
assert.ok(h.includes('<a href="/update" class="on">Update</a>') && !/<script/i.test(h) && h.includes("Stand unbekannt") && h.includes("Auto-Update") && h.includes("aus"));
assert.ok(!h.includes("GH_TOKEN</code> fehlt") && !h.includes('http-equiv="refresh"'));

// ---- Stand der Zweige melden
assert.equal((await ing("/v1/update/heads", { v: 1, heads: { zentrale: { sha: "ZZZ" } } })).status, 400);
const heads = { next: { sha: "aaaaaaaaaaaa", build: DASH.build - 1, patch: 0, subject: "alt", date: "2026-12-01" }, zentrale: { sha: "bbbbbbbbbbbb", build: DASH.build + 1, patch: 0, subject: "Neu <b>fett</b>", date: "2026-12-13" }  };
assert.equal((await ing("/v1/update/heads", { v: 1, heads })).status, 200);
h = await page();
assert.ok(h.includes(`Build ${DASH.build + 1}`) && h.includes("neuer") && h.includes("älter") && h.includes("Neu &lt;b&gt;fett&lt;/b&gt;") && !h.includes("<b>fett</b>"));

// ---- Rückfrage, dann Start
const opts = { src: "zentrale", tests: "on", backup: "on", rollback: "on" };
let r = await dpost("/update", { act: "ask", ...opts });
assert.equal(r.status, 303); assert.equal(r.headers.get("location"), "/update?frage=zentrale");
h = await (await dget("/update?frage=zentrale")).text();
assert.ok(h.includes("Wirklich aktualisieren?") && h.includes('name="act" value="start"') && h.includes(`Build ${DASH.build + 1}`));
assert.ok(!(await (await dget("/update?frage=%3Cx%3E")).text()).includes("Wirklich aktualisieren?"), "unbekannte Quelle wird ignoriert");
assert.equal(sent.length, 0, "Rückfrage startet nichts");
r = await dpost("/update", { act: "start", ...opts });
assert.equal(r.status, 303); assert.equal(sent.length, 1);
let key = sent[0].body.inputs.key;
assert.equal(sent[0].u, "https://api.github.com/repos/z/z/actions/workflows/update.yml/dispatches");
assert.equal(sent[0].auth, "Bearer gh"); assert.equal(sent[0].body.ref, "main");
assert.deepEqual({ ...sent[0].body.inputs, key: "-" }, { mode: "update", source: "zentrale", key: "-", tests: "true", backup: "true", autorollback: "true", version_id: "", auto: "false" });
assert.match(key, /^[0-9a-f]{12}$/);
h = await page();
assert.ok(h.includes('http-equiv="refresh"') && h.includes("läuft"), "Seite lädt während des Laufs nach");
// zweiter Start, solange einer läuft
r = await dpost("/update", { act: "start", ...opts }); assert.equal(sent.length, 1, "kein zweiter Lauf");
assert.ok((await page()).includes("läuft schon ein Update"));

// ---- Rückmeldungen der Action
assert.equal((await ing("/v1/update/status", { v: 1, key: "nix" })).status, 400);
assert.equal((await ing("/v1/update/status", { v: 1, key, steps: { tests: "ok" }, notes: { tests: "16 Dateien grün" }, status: "läuft", run: "https://github.com/a/b/actions/runs/9" })).status, 200);
assert.equal((await ing("/v1/update/status", { v: 1, key, steps: { backup: "ok", boese: "ok", migrate: "hacken" }, notes: { backup: "Marke 00000085-0000…" } })).status, 200);
h = await page();
assert.ok(h.includes("16 Dateien grün") && h.includes("Marke 00000085") && !h.includes("hacken"));
const V1 = "11111111-1111-4111-8111-111111111111", V0 = "00000000-0000-4000-8000-000000000000", MARK = "00000085-0000024c-00004c6d-8e61117bf38d7adb71b40d2bb6e8ec37";
assert.equal((await ing("/v1/update/status", { v: 1, key, status: "fertig", steps: { migrate: "ok", deploy: "ok", health: "ok" }, version_id: V1, prev_version: V0, mark: MARK, build: DASH.build + 1, patch: 0, tests: "16 Testdateien grün", migs: ["migrate-build99.sql", "../../etc/passwd"], run: "javascript:alert(1)" })).status, 200);
h = await page();
assert.ok(h.includes("erfolgreich") && h.includes(MARK) && h.includes("migrate-build99.sql") && !h.includes("passwd") && !h.includes("javascript:") && !h.includes('http-equiv="refresh"'));
assert.ok(h.includes('name="act" value="rollback"'), "Zurückrollen-Knopf am letzten erfolgreichen Update");

// ---- Zurückrollen: nur auf die gemerkte vorige Version
r = await dpost("/update", { act: "rollback", key: "ffffffffffff" }); assert.equal(sent.length, 1);
assert.ok((await page()).includes("keine frühere Version"));
r = await dpost("/update", { act: "rollback", key });
assert.equal(sent.length, 2); assert.equal(sent[1].body.inputs.mode, "rollback"); assert.equal(sent[1].body.inputs.version_id, V0);
const rkey = sent[1].body.inputs.key;
await ing("/v1/update/status", { v: 1, key: rkey, status: "fertig", steps: { deploy: "ok", health: "ok" }, build: DASH.build, patch: 0 });
h = await page();
assert.ok(h.includes("zurückgerollt") && !h.includes('name="act" value="rollback"'), "nach dem Zurückrollen kein zweiter Knopf");

// ---- Fehler vor dem Deploy, GitHub lehnt ab
r = await dpost("/update", { act: "start", ...opts }); key = sent[2].body.inputs.key;
await ing("/v1/update/status", { v: 1, key, status: "fehler", steps: { tests: "fehler" }, error: "Test test/x.js ist rot – es wurde nichts verändert.", log: "AssertionError <x>" });
h = await page();
assert.ok(h.includes("fehlgeschlagen") && h.includes("nichts verändert") && h.includes("AssertionError &lt;x&gt;"));
ghStatus = 403;
r = await dpost("/update", { act: "start", ...opts });
h = await page();
assert.ok(h.includes("GitHub antwortet 403") && sent.length === 4);
ghStatus = 204;

// ---- Einstellungen, Quelle neu einlesen
await dpost("/update", { act: "save", src: "next", auto: "on", auto_src: "next" });
h = await page();
assert.ok(h.includes('value="next" checked') && /name="auto" checked/.test(h) && !/name="tests" checked/.test(h) && h.includes('<option value="next" selected>next (alt)</option>'));
await dpost("/update", { act: "check" });
assert.deepEqual(sent.slice(-2).map((x) => [x.u.split("/repos/")[1], x.body.inputs.mode]), [["z/z/actions/workflows/update.yml/dispatches", "heads"], ["a/b/actions/workflows/worker-update.yml/dispatches", "heads"]]);

// ---- Abgelaufener Lauf blockiert nicht
const old = (await DB.prepare("SELECT v FROM syskv WHERE k='upd_runs'").first()).v;
await DB.prepare("INSERT INTO syskv(k,v) VALUES('upd_runs',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify([{ key: "abababababab", at: "2026-01-01T00:00:00.000Z", status: "läuft", steps: {}, mode: "update" }])).run();
const fake = async () => new Response(null, { status: 204 }); let n = 0; const cnt = async () => { n++; return new Response(null, { status: 204 }); };
let res = await U.updDash({ DB, env, form: new URLSearchParams({ act: "start", src: "zentrale" }), cur: DASH, nowMs: Date.parse("2026-12-12T10:00:00Z"), fetcher: cnt });
assert.equal(n, 1, "nach 45 Minuten ohne Rückmeldung darf ein neuer Lauf starten");
assert.ok((await U.updDash({ DB, env, cur: DASH, nowMs: Date.parse("2026-12-12T10:00:00Z") })).html.includes("keine Rückmeldung"));

// ---- Auto-Update (standardmäßig aus, nie zweimal derselbe Stand, immer mit Schutz)
const DB2 = shim(); DB2.exec(schema); const env2 = { ...env, DB: DB2 }; const calls = [];
const f2 = async (u, o) => { calls.push(JSON.parse(o.body).inputs); return new Response(null, { status: 204 }); };
const cur = { build: 21, patch: 0, date: "2026-12-12" };
assert.equal(await U.updAuto({ DB: DB2, env: env2, cur, fetcher: f2 }), "aus", "ohne Einschalten passiert nie etwas");
await DB2.prepare("INSERT INTO syskv(k,v) VALUES('upd_heads',?)").bind(JSON.stringify({ zentrale: { sha: "bbbbbbbbbbbb", build: 22, patch: 0, subject: "x", date: "" } })).run();
assert.equal(await U.updAuto({ DB: DB2, env: env2, cur, fetcher: f2 }), "aus");
await U.updDash({ DB: DB2, env: env2, form: new URLSearchParams({ act: "save", src: "zentrale", auto: "on", auto_src: "zentrale" }), cur, fetcher: f2 });   // Schutz-Schalter bewusst aus
assert.equal(calls.length, 0);
assert.equal(await U.updAuto({ DB: DB2, env: env2, cur, fetcher: f2, nowMs: Date.now() }), "gestartet");
assert.deepEqual({ ...calls[0], key: "-" }, { mode: "update", source: "zentrale", key: "-", tests: "true", backup: "true", autorollback: "true", version_id: "", auto: "true" }, "Auto-Update läuft immer mit Tests, Sicherung, Zurückrollen");
assert.equal(await U.updAuto({ DB: DB2, env: env2, cur, fetcher: f2 }), "dieser Stand wurde schon versucht");
assert.equal(await U.updAuto({ DB: DB2, env: env2, cur: { ...cur, build: 22 }, fetcher: f2 }), "nichts Neues");
assert.equal(calls.length, 1);
// Auto-Update ohne GH_TOKEN scheitert sichtbar und wiederholt sich nicht
const DB3 = shim(); DB3.exec(schema);
await DB3.prepare("INSERT INTO syskv(k,v) VALUES('upd_heads',?)").bind(JSON.stringify({ zentrale: { sha: "dddddddddddd", build: 30, patch: 0, subject: "", date: "" } })).run();
await DB3.prepare("INSERT INTO syskv(k,v) VALUES('upd_cfg',?)").bind(JSON.stringify({ auto: true, auto_src: "zentrale" })).run();
assert.match(await U.updAuto({ DB: DB3, env: { ...env, DB: DB3, GH_TOKEN: "" }, cur, fetcher: f2 }), /GH_TOKEN fehlt/);
assert.equal(await U.updAuto({ DB: DB3, env: { ...env, DB: DB3 }, cur, fetcher: f2 }), "dieser Stand wurde schon versucht");

// ---- Prüfung der Meldungen
assert.equal(U.validRunStatus({ v: 2, key: "0123456789ab" }), null);
assert.deepEqual(U.validRunStatus({ v: 1, key: "0123456789ab", version_id: "kein-uuid", mark: "x" }), { key: "0123456789ab", steps: {}, notes: {} });
assert.deepEqual(U.SOURCES, ["zentrale", "next"]);

// ---- Build 36: zwei Repositories. Jedes meldet nur seine Quelle, die andere bleibt stehen; alte Einstellungen werden bereinigt
const DB4 = shim(); DB4.exec(schema); const env4 = { ...env, DB: DB4 }, H = (b) => ({ sha: "abcabcabcabc", build: b, patch: 0, subject: "s", date: "" }), c4 = [];
const f4 = async (u, o) => { c4.push([u.split("/repos/")[1].split("/actions")[0], JSON.parse(o.body).inputs.mode]); return new Response(null, { status: 204 }); };
const req4 = { headers: new Headers({ authorization: "Bearer " + TOKEN }) };
await U.updIngest(DB4, env4, req4, "/v1/update/heads", { v: 1, heads: { zentrale: H(40) } }, Date.now());
await U.updIngest(DB4, env4, req4, "/v1/update/heads", { v: 1, heads: { main: H(29), beta: H(29), next: H(36) } }, Date.now());
const hd = JSON.parse((await DB4.prepare("SELECT v FROM syskv WHERE k='upd_heads'").first()).v);
assert.ok(hd.zentrale.build === 40 && hd.next.build === 36 && !hd.main && !hd.beta);
await DB4.prepare("INSERT INTO syskv(k,v) VALUES('upd_cfg',?)").bind(JSON.stringify({ src: "beta", auto: true, auto_src: "beta" })).run();
assert.equal(await U.updAuto({ DB: DB4, env: env4, cur, fetcher: f4 }), "aus", "Auto-Update auf eine weggefallene Quelle startet nichts");
await U.updDash({ DB: DB4, env: env4, form: new URLSearchParams({ act: "start", src: "next" }), cur, fetcher: f4 });
assert.deepEqual(c4, [["a/b", "update"]], "next läuft weiter über das alte Repository");
console.log("test_build21_update ok");
