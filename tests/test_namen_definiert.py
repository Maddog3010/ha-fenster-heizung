"""Wächter gegen NameError wie in sponsor.py (2026.12.2n53–n55: DOMAIN genutzt, aber nie importiert).

Prüft für jede Python-Datei der Integration: Wird ein Name aus der Liste unten benutzt, muss er in der Datei
importiert, zugewiesen oder als Funktion/Klasse/Parameter definiert sein. Ausführen: python3 -m pytest tests
"""
from __future__ import annotations

import ast
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
NAMEN = {"DOMAIN", "_LOGGER", "dt_util", "async_call_later", "async_track_time_interval", "Store", "json", "re", "asyncio", "timedelta", "datetime", "date"}


def _definiert(baum: ast.AST) -> set[str]:
    d: set[str] = set()
    for n in ast.walk(baum):
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            for a in n.names:
                d.add((a.asname or a.name).split(".")[0])
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            d.add(n.name)
            for a in n.args.args + n.args.kwonlyargs + n.args.posonlyargs if hasattr(n, "args") else []:
                d.add(a.arg)
        elif isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
            d.add(n.id)
        elif isinstance(n, ast.arg):
            d.add(n.arg)
    return d


def test_keine_undefinierten_namen() -> None:
    fehler = []
    for p in sorted(ROOT.rglob("*.py")):
        baum = ast.parse(p.read_text(encoding="utf-8"))
        da = _definiert(baum)
        anno: set[int] = set()   # Typ-Angaben werden mit „from __future__ import annotations“ nie ausgewertet
        for n in ast.walk(baum):
            teile = []
            if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and n.returns is not None:
                teile.append(n.returns)
            if isinstance(n, ast.arg) and n.annotation is not None:
                teile.append(n.annotation)
            if isinstance(n, ast.AnnAssign):
                teile.append(n.annotation)
            for t in teile:
                anno.update(id(x) for x in ast.walk(t))
        for n in ast.walk(baum):
            if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load) and n.id in NAMEN and n.id not in da and id(n) not in anno:
                fehler.append(f"{p.relative_to(ROOT)}:{n.lineno} nutzt {n.id}, ohne es zu importieren")
    assert not fehler, "\n".join(fehler)


if __name__ == "__main__":
    test_keine_undefinierten_namen()
    print("ok")
