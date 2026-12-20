/* next2 N6.1: Nachladepakete. Große, selten gebrauchte Teile (heute: Tablet-Bilder und -Stile) stehen nicht in panel.js,
   sondern als eigene Datei mit Hash im Namen unter frontend/lazy/. SW_LAZY (01a-nachladen-liste.js) nennt die Namen. */
const SW_LAZY_BASE = "/fenster_heizung_static/lazy/";
const _swLazyP = {};
function swLazyDa(g) { return !!(globalThis.__swLazy && globalThis.__swLazy[g]); }
function swLazy(g) {
  if (swLazyDa(g)) return Promise.resolve();
  if (_swLazyP[g]) return _swLazyP[g];
  return (_swLazyP[g] = new Promise((ok, fehl) => {
    const s = document.createElement("script");
    s.src = SW_LAZY_BASE + SW_LAZY[g];
    s.onload = () => ok();
    s.onerror = () => { delete _swLazyP[g]; s.remove(); fehl(new Error("Nachladen fehlgeschlagen: " + g)); };
    document.head.appendChild(s);
  }));
}

/* Methoden-Paket (N6.1b): läuft im Bereich dieser Datei, damit die Methoden alle Hilfsfunktionen und Konstanten sehen.
   Geladen wird es im Leerlauf kurz nach dem Start; wird eine Methode früher gebraucht, holt der Platzhalter es sofort. */
function swLazyEval(code, name) { return eval(code + "\n//# sourceURL=" + name); }
let _swMethodenP = null;
function swMethoden() {
  if (swLazyDa("methoden")) return Promise.resolve();
  if (_swMethodenP) return _swMethodenP;
  return (_swMethodenP = fetch(SW_LAZY_BASE + SW_LAZY.methoden).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then((c) => { if (!swLazyDa("methoden")) { swLazyEval(c, "lazy/" + SW_LAZY.methoden); swLazyMeldung("sw-lazy"); } }, (e) => { _swMethodenP = null; if (/HTTP 404/.test(String(e && e.message))) swLazyMeldung("sw-lazy-fehlt"); throw e; }));
}
function swMethodenSync() {
  if (swLazyDa("methoden")) return;
  const x = new XMLHttpRequest();
  x.open("GET", SW_LAZY_BASE + SW_LAZY.methoden, false);
  x.send();
  if (x.status !== 200) { if (x.status === 404) swLazyMeldung("sw-lazy-fehlt"); throw new Error("Nachladen fehlgeschlagen: methoden (HTTP " + x.status + ")"); }
  swLazyEval(x.responseText, "lazy/" + SW_LAZY.methoden);
  swLazyMeldung("sw-lazy");
}
/* sw-lazy: Paket ist da (Stile ergänzen). sw-lazy-fehlt: Paket gibt es nicht mehr – meist läuft noch die Seite von vor einem Update. */
function swLazyMeldung(n) { try { window.dispatchEvent(new Event(n)); } catch (_) { /* egal */ } }
(function () {
  if (globalThis.__swKeinVorladen) return;
  const los = () => { swMethoden().catch(() => setTimeout(los, 5000)); };
  setTimeout(() => { if (globalThis.requestIdleCallback) requestIdleCallback(los, { timeout: 4000 }); else los(); }, 1500);
})();
