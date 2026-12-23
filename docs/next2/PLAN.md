# Plan next2 – Neuaufbau Strom & Wärme

Stand 19.12.2026 · Grundlage: Konzept „Was next wirklich neu macht“ und Plan next2 (2. Fassung, PDF).
Dieser Plan ist die Arbeitsliste: Jede neue Sitzung liest hier, welcher Schritt dran ist, und hakt ihn nach dem Push ab.

## Spielregeln

- Zweig `next2`, abgezweigt von next 2026.12.3n51 (`d9b76aa`). main, beta und next laufen weiter.
- Kein Release, keine Tags auf next2, bis alles fertig ist. Erster Release in N6.6 als Vorabversion für Sponsor Max – zugleich der erste Test durch Maddog3010.
- Getestet wird bis dahin nur automatisch: Python-Tests, Bild-Tests (iPhone, iPad, Fire-Tablet, iMac; hell/dunkel), WebKit.
- next bekommt weiter Fehlerbehebungen und neue Funktionen. next2 holt sie etwa wöchentlich und vor jeder Modul-Welle per Sync-Schritt (Paket `n2-sync-…`). Neue Funktion in einem schon umgebauten Modul → Nachbau-Schritt „N4.x+“.
- Versionen intern: `2026.12.3x1`, `x2` … (x zählt überall wie next). Die Release-Version wird in N6.6 festgelegt.
- Ein Schritt je Sitzung nach Kontingent (S klein, M normal, L = zwei Sitzungen). Ablauf: bauen → Tests grün → Vorschau/Bericht → „Ja“ → Push.
- Jeder Commit: Zeile `Paket: n2-…`; jedes Paket in `pakete.yml` (kanal: next2); `python3 .github/scripts/paket_pruefen.py` vor jedem Push.
- Neue Wünsche für die neue Oberfläche → `docs/next2/NACHHER.md`, nicht mitten im Umbau.

## Entscheidungen

| # | Frage | Entscheidung |
|---|---|---|
| 1 | Seitenleiste am Desktop | Ja; Handy bekommt in N13b eine Leiste unten (vorher: n51-Banner) |
| 2 | Technik | Lit + TypeScript, Build mit esbuild; Altcode bleibt bis zum Umzug JS |
| 3 | Tagesplan | Ja, Kern-Fähigkeit `plan.heute` |
| 4 | Ruhiger Modus | „Ruhig“ ist Standard |
| 5 | „Wie bisher“-Schalter | entfallen je Modul beim Umzug, Rest in N6.2 |
| 6 | Reihenfolge | A: 3, 4, 19 · B: 1, 8, 2 · C: 9, 14, 16 · D: alle übrigen |
| 7 | Befehle | eigene Muster; Assist später, nicht Teil von next2 |
| 8 | Anfang | N0 + N1 zuerst, dann N2 |
| 9 | Testen | erst wenn alles fertig ist (kein zweites HA) |
| 10 | next während des Umbaus | läuft weiter, auch mit neuen Funktionen; Sync nach next2 |
| 11 | Versionen | Zeichen x, nur intern |
| 12 | Rückgängig | nur Administratoren; „Warum?“ lesen dürfen alle |
| 13 | Protokoll | 30 Tage |
| 14 | Optik „Glas“ | Grundlage und Symbole direkt nach N7 (N13a), Rest in N13b; alter Look entfällt, schwache Tablets ohne Durchsicht |
| 15 | Release | heißt 2027.1.1, auch wenn er erst im Februar erscheint; 2026.12.3 erscheint nicht einzeln |
| 16 | Modulstände | alle 2.0 Build 1; 13 stabil, Beta: 10, 15, 18, 21, 23; ausgeblendet bis nach dem Release: 5, 6, 7, 12, 13 |
| 17 | Modul 0 | entfällt, Räume legt man unter „Räume“ an; seine fünf Max-Addons fallen weg (vier Wochen vorher ankündigen, Hotfix 2026.12.2.x) |
| 18 | Für alle | Hausplan mit Vorschlägen, „Warum?“ und Rückgängig, Räume, Einstellen in Sätzen, Grundbericht, Komfort-Note |
| 19 | Sponsor | Hausplan steuern, Ziele, Vorjahresvergleich, PDF-Bericht, automatische Profile, Energie-Coach |
| 20 | Max | Cockpit, Wächter, „Woche voraus“, Zeugnis mit Verlauf, Heizkosten je Raum, Morgen-Briefing, Zeitreise und Belegung je Raum, eigenes Foto hinter dem Glas |
| 21 | Vorlagen | nur Module 1, 2, 8, 9; die übrigen stabilen Module nur Sätze, Beta-Module behalten ihre Blätter |
| 22 | Urlaub | nur als Haus-Profil (= Urlaub der Anwesenheit), nicht als Vorlage |
| 23 | 3D-Haus | schon in N13a; Raumbilder und Diagramme in N13b |
| 24 | Sponsor-Farbverläufe | tönen das ganze Zimmer statt nur den Kopf |
| 25 | Schwache Geräte | von selbst Karten ohne Durchsicht; wählbar automatisch, klar, dicht (je Gerät) |
| 26 | Haus im Kopf | zeigt Tag und Abend und dazu das Wetter |
| 27 | Addon-Katalog | entfällt; Module 17, 18, 20, 21 werden fest eingebaut, alles Übrige fällt weg |
| 28 | Logo | Flamme in Glas-Optik, Entwurf A (`docs/next2/logo/logo.svg`) |
| 29 | Räume ohne Heizung | erlaubt, auch ohne Fenster; ohne Komfort-Note und nicht in Modul 1 |
| 30 | Gelöschte Räume | 30 Tage wiederherstellbar, danach endgültig weg |
| 31 | Bereiche in Home Assistant | werden nie geändert |
| 32 | Modul 0 | entfällt mit den Max-Addons WLAN, Leitungen, Pakete, Fahrzeuge und Möbel Nordisch; Ankündigung im Hotfix 2026.12.2.x auf Ansage, vier Wochen vor dem Release |
| 33 | Hausplan nach dem Update | steuert nichts: Geräte „vorschlagen“, Akku „zeigen“; war der Haus-Autopilot aus, alles „zeigen“. „Steuern“ gibt nur ein Administrator frei, je Gerät |
| 34 | Not-Aus | jeder darf ihn drücken, wieder einschalten nur ein Administrator |
| 35 | Ruhezeit | bei bestehenden Installationen aus, das Haus fragt einmal; neue: 22:00–6:30 Uhr |
| 36 | Rangfolge im Hausplan | Komfort und Sicherheit (fest), Ziel des Autos, Akku für den Abend, Warmwasser, Geräte, Einspeisen (bis auf das Erste umsortierbar) |
| 37 | Modul 1, Raum antippen | Raum-Blatt in Modul 1 mit Verweis zu „Räume“ |
| 38 | Modul 1, Regeln | gelten fürs Haus, jeder Raum darf abweichen; Pausenzeit entfällt, Pausen-Sensoren werden nur gelöscht, wenn nichts sie nutzt |
| 39 | Modul 1, Wärme | kWh für alle, Euro je Raum nur Max; Automatik verschiebt das Ziel zusammen um höchstens 2 °C |
| 40 | Messräume | ziehen nach „Räume“ um; Luftentfeuchter bleibt in Modul 1, bis Modul 5 fertig ist |

