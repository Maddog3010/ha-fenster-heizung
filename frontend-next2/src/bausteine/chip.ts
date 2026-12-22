import { LitElement, css, html } from "lit";
import { define } from "../define";
import { farbe, type Art } from "./gemeinsam";

/** Status-Chip: Punkt + Wort, nie nur Farbe. <sw-chip art="gut" punkt>Läuft</sw-chip> */
export class SwChip extends LitElement {
  static properties = { art: { type: String, reflect: true }, punkt: { type: Boolean } };
  declare art: Art;
  declare punkt: boolean;
  static styles = css`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: color-mix(in srgb, var(--c) 65%, var(--sw-text)); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;
  constructor() { super(); this.art = "neutral"; this.punkt = false; }
  updated() { this.style.setProperty("--c", farbe(this.art)); }
  render() { return html`${this.punkt ? html`<i></i>` : ""}<slot></slot>`; }
}
define("sw-chip", SwChip);
