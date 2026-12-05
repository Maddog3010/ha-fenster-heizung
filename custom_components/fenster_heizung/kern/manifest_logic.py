"""Manifest-Erweiterung „kern“ (Neuaufbau P1, Schritt 7) – reine Prüfung, ohne Home Assistant.

Das Steckbrief-Format gibt es schon: jedes Zusatzmodul hat ein `addon.json` (api 1). Es bekommt einen freiwilligen Abschnitt:

    "kern": {"bietet": ["muell.naechste_abholung"], "braucht": ["preis.aktuell?"]}

- bietet:  Fähigkeiten, die das Modul dem Kern anbietet. Der Name muss mit der Modul-Kennung beginnen („muell.“), damit kein
           Zusatzmodul eine Kern-Fähigkeit wie `preis.aktuell` überschreiben kann.
- braucht: Fähigkeiten anderer Module; ein „?“ am Ende heißt „nützlich, aber nicht nötig“.
Alles Ungültige wird still verworfen. Ohne Abschnitt ändert sich für ein Modul nichts.
"""
from __future__ import annotations

import re
from typing import Any

NAME_RE = re.compile(r"^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$")
MAX = 12


def _liste(raw: Any, erlaubt: Any, fragezeichen: bool) -> list[str]:
    out: list[str] = []
    for x in raw if isinstance(raw, list) else []:
        if not isinstance(x, str):
            continue
        n = x.strip()
        opt = fragezeichen and n.endswith("?")
        k = n[:-1] if opt else n
        if NAME_RE.match(k) and erlaubt(k) and n not in out:
            out.append(n)
    return out[:MAX]


def bereinige(raw: Any, aid: str) -> dict[str, list[str]]:
    d = raw if isinstance(raw, dict) else {}
    return {
        "bietet": _liste(d.get("bietet"), lambda k: k.startswith(aid + "."), False),
        "braucht": _liste(d.get("braucht"), lambda k: True, True),
    }


def anmelden(register: Any, aid: str, bietet: list[str], fns: dict[str, Any]) -> list[str]:
    """Meldet die versprochenen Fähigkeiten beim Register an. Gibt die Namen zurück, die versprochen, aber nicht geliefert wurden.
    Nicht versprochene Funktionen in `fns` werden ignoriert (der Steckbrief ist der Vertrag)."""
    fehlt: list[str] = []
    for name in bietet:
        fn = fns.get(name)
        if callable(fn):
            register.anbieten(name, f"addon:{aid}", fn)
        else:
            fehlt.append(name)
    return fehlt


def abmelden(register: Any, aid: str) -> int:
    return register.zurueckziehen(f"addon:{aid}")


def fehlend(kern: dict[str, list[str]], vorhanden: Any) -> dict[str, list[str]]:
    """Was dem Modul fehlt: {"fehlt": nötig, aber nicht da; "optional_fehlt": nützlich, aber nicht da}. `vorhanden(name)` → bool."""
    fehlt, opt = [], []
    for n in kern.get("braucht", []):
        k = n[:-1] if n.endswith("?") else n
        if not vorhanden(k):
            (opt if n.endswith("?") else fehlt).append(k)
    return {"fehlt": fehlt, "optional_fehlt": opt}
