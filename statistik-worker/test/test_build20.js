// Build 20: Sponsor-Zahlen (Schema 4, Spalte tier, Karten, Verlauf, CSV, Zugänge/Abgänge, Max im Kanal next)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { validPing, dbPing, dbForget, DASH, SCHEMAS, render, loadAndCompute } from "../src/worker.js";
import { sponsorCompute, sponsorLoad, sponsorHtml, sponsorCsvRows } from "../src/sponsor.js";
import { schemaCheck } from "../src/system.js";
import { shim } from "./d1shim.js";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const mk = () => { const DB = shim(); DB.exec(schema); return DB; };
const ID = (n) => `${String(n).padStart(8, "0")}-1111-4111-8111-111111111111`;
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const T0 = Date.UTC(2026, 11, 12, 12);   // Sa 12.12.2026
const today = dayOf(T0), ago = (n) => dayOf(T0 - n * 86400000);

assert.ok(DASH.build >= 20, "Anzeige im Dashboard: Build 20");
assert.ok(SCHEMAS.includes(4));

// 1) Annahme: Schema 4 verlangt eine gültige Stufe, ältere Schemas bleiben unverändert gültig
const P = (o = {}) => ({ schema: 4, id: ID(1), version: "2026.12.2b28", channel: "beta", modules: ["ww"], ha: "2026.12", tier: "sponsor", ...o });
assert.equal(validPing(P()).tier, "sponsor");
for (const t of ["none", "sponsor", "max"]) assert.equal(validPing(P({ tier: t })).tier, t);
for (const bad of ["Max", "gold", "", null, 1, undefined, ["max"], "__proto__"]) assert.equal(validPing(P({ tier: bad })), null, `ungültig: ${String(bad)}`);
assert.equal(validPing({ ...P(), schema: 3 }).tier, null, "Schema 3 kennt keine Stufe");
assert.equal(validPing({ schema: 2, id: ID(1), version: "2026.11.4", channel: "stable", modules: [] }).tier, null);

// 2) Speichern: installs und daily, ohne Namen oder sonstige Felder
const DB = mk();
assert.equal(await dbPing(DB, validPing(P({ id: ID(1), tier: "max" })), T0), "ok");
assert.equal((await DB.prepare("SELECT tier FROM installs WHERE id=?").bind(ID(1)).first()).tier, "max");
assert.equal((await DB.prepare("SELECT tier FROM daily WHERE id=?").bind(ID(1)).first()).tier, "max");
// Stufe ändert sich (Max-Jahr vorbei): die neue Meldung ersetzt die alte
assert.equal(await dbPing(DB, validPing(P({ id: ID(1), tier: "sponsor" })), T0 + 2 * 3600e3), "ok");
assert.equal((await DB.prepare("SELECT tier FROM installs WHERE id=?").bind(ID(1)).first()).tier, "sponsor");
// Löschen entfernt die Stufe mit
await dbForget(DB, ID(1));
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM installs").first()).n, 0);
assert.equal((await DB.prepare("SELECT COUNT(*) n FROM daily").first()).n, 0);