## N0 Vorbereitung

- [x] **N0.1 Zweig & Buchführung** (S) – Zweig next2 von next anlegen; Versionsschema (Vorschlag `…x1, x2`) in Update-Prüfung bekannt machen; `pakete.yml`-Bereich next2; Prüfskript kennt next2; CHANGELOG-Abschnitt; `docs/next2/PLAN.md`  
  _Fertig, wenn:_ Zweig auf GitHub, Prüfskript grün, Plan mit Häkchen im Repo
- [x] **N0.2 Werkzeug: TypeScript, Lit, esbuild** (M) – Ordner `frontend-next2/`; `build.py` ruft esbuild; fertige Datei liegt weiter in `frontend/` (HACS braucht sie gebaut); `--check` für CI  
  _Fertig, wenn:_ ein „Hallo“-Element erscheint in panel.js; Build-Prüfung grün
- [x] **N0.3 Testgerüst & Ausgangswerte** (M) – Playwright-Testumgebung aus den Vorschau-Skripten als festen Test; Bild-Vergleich für 4 Seiten; Ist-Werte messen: Ladezeit, Neuaufbauten je Minute  
  _Fertig, wenn:_ Messbericht Ist; Bild-Tests laufen mit pytest

## N1 Fundament

- [x] **N1.1 Design-Tokens** (M) – `--sw-*`-Variablen: Flächen, Bedeutungs- und Modulfarben, Schrift (6 Stufen), Abstände, Rundungen, Schatten, Bewegung; hell/dunkel; HA-Themen dürfen überschreiben  
  _Fertig, wenn:_ Token-Übersicht als Testseite, hell und dunkel
- [x] **N1.2 Bausteine I** (M) – Kennzahl (4 Zustände), Chip, Knopf, Umschalter, Schalter, Etikett, Symbol (nutzt `_gx`)  
  _Fertig, wenn:_ Baustein-Seite + Bild-Tests
- [x] **N1.3 Bausteine II** (L) – Liste/Listenzeile, Ring, Diagramm Linie und Balken mit Antippen, Leerzustand, Lädt, Fehler  
  _Fertig, wenn:_ Baustein-Seite + Bild-Tests
