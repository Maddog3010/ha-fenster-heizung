import { LitElement, css, html } from "lit";
import { define } from "../define";
import { fokus, melde } from "./gemeinsam";

/** Ein/Aus-Schalter. Tastatur: Leertaste/Enter. Ereignis „sw-wechsel“ {an}. <sw-schalter an beschriftung="Kosten zeigen"></sw-schalter> */
export class SwSchalter extends LitElement {
  static properties = { an: { type: Boolean, reflect: true }, gesperrt: { type: Boolean, reflect: true }, beschriftung: { type: String } };
  declare an: boolean;
  declare gesperrt: boolean;
  declare beschriftung: string;
  static styles = [fokus, css`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3); box-shadow: inset 0 2px 4px var(--sw-glas-schatten);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 2px 5px rgba(40,25,10,.4);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-glas-haupt); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];
  constructor() { super(); this.an = false; this.gesperrt = false; this.beschriftung = ""; }
  private _um() { if (this.gesperrt) return; this.an = !this.an; melde(this, "sw-wechsel", { an: this.an }); }
  render() {
    return html`<button role="switch" aria-checked=${this.an ? "true" : "false"} aria-label=${this.beschriftung || "Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`;
  }
}
define("sw-schalter", SwSchalter);
