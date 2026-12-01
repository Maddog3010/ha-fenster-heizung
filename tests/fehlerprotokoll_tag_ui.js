// Build 15: Oberfläche des Tagesprotokolls (Frage, an/aus, Ansicht, Löschen, Befehle) – aufgerufen von test_fehlerprotokoll_tag.py
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8");
globalThis.esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
globalThis.ic = () => "";
globalThis.FE_VER = "x";
const C = eval(`(class { ${src} })`);
const a = new C(); a._stsWhen = () => "–";
const base = { items: [], keep_days: 30, version: "v", upd: { n: 0, to: "" }, cfg: { on: true, asked: true, skip: [], id: "ab…cd", last_ok: 0, last_try: 0, err: "", next: 0, stats_on: true, channel: "beta" }, report: { errors: [] } };
const show = (proto, m) => { a._errD = { ...base, proto }; a._modal = { type: "errlog", mode: "main", ...m }; return a._errModal(); };
let h = show({ asked: false, on: false, day: "", err: "", n: 0 });
if (!h.includes('data-act="errxpyes"') || !h.includes("Neu: vollständiges Tagesprotokoll")) throw new Error("Frage fehlt");
h = show({ asked: true, on: true, day: "2026-12-01", err: "noch kein Bericht", n: 3 });
if (!h.includes('data-act="errxpview"') || !h.includes('data-act="errxpdel"') || !h.includes("01.12.") || !h.includes("noch nicht an")) throw new Error("an-Zustand");
h = show({ asked: true, on: false, day: "", err: "", n: 0 });
if (!h.includes('data-act="errxpyes"') || !h.includes("Aus. Es wird keine Datei")) throw new Error("aus-Zustand");
a._errD = { ...base, cfg: { ...base.cfg, on: false }, proto: {} }; a._modal = { type: "errlog", mode: "main" };
if (a._errModal().includes("Tagesprotokoll")) throw new Error("ohne Fehlerberichte kein Protokoll-Block");
h = show({ asked: true, on: true }, { mode: "plog", plog: { n: 1, file: { id: "ab…cd", entries: [{ msg: "<b>x</b>" }] } } });
if (!h.includes("&lt;b&gt;x&lt;/b&gt;") || !h.includes("errxback")) throw new Error("Ansicht");
h = show({ asked: true, on: true }, { mode: "plog", plog: { n: 0, file: null } }); if (!h.includes("kein Fehler aufgetreten")) throw new Error("leer");
h = show({ asked: true, on: true }, { mode: "plog", plog: null }); if (!h.includes("Wird geladen")) throw new Error("laden");
h = show({ asked: true, on: true }, { mode: "pdel" }); if (!h.includes("errxpdelok")) throw new Error("löschen");
// Zeilentext
let line = ""; a._errD = { ...base, proto: { asked: false } }; a._errRow((i, t, sub) => (line = sub));
if (!line.includes("neu: Tagesprotokoll")) throw new Error("Zeile " + line);
a._errD = { ...base, proto: { asked: true } }; a._errRow((i, t, sub) => (line = sub)); if (line.includes("neu:")) throw new Error("Zeile 2");
// Handler
const calls = []; a._hass = { callWS: (m) => { calls.push(m); return Promise.resolve({ ...base, proto: {}, view: { n: 0, file: null }, deleted: true }); } };
a._renderModal = () => {}; a._render = () => {}; a._toast = () => {}; a._modal = { type: "errlog", mode: "main" };
(async () => {
  for (const [act, b] of [["errxpyes"], ["errxpno"], ["errxpview"], ["errxpdel"], ["errxpdelok"]]) { a._modal = { type: "errlog", mode: "main" }; a._errAct(act, { dataset: {} }); await new Promise((r) => setTimeout(r, 5)); }
  const got = calls.map((c) => c.act + ":" + (c.on ?? "")).join(",");
  if (got !== "proto:true,proto:false,protoview:,protodel:") throw new Error("Befehle " + got);
  console.log("ui ok");
})();
