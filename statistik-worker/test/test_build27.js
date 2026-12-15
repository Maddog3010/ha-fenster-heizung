// Build 27: Rangliste – Wochenwerte, „Aufsteiger des Monats“, Platz gegenüber der Vorwoche
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { DASH } from "../src/worker.js";
import { RANG_KAT } from "../src/rang_katalog.js";
import { rangIngest as rangIngestRaw, rangCleanup, monday, monatsliste, platzVor, KEEP_DAYS } from "../src/rang.js";
import { CHECKS } from "../src/system.js";
import { shim } from "./d1shim.js";
import { makeKey, fakeFetch, TEST_PUB } from "./rangkey.js";
const rangIngest = (DB, p, d, t) => rangIngestRaw(DB, p, d, t, { pub: TEST_PUB, fetcher: fakeFetch() });
const keyOf = (i, tier) => (tier === "none" ? {} : { key: makeKey({ id: String(i).padStart(4, "0"), s: tier }) });

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const DAY = 86400000, NOW = Date.UTC(2026, 11, 9, 12, 0, 0);          // Mittwoch, 9.12.2026
const rid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const staged = Object.keys(RANG_KAT).filter((k) => RANG_KAT[k][0] === 4);
const msg = (i, { k = 3, bonus = 0, tier = "sponsor", name = "" } = {}) => ({ schema: 1, rid: rid(i), name, version: "2026.12.2", katalog: 1, start: "2026-02-01", tier, ...keyOf(i, tier), stufen: Object.fromEntries(staged.slice(0, k).map((id) => [id, 4])), geheim: {}, bonus, challenge: 0 });
const sub = (DB, i, o, at) => rangIngest(DB, "/v1/rang/submit", msg(i, o), at);
const top = async (DB, i, at = NOW) => (await rangIngest(DB, "/v1/rang/top", { rid: rid(i) }, at)).body;

assert.ok(DASH.build >= 27);
assert.ok(CHECKS.find((c) => c.b === 27 && c.need.includes("rang_wk")));
assert.equal(monday(NOW), "2026-12-07"); assert.equal(monday(Date.UTC(2026, 11, 13, 23)), "2026-12-07", "Sonntag gehört zur Woche davor"); assert.equal(monday(Date.UTC(2026, 11, 14)), "2026-12-14");

// ---- reine Rechnung
{
  const L = [{ rid: "a", name: "Anna", punkte: 1000, erst: 5 }, { rid: "b", name: "Bert", punkte: 900, erst: 1 }, { rid: "c", name: "Cleo", punkte: 800, erst: 2 }];
  const vor = new Map([["a", 700], ["b", 900], ["c", 850]]);
  assert.equal(platzVor(L, vor, "a"), 2, "Anna: von 3 auf 1"); assert.equal(platzVor(L, vor, "c"), -1);
  assert.equal(platzVor(L, vor, "x"), null, "damals nicht dabei");
  const M = monatsliste(L, new Map([["a", 700]]), new Map([["b", { wk: "2026-12-01", p0: 600 }], ["c", { wk: "2026-10-01", p0: 800 }]]), "2026-11-09", "b");
  assert.deepEqual(M.top.map((x) => [x.name, x.gewinn, x.neu]), [["Anna", 300, false], ["Bert", 300, true]], "Gleichstand: nach Gesamtpunkten");
  assert.equal(M.me.platz, 2); assert.equal(M.me.gewinn, 300);
  assert.equal(monatsliste(L, new Map(), new Map(), "2026-11-09", "a").top.length, 0, "ohne Wochenwerte kein Zuwachs");
}

