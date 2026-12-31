"""next2 N9c – Module 17 Müllabfuhr, 18 Licht & Lampen, 20 Abrechnungen und 21 Saugroboter, fest eingebaut (vorher Addons).

Ein- und ausgeschaltet werden sie wie jedes andere Modul (modules["on"] in wasser.py). Dieser Dienst startet und stoppt sie passend dazu,
gibt ihre Befehle an die Seite weiter und zieht einmal um: Lief ein Addon, ist das Modul danach an; war es pausiert oder nicht installiert, ist
es aus. Daten und Sensor-Kennungen bleiben. Vorher entsteht eine Sicherung unter strom_waerme_sicherung/, danach wird der
Ordner strom_waerme_addons aufgeräumt.
"""
from __future__ import annotations

import asyncio
import importlib
import json
import logging
import os
import shutil
import time
import zipfile
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .diag import diag_log
from .kern.module_logic import KATALOG
from .modul_basis import FestesModul, ModulFehler, ModulKern

_LOGGER = logging.getLogger(__name__)

# Paket unter module/ -> Schlüssel des Moduls, Entitäten, die es braucht, Fähigkeiten für den Kern
FESTE: dict[str, dict[str, Any]] = {
    "muell": {"key": "mu", "braucht": "calendar", "text": "Noch kein Kalender in Home Assistant gefunden.", "bietet": ["muell.naechste_abholung"]},
    "licht": {"key": "li", "braucht": "light", "text": "Noch keine Lampe in Home Assistant gefunden.", "bietet": []},
    "abrechnung": {"key": "abrechnung", "braucht": "", "text": "", "bietet": ["wartung.quelle"]},
    "saugroboter": {"key": "saugroboter", "braucht": "vacuum", "text": "Noch kein Saugroboter in Home Assistant gefunden.", "bietet": ["wartung.quelle"]},
}
LABS = {"mm": "muell", "li": "licht"}   # noch ältere Installationen: beide waren einmal Labs
ALT_SPEICHER, ALT_ORDNER, SICHERUNG = f"{DOMAIN}_addons", "strom_waerme_addons", "strom_waerme_sicherung"
FEHLER_MAX, FEHLER_FENSTER = 5, 600     # so viele Fehler in zehn Minuten schalten ein Modul bis zum nächsten Start ab


def umzug(alt: Any, labs: list[str]) -> dict[str, bool]:
    """Rein: Stand der früheren Addon-Verwaltung → welche Module danach an sind."""
    inst = alt.get("inst") if isinstance(alt, dict) and isinstance(alt.get("inst"), dict) else {}
    weg = set(alt.get("migrated") or []) if isinstance(alt, dict) else set()
    out = {v["key"]: isinstance(inst.get(a), dict) and not inst[a].get("paused") for a, v in FESTE.items()}
    for lab, a in LABS.items():
        if lab in labs and lab not in weg and a not in inst:
            out[FESTE[a]["key"]] = True
    return out


