"""Modul 23 · Musik – Musik-Kern, Stufe v0.1 (In Entwicklung).

Neubau ohne Music Assistant. Diese Stufe legt die Grundlage:
- eigene Datenbank musik.db (Schema 1) im Konfigurationsordner
- eigene Stream-Adresse in Home Assistant mit kurzlebigem Schlüssel (erst einmal nur für den Testton)
- Musik-Backend als eigene Seite in der Seitenleiste (nur Administratoren, nur wenn „Musik im Tablet“ an ist)
- Übersicht: Prüfung, Lautsprecher aus Home Assistant, AirPlay-Geräte aus der Bonjour-Suche, Ereignisse
Bedient wird Musik nur im Tablet-Modus; in der normalen Ansicht ist das Modul nicht zu sehen.
"""
from __future__ import annotations

import asyncio
import logging
import os
import time
from typing import Any

import voluptuous as vol
from aiohttp import web

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from .const import DOMAIN, STATIC_URL
from . import musik_logic as L

_LOGGER = logging.getLogger(__name__)

BACKEND_URL = "strom-waerme-musik"
TON_URL = "/api/fenster_heizung/musik/ton/{key}"
DB_NAME = "fenster_heizung_musik.db"
VERSION = "0.1"


def musik_an(hass: HomeAssistant) -> bool:
    mgr = hass.data.get(DOMAIN, {}).get("wasser")
    try:
        return bool(mgr.modules["on"].get("mk")) if mgr is not None else False
    except (AttributeError, KeyError, TypeError):
        return False


class TestTonView(HomeAssistantView):
    """Liefert den Testton. Ohne Anmeldung – Lautsprecher können sich nicht anmelden –, aber nur mit gültigem Schlüssel."""

    url = TON_URL
    name = "api:fenster_heizung:musik_ton"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, key: str) -> web.StreamResponse:
        kern = _kern(self.hass)
        key = key[:-4] if key.endswith(".wav") else key
        if kern is None or kern.schluessel.pruefen(key) != "testton":
            return web.Response(status=404)
        return web.Response(body=kern.ton(), content_type="audio/wav", headers={"Cache-Control": "no-store"})


