/* Modul 16 · Eigene Prognose: Einstellungen (Anlagen-Karten) */
const CSS_SPO = `
.spown{margin-top:6px}.spoc{padding:12px;margin:8px 0}.spoh{display:flex;gap:8px;align-items:center;margin-bottom:10px}.spoh .otxt{font-weight:700;flex:1;min-width:0}
.spog{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}.spof{display:flex;flex-direction:column;gap:4px;font-size:.78rem;color:var(--mut);min-width:0}
.spof .onum input{width:100%;min-width:0}.spof .osel{width:100%}.spogeo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;margin:4px 0 6px}
.spov{margin-top:10px;font-size:.8rem;color:var(--mut)}.spov b{color:var(--teal)}
.spoadd{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:4px;padding:11px;border-radius:12px;border:1.5px dashed color-mix(in srgb,var(--teal) 60%,var(--line));background:transparent;color:var(--teal);font:inherit;font-weight:700;cursor:pointer}
.spface{border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:8px;background:color-mix(in srgb,var(--teal) 4%,transparent)}.spfh{display:flex;justify-content:space-between;align-items:center;min-height:22px;margin-bottom:6px}.spfh b{font-size:.84rem}
.spog3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}.spog3 .spof:last-child{grid-column:1/-1}
.spoadd.sm2{padding:8px;font-size:.84rem;margin:2px 0 10px;flex-wrap:wrap}.spoadd.sm2 small{width:100%;text-align:center;font-weight:400;color:var(--mut);font-size:.74rem}
@media (min-width:620px){.spog3{grid-template-columns:repeat(3,minmax(0,1fr))}.spog3 .spof:last-child{grid-column:auto}}
`;