def sichern(basis: str, storage: str, stand: Any) -> str:
    """Sicherung vor dem Umzug: Stand der Addon-Verwaltung, Speicher der vier Module und der Ordner strom_waerme_addons. Danach ist der Ordner weg."""
    ziel, ordner = os.path.join(basis, SICHERUNG), os.path.join(basis, ALT_ORDNER)
    os.makedirs(ziel, exist_ok=True)
    name = f"addons-{dt_util.now():%Y-%m-%d}.zip"
    pfad, neu = os.path.join(ziel, name), os.path.join(ziel, name + ".neu")
    with zipfile.ZipFile(neu, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("addons.json", json.dumps(stand, ensure_ascii=False, indent=1))
        for f in sorted(os.listdir(storage)) if os.path.isdir(storage) else []:
            if f.startswith(f"{DOMAIN}_addon") or f in (f"{DOMAIN}_muell", f"{DOMAIN}_labs"):
                z.write(os.path.join(storage, f), f"speicher/{f}")
        for r, _d, fs in os.walk(ordner):
            for x in fs:
                p = os.path.join(r, x)
                if "__pycache__" not in r and not os.path.islink(p):
                    z.write(p, os.path.join("ordner", os.path.relpath(p, ordner)))
    with zipfile.ZipFile(neu) as z:
        if z.testzip() is not None:
            raise OSError("Sicherung ist beschädigt")
    os.replace(neu, pfad)
    if os.path.isdir(ordner) and not os.path.islink(ordner):
        shutil.rmtree(ordner)
    return name


class FesteModule:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.live: dict[str, tuple[ModulKern, FestesModul]] = {}
        self.err: dict[str, str] = {}
        self._errs: dict[str, list[float]] = {}
        self._sperre = asyncio.Lock()

    # ---- Start, Stopp, Schalter
    async def async_start(self) -> None:
        await self._umziehen()
        await self.async_abgleich()

    async def async_stop(self) -> None:
        async with self._sperre:
            for aid in list(self.live):
                await self._aus(aid)

    def _an(self, aid: str) -> bool:
        w = self.hass.data.get(DOMAIN, {}).get("wasser")
        return bool(w is not None and (w.modules.get("on") or {}).get(FESTE[aid]["key"]) is True)

    async def async_abgleich(self, neu: bool = False) -> None:
        """Laufende Module an die Schalter angleichen. neu: auch Module mit Fehler noch einmal starten."""
        async with self._sperre:
            for aid in FESTE:
                if not self._an(aid):
                    self.err.pop(aid, None)
                    await self._aus(aid)
                elif aid not in self.live and (neu or aid not in self.err):
                    await self._ein(aid)

    async def _ein(self, aid: str) -> None:
        n, name, _s = KATALOG[FESTE[aid]["key"]]
        kern = ModulKern(self.hass, {"id": aid, "n": n, "name": name})
        self.err.pop(aid, None)
        self._errs.pop(aid, None)
        try:
            mod = await self.hass.async_add_executor_job(importlib.import_module, f"{__package__}.module.{aid}")
            m = mod.Modul(kern)
            await m.async_setup()
        except Exception as e:  # noqa: BLE001 - ein Modul darf die anderen nie mitreißen
            kern.release()
            self.err[aid] = f"Start fehlgeschlagen: {e}"[:200]
            _LOGGER.exception("Modul %s %s konnte nicht starten", n, name)
            diag_log(self.hass, "error", f"Modul {n} {name}: Start fehlgeschlagen ({e})")
            return
        self.live[aid] = (kern, m)
        k = self.hass.data.get(DOMAIN, {}).get("kern")
        if k is not None:
            try:
                fns = m.faehigkeiten() or {}
                for f in FESTE[aid]["bietet"]:
                    if callable(fns.get(f)):
                        k.register.anbieten(f, f"modul:{aid}", fns[f], bedingung=k.next_erlaubt if f == "wartung.quelle" else None)
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Modul %s: Fähigkeiten nicht angemeldet", n)

    async def _aus(self, aid: str) -> None:
        x = self.live.pop(aid, None)
        if x is None:
            return
        k = self.hass.data.get(DOMAIN, {}).get("kern")
        if k is not None:
            k.register.zurueckziehen(f"modul:{aid}")
        try:
            await x[1].async_unload()
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Modul %s: Fehler beim Ausschalten", aid)
        x[0].release()

    # ---- Umzug aus der Addon-Verwaltung (einmal)
    async def _umziehen(self) -> None:
        from homeassistant.helpers.storage import Store  # noqa: PLC0415

        d = self.hass.data.get(DOMAIN, {})
        w = d.get("wasser")
        st = Store(self.hass, 1, ALT_SPEICHER)
        try:
            alt = await st.async_load()
            if alt is None:   # Datei fehlte oder war unlesbar: jüngste Sicherungskopie
                k = [x for x in ((await Store(self.hass, 1, f"{ALT_SPEICHER}_bak").async_load() or {}).get("snaps") or []) if isinstance(x, dict) and isinstance(x.get("data"), dict)]
                alt = max(k, key=lambda x: x.get("t", 0))["data"] if k else None
        except Exception:  # noqa: BLE001 - Stand unlesbar: lieber nichts umstellen als Daten verlieren
            _LOGGER.exception("Addons: der alte Stand ist nicht lesbar, Umzug übersprungen")
            return
        if w is None:
            return
        lay = d.get("layout")
        if not isinstance(lay, dict):
            try:
                from .api import _layout  # noqa: PLC0415

                lay = await _layout(self.hass)
            except Exception:  # noqa: BLE001
                lay = {}
        labs = lay.get("labs") if isinstance(lay.get("labs"), dict) else {}
        lab_an = [x for x in labs.get("on") or [] if x in LABS]
        if alt is None and not lab_an:
            return
        neu = umzug(alt, lab_an)
        try:
            name = await self.hass.async_add_executor_job(sichern, self.hass.config.config_dir, self.hass.config.path(".storage"), alt)
        except Exception:  # noqa: BLE001 - ohne Sicherung kein Aufräumen; der Umzug wird beim nächsten Start wiederholt, die Module laufen trotzdem
            _LOGGER.exception("Addons: Sicherung fehlgeschlagen, Aufräumen verschoben")
            name = ""
        if not (isinstance(alt, dict) and alt.get("umgezogen")):   # nur einmal – danach zählen die Schalter
            w.modules["on"].update(neu)
        if lab_an and d.get("layout_store") is not None:
            labs["on"] = [x for x in labs.get("on") or [] if x not in LABS]
            await d["layout_store"].async_save(lay)
        await w.async_speichern_jetzt()
        if not name:
            await st.async_save({**(alt or {}), "umgezogen": True})
            return
        await st.async_remove()
        await Store(self.hass, 1, f"{ALT_SPEICHER}_bak").async_remove()
        n = [KATALOG[k][1] for k, v in neu.items() if v]
        diag_log(self.hass, "info", f"Addons sind jetzt feste Module. An: {', '.join(n) or 'keines'}. Sicherung: {SICHERUNG}/{name}")

    # ---- Seite
    async def async_call(self, aid: str, cmd: str, data: dict[str, Any], admin: bool) -> Any:
        x = self.live.get(aid)
        if x is None:
            raise ModulFehler("Das Modul ist nicht eingeschaltet")
        try:
            return await x[0].async_call(cmd, data, admin)
        except ModulFehler:
            raise
        except Exception as e:  # noqa: BLE001
            _LOGGER.exception("Modul %s: Befehl %s fehlgeschlagen", aid, cmd)
            now = time.time()
            self._errs[aid] = L = [t for t in self._errs.get(aid, []) if now - t < FEHLER_FENSTER] + [now]
            if len(L) >= FEHLER_MAX:
                async with self._sperre:
                    await self._aus(aid)
                self.err[aid] = f"Nach {FEHLER_MAX} Fehlern angehalten: {e}"[:200]
                diag_log(self.hass, "error", f"Modul {x[0].meta['n']} {x[0].meta['name']}: nach wiederholten Fehlern angehalten")
            raise ModulFehler(f"Fehler im Modul: {e}"[:160]) from e

    def stand(self) -> list[dict[str, Any]]:
        out = []
        for aid, f in FESTE.items():
            x, s = self.live.get(aid), {}
            if x:
                try:
                    s = x[1].summary() or {}
                except Exception:  # noqa: BLE001
                    s = {}
            fehlt = bool(f["braucht"]) and not self.hass.states.async_entity_ids(f["braucht"])
            out.append({"id": aid, "mid": f["key"], "status": "on" if x else "error" if aid in self.err else "off", "err": self.err.get(aid, ""), "hinweis": f["text"] if fehlt else "", "summary": s})
        return out


def _dienst(hass: HomeAssistant) -> FesteModule | None:
    return hass.data.get(DOMAIN, {}).get("module_fest")


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/module_stand", vol.Optional("neu", default=False): bool})
@websocket_api.async_response
async def ws_stand(hass: HomeAssistant, connection, msg: dict) -> None:
    d = _dienst(hass)
    if d is None:
        connection.send_error(msg["id"], "not_ready", "Die Module starten noch")
        return
    if msg["neu"] and connection.user and connection.user.is_admin:   # „Erneut starten“ nach einem Fehler
        await d.async_abgleich(neu=True)
    connection.send_result(msg["id"], {"module": d.stand()})


@websocket_api.websocket_command({vol.Required("type"): "fenster_heizung/modul_call", vol.Required("modul"): vol.In(list(FESTE)), vol.Required("cmd"): str, vol.Optional("data", default={}): dict})
@websocket_api.async_response
async def ws_call(hass: HomeAssistant, connection, msg: dict) -> None:
    d = _dienst(hass)
    if d is None:
        connection.send_error(msg["id"], "not_ready", "Die Module starten noch")
        return
    try:
        res = await d.async_call(msg["modul"], msg["cmd"], msg["data"], bool(connection.user and connection.user.is_admin))
    except ModulFehler as e:
        connection.send_error(msg["id"], "modul", str(e))
        return
    connection.send_result(msg["id"], res)


def async_register(hass: HomeAssistant) -> None:
    for c in (ws_stand, ws_call):
        websocket_api.async_register_command(hass, c)
