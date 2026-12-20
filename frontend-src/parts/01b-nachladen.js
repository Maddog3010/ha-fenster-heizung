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
