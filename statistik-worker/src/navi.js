// Build 35: Name, Bereiche und Startseite. Wer einen neuen Reiter braucht, trägt ihn nur hier in BEREICHE ein.
//
//   BEREICHE  Seitenleiste: ein Eintrag je Bereich, geordnet nach Projekt. Seiten eines Bereichs stehen als Unterreiter darüber.
//   /         Startseite: offene Tickets aller Projekte in einer Liste, neue Fehler, Prüfungen, alle Bereiche als Kacheln.
import { ICON, ACC } from "./design.js";
import { LOGO_URL } from "./logo.js";
import { kvGet } from "./release.js";
import { e, vor, tg, CATF } from "./server.js";

/** Der Name steht nur hier. */
export const NAME = "Maddog3010 Zentrale";
const SW = "Strom &amp; Wärme";
/** [Projekt, Bereich, [[Kürzel, Adresse, Reiter, Kurztext], …]] – das erste Kürzel gibt Symbol und Farbe vor */
export const BEREICHE = [
  ["", "Start", [["h", "/", "Start", ""]]],
  [SW, "Tickets", [["u", "/tickets", "Tickets", "Fragen, Fehler, Wünsche aus dem Panel"]]],
  [SW, "Fehler", [["f", "/fehler", "Fehler", "Fehlerberichte und Status"], ["p", "/protokolle", "Protokolle", "Ganze Protokolle einzelner Nutzer"]]],
  [SW, "Nutzung", [["v", "/versionen", "Versionen", "Installationen, Module, Verlauf"], ["r", "/releases", "Radar", "Wie schnell sich Versionen verbreiten"], ["b", "/bericht", "Wochenbericht", "Diese Woche gegen die davor"]]],
  [SW, "Mitreden", [["q", "/umfragen", "Umfragen", "Erstellen und auswerten"], ["y", "/wuensche", "Wünsche", "Ideen freigeben, Stimmen"], ["g", "/rangliste", "Rangliste", "Erfolge der Sponsoren"]]],
  [SW, "Release", [["l", "/release", "Release-Plan", "Pakete für main auswählen"], ["x", "/flags", "Fernschalter", "Funktionen ohne Release abschalten"]]],
  ["Weitere Projekte", "Server", [["z", "/server", "Server", "Tickets, Checks, Abstürze, Versionen"]]],
  ["Weitere Projekte", "Abrechnungen", [["k", "/app", "Abrechnungen", "Meldungen aus der Tablet-App"]]],
  ["Zentrale", "System &amp; Update", [["s", "/system", "System", "Läuft alles? Datenbank und Zähler"], ["a", "/update", "Update", "Neuen Stand einspielen"]]],
];
export const SEITEN = Object.fromEntries(BEREICHE.flatMap(([pr, ber, l]) => l.map(([k, href, t]) => [k, { pr, ber, href, t }])));
const HANDY = ["Start", "Tickets", "Fehler", "Nutzung"];   // unten am Handy, alles andere über „Mehr“

/** Alle Seiten in Reihenfolge der Seitenleiste */
export const TABS = BEREICHE.flatMap((x) => x[2]);
/** Seitenleiste, dazu die Unterreiter des offenen Bereichs */
export function tabs(on) {
  const da = SEITEN[on];
  let pr = "";
  const nav = BEREICHE.map(([p, ber, l]) => {
    const kopf = p && p !== pr ? `<span class="gr">${p}</span>` : "";
    pr = p;
    const an = da && da.ber === ber && da.pr === p, weit = HANDY.includes(ber) ? "" : " data-weit";
    return `${kopf}<a${weit} href="${l[0][1]}" class="${an ? "on" : ""}">${ber}</a>`;
  }).join("");
  const mehr = `<a href="/#bereiche" class="mehr${da && !HANDY.includes(da.ber) ? " on" : ""}">Mehr</a>`;
  const [n1, ...n2] = NAME.split(" ");
  const unter = da ? BEREICHE.find(([p, ber]) => p === da.pr && ber === da.ber)[2] : [];
  return `<div class="tabs"><div class="tbrand"><img class="lg" src="${LOGO_URL}" alt="" width="46" height="46"><div><b>${n1}</b><small>${n2.join(" ")}</small></div></div>${nav}${mehr}</div>` +
    (unter.length > 1 ? `<div class="ut">${unter.map(([k, href, t]) => `<a href="${href}" class="${k === on ? "on" : ""}">${t}</a>`).join("")}</div>` : "");
}