- [x] **N1.4 Blatt & Rückmeldung** (M) – Seitenblatt (Desktop) / Blatt von unten (Handy), Rückmeldung mit Rückgängig, Speichern-Leiste  
  _Fertig, wenn:_ Blatt auf allen drei Größen bedienbar, Tastatur inklusive
- [x] **N1.5 Daten-Schicht** (L) – Store mit gezielter Entitäts-Beobachtung; Backend: Abo-Befehl je Modul (`subscribe`) als Grundlage; Zwischenspeicher  
  _Fertig, wenn:_ ein Testmodul aktualisiert nur seine Zahl – Neuaufbauten messbar weniger
- [x] **N1.6 Fehlergrenze & Messung** (S) – Fehlerfläche je Modul, Anbindung ans Fehlerprotokoll; Messpunkte in die Versions-Statistik  
  _Fertig, wenn:_ absichtlicher Fehler legt nur ein Modul lahm

> **H1 · Vorschau nach N1.6: Bilder aller Bausteine in iMac-, iPad-, iPhone- und Fire-Tablet-Größe; Messwerte vorher/nachher** – ✓ erledigt (2026.12.3x10, `docs/next2/Vorschau_H1.pdf`)

## N2 Neue Hülle

- [x] **N2.1 Hülle & Router** (L) – Grundgerüst der neuen Hülle; Seitenwechsel ohne Neuaufbau; alte Module laufen im Inhaltsbereich (Insel)  
  _Fertig, wenn:_ alle Module erreichbar wie vorher
- [x] **N2.2 Seitenleiste Desktop** (M) – Heute, Favoriten (mit Meldungspunkt), Alle N; unten Labs, Store, Einstellungen, Sponsor; Logo mit „N“ → Info; einklappbar  
  _Fertig, wenn:_ Seitenleiste ab 1024 px, Favoriten synchron mit Banner
- [x] **N2.3 Kopf & Handy-Banner** (M) – Schlanker Kopf (Titel, Suche, Wetter-Chip, Glocke, Profil); n51-Banner in die Hülle übernommen; Tablet-Modus und Anpassen ins Profil-Menü  
  _Fertig, wenn:_ Kopf am Desktop ≤ 64 px; Handy wie n51
- [x] **N2.4 Mitteilungszentrale** (M) – Glocke mit Reitern Wichtig · Hinweise · Neuigkeiten · Verlauf; alle Hinweisquellen (`_hzHints`, Module, Update, Umfrage) sammeln  
  _Fertig, wenn:_ keine Hinweis-Fenster mehr außerhalb der Glocke
- [x] **N2.5 Ruhiger Modus** (M) – Lebendig / Ruhig / Nur Wichtiges; Advent, Sponsor-Hinweise, Telemetrie- und Assistent-Frage danach steuern; „Update installiert“ als Chip  
  _Fertig, wenn:_ Tabelle aus dem Konzept vollständig umgesetzt
- [x] **N2.6 Suche** (M) – ⌘K / Strg+K, am Handy im „⋯“; findet Module, Reiter, Einstellungen, Sensoren (Messwerk „genutzt in“)  
  _Fertig, wenn:_ Suche findet jede Einstellungszeile
- [x] **N2.7 Befehle** (M) – Befehlslisten je Modul; Muster für Uhrzeit, Prozent, Ziffern; Bestätigung mit Zeitraum/Kosten  
  _Fertig, wenn:_ „Auto bis 7 Uhr laden“, „Ich bin weg“, „Warmwasser jetzt“ funktionieren

> **H2 · Vorschau nach N2.7: Bilder und Bildfolgen von Rahmen, Glocke, Ruhigem Modus und Suche** – ✓ erledigt (2026.12.3x17, `docs/next2/Vorschau_H2.pdf`)

## N3 Heute 2.0

- [x] **N3.1 Kern-Fähigkeit plan.heute** (L) – Backend: Module 4, 6, 8, 9, 13, 14, 16 melden geplante Ereignisse (Start, Ende, Art, Modul); Lage-Satz aus Fähigkeiten  
  _Fertig, wenn:_ Plan liefert echte Ereignisse aus deiner Anlage; Tests
- [x] **N3.2 Startseite Desktop** (M) – Lage-Satz, 4 Kennzahlen, Hinweise mit Aktion, Schnellaktionen, Räume, Läuft gerade, Woche; Karten ein/aus und verschiebbar  
  _Fertig, wenn:_ Startseite nach Entwurf, alte Kachelwand entfällt
- [x] **N3.3 Tagesplan & Handy** (M) – Tagesplan-Baustein (Zeitachse Desktop, Liste Handy), Heute/Morgen, Antippen öffnet Modul; Startseite am Handy  
  _Fertig, wenn:_ Tagesplan auf allen Größen

## N4 Modulseiten · Wellen A und B

