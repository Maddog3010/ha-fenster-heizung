# Messwerte next2

Verlauf der Messungen mit `python3 tests/ui/messen.py`, neueste oben.

## 2027.1.1n4 – gemessen am 22.12.2026

- panel.js: **0,69 MB** roh, **0,22 MB** gepackt

| Messung | normale CPU | CPU ÷ 4 (≈ Tablet) |
|---|---|---|
| Laden bis zum ersten Bild (Median aus 5) | 284 ms | 1.101 ms |
| Start: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 346 ms Rechenzeit · 0 eingefügte Knoten | 50 × · 1.565 ms Rechenzeit |
| Energie: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 314 ms Rechenzeit · 0 eingefügte Knoten | 50 × · 1.260 ms Rechenzeit |
| Hausfluss: Neuaufbauten bei 50 fremden Werten (10 s) | 53 × · 337 ms Rechenzeit · 0 eingefügte Knoten | 54 × · 1.402 ms Rechenzeit |
| next2-Testmodul Müllabfuhr (Daten-Schicht N1.5): Neuaufbauten bei 50 fremden Werten | 0 × · 0 eingefügte Knoten | 0 × |

„Fremde Werte“: Eine Entität, die das Modul nicht nutzt, ändert sich 5-mal pro Sekunde – wie ein Sensor irgendwo im Haus.
Ziel für next2 (N1.5 ff.): 0 Neuaufbauten bei fremden Werten; Laden der Startseite deutlich schneller (N6.1).

Gegen den Stand davor (abwechselnd gemessen, Median aus 15): 316 → 276 ms, gedrosselt 1.465 → 1.249 ms. Über die Leitung gehen beim ersten Laden 0,22 statt 0,96 MB (panel.js) und 0,96 statt 3,73 MB (Nachladepaket), weil Home Assistant jetzt gepackt ausliefert.

## 2026.12.3x17 – gemessen am 19.12.2026

- panel.js: **5,46 MB** roh, **1,43 MB** gepackt

| Messung | normale CPU | CPU ÷ 4 (≈ Tablet) |
|---|---|---|
| Laden bis zum ersten Bild (Median aus 5) | 337 ms | 1.566 ms |
| Start: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 1.081 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 5.597 ms Rechenzeit |
| Energie: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 562 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 2.469 ms Rechenzeit |
| Hausfluss: Neuaufbauten bei 50 fremden Werten (10 s) | 54 × · 650 ms Rechenzeit · 1.674 eingefügte Knoten | 55 × · 2.550 ms Rechenzeit |
| next2-Testmodul Müllabfuhr (Daten-Schicht N1.5): Neuaufbauten bei 50 fremden Werten | 0 × · 0 eingefügte Knoten | 0 × |

„Fremde Werte“: Eine Entität, die das Modul nicht nutzt, ändert sich 5-mal pro Sekunde – wie ein Sensor irgendwo im Haus.
Ziel für next2 (N1.5 ff.): 0 Neuaufbauten bei fremden Werten; Laden der Startseite deutlich schneller (N6.1).

## 2026.12.3x10 – gemessen am 19.12.2026

- panel.js: **5,39 MB** roh, **1,41 MB** gepackt

| Messung | normale CPU | CPU ÷ 4 (≈ Tablet) |
|---|---|---|
| Laden bis zum ersten Bild (Median aus 5) | 546 ms | 2.407 ms |
| Start: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 1.873 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 10.645 ms Rechenzeit |
| Energie: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 982 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 5.419 ms Rechenzeit |
| Hausfluss: Neuaufbauten bei 50 fremden Werten (10 s) | 54 × · 1.135 ms Rechenzeit · 1.674 eingefügte Knoten | 56 × · 6.473 ms Rechenzeit |
| next2-Testmodul Müllabfuhr (Daten-Schicht N1.5): Neuaufbauten bei 50 fremden Werten | 0 × · 0 eingefügte Knoten | 0 × |

„Fremde Werte“: Eine Entität, die das Modul nicht nutzt, ändert sich 5-mal pro Sekunde – wie ein Sensor irgendwo im Haus.
Ziel für next2 (N1.5 ff.): 0 Neuaufbauten bei fremden Werten; Laden der Startseite deutlich schneller (N6.1).

## 2026.12.3x8 – gemessen am 19.12.2026

- panel.js: **5,39 MB** roh, **1,41 MB** gepackt

| Messung | normale CPU | CPU ÷ 4 (≈ Tablet) |
|---|---|---|
| Laden bis zum ersten Bild (Median aus 5) | 466 ms | 2.417 ms |
| Start: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 1.857 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 10.858 ms Rechenzeit |
| Energie: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 970 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 5.448 ms Rechenzeit |
| Hausfluss: Neuaufbauten bei 50 fremden Werten (10 s) | 54 × · 1.183 ms Rechenzeit · 1.674 eingefügte Knoten | 56 × · 7.013 ms Rechenzeit |
| next2-Testmodul Müllabfuhr (Daten-Schicht N1.5): Neuaufbauten bei 50 fremden Werten | 0 × · 0 eingefügte Knoten | 0 × |

„Fremde Werte“: Eine Entität, die das Modul nicht nutzt, ändert sich 5-mal pro Sekunde – wie ein Sensor irgendwo im Haus.
Ziel für next2 (N1.5 ff.): 0 Neuaufbauten bei fremden Werten; Laden der Startseite deutlich schneller (N6.1).

## 2026.12.3x3 – Ausgangslage (Oberfläche wie next 2026.12.3n51) – gemessen am 19.12.2026

- panel.js: **5,34 MB** roh, **1,40 MB** gepackt

| Messung | normale CPU | CPU ÷ 4 (≈ Tablet) |
|---|---|---|
| Laden bis zum ersten Bild (Median aus 5) | 491 ms | 2.135 ms |
| Start: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 1.735 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 8.698 ms Rechenzeit |
| Energie: Neuaufbauten bei 50 fremden Werten (10 s) | 50 × · 936 ms Rechenzeit · 1.550 eingefügte Knoten | 50 × · 3.920 ms Rechenzeit |
| Hausfluss: Neuaufbauten bei 50 fremden Werten (10 s) | 54 × · 1.011 ms Rechenzeit · 1.674 eingefügte Knoten | 55 × · 4.525 ms Rechenzeit |

„Fremde Werte“: Eine Entität, die das Modul nicht nutzt, ändert sich 5-mal pro Sekunde – wie ein Sensor irgendwo im Haus.
Ziel für next2 (N1.5 ff.): 0 Neuaufbauten bei fremden Werten; Laden der Startseite deutlich schneller (N6.1).
Testumgebung ohne echte Daten (Module leer) – mit eingerichteten Modulen sind die Zahlen eher höher.
