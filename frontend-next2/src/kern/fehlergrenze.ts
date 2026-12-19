import { LitElement, css, html, nothing } from "lit";
import { define } from "../define";
import "../bausteine";
import { fehlerMelden, type FehlerDetail } from "./modul";

/**
 * Fehlergrenze um ein Modul: Geht darin etwas kaputt, zeigt nur dieser Bereich eine ruhige Fehlerfläche mit „Neu laden“.
 * Alles daneben läuft weiter. Der Fehler landet im Fehlerprotokoll (Einstellungen → System).
 * <sw-fehlergrenze name="Müllabfuhr"><sw-test-muell></sw-test-muell></sw-fehlergrenze>
 */
export class SwFehlergrenze extends LitElement {
  static properties = { name: { type: String }, fehler: { state: true } };
  declare name: string;
  declare fehler: (FehlerDetail & { text: string })[];
  static styles = css`
    :host { display: block; }
    small { display: block; margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); text-align: center; overflow-wrap: anywhere; }
  `;
  constructor() {
    super();
    this.name = ""; this.fehler = [];
    this.addEventListener("sw-fehler", (ev) => {
      const e = ev as CustomEvent<FehlerDetail>;
      e.preventDefault(); e.stopPropagation();
      fehlerMelden(e.detail.modul, e.detail.fehler, e.detail.wo);
      const x = e.detail.fehler as { message?: string };
      this.fehler = [...this.fehler, { ...e.detail, text: String(x?.message || x || "") }];
    });
  }
  /** Alle kaputten Module darin neu starten. */
  neuLaden(): void {
    const f = this.fehler;
    this.fehler = [];
    f.forEach((d) => { try { d.neu(); } catch (x) { fehlerMelden(d.modul, x, "neu laden"); } });
  }
  render() {
    if (!this.fehler.length) return html`<slot></slot>`;
    const t = this.fehler[0].text;
    return html`<div hidden><slot></slot></div>
      <sw-bereich zustand="fehler" symbol="wrench" titel=${`${this.name || "Dieser Bereich"} hat gerade ein Problem`}
        text="Der Rest läuft weiter. Der Fehler steht im Fehlerprotokoll." aktion="Neu laden" @sw-aktion=${() => this.neuLaden()}></sw-bereich>
      ${t ? html`<small>${t.slice(0, 160)}</small>` : nothing}`;
  }
}
define("sw-fehlergrenze", SwFehlergrenze);
