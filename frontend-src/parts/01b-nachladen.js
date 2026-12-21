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
   Geladen wird es im Leerlauf kurz nach dem Start; wird eine Methode früher gebraucht, holt der Platzhalter es sofort.
   N6.4b: Das Paket besteht aus Häppchen (Trenner //@@TEIL@@). Im Leerlauf läuft je Leerlauf-Phase ein Häppchen, damit langsame
   Geräte nicht für eine Sekunde einfrieren. Braucht jemand vorher eine Methode, laufen die restlichen Häppchen sofort. */
function swLazyEval(code, name) { return eval(code + "\n//# sourceURL=" + name); }
const SW_TEIL = "\n//@@TEIL@@\n";
let _swMethodenP = null, _swTeile = null, _swFertig = null;
function _swTeilLauf() { const n = _swTeile.length; swLazyEval(_swTeile.shift(), "lazy/" + SW_LAZY.methoden + "#" + n); }
function _swAbschluss() { _swTeile = null; swLazyMeldung("sw-lazy"); if (_swFertig) { const f = _swFertig; _swFertig = null; f(); } }
function swMethoden() {
  if (swLazyDa("methoden")) return Promise.resolve();
  if (_swMethodenP) return _swMethodenP;
  return (_swMethodenP = fetch(SW_LAZY_BASE + SW_LAZY.methoden).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then((c) => new Promise((ok) => {
      if (swLazyDa("methoden")) { ok(); return; }
      _swTeile = c.split(SW_TEIL); _swFertig = ok;
      const idle = (f) => (globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 1000 }) : setTimeout(f, 16));
      const schritt = () => { if (!_swTeile) return; _swTeilLauf(); if (_swTeile.length) idle(schritt); else _swAbschluss(); };
      schritt();
    }), (e) => { _swMethodenP = null; if (/HTTP 404/.test(String(e && e.message))) swLazyMeldung("sw-lazy-fehlt"); throw e; }));
}
function swMethodenSync() {
  if (swLazyDa("methoden")) return;
  if (_swTeile) { while (_swTeile.length) _swTeilLauf(); _swAbschluss(); return; }   /* schon geholt, Häppchen laufen noch: Rest sofort */
  const x = new XMLHttpRequest();
  x.open("GET", SW_LAZY_BASE + SW_LAZY.methoden, false);
  x.send();
  if (x.status !== 200) { if (x.status === 404) swLazyMeldung("sw-lazy-fehlt"); throw new Error("Nachladen fehlgeschlagen: methoden (HTTP " + x.status + ")"); }
  _swTeile = x.responseText.split(SW_TEIL);
  while (_swTeile.length) _swTeilLauf();
  _swAbschluss();
}
/* sw-lazy: Paket ist da (Stile ergänzen). sw-lazy-fehlt: Paket gibt es nicht mehr – meist läuft noch die Seite von vor einem Update. */
function swLazyMeldung(n) { try { window.dispatchEvent(new Event(n)); } catch (_) { /* egal */ } }
(function () {
  if (globalThis.__swKeinVorladen) return;
  const los = () => { swMethoden().catch(() => setTimeout(los, 5000)); };
  setTimeout(() => { if (globalThis.requestIdleCallback) requestIdleCallback(los, { timeout: 4000 }); else los(); }, 1500);
})();