// 3) Über HTTP, und eine Datenbank ohne die Spalten (vor migrate-build20.sql) nimmt Meldungen weiter an
const env = { DB: mk(), INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180" };
const post = (e, path, body) => worker.fetch(new Request(`https://stats.x.dev${path}`, { method: "POST", body: JSON.stringify(body) }), e);
assert.equal((await post(env, "/v1/ping", P({ id: ID(7), tier: "none" }))).status, 200);
assert.equal((await post(env, "/v1/ping", P({ id: ID(8), tier: "ultra" }))).status, 400);
const old = shim();
old.exec(schema.replace(", tier TEXT);   -- tier ab Build 20: none | sponsor | max", ");").replace("modules TEXT, tier TEXT, PRIMARY KEY", "modules TEXT, PRIMARY KEY"));
assert.equal((await old.prepare("SELECT COUNT(*) n FROM pragma_table_info('installs') WHERE name='tier'").first()).n, 0, "Testdatenbank ohne Spalte");
assert.equal((await post({ ...env, DB: old }, "/v1/ping", P({ id: ID(9), tier: "max" }))).status, 200, "ohne Spalte: Meldung wird trotzdem angenommen");
assert.equal((await old.prepare("SELECT COUNT(*) n FROM installs").first()).n, 1);
assert.equal(await sponsorLoad(old, today), null, "ohne Spalte: Hinweis statt Absturz");
assert.match(sponsorHtml(null), /migrate-build20\.sql/);
const chk = await schemaCheck(old);
assert.ok(chk.find((c) => c.b === 20 && !c.ok), "Datenbank-Stand meldet die fehlende Erweiterung");
assert.ok((await schemaCheck(DB)).every((c) => c.ok));

// 4) Auswertung
const ins = (id, first, last, version, tier) => ({ id, first_day: first, last_day: last, version, tier });
const dl = (day, id, tier) => ({ day, id, tier });
const I = [
  ins("a", ago(80), today, "2026.12.2b28", "sponsor"),
  ins("b", ago(80), today, "2026.12.2n64", "max"),
  ins("c", ago(80), today, "2026.12.2b28", "max"),
  ins("d", ago(80), today, "2026.12.1.8", null),            // ältere Version: keine Angabe
  ins("e", ago(80), today, "2026.12.2b28", "none"),
  ins("f", ago(80), ago(40), "2026.12.2b20", "sponsor"),    // seit 40 Tagen still: zählt nicht
  ins("g", ago(2), today, "2026.12.2b28", "sponsor"),       // neu diese Woche
  ins("h", ago(80), today, "2026.12.2b28", "none"),         // war vorige Woche Sponsor, jetzt nicht mehr
];
const DL = [
  dl(ago(1), "a", "sponsor"), dl(ago(9), "a", "sponsor"),
  dl(ago(1), "b", "max"), dl(ago(9), "b", "max"),
  dl(ago(2), "c", "max"), dl(ago(9), "c", "sponsor"),       // Sponsor → Max
  dl(ago(1), "e", "none"), dl(ago(9), "e", "none"),
  dl(ago(1), "g", "sponsor"),                                // neue Installation
  dl(ago(1), "h", "none"), dl(ago(10), "h", "sponsor"),
  dl(ago(1), "d", null),                                     // ohne Angabe zählt nirgends
];
const R = sponsorCompute(I, DL.filter((x) => x.tier), today);
assert.equal(R.base, 7);
assert.deepEqual([R.sponsor, R.max, R.none, R.unknown], [2, 2, 2, 1]);
assert.equal(R.withTier, 6);
assert.equal(R.paid, 4);
assert.equal(R.share, 67, "4 von 6 Installationen mit Angabe");
assert.equal(R.maxNext, 1, "nur die Max-Installation auf einer next-Version (n)");
assert.deepEqual(R.flow.sponsor, { in: 1, out: 2 }, "Zugang: g (neu) · Abgang: c (jetzt Max) und h (jetzt ohne)");
assert.deepEqual(R.flow.max, { in: 1, out: 0 }, "Zugang: c; b war schon Max");
assert.equal(R.weeks.length, 12);
const last = R.weeks[11], prevW = R.weeks[10];
assert.equal(last.n > 0, true);
assert.equal(R.weeks[0].sponsor, null, "Woche ohne Angabe: Lücke statt Null");
assert.ok(prevW.sponsor >= 1);
assert.equal(R.any, true);

// Erste Woche: noch nichts aus der Woche davor – keine erfundenen Zugänge
const R1 = sponsorCompute(I, [dl(ago(1), "a", "sponsor"), dl(ago(2), "b", "max")], today);
assert.equal(R1.flow, null);
assert.match(sponsorHtml(R1), /ab der zweiten Woche/);
// Wer vorher nur noch keine Stufe meldete (älteres Update), ist kein Zugang
const R2 = sponsorCompute(I, [dl(ago(1), "a", "sponsor"), dl(ago(9), "b", "max"), dl(ago(1), "b", "max")], today);
assert.deepEqual(R2.flow.sponsor, { in: 0, out: 0 });
// Leer
const R0 = sponsorCompute([], [], today);
assert.equal(R0.any, false);
assert.equal(R0.share, null);
assert.match(sponsorHtml(R0), /Noch keine Angaben/);

// 5) Dashboard, CSV, nur Zahlen
const E2 = { DB: mk(), INGEST_HOST: "stats.x.dev", DASH_HOST: "dash.x.dev", RETENTION_DAYS: "180" };
for (const [i, t] of [[1, "sponsor"], [2, "max"], [3, "none"], [4, "none"]]) await dbPing(E2.DB, validPing(P({ id: ID(i), tier: t, version: i === 2 ? "2026.12.2n64" : "2026.12.2b28" })), Date.now());
const sp = await sponsorLoad(E2.DB, dayOf(Date.now()));
assert.deepEqual([sp.sponsor, sp.max, sp.none, sp.maxNext], [1, 1, 2, 1]);
const r = await loadAndCompute(E2.DB, dayOf(Date.now()));
const page = render(r, "180", { sp });
assert.match(page, /Sponsor Max im Kanal next/);
assert.match(page, /Verlauf: Sponsoren pro Woche/);
assert.match(page, /\/export\/sponsoren\.csv/);
assert.ok(!page.includes(ID(1)) && !page.includes(ID(2)), "keine Kennung im Dashboard");
const csvRows = await sponsorCsvRows(E2.DB, dayOf(Date.now()));
assert.deepEqual(csvRows, [[dayOf(Date.now()), 1, 1, 2, 0]]);
const html = sponsorHtml(sp);
assert.ok(!/undefined|NaN|null/.test(html), "keine kaputten Werte in der Anzeige");

console.log("test_build20 ok");
