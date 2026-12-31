<p align="center">
  <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner.png" width="100%" alt="Strom &amp; Wärme: Heizung, Strom und Haus auf einer Seite">
</p>

<h1 align="center">Strom & Wärme</h1>

<!-- ha-marketplace:exclude-start -->
<p align="center">
  <a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=Maddog3010&repository=ha-fenster-heizung&category=integration"><img alt="Marketplace" src="https://img.shields.io/badge/Marketplace-Home%20Assistant-41BDF5?logo=homeassistant&logoColor=white"></a>
  <a href="https://github.com/Maddog3010/ha-fenster-heizung/releases"><img alt="Stabil" src="https://img.shields.io/github/v/release/Maddog3010/ha-fenster-heizung?label=Stabil&color=2dd4bf"></a>
  <a href="https://github.com/Maddog3010/ha-fenster-heizung/releases"><img alt="Beta" src="https://img.shields.io/github/v/release/Maddog3010/ha-fenster-heizung?include_prereleases&label=Beta&color=f59e0b"></a>
  <img alt="Home Assistant" src="https://img.shields.io/badge/Home%20Assistant-2024.11%2B-18bcf2">
  <a href="https://youtube.com/@strom_und_waerme"><img alt="YouTube" src="https://img.shields.io/badge/YouTube-@strom__und__waerme-FF0000?logo=youtube&logoColor=white"></a>
  <a href="https://github.com/sponsors/Maddog3010"><img alt="Sponsor" src="https://img.shields.io/badge/Sponsor-%E2%9D%A4-ea4aaa?logo=github-sponsors&logoColor=white"></a>
</p>
<!-- ha-marketplace:exclude-end -->

<p align="center"><b>Heizung, Strom und Haus auf einer Seite.</b><br>
Strom &amp; Wärme bündelt Heizung, Solarstrom, Elektroauto, Wetter und Sicherheit in einem Dashboard für Home Assistant.<br>
Du schaltest nur die Module ein, die du brauchst.</p>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_startseite_handy.png" width="20%" alt="Startseite am Handy"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_startseite.png" width="76%" alt="Startseite am Computer"></p>

<p align="center">
  <a href="#installation">Installation</a> ·
  <a href="#neue-oberfläche-vorabversion">Neue Oberfläche</a> ·
  <a href="#neu-in-2026122">Neu</a> ·
  <a href="#module">Module</a> ·
  <a href="#bedienung">Bedienung</a> ·
  <a href="#labs">Labs</a> ·
  <a href="#versionen-und-updates">Versionen</a> ·
  <a href="#häufige-fragen">Fragen</a> ·
  <a href="https://github.com/Maddog3010/ha-fenster-heizung/blob/main/CHANGELOG.md">Änderungen</a> ·
  <a href="#sponsor-werden">Sponsor</a> ·
  <a href="https://youtube.com/@strom_und_waerme">YouTube</a>
</p>

