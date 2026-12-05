# Vorlage für Release-Texte

Jeder Release-Text (Stabil, Beta und `next`) hat denselben Aufbau. Er steht im Chat immer in einem Codeblock, damit er sich unverändert in
GitHub einfügen und in `CHANGELOG.md` übernehmen lässt.

```
## [VERSION] - JJJJ-MM-TT

KURZE EINLEITUNG: Art und Nummer der Version, Basis, Besonderheit (ein Satz).

### Neu
- **Modul X · Thema:** Was jetzt möglich ist. Das Wichtigste steht in den ersten 140 Zeichen.

### Geändert
- **Modul X:** Was sich im Verhalten oder in der Bedienung ändert.

### Behoben
- **Modul X:** Was nicht stimmte und jetzt stimmt (Fehler-ID, wenn vorhanden).

### Sicherheit
- **Bereich:** Was abgesichert wurde.

### Für Entwickler
- Technische Änderungen ohne Wirkung für Nutzer (Kern, Tests, Aufbau).

### Hinweise
- Update-Reihenfolge, Neustart nötig, Sperren (z. B. nur Sponsor Max), Rückweg zur stabilen Version.
```

## Regeln

- Reihenfolge der Abschnitte immer wie oben; leere Abschnitte werden weggelassen.
- Ein Punkt = eine Zeile, beginnt mit `- **Modul X · Thema:**` (oder `**Bereich:**`). Die Update-Anzeige in Home Assistant liest nur die
  ersten 8 Punkte und je Punkt die ersten 140 Zeichen (`parse_notes` in `general.py`): Wichtiges nach vorn.
- Kein Markdown außer `**fett**` und `` `Code` ``. Keine Tabellen, keine Bilder, keine Überschriften unter `###`.
- Versionsformat: stabil `2026.12.1`, Korrektur `2026.12.1.1`, Beta `2026.12.1b36`, Neuaufbau `next` später mit `n` (z. B. `2027.1.1n1`).
- Zweig und Ziel nennt der Chat getrennt unter dem Codeblock (Pre-Release, Ziel `main`, `beta` oder `next`), nicht im Text selbst.
