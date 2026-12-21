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