> 💗 **Kostenlos, offen und ohne Werbung, und das bleibt so.** Wenn dir die Integration hilft, freue ich mich über dein [Sponsoring](#sponsor-werden).

---

## Das steckt drin

| | Bereich | Was du bekommst |
|---|---|---|
| 🪟 | **Fenster & Heizung** | Pause bei offenem Fenster, Heizpläne, Anwesenheit und Urlaub, Raumsensor, Messräume, Luftentfeuchter mit Nachtmodus, Berichte, Elektroheizer mit PV-Überschuss |
| 🚿 | **Warmwasser** | Speicher, Zeitplan, Zirkulation, Legionellenschutz, Heizstab bei Überschuss |
| ⚡ | **Energie und Gerätestrom** | Solar, Netz, Batterie, Kosten und Autarkie. Pro Gerät: woher kam der Strom, was hat der Lauf gekostet, wann startest du am besten |
| 🚗 | **Elektroauto** | go-e und KEBA lokal oder jede Wallbox über Home Assistant regeln, nach Sonne, Strompreis und Abfahrtszeit laden, Ladestatistik, Laden unterwegs |
| 🌦️ | **Wetter und Sicherheit** | Eigene und amtliche Warnungen, Rauch-, Gas- und Wassermelder je Raum, Notfall-Blatt und Wartung |
| ☀️ | **Solar-Prognose** | Sonnenbogen, Prognose gegen Ertrag, eigene Prognose mit Open-Meteo und lernender Verschattung |
| 🏠 | **Startseite** | Ampel, Wetter, Personen, Alarm und Hinweise auf einen Blick |
| 📱 | **Tablet-Modus** | Alles ohne Scrollen, Ruhemodus, PIN und Display per Bewegungsmelder, Geräte-Wand |
| 🏷️ | **Tags & Karten** | RFID-Karten und NFC-Sticker lösen feste Aktionen aus |
| 🧪 | **Labs** | Neue Funktionen zum Ausprobieren, ab Werk aus |
| 🗺️ | **Räume** | Alle Räume mit Temperatur, Fenstern, Licht, Meldern und Komfort-Note, je Raum eine eigene Seite |
| 🗓️ | **Plan** | Die nächsten 24 Stunden für Auto, Warmwasser, Heizung und Geräte, mit Kostenvergleich, Freigaben je Gerät und Not-Aus |
| 📊 | **Bericht und Mitteilungen** | Der Monat in einem Satz, Ziele mit Hochrechnung, eine Stelle für alle Meldungen mit Ruhezeit |
| 🗑️ | **Alltag** | Müllabfuhr, Licht & Lampen, Abrechnungen und Saugroboter, fest eingebaut und einzeln abschaltbar |
| ⚙️ | **Einstellungen** | Alles an einem Ort: Haus-Werte, Messwerk, Suche, Verlauf mit Rückgängig |
| 💾 | **Sicherung** | Als Datei oder automatisch auf deinen Homeserver |
| 💗 | **Sponsor-Lounge** | Extras für Sponsoren, Sponsor Max mit Wächter, Heizplan-Assistent und Woche voraus |

---

## Installation

Ab **Home Assistant 2026.11** ist der frühere Community Store HACS als **Marketplace** fest eingebaut (**Einstellungen → Marketplace**). Es muss nichts mehr extra installiert werden.

<p><a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=Maddog3010&repository=ha-fenster-heizung&category=integration"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Strom &amp; Wärme im Marketplace von Home Assistant öffnen"></a></p>

1. Auf den Knopf oben tippen – oder **Einstellungen → Marketplace → Über Link hinzufügen** und `https://github.com/Maddog3010/ha-fenster-heizung` eintragen. Für eigene Repositories verbindet sich der Marketplace einmal mit GitHub.
2. **Strom & Wärme** installieren und Home Assistant **neu starten**.
3. **Einstellungen → Geräte & Dienste → Integration hinzufügen → Strom & Wärme**. Pro Raum ein Eintrag mit Fenstersensoren und Thermostaten.
4. In der Seitenleiste **Strom & Wärme** öffnen. Der **Einrichtungsassistent** führt in acht Schritten durch Räume, Fenstermeldung, Heizung, Luftfeuchte, PV und Meldungen. Jeden Schritt außer dem ersten kannst du überspringen.

<details>
<summary>Home Assistant 2026.10 oder älter (mit HACS)</summary>
<br>

1. **HACS** öffnen, oben rechts die drei Punkte, **Benutzerdefinierte Repositories**.
2. `https://github.com/Maddog3010/ha-fenster-heizung` eintragen, Kategorie **Integration**.
3. **Strom & Wärme** installieren, Home Assistant neu starten und weiter mit Schritt 3 oben.

Beim Update auf Home Assistant 2026.11 zieht HACS mit allen Downloads automatisch in den Marketplace um.
</details>

Die Module 2 bis 4 sind ab Werk an, alle weiteren aus. Einschalten und einrichten kannst du sie unter **Einstellungen → Module**.

---

## Neue Oberfläche (Vorabversion)

<p align="center"><img src="docs/next2/anleitung/bilder/heute_desktop.jpg" width="62%" alt="Startseite Heute am Desktop"> <img src="docs/next2/anleitung/bilder/heute_handy.jpg" width="18%" alt="Startseite Heute am Handy"></p>

**Ein kompletter Neuaufbau der Oberfläche – gleiche Module, gleiche Daten, neue Bedienung.** Am Desktop führt dich die Seitenleiste zu Heute, deinen Favoriten und allen Modulen; oben sucht **Strg K** Module, Seiten, Einstellungen und Sensoren und führt einfache Befehle aus. Jede Modulseite hat denselben Aufbau: Kopf mit einem Satz zur Lage, Kennzahlen, Inhalt und rechts „Verbunden mit“. Einstellungen öffnen sich als Blatt dort, wo du gerade bist.

- **Optik „Glas“:** Karten wie Glasscheiben vor einem Zimmer, 107 neue Symbole und ein 3D-Haus, das Tag, Abend und das Wetter vor deiner Tür zeigt. Auf schwachen Geräten automatisch ohne Durchsicht.
- **Heute:** Lage-Satz, vier Kennzahlen, Hausplan, Räume, Hinweise mit Aktion und Schnellaktionen.
- **Räume:** alle Räume nach Etagen mit Komfort-Note, je Raum eine eigene Seite. Deine Räume aus Modul 1 und dem früheren Grundriss ziehen von selbst um.
- **Fenster & Heizung:** neu gegliedert, alle Einstellungen in einem Blatt, Regeln fürs ganze Haus, je Raum ein Blatt mit Ziel, Heizplan und Verlauf, geschätzte Wärme in kWh.
- **Plan:** ein gemeinsamer Plan für Auto, Warmwasser, Heizung und Geräte über 24 Stunden. Je Gerät stellst du „zeigen“, „vorschlagen“ oder „steuern“ ein, der Not-Aus nimmt alles zurück.
- **Bericht, Ziele, Mitteilungen:** der Monat in einem Satz, Ziele mit Hochrechnung und eine Ruhezeit für alle Meldungen.
- **Warum? und Rückgängig:** Jede Schaltung nennt ihren Grund und lässt sich zurücknehmen.
- **Einstellen in Sätzen:** Einstellungen lesen sich als Sätze, dazu Vorlagen und Haus-Profile „Sparen“, „Urlaub“ und „Gäste“.
- **Handy und Tablet:** feste Leiste unten am Handy, Übersicht für die Wand am Tablet.
- **Ruhiger Modus:** Neues sammelt sich in der Glocke statt in Fenstern; Alarme kommen sofort.
- **Einrichtung:** Sensor-Vorschläge je Rolle, wachsendes Fluss-Bild und Vorzeichen-Prüfung live.
- **Hell und barrierefrei:** Kontrast mindestens 4,5 : 1, sichtbarer Fokus, alles per Tastatur.
- **Schneller:** Start etwa dreimal so schnell; die Seite baut nur neu, wenn sich etwas Angezeigtes ändert.
- **Entfallen:** die Wahl „Wie bisher“ in den Modulen und der Tablet-Aufbau „Leiste unten“, Modul 0 mit dem gezeichneten Grundriss (jetzt „Räume“), der Addon-Katalog (Module 17, 18, 20 und 21 sind fest eingebaut) und der Haus-Autopilot (jetzt „Plan“).

Die Vorabversion gibt es für **Sponsor Max** im Next-Kanal (siehe [Versionen und Updates](#versionen-und-updates)). Zurück zur stabilen Version geht es jederzeit über den Marketplace bzw. HACS; deine Einstellungen bleiben erhalten. Alles Weitere steht in der Anleitung [Die neue Oberfläche (PDF)](docs/Bedienungsanleitung_Neue_Oberflaeche.pdf).

---

## Neu in 2026.12.2

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.12.2.png" width="760" alt="Neu in Version 2026.12.2"></p>

**Dein Auto unterwegs, deine Prognose, dein Start-Knopf.** Modul 8 spricht jetzt auch KEBA direkt an und trägt Ladungen unterwegs ein. Modul 16 rechnet eine eigene Prognose mit Wetter von Open-Meteo, Modul 3 bekommt das Sparschwein 2.0, und die Wetterstation meldet Regen an Modul 9 und 10.

| | Was ist neu |
|---|---|
| 🚗 **Modul 8 · KEBA direkt** | KEBA KeContact (auch SolarEdge EV Charger) lokal im Netzwerk, „Welche Wallbox passt?“, gesperrte Wallbox freigeben, vier Messwerte als Entitäten (Ladeleistung, Energie dieser Ladung, Zählerstand, Auto angesteckt) |
| 🔌 **Modul 8 · Laden unterwegs** | Ladungen an fremden Säulen von Hand eintragen und ändern. Sie zählen in Kosten, Kilometern und Verbrauch mit. Dazu Kilometerstand je Ladung, Hinweis bei Kilometer-Sprung und „Anpassen“ in der Statistik |
| 🧾 **Modul 20 · Alle Einträge** | Fahrtkosten mit Filter nach Fahrzeug, Art und Jahr, Summen je Monat, Verbrauch je Volltankung. Einträge lassen sich bearbeiten und löschen |
| ☀️ **Modul 16 · Eigene Prognose** | Neue Quelle mit Wetter von Open-Meteo (ohne Konto), bis zu 8 Anlagen mit mehreren Flächen und optional lernender Verschattung |
| 🐷 **Modul 3 · Sparschwein 2.0** | Genauer gerechnet und aufgeschlüsselt, auch für die Zeit vor der Aufzeichnung in Home Assistant |
| 🌧️ **Modul 9 und 10 · Wetterstation** | Regen-Melder (nass/trocken) und Regenmenge in mm. Modul 9 erinnert beim Regenbeginn ans offene Fenster, Modul 10 rechnet mit dem gemessenen Regen |
| 💶 **Modul 14 · Stabil 1.0** | Stromtarif mit Preisen in Viertelstunden, Tibber oder Octopus Energy direkt, bestes Fenster je Gerät und Preisalarm |
| 🏠 **Alle Module · Start-Knopf** | Ein Tipp in der Kopfleiste führt zurück zur Startseite |
| 🚦 **Fernschalter** | Umfragen und Versions-Meldung lassen sich ohne neues Release abschalten (`GET /v1/flags`) |
| 🔧 **Aus den Hotfixes 2026.12.1.x** | Automarken in Modul 8, „Läuft dauerhaft“ in Modul 4, Akku-Schwelle je Melder, Startempfehlung in Modul 16, Preisdiagramm in Modul 14 |
| 🛠️ **Behoben** | Strom-Reiter in Modul 19 wackelt nicht mehr · „In Betrieb seit“ im Sparschwein klappt nicht mehr zu · Lab Wäsche-Wetter nutzt die Messwerte aus Modul 9 |

Die vollständige Liste steht im [CHANGELOG](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/CHANGELOG.md).

<details>
<summary><b>Neu in 2026.12.1</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.12.1.png" width="760" alt="Neu in Version 2026.12.1"></p>

**Dein Hausfluss, neu gerechnet.** Modul 19 rechnet den Fluss im Hintergrund und bekommt eine neue Ansicht mit Zeitreise und Blick nach vorn. Dazu kostet der Akku in Modul 4 endlich, was er wirklich kostet.

| | Was ist neu |
|---|---|
| ⚡ **Modul 19 · Hausfluss** | Fluss-Rechner im Backend (ruhiger, weniger Last), Teilchen auf den Linien, Detail-Blatt, Strompreis am Netz, Ladeart am Auto, Akku-Modus und Ladestand. Neue Ansicht mit Quellen-Kreisen, „Heute: woher → wohin“, Zeitreise und „In 2 Stunden“ |
| 🔋 **Modul 4 · Speicherkosten** | „Automatisch“: Sonnen- und Netzstrom im Akku werden getrennt gerechnet, mit Verlust. Neue Kachel „Speicher kostet aktuell“ |
| 🗑️ **Modul 17 · Müllabfuhr** | Sensor je Abfallart, Sensor-Prüfung, Einrichtungs-Hilfe, Einstellungen in Reitern, gemeinsame Abholtermine |
| 🧾 **Modul 20 · Abrechnungen** | Weitere Positionen im Preis, z. B. Netznutzung oder Reduzierung §14a |
| 🔥 **Modul 1** | „Heizung unverändert lassen“ bei offenem Fenster · Thermostate im Modus „heat_cool“ werden wieder geregelt |
| 🛠️ **Fehlerprotokoll** | Freiwilliges Tagesprotokoll, einmal am Tag und bereinigt |
</details>

<details>
<summary><b>Neu in 2026.11.5</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.11.5.png" width="760" alt="Neu in Version 2026.11.5"></p>

**Dein Haus auf dem Tablet, ohne Scrollen.** Der Tablet-Modus ist komplett neu aufgebaut, Modul 0 „Haus & Grundriss“ ist stark gewachsen, und ein Elektroheizer hilft jetzt auch bei Frost.

| | Was ist neu |
|---|---|
| 📱 **Tablet-Modus neu aufgebaut** | Alle Module passen ohne Scrollen auf eine Seite, mit Leiste an der Seite, Reitern je Modul und Startseite. Ruhebilder (Uhr, Energie, Hausfluss, Wetter-Szene bei Warnung), Nachtruhe, wählbare Startseite und Display-Schalter |
| 🏠 **Modul 0 · Haus & Grundriss** | Baukasten im Vollbild mit Katalog und Suche, Vorlagen zum Start, Keller, Dachboden und Dachschrägen, Schnitt-Ansicht, Suche „Wo ist …?“, Notfallplan zum Drucken, Möbelliste |
| 💎 **Haus & Grundriss für Sponsor Max** | Zeitreise, Belegung, WLAN-Abdeckung, Leitungen in der Wand, Gegenstands-Pakete und Fahrzeuge, jetzt als Addons |
| 🔥 **Modul 1 · Zusatzheizung bei Frost** | Ein Elektroheizer hilft mit Netzstrom, wenn es draußen friert und der Raum zu kalt bleibt. Mit Sicherheitsabfrage, Höchstdauer, Leistungs- und Preisgrenze |
| 🛠️ **Rückmeldung zu deinen Fehlern** | Im Fehlerprotokoll siehst du, ob ein gemeldeter Fehler offen, in Arbeit oder behoben ist, und in welcher Version |
| 🗳️ **Umfragen** | Kurze Fragen vom Entwickler, Mitmachen ist freiwillig |
| ✨ **Neues Icon** | Flammen-Blitz im Marketplace, bei Geräten & Diensten und im Kopf jeder Seite |

> **Hinweis:** Die Zusatzheizung bei Frost schaltet einen Elektroheizer auch ohne Aufsicht ein. Nutze nur ein Gerät, das der Hersteller dafür freigibt, und stelle an der Steckdose zusätzlich ein automatisches Aus ein.
</details>

<details>
<summary><b>Neu in 2026.11.4</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.11.4.png" width="760" alt="Neu in Version 2026.11.4"></p>

**Ein Bauplan für dein ganzes Haus.** Mit dem neuen **Modul 0** zeichnest du deinen Grundriss einmal, und alle Module nutzen ihn: Wärmekarte in Modul 1, Melder in Modul 11, Lichtkarte in Modul 18.

| | Was ist neu |
|---|---|
| 🏠 **Modul 0 · Haus & Grundriss (neu, Beta)** | Baukasten mit Türen und Fenstern, Treppen, Möbeln, Außenbereich, Haustechnik und Notfall-Punkten, Sonnenlicht und Ebene „Jetzt“ mit echten Werten |
| 💡 **Modul 18 · Licht & Lampen (Addon)** | Lichtkarte im Grundriss, Räume leuchten in der echten Lampenfarbe, Regeln (Bewegung, Alle weg, Alarm, Abends) |
| 🎄 **Weihnachten & Adventskalender** | Automatisch vom 1. bis 27. Dezember auf „Heute“ und am Wandtablet: Lichterkette, Schnee und Kalender, mit Countdown bis Heiligabend und Tagesinhalten |
| ⚡ **Modul 1 · Elektroheizer 2.0** | Einrichten in vier Schritten mit Gerätevorschlägen, Leistung messen und Testlauf |
| 🚗 **Modul 8 · Stabil 1.0** | Laden mit Sonne und nach Preis, Planung bis zur Abfahrt, Ladestatistik mit Nachweis, Gastfahrzeug, Schutz vor überfahrenem Ladelimit |
| 🔥 **Modul 11 · Stabil 1.0** | Alarm mit Stufen und „Verstanden“, Grundriss mit Ausgängen, Diagnose und Wartung |
| ✅ **Ebenfalls stabil** | Modul 9 · Wetter & Warnungen · Modul 14 · Stromtarif (Vorabversion) · Modul 17 · Müllabfuhr (Addon) · Modul 20 · Abrechnungen (Addon) |

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul0_grundriss.png" width="520" alt="Modul 0: Grundriss mit Räumen, Möbeln, Meldern und Raumtemperaturen"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_weihnachten_start.png" width="760" alt="Startseite mit Weihnachts-Theme: Lichterkette und Adventskranz"></p>

📖 [**Bedienungsanleitung (PDF)**](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/docs/Bedienungsanleitung.pdf) · [Alle Änderungen](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/CHANGELOG.md)
</details>

<details>
<summary><b>Neu in 2026.11.3</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.11.3.png" width="760" alt="Neu in Version 2026.11.3"></p>

**Dein Haus als Szene, und das Elektroauto dazu.** Haus-Szenen in Modul 1, 3 und auf der Startseite, ein komplett neues Modul 8, der Gaszähler in Modul 3, Modul 19 und Modul 16 stabil, und oben im Kopf Knöpfe für **Chat und E-Mail**.

| | Was ist neu |
|---|---|
| 🏠 **Startseite und Modul 1** | Haus-Kopf als Szene, Kacheln mit Zustandsfarben, Hinweise-Zentrale mit „Später“, Raumkarte 2.0, Grundriss als Wärmekarte |
| ⚡ **Modul 3 Energie** | Energie-Szene im Banner, Energiefluss, neue Diagramme und Kosten-Treppe, Gaszähler |
| 🚗 **Modul 8 Elektroauto** | Carport-Szene, Überschuss-Balken mit Restzeit, Abfahrt aus dem Kalender, Ladestatistik mit Kilometern und Verbrauch |
| 🌦️ **Modul 9 und Modul 16** | Alle DWD-Warnungen mit Stufen, Wetter-Szene, Vorsorge · Solar-Prognose mit Sonnenbogen und Treffsicherheit |
| 🌐 **Modul 19 Hausfluss** | Strom-Reiter mit „Woher kam der Strom?“, bis zu vier Kacheln links und rechts und zwei unten |
| 📒 **Haus-Energiebuch** | Zählt alle 20 Sekunden, woher der Strom im ganzen Haus kommt und wohin er geht |
| 💬 **Support-Chat und E-Mail** | Chat direkt im Dashboard, dazu oben im Kopf die Knöpfe 💬 und ✉️: [support@stromwaerme.dev](mailto:support@stromwaerme.dev) |
| 💗 **Sponsor** | Freischalten mit GitHub direkt im Panel, „Auf Max hochstufen“ |

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul19_4x4.png" width="520" alt="Modul 19: vier Kacheln links und rechts, zwei unten"></p>
</details>

---

## Module

Jedes Modul hat eine eigene **Version mit Build** (zum Beispiel „v1.5 · Build 1“) und eine **Stufe**. Ein Tipp auf die Plakette im Modulkopf zeigt die letzten Änderungen. Alle Module zusammen stehen unter **Einstellungen → System → Versionen & Updates → Modulversionen**.

| Stufe | Version | Bedeutung |
|---|---|---|
| 🟢 **Stabil** | ab 1.0 | Geprüft und für den Alltag gedacht. Einstellungen bleiben bei Updates erhalten. |
| 🔵 **Vorabversion** | 0.9 | Fertig bis auf Feinschliff. Einstellungen bleiben erhalten. |
| 🟠 **Beta** | 0.5 bis 0.8 | Arbeitet mit echten Daten, zum Testen. Fehler sind möglich. |
| ⚪ **In Entwicklung** | 0.1 bis 0.4 | Konzept zum Durchklicken mit Beispielwerten, steuert noch nichts. |

Eine neue Funktion hebt die Modulversion um 0.1 und setzt den Build auf 1. Eine Fehlerbehebung erhöht nur den Build.

| Nr. | Modul | Stufe | Was es macht |
|---|---|---|---|
| – | **Räume** | Neu | Alle Räume des Hauses nach Etagen: Klima, Fenster, Licht, Melder, Geräte, Komfort-Note, Notfall-Blatt. Ersetzt Modul 0 |
| – | **Plan** | Neu | Hausplan für 24 Stunden mit Freigaben je Gerät und Not-Aus. Ersetzt den Haus-Autopiloten |
| – | **Bericht** | Neu | Monat in einem Satz, Ziele, Vorjahr, Verlauf der Mitteilungen |
| 1 | **Fenster & Heizung** | Stabil 1.9 | Pause bei offenem Fenster, Heizpläne, Anwesenheit und Urlaub, Raumsensor, Präsenzmelder, Messräume, Luftentfeuchter, Berichte, Elektroheizer, Zusatzheizung bei Frost |
| 2 | **Warmwasser & Zirkulation** | Stabil 1.1 | Speicher, Zeitplan, Zirkulationspumpe, Legionellenschutz, Heizstab bei PV-Überschuss, Anpassen |
| 3 | **Energie** | Stabil 1.7 | Solar, Netz, Batterie und Hausverbrauch, Tag/Woche/Monat/Jahr, Energie-Szene, Kosten und Autarkie, Gaszähler, Sparschwein 2.0, Anpassen |
| 4 | **Gerätestrom** | Stabil 1.5 | Geräte-Szene, Gerätekarten mit Herkunfts-Ring und Restzeit, Geräte-Seite mit Programm-Kurve, bestes Startfenster, Standby, Monatsziel, Dein Jahr, Speicherkosten, „Läuft dauerhaft“, Tablet-Wand |
| 5 | Lüftung & Raumluft | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ mit echten Werten |
| 6 | Rollläden & Beschattung | Beta 0.9 (neue Oberfläche) | Rollläden und Markise: Hitzeschutz, Zeiten, Windschutz, Tagesplan |
| 7 | Wärmepumpe | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ mit echten Außenwerten |
| 8 | **Elektroauto & Wallbox** | Stabil 1.1 | go-e und KEBA direkt (auch SolarEdge EV Charger) oder andere Wallboxen über Home Assistant (Easee, Zaptec, Wallbox, Alfen, openWB, OCPP …), Carport-Szene, Überschuss-Balken, Abfahrt aus dem Kalender, Ladeplan, Statistik, Laden unterwegs, Sensoren je Fahrzeug |
| 9 | **Wetter & Warnungen** | Stabil 1.1 | Wetter-Szene, Stufen 1–4 wie beim DWD, alle amtlichen Warnungen, 48-Stunden-Zeitleiste, Aktionen mit Aussperrschutz, Vorsorge, Regen-Melder und Regenmenge der Wetterstation, Tablet-Alarm |
| 10 | Garten & Bewässerung | In Entwicklung 0.1 | Konzept mit Gartenplan |
| 11 | **Rauch- & Sicherheitsmelder** | Stabil 1.0 | Haus-Szene, Alarm mit Stufen und „Verstanden“, Melder-Karten, Batterie-Prognose, Melder je Raum, Notfall-Blatt mit Fluchtweg, Wartung mit Jahresband, Abfahrt-Prüfung, Quellen-Wächter, Wochen-Selbsttest |
| 12 | Pool & Sauna | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ |
| 13 | Batteriespeicher | Beta 0.9.2 (neue Oberfläche) | Zendure oder anderer Speicher: Sparpilot nach Strompreis, Sonne und Wetter, Sparbuch, auf Wunsch Planung durch eine KI |
| 14 | **Dynamischer Stromtarif** | Stabil 1.0 | Tibber oder Octopus Energy direkt oder Preis-Sensor, Viertelstunden heute und morgen, Preisband mit Woche, bestes Fenster je Gerät, Preisalarm, „Lohnt sich dein Tarif?“ |
| 15 | **Wartung & Erinnerungen** | Stabil 2.0 (neue Oberfläche) | Termine nach Zeit, festem Monat oder Zähler, Erinnerung aufs Handy, Termine aus den Modulen 11, 20 und 21, Vorschläge aus dem Wetter, Kalender und Sensor, Heft als PDF. Anleitung: [Anleitung_Modul15_Wartung.pdf](docs/Anleitung_Modul15_Wartung.pdf) |
| 16 | **Solar-Prognose** | Stabil 1.0 | Sonnenbogen, Prognose gegen Ertrag je Stunde, korrigierte Prognose, Eigene Prognose mit Open-Meteo, Anlagen einzeln, Sensoren für Automationen |
| 17 | **Müllabfuhr** | Stabil 1.0 | Straßen-Szene, bis zu 10 Abfallarten, Erinnerung mit Knöpfen, Reinholen, Wer ist dran, Verlauf, Sensor je Abfallart, Einrichtungs-Hilfe |
| 18 | **Licht & Lampen** | Vorabversion 0.9 | Lampen verwalten und Räumen zuordnen, Regeln, dimmen, Lichtfarbe, Szenenknöpfe |
| 19 | **Hausfluss** | Stabil 1.5 · Sponsoren | Dein Haus als Fluss-Bild mit Fluss-Rechner im Hintergrund, Herkunfts-Ring, Neue Ansicht mit Zeitreise und „In 2 Stunden“, Akku-Modus, Strom-Reiter, Kompaktkarte, Wand-Ansicht fürs Tablet |
| 20 | **Abrechnungen** | Stabil 1.7 | „Bekomme ich Geld zurück?“: Hochrechnung, Abschläge mit Empfehlung, Rechnungsprüfung mit Beleg, Fahrtkosten mit allen Einträgen für E-Auto und Verbrenner, Vorräte, Preise für alle Module |
| 21 | Saugroboter | In Entwicklung 0.1 | Roboter-Karte, Raum-Kacheln mit Ampel, Karte, Woche, Wartung |

Die Module 5, 6, 7, 10, 12 und 13 zeigen **Konzeptseiten** zum Durchklicken (mit eigenem Szenen-Banner). Alle Zahlen dort sind Beispiele, diese Module schalten nichts.

<details>
<summary><b>Räume</b> (neu, ersetzt Modul 0)</summary>
<br>

- **Übersicht:** alle Räume nach Etagen, umschaltbar zwischen Wärme, Licht und Sicherheit. Die Bilder zeigen den Zustand: Fenster auf, Heizkörper an, Licht an.
- **Raum-Seite:** Lage in einem Satz, Klima, Fenster, Heizung, Geräte, Licht, Melder und der Tagesverlauf.
- **Anlegen, einstellen, löschen:** an einer Stelle, auch für Räume ohne Heizung. Gelöschte Räume lassen sich 30 Tage lang zurückholen.
- **Komfort-Note:** 1 ist sehr gut, aus Temperatur, Luftfeuchte und CO₂, soweit Fühler da sind.
- **Notfall-Blatt:** Fluchtwege, Haupthähne und Nummern zum Drucken.
- **Umzug:** Räume aus Modul 1 und dem früheren Grundriss werden zusammengeführt. Bei Unklarheiten fragt die Seite nach. Möbel und Zeichnungen werden nicht übernommen.
</details>

<details>
<summary><b>Plan</b> (neu, ersetzt den Haus-Autopiloten)</summary>
<br>

- **Ein Plan für alles:** Auto, Warmwasser, Heizung und Geräte über 24 Stunden, mit Sonne, Akku und Strompreis in einem Bild und den Kosten mit und ohne Plan.
- **Freigaben je Gerät:** „zeigen“, „vorschlagen“ oder „steuern“. Steuern stellen Administratoren ein, ab Sponsor. Nach dem Update steuert der Plan nichts.
- **Vorrang:** Fenster offen, Abwesend, Urlaub, Frost und Alarm gehen immer vor.
- **Not-Aus:** nimmt alles zurück, was der Plan angestoßen hat. Drücken darf ihn jeder.
</details>

<details>
<summary><b>Bericht und Mitteilungen</b> (neu)</summary>
<br>

- **Bericht:** der Monat in einem Satz, Stromkosten, Sonnenanteil, Komfort-Note, Ersparnis durch den Plan und die letzten 12 Monate. Vorjahr, PDF und Ziele für Sponsoren.
- **Mitteilungen:** Du legst fest, welches Handy welche Meldung bekommt. Dieselbe Meldung kommt nicht doppelt.
- **Ruhezeit:** Nachts wartet alles bis zum Morgen. Alarm, Frost und Unwetter kommen immer sofort.
</details>

<details>
<summary><b>1 · Fenster & Heizung</b></summary>
<br>

- **Fensterregelung:** Ist ein Fenster länger als eingestellt offen, pausiert die Heizung im Raum, beim Schließen geht sie wieder an. Herstellerprofile für Tado, Homematic IP, AVM FRITZ!, Shelly TRV, Aqara und Danfoss Ally. Mit „Heizung unverändert lassen“ bleibt sie je Raum, wie sie ist, zum Beispiel bei einer trägen Fußbodenheizung. Thermostate im Modus „heat_cool“ werden wie heizende Thermostate geregelt.
- **Heizplan:** Wochenplan je Raum, Sommermodus und Wetter-Anpassung.
- **Anwesenheit und Urlaub:** Home-Zone, Personen und Urlaubsplanung senken die Temperatur. Je Raum geht auch „Mensch im Raum = heizen auf … °C“ mit Präsenz- oder Bewegungsmelder.
- **Raumsensor (optional):** Raumwert neben dem Thermostat, gelernte Aufheizzeit, Taupunkt, Offset-Ausgleich und „Aus bei Ziel“.
- **Haus-Szene und Raumkarten:** Raumkarten mit Bild und „Warum?“ als Zeitleiste.
- **Messraum:** Räume nur mit Temperatur und Feuchte, ohne Thermostat, auch außen (Terrasse, Carport). Fehlen Messräume, die noch in der Sicherung stehen, holt „Zurückholen“ sie zurück.
- **Luftentfeuchter:** Regelung nach der Raumfeuchte, bis zu vier Geräte, Vorziehen bei PV-Überschuss oder günstigem Strom. Mit **Nachtmodus**, nachts nur bei hoher Feuchte oder ganz aus, und Meldungen erst am Morgen.
- **Elektroheizer mit PV-Überschuss:** Einrichten in vier Schritten mit Gerätevorschlägen, Leistung messen und Testlauf. Heizer bearbeiten, pausieren, in einen anderen Raum stellen oder entfernen.
- **Zusatzheizung bei Frost:** Ein Elektroheizer hilft mit Netzstrom, wenn es draußen friert und der Raum zu kalt bleibt, auch ohne PV-Anlage. Mit Raumsensor (Pflicht), Uhrzeit, Laufzeitgrenzen, höchster Netzleistung und auf Wunsch einer Preisgrenze über Modul 14.
- **Bericht** mit Heizzeit, Pausen und Ersparnis.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_fenster_heizung.png" width="560" alt="Modul 1"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_entfeuchter_nacht.png" width="300" alt="Entfeuchter Nachtmodus"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_entfeuchter_karte.png" width="360" alt="Entfeuchter-Karte"></p>
</details>

<details>
<summary><b>2 · Warmwasser & Zirkulation</b></summary>
<br>

Zeitplan mit Zieltemperaturen, Zirkulationspumpe, Legionellenschutz und Heizstab bei PV-Überschuss. Karten lassen sich anpassen wie in Modul 1. Die Sicherheitsgrenze (zum Beispiel 65 °C) hat immer Vorrang und ersetzt keinen Verbrühschutz.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_warmwasser.png" width="560" alt="Modul 2"></p>
</details>

<details>
<summary><b>3 · Energie</b></summary>
<br>

Solar, Netz, Batterie und Hausverbrauch für Tag, Woche, Monat und Jahr, mit ‹ › zum Blättern. Kacheln mit Verlauf und Vergleich zur Vorperiode, Diagramm zum Antippen, Kosten als Treppe bis zur Bilanz, Prüfung der Vorzeichen, optional eine zweite Solaranlage. Karten lassen sich anpassen wie in Modul 1.

- **Energie-Szene** im Banner: dein Haus mit Solar, Batterie und Netz, dazu der Energiefluss.
- **Gaszähler:** Zählerstand-Sensor in m³ oder kWh wählen, dann zeigt eine Karte Tag, Woche, Monat und Jahr, mit Abrechnungsjahr, Preisliste mit „gültig ab“, Grundpreis und Abschlag.
- **Sparschwein 2.0:** Was dir die Anlage seit „In Betrieb seit“ gespart hat, aufgeschlüsselt. Liegt der Beginn vor dem ersten Monat in der Langzeitstatistik von Home Assistant, wird die Zeit davor aus deinen Jahreswerten, aus dem Zählerstand der Sensoren oder geschätzt ergänzt.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_energie.png" width="560" alt="Modul 3"></p>
</details>

<details>
<summary><b>4 · Gerätestrom</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_szene.png" width="760" alt="Geräte-Szene"></p>

- **Geräte-Szene im Banner:** die drei wichtigsten Geräte hängen an einer Stromleiste. Laufende Geräte bekommen ein leuchtendes Kabel (gelb Solar, violett Batterie, rot Netz) und ihre Leistung als Plakette. Links der Herkunfts-Ring und das **Monatsziel** „€ mit Sonne gespart“.
- **Gerätekarten:** HD-Bild mit Herkunfts-Ring, Zustand „läuft“, „fertig“ oder „bereit“, „noch ~ Min. · fertig ~ Uhr“ ab drei gelernten Läufen, Kosten, Ersparnis, letzter Lauf und Startempfehlung mit **Erinnern**. „Karten wie bisher“ holt die alten Karten zurück.
- **Geräte-Seite** beim Antippen: Zustand, Anteile, **Standby** in W und € im Jahr, **bestes Startfenster** als Bild (Solarprognose als Fläche, Preisband aus Tibber), **Programm-Kurve** des Laufs nach Herkunft gefärbt, **Durchlauf-Protokoll** und **typischer Lauf** aus den letzten 10 Läufen.
- **„Läuft dauerhaft, nicht verschiebbar“:** je Gerät einstellbar. Kühlschrank, Pumpe oder Router bekommen keine Verschiebe-Empfehlung mehr und zählen nicht in die Tarif-Fenster. Läuft ein Gerät im Schnitt länger als 20 Stunden am Stück, schlägt die App die Einstellung selbst vor.
- **Gerätestrom mit dynamischem Preis:** Kosten und Ersparnis gelten mit dem Preis-Sensor aus den Haus-Werten, sonst mit dem aktuellen Preis aus Modul 14, sonst mit dem Festpreis.
- **Startfenster aller Geräte**, **Woher der Strom kam** und **Dein Jahr** („Mit Sonne gewaschen: 19 von 24“, als Bild zum Teilen).
- **Tablet-Modus:** quer eine Geräte-Wand mit sechs großen Kacheln, hoch die Liste. **Bewegung** Aus · Dezent · Voll.
- **Speicherkosten:** „Automatisch“ rechnet Sonnen- und Netzstrom im Akku getrennt (Einspeisevergütung bzw. Strompreis, dazu der Verlust, Standard 90 %). Kachel „Speicher kostet aktuell“ mit Mischpreis, heute und im Monat. „Fester Wert“ und „Kostenlos (0)“ bleiben wählbar.
- **Anpassen:** Karten und Geräte verschieben und ausblenden.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_karten.png" width="420" alt="Gerätekarten"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_tablet.png" width="420" alt="Tablet-Wand"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_kopf.png" width="760" alt="Geräte-Seite"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_startfenster.png" width="420" alt="Bestes Startfenster"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_kurve.png" width="420" alt="Programm-Kurve"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_protokoll.png" width="420" alt="Durchlauf-Protokoll"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_jahr.png" width="420" alt="Dein Jahr"></p>

Die Aufteilung ist eine Näherung aus Messwerten im 20-Sekunden-Takt. Die Startzeit kommt aus Modul 16 oder Forecast.Solar, sonst aus dem Mittel der letzten 7 Tage deines PV-Sensors.
</details>

<details>
<summary><b>6 · Rollläden & Beschattung</b> (Beta 0.9, nur neue Oberfläche)</summary>

Fährt Rollläden, Jalousien und Markisen aus Home Assistant. Ab Werk ist jede Automatik aus.

- **Fahrprobe:** Du siehst einmal zu, danach kennt das Modul die Richtung. Ohne Probe fährt nichts.
- **Dein Haus in 3D:** Dach, Etagen, Fenster, Balkone, Gauben und Terrassenüberdachung stellst du auf den Zentimeter ein, dann fährst du jeden Rollladen durch Antippen am Haus. Tags läuft die Sonne, nachts der Mond in seiner aktuellen Phase, beides für deinen Ort gerechnet.
- **Vier Regeln** mit den Stufen aus, zeigen und steuern: Hitze draußen halten, morgens und abends, Sonnenwärme nutzen, im Urlaub bewohnt wirken.
- **Schutz:** Eine offene Tür schließt nie von selbst. Bei Frost nach Nässe fährt nichts von selbst. Außenjalousien haben eine eigene Windgrenze.
- **Markise:** Gelenkarm, Aufdach, Unterdach oder senkrecht, bis zu sechs. Sie fährt vor Wind und Gewitter ein, bei Regen und am Abend. Von selbst ausfahren geht mit eigenem Windmesser und nach einem Probelauf von 14 Tagen. Ohne Home Assistant, Funk oder Strom fährt sie nicht ein, dafür braucht es einen Windwächter am Antrieb.
- **Warum?** nennt zu jeder Fahrt den Grund und nimmt sie zurück.
- Anleitung: [Anleitung_Modul6_Rolllaeden.pdf](docs/Anleitung_Modul6_Rolllaeden.pdf)

</details>

<details>
<summary><b>8 · Elektroauto & Wallbox</b> (Stabil 1.1)</summary>
<br>

go-e Charger und KEBA KeContact (auch SolarEdge EV Charger, BMW, Audi) lokal im Netzwerk **oder jede Wallbox mit Home-Assistant-Integration**. „Andere Wallbox“ im Store sucht die Integration und schlägt die Entitäten vor. Die Info „Welche Wallbox passt?“ hilft bei der Wahl. Betriebsarten Aus, Sonne, Sonne + Netz, Voll und Ladeplan mit Abfahrtszeit, Ziel-Ladestand, Strompreis und PV-Prognose (Modul 16). Dazu RFID-Karten je Fahrzeug, Hausanschluss-Schutz und Ladestatistik.

- **Ansicht:** Carport-Szene und Ladeband bis zum Ziel, **Überschuss-Balken** mit der eingestellten Leistung (1 oder 3 Phasen) und Restzeit bis Start oder Stopp, Überschuss-Vorschau für den Rest des Tages, Abfahrt aus dem Kalender je Fahrzeug, Strompreis als Chip im Banner, Tablet-Wandansicht „Laden“, „Heute“ und „Warum gerade so?“ als Zeitleisten.
- **Fahrzeuge:** eigene Sensoren und eigenes Aussehen je Fahrzeug, Automarken von Škoda über Tesla bis Porsche und bei „Andere“ eine eigene Marke (bis 20 Zeichen).
- **Messwerte der Wallbox:** am Gerät „Strom & Wärme · Elektroauto & Wallbox“ vier Entitäten – Ladeleistung Wallbox (W), Energie dieser Ladung (kWh, beginnt bei jeder Ladung neu), Wallbox Zählerstand (kWh) und Auto angesteckt. Damit lassen sich Werte aus einer eigenen Wallbox-Integration ersetzen. Für KEBA entfallen so Umwege, die HA-Integration „KEBA KeContact“ kann entfernt werden.
- **KEBA:** gesperrte Wallbox freigeben und zweite Steuerung erkennen.
- **Ladestatistik:** Tag, Woche, Monat und Jahr, pro 100 km und je Karte · **Kilometer & Verbrauch** (Sonnen-Kilometer, Verbrauch nach Außentemperatur, Jahreskilometer mit Leasing-Grenze) · Ladungen bearbeiten, zusammenführen und mehrere auf einmal ändern · Import aus der go-e-App (CSV) · Ladenachweis als PDF · eine laufende Ladung überlebt einen Neustart von Home Assistant. „Anpassen“ ordnet die Karten der Statistik, die Anordnung gilt für alle Nutzer.
- **Laden unterwegs:** Ladungen an fremden Säulen mit Datum, Ort, kWh, Betrag und optional Kilometern von Hand eintragen und ändern. Sie zählen in Geladen, Kosten, Kilometern und Verbrauch mit, erscheinen als blauer Balken im Diagramm und in der Liste („unterwegs“). Der Sonnenanteil rechnet nur das Laden zu Hause. Gespeichert wird in Home Assistant, es gilt auf allen Geräten.
- **Kilometerstand je Ladung:** mit Hinweis bei einem Kilometer-Sprung und Nachtragen der Stände aus Ladungen.
- **Für Automationen:** Sensoren je Fahrzeug und das Ereignis `fenster_heizung_ladung_beendet`.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_elektroauto.png" width="560" alt="Modul 8"></p>
</details>

<details>
<summary><b>9 · Wetter & Warnungen</b> (Stabil 1.1)</summary>
<br>

- **Wetter-Szene als Banner:** dasselbe Haus wie auf der Startseite. Sturm, Gewitter, Hagel, Frost und Hitze sind im Bild zu sehen, Rollläden und Markise zeigen, was die Aktionen getan haben.
- **Stufen 1–4 wie beim DWD** für eigene Warnungen: Sturm, Gewitter, Hagel, Starkregen (mm/h), Frost & Glätte, Hitze. Dazu **alle amtlichen Warnungen** von DWD (mit Vorabinformation), NINA und MeteoAlarm.
- **48-Stunden-Zeitleiste**, Warnkacheln mit Bogen gegen die Grenze, Verlauf über 90 Tage.
- **Eigene Wetterstation (optional):** unter Einstellungen → Modul 9 → Warnungen → „Wetterstation“ lassen sich der Nass/Trocken-Melder (bei der WS90 „Feuchte“) und die Regenmenge in mm (bei der WS90 „Niederschlagsmenge“) wählen. Bei Regenbeginn steht „Es fängt an zu regnen“ im Protokoll, und eine Fenster-Erinnerung nennt die offenen Fenster (abschaltbar). Nässe zählt für die Glätte-Warnung. Modul 10 rechnet mit der Regenmenge „Regen der letzten 24 h“.
- **Aktionen** ab Stufe, mit Bedingung (abwesend, tagsüber …), Verzögerung und **Aussperrschutz** für Rollläden an Türen. „Verstanden“, „Alles schließen“ und „Aussetzen“ im Modul und als Knöpfe in der Handy-Meldung.
- **Vorsorge:** Hausakku voll halten, Auto vorladen, Hitzeschutz, Frost-Hinweis. **Alarm auf dem Wandtablet** ab Stufe 3.
- **Wetterkarte des DWD:** Warnungen der Gemeinden oder Regenradar rund um dein Zuhause, dazu ein **Rückblick** über 30 Tage und das Jahr.
- **Für Automationen:** Sensoren „Warnstufe“ (gesamt und je Warnart) und das Ereignis `fenster_heizung_wetter_warnung`.
- Anleitung: [Anleitung_Modul9_Wetter.pdf](docs/Anleitung_Modul9_Wetter.pdf)

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_wetter.png" width="560" alt="Modul 9"></p>
</details>

<details>
<summary><b>11 · Rauch- & Sicherheitsmelder</b> (Stabil 1.0)</summary>
<br>

- **Melder je Raum:** Bei Alarm wird der Raum rot und steht vorn. Fluchtwege und Nummern stehen im Notfall-Blatt unter „Räume“.
- **Wartung:** Einbaudatum, Lebensdauer, Prüfintervall, Batterie-Prognose, Einkaufsliste und Jahresprotokoll.
- **Abfahrt-Prüfung:** zeigt offene Fenster, Türen und Geräte, wenn du das Haus verlässt.
- **Quellen-Wächter und Wochen-Selbsttest:** fällt eine ganze Quelle aus (z. B. X-Sense-Cloud), kommt eine Meldung statt vieler. Sonntags prüft das Modul alle Melder und meldet sich nur bei Hinweisen.
- **Für Automationen:** sechs Sensoren (u. a. Status, nicht erreichbar, letzter Alarm), das Ereignis `fenster_heizung_sicherheit` und die Dienste `sicherheit_quittieren`, `melder_geprueft` und `sicherheit_selbsttest`.
- Anleitung: [Anleitung_Modul11_Sicherheit.pdf](docs/Anleitung_Modul11_Sicherheit.pdf) (Stand 2026.12, der Abschnitt „Grundriss“ gilt nicht mehr)

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_sicherheit.png" width="560" alt="Modul 11"></p>
</details>

<details>
<summary><b>14 · Stromtarif und 16 · Solar-Prognose</b> (beide Stabil 1.0)</summary>
<br>

- **Dynamischer Stromtarif:** Preise heute und morgen in Viertelstunden aus Tibber, Octopus Energy (Deutschland) oder einem Preis-Sensor (Nord Pool, EPEX Spot, aWATTar …), Preisband mit Wochenansicht, bestes Fenster je Gerät aus Modul 4, Preisalarm, Hinweis bei negativen Preisen auf der Startseite und **„Lohnt sich dein Tarif?“** – dein Netzbezug je Stunde mit den echten Preisen gegen einen Festpreis, je Monat und Jahr. Das Ergebnis erscheint, sobald ein eigener Vergleichspreis eingetragen ist und mindestens 7 Tage Daten vorliegen. Sieben Sensoren und das Ereignis `fenster_heizung_tarif` für Automationen.
- Anleitung: [Anleitung_Modul14_Stromtarif.pdf](docs/Anleitung_Modul14_Stromtarif.pdf)
- **Solar-Prognose:** heute und morgen als Sonnenbogen, Prognose und Ertrag je Stunde, beste Zeit mit Geräten, korrigierte Prognose, Treffer-Kalender, Anlagen einzeln und fünf Sensoren für Automationen. Quelle: Forecast.Solar, Solcast, Open-Meteo oder ein eigener Sensor. Modul 2, 3, 4 und 8 nutzen sie. Die **Startempfehlung** erscheint nur, wenn die Sonne mindestens die Hälfte des Bedarfs je Lauf deckt.
- **Eigene Prognose (neu in 2026.12.2):** neue Quelle neben „Automatisch“ und „Eigener Sensor“. Das Wetter (Strahlung und Temperatur, drei Tage voraus) kommt von Open-Meteo.com, ohne Konto und ohne Schlüssel, Abruf höchstens alle 30 Minuten, gerechnet wird in Home Assistant. Bis zu 8 Anlagen mit Name, Verlusten (Vorgabe 14 %), optional einer Wechselrichter-Grenze und mehreren Flächen. Mit einem Ertragssensor lernt die Prognose die **Verschattung** (zum Beispiel durch einen Baum) nach dem Stand der Sonne, das dauert Wochen bis Monate. Zwei Forecast.Solar-Einträge für zwei Balkonkraftwerke zählen jetzt beide mit.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_stromtarif.png" width="400" alt="Modul 14"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_prognose.png" width="400" alt="Modul 16"></p>
</details>

<details>
<summary><b>19 · Hausfluss</b> (Stabil 1.5, nur für Sponsoren)</summary>
<br>

Das Haus in der Mitte, ringsum bis zu **zehn Kacheln** (links und rechts je vier, oben zwei, unten zwei) für Solar, Netz, Akku, Auto und Verbraucher. **Leuchtlinien** zeigen Richtung und Stärke, der **Herkunfts-Ring** am Haus, woher der Strom gerade kommt (Solar, Akku, Netz). Oben das **Lichtband-Banner**, dazu Themen (Nachtglas, Blaupause, Sternenhimmel, Haus im Garten), Kachelform Rund und eine helle Variante. HD-Bilder mit Zustand, Status-Punkt, Gruppen-Kacheln (z. B. alle Kühlschränke) und Anordnen per Ziehen. Der **Strom-Reiter** zeigt Tag, Woche, Monat und Jahr als Lichtsäulen nach Herkunft, Verbraucher mit Solar-Anteil und die Kosten.

- **Seit 2026.12.1:** Der Fluss wird im Hintergrund gerechnet (ruhiger, weniger Last am Tablet, Bilanz-Prüfung mit Hinweis auf verdrehte Vorzeichen, Sensoren für Automationen). Teilchen auf den Linien, Detail-Blatt beim Antippen, Mini-Sankey „Heute“ und Muster für Farbsehschwäche. Strompreis am Netz-Symbol, Ladeart aus Modul 8 am Auto, **Akku-Modus** mit Ziel-Ladestand.
- **Neue Ansicht** (Einstellungen → Linien → „Ansicht am Computer“): Quellen als Kreise über dem Haus, Verbraucher als Karten mit Herkunftsbalken, Jetzt-Tipp, „Heute: woher → wohin“, **Zeitreise** mit Tag wählen, Abspielen und Prognose-Linie, **„In 2 Stunden“**.
- **Ohne Sponsor-Schlüssel** steht der Schalter für den Hausfluss ausgegraut und mit „Nur für Sponsoren“ da.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_hausfluss_hd.png" width="420" alt="Hausfluss mit HD-Bildern"></p>
</details>

<a id="modul-17-müllabfuhr"></a>
<details>
<summary><b>Modul 17 Müllabfuhr im Detail</b> (v1.0)</summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_muell_v1.jpg" width="760" alt="Modul 17 Müllabfuhr"></p>

**Termine.** Die Abholtermine kommen aus bis zu drei Kalendern in Home Assistant, am einfachsten aus der Community-Integration [waste_collection_schedule](https://github.com/mampfes/hacs_waste_collection_schedule) (im Store als „Abfallkalender“). Ohne Auswahl nimmt Modul 17 alle Kalender dieser Integration. Die Termine werden zwischengespeichert, nach einem Neustart sind sie sofort da.

**Abfallarten.** Bis zu 10, jede mit Name, Bild, Farbe, Erkennungswörtern, Abholzeit und Erinnerung. Vorlagen: Restmüll, Bio, Papier, Gelber Sack, Glas, Grünschnitt, Sperrmüll, Schadstoffmobil, Weihnachtsbaum oder eine eigene Art. Termine, die zu keiner Art passen, erscheinen unter **Nicht erkannt** und lassen sich zuordnen, neu anlegen oder ignorieren. Eine Art kann statt der Kalender einen eigenen Sensor lesen, gemeinsame Termine wie „Papier / Gelber Sack“ sind möglich.

**Ansicht.** Straßen-Szene als Banner (fällige Tonnen am Bordstein, Müllwagen am Abholtag, Tag und Nacht), Kacheln mit Ring bis zur Abholung, die nächsten 14 Tage, Kalender mit Jahresansicht, Verlauf und Jahresübersicht. „Optik wie bisher“ und Bewegung Aus/Dezent/Voll unter Einstellungen → Darstellung.

**Erinnern.**
- Am **Vorabend** aufs Handy, als Ansage und mit Licht in der Farbe der Tonne (Helligkeit wählbar, danach wieder wie vorher).
- **Knöpfe in der Meldung** der Home-Assistant-App: „Steht draußen“, „Später“, „Wieder drin“.
- **Am Abholtag** noch einmal, nur wenn die Tonne noch nicht draußen steht.
- **Vorwarnung** für seltene Termine (2, 3, 5 Tage oder 1 Woche vorher).
- **Tonne reinholen** nach der Abholung, mit Meldung zur gewählten Uhrzeit.

**Haushalt.**
- **Wer ist dran?** Personen im Wechsel (je Abholung oder wöchentlich), die Meldung geht an die Person, die dran ist; ist sie nicht zu Hause, an die nächste. Tauschen mit einem Tipp.
- **Diesmal nicht:** Leerung auslassen, keine Erinnerung, zählt nicht bei den Kosten.
- **Urlaub** aus Modul 1: Abholungen im Urlaub stehen unter Hinweise und kommen vor der Abreise als Meldung.
- **Sturm** aus Modul 9: wahlweise erst am Morgen erinnern. Hinweise bei Frost und Hitze.
- **Kosten** für den Restmüll: jeder Termin oder nur, wenn die Tonne draußen stand.
- **Vorrat Säcke:** zählt herunter und meldet sich rechtzeitig.

**Startseite, Tablet, Tags.** Hinweise in der Hinweise-Zentrale (rausstellen, reinholen, Sondertermine, Urlaub, Vorrat), große Karte auf dem Wandtablet, Tag-Aktionen „Tonne ist draußen“ und „Tonne ist wieder drin“, Baustein im Morgen-Briefing (Sponsor Max).

**Für Automationen.** Gerät „Strom & Wärme · Müllabfuhr“ mit
- `sensor.strom_waerme_muell_naechste_abholung` (Datum, Attribute `arten`, `tage`)
- `sensor.strom_waerme_muell_<art>` (Tage bis zur Abholung, Attribute `naechste_abholung`, `zustand`, `farbe`)
- `sensor.strom_waerme_muell_gelbe_saecke` (Vorrat, wenn eingeschaltet)
- `binary_sensor.strom_waerme_muell_rausstellen` und `binary_sensor.strom_waerme_muell_reinholen` (Attribut `arten`)

Ereignis `strom_waerme_muell` mit `typ`: `erinnerung`, `draussen`, `ausgelassen`, `reinholen`, `drin`, `vorwarnung`, `vorrat` (dazu `art`, `name`, `datum`, `wie`, `wer`).

**Labs · Automatisch erkennen.** Ein Sensor an der Tonne oder am Stellplatz (Kontakt, Bluetooth, Tracker) markiert „draußen“ und „wieder drin“ von selbst.
</details>

<a id="addons"></a>
<details>
<summary><b>17 Müllabfuhr, 18 Licht & Lampen, 20 Abrechnungen, 21 Saugroboter</b></summary>
<br>

Diese vier Module waren früher Addons und sind jetzt fest eingebaut. Ein- und ausschalten lassen sie sich unter **Einstellungen → Module**. Deine Daten und Sensoren bleiben beim Update erhalten.

- **Müllabfuhr (v1.0, Stabil):** siehe [Modul 17 im Detail](#modul-17-müllabfuhr).
- **Licht & Lampen (v0.9):** Lampen nach Räumen, dimmen, Lichtfarbe, Szenenknöpfe, Räume aus der Seite „Räume“.
- **Abrechnungen (v1.8, Stabil):** Verträge für Strom, Gas, Wasser und Einspeisung mit allen Preis-Bestandteilen (auch Netznutzung, Anbietergebühr und Reduzierung §14a EnWG) und Preiswechseln, Zähler mit geprüften Ablesungen. Den Stand, den du deinem Versorger gemeldet hast, trägst du je Stichtag ein: Damit rechnen Jahresabrechnung, Guthaben und Rechnungsprüfung. Im Banner die Antwort auf „Bekomme ich Geld zurück?“ mit Bandbreite, je Sparte ein Ring, Jahreskurve Kosten gegen Abschläge. Register **Abschläge** mit Empfehlung und gebuchten Zahlungen, **Rechnungen** mit Prüfung in fünf Punkten und Beleg, **Fahrtkosten** (€ je 100 km, Verbrauch, Vollkosten je km) für Elektroautos und Verbrenner – Ladungen kommen automatisch aus Modul 8, „Alle Einträge anzeigen“ öffnet die volle Liste mit Filter und Bearbeiten (nur Administratoren) –, **Vorräte** (Heizöl, Pellets, Holz …) mit Reichweite. Die Preise gelten für alle Module, Modul 3 und das Energie-Dashboard. Anleitung: [Anleitung_Modul20_Abrechnungen.pdf](docs/Anleitung_Modul20_Abrechnungen.pdf) (Stand 2026.12, der Schritt „Addon installieren“ entfällt)
- **Saugroboter (v0.1):** Roboter-Karte, Raum-Kacheln mit Ampel, Karte des Roboters (Roborock), Woche und Wartung.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_saugroboter.png" width="640" alt="Modul 21 Saugroboter"></p>
</details>

---

## Bedienung

<details>
<summary><b>Neue Oberfläche (Vorabversion)</b></summary>
<br>

<p align="center"><img src="docs/next2/anleitung/bilder/modulseite.jpg" width="760" alt="Modulseite in der neuen Oberfläche"></p>

- **Seitenleiste und Kopf:** Links Heute, Favoriten (in „Alle“ mit dem Stern markieren), Alle, Labs, Store, Einstellungen und Max. Oben Suche, Wetter, Glocke und Profil.
- **Suche und Befehle:** Strg K (am Mac ⌘ K, am Handy „⋯“). Befehle wie „Auto bis 7 Uhr laden“, „Ich bin weg“ oder „Warmwasser jetzt“ zeigen erst eine Bestätigung, danach gibt es „Rückgängig“.
- **Glocke:** vier Reiter – Wichtig, Hinweise, Neuigkeiten, Verlauf.
- **Ruhiger Modus** im Profil-Menü: Lebendig, Ruhig (Standard) oder Nur Wichtiges; gilt je Gerät.
- **Modulseiten:** Kopf mit Lage-Satz, Kennzahlen, Inhalt, „Verbunden mit“, Tipp; „Einstellungen“ oben rechts öffnet das Blatt am Ort.
- **Neu in den Modulen:** Jetzt lüften?, Vorheizen, Wochenplan zum Ziehen (1), Verbrauchsmuster (2), Grundlast und Kosten je Bereich (3), Starte bei Sonne, Programme und Standby (4), Was das Wetter für dein Haus heißt (9), Spanne (16), Plan im Fluss-Bild (19).
- **Haus-Werte an einem Ort:** Außentemperatur, Preise und Energiequellen stellst du unter Einstellungen › Haus ein; Module zeigen sie als Zeile „aus Haus“.
- **Einstellungen je Benutzer:** Ansichten und Favoriten gelten für dich auf allen Geräten.
- **Tablet-Modus:** Leiste links, jede Seite ohne Scrollen; lädt nach Updates von selbst neu.

Ausführlich: [Die neue Oberfläche (PDF)](docs/Bedienungsanleitung_Neue_Oberflaeche.pdf).
</details>

<details>
<summary><b>Startseite</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_startseite.png" width="760" alt="Startseite"></p>

- **Zuhause:** eine Ampel-Kachel je aktivem Modul, ein Tipp öffnet das Modul.
- **Wetter**, **Personen** und **Alarm** (Schalten ist ab Werk aus und wird immer bestätigt).
- **Hinweise:** Fenster zu lange offen, Warmwasser, schwache Batterien, Müllabfuhr, Alarm. Speicher-Ladestände bleiben außen vor. Jeder Akku-Hinweis lässt sich mit „Nie melden“ abschalten (nur Admin; wieder einschalten unter Einstellungen › Darstellung › Startseite), und die Schwelle ist je Melder wählbar (5, 10, 15 oder 20 %), zum Beispiel für NiMH-Akkus mit 1,2 V. Direkt am Hinweis gibt es „Erst ab 5 %“.
- **Start-Knopf:** In jedem Modul steht in der Kopfleiste ein blaues Viereck mit Haus und „Start“, das zur Startseite führt. Auf der Startseite selbst, bei ausgeschalteter Startseite und im Tablet-Modus erscheint es nicht.
- Mit **Anpassen** verschiebst du Karten oder blendest sie aus. Ein Direktlink wie `?modul=gs` öffnet gleich ein Modul. Die Startseite lässt sich unter **Einstellungen → Darstellung** ein- und ausschalten.
</details>

<details>
<summary><b>Anpassen</b></summary>
<br>

**Anpassen** im Modulkopf (Module 1 bis 4, in Modul 8 für die Statistik): Karten am Griff verschieben, mit dem Auge ausblenden, **Zurücksetzen** stellt alles wieder her. In Modul 4 lassen sich auch die Geräte sortieren und ausblenden. Kopf und Zeitraum bleiben oben. Die Anordnung gilt für alle Nutzer und steckt in der Sicherung.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_anpassen_modul4.png" width="620" alt="Anpassen in Modul 4"></p>
</details>

<details>
<summary><b>Tablet-Modus</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_tablet.png" width="760" alt="Tablet-Modus"></p>

Für Tablets an der Wand: große Knöpfe, Uhr im Kopf, untere Leiste mit den aktiven Modulen. Die Einstellungen gelten nur für das jeweilige Gerät. Alle Module passen **ohne Scrollen** auf eine Seite, aufgeteilt in Reiter. Quer steht eine Modulleiste an der Seite (hochkant unten) mit Start, vier wählbaren Modulen und „Mehr“. „Start“ zeigt eine **Übersicht** für die Wand: Uhr und Wetter, Haus-Puls, Dringendes, „Heute im Haus“ und die Räume. Die Modulkacheln wählst du in den Tablet-Einstellungen unter „Startseite“.

- **Einschalten:** Knopf im Kopf (ab 600 px Breite), Einstellung „Automatisch“ oder Direktlink `?tablet=1`, zum Beispiel als Start-URL in Fully Kiosk.
- **PIN:** sechs Ziffern schützen die Einstellungen, Heizplan, Fensterregelung und Warmwasser-Einstellungen. Nach fünf falschen Eingaben ist die Eingabe 60 Sekunden gesperrt.
- **Ruhemodus** mit dunkler Uhr, Wetter, Alarm und Personen. Ruhebilder: Haus nach Wetter, Uhr, Energie, Hausfluss, bei einer Wetterwarnung die Wetter-Szene. Eine Warnung weckt das Tablet auf. **Nachtruhe** dunkelt das Ruhebild und dimmt das Display-Licht, „Display testen“ prüft den Schalter.
- **Bewegungsmelder:** Bei Bewegung geht das Display an, nach 10 oder 30 Minuten ohne Bewegung wieder aus.
- **Display-Schalter:** ein Schalter, zum Beispiel „Screen“ von Fully Kiosk, oder ein Licht, zum Beispiel „Screen“ von Kiosk Satellite.
- **Modul 4** zeigt quer die Geräte-Wand mit sechs großen Kacheln (im neuen Aufbau bis zu acht je Seite).
- **Beträge** in den Abrechnungen sind im Tablet-Modus erst nach „Beträge zeigen“ sichtbar.

| | Fully Kiosk (Android) | HA-App Android | HA-App iPad/iPhone |
|---|---|---|---|
| Ruhemodus, Aufwachen per Bewegung | ja | ja | ja |
| Display einschalten bei Bewegung | ja | ja | nein |
| Display ausschalten | ja | teilweise | nein |
</details>

<a id="einstellungen"></a>
<details>
<summary><b>Einstellungen, Messwerk und Sensorsuche</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_einstellungen.png" width="420" alt="Einstellungen"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_sensorsuche.png" width="300" alt="Sensorsuche"></p>

Der Knopf **Einstellungen** öffnet in jedem Modul dieselbe Seite. Ganz oben steht die **Suche**: „Preis“ findet Bezugspreis, Einspeisevergütung und Stundenpreis-Sensor. Ein Tipp springt direkt an die Stelle.

- **Übersicht:** Einrichtungsstand, eine **Prüfung** mit „Beheben“ und die **letzten Änderungen** mit ↶.
- **Messwerk:** jeder Sensor, der irgendwo eingestellt ist, mit Aufgabe, Live-Wert, Zustand und „genutzt in“. Sensoren lassen sich hier direkt zuordnen und tauschen.
- **Haus:** Räume, Personen & Standort, **Tags & Karten** und die gemeinsamen Werte für alle Module (Energiequellen, Preise & Tarif, Wetterquelle).
- **Module**, **Darstellung**, **Dieses Gerät**, **Mitteilungen**, **Regeln**, **Erweiterungen** (Store, Labs) und **System** (Sichern & Wiederherstellen, Änderungsverlauf, Diagnose, Versionen).
- **Sensorsuche:** in jedem Auswahlfeld mit **Suchfeld** (Name, Entitäts-ID, Raum, Gerät, Hersteller) und drei Reitern: **Vorschläge**, **Nach Raum** und **Filter** mit allen Räumen und Integrationen.

**Änderungsverlauf und Rückgängig:** Jede Änderung wird mit Benutzer und Zeit gemerkt (die letzten 50) und lässt sich einzeln zurücknehmen.
</details>

<details>
<summary><b>Sichern und Wiederherstellen</b></summary>
<br>

- **Als Datei:** Räume, Heizpläne, Anwesenheit, Aussehen und die Einstellungen aller Module. Beim Einlesen siehst du zuerst eine Zusammenfassung.
- **Automatisch auf deinen Homeserver:** WebDAV (Nextcloud, Synology, QNAP, FRITZ!NAS), SMB-Freigabe oder Ordner, bei Änderung, täglich oder wöchentlich.
- **Interne Kopien:** Fehlt eine Einstellungsdatei beim Start oder ist sie unlesbar, holt die Integration die letzte Kopie zurück. Das Dashboard speichert erst, wenn die Einstellungen wirklich geladen sind.
</details>

<details>
<summary><b>Tags & Karten</b></summary>
<br>

RFID-Karten und NFC-Sticker lösen feste Aktionen aus (Einstellungen → Haus → Tags & Karten), zum Beispiel „Tonne ist draußen“ in Modul 17. Anleitung: [Anleitung_Tags_iPhone.pdf](docs/Anleitung_Tags_iPhone.pdf)
</details>

---

## Labs

Labs sind neue Funktionen, die schon arbeiten, aber noch nicht überall erprobt sind. Sie sind **ab Werk aus** und lassen sich einzeln einschalten (Kolben-Symbol im Kopf oder Tab „Labs“). **Nur Anzeige** (grün) zeigt etwas an, **Schaltet Geräte** (orange) greift ein und fragt vorher nach.

| Lab | Modul | Art | Was es macht |
|---|---|---|---|
| Autarkie-Prognose | 3 | Anzeige | Wie viel des Tagesverbrauchs heute aus Solar kommt |
| Spartipp der Woche | 3 | Anzeige | Gerät mit dem größten Netzbezug und die beste Sonnenzeit |
| Lernfaktor für die Prognose | 16 | Anzeige | Gelernte Abweichung und korrigierte Prognose |

Lüftungszeitpunkt, Vorheizen, Duschzeiten, Legionellenschutz nach Sonne und Wäsche-Wetter sind seit 2027.1.1 fest in den Modulen 1, 2 und 9.

---

## Versionen und Updates

Die Integration folgt dem Schema **Jahr.Monat.Release**. Mit jedem Monat beginnt der Zähler wieder bei 1.

| Version | Bedeutung |
|---|---|
| `2026.12.1` | Erstes Update im Dezember 2026 (Modul 19 Hausfluss neu, Speicherkosten, Müllabfuhr) |
| `2026.12.1.1` bis `2026.12.1.10` | Korrekturen zu `2026.12.1` (eine vierte Stelle bedeutet: Korrekturen und kleinere Ergänzungen) |
| `2026.12.2` | Zweites Update im Dezember 2026 (KEBA, Laden unterwegs, Eigene Prognose, Sparschwein 2.0) |
| `2026.12.2b1` | **Testversion** (Beta) für das Update `2026.12.2` |

Testversionen tragen die Nummer des Updates, das sie vorbereiten: `2026.12.2b1` < `2026.12.2b45` < `2026.12.2`.

### Stabil, Beta oder Next


- **Stabil** (Standard): Der Marketplace (bis Home Assistant 2026.10: HACS) bietet nur geprüfte Updates an. Updates erscheinen unter **Einstellungen → Updates**.
- **Beta:** Im **Marketplace** bei **Strom & Wärme** eine andere Version wählen und die Testversion installieren (dafür verbindet sich der Marketplace einmal mit GitHub). Bis Home Assistant 2026.10 in HACS: über die drei Punkte **Neu herunterladen**, **Beta-Versionen anzeigen** einschalten. Zurück zu Stabil geht es auf demselben Weg.
- **Beta-Freigabe:** Testversionen sind mit **Sponsor Max sofort** und als **Sponsor 3 Tage nach Erscheinen** nutzbar. Vorher zeigt das Panel einer Testversion nur den Weg zurück zur letzten stabilen Version, mit Countdown für Sponsoren. Heizung, Fenster und alle Regeln laufen im Hintergrund weiter. **Stabile Versionen sind für alle frei.**
- **Next (Vorabversion der neuen Oberfläche):** Versionen mit `n` in der Nummer (zum Beispiel `2027.1.1n1`) sind nur mit **Sponsor Max** nutzbar. Du installierst sie wie eine Beta über „Andere Version wählen“. Nach einem Update lädt sich die Seite einmal von selbst neu.

### Update einspielen

Im Marketplace (bis Home Assistant 2026.10: HACS) aktualisieren, Home Assistant neu starten und die Seite neu laden (Strg+F5, in der App die App ganz schließen und neu öffnen). Deine Einstellungen bleiben erhalten.

> **Update auf 2026.12.2:** Deine Einstellungen bleiben erhalten. „Eigene Prognose“ in Modul 16 schaltest du selbst ein. Modul 14 trägt jetzt die Stufe „Stabil“, ohne Änderungen an den Funktionen.

<details>
<summary>Hinweise zu früheren Updates</summary>
<br>

> **Update auf 2026.12.1:** Modul 19 behält das bisherige Bild, die Neue Ansicht schaltest du selbst ein. Speicherkosten in Modul 4 werden nicht ungefragt umgestellt.

> **Update auf 2026.11.5:** Die Hintergrundbilder deines Grundrisses werden beim ersten Start automatisch in Dateien übernommen. Die vier Haus-&-Grundriss-Addons für Sponsor Max werden bei Bestandsnutzern einmal automatisch installiert.

> **Update auf 2026.11.4:** Bestehende Elektroheizer werden beim ersten Start automatisch in die neue Geräteliste übernommen, deine Raum-Einstellungen bleiben unverändert. Der Grundriss aus Modul 11 ist in Modul 0 umgezogen; Modul 11 und Modul 18 lesen ihn von dort. Das Weihnachts-Theme startet von selbst am 1. Dezember.

> **Update auf 2026.11.3:** Das neue Haus-Energiebuch beginnt beim Update zu zählen, Auswertungen daraus füllen sich mit der Zeit. Wer die neue Optik nicht möchte, stellt in den Modulen unter **Anpassen → Aussehen** auf „wie bisher“.

> **Update auf 2026.11.2:** Modul 4 merkt sich ab dieser Version Laufzeiten, Kurven, Standby und die Jahreszähler. „noch ~ Min.“ erscheint je Gerät nach drei neuen Läufen, Standby nach einigen Stunden. Wer die alte Optik möchte: **Einstellungen → Modul 4 → Darstellung → Karten wie bisher** und **Einstellungen → Modul 19 → Alte Symbole behalten**.
</details>

---

## Versions-Statistik und Datenschutz

Die Integration fragt einmalig, ob sie **anonym mitteilen darf, welche Version du nutzt und welche Module eingeschaltet sind**. Das hilft, Updates besser zu planen (zum Beispiel, wie schnell neue Versionen ankommen und wann alte Versionen nicht mehr gebraucht werden) und zu sehen, welche Module wirklich genutzt werden. Die Teilnahme ist **freiwillig**. Ohne dein „Ja“ wird nichts gesendet.

**Was gesendet wird** (höchstens 1× pro Tag):

```json
{ "schema": 4, "id": "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41", "version": "2026.12.2", "channel": "stable", "modules": ["ww", "en", "gs"], "ha": "2026.12", "tier": "none" }
```

- `id`: eine zufällige Kennung, die erst bei „Ja“ erzeugt wird. Sie hat keinen Bezug zu dir, deinem Home Assistant oder deinem GitHub-Konto.
- `version` und `channel`: die installierte Versionsnummer und ob es eine stabile oder eine Testversion (Beta) ist.
- `modules`: welche Module eingeschaltet sind, nur als Kurzzeichen (z. B. `ww` = Modul 2 Warmwasser). Nur diese festen Kurzzeichen werden angenommen, eigene Erweiterungen und alles andere nie.
- `ha`: die Home-Assistant-Version ohne Patch-Stufe, z. B. `2026.12`. Damit lässt sich entscheiden, ab wann alte Home-Assistant-Versionen nicht mehr unterstützt werden müssen.
- `tier`: die Sponsor-Stufe – nur eines der drei Wörter `none`, `sponsor` oder `max`. Kein Name, kein Schlüssel, kein GitHub-Konto. Damit kann der Entwickler **die Anzahl** der Sponsoren und Sponsor-Max-Installationen sehen, sonst nichts. Tagesschlüssel aus dem Adventskalender und der Entwickler-Zugang zählen nicht mit. Der Dialog „Gesendete Daten“ und die Datenschutz-Erklärung in der Integration zeigen das Feld.

**Fehlerberichte** (eigene Zustimmung, eigene Kennung, Einstellungen → System → Daten & Umfragen): Einmal am Tag geht ein Bericht raus – auch ohne neue Fehler als `"errors": []` („0 Fehler“), damit sich eine Fehlerquote je Version berechnen lässt. Er enthält bereinigte Programmfehler, die Kurzzeichen der aktiven Module (`"mods"`) für „Fehler je Modul“, bis zu drei Stellen im Code von Strom & Wärme (`"chain"`, z. B. `gr_ent.py:171 _sync`) und – bei Fehlern der Oberfläche – die Geräteart (`"dev"`: Handy, Tablet, Computer oder App). Keine Namen, Entitäten, Werte, Pfade außerhalb der Integration, Gerätenamen, Modelle oder IP-Adressen.

Der Bericht enthält außerdem die Fehler-IDs schon gesendeter Fehler (`"known"`). Der Server antwortet nur mit dem Status dieser eigenen Fehler (offen, in Arbeit, behoben in …), damit das Fehlerprotokoll „Behoben in … – Update installieren“ anzeigen kann. Weggelassene Fehler werden nie abgefragt.

Die Oberfläche kennt ihre eigene Version. Läuft nach einem Update noch eine alte, nicht neu geladene Seite (zum Beispiel auf einem Wandtablet), kommen deren Fehler nicht ins Fehlerprotokoll und werden nicht gesendet. Die Seite zeigt stattdessen „Update installiert – Neu laden“, im Tablet-Modus lädt sie einmal von selbst neu.

Zusätzlich kann man das **Tagesprotokoll** erlauben (eigene Frage, nur mit eingeschalteten Fehlerberichten). Dann geht höchstens einmal am Tag, nachts zwischen 2 und 4 Uhr, eine Datei mit allen Fehlern der letzten 24 Stunden an den Server: je Fehler Uhrzeit, Modul, bereinigte Meldung, bis zu drei Stellen im Code und bis zu drei Warnungen von Strom & Wärme direkt davor (`"entries"`, Schema 1). Ohne Fehler wird nichts gesendet, „Weglassen“ gilt auch hier. Auf dem Server liegt je Kennung nur eine Datei (die neue ersetzt die alte), nach 30 Tagen wird sie gelöscht.

**Was nie gesendet wird:** Name, E-Mail, Standort, Räume, Geräte, Sensor- und Verbrauchswerte, Anwesenheit, die Instanz-ID von Home Assistant und Zugangsdaten. Die IP-Adresse wird auf dem Server weder gespeichert noch protokolliert.

**Wohin:** an einen Statistik-Dienst des Entwicklers, der auf Cloudflare läuft (ein kleiner Worker mit Datenbank), nicht bei einem Analyse-Dienst. Gespeichert werden Kennung, Version, Kanal, die Modul-Kurzzeichen, die Home-Assistant-Version (ohne Patch-Stufe), die Sponsor-Stufe sowie erster und letzter Tag der Meldung, keine IP-Adressen. Cloudflare sieht als Betreiber technisch die Verbindungsdaten, wertet sie aber nicht für diese Statistik aus. Kennungen, die 180 Tage nicht gemeldet haben, werden automatisch gelöscht. Die Auswertung sieht nur der Entwickler (Anmeldung per E-Mail-Code).

**Deine Rechte und Kontrolle:** Unter **Einstellungen → System → Daten & Umfragen** kannst du jederzeit ausschalten, die genaue Meldung ansehen und **alles auf dem Server löschen**. Schaltest du danach wieder ein, entsteht eine neue Kennung. Beim Ausschalten wird der Server gebeten, die Kennung zu vergessen. Fragen oder Löschwünsche: support@stromwaerme.dev. Die Zahlen sind Untergrenzen (nur Teilnehmende zählen) und zeigen Trends, keine absolute Nutzerzahl.

Der Dienst ist offen: [maddog3010-zentrale](https://github.com/Maddog3010/maddog3010-zentrale) (Cloudflare Worker mit Anleitung) und alternativ `statistik-server/` (eigener Container, z. B. Proxmox).

---

## Umfragen und Datenschutz

Der Entwickler kann kurze **Umfragen** stellen, zum Beispiel welches Modul als Nächstes ausgebaut werden soll. Mitmachen ist **freiwillig**. Eine neue Umfrage erscheint für Administratoren einmal als Fenster (nie im Tablet-Modus), als Karte auf der Startseite und unter **Einstellungen → System → Daten & Umfragen**. Nach „Später“ kommt das Fenster höchstens noch einmal nach 3 Tagen, eine neue Umfrage frühestens nach einer Woche.

**Abruf:** Etwa 1× pro Tag holt die Integration die Liste der Umfragen von `stats.stromwaerme.dev`. Dabei wird **nichts** über deine Installation mitgeschickt – keine Kennung, keine Version, keine Module. Alle bekommen dieselbe Liste, und ob eine Umfrage zu deinem Kanal oder deinen Modulen passt, entscheidet dein Home Assistant selbst. Wie bei jeder Verbindung sieht der Server technisch die IP-Adresse; sie wird nicht gespeichert. Mit dem Schalter **„Umfragen“ aus** wird nichts mehr abgerufen.

**Antworten** werden erst gesendet, wenn du auf „Absenden“ tippst:

```json
{ "schema": 1, "survey": "3f9a1c0b7d2e", "rev": 1, "rid": "5b1e9c2a-8f4d-4a7b-9c1e-2d6f0a8b3c45", "version": "2026.12.2", "channel": "stable", "answers": { "q1": 0, "q2": 4, "q3": "Mehr Anleitungen" } }
```

- `rid`: ein Zufallscode **nur für diese eine Umfrage**. Er ist nicht die Kennung der Versions-Statistik und verbindet deine Antworten verschiedener Umfragen nicht miteinander. Mit ihm kannst du genau deine Antwort ändern oder löschen.
- `answers`: nur das, was du ausgewählt oder geschrieben hast. Freitext ist freiwillig (höchstens 500 Zeichen) – bitte keine Namen oder Adressen hineinschreiben.
- Nicht gesendet: Name, Standort, Räume, Geräte, Messwerte. Die IP-Adresse wird nicht gespeichert.

**Ändern und löschen:** Bis zum Ende der Umfrage kannst du deine Antwort ändern oder zurückziehen. **„Meine Antworten auf dem Server löschen“** entfernt jederzeit alle Antworten dieser Installation. Antworten werden spätestens 12 Monate nach Ende der Umfrage automatisch gelöscht. Ein Zwischenstand (nur Zahlen, nie Freitexte) wird nur gezeigt, wenn der Entwickler ihn freigibt, und erst ab 10 Antworten.

### Fernschalter

Der Entwickler kann zwei Funktionen **ohne neues Release abschalten**, falls ein Dienst ausfällt oder Fehler macht: den Abruf der Umfragen (`umfragen`) und die Versions-Statistik. Dafür fragt die Integration höchstens alle 6 Stunden `GET /v1/flags` ab. Auch hier wird **nichts** über deine Installation mitgeschickt, keine Kennung, keine Version, keine Module, und alle bekommen dieselbe Antwort. Ist der Server nicht erreichbar oder die Antwort unbrauchbar, bleibt der zuletzt bekannte Stand gültig.

## Wichtige Hinweise

- Die Integration schaltet **Thermostate, Elektroheizer, Heizstäbe, Pumpen, Luftentfeuchter und auf Wunsch die Wallbox**. Prüfe nach der Einrichtung, ob alles wie gewünscht reagiert. Die Nutzung erfolgt auf eigene Verantwortung.
- Die Zusatzheizung bei Frost schaltet einen Elektroheizer auch ohne Aufsicht ein. Nutze nur ein Gerät, das der Hersteller dafür freigibt, ohne Verlängerungskabel, und stelle an der Steckdose zusätzlich ein automatisches Aus ein.
- Die Warmwasser-Regelung ersetzt keinen Verbrühschutz und keine Sicherheitseinrichtung deiner Anlage.
- Module in den Stufen In Entwicklung, Beta und Vorabversion, Labs und Testversionen können sich ändern.
- Energie- und Kostenwerte, Ersparnis, Prognosen und Rechner sind **Schätzungen**.
- Der Bericht, der Energie-Coach und der Rechner brauchen Verlaufsdaten im Recorder bzw. die Langzeitstatistik.

## Häufige Fragen

**Wo ist „Wie bisher“ in der neuen Oberfläche?**
Die Wahl zwischen alter und neuer Optik gibt es dort nicht mehr. Wer die bisherige Oberfläche braucht, bleibt bei der stabilen Version oder wechselt über den Marketplace bzw. HACS zurück.

**Warum öffnet sich ein Modul beim ersten Mal einen Moment langsamer?**
Die neue Oberfläche lädt beim Start nur, was die Startseite braucht; der Rest kommt kurz danach im Hintergrund. Öffnest du sehr schnell ein Modul, wird der Rest sofort geholt.

**Ein Wert aktualisiert sich in der neuen Oberfläche nicht sofort.**
Die Seite zeichnet nur neu, wenn sich ein angezeigter Wert ändert, spätestens alle 30 Sekunden. Bleibt ein Wert länger stehen, liefert meist der Sensor selbst keine neuen Werte.

**Wie erreiche ich Hilfe?**
Oben im Kopf jeder Seite stehen die kleinen Knöpfe **💬 Chat** und **✉️ E-Mail**. Der Chat läuft direkt im Dashboard, Sponsor Max wird bevorzugt beantwortet. Die E-Mail-Adresse ist [support@stromwaerme.dev](mailto:support@stromwaerme.dev). Für Fehler hilft auch ein Issue auf GitHub.

**Kostet „Strom & Wärme“ etwas?**
Nein. Ein Sponsoring ist freiwillig. Was frei ist, bleibt frei.

**Mir gefällt die neue Optik nicht. Kann ich zurück?**
Ja. **Einstellungen → Modul 4 → Darstellung → Karten wie bisher**, die Geräte-Szene lässt sich dort ebenfalls abschalten. In Modul 19 holt **Alte Symbole behalten** die bisherigen Symbole zurück.

**Warum steht bei einem Gerät „lernt die Laufzeit“?**
Modul 4 braucht drei Läufe, um die Restzeit zu schätzen. Danach erscheint „noch ~ Min.“.

**Brauche ich die Beta-Versionen?**
Nein. Für den Alltag reicht die stabile Version, und die ist für alle frei.

**Ich habe eine Testversion installiert und sehe nur „Testversionen sind für Sponsoren“.**
Testversionen sind mit Sponsor Max sofort und als Sponsor 3 Tage nach Erscheinen frei. Über **Zurück zu …** kommst du im Marketplace (bis Home Assistant 2026.10: HACS) zur letzten stabilen Version. Deine Einstellungen bleiben, die Regelung läuft weiter.

**Gehen meine Einstellungen bei einem Update verloren?**
Nein. Sie bleiben erhalten, dazu gibt es interne Kopien und auf Wunsch eine Sicherung auf deinem Homeserver.

**Meine Messräume sind weg. Was tun?**
Modul 1 zeigt einen Hinweis mit **Zurückholen**, solange die Messräume noch in der automatischen Sicherung stehen.

**Wo stelle ich Strompreis, Netz-Sensor oder Außentemperatur ein?**
An einer Stelle für alle Module: **Einstellungen → Haus** (Energiequellen, Preise & Tarif, Wetterquelle).

**Werden Daten an einen Server geschickt?**
Nur an die Dienste, die du selbst einrichtest (Wetter, Strompreis, Tibber, Octopus Energy, bei „Eigene Prognose“ Open-Meteo.com). Für den Update-Hinweis, die Abstimmung und die Sponsor-Sperrliste fragt die Integration GitHub. Dazu kommen die freiwillige Versions-Statistik, der Abruf der Umfragen und der Fernschalter, wie oben beschrieben. Ist eine Testversion installiert und GitHub nicht erreichbar, holt sie die Uhrzeit vom Versionsdienst von Home Assistant (version.home-assistant.io).

**Wo melde ich Fehler und Wünsche?**
Als [Issue auf GitHub](https://github.com/Maddog3010/ha-fenster-heizung/issues), am besten mit Version und dem Protokoll aus Einstellungen → System → Geräte prüfen („Kopieren“).

---

## Sponsor werden

„Strom & Wärme“ entsteht in meiner Freizeit und bleibt **kostenlos und offen**. Als Dank für ein Sponsoring gibt es Extras – freigeschaltet direkt im Panel mit deinem GitHub-Konto. **Es wird nichts gesperrt, was ohne Sponsoring schon da war.**

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_sponsor_stufen.png" width="760" alt="Sponsor und Sponsor Max"></p>

| | ♥ **Sponsor** | ★ **Sponsor Max** |
|---|---|---|
| Preis | **$1 im Monat** oder **$5 einmalig** | **$3 im Monat** oder **$10 einmalig** |
| Laufzeit | monatlich: solange es läuft · einmalig: 1 Jahr | monatlich: solange es läuft · einmalig: 3 Monate, danach bis 1 Jahr wieder „Sponsor“ |
| Sponsor-Lounge, Abzeichen, Farbverläufe, Uhr-Stile | ✓ | ✓ und goldener Stern |
| Modul 19 Hausfluss | ✓ | ✓ |
| Vorabversionen (Labs) früher | 14 Tage | 30 Tage |
| Energie-Coach, Monatsbericht | ✓ | ✓ |
| Morgen-Briefing, Jahres-Poster | | ✓ |
| Wächter, Woche voraus, Was wäre wenn … | | ✓ |
| Plan: Vorschläge für alle, steuern lassen | ✓ | ✓ |
| Ziele im Bericht, Vorjahr und PDF | ✓ | ✓ |
| Heizplan-Assistent | | ✓ |
| Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras | | ✓ |
| Beta-Versionen | 3 Tage nach Erscheinen | sofort |

<details open>
<summary><b>Sponsor-Lounge</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_sponsor_lounge.png" width="760" alt="Sponsor-Lounge"></p>

- **Begrüßung** mit „Sponsor seit …“ und Gültigkeit, **Neu für dich** mit den Vorabversionen und dem Datum, ab dem sie für alle kommen.
- **Energie-Coach:** jeden Montag um 6 Uhr bis zu drei Tipps aus den letzten 7 Tagen mit Euro-Betrag, feste Regeln, keine KI.
- **Monatsbericht:** „Dein Haus im Oktober“ mit kWh Solar, Autarkie, gespartem Heizöl und Ersparnis, als Bild teilen oder speichern.
- **Deine Extras** an einer Stelle und **Dein Abzeichen** (Herz, Sonne, Schneeflocke, für Max der goldene Stern).

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_sponsor_coach.png" width="760" alt="Energie-Coach und Monatsbericht"></p>
</details>

<details open>
<summary><b>Sponsor Max</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_max_woche.png" width="760" alt="Woche voraus"></p>

- **Woche voraus:** 7 Tage mit Sonne, Wetter, Preisniveau und Heizbedarf, dazu bester Waschtag, Auto am Sonnentag laden, Akku vor trüben Tagen voll halten.
- **Wächter:** vergleicht jedes Gerät mit den letzten 4 gleichen Wochentagen, die PV mit der Prognose, meldet einen stillen Wechselrichter und nachts offene Fenster.
- **Heizplan-Assistent:** Vorschläge zum früheren Absenken oder Aufheizen aus der gelernten Aufheizzeit, mit „Übernehmen“ und „Rückgängig“.
- **Was wäre, wenn …:** größerer Akku oder mehr PV mit den Stundenwerten der letzten 12 Monate durchgerechnet, immer als Schätzung.
- **Morgen-Briefing** aufs Handy, **Jahres-Poster** zum Drucken und der **Beta-Kanal** mit Testversionen sofort.
- **Wohnklima-Zeugnis:** Schulnoten 1–6 je Raum und fürs Haus – Temperatur, Luftfeuchte, Lüften und Schimmelrisiko (zählt doppelt). Wochenzeugnis montags, Monatszeugnis am 1., mit Tipp zum schlechtesten Fach, im Morgen-Briefing und im Monatsbericht. Sensoren `sensor.sw_wohnklima_note_…`, `binary_sensor.sw_schimmelrisiko_…`, Ereignis `fenster_heizung_wohnklima_zeugnis`.
- **Heizkosten je Raum:** Euro je Raum für Heute, Woche, Monat und Heizsaison. Elektroheizer mit Energiezähler gemessen, sonst wie Thermostate geschätzt (Heizlast × Ventilöffnung); mit Gesamtzähler ergibt die Summe genau den Zähler. Dazu die Kosten für Heizen bei offenem Fenster und „1 °C weniger spart …“. Räume ohne Thermostat und Heizer (Messräume) erscheinen nicht.
- **Wand-Tablet-Extras:** Ruhe-Anzeige mit Uhr und Räumen (eigener Raum zuerst), Nachtdimmung mit roter oder Teal-Uhr, Schlafen, Einbrennschutz, bis zu 4 Schnellaktionen, Alarm aus Modul 11 als Vollbild mit Ton am Tablet. Echte Helligkeit über Fully Kiosk, Ladesteckdose hält den Akku bei 30–80 %. Je Tablet `binary_sensor.sw_tablet_…_wach`, `sensor.sw_tablet_…_zustand` und `button.sw_tablet_…_wecken` (z. B. für die Türklingel).

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_max_heizplan_rechner_beta.png" width="760" alt="Heizplan-Assistent, Was wäre wenn, Beta-Kanal"></p>
</details>

**So wirst du Sponsor:**

1. Auf [GitHub Sponsors](https://github.com/sponsors/Maddog3010) eine Stufe wählen.
2. Im **Sponsor-Bereich** (Herz im Kopf oder **Einstellungen → Sponsor-Lounge**) auf **„Schon Sponsor? Freischalten“** tippen.
3. Den angezeigten Code auf [github.com/login/device](https://github.com/login/device) eingeben und bestätigen. Fertig – die Stufe wird automatisch erkannt und gilt für alle Geräte und Benutzer.

Die Integration fragt GitHub nur, ob und mit welcher Stufe du sponserst (Recht `read:user`, kein Zugriff auf Repos oder Mails). Es gibt keinen eigenen Server. Das Token bleibt in deinem Home Assistant und lässt sich unter GitHub → Settings → Applications jederzeit widerrufen. Geprüft wird einmal am Tag; endet das Sponsoring, gehen nur die Extras aus.

Lieber ohne GitHub-Anmeldung? Dann gibt es weiter einen **Sponsor-Schlüssel**: kurze E-Mail mit GitHub-Namen und Stufe an [support@stromwaerme.dev](mailto:support@stromwaerme.dev), den Schlüssel im Sponsor-Bereich unter „Ich habe einen Schlüssel“ einfügen. Er wird lokal geprüft (Ed25519).

---

## Videos auf YouTube

<p align="center"><a href="https://youtube.com/@strom_und_waerme"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/youtube_banner.png" width="66%" alt="YouTube-Kanal Strom &amp; Wärme: Erklärvideos, Neuheiten und Shorts – @strom_und_waerme"></a> <a href="https://github.com/sponsors/Maddog3010"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/sponsor_kachel.png" width="32%" alt="Sponsor werden über GitHub Sponsors"></a></p>

📖 [**Bedienungsanleitung (PDF)**](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/docs/Bedienungsanleitung.pdf) · [Support-Chat](docs/Anleitung_Support-Chat.pdf)

---

## Für Entwickler

- Die technische Kennung bleibt `fenster_heizung`, nur der Anzeigename ist „Strom & Wärme“.
- **Neue Oberfläche (Zweig `next2`):** Bausteine mit Lit 3 und TypeScript in `frontend-next2/` (`npm run build` → `frontend-src/parts/zz-next2.js`, `npx tsc --noEmit`). `build.py` braucht dafür `frontend-next2/node_modules` (einmal `npm install`).
- **Nachladen:** `build.py` lässt in `panel.js` nur, was der Start braucht (`frontend-src/kern-methoden.json`, `kern-stile.json`, `kern-symbole.json`, gemessen mit `python3 frontend-src/kern_messen.py`); alles andere liegt in `frontend/lazy/*.<Hash>.js` und kommt im Leerlauf in Häppchen nach. Nach Änderungen an Startseite oder Stilen: erst `build.py`, dann `kern_messen.py`, dann noch einmal `build.py`.
- **Modul-Schema:** Jedes Modul ist gleich gebaut: Steckbrief, Farbe, Version, eine Zeile im Modulregister, eigene Datei, `<sw-modulseite>` mit Bilanz, Einstellungen im Blatt, eigener Test (12 Regeln in [docs/next2/MODUL_SCHEMA.md](docs/next2/MODUL_SCHEMA.md)). `python3 .github/scripts/modul_pruefen.py` prüft das, auch in `build.py --check`. Neue Module legt `python3 frontend-src/neues_modul.py <id> <nr> "<Name>"` gleich richtig an.
- **Tests der neuen Oberfläche:** Musterhaus (`tests/ui/musterhaus.py`) mit Rundgang über alle Module, Barrierefreiheit (`tests/ui/barriere.py`); Abdeckung mit `SW_COVER=<Datei>`. Plan und Verlauf: `docs/next2/PLAN.md`, `docs/next2/VERLAUF.md`.
- `panel.js` wird aus `frontend-src/parts` gebaut: `python3 frontend-src/build.py` (mit `--check` nur prüfen). Dabei entsteht `02b-releases.js` aus `CHANGELOG.md`.
- **Neue Version veröffentlichen:** Eintrag `## [JJJJ.MM.N] - JJJJ-MM-TT` in `CHANGELOG.md`, `version` in `manifest.json` setzen, `build.py` ausführen, auf GitHub ein Release mit demselben Tag ohne `v` anlegen (Testversion: **Set as a pre-release**).
- **Branches:** `main` = stabile Version (nur Hotfixes, Release ohne pre-release, Ziel `main`). `beta` = nächste Version (zum Beispiel 2026.12.3b1, b2 …, Release mit **Set as a pre-release**, Ziel `beta`). Hotfix: Branch von `main` → Pull Request nach `main` → Release → danach in `beta` übernehmen (bei Konflikten: `manifest.json` die Beta-Version behalten, `CHANGELOG.md` beide Einträge, dann `build.py`). Nie von `beta` nach `main` für einen Hotfix. Ist die Version fertig, wird sie aus den geprüften Paketen für `main` zusammengestellt.
- **Release-Plan:** `pakete.yml` auf `beta` ist der Katalog aller Änderungen als Pakete (Commits, Abhängigkeiten, Risiko, Status). Jeder Commit trägt eine Zeile `Paket: <id>`, `.github/scripts/paket_pruefen.py` prüft, dass keiner fehlt. `.github/scripts/release_plan.py` baut aus der Auswahl den Zweig `release-<Version>` (Cherry-Pick, Version, `panel.js`, Tests) und öffnet den Pull Request.
- **Modulversionen** stehen in `MV` in `02-konstanten.js` (`v`, Build `b`, Datum, Paket, Änderungsliste). Neue Funktion: Version +0.1, Build 1. Fehlerbehebung: Build +1.
- Schreibende WebSocket-Befehle sind Administratoren vorbehalten. WebSocket-Felder heißen nie `id` (`dev`, `entry`, `ref` stattdessen).
- **Sponsor Max:** `coach.py` (Energie-Coach, Monatsbericht), `waechter.py` (Wächter, Woche voraus), `autopilot.py` (Heizplan-Assistent), `mx_extras.py`/`mx_logic.py`/`mx_ent.py` (Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras), im Dashboard `12k-sponsor-s3.js`, `12o-max.js` und `12f2-mqx.js`.
- **Modul 4:** `geraete.py` (Läufe mit Kurve, Standby, Jahreszähler, PV je Stunde), `geraete_calc.py` (bestes Startfenster, Preis-Gleichstand), im Dashboard `11-modul4-geraetestrom-elektroauto.js`, `11b-geraete-seite.js`, `11c-geraete-szene.js`, Grafik-Bibliothek `05d-grafik.js`.
- **Kern-Dienste:** `kern/raeume.py` (Räume), `kern/hausplan.py` (Plan), `kern/protokoll.py` („Warum?“, Rückgängig), `kern/meldestelle.py` (Mitteilungen, Ruhezeit), `kern/ergebnisse.py` (Bericht, Ziele). Module melden sich über Fähigkeiten an und rufen sich nie direkt auf.

---
<p align="center"><a href="https://github.com/sponsors/Maddog3010"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/sponsor_banner.png" alt="Sponsor werden" width="70%"></a></p>
<p align="center"><sub>Made with ❤ by <b>MADDOG3010</b> · „Strom &amp; Wärme“ ist ein privates Projekt und steht in keiner Verbindung zu Home Assistant oder Nabu Casa.</sub></p>
