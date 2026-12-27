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
let h;
a._syUnter = (t, u, x, zu) => t + u + x + zu;   /* Rahmen der Unterseite aus 12cy6; Schalter und Löschen prüft test_next2_system.py */
h = show({ asked: true, on: true }, { mode: "plog", plog: { n: 1, file: { id: "ab…cd", entries: [{ msg: "<b>x</b>" }] } } });
if (!h.includes("&lt;b&gt;x&lt;/b&gt;") || !h.includes("errxback")) throw new Error("Ansicht");
h = show({ asked: true, on: true }, { mode: "plog", plog: { n: 0, file: null } }); if (!h.includes("kein Fehler aufgetreten")) throw new Error("leer");
h = show({ asked: true, on: true }, { mode: "plog", plog: null }); if (!h.includes("Wird geladen")) throw new Error("laden");
// Handler
const calls = []; a._hass = { callWS: (m) => { calls.push(m); return Promise.resolve({ ...base, proto: {}, view: { n: 0, file: null }, deleted: true }); } };
a._renderModal = () => {}; a._render = () => {}; a._toast = () => {}; a._modal = { type: "errlog", mode: "main" };
(async () => {
  for (const [act, b] of [["errxpview"], ["errxdata"], ["errxyes"], ["errxno"]]) { a._modal = { type: "errlog", mode: "main" }; a._errAct(act, { dataset: {} }); await new Promise((r) => setTimeout(r, 5)); }
  const got = calls.map((c) => c.act + ":" + (c.on ?? "")).join(",");
  if (got !== "protoview:,answer:true,answer:false") throw new Error("Befehle " + got);
  console.log("ui ok");
})();