// ---------------------------------------------------------------- Startseite
const PRJ = { sw: ["Strom &amp; Wärme", ACC.u], srv: ["Server", ACC.z], app: ["Abrechnungen", ACC.k] };
const ART = { fehler: "Fehler", frage: "Frage", wunsch: "Wunsch" };
const sicher = async (f, sonst) => { try { return await f(); } catch { return sonst; } };   // fehlt eine Tabelle, bleibt nur dieser Teil leer

export async function startLoad(DB, today, now) {
  const zeilen = (sql, ...a) => sicher(async () => (await DB.prepare(sql).bind(...a).all()).results, []);
  const zahl = (sql, ...a) => sicher(async () => (await DB.prepare(sql).bind(...a).first()).n, 0);
  const auf = "status IN ('offen','arbeit')", tag = (n) => new Date(Date.parse(today + "T00:00:00Z") - n * 86400e3).toISOString().slice(0, 10);
  const quelle = [["sw", "tickets", "/tickets/"], ["srv", "srv_tickets", "/server/tickets/"], ["app", "app_tickets", "/app/"]];
  const teile = await Promise.all(quelle.map(async ([p, t, weg]) => ({ p, n: await zahl(`SELECT COUNT(*) n FROM ${t} WHERE ${auf}`),
    l: (await zeilen(`SELECT id, subject, cat, status, updated FROM ${t} WHERE ${auf} ORDER BY updated LIMIT 8`)).map((x) => ({ ...x, p, href: weg + x.id })) })));
  const [wuensche, rang, abst, a30, gestern, heads] = await Promise.all([
    zahl("SELECT COUNT(*) n FROM wishes WHERE status='neu'"), zahl("SELECT COUNT(*) n FROM rang WHERE verdacht=1 AND geprueft=0 AND versteckt=0 AND gesperrt=0"),
    zahl("SELECT COUNT(DISTINCT fp) n FROM srv_absturz WHERE erledigt=0"), zahl("SELECT COUNT(*) n FROM installs WHERE last_day>=?", tag(29)),
    zahl("SELECT COUNT(DISTINCT id) n FROM daily WHERE day=?", tag(1)), kvGet(DB, "upd_heads")]);
  return { offen: Object.fromEntries(teile.map((x) => [x.p, x.n])), liste: teile.flatMap((x) => x.l).sort((a, b) => a.updated - b.updated).slice(0, 8), wuensche, rang, abst, a30, gestern, heads, now };
}

export function startHtml(X, week, cur) {
  const w = week || { neu: 0, back: 0 }, sum = X.offen.sw + X.offen.srv + X.offen.app, pruef = X.wuensche + X.rang + X.abst;
  const kpi = (t, n, s, href) => `<a class="c" href="${href}"><div class="t">${t}</div><div class="n">${n}</div><div class="s">${s}</div></a>`;
  const neu = Object.entries(X.heads || {}).filter(([, h]) => h && typeof h === "object" && (h.build > cur.build || (h.build === cur.build && (h.patch || 0) > (cur.patch || 0)))).sort((a, b) => b[1].build - a[1].build)[0];
  const punkt = (n, t, href) => (n ? `<a class="zt" href="${href}"><b>${n}</b><span>${t}</span></a>` : "");
  const rest = punkt(w.neu, w.neu === 1 ? "neuer Fehler diese Woche" : "neue Fehler diese Woche", "/fehler?neu=1") + punkt(w.back, "Fehler wieder da", "/fehler?alle=1") + punkt(X.abst, X.abst === 1 ? "Absturz am Server" : "Abstürze am Server", "/server/abstuerze") +
    punkt(X.wuensche, X.wuensche === 1 ? "Idee wartet auf Freigabe" : "Ideen warten auf Freigabe", "/wuensche") + punkt(X.rang, X.rang === 1 ? "Eintrag der Rangliste prüfen" : "Einträge der Rangliste prüfen", "/rangliste") +
    (neu ? `<a class="zt" href="/update"><b>↑</b><span>Build ${neu[1].build} liegt auf ${e(neu[0])} bereit</span></a>` : "");
  const zeile = (t) => `<a class="zl" href="${t.href}"><i style="background:${PRJ[t.p][1]}"></i><span><b>${e(t.subject)}</b><small>${PRJ[t.p][0]}</small></span>${tg(ART[t.cat] || t.cat, ...(CATF[t.cat] || CATF.frage))}<em>${vor(t.updated, X.now)}</em></a>`;
  const zahlen = { u: X.offen.sw, f: w.neu + w.back, y: X.wuensche, g: X.rang, z: X.offen.srv + X.abst, k: X.offen.app, a: neu ? 1 : 0 };
  const gruppen = [...new Set(BEREICHE.map((x) => x[0]).filter(Boolean))].map((p) => `<h2>${p}</h2><div class="kg">${BEREICHE.filter((x) => x[0] === p).flatMap((x) => x[2]).map(([k, href, t, s]) =>
    `<a class="kl" href="${href}" style="--ka:${ACC[k]}">${ICON[k]}<span><b>${t}</b><small>${s}</small></span>${zahlen[k] ? `<u>${zahlen[k]}</u>` : ""}</a>`).join("")}</div>`).join("");
  return `<div class="k k4">${kpi("Offene Tickets", sum, `${X.offen.sw} Strom &amp; Wärme · ${X.offen.srv} Server · ${X.offen.app} App`, "#offen")}${kpi("Neue Fehler", w.neu, `diese Woche · ${w.back} wieder da`, "/fehler")}${kpi("Zu prüfen", pruef, "Ideen, Rangliste, Abstürze", "#pruefen")}${kpi("Aktive Installationen", X.a30, `30 Tage · ${X.gestern} gestern`, "/versionen")}</div>
<div class="st2"><div class="c" id="offen"><h2>Wartet auf deine Antwort</h2><div class="u">Alle Projekte, am längsten Wartende zuerst</div>${X.liste.map(zeile).join("") || '<div class="empty">Kein offenes Ticket.</div>'}</div>
<div class="c" id="pruefen"><h2>Außerdem</h2><div class="u">Nur, was gerade etwas braucht</div>${rest || '<div class="empty">Nichts zu tun.</div>'}</div></div>
<div class="alle" id="bereiche">${gruppen}</div>`;
}

