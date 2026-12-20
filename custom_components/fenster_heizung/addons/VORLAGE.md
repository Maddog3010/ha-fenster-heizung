# Addon-Vorlage für die Schablone (Strom & Wärme next2)

Ein Addon bekommt die neue Seitenhülle (Kopf mit Lage-Satz, Bilanz, Einstellungen im gemeinsamen Blatt) vom Host, ohne selbst Lit oder die Hülle zu kennen.

## Vertrag
In der Definition, die `export default (api) => …` zurückgibt, steht neben `page` die Funktion `schablone(p, m)`:

```js
const schablone = (p, m) => {
  load(p); const D = S(p).d;
  if (!D) return { symbol: "robot", titel: "Mein Addon", satz: "Wird geladen.", bilanz: [], body: "" };
  return {
    symbol: "robot",                 // Name aus den Symbolen des Hosts
    titel: "Mein Addon",
    satz: "Ein Satz zur Lage, aus echten Werten.",
    bilanz: [{ titel: "Sauber", wert: "80", einheit: "%", art: "gut", vergleich: "4 von 5" }],  // art: gut | warnung | info, höchstens 4
    steuerung: "<div class=seg>…</div>",   // optional: Umschalter oben neben den Einstellungen
    body: "…",                              // das Hauptbild (HTML wie bisher, .card ohne Außenrand)
    details: "…",                           // optional: weiter unten
    verbunden: [["en", "energyMix", "liefert den Strom"]],   // optional: [Modul-ID, Symbol, Text]
    tipp: "…",                              // optional: Hinweis in der Seitenspalte
    einstellungen: "settings",              // optional: adxa-Aktion, die dein Modal öffnet (nur Administratoren sehen den Knopf)
  };
};
return { id: ID, page, schablone, modal, act, … };
```

* `page` bleibt für „Optik: wie bisher“ und den Tablet-Modus bestehen.
* Das Modal des Addons (`{ type: "adx", id }`) öffnet automatisch im gemeinsamen Blatt (Einstellungen-Blatt).
* Rückgabe `null` oder fehlendes `schablone`: der Host nimmt `page`.
* Bei jeder Änderung `addon.json` (build) und `CHANGELOG.md` im Addon anheben.
* Test: `tests/test_next2_saugroboter.py` ist die Vorlage (Mock über `_adDefs`, `_adX`, Prüfung von Bilanz, Blatt, Handy ohne Überlauf).