- [x] **N4.0 Modul-Schablone** (L) – Kopf, Bilanz, Hauptbild, Details, Seitenspalte „Verbunden mit“; Tablet-Anordnung derselben Teile; Einstellungen-Knopf öffnet Blatt  
  _Fertig, wenn:_ Schablone mit Testmodul auf drei Größen
- [x] **N4.1 Energie · 3** (L) – Bilanz, Tagesverlauf, Herkunft, Kosten-Treppe, Verbraucher, Verbunden mit; Tablet-Teil; „wie bisher“ entfällt  
  _Fertig, wenn:_ Modul 3 komplett in neuer Technik
- [x] **N4.2 Gerätestrom · 4** (L) – Geräte, Läufe, bestes Fenster; Einstellungen mit Reitern Geräte · Preise · Akku-Kosten · Darstellung · Meldungen  
  _Fertig, wenn:_ langer Dialog ersetzt
- [x] **N4.3 Hausfluss · 19** (L) – Fluss-Bild als Hauptbild (Bewegung bleibt durchgehend), Zeitreise, Strom-Reiter; Tablet-Wand  
  _Fertig, wenn:_ kein Flackern, Linien stabil
- [x] **N4.4 Fenster & Heizung · 1** (L) – Teil a ✓ (Räume, Warum-Zeitleiste, Heizplan heute, Pausenzeit), Teil b ✓ (Heizer-Bericht, Luftentfeuchter; Messräume und Grundriss bleiben als Raumansichten) – – Räume, Warum-Zeitleiste, Zeitplan, Grundriss, Bericht, Entfeuchter, Messräume (zwei Sitzungen)  
  _Fertig, wenn:_ Modul 1 komplett
- [x] **N4.5 E-Auto · 8** (L) – Teil a ✓ (Register Laden), Teil b ✓ (Planung, Statistik, Fahrzeuge in der Schablone; Einstellungen im Blatt) – Laden, Planung, Statistik, Fahrzeuge, Wallboxen, Unterwegs (zwei Sitzungen)  
  _Fertig, wenn:_ Modul 8 komplett
- [x] **N4.6 Warmwasser · 2** (M) – Speicher, Zirkulation, Legionellen, Verlauf  
  _Fertig, wenn:_ Modul 2 komplett

> **H3 · Vorschau nach N4.3: Welle A mit realistischen Testdaten – Schablone prüfen, bevor 15 Module folgen** ✓ (docs/next2/Vorschau_H3.pdf)
> Entscheidungen zu H3: Nacharbeit vor N4.4 (H3.1) · schmale Kopfzeile am Handy · gemeinsames Einstellungen-Blatt als eigener Schritt (H3.2) vor N4.4

## N4 Modulseiten · Wellen C und D

- [x] **N4.7 Wetter · 9** (M) – Warnungen, Zeitleiste, Vorsorge, Quellen  
  _Fertig, wenn:_ Modul 9 komplett
- [x] **N4.8 Stromtarif · 14** (M) – Preiskurve, Fenster je Gerät, Preisalarm  
  _Fertig, wenn:_ Modul 14 komplett
- [x] **N4.9 Solar-Prognose · 16** (M) – Kurve Prognose/Ertrag, Treffsicherheit, Startempfehlungen  
  _Fertig, wenn:_ Modul 16 komplett
- [x] **N4.10 Haus & Grundriss · 0** (L) – Grundriss, Baukasten, Etagen in der Schablone (Baukasten bleibt Werkzeugseite)  
  _Fertig, wenn:_ Modul 0 in der Hülle, Baukasten bedienbar
- [x] **N4.11 Batterie 13 · Abrechnungen 20** (M) – Akku-Plan; Verträge, Zähler, Rechnungen  
  _Fertig, wenn:_ beide komplett
- [x] **N4.12 Sicherheit 11 · Wartung 15** (M) – Melder, Alarm, Grundriss; Wartungsliste  
  _Fertig, wenn:_ beide komplett
- [x] **N4.13 Lüftung 5 · Rollläden 6 · Wärmepumpe 7 · Pool 12** (M) – in der Schablone, soweit gebaut; Konzeptseiten als Schablonen-Seite  
  _Fertig, wenn:_ alle vier in der Hülle
- [x] **N4.14 Garten 10 · Müll 17 · Licht 18** (M) – Gartenplan, Abholtermine, Lampen/Szenen  
  _Fertig, wenn:_ alle drei komplett
- [x] **N4.15 Addons: Musik 23 · Saugroboter 21** (M) – Addon-Vertrag für die Schablone; beide Addons umgestellt  
  _Fertig, wenn:_ Addon-Vorlage für künftige Addons
- [x] **N4.16 Seiten außerhalb der Module** (M) – Labs, Store, Sponsor-Lounge, Max-Cockpit, Personen & Standort in der Hülle  
  _Fertig, wenn:_ kein Bereich mehr im alten Rahmen

