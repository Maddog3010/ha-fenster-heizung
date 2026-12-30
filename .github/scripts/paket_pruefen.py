#!/usr/bin/env python3
"""Vor jedem Upload: Steht jeder Commit dieses Zweigs in einem Paket von pakete.yml?

Aufruf aus dem Repo-Ordner:  python3 .github/scripts/paket_pruefen.py
Ausgabe: Commits ohne Paket (Exit-Code 1) und Pakete ohne Commit-Hash.
Reine Buchführungs-Commits („Paket-Katalog: …“, „Release-Plan …“) zählen nicht.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]


def git(*a: str) -> str:
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, check=False).stdout


def main() -> int:
    kat = yaml.safe_load((ROOT / "pakete.yml").read_text(encoding="utf-8"))
    seit = kat.get("seit") or []
    seit = seit if isinstance(seit, list) else [seit]
    if not git("rev-parse", "--verify", "-q", "origin/main").strip() and not git("rev-parse", "--verify", "-q", "main").strip():
        git("fetch", "-q", "origin", "main:refs/remotes/origin/main")   # Klon ohne main-Verweis
    main = next((r for r in ("origin/main", "main") if git("rev-parse", "--verify", "-q", r).strip()), None)
    if not main:
        print("Weder origin/main noch main gefunden, Prüfung nicht möglich.")
        return 2
    known = {c[:7] for p in kat["pakete"] for cs in (p.get("commits") or {}).values() for c in cs}
    fehlt = []
    seit = [x for x in map(str, seit) if subprocess.run(["git", "cat-file", "-e", f"{x}^{{commit}}"], cwd=ROOT, capture_output=True).returncode == 0]
    r = subprocess.run(["git", "log", "--no-merges", "--format=%h|%s", "--abbrev=7", *[f"^{x}" for x in seit], f"^{main}", "HEAD"], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        print("git log fehlgeschlagen:", r.stderr.strip())
        return 2
    for line in r.stdout.splitlines():
        h, _, s = line.partition("|")
        if h in known or "pakete.yml" in s or s.startswith(("Release-Plan", "Paket-Katalog")):
            continue
        fehlt.append((h, s))
    offen = [p["id"] for p in kat["pakete"] if "PLATZHALTER" in str(p.get("commits"))]
    # Das Dashboard (Maddog3010/maddog3010-zentrale, src/release.js, ID_RE) lehnt den ganzen Katalog ab, wenn eine Paket-ID nicht passt
    id_rx = re.compile(r"^[a-z0-9][a-z0-9.-]{1,40}$")
    ids = [str(p.get("id", "")) for p in kat["pakete"]]
    falsch = sorted({i for i in ids if not id_rx.match(i)}) + sorted({i for i in ids if ids.count(i) > 1})
    for i in falsch:
        print(f"Paket-ID ungültig oder doppelt (höchstens 41 Zeichen, a–z 0–9 . -): {i}")
    offen += falsch
    # Lounge 2.0: `lounge: ja|nein` (kommt in „Was kommt“) und `erfolge: keine | [Erfolgs-Kennungen]`
    for p in kat["pakete"]:
        pid = str(p.get("id", ""))
        if p.get("lounge") not in (None, "ja", "nein", True, False):
            print(f"Paket {pid}: lounge muss ja oder nein sein")
            offen.append(pid)
        er = p.get("erfolge")
        if er is not None and er != "keine" and not (isinstance(er, list) and all(isinstance(x, str) and re.match(r"^[a-z0-9_]{2,40}$", x) for x in er)):
            print(f"Paket {pid}: erfolge muss „keine“ oder eine Liste von Kennungen sein")
            offen.append(pid)
    for h, s in fehlt:
        print(f"ohne Paket: {h} {s}")
    for i in offen:
        print(f"Platzhalter statt Commit: {i}")
    if not fehlt and not offen:
        print("Katalog vollständig: jeder Commit steht in einem Paket.")
    return 1 if fehlt or offen else 0


if __name__ == "__main__":
    sys.exit(main())
