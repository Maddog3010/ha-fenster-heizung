"""next2 N14 – Home Assistants Auslieferung schickt die gepackte Datei, und ohne sie wie bisher die ungepackte."""
from __future__ import annotations

import gzip

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from aiohttp import web  # noqa: E402
from homeassistant.components.http.static import CachingStaticResource  # noqa: E402

from custom_components.fenster_heizung.pack import packen  # noqa: E402


async def test_auslieferung(hass, aiohttp_client, socket_enabled, tmp_path):
    (tmp_path / "panel.js").write_bytes(b"const a=1;" * 5000)
    (tmp_path / "lazy").mkdir()
    app = web.Application()
    app.router.register_resource(CachingStaticResource("/s", str(tmp_path)))
    c = await aiohttp_client(app)
    r = await c.get("/s/panel.js", headers={"Accept-Encoding": "gzip"})
    assert r.headers.get("Content-Encoding") is None and len(await r.read()) == 50_000
    packen(str(tmp_path))
    r = await c.get("/s/panel.js", headers={"Accept-Encoding": "gzip"})
    assert r.headers["Content-Encoding"] == "gzip" and int(r.headers["Content-Length"]) == len((tmp_path / "panel.js.gz").read_bytes()) and "javascript" in r.headers["Content-Type"]
    assert gzip.decompress((tmp_path / "panel.js.gz").read_bytes()) == b"const a=1;" * 5000 and await r.read() == b"const a=1;" * 5000
    r = await c.get("/s/panel.js", headers={"Accept-Encoding": "identity"})
    assert r.headers.get("Content-Encoding") is None and len(await r.read()) == 50_000