class MusikKern:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.path = hass.config.path(DB_NAME)
        self.con = None
        self.db_fehler = ""
        self.schluessel = L.Schluessel()
        self._ton: bytes | None = None
        self.airplay: list[dict[str, Any]] | None = None
        self.airplay_zeit = 0.0
        self._panel = False

    # ------------------------------------------------------------------ Start / Stopp
    async def async_start(self) -> None:
        try:
            self.con = await self.hass.async_add_executor_job(L.db_open, self.path)
        except Exception as err:  # noqa: BLE001 – ohne Datenbank bleibt der Rest von Strom & Wärme unberührt
            self.db_fehler = str(err)[:200]
            _LOGGER.warning("Musik: Datenbank %s ließ sich nicht öffnen: %s", self.path, err)
        store = self.hass.data.setdefault(DOMAIN, {})
        if not store.get("musik_view"):  # Ansicht nur einmal je Home-Assistant-Start anmelden
            self.hass.http.register_view(TestTonView(self.hass))
            store["musik_view"] = True
        await self.async_sync_panel()

    async def async_stop(self) -> None:
        if self._panel:
            try:
                frontend.async_remove_panel(self.hass, BACKEND_URL)
            except Exception:  # noqa: BLE001
                pass
            self._panel = False
        if self.con is not None:
            con, self.con = self.con, None
            await self.hass.async_add_executor_job(con.close)

    def ton(self) -> bytes:
        if self._ton is None:
            self._ton = L.testton_wav()
        return self._ton

    # ------------------------------------------------------------------ Backend-Seite
    async def async_sync_panel(self) -> None:
        """Musik-Backend in der Seitenleiste nur zeigen, wenn „Musik im Tablet“ an ist (und nur für Administratoren)."""
        an = musik_an(self.hass)
        if an and not self._panel:
            path = os.path.join(os.path.dirname(__file__), "frontend", "musik-backend.js")
            v = await self.hass.async_add_executor_job(lambda: int(os.path.getmtime(path)) if os.path.exists(path) else 0)
            try:
                await panel_custom.async_register_panel(
                    self.hass, webcomponent_name="sw-musik-backend", frontend_url_path=BACKEND_URL,
                    module_url=f"{STATIC_URL}/musik-backend.js?v={v}", sidebar_title="Musik-Backend",
                    sidebar_icon="mdi:music-box-multiple", require_admin=True, config={}, embed_iframe=False,
                )
            except ValueError:  # schon vorhanden
                pass
            self._panel = True
        elif not an and self._panel:
            try:
                frontend.async_remove_panel(self.hass, BACKEND_URL)
            except Exception:  # noqa: BLE001
                pass
            self._panel = False

    # ------------------------------------------------------------------ Hilfen
    def _base_url(self) -> str:
        try:
            from homeassistant.helpers.network import NoURLAvailableError, get_url
            try:
                return get_url(self.hass, allow_external=False, allow_cloud=False, prefer_external=False)
            except NoURLAvailableError:
                return ""
        except Exception:  # noqa: BLE001
            return ""

    def _lautsprecher(self) -> list[dict[str, Any]]:
        from homeassistant.helpers import entity_registry as er
        reg = er.async_get(self.hass)

        def plattform(eid: str) -> str | None:
            e = reg.async_get(eid)
            return e.platform if e else None

        states = [{"entity_id": s.entity_id, "state": s.state, "name": s.attributes.get("friendly_name") or s.name,
                   "features": s.attributes.get("supported_features", 0)} for s in self.hass.states.async_all("media_player")]
        return L.lautsprecher_liste(states, plattform)

    async def _db(self, fn, *args):
        if self.con is None:
            return None
        return await self.hass.async_add_executor_job(fn, self.con, *args)

    async def ereignis(self, art: str, text: str) -> None:
        try:
            await self._db(L.db_ereignis, art, text)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Musik: Ereignis nicht gespeichert", exc_info=True)

    # ------------------------------------------------------------------ AirPlay-Suche (nur ansehen, v0.1)
    async def async_airplay_suche(self, dauer: float = 3.0) -> list[dict[str, Any]]:
        try:
            from homeassistant.components import zeroconf as ha_zc
            from zeroconf import ServiceStateChange
            from zeroconf.asyncio import AsyncServiceBrowser, AsyncServiceInfo
        except Exception:  # noqa: BLE001 – ohne Bonjour keine Liste
            self.airplay = []
            return []
        aiozc = await ha_zc.async_get_async_instance(self.hass)
        gefunden: dict[str, str] = {}

        def neu(zeroconf, service_type, name, state_change):  # noqa: ANN001
            if state_change in (ServiceStateChange.Added, ServiceStateChange.Updated):
                gefunden[name] = service_type

        browser = AsyncServiceBrowser(aiozc.zeroconf, ["_raop._tcp.local."], handlers=[neu])
        try:
            await asyncio.sleep(dauer)
        finally:
            await browser.async_cancel()
        out: dict[str, dict[str, Any]] = {}
        for name, typ in list(gefunden.items())[:60]:
            info = AsyncServiceInfo(typ, name)
            try:
                await info.async_request(aiozc.zeroconf, 1500)
            except Exception:  # noqa: BLE001
                continue
            addr = info.parsed_addresses()
            g = L.airplay_geraet(name, info.properties or {}, addr[0] if addr else None)
            out.setdefault(g["name"].lower(), g)
        self.airplay = sorted(out.values(), key=lambda x: x["name"].lower())
        self.airplay_zeit = time.time()
        await self.ereignis("airplay", f"AirPlay-Suche: {len(self.airplay)} Geräte gefunden")
        return self.airplay

    # ------------------------------------------------------------------ Übersicht
    async def async_status(self) -> dict[str, Any]:
        schema, zahlen, ev = 0, {}, []
        if self.con is not None:
            try:
                schema = await self._db(L.db_schema)
                zahlen = await self._db(L.db_zahlen)
                ev = await self._db(L.db_ereignisse, 20)
            except Exception as err:  # noqa: BLE001
                self.db_fehler = str(err)[:200]
        groesse = await self.hass.async_add_executor_job(lambda: os.path.getsize(self.path) if os.path.exists(self.path) else 0)
        lsp = self._lautsprecher()
        base = self._base_url()
        return {
            "version": VERSION, "an": musik_an(self.hass), "db": {"ok": self.con is not None, "schema": schema, "groesse": groesse, "fehler": self.db_fehler, "zahlen": zahlen},
            "stream": base, "lautsprecher": lsp, "airplay": self.airplay, "airplay_zeit": self.airplay_zeit,
            "ereignisse": ev, "pruefung": L.pruefung(self.con is not None, schema, lsp, base, self.airplay),
        }

    # ------------------------------------------------------------------ Testton
    async def async_testton(self, entity_id: str) -> dict[str, Any]:
        st = self.hass.states.get(entity_id)
        if st is None or not entity_id.startswith("media_player."):
            return {"ok": False, "text": "Lautsprecher nicht gefunden"}
        base = self._base_url()
        if not base:
            return {"ok": False, "text": "Keine interne Adresse von Home Assistant – bitte unter Einstellungen → System → Netzwerk eintragen"}
        url = f"{base}{TON_URL.format(key=self.schluessel.neu('testton'))}.wav"
        name = st.attributes.get("friendly_name") or entity_id
        try:
            await self.hass.services.async_call("media_player", "play_media", {
                "entity_id": entity_id, "media_content_id": url, "media_content_type": "music",
            }, blocking=True)
        except Exception as err:  # noqa: BLE001
            await self.ereignis("fehler", f"Testton an {name} fehlgeschlagen: {err}")
            return {"ok": False, "text": f"Lautsprecher hat den Testton abgelehnt: {str(err)[:120]}"}
        await self.ereignis("testton", f"Testton an {name}")
        return {"ok": True, "text": f"Testton an {name} geschickt"}


