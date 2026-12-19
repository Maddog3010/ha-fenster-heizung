import { LitElement, css, html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { define } from "../define";
import { melde } from "../bausteine/gemeinsam";
import "../bausteine";

export interface BefehlDaten {
  titel: string;
  symbol?: string;
  zeilen: [string, string][];   // Zeitraum, Kosten, Ziel …
  hinweis?: string;
  knopf: string;                // „Ausführen“, „Laden planen“ …
  laedt?: boolean;              // Vorschau wird gerechnet
  fehler?: string;
  gesperrt?: boolean;
}

/**
 * next2 N2.7 – Bestätigung eines Befehls im Blatt (Desktop rechts, Handy von unten): was passiert, Zeitraum, Kosten.
 * Meldet `sw-ausfuehren` und `sw-schliessen`.
 */
export class SwBefehl extends LitElement {
  static properties = { daten: { attribute: false }, offen: { type: Boolean, reflect: true }, laeuft: { type: Boolean } };
  declare daten?: BefehlDaten;
  declare offen: boolean;
  declare laeuft: boolean;
  static styles = css`
    .z { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; padding: 4px 2px 8px; font: 500 14px/1.35 var(--sw-schrift-familie); color: var(--sw-text); }
    .z span { color: var(--sw-leise); }
    .z b { text-align: right; font-weight: 650; }
    .h { margin: 6px 0 0; padding: 10px 12px; border-radius: 12px; background: var(--sw-flaeche2); font: 500 13px/1.45 var(--sw-schrift-familie); color: var(--sw-leise); }
    .f { color: var(--sw-schlecht); background: color-mix(in srgb, var(--sw-schlecht) 10%, transparent); }
    .laedt { padding: 18px 0; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .fuss { display: flex; gap: 10px; justify-content: flex-end; width: 100%; }
    .s { display: inline-grid; place-items: center; width: 28px; height: 28px; }
    .s svg { width: 28px; height: 28px; }
  `;
  constructor() { super(); this.offen = false; this.laeuft = false; }
  render() {
    const d = this.daten;
    if (!d) return nothing;
    return html`<sw-blatt ?offen=${this.offen} titel=${d.titel} @sw-schliessen=${() => { this.offen = false; melde(this, "sw-schliessen"); }}>
      ${d.symbol ? html`<span slot="symbol" class="s">${unsafeHTML(d.symbol)}</span>` : nothing}
      ${d.laedt ? html`<div class="laedt">Wird gerechnet …</div>` : html`<div class="z">${d.zeilen.map(([a, b]) => html`<span>${a}</span><b>${b}</b>`)}</div>`}
      ${d.fehler ? html`<p class="h f">${d.fehler}</p>` : d.hinweis ? html`<p class="h">${d.hinweis}</p>` : nothing}
      <div slot="fuss" class="fuss">
        <sw-knopf art="leise" @click=${() => { this.offen = false; melde(this, "sw-schliessen"); }}>Abbrechen</sw-knopf>
        <sw-knopf art="haupt" ?gesperrt=${!!(d.laedt || d.gesperrt || this.laeuft)} @click=${() => { if (!d.laedt && !d.gesperrt && !this.laeuft) melde(this, "sw-ausfuehren"); }}>${this.laeuft ? "Läuft …" : d.knopf}</sw-knopf>
      </div>
    </sw-blatt>`;
  }
}
define("sw-befehl", SwBefehl);
