import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { define } from "../define";
import { TASTE, BLATT, fokus, melde } from "./gemeinsam";

const FOKUSSIERBAR = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** Alle fokussierbaren Elemente – auch in Schatten-DOMs und Slots – in Dokument-Reihenfolge. */
function fokusListe(wurzel: Element | ShadowRoot): HTMLElement[] {
  const out: HTMLElement[] = [];
  const geh = (k: Element | ShadowRoot) => {
    const kinder = k instanceof HTMLSlotElement ? k.assignedElements({ flatten: true }) : Array.from(k.children);
    for (const e of kinder) {
      const h = e as HTMLElement;
      if (h.matches?.(FOKUSSIERBAR) && !h.hasAttribute("inert") && h.offsetParent !== null) out.push(h);
      if (h.shadowRoot) geh(h.shadowRoot);
      geh(h);
    }
  };
  geh(wurzel);
  return [...new Set(out)];
}

/**
 * Blatt: am Desktop von rechts, am Handy (schmal oder Attribut „unten“) von unten, mit Griff zum Wegwischen.
 * Schließen: ✕, Escape, Tippen daneben, nach unten wischen → Ereignis „sw-schliessen“ (offen wird false).
 * Der Fokus bleibt im Blatt und kehrt beim Schließen zurück. Slot „fuss“ z. B. für die Speichern-Leiste.
 * „seite“: steht als Teil einer Seite statt darüber (Einstellungen › Module): kein Hintergrund, keine Fokusfalle, kein Schließen-Knopf.
 * <sw-blatt titel="Energie einstellen" offen>…<sw-speichern-leiste slot="fuss" anzahl="2"></sw-speichern-leiste></sw-blatt>
 */
export class SwBlatt extends LitElement {
  static properties = { offen: { type: Boolean, reflect: true }, titel: { type: String }, unten: { type: Boolean, reflect: true }, seite: { type: Boolean, reflect: true }, breite: { type: Number }, _schmal: { state: true }, _zug: { state: true } };
  declare offen: boolean; declare titel: string; declare unten: boolean; declare seite: boolean; declare breite: number; declare _schmal: boolean; declare _zug: number;
  private _vorher: HTMLElement | null = null;
  private _mq = window.matchMedia("(max-width: 640px)");
  private _mqH = () => { this._schmal = this._mq.matches; };
  private _start = -1;
  static styles = [fokus, css`
    :host { position: fixed; inset: 0; z-index: 50; pointer-events: none; visibility: hidden; transition: visibility 0s linear var(--sw-zeit-normal); }
    :host([offen]) { pointer-events: auto; visibility: visible; transition: none; }
    .hg { position: absolute; inset: 0; background: rgba(34,24,16,.5); opacity: 0; transition: opacity var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    :host([offen]) .hg { opacity: 1; }
    .b { position: absolute; display: flex; flex-direction: column; ${BLATT} color: var(--sw-text);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve); font: var(--sw-schrift-text); }
    .b.seite { top: 0; right: 0; bottom: 0; width: min(var(--breite), 100vw); border-left: 1px solid var(--sw-linie2); transform: translateX(100%); }
    .b.unten { left: 0; right: 0; bottom: 0; max-height: 88vh; border-radius: 26px 26px 0 0; border-top: 1px solid var(--sw-linie2); transform: translateY(100%); }
    :host([offen]) .b.seite { transform: translateX(0); }
    :host([offen]) .b.unten { transform: translateY(var(--zug, 0px)); }
    .griff { width: 40px; height: 5px; border-radius: 3px; background: var(--sw-linie2); margin: 10px auto 2px; flex: none; touch-action: none; cursor: grab; }
    .k { display: flex; align-items: center; gap: 10px; padding: 16px 18px 12px; }
    .k b { flex: 1; font: var(--sw-schrift-abschnitt); }
    .x { width: 36px; height: 36px; border-radius: 50%; ${TASTE} font-size: 18px; cursor: pointer; }
    .i { flex: 1; overflow: auto; padding: 0 18px 18px; overscroll-behavior: contain; }
    .f:empty { display: none; }
    .b:focus { outline: none; }
    :host([seite]) { position: static; display: block; pointer-events: auto; visibility: visible; }
    :host([seite]:not([offen])) { display: none; }
    :host([seite]) .b { position: static; transform: none !important; width: auto; max-height: none; background: none; border: 0; border-radius: 0; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; }
    :host([seite]) .k { padding: 0 4px 8px; } :host([seite]) .i { overflow: visible; padding: 0; }
  `];
  constructor() { super(); this.offen = false; this.titel = ""; this.unten = false; this.seite = false; this.breite = 470; this._schmal = false; this._zug = 0; }
  connectedCallback() { super.connectedCallback(); this._mq.addEventListener("change", this._mqH); this._mqH(); document.addEventListener("keydown", this._taste, true); }
  disconnectedCallback() { this._mq.removeEventListener("change", this._mqH); document.removeEventListener("keydown", this._taste, true); super.disconnectedCallback(); }

  protected updated(c: PropertyValues) {
    if (!c.has("offen")) return;
    if (this.offen && !this.seite) {
      let a: Element | null = document.activeElement;   // tiefstes Element merken (Knopf im Schatten-DOM), sonst lässt sich der Fokus nicht zurückgeben
      while (a && (a as HTMLElement).shadowRoot?.activeElement) a = (a as HTMLElement).shadowRoot!.activeElement;
      this._vorher = (a as HTMLElement) || null;
      requestAnimationFrame(() => (this.renderRoot.querySelector(".b") as HTMLElement | null)?.focus({ preventScroll: true }));   /* Blatt selbst fokussieren: kein Fokusring auf dem ersten Feld */
    } else if (c.get("offen") === true) {
      this._zug = 0;
      this._vorher?.focus?.();
    }
  }
  schliessen() { if (!this.offen) return; this.offen = false; melde(this, "sw-schliessen"); }

  private _taste = (e: KeyboardEvent) => {
    if (!this.offen || this.seite) return;
    if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); this.schliessen(); return; }
    if (e.key !== "Tab") return;
    const l = fokusListe(this.renderRoot as ShadowRoot);
    if (!l.length) return;
    let a: Element | null = document.activeElement;
    while (a && (a as HTMLElement).shadowRoot?.activeElement) a = (a as HTMLElement).shadowRoot!.activeElement;
    const i = l.indexOf(a as HTMLElement);
    e.preventDefault();
    l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
  };
  private _ab(e: PointerEvent) { this._start = e.clientY; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }
  private _zieh(e: PointerEvent) { if (this._start >= 0) this._zug = Math.max(0, e.clientY - this._start); }
  private _los() { if (this._start < 0) return; this._start = -1; if (this._zug > 80) this.schliessen(); else this._zug = 0; }

  render() {
    const unten = this.unten || this._schmal;
    if (this.seite) return html`<div class="b" role="group" aria-label=${this.titel}>${this.titel ? html`<div class="k"><b>${this.titel}</b></div>` : nothing}<div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`;
    return html`<div class="hg" @click=${() => this.schliessen()}></div>
      <div class="b ${unten ? "unten" : "seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel || "Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${unten ? html`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>` : nothing}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${() => this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`;
  }
}
define("sw-blatt", SwBlatt);
