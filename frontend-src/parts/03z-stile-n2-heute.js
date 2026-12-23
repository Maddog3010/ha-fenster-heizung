/* next2 N3.2: Startseite „Heute“ 2.0 am Desktop – zwei Spalten, Begrüßung mit Lage-Satz, Karten nach Entwurf */
const CSS_N2H = `
.n2h{display:grid;grid-template-columns:minmax(0,1fr) 390px;gap:18px;align-items:start;margin-top:4px}
.n2h>.l,.n2h>.r{display:flex;flex-direction:column;gap:18px;min-width:0}
@media(max-width:1180px){.n2h{grid-template-columns:minmax(0,1fr) 320px}}
:host([n2start]) #main .wrap{max-width:1500px}
:host([n2mod]) #main .wrap{max-width:1400px}
:host([n2schmal]) #main .bar .kdsz,:host([n2schmal]) #main .bar nav.mrf{display:none}
:host([n2schmal]) #main .bar{min-height:0;height:auto;padding:10px 12px;border-radius:0 0 18px 18px;background:var(--sw-flaeche1,#111827);border-bottom:1px solid var(--sw-linie,#1f2937)}
:host([n2schmal]) #main .bar .brand .mrsub{display:none}
/* N6.7c: Titel als Knopf – die Fläche liegt über dem ganzen Titel, der Pfeil steht rechts davon */
:host([n2schmal]) #main .bar .brand{position:relative}
.n2mwb{all:unset;box-sizing:border-box;cursor:pointer;flex:none;width:24px;height:24px;margin-left:-6px;display:grid;place-items:center;border-radius:8px;color:var(--teal);background:color-mix(in srgb,var(--teal) 16%,transparent)}
:host([n2schmal]) #main .bar .brand b{font-size:1rem}
.n2mwb::after{content:"";position:absolute;inset:-8px 0 -8px 48px}
.sheet.n2mw h4{margin:14px 2px 8px;font:700 .68rem Roboto,Arial;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
.n2mws{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:10px;height:44px;padding:0 14px;border-radius:14px;background:color-mix(in srgb,var(--primary-text-color) 6%,transparent);border:1px solid var(--line);color:var(--mut);font-size:.92rem}
.n2mwg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@media(min-width:560px){.n2mwg{grid-template-columns:repeat(6,minmax(0,1fr))}}
.n2mwk{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:84px;padding:10px 4px 8px;border-radius:16px;text-align:center;font:600 .7rem/1.2 Roboto,Arial;color:var(--primary-text-color);background:color-mix(in srgb,var(--c) 9%,transparent);border:1px solid color-mix(in srgb,var(--c) 24%,transparent)}
.n2mwk span{max-width:100%;overflow-wrap:anywhere;hyphens:auto}
.n2mwk.on{border:2px solid var(--c);background:color-mix(in srgb,var(--c) 22%,transparent)}
.n2mwk>i{position:absolute;top:8px;right:8px;width:9px;height:9px;border-radius:50%}
.n2edf{position:fixed;left:0;right:0;bottom:0;z-index:19;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:var(--sw-flaeche1,var(--card));border-top:1px solid var(--sw-linie2,var(--line));box-shadow:0 -10px 30px rgba(0,0,0,.35);font-weight:600}
.n2edf .btn2{flex:none;min-width:130px;min-height:44px}
#main:has(>.n2edf)>.wrap{padding-bottom:calc(100px + env(safe-area-inset-bottom,0px))}
.n2nav{position:fixed;left:10px;right:10px;bottom:calc(8px + env(safe-area-inset-bottom,0px) * .6);z-index:20;display:flex;gap:2px;padding:5px;border-radius:24px;background:color-mix(in srgb,var(--sw-blatt,var(--card)) 82%,transparent);border:1px solid var(--sw-glas-rand,var(--line));box-shadow:0 10px 30px rgba(10,16,30,.28),inset 0 1px 0 var(--sw-glas-glanz,transparent);-webkit-backdrop-filter:var(--sw-glas-filter,none);backdrop-filter:var(--sw-glas-filter,none)}
.n2nav button{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;min-width:0;height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:19px;color:var(--sw-leise,var(--mut));-webkit-tap-highlight-color:transparent}
.n2nav b{font:600 11.5px/1.1 var(--sw-schrift-familie,Roboto)}.n2nav button.on{color:var(--sw-text,inherit);background:var(--sw-glas-taste,var(--sw-flaeche2));box-shadow:0 2px 8px var(--sw-glas-schatten,transparent),inset 0 1px 0 var(--sw-glas-taste-kante,transparent)}.n2nav button.on b{font-weight:700}
.n2nav button:focus-visible{outline:2px solid var(--sw-akzent);outline-offset:-2px}:host([glas=dicht]) .n2nav{background:var(--sw-blatt)}
:host([n2nav]) #main>.wrap{padding-bottom:calc(92px + env(safe-area-inset-bottom,0px))}:host([n2nav]) #main .bar .mrmo{display:none}:host([n2nav]){--sw-unten:calc(86px + env(safe-area-inset-bottom,0px))}:host([n2nav]) :is(.stsave,.stpage .sheet .foot2){bottom:calc(80px + env(safe-area-inset-bottom,0px))}:host([n2nav]) .festale{bottom:calc(140px + env(safe-area-inset-bottom,0px))}:host([n2nav]) .gaside[data-edit="1"]{z-index:22}:host([n2nav]) .toast{bottom:calc(86px + env(safe-area-inset-bottom,0px))}:host([n2nav]) #main .bar .brand .mrsub{display:none}
:host([n2nav]) #main .bar nav.mrf,:host([n2nav]) #main .bar .kdsz{display:none}:host([n2nav]) #main .bar{min-height:0;height:auto;padding:10px 12px}
.n2mwk[aria-pressed]>i{display:none}.n2mwh{display:flex;align-items:center;justify-content:space-between;gap:10px}.n2mwh button{all:unset;cursor:pointer;color:var(--teal);font-weight:650;font-size:.86rem;padding:10px 4px}.n2mwk[aria-pressed=true]{border:2px solid var(--c)}.n2mwk[aria-pressed]::after{content:"☆";position:absolute;top:4px;right:8px;font-size:15px;color:var(--mut)}.n2mwk[aria-pressed=true]::after{content:"★";color:var(--sw-sonne,#fbbf24)}
.n2mwk em{position:absolute;top:6px;right:8px;min-width:18px;height:18px;border-radius:9px;background:#ffb020;color:#1f1300;font:700 11px/18px Roboto}
.n2hero{position:relative;overflow:hidden;border-radius:22px;padding:22px 26px;display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:18px;align-items:center;
  background:radial-gradient(120% 140% at 85% 0%,rgba(251,191,36,.22),transparent 55%),linear-gradient(135deg,#132235,#0f1a26 60%,#0f1720);border:1px solid var(--sw-linie,rgba(255,255,255,.08))}
:host([hell]) .n2hero{background:radial-gradient(120% 140% at 85% 0%,rgba(251,191,36,.25),transparent 55%),linear-gradient(135deg,#eef6ff,#f8fafc)}
.n2hero h1{margin:6px 0 0;font:700 30px/1.15 var(--sw-schrift-familie,inherit);letter-spacing:-.02em}
.n2hero p{margin:10px 0 0;font:500 15.5px/1.55 var(--sw-schrift-familie,inherit);color:var(--sw-leise,#c7d2e0);max-width:640px}
.n2hero p b{color:var(--sw-sonne,#fbbf24)}
.n2hero .ch{display:flex;flex-wrap:wrap;gap:8px}
.n2hero .ch .c{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:999px;font:600 12.5px var(--sw-schrift-familie,inherit);
  color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);border:1px solid color-mix(in srgb,var(--c) 40%,transparent)}
.n2hero .ch .c i{width:8px;height:8px;border-radius:50%;background:var(--c)}
.n2hero .sz{width:250px;height:150px;border-radius:16px;overflow:hidden;justify-self:end}
.n2hero .sz>svg{width:100%;height:100%;display:block}
.n2kz{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.n2kz sw-kennzahl{cursor:pointer}
.n2kz sw-kennzahl{--zc:var(--sw-fuell-akzent)}.n2kz sw-kennzahl[art=sonne]{--zc:var(--sw-fuell-sonne)}.n2kz sw-kennzahl[art=gut]{--zc:var(--sw-fuell-gut)}.n2kz sw-kennzahl[art=info]{--zc:var(--sw-fuell-info)}.n2kz sw-kennzahl[art=warnung]{--zc:var(--sw-fuell-warnung)}.n2kz .hzksp{width:100%;height:30px;display:block}
.n2k{padding:16px 18px}
.n2k h2{display:flex;align-items:center;gap:8px;margin:0 0 10px;font:700 11px/1 var(--sw-schrift-familie,inherit);letter-spacing:.12em;text-transform:uppercase;color:var(--sw-leise,#8b98ab)}
.n2k h2 .rt{margin-left:auto;display:flex;gap:6px;letter-spacing:0;text-transform:none}
.n2k h2 .rt button{all:unset;cursor:pointer;font:600 12px var(--sw-schrift-familie,inherit);padding:4px 10px;border-radius:8px;border:1px solid var(--sw-linie2,rgba(255,255,255,.12));color:var(--sw-leise)}
.n2k h2 .rt button.on{color:var(--sw-text);background:var(--sw-flaeche2)}
.n2pl{display:flex;flex-direction:column}
.n2pr{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:96px 30px minmax(0,1fr);gap:12px;align-items:center;padding:8px 6px;border-radius:10px}
.n2pr:hover{background:var(--sw-flaeche2,rgba(255,255,255,.04))}
.n2pr time{font:650 13px var(--sw-schrift-familie,inherit);color:var(--sw-leise);font-variant-numeric:tabular-nums}
.n2pr .s{display:grid;place-items:center}.n2pr .s svg{width:26px;height:26px}
.n2pr b{display:block;font:600 14px/1.3 var(--sw-schrift-familie,inherit)}
.n2pr small{display:block;font:500 12px/1.35 var(--sw-schrift-familie,inherit);color:var(--sw-leise)}
.n2pr.w b{color:var(--sw-schlecht,#f87171)}
.n2pr.jetzt time{color:var(--sw-akzent,#2dd4bf)}
.n2two{display:grid;grid-template-columns:1fr 1fr;gap:18px}
@media(max-width:1180px){.n2two{grid-template-columns:1fr}}
.n2rm{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:grid;grid-template-columns:28px minmax(0,1fr) auto;row-gap:2px;gap:10px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--sw-linie,rgba(255,255,255,.06))}
.n2rm:last-of-type{border-bottom:0}.n2rmalle{display:block;padding:11px 4px 2px;text-align:left}
.n2rm b{font:600 14px var(--sw-schrift-familie,inherit);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.n2rm .t{font:700 16px var(--sw-schrift-familie,inherit);font-variant-numeric:tabular-nums}
.n2rm small{font:500 12px var(--sw-schrift-familie,inherit);color:var(--c,var(--sw-leise));text-align:right;min-width:92px}
.n2qa{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.n2qa button{all:unset;box-sizing:border-box;cursor:pointer;background:var(--sw-flaeche2,rgba(255,255,255,.04));border:1px solid var(--sw-linie,rgba(255,255,255,.08));border-radius:14px;
  padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;font:600 12px/1.25 var(--sw-schrift-familie,inherit);text-align:center;min-height:84px;justify-content:center}
.n2qa button:hover{border-color:var(--sw-akzent,#2dd4bf)}
.n2qa button svg{width:30px;height:30px}
.n2wo{display:flex;align-items:flex-end;gap:10px;height:110px;padding:6px 2px 0}
.n2wo div{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end}
.n2wo i{display:block;width:100%;max-width:34px;border-radius:7px 7px 3px 3px;background:var(--sw-sonne,#fbbf24);min-height:3px}
.n2wo div.h i{background:var(--sw-akzent,#2dd4bf)}
.n2wo span{font:600 11px var(--sw-schrift-familie,inherit);color:var(--sw-leise)}
.n2wf{display:flex;justify-content:space-between;margin-top:10px;font:500 12.5px var(--sw-schrift-familie,inherit);color:var(--sw-leise)}
.n2wf b{color:var(--sw-text);font-weight:700}
.n2leer{padding:10px 4px;color:var(--sw-leise,#8b98ab);font:500 13px/1.5 var(--sw-schrift-familie,inherit)}
.n2ed{display:flex;align-items:center;gap:6px;margin:-4px 0 10px;padding:6px 8px;border-radius:10px;background:color-mix(in srgb,var(--sw-akzent,#2dd4bf) 10%,transparent);border:1px dashed var(--sw-akzent,#2dd4bf);font:600 12px var(--sw-schrift-familie,inherit)}
.n2ed b{flex:1}
.n2ed button{all:unset;cursor:pointer;min-width:28px;height:26px;display:grid;place-items:center;border-radius:7px;background:var(--sw-flaeche2);font:700 13px var(--sw-schrift-familie,inherit);padding:0 6px}
.n2aus{opacity:.45}
.n2rm>span:first-child{grid-row:1/3}.n2rm .t{justify-self:end}.n2rm b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.n2rm small{grid-column:2/4;justify-self:start;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.n2h .r .hzz{flex-wrap:wrap}.n2h .r .hzzbs{width:100%;justify-content:flex-end}
.n2h.n2s{grid-template-columns:minmax(0,1fr);gap:14px}
.n2s .n2two{grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:700px){
.n2hero{grid-template-columns:minmax(0,1fr);padding:16px 16px 18px;border-radius:18px}
.n2hero .sz{display:none}
.n2hero h1{font-size:24px}
.n2hero p{font-size:14px}
.n2kz{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.n2s .n2two{grid-template-columns:1fr}
.n2qa{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;margin:0 -16px;padding:2px 16px 6px;scrollbar-width:none}
.n2qa::-webkit-scrollbar{display:none}
.n2qa>button{flex:0 0 112px;scroll-snap-align:start}
.n2k{padding:14px 14px 10px}
}
/* N4.3 Hausfluss in der Schablone: alte Fluss-Teile in Karten */
.n2ef .efx{max-width:none;margin:0;gap:12px}
.n2ef .nnbx{margin-top:0;height:100%;box-sizing:border-box;background:var(--sw-flaeche1,#111827);border-color:var(--sw-linie,#1f2937)}
.n2ef .nntip{display:none}
.n2efk{display:flex;gap:8px;align-items:center}
/* H3.2 Einstellungen-Blatt: Desktop von rechts, Handy von unten; Kopf und Fuß bleiben stehen */
.ov.n2blatt{background:rgba(0,0,0,.3);backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.sheet.n2blatt{top:0;bottom:0;right:0;left:auto;transform:none;width:min(600px,100vw);max-height:none;border-radius:22px 0 0 22px;border:0;border-left:1px solid var(--line);padding:0 20px;box-shadow:-18px 0 50px rgba(0,0,0,.45);animation:n2blR .22s ease-out;display:flex;flex-direction:column}.sheet.n2blatt>*{flex:none}
.sheet.n2blatt>.sh{position:sticky;top:0;z-index:3;margin:0 -20px 12px;padding:16px 20px 12px;background:var(--card);border-bottom:1px solid var(--line)}
.sheet.n2blatt>.sh{flex-wrap:wrap}.sheet.n2blatt>.sh>.seg{margin:12px 0 0;flex:1 1 100%;order:9;width:100%}.sheet.n2blatt>.sh>.seg button{flex:1;white-space:nowrap}
.sheet.n2blatt>.foot2{position:sticky;bottom:0;z-index:3;margin:auto -20px 0;padding:12px 20px calc(14px + env(safe-area-inset-bottom,0px));background:var(--card);border-top:1px solid var(--line)}
@keyframes n2blR{from{transform:translateX(48px);opacity:.3}}
@keyframes n2blU{from{transform:translateY(48px);opacity:.3}}
@media(max-width:640px){.sheet.n2blatt{top:auto;left:0;right:0;width:auto;max-height:92vh;border-radius:22px 22px 0 0;border-left:0;border-top:1px solid var(--line);box-shadow:0 -14px 40px rgba(0,0,0,.45);animation-name:n2blU;padding:0 16px}.sheet.n2blatt>.sh{margin:0 -16px 10px;padding:14px 16px 10px}.sheet.n2blatt>.sh>.seg{overflow-x:auto;flex-wrap:nowrap}.sheet.n2blatt>.foot2{margin:12px -16px 0;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px))}}
@media(prefers-reduced-motion:reduce){.sheet.n2blatt{animation:none}}
/* N4.4a Fenster & Heizung in der Schablone */
.n2fh .n2fhr>.grp:first-child,.n2fh .n2fhr>section:first-child{margin-top:0}
.n2fh .n2fhk>.card{margin:0}
.n2fhcs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
.n2fhc{all:unset;cursor:pointer;font-size:12.5px;font-weight:600;padding:5px 10px;border-radius:99px;border:1px solid var(--line);color:var(--mut)}
.n2fhc.on{color:var(--primary-text-color);border-color:var(--teal);background:color-mix(in srgb,var(--teal) 14%,transparent)}
.n2fhc:focus-visible{outline:2px solid var(--teal)}
.n2fhp{position:relative;height:38px;border-radius:10px;overflow:hidden;background:var(--sw-flaeche2,#1f2937)}
.n2fhp i{position:absolute;top:0;bottom:0;display:flex;align-items:center;justify-content:center;border-right:1px solid rgba(0,0,0,.25)}
.n2fhp i b{font-size:12px;color:#0b1220;font-weight:800;white-space:nowrap;overflow:hidden}
.n2fhp em{position:absolute;top:-2px;bottom:-2px;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.4)}
.n2fhs{display:flex;justify-content:space-between;font-size:11px;color:var(--mut);margin:4px 0 8px}
.n2fhl{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px}
.n2fhl time{color:var(--mut);font-variant-numeric:tabular-nums}

.n2fhbz{font-size:13px;color:var(--mut,#94a3b8);margin-bottom:10px}.n2fhbz b{color:var(--tx,#e5edf7);font-size:20px}
.n2fhbd{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;height:110px;align-items:end}
.n2fhb{display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;gap:4px}
.n2fhbs{display:flex;flex-direction:column;justify-content:flex-end;width:100%;max-width:34px;flex:1;border-radius:6px;overflow:hidden;background:rgba(148,163,184,.1)}
.n2fhbs i{display:block;width:100%}.n2fhbs .pv,.n2fhlg .pv{background:#facc15}.n2fhbs .ne,.n2fhlg .ne{background:#f87171}
.n2fhb em{font-style:normal;font-size:10.5px;color:var(--mut,#94a3b8)}
.n2fhlg{display:flex;gap:14px;font-size:11.5px;color:var(--mut,#94a3b8);margin:8px 0 6px}.n2fhlg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px}
.n2fhz{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid rgba(148,163,184,.14);font-size:13px}
.n2fhzn{display:flex;align-items:center;gap:8px;font-weight:600}.n2fhzn i{width:9px;height:9px;border-radius:50%}
.n2fhe{display:grid;gap:12px}
.n2fhmg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.n2fhm{display:flex;flex-direction:column;gap:3px;padding:11px 13px;border-radius:12px;background:rgba(148,163,184,.08);border-left:3px solid var(--a)}
.n2fhm b{font-size:13px}.n2fhmv{font-size:18px;font-weight:700}.n2fhm em{font-style:normal;font-size:11.5px;color:var(--a)}

.n2ev .n2evc{display:flex;flex-direction:column;gap:10px}.n2ev .n2evc svg{width:100%;height:auto;max-height:150px}
.n2ev .evtabs{margin:0}.n2ev .n2evk>.card{margin:0}
.n2ev>[slot=steuerung]{min-width:0;max-width:100%}.n2ev>[slot=steuerung] .evtabs{max-width:100%}
@media(max-width:700px){.n2ev>[slot=steuerung]{width:calc(100vw - 32px);max-width:calc(100vw - 32px);overflow:hidden}.n2ev>[slot=steuerung] .evtabs{overflow-x:auto}}
.n2ww .n2wwk>.card{margin:0}.n2ww .n2wwa .wwacts{display:grid;grid-template-columns:1fr;gap:8px;margin-top:10px}.n2ww .wwc{margin:0}

.n2wx .n2wxk>.card,.n2wx .n2wxk>.wxbar{margin:0}.n2wx .n2wxk .wxcols{grid-template-columns:minmax(0,1fr)}.n2wx>.card{margin:0}
.n2wx [slot=seite] .wxmap img,.n2wx [slot=seite] img{max-width:100%;height:auto}
.n2tf .n2tfk>.card{margin:0}.n2tf .n2tfk .wxcols{grid-template-columns:minmax(0,1fr)}.n2tf>.card{margin:0}.n2tf .tfband,.n2tf .tfckc,.n2tf .tfwkc{max-width:100%}
.n2tf .n2tfk.breit{grid-column:1/-1}.n2tf .n2tfk.breit .tfdev{grid-template-columns:40px minmax(0,1fr) auto auto;align-items:center}.n2tf .n2tfk.breit .tfdev .tfdw{grid-column:auto;text-align:right}.n2tf .n2tfk.breit .tfdev .tfbadge{grid-column:auto;justify-self:end}
@media(max-width:700px){.n2tf .n2tfk.breit .tfdev{grid-template-columns:36px minmax(0,1fr);align-items:start}.n2tf .n2tfk.breit .tfdev .tfdw{grid-column:2;text-align:left}.n2tf .n2tfk.breit .tfdev .tfbadge{grid-column:2;justify-self:start}}
.n2sp .n2spk>.card{margin:0}.n2sp>.spx{min-width:0}.n2sp .spch{max-width:100%}.n2sp .sprec{display:none}.n2sp [slot=seite] .sprb{width:100%;justify-content:flex-start}
.n2gr .n2grk>.card{margin:0}.n2gr .n2grk{min-width:0}.n2gr .grv{max-width:100%}.n2gr .grv svg{max-height:70vh}.n2gr .n2grk .grio,.n2gr .n2grk .grly{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
.n2gr .n2grst{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.n2gr .n2grst .sffl{display:inline-flex;gap:6px}.n2gr .n2grst .sffl button{border:1px solid color-mix(in srgb,var(--primary-text-color) 16%,transparent);background:var(--card);color:var(--primary-text-color);border-radius:999px;padding:8px 16px;font:inherit;font-weight:650;cursor:pointer}.n2gr .n2grst .sffl button.on{border-color:var(--teal);color:var(--teal);box-shadow:inset 0 0 0 1px var(--teal)}

.n2bt .n2btk{display:grid;gap:12px;min-width:0}.n2bt .n2btk>.card{margin:0}.n2bt .gamain{min-width:0}
.n2ab .n2abk{min-width:0}.n2ab .n2abk>.card{margin:0}.n2ab .n2abst{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.n2ab .abpg{margin-top:12px}.n2ab .abtabs{overflow-x:auto}.n2ab .abfoot{margin-top:4px}

.n2sf .n2sfk,.n2wa .n2wak{min-width:0;display:grid;gap:12px}.n2sf .sfv9{min-width:0}.n2wa .wtk{display:none}.n2wa .n2wak>div{min-width:0}

.n2kp .n2kpk{min-width:0;display:grid;gap:12px}.n2kp .n2kpk>.card{margin:0}.n2kp .gatabs,.n2bt .gatabs,.n2wa .gatabs{max-width:100%;overflow-x:auto;scrollbar-width:none}.n2kp .gamain,.n2kp .gast{min-width:0}

.n2ga .n2gak,.n2mu .n2muk,.n2li .n2lik{min-width:0;display:grid;gap:12px}.n2ga .n2gak>.gagrid,.n2mu .n2muk>.card,.n2li .n2lik>.card{margin:0}.n2ga .gamain,.n2ga .gaside,.n2li .gatabs{min-width:0;max-width:100%}.n2li .gatabs,.n2mu .gatabs{overflow-x:auto;scrollbar-width:none}.n2mu .n2muk>.banner,.n2li .n2lik>.banner{margin:0}
.n2li .n2lis{display:flex;gap:6px;flex-wrap:wrap}.n2li .n2lis .l3pill{font:inherit;border:1px solid var(--divider-color,#8883);background:none;color:inherit;border-radius:999px;padding:6px 12px;display:inline-flex;gap:6px;align-items:center;cursor:pointer}.n2li .n2lis .l3pill.sel{background:var(--primary-color);color:#fff;border-color:transparent}
.n2li .l3tiles{display:none}
.n2ad .n2adk{min-width:0;display:grid;gap:12px}.n2ad .n2adk>.card,.n2ad .n2adk>.stleg{margin:0}.n2ad .n2adst{display:flex;gap:6px;flex-wrap:wrap;min-width:0}.n2ad .n2adst .seg{max-width:100%;overflow-x:auto;scrollbar-width:none}
.n2so .n2sok{min-width:0}.n2so .n2sok>.sxw{padding:0;margin:0;max-width:none}.n2so .n2sok>.sxw>.card:first-child{margin-top:0}
.stlv.l2{background:color-mix(in srgb,#818cf8 16%,transparent);color:var(--t-lila,#a5b4fc)}
.n2hw{display:flex;align-items:center;gap:12px;padding:10px 12px;margin:6px 0;border:1px dashed var(--line,rgba(127,127,127,.35));border-radius:14px;background:rgba(45,212,191,.06)}
.n2hw .sxi{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:rgba(45,212,191,.16);color:var(--t-teal,#2dd4bf)}
.n2hwt{flex:1;min-width:0;display:flex;flex-direction:column}.n2hwt small{opacity:.65}
.n2hwv{font-style:normal;font-weight:600;white-space:nowrap}
.n2hw .lnk{flex:none;white-space:nowrap}
@media(max-width:560px){.n2hw{display:grid;grid-template-columns:32px 1fr auto;align-items:start}.n2hwt{grid-column:2}.n2hwv{grid-column:3;white-space:normal;text-align:right}.n2hw .lnk{grid-column:2/4;justify-self:start;margin:0;padding:0}}
.n2sv{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 2px;padding:8px 10px;border-radius:12px;border:1px solid rgba(45,212,191,.35);background:rgba(45,212,191,.08)}
.n2sv.zwei{border-color:rgba(96,165,250,.45);background:rgba(96,165,250,.08)}.n2sv.pruefen{border-color:rgba(251,191,36,.45);background:rgba(251,191,36,.08)}
.n2svb{flex:none;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:3px 8px;border-radius:999px;background:rgba(45,212,191,.2);color:var(--t-teal,#2dd4bf)}
.n2sv.zwei .n2svb{background:rgba(96,165,250,.2);color:var(--t-blau,#60a5fa)}.n2sv.pruefen .n2svb{background:rgba(251,191,36,.2);color:var(--t-gelb,#fbbf24)}
.n2svt{flex:1;min-width:140px;display:flex;flex-direction:column}.n2svt small{opacity:.65}
.n2sv .btn2{flex:none;width:auto}
.n2svk{margin:0 0 8px;padding:7px 10px;border-radius:10px;font-size:.88rem;background:rgba(45,212,191,.1);color:var(--t-teal,#2dd4bf)}
.n2svk.zwei{background:rgba(96,165,250,.1);color:var(--t-blau,#60a5fa)}.n2svk.pruefen{background:rgba(251,191,36,.1);color:var(--t-gelb,#fbbf24)}
.n2svw{display:flex;gap:8px;flex-wrap:wrap;flex:1 1 100%}.n2svw .btn2{flex:1 1 140px}
.n2flow{display:block;width:100%;max-width:420px;margin:4px auto 8px;overflow:visible}
.n2fn circle{fill:rgba(255,255,255,.04);stroke:var(--c);stroke-width:2;transition:all .4s}
.n2fn.off circle{stroke-dasharray:4 4;opacity:.4}.n2fn.off text{opacity:.55}
.n2fn text{fill:currentColor;text-anchor:middle;font-size:11px}.n2fl1{font-weight:600}.n2fl2{font-size:12px;font-weight:700}.n2fl3{font-size:9px}
.n2fn.neu{animation:n2pop .6s ease-out}@keyframes n2pop{from{opacity:0;transform:scale(.6);transform-box:fill-box;transform-origin:center}to{opacity:1;transform:scale(1)}}
.n2fp{stroke:var(--c);stroke-width:3;stroke-linecap:round;opacity:.15}.n2fp.on{opacity:.9;stroke-dasharray:3 7;animation:n2fl 1s linear infinite}.n2fp.on.rv{animation-direction:reverse}
@keyframes n2fl{to{stroke-dashoffset:-10}}
.n2esk{margin:0 0 6px;padding:7px 10px;border-radius:10px;font-size:.9rem;background:rgba(45,212,191,.1);color:var(--t-teal,#2dd4bf)}.n2esk.wait{background:rgba(251,191,36,.1);color:var(--t-gelb,#fbbf24)}
.n2esm{display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid rgba(127,127,127,.18)}.n2esn{flex:1;display:flex;flex-direction:column}.n2esn small{opacity:.65}
.n2esm.wait .n2esn small{color:var(--t-gelb,#fbbf24);opacity:1}
@media(prefers-reduced-motion:reduce){.n2fp.on,.n2fn.neu{animation:none}}

.n2wzs{margin:6px 0 8px;padding:8px 12px;border-radius:12px;background:var(--n2-card,rgba(127,127,127,.12));font-size:13px}
.n2wzpr{margin:4px 0 8px;display:inline-block}
#n2wzlive .n2esk{margin:8px 0 12px}

/* next2 N7: Heute entschieden, Warum?, Verlauf */
.n2pez{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:grid;grid-template-columns:44px 40px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 0;color:var(--sw-text)}
.n2pez+.n2pez{border-top:1px solid var(--sw-linie)}.n2pez time{font:600 13px var(--sw-schrift-familie);color:var(--sw-leise);font-variant-numeric:tabular-nums}
.n2pez .s{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--f) 15%,var(--sw-flaeche2))}
.n2pez .x{min-width:0}.n2pez b{display:block;font:600 14.5px/1.3 var(--sw-schrift-familie);overflow-wrap:anywhere}.n2pez small{display:block;font:500 12.5px/1.35 var(--sw-schrift-familie);color:var(--sw-leise);overflow-wrap:anywhere}
.n2pez em{font:600 13px var(--sw-schrift-familie);color:var(--sw-akzent);white-space:nowrap}.n2pez:hover em{text-decoration:underline}
.n2pez.weg b{text-decoration:line-through;color:var(--sw-leise)}
.n2pel.eng .n2pez{grid-template-columns:38px 34px minmax(0,1fr) auto;gap:9px}.n2pel.eng .s{width:34px;height:34px;border-radius:10px}.n2pel.eng .s svg{width:22px;height:22px}
.n2peb h4{font:700 10.5px var(--sw-schrift-familie);letter-spacing:.12em;text-transform:uppercase;color:var(--sw-leise);margin:18px 2px 8px}
.n2pes{margin:0;font:500 15.5px/1.5 var(--sw-schrift-familie);color:var(--sw-text)}.n2pez0{display:block;margin:0 0 10px}
.n2peg{border:1px solid var(--sw-linie);border-radius:16px;background:var(--sw-flaeche2);padding:2px 14px}
.n2per{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:11px;align-items:center;padding:11px 0}.n2per.o{grid-template-columns:minmax(0,1fr) auto}.n2per+.n2per{border-top:1px solid var(--sw-linie)}
.n2per i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:800 12px Roboto,Arial,sans-serif;font-style:normal;color:#06281f;background:var(--sw-gut)}.n2per i.nein{background:var(--sw-warnung);color:#2a1503}.n2per i.info{background:var(--sw-linie2);color:var(--sw-text)}
.n2per b{display:block;font:600 14px/1.3 var(--sw-schrift-familie)}.n2per small{font:500 12.5px/1.3 var(--sw-schrift-familie);color:var(--sw-leise)}.n2per em{font:700 14.5px var(--sw-schrift-familie);font-style:normal;text-align:right}
.n2peh{display:flex;gap:10px;margin-top:14px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--sw-info) 12%,var(--sw-flaeche2));font:500 13px/1.45 var(--sw-schrift-familie);color:var(--sw-text)}.n2peh>b{color:var(--sw-info)}
.n2peh.rot{background:color-mix(in srgb,var(--sw-schlecht) 14%,var(--sw-flaeche2))}.n2peh.rot>b{color:var(--sw-schlecht)}.n2peh.warn{background:color-mix(in srgb,var(--sw-warnung) 16%,var(--sw-flaeche2))}.n2peh.warn>b{color:var(--sw-warnung)}.n2peh .n2pek{display:block;margin-top:10px}
.n2pef{padding:14px 18px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--sw-linie2)}.n2pekn{display:flex;gap:10px}
.n2pek{all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-height:46px;border-radius:12px;border:1px solid var(--sw-linie2);background:var(--sw-flaeche2);color:var(--sw-text);font:600 14px var(--sw-schrift-familie);display:grid;place-items:center;padding:0 12px;text-align:center}
.n2pek.h{background:var(--sw-akzent);border-color:var(--sw-akzent);color:var(--sw-auf-akzent)}.n2pek:disabled{opacity:.6;cursor:default}
.n2pea{display:grid;gap:8px;margin-bottom:10px}.n2pea button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 14px;display:flex;align-items:center;border-radius:12px;background:var(--sw-flaeche2);border:1px solid var(--sw-linie);font:600 14px var(--sw-schrift-familie);color:var(--sw-text)}
.n2pec{display:flex;gap:7px;flex-wrap:wrap;margin:2px 0 6px}.n2pec button{all:unset;box-sizing:border-box;cursor:pointer;min-height:36px;display:flex;align-items:center;padding:0 14px;border-radius:99px;border:1px solid var(--sw-linie2);font:600 13px var(--sw-schrift-familie);color:var(--sw-leise)}.n2pec .on{background:var(--sw-akzent);color:var(--sw-auf-akzent);border-color:var(--sw-akzent)}
.n2pet>summary{cursor:pointer;list-style:none;padding:14px 16px;border-radius:16px;background:var(--sw-flaeche1);border:1px solid var(--sw-linie);font:600 14.5px var(--sw-schrift-familie);color:var(--sw-text)}.n2pet>summary::-webkit-details-marker{display:none}.n2pet>summary::after{content:"▾";float:right;color:var(--sw-leise);margin-top:-18px}.n2pet[open]>summary::after{content:"▴"}.n2pet>summary small{display:block;font:500 12.5px/1.35 var(--sw-schrift-familie);color:var(--sw-leise)}.n2pet .evwhy{margin-top:10px}
/* next2 N8: Sätze, Fühler, Haus-Profile */
.n2sav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:2px 0 14px}.n2sav>button{all:unset;box-sizing:border-box;cursor:pointer;border:1px solid var(--sw-linie2);border-radius:14px;padding:12px 8px;text-align:center;background:var(--sw-flaeche2);color:var(--sw-text)}
.n2sav>.on{border:2px solid var(--sw-akzent);background:color-mix(in srgb,var(--sw-akzent) 14%,var(--sw-flaeche2));padding:11px 7px}.n2sav svg{display:block;margin:0 auto 5px}.n2sav b{display:block;font:600 14px/1.25 var(--sw-schrift-familie)}.n2sav small{display:block;font:500 12px/1.3 var(--sw-schrift-familie);color:var(--sw-leise);margin-top:2px}
.n2sat{border:1px solid var(--sw-linie);border-radius:16px;background:var(--sw-flaeche2);padding:8px 16px;font:500 15.5px/2.15 var(--sw-schrift-familie);color:var(--sw-text)}.n2sat p{margin:0;padding:3px 0}.n2sat p:not(:first-child){border-top:1px solid var(--sw-linie)}.n2sat p>small{display:block;font:600 12px/1.3 var(--sw-schrift-familie);color:var(--sw-leise);padding-top:6px}.n2sat p>b{font-weight:600}
.n2sau{all:unset;box-sizing:border-box;cursor:pointer;font-weight:700;line-height:1.35;color:var(--sw-akzent);background:color-mix(in srgb,var(--sw-akzent) 14%,transparent);border-radius:9px;padding:4px 9px;max-width:100%;overflow-wrap:anywhere}.n2sau:hover,.n2sau.auf{background:color-mix(in srgb,var(--sw-akzent) 26%,transparent)}.n2sau.neu{color:var(--sw-warnung);background:color-mix(in srgb,var(--sw-warnung) 16%,transparent)}
:host([hell]) .n2sau{color:var(--t-teal,#0f766e)}:host([hell]) .n2sau.neu{color:#9a3412}
.n2satat{all:unset;box-sizing:border-box;cursor:pointer;min-width:30px;height:30px;line-height:28px;text-align:center;margin-left:6px;padding:0 9px;border:1px solid var(--sw-linie2);border-radius:9px;font:600 13px/28px var(--sw-schrift-familie);color:var(--sw-leise)}
.n2sae{display:flex;gap:8px;padding:4px 0 12px;align-items:center;line-height:1.3}.n2sae.w{flex-wrap:wrap}.n2sae button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 14px;display:flex;align-items:center;border-radius:12px;border:1px solid var(--sw-linie2);background:var(--sw-flaeche1);font:600 14px/1.3 var(--sw-schrift-familie)}.n2sae button.on{background:var(--sw-akzent);border-color:var(--sw-akzent);color:var(--sw-auf-akzent)}.n2sae button:disabled{opacity:.4;cursor:default}
.n2sae.z>button{width:52px;justify-content:center;font-size:22px;padding:0}.n2sae label{display:flex;align-items:center;gap:6px;font:600 15px var(--sw-schrift-familie)}.n2sae input,.n2saq,.n2pfs input,.n2pfs select,.n2per select{box-sizing:border-box;min-height:44px;border-radius:12px;border:1px solid var(--sw-linie2);background:var(--sw-flaeche1);color:var(--sw-text);font:600 16px var(--sw-schrift-familie);padding:0 12px;color-scheme:dark light}.n2sae input[type=number]{width:92px;text-align:center}.n2saq{width:100%;margin-bottom:12px}
.n2sar{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:11px;align-items:center;min-height:52px;padding:8px 0;color:var(--sw-text)}.n2sar+.n2sar{border-top:1px solid var(--sw-linie)}.n2sar i{width:22px;height:22px;border-radius:7px;border:2px solid var(--sw-linie2);display:grid;place-items:center;font:800 13px Roboto,Arial,sans-serif;font-style:normal}.n2sar[aria-checked=true] i,.n2sar.on i{background:var(--sw-akzent);border-color:var(--sw-akzent);color:var(--sw-auf-akzent)}.n2sar b{display:block;font:600 14px/1.3 var(--sw-schrift-familie);overflow-wrap:anywhere}.n2sar small{font:500 12.5px/1.35 var(--sw-schrift-familie);color:var(--sw-leise);overflow-wrap:anywhere}.n2sar em{font:600 13px var(--sw-schrift-familie);font-style:normal}
.n2sak{padding:12px 14px}.n2sak svg{display:block;width:100%}.n2sak .f{fill:rgba(251,146,60,.16)}.n2sak .n{fill:none;stroke:#fb923c;stroke-width:3;stroke-linejoin:round}.n2sak .a{fill:none;stroke:#7dd3fc;stroke-width:2;stroke-dasharray:6 4}:host([hell]) .n2sak .a{stroke:#0369a1}.n2sak text{font:500 11px Roboto,Arial,sans-serif;fill:var(--sw-leise)}.n2sak p{margin:8px 0 0;font:500 13.5px/1.45 var(--sw-schrift-familie)}
.n2sal{display:flex;gap:16px;font:500 12.5px var(--sw-schrift-familie);color:var(--sw-leise);margin-top:4px}.n2sal span{display:flex;align-items:center;gap:6px}.n2sal i{width:18px;height:3px;border-radius:2px;background:#fb923c}.n2sal i.a{background:repeating-linear-gradient(90deg,#7dd3fc 0 5px,transparent 5px 8px)}
.n2saf{display:flex;gap:10px;align-items:center}.n2saf .lnk{flex:none;margin-right:auto;min-height:44px}.n2saf .n2pek{flex:0 1 auto;min-width:104px;padding:0 16px}
.n2sakf{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;border:1px solid var(--sw-linie2);border-radius:16px;padding:12px 14px;margin-bottom:10px;background:var(--sw-flaeche2);color:var(--sw-text)}.n2sakf.on{border:2px solid var(--sw-akzent);padding:11px 13px}.n2sakf .o{display:flex;justify-content:space-between;gap:12px;font:600 14.5px/1.3 var(--sw-schrift-familie)}.n2sakf .o b{font-weight:600;overflow-wrap:anywhere}.n2sakf .o b:last-child{white-space:nowrap}.n2sakf>small{font:500 12px var(--sw-schrift-familie);color:var(--sw-leise);overflow-wrap:anywhere}.n2sakf .v{display:block;margin:6px 0}.n2sakf .v svg{width:100%;height:34px}.n2sakf .v .l{fill:none;stroke:var(--sw-akzent);stroke-width:1.8;vector-effect:non-scaling-stroke}.n2sakf .v .a{fill:color-mix(in srgb,var(--sw-akzent) 14%,transparent)}.n2sakf .v .d{display:none}
.n2sakf .c{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.n2sakf .c span{padding:4px 10px;border-radius:99px;font:600 12px var(--sw-schrift-familie)}.n2sakf .ja{color:var(--sw-gut);background:color-mix(in srgb,var(--sw-gut) 14%,transparent)}.n2sakf .no{color:var(--sw-warnung);background:color-mix(in srgb,var(--sw-warnung) 15%,transparent)}:host([hell]) .n2sakf .ja{color:#047857}:host([hell]) .n2sakf .no{color:#9a3412}.n2saaf{display:flex;justify-content:space-between;gap:12px;padding:4px 2px}
.n2pfk{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.n2pfk>button{padding:16px 10px}.n2pfk>.on{padding:15px 9px}.n2pfk i{display:inline-block;margin-top:9px;padding:4px 10px;border-radius:99px;font:600 12px var(--sw-schrift-familie);font-style:normal;color:var(--sw-gut);background:color-mix(in srgb,var(--sw-gut) 14%,transparent)}:host([hell]) .n2pfk i{color:#047857}@media(max-width:760px){.n2pfk{grid-template-columns:1fr 1fr}}
.n2pfq{display:grid;grid-template-columns:32px 130px minmax(0,1fr);gap:12px;align-items:center;padding:10px 0;font:500 14px/1.4 var(--sw-schrift-familie)}.n2pfq+.n2pfq{border-top:1px solid var(--sw-linie)}.n2pfq b{font-weight:600}@media(max-width:560px){.n2pfq{grid-template-columns:32px minmax(0,1fr);gap:0 12px}.n2pfq span:first-child{grid-row:1/3}.n2pfq span:last-child{grid-column:2;color:var(--sw-leise)}}
.n2pfi{padding:4px 16px 16px}.n2pfz{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px}.n2pfs{display:grid;gap:5px;flex:1 1 180px;font:600 12.5px var(--sw-schrift-familie);color:var(--sw-leise)}.n2per select{font-size:14px;max-width:180px}.n2hero .ch button.c{font-family:inherit;cursor:pointer}.stcard .n2per b{font-size:14.5px}
/* N7: Reiter vom E-Auto am Handy – vier gleich breite Felder, Symbol über Text */
@media(max-width:640px){.n2ev [slot=steuerung]{width:100%}.n2ev .evtabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;margin:0;overflow:visible}
.n2ev .evtabs button{flex-direction:column;justify-content:center;gap:3px;min-height:52px;padding:7px 2px;border-radius:14px;font-size:.76rem}}

/* next2 N6.3 Barrierefreiheit: im hellen Thema Texte in Akzentfarben dunkler (4,5 : 1) */
:host([hell]) .lnk,:host([hell]) .wxmsrc a,:host([hell]) span>a,:host([hell]) .stlv.l1,:host([hell]) .pn{color:var(--t-teal,#0f766e)!important}
:host([hell]) .wxts{color:color-mix(in srgb,var(--tc) 55%,#000)}
:host([hell]) .sxc.wa{color:var(--t-gelb,#b45309)!important}
:host([hell]) .mvb{color:#1d4ed8!important}
/* sichtbarer Fokus für die Tastatur auf allen Bedienelementen */
:host :is(button,a,input,select,textarea,summary,[tabindex],[role="button"]):focus-visible{outline:2px solid var(--teal,#2dd4bf)!important;outline-offset:2px}
:host([hell]) :is(button,a,input,select,textarea,summary,[tabindex],[role="button"]):focus-visible{outline-color:#0f766e!important}
`;
