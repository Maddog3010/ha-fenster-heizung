"""Sponsor Max 3: Heizplan-Assistent (M6). Die Vorschläge des früheren Haus-Autopiloten macht seit next2 N10 der Hausplan (kern/hausplan.py).

Aus der gelernten Aufheizzeit je Raum (Modul 1) entstehen Vorschläge für den Heizplan:
  down – früher absenken: Restwärme reicht, spart Heizenergie (Ersparnis aus Heizleistung und Brennstoff des Raums)
  up   – früher aufheizen: der Raum braucht länger, als der Plan vorsieht (Komfort)
Ein Tipp übernimmt, „Rückgängig“ stellt den Plan wieder her.
"""
from __future__ import annotations

import logging
import time
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from .backup import SafeStore
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

UP_SLACK = 15                  # erst ab 15 Min. fehlender Aufheizzeit vorschlagen


def _n(v: float, d: int = 1) -> str:
    return f"{v:.{d}f}".replace(".", ",")


def _hm(t: str) -> int:
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def _fmt(mins: int) -> str:
    mins %= 1440
    return f"{mins // 60:02d}:{mins % 60:02d}"


DAYS = ("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So")


def days_label(days: list[int]) -> str:
    d = sorted(days)
    if d == [0, 1, 2, 3, 4]:
        return "Mo–Fr"
    if d == [5, 6]:
        return "Sa–So"
    if d == list(range(7)):
        return "täglich"
    return ", ".join(DAYS[x] for x in d)


def plan_suggestions(entries: list[dict[str, Any]], min_per_k: float, frueher: Any, faktor: float, unit: str, room: str) -> list[dict[str, Any]]:
    """Vorschläge für einen Heizplan aus der gelernten Aufheizzeit (Minuten pro Kelvin) und Auskühlzeit.

    `frueher(von, nach)` liefert (Minuten, kWh je Tag), die der Raum ohne spürbaren Verlust früher absenken kann, oder None ohne Messung.
    """
    out: list[dict[str, Any]] = []
    if not entries or min_per_k <= 0:
        return out
    by_day: dict[int, list[dict[str, Any]]] = {}
    for e in entries:
        for d in e["days"]:
            by_day.setdefault(d, []).append(e)
    seen: set[str] = set()
    for e in entries:
        d0 = e["days"][0]
        day = sorted(by_day.get(d0, []), key=lambda x: x["time"])
        i = day.index(e)
        prev = day[i - 1] if i > 0 else (sorted(by_day.get((d0 - 1) % 7, []), key=lambda x: x["time"]) or [None])[-1]
        if prev is None or e["id"] in seen:
            continue
        seen.add(e["id"])
        dk = e["temp"] - prev["temp"]
        lab = days_label(e["days"])
        if dk <= -1 and frueher is not None and (f := frueher(prev["temp"], e["temp"])):
            # Absenken: Restwärme hält den Raum noch eine Weile, früher absenken spart
            mins, am_tag = f
            amt = am_tag * len(e["days"]) * faktor
            new = _fmt(_hm(e["time"]) - mins)
            out.append({"id": f"down:{e['id']}", "kind": "down", "entry": e["id"], "new": new,
                        "t": f"{room}: {lab} schon um {new} statt {e['time']} auf {_n(e['temp'])} °C absenken – die Restwärme reicht",
                        "save": f"≈ {_n(amt, 1)} {unit} pro Woche" if amt >= 0.1 else ""})
        elif dk >= 1:
            need = dk * min_per_k
            if need > UP_SLACK:
                new = _hm(e["time"]) - int(round(need / 15.0) * 15)
                out.append({"id": f"up:{e['id']}", "kind": "up", "entry": e["id"], "new": _fmt(new),
                            "t": f"{room}: {lab} braucht {round(need)} Min. für +{_n(dk)} K – um {_fmt(new)} statt {e['time']} starten, dann ist es pünktlich warm",
                            "save": "Komfort"})
    return out[:4]


