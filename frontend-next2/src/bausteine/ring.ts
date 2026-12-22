import { LitElement, css, html, nothing, svg } from "lit";
import { define } from "../define";
import { fuellung, type Art } from "./gemeinsam";
import "./symbol";

/**
 * Fortschritts-Ring, immer mittig um Zahl oder Symbol. Wert 0–100.
 * <sw-ring wert="71" art="akzent" groesse="96" text="71" beschriftung="Autarkie 71 %"></sw-ring>
 */
export class SwRing extends LitElement {
  static properties = { wert: { type: Number }, art: { type: String }, groesse: { type: Number }, text: { type: String }, symbol: { type: String }, beschriftung: { type: String } };
  declare wert: number; declare art: Art; declare groesse: number; declare text: string; declare symbol: string; declare beschriftung: string;
  static styles = css`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;
  constructor() { super(); this.wert = 0; this.art = "akzent"; this.groesse = 80; this.text = ""; this.symbol = ""; this.beschriftung = ""; }
  render() {
    const g = this.groesse, d = Math.max(4, Math.round(g * 0.11)), r = (g - d) / 2, u = 2 * Math.PI * r;
    const w = Math.max(0, Math.min(100, Number(this.wert) || 0)), l = (u * w) / 100;
    return html`<svg width=${g} height=${g} viewBox="0 0 ${g} ${g}" role="img" aria-label=${this.beschriftung || `${Math.round(w)} %`}>
        ${svg`<circle cx=${g / 2} cy=${g / 2} r=${r} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${d}></circle>
        <circle class="v" cx=${g / 2} cy=${g / 2} r=${r} fill="none" stroke=${fuellung(this.art)} stroke-width=${d} stroke-linecap="round" stroke-dasharray="${l} ${u}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(g * 0.24)}px">${this.symbol ? html`<sw-symbol name=${this.symbol} groesse=${Math.round(g * 0.5)}></sw-symbol>` : this.text || nothing}</div>`;
  }
}
define("sw-ring", SwRing);
