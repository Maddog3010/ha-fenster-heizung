"""Modul 13: Zugang für Claude (Weg „abo“). Zwei Werkzeuge über die Schnittstelle, die Home Assistant für KI-Programme mitbringt."""
from __future__ import annotations

from collections.abc import Callable
from typing import Any

import voluptuous as vol
from homeassistant.core import HomeAssistant
from homeassistant.helpers import llm

from . import batterie_ki_logic as K
from .batterie_ki import API_ID, KiPlaner


def anmelden(hass: HomeAssistant, ki: KiPlaner) -> Callable[[], None]:
    return llm.async_register_api(hass, SparpilotAPI(hass, ki))


class SparpilotAPI(llm.API):
    """Genau zwei Werkzeuge. Andere Geräte des Hauses sind darüber nicht zu sehen."""

    def __init__(self, hass: HomeAssistant, ki: KiPlaner) -> None:
        super().__init__(hass=hass, id=API_ID, name="Sparpilot")
        self.ki = ki

    async def async_get_api_instance(self, llm_context: llm.LLMContext) -> llm.APIInstance:
        return llm.APIInstance(self, "Plane den Batteriespeicher: zuerst sparpilot_daten lesen, dann den Plan mit sparpilot_plan abgeben.", llm_context, [DatenTool(self.ki), PlanTool(self.ki)])


class DatenTool(llm.Tool):
    name = "sparpilot_daten"
    description = "Liest Strompreise, Prognose, Verbrauch und Ladestand des Batteriespeichers und beschreibt, wie ein Plan aussehen muss."
    parameters = vol.Schema({})

    def __init__(self, ki: KiPlaner) -> None:
        self.ki = ki

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> dict[str, Any]:
        if not self.ki.an():
            return {"fehler": "Der Sparpilot mit KI ist in Modul 13 ausgeschaltet."}
        try:
            return {"auftrag": await self.ki.auftrag(True)}
        except ValueError as err:
            return {"fehler": str(err)}


class PlanTool(llm.Tool):
    name = "sparpilot_plan"
    description = "Gibt den Plan für den Batteriespeicher ab. Er wird geprüft und durchgerechnet, danach meldet das Werkzeug zurück, was gilt."
    parameters = vol.Schema({
        vol.Required("bloecke", description="Abschnitte mit art (netz, warten oder haus), von und bis als JJJJ-MM-TT HH:MM"): [vol.Schema({vol.Required("art"): str, vol.Required("von"): str, vol.Required("bis"): str})],
        vol.Optional("satz", description="Kernaussage in einem kurzen deutschen Satz"): str,
        vol.Optional("gruende", description="Höchstens vier Gründe mit titel und text"): [vol.Schema({vol.Required("titel"): str, vol.Required("text"): str})],
        vol.Optional("verstanden", description="Was aus den Hinweisen der Bewohner folgt: nr, text, bis"): [vol.Schema({vol.Required("nr"): int, vol.Required("text"): str, vol.Optional("bis"): str})],
    })

    def __init__(self, ki: KiPlaner) -> None:
        self.ki = ki

    async def async_call(self, hass: HomeAssistant, tool_input: llm.ToolInput, llm_context: llm.LLMContext) -> dict[str, Any]:
        u = llm_context.context.user_id if llm_context.context else None
        if u and (wer := await hass.auth.async_get_user(u)) is not None and not wer.is_admin:
            return {"angenommen": False, "fehler": "Nur ein Administrator darf den Plan ändern."}
        try:
            p = self.ki.annehmen(self.parameters(tool_input.tool_args), "Claude hat geplant")
        except (ValueError, vol.Invalid) as err:
            return {"angenommen": False, "fehler": K.text(err, 200)}
        self.ki.m.ki_fertig()
        return {"angenommen": True, "gilt": self.ki.cfg["an"] == "plant", "vorteil_eur": p["spart"], "vorteil_ohne_ki_eur": p["ohne"]}