## N5 Einrichten & Einstellen

- [x] **N5.1 Einstellungen je Benutzer** (M) – Speicher je HA-Benutzer im Backend; die 47 Browser-Werte übernehmen (einmalig); Favoriten/Reiter auf allen Geräten gleich  
  _Fertig, wenn:_ Favorit am iMac erscheint am iPad
- [x] **N5.2 Haus-Werte an einem Ort** (M) – Energiequellen, Preise, Wetterquelle, Personen nur unter Haus; Module zeigen Verknüpfung mit aktuellem Wert  
  _Fertig, wenn:_ keine doppelten Felder mehr
- [x] **N5.3 Einstellungen am Ort** (L) – Jedes Modul öffnet sein Blatt; zentrales Menü (Einstellungen 3.0) öffnet dasselbe Blatt  
  _Fertig, wenn:_ eine Fassung jeder Einstellung
- [x] **N5.4 Einrichtung I** (M) – Sensor-Vorschläge je Rolle (Einheit, Geräteklasse, Name, bekannte Integrationen), Sicherheit „sicher / prüfen / 2 Kandidaten“  
  _Fertig, wenn:_ Assistent findet deine eigenen Sensoren
- [x] **N5.5 Einrichtung II** (M) – Vorzeichen-Prüfung live, wachsendes Fluss-Bild, Module wählen; Hinweis „N Module warten“  
  _Fertig, wenn:_ neue Installation in ~3 Minuten nutzbar
- [x] **N5.6 Assistent mit den Bausteinen** (S) – Fluss-Bild, Vorzeichen live, „N Module warten“, Preise aus Haus im Einrichtungsassistenten  
  _Fertig, wenn:_ Assistent und Haus-Blatt zeigen dasselbe

> **H4 · Vorschau nach N5.5: Einrichtung in der Testumgebung als Bildfolge**

## N6 Aufräumen & Release

- [x] **N6.1 Laden nach Bedarf** (L) – esbuild teilt Hülle und Modul-Pakete; Bilder als Dateien mit Versionsnamen; Update ohne „Neu laden“  
  _Fertig, wenn:_ Startseite ≤ 0,2 MB gepackt (Ziel)
  - [x] **N6.1a** Nachladepakete einführen, Tablet-Bilder und -Stile ausgelagert (Hash im Dateinamen, Wiederholung bei Fehler)
  - [x] **N6.1b** Methoden-Nachladepaket: Kern nur mit Startmethoden, Rest nachgeladen, Platzhalter als Sicherheitsnetz (Test: jede Methode genau einmal)
  - [x] **N6.1c** Stile ins Paket (Kern-Stile für die Startseite), fehlendes Paket nach Update → einmal von selbst neu laden; Start 1,50 → 0,32 MB gepackt. Ziel ≤ 0,2 MB wandert nach N6.2 (schlankere Startseite)
- [x] **N6.2 Altcode entfernen** (M) – `vnext()`, „wie bisher“-Zweige, alte Render-Pfade und Kniffe löschen  
  _Fertig, wenn:_ panel.js deutlich kleiner, alle Tests grün; Start ≤ 0,3 MB gepackt (aus N6.1; 0,2 MB erst mit Tablet-Umbau und Ersatz für „Anpassen“)
  - [x] **N6.2a** „Wie bisher“-Schalter (Start, Solar, Wallbox, Hausfluss-Symbole, Grundriss, Geräte, Modul 3, Tablet) und Next-Weichen entfernt, tote Methoden gelöscht; Werkzeug `frontend-src/vereinfachen.mjs`, Abdeckungsmessung `SW_COVER`
  - [x] **N6.2b** Start verschlanken: Symbol-Bibliothek geteilt (31 Start-Symbole im Kern), Store-Punkt mit dem Paket, Messung nur bis zum Paket; Start 316 → 287 KB gepackt
- [x] **N6.3 Hell & Barrierefreiheit** (M) – Helles Thema prüfen; Tastatur, Fokus, Kontrast 4,5 : 1, Status nie nur Farbe  
  _Fertig, wenn:_ Durchgang auf allen Seiten
- [x] **N6.4 Tests & Leistung** (S) – Bild-Tests für jede Seite in 3 Größen × hell/dunkel; Messwerte gegen Ziele  
  _Fertig, wenn:_ Bericht Ist → Ziel
  - [x] **N6.4a** Testseiten warten auf den fertigen Start statt fest 1,5 s (Suite 19 → 13 Min.); Musterhaus aus den Modul-Testdaten; Rundgang über alle Module, Reiter, Einstellungen-Blätter, Tablet-Wände und „Anpassen“ (hell/dunkel, iMac/iPhone)
  - [x] **N6.4b** Neuzeichnen nur, wenn sich gelesene Sensoren ändern (Suchen gemerkt, 30-s-Sicherheitsnetz); Nachladepaket in Häppchen – längste Blockade gedrosselt 436 → 219 ms
