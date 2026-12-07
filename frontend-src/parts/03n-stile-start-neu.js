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
.s2mu.saiB{padding-top:34px;background:linear-gradient(180deg,color-mix(in srgb,#e05a6b 10%,var(--card)),var(--card) 60%);border-color:color-mix(in srgb,#e05a6b 30%,var(--line))}.s2mu .s2pills.first{margin:0 0 6px}.s2kopf.saiB{padding:30px 12px 12px;border-radius:18px;background:linear-gradient(180deg,color-mix(in srgb,#e05a6b 10%,transparent),transparent 60%);border:1px solid color-mix(in srgb,#e05a6b 30%,var(--line))}.s2pills.first{margin:0 0 10px}.s2kopf .chip.saiC,.s2mu .chip.saiC{background:rgba(127,127,127,.08);border:1px solid var(--line);color:var(--primary-text-color)}
/* Kopfleiste in Next: Plakette „NEXT | Version“ in eigener Zeile, Logo mit blauem Ring */
.brand div span:has(.nxb){display:flex;flex-wrap:wrap;align-items:center;gap:6px;white-space:normal;overflow:visible;text-overflow:clip;margin-top:6px;padding-top:6px;border-top:1px solid color-mix(in srgb,var(--teal) 22%,transparent)}
.brand:has(.nxb) .blogo{box-shadow:0 0 0 2px var(--slate),0 0 14px color-mix(in srgb,var(--slate) 35%,transparent)}
.brand .ver.nxb{order:-1;display:inline-flex;border-radius:8px;overflow:hidden;border:1px solid var(--slate);background:transparent;padding:0;margin:0;cursor:pointer;color:var(--primary-text-color)}
.brand .ver.nxb::before{content:none!important}
.brand .nxb .nxa{font-style:normal;font-size:.62rem;font-weight:800;letter-spacing:.8px;padding:3px 7px;background:var(--slate);color:#06222f}
.brand .nxb .nxv{font-style:normal;font-size:.68rem;font-weight:600;padding:3px 7px;color:var(--primary-text-color)}
.brand .ver.nxb:hover{text-decoration:none;border-color:var(--teal)}
.brand .nxm{font-size:.68rem;color:var(--mut);white-space:nowrap}
`;