# ---------------------------------------------------------------------- Websocket
def _kern(hass: HomeAssistant) -> MusikKern | None:
    return hass.data.get(DOMAIN, {}).get("musik")


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/musik_status"})
@websocket_api.async_response
async def ws_musik_status(hass: HomeAssistant, connection, msg: dict) -> None:
    k = _kern(hass)
    if k is None:
        connection.send_error(msg["id"], "not_ready", "Musik-Kern nicht gestartet")
        return
    connection.send_result(msg["id"], await k.async_status())


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/musik_testton", vol.Required("entity_id"): str})
@websocket_api.async_response
async def ws_musik_testton(hass: HomeAssistant, connection, msg: dict) -> None:
    k = _kern(hass)
    if k is None:
        connection.send_error(msg["id"], "not_ready", "Musik-Kern nicht gestartet")
        return
    connection.send_result(msg["id"], await k.async_testton(msg["entity_id"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/musik_airplay"})
@websocket_api.async_response
async def ws_musik_airplay(hass: HomeAssistant, connection, msg: dict) -> None:
    k = _kern(hass)
    if k is None:
        connection.send_error(msg["id"], "not_ready", "Musik-Kern nicht gestartet")
        return
    await k.async_airplay_suche()
    connection.send_result(msg["id"], await k.async_status())


def async_register_musik_api(hass: HomeAssistant) -> None:
    for cmd in (ws_musik_status, ws_musik_testton, ws_musik_airplay):
        websocket_api.async_register_command(hass, cmd)
