import { LitElement, css, html, nothing, svg, type PropertyValues } from "lit";
import { define } from "../define";
import { fuellung, fokus, melde, type Art } from "./gemeinsam";

export interface Reihe { name: string; art: Art; werte: (number | null)[] }

/** „Schöne“ Obergrenze für die Achse: 1, 2, 2,5, 5 × 10^n */
export function schoenesMax(x: number): number {
  if (!(x > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
const zahl = (v: number, d: number) => v.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: d });

/**
 * Diagramm Linie oder Balken (auch gestapelt), zum Antippen: Spalte antippen oder mit Pfeiltasten wählen → Werte im Fenster.
 * Ereignis „sw-auswahl“ {index}. Escape hebt die Auswahl auf.
 * <sw-diagramm typ="balken" gestapelt einheit="kWh" .beschriftungen=${[…]} .reihen=${[{name:"Sonne",art:"sonne",werte:[…]}]}></sw-diagramm>
 */
export class SwDiagramm extends LitElement {
  static properties = {
    typ: { type: String }, beschriftungen: { type: Array }, reihen: { type: Array }, gestapelt: { type: Boolean }, einheit: { type: String },
    hoehe: { type: Number }, dezimal: { type: Number }, auswahl: { type: Number }, titel: { type: String }, _b: { state: true },
  };
  declare typ: "linie" | "balken"; declare beschriftungen: string[]; declare reihen: Reihe[]; declare gestapelt: boolean; declare einheit: string;
  declare hoehe: number; declare dezimal: number; declare auswahl: number; declare titel: string; declare _b: number;
  private _ro?: ResizeObserver;
  static styles = [fokus, css`
    :host { display: block; min-width: 0; contain: inline-size; }
    .d { position: relative; outline-offset: 4px; border-radius: 8px; }
    svg { display: block; overflow: visible; }
    .y { position: absolute; left: 0; font: var(--sw-schrift-klein); color: var(--sw-leiser); transform: translateY(-50%); }
    .x { position: relative; height: 16px; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 6px; }
    .x span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .tip { position: absolute; top: 4px; transform: translateX(-50%); background: var(--sw-blatt); border: 1px solid var(--sw-linie2); border-radius: 10px;
      padding: 8px 10px; font: var(--sw-schrift-klein); white-space: nowrap; box-shadow: var(--sw-schatten-ebene2); pointer-events: none; z-index: 2; }
    .tip b { display: block; margin-bottom: 2px; }
    .tip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
    .leg { display: flex; gap: 14px; flex-wrap: wrap; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-bottom: 8px; }
    .leg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    rect.f { fill: transparent; cursor: pointer; }
  `];
  constructor() {
    super();
    this.typ = "balken"; this.beschriftungen = []; this.reihen = []; this.gestapelt = false; this.einheit = "";
    this.hoehe = 200; this.dezimal = 1; this.auswahl = -1; this.titel = ""; this._b = 600;
  }
  connectedCallback() {
    super.connectedCallback();
    this._ro = new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); if (w > 0 && w !== this._b) this._b = w; });
    this._ro.observe(this);
  }
  disconnectedCallback() { this._ro?.disconnect(); super.disconnectedCallback(); }
  protected willUpdate(c: PropertyValues) { if (c.has("beschriftungen") && this.auswahl >= this.beschriftungen.length) this.auswahl = -1; }

  private _waehle(i: number) {
    const n = this.beschriftungen.length;
    const neu = i < 0 || i >= n ? -1 : i;
    if (neu === this.auswahl) return;
    this.auswahl = neu;
    melde(this, "sw-auswahl", { index: neu });
  }
  private _taste(e: KeyboardEvent) {
    const n = this.beschriftungen.length;
    if (!n) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      this._waehle(this.auswahl < 0 ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, this.auswahl + d)));
    } else if (e.key === "Escape") this._waehle(-1);
  }

  render() {
    const n = this.beschriftungen.length, R = this.reihen || [];
    const pl = 38, B = Math.max(120, this._b - pl), H = this.hoehe, oben = 8;
    const summe = (i: number) => R.reduce((s, r) => s + Math.max(0, r.werte[i] ?? 0), 0);
    const roh = this.gestapelt ? Math.max(0, ...Array.from({ length: n }, (_, i) => summe(i))) : Math.max(0, ...R.flatMap((r) => r.werte.map((v) => v ?? 0)));
    const max = schoenesMax(roh), y = (v: number) => oben + (H - oben) * (1 - v / max), cw = n ? B / n : B;
    const teile: unknown[] = [];
    for (const g of [0, 0.5, 1]) teile.push(svg`<line x1="0" x2=${B} y1=${y(max * g)} y2=${y(max * g)} stroke="var(--sw-linie)" stroke-width="1"></line>`);
    if (this.typ === "balken") {
      const k = this.gestapelt ? 1 : Math.max(1, R.length), bw = Math.max(2, (cw * 0.62) / k);
      for (let i = 0; i < n; i++) {
        let unten = 0;
        R.forEach((r, j) => {
          const v = Math.max(0, r.werte[i] ?? 0);
          if (!v) return;
          const x = i * cw + (cw - bw * k) / 2 + (this.gestapelt ? 0 : j * bw), top = this.gestapelt ? y(unten + v) : y(v), h = (this.gestapelt ? y(unten) : y(0)) - top;
          unten += this.gestapelt ? v : 0;
          teile.push(svg`<rect x=${x} y=${top} width=${bw - (this.gestapelt ? 0 : 1)} height=${Math.max(0, h)} rx=${Math.min(4, bw / 3)} fill=${fuellung(r.art)} opacity=${this.auswahl >= 0 && this.auswahl !== i ? 0.45 : 1}></rect>`);
        });
      }
    } else {
      R.forEach((r, j) => {
        let d = "", auf = false;
        r.werte.forEach((v, i) => { if (v == null) { auf = false; return; } d += `${auf ? "L" : "M"}${(i + 0.5) * cw},${y(v)} `; auf = true; });
        if (j === 0 && R.length === 1 && d) {
          const pts = r.werte.map((v, i) => (v == null ? null : [(i + 0.5) * cw, y(v)] as const)).filter(Boolean) as (readonly [number, number])[];
          if (pts.length > 1) teile.push(svg`<path d="M${pts[0][0]},${y(0)} ${pts.map((p) => `L${p[0]},${p[1]}`).join(" ")} L${pts[pts.length - 1][0]},${y(0)} Z" fill=${fuellung(r.art)} opacity="0.14"></path>`);
        }
        teile.push(svg`<path d=${d} fill="none" stroke=${fuellung(r.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`);
        if (this.auswahl >= 0 && r.werte[this.auswahl] != null) teile.push(svg`<circle cx=${(this.auswahl + 0.5) * cw} cy=${y(r.werte[this.auswahl] as number)} r="5" fill=${fuellung(r.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`);
      });
    }
    if (this.auswahl >= 0) teile.push(svg`<line x1=${(this.auswahl + 0.5) * cw} x2=${(this.auswahl + 0.5) * cw} y1=${oben} y2=${H} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);
    for (let i = 0; i < n; i++) teile.push(svg`<rect class="f" x=${i * cw} y="0" width=${cw} height=${H} @click=${() => this._waehle(i === this.auswahl ? -1 : i)} @pointerenter=${(e: PointerEvent) => { if (e.pointerType === "mouse") this._waehle(i); }}></rect>`);

    const schritt = Math.max(1, Math.ceil(n / 7)), xs = this.beschriftungen.map((l, i) => [l, i] as const).filter(([, i]) => i % schritt === 0 || i === n - 1);
    const a = this.auswahl, tipX = pl + (a + 0.5) * cw, tipLinks = Math.min(Math.max(tipX, 80), this._b - 80);
    return html`
      ${R.length > 1 ? html`<div class="leg">${R.map((r) => html`<span><i style="background:${fuellung(r.art)}"></i>${r.name}</span>`)}</div>` : nothing}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel || "Diagramm"} @keydown=${this._taste} @pointerleave=${(e: PointerEvent) => { if (e.pointerType === "mouse") this._waehle(-1); }}>
        ${[0, 0.5, 1].map((g) => html`<span class="y" style="top:${y(max * g)}px">${zahl(max * g, max < 10 ? 1 : 0)}</span>`)}
        <svg width=${this._b} height=${H} viewBox="${-pl} 0 ${this._b} ${H}">${teile}</svg>
        ${a >= 0 ? html`<div class="tip" style="left:${tipLinks}px" role="status"><b>${this.beschriftungen[a]}</b>${R.map((r) => html`<div><i style="background:${fuellung(r.art)}"></i>${r.name}: ${r.werte[a] == null ? "–" : `${zahl(r.werte[a] as number, this.dezimal)} ${this.einheit}`}</div>`)}</div>` : nothing}
      </div>
      <div class="x">${xs.map(([l, i]) => html`<span style="left:${pl + (i + 0.5) * cw}px">${l}</span>`)}</div>`;
  }
}
define("sw-diagramm", SwDiagramm);
