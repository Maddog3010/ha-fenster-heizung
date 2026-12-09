/* Look je Modul (Next): Farbe, Symbol, Mini-Szene. Quelle für Kopf, Banner und Müll-Banner. */
const s2i = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const s2s = (d) => `<svg class="sz" viewBox="0 0 200 120" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const S2LOOK = {
  gr: ["#38bdf8", s2i('<path d="M8 22L24 8l16 14v18H8z" fill="currentColor" fill-opacity=".2"/><path d="M8 22L24 8l16 14v18H8zM24 24v16M8 30h16"/>'), s2s('<rect x="40" y="18" width="120" height="86" rx="4"/><path d="M40 60h64M104 18v86M104 74h56"/><path class="fl" d="M60 40h28M124 36h24M124 90h24" stroke-dasharray="4 6"/><path d="M92 60a12 12 0 0 1 12 12"/>')],
  home: ["#2dd4bf", s2i('<path d="M34 30A14 14 0 0 1 18 10a14 14 0 1 0 16 20z" fill="currentColor" fill-opacity=".25"/><path d="M36 8v6M33 11h6" stroke-width="2.5"/>'), s2s('<path d="M10 110h180M30 110V70l30-22 30 22v40M110 110V60h30v50M150 110V80h30v30"/><path d="M160 28a12 12 0 1 0 12 14 10 10 0 0 1-12-14z"/><circle cx="120" cy="22" r="1.5"/><circle cx="90" cy="14" r="1.5"/>')],
  ww: ["#fb7a54", s2i('<path d="M24 6C17 16 12 22 12 29a12 12 0 0 0 24 0c0-7-5-13-12-23z" fill="currentColor" fill-opacity=".25"/><path d="M18 31a6 6 0 0 0 6 6" stroke-width="2.5"/>'), s2s('<rect x="110" y="14" width="64" height="92" rx="14"/><path d="M110 56q16-8 32 0t32 0"/><path class="fl" d="M142 106v8M60 106h50" stroke-dasharray="5 7"/><path d="M28 40c-6 10-10 14-10 20a10 10 0 0 0 20 0c0-6-4-10-10-20z"/>')],
  en: ["#f5b73b", s2i('<circle cx="24" cy="24" r="8" fill="currentColor" fill-opacity=".25"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/>'), s2s('<path d="M20 110h160M40 110V62l50-34 50 34v48"/><path d="M150 40a26 26 0 0 1 36 0" stroke-dasharray="3 6"/><circle cx="168" cy="22" r="9"/><path class="fl" d="M90 110V86M90 86h60" stroke-dasharray="5 7"/>')],
  ev: ["#34d399", s2i('<path d="M7 29l3-9a4 4 0 0 1 4-3h20a4 4 0 0 1 4 3l3 9v6H7z" fill="currentColor" fill-opacity=".2"/><circle cx="14" cy="35" r="3"/><circle cx="34" cy="35" r="3"/><path d="M25 21l-4 6h6l-4 6" stroke-width="2.5"/>'), s2s('<path d="M10 108h180"/><path d="M30 92l8-24a10 10 0 0 1 10-8h60a10 10 0 0 1 10 8l8 24v14H30z"/><circle cx="52" cy="106" r="7"/><circle cx="130" cy="106" r="7"/><path class="fl" d="M150 40v26M150 40h26" stroke-dasharray="5 7"/><path d="M168 30l-8 14h10l-8 14"/>')],
  mu: ["#a3c93a", s2i('<path d="M12 14h24l-2 26H14z" fill="currentColor" fill-opacity=".2"/><path d="M9 14h30M19 14V9h10v5M20 21v13M28 21v13" stroke-width="2.5"/>'), s2s('<path d="M10 110h180"/><path d="M30 110l-3-48h34l-3 48zM24 62h46M40 62v-7h14v7"/><path d="M90 110l-3-58h34l-3 58zM84 52h46"/><path d="M150 110l-3-40h34l-3 40zM144 70h46"/>')],
  ga: ["#4ade80", s2i('<path d="M24 41V22M24 26c0-8-6-12-14-12 0 8 5 12 14 12zM24 22c0-7 5-11 13-11 0 7-4 11-13 11z" fill="currentColor" fill-opacity=".2"/>'), s2s('<path d="M10 110h180"/><path d="M40 110V70M40 84c0-14-10-20-22-20 0 12 8 20 22 20zM40 74c0-12 8-18 20-18 0 12-6 18-20 18z"/><path d="M110 110V60M110 76c0-16-12-24-26-24 0 14 10 24 26 24zM110 64c0-14 10-22 24-22 0 14-8 22-24 22z"/><path class="fl" d="M160 20v14M150 30l10 10 10-10" stroke-dasharray="4 6"/>')],
  wp: ["#f97316", s2i('<path d="M20 30V10a4 4 0 0 1 8 0v20a9 9 0 1 1-8 0z" fill="currentColor" fill-opacity=".2"/><path d="M24 16v18" stroke-width="2.5"/>'), s2s('<rect x="40" y="30" width="90" height="70" rx="8"/><circle cx="85" cy="65" r="22"/><path d="M85 43v44M63 65h44"/><path class="fl" d="M150 40c10 8-10 16 0 24s-10 16 0 24" stroke-dasharray="4 6"/>')],
  lu: ["#38bdf8", s2i('<circle cx="24" cy="24" r="3" fill="currentColor"/><path d="M24 21c-1-8 2-13 7-13 4 0 5 5 1 8-2 2-5 3-8 5zM27 24c8-1 13 2 13 7 0 4-5 5-8 1-2-2-3-5-5-8zM24 27c1 8-2 13-7 13-4 0-5-5-1-8 2-2 5-3 8-5zM21 24c-8 1-13-2-13-7 0-4 5-5 8-1 2 2 3 5 5 8z" fill="currentColor" fill-opacity=".2"/>'), s2s('<circle cx="75" cy="60" r="34"/><path d="M75 26c-8 20-8 28 0 34M109 60c-20-8-28-8-34 0M75 94c8-20 8-28 0-34M41 60c20 8 28 8 34 0"/><path class="fl" d="M130 40h50M130 60h60M130 80h45" stroke-dasharray="5 7"/>')],
  rb: ["#fbbf24", s2i('<path d="M8 8h32v6H8zM10 14v26M38 14v26M14 14v8M20 14v14M26 14v10M32 14v16" stroke-width="2.5"/><path d="M10 40h28"/>'), s2s('<rect x="40" y="16" width="80" height="88" rx="4"/><path d="M40 34h80M40 50h80M40 66h80" /><circle cx="160" cy="34" r="12"/><path class="fl" d="M160 8v6M184 34h-6M178 16l-4 4" stroke-dasharray="3 5"/>')],
  li: ["#facc15", s2i('<path d="M17 33c-4-3-6-7-6-11a13 13 0 0 1 26 0c0 4-2 8-6 11v4H17z" fill="currentColor" fill-opacity=".2"/><path d="M18 42h12M20 37h8"/>'), s2s('<path d="M100 14v16M100 30c-18 0-30 12-30 28 0 10 6 18 14 24v10h32V82c8-6 14-14 14-24 0-16-12-28-30-28z"/><path class="fl" d="M44 60H20M180 60h-24M52 28L36 18M148 28l16-10" stroke-dasharray="4 6"/>')],
  pl: ["#22d3ee", s2i('<path d="M6 30c4-4 8-4 12 0s8 4 12 0 8-4 12 0" /><path d="M6 38c4-4 8-4 12 0s8 4 12 0 8-4 12 0"/><path d="M16 24V10a4 4 0 0 1 8 0M30 24V10a4 4 0 0 1 8 0M16 16h22"/>'), s2s('<path d="M10 70c15-10 30-10 45 0s30 10 45 0 30-10 45 0 30 10 45 0"/><path class="fl" d="M10 92c15-10 30-10 45 0s30 10 45 0 30-10 45 0" stroke-dasharray="6 8"/><path d="M60 10v40M100 10v40M60 24h40"/>')],
  bt: ["#a78bfa", s2i('<rect x="8" y="14" width="30" height="20" rx="4" fill="currentColor" fill-opacity=".2"/><path d="M38 20h3v8h-3M25 18l-4 6h6l-4 6" stroke-width="2.5"/>'), s2s('<rect x="40" y="30" width="110" height="60" rx="10"/><path d="M150 50h12v20h-12"/><path class="fl" d="M56 60h70" stroke-dasharray="5 7"/><path d="M92 40l-10 20h14l-10 20"/>')],
  wa: ["#94a3b8", s2i('<path d="M31 10a9 9 0 0 0-9 12L9 35l4 4 13-13a9 9 0 0 0 12-9l-5 5-5-1-1-5z" fill="currentColor" fill-opacity=".2"/>'), s2s('<circle cx="100" cy="60" r="36"/><path d="M100 36v26l16 10"/><path class="fl" d="M30 60h20M150 60h20" stroke-dasharray="4 6"/>')],
  sp: ["#fbbf24", s2i('<circle cx="24" cy="24" r="8" fill="currentColor" fill-opacity=".25"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/>'), s2s('<path d="M10 110h180"/><path d="M20 100c30-70 90-70 130-10" stroke-dasharray="4 6" class="fl"/><circle cx="100" cy="36" r="14"/>')],
  ef: ["#818cf8", s2i('<path d="M26 6L12 26h10l-2 16 16-22H26z" fill="currentColor" fill-opacity=".2"/>'), s2s('<circle cx="100" cy="60" r="16"/><path class="fl" d="M84 60H30M116 60h54M100 44V14M100 76v30" stroke-dasharray="5 7"/><circle cx="24" cy="60" r="6"/><circle cx="176" cy="60" r="6"/>')],
  fh: ["#f97316", s2i('<rect x="9" y="7" width="30" height="34" rx="3" fill="currentColor" fill-opacity=".2"/><path d="M24 7v34M9 24h30"/>'), s2s('<rect x="40" y="16" width="70" height="88" rx="4"/><path d="M75 16v88M40 60h70"/><path class="fl" d="M130 104V50M130 50h6M130 62h6M130 74h6M130 86h6M146 104V50M146 50h6M146 62h6M146 74h6M146 86h6" stroke-dasharray="4 6"/>')],
  gs: ["#60a5fa", s2i('<path d="M17 6v9M31 6v9M12 15h24v8a12 12 0 0 1-24 0zM24 35v7" fill="none"/><path d="M12 15h24v8a12 12 0 0 1-24 0z" fill="currentColor" fill-opacity=".2"/>'), s2s('<rect x="50" y="14" width="80" height="94" rx="10"/><circle cx="90" cy="68" r="26"/><path class="fl" d="M72 68a18 18 0 0 1 36 0" stroke-dasharray="4 6"/><circle cx="68" cy="30" r="3"/><circle cx="80" cy="30" r="3"/>')],
  wx: ["#60a5fa", s2i('<path d="M14 36h19a8 8 0 0 0 1-16 11 11 0 0 0-21 3 7 7 0 0 0 1 13z" fill="currentColor" fill-opacity=".2"/><path d="M33 12v3M40 15l-2 2M42 22h-3" stroke-width="2.5"/>'), s2s('<path d="M30 80h90a22 22 0 0 0 4-43 34 34 0 0 0-64 8 18 18 0 0 0-30 35z"/><path class="fl" d="M150 90l-6 14M164 90l-6 14M178 90l-6 14" stroke-dasharray="4 6"/>')],
  sf: ["#f87171", s2i('<path d="M24 6l15 6v11c0 9-6 16-15 19-9-3-15-10-15-19V12z" fill="currentColor" fill-opacity=".2"/><path d="M17 24l5 5 9-10" stroke-width="2.5"/>'), s2s('<circle cx="100" cy="60" r="34"/><circle cx="100" cy="60" r="10"/><path class="fl" d="M60 60a40 40 0 0 1 8-24M140 60a40 40 0 0 0-8-24M48 60a52 52 0 0 1 12-34M152 60a52 52 0 0 0-12-34" stroke-dasharray="4 6"/>')],
  dt: ["#c084fc", s2i('<path d="M8 38V26M17 38V18M26 38V24M35 38V12" stroke-width="4"/><path d="M6 42h36" stroke-width="2.5"/>'), s2s('<path d="M10 108h180"/><path d="M24 108V70M54 108V50M84 108V82M114 108V40M144 108V64M174 108V90" stroke-width="10" opacity=".7"/><path class="fl" d="M10 30h180" stroke-dasharray="5 7"/>')],
  ab: ["#f472b6", s2i('<circle cx="24" cy="24" r="16" fill="currentColor" fill-opacity=".2"/><path d="M30 17a9 9 0 1 0 0 14M14 21h14M14 27h14" stroke-width="2.5"/>'), s2s('<rect x="40" y="20" width="90" height="84" rx="8"/><path d="M56 44h58M56 62h58M56 80h34"/><circle cx="160" cy="46" r="18"/><path class="fl" d="M160 36v20M154 42h12" stroke-dasharray="4 5"/>')],
  sr: ["#fb7185", s2i('<circle cx="24" cy="26" r="15" fill="currentColor" fill-opacity=".2"/><circle cx="24" cy="26" r="5"/><path d="M24 11V7M12 18l-3-2M36 18l3-2" stroke-width="2.5"/>'), s2s('<circle cx="80" cy="64" r="40"/><circle cx="80" cy="64" r="12"/><path class="fl" d="M140 90c10 0 14-10 24-10s14 10 24 10" stroke-dasharray="5 6"/><path d="M20 108h160"/>')],
};
const S2LOOK_DEF = ["#2dd4bf", s2i('<circle cx="24" cy="24" r="14" fill="currentColor" fill-opacity=".2"/><path d="M24 16v9l6 4"/>'), s2s('<circle cx="100" cy="60" r="36"/>')];
/* Startseite Neu (Next): Kopf, Kennzahlen-Reihe, Statuschip, Zeile. Farben nur aus den Theme-Variablen, dunkel und hell. */
const CSS_S2 = `
.s2kopf{margin-bottom:14px}
.s2hd{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.s2gr{min-width:0}.s2gr b{display:block;font-size:1.35rem;font-weight:700;color:var(--primary-text-color);overflow-wrap:anywhere}.s2gr small{color:var(--mut);font-size:.85rem}
button.s2st{border:0;background:none;padding:0;cursor:pointer;min-height:44px;display:inline-flex;align-items:center}
.s2chip{display:inline-flex;align-items:center;padding:6px 14px;border-radius:999px;font-size:.88rem;font-weight:600;border:1px solid var(--line);background:rgba(127,127,127,.08);color:var(--primary-text-color)}
.s2chip.z-ok{background:color-mix(in srgb,var(--green) 16%,transparent);border-color:color-mix(in srgb,var(--green) 45%,var(--line))}
.s2chip.z-hint{background:color-mix(in srgb,var(--amber) 16%,transparent);border-color:color-mix(in srgb,var(--amber) 50%,var(--line))}
.s2chip.z-warn{background:color-mix(in srgb,#f87171 18%,transparent);border-color:color-mix(in srgb,#f87171 55%,var(--line))}
.s2kr{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
.s2kz{display:flex;flex-direction:column;gap:2px;text-align:left;min-height:44px;padding:12px 14px;border-radius:16px;border:1px solid var(--line);background:var(--card);color:var(--primary-text-color);cursor:pointer;font:inherit;min-width:0}
.s2kz small{color:var(--mut);font-size:.78rem}.s2kz b{font-size:1.5rem;font-weight:700;line-height:1.15}.s2kz b i{font-style:normal;font-size:.85rem;font-weight:500;color:var(--mut);margin-left:4px}.s2kz em{font-style:normal;font-size:.78rem;color:var(--mut)}
.s2kz.g{border-color:color-mix(in srgb,var(--green) 45%,var(--line))}.s2kz.g b{color:var(--green)}.s2kz.a b{color:var(--amber)}.s2kz.b b{color:var(--slate)}
.s2kz:focus-visible,.s2r:focus-visible,button.s2st:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.card.s2c{border-radius:18px}.card.s2ev{padding:6px;margin-top:10px}
.s2r{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:8px 10px;border:0;border-radius:14px;background:none;color:var(--primary-text-color);font:inherit;text-align:left;cursor:pointer}
.s2ri{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:rgba(127,127,127,.12);flex:none}
.s2rx{flex:1;min-width:0}.s2rx b{display:block;overflow-wrap:anywhere}.s2rx small{color:var(--mut)}.s2rv{font-weight:700;white-space:nowrap}
@media (min-width:560px){.s2kr.n4,.s2kr.n3{grid-template-columns:repeat(4,minmax(0,1fr))}.s2kr.n3{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (min-width:900px){.mublks.s2{grid-template-columns:repeat(2,minmax(0,1fr))}.s2gr b{font-size:1.6rem}}
.s2tk{flex:0 0 auto;margin-bottom:10px}.s2tk .s2hd{margin-bottom:8px}.s2tk .s2gr b{font-size:1.5rem}.s2tk .s2kr{grid-template-columns:repeat(4,minmax(0,1fr))}.s2tk .s2kr.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.s2tk .s2kr.n2,.s2tk .s2kr.n1{grid-template-columns:repeat(2,minmax(0,1fr))}.s2tk .s2kz{min-height:64px}.s2tk button.s2st{min-height:48px}
.s2mu{padding:16px 18px}.s2mh{margin-bottom:8px}.s2mt{display:block;font-size:1.5rem;font-weight:700;line-height:1.2;overflow-wrap:anywhere}.s2ms{display:block;color:var(--mut);margin-top:4px}.s2ms.a{font-size:.88rem}.s2mu .muchips{margin-top:10px}.s2mu .mubtns{margin-top:14px}.s2mu .mubtn,.s2mu .mubtn2{min-height:44px}
.s2kz.stat{cursor:default}.s2mod{margin-bottom:14px}.s2mod .wwacts{margin-top:12px}.s2mod .wwa,.s2mod .wwacts .wwa{color:var(--primary-text-color);background:rgba(127,127,127,.1);border:1px solid var(--line);min-height:44px}.s2mod .wwa.on{background:color-mix(in srgb,var(--teal) 22%,transparent);border-color:var(--teal)}.s2mod .wwa[disabled]{opacity:.5}
.s2big{margin:2px 0 10px}.s2big b{font-size:2.4rem;font-weight:700;line-height:1.1;overflow-wrap:anywhere}.s2big b i{font-style:normal;font-size:1.05rem;font-weight:500;color:var(--mut);margin-left:6px}.s2big.sm b{font-size:1.5rem}.s2pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.s2pills span{padding:5px 12px;border-radius:999px;border:1px solid var(--line);background:rgba(127,127,127,.08);font-size:.82rem;color:var(--primary-text-color)}.s2pills .chip{color:var(--primary-text-color);background:rgba(127,127,127,.08);border:1px solid var(--line)}.s2pills b.pos{color:var(--green)}.s2pills b.neg{color:var(--amber)}.s2chip.z-mut{color:var(--mut)}
.s2lv .bigrow{display:flex;align-items:center;justify-content:space-between;gap:12px}.s2lv .bigrow .s2big{margin:2px 0 10px}.s2lv .bigrow{margin-bottom:10px}
.s2lv{position:relative;overflow:hidden;border-radius:18px;padding:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--ac) 20%,var(--card)),var(--card) 68%);border:1px solid color-mix(in srgb,var(--ac) 38%,var(--line))}
.s2lv>.s2hd,.s2lv>.bigrow,.s2lv>.s2kr,.s2lv>.s2pills,.s2lv>.wwacts,.s2lv>.s2acts,.s2lv>.s2mh,.s2lv>.s2mt,.s2lv>.s2ms,.s2lv>.s2efb,.s2lv>.grcs,.s2lv>.muchips,.s2lv>.mubtns{position:relative;z-index:1}.s2lv>.s2mh{display:flex;align-items:center;justify-content:space-between;gap:12px}.s2lv>.s2mh .ico{width:46px;height:46px}.s2lv>.s2mh .ico svg{width:26px;height:26px}
.s2lv .ico{display:grid;place-items:center;flex:0 0 auto;width:58px;height:58px;border-radius:50%;color:var(--ac);background:color-mix(in srgb,var(--ac) 16%,transparent);border:1px solid color-mix(in srgb,var(--ac) 45%,transparent);box-shadow:0 0 22px color-mix(in srgb,var(--ac) 30%,transparent);position:relative}
.s2lv .ico svg{width:34px;height:34px}.s2lv .s2hd .ico{width:46px;height:46px}.s2lv .s2hd .ico svg{width:26px;height:26px}
.s2lv .s2kz{background:color-mix(in srgb,var(--card) 88%,transparent)}
.s2lv .sz{position:absolute;z-index:0;top:12px;right:-6px;width:64%;max-width:340px;color:var(--ac);opacity:.16;pointer-events:none}
@media (min-width:560px){.s2lv .sz{right:84px;max-width:300px}.s2lv .ico{width:64px;height:64px}.s2lv .s2hd .ico{width:50px;height:50px}}
.s2lv .ico{animation:s2gl 3.2s ease-in-out infinite}
.s2lv .ico svg{animation:s2br 3.2s ease-in-out infinite}.s2lv .sz .fl{animation:s2fl 1.6s linear infinite}
.s2lv .s2chip.z-ok::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--green);margin-right:8px;animation:s2bl 3.2s ease-in-out infinite}
@keyframes s2gl{0%,100%{box-shadow:0 0 14px color-mix(in srgb,var(--ac) 22%,transparent);border-color:color-mix(in srgb,var(--ac) 35%,transparent)}50%{box-shadow:0 0 30px color-mix(in srgb,var(--ac) 48%,transparent);border-color:color-mix(in srgb,var(--ac) 65%,transparent)}}
@keyframes s2br{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}@keyframes s2fl{to{stroke-dashoffset:-24}}@keyframes s2bl{0%,100%{opacity:1}50%{opacity:.35}}
.s2lv .s2kr.n3 .s2kz:last-child{grid-column:1/-1}
@media (min-width:560px){.s2lv .s2kr.n3 .s2kz:last-child{grid-column:auto}}
.s2lv .s2btns{display:flex;flex-wrap:wrap;gap:8px}
@media (prefers-reduced-motion:reduce){.s2lv *{animation:none!important}}
.s2efb{margin:0 0 8px}.s2efb .efbar{max-width:none;height:10px}.s2efb .efleg{margin-top:6px;font-size:.78rem;font-weight:650}.s2mu.saiB{padding-top:34px;background:linear-gradient(180deg,color-mix(in srgb,#e05a6b 10%,var(--card)),var(--card) 60%);border-color:color-mix(in srgb,#e05a6b 30%,var(--line))}.s2mu .s2pills.first{margin:0 0 6px}.s2kopf.saiB{padding:30px 12px 12px;border-radius:18px;background:linear-gradient(180deg,color-mix(in srgb,#e05a6b 10%,transparent),transparent 60%);border:1px solid color-mix(in srgb,#e05a6b 30%,var(--line))}.s2pills.first{margin:0 0 10px}.s2kopf .chip.saiC,.s2mu .chip.saiC{background:rgba(127,127,127,.08);border:1px solid var(--line);color:var(--primary-text-color)}
/* Kopfleiste in Next: Plakette „NEXT | Version“ in eigener Zeile, Logo mit blauem Ring */
.brand div span:has(.nxb){display:flex;flex-wrap:wrap;align-items:center;gap:6px;white-space:normal;overflow:visible;text-overflow:clip;margin-top:5px}
/* n29: Kopfleiste geglättet – keine Trennlinie mehr, „nur Sponsor Max“ mit Trennpunkt, am Handy Plakette und Modulversion in einer Zeile */
.brand .nxm::before{content:"·";margin-right:6px}
@media (max-width:600px){.brand span:has(.nxb) .nxm,.brand span:has(.nxb) .tag{display:none}.brand div span:has(.nxb){margin-top:4px;gap:5px}}
/* n29: Hat das Modul einen Kopf mit Bild (Look J), steht der Name dort groß – die Kopfleiste zeigt dann nur „Modul …“ */
.brand b.nxkurz{display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:visible}.brand b.nxkurz .mvb{font-size:.7rem}
.brand:has(.nxb) .blogo{box-shadow:0 0 0 2px var(--slate),0 0 14px color-mix(in srgb,var(--slate) 35%,transparent)}
.brand .ver.nxb{order:-1;display:inline-flex;border-radius:8px;overflow:hidden;border:1px solid var(--slate);background:transparent;padding:0;margin:0;cursor:pointer;color:var(--primary-text-color)}
.brand .ver.nxb::before{content:none!important}
.brand .nxb .nxa{font-style:normal;font-size:.62rem;font-weight:800;letter-spacing:.8px;padding:3px 7px;background:var(--slate);color:#06222f}
.brand .nxb .nxv{font-style:normal;font-size:.68rem;font-weight:600;padding:3px 7px;color:var(--primary-text-color)}
.brand .ver.nxb:hover{text-decoration:none;border-color:var(--teal)}
.brand .nxm{font-size:.68rem;color:var(--mut);white-space:nowrap}
/* Look J: Bildstreifen oben mit gezeichneter Szene, darunter Titel, große Zahl in Modulfarbe, Kennzahlen */
.s2kopf.s2j,.s2mu.s2j{padding:0 0 14px;background:var(--card);border:2px solid var(--ac);border-radius:20px}
.s2j>.s2strip{position:relative;z-index:0;height:104px;overflow:hidden;margin:0 0 12px}
@media (min-width:560px){.s2j>.s2strip{height:140px}}
.s2strip .s2sc{display:block;width:100%;height:100%;transform-origin:60% 60%;animation:s2pan 24s ease-in-out infinite alternate}
@keyframes s2pan{from{transform:scale(1)}to{transform:scale(1.06)}}
.s2strip::after{content:"";position:absolute;inset:auto 0 0 0;height:26px;background:linear-gradient(0deg,rgba(0,0,0,.14),transparent);pointer-events:none}
.s2j>.s2hd,.s2j>.s2mh,.s2j>.bigrow,.s2j>.s2kr,.s2j>.s2pills,.s2j>.wwacts,.s2j>.s2acts,.s2j>.s2efb,.s2j>.grcs,.s2j>.s2mt,.s2j>.s2ms,.s2j>.muchips,.s2j>.mubtns{margin-left:14px;margin-right:14px}
.s2j>.s2hd{margin-bottom:6px;align-items:flex-start}.s2j>.s2mh{display:block}.s2j>.s2mh+.s2mt{margin-top:8px}.s2j>.s2mt,.s2j>.s2ms{display:block}
.s2j .s2big b,.s2j .s2mt{color:color-mix(in srgb,var(--ac) 76%,var(--primary-text-color))}
.s2j .s2kz{background:color-mix(in srgb,var(--ac) 7%,var(--card))}
.s2j .s2pills span{background:color-mix(in srgb,var(--ac) 14%,transparent);border-color:color-mix(in srgb,var(--ac) 55%,var(--line))}
.s2kopf.s2j.saiB,.s2mu.s2j.saiB{padding:0 0 14px;background:var(--card);border:2px solid var(--ac)}
/* Desktop: Bild links über die ganze Höhe, Inhalt rechts daneben */
@media (min-width:860px){.s2kopf.s2j,.s2mu.s2j{display:grid;grid-template-columns:minmax(300px,38%) minmax(0,1fr);grid-auto-rows:min-content;align-content:center;padding:0 0 16px;column-gap:0}
.s2j>.s2strip{grid-column:1;grid-row:1/span 14;height:auto;min-height:200px;margin:0 18px 0 0;align-self:stretch}
.s2j>*:not(.s2strip):not(.saiL):not(.saiS){grid-column:2;margin-left:0;margin-right:18px}
.s2j>.s2hd{margin-top:16px}.s2j>.s2mt{margin-top:16px}
.s2j>.s2kr{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}}
@media (prefers-reduced-motion:reduce){.s2strip .s2sc{animation:none}}
.s2pills span.m3pr{padding-bottom:12px}.s2pills span.m3pr .m3sc{padding:0;border:0;border-radius:2px;background:linear-gradient(90deg,#34d399,#fbbf24,#f87171)}
`;
