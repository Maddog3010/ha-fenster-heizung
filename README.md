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

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_startseite_handy.png" width="20%" alt="Startseite am Handy"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul19_4x4.png" width="39%" alt="Modul 19: Energiefluss im Haus"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul0_grundriss.png" width="39%" alt="Modul 0: Grundriss mit Räumen und Werten"></p>

<p align="center">
  <a href="#installation">Installation</a> ·
  <a href="#neu-in-2026115">Neu</a> ·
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
| 🚗 | **Elektroauto** | go-e Charger lokal oder jede Wallbox über Home Assistant regeln, nach Sonne, Strompreis und Abfahrtszeit laden, Ladestatistik |
| 🌦️ | **Wetter und Sicherheit** | Eigene und amtliche Warnungen, Rauch-, Gas- und Wassermelder mit Grundriss und Wartung |
| 🏠 | **Startseite** | Ampel, Wetter, Personen, Alarm und Hinweise auf einen Blick |
| 📱 | **Tablet-Modus** | Große Knöpfe, Ruhemodus, PIN und Display per Bewegungsmelder, Geräte-Wand |
| 🏷️ | **Tags & Karten** | RFID-Karten und NFC-Sticker lösen feste Aktionen aus |
| 🧪 | **Labs** | Neue Funktionen zum Ausprobieren, ab Werk aus |
| 🧩 | **Addons** | Module zum Installieren: Müllabfuhr, Licht & Lampen, Abrechnungen, Saugroboter |
| ⚙️ | **Einstellungen** | Alles an einem Ort: Haus-Werte, Messwerk, Suche, Verlauf mit Rückgängig |
| 💾 | **Sicherung** | Als Datei oder automatisch auf deinen Homeserver |
| 💗 | **Sponsor-Lounge** | Extras für Sponsoren, Sponsor Max mit Haus-Autopilot |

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

## Neu in 2026.12.1

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.12.1.png" width="760" alt="Neu in Version 2026.12.1"></p>

**Dein Hausfluss, neu gerechnet.** Modul 19 rechnet den Fluss jetzt im Hintergrund und bekommt eine neue Ansicht mit Zeitreise und Blick nach vorn. Dazu kostet der Akku in Modul 4 endlich, was er wirklich kostet.

| | Was ist neu |
|---|---|
| ⚡ **Modul 19 · Hausfluss** | Fluss-Rechner im Backend (ruhiger, weniger Last), Teilchen auf den Linien, Detail-Blatt, Strompreis am Netz, Ladeart am Auto, Akku-Modus und Ladestand. Neue Ansicht mit Quellen-Kreisen, „Heute: woher → wohin“, Zeitreise mit Prognose und „In 2 Stunden“, auch auf Handy und Wand. Kompaktkarte für die Startseite |
| 🔋 **Modul 4 · Speicherkosten** | „Automatisch“: Sonnen- und Netzstrom im Akku werden getrennt gerechnet, mit Verlust. Neue Kachel „Speicher kostet aktuell“ |
| 🗑️ **Modul 17 · Müllabfuhr** | Sensor je Abfallart, Sensor-Prüfung, Einrichtungs-Hilfe, Einstellungen in Reitern, gemeinsame Abholtermine |
| 🧾 **Modul 20 · Abrechnungen** | Weitere Positionen im Preis, z. B. Netznutzung oder Reduzierung §14a |
| 🔥 **Modul 1** | „Heizung unverändert lassen“ bei offenem Fenster · Thermostate im Modus „heat_cool“ werden wieder geregelt |
| 🛠️ **Fehlerprotokoll** | Freiwilliges Tagesprotokoll, einmal am Tag und bereinigt |

<details>
<summary><b>Neu in 2026.11.5</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.11.5.png" width="760" alt="Neu in Version 2026.11.5"></p>

**Dein Haus auf dem Tablet, ohne Scrollen.** Der Tablet-Modus ist komplett neu aufgebaut, Modul 0 „Haus & Grundriss“ ist stark gewachsen, und ein Elektroheizer hilft jetzt auch bei Frost. Du siehst außerdem, was aus deinem gemeldeten Fehler wird.

| | Was ist neu |
|---|---|
| 📱 **Tablet-Modus neu aufgebaut** | Alle Module passen ohne Scrollen auf eine Seite, mit Leiste an der Seite, Reitern je Modul und Startseite. Ruhebilder (Uhr, Energie, Hausfluss, Wetter-Szene bei Warnung), Nachtruhe, wählbare Startseite und Display-Schalter auch als Licht (Kiosk Satellite) |
| 🏠 **Modul 0 · Haus & Grundriss** | Baukasten im Vollbild mit Katalog und Suche (96 Gegenstände), Vorlagen zum Start, Keller, Dachboden und Dachschrägen, Schnitt-Ansicht, Suche „Wo ist …?“, Notfallplan zum Drucken, Möbelliste, neuer Plan-Stil „Karte“. Der Plan verbindet sich mit Rollläden, Luft, Wartung, Gerätestrom, E-Auto, Saugroboter, Kameras und NFC-Tags |
| 💎 **Haus & Grundriss für Sponsor Max** | Zeitreise, Belegung, WLAN-Abdeckung, Leitungen in der Wand mit Wandansicht, Gegenstands-Pakete und Fahrzeuge, jetzt als Addons |
| 🔥 **Modul 1 · Zusatzheizung bei Frost** | Ein Elektroheizer hilft mit Netzstrom, wenn es draußen friert und der Raum zu kalt bleibt. Mit Sicherheitsabfrage, Höchstdauer, Leistungs- und Preisgrenze |
| 🛠️ **Rückmeldung zu deinen Fehlern** | Im Fehlerprotokoll siehst du, ob ein gemeldeter Fehler offen, in Arbeit oder behoben ist, und in welcher Version. Nach einem Update erscheint „Neu laden“ |
| 🗳️ **Umfragen** | Kurze Fragen vom Entwickler, Mitmachen ist freiwillig |
| ✨ **Neues Icon** | Flammen-Blitz im Marketplace, bei Geräten & Diensten und im Kopf jeder Seite |
| 🛠️ **Behoben** | Hintergrundbilder gehen nicht mehr verloren · Länge und Tiefe von Heizkörpern und der Kipp-Kontakt am Fenster bleiben beim Speichern erhalten · Absturz im Vertragsdialog von Modul 20 · dazu alle Korrekturen aus 2026.11.4.6 bis 2026.11.4.14 |

> **Hinweis:** Die Zusatzheizung bei Frost schaltet einen Elektroheizer auch ohne Aufsicht ein. Nutze nur ein Gerät, das der Hersteller dafür freigibt, und stelle an der Steckdose zusätzlich ein automatisches Aus ein.

