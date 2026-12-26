/**
 * next2 N1.5 – Daten-Schicht.
 *
 * Bisher zeichnet das Panel bei *jeder* Zustandsänderung in Home Assistant alles neu (Messung: 50 fremde Werte → 50
 * Neuaufbauten). Neue Bausteine melden hier stattdessen, welche Entitäten sie brauchen, und werden nur dann geweckt,
 * wenn sich genau diese ändern. Daten eines Moduls kommen per Abo (`fenster_heizung/abo`) von selbst; der letzte
 * Stand bleibt im Zwischenspeicher, damit eine Seite beim Wiederkommen sofort etwas zeigt.
 */

export interface Zustand {
  entity_id?: string;
  state: string;
  attributes?: Record<string, unknown>;
  last_updated?: string;
}
type Abmelden = () => void;
interface Verbindung {
  subscribeMessage?: (cb: (m: unknown) => void, msg: Record<string, unknown>) => Promise<Abmelden>;
}
export interface HassLike {
  states: Record<string, Zustand | undefined>;
  connection?: Verbindung;
  callWS?: <T>(msg: Record<string, unknown>) => Promise<T>;
}

export interface AboStand<T = unknown> {
  wert?: T;
  nr: number;
  laedt: boolean;
  veraltet: boolean;   // aus dem Zwischenspeicher, noch nicht bestätigt
  fehler?: string;
}

/** Ersatz für ein älteres Backend ohne Abo: einmal abfragen. */
const ERSATZ: Record<string, string> = { muell: "fenster_heizung/mu_get" };
const SPEICHER = "sw-n2-abo-";
const MAX_SPEICHER = 200_000;
/** Version der Oberfläche (parts/02b-releases.js). Ein gemerkter Stand gilt nur für die Version, die ihn geschrieben hat: Nach einem Update kann er anders aufgebaut sein. */
declare const FE_VER: string | undefined;
const VERSION = typeof FE_VER === "string" ? FE_VER : "";
const NACHLAUF = 5_000;   // ms: Abo bleibt nach dem letzten Zuhörer noch kurz bestehen (schneller Seitenwechsel)

function gleich(a: Zustand | undefined, b: Zustand | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.state === b.state && !!a.last_updated && a.last_updated === b.last_updated;
}

interface AboEintrag {
  stand: AboStand;
  hoerer: Set<() => void>;
  ab?: Promise<Abmelden | undefined>;
  ende?: ReturnType<typeof setTimeout>;
  con?: Verbindung;
}

export class Daten {
  private _hass?: HassLike;
  private beob = new Map<string, Set<() => void>>();
  private abos = new Map<string, AboEintrag>();
  /** Für Messung und Tests. */
  readonly zaehler = { hass: 0, geweckt: 0, abo: 0 };

  get hass(): HassLike | undefined { return this._hass; }

  zustand(id: string): Zustand | undefined { return this._hass?.states?.[id]; }

  /** Vom alten Panel bei jedem `set hass` gerufen. Weckt nur, wer eine geänderte Entität beobachtet. */
  setHass(h: HassLike | undefined): void {
    const alt = this._hass;
    this._hass = h;
    this.zaehler.hass++;
    if (!h) return;
    if (alt?.connection !== h.connection) for (const [m, e] of this.abos) if (e.hoerer.size) this.neuVerbinden(m, e);
    const zuWecken = new Set<() => void>();
    for (const [id, satz] of this.beob) {
      if (!alt || !gleich(alt.states?.[id], h.states?.[id])) satz.forEach((f) => zuWecken.add(f));
    }
    this.zaehler.geweckt += zuWecken.size;
    zuWecken.forEach((f) => { try { f(); } catch (e) { console.error("[next2] Beobachter", e); } });
  }

  /** Entitäten beobachten. Rückgabe: abmelden. */
  beobachte(ids: readonly string[], f: () => void): Abmelden {
    const liste = [...new Set(ids)];
    for (const id of liste) {
      let s = this.beob.get(id);
      if (!s) this.beob.set(id, (s = new Set()));
      s.add(f);
    }
    return () => {
      for (const id of liste) {
        const s = this.beob.get(id);
        s?.delete(f);
        if (s && !s.size) this.beob.delete(id);
      }
    };
  }

