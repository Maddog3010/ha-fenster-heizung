# Modul-Schema

Jedes Modul der neuen Oberfläche ist nach demselben Schema gebaut. Quelle ist das **Modulregister**
`frontend-src/parts/12c0-n2-modulregister.js` (`N2_MODULE`, eine Zeile je Modul). Geprüft wird das Schema mit
`.github/scripts/modul_pruefen.py`:

- bei jedem `python3 frontend-src/build.py` als Warnung,
- bei `python3 frontend-src/build.py --check` (vor jedem Push) als Fehler,
- in der Testsuite durch `tests/test_next2_modulschema.py`.

Neue Module legt `frontend-src/neues_modul.py` gleich richtig an.

## Die 14 Regeln

| Regel | Was gilt | Wie das Skript prüft |
|---|---|---|
| **R1 · Steckbrief** | ID aus zwei Kleinbuchstaben, eigene Nummer, Name, Kurzname, Symbol, Satz | Eintrag in `MODS` (02-konstanten.js), ID und Nummer eindeutig |
| **R2 · Farbe** | eigene Modulfarbe | Eintrag in `frontend-next2/src/tokens.ts` (`MODULE`) |
| **R3 · Version** | Versionsnummer mit Verlauf | `MV` in 02-konstanten.js |
| **R4 · Register** | eine Zeile im Modulregister, keine festen Modullisten in `_n2Sync` | jedes Modul aus R1 steht dort und umgekehrt |
| **R5 · Eigene Datei** | eine Teil-Datei je Modul, erste Zeile `/* ==== … Modul N Name … */` | Datei aus dem Register existiert, gehört nur diesem Modul, Kopf passt |
| **R6 · Namen** | `_n2<Id>An()` und `_n2<Id>Page()`, `<Id>` = ID mit großem Anfangsbuchstaben | beide Methoden in der eigenen Datei |
| **R7 · Schablone** | Seite ist `<sw-modulseite>` mit `modul`, `symbol`, `titel`, `satz` | Attribute stimmen mit dem Register überein |
| **R8 · Bilanz** | `<sw-bilanz slot="bilanz">` mit höchstens 4 Werten | Element vorhanden |
| **R9 · Leerzustand** | ohne Daten trotzdem Kopf mit Satz, kein Fehler | neue Module: `this._n2Leer(R, "…")`; der Test öffnet die Seite ohne Daten |
| **R10 · Einstellungen** | der Knopf öffnet ein Blatt, nur für Administratoren | `blatt: "eigen"`: `einstellungen data-n2act` an der Seite; `blatt: "gemeinsam"`: ID in `N2_MS_HAUS` |
| **R11 · Symbole** | nur Symbole aus der Symbol-Bibliothek | Name in `kern-symbole.json` oder `SW_GX_REST` |
| **R12 · Test** | eigene Testdatei: Seite, Einstellungen, iPhone ohne seitlichen Überlauf | Testdatei aus dem Register nennt die ID und „iphone“ |
| **R13 · Protokoll** | wer von selbst schaltet, sagt warum und wie es zurückgeht | `protokoll` im Register; Datei enthält Einträge, Gründe und Rückwege |
| **R14 · Raum-Karte** | was ein Modul zu einem Raum zu sagen hat, liefert es selbst | `raum` im Register: Datei, die `raum.karte` anbietet, oder `"nein"` |

**R14 im Einzelnen (N9).** `register.anbieten("raum.karte", "<modul>", fn, rang=…)` mit `fn(raum, entitäten)`. Die Antwort ist
`{"modul", "titel", "symbol", "zeilen": [{"s", "t", "u", "w", "art", "ent"}]}`, eine Liste davon oder `None`, wenn das Modul in diesem
Raum nichts hat. Räume und Geräte kommen immer aus `kern/raeume.py`, nie aus einer eigenen Liste.

**R13 im Einzelnen (N7).** Schaltet ein Modul von selbst, schreibt es über `protokoll(hass, modul, handlung, titel, unter, …)`
(`kern/protokoll.py`) einen Eintrag: Gruppe `g` (was geschaltet wird), `satz`, `gruende` (Bedingungen mit Soll und Ist). Lässt sich
die Entscheidung zurücknehmen, steht in `rueck`, was dann passiert und bis wann, und `wege()` liefert die Funktionen für „Rückgängig“
und „Wieder automatisch“. Sicherheit (Legionellen, Verbrühschutz, § 14a, Hausanschluss) bekommt nie einen Rückweg. Hat inzwischen jemand
von Hand umgestellt, wirft der Rückweg `Geaendert("Schon geändert um 9:40 Uhr")`. Die Rückwege werden in `tests/ha` im echten
Home Assistant getestet.

