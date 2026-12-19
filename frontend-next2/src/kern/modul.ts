import { LitElement, nothing, type PropertyValues } from "lit";
import { messung } from "./messung";

/** Fehler eines neuen Moduls ins Fehlerprotokoll (über die Meldestelle der alten Oberfläche, gleiche Drossel). */
export function fehlerMelden(modul: string, fehler: unknown, wo = ""): void {
  messung.fehler++;
  const e = fehler as { name?: string; message?: string } | undefined;
  try {
    const P = customElements.get("fenster-heizung-panel") as unknown as { _errInst?: { _errSend?: (p: Record<string, string>) => void } } | undefined;
    P?._errInst?._errSend?.({ src: "oberflaeche", kind: String(e?.name || "Fehler").slice(0, 60), where: `next2 · ${modul}${wo ? " · " + wo : ""}`.slice(0, 120), msg: String(e?.message || fehler || "").slice(0, 600) });
  } catch { /* Melden darf nie stören */ }
  console.error(`[next2] ${modul}`, fehler);
}

export interface FehlerDetail { modul: string; fehler: unknown; wo: string; neu: () => void }

/**
 * Grundlage aller neuen Module: `zeichne()` statt `render()`. Wirft das Zeichnen einen Fehler, zeigt das Modul nichts mehr
 * und meldet „sw-fehler“ an die nächste Fehlergrenze. Ohne Fehlergrenze meldet es selbst ins Fehlerprotokoll.
 */
export abstract class SwModul extends LitElement {
  /** Kurzzeichen des Moduls (wie in der Oberfläche: mu, en, …) */
  modul = "";
  kaputt = false;
  protected abstract zeichne(): unknown;

  protected render(): unknown {
    if (this.kaputt) return nothing;
    try {
      return this.zeichne();
    } catch (fehler) {
      this.kaputt = true;
      const detail: FehlerDetail = { modul: this.modul || this.localName, fehler, wo: this.localName, neu: () => this.neuStarten() };
      queueMicrotask(() => {
        const ev = new CustomEvent("sw-fehler", { detail, bubbles: true, composed: true, cancelable: true });
        if (this.dispatchEvent(ev)) fehlerMelden(detail.modul, fehler, detail.wo);   // keine Grenze hat es übernommen
      });
      return nothing;
    }
  }

  protected updated(c: PropertyValues): void { super.updated(c); messung.n2++; }

  neuStarten(): void { this.kaputt = false; this.requestUpdate(); }
}
