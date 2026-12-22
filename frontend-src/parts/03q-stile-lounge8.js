/* Sponsor-Lounge 2.0 · Gestaltung nach Konzept (Fassung 4): Seitenleiste, Brotkrumen, Kachel-Seiten, Erfolge-Raster. Nur am Rechner (.lgdesk). */
const CSS_LG8 = `
.lgw.lgdesk{max-width:1320px}
.lgshell{display:grid;grid-template-columns:236px minmax(0,1fr);gap:16px;align-items:start}
.lgside{position:sticky;top:8px;background:var(--card);border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:14px}
.lgacc{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:12px;border-radius:14px;color:inherit;font:inherit;cursor:pointer;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:linear-gradient(120deg,color-mix(in srgb,var(--c) 16%,transparent),transparent 80%)}
.lgaci{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:2px solid var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.lgacc .n{min-width:0}.lgacc .n b{display:block;font-size:1rem}.lgacc .n small{display:block;font-size:.7rem;color:var(--mut);line-height:1.35}
.lgsg h5{margin:0 0 4px;padding:0 10px;font-size:.6rem;letter-spacing:1.8px;text-transform:uppercase;color:var(--mut);font-weight:700}
.lgsb{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;margin:1px 0;border-radius:12px;border:1px solid transparent;background:none;color:inherit;font:inherit;font-size:.88rem;cursor:pointer;text-align:left;position:relative}
.lgsb b{font-weight:600;flex:1;min-width:0}.lgsb:hover{background:color-mix(in srgb,var(--mut) 10%,transparent)}
.lgsb.sel{background:color-mix(in srgb,#2dd4bf 14%,transparent);border-color:color-mix(in srgb,#2dd4bf 60%,transparent)}
.lgsb.mx.sel{background:color-mix(in srgb,#fbbf24 14%,transparent);border-color:color-mix(in srgb,#fbbf24 60%,transparent)}
.lgsb .sdot{position:static;margin-left:auto;flex:none;background:transparent;border:1px solid #fbbf24;color:var(--t-gelb,#fbbf24)}
.lgmain{min-width:0;display:flex;flex-direction:column;gap:12px}
.lgcr{font-size:.74rem;color:var(--mut)}.lgcr b{color:inherit;font-weight:600}.lgcr .lnk{font-size:inherit}
.lgph{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.lgph h2{margin:0;font-size:1.45rem}
.lgphi{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:2px solid #fbbf24;background:color-mix(in srgb,#fbbf24 12%,transparent)}
.lgphr{margin-left:auto}
.lgchs{display:flex;gap:6px;flex-wrap:wrap}
.lgch{border-radius:999px;border:1px solid var(--line);background:var(--card);padding:5px 13px;font:inherit;font-size:.78rem;color:inherit;cursor:pointer;white-space:nowrap}
.lgch:hover{border-color:#2dd4bf}.lgch.sel{background:#2dd4bf;color:#06201c;border-color:#2dd4bf;font-weight:700}
.lgh8{position:relative;border-radius:20px;overflow:hidden;min-height:200px;border:1px solid color-mix(in srgb,#f472b6 40%,transparent);background:#0b1220}
.lgh8.mx{border-color:color-mix(in srgb,#fbbf24 45%,transparent)}
.lgh8s{position:absolute;inset:0}.lgh8s svg{width:100%;height:100%;display:block}
.lgh8t{position:relative;max-width:48%;padding:22px 26px;display:flex;flex-direction:column;gap:7px;color:#f8fafc}
.lgh8t .lghi{font-size:.8rem;font-weight:700;color:var(--t-gelb,#fbbf24);letter-spacing:.4px}.lgh8:not(.mx) .lghi{color:var(--t-rosa,#f472b6)}
.lgh8t h2{margin:0;font-size:1.75rem;line-height:1.15}.lgh8t p{margin:0;color:#cbd5e1;font-size:.82rem}
.lgh8t .btn2{background:rgba(15,23,42,.65);color:#f8fafc;border-color:rgba(255,255,255,.25)}.lgh8t .btn2.lgpk{background:#fbbf24;color:#1a1200;border-color:#fbbf24}.lgh8:not(.mx) .btn2.lgpk{background:#f472b6;color:#2a0617;border-color:#f472b6}
.lgr3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:stretch}.lgr3>.lgt{margin:0}
.lgr3.e{grid-template-columns:1.35fr 1fr 1fr}.lgr3.w{grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}.lgr3.w:empty{display:none}
.lgqh{display:flex;justify-content:space-between;align-items:baseline;margin-top:4px}.lgqh h4{margin:0;font-size:.7rem;letter-spacing:1.4px;text-transform:uppercase;color:var(--mut)}.lgqh .lnk{font-size:.78rem}
.lgnk{display:flex;flex-direction:column;gap:10px}.lgnk .r{display:flex;align-items:center;gap:10px;min-width:0}.lgnk .r .n{flex:1;min-width:0}.lgnk .r .n b{display:block;font-size:.86rem}.lgnk .r .n small{display:block;font-size:.72rem;color:var(--mut)}.lgnk .lgtag{flex:none}
.lgxgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.lgsw .lgtag,.lgxk .lgtag,.lgnk .lgtag{position:static;flex:none}.lgxg{margin:6px 0 0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;font-size:.66rem;letter-spacing:1.6px;text-transform:uppercase;color:var(--t-rosa,#f472b6);font-weight:700}.lgxg.mx{color:var(--t-gelb,#fbbf24)}
.lgxk{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:14px;padding:10px 12px;border:1px solid var(--line);min-width:0}
.lgxk.lock{opacity:.6}
.lgxm{display:flex;align-items:center;gap:11px;flex:1;min-width:0;background:none;border:0;color:inherit;font:inherit;text-align:left;padding:0;cursor:pointer}span.lgxm{cursor:default}
.lgxi{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:color-mix(in srgb,var(--mut) 12%,transparent);border:1px solid color-mix(in srgb,var(--mut) 28%,transparent)}
.lgxm .n{min-width:0}.lgxm .n b{display:block;font-size:.86rem;line-height:1.25}.lgxm .n small{display:block;font-size:.72rem;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lgdot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#64748b;margin-right:6px;vertical-align:1px}.lgdot.on{background:#34d399}.lgdot.wait{background:#fbbf24}.lgdot.lock{background:#475569}
.lgxk .sw{flex:none}.lgxm .lgtag{margin-left:4px}
.lgfine{display:block;margin-top:2px}
.lgrk{display:flex;align-items:center;gap:16px}.lgrki{flex:none;cursor:pointer}.lgrk .n{flex:1;min-width:0}.lgrk .n b{display:block;font-size:1.35rem;line-height:1.2}.lgrk .n small{display:block}
.lgrkr{display:flex;justify-content:space-between;gap:8px;font-size:.72rem;color:var(--mut)}
.lgch8 b{display:block;font-size:1.02rem;margin-bottom:4px}
.lgzr{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;color:inherit;font:inherit;text-align:left;padding:6px 0;cursor:pointer}.lgzr b{font-size:.86rem}
.lgfg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.lgfr{display:flex;align-items:center;gap:10px;background:none;border:0;color:inherit;font:inherit;text-align:left;padding:0;cursor:pointer;min-width:0}.lgfr .n{flex:1;min-width:0}.lgfr .n b{display:block;font-size:.86rem}.lgfr small{font-size:.72rem;color:var(--mut)}
.lgpg8{display:flex;flex-direction:column;gap:10px}.lgkat .lgch{font-size:.76rem}.lgkat .lgch.sel{background:#fbbf24;border-color:#fbbf24;color:#1a1200}
.lgplg{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.lgpl{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 8px;color:inherit;font:inherit;cursor:pointer;min-width:0}
.lgpl:hover{border-color:#fbbf24}.lgpl b{font-size:.8rem;line-height:1.2}.lgpl small{font-size:.7rem;color:var(--mut)}.lgpl.off{opacity:.62}
.lgpl .lgpips{margin-top:2px}
.lgmr{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px;align-items:start}.lgmrr{display:flex;flex-direction:column;gap:12px}.lgmrl>.lgt,.lgmrr>.lgt{margin:0}
.lgwr{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line)}.lgwr:first-of-type{border-top:0}.lgwr .n{flex:1;min-width:0}.lgwr .n b{display:block;font-size:.9rem}.lgwr .n small{font-size:.72rem;color:var(--mut)}
.lgwv{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:50px;height:50px;border-radius:12px;border:1px solid var(--line);background:color-mix(in srgb,var(--mut) 10%,transparent);color:inherit;font:inherit;cursor:pointer;line-height:1.1}
.lgwv i{font-style:normal;font-size:.6rem;color:var(--mut)}.lgwv b{font-size:1rem}.lgwv.on{border-color:#a78bfa;background:color-mix(in srgb,#a78bfa 22%,transparent)}.lgwv.on i{color:var(--t-lila,#a78bfa)}.lgwv:disabled{cursor:default;opacity:.8}
.lgst{flex:none;font-style:normal;font-size:.62rem;font-weight:700;letter-spacing:.8px;padding:3px 8px;border-radius:999px;border:1px solid var(--line);color:var(--mut)}.lgst.arbeit{color:var(--t-blau,#38bdf8);border-color:#38bdf866}.lgst.geplant{color:var(--t-gelb,#fbbf24);border-color:#fbbf2466}.lgst.umgesetzt{color:var(--t-gruen,#34d399);border-color:#34d39966}.lgst.offen{color:var(--t-lila,#a78bfa);border-color:#a78bfa66}
.lgwk{padding:3px 0 3px 10px;margin:6px 0;border-left:3px solid var(--b,#2dd4bf)}.lgwk b{display:block;font-size:.88rem}.lgwk small{font-size:.72rem;color:var(--mut)}
.lgkk .r{display:flex;align-items:center;gap:12px}.lgkk .n{flex:1;min-width:0}.lgkk .n b{display:block}.lgkk .n small{display:block;font-size:.74rem;color:var(--mut)}
.lgmr .lgtag{position:static;margin-left:6px}
.lgdesk .lgpg[data-pg="konto"],.lgdesk .lgpg[data-pg="look"]{display:block;column-count:2;column-gap:12px}
.lgdesk .lgpg[data-pg="konto"]>*,.lgdesk .lgpg[data-pg="look"]>*{break-inside:avoid;margin:0 0 12px}
.lgdesk .lgpg[data-pg="konto"]>.lgcr,.lgdesk .lgpg[data-pg="konto"]>.lgph,.lgdesk .lgpg[data-pg="look"]>.lgcr,.lgdesk .lgpg[data-pg="look"]>.lgph{column-span:all}
@media(max-width:1100px){.lgshell{grid-template-columns:200px minmax(0,1fr)}.lgxgrid,.lgfg,.lgr3{grid-template-columns:repeat(2,minmax(0,1fr))}.lgr3.e{grid-template-columns:1fr 1fr}.lgh8t{max-width:70%}}
.lgheute{margin-left:auto;padding:5px 12px;border:1px solid #fbbf2466;border-radius:999px;color:var(--t-gelb,#fbbf24);font-size:.78rem}.lgheute b{font-weight:800}
.mxdesk{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:start}.mxdesk>div{min-width:0}.mxdesk .lg2,.mxdesk .lg3,.mxdesk .mqrow{display:block;margin:0}.mxdesk .lgt{margin:0}
.mxd-w,.mxd-r,.mxd-q{grid-column:1/-1}.mxd-r{display:grid!important;grid-template-columns:repeat(2,1fr);gap:12px}.mxd-q:empty{display:none}.mxd-q .mqrow{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(max-width:1100px){.mxdesk{grid-template-columns:1fr 1fr}.mxd-c{grid-column:1/-1}}
.lgpv{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:14px;background:#0b1220;border:1px solid var(--line);margin:6px 0 8px}.lgpvl{display:flex;flex-direction:column;gap:2px}.lgpvl b{font-size:.62rem;letter-spacing:.14em;color:#e6fffb}.lgpvl i{font-style:normal;font-weight:800;font-size:1.05rem;color:#fff}.lgpvr{display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:#0008;border:1px solid #fbbf2455}.lgpvr em{font-style:normal;font-weight:700;font-size:.82rem;color:#fff}
.lgsws{display:flex;gap:10px;flex-wrap:wrap}.lgsw{display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;color:var(--tx);font:inherit;font-size:.78rem;cursor:pointer;padding:0}.lgsw i{display:block;width:70px;height:44px;border-radius:10px;border:2px solid var(--line);background:#0b1220}.lgsw.sel i{border-color:#2dd4bf;box-shadow:0 0 0 2px #2dd4bf55}.lgsw.lock{opacity:.55}.lgsw:disabled{cursor:default}
.lgcks{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.lgck{display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;color:var(--tx);font:inherit;font-size:.78rem;cursor:pointer;padding:0}.lgck b{display:block;width:100%;padding:12px 0;border-radius:10px;background:#05080f;border:2px solid var(--line);font-size:1.15rem;text-align:center;color:#fff}.lgck.sel b{border-color:#2dd4bf}
.lgcols{display:grid;grid-template-columns:3fr 2fr;gap:12px;align-items:start}.lgcols>div{min-width:0}.lgcols .lg2{display:block}.lgcols .lgt{margin-top:0}.lgcols .lgtlc{border-left:2px solid #fbbf2455;padding-left:12px}.lgnar{max-width:860px}
.lgmup{display:flex;align-items:center;gap:12px;margin-bottom:12px}.lgmup .n{flex:1;display:flex;flex-direction:column}.lgmuster{opacity:.6;pointer-events:none;filter:saturate(.8)}.lgbars{display:flex;gap:14px;align-items:flex-end;height:110px}.lgbars span{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.72rem;color:var(--mut)}.lgbars i{display:block;width:34px;border-radius:5px}
.lgdesk .lgbg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
@media(max-width:1100px){.lgcols{grid-template-columns:1fr}}
.lgmuster .mxprop{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.lgmuster .mxprop .n{flex:1;display:flex;flex-direction:column}.lgmuster .mxprop .n b{font-size:.92rem}.lgmuster .mxprop .n small{color:var(--mut)}
.lgrgl{list-style:none;margin:6px 0;padding:0;display:flex;flex-direction:column;gap:4px}
.lgrgl li{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:12px;background:color-mix(in srgb,var(--c) 7%,transparent)}
.lgrgl li.me{outline:1px solid var(--c);background:color-mix(in srgb,var(--c) 16%,transparent)}
.lgrgl .pl{min-width:1.6em;text-align:center;color:var(--c)}.lgrgl .nm{flex:1;display:flex;flex-direction:column;min-width:0;overflow:hidden;text-overflow:ellipsis}.lgrgl .nm small{color:var(--mut)}.lgrgl .pt{font-variant-numeric:tabular-nums;font-weight:600}
.lgrgme{display:flex;flex-direction:column;gap:2px;margin:6px 0}.lgrgme span{display:flex;flex-direction:column}
.lgrgp{max-height:240px;overflow:auto;font-size:.72rem;background:color-mix(in srgb,var(--c,#22d3ee) 8%,transparent);padding:8px;border-radius:10px}
.lgpop label input{display:block;width:100%;margin-top:4px;padding:10px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit}
.lgrgseg{display:flex;gap:6px;margin:2px 0 10px;flex-wrap:wrap}.lgrgseg button{border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-weight:600;border-radius:999px;padding:6px 12px;cursor:pointer}.lgrgseg button.on{background:var(--c);border-color:var(--c);color:#06222a}
.lgrgpod{display:flex;align-items:flex-end;justify-content:center;gap:8px;height:72px;margin:6px 0 8px}.lgrgpod i{width:58px;border-radius:9px 9px 3px 3px;border:1.5px dashed var(--line);display:flex;justify-content:center;padding-top:5px;font-style:normal;font-weight:700;color:var(--mut)}.lgrgpod .a{height:72px}.lgrgpod .b{height:54px}.lgrgpod .c{height:40px}
.lgrgbig{text-align:center;font-weight:700}.lgrgsub{text-align:center;color:var(--mut);font-size:.82rem;margin-top:2px}
.lgrgup{color:var(--t-gruen,#34d399);font-weight:700;font-size:.8rem}.lgrgdn{color:var(--t-rot,#f87171);font-weight:700;font-size:.8rem}.lgrgnu{font-style:normal;font-size:.68rem;font-weight:800;background:#fbbf24;color:#3b2a00;border-radius:999px;padding:1px 7px;margin-left:4px}
.lgrggap{display:flex;align-items:center;gap:8px;margin-top:4px;color:var(--mut);font-size:.8rem}.lgrgbar{flex:1;height:6px;border-radius:4px;background:var(--line);overflow:hidden}.lgrgbar i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#fbbf24)}
/* n69 · Rätsel-Bereich auf der Erfolge-Seite */
.lgnwb{display:flex;flex-direction:column;gap:10px}
.lgnwc{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);gap:12px;align-items:start}.lgnwc>.lgt{margin:0}
.lgn .lgnwc{grid-template-columns:minmax(0,1fr)}
.lgnw,.lgnwz{border:1px solid color-mix(in srgb,var(--c,#818cf8) 55%,transparent)}
.lgnwg{display:block;width:100%;height:auto;margin:4px 0 2px}
.lgnwl{font-size:.74rem;color:var(--mut);margin-top:6px}
.lgnwin{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0 4px}
.lgnwi{width:38px;height:44px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-weight:800;font-size:1.2rem;text-align:center;padding:0}.lgnwi:focus{outline:none;border-color:#818cf8}
.lgnwin .btn2{margin-left:6px}
.lgnwcap{display:block;font-size:.76rem;color:var(--mut);line-height:1.4;margin-top:4px}
.lgnwr{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--line)}.lgnwr:first-of-type{border-top:0}
.lgnwr b{display:block;font-size:.84rem}.lgnwr small{display:block;font-size:.7rem;color:var(--mut)}.lgnwr em{font-style:normal;font-weight:700;color:var(--t-lila,#818cf8);white-space:nowrap;font-size:.82rem}.lgnwr em.ok{color:var(--t-gruen,#34d399)}
.lgnwdone{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 14px;font-size:.88rem}.lgnwdone b{font-weight:700}
.lgnwdots{display:block;width:100%;max-width:240px;height:auto;margin:2px 0 4px}
/* n70 · Wetter › Mond */
.wxmond .wxmrow{display:flex;align-items:center;gap:14px;margin:6px 0 10px}.wxmond .wxmrow b{display:block;font-size:1.05rem}.wxmond .wxmrow small{display:block;color:var(--mut)}
.wxml{font-size:.78rem;color:var(--mut)}.wxml b{color:inherit;font-size:.9rem}
.wxmdig{display:flex;align-items:center;gap:6px;margin:6px 0 4px}.wxmdig span{display:grid;place-items:center;width:38px;height:44px;border-radius:10px;border:1px solid #818cf8;font-weight:800;font-size:1.25rem}.wxmdig small{color:var(--mut);margin-left:6px;font-size:.74rem}
.wxmcap{display:block;font-size:.74rem;color:var(--mut);line-height:1.4;margin-top:4px}
.lgfund{display:grid;gap:8px;margin:0 0 12px}.lgfd{background:linear-gradient(135deg,rgba(129,140,248,.14),rgba(45,212,191,.08));border:1px solid rgba(129,140,248,.5);border-radius:14px;padding:10px 14px;display:grid;gap:3px}
.lgfd small{font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;color:var(--t-lila,#818cf8);font-weight:700}.lgfd span{font-size:.9rem;line-height:1.5}
.lgfl{display:flex;gap:10px;min-height:2.2rem;align-items:center}.lgfl b{font-size:1.5rem;letter-spacing:.2em;opacity:0;animation:lgflk 3s infinite both}
@keyframes lgflk{0%{opacity:0}2%,30%{opacity:1}34%,100%{opacity:0}}
.lgfp{width:100%;max-width:340px}.lgfd .lgrin{margin-top:6px;display:flex;gap:8px;flex-wrap:wrap}
`;
