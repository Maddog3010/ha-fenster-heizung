// Build 15: komplettes Fehlerprotokoll je Nutzer – Eingang, eine Datei je Kennung, einmal am Tag, Schutz, Dashboard, Löschen, Migration
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import * as P from "../src/protokoll.js";
import * as Y from "../src/system.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const mig = readFileSync(new URL("../migrate-build15.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(h + "." + p).sign(privateKey).toString("base64url")}`; })();
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, ...a) => (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : realFetch(u, ...a));
const mkenv = (sql = schema) => { const DB = shim(); DB.exec(sql); return { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" }; };
const post = (env, path, body) => worker.fetch(new Request(`https://stats.x.dev${path}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }), env);
const dget = (env, path, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const ID = () => crypto.randomUUID();
const today = new Date().toISOString().slice(0, 10);
const rows = (env, w = "1=1") => env.DB.raw.prepare(`SELECT * FROM err_logs WHERE ${w}`).all();
assert.ok(DASH.build >= 15);

const entry = (o = {}) => ({ t: `${today}T08:15`, fp: "0123456789ab", src: "backend", mod: "Modul 17", kind: "KeyError", where: "addons/muell/logic.py:88 _read", msg: "KeyError: 'date'", n: 2, chain: ["addons/muell/logic.py:88 _read", "addons/muell/manager.py:41 refresh"], ctx: ["Sensor lieferte leere Attribute"], ...o });
const LOG = (id, o = {}) => ({ schema: 1, id, day: today, version: "2026.12.1b5", channel: "beta", ha: "2026.11.3", mods: ["mu", "ev"], entries: [entry()], ...o });
const report = (id) => post(mkenvRef, "/v1/errors", { schema: 4, id, version: "2026.12.1b5", channel: "beta", ha: "2026.11.3", mods: [], errors: [] });
let mkenvRef;

// ---------------------------------------------------------------- Eingang: eine Datei je Kennung, einmal am Tag, nur bekannte Kennungen
{
  const env = mkenv(); mkenvRef = env;
  const id = ID();
  let x = await post(env, "/v1/errors/log", LOG(id));
  assert.equal(x.status, 403, "ohne vorherigen Bericht: unbekannte Kennung"); assert.equal((await x.json()).error, "unbekannt");
  assert.equal((await report(id)).status, 200);
  x = await post(env, "/v1/errors/log", LOG(id)); assert.equal(x.status, 200); assert.equal((await x.json()).n, 1);
  assert.equal(rows(env).length, 1);
  x = await post(env, "/v1/errors/log", LOG(id, { entries: [entry({ fp: "ba9876543210" })] }));
  assert.equal(x.status, 409, "zweite Datei am selben Tag wird abgelehnt"); assert.equal((await x.json()).error, "schon_da");
  assert.equal(rows(env).length, 1); assert.ok(rows(env)[0].data.includes("0123456789ab"), "die erste Datei bleibt");
  // am nächsten Tag ersetzt die neue Datei die alte – nie zwei Dateien je Kennung
  env.DB.raw.prepare("UPDATE err_logs SET day=?").run(new Date(Date.now() - 864e5).toISOString().slice(0, 10));
  x = await post(env, "/v1/errors/log", LOG(id, { entries: [entry({ fp: "ba9876543210" })] })); assert.equal(x.status, 200);
  assert.equal(rows(env).length, 1); assert.ok(rows(env)[0].data.includes("ba9876543210") && !rows(env)[0].data.includes("0123456789ab"));
  assert.equal(rows(env)[0].day, today);
  console.log("Build-15-Eine-Datei OK");
}

// ---------------------------------------------------------------- Prüfung, zweite Bereinigung, Größe
{
  const env = mkenv(); mkenvRef = env;
  const id = ID(); await report(id);
  for (const bad of [LOG(id, { schema: 2 }), LOG(id, { id: "x" }), LOG(id, { channel: "stable" }), LOG(id, { entries: [] }), LOG(id, { entries: Array(201).fill(entry()) }),
    LOG(id, { day: "2020-01-01" }), LOG(id, { entries: [entry({ fp: "zz" })] }), LOG(id, { entries: [entry({ src: "x" })] }), LOG(id, { entries: [entry({ t: "heute" })] }),
    LOG(id, { entries: [entry({ ctx: ["a", "b", "c", "d"] })] }), LOG(id, { entries: [entry({ chain: ["../../etc/passwd:1"] })] }), LOG(id, { ha: "<script>" }), "kaputt", "[]"]) {
    const x = await post(env, "/v1/errors/log", bad); assert.equal(x.status, 400, JSON.stringify(bad).slice(0, 80));
  }
  assert.equal((await post(env, "/v1/errors/log", "x".repeat(P.LOG_MAX_BODY + 1))).status, 413);
  assert.equal(rows(env).length, 0);
  // falls die Integration etwas übersieht: Adressen, Entitäten, Schlüssel, Pfade werden noch einmal entfernt
  const dirty = entry({ msg: "Fehler bei sensor.wohnzimmer_temp von 192.168.1.20 unter https://x.example/a?t=1 mail a@b.de", ctx: ["Token eyJhbGciOiJSUzI1NiJ9abcdef geladen aus /config/secrets/x"] });
  assert.equal((await post(env, "/v1/errors/log", LOG(id, { entries: [dirty] }))).status, 200);
  const d = rows(env)[0].data;
  for (const s of ["wohnzimmer", "192.168", "x.example", "a@b.de", "eyJhbGci", "/config/secrets"]) assert.ok(!d.includes(s), s);
  assert.ok(d.includes("sensor.*") && d.includes("<adresse>"));
  assert.equal(P.cleanLine("light.küche_1 und switch.abc", 99), "light.* und switch.*");
  console.log("Build-15-Pruefung OK");
}

// ---------------------------------------------------------------- Überfüllung, falscher Tag
{
  const env = mkenv(); mkenvRef = env;
  const id = ID(); await report(id);
  assert.equal((await post(env, "/v1/errors/log", LOG(id, { day: new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10) }))).status, 400);
  const ins = env.DB.raw.prepare("INSERT INTO err_logs(rid, day, ts, version, channel, ha, n, size, fps, data) VALUES(?,?,?,?,?,?,?,?,?,?)");
  for (let i = 0; i < P.LOG_MAX_ROWS; i++) ins.run("r" + i, today, 1, "2026.12.1b5", "beta", "", 1, 2, "[]", "{}");
  const x = await post(env, "/v1/errors/log", LOG(id)); assert.equal(x.status, 429); assert.equal((await x.json()).error, "voll");
  console.log("Build-15-Voll OK");
}

