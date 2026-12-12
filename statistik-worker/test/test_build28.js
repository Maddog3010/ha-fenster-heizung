// Build 28: Schlüssel-Zentrale – der Worker prüft den Sponsor-Nachweis selbst
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DASH } from "../src/worker.js";
import { RANG_KAT } from "../src/rang_katalog.js";
import { rangIngest as ingest, rangCleanup } from "../src/rang.js";
import { CHECKS } from "../src/system.js";
import { verifyKey, ghEvaluate, ghTier, PUBLIC_KEY, WECHSEL_TAGE } from "../src/schluessel.js";
import { shim } from "./d1shim.js";
import { makeKey, fakeFetch, ghData, TEST_PUB } from "./rangkey.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const DAY = 86400000, NOW = Date.UTC(2026, 11, 12, 12, 0, 0);
const rid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const staged = Object.keys(RANG_KAT).filter((k) => RANG_KAT[k][0] === 4);
const msg = (i, extra = {}) => ({ schema: 1, rid: rid(i), name: "", version: "2026.12.2n68", katalog: 1, start: "2026-02-01", tier: "max", stufen: Object.fromEntries(staged.slice(0, 3).map((id) => [id, 4])), geheim: {}, bonus: 0, challenge: 0, ...extra });
const go = (DB, i, extra, at = NOW, ff = fakeFetch()) => ingest(DB, "/v1/rang/submit", msg(i, extra), at, { pub: TEST_PUB, fetcher: ff });
const row = (DB, i) => DB.prepare("SELECT tier FROM rang WHERE rid=?").bind(rid(i)).first();
const krow = (DB, i) => DB.prepare("SELECT * FROM rang_k WHERE rid=?").bind(rid(i)).first();

assert.ok(DASH.build >= 28);
assert.ok(CHECKS.find((c) => c.b === 28 && c.need.includes("rang_k")));
assert.equal(PUBLIC_KEY, "Ec624NzE6Y_YndUW4UbMOy3wYiIaNDTa_6URg33a_6Y", "derselbe öffentliche Schlüssel wie in der Integration");

// ---- Schlüssel prüfen
{
  const t = "2026-12-12", rv = new Set(["0009"]);
  const ok = await verifyKey(makeKey({ id: "0042", s: "sponsor" }), t, rv, TEST_PUB);
  assert.deepEqual([ok.ok, ok.state, ok.tier, ok.kid], [true, "ok", "sponsor", "k0042"]);
  assert.equal((await verifyKey(makeKey({ id: "0042", s: "max" }), t, rv, TEST_PUB)).tier, "max");
  assert.equal((await verifyKey(makeKey({ b: "2026-12-01" }), t, rv, TEST_PUB)).state, "abgelaufen");
  const mx = await verifyKey(makeKey({ s: "max", b: "2026-12-01", sb: "2027-06-01" }), t, rv, TEST_PUB);
  assert.deepEqual([mx.ok, mx.tier, mx.bis], [true, "sponsor", "2027-06-01"], "Max abgelaufen: bis zum Ende des Sponsor-Jahres Sponsor");
  assert.equal((await verifyKey(makeKey({ id: "0009" }), t, rv, TEST_PUB)).state, "gesperrt");
  const k = makeKey(), kaputt = k.slice(0, -4) + (k.endsWith("AAAA") ? "BBBB" : "AAAA");
  assert.equal((await verifyKey(kaputt, t, rv, TEST_PUB)).state, "ungueltig", "falsche Unterschrift");
  assert.equal((await verifyKey(makeKey(), t, rv, PUBLIC_KEY)).state, "ungueltig", "Schlüssel eines anderen Ausstellers");
  for (const x of ["", "FH1-", "irgendwas", null, 5, "FH1-" + "A".repeat(700) + ".x"]) assert.equal((await verifyKey(x, t, rv, TEST_PUB)).state, "ungueltig");
}

