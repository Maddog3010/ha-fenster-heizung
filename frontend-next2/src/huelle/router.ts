/**
 * next2 N2.1 – Router: jede Seite hat eine eigene Adresse unter dem Panel (…/strom-waerme/m/en, Start: …/m/st), Zurück im Browser
 * funktioniert, ein Link öffnet direkt die richtige Seite. Home Assistant reicht die Adresse als `route` an das Panel.
 */
export type Art = "einstellungen" | "modul" | "labs" | "lounge" | "store" | "ort";
export interface Seite { art: Art; id?: string }
export interface Route { prefix: string; path: string }

const ARTEN: Art[] = ["einstellungen", "labs", "lounge", "store", "ort"];
const ID = /^[a-z][a-z0-9_]{0,31}$/;

export function seiteAusPfad(path: string | undefined): Seite | null {
  const teile = String(path || "").split(/[?#]/)[0].split("/").filter(Boolean);
  if (!teile.length) return null;
  if (teile[0] === "m" && teile[1] && ID.test(teile[1])) return { art: "modul", id: teile[1] };
  if ((ARTEN as string[]).includes(teile[0]) && teile.length === 1) return { art: teile[0] as Art };
  return null;
}

export function pfadAusSeite(s: Seite): string {
  return s.art === "modul" ? `/m/${s.id}` : `/${s.art}`;
}

export function gleich(a: Seite | null | undefined, b: Seite | null | undefined): boolean {
  return !!a && !!b && a.art === b.art && (a.art !== "modul" || a.id === b.id);
}

export class Router {
  /** zuletzt gemeldete oder angewandte Seite */
  aktuell: Seite | null = null;
  /** Anzahl der Adresswechsel (Tests) */
  wechsel = 0;

  /** Adresse von Home Assistant → Seite, die das Panel anzeigen soll (null: nichts zu tun). */
  ausRoute(r: Route | undefined): Seite | null {
    const s = seiteAusPfad(r?.path);
    if (!s || gleich(s, this.aktuell)) return null;
    this.aktuell = s;
    return s;
  }

  /** Das Panel zeigt jetzt `s`: Adresse nachziehen. Erste Seite, ungültige oder fehlende Adresse ersetzt den Eintrag statt einen neuen anzulegen. */
  melde(prefix: string, s: Seite, ersetzen = false): void {
    const ziel = (prefix || "").replace(/\/$/, "") + pfadAusSeite(s);
    this.aktuell = s;
    if (typeof location === "undefined" || location.pathname === ziel || !prefix) return;
    ersetzen = ersetzen || !seiteAusPfad(location.pathname.slice(prefix.length));
    try {
      if (ersetzen) history.replaceState(history.state, "", ziel); else history.pushState(null, "", ziel);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: ersetzen } }));
      this.wechsel++;
    } catch { /* eingebettet ohne eigene Adresse */ }
  }
}

export const router = new Router();