// ---- Ablauf mit festem Kalender
{
  const DB = shim(); DB.exec(schema);
  await sub(DB, 1, { k: 3 }, NOW - 40 * DAY);                    // A: 555
  await sub(DB, 1, { k: 4 }, NOW - 10 * DAY);                    //    740
  await sub(DB, 2, { k: 5 }, NOW - 40 * DAY);                    // B: 925, danach nichts mehr
  await sub(DB, 3, { k: 6 }, NOW - 5 * DAY);                     // C: 1110, neu im Fenster
  await sub(DB, 3, { k: 7 }, NOW);                               //    1295
  await sub(DB, 1, { k: 5, bonus: 75 }, NOW);                    // A: 1000
  await sub(DB, 4, { k: 1, tier: "none" }, NOW);                 // D: ohne Sponsor
  const r = await sub(DB, 5, { k: 3 }, NOW);                     // E: heute neu, 555
  assert.equal(r.code, 200);
  const rows = (await DB.prepare("SELECT rid, wk, p0, p1 FROM rang_wk ORDER BY rid, wk").all()).results;
  const a = rows.filter((x) => x.rid === rid(1)); assert.equal(a.length, 3, "A: drei Wochen"); assert.deepEqual(a.map((x) => x.p1), [555, 740, 1000]);
  const c = rows.filter((x) => x.rid === rid(3)); assert.deepEqual(c.map((x) => [x.wk, x.p0, x.p1]), [["2026-11-30", 1110, 1110], ["2026-12-07", 1295, 1295]]);

  const A = await top(DB, 1);
  assert.deepEqual(A.top.map((x) => x.punkte), [1295, 1000, 925, 555]);
  assert.equal(A.me.platz, 2); assert.equal(A.me.vor, 1, "A ist einen Platz aufgestiegen");
  assert.equal((await top(DB, 2)).me.vor, -1, "B ist abgerutscht");
  assert.equal((await top(DB, 3)).me.vor, 0, "C bleibt vorn");
  assert.equal((await top(DB, 5)).me.vor, null, "E ist neu");
  assert.equal(A.me.zum_naechsten, 296);
  // Monatsliste: A +445 (seit der Woche vor dem Fenster), C +185 (neu, zählt ab erster Meldung); B, E ohne Zuwachs, D nicht gewertet
  assert.deepEqual(A.monat.top.map((x) => [x.gewinn, x.neu, x.me]), [[445, false, true], [185, true, false]]);
  assert.equal(A.monat.me.platz, 1); assert.equal(A.monat.me.gewinn, 445); assert.equal(A.monat.seit, "2026-11-09");
  assert.equal((await top(DB, 3)).monat.me.platz, 2);
  assert.equal((await top(DB, 2)).monat.me.platz, null, "B ohne Zuwachs");
  const D = await top(DB, 4); assert.equal(D.me.status, "ohne_sponsor"); assert.equal(D.me.vor, null); assert.ok(!D.monat.top.some((x) => x.me));

  // Verstecken, Löschen, Aufräumen
  await DB.prepare("UPDATE rang SET versteckt=1 WHERE rid=?").bind(rid(3)).run();
  assert.deepEqual((await top(DB, 1)).monat.top.map((x) => x.gewinn), [445], "versteckte zählen nicht");
  assert.equal((await rangIngest(DB, "/v1/rang/forget", { rid: rid(1) }, NOW)).code, 200);
  assert.equal((await DB.prepare("SELECT COUNT(*) n FROM rang_wk WHERE rid=?").bind(rid(1)).first()).n, 0, "Austreten löscht die Wochenwerte");
  await DB.prepare("INSERT INTO rang_wk(rid, wk, p0, p1) VALUES(?,?,?,?)").bind(rid(2), "2024-01-01", 1, 1).run();
  await DB.prepare("INSERT INTO rang_wk(rid, wk, p0, p1) VALUES(?,?,?,?)").bind(rid(99), "2026-12-07", 1, 1).run();
  await rangCleanup(DB, NOW);
  assert.equal((await DB.prepare("SELECT COUNT(*) n FROM rang_wk WHERE rid=? AND wk='2024-01-01'").bind(rid(2)).first()).n, 0, "alte Wochen weg");
  assert.equal((await DB.prepare("SELECT COUNT(*) n FROM rang_wk WHERE rid=?").bind(rid(99)).first()).n, 0, "Waisen weg");
  assert.ok((await DB.prepare("SELECT COUNT(*) n FROM rang_wk WHERE rid=?").bind(rid(2)).first()).n >= 1, "aktuelle Wochen bleiben");
}

// ---- Datenbank von vor Build 27: alles läuft, nur ohne Monatsliste und Pfeil
{
  const DB = shim(); DB.exec(schema); DB.exec("DROP TABLE rang_wk");
  const r = await sub(DB, 1, { k: 3 }, NOW); assert.equal(r.code, 200);
  await sub(DB, 2, { k: 4 }, NOW);
  const v = await top(DB, 1);
  assert.equal(v.me.vor, null); assert.deepEqual(v.monat.top, []); assert.equal(v.top.length, 2);
  assert.equal((await rangIngest(DB, "/v1/rang/forget", { rid: rid(1) }, NOW)).code, 200);
  await rangCleanup(DB, NOW);
}
console.log("test_build27 ok");
