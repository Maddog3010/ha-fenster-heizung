"""KEBA KeContact P20/P30 direkt im Heimnetz (UDP 7090).

Gilt auch für Keba-Geräte unter anderem Namen (SolarEdge EV Charger, BMW Wallbox, Audi, Porsche).
Voraussetzung: DIP-Schalter 1.3 der Keba auf ON (UDP-Schnittstelle). Die Keba antwortet immer an Port 7090 –
deshalb darf nur ein Programm im Netz diesen Port belegen (nicht zusätzlich die HA-Integration „KEBA KeContact“).
"""
from __future__ import annotations

import asyncio
import json
import time
from typing import Any

from .wallbox_adapter import KEBA_PORT, WallboxError

TIMEOUT_S = 3.0
GAP_S = 0.2  # Keba verlangt mindestens 100 ms zwischen zwei Befehlen
_KEY = "fenster_heizung_keba_udp"
PORT_MSG = ("Port 7090 ist belegt – meist durch die Home-Assistant-Integration „KEBA KeContact“. "
            "Bitte diese Integration entfernen und Home Assistant neu starten.")


class _Udp(asyncio.DatagramProtocol):
    """Ein gemeinsamer Socket für alle Keba-Zugriffe. Antworten werden der wartenden Anfrage je Adresse zugestellt."""

    def __init__(self) -> None:
        self.transport: asyncio.DatagramTransport | None = None
        self.wait: dict[str, tuple[Any, asyncio.Future]] = {}
        self.locks: dict[str, asyncio.Lock] = {}
        self.last: dict[str, float] = {}

    def connection_made(self, transport: asyncio.BaseTransport) -> None:
        self.transport = transport  # type: ignore[assignment]

    def datagram_received(self, data: bytes, addr: tuple[str, int]) -> None:
        w = self.wait.get(addr[0])
        if not w or w[1].done():
            return  # z. B. unaufgeforderte Meldungen wie {"State": 3}
        match, fut = w
        txt = data.decode("utf-8", "replace").strip()
        if match(txt):
            fut.set_result(txt)

    def error_received(self, exc: Exception) -> None:  # noqa: D401 - ICMP „nicht erreichbar“ o. ä.
        for _m, fut in self.wait.values():
            if not fut.done():
                fut.set_exception(WallboxError(str(exc) or exc.__class__.__name__))


async def _udp(hass: Any) -> _Udp:
    u = hass.data.get(_KEY)
    if u is not None and u.transport is not None and not u.transport.is_closing():
        return u
    try:
        _t, proto = await hass.loop.create_datagram_endpoint(_Udp, local_addr=("0.0.0.0", KEBA_PORT))
    except OSError as err:
        raise WallboxError(PORT_MSG if getattr(err, "errno", None) in (98, 48, 10048) else f"UDP: {err}") from err
    hass.data[_KEY] = proto
    return proto


def close(hass: Any) -> None:
    u = hass.data.pop(_KEY, None)
    if u is not None and u.transport is not None:
        u.transport.close()


class KebaClient:
    def __init__(self, hass: Any, host: str) -> None:
        self.hass, self.host = hass, host

    async def _ask(self, text: str, match: Any) -> str:
        if not self.host:
            raise WallboxError("Ungültige Adresse")
        u = await _udp(self.hass)
        lock = u.locks.setdefault(self.host, asyncio.Lock())
        async with lock:
            gap = GAP_S - (time.monotonic() - u.last.get(self.host, 0.0))
            if gap > 0:
                await asyncio.sleep(gap)
            fut = self.hass.loop.create_future()
            u.wait[self.host] = (match, fut)
            try:
                u.transport.sendto(text.encode(), (self.host, KEBA_PORT))
                async with asyncio.timeout(TIMEOUT_S):
                    return await fut
            except TimeoutError as err:
                raise WallboxError("Keine Antwort (DIP-Schalter 1.3 an? IP-Adresse richtig?)") from err
            finally:
                u.last[self.host] = time.monotonic()
                u.wait.pop(self.host, None)

    async def report(self, n: int) -> dict[str, Any]:
        def match(t: str) -> bool:
            try:
                d = json.loads(t)
            except ValueError:
                return False
            return isinstance(d, dict) and str(d.get("ID")) == str(n)
        txt = await self._ask(f"report {n}", match)
        return json.loads(txt)

    async def send(self, cmd: str) -> str:
        return await self._ask(cmd, lambda t: t.startswith("TCH-"))
