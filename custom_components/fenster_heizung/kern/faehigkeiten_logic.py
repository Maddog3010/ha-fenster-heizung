"""Fähigkeiten-Register (rein, ohne Home Assistant).

Ein Modul *bietet* Fähigkeiten an („preis.aktuell“, „modul.aktiv“ …), ein anderes *fragt* sie ab. Wer anbietet, ist austauschbar:
mehrere Anbieter für denselben Namen werden nach Rang (höher zuerst) durchprobiert, der erste mit einem Wert gewinnt.
Fehler eines Anbieters gelten als „keine Antwort“ und stören nie den Fragenden.

  reg.anbieten("preis.aktuell", "preisdienst", fn, rang=10)
  a = reg.frage("preis.aktuell", sparte="strom")   -> Antwort(ok, wert, anbieter, fehler)
  reg.pruefe(["preis.aktuell", "anwesenheit.*?"])  -> {"ok": bool, "fehlt": [...], "optional_fehlt": [...]}

Ein Fragezeichen am Ende des Namens (im Manifest „braucht“) heißt: optional. Anbieter können eine Bedingung haben
(z. B. „nur wenn next erlaubt ist“); ist sie nicht erfüllt, gilt der Anbieter als nicht vorhanden.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any, Callable

NAME_RE = re.compile(r"^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$")


def gueltig(name: Any) -> bool:
    return isinstance(name, str) and bool(NAME_RE.match(name))


def ohne_fragezeichen(name: str) -> tuple[str, bool]:
    """„preis.aktuell?“ -> („preis.aktuell“, True)"""
    return (name[:-1], True) if name.endswith("?") else (name, False)


@dataclass
class Antwort:
    ok: bool
    wert: Any = None
    anbieter: str = ""
    fehler: str = ""


@dataclass
class _Anbieter:
    name: str
    anbieter: str
    fn: Callable[..., Any]
    rang: int = 0
    bedingung: Callable[[], bool] | None = None

    def aktiv(self) -> bool:
        if self.bedingung is None:
            return True
        try:
            return bool(self.bedingung())
        except Exception:  # noqa: BLE001 - eine fehlerhafte Bedingung heißt „nicht erlaubt“
            return False


@dataclass
class Register:
    _a: dict[str, list[_Anbieter]] = field(default_factory=dict)

    def anbieten(self, name: str, anbieter: str, fn: Callable[..., Any], rang: int = 0,
                 bedingung: Callable[[], bool] | None = None) -> bool:
        """Meldet eine Fähigkeit an. Gleicher Anbieter + Name ersetzt den alten Eintrag. False bei ungültigem Namen."""
        if not gueltig(name) or not anbieter or not callable(fn):
            return False
        lst = [x for x in self._a.get(name, []) if x.anbieter != anbieter]
        lst.append(_Anbieter(name, anbieter, fn, int(rang), bedingung))
        lst.sort(key=lambda x: -x.rang)
        self._a[name] = lst
        return True

    def zurueckziehen(self, anbieter: str) -> int:
        """Entfernt alle Fähigkeiten eines Anbieters (z. B. beim Ausschalten eines Moduls). Gibt die Anzahl zurück."""
        n = 0
        for name in list(self._a):
            keep = [x for x in self._a[name] if x.anbieter != anbieter]
            n += len(self._a[name]) - len(keep)
            if keep:
                self._a[name] = keep
            else:
                del self._a[name]
        return n

    def anbieter(self, name: str) -> list[str]:
        """Aktive Anbieter in Rangfolge."""
        return [x.anbieter for x in self._a.get(name, []) if x.aktiv()]

    def vorhanden(self, name: str) -> bool:
        return bool(self.anbieter(name))

    def frage(self, name: str, *args: Any, **kw: Any) -> Antwort:
        lst = [x for x in self._a.get(name, []) if x.aktiv()]
        if not lst:
            return Antwort(False, fehler="kein Anbieter")
        letzter = ""
        for x in lst:
            try:
                v = x.fn(*args, **kw)
            except Exception as err:  # noqa: BLE001 - Anbieter dürfen den Fragenden nie stören
                letzter = f"{x.anbieter}: {type(err).__name__}"
                continue
            if v is not None:
                return Antwort(True, v, x.anbieter)
        return Antwort(False, fehler=letzter or "keine Antwort")

    def alle(self, name: str, *args: Any, **kw: Any) -> list[Any]:
        """Antworten aller aktiven Anbieter (z. B. `raum.karte`: jedes Modul liefert seine eigene). Leere und fehlerhafte fallen weg."""
        out = []
        for x in self._a.get(name, []):
            if not x.aktiv():
                continue
            try:
                v = x.fn(*args, **kw)
            except Exception:  # noqa: BLE001 - ein Anbieter darf die anderen nie stören
                continue
            if v is not None:
                out.append(v)
        return out

    def pruefe(self, braucht: list[str]) -> dict[str, Any]:
        """Prüft eine „braucht“-Liste: fehlende Pflicht-Fähigkeiten und fehlende optionale."""
        fehlt: list[str] = []
        opt: list[str] = []
        for roh in braucht or []:
            name, optional = ohne_fragezeichen(str(roh))
            if self.vorhanden(name):
                continue
            (opt if optional else fehlt).append(name)
        return {"ok": not fehlt, "fehlt": fehlt, "optional_fehlt": opt}

    def liste(self) -> dict[str, list[str]]:
        """Alle Fähigkeiten mit ihren aktiven Anbietern (für Diagnose und Oberfläche)."""
        return {n: a for n in sorted(self._a) if (a := self.anbieter(n))}
