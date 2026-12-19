import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { melde } from "./gemeinsam";
import "./symbol";
import "./knopf";

/**
 * Zustand für einen ganzen Bereich (Modulseite, Karte): leer · lädt · Fehler.
 * Ein Satz, höchstens ein Schritt – kein Roman. Knopf meldet „sw-aktion“.
 * <sw-bereich zustand="leer" symbol="car" titel="Noch kein Auto" text="…" aktion="Auto verbinden"></sw-bereich>
 */
export class SwBereich extends LitElement {
  static properties = { zustand: { type: String, reflect: true }, symbol: { type: String }, titel: { type: String }, text: { type: String }, aktion: { type: String } };
  declare zustand: "leer" | "laedt" | "fehler"; declare symbol: string; declare titel: string; declare text: string; declare aktion: string;
  static styles = css`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;
  constructor() { super(); this.zustand = "leer"; this.symbol = ""; this.titel = ""; this.text = ""; this.aktion = ""; }
  render() {
    const z = this.zustand;
    return html`<div class="b" role=${z === "fehler" ? "alert" : "status"} aria-busy=${z === "laedt" ? "true" : "false"}>
      ${z === "laedt" ? html`<span class="dreh" aria-hidden="true"></span>` : this.symbol ? html`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>` : nothing}
      <b>${this.titel || (z === "laedt" ? "Lädt …" : z === "fehler" ? "Das hat nicht geklappt" : "Noch leer")}</b>
      ${this.text ? html`<p>${this.text}</p>` : nothing}
      ${this.aktion && z !== "laedt" ? html`<sw-knopf art=${z === "leer" ? "haupt" : "normal"} @click=${() => melde(this, "sw-aktion", { zustand: z })}>${this.aktion}</sw-knopf>` : nothing}</div>`;
  }
}
define("sw-bereich", SwBereich);