// ---- GitHub-Auswertung (wie sponsor_github.evaluate)
{
  const mon = (name, extra = {}) => ({ tier_name: name, one_time: false, created: "2026-01-10T10:00:00Z", custom: false, price: null, active: true, ended: "", ...extra });
  assert.equal(ghTier(mon("$3 a month")), "max"); assert.equal(ghTier(mon("$1 a month")), "sponsor");
  assert.equal(ghTier(mon("x", { custom: true, price: 3 })), "max"); assert.equal(ghTier(mon("x", { custom: true, price: 2 })), "sponsor");
  assert.equal(ghTier(mon("x", { custom: true, one_time: true, price: 10 })), "max"); assert.equal(ghTier(mon("x", { custom: true, one_time: true, price: 9 })), "sponsor");
  assert.deepEqual(ghEvaluate(mon("$3 a month"), "2026-12-12").tier, "max");
  const one = { tier_name: "$10 one time", one_time: true, created: "2026-11-20T00:00:00Z", custom: false, price: null, active: false, ended: "" };
  assert.deepEqual([ghEvaluate(one, "2027-02-19").tier, ghEvaluate(one, "2027-02-21").tier, ghEvaluate(one, "2027-11-20").ok, ghEvaluate(one, "2027-11-21").ok], ["max", "sponsor", true, false], "Einmal: 3 Monate Max, dann Sponsor bis zum Jahr");
  const ende = mon("$1 a month", { active: false, ended: "2026-12-01" });
  assert.equal(ghEvaluate(ende, "2026-12-08").ok, true, "7 Tage Kulanz"); assert.equal(ghEvaluate(ende, "2026-12-09").ok, false);
  assert.equal(ghEvaluate(null, "2026-12-12").state, "kein_sponsor");
}

// ---- Ablauf
{
  const DB = shim(); DB.exec(schema);
  // ohne Nachweis: keine Wertung, auch wenn die Meldung „max“ behauptet
  await go(DB, 1, {}); assert.equal((await row(DB, 1)).tier, "none"); assert.equal((await krow(DB, 1)).kstate, "fehlt");
  // gültiger Schlüssel
  const k = makeKey({ id: "0042", s: "sponsor" });
  const r = await go(DB, 2, { tier: "none", key: k }); assert.equal((await row(DB, 2)).tier, "sponsor", "Stufe kommt vom Schlüssel, nicht von der Meldung");
  assert.equal(r.body.schluessel.state, "ok"); assert.equal((await krow(DB, 2)).kid, "k0042");
  assert.ok(!JSON.stringify(await krow(DB, 2)).includes(k.slice(10, 40)), "der Schlüssel wird nicht gespeichert");
  // Dieselbe Nummer auf einer zweiten Installation: gesperrt für 7 Tage, die erste bleibt
  const b = await go(DB, 3, { key: k }, NOW + 1 * DAY);
  assert.equal((await row(DB, 3)).tier, "none"); assert.equal(b.body.schluessel.state, "belegt"); assert.equal(b.body.schluessel.warte_tage, WECHSEL_TAGE - 1);
  assert.equal((await row(DB, 2)).tier, "sponsor");
  // nach 7 Tagen: Übernahme, die alte wird „ohne Sponsor“
  await go(DB, 3, { key: k }, NOW + WECHSEL_TAGE * DAY + 60000);
  assert.equal((await row(DB, 3)).tier, "sponsor"); assert.equal((await row(DB, 2)).tier, "none"); assert.equal((await krow(DB, 2)).kstate, "abgeloest");
  // gesperrter und abgelaufener Schlüssel
  await go(DB, 4, { key: makeKey({ id: "0007" }) }, NOW + 8 * DAY + 2 * 3600000, fakeFetch({ revoked: ["0007"] }));   // nach Ablauf der Stunde im Zwischenspeicher assert.equal((await krow(DB, 4)).kstate, "gesperrt"); assert.equal((await row(DB, 4)).tier, "none");
  await go(DB, 5, { key: makeKey({ id: "0008", b: "2026-01-01" }) }, NOW + 8 * DAY + 2 * 3600000); assert.equal((await krow(DB, 5)).kstate, "abgelaufen");
  // Bonus „Entwicklerzugang“ ohne Nachweis zählt nicht
  await go(DB, 6, { tier: "sponsor" }); assert.equal((await row(DB, 6)).tier, "none");
}

