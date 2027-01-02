# Dashboard-Quellen

`custom_components/fenster_heizung/frontend/panel.js` wird aus den Dateien in `parts/` gebaut.
Bearbeite die Teile, nicht `panel.js` selbst, und baue danach neu:

```
python3 frontend-src/build.py          # baut panel.js
python3 frontend-src/build.py --check  # prüft, ob panel.js aktuell ist
```

Die Teile sind nummeriert und werden in dieser Reihenfolge ohne Änderung aneinandergehängt.
Das Ergebnis ist byte-gleich zur bisherigen Einzeldatei (Zwischenschritt, ohne TypeScript oder Lit).

| Teil | Inhalt |
|---|---|
| 01-symbole | Symbole, Raumsymbole, Farben |
| 02-konstanten | Konstanten, Module, Vorlagen |
| 03-stile | CSS |
| 03f-stile-statistik, 12e5-statistik | Versions-Statistik: Popup (einmalig, freiwillig), Seite in Einstellungen → System, Daten-Dialog |
| 12e6-fehlerprotokoll | Fehler-Statistik: Fehlerprotokoll (Einstellungen → System), fehlgeschlagene eigene Befehle und Anzeigefehler melden; Build 2: Fehlerberichte senden (Zustimmung, Nachfrage, „weglassen“, Vorschau) |
| 03b-stile-raumkarte | CSS der Raumkarte 2.0 (Modul 1) |
| 04-kern | Grundgerüst der Komponente, Hilfsfunktionen |
| 05-modul1-fenster-heizung | Modul 1: Räume, Kopfkarte, Heizung, PV-Heizer |
| 05b-messraum, 05c-entfeuchter | Modul 1: Messraum, Luftentfeuchter |
| 05n-elektroheizer | Modul 1: Elektroheizer 2.0 – Einrichtungs-Assistent (Gerät, Raum, Leistung, Fertig), Liste unter Geräte › Elektroheizer mit PV-Regeln, Raum wechseln, Entfernen mit Rückgängig, Papierkorb, Leistung messen, Testlauf |
| 12cc3-n2-geraeteblatt, 03zy5b-stile-geraeteblatt | Modul 1: Geräte-Blatt für Luftentfeuchter und Elektroheizer (Stand, Bedienleiste, Karten, Woche, Themen), auch im Tablet-Modus; „Jetzt trocknen“, „Jetzt heizen“, „Wo steht er heute?“ |
| 05e-raumkarte | Modul 1: Raumkarte 2.0 – Raumbilder (7 Typen + Messraum), Temperatur-Ring, Heizplan-Band, Fenster-Uhr, Menü „⋯“ |
| 05d-grafik | Gemeinsame Grafik-Bibliothek: HD-Symbolsatz (41 Symbole, inkl. Haus-Bilder für Modul 19), Herkunfts-Ring, Prozentzeile, „noch ~ Min.“, Zuordnung alter Symbole |
| 03p-stile-kopf-szene, 05d2-kopf-szene | Kopfleiste Variante D (nur next, 2026.12.2n51): Vektor-Szene je Bereich hinter der Kopfleiste (Akzentfarbe, Wellen, Motiv, große Modulnummer), HD-Symbole in den Kopf-Knöpfen; wird nach jedem Neuaufbau über `_kdApply` auf die vorhandene Kopfleiste gelegt |
| 05f-haus-szene, 05g-grundriss, 05h-zeitleiste | Modul 1: Haus-Szene, Grundriss & Bewegung, „Warum?“ als Zeitleiste |
| 12m3b-grundriss-handy | Modul 0 · Handy-Ansicht (2026.11.4.1): Status-Leiste je Raum (Temperatur, Geräte, Melder, Lampen), Sonderfälle für kleine Räume; Werkzeugleiste fürs Handy steht in 12m2 (`_grNav`) |
| 05i-modul3-optik, 05j-modul3-fluss, 05k-modul3-szene, 05m-modul3-diagramme | Modul 3 Neue Optik: Stufe 1 (Kacheln 2.0, Doppelring, Preis-Skala), Stufe 2 (Energiefluss HD, Hinweise mit Bild und Knopf), Stufe 3 (Energie-Szene im Banner, Mini-Szene Startseite), Stufe 4 (Preisband, gespiegelte Balken, Solar-Kalender, Kosten-Treppe, Sparschwein, Verteilungs-Ring) |
| 02c-tablet-bilder, 12d2c-tablet-bilder | Tablet-Bilder (nur next, 2026.12.3n20): runde Scheiben, Vollbild-Szenen und Summen-Szenen als Zeichnungen (TM2IMG), Hilfen `_tm2Disc`, `_tm2Bleed`, `_tm2SumImg`, `_tm2House` für Modul 1, 3 und 19 |
| 02d-tablet-bilder-geraete | Tablet-Bilder für Modul 4 (nur next, 2026.12.3n22): Scheiben und hohe Kachel-Szenen je Geräteart (TM2GS), Hilfen `_tm2GsKey`, `_tm2GsDisc`, `_tm2GsTall` in 12d2c. |
| 02e-tablet-bilder-solar-muell | Tablet-Bilder für Modul 16 und 17 (nur next, 2026.12.3n23): Himmel, Scheiben und Dächer (TM2SP), Tonnen, Scheiben und Straße (TM2MU), Hilfen in 12d2c. |
| 02f-tablet-bilder-auto | Tablet-Bilder für Modul 8 (nur next, 2026.12.3n24): Scheiben und Szenen der Lademodi (TM2EV), Hilfen in 12d8. |
| 02g-tablet-bilder-wetter-abrechnung | Tablet-Bilder für Modul 9 und 20 (nur next, 2026.12.3n25): Scheiben (TM2WA.disc), Warnkacheln (tile) und Spartenszenen (scn), Hilfen in 12da. |
| 02h-tablet-bilder-lounge | Runde Bilder für die Sponsor-Lounge im Tablet-Modus (nur next, 2026.12.3n26), ergänzt TM2WA aus 02g. |
| 02i-tablet-bilder-speicher | Tablet-Bilder für Modul 13 (nur next2, 2027.1.1n13): Scheiben und Szenen der Betriebsarten, ergänzt TM2EV aus 02f. |
| 12fa-tablet-lounge | Sponsor-Lounge als Tablet-Modul (nur next, 2026.12.3n26): Kopfband, Reiterleiste, Seiten der Lounge mit runden Bildern. |
| 03zy9c-stile-system, 12cy6-n2-system | Einstellungen › System (2027.1.1n31): Übersicht, Sichern & Wiederherstellen, Änderungsverlauf, Geräte prüfen, Programmfehler, Daten & Umfragen, Versionen & Updates |
| 03zy9d-stile-module, 12x3-module-seite | Einstellungen › Module (2027.1.1n31): Liste nach Themen und der gemeinsame Aufbau jeder Modul-Seite (`_msUmbau` ordnet die vorhandenen Felder in Zustand, Reiter, Karten; Aktionen mit Präfix `mzx`) |
| 03k2-stile-tablet-kacheln, 12d2b-tablet-kacheln | Tablet-Startseite Farb-Kacheln (nur next, 2026.12.3n19): Modulfarbe, Szene, Wert und Mini-Grafik je Kachel, Räume nach Temperatur (`_tm2TC`), Hinweise mit Restzeit; nur Tablet-Modus und neue Optik |
| 05l-szenen-stile | Sponsor-Extra W7: Haus-Stile und Himmel-Themen für die Szenen in Modul 1 und 3 |
| 06-ereignisse-raumoptionen | Ereignisse, Aktionen, Raumeinstellungen |
| 07-assistent-diagnose | Einrichtungsassistent, Diagnose, Berichte |
| 08-module-einstellungen-personen | Modul-System, Einstellungen, Personen & Standort |
| 09-store-integrationen | Store, Herstellerprofile, Integrationen |
| 10a-modul8-laden, 10b-modul8-planung, 10c-modul8-statistik | Modul 8: Heute, Schnellstart, Statusleiste, Einrichtungs-Check · Ladeplan (zeichnet den Plan aus dem Backend) · Ladestatistik |
| 10i-modul8-ueberschuss, 10j-modul8-tablet, 10k-modul8-kilometer, 10l-modul8-pdf | Modul 8 v0.9 Build 4: Überschuss-Balken mit eingestellter Leistung, Start/Stopp-Restzeit, Überschuss-Vorschau, Strompreis-Chip · Tablet-Wandansicht „Laden“ · Kilometer &amp; Verbrauch in der Statistik · Ladenachweis als PDF (eigener kleiner PDF-Schreiber) |
| 10d-modul8-fahrzeuge, 10e-modul8-wallbox | Modul 8: Fahrzeuge mit eigenen Sensoren und Aussehen, Karten, Fahrzeug ohne Karte, Auto-Szene · Wallbox-Karte, Laderegelung, Einstellungen |
| 11-modul4-geraetestrom | Modul 4 (Gerätestrom) |
| 12-beta-module | Beta-Module (Prognose, Wartung, Batterie, Tarif, Sicherheit, Pool, Wetter, Garten, Rollläden, Wärmepumpe, Lüftung) |
| 12e-sponsor, 12f-lounge | Sponsor-Schlüssel und Verwaltung, Sponsor-Lounge mit „Sponsor werden“, Sponsor Max (Morgen-Briefing, Jahres-Poster) |
| 12w-katalog | Einstellungs-Katalog, Suche, Änderungsverlauf, Hilfe, Prüfregeln |
| 12x-messwerk | Messwerk: alle Sensoren, genutzt in, Prüfung |
| 12y-sensorsuche | Sensorsuche S1 Vorschläge, S2 Nach Raum, S4 Filter, Zuordnen im Messwerk |
| 12h-fluss, 12h2-fluss-optik, 12h3-fluss-strom | Modul 19 Hausfluss: Brett, Leuchtlinien, Herkunfts-Ring, Anordnen (v0.7) · Lichtband-Banner, Themen, Handy-Ansichten, Tablet-Wand (v0.8) · Strom-Reiter, Vorlagen, Gruppen-Kachel, Tageswerte (v0.9) |
| 12v-wetter-optik | Modul 9 Neue Optik: Wetter-Szene als Banner, Warnkacheln 2.0, Stufenfarben (v0.7) · 48-Stunden-Zeitleiste, Ablaufkarten, Verstanden/Aussetzen (v0.8) |
| 12s-solar | Modul 16 Neue Optik: Sonnenbogen-Banner, Kacheln 2.0, Prognose und Ertrag je Stunde, beste Zeit mit Geräten, Verlauf |
| 12s2-solar-v1 | Modul 16 v1.0: Anlagen einzeln, Startkachel, Tablet-Wand, Einrichtungs-Check, Sensoren, Vorschlag Ertragssensor |
| 13-modul2-warmwasser-modul3-energie | Modul-Seiten, Modul 2 und Modul 3 |
| 14-registrierung | Registrierung der Komponente |
