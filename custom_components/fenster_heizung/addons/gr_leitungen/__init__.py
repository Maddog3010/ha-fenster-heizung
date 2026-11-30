"""Modul 0 Erweiterung „Leitungen in der Wand“ (nur Sponsor Max). Die Oberfläche steckt im Plan von Modul 0; das Addon schaltet sie frei."""
from custom_components.fenster_heizung.addon_api import SWAddon


class Addon(SWAddon):
    """Schalter ohne eigene Logik: installiert und aktiv = die Erweiterung erscheint im Plan."""


__all__ = ["Addon"]