- [x] **N6.5 Doku** (M) – README, CHANGELOG, Bedienungsanleitung-Teil für next2, Release-Notes nach Vorlage  
  _Fertig, wenn:_ Texte fertig
- [x] **N6.6 Erster Release (Vorabversion)** (S) – Version festlegen; Vorabversion für Sponsor Max mit Ziel next2; du legst den Release an  
  _Fertig, wenn:_ Release erschienen, du kannst installieren  
  Erschienen am 21.12.2026: Release **2027.1.1n1** (Tag auf 645090c, Ziel `next2`, Pre-Release); Text aus `docs/next2/RELEASE_NOTES_VORAB.md`
- [ ] **N6.7 Nachbessern & Übergang** (L) – Fehler aus deinem Test beheben (weitere Vorabversionen nur dafür); danach next2 → next zusammenführen  
  _Fertig, wenn:_ dein „passt“; next2 wird das neue next
  - Nachbesserung 1 (21.12.2026, 2027.1.1n2): Seite springt nicht mehr nach oben, Einstellungen-Blatt flackert nicht (Paket `n2-ruhig`); dazu Modul-Schema mit Prüfskript (N6.7a, Paket `n2-modulschema`, Regeln in `docs/next2/MODUL_SCHEMA.md`).
  - Nachbesserung 2 (22.12.2026, 2027.1.1n3): Handy – „Fertig“ beim Anpassen, Suche unter der Statusleiste, Modul wechseln über den Titel (Paket `n2-handy`).

> **H5 · Abnahme nach N6.6: dein erster echter Test; Fehler gehen in N6.7**

## N7–N15 · NEXT2 – wirklich next

Grundlage: Konzept „NEXT2 – wirklich next“ (9. Fassung, 22.12.2026). Reihenfolge wie hier. Vor jedem Schritt eine Vorschau als PDF. Hochgeladen wird nicht einzeln, sondern alles zusammen als 2027.1.1n4, wenn alle Schritte fertig sind (Entscheidung 22.12.2026). Je Schritt laufen nur die betroffenen Tests; die volle Testreihe und `tests/ha` komplett laufen einmal am Schluss vor dem Hochladen.

- [x] **N7 Warum & Rückgängig** (L) – Protokoll im Kern, „Warum?“-Blatt, „Heute entschieden“, Verlauf 30 Tage; dazu E-Auto-Reiter am Handy und doppelte iPad-Batterie  
  _Fertig, wenn:_ Module 1, 2 und 8 jede Schaltung begründen und jeder Rückweg getestet ist
  - [x] **N7a** Protokoll, Module 1, 2, 8 schreiben hinein, die zwei Fehler, Tests (auch im echten Home Assistant: `tests/ha`)
  - [x] **N7b** Karte, Blatt, Verlauf, Rückgängig, Bild-Tests (22.12.2026, 2027.1.1n4, Paket `n2-warum`)
  - Mit N10 dazugekommen: Elektroheizer und Luftentfeuchter (Modul 1)
- [x] **N13a Glas-Grundlage** (L) – Farben, Karten, Hintergrund, 107 Symbole, 3D-Haus, Sponsor-Farbtöne, Durchsicht je Gerät (22.12.2026, 2027.1.1n4, Paket `n2-glas`)  
  _Fertig, wenn:_ jede Seite in „Glas“ erscheint, hell und dunkel
- [x] **N8 Sätze** (2 × L) – Sätze, Vorlagen, Fühler-Prüfung, Haus-Profile, „Immer so“ (22.12.2026, 2027.1.1n4, Paket `n2-saetze`)  
  _Fertig, wenn:_ jedes stabile Modul mit Sätzen einstellbar ist, ein Profil nach dem Ende keinen Wert verändert zurücklässt und beim Update nichts verstellt wird
  - [x] **N8a** Sätze für zwölf stabile Module, Vorlagen für 1, 2, 8, 9, Fühler-Auswahl
  - [x] **N8b** Haus-Profile, „Immer so“, Seite Regeln
- [x] **N13a+ Wetter & Logo** (M) – Haus im Kopf nach Wetter (klar, bewölkt, Regen, Gewitter, Schnee, Wind, Nebel; Tag und Abend, mit und ohne Solar, Bewegung), neues Logo in Glas an allen Stellen (Entwurf A) (22.12.2026, 2027.1.1n4, Paket `n2-wetterhaus`)  
  _Fertig, wenn:_ das Haus jedes Wetter zeigt und nirgends mehr das alte Logo steht
