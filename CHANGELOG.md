# Changelog

Alle wichtigen Änderungen an „Strom & Wärme“. Das Format orientiert sich an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/).

## [2027.1.1n56] - 2027-01-02

Sechsundfünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: kleine Korrekturen vor dem Release 2027.1.1.

### Behoben
- **Versionen & Updates · Zahl der stabilen Module:** Dort stand „4 stabil“, richtig sind 13
- **Versionen & Updates · Letzte Versionen:** In einer stabilen Version fehlten ältere stabile Versionen, weil die Vorabversionen die Liste füllten. Die Korrekturen 2026.12.2.3 bis 2026.12.2.11 stehen jetzt auch im Änderungsverlauf
- **Modul 8 und 20 · Laden unterwegs:** Eine Menge unter 0,01 kWh wurde zu 0 und konnte die Abrechnungen mit einem Fehler stoppen

## [2027.1.1n55] - 2027-01-02

Fünfundfünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: Luftentfeuchter und Elektroheizer in Modul 1 haben neue Menüs mit gleichem Aufbau und lassen sich von Hand starten.

### Neu
- **Modul 1 · „Jetzt trocknen“:** Der Luftentfeuchter läuft 1 Stunde, 2 Stunden oder bis zur Untergrenze, auch ohne Sonne und nachts. Ein voller Tank oder ein offenes Fenster beendet den Lauf
- **Modul 1 · „Jetzt heizen“:** Der Elektroheizer läuft 30 Minuten, 1 Stunde oder bis zum Ziel, höchstens 2 Stunden. Strom und Kosten stehen vorher da. Ziel erreicht, offenes Fenster oder Abwesenheit beendet den Lauf
- **Modul 1 · „Pause bis morgen früh“:** Der Heizer schaltet die Automatik um 06:00 Uhr selbst wieder ein
- **Modul 1 · Ziel wie der Heizplan:** Der Heizer heizt auf Wunsch bis zur Temperatur, die der Heizplan des Raums gerade vorgibt

### Geändert
- **Modul 1 · Menüs von Entfeuchter und Heizer:** Raumbild, Stand, Bedienleiste, Woche und sechs Einstellungen mit ihrem Stand. Jede Einstellung öffnet nur ihr Thema
- **Modul 1 · Feuchte als Skala:** Zeigt, wo der Raum liegt und ab wann der Entfeuchter läuft
- **Modul 1 · Standort:** „Ja, steht hier“ bestätigt direkt im Menü. „Woanders“ zeigt die Räume mit Bild
- **Modul 1 · Heizstufen:** Stufen und Überschuss sind eine Leiste. „Heizer entfernen“ liegt unter „Gerät“
- **Modul 1 · Entfeuchter nur mit Sonne:** Einschaltwert und Schimmelschutz stehen unter „Zielfeuchte“ statt unter „Strom“
- **Tablet-Modus · Geräte & Luft:** Gleiche Anzeige und Bedienung wie im Menü

### Behoben
- **Modul 1 · Heizer-Bericht:** Netzstrom zählte bei Heizern ohne Frostbetrieb als Sonnenstrom

### Hinweise
- **„Jetzt trocknen“ und „Jetzt heizen“:** Nutzen auch Netzstrom und stehen allen im Haushalt offen, wie bisher der Schalter am Heizer
- **Nach einem Neustart:** Die Restzeit läuft weiter. Solange Home Assistant beendet ist, bleibt der Heizer aus

## [2027.1.1n54] - 2027-01-02

Vierundfünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: Die Einstellungen von Modul 1 lassen sich wieder speichern, auch wenn ein Raum kein Thermostat hat.

### Behoben
- **Modul 1 · Speichern:** Ein einziger Raum ohne Thermostat oder ohne Fensterkontakt verhinderte das Speichern für alle Räume. Solche Räume halten das Speichern nicht mehr auf und zeigen einen Hinweis, was dort nicht wirkt
- **Modul 1 · Seite sprang nach oben:** Beim Antippen eines Feldes in den Einstellungen rollte das Blatt an den Anfang. Jetzt bleibt es stehen
- **Sichern & Wiederherstellen:** Räume ohne Thermostat oder ohne Fensterkontakt behalten beim Zurückspielen ihre Einstellungen

### Geändert
- **Modul 1 · Letztes Thermostat entfernt:** Die Meldung nennt den Raum und was dort fehlt

## [2027.1.1n53] - 2027-01-02

Dreiundfünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: eine Korrektur für das Energiebuch.

### Behoben
- **Energiebuch · Update über HACS:** Ersetzte HACS den Ordner kurz nach einem Neustart, konnte „No module named …“ im Fehlerprotokoll stehen (daece01227e4). Das Energiebuch lädt seine Dateien jetzt gleich beim Start. Fehlt wirklich eine, zählt es weiter und sagt im Protokoll, was zu tun ist

## [2027.1.1n52] - 2027-01-02

Zweiundfünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: In Modul 6 stellst du selbst ein, wann die Rollläden bei Frost und Nässe stehen bleiben. Mit echten Rollläden ist das noch nicht getestet.

### Neu
- **Modul 6 · Frost und Nässe einstellen:** Temperatur von 0 bis 5 °C, Wartezeit nach Regen oder Schnee von 2 bis 12 Stunden, oder ganz aus. Ab Werk bleibt es bei 4 °C und 12 Stunden. Du findest es unter „Automatik“ und in den Einstellungen von Modul 6
- **Modul 6 · Vor Regen geschützt:** Rollläden unter Dach oder Balkon nimmst du einzeln aus. Sie fahren auch bei Frost von selbst
- **Modul 6 · Warum steht er still?** Unter „Automatik“ steht, wann es zuletzt nass war und wann die Sperre endet

### Geändert
- **Modul 6 · Regenmelder zählt vor der Vorhersage:** Ist in Modul 9 ein Regenmelder oder Regensensor eingerichtet, zählt angekündigter Regen nicht mehr. Angekündigter Schnee und Hagel zählen weiter, denn viele Melder erkennen sie nicht. Fällt der Melder aus, gilt wieder die Vorhersage

### Behoben
- **Modul 6 · Regenmelder mit Text:** Melder, die „nass“ und „trocken“ statt an und aus melden, wurden nicht erkannt

### Hinweise
- **Frost und Nässe ausschalten:** Modul 6 fährt dann auch bei Eis. Ein angefrorener Rollladen kann dabei kaputtgehen
- **Markise:** Ihr Frostschutz bleibt unverändert

## [2027.1.1n51] - 2027-01-02

Einundfünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: Modul 8 rechnet genauer und teilt sich Sonne, Preis und Verbrauch mit den anderen Modulen. Das ist Schritt 4 der Überarbeitung. Mit echter Wallbox ist noch nichts davon getestet.

### Neu
- **Modul 8 · Kosten getrennt:** Strom aus dem Hausakku ist ein eigener Posten, in der Auswertung violett. Unter „Kosten“ steht, was du bezahlt hast, und darunter, was dir an Einspeisevergütung entgeht. Gilt für neue Ladungen
- **Modul 8 · Ladeverlust:** Wird je Auto aus deinen Ladungen gelernt, ab zwei größeren Ladungen mit Ladestand-Sensor. Bis dahin gelten 90 %. Der Ladeplan rechnet damit, das Auto wird rechtzeitig voll
- **Modul 8 · Einphasige Autos:** Werden nach zwei Minuten erkannt und dann mit mehr Strom auf einer Phase geladen
- **Modul 8 · Ladelimit auch in der go-e:** Auf Wunsch stoppt die go-e selbst, wenn Home Assistant ausfällt. Steht unter „Schutz“ und ist ab Werk aus
- **Modul 8 und 20 · Unterwegs geladen:** Einmal eintragen genügt, egal in welchem Modul. Es zählt bei den Fahrtkosten und im Energiebuch. Bei mehreren Autos wählst du das Auto dazu
- **Hausplan · Reihenfolge bei Überschuss:** Auto, Heizstab, Elektroheizer und Entfeuchter bekommen die Sonne in der Reihenfolge, die im Hausplan steht. Wer weiter hinten steht, macht Platz. Ohne Hausplan behält wie bisher der Erste den Überschuss

### Geändert
- **Modul 8 · Ein Preis für alle:** Hat Modul 14 eine Preisreihe, gilt sie auch für Ladeplan, „Günstig laden“ und „Netz sperren“. Aufschläge, Steuer und Netzentgelt-Zeiten zählen damit mit
- **Modul 8 und Hausplan · Verbrauch des Hauses:** Statt fester 400 W gilt der gelernte Verlauf aus dem Energiebuch, Werktag und Wochenende getrennt. Abschaltbar
- **Modul 8 und Hausplan · Ladeplan am Stück:** Viertelstunden-Preise führen nicht mehr zu vielen kurzen Starts. Eine Pause muss mindestens 5 ct sparen
- **Modul 8 · Ruhiger bei Wolken:** Mehr Strom gibt es erst, wenn der Überschuss bleibt, zurück geht es weiter sofort. Drei Phasen brauchen zwei Minuten genug Sonne

### Behoben
- **Modul 8 · Ausfälle beim Laden:** War die Wallbox oder Home Assistant nicht erreichbar, fehlte die Energie. Jetzt wird sie aus dem Zähler der Wallbox nachgetragen
- **Modul 8 · Fehlstart auf drei Phasen:** Meldete der Netz-Sensor verzögert, schaltete die Regelung beim Start kurz auf drei Phasen
- **Energiebuch · Auto:** Strom aus dem Hausakku galt beim Auto als Netzstrom

## [2027.1.1n50] - 2027-01-02

Fünfzigste Vorabversion der neuen Oberfläche für Sponsor Max: Modul 18 zeigt deine Räume als Bilder, die mit dem Licht heller werden. Das Licht hört auf den Schalter, und die Regeln vergessen nach einem Neustart nichts mehr. Eigene Szenen legst du jetzt direkt hier an. Regeln stehen als Sätze da. Das sind die Schritte 1 bis 4 der Fertigstellung von Modul 18. Die Nummern n47 und n49 wurden nicht veröffentlicht.

### Neu
- **Modul 18 · Räume als Bild:** Jeder Raum zeigt sein Bild aus der Raumliste, so hell wie das Licht gerade ist, geordnet nach Etagen. Regler und Schalter sitzen direkt darunter. Darunter steht, warum das Licht so ist, zum Beispiel „Bewegung, seit 19:40“
- **Modul 18 · Eigene Szenen:** Licht einstellen, „So wie jetzt speichern“ antippen, Namen vergeben. Für einen Raum oder das ganze Haus, mit weichem Übergang. Vorlagen: Hell, Gemütlich, Fernsehen und Gute Nacht
- **Modul 18 · Regeln als Sätze:** Jede Regel liest sich wie gesprochen. Antippen ändert genau das Feld. Dazu steht, wie die Regel gestern gelaufen wäre
- **Modul 18 · Tür auf:** Licht an, solange eine Tür offen ist, zum Beispiel im Keller oder Abstellraum
- **Modul 18 · Weißton nach Tageszeit:** Tagsüber neutral, abends warm, nachts noch wärmer. Farbiges Licht und Szenen mit fester Farbe bleiben, wie sie sind
- **Modul 18 · „Warum?“:** Zeigt, was die Regeln geschaltet haben, mit „Aus lassen“. „Alle weg“, „Abends“ und vergessenes Licht stehen auch auf „Heute“ und lassen sich dort zurücknehmen
- **Modul 18 · „Zurück“:** Stellt das Licht von vor der Szene wieder her
- **Modul 18 · Szenen überall:** Auch als Schnellaktion auf „Heute“, auf NFC-Tags und im Tablet-Modus. Starten kann sie jeder im Haus, ändern nur ein Administrator
- **Modul 18 · Raum-Blatt:** Antippen öffnet Helligkeit, Weißton und Farbe für den ganzen Raum, darunter jede Lampe und die Regeln, die hier gelten
- **Modul 18 · Vergessenes Licht:** Brennt Licht zu lange und ist niemand im Raum, kommt eine Meldung aufs Handy mit dem Knopf „Ausschalten“, dazu ein Hinweis auf „Heute“. In der Ruhezeit wartet die Meldung. Auf Wunsch geht das Licht je Raum von selbst aus. Beides stellst du in den Einstellungen von Modul 18 ein
- **Modul 18 · Nachtzeit:** Ab wann Regeln die Helligkeit für nachts nehmen, ist jetzt einstellbar

### Geändert
- **Modul 18 · Drei Ansichten:** „Räume“, „Szenen“ und „Automatik“
- **Modul 18 · Feste Reihenfolge:** Alarm schlägt alles, auch eine Pause. Dann gelten Hand und Szene, bis der Raum leer ist, ohne Melder bis zum nächsten Morgen. Danach kommen Bewegung und Tür, zuletzt „Abends“
- **Modul 18 · Abends:** Schaltet zur eingestellten Uhrzeit nur noch Lampen aus, die die Regel selbst angemacht hat. Auf Wunsch gilt sie nur in der Weihnachtszeit
- **Modul 18 · Einstellungen an einem Ort:** Eine Liste, jede Zeile nennt den Stand. Der Reiter „Lampen“ ist dorthin umgezogen
- **Modul 18 · Regler bei ausgeschaltetem Licht:** Schaltet die dimmbaren Lampen im Raum mit dieser Helligkeit ein
- **Modul 18 · Szenenknöpfe:** Deine verknüpften Knöpfe werden zu Szenen in der neuen Liste. Vorhandene NFC-Tags und Schnellaktionen starten weiter dieselbe Szene
- **Modul 18 · Entfallen:** „Optik wie bisher“, die Listenansicht und das Haus im Kopfbereich
- **Modul 18 · Nachts:** Gilt ohne eigene Angabe wie die Ruhezeit der Mitteilungen, bisher fest von 22 bis 6 Uhr
- **Modul 18 · Hinweis „Licht lange an“:** Lampen, die am Abend mit Absicht leuchten oder bei „Alle aus“ an bleiben sollen, zählen nicht mehr

### Behoben
- **Modul 18 · Von Hand ausgeschaltet:** Das Licht ging nach spätestens 20 Sekunden wieder an, solange der Melder Bewegung sah. Jetzt bleibt es aus, bis der Raum leer ist
- **Modul 18 · Neustart:** Licht, das eine Regel angemacht hatte, blieb nach einem Neustart von Home Assistant für immer an
- **Modul 18 · Lampe kurz nicht erreichbar:** Die Regel schaltet das Licht danach trotzdem wieder aus
- **Modul 18 · Alarm:** Danach kommen Helligkeit und Farbe zurück. Bisher blieben gedimmte Lampen auf 100 %
- **Modul 18 · Raumkarten:** Waren auf die Höhe einer Zeile zusammengedrückt

### Hinweise
- **Raum leer:** Heißt so lange ohne Bewegung, wie in der Regel unter „Wieder aus“ steht. Bei „Nie“ sind es fünf Minuten
- **Regeln:** Deine Regeln werden übernommen

## [2027.1.1n48] - 2027-01-01

Achtundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: Modul 8 schützt jetzt auch dann, wenn du die Wallbox von Hand umstellst, und verliert keine Ladungen mehr. Aus vier Registern werden zwei, und alle Einstellungen stehen an einem Ort. Das sind die Schritte 1 bis 3 der Überarbeitung von Modul 8.

### Neu
- **Modul 8 · Hausanschluss je Phase:** Liefert dein Zähler den Strom oder die Leistung für L1, L2 und L3, wählst du die drei Sensoren unter „Hausanschluss-Schutz“. Dann zählt die am stärksten belastete Phase
- **Modul 8 und 11 · Ladestopp bei Rauchalarm:** Löst ein Rauch-, Hitze- oder Gasmelder aus, stoppt das Laden sofort. Weiter geht es erst, wenn du in Modul 8 „Entwarnung“ tippst oder den Alarm in Modul 11 als Fehlalarm bestätigst. Abschaltbar in den Einstellungen von Modul 8
- **Briefing · Ladeplan:** Nennt neben dem Ladestand auch, bis wann das Auto auf wie viel Prozent lädt und was es etwa kostet

### Geändert
- **Modul 8 · Seite „Laden“:** Ladestand, Abfahrt, Modus und was heute passiert ist, stehen auf einer Seite. Uhrzeit und Ziel änderst du direkt dort. Der Plan nennt Fertig-Zeit und Netzkosten in einem Satz. Hinweise erscheinen nur, wenn etwas zu tun ist
- **Modul 8 · „Auswertung“:** Ersetzt „Statistik“. Geladen, Sonne, Kosten und Kilometer lassen sich antippen. Ladung unterwegs, Ladenachweis, Tabelle und go-e-Import liegen hinter eigenen Knöpfen. Das Feld „Dein Strompreis zu Hause“ entfällt, der Preis kommt aus deinem Tarif
- **Modul 8 · Farben:** Sonne ist überall gelb, Netz blau, unterwegs Geladenes türkis
- **Modul 8 · Tablet:** „Abfahrt“ und „Auswertung“ heißen wie am Handy, unterwegs Geladenes zählt mit
- **Modul 8 · Einstellungen an einem Ort:** Eine flache Liste, jede Zeile nennt den Stand. Sie öffnet sich über den Knopf auf der Seite und über Einstellungen › Module. Erst „Speichern“ übernimmt etwas. Die Register „Planung“, „Fahrzeuge“ und „Einstellungen“, die Aufklapp-Bereiche und die Sätze entfallen
- **Modul 8 · „Startet mit“:** Steht am Auto und gilt bei jedem Anstecken. Was du auf der Seite wählst, gilt bis zum Abstecken
- **Modul 8 · „Rechtzeitig fertig“:** Ein Schalter am Auto ersetzt Planung, Standard-Abfahrt und „Spätestens mit Netzstrom“. Zuerst lädt Sonne, der Rest kommt in den günstigsten Stunden. Die Auswahl „Nur Sonne“ und „Günstigster Preis“ entfällt
- **Modul 8 · Hausakku:** Neu ist „Akku bis 30 %, dann das Auto“. „Akku nicht ins Auto entladen“ ist jetzt derselbe Schalter wie in Modul 13
- **Modul 8 · Hausanschluss-Schutz ohne Messwert:** Meldet der Zähler nichts mehr, lädt die Wallbox nach einer Minute nur noch mit dem Mindeststrom. Nach fünf Minuten kommt eine Meldung aufs Handy. Bisher fiel der Schutz ohne Hinweis aus
- **Modul 8 · Verbundene Wallbox hat Vorrang:** Die alten Sensoren für Stecker, Laden und Leistung zählen nur noch, wenn die Wallbox selbst nichts meldet

### Behoben
- **Modul 8 · Zwei Fertig-Zeiten:** Oben stand die Zeit bei gleicher Leistung, im Plan eine andere. Mit Abfahrt gilt jetzt überall die Zeit aus dem Plan
- **Modul 8 · Schutz nach Umstellen von Hand:** Ladelimit, § 14a und Hausanschluss-Schutz ruhten danach 30 Minuten. Jetzt gelten sie weiter, sonst bleibt deine Einstellung unverändert
- **Modul 8 · Ladestatistik nach Stromausfall:** Im laufenden Betrieb wurde kaum gespeichert, nach einem Stromausfall konnten Ladungen fehlen. Jetzt wird beim Laden spätestens nach einer Minute gespeichert und direkt nach jeder Ladung
- **Modul 8 · Kosten bei festem Strompreis:** Ladungen kosteten 0,00 €. Jetzt zählt der Preis aus Vertrag oder Haus-Werten
- **Modul 9 · Unwetter-Vorsorge:** Meldete „Auto lädt bis zum Ziel“, auch wenn Modul 8 ausgeschaltet war. Jetzt steht dort, warum nicht geladen wird
- **Modul 8 · Stand für andere Module:** Gemeldet wurden der allgemeine Modus und die Standard-Abfahrt statt der Werte deines Autos

### Hinweise
- **Modul 8 · Deine Einstellungen werden übernommen:** „Rechtzeitig fertig“ ist danach nur an, wenn bisher die Planung oder „Spätestens mit Netzstrom“ an war. Mit „Nur Sonne“ ist es aus. Was geändert wurde, steht im Änderungsverlauf
- **Hausanschluss-Schutz ohne Netz-Sensor:** Ist der Schutz an, aber kein Sensor gewählt, lädt die Wallbox nur noch mit dem Mindeststrom. Wähle den Sensor in den Haus-Werten oder schalte den Schutz aus
- **Frühere Ladungen mit 0,00 €:** Bleiben unverändert. Du kannst die Kosten beim Bearbeiten einer Ladung eintragen
- **Melder testen:** Auch ein Test löst den Ladestopp aus. Tippe danach in Modul 8 auf „Entwarnung“

## [2027.1.1n46] - 2026-12-31

Sechsundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: Die Jahresabrechnung rechnet mit dem Zählerstand, den du deinem Versorger gemeldet hast.

### Neu
- **Modul 20 · Gemeldeter Zählerstand:** Unter „Zähler & Ablesungen“ trägst du je Stichtag den gemeldeten Stand ein. Kosten, Hochrechnung, Guthaben und Nachzahlung rechnen ab dem Stichtag damit
- **Modul 20 · Ablesetag und Stichtag:** Wurde früher oder später abgelesen, wählst du, ob der Versorger mit genau diesem Stand rechnet oder ihn umrechnet
- **Modul 20 · Prüfung beim Eintippen:** Vergleicht mit dem eigenen Stand und zeigt die Abweichung in kWh oder m³ und in Euro
- **Modul 20 · Endstand gemeldet:** Der Verbrauch des laufenden Jahres steht dann fest, die Bandbreite entfällt

### Geändert
- **Modul 20 · Rechnungsprüfung:** Vergleicht den Endstand der Rechnung mit dem gemeldeten Stand und weist darauf hin, wenn der Versorger stattdessen geschätzt hat
- **Modul 20 · Erinnerung zum Stichtag:** Entfällt, sobald der Stand eingetragen ist. Hast du für einen Zähler mit Sensor schon einmal gemeldet, wirst du auch dort erinnert

- **Modul 20 · Einstellungen:** Neu aufgebaut wie in Modul 13. Eine Übersicht zeigt je Thema den Stand, Antippen öffnet nur dieses Thema. Geräte stehen mit ihrem Namen da, der Vergleichstarif lässt sich direkt eintragen
- **Modul 20 · Fußzeile:** Version und Link zur Anleitung unter der Seite entfallen. Die Version steht in den Einstellungen

### Behoben
- **Modul 20 · Zählerstand mit Tausenderpunkt:** „28.700“ wurde beim Erfassen als 28,7 gelesen, ebenso der Kilometerstand
- **Modul 20 · Üblicher Jahresverbrauch:** Beim Speichern der Einstellungen wurde aus 3.500 kWh ein Wert von 3,5 kWh. Betroffene Werte werden beim Start einmalig berichtigt

### Hinweise
- **Eigene Ablesungen:** Bleiben unverändert. Ohne Sensor wird der gemeldete Stand zusätzlich als Ablesung gespeichert
- **Energiebuch:** Zeigt weiter den gemessenen Verbrauch je Monat
- **An den Versorger:** Wird nichts gesendet

## [2027.1.1n45] - 2026-12-31

Fünfundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: Modul 15 Wartung ist fertig, und die Haus-Akte gibt es auch für Android.

### Neu
- **Modul 15 · Erinnern:** Eine Meldung am Tag mit allem Fälligen, mit „Erledigt“ und „In 3 Tagen“. Dazu Hinweise auf „Heute“ und im Briefing
- **Modul 15 · Neue Seite:** Termine, Jahr und Heft. Kosten und Notizen lassen sich beim Abhaken eintragen und später ergänzen
- **Modul 15 · Fälligkeit:** Nach Zeit, festem Monat, Läufen, Stunden, Kilometern oder Fahrten. „Anmelden“ für Termine beim Fachbetrieb
- **Module 11, 20 und 21 · Termine:** Melder, Zählerstände und Verschleißteile erscheinen von selbst in Modul 15, je Modul abschaltbar
- **Modul 15 · Vorschläge:** Bei Frost, Reifenwetter und nach Sturm, zur Heizzeit und für neue Geräte. Angelegt wird erst nach deinem Tipp
- **Modul 15 · Home Assistant:** Kalender, Sensor „Fällige Wartungen“, Dienst `wartung_erledigt` und zwei Ereignisse für Automationen
- **Modul 15 · Heft als PDF:** Für ein Jahr oder alle Jahre, mit Auswahl von Kosten, Namen und Garantien. Für Sponsoren
- **Haus-Akte · Android:** Installation über den Store am Tablet oder Smartphone. Die Verbindung zu Strom & Wärme gehört zu Sponsor Max
- **Modul 15 · Gehört zu:** Verknüpft einen Termin mit einem Ding aus der Haus-Akte und zeigt Alter und Garantie
- **Erfolge · Wartungs-Held:** Zählt pünktlich erledigte Wartungen
- **Anleitung:** `docs/Anleitung_Modul15_Wartung.pdf`

### Geändert
- **Modul 15 · Abhaken:** Darf jetzt jeder im Haushalt. Anlegen, ändern und löschen bleibt bei Administratoren
- **Haus-Akte:** Steht im Store und unter Einstellungen → Verbinden, nicht mehr in den Labs. Die iPhone-App funktioniert unverändert weiter
- **Modul 21 · Restlaufzeit:** Hat der Roboter dafür eine Taste, setzt „Erledigt“ sie nach einer Rückfrage zurück

### Behoben
- **Haus-Akte · Handy-Auswahl:** Die Auswahl des Geräts für Meldungen wurde nicht gespeichert
- **Haus-Akte · Meldungen auf Android:** Der Knopf nutzt jetzt den Link, den Android zum Öffnen der App braucht

### Hinweise
- **Neustart:** Home Assistant nach dem Update neu starten, sonst fehlen Kalender und Sensor
- **Bestehende Termine:** Werden mit Verlauf und Kosten übernommen. Ohne ausgewähltes Gerät kommt keine Erinnerung
- **Tablet-Modus:** Zeigt alle Termine, Kosten und Vorschläge dort folgen
- **Haus-Akte für Android:** Der Download erscheint im Store, sobald die erste Version der App veröffentlicht ist

## [2027.1.1n44] - 2026-12-31

Vierundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: Die Labs sind auf dem aktuellen Stand und sehen aus wie der Store.

### Neu
- **Labs · Module in Erprobung:** Zeigt jedes Modul, das noch nicht stabil ist, mit Stufe, Version und Schalter. Antippen erklärt die Stufe und was zuletzt dazukam
- **Labs · Dienste in Erprobung:** Octopus Energy, KEBA und Andere Wallbox direkt aus dem Store
- **Labs · Weitere Experimente:** Neue Zielberechnung (Modul 1) und Sparpilot mit KI (Modul 13) mit aktuellem Stand und Weg zur Einstellung
- **Labs · Aus den Labs ins Haus:** Elf frühere Labs, die heute fest eingebaut sind, mit Weg zum richtigen Modul

### Geändert
- **Labs · Aufbau:** Banner, Filter und Karten wie im Store, auf dem Handy zum Wischen. Experimente schaltest du direkt auf der Karte
- **Labs · Bilder:** Gezeichnete Bilder für alle Einträge ersetzen die alten Fotos
- **Labs · Hausfluss:** Steht nicht mehr unter den Experimenten, weil er längst ein stabiles Modul ist

### Hinweise
- **Alle Labs aus:** Schaltet nur die Experimente mit eigenem Schalter aus, keine Module
- **Changelog zu 2027.1.1n43:** Der Satz zu den Zugangsdaten von Octopus Energy ist jetzt genauer

## [2027.1.1n43] - 2026-12-30

Dreiundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: Octopus Energy als Stromanbieter und ein neuer Store mit Bildern.

### Neu
- **Octopus Energy (Deutschland, Beta):** Strompreise direkt aus dem eigenen Vertrag, für dynamische Tarife und Tarife nach Uhrzeit. Einrichten im Store mit dem Kundenkonto
- **Module 8, 13 und 14 · Octopus:** Laden, Speicher, Startfenster und Preisalarm richten sich nach den Octopus-Preisen. Auch Geräte, Energiebuch und Abrechnungen rechnen damit
- **Store · Beispielbilder:** Jeder der 45 Dienste hat drei gezeichnete Bilder, die zeigen, was er in Strom & Wärme macht
- **Store · Neue Einträge:** EPEX Spot, Forecast.Solar, Open-Meteo Solar Forecast, Solcast, Zendure, Claude, ChatGPT, Google Gemini, Ollama, Roborock, Dreame sowie Melder von Shelly und deCONZ

### Geändert
- **Store · Aufbau:** Nach Themen sortiert, auf dem Handy zum Wischen. Verbundene Dienste stehen kompakt oben
- **Store · Vorschläge:** Die Startseite zeigt nur Dienste für eingeschaltete Module. „Alle Dienste zeigen“ öffnet den Rest
- **Store · Punkt in der Leiste:** Er erscheint nur noch, wenn einem Modul wirklich ein Dienst fehlt
- **Store · Suche:** Findet auch Marken wie Easee oder aWATTar
- **Store · tado°:** Hinweise auf die begrenzten Abrufe seit Januar 2026 und auf tado X

### Behoben
- **Store · X-Sense:** Die Integration ist umgezogen, der Link führt jetzt zur neuen Quelle
- **Store · WeatherFlow Tempest:** Der Link führte ins Leere. Jetzt gibt es die lokale und die Cloud-Variante
- **Store · Zugang:** „Konto nötig“ stand auch bei Diensten ohne Konto, etwa beim Deutschen Wetterdienst
- **Seitenleiste am iPad:** Nach dem Wechsel aus einer anderen App füllt sie sich schneller

### Sicherheit
- **Octopus Energy:** E-Mail und Passwort werden nur in Home Assistant gespeichert, gehen nur an Octopus und stehen nie in den Sicherungen von Strom & Wärme

### Für Entwickler
- `stromanbieter.py` wählt den direkt verbundenen Anbieter (Tibber oder Octopus). Neue Befehle `oc_get`, `oc_test` und `oc_set`

### Hinweise
- **Octopus Energy:** Noch nicht mit einem echten Konto geprüft. Rückmeldungen gern über den Support
- **Intelligent Octopus:** Octopus steuert das Laden selbst. Dann bleibt die Planung in Modul 8 besser aus
- **X-Sense:** Neue Versionen brauchen Home Assistant 2026.12.2 oder neuer

## [2027.1.1n42] - 2026-12-30

Zweiundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: Korrekturen für die Seitenleiste am iPad und das Energiebuch.

### Geändert
- **Startseite „Heute“ · Kosten im Monat:** Groß steht jetzt nur der Strom, passend zu Balken und Liste. Weitere Kosten und „Alles zusammen“ stehen darunter
- **Seitenleiste:** Auf niedrigen Bildschirmen rücken die Einträge enger zusammen, statt dass die Leiste scrollt

### Behoben
- **Seitenleiste am iPad:** Nach dem Wechsel aus einer anderen App blieb die Leiste leer. Sie baut sich jetzt nach der Rückkehr neu auf
- **Energiebuch · Gas und Wasser:** „Teils geschätzt“ stand auch bei täglichen Zählerständen da. Jetzt nur noch, wenn Stände fehlen, mit dem Datum des letzten
- **Energiebuch · Gerätebilder:** Geräte ohne gewählten Typ zeigten eine Steckdose. Jetzt zählt wie in Modul 4 der Name

## [2027.1.1n41] - 2026-12-30

Einundvierzigste Vorabversion der neuen Oberfläche für Sponsor Max: das Energiebuch, eine Seite für alle Kosten.

### Neu
- **Energiebuch · Übersicht:** Neue Seite mit den Stromkosten jedes Moduls und Geräts, je Tag, Woche, Monat und Jahr. Die Summe ergibt den Bezug am Hausanschluss
- **Energiebuch · Weitere Kosten:** Grundpreis, Gas, Wasser und Auto aus Modul 20, Wartung aus Modul 15 und Müll aus Modul 17, getrennt vom Strom
- **Energiebuch · Buchungen:** Jede Ladung, jeder Gerätelauf und jede Ausgabe mit dem Preis von damals, als CSV speicherbar
- **Energiebuch · Auswertung (Sponsoren):** Als Satz einstellen, mit Vorjahr, Zeitraum davor oder anderem Gerät vergleichen und merken
- **Energiebuch · PDF (Sponsoren):** Bericht für Monat, Jahr oder eine eigene Auswertung, mit Vorschau
- **Startseite „Heute“:** Karte „Kosten im Monat“. Sie lässt sich unter „Anpassen“ ausblenden
- **Mitteilungen:** Auf Wunsch meldet sich das Energiebuch am Ersten um 8 Uhr mit dem fertigen Monat
- **Energiebuch · Entgangene Vergütung:** Eigener Solarstrom lässt sich mit der Einspeisevergütung bewerten, ab Werk aus

### Geändert
- **Bericht:** Die Stromkosten kommen aus dem Energiebuch, jede Stunde mit ihrem Preis. Ältere Beträge können sich dadurch ändern

### Für Entwickler
- Fertige Monate werden dauerhaft im Speicher des Energiebuchs aufgehoben, Tageswerte bleiben 800 Tage

### Hinweise
- **Wo es steht:** Unter „Alle Module“, am Handy unter „Mehr“. Als Favorit liegt es in der Leiste
- **Vergleich mit dem Vorjahr:** Er zeigt erst Werte, wenn das Energiebuch lange genug zählt

## [2027.1.1n40] - 2026-12-30

Vierzigste Vorabversion der neuen Oberfläche für Sponsor Max: klarere Texte zur Fensterregelung im Raumblatt.

### Geändert
- **Modul 1 · Fensterregelung in diesem Raum:** Der Text unter dem Schalter sagt jetzt, was gerade gilt, statt immer nur „Aus“ zu erklären. Ist als Fensteraktion „Nichts tun“ eingestellt, steht das dabei

### Behoben
- **Modul 1 · „von Hand geändert“ am Thermostat:** Hatte die Fensterpause oder der Elektroheizer das Thermostat abgesenkt, stand dort fälschlich „von Hand geändert“. Jetzt heißt es „abgesenkt: Fensterpause“ oder „abgesenkt: Der Elektroheizer läuft“. Auch der Fehler-Check meldet dann keinen Eingriff mehr. Die Regelung selbst war richtig

## [2027.1.1n39] - 2026-12-30

Neununddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Die Einstellungen von Modul 11 öffnen sich auch auf dem Tablet.

### Behoben
- **Modul 11 · Einstellungen im Tablet-Modus:** Der Knopf „Einstellungen“ blieb ohne sichtbare Wirkung. Jetzt öffnet er das Einstellungsfenster

## [2027.1.1n38] - 2026-12-30

Achtunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Der Hausfluss rechnet die Stromkosten mit dem Preis, der in der jeweiligen Stunde galt.

### Geändert
- **Modul 19 · Kosten im Zeitraum:** Die Karte zeigt jetzt auch kWh und den Preis im Schnitt. Stunden ohne bekannten Preis stehen als „geschätzt“ da
- **Modul 19 · Auto:** Lief eine Ladung über die Grenze des Zeitraums, steht das jetzt dabei. So passt der Wert zum Ladenachweis
- **Modul 19 · Tablet:** „Netzbezug“ und „Vorteil heute“ rechnen genauso

### Behoben
- **Modul 19 · Stromkosten:** Der ganze Zeitraum wurde mit dem Preis von jetzt gerechnet. Jetzt zählt jede Stunde mit ihrem Preis, vergangene Stunden werden nachgerechnet, soweit der Preis bekannt ist
- **Modul 19 · Akku:** Netzstrom, der in den Akku ging, fehlte in den Kosten

### Hinweise
- **Nach dem Update:** Das Nachrechnen beginnt etwa 90 Sekunden nach dem Neustart. Stundenwerte gibt es für die letzten 62 Tage

## [2027.1.1n37] - 2026-12-30

Siebenunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: alle Sparpiloten laufen im Sparbuch mit, Sparpilot 3 zur Probe.

### Neu
- **Sparpilot 3 (Test):** Er schaltet noch nichts und läuft nur gedacht im Sparbuch mit (gepunktete gelbe Linie). Er rechnet die Einspeisevergütung, wenig, normal und viel Sonne und den Verschleiß des Akkus mit (angenommen 4 ct je kWh, im Betrag nicht abgezogen)
- **Kachel „Strom aus dem Netz“:** Sie sagt jetzt dazu, dass der Netzstrom des ganzen Hauses gemeint ist, mit dem Laden des Akkus und, falls hier eines lädt, mit dem Auto
- **Alle Sparpiloten im Sparbuch:** Die Tageslinie zeigt Sparpilot 1, 2 und 3 und „Ohne Optimierung“. Durchgezogen ist, wer wirklich schaltet, gestrichelt ist berechnet. Damit Sparpilot 2 auch neben Sparpilot 1 mitlaufen kann, liefert die KI ihre Grenzen jetzt immer mit; die Linien starten mit dem nächsten Plan der KI

### Behoben
- **Modul 1 · TeslaException beim Stellen:** Führt die Tesla-Integration einen Befehl nicht aus, versucht Strom & Wärme es später noch einmal, statt einen Programmfehler zu melden

## [2027.1.1n36] - 2026-12-29

Sechsunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max.

### Behoben
- **Batteriespeicher, Zeitleiste:** Liegen zwei Ladefenster des Autos dicht beieinander, überdecken sich die Schilder „Auto lädt“ nicht mehr. Sie teilen sich jetzt ein Schild; die genauen Zeiten stehen darüber.
- **Hausplan („Heute“ und „Plan“):** Die Texte an schmalen Balken überdecken sich nicht mehr. Ist daneben kein Platz, bleibt nur der Balken; ein Tipp darauf zeigt wie bisher die Einzelheiten.

## [2027.1.1n35] - 2026-12-29

Fünfunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Sparpilot 2 reagiert selbst, wenn es anders kommt als gedacht.

### Neu
- **Sparpilot 2 (wählbar):** Die KI setzt nur Grenzen (teure Zeiten mit Mindestladestand, höchster Ladestand und Preisgrenze fürs Netzladen). Modul 13 rechnet alle 5 Minuten neu, ohne zusätzliche KI-Anfragen
- **Ladestand erwartet und echt:** neues Diagramm, mit Hinweis, wenn der Akku voller oder leerer ist als erwartet
- **Sparbuch:** dritte Linie im Tagesverlauf (Sparpilot 1, berechnet) und „Aus dem Überschuss in den Akku“ je Solaranlage, bei gleichzeitiger Erzeugung anteilig geschätzt

### Behoben
- **Claude-Abo:** Der Haken bei Schritt 3 der Anleitung bleibt nach einem Neustart von Home Assistant

## [2027.1.1n34] - 2026-12-29

Vierunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Der Sparpilot plant mit den Geräten, die gerade laufen, und meldet, wenn der Plan von Claude ausbleibt.

### Neu
- **Sparpilot · laufende Geräte:** Startet oder endet ein großes Gerät aus Gerätestrom, wird sofort neu gerechnet. Der erwartete Restverbrauch zählt zum Verbrauch dazu
- **Claude und andere KI:** Ein KI-Plan von vor dem Gerätestart wartet, solange das Gerät läuft (höchstens drei Stunden). Über API fragt Modul 13 die KI neu, im Rahmen der Grenze je Tag
- **Claude-Abo · mehrmals am Tag:** Die Anleitung zeigt, wie Claude zu mehreren Uhrzeiten plant
- **Claude-Abo · Meldung:** Kommt 26 Stunden kein Plan von Claude, steht das im Sparpiloten und geht als Meldung aufs Handy

### Geändert
- **Aufgabentext für Claude:** Findet Claude die Werkzeuge nicht sofort, sucht es danach. Bitte den Text in deiner geplanten Aufgabe neu kopieren

### Hinweise
- Nur mit Sponsor Max. Dauerverbraucher und kleine Geräte unter 0,3 kWh zählen wie bisher zum üblichen Verbrauch
- Update von 2027.1.1n33 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n33] - 2026-12-28

Dreiunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Gerätestrom kennt jetzt 87 Gerätetypen.

### Neu
- **Gerätestrom · Gerätetypen:** 87 statt 23 Typen, jeder mit eigenem Bild und passenden Startwerten. Eine Suche findet sie schnell, auch über Wörter wie „Fritzbox“ oder „Fön“
- **Neues Gerät:** Der gewählte Typ trägt den Namen gleich ein. Router, Server und andere Dauerläufer gelten sofort als Dauerverbraucher

### Behoben
- **Starte bei Sonne:** Jedes Gerät zeigt sein eigenes Bild statt einer Steckdose

### Entfernt
- **Gerätestrom:** Karte „Programme“ mit „Benennen“

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n32 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n32] - 2026-12-28

Zweiunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Der Hausplan kennt die Größe deines Akkus sofort.

### Geändert
- **Energie · Batteriespeicher:** Name und nutzbare Kapazität sind zwei beschriftete Felder. Die Größe steht auch unter Einstellungen › Haus › Energiequellen
- **Plan · Fehlt gerade:** „Größe des Akkus“ führt jetzt direkt zum Feld

### Behoben
- **Plan:** „Größe des Akkus“ fehlte noch bis zu 15 Minuten, obwohl sie eingetragen war. Der Plan rechnet jetzt sofort neu, wenn du unter Haus oder Energie etwas änderst
- **Plan:** Ohne Eintrag gilt die Größe aus Modul 13 Batteriespeicher, wenn sie dort bekannt ist
- **Sensor-Vorschläge:** Einzelne Geräte wie eine Poolpumpe werden nicht mehr als Hausverbrauch vorgeschlagen

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n31 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n31] - 2026-12-27

Einunddreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Einstellungen › System und › Module neu, eine Sicherung bringt jetzt wirklich alles zurück, und Modul 8 ausgeschaltet heißt auch: Die Laderegelung ruht.

### Neu
- **Einstellungen · System:** Zustand auf einen Blick und sieben Seiten in der Glas-Optik statt acht Fenstern
- **Geräte prüfen** (bisher „Diagnose“): zeigt zuerst, was auffällt, dazu jeden Sensor mit seinem Wert. Mit „Verstanden“ räumst du Bekanntes weg
- **Daten & Umfragen:** alles Freiwillige mit vier Schaltern auf einer Seite, und ein Knopf löscht alles auf dem Server
- **Änderungsverlauf:** 200 statt 50 Änderungen, nach Bereich filterbar. Auto, Akku, Rollläden, Sicherheit, Solar, Entfeuchter, Hausfluss, Tags und Müllabfuhr zählen jetzt mit
- **Einstellungen · Module:** alle Module nach Themen sortiert, mit dem, was sie gerade tun. „Offen“ zeigt nur, was dich braucht
- **Einstellungen jedes Moduls:** überall gleich aufgebaut: Zustand oben, darunter Reiter und Karten, unten der Schalter und die Version. Auch Rollläden, Batteriespeicher, Garten und Wartung haben jetzt eine richtige Seite

### Geändert
- **Modul ausgeschaltet:** „Rückgängig“ holt es fünf Sekunden lang zurück
- **Fenster & Heizung:** Seltene Einstellungen stehen unter „Weitere Einstellungen“
- **Sichern & Wiederherstellen:** Nach dem Einlesen lädt sich Strom & Wärme von selbst neu, ein Neustart ist nicht mehr nötig
- **Batterie schwach ab** gilt überall gleich, auch auf „Heute“. Wer unter „Geräte prüfen“ einen anderen Wert hatte, stellt ihn einmal neu ein
- **Programmfehler** (bisher „Fehlerprotokoll“): verständliche Titel, technische Angaben zum Aufklappen
- **Versionen & Updates** zeigt bei Testversionen auch die letzten Testversionen

### Behoben
- **Sicherung als Datei:** Es fehlten fast alle Module, die Regeln, Haus-Profile und Mitteilungen. Bitte einmal neu speichern
- **Sicherung vom Homeserver einlesen** setzte die Heizungs-Einstellungen auf Standard zurück
- **Frühere Stände:** Nach einer weiteren Änderung kam der falsche Stand zurück, oder er ging beim nächsten Neustart wieder verloren
- **Homeserver:** Eine unvollständige oder fehlgeschlagene Sicherung sah aus wie eine gelungene
- **Änderungsverlauf:** Beim Gaspreis stand „Zurückgenommen“, obwohl sich nichts geändert hatte
- **Modul 8 · Elektroauto & Wallbox:** Ausgeschaltet regelte es die Wallbox im Hintergrund weiter. Jetzt ruht die Laderegelung, vorher kommt eine kurze Rückfrage
- **Modul 15 · Wartung:** Ausgeschaltet kamen trotzdem Erinnerungen an Garantien
- **Übersicht der Einstellungen:** „4/4 eingerichtet“ zählte nur die ersten vier Module

### Entfernt
- Umschalter „Einfach / Experte“, die Reiter ersetzen ihn
- „Eigene Module“ über eine Adresse: Sie wurden nie geladen
- Doppelter Reiter in der Diagnose, eigene Seiten für Versions-Statistik und Umfragen, „Kennung zurücksetzen“ und „Jetzt senden“

### Hinweise
- Ist Modul 8 bei dir ausgeschaltet, die Laderegelung aber noch an? Dann stoppt sie mit diesem Update. Schalte Modul 8 ein, wenn sie weiter regeln soll
- Nur mit Sponsor Max. Update von 2027.1.1n30 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n30] - 2026-12-26

Dreißigste Vorabversion der neuen Oberfläche für Sponsor Max: Einstellungen „Stromtarif“ und „Tags & Karten“ neu, Sticker direkt am Handy beschreiben.

### Neu
- **Tags & Karten · Sticker beschreiben:** Aktion wählen, Handy einmal dranhalten, fertig. Geht in der Home-Assistant-App auf einem Handy mit NFC
- **Tags & Karten · Übernehmen:** Tags, die Home Assistant schon kennt, ohne Scannen einrichten
- **Tags & Karten:** eine richtige Seite statt eines Fensters. Gleiche Scans sind zusammengefasst, und es steht dabei, wenn ein Gerät oder Raum fehlt
- **Modul 14 · Einstellungen:** neue Seite mit Preis und Preisband, vier Reiter: Quelle, Preis, Geräte und Meldungen

### Geändert
- **Modul 14 · Ruhezeit:** Für Preisalarme gilt jetzt die gemeinsame Ruhezeit unter „Mitteilungen“. War dort noch nichts eingestellt, wird deine bisherige übernommen und gilt dann für alle Meldungen außer Alarm
- **Modul 14 · Sensor wählen** stellt die Quelle nicht mehr von „Automatisch“ um
- **Speichern-Leiste** erscheint in allen Modulen nur noch, wenn es etwas zu speichern gibt

### Behoben
- **Modul 14 · EPEX Spot „Total Price“:** Der Sensor liefert schon den Endpreis, trotzdem kamen Netzentgelt und Steuer noch einmal dazu
- **Modul 14:** „Verwerfen“ ließ die Auflösung im Preisband umgestellt. Netzentgelt mit gleicher Zeit für „von“ und „bis“ galt den ganzen Tag
- **Tags & Karten:** Änderungen blieben ohne Speichern stehen und wurden beim nächsten Schalter mitgespeichert
- **Tags & Karten:** „Testen“ führt jetzt aus, was auf der Seite steht, nicht den alten Stand
- **Tags & Karten:** Wer beim Anlernen die Seite verließ, dessen nächster Scan tat bis zu 30 Sekunden lang nichts

### Entfernt
- Die eigene Ruhezeit beim Preisalarm, der Balken „Alles gespeichert“ und der lange Text zu Sensoren und Ereignissen

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n29 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n29] - 2026-12-26

Neunundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Einstellungen › Darstellung samt Tablet-Modus neu, jede Einstellung wirkt wieder.

### Neu
- **Einstellungen · Tablet-Modus:** neue Seite mit einem Bild des Tablets, dem Zustand auf einen Blick und fünf Reitern
- **Tablet-Modus · Module:** eine Liste statt zwei. Je Modul „Leiste“, „Mehr“ oder „Aus“
- **Darstellung · drei neue Seiten in der Glas-Optik:** „Farben & Bewegung“ (bisher „Darstellung“), „Weihnachten“ (bisher „Weihnachts-Theme“) und „Startseite „Heute““
- **Startseite „Heute“:** Karten direkt in den Einstellungen ein- und ausblenden, eigene Schnellaktionen (bis zu 8) statt der festen vier, allgemeine Schwelle für leere Batterien (5, 10, 15 oder 20 %)
- **Adventskalender als Karte auf „Heute“:** Raster, Kranz, Sterne oder Dorf, verschiebbar und ausblendbar

### Geändert
- **Darstellung** ist sortiert nach „Für alle“, „Nur für dich“ und „Nur dieses Gerät“. Die Raumkarten schaltest du direkt dort um
- **Tablet-Modus · HA-App (Android):** Gerät auswählen statt den Dienst einzutippen
- **Start-Link** für Fully Kiosk und Kiosk Satellite führt auf die Startseite statt in die Einstellungen
- **Akzentfarbe** gilt jetzt auch für Tasten, Reiter und die neuen Bausteine. Bisher blieben die Tasten grün
- **Bewegung:** eine Einstellung für alles (Hausfluss, Wetter vor dem Haus, Lichterkette) und eine für das Wand-Tablet. Regen, Schnee und Wind vor dem Haus bewegen sich nur bei „Voll“
- **Weihnachten:** Die Werkzeuge zum Testen stehen auf einer eigenen Unterseite
- **Tablet-Modus:** „Kacheln wählen“ steht jetzt dort, wenn „Start“ die Module zeigt

### Behoben
- Die Einstellungen zum Tablet-Modus erschienen ohne Gestaltung, solange das Gerät nicht im Tablet-Modus war
- **Abgleich zwischen deinen Geräten:** Nach einem Fehler beim Öffnen versucht es das Panel jetzt von selbst wieder
- **Modul 3:** Der gewählte Zeitraum gilt jetzt auf allen deinen Geräten, wie bei Modul 4
- Lichterkette und Schneefall fehlten auf „Heute“ und in der Übersicht am Wand-Tablet
- Im Modus „Ruhig“ stand in den Einstellungen „Startet am 01.12.“, obwohl Weihnachten gerade lief
- „Kacheln wählen“ und die Schnellaktionen gingen beim Speichern verloren
- Die Einstellungen konnten einfrieren, wenn Home Assistant auf die Tikko-Abfrage nicht antwortete

### Entfernt
- „Jetzt abgleichen“ (die Taste erscheint nur noch bei einem Fehler) und die Zeile „Zeitraum Modul 3 und 4“, dort ließ sich nichts einstellen
- Ohne Wirkung in der neuen Oberfläche: Banner wie bisher, Kachelgröße, eigene Bewegung der Startseite, Vorlagen, Bubbles samt Lab, Anordnung zurücksetzen, Weihnachtliche Raum-Symbole, Alarmanlage schalten. Der Hinweis „Alarm ausgelöst“ bleibt
- „Nur Akzente“ bei Weihnachten. Wer das gewählt hatte, bekommt „Automatisch“. Ohne Blinken geht es mit Bewegung „Aus“

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n28 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n28] - 2026-12-26

Achtundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Korrektur für zwei Fehler aus dem Fehlerprotokoll.

### Behoben
- **Modul 13, 4 und 6 · Verlauf:** Der Verlauf der Entscheidungen ließ sich für Akku, Geräte und Rollläden nicht öffnen (Fehler-ID 210c21730b0c)
- **Modul 13 · nach einem Update:** Die Seite konnte beim ersten Öffnen abstürzen, weil sie noch den gemerkten Plan der alten Version las (Fehler-ID 931a14e93aab)
- **Alle Module · nach einem Update:** Gemerkte Werte einer anderen Version werden nicht mehr verwendet. Die Seite wartet kurz auf den aktuellen Stand

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n27 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n27] - 2026-12-26

Siebenundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Das Wandtablet zeigt die 3D-Symbole aus Tikko.

### Neu
- **Tablet-Modus · Tikko:** Gesichter und Aufgaben-Symbole erscheinen als 3D-Bilder aus Tikko statt als Emojis des Geräts. Das sieht auf jedem Tablet gleich aus, auch auf älteren
- **Einstellungen · Familie · Tikko:** Neuer Schalter „3D-Symbole aus Tikko zeigen“. Ist er aus, bleiben die Emojis des Geräts
- Die Bilder holt Home Assistant bei Tikko, prüft sie (nur kleine WebP-Bilder) und merkt sie sich. Fehlt ein Bild oder ist Tikko nicht erreichbar, bleibt das Emoji stehen

### Hinweise
- Braucht Tikko ab Version 3.3.0, mit älterem Tikko bleiben die Emojis. Nur mit Sponsor Max. Update von 2027.1.1n26 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n26] - 2026-12-26

Sechsundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Korrektur für die Einrichtung von Tikko.

### Behoben
- **Einstellungen · Familie · Tikko:** Adresse und Schlüssel verschwanden wieder, sobald die Seite im Hintergrund neu aufgebaut wurde. Eingaben und Cursor bleiben jetzt erhalten

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n25 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n25] - 2026-12-27

Fünfundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Die Familie erledigt ihre Aufgaben aus Tikko am Wandtablet.

### Neu
- **Tablet-Modus · Tikko:** Nach der Einrichtung erscheint in der linken Leiste unter „Mehr“ das Tikko-Symbol mit einem gelben Zähler. Kinder wählen ihr Bild (ohne PIN) und sehen ihre Aufgaben, können sich freie Aufgaben nehmen und „Fertig“ melden. Eltern geben ihre PIN ein, schauen nach, haken ab oder geben zurück
- **Einstellungen · Familie · Tikko:** Adresse und Schlüssel von Tikko eintragen, „Speichern und testen“, Tablet-Anzeige ein- oder ausschalten, Zähler ohne Anmeldung, Abmeldezeiten für Kinder und Eltern
- Der Schlüssel bleibt in Home Assistant. Das Tablet fragt nur über Home Assistant bei Tikko an. PIN, Rechte und Abmeldezeit prüft Tikko selbst

### Hinweise
- Braucht Tikko ab Version 3.1.0. Auf Rechner und Handy erscheint nichts von Tikko. Nur mit Sponsor Max. Update von 2027.1.1n24 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n24] - 2026-12-26

Vierundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Claude lässt sich in Modul 13 leichter mit dem Sparpiloten verbinden.

### Neu
- **Modul 13 · Zugang für Claude einschalten:** geht im KI-Fenster mit einem Tipp. Die KI steht danach auf „Vorschlagen“, du entscheidest über jeden Plan
- **Modul 13 · Verbunden:** Der Schritt „In Claude als Connector hinzufügen“ wird grün und zeigt, wann Claude zuletzt da war

### Behoben
- **Modul 13 · Claude meldete nach der Anmeldung „Server antwortet nicht“:** Die Adresse für Claude war auch zu sehen, wenn der Zugang aus war. Jetzt erscheint sie erst, wenn er an ist. Dazu steht dort, dass du dich als Administrator anmelden musst

### Geändert
- **Modul 13 · Geplante Aufgabe:** Schritt 4 beschreibt jetzt, wo du sie in Claude anlegst
- **Modul 13 · Claude-Zugang:** an die neue Werkzeug-Schnittstelle von Home Assistant 2026.12 angepasst, ältere Versionen gehen weiter

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n23 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n23] - 2026-12-26

Dreiundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Dein Haus in Modul 6 lässt sich genauer nachbauen, mit Terrassenüberdachung, Balkonen, bodentiefen Fenstern und Maßen in Zentimetern (v0.9).

### Neu
- **Modul 6 · Terrassenüberdachung:** Breite, Tiefe und Höhe stellst du ein, das Dach ist aus Glas oder geschlossen
- **Modul 6 · Aufdach- und Unterdach-Markise:** liegen auf oder unter der Überdachung und fahren im Bild mit
- **Modul 6 · Senkrechtmarkise:** vorn, links oder rechts an der Überdachung oder vor einem Fenster. An der Seite rechnet Modul 6 mit der Himmelsrichtung dieser Seite
- **Modul 6 · Bis zu sechs Markisen:** vorher waren es drei
- **Modul 6 · Bodentiefe Fenster:** auf Wunsch mit französischem Balkon, aus Stäben oder Glas
- **Modul 6 · Balkon:** Breite, Tiefe und Geländer stellst du ein. Er passt an jede obere Etage und in den Giebel
- **Modul 6 · Im Dach:** Fenster können in einer Gaube sitzen. In den Giebel passen jetzt auch breite Fenster und Türen
- **Modul 6 · Eigene Maße:** Breite, Höhe, Abstand von links und Höhe über dem Boden trägst du in Zentimetern ein
- **Modul 6 · Verschieben:** Fenster lassen sich jetzt auch nach oben und unten ziehen. Sie rasten an den Kanten der anderen ein. Die Pfeile gehen in Schritten von 1, 10 oder 50 cm
- **Modul 6 · Kopieren:** setzt dasselbe Teil mit seinen Maßen noch einmal daneben

### Geändert
- **Modul 6 · Haus einrichten:** Wandlängen gehen auf 10 cm genau, vorher auf 50 cm. Das Dach ist so hoch gezeichnet wie im 3D-Bild
- **Modul 6 · Markise:** kann auch an einer oberen Etage hängen, etwa über dem Balkon

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n22 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.
- Ein bereits eingerichtetes Haus bleibt, wie es ist.

## [2027.1.1n22] - 2026-12-26

Zweiundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Die Seite springt auf iPad und iPhone nicht mehr von allein nach oben.

### Behoben
- **Alle Module · Seite sprang am iPad und iPhone von allein nach oben:** Kamen neue Werte, war die Seite für einen winzigen Moment zu kurz, und Safari schob sie hoch. Am weitesten in Modul 8 (Statistik) und Modul 11, am iPhone ganz unten in fast jedem Modul. Jetzt bleibt sie stehen, bis der neue Inhalt vollständig da ist

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n21 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n21] - 2026-12-26

Einundzwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Modul 13 ist neu geordnet und misst, wie viel Strom beim Speichern verloren geht (v0.9.2).

### Neu
- **Modul 13 · Vier Reiter:** Jetzt, Plan, Sparbuch und KI statt einer langen Seite. „Jetzt“ zeigt, was der Akku gerade tut, was als Nächstes kommt und was heute gespart wurde
- **Modul 13 · Verlust beim Speichern:** Wird aus den Werten deines Speichers gemessen, beim Zendure getrennt für Laden, Akku und Entladen. Danach rechnet der Sparpilot mit dem echten Wert. Von Hand einstellen geht weiterhin
- **Modul 13 · So rechnet er damit:** Ein Beispiel mit deinen Strompreisen zeigt, ab welchem Preis sich Netzladen lohnt

### Geändert
- **Modul 13 · Einstellungen:** Eine kurze Übersicht nach Themen, jede Zeile nennt den Stand. Die Schalter aus „Was soll er berücksichtigen?“ stehen jetzt auch dort
- **Modul 13 · Einrichtung:** Die Karte erscheint nur noch, wenn etwas fehlt. Sonst steht die Prüfung in den Einstellungen unter „Verbindung“
- **Modul 13 · Plan:** Die Liste aller Abschnitte öffnet sich beim Antippen

### Hinweise
- Die Messung braucht etwa fünf volle Ladungen. Bis dahin gilt der eingestellte Wert, ab Werk 20 % Verlust. Hattest du ihn selbst geändert, bleibt deine Einstellung, bis du „Automatisch“ wählst
- Der Tablet-Modus bleibt, wie er ist
- Nur mit Sponsor Max. Update von 2027.1.1n20 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n20] - 2026-12-25

Zwanzigste Vorabversion der neuen Oberfläche für Sponsor Max: Aus der Spar-Automatik wird der Sparpilot. Er rechnet mit Wetter und Strompreisen alle 15 Minuten, führt ein Sparbuch und lässt auf Wunsch eine KI planen (v0.9.1).

### Neu
- **Modul 13 · Sparbuch:** Zeigt für Tag, Monat und Jahr, was der Akku gespart hat und wie viel davon durch die Optimierung dazukam. Verglichen wird mit einem gedachten Akku, der in der reinen Automatik nebenher läuft. Darunter steht, welche Betriebsart wann aktiv war
- **Modul 13 · Akku bezahlt:** Trag den Kaufpreis ein, dann siehst du, wie viel davon schon hereingeholt ist
- **Modul 13 · KI plant (Sponsor Max):** Eine KI erstellt den Plan selbst oder schlägt ihn nur vor. Sie begründet jede Abweichung, und du siehst beide Pläne im Vergleich. Ab Werk aus
- **Modul 13 · Zwei Wege zur KI:** Über einen API-Zugang (Claude, ChatGPT oder eine andere KI aus Home Assistant) oder über dein Claude-Abo mit einem Connector. Die Einrichtung führt Schritt für Schritt durch beide Wege
- **Modul 13 · Sag es ihr einfach:** Schreib der KI, was ansteht, zum Beispiel „Am Samstag kommen acht Gäste“. Sie plant es ein
- **Modul 13 · Was darf die KI wissen?:** Du entscheidest einzeln über Geräte, Heizung, Auto, Anwesenheit, Kalender und Feiertage. Namen von Personen und Geräten, Titel und Orte von Terminen gehen nicht hinaus. Was du ihr selbst schreibst, geht im Wortlaut an den Anbieter
- **Modul 13 · Wetter:** Bei Wolken rechnet der Sparpilot mit weniger Sonne, bei Kälte mit mehr Verbrauch
- **Modul 13 · Solar-Prognose:** Lernt jeden Tag aus Prognose und Wirklichkeit deiner Anlage
- **Modul 13 · Speichergröße:** Vom Speicher übernehmen, selbst eintragen oder beim Entladen messen lassen
- **Modul 13 · Reserve für den Notfall:** Behält einen Teil zurück, bei Sturmwarnung mehr. Ab Werk aus
- **Modul 13 · Negative Strompreise und Akku schonen:** Lädt voll, wenn du Geld dafür bekommst, und füllt sonst erst kurz vor dem Bedarf ganz auf
- **Modul 13 · Strompreis alle 15 Minuten:** Laden, Warten und Versorgen auf die Viertelstunde genau. Tippe im Diagramm eine Viertelstunde an, um Preis, Ladestand, Sonne und Verbrauch zu sehen

### Geändert
- **Modul 13 · Sparpilot:** Neuer Name für die Spar-Automatik. Deine Einstellungen bleiben
- **Modul 13 · Verlauf:** Heißt jetzt Sparbuch. Die bisher gezählte Ersparnis bleibt erhalten
- **Modul 13 · Zeitleiste:** Sucht die günstigste Folge für den ganzen Zeitraum und wechselt nicht wegen kleiner Preissprünge hin und her

### Hinweise
- Der Anteil der Optimierung wird ab diesem Update gezählt. Prognose, Verbrauch bei Kälte und gemessene Speichergröße brauchen einige Tage
- Der Sparpilot prüft jeden Plan der KI. Die Grenzen deines Speichers, die Sperre fürs Auto und was du von Hand einstellst, kann sie nicht ändern. Antwortet sie nicht, gilt der eigene Plan des Sparpiloten
- Der API-Zugang kostet beim Anbieter extra und ist in Claude Free und Pro nicht enthalten. Für den Weg über das Claude-Abo muss Home Assistant von außen erreichbar sein
- Mit Tibber direkt verbunden ist für die Viertelstunden nichts einzustellen, bei einem Preis-Sensor gelten sie, wenn er sie liefert
- Nur mit Sponsor Max. Update von 2027.1.1n19 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n19] - 2026-12-25

Neunzehnte Vorabversion der neuen Oberfläche für Sponsor Max: Am Haus in Modul 6 wird es nachts dunkel, und der Mond zieht seine Bahn (v0.9).

### Neu
- **Modul 6 · Mond:** Nach Sonnenuntergang zeigt das 3D-Haus den Mond in seiner aktuellen Phase, von der schmalen Sichel bis zum Vollmond. Bahn, Aufgang und Untergang sind für deinen Ort gerechnet
- **Modul 6 · Nacht:** Erst Dämmerung, dann Sterne. Der Mond beleuchtet das Haus je nach Phase, und offene Fenster leuchten
- **Modul 6 · Regler:** Zieh die Uhrzeit in den Abend, um die Nacht im Voraus zu sehen
- **Modul 6 · Kacheln:** Nachts steht dort statt der Sonne, wie viel vom Mond beleuchtet ist

### Behoben
- **Alle Module · Seite rutschte beim Scrollen noch ein Stück weiter:** Vor allem am Handy schob sie sich manchmal um knapp 100 Pixel, wenn neue Werte kamen. Die Korrektur aus 2027.1.1n17 griff nicht in jedem Fall

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n18 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n18] - 2026-12-25

Achtzehnte Vorabversion der neuen Oberfläche für Sponsor Max: Modul 6 fährt jetzt auch Markisen und zeigt dein eigenes Haus (v0.8).

### Neu
- **Modul 6 · Markise (Beta):** Ausfahren, Einfahren und Stopp, dazu ein Bild mit der Stellung. Vor der ersten Fahrt kommt die Fahrprobe
- **Modul 6 · Haus:** „Räume“ und „Fassade“ sind jetzt ein Reiter. Tippe am 3D-Haus ein Fenster oder die Markise an und fahr es direkt
- **Modul 6 · Haus einrichten:** Dach, First, Etagen, Größe, Farben und jedes Fenster, wie es bei dir wirklich ist, auch Dachfenster und Fenster ohne Rollladen. Der Platz am Haus bestimmt die Himmelsrichtung für den Hitzeschutz
- **Modul 6 · Schützen:** Die Markise fährt ein, sobald eine Böe die Windgrenze erreicht, eine halbe Stunde vor angesagtem Wind, eine Stunde vor Gewitter, bei Regen und bei Sonnenuntergang. Die Grenze kommt aus der Windwiderstandsklasse
- **Modul 6 · Beschatten:** Auf Wunsch fährt sie bei Sonne von selbst aus. Vorher schreibt ein Probelauf 14 Tage lang nur auf, was sie getan hätte. Dafür braucht es einen eigenen Windmesser in Modul 9
- **Modul 6 · Meldung:** Kommt die Markise nicht herein, meldet sich das Handy sofort, auch in der Ruhezeit
- **Modul 6 · Windgrenze:** Außenjalousien und Stoffrollos fahren ab ihrer eigenen Grenze hoch und bleiben bei Wind oben
- **Modul 6 · Urlaub:** Ist in Modul 1 Urlaub eingestellt, fahren die Rollläden auf Wunsch jeden Tag zu etwas anderen Zeiten. Ab Werk aus
- **Modul 6 · Tablet-Modus:** Die Markise lässt sich dort einfahren und stoppen, aber nicht ausfahren
- **Fehler-Check:** Modul 6 ist dabei, zum Beispiel „Rollladen fährt nicht“, „Fährt zu oft“ oder „Markise fährt nicht ein“
- **Suche:** „Alle Rollläden zu“, „Küche auf“ und „Markise einfahren“ als Befehl
- **Tags & Karten:** Alle Rollläden schließen, alle auf Schatten, Markise einfahren. Öffnen gibt es bewusst nicht, denn Karten lassen sich kopieren
- **Anleitung:** Modul 6 hat eine eigene Anleitung als PDF
- **Modul 15 · Fahrten zählen:** Ein Termin kann auch nach einer Zahl von Fahrten fällig werden, zum Beispiel „Rollladen prüfen“ nach zwei Jahren oder 5.000 Fahrten. Fahrten am Schalter an der Wand zählen mit
- **Modul 11 · Abfahrt-Prüfung:** Nennt auf Wunsch auch Rollläden, die oben sind, und eine Markise, die draußen ist. Ab Werk aus
- **Modul 1 · Raum:** „Warum gerade so?“ sagt, wenn die Sonne gerade ins Zimmer scheint oder der Rollladen sie abhält

### Hinweise
- **Markise:** Fällt Home Assistant, das Funknetz oder der Strom aus, fährt sie nicht ein. Ein Windwächter direkt am Antrieb schützt auch dann
- Nur mit Sponsor Max. Update von 2027.1.1n17 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n17] - 2026-12-25

Siebzehnte Vorabversion der neuen Oberfläche für Sponsor Max: Die Seite springt beim Scrollen nicht mehr zurück.

### Behoben
- **Alle Module · Seite sprang beim Scrollen nach oben:** Kam beim Scrollen ein neuer Wert aus Home Assistant, wurdest du ein Stück zurückgeworfen. Jetzt bleibt die Seite dort, wo du bist

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n16 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n16] - 2026-12-25

Sechzehnte Vorabversion der neuen Oberfläche für Sponsor Max: Modul 6 fährt deine Rollläden (v0.7), Modul 13 plant den Batteriespeicher mit dem Auto (v0.9).

### Neu
- **Modul 6 · Rollläden fahren (Beta):** Auf, Zu, Schatten und Stopp je Fenster und für alle. Gefahren wird nur, was du auswählst
- **Modul 6 · Fahrprobe:** Du siehst einmal zu, danach kennt das Modul die richtige Richtung. Ohne Probe fährt nichts
- **Modul 6 · Hitze draußen halten:** An heißen Tagen schließt jeder Rollladen zum Teil, solange die Sonne auf sein Fenster scheint. Kleine Wolken zählen nicht. Drei Stufen: aus, zeigen und steuern, ab Werk aus
- **Modul 6 · Rückblick:** Beim Einstellen siehst du, was der Hitzeschutz gestern getan hätte und wie ein heißer Julitag liefe
- **Modul 13 · Auto in der Zeitleiste:** Sobald das Auto angesteckt oder abgesteckt wird, rechnet die Spar-Automatik neu. Ladeplan, Modus und Schnellstart kommen aus Modul 8
- **Modul 13 · Netzladen neben dem Auto:** Weicht den Ladezeiten des Autos aus oder läuft auf Wunsch zugleich. Ins Auto entlädt der Akku dabei nie
- **Modul 13 · Meldungen aufs Handy:** Steuerung pausiert, Speicher folgt nicht, Netzladen abgebrochen. Auf Wunsch auch, wenn das Netzladen beendet ist
- **Heute · Akku:** Die Kachel nennt mit Spar-Automatik, was der Speicher gerade tut und was danach kommt
- **Modul 6 · Sonnenwärme nutzen:** An kalten Tagen schließt die Sonnenseite erst, wenn die Sonne weg ist
- **Modul 6 · Fluchtweg:** Meldet Modul 11 Rauch, Hitze oder CO, gehen auf Wunsch alle Rollläden hoch. Ab Werk aus
- **Modul 6 · Umzug aus Modul 9:** Modul 6 übernimmt den Hitzeschutz auf Wunsch, mit Rückweg. Bis dahin bleibt alles, wie es ist
- **Modul 6 · Morgens und abends:** Öffnet, wenn es hell wird, und schließt, wenn es dunkel wird, mit deinen Uhrzeiten als Grenze. Oder nach fester Uhrzeit. Feiertage zählen wie das Wochenende. Drei Stufen: aus, zeigen und steuern, ab Werk aus
- **Modul 6 · Ausnahmen:** Jeder Rollladen kann eigene Zeiten haben, eingestellt in Sätzen mit Vorschau auf morgen
- **Modul 6 · Tagesplan:** Zeigt je Rollladen, was heute war und was noch kommt
- **Modul 6 · Warum?:** Jede Fahrt von selbst steht mit Grund unter „Heute entschieden“ und lässt sich zurücknehmen. Auch was nicht gefahren ist, steht da
- **Modul 6 · Deine Hand geht vor:** Fährst du selbst, auch am Schalter an der Wand, ruht die Automatik für diesen Rollladen bis zum nächsten Morgen. Einstellbar
- **Modul 6 · Fassade mit Sonnenbahn:** Dein Haus in 3D mit Rollläden, Schatten und Sonne für jede Uhrzeit des Tages
- **Modul 6 · Schutz:** Eine offene Tür schließt nie von selbst. Bei Frost nach Nässe fährt nichts von selbst. Bei Sturm fährt es auf Wunsch ganz auf oder ganz zu
- **Modul 6 · Störung:** Kommt ein Rollladen nicht an, folgt ein zweiter Versuch und danach eine Meldung aufs Handy
- **Modul 6 · Tablet-Modus:** Reiter Jetzt, Fassade und Tagesplan. Fahren geht ohne PIN, Einstellen mit PIN, wenn gesetzt
- **Räume und Heute:** Jeder Raum zeigt seine Rollläden mit Stellung und nächster Fahrt, der Tagesplan auf „Heute“ hat die Zeile „Rollläden“

### Geändert
- **Modul 9:** Fährt Modul 6 einen Rollladen, laufen auch die Aktionen bei Warnung über Modul 6. Eine offene Tür hält ihn dann auf, und die Fahrt steht mit Grund unter „Heute entschieden“
- **Modul 13 · Netzladen:** Kommt nach fünf Minuten fast nichts im Akku an, wird es einmal neu versucht, dann gestoppt und gemeldet
- **Modul 13 · Üblicher Verbrauch:** Stunden, in denen das Auto lud, zählen nicht mehr mit. Werktage und Wochenende werden getrennt gelernt
- **Modul 13 · Zeitleiste:** Klarer aufgebaut: ein Satz mit der Kernaussage, drei beschriftete Diagramme mit Symbolen, Uhrzeiten und Werten und nur vier Farben. Tippen auf einen Balken erklärt die Stunde
- **Modul 13:** Heißt jetzt kurz „Batteriespeicher“. Netzstrom ist überall blau

### Für Entwickler
- Neues Nachladepaket `szene` (three.js), geladen erst mit dem 3D-Bild. Neue Fähigkeiten `beschattung.status`, `beschattung.plan` und `beschattung.sonne`

### Hinweise
- Tore, Türen und Markisen lassen sich nicht auswählen. Urlaub und Markise folgen in der nächsten Stufe
- Hitzeschutz und Sonnenwärme brauchen das Wetter aus Modul 9. Ob die Sonne wirklich scheint, lernt Modul 6 an fünf Tagen aus deiner Solaranlage
- Eine Tür ohne eigenen Kontakt schließt nie von selbst. Den Kontakt wählst du in den Einstellungen des Rollladens
- Störungen melden sich ab Werk an die Handys aus dem Hausplan oder Modul 8. Ändern unter Modul 13 › Einstellungen oder Einstellungen › Mitteilungen
- Nur mit Sponsor Max. Update von 2027.1.1n15 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n15] - 2026-12-25

Fünfzehnte Vorabversion der neuen Oberfläche für Sponsor Max: Spar-Automatik für den Batteriespeicher (Modul 13 v0.8).

### Neu
- **Modul 13 · Spar-Automatik:** Zweite Automatik, die alles verbindet: lädt mit Sonne, lädt günstigen Strom aus dem Netz und gibt ihn in teuren Stunden ans Haus ab
- **Modul 13 · Zeitleiste:** Zeigt im Voraus, was der Speicher wann tut und warum, mit Strompreis, Ladestand, Sonne und Verbrauch. In den anderen Betriebsarten als Vorschau
- **Modul 13 · Auslassen:** Einzelne Abschnitte der Zeitleiste lassen sich überspringen, der Rest wird neu gerechnet

### Geändert
- **Modul 13:** Der bisherige Plan nach Strompreis geht in der Spar-Automatik auf. Stand er auf „steuern“, ist sie nach dem Update an
- **Modul 13:** Beim Aufsparen für teure Stunden lädt Überschuss von der Sonne weiter
- **Modul 13:** Die Zeitleiste gibt es auch mit festem Strompreis, dann nur mit Sonne und Verbrauch

### Behoben
- **Modul 13:** In den Einstellungen stand bei der Batterie „nicht gewählt“, wenn Laden und Entladen je einen eigenen Sensor haben. Jetzt steht dort die Leistung, zum Beispiel „lädt 30 W“
- **Symbole:** Die Batterie hatte an einigen Stellen eine Tür als Symbol

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n14 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n14] - 2026-12-25

Vierzehnte Vorabversion der neuen Oberfläche für Sponsor Max: Korrektur für Modul 13.

### Behoben
- **Modul 13:** Die Seite blieb bei „Die Steuerung wird geladen“ stehen, der Speicher ließ sich nicht bedienen. Das galt für alle Geräte und den Tablet-Modus
- **Modul 13:** Antwortet die Steuerung wirklich nicht, steht das jetzt nach einigen Sekunden da, statt endlos zu laden

### Für Entwickler
- Das Abo nimmt den Stand eines Moduls mit und ohne `async`. Fehler darin stehen einmal als Warnung im Protokoll. Ein Test abonniert jede Quelle in einem echten Home Assistant

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n13 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n13] - 2026-12-25

Dreizehnte Vorabversion der neuen Oberfläche für Sponsor Max: Modul 13 steuert deinen Batteriespeicher.

### Neu
- **Modul 13 · Speicher steuern (Beta, v0.7):** Fünf Betriebsarten: Automatik, PV laden, Haus aus Batterie, Halten und Netzladen bis zu einem Ziel. Die Steuerung ist ab Werk aus
- **Modul 13 · Zendure:** Findet Zendure Manager und Speicher selbst und prüft Zähler, Vorzeichen, Sicherungsgruppe, HEMS und Verbindung. Fehlt etwas, steht dort, was zu tun ist
- **Modul 13 · Andere Speicher:** Jeder Betriebsart lassen sich bis zu drei Schritte zuordnen: Auswahl, Schalter, Zahl oder Skript aus Home Assistant
- **Modul 13 · Plan nach Strompreis:** Lädt in billigen Stunden aus dem Netz und hält den Akku für teure zurück. Stufen aus, zeigen und steuern, ab Werk aus
- **Modul 13 · Verlauf:** Geladen aus Sonne und Netz, ins Haus geliefert und Ersparnis für 7 Tage, 30 Tage und 12 Monate. Gezählt wird ab diesem Update
- **Modul 13 · Akku nicht ins Auto entladen:** Solange die Wallbox aus Modul 8 lädt, hält der Speicher seinen Ladestand. Abschaltbar und für eine Ladung zurücknehmbar
- **Modul 13 · Tablet-Modus:** Reiter Jetzt, Preis-Plan und Verlauf in der Optik der anderen Tablet-Module, mit Bild von Haus, Speicher und Netz und Knopf „Speicher einstellen“ (mit PIN, wenn gesetzt)

### Für Entwickler
- Modul 13 hat Treiber (`batterie_treiber.py`): `zendure` und `eigen`. Neue Speicher kommen als eigene Klasse dazu

### Hinweise
- Für Zendure wird die Integration aus HACS gebraucht. Andere Speicher müssen in Home Assistant steuerbar sein und selbst auf den Zähler regeln können
- Der Plan braucht stündliche Preise aus Modul 14, die Größe des Speichers und den Ladestand. Sonne aus Modul 16 und gelernter Verbrauch machen ihn genauer
- Wird der Speicher von Hand umgestellt, pausiert Modul 13, bis man es wieder übernehmen lässt
- Nur mit Sponsor Max. Update von 2027.1.1n12 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n12] - 2026-12-25

Zwölfte Vorabversion der neuen Oberfläche für Sponsor Max: Korrektur für die Seitenleiste am iPad.

### Behoben
- **Seitenleiste am iPad:** Die Leiste links konnte ohne Symbole und Namen dastehen, bis man die Seite verließ und zurückkam. Sie ist jetzt anders aufgebaut und zeichnet sich beim Zurückkehren in die App selbst neu

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n11 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n11] - 2026-12-24

Elfte Vorabversion der neuen Oberfläche für Sponsor Max: Seiten bleiben beim Lesen stehen, Schalter reagieren sofort und Module springen nicht mehr weg.

### Behoben
- **Modul 8 · Seite sprang nach oben:** Wird die Seite kurz niedriger, bleibt sie nicht mehr weiter oben hängen
- **Alle Module · Schalter in Fenstern:** Ein Schalter in einem offenen Fenster (zum Beispiel „Fensterregelung in diesem Raum“) legt jetzt sofort sichtbar um. Klappt das Schalten nicht, springt er zurück und es erscheint ein Hinweis
- **Alle Module · Offene Fenster:** Jedes Fenster zeigt jetzt laufend die aktuellen Werte. Scrollstelle und angefangene Eingaben bleiben dabei erhalten
- **Alle Module · Sprung in ein anderes Modul:** Nach dem Zurückkehren ins Dashboard konnte die Ansicht nach kurzer Zeit in das früher geöffnete Modul springen, zum Beispiel in den Hausfluss. Das passiert nicht mehr
- **Karten · Schrift zu klein und zu grau:** In Karten auf der Startseite und in Modulen mit verschiebbaren Karten waren Überschriften, Werte und Knöpfe teils versehentlich klein und grau. Sie haben wieder ihre richtige Größe und Farbe

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n10 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n10] - 2026-12-24

Zehnte Vorabversion der neuen Oberfläche für Sponsor Max: Das Haus schaltet pünktlich auf „Abwesend“.

### Behoben
- **Modul 1 · Automatisch abwesend:** Das Haus schaltet jetzt nach der eingestellten Wartezeit um. Bisher begann sie bei jedem Ortswechsel einer Person (zum Beispiel Arbeit, unterwegs, Sport) von vorn, dadurch dauerte es oft viel länger
- **Modul 1 · Neustart und Ausfall der Ortung:** Beides startet die Wartezeit nicht mehr neu
- **Modul 1 · Eigene Home-Zone:** Beim Verlassen gilt immer die volle Wartezeit. Bisher konnte das Haus sofort umschalten

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n9 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n9] - 2026-12-23

Neunte Vorabversion der neuen Oberfläche für Sponsor Max: Der neue Fehler-Check prüft Probleme selbst und füllt das Ticket für dich aus.

### Neu
- **Fehler-Check:** Du klickst dein Problem an, Strom & Wärme prüft Messwerte, Einstellungen, Entscheidungen, Befehle und Geräte und sagt, wo es klemmt. Zur Wahl stehen 143 Probleme, dazu eine Suche und „Weiß ich nicht“. Du findest ihn unter Einstellungen › System, unter jeder Modulseite („Stimmt etwas nicht?“) und beim Anlegen eines Fehler-Tickets.
- **Fehler-Check · Anzeige und Bedienung:** Bei Flackern, abgeschnittenen Texten oder Knöpfen ohne Wirkung misst er 15 Sekunden lang auf der Seite oder zeichnet einen Tipp auf.
- **Fehler-Check · Bericht:** Den fertigen Bericht sendest du als Ticket, hängst ihn an ein offenes Ticket oder speicherst ihn als Datei. Du siehst ihn vorher ganz. Räume und Geräte heißen darin „Raum A“ oder „Thermostat 1“, echte Namen nur, wenn du sie freigibst.
- **Diagnose herunterladen:** Die Datei aus Home Assistant enthält denselben Bericht. Das hilft, wenn das Dashboard selbst nicht lädt.

### Geändert
- **Support-Tickets · Datenschutz-Hinweis:** Er nennt jetzt auch den Bericht aus dem Fehler-Check und muss vor dem nächsten Ticket einmal neu bestätigt werden.

### Hinweise
- Der Fehler-Check liest nur. Er schaltet nichts, ändert keine Einstellung und sendet nichts von selbst.
- Vergangene Messwerte holt er noch nicht zurück, und die Berechnung der Module rechnet er noch nicht unabhängig nach. Beides folgt.
- Nur für Administratoren. Nur mit Sponsor Max. Update von 2027.1.1n8 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n8] - 2026-12-23

Achte Vorabversion der neuen Oberfläche für Sponsor Max: Das Blatt „E-Auto einstellen“ zeigt jetzt auch die Preissperre.

### Neu
- **E-Auto · Preissperre im Blatt:** Ein neuer Satz zeigt, ob das Netz bei teurem Strom gesperrt ist und ab welchem Preis. Beides lässt sich dort ändern.

### Behoben
- **E-Auto · Preis geändert, trotzdem gesperrt:** Wer „billiger Strom“ über die Preissperre stellte, sah nicht, dass die Sperre weiter galt. Das Blatt weist jetzt darauf hin und hebt die Sperre auf Wunsch mit einem Tipp an.
- **E-Auto · Folge der Einstellung:** Der Text unter den Sätzen berücksichtigt die Preissperre, statt immer Strom aus dem Netz anzukündigen.

### Hinweise
- Die Preissperre ändert sich nie von selbst. Steht sie bei dir niedriger als der Preis für billigen Strom, zeigt das Blatt den Hinweis beim Öffnen.
- Nur mit Sponsor Max. Update von 2027.1.1n7 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n7] - 2026-12-23

Siebte Vorabversion der neuen Oberfläche für Sponsor Max: Die Versions-Statistik sendet wieder.

### Behoben
- **Einstellungen · Versions-Statistik:** Mit einer next-Version wurde nichts mehr gesendet, obwohl die Statistik eingeschaltet war. „Nächste Meldung“ blieb auf „gleich“, „Aktive Module“ leer. Jetzt meldet sie sich wieder höchstens einmal pro Tag, die Einstellung und die Kennung bleiben.

### Hinweise
- Wer die Statistik ausgeschaltet hat, sendet weiterhin nichts.
- Nur mit Sponsor Max. Update von 2027.1.1n6 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n6] - 2026-12-23

Sechste Vorabversion der neuen Oberfläche für Sponsor Max: Modul 1 Fenster & Heizung ist neu gegliedert, alle Einstellungen stehen an einem Ort, die Regeln gelten fürs ganze Haus, und die Berechnungen sind überarbeitet.

### Neu
- **Modul 1 · Einstellungen an einem Ort:** Heizplan, Fenster, Anwesenheit, Wetter, Meldungen, Kosten, Räume, Geräte und Ansicht stehen in einem Blatt. Du öffnest es mit „Einstellungen“ auf der Modulseite oder wie gewohnt unter Einstellungen › Module.
- **Modul 1 · Regeln fürs ganze Haus:** Eine Regel stellst du einmal ein, alle Räume mit diesem Wert ziehen mit, neue Räume übernehmen sie. Räume, die davon abweichen, bleiben unverändert und werden genannt, „Angleichen“ holt sie dazu.
- **Modul 1 · Raum antippen:** Ein Blatt zeigt, was gerade passiert und warum, den Heizplan und den Verlauf des Raums.
- **Modul 1 · Wärme je Raum:** Geschätzte Wärme für heute und die letzten 14 Tage in kWh, dazu die Außentemperatur und der Vergleich mit gestern zur gleichen Zeit.
- **Modul 1 · Neue Berechnung:** Das Wetter wirkt gleitend, alle Automatiken zusammen verschieben das Ziel um höchstens 2 °C, und Vorheizen rechnet mit dem ganzen Temperatursprung. Unter Einstellungen › Geräte › Zielberechnung siehst du alt und neu nebeneinander. Gesteuert wird erst neu, wenn du es dort einschaltest.
- **Modul 1 · So entsteht das Ziel:** Das Raum-Blatt zeigt, was der Heizplan vorgibt und was Profil, Wetter und Hausplan daran ändern.
- **Modul 1 · Heizung ohne Wirkung:** Ein Hinweis erscheint, wenn ein Raum heizt, aber nicht wärmer wird.
- **Modul 1 · Sensoren:** „Wärme heute“ je Raum, dazu „Pünktlich warm“ (ab Werk ausgeschaltet).
- **Heizkosten je Raum:** Der Gaszähler aus Haus › Gas lässt sich als Gesamtzähler wählen, auch in m³.

### Geändert
- **Modul 1 · Seite:** Oben steht „Jetzt wichtig“ mit der dringendsten Meldung, darunter Räume, Geräte und Auswertung. Am Handy erscheinen die Räume als Zeilen.
- **Modul 1 · Speichern:** Änderungen gelten erst mit „Speichern“ und lassen sich danach rückgängig machen. Offene Änderungen gehen beim Schließen nicht verloren.
- **Modul 1 · Pausenzeit:** Das Diagramm und die Minuten je Raum sind weg, auch im Tablet-Modus. Dort steht jetzt die Wärme je Tag.
- **Modul 1 · Ersparnis:** Sie zählt jetzt nur die Wärme, die bei offenem Fenster wirklich eingespart wurde, statt Pausenzeit mal feste Leistung. Die Werte fallen dadurch meist kleiner aus.
- **Messräume:** Du richtest sie jetzt unter „Räume“ ein.

### Entfernt
- **Modul 1:** Karte „Verbunden mit“, Kopfbilder, „Raumkarten wie bisher“ und der Anpassen-Modus. Reihenfolge und Ausblenden stehen unter Einstellungen › Ansicht.
- **Pausen-Sensoren:** Sensoren zur Pausenzeit, die nirgends verwendet werden, entfallen nach dem Update. Benutzte bleiben und sind als veraltet gekennzeichnet.

### Behoben
- **Modul 1 · Wärme heute:** Die Zahl zeigte die geschätzte Ersparnis statt der Wärme.
- **Modul 1 · Temperaturfühler:** Meldete sich ein Fühler nicht mehr, regelte der Raum weiter mit dem alten Wert. Jetzt übernimmt das Thermostat, und ein Hinweis erscheint.
- **Modul 1 · Fensterkontakt:** Ein Kontakt ohne Verbindung galt sofort als geschlossen. Jetzt bleibt ein offenes Fenster noch 30 Minuten als offen gemerkt, danach heizt der Raum wieder und meldet den Ausfall.

### Hinweise
- Deine Einstellungen bleiben, wie sie sind. Die Wärme je Raum zählt ab dem Update, ältere Tage bleiben leer.
- Gesucht wird in Automationen, Skripten, Szenen, Dashboards und Vorlagen von Home Assistant. Nutzt du einen Pausen-Sensor außerhalb, zum Beispiel in Node-RED oder Grafana, stelle vorher um.
- Nur mit Sponsor Max. Update von 2027.1.1n5 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n5] - 2026-12-23

Fünfte Vorabversion der neuen Oberfläche für Sponsor Max: Jeder Raum hat jetzt einen Grundriss, dazu Korrekturen zu Räume, Plan und Bericht nach den ersten Rückmeldungen.

### Neu
- **Räume · Grundriss:** Jede Raum-Seite zeigt den Raum von oben: Fenster, Türen, Möbel und alle Geräte mit ihrem Zustand, zum Beispiel „pausiert“, „offen“ oder „60 %“. Ein Tipp auf ein Gerät öffnet seine Einzelheiten.
- **Räume · Raum zeichnen:** Ecken, Wände, Fenster, Türen, Möbel und Geräte ziehst du an ihren Platz, Maße lassen sich eintippen, auch für L-Formen. Die Fläche rechnet sich daraus aus.
- **Räume · Früherer Grundriss:** Räume, die du schon in Modul 0 gezeichnet hattest, bringen Umriss, Fenster, Türen, Möbel und Geräte mit. Alle anderen starten mit einem Vorschlag.

### Geändert
- **Räume · Geräte:** Beim Einstellen eines Raums steht unter jedem Gerät die Entität aus Home Assistant. Danach lässt sich auch suchen.
- **Räume · Übersicht:** Die Karte „Noch ohne Raum“ ist weg. Geräte ordnest du beim Einstellen des Raums zu.

### Behoben
- **Räume, Plan und Bericht · Einstellungen:** Der Knopf oben rechts reagierte nicht. Jetzt öffnet er wieder die Einstellungen der Seite.
- **Räume · Geräte:** Kontakte ohne Fensterbezug heißen nicht mehr „Fensterkontakt“, Messwerte haben ein Komma statt eines Punkts.

### Hinweise
- Den Grundriss ändern nur Administratoren, ansehen kann ihn jeder. Einen Gesamtplan des ganzen Hauses gibt es weiterhin nicht.
- Nur mit Sponsor Max. Update von 2027.1.1n4 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n4] - 2026-12-23

Vierte Vorabversion der neuen Oberfläche für Sponsor Max: Das Haus erklärt, was es von selbst geschaltet hat, du kannst es zurücknehmen, Einstellungen liest du als Sätze, und alles erscheint in der neuen Optik „Glas“. Neu sind auch Räume, Hausplan und Bericht.

### Neu
- **Startseite · Heute entschieden:** Eine neue Karte zeigt die letzten Schaltungen von Heizung, Warmwasser und E-Auto. Über „Anpassen“ lässt sie sich verschieben oder ausblenden.
- **Warum?:** Jede Schaltung nennt ihren Grund und die Bedingungen mit Soll und Ist, zum Beispiel „Überschuss mindestens 2 kW, gerade 2,6 kW“.
- **Rückgängig:** Administratoren nehmen eine Entscheidung mit einem Tipp zurück. Vorher steht da, was passiert und wie lange es gilt. „Wieder automatisch“ beendet es vorzeitig.
- **Verlauf:** Alle Entscheidungen der letzten 30 Tage, nach Tagen sortiert und nach Modul gefiltert.
- **Einstellen in Sätzen:** Der Einstellungen-Knopf von Modul 1, 2, 3, 4, 8, 9, 11, 14, 16, 17, 19 und 20 öffnet ein Blatt mit Sätzen, zum Beispiel „Sonst sind es 42 °C“. Ein Tipp auf den Wert ändert ihn, gespeichert wird erst mit „Speichern“. „Alle Felder“ öffnet die bisherigen Einstellungen.
- **Vorlagen:** Heizung, Warmwasser, E-Auto und Warnungen haben je drei Vorlagen, zum Beispiel Komfort, Ausgewogen und Sparen. Bei der Heizung wählst du, für welche Räume sie gelten.
- **Fühler wählen:** Zu jedem Fühler stehen aktueller Wert, Verlauf und die Prüfung, ob Name, Einheit und Verlauf passen.
- **Einstellungen · Haus-Profile:** „Sparen“, „Urlaub“ und „Gäste“ stellen Heizung, Warmwasser und E-Auto zusammen um. Deine Einstellungen bleiben unverändert und gelten danach wieder.
- **Haus-Profile von selbst (Sponsoren):** „Sparen“, wenn alle weg sind, und „Urlaub“ nach einem Termin im Kalender.
- **Immer so:** Nach „Rückgängig“ lässt sich die Entscheidung dauerhaft merken. Alle gemerkten Regeln stehen unter Einstellungen › Regeln und lassen sich dort zurücknehmen.
- **Räume:** Eine neue Seite zeigt alle Räume deines Hauses nach Etagen mit Temperatur, Fenstern, Licht, Alarm und einer Komfort-Note.
- **Raum-Seite:** Jeder Raum hat eine eigene Seite mit Lage-Satz, Klima, Fenstern, Heizung, Geräten, Licht, Meldern und dem Tagesverlauf.
- **Räume anlegen, einstellen und löschen:** Das geht jetzt an einer Stelle, auch für Räume ohne Heizung. Gelöschte Räume lassen sich 30 Tage lang zurückholen.
- **Suche · „Wo ist …?“:** Die Suche findet Räume und nennt zu einem Gerät den Raum.
- **Modul 9 · Sturm und Starkregen:** Die Fenster-Erinnerung nennt zuerst die Räume, deren Fenster zum Wind zeigen.
- **Plan:** Eine neue Seite zeigt für die nächsten 24 Stunden, wann Auto, Warmwasser, Heizung und Geräte am günstigsten laufen, mit Sonne, Akku und Strompreis in einem Bild. Dazu stehen Kosten mit und ohne Plan. Am Handy ist der Plan eine Liste.
- **Plan · Freigaben:** Für jedes Gerät stellst du ein, ob der Plan nur zeigt, vorschlägt oder steuert. „Steuern“ stellen Administratoren ein, ab Sponsor. Nach dem Update steuert der Plan nichts.
- **Plan · Not-Aus:** Ein Knopf nimmt alles zurück, was der Plan angestoßen hat. Drücken darf ihn jeder, wieder einschalten nur ein Administrator.
- **Startseite · Hausplan:** Der Plan ist das Hauptbild, umschaltbar auf „Ohne Plan“. „Wartet auf dein Ja“ zeigt offene Vorschläge.
- **Plan · Vorschläge aufs Handy:** Auf Wunsch höchstens drei am Tag und nie nachts.
- **Warum? · Elektroheizer und Luftentfeuchter:** Auch sie nennen jetzt den Grund und lassen sich zurücknehmen.
- **Bericht:** Eine neue Seite sagt in einem Satz, wie der Monat war, zum Beispiel „26 € weniger als im November 2025“. Dazu Stromkosten, Sonnenanteil, Komfort-Note, die Ersparnis durch den Plan und die letzten 12 Monate.
- **Bericht · Ziele (Sponsoren):** Setze dir ein Ziel für Sonnenanteil, Autarkie, Stromkosten oder Komfort-Note. Den Vorschlag gibt es aus deinen Werten, die Hochrechnung steht auch auf der Startseite.
- **Bericht · Vorjahr und PDF (Sponsoren):** Der Bericht vergleicht mit dem Vorjahr und lässt sich drucken.
- **Einstellungen · Mitteilungen:** Alle Module melden jetzt über eine Stelle. Du legst fest, welches Handy welche Meldung bekommt. Dieselbe Meldung kommt nicht mehr doppelt, auch nicht zum selben Fenster aus zwei Modulen.
- **Ruhezeit:** Nachts wartet alles bis zum Morgen und kommt dann gesammelt. Alarm, Frost und Unwetter kommen immer sofort.
- **Verlauf der Mitteilungen:** Unter Bericht › Mitteilungen steht, was in den letzten 14 Tagen aufs Handy ging.
- **Tipps auf der Modulseite (Sponsoren):** Der Energie-Coach zeigt seinen Tipp dort, wo er hingehört.
- **Optik „Glas“:** Karten, Kopf, Seitenleiste und Knöpfe sind Glasscheiben vor einem Zimmer, hell am Tag und dunkel am Abend. Hell oder dunkel folgt dem Thema in Home Assistant.
- **107 neue Symbole:** Alle farbigen Symbole sind neu gezeichnet. Ausgeschaltetes ist grau, der Akku zeigt seinen Stand als Füllung.
- **Startseite · Haus nach Wetter:** Im Kopf steht ein 3D-Haus. Es zeigt Tag und Abend und das Wetter vor deiner Tür: klar, bewölkt, Regen, Gewitter, Schnee, Wind oder Nebel. Solarmodule hat es nur, wenn eine Solaranlage eingerichtet ist. Mit „Lebendig“ (Profil › Ruhiger Modus) bewegen sich Regen, Schnee und Blätter.
- **Modul 9 · Vor der Tür:** Dasselbe Haus steht mit Temperatur auf der Wetter-Seite.
- **Neues Logo:** Flamme und Blitz erscheinen in der Glas-Optik.
- **Einstellungen · Darstellung · Durchsicht der Karten:** Automatisch, klar oder dicht, je Gerät. Automatisch zeigt auf langsamen Geräten Karten ohne Durchsicht.
- **Handy · Leiste unten:** Heute, Räume, Module, Plan und Mehr sind immer mit dem Daumen erreichbar. Unter „Mehr“ stehen Bericht, Ziele, Mitteilungen, Einstellungen und Hilfe.
- **Handy · Favoriten:** In der Modulauswahl legst du über „Favoriten ändern“ bis zu drei Favoriten fest.
- **Tablet-Modus · Übersicht:** „Start“ zeigt Uhr und Wetter, den Haus-Puls mit Solar, Haus und Akku, Dringendes, „Heute im Haus“ aus dem Plan und deine Räume. Ein Tipp auf einen Raum öffnet den Regler. Die Modulkacheln wählst du in den Tablet-Einstellungen unter „Startseite“.
- **Tablet-Modus · Ruhebild:** Hinter der Uhr steht das 3D-Haus mit dem Wetter vor deiner Tür. „Uhr“ zeigt weiter das schlichte Bild.
- **Räume · Neue 3D-Bilder:** Keller, Garage, Draußen und allgemeine Räume haben jetzt eigene Bilder.
- **Modul 1 · Jetzt lüften?:** Für jeden Raum mit Feuchtefühler steht da, ob Lüften gerade hilft und wie viele Minuten reichen.
- **Modul 1 · Vorheizen nach Aufheizzeit:** Der Heizplan beginnt früher, damit der Raum zur Planzeit schon warm ist. Du siehst je Raum die Startzeit, bevor du es einschaltest.
- **Modul 1 · Wochenplan zum Ziehen:** Schaltpunkte verschiebst du im Wochenbild mit dem Finger, der Maus oder den Pfeiltasten.
- **Modul 2 · Verbrauchsmuster:** Zeigt, wann ihr warmes Wasser braucht und ob der Speicher heute noch reicht. Auf Wunsch heizt er vor diesen Zeiten auf.
- **Modul 2 · Legionellenschutz am sonnigen Tag:** Auf Wunsch wartet der Lauf auf Sonne, höchstens die eingestellten Tage.
- **Modul 3 · Grundlast:** Was das Haus nachts dauernd braucht, was das im Jahr kostet, und ein Hinweis, wenn es deutlich mehr wird.
- **Modul 3 · Kosten je Bereich:** Auto, Geräte, Elektroheizer und übriges Haus, Monat wählbar.
- **Modul 3 · Vergleich mit dem Vorjahr (Sponsoren):** Zwölf Monate nebeneinander.
- **Modul 4 · Starte bei Sonne:** Das beladene Gerät startet, sobald der Überschuss reicht, spätestens zur gewählten Uhrzeit. Ohne Start-Taste bekommst du eine Erinnerung.
- **Modul 4 · Programme:** Gleiche Läufe werden zu Programmen mit Verbrauch, Dauer und Kosten. Du kannst sie benennen, das laufende erkennt das Modul nach einigen Minuten.
- **Modul 4 · Standby:** Rangliste, was deine Geräte im Ausgeschalteten brauchen.
- **Modul 9 · Was das Wetter für dein Haus heißt:** Regen und offene Fenster, Wind, Frost, Hitze, Sonne für Geräte, Wäsche und Lüften, mit Knopf zum passenden Modul.
- **Modul 16 · Spanne:** Ein Band in der Kurve zeigt, wo der Ertrag meistens liegt. Dazu der Ertrag im Monat mit Hochrechnung.
- **Modul 19 · Plan:** Das Fluss-Bild zeigt mit einem Regler, wie dein Haus in den nächsten 24 Stunden laufen soll.
- **Modul 1, 2, 4 und 8 · Im Hausplan:** Jede Seite nennt den nächsten Block aus dem Plan, mit „Warum?“.
- **Bericht · Ziel Solarertrag (Sponsoren):** Zusätzlich zu den bisherigen Zielen.

### Geändert
- **Labs:** „Bester Lüftungszeitpunkt“, „Smart Vorheizen“, „Duschzeiten lernen“, „Legionellenschutz nach Sonne“ und „Wäsche-Wetter“ sind jetzt fest in den Modulen 1, 2 und 9. Was du eingeschaltet hattest, bleibt an.
- **Diagramme und Balken in Glas:** Alle Module zeigen Verläufe in einer versenkten Fläche mit weichen Kurven und leuchtenden Balken.
- **Handy · Kopf:** Die Modulleiste oben ist durch die Leiste unten ersetzt, der Kopf ist überall schmal.
- **Modul 0 Haus & Grundriss entfällt:** Deine Räume ziehen automatisch in den Bereich „Räume“ um. Der gezeichnete Plan mit Möbeln und die Max-Addons WLAN, Leitungen, Pakete, Fahrzeuge und Möbel Nordisch werden nicht übernommen. Den Plan findest du als Bild unter Räume › Einstellungen › „Früherer Plan“.
- **Module 17, 18, 20 und 21 sind fest eingebaut:** Müllabfuhr, Licht & Lampen, Abrechnungen und Saugroboter schaltest du jetzt unter Einstellungen › Module ein und aus. Was lief, läuft weiter, mit allen Daten und Sensoren. Den Addon-Katalog gibt es nicht mehr.
- **Haus-Autopilot geht im Plan auf:** Geräte, Auto und Warmwasser plant jetzt der Hausplan. Vorschläge sind für alle da. War der Autopilot aus, zeigt der Plan nur an. Der Heizplan-Assistent bleibt in Sponsor Max.
- **Notfall-Blatt und Fluchtwege:** stehen jetzt unter Räume. Den Alarm zeigt Modul 11 je Raum.
- **Sponsoren · Farbton des Zimmers:** „Meer“, „Abend“, „Polarlicht“ und „Glut“ färben jetzt das ganze Zimmer statt nur den Kopf.
- **Schnellerer Start:** Beim ersten Öffnen lädt die Oberfläche nur noch ein Viertel der Datenmenge und steht rund 15 % früher. Am meisten merkst du das auf Wand-Tablets.
- **Helles Thema:** Zustandsfarben in der Schrift sind dunkler und besser lesbar.
- **Modul 1, 2 und 8:** „Heute entschieden“ steht oben in der Seitenspalte. Die bisherige Liste von Modul 8 findest du dort unter „Wallbox-Protokoll“.

### Behoben
- **Handy · Modul 8:** Alle vier Reiter sind sichtbar, „Fahrzeuge“ war abgeschnitten. Der Einstellungen-Knopf steht am Handy jetzt in allen Modulen oben rechts.
- **Startseite · Akku-Hinweise:** Meldet ein Gerät „Batterie schwach“ und einen Prozentwert, erscheint nur noch ein Hinweis. „Nie melden“ gilt für das ganze Gerät.
- **Räume nach Änderung der Optionen:** Ein Raum blieb danach bis zum Neustart ohne Funktion. Betroffen waren nur Vorabversionen.
- **Startseite · Solar jetzt:** Die Verlaufskurve war schwarz, jetzt hat sie die Farbe der Kennzahl.
- **Store, Labs, Lounge und Personen & Standort:** Neben dem Titel fehlte das Symbol.
- **Modul 2 · Speicher:** Die Temperaturen am Speicherbild waren im hellen Thema nicht zu lesen.
- **„Verbunden mit“:** In den Modulen 8, 9, 14 und 16 fehlten einzelne Symbole.

### Für Entwickler
- Farben und Werte der Glas-Optik stehen an einer Stelle: `frontend-next2/src/tokens.ts` und `frontend-src/parts/03zz-stile-glas.js`.
- Neue Kern-Dienste `kern/saetze.py`, `kern/profil.py` und `kern/koennen.py`.
- Neuer Kern-Dienst `kern/protokoll.py`, neue Regel R13 im Modul-Schema und erstmals Tests im echten Home Assistant (`tests/ha`).
- `panel.js` und die Nachladepakete werden ohne Leerraum ausgeliefert. Lesbar sind die Quellen in `frontend-src/parts`.
- `pack.py` legt beim Start gepackte Fassungen (`.gz`) neben die Skripte.

### Hinweise
- Legionellenschutz, Verbrühschutz, § 14a und Hausanschluss-Schutz lassen sich nicht zurücknehmen.
- Tablet-Modus: Wer mit Sponsor Max eine eigene Leiste auf der Startseite hat, behält sie, bis er „Übersicht“ wählt.
- Beim Update ändert sich kein eingestellter Wert. Vorlagen und Profile ändern nie Legionellenschutz, Verbrühschutz, § 14a, Hausanschluss-Schutz oder Melder.
- Haus-Profile und Sätze ändern nur Administratoren.
- Nach dem Update bekommt niemand neue Meldungen. Die Ruhezeit ist aus, bis du die Frage auf der Startseite mit „Ja“ beantwortest. Neue Installationen starten mit Ruhe von 22:00 bis 6:30 Uhr.
- Komfort-Note und Ersparnis im Bericht werden erst ab diesem Update gesammelt. Für ältere Tage rechnet der Bericht mit dem heutigen Strompreis.
- Den Akku zeigt der Plan nur an. Geschaltet wird er weiter von deinen bisherigen Automationen.
- Die Ersparnis im Plan ist eine Schätzung und hängt von der Solar-Prognose ab.
- Alles Neue, was schaltet, ist ab Werk aus. Programme, Verbrauchsmuster, Grundlast und Spanne brauchen einige Tage Werte.
- Die Zirkulationspumpe steht noch nicht im Protokoll.
- Nur mit Sponsor Max. Update von 2027.1.1n3 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n3] - 2026-12-22

Dritte Vorabversion der neuen Oberfläche für Sponsor Max: Korrekturen für das Handy aus dem Test von 2027.1.1n2.

### Neu
- **Handy · Modul wechseln:** Auf Modulseiten öffnet der Titel oben (mit Pfeil) eine Auswahl mit Heute, Favoriten, allen Modulen und der Suche.

### Behoben
- **Handy · Anpassen:** „Fertig“ steht jetzt in einer festen Leiste unten. Vorher war der Knopf am Handy ausgeblendet.
- **Handy · Suche:** Das Suchfeld liegt nicht mehr unter der Statusleiste des iPhones. Die Trefferliste endet über der Tastatur, statt „Esc“ steht dort „Schließen“.
- **Handy · „⋯“ Mehr:** Das Menü ist auch zu sehen, wenn die Seite gescrollt ist.

### Für Entwickler
- Neuer Teil `12cx-n2-handy.js` und Test `test_next2_handy.py` mit nachgestellten iPhone-Rändern.

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n2 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n2] - 2026-12-21

Zweite Vorabversion der neuen Oberfläche für Sponsor Max: Korrekturen aus dem ersten Test von 2027.1.1n1, dazu der Hotfix 2026.12.2.7.

### Neu
- **Modul 1 · Fehlende Messräume:** Neuer Knopf „Nicht mehr fragen“. Der Hinweis kommt für diese Räume dann nicht mehr, bei anderen fehlenden Räumen weiterhin (aus 2026.12.2.7).

### Geändert
- **Oberfläche · Leistung:** Unveränderte Seiten und Blätter werden nicht mehr neu aufgebaut; aufgeklappte Bereiche und Eingaben bleiben stehen.
- **Modul 1 · Fehlende Messräume:** Unter jedem Knopf steht jetzt, was er bewirkt. „Nicht jetzt“ heißt „Später“ (aus 2026.12.2.7).

### Behoben
- **Oberfläche · Scrollen:** Die Seite springt beim Aktualisieren nicht mehr nach oben (iPad und iPhone, fast alle Modulseiten).
- **Einstellungen · Blatt:** Offene Einstellungen-Blätter flackern bei neuen Sensorwerten nicht mehr, die Seite scheint nicht mehr durch.

### Für Entwickler
- Ruhiges Neuzeichnen (`_n2Gleich`, `_n2Halt`), Breite im ResizeObserver gemerkt; Tests auch mit WebKit (`test_next2_ruhig.py`).
- Modul-Schema: Modulregister, Prüfskript `modul_pruefen.py` (auch in `build.py --check`) und `neues_modul.py` für neue Module (docs/next2/MODUL_SCHEMA.md).

### Hinweise
- Nur mit Sponsor Max. Update von 2027.1.1n1 über die Update-Anzeige in Home Assistant, danach Home Assistant neu starten.

## [2027.1.1n1] - 2026-12-21

Erste Vorabversion der neuen Oberfläche (Neuaufbau „next2“) für Sponsor Max, auf Basis von 2026.12.3n52.

### Neu
- **Oberfläche · Neuaufbau:** Seitenleiste am Desktop, Kopf mit Suche und Mitteilungen, jede Modulseite im selben Aufbau – auf iMac, iPad und iPhone.
- **Startseite · Heute:** Lage-Satz, vier Kennzahlen, Tagesplan, Räume und „Läuft gerade“; rechts Hinweise mit Aktion, Schnellaktionen und „Diese Woche“.
- **Suche und Befehle:** Strg K findet Module, Seiten, Einstellungen und Sensoren und führt einfache Befehle direkt aus.
- **Mitteilungen · Ruhiger Modus:** Hinweise sammeln sich in der Glocke. „Ruhig“ ist Standard: Fenster öffnen sich von selbst nur noch bei Alarmen.
- **Einstellungen am Ort:** Jedes Modul öffnet seine Einstellungen im gemeinsamen Blatt; Haus-Werte stehen an einem Ort; Einstellungen je Benutzer.
- **Einrichtung:** Sensor-Vorschläge je Rolle, wachsendes Fluss-Bild und Vorzeichen-Prüfung live – im Haus-Blatt und im Einrichtungsassistenten.
- **Helles Thema · Barrierefreiheit:** Kontrast mindestens 4,5 : 1, sichtbarer Fokus, alle Bedienelemente per Tastatur erreichbar.
- **Schneller:** Start etwa dreimal schneller; die Seite baut nur noch neu, wenn sich etwas Angezeigtes ändert – spürbar auf Wandtablets.

### Geändert
- **Alle Module:** Die Wahl „Wie bisher“ bzw. „Klassisch“ entfällt – die neue Optik gilt überall.
- **Tablet-Modus:** Der Aufbau „Leiste unten“ entfällt, die Leiste steht immer links.
- **Modul 19 · Hausfluss:** „Bewegung auf den Linien“ heißt jetzt „Punkte“ / „Teilchen“.

### Behoben
- **Modul 8 · E-Auto:** Die Felder unter „Ladevorgang eintragen“ sind im hellen Thema wieder lesbar.

### Für Entwickler
- **Aufbau:** Neue Oberfläche mit Lit 3, TypeScript und esbuild (`zz-next2.js`); Nachladepakete mit Hash im Namen (`frontend/lazy/`).
- **Tests:** Start-Messung `kern_messen.py`, Musterhaus-Rundgang und Barrierefreiheits-Test; 1400 Tests.

### Hinweise
- **Kanal:** Nur für Sponsor Max (Next-Kanal). Zurück zur stabilen Version jederzeit über HACS.
- **Update:** Nach dem Update einmal neu laden; danach lädt die Seite bei Updates von selbst neu.

Die einzelnen Bau-Schritte des Neuaufbaus stehen in [`docs/next2/VERLAUF.md`](docs/next2/VERLAUF.md).

## [2026.12.3n52] - 2026-12-20

NEXT für 2026.12.3: Basis 2026.12.3n51 mit dem Hotfix 2026.12.2.6. Modul 4 zeigt wieder die beste Startzeit nach der Solar-Prognose.

### Behoben
- **Modul 4 · Beste Startzeit:** Seit dem Umbau von Modul 16 (2026.11.3) kam die Stundenprognose nicht mehr in Modul 4 an. Geräte zeigten deshalb keine beste Startzeit, auch wenn Modul 16 Werte für heute und morgen hatte. Jetzt kommt die Prognose wieder an, aus derselben Quelle wie in Modul 16 (Forecast.Solar, Solcast, eigene Prognose oder Sensor), auch wenn Modul 16 ausgeschaltet ist
- **Modul 4 · Rückfall auf das 7-Tage-Mittel:** Fehlt die Prognose, rechnet Modul 4 wieder mit dem Mittel der letzten 7 Tage, statt gar keine Startzeit zu zeigen
- **Morgen-Briefing, Wächter „Woche voraus“ und Haus-Autopilot:** Die Sonnenwerte aus Modul 16 fehlten dort aus demselben Grund und sind wieder da

### Hinweise
- Nach dem Update Home Assistant neu starten. Die beste Startzeit erscheint nach dem nächsten Prognose-Abruf (spätestens nach 30 Minuten)

## [2026.12.3n51] - 2026-12-19

Handy, neue Optik (nur `next`): erste Fassung des neuen Banners in der Handy-Ansicht. Desktop, Tablet-Modus und „wie bisher“ bleiben unverändert.

### Geändert
- **Neues Banner auf dem Handy:** Kopf und Modulleiste bilden wie am Desktop eine Fläche über der Kopf-Szene. Oben stehen Logo mit „N“-Punkt (tippen: Info), Modulname mit „Modul 19 · Beschreibung“ und rechts nur noch Glocke und „⋯“.
- **Reiter für die Leiste:** „★ Favoriten“ (Start und deine Favoriten, meist ohne Wischen), „Zuletzt“ (zuletzt geöffnete Module) und „Alle“ (alle Module zum Wischen, das aktive in der Mitte). Die Wahl bleibt gespeichert.
- **„⋯“ Mehr:** öffnet unter dem Banner eine Kachelfläche mit Einstellungen, Sponsor, Labs, Store, Support, E-Mail und – auf der Startseite – Anpassen, samt Zählern.
- **Wasserzeichen** „STROM & WÄRME“ als ruhiger Abschluss unten im Banner.

## [2026.12.3n50] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): Korrektur an den Kopf-Knöpfen. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Geändert
- **Store statt Addons im Kopf:** Der Knopf neben Labs öffnet jetzt den Store (Integrationen und Dienste) statt der Addon-Verwaltung. Er zeigt ein neues HD-Bild – ein Laden mit gestreifter Markise – und als Zähler, wie viele Einträge im Store noch etwas brauchen. Die Addons bleiben unter Einstellungen › Geräte & Dienste.

## [2026.12.3n49] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): Name der Integration im Banner. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Neu
- **„Strom & Wärme“ als Wasserzeichen:** Rechts im Banner, zwischen den Kopf-Knöpfen und der Modulleiste, steht der Name der Integration als feine Wortmarke: weit gesperrte Großbuchstaben mit Verlauf von Gold zu Rot, links und rechts eine lange, auslaufende Linie, die fast über die ganze Knopfreihe reicht. Klein und halbtransparent, verdrängt nichts und passt sich der Breite der Knopfreihe an. Gilt auf der Startseite, in allen Modulen und den übrigen Seiten mit Kopf-Szene.
- **Labs und Addons im Kopf:** Zwei neue Knöpfe vor der Glocke (nur für Administratoren). Labs öffnet die Labs-Seite, Addons die Addon-Verwaltung unter Einstellungen › Geräte & Dienste. Beide mit HD-Bild (Messkolben, Puzzleteile) und einem Zähler für aktive Labs bzw. verfügbare Addon-Updates.

## [2026.12.3n48] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): Modulleiste im Banner. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Geändert
- **Keine Pfeile mehr am Rand der Modulleiste:** ‹ und › aus n46 sind wieder weg. Die Leiste lässt sich wie gewohnt wischen oder mit dem Mausrad bzw. Trackpad seitlich bewegen.
- **Größere Symbole:** Die Kreise der Module sind von 40 auf 50 Pixel gewachsen, das aktive Modul auf 58 und die Favoriten auf 44. Die Bilder füllen den Kreis besser aus, die Namen sind etwas größer.
- **HD-Bilder für alle Module:** Energie, Batterie, Hausfluss, Rollläden, Wetter, Garten, Stromtarif, Müllabfuhr, Haus & Grundriss und Musik zeigten noch ein einfaches Linien-Symbol. Sie haben jetzt farbige Vektor-Bilder im Stil von Modul 19. Neu gezeichnet sind „Energie-Übersicht“ (Ring mit Solar, Akku und Netz), „Hausfluss“ (Haus mit Energielinien) und „Musik“. Das gilt auch für die Übersicht „Alle“.
- **Glocke und „Alle“ im Kopf:** Die Glocke zeigt ein HD-Bild statt des Linien-Symbols, „Alle“ ein buntes Modul-Raster. „Alle“ war flacher als die übrigen Knöpfe und ist jetzt so hoch wie „Einstellungen“.

## [2026.12.3n47] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): Korrektur am Banner. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Chips legen sich beim Scrollen nicht mehr über den Banner:** In Modulen mit Chips im Modulkopf (z. B. Abrechnungen: „Strom Ø …“, „Gas …“, Adventszeile) schoben sich diese beim Scrollen über die Modulleiste und verdeckten die Symbole. Der Banner liegt jetzt über allen Inhalten des Moduls.

## [2026.12.3n46] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): weitere Korrekturen am flachen Banner. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Halten-Fenster sitzt wieder unter dem Modul:** Das Fenster erschien nach n45 am linken Rand statt unter dem gedrückten Modul (die Positionierung wurde versehentlich mit entfernt). Es öffnet jetzt wieder direkt darunter, der Pfeil zeigt auf das Modul.

### Geändert
- **Pfeile am Rand der Modulleiste:** Reicht die Leiste über den Rand, erscheinen ‹ und › zum seitlichen Blättern.
- **Modulnamen ohne Silbentrennung:** „Fenster & Heizung“ bricht nach dem „&“ um und wird nicht mehr als „Hei-zung“ getrennt.

## [2026.12.3n45] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): Korrekturen am flachen Banner. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Modulleiste scrollt wieder:** Die Leiste war breiter als der Banner und weitete die ganze Seite nach rechts auf. Der Banner wirkte abgeschnitten, und die Leiste ließ sich nicht wischen. Sie bleibt jetzt in der Breite des Banners und scrollt seitlich.

### Geändert
- **Banner klappt nicht mehr zusammen:** Beim Scrollen bleibt die volle Leiste mit Favoriten und allen Modulen stehen. Die kompakte Zeile mit Pfeilen entfällt.

## [2026.12.3n44] - 2026-12-19

Tablet-Modus (nur `next`): zweite Korrektur an der Seite Hausfluss. Desktop, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Tablet · Hausfluss, Linien fehlen kurz:** Bei jeder Aktualisierung wurde das Brett neu gezeichnet und die Linien kamen erst einen Moment später. Dabei verschwanden sie kurz und tauchten dann wieder auf. Größe und Linien werden jetzt sofort beim Zeichnen gesetzt.

## [2026.12.3n43] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): neuer, flacher Banner ohne Rad. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Neu
- **Flache Modulleiste statt Rad:** Start, Favoriten und alle Module stehen nebeneinander, Namen bis zu zwei Zeilen lang, nichts mehr abgeschnitten. Der Banner ist offen etwa 168 statt 308 Pixel hoch (bei 1440 Pixel Breite).
- **Beim Scrollen kompakt:** Es bleibt eine schmale Zeile mit Pfeilen ‹ › zum Blättern durch die Module und der Kategorie. Nach oben scrollen bringt die volle Leiste zurück.
- **Info am Logo:** Tippen auf das Logo zeigt NEXT-Version, Modulversion, Zugang und Entwickler. NEXT, Version und Build stehen nicht mehr dauerhaft im Kopf.
- **Meldungen an der Glocke:** Die Zahl zeigt, wie viele Hinweise vorliegen. Ein Punkt am Modul zeigt, zu welchem Modul sie gehören.
- **Favoriten mit Stern:** Beschriftet mit „FAVORITEN“. „Zuletzt“ entfällt.

### Geändert
- Das Rad, seine Pfeile und das Wischen am Rad entfallen. Das Halten-Fenster (n41) hängt jetzt an der flachen Leiste.

## [2026.12.3n42] - 2026-12-19

Tablet-Modus (nur `next`): Korrektur an der Seite Hausfluss. Desktop, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Tablet · Hausfluss flackert:** Bei jeder Aktualisierung eines Wertes sprang das ganze Brett kurz auf eine kleine Größe und danach wieder zurück, sodass die Seite ständig zuckte. Die zuletzt passende Größe wird jetzt gemerkt und beim Neuzeichnen sofort verwendet.

## [2026.12.3n41] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): Halten auf ein Modul öffnet ein kleines Fenster. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Neu
- **Halten auf ein Modul:** Das Fenster schwebt direkt unter dem Symbol und schiebt die Seite nicht mehr nach unten. Es zeigt Name, Status und Version, die Zeile „JETZT“, bei Energie PV, Netz und Akku, eine Meldung zum Modul, Öffnen und Favorit.
- **Fußzeile im Fenster:** Einstellungen des Moduls, Im Tablet-Modus und Ausblenden. Es schließt per Tippen daneben, Esc oder Scrollen.
- **Module ausblenden:** Ausgeblendete Module fehlen im Rad, bleiben aber unter „Alle“ sichtbar. Dort bringt „Alle einblenden“ sie zurück.

### Geändert
- Die breite Karte unter dem Rad entfällt. Auf „Start“ gibt es kein Fenster.

## [2026.12.3n40] - 2026-12-19

Desktop-Ansicht, neue Optik (nur `next`): kleine Korrektur an der Weihnachts-Lichterkette. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Advent-Chip im Modul-Banner:** Die Lichterkette lief quer durch den Chip „3. Advent · noch 6 Tage“ und machte den Text schwer lesbar. Der Chip liegt jetzt vor der Kette und hat einen ruhigen, vollflächigen Hintergrund.

## [2026.12.3n39] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Banner bleibt oben, Wischen am Rad. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Banner bleibt oben stehen:** Die Kopfleiste war in der breiten Ansicht nie fest, sie scrollte immer mit weg. Mit dem Rad bleibt sie jetzt oben stehen. Beim Scrollen klappt das Rad ein, und die Kopfzeile bleibt sichtbar.
- **Wischen am Rad mit dem Finger:** Touch-Ereignisse hängen jetzt direkt am berührten Element (wie in der 3D-Szene). Eine waagerechte Bewegung auf dem Rad dreht das Rad und wird nicht mehr von Seitenscrollen oder Home-Assistant-Wischgesten übernommen. Maus und Stift laufen weiter über Zeiger-Ereignisse.

## [2026.12.3n38] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Rad klappt beim Scrollen ein. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Geändert
- **Rad klappt beim Scrollen ein:** Scrollst du im Modul nach unten, bleibt nur die Kopfzeile oben stehen. Das Rad mit Start, Zuletzt, Favoriten und Meldungen kommt zurück, sobald du wieder nach oben scrollst. „Alle N“ bleibt in der Kopfzeile erreichbar.

## [2026.12.3n37] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Rad im Banner sauberer eingepasst. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Rad „in der Luft“:** Das dunkle Band des Rades endete links und rechts hart in einem Kasten. Es läuft jetzt an den Rändern weich aus und ist etwas durchsichtiger, sodass die Szene des Moduls durchscheint. Unten schließt das Rad bündig mit dem Banner ab.
- **Linke Gruppen:** Start, Zuletzt und Favoriten haben wieder ihre normale Größe (n35 hatte sie verkleinert).

## [2026.12.3n36] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Wischen am Modul-Rad. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Wischen am Rad:** Ein Wisch über das Rad öffnete die Seitenleiste von Home Assistant, statt das Rad zu drehen. Das Rad steht jetzt wie die Modulleiste auf der Ausnahmeliste, damit der Wisch beim Rad bleibt.

## [2026.12.3n35] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Korrekturen am Modul-Rad im Banner. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert.

### Behoben
- **Wischen am Rad:** Wischen mit dem Finger dreht das Rad jetzt auch auf dem iPad (Zeiger-Ereignisse statt Touch, Rad meldet „nur senkrecht scrollen“ ans System).
- **Banner bleibt stehen:** Banner und Rad scrollen nicht mehr weg, sondern bleiben beim Scrollen im Modul oben stehen (wie die Leiste bisher).

### Geändert
- **Niedrigerer Banner:** Das Rad und die Gruppen links sind etwas kleiner, die ganze Leiste ist dadurch niedriger.
- **Doppelter Start-Knopf weg:** Der Start-Knopf rechts oben entfällt bei Rad, weil „Start“ links neben dem Rad steht.

## [2026.12.3n34] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Kopfleiste und Modul-Rad bilden eine gemeinsame Fläche. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Desktop · Kopfleiste mit Modul-Rad:** Das Rad sitzt jetzt im Banner unter Titel und Beschreibung, die Szene des Moduls läuft dahinter durch. „Alle N“ steht in der Knopfreihe oben neben den anderen Knöpfen, rechts neben dem Rad bleiben die Meldungen. Der Banner scrollt mit der Seite weg (bisher blieb die Leiste oben stehen), damit das Rad nicht dauernd Platz braucht.
- Ohne Kopf-Szene (zum Beispiel in manchen Verwaltungsseiten) bleibt das Rad wie bisher unter der Leiste.

## [2026.12.3n33] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Favoriten sortieren und Karte beim langen Drücken am Modul-Rad. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Desktop · Modul-Rad, Favoriten:** In „Alle“ stehen die Favoriten oben als Reihe mit den Plätzen 1 bis 3. Halten und Ziehen ändert die Reihenfolge, mit der Tastatur geht es mit den Pfeiltasten. Links neben dem Rad gilt die neue Reihenfolge sofort.
- **Desktop · Modul-Rad, lange drücken:** Ein langes Drücken auf ein Bild (Rad, Zuletzt, Favoriten, Übersicht) zeigt eine Karte mit Status, Version, Beschreibung und, wenn vorhanden, dem aktuellen Stand. Dazu die Knöpfe Öffnen, Favorit und Schließen. Das Loslassen öffnet das Modul nicht.

## [2026.12.3n32] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Meldungen und Suche beim Modul-Rad. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Desktop · Modul-Rad, Meldungen:** Rechts neben dem Rad stehen die wichtigsten Hinweise der Startseite als getönte Rahmen (rot Alarm, gelb Warnung, blau Info), zwei Stück und der Rest als „+ n weitere“. Ein Tipp springt ins passende Modul, „+ n weitere“ zur Startseite. Ohne Hinweise steht dort nur „Alles ok“.
- **Desktop · „Alle“:** Suchfeld und Filter (Alle, Favoriten, Mit Meldung). Labs und Store stehen jetzt unten in der Übersicht.

## [2026.12.3n31] - 2026-12-18

Desktop-Ansicht, neue Optik (nur `next`): Die Modul-Leiste wird zum Modul-Rad. Tablet-Modus, Handy und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Desktop · Modul-Rad:** Statt der Kachel-Leiste steht unter der Kopfleiste ein flaches Drehrad. Das aktive Modul ist groß in der Mitte, drei Nachbarn je Seite zeigen Bild und Namen, ein Chip nennt Nummer und Kategorie („MODUL 16 · ENERGIE“). Pfeile, Wischen (Touch) und ein Tipp auf ein Bild drehen weiter. Die Farben je Modul sind die der Kopfleiste.
- **Desktop · Start, Zuletzt, Favoriten:** Links neben dem Rad stehen in durchsichtigen Rahmen die Startseite, die beiden zuletzt geöffneten Module und bis zu drei Favoriten (vorbelegt mit Energie, Auto und Fenster & Heizung; wird im Browser gemerkt).
- **Desktop · „Alle“:** Der Knopf rechts öffnet die Übersicht aller Module nach Kategorien. Mit dem Stern setzt man Favoriten. Labs und Store bleiben als Kacheln rechts. „Leiste wie bisher“ schaltet auf die alte Leiste zurück (dort steht dann „Modul-Rad“ zum Zurückschalten).

## [2026.12.3n30] - 2026-12-18

Tablet-Modus, neue Optik: Modul 19 Hausfluss auf Fire-Tablets. Handy, Rechner und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Behoben
- **Tablet · Modul 19 Hausfluss:** Auf Fire-Tablets sprang die Anzeige zwischen zwei Größen, weil die Platzgröße um wenige Pixel schwankt und die Kachelgröße jedes Mal neu berechnet wurde. Bei gleichem Platz und gleich vielen Kacheln bleibt die gemerkte Größe jetzt stehen (bis 48 Pixel Abweichung, etwa wenn eine Leiste im Kiosk-Browser ein- oder ausblendet).

## [2026.12.3n29] - 2026-12-18

Tablet-Modus, neue Optik: Die linke Leiste im neuen Design, und sie bleibt in der Sponsor-Lounge sichtbar. Handy, Rechner und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Tablet · linke Leiste:** farbige Glas-Kacheln mit Bild und Farbband je Modul (Farben wie in „Mehr“), Lounge und Cockpit mit runden Scheiben, die offene Seite leuchtet in ihrer Farbe, der Einstellungs-Knopf als runder Farbring.

### Behoben
- **Tablet · Sponsor-Lounge:** Die Leiste verschwand beim Öffnen der Lounge. Sie bleibt jetzt links stehen, die Lounge ist dort markiert, und ein Tipp auf ein anderes Modul verlässt die Lounge.

## [2026.12.3n28] - 2026-12-18

Sponsor-Lounge im Tablet-Modus: Die Lounge in der neuen Optik war bisher im Tablet-Modus gar nicht erreichbar und wurde nie angezeigt. Gilt nur im Tablet-Modus mit neuer Optik. Handy, Rechner und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Behoben
- **Tablet · Modul 19 Hausfluss:** Restliches Aufblitzen: Eine unveränderte Seite wird nicht mehr neu gezeichnet, und bei neuen Werten werden die Linien sofort mitgezeichnet statt einen Augenblick später.
- **Tablet · Sponsor-Lounge:** Der Tablet-Rahmen zeichnete immer zuerst sich selbst, daher kam die Lounge nie an die Reihe. Jetzt hat die Lounge im Tablet-Modus ihren eigenen Platz in der Leiste (neben dem Cockpit) und in „Mehr“. Antippen öffnet die Lounge mit Kopfband, Reiterleiste und den Seiten der Vorschau; „Fertig“ führt zurück. Nach der Ruhezeit kehrt das Tablet wie bei den Modulen zur Startseite zurück.

## [2026.12.3n27] - 2026-12-18

Sponsor-Lounge im Tablet-Modus: Seiten näher an der Vorschau. Gilt nur im Tablet-Modus mit neuer Optik. Handy, Rechner und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Behoben
- **Tablet · Modul 19 Hausfluss:** Die Anzeige flackerte zwischen groß und klein, weil das Brett bei jedem Neuzeichnen kurz ohne die gemerkte Größe und Höhe erschien und die Kachelgröße um wenige Pixel hin und her sprang. Größe und Höhe werden jetzt gleich mitgezeichnet, kleine Abweichungen ändern die Größe nicht mehr.

### Geändert
- **Tablet · Sponsor-Lounge, Start:** Szene und Laufzeit-Ring nebeneinander, darunter „Neu für dich“, „Deine Wirkung“ und neu „Dein Rang“, darunter drei Schnellzugriffe.
- **Tablet · Sponsor-Lounge:** Extras als farbige Kacheln mit eigenem Bild je Extra (drei Spalten bei Sponsor, vier bei Max), Zeitleiste mit Bildern je Kanal, „Deine Wirkung“ in einer Reihe, Erfolge als Raster mit sechs Spalten, Wunsch-Board und Wünsche als Karten, Meine Bilder mit Raster links und Ansicht rechts, rundere Auswahl-Knöpfe und Filter in Rosé und Gold, größere Tippflächen.

## [2026.12.3n26] - 2026-12-18

Sponsor-Lounge als Tablet-Modul in der neuen Optik. Gilt nur im Tablet-Modus mit neuer Optik und nur mit freigeschalteter Lounge. Handy, Rechner und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Tablet · Sponsor-Lounge:** Neues Kopfband in Rosé bis Gold mit Rang, Laufzeit und Neuheiten. Statt der Seitenleiste gibt es eine Reiterleiste mit allen zehn Seiten und runden Bildern im Stil von Modul 19 (Start, Neu für dich, Extras, Max-Cockpit, Mitreden, Support, Erfolge, Aussehen, Meine Bilder, Konto). Die Symbole auf den Seiten sind runde Bilder, die Karten haben den Glas-Stil der anderen Module und größere Tippflächen. Inhalte, Schalter, Abstimmen, Erfolge, Konto, GitHub und Schlüssel sind unverändert.

## [2026.12.3n25] - 2026-12-18

Modul 9 Wetter und Modul 20 Abrechnungen in der neuen Optik im Tablet-Modus. Gilt nur im Tablet-Modus und nur in der neuen Optik. Handy und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Tablet · Modul 9 Wetter:** Kopfband in Indigo bis Himmelblau mit Temperatur, Wind und Warnung. Die sechs Warnkacheln (Sturm, Gewitter, Hagel, Frost, Hitze, Regen) sind als ganze Szene gezeichnet, Ruhig, Vorwarnung und Warnung sind farblich klar. Amtlich, Vorsorge und die vier Kacheln der 48 Stunden haben runde Bilder im Stil von Modul 19.
- **Tablet · Wetter 48 Stunden:** Das Diagramm hat Verläufe, abgedunkelte Nacht, eine Marke für jetzt, den Tiefstwert und die Windspitze sowie Linien für Frost und Sturm.
- **Tablet · Wetter Karte:** Neuer Rahmen mit Glas-Leisten über der Karte (Umschalter, Zoom, Legende). Das Kartenbild des DWD bleibt unverändert.
- **Tablet · Modul 20 Abrechnungen:** Kopfband in Violett. Jede Sparte hat eine gezeichnete Szene im Kopf, „Was zu tun ist“ mit Bildern. Beim Zähler gibt es Auswahl mit Bildern, ein Zählwerk für den letzten Stand, bunte Kacheln, farbige Tasten und einen violetten Speichern-Knopf. Die Abschläge haben Bilder und ein Diagramm mit Verlauf, Heute-Marke und Lücke. Beträge bleiben hinter „Beträge zeigen“, PIN und Speichern sind unverändert.

## [2026.12.3n24] - 2026-12-18

Modul 8 Auto laden in der neuen Optik im Tablet-Modus. Gilt nur im Tablet-Modus und nur in der neuen Optik. Handy und „wie bisher“ bleiben unverändert. Es wird nichts anders geschaltet oder gesteuert.

### Geändert
- **Tablet · Modul 8 Auto laden:** Kopfband in Blau mit Ladestand, Modus und Überschuss (nur im Querformat). Der Carport mit dem echten Auto, der Wallbox und dem Ladekabel bleibt. Die vier Lademodi (Aus, Sonne, Sonne + Netz, Voll) tragen je eine Szene und eine runde Scheibe. Der Schnellstart und die Kennzahlen in Planung und Statistik haben Scheiben, jede Ladung in der Liste ein Auto. Der Überschuss-Balken hat einen Verlauf.
- **Tablet · Planung:** Das Diagramm zeigt Sonne (gestreift) und günstiges Netz (schraffiert) mit Werten, Tag und Nacht, der Preisleiste in ct/kWh, der Ladestand-Linie bis zum Ziel sowie den Marken jetzt, Spitze und Abfahrt.
- **Tablet · Statistik:** Das Diagramm hat Verläufe, Werte über den Balken, Wochenenden, heute, einen Stern am besten Tag, die Ø-Linie und einen Punkt je Tag für den Sonnenanteil.

## [2026.12.3n23] - 2026-12-18

Modul 16 Solar-Prognose und Modul 17 Müllabfuhr in der neuen Optik im Tablet-Modus. Gilt nur im Tablet-Modus und nur in der neuen Optik. Handy und „wie bisher“ bleiben unverändert. Es wird nichts geschaltet.

### Geändert
- **Tablet · Modul 16 Solar-Prognose:** Kopfband in Sonnenfarben mit heute erwartet, morgen und Treffsicherheit (nur im Querformat). Die vier Zahlen tragen eine Himmel-Szene (Mittag, Vormittag, Abend, Wolken) über die ganze Kachel. In „Treffsicherheit“ haben die Kacheln runde Scheiben (Zielscheibe, Regler, Kalender). Die Anlagen zeigen ein Dach mit Modulen, die „Beste Zeit“ eine grüne Fläche mit den Scheiben der passenden Geräte aus Modul 4.
- **Tablet · Modul 17 Müllabfuhr:** Kopfband in Grün mit heute, morgen und Säcken. Oben steht eine Straßen-Szene mit den Tonnen, die dran sind. Jede Tonne in „Alle Tonnen“ hat eine eigene Szene in ihrer Farbe. Es gibt Bilder für Tonne (mit Symbol für Rest, Bio und Papier), Sack, Glas, Grünschnitt, Sperrmüll, Schadstoffe und Weihnachtsbaum. Die Listen, Kennzahlen, der Verlauf und das Jahr tragen runde Scheiben. Im Monatskalender stehen die Tonnen als kleine Scheiben in den Tagen.

## [2026.12.3n22] - 2026-12-18

Modul 4 Geräte in der neuen Optik im Tablet-Modus. Gilt nur im Tablet-Modus und nur in der neuen Optik. Handy und „wie bisher“ bleiben unverändert. Es wird nichts geschaltet.

### Geändert
- **Tablet · Modul 4 Geräte-Wand:** Jede Kachel trägt ein Bild über die ganze Fläche (Waschmaschine, Trockner, Spülmaschine, Kühlschrank, Herd, Pool, Computer, Fernseher, Küchenmaschine, Kochstation, Mikrowelle, Kaffeemaschine, Wasserkocher, Heißluftfritteuse, Gefriergerät, Saugroboter, Bügeleisen, Klimagerät, Heizlüfter, E-Bike-Akku, Aquarium, Werkstatt, Steckdose für andere Geräte). Der Wert steht groß davor, darunter der Anteil eigener Strom als Text. Die Fußzeile zeigt den Lauf als gefüllte Leiste, „Fertig – ausräumen“, „Erinnern“ oder „Jetzt lohnt sich“. Der Quellenbalken am Kachelrand entfällt.
- **Tablet · Kopfband:** Modul 4 zeigt heute gespart, Anteil eigener Strom und wie viele Geräte laufen (nur im Querformat).
- **Tablet · Startfenster und Statistik:** Die Geräte tragen runde Bildscheiben, auch in „Verbrauch je Gerät“ und „Größte Ersparnis“. Die vier Summen oben zeigen die Scheibe des Geräts mit dem größten Wert.
- **Tablet · Gerätefenster:** Der Kopf hat die Farbe des Geräts und trägt seine Bildscheibe, mit Fortschrittsring während des Laufs.

## [2026.12.3n21] - 2026-12-18

Weiter mit der neuen Optik im Tablet-Modus (Module 1, 3 und 19). Gilt nur im Tablet-Modus und nur in der neuen Optik. Handy und „wie bisher“ bleiben unverändert. Es wird nichts geschaltet.

### Geändert
- **Tablet · Modul 19 Hausfluss:** Wallbox und Kühlschrank bekommen auch ein Bild (Ladesäule mit Leuchtring und Kabel, Kühlschrank mit kühlem Schein). Der Balken am unteren Kachelrand entfällt, der Stand steht in der Zeile.
- **Tablet · Kopfband:** In Modul 1 zeigt das Band Ø innen, wie viele Räume heizen und offene Fenster, in Modul 3 Solar, Haus, Netz oder Einspeisung und den Akku (nur im Querformat).
- **Tablet · Modul 3 Verlauf und Kosten:** Die Vergleichswerte tragen runde Scheiben. Bei den Kosten steht „Unterm Strich“ als große Karte oben, grün bei Vorteil, rot bei Mehrkosten.
- **Tablet · Modul 1:** Das Raum-Fenster hat sein Kopfband in der Raumfarbe, die Summen in der Statistik tragen einen Farbverlauf.

## [2026.12.3n20] - 2026-12-18

Neue Optik im Tablet-Modus für die Module 1, 3 und 19: runde Bildscheiben, Bilder über die ganze Kachel und eine Temperaturskala. Gilt nur im Tablet-Modus und nur in der neuen Optik. Handy und „wie bisher“ bleiben unverändert. Es wird nichts geschaltet.

### Geändert
- **Tablet · Modul 3 Energie (Jetzt):** Im Energiefluss tragen Solar, Netz oder Einspeisung, Haus, Batterie, Heizung, Warmwasser und Auto runde Bildscheiben statt Symbolen (Ring bei der Batterie = Ladestand). Die vier Tageswerte haben je eine runde Scheibe, die Autarkie-Karte das Haus als Bild (Tag, Abend oder Nacht nach Uhrzeit).
- **Tablet · Modul 19 Hausfluss (Jetzt):** Das Brett ist das der Computer-Ansicht (Quellen als Kreise, Verbraucher links und rechts, Leuchtlinien zum Haus). Jede Kachel mit bekannter Art (Solar, Netz, Akku, Auto, Waschmaschine, Boiler, Heizung, Wärmepumpe, Steckdose) hat ein Bild über die ganze Kachel, Auto, Akku und Waschmaschine mit passendem Füllstand. Die vier Summen unten tragen ein Bild (Sonne mit Modulen, Strommast, Haus am Abend, Münzen) und keine Mini-Diagramme mehr.
- **Tablet · Modul 1 Fenster & Heizung:** Die Raumkacheln zeigen eine Skala von 14 bis 26 °C mit Ziel (Strich) und Ist (Punkt).

## [2026.12.3n19] - 2026-12-18

Tablet-Startseite in der neuen Optik: mehr Farbe und mehr Inhalt (Variante A „Szene + Daten“). Gilt für alle Module, nur im Tablet-Modus und nur in der neuen Optik. Die Handy-Startseite und „wie bisher“ bleiben unverändert. Es wird nichts geschaltet.

### Geändert
- **Tablet · Modulkacheln:** Jede Kachel hat ihre Modulfarbe mit Szene oben (Symbol auf Farbverlauf mit Welle), großem Wert, Zeile darunter, Mini-Grafik (Balken bei Anteilen, sonst der Verlauf der letzten 24 Stunden) und einem Leuchtstrich unten. Der Zustand (gut, aktiv, Hinweis, Warnung) steht als Punkt in der Szene und als Farbe der Zeile. Module in Entwicklung sind gedämpft und gestreift. Module ohne eigene Farbe bekommen eine feste Farbe aus der Palette.
- **Tablet · Räume oben (Sponsor Max):** Die Raumkacheln färben sich nach Temperatur (14 ° blau bis 22 ° orange), mit Feuchte-Balken und „heizt“ als Marke.
- **Tablet · Hinweise:** Farbfläche nach Zustand, größeres Symbol. Bei amtlichen Warnungen zeigt ein Balken die Restzeit („noch 4 h 17 min“), wenn die Quelle ein „bis“-Ende nennt.
- **Tablet · Tagesbogen der Sonne:** Ist unter den Hinweisen Platz, zeigt eine Karte den Bogen von Aufgang bis Untergang mit der Sonne, den Zeiten und der Restzeit an Tageslicht (Quelle `sun.sun`). Schneit es laut Wetterquelle oder gilt eine Glätte-Warnung, steht eine Schneeflocke statt der Sonne, der Bogen ist hellblau und trägt die Marke „Schnee“ oder „Glätte“. Hochkant und auf kleinen Bildschirmen entfällt die Karte.
- **Tablet · Mehr:** Die Modulkarten tragen ihr Symbol auf der Modulfarbe.
- **Hochkant und kleine Bildschirme:** Die Kachel bleibt kompakt, Symbol links auf der Farbfläche, Text rechts.

### Hinweise
- Nach dem Update die Seite neu laden.

## [2026.12.3n18] - 2026-12-18

Modul 10 (Garten & Bewässerung), Neuaufbau Build 9: neues Menü im Stil der 3D-Szene, ruhiger und weniger voll. Alle Funktionen und die Speicherung bleiben gleich. Es wird nichts geschaltet.

### Geändert
- **Modul 10 · Bearbeiten:** Die zwei Leisten mit 16 Knöpfen sind eine schlanke Kopfzeile mit Symbolen (Schließen, Rückgängig, Wiederholen, „Mehr“, Fertig). „Beispielgarten laden“ und „Alles zeigen“ stehen unter „Mehr“.
- **Modul 10 · Werkzeuge in der Szene:** Wählen, Leitung, Messen und Hand schweben links in der Szene, Zoom, „Alles zeigen“ und das Raster unten rechts. Raster, Fangen und Hilfslinien liegen in einem Popover.
- **Modul 10 · Vier Reiter:** Bauen (Kacheln in Gruppen), Auswahl (Maße, unter „Mehr“ Ausrichten, 90°, Zone), Leitungen (mit Kreuzungen und Plakette bei Kreuzungen ohne Lösung) und Plan. Der passende Reiter öffnet sich beim Wählen eines Bausteins oder Werkzeugs, der zuletzt gewählte wird im Browser gemerkt.
- **Modul 10 · Handy und Tablet hochkant:** Die Seitenspalte wird zu einer Schublade unten, die sich über den Griff ein- und ausklappen lässt.
- **Modul 10 · Ansicht:** Warnungen als eine Zeile, Leitungen, Probelauf, Tageszeit und Zonen als einklappbare Abschnitte.

### Hinweise
- Nach dem Update Home Assistant neu starten und die Seite neu laden.

## [2026.12.3n17] - 2026-12-18

Modul 10 (Garten & Bewässerung), Fix für die Bedienung mit dem Finger am Tablet.

### Behoben
- **Modul 10 · Finger am Tablet:** Beim Ziehen mit dem Finger (Bausteine, Grundstück, Planbild, Zoomen, Verschieben) wurde die Szene schon beim ersten Zug neu gezeichnet. Das berührte Element war dann nicht mehr da, der Browser hielt die Bewegung für Seitenwischen und brach das Ziehen ab. Die Szene hält die Berührung jetzt direkt am berührten Element fest, und alle Teile der Szene sind für den Browser als „nicht wischbar“ markiert.

### Hinweise
- Zwei-Finger-Wischen kann in der Home-Assistant-App eine eigene App-Geste auslösen (zum Beispiel „App-Einstellungen öffnen“), die kein Web-Inhalt verhindern kann. Dann in der App unter Einstellungen, Companion-App, Gesten die Geste auf „Keine“ stellen. Alternativ in der Szene die Knöpfe „+“ und „−“ sowie das Werkzeug „Hand“ benutzen.

## [2026.12.3n16] - 2026-12-17

Modul 10 (Garten & Bewässerung), Neuaufbau Build 8: Planbild und Kreuzungen. Modul 10 bleibt Beta. Es wird nichts geschaltet.

### Neu
- **Modul 10 · Planbild:** Im Bearbeiten-Modus legst du ein Foto oder eine Zeichnung halbtransparent unter den Garten, zum Nachzeichnen. Zwei Punkte auf eine bekannte Strecke und die echte Länge stellen den Maßstab ein. Verschieben, Drehen, Deckkraft, Sperren und „über oder unter den Bausteinen“ sind möglich. Das Bild wird auf höchstens 1600 Pixel verkleinert, ist höchstens etwa 400 kB groß und wird mit dem Garten gespeichert.
- **Modul 10 · Kreuzungen:** Kreuzen sich zwei Leitungen gleicher Lage, geht oberirdisch eine in einem Bogen darüber, unterirdisch tiefer. Je Leitung stellst du „Kreuzung“ auf Automatisch, Brücke, Tiefer oder Aus. Kreuzungen ohne Lösung (beide Aus) zeigt die Szene mit einem Ausrufezeichen, die Karte „Kreuzungen“ nennt den Ort.

### Hinweise
- Datenversion 5. Gespeicherte Gärten aus Build 6 und 7 bleiben nutzbar, sie bekommen kein Planbild und „Kreuzung: Automatisch“.
- Das Planbild ist nur eine Zeichenhilfe. Es ändert keine Bausteine und wird nicht ausgewertet.
- Nach dem Update Home Assistant neu starten und die Seite neu laden.

## [2026.12.3n15] - 2026-12-17

Modul 10 (Garten & Bewässerung), Neuaufbau Build 7: Wasserfluss, Leck, Frost, Tag und Nacht, dazu Touch-Bedienung am Tablet. Modul 10 bleibt Beta. Es wird nichts geschaltet, der Probelauf ist nur eine Zeichnung.

### Neu
- **Modul 10 · Zwei Finger:** In der Szene zoomt Zusammenziehen und Spreizen, beide Finger zusammen verschieben die Ansicht. Ein Finger zeichnet wie bisher. Die Szene sperrt dafür das Scrollen der Seite und den Browser-Zoom.
- **Modul 10 · Wasserfluss:** Die Glasleitungen zeigen, wo Wasser läuft: laufende Tropfen in Flussrichtung, ruhende Leitungen mit Wasserlinie. Der Fluss geht von der Zisterne (und vom Regenrohr bei Regen) Anschluss für Anschluss durch Pumpe, Ventil, Verteiler und Tropfbeet. Pumpe aus, Ventil zu oder Füllstand unter 15 % unterbrechen ihn.
- **Modul 10 · Probelauf:** Pumpe, Ventile, Regen, Füllstand, Außentemperatur und eine Leck-Markierung als Beispielwerte. Gespeichert wird nichts.
- **Modul 10 · Leck und Frost:** Eine markierte Leitung wird orange mit Pfütze. Bei 2 °C oder kälter vereisen oberirdische Leitungen, bei −10 °C oder kälter auch unterirdische. Die Karte „Warnungen“ listet sie, Antippen hebt die Leitung hervor.
- **Modul 10 · Tag und Nacht:** Modus Auto, Tag, Abend oder Nacht. Auto folgt dem Sonnenstand aus Home Assistant (nur lesen), ohne `sun.sun` der Uhr des Geräts. Nachts wird die Szene dunkel, Fenster und Leitungen leuchten. Das Haus hat jetzt Fenster.

### Hinweise
- Noch nicht dabei: Uhrzeit-Regler, Wasserglas-Glimmen, echte Sensoren und Leckerkennung, Schalten.

## [2026.12.3n14] - 2026-12-17

Testversion (next) für 2026.12.3: Zwei Batteriespeicher lassen sich gemeinsam einbinden, zum Beispiel ein DC-Speicher am Hybridwechselrichter und ein AC-gekoppelter.

### Neu
- **Haus · Zweiter Speicher:** Unter Einstellungen → Haus → Energiequellen gibt es „Zweiten Speicher hinzufügen“ mit Name, Kapazität, Leistung (ein Sensor oder Laden und Entladen getrennt) und Ladestand. Auch der erste Speicher bekommt Name und Kapazität
- **Haus · Gemeinsamer Ladestand:** Er wird nach Kapazität gewichtet. Fehlt eine Kapazität, gilt der einfache Mittelwert
- **Modul 3 · Batterie:** Die Übersicht rechnet mit allen Speichern zusammen. Ein Tipp auf die Batterie zeigt jeden Speicher einzeln mit Ladestand, Leistung, geladen und entladen
- **Modul 19 · Zwei Akkus:** Der Schnellstart legt beide Speicher an, der Akku-Modus gilt je Speicher (neu: „Lädt aus Akku“), der Strom-Reiter nennt die Entladung je Speicher, die Neue Ansicht zeigt vier Kreise
- **Haus-Energiebuch:** Zählt bei mehreren Speichern geladen und entladen zusätzlich je Speicher

### Geändert
- **Modul 1, 2, 4, 8 und 9:** Elektroheizer, Luftentfeuchter, Heizstab, Gerätestrom, Wallbox und Unwetter-Vorsorge rechnen mit allen Speichern zusammen. Schwellen wie „erst ab Ladestand“ gelten für den gemeinsamen Ladestand
- **Messwerk und Coach:** Die Sensoren weiterer Speicher stehen im Messwerk. Der Coach meldet „Akku früh voll“ nur, wenn alle Speicher voll waren
- **Modul 19 · Akku mit getrennten Sensoren:** Die Kachel zeigt die Leistung auch dann, wenn für „Unten“ nichts gewählt ist

### Behoben
- **Modul 19 · Herkunft beim Umladen:** Lädt ein Speicher den anderen, zählt dieser Teil nicht mehr als Strom aus dem Akku fürs Haus

### Hinweise
- Mit nur einem Speicher ändert sich an der Rechnung nichts. Einzelwerte je Speicher gibt es ab der Einrichtung, nicht rückwirkend
- Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.3n13] - 2026-12-17

Modul 10 (Garten & Bewässerung), Neuaufbau Build 6: Leitungen bauen. Modul 10 bleibt Beta. Die Leitungen sind Zeichnung und Stückliste, es wird nichts geschaltet.

### Neu
- **Modul 10 · Anschlüsse:** Haus (Regenrohr), Zisterne (Zulauf, Entnahme, Überlauf), Pumpe (Saug- und Druckseite), Ventil, Verteiler (Eingang, vier Ausgänge), Regner und Tropfbeet haben benannte Anschlüsse, die mit dem Baustein wandern und sich mitdrehen.
- **Modul 10 · Werkzeug „Leitung“:** Anschluss antippen, Knickpunkte setzen (gerastet, rechtwinklig, mit Umschalt jeder Winkel), zweiten Anschluss antippen. Alternativ „Ende offen lassen“. Ein Anschluss nimmt genau eine Leitung auf, die Art muss zum Anschluss passen.
- **Modul 10 · Leitungsarten:** Regenwasser, Druck, Tropf und Überlauf, Nennweite DN 16, 20, 25 oder 32, unter der Erde (Röntgen-Optik) oder oberirdisch (mit Schatten). Gezeichnet als Glasleitung mit Wasserfüllung in der Farbe der Art.
- **Modul 10 · Bearbeiten:** Leitung antippen wählt sie, Punkte ziehen, über das Plus einen Punkt einfügen, Punkt oder Leitung löschen, Art, Nennweite und Lage ändern. Die Enden folgen ihren Anschlüssen. Wird ein Baustein gelöscht, gehen seine Leitungen mit (mit Hinweis). Rückgängig und Wiederholen gelten auch für Leitungen, das Grundstück nimmt sie bei „Inhalt mitnehmen“ mit.
- **Modul 10 · Ansicht:** Die Ebenen Oben, Beides und Unten gelten jetzt auch für den eigenen Garten. Karte „Leitungen“ mit Anzahl und Länge je Art. Offene Enden sind orange markiert.
- Backend: `garten_save` nimmt zusätzlich `pipes` und prüft Art, Nennweite, Lage, 2 bis 40 Punkte, Länge ab 0,3 m, Anschlüsse (muss existieren und zur Art passen) und doppelt belegte Anschlüsse, höchstens 200 Leitungen. Datenversion 4: Alte Gärten bekommen eine leere Leitungsliste.

### Hinweise
- Noch nicht dabei: Wasserfluss und Füllstand in der Leitung, Leck- und Frostwarnung, Tag und Nacht (Build 7) sowie Brücken an Kreuzungen.

## [2026.12.3n12] - 2026-12-17

Modul 10 (Garten & Bewässerung), Neuaufbau Build 4 und 5: das Grundstück als Vieleck, Drehen in jedem Winkel und Zeichenhilfen. Modul 10 bleibt Beta. Es wird nichts geschaltet.

### Neu
- **Modul 10 · Form des Grundstücks:** Das Grundstück ist ein Vieleck mit 3 bis 24 Ecken. Vorlagen Rechteck, L-Form, Trapez und Dreieck, Ecken ziehen, über das Plus auf einer Kante eine Ecke hinzufügen, Ecke löschen. Jede Kante zeigt ihre Länge und lässt sich eintippen, Fläche und Umfang stehen über der Szene. Ein Rechteck behält die acht Griffe
- **Modul 10 · Drehen:** Bausteine lassen sich in jedem Winkel drehen (±1° und ±15°, 90°) und mit „An Kante ausrichten“ parallel zur nächsten Grundstückskante stellen. Das ganze Grundstück dreht um seine Mitte, wahlweise samt Inhalt. Überschneidungen und „im Grundstück“ werden für gedrehte Bausteine genau geprüft
- **Modul 10 · Zeichenhilfen:** Raster 1 m, 0,5 m, 10 cm, 5 cm, Auto nach Zoom oder aus (gilt pro Gerät), Zoomen (Mausrad, Plus und Minus) und Verschieben der Ansicht (Werkzeug „Hand“), Fangen an Grundstücksecken, Kantenmitten und Bausteinen, gelbe Hilfslinien beim Ziehen, Abstand zum Rand und zum nächsten Baustein, Messen von Strecken, Fläche und Umfang
- Kreuzende oder zu kurze Kanten werden rot markiert, „Fertig“ geht erst, wenn Grundstück und Bausteine in Ordnung sind
- Backend: `garten_save` nimmt die Ecken des Grundstücks (`plot.pts`) und den Winkel `a` der Bausteine, prüft Vieleck, Größe (5 × 5 bis 60 × 40 m, 25 bis 2.400 m²), Kantenlänge ab 0,5 m und Kreuzungen und speichert auf 1 cm genau. Datenversion 3: Alte Gärten (Rechteck mit Lage und Größe) werden beim Laden in vier Ecken umgewandelt

## [2026.12.3n11] - 2026-12-16

Modul 10 (Garten & Bewässerung), Neuaufbau Build 3: das Grundstück. Modul 10 bleibt Beta. Es wird nichts geschaltet.

### Neu
- Das Grundstück ist ein eigenes Objekt mit Größe und Lage. Im Bearbeiten-Modus auf den Boden tippen, dann lässt es sich auf 5 × 5 bis 60 × 40 m vergrößern oder verkleinern: per Griffe an den vier Kanten und Ecken (0,5-m-Raster), mit Plus und Minus oder durch Ziehen.
- Das Grundstück lässt sich auf der Karte verschieben (Lage von −200 bis 200 m), wahlweise samt Inhalt („Inhalt mitnehmen“, mit Umschalt umgekehrt) oder nur die Grenzen. Bausteine außerhalb werden rot markiert, „Fertig“ geht dann nicht.
- Die Grenze lässt sich nicht über einen Baustein hinaus verkleinern. Im Bearbeiten-Modus zeigt die Szene die Umgebung mit einem 2-m-Raster, Fläche und Maße stehen über der Szene.
- Backend: `garten_save` nimmt das Grundstück mit und prüft Größe, Lage und dass alle Bausteine darin liegen. Alte Gärten bekommen beim Laden 12 × 8,2 m bei (0, 0). Die Daten haben jetzt Version 2.

## [2026.12.3n10] - 2026-12-16

NEXT für 2026.12.3: Tickets lassen sich wieder senden, wenn früher eine Test-Adresse für den Chat eingetragen war.

### Behoben
- **Support · Test-Adresse:** Eine früher für den Chat eingetragene Test-Adresse zeigte auf den alten Vermittler, der keine Tickets kennt („Das ging nicht (unknown)“). Sie wird beim Start einmal verworfen, danach gilt wieder der normale Support-Dienst

## [2026.12.3n9] - 2026-12-16

NEXT für 2026.12.3: Der Support nennt jetzt den Grund, wenn ein Ticket nicht gesendet werden kann.

### Behoben
- **Support · Fehlermeldungen:** Statt „Das ging nicht.“ steht jetzt, woran es liegt (z. B. Support-Dienst noch nicht aktualisiert, Anfrage abgelehnt). Home Assistant schreibt die Antwort des Dienstes zusätzlich ins Protokoll

## [2026.12.3n8] - 2026-12-16

NEXT für 2026.12.3: Der Support-Chat ist jetzt ein Ticket-System mit geführtem Formular.

### Neu
- **Support · Tickets:** Statt eines Chats legst du ein Ticket an: mit Betreff, Art (Frage, Fehler, Wunsch), Verlauf und Status (offen, in Arbeit, wartet auf dich, gelöst). Alle deine Tickets stehen in einer Liste, neue Antworten zeigt ein Punkt, dazu kommen die Meldung in Home Assistant und auf Wunsch eine Mitteilung aufs Handy
- **Support · Geführtes Formular:** Du wählst durch Antippen: Art, betroffenes Modul und Folgefragen, die auf deine Antworten aufbauen (z. B. bei „Fehlermeldung“: wo sie erscheint). Am Ende kannst du noch einen Zusatztext schreiben, ein Bild und die Diagnose anhängen. Betreff und Text entstehen automatisch
- **Support · Hinweis:** Auf der Startseite erscheint einmalig eine Karte „Neu: Support per Ticket“ mit drei Knöpfen (Frage, Fehler, Wunsch). Sie verschwindet mit dem ✕ oder sobald du den Support öffnest
- **Statistik-Worker Build 29 · Tickets:** Der Entwickler beantwortet Tickets im Worker-Dashboard (Reiter „Tickets“); Telegram meldet nur noch „Neues Ticket“ bzw. „Antwort“

### Geändert
- **Support:** Der bisherige Chat-Verlauf wird nicht übernommen. Mit dem Papierkorb löschst du alle Tickets hier und im Worker

### Hinweise
- Nach dem Update Home Assistant neu starten und die Seite neu laden
- Für den Entwickler: Worker neu deployen und `migrate-build29.sql` ausführen

## [2026.12.3n7] - 2026-12-16

NEXT für 2026.12.3: Basis 2026.12.3n6. Empfehlungen rechnen mit dem echten Verbrauch deiner Geräte.

### Neu
- **Modul 16 · Gelernter Verbrauch:** Ob sich die beste Zeit für Waschmaschine, Trockner oder Spülmaschine lohnt, richtet sich nach dem Verbrauch je Lauf aus Modul 4 (Median der letzten 10 Läufe, ab 3 Läufen). Davor gelten weiter Richtwerte. Der Wert steht am Gerät, z. B. „~0,8 kWh“

### Geändert
- **Sponsor Max · Woche voraus:** „Bester Waschtag“ erscheint nur, wenn der Tag genug Sonne für einen Waschgang bringt (mindestens 1 kWh), „Auto mit Sonne laden“ erst ab 3 kWh. Sonst steht dort „In den nächsten Tagen kaum Sonne für große Verbraucher“. Das gilt auch im Morgen-Briefing

### Behoben
- **Modul 16 · Beste Zeit:** Geräte mit „Läuft dauerhaft, nicht verschiebbar“ werden nicht mehr vorgeschlagen

### Hinweise
- Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.3n6] - 2026-12-16

NEXT für 2026.12.3: Basis 2026.12.3n5 mit dem Hotfix 2026.12.2.2. Start-Empfehlungen nur noch, wenn sie sich lohnen und das Gerät verschiebbar ist.

### Geändert
- **Modul 4 · Startzeit nur mit genug Sonne:** Wie in Modul 16 muss die erwartete Sonne mindestens die Hälfte des Bedarfs decken und mindestens 0,5 kWh liefern. Sonst steht dort „Zu wenig Sonne in Sicht“. Das gilt auch für Morgen-Briefing und Haus-Autopilot
- **Modul 4 · Hinweis auf Dauerverbraucher:** Er erscheint jetzt auch bei Geräten mit Zeitschaltuhr, z. B. Pflanzenlicht: vier Tage in Folge mindestens 8 Stunden und etwa gleich lang
- **Modul 16 · Beste Zeit:** Die Kachel nennt nur noch, wofür die Sonne reicht, z. B. „gut für Spülen“ statt immer „Waschen und Laden“. Die Ansicht „wie bisher“ hat jetzt dieselbe Untergrenze

### Behoben
- **Modul 4 · Dauerverbraucher:** Geräte mit „Läuft dauerhaft, nicht verschiebbar“ zeigten im Leerlauf weiter „Jetzt starten“ oder „Besser warten“, auch im Tablet-Modus
- **Modul 4 und 14 · Erinnerungen:** Eine offene Erinnerung wird gelöscht, wenn das Gerät auf „Läuft dauerhaft“ gestellt wird
- **Lab „Spartipp der Woche“:** Dauerverbraucher werden nicht mehr vorgeschlagen, bei zu wenig Sonne gibt es keine Startzeit

### Hinweise
- Im Winter erscheinen dadurch deutlich weniger Startzeiten. Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.3n5] - 2026-12-16

NEXT für 2026.12.3: Das Logbuch (Rätselkette) ist nach dem Konzept neu gebaut.

### Geändert
- **Logbuch · sechs Teile:** Neu für dich (auffällige Zeilen, die Anfangsbuchstaben zählen), Support (das Wort senden, Antwort als Vers, eine Antwort pro Tag), Abzeichen & Aussehen (die zwei Farben aus dem Vers im Verlauf einstellen und die Vorschau antippen), Meine Bilder (verschlüsselte Zeile im Bildrand, erst am Folgetag lesbar), Extras (Fußnote nur abends von 17 bis 23 Uhr) und zuletzt das fehlende Wort im Logbuch
- **Logbuch · zwei Wege:** Der Vers nennt je nach Tag kühle oder warme Farben, beide Wege führen zum Ziel und enden mit einem anderen Schlusssatz
- **Logbuch · Hinweise:** Der erste Hinweis zeigt sich nach 24 Stunden, der zweite nach 72 Stunden
- **Logbuch · Funde:** Jeder Fund lässt sich per Knopf ins Logbuch schreiben und steht auf der Karte unter „Im Logbuch notiert“

### Hinweise
- Ein begonnenes, noch nicht gelöstes Logbuch beginnt neu. Ein gelöstes bleibt gelöst
- Nur Sponsor Max. Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.3n4] - 2026-12-16

NEXT für 2026.12.3: Der Ladenachweis in Modul 8 geht jetzt auch mit den tatsächlichen Stromkosten.

### Neu
- **Modul 8 · Ladenachweis:** Auswahl „Stromkosten“, „Erstattung“ oder „Nur kWh“, für PDF und CSV. „Stromkosten“ nimmt die Kosten aus der Ladestatistik und nennt Sonne, Netz und den Durchschnittspreis

### Geändert
- **Modul 8 · Ladenachweis:** Das Feld „Erstattung je kWh“ erscheint nur noch bei „Erstattung“. Die Auswahl wird gespeichert. Wer einen eigenen Satz eingetragen hat, bleibt bei „Erstattung“

### Behoben
- **Modul 8 · Ladenachweis:** Der Hinweis „Gespeichert werden die letzten 100 Ladungen“ war veraltet und ist entfernt. Dafür steht dort, wenn eine laufende Ladung oder Ladungen unterwegs fehlen

### Hinweise
- Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.3n3] - 2026-12-16

NEXT für 2026.12.3: Basis 2026.12.3n2 mit der Korrektur der Ladestatistik aus dem Hotfix 2026.12.2.1.

### Geändert
- **Modul 8 · Ladestatistik:** Eine Ladung über Mitternacht zählt ganz an dem Tag, an dem sie begonnen hat. Das gilt für Kacheln, Balken, Fahrzeuge, Kilometer-Verbrauch, CSV-Export und Tablet-Modus. „Heute“ im Reiter Laden zählt weiter den Strom, der heute geflossen ist
- **Modul 8 · Energie ohne Ladung:** Enthalten Woche, Monat oder Jahr Strom, der in keiner Ladung der Liste steht, nennt die Statistik jetzt die Menge

### Behoben
- **Modul 8 · Kosten und Menge im Monat:** Die Kacheln passten nicht zur Summe der Liste, wenn eine Ladung über den Monatswechsel lief. Eine Ladung vom 30.11. nachts zählte im Dezember mit

### Hinweise
- Gespeicherte Werte ändern sich nicht, auch frühere Monate werden neu dargestellt. Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.3n2] - 2026-12-15

Modul 10 (Garten & Bewässerung), Neuaufbau Build 2: Bauen in 3D. Modul 10 bleibt Beta. Es wird nichts geschaltet.

### Neu
- „Bearbeiten“ (nur Administratoren): Bausteine aus dem Baukasten hinzufügen (Haus, Hochbeet, Gewächshaus, Zisterne, Obstbaum, Regner, Tropfbeet, Pumpe, Ventil, Verteiler, Sensor), in der Szene per Ziehen im 0,1-m-Raster verschieben, drehen, in Breite, Tiefe und Höhe ändern, einer Zone zuordnen und löschen.
- Rückgängig und Wiederholen, „Beispielgarten“ stellt die Vorlage wieder her. Gespeichert wird erst mit „Fertig“, „Abbrechen“ verwirft die Änderungen.
- Bausteine, die sich überschneiden, werden rot markiert und lassen sich nicht speichern. Die Prüfung läuft auch im Backend (höchstens 120 Bausteine).
- Neue Befehle `garten_get`, `garten_save` (nur Administratoren, mit Konfliktprüfung) und `garten_reset`. Die Daten liegen getrennt von den alten Gartendaten.

## [2026.12.3n1] - 2026-12-15

Erste NEXT-Version für 2026.12.3. Der Stand entspricht 2026.12.2n92 und enthält zusätzlich die stabile Version 2026.12.2 von `main`. Neue Funktionen gibt es in dieser Version nicht.

### Geändert
- **Versionszählung:** Die NEXT-Versionen zählen ab jetzt für 2026.12.3. Eine Version 2026.12.2nNN wäre älter als die stabile 2026.12.2 und würde nicht mehr als Update angeboten
- **Fernschalter:** Der Zwischenspeicher des Fernschalters steht im Kern-Katalog der Speicher

## [2026.12.2.11] - 2026-12-30

Die Einstellungen von Modul 11 lassen sich wieder aus dem Einstellungsmenü öffnen.

### Behoben
- **Modul 11 · Einstellungen öffneten sich nicht:** Ein Tipp auf „Rauch- & Sicherheitsmelder“ unter Einstellungen → Module blieb ohne sichtbare Wirkung. Jetzt öffnet sich das Modul direkt im Reiter „Einstellungen“, auch aus der Suche und aus dem Messwerk
- **Modul 11 · Einstellungen im Tablet-Modus:** Der Knopf „Einstellungen“ öffnet dort jetzt das Einstellungsfenster

## [2026.12.2.10] - 2026-12-29

Ein nicht erreichbares Tesla-Klima zählt nicht mehr als Programmfehler.

### Behoben
- **Modul 1 · TeslaException beim Stellen:** Führt die Tesla-Integration einen Befehl nicht aus (zum Beispiel weil das Auto nicht erreichbar ist), versucht Strom & Wärme es später noch einmal, statt einen Programmfehler zu melden

## [2026.12.2.9] - 2026-12-24

Seiten bleiben beim Lesen stehen, Schalter reagieren sofort und Module springen nicht mehr weg.

### Behoben
- **Modul 8 · Seite sprang nach oben:** Unten in der Statistik rutschte die Seite bei jedem neuen Wert ein Stück nach oben. Sie bleibt jetzt stehen, auch in Laden, Planung, Fahrzeuge und Einstellungen
- **Alle Module · Scrollposition:** Wird eine Seite kurz niedriger, kehrt sie danach an die alte Stelle zurück. Aufgeklappte Bereiche lösen keinen Sprung mehr aus
- **Alle Module · Schalter in Fenstern:** Ein Schalter in einem offenen Fenster (zum Beispiel „Fensterregelung in diesem Raum“) legt jetzt sofort sichtbar um. Klappt das Schalten nicht, springt er zurück und es erscheint ein Hinweis
- **Alle Module · Offene Fenster:** Jedes Fenster zeigt jetzt laufend die aktuellen Werte. Scrollstelle und angefangene Eingaben bleiben dabei erhalten
- **Alle Module · Sprung in den Hausfluss:** Fehlte der Sponsor-Status eine Weile, konnte die Ansicht später von selbst in den Hausfluss wechseln. Wer schon auf einer anderen Seite ist, bleibt dort
- **Karten · Schrift zu klein und zu grau:** In Karten auf der Startseite und in Modulen mit verschiebbaren Karten waren Überschriften, Werte und Knöpfe teils versehentlich klein und grau. Sie haben wieder ihre richtige Größe und Farbe

### Hinweise
- Nach dem Update Home Assistant neu starten und die Seite einmal neu laden

## [2026.12.2.8] - 2026-12-24

Das Haus schaltet pünktlich auf „Abwesend“.

### Behoben
- **Modul 1 · Automatisch abwesend:** Das Haus schaltet jetzt nach der eingestellten Wartezeit um. Bisher begann sie bei jedem Ortswechsel einer Person (zum Beispiel Arbeit, unterwegs, Sport) von vorn, dadurch dauerte es oft viel länger
- **Modul 1 · Neustart und Ausfall der Ortung:** Beides startet die Wartezeit nicht mehr neu
- **Modul 1 · Eigene Home-Zone:** Beim Verlassen gilt immer die volle Wartezeit. Bisher konnte das Haus sofort umschalten

### Hinweise
- Nach dem Update Home Assistant neu starten

## [2026.12.2.7] - 2026-12-21

Der Hinweis auf fehlende Messräume erklärt seine Knöpfe und lässt sich dauerhaft abstellen.

### Neu
- **Modul 1 · Fehlende Messräume:** Neuer Knopf „Nicht mehr fragen“. Der Hinweis kommt für diese Räume dann nicht mehr, bei anderen fehlenden Räumen weiterhin

### Geändert
- **Modul 1 · Fehlende Messräume:** Unter jedem Knopf steht jetzt, was er bewirkt. „Nicht jetzt“ heißt „Später“

### Hinweise
- Nach dem Update Home Assistant neu starten

## [2026.12.2.6] - 2026-12-20

Modul 4 zeigt wieder die beste Startzeit nach der Solar-Prognose.

### Behoben
- **Modul 4 · Beste Startzeit:** Seit dem Umbau von Modul 16 (2026.11.3) kam die Stundenprognose nicht mehr in Modul 4 an. Geräte zeigten deshalb keine beste Startzeit, auch wenn Modul 16 Werte für heute und morgen hatte. Jetzt kommt die Prognose wieder an, aus derselben Quelle wie in Modul 16 (Forecast.Solar, Solcast, eigene Prognose oder Sensor), auch wenn Modul 16 ausgeschaltet ist
- **Modul 4 · Rückfall auf das 7-Tage-Mittel:** Fehlt die Prognose, rechnet Modul 4 wieder mit dem Mittel der letzten 7 Tage, statt gar keine Startzeit zu zeigen
- **Morgen-Briefing, Wächter „Woche voraus“ und Haus-Autopilot:** Die Sonnenwerte aus Modul 16 fehlten dort aus demselben Grund und sind wieder da

### Hinweise
- Nach dem Update Home Assistant neu starten. Die beste Startzeit erscheint nach dem nächsten Prognose-Abruf (spätestens nach 30 Minuten)

## [2026.12.2.5] - 2026-12-16

Tickets lassen sich wieder senden, wenn früher eine Test-Adresse für den Chat eingetragen war.

### Behoben
- **Support · Test-Adresse:** Eine früher für den Chat eingetragene Test-Adresse zeigte auf den alten Vermittler, der keine Tickets kennt („Das ging nicht (unknown)“). Sie wird beim Start einmal verworfen, danach gilt wieder der normale Support-Dienst

## [2026.12.2.4] - 2026-12-16

Der Support nennt jetzt den Grund, wenn ein Ticket nicht gesendet werden kann.

### Behoben
- **Support · Fehlermeldungen:** Statt „Das ging nicht.“ steht jetzt, woran es liegt (z. B. Support-Dienst noch nicht aktualisiert, Anfrage abgelehnt). Home Assistant schreibt die Antwort des Dienstes zusätzlich ins Protokoll

## [2026.12.2.3] - 2026-12-16

Der Support-Chat ist jetzt ein Ticket-System mit geführtem Formular.

### Neu
- **Support · Tickets:** Statt eines Chats legst du ein Ticket an: mit Betreff, Art (Frage, Fehler, Wunsch), Verlauf und Status (offen, in Arbeit, wartet auf dich, gelöst). Alle deine Tickets stehen in einer Liste, neue Antworten zeigt ein Punkt, dazu kommen die Meldung in Home Assistant und auf Wunsch eine Mitteilung aufs Handy
- **Support · Geführtes Formular:** Du wählst durch Antippen: Art, betroffenes Modul und Folgefragen, die auf deine Antworten aufbauen (z. B. bei „Fehlermeldung“: wo sie erscheint). Am Ende kannst du noch einen Zusatztext schreiben, ein Bild und die Diagnose anhängen. Betreff und Text entstehen automatisch
- **Support · Hinweis:** Auf der Startseite erscheint einmalig eine Karte „Neu: Support per Ticket“ mit drei Knöpfen (Frage, Fehler, Wunsch). Sie verschwindet mit dem ✕ oder sobald du den Support öffnest
- **Statistik-Worker Build 29 · Tickets:** Der Entwickler beantwortet Tickets im Worker-Dashboard (Reiter „Tickets“); Telegram meldet nur noch „Neues Ticket“ bzw. „Antwort“

### Geändert
- **Support:** Der bisherige Chat-Verlauf wird nicht übernommen. Mit dem Papierkorb löschst du alle Tickets hier und im Worker

### Hinweise
- Nach dem Update Home Assistant neu starten und die Seite neu laden
- Für den Entwickler: Worker neu deployen und `migrate-build29.sql` ausführen

## [2026.12.2.2] - 2026-12-16

Hotfix für Stabil 2026.12.2: Start-Empfehlungen nur noch, wenn sie sich lohnen und das Gerät verschiebbar ist.

### Geändert
- **Modul 4 · Startzeit nur mit genug Sonne:** Wie in Modul 16 muss die erwartete Sonne mindestens die Hälfte des Bedarfs decken und mindestens 0,5 kWh liefern. Sonst steht dort „Zu wenig Sonne in Sicht“. Das gilt auch für Morgen-Briefing und Haus-Autopilot
- **Modul 4 · Hinweis auf Dauerverbraucher:** Er erscheint jetzt auch bei Geräten mit Zeitschaltuhr, z. B. Pflanzenlicht: vier Tage in Folge mindestens 8 Stunden und etwa gleich lang
- **Modul 16 · Beste Zeit:** Die Kachel nennt nur noch, wofür die Sonne reicht, z. B. „gut für Spülen“ statt immer „Waschen und Laden“. Die Ansicht „wie bisher“ hat jetzt dieselbe Untergrenze

### Behoben
- **Modul 4 · Dauerverbraucher:** Geräte mit „Läuft dauerhaft, nicht verschiebbar“ zeigten im Leerlauf weiter „Jetzt starten“ oder „Besser warten“, auch im Tablet-Modus
- **Modul 4 und 14 · Erinnerungen:** Eine offene Erinnerung wird gelöscht, wenn das Gerät auf „Läuft dauerhaft“ gestellt wird
- **Lab „Spartipp der Woche“:** Dauerverbraucher werden nicht mehr vorgeschlagen, bei zu wenig Sonne gibt es keine Startzeit

### Hinweise
- Im Winter erscheinen dadurch deutlich weniger Startzeiten. Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.2.1] - 2026-12-16

Hotfix für Stabil 2026.12.2: Die Ladestatistik in Modul 8 zeigt in Kacheln und Liste dieselbe Summe.

### Geändert
- **Modul 8 · Ladestatistik:** Eine Ladung über Mitternacht zählt ganz an dem Tag, an dem sie begonnen hat. Das gilt für Kacheln, Balken, Fahrzeuge, Kilometer-Verbrauch, CSV-Export und Tablet-Modus. „Heute“ im Reiter Laden zählt weiter den Strom, der heute geflossen ist
- **Modul 8 · Energie ohne Ladung:** Enthalten Woche, Monat oder Jahr Strom, der in keiner Ladung der Liste steht, nennt die Statistik jetzt die Menge

### Behoben
- **Modul 8 · Kosten und Menge im Monat:** Die Kacheln passten nicht zur Summe der Liste, wenn eine Ladung über den Monatswechsel lief. Eine Ladung vom 30.11. nachts zählte im Dezember mit

### Hinweise
- Gespeicherte Werte ändern sich nicht, auch frühere Monate werden neu dargestellt. Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.2] - 2026-12-15

Stabile Version mit den Neuerungen aus den Betas 2026.12.2b1 bis b45. Dazu gehört alles aus den Hotfixes 2026.12.1.1 bis 2026.12.1.11, die schon in Stabil stecken.

### Neu
- **Modul 8 · KEBA KeContact direkt (auch SolarEdge EV Charger):** Modul 8 spricht die Wallbox direkt an, mit „Jetzt freigeben“ und einem Hinweis, die Home-Assistant-Integration „KEBA KeContact“ zu entfernen. Dazu die Info „Welche Wallbox passt?“ und vier Messwerte in Home Assistant: Ladeleistung, Energie dieser Ladung, Zählerstand und „Auto angesteckt“
- **Modul 8 · Laden unterwegs:** Ladungen an fremden Säulen lassen sich von Hand eintragen und ändern, werden in Home Assistant gespeichert und zählen in der Ladestatistik mit. Dazu Kilometerstand je Ladung, Hinweis bei Kilometer-Sprung und „Anpassen“ für die Statistik
- **Modul 20 · Alle Einträge:** Die Fahrtkosten zeigen alle Einträge mit Filter nach Fahrzeug, Art und Jahr, Summen je Monat und Bearbeiten
- **Modul 16 · Eigene Prognose:** Neue Quelle mit Wetter von Open-Meteo, bis zu 8 Anlagen mit mehreren Flächen und optional lernender Verschattung
- **Modul 3 · Sparschwein 2.0:** Genauer gerechnet und aufgeschlüsselt, auch für die Zeit vor der Aufzeichnung in Home Assistant
- **Modul 9 und 10 · Wetterstation:** Regen-Melder (nass/trocken) und Regenmenge in mm; Modul 10 rechnet damit den gemessenen Regen
- **Modul 14 · Stromtarif ist Stabil 1.0**
- **Alle Module · Start-Knopf:** Ein Tipp in der Kopfleiste führt zurück zur Startseite
- **Fernschalter:** Umfragen und Versions-Meldung lassen sich ohne neues Release abschalten (`GET /v1/flags`). Ohne erreichbaren Server bleibt der zuletzt bekannte Stand gültig
- **Modul 8 · Automarken:** Škoda, Tesla, Hyundai, Kia, Renault, Cupra, Seat, Volvo, Polestar, Opel, Ford und Porsche; bei „Andere“ eine eigene Marke
- **Modul 4 · „Läuft dauerhaft, nicht verschiebbar“:** Je Gerät einstellbar, solche Geräte bekommen keine Verschiebe-Empfehlung
- **Startseite · Akku-Schwelle je Melder:** 5, 10, 15 oder 20 % je Akku, am Hinweis auch „Erst ab 5 %“

### Geändert
- **Modul 16 · Startempfehlung:** erscheint nur, wenn die erwartete Sonnenmenge mindestens die Hälfte des Bedarfs je Lauf deckt
- **Hausfluss (Modul 19):** Ohne Sponsor-Schlüssel ist der Schalter ausgegraut und mit „Nur für Sponsoren“ beschriftet
- **Modul 14 · Preisdiagramm:** „Normal“ ist graublau, „Sonne“ bleibt gold

### Behoben
- **Modul 19 · Strom-Reiter:** wackelt beim Nachladen nicht mehr
- **Modul 3 · Sparschwein:** Die Auswahl „In Betrieb seit“ klappt nicht mehr zu
- **Modul 9 · Lab Wäsche-Wetter:** nutzt Regen-Melder, Regenmesser und Wind-Sensor aus Modul 9

### Hinweise
- **Noch in der Beta:** Haus-Akte, Raumsensor ans Thermostat und Ventilöffnung, Anwesenheit nach Kalender. Modul 10 bleibt die Konzept-Seite
- Nach dem Update Home Assistant neu starten und die Seite neu laden

## [2026.12.2n92] - 2026-12-15

Zweiundneunzigste Vorabversion (next) nach Stabil 2026.12.1: die kleinen Verbesserungen aus dem Hotfix 2026.12.1.11 (Automarken, Dauerverbraucher, Akku-Schwelle, Startempfehlung, Hausfluss-Sperre, Preisfarben).

### Neu
- **Modul 8 · Automarken:** Škoda, Tesla, Hyundai, Kia, Renault, Cupra, Seat, Volvo, Polestar, Opel, Ford und Porsche stehen zusätzlich zur Auswahl. Bei „Andere“ lässt sich eine eigene Marke eintragen (bis 20 Zeichen).
- **Modul 4 · „Läuft dauerhaft, nicht verschiebbar“:** Je Gerät einstellbar. Solche Geräte (Kühlschrank, Pumpe, Router) bekommen keine Verschiebe-Empfehlung mehr und zählen nicht in die Tarif-Fenster. Läuft ein Gerät im Schnitt länger als 20 Stunden am Stück, schlägt die App die Einstellung selbst vor.
- **Startseite · Akku-Schwelle je Melder:** Statt der festen 15 % lässt sich je Akku eine eigene Schwelle wählen (5, 10, 15 oder 20 %), z. B. für NiMH-Akkus mit 1,2 V, die auch voll nur wenig anzeigen. Direkt am Hinweis gibt es „Erst ab 5 %“. „Nie melden“ gilt weiterhin dauerhaft je Akku.

### Geändert
- **Modul 16 · Startempfehlung:** Eine Empfehlung für Waschmaschine, Trockner, Spülmaschine, Auto oder Boiler erscheint nur noch, wenn die erwartete Sonnenmenge mindestens die Hälfte des Bedarfs je Lauf deckt (mindestens 0,5 kWh). Sonst entfällt der Hinweis „gut für Waschen und Laden“.
- **Hausfluss (Modul 19):** Ohne Sponsor-Schlüssel ist der Schalter ausgegraut und mit „Nur für Sponsoren“ beschriftet. Ein Tipp öffnet weiterhin den Sponsor-Dialog.
- **Modul 14 · Preisdiagramm:** „Normal“ ist jetzt graublau, „Sonne“ bleibt gold. Die Legende nennt „Sonne (Modul 16)“.

## [2026.12.2n91] - 2026-12-15

Modul 10 (Garten & Bewässerung), Neuaufbau Build 1: die 3D-Szene. Modul 10 bleibt Beta. Es wird nichts geschaltet.

### Neu
- Garten als isometrische Vektor-Szene mit einem Beispielgarten: Haus, Hochbeete, Gewächshaus, Rasen mit Regnern, Obstbaum, Pumpe und Verteiler.
- Wasserglas-Zisterne mit Füllstand und Anschlüssen (Tipp auf das Glas zeigt Zulauf, Entnahme und Überlauf) und Leitungen in Glasoptik.
- Ebenen Oben, Beides (Standard, unterirdische Leitungen gestrichelt) und Unten.
- Zonenliste mit Beispielwerten, die Schalter sind gesperrt. Alle Werte sind als „Beispiel“ gekennzeichnet.

## [2026.12.2n90] - 2026-12-15

Modul 10 (Garten & Bewässerung) wird komplett neu aufgebaut. Der gesamte bisherige Inhalt ist entfernt. Modul 10 bleibt Beta.

### Entfernt
- Alle Reiter, Ansichten, Befehle und der Code von Modul 10 (Karte, Bauen, Verlegen, Anbau, Zeitplan, Zonen, Steuerung).
- Beim ersten Start nach dem Update werden Ventile, Pumpen und Nebeldüsen, die der alte Garten kannte und die noch an sind, ausgeschaltet. Danach werden alle gespeicherten Garten-Daten einmalig gelöscht (Zonen, Pläne, Layout, Foto- und Katalog-Zugänge). Das lässt sich nicht rückgängig machen.
- Modul 10 zeigt nur noch eine Hinweiskarte und schaltet nichts.

## [2026.12.2n89] - 2026-12-15

Modul 10 (Garten & Bewässerung), Menüs wie im Konzept. Modul 10 bleibt Beta.

### Neu
- Karte auf breiten Bildschirmen in drei Spalten: links die Zonenliste mit Ebenen (Zonen, Leitungen, Wetter, Sensoren), in der Mitte die Szene, rechts das Zonen-Panel mit „Jetzt“ und „Aktion“.
- „10 min mehr“ verlängert einen laufenden Lauf (nicht über die Max-Laufzeit hinaus).
- Großansicht: Werkzeug-Leiste links, Zoom mit Prozentanzeige und „Anpassen“, nummerierte Legende, Mini-Karte und „Details“-Leiste.

### Geändert
- Auf dem Handy bleibt die gewohnte Ansicht, die Großansicht ist dort kompakter.

## [2026.12.2n88] - 2026-12-15

Zweite Vorabversion (next) nach Stabil 2026.12.1: Modul 10 (Garten & Bewässerung), Umbau Teile 28 bis 34 in einer Version. Ziehen und Mehrfachauswahl im Baukasten, Wasserfluss und Wetter auf der Karte, parallel laufende Zonen, eigene Pflanzen, Mischkultur, Fruchtfolge, Erntetagebuch, Erinnerungen, Zeitplan nach Pflanzenbedarf und mitziehende Leitungen. Was Hardware schaltet oder die Dauer ändert, ist standardmäßig aus. Die Bewässerung läuft unverändert weiter.

### Neu
- **Ziehen:** Elemente und Leitungspunkte lassen sich in „Karte bearbeiten“ mit Finger oder Maus verschieben. Beim Ziehen bewegt sich nur die Zeichnung, gespeichert wird beim Loslassen. Die Schrittweite folgt dem Knopf „Schritt“ (10 cm oder 1 m), nichts verlässt den Garten, „Zurück“ macht jede Verschiebung rückgängig.
- **Mehrfachauswahl:** Der Knopf „Mehrfach“ schaltet um. Dann wählt ein Tipp Elemente an und ab, oder ein Rahmen, der auf freier Fläche aufgezogen wird, wählt alle Elemente darin. Mit Umschalt-, Strg- oder Cmd-Taste kommt in jedem Modus etwas zur Auswahl dazu.
- **Gruppe bearbeiten:** Die Auswahl lässt sich zusammen ziehen oder mit den Pfeilen verschieben, kopieren, löschen und einer Zone zuweisen. „Alle wählen“ und „Auswahl aufheben“ gibt es auch.
- **Wasserfluss:** Läuft eine Zone, leuchten ihre Leitungen blau und das Wasser fließt sichtbar mit laufenden Strichen und Pfeilen. Die Hauptleitung fließt mit, sobald irgendeine Zone läuft. Der Server zeichnet die Fließ-Ebene mit der Szene, die Oberfläche blendet sie nur ein, es ist deshalb kein neues Zeichnen nötig.
- **Wetter auf der Karte:** Die Szene zeigt die aktuelle Wetterlage aus der Wetterprüfung der Bewässerung: Regen, Starkregen, Gewitter mit Blitzen, Hagel, Schnee, Nebel sowie ziehende Wolkenschatten bei Wolken. Der Knopf mit dem Wettersymbol unter den Ansichtsknöpfen schaltet das Wetter ab.
- Bei „Bewegung reduzieren“ im Gerät stehen Wasserfluss und Wetter still.
- **Parallel laufende Zonen:** Unter Anlage › Parallel lässt sich einschalten, dass mehrere Zonen zugleich laufen. Dafür trägst du die Leistung von Pumpe und Anschluss in Litern je Minute ein und wie viele Zonen höchstens (2 bis 4). Eine weitere Zone startet nur, solange die Summe der Literleistungen der laufenden Zonen unter dieser Grenze bleibt. Die Seite zeigt je Zone, mit welchen anderen sie zusammenpasst.
- Der Zeitplan startet wartende Zonen neben den laufenden, sobald sie passen. Von Hand gilt dieselbe Regel.
- Die Pumpe läuft, bis die letzte Zone fertig ist. Not-Aus, Wassermelder, Pause und Winterpause schließen weiterhin alle Ventile.
- `garten_opts` kennt jetzt `parallel`.
- **Eigene Pflanzen:** Unter Anbau › Eigene legst du Pflanzen an, die im Katalog fehlen (Name, Art, Nährstoffbedarf, Licht, Wasser, Abstand, Monate für Aussaat, Pflanzung und Ernte, Sorten, Pflege). Sie lassen sich wie Katalogpflanzen auf Beete setzen und gehen in den Pflanzplan ein. Bis zu 30 Stück, nur Admins.
- **Mischkultur:** Am Beet und im Pflanzplan zeigt eine Liste, welche Pflanzen sich gut vertragen und welche nicht, mit kurzem Grund.
- **Fruchtfolge:** Im Pflanzplan merkt „Jahr abschließen“, was dieses Jahr auf jedem Beet stand. Im nächsten Jahr warnt der Pflanzplan, wenn dieselbe Pflanzenfamilie zu früh zurückkommt (zum Beispiel Kartoffel und Tomate, Kohl erst nach vier Jahren), und bei zwei Starkzehrern nacheinander. Nach Hülsenfrüchten gibt es einen Lob-Hinweis. Mehrjährige und eigene Pflanzen sind neutral. Frühere Jahre lassen sich einzeln löschen.
- **Erntetagebuch:** Neuer Reiter Anbau › Ernte. Du trägst Datum, Pflanze, Beet, Menge (kg oder Stück) und Notiz ein und siehst die Summen je Jahr und Pflanze.
- **Erinnerungen:** Neuer Reiter Anbau › Erinnerung. Eine Liste, was diesen und nächsten Monat auf deinen Beeten ansteht (aussäen, pflanzen, ernten). Zum Jahreswechsel kommt der Hinweis, das Jahr abzuschließen.
- **Zeitplan nach Pflanzenbedarf:** Im Pflanzplan gibt es einen Schalter, der die Dauer im Zeitplan durch den Pflanzenbedarf ersetzt. Die Minuten kommen aus dem Wasserbedarf der Pflanzen auf den Beeten der Zone und dem Durchfluss aus der Leitungsrechnung. Je Zone steht dort, womit sie laufen würde.
- Die Jahreszeit, das Wetter, die Bodenfeuchte und die Max-Laufzeit gelten weiter. Zonen ohne Pflanzen oder ohne bekannten Durchfluss bleiben beim Zeitplan. Ein Rechenfehler stoppt den Zeitplan nie.

### Geändert
- Ausgewählte Elemente haben auf der Karte einen weißen Rand.
- Im Winter gibt es keine Fließ-Ebene.
- Ab Werk ist Parallel aus, es läuft wie bisher immer nur eine Zone. Ohne eingetragene Leistung lässt es sich nicht einschalten.
- Tests und Gruppenläufe laufen immer allein. Zonen, die sich denselben Zähler oder Durchfluss-Sensor teilen, laufen nicht zusammen, weil sich der Verbrauch sonst nicht trennen lässt.
- Der Düngerdosierer dosiert nur, wenn die Zone allein läuft.
- Eine eigene Pflanze lässt sich nicht löschen, solange sie noch auf einem Beet steht.
- Eigene Pflanzen zählen bei der Mischkultur als neutral.
- Der Garten speichert je Beet die Jahre (`historie`, bis zu 10) und die Ernte-Einträge (bis zu 800). Beides wird wie alles andere am Server geprüft.
- Die Erinnerungen sind eine Liste zum Nachsehen. Meldungen aufs Handy gibt es dafür noch nicht.
- Ab Werk ist der Schalter aus, der Zeitplan läuft wie bisher. Er schaltet nichts anderes ein und aus als vorher, er ändert nur die Dauer.
- `garten_opts` kennt jetzt `bedarf`.
- **Leitungen ziehen mit:** Verschiebst du ein Element im Baukasten (Ziehen, Pfeiltasten oder Mehrfachauswahl), wandern die Endpunkte der verbundenen Leitungen um denselben Weg mit. Liegen beide Enden an bewegten Elementen, zieht die ganze Leitung mit. Rückgängig nimmt beides zusammen zurück.

Modul 10 bleibt Beta.

## [2026.12.2n87] - 2026-12-15

Siebenundachtzigste Vorabversion (next) nach Stabil 2026.12.1: Modul 10 (Garten & Bewässerung), Umbau Teile 14 bis 27 in einer Version. Handy- und Wandtablet-Ansicht, Zonenkarte über der Szene, Drehen und Zoomen, Tageslicht, Tabs wie im Konzept, Großansicht und Verlegen, Stückliste, Druckverlust, Unterzonen, Regenwasser zuerst, Pflanzplan, Gewächshaus-Klima, Düngerdosierer und Winterfest-Assistent. Was Hardware schaltet, ist standardmäßig aus. Die Bewässerung läuft unverändert weiter.

### Neu
- **Karte auf dem Handy:** Die Szene ist größer und näher herangezoomt, das dunkle Statusband sitzt oben. Die Zonen liegen in einem Fach unten mit Griff, das sich über die Szene schiebt.
- **Fach mit mehr Zonen:** Das Fach zeigt die ersten drei Zonen. „Alle Zonen“ oder ein Tipp auf den Griff klappt es auf.
- **Wetter im Wandtablet:** Temperatur groß, dazu Wetterlage, Wind und Regen. Die Daten kommen aus der Wetterprüfung der Bewässerung und werden alle 10 Minuten neu geholt. Ohne Wetter-Entität steht „– °C“.
- **Tagesplan:** Die heutigen Läufe mit Uhrzeit und Häkchen, die laufenden Zonen und der nächste Start heute.
- **Große Ringe:** Im Wandtablet sind die Zonenringe größer.
- **Sperre:** Nach 10 Sekunden ohne Berührung sperrt sich das Wandtablet. Ein Tipp entsperrt, ohne etwas auszulösen.
- **Zonenkarte:** Ein Tipp auf einen Ring, eine Zone in der Liste oder ein Objekt der Zone öffnet über der Szene die Karte der Zone. Sie zeigt einen großen Ring, den Zustand, die Zahl der Elemente und das Ventil.
- **Bedienen aus der Zonenkarte:** Wässern mit Dauer, Test und Stopp, wenn die neue Steuerung an ist. Ist sie aus, steht dort ein Hinweis auf den Reiter „Jetzt“. Dazu „Pause 24 h“ oder „Pause beenden“ (nur Admins) und „Zeitplan“, der direkt zum Reiter Zeitplan springt.
- Die gewählte Zone ist in der Zonenliste blau umrandet.
- **Vier Ansichten:** Mit ↺ und ↻ dreht sich die Szene in 90-Grad-Schritten. Die Blickrichtung steht dazwischen (NO, SO, SW, NW). Der Server zeichnet den Garten dafür gedreht, Ringe und Leitungen wandern mit.
- **Zoom und Verschieben:** Mit + und − vergrößerst du die Szene bis aufs Dreifache, ⟲ setzt sie zurück. Vergrößert lässt sie sich mit Finger oder Maus verschieben. Das Mausrad zoomt mit gedrückter Strg-Taste oder wenn schon vergrößert ist, sonst scrollt die Seite normal.
- **Licht nach Tageszeit:** Die Szene folgt Sonnenauf- und -untergang. Rund um den Sonnenaufgang liegt warmes Morgenlicht über der Szene, in der letzten Stunde vor Sonnenuntergang Abendlicht, nachts ein blaues Nachtlicht. Die Ringe bleiben hell. Der Knopf ☀/☾ neben dem Drehen schaltet das Licht aus und wieder an.
- **Zisterne im Statusband:** Hat der Gartenplan ein Symbol „Zisterne“ mit Sensor, steht dessen Füllstand im Statusband, zum Beispiel „Zisterne 62 %“. Ohne Sensor steht dort nichts.
- **Reiterleiste wie im Konzept:** Eine dunkle Leiste mit „Garten“ und den Reitern Karte, Bauen, Anbau, Anlage, Zeitplan, Verlauf, Einstellungen und Hilfe. Rechts stehen Jahreszeit, Temperatur und Regen. Auf dem Handy entfällt die Wetterangabe.
- **Bauen:** Ein eigener Reiter für den Baukasten mit einer Übersicht über Elemente, Leitungen, Zonen und Größe.
- **Verlauf:** Alle gespeicherten Läufe nach Tagen, mit Dauer, Litern, Auslöser und Grund. Grün steht für gelaufen, gelb für übersprungen, rot für Meldungen.
- **Fahrplan heute:** Oben im Zeitplan stehen die laufende Zone und alle Starts, die heute noch kommen, nach Uhrzeit sortiert und mit Ring.
- **Ringe in Zonen und Zeitplan:** Jede Zone zeigt denselben Ring wie die Karte (Läuft, Geplant, Gesperrt, Fehler, Aus) und ihren Zustand in Worten.
- **Reiter Verlegen:** Er listet alle Hochbeete, Beete und Gewächshäuser im Garten und zeigt, ob und wie sie verlegt sind.
- **Großansicht im Vollbild:** Das Objekt füllt den Bildschirm, im Schnitt mit Erde, Tropfschläuchen, Tropfern, Verteiler, Zuleitung und Sensoren. Beim Gewächshaus kommen Glas, Beete, Sprühnebel, Lüfter und Klimasensor dazu. Nummern am Bild gehören zur Legende, unten stehen Tropfschlauch und Rohr in Metern, Tropfer und Durchfluss.
- **Reihen-Automatik:** Reihen, Tropferabstand, Tropfer-Leistung, Seite der Zuleitung und Sensor einstellen, die Leitungen zeichnen sich selbst. Beim Gewächshaus zusätzlich ein oder zwei Beete, Nebeldüsen, Lüfter und Klimasensor.
- **Vorlagen:** Fertige Verlegungen zum Einfügen, zum Beispiel Hochbeet 120 × 240, Gemüsebeet mit vier Reihen, Erdbeerbeet und Gewächshaus 3 × 4 mit Nebel.
- **Reihen auf der Karte:** Verlegte Beete zeigen ihre Tropfschläuche auch in der normalen Szene.
- Neuer Befehl `garten2_gross` zeichnet die Großansicht am Server. Elemente speichern ihre Verlegung im neuen Feld `innen`, das der Server prüft.
- **Stückliste und Kosten:** Unter Bauen › Stückliste steht die Einkaufsliste aus Leitungen (Rohr nach Material, Winkel, T-Stücke), Verlegung (Tropfschlauch, Verteilrohr, T-Stücke, Endstopfen, Anschluss, Sensoren, Nebeldüsen, Lüfter) und Technik-Elementen. Rohre werden mit 10 % Verschnitt gerechnet. Die Liste gibt es als PDF zum Drucken und als CSV.
- **Eigene Preise:** Die Richtpreise lassen sich je Garten überschreiben. Sie werden im Garten gespeichert (Feld `preise`) und vom Server geprüft.
- **Leitungspass:** Unter Bauen › Leitungspass steht jede Leitung mit Art, Zone, Länge, Material, Tiefe und Anfangs- und Endpunkt, dazu der Gesamtwert in der Erde. Auch er lässt sich als PDF drucken.
- **Warnung beim Bauen:** Steht ein Gebäude, Pool, Teich, Baum, eine Terrasse oder Mauer über einer Leitung im Boden, warnen Leitungspass und Baukasten. Anschlüsse am Haus oder an der Zisterne zählen nicht.
- Neuer Befehl `garten2_stueckliste`.
- **Druckverlust-Rechner:** Unter Bauen › Druck zeigt eine Kurve für jedes verlegte Beet und Gewächshaus, wie der Druck entlang der Tropfreihe fällt. Dazu kommen der Druck am letzten Tropfer und die längste mögliche Reihe. Reicht der Druck nicht, folgt ein Vorschlag: Reihe kürzen, von beiden Seiten speisen, Vordruck erhöhen oder Beet teilen.
- **Leitungen im Rechner:** Für jede Leitung stehen Durchfluss, Druckverlust, Druck am Ende und Fließgeschwindigkeit. Über 2 m/s oder unter dem Mindestdruck kommt eine Warnung.
- **Vordruck und Mindestdruck** lassen sich je Garten einstellen (Feld `hydraulik`, vom Server geprüft).
- **Fehlersuche:** Unter Anlage › Fehlersuche wird der gemessene Durchfluss der letzten sieben Läufe je Zone mit dem Soll aus der Planung verglichen. Ein Abfall deutet auf einen verschmutzten Filter oder eine Verstopfung, ein Anstieg auf ein Leck. Dazu gibt es die Knöpfe „Filter gereinigt“ und „Testlauf“.
- Neuer Befehl `garten2_hydraulik`.
- **Unterzonen:** Eine Zone kann im Baukasten „Unterzone von“ einer Hauptzone sein, eine Ebene tief. Jede Unterzone hat ihr eigenes Ventil und ihre eigene Dauer. In der Zonenliste der Karte stehen die Unterzonen eingerückt unter der Hauptzone.
- **Ablauf nacheinander:** Die Zonenkarte einer Hauptzone zeigt ihre Unterzonen mit Dauer als Zeitleiste. Bei eingeschalteter neuer Steuerung startet „Alle nacheinander“ die erste Unterzone sofort, die übrigen warten wie beim Zeitplan in der Reihe. Neuer Befehl `garten_gruppe`.
- **Regenwasser zuerst:** Unter Anlage › Zonen wählst du den Füllstand-Sensor der Zisterne, das Umschaltventil und die Schwellen. Unter dem unteren Wert schaltet die Anlage auf Trinkwasser, über dem oberen zurück auf Regenwasser. Dazwischen bleibt sie, wie sie ist. Ein Wechsel kommt als Meldung.
- **Rückmeldung des Umschaltventils:** Meldet es nach 20 Sekunden nicht den gewünschten Zustand, wird die Bewässerung gesperrt, eine laufende Zone stoppt und du bekommst eine Meldung. Ist es nicht erreichbar, bleibt sie ebenfalls gesperrt.
- Das Statusband zeigt den Füllstand aus „Regenwasser zuerst“ und die gerade genutzte Quelle.
- **Pflanzplan und Wasserbedarf:** Unter Anbau › Pflanzplan steht für jedes Beet eine Tabelle mit Pflanze, Stückzahl, Litern je Pflanze und Tag und der Summe. Je Zone folgen der Tagesbedarf und die Laufzeit beim geplanten Durchfluss. „Als Dauer übernehmen“ trägt sie in den Zeitplan der Zone ein (nur Admins, höchstens bis zur Max-Laufzeit). Die Liter sind Sommerwerte aus Pflanzabstand und Wasserbedarf, Wetter und Bodenfeuchte korrigieren wie bisher.
- **Gewächshaus-Klima:** Unter Anlage › Gewächshaus lassen sich bis zu drei Gewächshäuser einrichten, jeweils mit Temperatur, Feuchte, Lüfter, Nebelventil und Beschattung. Die Lüftung schaltet mit Ein- und Ausschwelle. Sprühnebel läuft in kurzen Stößen mit Pause danach und nicht über der eingestellten Feuchte. Die Beschattung schließt ab der eingestellten Temperatur und öffnet darunter wieder. Live-Werte stehen oben in der Karte.
- Neuer Befehl `garten2_pflanzplan`. `garten_opts` kennt jetzt `klima`.
- **Düngerdosierer:** Unter Anlage › Dünger lässt sich eine Dosierpumpe einrichten (Zonen, Wochentage, Start nach dem Zonenstart, Dosierdauer, Leistung in ml je Sekunde, Kanister). Dosiert wird einmal je Lauf, nur solange die Zone läuft; danach wird mit klarem Wasser nachgespült. Stoppt die Zone, geht die Pumpe sofort aus. Der Kanisterstand wird vom Verbrauch gerechnet oder von einem Sensor gelesen, bei wenig Rest kommt eine Meldung. Ausgeschaltet, bis du ihn selbst einschaltest. Bitte nur nach der Anleitung des Düngers dosieren.
- **Winterfest-Assistent:** Unter Anlage › Winterfest führt eine Prüfliste mit zehn Schritten durch das Entleeren (Hahn, Pumpe, Entleerventile, Filter, Tropfschläuche, Regner, Zisterne, Sensoren, Winterpause). Der Stand wird gespeichert und gilt je Jahr; Schritte lassen sich als „trifft nicht zu“ markieren.
- Neuer Befehl `garten_winterfest`. `garten_opts` kennt jetzt `duenger`.

### Geändert
- Auf schmalen Bildschirmen zeigt das Statusband nur den Zustand, die laufenden Zonen und eine Sperre. Der Knopf „Wandtablet“ und der Hinweistext entfallen dort.
- Im Wandtablet stehen nur noch Szene, Wetterkarte und Statusband auf hellem Himmel. Hinweise, Chips, Jahreszeiten und Zonenliste entfallen dort.
- Auf dem Handy bleibt im Wandtablet der Knopf „Zurück“ sichtbar.
- Objekte ohne Zone zeigen ihre Infokarte jetzt ebenfalls über der Szene statt unter der Karte. Im Wandtablet erscheint keine Karte.
- Ein Tipp nach dem Verschieben öffnet keine Zonenkarte aus Versehen.
- Im Wandtablet gibt es keine Bedienknöpfe für Drehen und Zoom.
- Auf dem Handy zeigt das Statusband jetzt zwei Angaben, damit die Zisterne Platz hat.
- **Unterreiter:** Anlage umfasst Zonen und Von Hand (bisher Jetzt), Verlauf umfasst Verlauf und Abrechnung, Einstellungen umfasst Prüfliste, Testlabor und Garten (alt). Ein gespeicherter alter Reiter öffnet den passenden neuen.
- Texte und Hilfe verweisen auf die neuen Namen. Der Hinweis unten zeigt „Beta (0.29)“.
- Zonen erscheinen als Karten wie in der Zonenliste der Karte. Die Zeitplan-Karten haben links einen farbigen Rand nach dem Zustand, und die gewählten Wochentage sind gold markiert.
- Die Karte „Anlage“ (Pumpe, Wassermelder, Wasserpreis, Licht, Winterpause, Meldungen, Filter) steht jetzt unter Anlage › Zonen statt im Zeitplan.
- Im Zeitplan stehen die Zonen zuerst, Wetter-Check und Faktor folgen darunter.
- **Von Hand:** Die Zonen-Karten zeigen den Ring wie auf der Karte, den Zustand in Worten, einen farbigen Rand nach dem Zustand und einen breiteren Fortschrittsbalken.
- **Prüfliste:** Jeder Schritt ist eine Karte mit Nummer im Ring. Erledigte Schritte bekommen einen grünen Haken, Fehler ein rotes Ausrufezeichen, offene Schritte bleiben grau.
- **Testlabor:** Das Ergebnis zeigt je Zone einen Ring, grün mit Haken für „würde wässern“ und gelb mit ❚❚ für „würde ausfallen“.
- **Abrechnung und Verlauf:** Die Zeilen stehen auf hellen Karten wie die übrigen Seiten.
- In der Zonenkarte und in der Infokarte eines Beets oder Gewächshauses gibt es den Knopf „Verlegen“.
- Speichern mit „Fertig“ dürfen nur Admins. Den Beispielgarten kannst du nur ansehen.
- Bauen hat jetzt die Unterreiter Baukasten, Stückliste und Leitungspass.
- Oberirdische Leitungen werden in der Szene jetzt richtig als oberirdisch gezeichnet (vorher immer als unterirdisch).
- Der Rechner schätzt nach Hazen-Williams für PE-Rohr. Höhenunterschiede sind nicht eingerechnet.
- Die Fehlersuche braucht einen Zähler oder Durchfluss-Sensor an der Zone. Ohne Sensor sind die Liter geschätzt, das steht dann auch dabei.
- „Regenwasser zuerst“ ist ab Werk aus und lässt sich nur mit Sensor und Ventil einschalten. Das Umschaltventil darf weder ein Zonen-Ventil noch die Pumpe sein.
- Für eine Gruppe gelten weiter die Max-Laufzeit je Zone, nur ein Lauf gleichzeitig und alle Sperren.
- Die Klima-Steuerung ist ab Werk aus und braucht einen Temperatur-Sensor.
- Nebel läuft nie bei Wassermelder, Umschaltfehler, Pause, Winterpause oder ohne Messwert. Neustart und Not-Aus schließen ihn.
- Das Nebelventil darf kein Zonen-Ventil, nicht die Pumpe und nicht das Umschaltventil sein.

Modul 10 bleibt Beta.

## [2026.12.2n86] - 2026-12-14

Sechsundachtzigste Vorabversion (next) nach Stabil 2026.12.1: Modul 10 (Garten & Bewässerung), Umbau Teile 9 bis 13 in einer Version. Sponsor-Prüfung am Server, Fotos und Anbaudaten im Pflanzenkatalog, die Karte als gezeichnete Szene wie im Konzept, Kopf im Hofkarten-Stil, Zonenliste, Ringe und Statusband. Die Bewässerung läuft unverändert weiter.

### Neu
- **Fotos im Pflanzenkatalog:** Auf Knopfdruck holt der Admin zu jeder der 55 Pflanzen ein Foto von Wikidata und Wikimedia Commons, ohne Anmeldung. Es werden nur frei lizenzierte Bilder genommen (gemeinfrei, CC0, CC BY, CC BY-SA). Autor, Lizenz und ein Link zur Commons-Seite stehen unter dem Foto. Wo kein Foto geladen ist, bleibt die Zeichnung.
- **Anbaudaten von Trefle:** Jeder Admin kann sein eigenes Trefle-Token eintragen (kostenlos auf trefle.io). Das Token wird vor dem Speichern geprüft, bleibt auf dem Server und wird nie an die Oberfläche geschickt. Danach lassen sich Zusatzwerte zu Licht, Nährstoffen, pH, Frost, Tagen bis zur Ernte und Reihenabstand laden. Sie stehen als „Weitere Daten (Trefle)“ auf der Pflanzenkarte, die Quelle ist englisch.
- **Datenquellen:** Neue Karte unten im Pflanzenkatalog (nur Admins) zum Laden, Anhalten und Löschen der Fotos und der Trefle-Daten. Das Laden geht eine Pflanze nach der anderen, schon Geladenes bleibt bei einem Abbruch erhalten.
- **Karte als gezeichnete Szene:** Der Garten erscheint in Schrägansicht statt als flacher Grundriss: Häuser mit Dach und Fenstern, Garage, Gewächshaus, Bäume mit Früchten, Beete und Hochbeete mit Pflanzen in den Farben der eingetragenen Sorten, Rasen, Wege, Teich, Zisterne, Regner, Zaun und Erdkante. Die Elemente drehen sich mit, tippen wählt sie aus.
- **Jahreszeiten:** Frühling, Sommer, Herbst und Winter ändern Farben, Baumkronen und Himmel. Im Winter liegt Schnee, die Bäume sind kahl und die Beete leer.
- **Zonenringe:** An jeder Zone sitzt eine Marke mit Ring: läuft (mit Restzeit), wartet, bereit oder Störung. Leitungen liegen auf dem Boden, unterirdische gestrichelt.
- **Zonenliste und Statusband:** Rechts stehen die Zonen als Karten mit Ring und Zustand, unten das Statusband („Alles in Ordnung“, „2 Zonen laufen“ oder „Störung“). Ein Tipp auf eine Zone wählt ihr Hauptelement.
- **Szene und Plan:** Oben schaltest du zwischen Szene und Plan um. Der Plan ist die bisherige Ansicht von oben, der Baukasten arbeitet weiter darin.
- **Kopf im Hofkarten-Stil:** Über den Reitern steht ein dunkler Kopf mit goldenem Rahmen, dem Namen, der Gartengröße und Chips mit dem aktuellen Zustand (läuft, wartet, Pause, Winterpause, Wasser heute).
- **Ringe mit echtem Fortschritt:** Die Ringe an den Zonen und in der Zonenliste zeigen bei laufender Zone, wie viel der Laufzeit noch übrig ist, dazu die Restzeit in der Mitte.
- **Wandtablet:** In der Szene steht eine Karte „Heute“ mit Sonnenauf- und -untergang, Wasser und gespartem Wasser heute und der laufenden Zone.
- **Szene wie im Konzept:** Die Schrägansicht wird mit derselben Zeichenbibliothek gezeichnet wie das Konzept: Haus mit Dach, Fenstern und Schornstein, Garage, Gewächshaus, Bäume mit Früchten und Blüten, Beete mit Reihen, Teich, Zaun, Wege, Leitungen unter und über der Erde, Technik und rund 120 Elementtypen in vier Jahreszeiten.
- **Zonenringe auf der Szene:** Die Ringe sitzen auf der Fläche der Zone, zeigen bei laufender Zone den Fortschritt und lassen sich antippen.
- **Ringe mit fünf Zuständen:** Läuft (Rest in Prozent), Geplant (nächster Start als Uhrzeit), Gesperrt (❚❚ bei Pause, Winterpause oder Wassermelder), Fehler (!) und Aus (–). Der nächste Start kommt aus dem Wochenplan der Zone, auch bei Sonnenauf- und -untergang.
- **Zonenliste wie im Konzept:** Ring, Name, Zustand in Worten („Heute 04:30“, „Läuft · noch 4 min“, „Pause bis 15:40“), die laufende Zone ist hervorgehoben.
- **Alles stopp und Pause 24 h** direkt unter der Zonenliste (nur für Admins). „Pause beenden“, solange eine Pause läuft.

### Geändert
- **Zusatz-Elemente nur für Sponsoren, jetzt auch am Server:** Neue Zusatz-Elemente werden beim Speichern des Gartens abgelehnt, wenn kein Sponsoring gilt, nicht mehr nur in der Oberfläche. Was schon im Garten steht, bleibt erhalten und lässt sich weiter bearbeiten, verschieben und löschen.
- Im Beispielgarten stehen Apfel- und Birnbaum jetzt als Obstbaum aus dem Grundangebot, damit er sich auch ohne Sponsoring übernehmen lässt.
- Der Reiter **Karte** steht jetzt ganz vorn und ist der Standard. Danach folgen Anbau, Jetzt, Zonen, Zeitplan, Abrechnung, Hilfe, Prüfliste, Testlabor und der alte Reiter „Garten (alt)“. Es wurde nichts entfernt.
- Der Server zeichnet die Szene (neuer Befehl `garten2_szene`). Die Oberfläche merkt sich das Bild, bis sich der Garten oder die Jahreszeit ändert. Ist der Server nicht erreichbar, erscheint die bisherige einfache Ansicht.
- Das Statusband zeigt „Alles in Ordnung“ oder die Störung, laufende Zonen, Regen der letzten 24 Stunden, Wasser heute und rechts in Gelb die aktuelle Sperre.

Modul 10 bleibt Beta.

## [2026.12.2n85] - 2026-12-14

Fünfundachtzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 8, der Anbau. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · Pflanzenkatalog:** 55 Pflanzen mit 164 Sorten in vier Gruppen (Gemüse 30, Kräuter 8, Beeren und Obst 8, Obstbäume 9). Zu jeder Pflanze gibt es Zeiten zum Säen, Pflanzen und Ernten, Wasserbedarf, Nährstoffbedarf, Licht, Pflanzabstand, Pflegehinweise und einen Erntehinweis. Die Werte sind eine eigene Zusammenstellung nach allgemein üblichen Anbauangaben für Mitteleuropa und gelten als Richtwerte.
- **Das wächst hier:** Im Baukasten trägst du an Beeten, Hochbeeten, Gewächshäusern und Bäumen ein, was dort wächst: Pflanze, Sorte (frei wählbar, die Liste der Sorten ist nur ein Vorschlag, also auch eigene Sorten), Menge und Datum der Aussaat. Bis zu 20 Einträge je Element, volle Prüfung beim Speichern. Beim Kopieren eines Elements werden die Einträge mitkopiert.
- **Reiter Anbau:** „Mein Anbau“ zeigt jeden Eintrag als Karte mit Zeichnung, Sorte, Ort und Zone, Kalender mit dem aktuellen Monat, Wasserbedarf, Pflege, Bewässerung (mit dem Zustand der Zone) und Ernte. Die Karten sind nach „Ernte jetzt“, „Jetzt säen oder pflanzen“, „Wächst“ und „Ruhezeit“ sortiert. Der „Pflanzenkatalog“ lässt sich nach Gruppe filtern.
- **Karte:** Beim Antippen eines Elements steht, was dort wächst.
- Die Zeichnungen sind vorerst Vektorgrafiken als Platzhalter, echte Fotos folgen.

### Geändert
- Elemente haben ein neues Feld `pflanzen`. Ältere Gärten ohne das Feld bleiben gültig. `garten2_get` liefert zusätzlich `pflanzen` und `pflanzen_meta`. Modul 10 bleibt Beta.

## [2026.12.2n84] - 2026-12-14

Vierundachtzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 7, Feinschliff. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · Legende:** Unter der Karte erklärt eine Zeile die Zeichen: Ring = Zone, gestrichelt = unter der Erde, durchgezogen = oberirdisch, pulsierend = läuft gerade.
- **Tastatur:** Elemente, Leitungen und Leitungspunkte der Karte sind mit der Tabulatortaste erreichbar und lassen sich mit Eingabe oder Leertaste auswählen. Der Fokus ist deutlich sichtbar.
- **Hilfe:** Neue Abschnitte „Neue Karte und Baukasten“ und „Neue Steuerung“ im Reiter Hilfe, der Beta-Hinweis nennt die Karte.

### Geändert
- Die bisherigen Befehle, Reiter und der alte Gartenplan bleiben vorerst bestehen, weil die neue Steuerung standardmäßig aus ist. Sie werden erst entfernt, wenn die neue Steuerung getestet ist. Zusatz-Elemente für Sponsoren sind bisher nur in der Oberfläche gesperrt. Modul 10 bleibt Beta.

## [2026.12.2n83] - 2026-12-14

Dreiundachtzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 6, die neue Steuerung. Sie ist standardmäßig aus, die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · Neue Steuerung (Schalter, standardmäßig aus):** Auf der Karte gibt es für Admins den Bereich „Neue Steuerung“. Eingeschaltet lassen sich Zonen direkt von der Karte wässern, stoppen und testen. Die Befehle laufen über die bewährte bisherige Steuerung, damit gelten weiter alle Schutzfunktionen (Höchstdauer, Wetter-Check, Wassermelder, Pumpe, Leck-Erkennung, Zeitplan).
- **Zonen übernehmen:** Ein Knopf legt für jede bisherige Zone eine Zone im neuen Garten an (Name und Ventil). Die bisherigen Zonen werden dabei nur gelesen und bleiben unverändert. Zonen ohne gültiges Ventil, doppelte Ventile und mehr als 12 Zonen werden übersprungen, die Meldung nennt die Zahl. Der neue Garten wird dabei wie immer automatisch gesichert (`garten2_uebernehmen`).
- **Einschalten mit Prüfung:** Die neue Steuerung lässt sich nur einschalten, wenn mindestens eine Zone ein Ventil hat, das die bisherige Steuerung kennt (`garten2_steuerung`). Der Schalter ändert sich nur über diesen Befehl, nicht über das Speichern des Gartens.
- **Not-Aus:** Ein Knopf schließt alle offenen Ventile, leert die Warteschlange und schaltet die Pumpe aus (`garten2_notaus`). Er geht auch bei ausgeschalteter neuer Steuerung, solange eine Zone läuft.

### Geändert
- Zeitplan, Reiter „Jetzt“ und „Zonen“ laufen unverändert weiter. Die Berechnung von Druck und Durchfluss aus den Leitungen kommt später. Modul 10 bleibt Beta.

## [2026.12.2n82] - 2026-12-14

Zweiundachtzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 5, Verlegen in der Großansicht. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · Großansicht:** Im Baukasten zeigt „Großansicht“ die Karte vollflächig. Der Zoom geht von ×1 bis ×8, mit Pfeilen wird der Ausschnitt verschoben. Taps auf die Karte setzen Elemente und Leitungspunkte auch im Zoom auf den richtigen Punkt.
- **Leitungspunkte verlegen:** Bei einer gewählten Leitung sind die Punkte als Griffe sichtbar. Ein Punkt wird angetippt und mit den Pfeilen verschoben (10 cm oder 1 m), ein Punkt lässt sich einfügen (in der Mitte des Stücks) oder löschen (mindestens 2 bleiben). Die Anschlüsse am Anfang und Ende werden dabei neu bestimmt.

### Geändert
- Auch das Verlegen schaltet nichts. Der bisherige Gartenplan und die Zonen-Steuerung laufen unverändert weiter. Modul 10 bleibt Beta.

## [2026.12.2n81] - 2026-12-14

Einundachtzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 4, die Leitungen. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · Leitungen zeichnen:** Im Baukasten gibt es „Leitung zeichnen“. Mit Tipps auf die Karte werden die Punkte gesetzt (bis zu 50, auf dem 10-cm-Raster), „Punkt zurück“ nimmt den letzten weg, „Fertig“ legt die Leitung an. Die Länge wird in Metern angezeigt.
- **Eigenschaften:** Art (Hauptleitung, Zonenleitung, Abzweig), Verlegung (unter der Erde oder oberirdisch), Material (PE 32, PE 25, Tropfschlauch, Gartenschlauch), Tiefe (20 bis 80 cm) und Zone. Die Art setzt sinnvolle Vorgaben für die übrigen Werte.
- **Anschlüsse:** Liegt der Anfang oder das Ende in einem Element mit Wasseranschluss (zum Beispiel Regentonne oder Gewächshaus), merkt sich die Leitung dieses Element.
- **Ändern:** Eine Leitung antippen, dann Eigenschaften ändern, die Richtung umkehren oder löschen. Rückgängig und Speichern wie bei den Elementen, mit voller Prüfung.

### Geändert
- Auch die Leitungen schalten nichts. Der bisherige Gartenplan und die Zonen-Steuerung laufen unverändert weiter. Modul 10 bleibt Beta.

## [2026.12.2n80] - 2026-12-14

Achtzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 3, der Baukasten. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · Baukasten:** Auf der Karte gibt es für Admins den Knopf „Bearbeiten“. Elemente aus dem Katalog (fünf Gruppen) werden gewählt und mit einem Tipp auf die Karte gesetzt, auf dem 10-cm-Raster. Ein gewähltes Element lässt sich mit Pfeiltasten verschieben, in 15-Grad-Schritten drehen, in Breite und Tiefe ändern, benennen, einer Zone zuordnen, kopieren und löschen. Der Schritt ist 10 cm oder 1 m.
- **Zonen:** Zonen anlegen, umbenennen, löschen und mit einem Ventil (Schalter, Ventil oder Eingabe-Schalter) verbinden. Wird eine Zone gelöscht, verlieren ihre Elemente nur die Zuordnung.
- **Rückgängig, Speichern, Abbrechen:** Änderungen gelten erst nach „Speichern“ (volle Prüfung wie bei `garten2_set`). Abbrechen fragt nach, wenn etwas geändert wurde.
- Zusatz-Elemente sind Sponsoren vorbehalten und für alle anderen gesperrt.

### Geändert
- Der Baukasten schaltet nichts. Leitungen werden in einem späteren Build gezeichnet. Der bisherige Gartenplan und die Zonen-Steuerung laufen unverändert weiter. Modul 10 bleibt Beta.

## [2026.12.2n79] - 2026-12-14

Neunundsiebzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 2, die neue Karte. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · neue Karte:** Der neue Reiter „Karte“ zeigt den Garten aus dem neuen Datenmodell als Plan: Flächen, Gebäude, Pflanzen, Technik und Leitungen (unterirdisch gestrichelt). Jede Zone hat eine Farbe und einen Ring um ihre Elemente, eine laufende Zone pulsiert. Die Zonenliste darunter zeigt, ob eine Zone läuft, wartet, bereit oder nicht erreichbar ist. Ein Tipp auf ein Element zeigt Name, Typ, Maße, Drehung und Zone.
- **Jahreszeiten:** Die Karte färbt sich nach Frühling, Sommer, Herbst oder Winter. „Auto“ nimmt die aktuelle Jahreszeit, die Auswahl gilt nur für diese Ansicht und wird nicht gespeichert.
- **Wandtablet-Ansicht:** Ein Knopf zeigt die Karte vollflächig mit größerer Schrift.
- **Beispielgarten:** Ist der neue Garten noch leer, zeigt die Karte einen Beispielgarten. Admins können ihn mit einem Tipp als Startpunkt übernehmen (`garten2_set`, mit voller Prüfung). `garten2_get` liefert dafür das Feld `demo`.

### Geändert
- Die Karte zeigt nur an und schaltet nichts. Der bisherige Gartenplan und die Zonen-Steuerung laufen unverändert weiter. Modul 10 bleibt Beta.

## [2026.12.2n78] - 2026-12-14

Achtundsiebzigste next-Version: Modul 10 (Garten & Bewässerung), Umbau Teil 1, das Fundament. Die Bewässerung läuft unverändert weiter.

### Neu
- **Modul 10 · neues Datenmodell (Version 2):** Das Paket `garten2` beschreibt den Garten als Liste von Elementen, Leitungen und Zonen auf einem 10-cm-Raster. Der Katalog hat 120 Elemente in fünf Gruppen (Gebäude 14, Beete und Pflanzen 38, Wasser und Technik 34, Ausstattung 24, Wege und Boden 10); jedes trägt Maße, Wasseranschluss und die Kennzeichnung Grundangebot oder Zusatz.
- **Prüfung aller Eingaben:** Zahlen im erlaubten Bereich, Typ aus dem Katalog, Element ganz im Grundstück, Drehung in 15-Grad-Schritten, Leitungen mit 2 bis 50 Punkten und vorhandenen Anschlüssen, Ventile nur als Schalter oder Ventil, doppelte Kennungen und zu viele Einträge werden abgelehnt. Gespeicherte Daten werden nachsichtig gelesen: Kaputtes fällt weg, der Rest bleibt.
- **Eigener Speicher mit Sicherung:** Der neue Garten liegt in einer eigenen Datei mit der bewährten automatischen Sicherung. Die Befehle `garten2_get` (mit Katalog) und `garten2_set` (nur für Administratoren, nur mit gültigen Daten) sind neu. Der neue Garten schaltet nichts.

### Geändert
- **Modul 0:** Die Garten-Ebene im Grundriss („Garten-Zonen“, „Zonen“) entfällt, ebenso ihr Zeichencode. Das Geschoss „Grundstück“ bleibt. Der bisherige Gartenplan in Modul 10 läuft bis zur neuen Karte (Build 15) wie bisher.

## [2026.12.2n77] - 2026-12-14

Siebenundsiebzigste next-Version: Feinschliff an der Eigenen Prognose in Modul 16.

### Geändert
- **Modul 16:** Die Leertexte („Noch keine Prognose da“) in der Seite, im Tablet-Modus und in den Labs nennen jetzt auch die „Eigene Prognose“ als Quelle, nicht nur Forecast.Solar. Der Versionsverlauf von Modul 16 (Plakette im Kopf) zeigt die neue Quelle als Version 1.1

## [2026.12.2n76] - 2026-12-14

Sechsundsiebzigste next-Version: Modul 16 kann die Solar-Prognose auf Wunsch selbst rechnen.

### Neu
- **Modul 16 · Eigene Prognose:** Neue Quelle in den Einstellungen, neben „Automatisch“ und „Eigener Sensor“. Das Wetter (Strahlung und Temperatur, drei Tage voraus) kommt von Open-Meteo.com, ohne Konto und ohne Schlüssel, Abruf höchstens alle 30 Minuten; gerechnet wird in Home Assistant. Du legst bis zu 8 Anlagen an, jede mit Name, Verlusten (Vorgabe 14 %) und optional einer Wechselrichter-Grenze (z. B. 800 W beim Balkonkraftwerk). Eine Anlage besteht aus bis zu 6 Flächen mit eigener Leistung, Neigung und Ausrichtung, z. B. Süd + West am selben Wechselrichter; die Grenze gilt für die Summe aller Flächen. Standort wie in Home Assistant oder eigener Standort. Banner, Kacheln, Korrektur, Sensoren, „Beste Zeit“ und Modul 10 arbeiten mit der eigenen Prognose wie mit Forecast.Solar
- **Modul 16 · Verschattung lernen (optional, mit Ertragssensor):** Jede Stunde wird mit dem echten Ertrag verglichen, sortiert nach dem Stand der Sonne. So lernt die Prognose, bei welcher Richtung und Höhe zum Beispiel ein Baum Schatten wirft. Der allgemeine Fehler („immer 10 % zu optimistisch“) wird herausgerechnet, den lernt weiterhin die Korrektur. Es dauert Wochen bis Monate, bis die Karte voll ist. Schalter und Lernstand stehen unter der Quelle
- Die Wetterdaten stehen unter CC BY 4.0, der Reiter nennt die Quelle. Open-Meteo ist kostenlos nur für nicht-kommerzielle Nutzung; jede Installation ruft selbst ab

## [2026.12.2n75] - 2026-12-13

Fünfundsiebzigste next-Version: Die drei Korrekturen aus dem Hotfix 2026.12.1.10 (Solar-Prognose, Gerätestrom-Preis, Tarif-Vergleich) gelten jetzt auch hier.

### Behoben
- **Modul 16 · mehrere Anlagen:** Zwei Forecast.Solar-Einträge (zwei Balkonkraftwerke) zählten nur dann beide, wenn beide im Energie-Dashboard unter „Solar“ standen. Stand dort nur einer, zeigte Modul 16 nur dessen Wert (z. B. 0,3 statt etwa 0,7 kWh). Jetzt zählen weitere Anlagen desselben Dienstes mit. Anlagen anderer Dienste (z. B. Solcast) bleiben draußen, weil sie dasselbe Dach doppelt zählen könnten. Wer die Anlagen von Hand wählt, behält seine Auswahl
- **Modul 4 · Gerätestrom mit dynamischem Preis:** Die Kosten je Gerät und die Ersparnis wurden mit dem Festpreis aus den Haus-Werten gerechnet, auch wenn in Modul 14 ein dynamischer Tarif (Tibber oder Preis-Sensor, z. B. Octopus in Viertelstunden) läuft. Jetzt gilt: ein in den Haus-Werten gewählter Preis-Sensor, sonst der aktuelle Preis aus Modul 14, sonst der Festpreis. Fehlt der Preis für eine Viertelstunde, gilt für sie der Festpreis. Auch der Speicher-Mischpreis, der Coach und der Wächter nutzen jetzt diesen Preis. Bereits gespeicherte Tageswerte bleiben unverändert
- **Modul 14 · „Lohnt sich dein Tarif?“:** Ohne eigenen Vergleichspreis wurde gegen den Standardwert aus den Haus-Werten gerechnet, und schon am ersten Tag standen „Mehrkosten“ da. Jetzt erscheint das Ergebnis erst, wenn ein eigener Vergleichspreis eingetragen ist und mindestens 7 Tage Daten vorliegen. Davor zeigt die Karte „Tag x von 7“ und einen Hinweis. Die Kachel „Gespart im Monat“ und der Sensor „Ersparnis Monat“ bleiben bis dahin leer

## [2026.12.2n74] - 2026-12-13

Vierundsiebzigste next-Version: Die Cockpit-Kachel öffnet auch ohne Dock-Eintrag.

### Behoben
- **Tablet-Modus:** Wenn nur „Kachel auf der Startseite“ an war und „Im Dock“ aus, öffnete die Kachel „Max-Cockpit“ nichts und der Start erschien wieder. Die Cockpit-Seite öffnet jetzt über jeden der Wege (Dock, Kachel, Kopfzeile).

## [2026.12.2n73] - 2026-12-13

Dreiundsiebzigste next-Version: Das Max-Cockpit im Tablet-Modus passt ohne Scrollen auf den Bildschirm.

### Geändert
- **Tablet-Modus:** Das Cockpit hat drei Reiter in der Kopfzeile, wie die anderen Module: „Jetzt“ (Woche voraus, Haus-Autopilot, Wächter), „Heizung & Klima“ (Heizplan-Assistent, Wohnklima-Zeugnis, Heizkosten) und „Rechner & Beta“ (Was wäre, wenn …, Beta-Kanal). Hochkant stehen die Karten untereinander. Die Karte „Wo erscheint das Cockpit?“ gibt es im Tablet nur noch im Tablet-Menü unter Anzeige.

## [2026.12.2n72] - 2026-12-13

Zweiundsiebzigste next-Version: Der Cockpit-Knopf im Tablet-Modus funktioniert.

### Behoben
- **Tablet-Modus:** Der Knopf „Cockpit“ reagierte nicht, weil die Lounge im Tablet-Modus nie angezeigt wird. Das Cockpit öffnet jetzt als eigene Seite im Tablet. Das Symbol ist eine Krone statt einer Tür.

### Neu
- **Tablet-Modus › Anzeige:** Für Sponsor Max gibt es die Karte „Max-Cockpit“ mit den Schaltern „Im Dock“ und „Kachel auf der Startseite“ (pro Gerät).

## [2026.12.2n71] - 2026-12-13

Einundsiebzigste next-Version nach Stabil 2026.12.1: Die Rätselketten führen durch das Haus, das Max-Cockpit lässt sich an mehr Plätzen zeigen und die Lounge ist aufgeräumt.

### Neu – Rätselketten
- **Fundstücke:** Die Karte nennt nur den Ort („Such in Neu für dich“). Der Text liegt als Fundstück dort und erscheint nur, wenn die Kette gerade bei diesem Ort steht und der Teil frei ist. Neuer Abruf `fenster_heizung/raetsel_fund`; Lösungen bleiben im Backend.
- **Logbuch:** Orte sind Neu für dich, Support, Abzeichen & Aussehen, Meine Bilder und Extras. Teil 2 beginnt im Support: Dort schreibst du das Wort aus Teil 1 in ein Feld, erst dann antwortet der Support mit dem Vers. Teil 3 gibt es in einer kühlen und einer warmen Fassung (eines der beiden Wörter genügt); je nach Weg endet das Logbuch mit einem anderen Schlusssatz. Ein begonnener Stand läuft mit den alten Wörtern weiter.
- **Schatzkarte:** Jeden Samstag um 8 Uhr entsteht eine neue Karte mit neuen Wörtern (Unfertiges beginnt von vorn, Gelöstes bleibt gelöst). Es erscheinen nur Wege, die zum Haus passen: Sonne (mit PV-Daten), Wärme (immer), Auto (mit Wallbox). Die Wörter liegen in Energie-Übersicht, Fenster & Heizung und Elektroauto & Wallbox; im Grundriss stehen die Anfangsbuchstaben deiner Funde. Ist ein Weg zu Ende, lege in der Vitrine ganz nach vorn zuerst „Karte gezeichnet“, dann „Dein Zweig“ und tippe auf der Seite „Aussehen“ auf „Reihenfolge prüfen“. Der Schatz zeigt sich frühestens am Sonntag um 20 Uhr. Ein alter Stand ohne Wochenangabe braucht beides nicht.
- **Die Lange Reise:** Sie läuft vom 1. Dezember, 8 Uhr, sieben Tage lang, jeden Tag ein Teil (der siebte bis 24 Uhr). Orte: Start, Konto, Extras, Erfolge, Meine Bilder, Mitreden, Start. Tag 3: In Extras flackert ein Stern in drei Teilen. Tag 5: Im Poster steht ein verstecktes Zeichen. Tag 7: Du tippst sieben Sterne in der Reihenfolge deiner Tage an. Außerhalb der Woche ruht die Reise, ein unfertiger Stand bleibt bis zum nächsten Jahr. Im Entwickler-Modus startet ein Test-Knopf die Reise sofort.

### Neu – Max-Cockpit
- **Wo erscheint das Cockpit?** Neue Karte auf der Cockpit-Seite mit Schaltern für den Reiter in der Modulleiste (wie bisher), eine **Kachel auf der Startseite**, einen Punkt im **Tablet-Dock** (nach „Start“, nimmt einen der vier Modulplätze, das letzte Modul rutscht nach „Mehr“) und den **Knopf „Max“ im Kopf**, der direkt das Cockpit öffnet. Alles gilt je Gerät, ist standardmäßig aus und nur für Sponsor Max und den Entwickler-Zugang sichtbar.
- **Zusammenfassung:** Ein Satz aus offenen Vorschlägen, Wächter und Version („2 Vorschläge warten · Wächter an · Beta …“) oben in der Karte und in der Kachel. Die Kachel ist immer zu sehen.

### Geändert
- Der Schalter „Lounge wie bisher“ (Layout-Feld `lgnew`) und die Abfrage `_lgV2` sind entfernt. Die Lounge mit Seiten war schon die einzige Ansicht; ein gespeichertes `lgnew` wird ignoriert.

### Hinweis
- Nicht umgesetzt: Ziehen des Cockpit-Reiters unter „Anpassen“; die Position wählst du weiter per Auswahl.

## [2026.12.2n70] - 2026-12-12

Siebzigste next-Version nach Stabil 2026.12.1: Modul 9 (Wetter) bekommt eine Karte „Mond“ für Nachtwache.

### Neu
- **Wetter › Mond:** Neue Karte unter den Warnkacheln mit Mondphase und Tagen bis Vollmond. Nachts bei zunehmendem Mond zeigt sie zusätzlich die drei Ziffern von Spur B, sonst „Der Mond schweigt.“ mit dem nächsten Fenster. Sie erscheint nur, wenn „Geheimes & Rätsel“ an ist und der Mond in der Lounge angetippt wurde, und verschwindet, sobald Nachtwache gelöst ist.
- Es gelten dieselben Regeln wie im Protokoll (Diagnose): frühestens 6 Stunden nach dem Mond-Antippen, nur 22–5 Uhr, nur bei zunehmendem Mond. Die Ziffern sind dieselben.

### Hinweis
- Neuer Abruf `fenster_heizung/raetsel_mond`. Ohne gestartete Nachtwache liefert er nur „aus“, Ziffern gibt es nur im Fenster.

## [2026.12.2n69] - 2026-12-12

Neunundsechzigste next-Version nach Stabil 2026.12.1: Die Lounge bekommt auf der Erfolge-Seite einen Bereich „Rätsel“ mit Weg, Eingabefeldern und Zeiten.

### Neu
- **Lounge · Rätsel-Bereich:** Über der Liste „Geheimes“ zeigt eine Karte, wo du bei Nachtwache stehst („Teil x von 6“), mit dem Weg (Mond, Spur A, Spur B, Siegel, Schlüssel, Code) und einem Zeit-Feld (nächster Versuch, Spur A, Spur B, Siegel, Hinweis). Sie erscheint erst, wenn der Mond angetippt wurde und „Geheimes & Rätsel“ an ist.
- **Eingabe direkt in der Karte:** Siegel (3 Felder), Schlüssel (1 Feld) und Code (6 Felder) lassen sich dort eingeben. Die Felder sind immer leer, die Karte zeigt nie Ziffern. Konto › Siegel und der Mond auf der Startseite funktionieren weiter.
- **Logbuch, Schatzkarte und Die Lange Reise:** Sobald sie freigeschaltet sind, erscheinen sie im selben Bereich mit Fortschritt, Hinweistext, Eingabe und Hinweis-Knopf. Gelöste Ketten werden zu einer Zeile.
- Rechner und Handy.

### Hinweis
- Es ändert sich nichts an den Rätseln selbst: gleiche Zeiten, Sperren und Lösungen. Das Backend liefert der Karte nur den Stand und die Zeiten.

## [2026.12.2n68] - 2026-12-12

Achtundsechzigste next-Version nach Stabil 2026.12.1: Die Rangliste prüft den Sponsor-Nachweis jetzt auf dem Server (Statistik-Worker ab Build 28).

### Neu
- **Lounge · Rangliste: Sponsor-Nachweis wird geprüft:** Die Stufe wird nicht mehr gemeldet, sondern vom Server geprüft. Dazu sendet die Integration mit deiner Zustimmung deinen Sponsor-Schlüssel und/oder das GitHub-Token (nur Lesen). Der Server speichert beides nicht, sondern nur die Nummer und das Ergebnis. Ein Nachweis gilt für eine Installation; ein Wechsel ist höchstens alle 7 Tage möglich.
- **Lounge · Rangliste: Hinweise:** Die Karte sagt klar, wenn der Schlüssel abgelaufen, gesperrt oder ungültig ist, wenn er auf einer anderen Installation benutzt wird oder wenn die GitHub-Anmeldung erneuert werden muss. Wer vor dieser Version mitgemacht hat, muss „Nachweis erlauben“ einmal bestätigen.
- „Das wird gesendet“ nennt den Nachweis und zeigt ihn nur gekürzt.

### Hinweis
- Voraussetzung ist der Statistik-Worker ab Build 28. Ohne bestätigten Nachweis erscheint niemand in der Liste.

## [2026.12.2n67] - 2026-12-12

Siebenundsechzigste next-Version nach Stabil 2026.12.1: Die Rangliste der Erfolge bekommt Aufsteiger des Monats, Abstand und Pfeil.

### Neu
- **Lounge · Rangliste: Aufsteiger des Monats:** Über der Liste gibt es einen Umschalter „Gesamt“ und „Aufsteiger des Monats“. Gewertet werden die Punkte der letzten vier bis fünf Wochen; wer neu dabei ist, zählt ab seiner ersten Meldung und kann so auch oben landen. Braucht den Statistik-Worker ab Build 27, ohne ihn bleibt der Umschalter weg.
- **Lounge · Rangliste: Abstand und Pfeil:** Unter deinem Namen steht, wie viele Punkte bis zum nächsten Platz fehlen, mit Balken. Ein Pfeil zeigt, ob du seit der Vorwoche aufgestiegen (▲) oder abgerutscht (▼) bist.
- **Lounge · Rangliste: leere Liste:** Solange noch kein Sponsor in der Liste steht, zeigt die Karte ein leeres Podest und „Noch keine Sponsoren in der Liste“ statt einer leeren Stelle.

## [2026.12.2n66] - 2026-12-12

Sechsundsechzigste next-Version nach Stabil 2026.12.1: Die Rangliste der Erfolge erscheint auch in der Rechner-Ansicht.

### Behoben
- **Lounge · Rangliste in der Rechner-Ansicht:** Die Karte „Rangliste der Sponsoren“ stand nur in der Handy-Ansicht der Erfolge und fehlte am Rechner und Tablet. Sie steht jetzt unter Rang, Challenge und „Zuletzt erreicht“.
- **Lounge · Rangliste ohne Backend:** Antwortet das Backend nicht, zeigt die Karte jetzt einen Hinweis mit „Noch einmal versuchen“, statt sich still auszublenden.

## [2026.12.2n65] - 2026-12-12

Fünfundsechzigste next-Version nach Stabil 2026.12.1: Freiwillige Rangliste der Erfolge in der Lounge.

### Neu
- **Lounge · Rangliste der Erfolge (freiwillig):** Unter „Erfolge“ gibt es eine Karte mit den zehn besten Sponsoren. Mitmachen geht nur mit deiner ausdrücklichen Zustimmung und einem Spitznamen (leer = automatischer Name). Gesendet werden Spitzname, erreichte Stufen je Erfolg, die Anzahl geheimer Erfolge je Wertung (nicht welche), Startdatum, Version, Sponsor-Stufe und ein Zufallscode nur für die Rangliste – nie Strom-, Heiz- oder Zählerwerte, Räume, Geräte oder Standort. Gesendet wird höchstens alle sechs Stunden. „Das wird gesendet“ zeigt die Daten mit deinem Beispiel, „Austreten und löschen“ entfernt den Eintrag auf dem Server und hier. Nur Administratoren. Gegenstück ist der Statistik-Worker ab Build 25.

## [2026.12.2n64] - 2026-12-12

Vierundsechzigste next-Version nach Stabil 2026.12.1: Die Versions-Statistik meldet die Sponsor-Stufe, das Dashboard zählt Sponsoren.

### Neu
- **Versions-Statistik · Sponsor-Stufe (Schema 4):** Die anonyme Meldung enthält ein Feld mehr: `tier` mit genau einem der drei Wörter `none`, `sponsor` oder `max`. Kein Name, kein Schlüssel, kein GitHub-Konto. Tagesschlüssel aus dem Adventskalender und der Entwickler-Zugang zählen nicht mit. Der Dialog „Gesendete Daten“ und die Datenschutz-Erklärung zeigen das Feld.
- **Statistik-Worker Build 20 · Sponsor-Zahlen:** Im Reiter Versionen stehen jetzt die Anzahl der Sponsor- und Sponsor-Max-Installationen (mit Zugängen und Abgängen der Woche), der Sponsor-Anteil, wie viele Sponsor-Max die next-Version nutzen, die Stufen-Balken inklusive „noch keine Angabe“ und ein 12-Wochen-Verlauf mit CSV-Export. Nur Zahlen, nie eine Kennung. Vor dem Veröffentlichen einmal `migrate-build20.sql` ausführen.

## [2026.12.2n63] - 2026-12-12

Dreiundsechzigste next-Version nach Stabil 2026.12.1: Kilometerstand je Ladung auch in der Liste „Ladungen“.

### Neu
- **Modul 8 · Kilometerstand in „Ladungen“:** In der Liste „Ladungen“ steht der Kilometerstand jetzt auch unter dem Fahrzeug, neben Karte und Notiz. Ladungen von vor 2026.12.2n62 haben keinen Stand, er kommt ab der nächsten Ladung dazu.

## [2026.12.2n62] - 2026-12-12

Zweiundsechzigste next-Version nach Stabil 2026.12.1: Kilometerstand je Ladung, Hinweis bei Kilometer-Sprung.

### Neu
- **Modul 8 · Kilometerstand je Ladung:** Hat das Fahrzeug einen Kilometer-Sensor, speichert jede Ladung den ersten und den letzten Stand (auch wenn das Auto erst nach dem Laden aufwacht). In „Letzte Ladevorgänge“ steht der Stand neben Datum und Dauer. So fällt ein Sprung im Sensor auf, den die Kilometerzählung wegen mehr als 1500 km am Tag verwirft; die Stände lassen sich außerdem für „Kilometerstände nachtragen“ nutzen. Ohne Kilometer-Sensor ändert sich nichts.
- **Modul 8 · Hinweis bei Kilometer-Sprung:** Springt der Kilometer-Sensor um mehr als 1500 km am Tag, wird das weiterhin nicht gezählt, aber die Statistik sagt es jetzt: „Der Kilometerstand sprang am … von … auf … km“ (60 Tage lang oder bis die Stände nachgetragen sind). Bisher fehlten die Kilometer einfach.
- **Modul 8 · Kilometerstände nachtragen:** Der Dialog hat die Schaltfläche „Stände aus den Ladungen einfügen“ (letzter Stand je Ladetag der letzten 20 Tage).

## [2026.12.2n61] - 2026-12-11

Einundsechzigste next-Version nach Stabil 2026.12.1: Alle Tankvorgänge und Ladungen in Modul 20 auf einen Blick.

### Neu
- **Modul 20 · Alle Einträge (Fahrtkosten):** Im Register Fahrtkosten öffnet „Alle Einträge anzeigen“ unter „Letzte Einträge“ die vollständige Liste – bisher waren nur die letzten 8 zu sehen. Filter nach Fahrzeug, Art (Start: Tanken) und Jahr, Gruppen je Monat mit Zwischensumme, oben Summen mit Betrag, Getankt, Ø Preis je Liter und Ø Verbrauch. Jede Volltankung zeigt den Verbrauch seit der letzten Volltankung.
- **Modul 20 · Eintrag bearbeiten:** Tankvorgänge, Ladungen unterwegs, Kilometerstände und Fixkosten lassen sich über den Stift nachträglich ändern oder mit Rückfrage löschen (nur Administratoren). Ladungen aus Modul 8 bleiben in Modul 8.

## [2026.12.2n60] - 2026-12-11

Sechzigste next-Version nach Stabil 2026.12.1: Laden unterwegs mit Kilometerstand und Ändern, Statistik in Modul 8 anpassbar.

### Neu
- **Modul 8 · Statistik anpassen:** Im Register Statistik gibt es jetzt „Anpassen“ wie in Modul 4. Kennzahlen, Kilometer & Verbrauch, Geladen je Tag, Ladungen, Fahrzeuge & Karten und Ladung unterwegs lassen sich am Griff verschieben und mit dem Auge ausblenden. „Zurücksetzen“ stellt die Reihenfolge wieder her. Die Anordnung gilt für alle Nutzer.
- **Modul 8 · Laden unterwegs ändern:** Jeder Eintrag hat einen Stift. Datum, Ort, kWh und Betrag lassen sich nachträglich ändern.

### Geändert
- **Modul 8 · Laden unterwegs:** Statt „Gefahrene km“ trägst du den Kilometerstand vom Auto ein. Die Strecke seit dem letzten Stand wird auf die Tage dazwischen verteilt und zählt in den Kilometer-Karten. Ein kleinerer Stand als der letzte wird abgelehnt. Fahrzeuge mit Kilometer-Sensor brauchen das Feld nicht.

## [2026.12.2n59] - 2026-12-11

Neunundfünfzigste next-Version nach Stabil 2026.12.1: Die Einträge für Laden unterwegs liegen jetzt in Home Assistant.

### Geändert
- **Modul 8 · Laden unterwegs:** Die von Hand eingetragenen Ladungen werden in Home Assistant gespeichert und gelten auf allen Geräten. Was du bisher im Browser eingetragen hast, wird beim ersten Öffnen der Ladestatistik einmal übernommen. Eintragen und Löschen dürfen nur Administratoren.

## [2026.12.2n58] - 2026-12-11

Achtundfünfzigste next-Version nach Stabil 2026.12.1: Farbverlauf im Kopf wieder sichtbar. Nur mit Sponsor Max nutzbar.

### Behoben
- **Kopfleiste · Farbverlauf aus der Lounge:** Der unter „Abzeichen & Aussehen“ gewählte Farbverlauf (Meer, Abend, Polarlicht, Glut) war seit 2026.12.2n51 am Tablet und Desktop unter der Kopf-Szene verschwunden. Er liegt jetzt wieder unter Szene, Wellen und Motiv; am Handy war er nicht betroffen

## [2026.12.2n57] - 2026-12-11

Siebenundfünfzigste next-Version nach Stabil 2026.12.1: Modul 8 kennt jetzt Laden unterwegs, auch ohne Fahrzeug-Anbindung.

### Neu
- **Modul 8 · Laden unterwegs:** In der Ladestatistik trägst du Ladungen an fremden Säulen von Hand ein (Datum, Ort, geladene kWh, bezahlter Betrag, optional gefahrene Kilometer). Sie zählen in Geladen, Kosten, Kilometern und Verbrauch mit, erscheinen als blauer Balken im Diagramm „Geladen je Tag“, in der Liste der Ladungen („unterwegs“) und bei „Fahrzeuge & Karten“. Der Sonnenanteil rechnet nur das Laden zu Hause. Die Einträge sind eigene Angaben und bleiben vorerst in diesem Browser gespeichert.

## [2026.12.2n56] - 2026-12-11

Sechsundfünfzigste next-Version nach Stabil 2026.12.1: Lounge-Einstellungen speichern wieder, Kopfleiste aufgeräumt und besser lesbar. Nur mit Sponsor Max nutzbar.

### Behoben
- **Sponsor-Lounge · Einstellungen speichern:** Seit 2026.12.2n53 brach jedes Speichern von Lounge- und Sponsor-Einstellungen mit „Unknown error“ ab (im Fehler-Dashboard: NameError in sponsor.py, Fehler-IDs fa1c2f676993 und 324c7f994886). Ein fehlender Name im Speicherweg ist ergänzt; ein neuer Test prüft künftig alle Dateien auf solche fehlenden Namen
- **Kopfleiste · Signatur immer darunter:** „by Maddog3010“ steht jetzt überall in einer eigenen Zeile unter Plakette und Beschreibung, „nur Sponsor Max“ daneben – auch in Labs, Store, Lounge und den Modulen, wo sie bisher mitten in der Zeile saß
- **Kopfleiste · Beschreibung und Versions-Pille:** Die Modulversion („v0.10 · Build 13“) bricht nicht mehr auf zwei Zeilen um. Eine lange Beschreibung bleibt in ihrer Zeile und wird gekürzt; der volle Text erscheint beim Darüberfahren
- **Kopfleiste · Lesbarkeit:** Die Wellen der Szene laufen nur noch rechts hinter den Knöpfen, nicht mehr durch Titel, Plakette und Beschreibung. Die Schrift hat zusätzlich einen leichten Schatten

## [2026.12.2n55] - 2026-12-11

Fünfundfünfzigste next-Version nach Stabil 2026.12.1: Die Sponsor-Lounge sieht am Desktop jetzt aus wie im Konzept.

### Geändert
- **Sponsor-Lounge · Desktop:** Seitenleiste mit den Gruppen Lounge, Mitmachen und Du, Kopf mit Pfad und Symbol, neue Seiten für Start, Extras (Zustand und Schalter je Extra, Filter), Erfolge (Rang, Challenge, Fast geschafft, Kategorien), Mitreden, Max-Cockpit, Abzeichen & Aussehen, Neu für dich, Support und Konto. Am Handy bleiben die Reiter oben wie bisher.
- **Mitreden:** Wunsch-Board mit Filtern Beliebt, Neu, Geplant, Erschienen und Meine, Status „In Arbeit“ und „Was kommt“ mit Stufe und Modul; die Umfrage erscheint als Karte.
- **Max-Cockpit:** Tages-Zusammenfassung im Kopf und Kartenraster. Ohne Sponsor Max zeigt die Seite Musterdaten und den Knopf „Auf Max hochstufen“.
- **Abzeichen & Aussehen:** Live-Vorschau des Kopfes, Farbverläufe Meer, Abend, Polarlicht und Glut (nur Max) zum Anklicken, Uhr-Stile mit Vorschau.
- **Statistik-Server (Build 19, Patch 1):** liefert Datum und Status „In Arbeit“ der Wünsche; im Dashboard gibt es dafür einen Knopf. Den Server vor der Integration neu einspielen (`./update-worker.sh`).

## [2026.12.2n54] - 2026-12-11

Vierundfünfzigste next-Version nach Stabil 2026.12.1: Seiten wandern nicht mehr von selbst, Bilder im Chat auch in Safari, Kopf-Szene auch in Einstellungen, Personen & Standort und Sponsor-Lounge. Nur mit Sponsor Max nutzbar.

### Geändert
- **Kopfleiste · Szene auch auf den übrigen Seiten:** Einstellungen (Türkis, Zahnrad), Personen & Standort (Rosé, Person und Ortsmarke) und die Sponsor-Lounge (Gold, Krone) bekommen die Vektor-Szene, die Signatur und die HD-Symbole wie Start und Module. Die Szene bleibt jetzt auch erhalten, wenn sich eine Seite nach dem Laden selbst neu zeichnet

### Behoben
- **Kopfleiste · Seite scrollte von selbst:** Seit 2026.12.2n51 wanderte jede Seite bei jedem neuen Wert aus Home Assistant ein Stück nach unten (am Tablet und Desktop gut 30 Pixel). Die Kopf-Szene machte die Kopfleiste erst nach dem Zurücksetzen der Scroll-Position höher, der Browser schob die Seite dann nach. Die Szene wird jetzt vorher aufgelegt, die Position bleibt stehen
- **Support-Chat · Bild anhängen in Safari:** Auf iPhone, iPad und Mac öffnete sich zwar die Bildauswahl, das gewählte Bild kam aber nicht im Chat an. Das Auswahlfeld hängt jetzt kurz im Dokument, so wie Safari es braucht. Gleich behoben beim CSV-Import in Modul 8, beim Einlesen in der Lounge und bei den Grundriss-Paketen

## [2026.12.2n53] - 2026-12-11

Dreiundfünfzigste next-Version nach Stabil 2026.12.1: Sponsor-Lounge 2.0. Nur mit Sponsor Max nutzbar.

### Neu
- **Sponsor-Lounge 2.0:** Die Lounge ist komplett neu aufgebaut, mit eigenen Seiten für Start, Erfolge, Bilder, Mitreden, Konto und „Sponsor werden“. Die alte lange Lounge ist entfernt
- **Erfolge:** 129 Erfolge und 36 geheime mit Rängen von Funke bis Supernova. Viele werden jetzt aus echten Verlaufsdaten gemessen (zum Beispiel Rekordtage, Sonnenwochen, besondere Tage im Jahr). Geheime Erfolge lassen sich in „Konto“ ausblenden
- **Geheimes und Rätsel:** vier Rätselketten (Nachtwache, Logbuch, Schatzkarte, Lange Reise) und versteckte Kleinigkeiten
- **Mitreden:** Wünsche und Ideen einreichen und darüber abstimmen (Max-Stimmen zählen doppelt), „Deine Wirkung“ zeigt umgesetzte Wünsche. Es wird nur ein Zufallscode gesendet, kein Name
- **Vergleich und Teaser:** Tabelle Frei / Sponsor / Max und der Hinweis, wie viele Erfolge ein Sponsor schon hätte
- **Statistik-Server (Build 19, im Ordner statistik-worker):** neue Tabellen und Seiten für Wünsche und Abstimmung, Reiter „Wünsche“ im Dashboard. Vor dem Hochladen der Integration veröffentlichen: `npx wrangler d1 execute stats --remote --file=migrate-build19.sql`, danach `npx wrangler deploy` (oder `./update-worker.sh`)
- Neue Anleitungen in `docs/`: Sponsor-Lounge und Statistik-Worker Build 19

## [2026.12.2n52] - 2026-12-11

Zweiundfünfzigste next-Version nach Stabil 2026.12.1: Signatur und kräftigere Knöpfe in der Kopfleiste, Korrektur im Sparschwein. Nur mit Sponsor Max nutzbar.

### Geändert
- **Kopfleiste · Signatur und Knöpfe:** Unter der NEXT-Plakette steht jetzt das Maddog3010-Logo mit „by Maddog3010“. Die Knöpfe Tablet-Modus, Einstellungen, Anpassen, Chat und E-Mail haben einen kräftigeren Rand in der Modulfarbe

### Behoben
- **Modul 3 · Sparschwein „In Betrieb seit“:** Die Monatsauswahl klappte bei jedem neuen Wert aus Home Assistant sofort wieder zu. Statt des Monatsfelds gibt es jetzt zwei Auswahlfelder für Monat und Jahr; ohne Monat gilt Januar. Allgemein bleibt ein offenes Monatsfeld jetzt beim Neuaufbau erhalten

## [2026.12.2n51] - 2026-12-11

Einundfünfzigste next-Version nach Stabil 2026.12.1: neue Kopfleiste mit Szene je Modul. Nur mit Sponsor Max nutzbar.

### Neu
- **Kopfleiste · Szene je Modul (Variante D):** Hinter der Kopfleiste liegt jetzt eine leise Vektor-Szene in der Farbe des Bereichs – Lichtfleck, Energie-Wellen, eine Linienzeichnung als Motiv (z. B. Stecker bei Gerätestrom, Wolke bei Wetter, Blätter beim Garten) und die große, nur umrandete Modulnummer. Schriftzug „Strom & Wärme“, Logo-Ring und Versions-Pille nehmen die Modulfarbe an; die NEXT-Plakette bleibt blau. Gilt für Start, Modul 0–21, Modul 23, Labs und Store, am Handy und am Desktop (dort als Karte)
- **Kopfleiste · Symbole im Stil von Modul 19:** Chat und E-Mail zeigen keine Emoji mehr, sondern HD-Symbole; ebenso Einstellungen, Anpassen, Tablet-Modus, der Sponsor-Stern und das Haus im Start-Knopf. Fünf Symbole sind neu im HD-Symbolsatz: Chat, E-Mail, Einstellungen, Anpassen, Kopieren

## [2026.12.2n50] - 2026-12-11

Fünfzigste next-Version nach Stabil 2026.12.1: Messwerte der Wallbox als Entitäten. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 8 · Messwerte der Wallbox in Home Assistant:** Am Gerät „Strom & Wärme · Elektroauto & Wallbox“ gibt es jetzt vier weitere Entitäten – **Ladeleistung Wallbox** (W), **Energie dieser Ladung** (kWh, beginnt bei jeder Ladung neu), **Wallbox Zählerstand** (kWh, Gesamtenergie) und **Auto angesteckt** (an/aus). Damit lassen sich Werte, die vorher aus einer eigenen Wallbox-Integration kamen (z. B. „KEBA KeContact“), in eigenen Dashboards, Automationen und im HA-Energie-Dashboard weiterverwenden. Gilt für go-e, KEBA direkt (auch SolarEdge EV Charger) und Wallboxen über Home Assistant. Antwortet die Wallbox nicht, sind die Messwerte „nicht verfügbar“ statt 0 – das Energie-Dashboard bekommt so keine falschen Sprünge

## [2026.12.2n49] - 2026-12-11

Neunundvierzigste next-Version nach Stabil 2026.12.1: Anzeigefehler in den Einstellungen am Handy. Nur mit Sponsor Max nutzbar.

### Behoben
- **Einstellungen am Handy · „Anzeigefehler: page[area] is not a function“:** Seit Einstellungen 3.0 (E2) brach die Übersicht der Einstellungen am Handy ab, solange noch kein Bereich gewählt war. Danach blieb die Ansicht hängen, und die Meldung erschien in jedem Modul. Die Übersicht zeigt jetzt wieder alle Bereiche; am Desktop war nichts betroffen

## [2026.12.2n48] - 2026-12-11

Achtundvierzigste next-Version nach Stabil 2026.12.1: Ring in den Kacheln von Modul 16. Nur mit Sponsor Max nutzbar.

### Behoben
- **Modul 16 · Ring in den Kacheln:** Am Handy saß der Fortschrittsring in „Heute erzeugt“ und „Treffsicherheit“ zu klein und nach links oben verrutscht über dem Bild. Er umschließt das Bild jetzt sauber
- **Statistik-Server (Build 18, im Ordner statistik-worker):** Fehler zählen unter der Version, in der sie wirklich auftraten – ein behobener Fehler galt sonst als „wieder da“, wenn er noch in der alten Version passiert war und erst der nächste Tagesbericht die neue Version trug. Außerdem nimmt der Server jetzt auch next-Versionen an (Statistik, Fehlerberichte, Fehlerprotokoll, Umfragen). Wird mit `npx wrangler deploy` veröffentlicht; an der Integration selbst ändert sich dadurch nichts

## [2026.12.2n47] - 2026-12-11

Testversion next: Anwesenheit per Kalender und Automation. Nur mit Sponsor Max nutzbar.

### Neu
- **Anwesenheit & Urlaub · Belegung nach Kalender:** In den Einstellungen einen Kalender wählen – läuft ein Termin, gilt „Zu Hause“, sonst „Abwesend“. „Vorheizen vor Terminbeginn“ (Standard 2 Std., bis 12 Std.) schaltet früher auf „Zu Hause“. Optional „Nur Termine mit“ Stichwort(en) im Titel (Komma-getrennt, Groß-/Kleinschreibung egal), dann geht auch ein gemischter Kalender. Umgeschaltet wird nur beim Termin-Wechsel, Umschalten von Hand bleibt bis dahin; ein geplanter Urlaub hat Vorrang, die Erkennung über Personen ruht. Ideal für Ferienhaus und Ferienwohnung (auch iCal von Airbnb/Booking über „Remote Calendar“)
- **Auswahl-Entität `select.strom_waerme_anwesenheit`:** „Zu Hause“, „Abwesend“, „Urlaub“ – Anwesenheit aus eigenen Automationen umschalten; Attribute wirksam, Herkunft, seit, von/bis, Absenkung, Kalender, Stichwort
- **Dienst `fenster_heizung.anwesenheit_setzen`:** modus (zu_hause, abwesend, urlaub), optional von/bis (Urlaub, ohne von = ab heute) und temperatur
- Die Statuszeile in Modul 1 zeigt, ob Kalender oder Automation umgeschaltet hat

## [2026.12.2n46] - 2026-12-10

Testversion next: Einstellungen 3.0 – Stufe E5 (Einfach / Experte).

### Neu
- **Einfach / Experte:** Oben auf jeder Modul-Seite im Einstell-Menü sitzt ein Schalter „Einfach · Experte“. Im Modus „Einfach“ sind Bereiche für Feinabstimmung, Diagnose und Sonderfälle ausgeblendet, zum Beispiel bei Modul 9 die Wetterstation, amtliche Warnungen, Datenquellen und Vorwarnung. Unten steht, wie viele Bereiche ausgeblendet sind; ein Tipp darauf zeigt sie auf dieser Seite. Im Modus „Experte“ ist alles zu sehen, die Experten-Bereiche tragen eine gelbe Überschrift
- Neue Installationen (noch kein Raum angelegt) starten mit „Einfach“, bestehende mit „Experte“. Die Wahl gilt für den ganzen Haushalt und wird beim ersten Öffnen festgehalten
- Gilt für Modul 1, 2, 3, 4, 8, 9, 11, 14, 16 und 17; Werte in ausgeblendeten Bereichen bleiben unverändert in Kraft

## [2026.12.2n45] - 2026-12-10

Testversion next: Einstellungen 3.0 – Stufe E4 (Speichern-Leiste für weitere Module).

### Neu
- **Speichern-Leiste jetzt auch für Modul 2, 3, 4, 9, 11, 14 und 16:** Als Seite im Einstell-Menü werden Änderungen gesammelt und erst mit „Speichern“ übernommen, wie seit n44 bei Modul 8 und 17. Dreht man eine Änderung zurück, zählt sie nicht mehr. Der eigene „Fertig“-Knopf unten in diesen Seiten entfällt, die Leiste übernimmt
- **Über den Kern:** Modul 9, 11, 14 und 16 speichern über den gemeinsamen Weg (nur geänderte Felder, Konflikt-Prüfung, Diagnose-Protokoll). Den Grundriss-Plan von Modul 11 kann dieser Weg nicht schreiben, der gehört dem Baukasten in Modul 0
- **Modul 2, 3 und 4** teilen sich weiterhin einen gemeinsamen Speicher. Die Leiste sammelt hier im Browser und schickt beim Speichern über den bisherigen Weg ab (ohne Konflikt-Prüfung)
- Noch ohne Leiste, speichern weiter sofort: Modul 1 (Einstellungen je Raum), Modul 19 Hausfluss sowie Darstellung, Startseite und Tablet-Modus

### Behoben
- **Einstellungen 3.0:** Die Seite von Modul 11 trug den Titel „Solar-Prognose“

## [2026.12.2n44] - 2026-12-10

Testversion next: Einstellungen 3.0 – Stufe E3 (gemeinsamer Speicherweg, Pilot Modul 8 und 17).

### Neu
- **Speichern-Leiste (Pilot Modul 8 und Modul 17):** Öffnest du die Einstellungen von Elektroauto & Wallbox oder Müllabfuhr im Einstell-Menü, werden Änderungen erst gesammelt. Unten steht „2 Änderungen nicht gespeichert · Verwerfen · Speichern“. Erst „Speichern“ übernimmt sie, „Verwerfen“ holt den gespeicherten Stand zurück. Willst du die Seite mit offenen Änderungen verlassen, zeigt die Leiste darauf, statt still zu verwerfen. Über das Zahnrad direkt im Modul wird wie bisher sofort gespeichert
- **Gemeinsamer Speicherweg im Kern:** Neue Befehle `settings_get` und `settings_patch`. Gespeichert werden nur die geänderten Felder, zusammen mit dem Wert, von dem du ausgegangen bist. Hat jemand dasselbe Feld inzwischen auf einem anderen Gerät geändert, wird nicht überschrieben, sondern ein Konflikt gemeldet. Jede Speicherung steht im Diagnose-Protokoll (welche Felder, von wem)

### Behoben
- **Einstellungen 3.0 (E2):** Ein Klick links auf einen anderen Bereich ließ eine geöffnete Modul-Seite stehen; sie schließt jetzt. Nach einem Sprung aus dem Einstell-Menü in ein Modul blieb die Seite im Hintergrund offen und konnte später als Fenster auftauchen

## [2026.12.2n43] - 2026-12-10

Testversion next: Einstellungen 3.0 – Stufe E2.

### Neu
- **Einstellungen 3.0 · E2 – Ring-Symbole in allen Zeilen:** Auch die Zeilen innerhalb der Bereiche (Haus, Geräte & Dienste, Darstellung, System) und die Modul-Liste zeigen jetzt die farbigen HD-Bilder im Ring wie in Modul 19. Wo es noch kein HD-Bild gibt, steht das bisherige Symbol im farbigen Ring. Ausgeschaltete Module erscheinen grau
- **Modul-Einstellungen als Seite:** Wer die Einstellungen eines Moduls (Modul 1, 2, 3, 4, 8, 9, 14, 15, 19) oder Darstellung, Startseite und Tablet-Modus aus dem Einstell-Menü öffnet, bekommt sie jetzt als Seite im Menü statt als Fenster darüber. Die Leiste links bleibt sichtbar, oben steht der Weg „Einstellungen › Module › Modulname“, „Fertig“ und der Brotkrumen führen zurück. Außerhalb des Einstell-Menüs (z. B. Zahnrad direkt im Modul) bleibt es beim Fenster

## [2026.12.2n42] - 2026-12-10

Testversion next: Einstellungen 3.0 – Stufe E1 (neue Hülle).

### Neu
- **Einstellungen 3.0 · E1:** Neues Einstell-Menü in next. Sechs Bereiche in Gruppen statt zehn nebeneinander: Übersicht · Haus · Module · Geräte &amp; Dienste · Darstellung · System. Sponsor sitzt als goldene Konto-Karte oben in der Leiste. Messwerk, Addons sowie Store &amp; Labs liegen jetzt als Reiter unter „Geräte &amp; Dienste“ (Sensoren · Addons · Store &amp; Labs), „Dieses Gerät“ unter „Darstellung“. Alte Sprungziele (z. B. Hinweise, die auf Addons oder Messwerk zeigen) führen automatisch an den neuen Platz
- **Symbole im Stil von Modul 19:** Bereiche und Module zeigen farbige HD-Bilder im runden Ring. Die Grafik-Bibliothek hat dafür zehn neue Symbole im selben Stil bekommen (Übersicht, Module, Darstellung, Sponsor, Sensor, Sichern, Tablet, Sicherung, Phasen, Weitere)
- **Kopfbild und Brotkrumen:** gezeichnete Szene (Haus mit Solardach, Wallbox, Auto) oben auf der Startseite der Einstellungen; über jeder Seite der Weg „Einstellungen › Bereich › Unterseite“ zum Zurückspringen
- **Übersicht neu:** Fortschrittsring, Kennzahlen (Module, Räume/Personen, Sensoren, Sicherung), „Zu erledigen“ mit Knöpfen „Beheben“, Modul-Kacheln mit Zustandspunkt, letzte Änderungen und häufig gebrauchte Einstellungen

Als Nächstes: E2 (Bausteine für Feldzeilen mit Symbolen, Speichern-Leiste), E3 (Einstellungs-Katalog im Kern), E4 (alle Module, Einfach/Experte).

## [2026.12.2n41] - 2026-12-10

Testversion next: Ventilöffnung der Thermostate sichtbar. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 1 · Bericht: Ventilöffnung im Tagesverlauf:** Unter dem Temperaturverlauf zeigt eine eigene Spur, wie weit das Ventil geöffnet war (0–100 %), mit Durchschnitt, Höchstwert und Dauer geöffnet; die Infobox beim Antippen nennt den Wert („Ventil 35 %“). Bei mehreren Thermostaten im Raum der Durchschnitt. Meldet kein Thermostat eine Öffnung, bleibt die Spur weg
- **Tablet-Modus · Ventilöffnung in den Raumkacheln:** „Ventil 38 %“ mit schmalem Balken (neue und klassische Ansicht), im Raumfenster unter „Regeln“ als vierte Kennzahl
- **Gerätediagnose › Ventile · Quelle der Ventilöffnung wählbar:** Je Thermostat „Automatisch erkennen“ (Attribut wie `valve_position`/`pi_heating_demand` oder Entität am selben Gerät), „Nicht anzeigen“ oder eine eigene Entität (Sensor/Number am Gerät oder ein anderer %-Wert). Gilt für Bericht, Tablet-Modus und Regelung; die gewählte Entität erscheint im Messwerk

## [2026.12.2n40] - 2026-12-10

Testversion next: Korrektur aus Hotfix 2026.12.1.6.

### Behoben
- **Messwerk · Außentemperatur der Räume:** Nutzten Räume einen anderen Außenfühler als das Haus, kam je Raum eine eigene Meldung „… weicht vom Haus ab“. Bei zwei gleich benannten Sensoren (z. B. eine Wetterstation über zwei Integrationen) stand dort „Ecowitt WS90 Temperatur statt Ecowitt WS90 Temperatur“, und die vielen Meldungen verdrängten andere Hinweise. Jetzt kommt ein gemeinsamer Hinweis mit den Raumnamen; gleich benannte Sensoren werden mit ihrer Entitäts-ID gezeigt
- **Haus › Wetterquelle:** Bei Außentemperatur stand „Automatisch“, obwohl ein Sensor gewählt war, wenn dessen Name kein „Außen“, „Outdoor“ o. Ä. enthielt (z. B. „Ecowitt WS90 Temperatur“). Der gewählte Sensor steht jetzt immer in der Auswahl, angeboten werden alle Temperatursensoren (Wetterstationen zuerst); gleich benannte Sensoren tragen ihre Entitäts-ID. Beim Wind-Sensor ebenso

## [2026.12.2n39] - 2026-12-10

Testversion next: Sparschwein 2.0 in Modul 3.

### Neu
- **Modul 3 · Sparschwein 2.0 (v1.7):** Genauer gerechnet und aufgeschlüsselt.
  - **Zeit vor der Aufzeichnung:** Liegt „In Betrieb seit“ vor dem ersten Monat in der Langzeitstatistik von Home Assistant, wird die Zeit davor ergänzt – aus eigenen Jahreswerten, sonst aus dem Zählerstand der Solar- und Einspeise-Sensoren (minus dem, was die Statistik kennt), sonst geschätzt. Bisher zählte nur die Zeit ab Beginn der Aufzeichnung, und die Karte nannte deren Beginn als Inbetriebnahme
  - **Bezugspreis je Jahr:** eigener Preis je Jahr, sonst für vergangene Jahre der Ø-Haushaltsstrompreis in Deutschland (BDEW), für das laufende Jahr der heutige Preis. Bisher galt der heutige Preis für alle Jahre
  - **Einspeisevergütung fest eintragbar** (z. B. EEG-Satz der Anlage), **Akku-Verluste** werden abgezogen (mit getrennten Zählern für Laden/Entladen), **laufende Kosten** im Jahr eintragbar
  - **Aufschlüsselung** in selbst verbraucht, eingespeist, Akku-Verluste und laufende Kosten; **Kennzahlen** Letzte 12 Monate, „Abbezahlt etwa“ und Rendite; Reiter **Monate** (Balken) und **Jahre** (Tabelle mit Quelle und Preis je Jahr); „Wie gerechnet?“
  - Einstellungen unter Anpassen → Aussehen → Sparschwein

## [2026.12.2n38] - 2026-12-10

Testversion next: Korrektur aus Hotfix 2026.12.1.5.

### Behoben
- **Modul 20 · Energie-Dashboard-Check (1.6 Build 6):** Die Einspeisevergütung (`sensor.strom_waerme_abrechnung_verguetung_einspeisung`) stand in der Karte „Home Assistant & Energie-Dashboard“ immer auf „nicht genutzt“, obwohl sie im Energie-Dashboard als Einspeisepreis eingetragen war. Neuere Home-Assistant-Versionen speichern den Einspeisepreis als `entity_energy_price_export` am Netz-Eintrag; das wird jetzt erkannt, ebenso ein fester Einspeisepreis

## [2026.12.2n37] - 2026-12-10

Siebenunddreißigste next-Version nach Stabil 2026.12.1: Der Haus-Autopilot ist der nächste Abnehmer des Kerns (Neuaufbau P3f), Modul 14 Stromtarif ist stabil. Nur mit Sponsor Max nutzbar.

### Geändert
- **Haus-Autopilot (Sponsor Max) · über den Kern:** Der Autopilot holt Sonnenprognose, bestes Startfenster der Geräte, Stand von Auto und Wallbox sowie Heizstab und PV-Überschuss des Warmwassers jetzt über den Kern (Fähigkeiten `solar.prognose`, `geraete.uebersicht`, `auto.status`, `warmwasser.status`). Die Vorschläge bleiben genau dieselben. Was er auf „Ja, machen“ ausführt (Erinnerung, Schnellstart, PV-Überschuss einschalten) und der Not-Aus laufen bewusst weiter direkt
- **Modul 14 · Stromtarif ist Stabil 1.0:** Seit der Vorabversion gab es viele Updates ohne gemeldeten Datenverlust oder schweren Fehler. Keine Änderungen an den Funktionen (gleich wie 2026.12.2b12)

### Für Entwickler
- **Kern-Fähigkeiten erweitert (nur lesend, rückwärtskompatibel):** `geraete.uebersicht` liefert zusätzlich `beste_anteil` (Sonnenanteil im besten Fenster in %), `auto.status` zusätzlich `an`, `steckt`, `modus`, `schnellstart`, `warmwasser.status` zusätzlich `heizstab`, `pv_ueberschuss`
- **Kern:** Ohne Kern, ohne Antwort oder bei einem Fehler im Anbieter gilt wie bisher der direkte Weg; Tests vergleichen beide Wege

## [2026.12.2n36] - 2026-12-10

Testversion next: KEBA-Anschluss und Wallbox-Übersicht aus der Beta (2026.12.2b7 und b10) übernommen.

### Neu
- **Modul 8 · KEBA KeContact direkt (Beta, v1.1):** Neue Kachel „KEBA KeContact“ im Store. KEBA P20/P30 direkt über UDP (Port 7090) lesen und steuern: Freigabe, Ladestrom, Leistung, Energie. Gilt auch für SolarEdge EV Charger, BMW-, Audi- und Porsche-Wallboxen. Voraussetzung: DIP-Schalter 1.3 auf ON, HA-Integration „KEBA KeContact“ entfernt. Gesperrte Wallbox erkennen und mit „Jetzt freigeben“ lösen, Hinweis bei einer zweiten Steuerung
- **Modul 8 · „Welche Wallbox passt?“:** Info mit Übersicht, „Was geht wie?“ und „Meine ist nicht dabei“; Warnung im Assistenten „Andere Wallbox“ bei der HA-Integration „KEBA KeContact“

## [2026.12.2n35] - 2026-12-10

Testversion next: Wetterstation aus der Beta (2026.12.2b8 und b11) übernommen.

### Neu
- **Modul 9 · Regen-Melder und Regenmenge (v1.1):** Unter Einstellungen → Modul 9 → Warnungen → „Wetterstation (optional)“ lassen sich der Nass/Trocken-Melder (bei der WS90 „Feuchte“, `binary_sensor.…_rain_status`) und die Regenmenge in mm wählen. Bei Regenbeginn einmal Fenster-Erinnerung mit den offenen Fenstern (abschaltbar), Nässe zählt für die Glätte-Warnung
- **Modul 10 · gemessener Regen:** „Regen der letzten 24 h“ aus der Regenmenge der Station, Regen-Melder „nass“ setzt die Bewässerung aus

### Behoben
- **Modul 9 · Lab Wäsche-Wetter:** zeigte bei Regen „Niederschlag: Nein · cloudy“, weil es nur die Wetter-Entität las. Jetzt zählen Regen-Melder, Regenmesser und Wind-Sensor aus Modul 9, auch beim Wäsche-Hinweis auf der Startseite

## [2026.12.2n34] - 2026-12-09

Testversion next: Grundstein für Modul 23 Musik. Nur mit Sponsor Max in next sichtbar.

### Neu
- **Modul 23 · Musik (v0.1, In Entwicklung):** Neues Modul für Musik im ganzen Haus – kompletter Neubau ohne Music Assistant. Es ist **nur im Tablet-Modus** zu sehen und ab Werk aus. Einschalten unter Tablet-Modus → Einstellungen → Module → „Musik im Tablet“ (Administratoren). Im Tablet zeigt das Modul die Reiter „Jetzt“ (Zustand des Musik-Kerns, Lautsprecher, AirPlay-Geräte), „Vorschau“ (vier Bilder aus dem Konzept mit Erklärungen) und „Fahrplan“
- **Musik-Backend:** Eigene Seite in der Seitenleiste, nur für Administratoren und nur, wenn Musik an ist. Übersicht mit Kennzahlen, Prüfung und Ereignissen; „Lautsprecher“ mit allen Lautsprechern aus Home Assistant, erkanntem Treiber und **Testton**; **AirPlay-Suche** im Netzwerk (Bonjour) mit AirPlay 1/2 und Modell; „System & Protokoll“. Die übrigen Bereiche sind als Platzhalter mit ihrer Fahrplan-Stufe zu sehen
- **Musik-Kern:** Eigene Datenbank `fenster_heizung_musik.db` (Schema 1) im Konfigurationsordner und eigene Stream-Adresse in Home Assistant. Lautsprecher holen den Testton über eine Adresse mit Schlüssel, der nach 3 Minuten verfällt

## [2026.12.2n33] - 2026-12-09

Testversion next: Korrektur der Fenster-offen-Benachrichtigung (auch als Hotfix 2026.12.1.4).

### Behoben
- **Modul 1 · Fenster-offen-Benachrichtigung:** War im Raum ein Benachrichtigungsdienst gewählt, den es nicht mehr gibt (z. B. nach dem Neueinrichten der Handy-App heißt `notify.mobile_app_…` anders), brach das Senden mit „ServiceNotFound“ ab und erzeugte einen Fehlerbericht. Der fehlende Dienst wird jetzt übersprungen, die übrigen Dienste bekommen die Nachricht weiter. Im Raum erscheint ein Hinweis, den Dienst in den Raum-Einstellungen neu zu wählen

## [2026.12.2n32] - 2026-12-09

Zweiunddreißigste next-Version nach Stabil 2026.12.1: Zeitreise in Modul 19 und Kacheln mit langem Text. Nur mit Sponsor Max in next sichtbar.

### Behoben
- **Modul 19 · Zeitreise und Neue Ansicht:** Die Knöpfe „‹“, „›“, „Heute“ und „Tag abspielen“ reagierten nicht, ebenso die Umschalter in „Blick nach vorn“ sowie Verschieben und Zurücksetzen der Kreise beim Anordnen. Die Klicks wurden nicht an Modul 19 weitergegeben – jetzt funktionieren alle
- **Startseite · Kacheln mit langem Text:** Seit der letzten Korrektur lief ein langer Text wie „−104 € Nachzahlung erwartet“ (Abrechnung) über den Kachelrand hinaus. Die Korrektur gilt jetzt nur noch für Zahlen neben einer Grafik, lange Texte brechen wieder um

## [2026.12.2n31] - 2026-12-09

Einunddreißigste next-Version nach Stabil 2026.12.1: Kopfleiste am Handy wieder deckend. Nur mit Sponsor Max in next sichtbar.

### Behoben
- **Kopfleiste am Handy deckend:** Mit den Sponsor-Farbthemen „Meer“ und „Abend“ war die Kopfleiste halb durchsichtig. Seit sie unterhalb der Statusleiste stehen bleibt, schienen Inhalte beim Scrollen deutlich durch, und am iPhone wurden Diagramm-Säulen sogar darüber gezeichnet. Die Kopfleiste hat jetzt eine feste Grundfarbe unter dem Farbverlauf, liegt immer obenauf, und der Streifen unter der Statusleiste ist in Hintergrundfarbe gefüllt. Am Desktop ändert sich nichts

## [2026.12.2n30] - 2026-12-09

Dreißigste next-Version nach Stabil 2026.12.1: Die Kopfleiste rutscht am iPhone nicht mehr unter die Statusleiste, Werte in den Startseiten-Kacheln werden nicht mehr abgeschnitten. Nur mit Sponsor Max in next sichtbar.

### Behoben
- **Kopfleiste am iPhone (HA-App):** Beim Scrollen blieb die Kopfleiste halb unter der Statusleiste (Uhrzeit, Akku) stehen, und Inhalte schienen durch. Sie bleibt jetzt unterhalb der Statusleiste stehen, der Streifen darüber ist in Kopfleisten-Farbe gefüllt. Am Desktop und in Geräten ohne Statusleisten-Rand ändert sich nichts
- **Startseite · Werte in Kacheln vollständig:** Werte wie „14 Räume“, „0,4 kW“ oder „43,2 ct“ wurden neben einer Grafik mit „…“ abgeschnitten. Der Wert steht jetzt immer ganz da, die Grafik daneben wird bei Bedarf kleiner
- **Kopfleiste am Handy · Modul 1:** Auch in Fenster & Heizung zeigt die Kopfleiste jetzt nur „Modul 1“ mit Modulversion, weil der Name groß im Bild-Kopf steht (bisher doppelt und eine Zeile höher)

## [2026.12.2n29] - 2026-12-09

Neunundzwanzigste next-Version nach Stabil 2026.12.1: Die Kopfleiste am Handy ist geglättet, und der Strom-Reiter in Modul 19 springt nicht mehr. Nur mit Sponsor Max in next sichtbar.

### Geändert
- **Kopfleiste am Handy · kein doppelter Titel:** Hat ein Modul oben den Kopf mit Bild, steht der Name dort groß. Die Kopfleiste zeigt dann nur noch „Modul 9“ mit der Modulversion daneben. Module ohne Bild-Kopf zeigen den Namen wie bisher
- **Kopfleiste am Handy · flacher:** Die Trennlinie unter dem Titel entfällt, „nur Sponsor Max“ und die Kurzbeschreibung entfallen dort – die Kopfleiste ist eine Zeile flacher. Auf dem Desktop bleibt die Kopfleiste wie bisher

### Behoben
- **Modul 19 · Strom-Reiter wackelt nicht mehr:** Die Werte kommen in mehreren Schritten. War ein Zwischenstand kürzer, schob sich die Seite auf dem Handy ganz unten einmal hoch. Die Höhe je Zeitraum wird jetzt gehalten, solange nachgeladen wird (gleiche Korrektur wie in 2026.12.2b3)

## [2026.12.2n28] - 2026-12-08

Achtundzwanzigste next-Version nach Stabil 2026.12.1: Aus jedem Modul mit einem Tipp zurück zur Startseite. Nur mit Sponsor Max in next sichtbar.

### Neu
- **Alle Module · Zurück zur Startseite:** Im freien Platz unter den Knöpfen des Kopfs steht ein blaues Viereck mit Haus und „Start“. Ein Tipp führt zur Startseite. Auf der Startseite selbst, bei ausgeschalteter Startseite und im Tablet-Modus erscheint es nicht

### Behoben
- **Changelog:** Die Überschrift von 2026.12.2n26 fehlte, dadurch stand n26 nicht in der Versionsliste unter Einstellungen → System → Versionen

## [2026.12.2n27] - 2026-12-08

Siebenundzwanzigste next-Version nach Stabil 2026.12.1: Drei Fehler an den neuen Köpfen aus dem Alltagstest von n26 behoben. Nur mit Sponsor Max in next sichtbar.

### Behoben
- **Modul 1 · Fenster & Heizung:** Der Advent-Chip („2. Advent · noch 16 Tage“) erschien doppelt; der Weihnachts-Schmuck setzt ihn nur noch ein, wenn der Kopf ihn nicht schon selbst zeigt
- **Modul 3 · Energie:** Der Preis-Chip („Strom jetzt … ct“, günstig, mittel oder teuer) zeigte die Preisskala mitten im Text; sie liegt wieder unter dem Text
- **Module mit Labs-Karten (zum Beispiel Modul 15 · Wartung):** Die Labs-Karte stand über dem Kopf mit dem Bild; der Kopf steht wieder ganz oben, die Karte darunter

### Hinweise
- In Modul 1 lässt sich die Reihenfolge der Karten selbst festlegen; dort bleibt die Reihenfolge, wie du sie eingestellt hast
## [2026.12.2n26] - 2026-12-08

Sechsundzwanzigste next-Version nach Stabil 2026.12.1: Die Wallbox (Modul 8) ist der zweite Abnehmer des Kerns (Neuaufbau P3f). Nur mit Sponsor Max nutzbar, die Anzeige sieht aus wie bisher.

### Geändert
- **Modul 8 · Elektroauto & Wallbox:** Der Strompreis im Banner-Chip kommt, wenn weder Tibber noch der Preis-Sensor von Modul 1 den Preis liefern, über `preis.jetzt` aus dem Kern; die Anzeige bleibt gleich. Die Regelung (Planung, Preisgrenze, Ladeentscheidung) rechnet unverändert mit ihren eigenen Werten

### Für Entwickler
- **Modul 14 · Tarif:** Neue Fähigkeit `preis.jetzt` (Preis einer Sparte aus dem Preisdienst: Cent, Einheit, Quelle, Name, dynamisch ja oder nein; Parameter `sparte` und `mit_grundpreis`), nur lesend
- **Kern:** Ohne Kern oder ohne Antwort gilt wie bisher der direkte Weg; ein Test vergleicht beide Wege

### Hinweise
- Die Wallbox-Regelung bleibt bewusst auf dem direkten Weg, bis die Abnehmer im Alltag bewährt sind

## [2026.12.2n25] - 2026-12-08

Fünfundzwanzigste next-Version nach Stabil 2026.12.1: Das Morgen-Briefing holt auch die Preis-Zeile und die Geräte-Zeile über den Kern (Neuaufbau P3f, dritter Schritt). Nur mit Sponsor Max nutzbar, die Meldung sieht aus wie bisher.

### Geändert
- **Sponsor Max · Briefing:** Die Preis-Zeile („Strom am günstigsten ab …“) kommt über `tarif.tagestief`, wenn der Preisdienst Tibber als Quelle nutzt, die Geräte-Zeile („… am besten ab …“) über `geraete.uebersicht`; die Meldung bleibt gleich

### Für Entwickler
- **Modul 14 · Tarif:** Neue Fähigkeit `tarif.tagestief` (günstigste Zeitscheibe des heutigen Tages ab einer Stunde vor jetzt, mit Quelle), nur lesend
- **Modul 4 · Gerätestrom:** `geraete.uebersicht` nennt je Gerät zusätzlich `beste_start` (günstigster Startzeitpunkt, leer solange das Gerät läuft)
- **Kern:** Ohne Kern oder ohne Antwort gilt wie bisher der direkte Weg; Tests vergleichen beide Wege

### Hinweise
- Der Abend-Rückblick rechnet seine Geräte-Zeile („gespart“, „eigener Strom“) weiter direkt; dafür fehlt dem Kern noch eine Tagessumme je Gerät

## [2026.12.2n24] - 2026-12-08

Vierundzwanzigste next-Version nach Stabil 2026.12.1: Das Morgen-Briefing holt auch die Haus-Zeile und die Heizungs-Zeile über den Kern (Neuaufbau P3f, zweiter Schritt). Nur mit Sponsor Max nutzbar, die Meldung sieht aus wie bisher.

### Geändert
- **Sponsor Max · Briefing:** Die Haus-Zeile (Verbrauch, Solaranteil, Autarkie, Einspeisung gestern und im Abend-Rückblick heute) kommt über `energie.summe` und `energie.vollstaendig`, der Anwesenheitsstand der Heizungs-Zeile über `anwesenheit.status`; die Meldung bleibt gleich

### Für Entwickler
- **Module 3 und 19 · Energiebuch:** Neue Fähigkeit `energie.vollstaendig` (hat das Energiebuch den Tag von Anfang an gezählt?), nur lesend
- **Kern:** Ohne Kern oder ohne Antwort gilt wie bisher der direkte Weg; Tests vergleichen beide Wege

### Hinweise
- Die Preis-Zeile und die Geräte-Zeilen bleiben vorerst auf dem direkten Weg: der Kern liefert dafür noch nicht dieselben Werte (Tibber-Preise der nächsten Stunden, günstigster Startzeitpunkt je Gerät)

## [2026.12.2n23] - 2026-12-08

Dreiundzwanzigste next-Version nach Stabil 2026.12.1: Das Morgen-Briefing ist der erste Abnehmer des Kerns (Neuaufbau P3f, Pilot). Nur mit Sponsor Max nutzbar, die Meldung sieht aus wie bisher.

### Geändert
- **Sponsor Max · Briefing:** Die Bausteine Sonne, Auto und Warnungen holen ihre Zahlen über `solar.prognose` und `solar.stunden`, `auto.status` und `waechter.funde` aus dem Kern; die Meldung bleibt gleich

### Für Entwickler
- **Kern:** Gibt es keinen Kern oder keine Antwort (Modul aus, nicht eingerichtet, Fehler im Anbieter), nutzt das Briefing wie bisher den direkten Weg; ein Test vergleicht beide Wege Zeile für Zeile

### Hinweise
- Die anderen Bausteine und weitere Abnehmer folgen schrittweise; erst wenn alle umgestellt sind, kann der alte Weg entfallen (P4)

## [2026.12.2n22] - 2026-12-08

Zweiundzwanzigste next-Version nach Stabil 2026.12.1: Wächter, Haus-Autopilot, Add-on-Verwaltung, Energie-Coach, Briefing und Messwerk bieten dem Kern ihre Daten an (Neuaufbau P3e, dritter Teil). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Sponsor Max · Wächter:** Der Wächter meldet `waechter.funde` (aktuelle Funde mit Art, Text und Mehrkosten) an
- **Sponsor Max · Haus-Autopilot:** Der Autopilot meldet `autopilot.vorschlaege` (Vorschläge mit Art, Text, Aktion und Zustand) an
- **Add-ons:** Die Add-on-Verwaltung meldet `addons.liste` (installierte Add-ons mit Version, Build und Status: an, pausiert oder Fehler) an
- **Sponsor Max · Energie-Coach:** Der Coach meldet `coach.tipps` (Tipps der letzten Woche mit Art, Text und Ersparnis, dazu die Summe) an
- **Sponsor Max · Briefing:** Das Briefing meldet `briefing.letzte` (letzte Meldung mit Titel, Zeilen, Zeit und Sendestatus) an
- **Messwerk:** Das Messwerk meldet `messwerk.zustand` (Zahl der Sensoren und Aufgaben, wie viele in Ordnung sind, dazu bis zu 30 Probleme) an
- **Kern:** Alle Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, bei ausgeschaltetem Dienst oder ohne Funde antworten sie mit „keine Antwort“

### Hinweise
- Weitere Add-on-Anbindungen folgen in weiteren Schritten von P3e
- Abnehmer der Fähigkeiten folgen schrittweise

## [2026.12.2n21] - 2026-12-08

Einundzwanzigste next-Version nach Stabil 2026.12.1: Die Anwesenheit und der Luftentfeuchter bieten dem Kern ihre Daten an (Neuaufbau P3e, zweiter Teil). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Modul 1 · Anwesenheit:** Die Anwesenheit meldet `anwesenheit.status` (zu Hause, abwesend oder Urlaub, Herkunft, seit wann, Urlaubsdaten, Zahl der Personen und wie viele zu Hause sind) an
- **Modul 1 · Luftentfeuchter:** Der Luftentfeuchter meldet `entfeuchter.liste` (Geräte mit Standort, Betrieb, Feuchte, Leistung, Laufzeit heute und Tank) an
- **Kern:** Alle Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, bei fehlenden Geräten antworten sie mit „keine Antwort“

### Hinweise
- Die übrigen Module und die Add-ons folgen in weiteren Schritten von P3e
- Abnehmer der Fähigkeiten folgen schrittweise

## [2026.12.2n20] - 2026-12-08

Zwanzigste next-Version nach Stabil 2026.12.1: Garten, Rauch- & Sicherheitsmelder und Wartung bieten dem Kern ihre Daten an (Neuaufbau P3e, erster Teil). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Modul 10 · Garten & Bewässerung:** Das Modul meldet `garten.zonen` (Zonen mit Lauf-Status, Restzeit und Warteschlange) und `garten.status` (Pause, Winterpause, Liter heute, Woche und Jahr, Regen der letzten 24 Stunden) an
- **Modul 11 · Rauch- & Sicherheitsmelder:** Das Modul meldet `sicherheit.status` (Anzahl der Melder, aktive Alarme, letzter Alarm) an
- **Modul 15 · Wartung & Erinnerungen:** Das Modul meldet `wartung.termine` (Termine mit Ampel und Fälligkeit, auf Wunsch nur fällige) und `wartung.zusammenfassung` (Ampel-Zählung, nächster Termin, Erledigungen im Jahr) an
- **Kern:** Alle Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, bei ausgeschaltetem Modul oder ohne Daten antworten sie mit „keine Antwort“

### Hinweise
- Die übrigen Module und die Add-ons folgen in weiteren Schritten von P3e
- Abnehmer der Fähigkeiten folgen schrittweise

## [2026.12.2n19] - 2026-12-08

Neunzehnte next-Version nach Stabil 2026.12.1: Haus, Elektroheizer, Warmwasser und Wallbox bieten dem Kern ihre Daten an (Neuaufbau P3d). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Modul 0 · Haus & Grundriss:** Das Modul meldet `haus.werte` (alle Haus-Werte oder ein Bereich: `energy`, `price`, `wx`, `gas`, `soc`) als Kopie an
- **Modul 1 · Elektroheizer:** Das Modul meldet `heizer.liste` (Heizer mit Raum, Leistung in W, Stufe, Status und Tagesverbrauch) an
- **Modul 2 · Warmwasser:** Das Modul meldet `warmwasser.status` (Abwesenheit, Boost, Zirkulation, Legionellenlauf, mögliche Duschen) an
- **Modul 8 · Elektroauto & Wallbox:** Das Modul meldet `auto.status` (Fahrzeug, Ladestand, ob eine Ladung fällig ist, Bedarf in kWh, Startzeit) an
- **Kern:** Alle Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, bei ausgeschaltetem oder nicht eingerichtetem Modul antworten sie mit „keine Antwort“

### Hinweise
- Abnehmer der Fähigkeiten folgen schrittweise

## [2026.12.2n18] - 2026-12-08

Achtzehnte next-Version nach Stabil 2026.12.1: Das Energiebuch (Module 3 und 19) und Modul 4 bieten dem Kern ihre Daten an (Neuaufbau P3c). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Module 3 und 19 · Energiebuch:** Das Energiebuch meldet `energie.summe` (Solar, Netz, Akku, Einspeisung und Hausverbrauch in kWh für einen Zeitraum, ohne Angabe heute) und `energie.tage` (Tageswerte der letzten 1 bis 60 Tage) an. Modul 19 bietet `hausfluss.fluesse`, `hausfluss.bilanz` und `hausfluss.quote` weiter an
- **Modul 4 · Gerätestrom:** Das Modul meldet `geraete.uebersicht` (Geräte mit Lauf-Status, Leistung und Tagessumme) und `geraete.laufend` (nur die laufenden) an
- **Kern:** Alle Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, und bei ausgeschaltetem Modul, fehlenden Sensoren oder ungültigen Angaben antworten sie mit „keine Antwort“ statt mit einem Fehler

### Hinweise
- Modul 3 rechnet seine Anzeige weiter in der Oberfläche; eine eigene Datenquelle im Kern folgt mit P3d, zusammen mit dem Umzug der Haus-Werte
- Abnehmer der Fähigkeiten folgen schrittweise

## [2026.12.2n17] - 2026-12-08

Siebzehnte next-Version nach Stabil 2026.12.1: Modul 16 und Modul 9 bieten dem Kern ihre Daten an (Neuaufbau P3b). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Modul 16 · Solar-Prognose:** Das Modul meldet im Kern die Fähigkeiten `solar.prognose` (Ertrag heute, morgen und Rest in kWh, Korrektur, bestes Drei-Stunden-Fenster) und `solar.stunden` (Erzeugung je Stunde für heute oder morgen) an und zieht sie beim Stoppen zurück
- **Modul 9 · Wetter & Warnungen:** Das Modul meldet `wetter.stufe` (höchste Warnstufe 0 bis 4), `wetter.warnungen` (eigene und amtliche Warnungen) und `wetter.vorhersage` (Stundenvorhersage aus dem Zwischenspeicher, ohne neuen Abruf) an
- **Kern:** Alle Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, und bei ausgeschaltetem Modul oder fehlenden Daten antworten sie mit „keine Antwort“ statt mit einem Fehler

### Hinweise
- Modul 13 (Batteriespeicher-Planung) hat noch keinen Datenteil, den es anbieten könnte; es folgt, sobald er steht
- Abnehmer der Fähigkeiten (zum Beispiel Wallbox, Hausfluss, Batterieplanung) folgen mit P3c

## [2026.12.2n16] - 2026-12-08

Sechzehnte next-Version nach Stabil 2026.12.1: Die Add-on-Verwaltung nimmt bei gleicher Version die Kopie mit dem höheren Build. Nur mit Sponsor Max nutzbar.

### Behoben
- **Add-ons:** Eine mitgelieferte Add-on-Kopie mit höherem Build wird nicht mehr von der gleich nummerierten Katalog-Kopie verdrängt; bisher blieb zum Beispiel beim Saugroboter der alte Kopf, obwohl Build 3 mitgeliefert war

## [2026.12.2n15] - 2026-12-08

Fünfzehnte next-Version nach Stabil 2026.12.1: Der Zustands-Chip im Kopf liegt nicht mehr auf dem Bild. Nur mit Sponsor Max nutzbar.

### Geändert
- **Startseite und Module 0 bis 21 · Köpfe:** Der Zustand steht als Chip neben dem Titel unter dem Bild und verdeckt das Motiv nicht mehr; lange Texte rutschen in eine eigene Zeile

### Hinweise
- Add-ons: Müllabfuhr Build 6 und Saugroboter Build 3 bringen den neuen Kopf mit; aus dem Katalog kommt er mit dem Update dieser Add-ons

## [2026.12.2n14] - 2026-12-08

Vierzehnte next-Version nach Stabil 2026.12.1: Alle Köpfe bekommen einen neuen Look mit großem Bild. Nur mit Sponsor Max nutzbar.

### Geändert
- **Startseite und Module 0 bis 21 · Köpfe:** Oben sitzt jetzt ein Bildstreifen mit einer gezeichneten Szene zum Modul (Haus mit Solardach, Wärmepumpe, Mülltonnen, Wallbox, Gewitterhimmel und so weiter), der Zustand liegt als Chip auf dem Bild. Darunter stehen Titel, die große Zahl in der Modulfarbe, Kennzahlen und Tasten auf dunklem Grund mit Rahmen in der Modulfarbe
- **Modul 17 · Müllabfuhr:** Der Kopf zeigt die vier Tonnen als Bild, die nächste Abholung steht groß darunter

### Hinweise
- Die Bilder bewegen sich ganz leicht; mit „Bewegung reduzieren“ im Gerät stehen sie still
- Der Weihnachtsschmuck (Lichterkette, Schnee, Kranz-Chip) liegt auf dem Bild; das Tablet-Layout ändert sich nicht
- Auf dem Desktop (ab 860 Pixel Breite) steht das Bild links über die ganze Höhe, Titel, Zahl und Kennzahlen rechts daneben
- Mit „Klassisch“ bleiben die alten Köpfe erhalten

## [2026.12.2n13] - 2026-12-08

Dreizehnte next-Version nach Stabil 2026.12.1: Modul 14 bietet seine Preise dem Kern an (Neuaufbau P3a). Nur mit Sponsor Max nutzbar, an der Oberfläche ändert sich nichts.

### Für Entwickler
- **Modul 14 · Tarif:** Das Modul meldet im Kern die Fähigkeiten `tarif.preis_jetzt` (Endpreis mit Stufe und Tagesschnitt), `tarif.verlauf` (Preisreihe ab jetzt) und `tarif.fenster` (günstigstes zusammenhängendes Fenster) an und zieht sie beim Stoppen zurück; andere Module können sie künftig über das Register abfragen
- **Kern:** Die Fähigkeiten sind nur lesend und gelten nur mit Sponsor Max in next; ohne Kern (beta, stabil) geschieht nichts, und ohne Preisreihe antworten sie mit „keine Antwort“ statt mit einem Fehler

### Hinweise
- Der Preisdienst, die Wallbox und alle Anzeigen rechnen unverändert; die Umstellung der Abnehmer (Module 16, 9 und 13) folgt in P3b

## [2026.12.2n12] - 2026-12-08

Zwölfte next-Version nach Stabil 2026.12.1: Die Köpfe von Modul 0 und Modul 19 im neuen Stil. Nur mit Sponsor Max nutzbar.

### Geändert
- **Modul 0 · Haus & Grundriss:** Der Kopf zeigt die Räume groß, Etagen, Fläche und offene Fenster als Kennzahlen, darunter Lampen, Plan-Check und Wetterhinweis als Tasten; Farbe, Symbol und Mini-Szene mit Grundriss wie bei den übrigen neuen Köpfen
- **Modul 19 · Hausfluss:** Der Kopf zeigt den Hausverbrauch groß, die Herkunft als Balken, Solar und Tagesverbrauch als Chips und den Sponsor-Hinweis als Chip; Farbe, Symbol und Mini-Szene mit fließenden Linien wie bei den übrigen neuen Köpfen

### Hinweise
- Das Lichtband bleibt mit „Klassisch“ erhalten; mit dem neuen Stil ersetzt der neue Kopf es, die Kacheln und das Haus darunter ändern sich nicht

## [2026.12.2n11] - 2026-12-08

Elfte next-Version nach Stabil 2026.12.1: Licht & Lampen, Abrechnungen und Saugroboter im neuen Stil. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 18 · Licht & Lampen:** Der Kopf zeigt die Lage groß (Lampen an, Räume), Kennzahlen für Lampen, Räume und Licht heute sowie die Ansichten Räume, Liste und Grundriss als Tasten
- **Modul 20 · Abrechnungen:** Der Kopf zeigt das erwartete Jahresergebnis groß, Guthaben oder Nachzahlung als Chip, die Preise und Kosten als Zeile und die Tasten für Zählerstand und Vertrag darunter
- **Modul 21 · Saugroboter:** Der Kopf zeigt den Zustand groß, Hinweise wie „Braucht Hilfe“ oder „fällig“ als Chip und Kennzahlen für Sauberkeit, Fahrten und Fläche
- **Alle drei Köpfe:** Eigene Farbe, Symbol und Mini-Szene wie bei den übrigen neuen Köpfen

### Hinweise
- Die Ringe je Sparte in Modul 20 und der Ring in Modul 21 entfallen im neuen Stil, die Werte stehen als Chips und Kennzahlen
- Mit „Klassisch“ und im Tablet-Modus bleiben die bisherigen Köpfe
- Add-ons: Licht & Lampen Build 12, Abrechnungen Build 5, Saugroboter Build 2

## [2026.12.2n10] - 2026-12-08

Zehnte next-Version nach Stabil 2026.12.1: Die Bilder in den neuen Köpfen sind auf dem Tablet nicht mehr riesig. Nur mit Sponsor Max nutzbar.

### Behoben
- **Alle neuen Köpfe · Tablet:** Die Mini-Szene im Hintergrund füllte auf breiten Bildschirmen fast den ganzen Kopf; sie ist jetzt auf eine feste Größe begrenzt und sitzt neben dem Symbol

### Hinweise
- Am Handy ändert sich nichts

## [2026.12.2n9] - 2026-12-07

Neunte next-Version nach Stabil 2026.12.1: Fenster & Heizung, Gerätestrom, Wetter, Sicherheit, Tarif und Solar-Prognose im neuen Stil, dazu Feinschliff an den Bannern. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 1 · Fenster & Heizung:** Der Kopf zeigt die Ersparnis von heute groß, den Stand der pausierten Räume als Chip, Kennzahlen für Pausenzeit, Wärme und Messräume sowie die bisherigen Hinweise (Sommermodus, Wetter-Anpassung, Solar) als Zeile
- **Modul 4 · Gerätestrom:** Der Kopf zeigt das Gesparte groß, laufende Geräte als Chip und darunter Durchläufe, Energie und Kosten
- **Modul 9 · Wetter & Warnungen:** Der Kopf zeigt die Lage in einem Satz, die Warnstufe als Chip und die ausgelösten Aktionen als Zeile
- **Modul 11 · Rauch- & Sicherheitsmelder:** Der Kopf zeigt die Lage, den Zustand als Chip und die Meldungen (Batterie, Erreichbarkeit, Prüfung) als Zeile
- **Modul 14 · Dynamischer Stromtarif:** Der Kopf zeigt den Preis jetzt groß, die Preisstufe als Chip und das Preisband darunter
- **Modul 16 · Solar-Prognose:** Der Kopf zeigt die erwartete Erzeugung groß, Tag oder Nacht als Chip und den Plan-Vergleich als Zeile
- **Alle sechs Köpfe:** Eigene Farbe, Symbol und Mini-Szene wie bei den übrigen neuen Köpfen

### Behoben
- **Alle neuen Köpfe · Animation:** Der Kreis um das Symbol pulste ungleichmäßig und wurde am Rand abgeschnitten; er leuchtet jetzt gleichmäßig auf und ab, Symbol und Statuspunkt laufen im selben Takt
- **Modul 15 · Wartung:** Der Titel stand doppelt im Banner („Wartung“ als Überschrift und als große Zahl); jetzt erscheint er nur einmal
- **Modul 15 · Wartung:** Bei genau einem Termin steht „1 Termin“ statt „1 Termine“

### Für Entwickler
- `_s2Hero()` lässt die große Zahl weg, wenn sie nur der Anfang des Titels wäre (gilt für alle Module mit gemeinsamem Banner)

### Hinweise
- Mit „Klassisch“ und im Tablet-Modus bleiben die bisherigen Köpfe mit Szene
- Bei Modul 4 fällt der antippbare Ring im Kopf weg, die Zahlen stehen in den Kacheln darunter
- Bei Modul 16 fehlt der Sonnenbogen im Kopf

## [2026.12.2n8] - 2026-12-07

Achte next-Version nach Stabil 2026.12.1: Energie und Elektroauto im neuen Stil, dazu ein lebendiger Look für alle neuen Köpfe. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 3 · Energie:** Der Kopf zeigt bei „Startseite: Neu“ den Hausverbrauch groß, den Netzzustand als Chip und Kennzahlen für Solar, Autarkie oder Deckung und Batterie; die Bilanz steht als Zeile darunter
- **Modul 8 · Elektroauto:** Der Kopf zeigt Ladestand mit Ziel, Zustand als Chip und Kennzahlen für Sonne, Reichweite, Modus und Hausanschluss
- **Alle neuen Köpfe · Look:** Jedes Modul hat eine eigene Farbe mit sanftem Verlauf, ein Symbol im leuchtenden Kreis und eine dezente Mini-Szene im Hintergrund (Startseite, Modul 2, 3, 8, 17 und alle Module mit gemeinsamem Banner)
- **Alle neuen Köpfe · Bewegung:** Der Kreis um das Symbol pulst leise, der Statuschip bekommt einen blinkenden Punkt, Energiefluss-Linien in der Szene laufen. Bei „Bewegung reduzieren“ im System steht alles still

### Für Entwickler
- Neue Tabelle `S2LOOK` (Farbe, Symbol, Szene je Modul-Kürzel) in `03n-stile-start-neu.js`; `_s2Modkopf()` und `_s2Hero()` nehmen das Kürzel entgegen, `_s2Look()` gibt den Eintrag an Add-ons weiter

### Hinweise
- Der Ring in Modul 3 ist jetzt eine Kennzahl; antippen schaltet wie bisher zwischen Autarkie und „gedeckt jetzt“ um
- Im Tablet-Modus und mit „Klassisch“ bleiben die bisherigen Köpfe mit Szene
- Modul 17 (Add-on, Build 5) nutzt denselben Look

## [2026.12.2n7] - 2026-12-07

Siebte next-Version nach Stabil 2026.12.1: Kopfleiste mit Next-Plakette. Nur mit Sponsor Max nutzbar.

### Neu
- **Kopfleiste · Next:** Plakette „NEXT | Version“ in einer eigenen Zeile unter dem Titel, daneben „nur Sponsor Max“ und der Lab-Chip; das Logo bekommt einen blauen Ring

### Behoben
- **Kopfleiste:** Die Version war auf dem Handy abgeschnitten („Next 2026….“)

### Hinweise
- Stabil und Beta zeigen die Kopfleiste unverändert

## [2026.12.2n6] - 2026-12-07

Sechste next-Version nach Stabil 2026.12.1: Weihnachtsdesign auch am Banner von Modul 17. Nur mit Sponsor Max nutzbar.

### Behoben
- **Modul 17 · Weihnachten:** Der Banner im neuen Stil zeigte keine Lichterkette und keinen Advents-Chip; beides erscheint jetzt wie an den anderen Köpfen

## [2026.12.2n5] - 2026-12-07

Fünfte next-Version nach Stabil 2026.12.1: Weihnachtsdesign an den neuen Köpfen. Nur mit Sponsor Max nutzbar.

### Neu
- **Weihnachten · neuer Stil:** Die Köpfe der Startseite und der Module bekommen im Advent die Lichterkette und den Advents-Chip mit Countdown; Schnee nur auf der Startseite

### Hinweise
- Es gelten die Saison-Einstellungen „Lichter“, „Countdown“ und die Schneestärke wie bisher

## [2026.12.2n4] - 2026-12-07

Vierte next-Version nach Stabil 2026.12.1: das gemeinsame Banner aller Module im neuen Stil. Nur mit Sponsor Max nutzbar.

### Neu
- **Alle Module mit gemeinsamem Banner:** Bei „Startseite: Neu“ zeigt es Titel, Zustand als Chip, große Zahl und Zusatzangaben als Pillen statt der Karte mit Logo-Feld

### Für Entwickler
- Neuer Baustein `_s2Hero()`; `_modHero()` leitet in Next dorthin um, `_s2Modkopf()` bekommt eine große Zahl

### Hinweise
- Module mit eigenem Banner (zum Beispiel 3, 8, 17, 19) folgen einzeln; mit „Klassisch“ bleibt alles wie bisher

## [2026.12.2n3] - 2026-12-07

Dritte next-Version nach Stabil 2026.12.1: Modul 2 im neuen Stil. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 2 · Warmwasser:** Der Kopf zeigt bei „Startseite: Neu“ Statuschip und vier Kennzahlen (Speicher oben, Duschen, Zirkulation, PV-Überschuss oder Rücklauf); die Knöpfe Aufheizen, Zirkulation und Abwesend bleiben

### Geändert
- **Kennzahl „Außen“:** Kennzahlen ohne Modul (zum Beispiel Außentemperatur) sind reine Anzeige und öffnen nichts mehr

### Für Entwickler
- Neuer Baustein `_s2Modkopf()` für Modulköpfe; `_s2Kz()` mit `null` als Ziel zeigt nur an

### Hinweise
- Mit „Klassisch“ bleibt die Karte mit Speicher-Grafik wie bisher

## [2026.12.2n2] - 2026-12-07

Zweite next-Version nach Stabil 2026.12.1: Modul 17 im neuen Stil. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 17 · Müllabfuhr:** Der Banner oben zeigt bei „Startseite: Neu“ Statuschip, große Überschrift und Knöpfe aus den gemeinsamen Bausteinen statt der Straßenszene

### Für Entwickler
- Das Add-on nutzt `_s2On()` und `_s2Chip()` des Kerns; Build 4 von Modul 17

### Hinweise
- Mit „Klassisch“ bleibt der Banner mit Szene wie bisher

## [2026.12.2n1] - 2026-12-07

Next-Version (nur Sponsor Max) auf Basis von `2026.12.1n21`, jetzt mit dem Stand der stabilen `2026.12.1`. Inhaltlich gleich wie `2026.12.1n21`.

### Geändert
- **Versionsnummer:** next zählt ab jetzt mit `2026.12.2n…` weiter. Mit `2026.12.1n…` wurde die stabile `2026.12.1` als Update angeboten, weil eine next-Version als älter gilt als die stabile Version mit derselben Nummer.

### Für Entwickler
- `main` (stabil `2026.12.1`) in `next` übernommen. Alle Code-Änderungen aus `main` waren schon enthalten; neu sind nur die Changelog-Einträge `2026.11.5.1` bis `2026.12.1` und die Banner in `docs/`.

### Hinweise
- Wer `2026.12.1` (stabil) schon eingespielt hat, kommt über dieses Update zurück zu next.

## [2026.12.1.11] - 2026-12-13

Hotfix für Stabil 2026.12.1: sechs kleine Verbesserungen aus der Rückmeldung eines Testers.

### Neu
- **Modul 8 · Automarken:** Škoda, Tesla, Hyundai, Kia, Renault, Cupra, Seat, Volvo, Polestar, Opel, Ford und Porsche stehen zusätzlich zur Auswahl. Bei „Andere“ lässt sich eine eigene Marke eintragen (bis 20 Zeichen).
- **Modul 4 · „Läuft dauerhaft, nicht verschiebbar“:** Je Gerät einstellbar. Solche Geräte (Kühlschrank, Pumpe, Router) bekommen keine Verschiebe-Empfehlung mehr und zählen nicht in die Tarif-Fenster. Läuft ein Gerät im Schnitt länger als 20 Stunden am Stück, schlägt die App die Einstellung selbst vor.
- **Startseite · Akku-Schwelle je Melder:** Statt der festen 15 % lässt sich je Akku eine eigene Schwelle wählen (5, 10, 15 oder 20 %), z. B. für NiMH-Akkus mit 1,2 V, die auch voll nur wenig anzeigen. Direkt am Hinweis gibt es „Erst ab 5 %“. „Nie melden“ gilt weiterhin dauerhaft je Akku.

### Geändert
- **Modul 16 · Startempfehlung:** Eine Empfehlung für Waschmaschine, Trockner, Spülmaschine, Auto oder Boiler erscheint nur noch, wenn die erwartete Sonnenmenge mindestens die Hälfte des Bedarfs je Lauf deckt (mindestens 0,5 kWh). Sonst entfällt der Hinweis „gut für Waschen und Laden“.
- **Hausfluss (Modul 19):** Ohne Sponsor-Schlüssel ist der Schalter ausgegraut und mit „Nur für Sponsoren“ beschriftet. Ein Tipp öffnet weiterhin den Sponsor-Dialog.
- **Modul 14 · Preisdiagramm:** „Normal“ ist jetzt graublau, „Sonne“ bleibt gold. Die Legende nennt „Sonne (Modul 16)“.

## [2026.12.1.10] - 2026-12-13

Hotfix für Stabil 2026.12.1, nach der Rückmeldung eines Testers mit zwei Balkonkraftwerken und dynamischem Tarif.

### Behoben
- **Modul 16 · mehrere Anlagen:** Zwei Forecast.Solar-Einträge (zwei Balkonkraftwerke) zählten nur dann beide, wenn beide im Energie-Dashboard unter „Solar“ standen. Stand dort nur einer, zeigte Modul 16 nur dessen Wert (z. B. 0,3 statt etwa 0,7 kWh). Jetzt zählen weitere Anlagen desselben Dienstes mit. Anlagen anderer Dienste (z. B. Solcast) bleiben draußen, weil sie dasselbe Dach doppelt zählen könnten. Wer die Anlagen von Hand wählt, behält seine Auswahl
- **Modul 4 · Gerätestrom mit dynamischem Preis:** Die Kosten je Gerät und die Ersparnis wurden mit dem Festpreis aus den Haus-Werten gerechnet, auch wenn in Modul 14 ein dynamischer Tarif (Tibber oder Preis-Sensor, z. B. Octopus in Viertelstunden) läuft. Jetzt gilt: ein in den Haus-Werten gewählter Preis-Sensor, sonst der aktuelle Preis aus Modul 14, sonst der Festpreis. Fehlt der Preis für eine Viertelstunde, gilt für sie der Festpreis. Auch der Speicher-Mischpreis, der Coach und der Wächter nutzen jetzt diesen Preis. Bereits gespeicherte Tageswerte bleiben unverändert
- **Modul 14 · „Lohnt sich dein Tarif?“:** Ohne eigenen Vergleichspreis wurde gegen den Standardwert aus den Haus-Werten gerechnet, und schon am ersten Tag standen „Mehrkosten“ da. Jetzt erscheint das Ergebnis erst, wenn ein eigener Vergleichspreis eingetragen ist und mindestens 7 Tage Daten vorliegen. Davor zeigt die Karte „Tag x von 7“ und einen Hinweis. Die Kachel „Gespart im Monat“ und der Sensor „Ersparnis Monat“ bleiben bis dahin leer

## [2026.12.1.9] - 2026-12-12

Ergänzung für Stabil 2026.12.1: Die Versions-Statistik meldet die Sponsor-Stufe, das Dashboard zählt Sponsoren.

### Neu
- **Versions-Statistik · Sponsor-Stufe (Schema 4):** Die anonyme Meldung enthält ein Feld mehr: `tier` mit genau einem der drei Wörter `none`, `sponsor` oder `max`. Kein Name, kein Schlüssel, kein GitHub-Konto. Tagesschlüssel aus dem Adventskalender und der Entwickler-Zugang zählen nicht mit. Der Dialog „Gesendete Daten“ und die Datenschutz-Erklärung zeigen das Feld.
- **Statistik-Worker Build 20 · Sponsor-Zahlen:** Im Reiter Versionen stehen jetzt die Anzahl der Sponsor- und Sponsor-Max-Installationen (mit Zugängen und Abgängen der Woche), der Sponsor-Anteil, wie viele Sponsor-Max die next-Version nutzen, die Stufen-Balken inklusive „noch keine Angabe“ und ein 12-Wochen-Verlauf mit CSV-Export. Nur Zahlen, nie eine Kennung. Vor dem Veröffentlichen einmal `migrate-build20.sql` ausführen.

## [2026.12.1.8] - 2026-12-11

Hotfix für Stabil 2026.12.1: Bilder im Support-Chat auch in Safari.

### Behoben
- **Support-Chat · Bild anhängen in Safari:** Auf iPhone, iPad und Mac öffnete sich zwar die Bildauswahl, das gewählte Bild kam aber nicht im Chat an. Das Auswahlfeld hängt jetzt kurz im Dokument, so wie Safari es braucht. Gleich behoben beim CSV-Import in Modul 8 und bei den Grundriss-Paketen

## [2026.12.1.7] - 2026-12-11

Hotfix für Stabil 2026.12.1: Ring in den Kacheln von Modul 16.

### Behoben
- **Modul 16 · Ring in den Kacheln:** Am Handy saß der Fortschrittsring in „Heute erzeugt“ und „Treffsicherheit“ zu klein und nach links oben verrutscht über dem Bild. Er umschließt das Bild jetzt sauber
- **Statistik-Server (Build 18, im Ordner statistik-worker):** Fehler zählen unter der Version, in der sie wirklich auftraten – ein behobener Fehler galt sonst als „wieder da“, wenn er noch in der alten Version passiert war und erst der nächste Tagesbericht die neue Version trug. Außerdem nimmt der Server jetzt auch next-Versionen an (Statistik, Fehlerberichte, Fehlerprotokoll, Umfragen). Wird mit `npx wrangler deploy` veröffentlicht; an der Integration selbst ändert sich dadurch nichts

## [2026.12.1.6] - 2026-12-10

Hotfix für Stabil 2026.12.1.

### Behoben
- **Messwerk · Außentemperatur der Räume:** Nutzten Räume einen anderen Außenfühler als das Haus, kam je Raum eine eigene Meldung „… weicht vom Haus ab“. Bei zwei gleich benannten Sensoren (z. B. eine Wetterstation über zwei Integrationen) stand dort „Ecowitt WS90 Temperatur statt Ecowitt WS90 Temperatur“, und die vielen Meldungen verdrängten andere Hinweise. Jetzt kommt ein gemeinsamer Hinweis mit den Raumnamen; gleich benannte Sensoren werden mit ihrer Entitäts-ID gezeigt
- **Haus › Wetterquelle:** Bei Außentemperatur stand „Automatisch“, obwohl ein Sensor gewählt war, wenn dessen Name kein „Außen“, „Outdoor“ o. Ä. enthielt (z. B. „Ecowitt WS90 Temperatur“). Der gewählte Sensor steht jetzt immer in der Auswahl, angeboten werden alle Temperatursensoren (Wetterstationen zuerst); gleich benannte Sensoren tragen ihre Entitäts-ID. Beim Wind-Sensor ebenso

## [2026.12.1.5] - 2026-12-10

Hotfix für Stabil 2026.12.1.

### Behoben
- **Modul 20 · Energie-Dashboard-Check (1.6 Build 5):** Die Einspeisevergütung (`sensor.strom_waerme_abrechnung_verguetung_einspeisung`) stand in der Karte „Home Assistant & Energie-Dashboard“ immer auf „nicht genutzt“, obwohl sie im Energie-Dashboard als Einspeisepreis eingetragen war. Neuere Home-Assistant-Versionen speichern den Einspeisepreis als `entity_energy_price_export` am Netz-Eintrag; das wird jetzt erkannt, ebenso ein fester Einspeisepreis

## [2026.12.1.4] - 2026-12-09

Hotfix für Stabil 2026.12.1: Fenster-offen-Benachrichtigung ohne Fehlerbericht bei fehlendem Dienst.

### Behoben
- **Modul 1 · Fenster-offen-Benachrichtigung:** War im Raum ein Benachrichtigungsdienst gewählt, den es nicht mehr gibt (z. B. nach dem Neueinrichten der Handy-App heißt `notify.mobile_app_…` anders), brach das Senden mit „ServiceNotFound“ ab und erzeugte einen Fehlerbericht. Der fehlende Dienst wird jetzt übersprungen, die übrigen Dienste bekommen die Nachricht weiter. Im Raum erscheint ein Hinweis, den Dienst in den Raum-Einstellungen neu zu wählen

## [2026.12.1.3] - 2026-12-09

Hotfix für Stabil 2026.12.1: Zeitreise in Modul 19 und Kacheln mit langem Text.

### Behoben
- **Modul 19 · Zeitreise und Neue Ansicht:** Die Knöpfe „‹“, „›“, „Heute“ und „Tag abspielen“ reagierten nicht, ebenso die Umschalter in „Blick nach vorn“ sowie Verschieben und Zurücksetzen der Kreise beim Anordnen. Die Klicks wurden nicht an Modul 19 weitergegeben – jetzt funktionieren alle
- **Startseite · Kacheln mit langem Text:** Seit der letzten Korrektur lief ein langer Text wie „−104 € Nachzahlung erwartet“ (Abrechnung) über den Kachelrand hinaus. Die Korrektur gilt jetzt nur noch für Zahlen neben einer Grafik, lange Texte brechen wieder um

## [2026.12.1.2] - 2026-12-09

Hotfix für Stabil 2026.12.1: Kopfleiste am Handy wieder deckend.

### Behoben
- **Kopfleiste am Handy deckend:** Mit den Sponsor-Farbthemen „Meer“ und „Abend“ war die Kopfleiste halb durchsichtig. Seit sie unterhalb der Statusleiste stehen bleibt (2026.12.1.1), schienen Inhalte beim Scrollen deutlich durch, und am iPhone wurden Diagramm-Säulen sogar darüber gezeichnet. Die Kopfleiste hat jetzt eine feste Grundfarbe unter dem Farbverlauf, liegt immer obenauf, und der Streifen unter der Statusleiste ist in Hintergrundfarbe gefüllt. Am Desktop ändert sich nichts

## [2026.12.1.1] - 2026-12-09

Hotfix für Stabil 2026.12.1: zwei Anzeigefehler am Handy.

### Behoben
- **Kopfleiste am iPhone (HA-App):** Beim Scrollen blieb die Kopfleiste halb unter der Statusleiste (Uhrzeit, Akku) stehen, und Inhalte schienen durch. Sie bleibt jetzt unterhalb der Statusleiste stehen, der Streifen darüber ist in Kopfleisten-Farbe gefüllt. Am Desktop ändert sich nichts
- **Startseite · Werte in Kacheln vollständig:** Werte wie „14 Räume“, „0,4 kW“ oder „43,2 ct“ wurden neben einer Grafik mit „…“ abgeschnitten. Der Wert steht jetzt immer ganz da, die Grafik daneben wird bei Bedarf kleiner

## [2026.12.1] - 2026-12-07

Erstes Update im Dezember 2026. Ausgewählte Teile aus den Testversionen `2026.12.1b1` bis `2026.12.1b51`: Modul 19 Hausfluss mit neuer Ansicht und Fluss-Rechner im Backend, Speicherkosten in Modul 4, Ausbau von Modul 17, weitere Preis-Positionen in Modul 20 und zwei Verbesserungen in Modul 1. Enthält alle Korrekturen aus `2026.11.5.1` bis `2026.11.5.9`.

### Neu
- **Modul 19 · Hausfluss v1.2 „Fundament“:** Die Flüsse werden im Backend gerechnet und kommen fertig ins Dashboard (ruhiger, weniger Last am Tablet). Werte werden über rund 10 Sekunden geglättet, eine Linie erscheint ab 30 W. Eine Bilanz-Prüfung meldet verdrehte Vorzeichen, Kacheln aus dem Schnellstart folgen den Haus-Werten (Einstellungen → Haus → Energiequellen), neue Sensoren für Automationen (Hausverbrauch, Solar, Netz, Autarkie, Eigenverbrauch, Bilanz). Fällt der Rechner aus, rechnet das Dashboard wie bisher selbst.
- **Modul 19 · v1.3 „Optik 2.0“:** Teilchen auf den Linien (Anzahl und Tempo folgen der Leistung), ein gemeinsamer Zeichen-Takt, Detail-Blatt beim Antippen einer Kachel, Mini-Sankey „Heute“ und Muster statt nur Farbe für Farbsehschwäche. Standard bleibt „Wie bisher“.
- **Modul 19 · v1.4 „Verbindungen“:** Strompreis am Netz-Symbol mit Einordnung günstig/mittel/teuer, Weg in Modul 3, Ladeart aus Modul 8 am Auto-Symbol, Akku-Modus (PV laden, Halten, Haus aus Batterie, Netzladen) mit optionalem Ziel-Ladestand, Ladestand des Akkus in Prozent.
- **Modul 19 · v1.5 „Neue Ansicht“ (zur Auswahl):** Quellen als Kreise über dem Haus, Verbraucher als Karten mit Herkunftsbalken, Jetzt-Tipp, „Heute: woher → wohin“, Zeitreise mit Tag wählen, Abspielen und Prognose-Linie aus Modul 16, „In 2 Stunden“ (Blick nach vorn) und erklärte Netzbezug-Spitzen. Auch auf dem Handy und in der Wand-Ansicht. Einschalten unter Einstellungen → Linien → „Ansicht am Computer“.
- **Modul 19 · Startseite:** Neue Kompaktkarte „Hausfluss“ und eine Kachel mit „Haus jetzt · % eigen · Akku %“. In der Ruhe-Ansicht eine Statuszeile wie „Haus läuft aus dem Akku · reicht bis 18:24“ (neues Feld „Kapazität (kWh)“ am Akku). Im Strom-Reiter zeigt jeder Verbraucher, woher sein Strom kam.
- **Modul 4 · Speicherkosten „Automatisch“:** Der Speicher wird nicht mehr als gratis gerechnet. Sonnenstrom zählt mit der Einspeisevergütung, Netzstrom mit dem Strompreis, dazu der Verlust (Standard 90 %). Neue Kachel „Speicher kostet aktuell“. Wer „Fester Wert“ oder „Kostenlos“ nutzt, behält seine Einstellung und bekommt nur einen Tipp.
- **Modul 17 · Müllabfuhr:** Sensor je Abfallart (z. B. Waste Collection Schedule), Sensor-Prüfung, Einrichtungs-Hilfe, „Zustand der Quellen“, „Titel testen“ und Einstellungen in fünf Reitern. Meldung unter „Reparaturen“, wenn eine Quelle ausfällt.
- **Modul 20 · Abrechnungen:** Weitere Positionen im Preis (Netznutzung, Anbietergebühr, Reduzierung §14a EnWG, eigene Positionen) je Tag, Monat oder Jahr. Die Summe fließt in Kosten, Hochrechnung und Rechnungsprüfung ein.
- **Modul 1 · „Heizung unverändert lassen“:** Neue Wahl bei „Aktion bei offenem Fenster“, je Raum, z. B. für eine träge Fußbodenheizung. Bestehende Räume ändern sich nicht.
- **Fehlerprotokoll · Tagesprotokoll:** Wer Fehlerberichte sendet, kann zusätzlich einmal am Tag ein bereinigtes Tagesprotokoll erlauben (Einstellungen → System → Fehlerprotokoll, eigene Frage, Standard aus). Auf dem Server liegt je Kennung nur eine Datei, nach 30 Tagen wird sie gelöscht.

### Behoben
- **Modul 1:** Thermostate im Modus „heat_cool“ (z. B. manche Tuya-Raumthermostate) wurden bei offenem Fenster nicht abgesenkt und folgten weder Zeitplan noch Abwesenheit.
- **Modul 17:** Ein gemeinsamer Abholtermin wie „Papier / Gelber Sack“ gilt jetzt für alle genannten Abfallarten.
- **Modul 19:** Kein Flackern der Kreise mehr, Kreise und Beschriftungen bleiben im Rahmen, Detail-Blatt öffnet ohne „Fehler bei efxdet“, Advents-Chip überdeckt das Haus nicht mehr.
- **Seitenposition:** Beim Neuaufbau einer Seite bleibt die Scrollposition erhalten.

### Für Entwickler
- Neu `hausfluss_logic.py` (ohne Home Assistant) mit Tests, Live-Abo `fenster_heizung/ef_live`.
- Die Statistik-Worker-Teile von Build 15 und 16 sind seit `2026.11.5.9` in `main`; die Migration `migrate-build15.sql` muss vor dem Tagesprotokoll ausgeführt sein.

### Hinweise
- **Noch in der Beta:** Modul 10 Garten & Bewässerung, Garantien und Geräte aus der Haus-Akte sowie „Raumsensor ans Thermostat senden“ bleiben Testversion.
- **Modul 19:** Die Neue Ansicht ist eine Auswahl, Standard bleibt „Brett (wie bisher)“. Modul 19 bleibt nur für Sponsoren.
- Nach dem Update Home Assistant neu starten und die Seite neu laden.

## [2026.11.5.9] - 2026-12-05

Ergänzung zu `2026.11.5.8`.

### Neu
- **Umfragen mit Screenshots:** Fragen können jetzt bis zu drei Bilder zeigen, z. B. von einer neuen Funktion. Antippen vergrößert das Bild. Home Assistant holt die Bilder vom Statistik-Server.

## [2026.11.5.8] - 2026-12-04

Ergänzung zu `2026.11.5.7`.

### Geändert
- **Modul 8:** „Hausbatterie und Strompreis“ ist gegliedert in „Hausakku“, „Günstiger Strom“ und „Teurer Strom“. Zugehörige Werte sind eingerückt.
- **Modul 8:** Die Einstellung „Höchster Preis“ unter „Bei günstigem Preis mit Netzstrom laden“ heißt jetzt „Günstig bis“. So wird sie nicht mehr mit der Preissperre verwechselt. Die Funktion ist unverändert.

## [2026.11.5.7] - 2026-12-04

Korrektur zu `2026.11.5.6`.

### Sicherheit
- **Fehlerberichte:** Die Meldung eines anderen Dienstes konnte Zugangsdaten enthalten (z. B. den Anmeldeschlüssel von Tado) und so in die Fehler-Statistik gelangen. Schlüssel, Passwörter und Abfrage-Teile von Adressen werden jetzt aus Fehlerberichten, Diagnoseprotokoll, Support-Bericht und auf dem Statistik-Server entfernt. **Wer Tado nutzt und Fehlerberichte sendet, sollte Tado in Home Assistant neu anmelden.**

### Behoben
- **Modul 1:** Ist die Tado-Cloud nicht erreichbar, gilt das nicht mehr als Programmfehler. Der Befehl wird später wiederholt (Fehler-ID 17e961a1b5b3).

### Geändert
- **Modul 8:** Der Schalter „Netzstrom nur bei günstigem Preis“ heißt jetzt „Bei günstigem Preis mit Netzstrom laden“. Die Funktion ist unverändert.

## [2026.11.5.6] - 2026-12-04

Ergänzung zu `2026.11.5.5`.

### Neu
- **Modul 8 · Preissperre:** Über einer frei wählbaren Grenze (1 bis 200 ct/kWh) wird nicht mit Netzstrom geladen. Sonnenüberschuss lädt weiter, „Sonne + Netz“ verhält sich dann wie „Sonne“, ohne Nachlauf aus dem Netz. „Voll“ und Schnellstart werden nie gesperrt. „Trotzdem laden“ hebt die Sperre bis zum Abstecken auf. Ladeplan und Standard-Abfahrt bleiben gesperrt und warnen (Anzeige und Meldung „Ladeplan“), wenn das Ziel nicht erreicht wird; mit „Ladeplan darf die Sperre durchbrechen“ laden sie trotzdem. Ohne Strompreis greift die Sperre nicht. Standardmäßig aus: Einstellungen in Modul 8 › Hausbatterie und Strompreis.

## [2026.11.5.5] - 2026-12-01

Korrektur zu `2026.11.5.4`.

### Behoben
- **Modul 20 Abrechnungen:** Beim Eingeben im Dialog konnte in seltenen Fällen „TypeError: undefined is not an object“ auftreten (Fehler-ID 5bd51e6dded3), wenn der Dialog gerade neu aufgebaut wurde oder ein Eingabefeld keinen Namen hatte. Solche Eingaben werden jetzt übergangen.

### Geändert
- **Fehlerprotokoll:** Bei Fehlern der Oberfläche bleibt der Name der fehlenden Eigenschaft in der Meldung stehen (z. B. „evaluating 'm.f'“). Das ist Programmcode und keine persönliche Angabe. Bisher wurde er zu „…“ gekürzt, und der Fehler ließ sich nicht eindeutig zuordnen. Texte, Zahlen, Adressen und Entitäten werden weiter entfernt.

## [2026.11.5.4] - 2026-12-01

Korrektur zu `2026.11.5.3`.

### Entfernt
- **Wunsch des Monats.** Die Karte „Wunsch des Monats“ im Sponsor-Bereich (Lounge), der Knopf „Wunsch des Monats“ / „Jetzt abstimmen“ im Kopf und der Eintrag in der Extras-Liste sind weg. Damit entfällt auch das Laden von `wunsch.json` und der GitHub-Stimmen. Energie-Coach, Monatsbericht und Abzeichen bleiben unverändert.

## [2026.11.5.3] - 2026-12-01

Korrektur zu `2026.11.5.2`.

### Behoben
- **Weihnachts-Theme fehlte bei Modul 0, 9, 11, 14, 17, 18 und 19.** Diese Module haben eigene Banner, an die sich die Deko nicht hängte. Jetzt bekommen auch sie die Lichterkette, den Schnee (wenn eingeschaltet) und den Kranz-Chip mit Countdown. Der Chip steht in der Chip-Reihe, sonst oben rechts im Banner; ein Tipp darauf öffnet den Adventskalender.

## [2026.11.5.2] - 2026-11-30

Korrektur zu `2026.11.5.1`.

### Behoben
- **Fenster & Heizung: Thermostat blieb nach dem Lüften auf 5 °C.** Drei Ursachen sind behoben: (1) Ein Thermostat, das beim Schließen des Fensters kurz nicht erreichbar war, wurde vergessen und nie zurückgestellt; er bleibt jetzt vorgemerkt und wird jede Minute (bis zu zwei Stunden) erneut versucht. (2) Ging der Heizungs-Sensor zwischendurch auf „aus“, blieben die Thermostate auf Absenkung; sie werden jetzt trotzdem zurückgestellt. (3) Übernimmt ein Gerät den Befehl nicht (manche Homematic-, Shelly- und Danfoss-Thermostate), wird 90 Sekunden später geprüft und der Zielwert erneut gesendet; vom Nutzer verstellte Werte bleiben unberührt. Alles steht im Fehlerprotokoll.

## [2026.11.5.1] - 2026-11-30

Korrektur zu `2026.11.5`.

### Behoben
- **Modul 20 · Abrechnungen:** Was du im Vertragsdialog (und in den anderen Dialogen von Modul 20) gerade tippst, ging verloren, wenn sich im Hintergrund die Daten aktualisierten. Eingaben werden jetzt sofort gemerkt, und das Feld mit dem Cursor bleibt beim Neuaufbau aktiv.

## [2026.11.5] - 2026-11-30

Die neue stabile Version nach 38 Testversionen: Tablet-Modus neu aufgebaut, Modul 0 „Haus & Grundriss“ ausgebaut, Zusatzheizung bei Frost, Rückmeldung zu gemeldeten Fehlern und Umfragen. Enthält alle Korrekturen aus 2026.11.4.6 bis 2026.11.4.14.

### Neu
- **Tablet-Modus neu aufgebaut:** Alle Module passen ohne Scrollen auf eine Seite, mit einer Leiste an der Seite (hochkant unten), Reitern je Modul und einer Startseite. Dazu Ruhebilder (Uhr, Energie, Hausfluss, Wetter-Szene bei Warnung), Nachtruhe mit Zeitraum, wählbare Startseite, Display-Schalter auch als Licht (zum Beispiel Kiosk Satellite) und neue Tablet-Einstellungen.
- **Modul 0 · Haus & Grundriss (Beta):** Baukasten im Vollbild mit Werkzeugleiste, Katalog mit Suche und Favoriten (96 Gegenstände), Spiegeln, Ausrichten, Material und Farbe, Hilfslinien, Böden und Raumhöhe mit Dachschräge. Vorlagen zum Start (Wohnung, Reihenhaus, Doppelhaushälfte, Bungalow), Suche „Wo ist …?“, Notfallplan zum Drucken, Nebengebäude, Keller und Dachboden, Schnitt-Ansicht, Plan-Stil „Karte“, Möbelliste mit CSV und Größen-Varianten. Der Plan verbindet sich mit Rollläden, Luft, Wartung, Gerätestrom, E-Auto, Saugroboter, Kameras und NFC-Tags.
- **Modul 0 · Sponsor Max:** Zeitreise, Belegung, WLAN-Abdeckung, Leitungen in der Wand mit Wandansicht, Gegenstands-Pakete und Fahrzeuge. Sie sind jetzt Addons unter Einstellungen › Addons und werden bei Bestandsnutzern einmal automatisch installiert.
- **Modul 1 · Zusatzheizung bei Frost:** Je Elektroheizer wählbar: PV-Überschuss, Frost oder beides. Mit Sicherheitsabfrage, Höchstdauer, Netzleistungs- und Preisgrenze.
- **Fehlerprotokoll mit Rückmeldung:** Gemeldete Fehler zeigen ihren Status (offen, in Arbeit, behoben in …). Berichte enthalten Modul und Stelle im Code. Eine alte, nicht neu geladene Seite erzeugt keine falschen Berichte mehr, und nach einem Update erscheint „Neu laden“.
- **Umfragen:** Der Entwickler kann kurze Fragen stellen. Mitmachen ist freiwillig, zwei Schalter in Einstellungen › System › Umfragen.
- **Neues Icon „Flammen-Blitz“** und neues Banner, README neu sortiert.
- **Hintergrundbilder als Dateien:** Die Etagenbilder von Modul 0 liegen als Dateien im Ordner `.storage/fenster_heizung_bg`. Der Plan-Speicher bleibt klein, vorhandene Bilder werden automatisch übernommen.

### Geändert
- Modul 1 ordnet Plan-Räume auch über Sensoren und Bereiche zu, wenn der Name nicht passt.

### Behoben
- **Modul 0 · Hintergrundbilder:** Ein Bild verlässt den Plan-Speicher erst, wenn seine Datei sicher geschrieben ist. Nicht mehr genutzte Dateien bleiben 30 Tage liegen.
- **Modul 0 · Heizkörper und Fenster:** Länge und Tiefe eines Heizkörpers sowie der zweite Kontakt für die Kippstellung gehen beim Speichern nicht mehr verloren.
- **Modul 0 · Raum-Sensoren:** Das Ein- und Ausschalten ist nur Administratoren erlaubt.
- **Modul 20 Abrechnungen:** Absturz bei der Eingabe im Vertragsdialog (aus 2026.11.4.14).
- Alle Korrekturen aus 2026.11.4.6 bis 2026.11.4.13 (siehe unten).

### Hinweis
- Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen). Deine Einstellungen bleiben erhalten.
- Der Tablet-Modus und die Zusatzheizung bei Frost sind im Browser mit Beispieldaten und mit simuliertem Home Assistant getestet, noch nicht auf einem echten Tablet oder mit einem echten Heizer. Die Zusatzheizung schaltet einen Elektroheizer auch ohne Aufsicht ein: nur Geräte nutzen, die der Hersteller dafür freigibt, und an der Steckdose zusätzlich ein automatisches Aus einstellen.

## [2026.12.1n21] - 2026-12-06

Einundzwanzigste next-Version: Korrekturen für die Neue Ansicht von Modul 19 auf dem Handy. Nur mit Sponsor Max nutzbar.

### Geändert
- **Modul 19 · Banner auf dem Handy:** Der Advents-Chip (Weihnachts-Theme) sitzt links unter dem Wert und liegt nicht mehr über dem Haus-Kreis
- **Modul 19 · Heute: woher → wohin:** Nur noch größere Abschnitte tragen ihren Namen am Balken, kleinere stehen als Legende darunter. Nichts liegt mehr übereinander
- **Modul 19 · Blick nach vorn:** Klarere Beschriftung („Hausverbrauch in 2 h“, „Sonne in 2 h“, „Akku entlädt · dann 6 %“ statt „Haus erwartet“ und „entlädt → 6 %“), kürzere Fußzeile mit mehr Abstand
- **Seitenposition:** Beim Neuaufbau einer Seite merkt sich das Panel die Scrollposition und stellt sie wieder her, solange Modul, Reiter und Zeitraum gleich bleiben (gegen das Ruckeln ganz unten)

## [2026.12.1n20] - 2026-12-06

Zwanzigste next-Version: Die Neue Ansicht von Modul 19 gibt es jetzt auch auf dem Handy und in der Wand-Ansicht. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Neue Ansicht auf dem Handy:** Quellen als Kreise oben, darunter das Haus, die Verbraucher in zwei Spalten mit einem Strang aus dem Haus. Darunter Jetzt-Tipp, Blick nach vorn, „Heute: woher → wohin“ und Zeitreise. Der Schalter „Ansicht: Fluss/Raster/Brett“ entfällt, solange die Neue Ansicht gewählt ist
- **Modul 19 · Neue Ansicht in der Wand-Ansicht:** Quer wie am Computer, aber kompakter und ohne Scrollen (passt sich der Höhe über dem Dock an), die Linien laufen unter den Kreisen zu den Karten. Hoch wie auf dem Handy, größer, mit Kennzahlen und Jetzt-Tipp darunter

### Geändert
- Leere Textfelder am Haus werden in der Neuen Ansicht ausgeblendet (kein grauer Strich mehr unter dem Kreis)

## [2026.12.1n19] - 2026-12-06

Neunzehnte next-Version: Modul 19 mit Blick nach vorn („In 2 Stunden“) und erklärten Netzbezug-Spitzen. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Blick nach vorn (C3):** Neue Karte „In 2 Stunden“ mit den Reitern Jetzt, +1 h, +2 h und +4 h: erwartete Sonne aus Modul 16, Haus aus dem Tagesprofil der letzten drei Tage, Preis aus Modul 14 und ein gerechneter Akku-Verlauf (mit der Kapazität am Akku auch in Prozent). Dazu ein Tipp wie „Spülmaschine jetzt starten, in 2 h reicht die Sonne nicht mehr“
- **Modul 19 · Ereignisse (C4):** Netzbezug-Spitzen ab 1 kW werden erklärt („2,8 kW aus dem Netz: Auto Wallbox + Waschmaschine“). In der Zeitreise markiert ein rotes Dreieck den Beginn, ein Tipp darauf springt zur Uhrzeit. Im Strom-Reiter listet die neue Karte „Ereignisse · Netzbezug-Spitzen“ die größten Spitzen des Tages

## [2026.12.1n18] - 2026-12-06

Achtzehnte next-Version: Modul 19 mit Prognose-Linie in der Zeitreise und Herkunft je Verbraucher. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Zeitreise:** Eine gepunktete „erwartet“-Linie zeigt die Solarleistung, die Modul 16 für heute vorhersagt, über deinem echten Verlauf. Beim Tippen oder Abspielen steht die erwartete Leistung der Uhrzeit in der Zeile darunter
- **Modul 19 · Strom-Reiter:** Jeder Verbraucher zeigt jetzt einen Herkunftsbalken aus Solar, Akku und Netz (anteilig nach der Herkunft des Hausstroms in derselben Stunde), bisher gab es das nur für Geräte aus Modul 4 und 8. Die Karte heißt „Woher der Strom kam · je Verbraucher“, das Detail-Blatt zeigt zusätzlich „Davon Akku“ und „Davon Netz“

## [2026.12.1n17] - 2026-12-06

Siebzehnte next- Version: Modul 19 Kompaktkarte für die Startseite und Statuszeile in der Ruhe-Ansicht. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Kompaktkarte (A6):** Neue Karte „Hausfluss“ auf der Startseite: Sonne, Netz, Haus und Akku mit laufenden Linien, darunter Eigenanteil, Ladestand und die Netzkosten von heute. Ein Tipp öffnet Modul 19, unter „Anpassen“ lässt sie sich verschieben oder ausblenden
- **Modul 19 · Startseiten-Kachel:** Die Kachel „Hausfluss“ zeigt ein kleines Fluss-Symbol und „Haus jetzt · 99 % eigen · Akku 20 %“, die Werte kommen aus Modul 19 selbst
- **Modul 19 · Ruhe-Ansicht:** Unter den vier Knoten steht eine Statuszeile wie „Haus läuft aus dem Akku · 340 W · reicht bis 18:24“
- **Modul 19 · Akku:** Neues optionales Feld „Kapazität (kWh)“, damit „reicht bis …“ berechnet werden kann

## [2026.12.1n16] - 2026-12-06

Sechzehnte next-Version: Modul 19 mit mehr Platz oben für die Kreise und ohne Flackern in der Neuen Ansicht.

### Behoben
- **Modul 19 · Neue Ansicht:** Der Rahmen ist oben höher, sobald ein Kreis frei verschoben ist, damit die Kreise samt Werten ganz im Rahmen stehen
- **Modul 19 · Neue Ansicht:** Ein Kreis liegt nie auf dem Haus-Ring, er rückt automatisch direkt darüber
- **Modul 19 · Neue Ansicht:** Die frei verschobenen Kreise flackerten bei jedem Neuzeichnen, sie bleiben jetzt ruhig an ihrem Platz

## [2026.12.1n15] - 2026-12-06

Fünfzehnte next-Version: Modul 19 mit Ladestand des Akkus, dazu Korrekturen an Advents-Chip und Kreisen in der Neuen Ansicht. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Ladestand:** Die Akku-Karte zeigt den aktuellen Ladestand in Prozent neben der Leistung und als Balken, der Kreis nennt ihn in der Beschriftung. Im Akku-Editor gibt es dafür das neue Feld „Ladestand“ (Entität mit dem Akku-Prozentwert)

### Behoben
- **Modul 19 · Banner:** Der Advents-Chip sitzt jetzt links unter dem Wert statt oben rechts am Haus, das Sponsor-Zeichen wird nicht mehr von der Lichterkette abgeschnitten
- **Modul 19 · Neue Ansicht:** Frei verschobene Kreise bleiben samt Beschriftung immer ganz im Rahmen, auch wenn sie früher zu weit nach oben gezogen wurden

## [2026.12.1n14] - 2026-12-06

Vierzehnte next-Version: Modul 19 mit Akku-Modus und Ziel-Ladestand, dazu Korrekturen an Kreisen und Banner in der Neuen Ansicht. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Akku-Modus:** Der Akku zeigt, in welchem Modus er gerade ist (PV laden, Halten, Haus aus Batterie, Netzladen), in der Neuen Ansicht unter dem Wert, im Detail-Blatt und am Bild im alten Brett. Quelle wählbar: Automatisch (aus Akku, Solar und Netz berechnet), Einzelwerte (je Modus ein eigener Wert mit Schwelle), eine Modus-Entität mit Zuordnung oder Aus. Ein neuer Modus erscheint erst nach 20 Sekunden
- **Modul 19 · Akku-Modus:** Optionaler Ziel-Ladestand in Prozent: beim Laden steht „bis 80 %“, im Detail-Blatt eine eigene Zeile. Die Vorgabe ist „Automatisch“, wer den Modus am Akku nicht möchte, wählt „Aus“

### Behoben
- **Modul 19 · Neue Ansicht:** Die Quellen-Kreise stehen jetzt bei jeder Größe auf einer Linie, ihre Beschriftung ragt nicht mehr über den Rahmen
- **Modul 19 · Banner:** Das Haus im Banner sitzt etwas tiefer, damit Sponsor- und Advents-Chip oben rechts es nicht mehr überdecken

## [2026.12.1n13] - 2026-12-06

Dreizehnte next-Version: Korrektur zu Modul 19 – Detail-Blatt, Anordnen, Größe, freie Kreise, Banner, schnellere Tages-Statistik und Zeitreise mit Tag wählen und abspielen. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Zeitreise:** „Tag wählen“ (Pfeile oder Datumsfeld) zeigt jeden früheren Tag, „Tag abspielen“ lässt eine Marke in 8 Sekunden durch den Tag laufen; Tippen oder Ziehen im Verlauf wählt eine Uhrzeit und zeigt Solar und Verbrauch dazu

### Behoben
- **Modul 19 · Detail-Blatt:** Das Antippen einer Kachel brachte die Meldung „Fehler bei efxdet“; das Blatt öffnet jetzt
- **Modul 19 · Neue Ansicht:** Karten unter dem Haus (z. B. Akku) sind schmaler und stehen mittig
- **Modul 19 · Neue Ansicht:** „Anordnen“ bleibt jetzt in der Neuen Ansicht (Pfeile verschieben, ⇄ wechselt die Seite) und springt nicht mehr zum alten Brett zurück
- **Modul 19 · Neue Ansicht:** „Größe“ (Auto, Klein, Mittel, Groß) skaliert jetzt die Karten und Kreise
- **Modul 19 · Neue Ansicht:** Beim Anordnen lassen sich die Kreise oben frei an jede Stelle ziehen; ⟲ stellt einen Kreis zurück in die Reihe
- **Modul 19 · Neue Ansicht:** Im Banner stehen keine Zusatz-Anzeigen mehr (Solar-Wert und gewählte Sensoren)
- **Modul 19 · Tages-Statistik:** Die Statistik („Heute woher/wohin“, Zeitreise, Detail-Blatt) erscheint jetzt schon nach der schnellen Stundenabfrage und wird danach verfeinert, statt auf alle Abfragen zu warten

## [2026.12.1n12] - 2026-12-06

Zwölfte next-Version: Modul 19 Hausfluss v1.5 „Neue Ansicht“ – der Hauptbildschirm aus dem Konzept, als Auswahl. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Neue Ansicht:** Quellen als Kreise über dem Haus, Verbraucher als Karten mit Herkunftsbalken, Strahlen zum Haus mit Teilchen. Einschalten unter Einstellungen → Linien → „Ansicht am Computer“
- **Modul 19 · Jetzt-Tipp:** Hinweis aus Überschuss und Strompreis, zum Beispiel „Strom ist gerade günstig“ (ohne Prognose)
- **Modul 19 · Heute · woher → wohin:** Zwei Balken: Sonne, Akku und Netz oben, Haus, größte Verbraucher, Akku laden und Einspeisung unten
- **Modul 19 · Zeitreise:** Solar und Verbrauch über den Tag, heute oder gestern, mit Marke für „jetzt“

### Hinweise
- Standard bleibt „Brett (wie bisher)“. Handy und Wand-Ansicht bleiben unverändert
- Der Herkunftsbalken an den Karten zeigt die Herkunft des ganzen Hauses, noch nicht je Gerät
- Noch nicht dabei: Prognose-Linie, „Tag abspielen“ und Tag wählen in der Zeitreise

## [2026.12.1n11] - 2026-12-06

Elfte next-Version: Modul 19 Hausfluss v1.4 „Verbindungen“, zweiter Teil – Ladeart am Auto-Symbol. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Ladeart am Auto:** Das Auto-Symbol zeigt, wie Modul 8 gerade lädt: Sonne, Sonne + Netz, Voll oder Fertig; nur, wenn ein Auto am Kabel hängt
- **Modul 19 · Detail-Blatt:** Zeigt beim Auto die Ladeart aus Modul 8

### Hinweise
- Die Anzeige erscheint an Kacheln mit der Art „Wallbox“ oder einem Auto-Bild
- Noch offen aus v1.4: Akku-Modus (Modul 13), Kompaktkarte für die Startseite

## [2026.12.1n10] - 2026-12-06

Zehnte next-Version: Modul 19 Hausfluss v1.4 „Verbindungen“, erster Teil – Strompreis am Netz-Symbol und Weg in die Energie-Übersicht. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Strompreis am Netz:** Das Netz-Symbol zeigt den aktuellen Preis (Modul 14, sonst Preisdienst) und färbt ihn günstig, mittel oder teuer im Vergleich zum Tag; mit „Muster statt nur Farbe“ zusätzlich mit Pfeil
- **Modul 19 · Detail-Blatt:** Zeigt den Strompreis jetzt mit Einordnung
- **Modul 19 · Tagesband:** „Energie öffnen“ führt in Modul 3 (wenn aktiv)

### Behoben
- **Modul 19 · Mini-Sankey:** Kleine Beträge (z. B. Solar 0,1 kWh) überdecken nicht mehr die Überschrift, die Schrift ist auf großen Bildschirmen nicht mehr überdimensioniert

### Hinweise
- Bei festem Tarif (ohne Preisschwankung) wird der Preis nur angezeigt, nicht eingefärbt
- Noch offen aus v1.4: Auto-Ladeart (Modul 8), Akku-Modus (Modul 13), Kompaktkarte für Startseite und Tablet

## [2026.12.1n9] - 2026-12-06

Neunte next-Version: Modul 19 Hausfluss v1.3 „Optik 2.0“ – Teilchen, ein Zeichen-Takt, Muster für Farbsehschwäche, Mini-Sankey und Detail-Blatt. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Teilchen:** Neue Bewegung auf den Linien: weich leuchtende Teilchen, Anzahl und Tempo folgen der Leistung. Auswahl unter Linien → „Wie bisher“ oder „Teilchen“
- **Modul 19 · Ein Zeichen-Takt:** Alle Teilchen laufen auf einem Canvas mit einem gemeinsamen Takt, am Tablet höchstens 30 Bilder pro Sekunde; unsichtbar oder im Hintergrund ruht alles
- **Modul 19 · Detail-Blatt:** Eine Kachel antippen zeigt Leistung jetzt, Verbrauch heute, Solar-Anteil, Status und den Sensor
- **Modul 19 · Mini-Sankey „Heute“:** Schmales Band unter dem Bild: woher der Strom kam und wohin er ging (Einstellungen → Linien, Standard aus)
- **Modul 19 · Muster statt nur Farbe:** Für Farbsehschwäche wird das Netz gestrichelt und der Akku gepunktet gezeichnet (Einstellungen → Linien)

### Hinweise
- Standard bleibt „Wie bisher“, Mini-Sankey ist aus; mit Bewegung „Aus“ oder reduzierter Bewegung im System laufen keine Teilchen

## [2026.12.1n8] - 2026-12-06

Achte next-Version: Modul 19 Hausfluss v1.2 „Fundament“ – der Fluss wird im Backend gerechnet. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 19 · Fluss-Rechner:** Die Flüsse werden jetzt im Backend gerechnet und kommen fertig ins Dashboard – ruhiger, ohne Flackern, weniger Last am Tablet
- **Modul 19 · Glättung:** Werte werden über rund 10 Sekunden geglättet; eine Linie erscheint ab 30 W und verschwindet erst unter 15 W
- **Modul 19 · Bilanz-Prüfung:** Geht die Rechnung länger als zwei Minuten nicht auf, kommt ein Hinweis – mit einem Knopf für das Vorzeichen, das vermutlich verdreht ist
- **Modul 19 · Haus-Werte:** Kacheln aus dem Schnellstart folgen den Sensoren unter Einstellungen → Haus → Energiequellen; „Lösen“ macht sie wieder eigenständig
- **Modul 19 · Sensoren für Automationen:** Hausverbrauch, Solarleistung, Netzleistung, Autarkie jetzt, Eigenverbrauch-Quote und Bilanz als Entitäten (Gerät „Hausfluss“)

### Für Entwickler
- Neu `hausfluss_logic.py` (rein, ohne Home Assistant) mit 34 Tests; Live-Abo `fenster_heizung/ef_live`
- Kern: Modul 19 bietet `hausfluss.fluesse`, `hausfluss.bilanz` und `hausfluss.quote` an (nur mit Sponsor Max in next)

### Hinweise
- Fällt der Fluss-Rechner aus oder meldet er sich nicht mehr, rechnet das Dashboard wie bisher selbst
- Bestehende Kacheln bleiben unverändert; verknüpft werden nur Kacheln, die der Schnellstart neu anlegt

## [2026.12.1n7] - 2026-12-05

Siebte next-Version: neue Startseite auch im Tablet-Modus. Nur mit Sponsor Max nutzbar.

### Neu
- **Tablet-Modus · Startseite:** kompakter Kopf mit Begrüßung, Statuschip und Kennzahlen-Reihe statt der Szene; Kennzahlen öffnen das Energie-Modul

### Geändert
- **Tablet-Modus · Startseite:** runde Kurzinfos (Bubbles) entfallen bei der neuen Startseite; Module und Hinweise bekommen mehr Platz

### Hinweise
- Gilt, solange „Startseite: Neu“ gewählt ist; mit „Klassisch“ bleibt die Szene

## [2026.12.1n6] - 2026-12-05

Sechste next-Version: Startseite-Einstellungen bleiben erhalten, Anpassen ist schlanker. Nur mit Sponsor Max nutzbar.

### Geändert
- **Anpassen:** Der Schalter „Startseite: Neu / Klassisch“ steht oben; der Kopfbereich (Szene, Ampel) entfällt bei der neuen Startseite

### Behoben
- **Startseite:** Optik, Kachelgröße und Ampel-Kachel wurden vom Server nicht gespeichert und waren nach dem Neuladen zurückgesetzt

## [2026.12.1n5] - 2026-12-05

Fünfte next-Version: neue Startseite für Handy und Desktop. Nur mit Sponsor Max nutzbar.

### Neu
- **Startseite · Neu:** Kopf mit Statuschip, Kennzahlen-Reihe (Solar, Haus, Netz, Akku), Hinweise als Zeilen, ab etwa 900 px Breite zwei Spalten
- **Startseite · Energie:** E-Auto als eigene Zeile, nur wenn Modul 8 eingeschaltet ist
- **Anpassen:** Schalter „Startseite: Neu / Klassisch“, nur in der Next-Version sichtbar

### Geändert
- **Startseite · Neu:** runde Kurzinfos (Bubbles) entfallen; Karten bleiben ein-/ausblendbar und verschiebbar
- **Server:** speichert den Schalter `v2` der Startseite

### Für Entwickler
- Bausteine `_s2Chip`, `_s2Kz`, `_s2Kopf`, `_s2Energie` und `CSS_S2` (Theme-Variablen, dunkel und hell)

### Hinweise
- Alarm schalten bleibt unverändert; die alte Startseite bleibt über den Schalter wählbar
- Tablet-Modus folgt in einer späteren n-Version

## [2026.12.1n4] - 2026-12-05

Vierte next-Version: Zusatzmodule können dem Kern Fähigkeiten anbieten, Pilot ist Modul 17. Nur mit Sponsor Max nutzbar.

### Neu
- **Modul 17 · Müllabfuhr:** bietet dem Kern die Fähigkeit `muell.naechste_abholung` (Datum, Abfallarten, Tage bis dahin) an

### Geändert
- **Steckbrief:** `addon.json` hat einen freiwilligen Abschnitt `kern` mit `bietet` und `braucht`; ohne ihn ändert sich für ein Modul nichts
- **Add-on-Versionen:** Versionen mit `n` zählen wie Betas als älter als die stabile Version

### Für Entwickler
- **Vertrag:** Ein Modul darf nur Namen anbieten, die mit seiner Kennung beginnen (`muell.…`), Kern-Fähigkeiten wie `preis.aktuell` kann kein Zusatzmodul überschreiben
- **Anmeldung:** Der Add-on-Manager meldet versprochene Fähigkeiten beim Start an und beim Entladen ab, Fehler stören das Modul nie (`kern/manifest_logic.py`)
- **Tests:** 757 gesamt, `tests/test_kern_manifest.py`

### Hinweise
- **Keine sichtbare Änderung:** Noch fragt kein Modul die neue Fähigkeit ab
- **Zurück zur stabilen Version:** jederzeit über HACS oder den Marketplace

## [2026.12.1n3] - 2026-12-05

Dritte next-Version: Der Überschuss-Probelauf meldet sich jetzt immer im Diagnose-Protokoll, nur mit Sponsor Max nutzbar.

### Behoben
- **Überschuss-Probelauf · Protokoll:** Ohne Abweichung blieb das Diagnose-Protokoll leer, jetzt steht beim Start immer eine Statuszeile

### Geändert
- **Statuszeile:** Sie nennt, wenn der Netz-Sensor nicht lesbar ist oder kein Elektroheizer und kein Heizstab mit PV-Regel gefunden wird
- **Wiederholung:** Eine neue Zeile gibt es nur, wenn sich Verbraucher, Sensor oder Abweichungen ändern, nicht bei jeder Wattänderung

### Für Entwickler
- **Tests:** 747 gesamt, `_ueb_tick` mit Attrappen für alle vier Fälle

### Hinweise
- **Wo:** Modul 1 → Einstellungen → Ventile & Batterien → Reiter Protokoll, Raum „Kern“, erste Zeile etwa 90 Sekunden nach dem Start

## [2026.12.1n2] - 2026-12-05

Zweite next-Version: Überschuss-Probelauf und Speicher-Katalog, nur mit Sponsor Max nutzbar.

### Neu
- **Überschuss-Probelauf:** Der Kern rechnet nach, wie der PV-Überschuss auf Elektroheizer und Warmwasser-Heizstab verteilt würde
- **Diagnose:** Weicht der Probelauf vom Betrieb ab, steht eine Zeile im Diagnose-Protokoll (Raum „Kern“), nur bei Änderung

### Geändert
- **Nichts wird geschaltet:** Der Probelauf liest nur, Heizer und Heizstab arbeiten wie bisher mit ihren eigenen Regeln

### Für Entwickler
- **Abfrage:** `fenster_heizung/kern_ueberschuss` (nur Admin, nur lesen) liefert die gedachte Verteilung
- **Rangfolge (Vorschlag):** Warmwasser, Elektroheizer, Wallbox, Luftentfeuchter; Entfeuchter und Wallbox sind noch nicht angeschlossen
- **Speicher-Katalog:** `kern/speicher_logic.py` erfasst alle 47 Speicher, ein Test schlägt bei neuen oder geheimen Speichern an
- **Migration:** `migriere()` hebt Daten schrittweise auf eine neue Schema-Version und lässt sie bei Rückwechsel oder Fehler unverändert
- **Tests:** 746 gesamt

### Hinweise
- **Nur in next:** Der Probelauf startet nur bei Versionen mit `n`
- **Zurück zur stabilen Version:** jederzeit über HACS oder den Marketplace

## [2026.12.1n1] - 2026-12-05

Erste next-Version des Neuaufbaus, nur mit Sponsor Max nutzbar. Basis: `2026.12.1b36`.

### Neu
- **Kanal next:** Versionen mit `n` sind nur mit Sponsor Max nutzbar, ohne Sponsor Max zeigt die Oberfläche eine Sperrseite
- **Kern-Dienst:** Ein gemeinsamer Dienst beantwortet „Ist Modul X an?“ und „Welche Stufe hat der Nutzer?“

### Geändert
- **Update-Prüfung:** next-Versionen bekommen nur Nutzer angeboten, die next installiert haben
- **Statistik:** Fehler-Statistik und Umfragen zählen next als Testversion, die Versions-Statistik sendet nichts

### Für Entwickler
- **Modul-Katalog:** Kurzzeichen, Nummer, Name und Stufe aller Module an einer Stelle (`kern/module_logic.py`)
- **Fähigkeiten-Register:** Module bieten Fähigkeiten an (z. B. `preis.aktuell`) und fragen sie ab, statt auf andere Manager zuzugreifen
- **Umgestellt:** `solar.py` und `stats.py` lesen die Modul-Liste über den Kern-Dienst, mit Rückfall auf den alten Weg
- **Tests:** `tests/test_kern.py` und `tests/test_next_kanal.py` (730 Tests gesamt)

### Hinweise
- **Zurück zur stabilen Version:** jederzeit über HACS oder den Marketplace, Räume und Einstellungen bleiben erhalten
- **Keine sichtbare Änderung:** Heizung, Fenster-Automatik und Module verhalten sich wie in `2026.12.1b36`

## [2026.12.1b36] - 2026-12-05

Sechsunddreißigste Testversion nach `2026.11.5`.

### Neu
- **Modul 1, Raumsensor ans Thermostat senden:** Thermostate mit Eingang für eine externe Temperatur (z. B. Shelly BLU TRV über Zigbee2MQTT) bekommen den Wert des Raumsensors. Im Heizplan steht dann die echte Wunschtemperatur, der Offset-Ausgleich entfällt für diese Geräte. Je Raum wählbar, Standard aus.
- **Modul 1, echte Ventilstellung:** Liefert das Gerät eine Ventilstellung, steht sie in der Raumkarte und unter „Regelung im Detail“. „Heizt“ richtet sich dann danach.

## [2026.12.1b35] - 2026-12-05

Beta.

### Neu
- **Umfragen mit Screenshots:** Fragen können jetzt bis zu drei Bilder zeigen, z. B. von einer neuen Funktion. Antippen vergrößert das Bild. Home Assistant holt die Bilder vom Statistik-Server.

## [2026.12.1b34] - 2026-12-05

Beta.

### Neu
- **Modul 1 · „Heizung unverändert lassen“:** Neue Wahl bei „Aktion bei offenem Fenster“, je Raum einstellbar, z. B. für eine träge Fußbodenheizung. Die Thermostate werden beim Lüften nicht verstellt, Heizplan und Abwesenheit laufen weiter, die Fenstermeldung bleibt. Bestehende Räume ändern sich nicht.

## [2026.12.1b33] - 2026-12-05

Beta.

### Behoben
- **Modul 1:** Thermostate im Modus „heat_cool“ (z. B. manche Tuya-Raumthermostate) wurden bei offenem Fenster nicht abgesenkt und folgten weder Zeitplan noch Abwesenheit. Sie gelten jetzt als heizend, wenn sie eine einzelne Solltemperatur haben. Geräte mit Temperaturbereich bleiben unberührt.

## [2026.12.1b32] - 2026-12-04

Beta. Enthält die Änderung aus `2026.11.5.8`.

### Geändert
- **Modul 8:** „Hausbatterie und Strompreis“ ist gegliedert in „Hausakku“, „Günstiger Strom“ und „Teurer Strom“. Zugehörige Werte sind eingerückt.
- **Modul 8:** Die Einstellung „Höchster Preis“ unter „Bei günstigem Preis mit Netzstrom laden“ heißt jetzt „Günstig bis“. So wird sie nicht mehr mit der Preissperre verwechselt. Die Funktion ist unverändert.

## [2026.12.1b31] - 2026-12-04

Beta. Enthält die Korrektur aus `2026.11.5.7`.

### Sicherheit
- **Fehlerberichte:** Die Meldung eines anderen Dienstes konnte Zugangsdaten enthalten (z. B. den Anmeldeschlüssel von Tado) und so in die Fehler-Statistik gelangen. Schlüssel, Passwörter und Abfrage-Teile von Adressen werden jetzt aus Fehlerberichten, Diagnoseprotokoll, Support-Bericht und auf dem Statistik-Server entfernt. **Wer Tado nutzt und Fehlerberichte sendet, sollte Tado in Home Assistant neu anmelden.**

### Behoben
- **Modul 1:** Ist die Tado-Cloud nicht erreichbar, gilt das nicht mehr als Programmfehler. Der Befehl wird später wiederholt (Fehler-ID 17e961a1b5b3).

### Geändert
- **Modul 8:** Der Schalter „Netzstrom nur bei günstigem Preis“ heißt jetzt „Bei günstigem Preis mit Netzstrom laden“. Die Funktion ist unverändert.

## [2026.12.1b30] - 2026-12-04

Dreißigste Testversion nach `2026.11.5`: Preissperre für die Wallbox (wie in `2026.11.5.6`).

### Neu
- **Modul 8 · Preissperre:** Über einer frei wählbaren Grenze (1 bis 200 ct/kWh) wird nicht mit Netzstrom geladen. Sonnenüberschuss lädt weiter, „Sonne + Netz“ verhält sich dann wie „Sonne“, ohne Nachlauf aus dem Netz. „Voll“ und Schnellstart werden nie gesperrt. „Trotzdem laden“ hebt die Sperre bis zum Abstecken auf. Ladeplan und Standard-Abfahrt bleiben gesperrt und warnen (Anzeige und Meldung „Ladeplan“), wenn das Ziel nicht erreicht wird; mit „Ladeplan darf die Sperre durchbrechen“ laden sie trotzdem. Ohne Strompreis greift die Sperre nicht. Standardmäßig aus: Einstellungen in Modul 8 › Hausbatterie und Strompreis.

## [2026.12.1b29] - 2026-12-04

Neunundzwanzigste Testversion nach `2026.11.5`: Nach dem Unwetter fragt die Meldung nach Schäden (Stufe 3 der Verbindungen, App ab 0.18).

### Neu
- **Modul 9, „Schäden dokumentieren?“:** Endet eine eigene Warnung vor Sturm, Hagel, Starkregen oder Gewitter und die Haus-Akte ist verbunden (mit Meldedienst, Sponsor Max), kommt eine Meldung mit dem Knopf „Schaden festhalten“. Ein Tipp öffnet in der App einen neuen Schadenfall mit der passenden Ereignisart. Je Warnart höchstens alle sechs Stunden. Ohne Verbindung oder ohne Max gibt es nichts Neues.

## [2026.12.1b28] - 2026-12-04

Achtundzwanzigste Testversion nach `2026.11.5`: Meldungen öffnen die Haus-Akte (Stufe 2 der Verbindungen, App ab 0.17).

### Neu
- **Modul 15, „Beleg gleich scannen?“:** Wird ein Wartungstermin als erledigt eingetragen und die Haus-Akte ist verbunden (mit Meldedienst, Sponsor Max), kommt eine Meldung mit dem Knopf „Beleg scannen“. Ein Tipp öffnet in der App den Beleg-Scan mit dem Terminnamen als Titel. Passt der Termin eindeutig zu einem Gerät der App (zum Beispiel „Gastherme warten“ zu „Gastherme“), ist das Ding schon gewählt.
- **Modul 11 und 15, Meldungen mit Link:** Die Meldung zu einem einzelnen Rauchmelder oder einer einzelnen Garantie hat einen Knopf, der das Ding in der Haus-Akte öffnet. Ohne Namen in der App (Einstellung „Namen senden“ aus) gibt es keinen Link.
- **Modul 19, Steckbrief:** Neuer Knopf „In der Haus-Akte öffnen“ (auf dem iPhone mit installierter App).

### Hinweise
- Die Links haben die Form `hausakte://ding?name=…` und `hausakte://beleg/neu?ding=…&titel=…` und enthalten nur Namen. Mit Face-ID-Sperre erscheint der Inhalt erst nach dem Entsperren. Ältere App-Stände kennen die Links nicht, dann tut der Tipp nichts.
- Ohne Verbindung zur Haus-Akte ändert sich nichts.

## [2026.12.1b27] - 2026-12-04

Siebenundzwanzigste Testversion nach `2026.11.5`: Das Schild im Hausfluss sitzt gerade.

### Behoben
- **Modul 19, Steckbrief:** Das Symbol im Schild einer Kachel war um 90 Grad gedreht und saß schief im Kreis. Der Name der Schaltfläche stimmte mit einem Stil des Fortschrittsrings überein, der alles dreht. Das Schild hat jetzt einen eigenen Namen.

## [2026.12.1b26] - 2026-12-04

Sechsundzwanzigste Testversion nach `2026.11.5`: Das Steckbrief-Schild im Hausfluss ist kleiner.

### Behoben
- **Modul 19, Steckbrief:** Das Schild einer Kachel mit „Gerät aus der Haus-Akte“ war zu groß und deckte in kleinen Kacheln die Beschriftung ab. Es ist jetzt ein kleiner Punkt (15 Pixel) in der oberen linken Ecke, mit festem Abstand zum Rand.

## [2026.12.1b25] - 2026-12-04

Fünfundzwanzigste Testversion nach `2026.11.5`: Kleine Korrektur am Steckbrief-Schild im Hausfluss.

### Behoben
- **Modul 19, Steckbrief:** Das kleine Schild einer Kachel mit „Gerät aus der Haus-Akte“ saß unten links und verdeckte dort Werte (zum Beispiel beim Akku). Es sitzt jetzt oben links in der Ecke der Kachel.

## [2026.12.1b24] - 2026-12-03

Vierundzwanzigste Testversion nach `2026.11.5`: Die Haus-Akte meldet jetzt auch Geräte, nicht nur Garantien (Stufe 1 der Verbindungen).

### Neu
- **Modul 11, Rauchmelder-Alter:** Die Haus-Akte (ab App 0.16) kann ein Ding einem Gerät zuordnen („Gehört zu: Rauchmelder, Solar, Speicher, Wärmepumpe, Wallbox, Sonstiges“). Bei Rauchmeldern rechnet Strom & Wärme das Alter aus dem Kaufdatum aus. Ab dem 9. Jahr und einen Monat vor dem 10. Jahr gibt es eine Meldung (Ereignis `fenster_heizung_melder_alt`, auf Wunsch aufs Handy), jede Stufe nur einmal. Die Meldung nennt Marke und Modell für den Ersatz.
- **Modul 15, Geräte aus der Haus-Akte:** In der Karte „Garantien aus der Haus-Akte“ stehen die zugeordneten Geräte mit Alter, Garantie und bei Rauchmeldern „im Plan“, „Austausch einplanen“ oder „Austausch fällig“. Die Lab-Kurzfassung zeigt die Zahl der Geräte.
- **Modul 19, Steckbrief im Hausfluss:** Im Bearbeiten einer Kachel gibt es „Gerät aus der Haus-Akte“ (Solar, Speicher, Wärmepumpe, Wallbox, Sonstiges). Die Kachel zeigt dann ein kleines Schild, ein Tipp öffnet den Steckbrief mit Hersteller, Modell, Seriennummer, Kaufdatum, Alter und Garantie. Nur Anzeige. Gilt nur, wenn das Lab „Garantien aus der Haus-Akte“ eingeschaltet und verbunden ist.

### Hinweise
- Die Nachricht der App behält `version` 1 und bekommt die zusätzliche Liste `geraete`. Eine ältere Integration ignoriert sie, eine ältere App sendet sie nicht: beides funktioniert weiter. Die Verbindung bleibt Sponsor Max, aus bis zum Einschalten, nur in eine Richtung. Belege, Fotos, Handbücher und Preise werden nie gesendet. Ohne „Namen senden“ in der App bleiben Name, Raum, Marke, Modell und Seriennummer leer.

## [2026.12.1b23] - 2026-12-03

Dreiundzwanzigste Testversion nach `2026.11.5`: Die Lab-Karte der Garantien zeigt jetzt etwas an.

### Geändert
- **Modul 15, Garantien:** Die Lab-Karte oben in der Wartung zeigte nur „Diese Funktion kann gerade nichts anzeigen“. Sie zeigt jetzt die Kurzfassung (Anzahl, „enden bald“, „abgelaufen“, letzter Stand der App) und den Knopf „Zu den Garantien“, der zur großen Karte unter „Termine“ springt. Ist die Verbindung noch aus, steht dort „Noch nicht verbunden“.

## [2026.12.1b22] - 2026-12-03

Zweiundzwanzigste Testversion nach `2026.11.5`: Feinschliff bei den Garantien aus der Haus-Akte.

### Geändert
- **Modul 15, Garantien:** Der Dienst für die Meldung aufs Handy wird aus einer Liste gewählt statt getippt. Sie zeigt alle `notify.*`-Dienste von Home Assistant, die `mobile_app`-Dienste stehen oben. „Keine, nur das Ereignis“ ist der Standard.

### Behoben
- **Modul 15, Garantien:** Die Webhook-Adresse ließ sich über eine http-Adresse nicht kopieren. „Kopieren“ nutzt jetzt den Ersatzweg der anderen Module, und die Adresse lässt sich mit einem Tipp markieren.

## [2026.12.1b21] - 2026-12-03

Einundzwanzigste Testversion nach `2026.11.5`: Modul 4 · Speicherkosten automatisch.

### Neu
- **Modul 4 · Speicherkosten „Automatisch“:** Der Speicher wird nicht mehr als gratis gerechnet. Die Integration merkt sich, woher die gespeicherte Energie kam: Sonne zählt mit der Einspeisevergütung, Netzstrom mit dem Strompreis, dazu der Verlust beim Laden und Entladen (Standard 90 %). Daraus entsteht ein laufender Mischpreis je kWh im Speicher, auch über einen Neustart hinweg. Die Ersparnis eines Geräts ist Strompreis minus Mischpreis und kann in Einzelfällen 0 oder leicht negativ sein, zum Beispiel nach einer Ladung aus dem Netz.
- **Herkunft beim Laden:** Sonne und Netz speisen Haus und Speicher anteilig. Das ist eine Näherung mit den vorhandenen Sensoren (Solar, Netz, Batterie).
- **Einstellung „Speicherkosten“:** Drei Möglichkeiten: **Automatisch**, **Fester Wert** (eigener Betrag in ct/kWh) und **Kostenlos (0)**. Bei „Automatisch“ lässt sich der **Wirkungsgrad** einstellen. Neuer Hilfetext: Der Speicher wird teils aus dem Netz geladen und kostet dann Geld.
- **Kachel „Speicher kostet aktuell“:** Mischpreis in ct/kWh mit Balken für Sonne und Netz sowie Verlust, dazu **heute** und **im Monat** geladene kWh mit Anteil Sonne und Ø Ladepreis. Solange noch zu wenig gemerkt ist, steht dort „vorläufig“ oder der feste Wert.
- **Monatswerte:** Die Ladung des Speichers wird pro Tag gespeichert und monatsweise für den Coach-Bericht bereitgestellt.
- **Hinweis für bestehende Einstellungen:** Wer „Fester Wert“ oder „Kostenlos“ nutzt, behält seine Einstellung und sieht einen Tipp mit dem Knopf „Auf Automatisch stellen“. Nichts wird ungefragt umgestellt.

### Geändert
- Neue Einstellungen starten mit „Automatisch“. Bis genug Daten da sind (unter 0,2 kWh gemerkt), gilt der feste Wert.

## [2026.12.1b20] - 2026-12-03

Zwanzigste Testversion nach `2026.11.5`: Garantie-Hinweis im Morgen-Briefing.

### Neu
- **Sponsor Max Briefing:** Neuer Baustein „🛡️ Garantien (Lab)“. Er ist nicht vorgewählt und wird in den Briefing-Einstellungen eingeschaltet. Die Zeile nennt die nächste Garantie, die im eingestellten Vorlauf endet („🛡️ Garantie Waschmaschine endet in 2 Tagen (+1 weitere)“). Es erscheint nichts, solange die Verbindung zur Haus-Akte aus ist oder keine Garantie ansteht.

## [2026.12.1b19] - 2026-12-03

Neunzehnte Testversion nach `2026.11.5`: Garantien aus der Haus-Akte in Modul 15.

### Neu
- **Labs, nur für Sponsor Max:** „Garantien aus der Haus-Akte“ (Modul 15 Wartung & Erinnerungen). Das Lab ist ab Werk aus und nur mit Sponsor Max sichtbar. Ohne Max nimmt Home Assistant keine Garantien an und sendet keine Meldungen, auch der Webhook antwortet dann mit 403.
- **Modul 15 Wartung & Erinnerungen:** Garantien aus der iPhone-App „Haus-Akte“. Die App schickt Name, Raum und Enddatum jeder Garantie per Webhook. Unter „Termine“ erscheint eine Karte „Garantien aus der Haus-Akte“ mit derselben Ampel wie die Termine (im Plan, bald, endet gleich, abgelaufen). Vor dem Ablauf gibt es eine Meldung (Vorlauf 7, 14, 30, 60 oder 90 Tage, jede Garantie nur einmal) als Ereignis `fenster_heizung_garantie_bald` und, wenn gewünscht, über einen `notify.*`-Dienst.
- Die Verbindung ist aus, bis ein Administrator sie in der Karte einschaltet. Die Webhook-Adresse sehen nur Administratoren, sie lässt sich erneuern. Beim Ausschalten werden die empfangenen Garantien gelöscht. Es gibt kein eigenes Modul, die Diagnose zeigt nur Zahlen ohne Namen.

### Geändert
- `manifest.json`: neue Abhängigkeit `webhook`.

## [2026.12.1b18] - 2026-12-02

Achtzehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.10 Build 12.

### Geändert
- Inhalt wie `2026.12.1b17`, nur unter neuer Versionsnummer veröffentlicht, weil das Release b17 in der Release-Liste von GitHub fehlte. Wer b17 schon installiert hat, braucht kein Update.

## [2026.12.1b17] - 2026-12-02

Siebzehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.10 Build 11.

### Neu
- **Winterpause.** In der Karte „Anlage“ ruht der Zeitplan von Hand oder jedes Jahr automatisch von Monat bis Monat (Voreinstellung November bis März). Handläufe und Test-Läufe gehen weiter. Beim Beginn kommt einmal die Erinnerung, Leitungen zu entleeren. „Jetzt prüfen“, der Verlauf und der Reiter „Jetzt“ zeigen die Winterpause.
- **Fehler melden.** Wassermelder, Leck-Verdacht, ein Ventil, das offen stand oder nicht schaltet, melden sich in Home Assistant. Mit einem Dienst wie `notify.mobile_app_dein_handy` kommt die Meldung auch aufs Handy, je Art höchstens einmal pro Stunde. Mit „Test-Meldung senden“ lässt sich das prüfen.
- Die Prüfliste hat zwei neue Schritte (Winterpause, Test-Meldung), die Hilfe einen neuen Abschnitt.

### Behoben
- **Gartenplan:** Das Symbol im Titel der Karte wurde riesig dargestellt und schob den Plan nach unten. Es hat jetzt wieder die normale Größe.

### Geändert
- Die fünf Konzept-Reiter „Ansicht“, „Baukasten“, „Handy“, „Technik“ und „Fahrplan“ sind entfernt. Sie waren nur Vorschau-Bilder und werden nicht mehr gebraucht.

## [2026.12.1b16] - 2026-12-02

Sechzehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.10 Build 10. Das Modul bleibt in der Beta, Version 1.0 folgt erst nach dem Ende der Beta.

### Neu
- **Reiter „Hilfe“.** Schnellstart, Gründe für ausgefallene Läufe, Sicherheit, Pumpe und Wassermelder, Startarten, Kosten, Gartenplan und die Grenzen der Beta.
- **Reiter „Prüfliste“.** 14 Schritte zum Durchgehen am echten Ventil (Test-Lauf, Stopp, Max-Laufzeit, Neustart, Wassermelder, Pumpe, Liter, Leck-Schutz, Wetter, Zeitplan, PV, Füllstand, Kosten, Handy). Jeder Schritt wird mit „In Ordnung“, „Fehler“ oder „Offen“ und einer Notiz gespeichert. Die Liste lässt sich auch als PDF drucken.
- **Garten-Zonen im Grundriss von Modul 0** sind standardmäßig sichtbar und lassen sich über die Ebenen-Knöpfe ausblenden.

### Geändert
- **Härtung.** Das Ende eines Laufs wird zusätzlich mit der gleichmäßigen Uhr des Systems geprüft, damit ein Sprung der Systemuhr kein Ventil offen lässt. Laufzeiten sind nie negativ. Ein Fehler in einem Schritt der Steuerung (Ablauf, Füllstand, Watchdog, Pumpe) stoppt die übrigen nicht mehr.
- Hinweistexte im Modul überarbeitet.

## [2026.12.1b15] - 2026-12-02

Fünfzehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.9 Build 9.

### Neu
- **Gartenplan auf dem Handy.** Größere Beschriftung und Griffe, Zoom mit den Knöpfen + und − oder mit zwei Fingern, der vergrößerte Plan lässt sich mit einem Finger verschieben, „Alles zeigen“ stellt ihn zurück.
- **Zonen skalieren und drehen.** Eine gewählte Zone hat vier Eck-Griffe (Größe, die Gegenecke bleibt stehen, auch bei gedrehter Zone) und einen Dreh-Griff oben (in 5-Grad-Schritten). Die Fläche der Zone wird aus der Größe neu berechnet.
- **Zonen im Grundriss von Modul 0.** Auf dem Stockwerk „Garten“ zeigt der Grundriss die Zonen und Symbole mit ihrem Zustand. Nur Ansicht, verschoben wird weiter im Gartenplan von Modul 10.
- **Start zur sonnigsten Stunde.** Bei der Startart „Bei PV-Überschuss“ wählst du je Startzeit: Start, sobald der Überschuss reicht, oder erst zur sonnigsten Stunde im Fenster laut Solar-Prognose (Modul 16). Der Überschuss muss dann trotzdem reichen. Ohne Prognose gilt die erste Regel.
- **Wartende Läufe überstehen einen kurzen Neustart.** Verschobene Läufe (günstige Zeit) und die Warteschlange werden gesichert. Dauert der Neustart höchstens 10 Minuten, laufen sie weiter, sonst werden sie mit Grund im Verlauf übersprungen.

### Hinweis
Zwei Zonen gleichzeitig gibt es bewusst nicht: Es läuft weiter immer nur eine Zone. Das Zoomen mit zwei Fingern und die Griffe sind nur mit Beispieldaten geprüft, nicht auf einem echten Handy.

## [2026.12.1b14] - 2026-12-02

Vierzehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.8 Build 8.

### Neu
- **Start bei PV-Überschuss.** Neue Startart im Zeitplan mit Zeitfenster (von, bis) und Mindest-Überschuss in Watt (Standard 400). Der Lauf startet, sobald der Überschuss reicht. Reicht er bis zum Fensterende nicht, entscheidest du je Startzeit: **ausfallen** oder **mit Netzstrom laufen**. Der Überschuss kommt aus dem Netz-Sensor des Hauses, wie bei der Wallbox.
- **Pool und Zisterne nachfüllen.** Neue Art „Pool / Zisterne nachfüllen“ und für jede Zone ein Füllstand-Sensor: Der Lauf startet nur unter „Nachfüllen unter“ und endet bei „Stopp bei“. Beim Nachfüllen zählt das Wetter nicht.
- **Gartenlicht beim Abendlauf.** Bis zu 6 Lampen oder Schalter gehen bei einem Lauf an (auf Wunsch nur nach Sonnenuntergang) und nach einem einstellbaren Nachlauf wieder aus. Modul 10 schaltet nur aus, was es selbst eingeschaltet hat.
- **Abrechnung.** Neuer Reiter: je Zone Läufe, Minuten, Liter, Kosten, Pumpenstrom, gesparte Liter und übersprungene Läufe, nach Jahr. Export als **CSV** und als **PDF** über das Druckfenster des Browsers.
- **Betriebsstunden und Filter.** Modul 10 zählt die Laufzeit der Anlage, meldet sich nach den eingestellten Stunden (Standard 50) und setzt sie mit „Filter gereinigt“ zurück.
- **Erinnerungen in Modul 15.** Ein Knopf legt drei Termine zusammen an: Pumpenfilter reinigen (alle 6 Monate), Anlage in Betrieb nehmen (15. April), Leitungen entleeren (15. Oktober).
- **Testlabor.** Neuer Reiter: Wetter, Boden und Wassermelder durchspielen und sehen, was der Zeitplan jetzt täte. Es wird nichts geschaltet oder gespeichert.

### Hinweis
Die Abrechnung beginnt mit dieser Version, ältere Läufe fehlen. Die Solar-Prognose (Modul 16) als Startzeit-Hilfe ist noch nicht eingebaut, das Zeitfenster bei PV-Überschuss ersetzt sie vorerst. Frost und Betriebsstunden als Auslöser kennt Modul 15 noch nicht: Die Erinnerungen dort sind Kalendertermine, die Filter-Meldung nach Stunden kommt von Modul 10.

## [2026.12.1b13] - 2026-12-02

Dreizehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.7 Build 7.

### Neu
- **Modul 10 · Pumpe und Hauptventil (0.7, Build 7).** Eine Pumpe oder ein Hauptventil für alle Zonen: Sie geht vor dem ersten Zonen-Ventil an (Vorlauf, Standard 5 Sekunden) und nach dem letzten aus (Nachlauf, Standard 2 Sekunden, nur wenn bis dahin keine Zone mehr läuft). Notaus, Neustart, Entladen, Leck-Schutz und der Watchdog schalten sie mit aus. Optional ein Leistungs-Sensor für die Stromkosten.
- **Wassermelder als Not-Aus.** Bis zu 8 Feuchte-Melder wählbar. Meldet einer Wasser, schließen alle Ventile und die Pumpe, die Warteschlange wird geleert und es kommt eine Meldung in Home Assistant. Zeitplan, Handläufe und Test-Läufe bleiben gesperrt, bis der Melder trocken ist und 5 Minuten Ruhe sind. Eine Ausnahme-Taste gibt es bewusst nicht.
- **Kosten.** Wasserpreis in Euro je m³ (kommt aus Modul 20, wenn dort ein Preis steht, sonst dein eigener Wert), optional die Abwassergebühr, und der Pumpenstrom mit dem aktuellen Strompreis. Jeder Lauf zeigt seine Kosten im Verlauf, oben stehen die Summen für Monat und Jahr. Ohne Preis entstehen keine Kosten. Test-Läufe zählen nicht.
- **Günstige Startzeit.** Je Startzeit ein Spielraum von bis zu 3 Stunden: Bei dynamischem Strompreis (Modul 14) startet der Lauf zur günstigsten Viertelstunde im Fenster, nie früher als gewählt. Ohne Preisdaten läuft er zur gewählten Zeit. Beim verspäteten Start werden Wetter und Boden noch einmal geprüft.
- **Warnung bei hohem Tagesverbrauch** (Standard 800 Liter, 0 = aus), höchstens einmal am Tag.

### Hinweis
Ein verschobener Lauf wartet nur im Arbeitsspeicher: Startet Home Assistant in der Wartezeit neu, entfällt dieser Lauf. Die Stromkosten stimmen nur mit Leistungs-Sensor an der Pumpe. Vor- und Nachlauf der Pumpe zählen nicht mit.

## [2026.12.1b12] - 2026-12-02

Zwölfte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.6 Build 6.

### Neu
- **Modul 10 · Gartenplan (0.6, Build 6).** Neuer Reiter **Garten**: Deine Zonen bekommen einen Platz auf dem Grundstück. Der Plan zeigt das Haus als Umriss und die Räume der Etage „Außen“ aus Modul 0 (nur lesen). Zonen platzierst du mit „Platzieren“ und einem Tipp in den Plan und verschiebst sie danach mit Finger oder Maus. Breite, Tiefe und Drehung stellst du mit Zahlen ein, dazu Pfeiltasten für kleine Schritte. Die Fläche in m² wird aus dem Maßstab von Modul 0 berechnet und in die Zone übernommen.
- **Live:** Die Zonen zeigen ihren Zustand in Farbe (läuft mit Tropfen und Restzeit, wartet, Pause, trocken, feucht). Ein Tipp öffnet eine Karte mit Stopp oder Wässern und einem Sprung zum Zeitplan.
- **Symbole:** Ventil, Zisterne, Wasserhahn, Regner und Bodenfeuchte-Sensor, jeweils mit einer Entität (Zisterne und Sensor zeigen ihren Wert, offene Ventile leuchten grün).
- Der Reiter „Plan“ heißt jetzt **Zeitplan**.

### Hinweis
Platz, Größe und Symbole speichert Modul 10 selbst. Modul 0 und der Grundriss bleiben unverändert, die Zonen erscheinen dort noch nicht. Der Plan ist freiwillig: Zonen ohne Platz laufen wie bisher. Zonen und Symbole kann nur ein Administrator ändern, ansehen und antippen dürfen alle. Noch nicht dabei: freie Vielecke, Ziehen an den Ecken (Größe nur über Zahlen), Rohre.

## [2026.12.1b11] - 2026-12-02

Elfte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.5 Build 5.

### Neu
- **Modul 10 · Wetter-Check, Bodenfeuchte und Verdunstung (0.5, Build 5).** Vor jedem Zeitplan-Start prüft Modul 10 der Reihe nach: Pause, Frost (unter 3 °C), Wind (über 30 km/h, je Zone abschaltbar), Regen jetzt, Regen in den nächsten 6 Stunden (über 2 mm) und Regen der letzten 24 Stunden (über 5 mm). Die Wetterdaten kommen aus Modul 9. Alle Grenzwerte stellst du im Reiter **Plan** unter „Wetter-Check“ ein.
- **Bodenfeuchte je Zone:** Im Zonenformular wählst du optional einen Sensor. Ab „Nicht wässern ab“ (60 %) fällt der Lauf aus. Unter „Sofort wässern unter“ (25 %) zählt Regen nicht, Frost und Wind aber schon. Die Feuchte steht auch auf der Zonen-Karte im Reiter „Jetzt“.
- **Verdunstung (Option):** Statt des festen Jahreszeit-Faktors richtet sich die Dauer nach der Höchsttemperatur der letzten 3 Tage (bis 15 °C: 60 %, bis 22 °C: 90 %, bis 28 °C: 110 %, bis 33 °C: 130 %, darüber 150 %), höchstens bis zur Max-Laufzeit.
- **Verlauf mit Grund:** übersprungene Läufe nennen die Ursache (z. B. „Regen bald (4 mm)“, „Boden feucht (62 %)“), verlängerte Läufe den Faktor („Hitze +30 %“). Dazu der Chip **Gespart** mit den geschätzten Litern der übersprungenen Läufe.
- **Jetzt prüfen:** zeigt für jede Zone, was der Zeitplan jetzt tun würde. Es wird nichts geschaltet.

### Hinweis
Handläufe und Test-Läufe werden vom Wetter nie blockiert. Fehlen Wetterdaten (Modul 9 nicht eingerichtet oder keine Vorhersage), wird trotzdem gewässert, und der Verlauf vermerkt „ohne Wetter“ oder „ohne Vorhersage“. Höchsttemperatur und Regen der letzten Tage liest Modul 10 aus den Tageswerten von Modul 9 (Regen nur, wenn dort ein Regen-Sensor eingestellt ist). Zusätzlich zählt Modul 10 den Regen stundenweise selbst mit und speichert ihn alle 2 Minuten und beim Beenden. Für „Regen der letzten 24 Stunden“ gilt der größere der beiden Werte. Regen, der fällt, während Home Assistant aus ist (länger als 10 Minuten), fehlt; der Verlauf vermerkt das 24 Stunden lang als „Regen-Lücke durch Neustart“.

## [2026.12.1b10] - 2026-12-02

Zehnte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.4 Build 4.

### Neu
- **Modul 10 · Zeitplan, Wasserzähler und Verlauf (0.4, Build 4).** Neuer Reiter **Plan**: je Zone Wochentage, bis zu drei Startzeiten (Uhrzeit, nach Sonnenaufgang oder nach Sonnenuntergang mit Versatz in Minuten, aus `sun.sun`) und Dauer. Dazu ein **Jahreszeit-Faktor** in Prozent. Überschneiden sich zwei Zonen, wartet die zweite bis zu 30 Minuten. Eine verpasste Startzeit (z. B. nach einem Neustart) wird nur 10 Minuten lang nachgeholt.
- **Liter:** je Lauf aus einem Wasserzähler (m³ oder Liter), einem Durchfluss-Sensor (l/min) oder einem Schätzwert (Liter pro Minute). Chips für Liter heute, 7 Tage und Jahr.
- **Leck-Schutz:** Steigt ein Zähler ohne Lauf um mindestens 15 Liter (oder zeigt der Durchfluss-Sensor zweimal hintereinander 3 l/min oder mehr), werden alle Garten-Ventile geschlossen und du bekommst eine Meldung. Abschaltbar.
- **Verlauf** mit Art (Hand, Zeitplan, Test), Dauer, Litern und Grund, auch für übersprungene Läufe (Pause, andere Zone lief zu lange, Ventil nicht erreichbar).
- Die Pause 24 h gilt jetzt auch für den Zeitplan.

### Hinweis
Der Zeitplan prüft noch **kein Wetter und keine Bodenfeuchte** (kommt in Build 5) und wässert auch bei Regen. Mit „Pause 24 h“ hältst du ihn an. Alle Schutzregeln aus b9 gelten auch für den Zeitplan.

## [2026.12.1b9] - 2026-12-02

Neunte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.3 Build 3.

### Neu
- **Modul 10 · Zonen und Handbetrieb (0.3, Build 3).** Neuer Reiter **Zonen**: Zonen anlegen, bearbeiten und löschen (Name, Art, Ventil als Schalter, Ventil oder Eingabe-Schalter, Max-Laufzeit, Fläche). Im Reiter **Jetzt** zeigen die Karten deine echten Zonen mit Status, Restzeit und Fortschritt. Du startest einen **Handlauf** mit Dauer, stoppst ihn oder machst einen **Test-Lauf** (Ventil 10 Sekunden). Dazu **Pause 24 h** (gilt später für den Zeitplan) und ein Verlauf der letzten Läufe. Ereignis `fenster_heizung_garten` bei Start, Stopp und Test für eigene Automationen.
- **Sicherheit:** Jeder Lauf endet spätestens nach der Max-Laufzeit (Rasen 30, Beet 45, Hochbeet, Gewächshaus und Töpfe 20 Minuten als Vorschlag). Es läuft immer nur eine Zone. Nach dem Öffnen muss das Ventil „an“ melden, sonst wird der Lauf abgebrochen. Ein Ventil, das ohne Lauf offen ist, wird nach höchstens 30 Sekunden geschlossen (Watchdog). Beim Start von Home Assistant werden alle Zonen-Ventile geschlossen.

### Hinweis
Es gibt noch keinen Zeitplan und keine Automatik: Es läuft nur, was du von Hand startest. Den ersten echten Lauf bitte bei trockenem Wetter und in der Nähe machen.

## [2026.12.1b8] - 2026-12-01

Achte Testversion nach `2026.11.5`: Fehler-Korrekturen zu Modul 20 und zum Fehlerprotokoll (wie `2026.11.5.5`).

### Behoben
- **Modul 20 Abrechnungen:** Beim Eingeben im Dialog konnte in seltenen Fällen „TypeError: undefined is not an object“ auftreten (Fehler-ID 5bd51e6dded3), wenn der Dialog gerade neu aufgebaut wurde oder ein Eingabefeld keinen Namen hatte. Solche Eingaben werden jetzt übergangen.

### Geändert
- **Fehlerprotokoll:** Bei Fehlern der Oberfläche bleibt der Name der fehlenden Eigenschaft in der Meldung stehen (z. B. „evaluating 'm.f'“). Das ist Programmcode und keine persönliche Angabe. Bisher wurde er zu „…“ gekürzt. Texte, Zahlen, Adressen und Entitäten werden weiter entfernt.

## [2026.12.1b7] - 2026-12-01

Siebte Testversion nach `2026.11.5`: Modul 10 (Garten & Bewässerung) 0.2 Build 2, Wunsch des Monats entfernt.

### Neu
- **Modul 10 · Neue Optik (0.2, Build 2).** Neuer Reiter **Jetzt** mit Zonen-Karten: Status-Punkt, Restzeit, Fortschrittsbalken und Bodenfeuchte haben feste Plätze, auch auf dem Handy. Dazu Chips für Bodenfeuchte, Regen und Wasser heute. Alle Werte sind Beispiele, das Modul schaltet weiterhin nichts. Die Reiter Ansicht, Baukasten, Handy, Technik und Fahrplan bleiben unverändert.

### Entfernt
- **Wunsch des Monats.** Die Karte „Wunsch des Monats“ im Sponsor-Bereich (Lounge), der Knopf im Kopf und der Eintrag in der Extras-Liste sind weg. Damit entfällt auch das Laden von `wunsch.json` und der GitHub-Stimmen. Energie-Coach, Monatsbericht und Abzeichen bleiben unverändert.

## [2026.12.1b6] - 2026-12-01

Sechste Testversion nach `2026.11.5`: Weihnachts-Theme in allen Modulen.

### Behoben
- **Weihnachts-Theme fehlte bei Modul 0, 9, 11, 14, 17, 18 und 19.** Diese Module haben eigene Banner, an die sich die Deko nicht hängte. Jetzt bekommen auch sie die Lichterkette, den Schnee (wenn eingeschaltet) und den Kranz-Chip mit Countdown. Der Chip steht in der Chip-Reihe, sonst oben rechts im Banner; ein Tipp darauf öffnet den Adventskalender.

## [2026.12.1b5] - 2026-11-30

Fünfte Testversion nach `2026.11.5`: Statistik Build 15 – komplettes Fehlerprotokoll je Nutzer.

### Neu
- **Fehlerprotokoll: Tagesprotokoll mitsenden (Statistik Build 15).** Wer Fehlerberichte eingeschaltet hat, kann zusätzlich das vollständige Tagesprotokoll erlauben (Einstellungen → System → Fehlerprotokoll, einmal gefragt, jederzeit änderbar). Dann geht höchstens **einmal am Tag**, nachts zu einer zufälligen Stunde zwischen 2 und 4 Uhr, **eine Datei** an den Statistik-Server: alle Fehler der letzten 24 Stunden mit Uhrzeit, Aufrufkette (bis zu drei Stellen im Code von Strom & Wärme) und den bis zu drei Warnungen kurz davor. Alles ist bereinigt wie die Fehlerberichte (keine Namen, Entitäten, Werte, Adressen), „Weglassen“ gilt auch hier, und ohne Fehler wird keine Datei gesendet. „Tagesprotokoll ansehen“ zeigt genau die Datei, die als Nächstes gesendet würde. Auf dem Server liegt je Nutzer immer nur **eine** Datei – die neue ersetzt die alte, nach 30 Tagen wird sie gelöscht, und ein zweiter Upload am selben Tag wird abgelehnt. „Datei auf dem Server löschen“ entfernt sie sofort; schaltest du das Tagesprotokoll oder die Fehlerberichte aus, wird sie ebenfalls gelöscht.

### Statistik-Dashboard (Build 15, `statistik-worker`)
- Neuer Reiter **Protokolle** (nur mit Cloudflare Access): Liste der Dateien (nur die Kurzform der Kennung), darüber gleiche Fehler aus allen Protokollen zusammengefasst („betrifft N Nutzer“, mit Status aus der Fehler-Statistik), dazu je Protokoll eine Textansicht mit „neu“, „behoben in …“ oder „wieder da“ und Download als `.json`. Inhalte werden nie als HTML ausgeliefert.
- Schutz des Eingangs: nur Kennungen, die schon Fehlerberichte gesendet haben, höchstens 200 Zeilen und 200 KB je Datei, zweite Bereinigung auf dem Server, höchstens 5.000 Dateien gleichzeitig.
- **Vor dem Ausrollen einmal ausführen:** `npx wrangler d1 execute stats --remote --file=migrate-build15.sql`, danach `npx wrangler deploy`. Ohne die Migration läuft alles weiter, nur das Protokoll wartet (der Reiter System zeigt den Hinweis).

## [2026.12.1b4] - 2026-11-30

Vierte Testversion nach `2026.11.5`: Korrektur bei Fenster & Heizung.

### Behoben
- **Fenster & Heizung: Thermostat blieb nach dem Lüften auf 5 °C.** Drei Ursachen sind behoben: (1) Ein Thermostat, das beim Schließen des Fensters kurz nicht erreichbar war, wurde vergessen und nie zurückgestellt; er bleibt jetzt vorgemerkt und wird jede Minute (bis zu zwei Stunden) erneut versucht. (2) Ging der Heizungs-Sensor zwischendurch auf „aus“, blieben die Thermostate auf Absenkung; sie werden jetzt trotzdem zurückgestellt. (3) Übernimmt ein Gerät den Befehl nicht (manche Homematic-, Shelly- und Danfoss-Thermostate), wird 90 Sekunden später geprüft und der Zielwert erneut gesendet; vom Nutzer verstellte Werte bleiben unberührt. Alles steht im Fehlerprotokoll.

## [2026.12.1b3] - 2026-11-30

Dritte Testversion nach `2026.11.5`: Modul 20 bekommt weitere Positionen im Vertrag.

### Neu
- **Modul 20 · Abrechnungen: Weitere Positionen im Preis.** Im Dialog „Preis bearbeiten“ lassen sich zusätzliche Grundgebühren und Abzüge eintragen, zum Beispiel Netznutzungsgebühr, Anbietergebühr oder die Reduzierung nach §14a EnWG. Jede Position hat eine Bezeichnung und einen Betrag (negativ = Abzug), je Tag, Monat oder Jahr. Die Summe fließt in Kosten, Hochrechnung und Rechnungsprüfung ein und steht in der Vertragsansicht unter „Alle festen Kosten“.

## [2026.12.1b2] - 2026-11-30

Zweite Testversion nach `2026.11.5`: Korrektur in Modul 20.

### Behoben
- **Modul 20 · Abrechnungen:** Was du im Vertragsdialog (und in den anderen Dialogen von Modul 20) gerade tippst, ging verloren, wenn sich im Hintergrund die Daten aktualisierten. Eingaben werden jetzt sofort gemerkt, und das Feld mit dem Cursor bleibt beim Neuaufbau aktiv.

## [2026.12.1b1] - 2026-11-30

Erste Testversion nach `2026.11.5`: Modul 17 Müllabfuhr wird ausgebaut, Sensoren je Abfallart und gemeinsame Abholtermine.

### Neu
- **Modul 17 · Müllabfuhr: Sensor-Prüfung.** Hat eine Abfallart einen eigenen Sensor, zeigt eine Karte, ob er brauchbare Termine liefert (nächster Termin, Anzahl) und ob er zur Art passt: Nennt der Sensor eine andere Abfallart, enthält er gemischte Arten oder ist der nächste Termin weit weg, erscheint ein Hinweis.
- **Modul 17 · Müllabfuhr: Hilfen bei der Einrichtung.** „Einrichtungs-Hilfe“ schlägt zu jeder Abfallart einen passenden Sensor vor (ein Tipp zum Übernehmen), „Zustand der Quellen“ zeigt je Kalender und Sensor, ob Termine kommen, „Titel testen“ nennt das Erkennungswort, die „Diagnose“ kopiert den Zustand als Text für ein Issue (E-Mail-Adressen werden unkenntlich gemacht). Sensoren werden jetzt auch gelesen, wenn sie nur das nächste Datum (Attribut oder Zustand) oder die Tage bis zur Abholung nennen. Fällt eine Quelle drei Abrufe lang aus oder bleibt leer, erscheint eine Meldung unter „Reparaturen“.
- **Modul 17 · Müllabfuhr: Einstellungen in fünf Reitern.** Statt einer langen Liste gibt es jetzt die Reiter „Kalender & Arten“, „Erinnern“, „Haus & Geräte“, „Kosten & Vorrat“ und „Darstellung“. Neu ist außerdem „Titel testen“: Du gibst einen Kalendertitel ein und siehst, welche Abfallarten Modul 17 darin erkennt.
- **Modul 17 · Müllabfuhr: Sensor je Abfallart.** Hast du für eine Abfallart einen eigenen Sensor, zum Beispiel von Waste Collection Schedule, wählst du ihn in den Einstellungen bei der Art unter „Termine aus einem Sensor“. Alle Datums-Attribute des Sensors (zum Beispiel „2027-03-04: Gelber Sack“) gelten dann für diese Art. Die Kalender bleiben wie sie sind und lassen sich dazu nutzen.

### Behoben
- **Modul 17 · Müllabfuhr:** Ein gemeinsamer Abholtermin wie „Papier / Gelber Sack“ wird jetzt allen genannten Abfallarten zugeordnet. Vorher bekam nur die Art mit dem längeren Suchwort den Termin, die andere ging leer aus. Mehrere Arten erkennt Modul 17, wenn der Titel sie mit „/“, „+“, „&“, „,“ oder „und“ trennt. Ohne Trennzeichen gilt wie bisher eine Art („Grünschnitt (Bio)“ ist Grünschnitt).

## [2026.11.5b38] - 2026-11-30

Prüfung vor der stabilen Version: drei Fehler, durch die Daten verloren gehen konnten, und eine fehlende Rechteprüfung.

### Behoben
- **Modul 0 · Hintergrundbilder:** Ein Bild verlässt den Plan-Speicher erst, wenn seine Datei sicher geschrieben ist. Vorher stand im Speicher schon der Verweis, auch wenn das Schreiben fehlschlug oder Home Assistant vorher beendet wurde. Dann fehlte das Bild nach dem Neustart.
- **Modul 0 · Hintergrundbilder:** Bilddateien werden nacheinander geschrieben. Nicht mehr genutzte Dateien bleiben 30 Tage liegen, damit eine wiederhergestellte Sicherung ihr Bild noch findet. Vorher konnten sich zwei Speichervorgänge gegenseitig frische Dateien löschen.
- **Modul 0 · Heizkörper:** Länge und Tiefe eines Heizkörpers gehen beim Speichern nicht mehr verloren.
- **Modul 0 · Fenster:** Der zweite Kontakt für die Kippstellung geht beim Speichern nicht mehr verloren.
- **Modul 0 · Raum-Sensoren:** Das Ein- und Ausschalten der Raum-Sensoren ist wieder nur Administratoren erlaubt (wie in 2026.11.4).

## [2026.11.5b37] - 2026-11-30

Korrektur aus der stabilen Version 2026.11.4.14 (Beta-Stand wie b36, sonst nichts geändert).

### Behoben
- **Modul 20 Abrechnungen:** Beim Eingeben im Vertragsdialog (Abschläge je Jahr oder Monat, weitere Anlagen bei Einspeisung) konnte „TypeError: Cannot read properties of undefined“ auftreten. Solche Felder werden jetzt übergangen. Gefunden über das Fehlerprotokoll (Fehler-ID 2bc327e21b6d).

## [2026.11.5b36] - 2026-11-29

### Hinzugefügt (Modul 0)
- **Hintergrundbilder als Dateien (B5):** Die Bilder der Etagen liegen nicht mehr im Plan-Speicher, sondern als Dateien im Ordner `.storage/fenster_heizung_bg` neben den Daten der Integration. Der Plan-Speicher hält nur noch den Verweis und wird deutlich kleiner, Speichern geht schneller. Bestehende Bilder werden beim ersten Start automatisch übernommen. Gleiche Bilder teilen sich eine Datei, nicht mehr gebrauchte Dateien werden gelöscht. „Sichern als Datei“ nimmt die Bilder weiter mit. Die Oberfläche bleibt gleich.
- **Leitungen verschieben:** In der Liste der Leitungen gibt es Pfeile (je 10 Punkte) und bei waagerechten Leitungen „−5 / +5“ für die Höhe.
- **Eigene Pakete:** Einzelne Teile lassen sich entfernen (das letzte Teil bleibt, dafür gibt es „Entfernen“).
- **Eigener Reiter „Leitungen“** in „Etage & Plan“: Die Leitungen (Art, Liste, Steckdosen, Wandansicht) stehen nicht mehr im Reiter „Haus“, sondern in einem eigenen Reiter.
- **Steckdosen und Schalter in der Wandansicht:** maßstabsgetreu (8 × 8 cm) mit Ring und Beschriftung („Steckdose · 30 cm“). Neue Buttons „Steckdose“, „Lichtschalter“ und „Schalter / Taster“: Stelle und Höhe auf der Wand antippen, der Gegenstand landet im Plan. Neu ist die Art „Lichtschalter“ (verbindbar mit Licht oder Schalter aus Home Assistant).
- **Leitungsliste blättert:** Je Seite drei Leitungen mit „‹ Seite 1 von 3 ›“. Das Menü wird mit mehr Leitungen nicht mehr länger und schrumpft nicht mehr.
- **Schnitt:** Eine Garage steht neben dem Haus auf Geländehöhe. Die Dachspitze wird nicht mehr abgeschnitten.

## [2026.11.5b35] - 2026-11-29

### Geändert
- **Wandansicht:** Senkrechte Leitungen lassen sich von … bis zeichnen (zwei Tipps) oder wie bisher von Boden bis Decke (ein Tipp). Sie sind jetzt durchgezogen.
- **Zeigeranzeige:** Beim Darüberfahren zeigt die Wandansicht Stelle und Höhe in cm, mit Fadenkreuz.
- **Leitung zeichnen:** Bei offener Wandansicht bleibt sie offen, der Button springt nicht mehr zurück in den Plan.

## [2026.11.5b34] - 2026-11-29

### Geändert
- **Leitungen in der Wandansicht zeichnen:** In der großen Wandansicht tippst du Stelle und Höhe direkt an. Waagerecht: zwei Punkte (gleiche Höhe wie der erste), senkrecht: ein Punkt. Die Leitung landet im Plan.
- **Sponsor-Lounge:** „Addons öffnen“ führt jetzt zu den Addons in den Einstellungen. „Sponsor werden“ erscheint nicht mehr, wenn du schon Sponsor bist.

## [2026.11.5b33] - 2026-11-29

### Hinzugefügt (Modul 0 · Teil C, frei für alle)
- **Rollläden (C5):** Fenster mit Rollladen lassen sich mit einem Rollladen (cover) verbinden. Die neue Ebene „Rollläden“ zeigt den Stand je Fenster. Im Fenster-Blatt steht die Blickrichtung (Himmelsrichtung).
- **Luft (C8/F1):** Ebene „Luft“ färbt Räume nach CO₂ und Luftfeuchte der Sensoren des Bereichs; im Keller gelten strengere Feuchte-Grenzen.
- **Wartung (C10):** Haustechnik und Gegenstände verbinden sich mit einer Aufgabe aus Modul 15. Fällige Aufgaben erscheinen als rote Plakette im Plan (Ebene „Wartung“).
- **Sets wandern gemeinsam:** Ein eingesetztes Set (zum Beispiel „Bad komplett“) bleibt zusammen, wenn du ein Teil verschiebst. Im Blatt gibt es „Set lösen“.
- **Fluchtweg über Etagen (Modul 11):** Führt der Weg eines Melders zur Treppe, rechnet das Modul unten weiter von der Treppe zur Außentür und nennt die Gesamtlänge im Hinweis und im Alarm.
- **Sponsor-Lounge:** „Haus & Grundriss“ steht jetzt auch in „Deine Extras“ (für Max zum Öffnen, sonst mit Schloss).
- **Kameras (C12):** Eine Kamera bekommt einen Bewegungsmelder; bei Bewegung leuchtet ihr Erfassungskegel auf.

Modul 0 Haus & Grundriss, Version 0.17, vierzehnter Teil: Rest von Teil E2c (Sets, Varianten, Eigene Gegenstände).

### Neu
- **Größen-Varianten (für alle):** Ein markierter Gegenstand zeigt „Größe wählen“: Bett 140 bis 200 cm, Einzelbett, Sofa als 2-, 3-, 4-Sitzer oder Ecke, Kühlschrank einzeln oder Side-by-Side, Esstisch für 4, 6 oder 8, Schränke, Kommode und Teppich. Die Mitte bleibt, nur die Größe ändert sich.
- **Sets nach Raumart (Max):** Im Blatt „Boden & Höhe“ schlägt der Baukasten zum Raumnamen ein Set vor (Bad → „Bad komplett“, Schlafzimmer, Wohnzimmer, Küche, Büro, Essen, Terrasse) und setzt es in die Mitte des Raums. Neue Sets: Esstisch für 6, Küche L-Form, Home-Office, Terrasse.
- **Möbelliste (für alle):** Im Blatt „Haus“: „Ansehen und drucken“ zeigt je Raum alle Gegenstände mit Maßen, „Als Tabelle (CSV)“ speichert sie, zum Beispiel für einen Umzug.
- **Eigene Gegenstände (Max):** Im Pakete-Kasten: Name, Breite und Tiefe in cm und eine Form wählen, „Anlegen“. Der Gegenstand liegt im Paket „Eigene Gegenstände“, erscheint im Katalog und lässt sich mit „Sichern“ für ein anderes Haus teilen.
- **Community-Kennzeichnung:** Pakete aus der Community zeigen im Addon-Katalog „Community, geprüft“.

## [2026.11.5b32] - 2026-11-29

Modul 0 Haus & Grundriss, Version 0.17, dreizehnter Teil: Erweiterungen als Addons (Teil F2/F3 des Konzepts, erste Stufe).

### Neu
- **Vier Addons für Modul 0:** WLAN-Abdeckung, Leitungen in der Wand, Gegenstands-Pakete und Fahrzeuge stehen jetzt in Einstellungen › Addons. Sie sind nur mit Sponsor Max nutzbar: Ohne Max zeigt der Katalog Bild und Beschreibung mit „Mit Sponsor Max freischalten“, installieren lässt sich nichts. Läuft Max aus, bleiben die Daten gespeichert und die Ebenen sind nur ausgeblendet.
- **Nichts geht verloren:** Wer WLAN, Leitungen, Pakete oder Fahrzeuge bisher nutzte, bekommt die vier Addons einmal automatisch installiert. Deinstallierst du eines, verschwindet die Funktion aus dem Plan, die Daten bleiben.
- **Sponsor-Lounge:** Neue Kachel „Haus & Grundriss ★ Max“ bei „Was du bekommst“; die Max-Liste nennt die Addons von Modul 0. README-Tabelle ergänzt.

- **Gegenstands-Pakete (F2):** Ein Paket ist ein Addon mit einer Datei `www/items.json`: Gegenstände mit Name, Kategorie, Größe in cm, Bild von oben und optional den Geräte-Arten, mit denen sie sich verbinden lassen. Pakete kommen wie alle Addons aus dem Katalog-Repo (signiert, Laden, Aktualisieren, Zurückspringen) und erscheinen im Plan-Katalog als eigene Kategorie. Mitgeliefert ist „Möbel-Paket Nordisch“ mit 11 Teilen.
- **Sicher:** Das Bild darf nur einfache Formen enthalten; Skripte, Links, Verläufe und fremde Attribute werden abgelehnt. Höchstens 80 Gegenstände je Paket.
- **Deinstallieren ist sicher:** Gegenstände im Plan bleiben als gestrichelter Kasten „Aus Paket entfernt“ stehen. Wird das Paket wieder installiert, sind sie sofort wieder da.
- **Eigene Pakete:** Im Pakete-Kasten des Plans lässt sich eine eigene Paket-Datei einlesen („Eigenes Paket einlesen“), sichern und entfernen. So kommen eigene Gegenstände auf ein zweites Haus. Nur mit Sponsor Max.
- **Community-Pakete:** Ein Katalog-Eintrag kann als „community“ gekennzeichnet sein; geprüft und signiert wird wie bei allen Addons mit deinem Entwicklerschlüssel.

- **Bedienung im Baukasten:** Das Blatt „Etage & Plan“ war durch die neuen Teile zu lang und wurde automatisch kleiner gezeichnet. Es ist jetzt in Seiten aufgeteilt: Etage, Haus (Etage-Optionen, Nebengebäude), Leitungen, Raster & Maßstab, Bild & Daten. Alles bleibt in normaler Schriftgröße.
- **Wandansicht so groß wie der Plan:** Tippst du im Leitungs-Modus an eine Wand, legt sich die Wand von vorn über den ganzen Plan. „Schließen“ geht zurück zum Plan, um die nächste Wand zu wählen.

### Noch offen
- Eine Oberfläche, mit der man aus eigenen Gegenständen ein Paket erstellt (Konzept E2c „Eigene Gegenstände“). Bis dahin entsteht eine Paket-Datei von Hand.

## [2026.11.5b31] - 2026-11-29

Modul 0 Haus & Grundriss, Version 0.17, zwölfter Teil, dazu Teil F1 (Keller, Dachboden, Dachschrägen) vollständig.

### Neu
- **Dachschrägen im Plan:** Die Ebene „Schrägen“ schraffiert den Bereich unter 1 m dicht (zählt nicht zur Wohnfläche) und den Bereich von 1 bis 2 m locker (zählt halb). Die Höhenlinien bei 1 m und 2 m entstehen automatisch aus Kniestock und Neigung.
- **Treppen-Gegenstück:** Die Treppe einer Etage erscheint auf der Etage darüber und darunter als gestrichelter Schatten mit Pfeil.
- **Etage unbeheizt, halbe Etage, verschieben:** Im Etagen-Blatt lassen sich Keller und Dachboden als „Unbeheizt“ markieren (der Heizbedarf zeigt dann „unbeheizt“), eine Etage als „Halbe Etage“ (Split-Level, im Schnitt halb hoch) und die Reihenfolge der Etagen ändern.
- **Balkon und Terrasse zur Wohnfläche:** Einstellbar mit 25 oder 50 %; der Sensor `haus_wohnflaeche` rechnet sie dann anteilig ein. Ohne Einstellung bleibt es wie bisher.
- **Haus-Szene:** Der Keller liegt unter der Erde (mit dem Hinweis „unbeheizt“), das Dach bekommt eine Gaube, wenn es ein Dachgeschoss oder einen Dachboden gibt. Der Dachboden zählt nicht mehr als Wohnzeile.
- **Wandansicht (nur Sponsor Max):** Im Kasten „Leitungen in der Wand“ gibt es „Wandansicht“. Tippe danach im Plan dicht an eine Wand (Wand-Teil oder Raumkante): die Wand erscheint von vorn mit Boden, Decke und Maßen, dazu die waagerechten Leitungen in ihrer Höhe, senkrechte als Strich, Türen, Fenster, Steckdosen und Schalter dieser Wand. Leitungen, die über das Wandende hinauslaufen, werden gekappt. Die gewählte Wand ist im Plan hervorgehoben; lange Wände lassen sich seitlich wischen.

## [2026.11.5b30] - 2026-11-29

Modul 0 Haus & Grundriss, Version 0.17, elfter Teil: Durchsicht des Codes seit b27.

### Behoben
- **Pakete:** Ein gewähltes Paket (Wohnzimmer, Küche …) blieb scharf, auch wenn danach ein einzelner Gegenstand aus dem Katalog gewählt wurde; der nächste Tipp setzte dann das Paket statt des Gegenstands. Die Wahl eines Gegenstands löst das Paket jetzt.
- **Leitungen:** Der Zeichenmodus blieb nach einem Wechsel des Reiters oder der Etage aktiv und fing Tipps im Plan ab, ohne dass die Schaltfläche sichtbar war. Er endet jetzt beim Wechsel, eine angefangene Leitung wird beim Etagenwechsel verworfen.
- **Zeitreise an Tagen mit Zeitumstellung:** Der Tag hatte immer 24 Stunden, deshalb stimmte die Uhrzeit nach der Umstellung nicht. Die Achse hat jetzt die echte Länge (23 oder 25 Stunden), Uhrzeit und „jetzt“ sind richtig.
- **Etage kopieren:** Die Leitungen der Etage werden mitkopiert (sie gehören zu den Wänden).
- **Ebene „Geräte“:** Beim ersten Öffnen blieb sie leer, bis etwas anderes die Seite neu zeichnete. Sie zeichnet nach dem Laden der Gerätedaten selbst neu.

## [2026.11.5b29] - 2026-11-29

Modul 0 Haus & Grundriss, Version 0.17, zehnter Teil.

### Neu
- **Material je Gegenstand:** Im Baukasten gibt es unter „Farbe“ die Zeile „Material“: Holz, Stoff, Metall, Glas, Stein/Fliese oder Leder. Das Material legt eine dezente Oberfläche über den Gegenstand und steht im Hinweistext. „Auto“ lässt es wie bisher.
- **Gegenstands-Pakete (nur Sponsor Max):** Im Möbel-Werkzeug gibt es „Pakete“: Wohnzimmer, Schlafzimmer, Küche, Bad, Arbeitszimmer und Essplatz. Paket wählen, in den Plan tippen, und alle zusammengehörigen Möbel stehen um die Stelle herum; danach lässt sich jedes einzeln verschieben.
- **Zuordnung „Raum in Modul 1“ zieht nach Modul 0 um (Umzugs-Kopie):** Beim ersten Laden als Administrator kopiert Modul 0 die bisherige Zuordnung Plan-Raum → Raum in Modul 1 (gmap) einmalig in seinen eigenen Speicher (`m1`, mit Sicherung und Verlauf wie der Plan). Was in Modul 0 schon steht, gewinnt; „kein Raum“ wird mitgenommen. Gelesen wird ab jetzt aus Modul 0, geschrieben wird dort und zusätzlich in die alte Zuordnung in Modul 1, die als Umzugs-Kopie und Rückfall stehen bleibt. Die Modul-1-Seite und der Messraum-Dialog arbeiten unverändert.
- **Gerätestrom im Plan (C4):** Waschmaschine, Trockner, Spülmaschine und andere Möbel und Geräte lassen sich im Reiter „Auswahl“ mit einem Gerät aus Modul 4 verbinden. Die neue Ebene „Geräte“ zeigt am Gerät „läuft · Watt“ oder „fertig · Uhrzeit“ (bis 3 Stunden danach) und in der Raumecke den Verbrauch des Tages. Das Modul 4 muss eingerichtet sein.
- **Saugroboter im Plan (C11):** Die Ebene „Geräte“ zeigt auch, in welchem Raum ein Saugroboter gerade ist („Roby: saugt“, „fährt zurück“, „Pause“, „Störung“). Der Raum kommt aus dem Attribut des Roboters (current_room, room …) oder aus einem Sensor „…_current_room“ und wird mit den Raumnamen im Plan verglichen. Roboter ohne Raumangabe erscheinen nicht.
- **Schnitt-Ansicht:** Neue Ebene „Schnitt“ in der Ebenen-Leiste: das Haus von der Seite, mit einer Schnittlinie durch die Mitte. Etagen liegen übereinander (Keller unter der Geländelinie, Dach oben), jeder getroffene Raum zeigt Name und Höhe, Dachschrägen aus „Boden & Höhe“ sind eingezeichnet. Das Bild erscheint über dem Plan und braucht keine weiteren Daten. Garage und Außenbereich fehlen im Schnitt.
- **Leitungsplan (nur Sponsor Max):** Im Reiter „Etage & Plan“ gibt es „Leitungen in der Wand“: Strom, Wasser, Abwasser, Heizung und Daten. Waagerecht zeichnest du mit zwei Tipps in den Plan und wählst die Höhe über dem Boden (Fußleiste 30 cm, Steckdose 115 cm, Decke 250 cm). Senkrechte Leitungen (Boden bis Decke) sind ein Punkt. Die Ebene „Leitungen“ zeigt alles farbig im Plan, die Liste darunter nennt Länge und Höhe und löscht einzelne Leitungen. Gespeichert wird im Plan unter „ln“, mit Sicherung und Verlauf wie der übrige Plan.
- **WLAN-Abdeckung (nur Sponsor Max):** Neue Ebene „WLAN“ in der Ebenen-Leiste. Jeder Raum färbt sich nach der geschätzten Funkstärke des besten WLAN-Zugangspunkts auf der Etage (gut, mittel, schwach, kein Empfang) und zeigt Abstand und Zahl der Wände dazwischen. Es ist eine Schätzung aus Abstand, Reichweite des Punkts und Wänden, keine Messung. Ohne Zugangspunkt steht „kein WLAN-Punkt“.
- **Fahrzeuge nach Marke (nur Sponsor Max):** Im Außen-Katalog gibt es die Gruppe „Fahrzeuge“ mit 14 Modellen in echten Maßen (VW, Tesla, BMW, Mercedes, Audi, Škoda, Ford, Opel, Renault, Fiat). Wie das Auto lassen sie sich mit Ladezustand und Standort aus Home Assistant verbinden.
- **Belegung und Zeitreise gehören zu Sponsor Max:** Wie alle Addons von Modul 0 sind beide Ebenen nur mit Sponsor Max nutzbar (Entwickler-Zugang eingeschlossen). Ohne Max fehlen die Schalter in der Ebenen-Leiste, und die Abfragen antworten mit „no_max“.
- **Anleitung (B10):** Die Anleitung „Haus & Grundriss“ (docs/) hat ein neues Kapitel zu Belegung und Zeitreise und nennt das Material je Gegenstand; jetzt 6 Seiten.

## [2026.11.5b28] - 2026-11-29

Modul 0 Haus & Grundriss, Version 0.17, neunter Teil.

### Neu
- **Zeitreise (D2):** In der Ebenen-Leiste gibt es „Zeitreise“. Ein Regler über dem Plan zeigt den Tag rückwärts in 15-Minuten-Schritten: Temperatur jedes Raums (Farbe und Zahl), offene Fenster und Bewegung, aus dem Verlauf von Home Assistant. Mit ‹ › geht es Tage zurück (bis 30). Abfrage: `fenster_heizung/gr_zeitreise`.
- **Ebene „Belegung“ (D7):** In der Ebenen-Leiste des Plans gibt es „Belegung“. Jeder Raum färbt sich nach seinem Nutzungsanteil (blau bis orange) und zeigt Stunden pro Tag, Nutzungen pro Tag, die Spitzenstunden und ein 24-Stunden-Profil der letzten 7 Tage. Räume ohne Melder sind grau markiert. Die Daten werden 10 Minuten zwischengespeichert.
- **Belegung je Raum, Auswertung im Hintergrund (D7):** Dahinter steht die Auswertung, wie oft und wann ein Raum genutzt wird: aus dem Verlauf der Bewegungs-, Belegungs- und Präsenzmelder im Bereich des Raums (Anteil der Zeit, Stunden pro Tag, Nutzungen pro Tag, Profil über die 24 Stunden und die Spitzenstunden). Abfrage: `fenster_heizung/gr_belegung` (1 bis 30 Tage). Die Ebene „Belegung“ im Plan folgt als Sponsor-Extra; heute ändert sich in der Oberfläche nichts.

## [2026.11.5b27] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, achter Teil.

### Neu
- **Anleitung zu Modul 0:** Neue Anleitung als PDF (`docs/Anleitung_Modul0_Haus_Grundriss.pdf`, 5 Seiten) mit Baukasten, Vorlagen, Suche, Notfallplan, Maßstab und den Verbindungen zu anderen Modulen.
- **Nebengebäude (D6):** Im Baukasten unter „Etage“ gibt es „Nebengebäude hinzufügen“: Garage, Gartenhaus oder Carport kommen mit eigenem Raum (Garage und Gartenhaus mit Wänden) auf die Etage „Außen“, die bei Bedarf angelegt wird.
- **E-Auto im Plan (C9):** Im Werkzeug „Technik“ gibt es unter „Strom“ das neue Teil „E-Auto“. Mit dem Batteriesensor des Autos zeigt es den Ladezustand als Zahl im Plan, die Wallbox gibt es wie bisher.
- **Raum-Register im Backend:** `grundriss.room_of(plan, entity)` liefert den Raum einer Entität (über ihre Position im Plan, sonst über den Home-Assistant-Bereich) – die Gegenstelle zur Abfrage im Panel.
- **Notfallplan zum Aushängen (D4):** Unter „Sichern & Einlesen“ gibt es „Drucken / als PDF“. Es entsteht je Etage eine Seite im hellen Stil mit dem Plan, den Ausgängen und den Notfall-Punkten (Haupthahn, Sicherungskasten, Feuerlöscher …), jeweils mit Raum. Im Druckfenster lässt sich auch „Als PDF sichern“ wählen.
- **Maßstab am Hintergrundbild setzen (D8):** Im Baukasten unter „Etage & Plan“ gibt es bei Etagen mit Hintergrundbild „Maßstab am Bild setzen“: zwei Punkte einer bekannten Strecke antippen, die echte Länge in Metern eingeben, fertig. Danach stimmen Raster, Flächen und Reichweiten.

## [2026.11.5b26] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, siebter Teil.

### Neu
- **Vorlagen zum Start (D5):** Ist noch kein Grundriss gezeichnet, gibt es vier Vorlagen zum Anpassen: Wohnung mit 3 Zimmern, Reihenhaus, Doppelhaushälfte und Bungalow, jeweils mit Räumen, Wänden, Türen und Fenstern (Reihenhaus und Doppelhaushälfte mit EG und OG). Ein Tipp öffnet sie direkt im Baukasten.
- **Suche „Wo ist …?“ (D3):** Über dem Plan gibt es ein Suchfeld für Technik, Möbel, Lampen, Melder und Räume, zum Beispiel „Sicherungskasten“, „Haupthahn“ oder „Steckdose Büro“. Ein Tipp auf einen Treffer wechselt die Etage, zoomt hin und markiert die Stelle 9 Sekunden lang mit einem pulsierenden Ring.
- **Heizbedarf je Raum (D1, Schätzung):** Unter „Boden & Höhe“ steht bei einem einzelnen Raum eine grobe Einstufung (niedrig, mittel, hoch) aus Außenwänden, Raumhöhe und Fensterfläche, dazu die Zahlen. Ausdrücklich eine Schätzung, keine Heizlastberechnung.

## [2026.11.5b25] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, sechster Teil.

### Neu
- **NFC-Tags im Plan (C13):** Im Werkzeug „Technik“ gibt es unter „Netz & Medien“ das neue Teil „NFC-Tag“. Verbunden mit einem Tag von Home Assistant zeigt es im Plan 20 Sekunden lang „gescannt“, wenn das Tag benutzt wurde.
- **Sturmwarnung an der Haus-Kachel (C6):** Ist Modul 9 aktiv und meldet Gewitter, Hagel oder Sturm ab 60 km/h, zeigt die Kennzahl „Fenster“ in Modul 0 „Gewitter/Sturm · N Fenster offen“ in Warnfarbe. Kennt Modul 9 die Windrichtung, zählt die Anzeige nur offene Fenster auf der Windseite („… auf der Windseite“); die Himmelsrichtung jedes Fensters wird aus seiner Lage im Raum und der Nordrichtung des Plans berechnet. Ein Tipp springt wie bisher in den Plan.
- **Modul 1 nutzt das Raum-Register (C1, erster Schritt):** Findet Modul 1 zu einem Plan-Raum über den Namen keinen Raum, fragt es jetzt das Raum-Register: Liegen Temperatursensor, Thermostat oder Fenstermelder eines Modul-1-Raums im Plan-Raum (oder im selben Home-Assistant-Bereich), werden beide automatisch zugeordnet. Von Hand gesetzte Zuordnungen und der Name haben weiter Vorrang.

## [2026.11.5b24] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, fünfter Teil.

### Neu
- **Raum-Register (Grundlage):** Neue Schnittstelle für die Module: `_grRoom(id)` liefert Etage, Home-Assistant-Bereich, Fläche, Volumen, Boden, Anzahl Fenster/Türen und die Entitäten eines Raums, `_grRoomOf(entity)` den Raum eines Sensors (über seine Position im Plan, sonst über den Bereich). Ohne Plan bleibt sie leer. Noch benutzt kein Modul sie, die Umstellung folgt Modul für Modul.
- **Eigene Farbe je Gegenstand:** Bei Möbeln und Außen-Teilen gibt es unter „Drehung“ eine Farbwahl mit acht Farben und „Auto“ (Farbe nach Art). Die Farbe gilt in allen Plan-Stilen.
- **Hilfslinien beim Verschieben:** Im Baukasten rasten Gegenstände und Technik-Teile mit Kanten und Mitte an anderen Gegenständen der Etage ein. Eine gestrichelte Linie zeigt, woran ausgerichtet wird.

## [2026.11.5b23] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, vierter Teil.

### Neu
- **Kein Scrollen mehr im Bearbeiten-Fenster:** Ist der Inhalt eines Reiters rechts höher als der Platz, wird er automatisch verkleinert (bis 62 %), statt zu scrollen.
- **Technik-Katalog als Kacheln:** Der Katalog für Haustechnik (Werkzeug „Technik“) sieht aus wie der für Möbel: Suche, Kategorien (Heizen & Klima, Strom, Sensoren, Netz & Medien, Notfall, Notiz), Kachel mit Symbol und seitenweises Blättern statt Scrollen.
- **Reiter „Etage & Plan“ ohne Scrollen:** Die Einstellungen sind auf drei Seiten verteilt: **Etage** (Name, Art, kopieren), **Raster & Maßstab** (Raster, Maßstab messen, Norden) und **Bild & Daten** (Hintergrundbild, Grundstück, Plan sichern, Kontakte zuordnen).

## [2026.11.5b22] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, dritter Teil: Baukasten ohne Scrollen.

### Neu
- **Baukasten im Vollbild, ohne Scrollen** (Tablet und Desktop quer): Der Baukasten deckt den ganzen Bildschirm ab. Alle Werkzeuge stehen links untereinander, der Plan füllt die Mitte. Rechts sind Reiter statt einer langen Spalte: **Setzen** (Katalog), **Auswahl** (Eigenschaften), **Boden & Höhe** (bei Räumen) und **Etage & Plan**. Der passende Reiter öffnet sich von selbst, wenn du ein Werkzeug oder ein Element wählst.
- **Werkzeugleiste im Plan:** Die Werkzeuge liegen jetzt als schmale Leiste mit Symbolen links im Plan, wie im Konzept. Zusammengehörige sind gruppiert: **Öffnungen** (Tür, Durchgang, Fenster) und **Technik** (Technik, Gerät, Markise). Ein Tipp auf die Gruppe zeigt die Auswahl daneben. Neu in der Leiste: **Text**. Dadurch bleiben zehn Symbole statt dreizehn Werkzeugen untereinander.
- **Katalog seitenweise:** Statt zu scrollen blätterst du mit ‹ › durch die Kacheln, so viele pro Seite, wie auf den Bildschirm passen. Suche und Kategorien zeigen nur die Treffer.

### Behoben
- **Scrollen sprang immer an den Anfang:** Werkzeugleiste, Eigenschaften und Katalog behalten ihre Scrollposition, auch wenn Home Assistant neue Werte meldet. (Im Vollbild-Baukasten ist Scrollen ohnehin kaum noch nötig.)
- Auf dem Handy und bei schmalem Fenster bleibt der Baukasten wie bisher.

### Noch offen
- Der Katalog für Haustechnik (Werkzeug „Technik“) ist noch eine Liste und scrollt.

## [2026.11.5b21] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.17, zweiter Teil: zwei Korrekturen am Baukasten.

### Neu
- **Katalog als Kacheln wie im Konzept:** Jeder Gegenstand hat eine Kachel mit Bild von oben, Name und Größe in cm, ★ für Favoriten, die Kategorien als Reihe zum Wischen. Die Suche findet auch Wortteile und Synonyme („Couch“ findet Sofa).
- **Farbige Gegenstände:** Im Baukasten und im Plan (Stil Modern und Bauplan) haben Möbel und Außen-Teile jetzt Farbe nach Art: Holz, Stoff, Porzellan, Grün, Wasser. Die hellen Stile (Hell, Karte) bleiben wie bisher.

### Behoben
- **Suche im Katalog ließ sich nicht tippen:** Home Assistant meldet laufend neue Werte, das Panel zeichnete sich dabei neu und das Suchfeld verschwand mitten im Tippen (die Tastatur schloss sich). Solange du im Suchfeld schreibst, wird jetzt nicht neu gezeichnet.
- **Baukasten sah nicht aus wie im Konzept:** Er passte nicht auf einen Bildschirm, man musste scrollen. Jetzt füllt er auf Tablet und Desktop (quer) den Bildschirm: kein Titelband mehr darüber, der Plan nimmt die ganze Höhe, die Werkzeugleiste links und die Eigenschaften rechts scrollen für sich. Auf dem Handy bleibt alles wie bisher.

## [2026.11.5b20] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.16 zweiter Teil und Version 0.17 erster Teil.

### Neu
- **Plan-Stil „Karte“:** Ein vierter Stil neben Modern, Bauplan und Hell. Haus und Garten sehen aus wie auf einer Landkarte: helles Kartenpapier, Räume in warmen Flächen, Außenbereiche grün, dünne graue Wände. Du wählst ihn über den Stil-Umschalter im Plan und im Baukasten. Er gilt auch für die Dashboard-Karte („stil: karte“) und den Export als PDF, PNG oder SVG.

- **Art der Etage:** Keller, Erdgeschoss, Obergeschoss, Dachgeschoss, Dachboden oder Garage. Jede Art bringt eine übliche Raumhöhe mit.
- **Raumhöhe und Dachschräge:** Im Baukasten stellst du für einen Raum (oder mehrere) die Höhe ein und optional eine Dachschräge: Seite der niedrigen Kante, Kniestock und Neigung. Das Raum-Blatt zeigt Höhe und Volumen, bei Schräge auch Grundfläche und Wohnfläche. Die Wohnfläche folgt der Wohnflächenverordnung: unter 1 m zählt nichts, von 1 bis 2 m die Hälfte, ab 2 m voll.

- **Mehr Raum-Sensoren** (wenn „Raum-Sensoren“ in Modul 0 eingeschaltet ist): Je Raum jetzt auch **Luftfeuchte** (Mittel der Feuchtesensoren im Bereich), **Fensterfläche** in m² (aus den Fenstern im Plan, Standard 0,90 × 1,20 m) und **zuletzt belegt** (Zeitpunkt der letzten Bewegung; nach einem Neustart leer, bis wieder jemand im Raum ist).
- **Ereignis `strom_waerme_raum_geaendert`** für eigene Automationen: wird ausgelöst, wenn sich bei einem Raum Fenster offen, belegt oder Lampen an ändern. Mit Raum, Bereich, was sich geändert hat sowie altem und neuem Wert.
- **Wohnfläche des Hauses mit Dachschrägen:** Der Sensor `haus_wohnflaeche` rechnet Räume mit Dachschräge nach Wohnflächenverordnung.

### Noch offen
- Schnitt-Ansicht der Etagen, Schrägen schraffiert im Plan, Keller und Dachboden als unbeheizt in Modul 1.
- Heizbedarf je Raum (grob) als Raum-Sensor.
- Verbindungen zu Gerätestrom, Rollläden, Wetter, Wallbox, Saugroboter und Tags im Plan.
- Echte Karte aus dem Internet als Hintergrund (nur als Zeichnung, ohne Kartendaten).
- Gegenstands-Pakete als Addon (Max).
- Farbe/Material und Hilfslinien beim Verschieben im Baukasten.

## [2026.11.5b19] - 2026-11-28

Modul 0 Haus & Grundriss, Version 0.15 zweiter Teil und Version 0.16 erster Teil, und eine wichtige Korrektur zu 2026.11.5b18.

### Behoben
- **Neue Gegenstände gingen beim Speichern verloren:** Die 37 neuen Gegenstände aus 2026.11.5b18 (zum Beispiel Nachttisch, Herd, Pergola, Wärmepumpe) wurden beim Speichern des Plans still in einen Esstisch umgewandelt. Jetzt bleiben sie erhalten. Wer mit der b18 neue Gegenstände gesetzt und gespeichert hat, muss sie neu setzen. Ein Test prüft ab jetzt, dass jeder Gegenstand des Katalogs beim Speichern erhalten bleibt.
- **Zahl korrigiert:** Es sind 37 neue Gegenstände (jetzt 96), nicht 46 wie in 2026.11.5b18 angegeben.
- **Katalog im Baukasten sprang beim Scrollen nach oben:** Die Liste der Gegenstände behält jetzt ihre Scrollposition und den Suchtext, auch wenn Home Assistant zwischendurch neue Werte meldet.

### Neu
- **Böden je Raum:** Im Baukasten wählst du für einen Raum (oder mehrere per Mehrfachauswahl) den Belag: Holz, Parkett hell/dunkel, Fliese, Fliese groß/klein, Naturstein, Teppich, Vinyl, Pflaster oder Rasen. Dazu die Verlegerichtung 0°, 45° oder 90°. Räume mit gleichem Belag und gleicher Richtung sind durchgehend verlegt. „Standard“ bringt den bisherigen Belag nach dem Raumnamen zurück.
- **Verlauf zeigt Änderungen:** Jeder Stand im Verlauf nennt, was danach geändert wurde (zum Beispiel „+2 Räume · 1 Tür geändert“).
- **Zustand im Plan:** Jeder Gegenstand mit verbundener Entität, der gerade läuft, hat einen farbigen Schein (gelb, orange bei Heizung und Warmwasser, blau bei Wasser, rot bei Fehler). Die kleine Zeile mit dem Zustand gab es schon.
- **Fest:** Ein Gegenstand lässt sich im Baukasten auf „Fest“ stellen. Er lässt sich dann nicht mehr versehentlich verschieben, bis „Fest“ wieder ausgeschaltet wird. Gilt für Möbel, Außen-Gegenstände und Haustechnik.

### Noch offen
- Plan-Stil „Karte“ (Haus und Garten wie auf einer Landkarte).
- Gegenstands-Pakete als Addon (Max).
- Farbe/Material und Hilfslinien beim Verschieben im Baukasten.

## [2026.11.5b18] - 2026-11-28

Modul 0 Haus & Grundriss: Version 0.14 „Neue Optik Plan“, zweiter Teil, und Version 0.15 „Baukasten & Gegenstände“, erster Teil.

### Neu
- **Baukasten in neuer Optik:** dieselbe ruhige Gestaltung wie der Plan. Die Kopfleiste trägt den Titel „Baukasten“, der Plan-Check ist eine Ampel (grün, gelb, rot) mit der Zahl der Hinweise, Werkzeugleiste, Eigenschaften und Ablage haben weiche dunkle Flächen ohne harte Rahmen. Bei Gegenständen gibt es die Drehung in Schritten (0°, 90°, 180°, 270°) und „Abstand zur nächsten Wand“ in cm. Unter Einstellungen → Optik → „Wie bisher“ kommt der frühere Baukasten zurück.
- **Ein Katalog mit Suche:** Im Werkzeug „Möbel“ und beim Ändern eines Gegenstands gibt es jetzt ein Suchfeld, „Zuletzt“, Favoriten ★ und die Kategorien. Zuletzt und Favoriten merkt sich jeder Browser.
- **37 neue Gegenstände (jetzt 96):** zum Beispiel Nachttisch, Kleiderschrank, Teppich, Herd, Spülmaschine, Wäschetrockner, Pergola, Tischtennisplatte, Wallbox, Wärmepumpe und Kellerabgang. Mit passender Home-Assistant-Entität, wo es Sinn ergibt (zum Beispiel Wärmepumpe, Wallbox, Spülmaschine).
- **Spiegeln:** Mehrere ausgewählte Elemente links ↔ rechts oder oben ↔ unten an der Mitte der Auswahl spiegeln.
- **Ausrichten und Verteilen:** Möbel, Geräte und Technik bündig links, rechts, oben, unten, mittig oder mit gleichen Abständen. Alles lässt sich mit „Rückgängig“ zurücknehmen.
- **Raum-Blatt 2.0:** Antippen eines Raums zeigt oben drei Kacheln (Temperatur mit Soll, Feuchte, Lampen), darunter eine Zeile mit Fenstern, Heizung und Bewegung. „Genutzt von“ zeigt, welche Module den Raum kennen, mit Sprung dorthin. Die Kacheln springen in Modul 1 und 18. Schnellaktionen: Heizen, Licht, Heranzoomen. Gilt mit „Neue Optik“, „Wie bisher“ zeigt die Liste wie zuvor.
- **Kachel „Haus“ auf der Startseite:** Mini-Haus mit Tageszeit und Temperaturfarben, Zahl der Räume und offene Fenster. Ohne Plan steht „Kein Plan“.

### Noch offen
- Ebenen für Rollläden (Modul 6) und Bewässerung (Modul 10): erst, wenn die Module Daten liefern.
- Hintergrundbilder als Dateien und Zeichner mit Zwischenspeicher: brauchen Tests auf einer echten Installation, deshalb ein eigener Schritt.
- Zustände aller Gegenstände mit Entität im Plan und die Gegenstands-Pakete als Addon (v0.15, nächste Builds). Im Baukasten fehlen noch „Fest (nicht verschiebbar)“ (braucht eine Erweiterung der Plan-Daten), Farbe/Material und Hilfslinien beim Verschieben.

## [2026.11.5b17] - 2026-11-27

Neuer Auftritt: neues Icon, neues Banner und ein neu sortiertes README.

### Geändert
- **Neues Icon „Flammen-Blitz“:** im Marketplace, unter Geräte & Dienste, bei Updates und im Kopf jeder Seite, auch im Tablet-Modus. Mit eigenen Dateien für das dunkle Design und neuem Logo.
- **Neues Symbol in der Seitenleiste:** Haus mit Blitz.
- **README und Banner:** Überblick und Installation stehen jetzt oben, Sponsor und YouTube am Ende.
- Unter **Versionen & Updates** steht unten „Strom & Wärme · von MADDOG3010“.

### Behoben
- **Handy:** Die Punkte über dem Ä in „STROM & WÄRME“ im Seitenkopf sind nicht mehr abgeschnitten.

### Hinweis
- Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen). Das Icon im Marketplace kann eine Weile brauchen, bis es sich ändert.


## [2026.11.5b16] - 2026-11-27

Modul 0 Haus & Grundriss: Version 0.13 „Technik“ (Unterbau) und erster Teil von Version 0.14 „Neue Optik Plan“.

### Neu
- **Plan-Prüfung vor dem Speichern:** Ein kaputter Plan (kein gültiges Format, zu viele Elemente oder Etagen, nichts Gültiges darin) wird abgelehnt und mit einer Meldung erklärt, statt Teile still zu verlieren. Der gespeicherte Plan bleibt dabei unverändert.
- **Feste Raum-Kennungen:** Elemente mit doppelter oder ungültiger Kennung bekommen eine neue, statt zu verschwinden. Das erste behält seine Kennung, Raumliste und Zuordnungen bleiben gültig. Nach dem Speichern steht, wie viele betroffen waren.
- **Bearbeitungs-Sperre:** Wer den Baukasten öffnet, sperrt ihn für andere Administratoren. Ein zweiter Administrator sieht „wird gerade von … bearbeitet“ und kann die Sperre bewusst übernehmen. Sie endet beim Speichern oder Abbrechen und nach 15 Minuten ohne Aktion. Speichern, Einlesen und Wiederherstellen von einem anderen Gerät werden während der Sperre abgelehnt.
- **Schema 2:** Beim ersten Start wird der gespeicherte Grundriss umgestellt. Der alte Stand liegt vorher im Verlauf („Stand wiederherstellen“).

**Neue Optik (v0.14, erster Teil):**
- **Haus-Szene als Banner:** das Haus mit Tageszeit (Sonne oder Mond), den Räumen in ihrer Temperaturfarbe, offenen Fenstern in Gelb und – wenn Modul 16 an ist – PV auf dem Dach.
- **Kennzahlen als Chips:** Räume, Fläche, offene Fenster, Lampen an, Plan-Check und „genutzt von“. Jeder Chip springt weiter, „1 Fenster offen“ öffnet den Plan mit der Ebene „Melder“.
- **Eine Kopfleiste:** Etagen, Ansicht ▾, Bearbeiten und ⋯ stehen in jeder Breite in einer Zeile wie auf dem Handy. Räume, Ebenen, Sichern & Einlesen und Einstellungen liegen im ⋯-Menü, der Plan beginnt weiter oben.
- **Ebenen zum Wischen:** die Ebenen über dem Plan stehen in einer Zeile, die sich seitlich wischen lässt.
- **Schalter „Wie bisher“:** Einstellungen → Optik. Gilt nur für diesen Browser, Plan und Daten bleiben unberührt.

### Hinweis
- Die Speicherdatei bleibt in der Version 1, ein Zurückgehen auf eine ältere Version ist möglich. Felder, die nur Schema 2 kennt, gibt es dann nicht.

### Noch offen
- Raum-Blatt 2.0, Ebenen für Geräte, Rollläden und Bewässerung, Hintergrundbilder als Dateien, Zeichner mit Zwischenspeicher und die Kachel „Haus“ auf der Startseite folgen in v0.14 Build 2.
- Baukasten mit Gegenständen (v0.15) folgt.

## [2026.11.5b15] - 2026-11-27

Tablet-Modus, siebte Stufe: Die restlichen Module passen jetzt auch ohne Scrollen auf eine Seite.

### Neu
- **Tablet-Modus · Module in Entwicklung (5 Lüftung & Raumluft, 6 Rollläden & Beschattung, 7 Wärmepumpe, 12 Pool & Sauna, 13 Batteriespeicher-Planung):** Reiter „Jetzt“ (echte Werte aus Home Assistant als große Kacheln, bei Lüftung je Raum mit Luftfeuchte, Taupunkt und Schimmelrisiko), „Vorschau“ (das Konzeptbild mit Zahlen zum Antippen, rechts die Erklärung) und „Fahrplan“ (Stufen, Ideen, offene Fragen).
- **Tablet-Modus · Modul 10 Garten & Bewässerung:** Reiter „Vorschau“ und „Fahrplan“.
- **Tablet-Modus · Modul 0 Haus & Grundriss:** die Wärmekarte füllt die Seite, Etagen wählst du oben.

### Hinweis
- Die Module 5, 6, 7, 10, 12 und 13 sind noch in Entwicklung. Sie zeigen Beispielwerte im Konzept und steuern nichts.

### Noch offen
- Getestet im Browser mit Beispieldaten, noch nicht auf einem echten Tablet.

## [2026.11.5b14] - 2026-11-27

Tablet-Modus, sechste Stufe: Licht, Abrechnungen und Wartung ohne Scrollen.

### Neu
- **Tablet-Modus · Modul 18 (Licht & Lampen):** Reiter „Räume“ (Lichtkachel je Raum mit Regler und Schalter, Antippen öffnet das Raum-Fenster), „Lichtkarte“ (Grundriss, nur mit gezeichnetem Plan) und „Szenen“. Oben Szenen-Knöpfe und „Alle aus“.
- **Tablet-Modus · Modul 20 (Abrechnungen):** Reiter „Sparten“ (Strom, Gas, Wasser, Einspeisung mit Kurve, Prognose, Fortschritt und Empfehlung, dazu „Was zu tun ist“), „Zähler“ (Stand mit Zahlenfeld eintippen, Prüfung läuft von selbst) und „Abschläge“ (Kosten gegen Abschläge als Kurve). Beträge sind zuerst verborgen und erscheinen nach „Beträge zeigen“ für zwei Minuten.
- **Tablet-Modus · Modul 15 (Wartung & Erinnerungen, v0.2 Build 4):** Reiter „Termine“ (vier Kennzahlen, Termine mit „Erledigt“), „Jahr“ (zwölf Monate) und „Erledigt“ (Verlauf mit „Rückgängig“ und Kosten). Neu anlegen und Bearbeiten fragen nach der PIN.
- „Mehr im Modul“ öffnet die volle Seite des Moduls (nur mit PIN).

### Noch offen
- Getestet im Browser mit Beispieldaten, noch nicht auf einem echten Tablet.

## [2026.11.5b13] - 2026-11-27

Tablet-Modus, fünfte Stufe: Wetter, Melder und Müll ohne Scrollen. Dazu neue Tablet-Einstellungen und ein reparierter Knopf.

### Neu
- **Tablet-Modus · Modul 9 (v1.0 Build 4):** passt auf eine Seite, mit den Reitern „Jetzt“ (Lage, sechs Warnkacheln, amtliche Warnungen, Vorsorge), „48 Stunden“ (Temperatur und Wind als Kurven mit Frostzeit und Sturmgrenze) und „Karte“ (DWD-Warnkarte oder Regenradar).
- **Tablet-Modus · Modul 11 (v1.0 Build 2):** mit den Reitern „Übersicht“ (Zustand, vier Werte, „Kann ich gehen?“, „Als Nächstes“), „Melder“ (bis zu 12 je Seite, auffällige zuerst) und „Grundriss“ (nur mit gezeichnetem Plan). Antippen öffnet das Detailfenster des Melders.
- **Tablet-Modus · Modul 17:** mit den Reitern „Abholung“ (was zu tun ist, großer Knopf „Steht draußen“, alle Tonnen), „Kalender“ (Monat, wer ist dran) und „Haushalt“ (Verlauf, Jahresübersicht, Kosten, Säcke).
- **Ruhebild bei einer Wetterwarnung:** die Wetter-Szene mit Stufe und dem, was schon erledigt oder noch offen ist. Abschaltbar.
- **Tablet-Einstellungen in neuer Optik:** Kopf mit Vorschau des Tablets und Zustand auf einen Blick, Reiter Tablet, Anzeige, Module, Display und Verwalten.
- **Neu in den Tablet-Einstellungen:** Startseite wählbar (auch für „Zurück nach …“), Ruhebild „Uhr“, Nachtruhe mit Zeitraum (Ruhebild dunkler, Display-Licht von Kiosk Satellite gedimmt), „Display testen“, „Ruhemodus jetzt“, „Seite neu laden“, Leiste und Module mit einem Tipp zurücksetzen.
- Geräte schalten und Einstellungen fragen nach der PIN, „Verstanden“ und „Steht draußen“ nicht.

### Behoben
- **Tablet-Modus · Energie:** Der Knopf „Hausfluss“ und die Knoten im Energiefluss öffnen jetzt die Tablet-Seite des Moduls. Vorher wechselte nur die normale Ansicht im Hintergrund.

### Noch offen
- Getestet im Browser mit Beispieldaten, noch nicht auf einem echten Tablet. Ob die DWD-Karte in der Seitengröße lädt, ließ sich im Test nicht prüfen.

## [2026.11.5b12] - 2026-11-27

Korrektur: Alte, nicht neu geladene Seiten erzeugen keine falschen Fehlerberichte mehr.

### Behoben
- **Fehlerprotokoll:** Nach einem Update läuft eine offene Seite (Wandtablet, App, Browser-Tab) mit der alten Oberfläche weiter, bis sie neu geladen wird. Ihre Fehler, zum Beispiel „Maximum call stack size exceeded“ beim Neuaufbau, erschienen dann unter der neuen Version, obwohl sie längst behoben sind. Die Oberfläche schickt jetzt ihre eigene Version mit. Passt sie nicht zur installierten, wird die Meldung nicht eingetragen. (Auch in 2026.11.4.12.)

### Neu
- **Hinweis „Update installiert“:** Weicht die Version der geöffneten Seite von der installierten ab (beim Öffnen und nach jedem Neustart von Home Assistant geprüft), erscheint unten „Neu laden“. Im Tablet-Modus lädt die Seite einmal von selbst neu, nie während einer Eingabe oder bei offenem Fenster.

### Hinweis
- Seiten mit älterem Code (bis 2026.11.5b11) zeigen den Hinweis noch nicht. Nach diesem Update bitte einmal neu laden.

## [2026.11.5b11] - 2026-11-26

Neu: Umfragen. Der Entwickler kann kurze Fragen stellen, Mitmachen ist freiwillig.

### Neu
- **Umfragen:** Eine neue Umfrage erscheint für Administratoren einmal als Fenster, als Karte auf der Startseite und mit einem orangen Punkt am Einstellungen-Knopf. Nie im Tablet-Modus und nie zusammen mit der Frage zur Versions-Statistik oder zu Fehlerberichten.
- **Einstellungen → System → Umfragen:** offene, beantwortete und beendete Umfragen. Antwort ändern oder zurückziehen, alle eigenen Antworten auf dem Server löschen.
- **Zwei Schalter:** „Umfragen laden“ (Aus: es wird nichts abgerufen) und „Neue Umfragen als Popup zeigen“.
- **Datenschutz:** Der Abruf (etwa 1× pro Tag) schickt nichts über die Installation mit. Gesendet wird erst nach „Absenden“, mit einem Zufallscode nur für diese Umfrage. Details in der README unter „Umfragen und Datenschutz“.

### Behoben
- **Einstellungen / Messwerk:** Lieferte das Messwerk keine Daten (z. B. kurz nach dem Neustart), fragte die Einstellungsseite ununterbrochen neu an. Jetzt wartet sie 10 Sekunden bis zum nächsten Versuch. (Auch in 2026.11.4.11.)

### Noch offen
- Getestet im Browser gegen den echten Worker-Code auf einem Testserver mit simuliertem Home Assistant, noch nicht in einem echten Home Assistant.

## [2026.11.5b10] - 2026-11-26

Neu: Zusatzheizung bei Frost und die vierte Stufe des Tablet-Modus (E-Auto, Stromtarif, Solar-Prognose). Dazu dieselbe Korrektur wie in der stabilen Version 2026.11.4.10.

### Neu
- **Modul 1 (v1.9 Build 12) · Zusatzheizung bei Frost:** Je Elektroheizer wählbar: „PV-Überschuss“ (wie bisher), „Frost“ oder „Beides“. Bei Frost heizt er mit Netzstrom zu, wenn es draußen unter der Frostgrenze ist (Vorgabe 0 °C) und der Raum nach der Wartezeit (20 Min.) noch zu kalt ist (Zuheizen bis 21 °C), Vorgabe 06:00–22:00 Uhr. Alles je Heizer änderbar. Die Heizkörper bleiben dabei an.
- **Schutz:** Ein Raumtemperatur-Sensor ist Pflicht (seit 2 Stunden ohne Werte: aus). Vor dem ersten Einschalten kommt eine Sicherheitsabfrage. Höchstens 60 Min. am Stück, dann 15 Min. Pause, höchstens 8 Stunden am Tag. Aus bei offenem Fenster, Abwesenheit, Urlaub, Sommermodus oder ausgeschalteter Heizung und beim Beenden von Home Assistant. Meldung, wenn der Raum nicht wärmer wird, der Heizer nicht erreichbar ist oder der Sensor ausfällt.
- **Regeln für alle Frost-Heizer:** höchste Netzleistung zusammen (Vorgabe 2000 W, die Priorität entscheidet) und auf Wunsch eine **Preisgrenze** mit dynamischem Tarif aus Modul 14. Ohne Preise wird trotzdem geheizt.
- Heizerkarte, Raumkarte, Heizer-Bericht, Tablet und Modul 14 zeigen den Frostbetrieb, Netzstrom und heutige Kosten.
- **Tablet-Modus · Modul 8 (v1.0.2 Build 2):** passt auf eine Seite, mit den Reitern „Laden“, „Planung“ und „Statistik“. Lademodus und Schnellstart ohne PIN, Fahrzeuge, Wallbox und Ladungen nach der PIN.
- **Tablet-Modus · Modul 14 (v0.9 Build 2):** mit den Reitern „Preise“, „Geräte“ und „Tarif-Check“. „Erinnern“ ohne PIN.
- **Tablet-Modus · Modul 16 (v1.0 Build 3):** mit den Reitern „Prognose“, „Treffsicherheit“ und „Anlagen“.

### Behoben
- **Raum-Dialog:** Fehlt ein Fenstersensor oder ein Thermostat, steht das jetzt direkt am Feld, und der Dialog springt dorthin. Vorher kam nur eine Meldung beim Speichern.
- **Fehlerprotokoll:** Hinweise zu Eingaben (z. B. fehlendes Gerät, ungültige Uhrzeit, Raum hat schon einen Elektroheizer) zählen nicht mehr als Programmfehler.
- **Elektroheizer-Statistik:** Fehlt der Wert des Netz-Sensors, zählt Heizstrom nicht mehr als PV-Strom.
- **Tablet-Modus:** Die Reiterleiste auf der ganzen Seite von Modul 8 wird nicht mehr zusammengedrückt.

### Noch offen
- Der Reiter „Haus“ mit Grundriss und die übrigen Modulseiten kommen in den nächsten Stufen.
- Echte Heizkosten werden nur für heute gespeichert, der Bericht schätzt frühere Tage.
- Getestet im Browser mit Beispieldaten und mit simuliertem Home Assistant, noch nicht mit einem echten Heizer oder auf einem echten Tablet.

## [2026.11.5b9] - 2026-11-26

Korrektur der Akku-Hinweise auf der Startseite – dieselbe wie in der stabilen Version 2026.11.4.9.

### Behoben
- **Speicher werden nicht mehr als schwache Batterie gemeldet.** Ausgenommen sind Sensoren von `battery_sim` und die als Batterie-Ladestand oder beim E-Auto eingetragenen Sensoren.
- **Auf „Später“ gestellte Akkus verdrängen keinen anderen mehr** aus den höchstens drei Akku-Hinweisen.

### Neu
- **„Nie melden“ am Akku-Hinweis** (nur Admin, gilt für alle Geräte). Wieder einschalten unter Einstellungen › Darstellung › Startseite mit „Wieder melden“.

## [2026.11.5b8] - 2026-11-25

Tablet-Modus, dritte Stufe: Energie, Gerätestrom und Hausfluss ohne Scrollen, dazu zwei neue Ruhebilder. Außerdem drei gemeldete Fehler – dieselben Korrekturen wie in der stabilen Version 2026.11.4.8.

### Neu
- **Tablet-Modus · Modul 3 (v1.6 Build 6):** passt auf eine Seite, mit den Reitern „Jetzt“, „Verlauf“ und „Kosten“. Hinweise, Gas, Sparschwein und Hausfluss öffnest du über Knöpfe.
- **Tablet-Modus · Modul 4 (v1.5 Build 2):** mit den Reitern „Geräte“, „Startfenster“ und „Statistik“. Antippen öffnet das Gerätefenster mit Programmkurve, letzten Läufen und Erinnerung.
- **Tablet-Modus · Modul 19 (v1.1 Build 3):** mit den Reitern „Jetzt“ (Haus und vier Tageswerte) und „Strom“. Der Akkustand steht oben in der Kopfzeile.
- **Ruhebild:** neue Tablet-Einstellung „Auto“, „Energie“ oder „Hausfluss“. „Auto“ zeigt die Wandanzeige, wenn eine dieser Seiten offen ist, sonst die Uhr.

### Geändert
- Im neuen Tablet-Aufbau zeigt ein Tipp auf einen Balken in Energie und Gerätestrom die Werte, statt in den Zeitraum zu springen.

### Behoben
- **Modul 1: Lehnt ein Thermostat einen Befehl ab** (z. B. „Unable to communicate with the device“), versucht Strom & Wärme es nach 10 und nach 60 Sekunden noch einmal – nicht, wenn inzwischen ein neuer Befehl kam, das Gerät verstellt wurde oder die Heizung aus ist. Erst nach dem dritten Fehlversuch steht es in der Gerätediagnose. Als Programmfehler wird es nicht mehr gemeldet, auch beim Elektroheizer.
- **„RangeError: Maximum call stack size exceeded“** (zwei Meldungen): Die Korrektur aus 2026.11.4.7 reichte nicht, wenn ein Zusatz außerhalb von Strom & Wärme dieselbe Befehlsfunktion ebenfalls umhüllt. Jetzt verändert das Dashboard das Home-Assistant-Objekt gar nicht mehr. Nach dem Update die Seite neu laden, auch in länger offenen Browser-Tabs.
- **Fehlerprotokoll:** Anzeigefehler meldet jetzt immer die zuletzt aktive Seite.

### Noch offen
- Der Reiter „Haus“ mit Grundriss und die übrigen Modulseiten kommen in den nächsten Stufen.
- Fertige Geräte zeigen „Fertig – ausräumen“, lassen sich aber noch nicht quittieren. Die Aufteilung „Wohin der Strom ging“ gibt es nur für heute.
- Getestet im Browser mit Beispieldaten, noch nicht auf einem echten Tablet oder mit dem betroffenen Thermostat.

## [2026.11.5b7] - 2026-11-25

Tablet-Modus, zweite Stufe: Fenster & Heizung und Warmwasser ohne Scrollen. Dazu der Display-Schalter für Kiosk Satellite.

### Neu
- **Tablet-Modus · Modul 1 (v1.9 Build 10):** passt auf eine Seite, mit den Reitern „Räume“ und „Statistik“. Antippen eines Raums öffnet ein Fenster zum Regeln, mit Geräten, Raumluft und Statistik.
- **Tablet-Modus · Modul 2 (v1.1 Build 3):** passt auf eine Seite, mit den Reitern „Jetzt“, „Zeiten“ und „Verlauf“.
- **Display-Schalter:** Neben Schaltern (Fully Kiosk) gehen jetzt auch Lichter, zum Beispiel „Screen“ von Kiosk Satellite. In der Auswahl stehen nur Lichter mit „Screen“, „Display“ oder „Bildschirm“ im Namen.

### Geändert
- **PIN im Tablet-Modus:** Mit eingerichteter PIN fragen jetzt auch Änderungen an Heizplan, Fensterregelung und Warmwasser-Einstellungen danach; danach sind sie 2 Minuten frei. Temperatur, Anwesenheit, die drei Warmwasser-Knöpfe und der Schalter des Elektroheizers brauchen keine PIN.
- Mit „Aufbau: Wie bisher“ erscheinen die Verlaufswerte beim Warmwasser sofort statt erst als „–“.

### Noch offen
- Der Reiter „Haus“ mit Grundriss und die übrigen Modulseiten kommen in den nächsten Stufen.
- Getestet im Browser mit Beispieldaten, noch nicht auf einem echten Tablet.

## [2026.11.5b6] - 2026-11-25

Korrektur eines gemeldeten Fehlers und Modul 0 (v0.12 Build 4): Fenster im Grundriss genauer – dasselbe wie in der stabilen Version 2026.11.4.7.

### Geändert
- **Fenster: Breite und Höhe.** Neben der Breite hat jedes Fenster jetzt auch eine Höhe (Grundriss bearbeiten → Fenster antippen). Vorgabe: 1,20 m, bodentief 2,20 m, Dachfenster 1,00 m. Breite × Höhe steht auch im Hinweis beim Darüberfahren.
- **Rollladen bei jedem Fenster:** „Rollladen“ ist jetzt ein eigener Schalter statt einer eigenen Fensterart – also auch **bodentief mit Rollladen** oder Dachfenster mit Rollladen. Fenster, die bisher „mit Rollladen“ waren, behalten ihren Rollladen und gelten als normales Fenster.

### Behoben
- **„RangeError: Maximum call stack size exceeded“ nach längerer Laufzeit (vor allem in der App auf iPhone und iPad).** Das Fehlerprotokoll legt einen Umschlag um die Befehle des Dashboards, um fehlgeschlagene Befehle zu erkennen. Home Assistant baut sein Verbindungsobjekt aber bei jeder Zustandsänderung neu auf – dabei kam jedes Mal ein weiterer Umschlag um den vorigen dazu. Nach Stunden lagen Tausende ineinander, und ein Befehl brach mit diesem Fehler ab (z. B. beim Speichern oder Laden einer Ansicht). Jetzt gibt es genau einen Umschlag. Ein Test prüft das mit 50.000 Neuaufbauten.
- **Modul 9 · Wetterkarte:** Ein Bild, das beim Neuzeichnen schon entfernt war, löste einen Folgefehler aus („Cannot read properties of null“).

## [2026.11.5b5] - 2026-11-25

Korrekturen für Modul 8 (v1.0.2) und Modul 0 (v0.12 Build 3) – dieselben wie in der stabilen Version 2026.11.4.6.

### Behoben
- **Modul 8: „Wallbox reagiert nicht – der Befehl „16 A“ kam nach 3 Versuchen nicht an“ mehrmals in der Nacht.** Übernahm die go-e einen Befehl nicht sofort, wurde er in jedem Takt (alle 10 Sekunden) neu gesendet – im Verlauf standen dann Dutzende gleiche „16 A“-Einträge, und jede neue Runde schickte wieder eine Meldung aufs Handy. Jetzt:
  - Derselbe Befehl wird erst nach 8 Sekunden wiederholt, ab dem 3. Versuch nur noch jede Minute, „Laden aus“ (z. B. am Ladelimit) weiter alle 8 Sekunden.
  - Die Meldung aufs Handy kommt höchstens alle 3 Stunden und nennt, was die Wallbox stattdessen meldet (z. B. „meldet weiter 10 A, Höchststrom in der go-e-App 10 A“).
  - Modul 8 verlangt nie mehr Strom, als die go-e selbst zulässt (Höchststrom in der go-e-App und Ladekabel) – ein solcher Befehl könnte nie ankommen. Steht einmal im Verlauf.
- **Modul 8: „Wallbox von Hand umgestellt“ direkt nach „Befehl jetzt übernommen“.** Kam ein Befehl verspätet an, wurde der nächste Vergleich mit einem älteren Wunsch als Handumstellung gewertet und die Regelung pausierte 30 Minuten. Jetzt gilt der bestätigte Stand als eigener Stand, und zwei Minuten danach wird keine Handumstellung erkannt.
- **Modul 0: Der Zaun verschob sich immer wieder.** Gedrehte Elemente (z. B. ein Zaun mit ↻ 90° am Grundstücksrand) werden um ihre Mitte gedreht; gespeichert wird aber die ungedrehte linke obere Ecke. Bei einem langen Zaun liegt die weit außerhalb des Plans – sie wurde beim Speichern auf den Rand begrenzt, und der Zaun sprang bei jedem Speichern ein Stück. Jetzt muss nur die Mitte im Plan liegen. Außerdem bleibt beim Ändern von Breite, Tiefe oder „Normgröße“ die Mitte an ihrem Platz (vorher wuchs das Element nach rechts unten und wanderte, wenn es gedreht war), und das Sichtfeld des Baukastens rechnet gedrehte Elemente richtig ein.
  Die Markierung eines gedrehten Elements war außerdem ungedreht (ein senkrechter Zaun wurde als waagerechter Strich mit Anfasser markiert) – jetzt liegt sie genau auf dem Element; die Größe gedrehter Elemente ändert man über Breite und Tiefe.
  Bereits verschobene Zäune bitte einmal an ihren Platz ziehen und speichern – danach bleiben sie dort.
- **Modul 8 · „Heute“: Eine Ladung, die gestern Abend begonnen hat und noch läuft, fehlte** („0 Ladungen“, „Heute wurde noch nicht geladen“, obwohl kWh gezählt waren). Sie erscheint jetzt als „gestern 21:15 – jetzt“.


### Neu
- **Modul 17 · Müllabfuhr ist stabil (v1.0, Addon).** Vier Stufen auf einmal:
  - **v0.6 Erinnern:** **Knöpfe in der Meldung** der Home-Assistant-App („Steht draußen“, „Später“, „Wieder drin“), **Erinnerung am Morgen** des Abholtags (nur wenn die Tonne noch nicht draußen steht), **Tonne reinholen** nach der Abholung mit Meldung, Licht mit wählbarer Helligkeit, wechselnder Farbe bei mehreren Tonnen und danach **wieder wie vorher**, große Karte auf dem **Wandtablet**.
  - **v0.8 Haushalt:** **Wer ist dran?** (Personen im Wechsel je Abholung oder Woche, Meldung an die Person, die dran und zu Hause ist, Tauschen mit einem Tipp), **Diesmal nicht** (Leerung auslassen), **Verlauf** je Abholung (wann, wie, wer), **Kosten** wahlweise nur für Tonnen, die draußen standen, Hinweis vor dem **Urlaub** (Modul 1), bei **Sturm** wahlweise erst morgens erinnern (Modul 9), Hitze-Tipp für die Biotonne.
  - **v0.9:** **Jahresübersicht** je Abfallart, **Vorrat Säcke** mit Meldung, **Labs „Automatisch erkennen“** (Sensor an der Tonne oder am Stellplatz), Ereignis `strom_waerme_muell`.
  - **v1.0:** **Echte Entitäten** im Gerät „Strom & Wärme · Müllabfuhr“: nächste Abholung, Tage je Abfallart, Vorrat, Binärsensoren „Tonne rausstellen“ und „Tonne reinholen“ (Entitäts-IDs `…strom_waerme_muell_…` wie bisher).
- **Startseite:** Hinweise für „Reinholen“ (mit „Wieder drin“), Sondertermine, Urlaub und Vorrat.
- **Tags & Karten:** neue Aktion „Tonne ist wieder drin“; Scans landen als „per Tag“ im Verlauf.
- README: Abschnitt „Modul 17 im Detail“.

### Geändert
- Neue Plattform **binary_sensor** für die Integration. Nach dem Update Home Assistant einmal neu starten.

### Behoben
- Modul 17 auf dem Handy: Die 14-Tage-Leiste machte die Seite zu breit, Banner und Knopf wurden abgeschnitten.

## [2026.11.5b4] - 2026-11-25

Tablet-Modus neu aufgebaut, erste Stufe: Leiste an der Seite und eine Startseite ohne Scrollen.

### Neu
- **Tablet-Modus · Modulleiste:** quer links, hochkant unten: Start, bis zu vier Module und „Mehr“. Welche vier Module in der Leiste stehen, wählst du je Tablet in den Einstellungen (mit PIN).
- **Tablet-Modus · Startseite auf einer Seite:** Haus mit Gesamt-Ampel, Bubbles (mit dem Lab „Start-Bubbles“), Modulkacheln und Hinweise passen ohne Scrollen auf den Bildschirm. Weitere Kacheln und Hinweise erreichst du mit den Pfeilen oder durch Wischen.
- **Tablet-Modus · „Mehr“:** alle eingeschalteten Module auf einen Blick.
- **Tablet-Modus · Ruhebild:** Uhr, Haus und bis zu drei Hinweise.

### Geändert
- **Größe „Groß“ und „Sehr groß“:** Die Startseite zeigt weniger Kacheln, statt zu scrollen.
- **Müllabfuhr auf der Tablet-Startseite:** Statt der eigenen Karte steht ein Hinweis mit Knopf „Steht draußen“ bzw. „Wieder drin“ da.
- **Schalter „Aufbau: Neu / Wie bisher“** in den Einstellungen des Tablet-Modus. Handy- und Computer-Ansicht bleiben unverändert.

### Noch offen
- Die Modulseiten selbst bekommen ihre Aufteilung ohne Scrollen in den nächsten Stufen und scrollen bis dahin teilweise noch.
- Getestet im Browser mit Beispieldaten, noch nicht auf einem echten Tablet.

## [2026.11.5b3] - 2026-11-24

Genauere Fehlerberichte.

### Neu
- **Fehlerprotokoll · Aufrufkette:** Bei Programmfehlern merkt sich das Protokoll jetzt bis zu drei Stellen im Code von Strom & Wärme statt nur der innersten (z. B. `gr_ent.py:171 _sync ← gr_ent.py:98 _on_plan`). Das hilft, die Ursache schneller zu finden. Gleiche Fehler bleiben ein Eintrag.
- **Fehlerberichte · Geräteart:** Bei Fehlern der Oberfläche geht mit, auf welcher Geräteart sie auftraten (Handy, Tablet, Computer oder App). So fallen Darstellungsfehler auf, die nur auf dem Handy passieren.

### Datenschutz
- Neu im Bericht sind nur diese beiden Angaben, und nur mit Zustimmung. Die Code-Stellen enthalten nie Pfade außerhalb von Strom & Wärme, die Geräteart nie Gerätenamen oder Modelle. „Das wird gesendet“ zeigt beides.

## [2026.11.5b2] - 2026-11-24

Rückmeldung zu deinen gemeldeten Fehlern.

### Neu
- **Fehlerprotokoll · Rückmeldung vom Entwickler:** Wer Fehlerberichte eingeschaltet hat, sieht jetzt bei jedem gemeldeten Fehler, was daraus geworden ist: „bekannt“, „in Arbeit“ oder „Behoben in …“. Ist der Fehler in einer neueren Version behoben, steht dort „Update installieren“ mit dem Knopf „Zum Update“, oben im Fehlerprotokoll ein Hinweis „Update verfügbar“ und in Einstellungen → System die Zahl dieser Fehler.
- Ist ein Fehler nur in einer Testversion behoben, sehen Nutzer der stabilen Version „kommt mit der nächsten stabilen Version“. Tritt ein Fehler trotz Korrektur wieder auf, steht das ebenfalls dort.

### Datenschutz
- Der tägliche Bericht nennt zusätzlich die Fehler-IDs (Fingerabdrücke) der schon früher gesendeten Fehler, damit der Server deren Status zurückmelden kann. Die Antwort enthält nur den Status deiner eigenen Fehler, keine Liste aller Fehler und nichts über andere Nutzer. Weggelassene Fehler werden nie abgefragt. Ohne Zustimmung wird nichts abgefragt, beim Ausschalten wird der Status gelöscht.

## [2026.11.5b1] - 2026-11-24

Erste Testversion für 2026.11.5 (Branch `beta`). Hotfixes der stabilen Version 2026.11.4.x entstehen auf `main` und werden danach hierher übernommen.

### Neu
- **Fehlerberichte · Tages-Meldung:** Wer Fehlerberichte eingeschaltet hat, schickt jetzt einmal am Tag auch dann eine Meldung, wenn es keine neuen Fehler gibt („0 Fehler“ mit Version, Kanal und Home-Assistant-Version). Nur so lässt sich ausrechnen, wie viele Installationen eine Version fehlerfrei nutzen. Dieselbe Kennung wie bisher, keine neuen persönlichen Daten.
- **Fehlerberichte · Module:** Der Bericht enthält die Kurzzeichen der aktiven Module (z. B. gr, ev, wx), damit der Entwickler sieht, welches Modul im Verhältnis zur Nutzung die meisten Fehler macht. Die Kennungen von Fehlerberichten und Versions-Statistik bleiben getrennt.
- **Versions-Statistik · Home Assistant:** Die tägliche Meldung enthält die Home-Assistant-Version ohne Patch-Stufe (z. B. 2026.11). Damit lässt sich begründet entscheiden, ab wann alte Home-Assistant-Versionen nicht mehr unterstützt werden.

### Geändert
- Die Datenschutz-Hinweise beim Einschalten von Fehlerberichten und Versions-Statistik nennen die neuen Angaben. „Was wird gesendet?“ zeigt den Bericht genau so, auch die leere Tages-Meldung.

## [2026.11.4.14] - 2026-11-30

Korrektur: Absturz bei der Eingabe im Vertragsdialog von Modul 20 Abrechnungen.

### Behoben
- **Modul 20 Abrechnungen:** Beim Eingeben im Vertragsdialog (Abschläge je Jahr oder Monat, weitere Anlagen bei Einspeisung) konnte „TypeError: Cannot read properties of undefined“ auftreten, wenn der Dialog schon einen neuen Vertrag hielt, aber noch Felder des vorherigen Standes zeigte. Solche Felder werden jetzt übergangen. Gefunden über das Fehlerprotokoll (Fehler-ID 2bc327e21b6d).

## [2026.11.4.13] - 2026-11-27

Neuer Auftritt: neues Icon, neues Banner und ein neu sortiertes README.

### Geändert
- **Neues Icon „Flammen-Blitz“:** im Marketplace, unter Geräte & Dienste, bei Updates und im Kopf jeder Seite, auch im Tablet-Modus. Mit eigenen Dateien für das dunkle Design und neuem Logo.
- **Neues Symbol in der Seitenleiste:** Haus mit Blitz.
- **README und Banner:** Überblick und Installation stehen jetzt oben, Sponsor und YouTube am Ende.
- Unter **Versionen & Updates** steht unten „Strom & Wärme · von MADDOG3010“.

### Behoben
- **Handy:** Die Punkte über dem Ä in „STROM & WÄRME“ im Seitenkopf sind nicht mehr abgeschnitten.

### Hinweis
- Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen). Das Icon im Marketplace kann eine Weile brauchen, bis es sich ändert.

## [2026.11.4.12] - 2026-11-27

Korrektur: Alte, nicht neu geladene Seiten erzeugen keine falschen Fehlerberichte mehr.

### Behoben
- **Fehlerprotokoll:** Nach einem Update läuft eine offene Seite (Wandtablet, App, Browser-Tab) mit der alten Oberfläche weiter, bis sie neu geladen wird. Ihre Fehler, zum Beispiel „Maximum call stack size exceeded“ beim Neuaufbau, erschienen dann unter der neuen Version, obwohl sie längst behoben sind. Die Oberfläche schickt jetzt ihre eigene Version mit. Passt sie nicht zur installierten, wird die Meldung nicht eingetragen.

### Neu
- **Hinweis „Update installiert“:** Weicht die Version der geöffneten Seite von der installierten ab (beim Öffnen und nach jedem Neustart von Home Assistant geprüft), erscheint unten „Neu laden“. Im Tablet-Modus lädt die Seite einmal von selbst neu, nie während einer Eingabe oder bei offenem Fenster.

### Hinweis
- Seiten mit älterem Code (bis 2026.11.4.11) zeigen den Hinweis noch nicht. Nach diesem Update bitte einmal neu laden.

## [2026.11.4.11] - 2026-11-26

Korrektur: Die Einstellungen fragen bei fehlenden Messwerk-Daten nicht mehr ununterbrochen neu an.

### Behoben
- **Einstellungen / Messwerk:** Lieferte das Messwerk keine Daten (z. B. kurz nach dem Neustart), fragte die Einstellungsseite ununterbrochen neu an. Jetzt wartet sie 10 Sekunden bis zum nächsten Versuch.

## [2026.11.4.10] - 2026-11-26

Korrektur: Fehlt beim Speichern eines Raums etwas, zeigt Strom & Wärme jetzt, wo.

### Behoben
- **Raum-Dialog:** Fehlt ein Fenstersensor oder ein Thermostat, steht das jetzt direkt am Feld, und der Dialog springt dorthin. Vorher kam nur eine Meldung beim Speichern.
- **Fehlerprotokoll:** Hinweise zu Eingaben (z. B. fehlendes Gerät, ungültige Uhrzeit, Raum hat schon einen Elektroheizer) zählen nicht mehr als Programmfehler.

## [2026.11.4.9] - 2026-11-26

Korrektur der Akku-Hinweise auf der Startseite.

### Behoben
- **Speicher werden nicht mehr als schwache Batterie gemeldet.** Ausgenommen sind Sensoren von `battery_sim` und die als Batterie-Ladestand oder beim E-Auto eingetragenen Sensoren.
- **Auf „Später“ gestellte Akkus verdrängen keinen anderen mehr** aus den höchstens drei Akku-Hinweisen.

### Neu
- **„Nie melden“ am Akku-Hinweis** (nur Admin, gilt für alle Geräte). Wieder einschalten unter Einstellungen › Darstellung › Startseite mit „Wieder melden“.

## [2026.11.4.8] - 2026-11-25

Korrektur von drei gemeldeten Fehlern.

### Behoben
- **Modul 1: Lehnt ein Thermostat einen Befehl ab** (z. B. „Unable to communicate with the device“), versucht Strom & Wärme es nach 10 und nach 60 Sekunden noch einmal – nicht, wenn inzwischen ein neuer Befehl kam, das Gerät verstellt wurde oder die Heizung aus ist. Erst nach dem dritten Fehlversuch steht es in der Gerätediagnose. Als Programmfehler wird es nicht mehr gemeldet, auch beim Elektroheizer.
- **„RangeError: Maximum call stack size exceeded“** (zwei Meldungen): Die Korrektur aus 2026.11.4.7 reichte nicht, wenn ein Zusatz außerhalb von Strom & Wärme dieselbe Befehlsfunktion ebenfalls umhüllt. Jetzt verändert das Dashboard das Home-Assistant-Objekt gar nicht mehr. Nach dem Update die Seite neu laden, auch in länger offenen Browser-Tabs.
- **Fehlerprotokoll:** Anzeigefehler meldet jetzt immer die zuletzt aktive Seite.

## [2026.11.4.7] - 2026-11-25

Korrektur eines gemeldeten Fehlers und Modul 0 (v0.12 Build 4): Fenster im Grundriss genauer.

### Geändert
- **Fenster: Breite und Höhe.** Neben der Breite hat jedes Fenster jetzt auch eine Höhe (Grundriss bearbeiten → Fenster antippen). Vorgabe: 1,20 m, bodentief 2,20 m, Dachfenster 1,00 m. Breite × Höhe steht auch im Hinweis beim Darüberfahren.
- **Rollladen bei jedem Fenster:** „Rollladen“ ist jetzt ein eigener Schalter statt einer eigenen Fensterart – also auch **bodentief mit Rollladen** oder Dachfenster mit Rollladen. Fenster, die bisher „mit Rollladen“ waren, behalten ihren Rollladen und gelten als normales Fenster.

### Behoben
- **„RangeError: Maximum call stack size exceeded“ nach längerer Laufzeit (vor allem in der App auf iPhone und iPad).** Das Fehlerprotokoll legt einen Umschlag um die Befehle des Dashboards, um fehlgeschlagene Befehle zu erkennen. Home Assistant baut sein Verbindungsobjekt aber bei jeder Zustandsänderung neu auf – dabei kam jedes Mal ein weiterer Umschlag um den vorigen dazu. Nach Stunden lagen Tausende ineinander, und ein Befehl brach mit diesem Fehler ab (z. B. beim Speichern oder Laden einer Ansicht). Jetzt gibt es genau einen Umschlag. Ein Test prüft das mit 50.000 Neuaufbauten.
- **Modul 9 · Wetterkarte:** Ein Bild, das beim Neuzeichnen schon entfernt war, löste einen Folgefehler aus („Cannot read properties of null“).

## [2026.11.4.6] - 2026-11-25

Korrekturen für Modul 8 (v1.0.2) und Modul 0 (v0.12 Build 3).

### Behoben
- **Modul 8: „Wallbox reagiert nicht – der Befehl „16 A“ kam nach 3 Versuchen nicht an“ mehrmals in der Nacht.** Übernahm die go-e einen Befehl nicht sofort, wurde er in jedem Takt (alle 10 Sekunden) neu gesendet – im Verlauf standen dann Dutzende gleiche „16 A“-Einträge, und jede neue Runde schickte wieder eine Meldung aufs Handy. Jetzt:
  - Derselbe Befehl wird erst nach 8 Sekunden wiederholt, ab dem 3. Versuch nur noch jede Minute, „Laden aus“ (z. B. am Ladelimit) weiter alle 8 Sekunden.
  - Die Meldung aufs Handy kommt höchstens alle 3 Stunden und nennt, was die Wallbox stattdessen meldet (z. B. „meldet weiter 10 A, Höchststrom in der go-e-App 10 A“).
  - Modul 8 verlangt nie mehr Strom, als die go-e selbst zulässt (Höchststrom in der go-e-App und Ladekabel) – ein solcher Befehl könnte nie ankommen. Steht einmal im Verlauf.
- **Modul 8: „Wallbox von Hand umgestellt“ direkt nach „Befehl jetzt übernommen“.** Kam ein Befehl verspätet an, wurde der nächste Vergleich mit einem älteren Wunsch als Handumstellung gewertet und die Regelung pausierte 30 Minuten. Jetzt gilt der bestätigte Stand als eigener Stand, und zwei Minuten danach wird keine Handumstellung erkannt.
- **Modul 0: Der Zaun verschob sich immer wieder.** Gedrehte Elemente (z. B. ein Zaun mit ↻ 90° am Grundstücksrand) werden um ihre Mitte gedreht; gespeichert wird aber die ungedrehte linke obere Ecke. Bei einem langen Zaun liegt die weit außerhalb des Plans – sie wurde beim Speichern auf den Rand begrenzt, und der Zaun sprang bei jedem Speichern ein Stück. Jetzt muss nur die Mitte im Plan liegen. Außerdem bleibt beim Ändern von Breite, Tiefe oder „Normgröße“ die Mitte an ihrem Platz (vorher wuchs das Element nach rechts unten und wanderte, wenn es gedreht war), und das Sichtfeld des Baukastens rechnet gedrehte Elemente richtig ein.
  Die Markierung eines gedrehten Elements war außerdem ungedreht (ein senkrechter Zaun wurde als waagerechter Strich mit Anfasser markiert) – jetzt liegt sie genau auf dem Element; die Größe gedrehter Elemente ändert man über Breite und Tiefe.
  Bereits verschobene Zäune bitte einmal an ihren Platz ziehen und speichern – danach bleiben sie dort.
- **Modul 8 · „Heute“: Eine Ladung, die gestern Abend begonnen hat und noch läuft, fehlte** („0 Ladungen“, „Heute wurde noch nicht geladen“, obwohl kWh gezählt waren). Sie erscheint jetzt als „gestern 21:15 – jetzt“.

## [2026.11.4.5] - 2026-11-24

Korrekturen zu gemeldeten Fehlern.

### Behoben
- **Modul 1 · „Warum?“:** Das Fenster brach mit „undefined is not an object (evaluating 'L.ev')“ ab. Ursache: Die Zeitleiste und Modul 15 (Wartung) nutzten intern denselben Funktionsnamen – „Warum?“ lud dadurch die Wartung statt des Verlaufs. Im Fehlerprotokoll erschien das als Fehler in Modul 15 („_wtHtml · Versprechen“).
- **Kopieren auf iPad und iPhone:** „Kopieren“ im Fehlerprotokoll und in der Statistik meldete „Kopieren ging nicht“. Jetzt wird wie beim Sponsor-Schlüssel ein Ersatzweg genutzt; klappt auch der nicht, öffnet sich ein Fenster mit dem markierten Text zum Kopieren per langem Drücken.
- **Modul 11 · „Plan sichern“ und Modul 0 · „Datei herunterladen“:** riefen wegen desselben Namensproblems den Export-Dialog auf statt die Plan-Datei zu speichern.
- Ein Test prüft jetzt, dass keine Funktion im Dashboard doppelt benannt ist.

## [2026.11.4.4] - 2026-11-24

Drei neue Extras für Sponsor Max, Fenster- und Türkontakte im Grundriss und eine bessere Handy-Ansicht von Modul 0. Enthält alles aus den Testversionen 2026.11.4.4b1 bis b4 und die Korrekturen danach.

### Neu
- **Wohnklima-Zeugnis (Sponsor Max):** Schulnoten 1–6 je Raum und für das Haus – Temperatur, Luftfeuchte, Lüften und Schimmelrisiko (zählt doppelt). Wochenzeugnis montags, Monatszeugnis am 1., mit Tipp zum schlechtesten Fach, im Morgen-Briefing und Monatsbericht, optional als Push. Gilt auch für Messräume.
- **Heizkosten je Raum (Sponsor Max):** Euro je Raum für Heute, Woche, Monat und Heizsaison, auch als €/m². Elektroheizer gemessen (nur der Netzbezug, eigener Solarstrom zählt nicht), Thermostat-Räume geschätzt und – mit Gesamtzähler – genau auf den Zähler verteilt. Dazu die Kosten für Heizen bei offenem Fenster.
- **Wand-Tablet-Extras (Sponsor Max):** Ruhe-Anzeige mit Uhr und Räumen (eigener Raum zuerst), Nachtdimmung, Schlafen, Einbrennschutz, bis zu 4 Schnellaktionen, Alarm aus Modul 11 als Vollbild, Helligkeit über Fully Kiosk, Ladesteckdose für den Tablet-Akku (30–80 %).
- **Entitäten für Automationen:** `sensor.sw_wohnklima_note_…`, `binary_sensor.sw_schimmelrisiko_…`, `sensor.sw_heizkosten_…`, je Tablet `…_wach`, `…_zustand` und `button.sw_tablet_…_wecken` – nur solange das Extra an ist.
- **Modul 0 · Fenster- und Türkontakte:** Kontakt direkt am Fenster bzw. an der Tür, zweiter Kontakt für die Kippstellung, Anzeige zu / gekippt / offen im Plan (auch in Modul 1 und Modul 11), Übernahme alter Kontakt-Elemente und „Kontakte aus Modul 1 zuordnen“.

### Geändert
- **„Deine Extras“:** Statt „bald“ gibt es jetzt Schalter (Standard aus); ohne Sponsor Max steht dort „🔒 Sponsor Max“ mit kurzer Beschreibung.
- **Handy · Modul 0:** Der Plan sieht aus wie im Bearbeiten-Modus, alle Details an ihrem Platz. Die große Darstellung gibt es weiter unter **Ansicht ▾ › 🔍 Groß**.

### Behoben
- **Modul 0 · Handy:** Plan und Seite sind nicht mehr breiter als der Bildschirm.
- **Modul 0 · Heizkörper:** Temperatur und Wärmeschein liegen auf der Raumseite, Raumnamen überdecken die Temperatur nicht mehr.
- **Sponsor-Max-Extras** (gegenüber 2026.11.4.4b4): Entitäten wurden beim Neustart teils gelöscht und neu angelegt; nach Aus und An fehlten sie oder es gab „ID existiert schon“; Messräume fehlten nach einem Neustart im Zeugnis; Solarstrom des Elektroheizers wurde zum Netzpreis gerechnet; Fenster-Kosten in Räumen nur mit Elektroheizer standen auf 0 €; Tablet-Kacheln ohne Raumsensor-Temperatur und Ladeschleife bei Verbindungsfehlern; Zeilen der Extras erschienen auch im Abend-Briefing.

### Wichtig beim Update
- Update im Marketplace, danach Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen). Einstellungen, Pläne und Zuordnungen bleiben erhalten. Die neuen Extras sind zunächst aus.

## [2026.11.4.4b4] - 2026-11-24

Drei neue Extras für Sponsor Max – die „bald“-Einträge in „Deine Extras“ sind jetzt Schalter (Standard aus). Sponsor und alle anderen sehen dort „🔒 Sponsor Max“ mit kurzer Beschreibung.

### Neu
- **Wohnklima-Zeugnis:** Schulnoten 1–6 je Raum und für das Haus (nach Fläche gewichtet). Fächer Temperatur (Abstand zum Heizplan), Luftfeuchte (40–60 %), Lüften (Stoßlüften statt Dauerkipp) und Schimmelrisiko (Feuchte über 70 % oder Taupunkt nah an der Wand, zählt doppelt). Gemessen wird alle 5 Minuten, auch in Messräumen. Fehlt ein Sensor, entfällt das Fach; unter 5 Tagen (Monat: 20) gibt es „noch kein Zeugnis“. Karte mit Woche/Monat, Raum-Details mit 8-Wochen-Verlauf und Tipp (nennt den Luftentfeuchter, wenn er im Raum steht). Wochenzeugnis Mo 0:05, Monatszeugnis am 1. – Ereignis `fenster_heizung_wohnklima_zeugnis`, optional als Push. Grenzwerte je Raum einstellbar.
- **Heizkosten je Raum:** Rangliste in € oder €/m² für Heute, Woche, Monat und Heizsaison mit Prognose für den Monat. Elektroheizer mit Energiezähler am Gerät gelten als gemessen, sonst Leistung × Laufzeit; Thermostat-Räume bekommen ihren Anteil aus Heizlast × Ventilöffnung. Mit Gesamtzähler (Gas, Öl, Wärmepumpe) ergibt die Summe aller Räume genau den Zähler, ohne Zähler wird mit Preis und Wirkungsgrad geschätzt – immer als „ca.“ gekennzeichnet. Fenster-offen-Kosten aus dem Lüftungsverlust (Luftwechsel, Raumvolumen, Außentemperatur). Räume ohne Thermostat und Heizer erscheinen nicht.
- **Wand-Tablet-Extras** (im Tablet-Modus): Ruhe-Anzeige mit großer Uhr und Raumkacheln, der gewählte Raum zuerst; Nachtdimmung (22–6, 23–6 oder nach Sonne) mit roter oder Teal-Uhr; „Schlafen“ macht nachts ganz dunkel; Einbrennschutz; bis zu 4 Schnellaktionen auf der Startseite; Alarm aus Modul 11 als Vollbild mit Ton am Tablet („Ton stumm 60 s“, „Melder im Plan zeigen“). Mit Fully Kiosk wird die echte Helligkeit gestellt, ohne Fully dunkelt eine Ebene ab. Ladesteckdose hält den Tablet-Akku zwischen 30 und 80 %. Ein Alarm aus Modul 11 schaltet auch das Display ein.
- **Entitäten** (nur solange das Extra an ist): `sensor.sw_wohnklima_note_haus` / `_<raum>`, `binary_sensor.sw_schimmelrisiko_<raum>`, `sensor.sw_heizkosten_haus_monat`, `sensor.sw_heizkosten_<raum>_heute` / `_monat`, `sensor.sw_heizkosten_fenster_offen_monat`, je Tablet `binary_sensor.sw_tablet_<name>_wach`, `sensor.sw_tablet_<name>_zustand` und `button.sw_tablet_<name>_wecken`.
- **Morgen-Briefing und Monatsbericht:** montags die Wochennote, sonst Räume mit Schimmelrisiko an mehreren Tagen, Heizkosten von gestern mit dem teuersten offenen Fenster; im Monatsbericht Wohnklima-Note und Heizkosten.
- **Testlabor (Entwickler-Zugang):** „35 Tage Beispielwerte“ und „Zeugnis jetzt“ in den Einstellungen der Extras.

### Geändert
- Endet Sponsor Max oder wird ein Extra ausgeschaltet, verschwinden seine Entitäten; Einstellungen und Tageswerte bleiben 30 Tage erhalten.

## [2026.11.4.4b3] - 2026-11-24

### Geändert
- **Handy · Modul 0:** Die normale Ansicht zeigt den Plan jetzt wie im Bearbeiten-Modus: Melder, Technik und Lampen stehen an ihrem Platz statt gesammelt in der Raumecke, Raumnamen und Temperaturen in normaler Größe („Speisekammer“ statt „Sp… ka…“). Die bisherige Handy-Darstellung mit großer Schrift und Symbolleiste gibt es weiter unter **Ansicht ▾ › 🔍 Groß** – die Wahl merkt sich das Gerät.

### Behoben
- **Modul 0 · Überlappungen:** Raumnamen legen sich nicht mehr über die Temperatur am Heizkörper.

## [2026.11.4.4b2] - 2026-11-24

### Behoben
- **Handy · Modul 0:** Der Plan und die ganze Seite waren auf dem iPhone nach rechts verschoben bzw. breiter als der Bildschirm (rechter Rand, „…“-Knopf und Zoom-Leiste abgeschnitten). Kein Element kann die Seite jetzt mehr breiter machen als den Bildschirm; der Plan passt sich immer der Breite an.

## [2026.11.4.4b1] - 2026-11-24

Erste Testversion für 2026.11.4.4 – Fenster und Türen zeigen, ob sie offen sind. Modul 0 v0.12.

### Neu
- **Modul 0 · Fenster- und Türkontakte:** Der Kontakt gehört jetzt zum Fenster bzw. zur Tür selbst („Kontakt aus Home Assistant“ im Seitenfeld, mit Suchfeld und Vorschlägen). Hat der Raum in Modul 1 einen passenden Fensterkontakt, steht er als „Übernehmen“ direkt darunter. Fenster können einen zweiten Kontakt für die Kippstellung bekommen; Fenstergriffe, die „gekippt“ melden, werden erkannt. Garagentore können auch ihre Tor-Entität nutzen.
- **Im Plan:** Fenster zeigen zu, gekippt (orange) und offen (rot, Flügel aufgeschwenkt), Türen mit Kontakt zeigen ihr Blatt geschlossen in der Wand oder rot aufgeschwenkt. Liefert ein Kontakt nichts, ist das Fenster gestrichelt mit „?“. Ab 5 Minuten zeigt ein Chip „offen · 25 min“ (auf dem Handy nur die Farbe). Gilt in Modul 0, in der Wärmekarte von Modul 1 und im Plan von Modul 11.
- **Alte Kontakt-Elemente übernehmen:** Liegen Elemente „Tür-/Fensterkontakt“ höchstens 60 cm von einem Fenster oder einer Tür, bietet „Grundriss bearbeiten“ an, sie zu übernehmen – die Symbole verschwinden danach. Das Technik-Element heißt jetzt „Kontakt (frei)“, z. B. für Briefkasten oder Schrank.
- **Etage & Plan › „Kontakte aus Modul 1 zuordnen“:** verteilt die Fensterkontakte aus Modul 1 Raum für Raum auf Fenster und Türen – nur, wenn es eindeutig ist.

### Behoben
- **Modul 0 · Heizkörper:** Die Temperatur stand quer über dem Heizkörper (bei senkrechten Heizkörpern auch über dem Fenster daneben), der Wärmeschein ging teils in die Wand. Beides liegt jetzt auf der Raumseite neben dem Heizkörper.

## [2026.11.4.3] - 2026-11-24

Fehlerprotokoll, alle Module an einer Stelle, ein echter Heizkörper im Grundriss und viele Korrekturen. Enthält alles aus den Testversionen 2026.11.4.3b1 bis b5.

### Neu
- **Fehlerprotokoll** unter Einstellungen → System: alle Programmfehler von Strom & Wärme der letzten 30 Tage, gleiche Fehler zusammengefasst. Bereinigt um Namen, Werte, Adressen und Kennungen. Auf Wunsch (eigener Schalter, einmalige Nachfrage) werden die Fehler anonym an den Entwickler gesendet – „Das wird gesendet“ zeigt jeden Bericht vorher genau so, wie er rausgeht.
- **Modul 0 · Heizkörper wie in echt:** maßstäblich mit Lamellen und Thermostatkopf statt Symbol. Länge und Tiefe einstellbar, drehen, „An Wand“ stellt ihn parallel an die nächste Wand. Heizt er, glüht er orange.
- **Einstellungen › Module:** alle Module an einer Stelle – Zeile öffnet die Einstellungen, Schalter rechts schaltet ein und aus, Status und Probleme in der Zeile, Filter Alle / Stabil / Beta / Probleme, darunter Ausgeschaltet und Eigene Module. Ausschalten lässt sich im Hinweis zurücknehmen.

### Geändert
- **Modul 0 · Verbinden mit Home Assistant:** Heizkörper, Thermostat, Melder, Kamera, Markise und alle anderen Elemente wählen ihre Entität mit Suchfeld und Vorschlägen. Entitäten aus dem Raum im Plan kommen zuerst, gleich benannte Thermostate sind an der Entität unterscheidbar, keine Begrenzung mehr auf 20–30 Einträge.
- **Messwerk · Akku aus Modul 19:** Ist die Batterie nur im Hausfluss eingerichtet, schlägt das Messwerk sie vor; „Übernehmen“ trägt sie mit dem richtigen Vorzeichen unter Haus › Energiequellen ein. Gleiches für Solar und Netz.
- **Messwerk · Hausfluss-Sensoren** heißen jetzt nach Kachel und Feld („PV Dach · Leistung“) statt „Power“ oder „Bottom“; ausgeschaltete Kacheln werden nicht geprüft.

### Entfernt
- Der Knopf **Module** im Store und das Fenster „Module“ – alles steht unter Einstellungen › Module.

### Behoben
- **Aufklappbereiche bleiben offen:** „iPhone: Das muss stimmen“, „Heizkörper · ändern“ und alle anderen klappten bei jedem neuen Wert aus Home Assistant wieder zu.
- **Messwerk · Solar nachts:** Wechselrichter wie Fronius SolarNet, die nachts „nicht verfügbar“ melden, gelten nicht mehr als Problem („nachts aus“). Tagsüber wird ein ausgefallener Solar-Sensor gemeldet.
- **Weihnachts-Theme:** Der Tageswechsel um Mitternacht (neues Türchen, Adventssonntag) kommt jetzt ohne Neustart an.
- **Modul 0 · Raum-Sensoren** (Fläche, Temperatur, Lampen, Bewegung je Raum) aktualisierten sich nach Änderungen teils nicht und erzeugten Fehlermeldungen im Log.
- **Sensorsuche:** Das Suchfeld bleibt beim Tippen stehen, auch wenn Home Assistant neue Werte schickt.

### Wichtig beim Update
- Update im Marketplace, danach Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen). Einstellungen, Pläne und Zuordnungen bleiben erhalten.

## [2026.11.4.3b5] - 2026-11-24

Fünfte Testversion für 2026.11.4.3.

### Behoben
- **Aufklappbereiche bleiben offen:** „iPhone: Das muss stimmen“, „Heizkörper · ändern“, „Welche Kacheln einfließen“ und alle anderen Aufklappbereiche klappten bei jedem neuen Wert aus Home Assistant wieder zu. Die App merkt sich jetzt, was offen ist – auf Seiten und in Fenstern, bis die Seite neu geladen wird.
- **Sensorsuche:** Das Suchfeld bleibt beim Tippen stehen, auch wenn Home Assistant neue Werte schickt.

### Geändert
- **Modul 0 · Heizkörper wie in echt:** Der Heizkörper erscheint im Plan maßstäblich als Heizkörper mit Lamellen und Thermostatkopf statt als Symbol. Länge (30–300 cm) und Tiefe (6–30 cm) sind einstellbar, er lässt sich drehen und mit „An Wand“ parallel an die nächste Wand stellen. Heizt er, glüht er orange und strahlt Wärme in den Raum; aus oder nicht verbunden ist er grau.
- **Modul 0 · Verbinden mit Home Assistant:** Heizkörper, Thermostat, Klima, Melder, Kamera, Markise und die anderen Elemente wählen ihre Entität jetzt wie überall sonst – mit Suchfeld, Vorschlägen und „Nach Raum“. Entitäten aus dem Raum, in dem das Element im Plan steht, kommen zuerst; schon im Plan verwendete rutschen nach unten. Unter jedem Namen steht die Entität, gleich benannte Thermostate sind so unterscheidbar. Die Begrenzung auf 20–30 Einträge entfällt.

## [2026.11.4.3b4] - 2026-11-23

Vierte Testversion für 2026.11.4.3 – alle Module an einer Stelle.

### Geändert
- **Einstellungen › Module** ist jetzt der einzige Ort für Module: Ein Tipp auf die Zeile öffnet die Einstellungen des Moduls, der Schalter rechts schaltet es ein oder aus (nur Admins). Status, Version und Probleme („1 Sensor ohne Wert“, „Noch nicht eingerichtet“) stehen in derselben Zeile. Filter oben: Alle, Stabil, Beta & Entwicklung, Probleme.
- Darunter „Ausgeschaltet“ (mit Schaltern, nichts wird gelöscht) und „Eigene Module“ (per Adresse hinzufügen, entfernen, Marketplace, „Wie funktionieren Module?“).
- Beim Ausschalten erscheint kurz „Modul … ausgeschaltet · Rückgängig“.
- Auf dem Handy zeigt jede Zeile nur „Modul N · Status“; „Ausgeschaltet“ und „Eigene Module“ sind eingeklappt.

### Entfernt
- Der Knopf **Module** im Store und das Fenster „Module“. „Module verwalten“ unter Erweiterungen führt nicht mehr in ein eigenes Fenster – die Suche „Module ein- und ausschalten“ springt direkt zu Einstellungen › Module.

## [2026.11.4.3b3] - 2026-11-23

Dritte Testversion für 2026.11.4.3 – das Messwerk versteht den Hausfluss (Modul 19) besser.

### Behoben
- **Messwerk · Batterieleistung:** Ist der Akku nur in Modul 19 eingerichtet (eine Kachel mit „Beides, ein Sensor“ oder getrennt Laden/Entladen), schlägt das Messwerk diesen Sensor jetzt vor. Ein Tipp auf „Übernehmen“ trägt ihn unter Haus › Energiequellen ein – mit dem Vorzeichen der Kachel („Vorzeichen umkehren“ wird zu „Entladen positiv“). Gleiches für Solar und Netz. Sind Laden und Entladen getrennt gewählt, erscheint „Batterieleistung“ nicht mehr als offen.
- **Messwerk · Hausfluss-Sensoren:** Statt „Power“ oder „Bottom“ steht jetzt der Kachelname und das Feld da, z. B. „PV Dach · Leistung“ oder „Hyper 2000 · Wert unten“. Ausgeschaltete Kacheln werden nicht mehr geprüft.
- **Messwerk · Solar nachts:** Wechselrichter wie Fronius SolarNet melden nachts „nicht verfügbar“. Das gilt nachts (Sonne unter 5°) nicht mehr als Problem, sondern zeigt „nachts aus“ – für alle Solar-Sensoren, auch die im Hausfluss. Tagsüber wird ein ausgefallener Solar-Sensor jetzt gemeldet.

## [2026.11.4.3b2] - 2026-11-23

Zweite Testversion für 2026.11.4.3 – zwei Fehler, die die Fehler-Statistik gleich am ersten Abend gefunden hat.

### Behoben
- **Modul 0 · Raum-Sensoren:** Die Aktualisierung der Raum-Entitäten (Fläche, Temperatur, Lampen, Bewegung je Raum) lief nach Änderungen in einem Hilfs-Thread. Home Assistant meldete dann „calls async_dispatcher_send from a thread other than the event loop“ – im schlimmsten Fall kann das Home Assistant stören. Läuft jetzt im Event-Loop.
- **Weihnachts-Theme:** Der Minutentakt lief ebenfalls in einem Hilfs-Thread. Der Tageswechsel um Mitternacht (neues Türchen, Adventssonntag) kam deshalb bei den Entitäten nicht an, bis Home Assistant neu startete. Läuft jetzt im Event-Loop.
- Fehler-Statistik: Fehler aus den Raum-Sensoren von Modul 0 werden „Modul 0“ zugeordnet statt „Allgemein“.

## [2026.11.4.3b1] - 2026-11-23

Testversion für 2026.11.4.3: **Fehler-Statistik** – Programmfehler finden, bevor du sie melden musst. Enthält alle Korrekturen aus 2026.11.4.2.

### Neu
- **Fehlerprotokoll** unter Einstellungen → System: alle Programmfehler von Strom & Wärme der letzten 30 Tage, gleiche Fehler zusammengefasst mit Anzahl, Zeitraum, Modul, Version und Home-Assistant-Version. „Kopieren“ je Fehler oder für alle – fertig für den Support oder ein GitHub-Issue. Einzelne Einträge entfernen oder alles löschen.
- **Erfasst werden nur Programmfehler** aus drei Quellen: Backend (Ausnahmen und Fehlermeldungen von Strom & Wärme), Befehle zwischen Oberfläche und Backend (z. B. „expected str at 'id'“, unbekannte Befehle nach einem Update ohne Neustart) und Anzeigefehler im Dashboard. Erwartete Antworten wie „noch nicht bereit“ zählen nicht, Probleme der Geräte-Diagnose auch nicht.
- **Bereinigt:** Entitäten (sensor.* statt Namen), Namen in Anführungszeichen, Zahlen und Werte, Adressen, Dateipfade und Kennungen werden vor dem Speichern entfernt.
- **Fehlerberichte senden** (freiwillig): eigener Schalter im Fehlerprotokoll, getrennt von der Versions-Statistik, mit eigener zufälliger Kennung. Gesendet wird höchstens 1× am Tag und nur, wenn es seit dem letzten Bericht neue Fehler gibt.
- **Einmalige Nachfrage** für alle, die bei der Versions-Statistik mitmachen oder eine Beta nutzen. Ohne „Ja“ wird nichts gesendet.
- **Volle Einsicht:** „Das wird gesendet“ zeigt den nächsten Bericht genau so, wie er rausgeht. Jeder Fehler zeigt, ob er im nächsten Bericht steht; mit „weglassen“ wird er nie gesendet. „Jetzt senden“ und „Meine Berichte auf dem Server löschen“ (schaltet aus und vergisst die Kennung).
- **Statistik-Server (Cloudflare-Worker):** nimmt Fehlerberichte an (`POST /v1/errors`, höchstens 50 Fehler, 1 Bericht pro Kennung und Stunde, jedes Feld geprüft, keine IP-Adressen, nach 90 Tagen gelöscht) und zeigt sie im Dashboard im neuen Reiter **„Fehler“**: gleiche Fehler aller Nutzer als eine Zeile, sortiert nach betroffenen Installationen, mit Filtern, Verlauf und Detailansicht.
- **Dashboard:** Status je Fehler (offen, in Arbeit, behoben in Version …, ignorieren) mit automatischer Prüfung – taucht ein behobener Fehler wieder auf, steht er rot als „wieder da“ oben. „GitHub-Issue anlegen“ öffnet ein vorausgefülltes Issue.

### Wichtig beim Update
- Testversion: Das Fehlerprotokoll bleibt auf deinem Home Assistant, bis du „Fehlerberichte senden“ einschaltest.
- Für den Entwickler: Worker-Datenbank einmal aktualisieren (`npx wrangler d1 execute stats --remote --file=schema.sql`), dann `npx wrangler deploy`. Siehe statistik-worker/README.md.

## [2026.11.4.2] - 2026-11-23

Korrektur zu 2026.11.4.1: Elektroheizer lassen sich wieder speichern, die Sonne steht wieder außerhalb des Hauses und scheint durch alle Fenster, die Wetterkarte lädt schneller.

### Behoben
- **Modul 1 · Elektroheizer bearbeiten, pausieren, in anderen Raum stellen, entfernen, wiederherstellen und endgültig löschen** brach mit „expected str at 'id'“ ab. Home Assistant belegt das Feld „id“ in jeder Nachricht mit einer eigenen Nummer; die Befehle nutzen dafür jetzt ein eigenes Feld. Neue Heizer anlegen war nicht betroffen.
- **Modul 0 · Sonne im Raum:** Mit der Ebene „Sonne“ lag das Sonnensymbol bei schräger Richtung (z. B. Südwest) in der Hausecke, also mitten in einem Raum. Es steht jetzt immer außerhalb des Hauses in Sonnenrichtung.
- **Modul 0 · Keine Sonne durch die Fenster:** Fenster, die etwas außen auf der Wand gezeichnet sind, wurden für das Sonnenlicht nicht erkannt („keine Sonne durch die Fenster“, obwohl die Sonne darauf stand). Jetzt zählt jedes Fenster bis zur Wandstärke neben der Wandlinie, der Lichtstreifen beginnt an der Wand.
- **Modul 9 · Wetterkarte lädt schneller:** Grundkarte (Satellitenbild, Kreise) und Warnungen bzw. Regenradar kommen jetzt als zwei Bilder. Die Grundkarte wird nur einmal geladen; alle 5 Minuten und beim Umschalten zwischen Warnungen und Regenradar kommt nur noch die dünne Wetter-Ebene neu, die jeweils andere wird im Hintergrund vorgeladen.
- Gleicher Fehler behoben beim **Übernehmen von Vorschlägen in Modul 9** (Akku, Auto, Heizen) und **Modul 0 · Sichern & Einlesen** (älteren Stand wiederherstellen).

### Wichtig beim Update
- Update im Marketplace, danach Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen). Deine Heizer und Einstellungen bleiben erhalten.

## [2026.11.4.1] - 2026-11-23

Korrektur zu 2026.11.4: **Modul 0** wird am Handy übersichtlich (neue Handy-Ansicht, Modul 0 v0.11) und **Modul 8** zählt die Kilometer je Tag ohne Sprünge (v1.0.1).

### Behoben
- **Modul 0 · Raumnamen ragten in den Nachbarraum** oder lagen unter Temperatur, Meldern und Geräten (z. B. „Sportzimmer“, „Schlafzimmer“ am Handy). Fand die Beschriftung keinen freien Platz, wurde sie in die Raummitte gelegt – auch über die Wand hinaus. Jetzt bleibt sie immer im Raum, wird bei Bedarf kleiner und an der Wortfuge getrennt („Sport-/zimmer“, „Ankleide-/zimmer“). Gilt auch für Tablet, PC, Wärmekarte, Lichtkarte und Modul 11.
- **Modul 8 · Ein Tag mit viel zu vielen Kilometern:** Lieferte der Kilometerstand-Sensor ein paar Tage keinen Wert (Auto schläft, Hersteller-Cloud offline), wurde die ganze Strecke auf den Tag gebucht, an dem der Wert zurückkam (z. B. 836 km an einem Tag). Jetzt wird sie gleichmäßig auf die Tage seit der letzten Messung verteilt. Sprünge über 1.500 km pro Tag (falscher Wert, Tachotausch) werden nicht mehr gezählt.
- **Update-Hinweis:** Korrektur-Versionen mit vierter Stelle (z. B. 2026.11.4.1) werden jetzt als neuer erkannt als die Version davor.

### Neu
- **Modul 0 · Status-Leiste je Raum** (Handy): Temperatur links, rechts die Geräte mit Zustand („läuft“, „aus“, Watt), Melder und Lampen – immer an derselben Stelle oben im Raum. Schmale Räume bekommen eine zweite Zeile, Raumname und Fläche stehen frei darunter.
- **Modul 0 · Neue Werkzeugleiste** (Handy): Etage, „Ansicht“ (Modern, Bauplan, Hell, Maße), Bearbeiten und „⋯“ (Räume, Ebenen, Sichern & Einlesen, Einstellungen, Plan-Check) in einer Zeile; die Ebenen als Wischleiste. Der Plan beginnt deutlich weiter oben.
- **Modul 0 · Sonderfälle:** Reicht der Platz nicht, werden Symbole zu farbigen Punkten; bei vielen Symbolen endet die Leiste mit „+2“; in sehr kleinen Räumen zeigt ein Farbpunkt die Temperatur. Raum antippen öffnet wie bisher das Raum-Blatt mit allen Werten.
- **Modul 8 · Kilometerstände nachtragen** (Statistik › Kilometer & Verbrauch, nur Admins): echte Stände eingeben, z. B. „28.10. 13155 / 29.10. 13218 / …“. Zwischen zwei Ständen wird die Strecke auf die Tage verteilt, die bisher gezählten Kilometer des Fahrzeugs in diesem Zeitraum werden ersetzt. Ladungen bleiben unverändert. Funktioniert mit und ohne Kilometer-Sensor.

### Wichtig beim Update
- Update im Marketplace (Einstellungen → Marketplace oder Einstellungen → Updates), danach Home Assistant neu starten und die Seite neu laden, in der App die App ganz schließen und neu öffnen. Deine Einstellungen bleiben erhalten.
- Wer 2026.11.4 nutzt, sieht den Hinweis auf diese Version nur im Marketplace, nicht in Strom & Wärme selbst (dort war die vierte Stelle noch nicht bekannt). Ab 2026.11.4.1 klappt auch der eigene Hinweis.
- Modul 0: Tablet und PC zeigen den Plan wie bisher; Status-Leiste und neue Werkzeugleiste gibt es nur auf schmalen Bildschirmen (unter 600 Pixel).
- Modul 8: Falsche Tage aus der Zeit vor dem Update korrigierst du einmalig mit „Kilometerstände nachtragen“. Danach stimmen auch „Ø pro Tag“, „am meisten“ und die Jahres-Hochrechnung. Liefert ein Sensor statt „nicht verfügbar“ tagelang den alten Wert weiter, kann Modul 8 die Lücke nicht erkennen – dann hilft ebenfalls „Kilometerstände nachtragen“.

## [2026.11.4] - 2026-11-23

Vierte stabile Version im November: **Ein Bauplan für dein ganzes Haus.** Das neue Modul 0 wird der gemeinsame Grundriss aller Module, Modul 18 zeigt das Licht darin, ab dem 1. Dezember kommt das Weihnachts-Theme mit Adventskalender, Modul 1 bekommt den neuen Elektroheizer, und **Modul 8 Elektroauto & Wallbox** sowie **Modul 11 Rauch- & Sicherheitsmelder** sind stabil (1.0). Die Version enthält alles aus den Testversionen 2026.11.4b1 bis 2026.11.4b59. README und Bedienungsanleitung sind an diese Version angepasst (Kapitel 24 „Neu in Version 2026.11.4“).

### Neu
- **Modul 0 · Haus & Grundriss (neu, Beta v0.10):** der gemeinsame Bauplan für Modul 1 (Wärmekarte), Modul 11 (Melder) und Modul 18 (Lichtkarte). Baukasten 2.0 mit Türen und Fenstern in allen Arten (auch schräg), Treppenarten, Möbeln, Außenbereich, Markise, mobilen Geräten, Haustechnik und Notfall-Punkten; Sonnenlicht, Ebene „Jetzt“ mit Raum-Sensoren, Raum-Blatt, Bereiche anlegen, Zoom, Vollbild, Export und Dashboard-Karte, Sichern & Einlesen mit Verlauf. Der Grundriss aus Modul 11 zieht beim ersten Start automatisch um.
- **Modul 18 · Licht & Lampen (Addon v0.9):** Lichtkarte im Grundriss von Modul 0 mit der echten Lampenfarbe, Lampen selbst anlegen und Räumen zuordnen (Reiter „Lampen“), Lampen im Plan, Regeln für Bewegung, Alle weg, Alarm und Abends.
- **Weihnachts-Theme & Adventskalender:** automatisch vom 1. bis 27. Dezember in allen Modulen – Lichterkette, Adventskranz nach Adventssonntag, Countdown bis Heiligabend, Adventskalender in mehreren Varianten mit Tagesinhalten und Tagesschlüsseln für Sponsor und Sponsor Max (nur am jeweiligen Tag gültig). Einstellungen unter Einstellungen → Darstellung → Weihnachts-Theme.
- **Szenen-Banner für alle Module:** Lüftung, Rollläden, Wärmepumpe, Garten, Pool & Sauna, Batteriespeicher und Wartung haben jetzt ein eigenes Banner; die Handy-Ansicht der Banner ist korrigiert.
- **Modul 1 (v1.9) · Elektroheizer 2.0:** Einrichtungs-Assistent in vier Schritten (Gerät mit Vorschlägen, Raum, Leistung per Vorlage oder **Messen** mit dem Leistungssensor, Regeln) mit Testlauf. Heizer stehen unter Modul 1 · Einstellungen › Geräte (der Reiter „Elektroheizer“ entfällt) – mit Bearbeiten, Pausieren, **In anderen Raum stellen**, **Entfernen** mit Rückgängig und Papierkorb (30 Tage).
- **Modul 8 · Elektroauto & Wallbox – Stabil 1.0:** „Wer lädt gerade?“ von Hand umstellen, Gastfahrzeug auch beim Bearbeiten, Modus beim Anstecken je Fahrzeug, Sonnenanteil von Hand ändern, Befehls-Rückmeldung, Diagnose und erweiterter Einrichtungs-Check.
- **Modul 11 · Rauch- & Sicherheitsmelder – Stabil 1.0:** neue Optik ohne Aufklappmenüs und Popups, Alarm mit Stufen und „Verstanden“, ausgeschaltete Melder, Warnmeldungen ohne Vollbild-Alarm, Test am Melder wird erkannt und eingetragen, Grundriss 2.0 mit frei geformten Räumen, Ausgängen und Durchgängen, Diagnose und Anleitung.
- **Modul 14 · Dynamischer Stromtarif (v0.9):** Tarif-Dienst für heute und morgen, Preisband-Banner, Fenster je Gerät, Preisalarm, „Lohnt sich dein Tarif?“.
- **Modul 15 · Wartung & Erinnerungen (v0.2):** echte Termine statt Beispielbilder.
- **Modul 17 · Müllabfuhr (Addon) – Stabil 1.0** und **Modul 20 · Abrechnungen (Addon) – Stabil 1.6:** Reinholen, Sondertermine und Morgen-Briefing; Abrechnungen mit Übersicht & Prognose, Rechnungen, Anbindung an die Module, Einspeisung mit Abschlägen, Balkonkraftwerk, Grund- und Einmalgebühren, Tarifwechsel-Rechner.
- **Modul 9 · Wetter & Warnungen – Stabil 1.0:** DWD-Wetterkarte mit Warnungen und Regenradar, Rückblick, Änderungsverlauf mit Rückgängig.
- **Versions-Statistik** (freiwillig, anonym): Abfrage beim ersten Start nach dem Update, Seite unter Einstellungen → System → Versions-Statistik.

### Geändert
- **Marketplace statt HACS:** Ab Home Assistant 2026.11 ist HACS als Marketplace eingebaut. Strom & Wärme spricht dann überall vom Marketplace – Update-Hinweis, Beta-Sperre, Sponsor Max, Versionen, Store-Anleitungen – und öffnet die Seite von Strom & Wärme über „Im Marketplace öffnen“. Mit Home Assistant 2026.10 oder älter bleibt alles bei HACS. README und Anleitung beschreiben die Installation über **Einstellungen → Marketplace → Über Link hinzufügen**.
- Einstellungs-Knopf oben rechts öffnet in jedem Modul (auch bei Addons und auf der Startseite) die passenden Einstellungen.
- Modul 1: Raumeinstellungen zeigen beim Elektroheizer nur noch eine Kurzinfo; Entfernen räumt auf (Schalter „Elektroheizer aktiv“ bleibt nicht als „nicht verfügbar“ stehen).

### Behoben
- Modul 8: Ladelimit wurde ohne erkannte Karte überfahren; nachts geladene Ladungen zeigten 1–2 % Sonne.
- Modul 9: Wetterkarte zeigte keine Warnfarben und flackerte.
- Modul 11: PDF-Knöpfe in der App, roter Alarm beim Zurückwechseln in die App, Anzeigefehler auf dem Tablet.
- Modul 1: Die PV-Reserve ließ sich im Dashboard nicht über 100 W einstellen.

### Wichtig beim Update
- Update im Marketplace (Einstellungen → Marketplace oder Einstellungen → Updates; bis Home Assistant 2026.10 in HACS), danach Home Assistant neu starten und die Seite neu laden, in der App die App ganz schließen und neu öffnen. Deine Einstellungen bleiben erhalten.
- Bestehende Elektroheizer werden beim ersten Start in die neue Geräteliste übernommen, die Raum-Einstellungen bleiben unverändert. Nach „In anderen Raum stellen“ ist der Schalter „Elektroheizer aktiv“ eine neue Entität im neuen Raum – Automationen bitte anpassen.
- Der Grundriss liegt jetzt in Modul 0. Wer von 2026.11.3 kommt: Der Plan aus Modul 11 wird automatisch übernommen, eine Umzugs-Kopie bleibt 90 Tage erhalten.
- Das Weihnachts-Theme startet von selbst am 1. Dezember; abschalten unter Einstellungen → Darstellung → Weihnachts-Theme.

## [2026.11.4b59] - 2026-11-23

**Modul 1 · Fenster & Heizung** v1.9 Build 9 – Elektroheizer 2.0 (Build 1 bis 4): einfach hinzufügen und sauber entfernen.

### Neu
- **Einrichtungs-Assistent für Elektroheizer** in vier Schritten statt zwölf Feldern:
  - Gerät: Vorschläge nach Name (Heizer, Radiator, Lüfter, Steckdose …), dazu Suche über alle Schalter und Klima-Geräte. Thermostate der Räume und schon eingerichtete Heizer stehen nicht zur Wahl.
  - Raum: Räume als Kacheln mit Raumbild und Temperatur; Räume mit Heizer sind gesperrt. Kommt man aus einem Raum, entfällt der Schritt.
  - Leistung: Vorlagen (Ölradiator, Heizlüfter, Infrarot-Paneel, Konvektor) oder eigene Werte, mit Hinweis für Steckdosen und Klima-Geräte.
  - Fertig: Name, „Heizen bis“ (Vorschlag aus dem Raum), Thermostate, Stufen regeln; Priorität und Zeitfenster unter „Mehr Einstellungen“; Hinweis zum aktuellen Überschuss.
- **Einstiege:** Raumkarte „⋯“ › Elektroheizer hinzufügen, Modul 1 · Einstellungen › Geräte › Elektroheizer („+ Elektroheizer hinzufügen“), Raumeinstellungen und Grundriss (Gerät „Mobiler Heizer“ › Jetzt einrichten).
- **Elektroheizer unter „Geräte“:** Modul 1 · Einstellungen hat nur noch die Reiter „Regeln“ und „Geräte“. Unter „Geräte“ steht der Elektroheizer ganz oben (wie der Luftentfeuchter); dahinter die Liste aller Heizer mit Status und die PV-Regeln für alle Heizer (Reserve, Einschalten nach, Mindestlaufzeit, Ladestand).
- **Geräte-Blatt je Heizer** (Raumkarte, Liste): Status und Bericht wie bisher, dazu
  - Bearbeiten: Name, Leistung, „Heizen bis“, Thermostate, Priorität und Zeitfenster im Assistenten (Schritte Leistung und Regeln)
  - Pausieren / Fortsetzen: bleibt eingerichtet, heizt nicht (gleich wie der Schalter „Elektroheizer aktiv“)
  - In anderen Raum stellen: Raum als Kachel, „Heizen bis“ mit Vorschlag aus dem neuen Raum. Im alten Raum wird der Heizer ausgeschaltet und die Thermostate laufen wieder; Statistik, Verlauf und Pausen-Stellung ziehen mit. Der Schalter „Elektroheizer aktiv“ gehört danach zum neuen Raum (neue Entität).
- **Geräteliste der Elektroheizer:** Jeder Heizer ist jetzt ein eigenes Gerät mit fester ID, Namen und Raum (eigener Speicher, mit automatischen Sicherungskopien). Grundlage für Einrichtungs-Assistent, Reiter „Geräte“, Raum wechseln und Papierkorb in den nächsten Builds.
- **Automatische Übernahme:** Beim ersten Start wird jeder Raum mit eingeschaltetem Elektroheizer in die Liste übernommen. Räume mit ausgeschaltetem Heizer, aber eingetragenem Gerät landen im Papierkorb (30 Tage). Die Raum-Einstellungen werden dabei nicht verändert.
- **Heizer entfernen** im Geräte-Blatt: Ein Dialog zeigt vorher, was passiert (Heizer aus, Thermostate zurück, Schalter weg, Gerät bleibt in Home Assistant) und wie viele Automationen den Schalter nutzen. Statistik behalten oder löschen. Danach 10 Sekunden „Rückgängig“.
- **Papierkorb** („Zuletzt entfernt“ unter Geräte › Elektroheizer): 30 Tage wiederherstellen – mit gleichem Namen, Einstellungen und (falls behalten) Statistik. Ist der alte Raum belegt oder gelöscht, fragt Modul 1 nach einem Raum. Endgültig löschen mit Bestätigung.
- **Leistung messen** im Assistenten (Steckdosen mit Leistungssensor): Heizer am Gerät auf eine Stufe stellen, „Messen“ – Modul 1 schaltet 30 Sekunden ein und nimmt den Mittelwert ohne die Anlaufsekunden. Stufe für Stufe, bis zu 8 Stufen.
- **Testlauf** im letzten Schritt des Assistenten: Gerät 30 Sekunden ein, unabhängig vom Überschuss, danach wie vorher.
- **Websocket-Befehle** `heizer_get`, `heizer_add`, `heizer_update`, `heizer_remove`, `heizer_restore`, `heizer_purge`, `heizer_test` (alles außer Lesen nur für Admins).

### Geändert
- **Entfernen räumt auf:** Der Heizer wird ausgeschaltet (bei Klima-Geräten die alte Solltemperatur zurück), abgestellte Thermostate laufen wieder, die Heizer-Felder des Raums werden zurückgesetzt und der Schalter „Elektroheizer aktiv“ verschwindet aus Home Assistant statt als „nicht verfügbar“ stehen zu bleiben. Die Statistik wandert auf Wunsch mit in den Papierkorb.
- Ausschalten im Raum-Dialog wie bisher legt den Heizer in den Papierkorb; wieder einschalten mit demselben Gerät holt ihn mit gleicher ID und gleichem Namen zurück.
- Ein neuer Heizer im Raum beginnt mit leerer Statistik.
- Raumeinstellungen zeigen beim Elektroheizer nur noch eine Kurzinfo mit „Heizer öffnen“ (bei Klima-Geräten weiter die Zuordnung der Voreinstellungen) bzw. „Elektroheizer hinzufügen“.
- Alte Links und die Einstellungssuche (Reserve, Einschalten nach, Mindestlaufzeit, Ladestand) führen zu Geräte › Elektroheizer.

### Behoben
- PV-Regeln: Die Reserve ließ sich im Dashboard nicht über 100 W einstellen (Eingabe wurde auf 100 begrenzt); jetzt bis 2000 W wie vorgesehen.

### Hinweis
- Wird ein Heizer in einen anderen Raum gestellt oder aus dem Papierkorb in einen anderen Raum geholt, ist der Schalter „Elektroheizer aktiv“ eine neue Entität im neuen Raum – Automationen bitte anpassen.

## [2026.11.4b58] - 2026-11-22

**Modul 0 · Haus & Grundriss** v0.10.1 – Korrektur und Aufräumen.

### Behoben
- Die Werkzeugleiste im Baukasten (Handy/iPad) springt nach dem Wischen nicht mehr an den Anfang zurück, wenn Home Assistant neue Werte meldet. Gilt auch für die Ebenen- und Etagen-Knöpfe.

### Entfernt
- Puppenhaus: Umschalter „Plan · Puppenhaus“ und die schräge Ansicht im Banner sind weg; im Banner steht wieder das Haus-Symbol. Pläne und Daten bleiben unverändert.

## [2026.11.4b57] - 2026-11-22

**Modul 18 · Licht & Lampen** (Addon v0.9.0 Build 11) – die Lichtkarte nutzt jetzt den Grundriss von Modul 0.

### Neu
- **Lichtkarte in der Optik von Modul 0:** gleicher Zeichner wie in Modul 0, 1 und 11 – Böden, Wände, Türen, Fenster, Treppen, Möbel, Stil wie in Modul 0. Licht in echter Farbe, Räume ohne Licht abgedunkelt, Lampen mit Schein.
- Raumnamen wie in Modul 0 (bleiben im Raum, verdecken keine Lampen) mit Licht-Zustand als zweite Zeile.
- Zoom und Vollbild auch in der Lichtkarte.

### Geändert
- Die Lichtkarte ist nur noch eine Ansicht: Bearbeiten, Lampen platzieren und Räume zuordnen passiert in Modul 0 (Knöpfe führen dorthin).
- Modul 0: Raumnamen können eine eigene zweite Zeile tragen; die Zoom-Leiste kennt ihre Etage (für Ansichten außerhalb von Modul 0).

## [2026.11.4b56] - 2026-11-22

**Modul 0 · Haus & Grundriss** v0.10 Build 10 – Puppenhaus, Sonnenlicht, Möbel und Außenbereich.

### Neu
- **Puppenhaus:** Im Plan von Modul 0 neben „Plan“ der Knopf „Puppenhaus“ – alle Etagen schräg übereinander, Wände leicht hochgezogen, mit Böden, Möbeln, Türen, Fenstern und Lampen. Eine Etage antippen klappt sie flach. Das Puppenhaus ist auch das Bild im Banner von Modul 0.
- **Sonnenlicht:** Neue Ebene „Sonne“. Aus dem Sonnenstand (sun.sun oder aus dem Standort berechnet) und der Nordrichtung des Plans fallen Lichtflächen durch die Fenster auf den Boden. Leiste mit Uhrzeit, Himmelsrichtung, Höhe der Sonne und „Sonne in: Wohnzimmer …“, dazu ein Tageszeit-Regler (5–22 Uhr) und „Jetzt“.
- **Nordrichtung** unter „Etage & Plan“ in 15°-Schritten; der Nordpfeil im Plan dreht mit.
- **Möbel** (Werkzeug „Möbel“): Doppel- und Einzelbett, Sofa, Sessel, Esstisch mit Stühlen, Couchtisch, Schreibtisch, Schrank, Regal, Kommode, TV-Board, Küchenzeile, Kochinsel, Kühlschrank, Waschmaschine, Badewanne, Dusche, WC, Waschbecken – mit Normgröße, Breite und Tiefe in 10-cm-Schritten, drehbar. Eigene Ebene „Möbel“.
- **Außenbereich** mit 42 Teilen in drei Gruppen:
  - Garten & Pflanzen: Rasen, Beet, Hochbeet, Baum, Obstbaum, Busch, Hecke, Gartenteich, Gewächshaus, Kompost, Regentonne, Bewässerungszone, Wasserhahn außen, Mähroboter
  - Spielen & Freizeit: Spielturm mit Rutsche, Schaukel, Sandkasten, Trampolin, Pool, Whirlpool, Gartensauna, Gartentisch, Liegestuhl, Sonnenschirm, Grill, Feuerstelle
  - Wege, Bauten & Technik: Weg/Einfahrt, Trittsteine, Holzterrasse, Zaun, Tor, Gartenhaus, Garage, Carport, PV-Anlage, Zisterne, Mülltonnen, Fahrradständer, Auto, Gartenlampe
- Viele Gartenteile lassen sich mit einer Entität verbinden und zeigen ihren Zustand: Pool, Whirlpool, Sauna, Teich und Gewächshaus mit Temperatur, Bewässerungszone wird blau mit Sprühbögen, solange sie läuft, Gartenlampe leuchtet, Garage/Tor „offen/zu“, Mähroboter „mäht“, Regentonne und Zisterne mit Füllstand.
- **Grundstück:** „Grundstück anlegen“ unter „Etage & Plan“ erzeugt die Etage „Außen“. Das Haus erscheint dort als Umriss mit „Haus · EG“ – antippen öffnet die Etage. Im Puppenhaus liegt das Grundstück unter dem Haus.
- Der Baukasten wächst mit: Was über 800 × 480 hinausragt (z. B. der Garten), bleibt sichtbar und bearbeitbar.

### Behoben
- **Raumnamen** blieben bei kleinen oder schmalen Räumen (besonders auf Handy und iPad) nicht im Raum und lagen über Meldern. Die Beschriftung passt jetzt ihre Schrift der Raumbreite an, bricht lange Namen um oder kürzt sie, bleibt ganz im Raum und weicht Meldern, Lampen, Türen, Fenstern, Treppen, Geräten, Technik und der Temperatur-Marke aus. Melder, Lampen und Geräte liegen immer über den Namen.
- Die Temperatur-Marke („Jetzt“) sitzt auch bei schrägen und L-förmigen Räumen im Raum.
- Auf dem Handy liegt die Zoom-Leiste über dem Plan statt darauf.

### Geändert
- Banner: „2 Etagen + Grundstück“, das Grundstück zählt nicht als Etage.
- Zustände im Plan kennen jetzt auch Rollo/Tor („offen 70 %“), Mähroboter, Personen-Tracker und Kalender.

## [2026.11.4b55] - 2026-11-22

Zwei Builds für **Modul 0 · Haus & Grundriss** (jetzt v0.9): Build 8 – Zoom, Vollbild, Export und Dashboard-Karte; Build 9 – Haustechnik und Notfall-Punkte, Raum-Sensoren, Bereiche anlegen.

### Teil 1 · Build 8 – Zoom, Export, Dashboard-Karte

#### Neu
- **Zoom und Verschieben:** Im Plan von Modul 0 unten rechts − / % / +. Am PC Strg + Mausrad (zoomt dorthin, wo die Maus steht), auf Tablet und Handy mit zwei Fingern. Vergrößert lässt sich der Plan mit dem Finger oder der Maus verschieben; ein Tipp auf die Prozentzahl zeigt wieder den ganzen Plan.
- **Vollbild** (⤢) für Tablets an der Wand – im Vollbild zoomt auch das Mausrad ohne Strg. Esc oder ✕ beendet es.
- **Raum-Fokus:** „◎ Heranzoomen“ im Raum-Blatt zoomt auf den Raum.
- **Export (⇩):** als **PDF** (A4 quer, auf Wunsch alle Etagen, je Seite mit Titel, Anzahl der Räume, Wohnfläche, Datum und Maßstab), als **PNG** in hoher Auflösung oder als **SVG**. Stil und Ebenen wie im Plan, Maße wählbar. Am Handy und Tablet über „Teilen“.
- **Dashboard-Karte „Grundriss (Strom & Wärme)“** – `type: custom:sw-grundriss-card`. Im Karten-Dialog auswählbar und ohne YAML einstellbar: Titel, Etage (oder Umschalter), Stil (Modern, Bauplan, Hell), Ebenen (Jetzt, Lampen, Melder, Geräte) und was beim Antippen eines Raums passiert (Raum-Blatt mit Temperatur und Lampen zum Schalten, Modul 0 öffnen oder nichts). Zoom mit zwei Fingern oder Strg + Mausrad, Doppeltipp zeigt wieder alles. Die Karte ist klein und lädt den Zeichner erst, wenn sie wirklich im Dashboard steht. Beispiel zum Kopieren unter Modul 0 → Einstellungen.

#### Geändert
- Der PDF-Schreiber kann jetzt Bilder und Querformat (wird für den Grundriss genutzt).

### Teil 2 · Build 9 – Haustechnik, Raum-Sensoren, Bereiche

#### Neu
- **Werkzeug „Technik“** im Baukasten mit 34 Teilen in sechs Gruppen:
  - Heizen & Klima: Heizkörper, Thermostat, Klimagerät, Lüftung, Kamin/Ofen, Therme, Wärmepumpe, Warmwasserspeicher
  - Strom: Steckdose, Schalter/Taster, Zähler, Wechselrichter, Batteriespeicher, Wallbox
  - Sensoren: Temperatur/Feuchte, Bewegungsmelder, Tür-/Fensterkontakt, Wassermelder, Luftqualität, Helligkeit
  - Netz & Medien: WLAN-Zugangspunkt, Zigbee/Thread-Router, Kamera, Klingel, Lautsprecher, TV
  - Notfall: Haupthahn Wasser, Haupthahn Gas, Sicherungskasten, Feuerlöscher, Notausgang, Sammelpunkt, Erste Hilfe
  - Notiz mit eigenem Text („Wasserrohr in der Wand“)
- Jedes Teil lässt sich mit einer passenden Entität verbinden (Vorschläge aus dem Bereich des Raums zuerst) und zeigt dann seinen **Zustand im Plan**: Heizkörper „21,4° → 22,0°“, Steckdose „an“, Wassermelder „NASS“ in Rot, Bewegung mit Puls, Haupthahn „offen“.
- **Bewegungsmelder und Kamera** mit Erfassungskegel (Reichweite, Blickwinkel, Richtung), **WLAN** und Router mit Reichweite.
- **Notfall-Punkte** sind rote Dreiecke und erscheinen auch im Grundriss von **Modul 11** – bei einem Alarm sieht man sofort Haupthahn, Sicherungen und Feuerlöscher.
- Neue Ebene „Technik“ im Plan von Modul 0.
- **Raum-Sensoren in Home Assistant** (Modul 0 → Einstellungen, auf Wunsch): je Raum `sensor.strom_waerme_raum_<raum>_flaeche`, `…_temperatur` (Mittel der Temperatursensoren im Bereich), `…_lampen_an`, `binary_sensor.strom_waerme_raum_<raum>_fenster_offen` und `…_belegt` (Bewegung/Präsenz), dazu `sensor.strom_waerme_haus_wohnflaeche`. Für Automationen je Raum, Sprachassistenten und Kennzahlen. Aktualisiert sich bei jeder Änderung im Bereich.
- **Bereiche anlegen** (Reiter „Räume“): Räume ohne Bereich bekommen mit einem Tipp einen neuen Bereich in Home Assistant und werden gleich zugeordnet – auf Wunsch mit den Etagen (EG, OG …). Bestehende Bereiche mit gleichem Namen werden nur zugeordnet.

## [2026.11.4b54] - 2026-11-22

Zwei Builds für **Modul 0 · Haus & Grundriss** (jetzt v0.7): Build 6 – eine Optik überall, neuer Baukasten, Ebene „Jetzt“, Raum-Blatt; Build 7 – Baukasten 2.0, Türen und Fenster schräg und in allen Arten, Treppenarten, mobile Geräte, Markise, Plan-Check.

### Teil 1 · Build 6 – eine Optik überall

**Modul 0 · Haus & Grundriss** v0.6 Build 6 – eine Optik überall, neuer Baukasten, Ebene „Jetzt“ und Raum-Blatt.

#### Neu
- **Eine Optik überall:** Die Wärmekarte (Modul 1), der Plan in Modul 11 und der Baukasten zeichnen den Grundriss jetzt mit derselben Optik wie Modul 0 (Wände, Böden, Türen, Fenster, Treppen). Die Module legen nur noch ihre eigenen Dinge darüber – Temperaturfarben, Melder, Lampen.
- **Neuer Baukasten:** Leiste oben (Etage, Rückgängig/Wiederholen, Mehrfach, Stil, Speichern), schmale Werkzeugleiste links, Eigenschaften rechts neben dem Plan. Auf dem Handy liegen die Werkzeuge unter dem Plan.
- **Ablage zum Ziehen:** Lampen und Melder ohne Platz liegen unter dem Plan und lassen sich direkt an ihre Stelle ziehen (oder wie bisher antippen).
- **Ebene „Jetzt“:** Im Plan von Modul 0 zeigt jeder Raum seine Temperatur, Räume mit Bewegung leuchten kurz auf.
- **Raum-Blatt:** Ein Raum im Plan antippen öffnet ein Blatt mit Temperatur, Fenster, Bewegung, Meldern und Lampen (direkt schaltbar) und Sprüngen zu Wärmekarte, Lichtkarte, Modul 11 und Bearbeiten.

#### Geändert
- Breite und Tiefe eines Raums stehen im Baukasten in Metern mit Fläche in m².
- „Etage & Plan“ (Name, Maßstab, Hintergrundbild) ist in den Eigenschaften zusammengeklappt.

### Teil 2 · Build 7 – Baukasten 2.0

**Modul 0 · Haus & Grundriss** v0.7 Build 7 – Baukasten 2.0: genau statt ungefähr, Türen und Fenster schräg und in allen Arten, Plan-Check.

#### Neu
- **Raster in Zentimetern:** 5, 10, 25 oder 50 cm (oben in der Leiste oder unter „Etage & Plan“). Alles rastet beim Ziehen darauf ein.
- **Schräge Wände:** Wände rasten beim Zeichnen auf 15°-Schritte ein (also auch 45°). Beim Bearbeiten stehen Länge und Winkel im Plan, bei Räumen Breite und Tiefe.
- **Türen und Fenster in jedem Winkel:** Sie setzen sich auf jede Wand – auch auf schräge Wände und Raumkanten – übernehmen deren Winkel und gleiten entlang der Wand. Winkel frei einstellbar (±15°, 90°, Umdrehen oder in Grad eingeben).
- **Breite** jeder Tür und jedes Fensters (in 5-cm-Schritten).
- **Arten:** Drehtür, Doppeltür, Schiebetür, Pendeltür, Falttür, Terrassentür (Glas), Garagentor · Fenster, bodentief, Dachfenster, mit Rollladen. Jede Art hat ihr eigenes Planzeichen – in Modul 0, im Baukasten und in Modul 11.
- **Abstand zur Ecke:** Bei einer gewählten Tür oder einem Fenster stehen die Abstände zu beiden Ecken im Plan und in den Eigenschaften. Liegt sie neben der Wand, gibt es „An Wand einrasten“.
- **Türen und Fenster wandern mit:** Verschiebt man einen Raum, kommen seine Türen und Fenster mit.
- **Plan-Check:** prüft Räume ohne Tür, Türen und Fenster neben der Wand, überlappende Räume, Räume ohne Namen oder ohne Bereich in Home Assistant und einen fehlenden Ausgang. Viele Punkte lassen sich mit einem Tipp beheben („Einrasten“, „Zeigen“, „Zuordnen“). Zu finden am Plan in Modul 0 und als „Prüfen“ im Baukasten.
- **Maßstab messen:** zwei Punkte im Plan antippen (z. B. eine Wand auf dem Bauplan-Foto), echte Länge eingeben – fertig.
- **Etage kopieren:** Räume, Wände, Türen, Fenster und Treppen als neue Etage (z. B. OG wie EG).
- **Tastatur am PC:** Pfeiltasten verschieben (mit Umschalt 4 Schritte), Entf löscht, Strg+Z / Strg+Y, Esc hebt die Auswahl auf.
- **Treppenarten:** gerade, L-Treppe, U-Treppe (halbgewendelt), Wendeltreppe und Dachbodentreppe (Bodenluke) – jede mit eigenem Planzeichen und Laufrichtung, drehbar in 90°-Schritten.
- **Mobile Geräte aus Modul 1:** Elektroheizer (je Raum) und Luftentfeuchter lassen sich als „Gerät“ in den Plan setzen oder aus der Ablage ziehen. Im Plan leuchten sie, wenn sie laufen (Heizer mit Leistung in W). Ein Entfeuchter **folgt seinem Standort aus Modul 1** („Hierher stellen“, NFC) – oder bleibt „fest hier“. Eigene Ebene „Geräte“ im Plan von Modul 0, auch in der Wärmekarte sichtbar und im Raum-Blatt aufgeführt.
- **Markise:** an der Wand mit Breite und Ausfall, Seite wählbar. Mit einer Rollo-Entität (cover) zeigt der Plan, wie weit sie ausgefahren ist („Markise 70 %“).
- Raumnamen weichen Treppen und Geräten aus.

#### Geändert
- Türen und Fenster dürfen jetzt jeden Winkel haben (bisher nur 0/90/180/270°); gespeichert werden zusätzlich Breite und Art.

## [2026.11.4b53] - 2026-11-22

Zweites Paket rund um Grundriss und Licht: **Modul 18 · Licht & Lampen** v0.8 (Addon `licht` 0.8.0) bekommt den Platz im Lampen-Fenster und **Regeln** (Bewegung, Alle weg, Alarm, Abends). **Modul 0 · Haus & Grundriss** v0.5 bekommt Sichern & Einlesen mit Verlauf und eine neue, detaillierte Grundriss-Optik in drei Stilen.

### Teil 1 · Modul 18 Build 7 – Platz im Lampen-Fenster

**Modul 18 · Licht & Lampen** v0.7 Build 7 – Platz der Lampe direkt im Lampen-Fenster. Addon `licht` 0.7.0.

#### Neu
- **Mini-Grundriss in „Lampe bearbeiten“:** Tippen setzt die Lampe an diese Stelle, nochmal tippen versetzt sie. Bei mehreren Etagen wechselst du oben die Etage (● zeigt, wo sie steht). „Aus dem Plan nehmen“ entfernt den Platz.
- Der Raum der Lampe ist im Plan farbig markiert. Steht die Lampe in einem anderen Raum, gibt es „Raum „Küche“ übernehmen“. Hat die Lampe noch gar keinen Raum, übernimmt sie ihn aus dem Platz.
- Der Platz wird mit „Speichern“ zusammen mit der Lampe in Modul 0 geschrieben. Die gewählte Art (z. B. „Streifen“) wandert in den Plan mit.

#### Geändert
- Lampen-Art **„Tisch“** gibt es jetzt auch im Plan und im Baukasten.
- Leere Lichtkarte: „Grundriss zeichnen“ führt in den Baukasten von Modul 0 statt zu Modul 11.

#### Technik
- `sicherheit.LAMP_K` um `tisch` erweitert, Test ergänzt. Addon: `_lixMini`, `_lixMiniBind` (Tipp → Plan-Koordinaten über `getScreenCTM`), `_lixSavePos` (nur bei Änderung, über `_grSavePlan`).

### Teil 2 · Modul 0 Build 4 – Sichern & Einlesen

**Modul 0 · Haus & Grundriss** v0.4 Build 4 – Sichern & Einlesen.

#### Neu
- **Reiter „Sichern & Einlesen“** (nur Administratoren).
- **Als Datei sichern:** eine JSON-Datei mit Etagen, Räumen, Bauteilen, Meldern, Lampen und Raumliste. Hintergrundbilder lassen sich mitnehmen oder weglassen, die Größe steht dabei.
- **Datei einlesen** mit Vorschau „jetzt → danach“ für Etagen, Räume, Bauteile, Melder, Lampen und Bilder. Du wählst:
  - **Plan ersetzen**, auf Wunsch mit der Raumliste aus der Datei
  - **Als weitere Etagen hinzufügen** (höchstens 6 Etagen; doppelte Namen bekommen „(neu)“)
  Ältere Dateien aus dem Baukasten von Modul 11 werden erkannt.
- **Verlauf:** Vor jedem Speichern, Einlesen oder Wiederherstellen legt Modul 0 den vorherigen Stand ab (die letzten 15, ohne Hintergrundbilder). Jeder Eintrag zeigt, wann und worüber er gespeichert wurde und was ihn ersetzt hat. Mit „Wiederherstellen“ kommt der Stand zurück, die Bilder bleiben wie sie sind.
- **Umzugs-Kopie aus Modul 11:** Solange sie aufgehoben wird (90 Tage), steht sie im Verlauf und lässt sich wiederherstellen.

#### Geändert
- „Plan sichern“ im Baukasten schreibt jetzt dasselbe Format wie Modul 0, inklusive Raumliste.

#### Technik
- `grundriss.py`: `_push_hist`, `hist_list`, `restore`. Der Verlauf liegt im eigenen Speicher `fenster_heizung_grundriss_verlauf`.
- Neue WS-Befehle `gr_hist` und `gr_restore` (nur Administratoren). `gr_set` nimmt `src: "import"` an.
- 2 neue Tests (Verlauf, Wiederherstellen samt Bildern und Modul 11, Obergrenze, Umzugs-Kopie). Alle 331 Tests laufen durch.

### Teil 3 · Modul 18 Build 8 – Regeln

**Modul 18 · Licht & Lampen** v0.8 Build 8 – Regeln: das Licht reagiert von selbst. Addon `licht` 0.8.0.

#### Neu
- **Reiter „Regeln“** mit vier Arten:
  - **Bewegung → Licht:** Ein Bewegungs- oder Präsenzmelder schaltet die Lampen eines Raums an, wahlweise nur wenn es dunkel ist (Sonne unter dem Horizont). Dazu gibt es eine eigene Helligkeit und gedimmt nachts (22–6 Uhr). Nach 1 bis 30 Min. ohne Bewegung geht das Licht wieder aus, auf Wunsch nie.
  - **Alle weg → Alle aus:** Ist keine Person mehr zu Hause, gehen nach einer Wartezeit alle Lampen aus. Lampen ohne „Bei Alle aus mitschalten“ bleiben an.
  - **Alarm → Licht an:** Löst ein Melder in Modul 11 aus, gehen die Lampen auf 100 %. Nach dem Alarm gehen die Lampen, die vorher aus waren, auf Wunsch wieder aus.
  - **Abends → Licht an:** an zum Sonnenuntergang (30 Min. vorher bis 30 Min. danach), aus um 22, 23 oder 0 Uhr, bei Sonnenaufgang oder nie.
- **Vorschläge für dein Haus:** Räume mit Bewegungsmelder und Lampen, Personen, Modul 11 und Außenlampen werden als fertige Regel vorgeschlagen.
- **Jede Regel als Satz**, z. B. „Bewegung im Flur → 2 Lampen an, wenn dunkel, aus nach 5 Min. ohne Bewegung“. Der Status zeigt „aktiv“, „hat 2 Lampen an“ oder einen Hinweis wie „Keine Personen in Home Assistant“. Jede Regel lässt sich einzeln an- und ausschalten und testen.
- **Pausieren** aller Regeln für 1 Std., 3 Std., bis morgen früh oder eine Woche, z. B. bei Gästen.
- **Zuletzt:** Protokoll der letzten 40 Schaltungen mit Uhrzeit, es übersteht Neustarts.

#### Wichtig
- Die Regeln laufen im Python-Teil, also auch ohne offenes Dashboard.
- Ausgeschaltet wird nur, was eine Regel selbst angemacht hat. Wer eine Lampe von Hand einschaltet oder ausschaltet, übernimmt sie.
- Fehler beim Schalten landen im Protokoll und an der Lampe.

#### Technik
- `licht/logic.py`: `clean_rules`, `motion_step`, `away_step`, `sun_step`, `is_dark`, `rule_text`.
- `manager.py` hört auf Melder, Personen und das Ereignis `fenster_heizung_sicherheit` (alarm/ende). Dazu kommt ein Takt alle 20 s für Ausschalt-Zeiten, Wartezeiten und Sonnenzeiten.
- Neue Aktionen `rule_test` und `rules_pause` (nur Administratoren).
- 4 neue Tests (Prüfen der Regeln, Bewegung, Alle weg / Abends, Python-Teil mit Bewegung, Pause, Alle weg, Alarm und Neustart), alle 335 Tests grün.

### Teil 4 · Modul 0 v0.5 – neue Grundriss-Optik

**Modul 0 · Haus & Grundriss** v0.5 – neue, detaillierte Optik des Grundrisses.

#### Neu
- **Wände mit Stärke:** Außenwände sind kräftig, Innenwände schmaler, mit leichtem Schatten. Freie Wände aus dem Baukasten werden passend dazu gezeichnet.
- **Böden je Raumart**, erkannt am Namen oder Bereich:
  - Parkett in Wohn-, Schlaf-, Kinder- und Arbeitszimmern
  - Fliesen in Bad, WC, Küche und Flur
  - Pflaster auf Terrasse, Balkon und in der Garage, mit gestricheltem Rand
  - Schraffur in Technik-, Abstell- und Kellerräumen
  - Teppich sonst
- **Türen** mit Öffnung in der Wand, Türblatt und Schwenkbogen. Außentüren sind farbig und tragen einen Pfeil, Durchgänge zeigen nur die Laibung.
- **Fenster** mit Rahmen und Glas. Ist ein Fensterkontakt zugeordnet, wird ein offenes Fenster gelb und aufgeklappt gezeigt.
- **Treppen** mit Stufen und Pfeil in Laufrichtung.
- **Raumbeschriftung** mit Symbol (Sofa, Bett, Topf, Badewanne …), Name und Fläche in m². Die Beschriftung sucht sich einen freien Platz und weicht Lampen, Meldern und Türen aus, auch in L-förmigen Räumen.
- **Maße** zum Einschalten: Maßketten für Breite und Tiefe der Etage und Raummaße wie „7 × 5,5 m“.
- **Nordpfeil und Maßstab** (2 m oder 5 m).
- **Drei Stile:**
  - „Modern“ (dunkel)
  - „Bauplan“ (blau mit weißen, schraffierten Wänden)
  - „Hell“ (Papier mit schwarzen Wänden)
  Stil und Maße merkt sich der Browser.
- Leuchtende Lampen haben einen weichen Lichtschein in ihrer Farbe. Melder tragen ihr Schild-Symbol.

#### Technik
- Neuer Teil `12m3-grundriss-optik.js` mit `_grDraw(Plan, Etage, Optionen)`, `_grKind`, `_grAreaM2` und `_grTheme`. Der Reiter „Plan“ in Modul 0 nutzt ihn. Baukasten, Wärmekarte und Lichtkarte bleiben unverändert.

## [2026.11.4b52] - 2026-11-22

Großes Paket rund um den Grundriss: **Modul 0 · Haus & Grundriss** (neu, v0.3 Build 3) wird der zentrale Bauplan für alle Module samt Baukasten, und **Modul 18 · Licht & Lampen** (v0.6, Addon `licht` 0.6.1) bekommt den Reiter „Lampen“ zum Selbstverwalten sowie Korrekturen an der Lichtkarte.

### Teil 1 · Modul 18 – Korrekturen Lichtkarte

**Modul 18 · Licht & Lampen** v0.5.1 – Korrekturen an der Lichtkarte nach dem ersten Test auf echtem Grundriss.

#### Behoben
- **„… Flächen nicht zugeordnet“ war viel zu hoch:** Räume, deren Bereich in Home Assistant keine Lampen hat (z. B. Bad, Flur, Abstellkammer), galten als nicht zugeordnet und waren schraffiert. Jetzt sind sie zugeordnet und zeigen „keine Lampen“. Gezählt und schraffiert werden nur Flächen ohne passenden Bereich.
- **Punkte und Lampen im Plan waren nicht zu unterscheiden:** Lampen, die noch keinen Platz im Plan haben, erscheinen jetzt kleiner mit gestricheltem Ring unten links („noch nicht platziert“, auch in der Legende). Lampen im Plan stehen an ihrem Platz.
- **Fehlermeldung beim Schalten:** Lehnt die Integration einen Befehl ab (z. B. Overkiz „No such command : on … (ogp:Light)“), erscheint eine Meldung mit dem Namen der Lampe statt der technischen Meldung von Home Assistant. Auch beim Schalten ganzer Räume kommt der Fehler jetzt auf der Seite an.
- **Gleiche Lampennamen im Baukasten** (z. B. zweimal „H70D1“) zeigen zusätzlich die Entitäts-ID.
- „Nicht im Grundriss“ heißt für Lampen ohne Bereich jetzt „Ohne Bereich · 2 Lampen“, die Namen stehen im Hinweis.

### Teil 2 · Modul 0 Build 1 – neues Modul Haus & Grundriss

**Modul 0 · Haus & Grundriss** v0.1 Build 1 – neues Modul aus dem Konzept „Lampen selbst verwalten & Modul 0 · Haus & Grundriss“: der Grundriss gehört ab jetzt dem Kern statt Modul 11.

#### Neu
- **Modul 0 in der Leiste** direkt nach „Start“ und vor Modul 1, mit Version und Stufe „In Entwicklung“. Es ist standardmäßig an.
- **Banner:** Haus im Schnitt mit den Etagen und Räumen aus dem Plan, „2 Etagen · 9 Räume“, Zahl der Melder und Lampen im Plan, welche Module den Plan nutzen.
- **Reiter „Plan“:** Grundriss mit Etagen-Umschalter, Bauplan (Räume auch in freier Form, Wände, Türen, Fenster, Treppen, Texte, Hintergrundbild) und zwei **Ebenen** zum Ein- und Ausblenden: Melder (Modul 11) und Lampen (Modul 18, eingeschaltete in ihrer Farbe). Räume, Ebenen und Sichern & Einlesen sind als kommende Reiter zu sehen (Build 2 bis 4).
- **Umzug aus Modul 11:** Beim ersten Start übernimmt Modul 0 den Plan aus Modul 11 mit Meldern und Lampen. Die Kopie vom alten Stand wird 90 Tage aufgehoben. Leere Pläne werden nicht übernommen.
- **Modul 1 (Wärmekarte) und Modul 18 (Lichtkarte)** lesen den Plan jetzt aus Modul 0.
- **Bearbeiten** geht bis Build 3 noch im Baukasten von Modul 11. Gespeichert wird in Modul 0, alle Module sehen die Änderung sofort.

#### Technik
- Neu: `grundriss.py` (`GrundrissManager`, Speicher `fenster_heizung_grundriss` Schema 1, Umzugs-Kopie `fenster_heizung_grundriss_umzug`), WebSocket `gr_get` (lesen dürfen alle). Das Modul startet vor Modul 11.
- `sicherheit.py`: liest den Plan aus Modul 0, wenn es dort einen gibt, sonst einmaliger Umzug. `sf_set` mit Plan schreibt nach Modul 0. Der eigene Plan-Speicher bleibt als zusätzliche Kopie, `sf_get` liefert weiter den Plan.
- Modul-Schalter `gr` (Standard an). Frontend-Teil `12m2-grundriss.js`, `_gpPlan()` nutzt `gr_get`, das Addon „licht“ liest platzierte Lampen über `_grRaw()`.
- 6 neue Tests (`test_grundriss.py`): Umzug mit Ebenen und Kopie, leerer Plan, Vorrang von Modul 0, Baukasten schreibt in Modul 0, Zahlen und Nutzer, Aufräumen der Kopie nach 90 Tagen.

### Teil 3 · Modul 0 Build 2 – Raumliste und Einstellungen

**Modul 0 · Haus & Grundriss** v0.2 Build 2 – Raumliste und Einstellungen.

#### Neu
- **Reiter „Räume“:** eine Liste für alle Module mit den Spalten Raum im Plan (mit Etage), **Bereich in Home Assistant**, **Raum in Modul 1** und **genutzt von** (M1, M11 mit Zahl der Melder, M18 Licht). Ohne Auswahl ordnet der Name zu („automatisch“). Fehlende Bereiche sind gelb, ihre Zahl steht am Reiter. Am Handy wird jede Zeile zur Karte.
- **„Bereich zuordnen“:** Bereiche aus Home Assistant, „Kein Bereich“ und „Automatisch“. Gilt für alle Module, die nach Bereichen arbeiten.
- **Raum in Modul 1** wird direkt hier geändert (dasselbe Fenster wie in der Wärmekarte).
- **Reiter „Einstellungen“** (Administratoren): Modul 0 ein/aus mit **Rückfrage**, die die Module nennt, die den Plan nutzen. Dazu Umzug und Kopie, zuletzt geändert, Speicherort. Ausschalten blendet nur die Seite aus, der Plan bleibt in Modul 1, 11 und 18 sichtbar.
- **Einstellungen → Module:** Modul 0 steht jetzt vor Modul 1 und hat einen eigenen Schalter (mit derselben Rückfrage).

#### Geändert
- **Modul 18:** Die Zuordnung Fläche → Bereich (bisher `pmap` im Addon) steht jetzt in der Raumliste von Modul 0. Sie wird beim Start einmalig übernommen, Einträge in Modul 0 haben Vorrang. „Fläche zuordnen“ in der Lichtkarte schreibt in die Raumliste. Addon `licht` 0.5.2.

#### Behoben
- Einstellungen → Module zeigte bei stabilen Modulen „· undefined“ statt „· stabil“.

#### Technik
- `grundriss.py`: `rooms` (Plan-Raum → Bereich oder „-“), `set_rooms`, `merge_pmap` (einmalig, vermerkt in `meta.pmap`). Neuer WebSocket `gr_set` (nur Administratoren). `gr_get` liefert `rooms`.
- Die Spalte „Raum in Modul 1“ bleibt im Layout (`gmap`) und wird nur von hier aus bearbeitet. Ein Umzug in die Raumliste ist für später vorgesehen.
- 1 neuer Test (Raumliste setzen, zurücksetzen, Übernahme aus Modul 18, Neustart), alle Tests grün.

### Teil 4 · Modul 18 Build 6 – Reiter „Lampen“

**Modul 18 · Licht & Lampen** v0.6 Build 6 – Reiter „Lampen“ aus dem Konzept „Lampen selbst verwalten“. Addon `licht` 0.6.0.

#### Neu
- **Reiter „Übersicht | Lampen“** oben in Modul 18. Unter „Lampen“ steht **„Meine Lampen“**, nach Räumen gruppiert. Jede Lampe zeigt Art, „✓ im Plan“ oder „Platz fehlt“, ihren Zustand und den letzten Fehler. Die Kopfzeile zählt Lampen, Räume, fehlende Plätze und Fehler.
- **Lampe hinzufügen:** Suche, Filter „Noch nicht hinzugefügt / Alle / Gruppen“, Fähigkeiten je Lampe („dimmbar · Farbe“, „nur an/aus“) und **Testen**, damit die Lampe kurz blinkt. Bei einer Lampe geht es weiter zum Einrichten. Mehrere Lampen werden mit einem Vorschlag hinzugefügt (Art aus dem Namen, Raum aus Home Assistant).
- **Lampe bearbeiten:** eigener Name, Raum (zuerst die Räume aus Modul 0, dann weitere Bereiche, oder „Wie in Home Assistant“), Art, „Bei Alle aus mitschalten“, Platz im Grundriss, Testen, Entfernen.
- **Umstieg:** Beim ersten Öffnen fragt Modul 18 „Alle übernehmen“, „Selbst auswählen“ oder „Später“. „Alle übernehmen“ übernimmt Namen, Bereiche und einmalig den Raum aus der Position im Plan.
- **Neue Lampen** in Home Assistant erscheinen nur als Hinweis mit „Hinzufügen“ und „Ausblenden“. Die Zahl steht am Reiter.
- **Einstellungen:** „Welche Lampen?“ mit „Meine Lampen“ oder „Automatisch“ (wie bisher).

#### Geändert
- Mit „Meine Lampen“ zeigen Übersicht, Haus-Szene, Lichtkarte, Kacheln und das Banner nur deine Lampen, mit deinem Namen und Raum. Der Raum aus der Position im Plan entfällt dann.
- „Alle aus“ lässt Lampen mit ausgeschaltetem „Bei Alle aus mitschalten“ an.
- Einzelne Lampen schaltet jetzt der Python-Teil. Ein abgelehnter Befehl (z. B. Overkiz „No such command“) wird an der Lampe gemerkt und beim nächsten Erfolg gelöscht.

#### Technik
- `licht/logic.py`: `clean_lamps`, `guess_kind`, `clean_ignored`. `manager.py` speichert `lamps`, `mode`, `ignored` und hält `errs`. Neue Aktion `act {a:"test"}` (Blinken mit `flash`, sonst zweimal umschalten).
- Neue Tests für Lampenliste, Art-Vorschlag, Modus „mine“ und Fehler je Lampe, alle Tests grün.

### Teil 5 · Modul 0 Build 3 – Baukasten zieht nach Modul 0

**Modul 0 · Haus & Grundriss** v0.3 Build 3 – der Baukasten zieht aus Modul 11 nach Modul 0.

#### Neu
- **Baukasten in Modul 0:** „Bearbeiten“ im Banner und „Grundriss zeichnen“ öffnen den Baukasten direkt in Modul 0. Oben steht ein Streifen „Grundriss bearbeiten“ mit den aktiven Ebenen (Bauplan, Melder, Lampen).
- **„Bearbeiten“ aus jedem Modul:** Modul 1 (Wärmekarte), Modul 11 (Grundriss) und Modul 18 („Im Plan platzieren“) führen in den Baukasten von Modul 0. Nach Speichern oder Abbrechen geht es zurück („Grundriss gespeichert – zurück in Modul 11 · Sicherheit“), und „← Zurück zu …“ steht im Streifen.
- **Ohne Modul 11:** Den Grundriss kannst du jetzt auch zeichnen, wenn Modul 11 aus ist. Dann fehlen nur die Melder-Werkzeuge.
- **Reiter „Ebenen“:** Bauplan, Melder (Modul 11), Lampen (Modul 18) und Wärme (Modul 1). Jede Ebene zeigt ihre Zahlen, z. B. Elemente im Plan, „noch ohne Platz“ und Räume mit Raum aus Modul 1. „Melder setzen“ und „Lampen setzen“ öffnen den Baukasten mit dem passenden Werkzeug. Die Sichtbarkeit lässt sich je Ebene umschalten. Ebenen ausgeschalteter Module bleiben gespeichert.
- **Modul 0 aus:** Dann fragt „Bearbeiten“, ob Modul 0 eingeschaltet werden soll.

#### Geändert
- Modul 11 schreibt den Plan nicht mehr mit seinen Einstellungen. Der Plan wird nur noch im Baukasten gespeichert (`gr_set`), Modul 11 übernimmt Änderungen sofort.
- Im Baukasten stehen bei „Noch nicht platzierte Lampen“ mit „Meine Lampen“ aus Modul 18 nur deine Lampen mit deinem Namen. Addon `licht` 0.6.1.

#### Technik
- `gr_set` nimmt `plan` an (nur Administratoren, gespeichert mit `by: "gr"`). `sicherheit.py` hört über `listen()` auf Modul 0 und zieht seine Kopie nach, ohne zurückzuschreiben.
- Frontend: `_grEdit(von, Werkzeug)`, `_grSavePlan`, `_grEditDone`, `_grLayersView`. Der Baukasten selbst (`_sfPlan`) bleibt gemeinsam genutzt und kennt jetzt `host: "gr"`.
- 1 neuer Test (Speichern in Modul 0, Modul 11 zieht nach, Abmelden beim Stoppen), alle Tests grün.

## [2026.11.4b51] - 2026-11-22

**Modul 18 · Licht & Lampen** v0.5 Build 5 (mit Build 4) – Grundriss I und II aus dem Konzept „Modul 18 · Licht & Lampen“ (Teil B1–B7): Grundriss als Lichtkarte und Lampen im Plan.

### Neu · Build 4 – Grundriss als Lichtkarte
- **Dritte Ansicht „Grundriss“ als Lichtkarte** (Umschalter im Banner: Räume · Liste · Grundriss). Der Grundriss kommt aus dem Baukasten von Modul 11 – einmal gezeichnet, in Modul 1, 11 und 18 genutzt. Freie Raumformen werden mitgezeichnet.
- **Räume leuchten in der Mischfarbe ihrer Lampen**, die Stärke folgt der Helligkeit. Darauf Name, Prozent, „3 von 4 an“ und die Plakette „seit … “, wenn Licht lange brennt.
- **Lampenpunkte** je Raum in ihrer echten Farbe (grau = aus, gestrichelt = offline).
- **Bedienen im Plan:** Fläche antippen schaltet den Raum (über die passende Lichtgruppe), Punkt antippen schaltet die Lampe, **lang drücken** (am Computer Rechtsklick) öffnet das Lampen-Detail.
- **Etagen-Umschalter** mit der Zahl heller Räume je Etage. Geöffnet wird die erste Etage mit Licht.
- **Zuordnung Fläche → Bereich** automatisch über den Namen. „… Flächen nicht zugeordnet“ springt zur nächsten freien Fläche, dort wählt ein Administrator den Bereich oder „Kein Bereich“. Gilt nur für Modul 18.
- **„Nicht im Grundriss“:** Räume mit Lampen ohne Fläche stehen als Schalter unter dem Plan.
- Ohne Grundriss: Hinweis mit „Grundriss zeichnen“ (öffnet den Baukasten von Modul 11).

### Neu · Build 5 – Lampen im Grundriss
- **Lampen im Baukasten:** Modul 11 hat das neue Werkzeug **„Lampe“** (Gruppe „Licht (Modul 18)“, nur mit dem Addon sichtbar). Antippen auf dem Plan setzt eine freie Lampe aus dem Raum unter dem Finger. Die Liste „Noch nicht platzierte Lampen“ setzt sie direkt in ihren Raum. Einstellbar sind Entität und Art (Decke, Steh, Spot, Streifen, Außen); Streifen erscheinen als Balken und lassen sich drehen.
- **Lichtkarte mit echten Plätzen:** Platzierte Lampen leuchten an ihrem Platz, mit Lichtkegel in ihrer Farbe und Größe nach Helligkeit, begrenzt auf ihren Raum. Antippen schaltet die Lampe, lang drücken öffnet das Detail. Lampen ohne Platz bleiben als Punkte im Raum.
- **Raum aus der Position:** Hat eine Lampe keinen Bereich in Home Assistant, gehört sie zum Raum, in dem sie im Plan steht – in allen Ansichten (Räume, Liste, Grundriss, Haus-Szene). Der Bereich aus Home Assistant hat Vorrang.
- **Plakette „offline“** auf der Raumfläche, wenn eine Lampe nicht erreichbar ist.
- **„… Lampen nicht im Plan“** in der Kopfzeile (über alle Etagen) öffnet den Baukasten mit dem Werkzeug „Lampe“.
- Im Baukasten und in der Grundriss-Ansicht von Modul 11 leuchten eingeschaltete Lampen in ihrer Farbe.

### Technik
- Addon `licht`: Ansicht `plan`, Zuordnung `pmap` im Addon-Speicher, `set` nimmt `pmap` an (nur Administratoren).
- Kern: Fenster des Addons werden über das Präfix `lix` geöffnet statt über eine feste Liste.
- 2 neue Tests für die Zuordnung (prüfen, setzen, zurücksetzen, über Neustart).
- `sicherheit.py`: neuer Element-Typ `l` (Felder `e` nur `light.*`, `k` Art), `MAX_ITEMS` 300 → 400. Ohne Addon bleiben Lampen gespeichert, aber unsichtbar. Plan sichern und einlesen nimmt Lampen mit.
- Addon `licht` 0.5.0 Build 5 (`core_min` 2026.11.4b51). Der Baukasten nutzt `_liLampHex`, `_liRoomOfLamp` und `_liFreeLampAt` des Addons.
- Neuer Test für Lampen im Plan (`test_sicherheit.py`), alle Tests grün.

## [2026.11.4b50] - 2026-11-22

**Weihnachts-Theme in allen Modulen** (Vorschau „Handy-Banner korrigieren & Weihnachten überall“, Teil 2).

### Neu
- **Ebene 1 – jede Kopfkarte:** Vom 01.12. bis 27.12. (bzw. bei „Immer an“) bekommt jedes Modul-Banner die **Lichterkette** (Farbset aus den Einstellungen), **Schnee** (wenn eingeschaltet) und den **Kranz-Chip** mit Countdown – ein Tipp darauf öffnet den Adventskalender. Gilt für alle Module und auch für die Addons (Müll, Licht, Saugroboter, Abrechnung). Startseite und Modul 1 behalten ihre eigene Deko.
- **Ebene 2 – Details in den Bildern:** Nikolausmütze auf dem Warmwasserspeicher, Schnee und Lichterkette am Giebel (Lüftung), Schneedach und Kranz (Rollläden, nachts mit Lichtern), Schneehaube auf der Wärmepumpe, Tannenbaum mit Stern und Schneemann im Garten, Lichterkette und Schnee an der Saunahütte, Geschenkschleife um den Akku, Stern am Kalenderblatt (Wartung).
- Alles folgt „Saison-Theme“ (Aus · Nur Akzente), Anpassen → Animationen und „Bewegung reduzieren“. Lichter und Schnee beginnen beim Neuzeichnen nicht von vorn.

### Technik
- `_saiDeco` hängt die Deko nach jedem Zeichnen an `#main .card.hero.mh` (ohne eigene Deko), `_sbX` schaltet die Bild-Details. Test `test_szenen_banner.py` prüft die Details mit und ohne Theme.
- Im Browser geprüft: alle Szenen-Banner breit und am Handy (390 px) mit „Immer an“ und Schnee.

## [2026.11.4b49] - 2026-11-22

**Neue Banner** – Handy-Ansicht korrigiert (Vorschau „Handy-Banner korrigieren & Weihnachten überall“, Teil 1).

### Behoben
- **Banner am Handy nicht mehr verdeckt:** Bisher lag das Bild bei schmalen Bildschirmen halb durchsichtig hinter dem ganzen Text – bei Lüftung liefen Raum-Namen und Werte durch die Schrift, bei Rollläden saß das Haus unter den Chips. Jetzt steht das Bild unter 600 px Breite als **eigener Streifen über dem Text** und läuft nach unten in die Kartenfarbe aus. Gilt für alle acht Szenen-Banner (Warmwasser, Lüftung, Rollläden, Wärmepumpe, Garten, Pool & Sauna, Batterie, Wartung). Die Versions-Plakette steht neben der Titelzeile.
- iPad und Computer bleiben unverändert (Bild rechts).

## [2026.11.4b48] - 2026-11-22

**Neue Banner** Build 3 – Garten, Pool & Sauna, Batteriespeicher (Schritt 3 von 3). Damit haben alle Module ein Szenen-Banner.

### Neu
- **Modul 10 · Garten & Bewässerung** (v0.1 Build 2): **Beet mit dem aktuellen Wetter** – Sonne, Wolken, Regen oder Schnee aus der Wetterquelle, bei Frost blasse Blätter. Große Zahl das Wetter („Sonnig“, „Regen“), dazu Hinweise „Heute nicht gießen“, „Abends gießen“ (ab 25 °C und trocken) oder „Frost – Außenleitungen entleeren“.
- **Modul 12 · Pool & Sauna** (v0.1 Build 2): **Pool mit Wellen und Saunahütte**, Sonne bei PV-Überschuss, bei Kälte kühles Wasser. Große Zahl die Außentemperatur, dazu PV-Überschuss und Strompreis, „Gut für Pumpe und Heizung“ ab 1 kW Überschuss.
- **Modul 13 · Batteriespeicher** (v0.1 Build 2): **Akku mit Füllstand** (grün, unter 30 % gelb), PV-Dach mit Fluss zum Akku bei Überschuss. Große Zahl der Ladestand, dazu Untergrenze aus Modul 1 und „Nah an der Untergrenze“.

### Technik
- Ohne Sensor zeigt jedes Banner „–“ mit Hinweis. Wasser- und Saunatemperatur sowie die Lade-/Entladeleistung folgen, wenn die Module eigene Sensoren bekommen.
- Neuer Test `tests/test_szenen_banner.py` (läuft mit Node): alle neuen Banner ohne Sensor, große Zahlen und Hinweise mit Werten, Sonne an der richtigen Seite, keine leeren Werte in den Bildern.

## [2026.11.4b47] - 2026-11-22

**Neue Banner** Build 2 – Lüftung, Rollläden und Wärmepumpe (Schritt 2 von 3).

### Neu
- **Modul 5 · Lüftung & Raumluft** (v0.1 Build 2): **Haus-Schnitt** mit bis zu vier Räumen in der Farbe ihrer Luftfeuchte (grün unter 60 %, gelb unter 70 %, rot ab 70 %), Lüfter und Luftströme. Große Zahl „Luft gut“ oder der feuchteste Raum („Bad 74 %“) mit Schimmelrisiko und Taupunkt, dazu Ø-Luftfeuchte und offene Fenster. Werte wie im Reiter „Jetzt“.
- **Modul 6 · Rollläden & Beschattung** (v0.1 Build 2): **Fassade mit Sonnenbogen** – die Sonne steht dort, wo sie wirklich ist (Richtung und Höhe aus `sun.sun`), nachts Mond, Sterne und Licht in den Fenstern. Große Zahl Richtung und Höhe („Süd · 22°“) oder „Nacht“ mit Sonnenaufgang; Hinweis „Beschattung sinnvoll“ bei hoher Sonne aus Süden ab 20 °C, „Frost – Rollläden zu lassen“ bei Frost.
- **Modul 7 · Wärmepumpe** (v0.1 Build 2): **Außengerät** mit drehendem Lüfter, Thermometer und Vor-/Rücklauf, bei Frost Reif und Schnee. Große Zahl Außentemperatur, Hinweis „Abtauen wird wahrscheinlicher“ zwischen −8 und 7 °C bei feuchter Luft.
- Chips in Ampelfarben (gut, Hinweis, Warnung) für alle neuen Banner. „Coming soon …“ steht nur noch unten in der Seite.

### Technik
- Ohne Sensor zeigt jedes Banner „–“ mit Hinweis, was fehlt (keine erfundenen Werte). Der geschätzte COP aus der Vorschau entfällt, bis echte Werte der Anlage da sind.
- Im Browser geprüft: alle drei Module in zwei Zuständen (Luft gut / Bad zu feucht, Tag / Nacht, Frost / mild), breit und am Handy.

## [2026.11.4b46] - 2026-11-22

**Neue Banner** Build 1 – Szenen-Banner für die restlichen Module (Vorschau „Neue Banner für die restlichen 8 Module“), Schritt 1 von 3.

### Neu
- **Modul 2 · Warmwasser & Zirkulation** (v1.1 Build 2): Banner mit dem **Speicher im Schnitt** – Füllung in den Farben der Temperatur (oben heiß, unten kalt), Temperatur oben und unten, Zirkulation als laufende Leitung mit Dusche, Flamme beim Aufheizen, PV-Dach bei Überschuss. Die Knöpfe „Einmal aufheizen“, „Zirkulation 5 Min.“ und „Abwesend“ bleiben im Banner.
- **Modul 15 · Wartung & Erinnerungen** (v0.2 Build 3): Banner mit einem **Kalenderblatt** für den nächsten Termin (rot, wenn er fällig ist) und **Ampel-Ringen** für die vier wichtigsten Termine – der Ring zeigt, wie weit der Abstand schon abgelaufen ist.
- **Gemeinsamer Banner-Baustein** für die nächsten Module: Bild rechts, das zur Kartenfarbe ausläuft, Versions-Plakette unten rechts, am Handy halb durchsichtig hinter dem Text. Bewegung folgt Anpassen → Animationen (Aus · Dezent · Voll) und „Bewegung reduzieren“, Bilder außerhalb des Bildschirms halten an, laufende Bewegung beginnt beim Neuzeichnen nicht von vorn.
- **Einstellungen → Darstellung → „Banner wie bisher“:** zurück zum Logo-Feld (auch über „Einstellung suchen“).

### Technik
- Neue Dashboard-Teile `03i-stile-szenen-banner` und `12i2-szenen-banner`. `_modHero` nimmt ein Bild über `scene` an; Module ohne Bild bleiben unverändert.
- Im Browser geprüft: breite Ansicht und Handy (400 px), Speicher warm und kalt, Wartung mit überfälligem Termin.

## [2026.11.4b45] - 2026-11-22

**Weihnachts-Theme** Build 3 – Sponsor-Varianten, Tagesschlüssel und Modul-Details (Konzept „Weihnachts-Theme & Adventskalender“, Build 3 von 3).

### Neu
- **Variante C · Sterne** (Sponsor): ein Stern für jedes Türchen, das am eigenen Tag geöffnet wird – Nachholen geht trotzdem.
- **Variante D · Hausfluss-Dorf** (Sponsor Max): jedes Türchen schmückt das Dorf weiter – Lichter am Dach, Fenster, Schneemann (6), Schlitten (13), Baum (20), Stern (24).
- **Farbsets** Klassisch, Eis-Blau und Gold für Lichterkette und Dorf, **Schneefall Mittel und Stark** (Sponsor).
- **Persönliche Tagesschlüssel:** Wer kein Sponsor ist, findet an Tag 6 und 13 einen Sponsor- und an Tag 20 und 24 einen Sponsor-Max-Tagesschlüssel; Sponsoren testen an Tag 20 und 24 die Stufe Max. „Jetzt aktivieren“ im Türchen oder von Hand unter Darstellung → Weihnachts-Theme. Der Schlüssel gilt **nur an seinem Tag**, nur auf der eigenen Installation und schaltet bis 23:59 alle Funktionen der Stufe frei. Banner „Sponsor-Tag aktiv · noch … h“, am nächsten Tag ein Danke-Hinweis.
- **Schutz:** An allen anderen Tagen wird jeder Tagesschlüssel abgelehnt. Die Tages-Codes sind mit dem Entwickler-Schlüssel signiert (Ed25519, derselbe öffentliche Schlüssel wie bei den Sponsor-Schlüsseln) – nachgebaute Schlüssel für andere Tage oder Stufen sind ohne privaten Schlüssel nicht möglich. Eine zurückgestellte Uhr wird erkannt.
- **Sponsor-Bonus** an Tag 6, 13 und 20 (Eis-Blau, Schneefall Stark, Gold zum Ausprobieren), an Tag 24 für Sponsor Max ein **Jahresrückblick**.
- **Modul 11:** Kerzen-Erinnerung „Kerzen aus?“ an Adventssonntagen und Heiligabend, wenn alle das Haus verlassen (über das Gerät der Kalender-Benachrichtigung, abschaltbar).
- **Modul 18:** Chip „3 von 5 Weihnachtslichtern an“ auf der Startseite für Lampen und Schalter mit dem Label `weihnachten`.
- **Entwickler:** „Tages-Codes signieren“ (die vier Codes für `advent_codes.json`), Testschlüssel `SW26-XMAS-SPON-T7K4-Q9M2` und `SW26-XMAS-SMAX-T3R8-D5VX` (nur mit Entwickler-Zugang, bis 06.01.2027, ohne Tage-Sperre).

### Technik
- Neue Datei `tagesschluessel.py` (Prüfung in 6 Schritten, Signieren, ohne Home Assistant testbar), `advent_codes.json` im Repository (wird alle 6 Stunden geladen; die Signatur prüft jeden Code selbst). `sponsor.py`: `base_tier()` und Hochstufen mit gültigem Tagesschlüssel.
- WebSocket `fenster_heizung/advent_key` (aktivieren, danke) und `advent_sign` (nur Entwickler). Speicher `fenster_heizung_advent` um Tagesschlüssel, Uhr-Schutz und Codes erweitert (Schema 1, alte Daten bleiben gültig).
- 10 neue Tests (Tagesschlüssel mit echter Signatur: eigener Tag, falsche Tage, Fälschungen, andere Installation, Uhr, Testschlüssel, wer was bekommt, Hochstufen; Kalender: Aktivieren mit Ablauf und Danke, Regeln je Stufe, Sterne und neue Optionen).

### Noch offen
- Die Tagesschlüssel brauchen die vier signierten Tages-Codes für 2026 in `advent_codes.json` (Entwickler → „Tages-Codes signieren“). Bis dahin zeigt das Türchen „Der Tages-Code für heute ist noch nicht da“.
- Optik-Details für Modul 1 (Backofen-Wärme), Modul 8 (Schlitten) und Modul 19 (Schneedach) sowie das PDF zum Jahresrückblick folgen später.

## [2026.11.4b44] - 2026-11-22

**Weihnachts-Theme** – Einstellungen leichter zu finden.

### Geändert
- **Einstellungen → Darstellung → Weihnachts-Theme** ist jetzt eine eigene Zeile mit Status („Startet am 01.12.“, „Aktiv · 2. Advent · noch 16 Tage“) und öffnet ein eigenes Fenster mit Theme, Adventskalender und – mit Entwickler-Zugang – „Datum simulieren“ und „Kalender testen“. Vorher lag alles ganz unten im Fenster „Darstellung“; dort steht jetzt nur noch ein Link.
- **Einstellung suchen** findet „Weihnachts-Theme“, „Adventskalender“ und „Datum simulieren“ (auch mit „Weihnachten“, „Advent“, „Schnee“, „Türchen“).

## [2026.11.4b43] - 2026-11-22

**Weihnachts-Theme** Build 2 – der Adventskalender (Konzept „Weihnachts-Theme & Adventskalender“, Build 2 von 3).

### Neu
- **Adventskalender auf der Startseite** in zwei Varianten: **A · Raster** mit allen 24 Türchen (Türchen 24 doppelt breit) oder **B · Kranz** kompakt mit dem heutigen Türchen und „Alle 24“. Auch der Kranz-Chip in Modul 1 öffnet den Kalender.
- **24 Türchen** mit Spartipps, Statistiken, Rätseln, Deko und Funktionen. Wo möglich mit **deinen echten Werten** – Heizpause und gesparte Wärme im Monat und im Jahr, wärmster und feuchtester Raum, offene Fenster, Lampen heute (Modul 18), PV jetzt, Ladestand des Autos, Zustand der Rauchmelder, Sonnenauf- und -untergang. Fehlen Werte (z. B. keine PV), zeigt das Türchen einen passenden Text – keins bleibt leer. Knopf „Zu Modul …“, wo es passt.
- **Türchen-Zustände:** offen ✓, **heute** (rot), **nachholen** (goldener Rand, verpasste Türchen lassen sich öffnen), **noch zu** (mit „Noch 2 Tage – Geduld!“). Ab 28.12. nur noch zum Nachlesen, ab 7.1. ausgeblendet.
- **Stand gemeinsam oder pro Benutzer** von Home Assistant.
- **Schneefall** (Aus · Leicht) in den Kopfkarten der Startseite und von Modul 1 – höchstens 26 Flocken, nur CSS, aus bei „Bewegung reduzieren“ und ohne Animationen.
- **Benachrichtigung „Türchen ist da“** zur gewählten Uhrzeit an ein Gerät der Companion-App (Standard: aus).
- **Dienst** `fenster_heizung.advent_tuer_oeffnen` (z. B. per NFC-Tag, ohne Tag das heutige) und **Ereignis** `strom_waerme_advent_geoeffnet` (tag, typ, titel, jahr, benutzer) für eigene Automationen.
- **Sensor** `sensor.strom_waerme_advent_tuerchen` (geöffnete Türchen, Attribut `heute_verfuegbar`).
- **Entwickler:** „Alle Türchen ansehen“ (Vorschau ohne Öffnen), „Kalender zurücksetzen“ (auch als Dienst `advent_zuruecksetzen`). Mit „Datum simulieren“ geöffnete Türchen werden nicht gespeichert.
- Einstellungen unter Darstellung → Weihnachts-Theme → Adventskalender.

### Technik
- Neue Dateien `advent.py` (Logik ohne Home Assistant testbar, Speicher `fenster_heizung_advent`, Schema 1) und `advent/2026.yaml` (Inhalte; neues Jahr = neue Datei, fehlt sie, gilt die letzte). WebSocket `fenster_heizung/advent_get`, `advent_open`, `advent_set` (nur Administratoren), `advent_reset` (nur Entwickler).
- Dashboard: neuer Teil `12z4-advent`, Stile in `03h-stile-saison`.
- 7 neue Tests (Türchen-Zustände an allen Grenzen, Inhaltsdatei vollständig mit gültigen Platzhaltern, Ersatz-Datei, Grenzen der Einstellungen, Öffnen und Nachholen mit Neustart und Ereignis, Stand pro Benutzer, Simulation nur im Arbeitsspeicher, Zurücksetzen, Zähler).

## [2026.11.4b42] - 2026-11-22

**Weihnachts-Theme** Build 1 – erster Schritt aus dem Konzept „Weihnachts-Theme & Adventskalender“ (Build 1 → 3, Release 2026.12.0): Saison-Erkennung und Theme-Grundlage.

### Neu
- **Weihnachtszeit von selbst:** Vom **01.12. bis 27.12.** zeigt Modul 1 jedes Jahr das Weihnachts-Theme, am 28.12. ist es wieder weg – ohne Neustart, der Wechsel kommt um Mitternacht. Vier Phasen: **Advent** (1.–23.), **Heiligabend** (24.), **Feiertage** (25.–26.), **Ausklang** (27.).
- **Adventskranz und Countdown** auf der Startseite und als erster Chip der Kopfkarte von Modul 1: Die Kerzen zählen nach den Adventssonntagen mit (jedes Jahr neu berechnet, 2028 ist der 4. Advent Heiligabend), dazu „noch 18 Tage“ bis Heiligabend, an den Feiertagen ein Gruß.
- **Lichterkette** oben an der Kopfkarte der Startseite und von Modul 1, Farben je Phase (an Heiligabend golden). Die Lichter blinken sanft, folgen Anpassen → Animationen und „Bewegung reduzieren“.
- **Weihnachtliche Raum-Symbole** an den Raumkarten (Wohnzimmer 🎄, Küche 🍪, Kinderzimmer ⛄, Esszimmer 🕯️, Schlafzimmer 🌙, an Heiligabend ⭐).
- **Einstellungen → Darstellung → Weihnachts-Theme:** Automatisch (Standard), Immer an, Aus oder Nur Akzente (ohne Bewegung), dazu Schalter für Lichterkette, Countdown und Raum-Symbole. Bei „Aus“ sieht alles aus wie bisher.
- **Datum simulieren** (nur mit Entwickler-Zugang): Schnellwahl für alle Phasenwechsel (30.11. 23:59, 1.12., 6.12., 20.12., 24.12., 25.12., 27.12., 28.12.) oder ein eigenes Datum, Dauer 15 Minuten bis 8 Stunden. Die Simulation verschiebt nur das Theme im Dashboard – Heizpläne, Statistiken, Automationen und die Entitäten bleiben bei der echten Zeit. Sie endet von selbst oder mit dem nächsten Neustart.
- **Vier Entitäten** (Gerät „Strom & Wärme · Saison“, immer echtes Datum): `binary_sensor.strom_waerme_weihnachtszeit`, `sensor.strom_waerme_saison_phase` (mit Adventssonntagen als Attribut), `sensor.strom_waerme_advent_kerzen` und `sensor.strom_waerme_tage_bis_heiligabend`.

### Technik
- Neue Dateien `saison.py` (Logik ohne Home Assistant testbar, Manager mit eigenem Speicher `fenster_heizung_saison`, Schema 1; die Simulation liegt nur im Arbeitsspeicher) und `saison_ent.py`. WebSocket-Befehle `fenster_heizung/saison_get`, `saison_set` (nur Administratoren) und `saison_sim` (nur Administratoren mit Entwickler-Zugang).
- Dashboard: neue Teile `03h-stile-saison` und `12z3-saison`. Die Logik im Dashboard ist für 2026–2035 Tag für Tag mit `saison.py` abgeglichen. Das Theme-Datum rechnet das Dashboard selbst, geprüft wird jede Sekunde, gezeichnet nur bei einer Änderung.
- 6 neue Tests (Adventssonntage 2026–2059, alle Phasengrenzen, Kerzen und Countdown mit Schaltjahr, Einstellungen, Speichern und Laden, Simulation nur fürs Theme mit Ablauf und Grenzen).

## [2026.11.4b41] - 2026-11-22

**Modul 18 · Licht & Lampen** v0.3 Build 3 (enthält Build 2) – die ersten beiden Schritte aus dem Konzept „Modul 18 · Licht & Lampen“ (v0.1 Build 1 → 1.0): Technik und neue Optik.

### Neu
- **Build 2 · Technik:** Der Python-Teil des Addons merkt sich, **seit wann jede Lampe an ist** – auch über einen Neustart von Home Assistant. Vorher stand danach jede Lampe auf „seit 0 Min.“, „Längste an“ und „Licht lange an“ waren falsch. Kurze Lücken (bis 30 Min.) zählen als „war an“.
- **Brennstunden** je Lampe und Tag (90 Tage), Kachel „Licht heute“ mit den letzten 7 Tagen, „Heute an“ im Lampen-Detail.
- **Lichtgruppen:** Räume, „Alle aus“ und die Raumhelligkeit schalten über eine Lichtgruppe, deren Lampen genau passen (Gruppen-Helfer, Hue-Räume, Zigbee-Gruppen). Alle Lampen reagieren gleichzeitig, weniger Funkverkehr. Gruppen werden nicht doppelt gezählt.
- **Drei Sensoren** (Gerät „Strom & Wärme · Licht“): `sensor.strom_waerme_licht_lampen_an`, `…_licht_heute` (Std.) und `…_laengste_an` (Min., mit Lampe und Zeitpunkt).
- **Build 3 · Neue Optik:** **Haus-Szene im Banner** mit einer Reihe je Etage aus Home Assistant, die Fenster leuchten in der Lichtfarbe der Räume, Tag und Nacht nach dem Sonnenstand. **Kacheln 2.0** (Lampen an, Licht heute, Längste an, Hinweise), **Szenenleiste**, **Raumkarten 2.0** mit Lichtschein in der echten Mischfarbe der Lampen, großer Prozentzahl, Lampen als Chips mit Farbpunkt und Plakette „brennt seit …“.
- **Ansicht „Liste“:** eine Zeile je Lampe mit „an seit“ bzw. „heute … Std. an“, umschaltbar im Banner.
- **Lampen-Detail 2.0:** Helligkeitsring in der Lichtfarbe, Weißton-Leiste mit Markierung des aktuellen Werts, die gewählte Farbe ist markiert.
- **Einstellungen → Darstellung:** Optik „Neu“ oder „Wie bisher“ (Seite von Build 1), Ansicht Räume oder Liste. Bewegung folgt Anpassen → Animationen (Aus · Dezent · Voll), „Bewegung reduzieren“ wird beachtet.

### Technik
- Neue Dateien `addons/licht/logic.py` (Farbe, Gruppen, Brennstunden, ohne Home Assistant testbar) und `addons/licht/manager.py` mit eigenem Speicher (`fenster_heizung_addon_licht`, Schema 1). Befehle `get`, `set` (nur Administratoren) und `act` über `addon_call`.
- Szenen, ausgeblendete Räume und „Licht lange an“ bleiben im Layout (`layout.li`), weil Tags und Messwerk sie dort lesen. Beim ersten Öffnen durch einen Administrator legt das Addon eine Kopie davon in seinem Speicher ab.
- Neu im Kern: `licht_ent.py` (Sensoren entstehen erst mit dem Addon), Banner nutzt `_liHero()` des Addons.
- 10 neue Tests für Modul 18 (Farben, Gruppen, Mitternacht und Zeitumstellung, Neustart mit kurzer und langer Lücke, Aufräumen, Python-Teil mit Rechten).

## [2026.11.4b40] - 2026-11-21

**Modul 15 · Wartung & Erinnerungen** v0.2 Build 2 – erster Schritt aus dem Konzept „Modul 15 · Wartung & Erinnerungen“ (0.1 Build 1 → 1.0): echte Termine statt nur Beispielbilder.

### Neu
- **Reiter „Termine“** (neue Startseite von Modul 15): eigene Wartungstermine anlegen, bearbeiten und löschen. Je Termin Name, Anlage oder Bereich, Abstand (Tage, Wochen, Monate oder Jahre), Vorwarnung, zuletzt erledigt, erster Termin (wenn noch nie erledigt), Symbol, Notiz, „Macht ein Fachbetrieb“ und „Pausiert“. Bis zu 100 Termine.
- **Vorlagen** beim Anlegen: Schornsteinfeger, Heizungswartung, Rauchmelder prüfen, Lüftungsfilter, Dunstabzug-Filter, Wasserfilter, Regenrinne, Klimaanlage, Wärmepumpe Service, Saugroboter Bürsten – füllen die Felder, alles bleibt änderbar.
- **Erledigt mit einem Tipp:** setzt das Datum auf heute, der nächste Termin rechnet sich aus dem Abstand (31.01. + 1 Monat = Monatsende). Am selben Tag lässt sich das mit **„Rückgängig“** zurücknehmen.
- **Ampel:** im Plan, bald (in der Vorwarnzeit), fällig (ab dem Termin, 3 Tage Kulanz), überfällig; dazu ein Fortschrittsring je Termin und Kennzahlen (fällig, bald, im Plan, erledigt dieses Jahr). Das Banner zeigt, wie viele Termine fällig sind und was als Nächstes kommt.
- **Diagnose:** Modul 15 in den Diagnosedaten von Home Assistant – Abstände, Daten und Ampel, ohne Namen, Notizen und Kosten.

### Geändert
- Der Reiter „Fahrplan“ zeigt den neuen Weg in Builds bis 1.0 (Fälligkeits-Engine, Entitäten, Erinnerungen, andere Module, neue Optik, Vorschläge und Heft, Testwoche). Die übrigen Konzept-Reiter bleiben als Vorschau.

### Technik
- Neue Datei `wartung.py` mit eigenem Speicher (`fenster_heizung_wartung`, Schema 1, automatische Sicherungskopien), neue WebSocket-Befehle `fenster_heizung/wt_get`, `wt_save` und `wt_act` (done, undo, del; Ändern nur für Administratoren).
- 8 neue Tests für Modul 15 (Abstände mit Monatsende und Schaltjahr, Ampel mit Vorwarnung und Kulanz, Eingaben prüfen, Anlegen/Ändern/Löschen mit Neustart, Erledigt mit Nachtrag und Rückgängig, kaputte Einträge, Reihenfolge, Diagnose ohne Namen).

## [2026.11.4b39] - 2026-11-21

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 11 und Build 12 – Lücken auf dem Weg zu 1.0 geschlossen und Testwoche (Konzept „Modul 11 · Version 1.0“). Ab hier kommen bis 1.0 keine neuen Funktionen mehr dazu.

### Neu
- **Quellen-Wächter:** Fallen alle Melder einer Quelle gleichzeitig aus (ab 3 Meldern, zum Beispiel X-Sense-Cloud, Zigbee-Stick oder Z-Wave), kommt **eine** Meldung „Melder-Quelle ausgefallen“ statt einer je Melder. Die Übersicht zeigt dazu die Karte „Quelle ausgefallen“, das Protokoll und das Ereignis `fenster_heizung_sicherheit` (art `quelle_aus` bzw. `quelle_da`) nennen die Quelle. Kommt die Quelle zurück, gibt es einmal „Melder-Quelle wieder da“. Die Frage „Ausschalten?“ nach langer Funkstille wird für diese Melder nicht gestellt. Einstellungen → Batterie → „Quellen-Wächter“, standardmäßig an.
- **Wochen-Selbsttest:** Sonntags ab 18 Uhr prüft Modul 11, ob alle Melder erreichbar sind, die Batterien gut und Prüfung und Austausch im Plan. Nur Anzeige, das Modul schaltet nichts. Eine Mitteilung kommt nur bei Hinweisen, das Ergebnis steht immer im Protokoll und unter „Als Nächstes“. Mit „Jetzt prüfen“ unter Einstellungen → Prüfung sofort. Fällt der Test in die Ruhezeit, kommt die Mitteilung danach. Ausgeschaltete Melder zählen nicht.
- **Zwei neue Sensoren** (Gerät „Strom & Wärme · Rauch- & Sicherheitsmelder“): **Melder nicht erreichbar** (Anzahl, Namen und ausgefallene Quellen als Attribute) und **Letzter Alarm** (Zeitpunkt, Melder, Name und Raum als Attribute).
- **Dienste für eigene Automationen:** `fenster_heizung.sicherheit_quittieren` (wie „Verstanden“, optional nur ein Melder und eine Fehlalarm-Ursache), `fenster_heizung.melder_geprueft` (Prüfung eintragen, ein Melder oder alle) und `fenster_heizung.sicherheit_selbsttest` (Selbsttest sofort). Das Ereignis meldet zusätzlich `selbsttest`.
- **Meldungen:** neuer Schalter „Wochen-Selbsttest (nur bei Hinweisen)“.
- **Diagnose:** Modul 11 erscheint in den Diagnosedaten von Home Assistant (Geräte & Dienste → Strom & Wärme → Diagnose herunterladen) – Melder mit Zustand und Prognose, Stufen, Quellen-Wächter, Selbsttest, Fehlalarme, Einstellungen und die letzten 50 Ereignisse. Ohne Benachrichtigungsdienste, Kontaktperson, Name und Adresse, Lautsprecher und Hintergrundbild.
- **Anleitung_Modul11_Sicherheit.pdf** im Ordner docs (6 Seiten), README verlinkt.

### Geändert
- Modul 11 trägt in der Modul-Liste jetzt das Abzeichen **Vorabversion** statt „Beta“ (seit v0.9 Build 1 so vorgesehen).

### Behoben
- **Stufe 2 bis 4 trafen bei Meldern mit eigener Melderart die falschen Aktionen.** Wer die Art eines Melders von Hand gesetzt oder einen Melder ohne Geräteklasse hinzugefügt hat, bekam in Stufe 1 die richtigen Aktionen, ab Stufe 2 wurde er aber als „Sicherheitsmelder“ gelesen – Aktionen für zum Beispiel „Hitzemelder“ liefen dann nicht. Alle Stufen nutzen jetzt dieselbe Melderart.
- **Ein kurzer Fehlalarm galt als Prüfung.** Ein Alarm unter 2 Minuten wurde immer als Test per Testknopf eingetragen, auch wenn er als Fehlalarm quittiert war (Toast, Dampf). Jetzt zählt er dann nicht als Prüfung.
- **Alarm-Mitteilungen blieben auf den Handys stehen, wenn der Alarm von selbst endete.** Sie verschwinden jetzt auch dann, nicht nur nach „Verstanden“.
- **Die Kontaktperson erfuhr nicht, dass sich jemand kümmert.** War Stufe 4 erreicht, bekommt sie nach „Verstanden“ die Nachricht „Erledigt – jemand kümmert sich“ (mit Ursache, falls angegeben), endet der Alarm ohne Quittung eine Entwarnung. Ihre Alarm-Mitteilung wird entfernt.

### Technik
- 13 neue Tests für Modul 11 (Quellen-Wächter: Ausfall, Mindestzahl, ausgeschaltete Melder, Rückkehr, Einzelwarnung unterdrückt; Selbsttest: Zeitpunkt, einmal je Sonntag, Hinweise, Ruhezeit; letzter Alarm; Einstellungen) und für die Fehler aus der Testwoche (Melderart in den Stufen, Fehlalarm kein Test, Kontaktperson und Mitteilungen, Selbsttest in der Ruhezeit, Diagnose ohne persönliche Daten).
- Neuer WebSocket-Befehl `fenster_heizung/sf_selftest`, neue Datei `services.yaml`.

## [2026.11.4b38] - 2026-11-21

**Modul 14 · Dynamischer Stromtarif** v0.9 Build 1 – Vorabversion auf dem Weg zu 1.0 (letzter Schritt aus dem Konzept „Neue Optik & Technik bis v1.0“).

### Neu
- **„Lohnt sich dein Tarif?“** – neue Karte in Modul 14 für einen Monat oder ein Jahr (zum Blättern): **bezahlt** = dein Netzbezug je Stunde aus dem Haus-Energiebuch × Preis dieser Stunde aus der Preis-Historie, **wäre gewesen** = dieselben kWh × Vergleichs-Festpreis, dazu die **Ersparnis** in € und %. Balken je Tag (Ø Preis in Stufenfarbe) bzw. je Monat, Festpreis als Linie. Tage ohne Stundenwerte (älter als 62 Tage) werden mit Tages-kWh × Tagesschnitt geschätzt und blass gezeigt. Gerechnet wird mit dem Netzbezug, ohne Solarstrom und Akku.
- **Vergleichs-Festpreis** unter Einstellungen → Modul 14 → Preis & Stufen → „Tarif-Check“: Standard ist der Festpreis aus Haus › Preise & Tarif, eigener Wert (z. B. Angebot des alten Anbieters) und Grundgebühr-Unterschied je Monat möglich.
- **Kachel „Gespart im Monat“** und **Sensor „Ersparnis Monat“** (Gerät „Strom & Wärme · Stromtarif“, € mit bezahltem Betrag, kWh, Tagen und geschätzten Tagen als Attribute).
- **Wochenansicht** im Band „Heute und morgen“ (Umschalter 15 Min. · Stunden · Woche): letzte Tage, heute und morgen mit Tagesschnitt, günstigster und teuerster Zeit und negativen Preisen – aus der eigenen Preis-Historie.
- **Daten prüfen** im Reiter Quelle: Quelle mit Ersatzquelle, Auflösung, Preise für morgen, Lücken, Preis-Historie und Stundenwerte des Haus-Energiebuchs, jeweils grün, gelb oder rot.
- **Startseite:** Hinweis, sobald negative Strompreise für heute oder morgen bekannt sind, mit „Ansehen“ und „Später“.
- **Diagnose:** Modul 14 in den Diagnosedaten von Home Assistant (ohne Meldedienste).
- **Anleitung_Modul14_Stromtarif.pdf** im Ordner docs, README und Vorschaubild aktualisiert.

### Geändert
- Modul 14 trägt die Stufe **Vorabversion** (v0.9). Der Hinweis „Kommt mit v0.9“ am Seitenende entfällt.

### Behoben
- **Versions-Statistik: Nach einer Antwort im Popup und einem Neustart wurde nichts mehr gesendet.** Beim Start fehlte ein Import (`_ID_RE`), das Laden der gespeicherten Zustimmung brach mit einem Fehler ab – je nach Ablauf auch der Start der Integration an dieser Stelle. Seit 2026.11.4b27.

### Technik
- 10 neue Tests für Modul 14 (Tarif-Check stundengenau, geschätzte Tage und Grundgebühr, fehlende Preise und Stunden, Zeitumstellung, Monate, Woche, Lücken, Vergleichspreis, Dienst mit Daten prüfen und Diagnose), 1 Test für den Start der Versions-Statistik.
- Neuer WebSocket-Befehl `fenster_heizung/tarif_check` (per m/y, ref JJJJ-MM bzw. JJJJ).

## [2026.11.4b37] - 2026-11-21

**Modul 8 · Elektroauto & Wallbox** v0.9 Build 10 – Release-Kandidat für Version 1.0 (Stabil).

### Neu
- **Modus beim Anstecken:** Je Fahrzeug (und für das Gastfahrzeug) unter Fahrzeuge → „Beim Anstecken“: **Wie zuletzt**, **Sonne**, **Sonne + Netz** oder **Voll**. Jede neue Ladung startet mit diesem Modus, egal was zuletzt gewählt war – wer abends einmal auf „Voll“ stellt, lädt beim nächsten Anstecken wieder mit Sonne. Umstellen während der Ladung gilt bis zum Abstecken. Wird die Karte erst nach dem Anstecken angelegt oder „Wer lädt gerade?“ von Hand gewählt, greift die Einstellung, sobald klar ist, wer lädt. Ein Neustart von Home Assistant mit angestecktem Auto setzt den Modus nicht zurück. Ladeplan, Abfahrt aus dem Kalender und Schnellstart haben weiter Vorrang. Im Register „Laden“ steht ein Hinweis, das Protokoll nennt den vorherigen Modus. Vorhandene Fahrzeuge stehen auf „Wie zuletzt“ – es ändert sich nichts, bis du etwas anderes wählst.
- **Befehls-Rückmeldung:** Nach jedem Befehl prüft Modul 8, ob die Wallbox ihn übernommen hat, und sendet sonst erneut. Kommt ein Befehl nach drei Versuchen nicht an, steht das im Protokoll und es kommt eine Meldung („Wallbox reagiert nicht“, abschaltbar unter Meldungen). Wichtig vor allem bei „Laden aus“ am Ladelimit.
- **Veralteter Ladestand aus der Auto-Cloud:** Meldet sich der Ladestand-Sensor länger nicht (Standard 45 Minuten, einstellbar beim Fahrzeug unter „Ladestand gilt als veraltet nach“, 0 = aus) und lädt das Auto, rechnet Modul 8 mit dem letzten Wert plus der seither geladenen Energie weiter. Für das Ladelimit zählt der höhere Wert – lieber etwas früher stoppen als überladen.
- **Diagnose:** Modul 8 erscheint in den Diagnosedaten von Home Assistant (Geräte & Dienste → Strom & Wärme → Diagnose herunterladen) – Zustand, Einstellungen, Befehle und die letzten 50 Entscheidungen, ohne Adresse der Wallbox, Kartennamen, Personen, Kalender und Benachrichtigungsdienste.
- **Einrichtungs-Check erweitert:** Befehle an die Wallbox (heute übernommen / nicht angekommen), veralteter Ladestand mit Schätzung, Hausanschluss-Schutz (empfohlen bei 11- und 22-kW-Wallboxen) und das Ergebnis der Datenprüfung der Ladestatistik beim Start.
- **„Warum gerade so?“ bleibt erhalten:** Die letzten 200 Entscheidungen überstehen einen Neustart. „Mehr anzeigen“ zeigt bis zu 50, mit Filter Befehle, Fehler und Karten.

### Behoben
- **Modul 8: Ein nicht angekommener Befehl galt als „von Hand umgestellt“.** Kam z. B. „Laden aus“ am Ladelimit nicht bei der Wallbox an, hielt die Regelung das für eine Umstellung in der App und pausierte 30 Minuten – das Auto lud weiter. Jetzt zählt eine Abweichung erst als Handumstellung, wenn der letzte Befehl bestätigt wurde.

### Technik
- Regel-Simulator: 21 neue Tests spielen ganze Ladeabläufe mit einer nachgebauten go-e durch (Modus beim Anstecken, Befehls-Rückmeldung, veralteter Ladestand, offene Zugangskontrolle aus Build 8, Abstecken, Protokoll, Diagnose, Sichern und Wiederherstellen).

## [2026.11.4b36] - 2026-11-20

### Neu
- **Modul 8 (v0.9 Build 9): „Wer lädt gerade?“** – im Register „Laden“ unter „Wie soll geladen werden?“ lässt sich von Hand umstellen: **Automatisch** (Karte bzw. Fahrzeug „ohne Karte“), eines deiner Fahrzeuge oder **Gastfahrzeug**. Die Auswahl gilt bis zum Abstecken (sie darf auch vor dem Anstecken gesetzt werden) und zählt auch ohne Karte – „Nur mit Karte“ wartet dann nicht. Für das Gastfahrzeug gelten dessen Modus und Limit (Einstellungen → Fahrzeuge), die Ladung erscheint in der Statistik als „Gastfahrzeug“ und der Ladestand des eigenen Autos wird dafür nicht benutzt.
- **Gastfahrzeug auch beim Bearbeiten von Ladungen** – einzeln und bei „Fahrzeug ändern“ für mehrere Ladungen.

## [2026.11.4b35] - 2026-11-20

**Modul 20 · Abrechnungen** (Addon) v1.6 Build 1 – Grundgebühren und einmalige Gebühren.

### Neu
- **Grundgebühr für Wasser und Abwasser getrennt:** Im Preis von Wasser & Abwasser gibt es jetzt „Grundgebühr Wasser“ (Zählergebühr, mit Umsatzsteuer) und „Grundgebühr Abwasser“ (ohne Umsatzsteuer). Die bisherige Zählergebühr bleibt als Grundgebühr Wasser erhalten.
- **Grundgebühren pro Monat oder pro Jahr:** Im Preisdialog umschaltbar – für Wasser/Abwasser sowie Grundpreis und Messstellenbetrieb bei Strom und Gas. Beim Umschalten werden eingetragene Werte umgerechnet; die Vertragsansicht zeigt Jahresbetrag und Monatswert.
- **Einmalige Gebühren:** Im Vertrag unter „Einmalige Gebühren“ Datum, Betrag und Bezeichnung eintragen (z. B. Zählerwechsel, Mahngebühr; negativ = Gutschrift). Sie fließen am Datum in Kosten bisher, Hochrechnung, Guthaben/Nachzahlung, Monatskurve und Rechnungsprüfung ein und stehen auf der Karte („davon Zählerwechsel“), in der Vertragsansicht und in der Begründung. Bei der Einspeisung mindern sie die Vergütung.

## [2026.11.4b34] - 2026-11-20

**Modul 20 · Abrechnungen** (Addon) v1.5 Build 1 – Einspeisung mit Abschlägen und Balkonkraftwerk.

### Neu
- **Einspeisung mit Abschlägen:** Beim Einspeisevertrag lässt sich eintragen, was der Netzbetreiber überweist – fester Betrag monatlich, je Quartal oder **jeden Monat anders**. Bei wechselnden Beträgen trägst du je Monat den Eingang ein; künftige Monate schätzt Modul 20 aus der Vergütung des Monats und der bisherigen Auszahlungsquote. Daraus die Hochrechnung, ob mit der Abrechnung eine **Nachzahlung an dich** oder eine **Rückzahlung** kommt (mit Bandbreite) – auf der Einspeise-Karte, im Banner (Ring „ausgezahlt“, große Zahl), im Register Abschläge (erhalten statt bezahlt) und im Sensor „Ergebnis Einspeisung“.
- **Balkonkraftwerk am selben Zähler:** Im Einspeisevertrag unter „Anlagen an diesem Zähler“ Hauptanlage und Balkonkraftwerk mit Modulleistung eintragen und wählen, wie der Netzbetreiber rechnet: **Mischsatz nach Leistung** (§ 24 Abs. 3 EEG, Verhältnis der installierten Modulleistung, Steckersolargerät meist unentgeltlich) oder **fester Abzug in kWh je Jahr** laut Abrechnung. Vertrag, Karte, Jahreskurve und Hochrechnung rechnen damit.

### Behoben
- Einspeisung: Jahreskurve und Monatswerte heißen „Vergütung“ statt „Kosten“.

## [2026.11.4b33] - 2026-11-20

**Modul 20 · Abrechnungen** (Addon) v1.4 Build 1.

### Neu
- **Abschläge je Abrechnungsjahr wie in Modul 3:** Im Vertrag (Bearbeiten) je Abrechnungsjahr ein Betrag in €/Monat (leer = wie davor) und „Einzelne Monate anpassen“ mit allen zwölf Monaten (0 = ausgefallen). Hochrechnung, Empfehlung und Register Abschläge rechnen damit.
- **Brennwert bis 40 kWh/m³** (vorher 15) – für Flüssiggas (gasförmig etwa 25–28 kWh/m³).

### Behoben
- **Übernahme aus Modul 3:** Ein Grundpreis „pro Jahr“ unter 40 € wurde durch 12 geteilt – er gilt jetzt als Monatswert. Ein Brennwert über 15 wurde abgeschnitten, einzelne abweichende Abschlags-Monate fehlten. Schon übernommene Gasverträge werden beim Start einmal berichtigt (mit den Werten aus Modul 3 von vor der Übernahme); im Protokoll steht, was geändert wurde. Selbst korrigierte Grundpreise bleiben.
- **Datumsfelder im Vertrag:** Nach dem Auf- oder Zuklappen im Bearbeiten-Dialog konnte ein Datum zu „undefined.undefined.…“ werden und das Speichern scheiterte.

## [2026.11.4b32] - 2026-11-20

**Modul 20 · Abrechnungen** (Addon) v1.3 Build 1 – Daten aus den anderen Modulen. **Modul 17 · Müllabfuhr** 1.0.0 Build 2.

### Neu
- **Aus den Modulen übernehmen:** Ein Dialog sammelt, was die anderen Module schon wissen, und legt es mit einem Tipp an – Stromzähler Bezug und Einspeisung aus Modul 3 (Haus → Energiequellen) mit Sensor und bis zu 36 Monatsständen aus der Langzeitstatistik, Stromvertrag (Tibber dynamisch aus Modul 14 oder Festpreis aus den Haus-Werten), Einspeisevergütung aus den Haus-Werten, Gasvertrag und Gaszähler aus Modul 3 und Elektroautos aus Modul 8 (Akku, Kilometer-Sensor, Ladungen gleich verknüpft). Jeder Punkt lässt sich abwählen, Verträge werden mit den Zählern verknüpft. Knopf im Banner (mit Anzahl), in Verträge, auf leeren Karten und bei leeren Zählern und Fahrzeugen.
- **Gas-Hochrechnung wetterbereinigt (Modul 9):** Mit den Tagesmitteln des Außenfühlers vergleicht Modul 20 die Heizgradtage der letzten bis zu 120 Tage mit dem Klimanormal (DWD 1991–2020, Heizgrenze 15 °C). War es kälter als normal, wird der gemessene Verbrauch für die Hochrechnung heruntergerechnet, bei wärmerem Wetter hoch – nur der Heizanteil, die Grundlast für Warmwasser bleibt. Die Gas-Karte zeigt „wetterbereinigt“, unter „Warum?“ steht die Abweichung.
- **Wofür der Strom (Modul 4):** Neue Karte mit dem Strom je Gerät im laufenden Abrechnungszeitraum – kWh, Sonnenanteil, Kosten, Anteil am gemessenen Verbrauch und „übriges Haus“.
- **Müllabfuhr (Modul 17):** Neue Karte mit Grundgebühr (in den Einstellungen von Modul 20), Restmüll-Leerungen bisher und im Jahr, Zusatzleerungen × Gebühr aus Modul 17 und „Müll im Jahr“. Chip im Banner und Sensor `sensor.strom_waerme_abrechnung_kosten_muell`. Modul 17 gibt die Zahlen weiter, wenn „Leerungen zählen“ an ist.

### Geändert
- Modul 20: Knöpfe auf leeren Spartenkarten stehen untereinander.

### Hinweis
- Monatsstände, Außentemperatur und Gaszähler kommen aus der Langzeitstatistik von Home Assistant. Sensoren ohne Statistik (state_class) liefern keine Vergangenheit – dann geht es mit den Tagesständen ab heute weiter.

## [2026.11.4b31] - 2026-11-20

**Modul 20 · Abrechnungen** (Addon) v1.1 Build 1.

### Neu
- **Gas aus Modul 3 übernehmen:** Hat Modul 3 einen Gaszähler und Modul 20 noch keinen Gasvertrag, legt ein Tipp Vertrag und Zähler an – Arbeits- und Grundpreis mit allen Preisänderungen (brutto/netto und MwSt wie eingetragen, Grundpreis je Jahr wird auf den Monat umgerechnet), Abrechnungsjahr, Brennwert und Zustandszahl, Abschlag mit Abbuchungstag und abweichende Abschläge früherer Jahre. Der Zähler bekommt den Sensor aus Modul 3 und bis zu 36 Monatsstände aus der Langzeitstatistik von Home Assistant, damit stimmt die Hochrechnung sofort. Ein Dialog zeigt vorher, was übernommen wird. Knopf in Verträge, auf der leeren Gas-Karte der Übersicht und bei „Vertrag hinzufügen“.
- Danach rechnet Modul 3 mit dem Vertrag aus Modul 20 („Verwaltet in Modul 20“). „Vertragspreis an die Module geben“ aus stellt die alten Werte in Modul 3 wieder her.

### Hinweis
- Anbieter, Vertragsnummer, Laufzeit und Kündigungsfrist kennt Modul 3 nicht – nach der Übernahme unter „Bearbeiten“ eintragen. Einzeln abweichende Abschlags-Monate werden nicht übernommen. Ein Gassensor in kWh wird nicht als Zähler übernommen (Modul 20 braucht m³).

## [2026.11.4b30] - 2026-11-20

### Behoben
- **Einstellungs-Knopf oben rechts:** öffnet jetzt in jedem Modul die Haupt-Einstellungen. Bei Addons (zum Beispiel Modul 20 Abrechnungen, Modul 21 Saugroboter) und auf der Startseite öffnete er bisher nur die eigenen Einstellungen. Die bleiben erreichbar über Einstellungen → Module (Addons) bzw. Einstellungen → Darstellung → Startseite, bei Modul 20 auch über „Einstellungen“ in der Fußzeile.

## [2026.11.4b29] - 2026-11-20

**Modul 20 · Abrechnungen** (Addon) **v1.0 – Stabil.** Alle Stufen aus dem Konzept sind drin.

### Neu
- **Modul 20 ist stabil (v1.0).** Die Fußzeile zeigt die Stufe und verlinkt die neue **Anleitung** ([PDF, 11 Seiten](docs/Anleitung_Modul20_Abrechnungen.pdf)): Einrichten in vier Schritten, jedes Register, Sensoren und Energie-Dashboard, Einstellungen und häufige Fragen.
- **Einstellungen in den Haupt-Einstellungen:** Einstellungen → Module → Abrechnungen öffnet die Einstellungen direkt dort, ohne zu Modul 20 zu wechseln. Neu geordnet in „Preise und Anbindung“ (Vertragspreis an die Module, Sensoren, Vergleichspreis, Solarstrom), „Mitteilungen und Erinnerungen“, „Hochrechnung und Rechnungsprüfung“ und „Daten“ mit Sprung zu Verträgen, Zählern, Fahrtkosten und Vorräten.
- **Addons, die mit der Integration kommen** (Müllabfuhr, Licht, Abrechnungen …): Nach einem Update übernimmt der Addon-Store die neue Version beim Start selbst, statt „Update verfügbar“ anzuzeigen, obwohl sie schon läuft. Im Diagnose-Protokoll steht „… mit der Integration von v0.9 auf v1.0 aktualisiert“.

### Geändert
- Modul 20: „So geht es weiter“ entfällt; die Übersicht stapelt „Dynamisch oder fest?“ und „Home Assistant & Energie-Dashboard“ rechts.
- README: Modul 20 als Stabil 1.0 mit Link zur Anleitung.

### Behoben
- Modul 20: Knöpfe im Vertragskopf („Tarif vergleichen“, „Bearbeiten“) brechen nicht mehr um.

## [2026.11.4b28] - 2026-11-19

**Modul 20 · Abrechnungen** (Addon) v0.9 Build 1: „Feinschliff“ – Sensoren, Energie-Dashboard, Tarifwechsel-Rechner.

### Neu
- **Sensoren in Home Assistant** (Gerät „Strom & Wärme · Abrechnungen“, `sensor.strom_waerme_abrechnung_…`): Strompreis, Gaspreis (je kWh und je m³), Wasserpreis und Einspeisevergütung in €/kWh bzw. €/m³ – direkt fürs Energie-Dashboard („Entität mit dem aktuellen Preis verwenden“). Dazu erwartetes Ergebnis gesamt und je Sparte (Bandbreite und empfohlener Abschlag als Merkmale), nächster Termin, Fahrtkosten je Fahrzeug (€ je 100 km) und Vorrat je Lager (Bestand, reicht bis, bestellen bis). In den Einstellungen von Modul 20 abschaltbar.
- Dynamischer Strom: Der Preis-Sensor zeigt den Preis der aktuellen Stunde inkl. Aufschlag, damit das Energie-Dashboard stundengenau rechnet; der Ø 30 Tage steht als Merkmal dabei.
- **Karte „Home Assistant & Energie-Dashboard“** in der Übersicht: welcher Sensor wofür und ob das Energie-Dashboard ihn schon nutzt (nur lesen, Modul 20 ändert dort nichts).
- **Tarifwechsel-Rechner** (Sponsor Max): Angebot mit Arbeits- und Grundpreis, Bonus und Laufzeit gegen den laufenden Strom- oder Gasvertrag – mit deinem Jahresverbrauch aus der Hochrechnung, Jahr 1 mit Bonus, ab Jahr 2 ohne, Gleichstand-Arbeitspreis und „kündigen bis“. Alles andere in Modul 20 bleibt frei.
- Weniger Bewegung in Modul 20, wenn das Gerät „Bewegung reduzieren“ eingestellt hat.

### Hinweis
- Die neuen Sensoren erscheinen nach einem Neustart von Home Assistant.

## [2026.11.4b27] - 2026-11-19

**Versions-Statistik** (freiwillig, anonym): Popup beim ersten Start nach dem Update und Seite unter Einstellungen → System → Versions-Statistik.

### Neu
- **Popup mit Zustimmung:** Erscheint einmalig für Administratoren (nicht im Tablet-Modus). „Ja, teilnehmen“ und „Nein danke“ sind gleichwertig, Schließen zählt als „Nein“. Bis zum „Ja“ wird nichts gesendet und es gibt keine Kennung.
- **Nur diese Angaben:** Gesendet wird höchstens 1× pro Tag eine zufällige Kennung, die Versionsnummer, der Kanal (Stabil oder Beta) und welche Module eingeschaltet sind (nur Kurzzeichen wie `ww`, `en`, `gs`; eigene Erweiterungen nie). Eine gemeinsame Zustimmung gilt für alles. Nicht gesendet werden Name, Standort, Räume, Geräte, Sensorwerte, IP-Adresse (wird nicht gespeichert) und die Home-Assistant-Instanz-ID.
- **Einstellungen → System → Versions-Statistik:** Schalter, Stand (zuletzt gesendet, nächste Meldung), „Gesendete Daten ansehen“ mit der echten Meldung, „Jetzt senden“, „Kennung zurücksetzen“ und „Meine Daten auf dem Server löschen“. Ausschalten bittet den Server, die Kennung zu vergessen, und löscht sie hier.
- **Fehler bleiben still:** Ist der Server nicht erreichbar, läuft die Integration normal weiter und versucht es am nächsten Tag erneut.
- **Auswertung der Module:** Das Dashboard zeigt, wie viele Installationen welches Modul eingeschaltet haben.

## [2026.11.4b26] - 2026-11-19

**Modul 20 · Abrechnungen** (Addon) v0.7 Build 1: „Anbindung Module“ – die anderen Module rechnen mit deinen Verträgen.

### Neu
- **Dynamischer Stromvertrag mit Ø-Preis:** Hauptwert ist jetzt der Durchschnitt der letzten 30 Tage (dein Netzbezug je Stunde aus dem Energiebuch × Tibber-Stundenpreis + Aufschlag), „jetzt“ steht klein daneben. Effektivpreis, Banner und Preisdienst rechnen mit dem Durchschnitt, ein Hinweis nennt die Quelle. Ohne Energiebuch gilt vorerst der Preis der aktuellen Stunde. Modul 8 lädt weiter nach dem Stundenpreis.
- **Modul 3 · Gaszähler rechnet mit dem Gasvertrag:** Arbeits- und Grundpreis, Preisänderungen, Brennwert, Zustandszahl, Abrechnungsjahr und Abschlag kommen aus Modul 20; Modul 3 zeigt „Verwaltet in Modul 20“. Ausschalten oder Vertrag löschen stellt die alten Werte wieder her.
- **Modul 8 · Wallbox → Fahrtkosten:** Elektroauto oder Plug-in-Hybrid mit seinem Fahrzeug aus Modul 8 verknüpfen – jede Ladung zuhause erscheint automatisch mit Menge, Solaranteil und Kosten. Von Hand erfasste Ladungen zuhause zählen ab dann nicht doppelt.
- Einstellung „Solarstrom beim Laden zuhause“: kostenlos, entgangene Einspeisevergütung (Standard) oder Bezugspreis.
- Preisdienst-Karte „Angebunden“: Haus-Werte, Modul 3 und Modul 8 mit Status.

### Behoben
- **Modul 4 · Gerätedetail:** Der Ring um das Gerätebild ragte in Text und Kachel darunter (eine Regel der Geräteliste in den Einstellungen galt auch hier). Auf dem Handy steht der Ring jetzt zentriert über dem Namen.
- **Modul 4 · Programm-Kurve:** Lange Wartezeit am Anfang (Startverzögerung, Bereitschaft) wird ausgeblendet und darunter genannt, statt das Programm an den rechten Rand zu drängen. Abschnitts-Schilder („Aufheizen“, „Heizen 2“ …) überlappen nicht mehr.


## [2026.11.4b25] - 2026-11-19

**Modul 20 · Abrechnungen** (Addon) v0.5 Build 3: alle Sensor-Auswahlen wie beim Zähler.

### Neu
- **Kilometerstand beim Fahrzeug:** Vorschläge nur mit Gesamt-Kilometerständen des eigenen Fahrzeugs (Name oder Marke im Sensor, Wert passt zum letzten eingetragenen Kilometerstand). Unter „Nicht geeignet“ mit Grund: Reichweite, Monats-, Tages- und Fahrtenzähler, Sensoren eines anderen Fahrzeugs oder einer anderen Marke, der evcc-Ladepunkt bei Verbrennern. Ohne passenden Sensor kommt die Strecke wie bisher aus den Einträgen.
- **Füllstand beim Vorrat:** Vorschläge mit passender Art (Heizöl, Pellets, Salz …) und Abgleich mit dem Bestand. Unter „Nicht geeignet“: Akku- und Ladestände, Luftfeuchte, Geräte- und Tageswerte.
- Überall: gewählter Sensor oben mit Prüfung, Suche beim Tippen, Vorschläge mit Begründung.

### Behoben
- Kilometerstand-Sensoren in Meilen werden in km umgerechnet.

## [2026.11.4b24] - 2026-11-19

**Modul 20 · Abrechnungen** (Addon) v0.5 Build 2: neue Auswahl für den Sensor eines Zählers.

### Neu
- **Vorschläge statt langer Liste:** Beim Zähler stehen oben höchstens drei passende Sensoren mit aktuellem Wert und Begründung („passt zu deinem Stand 28.666 kWh“, „zählt fortlaufend“, „Bezug“). Vorgeschlagen werden nur fortlaufende Zählerstände mit der Einheit des Zählers und der richtigen Richtung (Bezug oder Einspeisung); am stärksten zählt, dass der Wert zu deinem letzten Ablesestand passt.
- **„Nicht geeignet“ mit Grund:** Tageszähler (setzen sich zurück), Prognosen, Momentanwerte, Erzeugung der Solaranlage, Einspeisung statt Bezug und Zähler einzelner Geräte (Schalter, Steckdose, Wallbox …) stehen eingeklappt darunter. Wählbar bleiben sie, dann mit Warnung.
- **Suche** über Name, Entitäts-ID, Gerät und Hersteller, filtert schon beim Tippen.
- **Gewählter Sensor oben** mit Prüfung: Hinweis, wenn er nicht passt oder in Home Assistant nicht mehr existiert; „Von Hand“ setzt ihn zurück.
- Addons können jetzt Tastatureingaben direkt verarbeiten (Suche ohne Neuzeichnen).

### Behoben
- **Zähler mit Sensor in Wh, MWh oder Litern:** Der tägliche Stand wird jetzt in kWh bzw. m³ umgerechnet, statt 1000-fach falsch gespeichert zu werden.

## [2026.11.4b23] - 2026-11-19

### Behoben
- **Modul 8 (v0.9 Build 8): Ladelimit wurde überfahren, das Auto lud bis 100 %.** Mit „Nur mit erkannter Karte regeln“ hat Strom & Wärme ohne erkannte Karte nichts an der Wallbox verändert. Ist in der go-e-App die Zugangskontrolle aber „Offen“, lädt die go-e auch ohne Karte – dann lief die Ladung ungeregelt bis 100 %, obwohl z. B. 65 % eingestellt waren. Jetzt liest Modul 8 die Zugangskontrolle der go-e mit: Ist sie offen oder lädt das Auto bereits ohne Karte, wird trotzdem geregelt – mit dem Fahrzeug „ohne Karte“ und dessen Ladelimit und Modus. Ein Hinweis im Register „Laden“ erklärt das; damit wirklich nur mit Karte geladen wird, die Zugangskontrolle in der go-e-App auf „Authentifizierung erforderlich“ stellen. Mit Kartenpflicht bleibt alles wie bisher.
- **Modul 8: Nachts geladene Ladungen zeigten 1–2 % Sonne.** Als Sonne zählte bisher der Überschuss am Netz-Sensor – nachts kam der aus dem Hausakku oder aus kleinen Messabweichungen zwischen Netz-Sensor und Wallbox. Jetzt zählt als Sonne höchstens, was die Solaranlage gerade erzeugt (Solar-Sensor aus den Haus-Werten, eine oder zwei Anlagen); ohne Solar-Sensor nach Sonnenuntergang nichts. Strom aus dem Hausakku zählt damit nicht mehr als Sonne.

### Neu
- **Modul 8: Sonnenanteil einer Ladung von Hand ändern** (Ladung bearbeiten → „Sonnenanteil“, mit Knopf „0 %“). Tageswerte und Kosten werden angepasst, die Änderung steht im Verlauf der Ladung – so lassen sich ältere Nachtladungen korrigieren.

## [2026.11.4b22] - 2026-11-18

**Modul 20 · Abrechnungen** (Addon) v0.3 „Übersicht & Prognose“ und v0.5 „Rechnungen“ – Modul 20 ist jetzt Beta.

### Neu
- **Banner mit der einen Antwort:** „+89 € voraussichtlich zurück“ über alle Sparten mit Abschlag, mit Bandbreite; rechts die Abrechnungs-Szene mit einem Ring je Sparte (wie viel die Abschläge decken).
- **Hochrechnung** bis zum Ende des Abrechnungszeitraums (Jahr, Quartal oder Monat): bisher gemessen, der Rest nach Monatsprofil (eigenes Vorjahr, sonst Standardprofil je Sparte), Preiswechsel und Bonus eingerechnet; ohne Ablesungen aus dem eingestellten Jahresverbrauch.
- **Spartenkarten 2.0** mit Deckungsbalken und Ergebnis in Worten, **Jahreskurve** Kosten gegen Abschläge mit Bandbreite (Monat antippen zeigt die Werte).
- **Register „Abschläge“:** Abschlag gegen Kosten je Monat bzw. Quartal, Empfehlung mit Begründung (aufgerundet auf ganze Euro, damit der Zeitraum bei ± 0 € endet), „Abschlag ändern“ ab einem Datum, „Zahlung buchen“ (0 € = ausgefallen, sonst Sonderzahlung); sind alle bezahlt, ein Vorschlag fürs nächste Jahr.
- **Dynamisch oder fest?** Netzbezug je Stunde (Haus-Energiebuch) × Tibber-Stundenpreis der letzten 30 Tage gegen einen festen Vergleichspreis; der eigene Ø Preis fließt in Kosten und Hochrechnung des dynamischen Vertrags.
- **Register „Rechnungen“:** Rechnung mit Beleg (PDF oder Foto, bis 3 MB, lokal unter /config/strom_waerme/belege), Prüfung in fünf Punkten (Verbrauch gegen eigene Messung, Gas-Umrechnung, Preise laut Vertrag, geschätzter Endstand, Abschläge), Brennwert, neuen Abschlag und Zählerstände übernehmen.
- **Register „Fahrtkosten“:** Elektroautos und Verbrenner mit Tanken, Laden zuhause/unterwegs, Kilometerstand und Fixkosten; € je 100 km, Verbrauch (Volltank zu Volltank), Vollkosten je km, Vergleich und Fahrt-Rechner.
- **Register „Vorräte“:** Heizöl, Pellets, Flüssiggas, Brennholz und Betriebsmittel; Bestand mit gleitendem Durchschnittspreis, Wärmepreis je kWh, Reichweite und „bestellen bis“.
- **Mitteilungen** (Einstellungen → Modul 20): Erinnerung am Stichtag mit Link direkt in die Eingabe, Mindestbestand erreicht (auf Wunsch als Eintrag in einer To-do-Liste).
- **Tags & Karten:** neue Aktionen „Zählerstand erfassen“, „Tankbeleg erfassen“ und „Vorrat: 1 entnommen“ (Modul 20).
- Direktlinks mit `?modul=` öffnen jetzt auch Addon-Module, die erst nach dem Kern geladen werden.

### Behoben
- Modul 20: Handy-Ansicht war zu breit, kleine Knöpfe in Listen hatten zu viel Abstand.

## [2026.11.4b21] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 10: „Anpassen“ in der Übersicht, Ereignisse kompakt.

### Neu
- **Anpassen:** Die Übersicht hat jetzt wie die anderen Module den Knopf „Anpassen“. Die Karten Kennzahlen, Abfahrt-Prüfung, Letzte 30 Tage, Ereignisse, Als Nächstes und Melder lassen sich am Griff verschieben und mit dem Auge ausblenden. „Zurücksetzen“ stellt die Standardanordnung wieder her.
- **Ereignisse kompakt:** Jedes Ereignis steht in einer Zeile mit Uhrzeit am Rand (heute nur die Zeit, sonst Datum und Zeit). Sichtbar sind die letzten 6, „Mehr anzeigen“ klappt bis zu 40 in einer scrollbaren Liste auf, „Weniger anzeigen“ räumt wieder auf.

### Behoben
- **Ereignisse zeigen Namen statt Entitäten-IDs:** „Geprüft: Rauchmelder 6“ statt „Geprüft: binary_sensor.rauchmelder_6_rauch“. Neue Einträge speichern den Namen, ältere werden beim Anzeigen umgewandelt.

## [2026.11.4b20] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 9: Durchgänge und Räume ohne eigene Wand im Grundriss.

### Neu
- **Durchgang:** Neues Werkzeug „Durchgang“ neben der Tür. Es öffnet die Wand ohne Türblatt, etwa zwischen Flur und Treppe oder zur Küche. Eine vorhandene Tür lässt sich im Bearbeiten-Feld zwischen „Tür“ und „Durchgang“ umstellen. Für den Fluchtweg ist ein Durchgang eine offene Lücke.
- **Raumrand gestrichelt:** Im Feld „Raum“ macht „Rand nur gestrichelt“ den Raum zur reinen Fläche mit Namen. Die Wände zeichnest du dann nur mit dem Wand-Werkzeug, es gibt keine doppelten Linien mehr. Ein gestrichelter Raum sperrt den Fluchtweg nicht, nur die gezeichneten Wände tun das. „Alle Räume der Etage“ stellt alle Räume der Etage auf einmal um.

## [2026.11.4b19] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 8: Ausgänge im Grundriss selbst markieren.

### Neu
- **Ausgang markieren:** Im Bearbeiten-Feld einer Tür gibt es „Innentür“ und „Außentür“, bei einer Treppe „Kein Ausgang“ und „Ausgang nach unten“. Sobald auf einer Etage etwas markiert ist, zählen nur noch die markierten Ausgänge für den Fluchtweg. Damit gilt im Obergeschoss die Treppe nach unten als Ausgang.
- **Türöffnung spiegeln:** Bei einer Tür gibt es „Öffnung spiegeln (innen/außen)“ und „Angel spiegeln (links/rechts)“. Der Bogen der Öffnung lässt sich so auf jede Seite und jede Angel stellen.
- **Kachel „Fluchtweg“:** zeigt die markierten Ausgänge, zum Beispiel „1 Außentür · 1 Treppe“. Ist nichts markiert, steht dort „kein Ausgang markiert“.

### Geändert
- **Ohne Markierung** gilt wie bisher die Raum-Erkennung. Ein nicht gezeichneter Flur lässt dabei jede Zimmertür wie eine Außentür aussehen. Das Markieren löst das genau.

## [2026.11.4b18] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 7: Test am Melder wird automatisch eingetragen.

### Behoben
- **Wartung:** Modul 11 trägt eine Prüfung jetzt selbst ein, auf zwei Wegen. Erstens, wenn die Test-Entität des Melders (zum Beispiel „Rauchmelder 3 Gerätetest“) ausgelöst wird, auch über „Test auslösen“ in der App oder per Automation. Zweitens, wenn der Melder auf „an“ geht und nach höchstens 2 Minuten wieder auf „aus“, also bei Druck auf den Testknopf am Gerät selbst. Beides wird direkt an der Zustandsänderung erkannt, ein Test zählt nur einmal. Im Jahresband erscheint der Haken, „zuletzt geprüft“ wird aktualisiert, und das Protokoll zeigt „Test erkannt und eingetragen“. Nach dem Update Home Assistant neu starten.

## [2026.11.4b17] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 6: Test am Melder wird erkannt.

### Behoben
- **Wartung:** Drückt man den Testknopf am Melder, wird das Ende des Alarms jetzt sofort erkannt. Dauert der Alarm höchstens 2 Minuten, trägt Modul 11 die Prüfung selbst ein (Haken im Jahresband, „zuletzt geprüft“, Eintrag im Protokoll). Vorher wurde das Ende erst beim nächsten Minutentakt bemerkt, und ein kurzer Test blieb ohne Haken. Nach dem Update Home Assistant neu starten.

## [2026.11.4b16] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 5: Räume im Grundriss sind nicht mehr nur Rechtecke.

### Neu
- **Raumformen:** Im Feld „Raum“ gibt es Kacheln für Rechteck, L-, T-, U-Form und Frei. Eine Form lässt sich danach über Breite und Höhe skalieren und um 90° drehen.
- **Ecken bearbeiten:** Beim gewählten Raum lassen sich alle Ecken ziehen. Ein „+“ auf einer Kante fügt eine Ecke hinzu (bis 16). Tippt man eine Ecke an, stellt man x und y genau ein oder löscht sie (mindestens 3 bleiben).
- **Fluchtweg, Abdeckung und Melder-Zuordnung** nutzen die echte Raumform: Wände folgen den Ecken, ein Melder zählt nur im Raum, wenn er wirklich darin liegt, Türen zum Außenbereich werden korrekt erkannt, und Türen rasten auch an schrägen Kanten ein.

### Behoben
- **Zurück aus einer anderen App:** Die Daten von Modul 11 verschwanden zunächst. Beim Zurückkehren lädt das Modul jetzt sofort neu, behält bis dahin den letzten Stand und versucht es bei einem Verbindungsfehler automatisch noch einmal.

### Geändert
- **Melder-Seite:** Die Liste „Ausgeblendet“ ist entfernt. Melder hinzufügen geht über das Suchfeld „+ Melder (Binärsensor) hinzufügen“.

### Hinweis
- Bestehende Pläne bleiben unverändert, Räume ohne Eckpunkte sind weiter Rechtecke. Die Form wird sauber geprüft gespeichert (Eckpunkte ganzzahlig, 3 bis 16, mit Fläche).

## [2026.11.4b15] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 4: zwei Anzeigefehler auf dem Tablet.

### Behoben
- **Grundriss bearbeiten:** Das Feld eines gewählten Raums, einer Wand oder eines Melders war auseinandergezogen (Name, Breite, Höhe und Raum-Auswahl nebeneinander, Knöpfe am Rand abgeschnitten). Ursache war ein doppelt vergebener Stilname der neuen Auswahl-Seite. Das Feld steht wieder sauber untereinander.
- **Batterie-Verlauf:** Das Wort „heute“ wurde bei vollem Akku oben abgeschnitten, und die Grafik hatte viel leeren Platz. Oben ist jetzt Rand, und die Höchstbreite ist kleiner.

## [2026.11.4b14] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 3: Melder-Seite auf großen Bildschirmen.

### Behoben
- **Batterie-Verlauf zu groß und Schrift verdeckt:** Auf Tablet und Rechner wurde der Verlauf über die volle Breite gezogen, die Beschriftung wuchs mit und überdeckte die Linie. Die Grafik hat jetzt eine feste Höchstbreite. Dabei fiel auf, dass eine neue Stilregel der Melder-Seite die Linienfarbe des Verlaufs überschrieben hatte; auch das ist behoben.
- **Eingebaut am:** Das Datum öffnete das Monatsrad des Geräts, das beim Antippen wieder verschwand. Jetzt steht direkt auf der Seite eine kleine Kalender-Karte: Jahr mit Pfeilen, darunter die zwölf Monate zum Antippen, dazu „Datum entfernen“. Zukünftige Monate sind gesperrt.

## [2026.11.4b13] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** v0.9 Build 2: **neue Menüstruktur ohne Aufklappmenüs und Popups**.

### Geändert
- **Neuer Reiter „Melder“:** Alle Melder nach Etage gruppiert, mit Status, Batterie-Balken und Zeile zum Hinzufügen. Ausgeblendete Melder stehen darunter und lassen sich wieder einblenden.
- **Melder-Seite statt Fenster:** Ein Melder öffnet jetzt eine eigene Seite mit „Zurück“ (Zustandsring, Batterieverlauf, Prüfung, Bearbeiten). Art, Etage, Batterie-Typ, Austausch und Prüfintervall wählst du mit Kacheln und Chips statt Auswahlmenüs.
- **Einstellungen mit Bereichs-Reitern:** Melder, Alarm, Aktionen, Batterie, Prüfung, Meldungen, Abfahrt und Aussehen. Es ist immer nur ein Bereich sichtbar. Das frühere Einstellungs-Fenster entfällt (außer im Modus „Karten wie bisher“).
- **Geräte-Auswahl als Seite:** Aktion, Batterie-Sensor, Test-Knopf, Außentemperatur, Lautsprecher und weitere Auswahlen öffnen eine Seite mit Suche statt eines Aufklappmenüs. Neue Aktionen gelten standardmäßig für jeden Alarm.
- **Grundriss:** Melder und Raum-Verknüpfung im Bearbeiten-Modus nutzen dieselbe Auswahl-Seite bzw. Chips.
- Werte wie Erinnerung, Batterie-Grenze und Frost-Grenze stellst du mit Chips ein.

## [2026.11.4b12] - 2026-11-18

**Modul 11 · Rauch- & Sicherheitsmelder** steigt auf **v0.9** (Vorabversion): Einstellungen und Auswahlmenüs in der neuen Optik.

### Geändert
- **Einstellungsfenster:** Jeder Abschnitt (Welche Melder, Bei Alarm, Batterie und Erreichbarkeit, Prüf-Erinnerung, Benachrichtigung, Senden an) ist jetzt eine Karte mit Icon, wie in den Reitern. „Test senden“ und „Fertig“ bleiben beim Scrollen unten sichtbar.
- **Auswahlmenüs:** Alle Auswahlfelder im Modul (Art, Etage, Batterie-Typ, Austausch nach, Prüfen alle, Melder im Grundriss) haben ein einheitliches Aussehen mit Pfeil, abgerundeten Ecken und türkisem Fokusrand. Auswahl-Chips und Aktions-Karten sind runder.

## [2026.11.4b11] - 2026-11-18

Testversion für **Modul 11 · Rauch- & Sicherheitsmelder** (v0.8, Build 5): **roter Alarm beim Zurückwechseln in die App**.

### Behoben
- **Alarm-Bild blitzt beim App-Wechsel auf:** Direkt nach dem Zurückkehren in die App, noch bevor das Modul seine Melderliste vom Server hatte, las das Panel die Melder selbst aus den Rohdaten und zeigte dabei auch Warndienst-Sensoren („… Warnung 1/2“) als Alarm. Jetzt gibt es in dieser kurzen Phase gar keinen Alarm aus Rohdaten; die Ersatzliste (nur bei Serverfehler) lässt Warndienste und ausgeschlossene Sensoren ebenfalls aus.

## [2026.11.4b10] - 2026-11-18

Testversion für **Modul 11 · Rauch- & Sicherheitsmelder** (v0.8, Build 4): **Warnmeldungen lösen keinen Vollbild-Alarm mehr aus**.

### Behoben
- **Alarm-Bild beim Wechsel zurück in die App:** Beim Zurückkehren aus einer anderen App blitzte kurz der rote Alarm auf („… Warnung 1“, Sicherheitsmelder). Ursache: ein Warndienst-Sensor (z. B. NINA) wurde als Melder behandelt. Warndienste zählen jetzt nie als Melder, auch nicht, wenn sie früher von Hand hinzugefügt wurden. Zusätzlich werden Sensoren, deren Name nach „Warnung“/„Unwetter“ klingt, automatisch ausgelassen.

## [2026.11.4b9] - 2026-11-18

Testversion für **Modul 11 · Rauch- & Sicherheitsmelder** (v0.8, Build 3): **PDF-Knöpfe in der App behoben** und **Grundriss 2.0**.

### Neu
- **Fluchtweg über die Wände des Plans:** Das Modul sucht den kürzesten Weg vom Melder durch Türen zur nächsten Außentür und zeichnet ihn samt Länge in Metern ein (auch im Alarmfenster). Ohne Außentür oder ohne freien Weg gibt es einen Hinweis.
- **Maßstab:** Breite des Plans in Metern einstellbar (10/15/20/30 m); Reichweiten und Wegstrecken stimmen damit.
- **Abdeckung & Plan-Prüfung:** Kacheln zeigen Räume mit/ohne Melder und Melder ohne freien Fluchtweg.
- **Melder-Halos** und Raumtönung nach Zustand, Melderliste neben dem Plan.
- **Bearbeiten:** Rückgängig/Wiederholen, Mehrfachauswahl (gemeinsam verschieben, duplizieren, löschen), Einrasten an Wänden und Türen, Raum-Verknüpfung.

### Behoben
- **Abfahrt-Prüfung:** Die Anwesenheit zeigte „2 von 3 zu Hause“, obwohl niemand da war. Sie zählt jetzt wie Modul 6 (erkannter Standort, nur zählende Personen; bei „Abwesend“/„Urlaub“ alle unterwegs).
- **Modul 11 · Wartung → Nachweis:** „PDF erstellen“, „Als Datei laden“ und „Sicherheitsbericht“ taten in der Home-Assistant-App auf dem Handy nichts, weil dort weder Drucken noch ein Download aus dem Panel möglich ist. Das Prüfprotokoll und der Sicherheitsbericht sind jetzt **echte PDF-Dateien** (A4, Tabelle, Seitenzahl, Unterschriftszeile beim Prüfprotokoll). Auf Handy und Tablet öffnet sich das Teilen-Menü (Dateien, Drucken, Mail, Nachrichten), am Rechner startet ein Download. „Als Datei laden“ liefert weiter die HTML-Seite auf demselben Weg.

## [2026.11.4b8] - 2026-11-18

Testversion für **Modul 11 · Rauch- & Sicherheitsmelder** (v0.8, Build 2): **alle vier Reiter in der neuen Optik**.

### Geändert
- **Modul 11 · Übersicht:** Neue Verteilung ohne Lücke: links Abfahrt-Prüfung und Ereignisse, rechts „Letzte 30 Tage“ und die neue Karte **„Als Nächstes“** (Batterie, Prüfung, Tausch, nach Dringlichkeit). Karten haben ein Symbol-Kästchen im Kopf.
- **Modul 11 · Grundriss:** Drei Kennzahl-Kacheln (Melder der Etage, Abdeckung der Räume, Fluchtweg), Legende der Farben und rechts eine **Melderliste der Etage** mit Status. Antippen zeigt die Details; bei Alarm steht die Alarm-Karte oben.
- **Modul 11 · Wartung:** Vier Kennzahlen oben (nächste Prüfung, Tausch fällig, Batterie bald, Einkauf). Die Lebensdauer steht als **Karten nebeneinander** statt als lange Liste, die Einkaufsliste darunter.
- **Modul 11 · Einstellungen:** Neue **Sprungleiste** (Melder, Alarm & Stufen, Abfahrt, Allgemein, Aussehen). „Alarm & Stufen“ steht jetzt rechts oben unter der Melder-Auswahl, „Aussehen“ am Ende. Schaltet man „Karten wie bisher“ ein, bleibt die alte Anordnung.

## [2026.11.4b7] - 2026-11-18

Testversion für **Modul 11 · Rauch- & Sicherheitsmelder** (v0.8, Beta): **Ausgeschaltete Melder** und **Alarm mit Stufen und „Verstanden“**.

### Neu
- **Modul 11 · Ausgeschaltete Melder:** Ein Melder, den du abgebaut oder abgeschaltet hast, löst keine Warnungen mehr aus (Nicht erreichbar, Batterie, Prüfung, Lebensdauer). Im Detailblatt gibt es den Schalter **Ausgeschaltet** für 7 Tage, 30 Tage oder dauerhaft, der Melder erscheint grau und zählt nicht bei den Kennzahlen. **Löst er trotzdem aus, kommt der Alarm immer.** Wird ein so ausgeschalteter Melder wieder erreichbar, schaltet er sich selbst ein und meldet das einmal.
  - **Frage nach langer Funkstille:** Meldet sich ein Melder 7 Tage nicht (einstellbar 1 bis 60), kommt einmal „Wirkt ausgeschaltet. Ausschalten?“ als Karte oben und als Mitteilung, statt täglich „Nicht erreichbar“. Unter Einstellungen → Alarm & Stufen lässt sich das auf „Selbst ausschalten“ oder „Immer warnen“ (wie bisher) stellen.
- **Modul 11 · Alarm mit Stufen und „Verstanden“:** Wenn niemand reagiert, steigert sich der Alarm. **Der erste Alarm wird nie verzögert.**
  - **Stufe 1 Melden** (sofort): kritische Mitteilung mit Knopf „Verstanden“ direkt in der Mitteilung, eigene Aktionen, Protokoll.
  - **Stufe 2 Haus vorbereiten** (nach 10 s, an): Aktionen mit „Wann: Stufe 2“, zum Beispiel Licht an, Rollläden auf, Lüftung aus.
  - **Stufe 3 Alle informieren** (nach 60 s, aus): Mitteilung an alle und Durchsage über einen Lautsprecher (Sprachdienst wählbar).
  - **Stufe 4 Hilfe holen** (nach 5 Min., aus): Mitteilung an eine Kontaktperson mit Knopf „112 anrufen“, Wiederholung alle 2 Minuten bis „Verstanden“.
  - **Alarm-Ansicht** auf Handy, Tablet-Wand und im Panel: großer Knopf „Verstanden“, die Stufen mit Zeit, **Fehlalarm-Gründe** (Toast, Dampf, Test) und „112 anrufen“. Das Wandtablet wird geweckt.
  - **Fehlalarm-Hilfe:** Löst ein Melder oft aus, steht im Detailblatt ein Tipp (versetzen oder Hitzemelder). Das Modul verzögert nie von selbst.
  - **Fluchtweg:** Im Grundriss zeigt eine grüne Linie vom alarmierenden Melder zur nächsten Tür auf der Etage, mit dem Hinweis „Plan prüfen“.
- **Modul 11 · Behoben:** Warndienste wie NINA oder DWD (Binärsensoren der Klasse „Sicherheit“) wurden als Melder erkannt und lösten einen Alarm auf der Startseite aus. Sie werden jetzt übersprungen. Der Alarm auf der Startseite nennt zudem die echte Melderart statt immer „Rauchmelder“.
- **Modul 11 · Sicherheitsbericht (Sponsor-Extra):** Eine Seite für die letzten 90 Tage mit Kennzahlen, jedem Melder (Zustand, Batterie, Prognose, Prüfung, Fehlalarme) und den Alarmen mit Quittierung, zum Drucken oder als PDF (Wartung → Nachweis).
- **Modul 11 · Sensoren und Ereignis für eigene Automationen** (Gerät „Strom & Wärme · Rauch- & Sicherheitsmelder“): Sicherheit Status (ruhig, hinweis, alarm), Sicherheit Alarme, Melder Batterie (niedrigste), Melder nächste Prüfung. Das Ereignis `fenster_heizung_sicherheit` meldet `art` (alarm, stufe, verstanden, ende, offline), `melder`, `name` und `raum`.

### Geändert
- Aktionen für den Alarm haben das Feld „Wann“ (Sofort oder Stufe 2 bis 4). Bestehende Aktionen laufen weiter sofort.
- Die Wiederholung „Alarm läuft noch“ endet mit „Verstanden“.
- Der Speicher von Modul 11 hat jetzt die Schema-Version 3 (Stufen, Ausgeschaltet, Fehlalarme). Ältere Stände werden ohne Verlust übernommen.
- Neue Tests für Ausgeschaltet, Stufen, „Verstanden“ und die Sensoren. Die Tests von Modul 11 stören die anderen Testdateien nicht mehr.

## [2026.11.4b6] - 2026-11-18

### Neu
- **Modul 17 · Müllabfuhr ist stabil (v1.0, Addon).** Vier Stufen auf einmal:
  - **v0.6 Erinnern:** **Knöpfe in der Meldung** der Home-Assistant-App („Steht draußen“, „Später“, „Wieder drin“), **Erinnerung am Morgen** des Abholtags (nur wenn die Tonne noch nicht draußen steht), **Tonne reinholen** nach der Abholung mit Meldung, Licht mit wählbarer Helligkeit, wechselnder Farbe bei mehreren Tonnen und danach **wieder wie vorher**, große Karte auf dem **Wandtablet**.
  - **v0.8 Haushalt:** **Wer ist dran?** (Personen im Wechsel je Abholung oder Woche, Meldung an die Person, die dran und zu Hause ist, Tauschen mit einem Tipp), **Diesmal nicht** (Leerung auslassen), **Verlauf** je Abholung (wann, wie, wer), **Kosten** wahlweise nur für Tonnen, die draußen standen, Hinweis vor dem **Urlaub** (Modul 1), bei **Sturm** wahlweise erst morgens erinnern (Modul 9), Hitze-Tipp für die Biotonne.
  - **v0.9:** **Jahresübersicht** je Abfallart, **Vorrat Säcke** mit Meldung, **Labs „Automatisch erkennen“** (Sensor an der Tonne oder am Stellplatz), Ereignis `strom_waerme_muell`.
  - **v1.0:** **Echte Entitäten** im Gerät „Strom & Wärme · Müllabfuhr“: nächste Abholung, Tage je Abfallart, Vorrat, Binärsensoren „Tonne rausstellen“ und „Tonne reinholen“ (Entitäts-IDs `…strom_waerme_muell_…` wie bisher).
- **Startseite:** Hinweise für „Reinholen“ (mit „Wieder drin“), Sondertermine, Urlaub und Vorrat.
- **Tags & Karten:** neue Aktion „Tonne ist wieder drin“; Scans landen als „per Tag“ im Verlauf.
- README: Abschnitt „Modul 17 im Detail“.

### Geändert
- Neue Plattform **binary_sensor** für die Integration. Nach dem Update Home Assistant einmal neu starten.

### Behoben
- Modul 17 auf dem Handy: Die 14-Tage-Leiste machte die Seite zu breit, Banner und Knopf wurden abgeschnitten.

## [2026.11.4b5] - 2026-11-17

Testversion für **Modul 11 · Rauch- & Sicherheitsmelder** (v0.7, Beta): Stufe 1 (Technik) und Stufe 2 (Neue Optik) aus dem Konzept. Alarme, Aktionen und Einstellungen arbeiten wie bisher.

### Neu
- **Modul 11 · Neue Optik (v0.7):**
  - **Haus-Szene im Banner:** das Haus im Schnitt mit jedem Melder an seinem Platz (Etage nach deinem Grundriss). Der Zustand steht als Farbe am Melder, bei Alarm mit Rauch und Ringen im Raum.
  - **Fünf Kennzahl-Kacheln** (Alarme, Batterien, Erreichbar, Prüfung, Lebensdauer) statt der Text-Ampel und eine **Zeitleiste der letzten 30 Tage** mit Alarmen, Batterie, Ausfällen und Prüfungen.
  - **Melder-Karten 2.0** ohne Farbbalken und Rahmen: HD-Symbol mit LED, Wort für den Zustand, Batterie-Ring. Ein Tipp öffnet das **Detailblatt** mit Batterie-Verlauf und Prognose, „Geprüft“ und „Batterie getauscht“.
  - **Wartung:** Jahresband mit Prüfungen und Batterietausch je Melder, Batterie-Prognose, Nachweis als Jahresprotokoll.
  - Die große Beta-Box ist eine schmale Zeile, die sich wegtippen lässt und mit einer neuen Version wiederkommt.
  - **Schalter „Karten wie bisher“** unter Einstellungen → Modul 11 bringt die Darstellung von v0.5 zurück.
- **Modul 11 · Batterie-Prognose (v0.6):** Gerade durch den Verlauf seit dem letzten Tausch (ein Sprung nach oben um 20 Punkte gilt als Tausch). Dazu eine **frühe Erinnerung**, wenn die Schwelle „Batterie schwach“ innerhalb des Vorlaufs erreicht wird.

### Geändert
- **Modul 11 · Technik (v0.6):** Fällt ein Melder aus oder kommt zurück, wird sofort geprüft statt beim nächsten Takt (Takt jetzt 60 s). Die Zuordnung Gerät → Batterie und Testknopf wird nur noch bei Änderung im Entitäten-Register neu gelesen. **Grundriss und Hintergrundbild** liegen in einem eigenen Speicher (mit Sicherung, auch in der Sicherung auf den Heim-Server), der Speicher hat eine Schema-Version; beim ersten Start übernimmt Modul 11 den Plan einmalig und legt vorher eine Kopie an. Neue Tests für Modul 11.
## [2026.11.4b4] - 2026-11-17

### Neu
- **Modul 17 · Müllabfuhr v0.5 (Addon, jetzt Beta).** Drei Stufen aus dem Konzept auf einmal:
  - **v0.2 Fundament:** Liste **„Nicht erkannt“** für Kalendertermine ohne Abfallart (zuordnen, als neue Art anlegen oder ignorieren), **„Später erinnern“** übersteht einen Neustart (Dauer 30 Min. bis 3 Std.), **Termine zwischengespeichert** (nach einem Neustart sofort da, Hinweis, wenn der Kalender nicht antwortet), **Abholzeit je Abfallart** statt fest 12 Uhr, Uhrzeit als Stunde/Minute-Felder (kein Absturz in der Mac-App), eigene Tests.
  - **v0.3 Freie Abfallarten:** bis zu **10 Abfallarten** mit Name, Bild, Farbe, Erkennungswörtern, Abholzeit und Erinnerung, **Vorlagen** Glas, Grünschnitt, Sperrmüll, Schadstoffmobil, Weihnachtsbaum oder eigene, **Vorwarnung für Sondertermine** (2, 3, 5 Tage oder 1 Woche vorher), **bis zu drei Kalender**, neue Bilder je Abfallart. Die vier bisherigen Tonnen werden beim Update einmalig übernommen, die alten Einstellungen bleiben zusätzlich gespeichert.
  - **v0.5 Neue Optik:** **Straßen-Szene** als Banner (fällige Tonnen am Bordstein, Müllwagen am Abholtag, Tag und Nacht, „Alle stehen draußen“), **Kacheln 2.0** mit Ring bis zur Abholung, **14-Tage-Leiste**, **Kalender** mit Farbleisten, Blättern und **Jahresansicht**, Leerzustand mit drei Schritten, Schalter **„Optik wie bisher“** und Bewegung Aus / Dezent / Voll.
- **Morgen-Briefing (Sponsor Max):** Der Baustein „Müll“ meldet wieder heute, morgen und Sondertermine.
- **Tags & Karten:** „Tonne ist draußen“ kennt alle Abfallarten aus Modul 17.

### Geändert
- Modul 17 kann ein eigenes Banner mitbringen (für die Straßen-Szene). Ältere Addon-Versionen zeigen weiter das bisherige Banner.

## [2026.11.4b3] - 2026-11-17

### Behoben
- **Modul 9 · Wetterkarte ohne Warnfarben:** Die Karte blieb grün, obwohl der DWD Warnungen hatte. Die Fläche der Landkreise lag über den Warnungen und dem Regenradar und deckte sie zu. Jetzt liegen die Ebenen wie im Beispiel des DWD: Hintergrund, Landkreise, darüber Warnungen bzw. Radar.

## [2026.11.4b2] - 2026-11-17

### Behoben
- **Modul 9 · Wetterkarte flackerte:** Das Kartenbild wurde bei jedem Neuaufbau der Seite (alle paar Sekunden, z. B. bei neuen Sensorwerten) neu angelegt und neu geladen. Jetzt bleibt das Bild stehen und wird nur alle 5 Minuten erneuert; bis der neue Stand geladen ist, bleibt der alte sichtbar.

## [2026.11.4b1] - 2026-11-17

### Neu
- **Modul 9 · Wetter & Warnungen ist stabil (v1.0).**
  - **Wetterkarte des Deutschen Wetterdienstes:** neue Karte im Modul mit **Warnungen** (Warnstufen der Gemeinden, Kreisgrenzen) oder **Regenradar** (Niederschlagsradar, alle 5 Minuten neu) rund um dein Zuhause, das als Punkt eingezeichnet ist. Ausschnitt **Umgebung**, **Region** oder **Deutschland**, Legende mit den Stufenfarben, Stand und Quelle, Link zur Warnkarte auf dwd.de. Das Bild lädt dein Browser direkt bei maps.dwd.de (Web-Mercator, nicht verzerrt). Liegt dein Zuhause außerhalb Deutschlands, gibt es einen Hinweis. Ein- und ausschaltbar mit Standard-Ansicht unter Einstellungen → Modul 9 → Warnungen → Wetterkarte.
  - **Rückblick:** letzte 30 Tage (mit Tagesleiste in Stufenfarben) und laufendes Jahr – Sturm-, Gewitter-, Hagel-, Frost/Glätte- und Hitzetage, Tage mit amtlicher Warnung, ausgelöste Aktionen, stärkste Böe, kältester und wärmster Wert, Regenmenge (mit Regenmesser). Gezählt wird ab dem Update.
  - **Verlauf nach Tagen** gruppiert (Heute, Gestern, Wochentag).
- **Modul 14 · Stromtarif v0.6 – Tarif-Dienst.** Ein neuer Hintergrund-Dienst hält die Strompreise **heute und morgen** als Zeitreihe:
  - **Quellen** in einstellbarer Reihenfolge: **Tibber direkt** (Einstellungen → Integrationen) → Preis-Sensor (Tibber, Nord Pool, EPEX Spot, aWATTar, Octopus, Energi Data Service – Formate und Einheiten werden erkannt) → Festpreis aus den Haus-Werten. Fällt eine Quelle aus, springt die nächste ein.
  - **Viertelstunden** werden gespeichert, Stunden nur zur Anzeige gemittelt; **23- und 25-Stunden-Tage** (Zeitumstellung) stimmen.
  - **Endpreis** für reine Börsenpreise (Aufschläge + MwSt.), optional **zeitvariables Netzentgelt** (§ 14a).
  - Stufen günstig / normal / teuer / negativ nach dem **Tagesschnitt**, bestes Fenster ab jetzt, günstigste Stunden, **Preis-Historie** 400 Tage.
  - **Push statt Abfrage:** neue Preise und eine neue Viertelstunde kommen von selbst ins Dashboard. Der Preisdienst für die anderen Module nutzt die Zeitreihe.
- **Modul 14 · Stromtarif v0.7 – Neue Optik.** Preisband-Banner (Preis jetzt, Stufe, „bis wann“, Band bis zum Ende der bekannten Preise mit Jetzt-Linie, Schnitt und bestem Fenster), Kacheln 2.0 (Jetzt, Nächste Stunde, Bestes Fenster, Morgen, Teuerste Zeit bzw. Negativ), **Heute und morgen** als ein Band mit Umschalter 15 Min./Stunden und Sonne aus Modul 16, günstigste Stunden ab jetzt, Herkunft der Preise, neue Einstellungen (Quelle · Preis & Stufen) und Startseiten-Kachel mit Mini-Band. Die drei Platzhalter entfallen.
- **Modul 14 · Stromtarif v0.8 – Fenster je Gerät und Preisalarm.**
  - **Bestes Fenster je Gerät** für die Geräte aus Modul 4: Laufzeit (Median der letzten Läufe), Energie je Lauf und Verbrauchsverlauf werden gelernt; bewertet wird Preis × Verbrauch, erwartete Sonne zählt mit dem Einspeisepreis. Angezeigt werden Startzeit, Ø Preis und Ersparnis gegenüber „jetzt starten“; je Gerät „fertig bis“ und „frühestens ab“. **Erinnern** meldet sich zur Startzeit. Kühlschrank & Co. sind von Haus aus aus.
  - **Preisalarm:** unter einer Grenze, über einer Grenze, negativer Preis, Preise für morgen da – je Zeitraum höchstens einmal, auf Wunsch 15/30/60 Min. vorher, mit Ruhezeit (Standard 22–7 Uhr) und Test-Knopf. Ohne eigene Auswahl gelten die Meldedienste aus Modul 4. Die letzten Meldungen stehen in der Karte.
  - **Sensoren** (Gerät „Strom & Wärme · Stromtarif“): Strompreis jetzt, Stufe, nächste günstige Zeit, günstigstes Fenster, Ø heute und Ø morgen – dazu das Ereignis `fenster_heizung_tarif` für eigene Automationen.
  - Einstellungen mit drittem Reiter **Fenster & Alarm**.
- **Schneller warnen:** Neue Werte von Wetter-Entität, Windsensor, Regenmesser oder Außentemperatur lösen die Prüfung sofort aus (höchstens alle 15 Sekunden) statt erst nach bis zu einer Minute. Die Minuten-Prüfung bleibt als Rückfall.
- **Änderungsverlauf mit Rückgängig** auch für die Einstellungen von Modul 9 (Einstellungen → Verlauf); das Messwerk zeigt Regenmesser, Aussperrschutz-Kontakte und Vorsorge-Geräte mit „genutzt in Modul 9“.

### Geändert
- Modul 9 speichert nur noch, wenn sich etwas geändert hat (bisher jede Minute) – schont z. B. die SD-Karte.
- Die Liste der amtlichen Warn-Entitäten wird 10 Minuten gemerkt statt jede Minute neu gesucht; nach einer Änderung der Einstellungen sofort neu.
- Der Kasten „Vorabversion“ entfällt, Modul 9 trägt die Stufe **Stabil**.

### Technik
- 3 neue Tests (Rückblick, Speichern nur bei Änderung, schneller warnen), insgesamt 33 für Modul 9.
- 11 neue Tests für Modul 14 (Formate, Einheiten, Zeitumstellung, Endpreis, Netzentgelt, Stufen, beste Fenster, Ersatzquelle, Historie, Gerätefenster mit Kurve und Sonne, Preisalarm mit Vorlauf, Ruhezeit und Erinnerung).

### Korrigiert
- Im Eintrag zu 2026.11.3 stand fälschlich, Modul 14 habe schon Preisdienst, neue Optik, Fenster je Gerät und Preisalarm. Diese Teile kommen erst jetzt mit v0.6 bis v0.8.

## [2026.11.3.1] - 2026-11-17

Kleine Korrektur zu 2026.11.3: Chat und E-Mail wandern in den Kopf, die runden Symbole für Store und Labs entfallen, der E-Mail-Knopf funktioniert auch in der App.

### Geändert
- **Kopf, Chat und E-Mail:** Statt der Leiste unter jeder Seite stehen die Knöpfe 💬 und ✉️ jetzt klein oben im Kopf, neben „Sponsor“. Ein Zähler zeigt neue Chat-Nachrichten.
- **Kopf, Store und Labs:** Die runden Symbole für Store und Labs im Kopf entfallen. Store und Labs bleiben als Tabs in der Modul-Leiste.

### Behoben
- **E-Mail-Knopf:** Der Knopf blieb in der App und in manchen Browsern ohne Wirkung. Er kopiert jetzt die Adresse support@stromwaerme.dev und öffnet zusätzlich das Mail-Programm mit Betreff und Version.

## [2026.11.3] - 2026-11-17

Dritte stabile Version im November: Haus-Szenen in Modul 1, 3 und auf der Startseite, ein komplett neues Modul 8 für das Elektroauto, Modul 3 mit Gaszähler, Modul 19 und Modul 16 stabil, Support-Chat direkt im Dashboard und Freischaltung mit GitHub. Sie enthält alles aus den Testversionen 2026.11.3b1 bis 2026.11.3b42 und die Kontakt-Leiste. README und Bedienungsanleitung sind an diese Version angepasst (Kapitel 23 „Neu in Version 2026.11.3“).

### Neu
- **Startseite, Neue Optik:** Haus-Kopf als Szene, Kacheln 2.0 mit Zustandsfarben und HD-Symbolen, Hinweise-Zentrale mit „Später“, Wetter, Personen und Alarm neu, Tablet-Wandansicht, Bewegung (Aus · Dezent · Voll), Vorlagen und Schnellaktionen.
- **Modul 1 (v1.8):** Raumkarte 2.0 (Bild oben, Zahl in der Mitte, Rest im Menü „⋯“), Haus-Szene im Kopf mit deinen Räumen nach Etagen, Grundriss als Wärmekarte aus dem Baukasten von Modul 11, acht neue Raumbilder (u. a. Carport und Garage), „Warum?“ als Zeitleiste, Präsenzmelder je Raum, Messräume innen oder außen, Luftentfeuchter „Nur mit PV-Überschuss“.
- **Modul 3 (v1.6):** Energie-Szene im Banner, Energiefluss mit HD-Plaketten, Hinweise mit Bild und Aktion, neue Diagramme und Kosten-Treppe, **Gaszähler** mit Karte für Tag, Woche, Monat und Jahr, Abrechnungsjahr, Preisliste mit „gültig ab“ und Abschlag, Einstellungen in Reitern.
- **Modul 8 Elektroauto & Wallbox (v0.9, Vorabversion):** Carport-Szene, Überschuss-Balken mit Start und Stopp in Restzeit, Überschuss-Vorschau, Abfahrt aus dem Kalender je Fahrzeug, Strompreis im Banner, Tablet-Wandansicht, **Ladestatistik** mit Kilometern und Verbrauch, Änderungen je Ladung, Ladungen zusammenführen, mehrere Ladungen auf einmal ändern, Kosten ändern, **Import aus der go-e-App**, Ladenachweis als PDF, andere Wallboxen über Home Assistant.
- **Modul 9 (v0.9) Wetter & Warnungen:** alle DWD-Warnungen mit Stufen, Wetter-Szene als Banner, Zeitleiste, Vorsorge für Akku, Auto, Hitze und Frost.
- **Modul 16 Solar-Prognose (stabil, v1.0):** neue Optik mit Sonnenbogen, korrigierte Prognose, Treffsicherheit und Tipps.
- **Modul 20 Abrechnungen** (Addon, In Entwicklung): erste Stufe, Installation unter Entdecken → Store → Addons.
- **Modul 19 Hausfluss (stabil, v1.1):** Strom-Reiter mit „Woher kam der Strom?“ für Tag, Woche, Monat und Jahr, Haus mit Herkunfts-Ring, Themen, Tablet-Wand, bis zu vier Kacheln links und rechts und zwei unten, hellere Kacheln.
- **Haus-Energiebuch:** zählt alle 20 Sekunden, woher der Strom im ganzen Haus kommt und wohin er geht; Modul 19 und weitere Module nutzen es.
- **Modul 4 Gerätestrom:** Geräte-Menü in den Einstellungen als aufklappbare Karten, 13 neue Gerätetypen mit HD-Bildern.
- **Support-Chat im Dashboard:** wie WhatsApp, mit Bildern, Mitteilung aufs Handy, Anzeige der Abwesenheit. Sponsor Max wird bevorzugt beantwortet.
- **Kontakt-Leiste:** Auf der Startseite und unter jedem Modul stehen die Knöpfe „💬 Chat“ und „✉️ E-Mail“. Die Adresse ist support@stromwaerme.dev (auch für den Sponsor-Schlüssel per Mail).
- **Sponsor:** Freischalten mit GitHub direkt im Panel, Stufen nach Name der GitHub-Stufe, „Auf Max hochstufen“ in „Sponsoren verwalten“.
- **Addons:** installierte Addons erscheinen in den Modulversionen mit Stufe, Version und Update-Link.

### Geändert
- **Updates** gehören zu „Versionen & Updates“ (Einstellungen → System), automatische Sicherungen sind kompakt gruppiert.
- **Modul 3 Gas:** Preise stehen nur in der Preisliste, der Grundpreis lässt sich pro Monat oder pro Jahr eingeben.
- **Modul 19:** hellere Kacheln mit feinem Rand, bis zu 5 Quellen nebeneinander in der Handy-Ansicht, Verbraucher bleiben darunter.
- **Sponsor-Mail:** Der Sponsor-Schlüssel wird an support@stromwaerme.dev geschrieben.

### Behoben
- Modul 8: Eine laufende Ladung ging beim Neustart von Home Assistant verloren, die Ladung zeigte dann zu wenig. Sie bleibt jetzt erhalten, Energie, die in keiner Ladung steht, wird beim Bearbeiten zuerst der Ladung zugerechnet (Tageswerte bleiben), und die Tagesansicht weist darauf hin.
- Modul 8: Ladung startete nach einem Stopp nicht neu, nach einem Phasenwechsel stand eine neue Ladung in der Statistik, nach dem Zurückwechseln in die App standen kurz alle Werte auf 0, ältere Ladungen fehlten nach dem go-e-Import.
- Modul 3 und alle Szenen: Flüsse liefen nur beim Scrollen, der Autarkie-Ring flackerte, Reiter in „Energiequellen“ ließen sich nicht antippen.
- Modul 1: Grundriss aus Modul 11 erschien nicht, Antippen eines Raums brachte einen Fehler auf iPhone und App, Geräte der Integration wurden als Räume gezählt, Entfeuchter zeigte „läuft“ im Standby.
- Modul 4: nach dem Wechsel aus einer anderen App standen kurz alle Werte auf 0.
- Modul 16: Die Prognose war bei mehreren Diensten für dieselben Module zu hoch.
- Sponsor: Nach dem Ausschalten des Entwickler-Zugangs gab es keinen Weg zurück, Beta-Sperre mit Zugang zur Verwaltung.

### Wichtig beim Update
- Nach dem Update Home Assistant neu starten und die Seite neu laden, in der App die App ganz schließen und neu öffnen. Deine Einstellungen bleiben erhalten.
- Das Haus-Energiebuch beginnt beim Update zu zählen; Auswertungen daraus füllen sich mit der Zeit.
- Wer die neue Optik nicht möchte: In den jeweiligen Modulen unter Anpassen → Aussehen auf „wie bisher“ stellen.

## [2026.11.3b42] - 2026-11-15

### Behoben
- **Modul 8 · Statistik: Ladung zeigte nach einem Neustart zu wenig.** Eine laufende Ladung geht beim Neustart von Home Assistant nicht mehr verloren. Vorher blieben die Tageswerte richtig, die Ladung in der Liste zeigte aber nur den Rest nach dem Neustart.
- **Menge einer Ladung ändern:** Energie, die der Tag schon zählt, aber in keiner Ladung steht, wird zuerst dieser Ladung zugerechnet. Die Tageswerte oben bleiben dabei gleich. Erst darüber hinaus ändert sich auch der Tag.
- In der Tagesansicht weist ein Hinweis auf kWh hin, die in keiner Ladung stehen.

## [2026.11.3b41] - 2026-11-15

### Neu
- **Modul 19 · Hausfluss: mehr Plätze.** Links und rechts sind jetzt je **vier** Kacheln möglich (neu: „Links 4“ und „Rechts 4“), unten **zwei** („Unten 1“ und „Unten 2“). Bei vier Seitenreihen sitzt das Haus mittig zwischen der zweiten und dritten Reihe.
- Wer die neuen Plätze nicht nutzt, sieht das Bild wie bisher. Unter „Anordnen“ erscheinen alle zwölf Plätze zum Verschieben.
- **Handy-Ansicht „Fluss“:** bis zu **5 Quellen** nebeneinander (vorher 4), mit etwas kleineren Kreisen. Lange Namen werden mit Trennstrich am Zeilenende umgebrochen. Verbraucher bleiben darunter.

## [2026.11.3b40] - 2026-11-15

### Geändert
- **Modul 3 · Gas: Preise nur noch an einer Stelle.** Arbeits- und Grundpreis stehen ausschließlich in der Preisliste: erste Zeile „Von Anfang an“, danach jede Preisänderung mit „Gültig ab“. Standardwerte und Abrechnungsjahre enthalten nur noch Brennwert, Zustandszahl, MwSt und Abschläge.
- Bisherige Preise je Abrechnungsjahr werden automatisch in die Preisliste übernommen (gültig ab Beginn des jeweiligen Abrechnungsjahrs).
- **Grundpreis pro Monat oder pro Jahr** eingeben – umschaltbar über der Preisliste.

## [2026.11.3b39] - 2026-11-15

### Neu
- **Modul 3 · Gas: Preise mit „gültig ab“.** Arbeits- und Grundpreis stehen jetzt in einer Preisliste mit Datum (z. B. ab 01.07.2025 und ab 01.01.2026) – unabhängig vom Abrechnungsjahr. Jede Stunde bzw. jeder Tag kostet den Preis, der an diesem Tag galt; der Grundpreis wird tageweise am Datum geteilt. Ein leerer Grundpreis bleibt wie zuvor. Vor dem ersten Datum gilt der Standardpreis.
- Die Abrechnungsjahre enthalten nur noch Brennwert, Zustandszahl, MwSt und Abschläge. Bereits eingetragene Jahrespreise gelten weiter und werden als „alt“ angezeigt.
- Jahresansicht und „Seit Abrechnungsbeginn“ rechnen jetzt tageweise, damit ein Preiswechsel mitten im Monat genau getroffen wird. Die Hochrechnung nutzt für künftige Tage den dann gültigen Preis – auch bereits angekündigte.

## [2026.11.3b38] - 2026-11-15

### Behoben
- **Modul 3: Die Reiter Zähler, Gas und Anzeige in „Energiequellen“ ließen sich nicht antippen.** Die Aktion für den Reiterwechsel fehlte.

## [2026.11.3b37] - 2026-11-15

### Neu
- **Modul 3 · Gas: wie auf der Gasrechnung.**
  - **Brennwert und Zustandszahl** getrennt eintragen (z. B. 28,106 × 0,95090), auch je Abrechnungsjahr. Der Faktor wird daraus berechnet; ohne beide Werte gilt wie bisher ein direkt eingetragener Faktor.
  - **Preise ohne MwSt:** Arbeits- und Grundpreis lassen sich netto eingeben, mit MwSt-Satz (auch je Abrechnungsjahr). Angezeigt wird immer mit MwSt.
  - **Abschläge je Abrechnungsjahr** und für **einzelne Monate abweichend** (z. B. 95 € im April, danach 105 €), dazu der **Tag der Abbuchung**. „Seit Abrechnungsbeginn“ zählt nur Abschläge, die schon abgebucht sind, und zeigt die Summe fürs ganze Jahr.
- **Modul 3: Einstellungen in Reitern.** „Energiequellen“ ist jetzt aufgeteilt in **Strom** (Leistung, Batterie, Vorzeichen), **Zähler** (Tagessummen), **Gas** und **Anzeige**; im Reiter steht, wie viele Sensoren gewählt sind. Im Reiter Gas sind die Abrechnungsjahre eingeklappt (das laufende offen) und zeigen zugeklappt ihre Preise. Der Link in der Gas-Karte öffnet direkt den Reiter Gas.

## [2026.11.3b36] - 2026-11-15

### Neu
- **Modul 3 · Gas: Abrechnungsjahr.** Einstellbar, in welchem Monat dein Abrechnungsjahr beginnt (z. B. April). Die Ansicht „Jahr“ der Gas-Karte zeigt dann April bis März.
- **Modul 3 · Gas: Preise je Abrechnungsjahr.** Arbeits- und Grundpreis lassen sich für jedes Abrechnungsjahr eintragen; leere Felder nutzen den Standardpreis. Jede Stunde und jeder Tag wird mit dem Preis des Abrechnungsjahrs gerechnet, in das er fällt – auch wenn ein Zeitraum über den Wechsel geht.
- **Modul 3 · Gas: „Seit Abrechnungsbeginn“.** Verbrauch und Kosten im laufenden Abrechnungsjahr, mit optionalem monatlichem Abschlag: bezahlte Abschläge, Stand heute und – sobald ein Vorjahr da ist – eine Hochrechnung fürs ganze Jahr mit voraussichtlichem Guthaben oder Nachzahlung.

### Behoben
- **Modul 3 · Gas: „Brennwert × Zustandszahl“ war auf 20 kWh/m³ begrenzt.** Für Flüssiggas (gasförmig etwa 25–28 kWh/m³) reichte das nicht. Jetzt sind Werte bis 40 möglich, der Hinweis nennt beide Gasarten.

## [2026.11.3b35] - 2026-11-15

### Neu
- **Modul 3: Gaszähler.** Unter Energiequellen → „Gas (optional)“ wählst du den Zählerstand-Sensor (m³ oder kWh). Modul 3 zeigt dann eine eigene Karte „Gas“ für Tag, Woche, Monat und Jahr:
  - Verbrauch in kWh (bei m³-Zählern zusätzlich in m³), umgerechnet mit Brennwert × Zustandszahl von der Gasrechnung.
  - Kosten aus Arbeitspreis (ct/kWh) und anteiligem Grundpreis (€/Jahr).
  - Vergleich zur Vorperiode, Balken je Stunde, Tag oder Monat, Ø pro Tag und aktueller Zählerstand.
  - Die Karte lässt sich über „Anpassen“ verschieben oder ausblenden. Die Einstellung gilt für alle Nutzer und ist in der Sicherung enthalten.

### Geändert
- **Modul 19: Kacheln heller.** Statt fast schwarzer Flächen haben die Kacheln jetzt einen hellen Glas-Hintergrund mit feinem Rand, durch den das Thema (Sternenhimmel, Nachtglas …) leicht durchscheint. Ausgeschaltete Kacheln sind gut lesbar und die Bilder kräftiger, eingeschaltete leuchten in der Farbe des Geräts. Das helle Design bleibt unverändert.
- **Modul 8: „Aus go-e importieren“ erscheint nur noch, wenn im Store ein go-e Charger verbunden ist.** Ohne Wallbox oder mit einer Wallbox über Home Assistant ist der Link ausgeblendet. Bereits importierte Ladungen bleiben unverändert.

## [2026.11.3b34] - 2026-11-15

### Geändert
- **Modul 4: Geräte-Menü in den Einstellungen neu.** Jedes Gerät ist eine aufklappbare Karte mit HD-Bild (grün hinterlegt, wenn es gerade läuft), Name, Typ, Sensor und aktueller Leistung. Aufgeklappt:
  - **Typ-Wähler mit HD-Bildern** in Gruppen: Waschen & Pflege, Küche, Kühlen, Haus & Klima, Technik & Freizeit, Sonstiges.
  - **Live-Wert** des Sensors mit Hinweis, ob er über der Startschwelle liegt.
  - **Empfohlene Werte** für Startschwelle und Ende je Gerätetyp, mit „Übernehmen“.
  - Neue Geräte öffnen sich gleich mit dem Typ-Wähler.

### Neu
- **13 neue Gerätetypen mit eigenen HD-Bildern:** Küchenmaschine (z. B. Thermomix), Kochstation mit Rührarm (z. B. Cookit), Mikrowelle, Kaffeemaschine, Wasserkocher, Heißluftfritteuse, Gefriergerät, Saugroboter & Sauger, Bügeleisen, Klimagerät, Heizlüfter, E-Bike-Akku, Aquarium. Die Bilder sind eigene, neutrale Zeichnungen ohne Markenzeichen. Am Namen erkennt Modul 4 den Typ automatisch (z. B. „Thermomix TM7“ → Küchenmaschine, „Bosch Cookit“ → Kochstation).

### Behoben
- **Modul 4: Nach dem Wechsel aus einer anderen App standen kurz alle Werte auf 0.** Die Verbindung zu Home Assistant ist in diesem Moment noch nicht wieder da; die fehlgeschlagene Abfrage hat die Geräte durch eine leere Liste ersetzt, und erst 15 s später kam der nächste Versuch. Jetzt bleibt der letzte Stand stehen, Modul 4 lädt sofort nach der Rückkehr bzw. sobald die Verbindung wieder steht neu und versucht es bei einem Fehler nach 3 s erneut. Dasselbe gilt für Modul 19 und das Morgen-Briefing.

## [2026.11.3b33] - 2026-11-14

### Behoben
- **Modul 8: „Gastfahrzeug“ unter „Fahrzeuge & Karten“, obwohl alle Ladungen beim richtigen Fahrzeug stehen.** Beim erneuten go-e-Import kamen fehlende Ladungen mit dem jetzt gewählten Fahrzeug zurück in die Liste, ihre Energie stand in den Tageswerten aber noch beim Fahrzeug vom ersten Import (meist „Gastfahrzeug“). Jetzt gleicht Modul 8 die Fahrzeug-Werte jedes Tages an die Ladungen dieses Tages an – einmal beim Start (repariert vorhandene Daten) und nach jedem Import. Umgebucht wird nur, wenn die Ladungen eines Fahrzeugs mehr Energie zeigen, als der Tag ihm zuschreibt; Tage ohne Ladungen in der Liste bleiben unverändert.

## [2026.11.3b32] - 2026-11-14

### Behoben
- **Modul 8: Nach dem go-e-Import fehlten ältere Ladungen (z. B. März bis Juli) unter „Ladungen“.** Modul 8 hielt nur die letzten 100 Ladungen – beim Import vieler älterer Ladungen fielen die ältesten wieder aus der Liste, ihre Energie stand aber schon in den Tageswerten. Jetzt bleiben bis zu 2000 Ladungen, „Alle anzeigen“ zeigt wirklich alle des Zeitraums.
- **Fehlende Ladungen zurückholen:** Die CSV einfach noch einmal importieren. Ladungen, die schon einmal übernommen wurden, aber aus der Liste gefallen sind, erscheinen als „zurück in die Liste“ und werden eingetragen, **ohne** die Tageswerte doppelt zu zählen. Ab jetzt merkt sich Modul 8 jede importierte go-e-Ladung, damit nichts doppelt zählt.

### Neu
- **Modul 8: Kosten einer Ladung ändern.** Beim Bearbeiten einer Ladung die Kachel „Kosten“ antippen und den Betrag in € eintragen – z. B. was wirklich bezahlt wurde, 0 € für kostenloses Laden beim Arbeitgeber oder ein Betrag auch bei 100 % Sonne. Tages- und Fahrzeugkosten werden mitgeführt, die Änderung steht im Änderungsverlauf, in der Liste erscheint „Kosten geändert“. Ändert man danach die Menge, bleiben die gesetzten Kosten.
- **Modul 8: Mehrere Ladungen auf einmal.** Unter „Ladungen“ → „Auswählen“: Ladungen antippen (oder „Alle im Zeitraum“) und dann **löschen** oder **einem Fahrzeug zuordnen**. Tageswerte und „Fahrzeuge & Karten“ werden mitgeführt.
- **Modul 8: Alle gespeicherten Ladungen löschen** (unten in „Ladungen“): entweder nur die Liste leeren (Tageswerte, Summen und km bleiben) oder alles zur geladenen Energie löschen – für einen sauberen Neustart vor einem neuen go-e-Import (km und Temperaturen bleiben). Mit Rückfrage.
- **Modul 8: „Fahrzeug ändern“ je Karte** unter „Fahrzeuge & Karten“ → „Je Karte“: alle Ladungen der Karte im Zeitraum auf einmal umbuchen – z. B. „Sandra“ von „Gastfahrzeug“ auf „BYD“.
- **go-e-Import: Karten ohne Fahrzeug.** Sind Karten keinem Fahrzeug zugeordnet (sonst landen ihre Ladungen beim „Gastfahrzeug“), zeigt die Vorschau sie oben an – Fahrzeug je Karte direkt wählen.
- Gelöschte importierte Ladungen werden aus dem Import-Gedächtnis entfernt und lassen sich später wieder importieren.

## [2026.11.3b31] - 2026-11-14

### Neu
- **Modul 8: Ladungen aus go-e importieren.** In der Ladestatistik unter „Ladungen“ → „Aus go-e importieren“ die CSV aus der go-e-App wählen (Laden → Einzelheiten → Energie pro Benutzer → Download CSV).
  - **Vorschau vor dem Übernehmen:** je Ladung „Neu“, „schon da“ oder „Menge anders“, mit Karte → Fahrzeug (Zuordnung wie in Modul 8 eingestellt).
  - **Keine doppelten Ladungen:** Ladungen, die Modul 8 schon kennt (gleicher Start ±20 Minuten oder innerhalb der Ladung), werden erkannt. Weicht die Menge ab, kann sie auf Wunsch an den Zähler von go-e angeglichen werden – steht im Änderungsverlauf der Ladung.
  - **Sonne geschätzt:** Die CSV kennt den Sonnenanteil nicht. Er wird aus der Herkunft des Hausstroms in den Stunden der Ladung geschätzt (Haus-Energiebuch, sonst Statistik der Energiequellen), Ladung ab Start über die „Ladezeit“. In der Liste steht „≈ … % Sonne“ und das Schild „go-e“.
  - **Kosten mit den damaligen Preisen:** je Stunde der Ladung nur für den Netzanteil – aus dem Vertrag (Modul 20), von Tibber (vergangene Stundenpreise über die Tibber-Schnittstelle), aus der Langzeitstatistik des Preis-Sensors oder der Festpreis. Fehlt alles, der heutige Preis. Die Vorschau zeigt je Ladung Kosten, mittleren Preis und Quelle; die Quelle steht auch im Änderungsverlauf. Neue Ladungen zählen am Starttag.
  - Die Datei wird nur im Browser gelesen; die Spalte „Link“ (enthält einen Zugang zu go-e) wird verworfen.

## [2026.11.3b30] - 2026-11-14

### Neu
- **Haus-Energiebuch für weitere Module.** Was das Energiebuch vollständig gezählt hat (alle 20 Sekunden), nutzen jetzt auch:
  - **Modul 3 (Energie-Übersicht):** Tag, Woche, Monat und Jahr – Solar, zweite Anlage, Bezug, Einspeisung und Akku je Stunde/Tag/Monat aus dem Energiebuch, davor wie bisher aus der Langzeitstatistik. Ein Hinweis zeigt, woher die Zahlen kommen. Auch der Vergleich mit der Vorperiode nutzt es.
  - **Morgen-Briefing (Sponsor Max):** neuer Baustein „🏠 Gestern im Haus“ – Verbrauch, Solaranteil, Autarkie und Einspeisung von gestern. Der Abend-Rückblick nennt dasselbe für heute, zusammen mit dem Gesparten aus Modul 4. Bestehende Briefings: Baustein einmal einschalten.
  - **Monatsbericht:** Solar und Autarkie aus dem Energiebuch, wenn es den ganzen Monat gezählt hat.
  - **Jahres-Poster:** neue Felder „Solar erzeugt“ und „Autarkie“ (mit „seit …“, solange das Energiebuch noch nicht das ganze Jahr kennt).
- Energiebuch zählt jetzt auch die zweite Anlage (z. B. Balkonkraftwerk) getrennt mit.

## [2026.11.3b29] - 2026-11-14

### Neu
- **Haus-Energiebuch.** Die Integration zählt jetzt selbst alle 20 Sekunden mit, woher der Strom im ganzen Haus kommt und wohin er geht: Solar direkt, Akku entladen, Netzbezug, Einspeisung, Akku geladen, PV-Erzeugung sowie Solar → Akku, Solar → Netz und Netz → Akku. Grundlage sind die Sensoren unter Einstellungen → Haus → Energiequellen (Solar, zweite Anlage, Netz mit Vorzeichen, Akku). Gespeichert werden Stundenwerte für 62 Tage und Tageswerte für 800 Tage, mit automatischer Sicherung wie alle Speicher.
- **Modul 19, Strom-Reiter nutzt das Energiebuch:** Säulen, Summen, „Woher kam der Strom?“ und Kosten kommen für jede Stunde bzw. jeden Tag aus dem Energiebuch, sobald es für den ganzen Abschnitt Werte hat. Davor wird wie unten beschrieben aus der Statistik gerechnet. Unter den Säulen steht, woher die Zahlen kommen.

### Behoben
- **Modul 19, Strom-Reiter: Tagsüber stand fast nur „Solar“, obwohl auch Akku und Netz gebraucht wurden.** Gerechnet wurde mit Stundenmitteln – innerhalb einer Stunde glichen sich kurze Spitzen (Auto lädt über der PV-Leistung → Akku/Netz) und Überschuss (danach Einspeisung) gegenseitig aus. Jetzt:
  - **Tag und Woche in 5-Minuten-Schritten**, solange Home Assistant die 5-Minuten-Statistik noch hat (etwa die letzten 10 Tage). Ältere Zeiträume, Monat und Jahr weiter mit Stundenmitteln; unter den Säulen steht, wie gerechnet wurde.
  - **Getrennte Sensoren für Bezug und Einspeisung** (Netz-Kachel mit zwei Leistungen) werden nicht mehr miteinander verrechnet, sondern beide Richtungen einzeln gezählt.
  - Gilt für Säulen, Summen, „Woher kam der Strom?“, Kosten und die eigene Rechnung der Verbraucher.

## [2026.11.3b28] - 2026-11-14

### Neu
- **Support-Chat: Bilder.** Mit dem Bild-Knopf ein Foto oder Bildschirmfoto anhängen (wird im Browser auf höchstens 1280 px verkleinert, Vorschau vor dem Senden). In Telegram kommt es als Foto an; antwortet der Entwickler mit einem Bild, erscheint es im Chat. Antippen vergrößert. Gespeichert werden die letzten 40 Bilder.
- **Support-Chat: Mitteilung aufs Handy.** Über die Glocke im Chat: „Meldung in Home Assistant“ ein/aus und „Mitteilung aufs Handy“ über die Home-Assistant-App (Gerät wählen, Test-Mitteilung). Antippen der Mitteilung öffnet direkt den Chat.
- **Support-Chat: Abwesenheit.** Schreibt der Entwickler in Telegram `/weg bis Montag`, steht oben im Chat „Gerade abwesend: bis Montag – deine Nachricht kommt trotzdem an“. `/da` schaltet es aus.
- **Telegram: `/offen`.** Listet alle noch nicht beantworteten Unterhaltungen – Sponsor Max zuerst, dann Sponsoren, dann Nutzer, jeweils mit Wartezeit. Auf jede dieser Nachrichten kann direkt geantwortet werden. `/hilfe` zeigt alle Befehle; nach erneutem Aufruf von `/setup` erscheinen sie auch im Befehls-Menü des Bots.
- Neue `support-worker/worker.js` – muss bei Cloudflare unter „Edit code“ ersetzt werden.

### Geändert
- **Modul 19, Strom-Reiter: „Verbraucher mit Solar-Anteil“ genauer und klarer.**
  - Jede Zeile zeigt jetzt „13 kWh verbraucht · davon 13 kWh Solar · 100 %“ – vorher war nicht zu erkennen, dass die Zahl der ganze Verbrauch des Geräts ist und nicht nur der Solaranteil.
  - **kWh-Zähler bevorzugt:** Hängt an der Kachel ein Energiezähler (Wh/kWh, state_class total/total_increasing) als Wert-Entität, rechnet Modul 19 mit dessen Zuwachs je Stunde statt mit dem Leistungssensor. Ein Schildchen zeigt „Zähler“ oder „aus Leistung“.
  - **Verbunden mit Modul 4 und Modul 8:** Ist ein Verbraucher in Modul 4 (Gerätestrom) oder die Wallbox in Modul 8 eingerichtet, kommen die Werte direkt von dort – Modul 4 rechnet alle 20 Sekunden und teilt in Solar, Akku und Netz, Modul 8 nimmt die Ladestatistik inkl. Korrekturen. Der Balken zeigt dann drei Farben, rechts „Solar · Akku · Netz“ in kWh. Zuordnung automatisch über denselben Sensor (Wallbox auch am Namen oder Auto-Bild), von Hand unter Kachel bearbeiten → „Werte im Strom-Reiter“. Das Schildchen „Modul 4 ›“ bzw. „Modul 8 ›“ öffnet das Modul. Für Zeiträume vor der Einrichtung dort rechnet Modul 19 selbst.
  - **Laufende Stunde:** Bisher fehlte bei „Heute“ immer die aktuelle Stunde (Home Assistant legt die Langzeitstatistik erst nach Stundenende an). Jetzt wird sie aus der 5-Minuten-Statistik dazugerechnet – auch bei Säulen, Summen und Kosten. Aktualisiert wird alle 2 Minuten.

## [2026.11.3b27] - 2026-11-14

### Neu
- **Support-Chat ist eingerichtet.** Die Adresse des Support-Vermittlers steht jetzt fest in der Integration – der Chat funktioniert damit bei allen (Sponsor Max bevorzugt). Der Hinweis „wird gerade eingerichtet“ entfällt.

## [2026.11.3b26] - 2026-11-14

### Neu
- **Support-Chat – wie WhatsApp, direkt im Dashboard, für alle.** Im Sponsor-Bereich bzw. in der Sponsor-Lounge gibt es die Karte „Support-Chat“, in der Lounge zusätzlich oben den Knopf „Support“.
  - Chatfenster mit Sprechblasen, Uhrzeit, Tagestrennern und Haken (✓ gesendet, ✓✓ gelesen), Vorschlägen für die erste Nachricht und „Erneut senden“, falls eine Nachricht nicht rausging. Enter sendet am Rechner, Umschalt+Enter macht eine neue Zeile.
  - **Sponsor Max ist „★ Bevorzugt“:** Max-Nachrichten kommen beim Entwickler mit eigener Kennzeichnung an und zuerst dran. Sponsoren sind mit ♥ markiert, alle anderen als „Nutzer“.
  - **Diagnose anhängen (📎):** Version, Home-Assistant-Version, eingeschaltete Module und die letzten Fehlermeldungen von Strom & Wärme. Vor dem Senden lässt sich genau ansehen, was mitgeht.
  - **Datenschutz-Hinweis** vor der ersten Nachricht: Die Nachrichten laufen über einen kleinen Vermittler (Cloudflare) an Telegram. Mit dem Papierkorb wird der Verlauf hier und beim Vermittler gelöscht.
  - Neue Antworten: Zähler an der Karte, Punkt am Sponsor-Knopf im Kopf und eine Meldung in Home Assistant. Bei offenem Chat kommen Antworten nach etwa 20 Sekunden, sonst prüft die Integration alle 15 Minuten.
- **Support-Vermittler** im Ordner `support-worker/` (Cloudflare Worker mit Anleitung, bebildert in `docs/Anleitung_Support-Chat.pdf`): erkennt bei jeder Nachricht Sponsor und Sponsor Max (Schlüssel inkl. Sperrliste oder GitHub), begrenzt die Menge (Sponsoren 30 pro Stunde, ohne Sponsoring 10 pro Stunde und 30 pro Tag) und gibt Antworten aus Telegram weiter. Unter „Sponsoren verwalten“ lässt sich eine Test-Adresse eintragen, die nur beim Entwickler gilt. Bis die feste Adresse in der Integration steht, zeigt der Chat „wird gerade eingerichtet“.

## [2026.11.3b25] - 2026-11-14

### Neu
- **Sponsoren verwalten: „Auf Max hochstufen“.** Bestehende Sponsoren lassen sich jetzt direkt am Eintrag für 3 Monate auf Sponsor Max hochstufen – über „⋯“ am Sponsor → „Auf Max hochstufen“.
  - Vorher zeigt eine Zeitleiste, was passiert: ★ Max ab heute für 3 Monate, danach automatisch wieder ♥ Sponsor bis zum bisherigen Ende. Das Sponsor-Jahr wird nie kürzer; läuft es vor dem Ende von Max ab, rückt es auf das Ende von Max.
  - Der Eintrag bleibt derselbe (keine doppelten Sponsoren in der Liste) und bekommt einen neuen Schlüssel. „Nachricht kopieren“ legt einen passenden Text zur Hochstufung in die Zwischenablage. Bis der neue Schlüssel eingelöst ist, gilt der alte weiter als Sponsor.
  - In der Liste steht bei Max-Sponsoren jetzt auch „danach Sponsor bis …“ und „hochgestuft am …“.

### Geändert
- **Sponsoren verwalten: Max vorbei, Sponsor-Jahr läuft noch.** Solche Einträge erschienen bisher als „Abgelaufen“, obwohl der Schlüssel noch als Sponsor gilt. Jetzt zeigen sie „Aktiv“ mit „gültig bis“ zum Ende des Sponsor-Jahres und „Max endete am …“; sie zählen nicht mehr bei „★ Max“. „Verlängern“ verlängert dann das Sponsor-Jahr (nicht Max), und sie lassen sich erneut auf Max hochstufen. Auch die Meldung „Sponsor-Schlüssel laufen bald ab“ nennt hier die richtige Stufe und das richtige Datum.

## [2026.11.3b24] - 2026-11-14

### Behoben
- **Modul 8: Nach dem Zurückwechseln in die Home-Assistant-App waren „Laden“ und „Statistik“ eine Weile leer (0 kWh, keine Werte).** Beim Zurückkommen verbindet sich die App neu; die erste Abfrage scheiterte und ersetzte die Werte durch einen leeren Stand – die Statistik fragte erst nach 30 Sekunden wieder. Jetzt bleibt der letzte Stand stehen, Modul 8 fragt sofort beim Zurückkommen und bei einem Fehlschlag nach 1,5 Sekunden erneut; „keine Antwort“ erscheint erst nach drei Fehlversuchen. Baut die App die Seite ganz neu auf, zeigt Modul 8 sofort den letzten Stand und bleibt im zuletzt gewählten Register.

### Geändert
- **Modul 8 (v0.9 Build 6): Carport-Szene näher an der Wirklichkeit.**
  - Der Sonnenstrom fliegt nicht mehr als Bogen durch die Luft: Er läuft im **Kabelkanal am Carport-Träger** zu einem **Wechselrichter an der Hauswand** und von dort in die Wallbox. Der Wechselrichter zeigt mit grüner Lampe, wenn Sonne fließt.
  - Lädt das Auto (auch) mit Netzstrom, kommt der Strom sichtbar **aus dem Haus** in die Wallbox (orange). Bei gemischtem Laden laufen beide Wege.
  - **Ladekabel und Stecker:** Das Kabel liegt jetzt **vor** dem Auto, führt hinter dem Hinterrad vom Boden nach oben und endet in einem **Typ-2-Stecker** in der geöffneten Ladeklappe (Griff leuchtet beim Laden). Vorher verschwand es hinter der Karosserie, der Stecker saß als Klotz auf dem Radlauf.
- **Modul 8: „Heute“ übersichtlicher.** Statt eines ganzen Tages (0–24 Uhr) mit vielen schmalen Streifen:
  - Kennzahlen oben: geladen, Sonnenanteil, Kosten und – falls vorhanden – geplante kWh.
  - Die Zeitleiste zeigt nur den Ausschnitt um die Ladungen und jetzt (mindestens 6 Stunden), mit Stundenlinien und „jetzt“-Marke.
  - Ladungen als beschriftete Balken (kWh und Sonnenanteil, Sonne/Netz als Anteil im Balken), geplante Fenster in einer eigenen Zeile.
  - Darunter eine kurze Liste der Ladungen mit Uhrzeit, Dauer, kWh, Sonne und Kosten. Teile einer Ladung, die vor b23 getrennt gezählt wurden, erscheinen hier als eine.

## [2026.11.3b23] - 2026-11-14

### Behoben
- **Modul 8 (v0.9 Build 5): Nach einem Phasenwechsel stand in der Ladestatistik eine neue Ladung.** Eine Ladung wurde nach 3 Minuten ohne Strom abgeschlossen – nach dem Umschalten der Phasen pausiert das Auto aber oft länger, ebenso bei Wolken im Modus „Sonne“ oder wenn der Ladeplan wartet. Jetzt reicht eine Ladung vom ersten Strom **bis zum Abstecken**; Pausen dazwischen gehören dazu. Meldet eine Wallbox über Home Assistant keinen Stecker oder Status, gilt eine Pause bis 10 Minuten als dieselbe Ladung. Auch das Ereignis „Ladung beendet“ kommt jetzt erst beim Abstecken.
- **Modul 8: Der Ladenachweis wurde als .html gespeichert statt als PDF.** Bisher öffnete „Drucken / als PDF sichern“ ein Fenster zum Drucken; in den Apps von Home Assistant (iPhone, iPad, Mac) geht das nicht, dann kam eine HTML-Datei. Jetzt erstellt Modul 8 selbst eine echte **PDF-Datei** (A4, Tabelle mit Kopf auf jeder Seite, Summe, Hinweis auf geänderte Mengen, Seitenzahlen) und speichert sie direkt – Knopf „Als PDF speichern“.

### Neu
- **Getrennte Ladungen zusammenführen:** Beim Bearbeiten einer Ladung erscheint „Gehört zur Ladung davor?“, wenn direkt davor (höchstens 12 Stunden) eine Ladung desselben Fahrzeugs liegt. „Zusammenführen“ vereint beide zu einer Ladung – kWh, Sonne, Kosten, Dauer, Karte und Notiz; die Tageswerte bleiben unverändert. Steht im Änderungsverlauf der Ladung.

## [2026.11.3b22] - 2026-11-14

### Neu
- **Modul 8 · Elektroauto & Wallbox (v0.9 Build 4): Überschuss-Balken** im Register „Laden“ unter dem Ladeband.
  - Der Balken reicht von 0 bis zur eingestellten Höchstleistung (z. B. 16 A × 3 Phasen = 11,0 kW) und zeigt die Bereiche „zu wenig“, „1 Phase · 6–16 A“ und „3 Phasen · 6–16 A“ – passend zu Ladestrom, Phasen und Startschwelle, die gerade gelten (auch je Fahrzeug und bei Wallboxen ohne Phasenumschaltung).
  - Türkis ist der genaue Überschuss, ein Strich die Ladeleistung jetzt. Lädt das Auto mit mehr, als die Sonne liefert, ist der Netz-Anteil orange gestreift, mit Kosten pro Stunde.
  - Darunter: wofür der Überschuss reicht („14 A · 1 Phase“) und was bis zur nächsten Stufe fehlt („noch 0,90 kW bis 3 Phasen“, „fehlt 0,55 kW bis zum Start“).
- **Start und Stopp sichtbar:** Wartet die Regelung, ob der Überschuss bleibt, steht im Balken „Startet in ca. 40 s“; reicht er nicht mehr, „Stoppt in ca. 2:10 Min.“ – jeweils mit Fortschrittsanzeige. Ohne genug Überschuss: „Wartet auf Sonne. Start ab 1,4 kW“.
- **Überschuss-Vorschau** unter dem Balken: erwarteter Überschuss für den Rest des Tages aus der PV-Prognose (Modul 16 oder Forecast.Solar, minus Grundverbrauch), je Stunde eingefärbt nach „zu wenig“, „1 Phase“, „3 Phasen“ – mit Satz wie „Ab ca. 13:00 für 3 Phasen. Bis ca. 18:00 reicht es.“
- **Abfahrt aus dem Kalender je Fahrzeug** (Planung → Abfahrtszeit pro Fahrzeug): Kalender wählen, optional ein Stichwort im Titel (z. B. „Auto“), wie lange vor Terminbeginn losgefahren wird, Ziel-Ladestand und Mindestdauer des Termins. Steht in den nächsten 36 Stunden ein passender Termin an, plant Modul 8 die Ladung bis zur Abfahrt – auch ohne eigene Abfahrt und auch, wenn die Planung sonst aus ist. Kommt die normale Abfahrt früher, gilt sie zuerst. Im Ladeplan steht, welcher Termin gerade zählt; „Warum gerade so?“ nennt ihn. Ganztägige Termine zählen nicht.
  - Das Lab **„Ladeziel nach Kalender“ ist damit fest eingebaut** und aus den Labs verschwunden. War es an, werden Kalender, Ziel bei langem Termin und Mindestdauer einmalig an alle Fahrzeuge übernommen.
- **Tablet-Wandansicht „Laden“:** Im Tablet-Modus zeigt Modul 8 Carport-Banner mit Strompreis, Ladeband, Überschuss-Balken mit Vorschau und große Knöpfe für Modus (Aus, Sonne, Sonne + Netz, Voll) und Schnellstart (1 Stunde voll, Bis zum Ziel, Heute nur Sonne, Stopp). „Alle Details“ öffnet die normale Seite, „Zur Wandansicht“ führt zurück. Hochkant untereinander, quer nebeneinander.
- **Kilometer & Verbrauch in der Statistik** (Tag/Woche/Monat/Jahr wie bisher):
  - Kacheln: gefahrene km mit Vergleich, echter Verbrauch in kWh/100 km (geladen, mit Ladeverlusten), **Sonnen-Kilometer** (Strecke mit eigener Sonne), Ø km pro Tag mit dem stärksten Tag.
  - Kilometer je Tag bzw. je Monat als Balken, gefärbt nach Sonne und Netz der Ladungen in diesem Abschnitt; Antippen öffnet den Tag oder Monat.
  - **Verbrauch nach Außentemperatur** (letzte 12 Monate, vier Bereiche) mit „1 kWh ≈ … km“, „1 % Akku ≈ … km“ und dem Mehrverbrauch bei Kälte. Die Außentemperatur wird ab jetzt je Tag mitgeschrieben.
  - **Jahreskilometer** mit Hochrechnung und Vorjahr; je Fahrzeug optional eine Grenze (z. B. Leasing) und der Monat, in dem das Jahr beginnt – mit „auf Kurs“, „knapp“ oder „zu viel“ und den km pro Woche, die noch bleiben.
  - **Kilometerstand von Hand** für Fahrzeuge ohne Sensor: Die Strecke seit dem letzten Eintrag wird gleichmäßig auf die Tage dazwischen verteilt.
  - „Fahrzeuge & Karten“ zeigt zusätzlich km und kWh/100 km je Fahrzeug.
- **Strompreis als Chip im Banner von Modul 8**, z. B. „27,4 ct/kWh · normal“. Farbe nach Stufe (Tibber: im Vergleich zum Tagesdurchschnitt; „günstig laden“, wenn die eigene Preisgrenze greift). Ohne dynamischen Preis der Festpreis aus Vertrag oder Haus-Werten.

## [2026.11.3b21] - 2026-11-14

### Behoben
- **Modul 3 (v1.6 Build 4): Der Autarkie-Ring im Banner flackerte von links nach rechts** (seit b20, vor allem auf dem iPad quer). Die Breite der Haus-Szene wurde laufend nachgemessen; der Ring rückte dadurch, der Text brach anders um, das Banner wurde höher, die Szene breiter – und der Ring sprang zurück. Gemessen wird jetzt wieder nur beim Neuaufbau, das Drehen des iPads baut das Layout trotzdem neu auf.

## [2026.11.3b20] - 2026-11-14

### Neu
- **Modul 20 · Abrechnungen (Addon, v0.1 Build 1, In Entwicklung):** erste Stufe „Grundgerüst“ aus dem Konzept. Installieren unter Entdecken → Store → Addons.
  - **Verträge** für Strom, Gas, Wasser & Abwasser und Einspeisung: Anbieter, Laufzeit, Kündigungsfrist, Preisgarantie, Bonus, Abschlag. Vorlagen (Fixpreis, Tibber dynamisch, Grundversorgung, Gas, Gemeinde Wasser, EEG) füllen nur die Felder vor.
  - **Preisperioden** mit „gültig ab“: Arbeitspreis, Grundpreis, Messstelle, CO₂-Anteil, Umsatzsteuer, Eingabe brutto oder netto. Preisverlauf mit Änderung in Prozent; angekündigte Erhöhungen mit Hinweis auf das Sonderkündigungsrecht.
  - **Wasser-Gebühren:** Frischwasser, Abwasser, Niederschlagswasser nach Fläche, Zählergebühr; ein Gartenzähler zählt ohne Abwasser.
  - **Gas:** Umrechnung m³ → kWh mit Brennwert und Zustandszahl. **Effektiver Preis** inklusive Grundpreis beim eigenen Jahresverbrauch.
  - **Zähler & Ablesungen:** Rollenzählwerk, Stand von Hand erfassen mit Prüfung gegen den Verlauf (kleiner als der letzte Stand, Ziffern vertauscht, ungewöhnlich hoher Verbrauch, Zählerüberlauf), Zähler tauschen. Zähler mit Sensor speichern täglich um 0 Uhr einen Stand. Ablesen dürfen alle Nutzer, ändern nur Administratoren.
  - **Übersicht:** je Sparte Preis, Verbrauch und Kosten im laufenden Abrechnungsjahr (tagesgenau über Preiswechsel), „Als Nächstes“ mit Kündigungsfristen, Preisgarantie-Ende, Preisänderungen und Eichfristen.
  - **Preisdienst im Kern:** eine Stelle für den Preis je Sparte – erst Modul 20, dann Tibber, dann Haus-Werte. Der feste Strompreis und die Einspeisevergütung aus dem Vertrag werden in die Haus-Werte gespiegelt (abschaltbar, der Stand davor kommt zurück); dort steht „Verwaltet in Modul 20“.
  - Zähler-Sensoren erscheinen im Messwerk; eigener Speicher mit automatischer Sicherung. Noch nicht enthalten: Hochrechnung und Abschlagsplan (v0.3), Rechnungen, Fahrtkosten, Vorräte (v0.5).

### Behoben
- **Modul 8 (v0.9 Build 3): Laden startete nach einem Stopp nicht wieder.** Die go-e meldet „fertig“ auch dann, wenn die Regelung selbst gestoppt hat (zu wenig Sonne, „Hausbatterie zuerst“). Das wurde als „Auto ist voll“ gewertet – danach blieb es bei „Das Auto meldet fertig geladen“, trotz Überschuss. Jetzt gilt „fertig“ nur, wenn das Auto bei freigegebenem Laden von selbst aufgehört hat **und** der Ladestand am Ziel ist (oder unbekannt). Sonst wird weiter geregelt, bis das eingestellte Limit erreicht ist. Hört das Auto unter dem Ziel von selbst auf, bleibt das Laden freigegeben und der Grund steht in „Warum gerade so?“.
- **Modul 8:** Das Etikett „Ziel 100 %“ über dem Ladeband ragte rechts aus der Karte.
- **Modul 3 (v1.6 Build 3) und alle Szenen: Flüsse blieben stehen und liefen nur beim Scrollen weiter.** Bei jedem neuen Wert aus Home Assistant wird die Seite neu aufgebaut; dabei begann die Bewegung jedes Mal von vorn (auf dem iPad hielt sie sogar an). Bei häufigen Werten sah das wie Stillstand aus – beim Scrollen pausiert der Neuaufbau, deshalb liefen sie dann. Jetzt wird der Stand jeder Bewegung über den Neuaufbau gerettet; Flüsse, Wolken und Lichter laufen gleichmäßig durch. Zusätzlich prüft das Dashboard jede Sekunde, ob ein angehaltenes Bild eigentlich sichtbar ist.
- **Drehen des iPads oder Ändern der Fensterbreite** baute das Layout nicht mehr neu auf (zwei Teile teilten sich denselben Größen-Beobachter).

## [2026.11.3b19] - 2026-11-13

### Behoben
- **Modul 1 · Haus-Szene:** Antippen eines Raums brachte auf dem iPhone und in der App den Fehler „hsgo: CSS.escape is not a function“. Der Raum wird jetzt wieder angesprungen und kurz hervorgehoben.
- **Modul 1:** Die Geräte „Strom & Wärme · Wetter & Warnungen“ und „Strom & Wärme · Elektroauto & Wallbox“ wurden als Räume gezählt (zwei leere Räume „Strom & W…“ in der Haus-Szene, „0 von 8 Räumen“). Geräte der Module zählen nicht mehr als Raum.
- **Fehlende Symbole:** „Änderungen“ (Ladestatistik), Standby (Gerätestrom) und der Lern-Hinweis des Energie-Coachs zeigten statt ihres Symbols eine Tür.
- **Hinter den Kulissen:** Das Stylesheet hieß intern wie ein Werkzeug des Browsers (Ursache des Haus-Szene-Fehlers) und ist umbenannt. Eine doppelte, nie genutzte Seite „Wartung“ ist entfernt. Die Homeserver-Sicherung liest die Versionsnummer nicht mehr im Event-Loop (vermeidet die Warnung „blocking call“ im Log). Ungenutzte Importe aufgeräumt.

### Geändert
- **Updates gehören jetzt zu „Versionen & Updates“** (Einstellungen → System): Stand der Installation, „Jetzt prüfen“, „Was ist neu?“ und der Schalter „Auf neue Versionen hinweisen“ stehen ganz oben. Liegt ein Update bereit, zeigt die Zeile in den Einstellungen „Update“. Unter „Sichern & Wiederherstellen“ steht nur noch das Sichern.
- **Automatische Sicherungen kompakt:** zugeklappt nur eine Zeile („20 Bereiche gesichert · neueste Kopie …“). Aufgeklappt gruppiert nach Räumen, Modulen, Addons und System, je Bereich eine Zeile; die Stände zum Wiederherstellen erscheinen erst nach Antippen.
- Räume heißen in der Liste wie der Raum (statt „Raum“), Addons mit ihrem Namen (statt „addons“). Gelöschte Räume stehen als „Raum (gelöscht)“.

### Neu
- **Modul 19 · Hausfluss (v1.1 Build 1): „Woher kam der Strom?“** im Strom-Reiter, für Tag, Woche, Monat und Jahr.
  - Anteile am Hausverbrauch als Balken: Solar direkt, Akku, Netz und Sonstige, je mit kWh und Prozent; mehrere Solaranlagen oder Akkus einzeln.
  - Akku: entladen und geladen, mit Anteil aus Solar. Netz: Bezug (auch was davon in den Akku ging), Einspeisung und Saldo.
  - Kennzahlen „Unabhängig vom Netz“ und „Eigenverbrauch Solar“.
  - „Wohin ging der Solarstrom?“: ins Haus, in den Akku, eingespeist.
- **Addons in den Modulversionen:** „Modul- und Addon-Versionen“ zeigt installierte Addons mit Stufe, Version, Build, Status (pausiert, Fehler) und einem Link zum verfügbaren Update.

## [2026.11.3b18] - 2026-11-13

### Behoben
- **Modul 8 · Ladestatistik (v0.9 Build 2):** Wird einer Ladung ein anderes Fahrzeug zugeordnet, wandern kWh und Kosten jetzt auch unter „Fahrzeuge & Karten“ mit. Vorher blieb dort „Unbekannt“ stehen.
- Wird das Fahrzeug erst während einer Ladung erkannt, zählt der Anfang dieser Ladung nicht mehr als „Unbekannt“.
- „geändert“ erschien schon, wenn die Menge nur gerundet gespeichert wurde (z. B. 0,194 → 0,19 kWh). Die Menge zählt jetzt nur als geändert, wenn du sie wirklich änderst; solche falschen Markierungen werden beim Start bereinigt.

### Neu
- **Änderungen je Ladung:** Im Fenster „Ladung bearbeiten“ steht jetzt, was wann geändert wurde (Fahrzeug, Menge, Karte, Notiz, dienstlich). In der Liste: „bearbeitet“ bei jeder Änderung, „Menge geändert“ nur bei geänderter Menge.
- **„Unbekannt“ zuordnen:** Unter „Fahrzeuge & Karten“ ordnet „Zuordnen“ alle Energie ohne erkanntes Fahrzeug im angezeigten Zeitraum einem Fahrzeug zu – mit Eintrag bei jeder betroffenen Ladung.

## [2026.11.3b17] - 2026-11-13

### Neu
- **Modul 8 · Elektroauto & Wallbox (v0.9 Build 1): Vorabversion** – vierte Stufe aus dem Konzept „Modul 8 – Neue Optik“. Das Modul trägt jetzt die Stufe „Vorabversion“.
  - **Hausakku nicht ins Auto entladen** (Standard an): Was der Hausakku gerade abgibt, zählt nicht mehr als Überschuss. Vorher konnte das Auto im Modus „Sonne“ den Hausakku leer laden, weil dabei keine Einspeisung gemessen wurde. Braucht den Akku-Sensor unter Einstellungen → Haus.
  - **Auto vor dem Hausakku** (wahlweise): Was der Hausakku gerade aus Sonne lädt, darf zuerst ins Auto. Schließt „Hausbatterie zuerst laden“ aus.
  - **§ 14a EnWG – Dimmen durch den Netzbetreiber:** Signal (Steuerbox, Binärsensor oder Schalter) wählen; ist es an, lädt die Wallbox höchstens mit der eingestellten Leistung (Standard 4,2 kW). Steht in der Satz-Zeile und in „Warum gerade so?“.
  - **Anwesenheit:** Je Fahrzeug lässt sich wählen, wer es meistens fährt. Ist die Person weg, zeigen Banner und Satz-Zeile „unterwegs mit …“ statt „nicht angesteckt“.
  - **Ladenachweis:** Im Register Statistik „Ladenachweis“ – Ladungen eines Monats je Fahrzeug oder Karte mit Erstattungssatz (ct/kWh), als CSV oder zum Drucken bzw. als PDF sichern. Dafür liefert die Statistik jetzt alle gespeicherten Ladungen (bis 100) statt 30.
  - **Ladungen bearbeiten:** In der Ladestatistik eine Ladung antippen – Fahrzeug zuordnen, Menge korrigieren, Karte, „dienstlich“ und Notiz setzen oder die Ladung löschen. Tages- und Fahrzeugwerte rechnen mit. Eine von Hand geänderte Menge wird mit „geändert“ markiert; der gemessene Wert bleibt erhalten und steht im Ladenachweis (dort auch Filter „Nur dienstlich“). Nur für Administratoren.
  - **Startseite:** Kachel und Bubble „E-Auto“ nutzen jetzt die Werte aus Modul 8 – auch den geschätzten Ladestand und die Ladeleistung der Wallbox – und zeigen „lädt … · → 80 % ca. 17:40“.
  - **Robuster:** Meldet der Netz-Sensor drei Minuten lang keinen neuen Wert, wird mit Sonne nicht mehr erhöht (Hinweis in der Satz-Zeile). Antwortet die Wallbox fünf Minuten nicht, fragt Modul 8 nur noch alle 30 Sekunden statt alle 10.
  - Hinweis auf NFC-Tags für den Schnellstart (Einstellungen → Haus → Tags & Karten); Vorsorge bei Unwetter für das Auto gibt es bereits in Modul 9.

## [2026.11.3b16] - 2026-11-13

### Neu
- **Modul 8 · Elektroauto & Wallbox (v0.8 Build 1): Planung & Statistik** – dritte Stufe aus dem Konzept „Modul 8 – Neue Optik“.
  - **Ladeplan als ein Band:** Sonne als Fläche (aus Modul 16), Strompreis als farbiger Streifen (grün günstig → rot teuer), geplante Ladefenster als Rahmen mit kWh, Abfahrt als rote Linie, die Zeit danach ausgegraut, „jetzt“ und „morgen“ markiert. Darunter ein Satz („So wird geladen: morgen 05:00–06:00 zum günstigen Preis …“) und Kacheln für Geplant, Sonne, Kosten und Ersparnis.
  - **Statistik wie Modul 3 und 4:** Tag, Woche, Monat und Jahr mit Blättern; Kacheln Geladen, Sonnenanteil, Kosten, **Pro 100 km** und Gespart, jeweils mit ▲▼ gegenüber dem gleichen Zeitraum davor. Balken antippen öffnet den Tag bzw. Monat. Dazu Ladungen mit Fahrzeug und Karte, Fahrzeuge im Vergleich (mit €/100 km) und Summen je Karte.
  - **Geschätzter Ladestand (Beta):** Für Autos ohne Ladestand-Sensor gibst du unter „Aussehen & Sensoren“ einmal den Ladestand ein, danach rechnet Modul 8 beim Laden weiter (geladene kWh × 90 % ÷ Akkugröße). Angezeigt mit „≈“ und „geschätzt“; nach dem Abstecken als unsicher markiert. Damit funktionieren Ladelimit, Ladeband und Ladeplan auch ohne Sensor im Auto.
  - **Kilometer je Fahrzeug:** Der Kilometerstand wird je Fahrzeug fortgeschrieben – ein Wechsel zwischen zwei Autos ergibt keinen Sprung mehr.
  - **Sensoren für eigene Automationen** (Gerät „Strom & Wärme · Elektroauto & Wallbox“): Ladestand Elektroauto, Elektroauto fertig um, Nächster Ladestart, Sonnenanteil der Ladung.
  - **Ereignis `fenster_heizung_ladung_beendet`** mit Fahrzeug, Karte, kWh, Sonnenanteil, Kosten und Dauer – zum Beispiel für eine eigene Meldung aufs Handy.
- **Modul 8 · Elektroauto & Wallbox (v0.7 Build 2): Neue Optik** – zweite Stufe aus dem Konzept „Modul 8 – Neue Optik“ (Teil A). Abschaltbar unter Modul 8 → Einstellungen → Darstellung „Wie bisher“.
  - **Carport-Szene als Banner:** Hauswand mit Wallbox, Carport mit flach aufliegenden Modulen und das Auto in Form und Farbe des Fahrzeugs. Beim Laden leuchtet die Linie Sonne → Wallbox → Auto (gelb mit Sonne, orange mit Netz) und das Kabel. Nachts dunkler Himmel mit Mond. Groß: Ladestand → Ziel, darunter „fertig ca. …“.
  - **Autos realistischer (Build 2):** Alle vier Formen (Limousine, Kompakt, Kombi, SUV) neu gezeichnet – Proportionen wie echte Autos, Radläufe mit Spalt, Aero-Felgen, LED-Tagfahrlicht und Rücklicht, Schulterlinie und Lackspiegelung, Ladeklappe am hinteren Kotflügel, an der das Kabel steckt; SUV mit dunkler Radlauf-Verkleidung. Weiterhin allgemein gehalten, ohne Logos und keinem echten Modell nachgebaut. Gilt für Banner, Fahrzeugliste und „Aussehen & Sensoren“.
  - **Satz-Zeile** statt Chip-Leiste: „Alles läuft. Dolphin Surf lädt mit Sonne …“ – Hinweise mit Sprung zur Lösung bleiben.
  - **Ladeband jetzt → Ziel** mit Abfahrtszeit, „noch … kWh“, „fertig ca.“ und Limit.
  - **Kacheln 2.0** mit HD-Symbolen: Ladestand, Ladeleistung mit Herkunfts-Ring (Sonne/Netz), diese Ladung mit heute, Reichweite. Kein Wert steht mehr doppelt.
  - **Modus-Karten** mit Symbol und Wirkung in einem Satz, Regelung an/aus und Schnellstart im selben Block.
  - **Heute als Zeitleiste** (wann mit Sonne, wann mit Netz geladen wurde, was noch geplant ist) und **„Warum gerade so?“** mit Uhrzeit, Entscheidung und Grund.
  - **Register neu:** Laden · Planung · Statistik · **Fahrzeuge** · Einstellungen, mit HD-Symbolen.
  - Handy: Text oben, Szene unten im Banner, Kacheln und Modus-Karten 2 × 2. Helle Ansicht und Tablet-Modus (ohne Chips im Banner) angepasst.
  - Das Protokoll der Regelung ist lesbarer („Laden an, 6 A“ statt „frc=an, amp=6 A“).
- **Modul 8 · Elektroauto & Wallbox (v0.6 Build 1): Technik –** erste Stufe aus dem Konzept „Modul 8 – Neue Optik“ (Technik). Optisch ändert sich noch wenig, die Grundlage für die neue Optik steht.
  - **Andere Wallboxen über Home Assistant (Beta):** Neuer Eintrag „Andere Wallbox“ im Store. Die Integration sucht Wallbox-Integrationen in Home Assistant (z. B. Easee, Zaptec, Wallbox, KEBA, Alfen, openWB, OCPP) und schlägt die Entitäten vor: Laden an/aus, Ladestrom, Leistung, Status, Stecker, Phasen, Energie. „Werte lesen“ prüft die Auswahl vor dem Speichern. Danach regelt Modul 8 diese Wallbox genauso wie die go-e (Sonne, Sonne + Netz, Voll, Ladeplan, Hausanschluss-Schutz). Ohne Schalter-Entität wird nur angezeigt. Die go-e bleibt direkt im Heimnetz angebunden.
  - **Sensoren und Aussehen je Fahrzeug:** Jedes Fahrzeug hat jetzt eigenen Ladestand-, Kilometer- und Reichweiten-Sensor, eigene Akkugröße, Marke, Modell, Form und Farbe („Aussehen & Sensoren“ am Fahrzeug). Lädt das zweite Auto, zeigt und plant Modul 8 mit dessen Ladestand.
  - **Fahrzeug ohne Karte:** Für Wallboxen ohne Kartenleser (und optional bei der go-e) gilt ein fest gewähltes Fahrzeug.
  - **Übernahme:** Beim ersten Start werden die bisherigen Fahrzeug-Sensoren und das Aussehen einmalig zum ersten Fahrzeug übernommen – gibt es noch keins, wird es mit dem bisherigen Modus und Limit angelegt. An der Regelung ändert sich dadurch nichts.
  - **Ein Ladeplan:** Die Planung zeigt jetzt genau den Plan, nach dem das Backend die Wallbox regelt. Die zweite Rechnung im Browser ist weg (sie konnte abweichen, z. B. rechnete sie bei fest 1 Phase trotzdem mit 3 Phasen).
  - **Quellen zentral:** Netz-Sensor, Hausakku und Preis-Sensor kommen aus den Haus-Werten (Einstellungen → Haus). PV-Prognose „Automatisch“: aus Modul 16 (mit dessen Anlagen-Auswahl und Korrektur), sonst Forecast.Solar direkt.
  - **Ladeplan „Sonne zuerst, dann günstig“ genauer:** Braucht das Auto weniger als eine volle Stunde Ladung, zählt der Sonnenanteil jetzt für die wirklich benötigte Leistung. Vorher wurde z. B. nachts zum günstigsten Preis geplant, obwohl Laden jetzt mit halber Sonne billiger war.
  - Ladestrom jetzt bis 32 A (22-kW-Wallboxen).
  - Messwerk zeigt die Sensoren je Fahrzeug und die Entitäten der Wallbox mit „genutzt in“.

### Technik
- Modul 8 im Dashboard-Quelltext in eigene Teile aufgeteilt (`10a-laden`, `10b-planung`, `10c-statistik`, `10d-fahrzeuge`, `10e-wallbox`).
- Neuer `wallbox_adapter.py` (go-e und Home-Assistant-Wallboxen) und 32 Tests für Regelung, Phasen, Hausanschluss-Schutz, Ladeplan, Statistik, Übernahme und Adapter (`tests/test_wallbox.py`).

## [2026.11.3b15] - 2026-11-13

### Behoben
- **Entwickler-Zugang zum Testen aus – kein Weg zurück:** War der Entwickler-Zugang ausgeschaltet und eine Testversion installiert, zeigte das Panel nur die Beta-Sperre ohne Zugang zu „Sponsoren verwalten“. Die Sperre und das Schlüssel-Fenster zeigen jetzt für den Entwickler „Entwickler-Zugang wieder einschalten“ und „Sponsoren verwalten“. Die Beta-Sperre bietet außerdem „Schon Sponsor? Freischalten“ (Anmeldung mit GitHub).
- **GitHub-Anmeldung besser platziert:** eigene, gut sichtbare Karte „Du sponserst schon? – Mit GitHub freischalten“ direkt unter dem Kopf des Sponsor-Bereichs und „Schon Sponsor?“ direkt unter dem Text der Beta-Sperre. Die doppelten kleinen Knöpfe (oben rechts, im Kopf, in der Fußzeile) sind weg.

## [2026.11.3b14] - 2026-11-13

### Neu
- **Sponsor · Mit GitHub freischalten** (Konzept Sponsor-Freischaltung, Stufe 2): Sponsoren schalten sich direkt im Panel frei – „Schon Sponsor? Freischalten“ in der Lounge, Code auf github.com/login/device bestätigen, fertig. Kein Schlüssel per Mail mehr nötig.
  - Die Integration fragt GitHub mit dem Token des Sponsors (nur `read:user`), ob und mit welcher Stufe er Maddog3010 sponsert. Kein eigener Server, kein Client-Secret (OAuth-App „Strom & Wärme“ mit Device Flow).
  - **Stufen:** $1 im Monat und $5 einmalig = ♥ Sponsor, $3 im Monat und $10 einmalig = ★ Sponsor Max. Freie Beträge nach Höhe (monatlich ab $3, einmalig ab $10 = Max). Die Zuordnung steht zusätzlich in `sponsor_gesperrt.json` (`github_stufen`) und lässt sich ohne neue Version ändern.
  - **Laufzeit:** monatlich, solange das Sponsoring läuft (danach 7 Tage Kulanz); einmalig Sponsor 1 Jahr, einmalig Max 3 Monate und danach bis 1 Jahr wieder Sponsor. Das Datum der Zahlung wird beim ersten Abruf gespeichert, weil GitHub Einmal-Zahlungen nur etwa 30 Tage meldet.
  - Prüfung einmal am Tag und mit „Jetzt prüfen“; ohne Internet gilt der letzte Stand 14 Tage. Wechsel zu Max, Verlängerung und Ende werden automatisch erkannt.
  - Schlüssel bleiben als zweiter Weg (Geschenke, Tester). Hat jemand beides, gilt die höhere Stufe.
  - Lounge, Einstellungen und Beta-Sperre zeigen die Dollar-Stufen statt „3 Monate für 9 €“. In „Sponsoren verwalten“ neuer Abschnitt „Freischaltung über GitHub“.
  - Das Token liegt nur im Sponsor-Speicher von Home Assistant (nicht in den Server-Sicherungen) und kann unter GitHub → Settings → Applications widerrufen werden.

### Behoben
- **Kopf am Handy:** „Strom & Wärme“ bricht nicht mehr in zwei Zeilen um, der Modulname ist wieder lesbar (statt „Fenster …“) und die Modulversion zeigt am Handy nur „v1.8“ statt abgeschnitten „v1.8 · Build“. Knöpfe und Logo im Kopf sind dafür etwas kompakter.

## [2026.11.3b12] - 2026-11-12

### Behoben
- **Modul 16 · Prognose zu hoch bei mehreren Diensten (v1.0 Build 2):** Bisher wurden alle gefundenen Solar-Prognosen addiert. Stehen für dieselben Module mehrere Dienste in Home Assistant – zum Beispiel Forecast.Solar, Solcast und Open-Meteo – war die Summe zwei- bis dreimal so hoch (Beispiel: Anlagen einzeln morgen 21,9 + 17,1 + 8,5 = 47,5 kWh statt rund 20 kWh).
  - **Anlagen wählen:** Einstellungen → Modul 16 → Prognose-Quelle listet jetzt alle gefundenen Anlagen nach Dienst mit heute und morgen. Jede lässt sich einzeln an- und abwählen, dazu Knöpfe „Nur Forecast.Solar“, „Nur Solcast“ usw.
  - **Ohne eigene Wahl** gilt, was im **Energie-Dashboard** von Home Assistant als Solar-Prognose eingetragen ist. Ist dort nichts eingetragen, werden wie bisher alle addiert – bei mehreren Diensten mit **Warnung** oben auf der Seite („Prognose vermutlich doppelt gezählt“, mit Knöpfen) und im Einrichtungs-Check.
  - Eine neue Auswahl wird aus den schon abgerufenen Werten berechnet, ohne neuen Abruf. Die Prognose von heute wird neu festgehalten, und die **Korrektur lernt ab diesem Tag neu** – die alten Tage wurden mit der zu hohen Summe verglichen (daher der gelernte Faktor ×0,83).
  - „Anlagen einzeln“ zeigt bei mehreren Diensten den Dienst je Anlage und im Kopf heute und morgen.
- Modul 16: Fehler in „Anlagen einzeln“ behoben, der die Seite mit mehreren Diensten nicht laden ließ.
- **Startseite · Schrift über den Kachelrand:** Die Stufen-Plakette („In Entwicklung“, „Vorab“, „Beta“) neben „Modul 10“ lief bei schmalen Kacheln über den Rand und unter den Statuspunkt. Sie bricht jetzt in die nächste Zeile um und heißt auf der Kachel kurz „Entwicklung“ bzw. „Vorab“ (der volle Name steht im Tooltip). Lange Modulnamen werden mit Silbentrennung umbrochen („Wärme-pumpe“), und der Name hält mehr Abstand zum Statuspunkt.
- **Startseite · Kachel Prognose:** zeigt eine Zahl wie die anderen Kacheln („44,7 kWh · morgen erwartet“, tagsüber „11,2 kWh · von 17,8 kWh heute“ mit Ring) statt eines Satzes in großer Schrift, der über die Kachel lief.

## [2026.11.3b11] - 2026-11-12

### Neu
- **Modul 9 · Wetter & Warnungen v0.6 (Stufe 1 der Fertigstellung)** nach Konzept_Modul9_Wetter-Warnungen:
  - **Alle amtlichen Warnungen:** Beim Deutschen Wetterdienst werden jetzt alle gleichzeitigen Warnungen gelesen (bisher nur die erste), jeweils mit Stufe, Beginn, Ende, Beschreibung, Hinweis und Gebiet. NINA und MeteoAlarm mit Gültigkeit, Absender und Gebiet; Hochwasser- und Bevölkerungsschutz-Meldungen werden erkannt. Abgelaufene Warnungen fallen weg, doppelte (z. B. DWD und NINA mit derselben Warnung) werden zusammengefasst. Eigene Karte „Amtliche Warnungen“ im Modul.
  - **Vorabinformationen des DWD** werden nicht mehr ausgefiltert, sondern als „Vorab“ gezeigt und wie eine Vorwarnung gemeldet (abschaltbar). Die DWD-Vorabwarnstufe wird jetzt auch mit deutschen Entitätsnamen („…_vorwarnstufe“) sicher erkannt. Ist eine Warn-Entität gewählt, kommen die anderen Entitäten derselben Integration automatisch dazu.
  - **Stufen 1–4 wie beim DWD** für eigene Warnungen: Sturm mit zwei Grenzen (Stufe 1 ab 60, Stufe 3 ab 90 km/h, dazwischen Stufe 2, darüber + 30 km/h Stufe 4), Gewitter Stufe 2, Hagel Stufe 3, Starkregen Stufe 1–3, Hitze Stufe 1–2. Eine Stufe steigt sofort (Sturm nach zwei Messungen) und sinkt erst nach zehn Minuten unter der Grenze. Meldung, wenn eine Warnung eine Stufe höher geht.
  - **Hagel ist eine eigene Warnung** (bisher zusammen mit Gewitter), damit Aktionen anders sein können.
  - **Starkregen in mm pro Stunde** (Stufe 1 ab 10, Stufe 3 ab 25 mm/h, einstellbar) aus einem optionalen Regenmesser oder der Niederschlagsmenge der Vorhersage. Ohne Menge zählt „Starkregen“ der Wetter-Entität wie bisher.
  - **Frost & Glätte:** Glätte bis 1 °C (einstellbar) bei Nässe – Regen, Schnee, Nebel oder ab 90 % Luftfeuchte.
  - **Wetterquelle wird geprüft:** Ist die Wetter-Entität nicht verfügbar oder seit 90 Minuten ohne neuen Wert, zeigt das Modul einen Hinweis mit Weg zur Wetterquelle und meldet es einmal (abschaltbar).
  - **Vorhersage 48 Stunden** statt 24 im Zwischenspeicher, mit Niederschlag und Luftfeuchte. Die Karte „Nächste Stunden“ bleibt bei 12 Stunden.
  - **Einheitliches Warnmodell** (Art, Quelle, Stufe, von, bis, Titel, Text, Vorab) im Backend, `wx_get` liefert zusätzlich `warnings`, `state.officials` und `state.stale`. Grundlage für die neue Optik in v0.7.
  - Bis zu 16 Aktionen (bisher 12), Verlauf mit 60 Einträgen (bisher 40).
- **Modul 9 · Neue Optik Stufe 1 (v0.7):**
  - **Wetter-Szene als Banner:** dasselbe Haus wie auf der Startseite und in Modul 1, Himmel nach Tageszeit und Wetter. Die Warnung ist im Bild zu sehen: Baum neigt sich und Windstreifen bei Sturm, Blitz bei Gewitter, Hagelkörner, Schnee und Eiszapfen bei Frost und Glätte, große Sonne und Flimmern bei Hitze, dunkler Himmel ab Stufe 3. Rollläden sind unten und die Markise eingefahren, wenn eine Aktion das getan hat. Bewegung folgt der Einstellung „Animationen“ (Aus · Dezent · Voll).
  - **Stufenfarben wie beim DWD** (1 gelb, 2 orange, 3 rot, 4 violett) als Streifen und Stufen-Pille im Banner. Die höchste Warnung bestimmt Farbe und Text; ist eine amtliche Warnung höher als die eigene Messung, steht sie vorne.
  - **Warnkacheln 2.0** statt der Liste „Warnstufen“: eine ruhige Kachel je Warnung mit Symbol, Zustandspunkt, Wert groß, Bogen gegen die Grenze, Stufe und Grenzen.
  - **Aufteilung:** Banner, Eigene Warnungen, daneben Amtliche Warnungen und Nächste Stunden, darunter Aktionen und Protokoll. Am Handy steht die Szene oben, der Text darunter, Kacheln im 2er-Raster.
- **Modul 9 · Zeitleiste und Aktionen 2.0 (v0.8):**
  - **48-Stunden-Zeitleiste:** eine Zeile je Warnart, Bänder in Stufenfarbe, amtliche Warnungen oben (Vorabinformationen gestreift), „Jetzt“-Linie, der nächste Tag hinterlegt. Umschalter „Zeitleiste | Wind“, die bisherige Windkurve mit Sturmgrenze bleibt unter „Wind“.
  - **Aktionen als Ablaufkarten** („Was passiert“): Auslöser → Gerät → Zustand (erledigt, zurück um …, wartet mit Grund, ausgesetzt, nicht gefahren), darunter die Bedingungen.
  - **Aktions-Planer:** je Aktion **ab Stufe** (1–4), **nur wenn** (immer, abwesend, jemand zu Hause, tagsüber, nachts) und **Verzögerung** (0–60 Min.). Aktionen laufen in der Reihenfolge der Liste (nach oben schieben) und warten, bis Stufe, Verzögerung und Bedingung passen. Steigt eine Warnung, laufen Aktionen der neuen Stufe nach.
  - **Aussperrschutz:** Für Rollläden kann ein Tür- oder Fensterkontakt gewählt werden. Ist er offen, fährt der Rollladen nicht zu, es kommt eine Meldung, und er fährt, sobald zu ist.
  - **Verstanden, Alles schließen, Aussetzen** als Knöpfe unter dem Banner: Quittieren stoppt Wiederholungen bis zur nächsten Stufe; „Alles schließen“ schließt alle Rollläden und Markisen aus den Aktionen sofort (mit Aussperrschutz); Aktionen lassen sich für 2 Stunden aussetzen.
  - **Knöpfe in der Handy-Meldung** (Home-Assistant-App): „Verstanden“, „Alles schließen“, „Aktionen 2 Std. aussetzen“. Optional **kritische Mitteilung ab Stufe 3** (kommt auch bei „Nicht stören“).
  - **Fenster-Erinnerung 2.0:** wiederholt sich alle 15 Minuten, bis das Fenster zu ist oder quittiert wurde (abschaltbar).
  - **Einstellungen → Modul 9 mit Reitern** Warnungen · Aktionen · Meldungen.
  - Neue WebSocket-Befehle `wx_ack`, `wx_pause` und `wx_close`; `wx_get` liefert zusätzlich `tl` (Zeitleiste) sowie `state.pause`, `state.acked` und den Zustand jeder Aktion.
- **Modul 9 · Erweiterungen (v0.9, jetzt Vorabversion):**
  - **Vorsorge** als eigene Karte mit Knopf („was du jetzt tun kannst“), blickt 3–24 Stunden voraus:
    - **Hausakku voll halten** ab Unwetter Stufe 3, solange der Akku unter 95 % ist (Ladestand aus Haus › Energiequellen); optional ein Skript, Schalter oder Knopf, der Netzladen startet, auf Wunsch automatisch einmal je Unwetter.
    - **Auto vorladen** (Modul 8): ist das Auto unter dem eingestellten Ladestand (Standard 50 %), startet „Jetzt laden“ den Schnellstart bis zum Ziel; auf Wunsch automatisch, wenn angesteckt.
    - **Auto unterstellen** bei Hagel, **Hitzeschutz** (tagsüber gewählte Rollläden schließen, abends lüften, sobald es draußen unter 24 °C ist) und **Frost-Hinweis** (Außenwasserhahn, Leitungen, Pflanzen, Scheibe).
  - **Alarm auf dem Wandtablet:** ab der eingestellten Stufe (Standard 3) weckt eine Warnung das Tablet mit „Warnungen wecken auf“ (auch über Fully/Bildschirm-Schalter) und zeigt eine Vollbild-Karte mit Szene, Stufe, erledigten und offenen Punkten sowie „Verstanden“ und „Alles schließen“.
  - **Startseite:** Hinweise zeigen eigene Warnungen mit Stufe, jede amtliche Warnung einzeln (aktuell als Warnung, „Bald“ und „Vorab“ als Hinweis) und offene Vorsorge-Punkte; die Wetter-Kachel nennt die Stufe. Doppeltes „Amtliche Warnung: Amtliche Warnung …“ behoben.
  - **Sensoren für Automationen:** neues Gerät „Strom & Wärme · Wetter & Warnungen“ mit **Warnstufe** (0–4, alle Warnungen als Attribut) und je einer Stufe für Sturm, Gewitter, Hagel, Starkregen, Frost & Glätte und Hitze.
  - **Ereignis `fenster_heizung_wetter_warnung`** bei Beginn, Stufenwechsel, Ende, amtlicher Warnung, Quittung und Vorsorge (Felder `typ`, `art`, `name`, `stufe`, `quelle` …).
  - **Verlauf statt Protokoll:** 90 Tage mit Filter (Alle, Warnungen, Aktionen, Fenster & Meldungen) und „Mehr anzeigen“.
  - Neuer WebSocket-Befehl `wx_vor`; `wx_get` liefert zusätzlich `vor` und `level`.

### Geändert
- **Einmalige Übernahme alter Einstellungen** von Modul 9: Hagel wird so eingeschaltet wie bisher Gewitter, Aktionen und Fenster-Erinnerung für Gewitter gelten auch für Hagel, Sturm Stufe 3 = bisherige Grenze + 30 km/h. Der Stand davor wird vorher automatisch gesichert (Einstellungen → System → Sichern & Wiederherstellen).

### Technik
- 29 neue Tests für Modul 9 (`tests/test_wetter.py`): Stufen, Hysterese, Glätte, Starkregen, DWD mit mehreren Warnungen und Vorabinformation, NINA, MeteoAlarm, Zusammenfassen, Übernahme alter Einstellungen, veraltete Quelle und der Ablauf im Manager.

## [2026.11.3b10] - 2026-11-12

### Neu
- **Startseite · Neue Optik Stufe 1** nach Konzept_Startseite_Neue-Optik:
  - **Gesamt-Ampel oben:** sagt zuerst, ob alles in Ordnung ist – drei Stufen „Alles in Ordnung“ (türkis), „2 Hinweise“ (bernstein) und „Warnung: …“ (rot) mit den ersten Hinweisen darunter. Antippen springt zu den Hinweisen. Als Warnung zählen jetzt auch Frost, Sturm, Gewitter, Hitze, Starkregen und amtliche Warnungen aus Modul 9 sowie ausgelöste oder nicht erreichbare Melder aus Modul 11. Infos wie die Müllabfuhr lassen die Ampel grün.
  - **Zustandsfarben wie in Modul 1:** Türkis gut, Blau Info, Orange aktiv (heizt, lädt, Licht an), Bernstein Hinweis, Rot Warnung, Grau aus – an Kacheln, Hinweisen und Bubbles, hell und dunkel.
  - **Kacheln mit HD-Symbolen** aus der gemeinsamen Grafik-Bibliothek, Zustand als Punkt oben rechts und ruhiger Rand. Fenster & Heizung zeigt, wie viele Räume heizen, das E-Auto „lädt“, Wetter die aktive Warnung.
  - **Zehn neue HD-Symbole** (Wetter, Lüftung, Rollläden, Garten, Rauchmelder, Wartung, Mülltonne, Saugroboter, Alarm, Personen), damit alle Module auf der Startseite dieselbe Bildsprache haben.
  - **Bubbles neu (Lab):** rund mit Ring in Zustandsfarbe; bei Batterie, E-Auto und Personen zeigt der Ring den Anteil.
- **Startseite · Neue Optik Stufe 2:**
  - **Kacheln 2.0:** Jede Kachel zeigt die wichtigste Zahl groß – Fenster & Heizung „2 heizen“ (sonst Ø Raumtemperatur), Warmwasser °C, Energie Anteil aus Sonne, Gerätestrom das laufende Gerät mit „noch ~ Min.“, E-Auto Ladestand, Wetter Temperatur, Melder, Müllabfuhr „Morgen“, Licht „3 an“, Akku, Strompreis. Rechts ein **Ring** (Anteile) oder ein **Mini-Verlauf** der letzten 24 Stunden aus der Home-Assistant-Historie (einmal je 10 Minuten abgerufen). Darunter der Zustand in Worten.
  - **Fünf Zustände** je Kachel: gut, aktiv, Hinweis, Warnung (z. B. Fühler oder Thermostat offline, Auto nicht erreichbar) und aus (entsättigt). Die Farbe blendet bei einem Wechsel weich über.
  - **Kachelgröße S, M, L** (Einstellungen → Startseite → Darstellung): S nur die Zahl, M Zahl mit Ring oder Verlauf, L mit großem Verlauf. Im Tablet-Modus größer.
  - **Hinweise-Zentrale:** sortiert nach Warnung, Hinweis, Info; an jedem Hinweis Bild, Quelle und Zeit („Modul 1 · seit 24 Min.“), Knöpfe **Ansehen** und **Später** (in 1 Stunde, heute Abend, morgen früh – gilt für das jeweilige Gerät, Alarme lassen sich nicht verschieben). Müllabfuhr mit **Erledigt**. Ab vier Hinweisen „+N weitere“. Ein Hinweis verschwindet von selbst, sobald die Ursache weg ist. Verschobene Hinweise zählen nicht in der Gesamt-Ampel; „Wieder zeigen“ holt sie zurück.
- **Startseite · Neue Optik Stufe 3:**
  - **Haus-Kopf:** das ganze Haus als Szene mit Himmel nach Tageszeit (sun.sun) und Wetter (Haus-Werte), derselbe Himmel wie in Modul 1 und 3. PV-Module glänzen bei Überschuss, bei Frost oder Schnee liegt Schnee auf dem Dach, der Schornstein raucht, wenn geheizt wird, ein offenes Fenster klappt auf, bei Abwesenheit sind die Rollläden unten, das Auto aus Modul 8 steht daneben (mit Blitz beim Laden). Darüber Begrüßung, Gesamt-Ampel, Chips (Draußen, PV, wer zu Hause ist, Alarm) und eine Tageszeile (gespartes Heizöl/Gas heute, Anteil aus Sonne). Haus-Stile und Himmel-Themen für Sponsoren wie in Modul 1. Am Handy steht die Szene oben, der Text darunter.
  - **Wetter als Szene:** Himmel mit Temperatur, Warnungen aus Modul 9 färben die Karte, vier Tage Vorhersage, **Frost heute Nacht** aus der Stundenvorhersage (auch als Hinweis), mit Lab „Wäsche-Wetter“ eine Zeile dazu.
  - **Personen mit Zustandsring** (türkis zu Hause, blau unterwegs), Entfernung und **„kommt in ~ Min.“**, geschätzt aus der kleiner werdenden Entfernung; ab 20 Minuten oben „… kommt gleich“ (mit Lab „Smart Vorheizen“: „Heizung wird vorbereitet“).
  - **Alarm:** großes Schild mit Zustand; ist Schalten erlaubt, **gedrückt halten** (1,2 Sekunden) und danach wie bisher bestätigen. Ab Werk weiter aus.
  - **Tablet-Wandansicht:** Gesamt-Ampel groß oben, aus drei Metern lesbar; das Ruhebild zeigt die Haus-Szene unter Uhr und Ampel.
  - Einstellungen → Startseite → Darstellung → **Kopfbereich**: Szene, Ampel (nur die Zeile) oder Einfach (wie bisher).
- **Startseite · Neue Optik Stufe 4:**
  - **Bewegung Aus / Dezent / Voll** (Einstellungen → Startseite → Darstellung). Dezent (Standard): Warnpunkt pulsiert, die große Zahl einer Kachel zählt bei Änderung weich nach, Ringe füllen sich neu, Zustandswechsel blendet über. Voll: zusätzlich ziehende Wolken, Regen, Schnee, Rauch und Glanz der PV-Module in der Haus-Szene. Im Tablet-Modus eigene Stufe, ab Werk aus. „Bewegung reduzieren“ des Geräts gilt immer.
  - **Vorlagen** Familie, Technik und Minimal stellen Kopfbereich, Kachelgröße, Karten und Bubbles in einem Schritt um, mit **Rückgängig**.
  - **Kacheln wählen:** Kacheln der Startseite (und des Tablets) ein- und ausblenden und sortieren, das Modul bleibt dabei eingeschaltet.
  - **Schnellaktionen:** dieselben festen Aktionen wie bei Tags & Karten als Knöpfe unter dem Kopf (z. B. Alle Räume auf „Abwesend“, Warmwasser einmal aufheizen, Schnellstart Wallbox, Melder geprüft, Tonne ist draußen, Entfeuchter heute aus). Ab Werk aus; der Admin wählt bis zu acht. Aktionen, die das ganze Haus oder die Sicherheit betreffen, werden immer bestätigt. Auch Nutzer ohne Admin-Rechte können sie auslösen, aber nur aus dieser Liste (prüft das Backend); jede Auslösung steht im Protokoll von Tags & Karten. **Langes Drücken auf eine Kachel** zeigt die Schnellaktionen dieses Moduls.
  - **Leerzustand:** Ist kein Modul aktiv oder sind alle Kacheln ausgeblendet, zeigt „Zuhause“ ein Bild mit Knopf „Modul hinzufügen“ bzw. „Kacheln wählen“.
  - Einstellungen → Startseite → **Darstellung**: „Neue Optik“ oder „Wie bisher“. Reihenfolge, ausgeblendete Karten und Direktlinks bleiben unverändert.

### Technik
- Neue Schnittstellen `fenster_heizung/tg_quick_set` (Admin) und `fenster_heizung/tg_quick` für die Schnellaktionen; die Liste liegt bei Tags & Karten (`quick`, höchstens 8, nur feste Aktionen).

### Geändert
- **Modul 1 · Haus-Szene (v1.8 Build 8):** Die Solarmodule liegen jetzt gerade auf der Dachfläche (unten vier, darüber drei, links vom Schornstein) statt als schräge Leiste über der Dachkante – wie im Haus-Kopf der Startseite und in der Energie-Szene von Modul 3. Bei Überschuss hellblau mit sanftem Glanz, bei Frost mit Schneerand.
- Tablet-Modus: Wetterwarnungen und Melder offline wecken das Display nicht, ein Rauchalarm weiterhin.

## [2026.11.3b9] - 2026-11-12

### Neu
- **Modul 1 · Messräume im Grundriss (v1.8 Build 7):** Messräume lassen sich jetzt einer Fläche im Grundriss zuordnen – automatisch über den Namen, beim Antippen einer freien Fläche („Raum zuordnen“ zeigt jetzt auch die Messräume) oder in den Raumeinstellungen des Messraums unter **„Im Grundriss“**. Ein Messraum hat genau eine Fläche; „nicht im Grundriss“ hebt auch die Zuordnung über den Namen auf. Im Grundriss zeigt die Fläche Temperatur, Luftfeuchte und den Zustand („Zu feucht“, „Batterie“), statt des Heizkörpers ein Thermometer. Antippen öffnet die Einstellungen des Messraums.
- **Messräume innen oder außen:** In den Raumeinstellungen „Wo misst der Sensor?“ – **Innen** wie bisher mit Wohlfühlbereich und Schimmelhinweis, **Außen** (Terrasse, Garten, Carport) ohne Wohlfühlbereich und Schimmel, dafür mit Hinweis **Frost** (ab 0 °C) und **Glätte möglich** (bis 3 °C bei mindestens 85 % Luftfeuchte). Die Raumkarte trägt „Außen“, der Ring zeigt −10 bis 30 °C. Im Grundriss wird ein Außen-Messraum als Außenfläche mit gestricheltem Rand und Wetterbild gezeichnet (bei Frost eine Schneeflocke). Ein Knopf übernimmt den Sensor als **Außentemperatur des Hauses** (Einstellungen → Haus → Wetter), die auch Sommerbetrieb, Schimmelhinweise und Lüften nutzen.
- Grundriss-Kopfzeile: **„Außen“** mit Temperatur, Luftfeuchte und Frost-Hinweis (vom Außen-Messraum, sonst von der Außentemperatur des Hauses); der Durchschnitt heißt jetzt „Ø innen“ und lässt Außenflächen weg.

### Geändert
- Grundriss: **„nicht zugeordnet“ zählt jetzt über alle Geschosse** und nennt sie („3 nicht zugeordnet · EG 1, OG 2“). Flächen, bei denen bewusst „Kein Raum aus Modul 1“ gewählt ist, zählen nicht mit. Antippen (Admin) wechselt zum passenden Geschoss und öffnet „Raum zuordnen“ für die nächste freie Fläche.
- Grundriss: In schmalen Räumen wird der Name gekürzt, wenn rechts oben eine Hinweis-Plakette steht, und eine zu breite Plakette wird zum Punkt mit „!“.

## [2026.11.3b8] - 2026-11-12

### Neu
- **Modul 16 Solar-Prognose ist stabil (v1.0 Build 1)** – Stufe 4 aus Konzept_Modul16_Neue-Optik:
  - **Anlagen einzeln:** Bei zwei oder mehr Anlagen (zum Beispiel zwei Dächer bei Forecast.Solar oder Dach und Balkon) zeigt eine Karte jede Anlage mit Tageswert, Anteil, kleiner Tageskurve und dem Wert für morgen. Gleiche Namen werden durchnummeriert.
  - **Sensoren für Automationen:** neues Gerät „Strom & Wärme · Solar-Prognose“ mit fünf Sensoren – Prognose heute, morgen, Rest heute, heute korrigiert (in kWh) und **Beginn der besten Zeit** (Zeitstempel). Die Werte kommen aus dem Zwischenspeicher, es gibt keine zusätzlichen Abrufe. Die Sensoren erscheinen nach einem Neustart von Home Assistant.
  - **Startseite:** Die Kachel „Prognose“ zeigt einen kleinen Sonnenbogen mit der Sonne an der aktuellen Stelle (nachts den Mond) und „11,2 von 17,8 kWh“, abends den Wert für morgen. Bei Schnee oder Störung färbt sie sich gelb.
  - **Tablet:** eigene Wandansicht mit vier großen Zahlen (heute erwartet, bisher, noch zu erwarten, morgen) und der Tageskurve, ohne Verlauf und Kalender.
  - **Ertragssensor vorschlagen:** Ist im Energie-Dashboard ein Solarertrag eingetragen und in Modul 16 noch keiner gewählt, schlagen die Einstellungen ihn mit einem Knopf vor (als Gesamtzähler).
  - **Einrichtungs-Check** oben in den Einstellungen: Prognose kommt an, Abruf aktuell, Ertragssensor und Einheit, Ertrag je Stunde, Korrektur gelernt, Sensoren vorhanden – jeweils mit Hinweis, was fehlt. Darunter die fünf Sensoren mit Wert, Antippen öffnet die Details.
  - Der Hinweis „Vorabversion“ entfällt.

### Geändert
- **Modul 1 · Grundriss in der neuen Optik (v1.8 Build 6):** Die Räume sind jetzt dunkle Kacheln mit Licht in der Temperaturfarbe statt voller Farbflächen, mit Abstand zueinander und runden Ecken – wie die Raumkarten der Detail-Ansicht. Unter der Temperatur steht das Ziel (und die Luftfeuchte, wenn Platz ist), unten die **Status-Plakette** mit Punkt („Ziel erreicht“, „Heizt“, „Fenster offen · 7 Min.“). Der Statustext war vorher in der Raumfarbe kaum lesbar. Heizkörper als HD-Bild, beim Heizen orange mit aufsteigender Wärme und leicht pulsierendem Rand. Fenster mit Glas und Sprosse, offen kräftig blau mit aufgeklapptem Flügel. Hintergrund als Punktraster wie ein Bauplan, darüber eine Zusammenfassung: Durchschnitt, wie viele Räume heizen, offene Fenster, nicht zugeordnete Räume. In kleinen Räumen (Handy) bleibt nur der farbige Punkt.
- **Lab „Lernfaktor für die Prognose“** ist entfallen: Die korrigierte Prognose ist seit dieser Version fest in Modul 16 eingebaut (Einstellungen → Modul 16 → Korrigierte Prognose) und rechnet robuster (Median statt Summe, ab 7 Tagen).

### Technik
- Tests für die Rechenfunktionen von Modul 16 unter `tests/test_solar.py` (laufen ohne Home Assistant: `python3 -m pytest tests`).
- **Modul 16 · Stufe 3 Treffsicherheit & Tipps (v0.9 Build 5):**
  - **Korrigierte Prognose:** Modul 16 lernt aus den letzten 14 Tagen mit Ertrag, wie stark deine Anlage von der gelieferten Prognose abweicht (Median Ertrag/Prognose, ab 7 Tagen, begrenzt auf ×0,6 bis ×1,4 – ein einzelner Schneetag verzieht den Faktor nicht). Banner, Kacheln und Kurve zeigen dann die korrigierte Prognose, „Heute erwartet“ trägt die Plakette „korrigiert“ und nennt den gelieferten Wert und den Faktor. Die Treffsicherheit misst weiter die Prognose, wie die Quelle sie liefert. Abschaltbar unter Einstellungen → Modul 16 → Korrigierte Prognose.
  - **Wie gut war die Prognose?** 7, 14 oder 30 Tage als Säulen mit Abweichung je Tag oder als **Treffer-Kalender** (grün ±10 %, gelb ±20 %, rot darüber). Antippen eines Tages zeigt ihn als **Kurve**: Prognose vom Morgen gegen den Ertrag je Stunde (für die Tage, an denen Stundenwerte gespeichert sind).
  - **Empfehlungen mit Startzeit:** In der besten Zeit stehen die Geräte mit „Start 11:00“; läuft das Fenster gerade, heißt es „Jetzt bis 14 Uhr“ und „jetzt starten“. Ist die beste Zeit für heute vorbei, verschwindet der Hinweis.
  - **Schnee und Störung:** Liefert die Anlage in den letzten beiden vollen Stunden weniger als 30 % der Prognose, obwohl mindestens 0,4 kWh erwartet waren, erscheint oben ein Hinweis – bei Außentemperatur bis 2 °C (aus Einstellungen → Haus → Wetter) als „Schnee auf den Modulen?“, sonst „Anlage liefert deutlich weniger als erwartet“, mit Knöpfen „Ertrag prüfen“ und „Modul 3“.

## [2026.11.3b7] - 2026-11-12

### Neu
- **Modul 16 · Neue Optik Stufe 1 (v0.9 Build 3)** nach Konzept_Modul16_Neue-Optik:
  - **Sonnenbogen-Banner:** Der Bogen spannt sich über die Sonnenstunden, die Sonne steht an der aktuellen Stelle. Darunter die Prognose als Fläche (gestrichelt), gefüllt der heute schon erzeugte Teil. Unter der großen Zahl „bisher … kWh“ mit **„vor Plan“ / „hinter Plan“** – verglichen mit dem, was bis jetzt laut Prognose zu erwarten war, nicht mit dem ganzen Tag. Chips: noch zu erwarten, morgen, Treffsicherheit. Nach Sonnenuntergang: Mond und Sterne, die Kurve und der Wert für morgen.
  - **Kacheln 2.0** mit HD-Bildern: Heute erwartet (Prognose von heute früh), Heute bisher (Ring, vor/hinter Plan), Morgen (sonniger/ähnlich/trüber), **Treffsicherheit** (100 % minus mittlere Abweichung je Tag, mit Ring), Noch zu erwarten, Beste Zeit.
  - **Prognose und Ertrag in einer Kurve:** Prognose je Stunde gestrichelt, der tatsächliche Ertrag je Stunde gefüllt (aus der Langzeitstatistik des Ertragssensors), Markierung „jetzt“. Die **beste Zeit** grün hinterlegt mit den Geräten, die sich lohnen (Waschmaschine, Trockner, Spülmaschine aus Modul 4, das Auto aus Modul 8, der Heizstab aus Modul 2) und Knöpfen ins jeweilige Modul. Mit Stundenpreis-Sensor zusätzlich das **Preisband**. Antippen einer Stunde zeigt Prognose, Ertrag, Abweichung und Strompreis.
  - **Prognose gegen tatsächlich:** jeder Tag mit Ertrag in kWh und Abweichung in Prozent (grün ±10 %, gelb ±20 %, sonst rot).
  - Farben wie in Modul 3 und 19: Prognose Bernstein, Ertrag Solar-Gelb. Handy: flaches Banner, Kacheln 2 × 2, eigene Kurve. Hell: weiße Kacheln ohne Licht hinter dem Bild.
  - Einstellungen → Modul 16 → **Ansicht: „Wie bisher“** zeigt die alte Seite.
- **Modul 16 · Stufe 2 Technik (v0.9 Build 4):**
  - **Prognose-Quelle „Automatisch“:** über die Energie-Schnittstelle von Home Assistant – dieselbe, die das Energie-Dashboard nutzt. Damit funktionieren neben **Forecast.Solar** auch **Solcast** und **Open-Meteo Solar Forecast** (HACS) und jede andere Integration mit Solar-Prognose; mehrere Anlagen werden addiert. Klappt das nicht, greift wie bisher der Dienst von Forecast.Solar.
  - **Eigener Sensor** versteht jetzt auch das Solcast-Format (`detailedForecast` / `detailedHourly`, kW je Zeitraum) zusätzlich zu `wh_period`.
  - **Ertrag je Stunde** liest das Backend aus der Langzeitstatistik des Ertragssensors (heute live, abgeschlossene Tage werden gespeichert) – die Kurve braucht dafür keinen Browser-Abruf mehr.
  - **Messlatte:** Ab 4 Uhr wird die ganze Stundenkurve der Prognose festgehalten; „vor / hinter Plan“ rechnet gegen diese Kurve.
  - **Speicher mit Schema-Version:** 400 Tage Tageswerte, 30 Tage Stundenkurven; der bisherige Verlauf wird beim ersten Start übernommen.
  - **Abruf nur im Hintergrund**, höchstens alle 30 Minuten (ohne Daten alle 5 Minuten ein neuer Versuch) – Forecast.Solar erlaubt kostenlos nur wenige Abrufe pro Stunde. Die Seite liest den Zwischenspeicher.
  - In den Einstellungen sichtbar: woher die Prognose kommt, wann sie zuletzt abgerufen wurde, ob der Ertrag je Stunde aus der Statistik kommt und wie viele Tage gespeichert sind.

### Behoben
- **Modul 1 · Grundriss erschien nicht, obwohl er in Modul 11 gezeichnet ist.** Modul 1 hat den Grundriss nur ein einziges Mal geladen. War Home Assistant dabei noch nicht ganz gestartet (Modul 11 startet spät) – typisch auf dem Wand-Tablet oder in der App, die nach einem Neustart offen bleibt –, blieb die Ansicht bei „Noch kein Grundriss“, bis der Browser neu geladen wurde. Ebenso, wenn der Grundriss erst danach (auch auf einem anderen Gerät) gezeichnet wurde. Jetzt wird nach einem Fehler nach 10 Sekunden erneut geladen und sonst jede Minute im Hintergrund aktualisiert. Solange Modul 11 nicht antwortet, steht „Grundriss gerade nicht erreichbar“ statt „Noch kein Grundriss“.
- Besteht der Grundriss in Modul 11 nur aus **Wänden ohne Räume**, erklärt Modul 1 jetzt, dass Räume mit dem Werkzeug „Raum“ eingezeichnet werden müssen (mit Knopf zum Baukasten) – vorher hieß es auch hier „Noch kein Grundriss“.

## [2026.11.3b6] - 2026-11-12

### Neu
- **Modul 19 Hausfluss ist stabil (v1.0).** Weiterhin ein Extra nur für Sponsoren. Einstellungen und Kacheln bleiben bei Updates erhalten, neue Funktionen kommen nur dazu.
  - **Schnellstart aus den Haus-Werten:** Ein Tipp legt Solar, zweite Anlage (z. B. Balkonkraftwerk), Netz und Akku mit den Sensoren aus Einstellungen → Haus → Energiequellen an – samt Vorzeichen, Tageswerten und Ladestand-Ring. Belegte Plätze bleiben unverändert. Im Leerzustand und unter Einrichten.
  - **Einrichtungs-Prüfung** oben unter Einrichten: fehlende, umbenannte oder „nicht verfügbare“ Leistungssensoren, Einheit nicht W/kW, Sensor ohne state_class (dann bleibt der Strom-Reiter leer), Solar mit negativen Werten, Verbraucher mit negativer Leistung, fehlende Quelle sowie ein rechnerisch negativer Hausverbrauch (verdrehtes Vorzeichen bei Netz oder Akku). Antippen öffnet die betroffene Kachel.
  - **Kosten im Strom-Reiter:** Netzbezug, Einspeisevergütung, Ersparnis durch eigenen Solarstrom und der Vorteil durch Solar und Akku im gewählten Zeitraum – mit den Preisen aus Einstellungen → Haus → Preise (bei einem Preis-Sensor mit dem aktuellen Preis). Im Tablet-Modus zusätzlich **Vorteil heute** in der Seitenspalte.
  - **Bild teilen:** Knopf „Bild“ über dem Fluss-Bild speichert es als PNG mit Hausverbrauch, Herkunft, Datum und dem Hinweis „gemacht mit Strom & Wärme“ – auf iPhone und iPad direkt über das Teilen-Menü.
  - **Fire-Tablet schonen:** Im Tablet-Modus zeichnet der Hausfluss nur noch alle 5 Sekunden neu.
  - **Feinschliff der Optik:** Das Haus steht ohne Kasten als freier Herkunfts-Ring in der Mitte, der Hausverbrauch steht im Ring, der Tageswert als kleine Plakette schräg darüber; alle Linien enden genau am Ring (auch im Tablet-Modus). Kacheln ruhiger: Farbe nur als zarter Verlauf von oben und Licht hinter dem Bild statt kräftiger Tönung, ruhende Kacheln deutlich gedämpft. Der Hauptwert jeder Kachel ist größer und fetter, Nebenwerte zurückhaltender. Handy: Verbraucher-Liste als ruhige Karten statt Pillen mit Farbkante, Lichtbänder im Banner laufen nicht mehr hinter der großen Zahl, Knöpfe brechen nicht mehr um. Laufende Punkte mit leichtem Schein.

## [2026.11.3b5] - 2026-11-11

### Neu
- **Modul 19 · Neue Optik Stufe 2 (v0.7): Linien & Haus.**
  - **Leuchtlinien:** Die Stärke folgt der Leistung (dünn bei wenigen Watt, kräftig bei Kilowatt), aktive Linien haben einen Leuchtsaum, helle Punkte laufen in Flussrichtung. Ruhende Wege bleiben als feine gestrichelte Spur, damit das Bild seine Form behält. Neu unter Einrichten → Linien: **Einfarbig** (Standard) oder **Verlauf** von der Kachelfarbe zur Hausfarbe. Die Bewegung folgt der Einstellung „Animationen“ (Aus: ohne Punkte, Voll: Leuchtsaum pulsiert), im Tablet-Modus wie dort eingestellt.
  - **Haus mit Herkunfts-Ring:** Ein Ring um das Haus zeigt, woher der Hausverbrauch gerade kommt – Solar (gelb), Akku (violett), Netz (rot), Sonstige (grau). Berechnet aus den Kacheln mit „Liefert“ und „Beides“, erkannt am Bild oder Namen; Einspeisung und Akku-Laden werden zuerst vom Solarstrom abgezogen. Der Ring gleitet bei neuen Werten. Abschaltbar unter Haus bearbeiten → Herkunfts-Ring.
  - **Haus-Bild wählbar:** Haus, Haus mit Garage, Wohnung, Bungalow oder ein eigenes Foto (rund zugeschnitten). Die Fenster leuchten abends (nach Sonnenstand). Das Haus-Emoji 🏠 wird einmalig auf das HD-Haus umgestellt, mit „Alte Symbole behalten“ bleibt es.
  - **Bilder mit Zustand:** je Kachel „Läuft ab … W“ (Standard 10 W) für Trommel, Lampe und Co. und ein **Ladestand-Ring** um das Bild (automatisch aus dem ersten Wert in %, wählbar oder aus).
  - **Status-Punkt:** optional aus einer frei wählbaren Entität (z. B. Status der Waschmaschine): grün läuft, gelb wartet, rot Störung.
  - **Keine Daten:** Meldet der Leistungssensor „nicht verfügbar“, wird die Kachel grau mit rotem Punkt und „–“ statt einer leeren oder falschen Anzeige.
- **Modul 19 · Neue Optik Stufe 3 (v0.8): Banner & Themen.**
  - **Lichtband-Banner:** Links fließen die Quellen als Lichtbänder ins Haus, rechts gehen die Verbraucher ab – Farben aus deinen Kacheln, Breite nach Leistung. Das Haus trägt den Herkunfts-Ring, unter der großen Zahl zeigt ein Balken, wie viel gerade aus Solar, Akku und Netz kommt. Das Banner zeichnet nur alle 10 s neu (kein Flackern), abends dunkler mit Sternen. Unter Einrichten → Aussehen → Banner: **Lichtband** (Standard) oder **Einheitlich** wie in den anderen Modulen.
  - **Themen für das Fluss-Bild:** Nachtglas (Standard, türkiser Schimmer hinter dem Haus), Blaupause (Raster wie ein Bauplan), Sternenhimmel, Haus im Garten (Himmel und Wiese).
  - **Kachelform:** Kachel (Standard) oder **Rund** – nur Bild mit oberem und unterem Wert.
  - **Hell:** weiße Kacheln mit feinem Rand und farbiger Linie oben, kein Licht hinter dem Bild, kräftigere Linien.
  - **Handy neu** (unter 640 px Breite): **Fluss-Spalte** (Standard) – Quellen oben, Haus mit Ring in der Mitte, Verbraucher als Liste, ruhende hinter „+ N weitere“ – oder **Kachel-Raster** mit Haus-Karte oben und zwei Spalten ruhiger Kacheln mit Richtungspfeil. Das Brett gibt es weiter. Standard unter Einrichten → Aussehen → Handy-Ansicht, auf dem Handy pro Gerät mit „Ansicht“ umschaltbar.
  - **Tablet-Modus:** Wand-Ansicht ohne Banner. Quer: breite Kacheln (Bild links, Wert groß rechts) und rechts eine Spalte mit Herkunft jetzt und Überblick (Solar jetzt, Haus jetzt, Autarkie jetzt, Solar heute, Verbrauch heute, Akku). Hoch: das Brett oben, vier Werte als Felder darunter. Das Brett passt sich so an, dass es über dem Dock Platz hat. **Ruhebild** bei geöffnetem Hausfluss: Sternenhimmel mit Uhrzeit, Haus mit Herkunfts-Ring und Hausverbrauch, ohne Bewegung.
- **Modul 19 · Neue Optik Stufe 4 (v0.9): Hausfluss wird Vorabversion.** Weiterhin nur für Sponsoren.
  - **Strom-Reiter** (bisher Platzhalter): Tag · Woche · Monat · Jahr mit ‹ › wie in Modul 3. Oben Verbrauch, Anteil aus Solar, Autarkie und erzeugter Solarstrom. **Lichtsäulen:** Hausverbrauch pro Stunde (Tag), pro Tag (Woche, Monat) bzw. pro Monat (Jahr), gestapelt nach Herkunft Solar, Akku, Netz, Sonstige – Antippen zeigt die Werte. **Verbraucher mit Solar-Anteil:** jede Verbraucher-Kachel mit kWh im Zeitraum und wie viel davon aus Solar kam. Gerechnet wird aus der Langzeitstatistik der Leistungssensoren deiner Kacheln (Stunden-Mittelwerte, im Jahr Tageswerte), nach denselben Regeln wie der Herkunfts-Ring. Bewusst kein Sankey.
  - **Animationen „Voll“:** Waschmaschine, Trockner und Spülmaschine wackeln beim Laufen, die Lampe leuchtet, Solar strahlt, Heizgeräte glühen, Auto, Wallbox und Akku pulsieren beim Laden, Sterne funkeln im Banner und im Thema Sternenhimmel. „Dezent“ und „Aus“ wie bisher, „Bewegung reduzieren“ wird beachtet.
  - **Kacheln ziehen (W1):** Knopf „Anordnen“ über dem Fluss-Bild (Tablet und Desktop, nur Admins): Kachel mit Maus oder Finger auf einen freien Platz ziehen oder auf eine andere Kachel (tauscht). Alternativ antippen und dann den Ziel-Platz antippen.
  - **Vorlagen (W2):** „Einfamilienhaus mit PV und Akku“, „Wohnung mit Balkonkraftwerk“, „Mit E-Auto“ – ein Tipp legt passende Kacheln mit HD-Bildern auf freie Plätze, danach nur noch Sensoren zuordnen. Unter Einrichten → Vorlagen und beim ersten Start.
  - **Gruppen-Kachel (W3):** mehrere Leistungssensoren (z. B. alle Kühlschränke) als eine Kachel mit Summe; „×3“ am Bild öffnet die einzelnen Geräte mit ihren Werten.
  - **Tageswerte-Leiste (W4):** schmale Zeile unter dem Fluss-Bild – heute Solar, Verbrauch, Autarkie und Einspeisung. Abschaltbar unter Einrichten → Aussehen.
  - **Sponsor-Abzeichen (W7):** kleines „♥ Sponsor“ bzw. „Sponsor Max“ oben rechts im Lichtband-Banner (folgt der Einstellung „Abzeichen“ im Sponsor-Bereich).
## [2026.11.3b4] - 2026-11-11

### Behoben
- **Karten ohne Lücken:** Die Karten in Modul 1 bis 4 liegen jetzt wie Mauersteine. Ist eine Karte niedriger als ihre Nachbarin (zum Beispiel „Kosten und Vorteil“ neben dem Energiefluss), rutscht die nächste Karte in die Lücke darunter. Gilt auch nach dem Verschieben unter „Anpassen“; die Reihenfolge bleibt erhalten.
- **Modul 3 · Kosten und Vorteil:** Die Treppe passt ihre Höhe an die Werte an. Bei hohem Netzbezug (großer Minus-Balken) wurden der Betrag und die Beschriftung „Netzbezug“ verdeckt – jetzt ist unter dem tiefsten Balken immer Platz für den Betrag, die Symbolzeile steht darunter.
- **Modul 3 · Energie-Szene im Banner:** Das Bild behält jetzt sein Seitenverhältnis und wird nicht mehr oben und unten abgeschnitten (auf dem iPad fehlten Teile der Beschriftung bei Solar, Batterie und Auto). Die Werte an den Geräten sind größer, lange Namen wie „Photovoltaikanlage“ werden gekürzt, kein Schild ragt über den Bildrand. Ring und Text richten sich nach der tatsächlichen Bildbreite.
- **Modul 3 · Doppelring im Banner:** Innen stehen nur noch der Prozentwert und „Autarkie heute“ bzw. „gedeckt jetzt“ in größerer Schrift. Der Eigenverbrauch („☀ 46 % selbst genutzt“) steht als eigenes Schild unter dem Ring statt gequetscht im inneren Kreis; am Handy kurz „☀ 46 % selbst“ über dem Ring.

## [2026.11.3b3] - 2026-11-11

### Neu
- **Modul 1 · Luftentfeuchter „Nur mit PV-Überschuss“:** neue Betriebsart im Reiter Strom (bisher nur „Vorziehen“, bei dem die Obergrenze immer auch ohne Sonne gilt). Der Entfeuchter startet nur, wenn die Feuchte über der eingestellten Schwelle liegt **und** genug Solarstrom ins Netz fließt (sein eigener Verbrauch zählt mit). Start erst, wenn der Überschuss **2 Min.** anhält, Aus erst nach **5 Min.** ohne Überschuss – kurze Wolken schalten nicht. Er läuft bis zur Untergrenze, solange die Sonne reicht. **Schimmelschutz** (Standard ab 70 %): darüber läuft er auch ohne Überschuss. Optional zählt die **Ladeleistung der Hausbatterie** ab einem Ladestand (z. B. 90 %) als Überschuss. Anzeige „wartet auf Sonne“, „läuft · ☀ PV“, „Schimmelschutz“, „Warum?“ nennt Überschuss in Watt und die Wartezeit. Mindestlaufzeit und Sperrzeit gelten weiter.
- **Modul 3 · Neue Optik Stufe 2 (v1.4): Energiefluss HD.** Geräte als HD-Plaketten mit Leuchtring statt Kreisen mit Linien-Symbol (gleiche Symbole wie im Hausfluss, Modul 19). Das Balkonkraftwerk ist ein eigener kleiner Knoten, der in Solar fließt. Die Batterie zeigt ihren Füllstand im Symbol, unter 20 % rot. Das **Auto** erscheint als dritter Verbraucher neben Heizung und Warmwasser, wenn Modul 8 an ist (Ladeleistung aus dem Fahrzeug-Sensor oder der Wallbox). Linienstärke = Leistung, aktive Flüsse mit Leuchtsaum und laufenden Punkten (Tempo nach Leistung, folgt der Einstellung „Animationen“), inaktive Wege bleiben als feine graue Spur. **Antippen** eines Geräts zeigt die Werte im Zeitraum (kWh, Anteil Solar, Batterie geladen/entladen) mit Knopf zum passenden Modul. Für Sponsoren mit Modul 19: Knopf „Großansicht“.
- **Modul 3 · Hinweise mit Bild und Aktion:** jeder Hinweis mit HD-Symbol, Farbleiste und Knopf zum passenden Modul (nur wenn es an ist). Neu: **günstigster Strom des Tages** aus den Stundenpreisen des Preissensors (Tibber u. a.), bei Überschuss der Tipp zum ausgeschalteten Heizstab oder zum Auto, „Prüfen“ bei einer ausgefallenen Solaranlage.
- Schalter **„Energiefluss wie bisher“** unter Anpassen → Aussehen in Modul 3.
- **Modul 3 · Neue Optik Stufe 3 (v1.5): Energie-Szene im Banner.** Statt des Modul-Logos zeigt der Banner dein Haus: Solar auf dem Dach, Balkonkraftwerk am Geländer, Batterie mit Füllstand (unter 20 % rot, Blitz beim Laden), Strommast mit Linie grün bei Einspeisung und rot bei Bezug, Auto an der Wallbox (nur mit Modul 8). Werte stehen direkt am Gerät. Die Szene folgt den echten Flüssen: Linienstärke nach Leistung, laufende Punkte in Flussrichtung, Panels heller bei Überschuss. **Himmel und Wetter** wie in der Haus-Szene von Modul 1 (Sonnenstand, Wolken, Regen, Schnee, Nacht mit beleuchteten Fenstern). Bei **Woche, Monat, Jahr** oder vergangenen Tagen zeigt sie die **Summe** im Zeitraum, gekennzeichnet mit „Σ“. **Antippen führt hin:** Batterie → Modul 13, Auto → Modul 8, Solar → Modul 16, Strommast → Modul 14 (nur wenn das Modul an ist).
- **Handy:** die Szene als flacher Streifen über den Werten, ohne Beschriftung an den Geräten. **Startseite:** „Energie jetzt“ bekommt die Mini-Szene und eine Kachel „Haus“ mit dem Anteil aus Solar.
- Neue Schalter unter Anpassen → Aussehen in Modul 3: **„Energie-Szene im Banner“** (aus = Banner wie bisher), **„Werte an den Geräten“**, **„Auto zeigen“**.
- **Modul 3 · Neue Optik Stufe 4 (v1.6): Diagramme & Kosten.**
  - **Preisband** unter der Tageskurve: Stundenpreise aus dem Preissensor (Tibber u. a.) von günstig (grün) bis teuer (rot), relativ zum Tagesdurchschnitt; der Preis steht auch im Tooltip. Ohne Stundenpreise ausgeblendet.
  - **Woche, Monat, Jahr gespiegelt:** oben Solar (selbst genutzt + eingespeist), unten Netzbezug; der beste Tag bzw. Monat bekommt einen ★.
  - **Solar-Kalender:** im Jahr umschaltbar „Monate | Kalender“ – jeder Tag als Kästchen nach kWh, bester Tag mit ★, Tipp öffnet den Tag. Ein Abruf der Langzeitstatistik je Jahr, gemerkt bis Mitternacht.
  - **Kosten-Treppe** mit Symbolen (Netzbezug, Einspeisung, Selbst genutzt), Bilanz als eingerahmte Summe.
  - **Sparschwein** (neue Karte): Vorteil durch Solar seit Beginn der Aufzeichnung bzw. seit Inbetriebnahme. Mit freiwilligen **Anschaffungskosten** unter Anpassen → Aussehen zeigt ein Balken, wie viel der Anlage bezahlt ist. Braucht Energiezähler (kWh) für Solar und Einspeisung; gerechnet mit den heutigen Preisen.
  - **„Wohin der Strom heute geht“ als Ring** mit HD-Symbolen; das Auto aus Modul 8 als eigenes Ziel; „Haushalt und Rest“ lässt sich aufklappen und zeigt die Geräte aus Modul 4, der Rest bleibt „Sonstiges“.
  - **Bewegung:** Kacheln und Ring zählen beim Zeitraumwechsel kurz hoch (nicht bei Animationen „Aus“ oder „Bewegung reduzieren“).
- **Sponsor-Extra W7: Haus-Stile und Himmel-Themen** für die Haus-Szene in Modul 1 und die Energie-Szene in Modul 3: Haus-Stil Klassisch, Modern, Skandinavisch, Backstein, Mediterran; Himmel Natürlich, Pastell, Nordlicht (mit Polarlicht in der Nacht), Goldene Stunde. Klassisch und Natürlich bleiben für alle; die weiteren Stile mit aktivem Sponsor-Schlüssel. Einstellung unter Anpassen → Aussehen in Modul 1 und Modul 3.
- **Ruhige Animationen (Konzept K3/H2):** Energiefluss und Energie-Szene werden bei neuen Messwerten nicht mehr neu aufgebaut – Zahlen, Linienstärken und Füllstand werden im bestehenden Bild angepasst, die laufenden Punkte springen nicht mehr zurück. Neu gebaut wird nur, wenn sich die Lage ändert (z. B. Einspeisung → Bezug). Das Tempo der Punkte hat dafür drei Stufen.
- **Bewegung nur, wenn sichtbar:** Raumbilder, Haus-Szene, Energie-Szene und Energiefluss halten an, sobald sie aus dem Bild gescrollt sind.
- **Animationen im Tablet-Modus:** eigene Stufe, Standard **Aus** (Konzept: Wand-Tablets ohne Bewegung). Beide Einstellungen unter Anpassen → Aussehen in Modul 1 und Modul 3.

## [2026.11.3b2] - 2026-11-11

### Neu
- **Modul 3 (v1.3): Neue Optik Stufe 1 – Symbole & Kacheln** (Konzept „Modul 3 – Neue Optik“):
  - **Kacheln 2.0:** HD-Symbole statt Linien-Icons (Solar Dach mit kleinem Balkon-Symbol, wenn das Balkonkraftwerk liefert; Strommast mit rotem ↓ für Netzbezug und grünem ↑ für Einspeisung; Haus für den Verbrauch), leichter Farbschleier in Kachelfarbe, Verlauf als Fläche mit Farbverlauf und weißem Punkt „jetzt“, Achse 0–12–24 Uhr. Ausgewählte Kachel mit vollem Rahmen, hebt wie bisher die Kurve im Diagramm hervor.
  - **Vergleich als Plakette** oben rechts: grün = besser (mehr Solar, weniger Bezug und Verbrauch), rot = schlechter, grau = neutral (Einspeisung).
  - **Doppelring im Banner:** außen Autarkie (türkis), innen Eigenverbrauch (gelb, „☀ 48 % selbst“). Antippen schaltet wie bisher zwischen „Autarkie im Zeitraum“ und „gedeckt jetzt“ (dann innen der Eigenverbrauch jetzt).
  - **Preis-Skala:** „Strom jetzt 24,1 ct“ mit Plakette günstig, mittel oder teuer – relativ zum Tagesdurchschnitt, nicht zu festen Cent-Werten – und einer Skala mit Punkt. Braucht einen Preissensor mit Tageswerten (z. B. Tibber mit min/max/avg oder „today“), bei festem Preis ohne Skala.
  - **Kacheln wie bisher:** Schalter unter Einstellungen → Modul 3 → Anzeige.
- **Modul 1 (v1.8 Build 2): Raumbild für Messräume wählbar.** Unter „Raumbild &amp; Farbe“ gibt es jetzt auch für Messräume die Auswahl: das Messraum-Bild (Standard) oder einer der sieben Raumtypen (Wohnzimmer, Schlafzimmer, Bad, Kinderzimmer, Küche, Büro, Flur / Ankleide). Statt des Heizkörpers hängt dann der Sensor mit der aktuellen Temperatur an der Wand. Das gewählte Bild gilt auch in der Entfeuchter-Standortkarte und als Mini-Bild.
- **Haus-Szene in der Kopfkarte** (Konzept Teil A1/A2): Statt des Modul-Logos zeigt die Kopfkarte dein Haus im Schnitt mit den eigenen Räumen nach Etagen (aus den Gruppen; Namen mit OG/Dach oben, EG darunter, ohne Gruppen bis zu vier Räume je Etage, höchstens drei Etagen). Farbe = Zustand wie auf der Raumkarte, Zahl = Ist-Temperatur, offene Fenster klappen auf, heizende Räume zeigen Wärmewellen, der Schornstein raucht. Im Keller die Wärmequelle nach Brennstoff (Öltank, Pellets, Flüssiggas, Wärmepumpe oder Therme) mit Flamme, wenn geheizt wird; auf dem Dach PV-Module, wenn ein PV-Sensor gewählt ist – sie leuchten bei Überschuss. Der Himmel folgt Sonnenstand und Wetter: Morgen, Tag, Abend, Nacht mit Mond und Sternen, Wolken, Regen, Schnee und bei Frost Schnee auf Dach und Wiese. Antippen eines Raums springt zu seiner Karte (auch in eingeklappten Gruppen). Einstellungen → Darstellung → „Haus-Szene“ und „Tageszeit und Wetter“; aus = Modul-Logo wie bisher. Am Handy steht die Szene oben in der Kopfkarte. Detailliert gezeichnet: Ziegeldach mit Traufe, Dachrinne, First und Dachfenster, gemauerter Schornstein, Hauswand im Schnitt mit Dämmung und Geschossdecken, je Raum Deckenlampe in Zustandsfarbe, Holzboden, Fenster mit Sprossen und Bank sowie eine kleine Möbel-Silhouette nach Raumtyp, Temperatur als Plakette. Davor Garten mit Baum, Büschen, Zaun und Laterne (nachts an), darunter das Erdreich mit Kellerraum, Heizkessel und Vor- und Rücklauf in der Wand. Raumnamen werden in der Szene sinnvoll gekürzt (Kinderzimmer → Kinder, Wohnzimmer → Wohnen, Schlafzimmer → Schlafen, Ankleidezimmer → Ankleide), die Schrift passt sich der Breite an, und unter „Raumbild &amp; Farbe“ lässt sich ein eigener Kurzname (bis 12 Zeichen) eintragen. Am Handy zeigt die Szene das Haus größer (Garten seitlich angeschnitten) mit größerer Schrift.
- **Präsenzmelder je Raum** („Mensch im Raum = heizen auf … °C“): neuer Abschnitt in den Raumeinstellungen. Melder wählen (Präsenz-, Bewegungsmelder oder Sensor mit Personenzahl), Temperatur bei Anwesenheit und wie sie gilt: **Mindestens** (Standard, der Heizplan darf mehr vorsehen) oder **Genau**. Verzögerung „belegt nach“ (Standard 2 Min.) und „leer nach“ (Standard 15 Min.). **Leerlauf-Absenkung** (Standard aus): länger leer = Heizplan-Ziel um ein paar Kelvin gesenkt. Bei Abwesenheit, Urlaub und im Sommermodus ruht der Melder (umschaltbar), ausgeschaltete Thermostate bleiben aus (umschaltbar). Ohne Heizplan merkt sich der Raum die Solltemperaturen und stellt sie beim Gehen zurück. Fenster offen, „Heizung aus“ und laufender Elektroheizer haben wie beim Heizplan Vorrang. Anzeige: Zeile „Präsenz“ auf der Raumkarte (jemand da · seit …, Bewegung erkannt, leer seit … · −1,5 K), Person im Raumbild, in der Haus-Szene und im Grundriss, Zustand „Heizt · jemand da“, Hinweis im Heizplan-Band und Gründe unter „Warum?“. In der Kompakt-Liste als Chip (jemand da · mind. 21,0°, Bewegung erkannt, leer seit … · −1,5 K, ruht). „Seit …“ und „leer seit …“ werden gespeichert und laufen nach einem Neustart von Home Assistant weiter.
- **„Warum?“ als Zeitleiste** (Konzept D3): oben der Verlauf der letzten 12 Stunden aus Home Assistant (Fenster geöffnet/gekippt/geschlossen, Heizung pausiert/läuft wieder, Präsenz, Heizplan-Schaltpunkte), dann „jetzt“ mit Zustand und Temperatur, darunter was geplant ist (Lüften empfohlen bis … bzw. „Genug gelüftet“, Fortsetzen nach dem Schließen, nächster Heizplan-Punkt, Rückkehr bei Leerstand). Die bisherigen Gründe stehen darunter.
- **Grundriss als Wärmekarte** (Konzept Teil E1 mit W3): dritte Ansicht „Grundriss“ neben Kompakt und Detail. Der Grundriss kommt aus dem Baukasten von Modul 11 – einmal gezeichnet, in Modul 1 und 11 genutzt, mit Etagen-Umschalter. Räume als Fläche nach Temperaturskala, Zustand und Ist-Temperatur, Fenster als hellblaue Striche (offen oder gekippt = aufgeklappt mit Luftstrom, so viele wie Kontakte offen melden), Heizkörper als Balken (orange mit Wärmewellen = heizt, bernstein = pausiert), **Hinweis-Plaketten (W3)** für Frost, Schimmel, Batterie, offline, Kontakt und fehlenden Raumsensor. Räume werden über den Namen zugeordnet, sonst per Antippen („Raum zuordnen“, mit Mini-Raumbildern). Antippen eines Raums öffnet sein Menü „⋯“. Ohne Grundriss erklärt die Ansicht, wie man ihn in Modul 11 zeichnet (mit Knopf „Grundriss zeichnen“). Bewegung folgt der Einstellung Aus · Dezent · Voll.
- **Acht neue Raumbilder:** Esszimmer, Wintergarten, Keller / Hauswirtschaft (Waschmaschine und Trockner), Werkstatt / Hobby, Fitness, Dachboden, Garage (mit Auto und Sektionaltor) und **Carport / Außen** – eine Außen-Szene mit Himmel, Hauswand, Carport-Dach und Auto, bei Frost mit Schnee auf dem Dach, nachts mit Mond und Sternen. Garage und Carport haben keinen Heizkörper, beim Carport hängt der Sensor an der Stütze. Insgesamt 15 Raumbilder plus Messraum.
- **Raumtyp aus dem Namen** jetzt auch für die neuen Bilder (z. B. „Carport“, „Garage“, „Keller“, „Hauswirtschaftsraum“, „Dachboden“, „Werkstatt“, „Esszimmer“) und für Messräume: Ein Messraum „Carport“ zeigt automatisch das Carport-Bild, ohne passenden Namen bleibt das Messraum-Bild.
- **Menü „⋯“ im Messraum** mit „Messraum einstellen“ und „Raumbild &amp; Farbe“ – das Raumbild lässt sich so auch ohne „Anpassen“ ändern.

### Behoben
- **Modul 1 · Luftentfeuchter lief scheinbar immer:** War der Schalter (z. B. Steckdose) an, zeigte die Karte „an“ in Laufen-Farbe mit Luftstrom, auch wenn der Strom unter der Schwelle „läuft ab … W“ lag (z. B. 1,3 W bei „ab 6 W“). Jetzt heißt das **„Standby“**: kein Luftstrom, keine Laufzeit, und „Warum?“ erklärt „Steckdose an, das Gerät läuft aber nicht: 1,3 W, gezählt wird erst ab 6 W“. Leistungssensoren in kW werden für die Schwelle in W umgerechnet.
- **Modul 1 · Luftentfeuchter, Logik geprüft:**
  - **„Läuft nicht an“:** Ist das Gerät seit 15 Minuten eingeschaltet und soll laufen, zieht aber keinen Strom, zeigt die Karte „läuft nicht an“ mit Erklärung (startet nach dem Einschalten der Steckdose nicht von selbst, höhere Zielfeuchte am Gerät – oder, wenn es schon lief: Tank voll, Schwimmer ausgelöst) und schickt einmal am Tag eine Meldung (abschaltbar unter Meldungen).
  - **Entfeuchter als humidifier-Entität** ohne Leistungsmessung: „läuft“ kommt jetzt aus der Geräte-Aktion (drying/idle) statt nur aus dem Schalter.
  - **„seit …“ stimmt auch bei Schalten von Hand** oder durch das Gerät selbst; vorher blieb die Zeit des letzten Schaltens durch Modul 1 stehen. Mindestlaufzeit und Sperrzeit zählen ebenfalls ab dem echten Schaltzeitpunkt.
  - **Zielfeuchte am Gerät:** Neues Feld unter Gerät für Entfeuchter mit eigener Zielfeuchte (number, input_number, select oder humidifier). Solange Modul 1 den Entfeuchter laufen lassen will, stellt es die Zielfeuchte am Gerät auf das **Minimum** des Geräts (oder wahlweise auf die **Untergrenze** von Modul 1 als Rückfall, falls Modul 1 ausfällt). So hört das Gerät nicht früher auf als gewollt und steht nicht im Standby, während die Steckdose an ist. Gestellt wird höchstens alle 5 Minuten, „Warum?“ nennt den alten und neuen Wert.
  - **Tank-Sensor:** Meldet er nach „voll“ wieder leer, wird „Tank voll“ zurückgesetzt. Vorher kam die nächste Tank-voll-Meldung erst nach Antippen von „Tank geleert“.

## [2026.11.3b1] - 2026-11-11

Erste Testversion für 2026.11.3: Die Raumkarte 2.0 aus dem Konzept „Neue Optik für Modul 1“ (Teil B, D und G3).

### Neu
- **Modul 1 (v1.8): Raumkarte 2.0** – Bild oben, Zahl in der Mitte, Rest im Menü „⋯“.
  - **Raumbild** für sieben Raumtypen (Wohnzimmer, Schlafzimmer, Bad, Kinderzimmer, Küche, Büro, Flur / Ankleide). Licht, Fenster und Heizkörper zeigen den Zustand: heizt (orange, Wärmewellen), Ziel erreicht (türkis), Fenster offen oder gekippt (blau, Luft zieht herein), pausiert (bernstein), Absenkung (violett), Regelung aus (entsättigt). Nachts mit Mond und Sternen im Fenster.
  - **Raumtyp** wird aus dem Raumnamen (oder dem gewählten Symbol) vorgeschlagen und ist unter „Raumbild &amp; Farbe“ änderbar. Eigene Fotos bleiben erhalten und haben Vorrang, darüber liegt die Zustandsfarbe als Lichtschleier.
  - **Temperatur-Ring:** Ist-Wert groß, Punkt = Ziel, Farbe nach einer Temperaturskala aus den eigenen Heizplan-Temperaturen. Mit Raumsensor stehen Raum und Thermostat im Ring, bei mehr als 1,5 K Abweichung erscheint ein Hinweis.
  - **Heizplan-Band** mit Temperaturfarben, Strich für jetzt und den nächsten Schaltpunkten („Jetzt 18,0° · ab 06:00 22,5°“). Antippen öffnet den Heizplan.
  - **Fenster-Uhr:** Bei offenem oder gekipptem Fenster füllt sich ein Ring bis zur empfohlenen Lüftdauer (nach Außentemperatur), danach bernstein, beim Doppelten rot. Unten läuft „Lüften empfohlen: noch … Min.“ mit.
  - **Gekippt ≠ offen:** Meldet ein Fenstersensor „tilted“ oder „gekippt“ (z. B. Drehgriff-Sensoren), zeigt die Karte „gekippt“. Die Regelung behandelt das Fenster wie bisher.
  - **Hinweis-Plaketten** auf dem Bild statt Textzeilen: Batterie schwach, Gerät offline, Frostgefahr, Raumsensor fehlt.
  - **Menü „⋯“** mit Warum?, Bericht, Heizer-Bericht, Heizplan, Raumeinstellungen und Raumbild &amp; Farbe – weniger Knöpfe auf der Karte (besser auf Tablet und iPad).
  - **Elektroheizer und Luftentfeuchter** passend zur neuen Karte: Beide stehen im Raumbild (Heizer an der Wand mit glühenden Rippen und Sonne bei PV-Überschuss, Entfeuchter in der Ecke mit Tankanzeige und Luftstrom, wenn er läuft). Statt der großen Kästen gibt es je Gerät eine Kachel mit HD-Bild, Zustand und Balken – Stufen beim Heizer, Tank beim Entfeuchter, dazu „☀ PV“, „günstig“ oder „Nacht“, offene Standort-Bestätigung und Zahl der Hinweise. Antippen öffnet das Gerät mit allen Werten und Tasten wie bisher (Warum?, Standort ändern, Heute aus, Statistik, Tank geleert, Bericht). Der Schalter des Heizers bleibt direkt auf der Kachel, „Entfeuchter hierher stellen“ bleibt auf der Karte. Beide Geräte stehen auch im Menü „⋯“.
  - **Kompakt-Ansicht** mit Mini-Raumbild statt Raumsymbol, Messräume mit eigenem Bild (Sensor statt Heizkörper).
  - **Messräume** als Raumkarte 2.0: Bild mit Sensor (zeigt Temperatur und Luftfeuchte), Zustand „Im Wohlfühlbereich“, „Zu feucht“, „Zu kalt“ …, Ring für die Temperatur mit Wunschbereich, Zeilen für Luftfeuchte, Taupunkt und Min/Max heute, Entfeuchter als Kachel.
  - **Kompakt-Liste** in der neuen Optik: Fenster-Uhr bei offenem oder gekipptem Fenster, Zustandspunkt und Temperatur in der Farbe der Temperaturskala, Heizplan-Band mit Temperaturfarben.
  - **Gruppen:** Im Kopf zeigt ein kleiner Haus-Streifen den Zustand jedes Raums, eingeklappte Gruppen zeigen Mini-Raumbilder mit Temperatur und Zustand.
  - **Entfeuchter-Standortkarte** („Wo steht der Entfeuchter heute?“) und Standortwahl mit Mini-Raumbildern zum Antippen.
  - **PV-Heizer-Block** mit HD-Heizer, Mini-Raumbildern und Stufen-Balken je Raum.
  - **Leerzustand** „Noch keine Räume“ mit Raumbild.
  - **Bewegung** Aus · Dezent · Voll (Einstellungen → Darstellung), Standard Dezent. „Bewegung reduzieren“ am Gerät wird immer beachtet.

### Geändert
- Raumbilder werden nur neu gezeichnet, wenn sich der Zustand ändert – nicht bei jeder neuen Temperatur. So flackert nichts und die Bewegung läuft ohne Sprung weiter.
- Helle Ansicht: Raumbilder mit etwas dunkleren Wänden und Konturen an weißen Möbeln, das Licht wird nicht mehr überstrahlt.
- Raumluft auf der Karte nur noch, wenn es etwas zu tun gibt; die Luftfeuchte steht als eigene Zeile neben dem Ring.

### Wichtig beim Update
- Wer die bisherigen Karten möchte: Einstellungen → Darstellung → **Raumkarten wie bisher**.
- Nach dem Update Home Assistant neu starten und die Seite neu laden. Einstellungen, Räume und Fotos bleiben erhalten.

## [2026.11.2] - 2026-11-10

Zweite stabile Version im November: die neue Optik, ein komplett neues Modul 4 und die Sponsor-Lounge 2.0 mit Sponsor Max. Sie enthält alles aus den Testversionen 2026.11.2b1 bis 2026.11.2b14. Die Bedienungsanleitung ist komplett neu (Kapitel 23 „Neu in Version 2026.11.2“).

### Neu
- **Neue Optik:** HD-Bildsatz mit 38 Symbolen für Modul 1, 3, 4 und 19, gleich gut lesbar in hell und dunkel, mit Herkunfts-Ring und Prozentzeile. Alles abschaltbar mit „wie bisher“.
- **Modul 4 Gerätestrom (v1.5):** Geräte-Szene im Banner mit leuchtenden Kabeln nach Herkunft, Gerätekarten 2.0 mit Restzeit „noch ~ Min.“ und Startempfehlung mit „Erinnern“, Geräte-Seite mit Programm-Kurve, Durchlauf-Protokoll und typischem Lauf, bestes Startfenster als Bild mit Preisband, Startfenster aller Geräte, Standby in W und € im Jahr, Monatsziel, „Dein Jahr“ als Bild zum Teilen, Tablet-Wand, Bewegung (Aus · Dezent · Voll) und eine ruhige Liste am Handy.
- **Modul 19 Hausfluss (v0.6):** 24 HD-Bilder, die den Zustand zeigen, ruhige Kacheln, „Alte Symbole behalten“.
- **Anpassen in Modul 2, 3 und 4:** Karten verschieben und ausblenden wie in Modul 1, in Modul 4 auch die Geräte.
- **Modul 1 (v1.7):** Nachtmodus für den Luftentfeuchter (eigene Nachtzeit, nur bei hoher Feuchte oder ganz aus, Leise-Modus, Meldungen erst morgens) und „Zurückholen“ für fehlende Messräume.
- **Sensorsuche:** Suchfeld über allen Reitern, im Filter alle Räume und Integrationen.
- **Sponsor-Lounge 2.0:** eigene Seite mit Energie-Coach (jeden Montag drei Tipps mit Euro-Betrag), Monatsbericht „Dein Haus im Monat“ als Bild und Wunsch des Monats mit Live-Abstimmung auf GitHub.
- **Sponsor Max (3 Monate für 9 €):** Morgen-Briefing, Jahres-Poster, Woche voraus, Wächter, Was wäre wenn …, Haus-Autopilot I, Heizplan-Assistent und Beta-Kanal.

### Geändert
- **Beta-Freigabe:** Testversionen nach 2026.11.2 sind mit Sponsor Max sofort und als Sponsor 3 Tage nach Erscheinen nutzbar. Ist eine Testversion noch nicht freigegeben, zeigt das Panel statt der Module den Weg zurück zur letzten stabilen Version (als Sponsor mit Countdown bis zur Freigabe). Gerechnet wird mit der Internetzeit (von GitHub, sonst vom Versionsdienst von Home Assistant), nicht mit der Uhr des Rechners. Die Erscheinungszeit steckt zusätzlich geschützt im Build, falls GitHub nicht erreichbar ist. Heizung, Fenster-Automatik und alle Regeln laufen im Hintergrund weiter. Stabile Versionen sind für alle frei.
- **Modul 8:** Akkukapazität mit einer Nachkommastelle.
- **Sponsor-Bereich:** Die Danke-Liste ist entfernt.
- **Modul-Versionen** fortgeführt: Modul 1 1.7, Modul 2 1.1, Modul 3 1.2, Modul 4 1.5, Modul 8 0.5 Build 3, Modul 19 0.6 Build 3.

### Behoben
- Modul 1: Messräume verschwanden, wenn das Dashboard die Einstellungen nicht laden konnte. Das Backend behält jetzt fehlende Teile bei.
- Modul 1: Standort und Abwesenheits-Temperatur fielen auf die Grundwerte zurück.
- Modul 4: „Erinnern“ meldete immer „Das hat nicht geklappt“.
- Modul 8: Nach einer Phasenumschaltung endete die Ladung, weil die Wallbox kurz „fertig“ meldete.
- Modul 19: eigene mdi-Symbole mit „Mdi:“ (iPhone) wurden ignoriert.
- Einstellungen → Darstellung: Die Zeile „Startseite“ verschwand, wenn „Startseite verwenden“ aus war.
- Einstellungen → Verlauf: „Rückgängig“ traf nicht den gewählten Eintrag.

### Wichtig beim Update
- Nach dem Update Home Assistant neu starten und die Seite neu laden. Deine Einstellungen bleiben erhalten.
- Modul 4 merkt sich ab dieser Version Laufzeiten, Kurven, Standby und Jahreszähler. „noch ~ Min.“ erscheint je Gerät nach 3 neuen Läufen, Standby nach einigen Stunden.
- Wer die alte Optik möchte: Einstellungen → Modul 4 → Darstellung → Karten wie bisher, Einstellungen → Modul 19 → Alte Symbole behalten.

## [2026.11.2b14] - 2026-11-10

### Geändert
- **Sponsor-Bereich:** Die Danke-Liste ist entfernt – in der Lounge (Schalter „In der Danke-Liste nennen“), in „Sponsoren verwalten“ (Knopf „Danke-Liste kopieren“, Häkchen beim Anlegen und Sperren) und im Backend.
- **Sponsor Max:** Hinweis „3 Monate für 9 €“ auf „Sponsor werden“, in der Lounge, beim Anlegen eines Max-Sponsors und in der vorbereiteten Mail.
- **Beta-Versionen ab 2026.11.2:** Hinweis im Beta-Kanal („sofort mit Sponsor Max installierbar“), auf „Sponsor werden“ (Sponsor: 3 Tage nach Erscheinen, Max: sofort) und in der Lounge für Sponsoren.

## [2026.11.2b13] - 2026-11-10

### Neu
- **Modul 4 v1.5 – Stufe 4 der neuen Optik:**
  - **Geräte-Szene im Banner:** die drei wichtigsten Geräte (laufende, heute fertige, dann die mit den meisten Läufen; Kühlgeräte nicht) hängen an einer Stromleiste – gelb bei Solar, violett bei Batterie, rot bei Netz. Laufende Geräte bekommen ein leuchtendes Kabel und ihre Leistung als Plakette, fertige „fertig 12:27“, bereite „ab 11:30 ☀“. Links der Herkunfts-Ring; Antippen schaltet zwischen „heute“ und dem gewählten Zeitraum. In den Einstellungen abschaltbar (dann der bisherige Banner).
  - **Tablet-Modus:** quer eine Geräte-Wand mit sechs großen Kacheln (laufende zuerst, mehr Geräte mit ‹ ›), hoch die Liste. Ein gerade fertiges Gerät leuchtet 15 Minuten türkis. Antippen öffnet die Geräte-Seite.
  - **Bewegung** (nur Modul 4): Aus · Dezent · Voll – Kabel fließen, Fortschritt gleitet, bei „Voll“ leuchten Kabel und Plaketten. Im Tablet-Modus immer aus.
  - **W2 Standby** auf der Geräte-Seite: „Standby 1,8 W · 4,73 € im Jahr“ (gleitend über etwa 7 Tage gemessen, ab einigen Stunden Daten).
  - **W4 Monatsziel** „€ mit Sonne gespart“ als Fortschritt im Banner (Einstellungen, 0 = aus).
  - **W7 Dein Jahr:** „Mit Sonne gewaschen: 19 von 24“ je Gerät als Karte (unter „Anpassen“ verschiebbar) und als Bild zum Teilen. Gezählt wird ab Modul 4 v1.3, das laufende Jahr wird aus den gespeicherten Läufen vorbelegt.

## [2026.11.2b12] - 2026-11-10

### Neu
- **Modul 4 v1.4 – Stufe 3 der neuen Optik (ohne Rangliste):**
  - **Bestes Startfenster als Bild** auf der Geräte-Seite: Solarprognose als Fläche (6–22 Uhr), das beste Fenster so lang wie ein typischer Lauf mit dem Gerätebild, „jetzt“-Linie und Preisband von günstig bis teuer. Knöpfe „Um 11:30 erinnern“ und „Jetzt starten wäre 41 % Solar“, darunter die Quellen.
  - **Startfenster aller Geräte** auf einen Blick als eigene Karte (unter „Anpassen“ verschieb- und ausblendbar); Antippen öffnet das Gerät.
  - Bei gleichem Solar-Anteil (innerhalb von 3 %) gewinnt jetzt das günstigere Fenster (Tibber).
  - Ohne Modul 16 nutzt Modul 4 das Mittel der letzten 7 Tage aus deinem PV-Sensor (wird ab jetzt je Stunde gemerkt); ohne Tibber fällt das Preisband weg.
  - „Woher der Strom kam“ (Tag) zeigt die HD-Gerätebilder.

### Behoben
- **Sponsor-Lounge:** Das Symbol in den Einstellungs-Knöpfen von Haus-Autopilot und Wächter war zu groß und ragte aus dem Knopf. „Automatisch (Max 4)“ bricht nicht mehr um.

## [2026.11.2b11] - 2026-11-10

### Neu
- **Modul 4 v1.3 – Stufe 2 der neuen Optik (Konzept Modul 4):**
  - **Geräte-Seite** beim Antippen eines Geräts: großes Bild mit Herkunfts-Ring, Zustand mit „noch ~ Min.“, Anteile Solar/Batterie/Netz, Empfehlung mit „Erinnern“.
  - **Programm-Kurve** des laufenden oder letzten Laufs: Leistung je Minute, die Fläche nach Herkunft gefärbt; Abschnitte wie „Aufheizen“, „Heizen 2“, „Schleudern“ werden aus Leistungssprüngen erkannt (nur Hinweis). Kurven speichert Modul 4 ab dieser Version mit jedem Lauf (die letzten 6 je Gerät).
  - **Durchlauf-Protokoll** mit Anteils-Balken und Kosten, Antippen zeigt die Kurve des Laufs; Ausreißer („mehr als sonst“) sind markiert.
  - **Typischer Lauf** aus den letzten 10 Läufen: Ø Dauer, Ø Energie, Ø Kosten und „Mit Sonne gewaschen: 7 von 10 Läufen“. Ausreißer zählen nicht zum Durchschnitt.
  - **Handy (unter 640 px):** laufende Geräte oben als Karte mit Fortschritt, alle anderen als ruhige Zeilen (nach Kosten), Kennzahlen unter der Liste. Im Anpassen-Modus bleiben die Karten.

### Geändert
- **Modul-Versionen fortgeführt** (Einstellungen → Module, mit Änderungsliste): Modul 1 Fenster & Heizung 1.7 (Entfeuchter-Nachtmodus, Messräume), Modul 2 Warmwasser 1.1 (Anpassen), Modul 3 Energie 1.2 (Anpassen), Modul 4 Gerätestrom 1.3 (Anpassen, Läufe für den Coach, Geräte-Seite), Modul 8 Wallbox 0.5 Build 3 (Pause nach Phasenwechsel, Akku mit Nachkommastelle), Modul 19 Hausfluss 0.6 Build 3 (mdi-Symbol).

## [2026.11.2b10] - 2026-11-10

### Neu
- **Sponsor Max 2 – Woche voraus:** 7 Tage mit Sonne (heute und morgen aus Modul 16, danach aus der Bewölkung geschätzt), Wetter, Preisniveau (Tibber, soweit bekannt) und Heizbedarf, dazu Empfehlungen: bester Waschtag, Auto am Sonnentag laden, Akku vor trüben Tagen voll halten. Der beste Tag steht auch im Morgen-Briefing.
- **Sponsor Max 2 – Wächter:** vergleicht jedes Gerät aus Modul 4 mit den letzten 4 gleichen Wochentagen (ab +30 %, mit Euro), die PV mit der Prognose (ab −30 %), meldet einen stillen Wechselrichter bei Sonne und nachts offene Fenster. „7 Tage ignorieren“, Meldung aufs Handy, Funde auch im Morgen-Briefing.
- **Sponsor Max 2 – Was wäre, wenn …:** Rechner mit den Stundenwerten der letzten 12 Monate aus der Langzeitstatistik: größerer Akku und mehr PV – Ersparnis pro Jahr, Autarkie vorher/nachher, Netzbezug, Einspeisung, Monatsvergleich und „bezahlt nach ca. … Jahren“. Immer als Schätzung gekennzeichnet. Tibber, Wärmepumpe und Dämmung folgen.
- **Sponsor Max 3 – Haus-Autopilot I:** plant alle 15 Minuten die nächsten 24 Stunden für Geräte (bestes Sonnenfenster), Auto (heute nur Sonne statt Netz) und Warmwasser (PV-Überschuss nutzen). Stufen „Aus“, „Nur Vorschläge“ und „Mit Bestätigung“ (Ja/Nein in der Lounge oder am Handy). Not-Aus nimmt alles zurück. Abwesend und Urlaub haben Vorrang. „Automatisch“ kommt mit Max 4.
- **Sponsor Max 3 – Heizplan-Assistent:** aus der gelernten Aufheizzeit je Raum Vorschläge zum früheren Absenken (mit Ersparnis in Liter) oder früheren Aufheizen (Komfort). „Übernehmen“ ändert den Heizplan, „Rückgängig“ stellt ihn wieder her.
- **Sponsor Max 3 – Beta-Kanal:** Vorabversionen 30 statt 14 Tage früher (Sponsoren 14 Tage), neueste Testversion mit „In HACS öffnen“ und Rückmelde-Knopf mit Diagnose-Angaben (nur Version, Module, Browser).
- **Anpassen in Modul 2, 3 und 4:** wie in Modul 1 und auf der Startseite – Karten am Griff verschieben, mit dem Auge ausblenden, „Zurücksetzen“. In Modul 4 lassen sich zusätzlich die Geräte sortieren und ausblenden. Kopf und Zeitraum bleiben oben. Gespeichert für alle Nutzer, in Sicherungen enthalten.
- **Modul 1 Entfeuchter – Nachtmodus:** eigene Nachtzeit (z. B. 22–7 Uhr), nachts nur bei hoher Feuchte (eigene Grenze) oder ganz aus, kein Vorziehen bei PV oder günstigem Strom, Leise-/Schlafmodus des Geräts (wenn vorhanden) und Meldungen bis zum Morgen zurückhalten.
- **Sensorsuche:** Suchfeld über allen Reitern (Name, Entitäts-ID, Raum, Gerät, Hersteller). Im Filter werden alle Räume und Integrationen angezeigt, nicht nur die ersten 14 im Alphabet.
- **Modul 8:** Akkukapazität mit einer Nachkommastelle (z. B. 77,4 kWh), Eingabe direkt oder in 0,1er-Schritten.

### Behoben
- **Einstellungen → Darstellung:** Die Zeile „Startseite“ verschwand, sobald „Startseite verwenden“ aus war – damit ließ sie sich nicht mehr einschalten.
- **Modul 8 Phasenumschaltung:** Nach dem Umschalten (z. B. von 3 auf 1 Phase) meldet die Wallbox kurz „fertig“ (0 W). Das galt als „fertig geladen“, die Ladung wurde beendet. Jetzt gilt „fertig“ 5 Minuten nach dem Umschalten und 2 Minuten direkt nach dem Laden nur als Pause; die Phasen bleiben dabei, wie sie sind. Anzeige „kurze Pause“; „Ladeziel erreicht“ und das Ende des Schnellstarts erst, wenn das Auto wirklich fertig ist.
- **Modul 19 eigenes mdi-Symbol:** „Mdi:…“ mit großem Anfangsbuchstaben (iPhone) oder mit „_“ wurde still ignoriert, das alte Symbol blieb. Jetzt wird es vereinheitlicht (mdi:solar-panel), sonst gibt es einen Hinweis.

## [2026.11.2b9] - 2026-11-07

### Neu
- **Wunsch des Monats live:** Die Lounge zählt die 👍 an den Kommentaren der Abstimmung direkt auf GitHub (öffentlich, ohne Konto, höchstens einmal pro Stunde). Klappt das nicht, gelten die Zahlen aus `docs/wunsch.json`. Erste Abstimmung: Issue #7 (November 2026).

## [2026.11.2b8] - 2026-11-07

Testversion: Sponsor-Bereich 2.0, Stufe S3 – Energie-Coach, Monatsbericht und Wunsch des Monats.

### Neu
- **Energie-Coach (Sponsor):** jeden Montag um 6 Uhr bis zu drei Tipps aus den letzten 7 Tagen – feste Regeln, keine KI: Gerät lief mehrmals abends oder nachts aus dem Netz (mit Euro-Betrag, nur mit Solar), Fenster mehrmals länger als 20 Minuten offen (aus dem Verlauf von Home Assistant), Akku an mehreren Tagen schon vor 15 Uhr voll. Modul 4 merkt sich dafür ab jetzt die letzten Läufe mit Startzeit; in der ersten Woche zeigt der Coach „sammelt noch“.
- **Monatsbericht (Sponsor):** „Dein Haus im Oktober“ mit Haus-Szene, kWh Solar, Autarkie, gespartem Heizöl und Ersparnis durch eigenen Strom – aus der Statistik von Modul 3, den Tageswerten von Modul 1 und Modul 4. Als Bild teilen (Teilen-Menü am iPhone/iPad) oder speichern; Vormonate abrufbar. Werte ohne Daten fallen weg.
- **Wunsch des Monats:** Stand der Abstimmung aus `docs/wunsch.json` im Repo (nur lesend), „Auf GitHub abstimmen“ für Sponsoren, „Vorschlagen“ für Max.
- Coach und Monatsbericht stehen in der Lounge unter „Deine Extras“ mit Schalter und unter „Neu für dich“; auf „Sponsor werden“ tragen sie jetzt „NEU“.

## [2026.11.2b7] - 2026-11-07

### Behoben
- **Modul 1 Messräume verschwunden:** Konnte das Dashboard beim Öffnen die Einstellungen nicht laden (zum Beispiel während Home Assistant neu startet oder die App aus dem Hintergrund kommt), lief es mit leeren Standardwerten weiter. Die nächste Änderung am Aussehen (zum Beispiel ein Lab-Schalter) speicherte dann diese leeren Werte – die Messräume waren weg. Jetzt wird erst gespeichert, wenn die Einstellungen wirklich geladen sind; das Laden wird automatisch wiederholt.
- **Zusätzlicher Schutz im Backend:** Fehlt im gesendeten Layout ein Teil ganz (zum Beispiel die Messräume), bleibt der gespeicherte Stand erhalten.

### Neu
- **Messräume zurückholen:** Fehlen Messräume, die noch in der automatischen Sicherung stehen, zeigt Modul 1 einen Hinweis mit „Zurückholen“ – mit Symbol, Farbe und Foto, ohne Neustart. Alles andere bleibt, wie es ist.

## [2026.11.2b6] - 2026-11-06

### Behoben
- **Sponsor-Lounge:** „Licht & Lampen“ stand noch als Vorabversion unter „Neu für dich“ und der Schalter tat nichts. Licht ist inzwischen ein Addon (Einstellungen → Addons) und erscheint dort nicht mehr; auch die Zahl der Vorabversionen in der Begrüßung stimmt jetzt.

## [2026.11.2b5] - 2026-11-06

Testversion: Sponsor-Lounge und „Sponsor werden“ genauer nach dem Konzept Sponsor-Bereich 2.0.

### Geändert
- **Sponsor-Lounge:** oben „♥ Sponsor seit …“ und „Schlüssel gültig bis …“, große Begrüßung „Danke, dass du Strom & Wärme trägst.“ mit Haus-Szene, daneben „Neu für dich – vor allen anderen“ mit HD-Bildern und Schalter oder „Öffnen“. Darunter drei Spalten: Deine Extras (Schalterliste), Wunsch des Monats (Abstimmung folgt mit Stufe S3, bis dahin per Mail) und Dein Abzeichen.
- **Abzeichen:** zur Wahl Herz, Sonne, Schneeflocke und – für Max – goldener Stern; neuer Schalter „In der Danke-Liste (README) nennen“ (bereitet die Mail vor).
- **Sponsor werden:** Seite heißt „Sponsor-Bereich“ mit „Ich habe schon einen Schlüssel“ oben, Begrüßung mit Szene, „Das hat Strom & Wärme bei dir schon geschafft“ mit HD-Bildern, „So wirst du Sponsor“ in drei Spalten und acht Extras als Kacheln mit NEU, ★ MAX oder BALD.
- Was noch nicht gebaut ist (Energie-Coach, Monatsbericht, Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras, Wunsch des Monats), steht ehrlich mit „bald“ da.

## [2026.11.2b4] - 2026-11-06

Testversion: Sponsor-Lounge (Stufe S1), zwei Stufen mit Verwaltung (Stufe S2) und Sponsor Max 1. Alles, was frei ist, bleibt frei.

### Neu
- **Sponsor-Lounge:** eine eigene Seite statt des Dialogs, wie bisher über das Herz im Kopf, die Startseite und die Einstellungen. Mit Schlüssel: Begrüßung mit „seit“ und Gültigkeit, „Neu für dich“ mit den Vorabversionen und dem Datum, ab dem sie für alle kommen, alle Extras an einer Stelle zum Ein- und Ausschalten, Abzeichen und Name im Kopf. Ohne Schlüssel: „Sponsor werden“ mit dem, was die Integration dir schon gebracht hat (nur aus deinen Daten, ausblendbar), drei Schritten und den Extras als Kacheln mit Beispiel. Schlüssel, „Sponsoren verwalten“ und Entwickler-Zugang stehen unauffällig ganz unten.
- **Zwei Stufen:** ♥ Sponsor (Schlüssel 1 Jahr) und ★ Sponsor Max (nur monatlich, Schlüssel 3 Monate). Läuft Max ab, gilt bis zum Ende des Sponsor-Jahres automatisch wieder „Sponsor“. Bisherige Schlüssel gelten weiter als „Sponsor“.
- **Sponsor Max 1:** goldener Stern im Kopf, **Morgen-Briefing** (eine Meldung am Morgen zur gewählten Uhrzeit mit Sonne, günstigster Strom-Stunde, bester Startzeit der Geräte, Auto, Heizung und Fenster und Auffälligkeiten aus der Diagnose; Bausteine einzeln wählbar, optional Abend-Rückblick, „Probe senden“) und **Jahres-Poster** (dein Jahr aus Modul 1 und Gerätestrom, als Bild speichern oder in A3 drucken; Vorschau schon vor Dezember).
- **Verwaltung (nur für dich):** Stufe pro Schlüssel, Max-Schlüssel 14 Tage und Sponsor-Schlüssel 30 Tage vor Ablauf markiert, „Verlängern“ erzeugt Folgeschlüssel und Mail-Text, auf Wunsch einmal am Tag eine Meldung in Home Assistant, wenn Schlüssel bald ablaufen.

### Wichtig beim Update
- Home Assistant neu starten und die Seite neu laden.
- Das Morgen-Briefing ist ab Werk aus. Einschalten: Sponsor-Lounge → Deine Extras → Morgen-Briefing → Einstellen, dann einen Meldedienst wählen.

## [2026.11.2b3] - 2026-11-06

Testversion für 2026.11.2: Fehlerkorrekturen.

### Behoben
- Modul 4 (v1.2 Build 2): „Erinnern“ meldete immer „Das hat nicht geklappt“. Die Erinnerung wird jetzt gesetzt und kommt zur Startzeit über die Meldedienste von Modul 4.
- Einstellungen → Verlauf: „Rückgängig“ traf nicht den gewählten Eintrag.

### Neu
- **Sponsor-Bereich: Entwickler-Zugang zum Testen ausschalten.** Nur mit Entwickler-Schlüssel sichtbar: unter Sponsor-Bereich → Sponsoren verwalten → „Zum Testen“ der Schalter „Entwickler-Zugang aktiv“. Aus: Extras, Vorabversionen und Module nur für Sponsoren (z. B. Modul 19) sind gesperrt, so wie ohne Sponsoring. Die Verwaltung bleibt erreichbar, dort schaltest du ihn wieder ein. Der Zustand bleibt nach einem Neustart erhalten.

### Geändert
- Modul 19 (v0.6 Build 2): Aktive Kacheln heben sich deutlicher von ruhenden ab – kräftigeres Licht hinter dem Bild, Linie oben und leichter Schein. Ruhende Kacheln sind matter.

### Wichtig beim Update
- Home Assistant neu starten und die Seite neu laden.

## [2026.11.2b2] - 2026-11-06

Testversion für 2026.11.2 (Woche 1, Teil 2): die neue Optik in Modul 4 und Modul 19.

### Neu
- **Modul 4 Gerätestrom (v1.2 Build 1): Gerätekarten 2.0.** Jedes Gerät mit HD-Bild und Herkunfts-Ring (Solar, Batterie, Netz), darunter die Prozentzeile. Zustand „läuft“ (grün), „fertig“ mit Uhrzeit (türkis) oder „bereit“ (grau). Läuft ein Gerät, steht „noch ~ Min. · fertig ~ Uhr“ mit Fortschritt dabei, sobald es 3 Läufe gelernt hat (Median der letzten 10). Drei Felder für Kosten, Ersparnis und letzten Lauf. Startempfehlung „Am besten ab … starten“ nach der Solarprognose mit Knopf **Erinnern**: zur Startzeit kommt eine Meldung über die Meldedienste von Modul 4.
- **Modul 19 Hausfluss (v0.6 Build 1):** 24 HD-Bilder im Bildkatalog (Solar Dach, Balkon, Stromnetz, Akku, Wallbox, Auto, Haus, Warmwasser, Heizkörper, Wärmepumpe, Elektroheizer, Waschmaschine, Trockner, Spülmaschine, Kühlschrank, Herd / Küche, Pool / Pumpe, Licht, PC / Server, Steckdose, Entfeuchter, Prognose, Strompreis, Kosten). Die Bilder zeigen den Zustand aus den Werten der Kachel: Waschmaschine mit Wasser in der Trommel, sobald sie über 10 W zieht, Lampe leuchtet, Akku mit Füllstand aus dem %-Wert, Spülmaschine mit Tropfen.
- **Modul 4:** Karten mit Haken bei „fertig“, gelber Linie, wenn jetzt ein guter Startzeitpunkt ist, und roter Linie bei „keine Daten“.

### Geändert
- Modul 4: Prozentzeile statt Balken. Unter Einstellungen → Modul 4 → Darstellung holt **Karten wie bisher** die alten Karten zurück.
- Modul 19: ruhige Kacheln ohne farbigen Rahmen, die Farbe leuchtet nur hinter dem Bild und als feine Linie oben. Aktive Kacheln sind heller.

### Behoben
- Modul 1: Standort-Einstellungen (Home-Zone, Personen mit ihren Standortquellen) und die Temperatur bei Abwesenheit und Urlaub konnten auf die Grundwerte (16 °C, keine Home-Zone, keine Personen) zurückfallen. Das passierte, wenn „Zu Hause“, „Abwesend“ oder „Urlaub“ getippt wurde, bevor das Dashboard die Anwesenheit fertig geladen hatte. Jetzt werden nur noch die geänderten Werte gespeichert, alles andere bleibt. Solange die Anwesenheit lädt, speichert das Dashboard nichts und zeigt einen Hinweis.

### Wichtig beim Update
- Home Assistant neu starten und die Seite neu laden.
- Modul 1: Waren Standort oder Abwesenheits-Temperatur bei dir verstellt, unter Einstellungen → System → Sichern & Wiederherstellen eine Sicherung von vorher wählen und nur „Anwesenheit“ wiederherstellen (oder die Werte neu eintragen).
- Modul 4: Die Laufzeiten werden ab dieser Version gemerkt. „noch ~ Min.“ erscheint je Gerät nach 3 neuen Läufen, vorher steht „lernt die Laufzeit“.
- Modul 4: Die Startzeit der Empfehlung kommt aus Forecast.Solar (oder dem Prognose-Sensor aus Modul 16). Ohne Prognose bleibt die bisherige Empfehlung.
- Modul 19: Kacheln mit eingebauten Symbolen bekommen einmalig die neuen HD-Bilder, das Original wird gemerkt. Wer die alten möchte: Einstellungen → Modul 19 → **Alte Symbole behalten**. Emojis, mdi-Symbole und eigene Bilder bleiben unverändert.

## [2026.11.2b1] - 2026-11-06

Testversion für 2026.11.2 (Woche 1 der Roadmap). Im Dashboard ändert sich noch nichts sichtbar.

### Neu
- **Gemeinsame Grafik-Bibliothek (intern):** Ein HD-Symbolsatz mit 38 Symbolen für Modul 1, 3, 4 und 19 (Heizen & Raum, Energie, Geräte), gleich gut lesbar in hell und dunkel. Dazu Bausteine für den Herkunfts-Ring am Gerätebild, die Prozentzeile Solar/Batterie/Netz und die Restzeit „noch ~ Min.“ (erst ab drei gelernten Läufen). Alte Bild- und Symbolnamen lassen sich automatisch den neuen Symbolen zuordnen. Die Module nutzen die Bibliothek ab den nächsten Testversionen. Schalter „Neue Optik“ („wie bisher“) und „Modul 19: Alte Symbole behalten“ sind vorbereitet.

## [2026.11.1] - 2026-11-05

Erste stabile Version im neuen Versionsschema. Sie enthält alles aus den Testversionen 2026.1029.0b1 bis 2026.11.1b16. Die Bedienungsanleitung hat dazu das neue Kapitel 29 „Neu in Version 2026.11.1“.

### Neu
- **Einstellungen neu gedacht:** Bereiche statt einer langen Seite, gemeinsame Werte für alle Module zentral unter **Haus**, Suche nach Einstellungen und Sensoren, Änderungsverlauf mit Rückgängig, Prüfung mit „Beheben“ und Hilfe „?“ an jeder Stelle.
- **Messwerk und neue Sensorsuche:** Alle Sensoren aller Module an einer Stelle mit „genutzt in“, Live-Wert und Zustand, Zuordnen und Tauschen direkt dort. Bei jeder Sensorauswahl gibt es Vorschläge mit Begründung, eine Auswahl nach Raum und Filter statt langer Listen.
- **Addons:** Module lassen sich unter Einstellungen → Addons installieren, aktualisieren, pausieren und deinstallieren, aus dem signierten Katalog Maddog3010/strom-waerme-addons, mit Rücksprung auf die frühere Version. Müllabfuhr (Modul 17) und Licht & Lampen (Modul 18) sind jetzt Addons, neu ist Modul 21 Saugroboter (in Entwicklung).
- **Modul 1 Fenster & Heizung (v1.6 Build 1):** Messräume nur mit Temperatur und Luftfeuchte, Luftentfeuchter mit Regelung nach der Raumfeuchte, täglicher Standortbestätigung (Karte, Handy, NFC-Tag), „hierher stellen“, bis zu vier Geräten, Vorziehen bei PV-Überschuss oder günstigem Strom, Statistik und Meldungen. Dazu Regelung mit dem Raumsensor (Offset-Ausgleich, „Aus bei Ziel“, Regelung im Detail).
- **Modul 3 Energie (v1.1 Build 1):** Tag, Woche, Monat und Jahr mit Blättern, Bilanz in Euro, Autarkie-Ring, Kacheln mit Vergleich zur Vorperiode, Kosten als Treppe, Diagramme zum Antippen.
- **Modul 4 Gerätestrom (v1.1 Build 2):** Gerätetypen mit passenden Startwerten, Gerätekarten mit Laufzeit und Verlaufslinie, bis zu 15 Geräte statt 8.
- **Versionen:** Unter Einstellungen → System → Versionen stehen die letzten fünf Updates mit ihren Änderungen, die Modulversionen und eine Erklärung der Versionsnummer.

### Geändert
- **Neue Versionsnummern nach Jahr, Monat und Release** (2026.11.1, 2026.11.2 …). Testversionen tragen die Nummer des kommenden Updates mit b1, b2 … Der Update-Hinweis im Dashboard versteht alle bisherigen Schemata.
- **„Tags & Karten“ ist fest eingebaut** (Einstellungen → Haus → Tags & Karten) und kein Lab mehr. Neue Aktionen: Entfeuchter steht hier, Entfeuchter heute aus, Wassertank geleert und Melder geprüft (Modul 11).
- Uhrzeiten werden überall in zwei Feldern für Stunde und Minute eingegeben.
- Die Sicherung enthält jetzt auch Haus-Werte, Messräume, Luftentfeuchter, Messwerk und Tags.

### Behoben
- Die Mac-App von Home Assistant stürzte ab, wenn man auf ein Uhrzeit-Feld tippte.
- Modul 1: Nach dem automatischen „Abwesend“ schaltete die Anwesenheit nicht mehr zuverlässig auf „Zu Hause“ zurück.
- Modul 1: Personen mit eigenen Standortquellen wurden über die Personen-Entität fälschlich als „Zu Hause“ gezählt.
- Auswahlfelder klappten von selbst zu, wenn Home Assistant neue Werte meldete.

### Wichtig beim Update
- Nach dem Update Home Assistant neu starten und die Seite neu laden (Strg+F5, in der App ganz schließen und neu öffnen). Deine Einstellungen bleiben erhalten.
- Beim ersten Start werden gemeinsame Werte (Energiequellen, Preise, Wetterquelle) einmalig nach Einstellungen → Haus übernommen. Vorher wird automatisch gesichert. Unter Einstellungen → Haus zeigt „Was wurde übernommen?“ alles im Einzelnen.
- Wer die Labs „Müllabfuhr“ oder „Licht & Lampen“ an hatte, bekommt sie als Addon mit allen Einstellungen. Angelernte Tags aus „Tags & Karten“ bleiben erhalten.
- Wer eine Testversion von Ende Oktober nutzt (2026.1029.0b1 bis 2026.1030.0b5): HACS hält diese Nummern für neuer. Einmal in HACS über die drei Punkte „Neu herunterladen“ wählen und 2026.11.1 installieren.

## [2026.11.1b16] - 2026-11-04

Testversion (Beta): „Tags & Karten“ ist fest eingebaut.

### Geändert
- **„Tags & Karten“ ist kein Lab mehr, sondern fest eingebaut.** Du findest es unter Einstellungen → Haus → Tags & Karten und in der Einstellungs-Suche. Angelernte Tags, Rückmeldung und Protokoll bleiben erhalten. Tags werden jetzt immer ausgeführt, auch wenn das Lab vorher aus war. Der Sponsor-Vorlauf des Labs entfällt.
- **Luftentfeuchter: Die NFC-Tags am Stellplatz gehören jetzt zu „Tags & Karten“**, als Aktion „Entfeuchter steht hier“. Angelernt wird weiter bequem beim Entfeuchter unter Gerät → Standort. Für diese Tags gelten damit auch Personen, Zeitfenster, Rückmeldung und Protokoll. Ein Tag, das schon eine andere Aktion hatte, wird beim Anlernen umgestellt, mit Hinweis. Bereits beim Entfeuchter angelernte Tags werden beim Update übernommen.

### Neu
- **Neue Tag-Aktionen:**
  - Modul 1 · Luftentfeuchter: „Entfeuchter steht hier“ (Gerät und Raum), „Entfeuchter heute aus“ und „Wassertank geleert“ – zum Beispiel ein Sticker direkt am Gerät für den Tank.
  - Modul 11 · Sicherheit: „Melder geprüft“ für einen bestimmten Melder oder alle. Ein Sticker neben dem Melder, nach dem Test kurz scannen, und die Prüfung steht im Jahresprotokoll.
- Hinweise im Tag-Editor, wenn das zugehörige Modul aus ist oder Müllabfuhr und Licht nicht als Addon installiert sind.

## [2026.11.1b15] - 2026-11-04

Testversion (Beta) mit einer wichtigen Korrektur für die Mac-App.

### Behoben
- **Die Mac-App von Home Assistant stürzte ab, wenn man auf ein Uhrzeit-Feld tippte**, zum Beispiel beim Luftentfeuchter auf „Uhrzeit der Abfrage“. Das Auswahlrad für Uhrzeiten wird in der Mac-App (iPad-App auf dem Mac) nicht unterstützt. Alle Uhrzeiten werden jetzt in zwei kleinen Feldern für Stunde und Minute eingegeben („08 : 00“). Das gilt in allen Apps und Browsern für Luftentfeuchter, Heizplan, Raumeinstellungen, Urlaub (Vorheizen), Modul 2 Warmwasser, Modul 8 Wallbox, Modul 11 Ruhezeiten und Tags & Karten. Werte außerhalb des Bereichs werden begrenzt (z. B. 75 Minuten → 59).
- **Luftentfeuchter: Der Bereich „NFC-Tag am Stellplatz“ im Reiter „Standort“ ist jetzt immer zu sehen.** Bei einem noch nicht gespeicherten Gerät steht dort ein Hinweis, dass Tags nach dem Speichern angelernt werden.

## [2026.11.1b14] - 2026-11-04

Testversion (Beta) mit Schritt 3, 4 und 5 (NFC) des Luftentfeuchters in Modul 1.

### Neu
- **Modul 1 (v1.5): Luftentfeuchter – Schnellumzug und mehrere Geräte.**
  - **„Hierher stellen“** auf jeder Raumkarte mit Luftfeuchte-Sensor, auch bei Messräumen. Ein Tipp setzt den Standort um, der Tag gilt damit als bestätigt.
  - **Bis zu vier Geräte**, jedes mit eigenem Standort, eigener täglicher Abfrage, eigenen Zielwerten und eigener Statistik. Einstellungen → Modul 1 → Luftentfeuchter zeigt die Geräteliste mit „Gerät hinzufügen“.
- **Modul 1: Luftentfeuchter – Strom und Statistik.**
  - **Vorziehen bei PV-Überschuss oder günstigem Strom** (Reiter „Strom“): Der Entfeuchter startet dann schon über einer niedrigeren Schwelle (Standard 57 %) und trocknet vor. Die Obergrenze gilt immer. Überschuss aus dem Netz-Sensor, Strompreis aus Einstellungen → Haus.
  - **Statistik** für Heute, 7 Tage, Monat und Jahr: Laufzeit, Strom (gemessen oder mit der Nennleistung geschätzt), Kosten zum jeweiligen Strompreis, entfeuchtete Menge (Liter pro Stunde) und Tage pro Raum.
  - **Meldungen** auf der Raumkarte und an die Handys des Geräts: Tank voll, Feuchte bleibt trotz Betrieb zu hoch (nach einstellbaren Stunden), Standort fehlt, Filter reinigen nach Betriebsstunden (mit „Filter gereinigt“). Jede Meldung kommt einmal je Anlass.
  - **Ereignis `fenster_heizung_entfeuchter`** bei Start, Stopp, Tank voll und Standortwechsel für eigene Automationen.
- **Modul 1: Luftentfeuchter – NFC-Tag am Stellplatz.** Je Raum lässt sich ein NFC-Tag anlernen (Einstellungen → Modul 1 → Luftentfeuchter → Gerät → Reiter „Standort“). Hältst du das Handy mit der Home-Assistant-App daran, steht das Gerät dort und der Standort gilt für heute als bestätigt, im Verlauf als „per NFC-Tag bestätigt“. Ein Tag gehört genau einem Gerät und Raum. Funktioniert auch ohne das Lab „Tags & Karten“. Ist ein Tag dort schon mit einer Aktion belegt, kommt ein Hinweis.

### Geändert
- Die bisherigen Daten des Entfeuchters (Standort, Verlauf, Laufzeit) werden beim Update übernommen.
- Benachrichtigungen enthalten jetzt die Geräte-ID in den Tasten. Ältere Benachrichtigungen funktionieren weiter.

## [2026.11.1b13] - 2026-11-04

Testversion (Beta) mit Schritt 2 des Luftentfeuchters in Modul 1.

### Neu
- **Modul 1 (v1.4): Luftentfeuchter – tägliche Standortbestätigung.** Einmal am Tag wird bestätigt, in welchem Raum der Entfeuchter steht. Bis zur Antwort gilt der Raum von gestern.
  - **Standort-Karte:** Ab der eingestellten Uhrzeit (Standard 8:00) erscheint in Modul 1 „Wo steht der Luftentfeuchter heute?“ mit Kacheln der Räume und ihrer Luftfeuchte. Der Raum von gestern ist vorgewählt. Dazu „Bestätigen: …“, „Heute nicht in Betrieb“ und „Verlauf ansehen“.
  - **Erinnerung am Handy:** Benachrichtigung über die Home-Assistant-App mit Tasten für bis zu drei Räume (zuerst der von gestern, dann die meistgenutzten). Ein Tipp auf eine Taste bestätigt den Standort, ein Tipp auf die Nachricht öffnet das Dashboard. Auf Wunsch nur, wenn jemand zu Hause ist. Mit Test-Abfrage in den Einstellungen.
  - **Ohne Antwort** bis zur eingestellten Uhrzeit (Standard 12:00): „Wie gestern“ (Raum von gestern wird übernommen), „Pausieren“ (Entfeuchter bleibt aus, bis jemand bestätigt) oder „Nur Hinweis“ (läuft wie gestern, die Karte erinnert weiter).
  - **Standortverlauf:** Raum und Art der Bestätigung je Tag, Laufzeit des Tages und Tage pro Raum der letzten 14 Tage.
  - **Raumkarte:** Der Entfeuchter-Kasten zeigt, ob der Standort heute bestätigt ist, mit Link zum Verlauf.
  - **Einstellungen:** Reiter „Standort“ mit Uhrzeit, „nur wenn jemand zu Hause ist“, Frist und Verhalten ohne Antwort, Räumen zur Auswahl und Handys, alles ohne Aufklappmenüs. Zwischendurch ändern geht jederzeit, die Regelung folgt sofort.

## [2026.11.1b12] - 2026-11-04

Testversion (Beta) mit Phase 3 des Addon-Konzepts: Müllabfuhr und Licht sind jetzt Addons.

### Neu
- **Modul 17 Müllabfuhr (v0.1.0 Build 1) als Addon:** Abholtermine, Tonnen-Ampel, Erinnerung, Ansage, Licht und Kosten wie bisher, jetzt unter Einstellungen → Addons installierbar, pausierbar und über den Katalog aktualisierbar.
- **Modul 18 Licht & Lampen (v0.1.0 Build 1) als Addon:** Lampen nach Räumen, Szenenknöpfe und Hinweis bei langem Licht wie bisher.
- **Automatischer Umzug:** Wer das Lab „Müllabfuhr“ oder „Licht & Lampen“ an hatte, bekommt das Addon beim ersten Start einmal automatisch, das Lab wird ausgeschaltet. Alle Einstellungen bleiben erhalten.

### Geändert
- Müllabfuhr und Licht stehen nicht mehr unter Labs, sondern unter Einstellungen → Addons. Das Dashboard ist dadurch rund 38 kB kleiner.
- Addons können Module mitbringen, die vorher im Kern lagen, samt ihrem bisherigen Speicher.

## [2026.11.1b11] - 2026-11-04

Testversion (Beta): Addons sind jetzt Teil der Einstellungen.

### Neu
- **Addons in den Einstellungen:** Unter Module stehen aktive Addons neben den anderen Modulen, unter Addons hat jede Zeile den Knopf „Einstellungen“.
- **Suche findet Einstellungen von Addons** und öffnet gleich den passenden Reiter.
- **Messwerk zeigt die Sensoren der Addons** mit „genutzt in“ und dem Weg zur Einstellung. Jedes Addon meldet seine Sensoren selbst.
- **Modul 21 Saugroboter (v0.1.2 Build 1):** Einstellungen in den Haupteinstellungen, Suche nach Roboter, Räumen und Meldungen, Roboter-Sensoren im Messwerk.

### Behoben
- Die Einstellungen eines Addons waren außerhalb seiner Seite ohne Gestaltung.

## [2026.11.1b10] - 2026-11-04

Testversion (Beta) mit zwei Fehlerbehebungen für Addons aus dem Katalog.

### Behoben
- **Installieren aus dem Katalog brach mit „Die Größe der Datei stimmt nicht mit dem Katalog überein“ ab.** Beim Herunterladen wurde nur der erste Datenblock gelesen. Jetzt wird die Datei vollständig geladen und danach wie bisher auf Größe und Prüfsumme geprüft.
- **Der Reiter Katalog zeigte bei nicht installierten Addons die mitgelieferte Version** statt der neueren aus dem Katalog. Jetzt steht dort die Version, die du beim Installieren bekommst, mit „aus dem Katalog“.

## [2026.11.1b9] - 2026-11-04

Testversion (Beta) mit einer Fehlerbehebung in Modul 1.

### Behoben
- **Modul 1 Fenster & Heizung (v1.3 Build 2): Anwesenheit schaltet wieder auf „Zu Hause“ zurück.** Nach dem automatischen „Abwesend“ machte jede gespeicherte Einstellung (Absenk-Temperatur, Personen, Standort) daraus ein „Abwesend von Hand“, das nie mehr von selbst zurückging. Einstellungen ändern den Modus jetzt nicht mehr.
- **Von Hand „Abwesend“** endet, sobald danach jemand nach Hause kommt. **Von Hand „Zu Hause“**, obwohl niemand da ist, wechselt erst nach der eingestellten Wartezeit wieder auf abwesend.
- Das Dashboard lädt die Anwesenheit jede Minute nach. Ein lange offenes Fenster zeigt keinen veralteten Stand mehr und kann ihn beim Speichern nicht zurückschreiben.

## [2026.11.1b8] - 2026-11-04

Testversion (Beta): Addons kommen jetzt aus einem signierten Katalog auf GitHub.

### Neu
- **Addon-Katalog** Maddog3010/strom-waerme-addons: Die Integration prüft ihn beim Start und einmal am Tag, unter Einstellungen → Addons auch mit „Jetzt prüfen“. Ohne gültige Unterschrift wird nichts angeboten.
- **Updates für Addons unabhängig von der Integration:** Reiter Updates mit „Was ist neu“, Größe und Prüfung. Vor dem Entpacken werden Unterschrift, Größe und SHA-256 der Datei geprüft.
- **Rücksprung:** Die bisherige Version bleibt liegen. Startet eine neue nicht, läuft automatisch wieder die alte, von Hand mit „Zurück zu …“.
- **Addons direkt aus dem Katalog installieren**, auch wenn sie nicht in der Integration mitgeliefert sind. Sie liegen in config/strom_waerme_addons und überstehen HACS-Updates.
- **Übersicht der Einstellungen:** Hinweis auf verfügbare Addon-Updates und auf Addons, die nicht laufen.

### Geändert
- Ohne Internet laufen installierte Addons weiter, der letzte gültige Katalog bleibt stehen.

## [2026.11.1b7] - 2026-11-03

Testversion (Beta) mit dem neuen Addon-System und dem ersten Addon, Modul 21 Saugroboter.

### Neu
- **Addons:** Module lassen sich unter **Einstellungen → Addons** installieren, pausieren, fortsetzen und deinstallieren, ohne Home Assistant neu zu starten. Reiter Installiert, Katalog und Updates, Steckbrief vor dem Installieren (Ablage, Größe, benötigte Version, Internet). Beim Deinstallieren wählst du, ob deine Daten bleiben. Ein fehlerhaftes Addon stört den Rest nicht und wird nach wiederholten Fehlern pausiert.
- **Ablage der Addons:** mitgeliefert im Ordner `addons/` der Integration oder in einem eigenen Ordner `strom_waerme_addons` in der Konfiguration, der HACS-Updates übersteht. Das Laden aus einem eigenen GitHub-Repository folgt.
- **Modul 21 Saugroboter (v0.1.0 Build 1):** erstes Addon, in Entwicklung. Roboter-Karte mit Fortschritt, Akku, Raum, Zeit und Fläche, Start/Pause, Zur Station, Finden.
- **Modul 21 Saugroboter (v0.1.0 Build 1):** Raum-Kacheln mit „zuletzt gereinigt“ und Ampel, Räume antippen und reinigen lassen oder alle fälligen auf einmal. Räume über die Bereichs-Zuordnung von Home Assistant (ab 2026.3) oder bei Roborock über den Namen.
- **Modul 21 Saugroboter (v0.1.0 Build 1):** Karte des Roboters, Woche mit allen Fahrten der letzten 7 Tage (auch aus der App des Herstellers), Verschleißteile, Kachel und Hinweise auf Start und Tablet, Meldung wenn der Roboter Hilfe braucht.

## [2026.11.1b6] - 2026-11-03

Testversion (Beta) mit der neuen Sensorsuche im Messwerk (S1, S2, S4) und Zuordnen direkt im Messwerk.

### Neu
- **Sensorsuche ohne lange Liste**, überall wo ein Sensor gewählt wird (Haus, Raumeinstellungen, Module, Messwerk), in drei Reitern:
  - **Vorschläge (S1):** die drei besten Treffer als Karten mit Live-Wert, Trefferquote und Begründung („im Bereich Bad · Name passt · %“). Ein Tipp auf „Passt“ übernimmt. Sensoren, die schon für etwas anderes genutzt werden oder am Heizkörper messen, rutschen nach unten.
  - **Nach Raum (S2):** Bereiche aus Home Assistant als Kacheln (der passende Raum ist markiert), dann die Geräte mit Hersteller, dann ihre Werte.
  - **Filter (S4):** Einheit, Raum und Integration als Chips antippen, die Liste wird mit jedem Tipp kürzer.
- **Messwerk: Zuordnen und Tauschen direkt im Messwerk** für Haus-Werte (Energiequellen, Ladestand, Preise, Wetter, Außentemperatur, Wind), Raumeinstellungen in Modul 1 (Fenster und Thermostate auch hinzufügen), Modul 2, Modul 4 und Modul 8. Gilt sofort für alle Module, die den Sensor nutzen, mit Verlauf und Rückgängig.
- **Offene Aufgaben im Messwerk:** fehlen wichtige Haus-Sensoren (Solar, Netz, Batterie, Ladestand, Außentemperatur, Zähler), stehen sie mit „Zuordnen“ in der Liste.

### Geändert
- Das Suchfeld in der Sensor-Auswahl entfällt. Nach Namen suchen geht weiter über die Suche oben in den Einstellungen.

## [2026.11.1b5] - 2026-11-03

Testversion (Beta) mit dem Messwerk, Stufe M1: alle Sensoren der Module 1–19 an einer Stelle.

### Neu
- **Einstellungen → Messwerk.** Jeder Sensor, der irgendwo in der Integration eingestellt ist, erscheint hier einmal mit seiner Aufgabe („Netzleistung“, „Fenster · Bad“, „Speicher oben“), Live-Wert, Zustand und den Nummern der Module, die ihn nutzen. Gesammelt wird aus Haus, Räumen, Messräumen, Thermostat-Batterien, Modul 2, 4, 8, 9, 11, 16, 17, 18, 19, Luftentfeuchter, Tags, Tablet-Modus und Personen.
- **Genutzt in:** Ein Tipp auf einen Sensor zeigt, in welchen Modulen er wofür verwendet wird (ausgeschaltete Module grau), wann er zuletzt einen Wert geliefert hat und wo er eingestellt wird, mit Sprung dorthin.
- **Gruppen und Filter:** Strom, Klima, Fenster & Türen, Wetter, Wasser & Wärme, Geräte, Fahrzeug, Sicherheit, Alltag, Personen. „Probleme“ zeigt nur Sensoren ohne Wert, mit falscher Einheit oder die in Home Assistant fehlen.
- **Hinweise des Messwerks:** zum Beispiel ein eigener Außensensor in einem Raum, der vom Haus abweicht, oder ein Sensor, von dem viele Module abhängen.
- **Prüfung in der Übersicht** meldet Sensorprobleme jetzt einmal je Sensor für alle Module statt je Modul.
- **Suche** findet auch Sensoren nach Name oder Entity-ID („tibber“ zeigt Netzleistung und Strompreis mit ihren Modulen).
- Eigener Speicher mit Schema-Version, der sich merkt, wann ein Sensor zuletzt geliefert hat. Ist in den Sicherungen enthalten.

### Hinweis
- In M1 liest das Messwerk nur. Eingestellt wird weiter an der angezeigten Stelle. Zuordnen und Tauschen direkt im Messwerk folgen mit M2 und M3.

## [2026.11.1b4] - 2026-11-03

Testversion (Beta) mit Stufe 3 des neuen Aufbaus der Einstellungen: Katalog, Suche, Verlauf mit Rückgängig, erweiterte Prüfung, Hilfe an der Stelle und Modul 1 mit Reitern.

### Neu
- **Suche in den Einstellungen.** Oben über den Bereichen (am Handy über der Liste). „Preis“ findet Bezugspreis, Einspeisevergütung und Stundenpreis-Sensor mit Pfad und aktuellem Wert, ein Tipp springt zur Stelle. Gesucht wird auch nach Stichworten wie „Tibber“, „Akku“ oder „Balkon“.
- **Änderungsverlauf mit Rückgängig.** Jede Änderung an allgemeinen Einstellungen, Haus-Werten, Modulen und Modul 2 wird mit Benutzer und Zeit gemerkt (die letzten 50). Unter System → Änderungsverlauf lässt sich jede Zeile einzeln mit ↶ zurücknehmen. Die Übersicht zeigt die letzten drei Änderungen.
- **„Gespeichert · Rückgängig“** erscheint nach jeder Änderung für 10 Sekunden.
- **Prüfung mit Regeln:** Zusätzlich zu Sensoren ohne Wert prüft die Übersicht jetzt, ob die Einheit passt (Leistung in W oder kW, Ladestand in %, Preis in ct oder €, Außentemperatur in °C) und ob das Vorzeichen des Netzes plausibel ist. Jeder Hinweis hat „Beheben“ und springt zur passenden Einstellung.
- **Hilfe an der Stelle:** „?“ an vielen Einstellungen erklärt kurz, was sie bewirkt, zeigt den aktuellen Wert und führt zur Einstellung oder zur Bedienungsanleitung.
- **Einstellungs-Katalog:** Alle wichtigen Einstellungen sind einmal beschrieben (Name, Bereich, Ebene, Einheit, Hilfe, Prüfregel). Daraus entstehen Suche, Hilfe, die Namen im Verlauf und die Prüfung.

### Geändert
- **Modul 1 · Einstellungen mit Reitern** statt Abschnitten zum Aufklappen: Regeln (Sommermodus, wetterabhängige Absenkung), Elektroheizer und Geräte (Luftentfeuchter, Ventile & Batterien), dazu Labs, wenn eingeschaltet. Die anderen Module folgen nach und nach.
- Hinweise der Prüfung, die etwas zu tun haben, heißen jetzt „Beheben“ statt „Öffnen“.

## [2026.11.1b3] - 2026-11-03

Testversion (Beta) mit Stufe 2 des neuen Aufbaus der Einstellungen: gemeinsame Werte liegen zentral im Haus.

### Neu
- **Haus-Werte zentral.** Energiequellen (Solar, zweite Anlage, Netz mit Vorzeichen, Hausverbrauch, Batterie, Zähler), Batterie-Ladestand, Preise & Tarif (Bezugspreis und Einspeisevergütung, Festwert oder Sensor) und Wetterquelle (Wetter, Außentemperatur, Wind, amtliche Warnungen) haben einen eigenen Speicher „Haus“. Alle Module lesen sie von dort.
- **Einstellungen → Haus** mit eigenen Seiten für Energiequellen, Preise & Tarif und Wetterquelle: jeder Sensor mit Live-Wert, „Gilt für Modul …“, Prüfung von Vorzeichen und fehlenden Werten, „Bearbeiten“.
- **Einmalige Übernahme** beim ersten Start aus Modul 1, Modul 3, der Darstellung und Modul 9. Vorher wird von jedem betroffenen Bereich automatisch eine interne Sicherungskopie angelegt. Haben Modul 1 und Modul 3 verschiedene Netz-Sensoren genutzt, gilt Modul 3, und die Übersicht weist darauf hin. „Was wurde übernommen?“ zeigt alles im Einzelnen.
- **Schema-Versionen:** Der Haus-Speicher trägt eine Versionsnummer. Spätere Updates wandeln alte Stände gezielt um, statt Standardwerte einzusetzen.

### Geändert
- Modul 1 (PV-Überschuss, Strompreis), Modul 3, die Darstellung und Modul 9 zeigen an diesen Stellen einen Verweis „🏠 Haus“ statt eigener Auswahl. Netz-Sensor und Vorzeichen sind für Modul 1 und Modul 3 jetzt immer gleich.
- Ältere Fenster und Browser mit alter Oberfläche dürfen die Werte weiter an der alten Stelle ändern: Die Änderung wird ins Haus übernommen und an alle Module verteilt.
- Die Datei-Sicherung enthält die Haus-Werte. Ältere Sicherungen werden wie bisher eingelesen und ins Haus übernommen.

### Behoben
- Die Prüfung erkannte einen Strompreis-Sensor ohne Wert nicht, und Modul 3 zeigte den aktuellen Strompreis im Banner nicht an.

## [2026.11.1b2] - 2026-11-03

Testversion (Beta) mit dem neuen Messraum und dem Luftentfeuchter in Modul 1.

### Neu
- **Modul 1 (v1.3): Messraum.** Ein Raum nur zum Messen, ohne Thermostat und ohne Fenstersensor, zum Beispiel für Keller, Dachboden, Gästezimmer oder Vorratsraum. Er zeigt nur Temperatur und Luftfeuchte und steuert nichts. Ein Sensor genügt.
  - **Anlegen:** In Modul 1 unten „Raum hinzufügen“ → „Nur Messwerte“: Name, Temperatursensor, Luftfeuchte-Sensor und optional ein Batterie-Sensor. Es werden nur passende Sensoren vorgeschlagen. Ist ein Sensor schon in einem anderen Raum eingetragen, kommt nur ein Hinweis. Heizungsräume legst du wie bisher über Geräte & Dienste oder den Einrichtungsassistenten an.
  - **Vorschläge:** Bereiche in Home Assistant mit Temperatur- oder Feuchtesensor, aber ohne Thermostat, erscheinen im Dialog und im Einrichtungsassistenten mit „Als Messraum hinzufügen“.
  - **Anzeige:** eigene, kleinere Karte unter den Heizungsräumen. Grün im Wohlfühlbereich (Standard 18 bis 24 °C und 40 bis 60 %), blau zu kalt, gelb zu warm, zu feucht oder zu trocken. Min und Max von heute aus dem Verlauf von Home Assistant. „Keine Daten“ mit gestricheltem Rahmen, wenn der Sensor ausfällt; graue Zahl mit „vor X Std.“, wenn er sich länger nicht meldet (Standard 60 Min.). Unplausible Werte werden nicht gezeigt. Taupunkt und Schimmelhinweis lassen sich einzeln zuschalten.
  - **Raumeinstellungen** über das Zahnrad: Sensoren, Anzeige, Wohlfühlbereich, Sensor-Alter, Löschen. Symbol, Farbe und Foto wie bei Heizungsräumen.
  - Die Kopfkarte zeigt die Zahl der Messräume. Messräume sind in den Sicherungen enthalten.
- **Modul 1: Luftentfeuchter (Schritt 1: Gerät und Regelung).** Ein mobiler Entfeuchter wird mit der Luftfeuchte und den Fenstern des Raums geregelt, in dem er gerade steht. Einrichten unter Einstellungen → Modul 1 → Luftentfeuchter, in Reitern ohne Aufklappmenüs und mit Zahlen über Minus und Plus.
  - **Gerät:** eigene Entität (z. B. humidifier), Schaltsteckdose oder „nur beobachten“ für Geräte mit eigenem Hygrostat. Optional Leistung (zeigt, ob er wirklich läuft) und Wassertank-Sensor. Ohne Tank-Sensor schätzt Modul 1 die Füllung aus Laufzeit, Tankinhalt und Liter pro Stunde.
  - **Regelung:** ein über der Obergrenze (Standard 60 %), aus bei der Untergrenze (55 %). Bei Abwesenheit oder Urlaub gilt eine höhere Obergrenze (65 %). Mindestlaufzeit und Sperrzeit verhindern ständiges Schalten. Aus bei offenem Fenster, vollem Tank, fehlender Raumfeuchte oder unbekanntem Standort. Optional „Lüften vor Entfeuchten“, wenn die Luft draußen trockener ist (ab Werk aus).
  - **Raumkarte:** Im Raum des Standorts erscheint ein türkiser Kasten mit Status, Laufzeit, Tankstand und „Warum?“, dazu „Standort ändern“, „Heute aus“ und „Tank geleert“. Als Standort sind alle Räume mit Luftfeuchte-Sensor wählbar, auch Messräume.
  - **Standort:** Ohne Standort zeigt Modul 1 eine Karte „Wo steht der Luftentfeuchter?“ mit Kacheln aller Räume und ihrer Feuchte. Der Standort gilt, bis du ihn änderst, und wird je Tag gespeichert. Die tägliche Bestätigung folgt in einem späteren Schritt.
  - Standort setzen, „Heute aus“ und „Tank geleert“ dürfen alle im Haushalt, die Einstellungen nur Administratoren. Der Entfeuchter ist in den Sicherungen enthalten.

### Geändert
- „Raum hinzufügen“ in Modul 1 fragt zuerst nach der Art des Raums. „Mit Heizung und Fenster“ führt wie bisher zu Geräte & Dienste.

## [2026.11.1b1] - 2026-11-03

Testversion (Beta) für das erste stabile Update im November (2026.11.1): neue Versionsnummern, eine Korrektur bei den Personen und mehr Geräte in Modul 4.

### Behoben
- **Personen & Standort: Eine Person blieb „Zu Hause“, obwohl ihr gewähltes Gerät „Unterwegs“ meldete.** Bisher wurde zusätzlich immer die Personen-Entität von Home Assistant ausgewertet. Meldete sie noch „home“ – etwa über einen weiteren dort hinterlegten Tracker oder eine alte Position –, blieb die Person zu Hause, und das automatische Abwesend schaltete nicht. Jetzt gilt: Sind für eine Person eigene Standortquellen (Geräte oder WLAN-/Router-Erkennung) gewählt, zählen nur diese. Entfernung und Kartenpunkt kommen dann vom gewählten Gerät. Personen ohne eigene Quelle verhalten sich wie bisher.

### Geändert
- **Neue Versionsnummern: Jahr.Monat.Release.** Stabile Updates heißen jetzt `2026.11.1`, `2026.11.2` …, mit jedem Monat beginnt der Zähler wieder bei 1 (`2026.12.1`, `2027.1.1`). Testversionen tragen die Nummer des Updates, das sie vorbereiten, mit b1, b2 … (`2026.11.2b1` → `2026.11.2`). So sortieren Home Assistant und HACS stabile Versionen und Testversionen immer richtig. Update-Hinweis und das Fenster „Versionen“ verstehen alle bisherigen Schemata.
- **Wichtig für die Testversionen `2026.1029.0b1` bis `2026.1030.0b5`:** HACS hält diese Nummern für neuer als `2026.11.x` und bietet das Update nicht von selbst an. Einmal in HACS über die drei Punkte **Neu herunterladen** die gewünschte Version wählen, danach laufen Updates wieder normal.
- **Modul 4: bis zu 15 statt 8 Geräte.** Der Knopf „Gerät hinzufügen“ zeigt, wie viele schon eingerichtet sind.

## [2026.1030.0b5] - 2026-10-30

Testversion (Beta) mit besserer Regelung in Modul 1.

### Neu
- **Modul 1: Thermostate regeln mit dem Raumsensor (je Raum, Standard aus).** Ein Thermostat misst direkt am Heizkörper und schließt deshalb oft zu früh oder zu spät. Unter Raumeinstellungen → Raumtemperatur-Sensor gibt es zwei neue Schalter:
  - **Offset-Ausgleich:** Das Soll wird um den geglätteten Unterschied zwischen Thermostat und Raum verschoben (höchstens ±3 K, frühestens alle 10 Minuten). Wirkt mit Heizplan oder Abwesenheit. Wurde die Temperatur am Gerät von Hand geändert, pausiert der Ausgleich bis zum nächsten Schaltpunkt.
  - **Aus bei Ziel:** Erreicht der Raum das Ziel, gehen die Thermostate aus (Geräte ohne Aus-Zustand wie Homematic IP, Shelly oder Danfoss: kleinste Temperatur). 0,5 K darunter heizen sie wieder. Fällt der Sensor aus, regeln sie sofort wieder selbst.
- **Modul 1: Regelung im Detail** im Fenster „Warum?“: Ziel, Raumtemperatur und je Thermostat Soll, Messwert, Unterschied, Ventilstellung (falls das Gerät sie meldet) und der aktuelle Ausgleich. Mit Tipp, wenn ein Thermostat deutlich falsch misst.

### Geändert
- Die Raumkarte zeigt „Ziel erreicht: Thermostate aus“ bzw. „wird ausgeglichen“ beim Hinweis zum Unterschied.
- Bei offenem Fenster, „Heizung aus“ oder laufendem Elektroheizer verändert die neue Regelung nichts.

## [2026.1030.0b4] - 2026-10-30

Testversion (Beta).

### Behoben
- **Modul 17, 18 und 19: Der Knopf „Einstellungen“ öffnet jetzt die Haupteinstellungen** wie in allen anderen Modulen. Bisher öffnete er nur das Fenster des Moduls. Die Einstellungen der Module erreichst du über Einstellungen → Module.
- **Modul 19:** Der Knopf im Kopf heißt jetzt „Einstellungen“ statt „Einrichten“.
- Einstellungen → Erweiterungen zeigt „1 Lab“ statt „1 Labs“. Modul 17 und 18 zeigen in der Modulliste ihre Version.

## [2026.1030.0b3] - 2026-10-30

Testversion (Beta) mit dem neuen Aufbau der Einstellungen (Stufe 1).

### Neu
- **Einstellungen nach Bereichen:** Übersicht, Haus, Module, Darstellung, Dieses Gerät, Erweiterungen, System und Sponsor. Am Desktop und Tablet quer stehen die Bereiche links und der Inhalt rechts, auf dem Handy öffnet jeder Bereich eine eigene Seite mit „‹ Einstellungen“.
- **Übersicht mit Prüfung:** Kennzahlen (aktive Module, Einrichtungsstand, Räume und Personen, letzte Sicherung auf den Homeserver) und eine Prüfung, die Sensoren ohne Wert, noch nicht eingerichtete Module, eine fehlgeschlagene oder alte Homeserver-Sicherung, neue Versionen und Testversionen meldet. Jeder Hinweis öffnet direkt die passende Einstellung.
- **Haus:** Räume, Personen & Standort, Energiequellen, Preise & Tarif und Wetterquelle an einer Stelle. Energiequellen, Preise und Wetterquelle öffnen vorerst noch die Einstellungen von Modul 3, Modul 1 und Modul 9.
- **Dieses Gerät:** zeigt, was nur in diesem Browser gespeichert ist (Tablet-Modus, Zeitraum in Modul 3 und 4, Ansicht der Raumkarten).
- **Markierung** „für alle“ und „nur dieses Gerät“ an den Einstellungen.

### Geändert
- **Module:** Status je Modul zeigt jetzt auch Sensoren ohne Wert. Ausgeschaltete Module stehen als kleines, einklappbares Raster darunter.
- Store, Labs und „Module verwalten“ stehen unter „Erweiterungen“, Sichern, Diagnose und Versionen unter „System“.
- Die bisherigen Einstellungsfenster der Module bleiben unverändert.

## [2026.1030.0b2] - 2026-10-30

Testversion (Beta) mit Modul 4 v1.1.

### Neu
- **Modul 4 Gerätestrom (v1.1 Build 1): Zeitraum Tag, Woche, Monat und Jahr** nach Kalender wie in Modul 3, mit ‹ › zum Blättern. Statt „7 Tage, 30 Tage, 12 Monate“.
- **Banner für den Zeitraum:** gespart, Durchläufe, Energie und Kosten, Ring „eigener Strom“. Chips für laufende und heute fertige Geräte.
- **Kacheln** Gespart, Kosten (mit Ø je Durchlauf), Energie und Eigener Strom, mit Vergleich zur Vorperiode, gleich lang wie der bisher vergangene Teil.
- **Gerätetypen mit Symbol** (Waschmaschine, Trockner, Spülmaschine, Kühlgerät, Küche, Pool, Computer, Fernseher, Werkstatt, Gerät). Der Typ wird aus dem Namen erraten und lässt sich in den Einstellungen ändern, dabei werden passende Startwerte gesetzt.
- **Gerätekarten:** Laufzeit bei laufenden Geräten, Werte für den gewählten Zeitraum mit Zahl der Läufe, Datum des letzten Durchlaufs, kleine Verlaufslinie. Ein Tipp auf den Kopf der Karte filtert das Diagramm.
- **Diagramm zum Antippen:** Tag als Balken je Gerät, Woche, Monat und Jahr als gestapelte Balken mit Werten unter Finger oder Maus, ein Tipp auf einen Balken öffnet den Tag oder Monat.

### Geändert
- **Farben wie in Modul 3:** Solar gelb, Batterie violett, Netz rot.
- Die Tageswerte enthalten jetzt die Zahl der Durchläufe, und die Seite kennt den Startzeitpunkt laufender Geräte.

## [2026.1030.0b1] - 2026-10-30

Testversion (Beta) mit Modul 3 v1.1.

### Neu
- **Modul 3 Energie (v1.1 Build 1): Zeitraum Tag, Woche, Monat und Jahr.** Nach Kalender statt „7 und 30 Tage“. Mit ‹ › blätterst du zu gestern, zur Vorwoche, zum Vormonat oder Vorjahr, „Heute“ springt zurück. Tage älter als die Recorder-Historie kommen als Stundenwerte aus der Langzeitstatistik.
- **Banner mit Bilanz.** Neue Zeile mit Solar, Verbrauch und Bilanz in Euro für den gewählten Zeitraum. Der Ring zeigt die Autarkie, ein Tipp schaltet auf „gedeckt jetzt“ um. Mit Preissensor zusätzlich der aktuelle Strompreis.
- **Kacheln mit Verlauf und Vergleich.** Kleine Verlaufslinie je Kachel und Vergleich zur Vorperiode, gleich lang wie der bisher vergangene Teil. Ein Tipp auf eine Kachel hebt die passende Fläche im Diagramm hervor.
- **Diagramm zum Antippen.** Tag: Solar, aus Batterie, aus dem Netz und Verbrauch, dazu die Prognose aus Modul 16, wenn es eingeschaltet ist. Woche, Monat, Jahr: gestapelte Balken, Einspeisung nach unten. Tippen oder Überfahren zeigt die Werte, ein Tipp auf einen Balken öffnet den Tag oder Monat.
- **Kosten als Treppe** von Netzkosten über Vergütung und gesparten Bezug zur Bilanz, dazu „Ohne Solar hättest du gezahlt“.
- **Vorzeichen prüfen** in den Einstellungen: zeigt live, wie Netz und Batterie gerade gelesen werden, und warnt, wenn es nicht zusammenpasst. Geändert wird nur mit „Umdrehen“.
- **Anzeige-Einstellungen** (pro Gerät): Ring Autarkie oder gedeckt, Vergleich an oder aus.

### Geändert
- Leistungssensoren werden für Woche, Monat und Jahr immer aus Stunden-Mittelwerten gerechnet. „Wohin der Strom geht“ bleibt bei „Heute“, weil Heizer und Heizstab nur Tageswerte liefern.

## [2026.1029.0b1] - 2026-10-29

Erste Testversion mit dem neuen Versionsschema. Sie erscheint in HACS nur, wenn für dieses Repository Beta-Versionen eingeschaltet sind.

### Neu
- **Neues Versionsschema Jahr.MonatTag.Zähler.** Statt 3.0.7.6 heißt die Version jetzt zum Beispiel 2026.1029.0: erschienen am 29. Oktober 2026, erstes Update des Tages. Kommt am selben Tag noch ein Update, steigt der Zähler (2026.1029.1). Ab Januar ohne führende Null, der 5. Januar 2027 ist 2027.105.0.
- **Beta-Kanal.** Testversionen enden auf b1, b2 … und werden auf GitHub als Pre-Release veröffentlicht. HACS bietet sie nur an, wenn Beta-Versionen eingeschaltet sind. Die stabile Version des Tages liegt immer über ihren Testversionen (2026.1029.0b1 < 2026.1029.0).
- **Einstellungen → System → Versionen neu.** Die letzten 5 stabilen Versionen stehen offen mit Datum, kurzem Änderungstext und den geänderten Modulen. Testversionen erscheinen dort nicht. Ist eine Beta installiert, weist ein kurzer Hinweis oben darauf hin.
- **Modulversionen im eigenen Fenster.** Die bisherige Übersicht (Tabelle, Aufstieg, Stufen) öffnet sich über „Modulversionen“ und bleibt unverändert, mit Zurück zu „Versionen“.
- **Erklärung der Hauptversion** unten im Fenster „Versionen“.

### Geändert
- **Versionshinweis in der Kopfzeile.** Überall einheitlich „Version 2026.1029.0“, bei einer Testversion „Beta 2026.1029.0b1“ in Gelb. Ein Tipp darauf öffnet „Versionen“.
- **Update-Hinweis** versteht das neue Schema. Wer eine Beta nutzt, bekommt auch neuere Betas angezeigt, alle anderen nur stabile Versionen. Hinweis: Installationen bis 3.0.7.6 erkennen das neue Schema im eigenen Update-Hinweis noch nicht. HACS zeigt das Update trotzdem an.
- Die Änderungstexte für „Versionen“ werden beim Bauen aus dieser Datei übernommen (frontend-src/build.py).

## [3.0.7.7] - 2026-10-29

Brücken-Version zum neuen Versionsschema (Zweig release-3.0.7.7). Gleicher Stand wie 3.0.7.6, nur Update-Prüfung und Hinweis sind neu.

### Geändert
- **Update-Prüfung versteht das neue Versionsschema**, Testversionen werden im Update-Hinweis nicht angezeigt.
- **Einmaliger Hinweis** auf die neuen Versionsnummern für Administratoren.

## [3.0.7.6] - 2026-10-29

### Geändert
- **Modul 19 Hausfluss (v0.5 Build 6): Der Fluss in den Linien richtet sich nach der Leistung.** Bei wenigen Watt laufen wenige, langsame, kleine Punkte, bei mehreren Kilowatt viele, schnelle und etwas größere. So siehst du auf einen Blick, wie stark die Energie fließt. Bei neuen Werten bleibt der Fluss im Takt.

## [3.0.7.5] - 2026-10-29

### Geändert
- **Modul 19 Hausfluss (v0.5 Build 5): Handy-Ansicht, obere Kacheln mittig.** Sind beide oberen Kacheln belegt, stehen sie nebeneinander mittig über dem Haus statt links und rechts außen.

## [3.0.7.4] - 2026-10-29

### Geändert
- **Modul 19 Hausfluss (v0.5 Build 4): Der Fluss in den Linien läuft durchgängig.** Pro Linie wandern drei Punkte hintereinander, und beim Neuzeichnen durch neue Werte springen sie nicht mehr zurück an den Anfang.
- **Kein Punkt mehr oben links im Fluss-Bild.** Die wandernden Punkte sind erst sichtbar, wenn sie auf ihrer Linie laufen.
- **Handy-Ansicht wie auf Tablet und Desktop:** Haus mittig zwischen Solar und Batterie, einzelne obere Kachel zentriert, Linien wie im Vorbild, Kacheln etwas flacher und mit mehr Abstand zum Haus.

## [3.0.7.3] - 2026-10-29

### Behoben
- **Modul 19 Hausfluss (v0.5 Build 3): Die Jetzt-Ansicht flackerte**, sobald Werte hinterlegt waren und sich änderten. Kachelgröße und Linien wurden bei jedem Neuzeichnen kurz zurückgesetzt und erst danach neu berechnet. Beides bleibt jetzt erhalten.

## [3.0.7.2] - 2026-10-29

### Geändert
- **Modul 19 Hausfluss (v0.5 Build 2): Fluss-Bild passt sich dem Bildschirm an.** Auf Tablet und Desktop richtet sich die Kachelgröße nach der Höhe unter dem Banner, sodass das ganze Bild auf den Bildschirm passt. Neue Einstellung „Größe“ (Auto, Klein, Mittel, Groß), pro Gerät gespeichert. Das Banner bleibt oben, das Haus steht mittig zwischen Solar und Batterie, einzelne obere Kacheln werden zentriert, die Linien verlaufen wie im Vorbild (gerade nach oben und unten, als S-Kurve zu den Seitenkacheln). Auf dem Handy bleibt alles wie bisher.
- **Umschalter „Jetzt | Strom“** unter dem Banner. „Strom“ ist noch ein Platzhalter, die Seiten folgen in den nächsten Builds. Ein Tipp auf das Haus öffnet „Strom“.

## [3.0.7.1] - 2026-10-29

### Behoben
- **Tablet-Modus: Display ging bei Bewegung nicht an.** Meldete der Display-Schalter (Fully „Screen“) schon „an“, obwohl Bildschirmschoner oder Dimmen das Display dunkel hielten, wurde nichts gesendet. „An“ wird jetzt bei jeder Bewegung gesendet.

## [3.0.7.0] - 2026-10-29

### Behoben
- **Auswahlfelder klappten sofort wieder zu.** Home Assistant meldet laufend neue Werte, dabei wurde die Seite neu aufgebaut und ein geöffnetes Auswahlfeld verschwand, zum Beispiel „Art“ bei den Meldern in Modul 11. Ein geöffnetes Auswahlfeld bleibt jetzt stehen, die Seite wird erst nach der Auswahl oder dem Verlassen aktualisiert. Das gilt überall, wo es Auswahlfelder gibt: Modul 1 (Raumeinstellungen, Heizerstufen), Modul 9 (Wetter-Zuordnung), Modul 11 (Melder, Lebensdauer, Prüfintervall), Solar-Prognose und die Labs mit Kalenderauswahl.
- Modulversionen: Modul 1 v1.1 Build 2, Modul 9, Modul 11 und Solar-Prognose je Build 2.

## [3.0.6.9] - 2026-10-29

### Neu
- **Modul 1 (v1.1): Optionaler Raumtemperatur-Sensor je Raum.** Der Thermostat misst am Heizkörper und liegt im Betrieb oft 1 bis 4 K über dem Raum. Mit einem zweiten Sensor im Raum zeigt die Raumkarte den Raumwert groß und den Thermostat klein, samt Hinweis wie „Thermostat 1,7 K wärmer als der Raum“. Der Bericht zeichnet zwei Linien (Raum, Thermostat).
- Unter „Verwenden für“ lässt sich je Raum einstellen, wofür der Sensor gilt: Anzeige, Aufheizzeit lernen, Taupunkt und Schimmelrisiko, Elektroheizer „warm genug“.
- Der Thermostat regelt unverändert. Fällt der Sensor aus oder meldet einen unplausiblen Wert (außerhalb −20 bis 50 °C), gilt automatisch wieder der Thermostat, die Karte weist darauf hin. °F und K werden umgerechnet.
- Gerätediagnose: Der Raumsensor erscheint als Rolle „Raumtemperatur“.

## [3.0.6.8] - 2026-10-29

### Behoben
- **„Kopieren nicht möglich“ im Sponsor-Bereich** (Schlüssel kopieren, Nachricht kopieren, Listen kopieren). Die Zwischenablage des Browsers steht nur bei einer sicheren Verbindung (https) und in manchen App-Ansichten zur Verfügung. Jetzt gibt es einen Ersatzweg, der auch bei einer http-Adresse oder in der App funktioniert. Dasselbe gilt für „Protokoll kopieren“ (Diagnose), „Link kopieren“ (Tablet-Modus) und „Liste kopieren“ (Modul 11).

## [3.0.6.7] - 2026-10-29

### Neu
- **Labs: Beispielbilder.** Die Detailseiten der Labs zeigen jetzt echte Ausschnitte aus dem Panel, damit du siehst, was dich erwartet.
- **Konzeptseiten zum Durchklicken** für die Module 5 (Lüftung), 6 (Rollläden), 7 (Wärmepumpe), 10, 12 (Pool & Sauna), 13 (Batteriespeicher) und 15 (Wartung). Sie arbeiten wie die Seite von Modul 10: Reiter mit Bild, nummerierte Pins, Fahrplan, weitere Ideen und offene Fragen. Wo es schon echte Werte gab, steht sie im Reiter „Jetzt“. Alle Beispielwerte in den Bildern sind erfunden, die Module steuern noch nichts.

## [3.0.6.6] - 2026-10-29

### Geändert
- **Versionen als Dialog.** Unter Einstellungen → System steht ganz unten die Zeile „Versionen“. Sie öffnet wie „Sichern & Wiederherstellen“ einen Dialog mit der Tabelle aller Module, dem Ablauf des Aufstiegs und den Stufen.
- **Modul 17 (Müllabfuhr) und Modul 18 (Licht)** stehen jetzt auch in der Tabelle. Labs starten bei v0.0.1 Build 1.
- **Version und Build im Modul-Icon:** Die Kachel im Banner jedes Moduls zeigt unten zum Beispiel „v1.0 · Build 1“.

## [3.0.6.5] - 2026-10-29

### Neu
- **Version und Build für jedes Modul.** Im Kopf jedes Moduls steht eine Plakette wie „v1.0 · Build 1“. Ein Tipp öffnet die Stufe des Moduls, die Stufenleiste, den nächsten Schritt und die letzten Änderungen. Die Paketversion steht klein dahinter.
- **Einstellungen → Versionen:** Tabelle aller Module mit Stufe, Version, Build und Datum. Dazu die Karte „So läuft der Aufstieg“ und die Erklärung der Stufen In Entwicklung (0.1 bis 0.4), Beta (0.5 bis 0.8), Vorabversion (0.9) und Stabil (ab 1.0).
- **Nur am Computer:** In der Modulleiste steht die Version hinter dem Modulnamen, und ein „neu“-Badge zeigt Module, die sich im letzten Update geändert haben.
- **Zählregeln:** Neue Funktion hebt die Version um 0.1 und setzt den Build auf 1. Eine Fehlerbehebung erhöht den Build um 1. Beim Aufstieg springt die Version auf den Start der nächsten Stufe, der Build beginnt wieder bei 1.

## [3.0.6.4] - 2026-10-29

### Behoben
- **Die Bilder in Modul 10 flackerten** (Reiter Ansicht, Baukasten und Handy). Home Assistant meldet laufend neue Werte, dabei wurde die Seite neu aufgebaut und die Bilder jedes Mal neu geladen. Jetzt bleiben die Bilder beim Neuaufbau stehen.

## [3.0.6.3] - 2026-10-29

### Geändert
- **Modul 10 „Garten & Bewässerung“ zeigt nur noch das Konzept zum Durchklicken.** Reiter Ansicht, Baukasten, Handy, Technik und Fahrplan mit Bildern und Text; ein Tipp auf die Zahlen im Bild erklärt die Stelle. Dazu die Hinweise „In Entwicklung“ und „Coming soon …“. Bewässern kann das Modul noch nicht. Neue Bilder (ca. 220 KB) unter frontend/img.

## [3.0.6.2] - 2026-10-29

### Neu
- **Automatische Sicherung auf einen Homeserver:** Unter „Sichern & Wiederherstellen“ lädt die Integration ihre Einstellungen auf Wunsch automatisch auf einen WebDAV-Server (Nextcloud, Synology, QNAP, FRITZ!NAS …), eine SMB-Freigabe oder in einen Ordner (zum Beispiel unter /media). Zeitpunkt: bei Änderung (mit Wartezeit, höchstens einmal pro Stunde), täglich oder sonntags. Aufbewahrung 7, 14 oder 30 Tage, ältere Dateien werden auf dem Server gelöscht. Mit „Verbindung testen“ und „Jetzt sichern“. Wählbar: Einstellungen, Räume und Heizpläne, Statistik, Grundriss-Bild. Die Datei lässt sich mit „Sicherung einlesen“ zurückspielen. Sponsor-Schlüssel, Tibber-Token und Passwörter sind nie enthalten. Für SMB lädt Home Assistant beim ersten Mal das Paket smbprotocol nach.

### Behoben
- **Einstellungen von Modul 2, 3 und 4 waren plötzlich weg.** Ein Browser, der seine Daten noch nicht vom Server geladen hatte (oder eine alte, zwischengespeicherte Version der Seite), konnte leere Standardwerte speichern und damit die vorhandenen Einstellungen überschreiben. Jetzt speichert die Seite erst, wenn die Daten geladen sind, und der Server behält fehlende Bereiche bei.
- **Gleiche Absicherung in allen Modulen:** Wallbox (Modul 8), Solar-Prognose, Wetter, Müllabfuhr und Sicherheit speichern nur noch, wenn ihr Stand vom Server geladen ist. Schlägt das Laden fehl (zum Beispiel direkt nach einem Neustart von Home Assistant), werden keine Standardwerte mehr gespeichert. Fehlende Felder einer alten Browser-Version behalten ihren Stand.
- **Automatische Sicherungen für alle Module:** Die Integration legt vor Änderungen Kopien aller ihrer Einstellungen an (sofort, wenn ein Stand plötzlich viel weniger Inhalt hat, sonst höchstens alle 6 Stunden; die 3 neuesten und die inhaltsreichste bleiben). Fehlt eine Datei beim Start oder ist sie unlesbar, wird die Kopie geladen. Unter „Sichern & Wiederherstellen“ steht neu die Liste „Automatische Sicherungen“, aus der du einen früheren Stand wiederherstellen kannst (wirkt nach Neuladen der Integration oder Neustart von Home Assistant).

## [3.0.6.1] - 2026-10-28

### Geändert
- **Modul 11:** Bei Alarm und bei Hinweisen zeigt das Banner ein Schild mit Ausrufezeichen statt des Hakens. Der Haken bleibt, wenn alles in Ordnung ist.

## [3.0.6.0] - 2026-10-28

### Neu
- **Modul 11 (Rauch- & Sicherheitsmelder) ist jetzt Beta und komplett überarbeitet:**
  - Vier Reiter: Übersicht, Grundriss, Wartung, Einstellungen.
  - **Grundriss-Baukasten:** Räume, Wände, Türen, Fenster, Treppen und Texte frei zeichnen, Melder platzieren, mehrere Etagen, Hintergrundbild möglich. Bei Alarm leuchtet der Raum.
  - **Wartung:** Einbaudatum, Lebensdauer, Prüfintervall je Melder, Batterie-Prognose, Einkaufsliste, Jahresprotokoll zum Drucken oder Speichern.
  - **Melder und Batterie in den Einstellungen:** Name, Art, Etage, Raum, Batterie-Sensor und -Typ, Testknopf, Einbau, Lebensdauer. Melder lassen sich auch von Hand hinzufügen.
  - **Abfahrt-Prüfung:** zeigt offene Fenster, Türen und Geräte, meldet beim Verlassen des Hauses, mit Anwesenheit und Frost-Hinweis. Kameras und Schlösser werden nur angezeigt.
  - **Ereignis-Zeitleiste, Ruhezeit und Erinnerung** vor Ablauf der Lebensdauer.

## [3.0.5.6] - 2026-10-28

### Neu
- **Sponsor-Hinweis:** Im Sponsor-Bereich steht jetzt, dass man sich nach dem Sponsoring kurz per E-Mail melden soll, um den Schlüssel zu bekommen. Ein Tipp auf die Adresse öffnet das Mailprogramm mit ausgefülltem Betreff. Dasselbe steht in der README.

## [3.0.5.5] - 2026-10-28
### Neu
- **Banner auch bei Lüftung (5), Rollläden (6), Wärmepumpe (7), Müllabfuhr (17) und Licht (18),** im gleichen Format wie die anderen Module.
- **Modul 17 und 18 stehen unter „Meine Module“** in den Einstellungen (mit Abzeichen „Lab“) und zählen bei „Module aktiv“ mit.
### Geändert
- **Reihenfolge:** Modulleiste und Liste in den Einstellungen sind nach Modulnummer sortiert (16, 17, 18, 19).
- **Der Banner steht in jedem Modul ganz oben,** auch wenn davor Labs-Karten oder Hinweise stehen (Modul 1 und Start ausgenommen).

## [3.0.5.4] - 2026-10-28
### Neu
- **Einheitliche Banner in allen Modulen:** Text links, rechts ein Logo-Feld mit dem Symbol des Moduls (reine Symbole, ohne Schrift), je Modul in eigener Farbe. Neu sind Banner bei Elektroauto, Garten, Pool & Sauna, Batteriespeicher, Stromtarif, Wartung und Solar-Prognose. Sicherheit, Wetter und Hausfluss haben dasselbe Format.
  - Modul 2: Der Speicher-Tank steht als eigene Kachel „Speicher“ unter dem Banner.
  - Energie und Gerätestrom: Die Ringe (Deckung, Eigenstrom) bleiben im Banner, neben dem Logo.
- **Labs:** Modul 19 „Hausfluss“ steht jetzt auch in den Labs, in einem eigenen Abschnitt „Nur für Sponsoren“ mit rosa Abzeichen. Auch in Einstellungen und Modulverwaltung steht ein Abzeichen „Nur Sponsoren“. Der Schalter öffnet ohne Schlüssel den Sponsor-Dialog.
### Verbessert
- **Scrollen auf iPad und Handy:** Beim Wischen und Ausrollen wird die Seite nicht mehr neu aufgebaut (das hielt das Ausrollen an). Die Modulleiste rastet nicht mehr ein, das ruckelte.

### Behoben
- Die Einstellungen ließen sich nicht öffnen, wenn das Lab „Tags & Karten“ an war (Fehler „Can't find variable adm“, seit 3.0.4).
- Knöpfe verlieren Tipps nicht mehr, wenn Home Assistant gerade einen Wert meldet (3.0.5.1).
- Fehlermeldung statt stiller Knöpfe, wenn eine Aktion oder das Zeichnen der Seite fehlschlägt (3.0.5.2).

## [3.0.5.3] - 2026-10-28

### Behoben
- **Einstellungen ließen sich nicht öffnen**, sobald das Lab „Tags & Karten“ eingeschaltet war (Fehler „Can't find variable adm“, seit 3.0.4). Ohne dieses Lab trat der Fehler nicht auf.

## [3.0.5.2] - 2026-10-28
### Geändert
- **Fehlersuche für Knöpfe, die nicht reagieren:** Wirft eine Aktion oder das Zeichnen der Seite einen Fehler, erscheint jetzt eine Meldung mit dem Fehlertext (und einer Zeile in der Konsole), statt dass nichts passiert.

## [3.0.5.1] - 2026-10-28

### Behoben
- **Knöpfe reagierten nicht (Einstellungen, Anpassen und weitere):** Meldet Home Assistant laufend neue Werte, wurde die Seite mitten im Tippen neu aufgebaut, und der Tipp ging verloren. Solange ein Finger oder die Maus auf einem Knopf liegt, wird die Seite jetzt nicht neu gezeichnet und erst danach aktualisiert.

## [3.0.5] - 2026-10-28
### Neu
- **Modul 19 „Hausfluss“ (Beta, dauerhaft nur für Sponsoren):** Dein Haus als Fluss-Bild im Dashboard, native Neuentwicklung nach der Karte „Energiefluss“. Das Haus sitzt in der Mitte, ringsum bis zu acht Kacheln (oben 2, links 3, rechts 3, unten 1) für Solar, Netz, Akku, Auto und Verbraucher.
  - **Flusslinien mit laufenden Punkten:** Richtung und Stärke folgen der Leistung der Kachel. Pro Kachel: Verbrauch, Erzeugung, beides oder geteilt, Leistung umkehrbar, eigene Sensoren für „zum Haus“ und „aus dem Haus“.
  - **Haus-Kachel:** Gesamtverbrauch aus Zufluss minus Abfluss oder „Rest“ (ohne Verbraucher-Kacheln), bis zu vier Chips.
  - **Bilder:** eingebaute Symbole, mdi:, Emojis, /local/ oder https. Farben, Namen und Zusatzzeilen pro Kachel.
  - **Mobil:** kleinere Kacheln mit gut lesbarer Schrift, gleiches Fluss-Bild wie am Desktop, Haus in der Mitte.
  - Nur Sensoren (`sensor.`, `number.`, `input_number.`, `counter.`) sind erlaubt. Einrichten über Modul-Verwaltung und „Einrichten“ auf der Seite. Neue Befehle `ef_get`, `ef_set`, Speicher `fenster_heizung_hausfluss`.

## [3.0.4] - 2026-10-28
### Neu
- **Lab „Tags & Karten“ (Vorabversion bis 11.11.):** RFID-Karten und NFC-Sticker lösen feste Aktionen aus. Anlernen: „Tag anlernen“ tippen, Karte an einen Leser halten (Handy mit NFC, ESPHome PN532/RC522 oder jeder Leser, der in Home Assistant Tags meldet), Aktion wählen.
  - **Feste Aktionsliste, keine freien Dienstaufrufe:** Anwesenheit (Zu Hause, Abwesend, Urlaub 1 bis 21 Tage, „Person ist zu Hause/unterwegs“), Fensterregelung und Heizplan an/aus, Warmwasser (Boost, Zirkulation, Abwesend), Elektroauto (1 Stunde, bis Ziel, mit Sonne, Stopp), Müll („Tonne ist draußen“), Licht (Gute Nacht, Ankommen, Gemütlich, Alle aus).
  - **Sicherheit:** keine Alarm- und keine Türaktionen, weil sich Karten kopieren lassen. Nur Admins richten Tags ein. Doppelte Scans innerhalb von 3 Sekunden zählen einmal.
  - **Pro Tag:** nur für bestimmte Personen (erkannt am Handy-Nutzer), Zeitfenster (auch über Mitternacht), Rückmeldung per Handy-Nachricht, Ansage oder blinkendem Licht. Protokoll der letzten 30 Scans, unbekannte Tags lassen sich zuordnen oder verwerfen.
  - „Person ist zu Hause/unterwegs“ gilt für die automatische Abwesenheit höchstens 12 Stunden.
  - Neue Befehle `tg_get`, `tg_set`, `tg_act`, neuer Speicher `fenster_heizung_tags`. Zugang über Labs → Tags verwalten und Einstellungen → Allgemein.

## [3.0.3.1] - 2026-10-28

### Behoben
- **„Sponsor anlegen“ ging nie** (Meldung „Das ging nicht“, auch Verlängern, Sperren und Entfernen): Das Feld für die Sponsor-Nummer hieß `id` und kollidierte mit der Nachrichten-Kennung von Home Assistant, die Anfrage wurde abgelehnt. Es heißt jetzt `sid`.
- **Entwickler-Zugang:** Wer den privaten Schlüssel in Home Assistant hinterlegt hat, hat jetzt automatisch alle Sponsor-Extras und sieht die Vorabversionen, ohne einen eigenen Schlüssel. Der Dialog zeigt „Entwickler-Zugang“.

## [3.0.3] - 2026-10-28
### Neu
- **Vorabversionen:** Neue Labs können ein Datum „für alle ab“ tragen. Bis dahin sehen sie nur Sponsoren mit eingeschaltetem Schalter „Vorabversionen zuerst“ (ab Werk aus), mit rosa Marke „Vorab bis TT.MM.“ und einem eigenen Abschnitt auf der Labs-Seite. Alle anderen sehen einen Hinweis mit der Zahl der Vorabversionen und „Sponsor werden“. Standard-Vorlauf: 14 Tage.
- **Modul 18 „Licht & Lampen“ (Lab, Vorabversion bis 11.11.):** Alle Lampen nach Räumen aus den Bereichen von Home Assistant, schalten, Helligkeit, Weißton und Lichtfarbe, Szenenknöpfe Gute Nacht, Ankommen und Gemütlich (mit eigenen Szenen oder Skripten verknüpfbar), „Alle aus“ mit Rückfrage, Hinweis „Licht lange an“ (1, 2 oder 4 Stunden, nicht bei aktivem Bewegungs- oder Anwesenheitssensor im Raum), Räume ausblendbar. Auch im Tablet-Modus und als Kachel auf der Startseite. Keine Automatik, geschaltet wird nur auf Fingertipp. Neuer Layout-Schlüssel `li`, Lab-Kennung `li`.
- **Lab „Spartipp der Woche“ (Vorabversion bis 11.11.):** Gerät mit dem größten Netzbezug der letzten 7 Tage (Modul 4), beste Sonnenzeit aus Modul 16 und mögliche Ersparnis pro Woche als Obergrenze. Nur Anzeige.

### Behoben
- **Solar-Prognose (Modul 16) und die Labs „Autarkie-Prognose“ und „Lernfaktor“ gingen kaputt**, sobald der Sponsor-Bereich geladen war: Der Sponsor-Code überschrieb intern die Funktion `_sp`. Seit 3.0.2.13 betroffen. Neuer Test prüft, dass kein Teil des Dashboards eine Methode überschreibt.

## [3.0.2.14] - 2026-10-28
### Geändert
- **README komplett neu:** neues Kopfbild, Sponsor-Banner ganz oben und am Ende, Kurzüberblick, einklappbare Abschnitte für Bedienung und alle Module, eigener Abschnitt „Sponsor werden“ mit Bildern und neue Häufige Fragen. Der Inhalt der Module bleibt unverändert.
- Sponsor-Dialog: Der Zugang zur Verwaltung ist jetzt ein unauffälliger Text „Entwickler-Zugang“ am Ende des Dialogs.

## [3.0.2.13] - 2026-10-28
### Neu
- **Sponsor-Bereich:** Link zu GitHub Sponsors im Kopf, als Karte auf der Startseite (60 Tage ausblendbar), als Zeile im Update-Hinweis und in den Einstellungen. Mit einem Sponsor-Schlüssel gibt es ein Abzeichen, Farbverläufe für den Kopf („Meer“, „Abend“), Uhr-Stile für den Ruhemodus („Dünn“, „Kräftig“, „Digital“) und Vorabversionen (Labs mit Kennzeichen `early`). Nichts, was bisher frei war, wird gesperrt.
  - Schlüssel mit Ed25519-Unterschrift, geprüft in `sponsor.py` ohne Server. Format `FH1-…`, mit Name, Stufe, Ablaufdatum und Nummer.
  - **Verwaltung** für den Entwickler (nur mit dem privaten Schlüssel): Sponsoren anlegen, Schlüssel kopieren, um ein Jahr verlängern, sperren, Danke-Liste kopieren, Hinweis 30 Tage vor Ablauf.
  - Sperrliste `sponsor_gesperrt.json` im Repo, wird einmal am Tag geladen.
  - Neuer Speicher `fenster_heizung_sponsor`, neue Befehle `spn_get`, `spn_redeem`, `spn_clear`, `spn_prefs`, `spn_admin_get`, `spn_admin_setup`, `spn_admin_act`.

## [3.0.2.12] - 2026-10-28
### Neu
- **Tablet-Modus:** eigene Oberfläche für Tablets mit großen Bedienflächen, unterer Knopfleiste, Größen für 8 bis 13 Zoll im Hoch- und Querformat und ausgeblendeter normaler Ansicht. Einschalten über den Knopf „Tablet-Modus“ im Kopf, den Hinweis beim ersten Öffnen oder den Direktlink `?tablet=1` (zum Beispiel als Start-URL in Fully Kiosk).
  - **PIN-Schutz** (sechs Stellen) für die Einstellungen und das Beenden, Sperre nach fünf Fehlversuchen, Zurücksetzen durch Administratoren.
  - **Ruhemodus** mit dunkler Uhr, „Zurück zu Start“ nach Inaktivität, Aufwecken per Berührung, Bewegung oder Warnung.
  - **Bewegungsmelder:** schaltet das Display über einen Schalter (Fully) oder einen Benachrichtigungsbefehl (HA-App Android) ein und nach einer Zeit ohne Bewegung wieder aus. Läuft im Home Assistant und braucht die Seite nicht.
  - Heizung mit −/+-Knöpfen pro Raum, Start mit Bubbles, Kacheln und Hinweisen.
  - Neuer Speicher `fenster_heizung_tablets`, neue Befehle `tm_get`, `tm_hello`, `tm_set`, `tm_check`, `tm_pin`, `tm_reset`, `tm_del`.

## [3.0.2.11] - 2026-10-28
### Neu
- **Startseite:** neuer Tab „Start“ (Kennung `st`) ganz links, erscheint beim Öffnen des Dashboards zuerst. Ein Direktlink mit `?modul=<Kennung>` öffnet weiter das jeweilige Modul. In den Einstellungen abschaltbar oder auf „Letztes Modul“ umstellbar.
  - Karten: Zuhause (Ampel und Modul-Kacheln), Wetter (mit Stundenwerten über `weather.get_forecasts`), Personen, Hinweise, Alarm, Energie und Müllabfuhr. Karten ohne Datenquelle erscheinen nicht.
  - **Anpassen** wie in Modul 1 und 17: Karten verschieben und ausblenden (`layout.start` mit `order` und `hidden`), gilt für alle Nutzer.
  - **Alarm** zeigt den Zustand einer `alarm_control_panel`-Entität. Schalten (Unscharf, Abwesend, Zu Hause) ist ab Werk aus, braucht den Schalter „Alarm schalten erlauben“ und wird immer bestätigt, bei Code-Anlagen mit Code. Nur Administratoren.
  - Hinweise sammeln Fenster zu lange offen, Probleme im Warmwasser, schwache Batterien, die nächste Müllabholung und einen ausgelösten Alarm.
- **Lab „Start-Bubbles“** (`sb`, Art „Nur Anzeige“, ab Werk aus): bis zu acht runde Kurzinfos oben auf der Startseite. Inhalt und Reihenfolge wählbar aus Wetter, Personen, Alarm, Solar, Batterie, E-Auto, offene Fenster, nächste Müllabfuhr, Warmwasser, Strompreis und Hinweise. Warnfarben und „Antippen öffnet Karte oder Modul“ einstellbar. Ausgeschaltet ist die Reihe weg.
### Geändert
- `api.py`: `layout.start` wird geprüft (Blöcke, Bubbles, Alarm-Entität); `LAB_IDS` um `sb` erweitert.
- README: neuer Abschnitt „Startseite“.

## [3.0.2.10] - 2026-10-28
### Neu
- **Modul 17: Müllabfuhr (Lab)** (neue Datei `muell.py`, WS-Befehle `mu_get`, `mu_set`, `mu_act`, `mu_test`), ab Werk aus und mit Bestätigung vor dem Einschalten (Art „Schaltet Geräte“):
  - Termine aus einem Kalender von Home Assistant, zum Beispiel von waste_collection_schedule. Tonnen Restmüll, Bio, Papier und Gelber Sack werden über Wörter im Titel erkannt (einstellbar).
  - Seite mit Tonnen-Ampel zum Abhaken, nächsten Abholungen, Monatskalender, Hinweisen (Verschiebung, Sturm, Frost), Erinnerung, Ansage, Licht und Kosten.
  - Erinnerung am Vorabend zur eingestellten Uhrzeit: Nachricht aufs Handy, Ansage über einen Lautsprecher und Licht in der Farbe der Tonne. Einmal pro Tag, nur für Tonnen, die noch nicht draußen stehen, mit „Später erinnern“.
  - **Anpassen** wie in Modul 1: Karten verschieben und ausblenden (`layout.mu` mit `order` und `hidden`), gilt für alle Nutzer.
  - Das Modul, die Meldungen und der Store-Eintrag „Abfallkalender“ (mit Filter „Haus“) gibt es nur, solange das Lab eingeschaltet ist.
### Geändert
- Labs-Infoseite kann einen eigenen Hinweis zum Ausschalten zeigen.
- README: neuer Abschnitt zu Modul 17.

## [3.0.2.9] - 2026-10-28
### Neu
- **Vier Labs, die Geräte schalten** (neue Datei `labs.py`, WS-Befehl `labs_get`), ab Werk aus und mit Bestätigung vor dem Einschalten:
  - **Smart Vorheizen (Modul 1):** Der Heizplan startet früher, wenn der Raum zum Schaltpunkt kälter ist als das Ziel. Vorlauf aus der gelernten Aufheizzeit, begrenzt durch „Aufheizen um“ und „Höchstens vorziehen“.
  - **Duschzeiten lernen (Modul 2):** Erkennt Entnahmen aus dem Abkühlen des Speichers, lernt typische Zeiten für Werktage und Wochenende (halbe Stunden, ab der Hälfte der Tage) und heizt nach dem Lernzeitraum vor diesen Zeiten vor. Die Daten bleiben 30 Tage gespeichert.
  - **Legionellenschutz nach Sonne (Modul 2):** Am geplanten Tag entscheidet die Prognose aus Modul 16, ob der Lauf bleibt oder auf den nächsten sonnigeren Tag rückt (höchstens die eingestellten Tage, überfällig nach 9 Tagen läuft er sofort).
  - **Ladeziel nach Kalender (Modul 8):** Ein langer Termin in den nächsten 36 Stunden hebt den Ziel-Ladestand des Ladeplans an. Es wird nur das Ziel geändert.
- Auf der Labs-Seite Filter nach Art („Nur Anzeige“, „Schaltet Geräte“), Karten im Modul mit Lernstand und Entscheidung, Einstellungen je Lab in der Infoseite.
### Geändert
- README neu geschrieben, mit eigenem Abschnitt für Labs, die Geräte schalten.

## [3.0.2.8] - 2026-10-28
### Geändert
- **Einstellungen aufgeräumt:** Die Zeilen „Store anzeigen“ und „Labs anzeigen“ sind entfallen. Symbol und Tab blendest du jetzt über den Knopf **Anzeige** auf der Store-Seite bzw. der Labs-Seite ein oder aus. Bei „Store & Integrationen“ steht kein Statusfeld („go-e verbunden“) mehr, bei „Labs“ bleibt die Anzahl eingeschalteter Labs.

## [3.0.2.7] - 2026-10-28
### Neu
- **Labs (experimentelle Funktionen):** Eigene Seite mit Karten, Schalter, Filter nach Modul und einer Infoseite je Funktion (Was du bekommst, So wird gerechnet, Voraussetzungen, Einstellungen). Erreichbar über ein **Kolben-Symbol im Kopf** (mit Zähler), einen **Tab „Labs“** in der Modul-Leiste und Einstellungen → Allgemein → „Labs“. Symbol und Tab lassen sich unter „Labs anzeigen“ einzeln ausblenden. Die Auswahl gilt für alle Nutzer.
- Eingeschaltete Labs erscheinen als Karte mit gestricheltem violettem Rand, dem Zeichen „Labs“ und dem Hinweis „Nur Anzeige“ im passenden Modul, ihre Einstellungsfelder sind violett markiert. Ausgeschaltet sind sie dort komplett weg, die Werte bleiben gespeichert. Das Modul zeigt im Kopf „n Labs aktiv“.
- **Erste Labs, alle nur Anzeige:** Bester Lüftungszeitpunkt (Modul 1, Innen- gegen Außenluft je Raum), Autarkie-Prognose (Modul 3), Wäsche-Wetter (Modul 9), Lernfaktor für die Prognose (Modul 16). „Spartipp der Woche“ ist als „Bald“ angekündigt.
- Das Backend prüft die Labs-Einstellungen (`layout.labs`: `on`, `icon`, `tab`, `cfg`).
### Geändert
- README neu geschrieben, mit Abschnitt zu Labs.

## [3.0.2.6] - 2026-10-28

### Behoben
- **Zeitfelder verschwanden beim Eingeben** (zum Beispiel „Bis“ und „Abfahrt“ in Modul 8, Register „Planung“): Home Assistant meldet laufend neue Werte, und das Dashboard baute die Seite dabei mitten im Tippen neu auf. Solange ein Zeit-, Zahlen- oder Textfeld im Fokus ist, wird die Seite jetzt nicht neu gezeichnet, nach dem Verlassen des Feldes zieht sie nach. Das gilt im ganzen Dashboard, die Suche im Store ist ausgenommen.
### Geändert
- README komplett neu geschrieben, der versehentlich gelöschte Abschnitt zu Modul 1 ist wieder da.

## [3.0.2.5] - 2026-10-28
### Neu
- **Modul 16 „Solar-Prognose“ (Vorabversion):** Ertrag heute und morgen aus Forecast.Solar (mehrere Anlagen werden addiert) oder einem eigenen Sensor mit `wh_period`, Stundenverlauf, beste Zeit für Verbraucher und Vergleich der Tagesprognose mit dem tatsächlichen Ertrag (Abweichung in Prozent). Die Prognose des Tages wird morgens festgehalten, der Verlauf bleibt 60 Tage gespeichert. Einstellungen: Quelle, Ertragssensor (Tageswert oder Gesamtzähler, Übernahme aus Modul 3). Neue Datei `solar.py`, WS-Befehle `sp_get` und `sp_set`.
- **Kennzeichnung der Module in vier Stufen:** Stabil (grün), Beta (orange), Vorabversion (blau), In Entwicklung (grau). Sichtbar im Kopfteil, am Desktop zusätzlich am Tab, dazu in der Modulliste der Einstellungen und im Hinweiskasten der Seite. Am Handy steht die Kennzeichnung nur im Kopfteil, die Tabs bleiben schmal.
### Geändert
- Modul 11 und 16 sind „Vorabversion“, Modul 8, 9 und 14 „Beta“, die übrigen Beta-Module „In Entwicklung“ (Beispielseiten), Modul 1 bis 4 „Stabil“.

## [3.0.2.4] - 2026-10-27
### Geändert
- **Zuordnung für Wetter und Warnungen** (Wetter, Wind, Außentemperatur, amtliche Warnung) und die **Auswahl der Benachrichtigungsdienste** stehen jetzt in den Einstellungen von Modul 9 (Einstellungen → Modul 9) statt im Store. Der Store zeigt nur noch die Dienste und ihre Detailseiten.

## [3.0.2.3] - 2026-10-27
### Neu
- **Intern:** Das Dashboard (`panel.js`) wird jetzt aus 14 Quelldateien in `frontend-src/parts` gebaut (`python3 frontend-src/build.py`), das Ergebnis ist byte-gleich zur bisherigen Datei. Für Nutzer ändert sich nichts.
- **Herstellerprofile für Thermostate (Modul 1):** tado°, Homematic IP, AVM FRITZ!DECT, Shelly TRV, Aqara E1 und Danfoss Ally werden automatisch erkannt. Im Store gibt es die Kategorie „Heizung“ mit Detailseiten und den Besonderheiten je Hersteller, in den Raumeinstellungen steht unter „Fenster & Thermostate“ der erkannte Hersteller mit Hinweisen. Die Regelung beachtet zwei Besonderheiten: Geräte ohne echtes Aus (Homematic IP, Shelly TRV, Danfoss Ally) gehen bei „Thermostat aus“ auf die kleinste Temperatur des Geräts, und Zeitplan-Geräte (tado°, Homematic IP, FRITZ!) schalten nach dem Lüften wieder auf Automatik, statt die alte Temperatur als manuelle Übersteuerung zu setzen. Alle anderen Geräte verhalten sich wie bisher.
- **Neuer Store für Integrationen:** Die Integrationen-Seite ist jetzt ein Store mit Suche, Kategorien (Strom & Tarife, Elektroauto, Wetter, Sicherheit), Highlight-Banner sowie den Bereichen „Verbunden“ und „Entdecken“. Tippt man eine Karte an, öffnet sich eine Detailseite mit Kurzfakten, „Was du bekommst“, „So geht es“ und Hinweisen. Erreichbar über ein **Store-Symbol im Kopf** (mit Zähler für fehlende Dienste), einen **Tab „Store“** in der Modul-Leiste und weiterhin über Einstellungen → Allgemein. Symbol und Tab lassen sich unter Einstellungen → Allgemein → „Store anzeigen“ einzeln ausblenden.
- **Einstellungen neu gegliedert:** Oben eine Übersicht (aktive Module, Räume, Personen, Version), dann **Allgemein** (Einrichtungsassistent, Integrationen, Personen & Standort, Darstellung), **Meine Module** (nur eingeschaltete, mit Status), **Weitere Module** (ausgeschaltete als kleine Felder, ein Tipp schaltet ein) und **System** (Sichern & Wiederherstellen, Diagnose, Module verwalten).
- **Modul 8, neues Aussehen:** Register-Leiste über die volle Breite (am Handy mit Icons über den Texten), Fahrzeugkarte mit größerem Titel und Schein beim Laden oder Angesteckt-Sein, vier Kacheln mit Icon neben der Fahrzeugkarte, Heute und Wallbox links, Schnellstart und Entscheidungen rechts ohne Lücken, Karten mit Icon-Titel und runderen Ecken.
- **Modul 2, neues Aussehen:** Größere Temperatur und Speicher in der Kopfkarte mit Glas-Chips und abgerundeten Aktionstasten, Kennzahlen mit Icon-Plättchen (am Handy zu zweit), Karten mit Icon-Titel, Zeitplan und Legionellenschutz links, Zirkulation und PV-Überschuss rechts ohne Lücken, am Handy in sinnvoller Reihenfolge.
- **Modul 4, neues Aussehen:** Kopfkarte mit Ring für den Eigenstrom-Anteil (Solar und Batterie) über alle Geräte, Zeitraum-Kacheln mit Icon und Farblinie (am Handy zu zweit), Gerätekarten mit Icon, Statuspunkt, dickem Quellen-Balken, drei großen Zahlen für Solar, Batterie und Netz, Feldern für Heute und Letzter Durchlauf sowie Startempfehlung als Fußstreifen, Verlauf mit Icon-Titel und abgerundeten Balken.
- **Modul 3, neues Aussehen:** Kopfkarte mit Ring für den Deckungsanteil, Kennzahlen mit Icon und Balken (selbst genutzt, Bezug, Einspeisung, Autarkie), zwei lückenlose Spalten, Karten mit Icon-Titel, hervorgehobene Bilanz, größerer Energiefluss und volle Breite für den Zeitraum-Umschalter. Am Handy stehen die Karten in sinnvoller Reihenfolge.
- **Modul 1, neues Aussehen:** Kopfkarte mit Glas-Chips, Raumkarten mit farbigem Statusstreifen und aufgeräumter Kopfzeile, Heizung und Fenster als geteilte Leiste, Anwesenheit als durchgehender Umschalter, klarere Kacheln für Luftfeuchte, Taupunkt und Schimmel. Karten einer Reihe sind gleich hoch.
- **Modul 11 „Rauch- & Sicherheitsmelder“ (Beta) ist fertig** und läuft im Hintergrund, auch bei geschlossenem Dashboard:
  - **Erkennung:** alle Melder mit Geräteklasse Rauch, CO, Gas, Wasser, Hitze oder Sicherheit, mit Raum, Batteriestand und Testknopf, egal von welchem Hersteller.
  - **Alarm:** sofortige Meldung aufs Handy, deine Aktionen (Licht, Schalter, Ventil, Rollladen, Skript, Szene) einmal ausgelöst, Erinnerung alle 10 Minuten (einstellbar), Meldung bei Ende.
  - **Batterie** (Standard unter 20 %), **Erreichbarkeit** (Standard nach 60 Minuten) und **Prüf-Erinnerung** (alle 1, 3, 6 oder 12 Monate, Knopf „Geprüft“), jeweils mit Sperrzeit gegen Dauermeldungen.
  - **Neues Aussehen:** Statusfläche (ruhig, Hinweise, Alarm), Kacheln, Melderkarten mit Statusstreifen, Prüfung und Protokoll.
  - **Integrationen:** neue Karte für Melder-Dienste mit X-Sense (über die inoffizielle Community-Integration per HACS, wird automatisch erkannt), Zigbee, Zigbee2MQTT, Homematic IP und weitere, mit Anleitung.
- **Modul 9 „Wetter & Warnungen“ (Beta) ist fertig** und läuft im Hintergrund, auch bei geschlossenem Dashboard:
  - **Neues Aussehen:** Oben ein Satz zur Lage (keine Warnung, Vorwarnung, aktiv) mit der **Windkurve der nächsten 12 Stunden** gegen die Sturmgrenze, Warnstunden getönt. Darunter **Warnstufen als Pegel** (Messwert gegen Grenze, amtliche Warnung mit Stufe 1 bis 4), **Aktionen und Erinnerungen** als Liste und ein **Protokoll** als Zeitleiste.
  - **Warnungen:** Sturm (Grenzwert 30 bis 120 km/h), Gewitter und Hagel, Frost, Hitze und Starkregen, einzeln schaltbar. Beginn nach zwei Messungen in Folge, Ende erst nach zehn Minuten unter der Grenze (mit Spielraum), damit Böen nicht ständig umschalten.
  - **Wind** aus einer Wetterstation oder aus der Wetter-Entität (Böen inklusive). Einheiten m/s, mph und Knoten werden in km/h umgerechnet.
  - **Vorwarnung** bis 12 Stunden im Voraus aus der Stundenvorhersage, Karte „Nächste Stunden“.
  - **Amtliche Warnung** von DWD, NINA und MeteoAlarm als eigene Kachel, mit Meldung aufs Handy.
  - **Aktionen** bei Warnungen: Rollläden und Markisen, Schalter, Lichter, Skripte und Szenen, einmal pro Warnung, optional mit „Danach zurück“ 15 Minuten nach Ende.
  - **Fenster-Erinnerung** für offene Fenster aus Modul 1, **Benachrichtigung** über `notify.*` (Beginn, Ende, Vorwarnung) mit Testmeldung, **Protokoll** der letzten Ereignisse.
  - Die **Einstellungen** von Modul 9 öffnest du über **Einstellungen → Modul 9** (der große Knopf auf der Seite entfällt, wie bei den anderen Modulen).
  - Neue WebSocket-Befehle `wx_get`, `wx_set` und `wx_test`.
- **Modul 1, Einstellungen neu geordnet:** Unter **Einstellungen → Modul 1** stehen vier aufklappbare Bereiche mit Kurzstatus: **Sommermodus**, **Wetterabhängige Absenkung**, **PV-Überschuss für Elektroheizer** und neu getrennt davon **Strompreis und Einspeisevergütung**. Jeder Bereich zeigt in der Zeile, was gerade eingestellt ist. Welche Bereiche offen sind, wird im Browser gemerkt. **Sichern & Wiederherstellen** und Updates haben ihren eigenen Eintrag unter Einstellungen → Allgemein, Diagnose und Einrichtungsassistent stehen dort schon als eigene Zeilen (vorher doppelt im Dialog).
- **Integrationen → Wetter und Warnungen:** Passende Dienste mit Status (DWD, NINA, MeteoAlarm, Met.no, OpenWeatherMap, Open-Meteo, AccuWeather, Pirate Weather, Tomorrow.io, Ecowitt, Netatmo, WeatherFlow Tempest) und „Einrichten“-Knopf. Eingerichtetes wird automatisch genutzt, bei mehreren Quellen gibt es eine Zuordnung für Wetter, Wind, Außentemperatur und amtliche Warnung sowie die Auswahl der Benachrichtigungsdienste.
- **Modul 8 (Beta), Register „Laden“:**
  - **Heute:** Geladene Energie, Sonnenanteil, Kosten und aktuelle Leistung mit Anteil Sonne und Netz.
  - **Schnellstart:** 1 Stunde voll, bis zum Ziel voll oder heute nur Sonne. Einmalig, ohne Modus und Planung zu ändern; endet von selbst, beim Abstecken oder mit „Stopp“.
  - **Hausanschluss-Schutz:** Die Wallbox wird gedrosselt oder pausiert, wenn Haus und Wallbox zusammen den eingestellten Höchststrom pro Phase überschreiten würden. Der Hausstrom wird aus dem Netzbezug geschätzt. Standardmäßig aus.
  - **Benachrichtigungen** über `notify.*`-Dienste: Ladung gestartet, Ziel erreicht, Ladeplan reicht nicht, Wallbox nicht erreichbar, Auto steckt lange ohne Ladung.
  - **Karten zuordnen:** Jede Karte der Wallbox lässt sich per Antippen einem Fahrzeug zuordnen. Ein Fahrzeug kann mehrere Karten haben (zum Beispiel eine pro Person), eine Karte gehört zu einem Fahrzeug. Das Fahrzeug aus den Elektroauto-Einstellungen lässt sich mit einem Tipp übernehmen.
- **Planung:** **Abfahrtszeit pro Fahrzeug** mit eigenem Ziel-Ladestand, eigener Uhrzeit und eigenen Tagen. Die gewählten Tage gelten jetzt auch in der Planung nach Preis und Sonne.
- **Ladestatistik:** Kacheln **Ø Verbrauch** (aus dem Kilometerstand) und **CO₂ gespart**, Export als **CSV**. Pro Tag werden gefahrene Kilometer mitgezählt, wenn ein Kilometerstand-Sensor eingestellt ist.
- **Modul 8 neu geordnet:**
  - Vier Register: **Laden** (nur Alltag), **Planung**, **Ladestatistik** und neu **Einstellungen**.
  - **Einstellungen** mit **Einrichtungs-Check** und sechs aufklappbaren Bereichen (Wallbox und Verbindung, Laderegelung, Fahrzeuge und Karten, Hausbatterie und Strompreis, Hausanschluss-Schutz, Benachrichtigungen). Jede Zeile zeigt den aktuellen Stand, ein „!“ markiert Bereiche, die Aufmerksamkeit brauchen. Welche Bereiche offen sind, wird im Browser gemerkt.
  - **Verbindung testen** direkt in den Einstellungen.
  - **Statusleiste** über allen Registern mit Zustand, Modus, Fahrzeug und Leistung sowie Hinweisen mit Sprung zur Lösung (keine Verbindung, von Hand umgestellt mit Restzeit, wartet auf Karte, Netz-Sensor fehlt).
  - **Standard-Abfahrt** im Register „Planung“ (vorher „Ladeplan“ unter „Laden“). Ziel, Uhrzeit und Tage sind immer sichtbar, der Schalter heißt „Spätestens mit Netzstrom nachladen“.
  - Die **Modus-Tasten** gelten für das erkannte Fahrzeug (vorher änderten sie immer den Standardmodus, obwohl der Modus des Fahrzeugs galt). Darunter steht, für wen sie gelten.
  - „Letzte Entscheidungen“ zeigt zuerst 4 Einträge.
- Neuer WebSocket-Befehl `wb_quick`, `wb_get` und `wb_set` kennen `quick`, `guard`, `notify` und `dep`.

### Behoben
- **Modul 8, Ladeplanung:** Beim Ändern der Uhrzeit (z. B. von 7 auf 5 Uhr) am Mac/Safari wurde das Zeitfeld nach jeder einzelnen Ziffer neu aufgebaut und eine unvollständige Zeit gespeichert. Jetzt wird nur eine vollständige, gültige Uhrzeit gespeichert und das Feld erst nach der Eingabe aktualisiert.
- **Sommermodus:** Die Tasten „Aus“, „Automatisch“ und „Immer an“ reagierten nicht (der Name der Aktion wurde fälschlich dem Modul Gerätestrom zugeordnet).
- **Integrationen:** Aufklappbare Bereiche („Weitere Dienste“, „Lokale Schnittstelle einschalten“) und die Auswahlfelder (Wetter, Wind, Außentemperatur, Amtliche Warnung) schlossen sich sofort wieder, weil sich die Seite automatisch neu zeichnete. Offene Bereiche bleiben jetzt offen, und eine geöffnete Auswahl wird nicht mehr unterbrochen.
- **Modul 8, Fehlerbehebung:**
  - „Heute“ zeigte zwischen 0 und 2 Uhr die Werte des Vortags (die Oberfläche rechnete mit der UTC-Zeit statt mit der Ortszeit).
  - Der Schnellstart wird beendet, wenn die Laderegelung ausgeschaltet wird, und lässt sich nur bei aktiver Regelung starten.
  - Die Messung des Hausanschluss-Schutzes veraltete nicht mehr, wenn die Regelung nicht rechnet.
  - Wird gleichzeitig eine Einstellung gespeichert und ein Schnellstart gestartet, geht die Einstellung nicht mehr verloren.
  - Die Statusleiste und der Einrichtungs-Check warnen nicht mehr kurz nach dem Einschalten, bevor die Regelung zum ersten Mal gerechnet hat.
  - Gespeicherte Benachrichtigungsdienste, die es nicht mehr gibt, bleiben sichtbar („nicht gefunden“) und lassen sich abwählen.
  - Die Planung weist darauf hin, wenn das Ziel auf einen Wochentag fällt, für den keine Abfahrt gilt.
- **Fahrzeuge & Karten:** Die Auswahl der Karten funktionierte nicht, weil sich das Dropdown beim automatischen Aktualisieren der Seite wieder schloss. Karten werden jetzt als Chips ausgewählt.

## [3.0.1] - 2026-10-27
### Neu
- **Personen & Standort** unter Einstellungen → Allgemein:
  - Standort der Personen über die Home-Assistant-Integration „Apple iCloud“ (Akku, Genauigkeit, letzte Meldung werden angezeigt).
  - Einstellungen pro Person: Name, mehrere Standortquellen, WLAN-/Router-Quelle, Zählregel für „Automatisch abwesend“, Genauigkeitsgrenze.
  - **Home-Zone per Karte** (OpenStreetMap): verschieben, zoomen, Radius 30 bis 1000 m, Übernahme der Position von Home Assistant oder einer Person.
  - Hinweise zum iPhone direkt auf der Seite.
- **Anwesenheit & Urlaub** nutzt die Zone und die Quellen: Eine Person gilt als zu Hause, wenn ihr genauer Standort in der Zone liegt oder eine Quelle „zu Hause“ meldet. Die Karte zeigt Entfernung und „x von y zu Hause“.
- Zone und Personen sind in Sichern & Wiederherstellen enthalten. Es wird kein Standortverlauf gespeichert.
- **go-e Charger direkt verbinden** unter Einstellungen → Allgemein → **Integrationen** (lokale HTTP-API v2, ohne Cloud), mit Verbindungstest.
- **Laderegelung in Modul 8** (Beta), angelehnt an evcc: Modi Aus, Sonne, Sonne + Netz und Voll, Ladestrom 6 bis 16 A, Start- und Stopp-Verzögerung, automatische Umschaltung zwischen 1 und 3 Phasen, Ladelimit, Ladeplan mit Ziel-Ladestand und Uhrzeit, Hausbatterie zuerst, Netzladen nur bei günstigem Preis und eine Liste der letzten Entscheidungen.
  - Die Regelung ist standardmäßig **aus** und stellt die Wallbox beim Ausschalten wieder auf „neutral“. Bei Eingriffen von Hand pausiert sie 30 Minuten. Es sind nur Adressen im lokalen Netz erlaubt.
  - **Fahrzeuge & Karten** (wie bei evcc): Fahrzeug wird an der RFID-Karte erkannt, die in der go-e-App hinterlegt ist. Pro Fahrzeug Modus und Ladelimit, Gastfahrzeug für unbekannte Karten, „Nur mit erkannter Karte regeln“ und Zurücksetzen nach dem Abstecken. Die Sperre selbst kommt von der Kartenpflicht in der go-e-App.
  - **Planung nach Strompreis und Sonne** (neues Register „Planung“ in Modul 8): günstigste Ladefenster bis zum Ziel-Ladestand, Strategien „Sonne zuerst, dann günstig“, „Nur Sonne“ und „Günstigster Preis“, Diagramm mit PV-Überschuss und Strompreis, Kacheln für Energie, Sonnenanteil, Kosten und Ersparnis. Der Schalter „Planung aktiv“ macht daraus eine **echte Steuerung**: Die Wallbox lädt nur in den geplanten Fenstern. Reicht die Sonne nicht, lädt der Ladeplan rechtzeitig mit Netzstrom nach.
  - **Tibber** unter Einstellungen → Integrationen → Stromtarife (Zugriffstoken, Verbindungstest, mehrere Zuhause) mit drei Varianten der Preisauflösung: Stundenmittel, Viertelstunden und Preisstufen.
  - **PV-Prognose mit Forecast.Solar:** Die Integration wird erkannt (mehrere Dachflächen werden addiert) und über `forecast_solar.get_forecast` gelesen. Ein einstellbarer Grundverbrauch wird vom Überschuss abgezogen.
  - **Ladestatistik** (neues Register in Modul 8): Balkendiagramm pro Tag, Monat oder Jahr für Energie und Kosten, aufgeteilt nach Sonne / Netz oder nach Fahrzeug, mit Kacheln und den letzten Ladevorgängen. Gerechnet wird alle 10 Sekunden aus Ladeleistung, Netzanschluss und Preis, gespeichert bis zu 800 Tage.
  - Die Modi der Laderegelung heißen jetzt **Aus, Sonne, Sonne + Netz und Voll**.

### Behoben
- **Handy-Ansicht:** Einstellungen oder Seitenleiste öffneten sich teils von selbst, zum Beispiel direkt nach dem Öffnen der Integration oder beim Wischen. Schaltflächen reagieren jetzt nur noch, wenn der Finger auch auf ihnen aufgesetzt wurde (Geisterklicks werden ignoriert), und Wischen auf der Modulleiste öffnet nicht mehr die Seitenleiste von Home Assistant.
- **Modulleiste:** Sie springt beim Aktualisieren nicht mehr an den Anfang zurück, rastet beim Wischen sauber ein und zeigt das gewählte Modul in der Mitte.
### Geändert
- Die Erkennung von Abwesenheit berücksichtigt nur Personen, die als „zählend“ markiert sind.

## [3.0.0] - 2026-10-27
Große Version: Gerätestrom als eigenes Modul, zwölf Beta-Module und eine neue Modulreihenfolge. Das Dashboard hat jetzt 16 Module.
### Neu
- **Modul 4: Gerätestrom** (kein Beta): eigener Rechenkern in „Strom & Wärme“, die separate Integration „geraetestrom“ wird nicht mehr gebraucht.
  - Bis zu 8 Geräte mit Leistungssensor, Schwelle und Endzeit. Aufteilung der Leistung auf Solar, Batterie und Netz aus den Sensoren von Modul 3, Preise aus Modul 1.
  - Kosten und Ersparnis je Lauf, Heute/Monat/Jahr/Gesamt, letzter Durchlauf, Empfehlung (Jetzt starten, Teilweise Solar, Besser warten), Verlaufsgrafik für 7 Tage, 30 Tage und 12 Monate.
  - Ereignis `geraetestrom_run_finished` und Meldung über wählbare `notify`-Dienste am Ende eines Laufs. Daten werden bis zu 800 Tage gespeichert.
- **Neue Modulreihenfolge:** 1 Fenster & Heizung, 2 Warmwasser, 3 Energie, 4 Gerätestrom, 5 bis 16 Beta-Module.
- **Zwölf Beta-Module**, standardmäßig aus und deutlich als „Beta“ gekennzeichnet. Einschalten unter Einstellungen → Module verwalten:
  - 5 Lüftung & Raumluft, 6 Rollläden & Beschattung, 7 Wärmepumpe, 8 Elektroauto & Wallbox
  - 9 **Wetter & Warnungen:** Unwetter-, Sturm- und Frostwarnung aus der Wetter-Entität
  - 10 **Garten & Bewässerung:** Regen, PV-Überschuss, Zisterne
  - 11 **Rauch- & Sicherheitsmelder:** Melder, Batteriestände und Alarme
  - 12 **Pool & Sauna:** Überschuss, Strompreis, Außentemperatur
  - 13 **Batteriespeicher-Planung:** Betriebsarten und Ladestand, mit Beispiel-Zeitplan
  - 14 **Dynamischer Stromtarif:** Stundenpreise, Preisverlauf, günstigste drei Stunden
  - 15 **Wartung & Erinnerungen:** Beispiel-Termine und -Betriebsstunden
  - 16 **Solar-Prognose:** Beispielwerte für Prognose und Ertrag
  - Was noch nicht geht, steht auf der jeweiligen Seite als „In Entwicklung“. Diese Module schalten nichts.
- **Elektroauto & Wallbox:** farbige Grafik mit Wallbox; das Ladekabel erscheint nur bei angestecktem Stecker und ist beim Laden animiert. Ladestand, Reichweite, Kilometerstand und Ladeleistung. Auswahl von Marke (Mercedes-Benz, Audi, VW, BYD, BMW, Andere), Modell, Karosserie und Farbe. Keine Markenlogos, keine Nachbildung echter Modelle.
- **README komplett neu**, neuer Werbebanner.

### Behoben
- **Einstellungsseite öffnete sich von selbst:** Beim Öffnen der Integration und beim Wechsel zwischen Modulen erschien ungewollt die Einstellungsseite. Ursache war eine gemeinsam genutzte Variable für Betriebsstatus und Seitenanzeige. Die Seite öffnet sich jetzt nur noch über den Knopf „Einstellungen“ und schließt mit „Fertig“.
### Noch nicht übernommen aus der alten Integration „geraetestrom“
- Zähler und Verlauf der alten Integration, HA-Sensoren für das Energie-Dashboard, Energiefluss-Grafik und Anordnung per Ziehen. Die Auswertung beginnt neu.
### Hinweise
- Update von 2.x ohne Änderung an bestehenden Einstellungen. Nach dem Update Home Assistant neu starten und die Seite neu laden (Strg+F5).
- Auf GitHub den Tag `v3.0.0` setzen.

## [2.9.2.5] - 2026-10-27
Die Integration heißt jetzt „Strom & Wärme“. Dazu eine zentrale Einstellungsseite, ein neuer Kopf und eine neue README.
### Neu
- **Neuer Name „Strom & Wärme“:** in HACS, Seitenleiste, Hinweisen und Dokumentation. Die Domain `fenster_heizung` bleibt gleich, bestehende Installationen laufen weiter.
- **Kopfzeile in jedem Modul:** Logo und Produktname stehen oben, darunter der Modulname. Das Logo wurde aus der Karte in Modul 1 in den Kopf verschoben.
- **Zentrale Einstellungsseite:** Der Knopf „Einstellungen“ oben rechts öffnet in jedem Modul dieselbe Seite. Sie listet alle Module mit Status, dazu Einrichtungsassistent, Darstellung, Sichern & Wiederherstellen, Diagnose und Modulverwaltung. Künftige Module erscheinen dort automatisch. Die einzelnen Knöpfe „Allgemein“, „Darstellung“ und „Einstellungen“ je Modul entfallen, „Anpassen“ bleibt in Modul 1.
- **README komplett neu**, mit Banner und aktuellen Bildern.
- Hinweis: Auf GitHub den Tag `v2.9.2.5` setzen.

## [2.9.2.4] - 2026-10-27
Modul 2: Darstellung ohne Geräte, glattere Speicher-Linien und ein Fehler beim Legionellenschutz.

### Behoben
- **Legionellenschutz ohne Erzeuger:** Er startete trotzdem jede Woche einen Lauf und meldete danach „abgebrochen“. Jetzt läuft er nur, wenn ein Wärmeerzeuger oder Heizstab gewählt ist.
- **Speicher-Diagramm:** Messwerte im Sekundentakt ließen die Linien fransig aussehen. Sie werden jetzt zu 12-Minuten-Mittelwerten zusammengefasst und weich gezeichnet, etwas dünner. Das Hover-Fenster zeigt weiter die echten Werte.
### Neu
- **Modul 2 ohne Geräte:** Fehlt der Wärmeerzeuger, die Pumpe oder der Heizstab, sagen das die Karten jetzt:
  - Warmwasser-Zeitplan: Hinweis „Noch kein Wärmeerzeuger gewählt“, der Plan ist abgedunkelt.
  - Zirkulation, Legionellenschutz, PV-Überschuss: statt unwirksamer Einstellungen ein Hinweis mit Knopf zur Auswahl.
  - „Einmal aufheizen“ und „Zirkulation 5 Min.“ sind abgedunkelt mit Grund.
  - Kacheln und Zustand nennen, was fehlt.
- Hinweis: Auf GitHub den Tag `v2.9.2.4` setzen.

## [2.9.2.3] - 2026-10-27
Fehlerbehebungen (Modul 1 und 2), eine neue Verlaufsgrafik in Modul 2 und die zweite Solaranlage in Modul 3.

### Behoben
- **Modul 1, Elektroheizer:** Wird er in den Einstellungen abgeschaltet, schaltet Modul 1 das Gerät aus und stellt die Thermostate des Raums wieder her. Vorher blieben sie aus. Auch beim Abschalten der Option „Thermostate abstellen“ kommen sie sofort zurück.
- **Modul 1, Update-Hinweis:** Maßgeblich ist jetzt die höchste Version unter allen Releases und Tags. Ein Tag wie `v2.9.2.3` wurde vorher übersehen, wenn schon ein älteres Release existierte.
- **Modul 2, Erzeuger:** Thermostat oder Wasserbereiter als Erzeuger: Zustand aus der Solltemperatur mit Hysterese, Verstellen von außen wird nach 10 Minuten korrigiert.
- **Modul 2, Sicherheit:** Meldet der obere Sensor 65 °C oder mehr, wird der Erzeuger abgeschaltet. Schutz- und PV-Temperatur höchstens 65 °C.
- **Modul 2, Aufräumen:** Wird das Modul ausgeschaltet oder ein Gerät abgewählt, schalten sich Heizstab und Pumpe, die das Modul eingeschaltet hat, wieder aus.
- **Modul 2, Anzeige:** „Legionellenschutz läuft“ im Status, die gewünschte Temperatur stimmt mit der Regelung überein, Eingabefelder mit Grenzen 55–65 und 50–65 °C.
- **Speicher-Kachel:** Fehlt ein Temperatursensor, wird er nicht mehr mit dem Wert von „Mitte“ vorgetäuscht.
### Neu
- **Modul 3, zweite Solaranlage** (zum Beispiel Balkonkraftwerk): zweiter Leistungssensor und optional zweiter Ertragszähler. Beide Anlagen werden addiert (Energiefluss, Kopfkarte, Verlauf, Tagessummen, 7 und 30 Tage, Autarkie, Kosten). Meldet eine Anlage „nicht verfügbar", zählt sie als 0 W.
  - Die Kopfkarte zeigt „davon Balkon …“, die Solar-Kachel zeigt den Anteil der zweiten Anlage.
  - Beide Anlagen lassen sich benennen (zum Beispiel „Dach“ und „Balkon“).
  - Im Tagesverlauf erscheint die zweite Anlage als dünne Linie.
  - Hinweis „… liefert nichts“, wenn eine Anlage seit 10 Minuten unter 5 W liegt, während die andere mindestens 400 W liefert.
- **Modul 2, Verlauf der letzten 24 Stunden** im Stil der Berichte aus Modul 1: Legende, gestrichelte Hilfslinien, Soll-Stufen aus dem Zeitplan, Erzeuger-Zeiten, Pumpenbalken und Hover-Anzeige.
### Hinweis
- Auf GitHub den Tag `v2.9.2.3` setzen, damit die Update-Prüfung die Version findet.

## [2.9.2.2] - 2026-10-27
Nur Fehlerbehebungen in Modul 3.

### Behoben
- **Nachts „Keine Messwerte“:** Meldet der Solar-Sensor „nicht verfügbar“ oder „unbekannt“ (Wechselrichter nachts), gilt das jetzt als 0 W. Im Tagesverlauf blieb sonst der letzte Abendwert stehen und täuschte Solarstrom über die Nacht vor.
- **Negative Solarwerte** (zum Beispiel −3 W) werden auf 0 gesetzt.
- **Sommerzeit-Umstellung:** Bei 7 und 30 Tagen, aus Leistung gerechnet, landete die letzte Stunde eines Umstelltags am Folgetag. Zuordnung und Datumsbeschriftung folgen jetzt dem lokalen Kalendertag.
- **Tagesdiagramm:** Die Achse hat höchstens fünf runde Schritte statt einer Linie pro kW.
- **Kleine kWh-Werte:** unter 10 kWh zwei Nachkommastellen (0,03 statt 0,0).
- **Netz im Energiefluss:** „Einspeisung“ erscheint erst ab 20 W, wie bei den Linien.
- **Hinweise:** Fehlt die Langzeitstatistik der gewählten Sensoren oder schlägt das Laden fehl, steht jetzt der Grund unter dem Diagramm.

## [2.9.2.1] - 2026-10-27
### Neu
- **Modul 3, Batterie-Leistung:** Neben einem Sensor mit Vorzeichen lassen sich jetzt **zwei Sensoren** wählen, einen für Laden und einen für Entladen (jeweils positive Werte, einer von beiden reicht). Gilt für Energiefluss, Kopfkarte, Verlauf und Hinweise.
### Technik
- `energy` im Backend kennt `ent.bchg`, `ent.bdis` und `bmode`. Versionsnummern mit vier Teilen (2.9.2.1) werden bei der Update-Prüfung richtig verglichen.

## [2.9.2] - 2026-10-27

### Behoben
- **Modul 3, 7 und 30 Tage:** Energiezähler in Wh (oder MWh) wurden wie kWh gerechnet, die Summen waren dadurch um den Faktor 1000 falsch. Einheiten (Wh, kWh, MWh) werden jetzt umgerechnet.
- **Diagramm „Energie pro Tag“:** Bei sehr großen Werten zeichnete die Achse tausende Linien. Die Achse hat jetzt höchstens fünf runde Schritte (1, 2, 5 × 10ⁿ) und eine feste Obergrenze.
### Neu
- Für 7 und 30 Tage lassen sich auch **Leistungssensoren** (W, kW) wählen. Die Summen werden aus den Stunden-Mittelwerten berechnet. Bleiben die Felder leer, wird aus den Sensoren für Solar und Netz oben gerechnet; ein Hinweis unter dem Diagramm zeigt das an. Fehlt jeder Sensor, steht „Sensor fehlt“ statt falscher Zahlen.

## [2.9.1] - 2026-10-27
### Neu
- **Modul 3: Energie-Übersicht** (Heizung, Strom und PV auf einer Seite): Kopfkarte mit Hausverbrauch und Solar-Anteil, Zeitraum Heute / 7 Tage / 30 Tage, Kacheln, animierter Energiefluss mit Batterie, Heizung und Warmwasser, Leistungskurve und Tagesbalken, Verteilung, Kosten und Vorteil mit den Preisen aus Modul 1, Heizungskarte (Wärme gespart, Elektroheizer, Warmwasser) und Hinweise. Einstellungen für Solar, Netz (mit Vorzeichen), Haus, Batterie und drei Energiezähler.
- **Entitäten-Auswahl mit Suche** im ganzen Dashboard (Assistent, Allgemein, Raumoptionen, Modul 2 und 3): Name, Entity-ID und aktueller Wert, Suchfeld, passende Vorschläge zuerst.
### Technik
- `set_modules` kennt `on.en` und `energy` (geprüfte Sensor-IDs, Vorzeichen). Die Einstellungen von Modul 3 liegen im Backend statt im Browser und sind in der Sicherung enthalten. Bestehende Browser-Einstellungen aus der Vorschau werden einmalig übernommen.
- Neue Prüffunktion `clean_energy` in `wasser.py`.

## [2.9.0] - 2026-10-27
### Neu
- **Module:** Das Dashboard bekommt eine Modul-Leiste und eine Modulverwaltung („+ Module“). Modul 2 und eigene Module lassen sich ein- und ausschalten, weitere Module über HACS oder die Adresse einer Moduldatei hinzufügen. Platzhalter für geplante Module. Eigene Moduldateien werden noch nicht geladen, ihre Seite ist ein Platzhalter.
- **Modul 2: Warmwasser und Zirkulation:** Speicher-Ansicht mit Verlauf, Zeitplan für Erzeuger und Pumpe (Mo–Fr / Wochenende), Zirkulation nach Zeitplan, Bei Bedarf, Intervall oder aus, Rücklauf-Grenze, Legionellenschutz mit Nachweis, Heizstab bei PV-Überschuss (Vorrang vor den Raumheizern), „Einmal aufheizen“, „Zirkulation 5 Min.“, „Abwesend“, Zustandsblock mit Hinweisen und Duschen-Schätzung. Verbrühschutz ab 65 °C.
- **Kopfkarten-Hintergründe** nach Tageszeit, Jahreszeit oder Wetter, auf Wunsch mit eigenen Fotos (höchstens 12).
- Die Sicherung enthält jetzt Kopfkarten-Hintergründe, Module und die Einstellungen von Modul 2.

### Behoben
- **Ansichts-Umschalter:** „Meine Ansicht“ und „Kompakt / Detail“ wurden seit 2.8.0 auf einen schmalen Streifen gestaucht, weil der Batterie-Balken der Ventil-Diagnose denselben Klassennamen hatte. Beide haben jetzt eigene Namen.
### Technik
- Neues Modul `wasser.py` (Rechenlogik und `WasserManager`, Takt 30 Sekunden, Speicher `fenster_heizung_wasser`). Neue WebSocket-Befehle `get_modules`, `set_modules`, `set_wasser`, `wasser_cmd` (Schreibbefehle nur für Administratoren); `get_state` liefert `modules` und `wasser` mit.
- Das Layout hat das neue Feld `hero` (`mode`, `own` mit bis zu 12 Bildern, je höchstens 300 000 Zeichen). Eigene Module: Adresse muss auf `.js` enden und mit `https://`, `/local/` oder `/hacsfiles/` beginnen.
- Das Modul schaltet nur ausgewählte Geräte und tut nichts, solange kein Speichersensor und keine Pumpe gewählt ist. Fehler beim Schalten landen im Fehlerprotokoll.

## [2.8.0] - 2026-10-27
### Neu
- **Einrichtungsassistent** in acht Schritten (Räume, Fenstermeldung, Heizung & Energie, Luftfeuchte, PV & Elektroheizer, Meldungen, Zusammenfassung). Räume werden aus den Bereichen von Home Assistant vorgeschlagen. Der Assistent startet unter Allgemein oder direkt im leeren Dashboard.
- **Gerätediagnose** unter Allgemein: Status aller Geräte und Dienste, „Zuletzt gemeldet“, Fehlerprotokoll (letzte 200 Einträge, kopierbar), Gesamtanzeige mit „Erneut prüfen“.
- **Ventil-Diagnose:** Batterie, letzte Meldung und Prüfung, ob das Ventil Befehle übernimmt („reagiert nicht“).
- **Fensterkontakt-Diagnose:** nicht erreichbar, Batterie leer oder schwach, seit Tagen unverändert (Standard 7 Tage), keine Meldung, lange offen.
- **Batterie-Quelle** wählbar: Prozent-Sensor, Binärsensor (optional umgekehrt) oder keine Überwachung, automatisch erkannt aus Gerät, Geräte-Sensoren oder Geräteklasse „Batterie“.
- **Benachrichtigung bei Geräteproblemen** über einen wählbaren Dienst, höchstens einmal pro Problem und 24 Stunden. Hinweise in den Raumkarten öffnen die Diagnose.
- **Strompreis und Einspeisevergütung** wahlweise als Festwert oder aus einer Entität (€/kWh oder ct/kWh, Rückfall auf den Festwert); Festwerte erlauben zwei Nachkommastellen, auch mit Komma.
### Geändert
- Die drei Raumluft-Kacheln „Gelüftet“, „Wand“ und „Kritisch ab“ (und Luftfeuchte, Taupunkt, Schimmel) stehen immer nebeneinander. „über 90 %“ heißt jetzt „> 90 %“.
### Technik
- Neues Modul `diag.py` mit Fehlerprotokoll, Befehlsprüfung und Problem-Benachrichtigung; neue WebSocket-Befehle `get_diag` und `clear_diag` (nur Administratoren). Das Protokoll liegt im Speicher `fenster_heizung_diag`.
- Allgemeine Einstellungen haben die neuen Schlüssel `valve` (`warn`, `days`, `notify`, `batsrc`) sowie `price_mode`, `price_sensor`, `feed_mode`, `feed_sensor` im Block `pv`. Zahlen mit Komma werden akzeptiert.
- Fehler beim Schalten von Thermostaten und Heizern, bei Benachrichtigungen und der PV-Auswertung landen zusätzlich im Protokoll.

## [2.7.0] - 2026-10-26
### Neu
- **Elektroheizer mit PV-Überschuss:** In jedem Raum kann ein Elektroheizer eingerichtet werden. Er heizt nur, wenn genug Überschuss ins Netz ginge. Der Überschuss wird nach Priorität auf mehrere Heizer verteilt.
- **Leistungsstufen** (z. B. 800, 1200, 1800 W) werden automatisch hoch- und heruntergeschaltet, je nach Überschuss. Alternativ nur die höchste Stufe. Die Raumkarte zeigt die aktuelle Stufe, die Schwellen und den freien Überschuss.
- **Klima-Geräte mit Voreinstellungen** (z. B. H1, H2, H3): Jede Stufe bekommt eine Voreinstellung. Die Zieltemperatur am Gerät wird auf Wunsch hochgesetzt und danach zurückgestellt.
- **Thermostate aus**, solange der Heizer läuft (Standard), danach mit den alten Werten wieder an.
- Einschaltverzögerung, Mindestlaufzeit, Reserve, Batterie-Schwelle und Zeitfenster. Sofort aus bei offenem Fenster oder wenn der Raum warm genug ist.
- **Heizer-Bericht** pro Raum (Tagesauswahl, Laufzeit, Energie, PV-Anteil, Vorteil in Euro, Diagramm, Ereignisse) und ein Gesamtbericht über 7 Tage.
- Neuer Block **PV-Heizer** im Dashboard (nur sichtbar, wenn ein Heizer eingeschaltet ist) und ein Chip „PV-Überschuss“ in der Kopfkarte.
- Neue Einstellungen unter **Allgemein → PV-Überschuss für Elektroheizer**.

### Behoben
- **„Jetzt prüfen“** fragt jetzt wirklich bei GitHub nach (vorher zeigte der Knopf nur den zwischengespeicherten Stand vom Start). Gibt es noch kein veröffentlichtes Release, wird der höchste Versions-Tag verwendet. Schlägt die Abfrage fehl, steht der Grund im Hinweis. Der Zwischenspeicher gilt nur noch eine Stunde.
- Raumluft-Karten ohne Sensor: Texte wie „Außenwand ca.“, „Kritisch ab“ und „über 90 %“ wurden auf schmalen Karten abgeschnitten. Die Felder brechen jetzt um, „Außenwand ca.“ heißt nur noch „Außenwand“. Geprüft bei Breiten von 320 bis 1400 Pixel mit und ohne Sensor.
### Technik
- Neue Module `pvlogic.py` (reine Rechenlogik) und `heater.py` (Heizer pro Raum, Verteilung alle 30 Sekunden). Neuer Schalter „Elektroheizer aktiv“ pro Raum mit eingeschaltetem Heizer.
- Neue Raumoptionen `htr_*`; der HA-Optionsdialog behält sie beim Speichern. Neue Layout-ID `pv`. Allgemeine Einstellungen haben den Schlüssel `pv`. Der Betriebszustands-Sensor hat das Attribut `heizer`.
- Der Heizer-Zustand (gemerkte Thermostate, Tageswerte, letzte 14 Tage) wird pro Raum gespeichert und übersteht Neustarts.
- Wird ein Raum mit laufendem Heizer entfernt, bleiben dessen Thermostate ausgeschaltet. Vorher den Heizer ausschalten.

## [2.6.1] - 2026-10-26
### Neu
- **Raumluft ohne Luftfeuchte-Sensor:** „Gelüftet vor X Std.“ mit Erinnerung (einstellbar, Standard 8 Std.), geschätzte Wandtemperatur, „kritische Feuchte“ ab der Schimmelgefahr an der Wand droht, Lüftungsempfehlung mit Countdown und ein Link zur Sensor-Auswahl.
- Der **Zeitpunkt des letzten Lüftens** wird pro Raum gespeichert und übersteht Neustarts. Fehlt er (erster Start), liest das Dashboard ihn aus dem Verlauf.

### Behoben
- Raumeinstellungen: Luftfeuchte-Sensor, Lüftungshinweise und Wetter-Anpassung wurden beim Öffnen des Dialogs nicht eingelesen. Beim Speichern ging ein gewählter Luftfeuchte-Sensor deshalb wieder verloren.
### Technik
- Neue Raumoption `air_every` (0–48 Stunden). Neue Attribute `zuletzt_gelueftet` und `lueften_nach_h` am Betriebszustands-Sensor.

## [2.6.0] - 2026-10-26
### Neu
- **Raumluft:** Luftfeuchte, Taupunkt und Schimmelrisiko pro Raum mit Lüftungsempfehlung (Dauer nach Außentemperatur) und Countdown bei offenem Fenster. Der Luftfeuchte-Sensor wird in den Raumeinstellungen gewählt.
- **Lernende Aufheizzeit** im Bericht pro Raum (Minuten pro Kelvin, getrennt nach Außentemperatur) mit Tipp für den Heizplan.
- **Wetterabhängige Absenkung:** Bei Sonne oder Milde sinkt die Zieltemperatur des Heizplans, bei Frost steigt sie. Grenzwerte einstellbar, pro Raum ausnehmbar, standardmäßig aus.
- **Sommermodus:** Heizpläne ruhen automatisch, wenn die mittlere Außentemperatur die Schwelle erreicht (oder immer, oder nie). Fenstermeldung und Erinnerungen bleiben aktiv.
- **Sichern und Wiederherstellen** aller Einstellungen als Datei, mit Zusammenfassung vor dem Einspielen.
- **Meine Ansicht:** eigene Raumauswahl, Reihenfolge und Bereiche pro Browser.
- **Update-Hinweis** im Dashboard mit „Das ist neu“ aus der GitHub-Release-Beschreibung, abschaltbar.
- Neuer Dialog **Allgemein** (Knopf oben rechts) für Sommermodus, Wetter-Anpassung, Sicherung und Updates.
### Technik
- Neues Modul `general.py` (Einstellungen, Sommermodus, Wetter-Anpassung, Update-Abfrage). Neue WebSocket-Befehle `get_general`, `set_general`, `get_update`, `get_learning`, `restore`.
- Der Regler lernt Aufheizphasen jede Minute und speichert bis zu 80 Messwerte (45 Tage).
- Neue Raumoptionen `humidity_sensor`, `air_hint`, `weather_adj`; der HA-Optionsdialog behält sie beim Speichern. Der Betriebszustands-Sensor hat die Attribute `luftfeuchte_sensor`, `lueftungshinweise`, `wetter_anpassung`.
- Der Update-Hinweis fragt `api.github.com` (höchstens alle 6 Stunden, nur wenn aktiviert).

## [2.5.1] - 2026-10-26
### Neu
- **Akzentfarbe wählbar** (8 Farben oder eigene) unter „Anpassen › Darstellung“. Sie färbt Kopfkarte, Knöpfe, Schalter, Links und Diagramme.
- **Eigene Raumfarben:** 12 Farben, eigene Farbe oder automatisch. Gilt auch im Pausen-Diagramm.
- **Optionales Raumfoto als Kartenhintergrund** (Detail- und Kompaktansicht). Das Bild wird verkleinert gespeichert, höchstens 12 Fotos.
- **Außentemperatur und Wetter in der Kopfkarte** mit Zustand, Luftfeuchte und Wind. Wetter-Entität und Außentemperatur-Sensor wählbar, abschaltbar.
- **Neue Symbolauswahl:** 39 realistisch farbige Symbole in fünf Gruppen, ohne Beschriftung (Tooltip), auch auf den Raumkarten und in der Kompaktliste. Die automatische Zuordnung nach Raumname erkennt mehr Begriffe.
### Geändert
- Dialog „Symbol wählen“ heißt jetzt „Raum anpassen“ (Symbol, Farbe, Foto) und bleibt nach der Auswahl offen.
### Technik
- `set_layout` speichert zusätzlich `accent`, `colors`, `photos` und `wx`. Das Backend prüft Farben (`#rrggbb`), Foto-Format (JPEG/PNG/WebP als Data-URL, höchstens 150.000 Zeichen) und Entitäten (`weather.*`, `sensor.*`). Die Liste der erlaubten Symbole wurde auf 39 erweitert.

## [2.5.0] - 2026-10-26
### Neu
- **Wochenansicht im Heizplan-Editor.** Alle sieben Tage erscheinen als Balken untereinander; der gerade bearbeitete Tag ist hervorgehoben, die anderen sind abgedunkelt. Ein Tipp auf einen Balken wählt den Tag.
- **Kompakt / Detail.** Ein Umschalter im Raumbereich wechselt zwischen Raumkarten und einer Listenansicht mit einer Zeile pro Raum (praktisch bei vielen Räumen auf dem Tablet). Die Auswahl wird pro Browser gemerkt.
- **Raumeinstellungen im Dashboard.** Das Zahnrad am Raum öffnet einen Dialog mit den Abschnitten Geräte, Regelung, Bedingungen, Erinnerung und Energie. Eingaben werden geprüft und gespeichert; der Raum lädt danach neu. „Raum hinzufügen“ und „Raum entfernen“ führen zur Integrationsseite von Home Assistant.
### Technik
- Neue WebSocket-Befehle `fenster_heizung/get_options` und `fenster_heizung/set_options` (nur Administratoren) mit Prüfung in `options.py`.

## [2.4.0] - 2026-10-26
### Neu
- **Bericht pro Raum.** Auf jeder Raumkarte öffnet „Bericht“ einen Tagesbericht mit 7-Tage-Leiste, Kacheln (Ø Temperatur, Pausenzeit mit Energie, Fensteröffnungen), Verlaufsdiagramm (Temperatur, Ziel des Thermostats, Pausenzeiten, Fenster-Markierungen, Tooltip beim Darüberfahren), Balken „Heizung aktiv / pausiert wegen Fenster“ und Ereignisliste. Die Daten stammen aus dem Verlauf von Home Assistant; für volle 7 Tage muss der Recorder mindestens so lange aufbewahren (Standard: 10 Tage).
- **Brennstoff wählbar:** Erdgas (m³, 10 kWh), Heizöl (l, 10 kWh), Flüssiggas (l, 6,6 kWh), Pellets (kg, 4,8 kWh) oder Wärmepumpe/Strom (kWh, mit JAZ/COP). „Energie pro Einheit (kWh)“ ersetzt „Energie pro m³ Gas“ und ist je Brennstoff vorbelegt. Beschriftungen, Einheiten und der Hinweistext im Dashboard folgen dem Brennstoff; bei gemischten Brennstoffen wird die Ersparnis in kWh Heizenergie gezeigt.
- **Gruppen und Zonen:** Räume lassen sich zu Gruppen (z. B. Obergeschoss) zusammenfassen – mit Kopfzeile, gemeinsamer Fensterregelung, Ein-/Ausklappen sowie Bearbeiten-Dialog (Name, Symbol, Räume, Reihenfolge).
### Hinweise
- Der bisherige Wert „Energie pro m³ Gas“ bleibt für Erdgas erhalten. Das Attribut `gespartes_gas_m3` gibt es weiterhin (nur bei Erdgas); neu sind `gespart_menge`, `einheit` und `brennstoff`.

## [2.2.3] - 2026-10-26
### Geändert
- **„Urlaub planen“ und „Einstellungen“ sind getrennt.** In der Karte „Anwesenheit & Urlaub“ gibt es jetzt zwei Knöpfe mit je eigenem Dialog:
  - **Urlaub planen:** nur Von, Bis und Vorheizen am Rückkehrtag.
  - **Einstellungen:** Absenktemperatur für Abwesenheit und Urlaub sowie die automatische Erkennung (Personen, Wartezeit). Speichern ändert den aktuellen Modus nicht.

## [2.2.2] - 2026-10-26
### Geändert
- **Neuer Kopf im Stil der übrigen Module:** Titel „Modul 1 – Fenster & Heizung“ ohne durchgehenden Balken, direkt auf dem Seitenhintergrund und bündig mit der Kopfkarte (wie Modul 3), darunter klein „Smarte Fenster- und Heizungssteuerung · Version x.y.z“. Die Versionsnummer wird aus der installierten Integration gelesen und passt sich bei jedem Update an. Auf schmalen Handys steht nur die Version unter dem Titel.
- **Logo** (MADDOG3010) als rundes Abzeichen unten rechts in der Kopfkarte. Die Grafik liegt unter `frontend/logo.png` und kann dort ausgetauscht werden.

## [2.2.1] - 2026-10-26
### Neu
- **„Warum?“ auf jeder Raumkarte.** Der Knopf neben dem Status öffnet eine Liste mit den Gründen für den aktuellen Zustand, zum Beispiel:
  - welches Fenster seit wann offen ist
  - ob die Verzögerung erreicht ist und seit wann die Heizung pausiert, sonst in wie vielen Minuten sie pausiert
  - ob Sperrzeit oder Außentemperatur das Pausieren verhindern, mit der aktuellen Außentemperatur und der Schwelle
  - ob der Schalter „Fensterregelung“ aus ist oder die Thermostate ausgeschaltet sind
  - Abwesenheit oder Urlaub und der aktuelle Heizplan mit der nächsten Änderung
- Die Liste aktualisiert sich bei geöffnetem Dialog von selbst.
- Neues Attribut `grund` am Sensor „Betriebszustand“ (wird nicht in der Datenbank aufgezeichnet), damit die Gründe auch in Automationen und Karten verwendet werden können.

## [2.2.0] - 2026-10-25
### Neu
- **Anwesenheit und Urlaub** für alle Räume, mit den Zuständen „Zu Hause“, „Abwesend“ und „Urlaub“ in einer neuen Karte im Dashboard.
- Bei „Abwesend“ und „Urlaub“ werden die Thermostate im Modus `heat` oder `auto` auf die Absenktemperatur gestellt. Ausgeschaltete Thermostate werden nicht eingeschaltet. Der Heizplan ruht in dieser Zeit.
- **Rückkehr:** Mit aktivem Heizplan gilt sofort wieder die Plantemperatur. Ohne Heizplan werden die vorherigen Solltemperaturen wiederhergestellt.
- **Urlaub planen:** Von und Bis, Absenktemperatur und optional das Vorheizen am Bis-Tag. Der Urlaub beginnt um 0 Uhr des Von-Tags. Mit Vorheizen gilt am Bis-Tag ab der eingestellten Uhrzeit wieder der Heizplan, ohne Vorheizen ab dem Tag danach. Danach springt der Zustand von selbst auf „Zu Hause“.
- **Automatisch abwesend:** Sind alle gewählten Personen (oder alle `person`-Entitäten) für die eingestellte Zeit unterwegs (15 bis 120 Minuten), wird „Abwesend“ gesetzt. Kommt eine Person nach Hause, geht es zurück auf „Zu Hause“. Ein von Hand gesetztes „Abwesend“ bleibt bestehen.
- Die Fensterregelung arbeitet weiter: Nach einer Fensterpause bleibt die Absenkung erhalten.
- Die Absenkung übersteht einen Neustart von Home Assistant.
- Raumkarten zeigen bei Abwesenheit oder Urlaub den Hinweis „Absenkung auf X °C, der Heizplan ruht“.
- Neuer WebSocket-Befehl `fenster_heizung/set_presence` (nur Administratoren), `get_state` liefert jetzt auch `presence`.
- Das Dashboard bekommt dafür den verschiebbaren Bereich „Anwesenheit“.

### Hinweis
- Ändern kann die Anwesenheit nur ein Administrator.

## [2.1.0] - 2026-10-25
### Neu
- **Der Heizplan kann ausgeschaltete Thermostate einschalten.** Im Plan-Editor wählst du „Nein“, „Heizen“ (heat) oder „Automatik“ (auto). Unterstützt ein Thermostat den gewählten Modus nicht, wird der andere Heizmodus genommen. Thermostate in anderen Modi, zum Beispiel cool, bleiben unberührt. Ist der eigene Heizungs-Sensor auf „Heizung aus“, ruht der Plan weiterhin.
- Tage im Heizplan bequemer wählen: Pro Schaltpunkt lassen sich mehrere Tage antippen, dazu gibt es die Kürzel „Mo–Fr“, „Sa–So“ und „Alle Tage“ sowie „Kopie“ zum Duplizieren eines Schaltpunkts.
- Die Beschriftung im Editor ist klarer: „Gilt an (mehrere Tage möglich)“ bei jedem Schaltpunkt und „Vorschau für Tag“ bei der Tagesvorschau.
- Neues Attribut `mode` im Heizplan (WebSocket `set_plan` und `get_state`).

### Hinweis
- Standard für bestehende und neue Pläne ist „Heizen“. Wer das nicht möchte, stellt im Editor „Nein“ ein.

## [2.0.1] - 2026-10-25

### Behoben
- Der Schalter „Heizplan aktiv“ sprang beim Einschalten ohne Meldung wieder aus, wenn noch kein Schaltpunkt eingerichtet war. Jetzt erscheint der Hinweis „Noch kein Heizplan eingerichtet“.

## [2.0.0] - 2026-10-24
### Neu
- **Heizplan** pro Raum: Schaltpunkte mit Tagen, Uhrzeit und Temperatur (5 bis 30 °C in 0,5-Grad-Schritten). Zu jedem Schaltpunkt werden die Thermostate im Modus `heat` oder `auto` auf die Zieltemperatur gestellt. Manuelle Änderungen bleiben bis zum nächsten Schaltpunkt bestehen.
- Der Heizplan arbeitet mit der Fensterregelung zusammen: Während eine Pause läuft, wird nichts gesetzt. Nach dem Schließen gilt die Temperatur, die laut Plan dann dran ist. Bei „Heizung aus“ (eigener Heizungs-Sensor) ruht der Plan.
- Heizplan im Dashboard bearbeiten: Tagesbalken mit Temperaturfarben, Vorschau je Wochentag, Schaltpunkte hinzufügen und löschen, Standardvorlage.
- Neue Entitäten pro Raum: Schalter **Heizplan aktiv** und Sensor **Heizplan Solltemperatur** (Attribute: `naechste_aenderung`, `naechste_temperatur`).
- **Dashboard anpassen** (nur Administratoren): Bereiche und Raumkarten per Ziehen verschieben, Anordnung wird für alle gespeichert.
- **Raumsymbole** aus 16 Symbolen wählbar.
- Neue Kopfzeile mit Logo und dem Namen „Fenster & Heizung“.
- Neue WebSocket-Befehle für das Dashboard: `fenster_heizung/get_state`, `set_layout` und `set_plan` (die beiden letzten nur für Administratoren).

### Hinweis
- Die Integration hängt zusätzlich von der Komponente `websocket_api` ab (bei jeder Installation vorhanden).
- Der Schalter „Fensterregelung aktiv“ hat jetzt das Attribut `funktion`, damit das Dashboard ihn vom Heizplan-Schalter unterscheiden kann.

## [1.5.2] - 2026-10-24

### Behoben
- Dashboard auf dem iPhone: Über der Titelzeile stand ein großer leerer Streifen, weil der Abstand zur Statusleiste doppelt gerechnet wurde.
- Dashboard auf dem Handy: Die Illustration überdeckte die Chips in der Kopfkarte. Sie ist jetzt kleiner und bleibt oben rechts.
- „0 von 1 Räumen“ heißt jetzt „0 von 1 Raum“.
- Ohne Pausen zeigt das Diagramm den Hinweis „Noch keine Pausen in den letzten 14 Tagen“.

## [1.5.1] - 2026-10-24

### Behoben
- Dashboard: Die Illustration in der Kopfkarte wurde auf dem Desktop unten abgeschnitten und bleibt jetzt immer vollständig sichtbar.
- Dashboard: Das Diagramm „Pausenzeit pro Tag“ wird in seiner echten Breite gezeichnet. Auf dem Desktop war die Schrift zu groß, auf dem Handy zu klein. Auf schmalen Bildschirmen steht die Beschriftung der Tage seltener, damit nichts überlappt.

## [1.5.0] - 2026-10-24
### Neu
- **Eigenes Dashboard** als Eintrag „Fenster & Heizung“ in der Seitenleiste. Es füllt sich automatisch mit allen eingerichteten Räumen, ohne Konfiguration und ohne Erweiterungen aus HACS.
- Kopfkarte mit Illustration und dem heute gesparten Gas, Kacheln für Heute, Monat, Jahr und Gesamt.
- Balkendiagramm der Pausenzeit der letzten 14 Tage, nach Räumen gestapelt.
- Raumkarten mit Raumsymbol, Status, Schalter „Fensterregelung“, Fenster- und Heizungskachel, Pausenzeit heute und 7-Tage-Verlauf.
- Hell und Dunkel folgen dem Design von Home Assistant; die Ansicht passt sich Handy, Tablet und Desktop an.
- Neue Attribute für das Dashboard: `zeitraum` und `verlauf` an den Pausen-Sensoren, `fenster` am Betriebszustand. Das Attribut `verlauf` wird nicht in der Datenbank aufgezeichnet.

### Hinweis
- Die Integration hängt jetzt von den Home-Assistant-Komponenten `frontend`, `http` und `panel_custom` ab (sind bei jeder Installation vorhanden).
- Der Seitenleisten-Eintrag verschwindet, sobald der letzte Raum entfernt wird.

## [1.4.2.2] - 2026-10-24
### Geändert
- Das Feld für die feste Gasleistung heißt jetzt „Feste Gasleistung des Raums (kW, nur ohne Raumfläche)“. Die Beschreibung erklärt, dass es nur gilt, wenn die Raumfläche 0 ist, und für ältere Tage vor Version 1.4.2.

## [1.4.2.1] - 2026-10-24
### Neu
- **Eigener Nachrichtentext** für die Erinnerung bei langem Lüften, wie das Feld „Nachricht“ bei den Aktionen in den Entwicklerwerkzeugen (mehrzeilig möglich).
- **Optionaler Titel** der Benachrichtigung.
- Platzhalter in Text und Titel: `{raum}`, `{minuten}` und `{fenster}` (Namen der offenen Fenster). Unbekannte Platzhalter bleiben unverändert stehen.

### Geändert
- Ohne eigenen Text gilt wie bisher: „Fenster in {raum} ist seit {minuten} Minuten offen.“

## [1.4.2] - 2026-10-24
### Neu
- **Genauere Raumberechnung** für das gesparte Gas: Mit Angabe von Raumfläche (m²), spezifischer Heizlast (W/m²) und Auslegungs-Außentemperatur wird die Heizleistung aus der Außentemperatur berechnet und während der Pause minütlich aufsummiert. Bei warmem Wetter sinkt die Ersparnis entsprechend. Ohne Außentemperatursensor wird pauschal mit halber Auslegungsleistung gerechnet.
- Neues Attribut am Sensor „heute“: `aktuelle_leistung_kw` und `berechnung`.
- **Benachrichtigungs-Aktionen per Auswahlmenü**: Die verfügbaren notify-Aktionen stehen wie in den Entwicklerwerkzeugen zur Auswahl (mehrere möglich, Suche und eigene Eingabe erlaubt).

### Geändert
- Ist die Raumfläche 0 (Standard), gilt weiterhin die feste Leistung in kW wie bisher.
- Ältere Einträge mit Komma-Text bei den Benachrichtigungsdiensten werden automatisch in die Auswahl übernommen.

## [1.4.1] - 2026-10-24
### Geändert
- „Energie pro m³ Gas“ lässt sich jetzt von 1 bis 40 kWh/m³ einstellen (bisher 5 bis 15), damit auch Flüssiggas (Propan, etwa 26 kWh/m³) möglich ist.

## [1.4.0] - 2026-10-24
### Neu
- Neue Sensoren pro Raum: **Heizung pausiert im Monat**, **im Jahr** und **gesamt** (Minuten), zusätzlich zu „heute“.
- Alle vier Pausen-Sensoren zeigen das grob geschätzte gesparte Gas als Attribute `gespartes_gas_m3` und `gespartes_gas_kwh`.
- Neue Einstellungen: **Gasleistung des Raums (kW)** und **Energie pro m³ Gas (kWh/m³)** für die Schätzung.
- Der Verlauf der letzten 400 Tage wird gespeichert; Pausen über Mitternacht werden auf beide Tage aufgeteilt.

### Hinweis
- Monat und Jahr beginnen mit dem Update bei 0. Bereits gespeicherte Daten bleiben erhalten.

## [1.3.0] - 2026-10-24
### Neu
- **Eigener Heizungs-Sensor** wählbar (climate, Schalter, Eingabe-Schalter, Binärsensor, Sensor, Auswahl). Hat er einen der eingestellten Zustände für „Heizung aus“, wird nicht geregelt und nur die Fenstermeldung bleibt aktiv.
- Neues Attribut `heizung_quelle` am Betriebszustand.
- Endet die Heizung während einer Pause, wird die Pause beendet, ohne die Thermostate zurückzustellen.

## [1.2.0] - 2026-10-24
### Neu
- Sensor **Heizung pausiert heute** (Minuten, Anzahl der Pausen, Beginn einer laufenden Pause).
- Sensor **Betriebszustand**: Regelung aktiv, Heizung pausiert, Heizung aus (nur Fenstermeldung) oder Regelung deaktiviert.

### Geändert
- Geregelt werden nur noch Thermostate im Modus `heat` oder `auto`. Alle anderen Modi bleiben unberührt.
- Das Speicherformat wurde erweitert; Daten aus 1.1.x werden übernommen.

## [1.1.2] - 2026-10-24
### Neu
- Icon für die Integration im Ordner `brand` (`icon.png`, `icon@2x.png`), angezeigt ab Home Assistant 2026.3.
- Repository-Struktur für HACS mit `hacs.json`, README und automatischer Prüfung.

## [1.1.1] - 2026-10-24
### Neu
- Mehrere Benachrichtigungsdienste möglich, getrennt durch Komma. Schlägt einer fehl, werden die anderen trotzdem versendet.

## [1.1.0] - 2026-10-24
### Neu
- **Sperrzeit** (von/bis, auch über Mitternacht): In dieser Zeit wird nichts abgeschaltet. Bei offenem Fenster wird alle 5 Minuten erneut geprüft.
- **Außentemperatur-Bedingung**: Optionaler Sensor und Schwelle, geregelt wird nur bei kälterem Wetter.
- **Erinnerung bei langem Lüften** über einen Benachrichtigungsdienst, einmal pro Öffnen.
- Optionale Felder lassen sich in den Einstellungen wieder leeren.

## [1.0.0] - 2026-10-24
### Erste Version
- Einrichtung pro Raum über das Menü: Fenstersensoren und Heizungsthermostate frei wählbar.
- Verzögerung nach Öffnen und nach Schließen.
- Aktion bei offenem Fenster: Thermostat ausschalten oder auf Absenktemperatur stellen.
- Zurückstellen von Modus und Solltemperatur nach dem Schließen. Der gemerkte Zustand überlebt einen Neustart.
- Schalter „Fensterregelung aktiv“ pro Raum.
- Deutsche und englische Oberfläche.

[2.2.1]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v2.2.1
[2.2.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v2.2.0
[2.1.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v2.1.0
[2.0.1]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v2.0.1
[2.0.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v2.0.0
[1.5.2]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.5.2
[1.5.1]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.5.1
[1.5.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.5.0
[1.4.2.2]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.4.2.2
[1.4.2.1]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.4.2.1
[1.4.2]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.4.2
[1.4.1]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.4.1
[1.4.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.4.0
[1.3.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.3.0
[1.2.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.2.0
[1.1.2]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.1.2
[1.1.1]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.1.1
[1.1.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.1.0
[1.0.0]: https://github.com/Maddog3010/ha-fenster-heizung/releases/tag/v1.0.0
