import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import { fokus } from "./gemeinsam";

export interface RueckmeldungOptionen { art?: "gut" | "info" | "schlecht"; dauer?: number; rueckgaengig?: () => void }

/**
 * Rückmeldung unten am Rand, überdeckt keinen Inhalt in der Mitte, verschwindet nach 4 s.
 * Mit „rueckgaengig“ erscheint der Knopf „Rückgängig“. Am einfachsten über rueckmeldung("Gespeichert", {rueckgaengig: () => …}).
 */
export class SwRueckmeldung extends LitElement {
  static properties = { _text: { state: true }, _art: { state: true }, _rg: { state: true }, _sichtbar: { state: true } };
  declare _text: string; declare _art: string; declare _rg: (() => void) | null; declare _sichtbar: boolean;
  private _t = 0;
  static styles = [fokus, css`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); box-shadow: var(--sw-schatten-ebene2); font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];
  constructor() { super(); this._text = ""; this._art = "gut"; this._rg = null; this._sichtbar = false; }
  zeige(text: string, o: RueckmeldungOptionen = {}) {
    this._text = text; this._art = o.art || "gut"; this._rg = o.rueckgaengig || null; this._sichtbar = true;
    clearTimeout(this._t);
    this._t = window.setTimeout(() => { this._sichtbar = false; }, o.dauer ?? 4000);
  }
  private _zurueck() { const f = this._rg; this._sichtbar = false; clearTimeout(this._t); f?.(); }
  render() {
    const z = this._art === "schlecht" ? "!" : this._art === "info" ? "i" : "✓";
    return html`<div class="r ${this._sichtbar ? "an" : ""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art === "info" ? "info" : this._art})">${z}</b><span>${this._text}</span>
      ${this._rg ? html`<button @click=${this._zurueck}>Rückgängig</button>` : nothing}</div>`;
  }
}
define("sw-rueckmeldung", SwRueckmeldung);

/** Eine gemeinsame Rückmeldung je Wurzel (oder Dokument). */
export function rueckmeldung(text: string, o: RueckmeldungOptionen = {}, ort: Element | ShadowRoot | null = null): SwRueckmeldung {
  /* eine Schatten-Wurzel (z. B. die des Panels) trägt die Tokens selbst – dort hinein, sonst zur nächsten <sw-wurzel> */
  const ziel: Element | ShadowRoot = (ort instanceof ShadowRoot ? ort : null) || (ort as Element | null)?.closest?.("sw-wurzel") || document.querySelector("sw-wurzel") || document.body;
  let r = ziel.querySelector(":scope > sw-rueckmeldung") as SwRueckmeldung | null;
  if (!r) { r = document.createElement("sw-rueckmeldung") as SwRueckmeldung; ziel.append(r); }
  r.zeige(text, o);
  return r;
}