class AutopilotManager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SafeStore(hass, 1, f"{DOMAIN}_autopilot")
        self.undo: dict[str, dict[str, Any]] = {}  # Heizplan vor dem Übernehmen, je Raum
        self.hp_done: list[str] = []  # übernommene oder abgelehnte Vorschläge (Raum:Art:Schaltpunkt), nicht noch einmal vorschlagen

    async def async_start(self) -> None:
        d = await self._store.async_load() or {}
        self.undo = {k: v for k, v in (d.get("undo") or {}).items() if isinstance(v, dict)}
        self.hp_done = [str(x) for x in (d.get("hp_done") or [])][-200:]

    def async_stop(self) -> None:
        """Nichts zu lösen: der Assistent rechnet nur, wenn er gefragt wird."""

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"undo": self.undo, "hp_done": self.hp_done[-200:]}, 5)

    def allowed(self) -> bool:
        sm = self.hass.data.get(DOMAIN, {}).get("sponsor")
        try:
            return bool(sm and sm.is_max())
        except Exception:  # noqa: BLE001
            return False

    # ---- Heizplan-Assistent
    def heat_suggestions(self) -> list[dict[str, Any]]:
        out = []
        for entry in self.hass.config_entries.async_entries(DOMAIN):
            ctrl = getattr(entry, "runtime_data", None)
            if ctrl is None or entry.state is not ConfigEntryState.LOADED:
                continue
            try:
                info = ctrl.learning_info()
                plan = ctrl.plan_dict()
                if not info or not plan.get("enabled") or not plan.get("entries"):
                    continue
                fi = ctrl.fuel_info()
                for s in plan_suggestions(plan["entries"], 60 / info["rate_jetzt"] if info.get("rate_jetzt") else 0, ctrl.wk.frueher_absenken, fi["faktor"], fi["einheit"], entry.title):
                    if f"{entry.entry_id}:{s['id']}" in self.hp_done:
                        continue
                    out.append({**s, "room": entry.entry_id, "name": entry.title, "id": f"{entry.entry_id}:{s['id']}"})
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Heizplan-Assistent: Raum %s übersprungen", entry.title, exc_info=True)
        return out

    async def heat_apply(self, sid: str) -> dict[str, Any]:
        s = next((x for x in self.heat_suggestions() if x["id"] == sid), None)
        if s is None:
            return {"ok": False, "msg": "Vorschlag gibt es nicht mehr"}
        entry = self.hass.config_entries.async_get_entry(s["room"])
        ctrl = getattr(entry, "runtime_data", None) if entry else None
        if ctrl is None:
            return {"ok": False, "msg": "Raum nicht gefunden"}
        plan = ctrl.plan_dict()
        self.undo[s["room"]] = {"plan": plan, "ts": time.time(), "t": s["t"], "sid": sid}
        self.hp_done.append(sid)
        entries = [dict(e, time=s["new"]) if e["id"] == s["entry"] else e for e in plan["entries"]]
        await ctrl.async_set_plan(plan["enabled"], entries, plan.get("mode"))
        self._save()
        return {"ok": True}

    def heat_dismiss(self, sid: str) -> None:
        self.hp_done.append(sid)
        self._save()

    async def heat_undo(self, room: str) -> dict[str, Any]:
        u = self.undo.pop(room, None)
        if u and u.get("sid") in self.hp_done:
            self.hp_done.remove(u["sid"])
        entry = self.hass.config_entries.async_get_entry(room)
        ctrl = getattr(entry, "runtime_data", None) if entry else None
        if not u or ctrl is None:
            return {"ok": False, "msg": "Nichts zum Zurücknehmen"}
        await ctrl.async_set_plan(u["plan"]["enabled"], u["plan"]["entries"], u["plan"].get("mode"))
        self._save()
        return {"ok": True}

    def snapshot(self) -> dict[str, Any]:
        ok = self.allowed()
        return {"allowed": ok, "heat": self.heat_suggestions() if ok else [], "undo": [{"room": k, "t": v.get("t"), "ts": v.get("ts")} for k, v in self.undo.items()] if ok else []}
