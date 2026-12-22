import { LitElement, css, html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { define } from "../define";
import { fokus, melde } from "../bausteine/gemeinsam";

export interface SuchTreffer { text: string; unter?: string; symbol?: string; act: string; k?: string; seite?: boolean }
export interface SuchGruppe { titel: string; treffer: SuchTreffer[] }
export type SuchQuelle = (q: string) => SuchGruppe[];

/**
 * next2 N2.6 – Suche (Strg+K / ⌘K, am Handy über „⋯“): Module, Seiten, Reiter, Einstellungen und Sensoren
 * mit „genutzt in“. Pfeiltasten, Enter, Escape. Am Handy als ganze Seite, am Desktop als Fenster oben.
 * Meldet `sw-navigiere` { act, k, seite }.
 */
export class SwSuche extends LitElement {
  static properties = { offen: { type: Boolean, reflect: true }, q: { state: true }, wahl: { state: true } };
  declare offen: boolean;
  declare q: string;
  declare wahl: number;
  quelle?: SuchQuelle;
  private vorher: Element | null = null;
  static styles = [fokus, css`
    :host { display: none; }
    :host([offen]) { display: block; position: fixed; inset: 0; z-index: 50; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .f { position: absolute; left: 50%; top: 10vh; transform: translateX(-50%); width: min(640px, calc(100vw - 32px)); max-height: 72vh; display: flex; flex-direction: column;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: 18px; box-shadow: 0 24px 60px rgba(0,0,0,.45); overflow: hidden; }
    @media (max-width: 640px) { .f { inset: 0; left: 0; top: 0; transform: none; width: 100%; max-height: none; height: 100%; border-radius: 0; border: 0;
      /* iPhone: Die Seite reicht unter die Statusleiste – das Suchfeld beginnt darunter (N6.7c) */
      box-sizing: border-box; padding-top: max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px)); }
      :host([offen]) { bottom: auto; height: var(--vvh, 100%); top: var(--vvo, 0px); } .k button.zu { padding: 9px 12px; font-size: 13px; border-radius: 10px; color: var(--sw-text); } }
    .k { display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 56px; border-bottom: 1px solid var(--sw-linie); flex: none; }
    .k input { all: unset; flex: 1; font: 500 16px var(--sw-schrift-familie); color: var(--sw-text); }
    .k input::placeholder { color: var(--sw-leiser); }
    .k button { all: unset; cursor: pointer; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); border: 1px solid var(--sw-linie2); border-radius: 7px; padding: 3px 8px; }
    .l { overflow-y: auto; padding: 6px 8px 10px; }
    h5 { margin: 10px 8px 4px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); text-transform: uppercase; }
    .t { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 10px; border-radius: 10px; }
    .t.w { background: color-mix(in srgb, var(--sw-akzent) 14%, transparent); }
    .t .s { width: 28px; height: 28px; display: grid; place-items: center; flex: none; color: var(--sw-leise); }
    .t .s svg { width: 26px; height: 26px; }
    .t b { display: block; font: 600 14px/1.3 var(--sw-schrift-familie); }
    .t small { display: block; font: 500 12px/1.35 var(--sw-schrift-familie); color: var(--sw-leise); }
    .t .x { min-width: 0; }
    .t kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); visibility: hidden; }
    .t.w kbd { visibility: visible; }
    .leer { padding: 22px 12px; text-align: center; color: var(--sw-leise); font: 500 13.5px/1.5 var(--sw-schrift-familie); }
    .fuss { flex: none; display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--sw-linie); font: 500 11.5px var(--sw-schrift-familie); color: var(--sw-leiser); }
    @media (max-width: 640px) { .fuss { display: none; } }
  `];

  constructor() { super(); this.offen = false; this.q = ""; this.wahl = 0; }
  private get schmal(): boolean { return window.innerWidth <= 640; }
  /* Tastatur am Handy: Die Suche ist nur so hoch wie der sichtbare Teil, sonst liegen Treffer hinter den Tasten */
  private _sicht = () => {
    const v = window.visualViewport;
    if (!v || !this.offen) return;
    this.style.setProperty("--vvh", `${Math.round(v.height)}px`); this.style.setProperty("--vvo", `${Math.round(v.offsetTop)}px`);
  };
  private sicht(an: boolean): void {
    const v = window.visualViewport;
    if (!v) return;
    for (const t of ["resize", "scroll"]) { v.removeEventListener(t, this._sicht); if (an) v.addEventListener(t, this._sicht); }
    if (an) this._sicht(); else { this.style.removeProperty("--vvh"); this.style.removeProperty("--vvo"); }
  }

  private _taste = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
      const host = (this.getRootNode() as ShadowRoot).host as HTMLElement | undefined;
      if (host && host.offsetParent === null && getComputedStyle(host).position !== "fixed") return;   /* Panel gerade nicht zu sehen */
      e.preventDefault(); this.offen ? this.zu() : this.auf();
    }
  };
  connectedCallback(): void { super.connectedCallback(); document.addEventListener("keydown", this._taste); }
  disconnectedCallback(): void { super.disconnectedCallback(); document.removeEventListener("keydown", this._taste); this.sicht(false); }

  auf(q = ""): void {
    this.vorher = (this.getRootNode() as ShadowRoot).activeElement || document.activeElement;
    this.q = q; this.wahl = 0; this.offen = true; this.sicht(true);
    void this.updateComplete.then(() => (this.renderRoot.querySelector("input") as HTMLInputElement | null)?.focus());
  }
  zu(): void {
    this.offen = false; this.sicht(false);
    try { (this.vorher as HTMLElement | null)?.focus?.(); } catch { /* egal */ }
  }

  private flach(g: SuchGruppe[]): SuchTreffer[] { return g.flatMap((x) => x.treffer); }

  private geh(t: SuchTreffer): void {
    this.zu();
    melde(this, "sw-navigiere", { act: t.act, k: t.k || "", seite: !!t.seite });
  }

  private taste(e: KeyboardEvent, alle: SuchTreffer[]): void {
    if (e.key === "Escape") { e.preventDefault(); this.zu(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); this.wahl = Math.min(alle.length - 1, this.wahl + 1); this.sichtbar(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); this.wahl = Math.max(0, this.wahl - 1); this.sichtbar(); }
    else if (e.key === "Enter" && alle[this.wahl]) { e.preventDefault(); this.geh(alle[this.wahl]); }
  }
  private sichtbar(): void { void this.updateComplete.then(() => this.renderRoot.querySelector(".t.w")?.scrollIntoView({ block: "nearest" })); }

  render() {
    if (!this.offen) return nothing;
    let gruppen: SuchGruppe[] = [];
    try { gruppen = (this.quelle?.(this.q.trim()) || []).filter((g) => g.treffer.length); } catch (e) { console.error("[next2] Suche", e); }
    const alle = this.flach(gruppen);
    let i = 0;
    return html`<div class="hg" @click=${() => this.zu()}></div>
      <div class="f" role="dialog" aria-modal="true" aria-label="Suche">
        <div class="k"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="text" .value=${this.q} placeholder="Suchen oder Befehl … z. B. „Auto bis 7 Uhr laden“" aria-label="Suchen" autocomplete="off" enterkeyhint="search"
            role="combobox" aria-expanded="true" aria-controls="ergebnis" aria-activedescendant=${alle.length ? `t${this.wahl}` : ""}
            @input=${(e: Event) => { this.q = (e.target as HTMLInputElement).value; this.wahl = 0; }} @keydown=${(e: KeyboardEvent) => this.taste(e, alle)}>
          <button class="zu" @click=${() => this.zu()} aria-label="Suche schließen">${this.schmal ? "Schließen" : "Esc"}</button></div>
        <div class="l" id="ergebnis" role="listbox">
          ${gruppen.length ? gruppen.map((g) => html`<h5>${g.titel}</h5>${g.treffer.map((t) => { const n = i++; return html`<button class="t ${n === this.wahl ? "w" : ""}" id=${"t" + n} role="option" aria-selected=${n === this.wahl}
              @click=${() => this.geh(t)} @mousemove=${() => { if (this.wahl !== n) this.wahl = n; }}>
              <span class="s" aria-hidden="true">${t.symbol ? unsafeHTML(t.symbol) : nothing}</span><span class="x"><b>${t.text}</b>${t.unter ? html`<small>${t.unter}</small>` : nothing}</span><kbd>↵</kbd></button>`; })}`)
            : html`<div class="leer">Nichts gefunden für „${this.q}“.<br>Versuch es mit einem anderen Wort, zum Beispiel Preis, Batterie, Wetter oder Sommer.</div>`}
        </div>
        <div class="fuss"><span>↑ ↓ auswählen</span><span>↵ öffnen</span><span>Esc schließen</span></div>
      </div>`;
  }
}
define("sw-suche", SwSuche);
