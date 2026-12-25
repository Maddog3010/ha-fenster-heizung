/* Modul 13 v0.5: Betriebsarten, Schalter „Steuerung“, Werte des Speichers. Farben nur aus den Tokens. */
const CSS_BATTERIE = `
.btst{display:flex;align-items:center;gap:14px}.btst>span{flex:1;min-width:0}.btst b{display:block;font:600 16px/1.3 var(--sw-schrift-familie);color:var(--sw-text)}.btst small{font:500 13px/1.4 var(--sw-schrift-familie);color:var(--sw-leise)}.btoh{margin-top:18px}.n2bt section.card+section.card{margin-top:16px}
.bta{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
.btm{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;min-height:68px;padding:11px 13px;border-radius:16px;border:1.5px solid var(--sw-linie2);background:var(--sw-flaeche2)}.btm i{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:13px;background:var(--sw-glas-scheibe)}.btm span{min-width:0}
.btm b{display:block;font:600 15px/1.3 var(--sw-schrift-familie);color:var(--sw-text)}.btm small{display:block;font:500 12.5px/1.35 var(--sw-schrift-familie);color:var(--sw-leise)}.btm.on{border-color:var(--sw-akzent);background:color-mix(in srgb,var(--sw-akzent) 18%,var(--sw-flaeche2))}.btm.on small{color:var(--sw-text)}
.btm:disabled{cursor:default}.btm:disabled:not(.on) i,.btm:disabled:not(.on) b{opacity:.65}.btm:focus-visible{outline:3px solid var(--sw-akzent);outline-offset:2px}
.btz{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0 26px}.btz .raz+.raz{border-top:0}
@media(max-width:620px){.btz .raz+.raz{border-top:1px solid var(--sw-linie)}}
`;
