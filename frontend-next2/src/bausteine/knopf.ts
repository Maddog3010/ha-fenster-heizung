import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { fokus } from "./gemeinsam";
import "./symbol";

/** Knopf in drei Arten (haupt, normal, leise) plus gefahr; gleiche Höhe. <sw-knopf art="haupt" symbol="tune">Speichern</sw-knopf> */
export class SwKnopf extends LitElement {
  static properties = { art: { type: String, reflect: true }, gesperrt: { type: Boolean, reflect: true }, symbol: { type: String }, klein: { type: Boolean, reflect: true } };
  declare art: "haupt" | "normal" | "leise" | "gefahr";
  declare gesperrt: boolean;
  declare symbol: string;
  declare klein: boolean;
  static styles = [fokus, css`
    :host { display: inline-flex; }
    button { display: inline-flex; align-items: center; gap: var(--sw-abstand-2); height: 36px; padding: 0 16px; border-radius: var(--sw-rund-knopf);
      font: var(--sw-schrift-text); font-weight: 600; cursor: pointer; border: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); color: var(--sw-text);
      transition: background var(--sw-zeit-schnell) var(--sw-zeit-kurve), transform var(--sw-zeit-schnell); }
    button:hover { background: var(--sw-flaeche3); }
    button:active { transform: scale(.98); }
    :host([klein]) button { height: 28px; padding: 0 12px; font: var(--sw-schrift-klein); font-weight: 600; }
    :host([art="haupt"]) button { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    :host([art="haupt"]) button:hover { background: color-mix(in srgb, var(--sw-akzent) 88%, #fff); }
    :host([art="leise"]) button { background: transparent; }
    :host([art="gefahr"]) button { color: var(--sw-schlecht); border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: transparent; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; transform: none; }
  `];
  constructor() { super(); this.art = "normal"; this.gesperrt = false; this.symbol = ""; this.klein = false; }
  private _klick(e: Event) { if (this.gesperrt) { e.stopPropagation(); e.preventDefault(); } }
  render() {
    return html`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt ? "true" : "false"} @click=${this._klick}>${this.symbol ? html`<sw-symbol name=${this.symbol} groesse=${this.klein ? 16 : 20}></sw-symbol>` : nothing}<slot></slot></button>`;
  }
}
define("sw-knopf", SwKnopf);