## Das Register

```js
static N2_MODULE = {
  fh: { titel: "Fenster & Heizung", symbol: "radiator", datei: "12cc-n2-fenster.js", blatt: "eigen", test: "test_next2_fenster.py", immer: true },
  bt: { titel: "Batteriespeicher", symbol: "battery", datei: "12cj-n2-batterie.js", blatt: "gemeinsam", test: "test_next2_batterie.py" },
  …
};
```

| Feld | Bedeutung |
|---|---|
| `titel`, `symbol` | Titel und Symbol der Seite (auch der Titel im schmalen Kopf am Handy) |
| `datei`, `test` | eigene Teil-Datei unter `frontend-src/parts/`, eigene Testdatei unter `tests/` |
| `blatt` | `"eigen"` (eigenes Einstellungen-Blatt) oder `"gemeinsam"` (Modul-Blatt mit Status, Ein/Aus, Haus-Werten) |
| `an` | nur wenn abweichend: Name der Prüfmethode (sonst `_n2<Id>An`) |
| `immer` | Seite steht ohne Prüfung in der Schablone (so war es bei den ersten neun Modulen) |
| `protokoll` | Backend-Datei mit den Entscheidungen (R13), `"nein"`, wenn das Modul nichts schaltet |
| `raum` | Backend-Datei mit `raum.karte` (R14) oder `"nein"` |
| `direkt` | neue Module: Die Seite wird direkt aus dem Register gezeichnet, ohne alte Ansicht |
| `seite: false` | keine Seite der Schablone (Start) |
| `fest` | Seite in `frontend-src/module/<id>.js` mit der Hülle `12cp-n2-modul-huelle.js` (heute nur Saugroboter); geprüft werden Farbe, Version, Schablone, Test und Raum-Karte |
| `ausnahme` | Grund, warum das Modul (noch) abweicht |

Bausteine für neue Module: `_n2SchabloneAn()` (gleiche Prüfung), `_n2Reg(id)`, `_n2Kopf(R, satz)` (Attribute der Seite aus dem
Register) und `_n2Leer(R, satz)` (gleicher Leerzustand).

## Ausnahmen

Ausnahmen gibt es nur für Module, die es beim Einführen des Schemas (21.12.2026, 2027.1.1n2) schon gab, höchstens fünf. Die Liste
darf nur kürzer werden. Ein neues Modul bekommt keine Ausnahme.

| Modul | Grund |
|---|---|
| st Start | Startseite: eigene Bauart („Heute“), keine Modulseite |
| lu, rb, wp, pl | Entwurfsseite (N4.13): vier Module teilen eine Seite, bis sie ausgebaut sind |

## Neues Modul in fünf Minuten

```sh
python3 frontend-src/neues_modul.py bs 24 "Beispiel" --kurz "Beispiel" --symbol modules --satz "Zeigt ein Beispiel"
cd frontend-next2 && npm run build && cd ..     # Modulfarbe in zz-next2.js
python3 frontend-src/build.py
python3 -m pytest -q tests/test_next2_beispiel.py
```

Das Skript legt an:

- die Teil-Datei `12cz<id>-n2-<name>.js` mit `_n2<Id>An`, `_n2<Id>Daten` und `_n2<Id>Page` (Leerzustand, Kopf, Bilanz),
- die Testdatei `tests/test_next2_<name>.py` (Seite, Leerzustand, Einstellungen-Knopf, iPhone).

Außerdem ergänzt es:

- den Steckbrief in `MODS` (Beta, In Entwicklung) und die Version 0.1 in `MV`,
- die Modulfarbe,
- die Zeile im Register (`direkt: true`),
- das gemeinsame Einstellungen-Blatt (`N2_MS_HAUS`).

Danach prüft es das Ergebnis. Dann `_n2<Id>Daten` mit echten Werten füllen und den Test erweitern. Das Modul erscheint, sobald
es unter Einstellungen › Module eingeschaltet ist.
