import { LitElement, css, html } from "lit";
import { define } from "../define";
import { fokus, melde } from "./gemeinsam";

export interface Option { wert: string; text: string }

/** Umschalter (Segmente), z. B. Tag · Woche · Monat · Jahr. Tastatur: Pfeile links/rechts. Ereignis „sw-wechsel“ {wert}. */
export class SwUmschalter extends LitElement {
  static properties = { optionen: { type: Array }, wert: { type: String, reflect: true }, beschriftung: { type: String } };
  declare optionen: Option[];
  declare wert: string;
  declare beschriftung: string;
  static styles = [fokus, css`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];
  constructor() { super(); this.optionen = []; this.wert = ""; this.beschriftung = ""; }
  private _setze(w: string) { if (w === this.wert) return; this.wert = w; melde(this, "sw-wechsel", { wert: w }); }
  private _taste(e: KeyboardEvent) {
    const i = this.optionen.findIndex((o) => o.wert === this.wert), d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d || !this.optionen.length) return;
    e.preventDefault();
    const n = this.optionen[(i + d + this.optionen.length) % this.optionen.length];
    this._setze(n.wert);
    this.updateComplete.then(() => (this.renderRoot.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus());
  }
  render() {
    return html`<div role="radiogroup" aria-label=${this.beschriftung || "Auswahl"} @keydown=${this._taste}>${this.optionen.map((o) => html`
      <button role="radio" aria-checked=${o.wert === this.wert ? "true" : "false"} tabindex=${o.wert === this.wert ? 0 : -1} @click=${() => this._setze(o.wert)}>${o.text}</button>`)}</div>`;
  }
}
define("sw-umschalter", SwUmschalter);
