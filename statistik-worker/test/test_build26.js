// Build 26: Wochenbericht (Reiter „Bericht“)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, createSign } from "node:crypto";
import worker, { DASH } from "../src/worker.js";
import { berichtCompute, berichtHtml, berichtText, berichtLoad, BERICHT_CSS } from "../src/bericht.js";
import { TABS } from "../src/fehler.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = (() => { const h = b({ alg: "RS256", kid: "k1" }), p = b({ aud: ["aud123"], iss: "https://t.cloudflareaccess.com", exp: Math.floor(Date.now() / 1000) + 600 }); return `${h}.${p}.${createSign("RSA-SHA256").update(`${h}.${p}`).sign(privateKey, "base64url")}`; })();
const rf = globalThis.fetch; globalThis.fetch = async (u, ...a) => (String(u).includes("cloudflareaccess.com/cdn-cgi/access/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : rf(u, ...a));
const mk = () => { const DB = shim(); DB.exec(schema); return { DB, INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180", TEAM_DOMAIN: "t.cloudflareaccess.com", POLICY_AUD: "aud123" }; };
const dget = (env, path, t = tok) => worker.fetch(new Request(`https://dash.x.dev${path}`, { redirect: "manual", headers: t ? { "cf-access-jwt-assertion": t } : {} }), env);
const DAY = 86400000, S = (ms) => new Date(ms).toISOString().slice(0, 10), today = S(Date.now()), ago = (n) => S(Date.now() - n * DAY);

assert.ok(DASH.build >= 26);
assert.ok(TABS.find((t) => t[0] === "b" && t[3] === true), "Reiter Bericht ist sichtbar");

const base = { today, from: ago(6), active: 80, activePrev: 100, neu: 5, neuPrev: 9, weg: 30, tiers: { sponsor: 4, max: 2, none: 74 }, tiersPrev: { sponsor: 3, max: 2 },
  versions: [["2026.12.2", 60]], reporters: 40, withErr: 10, reportersPrev: 50, withErrPrev: 5, newErrors: [], openErrors: 0, rang: null, answers: 3, flagsOff: [], cron: { day: today, time: "03:17:02", ok: true } };

// ---- Rechnung
const B = berichtCompute(base);
assert.equal(B.act.d, -20, "−20 % aktive Installationen");
assert.equal(B.quote, 25); assert.equal(B.quotePrev, 10);
assert.deepEqual([B.sponsor.sponsor, B.sponsor.max, B.sponsor.dSponsor, B.sponsor.dMax], [4, 2, 1, 0]);
assert.ok(B.todo.some((t) => /20 % weniger/.test(t.m)), "Einbruch wird gemeldet");
assert.ok(B.todo.some((t) => /Fehlerquote gestiegen/.test(t.m)), "Fehlerquote gestiegen");
const calm = berichtCompute({ ...base, active: 100, activePrev: 100, withErr: 5, reportersPrev: 50 });
assert.equal(calm.todo.length, 0, "ruhige Woche: nichts zu tun");
assert.ok(berichtHtml(calm).includes("Alles ruhig"));
// kleine Zahlen lösen keinen Alarm aus; ohne Vorwoche kein Vergleich
assert.equal(berichtCompute({ ...base, active: 2, activePrev: 4 }).todo.filter((t) => /weniger/.test(t.m)).length, 0);
assert.equal(berichtCompute({ ...base, activePrev: 0 }).act.d, null);
// neuer Fehler, Rangliste, Lauf, Schalter
const T = berichtCompute({ ...base, active: 100, activePrev: 100, withErr: 5, newErrors: [{ fp: "ab12", mod: "heizung", msg: "Boom", status: "offen", first: ago(2), inst: 4, hits: 9 }],
  rang: { teilnehmer: 7, pending: 2, neu: 1, gesamt: 9 }, cron: { day: ago(3), ok: true }, flagsOff: ["umfragen"] });
for (const re of [/Neuer Fehler in heizung betrifft 4/, /2 Einträge der Rangliste warten/, /zuletzt am/, /Abgeschaltet per Fernschalter: umfragen/]) assert.ok(T.todo.some((t) => re.test(t.m)), String(re));
assert.ok(berichtCompute({ ...base, cron: { day: today, ok: false, time: "03:17:02" } }).todo.some((t) => /meldete einen Fehler/.test(t.m)));
assert.ok(berichtCompute({ ...base, cron: null }).todo.some((t) => /noch nie gemeldet/.test(t.m)));
assert.ok(berichtCompute({ ...base, rang: { teilnehmer: 1, pending: 1, neu: 0, gesamt: 1 } }).todo.some((t) => /1 Eintrag der Rangliste wartet/.test(t.m)), "Einzahl");
// Ausgabe: HTML maskiert, Text sinnvoll
const X = berichtHtml(berichtCompute({ ...base, newErrors: [{ fp: "ab12", mod: "m<x>", msg: "<img src=x onerror=1>", status: "offen", first: ago(1), inst: 1, hits: 1 }] }));
assert.ok(!X.includes("<img") && !X.includes("<x>") && X.includes("&lt;img"), "alles maskiert");
assert.ok(!/<script/i.test(berichtHtml(B)) && BERICHT_CSS.length > 100);
const txt = berichtText(B); assert.ok(txt.startsWith("Wochenbericht ") && txt.includes("Zu erledigen:") && txt.includes("Aktiv: 80 (-20 %)"), txt);

// ---- Datenbank: echte Tabellen
{
  const env = mk(), DB = env.DB, now = Date.now();
  const ins = (id, first, last, tier) => DB.prepare("INSERT INTO installs(id, first_day, last_day, version, channel, last_ts, tier) VALUES(?,?,?,?,?,?,?)").bind(id, first, last, "2026.12.2", "stable", now, tier).run();
  const dly = (day, id, tier) => DB.prepare("INSERT INTO daily(day, id, version, channel, tier) VALUES(?,?,?,?,?)").bind(day, id, "2026.12.2", "stable", tier).run();
  for (let i = 0; i < 6; i++) { await ins("a" + i, ago(30), today, i < 2 ? "sponsor" : "none"); await dly(today, "a" + i, i < 2 ? "sponsor" : "none"); await dly(ago(9), "a" + i, i < 2 ? "sponsor" : "none"); }
  await ins("w1", ago(30), ago(9), "none"); await dly(ago(9), "w1", "none");        // nur in der Vorwoche: „weg“
  await ins("n1", ago(2), today, "max"); await dly(today, "n1", "max");              // neu und Max
  await DB.prepare("INSERT INTO err_groups(fp, src, mod, kind, where_, msg, first_day, last_day, status) VALUES('f1','x','heizung','boom','w','Kaputt',?,?,'offen')").bind(ago(2), today).run();
  for (const r of ["r1", "r2", "r3"]) { await DB.prepare("INSERT INTO err_hits(day, fp, rid, version, channel, n) VALUES(?,?,?,?,?,2)").bind(today, "f1", r, "2026.12.2", "stable").run(); await DB.prepare("INSERT INTO err_days(day, rid, version, channel) VALUES(?,?,?,?)").bind(today, r, "2026.12.2", "stable").run(); }
  await DB.prepare("INSERT INTO err_days(day, rid, version, channel) VALUES(?,?,?,?)").bind(today, "r4", "2026.12.2", "stable").run();
  await DB.prepare("INSERT INTO syskv(k, v) VALUES('cron', ?)").bind(JSON.stringify({ day: today, time: "03:17:00", ok: true })).run();
  const R = await berichtLoad(DB, today, now);
  assert.equal(R.act.n, 7, "6 + 1 aktiv"); assert.equal(R.act.prev, 7, "6 + w1"); assert.equal(R.neu.n, 1); assert.equal(R.weg, 1);
  assert.deepEqual([R.sponsor.sponsor, R.sponsor.max], [2, 1]);
  assert.equal(R.quote, 75, "3 von 4 mit Fehler"); assert.equal(R.newErrors.length, 1); assert.equal(R.newErrors[0].inst, 3); assert.equal(R.openErrors, 1);
  assert.equal(R.rang.teilnehmer, 0); assert.ok(R.todo.some((t) => /Neuer Fehler in heizung/.test(t.m)));
  assert.equal(R.cron.ok, true);
  // Seite über den Worker
  const r = await dget(env, "/bericht"); assert.equal(r.status, 200);
  const h = await r.text();
  for (const s of ["Wochenbericht", "Zu erledigen", "Neue Fehler", "Als Text", "Kaputt"]) assert.ok(h.includes(s), s);
  assert.ok(h.includes('href="/bericht"') && !/<script/i.test(h.replace(/<script[^>]*type="application\/ld\+json"[\s\S]*?<\/script>/g, "")), "Reiter da, kein Skript");
  assert.equal((await dget(env, "/bericht", null)).status === 200, false, "ohne Access nicht erreichbar");
}
// alte Datenbank ohne Rangliste/Antworten: kein Absturz
{
  const env = mk(); await env.DB.exec("DROP TABLE rang; DROP TABLE answers;");
  const R = await berichtLoad(env.DB, today); assert.equal(R.rang, null); assert.equal(R.answers, 0);
  assert.equal((await dget(env, "/bericht")).status, 200);
}
console.log("test_build26 ok");
