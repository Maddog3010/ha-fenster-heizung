/** Eigene Elemente nur einmal anmelden: panel.js kann (z. B. über die Dashboard-Karte) mehrfach geladen werden. */
export function define(tag: string, el: CustomElementConstructor): void {
  if (!customElements.get(tag)) customElements.define(tag, el);
}
