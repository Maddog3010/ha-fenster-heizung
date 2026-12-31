"""Katalog der Erfolge (Lounge 2.0, Stufe L4). Erzeugt aus dem Konzept; Stufen-Punkte: 10 / 25 / 50 / 100, einzelne Erfolge je nach Wert.

id bleibt stabil (auch bei Umbenennung). metrik = Name der Messgröße (None: wird noch nicht gemessen), schwellen = Werte für Stufe 1–4 (oder [1]).
"""
from __future__ import annotations

KATEGORIEN = [["Treue & Sponsoring", "#f472b6"], ["Sonne & Speicher", "#fbbf24"], ["Heizen & Raumluft", "#fb923c"], ["Geräte & Strompreis", "#2dd4bf"], ["Auto & Laden", "#22d3ee"], ["Haus & Sicherheit", "#94a3b8"], ["Mitmachen", "#a78bfa"], ["Entdecker", "#38bdf8"], ["Jahreszeiten & Feiertage", "#e879f9"]]

PUNKTE = {"b": 10, "s": 25, "g": 50, "p": 100, "x": 50}
STUFEN_PUNKTE = (10, 25, 50, 100)

ERFOLGE = [
{
"id": "willkommen",
"kat": 0,
"name": "Willkommen",
"icon": "heartGem",
"text": "Sponsoring gestartet",
"art": "normal",
"stufen": None,
"tier": "b",
"metrik": "sponsor_aktiv",
"schwellen": [
1
]
},
{
"id": "treue",
"kat": 0,
"name": "Treue",
"icon": "hourglass",
"text": "Zeit als Sponsor",
"art": "normal",
"stufen": [
"3 Monate",
"1 Jahr",
"2 Jahre",
"3 Jahre"
],
"tier": None,
"metrik": "sponsor_tage",
"schwellen": [
90,
365,
730,
1095
]
},
{
"id": "frueh_dabei",
"kat": 0,
"name": "Früh dabei",
"icon": "lounge",
"text": "Sponsor im ersten Jahr der Lounge 2.0",
"art": "normal",
"stufen": None,
"tier": "g",
"metrik": None,
"schwellen": None
},
{
"id": "gruender_kreis",
"kat": 0,
"name": "Gründer-Kreis",
"icon": "crown",
"text": "unter den ersten 50 Sponsoren",
"art": "normal",
"stufen": None,
"tier": "p",
"metrik": None,
"schwellen": None
},
{
"id": "puenktlich_verlaengert",
"kat": 0,
"name": "Pünktlich verlängert",
"icon": "key",
"text": "vor Ablauf verlängert",
"art": "normal",
"stufen": [
"1×",
"3×",
"5×",
"10×"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "max_mitglied",
"kat": 0,
"name": "Max-Mitglied",
"icon": "crown",
"text": "Sponsor Max",
"art": "max",
"stufen": None,
"tier": "x",
"metrik": "max",
"schwellen": [
1
]
},
{
"id": "verbunden",
"kat": 0,
"name": "Verbunden",
"icon": "link",
"text": "mit GitHub angemeldet",
"art": "normal",
"stufen": None,
"tier": "b",
"metrik": "github",
"schwellen": [
1
]
},
{
"id": "stammgast",
"kat": 0,
"name": "Stammgast",
"icon": "lounge",
"text": "Tage mit Besuch in der Lounge",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"365"
],
"tier": None,
"metrik": "besuchstage",
"schwellen": [
10,
50,
150,
365
]
},
{
"id": "zum_jahrestag",
"kat": 0,
"name": "Zum Jahrestag",
"icon": "star",
"text": "am Jahrestag des Sponsorings in der Lounge",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": "s_jahrestag",
"schwellen": [
1
]
},
{
"id": "wieder_da",
"kat": 0,
"name": "Wieder da",
"icon": "heartGem",
"text": "nach einer Pause wieder Sponsor",
"art": "normal",
"stufen": None,
"tier": "b",
"metrik": None,
"schwellen": None
},
{
"id": "gut_informiert",
"kat": 0,
"name": "Gut informiert",
"icon": "hourglass",
"text": "Ablauf-Erinnerung geöffnet und verlängert",
"art": "normal",
"stufen": None,
"tier": "b",
"metrik": None,
"schwellen": None
},
{
"id": "aufgestiegen",
"kat": 0,
"name": "Aufgestiegen",
"icon": "trophy",
"text": "Rang erreicht",
"art": "normal",
"stufen": [
"Flamme",
"Sonne",
"Polarstern",
"Supernova"
],
"tier": None,
"metrik": "rang",
"schwellen": [
2,
3,
4,
5
]
},
{
"id": "sonnenernte",
"kat": 1,
"name": "Sonnenernte",
"icon": "pvRoof",
"text": "PV-Ertrag gesamt",
"art": "normal",
"stufen": [
"1.000 kWh",
"5.000 kWh",
"15.000 kWh",
"50.000 kWh"
],
"tier": None,
"metrik": "pv_kwh",
"schwellen": [
1000,
5000,
15000,
50000
]
},
{
"id": "selbst_verbraucht",
"kat": 1,
"name": "Selbst verbraucht",
"icon": "house",
"text": "Solarstrom selbst genutzt",
"art": "normal",
"stufen": [
"500 kWh",
"2.500 kWh",
"10.000 kWh",
"25.000 kWh"
],
"tier": None,
"metrik": "selbst_kwh",
"schwellen": [
500,
2500,
10000,
25000
]
},
{
"id": "autarker_tag",
"kat": 1,
"name": "Autarker Tag",
"icon": "sun",
"text": "Tage mit ≥ 90 % Autarkie",
"art": "normal",
"stufen": [
"1",
"10",
"50",
"150"
],
"tier": None,
"metrik": "autark90_tage",
"schwellen": [
1,
10,
50,
150
]
},
{
"id": "sonnenwoche",
"kat": 1,
"name": "Sonnenwoche",
"icon": "forecast",
"text": "7 Tage am Stück ≥ 70 % Autarkie",
"art": "normal",
"stufen": [
"1×",
"4×",
"12×",
"26×"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "akku_ass",
"kat": 1,
"name": "Akku-Ass",
"icon": "battery",
"text": "volle Ladezyklen",
"art": "normal",
"stufen": [
"50",
"150",
"400",
"1.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "netzfreie_nacht",
"kat": 1,
"name": "Netzfreie Nacht",
"icon": "grid",
"text": "22–6 Uhr ohne Netzbezug",
"art": "normal",
"stufen": [
"1",
"10",
"50",
"100"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "rekordtag",
"kat": 1,
"name": "Rekordtag",
"icon": "sun",
"text": "neuer PV-Tagesrekord",
"art": "normal",
"stufen": [
"1",
"5",
"10",
"25"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "einspeise_profi",
"kat": 1,
"name": "Einspeise-Profi",
"icon": "grid",
"text": "ins Netz eingespeist",
"art": "normal",
"stufen": [
"1.000 kWh",
"5.000 kWh",
"20.000 kWh",
"50.000 kWh"
],
"tier": None,
"metrik": "exp_kwh",
"schwellen": [
1000,
5000,
20000,
50000
]
},
{
"id": "sonnenstunden",
"kat": 1,
"name": "Sonnenstunden",
"icon": "sun",
"text": "Stunden mit mehr als 1 kW PV-Leistung",
"art": "normal",
"stufen": [
"100 h",
"500 h",
"1.500 h",
"4.000 h"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "ueberschuss_genutzt",
"kat": 1,
"name": "Überschuss genutzt",
"icon": "sun",
"text": "Überschuss sinnvoll verwendet (Modul 2/20)",
"art": "normal",
"stufen": [
"100 kWh",
"500 kWh",
"2.000 kWh",
"8.000 kWh"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "eigenverbrauchs_monate",
"kat": 1,
"name": "Eigenverbrauchs-Monate",
"icon": "house",
"text": "Monate mit mehr als 50 % Eigenverbrauch",
"art": "normal",
"stufen": [
"1",
"3",
"6",
"12"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "akku_sparer",
"kat": 1,
"name": "Akku-Sparer",
"icon": "battery",
"text": "Nächte, in denen der Speicher bis 6 Uhr reichte",
"art": "normal",
"stufen": [
"5",
"25",
"100",
"250"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "wolkenjaeger",
"kat": 1,
"name": "Wolkenjäger",
"icon": "forecast",
"text": "Tage, an denen die PV-Prognose auf ±10 % stimmte",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "spitzenleistung",
"kat": 1,
"name": "Spitzenleistung",
"icon": "pvRoof",
"text": "höchste PV-Leistung",
"art": "normal",
"stufen": [
"3 kW",
"6 kW",
"9 kW",
"12 kW"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "co2_sparer",
"kat": 1,
"name": "CO₂-Sparer",
"icon": "eco",
"text": "vermiedenes CO₂ durch Eigenstrom",
"art": "normal",
"stufen": [
"100 kg",
"500 kg",
"2 t",
"5 t"
],
"tier": None,
"metrik": "co2_kg",
"schwellen": [
100,
500,
2000,
5000
]
},
{
"id": "speicher_veteran",
"kat": 1,
"name": "Speicher-Veteran",
"icon": "battery",
"text": "Betriebstage des Speichers",
"art": "normal",
"stufen": [
"100",
"365",
"730",
"1.500"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "lueft_profi",
"kat": 2,
"name": "Lüft-Profi",
"icon": "windowOpen",
"text": "Heizpausen beim Lüften",
"art": "normal",
"stufen": [
"50",
"250",
"1.000",
"5.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "heizenergie_gespart",
"kat": 2,
"name": "Heizenergie gespart",
"icon": "eco",
"text": "gespart durch Modul 1",
"art": "normal",
"stufen": [
"50 m³",
"250 m³",
"1.000 m³",
"2.500 m³"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "gutes_raumklima",
"kat": 2,
"name": "Gutes Raumklima",
"icon": "humidity",
"text": "Tage, alle Räume im grünen Bereich",
"art": "normal",
"stufen": [
"7",
"30",
"90",
"365"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "heizplan_komplett",
"kat": 2,
"name": "Heizplan komplett",
"icon": "schedule",
"text": "jeder Raum mit Heizplan",
"art": "normal",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "frost_abgewehrt",
"kat": 2,
"name": "Frost abgewehrt",
"icon": "frost",
"text": "Frostschutz hat eingegriffen",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "sonnendusche",
"kat": 2,
"name": "Sonnendusche",
"icon": "boiler",
"text": "Warmwasser mit Solarstrom (Modul 2)",
"art": "normal",
"stufen": [
"100 kWh",
"500 kWh",
"2.000 kWh",
"5.000 kWh"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "sehr_gut",
"kat": 2,
"name": "Sehr gut!",
"icon": "thermo",
"text": "Wohnklima-Zeugnis Note 1 (Wochen)",
"art": "max",
"stufen": [
"1",
"4",
"12",
"26"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "nachtabsenkung",
"kat": 2,
"name": "Nachtabsenkung",
"icon": "schedule",
"text": "Nächte mit Absenkung nach Heizplan",
"art": "normal",
"stufen": [
"30",
"100",
"250",
"500"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "fenster_waechter",
"kat": 2,
"name": "Fenster-Wächter",
"icon": "windowOpen",
"text": "Offen-Hinweise beachtet",
"art": "normal",
"stufen": [
"10",
"50",
"200",
"600"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "schimmelfrei",
"kat": 2,
"name": "Schimmelfrei",
"icon": "humidity",
"text": "Tage ohne Schimmelrisiko (Taupunkt)",
"art": "normal",
"stufen": [
"30",
"90",
"180",
"365"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "heizkurve_gezaehmt",
"kat": 2,
"name": "Heizkurve gezähmt",
"icon": "thermo",
"text": "Heizkurven-Tipp umgesetzt",
"art": "normal",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "abwesend_aber_klug",
"kat": 2,
"name": "Abwesend, aber klug",
"icon": "house",
"text": "Tage mit Absenkung bei Abwesenheit",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "stoerungsfrei",
"kat": 2,
"name": "Störungsfrei",
"icon": "thermo",
"text": "Wochen ohne Heizungsstörung",
"art": "normal",
"stufen": [
"4",
"13",
"26",
"52"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "eiskalt_gemeistert",
"kat": 2,
"name": "Eiskalt gemeistert",
"icon": "frost",
"text": "Tag unter −10 °C ohne Komfortverlust",
"art": "normal",
"stufen": None,
"tier": "g",
"metrik": None,
"schwellen": None
},
{
"id": "legionellen_schutz",
"kat": 2,
"name": "Legionellen-Schutz",
"icon": "boiler",
"text": "Schutzläufe erfolgreich beendet",
"art": "normal",
"stufen": [
"5",
"25",
"75",
"150"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "waerme_sparer",
"kat": 2,
"name": "Wärme-Sparer",
"icon": "eco",
"text": "Heizenergie ggü. Vorjahr gesenkt",
"art": "normal",
"stufen": [
"3 %",
"7 %",
"12 %",
"20 %"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "sonnenwaesche",
"kat": 3,
"name": "Sonnenwäsche",
"icon": "washer",
"text": "Durchläufe überwiegend mit Solarstrom",
"art": "normal",
"stufen": [
"25",
"100",
"300",
"1.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "guenstige_stunde",
"kat": 3,
"name": "Günstige Stunde",
"icon": "price",
"text": "im günstigsten Fenster gestartet",
"art": "normal",
"stufen": [
"10",
"50",
"200",
"500"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "preisjaeger",
"kat": 3,
"name": "Preisjäger",
"icon": "euro",
"text": "Strom unter 10 ct genutzt",
"art": "normal",
"stufen": [
"50 kWh",
"250 kWh",
"1.000 kWh",
"5.000 kWh"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "grundlast_baendiger",
"kat": 3,
"name": "Grundlast-Bändiger",
"icon": "meter",
"text": "Grundlast ggü. Vorjahr gesenkt",
"art": "normal",
"stufen": [
"5 %",
"10 %",
"20 %",
"30 %"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "tipp_umgesetzt",
"kat": 3,
"name": "Tipp umgesetzt",
"icon": "coach",
"text": "Coach-Tipps angenommen",
"art": "normal",
"stufen": [
"5",
"25",
"100",
"250"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "tarif_fuchs",
"kat": 3,
"name": "Tarif-Fuchs",
"icon": "price",
"text": "Monate günstiger als Festpreis (Modul 14)",
"art": "normal",
"stufen": [
"1",
"3",
"6",
"12"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "standby_jaeger",
"kat": 3,
"name": "Standby-Jäger",
"icon": "meter",
"text": "Standby-Verbraucher gefunden",
"art": "normal",
"stufen": [
"1",
"3",
"6",
"10"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "spuel_sonne",
"kat": 3,
"name": "Spül-Sonne",
"icon": "washer",
"text": "Spülgänge mit Solarstrom",
"art": "normal",
"stufen": [
"25",
"100",
"300",
"1.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "trockner_timing",
"kat": 3,
"name": "Trockner-Timing",
"icon": "washer",
"text": "Trockner zur PV-Spitze gestartet",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "gratis_strom",
"kat": 3,
"name": "Gratis-Strom",
"icon": "price",
"text": "Stunden mit negativem Preis genutzt",
"art": "normal",
"stufen": [
"1",
"5",
"20",
"50"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "spar_monat",
"kat": 3,
"name": "Spar-Monat",
"icon": "euro",
"text": "Monate günstiger als der Vormonat",
"art": "normal",
"stufen": [
"1",
"3",
"6",
"12"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "lastspitzen_zaehmer",
"kat": 3,
"name": "Lastspitzen-Zähmer",
"icon": "meter",
"text": "Lastspitzen vermieden",
"art": "normal",
"stufen": [
"5",
"25",
"100",
"300"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "verbrauchs_detektiv",
"kat": 3,
"name": "Verbrauchs-Detektiv",
"icon": "coach",
"text": "auffälligen Verbraucher entdeckt",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "jahresvergleich",
"kat": 3,
"name": "Jahresvergleich",
"icon": "report",
"text": "Jahresverbrauch ggü. Vorjahr gesenkt",
"art": "normal",
"stufen": [
"2 %",
"5 %",
"10 %",
"15 %"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "tarif_wechsler",
"kat": 3,
"name": "Tarif-Wechsler",
"icon": "price",
"text": "Tarifvergleich genutzt",
"art": "normal",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "sonnen_kilometer",
"kat": 4,
"name": "Sonnen-Kilometer",
"icon": "car",
"text": "km aus Solarstrom",
"art": "normal",
"stufen": [
"1.000",
"5.000",
"20.000",
"50.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "punktlandung",
"kat": 4,
"name": "Punktlandung",
"icon": "wallbox",
"text": "Ladeziel pünktlich erreicht",
"art": "normal",
"stufen": [
"10",
"50",
"200",
"500"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "gruener_monat",
"kat": 4,
"name": "Grüner Monat",
"icon": "car",
"text": "Monat mit ≥ 80 % Solar-Ladung",
"art": "normal",
"stufen": [
"1",
"3",
"6",
"12"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "ladeplan_profi",
"kat": 4,
"name": "Ladeplan-Profi",
"icon": "price",
"text": "Planung nach Preis oder Sonne genutzt",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "vielfahrer",
"kat": 4,
"name": "Vielfahrer",
"icon": "car",
"text": "km im Fahrtenbuch erfasst",
"art": "normal",
"stufen": [
"1.000",
"10.000",
"25.000",
"50.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "heimlader",
"kat": 4,
"name": "Heimlader",
"icon": "wallbox",
"text": "Ladevorgänge zu Hause",
"art": "normal",
"stufen": [
"10",
"50",
"250",
"1.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "nachtlader",
"kat": 4,
"name": "Nachtlader",
"icon": "wallbox",
"text": "im günstigen Nachtfenster geladen",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "preissperre_treue",
"kat": 4,
"name": "Preissperre-Treue",
"icon": "price",
"text": "Ladungen durch Preissperre verschoben (Modul 8)",
"art": "normal",
"stufen": [
"1",
"10",
"50",
"150"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "akku_schoner",
"kat": 4,
"name": "Akku-Schoner",
"icon": "battery",
"text": "Ladegrenze eingehalten",
"art": "normal",
"stufen": [
"10",
"50",
"200",
"500"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "sonnen_wochenende",
"kat": 4,
"name": "Sonnen-Wochenende",
"icon": "car",
"text": "Wochenende komplett solar geladen",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "ueberschuss_tanker",
"kat": 4,
"name": "Überschuss-Tanker",
"icon": "car",
"text": "Überschuss ins Auto geladen",
"art": "normal",
"stufen": [
"100 kWh",
"500 kWh",
"2.000 kWh",
"8.000 kWh"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "architekt",
"kat": 5,
"name": "Architekt",
"icon": "houseGarage",
"text": "Alle Räume mit Etage und Fläche",
"art": "normal",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "melder_wart",
"kat": 5,
"name": "Melder-Wart",
"icon": "smoke",
"text": "Jahresprüfung aller Melder",
"art": "normal",
"stufen": [
"1 Jahr",
"2 Jahre",
"3 Jahre",
"5 Jahre"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "wartungs_held",
"kat": 5,
"name": "Wartungs-Held",
"icon": "wrench",
"text": "Wartungen pünktlich erledigt",
"art": "normal",
"stufen": [
"5",
"25",
"75",
"150"
],
"tier": None,
"metrik": "wartungen",
"schwellen": [
5,
25,
75,
150
]
},
{
"id": "keine_tonne_vergessen",
"kat": 5,
"name": "Keine Tonne vergessen",
"icon": "bin",
"text": "Wochen am Stück",
"art": "normal",
"stufen": [
"8",
"26",
"52",
"104"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "abfahrt_sicher",
"kat": 5,
"name": "Abfahrt sicher",
"icon": "shield",
"text": "Abfahrt-Prüfung ohne Befund",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "wetter_waechter",
"kat": 5,
"name": "Wetter-Wächter",
"icon": "weather",
"text": "Unwetter rechtzeitig gemeldet",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "giessprofi",
"kat": 5,
"name": "Gießprofi",
"icon": "garden",
"text": "Tage nach Wetter bewässert (Modul 10)",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "licht_aus",
"kat": 5,
"name": "Licht aus!",
"icon": "lamp",
"text": "Stunden Licht automatisch aus (Modul 18)",
"art": "normal",
"stufen": [
"50",
"250",
"1.000",
"5.000"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "wasserwaechter",
"kat": 5,
"name": "Wasserwächter",
"icon": "shield",
"text": "Leck-Alarm rechtzeitig reagiert",
"art": "normal",
"stufen": [
"1",
"2",
"3",
"5"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "haus_check",
"kat": 5,
"name": "Haus-Check",
"icon": "house",
"text": "Tage mit „alles in Ordnung“",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"365"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "regenfreund",
"kat": 5,
"name": "Regenfreund",
"icon": "garden",
"text": "Bewässerung wegen Regen ausgelassen",
"art": "normal",
"stufen": [
"10",
"50",
"150",
"400"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "sturm_sicher",
"kat": 5,
"name": "Sturm-Sicher",
"icon": "weather",
"text": "Markise/Rollläden bei Sturm gesichert",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "raumplaner",
"kat": 5,
"name": "Raumplaner",
"icon": "houseGarage",
"text": "Räume angelegt",
"art": "normal",
"stufen": [
"3",
"6",
"10",
"15"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "geraete_inventar",
"kat": 5,
"name": "Geräte-Inventar",
"icon": "modules",
"text": "Geräte in Modul 0 erfasst",
"art": "normal",
"stufen": [
"10",
"25",
"50",
"100"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "garantie_im_blick",
"kat": 5,
"name": "Garantie im Blick",
"icon": "wrench",
"text": "Garantie-Erinnerungen genutzt",
"art": "normal",
"stufen": [
"1",
"5",
"10",
"20"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "gelber_sack_profi",
"kat": 5,
"name": "Gelber-Sack-Profi",
"icon": "bin",
"text": "Abholungen pünktlich rausgestellt",
"art": "normal",
"stufen": [
"10",
"50",
"100",
"200"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "ideengeber",
"kat": 6,
"name": "Ideengeber",
"icon": "vote",
"text": "Ideen eingereicht → umgesetzt",
"art": "normal",
"stufen": [
"1 eingereicht",
"3 eingereicht",
"1 umgesetzt",
"3 umgesetzt"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "stimme_zaehlt",
"kat": 6,
"name": "Stimme zählt",
"icon": "vote",
"text": "Stimmen im Wunsch-Board",
"art": "normal",
"stufen": [
"5",
"25",
"75",
"150"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "umfrage_fan",
"kat": 6,
"name": "Umfrage-Fan",
"icon": "report",
"text": "Umfragen beantwortet",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "fehlerfinder",
"kat": 6,
"name": "Fehlerfinder",
"icon": "beta",
"text": "Fehler gemeldet und bestätigt",
"art": "normal",
"stufen": [
"1",
"3",
"10",
"25"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "beta_tester",
"kat": 6,
"name": "Beta-Tester",
"icon": "beta",
"text": "Beta-Versionen genutzt",
"art": "normal",
"stufen": [
"5",
"20",
"50",
"100"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "next_pionier",
"kat": 6,
"name": "Next-Pionier",
"icon": "crown",
"text": "next-Versionen genutzt",
"art": "max",
"stufen": [
"1",
"10",
"25",
"50"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "kommentator",
"kat": 6,
"name": "Kommentator",
"icon": "chat",
"text": "Kommentare im Wunsch-Board",
"art": "normal",
"stufen": [
"1",
"10",
"30",
"100"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "support_fall_geloest",
"kat": 6,
"name": "Support-Fall gelöst",
"icon": "chat",
"text": "Support-Fälle gelöst",
"art": "normal",
"stufen": [
"1",
"3",
"10",
"25"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "anleitungs_held",
"kat": 6,
"name": "Anleitungs-Held",
"icon": "report",
"text": "Hinweise zur Anleitung, die übernommen wurden",
"art": "normal",
"stufen": [
"1",
"3",
"10",
"25"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "testfahrer",
"kat": 6,
"name": "Testfahrer",
"icon": "beta",
"text": "Test-Pakete rückgemeldet",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"40"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "botschafter",
"kat": 6,
"name": "Botschafter",
"icon": "link",
"text": "Erfolgs-Karte geteilt",
"art": "normal",
"stufen": [
"1",
"3",
"10",
"25"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "modul_sammler",
"kat": 7,
"name": "Modul-Sammler",
"icon": "modules",
"text": "Module eingerichtet",
"art": "normal",
"stufen": [
"3",
"7",
"12",
"18"
],
"tier": None,
"metrik": "module",
"schwellen": [
3,
7,
12,
18
]
},
{
"id": "lab_forscher",
"kat": 7,
"name": "Lab-Forscher",
"icon": "beta",
"text": "Labs ausprobiert",
"art": "normal",
"stufen": [
"1",
"5",
"10",
"15"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "tag_meister",
"kat": 7,
"name": "Tag-Meister",
"icon": "sensor",
"text": "NFC-Tags angelernt",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "wandtablet",
"kat": 7,
"name": "Wandtablet",
"icon": "tablet",
"text": "Tage im Tablet-Modus",
"art": "normal",
"stufen": [
"7",
"30",
"180",
"365"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "bilder_sammler",
"kat": 7,
"name": "Bilder-Sammler",
"icon": "gallery",
"text": "Bilder in „Meine Bilder“",
"art": "normal",
"stufen": [
"1",
"12",
"36",
"100"
],
"tier": None,
"metrik": "bilder",
"schwellen": [
1,
12,
36,
100
]
},
{
"id": "briefing_leser",
"kat": 7,
"name": "Briefing-Leser",
"icon": "briefing",
"text": "Tage mit Morgen-Briefing",
"art": "max",
"stufen": [
"7",
"30",
"180",
"365"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "autopilot_vertrauen",
"kat": 7,
"name": "Autopilot-Vertrauen",
"icon": "house",
"text": "Vorschläge angenommen",
"art": "max",
"stufen": [
"10",
"50",
"200",
"500"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "waechter_auge",
"kat": 7,
"name": "Wächter-Auge",
"icon": "shield",
"text": "Auffälligkeiten erkannt und erledigt",
"art": "max",
"stufen": [
"1",
"10",
"30",
"100"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "addon_sammler",
"kat": 7,
"name": "Modul-Sammler",
"icon": "modules",
"text": "große Module eingeschaltet",
"art": "normal",
"stufen": [
"1",
"3",
"5",
"8"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "tastenkuenstler",
"kat": 7,
"name": "Tastenkünstler",
"icon": "key",
"text": "Tastenkürzel benutzt",
"art": "normal",
"stufen": [
"5",
"25",
"100",
"300"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "anpasser",
"kat": 7,
"name": "Anpasser",
"icon": "palette2",
"text": "Layout angepasst (Reihenfolge, Reiter, Kacheln)",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "farbenfroh",
"kat": 7,
"name": "Farbenfroh",
"icon": "palette2",
"text": "Abzeichen-Stile ausprobiert",
"art": "normal",
"stufen": [
"1",
"3",
"5",
"8"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "handy_nutzer",
"kat": 7,
"name": "Handy-Nutzer",
"icon": "tablet",
"text": "Tage mit Handy-Panel",
"art": "normal",
"stufen": [
"7",
"30",
"180",
"365"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "backup_held",
"kat": 7,
"name": "Backup-Held",
"icon": "key",
"text": "Sicherung angelegt",
"art": "normal",
"stufen": [
"1",
"5",
"15",
"30"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "diagnose_profi",
"kat": 7,
"name": "Diagnose-Profi",
"icon": "wrench",
"text": "Diagnose-Bericht erstellt",
"art": "normal",
"stufen": [
"1",
"3",
"10",
"25"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "gut_eingerichtet",
"kat": 7,
"name": "Gut eingerichtet",
"icon": "coach",
"text": "Einrichtungs-Assistent abgeschlossen",
"art": "normal",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "statistik_leser",
"kat": 7,
"name": "Statistik-Leser",
"icon": "report",
"text": "Statistik-Seiten geöffnet",
"art": "normal",
"stufen": [
"10",
"50",
"200",
"600"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "advent_advent",
"kat": 8,
"name": "Advent, Advent",
"icon": "star",
"text": "an allen vier Adventssonntagen in der Lounge",
"art": "saison",
"stufen": None,
"tier": "g",
"metrik": "s_advent",
"schwellen": [
1
]
},
{
"id": "sonnenwende",
"kat": 8,
"name": "Sonnenwende",
"icon": "sun",
"text": "bester PV-Tag rund um den 21. Juni",
"art": "saison",
"stufen": None,
"tier": "g",
"metrik": None,
"schwellen": None
},
{
"id": "wintersonne",
"kat": 8,
"name": "Wintersonne",
"icon": "sun",
"text": "Januar-Ertrag über dem Vorjahr",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "kuehler_kopf",
"kat": 8,
"name": "Kühler Kopf",
"icon": "weather",
"text": "Hitzewelle ohne Raum über 26 °C",
"art": "saison",
"stufen": None,
"tier": "g",
"metrik": None,
"schwellen": None
},
{
"id": "neujahrssonne",
"kat": 8,
"name": "Neujahrssonne",
"icon": "sun",
"text": "Solarstrom am 1. Januar",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "monats_challenge",
"kat": 8,
"name": "Monats-Challenge",
"icon": "target",
"text": "eine Herausforderung des Monats geschafft",
"art": "saison",
"stufen": [
"1",
"3",
"6",
"12"
],
"tier": None,
"metrik": None,
"schwellen": None
},
{
"id": "fruehlingsanfang",
"kat": 8,
"name": "Frühlingsanfang",
"icon": "sun",
"text": "erster Tag mit mehr als 5 kWh PV im Frühling",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "osternest",
"kat": 8,
"name": "Osternest",
"icon": "star",
"text": "an Ostern in der Lounge",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": "s_ostern",
"schwellen": [
1
]
},
{
"id": "tag_der_erde",
"kat": 8,
"name": "Tag der Erde",
"icon": "eco",
"text": "am 22. April die Eigenverbrauchs-Quote verbessert",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "herbstanfang",
"kat": 8,
"name": "Herbstanfang",
"icon": "weather",
"text": "erster Heizplan-Tag der Saison",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": None,
"schwellen": None
},
{
"id": "nikolaus",
"kat": 8,
"name": "Nikolaus",
"icon": "star",
"text": "am 6. Dezember in der Lounge",
"art": "saison",
"stufen": None,
"tier": "b",
"metrik": "s_nikolaus",
"schwellen": [
1
]
},
{
"id": "heiligabend_sonne",
"kat": 8,
"name": "Heiligabend-Sonne",
"icon": "sun",
"text": "Solarstrom am 24. Dezember",
"art": "saison",
"stufen": None,
"tier": "g",
"metrik": "s_heiligabend",
"schwellen": [
1
]
},
{
"id": "silvester",
"kat": 8,
"name": "Silvester",
"icon": "star",
"text": "am 31. Dezember in der Lounge",
"art": "saison",
"stufen": None,
"tier": "s",
"metrik": "s_silvester",
"schwellen": [
1
]
},
{
"id": "schalttag",
"kat": 8,
"name": "Schalttag",
"icon": "hourglass",
"text": "am 29. Februar in der Lounge",
"art": "saison",
"stufen": None,
"tier": "p",
"metrik": "s_schalttag",
"schwellen": [
1
]
},
{
"id": "valentinstag",
"kat": 8,
"name": "Valentinstag",
"icon": "heartGem",
"text": "am 14. Februar Danke gesagt (Karte geteilt)",
"art": "saison",
"stufen": None,
"tier": "b",
"metrik": None,
"schwellen": None
}
]


# Messgrößen, die nach dem ersten Wurf dazukamen (L5-Nachtrag): id -> (Messgröße, Schwellen). Die Zahlen rechnet erfolge_logic.verlauf_metriken
# aus dem Energiebuch; die übrigen zählt die Lounge selbst (Besuche je Gerät, Stimmen, Karten).
MESSUNG = {
    "rekordtag": ("rekord_tage", [1, 5, 10, 25]), "sonnenwoche": ("sonnenwochen", [1, 4, 12, 26]),
    "speicher_veteran": ("speicher_tage", [100, 365, 730, 1500]), "eigenverbrauchs_monate": ("eigen_monate", [1, 3, 6, 12]),
    "neujahrssonne": ("s_neujahr", [1]), "fruehlingsanfang": ("s_fruehling", [1]), "sonnenwende": ("s_sonnenwende", [1]), "wintersonne": ("s_wintersonne", [1]),
    "monats_challenge": ("challenges", [1, 3, 6, 12]), "handy_nutzer": ("handy_tage", [7, 30, 180, 365]), "wandtablet": ("tablet_tage", [7, 30, 180, 365]),
    "farbenfroh": ("farben", [1, 3, 5, 8]), "botschafter": ("geteilt", [1, 3, 10, 25]), "stimme_zaehlt": ("stimmen", [5, 25, 75, 150]),
}
for _e in ERFOLGE:
    if _e["id"] in MESSUNG and not _e["metrik"]:
        _e["metrik"], _e["schwellen"] = MESSUNG[_e["id"]][0], list(MESSUNG[_e["id"]][1])