// ---- GitHub-Weg (Token wird nicht gespeichert)
{
  const DB = shim(); DB.exec(schema);
  const TOK = "ghu_" + "a".repeat(36);
  const aktiv = { createdAt: "2026-06-01T00:00:00Z", isOneTimePayment: false, isActive: true, tier: { name: "$3 a month", isOneTime: false, isCustomAmount: false, monthlyPriceInDollars: 3 } };
  const ff = fakeFetch({ gh: { [TOK]: ghData(777, aktiv) } });
  const r = await go(DB, 1, { gh: TOK, tier: "none" }, NOW, ff);
  assert.equal((await row(DB, 1)).tier, "max"); assert.equal((await krow(DB, 1)).kid, "g777"); assert.equal(r.body.schluessel.state, "ok");
  const alles = JSON.stringify([await krow(DB, 1), ...(await DB.prepare("SELECT * FROM rang").all()).results, ...(await DB.prepare("SELECT * FROM syskv").all()).results]);
  assert.ok(!alles.includes(TOK), "Token taucht in keiner Tabelle auf");
  // spätere Meldung ohne Token: Prüfung gilt GH_FRISCH_TAGE weiter, danach nicht mehr
  await go(DB, 1, {}, NOW + 3 * DAY, ff); assert.equal((await row(DB, 1)).tier, "max");
  await go(DB, 1, {}, NOW + 12 * DAY, ff); assert.equal((await row(DB, 1)).tier, "none"); assert.equal((await krow(DB, 1)).kstate, "github_alt", "Integration muss das Token neu senden");
  // falsches Token / kein Sponsor / GitHub-Nummer schon belegt
  assert.equal((await go(DB, 2, { gh: "ghu_" + "b".repeat(36) }, NOW, ff)).body.schluessel.state, "github_token");
  const kein = fakeFetch({ gh: { [TOK]: ghData(778, null) } }); assert.equal((await go(DB, 3, { gh: TOK }, NOW, kein)).body.schluessel.state, "kein_sponsor");
  const dazu = await go(DB, 4, { gh: TOK }, NOW + 13 * DAY, ff); assert.equal((await row(DB, 4)).tier, "max");
  const zwei = await go(DB, 5, { gh: TOK }, NOW + 14 * DAY, ff); assert.equal(zwei.body.schluessel.state, "belegt");
  // Einmal-Zahlung verschwindet später aus der GitHub-Schnittstelle: gespeicherter Nachweis bleibt gültig
  const T2 = "ghu_" + "c".repeat(36), einm = { createdAt: "2026-12-01T00:00:00Z", isOneTimePayment: true, isActive: false, tier: { name: "$10 one time", isOneTime: true, isCustomAmount: false, monthlyPriceInDollars: 10 } };
  await go(DB, 6, { gh: T2 }, NOW, fakeFetch({ gh: { [T2]: ghData(900, einm) } })); assert.equal((await row(DB, 6)).tier, "max");
  await go(DB, 6, {}, NOW + 100 * DAY); assert.equal((await row(DB, 6)).tier, "sponsor", "nach 3 Monaten Sponsor statt Max, ohne neues Token");
}

// ---- Aufräumen
{
  const DB = shim(); DB.exec(schema);
  await go(DB, 1, { key: makeKey({ id: "0001" }) });
  await ingest(DB, "/v1/rang/forget", { rid: rid(1) }, NOW); assert.equal(await krow(DB, 1), null, "forget löscht auch den Nachweis");
  await go(DB, 2, { key: makeKey({ id: "0002" }) });
  await rangCleanup(DB, NOW + 400 * DAY); assert.equal(await krow(DB, 2), null);
}
console.log("test_build28 ok");