- [x] **N9 Räume** (2 × L) – Raum-Dienst, Räume anlegen, Raum-Seite, `raum.karte` (R14), Umzug und Ausbau von Modul 0 (22.12.2026, 2027.1.1n4, Paket `n2-raeume`)  
  _Fertig, wenn:_ kein Modul mehr den alten Plan liest
- [x] **N9c Addon-Katalog ausbauen** (L, 22.12.2026, 2027.1.1n4, Paket `n2-feste-module`) – Module 17, 18, 20, 21 fest einbauen; Verwaltung, Katalog-Abruf, Signatur, Addon-Schnittstelle und -Versionen entfernen; Store nur noch für Dienste und Geräte  
  _Fertig, wenn:_ jedes Addon mit seinen Daten umgezogen ist und kein Katalog-Code mehr da ist. Das Repository `strom-waerme-addons` bleibt für 2026.12 noch drei Monate online
- [x] **N10 Hausplan** (2 × L) – Planer, Plan-Seite, drei Stufen, Not-Aus; Akku nur Anzeige (22.12.2026, 2027.1.1n4, Paket `n2-hausplan`)  
  _Fertig, wenn:_ vier Testtage den erwarteten Plan liefern
- [x] **N11 Ergebnisse** (L) – Bericht, Ziele, Meldestelle, Coach auf Modulseiten (22.12.2026, 2027.1.1n4, Paket `n2-ergebnisse`)  
  _Fertig, wenn:_ keine Meldung doppelt kommt
- [x] **N11b Neue Fähigkeiten** (L) – Module 1, 2, 3, 4, 9, 16 und 19, fünf Labs fest eingebaut (23.12.2026, 2027.1.1n4, Paket `n2-koennen`); 8, 14 und 20 nach dem Release  
  _Fertig, wenn:_ jede Karte mit echten Werten arbeitet und alles Schaltende ab Werk aus ist
- [x] **N13b Optik & Handy** (2 × L) – Leiste unten mit „Mehr“, Tablet-Wand und Ruhebildschirm mit Wetterhaus, Diagramme und Balken in Glas, 3D-Bilder für Keller, Garage, Draußen und Raum (22.12.2026, 2027.1.1n4, Paket `n2-optik-handy`)  
  _Fertig, wenn:_ iMac, iPad und iPhone fehlerfrei laufen
- [x] **N16 Modul 1 neu gegliedert** (3 Teile) – Konzept 23.12.2026  
  - [x] **N16a** ein Einstellungen-Blatt, neue Seite, stumme Fühler und Fensterkontakte (2027.1.1n6, Paket `n2-modul1-neu`)
  - [x] **N16b** Wärme-Kern: Ziel-Kette, Vorheizen, Ersparnis, alt und neu nebeneinander (2027.1.1n6, Paket `n2-modul1-kern`)
  - [x] **N16c** Haus-Werte, Messräume unter „Räume“, Pausen-Sensoren, Altes entfernt (2027.1.1n6, Paket `n2-modul1-kern`)
- [ ] **N17 Fehler-Check** – Konzept 23.12.2026 (2. Fassung, 143 Probleme)
  - [x] **N17a** Schema mit vollem Katalog, Prüfkette, Messung auf der Seite, Bericht ans Ticket, Worker Build 31 (2027.1.1n9, Paket `n2-fehlercheck`)
  - [ ] **N17b** unabhängig nachrechnen und in den Verlauf zurückblicken, Modul 1 zuerst
  - [ ] **N17c** Mitschnitt, Bericht anfordern, bekannte Fehler, melden ohne Adminrechte
- [ ] **N14 Technik** (M) – erster Teil fertig (22.12.2026, 2027.1.1n4, Paket `n2-tempo`), offen: Zusammenführen next2 → next, nur mit Ja. Startzeit (mit Glas rund 20 ms mehr), Start unter 0,2 MB, Bild-Tests, Szenarien; next2 → next
- [ ] **N15 Freigabe** (L + M) – Module auf 2.0, offene Beta (mindestens zwei Wochen), Doku, Release 2027.1.1
- [ ] **N12 nach dem Release** (5 × M–L) – Module 7, 6, 13, 5, 12; danach Ausbau von 10, 15, 18, 21, 23

## Sync-Schritte (laufend)

| Datum | Paket | von next | Bemerkung |
|---|---|---|---|
| – | – | – | noch keiner |

## Erledigt

