// Build 21: Design des Dashboards im Look der Version „next“ (Karten mit Akzentfarbe, HD-Vektor-Symbole, Kopf mit Szene),
// dazu Hell und Dunkel. Alles ist reines Markup und CSS ohne Bilddateien: Symbole und Szenen sind SVG und bleiben in jeder Größe scharf.

/** Akzentfarbe je Reiter (wie die Modulfarben in „next“). */
export const ACC = { v: "#38bdf8", f: "#f87171", p: "#a78bfa", s: "#2dd4bf", q: "#f5b73b", l: "#fb7a54", m: "#4ade80", r: "#a3e635", u: "#f472b6", w: "#60a5fa", a: "#34d399", x: "#e879f9", y: "#facc15", g: "#22d3ee", b: "#fb923c", z: "#818cf8", k: "#2fb8a6" };

const ic = (d) => `<svg class="ti" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/** Symbole 48×48 (Linie 3, Füllung 20 %) – gleiche Bauweise wie die Modulsymbole in „next“. */
export const ICON = {
  k: ic('<path d="M12 6h24v36l-6-4-6 4-6-4-6 4z" fill="currentColor" fill-opacity=".2"/><path d="M18 15h12M18 22h7M29 26v8M25 30h8"/>'),
  z: ic('<rect x="7" y="8" width="34" height="13" rx="4" fill="currentColor" fill-opacity=".2"/><rect x="7" y="27" width="34" height="13" rx="4" fill="currentColor" fill-opacity=".2"/><path d="M14 14.5h.2M20 14.5h.2M14 33.5h.2M20 33.5h.2M29 14.5h6M29 33.5h6"/>'),
  v: ic('<path d="M24 6L6 15l18 9 18-9z" fill="currentColor" fill-opacity=".2"/><path d="M6 24l18 9 18-9M6 33l18 9 18-9"/>'),
  f: ic('<path d="M24 7L4 41h40z" fill="currentColor" fill-opacity=".2"/><path d="M24 19v11"/><circle cx="24" cy="35" r="1.6" fill="currentColor"/>'),
  p: ic('<path d="M12 5h17l9 9v29H12z" fill="currentColor" fill-opacity=".2"/><path d="M29 5v9h9M18 24h14M18 31h14M18 38h8"/>'),
  s: ic('<rect x="11" y="11" width="26" height="26" rx="5" fill="currentColor" fill-opacity=".2"/><rect x="18" y="18" width="12" height="12" rx="2"/><path d="M18 5v6M24 5v6M30 5v6M18 37v6M24 37v6M30 37v6M5 18h6M5 24h6M5 30h6M37 18h6M37 24h6M37 30h6"/>'),
  q: ic('<path d="M7 9h34a2 2 0 0 1 2 2v21a2 2 0 0 1-2 2H22l-9 8v-8H7a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z" fill="currentColor" fill-opacity=".2"/><path d="M13 27v-7M21 27V16M29 27v-4M37 27v-9" stroke-width="3.4"/>'),
  l: ic('<path d="M24 4c7 5 10 13 8 24H16C14 17 17 9 24 4z" fill="currentColor" fill-opacity=".2"/><circle cx="24" cy="17" r="3.4"/><path d="M16 28l-7 6 2 5 7-3M32 28l7 6-2 5-7-3M20 34l4 8 4-8"/>'),
  m: ic('<rect x="7" y="7" width="14" height="14" rx="3" fill="currentColor" fill-opacity=".2"/><rect x="27" y="7" width="14" height="14" rx="3"/><rect x="7" y="27" width="14" height="14" rx="3"/><rect x="27" y="27" width="14" height="14" rx="3" fill="currentColor" fill-opacity=".2"/>'),
  r: ic('<circle cx="24" cy="24" r="18" fill="currentColor" fill-opacity=".2"/><circle cx="24" cy="24" r="9"/><path d="M24 24L38 10"/><circle cx="32" cy="32" r="2.2" fill="currentColor"/><circle cx="17" cy="17" r="1.8" fill="currentColor"/>'),
  u: ic('<circle cx="24" cy="24" r="18" fill="currentColor" fill-opacity=".2"/><circle cx="24" cy="24" r="7"/><path d="M11 11l8 8M37 11l-8 8M11 37l8-8M37 37l-8-8"/>'),
  w: ic('<rect x="6" y="9" width="36" height="32" rx="5" fill="currentColor" fill-opacity=".2"/><path d="M6 19h36M15 5v8M33 5v8M15 28h6M27 28h6M15 34h6"/>'),
  x: ic('<rect x="5" y="14" width="38" height="20" rx="10" fill="currentColor" fill-opacity=".2"/><circle cx="33" cy="24" r="6"/><path d="M14 24h8"/>'),
  b: ic('<path d="M10 6h22l8 8v28H10z" fill="currentColor" fill-opacity=".2"/><path d="M32 6v8h8M16 34v-6M24 34v-12M32 34v-8"/>'),
  b: ic('<path d="M10 6h22l8 8v28H10z" fill="currentColor" fill-opacity=".2"/><path d="M32 6v8h8M16 34v-6M24 34v-12M32 34v-8"/>'),
  g: ic('<path d="M14 8h20v10a10 10 0 0 1-20 0z" fill="currentColor" fill-opacity=".2"/><path d="M14 12H7v3a7 7 0 0 0 7 7M34 12h7v3a7 7 0 0 1-7 7M24 28v8M16 40h16"/>'),
  y: ic('<path d="M24 41S6 30 6 18a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 12-18 23-18 23z" fill="currentColor" fill-opacity=".2"/><path d="M24 20v10M19 25h10"/>'),
  a: ic('<circle cx="24" cy="24" r="18" fill="currentColor" fill-opacity=".2"/><path d="M24 33V15M16 22l8-8 8 8"/>'),
};

const sz = (d) => `<svg class="sz" viewBox="0 0 320 130" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">` +
  `<defs><radialGradient id="szg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>` +
  `<linearGradient id="szb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".55"/><stop offset="1" stop-color="currentColor" stop-opacity=".08"/></linearGradient></defs>` +
  `<ellipse cx="236" cy="62" rx="110" ry="68" fill="url(#szg)" stroke="none"/>${d}</svg>`;
