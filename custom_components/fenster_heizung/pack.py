"""next2 N14 – die Oberfläche gepackt ausliefern.

Home Assistant schickt eine Datei gepackt, wenn daneben eine .gz (oder .br) mit demselben Namen liegt. Beim Start legen wir sie an, das spart beim Laden rund
zwei Drittel. Passt etwas nicht (kein Schreibrecht, kein Platz), wird wie bisher die ungepackte Datei geschickt.
"""
from __future__ import annotations

import gzip
import logging
import os
import pathlib

_LOGGER = logging.getLogger(__name__)
AB = 20_000   # kleinere Dateien lohnen nicht


def _schreibe(ziel: pathlib.Path, daten: bytes, zeit: float) -> None:
    tmp = ziel.with_name(ziel.name + ".neu")
    tmp.write_bytes(daten)
    os.utime(tmp, (zeit, zeit))   # gleiche Zeit wie das Original: so erkennt der nächste Start, ob sie noch passt
    os.replace(tmp, ziel)


def packen(ordner: str) -> int:
    """Alle großen Skripte packen (läuft im Hintergrund-Thread). Veraltete gepackte Dateien verschwinden zuerst."""
    o, n = pathlib.Path(ordner), 0
    quellen = [o / "panel.js", *(o / "lazy").glob("*.js")]
    try:
        import brotli  # noqa: PLC0415 - falls vorhanden, sonst nur .gz
    except ImportError:
        brotli = None
    arten = [(".gz", lambda d: gzip.compress(d, 6, mtime=0)), *([(".br", lambda d: brotli.compress(d, quality=6))] if brotli else [])]
    try:
        namen = {q.name for q in quellen}
        for alt in [*o.glob("*.js.*"), *(o / "lazy").glob("*.js.*")]:
            if alt.name.rsplit(".", 1)[0] not in namen or alt.suffix == ".neu":
                alt.unlink(missing_ok=True)
        for q in quellen:
            st = q.stat()
            for endung, fn in arten:
                z = q.with_name(q.name + endung)
                if z.exists() and abs(z.stat().st_mtime - st.st_mtime) < 1:
                    continue
                z.unlink(missing_ok=True)   # nie eine alte gepackte Fassung neben einer neuen Datei
                if st.st_size >= AB:
                    _schreibe(z, fn(q.read_bytes()), st.st_mtime)
                    n += 1
    except OSError as err:
        _LOGGER.debug("Oberfläche nicht gepackt: %s", err)
    return n
