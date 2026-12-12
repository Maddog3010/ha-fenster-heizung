// Build 24: Fehler-Detektiv. Oben im Reiter „Fehler“: Hinweise, die sonst Handarbeit sind – vermutlich behobene Fehler
// (mit einem Klick als „behoben in …“ markieren), mögliche Duplikate (mit einem Klick zusammenführen), Fehler ohne
// GitHub-Issue (Issue per Klick anlegen) und Fehler, die trotz „behoben“ wieder da sind. Nur Rechnung auf vorhandenen
// Daten, keine neue Tabelle, keine Migration. Das Issue legt der Worker mit dem Secret GH_TOKEN an (Recht: Issues).
import { vcmp, vshort } from "./fehler.js";

export const DET = { minRep: 3, minDays: 2, strong: 8, issueInst: 3, max: 5 };
const dayMs = 86400000;
const S = (ms) => new Date(ms).toISOString().slice(0, 10);
const noLine = (w) => String(w || "").replace(/:\d+/g, "");
const e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
const open = (r) => r.status !== "behoben" && r.status !== "ignoriert";

/** rows = errCompute-Zeilen (nach dem Zusammenführen), dd = Tageszeilen je Kennung und Version (30 Tage). */
export function detCompute({ rows, dd, today }, o = DET) {
  const rep = new Map(), first = new Map();
  for (const d of dd || []) {
    if (!rep.has(d.version)) rep.set(d.version, new Set());
    rep.get(d.version).add(d.rid);
    if (!first.has(d.version) || d.day < first.get(d.version)) first.set(d.version, d.day);
  }
  const cutoff = S(Date.parse(today + "T00:00:00Z") - o.minDays * dayMs);
  const versions = [...rep.keys()].sort(vcmp);
  const base = (x) => ({ fp: x.fp, kind: x.kind, msg: x.msg, mod: x.mod, where: x.where, inst: x.inst, issue: x.issue || null });

  const fixed = [];
  for (const x of rows) {
    if (!open(x) || !x.vers.length) continue;
    const lv = x.vers[x.vers.length - 1];
    const later = versions.filter((v) => vcmp(v, lv) > 0);
    const fx = later.find((v) => rep.get(v).size >= o.minRep && first.get(v) <= cutoff);
    if (!fx) continue;
    const R = new Set(later.flatMap((v) => [...rep.get(v)])).size;
    fixed.push({ ...base(x), last_ver: lv, fixed_in: fx, reporters: R, strong: R >= o.strong });
  }
  fixed.sort((a, b) => Number(b.strong) - Number(a.strong) || b.reporters - a.reporters);

  const groups = new Map();
  for (const x of rows) {
    if (x.status === "ignoriert" || !noLine(x.where)) continue;
    const k = `${x.kind}|${noLine(x.where)}|${x.mod}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(x);
  }
  const dups = [];
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    g.sort((a, b) => b.inst_all - a.inst_all || (a.first_day < b.first_day ? -1 : 1));
    for (const x of g.slice(1)) dups.push({ ...base(x), into: g[0].fp, into_msg: g[0].msg, into_inst: g[0].inst_all });
  }

  const noissue = rows.filter((x) => open(x) && !x.issue && (x.inst >= o.issueInst || (["neu", "steigt"].includes(x.tag) && x.inst >= 2)))
    .sort((a, b) => b.inst - a.inst).map(base);
  const back = rows.filter((x) => x.tag === "wieder da").map((x) => ({ ...base(x), fixed_in: x.fixed_in, back: x.back }));
  const cut = (a) => ({ list: a.slice(0, o.max), total: a.length });
  const D = { fixed: cut(fixed), dups: cut(dups), noissue: cut(noissue), back: cut(back) };
  D.count = D.fixed.total + D.dups.total + D.noissue.total + D.back.total;
  return D;
}

/** Issue auf GitHub anlegen (Secret GH_TOKEN mit Recht „Issues: Read and write“). Ergebnis: { number, url } oder { err }. */
export async function ghIssue(env, { title, body }, fetcher = fetch) {
  if (!env.GH_TOKEN) return { err: "Secret GH_TOKEN fehlt im Worker." };
  const repo = env.GITHUB_REPO || "Maddog3010/ha-fenster-heizung";
  try {
    const res = await fetcher(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "strom-waerme-dash", "content-type": "application/json" },
      body: JSON.stringify({ title: String(title).slice(0, 120), body: String(body).slice(0, 6000) }),
    });
    if (res.status === 201) {
      const j = await res.json().catch(() => ({}));
      return Number.isInteger(j.number) ? { number: j.number, url: String(j.html_url || "") } : { err: "GitHub hat keine Issue-Nummer geliefert." };
    }
    const hint = res.status === 403 || res.status === 404 ? " Dem Token fehlt vermutlich das Recht „Issues: Read and write“ für dieses Repo." : "";
    return { err: `GitHub antwortet ${res.status}.${hint}` };
  } catch (x) {
    return { err: "GitHub nicht erreichbar: " + String((x && x.message) || x).slice(0, 120) };
  }
}
export async function dbErrIssue(DB, fp, n) {
  const r = await DB.prepare("UPDATE err_groups SET issue=? WHERE fp=?").bind(n, fp).run();
  return !!(r && (r.changes ?? (r.meta && r.meta.changes)));
}

// ---------------------------------------------------------------- Ansicht
const title = (x) => `<a href="/fehler/${x.fp}"><b class="m">${e(x.kind)}: ${e(String(x.msg || "–").slice(0, 80))}</b></a><small>${e(x.mod)}${x.inst ? ` · ${x.inst} Inst.` : ""}</small>`;
const form = (fp, fields, label, cls = "") => `<form method="post" action="/fehler/${fp}" class="dtf">${Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${k}" value="${e(v)}">`).join("")}<button type="submit" class="btnl ${cls}">${label}</button></form>`;
const more = (s) => (s.total > s.list.length ? `<div class="u" style="margin:6px 0 0">… und ${s.total - s.list.length} weitere</div>` : "");

export function detHtml(D, { canIssue = true } = {}) {
  if (!D) return "";
  const sec = (h, hint, s, row) => (s.total ? `<div class="dts"><h3>${h} <span class="tg dtn">${s.total}</span></h3><div class="u">${hint}</div><table class="mini">${s.list.map(row).join("")}</table>${more(s)}</div>` : "");
  const parts = [
    sec("Wieder da", "Als behoben markiert, taucht aber in dieser oder einer neueren Version wieder auf.", D.back,
      (x) => `<tr><td>${title(x)}</td><td class="num">behoben in ${e(x.fixed_in)}<small>${x.back} Inst. betroffen</small></td><td></td></tr>`),
    sec("Vermutlich behoben", "Seit der letzten Version mit diesem Fehler melden Installationen auf einer neueren Version ihn nicht mehr.", D.fixed,
      (x) => `<tr><td>${title(x)}</td><td class="num">zuletzt in ${e(vshort(x.last_ver))}<small>${x.reporters} Meldungen ohne den Fehler${x.strong ? " · deutlich" : " · knapp"}</small></td><td class="num">${form(x.fp, { status: "behoben", fixed_in: x.fixed_in }, `Behoben in ${e(vshort(x.fixed_in))}`)}</td></tr>`),
    sec("Mögliche Duplikate", "Gleicher Fehlertyp an derselben Stelle im Code (Zeilennummern ignoriert).", D.dups,
      (x) => `<tr><td>${title(x)}</td><td class="num"><small>gehört zu „${e(String(x.into_msg || "–").slice(0, 40))}“</small></td><td class="num">${form(x.fp, { act: "merge", into: x.into }, "Zusammenführen")}</td></tr>`),
    sec("Ohne GitHub-Issue", "Offen, mehrere Installationen betroffen, noch kein Issue eingetragen.", D.noissue,
      (x) => `<tr><td>${title(x)}</td><td></td><td class="num">${canIssue ? form(x.fp, { act: "issue" }, "Issue anlegen") : `<a href="/fehler/${x.fp}">öffnen</a>`}</td></tr>`),
  ].join("");
  return `<div class="c dtk"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><h2>Fehler-Detektiv</h2><span class="u" style="margin:0">${D.count ? `${D.count} Hinweis${D.count === 1 ? "" : "e"}` : "alles ruhig"}</span></div>
    ${parts || '<div class="u">Nichts Auffälliges: keine vermutlich behobenen Fehler, keine Duplikate, alle größeren Fehler haben ein Issue.</div>'}</div>`;
}
export const DET_CSS = `.dtk{border-left:4px solid #fb923c}.dts{margin-top:12px;padding-top:10px;border-top:1px solid var(--line2)}.dts h3{margin:0;font-size:.95rem}.dtn{background:var(--line2);color:var(--tx2)}
.dtk table.mini td{vertical-align:middle}.dtk td small{display:block;color:var(--mut);font-size:.76rem}.dtf{margin:0;display:inline}.dtk .btnl{white-space:nowrap}`;
