"""Testumgebung mit der echten Safari-Technik (WebKitGTK) über WebDriver, ohne Playwright.

Safari hält die Seite beim Neuzeichnen nicht selbst fest (kein overflow-anchor) und schiebt sie sofort hoch, wenn sie auch nur ein Bild lang kürzer ist.
In Chromium fällt so ein Fehler nicht auf. Nötig: `apt install webkit2gtk-driver xvfb`. Fehlt etwas davon, werden die Tests übersprungen.
"""
from __future__ import annotations

import http.server
import json
import os
import pathlib
import shutil
import socket
import subprocess
import threading
import time
import urllib.error
import urllib.request
from typing import Any

import umgebung as U

FE = U.PANEL.parent
TYP = {".js": "text/javascript", ".webp": "image/webp", ".svg": "image/svg+xml", ".png": "image/png"}


def _browser() -> str:
    return next((str(p) for d in ("/usr/lib", "/usr/libexec", "/usr/lib64") for p in pathlib.Path(d).glob("**/webkit2gtk-4.*/MiniBrowser")), "") if pathlib.Path("/usr/lib").exists() else ""


def da() -> bool:
    return bool(shutil.which("WebKitWebDriver") and shutil.which("Xvfb") and _browser())


def _port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class _Seiten(http.server.BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        p, typ, code = self.path.split("?")[0], "text/html; charset=utf-8", 200
        if p.startswith("/fenster_heizung_static/"):
            f = FE / p.split("fenster_heizung_static/")[1]
            b, typ, code = (f.read_bytes(), TYP.get(f.suffix, "application/octet-stream"), 200) if f.is_file() else (b"", typ, 404)
        else:
            b = U.HTML.encode()
        self.send_response(code)
        self.send_header("content-type", typ)
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def log_message(self, *a: Any) -> None:
        pass


class Safari:
    """Eine Seite mit dem Panel. `evaluate` und `wait_for_timeout` wie bei Playwright, damit das Musterhaus damit läuft."""

    def __init__(self, breite: int, hoehe: int, schmal: bool) -> None:
        self._srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Seiten)
        threading.Thread(target=self._srv.serve_forever, daemon=True).start()
        lies, schreib = os.pipe()
        self._x = subprocess.Popen(["Xvfb", "-displayfd", str(schreib), "-screen", "0", "1600x1400x24"], stderr=subprocess.DEVNULL, pass_fds=[schreib])
        nr = os.read(lies, 20).decode().strip()
        os.close(lies)
        os.close(schreib)
        self._p, self._s = _port(), ""
        self._d = subprocess.Popen(["WebKitWebDriver", f"--port={self._p}"], stderr=subprocess.DEVNULL,
                                   env={**os.environ, "DISPLAY": f":{nr}", "WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS": "1", "LIBGL_ALWAYS_SOFTWARE": "1", "NO_PROXY": "*", "no_proxy": "*"})
        try:
            for _ in range(50):
                try:
                    self._ruf("GET", "/status")
                    break
                except OSError:
                    time.sleep(.1)
            r = self._ruf("POST", "/session", {"capabilities": {"alwaysMatch": {"webkitgtk:browserOptions": {"binary": _browser(), "args": ["--automation"]}}}}, 25)
            self._s = "/session/" + r["sessionId"]
            self._ruf("POST", self._s + "/timeouts", {"script": 200000})
            self._ruf("POST", self._s + "/window/rect", {"width": breite, "height": hoehe})
            self._ruf("POST", self._s + "/url", {"url": f"http://127.0.0.1:{self._srv.server_address[1]}/"})
            self.evaluate("() => new Promise((r, j) => { const s = document.createElement('script'); s.src = '/fenster_heizung_static/panel.js'; s.onload = () => r(true); s.onerror = () => j('panel.js'); document.head.append(s); })")
            self.evaluate(U.HASS_JS, [U.VERSION])
            self.evaluate("async ([v, n]) => { for (let i = 0; i < 150 && !el._geladen; i++) await new Promise((r) => setTimeout(r, 100)); await swMethoden(); el._ver = v; el.narrow = n; }", [U.VERSION, schmal])
        except BaseException:
            self.close()
            raise

    def _ruf(self, art: str, weg: str, daten: Any = None, frist: float = 200) -> Any:
        q = urllib.request.Request(f"http://127.0.0.1:{self._p}{weg}", method=art, data=json.dumps(daten or {}).encode() if art == "POST" else None, headers={"content-type": "application/json"})
        try:
            with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=frist) as r:
                return json.load(r)["value"]
        except urllib.error.HTTPError as e:
            raise RuntimeError(e.read().decode()[:600]) from None

    def evaluate(self, js: str, *arg: Any) -> Any:
        js = js.strip()
        if not js.startswith(("(", "async")):
            js = f"() => ({js})"
        r = self._ruf("POST", self._s + "/execute/async", {"script": f"const f = arguments[arguments.length - 1], A = [...arguments].slice(0, -1); (async () => ({js})(...A))().then((v) => f({{ v }}), (e) => f({{ e: String((e && e.stack) || e) }}))", "args": list(arg)})
        if "e" in r:
            raise RuntimeError(r["e"][:800])
        return r.get("v")

    def wait_for_timeout(self, ms: float) -> None:
        time.sleep(ms / 1000)

    def close(self) -> None:
        if self._s:
            try:
                self._ruf("DELETE", self._s)
            except Exception:  # noqa: BLE001
                pass
        for p in (self._d, self._x):
            p.kill()
            p.wait()
        self._srv.shutdown()
        self._srv.server_close()


def oeffnen(breite: int, hoehe: int, schmal: bool) -> Safari | None:
    """Unter Last startet der Browser manchmal nicht: dann noch einmal. None, wenn es gar nicht geht."""
    for _ in range(5):
        try:
            return Safari(breite, hoehe, schmal)
        except (TimeoutError, OSError):
            continue
    return None
