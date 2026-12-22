"""next2 N7 – Kern-Dienst „Protokoll“: Module schreiben ihre Entscheidungen hinein und melden den Rückweg selbst an.

Schreiben (in jedem Modul, das schaltet):   protokoll(hass, "ww", "stab_an", "Heizstab eingeschaltet", …)
Rückweg anmelden:                           rueckweg(hass, "ww", zurueck, automatik)
                                            async def zurueck(eintrag) -> (Rückmeldung, gilt bis oder None)
                                            async def automatik(eintrag) -> Rückmeldung   („Wieder automatisch“)
                                            wirft `Geaendert("Schon geändert um 9:40 Uhr")`, wenn inzwischen jemand umgestellt hat.
Der Kern prüft, ob der Eintrag noch gültig ist; die Rechte (nur Administratoren) prüft die Schnittstelle in api.py.
"""
from __future__ import annotations

import functools
import logging
import time
from collections.abc import Awaitable, Callable
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..const import DOMAIN
from .abo_logic import signal
from .protokoll_logic import Protokoll

_LOGGER = logging.getLogger(__name__)
SPEICHERN = 20  # Sekunden
Weg = Callable[[dict[str, Any]], Awaitable[tuple[str, float | None]]]
Auto = Callable[[dict[str, Any]], Awaitable[str]]


class Geaendert(Exception):
    """Inzwischen von Hand umgestellt: Es passiert nichts, der Text wird gezeigt."""


class NichtMoeglich(Exception):
    """Rückgängig geht gerade nicht (Text für den Nutzer)."""


class ProtokollDienst:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.p = Protokoll()
        self._store = Store(hass, 1, f"{DOMAIN}_protokoll")
        self._wege: dict[str, tuple[Weg, Auto]] = {}
        self._laeuft: set[int] = set()

    async def async_start(self) -> None:
        self.p.laden(await self._store.async_load(), time.time())

    async def async_stop(self) -> None:
        await self._store.async_save(self.p.daten())

    def _melden(self) -> None:
        self._store.async_delay_save(self.p.daten, SPEICHERN)
        async_dispatcher_send(self.hass, signal("protokoll"))

    # ---- für die Module
    def rueckweg(self, modul: str, weg: Weg, auto: Auto) -> None:
        self._wege[modul] = (weg, auto)

    def abmelden(self, modul: str) -> None:
        self._wege.pop(modul, None)

    def eintrag(self, modul: str, handlung: str, titel: str, unter: str = "", **k: Any) -> dict[str, Any]:
        e = self.p.neu(time.time(), modul, handlung, titel, unter, **k)
        self._melden()
        return e

    def nachtrag(self, modul: str, gruppe: str, handlung: str, unter: str) -> None:
        if self.p.nachtrag(modul, gruppe, handlung, unter):
            self._melden()

    def wieder(self, modul: str, gruppe: str) -> None:
        """Das Modul hat ein Zurücknehmen selbst beendet (z. B. abgesteckt)."""
        if self.p.wieder(modul, gruppe):
            self._melden()

    # ---- für die Oberfläche
    async def stand(self) -> dict[str, Any]:
        """Stand für das Abo: alles von heute."""
        return {"heute": self.p.heute(time.time(), dt_util.now().tzinfo)}

    def verlauf(self, modul: str = "", vor: int | None = None) -> dict[str, Any]:
        return self.p.verlauf(time.time(), modul, vor)

    async def zurueck(self, nr: int, wer: str) -> dict[str, Any]:
        """Entscheidung zurücknehmen: {"text", "eintrag"}; NichtMoeglich, wenn es nicht (mehr) geht."""
        e = self.p.finde(nr)
        if e is None:
            raise NichtMoeglich("Dieser Eintrag ist nicht mehr da.")
        zu = self.p.sperre(e, time.time())
        if zu:
            raise NichtMoeglich(e.get("hin") or zu)
        weg = self._wege.get(e["m"])
        if weg is None:
            raise NichtMoeglich("Das Modul ist gerade nicht aktiv.")
        if nr in self._laeuft:  # zweimal getippt
            raise NichtMoeglich("Wird gerade zurückgenommen.")
        self._laeuft.add(nr)
        try:
            text, haelt = await weg[0](e)
        except Geaendert as err:
            self.p.geaendert(e, str(err))
            self._melden()
            raise NichtMoeglich(str(err)) from None
        finally:
            self._laeuft.discard(nr)
        self.p.zurueckgenommen(e, time.time(), wer, text, haelt)
        self._melden()
        return {"text": text, "eintrag": self.p.sicht(e, time.time())}

    async def automatik(self, nr: int) -> dict[str, Any]:
        """„Wieder automatisch“: ein Zurücknehmen vorzeitig beenden."""
        e = self.p.finde(nr)
        weg = self._wege.get(e["m"]) if e else None
        if e is None or weg is None or not self.p.haelt(e, time.time()):
            raise NichtMoeglich("Die Automatik läuft schon wieder.")
        e["weg"]["auto"] = True   # zuerst: das Modul darf beim Umschalten gleich eine neue Entscheidung schreiben
        text = await weg[1](e)
        self._melden()
        return {"text": text, "eintrag": self.p.sicht(e, time.time())}


def dienst(hass: HomeAssistant) -> ProtokollDienst | None:
    return getattr(hass.data.get(DOMAIN, {}).get("kern"), "protokoll", None)


def protokoll(hass: HomeAssistant, modul: str, handlung: str, titel: str, unter: str = "", **k: Any) -> None:
    """Eintrag schreiben. Das Protokoll darf eine Regelung nie stören: Fehler landen nur im Debug-Log."""
    try:
        d = dienst(hass)
        if d is not None:
            d.eintrag(modul, handlung, titel, unter, **k)
    except Exception:  # noqa: BLE001
        _LOGGER.debug("Protokoll: Eintrag %s/%s nicht geschrieben", modul, handlung, exc_info=True)


def rueckweg(hass: HomeAssistant, modul: str, weg: Weg | None, auto: Auto | None = None) -> None:
    """Rückweg eines Moduls anmelden (None = abmelden)."""
    d = dienst(hass)
    if d is None:
        return
    if weg is None or auto is None:
        d.abmelden(modul)
    else:
        d.rueckweg(modul, weg, auto)


def leise(fn: Callable[..., None]) -> Callable[..., None]:
    """Für die Schreib-Funktionen der Module: Ein Fehler beim Beschreiben einer Entscheidung darf die Regelung nie stören."""
    @functools.wraps(fn)
    def innen(*a: Any, **k: Any) -> None:
        try:
            fn(*a, **k)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Protokoll: %s fehlgeschlagen", fn.__name__, exc_info=True)
    return innen


def uhr(wann: Any) -> str:
    """„9:40“ aus Zeitpunkt oder Unix-Sekunden, in Ortszeit."""
    d = dt_util.as_local(wann if hasattr(wann, "hour") else dt_util.utc_from_timestamp(float(wann)))
    return f"{d.hour}:{d.minute:02d}"