// ---------------------------------------------------------------- Dashboard: nur hinter Access, nur Text, Gruppen über mehrere Nutzer, Download
{
  const env = mkenv(); mkenvRef = env;
  const a = ID(), c = ID(); await report(a); await report(c);
  env.DB.raw.prepare("INSERT INTO err_groups(fp, src, mod, kind, where_, msg, first_day, last_day, status, fixed_in) VALUES('0123456789ab','backend','Modul 17','KeyError','x','KeyError: date',?,?,'behoben','2026.12.1b4')").run(today, today);
  await post(env, "/v1/errors/log", LOG(a, { entries: [entry({ msg: "<img src=x onerror=alert(1)>" }), entry({ fp: "aaaaaaaaaaaa", kind: "ValueError" })] }));
  await post(env, "/v1/errors/log", LOG(c));
  assert.equal((await dget(env, "/protokolle", null)).status, 403);
  assert.equal((await dget(env, "/protokolle/" + a.slice(0, 13), "falsch")).status, 403);
  let x = await dget(env, "/protokolle"), t = await x.text();
  assert.equal(x.status, 200); assert.ok(t.includes("Gleiche Fehler in den Protokollen") && t.includes(a.slice(0, 13)) && !t.includes(a), "nur die Kurzform der Kennung");
  assert.ok(t.includes('<a href="/protokolle" class="on">Protokolle</a>'));
  assert.match(t, /KeyError: KeyError: date<\/a><\/td><td>Modul 17<\/td><td>2<\/td>/, "derselbe Fehler bei zwei Nutzern = eine Zeile");
  x = await dget(env, "/protokolle/" + a.slice(0, 13)); t = await x.text();
  assert.equal(x.status, 200); assert.ok(!t.includes("<img src=x") && t.includes("&lt;img src=x"), "Inhalt wird maskiert");
  assert.ok(t.includes("wieder da (behoben in 2026.12.1b4)"), "Version 2026.12.1b5 ≥ behoben in → wieder da"); assert.ok(t.includes('class="tg neu"'));
  x = await dget(env, "/protokolle/" + a.slice(0, 13) + ".json");
  assert.equal(x.status, 200); assert.ok(x.headers.get("content-type").startsWith("application/json") && x.headers.get("content-disposition").startsWith("attachment") && x.headers.get("x-content-type-options") === "nosniff");
  assert.equal(JSON.parse(await x.text()).entries.length, 2);
  assert.equal((await dget(env, "/protokolle/00000000-0000")).status, 404);
  assert.equal((await dget(env, "/protokolle/unsinn")).status, 404);
  assert.equal((await worker.fetch(new Request("https://dash.x.dev/protokolle", { method: "POST", headers: { "cf-access-jwt-assertion": tok }, body: "x" }), env)).status, 404, "nur lesen");
  console.log("Build-15-Dashboard OK");
}

