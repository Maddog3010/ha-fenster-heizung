/* next2 N6.1b: Platzhalter für die ausgelagerten Methoden. Der erste Aufruf einer Methode, deren Paket noch nicht geladen ist,
   holt das Paket sofort (swMethodenSync) und führt dann die echte Methode aus. Die Seite zeigt also nie einen Fehler. */
(function () {
  const P = FensterHeizungPanel.prototype;
  for (const n of SW_LAZY_METHODEN) {
    const st = function (...a) {
      swMethodenSync();
      const f = P[n];
      if (f === st) throw new Error("Methode nicht geladen: " + n);
      return f.apply(this, a);
    };
    Object.defineProperty(P, n, { configurable: true, writable: true, enumerable: false, value: st });
  }
})();
