"""Kern von Strom & Wärme (Neuaufbau, Phase P1).

Hier entstehen die Dienste, die alle Module gemeinsam nutzen. Sie laufen zunächst *neben* dem bisherigen Code und lesen dessen Daten
(zum Beispiel die Modul-Liste aus Modul 2). Module ziehen einzeln um; bis dahin ändert sich für Nutzer nichts.

  module_logic.py   Modul-Katalog (Kurzzeichen, Nummer, Name, Stufe) und Ein/Aus-Abfrage – rein, ohne Home Assistant
  stufen_logic.py   Kanäle (stabil, beta, next) und Stufen (frei, sponsor, max) – rein, ohne Home Assistant
  speicher_logic.py Speicher-Katalog (sicher, einfach, geheim) und Migration – rein, ohne Home Assistant
  faehigkeiten_logic.py  Register: Module bieten Fähigkeiten an („preis.aktuell“) und fragen sie ab – rein, ohne Home Assistant
  einstellungen_logic.py Einstellungs-Katalog (welche Module den gemeinsamen Speicherweg nutzen), Konflikt-Prüfung – rein, ohne Home Assistant
  dienst.py         der Home-Assistant-Teil: ein Dienst „kern“ in hass.data (Module an/aus, Stufen, Register), den Module abfragen
"""