const cols = (xs) => xs.map(([x, h], i) => `<rect x="${x}" y="${116 - h}" width="22" height="${h}" rx="5" fill="url(#szb)"/>`).join("");
/** Szenen 320×130 für den Kopf, je Reiter eine – gezeichnet in Linien und Verläufen, ohne Pixelbilder. */
export const SCENE = {
  v: sz(cols([[150, 28], [182, 42], [214, 58], [246, 74], [278, 92]]) + '<path class="fl" d="M146 78C180 70 200 52 232 44s52-16 80-26" stroke-dasharray="5 7"/><circle cx="312" cy="18" r="7" fill="currentColor" fill-opacity=".35"/><path d="M130 116h190"/>'),
  f: sz('<circle cx="232" cy="66" r="52" opacity=".35"/><circle cx="232" cy="66" r="36" opacity=".55"/><circle cx="232" cy="66" r="20"/><path d="M232 66L276 36" stroke-width="3"/><path d="M232 66l44-30a54 54 0 0 1 8 22z" fill="url(#szb)" stroke="none"/><path d="M180 66h104M232 14v104" opacity=".3"/><circle cx="262" cy="50" r="4" fill="currentColor"/><circle cx="204" cy="88" r="3.4" fill="currentColor"/><circle cx="256" cy="96" r="3" fill="currentColor" opacity=".6"/>'),
  p: sz('<rect x="176" y="22" width="86" height="96" rx="10" fill="url(#szb)"/><rect x="198" y="12" width="86" height="96" rx="10" fill="rgba(0,0,0,.0)"/><path d="M212 36h58M212 52h58M212 68h40M212 84h52" /><circle cx="272" cy="86" r="17" fill="rgba(0,0,0,.18)"/><path d="M284 98l18 18" stroke-width="4"/><path class="fl" d="M140 30h26M140 62h26M140 94h26" stroke-dasharray="4 6"/>'),
  s: sz('<rect x="170" y="14" width="112" height="30" rx="8" fill="url(#szb)"/><rect x="170" y="50" width="112" height="30" rx="8" fill="url(#szb)"/><rect x="170" y="86" width="112" height="30" rx="8" fill="url(#szb)"/><circle cx="190" cy="29" r="3.5" fill="currentColor"/><circle cx="204" cy="29" r="3.5" fill="currentColor" opacity=".5"/><circle cx="190" cy="65" r="3.5" fill="currentColor"/><circle cx="190" cy="101" r="3.5" fill="currentColor"/><path d="M226 29h44M226 65h30M226 101h38" opacity=".6"/><path class="fl" d="M120 122h28l8-26 12 40 10-30 6 16h24" stroke-dasharray="5 6" opacity=".8"/>'),
  q: sz('<path d="M172 20h108a10 10 0 0 1 10 10v50a10 10 0 0 1-10 10h-52l-24 20V90h-32a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10z" fill="url(#szb)"/><rect x="192" y="76" width="14" height="-0" /><path d="M192 74V58M214 74V46M236 74V54M258 74V38" stroke-width="7"/><path class="fl" d="M136 40h22M136 70h22M136 100h22" stroke-dasharray="4 6"/>'),
  l: sz('<path d="M262 14c20 14 28 40 22 70h-44c-6-30 2-56 22-70z" fill="url(#szb)"/><circle cx="262" cy="46" r="9"/><path d="M240 84l-18 16 6 12 20-8M284 84l18 16-6 12-20-8M252 96l10 22 10-22"/><path class="fl" d="M262 124v6M196 30l30 40M170 56l24 32M150 20l-8 24" stroke-dasharray="4 8" opacity=".7"/><circle cx="170" cy="30" r="2" fill="currentColor"/><circle cx="318" cy="30" r="2" fill="currentColor"/><circle cx="196" cy="110" r="2" fill="currentColor"/>'),
};
/* Update: Wolke mit Pfeil nach oben, darunter laufende Linien */
SCENE.a = sz(cols([[150, 28], [182, 42], [214, 58]]) + '<path d="M200 98a22 22 0 0 1 2-44 30 30 0 0 1 58-6 26 26 0 0 1 6 50z" fill="url(#szb)"/><path d="M236 92V60M224 72l12-12 12 12" stroke-width="3.2"/><path class="fl" d="M236 112v14M206 108v14M266 108v14" stroke-dasharray="4 7"/><path class="fl" d="M150 40h30M140 70h40" stroke-dasharray="5 7" opacity=".7"/>');
/* Release-Radar: Ringe mit Suchstrahl und Messpunkten */
SCENE.r = sz('<circle cx="236" cy="66" r="54" opacity=".35"/><circle cx="236" cy="66" r="36" opacity=".55"/><circle cx="236" cy="66" r="18"/><path d="M236 66L284 26" stroke-width="3"/><path d="M236 66l48-40a62 62 0 0 1 14 32z" fill="url(#szb)" stroke="none"/><circle cx="262" cy="86" r="4" fill="currentColor"/><circle cx="212" cy="46" r="3.5" fill="currentColor"/><circle cx="250" cy="44" r="3" fill="currentColor"/><path class="fl" d="M146 100h56M146 78h40" stroke-dasharray="5 7" opacity=".7"/>');
/* Fernschalter: Schieber, einer aus, zwei an */
SCENE.y = sz('<path d="M236 112S178 82 178 52a28 28 0 0 1 58-14 28 28 0 0 1 58 14c0 30-58 60-58 60z" fill="url(#szb)"/><path d="M236 56v26M223 69h26" stroke-width="3.2"/><path class="fl" d="M146 100h40M146 78h28" stroke-dasharray="5 7" opacity=".7"/>');
SCENE.x = sz('<rect x="170" y="40" width="112" height="24" rx="12" fill="url(#szb)"/><circle cx="268" cy="52" r="9"/><rect x="170" y="70" width="112" height="24" rx="12" fill="url(#szb)"/><circle cx="184" cy="82" r="9"/><rect x="170" y="100" width="112" height="24" rx="12" fill="url(#szb)"/><circle cx="268" cy="112" r="9"/>');
/* Rangliste: Podest mit drei Stufen und Stern */
SCENE.g = sz('<rect x="190" y="70" width="28" height="48" rx="6" fill="url(#szb)"/><rect x="222" y="44" width="28" height="74" rx="6" fill="url(#szb)"/><rect x="254" y="86" width="28" height="32" rx="6" fill="url(#szb)"/><path d="M236 20l4 9 10 1-7 7 2 10-9-6-9 6 2-10-7-7 10-1z"/>');
/* Bericht: Blatt mit Haken und drei Zeilen */
SCENE.b = sz('<rect x="196" y="22" width="84" height="96" rx="10" fill="url(#szb)"/><path d="M212 48h52M212 64h52M212 80h34"/><path d="M214 102l8 8 18-20"/><circle cx="288" cy="30" r="5" fill="currentColor" fill-opacity=".4"/>');
/* Build 32 · Server: zwei Einschübe mit Verbindung nach oben */
SCENE.z = sz('<rect x="176" y="46" width="120" height="30" rx="9" fill="url(#szb)"/><rect x="176" y="84" width="120" height="30" rx="9" fill="url(#szb)"/><circle cx="194" cy="61" r="3.5" fill="currentColor"/><circle cx="208" cy="61" r="3.5" fill="currentColor" opacity=".5"/><circle cx="194" cy="99" r="3.5" fill="currentColor"/><path d="M244 61h36M244 99h36" opacity=".6"/><path class="fl" d="M236 46V16M206 46V30h-40M266 46V30h40" stroke-dasharray="4 7"/>');
/* Build 34 · Abrechnungen im Plus: Tablet mit Rechnung und Sprechblase */
SCENE.k = sz('<rect x="172" y="28" width="112" height="82" rx="12" fill="url(#szb)"/><path d="M190 50h42M190 64h30M190 78h36M206 96h44"/><path d="M252 44h52a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8h-30l-12 11V82h-10a8 8 0 0 1-8-8V52a8 8 0 0 1 8-8z" fill="url(#szb)"/><path class="fl" d="M262 58h34M262 69h20" stroke-dasharray="5 6"/>');
SCENE.m = SCENE.v; SCENE.u = SCENE.p; SCENE.w = SCENE.v;

