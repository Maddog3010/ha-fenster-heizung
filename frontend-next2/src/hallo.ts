import { LitElement, css, html } from "lit";
import { define } from "./define";

/**
 * N0.2: erstes Element der neuen Oberfläche – prüft nur, dass Lit, TypeScript und esbuild zusammen laufen.
 * Wird noch nirgends angezeigt; ab N1 entstehen hier die Bausteine.
 */
export class SwHallo extends LitElement {
  static properties = { version: { type: String } };
  declare version: string;

  static styles = css`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;

  constructor() {
    super();
    this.version = "";
  }

  render() {
    return html`<b>next2</b><span>Werkzeug bereit${this.version ? html` · ${this.version}` : ""}</span>`;
  }
}

define("sw-hallo", SwHallo);