| Schritt | Version | Paket | Commit |
|---|---|---|---|
| N0.1 | 2026.12.3x1 | n2-zweig-buchfuehrung | ec6c668 |
| N0.2 | 2026.12.3x2 | n2-werkzeug | 3b99cc6 |
| N0.3 | 2026.12.3x3 | n2-testgeruest | 95c45cd |
| N1.1 | 2026.12.3x4 | n2-tokens | 8a41a73 |
| N1.2 | 2026.12.3x5 | n2-bausteine1 | 7810d65 |
| N1.3 | 2026.12.3x6 | n2-bausteine2 | 5be3a90 |
| N1.4 | 2026.12.3x7 | n2-blatt-rueckmeldung | 753fe0f |
| N1.5 | 2026.12.3x8 | n2-daten-schicht | dbcb4e6 |
| N1.6 | 2026.12.3x9 | n2-fehlergrenze-messung | 6c7ceea |
| H1 | 2026.12.3x10 | n2-h1-vorschau | d839caf |
| N2.1 | 2026.12.3x11 | n2-huelle-router | af7d9e4 |
| N2.2 | 2026.12.3x12 | n2-seitenleiste | d34e94f |
| N2.3 | 2026.12.3x13 | n2-kopf | 9c1aba5 |
| N2.4 | 2026.12.3x14 | n2-mitteilungen | d0c435a |
| N2.5 | 2026.12.3x15 | n2-ruhiger-modus | 2f8e2f0 |
| N2.6 | 2026.12.3x16 | n2-suche | 7e6ca8e |
| N2.7 | 2026.12.3x17 | n2-befehle | 390d3ed |
| H2 | 2026.12.3x17 | n2-h2-vorschau | 52e706c |
| N3.1 | 2026.12.3x18 | n2-plan-heute | 89f2181 |
| N3.2 | 2026.12.3x19 | n2-heute-desktop | 44bc856 |
| N3.3 | 2026.12.3x20 | n2-tagesplan-handy | 14c4455 |
| N4.0 | 2026.12.3x21 | n2-schablone | 01d5223 |
| N4.1 | 2026.12.3x22 | n2-energie | c82527c |
| N4.2 | 2026.12.3x23 | n2-geraetestrom | 04b5632 |
| N4.3 | 2026.12.3x24 | n2-hausfluss | 16ad8dc |
| H3.1 | 2026.12.3x25 | n2-h3-nacharbeit | 3d2d6cf |
| H3.2 | 2026.12.3x26 | n2-einstellungen-blatt | 9a97463 |
| N4.4a | 2026.12.3x27 | n2-fenster-a | 060450d8 |
| N4.7 | 2026.12.3x32 | n2-wetter | 961494a6 |
| N4.8 | 2026.12.3x33 | n2-tarif | 0a4f43e |
| N4.9 | 2026.12.3x34 | n2-solar | 3ea937a |
| N4.13 | 2026.12.3x38 | n2-konzeptmodule | 1375f6f |
| N4.14 | 2026.12.3x39 | n2-garten-muell-licht | eda1a15 |
| N4.15 | 2026.12.3x40 | n2-addon-vertrag | 5679bb6 |
| N6.6 | 2027.1.1n1 | n2-vorabversion | b1e0d679 |
| N6.5 | 2026.12.3x56 | n2-doku | 5884c24 |
| N6.4b | 2026.12.3x55 | n2-neuzeichnen | da77694 |
| N6.4a | 2026.12.3x54 | n2-tests-rundgang | 8c9f55e |
| N6.3 | 2026.12.3x53 | n2-barrierefrei | c9a670a |
| N6.2b | 2026.12.3x52 | n2-start-schlank | cc2f893 |
| N6.2a | 2026.12.3x51 | n2-altcode-wie-bisher | e51f3b4 |
| N6.1c | 2026.12.3x50 | n2-nachladen-stile | 8913fc2 |
| N6.1b | 2026.12.3x49 | n2-nachladen-methoden | 37819cd |
| N6.1a | 2026.12.3x48 | n2-nachladen-tablet | 09a107b |
| N5.6 | 2026.12.3x47 | n2-assistent-bausteine | 01f0527 |
| N5.5 | 2026.12.3x46 | n2-einrichtung-fluss | 6f58a8c |
| N5.4 | 2026.12.3x45 | n2-sensorvorschlag | 80fca2b |
| N5.3 | 2026.12.3x44 | n2-einstellungen-am-ort | 2ff26e2 |
| N5.2 | 2026.12.3x43 | n2-hauswerte | e83b3b8 |
| N5.1 | 2026.12.3x42 | n2-benutzer-einstellungen | d6a56b6 |
| N4.16 | 2026.12.3x41 | n2-sonderseiten | 7d20c4d |
| N4.12 | 2026.12.3x37 | n2-sicherheit-wartung | 6d53fdc |
| N4.11 | 2026.12.3x36 | n2-batterie-abrechnung | 2c675d1 |
| N4.10 | 2026.12.3x35 | n2-haus | 53d5a98 |
| N4.6 | 2026.12.3x31 | n2-warmwasser | 739a90b9 |
| N4.5b | 2026.12.3x30 | n2-eauto-b | bb230b51 |
| N4.5a | 2026.12.3x29 | n2-eauto-a | bc3356ab |
| N4.4b | 2026.12.3x28 | n2-fenster-b | 166cd498 |
