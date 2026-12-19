import { LitElement, css, html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { define } from "../define";

/**
 * HD-Symbol aus der bestehenden Grafik-Bibliothek (05d-grafik.js, _gx) – eine Quelle für alle Bilder.
 * <sw-symbol name="car" groesse="28"></sw-symbol>
 */
type Gx = (k: string, s: number) => string;
let quelle: { _gx: Gx } | null = null;

export function gx(name: string, groesse: number): string {
  if (!quelle) {
    const P = customElements.get("fenster-heizung-panel") as unknown as { prototype: { _gx: Gx } } | undefined;
    if (!P) return "";
    quelle = Object.create(P.prototype) as { _gx: Gx };
  }
  try { return quelle._gx(name, groesse) || ""; } catch { return ""; }
}

export class SwSymbol extends LitElement {
  static properties = { name: { type: String }, groesse: { type: Number } };
  declare name: string;
  declare groesse: number;
  static styles = css`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;
  constructor() { super(); this.name = ""; this.groesse = 24; }
  render() {
    const s = gx(this.name, this.groesse);
    return s ? html`${unsafeHTML(s)}` : html`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${nothing}`;
  }
}
define("sw-symbol", SwSymbol);