  /** Abo auf ein Modul. Der Zuhörer wird sofort mit dem Zwischenspeicher und danach bei jeder Änderung gerufen. */
  abo(modul: string, f: () => void): Abmelden {
    let e = this.abos.get(modul);
    if (!e) {
      e = { stand: { nr: 0, laedt: true, veraltet: false }, hoerer: new Set() };
      const roh = this.lies(modul);
      if (roh !== undefined) e.stand = { wert: roh, nr: 0, laedt: true, veraltet: true };
      this.abos.set(modul, e);
    }
    if (e.ende) { clearTimeout(e.ende); e.ende = undefined; }
    e.hoerer.add(f);
    if (!e.ab) this.verbinden(modul, e);
    const eintrag = e;
    return () => {
      eintrag.hoerer.delete(f);
      if (!eintrag.hoerer.size && !eintrag.ende) eintrag.ende = setTimeout(() => { eintrag.ende = undefined; this.trennen(eintrag); }, NACHLAUF);
    };
  }

  stand<T = unknown>(modul: string): AboStand<T> {
    return (this.abos.get(modul)?.stand ?? { nr: 0, laedt: true, veraltet: false }) as AboStand<T>;
  }

  /** Aktive Abos (für Tests). */
  aktiveAbos(): string[] { return [...this.abos].filter(([, e]) => !!e.ab).map(([m]) => m); }

  private melde(e: AboEintrag): void {
    this.zaehler.abo++;
    e.hoerer.forEach((f) => { try { f(); } catch (x) { console.error("[next2] Abo", x); } });
  }

  private setze(modul: string, e: AboEintrag, wert: unknown, nr: number): void {
    e.stand = { wert, nr, laedt: false, veraltet: false };
    this.schreib(modul, wert);
    this.melde(e);
  }

  private verbinden(modul: string, e: AboEintrag): void {
    const con = this._hass?.connection;
    e.con = con;
    if (!con?.subscribeMessage) { e.ab = Promise.resolve(undefined); void this.ersatz(modul, e); return; }
    e.ab = con.subscribeMessage((m) => {
      const n = m as { nr?: number; daten?: unknown };
      this.setze(modul, e, n.daten, n.nr ?? e.stand.nr + 1);
    }, { type: "fenster_heizung/abo", modul }).catch(async (x: { code?: string; message?: string }) => {
      if (x?.code === "unknown_command" || x?.code === "not_supported") await this.ersatz(modul, e);
      else { e.stand = { ...e.stand, laedt: false, fehler: x?.message || String(x) }; this.melde(e); }
      return undefined;
    });
  }

  private async ersatz(modul: string, e: AboEintrag): Promise<void> {
    const typ = ERSATZ[modul];
    if (!typ || !this._hass?.callWS) { e.stand = { ...e.stand, laedt: false, fehler: "Keine Verbindung" }; this.melde(e); return; }
    try { this.setze(modul, e, await this._hass.callWS({ type: typ }), e.stand.nr + 1); }
    catch (x) { e.stand = { ...e.stand, laedt: false, fehler: (x as Error)?.message || String(x) }; this.melde(e); }
  }

  private trennen(e: AboEintrag): void {
    const ab = e.ab;
    e.ab = undefined;
    void ab?.then((f) => { try { f?.(); } catch { /* Verbindung schon weg */ } });
  }

  private neuVerbinden(modul: string, e: AboEintrag): void {
    if (e.con === this._hass?.connection) return;
    this.trennen(e);
    this.verbinden(modul, e);
  }

  private lies(modul: string): unknown {
    try { const s = sessionStorage.getItem(SPEICHER + modul); if (!s) return undefined; const g = JSON.parse(s) as { v?: string; wert?: unknown } | null; return g && g.v === VERSION ? g.wert : undefined; } catch { return undefined; }
  }

  private schreib(modul: string, wert: unknown): void {
    try {
      const s = JSON.stringify({ v: VERSION, wert });
      if (s.length <= MAX_SPEICHER) sessionStorage.setItem(SPEICHER + modul, s); else sessionStorage.removeItem(SPEICHER + modul);
    } catch { /* Speicher voll oder gesperrt: dann eben ohne */ }
  }
}

/** Eine gemeinsame Daten-Schicht für alle neuen Bausteine. */
export const daten = new Daten();