// ---------------------------------------------------------------- Löschen und Aufräumen
{
  const env = mkenv(); mkenvRef = env;
  const a = ID(), c = ID(); await report(a); await report(c);
  await post(env, "/v1/errors/log", LOG(a)); await post(env, "/v1/errors/log", LOG(c));
  assert.equal((await post(env, "/v1/errors/log/forget", { id: "x" })).status, 400);
  assert.equal((await post(env, "/v1/errors/log/forget", { id: a })).status, 200);
  assert.equal(rows(env).length, 1); assert.equal(env.DB.raw.prepare("SELECT COUNT(*) n FROM err_reporters WHERE rid=?").get(a).n, 1, "Berichte bleiben");
  assert.equal((await post(env, "/v1/errors/forget", { id: c })).status, 200);
  assert.equal(rows(env).length, 0, "alles löschen nimmt auch das Protokoll mit");
  await report(a); await post(env, "/v1/errors/log", LOG(a));
  env.DB.raw.prepare("UPDATE err_logs SET day=?").run(new Date(Date.now() - 31 * 864e5).toISOString().slice(0, 10));
  await P.dbLogCleanup(env.DB, Date.now()); assert.equal(rows(env).length, 0, "nach 30 Tagen weg");
  await post(env, "/v1/errors/log", LOG(a)); await P.dbLogCleanup(env.DB, Date.now()); assert.equal(rows(env).length, 1, "frische bleibt");
  console.log("Build-15-Loeschen OK");
}

// ---------------------------------------------------------------- Zähler und Migration auf bestehender Datenbank
{
  assert.equal(Y.kindOf("/v1/errors/log", 200), "proto:ok"); assert.equal(Y.kindOf("/v1/errors/log", 409), "proto:409"); assert.equal(Y.kindOf("/v1/errors/log/forget", 200), "forget:ok");
  const old = schema.replace(/-- Build 15[\s\S]*$/, "");
  const e3 = mkenv(old); mkenvRef = e3;
  const id = ID(); await report(id);
  assert.equal((await post(e3, "/v1/errors/log", LOG(id))).status, 503, "ohne Tabelle: Bericht geht weiter, Protokoll wartet");
  assert.equal((await post(e3, "/v1/errors/log/forget", { id })).status, 200);
  assert.equal((await post(e3, "/v1/errors/forget", { id })).status, 200);
  await P.dbLogCleanup(e3.DB, Date.now());
  let h = await (await dget(e3, "/protokolle")).text();
  assert.ok(h.includes("migrate-build15.sql"), "Hinweis mit Befehl"); assert.ok(!h.includes("<script"));
  assert.ok((await Y.schemaCheck(e3.DB)).some((c) => c.b === 15 && !c.ok));
  e3.DB.exec(mig); e3.DB.exec(mig);   // mehrfach ausführen schadet nicht
  e3.DB.exec(readFileSync(new URL("../migrate-build16.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build19.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build25.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build27.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build28.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build29.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build30.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build32.sql", import.meta.url), "utf8"));
  e3.DB.exec(readFileSync(new URL("../migrate-build34.sql", import.meta.url), "utf8"));
  assert.ok((await Y.schemaCheck(e3.DB)).every((c) => c.ok));
  await report(id); assert.equal((await post(e3, "/v1/errors/log", LOG(id))).status, 200);
  console.log("Build-15-Migration OK");
}
console.log("Build-15-Tests OK");
