import { LitElement, css, html } from "lit";
import { define } from "./define";
import { tokens } from "./tokens";

/**
 * Wurzel der neuen Oberfläche: setzt die Tokens (dunkel, mit Attribut `hell` hell) und Grundschrift.
 * Später (N2) ist das die neue Hülle; bis dahin nutzen Testseiten sie. Im bestehenden Panel setzt
 * 06-ereignisse die gleichen Tokens auf den Panel-Host.
 */
export class SwWurzel extends LitElement {
  static properties = { hell: { type: Boolean, reflect: true } };
  declare hell: boolean;
  static styles = [tokens, css`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];
  constructor() { super(); this.hell = false; }
  render() { return html`<slot></slot>`; }
}
define("sw-wurzel", SwWurzel);
