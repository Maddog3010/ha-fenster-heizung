/**
 * next2 N1.6 – Messpunkte für die Versions-Statistik: Zeit bis zum ersten Bild, Neuaufbauten pro Minute (alte Oberfläche
 * und neue Bausteine getrennt), Fehler in neuen Modulen. Nur Zahlen, kein Inhalt. Gesendet wird an das eigene Backend
 * (`fenster_heizung/mess`); weiter geht es nur, wenn die Versions-Statistik eingeschaltet ist.
 */
import { daten } from "../daten/store";

export const messung = {
  erstesBild: 0,   // ms seit Seitenaufruf bis zum ersten Bild des Panels
  alt: 0,          // Neuaufbauten der alten Oberfläche seit der letzten Meldung
  n2: 0,           // Neuaufbauten neuer Bausteine (Module) seit der letzten Meldung
  fehler: 0,       // abgefangene Fehler in neuen Modulen seit der letzten Meldung
  seit: typeof performance !== "undefined" ? performance.now() : 0,
  gesendet: 0,
};

export const ABSTAND = 15 * 60_000;   // höchstens alle 15 Minuten

export function bildFertig(): void {
  if (!messung.erstesBild && typeof performance !== "undefined") messung.erstesBild = Math.round(performance.now());
}

export function geraet(): "handy" | "tablet" | "pc" {
  const w = (typeof window !== "undefined" && window.innerWidth) || 1000;
  return w < 600 ? "handy" : w < 1100 ? "tablet" : "pc";
}

/** Werte für eine Meldung; null, wenn zu wenig Zeit vergangen ist (unter einer Minute sagt eine Rate nichts). */
export function werte(jetzt = performance.now()): Record<string, unknown> | null {
  const min = (jetzt - messung.seit) / 60_000;
  if (min < 1) return null;
  const r = (n: number) => Math.min(10_000, Math.round((n / min) * 10) / 10);
  return { type: "fenster_heizung/mess", dev: geraet(), laden: Math.min(60_000, messung.erstesBild), neu_alt: r(messung.alt), neu_n2: r(messung.n2), fehler: Math.min(99, messung.fehler) };
}

export async function senden(jetzt = performance.now()): Promise<boolean> {
  const w = werte(jetzt);
  const h = daten.hass;
  if (!w || !h?.callWS) return false;
  messung.alt = messung.n2 = messung.fehler = 0;
  messung.seit = jetzt;
  messung.gesendet++;
  try { await h.callWS(w); return true; } catch { return false; }   // älteres Backend: egal
}

let gestartet = false;
export function starten(): void {
  if (gestartet || typeof window === "undefined") return;
  gestartet = true;
  setInterval(() => { void senden(); }, ABSTAND);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void senden(); });
}
