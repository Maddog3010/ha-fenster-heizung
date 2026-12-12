#!/usr/bin/env python3
"""Erzeugt src/rang_katalog.js aus dem Erfolge-Katalog der Integration (Zweig next).

Aufruf:  python3 tools/rang_katalog_erzeugen.py <erfolge_katalog.py> <erfolge_geheim.py> > src/rang_katalog.js
Die Dateien liegen in custom_components/fenster_heizung/kern/ . Der Worker rechnet damit die Punkte der Rangliste selbst nach.
"""
import importlib.util
import json
import sys
from collections import Counter


def laden(pfad, name):
    spec = importlib.util.spec_from_file_location(name, pfad)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


K, G = laden(sys.argv[1], "kat"), laden(sys.argv[2], "geheim")
kat = {e["id"]: [4 if e.get("stufen") else 1, K.PUNKTE.get(e.get("tier") or "b", 10)] for e in K.ERFOLGE}
geheim = dict(Counter(g["tier"] for g in G.GEHEIM))
print("// Erzeugt von tools/rang_katalog_erzeugen.py aus dem Erfolge-Katalog der Integration (nicht von Hand ändern).")
print("// id: [Stufen (4 oder 1), Punkte des einstufigen Erfolgs]; Punkte je Stufe stehen in STUFEN_PUNKTE.")
print("export const RANG_KAT = " + json.dumps(kat, ensure_ascii=False, sort_keys=True) + ";")
print("export const RANG_GEHEIM = " + json.dumps(geheim, sort_keys=True) + ";   // Anzahl geheimer Erfolge je Wertung")
print("export const PUNKTE = " + json.dumps(K.PUNKTE, sort_keys=True) + ";")
print("export const STUFEN_PUNKTE = " + json.dumps(list(K.STUFEN_PUNKTE)) + ";")