/** Kopf im Stil von „next“: Karte mit Akzentrand, Szene dahinter, Titel, Chips. */
export const banHtml = (tab, sub, chips) => {
  const a = ACC[tab] || ACC.v;
  return `<div class="ban kd" style="--kd:${a}"><div class="kdsz">${SCENE[tab] || SCENE.v}</div>` +
    `<div class="bt"><div class="kdi">${ICON[tab] || ICON.v}</div><div><h1>Strom &amp; Wärme <span>Statistik</span></h1><small>${sub}</small></div></div>${chips}</div>`;
};

const LOGO = '<svg class="lg" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset="1" stop-color="#0f8f84"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#lgg)"/><path d="M26 8L14 27h9l-2 13 13-20h-9z" fill="#042f2e"/></svg>';
/** Seitenleiste: Marke vor den Reitern. Die Reiter-Verweise bleiben unverändert (Text im Link), die Symbole kommen per CSS. */
export const sideTabs = (list, on) =>
  `<div class="tabs"><div class="tbrand">${LOGO}<div><b>Strom &amp; Wärme</b><small>Statistik</small></div></div>` +
  list.map(([k, href, t]) => `<a href="${href}" class="${on === k ? "on" : ""}">${t}</a>`).join("") + "</div>";

const HREF = { v: "/", f: "/fehler", p: "/protokolle", m: "/module", r: "/releases", s: "/system", q: "/umfragen", l: "/release", u: "/tickets", y: "/wuensche", w: "/wochen", a: "/update", x: "/flags", g: "/rangliste", b: "/bericht", z: "/server", k: "/app" };
/** Symbole der Reiter als Hintergrundbild (SVG-Datenadresse, Farbe der Reiter eingebrannt, scharf in jeder Größe). */
const TAB_ICONS = Object.keys(HREF).map((k) => {
  const svg = ICON[k].replace('class="ti" ', "").replace('viewBox="0 0 48 48"', 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"').replaceAll("currentColor", ACC[k]);
  return `.tabs a[href="${HREF[k]}"]{--ta:${ACC[k]}}.tabs a[href="${HREF[k]}"]::before{background-image:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;
}).join("\n");

/** Hell/Dunkel ohne Skript: zwei Verweise setzen einen Cookie (siehe worker.js, Pfad /theme); ohne Cookie folgt die Seite dem Gerät. */
export const THEME_BTN = '<span class="thm"><a class="chip" href="/theme?to=light" title="Hell">☀ Hell</a><a class="chip" href="/theme?to=dark" title="Dunkel">☾ Dunkel</a><a class="chip" href="/theme?to=auto" title="Wie das Gerät">Auto</a></span>';
/** Cookie lesen und in die fertige Seite eintragen (nur hell oder dunkel; „auto“ = kein Eintrag). */
export const themeOf = (req) => { const m = /(?:^|;\s*)sw-theme=(light|dark)(?:;|$)/.exec(req.headers.get("cookie") || ""); return m ? m[1] : ""; };

/** Kennzahl mit Mini-Verlauf (Linie plus Fläche, scharf in jeder Größe). */
export const sparkSvg = (vals, w = 120, h = 34) => {
  if (!vals || vals.length < 2) return "";
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const p = vals.map((v, i) => `${((i * w) / (vals.length - 1)).toFixed(1)},${(h - 3 - ((v - mn) / r) * (h - 6)).toFixed(1)}`).join(" ");
  return `<svg class="sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polygon points="0,${h} ${p} ${w},${h}" fill="currentColor" opacity=".16"/><polyline points="${p}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
};

const LIGHT = "color-scheme:light;--bg:#eef3f7;--card:#ffffff;--line:#d5e0e8;--line2:#e6edf2;--tx:#0f1b2d;--tx2:#3b4c5f;--mut:#5f7083;--mut2:#94a3b3;--acc:#0f766e;--acc2:#0d9488;--accbg:#d5f3ef;--onacc:#ffffff;--rbg:#fde2e2;--rtx:#991b1b;--red:#dc2626;--abg:#fdf0c9;--atx:#92400e;--amb:#d97706;--bbg:#dbe7ff;--btx:#1e40af;--obg:#ffe4d1;--otx:#9a3412;--gbg:#e3e9ef;--gtx:#46566a;--pre:#f3f7f9";
/** Farbsystem: Dunkel entspricht der Palette von „next“, Hell ist dazu abgestimmt. Wird VOR allen anderen Stilen eingefügt. */
export const THEME_VARS = `:root{color-scheme:dark;--bg:#0f1419;--card:#1a2129;--line:#2a3440;--line2:#222c36;--tx:#e6edf3;--tx2:#b6c2cf;--mut:#9aa7b4;--mut2:#5b6a7a;--acc:#5eead4;--acc2:#2dd4bf;--accbg:#134e4a;--onacc:#042f2e;
--rbg:#7f1d1d;--rtx:#fecaca;--red:#f87171;--abg:#78350f;--atx:#fde68a;--amb:#fbbf24;--bbg:#1e3a8a;--btx:#bfdbfe;--obg:#7c2d12;--otx:#fdba74;--gbg:#334155;--gtx:#cbd5e1;--pre:#12181e}
html[data-theme=light]{${LIGHT}}@media(prefers-color-scheme:light){html:not([data-theme]){${LIGHT}}}`;

/** Layout und Look: wird NACH allen anderen Stilen eingefügt und überschreibt sie. */
export const THEME_CSS = `${TAB_ICONS}

body{background:var(--bg);color:var(--tx);font:14px/1.5 Inter,"Segoe UI",Roboto,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.w{max-width:1400px;padding:16px;display:grid;grid-template-columns:236px minmax(0,1fr);column-gap:22px;align-items:start}
.w>*{grid-column:2;min-width:0}
.w>.tabs{grid-column:1;grid-row:1/span 80;position:sticky;top:16px;display:flex;flex-direction:column;gap:3px;margin:0;padding:14px 10px;overflow:visible;background:var(--card);border:1px solid var(--line);border-radius:22px}
.tbrand{display:flex;align-items:center;gap:11px;padding:2px 8px 14px;margin-bottom:6px;border-bottom:1px solid var(--line)}
.tbrand .lg{width:38px;height:38px;flex:none}.tbrand b{display:block;font-size:.98rem;letter-spacing:-.01em}.tbrand small{color:var(--mut);font-size:.74rem}
.tabs a{display:flex;align-items:center;gap:12px;border:0;border-radius:14px;padding:10px 12px;color:var(--tx2);font-weight:600;position:relative}
.tabs a::before{content:"";width:26px;height:26px;flex:none;background:center/contain no-repeat}
.tabs a:hover{background:color-mix(in srgb,var(--ta) 9%,transparent);color:var(--tx)}
.tabs a.on{background:color-mix(in srgb,var(--ta) 15%,transparent);color:var(--tx);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ta) 45%,transparent)}
.tabs a.on::after{content:"";position:absolute;left:-11px;top:10px;bottom:10px;width:4px;border-radius:4px;background:var(--ta)}
.ban.kd{position:relative;overflow:hidden;display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;min-height:138px;padding:20px 22px;margin:0 0 4px;border-radius:22px;
  background:linear-gradient(115deg,color-mix(in srgb,var(--kd) 16%,var(--card)) 0%,var(--card) 62%);border:1px solid color-mix(in srgb,var(--kd) 32%,var(--line))}
.ban.kd .kdsz{position:absolute;inset:0;pointer-events:none;color:var(--kd);}
.ban.kd .sz{position:absolute;right:0;top:0;height:100%;width:auto;aspect-ratio:320/130}
.ban.kd .sz .fl{animation:szfl 2.4s linear infinite}@keyframes szfl{to{stroke-dashoffset:-24}}@media(prefers-reduced-motion:reduce){.ban.kd .sz .fl{animation:none}}
.ban.kd>*:not(.kdsz){position:relative;z-index:1}
.ban.kd .bt{display:flex;gap:14px;align-items:center}
.ban.kd .kdi{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;color:var(--kd);background:color-mix(in srgb,var(--kd) 14%,var(--card));box-shadow:0 0 0 1.5px color-mix(in srgb,var(--kd) 55%,transparent),0 0 22px color-mix(in srgb,var(--kd) 28%,transparent)}
.ban.kd .kdi .ti{width:32px;height:32px}
.ban.kd h1{margin:0;font-size:1.5rem;letter-spacing:-.02em;color:var(--tx)}.ban.kd h1 span{color:var(--kd)}
.ban.kd small{color:var(--tx2);display:block;margin-top:2px}
.ban.kd .chip{background:color-mix(in srgb,var(--kd) 12%,var(--card));color:var(--tx);border:1.5px solid color-mix(in srgb,var(--kd) 42%,var(--line))}
.ban.kd .chip.dv{background:color-mix(in srgb,var(--kd) 12%,var(--card));border-color:color-mix(in srgb,var(--kd) 42%,var(--line));color:var(--tx)}
.ban.kd .thm{display:inline-flex;gap:6px}.ban.kd .thm .chip{text-decoration:none;font-size:.76rem}.ban.kd .thm .chip:hover{border-color:var(--kd)}
.c{background:var(--card);border:1px solid var(--line);border-radius:20px;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.k .c{position:relative;overflow:hidden}.k .c .n{font-size:2.15rem;letter-spacing:-.02em}
.k .c .sp{position:absolute;right:14px;top:16px;color:var(--acc2);opacity:.95}
.k .c:nth-child(1){border-color:color-mix(in srgb,#38bdf8 35%,var(--line))}.k .c:nth-child(1) .sp{color:#38bdf8}
.k .c:nth-child(2){border-color:color-mix(in srgb,#2dd4bf 35%,var(--line))}
.k .c:nth-child(3){border-color:color-mix(in srgb,#a78bfa 35%,var(--line))}
.k .c:nth-child(4){border-color:color-mix(in srgb,#f5b73b 35%,var(--line))}
.w>.k,.w>.g{margin:12px 0 0}
.f{margin-top:16px}
.warnb{border-radius:14px}
@media(max-width:900px){
 .w{display:block;padding:12px 12px 96px}
 .w>.tabs{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:30;flex-direction:row;gap:2px;margin:0;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px));border-radius:18px 18px 0 0;border-width:1px 0 0;overflow-x:auto;scrollbar-width:none}
 .tbrand{display:none}
 .tabs a{flex:1 0 auto;flex-direction:column;gap:2px;padding:6px 10px;font-size:.68rem;border-radius:12px}
 .tabs a.on::after{display:none}
 .ban.kd{min-height:0}.ban.kd .chips{justify-content:flex-start}.ban.kd .kdsz{opacity:.55}
 .w>*{margin-bottom:10px}
}`;