export const NAVI_CSS = `.tbrand .lg{border-radius:50%;width:46px;height:46px}.tbrand small{color:#f87171;font-weight:700;font-size:.8rem}
.tabs .gr{display:block;color:var(--mut);font-size:.76rem;font-weight:600;padding:13px 12px 3px}.tabs .mehr{display:none}
.ut{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0 12px;border-bottom:1px solid var(--line)}.ut a{padding:9px 16px;color:var(--tx2);font-weight:600;text-decoration:none;border-bottom:3px solid transparent;margin-bottom:-1px}.ut a:hover{color:var(--tx)}.ut a.on{color:var(--tx);border-color:var(--acc2)}
.st2{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:12px;margin-top:12px;align-items:start}.k a.c{color:var(--tx);text-decoration:none}
.zl,.zt{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line2);color:var(--tx);text-decoration:none}.zl i{width:10px;height:10px;border-radius:50%;flex:none}.zl>span:not(.sg){flex:1;min-width:0}.zl b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zl small{color:var(--mut)}.zl em{font-style:normal;color:var(--mut);font-size:.82rem;white-space:nowrap;min-width:78px;text-align:right}.zl:hover b,.zt:hover span{text-decoration:underline}
.zt b{min-width:34px;text-align:center;border-radius:10px;padding:3px 8px;background:var(--rbg);color:var(--rtx)}
.alle h2{font-size:1rem;margin:20px 0 8px}.kg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}.kl{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:var(--card);border:1px solid var(--line);color:var(--tx);text-decoration:none}.kl:hover{border-color:var(--ka)}.kl .ti{width:30px;height:30px;flex:none;color:var(--ka)}.kl span{flex:1;min-width:0}.kl b{display:block}.kl small{color:var(--mut);display:block;font-size:.78rem}.kl u{text-decoration:none;font-weight:700;background:var(--rbg);color:var(--rtx);border-radius:99px;padding:1px 9px;font-size:.8rem}
@media(max-width:900px){.k4{grid-template-columns:1fr 1fr}.k4 .c{padding:12px 14px;margin:0}.tabs .gr,.w>.tabs a[data-weit]{display:none}.w>.tabs a,.w>.tabs .mehr{display:flex;flex:1 1 0;align-items:center}.w>.tabs a[data-weit]{display:none}.st2{grid-template-columns:minmax(0,1fr)}.ut{flex-wrap:nowrap;overflow-x:auto}.ut a{white-space:nowrap}.zl em{min-width:0}.alle{scroll-margin-top:12px}}`;