> **Noch nicht getestet:** Tablet-Modus und Zusatzheizung bei Frost wurden nicht an echter Hardware geprüft. Wenn dir etwas auffällt, melde es bitte im Fehlerprotokoll oder als [Issue](https://github.com/Maddog3010/ha-fenster-heizung/issues).

</details>

<details>
<summary><b>Neu in 2026.11.4</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.11.4.png" width="760" alt="Neu in Version 2026.11.4"></p>

**Ein Bauplan für dein ganzes Haus.** Mit dem neuen **Modul 0** zeichnest du deinen Grundriss einmal, und alle Module nutzen ihn: Wärmekarte in Modul 1, Melder in Modul 11, Lichtkarte in Modul 18. Dazu Weihnachten ab dem 1. Dezember, der neue Elektroheizer und zwei Module, die stabil werden: **Elektroauto & Wallbox** und **Rauch- & Sicherheitsmelder**.

| | Was ist neu |
|---|---|
| 🏠 **Modul 0 · Haus & Grundriss (neu, Beta)** | Ein Bauplan für alle Module: Baukasten mit Türen und Fenstern in allen Arten, Treppen, Möbeln, Außenbereich, Markise, Haustechnik und Notfall-Punkten, Sonnenlicht, Ebene „Jetzt“ mit echten Werten, Zoom, Vollbild, Export, Dashboard-Karte, Sichern & Einlesen mit Verlauf |
| 💡 **Modul 18 · Licht & Lampen (Addon 0.9)** | Lichtkarte im Grundriss von Modul 0, Räume leuchten in der echten Lampenfarbe, Lampen selbst anlegen und Räumen zuordnen, Regeln (Bewegung, Alle weg, Alarm, Abends) |
| 🎄 **Weihnachts-Theme & Adventskalender** | Automatisch vom 1. bis 27. Dezember in allen Modulen: Lichterkette, Adventskranz, Countdown bis Heiligabend und ein Adventskalender mit Tagesinhalten. An bestimmten Tagen gibt es einen Tagesschlüssel zum Ausprobieren von Sponsor und Sponsor Max. Abschalten unter Einstellungen › Darstellung |
| ⚡ **Modul 1 · Elektroheizer 2.0 (v1.9)** | Einrichten in vier Schritten mit Gerätevorschlägen, **Leistung messen** und Testlauf. Heizer stehen unter Modul 1 · Einstellungen › Geräte: Bearbeiten, Pausieren, **In anderen Raum stellen**, Entfernen mit Rückgängig und Papierkorb (30 Tage) |
| 🚗 **Modul 8 · Elektroauto & Wallbox – Stabil 1.0** | Laden mit Sonne und nach Preis, Planung bis zur Abfahrt, Ladestatistik mit Nachweis, „Wer lädt gerade?“, Gastfahrzeug, Modus beim Anstecken je Fahrzeug, Schutz vor überfahrenem Ladelimit |
| 🔥 **Modul 11 · Rauch- & Sicherheitsmelder – Stabil 1.0** | Neue Optik ohne Aufklappmenüs, Alarm mit Stufen und „Verstanden“, ausgeschaltete Melder, Test am Melder wird erkannt und eingetragen, Grundriss mit Ausgängen und Durchgängen, Diagnose und Anleitung |
| 🖼️ **Szenen-Banner in allen Modulen** | Lüftung, Rollläden, Wärmepumpe, Garten, Pool & Sauna, Batteriespeicher und Wartung bekommen ein eigenes Banner, die Handy-Ansicht ist korrigiert |
| 💶 **Modul 14 (Stabil 1.0) · Modul 15 (0.2) · Modul 20 (Addon, Stabil 1.6)** | Stromtarif mit Preisband, Fenster je Gerät und Preisalarm · Wartung mit echten Terminen · Abrechnungen mit Einspeisung, Balkonkraftwerk, Grund- und Einmalgebühren |
| ✅ **Ebenfalls stabil** | Modul 9 · Wetter & Warnungen 1.0 · Modul 17 · Müllabfuhr 1.0 (Addon) |
| 🛠️ **Behoben** | Ladelimit wurde überfahren · nachts geladene Ladungen zeigten Sonne · Wetterkarte ohne Warnfarben und mit Flackern · Einstellungs-Knopf öffnet in jedem Modul die richtigen Einstellungen · PV-Reserve über 100 W |

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul0_grundriss.png" width="520" alt="Modul 0: Grundriss mit Räumen, Möbeln, Meldern und Raumtemperaturen"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_elektroheizer_assistent.png" width="200" alt="Modul 1: Elektroheizer-Assistent, Schritt Leistung"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_weihnachten_start.png" width="760" alt="Startseite mit Weihnachts-Theme: Lichterkette und Adventskranz"></p>

▶️ [**Short zu 2026.11.4 auf YouTube**](https://youtube.com/@strom_und_waerme) · 📖 [**Bedienungsanleitung (PDF)**](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/docs/Bedienungsanleitung.pdf), angepasst an 2026.11.4 · [Alle Änderungen](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/CHANGELOG.md)

</details>

<details>
<summary><b>Neu in 2026.11.3</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/banner_2026.11.3.png" width="760" alt="Neu in Version 2026.11.3"></p>

**Dein Haus als Szene, und das Elektroauto dazu.** Haus-Szenen in Modul 1, 3 und auf der Startseite, ein komplett neues Modul 8, der Gaszähler in Modul 3, Modul 19 und Modul 16 stabil, und oben im Kopf Knöpfe für **Chat und E-Mail**. Alles Neue lässt sich mit „wie bisher“ abschalten.

| | Was ist neu |
|---|---|
| 🏠 **Startseite und Modul 1 (v1.8)** | **Haus-Kopf als Szene**, Kacheln mit Zustandsfarben, Hinweise-Zentrale mit „Später“, Tablet-Wand. In Modul 1 **Raumkarte 2.0**, deine Räume als Haus im Schnitt, **Grundriss als Wärmekarte** aus Modul 11, acht neue Raumbilder (u. a. Carport, Garage), „Warum?“ als Zeitleiste, **Präsenzmelder** je Raum, Messräume innen oder außen |
| ⚡ **Modul 3 Energie (v1.6)** | **Energie-Szene** im Banner, Energiefluss mit HD-Plaketten, neue Diagramme und Kosten-Treppe. Neu: **Gaszähler** für Tag, Woche, Monat und Jahr, Abrechnungsjahr, Preisliste mit „gültig ab“ und Abschlag |
| 🚗 **Modul 8 Elektroauto (v0.9)** | **Carport-Szene**, **Überschuss-Balken** mit Start und Stopp in Restzeit, Überschuss-Vorschau, Abfahrt aus dem Kalender je Fahrzeug, Strompreis im Banner, Tablet-Wand. **Ladestatistik** mit Kilometern und Verbrauch, Ladungen bearbeiten und zusammenführen, **Import aus der go-e-App**, Ladenachweis als PDF |
| 🌦️ **Modul 9 (v0.9) und Modul 16 (stabil 1.0)** | Alle DWD-Warnungen mit Stufen, Wetter-Szene, Vorsorge für Akku, Auto, Hitze und Frost. Solar-Prognose mit Sonnenbogen, korrigierter Prognose, Treffsicherheit und Tipps |
| 🌐 **Modul 19 Hausfluss (stabil 1.1)** | **Strom-Reiter** mit „Woher kam der Strom?“, bis zu **vier Kacheln links und rechts und zwei unten**, bis zu 5 Quellen am Handy, hellere Kacheln |
| 📒 **Haus-Energiebuch** | Zählt alle 20 Sekunden, woher der Strom im ganzen Haus kommt und wohin er geht. Modul 19 und weitere Module nutzen es |
| 💬 **Support-Chat und E-Mail** | Chat wie bei WhatsApp direkt im Dashboard (mit Bildern und Mitteilung aufs Handy), dazu oben im Kopf **jeder Seite** die kleinen Knöpfe 💬 und ✉️: [support@stromwaerme.dev](mailto:support@stromwaerme.dev) |
| 💗 **Sponsor** | **Freischalten mit GitHub** direkt im Panel, „Auf Max hochstufen“, Sponsor-Schlüssel per Mail an die Support-Adresse |
| 🛠️ **Behoben** | Laufende Ladung geht beim Neustart nicht mehr verloren · Flüsse laufen auch ohne Scrollen · Grundriss aus Modul 11 erscheint zuverlässig · Prognose bei mehreren Diensten nicht mehr doppelt gezählt · Werte nach dem App-Wechsel springen nicht mehr auf 0 |

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul19_4x4.png" width="520" alt="Modul 19: vier Kacheln links und rechts, zwei unten"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul3_gas.png" width="520" alt="Modul 3: Gaszähler"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_kontakt_leiste.png" width="760" alt="Chat und E-Mail oben im Kopf"></p>

▶️ [**Video zu 2026.11.3 auf YouTube**](https://youtube.com/@strom_und_waerme) · 📖 [**Bedienungsanleitung (PDF)**](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/docs/Bedienungsanleitung.pdf), angepasst an 2026.11.4 · 📲 [**Tags & Karten mit dem iPhone anlernen**](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/docs/Anleitung_Tags_iPhone.pdf) · [Alle Änderungen](https://github.com/Maddog3010/ha-fenster-heizung/blob/main/CHANGELOG.md)

</details>

---

## Module

Jedes Modul hat eine eigene **Version mit Build** (zum Beispiel „v1.5 · Build 1“) und eine **Stufe**. Ein Tipp auf die Plakette im Modulkopf zeigt die letzten Änderungen. Alle Module zusammen stehen unter **Einstellungen → System → Versionen → Modulversionen**.

| Stufe | Version | Bedeutung |
|---|---|---|
| 🟢 **Stabil** | ab 1.0 | Geprüft und für den Alltag gedacht. Einstellungen bleiben bei Updates erhalten. |
| 🔵 **Vorabversion** | 0.9 | Fertig bis auf Feinschliff. Einstellungen bleiben erhalten. |
| 🟠 **Beta** | 0.5 bis 0.8 | Arbeitet mit echten Daten, zum Testen. Fehler sind möglich. |
| ⚪ **In Entwicklung** | 0.1 bis 0.4 | Konzept zum Durchklicken mit Beispielwerten, steuert noch nichts. |

Eine neue Funktion hebt die Modulversion um 0.1 und setzt den Build auf 1. Eine Fehlerbehebung erhöht nur den Build.

| Nr. | Modul | Stufe | Was es macht |
|---|---|---|---|
| 0 | **Haus & Grundriss** | Beta 0.10 | Ein Bauplan für alle Module: Baukasten, Möbel, Außenbereich, Haustechnik, Sonnenlicht, Ebene „Jetzt“, Export und Dashboard-Karte |
| 1 | **Fenster & Heizung** | Stabil 1.9 | Pause bei offenem Fenster, Heizpläne, Anwesenheit und Urlaub, Raumsensor, Präsenzmelder, Messräume, Haus-Szene und Grundriss, Luftentfeuchter, Berichte, Elektroheizer |
| 2 | **Warmwasser & Zirkulation** | Stabil 1.1 | Speicher, Zeitplan, Zirkulationspumpe, Legionellenschutz, Heizstab bei PV-Überschuss, Anpassen |
| 3 | **Energie** | Stabil 1.6 | Solar, Netz, Batterie und Hausverbrauch, Tag/Woche/Monat/Jahr, Energie-Szene, Kosten und Autarkie, Gaszähler, Anpassen |
| 4 | **Gerätestrom** | Stabil 1.5 | Geräte-Szene, Gerätekarten mit Herkunfts-Ring und Restzeit, Geräte-Seite mit Programm-Kurve, bestes Startfenster, Standby, Monatsziel, Dein Jahr, Speicherkosten automatisch, Tablet-Wand |
| 5 | Lüftung & Raumluft | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ mit echten Werten |
| 6 | Rollläden & Beschattung | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ mit echten Werten |
| 7 | Wärmepumpe | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ mit echten Außenwerten |
| 8 | **Elektroauto & Wallbox** | Stabil 1.0 | go-e und KEBA direkt (auch SolarEdge EV Charger, BMW, Audi) oder andere Wallboxen über Home Assistant (Easee, Zaptec, Wallbox, Alfen, openWB, OCPP …), Carport-Szene, Überschuss-Balken mit Vorschau, Abfahrt aus dem Kalender, Tablet-Wandansicht, Ladeplan als Band, Statistik Tag/Woche/Monat/Jahr, Sensoren je Fahrzeug |
| 9 | **Wetter & Warnungen** | Stabil 1.0 | Wetter-Szene, Stufen 1–4 wie beim DWD, alle amtlichen Warnungen, 48-Stunden-Zeitleiste, Aktionen mit Aussperrschutz, Vorsorge, Tablet-Alarm |
| 10 | Garten & Bewässerung | In Entwicklung 0.1 | Konzept mit Gartenplan |
| 11 | **Rauch- & Sicherheitsmelder** | Stabil 1.0 | Haus-Szene, Alarm mit Stufen und „Verstanden“, ausgeschaltete Melder, Melder-Karten 2.0, Batterie-Prognose, Grundriss-Baukasten mit Fluchtweg, Wartung mit Jahresband, Abfahrt-Prüfung, Quellen-Wächter, Wochen-Selbsttest |
| 12 | Pool & Sauna | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ |
| 13 | Batteriespeicher-Planung | In Entwicklung 0.1 | Konzept, Reiter „Jetzt“ mit echtem Ladestand |
| 14 | **Dynamischer Stromtarif** | Vorabversion 0.9 | Tibber direkt oder Preis-Sensor, Viertelstunden heute und morgen, Preisband mit Woche, bestes Fenster je Gerät, Preisalarm, „Lohnt sich dein Tarif?“ |
| 15 | Wartung & Erinnerungen | In Entwicklung 0.2 | Echte Termine (Schornsteinfeger, Filter, Wartung), auf Wunsch mit den Daten aus Modul 11 |
| 16 | **Solar-Prognose** | Stabil 1.0 | Sonnenbogen, Prognose gegen Ertrag je Stunde, korrigierte Prognose, Anlagen einzeln, Sensoren für Automationen |
| 17 | **Müllabfuhr** | Addon · Stabil 1.0 | Straßen-Szene, bis zu 10 Abfallarten, Erinnerung mit Knöpfen, Reinholen, Wer ist dran, Diesmal nicht, Verlauf, Jahresübersicht, Sensor je Abfallart, Einrichtungs-Hilfe |
| 18 | **Licht & Lampen** | Addon · Vorabversion 0.9 | Lichtkarte im Grundriss von Modul 0, Lampen selbst verwalten und Räumen zuordnen, Regeln, dimmen, Lichtfarbe, Szenenknöpfe |
| 19 | **Hausfluss** | Stabil 1.5 · Sponsoren | Dein Haus als Fluss-Bild: Fluss-Rechner im Hintergrund, Teilchen und Leuchtlinien, Herkunfts-Ring, Neue Ansicht mit Quellen-Kreisen, Zeitreise und „In 2 Stunden“, Akku-Modus, Strom-Reiter, Kompaktkarte für die Startseite, Wand-Ansicht fürs Tablet |
| 20 | **Abrechnungen** | Addon · Stabil 1.6 | „Bekomme ich Geld zurück?“: Hochrechnung mit Bandbreite, Abschläge mit Empfehlung, Rechnungsprüfung mit Beleg, Fahrtkosten für E-Auto und Verbrenner, Vorräte mit Reichweite, Preise für alle Module, Modul 3 und das Energie-Dashboard |
| 21 | Saugroboter | Addon | Roboter-Karte, Raum-Kacheln mit Ampel, Karte, Woche, Wartung |

Die Module 5, 6, 7, 10, 12 und 13 zeigen **Konzeptseiten** zum Durchklicken (mit eigenem Szenen-Banner). Alle Zahlen dort sind Beispiele, diese Module schalten nichts. Modul 15 zeigt schon deine echten Termine.

<details>
<summary><b>1 · Fenster & Heizung</b></summary>
<br>

- **Fensterregelung:** Ist ein Fenster länger als eingestellt offen, pausiert die Heizung im Raum, beim Schließen geht sie wieder an. Herstellerprofile für Tado, Homematic IP, AVM FRITZ!, Shelly TRV, Aqara und Danfoss Ally.
- **Heizung unverändert lassen (neu in 2026.12.1):** weitere Wahl bei „Aktion bei offenem Fenster“, je Raum, z. B. für eine träge Fußbodenheizung. Thermostate im Modus „heat_cool“ werden jetzt wie heizende Thermostate geregelt.
- **Heizplan:** Wochenplan je Raum, Sommermodus und Wetter-Anpassung.
- **Anwesenheit und Urlaub:** Home-Zone, Personen und Urlaubsplanung senken die Temperatur.
- **Raumsensor (optional):** Raumwert neben dem Thermostat, gelernte Aufheizzeit, Taupunkt, Offset-Ausgleich und „Aus bei Ziel“.
- **Haus-Szene und Raumkarte 2.0 (neu in 2026.11.3):** Im Kopf dein Haus im Schnitt mit den eigenen Räumen nach Etagen, Raumkarten mit Bild, Zahl und Menü „⋯“, **Grundriss als Wärmekarte** aus dem Baukasten von Modul 11, acht neue Raumbilder (Esszimmer, Wintergarten, Keller, Werkstatt, Fitness, Dachboden, Garage, Carport), „Warum?“ als Zeitleiste.
- **Präsenzmelder je Raum (neu in 2026.11.3):** „Mensch im Raum = heizen auf … °C“ mit Präsenz- oder Bewegungsmelder.
- **Messraum:** Räume nur mit Temperatur und Feuchte, ohne Thermostat, auch außen (Terrasse, Carport). Fehlen Messräume, die noch in der Sicherung stehen, holt „Zurückholen“ sie mit Symbol, Farbe und Foto zurück.
- **Luftentfeuchter:** Regelung nach der Raumfeuchte, Standort per Tipp, Handy oder NFC, bis zu vier Geräte, Vorziehen bei PV-Überschuss oder günstigem Strom. Mit **Nachtmodus** und eigener Nachtzeit, nachts nur bei hoher Feuchte oder ganz aus, Leise-Modus des Geräts und Meldungen erst am Morgen.
- **Elektroheizer mit PV-Überschuss** und **Bericht** mit Heizzeit, Pausen und Ersparnis.
- **Zusatzheizung bei Frost (neu in 2026.11.5):** Ein Elektroheizer hilft mit Netzstrom, wenn es draußen friert und der Raum zu kalt bleibt – auch ohne PV-Anlage. Mit Raumsensor (Pflicht), Uhrzeit, Laufzeitgrenzen, höchster Netzleistung und auf Wunsch einer Preisgrenze über Modul 14.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_fenster_heizung.png" width="560" alt="Modul 1"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_entfeuchter_nacht.png" width="300" alt="Entfeuchter Nachtmodus"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_entfeuchter_karte.png" width="360" alt="Entfeuchter-Karte"></p>
</details>

<details>
<summary><b>2 · Warmwasser & Zirkulation</b></summary>
<br>

Zeitplan mit Zieltemperaturen, Zirkulationspumpe, Legionellenschutz und Heizstab bei PV-Überschuss. Die Sicherheitsgrenze (zum Beispiel 65 °C) hat immer Vorrang und ersetzt keinen Verbrühschutz. **Neu:** Karten anpassen wie in Modul 1.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_warmwasser.png" width="560" alt="Modul 2"></p>
</details>

<details>
<summary><b>3 · Energie</b></summary>
<br>

Solar, Netz, Batterie und Hausverbrauch für Tag, Woche, Monat und Jahr, mit ‹ › zum Blättern. Kacheln mit Verlauf und Vergleich zur Vorperiode, Diagramm zum Antippen, Kosten als Treppe bis zur Bilanz, Prüfung der Vorzeichen, optional eine zweite Solaranlage. **Neu:** Karten anpassen wie in Modul 1. **Neu in 2026.11.3:** **Energie-Szene** im Banner (dein Haus mit Solar, Batterie und Netz), Energiefluss mit HD-Plaketten und **Gaszähler**: Zählerstand-Sensor in m³ oder kWh wählen, dann zeigt eine Karte Tag, Woche, Monat und Jahr, mit Abrechnungsjahr, Preisliste mit „gültig ab“, Grundpreis pro Monat oder Jahr und Abschlag.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_energie.png" width="560" alt="Modul 3"></p>
</details>

<details>
<summary><b>4 · Gerätestrom</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_szene.png" width="760" alt="Geräte-Szene"></p>

- **Geräte-Szene im Banner:** die drei wichtigsten Geräte hängen an einer Stromleiste. Laufende Geräte bekommen ein leuchtendes Kabel (gelb Solar, violett Batterie, rot Netz) und ihre Leistung als Plakette, fertige „fertig 12:27“, bereite „ab 11:30 ☀“. Links der Herkunfts-Ring und das **Monatsziel** „€ mit Sonne gespart“.
- **Gerätekarten 2.0:** HD-Bild mit Herkunfts-Ring, Prozentzeile, Zustand „läuft“, „fertig“ oder „bereit“, „noch ~ Min. · fertig ~ Uhr“ ab drei gelernten Läufen, Kosten, Ersparnis, letzter Lauf und Startempfehlung mit **Erinnern**. „Karten wie bisher“ holt die alten Karten zurück.
- **Geräte-Seite** beim Antippen: Zustand, Anteile, **Standby** in W und € im Jahr, **bestes Startfenster** als Bild (Solarprognose als Fläche, Preisband aus Tibber), **Programm-Kurve** des Laufs nach Herkunft gefärbt mit erkannten Abschnitten, **Durchlauf-Protokoll** und **typischer Lauf** aus den letzten 10 Läufen.
- **Startfenster aller Geräte**, **Woher der Strom kam** und **Dein Jahr** („Mit Sonne gewaschen: 19 von 24“, als Bild zum Teilen).
- **Tablet-Modus:** quer eine Geräte-Wand mit sechs großen Kacheln, hoch die Liste. **Bewegung** Aus · Dezent · Voll. Auf dem Handy laufende Geräte oben, alle anderen als ruhige Zeilen.
- **Anpassen:** Karten und Geräte verschieben und ausblenden.
- **Speicherkosten (neu in 2026.12.1):** „Automatisch“ rechnet Sonnen- und Netzstrom im Akku getrennt (Einspeisevergütung bzw. Strompreis, dazu der Verlust, Standard 90 %). Kachel „Speicher kostet aktuell“ mit Mischpreis, heute und im Monat. „Fester Wert“ und „Kostenlos (0)“ bleiben wählbar.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_karten.png" width="420" alt="Gerätekarten"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_tablet.png" width="420" alt="Tablet-Wand"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_kopf.png" width="760" alt="Geräte-Seite"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_startfenster.png" width="420" alt="Bestes Startfenster"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_kurve.png" width="420" alt="Programm-Kurve"></p>
<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraet_protokoll.png" width="420" alt="Durchlauf-Protokoll"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_geraetestrom_jahr.png" width="420" alt="Dein Jahr"></p>

Die Aufteilung ist eine Näherung aus Messwerten im 20-Sekunden-Takt. Die Startzeit kommt aus Modul 16 oder Forecast.Solar, sonst aus dem Mittel der letzten 7 Tage deines PV-Sensors.
</details>

<details>
<summary><b>8 · Elektroauto & Wallbox</b> (Stabil 1.0)</summary>
<br>

go-e Charger und KEBA KeContact (auch SolarEdge EV Charger, BMW, Audi; ab 2026.12.2b7) lokal im Netzwerk **oder jede Wallbox mit Home-Assistant-Integration** – „Andere Wallbox“ im Store sucht die Integration und schlägt die Entitäten vor. Betriebsarten Aus, Sonne, Sonne + Netz, Voll und Ladeplan mit Abfahrtszeit, Ziel-Ladestand, Strompreis und PV-Prognose (Modul 16). Dazu RFID-Karten je Fahrzeug, Hausanschluss-Schutz und Ladestatistik.

**Neu in 2026.11.3 (Modul 8 v0.9):** neue Optik mit Carport-Szene und Ladeband bis zum Ziel · **Überschuss-Balken** mit der eingestellten Leistung (1 Phase / 3 Phasen) und Restzeit bis Start oder Stopp · Überschuss-Vorschau für den Rest des Tages · Abfahrt aus dem Kalender je Fahrzeug · Strompreis als Chip im Banner · Tablet-Wandansicht „Laden“ · realistischere Autos, eigene Sensoren und eigenes Aussehen je Fahrzeug · „Heute“ und „Warum gerade so?“ als Zeitleisten.

**Ladestatistik:** Tag, Woche, Monat und Jahr, pro 100 km und je Karte · **Kilometer & Verbrauch** (Sonnen-Kilometer, Verbrauch nach Außentemperatur, Jahreskilometer mit Leasing-Grenze) · Ladungen **bearbeiten** (Fahrzeug, Menge, Kosten, Karte, Notiz) mit Änderungsverlauf, **zusammenführen** und mehrere auf einmal ändern · **Import aus der go-e-App** (CSV) · Ladenachweis als PDF · eine laufende Ladung überlebt einen Neustart von Home Assistant. Sensoren und das Ereignis `fenster_heizung_ladung_beendet` für eigene Automationen. „Wie bisher“ holt die alte Ansicht zurück.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_elektroauto.png" width="560" alt="Modul 8"></p>
</details>

<details>
<summary><b>9 · Wetter & Warnungen</b> (Stabil)</summary>
<br>

- **Wetter-Szene als Banner:** dasselbe Haus wie auf der Startseite. Sturm, Gewitter, Hagel, Frost und Hitze sind im Bild zu sehen, Rollläden und Markise zeigen, was die Aktionen getan haben.
- **Stufen 1–4 wie beim DWD** für eigene Warnungen: Sturm, Gewitter, Hagel, Starkregen (mm/h), Frost & Glätte, Hitze. Dazu **alle amtlichen Warnungen** von DWD (mit Vorabinformation), NINA und MeteoAlarm.
- **48-Stunden-Zeitleiste**, Warnkacheln mit Bogen gegen die Grenze, Verlauf über 90 Tage.
- **Aktionen** ab Stufe, mit Bedingung (abwesend, tagsüber …), Verzögerung und **Aussperrschutz** für Rollläden an Türen. „Verstanden“, „Alles schließen“ und „Aussetzen“ im Modul und als Knöpfe in der Handy-Meldung.
- **Vorsorge:** Hausakku voll halten, Auto vorladen, Hitzeschutz, Frost-Hinweis. **Alarm auf dem Wandtablet** ab Stufe 3.
- **Wetterkarte des DWD:** Warnungen der Gemeinden oder Regenradar rund um dein Zuhause, dazu ein **Rückblick** über 30 Tage und das Jahr.
- **Für Automationen:** Sensoren „Warnstufe“ (gesamt und je Warnart) und das Ereignis `fenster_heizung_wetter_warnung`.
- Ausführliche Anleitung: [Anleitung_Modul9_Wetter.pdf](docs/Anleitung_Modul9_Wetter.pdf)

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_wetter.png" width="560" alt="Modul 9"></p>
</details>

<details>
<summary><b>11 · Rauch- & Sicherheitsmelder</b> (Stabil 1.0)</summary>
<br>

- **Grundriss-Baukasten:** Räume, Wände, Türen, Fenster und Treppen zeichnen, Melder platzieren, mehrere Etagen. Bei Alarm leuchtet der Raum.
- **Wartung:** Einbaudatum, Lebensdauer, Prüfintervall, Batterie-Prognose, Einkaufsliste und Jahresprotokoll.
- **Abfahrt-Prüfung:** zeigt offene Fenster, Türen und Geräte, wenn du das Haus verlässt.
- **Quellen-Wächter und Wochen-Selbsttest:** fällt eine ganze Quelle aus (z. B. X-Sense-Cloud), kommt eine Meldung statt vieler. Sonntags prüft das Modul alle Melder und meldet sich nur bei Hinweisen.
- Ausführliche Anleitung: [Anleitung_Modul11_Sicherheit.pdf](docs/Anleitung_Modul11_Sicherheit.pdf)
- **Für Automationen:** sechs Sensoren (u. a. Status, nicht erreichbar, letzter Alarm), das Ereignis `fenster_heizung_sicherheit` und die Dienste `sicherheit_quittieren`, `melder_geprueft` und `sicherheit_selbsttest`.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_sicherheit.png" width="560" alt="Modul 11"></p>
</details>

<details>
<summary><b>14 · Stromtarif und 16 · Solar-Prognose</b></summary>
<br>

- **Dynamischer Stromtarif (Vorabversion):** Preise heute und morgen in Viertelstunden aus Tibber oder einem Preis-Sensor (Nord Pool, EPEX Spot, aWATTar, Octopus …), Preisband mit Wochenansicht, bestes Fenster je Gerät aus Modul 4, Preisalarm, Hinweis bei negativen Preisen auf der Startseite und **„Lohnt sich dein Tarif?“** – dein Netzbezug je Stunde mit den echten Preisen gegen einen Festpreis, je Monat und Jahr. Sieben Sensoren und das Ereignis `fenster_heizung_tarif` für Automationen.
- Ausführliche Anleitung: [Anleitung_Modul14_Stromtarif.pdf](docs/Anleitung_Modul14_Stromtarif.pdf)
- **Solar-Prognose (stabil):** heute und morgen als Sonnenbogen, Prognose und Ertrag je Stunde, beste Zeit mit Geräten, korrigierte Prognose, Treffer-Kalender, Anlagen einzeln und fünf Sensoren für Automationen. Quelle: Forecast.Solar, Solcast, Open-Meteo oder ein eigener Sensor. Modul 2, 3, 4 und 8 nutzen sie.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_stromtarif.png" width="400" alt="Modul 14"> <img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_prognose.png" width="400" alt="Modul 16"></p>
</details>

<details>
<summary><b>19 · Hausfluss</b> (Stabil 1.5, nur für Sponsoren)</summary>
<br>

Das Haus in der Mitte, ringsum bis zu **zehn Kacheln** (links und rechts je vier, oben zwei, unten zwei) für Solar, Netz, Akku, Auto und Verbraucher. **Leuchtlinien** zeigen Richtung und Stärke, der **Herkunfts-Ring** am Haus, woher der Strom gerade kommt (Solar, Akku, Netz). Oben das **Lichtband-Banner**, dazu Themen (Nachtglas, Blaupause, Sternenhimmel, Haus im Garten), Kachelform Rund und eine helle Variante. HD-Bilder mit Zustand, Status-Punkt, Gruppen-Kacheln (z. B. alle Kühlschränke) und Anordnen per Ziehen. Der **Strom-Reiter** zeigt Tag, Woche, Monat und Jahr als Lichtsäulen nach Herkunft, Verbraucher mit Solar-Anteil und die Kosten. Auf dem Handy als Fluss-Spalte oder Kachel-Raster, im Tablet-Modus als Wand-Ansicht mit Ruhebild. **Schnellstart** aus den Haus-Werten, Einrichtungs-Prüfung und „Bild teilen“ als PNG.

**Neu in 2026.12.1:** Der Fluss wird im Hintergrund gerechnet (ruhiger, weniger Last am Tablet, Bilanz-Prüfung mit Hinweis auf verdrehte Vorzeichen, Sensoren für Automationen). **Teilchen** auf den Linien, **Detail-Blatt** beim Antippen, Mini-Sankey „Heute“ und Muster für Farbsehschwäche. Strompreis am Netz-Symbol, Ladeart aus Modul 8 am Auto, **Akku-Modus** mit Ziel-Ladestand und Ladestand in Prozent. Zur Auswahl die **Neue Ansicht** (Einstellungen → Linien → „Ansicht am Computer“): Quellen als Kreise über dem Haus, Verbraucher als Karten mit Herkunftsbalken, Jetzt-Tipp, „Heute: woher → wohin“, **Zeitreise** mit Tag wählen, Abspielen und Prognose-Linie, **„In 2 Stunden“** und erklärte Netzbezug-Spitzen, auch auf Handy und Wand. Dazu eine **Kompaktkarte** für die Startseite.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_hausfluss_hd.png" width="420" alt="Hausfluss mit HD-Bildern"></p>
</details>

<a id="modul-17-müllabfuhr"></a>
<details>
<summary><b>Modul 17 Müllabfuhr im Detail (Addon, v1.0)</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_muell_v1.jpg" width="760" alt="Modul 17 Müllabfuhr"></p>

**Termine.** Die Abholtermine kommen aus bis zu drei Kalendern in Home Assistant, am einfachsten aus der Community-Integration [waste_collection_schedule](https://github.com/mampfes/hacs_waste_collection_schedule) (im Store als „Abfallkalender“). Ohne Auswahl nimmt Modul 17 alle Kalender dieser Integration. Die Termine werden zwischengespeichert, nach einem Neustart sind sie sofort da.

**Abfallarten.** Bis zu 10, jede mit Name, Bild, Farbe, Erkennungswörtern, Abholzeit und Erinnerung. Vorlagen: Restmüll, Bio, Papier, Gelber Sack, Glas, Grünschnitt, Sperrmüll, Schadstoffmobil, Weihnachtsbaum oder eine eigene Art. Termine, die zu keiner Art passen, erscheinen unter **Nicht erkannt** und lassen sich zuordnen, neu anlegen oder ignorieren.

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
<summary><b>Addons: 17 Müllabfuhr, 18 Licht & Lampen, 20 Abrechnungen, 21 Saugroboter</b></summary>
<br>

Addons installierst du unter **Einstellungen → Addons** und kannst sie dort jederzeit pausieren oder wieder deinstallieren, auf Wunsch mit oder ohne deine Daten. Neue Versionen kommen aus dem Addon-Katalog und erscheinen im Reiter **Updates**.

- **Müllabfuhr (v1.0, Stabil):** siehe [Modul 17 im Detail](#modul-17-müllabfuhr). Neu in 2026.12.1: Sensor je Abfallart (z. B. Waste Collection Schedule), Sensor-Prüfung, Einrichtungs-Hilfe, „Titel testen“, Einstellungen in fünf Reitern und gemeinsame Abholtermine wie „Papier / Gelber Sack“.
- **Licht & Lampen:** Lampen nach Räumen, dimmen, Lichtfarbe, Szenenknöpfe.
- **Abrechnungen (v1.6, Stabil):** Neu in 2026.12.1: weitere Positionen im Preis (Netznutzung, Anbietergebühr, Reduzierung §14a EnWG). Verträge für Strom, Gas, Wasser und Einspeisung mit allen Preis-Bestandteilen und Preiswechseln, Zähler mit geprüften Ablesungen. Im Banner die Antwort auf „Bekomme ich Geld zurück?“ mit Bandbreite, je Sparte ein Ring, Jahreskurve Kosten gegen Abschläge. Register **Abschläge** mit Empfehlung und gebuchten Zahlungen, **Rechnungen** mit Prüfung in fünf Punkten und Beleg, **Fahrtkosten** (€ je 100 km, Verbrauch, Vollkosten je km) für Elektroautos und Verbrenner – Ladungen kommen automatisch aus Modul 8 –, **Vorräte** (Heizöl, Pellets, Holz, Salz …) mit Reichweite und „bestellen bis“. Dynamischer Tarif mit Ø-Preis der letzten 30 Tage und Vergleich gegen festen Preis. Der Vertrag gilt in den Haus-Werten und als Gasvertrag in Modul 3; **Sensoren** liefern die Preise fürs **Energie-Dashboard**, dazu Ergebnis, Termine, Fahrtkosten und Vorräte. Tarifwechsel-Rechner für Sponsor Max. Mit „Aus den Modulen übernehmen“ kommen Zähler, Verträge und Fahrzeuge aus Modul 3, 8, 14 und den Haus-Werten mit einem Tipp; die Gas-Hochrechnung rechnet wetterbereinigt (Modul 9), „Wofür der Strom“ zeigt die Geräte aus Modul 4 und die Müllgebühren kommen aus Modul 17. Ausführlich: [Anleitung Modul 20 (PDF)](docs/Anleitung_Modul20_Abrechnungen.pdf).
- **Saugroboter:** Roboter-Karte, Raum-Kacheln mit Ampel, Karte des Roboters (Roborock), Woche und Wartung.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_modul_saugroboter.png" width="640" alt="Modul 21 Saugroboter"></p>
</details>

---

## Bedienung

<details>
<summary><b>Startseite</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_startseite.png" width="760" alt="Startseite"></p>

- **Zuhause:** eine Ampel-Kachel je aktivem Modul, ein Tipp öffnet das Modul.
- **Wetter**, **Personen** und **Alarm** (Schalten ist ab Werk aus und wird immer bestätigt).
- **Hinweise:** Fenster zu lange offen, Warmwasser, schwache Batterien, Müllabfuhr, Alarm. Ab 2026.11.4.9 bleiben Speicher-Ladestände außen vor, und jeder Akku-Hinweis lässt sich mit „Nie melden“ abschalten (nur Admin; wieder einschalten unter Einstellungen › Darstellung › Startseite).
- Mit **Anpassen** verschiebst du Karten oder blendest sie aus. Ein Direktlink wie `?modul=gs` öffnet gleich ein Modul. Die Startseite lässt sich unter **Einstellungen → Darstellung** ein- und ausschalten.
</details>

<details>
<summary><b>Anpassen in Modul 1 bis 4</b></summary>
<br>

**Anpassen** im Modulkopf: Karten am Griff verschieben, mit dem Auge ausblenden, **Zurücksetzen** stellt alles wieder her. In Modul 4 lassen sich auch die Geräte sortieren und ausblenden. Kopf und Zeitraum bleiben oben. Die Anordnung gilt für alle Nutzer und steckt in der Sicherung.

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_anpassen_modul4.png" width="620" alt="Anpassen in Modul 4"></p>
</details>

<details>
<summary><b>Tablet-Modus</b></summary>
<br>

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_tablet.png" width="760" alt="Tablet-Modus"></p>

Für Tablets an der Wand: große Knöpfe, Uhr im Kopf, untere Leiste mit den aktiven Modulen. Die Einstellungen gelten nur für das jeweilige Gerät.

**Neu in 2026.11.5:** quer eine Modulleiste an der Seite (hochkant unten) mit Start, vier wählbaren Modulen und „Mehr“. Die Startseite passt ohne Scrollen auf eine Seite. Der bisherige Aufbau lässt sich in den Tablet-Einstellungen wieder wählen.

**Neu in 2026.11.5:** Auch Fenster & Heizung und Warmwasser passen ohne Scrollen auf eine Seite, aufgeteilt in Reiter.

**Neu in 2026.11.5:** Ebenso Energie, Gerätestrom und Hausfluss.

**Neu in 2026.11.5:** Dazu E-Auto, Stromtarif und Solar-Prognose.

**Neu: Anleitung zu Modul 0** – [Anleitung_Modul0_Haus_Grundriss.pdf](docs/Anleitung_Modul0_Haus_Grundriss.pdf) (5 Seiten: Baukasten, Vorlagen, Suche, Notfallplan, Verbindungen).

**Neu in 2026.11.5:** Haus & Grundriss: Wandansicht für Leitungen (Sponsor Max): eine Wand von vorn mit Leitungen, Steckdosen, Türen und Fenstern. Außerdem: Teil „Keller, Dachboden und Dachschrägen“ ist vollständig. Schrägen sind im Plan schraffiert mit Höhenlinien bei 1 m und 2 m, die Treppe zeigt auf der Etage darüber und darunter ihr Gegenstück, Etagen lassen sich als unbeheizt oder halbe Etage markieren und verschieben, Balkon und Terrasse zählen anteilig (25 oder 50 %) zur Wohnfläche, und die Haus-Szene zeigt Keller unter der Erde und das Dach mit Gaube.

**Neu in 2026.11.5:** Hintergrundbilder liegen als Dateien (kleinerer Plan-Speicher, automatische Übernahme), Leitungen lassen sich verschieben, eigene Pakete einzeln aufräumen, Garage im Schnitt.

**Neu in 2026.11.5, zusätzlich:** Modul 0 verbindet den Plan mit Rollläden (Stand je Fenster, Blickrichtung), Luft (CO₂ und Feuchte je Raum), Wartung (Plakette bei fälliger Aufgabe aus Modul 15) und Kameras (Kegel leuchtet bei Bewegung).

**Neu in 2026.11.5:** Haus & Grundriss: Größen-Varianten für Möbel (Bett, Sofa, Kühlschrank, Tisch …), Sets passend zur Raumart (Max), Möbelliste je Raum zum Drucken oder als Tabelle und eigene Gegenstände, die sich als Paket teilen lassen (Max).

**Neu in 2026.11.5:** Haus & Grundriss: WLAN-Abdeckung, Leitungen in der Wand, Gegenstands-Pakete und Fahrzeuge sind jetzt Addons (nur Sponsor Max) und stehen in Einstellungen › Addons. Wer sie schon nutzt, bekommt sie automatisch installiert. Dazu gibt es Gegenstands-Pakete als Addons (mitgeliefert: „Möbel-Paket Nordisch“) und eigene Paket-Dateien zum Einlesen. Die Sponsor-Lounge nennt alles bei Max.

**Neu in 2026.11.5:** Haus & Grundriss: Durchsicht des Codes mit fünf Korrekturen (Pakete, Leitungen, Ebene „Geräte“, Zeitumstellung in der Zeitreise, Leitungen beim Kopieren einer Etage).

**Neu in 2026.11.5:** Haus & Grundriss: Im Baukasten lässt sich je Gegenstand ein Material wählen (Holz, Stoff, Metall, Glas, Stein/Fliese, Leder). Die Zuordnung „Raum in Modul 1“ wird jetzt in Modul 0 gepflegt (die alte bleibt als Kopie). Neue Ebene „Geräte“: läuft die Waschmaschine, wo ist der Saugroboter, Verbrauch je Raum. Neue Ebene „Schnitt“: das Haus von der Seite mit Etagen, Dach und Dachschrägen. Mit Sponsor Max: Gegenstands-Pakete (ganze Zimmer-Sets mit einem Tipp setzen); die Ebenen „Belegung“, „Zeitreise“ und „WLAN“ (geschätzte Abdeckung je Raum) „Leitungen“ (Strom, Wasser, Abwasser, Heizung, Daten in der Wand mit Höhe) sowie 14 Fahrzeuge nach Marke sind ebenfalls Max-Addons.

**Neu in 2026.11.5:** Haus & Grundriss: Neue Ebenen im Plan: „Belegung“ (wie oft und wann ein Raum genutzt wird) und „Zeitreise“ (Regler, der Temperaturen, offene Fenster und Bewegung des Tages rückwärts zeigt).

**Neu in 2026.11.5:** Haus & Grundriss: Ein Notfallplan lässt sich je Etage drucken oder als PDF sichern, Garage, Gartenhaus und Carport lassen sich als Nebengebäude hinzufügen, ein E-Auto zeigt seinen Ladezustand im Plan, und am Hintergrundbild kann man den Maßstab über eine bekannte Strecke setzen.

**Neu in 2026.11.5:** Haus & Grundriss: Unter „Boden & Höhe“ zeigt ein Raum eine grobe Schätzung seines Heizbedarfs, Vorlagen (Wohnung, Reihenhaus, Doppelhaushälfte, Bungalow) erleichtern den Start, und ein Suchfeld im Plan findet „Wo ist …?“ (Sicherungskasten, Haupthahn, Steckdose Büro).

**Neu in 2026.11.5:** Haus & Grundriss: Modul 1 ordnet Plan-Räume jetzt auch über Sensoren und Bereiche zu, wenn der Name nicht passt.

**Neu in 2026.11.5:** Haus & Grundriss: Beim Verschieben im Baukasten zeigen Hilfslinien die Ausrichtung an anderen Gegenständen, und jeder Gegenstand kann eine eigene Farbe bekommen.

**Neu in 2026.11.5:** Haus & Grundriss: Der Reiter „Etage & Plan“ im Baukasten ist auf drei Seiten verteilt, damit auch dort nichts gescrollt werden muss, und der Technik-Katalog hat Kacheln und Seiten.

**Neu in 2026.11.5:** Haus & Grundriss: Der Baukasten füllt auf Tablet und Desktop quer den ganzen Bildschirm, mit der Werkzeugleiste im Plan, Reitern rechts und einem Katalog zum Blättern – ohne Scrollen.

**Neu in 2026.11.5:** Haus & Grundriss: Katalog als Kacheln mit Bild von oben, farbige Gegenstände, die Suche lässt sich wieder tippen, der Baukasten füllt auf Tablet und Desktop den Bildschirm.

**Neu in 2026.11.5:** Haus & Grundriss: neuer Plan-Stil „Karte“ (auch für Dashboard-Karte und Export), Art der Etage, Raumhöhe und Dachschräge mit Wohnfläche, mehr Raum-Sensoren (Luftfeuchte, Fensterfläche, zuletzt belegt) und ein Ereignis bei Änderungen im Raum.

**Neu in 2026.11.5:** Haus & Grundriss: Korrektur, damit neue Gegenstände beim Speichern erhalten bleiben und der Katalog beim Scrollen nicht mehr nach oben springt, Bodenbelag und Verlegerichtung je Raum, Verlauf mit Änderungen, Schein um laufende Gegenstände und „Fest“ im Baukasten.

**Neu in 2026.11.5:** Haus & Grundriss: Katalog mit Suche und Favoriten, 37 neue Gegenstände, Spiegeln und Ausrichten im Baukasten, außerdem Raum-Blatt mit drei Kacheln und „Genutzt von“, dazu eine Kachel „Haus“ auf der Startseite.

**Neu in 2026.11.5:** Haus & Grundriss prüft den Plan vor dem Speichern, repariert doppelte Raum-Kennungen und sperrt den Baukasten, solange ihn jemand bearbeitet. Dazu eine neue Optik mit Haus-Szene, Kennzahlen und einer Kopfleiste (Einstellungen → Optik → „Wie bisher“).

**Neu in 2026.11.5:** Tablet-Modus für die restlichen Module (Lüftung, Rollläden, Wärmepumpe, Garten, Pool, Batterie, Haus & Grundriss), jeweils ohne Scrollen.

**Neu in 2026.11.5:** Tablet-Modus für Licht & Lampen, Abrechnungen und Wartung & Erinnerungen, jeweils ohne Scrollen. Beträge in den Abrechnungen sind erst nach „Beträge zeigen“ sichtbar.

**Neu in 2026.11.5:** Dazu Wetter & Warnungen, Melder und Müllabfuhr. Bei einer Wetterwarnung zeigt das Ruhebild die Wetter-Szene. Die Tablet-Einstellungen haben eine neue Optik mit Reitern, dazu wählbare Startseite, Ruhebild „Uhr“, Nachtruhe (Ruhebild dunkler, Display-Licht gedimmt) und „Display testen“.

- **Einschalten:** Knopf im Kopf (ab 600 px Breite), Einstellung „Automatisch“ oder Direktlink `?tablet=1`, zum Beispiel als Start-URL in Fully Kiosk.
- **PIN:** sechs Ziffern schützen die Einstellungen, im neuen Aufbau auch Heizplan, Fensterregelung und Warmwasser-Einstellungen. Nach fünf falschen Eingaben ist die Eingabe 60 Sekunden gesperrt.
- **Ruhemodus** mit dunkler Uhr, Wetter, Alarm und Personen. Eine Warnung weckt das Tablet auf. Ab 2026.11.5 gibt es im neuen Aufbau auch die Ruhebilder Energie und Hausfluss (Einstellung „Ruhebild“).
- **Bewegungsmelder:** Bei Bewegung geht das Display an, nach 10 oder 30 Minuten ohne Bewegung wieder aus.
- **Display-Schalter:** ein Schalter, zum Beispiel „Screen“ von Fully Kiosk, oder ab 2026.11.5 ein Licht, zum Beispiel „Screen“ von Kiosk Satellite.
- **Modul 4** zeigt quer die Geräte-Wand mit sechs großen Kacheln (Aufbau „Wie bisher“; im neuen Aufbau bis zu acht je Seite).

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
- **Module**, **Darstellung**, **Dieses Gerät**, **Addons**, **Erweiterungen** (Store, Labs) und **System** (Sichern & Wiederherstellen, Änderungsverlauf, Diagnose, Versionen).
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

---

## Labs

Labs sind neue Funktionen, die schon arbeiten, aber noch nicht überall erprobt sind. Sie sind **ab Werk aus** und lassen sich einzeln einschalten (Kolben-Symbol im Kopf oder Tab „Labs“). **Nur Anzeige** (grün) zeigt etwas an, **Schaltet Geräte** (orange) greift ein und fragt vorher nach.

| Lab | Modul | Art | Was es macht |
|---|---|---|---|
| Bester Lüftungszeitpunkt | 1 | Anzeige | Ob Lüften jetzt lohnt (Feuchte innen und außen) |
| Autarkie-Prognose | 3 | Anzeige | Wie viel des Tagesverbrauchs heute aus Solar kommt |
| Spartipp der Woche | 3 | Anzeige | Gerät mit dem größten Netzbezug und die beste Sonnenzeit |
| Wäsche-Wetter | 9 | Anzeige | Ob Wäsche draußen trocknet |
| Lernfaktor für die Prognose | 16 | Anzeige | Gelernte Abweichung und korrigierte Prognose |
| Start-Bubbles | Start | Anzeige | Bis zu acht runde Kurzinfos auf der Startseite |
| Smart Vorheizen | 1 | Schaltet | Startet den Heizplan früher, wenn der Raum zu kalt ist |
| Duschzeiten lernen | 2 | Schaltet | Heizt vor den typischen Duschzeiten vor |
| Legionellenschutz nach Sonne | 2 | Schaltet | Legt den Schutz auf sonnige Tage |

---

## Versionen und Updates

Die Integration folgt dem Schema **Jahr.Monat.Release**:

| Version | Bedeutung |
|---|---|
| `2026.11.1` | Erstes Update im November 2026 |
| `2026.11.2` | Zweites Update im November 2026 |
| `2026.11.3` | Drittes Update im November 2026 |
| `2026.11.3.1` | Zwischenversion zu `2026.11.3` (eine vierte Stelle bedeutet: Korrekturen und kleinere Ergänzungen) |
| `2026.11.4` | Viertes Update im November 2026 |
| `2026.11.4.1` | Korrektur zu `2026.11.4` (Modul 0 am Handy, Modul 8 Kilometer) |
| `2026.11.4.2` | Korrektur zu `2026.11.4.1` (Elektroheizer speichern) |
| `2026.11.4.3b1` | **Testversion** für `2026.11.4.3` (Fehler-Statistik) |
| `2026.11.5` | Fünftes Update im November 2026 (Tablet-Modus, Haus & Grundriss, Zusatzheizung bei Frost) |
| `2026.12.1` | Erstes Update im Dezember 2026 (Modul 19 Hausfluss neu, Speicherkosten, Müllabfuhr); mit jedem Monat beginnt der Zähler wieder bei 1 |
| `2026.12.1b1` | **Testversion** (Beta) für das kommende Update `2026.12.1` |

Testversionen tragen die Nummer des Updates, das sie vorbereiten: `2026.11.4b1` < `2026.11.4b59` < `2026.11.4`.

### Stabil oder Beta

- **Stabil** (Standard): Der Marketplace (bis Home Assistant 2026.10: HACS) bietet nur geprüfte Updates an. Updates erscheinen unter **Einstellungen → Updates**.
- **Beta:** Im **Marketplace** bei **Strom & Wärme** eine andere Version wählen und die Testversion installieren (dafür verbindet sich der Marketplace einmal mit GitHub). Bis Home Assistant 2026.10 in HACS: über die drei Punkte **Neu herunterladen**, **Beta-Versionen anzeigen** einschalten. Zurück zu Stabil geht es auf demselben Weg.
- **Beta-Freigabe ab 2026.11.2:** Testversionen sind mit **Sponsor Max sofort** und als **Sponsor 3 Tage nach Erscheinen** nutzbar. Vorher zeigt das Panel einer Testversion nur den Weg zurück zur letzten stabilen Version, mit Countdown für Sponsoren. Heizung, Fenster und alle Regeln laufen im Hintergrund weiter. **Stabile Versionen sind für alle frei.**

### Update einspielen

Im Marketplace (bis Home Assistant 2026.10: HACS) aktualisieren, Home Assistant neu starten und die Seite neu laden (Strg+F5, in der App nach unten ziehen). Deine Einstellungen bleiben erhalten.

> **Update auf 2026.12.1:** Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen und neu öffnen). Deine Einstellungen bleiben erhalten. Modul 19 behält das bisherige Bild, die Neue Ansicht schaltest du selbst ein. Speicherkosten in Modul 4 werden nicht ungefragt umgestellt.

> **Update auf 2026.11.5:** Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen und neu öffnen). Deine Einstellungen bleiben erhalten. Die Hintergrundbilder deines Grundrisses werden beim ersten Start automatisch in Dateien übernommen. Die vier Haus-&-Grundriss-Addons für Sponsor Max werden bei Bestandsnutzern einmal automatisch installiert.

> **Update auf 2026.11.4:** Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen und neu öffnen). Bestehende Elektroheizer werden beim ersten Start automatisch in die neue Geräteliste übernommen, deine Raum-Einstellungen bleiben unverändert. Der Grundriss aus Modul 11 ist schon seit den Testversionen in Modul 0 umgezogen; Modul 11 und Modul 18 lesen ihn von dort. Das Weihnachts-Theme startet von selbst am 1. Dezember.

> **Update auf 2026.11.3:** Nach dem Update Home Assistant neu starten und die Seite neu laden (in der App die App ganz schließen und neu öffnen). Das neue Haus-Energiebuch beginnt beim Update zu zählen, Auswertungen daraus füllen sich mit der Zeit. Wer die neue Optik nicht möchte, stellt in den Modulen unter **Anpassen → Aussehen** auf „wie bisher“.

> **Update auf 2026.11.2:** Modul 4 merkt sich ab dieser Version Laufzeiten, Kurven, Standby und die Jahreszähler. „noch ~ Min.“ erscheint je Gerät nach drei neuen Läufen, Standby nach einigen Stunden. Dein Jahr wird aus den gespeicherten Läufen vorbelegt. Wer die alte Optik möchte: **Einstellungen → Modul 4 → Darstellung → Karten wie bisher** und **Einstellungen → Modul 19 → Alte Symbole behalten**.

---

## Versions-Statistik und Datenschutz

Seit `2026.11.4` fragt die Integration einmalig, ob sie **anonym mitteilen darf, welche Version du nutzt und welche Module eingeschaltet sind**. Das hilft, Updates besser zu planen (zum Beispiel, wie schnell neue Versionen ankommen und wann alte Versionen nicht mehr gebraucht werden) und zu sehen, welche Module wirklich genutzt werden. Die Teilnahme ist **freiwillig**. Ohne dein „Ja“ wird nichts gesendet.

**Was gesendet wird** (höchstens 1× pro Tag):

```json
{ "schema": 4, "id": "7f3c1e9a-4b2d-4c5e-9a1f-2d8b6e0c3a41", "version": "2026.11.4", "channel": "stable", "modules": ["ww", "en", "gs"], "ha": "2026.11", "tier": "none" }
```

- `id`: eine zufällige Kennung, die erst bei „Ja“ erzeugt wird. Sie hat keinen Bezug zu dir, deinem Home Assistant oder deinem GitHub-Konto.
- `version` und `channel`: die installierte Versionsnummer und ob es eine stabile oder eine Testversion (Beta) ist.
- `modules`: welche Module eingeschaltet sind, nur als Kurzzeichen (z. B. `ww` = Modul 2 Warmwasser). Nur diese festen Kurzzeichen werden angenommen, eigene Erweiterungen und alles andere nie.
- `ha` (ab 2026.11.5): die Home-Assistant-Version ohne Patch-Stufe, z. B. `2026.11`. Damit lässt sich entscheiden, ab wann alte Home-Assistant-Versionen nicht mehr unterstützt werden müssen.
- `tier` (ab 2026.12.1.9): die Sponsor-Stufe – nur eines der drei Wörter `none`, `sponsor` oder `max`. Kein Name, kein Schlüssel, kein GitHub-Konto. Damit kann der Entwickler **die Anzahl** der Sponsoren und Sponsor-Max-Installationen sehen, sonst nichts. Tagesschlüssel aus dem Adventskalender und der Entwickler-Zugang zählen nicht mit.

**Fehlerberichte** (eigene Zustimmung, eigene Kennung, Einstellungen → System → Fehlerprotokoll): Ab 2026.11.5 geht einmal am Tag ein Bericht raus – auch ohne neue Fehler als `"errors": []` („0 Fehler“), damit sich eine Fehlerquote je Version berechnen lässt. Er enthält zusätzlich die Kurzzeichen der aktiven Module (`"mods": ["gr", "ev"]`) für „Fehler je Modul“. Sonst bleibt alles wie bisher: bereinigte Programmfehler, keine Namen, Entitäten, Werte oder IP-Adressen.

Ab 2026.11.5 enthält der Bericht außerdem die Fehler-IDs schon gesendeter Fehler (`"known"`). Der Server antwortet nur mit dem Status dieser eigenen Fehler (offen, in Arbeit, behoben in …), damit das Fehlerprotokoll „Behoben in … – Update installieren“ anzeigen kann. Weggelassene Fehler werden nie abgefragt.

Ab 2026.11.5 kennt die Oberfläche ihre eigene Version. Läuft nach einem Update noch eine alte, nicht neu geladene Seite (zum Beispiel auf einem Wandtablet), kommen deren Fehler nicht ins Fehlerprotokoll und werden nicht gesendet. Die Seite zeigt stattdessen „Update installiert – Neu laden“, im Tablet-Modus lädt sie einmal von selbst neu.

Ab 2026.11.5 enthält ein Fehler außerdem bis zu drei Stellen im Code von Strom & Wärme (`"chain"`, z. B. `gr_ent.py:171 _sync`) und – bei Fehlern der Oberfläche – die Geräteart (`"dev"`: Handy, Tablet, Computer oder App). Keine Pfade außerhalb der Integration, keine Gerätenamen oder Modelle.

Ab 2026.12.1 kann man zusätzlich das **Tagesprotokoll** erlauben (eigene Frage, nur mit eingeschalteten Fehlerberichten). Dann geht höchstens einmal am Tag, nachts zwischen 2 und 4 Uhr, eine Datei mit allen Fehlern der letzten 24 Stunden an den Server: je Fehler Uhrzeit, Modul, bereinigte Meldung, bis zu drei Stellen im Code und bis zu drei Warnungen von Strom & Wärme direkt davor (`"entries"`, Schema 1). Ohne Fehler wird nichts gesendet, „Weglassen“ gilt auch hier. Auf dem Server liegt je Kennung nur eine Datei (die neue ersetzt die alte), nach 30 Tagen wird sie gelöscht; „Tagesprotokoll ansehen“ zeigt die Datei vor dem Senden, „Datei auf dem Server löschen“ entfernt sie sofort.

**Was nie gesendet wird:** Name, E-Mail, Standort, Räume, Geräte, Sensor- und Verbrauchswerte, Anwesenheit, die Instanz-ID von Home Assistant und Zugangsdaten. Die IP-Adresse wird auf dem Server weder gespeichert noch protokolliert.

**Wohin:** an einen Statistik-Dienst des Entwicklers, der auf Cloudflare läuft (ein kleiner Worker mit Datenbank), nicht bei einem Analyse-Dienst. Gespeichert werden Kennung, Version, Kanal, die Modul-Kurzzeichen, die Home-Assistant-Version (ohne Patch-Stufe) sowie erster und letzter Tag der Meldung, keine IP-Adressen. Cloudflare sieht als Betreiber technisch die Verbindungsdaten, wertet sie aber nicht für diese Statistik aus. Kennungen, die 180 Tage nicht gemeldet haben, werden automatisch gelöscht. Die Auswertung sieht nur der Entwickler (Anmeldung per E-Mail-Code).

**Deine Rechte und Kontrolle:** Unter **Einstellungen → System → Versions-Statistik** kannst du jederzeit ausschalten, die genaue Meldung ansehen, die Kennung erneuern und **deine Daten auf dem Server löschen**. Beim Ausschalten wird der Server gebeten, die Kennung zu vergessen. Fragen oder Löschwünsche: support@stromwaerme.dev. Die Zahlen sind Untergrenzen (nur Teilnehmende zählen) und zeigen Trends, keine absolute Nutzerzahl.

Der Dienst ist offen: `statistik-worker/` (Cloudflare Worker, Anleitung in `docs/Anleitung_Statistik-Cloudflare-Worker.pdf`) und alternativ `statistik-server/` (eigener Container, z. B. Proxmox).

---

## Umfragen und Datenschutz

Ab `2026.11.5` kann der Entwickler kurze **Umfragen** stellen, zum Beispiel welches Modul als Nächstes ausgebaut werden soll. Mitmachen ist **freiwillig**. Eine neue Umfrage erscheint für Administratoren einmal als Fenster (nie im Tablet-Modus), als Karte auf der Startseite und unter **Einstellungen → System → Umfragen**. Nach „Später“ kommt das Fenster höchstens noch einmal nach 3 Tagen, eine neue Umfrage frühestens nach einer Woche.

**Abruf:** Etwa 1× pro Tag holt die Integration die Liste der Umfragen von `stats.stromwaerme.dev`. Dabei wird **nichts** über deine Installation mitgeschickt – keine Kennung, keine Version, keine Module. Alle bekommen dieselbe Liste, und ob eine Umfrage zu deinem Kanal oder deinen Modulen passt, entscheidet dein Home Assistant selbst. Wie bei jeder Verbindung sieht der Server technisch die IP-Adresse; sie wird nicht gespeichert. Mit **„Umfragen laden“ → Aus** wird nichts mehr abgerufen.

**Antworten** werden erst gesendet, wenn du auf „Absenden“ tippst:

```json
{ "schema": 1, "survey": "3f9a1c0b7d2e", "rev": 1, "rid": "5b1e9c2a-8f4d-4a7b-9c1e-2d6f0a8b3c45", "version": "2026.11.5", "channel": "stable", "answers": { "q1": 0, "q2": 4, "q3": "Mehr Anleitungen" } }
```

- `rid`: ein Zufallscode **nur für diese eine Umfrage**. Er ist nicht die Kennung der Versions-Statistik und verbindet deine Antworten verschiedener Umfragen nicht miteinander. Mit ihm kannst du genau deine Antwort ändern oder löschen.
- `answers`: nur das, was du ausgewählt oder geschrieben hast. Freitext ist freiwillig (höchstens 500 Zeichen) – bitte keine Namen oder Adressen hineinschreiben.
- Nicht gesendet: Name, Standort, Räume, Geräte, Messwerte. Die IP-Adresse wird nicht gespeichert.

**Ändern und löschen:** Bis zum Ende der Umfrage kannst du deine Antwort ändern oder zurückziehen. **„Meine Antworten auf dem Server löschen“** entfernt jederzeit alle Antworten dieser Installation. Antworten werden spätestens 12 Monate nach Ende der Umfrage automatisch gelöscht. Ein Zwischenstand (nur Zahlen, nie Freitexte) wird nur gezeigt, wenn der Entwickler ihn freigibt, und erst ab 10 Antworten.

## Wichtige Hinweise

- Die Integration schaltet **Thermostate, Elektroheizer, Heizstäbe, Pumpen, Luftentfeuchter und auf Wunsch die Wallbox**. Prüfe nach der Einrichtung, ob alles wie gewünscht reagiert. Die Nutzung erfolgt auf eigene Verantwortung.
- Die Zusatzheizung bei Frost schaltet einen Elektroheizer auch ohne Aufsicht ein. Nutze nur ein Gerät, das der Hersteller dafür freigibt, ohne Verlängerungskabel, und stelle an der Steckdose zusätzlich ein automatisches Aus ein.
- Die Warmwasser-Regelung ersetzt keinen Verbrühschutz und keine Sicherheitseinrichtung deiner Anlage.
- Module in den Stufen In Entwicklung, Beta und Vorabversion, Labs und Testversionen können sich ändern.
- Energie- und Kostenwerte, Ersparnis, Prognosen und Rechner sind **Schätzungen**.
- Der Bericht, der Energie-Coach und der Rechner brauchen Verlaufsdaten im Recorder bzw. die Langzeitstatistik.

## Häufige Fragen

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
Nur an die Dienste, die du selbst einrichtest (Wetter, Strompreis, Tibber). Für den Update-Hinweis, die Abstimmung und die Sponsor-Sperrliste fragt die Integration GitHub. Ist eine Testversion installiert und GitHub nicht erreichbar, holt sie die Uhrzeit vom Versionsdienst von Home Assistant (version.home-assistant.io).

**Wo melde ich Fehler und Wünsche?**
Als [Issue auf GitHub](https://github.com/Maddog3010/ha-fenster-heizung/issues), am besten mit Version und dem Ausschnitt aus der Gerätediagnose („Kopieren“).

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
| Haus-Autopilot, Heizplan-Assistent | | ✓ |
| Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras (ab 2026.11.4.4b4) | | ✓ |
| Haus & Grundriss: Belegung, Zeitreise, WLAN, Leitungen, Pakete, Fahrzeuge (ab 2026.11.5) | | ✓ |
| Beta-Versionen (ab 2026.11.2) | 3 Tage nach Erscheinen | sofort |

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
- **Haus-Autopilot I:** plant alle 15 Minuten die nächsten 24 Stunden für Geräte, Auto und Warmwasser. Stufen „Aus“, „Nur Vorschläge“ und „Mit Bestätigung“ (Ja/Nein in der Lounge oder am Handy), **Not-Aus** nimmt alles zurück. Fenster offen, Abwesend und Urlaub haben Vorrang.
- **Wächter:** vergleicht jedes Gerät mit den letzten 4 gleichen Wochentagen, die PV mit der Prognose, meldet einen stillen Wechselrichter und nachts offene Fenster.
- **Heizplan-Assistent:** Vorschläge zum früheren Absenken oder Aufheizen aus der gelernten Aufheizzeit, mit „Übernehmen“ und „Rückgängig“.
- **Was wäre, wenn …:** größerer Akku oder mehr PV mit den Stundenwerten der letzten 12 Monate durchgerechnet, immer als Schätzung.
- **Morgen-Briefing** aufs Handy, **Jahres-Poster** zum Drucken und der **Beta-Kanal** mit Testversionen sofort.
- **Wohnklima-Zeugnis** (ab 2026.11.4.4b4): Schulnoten 1–6 je Raum und fürs Haus – Temperatur, Luftfeuchte, Lüften und Schimmelrisiko (zählt doppelt). Wochenzeugnis montags, Monatszeugnis am 1., mit Tipp zum schlechtesten Fach, im Morgen-Briefing und im Monatsbericht. Sensoren `sensor.sw_wohnklima_note_…`, `binary_sensor.sw_schimmelrisiko_…`, Ereignis `fenster_heizung_wohnklima_zeugnis`.
- **Heizkosten je Raum** (ab 2026.11.4.4b4): Euro je Raum für Heute, Woche, Monat und Heizsaison. Elektroheizer mit Energiezähler gemessen, sonst wie Thermostate geschätzt (Heizlast × Ventilöffnung); mit Gesamtzähler ergibt die Summe genau den Zähler. Dazu die Kosten für Heizen bei offenem Fenster und „1 °C weniger spart …“. Räume ohne Thermostat und Heizer (Messräume) erscheinen nicht.
- **Wand-Tablet-Extras** (ab 2026.11.4.4b4): Ruhe-Anzeige mit Uhr und Räumen (eigener Raum zuerst), Nachtdimmung mit roter oder Teal-Uhr, Schlafen, Einbrennschutz, bis zu 4 Schnellaktionen, Alarm aus Modul 11 als Vollbild mit Ton am Tablet. Echte Helligkeit über Fully Kiosk, Ladesteckdose hält den Akku bei 30–80 %. Je Tablet `binary_sensor.sw_tablet_…_wach`, `sensor.sw_tablet_…_zustand` und `button.sw_tablet_…_wecken` (z. B. für die Türklingel).

<p align="center"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/vorschau_max_autopilot.png" width="760" alt="Haus-Autopilot und Wächter"></p>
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

<p align="center"><a href="https://youtube.com/@strom_und_waerme"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/youtube_banner.png" width="66%" alt="YouTube-Kanal Strom &amp; Wärme: Erklärvideos, Neuheiten und Shorts – @strom_und_waerme"></a> <a href="https://github.com/sponsors/Maddog3010"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/sponsor_kachel.png" width="32%" alt="Sponsor werden über GitHub Sponsors – github.com/sponsors/Maddog3010"></a></p>

---

## Für Entwickler

- Die technische Kennung bleibt `fenster_heizung`, nur der Anzeigename ist „Strom & Wärme“.
- `panel.js` wird aus `frontend-src/parts` gebaut: `python3 frontend-src/build.py` (mit `--check` nur prüfen). Dabei entsteht `02b-releases.js` aus `CHANGELOG.md`.
- **Neue Version veröffentlichen:** Eintrag `## [2026.12.1] - JJJJ-MM-TT` in `CHANGELOG.md`, `version` in `manifest.json` setzen, `build.py` ausführen, auf GitHub ein Release mit demselben Tag ohne `v` anlegen (Testversion: **Set as a pre-release**).
- **Branches:** `main` = stabile Version (nur Hotfixes 2026.12.1.x, Release ohne pre-release, Ziel `main`). `beta` = nächste Version (2026.12.2b1, b2 …, Release mit **Set as a pre-release**, Ziel `beta`). Hotfix: Branch von `main` → Pull Request nach `main` → Release → danach `main` in `beta` übernehmen (bei Konflikten: `manifest.json` die Beta-Version behalten, `CHANGELOG.md` beide Einträge, dann `build.py`). Nie von `beta` nach `main` für einen Hotfix. Ist die Version fertig: `beta` per Pull Request nach `main`, Version ohne `b`.
- **Modulversionen** stehen in `MV` in `02-konstanten.js` (`v`, Build `b`, Datum, Paket, Änderungsliste). Neue Funktion: Version +0.1, Build 1. Fehlerbehebung: Build +1.
- Schreibende WebSocket-Befehle sind Administratoren vorbehalten. WebSocket-Felder heißen nie `id` (`dev`, `entry`, `ref` stattdessen).
- **Sponsor Max:** `coach.py` (Energie-Coach, Monatsbericht), `waechter.py` (Wächter, Woche voraus), `autopilot.py` (Haus-Autopilot, Heizplan-Assistent), `mx_extras.py`/`mx_logic.py`/`mx_ent.py` (Wohnklima-Zeugnis, Heizkosten je Raum, Wand-Tablet-Extras), im Dashboard `12k-sponsor-s3.js`, `12o-max.js` und `12f2-mqx.js`.
- **Modul 4:** `geraete.py` (Läufe mit Kurve, Standby, Jahreszähler, PV je Stunde), `geraete_calc.py` (bestes Startfenster, Preis-Gleichstand), im Dashboard `11-modul4-geraetestrom-elektroauto.js`, `11b-geraete-seite.js`, `11c-geraete-szene.js`, Grafik-Bibliothek `05d-grafik.js`.
- **Addons (API 1):** `addon_manager.py`, `addon_api.py`, `addon_repo.py` (Katalog aus `Maddog3010/strom-waerme-addons`, Ed25519-signiert, SHA-256 je ZIP).

---
<p align="center"><a href="https://github.com/sponsors/Maddog3010"><img src="https://raw.githubusercontent.com/Maddog3010/ha-fenster-heizung/main/docs/sponsor_banner.png" alt="Sponsor werden" width="70%"></a></p>
<p align="center"><sub>Made with ❤ by <b>MADDOG3010</b> · „Strom &amp; Wärme“ ist ein privates Projekt und steht in keiner Verbindung zu Home Assistant oder Nabu Casa.</sub></p>
