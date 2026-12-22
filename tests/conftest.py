"""Gemeinsames für alle Tests.

N14: Ausgeliefert werden panel.js und die Nachladepakete ohne Leerraum. Tests, die im Quelltext nachsehen (Path.read_text), bekommen dieselben Dateien lesbar:
build.py --lesbar baut sie einmal in einen Zwischenordner. Der Browser bekommt immer die echten Dateien (Pfad oder read_bytes).
"""
from __future__ import annotations

import hashlib
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
FE = ROOT / "custom_components" / "fenster_heizung" / "frontend"
_echt = pathlib.Path.read_text
_ordner: pathlib.Path | None = None


def _lesbar() -> pathlib.Path:
    global _ordner
    if _ordner is None:
        h = hashlib.sha256((FE / "panel.js").read_bytes() + b"".join(sorted(p.name.encode() for p in (FE / "lazy").glob("*.js"))) + str(ROOT).encode()).hexdigest()[:16]
        z = pathlib.Path(tempfile.gettempdir()) / f"sw-lesbar-{h}"
        if not (z / "fertig").exists():
            t = pathlib.Path(tempfile.mkdtemp(prefix="sw-lesbar-"))
            subprocess.run([sys.executable, str(ROOT / "frontend-src" / "build.py"), "--lesbar", str(t)], check=True, capture_output=True)
            (t / "fertig").write_bytes(b"1")
            try:
                t.rename(z)
            except OSError:   # ein zweiter Testprozess war schneller
                z = z if (z / "fertig").exists() else t
        _ordner = z
    return _ordner


def _read_text(self: pathlib.Path, *a, **k) -> str:
    if self.suffix == ".js" and (self == FE / "panel.js" or self.parent == FE / "lazy"):
        z = _lesbar()
        if self.name == "panel.js":
            return _echt(z / "panel.js", *a, **k)
        g = re.sub(r"\.[0-9a-f]{8}\.js$", "", self.name)
        return _echt(next((z / "lazy").glob(f"{g}.*.js")), *a, **k)
    return _echt(self, *a, **k)


pathlib.Path.read_text = _read_text
