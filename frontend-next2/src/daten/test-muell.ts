import { css, html } from "lit";
import { define } from "../define";
import "../bausteine";
import { Abo, Entitaeten } from "./steuerung";
import { SwModul } from "../kern/modul";

interface Tonne { k: string; name: string; days: number | null; state: string; color?: string }
interface MuellStand { on?: boolean; bins?: Tonne[] }

export const RAUS = "binary_sensor.strom_waerme_muell_rausstellen";

function tage(n: number | null | undefined): string {
  return n == null ? "–" : n === 0 ? "heute" : n === 1 ? "morgen" : `in ${n} Tagen`;
}

/**
 * Testmodul für N1.5 (Müllabfuhr): zeigt die nächste Abholung aus dem Abo und „rausstellen“ aus einer Entität.
 * Zählt seine eigenen Neuaufbauten (`aufbauten`), damit die Messung sieht, dass fremde Werte nichts auslösen.
 */
export class SwTestMuell extends SwModul {
  static styles = css`
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sw-abstand-3); }
  `;
  modul = "mu";
  aufbauten = 0;
  private abo = new Abo<MuellStand>(this, "muell");
  private ent = new Entitaeten(this, () => [RAUS]);

  protected updated(c: Map<PropertyKey, unknown>): void { super.updated(c); this.aufbauten++; }

  protected zeichne() {
    const st = this.abo.stand;
    const naechste = (st.wert?.bins || []).filter((b) => b.days != null && b.state !== "skip").sort((a, b) => (a.days ?? 99) - (b.days ?? 99))[0];
    const z1 = st.fehler && !st.wert ? "fehler" : st.laedt && !st.wert ? "laedt" : st.wert && st.wert.on === false ? "leer" : "normal";
    const r = this.ent.zustand(RAUS);
    const raus = r?.state === "on";
    const arten = (r?.attributes?.arten as string[] | undefined) || [];
    return html`
      <sw-kennzahl titel="Nächste Abholung" symbol="bin" art="modul-mu" zustand=${z1}
        wert=${naechste ? naechste.name : ""} unter=${naechste ? tage(naechste.days) + (st.veraltet ? " · wird aktualisiert" : "") : ""}
        hinweis=${z1 === "fehler" ? st.fehler || "" : "Müllabfuhr ist ausgeschaltet"} aktion=${z1 === "leer" ? "Einrichten" : "Erneut versuchen"}></sw-kennzahl>
      <sw-kennzahl titel="Tonne rausstellen" symbol="bin" art=${raus ? "warnung" : "gut"} zustand=${r ? "normal" : "laedt"}
        wert=${raus ? "Ja" : "Nein"} unter=${raus ? arten.join(", ") : "heute nichts"}></sw-kennzahl>
    `;
  }
}
define("sw-test-muell", SwTestMuell);
