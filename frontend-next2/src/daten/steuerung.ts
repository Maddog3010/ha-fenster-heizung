import type { ReactiveController, ReactiveControllerHost } from "lit";
import { daten, type AboStand, type Zustand } from "./store";

/** Lit-Steuerung: Baustein wird nur neu gezeichnet, wenn sich eine seiner Entitäten ändert. */
export class Entitaeten implements ReactiveController {
  private ab?: () => void;
  constructor(private host: ReactiveControllerHost, private ids: () => readonly string[]) { host.addController(this); }
  hostConnected(): void { this.neu(); }
  hostDisconnected(): void { this.ab?.(); this.ab = undefined; }
  /** Nach Änderung der Liste (z. B. andere Einstellung) neu anmelden. */
  neu(): void { this.ab?.(); this.ab = daten.beobachte(this.ids(), () => this.host.requestUpdate()); }
  zustand(id: string): Zustand | undefined { return daten.zustand(id); }
  wert(id: string): string | undefined { return daten.zustand(id)?.state; }
}

/** Lit-Steuerung für das Abo eines Moduls. */
export class Abo<T = unknown> implements ReactiveController {
  private ab?: () => void;
  constructor(private host: ReactiveControllerHost, readonly modul: string) { host.addController(this); }
  hostConnected(): void { this.ab = daten.abo(this.modul, () => this.host.requestUpdate()); }
  hostDisconnected(): void { this.ab?.(); this.ab = undefined; }
  get stand(): AboStand<T> { return daten.stand<T>(this.modul); }
  get wert(): T | undefined { return this.stand.wert; }
}
