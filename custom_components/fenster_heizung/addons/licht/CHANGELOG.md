# Modul 18 Licht & Lampen

## 0.9.0 Build 13 – 2026-12-20 (Stabil)
- **Neue Seitenhülle (Strom & Wärme next2):** Kopf mit Lage-Satz, Bilanz (Lampen an, Räume, Heute, Hinweise), Einstellungen im gemeinsamen Blatt. Ohne next2 sieht die Seite aus wie bisher.

## [0.9.0] Build 12 - 2026-12-08
- Der Kopf bekommt in der Next-Version den neuen Stil (Farbe, Symbol, Mini-Szene, Kennzahlen wie bei den übrigen Modulen)

## [0.9.0] Build 11 - 2026-11-22
- **Lichtkarte in der Optik von Modul 0:** Böden, Wände, Türen, Fenster, Treppen und Möbel wie im Grundriss von Modul 0, im dort gewählten Stil (Modern, Bauplan, Hell)
- Räume mit Licht leuchten in der Mischfarbe ihrer Lampen, Räume ohne Licht sind abgedunkelt, Lampen im Plan mit Schein
- Raumnamen bleiben im Raum (auch auf Handy und iPad) und verdecken keine Lampen; zweite Zeile „58 % · 3 von 5 an“ bzw. „aus · 2 Lampen“
- Plaketten „seit …“ und „offline“ sitzen im Raum oben rechts
- Zoom (+/−, zwei Finger, Strg + Mausrad) und Vollbild wie in Modul 0
- **Nur noch Ansicht:** bearbeitet wird in Modul 0. „In Modul 0 bearbeiten“, „… Lampen nicht im Plan · in Modul 0 setzen“ und „… Räume ohne Bereich · in Modul 0 zuordnen“ führen dorthin; das Zuordnen direkt in der Lichtkarte entfällt
- Schalten bleibt: Raum antippen schaltet den Raum, Lampe antippen schaltet die Lampe, lang drücken öffnet das Detail
- Braucht Strom & Wärme ab 2026.11.4b57; ältere Versionen zeigen die bisherige Lichtkarte

## [0.8.0] Build 8 - 2026-11-22
- **Reiter „Regeln“** mit vier Arten: Bewegung → Licht, Alle weg → Alle aus, Alarm (Modul 11) → Licht an, Abends → Licht an
- Regeln laufen im Python-Teil, auch ohne offenes Dashboard; ausgeschaltet wird nur, was die Regel selbst angemacht hat
- Vorschläge aus Bewegungsmeldern, Personen, Modul 11 und Außenlampen; Pausieren für alle (1 Std. bis 1 Woche); Protokoll „Zuletzt“

## [0.7.0] Build 7 - 2026-11-22
- **Mini-Grundriss im Lampen-Fenster:** Platz per Tipp setzen oder versetzen, Etage wechseln, „Aus dem Plan nehmen“ – ohne in den Baukasten zu wechseln
- Der Raum der Lampe ist im Mini-Plan markiert; steht sie woanders, gibt es „Raum … übernehmen“. Lampen ohne jeden Raum bekommen ihn aus dem Platz
- Gespeichert wird zusammen mit der Lampe in Modul 0; die Art wandert mit in den Plan (neu: „Tisch“ auch im Plan)
- Leere Lichtkarte: „Grundriss zeichnen“ führt in den Baukasten von Modul 0

## [0.6.1] - 2026-11-22
- „Im Plan platzieren“ öffnet den Baukasten in Modul 0 (ab 2026.11.4b52) mit dem Werkzeug „Lampe“ und kehrt danach zu Modul 18 zurück – auch ohne Modul 11
- Im Baukasten stehen mit „Meine Lampen“ nur deine Lampen mit deinem Namen

## [0.6.0] Build 6 - 2026-11-22
- **Reiter „Lampen“**: „Meine Lampen“ – nur hinzugefügte Lampen (auch Gruppen) mit eigenem Namen, Raum (Räume aus Modul 0 oder Bereiche), Art und „bei Alle aus mitschalten“
- „Lampe hinzufügen“ mit Suche, Filtern, Mehrfachauswahl und **Testen** (Lampe blinkt kurz)
- Umstiegs-Frage: „Alle übernehmen“, „Selbst auswählen“ oder „Später“; Hinweis auf neue Lampen mit „Hinzufügen“/„Ausblenden“
- Letzter abgelehnter Befehl wird je Lampe gemerkt und in der Liste gezeigt
- Mit „Meine Lampen“ entfällt der Raum aus der Position im Plan; Einstellungen: „Welche Lampen?“

## [0.5.2] - 2026-11-22
- Zuordnung Fläche → Bereich steht ab Modul 0 Build 2 in der Raumliste von Modul 0 (wird einmalig übernommen, „Fläche zuordnen“ schreibt dorthin)

## [0.5.1] - 2026-11-22
- Flächen mit Bereich ohne Lampen gelten als zugeordnet („keine Lampen“)
- Noch nicht platzierte Lampen klar als eigene Punkte, verständliche Fehlermeldung beim Schalten

## [0.5.0] Build 5 - 2026-11-22
- **Lampen im Grundriss**: Werkzeug „Lampe“ im Baukasten von Modul 11, Lichtkegel am echten Platz
- Raum aus der Position für Lampen ohne Bereich, Plakette „offline“, „… Lampen nicht im Plan“ öffnet den Baukasten

## [0.4.0] Build 4 - 2026-11-22
- **Grundriss als Lichtkarte**: dritte Ansicht mit Flächen in der Lichtfarbe, Lampenpunkten, Etagen und Plaketten
- Fläche antippen = Raum schalten, Punkt antippen = Lampe, lang drücken = Detail
- Zuordnung Fläche → Bereich automatisch über den Namen oder von Hand; „Nicht im Grundriss“ als Schalter

## [0.3.0] Build 3 - 2026-11-22
- **Neue Optik**: Haus-Szene im Banner (Etagen aus Home Assistant, Fenster in Lichtfarbe), Kacheln 2.0, Szenenleiste, Raumkarten 2.0 mit Lichtschein in echter Farbe, Ansicht „Liste“, Lampen-Detail mit Ring und Weißton-Leiste
- Einstellungen → Darstellung: Optik „Neu“ oder „Wie bisher“, Ansicht Räume oder Liste

## [0.2.0] Build 2 - 2026-11-22
- **Technik**: „an seit“ übersteht einen Neustart, Brennstunden je Lampe und Tag (90 Tage), Räume schalten über passende Lichtgruppen
- Sensoren Lampen an, Licht heute, Längste an; eigener Speicher mit Kopie der bisherigen Einstellungen; 10 Tests

## [0.1.0] Build 1 - 2026-11-04
- **Jetzt als Addon**: unter Einstellungen › Addons installieren, pausieren und deinstallieren, Updates aus dem Katalog
- Wer das Lab „Licht & Lampen“ an hatte, bekommt das Addon beim Update automatisch, alle Einstellungen bleiben erhalten
